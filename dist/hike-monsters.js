import {GORBULYA} from './data.js';
export const HIKE_MONSTERS={
 slime:{name:'Слизень-Студень',hp:400,evasion:25,accuracy:10,armor:0,thermalArmor:0,stealth:0,initiative:0,damageMin:50,damageMax:120,damageType:'thermal',attackName:'Кислотный удар',hikeSlime:true,hikeAcid:true,experience:0,hikeArt:'hike-slime'},
 aberration:{name:'Аберрация',hp:550,armor:70,thermalArmor:10,accuracy:20,damageMin:60,damageMax:200,stealth:3,initiative:1,evasion:55,doubleStrikeEvery:2,regeneration:10,experience:0,hikeArt:'hike-aberration'},
 gorbulya:{...GORBULYA,hikeAcid:true,experience:0,hikeArt:'hike-gorbulya'},
 ghoul:{name:'Мутировавший упырь',hp:500,evasion:45,accuracy:20,armor:40,thermalArmor:-20,agility:3,stealth:4,initiative:0,damageMin:90,damageMax:230,attackName:'Когти',experience:0,hikeArt:'ghoul2'}
};
export function monsterEvent(cell,random=Math.random){const kind=['aberration','gorbulya','ghoul'][Math.min(2,Math.floor(random()*3))],count=kind==='ghoul'?2+Math.floor(random()*3):1;return {type:'guard',cell,monsterKind:kind,enemies:Array.from({length:count},()=>structuredClone(HIKE_MONSTERS[kind]))};}
