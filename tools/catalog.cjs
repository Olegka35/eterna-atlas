// Run node tools/catalog.cjs after changing the map, chapters or POV character IDs.
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(require('node:path').resolve(__dirname,'..'));
const read=file=>fs.readFileSync(file,'utf8');
const map=JSON.parse(read('maps/index.html').split('type="application/json">')[1].split('</script>')[0]);
const exportData=JSON.parse(read('data/atlas.json'));
assert.deepEqual(map.people,exportData.people);
const people=require('node:vm').runInNewContext(read('characters/people.js')+'\npeople');
const povIndex={};
const specialLinks=new Map([['Туххуп',null],['Найери','../abvenii/index.html#nayeri']]);
for(const [key,[name,color]] of Object.entries(map.people)){
 if(specialLinks.has(name)){
  povIndex[key]={color,href:specialLinks.get(name)};
  continue;
 }
 const person=people.find(p=>(p.povName||p.name)===name);
 assert(person,'Нет карточки для '+name);
 povIndex[key]={color,href:'../characters/index.html#person-'+person.id};
}
const rows=JSON.parse(read('data/subchapters.json'));
const ids=new Set(),places=new Set(),povs=new Set();
let n=0;
const books=map.volumes.map((b,i)=>{
 const copy=exportData.volumes[i];
 for(const key of ['title','names','titles','rows'])assert.deepEqual(b[key],copy[key]);
 b.pts.forEach((point,j)=>{
  if(String(point)!==String(copy.pts[j]))console.warn(b.title,b.names[j],point,copy.pts[j]);
 });
 return {title:b.title,number:map.parts[i+1],entries:b.rows.map(([part,chapter,num,place,pov])=>{
  const r=rows[n++];
  assert.deepEqual([i+1,part,chapter,String(num),b.names[place],map.people[pov][0]],
    [r.book,r.part,r.chapter,r.section,r.location,r.pov]);
  assert(typeof r.id==='string'&&!ids.has(r.id));
  ids.add(r.id);places.add(r.location);povs.add(r.pov);
  return [r.id,part,map.parts[part]+' · '+b.titles[part],chapter,r.section,r.pov,r.location,place,pov];
 })};
});
assert.equal(n,rows.length);
const stats=[books.length,n,povs.size,places.size];
for(const [file,data] of Object.entries({stats,books,povIndex})){
 fs.writeFileSync('assets/'+file+'.js','// node tools/catalog.cjs\nconst '+file+' = '+JSON.stringify(data)+';\n');
}
