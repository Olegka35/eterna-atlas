// Размеры отложенных иллюстраций заданы в HTML, чтобы якоря не смещались.
{
 const load=image=>{
  const source=image.dataset.src||image.closest('a').href;
  if(image.tagName==='VIDEO')image.poster=source;
  else image.src=source;
 };
 const images=document.querySelectorAll('[data-nearby]');
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    observer.unobserve(entry.target);
    load(entry.target);
   }
  },{rootMargin:'360px 0px'});
  images.forEach(image=>observer.observe(image));
 }else images.forEach(load);
}
