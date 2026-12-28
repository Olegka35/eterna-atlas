// Из корня проекта: node tools/check-states.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(path,'utf8');
const countries = vm.runInNewContext(read('states/countries.js')+'\ncountries');
const political=vm.runInNewContext(read('states/borders.js')+'\n'+read('states/map.js')+
 '\n({mapCountries,signatories,routes,mapLabels,svg:politicalMap()})',{countries});
const mapped=new Set(political.mapCountries.map(c=>c.id));
assert.equal(mapped.size,24);
assert.deepEqual(new Set(Object.keys(political.mapLabels)),mapped);
assert.deepEqual(new Set(Object.keys(political.routes)),new Set([...mapped,'sagranne']));
assert.equal(political.signatories.size,16);
assert.deepEqual([...mapped].filter(id=>!political.signatories.has(id)).sort(),
 ['agaris','bakria','gazarea','holta','kadana','kirriak','klavia','nuhu']);
assert.ok(political.svg.includes('Клавия · Статус в Золотом договоре не указан'));
for(const province of ['Придда','Эпинэ','Надор','Кэналлоа','Ноймаринен','Вараста']){
 assert.match(political.svg,new RegExp('<text class="province" [^>]*>'+province+'</text>'));
}
assert.doesNotMatch(political.svg,/undefined|NaN/);
for(const c of political.mapCountries){
 assert.ok(political.svg.includes('href="#'+c.id+'" aria-label="'+c.name+'"'));
 if(c.capital) assert.ok(political.svg.includes('>'+c.capital+'</text>'));
}
const {crestIds,crestUrl}=vm.runInNewContext(read('states/crests.js')+'\n({crestIds,crestUrl})');
assert.equal(crestIds.size,countries.filter(c=>c.arms||c.emblem).length);
for(const c of countries.filter(c=>c.arms||c.emblem)){
 assert.equal(crestIds.get(c.name),c.id);
 for(const full of [false,true]){
  const file='states/'+crestUrl(c.id,full);
  assert.ok(fs.existsSync(file),file);
 }
}
const books = vm.runInNewContext(read('assets/books.js')+'\nbooks');
const rows = require('../data/subchapters.json');
const places = countries.flatMap(c=>c.places || []);
const border='Граница Гаунау и Бергмарк';
assert.deepEqual(Array.from(countries.filter(c=>c.places?.includes(border)),c=>c.id),['gaunau','bergmark']);
places.splice(places.indexOf(border),1);
// Эти локации остаются только в книгах и на карте.
places.push('Сагранна','Барсово Око','Энтенизель','Устричное море');
assert.equal(places.length,new Set(places).size,'Место записано дважды');
assert.deepEqual(new Set(places),new Set(rows.map(r=>r.location)));
const map = JSON.parse(read('maps/index.html').split('type="application/json">')[1].split('</script>')[0]);
let i=0;
books.forEach((book,index)=>{
 const volume=map.volumes[index];
 assert.equal(book.entries.length,volume.rows.length);
 book.entries.forEach(([id,part,,chapter,section,pov,name,place,key],j)=>{
  const r=rows[i++];
  assert.equal(typeof id,'string');
  assert.deepEqual([id,index+1,part,chapter,section,pov,name],
   [r.id,r.book,r.part,r.chapter,r.section,r.pov,r.location]);
  assert.equal(name,volume.names[place]);
  const [p,ch,s,l,k]=volume.rows[j];
  assert.deepEqual([part,chapter,section,place,key],[p,ch,String(s),l,k]);
 });
});
assert.equal(i,rows.length);
const sceneIds=new Set(rows.map(r=>r.id));
const people=vm.runInNewContext(read('characters/people.js')+'\npeople');
const names=new Map(people.map(p=>[p.id,p.name]));
const stateIds=new Set(countries.map(c=>c.id));
assert.equal(stateIds.size,countries.length);
for(const state of countries){
 for(const id of Object.keys(state.mentions || {})) assert(names.has(Number(id)),state.name+' / '+id);
 for(const id of state.related) assert(stateIds.has(id)&&state.id!==id,state.name+' / '+id);
 for(const [,,,,id] of state.power || []) assert(sceneIds.has(id),state.name+' / '+id);
 assert(state.timeline.length && state.people.length,state.name);
 for(const [,,,links] of state.timeline){
  assert(links.length,state.name);
  for(const [id] of links) assert(sceneIds.has(id),state.name+' / '+id);
 }
 for(const [id,name] of state.people) assert.equal(names.get(id),name,state.name+' / '+id);
}
const orders=countries.find(c=>c.id==='agaris').orders;
const {greatHouses:houses,lifeYears}=countries.find(c=>c.id==='driksen');
assert.deepEqual(Array.from(houses,row=>row.name),['Зильбершванфлоссе','Штарквинд','Фельсенбург']);
function descendants(family){
 return family.flatMap(member=>[member,...descendants(member.children||[])]);
}
const sons=houses[0].family[0].children;
assert.ok(sons.find(p=>p.name==='Зигмунд').children.some(p=>p.name==='Бруно'));
assert.ok(sons.find(p=>p.name==='Ольгерд Старший').children.some(p=>p.name==='Готфрид'));
for(const {id,name,arms,head,family,order} of houses){
 const members=descendants(family);
 assert.ok(arms&&members.filter(person=>person.name===head).length===1,name);
 for(const person of members){
  assert.match(lifeYears[person.name],/^(?:\d{3}|\?)–(?:\d{3}|…)$/,person.name);
  if(person.house) assert.ok(descendants(houses.find(h=>h.name===person.house).family)
   .some(other=>other.name===person.spouse&&other.spouse===person.name),person.name);
 }
 for(const full of [false,true]) assert.ok(fs.existsSync('states/'+crestUrl(id,full)),id);
 assert.ok(orders.some(row=>row[0]===order),name+' / '+order);
}
const figures=vm.runInNewContext(read('states/order-icons.js')+'\norderFigures');
assert.deepEqual(new Set(Object.keys(figures)),new Set(orders.map(row=>row[1])));
for(const file of Object.values(figures)) assert.ok(fs.existsSync('states/'+file),file);
assert.equal(orders.length,7);
for(const column of [0,1,2]) assert.equal(new Set(orders.map(row=>row[column])).size,7);
for(const [order,,,work,heads] of orders){
 assert.ok(work&&heads.length,order);
 for(const [name,dead,id] of heads){
  assert.equal(typeof dead,'boolean');
  if(id) assert.ok(names.get(id).includes(name),name);
 }
}
const kadana=countries.find(c=>c.id==='kadana');
const scenes=rows.filter(r=>r.book===6 && kadana.places.includes(r.location));
assert.equal(scenes.length,31);
assert.equal(scenes.filter(r=>r.location==='Изонийское плоскогорье').length,26);
console.log('Проверено мест:',places.length,'подглав:',i);
