/* Bridge between SSM persisted encounters and the existing RPG hex engine. */
function rqStartBattle(group,after,arena,first=false,resume=false){
 const c=structuredClone(profile.campaign),q=c.resourceQuest,s=rqSite(q);
 if(!q||!['road','site','enemy-preview'].includes(q.stage))return;
 q.previousTechnopark??=c.technopark;if(!resume)q.battleReturn=q.stage;q.battleGroup=group;q.battleAfter=after;
 s.enemies??={};
 if(!s.enemies[group])s.enemies[group]=rqEnemyGroup(group,c);
 if(!resume){
  for(const enemy of s.enemies[group])if(!enemy.knowledge){
   const dc=11+(enemy.level??(enemy.name==='Матёрый Страж'?4:2));
   if(enemy.weapon){const level=Math.max(...rqRoster(c,false).map(h=>h.level??1)),die=rollBetween(1,20);enemy.knowledge={success:die+level>=dc,total:die+level,dc};rqLog(q,`${enemy.name}: оценка противника ${die} + уровень ${level} = ${die+level} / ${dc}.`);}
   else enemy.knowledge=rqCheck(c,q,arena==='interior'&&q.battleReturn==='tunnel'?'tunnelLore':'survival',dc);
  }
  q.pendingBattle={group,after,arena,first};q.stage='enemy-preview';rqSave(c);return;
 }
 delete q.pendingBattle;
 if(group==='sentry'&&s.newSentry){s.enemies[group].unshift(rqEnemyGroup('sentry',c)[0]);s.newSentry=false;}
 const enemies=structuredClone(s.enemies[group]);
 const units=rqRoster(c,false).map((h,i)=>({hero:i===0,controlled:true,memberId:h.id,name:h.name,hp:heroCurrentHealth(h),maxBattleHealth:expeditionHealthLimit(h),agility:h.attributes?.agility??0,armor:heroSheetCombatStats(h).physical,thermalArmor:heroSheetCombatStats(h).thermal,headArmor:heroSheetCombatStats(h).headArmor,q:0,r:i}));
 const width=arena==='alley'?12:15,height=arena==='alley'?5:8;
 if(c.guest?.resourceMolchun&&!c.guest.dead)units.push({ally:true,guest:true,memberId:c.guest.id,name:'Молчун',hp:heroCurrentHealth(c.guest),maxBattleHealth:430,agility:3,armor:heroSheetCombatStats(c.guest).physical,thermalArmor:heroSheetCombatStats(c.guest).thermal,headArmor:50,q:0,r:3,resourceMolchun:true,ammo:10});
 enemies.forEach((e,i)=>{const r=i%height;e.r=r;e.q=width-2-Math.floor(r/2)-Math.floor(i/height);});units.push(...enemies);
 placeBattleFormation(units,c.battleFormation,width,height);
 const order=units.map((u,i)=>({i,n:rollBetween(1,20)+(u.agility??0)})).sort((a,b)=>b.n-a.n).map(x=>x.i);
 if(first){const i=rqPick(order.filter(i=>units[i].controlled));order.splice(order.indexOf(i),1);order.unshift(i);}
 let m={resourceBattle:true,kind:'guard',stage:'battle',battleTitle:group,arenaProfile:arena==='alley'?'tunnel':'open',arenaImage:resourceBattleArenas[arena][0],environment:arena==='interior'?'indoor':'surface',units,order,gridVersion:2,round:1,hp:units[0].hp,playerUnit:0,checks:[],obstacles:[],lighting:arena==='interior'?'bright':'sun',revision:0,participants:rqRoster(c,false).map(h=>rqKey(h,c))};
 q.stage='battle';c.technopark=m;if(!save({...profile,campaign:c}))return;
 configureRpgHexArena(m);const i=order.find(i=>units[i].controlled);m=runTechnoparkEnemyTurns(m,order.slice(0,order.indexOf(i)));m=beginTechnoparkPlayerTurn(m,i);saveTechnopark(m);
}
function rqEnemyGroup(group,c){
 const guard=()=>({name:'Страж',hp:210,maxBattleHealth:210,agility:2,armor:17,thermalArmor:0,evasion:45,accuracy:85,damageMin:30,damageMax:100,experience:15});
 if(['roadGuards','gateGuards','siteGuards','sentry'].includes(group)){const a=Array.from({length:rollBetween(2,4)},guard);if(rollBetween(1,100)<=20)a.push({...guard(),name:'Матёрый Страж',hp:330,maxBattleHealth:330,damageMin:50,damageMax:150,experience:45});return a;}
 if(group==='dogs')return Array.from({length:rollBetween(3,5)},()=>({name:'Заражённая собака',hp:140,maxBattleHealth:140,agility:3,armor:0,evasion:45,accuracy:85,damageMin:40,damageMax:100,experience:13}));
 if(group==='spiders')return rollBetween(1,100)<=65?Array.from({length:rollBetween(2,4)},()=>({name:'Кислотный паук',hp:200,maxBattleHealth:200,agility:4,armor:15,thermalArmor:5,evasion:45,accuracy:93,damageMin:40,damageMax:85})): [{name:'Кислотный Паукан',hp:340,maxBattleHealth:340,agility:4,armor:0,thermalArmor:0,evasion:35,accuracy:90,damageMin:30,damageMax:120,damageType:'thermal'}];
 const kits=[['ak74','kazakVest','kaBar',20,1],['browning','ghoulJacket','machete',5,1],['mosin','pilotJacket','kaBar',15,2],['sawedOff','shieldUni','machete',10,2],['bastard','metalMediumArmor','machete',30,1]];
 return Array.from({length:group==='caravan'?3:rqRoster(c,false).length+1},(_,i)=>{
  const trader=group==='caravan'&&i===2,guard=group==='caravan'&&!trader;
  const kit=guard?['ak74','kazakVest','kaBar',30,0]:trader?['mr73','ghoulJacket','machete@1',24,2]:kits[i<5?i:rollBetween(0,4)];
  const armor=stationItem(kit[1]),weapon=stationItem(kit[0]);
  return {name:trader?'Торговец':guard?'Охранник':'Мародёр Треф',hp:guard?265:225,maxBattleHealth:guard?265:225,agility:guard?2:3,armor:armor?.combatStats?.armor??0,thermalArmor:armor?.combatStats?.thermalArmor??0,headArmor:group==='caravan'?30:0,accuracy:90,weapon:kit[0],bodyItem:kit[1],melee:kit[2],ammo:kit[3],molotovs:kit[4],pipeGrenades:guard?1:0,trader,guard,weaponCapacity:weapon?.loading?.capacity??1,loaded:Math.min(kit[3],weapon?.loading?.capacity??1),sprite:'fighter-male-medium.webp',perks:guard?['assault-10','assault-40']:trader?['saboteur-26','bandit-dodge-1']:['bandit-movement-1','bandit-dodge-1']};
 });
}
function createResourceMolchun(){return {id:'station-molchun',resourceMolchun:true,name:'Молчун',portraitAsset:'molchun.jpg',profession:'hunter',level:5,health:430,currentHealth:430,attributes:{strength:3,agility:3,intelligence:2,perception:5},skills:['lightWeapons','throwing','survival','awareness','traps','stealth','medicine'].map(id=>({id,learnedAtLevel:1})),equipment:{weapon:'mosin',secondaryWeapon:'brenTen',armor:'plasticGuardArmor@1',helmet:'tabletopHelmet50',protective:'protectiveSuit@3'},loadedWeapons:{weapon:{ammo:'rifleAmmo',rounds:5},secondaryWeapon:{ammo:'pistolAmmo',rounds:10}},filters:20,doctorKits:4,quickEquipment:{slots:['tinGrenade','molotov','pipeGrenade','combatStimulator']}};}
function rqSentryShot(h,slot){let fight=false;rqTxn((c,q,s)=>{const a=rqRoster(c).find(x=>x.id===h.id),w=stationItem(a.equipment[slot]),load=a.loadedWeapons[slot];if(!load?.rounds)return;load.rounds--;s.enemies??={};s.enemies.sentry??=rqEnemyGroup('sentry',c);const sentry=s.enemies.sentry[0];if(rollBetween(1,100)<=75+5*(a.level??1)){sentry.hp=Math.max(0,sentry.hp-2*Math.max(0,rollBetween(w.hex.min,w.hex.max)-(sentry.headArmor??0)));}if(!sentry.hp)rqAfterRoad(c,q);else fight=true;});if(fight)rqStartBattle('sentry','road','alley');}
function finishResourceCombat(m,changes={}){
 const c=structuredClone({...profile.campaign,...changes}),q=c.resourceQuest,s=rqSite(q);if(q.stage!=='battle')return;
 for(const u of m.units.filter(u=>u.controlled||u.resourceMolchun)){const h=rqRoster(c).find(h=>h.id===u.memberId);if(h){h.currentHealth=u.hp;if(m.infectedMembers?.includes(h.id))h.resourceInfected=true;}}
 s.enemies[q.battleGroup]=m.units.filter(u=>!u.controlled&&!u.ally&&!u.hero).map(u=>({...u}));
 if(m.stage==='defeat'){q.stage='defeat';c.lossReason='В вылазке никто не выжил.';rqSave(c);return;}
 for(const h of rqRoster(c))if(heroCurrentHealth(h)<=0)h.currentHealth=1;
 c.technopark=q.previousTechnopark;q.stage=q.battleReturn;
 if(m.resourceRetreat){rqLog(q,'Группа отступила. Здоровье врагов сохранено.');if(q.battleGroup==='sentry'){s.newSentry=true;q.roadState='sentry';}} 
 else if(q.battleAfter==='road'||q.battleAfter==='trader')rqAfterRoad(c,q,true);
 else{s.cleared=true;q.siteState='search';if(m.units.some(u=>(u.controlled||u.ally)&&u.hp>0&&u.hp<(u.maxBattleHealth??120))){q.stage='heal';q.afterHeal='site';}}
 const killed=s.enemies[q.battleGroup].filter(e=>e.hp<=0&&!e.rewarded);
 for(const e of killed){e.rewarded=true;for(const h of rqRoster(c,false))h.experience=(h.experience??0)+technoparkExperienceAmount(h,e.experience??0);
  if(e.weapon){rqAdd(c,e.weapon);rqAdd(c,e.bodyItem);rqAdd(c,e.melee);if(e.ammo>0){const id=stationItem(e.weapon).loading.types[0];rqAdd(c,id,e.ammo);}if(e.pipeGrenades)rqAdd(c,'pipeGrenade',e.pipeGrenades);if(e.molotovs)rqAdd(c,'molotov',e.molotovs);}
  else if(q.battleGroup==='dogs'){if(rollBetween(1,100)<=50)rqAdd(c,'leather');if(rollBetween(1,100)<=50)rqAdd(c,'bones',rollBetween(1,2));if(rollBetween(1,100)<=10)rqAdd(c,'toughLeather');}
  else if(/Страж/.test(e.name)){rqAdd(c,'leather');if(rollBetween(1,100)<=55)rqAdd(c,'fullLeather');if(rollBetween(1,100)<=30)rqAdd(c,'sharpClaws');if(rollBetween(1,100)<=10)rqAdd(c,'toughLeather');}
 }
 if(!m.resourceRetreat&&q.battleGroup==='caravan'){
  rqTraderStock(s);for(const row of s.stock){if(row.id==='gasMaskFilter')c.hero.resources.filters=(c.hero.resources.filters??0)+row.qty;else if(row.qty)rqAdd(c,row.id,row.qty);row.qty=0;}
  c.factionReputation??={};c.factionReputation.clubs=(c.factionReputation.clubs??0)-2;
 }
 if(!m.resourceRetreat&&q.battleGroup==='bandits'){c.factionReputation??={};c.factionReputation.clubs=(c.factionReputation.clubs??0)-1;}
 if(q.battleGroup==='dogs'&&rqRoster(c,false).some(h=>h.resourceInfected)){
  q.afterInfection=q.stage==='heal'?'heal':'site';q.stage='infection';q.infectionHandled=[];q.failedInfection=[];
 }
 rqSave(c);
}
function settleResourceCampaign(next,previous){
 const c=next.campaign,old=previous?.campaign;if(!c||!old)return;
 const quest=c.resourceQuest;
 if(quest&&quest!==old.resourceQuest&&rqLogScene(quest)!==rqLogScene(old.resourceQuest)){
  quest.sceneRecordStart=Math.min(old.resourceQuest?.records?.length??0,quest.records?.length??0);
 }
 const gain=(c.hero.resources?.money??0)-(old.hero.resources?.money??0);
 if(c.molchunDebt>0&&gain>0){const paid=Math.min(c.molchunDebt,gain);c.hero.resources.money-=paid;c.molchunDebt-=paid;}
 const bath=c.stationLife?.rest;if((Array.isArray(bath)?bath:[bath]).some(x=>['bath','sauna'].includes(x)))rqMap(c,h=>{if(h.resourceWeakness){h={...h};delete h.resourceWeakness;}return h;});
}
function renderResourceRetreat(m,actions){actions.append(rosterButton('Отступить · Скрытность / побег',()=>{if(profile.campaign.technopark!==m||m.acted)return;const next=structuredClone(m),index=technoparkPlayerIndex(m),h=technoparkActor(m);const ok=rollBetween(1,20)+rqSkill(h,'athletics')>=12;next.acted=true;if(ok){next.units[index].escaped=true;next.units[index].hp=Math.max(1,next.units[index].hp);next.order=next.order.filter(i=>i!==index);}if(next.units.filter(u=>u.controlled&&u.hp>0).every(u=>u.escaped)){next.resourceRetreat=true;next.stage='guard-aftermath';}saveTechnopark(next);if(next.stage==='battle')endTechnoparkTurn();},m.acted));}
function resourceEnemyTurn(m,index,frames){
 const u=m.units[index];
 if(u.resourceMolchun){const target=m.units.find(x=>!x.controlled&&!x.ally&&x.hp>0);if(!target)return;const w=stationItem(profile.campaign.guest.equipment.weapon);const hit=rollBetween(1,100)<=90,damage=hit?Math.max(0,rollBetween(w.hex.min,w.hex.max)+10-(target.armor??0)):0;target.hp=Math.max(0,target.hp-damage);frames.push({actor:index,delay:500,units:structuredClone(m.units),note:'Молчун → '+target.name,attack:{target:m.units.indexOf(target),hit,damage}});if(!m.units.some(x=>!x.controlled&&!x.ally&&x.hp>0)){Object.assign(m,finishTechnoparkFight(m));}return;}
 const targets=m.units.filter(x=>(x.controlled||x.ally)&&x.hp>0&&!x.escaped).sort((a,b)=>distance(u,a)-distance(u,b)),target=targets[0];if(!target)return;
 if(u.name==='Кислотный Паукан'&&!target.resourceEntangled&&distance(u,target)<=5){const member=target.controlled?technoparkActor({...m,playerUnit:m.units.indexOf(target)}):profile.campaign.guest;if(rollBetween(1,20)+(member.attributes?.strength??0)<13)target.resourceEntangled=true;const d=Math.max(0,rollBetween(15,90)-(target.thermalArmor??0));target.hp=Math.max(0,target.hp-d);frames.push({actor:index,delay:500,units:structuredClone(m.units),note:'Кислотная паутина',attack:{target:m.units.indexOf(target),hit:true,damage:d}});if(!m.units.some(isLivingAlliedCombatant))m.stage='defeat';return;}
 const adjacent=distance(u,target)<=1;
 if(u.weapon){resourceHumanTurn(m,u,index,targets,frames);return;}
 advanceTechnoparkUnit(u,target,m.units,u.moveBudget??4,undefined,m);
 if(distance(u,target)>1){advanceTechnoparkUnit(u,target,m.units,u.moveBudget??4,undefined,m);return;}
 const strike=technoparkEnemyStrike({damage:rollBetween(u.damageMin??30,u.damageMax??100),accuracy:u.accuracy??100,armor:u.damageType==='thermal'?target.thermalArmor??0:target.armor??0,headArmor:target.headArmor??0,headAimChance:0});target.hp=Math.max(0,target.hp-strike.damage);
 if(m.battleTitle==='dogs'&&strike.damage>0){const member=technoparkActor({...m,playerUnit:m.units.indexOf(target)});if(!member.resourceInfected&&rollBetween(1,20)+(member.attributes?.strength??0)<12){m.infectedMembers??=[];if(!m.infectedMembers.includes(member.id))m.infectedMembers.push(member.id);}}
 frames.push({actor:index,delay:500,units:structuredClone(m.units),note:u.name+' → '+target.name,attack:{target:m.units.indexOf(target),...strike}});
 if(m.battleTitle==='dogs'&&adjacent&&target.hp>0){const second=technoparkEnemyStrike({damage:rollBetween(40,100),accuracy:85,armor:target.armor??0,headArmor:target.headArmor??0,headAimChance:0});target.hp=Math.max(0,target.hp-second.damage);if(second.damage>0&&target.controlled){const member=technoparkActor({...m,playerUnit:m.units.indexOf(target)});if(!member.resourceInfected&&rollBetween(1,20)+(member.attributes?.strength??0)<12){m.infectedMembers??=[];if(!m.infectedMembers.includes(member.id))m.infectedMembers.push(member.id);}}frames.push({actor:index,delay:500,units:structuredClone(m.units),note:'Второй укус',attack:{target:m.units.indexOf(target),...second}});}
 if(!m.units.some(isLivingAlliedCombatant))m.stage='defeat';
}
function renderResourceWebEscape(m,actions){actions.append(rosterButton('Выпутаться · Сила 13 · действие',()=>{if(profile.campaign.technopark!==m||m.acted)return;const next=structuredClone(m),i=technoparkPlayerIndex(m),h=technoparkActor(m);if(rollBetween(1,20)+effectiveHeroAttribute(h,'strength')>=13)next.units[i].resourceEntangled=false;next.acted=true;saveTechnopark(next);},m.acted));}
function resourceHumanTurn(m,u,index,targets,frames){
 const target=targets[0],grenade=u.pipeGrenades>0?'pipeGrenade':u.molotovs>0?'molotov':null;
 const canThrow=grenade&&distance(u,target)<=5&&(grenade==='pipeGrenade'||!u.trader&&u.ammo<=0||targets.some(t=>t!==target&&distance(t,target)<=1));
 if(canThrow){
  const item=stationItem(grenade);if(grenade==='pipeGrenade')u.pipeGrenades--;else u.molotovs--;
  for(const t of targets.filter(t=>distance(t,target)<=1)){const raw=rollBetween(item.hex.min,item.hex.max),d=Math.max(0,raw-(grenade==='molotov'?t.thermalArmor??0:t.armor??0));t.hp=Math.max(0,t.hp-d);frames.push({actor:index,delay:500,units:structuredClone(m.units),note:u.name+' бросает '+item.title,attack:{target:m.units.indexOf(t),hit:true,damage:d}});}
 }else if(u.ammo>0){
  const w=stationItem(u.weapon);if(distance(u,target)>(w.hex.range??3))advanceTechnoparkUnit(u,target,m.units,4,undefined,m);
  if(!u.loaded){u.loaded=Math.min(u.weaponCapacity,u.ammo);frames.push({actor:index,delay:500,units:structuredClone(m.units),note:u.name+' перезаряжается.'});return;}
  const shots=Math.min(u.ammo,u.loaded,w.hex.fullBurst?w.hex.shots:1);u.ammo-=shots;u.loaded-=shots;
  for(let i=0;i<shots;i++){const strike=technoparkEnemyStrike({damage:rollBetween(w.hex.min,w.hex.max),accuracy:90-(w.hex.fullBurst?w.hex.shotPenalty??0:0)-Math.max(0,distance(u,target)-(w.hex.range??3))*5,armor:target.armor??0,headArmor:target.headArmor??0,headAimChance:0});target.hp=Math.max(0,target.hp-strike.damage);frames.push({actor:index,delay:500,units:structuredClone(m.units),note:u.name+' → '+target.name,attack:{target:m.units.indexOf(target),...strike}});}
 }else{
  advanceTechnoparkUnit(u,target,m.units,4,undefined,m);if(distance(u,target)<=1){const w=stationItem(u.melee),d=Math.max(0,rollBetween(w.hex.min,w.hex.max)-(target.armor??0));target.hp=Math.max(0,target.hp-d);frames.push({actor:index,delay:500,units:structuredClone(m.units),note:u.name+' атакует холодным оружием.',attack:{target:m.units.indexOf(target),hit:true,damage:d}});}
 }
 if(!m.units.some(isLivingAlliedCombatant))m.stage='defeat';
}
