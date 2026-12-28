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

function houseFamily(house,years){
 const person=(name,label=name)=>`<b>${label}</b>${years[name]?`<em>${years[name]}</em>`:''}`;
 function branch({name,label,role,spouse,house:origin,marriage,children}){
  const ruler=name===house.head;
  return `<li>
   <div class="kin-person${ruler?' kin-ruler':''}">
    ${person(name,label)}
    ${ruler||role?`<small>${ruler?house.title:role}</small>`:''}
    ${spouse?`<div class="kin-spouse"><i aria-label="в браке с">×</i>${person(spouse)}
     ${origin||marriage?`<small>${origin?'из дома '+origin:marriage}</small>`:''}</div>`:''}
   </div>
   ${children?`<ul class="kin-children" aria-label="Дети">${children.map(branch).join('')}</ul>`:''}
  </li>`;
 }
 return `<div class="kin-tree ${house.id}">
  <ul aria-label="Родословная дома ${house.name}">${house.family.map(branch).join('')}</ul>
  ${house.note?`<div class="kin-notes">${house.note}</div>`:''}
 </div>`;
}

function greatHouseTable(houses,years){
 const columns=['Дом и герб','Глава дома','Семья и родственные связи','Орден'];
 const orders=countries.find(c=>c.id==='agaris').orders;
 return `<div class="power great-houses">
  <h2 id="great-houses-heading">Три Великих Дома Дриксен</h2>
  <p>На великом гербе кесарии лебедь представляет правящий дом, а два скрещённых меча — герцогов Штарквинд и Фельсенбург. Оба носят титул «брат кесаря». Родных братьев кесаря называют «младшими братьями государя».</p>
  <p class="kin-key">Цветом герба выделен глава дома. Знак × обозначает брак. Каждое следующее поколение показано с отступом вправо. Годы указаны по Кругу Скал.</p>
  <dialog class="house-preview" aria-labelledby="house-caption">
   <form method="dialog"><strong id="house-caption"></strong><button>Закрыть ×</button></form>
   <img alt=""><p></p>
  </dialog>
  <table aria-labelledby="great-houses-heading">
   <thead><tr>${columns.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
   <tbody>${houses.map(house=>{
    const {id,name,arms,title,head,order}=house;
    const [,sign]=orders.find(([title])=>title===order);
    return `<tr>
     <th scope="row"><button type="button" class="enlarge house-crest" aria-label="Увеличить герб дома ${name}" aria-haspopup="dialog"><img src="${crestUrl(id)}" alt=""></button><div>${name}<span>${arms}</span></div></th>
     <td data-label="${columns[1]}">${title} ${head}<br><span>${years[head]}</span></td>
     <td data-label="${columns[2]}">${houseFamily(house,years)}</td>
     <td data-label="${columns[3]}"><a href="#agaris" class="house-order"><img src="${orderFigures[sign]}" alt="">${order}</a></td>
    </tr>`;
   }).join('')}</tbody>
  </table>
  <p>Через Элизу и Шарлотту все три дома сходятся в родословной <a href="../characters/index.html#person-80">Руперта Фельсенбурга</a>. Герцогиня Элиза — его бабушка по матери, Иоганн — дядя, а кесарь Готфрид — брат бабушки.</p>
  <div class="links">${source(['06-07-01-02','Руперт вспоминает мать'])}
   ${source(['06-09-01-01','Письмо герцогини Элизы'])}
   ${source(['06-11-01-02','Хайнрих о правах Иоганна'])}</div>
  <h3>Коронный совет</h3>
  <p>Первоначально важнейшие дела решал Совет Троих и Семнадцати, куда наряду с кесарем и двумя герцогами входили семнадцать великих баронов. Со временем бо́льшая часть полномочий перешла к троим главам домов — Коронному совету. После Двадцатилетней войны в нём получили совещательный голос и высшие сановники.</p>
  <p class="house-sources">В «Лике Победы» год рождения Ольгерда — 394-й, в родословной из «Заката» — 394-й или 395-й. Год рождения Мартина неизвестен. Многоточие означает, что на момент описываемых событий человек жив.</p>
  <p class="house-sources">О титулах и советах см. «Шар судеб», примечания 24 и 27. Родственные связи и рисунки щитов взяты из родословных в приложении к «Закату». Цвета гербов Штарквиндов и Фельсенбургов подобраны для атласа. В последнем столбце указаны ордена, которым дома традиционно отдавали предпочтение.</p>
 </div>`;
}

