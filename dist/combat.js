import {severelyWounded,syncWoundChecks} from './severe-wound.js';
import {grenadeSpec,recordGrenade,GRENADE_FIELDS} from './demolition.js';
import {doctorKitCure} from './doctor-kit.js';
import {ITEMS,SURFACE,TECHNOPARK,ZIL_TUNNELS,CARAVAN,PATROL,GHOUL_LEADER,LOST_CARAVAN} from './data.js';
import {scientistCheck,mechanicalEnemy} from './scientist.js';

export function rng(seed) {
  let state=seed>>>0;
  return { int(min,max) { state=(state+0x6D2B79F5)>>>0; let t=state; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return min+Math.floor((((t^(t>>>14))>>>0)/4294967296)*(max-min+1)); } };
}
export const distanceFromMargin = (margin,maxDistance=5) => Math.min(maxDistance,margin>=20?5:margin>=15?4:margin>=10?3:margin>=5?2:margin>=1?1:0);
export function mobilityEvasionAtDistance(hero,distance,hp=hero.currentHp??hero.maxHp,extraBonus=0){
 const raw=hero.evasion+(distance===0?(hero.meleeEvasionBonus??0)+(hero.nationality?.closeEvasion??0):0)+(hp<hero.maxHp*.5?(hero.lowHealthEvasionBonus??0):0)+extraBonus;
 const emergency=hero.medicNimble&&hp<hero.maxHp*.5?10:0;
 return (hero.evasionBonusCap==null?raw:35+Math.min(raw-35,hero.evasionBonusCap))+emergency;
}
export const evasionAtDistance=(hero,distance,hp=hero.currentHp??hero.maxHp,extraBonus=0)=>mobilityEvasionAtDistance(hero,distance,hp,extraBonus)+(hero.ricochet??0)+(hero.defenseCheckBonus??0);
export const hits = (roll,accuracy,evasion) => roll+accuracy>evasion;
export const weaponJammed=(weapon,random)=>Boolean(weapon?.jamChance&&random.int(1,100)<=weapon.jamChance);
export function flameAttack(hero,weapon,targets,random){
 const {accuracy,min,max}=heroAttackStats(hero,weapon,targets[0].distance);
 const dc=(random.int(1,100)+accuracy)/5+(hero.grenadeDodgeBonus??0);
 const raw=random.int(Math.round(min),Math.round(max));
 return targets.slice(0,2).map(({target,distance})=>{
  const dodged=random.int(1,20)+(target.agility??target.stealth??0)+(target.defenseCheckBonus??0)+(target.areaDodgeBonus??0)>dc;
  return {target,distance,dc,dodged,raw:raw*(dodged?.5:1)};
 });
}
export function radioactiveBlast(target,random,base=random.int(12,24),dc=14){
 const protection=/бандит|пик|черв|туз|шестёрк/i.test(target.name??'')||target.faction==='bandit'?1:4;
 const roll=random.int(1,20),dodged=roll+(target.agility??target.stealth??0)>dc;
 const radiation=Math.max(0,base-protection)*(dodged?.5:1);
 target.radiation=(target.radiation??0)+radiation;
 target.radiationBaseMaxHp??=target.maxHp??target.hp;
 target.maxHp=Math.max(1,target.radiationBaseMaxHp-20*target.radiation);
 const before=target.hp;target.hp=Math.min(target.hp,target.maxHp);
 if(!dodged&&random.int(1,100)<=50)target.skipNextTurn=true;
 return {target:target.name,roll,dodgeDc:dc,dodged,radiation,protection,damage:before-target.hp};
}
export function applyKnifePoison(target,weapon,damage,random){
 if(!weapon?.poison||damage<=0||random.int(1,100)>(weapon.poisonChance??20))return false;
 if(target.boss)target.poisonAccuracy=true;
 else target.skipNextTurn=true;
 return true;
}
export const damageAfterArmor = (raw,armor,random=null) => {const absorbed=raw-armor<=0;if(random)random.lastArmorAbsorbed=absorbed;return absorbed?(random?.int?random.int(1,9):1+Math.floor(Math.random()*9)):raw-armor;};
export function levelXp(level,xp,reward,thresholds,maxLevel=20) {
  xp+=reward;
  while(level<maxLevel && thresholds[level]!=null && xp>=thresholds[level]) { xp-=thresholds[level]; level++; }
  return {level,xp};
}
function damageRoll(random,min,max,mode) { return mode==='scaled-original'?10*random.int(min/10,max/10):random.int(min,max); }
export function prepareProfessionShot(hero,weapon,book){
 if(weapon.type!=='ranged'||!hero.professionPerks?.some(id=>id?.startsWith('sniper-')))return weapon;
 const perks=hero.professionPerks,rifle=weapon.weaponClass==='rifle';
 const cold=!book.cold&&perks.includes('sniper-cold')&&(rifle||weapon.weaponClass==='shotgun');
 if(cold)book.cold=true;
 const piercing=!book.fired&&perks.includes('sniper-pierce');
 book.fired=true;
 const favorite=perks.includes('sniper-ammo')&&!weapon.shots&&!weapon.damageRolls&&(hero.favoriteShots??0)<5;
 if(favorite)hero.favoriteShots=(hero.favoriteShots??0)+1;
 return {...weapon,accuracyBonus:(weapon.accuracyBonus??0)+(favorite?5:0)-(cold?15:0),
  bonus:(weapon.bonus??0)+(favorite?10:0),piercing:weapon.piercing||piercing,
  damageAfterProtection:cold?2:1,criticalBonus:perks.includes('sniper-crit')?(rifle?5:3):0};
}
export function heroAttackStats(hero,weapon,distance,{ambush=false,targetHasWoundedHero=false,battleDamageBonus=0,firstRanged=false,correctionBonus=0,focusDamageBonus=0,hp=hero.currentHp??hero.maxHp}={}){
  syncWoundChecks(hero,hp);
  const n=hero.nationality??{},energy=['energy','flamethrower'].includes(weapon.weaponClass)||weapon.flame;const ranged=weapon.type==='ranged',pistol=ranged&&weapon.weaponClass==='pistol';
  const longGun=['rifle','shotgun'].includes(weapon.weaponClass)||weapon.secondaryWeaponClass==='shotgun';
  const rifleOrAutomatic=['rifle','automatic'].includes(weapon.weaponClass);
  const perks=hero.professionPerks??[];
  const accuracy=hero.accuracy-(severelyWounded(hero,hp)?20:0)+(distance>=2&&weapon.weaponClass==='rifle'&&perks.includes('sniper-optics')?10:0)+(perks.includes('heavy-control')&&(weapon.flame||weapon.shots&&weapon.weaponClass==='heavy')?7:0)-(weapon.shots&&perks.includes('heavy-burst')?5:0)+(longGun?n.longGunAccuracy??0:0)+(rifleOrAutomatic?n.rifleAutomaticAccuracy??0:0)+(pistol||!ranged?n.pistolMeleeAccuracy??0:0)-(dualPistolsActive(hero)&&pistol?10:0)+correctionBonus+(ranged&&firstRanged?(hero.firstRangedAccuracyBonus??0):0)
    +(targetHasWoundedHero?n.vendettaAccuracy??0:n.unwoundedAccuracy??0)
    +(ranged?n.rangedAccuracy??0:0)
    +(pistol&&distance<=1?n.closePistolAccuracy??0:0)
    +(pistol?(n.pistolAccuracy??0):(n.otherWeaponAccuracy??0))
    +(ranged?(energy?n.energyAccuracy??0:n.firearmAccuracy??0):0)
    +(distance>0?n.distantAccuracy??0:0)
    +(weapon.origin==='crafted'?n.craftedAccuracy??0:weapon.origin==='bought'?n.boughtAccuracy??0:0)
    +(distance===0?(hero.closeAccuracyBonus??0)+(weapon.closeAccuracyBonus??0):0)
    +(weapon.accuracyBonus??0)-(distance>2?(weapon.lcuAccuracy??0):0)
    +(ranged?(hero.rangedAccuracyBonus??0)-Math.max(0,(weapon.distancePenalty??15)-(hero.sniperDistanceReduction??(perks.includes('sniper-range')?4:0))-(['rifle','shotgun'].includes(weapon.weaponClass)?hero.longGunDistanceReduction??0:0))*distance:(hero.meleeAccuracyBonus??0)-(weapon.saboteurRush?0:hero.attackAccuracyPenalty??0))
    -(pistol?(hero.pistolAccuracyPenalty??0):0)
    -(weapon.shotPenalty??0)+(weapon.shots?(hero.burstAccuracyBonus??0):0)+(ambush?15:0)-(hero.dualWieldAccuracyPenalty??0);
  const strengthDamage=weapon.noStrength?0:(weapon.strengthMultiplier??(ranged?0:10))*hero.strength;
  const bonus=strengthDamage+(ranged?0:hero.meleeDamageBonus??0)
    +focusDamageBonus+(rifleOrAutomatic?n.rifleAutomaticDamage??0:0)+(hero.desperation&&hp<hero.maxHp*.5?(ranged?10:20):0)+(n.weaponDamage??0)+(ranged?n.rangedDamage??0:0)+(targetHasWoundedHero?n.vendettaDamage??0:0)+battleDamageBonus+(energy?n.energyDamage??0:0)+(n.mutantDamage??0)+(weapon.damageType==='thermal'?n.thermalDamage??0:0)
    +(distance===0?(hero.closeDamageBonus??0):0)+(weapon.bonus??0)+(pistol?(hero.pistolDamageBonus??0):0);
  const damagePenalty=ranged||weapon.saboteurRush?0:hero.attackDamagePenalty??0;const damagePenaltyPercent=ranged||weapon.saboteurRush?0:hero.attackDamagePenaltyPercent??0,damageMultiplier=1-damagePenaltyPercent/100;
  const attacks=ambush?1:ranged?(weapon.shots?weapon.shots+(hero.burstBonus??0):pistol?hero.pistolAttacks??1:1):hero.attacksPerTurn??1;
  return {accuracy,bonus,damagePenalty,damagePenaltyPercent,damageMultiplier,attacks,min:Math.max(1,(weapon.min+bonus-damagePenalty+(weapon.flame&&hero.demoPyro?20:0))*damageMultiplier),max:Math.max(1,(weapon.max+bonus-damagePenalty+(weapon.flame&&hero.demoPyro?30:0))*damageMultiplier)};
}
export function withStarterPerk(config,perk,level=1) {
  const next=structuredClone(config);next.hero.level=level;next.hero.perk=perk;
  if(perk==='melee-evasion') next.hero.meleeEvasionBonus=16*level/10;
  else if(perk==='evasion') next.hero.evasion+=5;
  else if(perk==='initiative') next.hero.initiative+=4;
  else if(perk==='double-strike') { next.hero.attacksPerTurn=2;next.hero.attackAccuracyPenalty=10;next.hero.attackDamagePenaltyPercent=15; }
  else if(perk==='heavy-gunner')next.hero.heavyAccuracyBonus=5;
  else if(perk==='armored'){next.hero.physicalArmorBonus=5;next.hero.thermalArmorBonus=5;}
  else if(perk==='double-shot'){next.hero.pistolAttacks=2;next.hero.pistolAccuracyPenalty=15;}
  else if(perk==='greedy'||perk==='gunsmith'){}
  else if(perk==='bandit-cowboy')next.hero.dualPistols=true;
  else if(perk==='bandit-nimble')next.hero.quickRetreat=true;
  else if(perk==='bandit-survivor')next.hero.emergencyHeal=true;
  else if(perk==='bandit-blur')next.hero.openingCloseEvasionBonus=15;
  else if(perk==='bandit-jargon')next.hero.tauntFirstTurn=true;
  else if(perk==='hunter-seasoned'){next.hero.perceptionCheckBonus=(next.hero.perceptionCheckBonus??0)+1;next.hero.stealthCheckBonus=(next.hero.stealthCheckBonus??0)+1;}
  else if(perk==='hunter-squirrel-eye')next.hero.longGunDistanceReduction=5;
  else if(perk==='hunter-stealthy'){next.hero.stealthCheckBonus=(next.hero.stealthCheckBonus??0)+2;next.hero.firstRangedAccuracyBonus=10;}
  else if(perk==='hunter-vigilant'){next.hero.detectionBonus=(next.hero.detectionBonus??0)+2;next.hero.trapBonus=(next.hero.trapBonus??0)+2;next.hero.lootBonus=(next.hero.lootBonus??0)+2;}
  else if(perk==='burst-fire')next.hero.burstBonus=1;
  else if(perk==='tough-cookie')next.hero.selfHealAfterBattle=5*next.hero.strength;
  else if(perk==='heavy-armored'){next.hero.physicalArmorBonus=10;next.hero.thermalArmorBonus=5;}
  else if(perk==='assault-sharp'){next.hero.initiative+=2;next.hero.evasion+=5;}
  else if(['sniper-distance','heavy-sharp','medic-trainee'].includes(perk)){}
  else if(perk==='sharp'){next.hero.initiative+=2;next.hero.evasion+=3;}
  else if(perk.startsWith('demo-')){}
  else if(perk!=='quick-orders'&&perk!=='none'&&perk!=='tea-solo'&&!['medic-field','medic-sanitary','medic-nimble','medic-shooter','doctor-therapist','doctor-pharmacist','doctor-duty','doctor-institute'].includes(perk)&&!['sniper-cold','sniper-ammo','sniper-optics','scientist-lab','scientist-geiger','scientist-analyst','scientist-smart'].includes(perk)) throw new Error(`Unknown perk: ${perk}`);
  return next;
}
export function meleeCriticalBonus(hero,weapon){
 return weapon.type==='melee'&&hero.professionPerks?.includes('saboteur-butcher')?5:0;
}
export const meleeCriticalMultiplier=(hero,weapon)=>meleeCriticalBonus(hero,weapon)?1.75:1.5;
export const secondStrikeAccuracy=(hero,weapon,primaryAttack)=>
 primaryAttack===2&&weapon.type==='melee'&&hero.attacksPerTurn===2&&hero.professionPerks?.includes('saboteur-second-strike')?5:0;

