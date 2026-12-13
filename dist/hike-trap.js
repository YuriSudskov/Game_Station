import {ITEMS} from './data.js';
import {heroConfig,itemValue,canUpgrade,upgradedItem} from './game.js';
import {skill,healEncounter} from './hike-encounters.js';
import {rng,damageAfterArmor} from './combat.js';
import {generateReward} from './reward-search.js';
import {settleBattleTime} from './hike-battle-time.js';
import {takeBuildingLoot,takeAllBuildingLoot} from './hike-building-search.js';
import {healingSupplies} from './kolom-jrpg.js';
const living=s=>s.heroes.filter(h=>!h.dead&&!h.unconscious&&h.hp>0);
const randomRolls=()=>rng(Math.floor(Math.random()*4294967296));
export function trapEvent(cell,random=Math.random){const n=random();return {type:'trap',cell,item:n<.6?'tinGrenade':n<.9?'pipeGrenade':'molotov'};}
export function explode(s,e,h,r){const c=heroConfig({heroes:s.heroes},h,'surface').hero,w=ITEMS[e.item],dodge=r.int(1,20)+(c.agility??0)-(c.checkPenalty??0)>=w.dodgeDc,raw=r.int(w.min,w.max)*(dodge?.5:1),damage=damageAfterArmor(raw,w.damageType==='physical'?c.armor:c.thermalArmor);h.hp=Math.max(0,h.hp-damage);h.dead=h.hp<=0;if(!living(s).length){s.failed=s.ended=true;s.deathCell=e.cell;}e.phase='done';(s.encounterLog??=[]).push(`${h.name}: сработала ${w.name}, урон ${damage}${dodge?' (частичный уворот)':''}.`);}
export function beginTrap(s,r=randomRolls()){const e=s.pending?.[0];if(e?.type!=='trap'||e.phase)return;e.ground=[];const heroes=living(s);if(!heroes.length)return;e.phase=heroes.map(h=>skill(s,h,'perception',14,r)).some(c=>c.success)?'choice':'done';if(e.phase==='done')explode(s,e,heroes[r.int(0,heroes.length-1)],r);}
export function spend(s,e){const timer={combat:{},searched:true};s.pending[0]=timer;settleBattleTime(s);s.pending[0]=e;if(!living(s).length){s.failed=s.ended=true;s.deathCell=e.cell;return false;}return true;}
export function trapAction(s,action,id,r=randomRolls()){const e=s.pending?.[0];if(e?.type!=='trap')return;
 if(action==='leave'){const minute=420+s.elapsedMinutes;(s.journal??=[]).push({day:Math.floor(minute/1440)+1,time:String(Math.floor(minute/60)%24).padStart(2,'0')+':'+String(minute%60).padStart(2,'0'),text:'Ловушка: '+(s.encounterLog??[]).join(' ')+' Встреча завершена.'});s.pending.shift();s.encounterLog=[];return;}
 let h=living(s).find(h=>h.id===id);if(!h)return;
 if(action==='disarm'&&e.phase==='choice'){if(!spend(s,e))return;h=living(s).find(member=>member.id===id);if(!h){e.phase='done';return;}const check=skill(s,h,'intelligence',17,r);if(check.success){e.ground.push({item:e.item,qty:1});e.phase='search';}else explode(s,e,h,r);}
 else if(action==='search'&&e.phase==='search'){if(!spend(s,e))return;h=living(s).find(member=>member.id===id);if(!h){e.phase='done';return;}e.phase='done';if(skill(s,h,'perception',16,r).success){e.rewardLevel=Math.max(1,(s.cellLevels?.[e.cell]??5)-2);const reward=generateReward(e.rewardLevel,r,{itemValue,canUpgrade,upgradedItem});e.ground.push(...reward.items);s.money=(s.money??0)+reward.money;(s.encounterLog??=[]).push('Найдена одна награда уровня '+e.rewardLevel+(reward.money?' · '+reward.money/10+' А':'')+'.');}}
}
export function takeTrapLoot(s,index=null){const e=s.pending?.[0];if(!['trap','remains'].includes(e?.type))return;const proxy={...s,buildings:{[e.cell]:{ground:e.ground}}};if(index===null)takeAllBuildingLoot(proxy);else takeBuildingLoot(proxy,index);s.cargo=proxy.cargo;s.filters=proxy.filters;s.ammo=proxy.ammo;}
export function renderTrap({state:s,panel,save,render}){beginTrap(s);save();const e=s.pending[0];if(!e)return;const text=t=>{const p=document.createElement('p');p.textContent=t;panel.append(p);};const button=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{fn();save();render();};panel.append(b);};text('Ловушка среди развалин · '+ITEMS[e.item].name);const art=document.createElementNS('http://www.w3.org/2000/svg','svg');art.setAttribute('viewBox','0 0 400 130');art.classList.add('finding-art');art.setAttribute('aria-label','Схема растяжки среди развалин');art.setAttribute('role','img');art.innerHTML='<path d="M20 112L60 78L90 110L120 89L145 112M250 112L290 82L330 110L370 90M75 88L285 89M285 89L305 62M296 51H317V78H296ZM302 42H311V51M20 118H380M125 119L154 101L180 119"/>';panel.append(art);text('Разминирование и последующий поиск занимают по 20 минут.');
 if(e.phase==='choice')for(const h of living(s))button(h.name+' · обезвредить (ИНТ 17)',()=>trapAction(s,'disarm',h.id));
 if(e.phase==='search')for(const h of living(s))button(h.name+' · поиск (ВОСП 16)',()=>trapAction(s,'search',h.id));
 for(const [i,row]of (e.ground??[]).entries())if(row.qty>0)button(ITEMS[row.item].name+' ×'+row.qty,()=>takeTrapLoot(s,i));if(e.ground?.some(r=>r.qty>0))button('Взять всё, что помещается',()=>takeTrapLoot(s));
 if(e.phase==='done')for(const h of living(s))for(const [item,field]of Object.entries(healingSupplies))if(h[field]>0)button(h.name+' · '+ITEMS[item].name,()=>healEncounter(s,h.id,item));
 for(const line of s.encounterLog??[])text(line);button(e.phase==='choice'?'Обойти без затрат времени':'Завершить встречу · оставить невзятое',()=>trapAction(s,'leave'));
}
