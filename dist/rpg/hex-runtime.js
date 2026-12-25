
function technoparkPlayerIndex(mission=profile.campaign.technopark){return mission?.playerUnit??0;}
function technoparkActor(mission=profile.campaign.technopark){const index=technoparkPlayerIndex(mission);return index===0?profile.campaign.hero:(profile.campaign.companions??[]).find(member=>member.id===mission?.units?.[index]?.memberId)??profile.campaign.hero;}
function technoparkMemberChanges(member,changes){if(!changes.hero||member===profile.campaign.hero||(changes.hero.id!==member.id))return changes;return {...changes,hero:profile.campaign.hero,companions:(changes.companions??profile.campaign.companions??[]).map(hero=>hero.id===member.id?changes.hero:hero)};}
function technoparkTurnState(mission){if(mission.resources)return mission.resources;const state=RpgHexTurns.create(mission.moveBudget??heroHexMovement(technoparkActor(mission)));if(mission.acted)state.main=0;if(mission.steps!=null)RpgHexTurns.walk(state,Math.max(0,state.budget-mission.steps));return state;}
function technoparkSyncTurn(mission,previous){
 if(mission.stage!=='battle')return mission;
 const sameTurn=previous?.stage==='battle'&&(previous.playerUnit??0)===(mission.playerUnit??0)&&!mission.turnReset;
 const state=structuredClone(technoparkTurnState(!mission.resources&&sameTurn?previous:mission));
 if(previous?.stage==='battle'&&(previous.playerUnit??0)===(mission.playerUnit??0)&&!mission.turnReset){
  if(mission.turnOperation==='run')RpgHexTurns.run(state);
  else if(mission.turnOperation==='extra')RpgHexTurns.grant(state,mission.grantFullTurn);
  else{if(mission.acted&&!previous.acted)RpgHexTurns.spendMain(state);if(mission.wholeMoveSpent)RpgHexTurns.spendWholeMove(state);else if(mission.steps<(previous.steps??0))RpgHexTurns.walk(state,previous.steps-mission.steps);}
 }
 if(mission.grantActionKind)RpgHexTurns.grantAction(state,mission.grantActionKind);
 return {...mission,grantActionKind:undefined,resources:state,steps:RpgHexTurns.total(state),acted:state.main===0,movementChoice:RpgHexTurns.hasWholeMove(state)?null:'spent',turnReset:undefined,turnOperation:undefined,grantFullTurn:undefined,wholeMoveSpent:undefined};
}
let technoparkAutoEndTimer;
function technoparkCanActivateExtra(mission){const actor=technoparkActor(mission);if(!actor.rpgOrigin||!['italy_quick','krasnodar_athlete'].includes(actor.nationality)||mission.originExtraUsed||!mission.acted||!treatmentStrength(actor))return false;return RpgHexTurns.grant(structuredClone(technoparkTurnState(mission)),actor.nationality==='italy_quick');}
function hasAffordableMovementPerk(mission) {
 if(mission.treatmentTurnSkipped)return false;
 const hero=technoparkActor(mission);
 return movementPerkOptions(mission,hero).some(([kind,,free]) =>
  (free||painAttributeAvailable(hero,"strength")||painAttributeAvailable(hero,"perception")) &&
  RpgHexTurns.grantAction(structuredClone(technoparkTurnState(mission)),kind));
}
function scheduleTechnoparkAutoEnd(mission){
 clearTimeout(technoparkAutoEndTimer);
 if(mission.stage!=='battle'||technoparkAnimating||mission.painPending)return;
 const actor=mission.units?.[technoparkPlayerIndex(mission)];
 if(isLivingAlliedCombatant(actor)&&(!mission.acted||mission.steps>0||technoparkCanActivateExtra(mission)||hasAffordableMovementPerk(mission)))return;
 technoparkAutoEndTimer=setTimeout(()=>{if(profile.campaign.technopark===mission&&!technoparkAnimating)endTechnoparkTurn();},180);
}
function beginTechnoparkPlayerTurn(mission,index){
 mission=technoparkFireOwnerTurn(mission,index);if(mission.stage!=='battle')return mission;
 const unit=mission.units[index];if(!unit)return mission;
 const member=index===0?profile.campaign.hero:(profile.campaign.companions??[]).find(hero=>hero.id===unit.memberId);
 const hiddenMovement = Boolean(unit.hiddenInBattle && hasAnyPerk(member, "hunter-19", "saboteur-13"));
 const moveBudget=heroHexMovement(member??profile.campaign.hero)+Number(hiddenMovement);
 const bonuses=member?.hexActionBonuses??{};if(unit.hp<=0)return {...mission,playerUnit:index,activeUnit:index,turnReset:true,resources:RpgHexTurns.create(moveBudget,0,0),steps:0,acted:true,painPending:false};
 const units=mission.units.map((entry,slot)=>slot===index?{...entry,defensiveStance:undefined,sniperAim:entry.sniperAim?{...entry.sniperAim,ready:true}:undefined,precisionBonus:undefined,assaultDashUsed:false,perkActions:{},painTolerated:false,firePain:undefined}:entry);
 const skipTreatment=Boolean(unit.skipTreatmentTurn);
 delete units[index].skipTreatmentTurn;
 units[index].hiddenMovementAdded = Boolean(hiddenMovement);
 return {...mission,units,weaponSlot:undefined,aimTarget:"body",fireMode:"single",...unit.hexSettings,playerUnit:index,activeUnit:index,moveBudget,resources:skipTreatment?RpgHexTurns.create(moveBudget,0,0):RpgHexTurns.create(moveBudget,1+(bonuses.main??0),1+(bonuses.movement??0)),turnReset:true,acted:skipTreatment,steps:skipTreatment?0:moveBudget,movementChoice:null,aimBonus:0,attack:null,grenadeTarget:null,flameTarget:null,painPending:!skipTreatment&&Boolean(unit.firePain),painNote:unit.firePain,originExtraUsed:skipTreatment||Boolean(unit.originExtraUsed),intoxication:unit.intoxication??0,feintTarget:null,treatmentTurnSkipped:skipTreatment,combatNote:skipTreatment?unit.name+" · пропускает ход после лечения.":mission.combatNote};
}
function technoparkBlocked(mission){return new Set((mission?.obstacles??[]).map(cell=>key(cell.q,cell.r)));}
function technoparkFeedback(arena,unit,index,{damage=0,hit=true,kind='',critical=false,piercing=false,aimPart='',dodged=false,bigExplosion=false}={}){
 const effects=technoparkEffects(arena);const [x,y]=technoparkCellCenter(unit.q,unit.r),label=document.createElementNS(arena.namespaceURI,'text'),healing=kind==='heal'||kind==='regeneration';
 label.setAttribute('x',x);label.setAttribute('y',y-40);label.setAttribute('text-anchor','middle');label.setAttribute('class','hex-feedback');label.style.fill=healing?'#78ff9c':bigExplosion||critical?'#ff4545':piercing||kind==='blast'&&!dodged?'#ffdc45':'white';label.textContent=!hit?'Промах':(bigExplosion?'Большой взрыв! · ':critical?'КРИТ · ':'')+(dodged?'Увернулся · ':'')+(healing?'+':'−')+Math.round(damage);effects.append(label);setTimeout(()=>label.remove(),1500);
 const figure=arena.querySelector('[data-hex-sprite="'+index+'"] image');if(hit)figure?.animate([{filter:healing?'brightness(1.7) sepia(1) saturate(5) hue-rotate(70deg)':'brightness(0) invert(1)'},{filter:'none'},{filter:healing?'brightness(1.7) sepia(1) saturate(5) hue-rotate(70deg)':'brightness(0) invert(1)'},{filter:'none'}],{duration:500});
 const part={head:'В голову',arm:'В руку',leg:'В ногу'}[aimPart];if(hit&&part){const text=document.createElementNS(arena.namespaceURI,'text');text.setAttribute('x',x);text.setAttribute('y',y-53);text.setAttribute('text-anchor','middle');text.setAttribute('class','hex-feedback');text.textContent=part;effects.append(text);setTimeout(()=>text.remove(),1500);}
}

