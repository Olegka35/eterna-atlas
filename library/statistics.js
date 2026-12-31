(()=>{
 const dialog=document.getElementById('book-stats');
 const byBook=document.getElementById('by-book'),byPov=document.getElementById('by-pov');
 const volume=document.getElementById('stats-volume'),table=document.getElementById('stats-table');
 const totals=document.getElementById('stats-totals'),extra=document.getElementById('stats-extra');
 const fmt=new Intl.NumberFormat('ru-RU');
 let povMode=false,sort='name',direction=1;
 books.forEach((book,i)=>volume.add(new Option(book.number+' · '+book.title,i+1)));

 function metricCell(value,maximum){
  const cell=element('td',fmt.format(value)),bar=element('div');
  bar.className='stats-track';
  bar.style.setProperty('--length',100*value/maximum+'%');
  cell.append(bar);
  return cell;
 }
 function draw(){
  const selected=povMode?Number(volume.value):0;
  const rows=[],povs=new Map();
  let sections=0,words=0,unassigned=0;
  books.forEach((book,i)=>{
   if(selected&&selected!==i+1)return;
   const other=wordCounts.outsidePOV[i+1]||0;
   const row={name:book.title,number:book.number,index:i,sections:book.entries.length,
    words:other,color:i<3?'#951f30':'#ab7620'};
   for(const [id,,,,,name,,,key] of book.entries){
    const size=wordCounts.counts[id];
    if(!povs.has(key))povs.set(key,{name,color:povIndex[key].color,sections:0,words:0});
    const pov=povs.get(key);
    pov.sections++;
    pov.words+=size;
    row.words+=size;
   }
   sections+=row.sections;
   words+=row.words;
   unassigned+=other;
   if(!povMode)rows.push(row);
  });
  if(povMode)rows.push(...povs.values());
  totals.replaceChildren();
  for(const [label,value] of [['POV',povs.size],['Подглав',sections],['Слов',words]]){
   const item=element('div');
   item.append(element('dt',label),element('dd',fmt.format(value)));totals.append(item);
  }
  extra.hidden=!unassigned;
  extra.textContent=unassigned?'В общее число слов входит эпилог «От войны до войны» ('+fmt.format(unassigned)+' слов). У него нет отдельного POV.':'';
  table.querySelector('[data-sort="name"]').textContent=povMode?'POV':'Книга';
  for(const button of table.querySelectorAll('button')){
   const active=button.dataset.sort===sort;
   button.parentElement.setAttribute('aria-sort',active?(direction===1?'ascending':'descending'):'none');
  }
  rows.sort((a,b)=>direction*(sort==='name'?
   (povMode?a.name.localeCompare(b.name,'ru'):a.index-b.index):a[sort]-b[sort]));
  const maxSections=Math.max(...rows.map(r=>r.sections)),maxWords=Math.max(...rows.map(r=>r.words));
  const body=table.tBodies[0];
  body.replaceChildren();
  for(const r of rows){
   const tr=body.insertRow(),label=element('th',r.name);
   label.scope='row';tr.style.setProperty('--ink',r.color);
   if(!povMode)label.prepend(element('b',r.number));
   tr.append(label,metricCell(r.sections,maxSections),metricCell(r.words,maxWords));
  }
  dialog.querySelector('.stats-scroll').scrollTop=0;
 }
 function group(pov){
  povMode=pov;
  byBook.setAttribute('aria-pressed',String(!pov));
  byPov.setAttribute('aria-pressed',String(pov));
  volume.hidden=!pov;
  sort=pov?'words':'name';direction=pov?-1:1;
  draw();
 }
 for(const button of table.querySelectorAll('button')){
  button.onclick=()=>{
   const key=button.dataset.sort;
   direction=sort===key?-direction:(key==='name'?1:-1);
   sort=key;draw();
  };
 }
 volume.onchange=draw;
 byBook.onclick=()=>group(false);
 byPov.onclick=()=>group(true);
 document.getElementById('open-stats').onclick=()=>{
  volume.value='';group(false);dialog.showModal();
 };
 document.getElementById('close-stats').onclick=()=>dialog.close();
 dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const rect=dialog.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();
 };
})();
