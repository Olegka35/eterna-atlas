// Из корня проекта: node tools/shield-previews.cjs
const fs=require('node:fs');
const vm=require('node:vm');
const {chromium}=require('playwright-core');

async function build(){
 const leaves=vm.runInNewContext(fs.readFileSync('heraldry/arms.js','utf8')+'\nleaves');
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage();
  fs.mkdirSync('heraldry/previews',{recursive:true});
  for(const {shield} of leaves){
   const source=fs.readFileSync('heraldry/media/'+shield).toString('base64');
   const mime=shield.endsWith('.png')?'image/png':'image/jpeg';
   const preview=await page.evaluate(async url=>{
    const image=new Image();
    image.src=url;
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=360;
    canvas.height=Math.round(canvas.width*image.naturalHeight/image.naturalWidth);
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/webp',0.96);
   },'data:'+mime+';base64,'+source);
   if(!preview.startsWith('data:image/webp;base64,'))throw Error(shield);
   fs.writeFileSync('heraldry/previews/'+shield.replace(/\.(jpg|png)$/,'.webp'),Buffer.from(preview.split(',')[1],'base64'));
  }
  console.log(leaves.length,'щитов');
 }finally{await browser.close()}
}
build().catch(error=>{console.error(error);process.exitCode=1});
