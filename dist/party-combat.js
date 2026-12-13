import {severelyWounded,syncWoundChecks} from './severe-wound.js';
import {grenadeSpec,recordGrenade} from './demolition.js';
import {prepareMagazines,reloadMagazine} from './jrpg-magazines.js';
import {mechanicalEnemy,scientistSafetyBonus} from './scientist.js';
import {applyKnifePoison,radioactiveBlast} from './combat.js';
// Shared setup for interactive party encounters. Combat resolution is added separately.
export function partyEnemyTarget(enemy,heroes,random){
 const priority=heroes.filter(h=>h.hp>0&&!h.dead&&enemy.priorityHeroIds?.includes(h.id));if(priority.length){const chosen=priority[0];enemy.targetHeroId=chosen.id;return chosen;}
 const alive=heroes.filter(hero=>!hero.dead&&hero.hp>0),current=alive.find(hero=>hero.id===enemy.targetHeroId);
 if(current)return current;
 const target=alive.length?(enemy.targetPolicy==='front'?alive[0]:alive[random.int(0,alive.length-1)]):null;enemy.targetHeroId=target?.id??null;return target;
}
export function preparePartyCombat(heroes,enemies,random,{ambush=enemies.some(e=>e.webAttack||e.ambush),crowd=enemies.length>=3}={}){
 const members=structuredClone(heroes),foes=enemies.map((enemy,index)=>({...structuredClone(enemy),maxHp:enemy.maxHp??enemy.hp,id:enemy.id??'guard-'+(index+1),name:(enemy.name??'Страж')+' №'+(index+1),targetHeroId:null,targetPolicy:ambush||crowd?'chaotic':'front'}));
 const order=[...members.map(hero=>({id:hero.id,name:hero.name,side:'hero',bonus:hero.initiative??0})),...foes.map(enemy=>({id:enemy.id,name:enemy.name,side:'enemy',bonus:enemy.initiative??0}))].map((actor,index)=>{const roll=random.int(1,20);return {...actor,index,roll,total:roll+actor.bonus};}).sort((a,b)=>b.total-a.total||(a.side===b.side?0:a.side==='hero'?-1:1)||a.index-b.index);
 const events=[{type:'окружение отряда',text:foes.some(enemy=>enemy.webAttack)?"В конце туннеля вы выходите в большой коридор с рельсами, и нежданно на вас нападает огромный кислотный паук.":foes.some(enemy=>enemy.kind==='bandit')?'Бандиты вскидывают оружие.':(ambush||crowd?'Противники окружают отряд и выбирают цели среди всех участников.':'Противник атакует героя, который идёт первым.')},{type:'инициатива отряда',order:structuredClone(order)}];
 for(const enemy of foes){const target=partyEnemyTarget(enemy,members,random);if(target)events.push({type:'цель Стража',enemy:enemy.name,target:target.name,targetHeroId:target.id});}
 return {heroes:members,enemies:foes,order,events,status:'pending',round:1};
}

export function updatePartyCasualties(combat){
 const fallen=combat.heroes.filter(hero=>!hero.npcAlly&&(hero.dead||hero.hp<=0)),alive=combat.heroes.filter(hero=>!hero.npcAlly&&!hero.dead&&hero.hp>0),known=new Set(combat.fallenIds??[]),fresh=fallen.filter(hero=>!known.has(hero.id));
 for(const hero of fallen){hero.hp=0;hero.dead=true;known.add(hero.id);}combat.fallenIds=[...known];
 if(!alive.length){combat.status='defeat';delete combat.casualtyDecision;return combat.status;}
 if(alive.some(hero=>hero.poisonExhausted)){combat.status='poisonRetreat';return combat.status;}
 if(fresh.length){combat.status='casualty';combat.casualtyDecision={fallenIds:fresh.map(hero=>hero.id),survivorIds:alive.map(hero=>hero.id)};combat.events.push({type:'потеря отряда',text:fallen.map(hero=>hero.name).join(', ')+' повержен. Бой приостановлен: сбежать с оставшимся героем или драться до последнего.'});}
 return combat.status;
}
export function decidePartyCasualty(combat,decision){
 if(combat.status!=='casualty'||!combat.casualtyDecision)throw Error('Сейчас нет выбора после потери героя.');
 if(!['escape','fight'].includes(decision))throw Error('Выбери: сбежать или продолжить бой.');
 combat.events.push({type:'потеря отряда',text:decision==='escape'?'Вы отступаете, оставив поверженного товарища.':'Вы остаётесь и сражаетесь до последнего.'});
 if(decision==='escape')for(const hero of combat.heroes){applyDelayedDamage(combat,hero);if(hero.hp<=0)hero.dead=true;}
 combat.status=decision==='escape'?'escaped':'running';delete combat.casualtyDecision;return combat.status;
}

export function beginPartyRecovery(combat){
 if(combat.status==='recovery')return combat;
 if(combat.status!=='victory'||combat.enemies.some(enemy=>enemy.hp>0)||!combat.heroes.some(hero=>!hero.dead&&hero.hp>0))throw Error('Восстановление доступно только после победы.');
 for(const hero of combat.heroes)if(hero.dead||hero.hp<=0){hero.dead=false;hero.hp=1;}
 combat.status = 'recovery';
 delete combat.casualtyDecision;
 return combat;
}
import {meleeCriticalBonus,meleeCriticalMultiplier,secondStrikeAccuracy,saboteurFirstMeleeHit,finishSaboteurDebuffs,saboteurRushDistance,prepareProfessionShot,flameAttack,canThrowGrenade,heroAttackStats,evasionAtDistance,hits,damageAfterArmor,weaponMaxDistance,dualPistolsActive,distanceFromMargin,nationalityHealing,perceptionCheck,weaponJammed,applyAutoStimulator,bandageHeal} from './combat.js';
import {ITEMS,TECHNOPARK,MATURE_GUARD} from './data.js';