export function saboteurFirstMeleeHit(hero,turnState,target,weapon){
 if(weapon.type!=='melee'||turnState.saboteurMeleeHit)return;
 turnState.saboteurMeleeHit=true;
 if(hero.professionPerks?.includes('saboteur-arm-hit'))target.saboteurArmHit={turns:2};
 if(hero.professionPerks?.includes('saboteur-trip'))target.saboteurTrip={turns:2};
}
export function finishSaboteurDebuffs(target,armHit,trip){
 if(armHit&&target.saboteurArmHit===armHit&&--armHit.turns===0)delete target.saboteurArmHit;
 if(trip&&target.saboteurTrip===trip&&--trip.turns===0)delete target.saboteurTrip;
}
export function saboteurRushDistance(hero,distance,main,offhand){
 if(distance<=0||!hero.professionPerks?.includes('saboteur-rush')||main?.type!=='melee'&&offhand?.type!=='melee')return null;
 return Math.max(0,distance-2);
}
export const canThrowGrenade=(distance,strength,extra=0)=>distance>=0&&distance<=(strength>=4?2:1)+extra;
export function battle(config,random,startHp,{trace=false,damageMode=config.trial.damageMode,grenade=false,ambush=false,caravan=null,enemies=null,treatment=null}={}) {
  const h=config.hero,events=[];
  let r=config.rat;
  const note=(type,data)=>{if(trace) events.push({type,...data});};
  let damageTaken=0;
  const hurt=damage=>{damageTaken+=Math.min(Math.max(0,hp),damage);hp-=damage;};
  let hp=startHp,minimumHp=startHp,ratHp=r.hp,firstMelee=true,firstRanged=ambush||!h.ambushRangedBonusSpent,woundBonus=false,woundedEvasion=false,berserkDamage=0,counterUsed=false;const national=h.nationality??{};const woundCheck=()=>{syncWoundChecks(h,hp,h.maxHp);syncWoundChecks(r,ratHp,r.maxHp??config.rat.hp);minimumHp=Math.min(minimumHp,hp);if(!woundBonus&&national.battleWoundAccuracy&&startHp-hp>=h.maxHp*.2){woundBonus=true;}};
  if(!ambush)delete h.ambushRangedBonusSpent;
  const dc=9+r.stealth,perception=perceptionCheck(h,random,h.perception+(h.perceptionCheckBonus??0)+(h.initialPerceptionBonus??0)+(h.detectionBonus??0)+(h.nationality?.detectionBonus??0)-(h.checkPenalty??0),dc,{events,trace});
  const perceptionRoll=perception.roll,margin=perception.total-dc;
  let distance=Math.min(Math.max(5,h.maxStartingDistance??5),distanceFromMargin(margin,Math.max(5,h.maxStartingDistance??5))+(h.nationality?.startingDistance??0)),initialDistance=distance;
  const opponents=(enemies??[r]).map((enemy,index)=>({...enemy,name:enemies?`${enemy.name} №${index+1}`:enemy.name,hp:enemy.hp,distance}));
  let enemyIndex=0;
  const heroTargetIndex=()=>{
    const personal=opponents.findIndex(enemy=>enemy.hp>0&&(!(caravan?.hp>0)||enemy.attackTarget==='hero'));
    return personal>=0?personal:opponents.findIndex(enemy=>enemy.hp>0);
  };
  let darkGraspUsed=false;
  let shotCount=h.ambushCorrectionShots??0,lastShotTarget=shotCount?opponents[0]:null;
  if(!ambush)delete h.ambushCorrectionShots;
  const correctionFor=weapon=>{
    if(lastShotTarget&&lastShotTarget!==r){shotCount=0;lastShotTarget=null;}
    if(weapon.type!=='ranged'||!h.correctionStep)return 0;
    const bonus=Math.min(h.correctionMax??15,shotCount*h.correctionStep);
    shotCount++;lastShotTarget=r;if(ambush)h.ambushCorrectionShots=shotCount;return bonus;
  };
  let firstOwnTurnDone=false,enemyWaveDone=false,heavyHitUsed=false,perkHealing=0;
  const focusActive=h.firstEnemyFocus&&(!h.focusBattleUsed||h.focusAmbushPending),focusedEnemy=focusActive?opponents[0]:null;
  if(h.firstEnemyFocus){h.focusBattleUsed=true;if(ambush)h.focusAmbushPending=focusActive;else delete h.focusAmbushPending;}
  const focusFor=weapon=>r===focusedEnemy?(weapon.type==='ranged'?10:weapon.noStrength?0:h.strength*7):0;
  const defense=distance=>evasionAtDistance(h,distance,hp,(distance===0&&!enemyWaveDone?(h.openingCloseEvasionBonus??0):0)+(woundedEvasion?(national.woundedEvasion??0):0));
  let firstDamageTaken=false,delayedDamage=0,firstCloseAttack=true,throwUsed=false;
  const incoming=(damage,turn)=>{
    damage*=h.damageTakenMultiplier??1;
    if(firstDamageTaken||damage<=0)return damage;
    firstDamageTaken=true;
    if(national.delayFirstDamage){delayedDamage=damage*.75;note('урон отложен',{turn,damage:delayedDamage});return 0;}
    return Math.max(0,damage-(national.firstDamageReduction??0));
  };
  const applyDelayed=turn=>{
    if(!delayedDamage)return;
    hurt(delayedDamage);note('отложенный урон',{turn,damage:delayedDamage});delayedDamage=0;woundCheck();
  };
  const reduceIncoming=(damage,turn)=>{if(!heavyHitUsed&&(h.halveHeavyHit&&damage>h.maxHp*.25||h.professionPerks?.includes('heavy-hold')&&damage>=h.maxHp*.20)){heavyHitUsed=true;note('бывалый бандита',{turn,before:damage,damage:damage/2});return damage/2;}return damage;};
  const groupAlive=()=>opponents.some(enemy=>enemy.hp>0);
  let heroRoll,ratRoll,heroTurn,heroFirst;
  note('дистанция',{roll:perceptionRoll,bonus:perception.bonus,dc,margin,distance});

  let padding=h.firstHitArmor??0;
  const triggerRage=turn=>{
    if(!r.rage||r.rageTriggered||ratHp<=0)return;
    r.rageTriggered=true;
    r.rageTurns=3;
    note('ярость вожака',{turn});
  };
  const absorbFirstHit=turn=>{
    const armor=padding;
    if(armor){padding=0;note('ватник',{turn,armor});}
    return armor;
  };
  let pendingGrenade=ambush?false:grenade===true?'pipeGrenade':grenade;
  let grenadeItem=false,openingGrenadeItem=false,grenadeTurn=0;
  let burningHero=false;
  const blast=(target,agility,armor,base,dodgeDc)=>{
    const roll=random.int(1,20),dodged=roll+agility>dodgeDc;
    const damage=damageAfterArmor(base*(dodged?.5:1),armor,random);
    return {target,roll,agility,dodgeDc,dodged,armor,damage};
  };
  const applyBlast=(base,dodgeDc,hitHero,turn,power=1,damageType='thermal')=>{
    const living=opponents.filter(enemy=>enemy.hp>0),near=living.filter(enemy=>canThrowGrenade(enemy.distance??distance,h.strength,h.grenadeRange??0));
    if(h.demoArea&&damageType!=='radiation'){const extra=living.find(enemy=>!near.includes(enemy)&&(enemy.distance??distance)===(h.strength>=4?2:1)+(h.grenadeRange??0)+1);if(extra)near.push(extra);}
    const targets=near.map(enemy=>{
      if(damageType==='radiation')return radioactiveBlast(enemy,random,base,dodgeDc);
      const target=blast(enemy.name??'крыса',(enemy.agility??enemy.stealth??0)+(enemy.areaDodgeBonus??0),(damageType==='physical'?enemy.armor:enemy.thermalArmor)??0,base+((national.mutantDamage??0)+(enemy.hurtHero?national.vendettaDamage??0:0))*power,dodgeDc);
      if(enemy.halfGrenadeDamage)target.damage*=.5;
      enemy.hp-=target.damage;
      return target;
    });
    const self=hitHero?blast('герой',h.agility+(national.grenadeDodge??0)+(h.defenseCheckBonus??0)-(h.checkPenalty??0),((damageType==='physical'?h.armor:h.thermalArmor)??0)+absorbFirstHit(turn),base,dodgeDc):null;
    ratHp=opponents[enemyIndex].hp;
    triggerRage(turn);
    if(self){self.damage=incoming(reduceIncoming(self.damage,turn),turn);hurt(self.damage);woundedEvasion=true;woundCheck();}
    return self?[...targets,self]:targets;
  };
  const finish=turns=>{
    applyDelayed(turns);
    const won=hp>0&&!groupAlive();
    return {won,damageTaken,minimumHp,perkHealing,hp:Math.max(0,hp),ratHp:Math.max(0,ratHp),turns,initialDistance,reason:won?'победа':'гибель',events,...(grenadeItem?{grenadeUsed:openingGrenadeItem}:{}),killed:opponents.filter(enemy=>enemy.hp<=0).length};
  };
  if(r.ambushAccuracy&&margin<=0){
    const accuracy=r.accuracy+r.ambushAccuracy;
    const evasion=evasionAtDistance(h,0,hp,h.openingCloseEvasionBonus??0);
    const critical=random.int(1,100)<=(r.criticalChance??3);
    const roll=critical?null:random.int(1,100),hit=critical||hits(roll,accuracy,evasion);
    const armor=(h.armor??0)+(hit?absorbFirstHit(0):0);
    const base=hit?damageRoll(random,r.damageMin,r.damageMax,damageMode):0;
    const damage=hit?incoming(reduceIncoming(damageAfterArmor(base*(1-(h.monsterProtection??0)/100)*(critical?1.5*((1-(national.criticalDamageReductionPercent??0)/100)*(1-(h.criticalProtection??0)/100)):1),armor,random),0),0):0;
    hurt(damage);woundCheck();
    note('атака',{turn:0,actor:r.name,weapon:'Шип из засады',distance,roll,critical,accuracy,evasion,hit,base,armor,damage,heroHp:Math.max(0,hp),ratHp});
    if(hp<=0)return finish(0);
  }
  heroRoll=random.int(1,20);ratRoll=random.int(1,20);
  heroFirst=heroTurn=ambush||heroRoll+h.initiative>=ratRoll+r.initiative;
  note('инициатива',{enemy:r.name??'крыса',heroRoll,heroBonus:h.initiative,ratRoll,ratBonus:r.initiative,first:heroTurn?'герой':(r.name??'крыса')});
  const throwGrenade=(turn,isExtra=false)=>{
    grenadeItem=pendingGrenade;if(!isExtra)openingGrenadeItem||=grenadeItem;
    grenadeTurn=turn;
    recordGrenade(h,grenadeItem);const {min,max,dodgeDc,damageType='thermal'}=grenadeSpec(h,grenadeItem,ITEMS[grenadeItem]);
    const selfChance=h.grenadeSelfChance??national.grenadeSelfChance??5;const underfoot=damageType!=='radiation'&&(selfChance%1?random.int(1,10000)<=selfChance*100:random.int(1,100)<=selfChance),strong=random.int(1,100)<=10+(h.grenadeStrongBonus??0);
    const base=random.int(min,max)+(ITEMS[grenadeItem].intelligenceMultiplier??0)*h.intelligence+(national.grenadeDamage??0)+(damageType==='thermal'?national.thermalDamage??0:0)+berserkDamage;
    burningHero=underfoot;
    const targets=applyBlast(base*(strong&&damageType!=='radiation'?1.5:1),dodgeDc,underfoot,turn,strong?1.5:1,damageType);
    note('граната',{turn,distance,base,underfoot,strong,targets,grenadeItem,damageType});
  };
  if(pendingGrenade&&canThrowGrenade(initialDistance,h.strength,h.grenadeRange??0)){
    throwGrenade(0);
    if(hp<=0||!groupAlive())return finish(0);
  }
  h.demoOwnTurns=0;let reloading=false,reloadWeapon=null;
  const sniperShots=h.sniperAmbushShots??{},sniperTargets=new Set(),saboteurState={saboteurMeleeHit:r.saboteurOpeningHit};
  if(ambush)h.sniperAmbushShots=sniperShots;else delete h.sniperAmbushShots;
  const main=h.weapons?h.weapons.main:{type:h.weaponType??'melee',min:h.weaponMin,max:h.weaponMax,bonus:h.weaponBonus??0};
  const inRange=(weapon,distance)=>weapon?.type==='ranged'&&distance<=weaponMaxDistance(h,weapon);
  const counterAttack=turn=>{
    const weapon=reloading&&reloadWeapon===main?main?.bayonet:main;if(!weapon||weapon.flame||(weapon.usesHeavyAmmo&&!(h.heavyAmmo>0)))return;
    counterUsed=true;if(weapon.reloadMain){{const base=weapon.quickReloadBase??weapon;base.reloadCycleShots=(base.reloadCycleShots??0)+1;if(base.reloadCycleShots>=(base.reloadCycle??1)){base.reloadCycleShots=0;reloading=true;reloadWeapon=base;}}}
    const count=weapon.shots?weapon.shots+(h.burstBonus??0):1;
    for(let attack=1;attack<=count&&ratHp>0;attack++){
      if(weapon.usesHeavyAmmo){if(!(h.heavyAmmo>0))break;h.heavyAmmo--;}
      const stats=heroAttackStats(h,weapon,0,{targetHasWoundedHero:r.hurtHero,battleDamageBonus:berserkDamage,firstRanged,correctionBonus:correctionFor(weapon),focusDamageBonus:focusFor(weapon),hp});
      const accuracy=stats.accuracy+(woundBonus?national.battleWoundAccuracy:0)+(firstMelee&&weapon.type==='melee'?(national.firstMeleeAccuracy??0):0);
      if(weapon.type==='melee')firstMelee=false;if(weapon.type==='ranged')firstRanged=false;
      const criticalRoll=random.int(1,100),critical=criticalRoll<=(h.criticalChance??5)+(weapon.criticalBonus??0)+meleeCriticalBonus(h,weapon),roll=critical?null:random.int(1,100),evasion=r.evasion-(r.saboteurTrip?10:0),hit=critical||hits(roll,accuracy,evasion);
      const armor=weapon.piercing?0:(r.armor+(r.rageTurns>0?20:0))*(weapon.armorFactor??1),components=[];let base=0,damage=0;
      if(hit)for(let i=0;i<(weapon.damageRolls??1);i++){const raw=damageRoll(random,weapon.min,weapon.max,damageMode);base+=raw;const dealt=damageAfterArmor((raw+stats.bonus-stats.damagePenalty)*stats.damageMultiplier*(critical?meleeCriticalMultiplier(h,weapon):1),armor,random);components.push(dealt);damage+=dealt;}
      if(hit)saboteurFirstMeleeHit(h,saboteurState,r,weapon);
      ratHp-=damage;note('атака',{counter:true,turn,attack,actor:'герой',targetName:r.name??'крыса',slot:'main',weapon:weapon.item??weapon.type,distance:0,criticalRoll,critical,roll,accuracy,evasion,hit,base,bonus:stats.bonus,damagePenalty:stats.damagePenalty,damagePenaltyPercent:stats.damagePenaltyPercent,armor,damage,components,heroHp:Math.max(0,hp),ratHp:Math.max(0,ratHp)});
      if(hit)triggerRage(turn);
    }
  };
  for(let turn=1;turn<=config.trial.combatTurnLimit;turn++) {
    const applyAfterTurn=heroTurn&&delayedDamage>0;
    if(heroTurn)enemyIndex=heroTargetIndex();
    else if(opponents[enemyIndex].hp<=0)enemyIndex=opponents.findIndex(enemy=>enemy.hp>0);
    r=opponents[enemyIndex];
    ratHp=r.hp;
    distance=r.distance;
    if(heroTurn&&pendingGrenade&&!grenadeItem&&canThrowGrenade(distance,h.strength,h.grenadeRange??0)){
      throwGrenade(turn);
      if(hp<=0||!groupAlive())return finish(turn);
      enemyIndex=heroTargetIndex();
      r=opponents[enemyIndex];ratHp=r.hp;distance=r.distance;
    }
    let extraGrenadeTurn=false;
    if(heroTurn&&!ambush&&h.demoExtra){h.demoOwnTurns=(h.demoOwnTurns??0)+1;if(h.demoOwnTurns%2===0&&canThrowGrenade(distance,h.strength,h.grenadeRange??0)){const supply=Object.entries(GRENADE_FIELDS).find(([,key])=>(treatment?.[key]??0)>Number(GRENADE_FIELDS[openingGrenadeItem]===key));if(supply){const [item,key]=supply;treatment[key]--;pendingGrenade=item;throwGrenade(turn,true);extraGrenadeTurn=true;if(hp<=0||!groupAlive())return finish(turn);}}}
    if(turn===grenadeTurn+2&&grenadeItem==='molotov'){
      const {min,max,dodgeDc}=grenadeSpec(h,'molotov',ITEMS.molotov);
      const targets=applyBlast(random.int(min,max)+(national.grenadeDamage??0)+(national.thermalDamage??0)+berserkDamage,dodgeDc,burningHero,turn);
      note('огонь Молотова',{turn,targets});
      if(hp<=0||!groupAlive())return finish(turn);
      if(ratHp<=0){
        enemyIndex=heroTurn?heroTargetIndex():opponents.findIndex(enemy=>enemy.hp>0);
        r=opponents[enemyIndex];ratHp=r.hp;distance=r.distance;
      }
    }
    if(heroTurn&&!ambush&&h.darkGrasp&&!darkGraspUsed){
      darkGraspUsed=true;
      const base=random.int(20,80)*h.perception;
      const target=blast(r.name??'крыса',r.agility??r.stealth,r.thermalArmor??0,base,14);
      if(r.halfThermalDamage)target.damage*=.5;
      r.hp-=target.damage;ratHp=r.hp;triggerRage(turn);
      note('тёмная хватка',{turn,base,perception:h.perception,targets:[target]});
      if(!groupAlive())return finish(turn);
      enemyIndex=heroTargetIndex();r=opponents[enemyIndex];ratHp=r.hp;distance=r.distance;
    }
    if(heroTurn&&!ambush&&h.regeneration&&hp>0&&hp<h.maxHp){const healing=Math.min(h.regeneration,h.maxHp-hp);hp+=healing;perkHealing+=healing;note('регенерация',{turn,healing,hp});}
    if(heroTurn&&!ambush&&!firstOwnTurnDone&&h.tauntFirstTurn){r.accuracy+=10;r.evasion-=20;note('жаргон',{turn,target:r.name});}
    const appliedArmHit=r.saboteurArmHit,appliedTrip=r.saboteurTrip;
    if(r.flying)distance=Math.max(1,distance);
    if(!heroTurn)r.attackTurns=(r.attackTurns??0)+1;
    const previousDistance=distance;
    const rushDistance=heroTurn&&!r.flying&&!ambush&&!firstOwnTurnDone&&!reloading?saboteurRushDistance(h,distance,main,h.weapons?.ranged):null;
    const rushAttack=rushDistance!==null&&previousDistance===1;
    if(rushDistance!==null){
      distance=Math.max(r.flying?1:0,rushDistance);
      note('сближение',{turn,actor:'герой',targetName:r.name,distance});
    }
    const rush=!heroTurn&&distance===1?r.rush:null;
    const reloadTurn=heroTurn&&reloading;
    let weapon=distance===0?(main??h.weapons?.ranged):inRange(main,distance)?main:h.weapons?.ranged;
    if(ambush)weapon=inRange(main,distance)?main:h.weapons?.ranged;
    const heavy=h.weapons?.ranged;
    if(heavy?.usesHeavyAmmo&&h.heavyAmmo>0&&inRange(heavy,distance))weapon=heavy;
    if(weapon?.usesHeavyAmmo&&!(h.heavyAmmo>0))weapon=weapon===main&&!heavy?.usesHeavyAmmo&&(distance===0||inRange(heavy,distance))?heavy:null;
    if(rushAttack)weapon={...(main?.type==='melee'?main:h.weapons.ranged),saboteurRush:true};
    const skipsTurn=heroTurn?Boolean(h.beetleSkip):r.skipNextTurn;if(heroTurn&&skipsTurn)h.beetleSkip=false;
    if(skipsTurn){
      if(!heroTurn)r.skipNextTurn=false;
      note('пропуск хода',{turn,actor:heroTurn?'герой':r.name,reason:'Оглушение'});
    }
    if(reloadTurn){
      reloading=false;
      const target=reloadWeapon??main;reloadWeapon=null;weapon=h.professionPerks?.includes('sniper-reload')&&inRange(target,distance)?{...target,quickReloadShot:true,quickReloadBase:target,accuracyBonus:(target.accuracyBonus??0)-15}:distance===0?target.bayonet:null;
      note('перезарядка',{turn,distance,weapon:target.item});
    }
    const openingTurn=heroTurn&&!ambush&&!h.openingExtraAttackSpent;
    if(openingTurn)h.openingExtraAttackSpent=true;
    if(heroTurn&&!ambush&&!skipsTurn&&r.flying&&config.mission?.escapeFlying&&!Object.values(h.weapons??{}).some(w=>w?.type==='ranged'&&weaponMaxDistance(h,w)>=1&&(!w.usesHeavyAmmo||h.heavyAmmo>0))){
      const roll=random.int(1,20),bonus=h.agility+(h.agilityCheckBonus??0)-(h.checkPenalty??0),success=roll+bonus>16;
      note('событие отряда',{text:'Побег от Горбули: Ловкость '+roll+' + '+bonus+' против 16 — '+(success?'успех, возвращение без награды':'провал')+'.'});
      if(success)return {...finish(turn),won:false,escaped:true,reason:'побег'};
      // A failed escape consumes this turn; the enemies retain their turns.
      r.distance=distance;continue;
    }
    if(rushDistance!==null&&!rushAttack) { /* The rush consumes the turn. */ }
    else if(reloadTurn&&!weapon) { /* The reload consumes the hero's turn. */ }
    else if(heroTurn&&(!weapon||distance>0&&(weapon.type!=='ranged'||!inRange(weapon,distance)))){
      if(!ambush&&distance>0&&(main||h.weapons?.ranged)){
        distance=Math.max(r.flying?1:0,distance-1);
        note('сближение',{turn,actor:'герой',targetName:r.name,distance});
      }else note('ожидание',{turn,actor:'герой',distance,reason:ambush||distance>0?'Нет оружия для этой дистанции':'Нет основного оружия'});
    }
    else if(heroTurn&&!ambush&&weaponJammed(weapon,random))note('заклинило',{turn,weapon:weapon.item});
    else if(skipsTurn||extraGrenadeTurn){}
    else if(heroTurn&&weapon.flame){
      h.heavyAmmo--;
      const targets=[r,...opponents.filter(enemy=>enemy!==r&&enemy.hp>0&&inRange(weapon,enemy.distance))].map(target=>({target,distance:target===r?distance:target.distance}));
      const flameHits=flameAttack(h,weapon,targets,random).map(hit=>{
        const armor=hit.target.thermalArmor??0,damage=damageAfterArmor(hit.raw,armor,random)*(hit.target.halfThermalDamage?.5:1);
        hit.target.hp-=damage;
        return {targetName:hit.target.name,damage,ratHp:Math.max(0,hit.target.hp),dodged:hit.dodged};
      });
      note('огнемёт',{turn,actor:'герой',weapon:weapon.item,heroHp:hp,targets:flameHits});
      ratHp=r.hp;triggerRage(turn);
    }
    else if(!heroTurn&&distance>(r.attackRange??0)&&!rush) { distance--; note('сближение',{turn,actor:r.name??'крыса',distance}); }
    else {
      if(heroTurn&&weapon.reloadMain&&(weapon===main||weapon.reloadEverySlot||weapon.quickReloadShot)){reloading=true;reloadWeapon=weapon.quickReloadBase??weapon;}
      const actor=heroTurn?'герой':(r.name??'крыса');
      const powerSwing=!heroTurn&&r.previousAttackHit?r.powerSwing:null;
      const escortTarget=!heroTurn&&caravan?.hp>0&&r.attackTarget!=='hero';
      let evasion=heroTurn?r.evasion-(r.saboteurTrip?10:0):escortTarget?caravan.evasion:defense(distance);
      let primaryAttacks=heroTurn?heroAttackStats(h,weapon,distance,{ambush}).attacks:(r.doubleStrikeEvery&&r.attackTurns%r.doubleStrikeEvery===0?2:r.attacksPerTurn??1);
      if(openingTurn&&national.openingExtraAttack)primaryAttacks++;
      if(weapon?.quickReloadShot)primaryAttacks=1;
      const offhand=heroTurn&&!ambush&&distance===0&&h.dualWield?h.weapons?.ranged:null;
      const cowboy=heroTurn&&!ambush&&dualPistolsActive(h);const sequence=rushAttack?[weapon]:cowboy?[main,h.weapons.ranged].filter(w=>inRange(w,distance)).flatMap(w=>Array(h.pistolAttacks??1).fill(w)):Array.from({length:primaryAttacks},()=>heroTurn&&offhand?.type==='melee'?[weapon,offhand]:[weapon]).flat();if(cowboy&&openingTurn&&national.openingExtraAttack)sequence.push(weapon);
      const attacks=heroTurn&&weapon.usesHeavyAmmo
        ?Math.min(sequence.length,weapon.shots+(h.burstBonus??0),h.heavyAmmo)
        :sequence.length;
      for(let attack=1;attack<=attacks;attack++){
        if(heroTurn){evasion=r.evasion-(r.saboteurTrip?10:0);weapon=prepareProfessionShot(h,sequence[attack-1],sniperShots);if(weapon.usesHeavyAmmo){if(!(h.heavyAmmo>0))break;h.heavyAmmo--;}}else if(!escortTarget)evasion=defense(distance);
        const attackStats=heroTurn?heroAttackStats(h,weapon,distance,{ambush,targetHasWoundedHero:r.hurtHero,battleDamageBonus:berserkDamage,firstRanged,correctionBonus:correctionFor(weapon),focusDamageBonus:focusFor(weapon),hp}):null;
        const hasOffhandSequence=!rushAttack&&!cowboy&&offhand?.type==='melee';
        const primaryAttack=hasOffhandSequence?(attack%2?(attack+1)/2:0):attack;
        const accuracy=heroTurn?attackStats.accuracy-(rushAttack?10:0)+secondStrikeAccuracy(h,weapon,primaryAttack)+(woundBonus?national.battleWoundAccuracy:0)+(firstMelee&&weapon.type==='melee'?(national.firstMeleeAccuracy??0):0):r.accuracy-(r.distancePenalty??0)*distance-(r.doubleStrikeEvery&&r.attackTurns%r.doubleStrikeEvery===0?15:0)-(severelyWounded(r,ratHp,r.maxHp??config.rat.hp)?20:0)-(r.poisonAccuracy?15:0)-(r.saboteurArmHit?10:0)+(rush?.accuracyBonus??0)-(powerSwing?.accuracyPenalty??0)+(r.rageTriggered?(r.rageTurns>0?10:-10):0);
        const armor=heroTurn?(weapon.piercing?0:weapon.damageType==='thermal'?r.thermalArmor:r.armor):escortTarget?caravan.armor:r.damageType==='thermal'?h.thermalArmor:h.armor;
        const damagePenalty=heroTurn?attackStats.damagePenalty:0;
        if(heroTurn&&weapon.type==='melee')firstMelee=false;if(heroTurn&&weapon.type==='ranged'){firstRanged=false;if(ambush)h.ambushRangedBonusSpent=true;}const criticalRoll=random.int(1,100),critical=criticalRoll<=(heroTurn?(h.criticalChance??5)+(weapon.criticalBonus??0)+meleeCriticalBonus(h,weapon):(r.criticalChance??3));const roll=critical?null:random.int(1,100),hit=critical||hits(roll,accuracy,evasion);
        if(!heroTurn)r.previousAttackHit=hit;
        let base=0,bonus=0,damage=0;
        const components=[];
        const effectiveArmor=armor*(heroTurn?(weapon.armorFactor??1):1)*(heroTurn&&sniperTargets.has(r)&&h.professionPerks?.includes('sniper-weak')?.75:1)+(heroTurn&&!weapon.piercing&&r.rageTurns>0?20:0)+(!heroTurn&&!escortTarget&&hit?absorbFirstHit(turn):0);
        const closeBonus=heroTurn&&distance===0&&firstCloseAttack&&national.firstCloseDamage?random.int(10,40):0;
        if(heroTurn&&distance===0)firstCloseAttack=false;
        const wrestlingThrow=heroTurn&&hit&&distance===0&&national.firstCloseThrow&&!throwUsed;
        if(wrestlingThrow){throwUsed=true;r.skipNextTurn=true;note('бросок с прогиба',{turn,target:r.name});}
        if(hit){
          const sniperHit=heroTurn&&weapon.type==='ranged'&&!sniperShots.firstHit&&h.professionPerks?.includes('sniper-hit');
          if(sniperHit)sniperShots.firstHit=true;
          if(heroTurn)sniperTargets.add(r);
          bonus=heroTurn?attackStats.bonus+(sniperHit?(weapon.weaponClass==='rifle'?20:10):0):(powerSwing?.damageBonus??0)-(r.rageTriggered&&r.rageTurns===0?20:0);
          const rolls=heroTurn&&!wrestlingThrow?(weapon.damageRolls??1):1;
          for(let i=0;i<rolls;i++){
            const raw=wrestlingThrow?random.int(20,60):heroTurn?damageRoll(random,weapon.min,weapon.max,damageMode):damageRoll(random,rush?.min??r.damageMin,rush?.max??r.damageMax,damageMode);
            const dealt=wrestlingThrow?damageAfterArmor(raw+h.strength*10,r.armor??0,random):damageAfterArmor((raw+bonus+(i===0?closeBonus:0)-damagePenalty)*(heroTurn?attackStats.damageMultiplier:1)*(critical?(heroTurn?meleeCriticalMultiplier(h,weapon):1.5):1)*(critical&&!heroTurn&&!escortTarget?1-(national.criticalDamageReductionPercent??0)/100:1)*(heroTurn||escortTarget||r.kind==='bandit'?1:1-(h.monsterProtection??0)/100),effectiveArmor,random)*(heroTurn&&weapon.damageType==='thermal'&&r.halfThermalDamage?.5:1);
            const finalDamage=dealt*(weapon?.damageAfterProtection??1)*(heroTurn&&h.scientistMechanism&&mechanicalEnemy(r)?1.2:1);base+=raw;damage+=finalDamage;components.push(finalDamage);
          }
          if(!heroTurn&&!escortTarget&&r.radiationBite){const dose=Math.max(0,random.int(7,16)-(h.radiationProtection??0));h.biteRadiation=(h.biteRadiation??0)+dose;h.maxHp=Math.max(1,h.maxHp-(h.radiationHpCost??10)*dose);hp=Math.min(hp,h.maxHp);damage=0;if(random.int(1,100)<=20)h.beetleSkip=true;note('событие отряда',{text:'Укус жука: +'+dose+' РАД.'});}
          if(!heroTurn&&!escortTarget){const before=damage;damage=incoming(reduceIncoming(damage,turn),turn);if(before!==damage)for(let i=0;i<components.length;i++)components[i]*=damage/before;}
          if(heroTurn){ratHp-=damage;saboteurFirstMeleeHit(h,saboteurState,r,weapon);if(ratHp>0&&!random.lastArmorAbsorbed&&applyKnifePoison(r,weapon,damage,random))note('яд',{turn,target:r.name??'крыса',boss:Boolean(r.boss)});}else if(escortTarget)caravan.hp=Math.max(0,caravan.hp-damage);else hurt(damage);
        }
        if(hit&&!heroTurn&&!escortTarget){r.hurtHero=true;woundedEvasion=true;berserkDamage=Math.min(national.berserkCap??0,berserkDamage+(national.berserkOnHit??0));}woundCheck();note('атака',{turn,attack,actor,...(escortTarget?{target:'караван',caravanHp:caravan.hp}:{}),...(heroTurn?{targetName:r.name??'крыса',slot:weapon===h.weapons?.ranged?'ranged':'main'}:{}),weapon:heroTurn?(weapon.item??weapon.type):(rush?'Рывок':powerSwing?'Мощный замах':r.attackName??'укус'),...(heroTurn&&weapon.isBayonet?{bayonet:true}:{}),distance,ricochet:!hit&&!heroTurn&&hits(roll,accuracy,evasion-(h.ricochet??0)),piercing:heroTurn&&(weapon.piercing||(weapon.armorFactor??1)<1),roll,criticalRoll,critical,accuracy,evasion,hit,base,bonus,damagePenalty,damagePenaltyPercent:attackStats?.damagePenaltyPercent??0,armor:effectiveArmor,damage,...(components.length>1?{components}:{}),heroHp:Math.max(0,hp),ratHp:Math.max(0,ratHp)});
        if(!heroTurn&&!escortTarget&&h.emergencyHeal&&!h.emergencyHealUsed&&hp<h.maxHp*.3){h.emergencyHealUsed=true;const before=Math.max(0,hp),amount=nationalityHealing(h,30+7*h.strength);hp=Math.min(h.maxHp,before+amount);perkHealing+=hp-before;note('живучий уб',{turn,healed:hp-before,hp,rescued:before===0});}
        if(hit&&!heroTurn&&!escortTarget){
          const auto=applyAutoStimulator(config,random,hp,treatment);
          if(auto){hp=auto.hp;perkHealing+=auto.healed;note('авто-стимулятор',auto);}
        }
        if(hit&&!heroTurn&&!escortTarget&&(distance===0||rush)&&h.thorns){
          const reflected=random.int(h.thorns.min,h.thorns.max);
          ratHp-=reflected;
          note('шипы',{turn,enemy:r.name??'крыса',damage:reflected});
        }
        if(heroTurn&&hit)triggerRage(turn);if(!heroTurn&&!hit&&!escortTarget&&distance===0&&hp>0&&ratHp>0&&national.counterOnMiss&&!counterUsed)counterAttack(turn);
        if(hp<=0||(!heroTurn&&ratHp<=0)||(ratHp<=0&&!weapon?.shots)) break;
      }
    }
    if(ambush)return {hp:Math.max(0,ratHp),events,saboteurOpeningHit:saboteurState.saboteurMeleeHit,saboteurArmHit:r.saboteurArmHit,saboteurTrip:r.saboteurTrip};
    if(applyAfterTurn)applyDelayed(turn);
    if(rush&&!skipsTurn){distance=0;note('сближение',{turn,actor:r.name,distance});}
    r.hp=ratHp;
    r.distance=distance;
    if(!heroTurn){finishSaboteurDebuffs(r,appliedArmHit,appliedTrip);delete r.poisonAccuracy;}
    if(heroTurn&&!ambush&&!firstOwnTurnDone){firstOwnTurnDone=true;if(h.quickRetreat&&distance===0&&hp>0&&groupAlive()){for(const enemy of opponents)if(enemy.hp>0)enemy.distance=Math.max(enemy.distance,Math.min(3,enemy.distance+1));distance=r.distance;note('шустрый',{turn,distance:1});}}
    if(!groupAlive()||hp<=0)return finish(turn);
    const nextEnemy=heroTurn?-1:opponents.findIndex((enemy,index)=>index>enemyIndex&&enemy.hp>0);if(!heroTurn&&nextEnemy<0)enemyWaveDone=true;
    const caravanTurn=heroFirst?!heroTurn&&nextEnemy<0:heroTurn;
    if(caravan?.hp>0&&caravanTurn){
      const target=opponents.find(enemy=>enemy.hp>0&&enemy.attackTarget==='caravan')??opponents.find(enemy=>enemy.hp>0);
      const roll=random.int(1,100),accuracy=caravan.accuracy-15*target.distance,evasion=target.evasion-(target.saboteurTrip?10:0),hit=hits(roll,accuracy,evasion);
      const damage=hit?damageAfterArmor(damageRoll(random,ITEMS.ashot.min,ITEMS.ashot.max,damageMode),target.armor,random):0;
      target.hp-=damage;
      ratHp=r.hp;
      note('атака',{turn,actor:'Караванщик',weapon:'ashot',roll,accuracy,evasion,hit,damage,heroHp:hp,ratHp:Math.max(0,target.hp),caravanHp:caravan.hp,targetName:target.name});
      if(!groupAlive())return finish(turn);
    }
    if(!heroTurn&&r.rageTurns>0&&--r.rageTurns===0)note('усталость вожака',{turn});
    if(enemies&&!heroTurn){
      const next=opponents.findIndex((enemy,index)=>index>enemyIndex&&enemy.hp>0);
      if(next>=0){enemyIndex=next;continue;}
    }
    heroTurn=!heroTurn;
    if(!heroTurn)enemyIndex=opponents.findIndex(enemy=>enemy.hp>0);
  }
  applyDelayed(config.trial.combatTurnLimit);
  return {won:false,damageTaken,minimumHp,perkHealing,hp:Math.max(0,hp),ratHp,turns:config.trial.combatTurnLimit,initialDistance,reason:'лимит',events};
}
export function bandageHeal(config,random,hp,item='bandage') {
  if(item==='doctorKit')doctorKitCure(config.hero);
  const roll=item==='doctorKit'?random.int(40,100):item==='medicKit'?random.int(30,80):item==='dressingKit'?random.int(20,50):random.int(10,30),raw=nationalityHealing(config.hero,roll+10*config.hero.perception+(config.hero.medicineBonus??0)+(config.hero.postBattleMedicineBonus??0),true);
  return {hp:Math.min(config.hero.maxHp,hp+raw),roll,raw,healed:Math.min(config.hero.maxHp-hp,raw)};
}
// Explicit player action after a living return; not part of automatic batch strategies.
export function applyAutoStimulator(config,random,hp,supplies){
 const hero=config.hero;
 if(!supplies||!hero.autoStimulator||supplies.autoStimulatorUsed||hp<=0||hp>=hero.maxHp*.5)return null;
 const items=[['doctorKit','doctorKits'],['medicKit','medicKits'],['dressingKit','dressingKits'],['bandage','bandages']];
 const next=items.find(([,key])=>supplies[key]>0);
 if(!next)return null;
 const [item,key]=next;
 const heal=bandageHeal(config,random,hp,item);
 supplies[key]--;
 supplies.autoStimulatorUsed=true;
 return {...heal,item,remaining:supplies[key]};
}
export function useBandageAfterExpedition(config,random,result) {
  if(!result.alive)return {applied:false,reason:'Герой погиб',result};
  if(result.hp>=config.hero.maxHp)return {applied:false,reason:'Здоровье полное',result};
  if(!(result.bandagesRemaining>0))return {applied:false,reason:'Нет оставшихся бинтов',result};
  const heal=bandageHeal(config,random,result.hp);
  const updated={...result,hp:heal.hp,bandagesRemaining:result.bandagesRemaining-1,bandagesUsed:(result.bandagesUsed??0)+1,healed:(result.healed??0)+heal.healed,events:[...(result.events??[]),{type:'бинт после вылазки',...heal,remaining:result.bandagesRemaining-1}]};
  return {applied:true,result:updated};
}
export function expedition(config,random,{hp=config.hero.maxHp,trace=false,damageMode=config.trial.damageMode,bandages=0,dressingKits=0,doctorKits=0,medicKits=0,grenades=0,molotovs=0,tinGrenades=0,lu216Grenades=0,radioactiveGrenades=0,dynamites=0,caravan=null,searchRoute=null}={}) {
  if(!Number.isInteger(bandages)||bandages<0)throw new Error('Bandages must be a non-negative integer');
  const initialBandages=bandages,initialKits=dressingKits,initialMedicKits=medicKits,initialGrenades=grenades,initialMolotovs=molotovs,initialTinGrenades=tinGrenades;let bandagesUsed=0,healed=0;
  const treatment={};
 const m=config.mission,events=[],battles=[],loot=Object.fromEntries(config.loot.map(x=>[x.id,0]));
  let found=m.fixedEncounters??0,killed=0,lootSuccesses=0,extraXp=0;
  let firstEnemy=config.rat;
  let routeMoney=0;
  if(m.ambushDc!=null){
    const {roll,bonus,success}=perceptionCheck(config.hero,random,config.hero.perception+(config.hero.perceptionCheckBonus??0)+(config.hero.detectionBonus??0)+(config.hero.nationality?.detectionBonus??0)-(config.hero.checkPenalty??0),m.ambushDc,{events,trace});
    if(trace)events.push({type:'засада',roll,bonus,dc:m.ambushDc,success});
    if(success){
      const opening=battle(config,random,hp,{trace,damageMode,ambush:true});
      firstEnemy={...firstEnemy,hp:opening.hp,saboteurOpeningHit:opening.saboteurOpeningHit,saboteurArmHit:opening.saboteurArmHit,saboteurTrip:opening.saboteurTrip};
      if(trace)events.push(...opening.events.filter(e=>e.type==='атака'||e.type==='ожидание'||e.type==='соколиный глаз').map(e=>({...e,ambush:true})));
    }
    const reinforcements=firstEnemy.hp>0?random.int(1,m.maxReinforcements??3):0;
    found=1+reinforcements;
    if(trace&&reinforcements)events.push({type:'подкрепление',count:reinforcements});
    if(firstEnemy.hp===0){
      killed=1;
      extraXp+=m.ambushKillXp??0;
    }
  }
  for(let i=0;i<m.searches;i++) { const {roll,bonus,success}=perceptionCheck(config.hero,random,config.hero.perception+(config.hero.perceptionCheckBonus??0)+(config.hero.detectionBonus??0)+(config.hero.nationality?.detectionBonus??0)-(config.hero.checkPenalty??0),m.searchDc,{events,trace}); found+=Number(success); if(trace) events.push({type:m.lootPerKill?'поиск противника':'поиск крыс',check:i+1,roll,bonus,dc:m.searchDc,success}); }
  const scoutCount=found;
  if(m.finalEnemy)found++;
  for(let i=killed;i<(m.segments??found);i++) {
    let encounterEnemies=m.encounterGroups?.[i]??null;
    if(searchRoute){
      const stage=searchRoute[i];
      if(trace)events.push({type:'поверхность',text:stage.text});
      if(random.int(1,100)>stage.attackChance){
        routeMoney+=searchRouteLoot(config.hero,random,stage.finds,loot,events,trace);
        continue;
      }
      encounterEnemies=stage.enemies(random);
      found+=encounterEnemies.length;
    }
    if(caravan){
      const attacked=random.int(1,100)<=m.attackChances[i];
      if(trace)events.push({type:'участок каравана',segment:i+1,attacked});
      if(!attacked){
        const {roll,bonus,total}=perceptionCheck(config.hero,random,config.hero.perception+(config.hero.perceptionCheckBonus??0)+(config.hero.lootBonus??0)+(config.hero.nationality?.lootBonus??0)-(config.hero.checkPenalty??0),8,{events,trace}),drops=[];
        if(total>8){if(random.int(1,100)<=70)drops.push(...Array(random.int(1,2)).fill('cloth'));else drops.push('emptyBottle');}
        if(total>13){if(random.int(1,100)<=70)drops.push(...Array(random.int(2,4)).fill('metal'));else drops.push('pipe');}
        if(total>18)drops.push('rareMushrooms');
        for(const id of drops)loot[id]=(loot[id]??0)+1;
        if(trace)events.push({type:'обыск каравана',roll,bonus,drops});
        continue;
      }
      const count=random.int(1,2);
      encounterEnemies=Array.from({length:count},(_,index)=>({...config.rat,attackTarget:count===2&&index===0?'hero':'caravan'}));
      found+=count;
      if(trace)events.push({type:'упыри каравана',count});
    }
    const canThrow=m.grenadePolicy!=='first-and-final'||i===0||m.finalEnemy&&i===scoutCount;
    const grenade=!canThrow?false:radioactiveGrenades>0?'radioactiveGrenade':dynamites>0?'dynamite':lu216Grenades>0?'lu216':tinGrenades>0?'tinGrenade':grenades>0?'pipeGrenade':molotovs>0?'molotov':false;
    const enemy=m.finalEnemy&&i===scoutCount?m.finalEnemy:i===0?firstEnemy:config.rat;
    if(trace&&enemy===m.finalEnemy)events.push({type:'появление вожака'});
    Object.assign(treatment,{bandages,dressingKits,doctorKits,medicKits,grenades,molotovs,tinGrenades,lu216Grenades,radioactiveGrenades,dynamites});
    const result=battle({...config,rat:enemy},random,hp,{trace,damageMode,grenade,caravan,enemies:encounterEnemies,treatment});
    ({grenades,molotovs,tinGrenades,lu216Grenades,radioactiveGrenades,dynamites}=treatment);
  if(result.grenadeUsed==='pipeGrenade')grenades--;
    if(result.grenadeUsed==='molotov')molotovs--;
    if(result.grenadeUsed==='tinGrenade')tinGrenades--;
    if(result.grenadeUsed==='lu216')lu216Grenades--;
    if(result.grenadeUsed==='radioactiveGrenade')radioactiveGrenades--;if(result.grenadeUsed==='dynamite')dynamites--;
    bandagesUsed+=bandages-treatment.bandages;
    ({bandages,dressingKits,doctorKits,medicKits}=treatment);
    hp=result.hp;healed+=result.perkHealing??0; battles.push(result);
    if(trace) events.push({type:'бой',number:i+1,...result});
    if(result.escaped)return {alive:true,escaped:true,hp,found,killed:0,lootSuccesses:0,loot:{},money:0,xp:0,battles,events,initialBandages,bandagesUsed,bandagesRemaining:bandages,dressingKitsRemaining:dressingKits,doctorKitsRemaining:doctorKits,medicKitsRemaining:medicKits,grenadesRemaining:grenades,molotovsRemaining:molotovs,tinGrenadesRemaining:tinGrenades,lu216GrenadesRemaining:lu216Grenades,radioactiveGrenadesRemaining:radioactiveGrenades,dynamitesRemaining:dynamites,healed};
    if(!result.won) return {alive:false,hp,found,killed,lootSuccesses:0,loot,xp:0,battles,events,initialBandages,bandagesUsed,bandagesLost:bandages,bandagesRemaining:0,healed,...(initialKits?{dressingKitsRemaining:0}:{}),doctorKitsRemaining:doctorKits,...(initialMedicKits?{medicKitsRemaining:0}:{}),...(initialGrenades?{grenadesRemaining:0}:{}),...(initialMolotovs?{molotovsRemaining:0}:{}),...(initialTinGrenades?{tinGrenadesRemaining:0}:{})};
    killed+=encounterEnemies?result.killed:1;
    if(config.hero.scientistMechanism)extraXp+=(encounterEnemies?encounterEnemies.filter(mechanicalEnemy).length:Number(mechanicalEnemy(enemy)))*(m.killXp??0)*.2;
    const maxHp=config.hero.maxHp;
    if(config.hero.selfHealAfterBattle&&bandages===0&&dressingKits===0&&medicKits===0&&doctorKits===0&&hp<maxHp){
      const amount=Math.min(maxHp-hp,nationalityHealing(config.hero,config.hero.selfHealAfterBattle));
      hp+=amount;healed+=amount;
      if(trace)events.push({type:'твёрдый орешек',healed:amount});
    }
    const lightlyWounded=hp<maxHp&&hp>maxHp*.9;
    if(i<found-1&&lightlyWounded&&trace)events.push({type:'лёгкая рана',afterBattle:i+1});
    const healCaravan=caravan?.hp>0&&caravan.hp<=caravan.maxHp*.9;
    for(let treatment=0;treatment<(config.hero.medicDoubleHeal?2:1)&&(bandages>0||dressingKits>0||medicKits>0||doctorKits>0);treatment++){
      if(treatment===0?!(healCaravan||i<(m.segments??found)-1&&hp<=maxHp*.9||config.hero.medicDoubleHeal&&hp<=maxHp*.9):hp>=maxHp)break;
      const item=doctorKits>0?'doctorKit':medicKits>0?'medicKit':dressingKits>0?'dressingKit':'bandage';
      const treatEscort=healCaravan&&treatment===0;
      const heal=treatEscort?bandageHeal({...config,hero:{...config.hero,maxHp:caravan.maxHp}},random,caravan.hp,item):bandageHeal(config,random,hp,item);
      if(treatEscort)caravan.hp=heal.hp;else {hp=heal.hp;healed+=heal.healed;}
      if(item==='bandage'){bandages--;bandagesUsed++;}else if(item==='dressingKit')dressingKits--;else if(item==='doctorKit')doctorKits--;else medicKits--;
      if(trace)events.push({type:'бинт между боями',afterBattle:i+1,...(treatEscort?{target:'караван'}:{}),...heal,remaining:item==='bandage'?bandages:item==='dressingKit'?dressingKits:item==='doctorKit'?doctorKits:medicKits,...(item!=='bandage'?{item}:{})});
    }
  }
  for(let i=0;i<found-Number(Boolean(m.finalEnemy))&&config.loot.length;i++) {
    const baseBonus=config.hero.perception+(config.hero.perceptionCheckBonus??0)+(config.hero.lootBonus??0)+(config.hero.nationality?.lootBonus??0)-(config.hero.checkPenalty??0);const {roll,bonus,success}=m.lootPerKill?{roll:null,bonus:baseBonus,success:true}:perceptionCheck(config.hero,random,baseBonus,m.lootDc,{events,trace});
    const drops=[];
    if(success) { lootSuccesses++; for(const item of config.loot) { const itemRoll=random.int(1,100),dropped=itemRoll<=item.chance; if(dropped) loot[item.id]++; drops.push({item:item.name??ITEMS[item.id].name,roll:itemRoll,chance:item.chance,dropped}); } }
    if(trace) events.push({type:m.lootPerKill?'добыча противника':'поиск добычи',check:i+1,roll,bonus,dc:m.lootDc??null,success,drops});
  }
  if(m.finds){
    const {roll,bonus}=perceptionCheck(config.hero,random,config.hero.perception+(config.hero.perceptionCheckBonus??0)+(config.hero.lootBonus??0)+(config.hero.nationality?.lootBonus??0)-(config.hero.checkPenalty??0),Math.min(...m.finds.map(f=>f.dc)),{events,trace});
    const drops=m.finds.map(find=>{
      const {dc,xp}=find,dropped=roll+bonus>dc;let id=find.id,qty=0;
      if(dropped){if(find.alternateId&&random.int(1,100)>find.primaryChance)id=find.alternateId;qty=find.minQty!=null?random.int(find.minQty,find.maxQty??find.minQty):1;loot[id]=(loot[id]??0)+qty;extraXp+=xp??0;}
      return {item:ITEMS[id].name,dc,dropped,qty};
    });
    if(trace)events.push({type:'обыск Технопарка',roll,bonus,drops});
  }
  if(searchRoute){
    const finalStage=searchRoute.at(-1);
    routeMoney+=searchRouteLoot(config.hero,random,finalStage.finds,loot,events,trace);
  }
  const regularKills=killed-Number(Boolean(m.finalEnemy));
  return {alive:true,lu216GrenadesRemaining:lu216Grenades,radioactiveGrenadesRemaining:radioactiveGrenades,dynamitesRemaining:dynamites,hp,found,killed,lootSuccesses,loot,...(searchRoute?{money:routeMoney}:{}),...(caravan?{caravanHp:caravan.hp,caravanMaxHp:caravan.maxHp,money:Math.round(300*caravan.hp/caravan.maxHp)}:{}),xp:extraXp+(caravan&&caravan.hp===0?10:m.baseXp)+m.findXp*found+m.killXp*regularKills+m.lootXp*lootSuccesses,battles,events,initialBandages,bandagesUsed,bandagesLost:0,bandagesRemaining:bandages,healed,...(initialKits?{dressingKitsRemaining:dressingKits}:{}),doctorKitsRemaining:doctorKits,...(initialMedicKits?{medicKitsRemaining:medicKits}:{}),...(initialGrenades?{grenadesRemaining:grenades}:{}),...(initialMolotovs?{molotovsRemaining:molotovs}:{}),...(initialTinGrenades?{tinGrenadesRemaining:tinGrenades}:{})};
}
function searchRouteLoot(hero,random,finds,loot,events,trace){
 const searchBonus=hero.perception+(hero.perceptionCheckBonus??0)+(hero.lootBonus??0)+(hero.nationality?.lootBonus??0)-(hero.checkPenalty??0);
 const {roll,bonus,total}=perceptionCheck(hero,random,searchBonus,finds[0].dc,{events,trace});
 const drops=[];
 let money=0;
 for(const {dc,id,min,max} of finds){
  if(total<=dc)continue;
  if(id==='intactBook'&&random.int(1,100)>50)continue;
  const qty=min==null?1:random.int(min,max);
  if(id){loot[id]=(loot[id]??0)+qty;drops.push(ITEMS[id].name+' ×'+qty);}
  else {money+=qty*10;drops.push(qty+' А');}
 }
 if(trace)events.push({type:'поверхность',text:'Поиск ценного '+roll+' + '+bonus+'. '+(drops.join(', ')||'Ничего не найдено')+'.'});
 return money;
}
export function lostCaravanExpedition(config,random,options){
 const route=LOST_CARAVAN;
 const enemyGroups=[
  rolls=>Array(rolls.int(1,2)).fill(CARAVAN.enemy),
  ()=>[CARAVAN.enemy,PATROL.enemy],
  ()=>[CARAVAN.enemy,GHOUL_LEADER]
 ];
 const searchRoute=route.stages.map((stage,index)=>({...stage,enemies:enemyGroups[index]}));
 const mission={segments:searchRoute.length,baseXp:route.baseXp,killXp:route.killXp,findXp:0,lootXp:0,lootPerKill:true};
 const result=expedition({...config,rat:CARAVAN.enemy,mission,loot:CARAVAN.loot},random,{...options,searchRoute});
 if(!result.alive)return result;
 result.xp+=route.leaderXp-route.killXp;
 for(const [id,qty] of Object.entries(route.cargo))result.loot[id]=(result.loot[id]??0)+qty;
 if(random.int(1,100)<=route.planChance)result.loot.weaponUpgradePlan=1;
 if(options.trace)result.events.push({type:'поверхность',text:'В уцелевшем ящике — бронепластины, металлические части и электронные запчасти.'});
 return result;
}
export function zilTunnelsExpedition(config,random,options){
 const routeRoll=random.int(1,100);
 const spiders=routeRoll<=40;
 const bandits=routeRoll>40&&routeRoll<=80;
 const route=spiders?'spiders':bandits?'bandits':'quiet';
 const enemy=spiders?ZIL_TUNNELS.spider:ZIL_TUNNELS.bandits[0];
 const mission={
  fixedEncounters:spiders?2:bandits?1:0,
  encounterGroups:bandits?[ZIL_TUNNELS.bandits]:undefined,
  baseXp:ZIL_TUNNELS.baseXp+(route==='quiet'?4:0),
  killXp:spiders?6:8, findXp:0, lootXp:0, lootPerKill:true
 };
 const result=expedition({
  ...config,rat:enemy,mission,
  loot:spiders?[{id:'acid',chance:65},{id:'hardChitinPlates',chance:10}]:[]
 },random,options);
 const text=spiders?'Из-за дрезины выползают два кислотных паука.':bandits?'У служебного склада засада: стрелок прикрывает бандита с монтировкой.':'Тоннель пуст. Герой находит обход к складу через служебную дверь.';
 result.events.unshift({type:'поверхность',text});
 result.route=route;
 const external=random.int(2,5);result.locationRadiation=external;result.radiation=result.alive?Math.max(0,(config.hero.halveRadiation?Math.ceil(external/(2*config.hero.halveRadiation)):external)-(config.hero.radiationProtection??0)):0;
 if(bandits)result.found=2;
 if(!result.alive)return result;
 result.money=ZIL_TUNNELS.returnMoney+(bandits?250:0);
 if(bandits)result.loot={armorPlates:1,metalParts:1};
 if(route==='quiet')result.loot={medicKit:1,metalParts:1};
 return result;
}
export const lootValue = (config,loot) => loot.metal*config.prices.metal+loot.meat*config.prices.meat+loot.tooth*config.prices.tooth;
export function preparedJourney(config,random,{stock=0,sellLoot=false,jacketCost=10}={}) {
  let money=config.trial.startingMoneyAfterHire-jacketCost,hp=config.hero.maxHp,xp=0,bandages=0;
  let missions=0,rests=0,deaths=0,purchased=0,used=0,lost=0,healingCost=0,sales=0,seconds=0;
  let stopReason='level2';
  while(xp<100&&missions<100) {
    if(hp===0){if(money<config.trial.reviveCost){stopReason='revive';break;}money-=config.trial.reviveCost;healingCost+=config.trial.reviveCost;hp=config.hero.maxHp;}
    while(hp<config.hero.maxHp&&money>=config.trial.restCost){money-=config.trial.restCost;healingCost+=config.trial.restCost;rests++;seconds+=config.trial.restSeconds;hp=rest(config,hp);}
    if(hp<config.hero.maxHp){stopReason='rest';break;}
    const needed=stock-bandages,cost=needed*config.prices.bandage;
    if(money<cost){stopReason='bandages';break;}
    money-=cost;purchased+=needed;bandages=stock;
    const e=expedition(config,random,{hp,bandages});missions++;seconds+=config.mission.seconds;
    used+=e.bandagesUsed;lost+=e.bandagesLost;bandages=e.bandagesRemaining;xp+=e.xp;hp=e.alive?e.hp:0;
    if(!e.alive)deaths++;
    if(sellLoot){const revenue=lootValue(config,e.loot);money+=revenue;sales+=revenue;}
  }
  if(missions===100&&xp<100)stopReason='safety-limit';
  return {reached:xp>=100,stopReason,missions,rests,deaths,purchased,used,lost,bandages,money,hp,xp,healingCost,sales,seconds,spent:jacketCost+purchased*config.prices.bandage+healingCost};
}
export function rest(config,hp) { const healed=.2*config.hero.maxHp+10*config.hero.strength; return Math.min(config.hero.maxHp,hp+healed); }
export function journeyToLevel2(config,random) {
  let hp=config.hero.maxHp,money=config.trial.startingMoneyAfterHire,xp=0,missions=0,rests=0,deaths=0,seconds=0,spent=0;
  while(xp<config.trial.nextLevelXp && missions<100) {
    if(hp===0) { if(money<config.trial.reviveCost) break; money-=config.trial.reviveCost; spent+=config.trial.reviveCost; hp=config.hero.maxHp; }
    while(hp<config.hero.maxHp && money>=config.trial.restCost) { money-=config.trial.restCost; spent+=config.trial.restCost; hp=rest(config,hp); rests++; seconds+=config.trial.restSeconds; }
    if(hp<config.hero.maxHp) break;
    const e=expedition(config,random,{hp}); hp=e.hp; missions++; seconds+=config.mission.seconds; xp+=e.xp; if(!e.alive) deaths++;
  }
  return {reached:xp>=config.trial.nextLevelXp,missions,rests,deaths,seconds,spent,money,xp,hp};
}

