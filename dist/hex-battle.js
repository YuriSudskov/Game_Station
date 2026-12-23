import {RPG_THROWING,strengthDamage,resolveThrowingMelee} from './hex-rpg-throwing.js';
import {finishRpgTest} from './rpg-test-rewards.js';
import {RPG_BUCKSHOT} from './hex-rpg-buckshot.js';
import './hex-grenade-scatter.js';
import './hex-death-animation.js';
import './hex-fire-zones.js';
import {RPG_TEST_ROX,RPG_TEST_MOLOTOV} from './hex-rpg-test-loadout.js';
import {resolveAreaDodge} from './hex-battle-engine.js?v=buckshot-1';
import {rollBigExplosion} from './hex-battle-engine.js?v=buckshot-1';
import {JRPG_MAGAZINES} from './jrpg-magazines.js';
import {shouldAutoEndTurn} from './hex-battle-engine.js?v=buckshot-1';
import {actionLights} from './hex-battle-engine.js?v=buckshot-1';
import {ARENAS,configureArena} from './hex-battle-engine.js?v=buckshot-1';
import {grenadeRange} from './hex-battle-engine.js?v=buckshot-1';
import {manualAimOptions} from './kolom-jrpg.js';
import {ITEMS} from './data.js';
import {W,H,key,neighbors,distance,paths,initial,OBSTACLES,LIGHTING,rangePenalty,reserveMovement,AIM_PENALTIES,burstUsesFullTurn,canFireBurst} from './hex-battle-engine.js?v=buckshot-1';
const arena=document.querySelector('#arena'),controls=document.querySelector('#controls'),log=document.querySelector('#log');let units,index,round,mode,busy,blocked;let pouchOpen=false,extrasOpen=false;let autoEndTimer;let lighting='lamps',arenaId='tunnel',grenadeTarget=null,flameTarget=null;let fireState={fireZones:[]},pendingFireId=null,testRunId,testFinished=false;
const weapons={...Object.fromEntries(RPG_THROWING.map(w=>[w.id,w])),...(new URLSearchParams(location.search).get("rpgTest")==="1"?{rox:{...ITEMS.rox,...RPG_TEST_ROX.hex,name:RPG_TEST_ROX.title,hexRange:RPG_TEST_ROX.hex.range,shots:undefined,damageRolls:undefined,flame:true}}:{}),...Object.fromEntries(['sawedOff','pistol','ak74','ak47','remington'].map(id=>[id,ITEMS[id]])),...Object.fromEntries(RPG_BUCKSHOT.map(w=>[w.id,{...w.hex,name:w.title,hexRange:w.hex.range,capacity:w.loading.capacity,fullReload:w.loading.fullTurn,shots:undefined,damageRolls:undefined,accuracyBonus:w.hex.accuracy,bodyOnly:true}]))};
function hexMagazine(hero,id=hero.weapon??'sawedOff'){
 hero.hexMagazines??={};const capacity=weapons[id]?.capacity??JRPG_MAGAZINES[id]??1;
 return hero.hexMagazines[id]??=( {capacity,rounds:capacity,reserve:weapons[id]?.reserve??0} );
}
function throwingUsesMove(hero){const w=weapons[hero?.weapon??'sawedOff'];return w.disposable&&(hero?.fireMode==='throwing-melee'||w.movementThrow);}
function shotLabel(hero){const w=weapons[hero?.weapon??'sawedOff'];if(hero?.fireMode==='throwing-melee'&&w.breakChance)return 'Удар вплотную';if(w.projectile)return w.projectile==='arrow'?'Выстрел из лука':'Бросить';if(w.cone)return 'Конус картечи';if(w.flame)return 'Огонь по линии';return hero?.fireMode==='burst'?(w.shots?'Выстрел очередью':'Выстрел дуплетом'):'Одиночный выстрел';}
const visibleFireState=()=>({...fireState,fireZones:(fireState.fireZones??[]).filter(fire=>fire.id!==pendingFireId)});
const molotovArea=(h,target)=>globalThis.StationHexRules.blastCells('molotov',h,target);
const inMolotovArea=(h,target,unit)=>molotovArea(h,target).some(cell=>cell.q===unit.q&&cell.r===unit.r);
function aim(h,target){const w=weapons[h.weapon??'sawedOff'],cells=distance(h,target),r=rangePenalty(cells,w.hexRange,lighting);return {...r,cells,weapon:w,chance:Math.max(0,Math.min(100,80+(w.accuracyBonus??0)+(h.aimBonus??0)-r.penalty-(AIM_PENALTIES[h.aimTarget??'body']??0)))};}

