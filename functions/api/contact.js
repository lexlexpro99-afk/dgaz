export async function onRequestPost({ request, env }) {
  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

  // Parse first so malformed requests receive a useful 400 response.
  let data;
  try {
    data = await request.json();
  } catch {
    return json({ error: "Некорректный запрос. Обновите страницу и попробуйте ещё раз." }, 400);
  }

  // Honeypot: bots fill this hidden field; silently accept without sending email.
  if (typeof data.website === "string" && data.website.trim() !== "") {
    return json({ ok: true });
  }

  const name = String(data.name || "").trim().slice(0, 120);
  const contact = String(data.contact || "").trim().slice(0, 200);
  const message = String(data.message || "").trim().slice(0, 5000);

  if (!name || !contact || !message) {
    return json({ error: "Заполните имя, телефон и комментарий." }, 400);
  }
  if (name.length < 2 || contact.length < 5 || message.length < 3) {
    return json({ error: "Проверьте введённые данные: укажите корректное имя, телефон и комментарий." }, 400);
  }

  const emailLike = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const phoneLike = /^[+\d(][\d\s().-]{5,}$/.test(contact);
  if (!emailLike && !phoneLike) {
    return json({ error: "Укажите корректный номер телефона или адрес электронной почты для связи." }, 400);
  }

  const apiKey = env.RESEND_API_KEY;
  const recipient = env.CONTACT_TO_EMAIL;
  if (!apiKey || !recipient) {
    return json({
      error: "Форма временно не настроена на сервере. Администратору необходимо добавить RESEND_API_KEY и CONTACT_TO_EMAIL в Cloudflare Pages → Settings → Variables and Secrets."
    }, 503);
  }

  const clean = (value) => value.replace(/[<>]/g, "");
  const from = env.CONTACT_FROM_EMAIL || "МоторПро <onboarding@resend.dev>";
  const payload = {
    from,
    to: [recipient],
    subject: `Заявка с сайта МоторПро: ${clean(name)}`,
    text: [
      "Новая заявка с сайта МоторПро",
      `Имя: ${clean(name)}`,
      `Контакт: ${clean(contact)}`,
      `Сообщение: ${clean(message)}`,
    ].join("\n\n"),
  };
  if (emailLike) payload.reply_to = contact;

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!resendResponse.ok) {
      // Keep provider diagnostics in server logs; never expose secrets to the visitor.
      const providerError = await resendResponse.text();
      console.error("MotorPro email provider rejected contact form:", resendResponse.status, providerError);
      return json({
        error: resendResponse.status === 401 || resendResponse.status === 403
          ? "Почтовый сервис отклонил авторизацию. Администратору нужно проверить RESEND_API_KEY."
          : "Почтовый сервис отклонил отправку. Проверьте подтверждение домена отправителя и настройки Resend."
      }, 502);
    }

    const providerResult = await resendResponse.json().catch(() => ({}));
    return json({ ok: true, id: providerResult.id || null });
  } catch (error) {
    console.error("MotorPro contact form network error:", error);
    return json({ error: "Не удалось соединиться с почтовым сервисом. Попробуйте позже." }, 502);
  }
}
