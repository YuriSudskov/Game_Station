export const W=15,H=9;
export const grenadeRange = hero => Math.max(0, 3 + (hero.strength ?? 0));
export const key=(q,r)=>q+','+r;
export function neighbors(q,r){return [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]].map(([a,b])=>[q+a,r+b]).filter(([a,b])=>b>=0&&b<H&&a+Math.floor(b/2)>=0&&a+Math.floor(b/2)<W-b%2);}
export const distance=(a,b)=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2;
export function paths(unit,units,blocked=new Set()){const result=new Map([[key(unit.q,unit.r),[]]]),queue=[[unit.q,unit.r]];const occupied=new Set(units.filter(u=>u.hp>0&&u!==unit).map(u=>key(u.q,u.r)));for(let i=0;i<queue.length;i++){const [q,r]=queue[i],path=result.get(key(q,r));for(const [a,b]of neighbors(q,r)){const k=key(a,b);if(result.has(k)||blocked.has(k)||occupied.has(k))continue;result.set(k,[...path,[a,b]]);queue.push([a,b]);}}return result;}
export function initial(){return [{id:'h1',name:'Сталкер',hero:true,meleeWeapon:'knife',strength:2,q:0,r:3,hp:300,max:300,grenades:2,meds:2,art:'bandit-smg'},{id:'h2',name:'Разведчик',hero:true,meleeWeapon:'knife',strength:2,q:-1,r:6,hp:240,max:240,grenades:2,meds:2,art:'vasek'},{id:'e1',name:'Страж 1',q:12,r:2,hp:180,max:180,art:'guard'},{id:'e2',name:'Страж 2',q:10,r:5,hp:180,max:180,art:'guard'},{id:'e3',name:'Матёрый Страж',q:9,r:7,hp:260,max:260,art:'mature-guard'}];}

export const OBSTACLES=[{kind:'crate',q:4,r:2},{kind:'crate',q:5,r:2},{kind:'crate',q:4,r:3},{kind:'bags',q:5,r:5},{kind:'bags',q:6,r:5},{kind:'bags',q:5,r:6},{kind:'rubble',q:9,r:1},{kind:'rubble',q:10,r:1},{kind:'rubble',q:9,r:2}];

export const LIGHTING={dark:{name:'Темнота · без фонариков',penalty:20},lamps:{name:'Полумрак · фонарики',penalty:15},bright:{name:'Светлое помещение',penalty:10},sun:{name:'Солнечная поверхность',penalty:5}};
export function rangePenalty(cells,range,lighting='lamps'){if(!(range>0))throw Error('Range must be positive');const zone=Math.min(5,Math.max(0,Math.ceil(cells/range)-1));return {zone,penalty:zone*LIGHTING[lighting].penalty};}

export function reserveMovement(unit,choice){if(unit.steps!==5||unit.movementChoice)return false;unit.steps=0;unit.movementChoice=choice;if(choice==='aim')unit.aimBonus=15;return true;}

export const AIM_PENALTIES={body:0,head:30,arm:20,leg:20};
export function burstUsesFullTurn(hero,weapon){return Boolean(weapon.shots&&!weapon.burstStandardAction&&!hero.burstStandardAction);}
export function canFireBurst(hero,weapon){return !burstUsesFullTurn(hero,weapon)||(hero.steps===5&&!hero.movementChoice);}
