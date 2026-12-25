
document.addEventListener('DOMContentLoaded',()=>{
 const menu=document.querySelector('.menu'),links=document.querySelector('.links');
 if(menu&&links) menu.addEventListener('click',()=>links.classList.toggle('open'));
 document.querySelectorAll('[data-service]').forEach(el=>el.addEventListener('click',()=>{
   const field=document.querySelector('[name="message"]'); if(field) field.value='Интересует услуга: '+el.dataset.service;
 }));
 document.querySelectorAll('form[data-contact]').forEach(form=>form.addEventListener('submit',async e=>{
   e.preventDefault(); const status=form.querySelector('.form-status'); const data=Object.fromEntries(new FormData(form).entries());
   if(status) status.textContent='Отправляем заявку…';
   try{
    const res=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    const result=await res.json();
    if(!res.ok) throw new Error(result.error||'Не удалось отправить заявку.');
    if(status){status.classList.remove('error');status.textContent='Заявка отправлена. Мы свяжемся с вами.';}
    form.reset();
   }catch(err){if(status){status.classList.add('error');status.textContent=err.message+' Позвоните нам: 097 444 47 66 или 098 665 74 80.';}}
 }));
});
