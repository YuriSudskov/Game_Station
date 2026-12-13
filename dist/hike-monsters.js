import {GORBULYA} from './data.js';
export const HIKE_MONSTERS={
 slime:{name:'Слизень-Студень',hp:400,evasion:25,accuracy:10,armor:0,thermalArmor:0,stealth:0,initiative:0,damageMin:50,damageMax:120,damageType:'thermal',attackName:'Кислотный удар',hikeSlime:true,hikeAcid:true,experience:80,loot:[],hikeArt:'hike-slime'},
 aberration:{name:'Аберрация',hp:550,armor:70,thermalArmor:10,accuracy:20,damageMin:60,damageMax:200,stealth:3,initiative:1,evasion:55,doubleStrikeEvery:2,regeneration:10,experience:110,loot:[{id:'toughLeather',chance:100,minQty:2,maxQty:4},{id:'sharpClaws',chance:60,minQty:2,maxQty:3},{id:'weaponUpgradePlan',chance:15,alternativeId:'armorUpgradePlan'}],hikeArt:'hike-aberration'},
 gorbulya:{...GORBULYA,hikeAcid:true,experience:90,loot:[{id:'acid',chance:100,minQty:1,maxQty:2}],hikeArt:'hike-gorbulya'},
 ghoul:{name:'Мутировавший упырь',hp:500,evasion:45,accuracy:20,armor:40,thermalArmor:-20,agility:3,stealth:4,initiative:0,damageMin:90,damageMax:230,attackName:'Когти',experience:60,loot:[],hikeArt:'ghoul2'}
};
export function monsterEvent(cell,random=Math.random){const kind=['aberration','gorbulya','ghoul'][Math.min(2,Math.floor(random()*3))],count=kind==='ghoul'?2+Math.floor(random()*3):1;return {type:'guard',cell,monsterKind:kind,enemies:Array.from({length:count},()=>structuredClone(HIKE_MONSTERS[kind]))};}
