import {heroConfig} from './game.js';
import {prepareMagazines} from './jrpg-magazines.js';
import {healingSupplies,grenadeSupplies} from './kolom-jrpg.js';
import {actualCargo} from './hike-building-search.js';
export function prepareHikeAmmo(state){const s=structuredClone(state),pool={remaining:s.ammo??0};for(const h of s.heroes){const f=heroConfig({heroes:s.heroes},h,'surface').hero;const heavy=Object.values(f.weapons??{}).find(w=>w?.usesHeavyAmmo);pool.remaining+=(h.heavyAmmo??0)*(heavy?.ammoCost??10);f.hikeAmmo=pool;f.jrpgMagazines={};f.heavyAmmo=0;prepareMagazines(f);h.jrpgMagazines=f.jrpgMagazines;h.heavyAmmo=f.heavyAmmo??0;}s.ammo=pool.remaining;return s;}
export function unloadHikeAmmo(state){const s=structuredClone(state);for(const h of s.heroes){const cfg=heroConfig({heroes:s.heroes},h,'surface').hero;for(const [slot,m]of Object.entries(h.jrpgMagazines??{})){const w=cfg.weapons?.[slot];if(w?.item===m.item)s.ammo=(s.ammo??0)+m.rounds*(w.usesHeavyAmmo?(w.ammoCost??10):1);}h.jrpgMagazines={};h.heavyAmmo=0;}return s;}
function personalCargo(h){const cargo=[];for(const slot of ['weapon','rangedWeapon','body','accessory','special','pet'])if(h[slot])cargo.push({...h[slot+'Details'],item:h[slot],qty:1});for(const [item,field]of Object.entries({...healingSupplies,...grenadeSupplies}))if(h[field]>0)cargo.push({item,qty:h[field]});return cargo;}
export function recordHikeDeaths(s){
 const cell=s.deathCell??s.q+','+s.r;s.graves??=[];
 const combat=s.pending?.[0]?.combat;if(combat&&!['victory','escaped','defeat','poisonRetreat'].includes(combat.status))return;
 for(const h of s.heroes??[]){if(!(h.dead||h.hp<=0)||h.hikeBodyRecorded)continue;
  const snapshot=unloadHikeAmmo({...s,ammo:0,heroes:[h]});
  s.graves.push({id:s.hikeRunId+'-'+h.id,cell,heroes:[structuredClone(h)],cargo:[...personalCargo(h),...(snapshot.ammo?[{item:'$ammo',qty:snapshot.ammo}]:[])],money:0});
  h.hikeBodyRecorded=true;h.missingOnMission=true;h.missingMission='hike';h.missingScene=cell;
  for(const slot of ['weapon','rangedWeapon','body','accessory','special','pet']){h[slot]=null;h[slot+'Details']=null;}for(const field of Object.values({...healingSupplies,...grenadeSupplies}))h[field]=0;h.jrpgMagazines={};h.heavyAmmo=0;
 }
 if(!s.failed||s.deathRecorded===s.hikeRunId)return;s.deathRecorded=s.hikeRunId;
 const snapshot=unloadHikeAmmo(s),cargo=actualCargo(snapshot);
 for(const h of snapshot.heroes)if(!h.hikeBodyRecorded)cargo.push(...personalCargo(h));
 s.graves.push({id:s.hikeRunId,cell,heroes:structuredClone([...s.heroes.filter(h=>!h.hikeBodyRecorded),...(s.recoveredBodies??[])]),cargo,money:s.money??0});s.recoveredBodies=[];s.pending=[];s.rest=null;s.ended=true;
}
export function recoverGrave(s,id){const grave=s.graves?.find(g=>g.id===id&&g.cell===`${s.q},${s.r}`);if(!grave)return false;const first=!grave.recovered;grave.recovered=true;(s.recoveredBodies??=[]).push(...(first?grave.heroes:[]));const key=`${s.q},${s.r}`;s.buildings??={};return grave;}
