const main = document.querySelector('main');
const heading = 'Государства Золотых Земель';
function seal(c,expand=false){
 if(!crestIds.has(c.name)) return `<span class="seal" aria-hidden="true">${c.name[0]}</span>`;
 const img=`<img class="crest" src="${crestUrl(c.id)}" alt="">`;
 if(!expand) return img;
 const title=c.emblem?'Эмблема атласа':'Герб';
 return `<button class="enlarge" aria-label="Увеличить · ${title} · ${c.name}" aria-haspopup="dialog">${img}</button>
 <dialog aria-label="${title} · ${c.name}">
  <form method="dialog"><strong>${c.name} · ${title}</strong><button>Закрыть ×</button></form>
  <img alt="${title} · ${c.name}">
  <p>${c.arms||c.emblem}</p>
 </dialog>`;
}
const capital = c => c.capital ? 'Столица — '+c.capital : c.status || 'Город-государство';
const sceneTitles = new Map();
for(const book of books){
 for(const [id,,part,chapter,section] of book.entries){
  const where=chapter ? `${part} · Глава ${chapter}` : part;
  sceneTitles.set(id,`«${book.title}» · ${where} · § ${section}`);
 }
}

function gallery(){
 return `<header>
  <h1>${heading}</h1>
  <p>Выберите страну на карте, чтобы открыть её описание.</p>
 </header>
 ${countryMap()}
 <div class="grid" id="list">${mapCountries.map(c=>`
  <a class="card" href="#${c.id}" style="--ink:${c.color}">
   ${seal(c)}
   <div><small>${c.title}</small><h2>${c.name}</h2><p>${capital(c)}</p></div>
  </a>`).join('')}</div>`;
}