// A hero keeps a target until it falls; personal attackers take priority.
export function partyHeroTarget(hero,combat){
 const alive=combat.enemies.filter(e=>e.hp>0),personal=alive.filter(e=>e.targetHeroId===hero.id),pool=personal.length?personal:alive;
 const target=(combat.manual?alive:pool).find(e=>e.id===hero.attackTargetId)??pool[0]??null;hero.attackTargetId=target?.id??null;return target;
}
export function partyBattleExperience(combat){return combat.enemies.filter(e=>e.hp<=0).reduce((xp,e)=>xp+(e.experience??TECHNOPARK.enemy.experience),0);}
export const formatPartyLogText=text=>String(text).replace(/-?\d+\.\d+/g,value=>Number(value).toLocaleString('ru-RU',{maximumFractionDigits:1,useGrouping:false}));
function say(c,text){c.events.push({type:'событие отряда',turn:c.round,text:formatPartyLogText(text)});}
function applyDelayedDamage(combat,hero){
 if(!hero.delayedDamage)return;
 hero.hp=Math.max(0,hero.hp-hero.delayedDamage);
 say(combat,`${hero.name}: отложенный урон ${hero.delayedDamage}.`);
 delete hero.delayedDamage;
}
function armorDamage(c,target,raw,type,random,piercing=false,preview=false,armorFactor=1,damageMultiplier=1){
 if(target.hikeSlime&&type!=='thermal'&&c.manualEffect?.kind!=='grenade')return 0;
 let armor=piercing?0:type==='thermal'?(target.thermalArmor??0):(target.armor??0);
 if(!piercing&&target.firstHitArmor&&!target.paddingSpent){armor+=target.firstHitArmor;target.paddingSpent=true;say(c,target.name+': ватник слетает.');}
 let damage=damageAfterArmor(raw,armor*armorFactor,random)*damageMultiplier;if(type==='thermal'){damage*=target.thermalMultiplier??1;if(target.kolomQueen){target.armor=60;target.meltedUntil=c.round+1;}}
 if(!target.heavyHitUsed&&(target.halveHeavyHit&&damage>target.maxHp*.25||target.professionPerks?.includes('heavy-hold')&&damage>=target.maxHp*.20)){damage/=2;target.heavyHitUsed=true;}
 if(preview)return damage;
 const dealt=applyPartyDamage(c,target,damage,random);syncWoundChecks(target);
 if(c.manual)(c.frames??=[]).push({actorId:c.manualActorId,targetId:target.id,...c.manualEffect,hit:true,piercing:piercing||armorFactor<1,damage:dealt,hp:target.hp,maxHp:target.maxHp});
 return dealt;
}
function applyPartyDamage(c,target,damage,random){
 damage*=target.damageTakenMultiplier??1;
 const nationality=target.nationality;
 if(!target.firstDamageTaken&&(nationality?.delayFirstDamage||nationality?.firstDamageReduction)){
  target.firstDamageTaken=true;
  if(nationality.delayFirstDamage){
   target.delayedDamage=damage*.75;
   say(c,`${target.name}: ${target.delayedDamage} урона отложено.`);
   return 0;
  }
  damage=Math.max(0,damage-nationality.firstDamageReduction);
 }
 target.hp=Math.max(0,target.hp-damage);
 if(target.emergencyHeal&&!target.emergencyHealUsed&&target.hp<target.maxHp*.3){target.emergencyHealUsed=true;target.hp=Math.min(target.maxHp,target.hp+nationalityHealing(target,30+7*target.strength));say(c,target.name+': Живучий Уб восстанавливает здоровье.');}
 const auto=applyAutoStimulator({hero:target},random,target.hp,target);
 if(auto){target.hp=auto.hp;say(c,target.name+': Авто-стимулятор применяет «'+ITEMS[auto.item].name+'» и восстанавливает '+auto.healed+' HP.');}
 return damage;
}
function shot(c,actor,target,weapon,distance,random,hero=false,counter=false,burst=null,accuracyAdjustment=0){
 syncWoundChecks(actor);syncWoundChecks(target);
 const book=hero?(actor.sniperShots??={}):null;
 if(hero)weapon=prepareProfessionShot(actor,weapon,book);
 const attackHero=c.manual&&!['paired','pairedDouble'].includes(actor.manualMode)?{...actor,dualPistols:false,...(weapon.manualSingle&&weapon.type==='melee'?{attackAccuracyPenalty:0,attackDamagePenaltyPercent:0}:{})}:actor;
 const stats=hero?heroAttackStats(c.manual&&actor.manualMode==='paired'?{...attackHero,pistolAccuracyPenalty:0}:attackHero,weapon,distance,{targetHasWoundedHero:target.hurtHeroIds?.includes(actor.id),focusDamageBonus:actor.focusTarget===target.id?(weapon.type==='ranged'?10:weapon.noStrength?0:actor.strength*7):0,battleDamageBonus:actor.berserkDamage??0,hp:actor.hp,firstRanged:!actor.firstRangedSpent,correctionBonus:actor.correctionTarget===target.id?Math.min(actor.correctionMax??15,(actor.correctionShots??0)*(actor.correctionStep??0)):0}):null;
 const accuracy=hero?stats.accuracy+accuracyAdjustment+(weapon.manualSingle&&weapon.weaponClass==='pistol'?(actor.pistolAccuracyPenalty??0):0)+(c.manual?(actor.manualAim==='head'?-30:['arm','leg'].includes(actor.manualAim)?-20:0):0)+(actor.woundAccuracyActive?(actor.nationality?.battleWoundAccuracy??0):0)+(!actor.firstMeleeSpent&&weapon.type==='melee'?(actor.nationality?.firstMeleeAccuracy??0):0):actor.accuracy-(severelyWounded(actor)?20:0)-(actor.manualArm?10:0)-(actor.poisonAccuracy?15:0)-(actor.saboteurArmHit?10:0)+(weapon.accuracyBonus??0),critical=random.int(1,100)<=((actor.criticalChance??(hero?5:3))+(weapon.criticalBonus??0)+(hero?meleeCriticalBonus(actor,weapon):0));
 const evasion=hero?target.evasion-(target.saboteurTrip?10:0)+(distance===0&&c.round===1?(target.openingCloseEvasionBonus??0):0):evasionAtDistance(target,distance,target.hp,(distance===0&&c.round===1?(target.openingCloseEvasionBonus??0):0)+(target.woundedInBattle?(target.nationality?.woundedEvasion??0):0));
 if(c.manual)c.manualEffect={kind:weapon.type==='ranged'?'shot':'melee',critical};
 const roll=critical?null:random.int(1,100),hit=critical||hits(roll,accuracy,evasion);let damage=0;
 if(hero&&weapon.type==='ranged'){actor.firstRangedSpent=true;actor.correctionShots=actor.correctionTarget===target.id?(actor.correctionShots??0)+1:1;actor.correctionTarget=target.id;}
 if(hero&&weapon.type==='melee')actor.firstMeleeSpent=true;if(hit&&!hero){target.woundedInBattle=true;const n=target.nationality??{};target.berserkDamage=Math.min(n.berserkCap??0,(target.berserkDamage??0)+(n.berserkOnHit??0));}if(hit&&!hero)(actor.hurtHeroIds??=[]).push(target.id);
 const closeBonus=hero&&distance===0&&!actor.firstCloseAttackSpent&&actor.nationality?.firstCloseDamage?random.int(10,40):0;
 if(hero&&distance===0)actor.firstCloseAttackSpent=true;
 const wrestlingThrow=hero&&hit&&distance===0&&actor.nationality?.firstCloseThrow&&!actor.throwUsed;
 const sniperHit=hero&&hit&&weapon.type==='ranged'&&!book.firstHit&&actor.professionPerks?.includes('sniper-hit');
 if(sniperHit)book.firstHit=true;
 const aimed=hero&&c.manual?actor.manualAim:null;
 const armorFactor=hero&&actor.professionPerks?.includes('sniper-weak')&&actor.sniperTargets?.[target.id] ? .75 : 1;
 if(hero&&hit&&actor.professionPerks?.includes('sniper-weak'))(actor.sniperTargets??={})[target.id]=true;
 const aggregate=!hero&&(target.nationality?.firstDamageReduction||target.nationality?.delayFirstDamage);
 if(wrestlingThrow){
  actor.throwUsed=true;target.skipNextTurn=true;
  damage=armorDamage(c,target,random.int(20,60)+actor.strength*10,'physical',random);
 }else if(hit)for(let n=0;n<(weapon.damageRolls??1);n++){
  let raw=random.int(weapon.min,weapon.max)+(stats?stats.bonus-stats.damagePenalty:0)+(n===0?closeBonus:0)+(sniperHit?(weapon.weaponClass==='rifle'?20:10):0);raw*=stats?.damageMultiplier??1;if(hero&&actor.scientistMechanism&&mechanicalEnemy(target))raw*=1.2;if(critical)raw*=hero?meleeCriticalMultiplier(actor,weapon):1.5;
  if(!hero&&actor.kind!=='bandit')raw*=1-(target.monsterProtection??0)/100;
  if(critical&&!hero)raw*=(1-(target.nationality?.criticalDamageReductionPercent??0)/100)*(1-(target.criticalProtection??0)/100);
  damage+=armorDamage(c,target,raw,weapon.damageType??'physical',random,weapon.piercing,aggregate,armorFactor*(weapon.armorFactor??1),(weapon.damageAfterProtection??1)*(aimed==='head'?2:1));
 }
 if(hero&&hit&&target.hp>0&&['arm','leg'].includes(aimed)&&random.int(1,100)<=50){if(aimed==='arm')target.manualArm=true;else target.manualProne=true;}
 if(c.manual&&!hit)(c.frames??=[]).push({actorId:actor.id,targetId:target.id,...c.manualEffect,accuracy,evasion,hit:false,ricochet:hits(roll,accuracy,evasion-(target.ricochet??0)),damage:0,hp:target.hp});
 if(hero&&hit)saboteurFirstMeleeHit(actor,actor,target,weapon);
 if(aggregate&&hit)damage=applyPartyDamage(c,target,damage,random);
 if(!random.lastArmorAbsorbed&&!hero&&hit&&target.hp>0&&(actor.kolomPoison||actor.kolomSting)){const roll=random.int(1,20),bonus=(target.strength??0)+(target.defenseCheckBonus??0)-(target.checkPenalty??0)+scientistSafetyBonus(target);if(roll+bonus<=13){target.poisonDoses=Math.min(10,(target.poisonDoses??0)+1);target.strength=Math.max(0,target.strength-1);target.maxHp=Math.max(1,target.maxHp-10);target.hp=Math.min(target.hp,target.maxHp);target.agility=Math.max(0,target.agility-1);target.accuracy-=5;target.evasion-=5;if(target.strength<=0){target.poisonExhausted=true;target.unconscious=true;}if(c.manual)c.frames.push({kind:'poison',actorId:actor.id,targetId:target.id,hp:target.hp,maxHp:target.maxHp,poisonDoses:target.poisonDoses});say(c,target.name+': Отравлен ('+target.poisonDoses+').');}}
 if(!random.lastArmorAbsorbed&&hero&&target.hp>0&&applyKnifePoison(target,weapon,damage,random))say(c,target.name+(target.boss?': яд, −15 п.п. точности на следующий ход.':': яд, пропускает следующий ход.'));
 if(burst){
  if(!burst.length)c.events.push({type:'очередь отряда',turn:c.round,actorName:actor.name,targetName:target.name,attacks:burst});
  burst.push({weapon:weapon.item??weapon.name,hit,critical,damage,heroHp:actor.hp,ratHp:target.hp});
 }else say(c,`${actor.name} → ${target.name}: ${wrestlingThrow?'бросок с прогиба':weapon.name??ITEMS[weapon.item]?.name??weapon.item??'атака'} — ${hit?(critical?'КРИТ ':'')+damage+' урона, '+target.hp+' HP':hits(roll,accuracy,evasion-(target.ricochet??0))?'Рикошет':'промах'}.`);
 if(hit&&weapon.type==='melee'&&target.thorns){
  const reflected=random.int(target.thorns.min,target.thorns.max);
  actor.hp=Math.max(0,actor.hp-reflected);
  say(c,target.name+': шипы наносят '+reflected+' урона противнику '+actor.name+'.');
 }
 if(!hero&&hit&&(target.battleStartHp??target.maxHp)-target.hp>=target.maxHp*.2)target.woundAccuracyActive=true;
 if(!hero&&!hit&&!counter&&distance===0&&target.hp>0&&actor.hp>0&&target.nationality?.counterOnMiss&&!target.counterUsed){const w=target.weapons?.main;if(w&&!w.flame&&(!c.manual||w.type!=='ranged'||(target.jrpgMagazines?.main?.rounds??0)>0)&&(!w.usesHeavyAmmo||target.heavyAmmo>0)){if(c.manual&&w.type==='ranged'&&target.jrpgMagazines?.main)target.jrpgMagazines.main.rounds--;if(w.usesHeavyAmmo)target.heavyAmmo--;target.counterUsed=true;shot(c,target,actor,w,0,random,true,true);}}
 return hit;
}
function blast(c,actor,item,random,repeat=false,darkTarget=null,grenadeTargets=null){
 if(item==='radioactiveGrenade'){recordGrenade(actor,item);
  if(c.manual)c.manualEffect={kind:'grenade',item};
  for(const target of (actor.kind==='bandit'?c.heroes:c.enemies).filter(e=>e.hp>0&&(!grenadeTargets||grenadeTargets.includes(e.id)))){const r=radioactiveBlast(target,random,random.int(12,24),14+(actor.grenadeDodgeBonus??0));say(c,actor.name+' → '+target.name+': '+r.radiation+' РАД'+(r.dodged?' (уворот)':'')+'.');}
  return;
 }

 if(!repeat&&item!=='darkGrasp')recordGrenade(actor,item);
 if(c.manual)c.manualEffect={kind:repeat?'fire':'grenade',item};
 const dark=item==='darkGrasp',spec=dark?{min:20,max:80,dodgeDc:14}:grenadeSpec(actor,item,ITEMS[item]),selfChance=actor.grenadeSelfChance??actor.nationality?.grenadeSelfChance??5,underfoot=!dark&&!repeat&&(selfChance%1?random.int(1,10000)<=selfChance*100:random.int(1,100)<=selfChance),strong=!dark&&!repeat&&random.int(1,100)<=10+(actor.grenadeStrongBonus??0);
 const base=(random.int(spec.min,spec.max)+(spec.intelligenceMultiplier??0)*(actor.intelligence??0)+(dark?0:actor.nationality?.grenadeDamage??0))*(dark?actor.perception:1)*(strong?1.5:1);
 const opponents=actor.kind==='bandit'?c.heroes:c.enemies;
 const living=opponents.filter(target=>target.hp>0&&(!grenadeTargets||grenadeTargets.includes(target.id)));
 if(actor.demoArea&&!dark){const extra=opponents.find(t=>t.hp>0&&!living.includes(t)&&(actor.distances?.[t.id]??0)===(actor.strength>=4?2:1)+(actor.grenadeRange??0)+1);if(extra)living.push(extra);}
 const targets=actor.kind==='bandit'&&underfoot?[]:dark?(darkTarget?[darkTarget]:[]):living;
 if(underfoot||repeat&&actor.burningSelf)targets.push(actor);
 for(const target of targets){const dodge=!(target.thermalVulnerable&&(spec.damageType??'thermal')==='thermal')&&random.int(1,20)+(target.agility??target.stealth??0)+(dark?0:target.nationality?.grenadeDodge??0)>spec.dodgeDc;const damage=armorDamage(c,target,base*(dodge?.5:1),spec.damageType??'thermal',random);say(c,`${actor.name}: ${dark?'Тёмная хватка':repeat?'огонь Молотова':underfoot?'граната взорвалась под ногами':'граната'}${strong?' · сильный взрыв':''} → ${target.name}: ${damage} урона${dodge?' (уворот)':''}.`);}
 if(item==='molotov'&&!repeat){actor.burningRound=c.round+1;actor.burningSelf=underfoot;actor.burningTargets=grenadeTargets;}
}
function tryHeroGrenade(combat,hero,random){
 if(hero.grenadeThrown||hero.hp<=0)return false;
 const targets=combat.enemies.filter(enemy=>enemy.hp>0&&canThrowGrenade(hero.distances[enemy.id],hero.strength,hero.grenadeRange??0)).map(enemy=>enemy.id);
 if(!targets.length)return false;
 const supply=[['radioactiveGrenades','radioactiveGrenade'],['dynamites','dynamite'],['lu216Grenades','lu216'],['tinGrenades','tinGrenade'],['molotovs','molotov'],['grenades','pipeGrenade']].find(([key])=>hero[key]>0);
 if(!supply)return false;
 const [key,item]=supply;
 hero[key]--;
 hero.grenadeThrown=true;
 blast(combat,hero,item,random,false,null,targets);
 return true;
}

