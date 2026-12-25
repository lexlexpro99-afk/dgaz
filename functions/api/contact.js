export async function onRequestPost({ request, env }) {
  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
    return json({ error: "Форма временно недоступна. Попробуйте связаться с нами позже." }, 503);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return json({ error: "Некорректный запрос." }, 400);
  }

  // Honeypot: бот заполнил скрытое поле. Возвращаем нейтральный успешный ответ.
  if (typeof data.website === "string" && data.website.trim() !== "") {
    return json({ ok: true });
  }

  const name = String(data.name || "").trim().slice(0, 120);
  const contact = String(data.contact || "").trim().slice(0, 200);
  const message = String(data.message || "").trim().slice(0, 5000);
  if (!name || !contact || !message) {
    return json({ error: "Заполните имя, контактные данные и сообщение." }, 400);
  }
  if (name.length < 2 || contact.length < 5 || message.length < 3) {
    return json({ error: "Проверьте введённые данные." }, 400);
  }

  const emailLike = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const phoneLike = /^[+\d(][\d\s().-]{5,}$/.test(contact);
  const replyTo = emailLike ? contact : undefined;
  const safe = (value) => value.replace(/[<>]/g, "");

  const payload = {
    from: "Заявки сайта <onboarding@resend.dev>",
    to: [env.CONTACT_TO_EMAIL],
    subject: `Заявка с сайта: ${safe(name)}`,
    text: [
      "Новая заявка с сайта",
      `Имя: ${safe(name)}`,
      `Контакт: ${safe(contact)}`,
      `Сообщение: ${safe(message)}`,
    ].join("\n\n"),
  };
  // reply_to задаём только для корректного email. Для телефонного контакта он невалиден.
  if (replyTo) payload.reply_to = replyTo;

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "User-Agent": "landing/1.0",
      },
      body: JSON.stringify(payload),
    });
    if (!resendResponse.ok) {
      return json({ error: "Не удалось отправить сообщение. Попробуйте позже." }, 502);
    }
    return json({ ok: true });
  } catch {
    return json({ error: "Ошибка соединения. Попробуйте позже." }, 502);
  }
}
