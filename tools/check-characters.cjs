// Проверка локальных данных без браузера. Запуск из корня проекта.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const read=file=>fs.readFileSync(file,'utf8');
const data=(file,keys)=>vm.runInNewContext(read(file)+'\n({'+keys+'})');
const {people,byDuty}=data('characters/people.js','people,byDuty');
const {leaves}=data('heraldry/arms.js','leaves');
const {books}=data('assets/books.js','books');
const ids=new Set(people.map(p=>p.id));
assert.equal(ids.size,people.length);
const files=new Set(fs.readdirSync('characters/media'));
const povs=new Set(books.flatMap(b=>b.entries.map(row=>row[5])));
const checkLinks=list=>list.forEach(id=>assert(ids.has(id),'Unknown person '+id));
for(const p of people){
 assert(p.role&&p.bio&&p.name&&p.group&&p.family,p.name);
 if(p.image){
  assert(files.has(p.image),p.image);
  for(const width of [512,800]){
   const preview='characters/previews/'+width+'/'+p.image.replace(/\.png$/,'.webp');
   assert(fs.existsSync(preview),preview);
  }
 }
 if(p.povName)assert(povs.has(p.povName),p.povName);
 checkLinks(p.links||[]);
 for(const id of [p.arms,p.also].filter(Boolean)){
  const arms=leaves.find(record=>record.id===id);
  assert(arms,p.name+' / '+id);
  assert(fs.existsSync('heraldry/media/'+arms.shield),arms.shield);
 }
}
Object.values(byDuty).forEach(checkLinks);
for(const [,path] of read('index.html').matchAll(/<img [^>]*src="([^"]+)"/g))assert(fs.existsSync(path),path);
console.log(people.length,'cards,',people.filter(p=>p.image).length,'portraits,',people.filter(p=>povs.has(p.povName||p.name)).length,'POV links');
