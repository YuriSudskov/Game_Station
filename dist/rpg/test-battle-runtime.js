
function finishUnifiedHexTest(mission){
 technoparkAnimating=false;
 const won=mission.stage!=='defeat'&&mission.units?.some(u=>u.controlled&&u.hp>0);
 renderTechnoparkHex(mission);show('technopark','technopark-title');observeTechnoparkDeaths(mission);
 const banner=get('technopark-battle-banner');banner.textContent=won?'ПОБЕДА!':'ПОРАЖЕНИЕ';banner.classList.toggle('hex-defeat-banner',!won);banner.hidden=false;
 const actions=get('technopark-actions');actions.replaceChildren();get('technopark-end-turn').hidden=true;
 const back=document.createElement('button');back.textContent='В главное меню RPG';back.className='primary technopark-submit';back.onclick=()=>location.href='./?menu=1';actions.append(back);
 get('technopark-text').textContent=won?'Пробный бой завершён.':'Пробный бой завершён поражением.';
 if(mission.testResultRecorded)return;
 mission.testResultRecorded=true;
 import('../rpg-test-rewards.js').then(({finishRpgTest})=>{finishRpgTest(localStorage,profile.campaign.testRunId,won);localStorage.removeItem('rpg.hex-test.session');}).catch(()=>{mission.testResultRecorded=false;get('technopark-text').textContent+=' Не удалось сохранить результат.';});
}

if(new URLSearchParams(location.search).has('hexTest')){
 const config=JSON.parse(localStorage.getItem('rpg.hex-test.settings')||'null');
 if(profile.campaign?.hexTest&&profile.campaign.technopark?.stage==='battle'&&!new URLSearchParams(location.search).has('newTest')){configureRpgHexArena(profile.campaign.technopark);setTimeout(()=>openTechnopark(),0);}else if(!config?.participants?.length)location.replace('test-battle.html');else{
 const original=JSON.parse(localStorage.getItem('avtozavodskaya.expeditions.v1')||'{}');
 const heroes=config.participants.map((p,i)=>{const h=structuredClone(p.hero);h.id='hex-test-'+i;h.dead=false;h.equipment={...h.equipment,weapon:p.weapons[0],secondaryWeapon:p.weapons[1],testWeapon:p.weapons[2],armor:p.armor};h.inventory={...h.inventory};h.resources={...h.resources,money:100000,filters:100};h.quickEquipment={...h.quickEquipment,slots:[p.grenade,p.grenade].filter(Boolean)};h.loadedWeapons={};h.inventory={};p.weapons.forEach((id,index)=>{if(!id)return;const item=stationItem(id),slot=['weapon','secondaryWeapon','testWeapon'][index];h.inventory[id]=(h.inventory[id]??0)+1;if(item?.loading){const capacity=Math.max(1,item.loading.capacity??1),ammo=item.loading.types?.[0];if(ammo){h.loadedWeapons[slot]={ammo,rounds:capacity};h.inventory[ammo]=(h.inventory[ammo]??0)+capacity*4;}}else if(item?.throwingAttack)h.inventory[id]+=4;});if(p.grenade)h.inventory[p.grenade]=2;h.currentHealth=undefined;return h;});
 const campaign={...(original.campaign||{}),hero:heroes[0],companions:heroes.slice(1),inventory:heroes.reduce((stock,h)=>{for(const [id,n] of Object.entries(h.inventory))stock[id]=(stock[id]??0)+Math.max(0,n-(Object.values(h.equipment).filter(v=>v===id).length));return stock;},{}),hexTest:true,testRunId:crypto.randomUUID(),openingStage:'complete',calendar:{elapsedDays:0,freeDays:0},stationStatus:{population:258,hope:50,threat:20,marketPercent:{}},stationLife:null,resourceQuest:null};profile={...initialProfile,...original,campaign};
 let enemies=config.enemies==='ssm01'?rqEnemyGroup('caravan',campaign):Array.from({length:5},(_,i)=>({name:i===4?'Матёрый Страж':'Страж '+(i+1),hp:i===4?330:210,maxBattleHealth:i===4?330:210,agility:2,armor:17,thermalArmor:0,evasion:45,accuracy:85,damageMin:i===4?50:30,damageMax:i===4?150:100}));
 let m={stage:'battle',kind:'guard',arenaProfile:({indoor:'wide',station:'open'})[config.arena]||config.arena,environment:config.arena==='tunnel'?'tunnel':'surface',gridVersion:2,round:1,hp:heroCurrentHealth(heroes[0]),checks:[],obstacles:[],lighting:config.lighting,revision:0,fireZones:[],recoverableThrows:{}};configureRpgHexArena(m);
 const units=heroes.map((h,i)=>({hero:i===0,controlled:true,memberId:h.id,name:h.name,hp:heroCurrentHealth(h),maxBattleHealth:expeditionHealthLimit(h),agility:h.attributes?.agility??0,armor:heroSheetCombatStats(h).physical,thermalArmor:heroSheetCombatStats(h).thermal,headArmor:heroSheetCombatStats(h).headArmor,q:-Math.floor(i/2),r:i}));enemies.forEach((e,i)=>{const r=i%H;units.push({...e,q:W-1-Math.floor(r/2),r});});m.units=units;m.order=units.map((_,i)=>i);m.playerUnit=0;campaign.technopark=m;m=beginTechnoparkPlayerTurn(m,0);campaign.technopark=m;save({...profile,campaign});saveTechnopark(m);history.replaceState(null,'','./?hexTest=1');setTimeout(()=>openTechnopark(),0);
 }
}

if(new URLSearchParams(location.search).has('hexTest')){get('exit-game-menu').onclick=()=>location.href='./?menu=1';const exit=document.createElement('button');exit.textContent='Сохранить бой и выйти в меню';exit.onclick=()=>location.href='./?menu=1';get('technopark').prepend(exit);}
