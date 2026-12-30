// «Лик Победы», приложение I. Состав при возобновлении договора в 293 г. К.С.
const signatories=new Set([
 'agaria','alat','ardora','bergmark','bordon','gayifa','gaunau','driksen',
 'yerna','kageta','norueg','talig','urgot','ulapp','felp','flavion'
]);

// На схеме соприкосновение в одной точке не считается общей границей.
function findLandNeighbours(){
 const borders=new Map();
 const neighbours=new Map(mapCountries.map(c=>[c.id,new Set()]));
 for(const {id} of mapCountries){
  const points=routes[id].join(' ').split(' ');
  let prev=points.at(-1);
  for(const point of points){
   if(point===prev) continue;
   const edge=prev<point?prev+' '+point:point+' '+prev;
   const other=borders.get(edge);
   if(other && other!==id){
    neighbours.get(id).add(other);
    neighbours.get(other).add(id);
   }else borders.set(edge,id);
   prev=point;
  }
 }
 return neighbours;
}
const landNeighbours=findLandNeighbours();

function pact(c){
 if(c.id==='klavia') return ['unknown','Статус не указан'];
 return signatories.has(c.id)?['signed','Участник']:['outside','Вне договора'];
}

function relationRows(c){
 const [key,status]=pact(c);
 const neighbours=landNeighbours.get(c.id);
 const links=(label,ids)=>{
  const items=mapCountries.filter(other=>ids.has(other.id))
   .sort((a,b)=>a.name.localeCompare(b.name,'ru'))
   .map(other=>`<a href="#${other.id}">${other.name}</a>`);
  return items.length?`<div><dt>${label}</dt><dd>${items.join(', ')}</dd></div>`:'';
 };
 return `<dl class="relations">
  <div class="pact ${key}"><dt>Золотой договор</dt><dd>${status}</dd></div>
  ${links('Сухопутные соседи',neighbours)}
  ${links('Другие связи',new Set(c.related))}
 </dl>`;
}


// Цвет поля, центр подписи страны, точка столицы и начало подписи столицы.
// Если подпись вынесена за береговую линию, добавляется линия-выноска.
const mapLabels={
 driksen:['#435471',717,409,648,312,662,318],
 gaunau:['#6bab75',954,289,939,353,950,344],
 flavion:['#da9e81',801,119,837,197,801,145,'outside'],
 norueg:['#b19ace',1334,232,1341,343,1334,258,'outside'],
 kirriak:['#cf937a',1540,310,1487,422,1540,336,'outside'],
 kadana:['#ee9a50',1215,390,1328,424,1318,421,'end'],
 bergmark:['#61c6c5',956,506,930,527,941,538],
 talig:['#d76566',966,764,912,678,926,686],
 ardora:['#85abc8',312,583,445,612,null,null,'outside'],
 ulapp:['#b1bb78',331,709,489,699,null,null,'outside'],
 holta:['#d2a2ae',1468,646,1460,714,1460,748,'middle'],
 gazarea:['#96b99d',1724,499,1615,519,null,null,'outside'],
 nuhu:['#ab97c5',1747,705,1659,731,null,null,'outside'],
 kageta:['#649be1',1430,993,1287.5,956,1300,957],
 bakria:['#bc6c3e',1214,936],
 yerna:['#b2b877',1730,1125,1583,1116,null,null,'outside'],
 gayifa:['#e7e5da',1344,1150,1264,1209,1278,1216],
 agaria:['#efd16a',944,1054,923,1065,935,1088],
 agaris:['#fff',926,1230,935,1154,null,null,'outside'],
 klavia:['#b395cf',1005,1300,1044,1190,null,null,'outside'],
 alat:['url(#alat-field)',987,1011,960,985,968,977],
 urgot:['#65b2db',589,1007,747,1009,589,1033,'outside'],
 felp:['#a9dad4',557,1110,687,1058,null,null,'outside'],
 bordon:['#487cba',744,1160,830,1068,null,null,'outside']
};
const taligTowns=[
 ['Алвасете',275,932],['Тронко',1089,873],['Надор',1062,570]
];

function treatyStatus(c){
 if(c.id==='klavia') return 'Статус в Золотом договоре не указан';
 return signatories.has(c.id)?'Участник Золотого договора':'Вне Золотого договора';
}

function mapLabel(c){
 const [,x,y,cx,cy,tx,ty,align]=mapLabels[c.id];
 const outside=align==='outside';
 const anchor=outside?'middle':align||'start';
 const size=['talig','gayifa'].includes(c.id)?36:['bergmark','bakria','alat','agaria'].includes(c.id)?18:24;
 const leader=outside?`<path class="leader" d="M${cx} ${cy} L${x} ${y+(ty?31:-5)}"/>`:'';
 const town=tx?`<text x="${tx}" y="${ty}" text-anchor="${anchor}">${c.capital}</text>`:'';
 const marker=cx?`<circle class="seat" cx="${cx}" cy="${cy}" r="7"/><circle cx="${cx}" cy="${cy}" r="3.5"/>`:'';
 return `<a href="#${c.id}" tabindex="-1" aria-hidden="true">
  ${leader}${marker}${town}
  <text class="nation" font-size="${size}" text-anchor="middle" x="${x}" y="${y}">${c.name}</text>
 </a>`;
}

