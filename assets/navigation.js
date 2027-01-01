(()=>{
 const script=document.currentScript, current=script.dataset.page||location.pathname.split('/').at(-2);
 const root=new URL('../',script.src);
 const bar=document.createElement('div');
 bar.id='atlas-bar';
 bar.setAttribute('role','navigation');
 bar.setAttribute('aria-label','Разделы атласа');
 const style=document.createElement('style');
 style.textContent=`
 #atlas-bar{display:flex;align-items:center;gap:12px 25px;flex-wrap:wrap;width:min(100%,1440px);padding:16px 0;margin:auto;font:15px/1.45 system-ui,sans-serif}
 #atlas-bar a{color:inherit;text-decoration:none;white-space:nowrap}
 #atlas-bar a:first-child{margin-right:auto;display:flex;align-items:center;gap:10px;font:22px Georgia,serif}
 #atlas-bar a:first-child:before{content:'✥';font-size:30px;color:#b38b46}
 #atlas-bar a:is(:hover,[aria-current]){text-decoration:underline;text-decoration-color:#b38b46;text-underline-offset:6px}
 @media(max-width:1280px){#atlas-bar{justify-content:center;gap:9px 16px;font-size:14px}#atlas-bar a:first-child{width:100%;margin:0;justify-content:center}}
 @media print{#atlas-bar{display:none}}`;
 document.head.append(style);
 for(const [key,title] of Object.entries({home:'Атлас Кэртианы',library:'Книги',maps:'Карта POV',states:'Государства',characters:'Персонажи',eorii:'Эории',heraldry:'Дворянство Талига',abvenii:'Абвении',astronomy:'Звёздная система',geography:'Землеописание'})){
  const a=document.createElement('a');
  a.href=new URL((key==='home'?'':key+'/')+'index.html',root);
  a.textContent=title;
  if(key===current)a.setAttribute('aria-current','page');
  bar.append(a);
 }
 script.after(bar);
})();
