(() => {
  const clientToggle=document.querySelector('.client-toggle');
  if(clientToggle){
    const strip=document.querySelector('.client-logos');
    clientToggle.hidden=false;
    clientToggle.addEventListener('click',()=>{
      const paused=strip.toggleAttribute('data-paused');
      clientToggle.textContent=paused?'▶':'Ⅱ';
      clientToggle.setAttribute('aria-label',paused?'Продолжить прокрутку ленты клиентов':'Приостановить ленту клиентов');
    });
  }
  const menu=document.querySelector('#mobile-menu');
  const toggle=document.querySelector('.menu-toggle');
  const quote=document.querySelector('#quote');
  const form=quote.querySelector('form');
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  function animate(element,frames,options){
    if(!motionPreference.matches && element?.animate) return element.animate(frames,options);
  }
  function openDialog(dialog){if(!dialog.open)dialog.showModal();}
  toggle.onclick=()=>{openDialog(menu);toggle.setAttribute('aria-expanded','true');};
  menu.addEventListener('close',()=>toggle.setAttribute('aria-expanded','false'));
  menu.querySelectorAll('nav a').forEach(link=>link.addEventListener('click',()=>menu.close()));
  for(const dialog of [menu,quote]){
    dialog.querySelector('.close').onclick=()=>dialog.close();
    dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
  }
  const routes={
    russia:{name:'Россия',description:'Принимаем груз на станции Ногинск и организуем железнодорожную перевозку по России. Согласуем подачу вагона и станцию назначения.',alt:'Поезд с крытыми вагонами проходит по зелёной долине'},
    cis:{name:'СНГ',description:'Организуем грузовые перевозки по железной дороге в страны СНГ. Уточним станцию назначения, состав документов и условия перевозки.',alt:'Грузовой состав на железной дороге в горном ландшафте'},
    mongolia:{name:'Из Монголии',description:'Организуем доставку грузов из Монголии. При необходимости примем груз на хранение, переупакуем и подготовим к дальнейшей перевозке.',alt:'Грузовой поезд в солнечной монгольской степи'}
  };
  const tabs=[...document.querySelectorAll('[data-route]')];
  const details=document.querySelector('#route-details');
  const photos=[...document.querySelectorAll('[data-photo]')];
  let selected='russia';
  function selectRoute(key){
    selected=key;const route=routes[key];
    for(const tab of tabs){const active=tab.dataset.route===key;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;}
    details.setAttribute('aria-labelledby','tab-'+key);details.querySelector('p').textContent=route.description;
    for(const img of photos) img.setAttribute('aria-hidden',String(img.dataset.photo!==key));
    document.querySelector('.photo-label').textContent=route.name;
    const paths={
      russia:'M6 25h44q6 0 13-8t14-8h61',
      cis:'M6 25h22q6 0 12-7t12-7h28q7 0 13 6t13 1l17-9h15',
      mongolia:'M6 25h26l17-13h22l16 10h17l21-13h13'
    };
    const trace=document.querySelector('.route-trace');
    trace.querySelectorAll('path').forEach(path=>path.setAttribute('d',paths[key]));
    animate(trace.querySelector('.trace-ink'),[{strokeDashoffset:'1'},{strokeDashoffset:'0'}],{duration:720,easing:'ease-out'});
    animate(details.querySelector('p'),[{opacity:.5,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:280});
  }
  tabs.forEach((tab,index)=>{
    tab.onclick=()=>selectRoute(tab.dataset.route);
    tab.onkeydown=(event)=>{
      const move={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
      if(!move && !['Home','End'].includes(event.key))return;
      event.preventDefault();const target=tabs[event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+move+tabs.length)%tabs.length];
      selectRoute(target.dataset.route);target.focus();
    };
  });
  const photoPanel=document.querySelector('.route-photo');
  let swipeStart;
  photoPanel.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch')swipeStart={x:event.clientX,y:event.clientY};
  });
  photoPanel.addEventListener('pointercancel',()=>{swipeStart=null;});
  photoPanel.addEventListener('pointerup',event=>{
    if(!swipeStart)return;
    const dx=event.clientX-swipeStart.x,dy=event.clientY-swipeStart.y;
    swipeStart=null;
    if(Math.abs(dx)<45 || Math.abs(dx)<Math.abs(dy)*1.5)return;
    const i=tabs.findIndex(tab=>tab.dataset.route===selected);
    selectRoute(tabs[(i+(dx<0?1:-1)+tabs.length)%tabs.length].dataset.route);
  });
  function legacyLinks(){
    if(location.hash==='#mongolia'){selectRoute('mongolia');document.querySelector('#gallery').scrollIntoView();}
    if(location.hash==='#advantages-2')document.querySelector('#services').scrollIntoView();
  }
  window.addEventListener('hashchange',legacyLinks);legacyLinks();
  const status=form.querySelector('.form-status');
  let routeContext='';
  document.querySelectorAll('[data-quote]').forEach(link=>link.addEventListener('click',event=>{
    if(typeof quote.showModal!=='function')return;
    event.preventDefault();routeContext=link.closest('#route-details')?routes[selected].name:'';status.textContent='';openDialog(quote);
  }));
  function message(){
    const fields=new FormData(form);
    return ['Здравствуйте! Прошу рассчитать перевозку.',routeContext?'Направление: '+routeContext:'','Откуда: '+fields.get('origin').trim(),'Куда: '+fields.get('destination').trim(),'Груз: '+fields.get('cargo').trim(),'Контакт для ответа: '+fields.get('contact').trim()].filter(Boolean).join('\n');
  }
  form.onsubmit=event=>{
    event.preventDefault();const draft=message();
    location.href='mailto:tm_logistic@bk.ru?subject='+encodeURIComponent('Запрос на расчёт перевозки')+'&body='+encodeURIComponent(draft);
    status.textContent='Отправьте письмо в почтовом приложении. Если оно не открылось, скопируйте запрос и направьте его на tm_logistic@bk.ru.';
  };
  form.querySelector('.copy').onclick=async()=>{
    if(!form.reportValidity())return;
    const draft=message();
    try{await navigator.clipboard.writeText(draft);status.textContent='Запрос скопирован. Адрес для отправки — tm_logistic@bk.ru.';}
    catch{const box=document.createElement('textarea');box.value=draft;box.readOnly=true;box.setAttribute('aria-label','Текст для копирования');status.replaceChildren('Скопируйте текст и отправьте на tm_logistic@bk.ru.',box);box.select();}
  };
  const serviceRail=document.querySelector('.service-rail');
  const stops=[...document.querySelectorAll('.service-rows details')];
  stops.forEach((stop,i)=>stop.addEventListener('toggle',()=>{
    if(!stop.open)return;
    serviceRail.style.setProperty('--car-x',i*66+'px');
    animate(stop.querySelector('p'),[{opacity:.45,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],{duration:250});
  }));
  const progress=document.createElement('div');
  progress.className='site-progress';progress.setAttribute('aria-hidden','true');document.body.prepend(progress);
  let ticking=false;
  function updateScroll(){
    const extent=document.documentElement.scrollHeight-innerHeight;
    progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/(extent||1)))+')';
    const bounds=photoPanel.getBoundingClientRect();
    if(bounds.bottom>0 && bounds.top<innerHeight){
      const position=Math.max(-1,Math.min(1,(innerHeight-2*bounds.top-bounds.height)/(innerHeight+bounds.height)));
      photoPanel.style.setProperty('--rail-photo-shift',position*2.65+'%');
    }
    ticking=false;
  }
  addEventListener('scroll',()=>{
    if(!ticking&&!motionPreference.matches){ticking=true;requestAnimationFrame(updateScroll);}
  },{passive:true});
  const focusNav=[...document.querySelectorAll('.desktop-nav a')];
  const sectionObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      focusNav.forEach(link=>{
        if(link.hash==='#'+entry.target.id)link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
    }
  },{rootMargin:'-10% 0px -52% 0px'});
  document.querySelectorAll('main>section').forEach(section=>sectionObserver.observe(section));
  const entrances=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const block=entry.target;
      const items=block.matches('.about-grid,.contact-grid')?[...block.children]:[block];
      items.forEach((item,i)=>animate(item,[{opacity:.68,transform:'translateY(13px)'},{opacity:1,transform:'none'}],{duration:500,delay:Math.min(i,4)*50,easing:'cubic-bezier(.2,.75,.2,1)'}));
      entrances.unobserve(block);
    }
  },{threshold:.12});
  document.querySelectorAll('.section-lead,.route-photo,.tm-wagon-showcase,.about-grid,.contact-grid').forEach(el=>entrances.observe(el));
  const signals=[...form.querySelectorAll('.field-progress i')];
  const fields=[...form.querySelectorAll('input[name],textarea[name]')];
  function updateFields(){fields.forEach((field,i)=>signals[i]?.classList.toggle('filled',Boolean(field.value.trim())));}
  form.addEventListener('input',updateFields);quote.addEventListener('toggle',updateFields);
})();