function landPath(id){
 const island=id==='talig'?'M341 1034L361 1027 372 1005 390 1014 411 1006 394 1036 403 1060 374 1055 364 1061 348 1051Z':'';
 return 'M'+routes[id].join(' ')+'Z'+island;
}

function countryLocator(c,href='#map-'+c.id){
 const lands=Object.keys(routes).filter(id=>id!==c.id)
  .map(id=>`<path d="${landPath(id)}"/>`).join('');
 return `<a class="locator" href="${href}" aria-label="Показать на карте — ${c.name}">
  <svg viewBox="170 90 1650 1280" aria-hidden="true">
   <g stroke="#a99f86" stroke-width="6" fill="#fbf3dd">${lands}</g>
   <path d="${landPath(c.id)}" stroke="#892637" stroke-width="12" fill="#ab3044" stroke-linejoin="round"/>
  </svg>
  <span>${c.name}<br><span>На карте ↗</span></span>
 </a>`;
}

function politicalMap(){
 const lands=mapCountries.map(c=>{
  const [status]=pact(c);
  return `<a href="#${c.id}" aria-label="${c.name}" class="land ${status}">
   <title>${c.name}${c.capital&&c.capital!==c.name?' · '+c.capital:''} · ${treatyStatus(c)}</title>
   <path fill="${mapLabels[c.id][0]}" d="${landPath(c.id)}"/>
  </a>`;
 }).join('');
 return `<svg class="political" viewBox="170 70 1650 1310" xmlns="http://www.w3.org/2000/svg" aria-label="Политическая карта Золотых Земель">
 <defs><pattern id="sea" width="65" height="65" patternUnits="userSpaceOnUse">
  <path d="M65 0H0V65" stroke="#427474" stroke-opacity=".15" fill="none"/>
 </pattern>
 <linearGradient id="alat-field" x2="1" y2="1">
  <stop offset="48%" stop-color="#423b3c"/><stop offset="48%" stop-color="#eec46e"/>
  <stop offset="51%" stop-color="#eec46e"/><stop offset="51%" stop-color="#bb3f37"/>
 </linearGradient></defs>
 <rect x="170" y="70" width="1650" height="1310" fill="url(#sea)"/>
 <g class="seas">
  <text x="420" y="150">Полночное море</text>
  <text transform="translate(278 456) rotate(-65)">Устричное море</text>
  <text transform="translate(1735 240) rotate(64)">Холтийское море</text>
  <text x="600" y="1285">Померанцевое море</text>
 </g>
 <path class="islands" d="M1069 172l24-20 26-18 36 8 31-17-13 30 31 26 35-6-28 35-45 23 4-24-34-15-18-41-32 29-16 2Z
 M532 1041l8 6-6 4Z M565 1036l17 3-5 12-10-3Z M545 1062l13 6-8 13-7-8Z M571 1085l27-3 7 16-16 1Z
 M614 1127l11-4 12 7-13 15-9-4Z M631 1094l11-9 10 10-10 10Z M646 1113l12 4 16 9-14 4 2 11-10-4Z
 M690 1133l13 6-9 8Z M718 1121l11 12 21 8-4 8-21 3-9-16Z M756 1153l14 2-3 14-12-2Z M780 1177l18-5 6 7-14 6Z"/>
 <path class="mountains" d="M${routes.sagranne.join(' ')}Z"/>
 ${lands}
 <g class="names">
  ${mapCountries.map(mapLabel).join('')}
  <a href="#talig" tabindex="-1" aria-hidden="true">
   ${taligTowns.map(([name,x,y])=>`<circle cx="${x}" cy="${y}" r="4"/><text x="${x+10}" y="${y+6}">${name}</text>`).join('')}
   <text class="province" x="724" y="646">Придда</text>
   <text class="province" x="827" y="841">Эпинэ</text>
   <text class="province" x="1150" y="514">Надор</text>
   <text class="province" transform="translate(384 898) rotate(-12)">Кэналлоа</text>
   <text class="province" x="804" y="580">Ноймаринен</text>
   <text class="province" x="1140" y="839">Вараста</text>
  </a>
  <text class="province" transform="translate(1352 690) rotate(-71)">Сагранна</text>
 </g>
 </svg>`;
}

