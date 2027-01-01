const get=id=>document.getElementById(id);
const directory=get('results'), dialog=get('profile');
const byId=new Map(people.map(person=>[person.id,person]));
const sections=[...new Set(people.map(person=>person.group))];
const talig=sections.slice(0,sections.indexOf('Дриксен'));
const count=items=>items.length+Number(items.some(p=>p.id===69));
const hash=p=>'#person-'+p.id;
// В подписи после фамилии могут стоять титул, прозвище или уточнение родства.
function surname(p){
 return p.sortName||p.name.replace(/\s*\([^)]*\)/g,'').replace(/-(младший|старший)$/,'').split(' ').at(-1);
}
const alphabet=new Intl.Collator('ru');
function compareSurnames(a,b){
 return alphabet.compare(surname(a),surname(b))||alphabet.compare(a.name,b.name);
}
const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const searchTerms=new Map(people.map(p=>[p.id,normalize([p.name,p.alias,p.role,p.group,p.family,
 p.image?.replace('.png',''),p.year,p.bio].join(' '))]));
const cardById=new Map();
let visible=[], openedHere=false;

function el(tag,text,cls){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
function link(text,href){
 const a=el('a',text);
 a.href=href;
 return a;
}
function birth(p){
 if(p.year)return 'род. '+p.year+' К.С.';
 if(p.estimate)return 'ок. '+p.estimate+' К.С.';
 return '';
}
const nearby=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting)continue;
  nearby.unobserve(target);
  target.src=target.dataset.preview;
  delete target.dataset.preview;
 }
},{rootMargin:'350px 0px'});

function picture(p,large=false){
 if(!p.image){
  const panel=el('div','','placeholder');
  const initials=p.id===69?'НК · ЙК':p.name.split(' ').filter(word=>/^[А-ЯЁ]/.test(word)).slice(0,2).map(s=>s[0]).join('');
  panel.append(el('span',initials),el('small','Портрет в работе'));
  return panel;
 }
 const photo=new Image();
 photo.alt=large?p.name:'';
 photo.decoding='async';
 const preview='previews/'+(large?800:512)+'/'+p.image.replace(/\.png$/,'.webp');
 photo.addEventListener('error',()=>{photo.src='media/'+p.image},{once:true});
 if(large){
  photo.fetchPriority='high';
  photo.src=preview;
 }else{
  photo.dataset.preview=preview;
  nearby.observe(photo);
 }
 return photo;
}
function card(p){
 if(cardById.has(p.id))return cardById.get(p.id);
 const a=link('',hash(p)),frame=el('div','','frame'),caption=el('div','','caption');
 a.className='person';
 a.setAttribute('aria-haspopup','dialog');
 frame.append(picture(p));
 const family=el('div','','identity');
 family.append(el('span',p.family),el('span',birth(p)||'—'));
 caption.append(family,el('h3',p.name),el('p',p.role));
 a.append(frame,caption);
 cardById.set(p.id,a);
 return a;
}

function sectionOption(title,value,subset){
 const button=el('button');
 button.value=value;
 button.append(el('span',title),el('span',count(subset).toString()));
 button.onclick=()=>{
  get('section').value=value;
  render();
  if(get('search').getBoundingClientRect().top<0)get('search').scrollIntoView();
 };
 get('sections').append(button);
 get('section').add(new Option(title,value));
}
sectionOption('Все персонажи','',people);
for(const section of sections){
 if(section===talig[0])get('sections').append(el('small','Талиг'));
 if(section==='Дриксен')get('sections').append(el('small','Другие страны и народы'));
 sectionOption(section,section,people.filter(p=>p.group===section));
}
for(const key of Object.keys(byDuty))get('service').add(new Option(key,key));
const plural=new Intl.PluralRules('ru');
const portraitCount=people.filter(p=>p.image).length;
const personWord={one:'персонаж',few:'персонажа',many:'персонажей'};
const portraitWord={one:'портрет',few:'портрета',many:'портретов'};
get('size').textContent=count(people)+' '+personWord[plural.select(count(people))]+' и '+
 portraitCount+' '+portraitWord[plural.select(portraitCount)];

function render(){
 const section=get('section').value,tag=get('service').value,status=get('portraits').value;
 const familySelect=get('family-filter'),oldFamily=familySelect.value;
 const families=[...new Set(people.filter(p=>!section||p.group===section).map(p=>p.family))];
 familySelect.length=1;
 for(const name of families.sort((a,b)=>a.localeCompare(b,'ru')))familySelect.add(new Option(name,name));
 if(families.includes(oldFamily))familySelect.value=oldFamily;
 const family=familySelect.value;
 const words=normalize(get('search').value).split(' '),alphabetical=get('alpha').checked;
 visible=people.filter(p=>(!section||p.group===section)&&(!family||p.family===family)&&(!tag||byDuty[tag].includes(p.id))
  &&(!status||Boolean(p.image)===(status==='ready'))&&words.every(w=>searchTerms.get(p.id).includes(w)));
 if(alphabetical)visible.sort(compareSurnames);
 for(const b of get('sections').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.value===section));
 get('total').textContent='Карточек '+visible.length+' из '+people.length;
 get('reset').hidden=!(section||family||tag||status||alphabetical||get('search').value);
 const content=document.createDocumentFragment();
 let last,grid;
 for(const p of visible){
  const heading=alphabetical?surname(p)[0]:p.group;
  if(heading!==last){
   const h=el('h2',heading);
   grid=el('div','','cards');
   content.append(h,grid);
   last=heading;
  }
  grid.append(card(p));
 }
 if(!visible.length)content.append(el('p','Ничего не найдено. Измените запрос или сбросьте фильтры.','empty'));
 directory.replaceChildren(content);
}
get('reset').onclick=()=>{
 for(const id of ['section','family-filter','portraits','service','search'])get(id).value='';
 get('alpha').checked=false;
 render();
};
for(const id of ['section','family-filter','portraits','service','alpha'])get(id).onchange=render;
get('search').oninput=render;
for(const id of ['tiles','list'])get(id).onclick=()=>{
 directory.classList.toggle('compact',id==='list');
 for(const key of ['tiles','list'])get(key).setAttribute('aria-pressed',String(id===key));
};