// Scripted swarms use the same hit, armor, perk and poison resolution as battles.
export function scenarioEnemyAttack(hero,enemy,random){
 const combat={heroes:[hero],enemies:[enemy],events:[],round:1};
 shot(combat,enemy,hero,{name:enemy.attackName??'Жало',type:'melee',min:enemy.damageMin,max:enemy.damageMax,armorFactor:enemy.armorFactor??1,damageType:enemy.damageType??'physical'},0,random);
 applyDelayedDamage(combat,hero);
 return combat.events;
}
export function advancePartyCombat(combat,random,{maxActors=10000}={}){
 if(!['pending','running'].includes(combat.status))return combat;
 for(const enemy of combat.enemies){
  if(enemy.boss&&(enemy.name===MATURE_GUARD.name||enemy.name.startsWith(MATURE_GUARD.name+' №'))){
   enemy.boss=false;
   if(enemy.poisonAccuracy){delete enemy.poisonAccuracy;enemy.skipNextTurn=true;}
  }
 }
 if(combat.manual)for(const member of combat.heroes){if(combat.hikeAmmo)member.hikeAmmo=combat.hikeAmmo;prepareMagazines(member);}
 combat.status='running';combat.actorIndex??=0;combat.round??=1;
 if(!combat.initialized){
  combat.initialized=true;
  for(const h of combat.heroes){h.distances??={};for(const e of combat.enemies){const dc=9+(e.stealth??0),check=perceptionCheck(h,random,(h.perception??0)+(h.detectionBonus??0)+(h.nationality?.detectionBonus??0)+(h.initialPerceptionBonus??0)+(h.perceptionCheckBonus??0)-(h.checkPenalty??0),dc,{events:combat.events});h.distances[e.id]=Math.min(Math.max(5,h.maxStartingDistance??5),distanceFromMargin(check.total-dc,Math.max(5,h.maxStartingDistance??5))+(h.nationality?.startingDistance??0));h.battleStartHp=h.hp;}const front=combat.enemies.filter(e=>e.frontline),rear=combat.enemies.filter(e=>!e.frontline);if(front.length&&rear.length){const back=Math.max(1,...rear.map(e=>h.distances[e.id]));for(const e of rear)h.distances[e.id]=back;for(const e of front)h.distances[e.id]=back-1;}} 
  // Every participating hero has their own opening grenade or Mark.
  combat.openingIndex=0;
  if(combat.ambushTarget){
   const enemy=combat.enemies[0],target=combat.heroes.find(h=>h.id===combat.ambushTarget);
   for(const hero of combat.heroes)hero.distances[enemy.id]=0;
   enemy.targetHeroId=target.id;
   shot(combat,enemy,target,{name:'Удар из засады',type:'melee',min:enemy.damageMin,max:enemy.damageMax},0,random);
   if(updatePartyCasualties(combat)!=='running')return combat;
  }
 }
 if(combat.openingIndex!=null){
  while(combat.openingIndex<combat.heroes.length){
   const hero=combat.heroes[combat.openingIndex++];
   if(!combat.manual&&tryHeroGrenade(combat,hero,random)&&updatePartyCasualties(combat)!=='running')return combat;
  }
  delete combat.openingIndex;
 }
 for(const enemy of combat.enemies){
  if(enemy.kind!=='bandit'||enemy.hp<=0||!enemy.grenades)continue;
  enemy.grenades--;
  blast(combat,enemy,'pipeGrenade',random);
  if(updatePartyCasualties(combat)!=='running')return combat;
 }
 for(let count=0;count<maxActors;count++){
  if(combat.status!=='running')return combat;
  if(!combat.enemies.some(e=>e.hp>0)){const future=(combat.waves??[]).filter(w=>!w.arrived);if(future.length)combat.round=Math.max(combat.round,Math.min(...future.map(w=>w.round)));}
  for(const wave of combat.waves??[]){if(!wave.arrived&&combat.round>=wave.round){wave.arrived=true;for(const enemy of wave.enemies){combat.enemies.push(enemy);combat.order.push({id:enemy.id,name:enemy.name,side:'enemy'});for(const hero of combat.heroes)(hero.distances??={})[enemy.id]=3;say(combat,enemy.name+' присоединяется к бою.');}}}
  if(combat.reinforcement&&(!combat.enemies.some(e=>e.hp>0)||combat.actorIndex>=combat.order.length&&!combat.pendingActor)){
   const enemy=combat.reinforcement;
   combat.enemies.push(enemy);
   combat.order.push({id:enemy.id,side:'enemy'});
   combat.actorIndex=combat.order.length;
   delete combat.reinforcement;
   say(combat,enemy.name+' присоединяется к бою.');
  }
  if(!combat.enemies.some(e=>e.hp>0)){
   for(const member of combat.heroes)applyDelayedDamage(combat,member);
   if(updatePartyCasualties(combat)!=='running')return combat;
   combat.status='victory';combat.experience=partyBattleExperience(combat);return combat;}
  if(combat.actorIndex>=combat.order.length&&!combat.pendingActor){combat.actorIndex=0;combat.round++;if(combat.manual&&combat.heroes.filter(h=>h.hp>0&&!h.dead).every(h=>h.retreating)){combat.status='escaped';return combat;}}for(const wave of combat.waves??[]){if(!wave.arrived&&combat.round>=wave.round){wave.arrived=true;for(const enemy of wave.enemies){combat.enemies.push(enemy);combat.order.push({id:enemy.id,name:enemy.name,side:'enemy'});for(const hero of combat.heroes)(hero.distances??={})[enemy.id]=3;say(combat,enemy.name+' присоединяется к бою.');}}}if(combat.round>300){for(const member of combat.heroes)applyDelayedDamage(combat,member);if(updatePartyCasualties(combat)!=='running')return combat;combat.status='limit';say(combat,'Бой остановлен: достигнут предел 300 раундов.');return combat;}
  const entry=combat.pendingActor??combat.order[combat.actorIndex++];
  const hero=entry.side==='hero',actor=(hero?combat.heroes:combat.enemies).find(x=>x.id===entry.id);if(!actor||actor.hp<=0)continue;
  if(!hero&&actor.regenerateEveryTurn)actor.hp=Math.min(actor.maxHp,actor.hp+actor.regenerateEveryTurn);
  if(!hero&&combat.maxEnemiesPerHero){
   const livingHeroes=combat.heroes.filter(h=>h.hp>0&&!h.dead),front=[];
   const counts={};for(const enemy of combat.enemies.filter(e=>e.hp>0)){let target=livingHeroes.find(h=>h.id===enemy.targetHeroId&&(counts[h.id]??0)<combat.maxEnemiesPerHero)??livingHeroes.find(h=>(counts[h.id]??0)<combat.maxEnemiesPerHero);if(!target)continue;enemy.targetHeroId=target.id;counts[target.id]=(counts[target.id]??0)+1;front.push(enemy.id);}
   if(!front.includes(actor.id))continue;
  }
  if(combat.manual&&hero&&!actor.retreating&&!combat.manualAction){
   combat.pendingActor=entry;combat.waitingHeroId=actor.id;return combat;
  }
  if(combat.manual&&hero&&combat.manualAction){
   delete combat.pendingActor;delete combat.waitingHeroId;
  }
  if(combat.manual){combat.manualActorId=actor.id;if(!hero)(combat.frames??=[]).push({kind:'turn',actorId:actor.id});}
  const manualAction=hero?combat.manualAction:null;
  const applyAfterTurn=hero&&actor.delayedDamage>0;
  const appliedArmHit=actor.saboteurArmHit,appliedTrip=actor.saboteurTrip;
  const firstRushTurn=hero&&!actor.saboteurRushTurn;
  if(hero)actor.saboteurRushTurn=true;
  try{
  if(!hero&&actor.skipNextTurn){delete actor.skipNextTurn;say(combat,actor.name+': пропуск хода из-за оглушения.');continue;}
  if(hero){
   if(actor.burningRound&&combat.round>=actor.burningRound){delete actor.burningRound;blast(combat,actor,'molotov',random,true,null,actor.burningTargets);delete actor.burningTargets;}
   if(actor.hp<=0){if(updatePartyCasualties(combat)!=='running')return combat;continue;}
   if(actor.regeneration){const healed=Math.min(actor.regeneration,actor.maxHp-actor.hp);actor.hp+=healed;if(healed)say(combat,actor.name+': реген +'+healed+' = '+actor.hp);}
   actor.movementLocked=Boolean(actor.webMovement);delete actor.webMovement;
   if(actor.entangled){const roll=random.int(1,20),success=roll+actor.strength>13;if(success)actor.entangled=false;if(combat.manual)combat.frames.push({kind:'escapeWeb',actorId:actor.id,targetId:actor.id,success,hp:actor.hp,maxHp:actor.maxHp});say(combat,`${actor.name}: освобождение ${roll} + ${actor.strength} против 13 — ${success?'успех':'опутан'}, ход потрачен.`);continue;}
   if(!combat.manual&&tryHeroGrenade(combat,actor,random)&&updatePartyCasualties(combat)!=='running')return combat;
   if(actor.hp<=0)continue;
   if(manualAction){
    if(manualAction.kind==='reload'){
     const slot=manualAction.slot,weapon=actor.weapons[slot];
     const magazine=reloadMagazine(actor,slot);
     say(combat,actor.name+': '+(weapon.name??weapon.item)+' — перезарядка '+magazine.rounds+'/'+magazine.capacity+'.');
     combat.frames.push({kind:'reload',actorId:actor.id,targetId:actor.id,hp:actor.hp,maxHp:actor.maxHp,hit:true});
     const reloadTarget=combat.enemies.find(enemy=>enemy.id===manualAction.targetId&&enemy.hp>0);
     if(actor.professionPerks?.includes('sniper-reload')&&weapon.reloadMain&&reloadTarget&&(actor.distances[reloadTarget.id]??0)<=weaponMaxDistance(actor,weapon)){
      Object.assign(manualAction,{kind:'attack',mode:'single',aim:'body',reloadShot:true});
     }else continue;
    }
    if(manualAction.kind==='wait'&&!actor.reloading){say(combat,actor.name+': пропускает ход.');continue;}
    if(manualAction.kind==='retreat'){actor.retreating=true;say(combat,actor.name+': готовится отступить.');continue;}
    if(manualAction.kind==='heal'){
     const patient=combat.heroes.find(h=>h.id===manualAction.targetId),key={doctorKit:'doctorKits',bandage:'bandages',dressingKit:'dressingKits',medicKit:'medicKits'}[manualAction.item];
     const healed=bandageHeal({hero:patient},random,patient.hp,manualAction.item);actor[key]--;patient.hp=healed.hp;say(combat,actor.name+': лечение '+patient.name+' +'+healed.healed+' HP.');continue;
    }
    if(manualAction.kind==='grenade'){
     const key={pipeGrenade:'grenades',molotov:'molotovs',tinGrenade:'tinGrenades',lu216:'lu216Grenades',radioactiveGrenade:'radioactiveGrenades',dynamite:'dynamites'}[manualAction.item];
     actor[key]--;blast(combat,actor,manualAction.item,random,false,null,combat.enemies.filter(e=>e.hp>0&&canThrowGrenade(actor.distances[e.id],actor.strength,actor.grenadeRange??0)).map(e=>e.id));updatePartyCasualties(combat);continue;
    }
    actor.attackTargetId=manualAction.targetId;actor.manualAim=manualAction.aim;actor.manualMode=manualAction.mode;
   }
   if(hero&&!combat.manual&&actor.demoExtra){actor.demoOwnTurns=(actor.demoOwnTurns??0)+1;if(actor.demoOwnTurns%2===0){const old=actor.grenadeThrown;actor.grenadeThrown=false;const thrown=tryHeroGrenade(combat,actor,random);actor.grenadeThrown=old||thrown;if(thrown){updatePartyCasualties(combat);continue;}}}
   let target=partyHeroTarget(actor,combat);
   if(!target)continue;
   if(actor.darkGrasp&&!actor.darkGraspUsed){
    actor.darkGraspUsed=true;
    blast(combat,actor,'darkGrasp',random,false,target);
    target=partyHeroTarget(actor,combat);
    if(!target)continue;
   }if(actor.firstEnemyFocus&&!actor.focusBattleUsed){actor.focusTarget=target.id;actor.focusBattleUsed=true;}let distance=actor.distances[target.id]??0;
   const main=actor.weapons?.main;
   const rushDistance=firstRushTurn&&!actor.reloading?saboteurRushDistance(actor,distance,main,actor.weapons?.ranged):null;
   const rushAttack=rushDistance!==null&&distance===1;
   if(rushDistance!==null){
    actor.distances[target.id]=distance=rushDistance;
    say(combat,actor.name+' сближается с '+target.name+' до дистанции '+distance+'.');
    if(!rushAttack){actor.ownTurnDone=true;continue;}
   }
   let weapon=distance===0?(main??actor.weapons?.ranged):main?.type==='ranged'&&distance<=weaponMaxDistance(actor,main)?main:actor.weapons?.ranged;
   const heavy=actor.weapons?.ranged;
   if(heavy?.usesHeavyAmmo&&actor.heavyAmmo>0&&distance<=weaponMaxDistance(actor,heavy))weapon=heavy;
   if(weapon?.usesHeavyAmmo&&!(actor.heavyAmmo>0))weapon=weapon===main&&!heavy?.usesHeavyAmmo&&(distance===0||heavy?.type==='ranged'&&distance<=weaponMaxDistance(actor,heavy))?heavy:null;
   if(rushAttack)weapon={...(main?.type==='melee'?main:actor.weapons.ranged),saboteurRush:true};
   if(manualAction?.kind==='attack'){
    weapon=actor.weapons[manualAction.slot];
    if(manualAction.reloadShot)weapon={...weapon,quickReloadShot:true,accuracyBonus:(weapon.accuracyBonus??0)-10};
    if(manualAction.mode==='bayonet')weapon=weapon.bayonet;
    else if(manualAction.mode==='single')weapon={...weapon,shots:undefined,damageRolls:undefined,shotPenalty:0,manualSingle:true};
   }
   if(!combat.manual&&actor.reloading){
    actor.reloading=false;
    const targetWeapon=actor.reloadWeapon;
    weapon=actor.professionPerks?.includes('sniper-reload')&&targetWeapon&&distance<=weaponMaxDistance(actor,targetWeapon)?{...targetWeapon,quickReloadShot:true,quickReloadBase:targetWeapon,accuracyBonus:(targetWeapon.accuracyBonus??0)-15}:distance===0?targetWeapon?.bayonet:null;
    actor.reloadWeapon=null;
    say(combat,actor.name+': перезарядка.');
    if(!weapon)continue;
   }
   if(!weapon||distance>0&&(weapon.type!=='ranged'||distance>weaponMaxDistance(actor,weapon))){
    if(distance>0&&(main||actor.weapons?.ranged)){
     actor.distances[target.id]=distance-1;
     actor.ownTurnDone=true;
     say(combat,actor.name+' сближается с '+target.name+' до дистанции '+(distance-1)+'.');
    }else say(combat,actor.name+': нет оружия для дистанции '+distance);
    continue;
   }
   if(weaponJammed(weapon,random)){
    if(combat.manual)combat.frames.push({kind:'jam',actorId:actor.id,targetId:actor.id,weapon:weapon.name??ITEMS[weapon.item]?.name,hp:actor.hp,maxHp:actor.maxHp});
    actor.ownTurnDone=true;
    say(combat,actor.name+': '+(weapon.name??ITEMS[weapon.item]?.name??'оружие')+' заклинило. Ход пропущен.');
    continue;
   }
   if(!combat.manual&&weapon.reloadMain&&(weapon===main||combat.manual&&manualAction?.slot==='main'||weapon.reloadEverySlot||weapon.quickReloadShot)){{const base=weapon.quickReloadBase??weapon;base.reloadCycleShots=(base.reloadCycleShots??0)+1;if(base.reloadCycleShots>=(base.reloadCycle??1)){base.reloadCycleShots=0;actor.reloading=true;actor.reloadWeapon=base;}}}
   if(actor.tauntFirstTurn&&!actor.ownTurnDone){target.accuracy+=10;target.evasion-=20;}
   let sequence=Array.from({length:heroAttackStats(combat.manual&&!['paired','pairedDouble'].includes(manualAction?.mode)?{...actor,dualPistols:false}:actor,weapon,distance).attacks},()=>weapon);
   if(combat.manual&&manualAction?.mode==='single'&&!weapon.quickReloadShot)sequence=[weapon];
   if(combat.manual&&['paired','pairedDouble'].includes(manualAction?.mode))sequence=[main,actor.weapons.ranged].filter(w=>distance<=weaponMaxDistance(actor,w)).flatMap(w=>Array(manualAction.mode==='pairedDouble'?actor.pistolAttacks??2:1).fill(w));
   if(!combat.manual&&dualPistolsActive(actor))sequence=[main,actor.weapons.ranged].filter(w=>distance<=weaponMaxDistance(actor,w)).flatMap(w=>Array(actor.pistolAttacks??1).fill(w));
   else if(!combat.manual&&actor.dualWield&&distance===0&&actor.weapons?.ranged?.type==='melee')sequence=sequence.flatMap(w=>[w,{...actor.weapons.ranged,noStrength:true}]);
   if(!actor.ownTurnDone&&actor.nationality?.openingExtraAttack)sequence.push(weapon);
   if(weapon.usesHeavyAmmo)sequence=sequence.slice(0,Math.min((weapon.shots??1)+(weapon.shots?actor.burstBonus??0:0),actor.heavyAmmo));
   const burst=weapon.shots&&!dualPistolsActive(actor)?[]:null;
   if(weapon.quickReloadShot||rushAttack)sequence=[weapon];
   let primaryAttack=0;
   for(const w of sequence){
    const attackNumber=w===weapon?++primaryAttack:0;
    if(target.hp<=0)break;
    if(combat.manual&&w.type==='ranged'&&!w.isBayonet){
     const slot=['paired','pairedDouble'].includes(manualAction?.mode)?(w===main?'main':'ranged'):manualAction.slot;
     const magazine=actor.jrpgMagazines[slot],cost=w.damageRolls??1;
     if(!w.requiresBeetleBattery&&(!magazine||magazine.rounds<cost))break;
     if(magazine)magazine.rounds-=cost;
    }
    if(w.usesHeavyAmmo){if(!(actor.heavyAmmo>0))break;actor.heavyAmmo--;}
    if(w.flame){
     if(combat.manual)combat.manualEffect={kind:'fire'};
     const targets=[target,...combat.enemies.filter(enemy=>enemy!==target&&enemy.hp>0&&(actor.distances[enemy.id]??0)<=weaponMaxDistance(actor,w))].map(enemy=>({target:enemy,distance:actor.distances[enemy.id]??0}));
     const flameTargets=combat.manual?targets.slice(0,manualAction?.mode==='flameSweep'?2:1):targets;
     const flameWeapon=combat.manual&&manualAction?.mode==='flameSweep'?{...w,accuracyBonus:(w.accuracyBonus??0)-15}:w;
     const hits=flameAttack(actor,flameWeapon,flameTargets,random).map(hit=>{
      const damage=armorDamage(combat,hit.target,hit.target.thermalVulnerable&&hit.dodged?hit.raw*2:hit.raw,'thermal',random);
      return {targetName:hit.target.name,damage,dodged:hit.dodged,ratHp:Math.max(0,hit.target.hp)};
     });
     combat.events.push({type:'огнемёт',turn:combat.round,actorName:actor.name,weapon:w.item,targets:hits});
    }else shot(combat,actor,target,w,distance,random,true,false,burst,(rushAttack?-10:0)+secondStrikeAccuracy(actor,w,attackNumber));
   }
   if(actor.quickRetreat&&!actor.ownTurnDone&&distance===0)for(const id of Object.keys(actor.distances))actor.distances[id]=Math.min(3,actor.distances[id]+1);
   actor.ownTurnDone=true;
  }else if(actor.kolomWeb&&!actor.webUsed){const t=partyEnemyTarget(actor,combat.heroes,random);actor.webUsed=true;const caught=t&&random.int(1,20)+(t.agility??0)<=13;if(caught)t.webMovement=true;if(combat.manual&&t)combat.frames.push({kind:'web',restriction:'movement',actorId:actor.id,targetId:t.id,hit:Boolean(caught),hp:t.hp,maxHp:t.maxHp});say(combat,actor.name+': паутина мешает следующему перемещению.');
  }else if(actor.webAttack){
   actor.plannedAttacks??=combat.heroes.some(h=>h.hp>0&&!h.dead&&!h.entangled)?['web','main']:['main','main'];
   while(actor.hp>0&&actor.plannedAttacks.length){
    const kind=actor.plannedAttacks.shift(),alive=combat.heroes.filter(h=>h.hp>0&&!h.dead),free=alive.filter(h=>!h.entangled);
    const target=free[0]??alive.sort((a,b)=>a.hp-b.hp)[0];if(!target)break;
    const distance=target.distances?.[actor.id]??0;
    if(distance>(kind==='web'?1:0)){for(const hero of alive){hero.distances??={};hero.distances[actor.id]=Math.max(0,(hero.distances[actor.id]??distance)-1);}say(combat,actor.name+' сокращает дистанцию до '+Math.max(0,distance-1)+' вместо атаки.');continue;}
    const spec=kind==='web'?actor.webAttack:actor.mainAttack;
    const hit=shot(combat,actor,target,{...spec,type:kind==='main'?'melee':'ranged',min:spec.damageMin,max:spec.damageMax},distance,random);
    if(kind==='web'&&hit&&target.hp>0){const roll=random.int(1,20),safety=scientistSafetyBonus(target);target.entangled=roll+target.strength+(target.defenseCheckBonus??0)-(target.checkPenalty??0)+safety<=13;say(combat,target.name+': Сила '+roll+' + '+target.strength+(safety?' + '+safety+' (Протокол безопасности)':'')+' против 13 — '+(target.entangled?'опутан':'выстоял')+'.');}
    if(updatePartyCasualties(combat)!=='running'){if(actor.hp>0&&actor.plannedAttacks.length)combat.pendingActor=entry;else{delete actor.plannedAttacks;delete combat.pendingActor;}return combat;}
   }
   delete actor.plannedAttacks;delete combat.pendingActor;
  }else if(actor.firearm){
   const target=partyEnemyTarget(actor,combat.heroes,random);
   if(target){
    const distance=target.distances?.[actor.id]??0;
    const weapon=actor.firearm;
    if(distance>(weapon.maxDistance??Infinity)){
     for(const hero of combat.heroes)if(hero.distances)hero.distances[actor.id]=Math.max(0,(hero.distances[actor.id]??distance)-1);
     say(combat,actor.name+' сближается до '+(distance-1)+'.');
    }else{
     const accuracyBonus=(weapon.accuracyBonus??0)-(weapon.distancePenalty??15)*distance-(weapon.shotPenalty??0);
     const burst=weapon.shots?[]:null;
     for(let shotIndex=0;shotIndex<(weapon.shots??1)&&target.hp>0&&actor.hp>0;shotIndex++){
      shot(combat,actor,target,{...weapon,accuracyBonus},distance,random,false,false,burst);
     }
    }
   }
  }else{
   if(actor.regeneration)actor.hp=Math.min(actor.maxHp,actor.hp+actor.regeneration);
   const target=partyEnemyTarget(actor,combat.heroes,random);if(!target)continue;let distance=target.distances?.[actor.id]??0;
   if(actor.kolomQueen||actor.kolomSlime)actor.attackTurns=(actor.attackTurns??0)+1;actor.kolomSting=actor.kolomQueen&&actor.attackTurns%3===0;if(actor.kolomQueen&&combat.round>(actor.meltedUntil??0))actor.armor=100;
   if(actor.hikeAcid&&distance<=1){actor.attackTurns=(actor.attackTurns??0)+1;const fast=!actor.hikeSlime&&actor.attackTurns%2===0;for(let i=0;i<(fast?2:1)&&target.hp>0;i++)shot(combat,actor,target,{name:distance===0&&actor.hikeSlime?'Кислотный удар':'Кислотный плевок',type:'ranged',min:actor.hikeSlime&&distance===1?20:actor.damageMin,max:actor.damageMax,damageType:'thermal',accuracyBonus:-(actor.distancePenalty??15)*distance-(fast?15:0)},distance,random);}
   else if(actor.kolomSlime&&actor.attackTurns%3===0){const dodged=random.int(1,20)+(target.agility??0)>13;if(!dodged)armorDamage(combat,target,random.int(40,80),'thermal',random);say(combat,actor.name+': радиоактивная слизь — '+(dodged?'уворот':'попадание'));}
   else if(distance>0&&!actor.rush){target.distances[actor.id]=distance-1;say(combat,actor.name+' сближается до '+(distance-1));}
   else if(distance>1){target.distances[actor.id]=distance-1;say(combat,actor.name+' сближается до '+(distance-1));}
   else{const rush=distance===1?actor.rush:null;
    if(actor.doubleStrikeEvery)actor.attackTurns=(actor.attackTurns??0)+1;
    const fast=actor.doubleStrikeEvery&&actor.attackTurns%actor.doubleStrikeEvery===0;
    for(let i=0;i<(fast?2:1)&&target.hp>0;i++)shot(combat,actor,target,{name:fast?'Быстрый удар':rush?'Рывок':actor.attackName??'Укус',type:'melee',armorFactor:actor.armorFactor??(actor.kolomSting?.5:1),min:(actor.kolomSting?70:rush?.min??actor.damageMin)-(fast?20:0),max:(actor.kolomSting?110:rush?.max??actor.damageMax)-(fast?20:0),accuracyBonus:fast?-10:rush?.accuracyBonus??0,damageType:actor.damageType??'physical'},distance,random);
    if(rush)target.distances[actor.id]=0;target.enemyOpeningDone=true;}
  }
  if(updatePartyCasualties(combat)!=='running')return combat;
  }finally{
   if(hero&&combat.manual){delete combat.manualAction;if(actor.manualPrefs){actor.manualPrefs.armed=false;if(actor.manualPrefs.kind==='escapeWeb')actor.manualPrefs.kind='attack';}}
   if(!hero)delete actor.manualArm;
   if(!hero&&combat.pendingActor!==entry){finishSaboteurDebuffs(actor,appliedArmHit,appliedTrip);delete actor.poisonAccuracy;}
   if(applyAfterTurn){applyDelayedDamage(combat,actor);if(combat.status==='running')updatePartyCasualties(combat);}
  }
  if(combat.status!=='running')return combat;
 }
 return combat;
}