export function stationHelp(config,random,dc=8){
 const h=config.hero,checks=[['Сила','strength',null],['Ловкость','agility','cloth'],['Интеллект','intelligence','leather'],['Восприятие','perception','metal']],events=[],loot={cloth:0,leather:0,metal:0};let money=0,successes=0;
 for(const [name,key,item] of checks){const baseBonus=h[key]+(key==='perception'?h.perceptionCheckBonus??0:key==='intelligence'?h.intelligenceCheckBonus??0:0)-(h.checkPenalty??0);const {roll,bonus,success}=key==='perception'?perceptionCheck(h,random,baseBonus,dc,{events}):(()=>{const roll=random.int(1,20);return {roll,bonus:baseBonus,success:roll+baseBonus>dc};})();let reward=0;if(success){successes++;if(item){loot[item]++;reward=1;}else{reward=random.int(1,4);money=reward*10;}}events.push({name,roll,bonus,dc,success,item,reward});}
 return {loot,money,xp:5+3*successes,successes,events};
}

export function surfaceExpedition(config,random,{hp,bandages=0,dressingKits=0,doctorKits=0,medicKits=0,grenades=0,molotovs=0,tinGrenades=0,lu216Grenades=0,radioactiveGrenades=0,dynamites=0},location=SURFACE){
 const events=[],battles=[],loot={},h=config.hero,treatment={};let minimumHp=hp,trapDamage=0;
 let money=0,filters=0,killed=0,found=0,xp=location.baseXp,bandagesUsed=0,healed=0;
 const note=(text,data={})=>events.push({type:'поверхность',text,...data});
 const add=(item,qty=1)=>{loot[item]=(loot[item]??0)+qty;};
 const cacheRoll=location.caches?random.int(1,100):null;
 const cache=location.caches?.find(({rollMax})=>cacheRoll<=rollMax);
 const drops=table=>{
  if(!table.length)return;
  const rewards=[];
  for(const drop of table){
   const roll=random.int(1,100),success=roll<=drop.chance;
   const qty=success?(drop.min==null?1:random.int(drop.min,drop.max)):0;
   if(success){
    if(drop.currency==='money')money+=qty*10;
    else if(drop.currency==='filters')filters+=qty;
    else add(drop.item,qty);
   }
   rewards.push({item:drop.currency==='money'?'A':drop.currency==='filters'?'Фильтры':ITEMS[drop.item].name,roll,chance:drop.chance,qty});
  }
  events.push({type:'находки поверхности',rewards});
 };
 const heal=(threshold=h.maxHp*.9)=>{
  if(hp>=h.maxHp||hp>threshold||!(bandages>0||dressingKits>0||medicKits>0||doctorKits>0))return;
  const item=doctorKits>0?'doctorKit':medicKits>0?'medicKit':dressingKits>0?'dressingKit':'bandage',result=bandageHeal(config,random,hp,item);
  hp=result.hp;healed+=result.healed;
  if(item==='bandage'){bandages--;bandagesUsed++;}else if(item==='dressingKit')dressingKits--;else if(item==='doctorKit')doctorKits--;else medicKits--;
  note('Герой применяет лечение после ловушки.',{healed:result.healed});
 };
 for(let step=1;step<=4&&hp>0;step++){
  const {roll,bonus,total}=perceptionCheck(h,random,h.perception+(h.perceptionCheckBonus??0)+(h.lootBonus??0)+(h.nationality?.lootBonus??0)-(h.checkPenalty??0),8,{inclusive:true,events});
  const tier=location.tiers.findLast(t=>total>=t.dc);
  note(`Этап ${step}. Поиск.`,{roll,bonus});
  if(!tier){note('Ничего полезного не найдено.');continue;}
  note(tier.text);
  if(tier.dc===18){
   const trapItem=location.trapItem??'molotov', explosive=ITEMS[trapItem], physical=explosive.damageType==='physical';
   const trap=perceptionCheck(h,random,h.perception+(h.perceptionCheckBonus??0)+(h.trapBonus??0)+(h.nationality?.trapBonus??0)+(h.defenseCheckBonus??0)-(h.checkPenalty??0),10,{events}),trapRoll=trap.roll,trapBonus=trap.bonus,safe=trap.success;
   const trapText=physical
    ? (safe?'Герой обезвреживает растяжку и забирает гранату «Жестянка».':'Герой задевает растяжку. «Жестянка» взрывается!')
    : (safe?'Вот она, растяжечка… и Молотов целенький наш. Так, а что тут ещё припрятано?':'Звук разбитого стекла и вспышка пламени… А-а-а-а-а! Я горю!');
   note(trapText,{roll:trapRoll,bonus:trapBonus,dc:10,success:safe});
   if(safe){add(trapItem);if(!cache)xp+=10;drops(tier.loot);continue;}
   const armor=(physical?h.armor:h.thermalArmor)??0;
   const dodgeBonus=h.agility+(h.defenseCheckBonus??0)-(h.checkPenalty??0);
   for(let turn=1;turn<=(physical?1:2)&&hp>0;turn++){
    const base=random.int(explosive.min,explosive.max),dodge=random.int(1,20),dodged=dodge+dodgeBonus>explosive.dodgeDc;
    const damage=damageAfterArmor(base*(dodged?.5:1),armor,random)*(h.damageTakenMultiplier??1);
    trapDamage+=Math.min(hp,damage);
    hp=Math.max(0,hp-damage);minimumHp=Math.min(minimumHp,hp);
    const damageText=physical?`Ловушка, взрыв: ${damage} физического урона.`:`Ловушка, огонь ${turn}: ${damage} термического урона.`;
    note(damageText,{roll:dodge,bonus:dodgeBonus,dc:explosive.dodgeDc,success:dodged,hp});
   }
   if(hp>0){heal();drops(tier.loot);note('Уф, уцелел — забираю найденное и домой.');}
   break;
  }
  drops(tier.loot);
  const stealth=random.int(1,20),stealthBonus=h.agility+(h.stealthCheckBonus??0)-(h.checkPenalty??0),hidden=stealth+stealthBonus>tier.dc;
  note(hidden?tier.hidden:tier.spotted,{roll:stealth,bonus:stealthBonus,dc:tier.dc,success:hidden});
  if(hidden)continue;
  const dog=tier.dc===8;
  const group=dog?null:location.enemyGroup;
  const count=group?.length??random.int(2,dog?(location.dogMaxCount??4):3);
  const enemy=dog?location.dog:group?.[0]??TECHNOPARK.enemy;
  const grenade=radioactiveGrenades>0?'radioactiveGrenade':dynamites>0?'dynamite':lu216Grenades>0?'lu216':tinGrenades>0?'tinGrenade':grenades>0?'pipeGrenade':molotovs>0?'molotov':false;
  Object.assign(treatment,{bandages,dressingKits,doctorKits,medicKits,grenades,molotovs,tinGrenades,lu216Grenades,radioactiveGrenades,dynamites});
  const result=battle({...config,rat:enemy},random,hp,{trace:true,grenade,enemies:group??Array(count).fill(enemy),treatment});
  if(result.grenadeUsed==='pipeGrenade')grenades--;
  if(result.grenadeUsed==='molotov')molotovs--;
  if(result.grenadeUsed==='tinGrenade')tinGrenades--;
    if(result.grenadeUsed==='lu216')lu216Grenades--;
    if(result.grenadeUsed==='radioactiveGrenade')radioactiveGrenades--;if(result.grenadeUsed==='dynamite')dynamites--;
  bandagesUsed+=bandages-treatment.bandages;
  ({bandages,dressingKits,doctorKits,medicKits}=treatment);
  hp=result.hp;healed+=result.perkHealing??0;minimumHp=Math.min(minimumHp,result.minimumHp??hp);found+=count;killed+=result.killed??0;battles.push(result);
  events.push({type:'бой',number:battles.length,...result});
  if(!result.won){hp=0;break;}
  if(h.medicDoubleHeal){heal();heal(h.maxHp);}
  xp+=count*(dog?location.dogXp:location.guardXp);
  if(!cache)for(let i=0;i<count;i++)drops(dog?[{item:'fullLeather',chance:50},{item:'ghoulMeat',chance:10}]:TECHNOPARK.loot.map(drop=>({item:drop.id,chance:drop.chance})));
  if(h.selfHealAfterBattle&&bandages===0&&dressingKits===0&&medicKits===0&&doctorKits===0&&hp<h.maxHp){
   const amount=Math.min(h.maxHp-hp,nationalityHealing(h,h.selfHealAfterBattle));hp+=amount;healed+=amount;events.push({type:'твёрдый орешек',healed:amount});
  }
  note('Всё, пора уходить.');
  break;
 }
 const alive=hp>0,external=random.int(2,location.radiationMax??3),radiation=Math.max(0,(h.halveRadiation?Math.ceil(external/(2*h.halveRadiation)):external)-h.radiationProtection);
 if(alive&&cache){
  xp=cache.xp;money=cache.money;
  for(const [item,qty] of Object.entries(cache.loot))add(item,qty);
  note('Припасы: '+cache.name+'.');
 }
 if(alive)drops(location.bonusLoot??[]);
 return {alive,lu216GrenadesRemaining:alive?lu216Grenades:0,radioactiveGrenadesRemaining:alive?radioactiveGrenades:0,dynamitesRemaining:alive?dynamites:0,trapDamage,minimumHp,hp,found,killed,loot:alive?loot:{},money:alive?money:0,filters:alive?filters:0,xp:alive?xp:0,radiation:alive?radiation:0,events,battles,bandagesUsed,bandagesRemaining:alive?bandages:0,dressingKitsRemaining:alive?dressingKits:0,doctorKitsRemaining:alive?doctorKits:0,medicKitsRemaining:alive?medicKits:0,grenadesRemaining:alive?grenades:0,molotovsRemaining:alive?molotovs:0,...(tinGrenades?{tinGrenadesRemaining:alive?tinGrenades:0}:{}),healed,lootSuccesses:0};
}