function scenes(places, warn=true){
 if(!places) return '<section><p>В книгах I–VI в атласе пока нет подглав с локациями этого государства.</p></section>';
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

function successionChart(line){
 if(!line) return '';
 return `<h2>Текущая линия наследования престола</h2>
  <ol class="dynasty" aria-label="${line.label || 'Переход короны в 400 году'}">
   ${line.family.map(([name,role])=>`<li>${name}<span>${role}</span></li>`).join('')}
  </ol>
  <p>${line.law}</p>
  ${line.houses ? `
  <h3>Если прервётся династия Олларов</h3>
  <p>${line.fallback}</p>
  <ol class="houses" aria-label="Очередь домов">
   ${line.houses.map((name,i)=>`<li><span>${i+1}</span>${name}</li>`).join('')}
  </ol>
  <h3>Кто исполняет обязанности регента</h3>
  <p>${line.regency}</p>` : ''}`;
}

function powerTable(rows){
 const columns=['Дата','Формальный правитель','Фактический правитель','Великая Талигойя'];
 return `<div class="power">
  <h2 id="power-heading">Кому принадлежала власть в Талиге</h2>
  <table aria-labelledby="power-heading" aria-describedby="power-notes">
   <thead><tr>${columns.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
   <tbody>${rows.map(([date,king,ruler,aldo,id,event,members])=>`<tr>
    <th scope="row"><a href="../library/index.html#${id}" title="${sceneTitles.get(id)}">${date.replace(' г. К.С.',' г. К.С.')}</a>${event?`<span>${event}</span>`:''}</th>
    <td data-label="${columns[1]}">${king}</td>
    <td data-label="${columns[2]}">${ruler}${members?`<span>${members}</span>`:''}</td>
    <td data-label="${columns[3]}" class="${aldo?'rakan':'empty'}">${aldo||'—'}</td>
   </tr>`).join('')}</tbody>
  </table>
  <div id="power-notes">
   <p><b>(#)</b> Фердинанд II Оллар отрёкся от престола под давлением и был заключён в Багерлее. Сторонники Олларов считали отречение недействительным.</p>
   <p>«Великая Талигойя» под управлением Альдо Ракана контролировала земли в пределах Кольца Эрнани, Надор, а также графства Старая Эпинэ, Ариго, Агиррэ и Пуэн провинции Эпинэ.</p>
  </div>
 </div>`;
}

function reign(c){
 if(!c.timeline) return '';
 return `<h2>${c.timelineTitle || 'Король и регенты'}</h2>
  <ol class="timeline">
  ${c.timeline.map(([date,title,text,links])=>`<li>
   <strong>${date}</strong><h3>${title}</h3><p>${text}</p>
   <div class="links">${links.map(source).join('')}</div>
  </li>`).join('')}
  </ol>`;
}

function source([id,label]){
 return `<a href="../library/index.html#${id}" title="${sceneTitles.get(id)}">${label} ↗</a>`;
}

function regencyCouncil(c){
 return `<h2>Регентский совет Катарины</h2>
  <p>7-го дня Весенних Ветров королева объявила состав совета. Алва и Ноймаринен находились вдали от столицы. Для управления городом Катарина расширила совет, включив в него тех, кто оставался в Олларии.</p>
  ${c.council.map(([title,members])=>`<h3>${title}</h3><ul class="council">
   ${members.map(([name,role,id])=>`<li>${id?`<a href="../characters/index.html#person-${id}">${name}</a>`:name}<span>${role}</span></li>`).join('')}
  </ul>`).join('')}
  <p>Бертрама Валмона королева назначила проэмперадором Эпинэ, отдельно от назначений в совет.</p>
  <div class="links">${source(['06-04-04-01','Речь Катарины'])}</div>`;
}

function article(c){
 const next = countries[(countries.indexOf(c)+1)%countries.length];
 return `<nav><a href="#all">← Все государства</a><a href="#${next.id}">${next.name} →</a></nav>
 <article style="--ink:${c.color}">
  <div class="title">${seal(c,true)}<div><small>${c.title}</small><h1>${c.name}</h1></div></div>
  <aside>
   <dl>
    ${c.capital?`<dt>Столица</dt><dd>${c.capital}</dd>`:`<dt>Статус</dt><dd>${capital(c)}</dd>`}
    <dt>Власть</dt>
    ${Array.isArray(c.rule) ? `<dd class="periods">
     ${c.rule.map(([when,who])=>`<p><strong>${when}</strong>${who}</p>`).join('')}
     ${c.approximateDates?'<em>Даты приблизительные.</em>':''}
    </dd>` : `<dd>${c.rule}</dd>`}
    ${c.faith?`<dt>Вероисповедание</dt><dd>${c.faith}</dd>`:''}
    ${c.arms?`<dt>Герб</dt><dd>${c.arms}</dd>`:''}
    ${c.emblem?`<dt>Эмблема атласа</dt><dd>${c.emblem}</dd>`:''}
    <dt>Связанные государства</dt>
    <dd class="links">${c.related.map(id=>`<a href="#${id}">${countries.find(other=>other.id===id).name}</a>`).join('')}</dd>
   </dl>
  </aside>
  <div class="story">
   <p class="intro">${c.intro}</p><p>${c.text}</p>
   ${successionChart(c.succession)}
   ${reign(c)}
   ${(c.sections||[]).map(([title,text])=>`<h2>${title}</h2><p>${text}</p>`).join('')}
   ${c.power?`</div>${powerTable(c.power)}<div class="story">${regencyCouncil(c)}`:''}
   ${c.people?`<h2>Персонажи</h2><div class="links">${c.people.map(([id,name])=>`<a href="../characters/index.html#person-${id}">${name} ↗</a>`).join('')}
   ${c.id==='talig'?'<a href="../heraldry/index.html">Дворянство Талига ↗</a>':''}</div>`:''}
  </div>
 </article>${scenes(c.places,c.id!=='felp')}`;
}

// Ссылки ставим только в тексте статьи, не затрагивая заголовки, даты и готовые ссылки.
function linkMentions(mentions){
 const ids=new Map();
 for(const [id,forms] of Object.entries(mentions)){
  for(const form of forms) ids.set(form,id);
 }
 const forms=[...ids.keys()].sort((a,b)=>b.length-a.length)
  .map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
 const pattern=new RegExp('(?<![\\p{L}-])(?:'+forms.join('|')+')(?![\\p{L}-])','gu');
 for(const node of main.querySelectorAll('.power td,.power th span,#power-notes p,.periods p,.periods strong,.dynasty li,.story>p,.timeline p')){
  for(const child of [...node.childNodes]){
   if(child.nodeType!==Node.TEXT_NODE) continue;
   const text=child.data, parts=[];
   let start=0;
   for(const match of text.matchAll(pattern)){
    const link=document.createElement('a');
    link.href='../characters/index.html#person-'+ids.get(match[0]);
    link.textContent=match[0];
    parts.push(text.slice(start,match.index),link);
    start=match.index+match[0].length;
   }
   if(parts.length) child.replaceWith(...parts,text.slice(start));
  }
 }
}

let unmountMap;
function render(){
 unmountMap?.();
 const c = mapCountries.find(item=>item.id===location.hash.slice(1));
 document.title = (c ? c.title+' '+c.name : heading)+' · Атлас Кэртианы';
 main.innerHTML = c ? (c.brief?briefArticle(c):article(c)) : gallery();
 unmountMap=c?null:mountMap();
 const dialog=main.querySelector('dialog');
 if(dialog){
  main.querySelector('.enlarge').onclick=()=>{
   dialog.querySelector('img').src=crestUrl(c.id,true);
   dialog.showModal();
  };
  dialog.onclick=e=>{if(e.target===dialog) dialog.close()};
 }
 if(c?.mentions) linkMentions(c.mentions);
 const select=main.querySelector('select');
 if(select) select.onchange=()=>{
  const groups=main.querySelector('#groups');
  groups.innerHTML=sceneGroups(select.value?[select.value]:c.places);
  if(select.value) groups.querySelectorAll('details').forEach(group=>group.open=true);
 };
 const h = location.hash==='#list'?main.querySelector('#list'):main.querySelector('h1');
 h.tabIndex = -1;
 h.focus({preventScroll:true});
 if(location.hash==='#list') h.scrollIntoView();
}
window.addEventListener('hashchange',()=>{
 render();
 if(location.hash!=='#list') window.scrollTo(0,0);
});
document.querySelector('footer button').onclick=()=>window.scrollTo(0,0);
render();