const cellWidth=()=>840/(W+.5)*(arenaId==='wide'?.92:1);
const project=(x,y)=>[x,(H===8?220:300)+(y-40)*.50];
const logical=(q,r)=>[40+(q+r/2)*cellWidth(),40+r*cellWidth()*.8660254];
const center=(q,r)=>project(...logical(q,r));const active=()=>units.filter(u=>u.hero&&u.hp>0)[index];
function say(t){const p=document.createElement('p');p.textContent=t;log.append(p);log.scrollTop=log.scrollHeight;}
function reset(){testRunId=crypto.randomUUID();testFinished=false;document.querySelector('#rpg-test-result')?.remove();pendingFireId=null;fireState={fireZones:[]};flameTarget=null;arena.querySelector('#hex-fx')?.replaceChildren();configureArena(arenaId);units=initial();for(const u of units){u.facing=u.hero?1:-1;u.fireMode='single';}index=0;round=1;mode='move';busy=false;blocked=new Set(OBSTACLES.map(o=>key(o.q,o.r)));log.textContent='';start();}
function start(){grenadeTarget=null;flameTarget=null;const h=active();if(h){prototypeFireOwnerTurn(h);if(ended()){draw();return;}if(h.hp<=0)return start();h.steps=5;h.acted=false;h.movementChoice=null;h.aimBonus=0;}draw();}
function ended(){return !units.some(u=>u.hero&&u.hp>0)||!units.some(u=>!u.hero&&u.hp>0);}
function obstacleArt(o){const [x,y]=center(o.q,o.r);const shape=o.kind==='crate'?'<path d="M-25-10 3-20 27-9 0 2Z" fill="#9d8960"/><path d="M-25-10 0 2v-31l-25-12Z" fill="#66533e" transform="translate(0 29)"/><path d="M0 2 27-9v-29L0-27Z" fill="#807052" transform="translate(0 29)"/><path d="m-23-8 22 32m-22-9 22-20M3 0l21-8m-21 17 21-8"/>':o.kind==='bags'?'<path d="M-28 3q-5-8 4-12l20-4q12 0 8 10L0 4Zm30 0q-4-10 5-13l18-1q10 3 4 11L24 5ZM-16-9q-5-9 4-12l22-1q12 3 5 12l-10 5Z" fill="#9c9275"/><path d="m-21-3 15-3m15 4 13-2m-30-10 14-1"/>':'<path d="M-29 5l8-21 17-3 8 20-12 8Z" fill="#8b8b7b"/><path d="m-1 1 11-27 18 10-3 19-16 7Z" fill="#aaa18d"/><path d="m-20-15 12 23m18-32 4 28m-8-12 19 5"/><path d="m-32 8 7 3 5-4m39 1 8 5 6-7" fill="#605d50"/>';
return '<g class="hex-obstacle" transform="translate('+x+' '+y+')"><title>'+({crate:'Ящики',bags:'Мешки с песком',rubble:'Обломки'}[o.kind])+' · проход закрыт</title><ellipse cy="5" rx="29" ry="10" fill="#141b1966"/><g stroke="#292d25" stroke-width="1.3" stroke-linejoin="round">'+shape+'</g></g>';}
function draw(){
HexDeathAnimator.observe(arena,units.map(u=>{const [x,y]=center(u.q,u.r);return {id:u.id,hp:u.hp,enemy:!u.hero,x,y,node:arena.querySelector('[data-unit="'+u.id+'"] image')};}));
clearTimeout(autoEndTimer);
const oldPouch=controls.querySelector('[data-pouch]'),oldExtras=controls.querySelector('[data-extras]');if(oldPouch)pouchOpen=oldPouch.open;if(oldExtras)extrasOpen=oldExtras.open;
// Crop the viewport, retaining the background and board in one coordinate system.
const lastRowY=center(-Math.floor((H-1)/2),H-1)[1];
const hexHalfHeight=cellWidth()/(2*Math.sqrt(3));
const bottom=Math.ceil(lastRowY+Math.max(hexHalfHeight,27)+4);
// Leave room above the first row for full-height figures and their HP bars.
const top=H===8?Math.floor(center(0,0)[1]-119):0;
arena.setAttribute('viewBox','0 '+top+' 920 '+(bottom-top));
const h=active(),routes=h?paths(h,units,blocked):new Map();let svg='<image href="./paolo-scenes/arena.jpg" width="920" height="560" preserveAspectRatio="xMidYMid slice"/><rect width="920" height="560" fill="#0d1914" opacity=".12" pointer-events="none"/>';for(let r=0;r<H;r++)for(let col=0;col<W;col++){const q=col-Math.floor(r/2);const [x,y]=center(q,r),k=key(q,r),reachable=!busy&&h&&routes.has(k)&&routes.get(k).length<=h.steps;const points=Array.from({length:6},(_,i)=>{const a=(60*i+30)*Math.PI/180;const [lx,ly]=logical(q,r);return project(lx+(cellWidth()/Math.sqrt(3))*Math.cos(a),ly+(cellWidth()/Math.sqrt(3))*Math.sin(a)).join(',');}).join(' ');const target=units.find(u=>!u.hero&&u.hp>0&&u.q===q&&u.r===r),shot=h&&target?aim(h,target):null;svg+='<polygon data-q="'+q+'" data-r="'+r+'" points="'+points+'" class="'+(HexFireZones.at(visibleFireState(),{q,r})?'hex-burning-cell':'')+'" fill="'+(flameTarget&&mode==='attack'&&testArea(h,flameTarget).some(cell=>cell.q===q&&cell.r===r)?'#ef704c99':mode==='grenade'&&grenadeTarget&&inMolotovArea(h,grenadeTarget,{q,r})?'#ef704c99':HexFireZones.at(fireState,{q,r})?'#d32927aa':blocked.has(k)?'#18231bd9':reachable&&mode==='move'?'#7fc58946':'#192e2414')+'">'+(shot?'<title>'+target.name+': '+shot.cells+' клеток · зона штрафа '+shot.zone+' · −'+shot.penalty+' п.п. · попадание '+shot.chance+'%</title>':'')+'</polygon>';}
for(const u of [...units,...OBSTACLES.map(o=>({...o,obstacle:true}))].sort((a,b)=>a.r-b.r)){if(u.obstacle){svg+=obstacleArt(u);continue;}if(u.hp<=0)continue;const [x,y]=center(u.q,u.r);svg+='<g class="unit '+(u.hero&&(mode==='grenade'&&grenadeTarget&&inMolotovArea(h,grenadeTarget,u)||mode==='attack'&&flameTarget&&globalThis.StationHexRules.hexLine(h,flameTarget).some(cell=>cell.q===u.q&&cell.r===u.r))?'grenade-danger':'')+'" data-unit="'+u.id+'"><ellipse cx="'+x+'" cy="'+(y+3)+'" rx="21" ry="6" fill="'+(u===h?'#334229bb':'#111a')+'"/><image href="./expedition-jrpg-art/'+u.art+'.png" x="'+(x-43)+'" y="'+(y-112)+'" width="86" height="112" preserveAspectRatio="xMidYMax meet" transform="'+((u.facing??(u.hero?1:-1))!==(u.art==='vasek'?1:-1)?'translate('+(2*x)+' 0) scale(-1 1)':'')+'"/><rect x="'+(x-26)+'" y="'+(y-115)+'" width="52" height="5" fill="#132018"/><rect x="'+(x-26)+'" y="'+(y-115)+'" width="'+(52*u.hp/u.max)+'" height="5" fill="'+(u.hero?'#a9d784':'#ed8273')+'"/><text x="'+x+'" y="'+(y+21)+'" fill="#edf1da" text-anchor="middle" font-size="10">'+u.hp+' HP'+(u.prone?' · Повален':'')+(u.armWound?' · Ранена рука':'')+(u.poisonDoses?' · Яд '+u.poisonDoses:'')+(u.webbed?' · Опутан':u.movementWeb?' · Движение сковано':'')+(HexFireZones.burning(visibleFireState(),u.id)?' · Горит':'')+'</text></g>';}
let fxLayer=arena.querySelector('#hex-fx');if(!fxLayer){fxLayer=document.createElementNS('http://www.w3.org/2000/svg','g');fxLayer.id='hex-fx';fxLayer.setAttribute('pointer-events','none');arena.append(fxLayer);}let scene=arena.querySelector('#hex-scene');if(!scene){scene=document.createElementNS('http://www.w3.org/2000/svg','g');scene.id='hex-scene';arena.insertBefore(scene,fxLayer);}scene.innerHTML=svg;
const lamps=actionLights(h),indicator=document.querySelector('#action-lights');
indicator.replaceChildren();
const name=document.createElement('span');name.className='action-owner';name.textContent=h?.name??'Бой завершён';indicator.append(name);
const rack=document.createElement('span');rack.className='action-lamp-rack';indicator.append(rack);
for(const lamp of lamps){const el=document.createElement('span');el.className='action-lamp '+lamp.kind+(lamp.available&&!ended()?' lit':'')+(lamp.partial&&!ended()?' partial':'');el.setAttribute('role','img');const label=(lamp.kind==='main'?'Основное действие':'Перемещение')+' · '+(lamp.available&&!ended()?(lamp.partial?'начато · осталось '+h.steps+' кл. · только шаги':'доступно'):'потрачено');el.title=label;el.setAttribute('aria-label',label);rack.append(el);}
const hint=document.createElement('small');hint.textContent='● действие  ● движение'+(h?.steps>0?' · '+h.steps+' кл.':'');indicator.append(hint);
document.querySelector('#status').textContent=ended()?(units.some(u=>u.hero&&u.hp>0)?'Победа!':'Отряд повержен'):busy?'Противники действуют…':'Раунд '+round+' · '+h.name+' · движение '+h.steps+'/5 · действие '+(h.acted?'потрачено':'доступно');controls.innerHTML='<label>Арена <select id="arena-choice" '+(busy?'disabled':'')+'>'+Object.entries(ARENAS).map(([id,a])=>'<option value="'+id+'" '+(arenaId===id?'selected':'')+'>'+a.name+'</option>').join('')+'</select></label><label>Оружие <select id="weapon" '+(busy||ended()?'disabled':'')+'>'+Object.entries(weapons).map(([id,w])=>'<option value="'+id+'" '+((h?.weapon??'sawedOff')===id?'selected':'')+'>'+w.name+' · '+w.hexRange+' кл. · '+hexMagazine(h??{},id).rounds+'/'+(weapons[id]?.capacity??JRPG_MAGAZINES[id]??1)+(w.projectile==='arrow'?' · запас '+hexMagazine(h??{},id).reserve+' стрел':'')+'</option>').join('')+'</select></label><label>Освещение <select id="lighting" '+(busy?'disabled':'')+'>'+Object.entries(LIGHTING).map(([id,l])=>'<option value="'+id+'" '+(lighting===id?'selected':'')+'>'+l.name+' · −'+l.penalty+' п.п./зона</option>').join('')+'</select></label><label>Режим <select id="fire-mode" '+(busy||ended()?'disabled':'')+'><option value="single">'+(weapons[h?.weapon??'sawedOff'].disposable?'Бросок':'Одиночный')+'</option>'+(weapons[h?.weapon??'sawedOff'].breakChance?'<option value="throwing-melee" '+(h?.fireMode==='throwing-melee'?'selected':'')+'>Удар вплотную · перемещение</option>':'')+((weapons[h?.weapon??'sawedOff'].shots||weapons[h?.weapon??'sawedOff'].damageRolls)?'<option value="burst" '+(h?.fireMode==='burst'?'selected':'')+'>'+(weapons[h?.weapon??'sawedOff'].shots?'Очередь':'Дуплет')+' · '+(weapons[h?.weapon??'sawedOff'].shots??weapons[h?.weapon??'sawedOff'].damageRolls)+' выстр. · −'+(weapons[h?.weapon??'sawedOff'].shotPenalty??0)+' п.п.</option>':'')+'</select></label><label>Прицел <select id="aim-target" '+(busy||ended()?'disabled':'')+'>'+(weapons[h?.weapon??'sawedOff'].bodyOnly?[['body','Корпус']]:manualAimOptions(weapons[h?.weapon??'sawedOff'])).map(([id,label])=>'<option value="'+id+'" '+((h?.aimTarget??'body')===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+['move','attack','grenade','heal'].map((m,i)=>'<button data-mode="'+m+'" class="'+(mode===m?'active':'')+'" '+(busy||ended()||m==='attack'&&throwingUsesMove(h)?(busy||ended()||h?.steps!==5||h?.movementChoice?'disabled':''):m!=='move'&&h?.acted?'disabled':'')+'>'+['Перемещение',shotLabel(h),'Молотов ×'+(h?.grenades??0)+' · до '+grenadeRange(h)+' гексов','Лечение'][i]+'</button>').join('')+'<button data-aim '+(busy||ended()||h?.steps!==5||h?.movementChoice||h?.acted?'disabled':'')+'>Прицелиться</button><button data-melee '+(busy||ended()||h?.steps!==5||h?.movementChoice||!h?.meleeWeapon?'disabled':'')+'>Удар ножом</button><button data-end '+(busy||ended()?'disabled':'')+'>Завершить ход</button>';decorateControls(h);scheduleAutoEnd(h);}
function scheduleAutoEnd(hero){
 if(busy||ended()||!shouldAutoEndTurn(hero,hero?.availableAbilities??[]))return;
 const turnRound=round;
 autoEndTimer=setTimeout(()=>{
 if(busy||ended()||active()!==hero||round!==turnRound||!shouldAutoEndTurn(hero,hero.availableAbilities??[]))return;
 say(hero.name+': все действия потрачены — ход завершён.');
 void next();
 },200);
}
function decorateControls(h){const settings=document.querySelector('#test-settings');settings.replaceChildren();for(const id of ['arena-choice','lighting']){const el=controls.querySelector('#'+id);if(el)settings.append(el.parentElement);}
if(mode==='grenade'){const b=document.createElement('button');b.dataset.confirmGrenade='';b.className='cost-main';b.textContent=grenadeTarget?'Бросить Молотов':'Выберите клетку броска';b.disabled=busy||!grenadeTarget||h?.acted||!h?.grenades;controls.append(b);}
for(const b of controls.querySelectorAll('button')){const m=b.dataset.mode;let cost=m==='move'||b.hasAttribute('data-aim')||b.hasAttribute('data-melee')?'movement':['attack','grenade','heal'].includes(m)?'main':null;if(m==='attack'&&(weapons[h?.weapon??'sawedOff'].flame||(h?.fireMode==='burst'&&burstUsesFullTurn(h,weapons[h?.weapon??'sawedOff']))))cost='full';if(m==='heal')cost='full';if(cost)b.classList.add('cost-'+cost);}
const row=()=>{const el=document.createElement('div');el.className='hex-control-row';return el;};
const first=row(),main=row(),movement=row(),end=row();
const pick=selector=>controls.querySelector(selector);
first.append(pick('#weapon').parentElement,pick('#fire-mode').parentElement);
main.append(pick('#aim-target').parentElement,pick('[data-mode="attack"]'));
if(mode==='attack'&&(weapons[h?.weapon??'sawedOff'].flame||weapons[h?.weapon??'sawedOff'].cone)){const confirm=document.createElement('button');confirm.dataset.confirmFlame='';confirm.className='cost-full';confirm.textContent='Подтвердить огонь';confirm.disabled=busy||!flameTarget||h?.acted;main.append(confirm);}
const attack=main.querySelector('[data-mode="attack"]');if(h&&hexMagazine(h).rounds===0)attack.disabled=true;
if(throwingUsesMove(h)){attack.classList.remove('cost-main');attack.classList.add('cost-movement');movement.append(attack);}
const reload=document.createElement('button');reload.dataset.reload='';reload.textContent=weapons[h.weapon]?.movementReload?'Зарядить стрелу':'Перезарядить';reload.className=weapons[h.weapon]?.movementReload?'cost-movement':weapons[h?.weapon??'sawedOff'].fullReload?'cost-full':'cost-main';reload.disabled=busy||ended()||h?.acted||!h||hexMagazine(h).rounds===hexMagazine(h).capacity;if(weapons[h.weapon]?.disposable)reload.hidden=true;if(weapons[h.weapon]?.movementReload)reload.disabled=busy||ended()||magazineUnavailable(h);main.append(reload);
movement.append(pick('[data-mode="move"]'),pick('[data-aim]'),pick('[data-melee]'));
end.append(pick('[data-end]'));
const pouch=document.createElement('details');pouch.dataset.pouch='';pouch.open=pouchOpen;const title=document.createElement('summary');title.textContent='Действия с разгрузки';pouch.append(title);const pouchRow=row();pouchRow.append(pick('[data-mode="grenade"]'),pick('[data-mode="heal"]'));const confirm=pick('[data-confirm-grenade]');if(confirm)pouchRow.append(confirm);pouch.append(pouchRow);
const heal=pouchRow.querySelector('[data-mode="heal"]');heal.disabled=busy||ended()||h?.acted||h?.steps!==5||Boolean(h?.movementChoice)||!h?.meds||h?.hp>=h?.max;
const extras=document.createElement('details');extras.dataset.extras='';extras.open=extrasOpen;const exTitle=document.createElement('summary');exTitle.textContent='Дополнительные действия';extras.append(exTitle);const extraRow=row();
for(const ability of h?.availableAbilities??[]){const b=document.createElement('button');b.textContent=ability.name??ability.id??'Способность';b.dataset.ability=ability.id;b.disabled=busy||ended()||!ability.available||typeof ability.activate!=='function';b.className='cost-'+(ability.cost??'free');extraRow.append(b);}
if(!extraRow.childNodes.length){const empty=document.createElement('small');empty.textContent='Нет дополнительных действий';extraRow.append(empty);}extras.append(extraRow);
controls.replaceChildren(first,main,pouch,movement,extras,end);renderRpgTestResult();
}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function throwGrenade(h){
 if(h.acted||h.grenades<=0||!grenadeTarget||distance(h,grenadeTarget)>grenadeRange(h)||blocked.has(key(grenadeTarget.q,grenadeTarget.r)))return;
 const scatter=HexGrenadeScatter.resolve({source:h,target:grenadeTarget,skill:h.throwing??0,width:W,height:H,lightingPenalty:LIGHTING[lighting].penalty,blocked});
 say('Метательное: '+scatter.roll+' + '+scatter.bonus+' = '+scatter.total+' против '+scatter.difficulty+' · '+(scatter.exact?'точно':scatter.path.length?'отскок '+scatter.path.length+' кл.':'отскок заблокирован'));
 const bigExplosion=rollBigExplosion();const target=scatter.landing,victims=units.filter(u=>u.hp>0&&inMolotovArea(h,target,u));
 pendingFireId=HexFireZones.add(fireState,{ownerId:h.id,kind:'molotov',cells:molotovArea(h,target),spec:{min:RPG_TEST_MOLOTOV.hex.min,max:RPG_TEST_MOLOTOV.hex.max,dc:RPG_TEST_MOLOTOV.hex.dodgeDc??13,bigExplosion},initialVictims:victims.map(u=>u.id)}).id;
 h.acted=true;h.grenades--;busy=true;
 const [sx,sy]=center(h.q,h.r),[tx,ty]=center(scatter.aim.q,scatter.aim.r);
 if(tx!==sx)h.facing=Math.sign(tx-sx);
 draw();
 try{
 const fx=arena.querySelector('#hex-fx'),cx=(sx+tx)/2,cy=Math.min(sy-55,ty)-Math.min(150,65+Math.abs(tx-sx)*.15);
 fx.innerHTML='<path d="M '+sx+' '+(sy-55)+' Q '+cx+' '+cy+' '+tx+' '+ty+'" fill="none" stroke="#efe9c7" stroke-width="1.5" stroke-dasharray="5 5" opacity=".8"/><circle r="5" fill="#d5cb89" stroke="#273c2c" stroke-width="2"><animateMotion begin="indefinite" dur=".65s" fill="freeze" path="M '+sx+' '+(sy-55)+' Q '+cx+' '+cy+' '+tx+' '+ty+'"/></circle>';
 fx.querySelector('animateMotion')?.beginElement?.();
 await pause(650);
 if(scatter.path.length){const [bx,by]=center(target.q,target.r),path='M '+tx+' '+ty+' Q '+((tx+bx)/2)+' '+(Math.min(ty,by)-25)+' '+bx+' '+by;fx.innerHTML='<path d="'+path+'" fill="none" stroke="#ffd36b" stroke-width="2"/><circle r="5" fill="#ffd36b"><animateMotion dur=".4s" fill="freeze" path="'+path+'"/></circle>';fx.querySelector('animateMotion')?.beginElement?.();await pause(400);}
 pendingFireId=null;draw();
 fx.innerHTML='<rect x="0" y="0" width="920" height="560" fill="white" class="grenade-flash"/>';
 for(const u of victims){
 const result=resolveAreaDodge({agility:u.agility??0,dc:RPG_TEST_MOLOTOV.hex.dodgeDc??13,damage:RPG_TEST_MOLOTOV.hex.min+Math.floor(Math.random()*(RPG_TEST_MOLOTOV.hex.max-RPG_TEST_MOLOTOV.hex.min+1)),bigExplosion});const damage=result.damage>(u.thermalArmor??0)?result.damage-(u.thermalArmor??0):1+Math.floor(Math.random()*9),d=Math.min(u.hp,damage);u.hp=Math.max(0,u.hp-damage);
 say('Взрыв: '+u.name+' · Ловкость '+result.roll+' + '+(u.agility??0)+' · '+(result.dodged?'Увернулся · ':'')+'−'+d+' HP.');
 const figure=arena.querySelector('[data-unit="'+u.id+'"] image');
 figure?.animate([{filter:'brightness(0) invert(1)'},{filter:'brightness(0) invert(1)',offset:.3},{filter:'brightness(1)'}],{duration:550});
 const [x,y]=center(u.q,u.r),label=document.createElementNS('http://www.w3.org/2000/svg','text');
 label.setAttribute('x',x+27);label.setAttribute('y',y-65);label.setAttribute('class','grenade-damage combat-float'+(bigExplosion?' major':result.dodged?'':' area-full'));label.textContent=(bigExplosion?'Большой взрыв! · ':'')+(result.dodged?'Увернулся · ':'')+'−'+d;fx.append(label);
 }
 // Retain every victim, including defeated figures, until the feedback has finished.
 await pause(1500);
 }finally{pendingFireId=null;arena.querySelector('#hex-fx')?.replaceChildren();grenadeTarget=null;busy=false;draw();}
}
function combatFeedback(unit,{amount=0,kind='hit',label='' }={}){
 const green=['heal','regeneration','restore'].includes(kind),major=['critical','grenadeFeet','explosion'].includes(kind);
 const words={piercing:'Пробитие',jam:'Осечка',poison:'Отравлен',web:'Опутан',movementWeb:'Движение сковано',miss:'Промах',critical:'Критический урон',grenadeFeet:'Граната под ноги!',explosion:'Большой взрыв!',heal:'Лечение',regeneration:'Регенерация',restore:'Восстановление'};
 const [x,y]=center(unit.q,unit.r),fx=arena.querySelector('#hex-fx'),text=document.createElementNS('http://www.w3.org/2000/svg','text');
 text.setAttribute('x',x);text.setAttribute('y',y-80);text.setAttribute('text-anchor','middle');text.setAttribute('class','combat-float '+(green?'recovery':kind==='piercing'?'piercing':kind==='poison'?'poison':major?'major':'ordinary'));
 text.textContent=(label||words[kind]||'')+(['miss','jam','poison','web','movementWeb'].includes(kind)?'':((label||words[kind])?' · ':'')+(green?'+':'−')+amount);fx.append(text);setTimeout(()=>text.remove(),1500);
 if(!['miss','jam','web','movementWeb'].includes(kind)){const image=arena.querySelector('[data-unit="'+unit.id+'"] image');image?.animate([{filter:(green||kind==='poison')?'brightness(1.7) sepia(1) saturate(5) hue-rotate(70deg)':'brightness(0) invert(1)'},{filter:'brightness(1)'},{filter:green?'brightness(1.7) sepia(1) saturate(5) hue-rotate(70deg)':'brightness(0) invert(1)'},{filter:'brightness(1)'}],{duration:500});}
}
function aimedHitLabel(target,aimTarget){
 const caption={head:'В голову',arm:'В руку',leg:'В ногу'}[aimTarget];if(!caption)return;
 const fx=arena.querySelector('#hex-fx');
 // A burst refreshes one caption instead of piling identical labels over the target.
 for(const old of fx.querySelectorAll('[data-aim-label]'))if(old.dataset.aimLabel===target.id)old.remove();
 const [x,y]=center(target.q,target.r),label=document.createElementNS('http://www.w3.org/2000/svg','text');
 label.dataset.aimLabel=target.id;label.setAttribute('x',x);label.setAttribute('y',y-115);label.setAttribute('text-anchor','middle');label.setAttribute('class','combat-float aimed-hit-label');label.textContent=caption;fx.append(label);setTimeout(()=>label.remove(),1500);
}
function fxLine(h,target,damage,hit,piercing=false){const [x,y]=center(h.q,h.r),[tx,ty]=center(target.q,target.r),dir=h.facing??1,fx=arena.querySelector('#hex-fx');const beam=document.createElementNS('http://www.w3.org/2000/svg','g');beam.innerHTML='<line x1="'+(x+dir*27)+'" y1="'+(y-55)+'" x2="'+tx+'" y2="'+(ty-35)+'" stroke="#fff0c9" stroke-width="1" vector-effect="non-scaling-stroke"/>';fx.append(beam);setTimeout(()=>beam.remove(),100);combatFeedback(target,{amount:damage,kind:hit?(piercing?'piercing':'hit'):'miss'});if(hit)aimedHitLabel(target,h.aimTarget);}

async function attackWithThrowingMelee(h,target,weapon,magazine){
 if(distance(h,target)!==1){say('Для удара вплотную выберите соседнего противника.');return;}
 if(!reserveMovement(h,'melee')){say('Для удара нужно целое перемещение.');return;}
 const result=resolveThrowingMelee(weapon,h,target,magazine);
 target.hp=Math.max(0,target.hp-result.damage);
 say(h.name+' → '+target.name+': '+weapon.name+' · удар вплотную · '+(result.hit?result.damage+' урона':'промах')+(result.broken?' · оружие сломалось.':'.'));
 busy=true;
 try{combatFeedback(target,{amount:result.damage,kind:result.hit?'hit':'miss'});await pause(1500);}
 finally{busy=false;draw();}
}

async function shoot(h,target){const weapon=weapons[h.weapon??'sawedOff'];const magazine=hexMagazine(h);if(magazine.rounds<=0){say(weapon.disposable?'Метательное оружие закончилось.':'Магазин пуст — перезарядите оружие.');return;}if(h.fireMode==='throwing-melee'&&weapon.breakChance)return attackWithThrowingMelee(h,target,weapon,magazine);if(weapon.disposable&&distance(h,target)>weapon.hexRange){say('Цель вне дальности броска.');return;}if(weapon.movementThrow&&!reserveMovement(h,'throw')){say('Для броска нужно целое перемещение.');return;}if(h.fireMode==='burst'&&!canFireBurst(h,weapon)){say('Очередь требует всего хода: перемещение уже использовано. Выберите одиночный выстрел.');return;}const shot=aim(h,target),w=shot.weapon,burst=h.fireMode==='burst',count=Math.min(magazine.rounds,burst?(w.shots??w.damageRolls??1):1),penalty=burst?w.shotPenalty??0:0,chance=Math.max(0,shot.chance-penalty);if(!weapon.movementThrow)h.acted=true;if(burst&&burstUsesFullTurn(h,w)){h.steps=0;h.movementChoice='burst';}const dx=center(target.q,target.r)[0]-center(h.q,h.r)[0];if(dx)h.facing=Math.sign(dx);busy=true;draw();const results=[];try{for(let i=0;i<count&&target.hp>0;i++){magazine.rounds--;const hit=Math.random()*100<chance,raw=w.min+Math.floor(Math.random()*(w.max-w.min+1))+strengthDamage(w,h),armor=w.piercing?0:(w.damageType==='thermal'?target.thermalArmor??0:target.armor??0)*(w.armorFactor??1),absorbed=raw<=armor,d=hit?(absorbed?1+Math.floor(Math.random()*9):raw-armor)*(h.aimTarget==='head'?2:1):0;if(hit&&['arm','leg'].includes(h.aimTarget)&&Math.random()<.5){if(h.aimTarget==='arm')target.armWound=true;else target.prone=true;}if(w.projectile)await thrownWeaponFx(h,target,w.projectile,d,hit);else fxLine(h,target,d,hit,Boolean(w.piercing||(w.armorFactor??1)<1));target.hp=Math.max(0,target.hp-d);results.push(hit?d:'промах');await pause(1500/count);draw();}}finally{busy=false;draw();}say(h.name+' → '+target.name+': '+w.name+' · '+shot.cells+' клеток · дистанция −'+shot.penalty+' п.п.'+(burst?' · режим −'+penalty+' п.п.':'')+(h.aimBonus?' · прицеливание +15 п.п.':'')+' · прицел '+(h.aimTarget??'body')+' · шанс '+chance+'% · '+results.join(' / ')+'.');}

const changeSettings=e=>{if(busy)return;if(e.target.id==='arena-choice'){arenaId=e.target.value;reset();return;}if(e.target.id==='lighting')lighting=e.target.value;if(e.target.id==='weapon'&&active()){active().weapon=e.target.value;active().fireMode=weapons[e.target.value].shots||weapons[e.target.value].damageRolls?'burst':'single';}if(e.target.id==='aim-target'&&active())active().aimTarget=e.target.value;if(e.target.id==='fire-mode'&&active())active().fireMode=e.target.value;draw();};
controls.onchange=changeSettings;document.querySelector('#test-settings').onchange=changeSettings;
controls.onclick=async e=>{if(busy||ended())return;const h=active();if(e.target.hasAttribute('data-reload')){const mag=hexMagazine(h);if(weapons[h.weapon]?.disposable)return;if(weapons[h.weapon]?.movementReload){if(!magazineUnavailable(h)&&reserveMovement(h,'reload')){mag.rounds=1;mag.reserve--;say(h.name+': стрела заряжена.');draw();}return;}if(!h.acted&&mag.rounds<mag.capacity&&(!weapons[h.weapon??'sawedOff'].fullReload||h.steps===5&&!h.movementChoice)){if(weapons[h.weapon??'sawedOff'].fullReload){h.steps=0;h.movementChoice='reload';}mag.rounds=mag.capacity;h.acted=true;say(h.name+': перезарядка.');draw();}return;}if(e.target.dataset.ability){const ability=h.availableAbilities?.find(a=>a.id===e.target.dataset.ability);if(ability?.available&&typeof ability.activate==='function'){busy=true;try{await ability.activate(h);}finally{busy=false;draw();}}return;}if(e.target.hasAttribute('data-confirm-flame')){if(flameTarget)await fireFlame(h,flameTarget);return;}if(e.target.hasAttribute('data-confirm-grenade')){await throwGrenade(h);return;}if(e.target.hasAttribute('data-end'))return next();if(e.target.hasAttribute('data-aim')){if(!h.acted&&reserveMovement(h,'aim')){mode='attack';say(h.name+': прицеливается, +15 п.п. ко всем выстрелам этого хода. Перемещение потрачено.');}draw();return;}if(e.target.hasAttribute('data-melee')){if(h.steps===5&&!h.movementChoice&&h.meleeWeapon){mode='melee';say('Выберите соседнего противника для удара ножом.');}draw();return;}if(!e.target.dataset.mode)return;mode=e.target.dataset.mode;grenadeTarget=null;flameTarget=null;if(mode==='heal'&&!h.acted){if(h.meds>0&&h.hp<h.max&&h.steps===5&&!h.movementChoice){h.steps=0;h.movementChoice='heal';const gain=Math.min(90,h.max-h.hp);h.hp+=gain;h.meds--;h.acted=true;say(h.name+': лечение +'+gain+' HP.');busy=true;draw();combatFeedback(h,{amount:gain,kind:'heal'});await pause(1500);busy=false;}else say('Лечение недоступно: нет аптечек или здоровье полное.');}draw();};
arena.onclick=async e=>{if(busy||ended()||!e.target.dataset.q)return;const q=+e.target.dataset.q,r=+e.target.dataset.r,h=active(),target=units.find(u=>u.q===q&&u.r===r&&u.hp>0);if(mode==='move'){const path=paths(h,units,blocked).get(key(q,r));if(path&&path.length<=h.steps){if(path.length)h.movementChoice='move';h.steps-=path.length;for(const [a,b]of path){const dx=center(a,b)[0]-center(h.q,h.r)[0];if(dx)h.facing=Math.sign(dx);prototypeFireStep(h,{q:a,r:b});if(h.hp<=0)break;}say(h.name+': перемещение '+path.length+' гексов.');}}else if(mode==='melee'&&target&&!target.hero&&h.meleeWeapon){if(distance(h,target)!==1)say('Для удара ножом противник должен стоять на соседнем гексе.');else if(reserveMovement(h,'melee')){const w=ITEMS[h.meleeWeapon],hit=Math.random()<.8,d=hit?w.min+Math.floor(Math.random()*(w.max-w.min+1))+(h.strength??0)*(w.strengthMultiplier??10):0;const dx=center(target.q,target.r)[0]-center(h.q,h.r)[0];if(dx)h.facing=Math.sign(dx);combatFeedback(target,{amount:d,kind:hit?'hit':'miss'});busy=true;await pause(1500);busy=false;target.hp=Math.max(0,target.hp-d);say(h.name+' → '+target.name+': '+w.name+' · '+(hit?d+' урона':'промах')+'. Перемещение потрачено, основное действие '+(h.acted?'уже использовано':'доступно')+'.');mode='attack';}}else if(!h.acted&&mode==='attack'&&(weapons[h.weapon??'sawedOff'].flame||weapons[h.weapon??'sawedOff'].cone)){flameTarget=distance(h,{q,r})>=1&&distance(h,{q,r})<=weapons[h.weapon].hexRange?{q,r}:null;}else if((!h.acted||throwingUsesMove(h))&&mode==='attack'&&target&&!target.hero){await shoot(h,target);}else if(!h.acted&&mode==='grenade'&&h.grenades>0&&!blocked.has(key(q,r))&&distance(h,{q,r})<=grenadeRange(h)){grenadeTarget={q,r};}draw();};
async function monsterStrike(enemy,hero,damage,hit){
 const [x,y]=center(enemy.q,enemy.r),[tx,ty]=center(hero.q,hero.r);
 const dx=tx-x,dy=ty-y,length=Math.hypot(dx,dy)||1;
 enemy.facing=dx<0?-1:1;
 draw();
 const actor=arena.querySelector('[data-unit="'+enemy.id+'"]');
 const victim=arena.querySelector('[data-unit="'+hero.id+'"]');
 actor?.classList.add('attacking-monster');
 document.querySelector('#status').textContent=enemy.name+' → '+hero.name+' · атака';
 // Move the entire group, preserving the sprite's facing transform.
 actor?.animate([{translate:'0px 0px'},{translate:(dx/length*30)+'px '+(dy/length*30)+'px',offset:.45},{translate:'0px 0px'}],{duration:520,easing:'ease-in-out'});
 await pause(230);
 combatFeedback(hero,{amount:damage,kind:hit?'hit':'miss'});
 if(hit){victim?.animate([{translate:'0px 0px'},{translate:(dx/length*12)+'px '+(dy/length*12)+'px'},{translate:'0px 0px'}],{duration:380,easing:'ease-out'});}
 await pause(1500);
 hero.hp=Math.max(0,hero.hp-damage);
 actor?.classList.remove('attacking-monster');
}
async function next(){const heroes=units.filter(u=>u.hero&&u.hp>0);if(index+1<heroes.length){index++;mode='move';return start();}busy=true;draw();for(const enemy of units.filter(u=>!u.hero&&u.hp>0)){if(ended())break;if(enemy.prone){enemy.prone=false;say(enemy.name+' встаёт: ход потрачен.');draw();await pause(250);continue;}const hs=units.filter(u=>u.hero&&u.hp>0);const routes=paths(enemy,units,blocked);const candidates=hs.flatMap(h=>neighbors(h.q,h.r).filter(([q,r])=>routes.has(key(q,r))).map(([q,r])=>({h,path:routes.get(key(q,r))}))).sort((a,b)=>a.path.length-b.path.length);const best=candidates[0];if(best){for(const [q,r]of best.path.slice(0,5)){const dx=center(q,r)[0]-center(enemy.q,enemy.r)[0];if(dx)enemy.facing=Math.sign(dx);prototypeFireStep(enemy,{q,r});draw();if(enemy.hp<=0)break;await new Promise(r=>setTimeout(r,140));}if(enemy.hp>0&&distance(enemy,best.h)===1){const hit=Math.random()*100<(enemy.armWound?90:100),d=hit?25+Math.floor(Math.random()*26):0;enemy.armWound=false;await monsterStrike(enemy,best.h,d,hit);say(enemy.name+' → '+best.h.name+': '+d+' урона.');}}draw();await new Promise(r=>setTimeout(r,250));}for(const owner of units.filter(u=>u.hero&&u.hp<=0))prototypeFireOwnerTurn(owner);busy=false;round++;index=0;mode='move';start();}
document.querySelector('#restart').onclick=()=>{if(!busy)reset();};reset();

// Adapter for already resolved JRPG events: presentation does not roll status chances.
export function showHexCombatEvent(frame){
 const target=units.find(u=>u.id===(frame.kind==='jam'?frame.actorId:frame.targetId));if(!target)return;
 if(frame.kind==='poison'){target.poisonDoses=frame.poisonDoses??target.poisonDoses;draw();combatFeedback(target,{kind:'poison',label:'Отравлен · '+(target.poisonDoses??0)});}
 else if(frame.kind==='web'){if(frame.hit){if(frame.restriction==='movement')target.movementWeb=true;else target.webbed=true;}draw();combatFeedback(target,{kind:frame.hit?(frame.restriction==='movement'?'movementWeb':'web'):'miss'});}
 else if(frame.kind==='jam')combatFeedback(target,{kind:'jam'});
 else {combatFeedback(target,{amount:frame.damage??0,kind:!frame.hit?'miss':frame.piercing?'piercing':frame.critical?'critical':'hit',label:frame.ricochet?'Рикошет':''});if(frame.hit)aimedHitLabel(target,frame.aimTarget);}
}

async function fireFlame(h,target){
 const w=weapons[h.weapon],mag=hexMagazine(h),cells=distance(h,target),cone=Boolean(w.cone);
 if(h.acted||(!cone&&(h.steps!==5||h.movementChoice))||mag.rounds<(cone?3:1)||cells<1||cells>w.hexRange){say('Огнемёт требует полного хода, заряда и цели в пределах '+w.hexRange+' клеток.');return;}
 const area=testArea(h,target),victims=units.filter(u=>u!==h&&u.hp>0&&area.some(cell=>cell.q===u.q&&cell.r===u.r));
 const dc=(1+Math.floor(Math.random()*100)+80+(h.aimBonus??0))/5,raw=w.min+Math.floor(Math.random()*(w.max-w.min+1));
 if(!cone)HexFireZones.add(fireState,{ownerId:h.id,kind:'flame',cells:area,spec:{min:raw,max:raw,dc}});flameTarget=null;
 h.acted=true;if(!cone){h.steps=0;h.movementChoice='flame';}mag.rounds-=cone?3:1;busy=true;
 const [sx,sy]=center(h.q,h.r),[tx,ty]=center(target.q,target.r);if(tx!==sx)h.facing=Math.sign(tx-sx);draw();
 try{const fx=arena.querySelector('#hex-fx');fx.innerHTML='<line x1="'+sx+'" y1="'+(sy-55)+'" x2="'+tx+'" y2="'+ty+'" stroke="#ffad46" stroke-width="12" opacity=".8"/>';await pause(300);fx.replaceChildren();
 for(const unit of victims){const result=resolveAreaDodge({agility:unit.agility??0,dc,damage:raw}),armor=cone?(unit.armor??0):(unit.thermalArmor??0),damage=result.damage>armor?result.damage-armor:1+Math.floor(Math.random()*9);combatFeedback(unit,{amount:damage,kind:result.dodged?'hit':'piercing',label:result.dodged?'Увернулся':cone?'Картечь':'Огонь'});unit.hp=Math.max(0,unit.hp-damage);say(w.name+' → '+unit.name+': '+damage+' · '+(result.dodged?'увернулся':'полный урон'));}
 await pause(1500);
 }finally{busy=false;draw();}
}

function prototypeFireHit(fire,unit){
 if(!unit||unit.hp<=0)return;const spec=fire.spec,raw=spec.min+Math.floor(Math.random()*(spec.max-spec.min+1)),result=resolveAreaDodge({agility:unit.agility??0,dc:spec.dc,damage:raw,bigExplosion:spec.bigExplosion}),armor=unit.thermalArmor??0,damage=result.damage>armor?result.damage-armor:1+Math.floor(Math.random()*9);
 combatFeedback(unit,{amount:damage,kind:result.color==='red'?'explosion':result.dodged?'hit':'piercing',label:result.dodged?'Огонь · Увернулся':'Огонь'});unit.hp=Math.max(0,unit.hp-damage);say(unit.name+' · огонь: '+damage+' урона'+(result.dodged?' · увернулся':''));
}
function prototypeFireStep(unit,to){const from={q:unit.q,r:unit.r},fires=HexFireZones.entries(fireState,from,to);unit.q=to.q;unit.r=to.r;for(const fire of fires)prototypeFireHit(fire,unit);}
function prototypeFireOwnerTurn(owner){for(const {fire,victimId}of HexFireZones.beginOwnerTurn(fireState,owner.id))prototypeFireHit(fire,units.find(unit=>unit.id===victimId));}

function rpgTestArea(source, target, cone) {
  if (!cone) return globalThis.StationHexRules.hexLine(source, target);
  const directions = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  const [a,b] = [0,1,2,3,4,5].map(i => [directions[i], directions[(i+1)%6]])
    .sort((x,y) => score(y) - score(x))[0];
  function score([u,v]) {
    const q = u[0]+v[0], r = u[1]+v[1];
    return 2*q*(target.q-source.q)+2*r*(target.r-source.r)+q*(target.r-source.r)+r*(target.q-source.q);
  }
  return [0,1,2].flatMap(row => Array.from({length:row+1}, (_,i) =>
    ({q:target.q+i*a[0]+(row-i)*b[0],r:target.r+i*a[1]+(row-i)*b[1]})));
}
function testArea(source,target){return rpgTestArea(source,target,Boolean(weapons[source.weapon]?.cone));}

function renderRpgTestResult(){
 if(new URLSearchParams(location.search).get('rpgTest')!=='1'||busy||!ended()||testFinished)return;
 const won=units.some(u=>u.hero&&u.hp>0)&&!units.some(u=>!u.hero&&u.hp>0);const result=document.createElement('section');result.id='rpg-test-result';result.className='test-result';
 const title=document.createElement('h2');title.textContent=won?'Победа!':'Отряд повержен';result.append(title);
 const summary=document.createElement('p');try{const spirit=finishRpgTest(localStorage,testRunId,won);testFinished=true;summary.textContent='Побед в тестовом бою: '+(spirit.testBattleWins??0)+'/3'+((spirit.playerAchievements??[]).includes('hex-training')?' · Достижение получено: +1 к очкам духа при каждом завершении кампании.':'');}catch{summary.textContent='Не удалось сохранить результат. Повтори сохранение перед выходом.';}result.append(summary);
 const back=document.createElement('button');back.textContent='В главное меню RPG';back.className='test-return';back.onclick=()=>{if(!testFinished){try{finishRpgTest(localStorage,testRunId,won);testFinished=true;}catch{return;}}location.href='./rpg/?menu=1';};result.append(back);controls.after(result);
}

function magazineUnavailable(h){const m=hexMagazine(h);return m.rounds>=m.capacity||m.reserve<=0||h.steps!==5||Boolean(h.movementChoice);}
async function thrownWeaponFx(source,target,kind,damage,hit){
 const [sx,sy]=center(source.q,source.r),[tx,ty]=center(target.q,target.r),endX=tx+(hit?0:30),endY=ty-35,fx=arena.querySelector('#hex-fx'),g=document.createElementNS('http://www.w3.org/2000/svg','g');
 const path='M '+sx+' '+(sy-50)+' Q '+((sx+endX)/2)+' '+(Math.min(sy-50,endY)-90)+' '+endX+' '+endY;
 g.innerHTML='<path d="'+path+'" fill="none" stroke="#e4d7ae" stroke-width="1" opacity=".55"/><g>'+(kind==='arrow'?'<path d="M-14 0H13M6-5l7 5-7 5M-10-4l4 4-4 4" fill="none" stroke="#f3e5b3" stroke-width="2"/>':'<path d="M-8 9L7-8" stroke="#c59c62" stroke-width="4"/><path d="M2-8L13-12 15-2 7 0Z" fill="#d5ded9" stroke="#283f35"/>')+'<animateMotion begin="indefinite" dur=".65s" rotate="auto" fill="freeze" path="'+path+'"/></g>';
 fx.append(g);g.querySelector('animateMotion')?.beginElement?.();await pause(650);g.remove();combatFeedback(target,{amount:damage,kind:hit?'hit':'miss'});if(hit)aimedHitLabel(target,source.aimTarget);
}
