// Magazine sizes apply only to manual JRPG encounters.
// Named real models use their listed configuration; fictional models use game capacities.
export const JRPG_MAGAZINES={
 fourfoldShotgun:4,sawedOff:2,zauerM:2,oldShotgun:2,rox:6,rox3:6,
 redSpecialKalash:30,ak47:30,ak74:30,rpk:100,ppsh:71,m60:100,improvedM16:30,american180:177,
 pistol:8,mr73:6,fiveSeven:20,brenTen:10,mosin:5,remington:5,
 saiga20k:5,browning:5,slugShotgun:5,abzats:20,velocipedel:60,
 bastard:30,nailGun:30,handCrossbow:3,homemadeRifle:1,ashot:1,
 laserPistol:10,laserRifle:10,heavyLaser:30
};
export function magazineState(hero,slot){
 const weapon=hero.weapons?.[slot];
 if(!weapon||weapon.type!=='ranged'||weapon.requiresBeetleBattery)return null;
 const capacity=JRPG_MAGAZINES[weapon.item]??(weapon.flame?6:weapon.shots?30:weapon.damageRolls??(weapon.weaponClass==='pistol'?8:weapon.weaponClass==='rifle'?5:1));
 const saved=hero.jrpgMagazines?.[slot];
 if(saved&&saved.item===weapon.item&&Number.isFinite(saved.rounds))return {...saved,capacity,rounds:Math.max(0,Math.min(capacity,saved.rounds))};
 return {item:weapon.item,capacity,rounds:hero.hikeAmmo?0:weapon.usesHeavyAmmo?Math.min(capacity,hero.heavyAmmo??0):capacity};
}
export function prepareMagazines(hero){
 hero.jrpgMagazines??={};
 for(const slot of ['main','ranged']){
  const fresh=!hero.jrpgMagazines[slot]||hero.jrpgMagazines[slot].item!==hero.weapons?.[slot]?.item;
  const magazine=magazineState(hero,slot);
  if(magazine)hero.jrpgMagazines[slot]=magazine;else delete hero.jrpgMagazines[slot];
  if(magazine&&fresh&&hero.hikeAmmo)reloadMagazine(hero,slot);
 }
 // Older manual saves used one automatic reload flag for both weapons.
 delete hero.reloading;
 delete hero.reloadWeapon;
}
export function roundsForMode(hero,weapon,mode){
 if(mode==='bayonet'||weapon.type!=='ranged')return 0;
 if(mode==='double')return weapon.damageRolls??1;
 if(mode==='pistolDouble')return hero.pistolAttacks??2;
 return 1;
}
export function reloadMagazine(hero,slot){
 const magazine=magazineState(hero,slot),weapon=hero.weapons[slot];
 if(hero.hikeAmmo){const cost=weapon.usesHeavyAmmo?(weapon.ammoCost??10):1,add=Math.min(magazine.capacity-magazine.rounds,Math.floor(hero.hikeAmmo.remaining/cost));hero.hikeAmmo.remaining-=add*cost;magazine.rounds+=add;hero.jrpgMagazines[slot]=magazine;if(weapon.usesHeavyAmmo)hero.heavyAmmo=(hero.heavyAmmo??0)+add;return magazine;}
 magazine.rounds=weapon.usesHeavyAmmo?Math.min(magazine.capacity,hero.heavyAmmo??0):magazine.capacity;
 hero.jrpgMagazines[slot]=magazine;
 return magazine;
}
