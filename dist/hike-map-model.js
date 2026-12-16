import {filterInterval,rpgEnabled} from './hike-rpg-rules.js';
import {trapEvent} from './hike-trap.js';
import {terrainAt} from './hike-terrain.js';
import {TEST_HEROES} from './hike-party.js';
import {advanceWeather} from './hike-weather.js';
import {ADDITIONAL_METRO} from './hike-metro-data.js';
import {stationFaction} from './hike-factions.js';
import {applyTimedRadiation} from './hike-radiation.js';
import {cleanSafeCells,isSafeCell} from './hike-safe-cells.js';
import {rollBuilding} from './hike-buildings.js';
import {GUARD_CHANCE} from './hike-encounters.js';
import {BUNKER42_CELL} from './hike-unique-sites.js';
import {rollBuildingSearch} from './hike-building-search.js';
import {HIKE_MONSTERS,monsterEvent} from './hike-monsters.js';
export const TEST_DEPARTURE_MINUTES = 480; // 15:00 relative to the standard 07:00 clock origin
export const RADIUS = 25;
export const HEX_RADIUS = 415; // drawing units; keep the visible hex size unchanged
export const MAP_UNITS_PER_METRE = 3;
export const HEX_DIAMETER_METRES = 2*HEX_RADIUS/MAP_UNITS_PER_METRE;
export const ORIGIN = {lat:55.7074,lon:37.6576};
export const key = (q,r) => `${q},${r}`;
export const distance = (a,b={q:0,r:0}) => Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
export const cells = Array.from({length:2*RADIUS+1},(_,i)=>i-RADIUS).flatMap(q=>Array.from({length:2*RADIUS+1},(_,i)=>({q,r:i-RADIUS}))).filter(c=>distance(c)<=RADIUS);
export const cellDifficulty=cell=>5+Math.round(25*Math.max(0,Math.min(RADIUS,distance(cell))-2)/(RADIUS-2));
const CELL_LEVELS=Object.fromEntries(cells.map(c=>[key(c.q,c.r),cellDifficulty(c)]));
export function prepareCellLevels(state,random=Math.random){
 if(state.cellLevelsVersion===3)return state;
 const offsets={...state.cellDifficultyOffsets},levels={};
 for(const cell of cells){const id=key(cell.q,cell.r);if(!Number.isInteger(offsets[id])||offsets[id]<-3||offsets[id]>3)offsets[id]=Math.floor(random()*7)-3;levels[id]=Math.max(1,CELL_LEVELS[id]+offsets[id]+((state.cellRadiation?.[id]??state.baseRadiation??3)>3?3:0));}
 return {...state,cellDifficultyOffsets:offsets,cellLevels:levels,cellLevelsVersion:3};
}
export const center = ({q,r}) => ({x:HEX_RADIUS*Math.sqrt(3)*(q+r/2),y:HEX_RADIUS*1.5*r});
// Use the same local Web Mercator ground scale as the raster underlay.
export function geographicCell(lat,lon){
  const scale=6378137*Math.cos(ORIGIN.lat*Math.PI/180)*MAP_UNITS_PER_METRE;
  const x=scale*(lon-ORIGIN.lon)*Math.PI/180;
  const y=scale*(Math.asinh(Math.tan(ORIGIN.lat*Math.PI/180))-Math.asinh(Math.tan(lat*Math.PI/180)));
  const r=y/(HEX_RADIUS*1.5),q=x/(HEX_RADIUS*Math.sqrt(3))-r/2;
  const s=-q-r;let rq=Math.round(q),rr=Math.round(r),rs=Math.round(s);
  const dq=Math.abs(rq-q),dr=Math.abs(rr-r),ds=Math.abs(rs-s);
  if(dq>dr&&dq>ds)rq=-rr-rs;else if(dr>ds)rr=-rq-rs;
  return {q:rq===0?0:rq,r:rr===0?0:rr};
}
export const METRO = [
  {name:'Автозаводская',lat:ORIGIN.lat,lon:ORIGIN.lon},
  {name:'Технопарк',lat:55.693624,lon:37.664439},
  {name:'Коломенская',lat:55.678483,lon:37.663924},
  ...ADDITIONAL_METRO.map(station=>({...station,grey:true})),
].map(station=>({...station,grey:stationFaction(station)==='ssm'?false:station.grey,faction:stationFaction(station),...geographicCell(station.lat,station.lon)})).filter(station=>distance(station)<=RADIUS);
export const START_AREA=cells.filter(c=>distance(c)<=2).map(c=>key(c.q,c.r));
export const RPG_START_AREA=cells.filter(c=>distance(c)<=1).map(c=>key(c.q,c.r));
export const startArea=()=>rpgEnabled()?RPG_START_AREA:START_AREA;
export function migrateRpgStartArea(s){if(!s.rpgRules||s.startAreaVersion===2)return s;const forced=new Set(START_AREA.filter(id=>!RPG_START_AREA.includes(id)));const actual=new Set([key(s.q,s.r),...Object.keys(s.buildings??{})]);return {...s,startAreaVersion:2,explored:s.explored.filter(id=>!forced.has(id)||actual.has(id)),checked:(s.checked??[]).filter(id=>!forced.has(id)),seen:(s.seen??[]).filter(id=>!forced.has(id)||actual.has(id))};}

