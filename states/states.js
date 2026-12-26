const main = document.querySelector('main');
const heading = 'Государства Золотых Земель';
const seal = c => `<span class="seal" aria-hidden="true">${c.name[0]}</span>`;
const capital = c => c.capital ? 'Столица — '+c.capital : c.status || 'Город-государство';

function gallery(){
 return `<header>
  <h1>${heading}</h1>
  <p>Пятнадцать государств по книгам I–VI и приложениям к «Лику Победы»</p>
 </header>
 <div class="grid">${countries.map(c=>`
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

function historyBlock(history){
 if(!history) return '';
 return `<div class="history">
  <h2>${history.title}</h2>
  <p>${history.dating}</p>
  ${history.events.map(([id,label,text])=>{
   const [,,part,chapter,section]=books.flatMap(b=>b.entries).find(row=>row[0]===id);
   return `<p>${text}</p><a href="../library/index.html#${id}">${label} · ${part} · Глава ${chapter} · § ${section} ↗</a>`;
  }).join('')}
 </div>`;
}

function successionChart(line){
 if(!line) return '';
 return `<h2>Наследование престола</h2>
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

function reign(c){
 if(!c.timeline) return '';
 const source=([id,label])=>`<a href="../library/index.html#${id}">${label} ↗</a>`;
 const chronology=`<h2>${c.timelineTitle || 'Король и регенты'}</h2>
  <ol class="timeline">
  ${c.timeline.map(([date,title,text,links])=>`<li>
   <strong>${date}</strong><h3>${title}</h3><p>${text}</p>
   <div class="links">${links.map(source).join('')}</div>
  </li>`).join('')}
  </ol>`;
 if(!c.council) return chronology;
 return `${chronology}
  <h2>Регентский совет Катарины</h2>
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
  <div class="title">${seal(c)}<div><small>${c.title}</small><h1>${c.name}</h1></div></div>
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
   </dl>
  </aside>
  <div class="story">
   <p class="intro">${c.intro}</p><p>${c.text}</p>
   ${successionChart(c.succession)}
   ${reign(c)}
   ${(c.sections||[]).map(([title,text])=>`<h2>${title}</h2><p>${text}</p>`).join('')}
   ${historyBlock(c.history)}
   ${c.people?`<h2>Персонажи</h2><div class="links">${c.people.map(([id,name])=>`<a href="../characters/index.html#person-${id}">${name} ↗</a>`).join('')}
   ${c.id==='talig'?'<a href="../heraldry/index.html">Дворянство Талига ↗</a>':''}</div>`:''}
  </div>
 </article>${scenes(c.places,c.id!=='felp')}`;
}

function render(){
 const c = countries.find(item=>item.id===location.hash.slice(1));
 document.title = (c ? c.title+' '+c.name : heading)+' · Атлас Кэртианы';
 main.innerHTML = c ? article(c) : gallery();
 const select=main.querySelector('select');
 if(select) select.onchange=()=>{
  const groups=main.querySelector('#groups');
  groups.innerHTML=sceneGroups(select.value?[select.value]:c.places);
  if(select.value) groups.querySelectorAll('details').forEach(group=>group.open=true);
 };
 const h = main.querySelector('h1');
 h.tabIndex = -1;
 h.focus({preventScroll:true});
}
window.addEventListener('hashchange',()=>{
 render();
 window.scrollTo(0,0);
});
document.querySelector('footer button').onclick=()=>window.scrollTo(0,0);
render();
