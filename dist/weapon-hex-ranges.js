// Cells in the first, penalty-free range band. Independent of legacy JRPG distances.
// Source: 1G0damc22o7RUeMtmhu_OBgT72W4x8F7M-5EfXN8p-ls, Dis columns, 2026-12-13.
export const WEAPON_HEX_RANGES = {
  pistol:[3,'Pistol & SMG!H6'], mr73:[2,'Pistol & SMG!H14'],
  brenTen:[3,'Pistol & SMG!H19'], fiveSeven:[3,'Pistol & SMG!H22'],
  ppsh:[3,'Pistol & SMG!H49'], american180:[3,'Pistol & SMG!H52'],
  ashot:[2,'Pistol & SMG!H5'],
  ak74:[4,'Авто!H5'], ak47:[4,'Авто!H7'], improvedM16:[5,'Авто!H9'],
  homemadeRifle:[4,'Rifles+!H2'], mosin:[6,'Rifles+!H8'], remington:[5,'Rifles+!H10'],
  sawedOff:[3,'Rifles+!H36'], oldShotgun:[4,'Rifles+!H35'],
  browning:[4,'Rifles+!H37'], zauerM:[3,'Rifles+!H40'], saiga20k:[4,'Rifles+!H42'],
  rpk:[4,'BigGuns!H4'], m60:[5,'BigGuns!H9'], rox:[7,'BigGuns!H38'], rox3:[6,'BigGuns!H39'],
  // No exact counterpart in the sheet: selected by weapon role and nearest analogue.
  fourfoldShotgun:[3,'estimated'], laserPistol:[3,'estimated'], laserRifle:[6,'estimated'],
  heavyLaser:[5,'estimated'], abzats:[3,'estimated'], velocipedel:[3,'estimated'],
  slugShotgun:[4,'estimated'], nailGun:[3,'estimated'], handCrossbow:[3,'estimated'],
  bastard:[3,'estimated'], redSpecialKalash:[4,'estimated']
};

// Reference data for future throwable weapons; does not introduce new items or recipes.
// Melee sheet column E above row 33 contains weapon size, not distance.
export const THROWING_HEX_RANGES = {
  stone:3, shuriken:2, lasso:3, whip:3, throwingKnife:3, blowgun:3,
  slingshot:3, entrenchingShovel:2, sportBow:4, poisonedThrowingKnife:3,
  dart:3, huntingHarpoon:4, hurlbat:3, bolas:3, steelBoomerang:4,
  sai:3, compositeBow:4, professionalThrowingKnife:3, tomahawk:3,
  reinforcedCompoundBow:4, throwingStars:3
};

export function applyWeaponHexRanges(items) {
  for (const [id,item] of Object.entries(items)) {
    if (item.type !== 'weapon') continue;
    const entry = WEAPON_HEX_RANGES[id];
    if (!entry && item.combat !== 'melee') throw new Error('Missing hex range: '+id);
    item.hexRange = entry?.[0] ?? 1;
    item.hexRangeSource = entry?.[1] ?? 'adjacent-melee';
  }
}