export function initialState(){return {cellLevels:{...CELL_LEVELS},cellLevelsVersion:1,q:0,r:0,steps:0,elapsedMinutes:rpgEnabled()?0:TEST_DEPARTURE_MINUTES,speed:20,speedVersion:2,filters:100,heroes:structuredClone(TEST_HEROES),checked:[...startArea()],shops:[],pending:[],ended:false,explored:[...new Set([...startArea(),...(rpgEnabled()?[]:METRO.map(c=>key(c.q,c.r)))])],seen:[...new Set([...startArea(),...(rpgEnabled()?[]:METRO.map(c=>key(c.q,c.r)))])]};}
export function prepareTravel(state){state=prepareCellLevels(state);return {...state,elapsedMinutes:state.elapsedMinutes??state.steps*20,speed:state.speedVersion===2?(state.speed??20):(state.speed===10?20:state.speed??20),speedVersion:2,filters:state.filters??100,heroes:state.heroes??structuredClone(TEST_HEROES),explored:[...new Set([...state.explored,...startArea()])],checked:[...new Set([...(state.checked??state.explored),...startArea()])],shops:(state.shops??[]).filter(id=>!startArea().includes(id)),pending:(state.pending??[]).filter(e=>!startArea().includes(e.cell))};}
export function stepMinutes(state,target){return state.rpgRules?(state.explored.includes(key(target.q,target.r))?20:60):Math.max(1,Math.round((state.speed??20)*(state.explored.includes(key(target.q,target.r))?1:2)));}
export function routeMinutes(state,path){let minutes=state.elapsedMinutes??state.steps*20;const explored=new Set(state.explored);for(const cell of path){minutes+=stepMinutes({...state,explored:[...explored]},cell);if(!isNight({elapsedMinutes:minutes}))explored.add(key(cell.q,cell.r));}return minutes;}
export function travelClock(state){return clock((state.elapsedMinutes??state.steps*20)/20);}
export function isNight(state){return travelClock(state).period==='Ночь';}
export function logAction(state,text){const t=travelClock(state);return {...state,journal:[...(state.journal??[]),{day:t.day,time:t.time,text}]};}
export function prepareFindings(state){return {...state,checked:state.checked??[...state.explored],shops:state.shops??[],pending:state.pending??[],rewards:state.rewards??[],ended:state.ended??false};}
export function checkFindings(state,random=Math.random){
  if(startArea().includes(key(state.q,state.r)))return state;
  if(isSafeCell(state))return cleanSafeCells(state);
  if(isNight(state))return state;
  state=prepareFindings(state);const id=key(state.q,state.r);
  if(state.checked.includes(id)){const roll=random();return {...state,pending:roll<GUARD_CHANCE?[{type:'guard',cell:id}]:roll<GUARD_CHANCE+.05?[monsterEvent(id,random)]:roll<GUARD_CHANCE+.10?[trapEvent(id,random)]:[]};}
  const remains=random()<.1,building=id===BUNKER42_CELL?null:rollBuilding(random);
  const encounterRoll=random(),trap=encounterRoll>=GUARD_CHANCE+.05&&encounterRoll<GUARD_CHANCE+.10,guard=encounterRoll<GUARD_CHANCE,monster=encounterRoll>=GUARD_CHANCE&&encounterRoll<GUARD_CHANCE+.05;
  return {...state,checked:[...state.checked,id],buildings:{...state.buildings,...(building?{[id]:building}:{})},pending:[...(guard?[{type:'guard',cell:id}]:monster?[monsterEvent(id,random)]:trap?[trapEvent(id,random)]:[]),...(!trap&&remains?[{type:'remains',cell:id}]:[]),...(building?[{type:'building',cell:id}]:[])]};
}
export function resolveFinding(state,choice,random=Math.random){
  const event=state.pending?.[0];if(!event||isNight(state))return state;
  if(['shop','building'].includes(event.type)&&choice!=='leave'||event.type==='remains'&&!['search','leave'].includes(choice))return state;
  if(event.type==='remains'&&choice==='search')return state;
  return {...state,pending:state.pending.slice(1)};
}
export function finishHike(state){if(state.ended||isNight(state)||state.pending?.length||!METRO.some(s=>distance(state,s)===0))return state;return {...state,ended:true};}
export function searchBuilding(state,random=Math.random){
 const id=key(state.q,state.r),building=state.buildings?.[id];
 if(state.ended||state.pending?.length||isNight(state)||!building||building.remaining<=0)return state;
 if(building.occupant)return state;
 if(random()<.05)return {...state,buildings:{...state.buildings,[id]:{...building,occupant:{enemies:[structuredClone(HIKE_MONSTERS.slime)]}}}};
 state=applyTimedRadiation(state,state.rpgRules?60:40);
 state=rollBuildingSearch(state,random);
 const before=state.elapsedMinutes,elapsedMinutes=before+(state.rpgRules?60:40);
 let filters=state.filters,heroes=structuredClone(state.heroes);
 for(let tick=Math.floor(before/filterInterval(state));tick<Math.floor(elapsedMinutes/filterInterval(state));tick++)for(const h of heroes){if(h.dead||h.hp<=0||h.unconscious)continue;if(filters>0)filters--;else h.unconscious=true;}
 const failed=heroes.every(h=>h.dead||h.hp<=0||h.unconscious);
 return logAction(advanceWeather({...state,filters,heroes,elapsedMinutes,spentFilters:(state.spentFilters??0)+(state.filters-filters),failed,ended:failed,deathCell:failed?id:state.deathCell,buildings:{...state.buildings,[id]:{...state.buildings[id],remaining:building.remaining-1}}},elapsedMinutes),'Обыскали здание. Результаты поиска доступны для выбора.');
}
export function startHike(state){if(!state.ended)return state;return reveal({...state,q:0,r:0,steps:0,elapsedMinutes:state.rpgRules?0:TEST_DEPARTURE_MINUTES,filters:100,heroes:structuredClone(TEST_HEROES),ended:false,failed:false,pending:[]});}
export function reveal(state){
  const defaults=initialState();
  return {...state,explored:[...new Set([...state.explored,...defaults.explored])],seen:[...new Set([...defaults.seen,...(state.seen??[]),...state.explored,...cells.filter(c=>distance(c,state)<=1).map(c=>key(c.q,c.r))])]};
}
export function move(state,target){
  if(state.ended||state.rest||state.pending?.length||distance(state,target)!==1||distance(target)>RADIUS||terrainAt(target).blocked)return state;
  state=applyTimedRadiation(state,stepMinutes(state,target));
  const before=state.elapsedMinutes??state.steps*20,elapsedMinutes=before+stepMinutes(state,target);
  let filters=state.filters??100,heroes=structuredClone(state.heroes??TEST_HEROES);
  for(let tick=Math.floor(before/filterInterval(state));tick<Math.floor(elapsedMinutes/filterInterval(state));tick++)for(const hero of heroes){if(hero.unconscious)continue;if(filters>0)filters--;else hero.unconscious=true;}
  const failed=heroes.every(h=>h.unconscious);
  const night=isNight({elapsedMinutes});
  return advanceWeather(reveal({...state,previousCell:{q:state.q,r:state.r},...target,steps:state.steps+1,elapsedMinutes,filters,spentFilters:(state.spentFilters??0)+(state.filters-filters),heroes,failed,ended:failed,deathCell:failed?key(target.q,target.r):state.deathCell,explored:night?state.explored:[...new Set([...state.explored,key(target.q,target.r)])]}),elapsedMinutes);
}
export function clock(steps){const minutes=420+Math.round(steps*20);return {day:Math.floor(minutes/1440)+1,time:`${String(Math.floor(minutes/60)%24).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`,period:minutes%1440<420?'Ночь':minutes%1440<480?'Рассвет':minutes%1440<1140?'День':minutes%1440<1200?'Закат':'Ночь'};}






