
function technoparkFireHit(mission,fire,targetIndex){
 const unit=mission.units[targetIndex];if(!unit||unit.hp<=0)return null;
 const member=unit.controlled?(unit.hero?profile.campaign.hero:(profile.campaign.companions??[]).find(member=>member.id===unit.memberId)):null;
 const agility=member?Math.max(0,(member.attributes?.agility??0)-(member.spentAttributes?.agility??0)):unit.attributes?.agility??unit.agility??0;
 const spec=fire.spec,raw=rollBetween(spec.min,spec.max),dc=spec.dc+(spec.closeDcBonus&&spec.source&&distance(spec.source,unit)<=1?spec.closeDcBonus:0);
 const result=technoparkAreaDodge(member,{agility,dc,damage:raw,bigExplosion:Boolean(spec.bigExplosion)},fire.kind==='molotov',unit);
 const armor=member?heroSheetCombatStats(member).thermal:unit.thermalArmor??0;
 const {damage,protectedHit}=banditGuardDamage(unit,result.damage>armor?result.damage-armor:rollBetween(1,9),true);
 unit.hp=Math.max(0,unit.hp-damage);
 if(member&&!protectedHit){const pain=technoparkPainCheck(damage,unit.hp,unit.maxBattleHealth??expeditionHealthLimit(member),member);if(pain&&!pain.passed){unit.firePain=pain.note;if(targetIndex===technoparkPlayerIndex(mission)){mission.painPending=true;mission.painNote=pain.note;}}}
 return {...result,damage,target:targetIndex,kind:fire.kind};
}
function technoparkFireTerminal(mission){
 if(!mission.units.some(unit=>(unit.hero||unit.ally||unit.controlled)&&unit.hp>0)){mission.stage='defeat';mission.fireZones=[];}
 else if(!mission.units.some(unit=>!unit.hero&&!unit.ally&&!unit.controlled&&unit.hp>0)){Object.assign(mission,finishTechnoparkFight(mission),{fireZones:[]});}
}
function technoparkFireMovement(mission,unit,from){
 const fires=HexFireZones.entries(mission,from,unit);if(!fires.length||unit.hp<=0)return;
 const before=structuredClone(mission.units),index=mission.units.indexOf(unit),results=[];
 for(const fire of fires){const result=technoparkFireHit(mission,fire,index);if(result)results.push(result);}
 if(results.length)(mission.enemyFrames??=[]).push({actor:index,units:before,fireDamage:results,note:unit.name+' · вошёл в огонь'});
 technoparkFireTerminal(mission);
}
function technoparkFireOwnerTurn(mission,index){
 const ticks=HexFireZones.beginOwnerTurn(mission,index);if(!ticks.length)return mission;
 const before=structuredClone(mission.units),results=[];
 for(const {fire,victimId}of ticks){const result=technoparkFireHit(mission,fire,victimId);if(result)results.push(result);}
 if(results.length)(mission.enemyFrames??=[]).push({actor:index,units:before,fireDamage:results,note:'Молотов · повторный урон от горения'});
 technoparkFireTerminal(mission);return mission;
}
