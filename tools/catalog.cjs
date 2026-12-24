// Run with node tools/catalog.cjs after changing the map or the portrait guide.
const fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(require('node:path').resolve(__dirname,'..'));
const read=file=>fs.readFileSync(file,'utf8');
const map=JSON.parse(read('maps/index.html').split('type="application/json">')[1].split('</script>')[0]);
const exportData=JSON.parse(read('data/atlas.json'));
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
const portraits=[...read('characters/README.md').matchAll(/<img [^>]*?media\/(image\d+\.png)"[^>]*?alt="([^"]+)"/g)]
 .filter(([,file])=>parseInt(file.slice(5))<=20).map(([,file,caption])=>[file,caption]);
const stats=[books.length,n,povs.size,places.size];
for(const [file,data] of Object.entries({stats,books,portraits})){
 fs.writeFileSync('assets/'+file+'.js','// node tools/catalog.cjs\nconst '+file+' = '+JSON.stringify(data)+';\n');
}
