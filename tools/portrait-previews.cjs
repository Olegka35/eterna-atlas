// Запуск из корня проекта с установленным playwright-core и Google Chrome:
// node tools/portrait-previews.cjs [имя.png ...]
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core');
const media='characters/media';
const sizes=[512,800];

async function build(files){
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage();
  for(const width of sizes)fs.mkdirSync('characters/previews/'+width,{recursive:true});
  for(const file of files){
   if(path.basename(file)!==file||!file.endsWith('.png'))throw Error(file);
   const source=fs.readFileSync(path.join(media,file)).toString('base64');
   const previews=await page.evaluate(async({source,sizes})=>{
    const image=new Image();
    image.src='data:image/png;base64,'+source;
    await image.decode();
    return sizes.map(width=>{
     const canvas=document.createElement('canvas');
     canvas.width=width;
     canvas.height=Math.round(width*image.naturalHeight/image.naturalWidth);
     const ctx=canvas.getContext('2d');
     ctx.imageSmoothingQuality='high';
     ctx.drawImage(image,0,0,width,canvas.height);
     return canvas.toDataURL('image/webp',0.85);
    });
   },{source,sizes});
   previews.forEach((url,i)=>{
    if(!url.startsWith('data:image/webp;base64,'))throw Error('WebP unavailable');
    const dest=path.join('characters/previews',String(sizes[i]),file.replace(/\.png$/,'.webp'));
    fs.writeFileSync(dest,Buffer.from(url.split(',')[1],'base64'));
   });
  }
  console.log(files.length,'portraits processed');
 }finally{await browser.close()}
}
async function main(files){
 if(files[0]!=='--staged'){
  return build(files.length?files:fs.readdirSync(media).filter(name=>name.endsWith('.png')));
 }
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
 const sources=git('diff','--cached','--no-renames','--diff-filter=AM','--name-only','-z',
  '--','characters/media/*.png').split('\0').filter(Boolean);
 if(!sources.length)return;
 for(const source of sources){
  if(git('diff','--name-only','--',source)){
   throw Error('Портрет изменился после git add. Повторно добавьте в коммит '+source);
  }
 }
 const names=sources.map(source=>path.relative(media,source));
 await build(names);
 const paths=names.flatMap(name=>sizes.map(width=>
  'characters/previews/'+width+'/'+name.replace(/\.png$/,'.webp')));
 git('add','--',...paths);
}
main(process.argv.slice(2)).catch(err=>{console.error(err);process.exitCode=1});