function devices(p){
 const box=get('devices');
 box.replaceChildren();
 for(const num of [p.arms,p.also].filter(Boolean)){
  const arms=leaves.find(item=>item.id===num);
  if(!arms)continue;
  const a=link('','../heraldry/index.html#leaf'+(arms.id+3));
  const img=new Image();
  img.src='../heraldry/media/'+arms.shield;
  img.alt='';
  a.append(img,'Герб · '+arms.name);
  box.append(a);
 }
 const id=crestIds.get(p.group);
 if(id && id!=='talig'){
  const img=new Image(),label=link('','../states/index.html#'+id);
  img.src=crestUrl(id);
  img.alt='';
  label.append(img,p.group);
  box.append(label);
 }
}
function related(p){
 const links=get('relations').querySelector('div');
 links.replaceChildren();
 const sameFamily=people.filter(other=>other.family===p.family&&other.id!==p.id);
 const ids=new Set([...(p.links||[]),...sameFamily.map(o=>o.id)]);
 for(const id of ids){
  const other=byId.get(id);
  links.append(link(other.name,hash(other)));
 }
 get('relations').hidden=!ids.size;
}
function mapLinks(p){
 const box=get('maps').querySelector('div');
 box.replaceChildren();
 const name=p.povName||p.name;
 books.forEach((book,i)=>{
  const rows=book.entries.filter(row=>row[5]===name);
  if(!rows.length)return;
  const state=new URLSearchParams({book:i+1,pov:rows[0][8]});
  const a=link(book.number+' · '+rows.length,'../maps/index.html#'+state);
  a.title=book.title+' · Подглав '+rows.length;
  box.append(a);
 });
 get('maps').hidden=!box.childElementCount;
}
function showPerson(p){
 const pool=visible.includes(p)?visible:people;
 const pos=pool.indexOf(p);
 for(const [id,delta] of [['prev',-1],['next',1]]){
  const other=pool[(pos+delta+pool.length)%pool.length];
  get(id).disabled=pool.length===1;
  get(id).title=other.name;
  get(id).onclick=()=>openPerson(other);
 }
 get('position').textContent=(pos+1)+' из '+pool.length;
 get('family').textContent=[talig.includes(p.group)?'Талиг':'',p.group,p.family].filter(Boolean).join(' / ');
 get('name').textContent=p.name;
 get('year').textContent=birth(p)||'Год рождения не указан';
 get('bio').textContent=p.bio;
 get('source').textContent=p.source||('Справочник, с. '+p.page+(p.estimate?' · Дата по «Образам персонажей»':''));
 get('direct').href=hash(p);
 const image=picture(p,true);
 if(p.image){
  const full=link('','media/'+p.image);
  full.target='_blank';
  full.rel='noopener';
  full.append(image,el('span','Портрет в полном размере ↗'));
  get('art').replaceChildren(full);
 }else get('art').replaceChildren(image);
 devices(p);
 related(p);
 mapLinks(p);
 document.title=p.name+' · Персонажи Кэртианы';
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function openPerson(p){
 if(!dialog.open){
  openedHere=true;
  history.pushState(null,'',hash(p));
 }else history.replaceState(null,'',hash(p));
 showPerson(p);
}
function restore(){
 const p=byId.get(Number(location.hash.match(/^#person-(\d+)$/)?.[1]));
 if(p)showPerson(p);
 else{
  dialog.close();
  openedHere=false;
  document.title='Персонажи · Атлас Кэртианы';
 }
}
function dismiss(){
 if(openedHere)history.back();
 else{
  history.replaceState(null,'',location.pathname+location.search);
  restore();
 }
}
for(const node of [directory,get('relations')])node.onclick=e=>{
 const a=e.target.closest('a');
 if(!a||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
 e.preventDefault();
 openPerson(byId.get(Number(a.hash.slice(8))));
};
get('close').onclick=dismiss;
dialog.oncancel=e=>{e.preventDefault();dismiss()};
dialog.onclick=e=>{if(e.target===dialog)dismiss()};
dialog.onkeydown=e=>{
 if(e.key==='ArrowRight')get('next').click();
 if(e.key==='ArrowLeft')get('prev').click();
};
window.addEventListener('hashchange',restore);
render();
restore();