export function nationalityHealing(hero,amount,medicine=false){const n=hero.nationalityBonuses??hero.nationality??{};return amount*(1+(n.healingPercent??0)/100)*(medicine?1+(n.medicinePercent??0)/100:1);}

export function weaponMaxDistance(hero,weapon){const max=weapon?.maxDistance??Infinity;return max>=3?Math.max(max,5):max;}
export function perceptionCheck(hero,random,bonus,dc,{inclusive=false,events=null,trace=true,scientistEligible=true}={}){
 if(scientistEligible)bonus+=hero.scientistSearchBonus??0;
 let roll=random.int(1,20),total=roll+bonus,success=inclusive?total>=dc:total>dc;
 if(!success&&hero.perceptionReroll&&(!hero.perceptionRerollUsed||hero.perceptionEveryCheckReroll)){
  hero.perceptionRerollUsed=true;const firstRoll=roll,firstBonus=bonus;bonus+=hero.perceptionRerollBonus??2;roll=random.int(1,20);total=roll+bonus;success=inclusive?total>=dc:total>dc;
  if(events&&trace)events.push({type:'соколиный глаз',firstRoll,firstBonus,roll,bonus,dc,inclusive,success});
 }
 return scientistEligible?scientistCheck(hero,random,{roll,bonus,total,success,dc,inclusive}):{roll,bonus,total,success};
}

