const crestIds=new Map([
 ['Агарис','agaris'],
 ['Агария','agaria'],
 ['Алат','alat'],
 ['Бордон','bordon'],
 ['Гайифа','gayifa'],
 ['Гаунау','gaunau'],
 ['Дриксен','driksen'],
 ['Кагета','kageta'],
 ['Талиг','talig'],
 ['Ургот','urgot'],
 ['Фельп','felp'],
 ['Кадана','kadana'],
 ['Бергмарк','bergmark'],
 ['Бакрия','bakria']
]);
function crestUrl(id,full=false){
 if(id==='talig') return '../heraldry/media/Оллары-щит.jpg';
 return '../states/crests/'+id+(full?'':'-small')+'.webp';
}
