// Из корня проекта: node tools/check-states.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync(path,'utf8');
const countries = vm.runInNewContext(read('states/countries.js')+'\ncountries');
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
const kadana=countries.find(c=>c.id==='kadana');
const scenes=rows.filter(r=>r.book===6 && kadana.places.includes(r.location));
assert.equal(scenes.length,31);
assert.equal(scenes.filter(r=>r.location==='Изонийское плоскогорье').length,26);
console.log('Проверено мест:',places.length,'подглав:',i);
