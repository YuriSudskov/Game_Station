// Shared short hero summary: no duplicated name or field prefixes.
function heroShortInfo(hero){
 const professions={saboteur:'Диверсант',assault:'Штурмовик',heavy:'Тяж',engineer:'Инженер',medic:'Медик',doctor:'Доктор',scientist:'Учёный',sniper:'Снайпер',hunter:'Охотник',bandit:'Бандит',demolitionist:'Подрывник'};
 const names={lightWeapons:'Лёгкое',heavyWeapons:'Тяжёлое',energyWeapons:'Энергетическое',melee:'Ближний',throwing:'Метательное'};
 const origin=nationalityChoices.find(n=>n.id===hero.nationality)?.label||'';
 const nationality=/потомок/i.test(origin)?'Потомок':origin.split(':')[0].trim();
 const skills=(Array.isArray(hero.skills)?hero.skills:[]).filter(s=>names[s.id]).map(s=>{const rank=s.bonus??0;const practice=Math.max(1,(hero.level??1)-(s.learnedAtLevel??1)+1);const value=practice+rank+Number(s.id==='melee'&&hero.ageGroup==='young')+(hero.originSkillModifiers?.[s.id]??0);return names[s.id]+(rank>=2?'**':rank===1?'*':'')+' '+(value>=0?'+':'')+value;});
 return ['НР '+(hero.dead?0:hero.currentHealth??hero.health??120),professions[hero.profession]||'Сталкер',nationality,...skills].filter(Boolean).join(', ');
}
