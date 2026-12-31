const get=id=>document.getElementById(id);
const catalog=get('catalog'), query=get('query'), group=get('group');
const aside=document.querySelector('aside'), viewer=document.querySelector('dialog');
const mobile=matchMedia('(max-width:760px)');
const groups=[...new Set(leaves.map(item=>item.group))];
const number=id=>String(id).padStart(2,'0');
// Номера страниц и якоря совпадают с указателем в README и PDF.
const hash=item=>'#leaf'+(item.id+3);
const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const index=leaves.map(item=>normalize([item.name,item.listName,item.title,item.group,item.motto,
 item.description,item.history,item.rank,item.heir].join(' ')));
let current=leaves.find(item=>hash(item)===location.hash)||leaves[0];
let matches=leaves;

function openIndex(open){
 aside.classList.toggle('open',open);
 get('toggle').setAttribute('aria-expanded',String(open));
}

function syncSelection(){
 for(const link of catalog.querySelectorAll('a')){
  if(link.hash===hash(current))link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 }
 const selected=catalog.querySelector('[aria-current]');
 if(selected&&!mobile.matches){
  const area=catalog.getBoundingClientRect(),row=selected.getBoundingClientRect();
  if(row.top<area.top||row.bottom>area.bottom)catalog.scrollTop+=row.top-area.top-area.height/2;
 }
 const pos=matches.indexOf(current);
 for(const [id,step] of [['prev',-1],['next',1]]){
  const target=pos<0?matches.at(step<0?-1:0):matches[(pos+step+matches.length)%matches.length];
  get(id).hidden=!target||target===current;
  if(!target)continue;
  get(id).href=hash(target);
  get(id).title=(target.listName||target.name)+' · '+target.title;
 }
}

const visibleShields=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting||!catalog.contains(target))continue;
  visibleShields.unobserve(target);
  target.src=target.dataset.preview;
 }
},{root:catalog,rootMargin:'140px 0px'});

function filter(){
 const words=normalize(query.value).split(' ');
 matches=leaves.filter((item,i)=>(!group.value||group.value===item.group)
   &&words.every(word=>index[i].includes(word)));
 get('total').textContent=matches.length?'Листов '+matches.length+' из '+leaves.length:'Ничего не найдено';
 get('clear').hidden=!query.value&&!group.value;
 visibleShields.disconnect();
 catalog.replaceChildren();
 let lastGroup;
 for(const item of matches){
  if(item.group!==lastGroup){
   const heading=document.createElement('h3');
   heading.textContent=lastGroup=item.group;
   catalog.append(heading);
  }
  const link=document.createElement('a'),img=new Image(),label=document.createElement('span');
  const name=document.createElement('b'),num=document.createElement('em');
  link.href=hash(item);
  img.dataset.preview='previews/'+item.shield.replace(/\.(jpg|png)$/,'.webp');
  img.addEventListener('error',()=>{img.src='media/'+item.shield},{once:true});
  img.alt='';
  name.textContent=item.listName||item.name;
  label.append(name,item.title);
  num.textContent=number(item.id);
  link.append(img,label,num);
  catalog.append(link);
  visibleShields.observe(img);
 }
 catalog.scrollTop=0;
 syncSelection();
}

function reset(){
 query.value='';
 group.value='';
 filter();
}

function render(){
 const item=current;
 document.title=item.name+' · '+item.title+' · Дворянство Талига';
 get('permalink').href=hash(item);
 get('permalink').textContent='Лист '+number(item.id)+'  ✦  '+leaves.length;
 get('house').textContent=item.group;
 get('name').textContent=item.name;
 get('subtitle').textContent=item.title;
 get('motto').textContent=item.motto||'✦';
 get('description').textContent=item.description;
 get('history').textContent=item.history;
 get('rank').hidden=!item.rank;
 get('rank').textContent=item.rank||'';
 const heirLabel=item.rank?'Титул наследника при Альдо I':'Титул наследника';
 get('heir').textContent=item.heir?heirLabel+' — '+item.heir:'';
 get('source').textContent=item.source;
 for(const [id,file,label] of [['plain',item.shield,'Простой щит'],['full',item.arms,'Парадный герб']]){
  const anchor=get(id),image=anchor.querySelector('img');
  anchor.href='media/'+file;
  image.alt=label+' · '+item.name+' · '+item.title;
  image.src=anchor.href;
  anchor.title='Увеличить · '+label;
 }
 const related=get('related');
 related.replaceChildren();
 for(const id of item.related){
  const other=leaves.find(l=>l.id===id),link=document.createElement('a');
  link.href=hash(other);
  const variants=item.related.filter(n=>leaves[n-1].name===other.name);
  link.textContent=other.name===item.name?other.title:
    variants.length>1?other.name+' · '+other.title:other.listName||other.name;
  link.title=other.name+' · '+other.title;
  related.append(link);
 }
 if(related.children.length)related.prepend('См. также');
 syncSelection();
}

function visit(){
 const target=leaves.find(item=>hash(item)===location.hash);
 if(!target&&location.hash)return;
 current=target||leaves[0];
 if(!matches.includes(current))reset();
 if(viewer.open)viewer.close();
 openIndex(false);
 render();
 const sheet=get('sheet');
 if(mobile.matches||sheet.getBoundingClientRect().top<0)sheet.scrollIntoView();
}

function enlarge(id){
 const plain=id==='plain',img=get(id).querySelector('img');
 get('caption').textContent=current.name+' · '+(plain?'Простой щит':'Парадный герб');
 get('large').alt=img.alt;
 get('large').src=get('original').href=img.src;
 get('switch').textContent=plain?'Парадный герб':'Простой щит';
 get('switch').onclick=()=>enlarge(plain?'full':'plain');
 if(!viewer.open)viewer.showModal();
}
for(const id of ['plain','full']){
 get(id).onclick=e=>{
  if(e.ctrlKey||e.shiftKey||e.metaKey)return;
  e.preventDefault();
  enlarge(id);
 };
}
get('close').onclick=()=>viewer.close();
viewer.onclick=e=>{if(e.target===viewer)viewer.close()};

for(const title of groups)group.add(new Option(title,title));
query.oninput=group.onchange=()=>{openIndex(true);filter()};
query.onkeydown=e=>{
 if(e.key==='Enter'&&matches.length)catalog.querySelector('a').click();
};
get('clear').onclick=()=>{reset();openIndex(true);query.focus()};
get('toggle').onclick=()=>openIndex(!aside.classList.contains('open'));
catalog.onclick=e=>{
 const a=e.target.closest('a');
 if(a&&a.hash===location.hash&&!e.ctrlKey&&!e.metaKey)visit();
};
window.addEventListener('hashchange',visit);
filter();
render();