const mapView={zoom:1,x:0.5,y:0.5,treaty:false};
function countryMap(){
 return `<div class="map-tools">
  <label><input type="checkbox" id="treaty" ${mapView.treaty?'checked':''}>Государства Золотого договора</label>
  <div>
   <button type="button" data-action="out" aria-label="Уменьшить карту">−</button>
   <button type="button" data-action="in" aria-label="Увеличить карту">+</button>
   <button type="button" data-action="reset">Вся карта</button>
  </div>
 </div>
 <div class="map-window" tabindex="0" role="region" aria-label="Карта Золотых Земель">
  ${politicalMap()}
 </div>
 <div class="map-key">
  <span class="normal-key">◉ Столица &nbsp; ● Город &nbsp; <em>Курсивом обозначены области</em></span>
  <span class="gold-key"><i></i>Участники · 16 <i></i>Вне договора · 7 <i></i>Статус не указан · 1</span>
  <a href="#list">К списку государств ↓</a>
 </div>
 <details class="map-source"><summary>О карте и Золотом договоре</summary>
 <p>Состав участников дан на момент возобновления договора в 293 г. К.С. по приложению I к «Лику Победы». Границы показаны схематично по физической карте Золотых Земель с учётом появления Бакрии в 398 г. К.С. Её столица не установлена.</p>
 <p>Основные цвета взяты с полей щитов. Для стран без гербов в атласе цвета условны. У городов-государств и одноимённых столиц название указано один раз.</p></details>`;
}

function mountMap(selectedHref){
 const frame=main.querySelector('.map-window'),paper=frame.firstElementChild;
 const buttons=main.querySelector('.map-tools div'),toggle=main.querySelector('#treaty');
 const view=mapView;
 if(selectedHref){
  const links=[...paper.querySelectorAll('a')].filter(a=>a.getAttribute('href')===selectedHref);
  for(const a of links) a.classList.add('selected');
  const {x,y,width,height}=links.find(a=>a.classList.contains('land')).getBBox();
  const box=paper.viewBox.baseVal;
  view.x=(x+width/2-box.x)/box.width;
  view.y=(y+height/2-box.y)/box.height;
  view.zoom=Math.max(1,Math.min(frame.clientWidth<760?3.375:2.25,.82*box.width/width,.82*box.height/height));
 }
 let drag;
 function layout(){
  const width=frame.clientWidth*view.zoom;
  paper.style.width=width+'px';
  frame.scrollLeft=view.x*width-frame.clientWidth/2;
  frame.scrollTop=view.y*paper.clientHeight-frame.clientHeight/2;
  buttons.querySelector('[data-action="out"]').disabled=view.zoom===1;
  buttons.querySelector('[data-action="in"]').disabled=view.zoom===6;
 }
 function remember(){
  view.x=(frame.scrollLeft+frame.clientWidth/2)/paper.clientWidth;
  view.y=(frame.scrollTop+frame.clientHeight/2)/paper.clientHeight;
 }
 toggle.onchange=()=>{
  view.treaty=toggle.checked;
  frame.classList.toggle('treaty',view.treaty);
 };
 toggle.onchange();
 buttons.onclick=e=>{
  remember();
  switch(e.target.dataset.action){
   case 'reset': Object.assign(view,{zoom:1,x:.5,y:.5});break;
   case 'in': view.zoom=Math.min(6,view.zoom*1.5);break;
   case 'out': view.zoom=Math.max(1,view.zoom/1.5);break;
   default:return;
  }
  layout();
 };
 // Подсвечиваем целиком территорию даже при наведении на выносную подпись.
 function highlight(e){
  const href=e.target.closest('a')?.getAttribute('href');
  for(const a of paper.querySelectorAll('a')) a.classList.toggle('active',a.getAttribute('href')===href);
 }
 paper.onpointerover=paper.onfocusin=highlight;
 paper.onpointerleave=paper.onfocusout=()=>highlight({target:paper});
 // Различаем клик по стране и перетаскивание увеличенной карты мышью.
 frame.ondragstart=()=>false;
 frame.onpointerdown=e=>{
  drag=null;
  if(e.pointerType==='mouse'&&e.button===0&&view.zoom>1)
   drag={x:e.clientX,y:e.clientY,left:frame.scrollLeft,top:frame.scrollTop};
 };
 frame.onpointermove=e=>{
  if(!drag||!e.buttons)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  drag.moved=true;
  frame.setPointerCapture(e.pointerId);
  frame.scrollLeft=drag.left-dx;
  frame.scrollTop=drag.top-dy;
 };
 frame.onclick=e=>{if(drag?.moved&&e.detail)e.preventDefault()};
 const observer=new ResizeObserver(layout);
 observer.observe(frame);
 layout();
 if(selectedHref) requestAnimationFrame(()=>{
  const rect=paper.querySelector('.land.selected').getBoundingClientRect();
  if(rect.top<0||rect.bottom>innerHeight) frame.scrollIntoView({block:'center'});
 });
 frame.onscroll=remember;
 return ()=>{remember();observer.disconnect();frame.onscroll=null};
}
