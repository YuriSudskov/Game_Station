import {act,createGame,itemName,effectiveMaxHp,consumableLimit,medicalSupplyLimit,canUseEquipment,heroConfig} from './game.js';
import {ITEMS} from './data.js';
import {actualCargo} from './hike-building-search.js';
import {slotCount,groupCapacity} from './hike-preparation.js';
import {healingSupplies,grenadeSupplies} from './kolom-jrpg.js';
import {unloadHikeAmmo} from './hike-lifecycle.js';
const allowed=new Set(['equip','unequipWeapon','unequipBody','unequipAccessory','pack','bandage','dressingKit','medicKit','doctorKit','broth','ghoulKebab','leaderKebab','mushroomTea','pukGrassDecoction']);
export function stalkerAction(state,heroId,action,random=Math.random){
 if(action.type==='sterileBandage'&&state.rpgRules){const s=structuredClone(state),h=s.heroes.find(h=>h.id===heroId),row=s.cargo?.find(r=>r.item==='sterileBandage'&&r.qty>0);if(s.ended||s.pending?.length||s.rest||!h||h.dead||h.hp<=0||!row)throw Error('Лечение сейчас недоступно.');if(h.hp>=effectiveMaxHp(h))return state;const medicine=h.rpgOriginal?.skills?.find(skill=>skill.id==='medicine')?.bonus??0;row.qty--;s.cargo=s.cargo.filter(r=>r.qty>0);h.hp=Math.min(effectiveMaxHp(h),h.hp+10+Math.floor(random()*11)+10*medicine);return s;}
 if(!allowed.has(action.type))throw Error('Действие недоступно в походе.');
 if(state.ended||state.pending?.length||state.rest)throw Error('Сначала завершите текущую сцену.');
 const hero=state.heroes.find(h=>h.id===heroId);if(!hero||hero.dead||hero.hp<=0)throw Error('Герой недоступен.');
 if(['equip','unequipWeapon'].includes(action.type)){const unloaded=unloadHikeAmmo({...state,heroes:[hero]});state={...state,ammo:unloaded.ammo,heroes:state.heroes.map(h=>h.id===heroId?unloaded.heroes[0]:h)};}
 const cargo=actualCargo(state),inventory=cargo.filter(r=>!r.item.startsWith('$')).map((r,i)=>({...structuredClone(r),uid:r.uid??'hike-cargo-'+i}));
 if(action.type==='equip'&&['special','pet'].includes(ITEMS[inventory.find(r=>r.uid===action.uid)?.item]?.type))throw Error('Особое и спутника нельзя менять в походе.');
 const base=createGame();base.heroes=structuredClone(state.heroes);base.hero=base.heroes.find(h=>h.id===heroId);base.selectedHeroId=heroId;base.inventory=inventory;base.inventorySlotsBought=1000;base.filters=0;base.money=0;
 const next=act(base,{...action,heroId},Date.now(),random),nextCargo=[...next.inventory,...cargo.filter(r=>r.item.startsWith('$'))];
 const capacity=groupCapacity(next.heroes);if(slotCount(nextCargo)>capacity&&slotCount(nextCargo)>slotCount(cargo))throw Error('В сумке похода не хватает свободных ячеек.');
 return {...state,heroes:next.heroes,cargo:nextCargo,capacity};
}
export function renderStalkers({state:s,panel,selectedHero=0,onSelect,onAction}){
 panel.classList.add('shelter-dialog','stalkers-dialog');let parent=panel;
 const section=(title,open=false)=>{const details=document.createElement('details'),summary=document.createElement('summary');details.className='stalker-section';details.open=open;summary.textContent=title;details.append(summary);panel.append(details);parent=details;};
 const text=t=>{const p=document.createElement('p');p.textContent=t;parent.append(p);};
 const button=(label,action,disabled=false)=>{const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=()=>{try{onAction(action);}catch(e){text(e.message);}};parent.append(b);};
 const heading=document.createElement('h2');heading.textContent='Статы и снаряжение';panel.append(heading);
 const h=s.heroes[selectedHero]??s.heroes[0];if(!h)return;heading.textContent=`Статы и снаряжение · ${h.name} · ур. ${h.level}`;text(`${Math.round(h.hp)} / ${Math.round(effectiveMaxHp(h))} HP · облучение ${h.radiation??0}`);
 const cfg=heroConfig({heroes:s.heroes},h,'surface').hero,stats=document.createElement('div');stats.className='stalker-primary-stats';for(const [key,label]of [['strength','СИЛА'],['agility','ЛОВКОСТЬ'],['intelligence','ИНТЕЛЛЕКТ'],['perception','ВОСПРИЯТИЕ'],['radiationProtection','РАД']]){const cell=document.createElement('div'),value=document.createElement('b'),name=document.createElement('small');value.textContent=cfg[key]??0;name.textContent=label;cell.append(value,name);stats.append(cell);}panel.append(stats);
 text(`Точность ${Math.round(cfg.accuracy)}% · уклонение ${Math.round(cfg.evasion)}% · инициатива ${cfg.initiative} · защита ${cfg.armor} / ${cfg.thermalArmor}`);
 const busy=h.dead||h.hp<=0,inventory=actualCargo(s).filter(r=>!r.item.startsWith('$')).map((r,i)=>({...r,uid:r.uid??'hike-cargo-'+i}));
 const equipment=document.createElement('div');equipment.className='stalker-equipment-grid';panel.append(equipment);for(const [key,label,type,slot]of [['weapon','Основное','unequipWeapon','main'],['rangedWeapon','Дополнительное','unequipWeapon','ranged'],['body','Броня','unequipBody'],['accessory','Аксессуар','unequipAccessory']]){parent=document.createElement('div');parent.className='stalker-equipment-slot';equipment.append(parent);text(label);text(h[key]?itemName({item:h[key],...h[key+'Details']}):'Пустой слот');if(h[key])button('Снять',{type,slot},busy);}
 section('Выбрать снаряжение из сумки');
 const equipmentRows=inventory.filter(r=>r.qty>0&&['weapon','body','accessory'].includes(ITEMS[r.item]?.type));
 if(!equipmentRows.length)text('В сумке нет снаряжения для смены.');
 for(const row of equipmentRows){const outer=parent,details=document.createElement('details'),summary=document.createElement('summary');details.className='stalker-consumable';summary.textContent=`${itemName(row)} ×${row.qty}`;details.append(summary);outer.append(details);parent=details;
  if(ITEMS[row.item].type==='weapon'){for(const slot of ['main','ranged'])button(slot==='main'?'В основной слот':'В дополнительный слот',{type:'equip',uid:row.uid,slot},busy||!canUseEquipment(h,row));}
  else button(ITEMS[row.item].type==='body'?'В слот брони':'В слот аксессуара',{type:'equip',uid:row.uid},busy||!canUseEquipment(h,row));
  parent=outer;
 }
 const count=item=>inventory.filter(r=>r.item===item).reduce((n,r)=>n+r.qty,0);
 const itemMenu=label=>{const outer=parent,details=document.createElement('details'),summary=document.createElement('summary');details.className='stalker-consumable';summary.textContent=label;details.append(summary);outer.append(details);parent=details;return ()=>{parent=outer;};};
 for(const [title,fields,limit]of [['Гранаты',grenadeSupplies,consumableLimit(h)],['Лечебное',healingSupplies,medicalSupplyLimit(h)]]){
  const total=Object.values(fields).reduce((n,f)=>n+(h[f]??0),0);section(`${title} · ${total} / ${limit}`);let visible=0;
  for(const [item,field]of Object.entries(fields)){const carried=h[field]??0,stock=count(item),others=s.heroes.filter(x=>x.id!==h.id).reduce((n,x)=>n+(x[field]??0),0);if(!carried&&!stock&&!others)continue;visible++;
   const close=itemMenu(`${ITEMS[item].name} · у героя ${carried} · в сумке ${stock}${others?' · у других '+others:''}`);
   if(!s.rpgRules)button('Снарядить 1',{type:'pack',item,qty:1},busy||stock<1||total>=limit);if(!s.rpgRules)button('Взять максимум',{type:'pack',item,max:true},busy||stock<1||total>=limit);if(!s.rpgRules)button('Вернуть 1',{type:'pack',item,qty:-1},busy||!carried);if(fields===healingSupplies)button('Применить',{type:item},busy||carried+stock<1);close();
  }
  if(fields===healingSupplies)for(const item of ['broth','ghoulKebab','leaderKebab','mushroomTea','pukGrassDecoction',...(s.rpgRules?['sterileBandage']:[])])if(count(item)){visible++;const close=itemMenu(`${ITEMS[item].name} · в сумке ${count(item)}`);button('Применить',{type:item},busy);close();}
  if(!visible)text('Нет доступных расходников.');
 }
}

