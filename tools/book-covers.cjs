// Из корня проекта: node tools/book-covers.cjs
// Входные файлы — неизменённые JPEG из EPUB. Размеры указаны при ширине 420.
const fs=require('node:fs');
const {chromium}=require('playwright-core');

async function build(){
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const page=await browser.newPage();
  const files=Array.from({length:6},(_,i)=>fs.readFileSync('library/covers/0'+(i+1)+'.jpg').toString('base64'));
  await page.evaluate(async files=>{
   function canvas(width,height){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    return c;
   }
   const sources=await Promise.all(files.map(async(data,i)=>{
    const img=new Image();
    img.src='data:image/jpeg;base64,'+data;
    await img.decode();
    const spine=[64,64,64,78,0,106][i];
    const c=canvas(img.width-spine,img.height);
    c.getContext('2d').drawImage(img,-spine,0);
    return c;
   }));
   const W=1436,H=2271,k=W/420;
   const template=sources[1].getContext('2d').getImageData(0,0,W,H);
   // Центр и полуоси гравюры, центр надписи, центр номера, уровень белого и краски.
   const layout=[
    [210.2,330.8,74,80,211.3,490.3,210.8,609.8,250,209],
    [210.1,330.9,74,80,209.9,490.3,210,610.3,193,217],
    [210,330.8,74,80,209.5,488.5,210.2,610.2,194,217],
    [210.2,333.9,74.7,81,209.8,494.7,211.2,615.9,202,188],
    [210.9,329.3,73,79.5,211,485.3,210.6,608.2,250,211],
    [210.2,335.6,74,81.5,210.6,494.5,209.8,620.6,209,189]
   ];
   window.covers=[];
   for(const [i,source] of sources.entries()){
    const [cx,cy,rx,ry,tx,ty,nx,ny,white,ink]=layout[i];
    const out=canvas(W,H),ctx=out.getContext('2d');
    const color=i<3?[222,10,48]:[217,163,80];
    // Один и тот же рисунок тиснения. Серебряные линии остаются нейтральными.
    const base=new ImageData(new Uint8ClampedArray(template.data),W,H);
    const p=base.data;
    for(let j=0;j<p.length;j+=4){
     const gray=p[j+1],sat=p[j]-gray>12?p[j]-gray:0;
     const a=Math.min(1,sat/199),neutral=Math.max(0,gray-10*a-2);
     for(let ch=0;ch<3;ch++)p[j+ch]=neutral+color[ch]*a;
    }
    ctx.putImageData(base,0,0);
    ctx.scale(k,k);
    ctx.imageSmoothingQuality='high';
    const s=source.width/420;
    ctx.save();
    ctx.beginPath();ctx.ellipse(210.1,330.85,74.8,80.8,0,0,Math.PI*2);ctx.clip();
    ctx.drawImage(source,(cx-rx)*s,(cy-ry)*s,2*rx*s,2*ry*s,135.3,250.05,149.6,161.6);
    ctx.restore();
    // Используем авторское начертание букв и римских цифр из каждого тома.
    function label(x,y,halfWidth,halfHeight,center,tone,peak){
     const left=Math.round((x-halfWidth)*s),top=Math.round((y-halfHeight)*s);
     const cut=source.getContext('2d').getImageData(left,top,Math.round(2*halfWidth*s),Math.round(2*halfHeight*s));
     const a=cut.data;
     for(let j=0;j<a.length;j+=4){
      const v=tone===color?a[j]:(a[j]+2*a[j+1]+a[j+2])/4;
      const strength=Math.max(0,Math.min(1,(v-10)/(peak-10)));
      for(let ch=0;ch<3;ch++)a[j+ch]=tone[ch]*strength;
     }
     const patch=canvas(cut.width,cut.height);
     patch.getContext('2d').putImageData(cut,0,0);
     ctx.drawImage(patch,210-halfWidth,center-halfHeight,2*halfWidth,2*halfHeight);
    }
    ctx.fillStyle='#000';
    ctx.fillRect(92,457,236,65);
    ctx.fillRect(181,592,58,36);
    label(tx,ty,116,[0,1,4].includes(i)?31:17,490,[208,208,208],white);
    label(nx,ny,29,17,610,color,ink);
    window.covers.push(out);
   }
   // Усредняем по площади пикселя, чтобы при уменьшении не исчезали тонкие штрихи.
   window.small=(c,w,h,gamma=1)=>{
    const dest=canvas(w,h),g=dest.getContext('2d');
    const src=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const light=Array.from({length:256},(_,v)=>v**gamma);
    const out=g.createImageData(w,h),dx=c.width/w,dy=c.height/h;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const l=x*dx,t=y*dy,r=Math.min(c.width,l+dx),b=Math.min(c.height,t+dy);
     let red=0,green=0,blue=0;
     for(let v=Math.floor(t);v<b;v++)for(let u=Math.floor(l);u<r;u++){
      const area=(Math.min(u+1,r)-Math.max(u,l))*(Math.min(v+1,b)-Math.max(v,t));
      const j=(v*c.width+u)*4;
      red+=light[src[j]]*area;green+=light[src[j+1]]*area;blue+=light[src[j+2]]*area;
     }
     const j=(y*w+x)*4;
     out.data[j]=(red/(dx*dy))**(1/gamma);
     out.data[j+1]=(green/(dx*dy))**(1/gamma);
     out.data[j+2]=(blue/(dx*dy))**(1/gamma);
     out.data[j+3]=255;
    }
    g.putImageData(out,0,0);
    return dest;
   };
   const home=canvas(4600,2208),g=home.getContext('2d');
   g.scale(4,4);
   const glow=g.createRadialGradient(575,620,15,575,620,730);
   glow.addColorStop(0,'#896644');glow.addColorStop(.72,'#34251e');glow.addColorStop(1,'#160f12');
   g.fillStyle=glow;g.fillRect(0,0,1150,552);
   g.imageSmoothingQuality='high';
   // На главной собираем веер от краёв к середине.
   for(const i of [0,5,1,4,2,3]){
    g.save();
    g.translate([133,309,485,665,841,1017][i],[318,266,226,226,266,318][i]);
    g.rotate([-4,-2.6,-1,1,2.6,4][i]*Math.PI/180);
    g.scale(1.16,1.16);
    g.shadowColor='#000c';g.shadowBlur=64;g.shadowOffsetY=36;
    g.fillStyle='#080504';g.fillRect(-98,-155,196,310);
    g.shadowColor='transparent';g.strokeStyle='#82633f';g.strokeRect(-98,-155,196,310);
    g.drawImage(covers[i],-96,-152,192,304);
    g.restore();
   }
   // Тонкие светлые линии тиснения на чёрном фоне.
   window.home=small(home,1150,552,1.65);
  },files);
  const root='library/covers';
  fs.mkdirSync(root+'/full',{recursive:true});
  if(!process.argv.includes('--home-only'))for(let i=0;i<6;i++){
   const name='/0'+(i+1)+'.webp';
   for(const full of [true,false]){
    const encoded=await page.evaluate(({i,full})=>(full?covers[i]:small(covers[i],420,664)).toDataURL('image/webp',full?1:.89),{i,full});
    const bytes=Buffer.from(encoded.split(',')[1],'base64');
    if(full&&!bytes.subarray(12,1024).includes('VP8L'))throw Error('Нужен WebP без потерь');
    fs.writeFileSync(root+(full?'/full':'')+name,bytes);
   }
  }
  const home=await page.evaluate(()=>home.toDataURL('image/webp',.90));
  fs.writeFileSync('assets/home/books.webp',Buffer.from(home.split(',')[1],'base64'));
 }finally{await browser.close()}
}
build().catch(error=>{console.error(error);process.exitCode=1});