function orderTable(orders){
 const columns=['Орден и знак','Основатель','Чем ведал орден','Магнусы в годы действия книг'];
 function magnus([name,dead,id]){
  const person=id?`<a href="../characters/index.html#person-${id}">${name}</a>`:name;
  return dead?`<s>${person}</s>`:person;
 }
 return `<div class="power orders">
  <h2 id="orders-heading">Семь эсператистских орденов</h2>
  <p>Все семь орденов равны. Их перечисляют по кругу, начиная с ордена действующего Эсперадора. При Адриане первой называли Славу, при Юннии — Милосердие.</p>
  <p id="orders-key">Стрелка показывает смену магнусов. Зачёркнуты те, кто умер или погиб к событиям «Заката».</p>
  <dialog class="order-preview" aria-labelledby="order-caption">
   <form method="dialog"><strong id="order-caption"></strong><button>Закрыть ×</button></form>
   <img alt="">
  </dialog>
  <table aria-labelledby="orders-heading" aria-describedby="orders-key">
   <thead><tr>${columns.map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
   <tbody>${orders.map(([name,sign,founder,work,heads,note])=>`<tr>
    <th scope="row"><div class="order-name">${orderIcon(sign)}<div>${name}<span>${sign} со свечой</span></div></div></th>
    <td data-label="${columns[1]}">Святой ${founder}</td>
    <td data-label="${columns[2]}">${work}</td>
    <td data-label="${columns[3]}">${heads.map(magnus).join(' → ')}${note?`<span>${note}</span>`:''}</td>
   </tr>`).join('')}</tbody>
  </table>
  <p>Из семи магнусов, возглавлявших ордена при падении Агариса, уцелел только <a href="../characters/index.html#person-106">Аристид</a>. Он вывел «львов» из города, а когда попытался разделить участь конклава, мориски его отпустили.</p>
  <div class="links">${source(['01-03-05-02','Шествие магнусов'])}
   ${source(['03-02-08-02','Смена магнуса Истины'])}
   ${source(['06-01-03-02','Гибель конклава'])}
   ${source(['06-01-03-03','Аристид и Тергэллах'])}</div>
  <p class="order-sources">Об основателях, символах и порядке орденов см. «От войны до войны», приложение «Религия Ожидания». О распределении наук см. «Из глубин», очерк «Наука и образование в Талиге».</p>
 </div>`;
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
   ${c.greatHouses?`</div>${greatHouseTable(c.greatHouses,c.lifeYears)}<div class="story">`:''}
   ${reign(c)}
   ${(c.sections||[]).map(([title,text])=>`<h2>${title}</h2><p>${text}</p>`).join('')}
   ${c.orders?`</div>${orderTable(c.orders)}<div class="story">`:''}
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
 for(const node of main.querySelectorAll('.power:not(.orders) td,.kin-person b,.kin-person small,.kin-notes,.orders td:nth-child(3),.power th span,#power-notes p,.periods p,.periods strong,.dynasty li,.story>p,.timeline p,.timeline h3')){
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
 for(const dialog of main.querySelectorAll('dialog')){
  dialog.onclick=e=>{if(e.target===dialog) dialog.close()};
 }
 for(const button of main.querySelectorAll('.enlarge')){
  button.onclick=()=>{
   const order=button.classList.contains('order-icon');
   const house=button.classList.contains('house-crest')?c.greatHouses[button.closest('tr').sectionRowIndex]:null;
   const dialog=main.querySelector(order?'.order-preview':house?'.house-preview':'.title dialog');
   if(order){
    const [name,sign]=c.orders[button.closest('tr').sectionRowIndex];
    dialog.querySelector('strong').textContent=name+' · '+sign+' со свечой';
   }
   if(house){
    dialog.querySelector('strong').textContent='Дом '+house.name;
    dialog.querySelector('p').textContent=house.arms;
   }
   dialog.querySelector('img').src=order?button.querySelector('img').src:crestUrl(house?.id||c.id,true);
   dialog.showModal();
  };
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
