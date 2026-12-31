// Run from the repository with node tools/word-counts.cjs (Windows PowerShell).
const fs=require('node:fs'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
process.chdir(require('node:path').resolve(__dirname,'..'));
const {books}=require('node:vm').runInNewContext(fs.readFileSync('assets/books.js','utf8')+';({books})');
function readVolume(n){
 const command=String.raw`
 $ErrorActionPreference='Stop'
 [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 $z=[IO.Compression.ZipFile]::OpenRead((Get-ChildItem 'books/${n}.*epub').FullName)
 try{
  foreach($e in $z.Entries){
   if($e.Name -match '^(?:content|ch1-)(\d+)\.x?html$'){
    $r=[IO.StreamReader]::new($e.Open())
    try{[Console]::Write([char]0+$Matches[1]+[char]0+$r.ReadToEnd())}finally{$r.Dispose()}
   }
  }
 }finally{$z.Dispose()}`;
 const out=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',maxBuffer:32*1024*1024}).split('\0');
 const files={};
 for(let i=1;i<out.length;i+=2)files[out[i]]=out[i+1];
 return files;
}
// Inclusive ranges in the local editions, excluding companion works and appendices.
const ranges=[[16,75],[24,62],[19,80],[10,63],[23,102],[11,134]];
function blocks(html){
 // Volume II also has verse and signatures outside paragraphs.
 const body=html.split(/<body\b[^>]*>/i)[1];
 const blocks=[];
 for(const [raw,tag,inner] of body.matchAll(/<(p|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>|<[^>]+>|[^<]+/gi)){
  if(!tag&&raw.startsWith('<'))continue;
  const text=(inner??raw).replace(/<br\b[^>]*>/gi,' ').replace(/<[^>]+>/g,'').replace(/&\w+;/g,' ').replace(/\s+/g,' ').trim();
  if(text)blocks.push({tag:tag||'text',text});
 }
 return blocks;
}
const words=text=>(text.replaceAll('\u00ad','').match(/\p{L}[\p{L}\p{M}]*(?:[-‐‑’']\p{L}[\p{L}\p{M}]*)*/gu)||[]).length;
const counts={},outsidePOV={};
for(let n=1;n<=ranges.length;n++){
 const files=readVolume(n);
 const [start,end]=ranges[n-1],entries=books[n-1].entries;
 let part=n<5?1:0,chapter=0,id=null,index=0;
 for(let i=start;i<=end;i++){
  const all=blocks(files[i]);
  if(n===2&&i===62){
   assert.equal(all[0].text,'Эпилог');
   outsidePOV[n]=all.slice(1).reduce((sum,b)=>sum+words(b.text),0);
   continue;
  }
  if(/^Часть /i.test(all[0].text)){
   part++;chapter=0;id=null;
  }
  for(const {tag,text} of all){
   const heading=text.match(/^Глава (\d+)\b/i);
   if(heading&&(+heading[1]===chapter+1||tag==='h3')){
    chapter=+heading[1];id=null;continue;
   }
   if(/^\d+$/.test(text)){
    const [key,p,,c,section]=entries[index++];
    // In book III, part II, chapter 11 the EPUB prints § 2 twice.
    const printed=key==='03-02-11-03'?'2':section;
    assert.deepEqual([part,chapter,text],[p,c,printed],key+' / '+i+' '+[part,chapter,text]);
    id=key;counts[id]=0;
   }else if(id){
    assert(tag==='p'||tag==='text');
    counts[id]+=words(text);
   }
  }
 }
 assert.equal(index,entries.length);
 const sizes=entries.map(([key])=>counts[key]);
 assert(Math.min(...sizes)>0);
 console.log(n,index,Math.min(...sizes),Math.max(...sizes),sizes.reduce((a,b)=>a+b,0),outsidePOV[n]||0);
}
fs.writeFileSync('library/word-counts.js','// node tools/word-counts.cjs\nconst wordCounts = '+
 JSON.stringify({counts,outsidePOV},null,2)+';\n');
