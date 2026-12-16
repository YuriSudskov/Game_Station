import {enableRpgRules,filterInterval} from './hike-rpg-rules.js';
import {rpgSource,registerRpgItems} from './hike-rpg-source.js';
import {halveSearches} from './hike-buildings.js';
const rpgTrial=new URLSearchParams(location.search).has('rpgTrial');if(rpgTrial){enableRpgRules();registerRpgItems();}
import {renderRemains} from './hike-remains.js';
import {renderTrap} from './hike-trap.js';
import {commitDeparture,recoverDeparture} from './hike-storage.js';
const gameMode=!rpgTrial&&new URLSearchParams(location.search).has('game');
if(!rpgTrial)recoverDeparture(localStorage);
import {rescueCost,rescue} from './hike-shelter.js';
import {hikeDeparture,hikeSettlement} from './game.js';
import {prepareHikeAmmo,unloadHikeAmmo,recordHikeDeaths} from './hike-lifecycle.js';
import {gravePanel,returnPanel} from './hike-return-ui.js';
import {startGuardBattle} from './hike-encounters.js';
import {buildingOffset} from './hike-building-layout.js';
import {shipHabar,friendlyMetro} from './hike-habar-transfer.js';
import {renderHikeInventory} from './hike-inventory.js';
import {stalkerAction,renderStalkers} from './hike-stalkers.js';
import {takeBuildingLoot,takeAllBuildingLoot,actualCargo} from './hike-building-search.js';
import {slotCount,groupCapacity} from './hike-preparation.js';
import {prepareUniqueSites} from './hike-unique-sites.js';
import {buildingInfo,migrateBuildings} from './hike-buildings.js';
import {TEST_DEPARTURE_MINUTES,searchBuilding} from './hike-map-model.js';
import {renderGuard} from './hike-encounters-ui.js';
import {shelterPanel,queueRest} from './hike-shelter-ui.js';
import {WEATHER,initializeWeather,cellRadiation,weatherRadiationText} from './hike-weather.js';
import {cells,center,key,distance,initialState,migrateRpgStartArea,prepareTravel,stepMinutes,routeMinutes,travelClock,isNight,logAction,prepareFindings,checkFindings,resolveFinding,finishHike,startHike,reveal,move,clock,ORIGIN,METRO,MAP_UNITS_PER_METRE} from './hike-map-model.js';
import {terrainAt} from './hike-terrain.js';
import {findRoute} from './hike-route.js';
import {heroConfig,itemName,effectiveMaxHp} from './game.js';
import {MAIN_SAVE_KEY,copySource,mountPreparation} from './hike-preparation.js';
import {FACTIONS} from './hike-factions.js';
import {prepareRadiationZones} from './hike-radiation-zones.js';
import {isSafeCell} from './hike-safe-cells.js';
const $=id=>document.getElementById(id), ns='http://www.w3.org/2000/svg', storage=rpgTrial?'station-hike-rpg-trial-v1':'station-hike-map-prototype-v2';
if(rpgTrial&&new URLSearchParams(location.search).has('reset')){const backup={at:new Date().toISOString(),saves:Object.fromEntries(['stantsiya-save-v1','avtozavodskaya.expeditions.v1','station-hike-map-prototype-v2',storage,'station-hike-source-v1','station-hike-preparation-draft-v1'].map(k=>[k,localStorage.getItem(k)]))};localStorage.setItem('station-hike-backup-'+Date.now(),JSON.stringify(backup));const fresh=initialState();Object.assign(fresh,{rpgRules:true,trialMode:true,prepared:false,preparing:true});localStorage.setItem(storage,JSON.stringify(fresh));const old=JSON.parse(localStorage.getItem('station-hike-map-prototype-v2')??'null');if(old){const reset={...initialState(),prepared:false,preparing:true,graves:old.graves??[],strandedGroups:old.strandedGroups??[]};localStorage.setItem('station-hike-map-prototype-v2',JSON.stringify(reset));}if(!new URLSearchParams(location.search).has('keepLoadout'))localStorage.removeItem('station-hike-preparation-draft-v1');history.replaceState(null,'',location.pathname+'?rpgTrial=1');}
let state=initialState();
try{const saved=JSON.parse(localStorage.getItem(storage));if(saved&&cells.some(c=>c.q===saved.q&&c.r===saved.r)&&Number.isInteger(saved.steps)&&saved.steps>=0&&Array.isArray(saved.explored))state={...saved,explored:saved.explored.filter(k=>cells.some(c=>key(c.q,c.r)===k))};}catch{}
if(rpgTrial){state.rpgRules=true;state.trialMode=true;document.querySelector('.legend')?.setAttribute('data-rpg','true');document.querySelector('footer>small').textContent='Пробный RPG-поход · новая клетка 60 мин · разведанная 20 мин · обыск 60 мин · фильтр на героя в час.';}
if(rpgTrial&&state.startAreaVersion!==2){localStorage.setItem('station-hike-startarea-backup-'+Date.now(),JSON.stringify(state));state=migrateRpgStartArea(state);}
if(!state.seen&&state.steps===0)state=initialState();
state=prepareRadiationZones(migrateBuildings(initializeWeather(prepareTravel(prepareFindings(reveal(state))))));
if(state.encountersMapVersion!==1){state={...state,...initialState(),heroes:state.heroes,filters:state.filters,prepared:state.prepared,preparing:state.preparing,buildings:{},shops:[],pending:[],journal:[],cellRadiation:state.cellRadiation,encountersMapVersion:1};state=prepareRadiationZones(initializeWeather(state));}
if(!rpgTrial&&state.steps===0&&state.elapsedMinutes===0){state=initializeWeather({...state,elapsedMinutes:TEST_DEPARTURE_MINUTES,weatherIndex:null,weatherCheckedMinute:null,journal:[]});}
save();
let scale=1,offset={x:0,y:0},width=0,height=0,drag=null;
let planned=[],walking=false;
state=prepareUniqueSites(state);save();
let popup=state.rest?{kind:'shelter'}:null,selectedHero=0,searching=false;
state.hikeRunId??=crypto.randomUUID();save();
const home=document.createElement('a');home.href='./index.html';home.textContent='Вернуться на станцию';home.className='button';$('reset').parentElement.append(home);
state.spentFilters??=Math.max(0,(state.cargo??[]).filter(r=>r.item==='$filters').reduce((n,r)=>n+r.qty,0)-(state.filters??0));
function returnFilterReserve(){
  if(!state.reserveFilters)return 0;
  const path=findRoute(state,{q:0,r:0},c=>terrainAt(c).blocked,c=>stepMinutes(state,c));
  if(distance(state,{q:0,r:0})>0&&!path.length)return null;
  return (Math.floor(routeMinutes(state,path)/filterInterval(state))-Math.floor(state.elapsedMinutes/filterInterval(state)))*state.heroes.filter(h=>!h.unconscious&&!h.dead).length;
}
function showPreparation(fresh){
  state.preparing=true;save();
  planned=[];popup=null;showRoute();document.body.classList.add('preparing');const root=$('preparation');root.hidden=false;
  let source;
  if(rpgTrial&&!fresh?.rpg){const profile=JSON.parse(localStorage.getItem('avtozavodskaya.expeditions.v1')??'null');fresh=rpgSource(profile)??fresh;}

  if(gameMode&&(!state.linked||state.ended))fresh=JSON.parse(localStorage.getItem(MAIN_SAVE_KEY)??'null');
  try{const raw=fresh??JSON.parse(localStorage.getItem('station-hike-source-v1')??'null');source=raw?.copiedAt?raw:copySource(raw??JSON.parse(localStorage.getItem(MAIN_SAVE_KEY)??'null'));localStorage.setItem('station-hike-source-v1',JSON.stringify(source));}
  catch(e){root.replaceChildren();const p=document.createElement('p');p.textContent=e.message;root.append(p);const file=document.createElement('input');file.type='file';file.accept='.json';file.setAttribute('aria-label','Импортировать JSON-сохранение');file.onchange=async()=>{try{showPreparation(JSON.parse(await file.files[0].text()));}catch(error){p.textContent=error.message;}};root.append(file);return;}
  if(state.ended&&state.linked&&!state.failed&&!state.barricaded){const current=JSON.parse(localStorage.getItem(MAIN_SAVE_KEY)??'null');if(current){source=copySource(current);source.ammo=current.money??0;localStorage.setItem('station-hike-source-v1',JSON.stringify(source));}}
  let draft;try{draft=JSON.parse(localStorage.getItem('station-hike-preparation-draft-v1'));}catch{}
  const blockedIds=new Set((state.strandedGroups??[]).flatMap(g=>g.heroes.map(h=>h.id)));source={...source,heroes:source.heroes.map(h=>(state.rescuedHeroes??[]).find(r=>r.id===h.id)??h).filter(h=>!blockedIds.has(h.id)&&!(h.adventureCooldownUntil>Date.now()))};
  mountPreparation(root,{source,previousDraft:draft,
    onRefresh:raw=>{try{const next=copySource(raw?.heroes?raw:JSON.parse(localStorage.getItem(MAIN_SAVE_KEY)??'null'));localStorage.removeItem('station-hike-preparation-draft-v1');showPreparation(next);}catch(e){root.append(Object.assign(document.createElement('p'),{textContent:e.message}));}},
    onAmmoChange:qty=>{source.ammo=qty;localStorage.setItem('station-hike-source-v1',JSON.stringify(source));showPreparation(source);},
    onStart:loadout=>{const runId=crypto.randomUUID(),trial=rpgTrial||(!gameMode&&Boolean(state.failed||state.trialMode));let party=structuredClone(loadout);if(trial)for(const h of party.heroes){h.id='trial-'+runId+'-'+h.id;h.job=null;h.dead=false;}
      let next=logAction(prepareTravel(prepareFindings(reveal({...state,...party,departureHeroes:structuredClone(party.heroes),money:0,recoveredBodies:[],hikeRunId:runId,trialMode:trial,linked:false,settled:false,settlementError:null,habarShipments:0,spentFilters:0,repairedFilters:0,q:0,r:0,steps:0,elapsedMinutes:rpgTrial?0:TEST_DEPARTURE_MINUTES,pending:[],rest:null,selectedShelter:null,shelterSearch:[],barricaded:false,ended:false,failed:false,prepared:true,preparing:false,weatherIndex:null,weatherCheckedMinute:null,journal:[]}))),'Вышли из Автозаводской. Начали поход.');
      const raw=localStorage.getItem(MAIN_SAVE_KEY);if(!trial&&raw){const original=JSON.parse(raw),main=hikeDeparture(original,loadout,runId);next.heroes=loadout.heroes.map(member=>({...structuredClone(original.heroes.find(h=>h.id===member.id)),job:null}));next.departureHeroes=structuredClone(next.heroes);next.capacity=groupCapacity(next.heroes);if(slotCount(next.cargo)>next.capacity)throw Error('Изменились параметры героев: сумка переполнена.');next.linked=true;}else next.trialMode=true;
      next=initializeWeather(prepareHikeAmmo(next));if(next.linked)commitDeparture(localStorage,next,loadout);state=next;root.hidden=true;document.body.classList.remove('preparing');save();render();recenter();}
  });
  if(state.linked&&!state.ended){const resume=document.createElement('button');resume.textContent='Продолжить текущий поход';resume.onclick=()=>{state.preparing=false;root.hidden=true;document.body.classList.remove('preparing');save();render();recenter();};root.prepend(resume);}
}
const nodes=new Map(),tiles=new Map();
function element(tag,attrs){const e=document.createElementNS(ns,tag);for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);return e;}
function renderFindings(){
  const panel=$('map-dialog'),actions=$('hike-actions'),event=state.pending[0];panel.replaceChildren();panel.classList.remove('shelter-dialog','stalkers-dialog');actions.replaceChildren();
  const blocked=Boolean(event||popup||searching);
  $('map-overlay').hidden=!blocked;$('canvas').inert=blocked;$('reset').disabled=walking||searching||Boolean(event);
  function text(message,parent=panel){const p=document.createElement('p');p.textContent=message;parent.append(p);}
  function button(label,handler,parent=panel){const b=document.createElement('button');b.textContent=label;b.disabled=walking||searching;b.onclick=handler;parent.append(b);return b;}
  function open(kind){popup={kind};renderFindings();}
  button('Инвентарь',()=>open('inventory'),actions);
  if(!event&&!state.ended&&(state.graves??[]).some(g=>g.cell===key(state.q,state.r)))button('Тела и вещи погибшего отряда',()=>open('graves'),actions);
  if(!event&&!state.rest&&!state.ended)button('Сталкеры',()=>open('stalkers'),actions);
  if(!event&&!state.ended&&state.strandedGroups?.some(g=>g.cell===key(state.q,state.r))){const cost=rescueCost(state);button('Спасти отряд · фильтры '+(cost??'путь не найден'),()=>{if(rescue(state)){popup=null;save();render();recenter();}},actions);}
  if(!event&&!state.ended){
    const minute=(420+state.elapsedMinutes)%1440;
    if(state.rest||state.shelters?.[key(state.q,state.r)]||isNight(state)||minute>=1080)button(state.rest?'Продолжить отдых':'Искать укрытие',()=>open('shelter'),actions);
    if(!isNight(state)){
      const building=state.buildings?.[key(state.q,state.r)];if(building)button(`${buildingInfo(building.id).name} · ${building.remaining}/${building.total}`,()=>open('building'),actions);
      if(friendlyMetro(state)){const exit=button('Спуститься в метро',()=>{state=logAction(finishHike(state),'Спустились в метро. Поход завершён.');planned=[];showRoute();save();popup={kind:'ended'};render();},actions);exit.classList.add('hike-end-button');}
      if(friendlyMetro(state))button('Скинуть хабар · 20 мин',()=>{try{const main=JSON.parse(localStorage.getItem(MAIN_SAVE_KEY)??'null');if(!main?.inventory)throw Error('Основное сохранение не найдено.');const result=shipHabar(state,main);localStorage.setItem(MAIN_SAVE_KEY,JSON.stringify(result.main));state=logAction(result.state,`Передали на станцию хабар: ${result.count} шт.`);save();render();}catch(e){popup={kind:'result',text:e.message};renderFindings();}},actions);
    }
  }
  if(state.ended){button('Итоги похода',()=>open('ended'),actions);button(state.failed?'Новый пробный поход':'Новый поход',()=>showPreparation(),actions);}
  if(event?.type==='remains'){renderRemains({state,panel,save,render});
  }else if(event?.type==='trap'){renderTrap({state,panel,save,render});
  }else if(event?.type==='guard'){
    renderGuard({state,panel,save,render,retreat:()=>{const target=state.previousCell;if(!target)return;const next=move({...state,pending:[]},target);state=logAction(next,'Отступили от Стража на предыдущую клетку.');popup=null;planned=[];}});
  }else if(event?.type==='building'){
    const b=state.buildings[event.cell],info=buildingInfo(b.id);text('Нашли: '+info.name);buildingImage(info);text('Доступно поисков: '+b.remaining+(state.rpgRules?' · по 60 минут.':' · по 40 минут.'));
    button('Войти в здание',()=>{state=resolveFinding(state,'leave');popup={kind:'building'};save();render();});
    button('Оставить и вернуться позже',()=>{state=logAction(resolveFinding(state,'leave'),'Оставили здание для осмотра позже.');save();render();});
  }else if(event){
    const title=document.createElement('h2');title.textContent=event.type==='shop'?'Мы нашли разрушенный магазин':'Останки сталкера';panel.append(title);
    const illustration=element('svg',{viewBox:'0 0 400 130',class:'finding-art','aria-label':event.type==='shop'?'Схема разрушенного магазина':'Схема останков сталкера',role:'img'});
    illustration.innerHTML=event.type==='shop'?'<path d="M45 115V48L170 22L200 43L228 16L350 50V115M40 48H170L190 67L210 48H357M70 115V70H130V115M150 78H195V110H150M245 70H320V108H245M25 118H370M100 30L125 18L143 29M208 115L225 90L238 113"/>':'<path d="M25 110L80 92L135 112L185 98L235 113L290 93L370 111M105 83L143 66L191 75L220 91L265 88M155 68L144 45L177 38L196 63M220 90L247 109M117 80L87 100M201 76L213 59L240 62"/>';
    panel.append(illustration);text(event.type==='shop'?'Магазин останется отмечен на карте. Можно вернуться к нему позже.':'Свежие останки растерзанного сталкера. Обыскать или не трогать?');
    const choose=choice=>{state=resolveFinding(state,choice);let message=event.type==='shop'?'Нашли разрушенный магазин. Оставили, чтобы вернуться позже.':'Не стали трогать останки сталкера.';
      if(choice==='search'){const result=state.lastSearch;message=`Обыскали останки: поиск ${result.roll} + ${result.bonus} против ${result.dc}. ${result.reward?'Найдено: '+result.reward.name+'.':'Ничего не нашли.'}`;popup={kind:'result',text:message};}
      state=logAction(state,message);save();render();};
    if(event.type==='remains')button('Обыскать · поиск 10',()=>choose('search'));
    button(event.type==='shop'?'Оставить и вернуться позже':'Не трогать',()=>choose('leave'));
  }else if(popup){
    if(popup.kind==='stalkers')renderStalkers({state,panel,selectedHero,onSelect:i=>{selectedHero=i;renderFindings();},onAction:action=>{state=stalkerAction(state,(state.heroes[selectedHero]??state.heroes[0]).id,action);save();render();}});
    else if(popup.kind==='inventory'){
      const h=state.heroes[selectedHero]??state.heroes[0];text('Инвентарь похода');renderHikeInventory(panel,state);
      for(let i=0;i<state.heroes.length;i++)button(state.heroes[i].name,()=>{selectedHero=i;renderFindings();});
      text(`${h.name} · уровень ${h.level} · ${h.hp}/${effectiveMaxHp(h)} HP · Облучение ${h.radiation??0}${h.unconscious?' · без сознания':''}`);
      text([h.weapon?itemName({item:h.weapon,...h.weaponDetails}):null,h.rangedWeapon?itemName({item:h.rangedWeapon,...h.rangedWeaponDetails}):null,h.body?itemName({item:h.body,...h.bodyDetails}):null].filter(Boolean).join(' · '));
      text(`Бинты: ${h.bandages??0}, аптечки: ${h.medicKits??0}, врачебные наборы: ${h.doctorKits??0}. Гранаты: ${h.grenades??0}, Молотовы: ${h.molotovs??0}.`);
      text('Найдено: '+(state.rewards?.map(r=>r.name).join(', ')||'пока ничего'));
      text('Применение припасов и смена снаряжения — Скоро.');
     }else if(popup.kind==='building'){
      const b=state.buildings?.[key(state.q,state.r)],info=buildingInfo(b.id);text(info.name);buildingImage(info);
      text('Осталось поисков: '+b.remaining+' из '+b.total);
      if(searching){text('Идёт поиск…');const progress=document.createElement('div');progress.className='building-search-progress';progress.innerHTML='<span></span>';panel.append(progress);}
      else {if(state.failed)text('Группа погибла без фильтров.');
       for(const check of b.lastSearch??[])text(`${check.name}: ${check.roll} + ${check.bonus} = ${check.total} · находок ${check.count}`);
       text(`Сумка: ${slotCount(actualCargo(state))} / ${state.capacity??'—'} ${state.rpgRules?'кг':'ячеек'}`);
       if(b.ground?.some(r=>r.qty>0)){button('Взять всё',()=>{takeAllBuildingLoot(state);save();render();});for(const [index,row]of b.ground.entries())if(row.qty>0){const name=row.item==='$ammo'?'Патроны':itemName(row);button(`Взять ${name} ×${row.qty}`,()=>{takeBuildingLoot(state,index);save();render();});}text('Оставленное хранится здесь до конца похода.');}else if(popup.searched)text('Ничего не осталось для подбора.');
       if(b.occupant){text('В здании Слизень-Студень. Дальнейший поиск невозможен до победы. Можно забрать оставленные вещи и уйти.');button('Вступить в бой со Слизнем',()=>{state.pending=[{type:'guard',cell:key(state.q,state.r),buildingCell:key(state.q,state.r),enemies:structuredClone(b.occupant.enemies)}];startGuardBattle(state);save();render();});}
       else if(b.remaining>0&&!isNight(state)&&!state.ended)button(popup.searched?`Продолжать поиск · ${state.rpgRules?60:40} минут`:`Искать · ${state.rpgRules?60:40} минут`,async()=>{
        const next=searchBuilding(state);if(next===state)return;state=next;searching=true;save();render();await new Promise(r=>setTimeout(r,4000));searching=false;popup={kind:'building',searched:true};render();
      });else text(isNight(state)?'Ночью поиск недоступен.':'Все доступные места осмотрены.');}
    }
    else if(popup.kind==='shelter')shelterPanel({state,panel,save,render});
    else if(popup.kind==='graves')gravePanel(state,panel,save,render);
    else if(popup.kind==='ended')returnPanel(state,panel);
    else text(popup.text);
    if(!state.rest)button(popup.kind==='building'?'Покинуть здание':'Закрыть',()=>{popup=null;renderFindings();});
  }
  renderJournal();
  queueRest(state,save,render);
  function buildingImage(info){const img=document.createElement('img');img.src='hike-building-icons/'+info.id+'.svg';img.alt=info.name;img.width=112;img.height=112;panel.append(img);}
}
function renderJournal(){
  const journal=$('journal'),atBottom=journal.scrollHeight-journal.scrollTop-journal.clientHeight<30;journal.replaceChildren();
  for(const entry of state.journal??[]){const line=document.createElement('p');line.textContent=`День ${entry.day} · ${entry.time} — ${entry.text}`;journal.append(line);}
  if(!state.journal?.length){const line=document.createElement('p');line.textContent='Здесь появятся записи о движении и находках.';journal.append(line);}
  if(atBottom)journal.scrollTop=journal.scrollHeight;
}
for(const cell of cells){const p=center(cell);const points=Array.from({length:6},(_,i)=>{const a=(60*i-30)*Math.PI/180;return `${p.x+415*Math.cos(a)},${p.y+415*Math.sin(a)}`;}).join(' ');const node=element('polygon',{points,tabindex:'-1','data-q':cell.q,'data-r':cell.r});nodes.set(key(cell.q,cell.r),node);$('hexes').append(node);}
const metroLabels=new Map();
for(const station of METRO){const id=key(station.q,station.r),previous=metroLabels.get(id);if(previous){previous.names.add(station.name);previous.grey=previous.grey&&station.grey;if(station.faction)previous.factions.add(station.faction);}else metroLabels.set(id,{...station,names:new Set([station.name]),factions:new Set(station.faction?[station.faction]:[])});}
for(const station of metroLabels.values()){
  const p=center(station),group=element('g',{transform:`translate(${p.x},${p.y})`,'pointer-events':'none','aria-hidden':'true'});
  const icon=element('path',{d:'M-220 80H-80V25H-110L-72 -90L0 60L72 -90L110 25H80V80H220V25H188L108 -210L0 -15L-108 -210L-188 25H-220Z',fill:!station.grey?'#58df82':station.factions.has('hansa')?FACTIONS.hansa.marker:'#a2aaa4',stroke:'#132a1e','stroke-width':14,'stroke-linejoin':'round'});
  const label=element('text',{x:0,y:230,'text-anchor':'middle','font-size':86,fill:'#e5efd6',stroke:'#17241e','stroke-width':18,'paint-order':'stroke'});label.textContent=[...station.names].join(' / ');
  group.setAttribute('data-metro-cell',key(station.q,station.r));group.append(icon,label);$('hexes').append(group);
  if(station.factions.size){const factionLabel=element('text',{x:0,y:325,'text-anchor':'middle','font-size':75,fill:'#d2c4a9',stroke:'#17241e','stroke-width':16,'paint-order':'stroke'});factionLabel.textContent=[...station.factions].map(id=>FACTIONS[id].name).join(' / ');group.append(factionLabel);}
}
function render(){
 if(rpgTrial)for(const h of state.heroes)h.hikeChemicalProtection=2;
 for(const g of document.querySelectorAll('[data-metro-cell]'))g.style.display=rpgTrial&&!state.seen?.includes(g.getAttribute('data-metro-cell'))&&!state.explored?.includes(g.getAttribute('data-metro-cell'))?'none':'';
  const t=travelClock(state);$('clock').innerHTML=`<b>${t.time}</b>День ${t.day} · ${t.period} · ход ${state.steps}`;document.body.dataset.period=t.period;
  $('party').replaceChildren();
  for(const hero of state.heroes){
    const card=document.createElement('div'),title=document.createElement('div'),bar=document.createElement('div'),fill=document.createElement('div'),details=document.createElement('div');
    const heroIndex=state.heroes.indexOf(hero),canSelect=!walking&&!searching&&!state.pending.length&&!state.rest&&!state.ended;
    card.classList.toggle('selected-stalker',popup?.kind==='stalkers'&&selectedHero===heroIndex);card.setAttribute('role','button');card.tabIndex=canSelect?0:-1;card.setAttribute('aria-label','Статы и снаряжение: '+hero.name);card.setAttribute('aria-disabled',String(!canSelect));
    const pick=()=>{if(!canSelect)return;selectedHero=heroIndex;popup={kind:'stalkers'};render();};card.onclick=pick;card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick();}};
    const protection=heroConfig({heroes:state.heroes},hero,'surface').hero.radiationProtection??0;
    title.textContent=`${hero.name} · ур. ${hero.level} · РАД ${protection} · Облучение ${hero.radiation??0}`;
    bar.className='hike-health';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label',`${hero.name}: здоровье, максимум с учётом облучения ${effectiveMaxHp(hero)}`);bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(effectiveMaxHp(hero)));bar.setAttribute('aria-valuenow',String(Math.max(0,hero.hp)));bar.title=`Здоровье ${Math.round(hero.hp)} / ${Math.round(effectiveMaxHp(hero))}, облучение ${hero.radiation??0}`;
    fill.style.width=`${Math.max(0,Math.min(100,hero.hp/(hero.maxHp||1)*100))}%`;bar.append(fill);
    const blocked=document.createElement('span');blocked.className='hike-radiation-loss';blocked.style.width=`${Math.max(0,(1-effectiveMaxHp(hero)/(hero.maxHp||1))*100)}%`;bar.append(blocked);
    details.textContent=[hero.weapon?itemName({item:hero.weapon,...hero.weaponDetails}):null,hero.rangedWeapon?itemName({item:hero.rangedWeapon,...hero.rangedWeaponDetails}):null].filter(Boolean).join(' / ');
    if(hero.unconscious)details.textContent+=' · Без сознания';card.append(title,bar,details);$('party').append(card);
  }
  const reserve=returnFilterReserve();
  const minute=(420+state.elapsedMinutes)%1440,evening=minute>=1080&&minute<1200;
  $('map').classList.toggle('evening',evening);$('evening-warning').hidden=!evening;
  $('weather').textContent=isSafeCell(state)?`${WEATHER[state.weatherIndex].name} · защищённая клетка · РАД 0`:`${WEATHER[state.weatherIndex].name} · ${weatherRadiationText(state.weatherIndex)} · база ${state.cellRadiation?.[key(state.q,state.r)]??state.baseRadiation??3} РАД`;
  $('supplies').textContent=`Фильтры: ${state.filters} · патроны: ${state.ammo??0} · скорость: ${state.speed} мин${state.reserveFilters?` · резерв: ${reserve??'путь не найден'} · доступно: ${reserve===null?'—':Math.max(0,state.filters-reserve)}`:''}${reserve!==null&&reserve>0&&state.filters<=reserve?' · Пора возвращаться!':''}`;
  const radiation=cellRadiation(state);
  const lowFilters=reserve!==null&&state.filters<10+reserve;
  const irradiated=state.heroes.filter(h=>!h.dead&&h.hp>0&&!h.unconscious).filter(h=>{const config=heroConfig({heroes:state.heroes},h,'surface').hero;return Math.max(0,(config.halveRadiation?Math.ceil(radiation/(2*config.halveRadiation)):radiation)-(config.radiationProtection??0))>0;});
  $('map').classList.toggle('low-filters',lowFilters);$('map').classList.toggle('radiation-warning',irradiated.length>0);
  $('return-warning').hidden=!lowFilters;
  $('radiation-warning').hidden=!irradiated.length;$('radiation-warning').textContent=irradiated.length?`Радиация превышает защиту: ${irradiated.map(h=>h.name).join(', ')}`:'';
  $('position').textContent=`${state.q===0&&state.r===0?'Автозаводская':`Клетка ${state.q}, ${state.r}`} · сложность ${state.cellLevels?.[key(state.q,state.r)]??1} · РАД ${radiation}`;
  const explored=new Set(state.explored),seen=new Set(state.seen);$('terrain-labels').replaceChildren();
  for(const c of cells){
    const id=key(c.q,c.r),node=nodes.get(id),near=distance(state,c)===1,terrain=terrainAt(c),visible=seen.has(id)||explored.has(id);
    node.setAttribute('class',`hex${explored.has(id)?' open':seen.has(id)?' mist':''}${near&&!terrain.blocked?' reachable':''}${distance(state,c)===0?' current':''}${visible&&terrain.water?' water':''}${visible&&terrain.coast?' coast':''}${visible&&terrain.bridge?' bridge':''}`);
    node.setAttribute('tabindex','0');node.setAttribute('role','button');
    node.setAttribute('aria-label',`${METRO.find(s=>s.q===c.q&&s.r===c.r)?.name??`Клетка ${c.q}, ${c.r}`} · ${explored.has(id)?'разведана':seen.has(id)?'видна в дымке':'неизвестна'}${visible&&terrain.label?' · '+terrain.label:''}`);
    if(visible&&terrain.label){const p=center(c),label=element('text',{x:p.x,y:p.y+130,'text-anchor':'middle','font-size':90,fill:terrain.bridge?'#f5dca0':'#b6d1d9',stroke:'#17241e','stroke-width':18,'paint-order':'stroke'});label.textContent=terrain.bridge?'Мост':terrain.water?'Вода':'Берег';$('terrain-labels').append(label);}
    if(visible&&(state.cellRadiation?.[id]??3)>3){node.classList.add('hot-zone');const p=center(c),label=element('text',{x:p.x,y:p.y-280,'text-anchor':'middle','font-size':85,fill:'#e3ec91',stroke:'#17241e','stroke-width':20,'paint-order':'stroke'});label.textContent=`РАД ${cellRadiation({...state,q:c.q,r:c.r})}`;$('terrain-labels').append(label);}
  }
  for(const [id,b] of Object.entries(state.buildings??{})){const [q,r]=id.split(',').map(Number),p=center({q,r}),info=buildingInfo(b.id);if(!info)continue;const offset=buildingOffset({q,r},b.id);p.x+=offset.x;p.y+=offset.y;
    const img=element('image',{href:'hike-building-icons/'+info.id+'.svg',x:p.x-180,y:p.y-220,width:360,height:360,'pointer-events':'none',class:'map-building-art'});$('terrain-labels').append(img);
    if(b.remaining>0){
    const label=element('text',{x:p.x,y:p.y+175,'text-anchor':'middle','font-size':88,'font-weight':650,fill:'#fff1b8',stroke:'#102019','stroke-width':32,'paint-order':'stroke',class:'map-building-name'});label.textContent=info.name;$('terrain-labels').append(label);
    }
  }
  for(const [id,shelter] of Object.entries(state.shelters??{})){const [q,r]=id.split(',').map(Number),p=center({q,r});if(!seen.has(id)&&!explored.has(id))continue;const img=element('image',{href:shelter.unique?'hike-building-icons/bunker42.svg':'hike-building-icons/shelter-camp.svg',x:p.x-130,y:p.y-130,width:260,height:230,'pointer-events':'none'});$('terrain-labels').append(img);const label=element('text',{x:p.x,y:p.y+170,'text-anchor':'middle','font-size':80,fill:'#e0dda9',stroke:'#17241e','stroke-width':15,'paint-order':'stroke'});label.textContent=shelter.name??'Укрытие';$('terrain-labels').append(label);}
  for(const grave of state.graves??[]){const [q,r]=grave.cell.split(',').map(Number),p=center({q,r}),label=element('text',{x:p.x,y:p.y+260,'text-anchor':'middle','font-size':82,fill:'#f0caa7',stroke:'#18241c','stroke-width':20,'paint-order':'stroke'});label.textContent='† Тела и вещи';$('terrain-labels').append(label);}
  $('marker').setAttribute('transform',markerTransform(center(state)));renderFindings();
}
// Web Mercator raster tiles, locally scaled to real ground metres at the station.
const zoom=15,n=2**zoom,lat=ORIGIN.lat*Math.PI/180;
const originX=(ORIGIN.lon+180)/360*n*256,originY=(1-Math.asinh(Math.tan(lat))/Math.PI)/2*n*256;
const metresPerPixel=Math.cos(lat)*2*Math.PI*6378137/(n*256)*MAP_UNITS_PER_METRE;
function draw(){ $('world').setAttribute('transform',`translate(${width/2-offset.x*scale},${height/2-offset.y*scale}) scale(${scale})`);const left=(offset.x-width/2/scale)/metresPerPixel+originX,right=(offset.x+width/2/scale)/metresPerPixel+originX,top=(offset.y-height/2/scale)/metresPerPixel+originY,bottom=(offset.y+height/2/scale)/metresPerPixel+originY;const visible=new Set();for(let x=Math.floor(left/256);x<=Math.floor(right/256);x++)for(let y=Math.floor(top/256);y<=Math.floor(bottom/256);y++){const k=`${x},${y}`;visible.add(k);if(tiles.has(k))continue;const img=element('image',{x:(x*256-originX)*metresPerPixel,y:(y*256-originY)*metresPerPixel,width:256*metresPerPixel+.1,height:256*metresPerPixel+.1,href:`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`});img.addEventListener('error',()=>{$('tile-error').hidden=false;});tiles.set(k,img);$('tiles').append(img);}for(const[k,img]of tiles)if(!visible.has(k)){img.remove();tiles.delete(k);}}
function recenter(){offset=center(state);draw();}
function save(){if(rpgTrial){state.rpgRules=true;halveSearches(state);}recordHikeDeaths(state);localStorage.setItem(storage,JSON.stringify(state));if(state.ended){for(const b of Object.values(state.buildings??{})){delete b.ground;delete b.lastSearch;}if(!state.settled){try{if(state.linked){const trip=state.failed||state.barricaded?structuredClone(state):unloadHikeAmmo(state),main=hikeSettlement(JSON.parse(localStorage.getItem(MAIN_SAVE_KEY)),trip);localStorage.setItem(MAIN_SAVE_KEY,JSON.stringify(main));}state.settled=true;state.settlementError=null;}catch(e){state.settlementError=e.message;}}}try{localStorage.setItem(storage,JSON.stringify(state));}catch{}}
const markerTransform=p=>`translate(${p.x+245},${p.y+90}) scale(.6)`;
function showRoute(){
  $('route').replaceChildren();
  let previous=center(state);
  for(const c of planned){const p=center(c),dx=p.x-previous.x,dy=p.y-previous.y,length=Math.hypot(dx,dy);
    for(let i=1;i<=8;i++){const t=i/8,bend=Math.sin(t*Math.PI)*45;$('route').append(element('circle',{cx:previous.x+dx*t-dy/length*bend,cy:previous.y+dy*t+dx/length*bend,r:16,fill:'#f3df92',stroke:'#1c3024','stroke-width':7}));}previous=p;
  }
  if(planned.length){const target=center(planned.at(-1)),arrival=clock(routeMinutes(state,planned)/20),text=`${arrival.day>travelClock(state).day?'Д'+arrival.day+' ':''}${arrival.time}`,width=text.length*72+65;
    const frame=element('rect',{x:target.x-width/2,y:target.y-265,width,height:170,rx:24,fill:'#1b2824','fill-opacity':'.96',stroke:'#819071','stroke-width':10});
    const label=element('text',{x:target.x,y:target.y-143,'text-anchor':'middle','font-size':118,'font-weight':'bold',fill:'#fff0ae'});label.textContent=text;$('route').append(frame,label);
  }
}
async function travel(){
  if(walking||state.ended||state.pending.length||popup||!planned.length)return;walking=true;$('reset').disabled=true;
  try{
    while(planned.length){const target=planned[0];if(terrainAt(target).blocked)break;
      const from=center(state),to=center(target),started=performance.now();
      $('hint').textContent=`В пути · осталось клеток: ${planned.length}`;
      await new Promise(resolve=>{function frame(now){const t=Math.min(1,(now-started)/700);$('marker').setAttribute('transform',markerTransform({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t}));if(t<1)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});
      const next=move(state,target);if(next===state)break;state=next.ended?next:checkFindings(next);planned.shift();const finding=state.pending[0],terrain=terrainAt(state);state=logAction(state,state.failed?'Группа погибла без фильтров.':finding?.type==='building'?'Обнаружили здание.':finding?.type==='remains'?'Мы нашли свежие останки растерзанного сталкера.':finding?.type==='trap'?'Заметили подозрительную растяжку среди развалин.':terrain.bridge?'Вышли на полуразрушенный мост.':isNight(state)?'Продолжили путь в темноте. Разведка невозможна.':'Вокруг одни развалины. Ничего не нашли.');save();render();showRoute();if(state.pending.length||state.ended)break;
    }
    $('hint').textContent=state.pending.length?'Найдена находка. Выберите действие, чтобы продолжить.':`Прибыли · ${travelClock(state).time}. Выберите следующую цель.`;
  }finally{walking=false;planned=[];$('reset').disabled=false;showRoute();renderFindings();}
}
function step(node){
  if(walking||state.ended||state.pending.length||popup||!node?.dataset.q)return;
  const target={q:Number(node.dataset.q),r:Number(node.dataset.r)};
  if(terrainAt(target).blocked){planned=[];showRoute();$('hint').textContent='Вода занимает 90% или больше клетки. Прохода без моста нет.';return;}
  if(distance(state,target)===1){planned=[target];void travel();return;}
  if(planned.length&&distance(planned.at(-1),target)===0){void travel();return;}
  planned=findRoute(state,target,c=>terrainAt(c).blocked,c=>stepMinutes(state,c));showRoute();
  if(!planned.length){$('hint').textContent=distance(state,target)===0?'Группа уже здесь.':'Сначала разведайте первую неизвестную клетку. Маршрут через неизвестные клетки недоступен.';return;}
  $('hint').textContent=`Маршрут: ${planned.length} кл. · прибытие ${clock(routeMinutes(state,planned)/20).time}. Нажмите цель ещё раз, чтобы идти.`;
}
$('canvas').addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:{...offset},node:e.target,moved:false};$('canvas').setPointerCapture(e.pointerId);});
$('canvas').addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>6)drag.moved=true;if(drag.moved){offset={x:Math.max(-24000,Math.min(24000,drag.base.x-dx/scale)),y:Math.max(-24000,Math.min(24000,drag.base.y-dy/scale))};draw();}});
$('canvas').addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(!d.moved)step(d.node);});$('canvas').addEventListener('pointercancel',()=>{drag=null;});
$('canvas').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();step(e.target);}});
$('center').onclick=recenter;$('reset').onclick=()=>{if(walking||state.pending.length)return;showPreparation();};
new ResizeObserver(()=>{width=$('map').clientWidth;height=$('map').clientHeight;scale=width/(7*Math.sqrt(3)*415+80);draw();}).observe($('map'));
render();offset=center(state);
if(!state.prepared||state.preparing||(gameMode&&!state.linked))showPreparation();