function technoparkEffects(arena){let fx=arena.querySelector('#rpg-hex-effects');if(!fx){fx=document.createElementNS(arena.namespaceURI,'g');fx.id='rpg-hex-effects';fx.setAttribute('pointer-events','none');arena.append(fx);}return fx;}

function observeTechnoparkDeaths(mission){const arena=get('technopark-grid');HexDeathAnimator.observe(arena,mission.units.map((unit,id)=>{const [x,y]=technoparkCellCenter(unit.q,unit.r);return {id,hp:unit.hp,enemy:!unit.hero&&!unit.ally&&!unit.controlled,x,y,node:arena.querySelector('[data-hex-sprite="'+id+'"] image')};}));return HexDeathAnimator.pending(arena);}

function technoparkGrenadeDot(arena,path,duration){const dot=document.createElementNS(arena.namespaceURI,'circle'),motion=document.createElementNS(arena.namespaceURI,'animateMotion');dot.setAttribute('r','2.8');dot.setAttribute('fill','#ffd36b');dot.setAttribute('stroke','#263026');dot.setAttribute('stroke-width','.7');dot.setAttribute('pointer-events','none');motion.setAttribute('path',path);motion.setAttribute('dur',duration+'ms');motion.setAttribute('begin','indefinite');motion.setAttribute('fill','freeze');dot.append(motion);arena.append(dot);motion.beginElement?.();return ()=>dot.remove();}