export function dualPistolsActive(hero){return Boolean(hero.dualPistols&&hero.weapons?.main?.weaponClass==='pistol'&&hero.weapons?.ranged?.weaponClass==='pistol');}

export function pukGrassExpedition(config,random,options){
 const radiation=random.int(2,5);
 const piercer=random.int(1,100)<=70;
 const enemy=piercer?{name:'Пронзатель',boss:true,hp:700,stealth:10,evasion:30,accuracy:20,initiative:1,armor:80,thermalArmor:30,damageMin:80,damageMax:210,attackName:'Шип',attackRange:2,ambushAccuracy:20,halfGrenadeDamage:true,halfThermalDamage:true}
  :{...config.rat,name:'Дикая крыса',hp:70,damageMin:30,damageMax:40};
 const enemies=Array(piercer?1:random.int(5,8)).fill(enemy);
 const mission={fixedEncounters:enemies.length,segments:1,encounterGroups:[enemies],baseXp:piercer?100:60,killXp:0,findXp:0,lootXp:0};
 const result=expedition({...config,rat:enemy,mission,loot:[]},random,options);
 result.radiation=Math.max(0,(config.hero.halveRadiation?Math.ceil(radiation/(2*config.hero.halveRadiation)):radiation)-(config.hero.radiationProtection??0));
 result.events.unshift({type:'поверхность',text:piercer?'Под землёй прячется Пронзатель.':'На тропу выбегает стая диких крыс: '+enemies.length+'.'});
 if(!result.alive)return result;
 const lootBonus=config.hero.perception+(config.hero.perceptionCheckBonus??0)+(config.hero.lootBonus??0)+(config.hero.nationality?.lootBonus??0)-(config.hero.checkPenalty??0);
 const {roll,bonus,total}=perceptionCheck(config.hero,random,lootBonus,8,{events:result.events,trace:options.trace});
 const grass=1+[8,12,16,19,22].filter(dc=>total>dc).length;
 result.loot.pukGrass=grass;
 result.xp+=5*grass;
 result.events.push({type:'обыск каравана',roll,bonus,drops:Array(grass).fill('pukGrass')});
 if(piercer){
  if(random.int(1,100)<=50)result.loot.piercerSpike=1;
  if(random.int(1,100)<=80)result.loot.hardChitinPlates=random.int(1,2);
  if(random.int(1,100)<=10)result.loot.piercerKebab=1;
 }
 return result;
}
