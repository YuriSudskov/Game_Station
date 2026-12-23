import './hex-battle-rules.js';
export let W=12,H=5;
export const ARENAS=globalThis.StationHexRules.arenas;
export const arenaForEnvironment=globalThis.StationHexRules.arenaForEnvironment;
export function configureArena(id){const a=ARENAS[id];if(!a)throw Error('Unknown arena');W=a.width;H=a.height;
// Keep the middle row open from edge to edge, including its neighbours.
const corridor=Math.floor(H/2);OBSTACLES=[];
for(let r=0;r<H;r++)for(let col=2;col<W-2;col++){if(Math.abs(r-corridor)<=1||Math.random()>.3)continue;OBSTACLES.push({kind:['crate','bags','rubble'][Math.floor(Math.random()*3)],q:col-Math.floor(r/2),r});}
}
export const grenadeRange = (hero={}) => Math.max(0, 3 + (hero.strength ?? 0));
export const key=(q,r)=>q+','+r;
export function neighbors(q,r){return [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]].map(([a,b])=>[q+a,r+b]).filter(([a,b])=>b>=0&&b<H&&a+Math.floor(b/2)>=0&&a+Math.floor(b/2)<W);}
export const distance=(a,b)=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2;
export function paths(unit,units,blocked=new Set()){const result=new Map([[key(unit.q,unit.r),[]]]),queue=[[unit.q,unit.r]];const occupied=new Set(units.filter(u=>u.hp>0&&u!==unit).map(u=>key(u.q,u.r)));for(let i=0;i<queue.length;i++){const [q,r]=queue[i],path=result.get(key(q,r));for(const [a,b]of neighbors(q,r)){const k=key(a,b);if(result.has(k)||blocked.has(k)||occupied.has(k))continue;result.set(k,[...path,[a,b]]);queue.push([a,b]);}}return result;}
export function initial(){const result=[{id:'h1',name:'Сталкер',hero:true,meleeWeapon:'knife',strength:2,q:0,r:3,hp:300,max:300,weapon:'musketoon',grenadeItem:'molotov',throwing:3,agility:4,grenades:2,meds:2,art:'bandit-smg'},{id:'h2',name:'Разведчик',hero:true,meleeWeapon:'knife',strength:2,q:-1,r:6,hp:240,max:240,weapon:'arquebus',grenadeItem:'molotov',throwing:3,agility:4,grenades:2,meds:2,art:'vasek'},{id:'e1',name:'Страж 1',q:12,r:2,hp:180,max:180,art:'guard'},{id:'e2',name:'Страж 2',q:10,r:5,hp:180,max:180,art:'guard'},{id:'e3',name:'Матёрый Страж',q:9,r:7,hp:260,max:260,art:'mature-guard'}];const rows=[1,H-2,0,Math.floor(H/2),H-1];result.forEach((u,i)=>{u.r=rows[i];u.q=(u.hero?0:W-1)-Math.floor(u.r/2);});return configureRpgTestRoster(result);}

export let OBSTACLES=[{kind:'crate',q:4,r:2},{kind:'crate',q:5,r:2},{kind:'crate',q:4,r:3},{kind:'bags',q:5,r:5},{kind:'bags',q:6,r:5},{kind:'bags',q:5,r:6},{kind:'rubble',q:9,r:1},{kind:'rubble',q:10,r:1},{kind:'rubble',q:9,r:2}];

export const LIGHTING={dark:{name:'Темнота · без фонариков',penalty:20},lamps:{name:'Полумрак · фонарики',penalty:15},bright:{name:'Светлое помещение',penalty:10},sun:{name:'Солнечная поверхность',penalty:5}};
export function rangePenalty(cells,range,lighting='lamps'){if(!(range>0))throw Error('Range must be positive');const zone=Math.min(5,Math.max(0,Math.ceil(cells/range)-1));return {zone,penalty:zone*LIGHTING[lighting].penalty};}

export function reserveMovement(unit,choice){if(unit.steps!==5||unit.movementChoice)return false;unit.steps=0;unit.movementChoice=choice;if(choice==='aim')unit.aimBonus=15;return true;}

export const AIM_PENALTIES={body:0,head:30,arm:20,leg:20};
export function burstUsesFullTurn(hero,weapon){return Boolean(weapon.shots&&!weapon.burstStandardAction&&!hero.burstStandardAction);}
export function canFireBurst(hero,weapon){return !burstUsesFullTurn(hero,weapon)||(hero.steps===5&&!hero.movementChoice);}

// The integration adapter supplies final action totals, including nationality/perk bonuses.
export function actionLights(hero){
 if(!hero)return [];
 const main=Math.min(6,Math.max(0,hero.mainActionsTotal??1));
 const movement=Math.min(6-main,Math.max(0,hero.moveActionsTotal??1));
 const mainLeft=hero.mainActionsRemaining??(hero.acted?0:main);
 const moveLeft=hero.moveActionsRemaining??(hero.steps>0?movement:0);
 return [...Array.from({length:main},(_,i)=>({kind:'main',available:i<mainLeft})),...Array.from({length:movement},(_,i)=>({kind:'movement',available:i<moveLeft,partial:i<moveLeft&&i===0&&(hero.steps??0)>0&&((hero.steps??5)<(hero.moveBudget??5)||hero.movementChoice==='move')}))];
}

// Free abilities are supplied by the main game's adapter after checking charges,
// cooldown, targets and all perk-specific conditions. Unavailable entries do not hold a turn.
export function shouldAutoEndTurn(hero,abilities=[]){
 if(!hero||hero.hp<=0)return false;
 if(actionLights(hero).some(action=>action.available))return false;
 return !abilities.some(ability=>ability.available===true);
}

export const rollBigExplosion = (random=Math.random) => random()<0.05;

export function resolveAreaDodge({agility=0,dc,damage,bigExplosion=false},random=Math.random){
 const roll=1+Math.floor(random()*20),dodged=roll+agility>dc;
 return {roll,dodged,damage:Math.round(damage*(bigExplosion?1.5:1)*(dodged?.5:1)),color:bigExplosion?'red':dodged?'white':'yellow'};
}

function configureRpgTestRoster(result){const params=new URLSearchParams(globalThis.location?.search??'');if(params.get('rpgTest')!=='1')return result;const count=params.get('count')==='1'?1:2,preset=params.get('preset');const heroes=result.filter(u=>u.hero).slice(0,count);heroes.forEach((hero,i)=>{hero.weapon=preset==='throwing'?'compoundBow':preset==='flame'?'rox':preset==='grenadiers'?'pistol':i?'arquebus':'musketoon';});const guard=result.find(u=>!u.hero),mature=result.find(u=>u.art==='mature-guard');const enemies=Array.from({length:5},(_,i)=>{const r=i%H,col=i===4?W-2:W-1;return {...(i===4?mature:guard),id:'test-enemy-'+i,name:i===4?'Матёрый страж':'Страж '+(i+1),q:col-Math.floor(r/2),r};});return [...heroes,...enemies];}
