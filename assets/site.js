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
 document.querySelectorAll('form[data-contact]').forEach(form=>form.addEventListener('submit',async e=>{
  e.preventDefault();const status=form.querySelector('.form-status'),button=form.querySelector('[type="submit"]');const data=Object.fromEntries(new FormData(form).entries());
  if(status){status.classList.remove('error');status.textContent='Отправляем заявку…';}if(button){button.disabled=true;button.dataset.label=button.innerHTML;button.textContent='Отправляем…';}
  try{const res=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let result={};try{result=await res.json();}catch{}if(!res.ok)throw new Error(result.error||'Не удалось отправить заявку. Попробуйте ещё раз.');if(status)status.textContent='Заявка отправлена. Спасибо! Мы свяжемся с вами.';form.reset();}
  catch(err){if(status){status.classList.add('error');status.textContent=err.message||'Ошибка отправки. Попробуйте позже.';}}
  finally{if(button){button.disabled=false;button.innerHTML=button.dataset.label||'Отправить заявку';}}
 }));
});
