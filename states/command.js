{
 const root=new URL('../',document.currentScript.src);
 const {day,end,seasons,adjectives,months}=serviceCalendar;
 const occupation=taligCommand.capital;
 const goldBand='<div class="cm-regimes" aria-hidden="true"></div>';
 const grille='<svg class="cm-grille" viewBox="0 0 18 18" aria-hidden="true"><rect x="1" y="1" width="16" height="16" rx="2"/><path d="M5 1v16M9 1v16M13 1v16M1 6h16M1 12h16"/></svg>';
 const roleName=row=>row.role+(row.place?' · '+row.place:'');
 function chartElement({rows,people,capital,glossary}){
 const title=capital?'Военачальники Талига':'Корона и высшие чины Талига';
 const titleId=capital?'cm-title':'office-title';
 const terms=rows.flatMap((row,rowIndex)=>row.terms.map(term=>({
  rowIndex,role:roleName(row),...term,start:day(term.from),stop:day(term.to)
 })));
 function bar(term,i){
  const {name,color}=people[term.who];
  const classes=['cm-bar','cm-'+color];
  if(term.captive)classes.push('cm-captive');
  if(term.lane)classes.push('cm-lane-'+term.lane);
  if(term.acting)classes.push('cm-acting');
  if(term.acting||term.captive||term.minor||term.confirmed)classes.push('cm-hatched');
  if(term.uncertain)classes.push('cm-uncertain');
  const label=term.role+' · '+name+(term.acting?' (и. о.)':'')+(term.captive?' · В заключении':'')+' · '+term.when;
  return `<button type="button" class="${classes.join(' ')}" data-term="${i}" data-who="${term.who}"
   aria-label="${label}" aria-haspopup="dialog"><span></span></button>`;
 }
 return class CommandChart extends HTMLElement{
  disconnectedCallback(){this.observer?.disconnect()}
  connectedCallback(){
   if(this.firstElementChild){this.observer.observe(this);return}
   let index=0;
   this.innerHTML=`
    <div class="cm-caption"><h3>${title}</h3><span>398–400 гг. Круга Скал</span></div>
    <div class="cm-jump" aria-label="Масштаб времени">
     <button type="button" data-start="0" data-size="${end}">Все годы</button>
     ${[398,399,400].map((year,i)=>`<button type="button" data-start="${384*i}" data-size="384">${year}</button>`).join('')}
     <span>Выберите сезон для увеличения или должность для списка имён.</span>
    </div>
    <div class="cm-scroll" role="region" aria-label="${title} по должностям и времени службы" tabindex="0">
     <div class="cm-plot">
      <div class="cm-axis"><div class="cm-label">Должность</div><div class="cm-scale"></div></div>
      ${rows.map((row,i)=>`<div class="cm-row${row.group?' cm-group':''}${row.terms.some(t=>t.lane)?' cm-split':''}" role="group" aria-label="${roleName(row)}">
       <button type="button" class="cm-label" data-row="${i}" aria-haspopup="dialog">${row.role}${row.place?`<em>${row.place}</em>`:''}</button>
       <div class="cm-track">${!capital||row.capital?goldBand:''}<div class="cm-lines" aria-hidden="true"></div>${row.terms.map(()=>bar(terms[index],index++)).join('')}</div>
      </div>`).join('')}
     </div>
    </div>
    <div class="cm-tip" hidden></div>
    <div class="cm-key">
     <span><b class="cm-gold-key"></b> Власть в столице захвачена Альдо Раканом</span>
     <span><i>И. о.</i> — исполнял обязанности</span>
     <span><b class="cm-sample"></b> Точные сроки неизвестны</span>
     ${capital?'':`<span>${grille} Заключение в Багерлее</span>
      <span><b class="cm-hatch-key"></b> В строке Катарины штриховкой отмечены заключение в Багерлее и период, когда Альдо и его сторонники не признавали её королевой.</span>
      <span>Такая же штриховка обозначает временное исполнение обязанностей, заключение Фердинанда II, несовершеннолетие Карла IV и первые дни службы Робера Эпинэ до подписания приказа Алвы.</span>`}
    </div>
    ${capital?`<div class="cm-note">* <strong>Морен</strong>, <strong>Леонард</strong> и <strong>Арнольд Манрики</strong> командовали гарнизоном Олларии. Их назначение на должность коменданта не подтверждено.</div>
    <div class="cm-note">Ромбом отмечены краткие назначения. Мартин Тристрам был комендантом Олларии один день, с 6-го по 7-й день Весенних Ветров 400 года.</div>`:
    `<div class="cm-note">Пустые участки означают, что назначение не установлено или должность не замещалась. Ромбом отмечены краткие назначения.</div>
     <section class="office-guide"><h3>Полномочия</h3><dl>${glossary.map(([role,description])=>`<div><dt>${role}</dt><dd>${description}</dd></div>`).join('')}</dl></section>`}
    <dialog aria-labelledby="${titleId}"></dialog>`;
   const scroll=this.querySelector('.cm-scroll'), plot=this.querySelector('.cm-plot');
   const dialog=this.querySelector('dialog');
   const buttons=[...this.querySelectorAll('.cm-bar')];
   const highlight=who=>{
    for(const b of buttons)b.classList.toggle('cm-lit',b.dataset.who===who);
   };
   const tip=this.querySelector('.cm-tip');
   const scale=this.querySelector('.cm-scale');
   let start=0,size=end;
   function layout(){
    const stop=Math.min(start+size,end),length=stop-start;
    const pct=n=>100*n/length+'%';
    const coords=(a,b)=>'left:'+pct(a-start)+';width:'+pct(Math.min(b,stop)-a);
    const blocks=(step,label,interactive=false)=>{
     let html='';
     for(let i=start;i<stop;i+=step){
      const style=coords(i,i+step);
      html+=interactive?`<button type="button" style="${style}" data-start="${i}" data-size="${step}">${label(i)}</button>`
       :`<div style="${style}">${label(i)}</div>`;
     }
     return html;
    };
    const season=i=>seasons[Math.floor(i/96)%4];
    const month=i=>months[Math.floor(i/24)%4];
    const year=i=>398+Math.floor(i/384);
    const monthTitle=i=>adjectives[Math.floor(i/96)%4]+' '+month(i)+' · '+year(i);
    const top=size===end?blocks(384,i=>'<span>'+year(i)+' г. К.С.</span>',true)
     :size===384?blocks(96,i=>season(i)+' '+year(i),true)
     :blocks(24,monthTitle,size===96);
    const bottom=size===end?blocks(96,season,true):size===384?blocks(24,month,true)
     :blocks(1,i=>i%24===0||[5,10,15,20].includes(i%24+1)||size===24?i%24+1:'');
    plot.classList.toggle('cm-daily',size<=96);
    plot.classList.toggle('cm-month',size===24);
    scale.innerHTML=`<div class="cm-years">${top}</div><div class="cm-seasons">${bottom}</div>${capital?'':goldBand}`;
    const marks=blocks(size===end?96:size<=96?1:24,()=>'');
    for(const lines of plot.querySelectorAll('.cm-lines'))lines.innerHTML=marks;
    for(const gold of plot.querySelectorAll('.cm-regimes')){
     const a=Math.max(day(occupation.from),start),b=Math.min(day(occupation.council),stop);
     gold.hidden=b<=a;
     if(!gold.hidden)gold.style.cssText=coords(a,b);
    }
    const pixels=scale.clientWidth/length;
    buttons.forEach((button,i)=>{
     const t=terms[i],a=Math.max(start,t.start),b=Math.min(stop,t.stop);
     button.hidden=b<=a;
     if(button.hidden)return;
     const w=(b-a)*pixels;
     button.style.cssText=coords(a,b);
     if(t.periods){
      for(const mark of button.querySelectorAll('.cm-status'))mark.remove();
      for(const period of t.periods){
       const left=Math.max(a,day(period.from)),right=Math.min(b,day(period.to));
       if(right<=left)continue;
       const mark=document.createElement('b');
       mark.className='cm-status';
       mark.style.left=100*(left-a)/(b-a)+'%';
       mark.style.width=100*(right-left)/(b-a)+'%';
       mark.setAttribute('aria-hidden','true');
       if(period.captive)mark.innerHTML=grille;
       mark.onpointerenter=e=>{if(e.pointerType!=='touch')describe(button,period,mark)};
       mark.onpointerleave=()=>{if(button.matches(':hover'))describe(button)};
       button.append(mark);
      }
     }
     if(t.confirmed){
      const until=Math.max(a,Math.min(day(t.confirmed),b));
      button.style.setProperty('--hatched',100*(until-a)/(b-a)+'%');
     }
     button.classList.toggle('cm-pin',w<15);
     button.classList.toggle('cm-stack',w<15 && buttons[i-1]?.classList.contains('cm-pin') &&
      !buttons[i-1].hidden && terms[i-1].rowIndex===t.rowIndex && terms[i-1].stop===t.start);
     button.classList.toggle('cm-short',w<110);
     button.classList.toggle('cm-compact',w<70 && !!(t.short||t.compact));
     const name=people[t.who].name;
     const parts=name.split(' ');
     const initials=parts.map(p=>p[0]).join('');
     const last=parts.at(-1);
     const label=button.firstElementChild;
     const sub=t.lane&&capital&&w>85?`<small>${t.label||t.role}</small>`:'';
     const suffix=t.garrison?'*':t.acting?' <i>и. о.</i>':'';
     const options=t.captive?[grille+' '+t.short,grille+' '+name,grille+' Ф. II',grille,grille,'']:
      [sub+(t.short||name)+suffix,name+suffix,t.compact||t.short||last+suffix,last,initials,''];
     label.innerHTML=w<15?'':options[0];
     button._options=options;
    });
    // Укоротить подпись только там, где она действительно не помещается.
    let fitting=buttons.filter(b=>!b.hidden&&b.firstElementChild.textContent);
    for(let choice=1;choice<=5&&fitting.length;choice++){
     fitting=fitting.filter(b=>{
      const label=b.firstElementChild;
      return label.scrollWidth>label.clientWidth+1||label.offsetHeight>b.clientHeight-3;
     });
     for(const b of fitting)b.firstElementChild.innerHTML=b._options[choice];
    }
   }
   const zoom=(from,span)=>{
    start=from;size=span;
    for(const b of this.querySelectorAll('.cm-jump button')){
     b.setAttribute('aria-pressed',span===end?+b.dataset.size===end:
      +b.dataset.size===384&&Math.floor(from/384)===+b.dataset.start/384);
    }
    scroll.scrollLeft=0;
    layout();
   };
   zoom(0,end);
   this.observer=new ResizeObserver(layout);
   this.observer.observe(this);
   const describe=(b,period,anchor=b)=>{
    highlight(b.dataset.who);
    const t=terms[+b.dataset.term];
    tip.innerHTML=`<strong>${people[t.who].name} · ${period?.title||(t.captive?'В Багерлее':t.role)}</strong><br>${period?.when||t.when}`;
    tip.hidden=false;
    const rect=anchor.getBoundingClientRect();
    const x=(Math.max(rect.left,scroll.getBoundingClientRect().left)+Math.min(rect.right,scroll.getBoundingClientRect().right))/2;
    tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,x-tip.offsetWidth/2))+'px';
    tip.style.top=(rect.top>tip.offsetHeight+10?rect.top-tip.offsetHeight-6:rect.bottom+6)+'px';
   };
   const detail=i=>{
    const term=terms[i],person=people[term.who];
    const other=terms.map((t,j)=>t.who===term.who&&i!==j?
     `<button type="button" data-term="${j}">${t.role} · ${t.when} →</button>`:'').join('');
    dialog.innerHTML=`
     <form method="dialog"><strong>${term.role}</strong><button aria-label="Закрыть" autofocus>×</button></form>
     <div class="cm-body">
      <h4 id="${titleId}">${person.name}${term.acting?' <i>и. о.</i>':''}</h4>
      <div class="cm-period">${term.when}</div>
      <p>${term.note}</p>
      ${(term.periods||[]).map(p=>`<div class="cm-period">${p.captive?grille:''} ${p.title}<br>${p.when}</div><p>${p.note}</p>`).join('')}
      ${person.id?`<a class="cm-person" href="${root}characters/index.html#person-${person.id}" target="_blank" rel="noopener">Карточка персонажа ↗</a>`:''}
      <div class="cm-refs"><strong>Эпизоды книг</strong>
       ${term.refs.map(([id,label])=>`<a href="${root}library/index.html#${id}">${label}</a>`).join('')}
      </div>
      ${other?`<div class="cm-refs"><strong>Другие периоды службы</strong>${other}</div>`:''}
     </div>`;
    tip.hidden=true;
    if(!dialog.open) dialog.showModal();
    else dialog.querySelector('button').focus();
    dialog.scrollTop=0;
    highlight(term.who);
   };
   const showRow=i=>{
    const items=terms.map((t,j)=>t.rowIndex!==i?'':`
     <button type="button" data-term="${j}">
      <strong>${people[t.who].name}${t.acting?' (и. о.)':''}</strong>
       ${t.captive?'В Багерлее · ':t.role===roleName(rows[i])?'':t.role+' · '}${t.when}
     </button>`).join('');
    dialog.innerHTML=`<form method="dialog"><strong id="${titleId}">${roleName(rows[i])}</strong><button aria-label="Закрыть" autofocus>×</button></form>
      <div class="cm-list">${items}</div>`;
    dialog.showModal();
    dialog.scrollTop=0;
   };
   this.onclick=e=>{
    const b=e.target.closest('button');
    if(b?.hasAttribute('data-row'))showRow(+b.dataset.row);
    if(b?.hasAttribute('data-term'))detail(+b.dataset.term);
    if(b?.hasAttribute('data-start'))zoom(+b.dataset.start,+b.dataset.size);
    if(e.target===dialog)dialog.close();
   };
   const clear=()=>{tip.hidden=true;if(!dialog.open)highlight(null)};
   for(const button of buttons){
    button.onpointerenter=e=>{if(e.pointerType!=='touch')describe(button)};
    button.onfocus=()=>{if(button.matches(':focus-visible'))describe(button)};
    button.onblur=button.onpointerleave=clear;
   }
   this.addEventListener('keydown',e=>{if(e.key==='Escape')clear()});
   scroll.onscroll=clear;
   this.addEventListener('wheel',clear,{passive:true});
   dialog.onclose=()=>{tip.hidden=true;highlight(document.activeElement?.dataset.who)};
  }
 }
 }
 customElements.define('talig-command',chartElement(taligCommand));
 customElements.define('talig-offices',chartElement(taligOffices));
}
