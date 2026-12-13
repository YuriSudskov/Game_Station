import {TECHNOPARK,MATURE_GUARD} from './data.js';
import {HIKE_MONSTERS} from './hike-monsters.js';
import {rng} from './combat.js';
import {takeBuildingLoot,takeAllBuildingLoot} from './hike-building-search.js';
export function hikeEnemyRewards(enemy){const monster=Object.values(HIKE_MONSTERS).find(m=>m.hikeArt===enemy.hikeArt);if(monster)return monster;return enemy.name?.includes('Матёрый')?MATURE_GUARD:enemy.name?.startsWith('Страж')?{...TECHNOPARK.enemy,loot:TECHNOPARK.loot}:enemy;}
export function searchBattleBodies(s,r=rng(Math.floor(Math.random()*4294967296))){const e=s.pending?.[0];if(e?.combat?.status!=='victory'||e.searched)return false;e.searched=true;e.ground=[];
 for(const enemy of e.combat.enemies.filter(enemy=>enemy.hp<=0))for(const row of hikeEnemyRewards(enemy).loot??[]){if(r.int(1,100)>row.chance)continue;const item=row.alternativeId&&r.int(1,2)===2?row.alternativeId:row.id,qty=r.int(row.minQty??1,row.maxQty??1),existing=e.ground.find(g=>g.item===item);if(existing)existing.qty+=qty;else e.ground.push({item,qty});}
 return true;}
export function takeBattleLoot(s,index=null){const e=s.pending?.[0];if(!e?.searched)return;const proxy={...s,buildings:{[`${s.q},${s.r}`]:{ground:e.ground??[]}}};if(index===null)takeAllBuildingLoot(proxy);else takeBuildingLoot(proxy,index);s.cargo=proxy.cargo;s.filters=proxy.filters;s.ammo=proxy.ammo;}
