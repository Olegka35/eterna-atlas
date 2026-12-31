const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const modeButtons=all('header .modes button');
const seasons=['Зимних','Весенних','Летних','Осенних'];
const months=seasons.flatMap(s=>houses.map(h=>s+' '+h.name));
let day=0, mode=0, zoom=false, windowStart=0, span=calendarEnd;
const openHouses=new Set();
function parts(d){
  const offset=144+d;
  return [offset%24+1,Math.floor(offset/24)%16,398+Math.floor(offset/384)];
}
function dateLabel(d){
  const [n,m,y]=parts(d);
  return `${n} ${months[m]} ${y}`;
}
const clamp=(v,max)=>Math.max(0,Math.min(max,v));
const position=d=>(d-windowStart)*100/span+'%';
const visible=d=>d>=windowStart && d<=windowStart+span;
function drawScale(){
  const mid=clamp(585-windowStart,span)*100/span+'%';
  $('#bar').style.setProperty('--split',mid);
  $('#books').innerHTML=books.filter(([d])=>visible(d)).map(([d,n,name])=>
    `<button style="left:${position(d)}" data-day="${d}" title="${name} · ${d?dateLabel(d):'К началу шкалы. Действие романа начинается 1 Осенних Волн 397 года'}">${n}</button>`).join('');
  // Alternate heights for marks that would overlap, without changing their dates.
  const width=$('#rail').clientWidth;
  const used=[];
  $('#ticks').innerHTML=changes.filter(d=>d && visible(d)).map(d=>{
    let tier=0;
    while((d-used[tier])*width/span<25)tier++;
    used[tier]=d;
    return `<button data-day="${d}" style="left:${position(d)};--tier:${tier}" title="${dateLabel(d)}" aria-label="Смена состава · ${dateLabel(d)}"></button>`;
  }).join('');
  $('#scale').style.height=(89+24*(used.length-1))+'px';
}
function updateTime(){
  $('#dockDate').textContent=$('#date').textContent=dateLabel(day);
  $('#firstDay').disabled=$('#backEvent').disabled=$('#prev').disabled=day===0;
  $('#lastDay').disabled=day===calendarEnd;
  $('#forwardEvent').disabled=$('#next').disabled=day>=changes.at(-1);
  const [start,num,book]=books.findLast(([d])=>d<=day);
  $('.booktitle').textContent=num+' · '+book;
  $('#rail').setAttribute('aria-valuenow',day);
  $('#rail').setAttribute('aria-valuetext',dateLabel(day));
  $('#cursor').style.left=position(day);
  for(const b of all('#scale button')) b.classList.toggle('current',Number(b.dataset.day)===(b.parentNode.id==='books'?start:day));
  const [d,f,o]=events.findLast(([date,f,o])=>date<=day && (date===day || (mode?o!==null:f!==null)));
  const text=mode && o!==undefined?o:f;
  const note=text && uncertain[d] && (d!==593 || mode)?uncertain[d]:'';
  $('#event').innerHTML=`${d && day!==d?'<b>'+dateLabel(d)+' · </b>':''}${text || 'В этой версии изменений нет. Событие отражено в '+(mode?'фактической':'общепринятой')+' версии.'}${note?' <i>'+note+'</i>':''}`;
}
function setDay(d,center=false){
  day=clamp(Math.round(d),calendarEnd);
  if(center || !visible(day)){
    windowStart=clamp(day-Math.floor(span/2),calendarEnd-span);
    drawScale();
  }
  updateTime();
  renderHouses();
  document.dispatchEvent(new Event('eorii-change'));
}
function stepEvent(direction){
  const next=direction<0?changes.findLast(d=>d<day):changes.find(d=>d>day);
  if(next!==undefined)setDay(next);
}
$('#backEvent').onclick=$('#prev').onclick=()=>stepEvent(-1);
$('#forwardEvent').onclick=$('#next').onclick=()=>stepEvent(1);
const dock=$('#dock'), dateButton=$('#date'), hierarchy=$('#hierarchy');
function syncDock(){
  dock.hidden=dateButton.getBoundingClientRect().bottom>0 || hierarchy.getBoundingClientRect().bottom<=0;
}
window.addEventListener('scroll',syncDock,{passive:true});
new ResizeObserver(syncDock).observe(document.body);
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
     e.target.closest('input,select,textarea,[contenteditable],.eorii-chart') || $('dialog[open]'))return;
  if(e.key!=='ArrowLeft' && e.key!=='ArrowRight')return;
  if(hierarchy.getBoundingClientRect().bottom<=0)return;
  e.preventDefault();
  stepEvent(e.key==='ArrowLeft'?-1:1);
});
$('#zoom').onclick=()=>{
  zoom=!zoom;
  span=zoom?64:calendarEnd;
  $('#zoom').setAttribute('aria-pressed',zoom);
  $('#zoom').textContent=zoom?'Весь период':'Увеличить';
  setDay(day,true);
};
function jumpToBoundary(d){
  if(zoom) $('#zoom').click();
  setDay(d);
}
$('#firstDay').onclick=$('#reset').onclick=()=>jumpToBoundary(0);
$('#lastDay').onclick=$('#end').onclick=()=>jumpToBoundary(calendarEnd);
const modeGroups=[modeButtons,all('.dock-modes button'),all('.chart-modes button')];
function selectMode(n){
  if(mode===n)return;
  mode=n;
  for(const buttons of modeGroups)buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));
  setDay(day);
}
for(const buttons of modeGroups)buttons.forEach((button,n)=>button.onclick=()=>selectMode(n));
$('#scale').onclick=e=>{
  if(e.target.dataset.day) setDay(+e.target.dataset.day);
};
const rail=$('#rail');
function pointerDay(e){
  const r=rail.getBoundingClientRect();
  return windowStart+clamp(Math.round(span*(e.clientX-r.left)/r.width),span);
}
rail.onpointerdown=e=>{
  if(e.button!==0)return;
  rail.setPointerCapture(e.pointerId);
  setDay(pointerDay(e));
};
rail.onpointermove=e=>{
  const d=pointerDay(e);
  if(rail.hasPointerCapture(e.pointerId))setDay(d);
  const tip=$('#hoverDate');
  tip.hidden=false;tip.textContent=dateLabel(d);
  tip.style.left=`clamp(90px, ${position(d)}, 100% - 90px)`;
};
rail.onpointerleave=rail.onpointerup=rail.onpointercancel=()=>$('#hoverDate').hidden=true;
rail.onkeydown=e=>{
  const steps={ArrowDown:-1,ArrowUp:1,Home:-day,End:calendarEnd-day,PageDown:-24,PageUp:24};
  if(Object.hasOwn(steps,e.key)){e.preventDefault();setDay(day+steps[e.key])}
};
new ResizeObserver(()=>{drawScale();updateTime()}).observe(rail);

