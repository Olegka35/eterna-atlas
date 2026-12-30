const main = document.querySelector('main');
const heading = 'Государства Золотых Земель';
function seal(c){
 if(!crestIds.has(c.name)) return `<span class="seal" aria-hidden="true">${c.name[0]}</span>`;
 return `<img class="crest" src="${crestUrl(c.id)}" alt="">`;
}
const capital = c => c.capital ? 'Столица — '+c.capital : c.status || 'Город-государство';

function gallery(selected){
 return `<header>
  <h1>${heading}</h1>
  <p>Выберите страну на карте, чтобы открыть её описание.</p>
  ${selected?`<p>На карте — <a href="#${selected.id}">${selected.name}</a></p>`:''}
 </header>
 ${countryMap()}
 <div class="grid" id="list">${mapCountries.map(c=>`
  <a class="card" href="#${c.id}" style="--ink:${c.color}">
   ${seal(c)}
   <div><small>${c.title}</small><h2>${c.name}</h2><p>${capital(c)}</p></div>
  </a>`).join('')}</div>`;
}

function scenes(places, warn=true){
 const counts = new Map(places.map(name=>[name,0]));
 let total=0;
 for(const book of books) for(const row of book.entries){
  const name=row[6];
  if(counts.has(name)){
   counts.set(name,counts.get(name)+1);
   total++;
  }
 }
 const options = [...counts].sort(([a],[b])=>a.localeCompare(b,'ru'))
  .map(([name,count])=>`<option value="${name}">${name} · ${count}</option>`).join('');
 return `<section><h2>Места действия и подглавы</h2>
  <p>В списки входят также связанные пути и пограничные места. Название места ведёт на карту с выбранным POV.${warn?' Возможны спойлеры.':''}</p>
  <label>Место действия <select><option value="">Все места · ${total}</option>${options}</select></label>
  <div id="groups">${sceneGroups(places)}</div></section>`;
}

function sceneGroups(places){
 return books.map((book,i)=>{
  const rows = book.entries.filter(row=>places.includes(row[6]));
  if(!rows.length) return '';
  return `<details><summary>${i+1}. ${book.title} · ${rows.length}</summary>
   ${rows.map(([id,part,title,chapter,section,pov,locationName,place,key])=>{
    const state = new URLSearchParams({book:i+1,part,pov:key,place});
    return `<div class="scene">
     <a href="../library/index.html#${id}">${title}${chapter?' · Глава '+chapter:''} · § ${section} · ${pov}</a>
     <a href="../maps/index.html#${state}">${locationName} ↗</a>
    </div>`;
   }).join('')}
  </details>`;
 }).join('');
}

function article(c){
 const next=mapCountries[(mapCountries.indexOf(c)+1)%mapCountries.length];
 const people=c.people?.map(([id,name])=>
  `<a href="../characters/index.html#person-${id}" target="_blank" rel="noopener">${name} ↗</a>`).join('') || '';
 return `<nav class="catalogue" aria-label="Государства">
  <a href="#all">← Все государства</a><a href="#${next.id}">${next.name} →</a>
 </nav>
 ${stateArticles[c.id](c)}
 ${people?`<section class="supplement"><h2>Персонажи</h2><div class="links">${people}
  ${c.id==='talig'?'<a href="../heraldry/index.html">Дворянство Талига ↗</a>':''}
 </div></section>`:''}
 ${c.places?scenes(c.places,c.id!=='felp'):''}`;
}

function bindArticle(c){
 const dialog=main.querySelector(':scope > dialog');
 if(dialog){
  dialog.onclick=e=>{if(e.target===dialog) dialog.close()};
  for(const button of main.querySelectorAll('.enlarge')){
   button.onclick=()=>{
    const title=button.closest('.mast')?c.name:button.dataset.title||button.getAttribute('aria-label');
    dialog.classList.toggle('order-preview',button.classList.contains('order-icon'));
    dialog.setAttribute('aria-label',title);
    dialog.querySelector('strong').textContent=title;
    dialog.querySelector('p').textContent=button.dataset.caption;
    const image=dialog.querySelector('img');
    image.alt=button.dataset.caption;
    image.src=button.dataset.full;
    dialog.showModal();
   };
  }
 }
 const select=main.querySelector('select');
 if(select) select.onchange=()=>{
  const groups=main.querySelector('#groups');
  groups.innerHTML=sceneGroups(select.value?[select.value]:c.places);
  if(select.value) groups.querySelectorAll('details').forEach(group=>group.open=true);
 };
}

let unmountMap;
function render(){
 // #talig — статья, #talig/forces — раздел той же статьи, #map-talig — страна на карте.
 const [id,anchor]=location.hash.slice(1).split('/');
 const c=mapCountries.find(item=>item.id===id);
 if(!c || main.dataset.country!==id){
  unmountMap?.();
  document.title=(c?c.title+' '+c.name:heading)+' · Атлас Кэртианы';
  main.dataset.country=c?.id||'';
  main.classList.toggle('reading',!!c);
  main.classList.toggle('compact',!!c?.brief);
  main.style.setProperty('--ink',c?.color||'');
  const selected=mapCountries.find(item=>id==='map-'+item.id);
  main.innerHTML=c?article(c):gallery(selected);
  unmountMap=c?null:mountMap(selected && '#'+selected.id);
  if(c) bindArticle(c);
 }
 let target;
 if(c && anchor){
  try{target=document.getElementById(decodeURIComponent(anchor))}catch{}
  if(!main.contains(target)) target=null;
 }else if(id==='list') target=main.querySelector('#list');
 const focus=target||main.querySelector('h1');
 focus.tabIndex=-1;
 focus.focus({preventScroll:true});
 if(target) target.scrollIntoView();
 else window.scrollTo(0,0);
}
window.addEventListener('hashchange',render);
document.querySelector('footer button').onclick=()=>window.scrollTo(0,0);
render();
