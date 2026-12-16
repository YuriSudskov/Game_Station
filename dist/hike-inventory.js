import {rpgEnabled,unitWeight,cargoWeight} from './hike-rpg-rules.js';
import {actualCargo} from './hike-building-search.js';
import {stackLimit,groupCapacity} from './hike-preparation.js';
import {itemName,itemValue} from './game.js';
import {ITEMS} from './data.js';
import {comicEquipmentUrl} from './portraits.js';
import {hikeItemIconPath} from './hike-item-art.js';
export function inventorySlots(state){return actualCargo(state).flatMap(row=>Array.from({length:Math.ceil(row.qty/stackLimit(row))},(_,i)=>({...row,qty:Math.min(stackLimit(row),row.qty-i*stackLimit(row))})));}
const name=row=>row.item==='$filters'?'Фильтры':row.item==='$ammo'?'Патроны':itemName(row);
export function renderHikeInventory(panel,state){
 const slots=inventorySlots(state),capacity=state.capacity??groupCapacity(state.heroes),section=document.createElement('section');section.className='hike-bag';
 const heading=document.createElement('h3');heading.textContent=state.rpgRules?`Общий инвентарь · ${cargoWeight(actualCargo(state)).toFixed(1)} / ${capacity} кг`:`Сумка группы · ${slots.length} / ${capacity} ячеек`;section.append(heading);
 const subtitle=document.createElement('p');subtitle.textContent=state.rpgRules?'Количество предметов не ограничено. Надетое снаряжение невесомо.':`Свободно: ${Math.max(0,capacity-slots.length)} · предметы по 10, фильтры по 20, патроны по 500`;section.append(subtitle);
 const grid=document.createElement('div');grid.className='hike-bag-grid';const details=document.createElement('div');details.className='hike-bag-details';details.textContent='Нажмите на предмет, чтобы посмотреть описание.';
 for(let i=0;i<(state.rpgRules?slots.length:Math.max(capacity,slots.length));i++){
  const row=slots[i],cell=document.createElement(row?'button':'div');cell.className='hike-bag-slot'+(!row?' empty':'')+(i>=capacity?' overflow':'');
  if(!row){cell.textContent='+';cell.setAttribute('aria-label','Свободная ячейка '+(i+1));grid.append(cell);continue;}
  cell.type='button';cell.setAttribute('aria-label',`${name(row)}, ${row.qty} шт., ячейка ${i+1}`);
  if(ITEMS[row.item]?.type==='habar')cell.classList.add('habar');
  const art=comicEquipmentUrl(row.item);if(art){const img=document.createElement('img');img.src=art;img.alt='';cell.append(img);}else{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS('http://www.w3.org/2000/svg','path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','hike-bag-icon');svg.setAttribute('aria-hidden','true');path.setAttribute('d',hikeItemIconPath(row.item));svg.append(path);cell.append(svg);}
  const title=document.createElement('span');title.className='bag-item-name';title.textContent=name(row);const count=document.createElement('b');count.className='bag-item-count';count.textContent='×'+row.qty;cell.append(title,count);
  if(row.quality){const quality=document.createElement('small');quality.textContent='Качество +'+row.quality;cell.append(quality);}
  cell.onclick=()=>{for(const el of grid.querySelectorAll('button'))el.classList.remove('selected');cell.classList.add('selected');details.replaceChildren();const title=document.createElement('strong');title.textContent=name(row);const info=document.createElement('p');info.textContent=state.rpgRules?`${unitWeight(row).toFixed(1)} кг / шт. · ${(unitWeight(row)*row.qty).toFixed(1)} кг всего`:`В ячейке ${row.qty} / ${stackLimit(row)}${row.item.startsWith('$')?'':` · ${itemValue(row)/10} А / шт.`}`;const description=document.createElement('p');description.textContent=ITEMS[row.item]?.description??(row.item==='$filters'?'Запас фильтров группы.':'Общий боезапас группы.');details.append(title,info,description);};grid.append(cell);
 }
 section.append(grid,details);panel.append(section);
}
