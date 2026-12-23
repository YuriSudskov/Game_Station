// Parameters from the current RPG catalogue. Five arrows include the loaded arrow.
export const RPG_THROWING=[
{id:'compoundBow',name:'Составной лук',min:30,max:140,hexRange:3,strengthMultiplier:10,capacity:1,projectile:'arrow',movementReload:true,reserve:4},
{id:'tabletopThrow38',name:'Метательный нож',min:10,max:60,hexRange:2,strengthMultiplier:5,capacity:5,projectile:'knife',disposable:true,breakChance:30},
{id:'tabletopThrow46',name:'Метательный топор Hurlbat',min:50,max:190,hexRange:3,strengthMultiplier:10,capacity:5,projectile:'axe',disposable:true,breakChance:30},
{id:'tabletopThrow48',name:'Стальной бумеранг',min:30,max:230,hexRange:3,strengthMultiplier:10,capacity:5,projectile:'axe',disposable:true,breakChance:30},
{id:'tabletopThrow51',name:'Проф. метательный нож',min:20,max:200,hexRange:3,strengthMultiplier:10,capacity:5,projectile:'knife',disposable:true,breakChance:30,movementThrow:true},
{id:'tabletopThrow52',name:'Метательный топор «Томагавк»',min:40,max:260,hexRange:3,strengthMultiplier:10,capacity:5,projectile:'axe',disposable:true,breakChance:15}
];
export const strengthDamage=(weapon,hero)=>Math.max(0,hero.strength??0)*(weapon.strengthMultiplier??0);

export function resolveThrowingMelee(weapon, hero, target, magazine, random = Math.random) {
  const chance = Math.max(0, Math.min(100, 100 - (target.evasion ?? (35 + 7.5 * (target.agility ?? 0))) +
    5 * (hero.melee ?? 0) - (hero.armWound ? 10 : 0)));
  const hit = random() * 100 < chance;
  const damage = hit ? Math.max(0, weapon.min + Math.floor(random() * (weapon.max - weapon.min + 1)) +
    strengthDamage(weapon, hero) - (target.armor ?? 0)) : 0;
  const broken = random() * 100 < weapon.breakChance;
  if (broken) magazine.rounds--;
  return { chance, hit, damage, broken };
}