const [number,month,year]=all('#pick select');
function options(el,items){el.replaceChildren(...items.map(v=>new Option(v)))}
options(year,[398,399,400]); options(month,months); options(number,Array.from({length:24},(_,i)=>i+1));
function bounds(){
  const start=(+year.value-398)*384-144;
  for(const [i,opt] of Array.from(month.options).entries())opt.disabled=start+i*24<0 || start+i*24>calendarEnd;
  if(month.selectedOptions[0].disabled)month.selectedIndex=+year.value===398?6:9;
  const last=calendarEnd-start-month.selectedIndex*24;
  for(const opt of number.options)opt.disabled=+opt.value>last+1;
  if(+number.value>last+1)number.value=last+1;
}
year.onchange=month.onchange=bounds;
$('#dockDate').onclick=$('#date').onclick=()=>{
  const [n,m,y]=parts(day); year.value=y;month.selectedIndex=m;number.value=n;
  bounds();$('#picker').showModal();
};
$('#cancel').onclick=()=>$('#picker').close();
$('#pick').onsubmit=e=>{
  e.preventDefault();setDay((year.value-398)*384+month.selectedIndex*24+Number(number.value)-145,true);$('#picker').close();
};

// Only the displayed date controls the succession. A returned incumbent loses the former-holder badge.
function noteFor(id,at=day){
  const notes={
    I97:'Титул Шандора указан предположительно. В первых шести книгах он не подтверждён.',
    B106:'По старшинству место полагалось Жермону, старшему брату Ги. Жермона лишили титула и права наследования и выслали в Торку. Поэтому графом Ариго и Кровным Вассалом считается Ги.',
    B115:'Квентин старше Габриэля. Он отказался от графского титула в пользу брата и принял духовный сан. В схеме показан по старшинству.',
    B82:'Альдо пожаловал Удо титул графа Гонта при живом старшем брате Конраде.',
    B42:'Альдо пожаловал Мариусу графский титул при жизни его отца Герберта, отказавшегося от притязаний на титул и наследство.',
    B63:at<628?'Борнов считают ближайшими прямыми потомками графов Гонт.':
      at<811?'Титул графа Гонта вакантен. Помимо Конрада Борна, на него претендуют Бонавентур Гонт и Август Штанцлер.':
      'На вакантный титул графа Гонта претендуют Конрад Борн и Бонавентур Гонт. До своей гибели на него также претендовал Август Штанцлер.',
    B7:at<624?'Права Карлионов оспаривает агарисская ветвь рода.':'',
    B2:at>=749?'После гибели Альдо появились веские основания полагать, что в его жилах не текла кровь Раканов.':''
  };
  return notes[id] || '';
}
function fallbackPortrait(event){
  const img=event.target;
  if(img.dataset.shield) {
    img.src=shieldPath(img.dataset.shield);
    delete img.dataset.shield;
    return;
  }
  const person=img.closest('[data-person]');
  if(person && img.getAttribute('src')===imagePath(person.dataset.person))
    img.src=imagePath(person.dataset.person,0);
}
$('#hierarchy').addEventListener('error',fallbackPortrait,true);
function portrait(id,dead=false){
  const crest=shields[id]||crests[id];
  return `<button class="picture ${crest?'crest':''} ${dead?'lost':''}" data-person="${id}" aria-label="Увеличить · ${people[id].name}"><img loading="lazy" decoding="async" src="${imagePath(id)}" alt="${crest?'Герб':'Портрет'}"></button>`;
}
function personLink(id,label=people[id].name){
  const key=profileIds[id];
  if(!key)return label;
  return `<a class="person-link" href="../characters/index.html#person-${key}" target="_blank" rel="noopener" title="Карточка персонажа в новой вкладке">${label}</a>`;
}
function caption(id,dead=false){
  const note=noteFor(id);
  const name=personLink(id);
  const disputed=['B106','B115','B82','B42'].includes(id);
  return `<div class="caption"><b>${dead?'<s>'+name+'</s>':disputed?'<em>'+name+'</em>':name}</b>
    <div>${dead?(id==='B2'?'Род Раканов считается пресёкшимся':'Род пресёкся'):titleFor(id,day)}</div>
    ${note?`<details class="note" ${dead?'open':''}><summary>Примечание</summary>${note}</details>`:''}</div>`;
}
function seat(line,index){
  const id=holder(line,day);
  if(!id && index) return '<div class="seat vacant"><div aria-hidden="true">◇</div>Отсутствует</div>';
  const key=id || 'B5';
  return `<div class="seat ${index?'':'lord'}">${portrait(key,!id)}${caption(key,!id)}</div>`;
}
function historyFor(id,lines){
  if(id==='B16')return 'former';
  if(mode && id==='B77')return 'vassal';
  const index=lines.findIndex(line=>Array.isArray(line)&&line.some(([start,key])=>key===id && start<=day));
  return index<0?'':index===0?'former':'vassal';
}
function relatives(i,lines){
  const active=lines.map(l=>holder(l,day));
  let count=0, html='';
  for(const [family,ids] of Object.entries(families[mode][i])){
    const list=ids.split(' ').filter(id=>!active.includes(id) && !(people[id].birth>day));
    if(!list.length)continue;
    count+=list.length;
    let note='';
    if(family==='Оллары')note='При дворе ходили слухи, что отцом детей Катарины был Рокэ Алва.'+(day>=623?' Альдо собирался признать Карла Борраской и будущим Повелителем Ветров.':'');
    if(family==='Давенпорты')note='У Чарльза четыре брата. Один из них, Эндрю, учился в Лаик. Имена остальных троих неизвестны.';
    if(family==='Карлионы' && day>=600)note='За Фердинандом закреплён титул виконта Давена, который прежде носил Чарльз Давенпорт.';
    if(family==='Придды · ветвь Вальтера')note='Вальтер — внебрачный сын Олафа Борна. Габриэла приходится Карлу Борну и вдовой, и племянницей.';
    if(family==='Карои / Мекчеи')note='Гашпар — сын Шандора. Матильда Ракан, урождённая Мекчеи, принадлежит к Дому Молний.';
    if(family==='Придды')note='Штефан-Фердинанд считался братом Вальтера.';
    const names=list.map(id=>{
      const person=people[id];
      let name=person.name;
      if(id==='B53' && day<744)name='Карл Оллар';
      if(id==='B94')name+=', маркиз Эр-При';
      if(id==='B95')name+=', барон Тизо';
      if(id==='B97')name+=', граф Дорак';
      const link=personLink(id,name);
      const label=person.death<=day?'<s>'+link+'</s>':link;
      return `<li><span class="${person.female?'female':''} ${historyFor(id,lines)}">${label}</span>${person.year?' <time>'+person.year+'</time>':''}${id==='Margaret'?' · судьба неизвестна':''}</li>`;
    });
    html+=`<h4>${family}</h4><ul>${names.join('')}</ul>${note?'<p>'+note+'</p>':''}`;
  }
  return `<details class="family" ${openHouses.has(i)?'open':''}><summary>Другие известные представители <b>${count}</b></summary>${html}</details>`;
}
let lastFrame='';
function renderHouses(){
  const key=[mode,events.findLast(([d])=>d<=day)[0],day>=240,day>=600,day>=623].join('/');
  if(lastFrame===key)return;
  lastFrame=key;
  const [top,...groups]=rosters[mode];
  const current=holder(top,day), id=current||'B2';
  const crown=$('#crown');
  crown.className=(mode?'public':'actual')+(current?'':' ended');
  crown.innerHTML=`<div class="royal">
    <div class="medallion">${portrait(id,!current)}${mode?`<img class="beast" data-shield="Раканы-древний-зверь" src="${shieldPath('Раканы-древний-зверь',true)}" alt="Древний Зверь Раканов">`:''}</div>
    <div><small>Ракан</small>${caption(id,!current)}</div>
    </div><p>По одной из гипотез, Ракан может обращаться к силе любой из четырёх стихий или соединять их все.</p>`;
  $('#houses').innerHTML=houses.map(({name,shields,colors},i)=>{
    const lines=groups[i];
    return `<section class="house ${colors[mode]}">
      <h2><span><img data-shield="${shields[mode]}" src="${shieldPath(shields[mode],true)}" alt="Герб · ${shields[mode]}"></span>Дом ${name}</h2>
      <h3>Повелитель ${name}</h3>${seat(lines[0],0)}
      <h3>Кровные Вассалы</h3><div class="retinue">${lines.slice(1).map((line,j)=>seat(line,j+1)).join('')}</div>
      ${relatives(i,lines)}</section>`;
  }).join('');
  all('.family').forEach((el,i)=>el.ontoggle=()=>{
    if(!el.isConnected)return;
    if(el.open)openHouses.add(i);else openHouses.delete(i);
  });
}
$('#hierarchy').onclick=e=>{
  const target=e.target.closest('[data-person]');
  if(!target)return;
  const id=target.dataset.person;
  $('#profile div').innerHTML=`<img src="${imagePath(id,0)}" alt=""><h3>${personLink(id)}</h3><p>${titleFor(id,day)}</p>${noteFor(id)?'<p>'+noteFor(id)+'</p>':''}`;
  $('#profile').showModal();
};
$('#close').onclick=()=>$('#profile').close();
all('dialog').forEach(el=>el.onclick=e=>{
  if(e.target===el && (e.clientX<el.getBoundingClientRect().left || e.clientX>el.getBoundingClientRect().right || e.clientY<el.getBoundingClientRect().top || e.clientY>el.getBoundingClientRect().bottom))el.close();
});
function inheritance(){
  const f=$('#father').checked,m=$('#mother').checked;
  const [son,daughter]=all('.children strong');
  son.textContent=f?'Эорий':'Не эорий';
  daughter.textContent=f&&m?'Эория':'Не эория';
  son.classList.toggle('gift',f);
  daughter.classList.toggle('gift',f&&m);
  $('#result').textContent=f?(m?'Оба ребёнка наследуют эорийность.':'Сын наследует эорийность от отца. Дочь показана в родословной, хотя сама эорией не является.'):
    m?'Материнской линии недостаточно. Ни сын, ни дочь не наследуют эорийность.':'У детей этой пары нет эорийности.';
}
$('#father').onchange=$('#mother').onchange=inheritance;
function choice(selector,action,initial){
  const buttons=all(selector+' button');
  buttons.forEach((b,i)=>b.onclick=()=>{
    buttons.forEach((other,j)=>other.setAttribute('aria-pressed',i===j));
    action(i);
  });
  buttons[initial].click();
}
choice('.succession',i=>{
  $('#bond').setAttribute('d',['M160 38L80 98','M160 38L240 98','M160 38L48 178','M160 38L166 178'][i]);
  $('#successionText').textContent=[
    'С каждой стихией в один момент связан только один Повелитель. Сейчас это отец.',
    'Повелительство может перейти к брату прежнего Повелителя.',
    'Старший сын — привычный кандидат, но старшинство не гарантирует ему Повелительства.',
    'Связь может перейти к младшему сыну, даже если старший брат жив.'
  ][i];
},0);
choice('#elements',i=>{
  // Сверху по часовой стрелке — Скалы, Волны, Молнии, Ветры.
  $('.orbit').style.background='conic-gradient(from -45deg, '+[0,2,3,1].map((h,j)=>
    (i===4 || i===h?['#614631','#23629c','#226c50','#ac3435'][h]:'#d8d1c1')+' '+j*25+'% '+(j+1)*25+'%').join(',')+')';
  $('#elementText').textContent=i===4?'По одной из гипотез, Ракан может соединить силы всех четырёх стихий. Лектор связывает их совместное действие с катаклизмом, вошедшим в хроники под именем Зверя.':
    'Ракан может воспользоваться потоком, связывающим стихию с Повелителем '+houses[i].name+', и действовать в его роли.';
},4);
$('[data-jump]').onclick=e=>{
  setDay(+e.currentTarget.dataset.jump,true);$('#date').focus();$('.time').scrollIntoView();
};
all('[data-character]').forEach(el=>{el.innerHTML=personLink(el.dataset.character,el.textContent)});
inheritance();drawScale();setDay(0);
