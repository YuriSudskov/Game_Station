import {recoverGrave} from './hike-lifecycle.js';
import {takeBuildingLoot,takeAllBuildingLoot} from './hike-building-search.js';
import {itemName} from './game.js';
export function gravePanel(s,panel,save,render){
 const text=t=>{const p=document.createElement('p');p.textContent=t;panel.append(p);};const button=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{fn();save();render();};panel.append(b);};
 for(const grave of (s.graves??[]).filter(g=>g.cell===`${s.q},${s.r}`)){
  text('Погибший отряд: '+grave.heroes.map(h=>h.name).join(', '));
  if(!grave.recovered)button('Забрать тела для похорон',()=>recoverGrave(s,grave.id));
  const take=index=>{const proxy={...s,buildings:{[grave.cell]:{ground:grave.cargo}}};if(index===null)takeAllBuildingLoot(proxy);else takeBuildingLoot(proxy,index);s.cargo=proxy.cargo;s.ammo=proxy.ammo;s.filters=proxy.filters;};
  button('Взять всё, что помещается',()=>take(null));for(const [i,row]of grave.cargo.entries())if(row.qty>0)button(`${row.item==='$ammo'?'Патроны':row.item==='$filters'?'Фильтры':itemName(row)} ×${row.qty}`,()=>take(i));
  if(grave.money>0)button('Забрать деньги · '+grave.money/10+' А',()=>{s.money=(s.money??0)+grave.money;grave.money=0;});
 }
}
export function returnPanel(s,panel){const text=t=>{const p=document.createElement('p');p.textContent=t;panel.append(p);};text(s.failed?'Отряд погиб':s.barricaded?'Отряд ожидает спасения':'Отряд вернулся на Автозаводскую');for(const h of s.heroes){const base=s.departureHeroes?.find(b=>b.id===h.id);text(`${h.name}: ${h.dead||s.failed?'погиб':Math.round(h.hp)+' HP'} · облучение ${h.radiation??0} · опыт за поход ${Math.max(0,(h.level*100*(h.level-1)/2+(h.xp??0))-((base?.level??h.level)*100*((base?.level??h.level)-1)/2+(base?.xp??h.xp??0)))}`);}text(`Фильтры ${s.filters??0} · запас патронов ${s.ammo??0}`);if(s.failed)text('Тела, снаряжение и сумка сохранены в клетке '+s.deathCell+'. Можно начать новый пробный поход.');if(s.settlementError)text('Перенос не завершён: '+s.settlementError);else if(s.settled)text('Результат сохранён. Повторная выдача исключена.');if(s.trialMode)text('Пробная копия отряда: основное сохранение не изменяется.');}
