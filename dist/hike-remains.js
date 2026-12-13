import {ITEMS} from './data.js';
import {heroConfig,itemValue,canUpgrade,upgradedItem,levelUp,itemName} from './game.js';
import {rng} from './combat.js';
import {generateReward} from './reward-search.js';
import {skill,healEncounter} from './hike-encounters.js';
import {spend,explode,takeTrapLoot} from './hike-trap.js';
import {healingSupplies} from './kolom-jrpg.js';
const living=s=>s.heroes.filter(h=>!h.dead&&!h.unconscious&&h.hp>0);
const rolls=()=>rng(Math.floor(Math.random()*4294967296));
export function beginRemains(s,r=rolls()){
 const e=s.pending?.[0];if(e?.type!=='remains'||e.phase)return;
 e.hasTrap=r.int(1,100)<=25;const n=e.hasTrap?r.int(1,100):0;e.item=n<=50?'tinGrenade':n<=85?'pipeGrenade':'dynamite';e.phase='choice';e.ground=[];e.disarmDc=e.item==='dynamite'?20:17;
}
export function remainsTier(total,level){const base=Math.max(1,level);return total<10?null:total<14?{min:base,max:2*base,filters:[0,0],chance:0,level:base}:total<18?{min:2*base,max:3*base,filters:[1,1],chance:25,level:base}:total<22?{min:3*base,max:4*base,filters:[1,2],chance:50,level:base}:total<26?{min:4*base,max:5*base,filters:[2,3],chance:75,level:base+1}:{min:5*base,max:6*base,filters:[3,4],chance:100,level:base+2};}
function finishSearch(s,e,h,r){
 const c=heroConfig({heroes:s.heroes},h,'surface').hero,roll=r.int(1,20),bonus=(c.intelligence??0)+(c.intelligenceCheckBonus??0)-(c.checkPenalty??0),penalty=e.hasTrap?3:0,total=roll+bonus-penalty;
 e.searchResult={heroId:h.id,name:h.name,roll,bonus,penalty,total};e.phase='done';
 const tier=remainsTier(total,s.cellLevels?.[e.cell]??5);if(!tier){(s.encounterLog??=[]).push(h.name+': поиск '+total+' — ничего не найдено.');return;}
 levelUp(h,5);const money=r.int(tier.min,tier.max)*10,filters=r.int(...tier.filters);s.money=(s.money??0)+money;if(filters)e.ground.push({item:'$filters',qty:filters});
 e.searchResult.money=money;e.searchResult.filters=filters;
 if(tier.chance&&r.int(1,100)<=tier.chance){let reward=generateReward(tier.level,r,{itemValue,canUpgrade,upgradedItem});if(reward.items.some(row=>row.rarity==='unique'))reward={items:[],money:reward.budget};e.ground.push(...reward.items);s.money+=reward.money;e.searchResult.reward={...reward,level:tier.level};}
 (s.encounterLog??=[]).push(h.name+': поиск '+roll+' + '+bonus+(penalty?' − 3':'')+' = '+total+'; +5 опыта. Найдено '+money/10+' А, фильтры '+filters+(e.searchResult.reward?', дополнительная награда уровня '+tier.level:'.'));
}
export function remainsAction(s,action,id,r=rolls()){
 const e=s.pending?.[0];if(e?.type!=='remains'||!e.phase)return;
 if(action==='leave'){const m=420+s.elapsedMinutes;(s.journal??=[]).push({day:Math.floor(m/1440)+1,time:String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),text:'Останки сталкера: '+(s.encounterLog??[]).join(' ')+' Встреча завершена.'});s.pending.shift();s.encounterLog=[];return;}
 let h=living(s).find(h=>h.id===id);if(!h)return;
 if(action==='check'&&e.phase==='choice'&&!e.safetyChecked){e.safetyChecked=true;const check=skill(s,h,'perception',14,r);e.detected=e.hasTrap&&check.success;(s.encounterLog??=[]).push(e.detected?'Обнаружена ловушка: '+ITEMS[e.item].name+'.':'Ничего подозрительного не обнаружено.');}
 else if(action==='disarm'&&e.phase==='choice'&&e.detected&&!e.trapResolved){if(!spend(s,e))return;h=living(s).find(member=>member.id===id);if(!h)return;e.trapResolved=true;const check=skill(s,h,'intelligence',e.disarmDc,r);if(check.success)e.ground.push({item:e.item,qty:1});else {explode(s,e,h,r);e.phase='choice';}}
 else if(action==='search'&&['choice','interrupted'].includes(e.phase)&&(!e.detected||e.trapResolved)){
  if(!e.searchPaid){e.searchPaid=true;if(!spend(s,e))return;}
  h=living(s).find(member=>member.id===id);if(!h)return;
  if(e.hasTrap&&!e.trapResolved){e.trapResolved=true;explode(s,e,h,r);e.phase='interrupted';e.searchVictim=h.id;(s.encounterLog??=[]).push('Обыск прерван взрывом. Можно лечиться и продолжить без дополнительных затрат времени.');return;}
  finishSearch(s,e,h,r);
 }
}
export function renderRemains({state:s,panel,save,render}){
 beginRemains(s);save();const e=s.pending?.[0];if(e?.type!=='remains')return;
 const text=t=>{const p=document.createElement('p');p.textContent=t;panel.append(p);};const button=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{fn();save();render();};panel.append(b);};
 text('Останки растерзанного сталкера');const art=document.createElementNS('http://www.w3.org/2000/svg','svg');art.setAttribute('viewBox','0 0 400 130');art.classList.add('finding-art');art.setAttribute('aria-label','Схема останков сталкера');art.setAttribute('role','img');art.innerHTML='<path d="M25 110L80 92L135 112L185 98L235 113L290 93L370 111M105 83L143 66L191 75L220 91L265 88M155 68L144 45L177 38L196 63M220 90L247 109M117 80L87 100M201 76L213 59L240 62"/>';panel.append(art);text('Проверить безопасность можно бесплатно. Разминирование и обыск занимают по 20 минут. Одна попытка каждой проверки на группу.');
 if(e.phase==='choice'&&!e.safetyChecked)for(const h of living(s))button(h.name+' · проверить ловушки (ВОСП 14)',()=>remainsAction(s,'check',h.id));
 if(e.detected&&!e.trapResolved){text(ITEMS[e.item].name+' · сложность разминирования '+e.disarmDc);for(const h of living(s))button(h.name+' · обезвредить (ИНТ '+e.disarmDc+')',()=>remainsAction(s,'disarm',h.id));}
 if(['choice','interrupted'].includes(e.phase)&&(!e.detected||e.trapResolved))for(const h of living(s))button(h.name+(e.searchPaid?' · продолжить обыск без затрат времени':' · обыскать (ИНТ, 20 мин.)'),()=>remainsAction(s,'search',h.id));
 if(e.trapResolved)for(const h of living(s))for(const [item,field]of Object.entries(healingSupplies))if(h[field]>0)button(h.name+' · '+ITEMS[item].name,()=>healEncounter(s,h.id,item));
 for(const [i,row]of e.ground.entries())if(row.qty>0)button((row.item==='$filters'?'Фильтры':itemName(row))+' ×'+row.qty,()=>takeTrapLoot(s,i));if(e.ground.some(r=>r.qty>0))button('Взять всё, что помещается',()=>takeTrapLoot(s));
 for(const line of s.encounterLog??[])text(line);button('Уйти · оставить невзятое',()=>remainsAction(s,'leave'));
}
