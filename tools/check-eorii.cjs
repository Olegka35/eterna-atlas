// Из корня проекта: node tools/check-eorii.cjs
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8');
const {people,profileIds,rosters,families,holder,titleFor,houses,changes,events,books,calendarEnd,imagePath,shieldPath}=
  vm.runInNewContext(read('eorii/data.js')+'\n({people,profileIds,rosters,families,holder,titleFor,houses,changes,events,books,calendarEnd,imagePath,shieldPath})');
const profiles=vm.runInNewContext(read('characters/people.js')+'\npeople');
const aliases={B82:'Удо Борн, граф Гонт',B105:'Жозина Эпинэ',B115:'Квентин Дорак (Сильвестр)',
  I25:'Людвиг Ноймар',I95:'Пьетро',I104:'Эсперадор Адриан'};
for(const [id,p] of Object.entries(people)){
  const match=profiles.find(c=>c.name===(aliases[id]||p.name));
  assert.equal(profileIds[id],match?.id,p.name);
}
const asset=file=>assert.ok(fs.existsSync(path.resolve('eorii',file)),file);
for(const name of [...houses.flatMap(h=>h.shields),'Раканы-древний-зверь']){
  asset(shieldPath(name));
  asset(shieldPath(name,true));
}
const dates=[...changes];
assert.deepEqual(dates,[0,9,188,416,481,491,564,573,593,624,628,638,749,840]);
assert.deepEqual(Array.from(books,b=>b[0]),[0,214,430,585,625,720]);
for(const d of dates)assert.ok(events.some(e=>e[0]===d));
const union=new Set(),portraits=new Set();
for(const [version,[rakan,...groups]] of rosters.entries()){
  const persons=[holder(rakan,0)];
  assert.equal(groups.length,4);
  for(const [i,group] of groups.entries()){
    assert.equal(group.length,5);
    const list=Object.values(families[version][i]).join(' ').split(' ');
    persons.push(...list);
    for(const seat of group){
      for(const day of dates){
        const id=holder(seat,day);
        if(id)assert.ok(list.includes(id),id);
      }
    }
  }
  assert.equal(persons.length,version?72:75);
  assert.equal(new Set(persons).size,persons.length);
  for(const id of persons){assert.ok(people[id],id);union.add(id)}
  const lines=[rakan,...groups.flat()];
  let previous;
  for(let day=0;day<=calendarEnd;day++){
    const active=lines.map(l=>holder(l,day)).filter(Boolean);
    const expected=(version?14:21)-Number(version===1&&day>=749)-Number(day>=840);
    assert.equal(active.length,expected);
    assert.equal(new Set(active).size,expected);
    for(const id of active){
      assert.ok(titleFor(id,day),id);
      assert.ok(!(people[id].death<=day || people[id].birth>day),id);
      portraits.add(id);
    }
    if(previous!==active.join())assert.ok(dates.includes(day),day);
    previous=active.join();
  }
}
assert.equal(union.size,112);
assert.equal(union.size,Object.keys(people).length);
for(const id of portraits){
  for(const width of [0,512])asset(imagePath(id,width));
}
const catalog=read('assets/books.js');
for(const [,id] of read('eorii/index.html').matchAll(/library\/index\.html#([^"]+)/g))assert.ok(catalog.includes(id),id);
console.log('Проверено персонажей:',union.size,'· дней:',calendarEnd+1,'· смен состава:',dates.length-1);
