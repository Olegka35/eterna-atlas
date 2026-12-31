// Из корня проекта: node tools/check-states.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(path,'utf8');
const countries = vm.runInNewContext(read('states/catalog.js')+'\nmapCountries');
const political=vm.runInNewContext(read('states/borders.js')+'\n'+read('states/map.js')+
 '\n({mapCountries,signatories,routes,mapLabels,svg:politicalMap(),countryLocator,regionLocator,landPath,landNeighbours,relationRows,beliefs,faithById,peninsula})',{mapCountries:countries});
const mapped=new Set(political.mapCountries.map(c=>c.id));
assert.equal(mapped.size,24);
assert.deepEqual(new Set(political.faithById.keys()),mapped);
assert.equal(Object.values(political.beliefs).flatMap(([, ,ids])=>ids.split(' ')).length,mapped.size);
for(const id of ['flavion','yerna','klavia'])assert.equal(political.faithById.get(id),'espera');
assert.equal(political.faithById.get('talig'),'ollar');
assert.match(political.peninsula(),/^M466,862 .*278,929 .*454,829Z$/);
assert.ok(political.landPath('talig').includes(political.peninsula().slice(1,-1)));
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
const borders=political.landNeighbours;
assert.deepEqual([...borders.get('felp')],['urgot']);
assert.deepEqual([...borders.get('bergmark')].sort(),['gaunau','talig']);
assert.deepEqual([...borders.get('bakria')].sort(),['gayifa','kageta','talig']);
assert.deepEqual([...borders.get('alat')].sort(),['agaria','gayifa','talig']);
for(const c of political.mapCountries){
 const adjacent=borders.get(c.id);
 assert(adjacent.size>0);
 for(const id of adjacent) assert(borders.get(id).has(c.id),c.id+' / '+id);
 const links=[...adjacent,...c.related];
 assert.equal(new Set(links).size,links.length,c.id);
 for(const id of links) assert(mapped.has(id)&&c.id!==id,c.id+' / '+id);
 const relations=political.relationRows(c);
 const status=c.id==='klavia'?'Статус не указан':political.signatories.has(c.id)?'Участник':'Вне договора';
 assert(relations.includes('<dd>'+status+'</dd>'));
 assert.equal((relations.match(/href=/g)||[]).length,adjacent.size+c.related.length);
 assert.match(c.color,/^#[0-9a-f]{6}$/i);
 const locator=political.countryLocator(c);
 assert.ok(locator.includes('href="#map-'+c.id+'"'));
 const outline='d="'+political.landPath(c.id)+'"';
 assert.ok(political.svg.includes(outline) && locator.includes(outline+' stroke='));
 assert.ok(political.svg.includes('href="#'+c.id+'" aria-label="'+c.name+'"'));
 if(c.capital) assert.ok(political.svg.includes('>'+c.capital+'</text>'));
}
const {crestIds,crestUrl}=vm.runInNewContext(read('states/crests.js')+'\n({crestIds,crestUrl})');
assert.equal(crestIds.size,14);
for(const [name,id] of crestIds){
 assert.ok(countries.some(c=>c.id===id && c.name===name),name);
 for(const full of [false,true]) assert.ok(fs.existsSync('states/'+crestUrl(id,full)),id);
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
const articles=vm.runInNewContext(read('states/articles.js')+'\nstateArticles',{
 countryLocator:political.countryLocator,regionLocator:political.regionLocator,relationRows:political.relationRows
});
assert.deepEqual(new Set(Object.keys(articles)),mapped);
for(const c of political.mapCountries){
 const html=articles[c.id](c);
 assert.ok(html.includes('<h1>'+c.name+'</h1>'),c.id);
 assert.ok(html.includes(political.countryLocator(c)),c.id);
 assert.ok(html.includes(political.relationRows(c)),c.id);
 assert.doesNotMatch(html,/undefined|NaN|reference\/previews/);
 const anchors=Array.from(html.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
 assert.equal(new Set(anchors).size,anchors.length,c.id);
 for(const [,href] of html.matchAll(/href="([^"]+)"/g)){
  const [file,target]=href.split('#');
  const label=c.id+' / '+href;
  if(file==='../library/index.html') assert.ok(sceneIds.has(target),label);
  else if(file==='../characters/index.html'){
   assert.match(target,/^person-\d+$/);
   assert.ok(names.has(Number(target.slice(7))),label);
  }else{
   assert.equal(file,'',label);
   if(target.startsWith(c.id+'/')) assert.ok(anchors.includes(target.slice(c.id.length+1)),label);
   else assert.ok(mapped.has(target)||target==='map-'+c.id,label);
  }
 }
 for(const [,file] of html.matchAll(/(?:src|data-full)="([^"]+)"/g)){
  assert.ok(fs.existsSync('states/'+file),file);
 }
}
assert.equal(mapped.size,countries.length);
const charts=vm.runInNewContext(read('states/command-data.js')+'\n'+read('states/office-data.js')+'\n[taligCommand,taligOffices]');
const calendar=vm.runInNewContext(read('states/calendar.js')+'\nserviceCalendar');
const [army,offices]=charts;
const termFor=(chart,role,who)=>chart.rows.filter(r=>r.role===role).flatMap(r=>r.terms).find(t=>t.who===who);
const lapton=termFor(army,'Капитан королевской стражи','lapton');
const tristram=termFor(army,'Комендант столицы','martin');
assert.equal(calendar.day(lapton.from)-calendar.day('400-01-01'),14);
assert.equal(lapton.from,termFor(army,'Командующий гвардией','martin').from);
assert.equal(tristram.from,army.capital.council);
assert.equal(tristram.to,army.capital.regency);
assert.equal(lapton.to,tristram.to);
assert.equal(termFor(offices,'Регент','katari').from,tristram.to);
assert.equal(termFor(offices,'Регент','katari').to,termFor(offices,'Королева','katari').to);
assert.equal(termFor(offices,'Кардинал','sylvester').to,'399-11-12');
assert.equal(termFor(offices,'Король','karl').from,'400-06-01');
const actingMarshal=termFor(army,'Первый маршал','emil');
assert.ok(actingMarshal.acting);
assert.equal(actingMarshal.from,termFor(army,'Первый маршал','alva').to);
assert.equal(actingMarshal.to,termFor(army,'Первый маршал','wolf').from);
assert.equal(termFor(army,'Южная армия','guy').to,termFor(army,'Командующий гвардией','guy').from);
assert.equal(termFor(army,'Кадельская армия','zahl').from,'399-13-01');
const kings=offices.rows.find(r=>r.role==='Король').terms;
assert.ok(kings[1].captive && kings[0].to===kings[1].from && kings[1].to===kings[2].from);
assert.equal(kings[1].from,army.capital.from);
const [prison,occupation]=termFor(offices,'Королева','katari').periods;
assert.ok(prison.captive && !occupation.captive);
assert.equal(prison.from,'399-13-11');
assert.equal(prison.to,'399-14-13');
assert.equal(occupation.from,army.capital.from);
assert.equal(occupation.to,army.capital.council);
assert.equal(calendar.day(occupation.from)-calendar.day(prison.to),10);
assert.ok(kings[2].minor);
const robert=termFor(offices,'Проэмперадор','robert');
assert.equal(robert.from,termFor(offices,'Королева','katari').to);
assert.equal(calendar.day(robert.confirmed)-calendar.day(robert.from),5);
for(const who of ['agny','credigny','rafiano','hohenlohe']){
 const confirmed=offices.rows.flatMap(r=>r.terms).filter(t=>t.who===who)[1];
 assert.equal(confirmed.from,'399-15-12',who);
 if(who==='agny')assert.equal(confirmed.to,army.capital.regency);
}
assert.ok(!offices.rows.find(r=>r.role==='Супрем').terms.some(t=>t.who==='richard'));
for(const command of charts){
if(command.capital){
 const {from,council,regency}=command.capital;
 assert(from<council && calendar.day(regency)-calendar.day(council)===1);
}else{
 assert(command.glossary.length && command.rows.length===15);
}
for(const {role,terms} of command.rows){
 const end=[0,0];
 for(const term of terms){
  const person=command.people[term.who];
  const lanes=term.lane?[term.lane-1]:[0,1];
  const start=calendar.day(term.from),stop=calendar.day(term.to);
  assert(person && start>=0 && start<stop && stop<=calendar.end,role);
  if(term.lane) assert(term.role && [1,2].includes(term.lane),role);
  for(const lane of lanes){
   assert(start>=end[lane],role+' / '+person.name);
   end[lane]=stop;
  }
  if(person.id) assert(names.has(person.id),person.name);
  assert(term.when && term.note && term.refs.length,person.name);
  for(const [id,label] of term.refs) assert(sceneIds.has(id)&&label,role+' / '+id);
 }
}
}
for(const c of countries){
 const html=articles[c.id](c);
 assert.equal(html.includes('<div class="mast"><button class="enlarge"'),crestIds.has(c.name),c.id);
 if(!c.brief) assert.ok(c.people?.length,c.name);
 for(const [id,name] of c.people||[]) assert.equal(names.get(id),name,c.name+' / '+id);
}
const articleFor=id=>articles[id](countries.find(c=>c.id===id));
const talig=articleFor('talig');
const regions=['Кэналлоа','Марикьяра','Ноймаринен','Придда','Надор','Эпинэ','Вараста'];
const highlights=new Set();
assert.equal(talig.match(/class="region-map"/g).length,regions.length);
for(const name of regions){
 const locator=political.regionLocator(name);
 assert.ok(talig.includes(`<h3 id="${name.toLowerCase()}">${name}</h3>\n${locator}`),name);
 assert.ok(locator.includes(`d="${political.landPath('talig')}"`),name);
 for(const c of countries.filter(c=>borders.get('talig').has(c.id))){
  assert.ok(locator.includes(`d="${political.landPath(c.id)}"`),name+' / '+c.name);
  assert.ok(locator.includes('>'+c.name+'</text>'),name+' / '+c.name);
 }
 const [,path]=locator.match(/class="highlight" d="(M[^"]+Z)"/);
 // На западе Эпинэ включает Рафиан вплоть до перешейка, огибая Фиеско.
 if(name==='Эпинэ') assert.match(path,/552,834.*481,851.*582,805/s);
 highlights.add(path);
}
assert.equal(highlights.size,regions.length);
const agaris=articleFor('agaris');
const figures=vm.runInNewContext(read('states/order-icons.js')+'\norderFigures');
const signs=Array.from(agaris.matchAll(/class="enlarge order-icon"[^>]*data-full="([^"]+)"/g),m=>m[1]);
assert.equal(signs.length,7);
assert.deepEqual(new Set(signs),new Set(Object.values(figures)));
const driksen=articleFor('driksen');
const houses=Array.from(driksen.matchAll(/<summary><b>([^<]+)<\/b><small>([^<]+)<\/small><\/summary><ul[^>]*>(.*?)<\/ul>/gs));
assert.deepEqual(houses.map(m=>m[1]),['Зильбершванфлоссе','Штарквинд','Фельсенбург']);
for(const [,name,order,members] of houses){
 assert.ok(order && members.includes('<li'),name);
}
for(const name of ['Зигмунд','Бруно','Ольгерд Старший','Готфрид']) assert.ok(houses[0][3].includes(name),name);
const kadana=countries.find(c=>c.id==='kadana');
const scenes=rows.filter(r=>r.book===6 && kadana.places.includes(r.location));
assert.equal(scenes.length,31);
assert.equal(scenes.filter(r=>r.location==='Изонийское плоскогорье').length,26);
console.log('Проверено статей:',mapped.size,'мест:',places.length,'подглав:',i);
