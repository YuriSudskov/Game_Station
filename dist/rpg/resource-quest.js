/* SSM 01-1: persisted scenario, independent station/expedition clocks. */
const resourcePlaces=[
 ['Заброшенный склад','Коммерческие склады','warehouse.webp'],['Металлообрабатывающий завод','Завод металла','workshop.webp'],
 ['Автомобильное производство','Автомобильный завод','arena.png'],['Цех электроники','Завод электроприборов','parts.webp'],
 ['Склад электротоваров','Завод электроприборов','warehouse.webp'],['Мастерская электровелосипедов','Склад самокатов','workshop.webp'],
 ['Сервис генераторов','Ремонт авто','parts.webp'],['Личный поиск · Гаражи','Гаражи','workshop.webp']];
const resourceGoals=['Партия аккумуляторов','Партия легкоплавких металлов','Ящик запчастей','Ящик ремонтных комплектующих'];
const resourceRoads=['Стражи на пути','Разрушенный мост','Закрытые ворота','Торговец с охраной','Магнитная ловушка','Погибший сталкер','ЭМИ-аномалия'];
const resourceEncounters=['Мародёры Треф','Стражи в здании','Пауки','Схрон и ловушки','Заражённые собаки'];
const resourceBattleArenas={street:['resource-art/arenas/street-wide-v1.png','Улица'],alley:['resource-art/arenas/alley-narrow-v1.png','Переулок'],interior:['resource-art/arenas/interior-wide-v1.png','Внутри здания']};
function resourceBattleArena(q){return resourceBattleArenas[q.stage==='site'?'interior':rqSite(q)?.road===1?'alley':'street'];}
function resourceQuestActive(c=profile.campaign){return Boolean(c?.resourceQuest&&!['complete','defeat'].includes(c.resourceQuest.stage));}
function resourceQuestUnlocked(c=profile.campaign){return Boolean(c&&campaignAchievements(c).has('technopark-tunnel')&&!needsStationRoutine(c));}
function rqKey(h,c=profile.campaign){return h.id===c.hero.id?'main':h.id;}
function rqRoster(c=profile.campaign,guest=true){return [c.hero,...(c.companions??[]),...(guest&&c.guest?.resourceMolchun?[c.guest]:[])].filter(h=>!h.dead);}
function rqAll(c){return [c.hero,...(c.companions??[]),...(c.reserveCompanions??[]),...(c.guest?[c.guest]:[])];}
function rqMap(c,fn){c.hero=fn(c.hero);c.companions=(c.companions??[]).map(fn);c.reserveCompanions=(c.reserveCompanions??[]).map(fn);if(c.guest)c.guest=fn(c.guest);}
function rqSite(q){return q.sites?.[q.current];}
function rqLog(q,t){(q.records??=[]).push(t);}
function rqLogScene(q){
 return q ? [q.stage,q.current,q.stage==='road'?q.roadState:q.stage==='site'?q.siteState:null].join('|') : '';
}
function rqPick(a){return a[rollBetween(0,a.length-1)];}
function rqShuffle(a){a=[...a];for(let i=a.length-1;i;i--){const j=rollBetween(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;}
function rqMoney(c,n){c.hero.resources??={};c.hero.resources.money=(c.hero.resources.money??0)+n;}
function rqSave(c,render=true){c.resourceQuest.revision=(c.resourceQuest.revision??0)+1;if(save({...profile,campaign:c})&&render)openResourceQuest();}
function rqTxn(fn){if(!resourceQuestActive())return;const c=structuredClone(profile.campaign),q=c.resourceQuest;fn(c,q,rqSite(q));rqSave(c);}
function rqButton(label,fn,disabled=false){const rev=profile.campaign.resourceQuest.revision;const b=rosterButton(label,()=>{if(profile.campaign.resourceQuest.revision===rev)fn();},disabled);get('resource-actions').append(b);return b;}
function rqPerkPenalty(h){return h.resourceSick||h.resourceWeakness?2:0;}
function rqArmorPenalty(h,skill){if(!['stealth','athletics','escape'].includes(skill))return 0;const a=stationItem(h.equipment?.armor)?.armorClass;return ['heavy','superheavy'].includes(a)?5:a==='medium'?3:a==='light'?1:0;}
function rqSkill(h,id){return (Object.hasOwn(h.attributes??{},id)?effectiveHeroAttribute(h,id):skillCheckValue(h,id))-rqPerkPenalty(h)-rqArmorPenalty(h,id);}
function rqCheck(c,q,id,dc,chosen,bonus=0){
 const h=chosen??rqRoster(c).sort((a,b)=>rqSkill(b,id)-rqSkill(a,id))[0];
 const modifier=rqSkill(h,id)+bonus,die=rollBetween(1,20),total=die+modifier,success=total>=dc;
 rqLog(q,`${h.name}: ${id} ${die} + ${modifier} = ${total} / ${dc} — ${success?'успех':'провал'}.`);
 if(success&&!h.resourceMolchun){
  const xp=technoparkExperienceAmount(h,5);
  h.experience=(h.experience??0)+xp;
  (q.checkAwards??=[]).push({name:h.name,id,dc,total,xp});
 }
 return {success,total,hero:h};
}

function renderResourceExperience(q){
 const summary=document.createElement('section');
 const heading=document.createElement('h3');
 heading.textContent='Начисленный опыт';
 summary.append(heading);
 const lines=[...(q.awards??[]).map(award=>'За задание · '+award)];
 for(const award of q.checkAwards??[]){
  const skill=Object.values(skillGroups).flat().find(([id])=>id===award.id)?.[1] ??
   attributes.find(([id])=>id===award.id)?.[1] ?? award.id;
  lines.push(award.name+' · '+skill+' · '+award.total+' / '+award.dc+' · +'+award.xp+' опыта');
 }
 const list=document.createElement('ul');
 for(const line of lines){const row=document.createElement('li');row.textContent=line;list.append(row);}
 summary.append(list);
 get('resource-actions').append(summary);
}
function rqGroup(c,q,id,dc){return rqRoster(c).map(h=>rqCheck(c,q,id,dc,h)).every(x=>x.success);}
function rqDamage(c,q,h,n,armor=false,floor=1){const d=Math.max(0,n-(armor?heroSheetCombatStats(h)[armor==='thermal'?'thermal':'physical']:0));h.currentHealth=Math.max(floor,heroCurrentHealth(h)-d);if(!h.currentHealth)h.dead=true;rqLog(q,`${h.name}: −${d} HP, осталось ${h.currentHealth}.`);}
function rqRadiation(c,q,h,n,water=false){const suit=stationItem(h.equipment?.protective),protection=Math.max(0,heroSheetCombatStats(h).radiation-(water?(suit?.combatStats?.radiationProtection??0)+(suit?.quality??0):0)),dose=Math.max(0,n-protection);h.radiation=(h.radiation??0)+dose;Object.assign(h,clampRadiationHealth(h,expeditionHealthLimit(h,c)));rqLog(q,`${h.name}: +${dose} РАД.`);}
function rqTake(c,id,n=1){c.inventory??=structuredClone(sharedCampaignInventory());const stock=c.inventory[id]??0;if(stock>=n){c.inventory[id]-=n;if(!c.inventory[id])delete c.inventory[id];return true;}let rest=n-stock;const quick=rqRoster(c).filter(h=>!h.resourceMolchun).map(h=>({h,slots:[...(h.quickEquipment?.slots??[])]}));for(const x of quick)for(let i=0;i<x.slots.length&&rest;i++)if(x.slots[i]===id){x.slots[i]='';rest--;}if(rest)return false;delete c.inventory[id];for(const x of quick)x.h.quickEquipment={...x.h.quickEquipment,slots:x.slots};return true;}
function rqCount(c,id){return ((c.inventory??sharedCampaignInventory())[id]??0)+rqRoster(c,false).reduce((n,h)=>n+(h.quickEquipment?.slots??[]).filter(x=>x===id).length,0);}
function rqAdd(c,id,n=1){c.inventory??=structuredClone(sharedCampaignInventory());c.inventory[id]=(c.inventory[id]??0)+n;}
function rqFinds(t){return t<13?0:t<16?1:t<20?2:t<25?3:4;}
function rqLoot(c,q,pool){const source=resourceLootPools.find(p=>p.name===pool);if(!source)throw Error('Missing loot pool '+pool);const found=[];for(const h of rqRoster(c)){const n=rqFinds(rqCheck(c,q,'awareness',13,h).total);for(let i=0;i<n;i++)for(const d of source.drops)if(rollBetween(1,10000)<=d.chance*100){const id=d.item==='$ammo'?rqPick(shopCatalog.ammo.filter(x=>!x.shopExcluded)).id:d.item,qty=d.qty??rollBetween(d.minQty??1,d.maxQty??1);rqAdd(c,id,qty);found.push(`${d.name} ×${qty}`);}}rqLog(q,'Хабар: '+(found.join(', ')||'ничего')+'.');}
function rqGoal(q,s){if(s.goal!=null&&!s.goalTaken){q.goals=[...new Set([...q.goals,s.goal])];s.goalTaken=true;rqLog(q,'Найдено: '+resourceGoals[s.goal]+'.');}}
function rqNewSites(q){const places=rqShuffle([0,1,2,3,4,5,6]).slice(0,5),enc=rqShuffle([0,1,2,3,4]),targets=rqShuffle(places);q.places=places;q.sites={};let roads=[0,0,1,2,3,4,5,6];for(const id of [...places,7]){const road=rqPick(roads);if(road!==0)roads=roads.filter(n=>n!==road);q.sites[id]={road,encounter:id===7?null:enc[places.indexOf(id)],goal:targets.includes(id)&&targets.indexOf(id)<3?targets.indexOf(id):null};}}
function rqStart(){const c=structuredClone(profile.campaign);c.resourceQuest={version:2,revision:0,stage:'keeper',day:1,hour:7,visits:0,goals:[],records:[],hired:false,loanUsed:false,filterDebt:0,weather:2};rqSave(c);}
function renderResourceMissionCard(){const c=profile.campaign,q=c.resourceQuest,pending=resourceQuestActive(c),ready=pending&&['ready','station'].includes(q.stage);get('resource-card').hidden=!resourceQuestUnlocked(c);get('inspect-technopark').hidden=pending;get('technopark-mission').hidden=pending||get('technopark-mission').hidden;const b=get('resource-select');b.disabled=needsStationRoutine(c)||c.hero.dead||c.stationDialogue?.armorLoan==='due'||Boolean(c.technopark&&!c.technopark.resourceBattle&&c.technopark.stage!=='complete');b.textContent=ready?'Выдвинуться: Ресурсы для цеха':pending?'Продолжить задание':'Выбрать задание';b.classList.toggle('mission-departure',ready);get('resource-status').textContent=pending?`Задание активно · день ${q.day??1} · целей ${q.goals?.length??0}/4`:q?.stage==='complete'?'Задание завершено. Начался новый цикл.':'300 А · 450 опыта каждому. Дополнительные цели увеличивают награду.';}
get('resource-select').onclick=()=>{if(get('resource-select').disabled)return;if(!resourceQuestActive())rqStart();else openResourceQuest();};
function rqAdvanceBriefing(c,q){if(!q.advancePaid){const party=rqRoster(c,false);rqMoney(c,610*party.length);c.hero.resources.filters=(c.hero.resources.filters??0)+6*party.length;q.advancePaid=true;q.briefingParticipants=party.map(h=>rqKey(h,c));rqNewSites(q);rqLog(q,`Аванс ${61*party.length} А и ${6*party.length} фильтров.`);}q.stage='molchun';}
function rqDepart(c,q,id){if(q.visits>=4||q.inFlight||q.sites[id]?.done||(!q.places.includes(id)&&id!==7)||id===7&&q.personalUsed)return;const party=rqRoster(c,false),cost=party.length*2;if((c.hero.resources?.filters??0)<cost||c.guest?.resourceMolchun&&c.guest.filters<2)return;c.hero.resources.filters-=cost;if(c.guest?.resourceMolchun)c.guest.filters-=2;q.participants=party.map(h=>rqKey(h,c));q.current=id;q.inFlight=true;q.counted=false;if(id===7)q.personalUsed=true;for(const h of rqRoster(c))rqRadiation(c,q,h,q.weather);q.stage=q.sites[id].roadDone?'site':'road';q.roadState='start';q.bridge=null;if(q.stage==='site')rqEnter(c,q);}
function rqReturn(c,q,complete=false,gate=false){if(complete)rqSite(q).done=true;q.hour+=gate?1:q.counted?3:0;q.inFlight=false;q.counted=false;q.stage='station';q.roadState='start';q.weather=rollBetween(1,100)<=33?3:2;rqLog(q,'Группа вернулась на Автозаводскую.');}
function rqEnter(c,q){const s=rqSite(q);s.roadDone=true;q.stage='arrival';if(!q.counted){q.visits++;q.counted=true;}if(q.current===7){if(!s.personalRolled){s.personalRolled=true;if(rqCheck(c,q,'survival',18).success)s.goal=3;else s.personalGuard=rollBetween(1,100)<=35;}if(s.personalGuard&&!s.cleared){s.encounter=1;q.siteState='start';}else q.siteState='search';}else q.siteState=s.cleared?'search':'start';}
function rqFinishSearch(c,q,withLoot=true,pool){
 const s=rqSite(q),start=q.records.length;
 rqGoal(q,s);
 if(withLoot&&!s.searched){rqLoot(c,q,pool??resourcePlaces[q.current][1]);s.searched=true;}
 q.searchResult=q.records.slice(start).filter(line=>/^(Найдено|Хабар):/.test(line)||line.endsWith('— провал.'))
  .map(line=>line==='Хабар: ничего.'?'Обыск не принёс добычи.':line);
 q.stage='search-result';
}
function rqCanMeter(c){return rqRoster(c).some(h=>(h.quickEquipment?.slots??[]).some(id=>/geiger|Гейгер/i.test(id+' '+stationItem(id)?.title))&&!h.resourceEmp);}
function rqHealing(c,q) {
 const ids=new Set([...Object.keys(c.inventory??sharedCampaignInventory()),
  ...rqRoster(c,false).flatMap(hero=>hero.quickEquipment?.slots??[])]);
 const medicines=[...ids].filter(id=>technoparkMedicines[id]||medicalKitCharges(id)||id==='regenerationSalve')
  .map(id=>({id,count:rqCount(c,id)})).filter(item=>item.count>0);
 const patients=rqRoster(c).map(hero=>({
  key:rqKey(hero,c),name:hero.name,hp:heroCurrentHealth(hero),max:expeditionHealthLimit(hero,c),
  status:[hero.resourceInfected?'Заражение':null,hero.resourceSick?'Болезнь':null].filter(Boolean).join(' · '),
  canSpendStrength:treatmentStrength(hero)>0
 }));
 const revision=q.revision;
 renderExpeditionTreatment(get('resource-actions'),patients,medicines,bestExpeditionMedic(rqRoster(c)),(id,key)=>{
  if(profile.campaign.resourceQuest?.revision!==revision)return;
  rqTxn((c,q)=>{
   const patient=rqRoster(c).find(hero=>rqKey(hero,c)===key);
   const medic=bestExpeditionMedic(rqRoster(c));
   const free=id==='regenerationSalve';
   const max=patient&&expeditionHealthLimit(patient,c);
   if(!patient||!medic||heroCurrentHealth(patient)>=max||(!free&&!treatmentStrength(patient))||
      (!free&&!technoparkMedicines[id]&&!medicalKitCharges(id))||!rqTake(c,id))return;
   const charges=medicalKitCharges(id);
   if(charges>1)rqAdd(c,'medicalKit'+(charges-1));
   const before=heroCurrentHealth(patient),gain=Math.min(max-before,medicineRecovery(id,medic.hero,true));
   if(!free)Object.assign(patient,spendTreatmentStrength(patient));
   patient.currentHealth=before+gain;
   rqLog(q,medic.hero.name+' лечит: '+patient.name+' +'+gain+' НР.');
  });
 });
 if(c.guest?.resourceMolchun&&!c.guest.dead&&c.guest.doctorKits>0&&heroCurrentHealth(c.guest)<430)
  rqButton('Молчун: своя аптечка доктора',()=>rqTxn((c,q)=>{
   c.guest.doctorKits--;
   c.guest.currentHealth=Math.min(430,heroCurrentHealth(c.guest)+medicineRecovery('doctorKit',c.guest));
   rqLog(q,'Молчун использовал одну аптечку.');
  }));
}
function rqSubmit(c,q){const n=q.goals.length,base=n<2?675:[450,530,610][n-2],gross=n<2?0:[3000,3500,4000][n-2];q.success=n>=2;q.awards=[];for(const h of rqRoster(c,false)){const xp=technoparkExperienceAmount(h,base);h.experience=(h.experience??0)+xp;q.awards.push(`${h.name}: +${xp} опыта`);}const fee=q.hired&&!q.molchunDead?1000:0;let money=gross-(q.success?q.filterDebt:0)-fee;if(!q.success&&fee){const paid=Math.min(Math.max(0,c.hero.resources.money??0),fee);q.molchunDebt=fee-paid;money=-paid;c.molchunDebt=(c.molchunDebt??0)+q.molchunDebt;}rqMoney(c,money);q.payout=money;q.filterDebt=0;rqMap(c,h=>{h=structuredClone(h);delete h.resourceSick;delete h.resourceEmp;if(h.resourceInfected&&!h.dead){if(rqCheck(c,q,'strength',12,h).success){delete h.resourceInfected;h.resourceWeakness=true;}else{h.dead=true;h.currentHealth=0;h.awaitingBurial=true;h.deathRecord={mission:'SSM 01-1',cause:'Заражение после укуса собаки'};}}return removeExpeditionHealth(h);});q.empItems=[];q.stage='farewell';if(q.success)c.constructionHelpUnlocked=true;rqLog(q,`${q.success?'Задание выполнено':'Задание провалено'}. Расчёт: ${formatMoney(money)}. ${q.awards.join('; ')}.`);}
function rqFinish(c,q){if(q.success)Object.assign(c,recordMissionCompletion(c,'ssm-resources'));c.stationLifePreferences=c.stationLifePreferences??stationLifePreferences(c.stationLife);c.stationLife=null;if(c.guest?.resourceMolchun)c.guest=null;q.stage='complete';if(c.technopark?.resourceBattle)c.technopark=q.previousTechnopark??{stage:'complete'};}
function rqNight(c,q){q.day=2;q.visits=0;q.hour=7;q.weather=2;q.stage='station';for(const h of rqRoster(c))h.currentHealth=recoverHealth(h,c.stationLife?.dailyRecovery??stationDailyRecovery(c.stationLife?.lodging,c.stationLife?.food,c.stationLife?.rest));rqLog(q,'Ночь на станции. Второй день, 07:00. Нового цикла нет.');}

function openResourceQuest(){
 const c=profile.campaign,q=c.resourceQuest;if(!q||q.stage==='complete')return;
 if(q.version!==2){show('resource-quest','resource-title');get('resource-title').textContent='Обновление задания';get('resource-text').textContent='Старый тестовый прогон не содержит состояния новой вылазки. Закройте его без списаний и начните новое задание.';get('resource-actions').replaceChildren();rqButton('Закрыть старый тест',()=>{const c=structuredClone(profile.campaign);c.resourceQuest.stage='complete';if(save({...profile,campaign:c}))openStationScene('missions');});return;}
 if(q.stage==='battle'){openTechnopark();return;}if(q.stage==='defeat'){openCampaignDefeat('В вылазке никто не выжил.');return;}
 show('resource-quest','resource-title');get('resource-actions').replaceChildren();renderResourceArt(q);
 get('resource-art').parentElement.querySelector('.enemy-cards')?.remove();
 if(q.stage==='enemy-preview'){renderResourceEnemyPreview(c,q);return;}
 get('resource-title').textContent=`Ресурсы для цеха · день ${q.day} · ${String(q.hour).padStart(2,'0')}:00`;
 let text='';
 if(q.stage==='keeper'){
  text='Смотритель: «Молодец. Теперь я могу доверить тебе дело посерьёзнее. Жучиные батареи больше не производятся. Нужны аккумуляторы: будем заряжать их от оставшихся батарей и питать больше оборудования. Ещё нужны легкоплавкие металлы и запчасти, чтобы выполнять заказы Ганзы и Красных. Молчун расскажет, где искать».\nАванс: 61 А и шесть фильтров на каждого постоянного участника, однократно, сверх награды.';
  rqButton('Получить аванс и поговорить с Молчуном',()=>rqTxn(rqAdvanceBriefing));
 }else if(q.stage==='molchun'){
  text='Молчун: «Фильтры возьмите. Костюмы — два или выше. Держитесь вместе. В лишние бои не лезьте — патронов может не хватить. Вот пять мест:\n'+q.places.map(id=>resourcePlaces[id][0]).join('\n')+'\nВсё отмечу на карте. Фильтров дали на три места, за день успеем четыре. Хотите четвёртое — докупите. На поверхности не ночевать. Выходим в семь утра. Обычно хожу за сто пятьдесят, но Смотритель попросил — в этот раз за сотку из награды».';
  rqButton(q.hired?'Отказаться от услуг бесплатно':'Нанять Молчуна · 100 А после задания'+(c.guest?' · освободить временный слот':''),()=>rqTxn((c,q)=>{q.hired=!q.hired;if(q.hired)c.guest=createResourceMolchun();else if(c.guest?.resourceMolchun)c.guest=null;}));
  rqButton('Всё понятно, идём собираться',()=>rqTxn((c,q)=>{q.stage='ready';}));
 }else if(['ready','station'].includes(q.stage)){
  const cost=2*rqRoster(c,false).length,stock=c.hero.resources?.filters??0;
  text=`Автозаводская. Посещений: ${q.visits}/4. Фильтры: ${stock}; поход: ${cost}, обратный путь включён.\nЦели: ${q.goals.map(i=>resourceGoals[i]).join(', ')||'пока нет'}.\nПогода: ${q.weather===3?'ухудшилась':'обычная'}.`;
  if(rqCanMeter(c))text+=` Фон ${q.weather}.`;
  if(stock<cost)text+=` Не хватает ${cost-stock} фильтров.`;
  const canSubmit=q.goals.length>=2;
  const confirmSubmission=()=>rqTxn((c,q)=>{q.stage='confirm';});
  if(canSubmit)rqButton('Сдать задание',confirmSubmission).classList.add(q.goals.length>=3?'resource-submit-bonus':'resource-submit-ready');
  for(const id of [...q.places,...(!q.personalUsed?[7]:[])].filter(id=>!q.sites[id].done))rqButton(resourcePlaces[id][0]+` · ${cost} фильтров`,()=>rqTxn((c,q)=>rqDepart(c,q,id)),q.visits>=4||stock<cost||Boolean(c.guest?.resourceMolchun&&c.guest.filters<2));
  if(q.hired&&q.stage==='ready')rqButton('Отказаться от Молчуна бесплатно',()=>rqTxn((c,q)=>{q.hired=false;c.guest=null;}));
  rqButton('Станционные дела / магазин',()=>openStationScene('home'));
  rqButton('Купить фильтр · 15 А',()=>rqTxn((c,q)=>{if((c.hero.resources.money??0)<150)return;rqMoney(c,-150);c.hero.resources.filters=(c.hero.resources.filters??0)+1;}),(c.hero.resources.money??0)<150);
  if(!q.loanUsed)rqButton(`Получить ${cost} фильтров в долг · ${15*cost} А при успехе`,()=>rqTxn((c,q)=>{q.loanUsed=true;const n=2*rqRoster(c,false).length;c.hero.resources.filters=(c.hero.resources.filters??0)+n;q.filterDebt=n*150;}));
  if(q.day===1&&!q.extensionTried)rqButton('Попросить второй день · Разговор 20',()=>rqTxn((c,q)=>{q.extensionTried=true;q.extension=rqCheck(c,q,'speech',20).success;}));
  if(q.day===1&&q.extension)rqButton('Закончить дела и переночевать · второй день',()=>rqTxn(rqNight));
  rqHealing(c,q);rqFuneralButtons(c,q);
  if(!canSubmit)rqButton('Отказаться от продолжения · провал',confirmSubmission);
 }else if(q.stage==='arrival'){
  text=resourcePlaces[q.current][0]+'. Группа добралась до здания. Предстоит осмотреть вход и выяснить, что внутри.';
  rqButton('Осмотреть здание и продолжить',()=>rqTxn((c,q)=>{q.stage='site';}));
  rqButton('Вернуться на станцию',()=>rqTxn((c,q)=>rqReturn(c,q)));
 }else if(q.stage==='road')text=rqRenderRoad(c,q);
 else if(q.stage==='site')text=rqRenderSite(c,q);
 else if(q.stage==='search-result'){
  text=resourcePlaces[q.current][0]+'. '+(q.searchResult?.join(' ')||'Поиск завершён.');
  rqButton('Идти дальше · вернуться на станцию',()=>rqTxn((c,q)=>rqReturn(c,q,true)));
 }
 else if(q.stage==='heal'){text='Группа может перевязать пострадавших перед продолжением.';rqHealing(c,q);rqButton('Продолжить',()=>rqTxn((c,q)=>{q.stage=q.afterHeal??'site';if(q.stage==='site'&&!q.counted)rqEnter(c,q);}));}
 else if(q.stage==='infection')text=rqRenderInfection(c,q);
 else if(q.stage==='burnReturn'){text='Осмотр горящего здания завершён.';rqButton('Вернуться на станцию',()=>rqTxn((c,q)=>rqReturn(c,q,true)));}
 else if(q.stage==='confirm'){
  text=`${q.goals.length>=2?'Сдать найденные партии':'Завершить с провалом'}? Задание и цикл завершатся. Оставшиеся места и свободные часы станут недоступны.\n${q.goals.length>=2?'Награда по числу целей.':'Без денег, по 675 базового опыта каждому живому постоянному участнику.'}`;
  rqButton('Подтвердить сдачу / завершение',()=>rqTxn(rqSubmit));rqButton('Вернуться к подготовке',()=>rqTxn((c,q)=>{q.stage='station';}));
 }else if(q.stage==='farewell'){
  get('resource-title').textContent=q.success?'Задание выполнено · Ресурсы для цеха':'Задание не выполнено · Ресурсы для цеха';
  text=(q.hired&&!q.molchunDead?'Молчун: «Ну вот, теперь сами справитесь. Берегите себя».':'Смотритель принимает доклад.')+
   '\nРасчёт: '+formatMoney(q.payout??0)+'.';
  renderResourceExperience(q);
  rqFuneralButtons(c,q);
  rqButton('Завершить задание и вернуться на станцию',()=>{
   if(profile.campaign.resourceQuest?.stage!=='farewell')return;
   const c=structuredClone(profile.campaign);
   rqFinish(c,c.resourceQuest);
   if(save({...profile,campaign:c}))openCampaign();
  }).classList.add('primary','technopark-submit');
 }
 get('resource-text').textContent=text;
 let log=get('resource-log');if(!log){log=document.createElement('div');log.id='resource-log';log.className='resource-log';get('resource-actions').before(log);}
 const lines=['search-result','farewell'].includes(q.stage)?[]:q.records.slice(q.sceneRecordStart??q.records.length);
 log.replaceChildren(...lines.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));
 log.hidden=!lines.length;log.scrollTop=log.scrollHeight;
}
function rqAfterRoad(c,q,heal=false){rqSite(q).roadDone=true;if(heal){q.stage='heal';q.afterHeal='site';}else rqEnter(c,q);}
function rqBattleButton(label,group,after,arena,first=false){rqButton(label,()=>rqStartBattle(group,after,arena,first));}
function rqRenderRoad(c,q){
 const s=rqSite(q),state=q.roadState??'start';
 if(state==='heal'){rqHealing(c,q);rqButton('Продолжить к зданию',()=>rqTxn((c,q)=>rqAfterRoad(c,q)));return 'Можно оказать помощь пострадавшим.';}
 if(s.road===0){
  rqButton('Пройти скрытно · Скрытность 12 каждым',()=>rqRoadGuardCheck('stealth',12));rqButton('Отвлечь · Выживание 18',()=>rqRoadGuardCheck('survival',18));rqBattleButton('Сражаться','roadGuards','road','street');
 }else if(s.road===1)return rqRenderBridge(c,q);
 else if(s.road===2){
  const tries=s.lockTries??0,force=s.forceTries??0;
  rqButton(`Вскрытие 16 · осталось ${3-tries}`,()=>rqTxn((c,q,s)=>{s.lockTries=(s.lockTries??0)+1;if(rqCheck(c,q,'thievery',16).success)rqAfterRoad(c,q);}),tries>=3);
  rqButton(`Сила 18${force?' · Шум привлечёт Стражей!':''}`,()=>{let fight=false;rqTxn((c,q,s)=>{s.forceTries=(s.forceTries??0)+1;if(rqCheck(c,q,'strength',18).success){if(s.forceTries>=2)fight=true;else rqAfterRoad(c,q);}else rqLog(q,'Шум привлечёт Стражей при следующих попытках.');});if(fight)rqStartBattle('gateGuards','road','street');});
  if(s.grenadesNeeded==null)rqButton('Оценить подрыв · Оружейное дело 15',()=>rqTxn((c,q,s)=>{s.grenadesNeeded=rqCheck(c,q,'gunsmithing',15).success?1:2;}));
  else rqButton(`Подорвать · ${s.grenadesNeeded} трубных гранат`,()=>rqTxn((c,q,s)=>{if(rqTake(c,'pipeGrenade',s.grenadesNeeded))rqAfterRoad(c,q);}),rqCount(c,'pipeGrenade')<s.grenadesNeeded);
 }else if(s.road===3)return rqRenderTrader(c,q);
 else if(s.road===4)return rqRenderMagnet(c,q);
 else if(s.road===5){
  if(!s.corpseSearched)for(const h of rqRoster(c,false))rqButton(`Обыскать: ${h.name}${rqCanMeter(c)?' · фон 5':' · подозрительная зона'}`,()=>rqTxn((c,q,s)=>{const a=rqRoster(c,false).find(x=>rqKey(x,c)===rqKey(h));s.corpseSearched=true;rqRadiation(c,q,a,5);const n=rqFinds(rqCheck(c,q,'awareness',13,a).total);for(let i=0;i<n;i++)rqCorpseLoot(c,q);rqAfterRoad(c,q);}));
  rqButton('Пройти мимо тела',()=>rqTxn((c,q)=>rqAfterRoad(c,q)));
 }else if(s.road===6){rqButton('Обойти аномалию · Выживание 16',()=>rqTxn((c,q,s)=>{if(!rqCheck(c,q,'survival',16).success){q.empItems=[...new Set([...(q.empItems??[]),...Object.keys(c.inventory??{}),...rqRoster(c).flatMap(h=>assignedItems(h))].filter(id=>rqElectronic(id)))];for(const h of rqRoster(c)){h.resourceEmp=true;if(h.legend==='ussr')rqDamage(c,q,h,rollBetween(30,120));}rqLog(q,'Вот те раз, у нас счётчик Гейгера накрылся! — И у меня тоже! — Ну ничего, пойдём дальше без него.');rqAfterRoad(c,q,true);}else rqAfterRoad(c,q);}));}
 rqButton('Отказаться от направления и вернуться',()=>rqTxn((c,q,s)=>{const gate=s.road===2;s.forceTries=0;delete s.grenadesNeeded;rqReturn(c,q,false,gate);}));
 return resourceRoads[s.road]+'. Выберите действие.';
}
function rqRoadGuardCheck(skill,dc){let fight=false;rqTxn((c,q)=>{const ok=skill==='stealth'?rqGroup(c,q,skill,dc):rqCheck(c,q,skill,dc).success;if(ok)rqAfterRoad(c,q);else fight=true;});if(fight)rqStartBattle('roadGuards','road','street');}
function rqCorpseLoot(c,q){let n=rollBetween(1,100),kind=n<=25?'ammo':n<=40?'filter':n<=60?'medicine':n<=75?'weapon':n<=85?'armor':n<=90?'helmet':'grenade',id,qty=1;
 if(kind==='ammo'){id=rqPick(shopCatalog.ammo.filter(x=>!x.shopExcluded)).id;qty=rollBetween(5,15);}else if(kind==='filter'){id='gasMaskFilter';qty=rollBetween(1,3);}else if(kind==='medicine'){id=rqPick(['bandage','antiseptic','oldMedicines','medicKit']);qty=rollBetween(1,2);}else if(kind==='grenade'){id=rqPick(['tinGrenade','pipeGrenade','molotov']);qty=rollBetween(1,2);}else{id=rqPick((kind==='helmet'?shopCatalog.helmets:kind==='armor'?shopCatalog.armor:shopItems.filter(x=>x.hex)).filter(x=>x.price<=1200)).id;}
 if(id==='gasMaskFilter')c.hero.resources.filters=(c.hero.resources.filters??0)+qty;else rqAdd(c,id,qty);rqLog(q,`Найдено: ${stationItem(id)?.title??id} ×${qty}.`);
}
function rqElectronic(id){const x=stationItem(id);return /geiger|Гейгер|лазер|laser|энерг|energy|ЛЦУ|lcu/i.test(id+' '+x?.title+' '+(x?.craftEffects??[]).join(' '))||Boolean(x?.hex?.energy);}
function renderResourceArt(q) {
 const s=rqSite(q);let src='resource-art/exit.webp',alt='Промзона';
 if(['keeper','confirm','farewell'].includes(q.stage)){src='station-keeper-v2.png';alt='Смотритель';}
 else if(q.stage==='molchun'){src='resource-art/molchun.jpg';alt='Молчун';}
 else if(['ready','station'].includes(q.stage)){src='expedition-prep.jpg';alt='Подготовка на станции';}
 else if(['arrival','search-result'].includes(q.stage)||(q.stage==='site'&&s.cleared)){src='resource-art/'+resourcePlaces[q.current][2];alt=resourcePlaces[q.current][0];}
 else if(q.stage==='site'){
  const scenes=['resource-art/bandits.jpg','resource-art/guards.webp','resource-art/spiders.jpg','resource-art/parts.webp','resource-art/surface.webp'];
  src=scenes[s.encounter]??('resource-art/'+resourcePlaces[q.current][2]);
  alt=resourceEncounters[s.encounter]??resourcePlaces[q.current][0];
 }
 else if(q.stage==='road'){src=['resource-art/guard-road.webp','resource-art/surface.webp','resource-art/warehouse.webp','resource-art/trader.png','technopark-anomaly.jpg','resource-art/remains.webp','technopark-anomaly.jpg'][s.road];alt=resourceRoads[s.road];}
 else if(['heal','infection'].includes(q.stage)){src='expedition-prep.jpg';alt='Помощь пострадавшим';}
 get('resource-art').src=src;get('resource-art').alt=alt;get('resource-art-note').textContent=alt;
}
