{
 const chart=$('.eorii-chart'), find=s=>chart.querySelector(s);
 const plot=find('.cm-plot'),scroll=find('.cm-scroll'),scale=find('.cm-scale');
 const dialog=find('dialog'),tip=find('.cm-tip');
 // Границы полос полуоткрытые. Начало шкалы приходится на седьмой месяц 398 года.
 const offset=144, end=calendarEnd+1;
 let rows=[],terms=[],version=-1,from=0,to=end,step=384;
 function annotations(id,start,stop){
  const ranges=[];
  let text=noteFor(id,start),since=start;
  for(const [d] of events){
   if(d<=start||d>=stop)continue;
   const next=noteFor(id,d);
   if(text===next)continue;
   if(text)ranges.push({start:since,stop:d,text});
   text=next;since=d;
  }
  if(text)ranges.push({start:since,stop,text});
  return ranges;
 }
 function explanation(t,a=t.start,b=t.stop){
  return t.notes.filter(n=>n.start<b&&n.stop>a).map(n=>
   (n.start===t.start&&n.stop===t.stop?'':dateLabel(n.start)+' — '+dateLabel(n.stop-1)+'. ')+n.text
  ).join('<br>');
 }
 function buildRows(){
  version=mode;
  rows=[];terms=[];
  function add(line,label,subtitle,color,group){
   if(!line)return;
   const changes=Array.isArray(line)?line:[[0,line]];
   const row={label,subtitle,color,group,indices:[]};
   changes.forEach(([start,id],i)=>{
    if(!id)return;
    const stop=changes[i+1]?.[0]??end;
    // Условны лишь смены Приддов и Рокслеев. В день пожалования Удо
    // примечание к событию касается титула Карлиона.
    const note=[start,stop].map(d=>d===564||d===573?uncertain[d]:'').find(Boolean)||'';
    const when=dateLabel(start)+' — '+dateLabel(stop-1);
    row.indices.push(terms.length);
    terms.push({id,start,stop,note,when,row,notes:annotations(id,start,stop)});
   });
   if(row.indices.length)rows.push(row);
  }
  const [rakan,...groups]=rosters[mode];
  add(rakan,'Ракан','','',true);
  groups.forEach((lines,h)=>{
   const house=houses[h],color=house.colors[mode];
   lines.forEach((line,i)=>{
    if(!line)return;
    const id=holder(line,0);
    const family=Object.keys(families[mode][h]).find(k=>families[mode][h][k].split(' ').includes(id));
    add(line,i?family.split(' · ')[0]:'Дом '+house.name,i?'Кровный Вассал':'Повелитель',color,!i);
   });
  });
  find('.cm-rows').innerHTML=rows.map((row,i)=>`
   <div class="cm-row ${row.color} ${row.group?'cm-group':''}" role="group" aria-label="${row.label}">
    <button class="cm-label" data-row="${i}" aria-haspopup="dialog">${row.label}<em>${row.subtitle}</em></button>
    <div class="cm-track"><div class="cm-lines" aria-hidden="true"></div>
     ${row.indices.map(j=>{
      const t=terms[j];
      return `<button class="cm-bar ${t.note?'cm-uncertain':''}" data-term="${j}" data-who="${t.id}"
       aria-label="${people[t.id].name} · ${t.when}${t.note?' (примерно)':''}${t.notes.length?' · Есть примечание':''}" aria-haspopup="dialog"><span></span></button>`;
     }).join('')}
    </div>
   </div>`).join('');
 }
 function coords(a,b){
  return 'left:'+100*(a-from)/(to-from)+'%;width:'+100*(b-a)/(to-from)+'%';
 }
 function blocks(n,labels){
  let html='';
  for(let d=Math.floor((from+offset)/n)*n-offset;d<to;d+=n){
   const a=Math.max(from,d),b=Math.min(to,d+n);
   const style=coords(a,b);
   if(!labels){html+='<div style="'+style+'"></div>';continue}
   const year=398+Math.floor((d+offset)/384),m=Math.floor((d+offset)%384/24);
   const s=['Зима','Весна','Лето','Осень'][Math.floor(m/4)];
   const label=n===384?year+' г. К.С.':n===96?s+(step===96?' '+year:''):
    n===24?(step===24?months[m]+' · '+year:['Скалы','Ветры','Волны','Молнии'][m%4]):
    step===1||[1,5,10,15,20].includes(parts(d)[0])?parts(d)[0]:'';
   html+=n===1?`<div style="${style}">${label}</div>`:
    `<button style="${style}" data-from="${a}" data-to="${b}" data-step="${n===384?96:n===96?24:1}"><span>${label}</span></button>`;
  }
  return html;
 }
 function markDay(){
  plot.classList.toggle('outside',day<from||day>=to);
  plot.style.setProperty('--selected',100*(day-from+.5)/(to-from)+'%');
 }
 function layout(){
  plot.classList.toggle('cm-daily',step<=24);
  plot.classList.toggle('cm-month',step===1);
  const bottom=step===384?96:step===96?24:1;
  scale.innerHTML='<div class="cm-years">'+blocks(Math.max(step,24),true)+'</div><div class="cm-seasons">'+blocks(bottom,true)+'</div>';
  const marks=blocks(bottom,false);
  for(const lines of chart.querySelectorAll('.cm-lines'))lines.innerHTML=marks;
  for(const b of chart.querySelectorAll('[data-year]')){
   b.setAttribute('aria-pressed',+b.dataset.year===(step===384?0:parts(from)[2]));
  }
  const px=scale.clientWidth/(to-from);
  const bars=Array.from(plot.querySelectorAll('.cm-bar'));
  bars.forEach((b,i)=>{
   const t=terms[i],a=Math.max(from,t.start),z=Math.min(to,t.stop);
   b.hidden=a>=z;
   if(b.hidden)return;
   const width=(z-a)*px;
   b.style.cssText=coords(a,z);
   // У Ангеррана и Шандора пояснения остаются без штриховки.
   const notes=['B7','I97'].includes(t.id)?[]:t.notes.filter(n=>n.start<z&&n.stop>a);
   b.classList.toggle('cm-hatched',notes.length>0);
   if(notes.length){
    const first=Math.max(a,notes[0].start),last=Math.min(z,notes.at(-1).stop);
    b.style.setProperty('--hatched',100*(last-first)/(z-a)+'%');
    b.style.setProperty('--hatch-start',100*(first-a)/(z-a)+'%');
   }
   b.classList.toggle('cm-pin',width<24);
   b.classList.toggle('cm-short',width<110);
   b.firstElementChild.textContent=width<24?'':people[t.id].name;
  });
  let fit=bars.filter(b=>!b.hidden&&b.textContent);
  for(const shorten of [p=>p.at(-1),p=>p.map(x=>x[0]).join(''),()=> '']){
   fit=fit.filter(b=>b.firstElementChild.scrollWidth>b.firstElementChild.clientWidth+1||b.firstElementChild.offsetHeight>b.clientHeight-2);
   for(const b of fit)b.firstElementChild.textContent=shorten(people[b.dataset.who].name.split(' '));
  }
  markDay();
 }

 function clear(){
  tip.hidden=true;
  for(const b of plot.querySelectorAll('.cm-lit'))b.classList.remove('cm-lit');
 }
 function describe(e){
  const b=e.target.closest('.cm-bar');
  if(!b||e.pointerType==='touch'||dialog.open)return;
  clear();
  const t=terms[b.dataset.term];
  for(const bar of plot.querySelectorAll('[data-who="'+t.id+'"]'))bar.classList.add('cm-lit');
  const info=explanation(t,from,to);
  tip.innerHTML='<strong>'+people[t.id].name+' · '+t.row.label+'</strong><br>'+t.when+(t.note?'<br>'+t.note:'')+(info?'<br>'+info:'');
  tip.hidden=false;
  const rect=b.getBoundingClientRect(),bounds=scroll.getBoundingClientRect();
  const x=(Math.max(rect.left,bounds.left)+Math.min(rect.right,bounds.right))/2;
  tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,x-tip.offsetWidth/2))+'px';
  tip.style.top=(rect.top>tip.offsetHeight+6?rect.top-tip.offsetHeight-6:rect.bottom+6)+'px';
 }
 function show(title,html){
  clear();
  dialog.innerHTML=`<form method="dialog"><strong id="succession-title">${title}</strong><button aria-label="Закрыть" autofocus>×</button></form>`+html;
  if(!dialog.open)dialog.showModal();
  else dialog.querySelector('button').focus();
  dialog.scrollTop=0;
 }
 function detail(t){
  show([t.row.label,t.row.subtitle].filter(Boolean).join(' · '),`
   <div class="cm-body"><h4>${personLink(t.id)}</h4><div class="cm-period">${t.when}</div>
   <p>В начале периода — ${titleFor(t.id,t.start)}</p>${t.note?'<p>'+t.note+'</p>':''}
   ${t.notes.length?'<p><strong>Примечание</strong><br>'+explanation(t)+'</p>':''}
   <button data-date="${t.start}">Показать в таблице на ${dateLabel(t.start)} ↑</button></div>`);
 }
 chart.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const d=button.dataset;
  if('year' in d||'from' in d){
   if('year' in d){
    const first=(+d.year-398)*384-offset;
    from=Math.max(first,0);to=+d.year?Math.min(end,first+384):end;
    step=+d.year?96:384;
   }else{from=+d.from;to=+d.to;step=+d.step}
   clear();layout();scroll.scrollLeft=0;
  }
  if('row' in d){
   const row=rows[d.row];
   show(row.label,'<div class="cm-list">'+row.indices.map(i=>{
    const t=terms[i];
    return `<button data-term="${i}"><strong>${people[t.id].name}</strong>${t.when}${t.note?' (примерно)':''}</button>`;
   }).join('')+'</div>');
  }
  if('term' in d)detail(terms[d.term]);
  if('date' in d){
   dialog.close();setDay(+d.date,true);dateButton.focus();$('.time').scrollIntoView();
  }
 });
 plot.addEventListener('pointerover',describe);
 plot.addEventListener('focusin',describe);
 plot.addEventListener('pointerout',clear);
 plot.addEventListener('focusout',clear);
 scroll.addEventListener('scroll',clear);
 window.addEventListener('scroll',clear,{passive:true});
 chart.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});
 document.addEventListener('eorii-change',()=>{
  if(version!==mode){clear();buildRows();layout()}
  else markDay();
 });
 buildRows();
 new ResizeObserver(layout).observe(chart);
}
