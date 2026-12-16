import {unitWeight,cargoWeight} from './hike-rpg-rules.js';
import {BUILDING_LOOT} from './hike-building-loot.js';
import {buildingInfo} from './hike-buildings.js';
import {ITEMS} from './data.js';
import {heroConfig,itemValue} from './game.js';
import {groupCapacity,slotCount,stackLimit} from './hike-preparation.js';
const norm=s=>s.toLowerCase().replaceAll('ё','е').replace(/[«»"—–]/g,'').replace(/^жилой дом\s*|^дом\s*/,'').replace(/\s+/g,' ').trim().replace('мебельный магаз','мебельный магазин').replace('магазинин','магазин').replace('научно-исследовательский институт','нии');
export const findingCount=n=>n>=25?4:n>=20?3:n>=16?2:n>12?1:0;
export function rollBuildingSearch(s,random=Math.random){
 const id=`${s.q},${s.r}`,b=s.buildings[id],name=buildingInfo(b.id)?.name??'',pool=BUILDING_LOOT.find(p=>norm(p.name)===norm(name))?.drops??[];
 const ground=structuredClone(b.ground??[]),checks=[];
 for(const h of s.heroes.filter(h=>!h.dead&&!h.unconscious&&h.hp>0))for(let check=0;check<(s.rpgRules?2:1);check++){const c=heroConfig({heroes:s.heroes},h,'surface').hero,roll=1+Math.floor(random()*20),bonus=(c.intelligence??0)+(c.intelligenceCheckBonus??0)-(c.checkPenalty??0),total=roll+bonus,count=findingCount(total);checks.push({name:h.name,roll,bonus,total,count});
  for(let attempt=0;attempt<count;attempt++)for(const drop of pool)if(random()*100<drop.chance){const qty=drop.item==='$ammo'?drop.minQty+Math.floor(random()*(drop.maxQty-drop.minQty+1)):drop.qty,existing=ground.find(r=>r.item===drop.item);if(existing)existing.qty+=qty;else ground.push({item:drop.item,qty,quality:0});}
 }
 return {...s,buildings:{...s.buildings,[id]:{...b,ground,lastSearch:checks}}};
}
export function actualCargo(s){return [...(s.cargo??[]).filter(r=>!['$ammo','$filters'].includes(r.item)),...(s.filters>0?[{item:'$filters',qty:s.filters}]:[]),...(s.ammo>0?[{item:'$ammo',qty:s.ammo}]:[])];}
const compatible=(a,b)=>a.item===b.item&&(a.quality??0)===(b.quality??0)&&JSON.stringify(a.upgrades??[])===JSON.stringify(b.upgrades??[]);
export function takeBuildingLoot(s,index,requested=Infinity){const b=s.buildings?.[`${s.q},${s.r}`],row=b?.ground?.[index];if(!row?.qty)return 0;s.cargo=actualCargo(s);const limit=stackLimit(row),used=slotCount(s.cargo),free=Math.max(0,(s.capacity??groupCapacity(s.heroes))-used),existing=s.cargo.filter(r=>compatible(r,row)),room=limit>1?existing.reduce((n,r)=>n+(limit-r.qty%limit)%limit,0):0,max=free*limit+room,qty=Math.min(row.qty,s.rpgRules?(unitWeight(row)===0?Infinity:Math.max(0,Math.floor(((s.capacity??groupCapacity(s.heroes))-cargoWeight(s.cargo)+1e-8)/unitWeight(row)))):max,requested);if(qty<=0)return 0;
 let left=qty;for(const r of existing){const add=limit>1?Math.min(left,(limit-r.qty%limit)%limit):0;r.qty+=add;left-=add;}if(left)s.cargo.push({...row,qty:left});row.qty-=qty;
 if(row.item==='$ammo')s.ammo=(s.ammo??0)+qty;if(row.item==='$filters')s.filters+=qty;
 return qty;
}
export function takeAllBuildingLoot(s){const ground=s.buildings?.[`${s.q},${s.r}`]?.ground??[];let count=0;
 for(const [i,row]of ground.entries()){const limit=stackLimit(row);if(limit<=1)continue;const room=actualCargo(s).filter(c=>compatible(c,row)).reduce((n,c)=>n+(limit-c.qty%limit)%limit,0);if(room)count+=takeBuildingLoot(s,i,room);}
 const order=ground.map((r,i)=>({r,i})).sort((a,b)=>((b.r.item.startsWith('$')?0:itemValue(b.r))-(a.r.item.startsWith('$')?0:itemValue(a.r))));for(const {i}of order)count+=takeBuildingLoot(s,i);return count;
}

