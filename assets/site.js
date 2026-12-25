document.addEventListener('DOMContentLoaded',()=>{
 const menu=document.querySelector('.menu'),links=document.querySelector('.links');
 const closeMenu=()=>{if(!menu||!links)return;links.classList.remove('open');menu.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open');};
 if(menu&&links){menu.addEventListener('click',()=>{const open=!links.classList.contains('open');links.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));document.body.classList.toggle('menu-open',open);});links.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});window.addEventListener('resize',()=>{if(innerWidth>700)closeMenu();});}
 // Service category filters on the catalogue page.
 const filterButtons=[...document.querySelectorAll('[data-filter]')],cards=[...document.querySelectorAll('.service-grid .service-card')];
 filterButtons.forEach(btn=>btn.addEventListener('click',()=>{const filter=btn.dataset.filter;filterButtons.forEach(b=>b.classList.toggle('active',b===btn));let visible=0;cards.forEach(card=>{const pill=card.querySelector('.pill')?.textContent.trim()||'';const show=filter==='all'||pill===filter;card.hidden=!show;if(show)visible++;});const empty=document.querySelector('.empty-state');if(empty)empty.hidden=visible!==0;}));
 const initialFilter=location.hash==='#engine'?'Двигатель':location.hash==='#gbo'?'Сервис ГБО':location.hash==='#diagnostics'?'Диагностика':null;
 if(initialFilter){const target=filterButtons.find(b=>b.dataset.filter===initialFilter);if(target)target.click();}
 // Fill the request form with the selected service.
 document.querySelectorAll('[data-service]').forEach(el=>el.addEventListener('click',()=>{const field=document.querySelector('[name="message"]');if(field){field.value='Интересует услуга: '+el.dataset.service;}}));
 // Native details/summary accordions remain keyboard accessible; animate in-view content unobtrusively.
 const revealTargets=document.querySelectorAll('.service-card,.direction-card,.system,.adv,.content-panel');
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.08});revealTargets.forEach(el=>{el.classList.add('reveal');observer.observe(el);});}

 // Contact forms: submit JSON to the Cloudflare Pages Function and show actionable errors.
 document.querySelectorAll('form[data-contact]').forEach(form=>{
  form.addEventListener('submit',async e=>{
   e.preventDefault();
   const status=form.querySelector('.form-status');
   const button=form.querySelector('[type="submit"]');
   if(!form.reportValidity()) return;

   const data=Object.fromEntries(new FormData(form).entries());
   const originalLabel=button ? button.innerHTML : '';
   if(status){status.classList.remove('error','success');status.setAttribute('role','status');status.textContent='Отправляем заявку…';}
   if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Отправляем…';}

   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),20000);
   try{
    const response=await fetch('/api/contact',{
     method:'POST',
     headers:{'Content-Type':'application/json','Accept':'application/json'},
     credentials:'same-origin',
     body:JSON.stringify(data),
     signal:controller.signal
    });
    const raw=await response.text();
    let result={};
    try{result=raw?JSON.parse(raw):{};}catch{}
    if(!response.ok){
     const messages={
      400:'Проверьте заполнение формы: имя, телефон и комментарий обязательны.',
      404:'Сервис отправки заявок не найден. Проверьте публикацию Cloudflare Pages Functions.',
      405:'Сервис заявок настроен некорректно. Обратитесь к администратору сайта.',
      503:'Форма временно недоступна: не настроены серверные параметры отправки. Попробуйте связаться позже.',
      502:'Сервис отправки не принял заявку. Проверьте настройки почтового домена и Resend.'
     };
     throw new Error(result.error||messages[response.status]||`Не удалось отправить заявку (ошибка ${response.status}). Попробуйте позже.`);
    }
    if(result.ok!==true) throw new Error(result.error||'Сервер не подтвердил отправку заявки. Попробуйте ещё раз.');
    if(status){status.classList.add('success');status.textContent='Заявка успешно отправлена. Спасибо! Мы свяжемся с вами.';}
    form.reset();
   }catch(err){
    let message=err.message||'Неизвестная ошибка отправки.';
    if(err.name==='AbortError') message='Сервер долго не отвечает. Проверьте соединение и попробуйте ещё раз.';
    else if(err instanceof TypeError) message='Не удалось связаться с сервером. Проверьте интернет-соединение или попробуйте позже.';
    if(status){status.classList.add('error');status.textContent=message;}
   }finally{
    clearTimeout(timeout);
    if(button){button.disabled=false;button.removeAttribute('aria-busy');button.innerHTML=originalLabel||'Отправить заявку';}
   }
  });
 });
});
