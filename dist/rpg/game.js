const get = id => document.getElementById(id);
function rollBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

const storageKey = new URLSearchParams(location.search).has("hexTest") ? "rpg.hex-test.session" : "avtozavodskaya.expeditions.v1";
if (window.location.protocol === "file:") get("open-old-station").href = "http://127.0.0.1:4173/";
const baseQuickSlots = 2;
const maximumSavedTemplates = 7;
const initialProfile = {
  spirit: { level: 0, experience: 0, points: 0, upgrades: {}, revealed: false },
  settings: { largeText: false, reduceMotion: false },
  campaign: null,
  templates: [null, null, null]
};

const spiritUpgrades = [
  { id: "attributes", label: "+1 очко характеристик", costs: [3, 5, 7] },
  { id: "skills", label: "+1 стартовый навык", costs: [2, 4, 6] },
  { id: "health", label: "+20 стартовых НР", costs: [2, 3, 4] },
  { id: "treats", label: "+1 стартовая плюшка", costs: [1, 1, 1, 1, 1] },
  { id: "money", label: "+20 A на стартовую закупку", cost: 1 }
];

function spiritRank(id, purchases = profile.spirit.upgrades) {
  return purchases?.[id] ?? 0;
}

let profile = initialProfile;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved) {
    const spirit = { ...initialProfile.spirit, ...saved.spirit };
    if (!saved.campaign && !spirit.singleCampaignUpgrades && Object.keys(spirit.upgrades).length) {
      spirit.upgrades = {};
      spirit.points = spirit.lastEarned ?? spirit.points;
    }
    profile = {
      spirit,
      settings: { ...initialProfile.settings, ...saved.settings },
      campaign: saved.campaign?.hero?.name ? migrateStationRecruitProfiles(migrateQuickSlots(migrateAnyaProfile(migrateRpkAmmo(saved.campaign)))) : null,
      pendingCampaignStart: saved.pendingCampaignStart ?? null,
      templates: Array.isArray(saved.templates) ? saved.templates.filter(Boolean).slice(-maximumSavedTemplates).map(template => {
        const { legend, ...character } = template;
        return character;
      }) : initialProfile.templates
    };
  }
} catch {
  showNotice("Не удалось прочитать локальное сохранение.");
}

function applyAnyaProfile(hero) {
  if (hero.id !== "station-anya" || hero.anyaProfileUpdated) return hero;
  const skills = new Map((hero.skills ?? []).map(skill => [skill.id, skill]));
  for (const [id, bonus] of [["lightWeapons", 0], ["medicine", 1], ["awareness", 0], ["thievery", 0], ["speech", 0]]) {
    if (!skills.has(id) || (skills.get(id).bonus ?? 0) < bonus) skills.set(id, { id, bonus });
  }
  return {
    ...hero, anyaProfileUpdated: true, nationality: "krasnodar_athlete",
    nationalityBonuses: { openingExtraAttack: 1, distantAccuracy: -5 },
    attributes: { ...hero.attributes, intelligence: Math.max(0, (hero.attributes?.intelligence ?? 3) - 1) },
    health: (hero.health ?? 150) + 50,
    currentHealth: hero.dead ? 0 : (hero.currentHealth ?? hero.health ?? 150) + 50,
    resources: { ...hero.resources, treats: (hero.resources?.treats ?? 0) + 3 },
    skills: [...skills.values()]
  };
}

function migrateQuickSlots(campaign) {
  const inventory = campaign.inventory && { ...campaign.inventory };
  let changed = false;
  function trim(hero) {
    const equipment = hero.quickEquipment;
    const capacity = shopCatalog.gear.find(item => item.id === equipment?.rig)?.quickSlots ?? baseQuickSlots;
    if (!(equipment?.slots?.length > capacity)) return hero;
    if (inventory) {
      for (const id of equipment.slots.slice(capacity).filter(id => id && !isQuickThrowingKnife(id))) {
        inventory[id] = (inventory[id] ?? 0) + 1;
      }
    }
    changed = true;
    return { ...hero, quickEquipment: { ...equipment, slots: equipment.slots.slice(0, capacity) } };
  }
  const hero = trim(campaign.hero);
  const companions = campaign.companions?.map(trim);
  return changed ? { ...campaign, hero, companions, inventory } : campaign;
}

function migrateStationRecruitProfiles(campaign) {
  const update = hero => {
    if (hero.id === "station-igor") return { ...hero, originLabel: "Русский с Урала", portraitAsset: "station-igor.webp" };
    if (hero.id === "station-mikhail") return { ...hero, name: "Майкл", originLabel: "Англичанин", portraitAsset: "station-michael.webp" };
    return hero;
  };
  return { ...campaign, hero: syncPerkHealth(campaign.hero), companions: campaign.companions?.map(hero => syncPerkHealth(update(hero))), reserveCompanions: campaign.reserveCompanions?.map(hero => syncPerkHealth(update(hero))) };
}

function migrateAnyaProfile(campaign) {
  if (!campaign.companions?.some(hero => hero.id === "station-anya" && !hero.anyaProfileUpdated)) return campaign;
  return { ...campaign, companions: campaign.companions.map(applyAnyaProfile) };
}

function migrateRpkAmmo(campaign) {
  const inventory = campaign.inventory && { ...campaign.inventory };
  let changed = false;
  function migrateHero(hero) {
    const loadedWeapons = { ...hero.loadedWeapons };
    let needsUpdate = false;
    for (const [slot, load] of Object.entries(loadedWeapons)) {
      if (hero.equipment?.[slot] !== "rpk" || load.ammo !== "rifleAmmo") continue;
      if (inventory && load.rounds > 0) inventory.rifleAmmo = (inventory.rifleAmmo ?? 0) + load.rounds;
      delete loadedWeapons[slot];
      needsUpdate = true;
    }
    if (!needsUpdate) return hero;
    changed = true;
    return { ...hero, loadedWeapons };
  }
  const hero = migrateHero(campaign.hero);
  const companions = campaign.companions?.map(migrateHero);
  return changed ? { ...campaign, hero, companions, inventory } : campaign;
}

function showNotice(message) {
  get("notice").textContent = message;
  get("notice").hidden = !message;
}

function save(nextProfile) {
  if (typeof settleResourceCampaign === 'function') settleResourceCampaign(nextProfile, profile);
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextProfile));
    profile = nextProfile;
    showNotice("");
    return true;
  } catch {
    showNotice("Не удалось записать локальное сохранение.");
    return false;
  }
}

let gameSettingsReturn = null;
let gameMenuReturn = "campaign";
let activeScreen = "loading";

const gameStartYear = 2047;
const gameDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
});

function campaignCalendar(campaign) {
  return campaign.calendar ?? (campaign.stationLife
    ? { elapsedDays: 14, freeDays: 1 }
    : { elapsedDays: 0, freeDays: 0 });
}

function advanceCampaignCalendar(campaign, days, freeDays) {
  return { elapsedDays: campaignCalendar(campaign).elapsedDays + days, freeDays };
}

function refreshGameCalendar(campaign) {
  const { elapsedDays, freeDays } = campaignCalendar(campaign);
  // 1 January is the first day of the opening block, so day 14 is 14 January.
  const date = new Date(Date.UTC(gameStartYear, 0, Math.max(1, elapsedDays)));
  const parts = Object.fromEntries(gameDateFormatter.formatToParts(date).map(({ type, value }) => [type, value]));
  const time = get("game-date");
  time.dateTime = date.toISOString().slice(0, 10);
  time.title = "Дней от начала игры: " + elapsedDays;
  time.setAttribute("aria-label", gameDateFormatter.format(date));
  get("game-day").textContent = parts.day;
  get("game-month").textContent = parts.month + " " + parts.year;
  const hours = stationFreeHours(campaign);
  get("game-free-days").hidden = freeDays <= 0 && hours <= 0;
  const daysLabel = freeDays === 1 ? "1 свободный день" : "Свободных дней: " + freeDays;
  get("game-free-days").textContent = daysLabel + " · " + hours + " ч";
}

function refreshGameToolbar() {
  const hero = profile.campaign?.hero;
  get("game-hero-name").textContent = hero?.name ?? "";
  get("game-hero-level").textContent = (hero?.level ?? 1) + "-й уровень";
  get("game-money").textContent = formatMoney(hero?.resources?.money ?? 0);
  get("game-filters").textContent = hero?.resources?.filters ?? 0;
  if (profile.campaign) refreshGameCalendar(profile.campaign);
}

function show(screen, focusId) {
  const inGame = screen === "campaign" || screen === "legend-intro" || screen === "station-map-intro" ||
    screen === "station-life-intro" || screen === "station-life" ||
    screen === "game-system-menu" || screen === "technopark" ||
    (screen === "bonus-skills" && bonusSkillsFromCampaign) || (screen === "settings" && gameSettingsReturn);
  activeScreen = screen;
  document.body.classList.toggle("intro-mode", screen === "intro");
  document.body.classList.toggle("game-mode", Boolean(inGame));
  get("game-toolbar").hidden = !inGame;
  if (inGame) refreshGameToolbar();
  for (const id of ["resource-quest", "loading", "menu", "intro", "creator", "origin", "identity", "legend", "legend-intro", "station-map-intro", "profession", "skills", "perks", "review", "bonus-skills", "upgrades", "shop", "settings", "campaign", "station-life-intro", "station-life", "game-system-menu", "campaign-defeat", "spirit", "technopark"]) {
    get(id).hidden = id !== screen;
  }
  get("continue").disabled = !profile.campaign && !profile.pendingCampaignStart;
  get("open-spirit").hidden = !profile.spirit.revealed;
  if (focusId) {
    window.scrollTo(0, 0);
    get(focusId).focus({ preventScroll: true });
  }
}

function needsStationRoutine(campaign) {
  return !campaign.stationLife ||
    (campaign.technopark?.stage === "complete" && !campaign.technopark.restCycleDone);
}

function openCampaign() {
  if (!profile.campaign) {
    if (profile.pendingCampaignStart) openLegendSelection();
    return;
  }
  const deadline = legendDeadlineLoss(profile.campaign);
  if (deadline || profile.campaign.lossReason || profile.campaign.technopark?.stage === "defeat") {
    openCampaignDefeat(deadline || profile.campaign.lossReason || "В вылазке никто не выжил.");
    return;
  }
  if (profile.campaign.openingStage === "legend") {
    renderLegendIntro(profile.campaign.hero.legend);
    return;
  }
  if (profile.campaign.openingStage === "map") {
    show("station-map-intro", "station-map-intro-title");
    return;
  }
  if (profile.campaign.openingStage === "station" || profile.campaign.stationLifeIntroPending) {
    show("station-life-intro", "station-life-intro-title");
    return;
  }
  if (profile.campaign.pendingRecipe) tickStationCraft();
  if (!profile.campaign.knownRecipes || !profile.campaign.recipeStock?.approvedOnly ||
    profile.campaign.recipeStock.cycle !== Math.floor(campaignCalendar(profile.campaign).elapsedDays / 14)) {
    const campaign = profile.campaign;
    save({ ...profile, campaign: { ...campaign, ...campaignRecipeState(campaign) } });
  }
  if (resourceQuestActive() && !["ready", "station"].includes(profile.campaign.resourceQuest.stage)) {
    openResourceQuest();
    return;
  }
  if (profile.campaign.technopark && !["complete", "defeat"].includes(profile.campaign.technopark.stage)) {
    openTechnopark();
    return;
  }
  updateBonusButton("campaign-bonus-skills", profile.campaign.hero.pendingBonusSkills ?? 0);
  const campaign = profile.campaign;
  const life = needsStationRoutine(campaign) ? null : campaign.stationLife;
  get("open-station-life").hidden = Boolean(life);
  get("station-home-panel").hidden = !life;
  get("station-navigation").hidden = !life;
  if (!life) {
    openStationLifeForm(campaign);
    show("station-life", "station-life-title");
    return;
  }
  get("station-life-result").textContent = "Две недели завершены. " + describeStationEffects(life.missionEffects);
  if (campaign.stationDialogue?.armorLoan === "due") {
    stationNpc = "oleg";
    openStationScene("walk");
    return;
  }
  openStationScene(currentStationScene);
}

function legendDeadlineLoss(campaign) {
  const rule = {
    "missing-brother": [90, "Срок поисков истёк. Герой узнал, что брат погиб."],
    "closed-station": [60, "Срок истёк. Герой узнал, что люди на родной станции погибли."]
  }[campaign.hero.legend];
  if (!rule || !campaign.legendQuest?.available || campaign.legendQuest.reachedGoal) return "";
  const cycle = campaign.goodsStock?.period ?? 0;
  return cycle >= Math.ceil(rule[0] / 14) ? rule[1] : "";
}

const stationFood = {
  poor: { cost: 250, health: 0, savingThrows: 0 },
  basic: { cost: 600, health: 0, savingThrows: 0 },
  good: { cost: 1100, health: 30, savingThrows: 1 },
  luxury: { cost: 2000, health: 50, savingThrows: 2 }
};
const stationLodging = { tent: 200, shack: 350, wagon: 500, room: 1000 };
const stationRest = { none: 0, cafe: 200, bath: 300, sauna: 500 };
const stationLodgingRecovery = { tent: 2, shack: 5, wagon: 10, room: 15 };
const stationFoodRecovery = { poor: 0, basic: 2, good: 4, luxury: 8 };
const stationRestRecovery = { cafe: 2, bath: 5, sauna: 7 };

function stationRestChoices(rest) {
  return Array.isArray(rest) ? rest : rest && rest !== "none" ? [rest] : [];
}

function stationDailyRecovery(lodging, food, rest) {
  return (stationLodgingRecovery[lodging] ?? 0) + (stationFoodRecovery[food] ?? 0) +
    stationRestChoices(rest).reduce((sum, choice) => sum + (stationRestRecovery[choice] ?? 0), 0);
}

for (const [name, rates] of [
  ["station-lodging", stationLodgingRecovery], ["station-food", stationFoodRecovery], ["station-rest", stationRestRecovery]
]) {
  for (const input of document.querySelectorAll('input[name="' + name + '"]')) {
    const rate = rates[input.value];
    const label = input.closest("label");
    const note = document.createElement("small");
    note.className = "station-recovery-option";
    note.textContent = "+" + rate + " НР/день · +" + rate * 14 + " НР за 14 дней";
    const content = label.querySelector("span");
    if (content) content.append(note);
    else {
      const description = document.createElement("span");
      while (input.nextSibling) description.append(input.nextSibling);
      label.append(description);
      description.append(note);
    }
  }
}

function recoverHealth(hero, amount) {
  const maxHealth = expeditionHealthLimit(hero);
  return Math.min(maxHealth, heroCurrentHealth(hero) + amount);
}

function radiationHealthLimit(hero, base = hero.health ?? 120) {
  return Math.max(1, base - 10 * Math.max(0, hero.radiation ?? 0));
}

function clampRadiationHealth(hero, limit = radiationHealthLimit(hero)) {
  return { ...hero, currentHealth: hero.dead ? 0 : Math.min(limit, hero.currentHealth ?? hero.health ?? 120) };
}

function hasAnyPerk(hero, ...ids) {
  return heroPerks(hero).some(id => ids.includes(id));
}

function syncPerkHealth(hero) {
  const bonus = 40 * Number(hasAnyPerk(hero, "hunter-3", "engineer-11")) +
    100 * Number(hasAnyPerk(hero, "assault-33", "heavy-tank-24")) + 100 * Number(hasAnyPerk(hero, "bandit-11-health")) +
    20 * Number(hasAnyPerk(hero, "engineer-24", "heavy-tank-10"));
  const gain = bonus - (hero.perkHealthBonus ?? 0);
  if (!gain) return hero;
  return { ...hero, perkHealthBonus: bonus, health: (hero.health ?? 120) + gain,
    currentHealth: hero.dead ? 0 : Math.max(1, (hero.currentHealth ?? hero.health ?? 120) + gain) };
}

function sharedSkillBonus(hero, skill) {
  const hunting = ["awareness", "survival", "stealth"].includes(skill) && hasAnyPerk(hero, "hunter-3") ? 2 : 0;
  const awareness = skill === "awareness" ?
    2 * Number(hasAnyPerk(hero, "hunter-24", "engineer-30")) + 2 * Number(hasAnyPerk(hero, "hunter-29", "engineer-35")) : 0;
  const stealth = skill === "stealth" ?
    2 * Number(hasAnyPerk(hero, "hunter-21", "saboteur-15")) + 2 * Number(hasAnyPerk(hero, "hunter-22", "saboteur-16")) : 0;
  return hunting + awareness + stealth;
}

function effectiveHeroAttribute(hero, key) {
  const base = hero.attributes?.[key] ?? 0;
  const campaign = profile.campaign;
  if (key !== "strength" || !campaign || hero.dead || hero.drugAddiction) return base;
  const party = [campaign.hero, ...(campaign.companions ?? [])];
  const sameHero = member => member === hero || Boolean(hero.id && member.id === hero.id);
  if (!party.some(sameHero)) return base;
  return base + Number(party.some(member => !member.dead && !sameHero(member) && heroPerks(member).includes("medic-2")));
}

function treatmentStrength(hero) {
  return Math.max(0, effectiveHeroAttribute(hero, "strength") - (hero.spentAttributes?.strength ?? 0));
}

function spendTreatmentStrength(hero) {
  return { ...hero, spentAttributes: { ...hero.spentAttributes, strength: (hero.spentAttributes?.strength ?? 0) + 1 } };
}

function stationImprovementHours(overtime) {
  return 10 * (overtime ? 1 : 2);
}

function stationImprovementLabel(hours) {
  return "Свободное время — " + hours + " ч";
}

function engineeringSideIncome(hero) {
  return 10 * (80 + 30 * (hero.level ?? 1));
}

function traderStallIncome(hero, roll = rollBetween) {
  return 100 * (roll(1, 10) + roll(1, 10)) + 200 * (hero.level ?? 1);
}

function quoteStationLife() {
  const values = new FormData(get("station-life-form"));
  const job = stationJobs().find(entry => entry.id === values.get("station-job")) ?? stationJobs()[0];
  const unemployed = job.id === "unemployed";
  const schedule = unemployed ? "normal" : values.get("station-schedule") ?? "normal";
  const overtime = schedule === "overtime";
  const shorter = schedule === "short";
  const workDays = unemployed ? 0 : shorter ? 9 : 10;
  const freeDays = unemployed ? 7 : shorter ? 2 : 1;
  const food = values.get("station-food");
  const lodging = values.get("station-lodging");
  const rest = values.getAll("station-rest");
  const { campaign } = profile;
  const { hero } = campaign;
  const origin = hero.rpgOrigin ? hero.nationality : null;
  const workIncome = Math.round(10 * job.dailyPay * (overtime ? 1.25 : shorter ? 0.85 : 1));
  const farmIncome = origin === "volgograd_farmer" ? 100 + 200 * (hero.level ?? 1) : 0;
  const sideIncome = [hero, ...(campaign.companions ?? [])]
    .filter(member => !member.dead && hasAnyPerk(member, "engineer-10"))
    .reduce((sum, member) => sum + engineeringSideIncome(member), 0);
  const income = workIncome + farmIncome + sideIncome + (campaign.pendingFamilyAid ?? 0);
  const foodMultiplier = ["belarus_stalwart", "india_yogi"].includes(origin) ? 2 : origin === "china_kungfu" ? 1.5 : 1;
  const foodSurcharge = ["usa_survivor", "latin_adventurer", "portugal_sailor"].includes(origin) ? 200 : 0;
  const foodCost = Math.round(stationFood[food].cost * foodMultiplier) + foodSurcharge +
    (hero.legend === "stray-cat" ? 150 : 0);
  const expenses = foodCost + stationLodging[lodging] + rest.reduce((sum, choice) => sum + stationRest[choice], 0);
  const balance = (hero.resources?.money ?? 0) + income - expenses;
  const dailyRecovery = stationDailyRecovery(lodging, food, rest);
  return { job: job.id, schedule, overtime, workDays, freeDays, food, lodging, rest, workIncome, sideIncome, income, expenses, balance, dailyRecovery,
    improvementHours: unemployed ? 0 : shorter ? 2 * workDays : stationImprovementHours(overtime),
    foodCost, lodgingCost: stationLodging[lodging],
    restCosts: Object.fromEntries(rest.map(choice => [choice, stationRest[choice]])),
    improvementBonus: lodging === "room" ? 1 : 0, missionEffects: {
    health: stationFood[food].health,
    savingThrows: stationFood[food].savingThrows,
    ...(rest.includes("bath") ? { radiationProtection: 1, evasionPoints: 5 } : {}),
    actions: overtime ? -1 : 0
  } };
}

function describeStationEffects(effects) {
  const labels = [];
  if (effects.health) labels.push("+" + effects.health + " НР");
  if (effects.savingThrows) labels.push("+" + effects.savingThrows + " к спасброскам");
  for (const id of effects.restSkills ?? []) {
    const [, title] = skillGroups["civil-skills"].find(([key]) => key === id);
    labels.push("+1 к навыку «" + title + "»");
  }
  if (effects.restAttribute) {
    const [, title] = attributes.find(([key]) => key === effects.restAttribute);
    labels.push("+1 к параметру «" + title + "»");
  }
  if (effects.radiationProtection) labels.push("+1 к защите от радиации");
  if (effects.evasionPoints) labels.push("+5 п.п. к уклонению");
  if (effects.fatigueRemoved) labels.push("усталость от допсмен снята");
  if (effects.actions) labels.push(effects.actions + " ко всем действиям" +
    (effects.illness ? " (болезнь" + (effects.actions < -effects.illness ? " и усталость" : "") + ")" : " от усталости"));
  return labels.length ? "На следующую миссию — " + labels.join(", ") + "." : "Без временных эффектов на миссию.";
}

function applyStationRest(life) {
  const effects = life.missionEffects;
  for (const rest of stationRestChoices(life.rest)) switch (rest) {
    case "cafe": {
      const pool = skillGroups["civil-skills"].map(([id]) => id);
      effects.restSkills = Array.from({ length: 2 }, () =>
        pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
      );
      break;
    }
    case "sauna":
      effects.restAttribute = attributes[Math.floor(Math.random() * attributes.length)][0];
      effects.fatigueRemoved = life.overtime;
      effects.actions = 0;
      break;
  }
}

function stationPostAttackChance(campaign) {
  return Math.max(0, Math.min(100, campaign.stationStatus?.threat ?? campaign.stationDefense?.postAttackChance ?? 20));
}

const stationMarketGroups = {
  foodMedicine: "Еда и медицина",
  weapons: "Оружейные товары",
  armorProtection: "Броня и защита",
  filters: "Фильтры"
};
const legacyStationMarketPercent = [70, 80, 90, 100, 150, 200, 250];

function stationMarketPercent(status, group) {
  return status?.marketPercent?.[group] ?? legacyStationMarketPercent[3 + (status?.market?.[group] ?? 0)] ?? 100;
}

function stationMarketLabel(percent) {
  if (percent === 100) return "Обычные цены";
  return (percent < 100 ? "Изобилие" : "Дефицит") + " ×" + (percent / 100).toLocaleString("ru-RU");
}

function advanceStationMarket(status, roll = rollBetween) {
  const marketPercent = Object.fromEntries(Object.keys(stationMarketGroups).map(group => {
    const result = roll(1, 100);
    const change = result <= 5 ? -10 : result <= 35 ? -5 : result <= 65 ? 0 : result <= 95 ? 5 : 10;
    return [group, Math.max(70, Math.min(250, stationMarketPercent(status, group) + change))];
  }));
  return { ...status, marketPercent };
}

function stationMarketPrice(item) {
  const group = stationMarketProductGroups.get(item.baseId ?? item.id);
  return Math.round(item.price * stationMarketPercent(profile.campaign.stationStatus, group) / 100);
}

function renderStationStatus(campaign) {
  const status = campaign.stationStatus;
  get("station-population").textContent = status?.population ?? 258;
  const hope = Math.max(0, Math.min(100, status?.hope ?? 50));
  const threat = stationPostAttackChance(campaign);
  for (const [id, value] of [["hope", hope], ["threat", threat]]) {
    get("station-" + id).value = value;
    get("station-" + id + "-value").textContent = value + "%";
  }
  renderList("station-market-status", Object.entries(stationMarketGroups).map(([id, title]) =>
    [title, stationMarketLabel(stationMarketPercent(status, id))]));
}

function stationEngineerSkill(hero) {
  return [["gunsmithing", "Оружейное дело"], ["engineering", "Инженерия"]]
    .map(([id, title]) => {
      const known = hero.skills?.find(skill => skill.id === id);
      return { title, value: (known ? campaignSkillValue(hero, "intelligence", known) : (hero.attributes?.intelligence ?? 0)) +
        Number(title === "Инженерия" && partyHasTool("wrench32")) };
    }).sort((a, b) => b.value - a.value)[0];
}

function resolveStationWork(campaign, life, recoveredHealth, roll = rollBetween) {
  const { hero } = campaign;
  if (life.job === "guard" && roll(1, 100) <= stationPostAttackChance(campaign)) {
    const injuryPercent = roll(5, 50);
    const damage = Math.min(Math.max(0, recoveredHealth - 1), Math.round((hero.health ?? 120) * injuryPercent / 100));
    const extraPay = Math.round((life.workIncome ?? life.income) * .25);
    const experience = technoparkExperienceAmount(hero, roll(5, 50));
    return { currentHealth: recoveredHealth - damage, extraPay, experience,
      report: "На пост напали. Ранение: −" + damage + " НР (" + injuryPercent + "% от максимума до ограничения). " +
        "Компенсация: +" + formatMoney(extraPay) + " · опыт: +" + experience + "." };
  }
  if (life.job === "engineer") {
    const skill = stationEngineerSkill(hero);
    const checks = Array.from({ length: life.workDays ?? 10 }, () => roll(1, 20) + skill.value - expeditionWoundPenalty(hero));
    const successes = checks.filter(total => total >= 5).length;
    const extraPay = successes * 20;
    const experience = successes * technoparkExperienceAmount(hero, 4);
    return { currentHealth: recoveredHealth, extraPay, experience, checks,
      report: skill.title + " · сложность 5 · успехов " + successes + "/" + checks.length + ". " +
        "Доплата: +" + formatMoney(extraPay) + " · опыт: +" + experience + "." };
  }
  if (life.job === "medic") {
    const skill = skillCheckValue(hero, "medicine");
    const checks = Array.from({ length: 4 }, () => roll(1, 20) + skill - expeditionWoundPenalty(hero));
    const successes = checks.filter(total => total >= 14).length;
    const extraPay = successes * 50;
    const ill = roll(1, 100) <= 10;
    return { currentHealth: recoveredHealth, extraPay, experience: 0, ill,
      report: "Медицина · сложность 14 · успехов " + successes + "/4. Доплата: +" + formatMoney(extraPay) +
        "." + (ill ? " Герой заболел: −2 ко всем действиям на следующей вылазке." : "") };
  }
  return { currentHealth: recoveredHealth, extraPay: 0, experience: 0,
    report: life.job === "guard" ? "За две недели на пост не нападали." : "" };
}

function resolveStationTheft(hero, lodging, inventory, roll = rollBetween) {
  const items = Object.keys(inventory).filter(id => inventory[id] > 0);
  if (!items.length || !["tent", "shack"].includes(lodging) || roll(1, 100) > 5) return "";
  if (lodging === "shack") {
    const total = roll(1, 20) + skillCheckValue(hero, "awareness") - expeditionWoundPenalty(hero);
    if (total >= 12) return "Внимательность " + total + "/12. Герой заметил вора и сохранил вещи.";
  }
  const id = items[roll(0, items.length - 1)];
  if (--inventory[id] === 0) delete inventory[id];
  return "За время ночлега украли: " + (stationItem(id)?.title ?? id) + " ×1.";
}

function stationLifePreferences(life) {
  if (!life) return null;
  const { job, food, lodging } = life;
  return { job, food, lodging };
}

function openStationLifeForm(campaign) {
  const form = get("station-life-form");
  form.reset();
  const previous = campaign.stationLifePreferences ?? stationLifePreferences(campaign.stationLife);
  for (const [field, value] of [["station-food", previous?.food], ["station-lodging", previous?.lodging]]) {
    const option = Array.from(form.elements.namedItem(field)).find(input => input.value === value);
    if (option) option.checked = true;
  }
  renderStationLife(previous?.job);
}

function renderStationLife(preferredJob) {
  const field = get("station-job");
  const previouslySelected = preferredJob ?? field.value;
  const jobs = stationJobs();
  field.replaceChildren(...jobs.map(job => new Option(job.title, job.id)));
  if (jobs.some(job => job.id === previouslySelected)) field.value = previouslySelected;
  const quote = quoteStationLife();
  const job = jobs.find(option => option.id === quote.job);
  for (const option of get("station-life-form").querySelectorAll('[name="station-schedule"]')) {
    option.disabled = job.id === "unemployed";
  }
  const details = job.id === "guard" ? " Шанс нападения: " + stationPostAttackChance(profile.campaign) +
    "%. При нападении — риск ранения, опыт и компенсация 25% оплаты." :
    job.id === "engineer" ? " Каждый рабочий день — проверка лучшего из двух навыков (" +
      stationEngineerSkill(profile.campaign.hero).title + "), сложность 5. Успех: +2 A и базовые +4 опыта." : "";
  get("station-work").textContent = job.id === "unemployed"
    ? "7 свободных дней. Питание, жильё и отдых оплачиваются из запаса героя."
    : formatMoney(job.dailyPay) + " за смену · рабочих дней: " + quote.workDays +
    " · свободных: " + quote.freeDays + "." + details + (job.id === "medic" ?
      " Четыре проверки Медицины, сложность 14, по 5 A за успех. Шанс заболеть — 10%." : "");
  const sauna = quote.rest.includes("sauna");
  const restPreview = (quote.rest.includes("cafe") ? " Два навыка определятся при подтверждении." : "") +
    (sauna ? " Параметр определится при подтверждении. Усталость от допсмен снимается." : "");
  const previewEffects = sauna ? { ...quote.missionEffects, actions: 0 } : quote.missionEffects;
  get("station-life-budget").textContent = "Оплата " + formatMoney(quote.income) + (quote.sideIncome ? " · халтурка " + formatMoney(quote.sideIncome) : "") +
    " · расходы " + formatMoney(quote.expenses) + " · остаток " + formatMoney(quote.balance) +
    ". " + describeStationEffects(previewEffects) + restPreview + " " + stationImprovementLabel(quote.improvementHours) + ".";
  const hero = profile.campaign.hero;
  const capacity = quote.dailyRecovery * 14;
  const recovered = recoverHealth(hero, capacity) - heroCurrentHealth(hero);
  get("station-recovery-preview").textContent = "Восстановление — " + quote.dailyRecovery +
    " НР в день × 14 = до " + capacity + " НР. Герой восстановит " + recovered +
    " НР. Потраченные параметры восстановятся полностью.";
  get("confirm-station-life").disabled = quote.balance < 0;
}

get("station-life-form").onchange = () => renderStationLife();
get("station-life-form").onsubmit = event => {
  event.preventDefault();
  const { campaign } = profile;
  if (!campaign || !needsStationRoutine(campaign) || campaign.hero.dead) return;
  const life = quoteStationLife();
  if (life.balance < 0) return;
  const cycleHero = expireFoodSupplements(campaign.hero);
  applyStationRest(life);
  const recoveredHealth = recoverHealth(cycleHero, life.dailyRecovery * 14);
  life.recoveredHealth = recoveredHealth - heroCurrentHealth(cycleHero);
  const work = resolveStationWork(campaign, life, recoveredHealth);
  life.traderIncome = stationRoster().filter(member => !member.dead && hasAnyPerk(member, "bandit-trader-5"))
    .reduce((sum, member) => sum + traderStallIncome(member), 0);
  life.income += life.traderIncome;
  life.balance += life.traderIncome;
  if (work.ill) {
    life.missionEffects.actions -= 2;
    life.missionEffects.illness = 2;
  }
  const inventory = { ...sharedCampaignInventory() };
  life.theftReport = resolveStationTheft(campaign.hero, life.lodging, inventory);
  life.waterRadiation = Number(life.food === "poor" && rollBetween(1, 100) <= 15);
  life.work = work;
  life.income += work.extraPay;
  life.balance += work.extraPay;
  const hero = clampRadiationHealth({ ...cycleHero, currentHealth: work.currentHealth, spentAttributes: {},
    radiation: (campaign.hero.radiation ?? 0) + life.waterRadiation,
    experience: (campaign.hero.experience ?? 0) + work.experience,
    resources: { ...campaign.hero.resources, money: life.balance } });
  const calendar = advanceCampaignCalendar(campaign, 14, life.freeDays);
  const technopark = campaign.technopark?.stage === "complete"
    ? { ...campaign.technopark, restCycleDone: true } : campaign.technopark;
  const completedAchievements = [...campaignAchievements(campaign), "first-two-weeks"];
  if (save({ ...profile, campaign: {
    ...campaign, hero, inventory, stationLife: life, stationLifePreferences: stationLifePreferences(life),
    calendar, technopark, pendingFamilyAid: 0, craftRetry: null,
    stationSkillExperience: {}, traderUsedPurchases: 0, traderDirectSales: 0,
    companions: campaign.companions?.map(expireFoodSupplements), reserveCompanions: campaign.reserveCompanions?.map(expireFoodSupplements),
    stationStatus: advanceStationMarket(campaign.stationStatus),
    goodsStock: rollStationGoods((campaign.goodsStock?.period ?? Math.floor(campaignCalendar(campaign).elapsedDays / 14)) + 1),
    completedAchievements: [...new Set(completedAchievements)]
  } })) {
    currentStationScene = "home";
    openCampaign();
  }
};
get("open-station-life").onclick = openCampaign;
function advanceCampaignOpening(expected, next) {
  const { campaign } = profile;
  if (campaign && (campaign.openingStage ?? (campaign.stationLifeIntroPending ? "station" : null)) === expected &&
    save({ ...profile, campaign: { ...campaign, openingStage: next, stationLifeIntroPending: false } })) openCampaign();
}
get("legend-intro-next").onclick = () => advanceCampaignOpening("legend", "station");
get("station-life-intro-next").onclick = () => advanceCampaignOpening("station", "map");
get("station-map-intro-next").onclick = () => advanceCampaignOpening("map", null);
get("back-to-station").onclick = () => openStationScene("home");
get("spend-station-free-day").onclick = () => {
  const { campaign } = profile;
  const { freeDays } = campaignCalendar(campaign);
  if (needsStationRoutine(campaign) || freeDays < 1) return;
  const calendar = advanceCampaignCalendar(campaign, 1, freeDays - 1);
  const life = campaign.stationLife;
  const currentHealth = recoverHealth(campaign.hero, life.dailyRecovery ?? stationDailyRecovery(life.lodging, life.food, life.rest));
  const hero = { ...campaign.hero, currentHealth };
  const next = { ...campaign, hero, calendar };
  if (save({ ...profile, campaign: { ...next, ...campaignRecipeState(next) } })) openStationScene("home");
};

function stationFreeDayJob(life) {
  return stationJobs().find(job => job.id === life?.job && job.dailyPay > 0);
}

get("work-station-free-day").onclick = () => {
  const { campaign } = profile;
  const { freeDays } = campaignCalendar(campaign);
  const life = campaign.stationLife;
  const job = stationFreeDayJob(life);
  if (needsStationRoutine(campaign) || freeDays < 1 || campaign.hero.dead || !job) return;
  const { hero } = campaign;
  const shift = job.id === "engineer" ? resolveStationWork(campaign, { job: job.id, workDays: 1 }, heroCurrentHealth(hero)) : null;
  const pay = job.dailyPay + (shift?.extraPay ?? 0);
  const next = {
    ...campaign,
    calendar: advanceCampaignCalendar(campaign, 1, freeDays - 1),
    hero: { ...hero, experience: (hero.experience ?? 0) + (shift?.experience ?? 0),
      resources: { ...hero.resources, money: (hero.resources?.money ?? 0) + pay } },
    stationLife: { ...life, freeDayWorkReport: "Свободный день отработан. Оплата: +" +
      formatMoney(pay) + "." + (shift?.report ? " " + shift.report : "") }
  };
  if (save({ ...profile, campaign: { ...next, ...campaignRecipeState(next) } })) openStationScene("home");
};

const stationScenes = {
  home: ["Станция", "station.png", "Автозаводская"],
  market: ["Торговля", "station-trader.png", "Торговец за прилавком лавки на Автозаводской"],
  upgrades: ["Улучшение", "expedition-prep.jpg", "Герои ремонтируют и готовят снаряжение"],
  hero: ["Герои", "station.png", "Автозаводская"],
  walk: ["Прогулка", "station-cafe.jpg", "Кафе на станции"],
  missions: ["Задания", "station.png", "Общий вид Автозаводской"]
};
let currentStationScene = "home";
let campaignShop = false;

function renderStationRoutine() {
  const { hero, stationLife: life } = profile.campaign;
  get("station-work-result").textContent = [life.work?.report, life.freeDayWorkReport, life.theftReport,
    life.traderIncome ? "Доход ларька: " + formatMoney(life.traderIncome) + "." : "",
    life.waterRadiation ? "Из-за некачественной воды герой получил +1 РАД." : ""].filter(Boolean).join(" ");
  get("spend-station-free-day").hidden = campaignCalendar(profile.campaign).freeDays < 1;
  const freeDayJob = stationFreeDayJob(life);
  const workFreeDay = get("work-station-free-day");
  workFreeDay.hidden = campaignCalendar(profile.campaign).freeDays < 1 || !freeDayJob || hero.dead;
  workFreeDay.textContent = freeDayJob ? "Провести день работая · " + formatMoney(freeDayJob.dailyPay) : "Провести день работая";
  get("station-recovery-status").textContent = "Здоровье: " + heroCurrentHealth(hero) + " / " + radiationHealthLimit(hero) +
    " НР · восстановлено за период: " + (life.recoveredHealth ?? 0) +
    " НР · Сила для лечения: " + treatmentStrength(hero) + " / " + (hero.attributes?.strength ?? 0);
  const medicines = heroCurrentHealth(hero) < radiationHealthLimit(hero) ? availableMedicineIds() : [];
  get("station-treatment-options").replaceChildren(...medicines.filter(id => technoparkSupplyCount(id) > 0).map(id => {
    const item = stationItem(id);
    const practitioner = stationSkillUsers("medicine")[0];
    const free = id === "regenerationSalve";
    return rosterButton("Применить: " + item.title + (free ? " · без расхода Силы" :
      " · " + practitioner?.hero.name + " (Медицина " + practitioner?.skill + ") · 1 Сила"),
      () => healOnStation(id), !free && !treatmentStrength(hero));
  }));
  get("station-life-hours").textContent = stationImprovementLabel(life.improvementHours ?? stationImprovementHours(life.overtime));
  const job = stationJobs().find(option => option.id === life.job)?.title ?? stationJobs()[0].title;
  const food = { poor: "Скудное", basic: "Обычное", good: "Хорошее", luxury: "Шикарное" };
  const lodging = { tent: "Палатка на платформе", shack: "Комната из досок и профлистов", wagon: "Отдельный вагон", room: "Отдельная комната" };
  const rest = { none: "Без платного отдыха", cafe: "Кафе", bath: "Тёплая ванна", sauna: "Баня и массаж" };
  renderList("station-life-choices", [
    ["Работа: " + job + (life.overtime ? ", с допсменами" : life.schedule === "short" ? ", на день меньше" : ""), "+" + formatMoney(life.income)],
    ["Питание: " + food[life.food], "−" + formatMoney(life.foodCost ?? ({ basic: 140, good: 350, luxury: 1000 })[life.food] ?? stationFood[life.food].cost)],
    ["Жильё и сон: " + lodging[life.lodging], "−" + formatMoney(life.lodgingCost ?? ({ tent: 50, wagon: 200, room: 400 })[life.lodging] ?? stationLodging[life.lodging])],
    ...(stationRestChoices(life.rest).length ? stationRestChoices(life.rest).map(choice =>
      ["Отдых: " + rest[choice], "−" + formatMoney(life.restCosts?.[choice] ?? ({ cafe: 100, bath: 200, sauna: 400 })[choice])]) : [["Без платного отдыха", formatMoney(0)]])
  ]);
}

const experienceThresholds = [100, 300, 500, 800];
while (experienceThresholds.length < 10) {
  experienceThresholds.push(experienceThresholds.slice(-3).reduce((sum, value) => sum + value, 0));
}

function heroExperienceLabel(hero) {
  const level = hero.level ?? 1;
  const experience = (hero.experience ?? 0).toLocaleString("ru-RU");
  const threshold = experienceThresholds[level - 1];
  return threshold == null ? "Опыт — " + experience :
    "Опыт — " + experience + " / " + threshold.toLocaleString("ru-RU") + " до " + (level + 1) + "-го уровня";
}

function legendSkillModifier(hero, id) {
  if (hero.legend === "ussr" && ["speech", "science", "engineering"].includes(id)) return -2;
  return hero.legend === "wastelander" && id === "tunnelLore" ? -6 : 0;
}

function campaignSkillValue(hero, attribute, skill) {
  const aptitude = attribute ? Math.max(...[attribute].flat().map(key => effectiveHeroAttribute(hero, key))) : 0;
  const ageBonus = Number(Boolean(attribute && hero.ageGroup === "older") ||
    (skill.id === "melee" && hero.ageGroup === "young"));
  const practice = Math.max(1, (hero.level ?? 1) - (skill.learnedAtLevel ?? 1) + 1);
  return practice + aptitude + ageBonus + (skill.bonus ?? 0) + (hero.originSkillModifiers?.[skill.id] ?? 0) +
    legendSkillModifier(hero, skill.id);
}

function skillCheckValue(hero, id) {
  const [, , attribute] = skillGroups["civil-skills"].find(([key]) => key === id);
  const known = hero.skills?.find(skill => skill.id === id);
  const intoxication = hero === profile.campaign?.hero && profile.campaign.technopark?.stage === "battle"
    ? profile.campaign.technopark.intoxication ?? 0 : 0;
  return (known ? campaignSkillValue(hero, attribute, known) :
    Math.max(...[attribute].flat().map(key => effectiveHeroAttribute(hero, key))) +
      Number(id === "medicine" && hero.ageGroup === "older") + (hero.originSkillModifiers?.[id] ?? 0) +
      legendSkillModifier(hero, id)) - intoxication + sharedSkillBonus(hero, id) +
    Number(id === "engineering" && partyHasTool("wrench32")) +
    2 * Number(id === "survival" && profile.campaign && (sharedCampaignInventory().survivalKit ?? 0) > 0) +
    2 * Number(id === "stealth" && stationItem(hero.equipment?.protective)?.baseId === "camouflageSuit");
}

function stationSkillUsers(id) {
  return stationRoster().map((hero, index) => ({ hero, index, skill: skillCheckValue(hero, id) }))
    .filter(({ hero }) => !hero.dead).sort((a, b) => b.skill - a.skill);
}

function medicineRecovery(id, practitioner, selectedMedic = false) {
  if (id === "regenerationSalve") return rollBetween(60, 120);
  if (medicalKitCharges(id)) {
    const best = selectedMedic ? null : stationSkillUsers("medicine").find(({ hero }) => heroCurrentHealth(hero) > 0);
    return 10 + 10 * (best?.skill ?? skillCheckValue(practitioner, "medicine"));
  }
  return rollBetween(...technoparkMedicines[id]) + 10 * skillCheckValue(practitioner, "medicine") +
    (hasAnyPerk(practitioner, "medic-10", "hunter-32", "heavy-tank-30") ? 40 : 0);
}

function bestExpeditionMedic(party) {
  return party.filter(hero => !hero.dead && heroCurrentHealth(hero) > 0)
    .map(hero => ({ hero, skill: skillCheckValue(hero, "medicine") }))
    .sort((a, b) => b.skill - a.skill)[0];
}

function renderExpeditionTreatment(container, patients, medicines, medic, treat) {
  const panel = document.createElement("section");
  panel.className = "expedition-treatment";
  const roster = document.createElement("div");
  roster.className = "expedition-treatment-roster";
  for (const patient of patients) {
    const card = rosterMeter(patient.name, patient.hp, patient.max, "health");
    const status = document.createElement("small");
    status.textContent = [patient.hp >= patient.max ? "Без ран" : patient.hp <= 1 ? "Критическое состояние" :
      "Не хватает " + (patient.max - patient.hp) + " НР", patient.status].filter(Boolean).join(" · ");
    card.append(status);
    roster.append(card);
  }
  panel.append(roster);
  const wounded = patients.filter(patient => patient.hp > 0 && patient.hp < patient.max);
  const note = document.createElement("p");
  note.textContent = !wounded.length ? "Лечение не требуется." : !medicines.length ? "Медикаментов нет." :
    (medic ? "Лечит " + medic.hero.name + " · Медицина " + medic.skill : "Нет доступного медика.");
  panel.append(note);
  if (wounded.length && medicines.length && medic) {
    const target = document.createElement("select");
    target.setAttribute("aria-label", "Кого лечить");
    target.replaceChildren(...wounded.map(patient => new Option(patient.name, patient.key)));
    const supply = document.createElement("select");
    supply.setAttribute("aria-label", "Медикамент");
    supply.replaceChildren(...medicines.map(item => new Option(
      stationItem(item.id).title + " ×" + item.count, item.id)));
    const apply = rosterButton("Лечить", () => treat(supply.value, target.value));
    const refresh = () => {
      const patient = wounded.find(entry => String(entry.key) === target.value);
      apply.disabled = !patient || (supply.value !== "regenerationSalve" && !patient.canSpendStrength);
      apply.title = apply.disabled ? "Для лечения нужна 1 Сила." : "";
    };
    target.onchange = supply.onchange = refresh;
    refresh();
    panel.append(target, supply, apply);
  }
  container.append(panel);
}

function technoparkSkillAction(title, skill) {
  const hero = technoparkSkillActor(skill);
  return title + " · " + hero.name + " (" + skillCheckValue(hero, skill) + ")";
}

function recipeBasePrice(difficulty) {
  return 10 * Math.round(difficulty ** 2 / 10);
}
const recipeBookIcon = "M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zm9 2v15";

function drawUnknownRecipe(recipes, excluded, windowSize, random = Math.random) {
  const candidates = recipes.filter(recipe => !excluded.has(recipe.id))
    .sort((a, b) => a.dc - b.dc).slice(0, windowSize);
  return candidates.length ? candidates[Math.floor(random() * candidates.length)].id : null;
}

function startingRecipeIds(hero, random = Math.random) {
  const known = new Set();
  for (const [skill, recipes] of Object.entries(campaignRecipes)) {
    const trained = hero.skills?.some(entry => entry.id === skill);
    const count = trained ? 1 + Math.max(1, Math.floor(skillCheckValue(hero, skill) / 2)) : 1;
    for (let i = 0; i < count; i++) {
      const id = drawUnknownRecipe(recipes, known, 6, random);
      if (!id) break;
      known.add(id);
    }
  }
  return [...known];
}

function campaignRecipeState(campaign) {
  const savedRecipes = campaign.knownRecipes;
  const knownRecipes = [...new Set((savedRecipes ?? startingRecipeIds(campaign.hero))
    .filter(id => activeCampaignRecipeIds.has(id)))];
  if (savedRecipes?.some(id => !activeCampaignRecipeIds.has(id))) {
    for (const [skill, recipes] of Object.entries(campaignRecipes)) {
      if (!recipes.length || recipes.some(recipe => knownRecipes.includes(recipe.id))) continue;
      if (recipeDraftCatalog[skill].some(recipe => savedRecipes.includes(recipe.id))) {
        const replacement = drawUnknownRecipe(recipes, new Set(knownRecipes), 6);
        if (replacement) knownRecipes.push(replacement);
      }
    }
  }
  const cycle = Math.floor(campaignCalendar(campaign).elapsedDays / 14);
  let recipeStock = campaign.recipeStock;
  if (recipeStock?.cycle !== cycle || !recipeStock?.approvedOnly) {
    recipeStock = { cycle, approvedOnly: true, ids: cycle < 1 ? [] : Object.values(campaignRecipes)
      .map(recipes => drawUnknownRecipe(recipes, new Set(knownRecipes), 10)).filter(Boolean) };
  }
  return { knownRecipes, recipeStock };
}

function recipeShopItems(campaign) {
  const offered = new Set(campaign.recipeStock?.ids ?? []);
  const known = new Set(campaign.knownRecipes ?? []);
  return Object.values(campaignRecipes).flat().filter(recipe => offered.has(recipe.id) && !known.has(recipe.id))
    .map(recipe => ({
      ...recipe, recipe: true, stack: false, price: recipeBasePrice(recipe.dc), icon: recipeBookIcon,
      title: "Рецепт: " + (stationCraftPlans[recipe.id]?.title ?? recipe.title),
      description: "Сложность " + recipe.dc + ". " + (stationCraftPlans[recipe.id]?.effect ?? recipe.effect) +
        (stationCraftPlans[recipe.id] ? " После покупки рецепт появится в «Улучшении»." :
          " Черновик. После покупки появится в «Улучшении», запуск пока недоступен.")
    }));
}

function tradePurchaseItem(id) {
  const item = tradeInventoryItem(id);
  if (item?.shopExcluded) return null;
  if (shopAmmoIds.has(id) && !shopCompatibleAmmo().has(id)) return null;
  if (!campaignShop) return item;
  if (item) return stationGoodsAvailable(item) ? { ...item, price: stationMarketPrice(item) } : null;
  return recipeShopItems(profile.campaign).find(recipe => recipe.id === id);
}

let stationRecipeSkill = "medicine";
const stationRecipeActors = new Map();

function stationCraftPractitioners(skill) {
  const bonus = profile.campaign.stationLife?.improvementBonus ?? 0;
  return stationSkillUsers(skill).filter(({ hero }) => hero.skills?.some(entry => entry.id === skill))
    .map(candidate => ({ ...candidate, skill: candidate.skill + bonus +
      (["engineering", "gunsmithing"].includes(skill) && hasAnyPerk(candidate.hero, "engineer-12") ? 3 : 0),
      key: candidate.index === 0 ? "main" : candidate.hero.id ?? "slot-" + candidate.index }));
}

function stationCraftPractitioner(skill) {
  const candidates = stationCraftPractitioners(skill);
  const selected = stationRecipeActors.get(skill);
  return candidates.find(({ key }) => key === selected) ?? candidates[0];
}

function renderStationRecipeActor() {
  const field = get("station-recipe-actor");
  const skill = stationRecipeSkill;
  const [, title] = skillGroups["civil-skills"].find(([id]) => id === skill);
  const candidates = stationCraftPractitioners(skill);
  const caption = ({ hero, skill: value }) => hero.name + " · " + title + " " + value;
  const automatic = candidates.length ? caption(candidates[0]) + " (авто)" : "Нет героя с изученным навыком «" + title + "»";
  field.replaceChildren(new Option(automatic, ""),
    ...candidates.map(candidate => new Option(caption(candidate), candidate.key)));
  const selected = stationRecipeActors.get(skill);
  field.value = candidates.some(candidate => candidate.key === selected) ? selected : "";
  field.disabled = !candidates.length;
  field.onchange = () => {
    if (field.value) stationRecipeActors.set(skill, field.value);
    else stationRecipeActors.delete(skill);
    renderStationImprovements();
  };
}

function renderStationImprovements() {
  const { stationLife, pendingRecipe, recipeResult, recipeResultId, recipeResultTitle } = profile.campaign;
  get("station-upgrade-hours").textContent = stationImprovementLabel(
    stationSalvageHours()
  );
  const known = new Set(profile.campaign.knownRecipes ?? []);
  const list = get("station-recipe-list");
  const expanded = new Set([...list.querySelectorAll("details[open]")].map(details => details.dataset.recipe));
  const availableRecipes = skill => campaignRecipes[skill].filter(recipe => known.has(recipe.id));
  get("station-recipe-tabs").replaceChildren(...["medicine", "gunsmithing", "science", "survival", "engineering"].map(skill => {
    const [, title] = skillGroups["civil-skills"].find(([id]) => id === skill);
    const candidates = stationCraftPractitioners(skill);
    const bonus = candidates.length ? Math.max(...candidates.map(entry => entry.skill - expeditionWoundPenalty(entry.hero))) : null;
    const bonusLabel = bonus == null ? "—" : (bonus >= 0 ? "+" : "−") + Math.abs(bonus);
    const tab = rosterButton(title + " · " + bonusLabel, () => {
      stationRecipeSkill = skill;
      get("station-salvage-result").textContent = "";
      renderStationImprovements();
      get("station-recipe-tabs").querySelector('[aria-pressed="true"]').focus();
    });
    tab.setAttribute("aria-pressed", String(skill === stationRecipeSkill));
    return tab;
  }));
  renderStationRecipeActor();
  const recipes = availableRecipes(stationRecipeSkill);
  list.replaceChildren(...recipes.map(recipe => {
    const details = document.createElement("details");
    const plan = stationCraftPlans[recipe.id];
    const title = plan?.title ?? recipe.title;
    const running = pendingRecipe && (pendingRecipe.recipeId ? pendingRecipe.recipeId === recipe.id : pendingRecipe.title === title);
    const finished = recipeResult && (recipeResultId ? recipeResultId === recipe.id :
      recipeResultTitle === title || recipeResult.startsWith(title + " · "));
    details.dataset.recipe = recipe.id;
    details.open = expanded.has(recipe.id) || Boolean(running || finished);
    const heading = document.createElement("summary");
    heading.textContent = title;
    const description = document.createElement("p");
    description.textContent = "Сложность " + recipe.dc + ". " + (plan?.effect ?? recipe.effect) + (plan ? "" : " · Черновик");
    details.append(heading, description);
    if (plan && !running) details.append(stationCraftControls(recipe, plan));
    if (running) {
      const bar = document.createElement("progress");
      bar.id = "station-craft-bar";
      bar.max = stationCraftDuration;
      bar.setAttribute("aria-label", "Выполняется рецепт «" + title + "»");
      details.append(bar);
    }
    if (finished) {
      const result = document.createElement("p");
      result.setAttribute("role", "status");
      result.textContent = recipeResult;
      details.append(result);
      if (profile.campaign.craftRetry?.recipeId === recipe.id && !pendingRecipe && !stationLife.freeCraftRetryUsed) {
        const { targetId, targetQuantity = 1 } = profile.campaign.craftRetry;
        details.append(rosterButton("Повторить попытку без затрат", retryStationCraft,
          (sharedCampaignInventory()[targetId] ?? 0) < targetQuantity));
      }
    }
    return details;
  }));
  if (!recipes.length) list.textContent = "В этом направлении пока нет других известных рецептов.";
  if (stationRecipeSkill === "survival" && profile.campaign.hero.legend === "restaurateur") {
    const cooking = document.createElement("details");
    cooking.className = "station-recipe-card";
    const title = document.createElement("summary");
    title.textContent = "Кухня ресторатора · " + restaurantRecipes.length;
    const note = document.createElement("p");
    note.textContent = "+2 к изготовлению еды. Рецепты появятся позже.";
    cooking.append(title, note);
    list.append(cooking);
  }
  const { freeDays } = campaignCalendar(profile.campaign);
  const spendDay = get("station-spend-day-for-upgrades");
  spendDay.textContent = "Потратить свободный день · +10 свободных часов · доступно дней: " + freeDays;
  spendDay.disabled = freeDays < 1;
  renderStationSalvage();
  renderStationCraftProgress();
}

const stationCraftDuration = 4000;
let stationCraftTimer;

function stationCraftQuote(recipe, plan, targetId) {
  const inventory = sharedCampaignInventory();
  const target = targetId ? tradeInventoryItem(targetId) : null;
  const upgrade = target && inventory[targetId] > 0 && plan.upgrade?.(target);
  if (plan.upgrade && (!upgrade || inventory[targetId] < (upgrade.inputQuantity ?? 1))) return null;
  const practitioner = stationCraftPractitioner(recipe.skill);
  const supplies = { ...plan.supplies, ...upgrade?.supplies };
  if (practitioner && hasAnyPerk(practitioner.hero, "engineer-12")) {
    const supply = { engineering: "engineeringSupplies", gunsmithing: "gunsmithingSupplies" }[recipe.skill];
    if (supply && supplies[supply]) supplies[supply] = Math.ceil(supplies[supply] * .7);
  }
  const missing = Object.entries(supplies).map(([id, quantity]) => [id, Math.max(0, quantity - (inventory[id] ?? 0))])
    .filter(([, quantity]) => quantity > 0);
  const suppliesCost = (plan.foundOnly ? 0 : missing.reduce((total, [id, quantity]) => total + (stationItem(id)?.price ?? 0) * quantity, 0));
  const fee = upgrade?.fee ?? 0;
  const dc = upgrade?.dc ?? recipe.dc;
  return { practitioner, supplies, missing, suppliesCost, fee, dc, output: upgrade?.output ?? plan.output,
    inputQuantity: upgrade?.inputQuantity ?? 1, missingFound: Boolean(plan.foundOnly && missing.length) };
}

function stationCraftUpgrade(item, effect, supplyId, percentage) {
  if ((item.craftEffects?.length ?? 0) >= stationItemUpgradeLimit(item)) return null;
  const next = craftedEquipment.find(candidate => candidate.craftBase === (item.baseId ?? item.id) &&
    candidate.craftEffects.length === (item.craftEffects?.length ?? 0) + 1 &&
    candidate.craftEffects.includes(effect) && !item.craftEffects?.includes(effect) &&
    (item.craftEffects ?? []).every(previous => candidate.craftEffects.includes(previous)));
  if (!next) return null;
  return { output: { [stationItemId(next.id, item.quality, item.lootRarity, item.serial, item.condition)]: 1 },
    supplies: supplyId ? { [supplyId]: Math.ceil((item.originalValue ?? item.baseValue ?? item.price) * percentage / 1000) } : {} };
}

function goldenHandsQuota(campaign, recipe, practitioner) {
  if (!practitioner || !["gunsmithing", "engineering"].includes(recipe.skill) ||
    !heroPerks(practitioner.hero).includes("engineer-13")) return null;
  const period = campaign.goodsStock?.period ?? Math.floor(campaignCalendar(campaign).elapsedDays / 14);
  const key = practitioner.hero.id ?? "main";
  const record = campaign.goldenHands?.[key];
  const used = record?.period === period ? record.used : 0;
  return { key, period, used, left: Math.max(0, (practitioner.hero.attributes?.intelligence ?? 0) - used) };
}

function stationCraftControls(recipe, plan) {
  const controls = document.createElement("div");
  const targets = document.createElement("select");
  if (plan.upgrade) {
    targets.setAttribute("aria-label", "Предмет для улучшения");
    targets.append(new Option("Выберите предмет", ""));
    for (const [id, quantity] of Object.entries(sharedCampaignInventory())) {
      const item = tradeInventoryItem(id);
      const upgrade = item && plan.upgrade(item);
      if (upgrade && quantity >= (upgrade.inputQuantity ?? 1)) targets.append(new Option(item.title + (upgrade.inputQuantity ? " ×" + upgrade.inputQuantity : ""), id));
    }
    controls.append(targets);
  }
  const preview = document.createElement("p");
  const launch = rosterButton("Запустить", () => startStationCraft(recipe, plan, targets.value));
  const golden = rosterButton("Золотые руки", () => startStationCraft(recipe, plan, targets.value, true));
  const repairTool = recipe.skill === "gunsmithing" ? stationToolOptions("repair")[0] : null;
  const repair = repairTool ? rosterButton("С ремонтным набором · +2 · " + repairTool.toolCharges + " зар.",
    () => startStationCraft(recipe, plan, targets.value, false, repairTool.id)) : null;
  controls.append(preview, launch, golden);
  if (repair) controls.append(repair);
  const update = () => {
    const quota = goldenHandsQuota(profile.campaign, recipe, stationCraftPractitioner(recipe.skill));
    golden.hidden = !quota;
    golden.disabled = true;
    if (repair) repair.disabled = true;
    if (quota) golden.textContent = "Золотые руки · осталось " + quota.left;
    const quote = stationCraftQuote(recipe, plan, targets.value);
    if (!quote) {
      preview.textContent = "Сначала выберите предмет из общего инвентаря.";
      launch.disabled = true;
      return;
    }
    const { practitioner, missing, suppliesCost, fee, dc } = quote;
    const money = profile.campaign.hero.resources?.money ?? 0;
    preview.textContent = [
      plan.hours + " ч", "сложность " + dc,
      ...Object.entries(quote.supplies).map(([id, quantity]) => (stationItem(id)?.title ?? id) + " ×" + quantity),
      practitioner ? practitioner.hero.name + " (навык " + practitioner.skill + "), шанс " +
        (5 * Math.max(0, Math.min(20, 21 + practitioner.skill - dc))) + "%" : "Нужен герой с изученным навыком",
      ...(missing.length ? [(quote.missingFound ? "Нужно найти: " : "Докупить: ") + missing.map(([id, qty]) =>
        (stationItem(id)?.title ?? id) + " ×" + qty).join(", ") + (quote.missingFound ? "" : " за " + formatMoney(suppliesCost))] : []),
      ...(fee ? ["Работа: " + formatMoney(fee)] : []),
      ...(stationSalvageHours() < plan.hours ? ["Не хватает часов"] : []),
      ...(suppliesCost + fee > 0 && money < suppliesCost + fee ? ["Не хватает патронов"] : [])
    ].join(" · ");
    launch.textContent = quote.missingFound ? "Нужны компоненты" : missing.length ? "Докупить за " + formatMoney(suppliesCost) + " и запустить" : "Запустить";
    launch.disabled = Boolean(profile.campaign.pendingRecipe) || quote.missingFound || !practitioner || stationSalvageHours() < plan.hours ||
      (suppliesCost + fee > 0 && money < suppliesCost + fee);
    golden.disabled = launch.disabled || !quota?.left;
    if (repair) repair.disabled = launch.disabled;
  };
  targets.addEventListener("change", update);
  update();
  return controls;
}

function startStationCraft(recipe, plan, targetId, useGoldenHands = false, repairId) {
  const { campaign } = profile;
  if (campaign.pendingRecipe || !activeCampaignRecipeIds.has(recipe.id) || !campaign.knownRecipes?.includes(recipe.id)) return;
  const quote = stationCraftQuote(recipe, plan, targetId);
  const hours = stationSalvageHours();
  const money = campaign.hero.resources?.money ?? 0;
  const cost = quote ? quote.suppliesCost + quote.fee : 0;
  if (!quote?.practitioner || quote.missingFound || hours < plan.hours || (cost > 0 && money < cost)) return;
  const quota = useGoldenHands ? goldenHandsQuota(campaign, recipe, quote.practitioner) : null;
  if (useGoldenHands && !quota?.left) return;
  const repair = repairId ? useStationTool(repairId, "repair") : null;
  if (repairId && (recipe.skill !== "gunsmithing" || !repair)) return;
  const inventory = repair?.inventory ?? { ...sharedCampaignInventory() };
  for (const [id, quantity] of Object.entries(quote.supplies)) {
    const left = (inventory[id] ?? 0) - quantity;
    if (left > 0) inventory[id] = left;
    else delete inventory[id];
  }
  if (targetId && (inventory[targetId] -= quote.inputQuantity) === 0) delete inventory[targetId];
  const { hero, index } = quote.practitioner;
  const skill = quote.practitioner.skill + (repair?.tool.toolBonus ?? 0) - expeditionWoundPenalty(hero);
  const check = technoparkCheckResult(hero.name + (quota ? " · Золотые руки" : "") +
    (repair ? " · ремонтный набор, списан 1 заряд" : ""), skill, quote.dc, quota ? 15 : undefined);
  const pendingRecipe = { recipeId: recipe.id, title: plan.title ?? recipe.title, endsAt: Date.now() + stationCraftDuration,
    targetId, targetQuantity: targetId ? quote.inputQuantity : 0, skill, dc: quote.dc,
    check, output: quote.output, index, actorId: hero.id, experienceSkill: recipe.skill };
  if (!save({ ...profile, campaign: { ...campaign, pendingRecipe, recipeResult: null, craftRetry: null, inventory,
    ...(quota ? { goldenHands: { ...campaign.goldenHands, [quota.key]: { period: quota.period, used: quota.used + 1 } } } : {}),
    hero: { ...campaign.hero, resources: { ...campaign.hero.resources, money: money - cost } },
    stationLife: { ...campaign.stationLife, improvementHours: stationFreeHours(campaign) - plan.hours } } })) return;
  refreshGameToolbar();
  renderStationImprovements();
  tickStationCraft();
}

function retryStationCraft() {
  const { campaign } = profile;
  const failed = campaign.craftRetry;
  if (!failed || campaign.pendingRecipe || campaign.stationLife?.freeCraftRetryUsed || needsStationRoutine(campaign)) return;
  const inventory = { ...sharedCampaignInventory() };
  const quantity = failed.targetQuantity ?? 1;
  if (!failed.targetId || (inventory[failed.targetId] ?? 0) < quantity) return;
  if ((inventory[failed.targetId] -= quantity) === 0) delete inventory[failed.targetId];
  const check = technoparkCheckResult("Повтор · " + failed.title, failed.skill, failed.dc);
  const pendingRecipe = { ...failed, check, endsAt: Date.now() };
  if (save({ ...profile, campaign: { ...campaign, inventory, pendingRecipe, craftRetry: null,
    stationLife: { ...campaign.stationLife, freeCraftRetryUsed: true } } })) tickStationCraft();
}

function renderStationCraftProgress() {
  const { pendingRecipe } = profile.campaign;
  const bar = get("station-craft-bar");
  if (bar && pendingRecipe) bar.value = Math.max(0, stationCraftDuration - (pendingRecipe.endsAt - Date.now()));
}

function stationSkillExperienceAward(campaign, actorKey, skill, success) {
  const earned = campaign.stationSkillExperience ?? {};
  if (!success || !skill) return { experience: 0, earned, capped: false };
  const skills = earned[actorKey] ?? {};
  const successes = skills[skill] ?? 0;
  if (successes >= 6) return { experience: 0, earned, capped: true };
  return {
    experience: 5, capped: false,
    earned: { ...earned, [actorKey]: { ...skills, [skill]: successes + 1 } }
  };
}

function stationSkillExperienceText(award) {
  return award.experience ? " +" + award.experience + " опыта." :
    award.capped ? " Лимит опыта по этому навыку за цикл достигнут." : "";
}

function tickStationCraft() {
  clearTimeout(stationCraftTimer);
  const campaign = profile.campaign;
  const pending = campaign?.pendingRecipe;
  if (!pending) return;
  renderStationCraftProgress();
  const remaining = pending.endsAt - Date.now();
  if (remaining > 0) {
    stationCraftTimer = setTimeout(tickStationCraft, Math.min(100, remaining));
    return;
  }
  const output = pending.check.success ? pending.output :
    pending.targetId ? { [pending.targetId]: pending.targetQuantity ?? 1 } : {};
  const inventory = { ...sharedCampaignInventory() };
  for (const [id, quantity] of Object.entries(output)) inventory[id] = (inventory[id] ?? 0) + quantity;
  const roster = stationRoster();
  const actorIndex = pending.index === 0 || !pending.actorId ? pending.index :
    roster.findIndex(hero => hero.id === pending.actorId);
  const actor = roster[actorIndex];
  const experienceSkill = pending.experienceSkill ?? Object.entries(campaignRecipes)
    .find(([, recipes]) => recipes.some(recipe => recipe.id === pending.recipeId))?.[0];
  const award = stationSkillExperienceAward(campaign, actorIndex === 0 ? "main" : actor?.id,
    experienceSkill, Boolean(actor && actor.id === pending.actorId && pending.check.success));
  const { experience } = award;
  if (experience) roster[actorIndex] = { ...actor, experience: (actor.experience ?? 0) + experience };
  const received = Object.entries(output).map(([id, quantity]) => (stationItem(id)?.title ?? id) + " ×" + quantity);
  const recipeResult = pending.title + " · " + pending.check.text +
    (pending.check.success && received.length ? " Получено: " + received.join(", ") + "." : "") +
    (!pending.check.success && received.length ? " Возвращено: " + received.join(", ") + "." : "") +
    stationSkillExperienceText(award);
  if (!save({ ...profile, campaign: {
    ...campaign, pendingRecipe: null, recipeResult, recipeResultId: pending.recipeId, recipeResultTitle: pending.title,
    craftRetry: !pending.check.success && pending.targetId && pending.dc && campaign.hero.rpgOrigin &&
      campaign.hero.nationality === "novosibirsk_academic" && !campaign.stationLife?.freeCraftRetryUsed ? pending : null,
    inventory, hero: roster[0], companions: roster.slice(1), stationSkillExperience: award.earned
  } })) return;
  if (activeScreen === "campaign") openStationScene(currentStationScene);
}

const salvageDifficulty = 14;
const engineeringSalvageItems = new Set([
  "homemadeRifle", "nailGun", "handCrossbow", "engineeringCrossbow", "metalMediumArmor",
  "workshopHeavyArmor", "tabletopHelmet44", "electronicParts"
]);

function stationSalvageOptions() {
  return Object.entries(sharedCampaignInventory()).flatMap(([id, quantity]) => {
    const item = tradeInventoryItem(id);
    if (!item || quantity < 1) return [];
    const baseId = item.craftBase ?? item.baseId ?? id;
    const trophy = drawTechnoparkReward.item(baseId);
    const skills = [];
    if ([shopCatalog.melee, shopCatalog.pistols, shopCatalog.light, shopCatalog.heavy, shopCatalog.throwing]
      .some(group => group.some(entry => entry.id === baseId)) || trophy?.type === "weapon") skills.push("gunsmithing");
    if (shopCatalog.armor.some(entry => entry.id === baseId) || trophy?.type === "body") skills.push("science");
    if (engineeringSalvageItems.has(baseId)) skills.push("engineering");
    return skills.includes(stationRecipeSkill) ? [{ key: id, item, skill: stationRecipeSkill }] : [];
  });
}

function salvageYield(item, success, hero) {
  const amount = (item.originalValue ?? item.baseValue ?? item.price) / (success ? 20 : 40);
  return hero?.rpgOrigin && hero.nationality === "tula_gunsmith" ? Math.round(amount * 1.1) : Math.floor(amount);
}

function renderStationSalvage() {
  const choice = get("station-salvage-choice");
  const previous = choice.value;
  const options = stationSalvageOptions();
  choice.replaceChildren(...options.map(({ key, item }) => new Option(item.title, key)));
  if (options.some(({ key }) => key === previous)) choice.value = previous;
  choice.disabled = !options.length;
  const selected = options.find(({ key }) => key === choice.value);
  const practitioner = selected && stationSalvagePractitioner(selected.skill);
  get("station-salvage-apply").disabled = !practitioner || !stationSalvageHours();
  get("station-salvage-preview").textContent = selected
    ? (practitioner ? practitioner.hero.name + " (" + practitioner.skill + "). " : "") +
      "Сложность " + salvageDifficulty + ". Успех — " + salvageYield(selected.item, true, practitioner?.hero) +
      ", провал — " + salvageYield(selected.item, false, practitioner?.hero) + " ед. · " + craftingSupplies[selected.skill].title
    : "В общем инвентаре нет предметов для разбора этим навыком.";
}

function stationSalvagePractitioner(skill) {
  const trained = stationCraftPractitioner(skill);
  if (trained) return trained;
  const fallback = stationSkillUsers(skill)[0];
  return fallback && { ...fallback, skill: fallback.skill + (profile.campaign.stationLife?.improvementBonus ?? 0) };
}

const stationTravelHours = 2;

function stationFreeHours(campaign) {
  const life = campaign?.stationLife;
  return life ? life.improvementHours ?? stationImprovementHours(life.overtime) : 0;
}

function stationSalvageHours() {
  const { campaign } = profile;
  const reserved = campaign.walkLocation ? stationTravelHours : 0;
  return Math.max(0, stationFreeHours(campaign) - reserved);
}

function dismantleStationItem() {
  const selected = stationSalvageOptions().find(({ key }) => key === get("station-salvage-choice").value);
  const practitioner = selected && stationSalvagePractitioner(selected.skill);
  const hours = stationSalvageHours();
  if (!practitioner || hours < 1) return;
  const { campaign } = profile;
  const inventory = { ...sharedCampaignInventory() };
  if (--inventory[selected.item.id] === 0) delete inventory[selected.item.id];
  const check = technoparkCheckResult(practitioner.hero.name, practitioner.skill - expeditionWoundPenalty(practitioner.hero), salvageDifficulty);
  const quantity = salvageYield(selected.item, check.success, practitioner.hero);
  const supply = craftingSupplies[selected.skill];
  if (quantity) inventory[supply.id] = (inventory[supply.id] ?? 0) + quantity;
  const roster = stationRoster();
  const award = stationSkillExperienceAward(campaign, practitioner.index === 0 ? "main" : practitioner.hero.id,
    selected.skill, check.success);
  const { experience } = award;
  if (experience) roster[practitioner.index] = {
    ...practitioner.hero, experience: (practitioner.hero.experience ?? 0) + experience
  };
  if (!save({ ...profile, campaign: { ...campaign, inventory, hero: roster[0], companions: roster.slice(1), stationSkillExperience: award.earned,
    stationLife: { ...campaign.stationLife, improvementHours: stationFreeHours(campaign) - 1 } } })) return;
  renderStationImprovements();
  get("station-salvage-result").textContent = check.text + " Получено " + quantity + " ед. · " + supply.title +
    "." + stationSkillExperienceText(award);
}

get("station-salvage-choice").addEventListener("change", renderStationSalvage);
get("station-salvage-apply").addEventListener("click", dismantleStationItem);
get("station-spend-day-for-upgrades").onclick = () => {
  const { campaign } = profile;
  const { freeDays } = campaignCalendar(campaign);
  if (needsStationRoutine(campaign) || freeDays < 1) return;
  const next = { ...campaign, calendar: advanceCampaignCalendar(campaign, 1, freeDays - 1),
    stationLife: { ...campaign.stationLife, improvementHours: stationFreeHours(campaign) + 10 } };
  if (save({ ...profile, campaign: { ...next, ...campaignRecipeState(next) } })) {
    refreshGameToolbar();
    renderStationImprovements();
  }
};

function formatHeroPercent(value) {
  return value.toLocaleString("ru-RU") + "%";
}

const sharedPassivePerkIds = {
  armor1: ["engineer-23", "heavy-tank-9"],
  armor5: ["engineer-25", "heavy-tank-11"],
  armor7: ["engineer-26", "heavy-tank-12"],
  movement7: ["assault-13", "heavy-tank-19"],
  reaction1: ["saboteur-19", "assault-18"],
  dodge1: ["hunter-47", "bandit-dodge-1"],
  dodge3: ["hunter-48", "bandit-48"],
  dodge5: ["hunter-49", "bandit-49"],
  dodge9: ["hunter-51", "bandit-51"],
  pistol7: ["engineer-19", "saboteur-29"]
};

function hasSharedPassive(hero, perk) {
  return heroPerks(hero).some(id => sharedPassivePerkIds[perk].includes(id));
}

function sharedEvasionBonus(hero) {
  return 5 * ["reaction1", "dodge1", "dodge3", "dodge9"].filter(perk => hasSharedPassive(hero, perk)).length +
    10 * Number(hasSharedPassive(hero, "dodge5")) + banditGangsterBonus(hero) +
    10 * Number(hasAnyPerk(hero, "bandit-11-armor")) + 10 * Number(banditDesperation(hero));
}

function banditDesperation(hero, hp = heroCurrentHealth(hero)) {
  return hasAnyPerk(hero, "bandit-9") && hp > 0 && hp * 2 <= (hero.health ?? 120);
}

function banditGuardDamage(unit, damage, hit) {
  if (!hit || unit.banditGuard !== "ready") return { damage, protectedHit: false };
  unit.banditGuard = "used";
  return { damage: Math.floor(damage / 2), protectedHit: true };
}

function banditGangsterBonus(hero) {
  return hasAnyPerk(hero, "bandit-3") ? 5 * effectiveHeroAttribute(hero, "perception") : 0;
}

function wearsHeavyArmor(armor) {
  return armor?.armorClass === "heavy" || armor?.armorClass === "superheavy";
}

function heroSheetCombatStats(hero, includePassiveEvasion = true) {
  const rest = hero === profile.campaign.hero ? profile.campaign.stationLife?.missionEffects : null;
  const nationality = hero.rpgOrigin ? {} : nationalityChoices.find(option => option.id === hero.nationality)?.combatStats ?? {};
  const gear = ["armor", "helmet", "protective"].map(slot => stationItem(hero.equipment?.[slot])?.combatStats ?? {});
  const sum = key => gear.reduce((total, item) => total + (item[key] ?? 0), 0);
  const cap = Math.min(...gear.map(item => item.evasionBonusCap ?? Infinity));
  const armor = stationItem(hero.equipment?.armor);
  const layeredArmor = Boolean(armor && hasSharedPassive(hero, "armor5"));
  const armorStats = armor?.combatStats ?? {};
  const armorPenalty = Math.max(0, armorStats.accuracyPenalty ?? 0);
  const banditArmor = hasAnyPerk(hero, "bandit-11-armor") ? 10 : 0;
  const softArmor = (hasAnyPerk(hero, "assault-35", "heavy-tank-26") ? 20 : 0) + banditArmor;
  const practical = hasAnyPerk(hero, "engineer-11");
  const penaltyReduction = 5 * (Number(hasSharedPassive(hero, "armor1")) +
    Number(wearsHeavyArmor(armor) && hasSharedPassive(hero, "armor7")));
  const evasionBonus = 7.5 * (hero.attributes?.agility ?? 0) +
    (includePassiveEvasion ? sharedEvasionBonus(hero) : 0);
  const otherEvasion = (hero.ageGroup === "young" ? 5 : 0) + (nationality.evasion ?? 0) + sum("evasionBonus");
  return {
    nationality,
    passiveEvasionBeforeCap: evasionBonus,
    physical: Math.max(0, sum("armor") + softArmor + (practical ? 5 : 0) + (layeredArmor ? 20 : 0) + (nationality.armor ?? 0) + (hero.legend === "ussr" ? 10 : 0)),
    headArmor: sum("headArmor") + softArmor,
    thermal: Math.max(0, sum("thermalArmor") + banditArmor + (practical ? 20 : 0) + (layeredArmor ? 10 : 0) + (hasSharedPassive(hero, "armor1") ? 10 : 0) + (nationality.thermalArmor ?? 0) + (hero.legend === "ussr" ? 10 : 0)),
    radiation: Math.max(0, (hero.radiationProtection ?? 0) + sum("radiationProtection") +
      (gear[2].radiationProtection > 0 ? stationItem(hero.equipment?.protective).quality : 0),
      (nationality.radiationProtection ?? 0) + (rest?.radiationProtection ?? 0)),
    evasion: Math.max(0, Math.min(100, 35 + Math.min(cap, evasionBonus) + otherEvasion - (includePassiveEvasion && layeredArmor ? 5 : 0) + (rest?.evasionPoints ?? 0))),
    areaSaveBonus: sum("areaSaveBonus"),
    meleeAccuracyBonus: sum("meleeAccuracyBonus"),
    ricochet: sum("ricochet") + (hasAnyPerk(hero, "assault-44-ricochet") ? 10 : 0),
    accuracy: sum("accuracyBonus") - sum("accuracyPenalty") + Math.min(armorPenalty, penaltyReduction) - (layeredArmor ? 5 : 0) - (hero.resourceSick || hero.resourceWeakness ? 10 : 0)
  };
}

function rpgWeaponSkill(item) {
  const weaponClass = item.combatStats?.weaponClass;
  if (weaponClass === "bow" || weaponClass === "crossbow") return "throwing";
  if (item.combatStats?.combat === "melee" || !item.loading) return "melee";
  return shopCatalog.heavy.some(weapon => weapon.id === (item.baseId ?? item.id)) ? "heavyWeapons" : "lightWeapons";
}

function heroSkillAccuracyLabel(hero, combat, id, value) {
  const { nationality } = combat;
  const base = combat.accuracy + (nationality.accuracy ?? 0) +
    (["lightWeapons", "heavyWeapons"].includes(id) ? nationality.rangedAccuracy ?? 0 : 0) +
    (id === "melee" ? nationality.meleeAccuracy ?? 0 : 0) +
    (["melee", "throwing"].includes(id) ? banditGangsterBonus(hero) : 0);
  const matching = ["weapon", "secondaryWeapon"].flatMap((slot, index) => {
    const item = stationItem(hero.equipment?.[slot]);
    const stats = item?.combatStats;
    if (!stats?.combat) return [];
    const skill = rpgWeaponSkill(item);
    if (skill !== id) return [];
    const bonus = base + (stats.accuracyBonus ?? 0) - (stats.accuracyPenalty ?? 0) +
      (stats.weaponClass === "pistol" ? nationality.pistolAccuracy ?? 0 : 0) +
      (hero.equipmentModifiers?.[slot]?.accuracy ?? 0);
    return [{ label: index === 0 ? "осн." : "доп.", bonus }];
  });
  const sign = bonus => (bonus > 0 ? "+" : "−") + Math.abs(bonus).toLocaleString("ru-RU") + " п.п.";
  const mods = matching.length > 1 ? matching.filter(entry => entry.bonus).map(entry => entry.label + " " + sign(entry.bonus)) :
    [matching[0]?.bonus ?? base].filter(Boolean).map(sign);
  return [formatHeroPercent(value * 5), ...mods].join(" · ");
}

function renderStationHero(hero) {
  get("station-hero-experience").textContent = heroExperienceLabel(hero);
  const portrait = get("station-hero-portrait");
  portrait.parentElement.hidden = !(hero.portrait || hero.portraitAsset);
  if (hero.portraitAsset) paintRosterPortrait(portrait, hero);
  if (!hero.portraitAsset && hero.portrait) paintRosterPortrait(portrait, hero);
  const profession = Array.from(get("profession-options").querySelectorAll("input"))
    .find(option => option.value === hero.profession)?.closest("label").querySelector("strong").textContent;
  const nationality = nationalityChoices.find(option => option.id === hero.nationality)?.label;
  get("station-hero-profile").textContent = [
    hero.age ? hero.age + " лет" : null, hero.id === "station-anya" ? "Краснодар: спортсменка" : hero.originLabel ?? nationality, profession ?? (hero.profession === "medic" ? "Медик" : null)
  ].filter(Boolean).join(" · ");
  const combat = heroSheetCombatStats(hero);
  const stats = attributes.map(([key, title]) => {
    const base = hero.attributes?.[key] == null ? null : effectiveHeroAttribute(hero, key);
    const spent = hero.spentAttributes?.[key] ?? 0;
    return [title, base ?? "—", base != null && spent > 0 ? Math.max(0, base - spent) : null];
  });
  stats.push(["РАД", hero.radiation ?? 0]);
  renderList("station-hero-stats", stats);
  renderList("station-hero-extra-stats", [["Защита от РАД", combat.radiation],
    ["НР", heroCurrentHealth(hero) + " / " + radiationHealthLimit(hero) +
      ((hero.radiation ?? 0) > 0 ? " · Облучение: −" + ((hero.health ?? 120) - radiationHealthLimit(hero)) + " макс. НР" : "")],
    ["Уклонение", formatHeroPercent(combat.evasion)],
    ["Физ. / терм. защита", combat.physical + " / " + combat.thermal],
    ["Каска", combat.headArmor], ["Рикошет", formatHeroPercent(combat.ricochet)], ["Движение", heroHexMovement(hero) + " кл."]]);
  get("station-hero-nationality-effects").textContent = hero.id === "station-anya" ?
    "Краснодар: +30 макс. НР, −1 Интеллект, −5 п.п. точности на дистанции 1+. Одна дополнительная атака основным оружием в первом ходе раз за вылазку." : "";
  get("station-hero-personal").textContent = hero.personalSupplies?.bandage
    ? "Личный запас · старые бинты ×" + hero.personalSupplies.bandage : "";
  const perks = [...(startingPerks[hero.profession] ?? []), ...(advancedPerkRows[hero.profession] ?? []).map(
    ([row, , , title]) => ({ id: hero.profession + "-" + row, title })
  ), ...additionalProfessionPerks(hero.profession)];
  if (hero.borrowedPerk) {
    const profession = Object.keys(startingPerks).find(id => hero.borrowedPerk.startsWith(id + "-"));
    const borrowed = startingPerks[profession]?.find(perk => perk.id === hero.borrowedPerk)?.title ??
      advancedPerkRows[profession]?.find(([row]) => profession + "-" + row === hero.borrowedPerk)?.[3];
    if (borrowed) perks.push({ id: hero.borrowedPerk, title: borrowed + " (чужой)" });
  }
  const perkTitles = heroPerks(hero).map(id => ({
    "assault-44-accuracy": "Штурмовик · точность очередей",
    "assault-44-ricochet": "Штурмовик · рикошет",
    "bandit-11-health": "Блатной бычара · живучесть",
    "bandit-11-armor": "Блатной бычара · защита"
  }[id] ?? perks.find(perk => perk.id === id)?.title)).filter(Boolean);
  get("station-hero-perks").textContent = perkTitles.length ? "Перки: " + perkTitles.join(", ") : "";
  const known = new Map((hero.skills ?? []).map(skill => [skill.id, skill]));
  const skills = Object.values(skillGroups).flat().filter(([id]) => known.has(id));
  renderList("station-hero-skills", skills.map(([id, title, attribute]) => {
    const score = campaignSkillValue(hero, attribute, known.get(id));
    if (attribute) return [title, score];
    return [title + " · навык " + score, heroSkillAccuracyLabel(hero, combat, id, score)];
  }));
  renderEquippedSlots(hero);
  renderQuickEquipment(hero);
}

function ownedRigs(hero) {
  const stock = sharedCampaignInventory();
  return shopCatalog.gear.filter(item => item.quickSlots && (stock[item.id] > 0 || hero.quickEquipment?.rig === item.id));
}

function saveQuickEquipment(equipment) {
  updateRosterHero(selectedRosterIndex, hero => {
    const previous = hero.quickEquipment;
    const grenadeRefills = Object.fromEntries(Object.entries(previous?.grenadeRefills ?? {}).filter(([index]) =>
      Number(index) < equipment.slots.length && !equipment.slots[index] && !previous?.slots?.[index]));
    return { ...hero, quickEquipment: { ...equipment, grenadeRefills } };
  });
}

function isQuickThrowingKnife(id) {
  return id === "tabletopThrow38" || id === "tabletopThrow51";
}

function isQuickGrenade(id) {
  return id === "smokeGrenade" || shopCatalog.grenades.some(item => item.id === id);
}

function renderQuickEquipment(hero) {
  const equipment = hero.quickEquipment;
  const rig = ownedRigs(hero).find(item => item.id === equipment?.rig);
  const count = rig?.quickSlots ?? baseQuickSlots;
  get("hero-quick-count").textContent = "Быстрых ячеек: " + count;
  const slots = Array.from({ length: count }, (_, index) => equipment?.slots?.[index] ?? "");
  const knives = shopCatalog.melee.filter(item => ["knife", "kaBar"].includes(item.id));
  const allowed = new Set([...shopCatalog.grenades, ...shopCatalog.medicine.filter(item => !item.stationUseOnly), ...shopCatalog.pistols, ...knives].map(item => item.id));
  allowed.add("smokeGrenade");
  const stock = sharedCampaignInventory();
  get("hero-quick-slots").replaceChildren(...slots.map((current, index) => {
    const available = [...new Set([...Object.keys(stock), current])].map(stationItem).filter(item => item &&
      (allowed.has(item.baseId) || medicalKitCharges(item.id) || isQuickThrowingKnife(item.id)) &&
      (!isQuickThrowingKnife(item.id) || item.id === current || !slots.includes(item.id)));
    const quantity = isQuickThrowingKnife(current) ? " · в запасе " + (stock[current] ?? 0) : "";
    return heroEquipmentCell("Быстрая ячейка " + (index + 1) + quantity, current, available, id => {
      const updated = [...slots];
      updated[index] = id;
      saveQuickEquipment({ rig: rig?.id ?? null, slots: updated });
    });
  }));
}

function heroEquipmentCell(title, current, available, equip) {
  const item = stationItem(current);
  const cell = rosterButton("", () => {
    const dialog = get("hero-equipment-picker");
    get("hero-equipment-picker-title").textContent = title;
    const choose = id => { dialog.close(); equip(id); };
    const options = get("hero-equipment-options");
    options.replaceChildren(...(item ? [rosterButton("Снять «" + item.title + "»", () => choose(null))] : []),
      ...available.filter(entry => entry.id !== current).map(entry => rosterButton(entry.title, () => choose(entry.id))));
    if (!available.length && !item) options.textContent = "Нет подходящих предметов в инвентаре.";
    dialog.showModal();
  });
  cell.className = "hero-equipment-cell";
  cell.setAttribute("aria-label", title + " · " + (item?.title ?? "пусто"));
  applyStationItemColor(cell, item);
  const label = document.createElement("span");
  label.textContent = title;
  const content = document.createElement("strong");
  content.textContent = item?.title ?? "+";
  cell.append(label);
  if (item) cell.append(shopIcon(item));
  cell.append(content);
  return cell;
}

let selectedRosterIndex = null;
let rosterMode = null;
let stationInventoryFilter = "";
let tradeInventoryFilter = "";
const inventoryFilters = [["", "Все"], ["gear", "Вещи"], ["supplies", "Расходка"], ["loot", "Лут"], ["habar", "Хабар"]];

function stationRoster() {
  const { hero, companions } = profile.campaign;
  return [hero, ...(companions ?? [])];
}

function assignedItems(hero) {
  return [...Object.values(hero.equipment ?? {}), hero.quickEquipment?.rig,
    ...(hero.quickEquipment?.slots ?? []).filter(id => !isQuickThrowingKnife(id)),
    ...Object.values(hero.loadedWeapons ?? {}).flatMap(load => Array(load.rounds).fill(load.ammo))].filter(Boolean);
}

function partyHasTool(id) {
  if (!profile.campaign) return false;
  const isTool = itemId => stationItem(itemId)?.baseId === id;
  return Object.entries(sharedCampaignInventory()).some(([itemId, quantity]) => quantity > 0 && isTool(itemId)) ||
    stationRoster().some(hero => !hero.dead && assignedItems(hero).some(isTool));
}

function sharedCampaignInventory() {
  const { inventory } = profile.campaign;
  if (inventory) return inventory;
  // Older saves kept equipped items in each hero's inventory.
  const stock = {};
  for (const hero of stationRoster()) {
    const old = { ...hero.inventory };
    for (const id of assignedItems(hero)) old[id] = Math.max(0, (old[id] ?? 0) - 1);
    for (const [id, quantity] of Object.entries(old)) {
      if (quantity > 0) stock[id] = (stock[id] ?? 0) + quantity;
    }
  }
  return stock;
}

function renderSharedInventory(containerId = "station-hero-inventory") {
  const entries = Object.entries(sharedCampaignInventory());
  get(containerId).replaceChildren(...Array.from(
    { length: Math.max(shopPageSize, entries.length) }, (_, index) => {
      const cell = document.createElement("li");
      const entry = entries[index];
      if (!entry) {
        cell.setAttribute("aria-hidden", "true");
        return cell;
      }
      const [id, count] = entry;
      const item = stationItem(id);
      const trophy = Object.values(profile.campaign.technopark?.lootRewards ?? {}).flatMap(reward => reward.items).find(row => row.item === id);
      cell.title = (item?.title ?? trophy?.title ?? id) + " ×" + count;
      cell.setAttribute("aria-label", cell.title);
      applyStationItemColor(cell, item);
      cell.append(shopIcon(item ?? { icon: "M5 8h14v12H5zM8 8V5h8v3" }));
      const quantity = document.createElement("span");
      quantity.textContent = "×" + count;
      cell.append(quantity);
      return cell;
    }
  ));
}

function updateRosterHero(index, update) {
  const { campaign } = profile;
  const roster = stationRoster();
  if (!roster[index] || roster[index].dead) return;
  const previous = roster[index];
  const next = syncPerkHealth(update(previous));
  const inventory = { ...sharedCampaignInventory() };
  for (const id of assignedItems(previous)) inventory[id] = (inventory[id] ?? 0) + 1;
  for (const id of assignedItems(next)) {
    if (!inventory[id]) return;
    if (--inventory[id] === 0) delete inventory[id];
  }
  roster[index] = next;
  if (!hasAnyPerk(previous, "engineer-10") && hasAnyPerk(next, "engineer-10")) {
    roster[0] = { ...roster[0], resources: { ...roster[0].resources,
      money: (roster[0].resources?.money ?? 0) + engineeringSideIncome(next) } };
  }
  if (!hasAnyPerk(previous, "bandit-trader-5") && hasAnyPerk(next, "bandit-trader-5")) {
    roster[0] = { ...roster[0], resources: { ...roster[0].resources,
      money: (roster[0].resources?.money ?? 0) + traderStallIncome(next) } };
  }
  if (save({ ...profile, campaign: { ...campaign, inventory, hero: roster[0], companions: roster.slice(1),
    ...recordSpiritEvent(campaign, "levels", Math.max(0, (next.level ?? 1) - (previous.level ?? 1))) } })) {
    updateBonusButton("campaign-bonus-skills", profile.campaign.hero.pendingBonusSkills ?? 0);
    refreshGameToolbar();
    renderStationRoster();
    return true;
  }
  return false;
}

function rosterButton(title, callback, disabled = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = title;
  button.disabled = disabled;
  button.onclick = callback;
  return button;
}

function paintRosterPortrait(element, hero) {
  element.classList.toggle("single-portrait", Boolean(hero.portraitAsset));
  if (hero.portraitAsset) {
    element.style.backgroundImage = 'url("' + hero.portraitAsset + '")';
    element.style.backgroundPosition = "center";
  } else {
    paintPortrait(element, ...hero.portrait.split("-").map(Number));
  }
}

function placeStationCompanion(campaign, hero, index, companions = campaign.companions ?? []) {
  const reserveCompanions = (campaign.reserveCompanions ?? []).filter(member => member.id !== hero.id);
  if (companions.some(member => member.id === hero.id)) return null;
  if (companions.length < 2) return { companions: [...companions, hero], reserveCompanions };
  if (index == null || String(index).trim() === "") return null;
  const replacementIndex = Number(index);
  if (!Number.isInteger(replacementIndex) || replacementIndex < 0 || replacementIndex >= companions.length) return null;
  const replaced = companions[replacementIndex];
  if (!replaced || replaced.dead) return null;
  const active = companions.map((member, slot) => slot === replacementIndex ? hero : member);
  const activeIds = new Set(active.map(member => member.id));
  return { companions: active, reserveCompanions: [
    ...reserveCompanions.filter(member => member.id !== replaced.id && !activeIds.has(member.id)), replaced
  ] };
}

function stationCompanionDestination(container, campaign) {
  const companions = campaign.companions ?? [];
  if (companions.length < 2) return null;
  const label = document.createElement("label");
  label.textContent = "Кого заменить ";
  const select = document.createElement("select");
  select.append(new Option("Выбрать компаньона", ""));
  companions.forEach((hero, index) => {
    if (!hero.dead) select.append(new Option(hero.name, String(index)));
  });
  label.append(select);
  container.append(label);
  return select;
}

get("station-open-mercenaries").onclick = () => {
  const panel = get("station-mercenaries");
  panel.hidden = !panel.hidden;
  get("station-open-mercenaries").setAttribute("aria-expanded", String(!panel.hidden));
  if (!panel.hidden) renderStationMercenaries();
};

function renderStationMercenaries() {
  const panel = get("station-mercenaries");
  const { campaign } = profile;
  const state = dialogueState();
  panel.replaceChildren();
  const add = (title, render) => {
    const row = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = title;
    row.append(summary);
    render(row);
    panel.append(row);
  };
  if (!campaignAchievements(campaign).has("technopark-tunnel")) {
    panel.textContent = "Новые наёмники станут доступны после осмотра тоннеля до Технопарка.";
    return;
  }
  for (const hero of campaign.companions ?? []) add(hero.name + " · в отряде", () => {});
  for (const hero of campaign.reserveCompanions ?? []) add(hero.name + " · в резерве", row => {
    const replacement = stationCompanionDestination(row, campaign);
    const button = rosterButton("Взять в отряд", () => {
      if (profile.campaign !== campaign || hero.dead) return;
      const formation = placeStationCompanion(campaign, hero, replacement?.value || null);
      if (formation && save({ ...profile, campaign: { ...campaign, ...formation } })) renderStationRoster();
    }, Boolean(replacement) || Boolean(hero.dead));
    if (replacement && !hero.dead) replacement.onchange = () => { button.disabled = !replacement.value; };
    row.append(button);
  });
  if (!state.anyaJoined && hasMercenaryMeeting(campaign, "station-anya")) add("Аня · помощница медика", row => {
    const replacement = stationCompanionDestination(row, campaign);
    const button = rosterButton("Открыть условия найма Ани", () => {
      renderStationRecruitment(replacement ? Number(replacement.value) + 1 : (campaign.companions ?? []).length + 1);
    }, Boolean(replacement));
    if (replacement) replacement.onchange = () => { button.disabled = !replacement.value; };
    row.append(button);
  });
  for (const [key, recruit] of Object.entries(stationRecruits)) {
    if (!hasMercenaryMeeting(campaign, recruit.hero.id) || state.recruits?.[key]?.joined || [...(campaign.companions ?? []), ...(campaign.reserveCompanions ?? [])]
      .some(hero => hero.id === recruit.hero.id)) continue;
    add(recruit.hero.name + (key === "igor" ? " · Автозаводская" : " · Технопарк"), row => {
      const location = document.createElement("p");
      location.textContent = key === "igor" ? "Условия найма Игоря" : "Условия найма Майкла";
      row.append(location);
      renderStationRecruitOffer(key, row);
    });
  }
  if (campaign.guest || hasMercenaryMeeting(campaign, "station-molchun")) add(campaign.guest ? campaign.guest.name + " · наёмный гость" : "Молчун · на одну вылазку", row => {
    if (!campaign.guest) row.append(rosterButton("Открыть условия найма Молчуна", () => renderStationRecruitment(3)));
  });
  if (!panel.children.length) panel.textContent = "Пока ты не познакомился ни с одним доступным наёмником.";
}

function formationRow(formation, id) {
  return [1, 2, 3].includes(formation?.[id]) ? formation[id] : id === "main" ? 1 : id === "guest" ? 3 : 2;
}

function placeBattleFormation(units, formation, width, height) {
  const friendly = unit => unit.hero || unit.controlled || unit.ally;
  const taken = new Set(units.filter(unit => !friendly(unit) && unit.hp > 0).map(unit => key(unit.q, unit.r)));
  const placed = [];
  let frontCount = 0;
  const roster = units.filter(unit => friendly(unit) && unit.hp > 0).map(unit => {
    const id = unit.hero ? "main" : unit.guest ? "guest" : unit.memberId;
    let row = formationRow(formation, id);
    if (row === 1 && ++frontCount > 2) row = 2;
    return { unit, column: 3 - row };
  });
  for (const { unit, column } of roster) {
    const candidates = [];
    for (let r = 0; r < height; r++) {
      for (let col = 0; col < width; col++) {
        const q = col - Math.floor(r / 2);
        if (taken.has(key(q, r))) continue;
        const gap = Math.min(...placed.map(ally => distance(ally, { q, r })));
        candidates.push({ q, r, score: Number(gap < 2) * 1000 + Math.abs(col - column) * 100 +
          Math.abs(r - (height - 1) / 2) - Math.min(3, gap) });
      }
    }
    candidates.sort((a, b) => a.score - b.score);
    const cell = candidates[0];
    if (!cell) continue;
    Object.assign(unit, { q: cell.q, r: cell.r });
    placed.push(unit);
    taken.add(key(cell.q, cell.r));
  }
}

function renderStationFormation(campaign) {
  const members = [[campaign.hero, "main"], ...(campaign.companions ?? []).map(hero => [hero, hero.id]),
    [campaign.guest, "guest"]].filter(([hero]) => hero && !hero.dead);
  const status = get("station-formation-status");
  get("station-formation-options").replaceChildren(...members.map(([hero, id]) => {
    const label = document.createElement("label");
    label.textContent = hero.name + " ";
    const select = document.createElement("select");
    for (const row of [1, 2, 3]) select.append(new Option(row + "-й ряд", String(row)));
    select.value = String(formationRow(campaign.battleFormation, id));
    select.onchange = () => {
      const current = profile.campaign;
      const next = { ...current.battleFormation, [id]: Number(select.value) };
      if (members.filter(([, key]) => formationRow(next, key) === 1).length > 2) {
        select.value = String(formationRow(current.battleFormation, id));
        status.textContent = "В первом ряду помещаются два персонажа.";
        return;
      }
      if (save({ ...profile, campaign: { ...current, battleFormation: next } })) status.textContent = "Расстановка сохранена.";
      else select.value = String(formationRow(current.battleFormation, id));
    };
    label.append(select);
    return label;
  }));
}

function renderStationRoster() {
  renderStationFormation(profile.campaign);
  const roster = stationRoster();
  const guest = profile.campaign.guest;
  const slots = [roster[0], roster[1], roster[2], guest];
  if (!slots[selectedRosterIndex]) {
    selectedRosterIndex = 0;
    rosterMode = "detail";
  }
  const open = (index, mode = "detail") => {
    selectedRosterIndex = index;
    rosterMode = mode;
    get("station-level-result").hidden = true;
    renderStationRoster();
  };
  get("station-roster").replaceChildren(...slots.map((hero, index) => {
    const role = index === 0 ? "Главный герой" : index === 3 ? "Наёмный гость" : "Компаньон";
    const card = rosterButton("", () => hero ? open(index) : renderStationRecruitment(index));
    card.className = "station-roster-card";
    card.setAttribute("aria-label", hero ? role + " · " + hero.name : "Выбрать: " + role);
    card.setAttribute("aria-pressed", String(Boolean(hero) && index === selectedRosterIndex));
    const portrait = document.createElement("span");
    portrait.className = "roster-slot-portrait";
    if (hero?.portrait || hero?.portraitAsset) {
      const art = document.createElement("span");
      art.className = "portrait-art";
      paintRosterPortrait(art, hero);
      portrait.append(art);
    } else portrait.textContent = hero ? "◉" : "+";
    const name = document.createElement("strong");
    name.textContent = hero?.name ?? role;
    card.append(portrait, name);
    if (hero) {
      const health = document.createElement("progress");
      health.max = hero.health ?? 120;
      health.value = heroCurrentHealth(hero);
      const usable = expeditionHealthLimit(hero);
      health.classList.add("radiation-health");
      health.style.setProperty("--usable-health", Math.min(100, 100 * usable / health.max) + "%");
      const healthLabel = "Здоровье: " + health.value + " из " + usable + " · РАД " + (hero.radiation ?? 0);
      health.setAttribute("aria-label", healthLabel);
      health.title = healthLabel;
      card.append(health);
      if (hero.radiation > 0) {
        const status = document.createElement("small");
        status.className = "radiation-status";
        status.textContent = "РАД " + hero.radiation;
        card.append(status);
      }
      if (index !== 3 && !hero.dead && rosterCanLevel(hero)) {
        const plus = document.createElement("span");
        plus.className = "roster-level-plus";
        plus.textContent = "+";
        plus.title = "Доступно повышение уровня";
        portrait.append(plus);
      }
    }
    return card;
  }));
  get("station-recruitment").hidden = true;
  const selected = slots[selectedRosterIndex];
  const temporary = selectedRosterIndex === 3;
  const actions = get("station-roster-actions");
  actions.replaceChildren();
  if (selected.dead) {
    actions.append(rosterButton("Восстановить · скоро", null, true), rosterButton("Похоронить", () => buryStationCompanion(selected), !selectedRosterIndex || temporary));
  } else if (!temporary) {
    const level = rosterButton("Поднять уровень", () => open(selectedRosterIndex, "level"), !rosterCanLevel(selected));
    if (rosterCanLevel(selected)) level.className = "level-ready";
    actions.append(rosterButton("Инвентарь и статистика", () => open(selectedRosterIndex)),
      rosterButton("Потратить плюшки · " + (selected.resources?.treats ?? 0), () => open(selectedRosterIndex, "development")), level);
  }
  const details = !temporary && !selected.dead && rosterMode === "detail";
  const development = !temporary && !selected.dead && rosterMode === "development";
  const leveling = !temporary && !selected.dead && rosterMode === "level";
  get("station-hero-detail").hidden = !details;
  get("station-hero-development").hidden = !development;
  get("station-level-up").hidden = !leveling;
  if (temporary) actions.textContent = selected.name + " · наёмный гость · " +
    heroCurrentHealth(selected) + " / " + radiationHealthLimit(selected) + " НР";
  if (details) renderStationHero(selected);
  if (development) renderRosterDevelopment(selected);
  if (leveling) renderLevelUp(selected);
  renderStationHeroInventory();
  if (!get("station-mercenaries").hidden) renderStationMercenaries();
}

function buryStationCompanion(hero) {
  const { campaign } = profile;
  const companions = campaign.companions ?? [];
  if (!hero.dead || !companions.includes(hero) || !window.confirm("Похоронить: " + hero.name + "?")) return;
  const inventory = { ...sharedCampaignInventory() };
  for (const id of assignedItems(hero)) inventory[id] = (inventory[id] ?? 0) + 1;
  if (save({ ...profile, campaign: { ...campaign, inventory, companions: companions.filter(member => member !== hero),
    buriedCompanionIds: [...new Set([...(campaign.buriedCompanionIds ?? []), hero.id].filter(Boolean))],
    ...recordSpiritEvent(campaign, "burials") } })) {
    selectedRosterIndex = 0;
    renderStationRoster();
  }
}

function rosterCanLevel(hero) {
  const threshold = experienceThresholds[(hero.level ?? 1) - 1];
  return threshold != null && (hero.experience ?? 0) >= threshold;
}

function renderStationRecruitment(index) {
  const panel = get("station-recruitment");
  const { campaign } = profile;
  const state = dialogueState();
  const note = document.createElement("p");
  panel.hidden = false;
  panel.replaceChildren(note);
  if (index === 3) {
    note.textContent = "Молчун · 150 A за одну вылазку. Присоединится к повторному походу в тоннель.";
    panel.append(rosterButton("Нанять Молчуна · 150 A", () => {
      const current = profile.campaign;
      const money = current.hero.resources?.money ?? 0;
      if (current.guest || money < 1500) return;
      const guest = { id: "station-molchun", name: "Молчун", portraitAsset: "molchun.jpg", health: 120 };
      const hero = { ...current.hero, resources: { ...current.hero.resources, money: money - 1500 } };
      if (save({ ...profile, campaign: { ...current, hero, guest } })) {
        selectedRosterIndex = 3;
        refreshGameToolbar();
        renderStationRoster();
      }
    }, (campaign.hero.resources?.money ?? 0) < 1500));
    return;
  }
  const available = !state.anyaJoined && !campaign.companions?.some(hero => hero.id === "station-anya") &&
    (campaignAchievements(campaign).has("technopark-tunnel") || campaign.technopark?.stage === "complete");
  if (!available) {
    note.textContent = "Сейчас нет доступных компаньонов.";
    return;
  }
  note.textContent = state.anyaResult || "Аня · помощница медика";
  const recruit = () => {
    stationNpc = "anya";
    if (state.anyaTalk === false) recruitStationAnya(state, campaign.hero, 150, campaign.companions ?? [], index - 1);
    else stationDialogueCheck("anyaTalk", "speech", 15, null,
      "Хорошо, я пойду с тобой. Только дай собрать сумку.",
      "Я должна аптекарю 150 A. Пока долг висит, уйти не могу.", stationSkillUsers("speech")[0]?.index, index - 1);
    if (!dialogueState().anyaJoined) renderStationRecruitment(index);
  };
  panel.append(rosterButton(state.anyaTalk === false ? "Погасить долг Ани · 150 A" : "Пригласить Аню · Разговор 15",
    recruit, state.anyaTalk === false && (campaign.hero.resources?.money ?? 0) < 1500));
}

function inventoryItemCategory(item, id) {
  const baseId = item?.baseId ?? id;
  const type = drawTechnoparkReward.item(baseId)?.type;
  if (type === "habar") return "habar";
  if (item?.bulk || item?.ammoBase || item?.medicineCharges || id === "foodSupplements" ||
      ["ammo", "medicine", "grenades", "stimulants", "food"].some(group => shopCatalog[group]?.some(entry => entry.id === baseId)) ||
      ["medicine", "food", "stimulant", "grenade"].includes(type)) return "supplies";
  if (item?.hex || item?.throwingAttack || ["weapon", "body", "accessory"].includes(type) ||
      ["armor", "helmets", "gear"].some(group => shopCatalog[group].some(entry => entry.id === baseId))) return "gear";
  return "loot";
}

function renderInventoryFilters(container, active, select) {
  container.replaceChildren(...inventoryFilters.map(([id, title]) => {
    const button = rosterButton(title, () => select(id));
    button.setAttribute("aria-pressed", String(active === id));
    return button;
  }));
}

function renderStationHeroInventory() {
  const stock = Object.entries(sharedCampaignInventory()).filter(([, count]) => count > 0);
  renderInventoryFilters(get("station-inventory-filters"), stationInventoryFilter,
    id => { stationInventoryFilter = id; renderStationHeroInventory(); });
  let weight = 0;
  let unknown = 0;
  const cells = [];
  for (const [id, quantity] of stock) {
    const item = stationItem(id);
    const baseId = item?.baseId ?? id;
    const category = inventoryItemCategory(item, id);
    const kilos = item?.weight ?? drawTechnoparkReward.item(baseId)?.weight ??
      Number.parseFloat(item?.description?.match(/Вес — ([\d.,]+) кг/)?.[1]?.replace(",", "."));
    if (Number.isFinite(kilos)) weight += kilos * quantity;
    else unknown += quantity;
    if (stationInventoryFilter && stationInventoryFilter !== category) continue;
    const cell = document.createElement("li");
    const title = document.createElement("span");
    title.textContent = item?.title ?? id;
    cell.title = title.textContent;
    applyStationItemColor(cell, item);
    cell.append(shopIcon(item ?? { icon: "M5 8h14v12H5z" }), title);
    const count = document.createElement("strong");
    count.textContent = "×" + quantity;
    cell.append(count);
    if (id === "caravanCrate") cell.append(rosterButton("Открыть", openCaravanCrate));
    if (id === "mushroomInfusion" || id === "mushroomTea") {
      const hero = stationRoster()[selectedRosterIndex];
      const label = id === "mushroomTea" ? "Дать чай" : "Дать настой";
      if (hero) cell.append(rosterButton(label + " · " + hero.name, () => drinkMushroomInfusion(hero, id), Boolean(hero.dead)));
    }
    if (id === "foodSupplements") {
      const hero = stationRoster()[selectedRosterIndex];
      if (hero) cell.append(rosterButton("Дать добавку · " + hero.name, () => useFoodSupplements(hero),
        Boolean(hero.foodSupplementBonus || hero.dead)));
    }
    cells.push(cell);
  }
  const team = [...stationRoster(), profile.campaign.guest].filter(hero => hero && !hero.dead);
  const capacity = team.reduce((sum, hero) => sum + (1 + effectiveHeroAttribute(hero, "strength")) * 10 + (hasAnyPerk(hero, "assault-33", "heavy-tank-24") ? 10 : 0), 0);
  const summary = get("station-inventory-summary");
  summary.textContent = "Общий вес: " + (unknown ? "≥" : "") + weight.toLocaleString("ru-RU") + " / " + capacity + " кг";
  summary.title = unknown ? "Вес не указан для " + unknown + " шт." : "";
  summary.classList.toggle("overweight", weight > capacity);
  get("station-hero-inventory").replaceChildren(...cells);
}

function addExpeditionReward(inventory, reward) {
  const labels = reward.items.map(row => {
    const id = stationItemId(row.item, row.quality, row.rarity);
    inventory[id] = (inventory[id] ?? 0) + row.qty;
    return (stationItem(id)?.title ?? row.title) + " ×" + row.qty;
  });
  if (reward.money) labels.push(formatMoney(reward.money));
  return labels.join(", ");
}

function openCaravanCrate() {
  const { campaign } = profile;
  const inventory = { ...sharedCampaignInventory() };
  if (!inventory.caravanCrate) return;
  if (--inventory.caravanCrate === 0) delete inventory.caravanCrate;
  const reward = drawTechnoparkReward({ int: rollBetween }, 2);
  const contents = addExpeditionReward(inventory, reward);
  const hero = { ...campaign.hero, resources: { ...campaign.hero.resources,
    money: (campaign.hero.resources?.money ?? 0) + reward.money } };
  if (!save({ ...profile, campaign: { ...campaign, inventory, hero } })) return;
  const result = get("station-crate-result");
  result.hidden = false;
  result.textContent = "В ящике: " + contents + ".";
  renderStationHeroInventory();
  refreshGameToolbar();
}

function heroCurrentHealth(hero) {
  return hero.dead ? 0 : Math.min(expeditionHealthLimit(hero), hero.currentHealth ?? hero.health ?? 120);
}

function expeditionAidHealth(party) {
  return Math.max(0, ...party.filter(hero => !hero.dead && hasAnyPerk(hero, "hunter-34", "heavy-tank-32"))
    .map(hero => 10 * (1 + effectiveHeroAttribute(hero, "perception"))));
}

function expeditionHealthLimit(hero, campaign = profile.campaign) {
  const tunnel = campaign?.technopark;
  const surface = campaign?.resourceQuest;
  const activeTunnel = tunnel && !["complete", "defeat"].includes(tunnel.stage);
  const mission = activeTunnel ? tunnel : surface && !["complete", "keeper", "ready"].includes(surface.stage) ? surface : null;
  const heroKey = hero === campaign?.hero ? "main" : hero.id;
  const included = mission?.participants?.includes(heroKey) || (heroKey === "main" && mission?.participants?.includes(hero.id));
  const base = (hero.health ?? 120) + (included ? mission.aidHealth ?? 0 : 0) +
    (activeTunnel && heroKey === "main" ? campaign.stationLife?.missionEffects.health ?? 0 : 0);
  return radiationHealthLimit(hero, base);
}

function addExpeditionHealth(hero, amount) {
  return hero.dead ? hero : { ...hero, currentHealth: heroCurrentHealth(hero) + amount };
}

function removeExpeditionHealth(hero) {
  return clampRadiationHealth(hero);
}

function rosterMeter(title, value, max, kind) {
  const meter = document.createElement("div");
  meter.className = "roster-meter " + kind;
  const label = document.createElement("span");
  label.textContent = title + " " + value + (max == null ? "" : " / " + max);
  meter.append(label);
  if (max > 0) {
    const bar = document.createElement("progress");
    bar.max = max;
    bar.value = value;
    bar.setAttribute("aria-label", title);
    meter.append(bar);
  }
  return meter;
}

function heroPerks(hero) {
  return [...new Set([hero?.perk, ...(hero?.perks ?? []), hero?.borrowedPerk].filter(Boolean))];
}

const rpgPerkDescriptions = new Map([
  [["saboteur-2"], "Вплотную к противнику каждый пункт изученного навыка ближнего боя даёт +5 п.п. уклонения в пределах ограничения брони."],
  [["saboteur-4"], "Каждый пункт навыка ближнего боя добавляет 10 урона при ударе оружием ближнего боя или без оружия."],
  [["saboteur-5"], "Удары оружием ближнего боя или без оружия получают +5 п.п. к шансу крита. Критический удар наносит двойной урон."],
  [["saboteur-7"], "Критический удар, добивший противника, даёт дополнительное основное действие в пределах лимита хода."],
  [["hunter-7"], "Враги получают −10 п.п. к точности своих атак по герою. Герой получает +2 к спасброску от гранат."],
  [["hunter-8"], "Каждое попадание из ружья, дробовика или винтовки наносит дополнительно 10–80 урона."],
  [["hunter-17", "saboteur-11"], "Начинаешь бой скрытым. Враг без видимой цели тратит ход на попытку обнаружения."],
  [["hunter-18", "saboteur-12"], "Первое попадание обычной атакой из скрытности наносит дополнительно 20–160 урона."],
  [["hunter-19", "saboteur-13"], "За 1 Ловкость можно скрыться, если рядом нет противника. В скрытности +1 клетка движения."],
  [["hunter-21", "saboteur-15"], "+2 к проверкам Скрытности. Атаки из скрытности пока не подключены."],
  [["hunter-22", "saboteur-16"], "Ещё +2 к проверкам Скрытности. Бонус к урону и скорости в боевой скрытности пока не подключён."],
  [["hunter-26", "engineer-32"], "Снижает штраф дальности и освещения на 5 п.п. за зону, до минимума 5 п.п. за зону."],
  [["hunter-28", "engineer-34"], "Каждый провал проверки Внимательности в вылазке даёт +1 к следующим проверкам Внимательности, максимум +5."],
  [["hunter-29", "engineer-35"], "Ещё +2 к Внимательности. Автоматическое обнаружение скрытых противников пока не подключено."],
  [["engineer-17", "saboteur-27"], "По одному выстрелу из каждого заряженного пистолета за основное действие или движение. Штраф −20 п.п. складывается со штрафами прицеливания."],
  [["engineer-20", "saboteur-30"], "+5 п.п. точности в первых двух зонах. Можно перезарядить оба пистолета за движение; если есть револьвер, перезарядка занимает полный ход."],
  [["engineer-21", "saboteur-31"], "За полный ход и 1 Силу сделать до шести выстрелов из двух пистолетов с расходом патронов. Можно выбрать две цели или направить всю серию в одну."],
  [["engineer-9"], "Один дополнительный стартовый навык. Общие ветки открываются на уровень раньше. Ветка инженера-механика уже использует пороги 1, 2, 4, 6, 8 и 10."],
  [["engineer-10"], "Халтурка приносит 80 А + 30 А за уровень инженера. Первая выплата сразу при получении перка, затем раз за цикл работы и отдыха."],
  [["hunter-4"], "После сдачи вылазки каждое экипированное ружьё, дробовик или винтовка накапливает +10 урона, до +50 на предмет."],
  [["hunter-10", "saboteur-34"], "За 1 Ловкость +15 п.п. точности до конца хода. Прицеливание за движение даёт +20 п.п."],
  [["hunter-11", "saboteur-35"], "Повторный выстрел с той же клетки по той же цели даёт +5 п.п. до +25. Очередь считается одним выстрелом."],
  [["hunter-12", "saboteur-36"], "+1 гекс к размеру зоны дальности для стрелкового оружия, кроме огнемёта."],
  [["hunter-13", "saboteur-37"], "За 1 Ловкость +20 п.п. точности до конца хода. Прицеливание за движение даёт +25 п.п."],
  [["hunter-14", "saboteur-38"], "+5 п.п. к шансу критического попадания оружием."],
  [["hunter-15", "saboteur-39"], "Ещё +1 гекс к размеру зоны дальности для стрелкового оружия, кроме огнемёта."],
  [["hunter-24", "engineer-30"], "+2 к Внимательности."],
  [["hunter-25", "engineer-31"], "За перемещение проверь Внимательность против 12 + уровень цели. При успехе +5 п.п. точности и +10 урона по ней. Уязвимость позволяет нанести двойной урон при прицельном попадании."],
  [["hunter-33", "heavy-tank-31"], "Лечение себя или соседнего союзника в бою занимает основное действие. Пациент пропускает следующий ход."],
  [["hunter-34", "heavy-tank-32"], "Отряд получает (1 + Восприятие медика) × 10 текущих и максимальных НР на всю вылазку. Применяется наибольший бонус."],
  [["assault-34", "heavy-tank-25"], "Штраф тяжёлого ранения включается при потере более 75% НР: −4 к проверкам и −20 п.п. к точности. Порог самой проверки боли от удара прежний."],
  [["hunter-27", "engineer-33"], "При провале Внимательности в вылазке автоматически перебрасывает проверку со штрафом −2."],
  [["assault-20", "saboteur-21"], "+3 к спасброскам Ловкости против площадного урона в бою."],
  [["assault-21", "saboteur-22"], "Получаемый площадной урон вдвое меньше. Защита вычитается после этого уменьшения."],
  [["engineer-16", "saboteur-26"], "Одиночный выстрел из пистолета за перемещение со штрафом −10 п.п. к этому выстрелу."],
  [["hunter-3"], "+40 максимальных НР и +2 к Внимательности, Выживанию и Скрытности."],
  [["medic-10", "hunter-32", "heavy-tank-30"], "+40 НР при лечении перевязочными средствами."],
  [["engineer-24", "heavy-tank-10"], "+20 НР при взятии и при каждом дальнейшем повышении уровня."],
  [["assault-33", "heavy-tank-24"], "+100 к текущим и максимальным НР и +10 кг к грузоподъёмности."],
  [["assault-35", "heavy-tank-26"], "+20 физической защиты, включая попадания в голову."],
  [["engineer-11"], "+40 НР, +20 термической и +5 физической защиты."],
  [["engineer-12"], "+3 к проверкам рецептов Инженерии и Оружейного дела. Основных расходников требуется на 30% меньше."],
  [["engineer-23", "heavy-tank-9"], "Уменьшает штраф точности от брони на 5 п.п. и даёт +10 термозащиты."],
  [["engineer-25", "heavy-tank-11"], "В надетой броне: +20 физической и +10 термической защиты, −5 п.п. точности и уклонения."],
  [["engineer-26", "heavy-tank-12"], "В тяжёлой броне: +1 клетка движения и снижение штрафа точности на 5 п.п."],
  [["engineer-27", "heavy-tank-13"], "При состоянии «Больно» можно потратить 1 Силу вместо 1 Воли. Спасбросок по-прежнему использует Восприятие."],
  [["assault-10", "heavy-tank-16"], "+1 клетка перемещения в любой броне."],
  [["assault-11", "heavy-tank-17"], "Раз за ход можно потратить 1 Силу или Волю на дополнительное перемещение."],
  [["assault-12", "heavy-tank-18"], "Раз за ход можно потратить 1 Силу или Волю на дополнительное основное действие."],
  [["assault-13", "heavy-tank-19"], "Ещё +1 клетка к обычному движению."],
  [["assault-14", "heavy-tank-20"], "Можно потратить 1 Силу или Волю на дополнительный полный ход, если в этот ход ещё не брали дополнительные действия этой ветки."],
  [["assault-15", "heavy-tank-21"], "Один раз за бой можно получить дополнительный полный ход без траты параметров."],
  [["assault-32", "heavy-tank-23"], "Раз за бой за 1 Силу восстановить (4 + Сила) × 10 НР без расхода основного действия или перемещения. Снимает необходимость тратить Волю из-за боли в этот ход."],
  [["assault-36", "heavy-tank-27"], "До двух раз за бой за 1 Силу восстановить (8 + 2 × Сила) × 10 НР без расхода основного действия или перемещения. Снимает необходимость тратить Волю из-за боли в этот ход."],
  [["assault-18", "saboteur-19"], "+5 п.п. уклонения и +2 к инициативе."],
  [["hunter-47"], "+5 п.п. уклонения. За движение можно принять защитную стойку: ещё +15 п.п. до следующего хода поверх ограничения брони."],
  [["hunter-48"], "Ещё +5 п.п. уклонения. Защитную стойку можно принять за 1 Ловкость без расхода движения."],
  [["hunter-49"], "Ещё +10 п.п. уклонения с учётом ограничения брони."],
  [["hunter-50"], "После первого попадания за бой противник перебрасывает ту же атаку без дополнительного расхода действия или боеприпаса."],
  [["hunter-51"], "Ещё +5 п.п. уклонения. Защитная стойка даёт +20 п.п. поверх ограничения брони."],
  [["hunter-52"], "Первые два попадания за бой заставляют противника перебросить атаку. Переброс не расходует второе уклонение."],
  [["engineer-38", "assault-25"], "Уменьшает штраф точности очереди из ПП на 10 п.п."],
  [["engineer-39", "assault-26"], "Очередь из ПП за основное действие с дополнительным штрафом −5 п.п."],
  [["engineer-40", "assault-27"], "Очередь из ПП выпускает одну дополнительную пулю и расходует ещё один патрон."],
  [["engineer-41", "assault-28"], "+20 урона за каждое попадание из ПП."],
  [["engineer-42", "assault-29"], "Очередь из ПП можно дать за перемещение. К остальным штрафам этой очереди добавляются −10 и −20 п.п."],
  [["engineer-18", "saboteur-28"], "В первых двух зонах дальности доступен одиночный выстрел с фиксированным броском 50 против уклонения цели. Применяются обычные модификаторы."],
  [["engineer-19", "saboteur-29"], "+5 п.п. точности и +10 урона при стрельбе из пистолетов."],
  [["assault-40"], "Отдельный режим очереди из лёгкого оружия за основное действие с дополнительным штрафом −10 п.п."],
  [["assault-41", "assault-43"], "Любая очередь выпускает ещё одну пулю с расходом одного патрона. Бонусы этих двух рангов складываются."],
  [["assault-42"], "Раз за ход потратить 1 Ловкость и переместиться до 4 гексов без расхода действий. +10 п.п. уклонения до конца следующего хода."],
  [["assault-45"], "Каждое попадание даёт +5 п.п. точности оставшимся пулям этой очереди. Промах сохраняет накопление. После очереди бонус сбрасывается."],
  [["assault-44-accuracy"], "+10 п.п. точности при стрельбе очередью."],
  [["assault-44-ricochet"], "Добавляет 10 п.п. к показателю рикошета на листе героя. Рикошет в расчёте боя пока не применяется."],
  [["bandit-1"], "За перемещение провоцирует противника на 10 его ходов. Сложность спасброска — 9 + Восприятие Бандита. Провоцированный враг получает +10 п.п. к точности и −20 п.п. к уклонению."],
  [["bandit-3"], "Каждый пункт Восприятия даёт +5 п.п. уклонения и точности атак ближнего боя и метательным оружием."],
  [["bandit-5"], "Один раз за бой можно отметить цель. По ней ближнее и метательное оружие наносит дополнительно 10 урона за пункт Силы, а стрельба из огнестрельного оружия — +20 урона."],
  [["bandit-7"], "За 1 Силу первое попадание до следующего хода наносит половину урона и не вызывает проверку боли. Даже попадание без урона расходует защиту. Если попаданий не было, Сила возвращается в начале следующего хода."],
  [["bandit-9"], "При половине НР или ниже даёт +10 п.п. уклонения, +40 урона в ближнем бою и +20 при стрельбе или броске."],
  [["bandit-11-health"], "+100 к текущим и максимальным НР и +20 урона в ближнем бою и при атаке метательным оружием."],
  [["bandit-11-armor"], "+10 п.п. уклонения и +10 физической, термической защиты и защиты головы."],
  [["bandit-movement-1"], "+1 клетка перемещения в любой броне."],
  [["bandit-dodge-1"], "+5 п.п. уклонения. За перемещение можно принять защитную стойку и получить ещё +15 п.п. до своего следующего хода."],
  [["engineer-13"], "Выбранный инженер может заменить бросок рецепта Инженерии или Оружейного дела на 15. Квота равна Интеллекту и обновляется каждые 14 дней."],
  [["medic-2"], "Другие участники активного отряда без зависимости получают +1 Силы на станции и в вылазке. Бонусы нескольких медиков не складываются."]
].flatMap(([ids, description]) => ids.map(id => [id, description])));

function rpgPerkDescription(perk) {
  if (/^bandit-trader-[135]$/.test(perk.id)) return perk.description;
  if (perk.id === "hunter-5") return "Открывает выбор одного чужого перка 1-го или 3-го ранга в развитии героя.";
  if (perk.id === "engineer-14") return "Открывает выбор одного чужого перка до 7-го ранга включительно в развитии героя.";
  if (["assault-19", "saboteur-20"].includes(perk.id)) return "За основное действие подготовь до двух ответных выстрелов по врагам, входящим в первую зону дальности.";
  const sharedId = /^bandit-4[89]$|^bandit-5[012]$/.test(perk.id) ? perk.id.replace("bandit-", "hunter-") : perk.id;
  return rpgPerkDescriptions.get(sharedId) ??
    (perk.id.startsWith("heavy-gunner-") ? perk.description : "Эффект этого перка пока не подключён в RPG.");
}

// Shared branches use the same IDs as their existing combat and health rules.
const medicSharedPerks = [
  { id: "assault-10", level: 1, title: "Перемещение", description: "+1 клетка перемещения в любой броне." },
  { id: "assault-11", level: 3, requires: "assault-10", title: "Перемещение · 3", description: "Раз за ход можно потратить 1 Силу или Волю на дополнительное перемещение." },
  { id: "assault-12", level: 5, requires: "assault-11", title: "Перемещение · 5", description: "Раз за ход можно потратить 1 Силу или Волю на дополнительное основное действие." },
  { id: "assault-13", level: 7, requires: "assault-12", title: "Перемещение · 7", description: "Ещё +1 клетка к обычному движению." },
  { id: "assault-14", level: 9, requires: "assault-13", title: "Перемещение · 9", description: "Раз за раунд можно потратить 1 Силу или Волю на дополнительный полный ход." },
  { id: "assault-15", level: 11, requires: "assault-14", title: "Перемещение · 11", description: "Один раз за бой можно получить дополнительный полный ход без расхода параметров." },
  { id: "assault-32", level: 1, title: "Выносливость", description: "Раз за бой за 1 Силу восстановить (4 + Сила) × 10 НР без расхода действия и преодолеть боль в этот ход." },
  { id: "assault-33", level: 3, requires: "assault-32", title: "Выносливость · 3", description: "+100 НР и +10 кг к грузоподъёмности." },
  { id: "hunter-49", level: 5, title: "Уклонение · 5", description: "+10 п.п. уклонения." },
  { id: "hunter-50", level: 7, requires: "hunter-49", title: "Уклонение · 7", description: "После первого попадания за бой противник перебрасывает атаку." },
  { id: "hunter-51", level: 9, requires: "hunter-50", title: "Уклонение · 9", description: "Ещё +5 п.п. уклонения и защитная стойка за перемещение с бонусом +20 п.п." },
  { id: "hunter-52", level: 11, requires: "hunter-51", title: "Уклонение · 11", description: "Первые два попадания за бой заставляют противника перебросить атаку." }
];

const banditSharedPerks = [
  ...medicSharedPerks.filter(perk => /^assault-(1[1-5]|33)$/.test(perk.id)).map(perk =>
    perk.id === "assault-11" ? { ...perk, requires: "bandit-movement-1" } : perk),
  ...[...advancedPerkRows.assault.filter(([row]) => row >= 34 && row <= 37).map(row => ["assault", row]),
    ...advancedPerkRows.saboteur.filter(([row]) => row >= 27 && row <= 31).map(row => ["saboteur", row])]
    .map(([profession, [row, level, prior, , description]]) => ({
      id: profession + "-" + row, requires: profession + "-" + prior, level, description,
      title: (profession === "assault" ? "Выносливость" : "Пистолеты") + " · " + level
    })),
  ...[
    [3, "После вылазки продать до двух вещей за половину базовой цены без торга."],
    [5, "Раз за цикл получить доход ларька: 2d10 × 10 A + 20 A × уровень героя."],
    [7, "До двух покупок б/у и до трёх продаж за половину базовой цены за цикл."],
    [9, "Выбрать перк другой профессии до 7-й ступени."],
    [11, "+25% к денежной награде за вылазку."]
  ].map(([level, description]) => ({
    id: "bandit-trader-" + level, requires: "bandit-trader-" + (level - 2),
    level, title: "Торгаш · " + level,
    description: description + (level > 5 ? " Торговый эффект пока не подключён." : "")
  }))
];

function additionalProfessionPerks(profession) {
  if (profession === "medic") return medicSharedPerks;
  if (profession === "bandit") return banditSharedPerks;
  return [];
}

function availableHeroPerks(hero, level) {
  const known = new Set(heroPerks(hero));
  const owned = new Set([hero.perk, ...(hero.perks ?? [])].filter(id => id !== hero.borrowedPerk));
  const starting = startingPerks[hero.profession] ?? [];
  const early = known.has("engineer-9");
  const rows = advancedPerkRows[hero.profession] ?? [];
  const advanced = rows.map(
    ([row, requiredLevel, prior, title, description]) => ({
      id: hero.profession + "-" + row,
      level: early && !(hero.profession === "engineer" && row >= 10 && row <= 14) ?
        Math.max(1, requiredLevel - 1) : requiredLevel,
      requires: hero.profession + "-" + prior, title, description
    })
  );
  const heavyWeapons = hero.profession === "heavy-tank" ? [
    { id: "heavy-gunner-3", level: 3, requires: "heavy-gunner-1", title: "Свинцовый дождь", description: "Штраф очереди и линии огня уменьшен на 10 п.п." },
    { id: "heavy-gunner-5", level: 5, requires: "heavy-gunner-3", title: "Выстрел в упор", description: "+15 п.п. точности очереди или огнемёта по цели в пределах 1 клетки." },
    { id: "heavy-gunner-7", level: 7, requires: "heavy-gunner-5", title: "Пулемёт не подведёт", description: "Ещё один выстрел с расходом патрона и отдельные 10–60 урона огнемёта каждой цели." },
    { id: "heavy-gunner-9", level: 9, requires: "heavy-gunner-7", title: "Тяжёлое оружие · 9", description: "Очередь и огнемёт за основное действие со штрафом −15 п.п." }
  ] : [];
  const shared = additionalProfessionPerks(hero.profession);
  return [...starting, ...advanced, ...heavyWeapons, ...shared].filter(perk => !known.has(perk.id) &&
    (perk.level ?? 1) <= level && (!perk.requires || owned.has(perk.requires) ||
      (perk.requires === "bandit-47" && owned.has("bandit-dodge-1")) ||
      (perk.requires === "assault-44" && (known.has("assault-44-accuracy") || known.has("assault-44-ricochet")))))
    .flatMap(perk => perk.id === "bandit-11" ?
      known.has("bandit-11-health") || known.has("bandit-11-armor") ? [] : [
        { ...perk, id: "bandit-11-health", title: perk.title + " · живучесть", description: "+100 НР и +20 урона в ближнем бою." },
        { ...perk, id: "bandit-11-armor", title: perk.title + " · защита", description: "+10 п.п. уклонения и +10 физической, термической защиты и защиты головы." }
      ] : perk.id !== "assault-44" ? [perk] :
      known.has("assault-44-accuracy") || known.has("assault-44-ricochet") ? [] : [
        { ...perk, id: "assault-44-accuracy", title: "Штурмовик · 9 · точность", description: "+10 п.п. точности очередей." },
        { ...perk, id: "assault-44-ricochet", title: "Штурмовик · 9 · рикошет", description: "+10 п.п. рикошета от прямых выстрелов." }
      ]);
}

function foreignPerkChoices(hero) {
  if (hero.borrowedPerk || !hasAnyPerk(hero, "hunter-5", "engineer-14")) return [];
  const known = heroPerks(hero);
  const knownEffects = new Set(known.map(id => rpgPerkDescriptions.get(id)).filter(Boolean));
  const ranks = hero.profession === "hunter" ? [1, 3] : [1, 3, 5, 7];
  return Object.keys(startingPerks).filter(profession => profession !== hero.profession)
    .flatMap(profession => [...startingPerks[profession].map(perk => ({ ...perk, level: 1 })),
      ...(advancedPerkRows[profession] ?? []).map(([row, level, , title]) => ({ id: profession + "-" + row, level, title }))])
    .filter(perk => ranks.includes(perk.level) && rpgPerkDescriptions.has(perk.id) &&
      !rpgPerkDescription(perk).includes("пока не подключён") &&
      !rpgPerkDescription(perk).includes("пока не применяется") && !known.includes(perk.id))
    .filter(perk => {
      const effect = rpgPerkDescriptions.get(perk.id);
      if (knownEffects.has(effect)) return false;
      knownEffects.add(effect);
      return true;
    });
}

function renderLevelUp(hero) {
  const level = (hero.level ?? 1) + 1;
  const perks = availableHeroPerks(hero, level);
  const title = document.createElement("h3");
  title.textContent = "Повышение до " + level + "-го уровня";
  const choices = document.createElement("fieldset");
  choices.className = "level-perk-cards";
  const legend = document.createElement("legend");
  legend.textContent = perks.length ? "Выбери новый перк" : "Доступных перков пока нет";
  choices.append(legend);
  let selected = "";
  const bonusChoices = document.createElement("fieldset");
  const bonusTitle = document.createElement("legend");
  bonusTitle.textContent = "Бонусный параметр · +1";
  bonusChoices.append(bonusTitle);
  let bonusAttribute = "";
  const confirm = rosterButton("Поднять уровень", () => levelUpRosterHero(selectedRosterIndex, selected, bonusAttribute),
    Boolean(perks.length) || level === 4);
  const refreshConfirm = () => { confirm.disabled = (perks.length > 0 && !selected) || (level === 4 && !bonusAttribute); };
  if (level === 4) {
    for (const [key, label] of attributes) {
      const card = makeRadio("level-attribute", key, label + " · " + (hero.attributes?.[key] ?? 0) + " → " +
        ((hero.attributes?.[key] ?? 0) + 1));
      card.firstElementChild.onchange = () => {
        bonusAttribute = key;
        refreshConfirm();
      };
      bonusChoices.append(card);
    }
  }
  for (const perk of perks) {
    const card = makeRadio("level-perk", perk.id, "");
    card.classList.add("level-perk-card");
    const content = document.createElement("span");
    const name = document.createElement("strong");
    name.textContent = perk.title;
    const rank = document.createElement("small");
    rank.textContent = (perk.level ?? 1) + "-й уровень перка";
    const effect = document.createElement("span");
    effect.className = "choice-detail";
    effect.textContent = rpgPerkDescription(perk);
    content.append(name, rank, effect);
    card.append(content);
    card.firstElementChild.onchange = () => {
      selected = perk.id;
      refreshConfirm();
    };
    choices.append(card);
  }
  get("station-level-up").replaceChildren(title, choices, ...(level === 4 ? [bonusChoices] : []), confirm);
}

function attributeTreatCost(value) {
  return value >= 5 ? 12 : 6;
}

function improveRosterAttribute(hero, key) {
  const healthGain = key === "strength" ? 10 : 0;
  const intelligenceGain = Number(key === "intelligence");
  return {
    ...hero,
    attributes: { ...hero.attributes, [key]: (hero.attributes?.[key] ?? 0) + 1 },
    health: (hero.health ?? 120) + healthGain,
    currentHealth: heroCurrentHealth(hero) + healthGain,
    pendingBonusSkills: (hero.pendingBonusSkills ?? 0) + intelligenceGain,
    intelligenceSkillLevels: intelligenceGain ? [...(hero.intelligenceSkillLevels ?? []), hero.level ?? 1] : hero.intelligenceSkillLevels,
    resources: { ...hero.resources, treats: (hero.resources?.treats ?? 0) + intelligenceGain }
  };
}

function claimRosterBonusSkill(hero, id) {
  if (!(hero.pendingBonusSkills > 0) || (hero.skills ?? []).some(skill => skill.id === id)) return hero;
  const [learnedAtLevel, ...remaining] = hero.intelligenceSkillLevels ?? [];
  const skill = { id, bonus: 0, ...(learnedAtLevel != null ? { learnedAtLevel } : {}) };
  return { ...hero, pendingBonusSkills: hero.pendingBonusSkills - 1,
    intelligenceSkillLevels: remaining,
    skills: [...(hero.skills ?? []), skill] };
}

function levelUpRosterHero(index, perkId, bonusAttribute) {
  const hero = stationRoster()[index];
  const level = hero.level ?? 1;
  const threshold = experienceThresholds[level - 1];
  if (hero.dead || threshold == null || (hero.experience ?? 0) < threshold) return;
  const perks = availableHeroPerks(hero, level + 1);
  const selected = perks.find(perk => perk.id === perkId);
  if (perks.length && !selected) return;
  const bonus = level + 1 === 4 ? attributes.find(([key]) => key === bonusAttribute) : null;
  if (level + 1 === 4 && !bonus) return;

  const gain = 10 * (rollBetween(1, 4) + (hero.attributes?.strength ?? 0)) +
    (hasAnyPerk(hero, "engineer-24", "heavy-tank-10") ? 20 : 0);
  const treats = 4 + (hero.attributes?.intelligence ?? 0);
  rosterMode = "detail";
  if (updateRosterHero(index, current => {
    const updated = {
      ...current, level: level + 1, experience: current.experience - threshold,
      health: (current.health ?? 120) + gain, currentHealth: heroCurrentHealth(current) + gain,
      perks: selected ? [...heroPerks(current), selected.id] : heroPerks(current),
      pendingLevelPerks: (current.pendingLevelPerks ?? 0) + Number(!selected),
      resources: { ...current.resources, treats: (current.resources?.treats ?? 0) + treats }
    };
    return bonus ? improveRosterAttribute(updated, bonus[0]) : updated;
  })) {
    const result = get("station-level-result");
    result.textContent = hero.name + " · уровень " + (level + 1) + " · здоровье +" +
      (gain + (bonus?.[0] === "strength" ? 10 : 0)) + " НР · +" + (treats + Number(bonus?.[0] === "intelligence")) +
      " плюшек" + (bonus ? " · " + bonus[1] + " +1" : "") +
      (bonus?.[0] === "intelligence" ? " · доступен новый навык" : "") +
      (selected ? " · перк: " + selected.title : " · выбор перка отложен");
    result.hidden = false;
  } else {
    rosterMode = "level";
  }
}

function renderRosterDevelopment(hero) {
  const panel = get("station-hero-development");
  const heroKey = hero.id ?? "main";
  const openGroups = new Set(panel.dataset.heroKey === heroKey
    ? [...panel.querySelectorAll("details[open]")].map(group => group.dataset.group) : []);
  panel.dataset.heroKey = heroKey;
  const balance = hero.resources?.treats ?? 0;
  const costLabel = cost => cost + " " + ({ one: "плюшка", few: "плюшки", many: "плюшек" }[
    new Intl.PluralRules("ru").select(cost)] ?? "плюшек");
  const heading = document.createElement("h3");
  heading.textContent = "Плюшки · " + hero.name + " · " + balance;
  const group = (key, label, cost, controls, emptyText) => {
    const details = document.createElement("details");
    details.className = "hero-development-group";
    details.dataset.group = key;
    details.open = openGroups.has(key);
    const summary = document.createElement("summary");
    summary.textContent = label;
    if (cost != null) {
      const price = document.createElement("span");
      price.className = "hero-development-price";
      price.textContent = costLabel(cost);
      summary.append(price);
    }
    const content = document.createElement("div");
    content.className = "hero-development-options";
    if (controls.length) content.append(...controls);
    else {
      const empty = document.createElement("p");
      empty.textContent = emptyText;
      content.append(empty);
    }
    details.append(summary, content);
    return details;
  };
  const buy = (title, cost, update) => makePurchase(title, costLabel(cost), balance < cost, () => {
    updateRosterHero(selectedRosterIndex, current => {
      if ((current.resources?.treats ?? 0) < cost) return current;
      const updated = update(current);
      return { ...updated, resources: { ...updated.resources, treats: updated.resources.treats - cost } };
    });
  });
  const statButtons = attributes.map(([key, title]) =>
    buy(title + " +1", attributeTreatCost(hero.attributes?.[key] ?? 0), current => improveRosterAttribute(current, key)));
  const skills = hero.skills ?? [];
  const allSkills = Object.values(skillGroups).flat();
  const learned = new Map(skills.map(skill => [skill.id, skill.bonus ?? 0]));
  const skillOptions = (rank, cost) => allSkills.filter(([id]) => (learned.get(id) ?? -1) === rank)
    .map(([id, title]) => buy(title, cost, current => ({
      ...current, skills: [...(current.skills ?? []).filter(skill => skill.id !== id),
        { ...(current.skills ?? []).find(skill => skill.id === id), id, bonus: rank + 1 }]
    })));
  const bonusSelect = document.createElement("select");
  bonusSelect.setAttribute("aria-label", "Бонусный навык");
  bonusSelect.replaceChildren(new Option("Выбери бонусный навык", ""),
    ...allSkills.filter(([id]) => !skills.some(skill => skill.id === id)).map(([id, title]) => new Option(title, id)));
  const claim = rosterButton("Изучить бесплатно · " + (hero.pendingBonusSkills ?? 0), () => {
    const id = bonusSelect.value;
    if (!id) return;
    updateRosterHero(selectedRosterIndex, current => claimRosterBonusSkill(current, id));
  }, true);
  bonusSelect.onchange = () => { claim.disabled = !bonusSelect.value; };
  const bonusControls = hero.pendingBonusSkills > 0 ? [bonusSelect, claim] : [];
  const perkPrice = 4 + (hero.purchasedPerks ?? 0);
  const purchasable = availableHeroPerks(hero, hero.level ?? 1);
  const perkOptions = purchasable.map(perk => {
    const row = document.createElement("div");
    row.className = "hero-perk-purchase";
    const rank = perk.level ?? 1;
    const title = perk.title.endsWith(" · " + rank) ? perk.title.slice(0, -(" · " + rank).length) : perk.title;
    const label = title + " · " + rank + "-й уровень";
    const purchase = rosterButton(label, () => acquireRosterPerk(perk.id, true), balance < perkPrice);
    const description = document.createElement("small");
    description.textContent = rpgPerkDescription(perk);
    row.append(purchase, description);
    if (hero.pendingLevelPerks > 0) row.append(rosterButton("Выбрать бесплатно", () => acquireRosterPerk(perk.id, false)));
    return row;
  });
  const foreign = foreignPerkChoices(hero);
  const foreignSelect = document.createElement("select");
  foreignSelect.setAttribute("aria-label", "Перк чужой профессии");
  foreignSelect.replaceChildren(new Option("Выбери чужой перк", ""), ...foreign.map(perk =>
    new Option(perk.title + " · " + perk.level + " ур. · " + rpgPerkDescription(perk), perk.id)));
  const claimForeign = rosterButton("Взять чужой перк", () => {
    updateRosterHero(selectedRosterIndex, current => foreignPerkChoices(current).some(perk => perk.id === foreignSelect.value)
      ? { ...current, borrowedPerk: foreignSelect.value } : current);
  }, true);
  foreignSelect.onchange = () => { claimForeign.disabled = !foreignSelect.value; };
  panel.replaceChildren(heading,
    group("attribute", "Купить параметр · от 6 плюшек", null, statButtons),
    buy("Здоровье +10", 1, current => ({ ...current, health: (current.health ?? 120) + 10 })),
    buy("Защита от радиации +1", 4, current => ({ ...current, radiationProtection: (current.radiationProtection ?? 0) + 1 })),
    group("favorite", "Сделать навык любимым", 2, skillOptions(0, 2), "Нет изученных навыков, которые можно сделать любимыми."),
    group("master", "Сделать навык мастерским", 4, skillOptions(1, 4), "Сначала сделай навык любимым."),
    group("learn", "Изучить новый навык", 2, skillOptions(-1, 2), "Все навыки изучены."),
    group("perk", "Купить перк", perkPrice, perkOptions, "На этом уровне нет доступных перков."),
    ...(bonusControls.length ? [group("bonus", "Бонусные навыки", null, bonusControls)] : []),
    ...(foreign.length ? [group("foreign", "Перк чужой профессии", null, [foreignSelect, claimForeign])] : []));
}

function acquireRosterPerk(id, paid) {
  updateRosterHero(selectedRosterIndex, hero => {
    if (!availableHeroPerks(hero, hero.level ?? 1).some(perk => perk.id === id)) return hero;
    const perks = [...heroPerks(hero), id];
    if (!paid) {
      if (!(hero.pendingLevelPerks > 0)) return hero;
      return { ...hero, perks, pendingLevelPerks: hero.pendingLevelPerks - 1 };
    }
    const purchased = hero.purchasedPerks ?? 0;
    const cost = 4 + purchased;
    if ((hero.resources?.treats ?? 0) < cost) return hero;
    return { ...hero, perks, purchasedPerks: purchased + 1,
      resources: { ...hero.resources, treats: hero.resources.treats - cost } };
  });
}

function renderEquippedSlots(hero) {
  const weapons = [...shopCatalog.melee, ...shopCatalog.pistols, ...shopCatalog.light, ...shopCatalog.heavy, ...shopCatalog.throwing,
    ...craftedEquipment.filter(item => item.hex)];
  const stock = sharedCampaignInventory();
  const slotTypes = [
    ["weapon", "Основное оружие", weapons],
    ["secondaryWeapon", "Второе оружие", weapons],
    ["armor", "Броня", [...shopCatalog.armor, loanedWorkshopArmor,
      ...craftedEquipment.filter(item => item.craftEffects.includes("motionSensor") || item.craftEffects.includes("autoStimulator"))]],
    ["helmet", "Шлем", shopCatalog.helmets],
    ["protective", "Защитный костюм", shopCatalog.gear.filter(item => !item.quickSlots && !item.bulk && !item.craftOnly)]
  ];
  const cells = slotTypes.map(([key, title, catalog]) => {
    const ids = new Set(catalog.map(item => item.id));
    const available = [...new Set([...Object.keys(stock), hero.equipment?.[key]])].map(stationItem)
      .filter(item => item && ids.has(item.variantId ?? item.id));
    const cell = heroEquipmentCell(title, hero.equipment?.[key], available, id => updateRosterHero(selectedRosterIndex, current => {
      const equipment = { ...current.equipment, [key]: id };
      const loadedWeapons = { ...current.loadedWeapons };
      if (equipment[key] !== current.equipment?.[key]) delete loadedWeapons[key];
      return { ...current, equipment, loadedWeapons };
    }));
    const group = document.createElement("div");
    group.append(cell);
    const weapon = available.find(item => item.id === hero.equipment?.[key]);
    if (weapon?.loading) group.append(renderWeaponLoading(hero, key, weapon, stock));
    return group;
  });
  const rigCell = heroEquipmentCell("Разгрузка", hero.quickEquipment?.rig, ownedRigs(hero), id => {
    const rig = stationItem(id);
    const slots = (hero.quickEquipment?.slots ?? []).slice(0, rig?.quickSlots ?? baseQuickSlots);
    saveQuickEquipment({ rig: id, slots });
  });
  const weaponsRow = document.createElement("div");
  weaponsRow.className = "hero-weapons-row";
  weaponsRow.append(...cells.slice(0, 2));
  const protectionRow = document.createElement("div");
  protectionRow.className = "hero-protection-row";
  protectionRow.append(...cells.slice(2), rigCell);
  get("hero-equipped-slots").replaceChildren(weaponsRow, protectionRow);
}

function renderWeaponLoading(hero, slot, weapon, stock) {
  const block = document.createElement("div");
  block.className = "weapon-loading";
  const loaded = hero.loadedWeapons?.[slot];
  const count = document.createElement("span");
  count.textContent = "Заряжено: " + (loaded?.rounds ?? 0) + "/" + weapon.loading.capacity;
  const ammo = document.createElement("select");
  ammo.setAttribute("aria-label", "Боеприпасы · " + weapon.title);
  const types = weapon.loading.types.map(stationItem).filter(item =>
    item && (stock[item.id] > 0 || (loaded?.rounds > 0 && loaded.ammo === item.id) ||
      stationGoodsAvailable(item)));
  ammo.replaceChildren(...types.map(item => new Option(item.title + " · в запасе " + (stock[item.id] ?? 0), item.id)));
  ammo.value = types.find(item => item.id === loaded?.ammo && stock[item.id] > 0)?.id ??
    types.find(item => stock[item.id] > 0)?.id ?? types.find(item => item.id === loaded?.ammo)?.id ?? types[0]?.id ?? "";
  const fill = rosterButton("Зарядить", () => updateRosterHero(selectedRosterIndex, current => {
    const existing = current.loadedWeapons?.[slot];
    const total = (sharedCampaignInventory()[ammo.value] ?? 0) + (existing?.ammo === ammo.value ? existing.rounds : 0);
    const rounds = Math.min(weapon.loading.capacity, total);
    if (!rounds) return current;
    return { ...current, loadedWeapons: { ...current.loadedWeapons, [slot]: { ammo: ammo.value, rounds } } };
  }));
  function refreshFill() {
    fill.disabled = !(stock[ammo.value] > 0) || (loaded?.ammo === ammo.value && loaded.rounds >= weapon.loading.capacity);
  }
  ammo.onchange = refreshFill;
  refreshFill();
  const unload = rosterButton("Разрядить", () => updateRosterHero(selectedRosterIndex, current => {
    const loadedWeapons = { ...current.loadedWeapons };
    delete loadedWeapons[slot];
    return { ...current, loadedWeapons };
  }), !loaded?.rounds);
  block.append(count);
  if (types.length) block.append(ammo, fill);
  block.append(unload);
  const base = stationItem(weapon.loading.types[0]);
  if (base && stationGoodsAvailable(base) && !types.some(item => stock[item.id] > 0) &&
      (loaded?.rounds ?? 0) < weapon.loading.capacity) {
    const price = stationMarketPrice(base);
    const money = profile.campaign.hero.resources?.money ?? 0;
    const needed = weapon.loading.capacity - (loaded?.ammo === base.id ? loaded.rounds : 0);
    const affordable = Math.max(0, Math.min(needed, Math.floor(money / price)));
    const quantity = affordable || needed;
    const cost = quantity * price;
    block.append(rosterButton("Докупить: " + base.title + " ×" + quantity + " · " + formatMoney(cost), () => {
      const { campaign } = profile;
      const resources = campaign.hero.resources;
      const inventory = { ...sharedCampaignInventory() };
      if (stationRoster()[selectedRosterIndex] !== hero || hero.dead ||
          weapon.loading.types.some(id => inventory[id] > 0) || !stationGoodsAvailable(base) ||
          stationMarketPrice(base) !== price || (resources?.money ?? 0) < cost) return;
      inventory[base.id] = (inventory[base.id] ?? 0) + quantity;
      if (save({ ...profile, campaign: { ...campaign, inventory, hero: {
        ...campaign.hero, resources: { ...resources, money: resources.money - cost }
      } } })) {
        refreshGameToolbar();
        renderStationRoster();
      }
    }, !affordable));
  }
  return block;
}

function openStationScene(scene) {
  if (profile.campaign.walkLocation) scene = "walk";
  currentStationScene = scene;
  const [title, image, alt] = stationScenes[scene];
  get("station-scene-title").textContent = title;
  const art = get("station-scene-art");
  art.classList.remove("station-dialogue-portrait");
  const campaign = profile.campaign;
  const showUpgradeArt = scene === "upgrades" && !campaign.upgradeArtSeen &&
    !campaignAchievements(campaign).has("technopark-tunnel") &&
    !(campaign.technopark?.stage === "complete" && !campaign.technopark.withdrawn);
  art.hidden = scene === "hero" || (scene === "upgrades" && !showUpgradeArt);
  if (showUpgradeArt) save({ ...profile, campaign: { ...campaign, upgradeArtSeen: true } });
  art.src = image;
  art.alt = alt;
  const routinePending = needsStationRoutine(profile.campaign);
  get("station-status").hidden = scene !== "home" || routinePending;
  if (scene === "home" && !routinePending) {
    renderStationStatus(profile.campaign);
    renderStationRoutine();
  }
  for (const id of ["home", "market", "upgrades", "hero", "walk", "missions"]) {
    get("station-" + id + "-panel").hidden = scene !== id || (id === "home" && routinePending);
  }
  for (const button of get("station-navigation").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.stationScene === scene));
    button.disabled = Boolean(profile.campaign.walkLocation) && button.dataset.stationScene !== "walk";
  }
  if (scene === "market") {
    const campaign = profile.campaign;
    if (!campaign.goodsStock) {
      save({ ...profile, campaign: { ...campaign,
        goodsStock: rollStationGoods(Math.floor(campaignCalendar(campaign).elapsedDays / 14)) } });
    }
    if (!campaignShop) {
      tradeBuy.clear();
      tradeSell.clear();
      get("trade-outcome").textContent = "";
      get("trade-sale-outcome").textContent = "";
    }
    campaignShop = true;
    get("station-market-panel").append(get("shop-content"));
    selectedReturnItem = null;
    renderShopGoods();
    renderShop();
  }
  if (scene === "upgrades") renderStationImprovements();
  if (scene === "walk") renderStationDialogue();
  if (scene === "hero") renderStationRoster();
  if (scene === "missions") {
    const stage = profile.campaign.technopark?.stage;
    get("select-technopark").disabled = routinePending || profile.campaign.stationDialogue?.armorLoan === "due" || Boolean(profile.campaign.hero.dead) || Boolean(stage && stage !== "complete");
    get("select-technopark").textContent = stage === "complete" ? "Пройти задание снова" : "Выбрать задание";
    get("technopark-status").textContent = stage === "complete" && profile.campaign.technopark.withdrawn
      ? "Группа вернулась на станцию. Охранник ещё не найден." : stage === "complete"
      ? "Охранник вернулся на Автозаводскую. Дима Лось выдал " + formatMoney(profile.campaign.technopark.moneyAward ??
        technoparkMoneyReward(profile.campaign.hero)) + "." +
        (profile.campaign.technopark.submissionExperience?.length
          ? " Опыт: " + profile.campaign.technopark.submissionExperience.map(award => award.name + " +" + award.xp).join(", ") + "." : "")
      : stage === "defeat" ? "Задание провалено." : "";
  }
  if (scene === "missions") { renderResourceMissionCard(); renderMissionAvailability(); }
  show("campaign", "station-scene-title");
}

for (const button of get("station-navigation").querySelectorAll("button")) {
  button.prepend(shopIcon({ icon: stationNavIcons[button.dataset.stationScene] }));
  button.onclick = () => openStationScene(button.dataset.stationScene);
}
get("inspect-technopark").onclick = () => {
  const panel = get("technopark-mission");
  panel.hidden = !panel.hidden;
  get("inspect-technopark").setAttribute("aria-expanded", String(!panel.hidden));
};
get("select-technopark").onclick = () => {
  const { campaign } = profile;
  if (missionExhausted(campaign,'technopark-tunnel') || resourceQuestActive(campaign) || needsStationRoutine(campaign) || campaign.stationDialogue?.armorLoan === "due" || campaign.hero.dead || (campaign.technopark && campaign.technopark.stage !== "complete")) return;
  const party = stationRoster().filter(hero => !hero.dead);
  const aidHealth = expeditionAidHealth(party);
  saveTechnopark({
    stage: "briefing", guestParticipates: Boolean(campaign.guest && completedMissionCount(campaign) > 0),
    participants: party.map((hero) => expeditionMemberKey(campaign, hero)), aidHealth,
    hp: heroCurrentHealth(campaign.hero) + (campaign.stationLife?.missionEffects.health ?? 0) + aidHealth,
    ratsCleared: false, searched: false
  }, { calendar: advanceCampaignCalendar(campaign, 0, 0),
    hero: addExpeditionHealth(campaign.hero, aidHealth),
    companions: campaign.companions?.map(hero => addExpeditionHealth(hero, aidHealth)) });
};

let technoparkAnimating = false;

function saveTechnopark(mission, changes = {}) {
  if (technoparkAnimating) return;
  const { campaign } = profile;
  const previous = campaign.technopark;
  if(previous?.stage==='battle'&&mission.stage==='battle'&&mission.revision!=null&&previous.revision!=null&&mission.revision!==previous.revision)return;
  changes=technoparkMemberChanges(technoparkActor(previous),changes);
  if (mission.resourceBattle && mission.stage !== "battle") {
    return finishResourceCombat(mission, changes);
  }
  if(mission.stage==='defeat')changes.hero={...(changes.hero??campaign.hero),dead:true};
  if (mission.reactionLoads) {
    const applyLoads = (hero, index) => {
      const loads = mission.reactionLoads[index];
      return loads ? { ...hero, loadedWeapons: { ...hero.loadedWeapons, ...loads } } : hero;
    };
    changes.hero = applyLoads(changes.hero ?? campaign.hero, 0);
    changes.companions = (changes.companions ?? campaign.companions ?? []).map(hero =>
      applyLoads(hero, mission.units.findIndex(unit => unit.controlled && unit.memberId === hero.id)));
    delete mission.reactionLoads;
  }
  mission=technoparkSyncTurn(mission,previous);mission.revision=(previous?.revision??0)+1;
  if(mission.units && mission.stage !== "complete"){if(mission.units[0])changes.hero={...(changes.hero??campaign.hero),currentHealth:mission.units[0].hp};changes.companions=(changes.companions??campaign.companions??[]).map(member=>{const unit=mission.units.find(unit=>unit.controlled&&unit.memberId===member.id);return unit?{...member,currentHealth:unit.hp}:member;});}
  if (["battle", "encounter-preview"].includes(previous?.stage) && ["rat-aftermath", "guard-aftermath"].includes(mission.stage)) {
    const participants = expeditionBattleMembers(mission);
    const enemies = mission.units.filter(unit => !unit.hero && !unit.ally && !unit.controlled && unit.hp <= 0);
    const base = (mission.kind === "rats" ? 5 : 7) * enemies.length;
    const awards = expeditionExperienceShares(campaign, participants, base);
    changes = { ...changes, ...applyExpeditionExperience({ ...campaign, ...changes }, awards) };
    mission = { ...mission, battleExperience: [...(mission.battleExperience ?? []),
      { kind: mission.kind, awards }] };
  }
  if (["rat-aftermath", "guard-aftermath"].includes(mission.stage) &&
      (previous?.stage !== mission.stage || changes.inventory)) {
    const inventory = { ...(changes.inventory ?? sharedCampaignInventory()) };
    const members = new Set(expeditionBattleMembers(mission));
    const refill = (hero, key) => members.has(key) ? refillQuickGrenades(hero, inventory) : hero;
    changes = { ...changes, inventory, hero: refill(changes.hero ?? campaign.hero, "main"),
      companions: (changes.companions ?? campaign.companions ?? []).map(hero => refill(hero, hero.id ?? hero.name)) };
  }
  const observedHealth = mission.units?.[0]?.hp ?? mission.hp;
  if (Number.isFinite(observedHealth)) {
    mission = { ...mission, lowestHealth: Math.min(mission.lowestHealth ?? observedHealth, observedHealth) };
  }
  if (previous?.stage !== mission.stage || previous?.aftermathPhase !== mission.aftermathPhase) {
    // Keep a check that triggered this transition, along with checks made in the new scene.
    mission = { ...mission, sceneCheckStart: Math.min(previous?.checks?.length ?? 0, mission.checks?.length ?? 0) };
  }
  if (previous?.stage === "battle" && mission.stage === "battle" && previous.round === mission.round &&
      mission.units.some(unit => unit.ran)) {
    mission = { ...mission, units: mission.units.map(unit => unit.ran ? { ...unit, ran: false } : unit) };
  }
  const flash = mission.shotFx;
  const frames = mission.enemyFrames;
  if (flash || frames) mission = { ...mission, shotFx: null, enemyFrames: undefined };
  if (!save({ ...profile, campaign: { ...campaign, ...changes, technopark: mission } })) return;
  if (frames?.length) {
    if (activeScreen !== "technopark") show("technopark", "technopark-title");
    playTechnoparkEnemyFrames(mission, frames);
    return;
  }
  if (flash && activeScreen === "technopark") {
    playTechnoparkShots(mission, flash);
    return;
  }
  displaySavedTechnopark(mission);
}

function displaySavedTechnopark(mission,bannerShown=false,deathsShown=false) {
  if(profile.campaign?.hexTest && mission.stage!=="battle")return finishUnifiedHexTest(mission);
  if (mission.resourceBattle && mission.stage !== "battle") return finishResourceCombat(mission);
  if(mission.units&&activeScreen==='technopark')observeTechnoparkDeaths(mission);

  const terminal = ["rat-aftermath", "guard-aftermath", "defeat"].includes(mission.stage);
  if (!bannerShown && terminal && activeScreen === "technopark" && !get("technopark-hex").hidden) {
    const banner = get("technopark-battle-banner");
    const defeat = mission.stage === "defeat";
    banner.textContent = defeat ? "Поражение" : "ПОБЕДА";
    banner.classList.toggle("hex-defeat-banner", defeat);
    banner.hidden = false;
    technoparkAnimating = true;
    setTimeout(() => {
      banner.hidden = true;
      technoparkAnimating = false;
      if (activeScreen === "technopark" && profile.campaign?.technopark === mission) {
        displaySavedTechnopark(mission, true);
      }
    }, 2000);
    return;
  }
  if (mission.stage === "complete") {
    currentStationScene = "home";
    get("station-life-form").reset();
    openCampaign();
    return;
  }
  if (mission.stage === "defeat") {
    openCampaignDefeat(profile.campaign.lossReason || "В вылазке никто не выжил.");
  } else {
    openTechnopark();
  }
}

function heroHexMovement(hero) {
  const armor = stationItem(hero.equipment?.armor);
  const penalty = wearsHeavyArmor(armor) ? 2 : armor?.armorClass === "medium" ? 1 : 0;
  const bonus = hasAnyPerk(hero, "assault-10", "heavy-tank-16", "bandit-movement-1") ? 1 : 0;
  return 4 - penalty + bonus + Number(hasSharedPassive(hero, "movement7")) +
    Number(wearsHeavyArmor(armor) && hasSharedPassive(hero, "armor7"));
}

const technoparkEnemyProfiles = {
  rats: { name: "Крыса", level: 1, hp: 80, agility: 2, evasion: 60, armor: 10, thermalArmor: 0, accuracy: 10,
    damageMin: 20, damageMax: 30, damage: "20–30", attackName: "Укус", headAimChance: 0, image: "technopark-rats-art.png",
    traits: "Нападает стаей. Если до цели не хватает обычного движения, может использовать бег." },
  guard: { name: "Упырь-разведчик", level: 2, hp: 150, agility: 1, evasion:40, armor: 10, thermalArmor: 0, accuracy: 10,
    damageMin:40,damageMax:100,damage:"40–100", attackName: "Удар", headAimChance: 0, image: "technopark-guard-art.png",
    traits: "В 30% атак по герою целится в голову. Если до цели не хватает обычного движения, может использовать бег." }
};

function encounterKnowledgeSkill(environment) {
  return environment === "surface" ? "survival" : "tunnelLore";
}

function encounterKnowledgeDetails(enemy, margin) {
  if (margin < 0) return [];
  const details = ["Здоровье: " + enemy.hp + " НР."];
  if (margin >= 2) details.push("Физическая защита: " + enemy.armor + " · термическая защита: " + enemy.thermalArmor + ".");
  if (margin >= 4) details.push("Атака: " + enemy.attackName + " · точность " + enemy.accuracy +
    "% · физический урон " + enemy.damage + " до защиты.");
  if (margin >= 6) details.push("Особенности: " + enemy.traits);
  return details;
}

function prepareTechnoparkEncounter(mission, kind) {
  if (profile.campaign.technopark !== mission || mission.stage === "encounter-preview") return;
  const enemy = technoparkEnemyProfiles[kind];
  const difficulty = 11 + enemy.level;
  const check = technoparkSkillCheck(encounterKnowledgeSkill("tunnel"), difficulty);
  saveTechnopark({ ...mission, stage: "encounter-preview", kind, knowledgeMargin: check.total - difficulty,
    checks: [...(mission.checks ?? []), check.text + technoparkExperienceNote(check.success, check.actor)] },
    technoparkCheckExperience(check.success, check.actor));
}

function technoparkBattle(mission, kind, changes) {
  const { hero: character, stationLife } = profile.campaign;
  const hero = { hero: true, name: character.name, q: 1, r: 2, hp: mission.hp };
  if (profile.campaign.technopark !== mission || mission.stage !== "encounter-preview") return;
  const enemy = technoparkEnemyProfiles[kind];
  mission={...mission,environment:mission.environment??'tunnel',arenaProfile:StationHexRules.arenaForEnvironment(mission.environment??'tunnel')};configureRpgHexArena(mission);
  const rats = kind === "rats";
  let checks = mission.checks ?? [];
  let distanceFromHero = 5;
  if (rats) {
    const stealth = rollBetween(1, 20) + 4;
    const scout = technoparkSkillActor("awareness");
    const armor = stationItem(scout.equipment?.armor);
    const awareness = technoparkSkillCheck("awareness", stealth, armor?.movingThreatDetection ?? 0, scout);
    distanceFromHero = awareness.success ? 4 : 2;
    if (awareness.success) changes = { ...changes, ...technoparkCheckExperience(true, awareness.actor) };
    checks = [...checks, "Крысы: Скрытность " + stealth + ". " + awareness.text +
      technoparkExperienceNote(awareness.success, awareness.actor) + " Начальная дистанция: " + distanceFromHero + " гекса."];
  }
  const positions = [];
  for (let r = 0; r < H; r++) for (let col = 0; col < W; col++) {
    const q = col - Math.floor(r / 2);
    if (q > hero.q && distance(hero, { q, r }) >= distanceFromHero) positions.push({ q, r });
  }
  positions.sort((a, b) => distance(hero, a) - distance(hero, b) || Math.abs(a.r - hero.r) - Math.abs(b.r - hero.r));
  const enemies = positions.slice(0, rats ? rollBetween(3, 5) : 1).map((position, index) => ({
    ...position, name: rats ? enemy.name + " " + (index + 1) : enemy.name, hp: enemy.hp,
    agility: enemy.agility, armor: enemy.armor, thermalArmor: enemy.thermalArmor,
    accuracy: enemy.accuracy, evasion: enemy.evasion, headAimChance: enemy.headAimChance, damage: enemy.damage,
    damageMin: enemy.damageMin, damageMax: enemy.damageMax
  }));
  const bonusAgility = Number(stationLife?.missionEffects.restAttribute === "agility");
  const guard = {
    ally: true, name: "Охранник", level: 1, q: 0, r: 2, hp: 140,
    attributes: { strength: 2, agility: 2, intelligence: 1, perception: 3 },
    armor: 14, weapon: "bastard", ammo: 30
  };
  const previousGuest = mission.units?.find(unit => unit.guest);
  const guest = mission.guestParticipates && profile.campaign.guest
    ? { ally: true, guest: true, name: profile.campaign.guest.name, q: 1, r: 3,
      hp: previousGuest?.hp ?? heroCurrentHealth(profile.campaign.guest), agility: 2,
      armor: 14, ammo: previousGuest?.ammo ?? 30 }
    : null;
  hero.controlled=true;hero.memberId=character.id;Object.assign(hero,{agility:character.attributes?.agility??0,armor:heroSheetCombatStats(character).physical,thermalArmor:heroSheetCombatStats(character).thermal,headArmor:heroSheetCombatStats(character).headArmor});
  const team=(profile.campaign.companions??[]).filter(member=>!member.dead&&heroCurrentHealth(member)>0).map((member,i)=>({controlled:true,memberId:member.id,name:member.name,q:-Math.floor((i+1)/2),r:i+1,hp:mission.units?.find(unit=>unit.memberId===member.id)?.hp??heroCurrentHealth(member),agility:member.attributes?.agility??0,armor:heroSheetCombatStats(member).physical,thermalArmor:heroSheetCombatStats(member).thermal,headArmor:heroSheetCombatStats(member).headArmor}));
  const units = [hero,...team, ...(!rats && mission.guardJoins ? [guard] : []),
    ...(guest?.hp > 0 ? [guest] : []), ...enemies];
  for (const [index, unit] of units.entries()) {
    if (unit.controlled) {
      const member = technoparkActor({ units, playerUnit: index });
      unit.hiddenInBattle = hasAnyPerk(member, "hunter-17", "saboteur-11");
      unit.maxBattleHealth = expeditionHealthLimit(member);
    }
  }
  placeBattleFormation(units, profile.campaign.battleFormation, W, H);
  const order = units.map((unit, index) => ({
    index, result: rollBetween(1, 20) + (unit.hero ? (character.attributes?.agility ?? 0) + bonusAgility : unit.attributes?.agility ?? unit.agility) -
      (unit.controlled ? expeditionWoundPenalty(technoparkActor({ units, playerUnit: index }), unit) : 0) +
      (unit.controlled && hasSharedPassive(unit.hero ? character :
        profile.campaign.companions.find(member => member.id === unit.memberId), "reaction1") ? 2 : 0)
  })).sort((a, b) => b.result - a.result).map(entry => entry.index);
  const moveBudget = heroHexMovement(character);
  const obstacles=[];const occupied=new Set(units.map(unit=>key(unit.q,unit.r)));for(let col=3;col<W-2;col+=3){const r=col%2?0:H-1,q=col-Math.floor(r/2);if(!occupied.has(key(q,r)))obstacles.push({q,r,kind:col%2?'crate':'bags'});}
  let battle = { ...mission, recoverableThrows: {}, fireZones:[], flameTarget:null, grenadeTarget:null,obstacles, checks, stage: "battle", kind, gridVersion: 2, acted: false, steps: moveBudget, moveBudget, lighting: "lamps", round: 1, attack: null,
    combatNote: "", units, order, playerUnit:0, resources:RpgHexTurns.create(moveBudget),turnReset:true,originExtraUsed: false, intoxication: 0, feintTarget: null, catRescueUsed: false };
  const firstPlayer=order.find(index=>units[index].controlled&&units[index].hp>0);
  battle=runTechnoparkEnemyTurns(battle,order.slice(0,order.indexOf(firstPlayer)));
  battle=beginTechnoparkPlayerTurn(battle,firstPlayer);
  saveTechnopark(battle, battle.stage === "defeat" ? {
    ...changes, hero: { ...(changes?.hero ?? character), dead: true }
  } : changes);
}

function technoparkSkillActor(id) {
  const campaign = profile.campaign;
  const mission = campaign.technopark;
  if (mission?.stage === "battle") return technoparkActor();
  const participants = new Set(technoparkMissionMembers(campaign, mission));
  return stationSkillUsers(id).find(({ hero }) => participants.has(expeditionMemberKey(campaign, hero)) &&
    heroCurrentHealth(hero) > 0 && (id !== "athletics" || mission?.stage !== "anomaly" ||
      technoparkCanRunFromAnomaly(hero)))?.hero ?? campaign.hero;
}

function technoparkSkillCheck(id, dc, equipmentBonus = 0, hero = technoparkSkillActor(id)) {
  const { stationLife } = profile.campaign;
  const [, , attribute] = skillGroups["civil-skills"].find(([key]) => key === id);
  const bonus = skillCheckValue(hero, id);
  const effects = stationLife?.missionEffects;
  const restBonus = Number(effects?.restSkills?.includes(id) ?? false) + Number(effects?.restAttribute === attribute);
  const [, title] = skillGroups["civil-skills"].find(([key]) => key === id);
  const label = hero.name + " · " + title;
  const previous = profile.campaign.technopark?.checks ?? [];
  const failures = id === "awareness" && hasAnyPerk(hero, "hunter-28", "engineer-34") ? previous.filter(line =>
    line.includes(label + ":") && line.endsWith("не удалось.")).length : 0;
  const modifier = bonus + restBonus + (effects?.actions ?? 0) + equipmentBonus -
    Number(hero.legend === "wastelander") + Math.min(5, failures) - expeditionWoundPenalty(hero);
  const check = { ...technoparkCheckResult(label, modifier, dc), actor: hero };
  if (id !== "awareness" || check.success || !hasAnyPerk(hero, "hunter-27", "engineer-33")) return check;
  const reroll = technoparkCheckResult(label + " · повторный бросок", modifier - 2, dc);
  return { ...reroll, actor: hero, text: check.text + " " + reroll.text };
}

function technoparkCheckResult(title, bonus, dc, die = rollBetween(1, 20)) {
  const total = die + bonus;
  const success = total >= dc;
  const modifier = bonus < 0 ? " − " + Math.abs(bonus) : " + " + bonus;
  return { success, total, text: title + ": " + die + modifier + " = " + total +
    ", сложность " + dc + " — " + (success ? "удалось." : "не удалось.") };
}

const technoparkSkillExperience = 5;

function technoparkCheckExperience(success, hero = profile.campaign.technopark?.stage==='battle'?technoparkActor():profile.campaign.hero) {
  const campaign = profile.campaign;
  const member = expeditionMemberKey(campaign, hero);
  const xp = technoparkExperienceAmount(hero, technoparkSkillExperience);
  return success ? applyExpeditionExperience(campaign, [{ member, xp }]) : {};
}

function technoparkExperienceNote(success, hero = profile.campaign.hero) {
  return success ? " +" + technoparkExperienceAmount(hero, technoparkSkillExperience) + " опыта." : "";
}

function recordTechnoparkCheck(mission, flag, id, dc, successText, failureText) {
  if (mission[flag] != null) return;
  const { success, text, actor } = technoparkSkillCheck(id, dc);
  saveTechnopark({ ...mission, [flag]: success, checks: [...(mission.checks ?? []), text + technoparkExperienceNote(success, actor)],
    note: success ? successText : failureText }, technoparkCheckExperience(success, actor));
}

function technoparkAnomalySkill() {
  return skillCheckValue(technoparkSkillActor("engineering"), "engineering") >=
    skillCheckValue(technoparkSkillActor("science"), "science") ? "engineering" : "science";
}

function technoparkCanRunFromAnomaly(hero) {
  const armor = stationItem(hero.equipment?.armor)?.armorClass;
  return armor !== "medium" && armor !== "heavy" && armor !== "superheavy";
}

function stationToolOptions(kind) {
  return Object.entries(sharedCampaignInventory()).flatMap(([id, count]) => {
    const item = stationItem(id);
    return count > 0 && item?.toolKind === kind ? [item] : [];
  }).sort((a, b) => b.toolBonus - a.toolBonus || a.toolCharges - b.toolCharges);
}

function useStationTool(id, kind) {
  if (!id) return null;
  const tool = stationItem(id);
  const inventory = { ...sharedCampaignInventory() };
  if (tool?.toolKind !== kind || !inventory[id]) return null;
  if (--inventory[id] === 0) delete inventory[id];
  if (tool.toolCharges > 1) {
    const next = tool.toolBase + (tool.toolCharges - 1);
    inventory[next] = (inventory[next] ?? 0) + 1;
  }
  return { tool, inventory };
}

function resolveTechnoparkAnomaly(method, toolId) {
  const { hero, technopark: mission, stationLife } = profile.campaign;
  if (mission.stage !== "anomaly" ||
      (method === "athletics" && !technoparkCanRunFromAnomaly(technoparkSkillActor("athletics")))) return;
  const checks = [...(mission.checks ?? [])];
  const repair = toolId ? useStationTool(toolId, "repair") : null;
  if (toolId && (method !== "ground" || !repair)) return;
  const toolChanges = repair ? { inventory: repair.inventory } : {};
  if (repair) checks.push(repair.tool.title + " · +2 к Инженерии, списан 1 заряд.");
  if (method !== "save") {
    const skill = method === "ground" ? repair ? "engineering" : technoparkAnomalySkill() : method;
    const attempt = {
      ground: "пытается заземлить аномалию кабелем со стены",
      athletics: "пытается отбежать от разряда",
      stealth: "пытается укрыться в нише"
    }[method];
    const check = technoparkSkillCheck(skill, method === "ground" ? 14 : 13, repair?.tool.toolBonus ?? 0);
    checks.push(check.actor.name + " " + attempt + ".");
    checks.push(check.text + technoparkExperienceNote(check.success, check.actor));
    if (check.success) {
      const note = {
        ground: "Разряд ушёл по кабелю в землю. Теперь проход безопасен.",
        athletics: "Ты успел отбежать. Когда разряды стихли, ты вернулся к развилке.",
        stealth: "Ты переждал разряды в нише. Теперь можно идти дальше."
      }[method];
      checks.push("Герой миновал аномалию без урона.");
      saveTechnopark({ ...mission, stage: "anomaly-cleared", anomalyResolved: true, checks, note },
        { ...toolChanges, ...technoparkCheckExperience(true, check.actor) });
      return;
    }
  }
  const setback = {
    ground: "Заземлить аномалию не получилось.",
    athletics: "Убежать от разряда не получилось.",
    stealth: "Укрыться от разряда не получилось.",
    save: "Герой пытается пройти через зону разрядов."
  }[method];
  checks.push(setback + " Молния настигает героя «" + hero.name + "».");
  const effects = stationLife?.missionEffects;
  const agility = (hero.attributes?.agility ?? 0) - (hero.spentAttributes?.agility ?? 0) +
    Number(effects?.restAttribute === "agility") + (effects?.savingThrows ?? 0) + (effects?.actions ?? 0) -
    expeditionWoundPenalty(hero);
  const check = technoparkCheckResult(hero.name + " · спасбросок Ловкости", agility, 12);
  const rawDamage = rollBetween(30, 210);
  const afterSave = check.success ? Math.floor(rawDamage / 2) : rawDamage;
  const protection = heroSheetCombatStats(hero).thermal;
  const damage = Math.max(0, afterSave - protection);
  const hp = Math.max(0, mission.hp - damage);
  const units = mission.units?.map(unit => unit.hero ? { ...unit, hp } : unit);
  checks.push(check.text);
  const reduced = check.success ? " После успешного спасброска: " + afterSave + "." : "";
  checks.push("Урон разряда: " + rawDamage + " термического урона." + reduced +
    " Термозащита: " + protection + ". Итоговый урон: " + damage + " НР. Осталось " +
    hp + " из " + technoparkMaxHealth() + " НР.");
  checks.push(hp > 0 ? hp < technoparkMaxHealth() ?
    "Разряды стихли. Можно приступить к лечению." : "Разряды стихли. Лечение не требуется." :
    "Герой погиб от разряда.");
  saveTechnopark({ ...mission, stage: hp > 0 ? "anomaly-aftermath" : "defeat",
    anomalyResolved: true, units, hp, checks, medicalNote: "" }, hp > 0 ? toolChanges : {
    ...toolChanges, hero: { ...hero, dead: true }, lossReason: "Герой погиб в электрической аномалии.",
    defeatContext: { environment: mission.environment ?? "tunnel", cause: "anomaly" }
  });
}

function sneakPastTechnoparkGuard(mission) {
  if(mission.guardCleared){saveTechnopark({...mission,stage:'rescue'});return;}
  const check = technoparkSkillCheck("stealth", 12);
  mission = { ...mission, checks: [...(mission.checks ?? []), check.text + technoparkExperienceNote(check.success, check.actor)] };
  if (!check.success) {
    saveTechnopark({ ...mission, stage: "guard-encounter", note: "Страж заметил вас и перекрыл выход." });
    return;
  }
  saveTechnopark({ ...mission, stage: "rescue", note: "Вы с охранником тихо обошли Стража." }, technoparkCheckExperience(true, check.actor));
}

function technoparkDoor(mission, method, toolId) {
  const { campaign } = profile;
  if (campaign.technopark !== mission || mission.stage !== "door") return;
  const lockAttempts = mission.lockAttempts ?? 0;
  if (lockAttempts >= 3 && method !== "force") return;
  const hero = campaign.hero;
  const fatigue = campaign.stationLife?.missionEffects.actions ?? 0;
  if (method === "grenade") {
    const changes = consumeTechnoparkSupply("pipeGrenade");
    if (!changes) return;
    saveTechnopark({ ...mission, stage: "guard-encounter", note: "Взрыв сорвал защёлку. На шум прибежал Страж." }, changes);
    return;
  }
  if(method==='lock'&&!toolId)toolId=stationToolOptions('lockpick').find(x=>x.toolBonus===3)?.id;
  const pick = toolId ? useStationTool(toolId, "lockpick") : null;
  if (toolId && (method !== "lock" || !pick)) return;
  const toolChanges = pick ? { inventory: pick.inventory } : {};
  const dc = method === "lock" ? (mission.latchExamined ? 12 : 15) : 12;
  const check = method === "lock" ? technoparkSkillCheck("thievery", dc, (pick?.tool.toolBonus ?? 0)+(mission.ivanHint?2:0)) :
    { ...technoparkCheckResult(hero.name + " · Сила", effectiveHeroAttribute(hero, "strength") + fatigue +
      2 * Number(partyHasTool("crowbar")) - expeditionWoundPenalty(hero), dc), actor: hero };
  mission = { ...mission, checks: [...(mission.checks ?? []),
    ...(pick ? [pick.tool.title + " · списан 1 заряд."] : []),
    check.text + technoparkExperienceNote(check.success, check.actor)] };
  const tries = lockAttempts + Number(method === "lock");
  mission.lockAttempts = tries;
  if (check.success) {
    saveTechnopark({ ...mission, stage: method === "lock" ? "guard-choice" : "guard-encounter",
      note: method === "lock" ? "" : "Дверь поддалась. На шум прибежал Страж." }, { ...toolChanges,
        ...technoparkCheckExperience(true, check.actor) });
  } else {
    saveTechnopark({ ...mission, note: tries >= 3
      ? "Защёлку больше не вскрыть отмычкой. Остаётся выломать дверь. Страж уже услышал шум."
      : "Защёлка не поддалась." }, toolChanges);
  }
}

function recruitTechnoparkGuard(mission) {
  if (mission.guardJoins != null) return;
  const check = technoparkSkillCheck("speech", 12);
  saveTechnopark({ ...mission, guardJoins: check.success,
    checks: [...(mission.checks ?? []), check.text + technoparkExperienceNote(check.success, check.actor)] },
    technoparkCheckExperience(check.success, check.actor));
}

function treatTechnoparkGuard(mission) {
  if (profile.campaign.technopark !== mission || mission.stage !== "rescue" || mission.medicalSuccess != null) return;
  const medical = technoparkSkillCheck("medicine", 10);
  saveTechnopark({ ...mission, medicalSuccess: medical.success, medicalCheck: medical.text,
    medicalActor: expeditionMemberKey(profile.campaign, medical.actor),
    checks: [...(mission.checks ?? []), medical.text + technoparkExperienceNote(medical.success, medical.actor)] },
    technoparkCheckExperience(medical.success, medical.actor));
}

function technoparkExperienceModifiers(hero) {
  const nationality = !hero.rpgOrigin && nationalityChoices.find(option => option.id === hero.nationality);
  return { penalty: nationality?.experiencePenalty ?? 0, bonus: hero.experienceBonusPercent ?? 0 };
}

function technoparkExperienceAmount(hero, base) {
  if (!base) return 0;
  const { penalty, bonus } = technoparkExperienceModifiers(hero);
  return Math.max(1, Math.round(base * (100 - penalty) * (100 + bonus) / 10000));
}

function expeditionMemberKey(campaign, member) {
  return member === campaign.hero ? "main" : member.id ?? member.name;
}

function expeditionBattleMembers(mission) {
  return (mission?.units ?? []).filter(unit => unit.hero || unit.controlled)
    .map(unit => unit.hero ? "main" : unit.memberId ?? unit.name);
}

function technoparkMissionMembers(campaign, mission) {
  const battle = expeditionBattleMembers(mission);
  return mission?.participants ?? (battle.length ? battle : [expeditionMemberKey(campaign, campaign.hero)]);
}

function expeditionExperienceShares(campaign, participants, base) {
  const included = new Set(participants);
  const members = [campaign.hero, ...(campaign.companions ?? [])]
    .filter(member => !member.dead && included.has(expeditionMemberKey(campaign, member)));
  if (!base || !members.length) return [];
  return members.map((member, index) => {
    const share = Math.floor(base / members.length) + Number(index < base % members.length);
    return { member: expeditionMemberKey(campaign, member), name: member.name, xp: technoparkExperienceAmount(member, share) };
  }).filter(award => award.xp > 0);
}

function applyExpeditionExperience(campaign, awards) {
  function credit(member) {
    const key = expeditionMemberKey(campaign, member);
    const xp = awards.reduce((total, award) => total + (award.member === key ? award.xp : 0), 0);
    return xp ? { ...member, experience: (member.experience ?? 0) + xp } : member;
  }
  return { hero: credit(campaign.hero), companions: (campaign.companions ?? []).map(credit) };
}

function technoparkSubmissionExperience(campaign, mission) {
  return {
    mission: expeditionExperienceShares(campaign, technoparkMissionMembers(campaign, mission), 80),
    medicine: expeditionExperienceShares(campaign, [mission.medicalActor ?? "main"], mission.medicalSuccess ? 10 : 0)
  };
}

function renderTechnoparkExperienceSummary(mission) {
  const { campaign } = profile;
  const checks = (mission.checks ?? []).flatMap(text => {
    const match = /^(.*?)\s*\+(\d+) опыта\./.exec(text);
    return match ? [{ title: match[1].trim(), xp: Number(match[2]) }] : [];
  });
  const battles = (mission.battleExperience ?? []).flatMap(battle =>
    battle.awards.map(award => ({ title: (battle.kind === "rats" ? "Бой с крысами" : "Бой со Стражем") + " · " + award.name, xp: award.xp })));
  const earned = [...checks, ...battles].reduce((sum, check) => sum + check.xp, 0);
  const due = technoparkSubmissionExperience(campaign, mission);
  const pending = [...due.medicine, ...due.mission].reduce((sum, award) => sum + award.xp, 0);
  const row = (title, xp) => [title, "+" + xp + " опыта"];
  renderList("technopark-experience-lines", [
    ...[...checks, ...battles].map(check => row(check.title, check.xp)),
    ...due.medicine.map(award => row("Первая помощь · " + award.name, award.xp)),
    ...due.mission.map(award => row("Выполнение задания · " + award.name, award.xp))
  ]);
  const members = new Set(technoparkMissionMembers(campaign, mission));
  const modifiers = stationRoster().filter(hero => members.has(expeditionMemberKey(campaign, hero))).flatMap(hero => {
    const { penalty, bonus } = technoparkExperienceModifiers(hero);
    return [penalty ? hero.name + " −" + penalty + "% за национальность" : "",
      bonus ? hero.name + " +" + bonus + "% к получаемому опыту" : ""].filter(Boolean);
  });
  get("technopark-experience-modifiers").hidden = !modifiers.length;
  get("technopark-experience-modifiers").textContent = "Модификаторы опыта: " + modifiers.join(", ");
  get("technopark-experience-total").textContent = "Уже начислено: " + earned +
    " · при сдаче: +" + pending + " · всего за вылазку: " + (earned + pending);
}

function completedMissionCount(campaign) {
  return campaign.completedMissionCount ?? Number(campaignAchievements(campaign).has("technopark-tunnel") ||
    campaign.technopark?.stage === "complete");
}

function recordMissionCompletion(campaign, id, { tutorial = false } = {}) {
  const achievements = campaignAchievements(campaign);
  achievements.add(id);
  return {
    missionCompletions: {...campaign.missionCompletions,[id]:missionCompletionCount(campaign,id)+1},
    completedMissionCount: completedMissionCount(campaign) + 1,
    completedMainMissionCount: (campaign.completedMainMissionCount ?? 0) + Number(!tutorial),
    completedAchievements: [...achievements]
  };
}

function missionCompletionCount(campaign,id){
  if(Number.isFinite(campaign.missionCompletions?.[id]))return Math.max(0,campaign.missionCompletions[id]);
  // Old saves only identify that a mission was completed, not how many times.
  return Number(campaignAchievements(campaign).has(id));
}
function missionExhausted(campaign,id){return missionCompletionCount(campaign,id)>=2;}
function renderMissionAvailability(){
 const c=profile.campaign,pending=resourceQuestActive(c);
 const exhausted=missionExhausted(c,'technopark-tunnel');
 get('inspect-technopark').hidden=pending||exhausted;
 if(exhausted)get('technopark-mission').hidden=true;
 get('select-technopark').disabled=get('select-technopark').disabled||exhausted;
 const ssmDone=missionExhausted(c,'ssm-resources');
 if(ssmDone&&!pending)get('resource-card').hidden=true;
 get('resource-select').disabled=get('resource-select').disabled||ssmDone&&!pending;
 let note=get('missions-soon');if(!note){note=document.createElement('p');note.id='missions-soon';note.textContent='Новые задания — скоро';get('resource-card').after(note);}
 note.hidden=!(exhausted&&ssmDone&&!pending);
}

function isHunterLongGun(item) {
  const baseId = item?.baseId ?? item?.id;
  return Boolean(item?.loading && (["homemadeRifle", "mosin", "remington"].includes(baseId) ||
    item.loading.types.includes("shotgunAmmo")));
}

function hunterWeaponProgress(campaign, hero, companions) {
  let serial = campaign.hunterWeaponSerial ?? 0;
  let changed = false;
  const familiarity = { ...campaign.hunterWeaponFamiliarity };
  function record(member, owner) {
    if (!hasAnyPerk(member, "hunter-4")) return member;
    const equipment = { ...member.equipment };
    let memberChanged = false;
    for (const slot of ["weapon", "secondaryWeapon"]) {
      const item = stationItem(equipment[slot]);
      if (!isHunterLongGun(item)) continue;
      const records = familiarity[item.serial] ?? {};
      const current = records[owner] ?? 0;
      if (current >= 50) continue;
      const identity = item.serial || "hunter-" + (++serial);
      equipment[slot] = stationItemId(item.variantId, item.quality, item.lootRarity, identity, item.condition);
      familiarity[identity] = { ...records, [owner]: Math.min(current + 10, 50) };
      memberChanged = true;
    }
    changed ||= memberChanged;
    return memberChanged ? { ...member, equipment } : member;
  }
  const main = record(hero, "main");
  const team = companions.map(member => record(member, member.id ?? member.name));
  return changed ? { hero: main, companions: team, hunterWeaponSerial: serial, hunterWeaponFamiliarity: familiarity,
    inventory: { ...sharedCampaignInventory() } } : { hero: main, companions: team };
}

function hunterWeaponDamage(hero, item) {
  const { campaign } = profile;
  const owner = hero === campaign.hero ? "main" : hero.id ?? hero.name;
  return hasAnyPerk(hero, "hunter-4") && item.serial ?
    (campaign.hunterWeaponFamiliarity?.[item.serial]?.[owner] ?? 0) : 0;
}

function collectTechnoparkReward() {
  const { campaign } = profile;
  const mission = campaign.technopark;
  if (mission?.stage !== "debrief") return;
  const due = technoparkSubmissionExperience(campaign, mission);
  const awards = [...due.mission, ...due.medicine];
  const credited = applyExpeditionExperience(campaign, awards);
  const hero = { ...credited.hero, currentHealth: Math.min(radiationHealthLimit(campaign.hero), mission.hp ?? heroCurrentHealth(campaign.hero)),
    resources: { ...campaign.hero.resources, money: (campaign.hero.resources?.money ?? 0) + technoparkMoneyReward(campaign.hero) } };
  const participants = new Set((mission.units ?? []).filter(unit => unit.controlled && unit.memberId).map(unit => unit.memberId));
  const companions = credited.companions;
  const progress = hunterWeaponProgress(campaign, hero, companions.filter(member => participants.has(member.id)));
  const progressed = new Map(progress.companions.map(member => [member.id, member]));
  saveTechnopark({ ...mission, stage: "complete", moneyAward: technoparkMoneyReward(campaign.hero), submissionExperience: awards }, {
    ...progress, companions: companions.map(member => removeExpeditionHealth(progressed.get(member.id) ?? member)), stationLife: null, calendar: campaignCalendar(campaign),
    stationLifePreferences: campaign.stationLifePreferences ?? stationLifePreferences(campaign.stationLife),
    pendingFamilyAid: hero.rpgOrigin && hero.nationality === "jewish_family" &&
      (mission.lowestHealth ?? 0) * 3 >= technoparkMaxHealth() * 2 ? 1700 + 300 * (hero.level ?? 1) : 0,
    guest: mission.guestParticipates ? null : campaign.guest,
    stationDialogue: campaign.stationDialogue?.armorLoan === "issued"
      ? { ...campaign.stationDialogue, armorLoan: "due" } : campaign.stationDialogue,
    ...recordMissionCompletion(campaign, "technopark-tunnel", { tutorial: true })
  });
}

function technoparkMoneyReward(hero, base = 1000) {
  const patron = hero.rpgOrigin && hero.nationality === "moscow_city_patron" ? .85 : 1;
  return Math.round(base * patron * Math.max(0, 1 + .03 * Math.min(0, hero.reputation ?? 0)));
}

function technoparkSurvivalLoot(stage, units, skill, roll = rollBetween) {
  const bonus = Math.max(0, Math.floor(skill / 3));
  const guard = stage === "guard-aftermath";
  const rats = units.filter(unit => !unit.hero && !unit.ally && !unit.controlled && unit.hp <= 0).length;
  const items = guard
    ? [{ item: "technoparkBonesHide", qty: 2 + bonus }, { item: "metal", qty: 2 + bonus }]
    : [{ item: "meat", qty: rats + bonus }, { item: "technoparkBonesHide", qty: Math.ceil(rats / 2) + bonus }];
  const mushroomChance = Math.min(75, (guard ? 30 : 15) + 5 * Math.max(0, skill));
  if (roll(1, 100) <= mushroomChance) items.push({ item: "rareMushrooms", qty: 1 + bonus });
  return items.filter(row => row.qty > 0);
}

function searchTechnoparkLoot(flag) {
  const { hero, technopark: mission } = profile.campaign;
  if (mission[flag]) return;
  const reward = drawTechnoparkReward({ int: rollBetween });
  const survivor = stationSkillUsers("survival").filter(entry => heroCurrentHealth(entry.hero) > 0)
    .map(entry => ({ ...entry, skill: entry.skill - expeditionWoundPenalty(entry.hero) }))
    .sort((a, b) => b.skill - a.skill)[0];
  const canGather = ["rat-aftermath", "guard-aftermath"].includes(mission.stage);
  if (canGather) {
    reward.items.push(...technoparkSurvivalLoot(mission.stage, mission.units ?? [], survivor?.skill ?? 0));
    reward.items.push(...Object.entries(mission.recoverableThrows ?? {}).map(([item, qty]) => ({ item, qty })));
  }
  reward.money = technoparkMoneyReward(hero, reward.money);
  const inventory = { ...sharedCampaignInventory() };
  const loot = addExpeditionReward(inventory, reward);
  const attribution = canGather && survivor ? " Сбор: " + survivor.hero.name + " · Выживание " + survivor.skill + "." : "";
  saveTechnopark({ ...mission, [flag]: true, loot: { ...mission.loot, [flag]:
    (!reward.money && !reward.items.length ? "Обыск не принёс добычи." : "Найдено: " + loot + ".") + attribution },
    lootRewards: { ...mission.lootRewards, [flag]: reward }
  }, {
    inventory,
    hero: { ...hero, resources: { ...hero.resources, money: (hero.resources?.money ?? 0) + reward.money } }
  });
}

function fitTechnoparkBattleGrid(mission) {
  const free = [];
  for (let r = 0; r < H; r++) for (let col = 0; col < W; col++) {
    free.push({ q: col - Math.floor(r / 2), r });
  }
  const units = mission.units.map(unit => {
    const r = Math.round(unit.r * (H - 1) / 8);
    const col = Math.round((unit.q + Math.floor(unit.r / 2)) * (W - 1) / 14);
    const target = { q: col - Math.floor(r / 2), r };
    if (unit.hp <= 0) return { ...unit, ...target };
    const position = free.reduce((best, cell, index) =>
      distance(cell, target) < distance(free[best], target) ? index : best, 0);
    return { ...unit, ...free.splice(position, 1)[0] };
  });
  return { ...mission, units, gridVersion: 2 };
}

function openTechnopark() {
  let mission = profile.campaign.technopark;
  if (mission.stage === "battle" && mission.gridVersion !== 2) {
    mission = fitTechnoparkBattleGrid(mission);
    if (!save({ ...profile, campaign: { ...profile.campaign, technopark: mission } })) return;
  }
  if (mission.stage === "battle" && !Number.isFinite(mission.moveBudget)) {
    const moveBudget = heroHexMovement(technoparkActor(mission));
    const damaged = mission.resources && !Number.isFinite(mission.resources.budget);
    const resources = damaged ? RpgHexTurns.create(moveBudget, mission.acted ? 0 : 1, mission.treatmentTurnSkipped ? 0 : 1) : mission.resources;
    const steps = damaged ? RpgHexTurns.total(resources) : mission.movementChoice ? 0 : Math.max(0, moveBudget - (5 - mission.steps));
    if (save({ ...profile, campaign: { ...profile.campaign, technopark: { ...mission, moveBudget, steps, resources } } })) {
      openTechnopark();
      return;
    }
  }
  scheduleTechnoparkAutoEnd(mission);
  const actions = get("technopark-actions");
  const endTurn = get("technopark-end-turn");
  get("technopark-hex").append(endTurn);
  actions.replaceChildren();
  const checks = get("technopark-checks");
  const sceneChecks = (mission.checks ?? []).slice(mission.sceneCheckStart ?? mission.checks?.length ?? 0);
  checks.hidden = mission.stage === "debrief" || !sceneChecks.length;
  get("technopark-experience-summary").hidden = mission.stage !== "debrief";
  checks.replaceChildren(...sceneChecks.map(text => {
    const row = document.createElement("li");
    row.textContent = text;
    return row;
  }));
  const add = (title, callback, disabled) => actions.append(rosterButton(title, callback, disabled));
  const go = stage => saveTechnopark({ ...mission, stage, note: "", aftermathPhase: undefined });
  const art = get("technopark-art");
  const grid = get("technopark-hex");
  grid.hidden = mission.stage !== "battle";
  get("expedition-inventory").hidden = !grid.hidden;
  if (grid.hidden) renderSharedInventory("expedition-inventory-cells");
  art.hidden = !grid.hidden;
  art.classList.toggle("technopark-npc", mission.stage === "briefing");
  const routeWarning = "Оба тоннеля выглядят относительно безопасными: заметных признаков радиации или другой угрозы нет. Но со стороны технического прохода тянет озоном, и вдали слышится слабый треск электрических разрядов.";
  let text;
  switch (mission.stage) {
    case "briefing":
      art.src = "technopark-dima.jpg";
      text = "У заставы Дима Лось указывает на тоннель. «Охранник ушёл в сторону Технопарка и не вернулся. Дальше развилка. Посмотри оба хода, если понадобится».";
      if (mission.tunnelStudied == null) add(technoparkSkillAction("Изучить маршрут · Знание тоннелей 10", "tunnelLore"), () =>
        recordTechnoparkCheck(mission, "tunnelStudied", "tunnelLore", 10,
          routeWarning, "Разобраться в схеме не удалось."));
      if (mission.note) text += " " + mission.note;
      add("Войти в тоннель", () => go("fork"));
      break;
    case "fork":
      art.src = "technopark-fork.jpg";
      text = "Тоннель раздваивается. Слева слышится шорох. Справа виден технический проход.";
      if (mission.tunnelStudied && !mission.anomalyResolved) text += " " + routeWarning;
      if (mission.tracksExamined) text += " Следы сапог ведут вправо, крысиные следы — влево.";
      if (mission.tracksExamined == null) add(technoparkSkillAction("Осмотреть следы · Внимательность 10", "awareness"), () =>
        recordTechnoparkCheck(mission, "tracksExamined", "awareness", 10, "", "Следы разобрать не удалось."));
      if (mission.note) text += " " + mission.note;
      add("Пойти на шорох", () => mission.ratsCleared ? go("rat-aftermath") : prepareTechnoparkEncounter(mission, "rats"));
      add("Осмотреть технический проход", () => go(mission.anomalyResolved ? "door" : "anomaly"));
      break;
    case "anomaly": {
      art.src = "technopark-anomaly.jpg";
      text = "В техническом проходе вспыхивают электрические дуги. У стены свисает кабель, чуть дальше видна ниша.";
      const canRun = technoparkCanRunFromAnomaly(technoparkSkillActor("athletics"));
      if (canRun) add(technoparkSkillAction("Отбежать · Атлетика 13", "athletics"), () => resolveTechnoparkAnomaly("athletics"));
      else text += " В этой броне не успеть отбежать.";
      add(technoparkSkillAction("Забиться в нишу · Скрытность 13", "stealth"), () => resolveTechnoparkAnomaly("stealth"));
      const skill = technoparkAnomalySkill();
      const skillTitle = skill === "engineering" ? "Инженерия" : "Наука";
      add(technoparkSkillAction("Заземлить аномалию · " + skillTitle + " 14", skill), () => resolveTechnoparkAnomaly("ground"));
      for (const tool of stationToolOptions("repair").slice(0, 1)) {
        add(technoparkSkillAction("Заземлить с ремонтным набором · Инженерия 14 · " + tool.toolCharges + " зар.", "engineering"),
          () => resolveTechnoparkAnomaly("ground", tool.id));
      }
      add("Пережить разряд · спасбросок Ловкости 12", () => resolveTechnoparkAnomaly("save"));
      break;
    }
    case "anomaly-cleared":
      art.src = "technopark-anomaly.jpg";
      text = mission.note;
      add("Продолжить путь", () => go("door"));
      break;
    case "anomaly-aftermath":
    case "corpse":
    case "rat-aftermath":
    case "guard-aftermath": {
      const rats = mission.stage !== "guard-aftermath";
      const anomaly = mission.stage === "anomaly-aftermath";
      const patients = technoparkPatients(mission);
      const flag = rats ? "searched" : "searchedGuard";
      if (anomaly || technoparkAftermathNeedsTreatment(mission, patients)) {
        art.src = anomaly ? "technopark-anomaly.jpg" : "technopark-return-tunnel.webp";
        art.alt = anomaly ? "Тоннель после электрического разряда" : "Тихий участок тоннеля для перевязки";
        text = anomaly ? "Разряды стихли. Здесь можно перевести дух и обработать ожоги." :
          "Бой окончен. Перед обыском можно перевязать раненых.";
        if (mission.medicalNote) text += " " + mission.medicalNote;
        const strength = treatmentStrength(profile.campaign.hero);
        text += " Сила для лечения: " + strength + ".";
        const medicines = availableMedicineIds().map(id => ({ id, count: technoparkSupplyCount(id) })).filter(item => item.count > 0);
        renderExpeditionTreatment(actions, patients.map(patient => ({
          ...patient, key: patient.index, canSpendStrength: strength > 0
        })), medicines, technoparkTreatmentMedic(mission), (id, index) => healAfterTechnoparkFight(id, Number(index)));
        if (anomaly) add("Вернуться в тоннель", () => go("fork"));
        else add("Перейти к обыску", () => saveTechnopark({ ...mission, aftermathPhase: "search" }));
        break;
      }
      art.src = rats ? "technopark-corpse.jpg" : "technopark-service-door.webp";
      art.alt = rats ? "Тело жителя станции в крысиных тоннелях" : "Технический проход рядом с местом боя";
      text = rats ? "Крысы повержены. На полу тело жителя станции. Это не пропавший охранник." :
        "Страж повержен. У двери подсобки стихли шаги. Охранник ждёт, пока ты осмотришь место боя.";
      if (mission[flag]) text += " " + (mission.loot?.[flag] ?? "Осмотр завершён.");
      else add(rats ? "Обыскать тела" : "Обыскать Стража", () => searchTechnoparkLoot(flag));
      add(rats ? "Вернуться к развилке" : "Пойти обратно с охранником", () => go(rats ? "fork" : "rescue"));
      if (rats) add("Тут всё — вернуться на станцию", () => saveTechnopark({
        ...mission, stage: "complete", withdrawn: true
      }, { hero: removeExpeditionHealth(profile.campaign.hero),
        companions: (profile.campaign.companions ?? []).map(removeExpeditionHealth) }));
      else add("Тут всё — вернуться на станцию", () => go("debrief"));
      break;
    }
    case "door":
      art.src = "technopark-service-door.webp";
      text = "Из-за двери с защёлкой слышен голос охранника. Он полез в ответвление за ценностями, дверь захлопнулась. Изнутри до защёлки не дотянуться.";
      if (mission.note) text += " " + mission.note;
      else if ((mission.lockAttempts ?? 0) >= 3) text += " Остаётся выломать дверь. Страж уже услышал шум.";
      if ((mission.lockAttempts ?? 0) < 3 && mission.latchExamined == null) add(technoparkSkillAction("Изучить защёлку · Инженерия 10", "engineering"), () =>
        recordTechnoparkCheck(mission, "latchExamined", "engineering", 10,
          "Ты разобрался в устройстве защёлки. Вскрыть её будет проще.", "Устройство защёлки осталось непонятным."));
      if (mission.latchExamined && !mission.note) text += " Ты знаешь, как устроена защёлка.";
      if ((mission.lockAttempts ?? 0) < 3) add(technoparkSkillAction("Вскрыть защёлку · Воровские умения " +
        (mission.latchExamined ? 12 : 15) + " · попыток осталось " + (3 - (mission.lockAttempts ?? 0)), "thievery"), () => technoparkDoor(mission, "lock"));
      if ((mission.lockAttempts ?? 0) < 3) {
        const picks = stationToolOptions("lockpick");
        for (const tool of picks.filter((item, index) => picks.findIndex(entry => entry.toolBonus === item.toolBonus) === index)) {
          add("Вскрыть · " + tool.title + " · сложность " + (mission.latchExamined ? 12 : 15),
            () => technoparkDoor(mission, "lock", tool.id));
        }
      }
      add("Взломать дверь · Сила 12 · " + profile.campaign.hero.name, () => technoparkDoor(mission, "force"));
      if ((mission.lockAttempts ?? 0) < 3) add("Взорвать дверь · трубная граната", () => technoparkDoor(mission, "grenade"), !technoparkSupplyCount("pipeGrenade"));
      add("Вернуться к развилке", () => go("fork"));
      break;
    case "guard-choice":
    case "guard-encounter": {
      const quiet = mission.stage === "guard-choice";
      art.src = "technopark-rescue-art.png";
      text = quiet ? "Раненый охранник выходит и шепчет: «В тоннеле прячется Страж. Можно обойти его, если не шуметь»." :
        "Охранник жив, но ранен. " + (mission.note || "Страж перекрыл выход.");
      if (mission.guardJoins == null) add(technoparkSkillAction("Убедить охранника помочь · Разговор 12", "speech"), () => recruitTechnoparkGuard(mission));
      else text += mission.guardJoins ? " Охранник берёт Бастард ПП и готов прикрыть тебя." : " Охранник отказывается вступать в бой.";
      if (quiet) add(technoparkSkillAction("Тихо вернуться на станцию · Скрытность 12", "stealth"), () => sneakPastTechnoparkGuard(mission));
      add(quiet ? "Отправиться искать Стража" : "Вступить в бой со Стражем", () => prepareTechnoparkEncounter(mission, "guard"));
      break;
    }
    case "encounter-preview": {
      const enemy = technoparkEnemyProfiles[mission.kind];
      const details = encounterKnowledgeDetails(enemy, mission.knowledgeMargin);
      art.src = details.length ? enemy.image : "technopark-fork.jpg";
      art.alt = details.length ? enemy.name : "Тоннель перед боем";
      text = details.length ? enemy.name + ". " + details.join(" ") :
        "Не удалось вспомнить ничего полезного об этом противнике.";
      add("Вступить в бой", () => technoparkBattle(mission, mission.kind));
      break;
    }
    case "battle":
      text = mission.resourceBattle ? mission.battleTitle : mission.kind === "rats" ? "Стая крыс бросается на героя." : "На шум прибегает Страж.";
      renderTechnoparkHex(mission);
      if (mission.units[technoparkPlayerIndex(mission)]?.hp > 0) {
        if (mission.painPending) renderTechnoparkPainChoice(mission, actions);
        else if (mission.resourceBattle && mission.units[technoparkPlayerIndex(mission)]?.resourceEntangled) renderResourceWebEscape(mission, actions);
        else renderTechnoparkControls(mission, actions);
        if (mission.resourceBattle && !mission.painPending) renderResourceRetreat(mission, actions);
      } else {
        text = "Герой повержен. Союзники продолжают бой.";
        actions.append(get("technopark-end-turn"));
      }
      break;
    case "rescue":
      art.src = "technopark-return-tunnel.webp";
      text = "Вы идёте по тоннелю обратно на Автозаводскую. Охранник держится на ногах, но ему пригодится первая помощь.";
      if (mission.note) text += " " + mission.note;
      if (mission.medicalSuccess == null) {
        add(technoparkSkillAction("Оказать первую помощь · Медицина 10", "medicine"), () => treatTechnoparkGuard(mission));
      } else {
        text += mission.medicalSuccess ? " Ты перевязал рану. Охраннику стало легче идти." :
          " Перевязка не помогла, но охранник может дойти до заставы.";
      }
      add("Вернуться на станцию к Диме", () => go("debrief"));
      break;
    case "debrief": {
      art.src = "technopark-dima.jpg";
      art.classList.add("technopark-npc");
      text = "Вы вернулись на Автозаводскую. Дима Лось принимает доклад: «Живой? Хорошо. Вот твоя награда».";
      text += " Денежная награда: " + formatMoney(technoparkMoneyReward(profile.campaign.hero)) + ".";
      renderTechnoparkExperienceSummary(mission);
      const submit = rosterButton("Сдать задание и вернуться на станцию", collectTechnoparkReward);
      submit.className = "primary technopark-submit";
      actions.append(submit);
      break;
    }
  }
  text=renderTutorialBranches(mission,art,actions,text);
  get("technopark-text").textContent = text;
  if (activeScreen !== "technopark") show("technopark", "technopark-title");
}

function expireFoodSupplements(hero) {
  if (!hero.foodSupplementBonus) return hero;
  const health = Math.max(1, hero.health - hero.foodSupplementBonus);
  return { ...hero, health, currentHealth: Math.min(heroCurrentHealth(hero), health), foodSupplementBonus: undefined };
}

function useFoodSupplements(hero) {
  const { campaign } = profile;
  const roster = stationRoster();
  const index = roster.indexOf(hero);
  const inventory = { ...sharedCampaignInventory() };
  if (index < 0 || !inventory.foodSupplements || hero.dead || hero.foodSupplementBonus ||
    currentStationScene !== "hero" || needsStationRoutine(campaign)) return;
  if (--inventory.foodSupplements === 0) delete inventory.foodSupplements;
  roster[index] = { ...hero, health: (hero.health ?? 120) + 30,
    currentHealth: heroCurrentHealth(hero) + 30, foodSupplementBonus: 30 };
  if (save({ ...profile, campaign: { ...campaign, hero: roster[0], companions: roster.slice(1), inventory } })) renderStationRoster();
}

function drinkMushroomInfusion(hero, id = "mushroomInfusion") {
  const { campaign } = profile;
  const roster = stationRoster();
  const index = roster.indexOf(hero);
  const inventory = { ...sharedCampaignInventory() };
  if (!["mushroomInfusion", "mushroomTea"].includes(id) || index < 0 || !inventory[id] || hero.dead ||
    currentStationScene !== "hero" || needsStationRoutine(campaign)) return;
  if (--inventory[id] === 0) delete inventory[id];
  const health = Math.max(1, (hero.health ?? 120) - 3);
  const removed = Math.min(hero.radiation ?? 0, rollBetween(1, 4) + effectiveHeroAttribute(hero, "strength"));
  const xp = technoparkExperienceAmount(hero, 50);
  roster[index] = clampRadiationHealth({ ...hero, health, currentHealth: heroCurrentHealth(hero),
    radiation: (hero.radiation ?? 0) - removed, experience: (hero.experience ?? 0) + xp });
  if (save({ ...profile, campaign: { ...campaign, hero: roster[0], companions: roster.slice(1), inventory } })) {
    renderStationRoster();
    showNotice(hero.name + " · −" + removed + " РАД · +" + xp + " опыта · −3 к максимуму НР.");
  }
}

function medicalKitCharges(id) {
  return stationItem(id)?.medicineCharges ?? 0;
}

function availableMedicineIds() {
  const ids = new Set([...Object.keys(technoparkMedicines), ...Object.keys(sharedCampaignInventory()),
    ...(profile.campaign.hero.quickEquipment?.slots ?? [])]);
  return [...ids].filter(id => technoparkMedicines[id] || medicalKitCharges(id) || id === "regenerationSalve");
}

const technoparkMedicines = { bandage: [10, 30], sterileBandage: [10, 20], dressingKit: [20, 50], medicKit: [30, 80], doctorKit: [40, 140] };

function technoparkMaxHealth() {
  return expeditionHealthLimit(profile.campaign.hero);
}

function technoparkSupplyCount(id, combat = false) {
  const hero=combat?technoparkActor():profile.campaign.hero;
  const quick = (hero.quickEquipment?.slots ?? []).filter(item => item === id).length;
  if (isQuickThrowingKnife(id)) return !combat || quick ? sharedCampaignInventory()[id] ?? 0 : 0;
  return (combat ? 0 : (sharedCampaignInventory()[id] ?? 0)) + quick;
}

function refillQuickGrenades(hero, inventory) {
  const equipment = hero.quickEquipment;
  if (hero.dead || !equipment?.grenadeRefills) return hero;
  const slots = [...(equipment.slots ?? [])];
  const grenadeRefills = { ...equipment.grenadeRefills };
  let filled = false;
  for (const [index, id] of Object.entries(grenadeRefills)) {
    if (Number(index) >= slots.length || slots[index] || !isQuickGrenade(id) || !(inventory[id] > 0)) continue;
    slots[index] = id;
    if (--inventory[id] === 0) delete inventory[id];
    delete grenadeRefills[index];
    filled = true;
  }
  return filled ? { ...hero, quickEquipment: { ...equipment, slots, grenadeRefills } } : hero;
}

function consumeTechnoparkSupply(id, combat = false) {
  const hero=combat?technoparkActor():profile.campaign.hero;
  const inventory = { ...sharedCampaignInventory() };
  const charges = medicalKitCharges(id);
  const remainder = charges > 1 ? "medicalKit" + (charges - 1) : "";
  if (!combat && inventory[id] > 0) {
    if (--inventory[id] === 0) delete inventory[id];
    if (remainder) inventory[remainder] = (inventory[remainder] ?? 0) + 1;
    return { inventory };
  }
  const slots = [...(hero.quickEquipment?.slots ?? [])];
  const index = slots.indexOf(id);
  if (index < 0) return null;
  slots[index] = remainder;
  const grenadeRefills = combat && isQuickGrenade(id)
    ? { ...hero.quickEquipment?.grenadeRefills, [index]: id } : hero.quickEquipment?.grenadeRefills;
  return { inventory, hero: { ...hero, quickEquipment: { ...hero.quickEquipment, slots, grenadeRefills } } };
}

function battleTreatmentPatients(mission, healerIndex, quickTreatment) {
  const healer = mission.units[healerIndex];
  return mission.units.flatMap((unit, index) => {
    if ((!unit.controlled && !unit.ally && !unit.hero) || !unit.hp ||
        (index !== healerIndex && (!quickTreatment || distance(healer, unit) !== 1))) return [];
    const member = unit.controlled || unit.hero ? technoparkActor({ ...mission, playerUnit: index }) : null;
    const max = unit.maxBattleHealth ?? (member ? expeditionHealthLimit(member) :
      unit.guest ? profile.campaign.guest?.health ?? 120 : 140);
    return unit.hp < max ? [{ index, name: unit.name, hp: unit.hp, max }] : [];
  });
}

function battleTreatmentResult(mission, patient, amount, quickTreatment) {
  const units = structuredClone(mission.units);
  const unit = units[patient.index];
  const healed = Math.min(patient.max - unit.hp, amount);
  unit.hp += healed;
  if (quickTreatment) unit.skipTreatmentTurn = true;
  return { units, healed };
}

function healOnStation(id) {
  const { campaign } = profile;
  const { hero } = campaign;
  const free = id === "regenerationSalve";
  if (needsStationRoutine(campaign) || hero.dead || (!free && !treatmentStrength(hero)) ||
      heroCurrentHealth(hero) >= radiationHealthLimit(hero) || (!free && !technoparkMedicines[id] && !medicalKitCharges(id))) return;
  const changes = consumeTechnoparkSupply(id);
  if (!changes) return;
  const practitioner = stationSkillUsers("medicine")[0]?.hero ?? hero;
  const healed = recoverHealth(hero, medicineRecovery(id, practitioner));
  const nextHero = { ...(free ? changes.hero ?? hero : spendTreatmentStrength(changes.hero ?? hero)), currentHealth: healed };
  if (save({ ...profile, campaign: { ...campaign, ...changes, hero: nextHero } })) openStationScene("home");
}

function technoparkPatients(mission) {
  const { hero, guest } = profile.campaign;
  const patients = [{ index: 0, name: hero.name, hp: mission.hp, max: technoparkMaxHealth() }];
  mission.units?.forEach((unit, index) => {
    if (mission.stage !== "anomaly-aftermath" && (unit.ally||unit.controlled&&!unit.hero) && unit.hp > 0 && (unit.guest || unit.controlled || mission.stage === "guard-aftermath")) {
      patients.push({ index, name: unit.name, hp: unit.hp, max: unit.maxBattleHealth ??
        (unit.guest ? guest?.health ?? 120 : 140) });
    }
  });
  return patients;
}

function technoparkTreatmentMedic(mission) {
  const campaign = profile.campaign;
  const participants = new Set(technoparkMissionMembers(campaign, mission));
  return bestExpeditionMedic(stationRoster().filter(member =>
    participants.has(expeditionMemberKey(campaign, member))));
}

function technoparkAftermathNeedsTreatment(mission, patients) {
  if (!["rat-aftermath", "guard-aftermath"].includes(mission.stage)) return false;
  const searched = mission.stage === "rat-aftermath" ? mission.searched : mission.searchedGuard;
  if (searched) return false;
  return mission.aftermathPhase ? mission.aftermathPhase === "treatment" :
    patients.some(patient => patient.hp > 0 && patient.hp < patient.max);
}

function healAfterTechnoparkFight(id, index = 0) {
  const { hero, technopark: mission } = profile.campaign;
  if (!["corpse", "rat-aftermath", "guard-aftermath", "anomaly-aftermath"].includes(mission.stage)) return;
  const patient = technoparkPatients(mission).find(choice => choice.index === index);
  const free = id === "regenerationSalve";
  if (!patient || patient.hp >= patient.max || (!free && !technoparkMedicines[id] && !medicalKitCharges(id)) || (!free && !treatmentStrength(hero))) return;
  const changes = consumeTechnoparkSupply(id);
  if (!changes) return;
  const medic = technoparkTreatmentMedic(mission);
  if (!medic) return;
  const roll = medicineRecovery(id, medic.hero, true);
  const gain = Math.min(patient.max - patient.hp, roll);
  const hp = patient.hp + gain;
  const units = mission.units?.map((unit, slot) => slot === index ? { ...unit, hp } : unit);
  const treatment = medic.hero.name + " лечит: " + patient.name + " +" + gain + " НР." +
    (free ? " Без расхода Силы." : " Потрачено 1 очко Силы.");
  const anomalyChecks = mission.stage === "anomaly-aftermath" ? [
    ...(mission.checks ?? []),
    patient.name + " применяет «" + stationItem(id).title + "». " +
      treatment + " Здоровье: " + hp + " из " + patient.max + " НР."
  ] : mission.checks;
  saveTechnopark({ ...mission, units, hp: index ? mission.hp : hp, checks: anomalyChecks,
    aftermathPhase: mission.stage === "anomaly-aftermath" ? mission.aftermathPhase : "treatment",
    medicalNote: mission.stage === "anomaly-aftermath" ? "" : treatment },
    { ...changes, hero: free ? changes.hero ?? hero : spendTreatmentStrength(changes.hero ?? hero) });
}

function technoparkWeapons() {
  const hero=technoparkActor();
  const equipped = ["weapon", "secondaryWeapon", ...(profile.campaign?.hexTest?["testWeapon"]:[])].flatMap(slot => {
    const item = stationItem(hero.equipment?.[slot]);
    return item?.hex && !profile.campaign.resourceQuest?.empItems?.includes(item.id) ? [{ ...item, slot }] : [];
  });
  const quickMelee = (hero.quickEquipment?.slots ?? []).flatMap((id, index) => {
    const item = stationItem(id);
    return item?.hex && !item.loading && shopCatalog.melee.some(base => base.id === (item.baseId ?? item.id))
      ? [{ ...item, slot: "quick-melee-" + index }] : [];
  });
  const bayonets = equipped.filter(item => item.bayonet).map(item => ({
    id: item.baseId + "-bayonet", slot: item.slot + "-bayonet", title: "Штык-нож · " + item.title, isBayonet: true,
    hex: { ...item.bayonet, min: item.bayonet.min + 10 * item.quality, max: item.bayonet.max + 10 * item.quality }
  }));
  const weapons = [...equipped, ...quickMelee, ...bayonets];
  if (weapons.some(item => !item.loading)) return weapons;
  return [{ id: "unarmed", slot: "unarmed", title: "Удар без оружия",
    hex: { min: 20, max: 20, reach: 1, strengthMultiplier: 10 } }, ...weapons];
}

function reloadTechnoparkWeapon(item, ammo) {
  const {technopark:mission}=profile.campaign;const hero=technoparkActor();
  if (mission.stage !== "battle" || mission.painPending || technoparkAnimating || !item.loading.types.includes(ammo)) return;
  const next = { ...mission, attack: null };
  if (item.loading.usesMovement) {
    if (!reserveMovement(next, "reload")) return;
  } else {
    if (mission.acted) return;
    if (item.loading.fullTurn && !reserveMovement(next, "reload")) return;
    next.acted = true;
  }
  const loaded = hero.loadedWeapons?.[item.slot];
  const inventory = { ...sharedCampaignInventory() };
  const existing = loaded?.ammo === ammo ? loaded.rounds : 0;
  const count = Math.min(item.loading.capacity - existing, inventory[ammo] ?? 0);
  if (count <= 0) return;
  if (loaded?.ammo !== ammo && loaded?.rounds > 0) {
    inventory[loaded.ammo] = (inventory[loaded.ammo] ?? 0) + loaded.rounds;
  }
  inventory[ammo] -= count;
  if (!inventory[ammo]) delete inventory[ammo];
  const chosen = stationItem(ammo);
  saveTechnopark({ ...next,
    aimTarget: chosen.bodyOnly ? "body" : mission.aimTarget,
    combatNote: "Заряжено: " + chosen.title + " ×" + count + "." }, {
    inventory, hero: { ...hero, loadedWeapons: { ...hero.loadedWeapons, [item.slot]: { ammo, rounds: existing + count } } }
  });
}

function technoparkCellCenter(q, r) {
  const width=300/W,top=H===5?40.3:W===8?100:70;return [16+(q+r/2)*width,top+r*width*.66];
}

async function playTechnoparkShots(mission,{from,to,outcomes,targetIndex,aimPart,piercing,targetIndices,aimParts}){
 const arena=get('technopark-grid');technoparkAnimating=true;clearTimeout(technoparkAutoEndTimer);
 const [x,y]=technoparkCellCenter(from.q,from.r),delay=profile.settings.reduceMotion?20:1500/Math.max(1,outcomes.length);
 try{for(const [index,outcome] of outcomes.entries()){if(activeScreen!=='technopark')break;const target=targetIndices?.[index]??targetIndex,position=targetIndices?mission.units[target]:to,[tx,ty]=technoparkCellCenter(position.q,position.r);const hit=outcome!=='промах',line=document.createElementNS(arena.namespaceURI,'line');for(const [key,value]of Object.entries({x1:x,y1:y-18,x2:tx,y2:ty-10}))line.setAttribute(key,value);line.setAttribute('class',hit?'hex-shot-hit':'hex-shot-miss');arena.append(line);setTimeout(()=>line.remove(),100);technoparkFeedback(arena,mission.units[target],target,{hit,damage:hit?Number(outcome):0,aimPart:aimParts?.[index]??aimPart,piercing});await new Promise(resolve=>setTimeout(resolve,delay));}}
 finally{technoparkAnimating=false;if(activeScreen==='technopark')displaySavedTechnopark(mission);}
}

async function playTechnoparkEnemyFrames(mission, frames) {
  technoparkAnimating = true;
  const reduced = profile.settings.reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = ms => new Promise(resolve => setTimeout(resolve, reduced ? Math.min(ms, 40) : ms));
  const controls = get("technopark-actions");
  controls.hidden = true;
  get("technopark-art").hidden = true;
  get("technopark-hex").hidden = false;
  get("expedition-inventory").hidden = true;
  get("technopark-end-turn").disabled = true;
  try {
    for (const frame of frames) {
      if (activeScreen !== "technopark") break;
      renderTechnoparkHex({ ...mission,fireZones:frame.blast?.newFireId?(mission.fireZones??[]).filter(fire=>fire.id!==frame.blast.newFireId):mission.fireZones, units: frame.units, activeUnit: frame.actor,
        combatNote: frame.note ?? "",runActor:frame.runActor });
      if(frame.fireDamage){const arena=get('technopark-grid');for(const result of frame.fireDamage)technoparkFeedback(arena,frame.units[result.target],result.target,{...result,kind:'blast',bigExplosion:result.color==='red'});await delay(1500);}
      else if(frame.recovery){const arena=get("technopark-grid"),unit=frame.units[frame.recovery.target];technoparkFeedback(arena,unit,frame.recovery.target,{kind:"heal",damage:frame.recovery.amount});await delay(1500);}
      else if (frame.blast) {
        const arena = get("technopark-grid");
        const [x, y] = technoparkCellCenter(frame.blast.q, frame.blast.r);
        const [ax,ay]=technoparkCellCenter(frame.blast.scatter?.aim.q??frame.blast.q,frame.blast.scatter?.aim.r??frame.blast.r);
        const [sx,sy]=technoparkCellCenter(frame.blast.source?.q??frame.units[frame.actor].q,frame.blast.source?.r??frame.units[frame.actor].r),arc=document.createElementNS(arena.namespaceURI,'path');arc.setAttribute('d',frame.blast.isFlame?'M '+sx+' '+(sy-20)+' L '+x+' '+y:'M '+sx+' '+(sy-20)+' Q '+((sx+ax)/2)+' '+(Math.min(sy,ay)-65)+' '+ax+' '+ay);arc.setAttribute('class','hex-grenade-arc');if(frame.blast.isFlame)arc.style.stroke='#ffb753';arena.append(arc);const drop=frame.blast.isFlame?null:technoparkGrenadeDot(arena,arc.getAttribute('d'),reduced?40:650);await delay(frame.blast.isFlame?300:650);drop?.();arc.remove();
        if(frame.blast.scatter?.path.length){const bounce=document.createElementNS(arena.namespaceURI,'path');bounce.setAttribute('d','M '+ax+' '+ay+' Q '+((ax+x)/2)+' '+(Math.min(ay,y)-15)+' '+x+' '+y);bounce.setAttribute('class','hex-grenade-arc');bounce.style.stroke='#ffd36b';arena.append(bounce);const drop=technoparkGrenadeDot(arena,bounce.getAttribute('d'),reduced?40:400);await delay(400);drop();bounce.remove();}
        if(frame.blast.newFireId)renderTechnoparkHex({...mission,units:frame.units,activeUnit:frame.actor,combatNote:frame.note??''});
        const flash=document.createElementNS(arena.namespaceURI,'rect');flash.setAttribute('x','0');flash.setAttribute('y','0');flash.setAttribute('width','322');flash.setAttribute('height','400');flash.setAttribute('class','hex-scene-blast');arena.append(flash);setTimeout(()=>flash.remove(),450);
        for(const result of frame.blast.results??[])technoparkFeedback(arena,frame.units[result.target],result.target,{...result,kind:'blast',bigExplosion:frame.blast.bigExplosion});
        const ring = document.createElementNS(arena.namespaceURI, "ellipse");
        ring.setAttribute("cx", x);
        ring.setAttribute("cy", y);
        ring.setAttribute("rx", "35");
        ring.setAttribute("ry", "15");
        ring.setAttribute("class", "hex-blast-flash");
        arena.append(ring);
        await delay(1500);ring.remove();
      } else if (frame.pain) {
        const arena = get("technopark-grid");
        const victim = frame.units[frame.pain.target];
        const [x, y] = technoparkCellCenter(victim.q, victim.r);
        const popup = document.createElementNS(arena.namespaceURI, "text");
        popup.setAttribute("class", "hex-run-popup");
        popup.setAttribute("x", x);
        popup.setAttribute("y", y - 47);
        popup.textContent = frame.pain.title;
        arena.append(popup);
        await delay(700);
      } else if (frame.reactionShot) {
        const arena = get("technopark-grid");
        const { target, hit } = frame.reactionShot;
        const victim = frame.units[target];
        const shooter = frame.units[frame.actor];
        const [x, y] = technoparkCellCenter(shooter.q, shooter.r);
        const [tx, ty] = technoparkCellCenter(victim.q, victim.r);
        const line = document.createElementNS(arena.namespaceURI, "line");
        for (const [name, value] of Object.entries({ x1: x, y1: y - 18, x2: tx, y2: ty - 10 })) line.setAttribute(name, value);
        line.setAttribute("class", hit ? "hex-shot-hit" : "hex-shot-miss");
        arena.append(line);
        technoparkFeedback(arena, victim, target, frame.reactionShot);
        await delay(120);
        line.remove();
        await delay(330);
      } else if (frame.attack) {
        const { target, hit } = frame.attack;
        const actor = frame.units[frame.actor];
        const victim = frame.units[target];
        const [x, y] = technoparkCellCenter(actor.q, actor.r);
        const [tx, ty] = technoparkCellCenter(victim.q, victim.r);
        const arena = get("technopark-grid");
        const sprite = arena.querySelector('[data-hex-sprite="' + frame.actor + '"]');
        if (sprite && !reduced) {
          const motion = document.createElementNS(arena.namespaceURI, "animateTransform");
          motion.setAttribute("attributeName", "transform");
          motion.setAttribute("type", "translate");
          motion.setAttribute("values", "0 0;" + (tx - x) + " " + (ty - y) + ";0 0");
          motion.setAttribute("dur", "0.38s");
          motion.setAttribute("begin", "indefinite");
          sprite.append(motion);
          motion.beginElement?.();
        }
        await delay(165);
        if (hit && activeScreen === "technopark") {
          arena.querySelector('[data-hex-sprite="' + target + '"]')?.classList.add("hex-impact-flash");
        }
        technoparkFeedback(arena,victim,target,frame.attack);
        await delay(1500);
      } else {
        await delay(frame.delay);
      }
    }
    if (mission.stage !== "battle" && activeScreen === "technopark") await delay(220);
  } finally {
    technoparkAnimating = false;
    controls.hidden = false;
    get("technopark-end-turn").disabled = false;
    if (activeScreen === "technopark") displaySavedTechnopark(mission);
  }
}

const technoparkFighterArt = {
  male: { light: "fighter-male-light.webp", medium: "fighter-male-medium.webp", heavy: "fighter-male-heavy.webp" },
  female: { light: "fighter-female-light.webp", medium: "fighter-female-medium.webp", heavy: "fighter-female-heavy.webp" }
};

function technoparkFighterSprite(unit, mission) {
  const { campaign } = profile;
  const member = unit.hero ? campaign.hero :
    (campaign.companions ?? []).find(hero => unit.memberId && hero.id === unit.memberId);
  if (!member) return "fighter-legacy-smg.png";
  const armor = stationItem(member.equipment?.armor)?.armorClass;
  const tier = armor === "heavy" || armor === "superheavy" ? "heavy" : armor === "medium" ? "medium" : "light";
  const gender = member.gender === "female" ? "female" : "male";
  if (tier === "light" && gender === "male") {
    const equipped = member.equipment ?? {};
    const slot = unit.hero ? mission.weaponSlot ?? mission.attack : unit.weaponSlot;
    const weapon = stationItem(equipped[slot] ?? equipped.weapon ?? equipped.secondaryWeapon);
    const ammo = weapon?.loading?.types ?? [];
    if (ammo.includes("shotgunAmmo")) return "fighter-legacy-shotgun.png";
    if (["bastard", "ppsh"].includes(weapon?.id)) return "fighter-legacy-smg.png";
    if (weapon?.id === "crowbar") return "technopark-hero-sprite.png";
  }
  return technoparkFighterArt[gender][tier];
}

function heavyAreaCells(source, target, cone) {
  if (!cone) return StationHexRules.hexLine(source, target);
  const directions = [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  const [a,b] = [0,1,2,3,4,5].map(i => [directions[i], directions[(i+1)%6]])
    .sort((x,y) => score(y) - score(x))[0];
  function score([u,v]) {
    const q = u[0]+v[0], r = u[1]+v[1];
    return 2*q*(target.q-source.q)+2*r*(target.r-source.r)+q*(target.r-source.r)+r*(target.q-source.q);
  }
  return [0,1,2].flatMap(row => Array.from({length:row+1}, (_,i) =>
    ({q:target.q+i*a[0]+(row-i)*b[0],r:target.r+i*a[1]+(row-i)*b[1]})));
}

function renderTechnoparkHex(mission) {
  configureRpgHexArena(mission);
  observeTechnoparkDeaths(mission);
  const outerArena=get('technopark-grid');let arena=outerArena.querySelector('#rpg-hex-scene');
  if(!arena){arena=document.createElementNS(outerArena.namespaceURI,'g');arena.id='rpg-hex-scene';outerArena.replaceChildren(arena);}technoparkEffects(outerArena);
  const hero=mission.units[technoparkPlayerIndex(mission)];
  const enemies = mission.units.filter(unit => !unit.hero && !unit.ally && !unit.controlled);

  arena.replaceChildren();
  const height=Math.ceil(technoparkCellCenter(-Math.floor((H-1)/2),H-1)[1]+300/W*.44+7);outerArena.setAttribute('viewBox','0 0 322 '+height);
  const order = mission.order ?? mission.units.map((_, index) => index);
  const active = mission.activeUnit ?? technoparkPlayerIndex(mission);
  const playerIndex = order.indexOf(active);
  const turns = [...order.slice(playerIndex), ...order.slice(0, playerIndex)];
  get("technopark-initiative").replaceChildren(...turns.filter(index => mission.units[index].hp > 0).map(index => {
    const chip = document.createElement("li");
    chip.textContent = mission.units[index].hero ? "Ты" : mission.units[index].name;
    if (index === active) chip.setAttribute("aria-current", "step");
    return chip;
  }));
  const svg = name => document.createElementNS("http://www.w3.org/2000/svg", name);
  const unitLabels = svg("g");
  unitLabels.setAttribute("pointer-events", "none");
  const background = svg("image");
  background.setAttribute("href", mission.arenaImage ?? (mission.kind === "rats" ? "technopark-arena-dry.webp" : "technopark-arena-wet.webp"));
  background.setAttribute("x", "0");
  background.setAttribute("y", "0");
  background.setAttribute("width", "322");
  background.setAttribute("height",String(height));
  background.setAttribute("preserveAspectRatio", "none");
  arena.append(background);
  const smoke = technoparkSmokeKeys(mission);
  const movementRoutes = !mission.attack && !mission.painPending && !mission.treatmentTurnSkipped && mission.steps > 0
    ? paths(hero, mission.units, technoparkBlocked(mission)) : null;
  for (let r = 0; r < H; r++) for (let col = 0; col < W; col++) {
    const q = col - Math.floor(r / 2);
    const [x, y] = technoparkCellCenter(q, r);
    const cell = svg("polygon");
    cell.setAttribute("points", Array.from({ length: 6 }, (_, index) => {
      const angle = (60 * index + 30) * Math.PI / 180;
      return [x + (300/W)/Math.sqrt(3) * Math.cos(angle), y + (300/W)*.44 * Math.sin(angle)].join(",");
    }).join(" "));
    const unit = mission.units.find(entry => entry.hp > 0 && entry.q === q && entry.r === r);
    const preview=Boolean(mission.flameTarget&&heavyAreaCells(hero,mission.flameTarget,technoparkWeapons().find(item=>item.slot===mission.attack)?.hex.cone).some(point=>point.q===q&&point.r===r)||mission.grenadeTarget&&StationHexRules.blastCells(stationItem(mission.attack?.slice(8))?.baseId??stationItem(mission.attack?.slice(8))?.id??mission.attack?.slice(8),mission.units[technoparkPlayerIndex(mission)],mission.grenadeTarget,stationItem(mission.attack?.slice(8))?.hex?.radius).some(point=>point.q===q&&point.r===r));
    if(HexFireZones.at(mission,{q,r})){cell.style.fill='#d32927aa';cell.classList.add('hex-burning-cell');}
    if(preview){cell.style.fill='#d77946aa';cell.style.animation='none';}
    cell.classList.add(unit?.hero || unit?.ally || unit?.controlled ? "hex-hero" : unit ? "hex-enemy" : "hex-ground");
    const route = movementRoutes?.get(key(q, r));
    if (!unit && route?.length && route.length <= mission.steps && !preview && !HexFireZones.at(mission, { q, r })) {
      cell.style.fill = "#7fc58946";
    }
    const obstacle=mission.obstacles?.find(point=>point.q===q&&point.r===r);if(obstacle){cell.style.fill='#4d5342';cell.style.stroke='#a69d76';}else cell.onclick=()=>technoparkHexAction(q,r);
    if(HexFireZones.at(mission,{q,r})&&!preview)cell.style.fill='#d32927cc';
    arena.append(cell);
    if(obstacle){const art=svg('path');art.setAttribute('d','M '+(x-8)+' '+(y-3)+' l 8 -6 9 5 -8 6 Z m -8 -5 v -10 l 8 6 v 10 m 0 -10 9 -6 v 10 l -9 6');art.setAttribute('fill',obstacle.kind==='bags'?'#9a9677':'#74684e');art.setAttribute('stroke','#292e24');art.setAttribute('stroke-width','.7');art.setAttribute('pointer-events','none');arena.append(art);}
    if (unit) {
      const index = mission.units.indexOf(unit);
      const spriteGroup = svg("g");
      spriteGroup.dataset.hexSprite = String(index);
      spriteGroup.setAttribute("pointer-events", "none");
      if (index === active) spriteGroup.classList.add(unit.hero || unit.ally ? "hex-active-hero" : "hex-active-enemy");
      const sprite = svg("image");
      const friendly = unit.hero || unit.ally || unit.controlled;
      const small = mission.kind === "rats" && !friendly;
      const asset = unit.sprite ?? (friendly ? technoparkFighterSprite(unit, mission) :
        small ? "technopark-rat-sprite.png" : "technopark-guard-sprite.png");
      sprite.setAttribute("href", asset);
      sprite.setAttribute("x", x - 19);
      sprite.setAttribute("y", y - (small ? 18 : 46));
      sprite.setAttribute("width", "38");
      sprite.setAttribute("height", small ? "25" : "53");
      sprite.setAttribute("preserveAspectRatio", "xMidYMax meet");
      sprite.setAttribute("pointer-events", "none");
      const legacyFighter = friendly && asset.endsWith(".png");
      const facing = unit.facing ?? 1;
      if (legacyFighter ? facing === 1 : facing === -1) sprite.setAttribute("transform", "translate(" + 2*x + " 0) scale(-1 1)");
      if(preview&&friendly)spriteGroup.classList.add("hex-grenade-danger");
      if(HexFireZones.burning(mission,index))spriteGroup.classList.add('hex-burning-unit');
      spriteGroup.append(sprite);
      const member = unit.hero ? profile.campaign.hero :
        (profile.campaign.companions ?? []).find(hero => hero.id === unit.memberId);
      const max = unit.maxBattleHealth ?? (unit.hero ? technoparkMaxHealth() : member?.health ??
        (unit.guest ? profile.campaign.guest?.health ?? 120 : unit.ally ? 140 : technoparkEnemyProfiles[mission.kind]?.hp ?? unit.hp));
      const barY = Math.max(2, y - (small ? 20 : 49));
      const lostToRadiation = member ? Math.max(0, Math.min(10 * (member.radiation ?? 0), (member.health ?? 120) - 1)) : 0;
      const barMax = Math.max(1, max + lostToRadiation);
      for (const [width, fill, offset = 0] of [[22, "#141b15"],
        [22 * lostToRadiation / barMax, "#d3b45e", 22 * max / barMax],
        [22 * Math.min(max, unit.hp) / barMax, friendly ? "#a9d784" : "#ed8273"]]) {
        const bar = svg("rect");
        bar.setAttribute("x", x - 11 + offset);
        bar.setAttribute("y", barY);
        bar.setAttribute("width", width);
        bar.setAttribute("height", "2.5");
        bar.setAttribute("fill", fill);
        unitLabels.append(bar);
      }
      arena.append(spriteGroup);
      const label = svg("text");
      label.setAttribute("x", x);
      label.setAttribute("y", y + 14);
      label.setAttribute("pointer-events", "none");
      label.textContent=(unit.hero?'Ты':unit.name)+(friendly ? " · " + unit.hp + "/" + max + " НР" : "")+
        (HexFireZones.burning(mission,index)?' · Горит':'');
      unitLabels.append(label);
      if (mission.runActor === index) {
        const popup = svg("text");
        popup.setAttribute("class", "hex-run-popup");
        popup.setAttribute("x", x);
        popup.setAttribute("y", y - (mission.kind === "rats" ? 22 : 49));
        popup.textContent = "бег";
        unitLabels.append(popup);
      }
    }
  }
  arena.append(unitLabels);
  get("technopark-combat-log").textContent = "Раунд " + (mission.round ?? 1) + " · НР: " + hero.hp + " · шагов: " + mission.steps + "/" + ((mission.moveBudget ?? heroHexMovement(profile.campaign.hero)) +
      (mission.movementChoice === "run" ? technoparkRunSteps : 0)) +
    " · " + enemies.filter(enemy => enemy.hp > 0).map(enemy => enemy.name + " " + enemy.hp + " НР").join(" · ") +
    (mission.combatNote ? " · " + mission.combatNote : "");
}

const technoparkRunSteps = 4;

function runTechnoparkHero(mission){if(mission!==profile.campaign.technopark||mission.stage!=='battle'||mission.acted)return;saveTechnopark({...mission,turnOperation:'run',attack:null,combatNote:'Бег · +'+(mission.moveBudget??heroHexMovement(technoparkActor()))+' клетки.'});}

function technoparkPainCheck(damage, remainingHp, maxHp, hero, roll = rollBetween) {
  if (remainingHp <= 0 || damage * 10 <= maxHp) return null;
  const dc = 5 + Math.round(damage / 20);
  const die = roll(1, 20);
  const bonus = (hero.attributes?.perception ?? 0) + (hero.legend === "ussr" ? 2 : 0) -
    expeditionWoundPenalty(hero, { hp: remainingHp, maxBattleHealth: maxHp });
  const total = die + bonus;
  const passed = total >= dc;
  const title = passed ? "Сила воли" : "Больно";
  return { passed, title, note: title + " · Восприятие: " + die + " + " + bonus + " = " + total + " · сложность " + dc };
}

function painAttributeAvailable(hero, attribute) {
  return effectiveHeroAttribute(hero, attribute) > (hero.spentAttributes?.[attribute] ?? 0);
}

function enduranceHealingPlan(hero) {
  const greater = hasAnyPerk(hero, "assault-36", "heavy-tank-27");
  const basic = hasAnyPerk(hero, "assault-32", "heavy-tank-23");
  const strength = hero.attributes?.strength ?? 0;
  return { uses: greater ? 2 : Number(basic), health: greater ? (8 + 2 * strength) * 10 : (4 + strength) * 10 };
}

function addTechnoparkEnduranceButton(mission, actions) {
  const index = technoparkPlayerIndex(mission);
  const unit = mission.units[index];
  const hero = technoparkActor(mission);
  const plan = enduranceHealingPlan(hero);
  const max = unit.maxBattleHealth ?? expeditionHealthLimit(hero);
  const left = plan.uses - (unit.enduranceHeals ?? 0);
  if (!plan.uses) return;
  const button = rosterButton("Живучий · 1 Сила · " + left + " осталось", () => {
    if (profile.campaign.technopark !== mission || technoparkAnimating || !unit.hp || left <= 0 ||
      !treatmentStrength(hero) || (unit.hp >= max && !mission.painPending)) return;
    const gain = Math.min(plan.health, Math.max(0, max - unit.hp));
    const units = mission.units.map((entry, slot) => slot === index ? { ...entry,
      hp: entry.hp + gain, enduranceHeals: (entry.enduranceHeals ?? 0) + 1, painTolerated: true } : entry);
    saveTechnopark({ ...mission, units, painPending: false,
      combatNote: hero.name + " · Живучий · +" + gain + " НР. Боль не мешает в этот ход." },
      { hero: spendTreatmentStrength(hero) });
  }, !unit.hp || left <= 0 || !treatmentStrength(hero) || (unit.hp >= max && !mission.painPending));
  actions.append(button);
}

function movementPerkOptions(mission, hero) {
  if (mission.treatmentTurnSkipped) return [];
  const index = technoparkPlayerIndex(mission);
  const used = mission.units[index]?.perkActions ?? {};
  const rank = [11, 9, 7, 5, 3].find(level => {
    const row = (level - 3) / 2;
    return hasAnyPerk(hero, "assault-" + (11 + row), "heavy-tank-" + (17 + row));
  }) ?? 0;
  const choices = [];
  if (rank >= 3 && !used.full && !used.move) choices.push(["move", "Дополнительное перемещение", false]);
  if (rank >= 5 && !used.full && !used.main) choices.push(["main", "Дополнительное основное действие", false]);
  if (rank >= 9 && !used.full && !used.main && !used.move) {
    choices.push(["full", "Дополнительный полный ход", false]);
    if (rank >= 11 && !mission.units[index].freeMovementTurnUsed) choices.push(["full", "Дополнительный полный ход бесплатно", true]);
  }
  return choices;
}

function addMovementPerkButtons(mission, hero, button) {
  for (const [kind, title, free] of movementPerkOptions(mission, hero)) {
    for (const attribute of free ? [null] : ["strength", "perception"]) {
      const label = title + (attribute ? " · 1 " + (attribute === "strength" ? "Сила" : "Воля") : "");
      const allowed = () => (!attribute || painAttributeAvailable(hero, attribute)) &&
        RpgHexTurns.grantAction(structuredClone(technoparkTurnState(mission)), kind);
      button(label, () => {
        if (profile.campaign.technopark !== mission || technoparkAnimating || !allowed()) return;
        const index = technoparkPlayerIndex(mission);
        const units = mission.units.map((unit, slot) => slot === index ? { ...unit,
          perkActions: { ...unit.perkActions, [kind]: true }, freeMovementTurnUsed: unit.freeMovementTurnUsed || free } : unit);
        const changes = attribute ? { hero: { ...hero, spentAttributes: { ...hero.spentAttributes,
          [attribute]: (hero.spentAttributes?.[attribute] ?? 0) + 1 } } } : {};
        saveTechnopark({ ...mission, units, grantActionKind: kind, attack: null, combatNote: label }, changes);
      }, !allowed());
    }
  }
}

function renderTechnoparkPainChoice(mission, actions) {
  const hero=technoparkActor();
  const note = document.createElement("p");
  note.textContent = mission.painNote ?? "Больно. Потрать Волю или пропусти ход.";
  actions.append(note);
  const options = [["perception", "Потратить 1 Волю"]];
  if (heroPerks(hero).some(id => id === "engineer-27" || id === "heavy-tank-13")) {
    options.push(["strength", "Каменная стена · потратить 1 Силу"]);
  }
  for (const [attribute, label] of options) {
    actions.append(rosterButton(label, () => {
      if (profile.campaign.technopark !== mission || !painAttributeAvailable(technoparkActor(), attribute)) return;
      const spentAttributes = { ...hero.spentAttributes, [attribute]: (hero.spentAttributes?.[attribute] ?? 0) + 1 };
      saveTechnopark({ ...mission, painPending: false, combatNote: "Герой преодолел боль." },
        { hero: { ...hero, spentAttributes } });
    }, !painAttributeAvailable(hero, attribute)));
  }
  addTechnoparkEnduranceButton(mission, actions);
  addTechnoparkAutoStimulator(mission, actions);
  actions.append(rosterButton("Пропустить ход", () => endTechnoparkTurn(true)));
}

function precisionRank(hero) {
  return [11, 9, 7, 5, 3, 1].find(rank => {
    const index = (rank - 1) / 2;
    return hasAnyPerk(hero, "hunter-" + (10 + index), "saboteur-" + (34 + index));
  }) ?? 0;
}

function technoparkWeaponRange(hero, item) {
  if (!item.loading || item.hex.flame) return item.hex.range;
  const rank = precisionRank(hero);
  return item.hex.range + Number(rank >= 5) + Number(rank >= 11);
}

function technoparkRangePenalty(hero, item, cells, lighting) {
  if (!item.loading) return { zone: 0, penalty: 0 };
  const result = rangePenalty(cells, technoparkWeaponRange(hero, item), lighting);
  return { ...result, penalty: hasAnyPerk(hero, "hunter-26", "engineer-32")
    ? Math.max(result.zone * 5, result.penalty - result.zone * 5) : result.penalty };
}

function takeTechnoparkPrecision(mission) {
  if (technoparkAnimating || profile.campaign.technopark !== mission || mission.stage !== "battle" || mission.painPending) return;
  const hero = technoparkActor(mission);
  const index = technoparkPlayerIndex(mission);
  const rank = precisionRank(hero);
  if (!rank || !painAttributeAvailable(hero, "agility") || mission.units[index].precisionBonus) return;
  const bonus = rank >= 7 ? 20 : 15;
  const units = mission.units.map((unit, slot) => slot === index ? { ...unit, precisionBonus: bonus } : unit);
  saveTechnopark({ ...mission, units, combatNote: "Точность · +" + bonus + " п.п. до конца хода." },
    { hero: { ...hero, spentAttributes: { ...hero.spentAttributes,
      agility: (hero.spentAttributes?.agility ?? 0) + 1 } } });
}

function technoparkAreaDodge(member, options, grenade = false, unit) {
  const reactionBonus = hasAnyPerk(member, "assault-20", "saboteur-21") ? 3 : 0;
  const huntingBonus = grenade && hasAnyPerk(member, "hunter-7") ? 2 : 0;
  const helmetBonus = member ? heroSheetCombatStats(member).areaSaveBonus : 0;
  const wound = member ? expeditionWoundPenalty(member, unit) : 0;
  const result = StationHexRules.areaDodge({ ...options, agility: options.agility + reactionBonus + huntingBonus + helmetBonus - wound });
  if (hasAnyPerk(member, "assault-21", "saboteur-22")) result.damage = Math.round(result.damage / 2);
  return result;
}

function takeTechnoparkDefensiveStance(mission, spendAgility = false) {
  if (technoparkAnimating || profile.campaign.technopark !== mission || mission.stage !== "battle" || mission.painPending) return;
  const hero = technoparkActor(mission);
  const index = technoparkPlayerIndex(mission);
  const unit = mission.units[index];
  if (!unit?.hp || unit.defensiveStance || !(hasSharedPassive(hero, "dodge1") || hasSharedPassive(hero, "dodge9"))) return;
  const next = { ...mission, attack: null };
  let changes = {};
  if (spendAgility) {
    if (!hasSharedPassive(hero, "dodge3") || !painAttributeAvailable(hero, "agility")) return;
    changes = { hero: { ...hero, spentAttributes: { ...hero.spentAttributes,
      agility: (hero.spentAttributes?.agility ?? 0) + 1 } } };
  } else if (!reserveMovement(next, "defensive-stance")) return;
  const bonus = hasSharedPassive(hero, "dodge9") ? 20 : 15;
  next.units = mission.units.map((entry, slot) => slot === index ? { ...entry, defensiveStance: bonus } : entry);
  next.combatNote = hero.name + " · защитная стойка: +" + bonus + " п.п. уклонения до следующего хода.";
  saveTechnopark(next, changes);
}

function useTechnoparkAutoStimulator(mission) {
  if (technoparkAnimating || profile.campaign.technopark !== mission || mission.stage !== "battle") return;
  const hero = technoparkActor(mission);
  const index = technoparkPlayerIndex(mission);
  const unit = mission.units[index];
  const period = profile.campaign.goodsStock?.period ?? Math.floor(campaignCalendar(profile.campaign).elapsedDays / 14);
  const maximum = unit?.maxBattleHealth ?? expeditionHealthLimit(hero);
  if (!stationItem(hero.equipment?.armor)?.craftEffects?.includes("autoStimulator") ||
    hero.autoStimulatorPeriod === period || !unit?.hp || unit.hp >= maximum || !treatmentStrength(hero)) return;
  const amount = Math.min(maximum - unit.hp, rollBetween(20, 100) + 10 * effectiveHeroAttribute(hero, "strength"));
  const units = mission.units.map((member, slot) => slot === index ? { ...member, hp: member.hp + amount } : member);
  const note = hero.name + " · автостимулятор: +" + amount + " НР, потрачена 1 Сила.";
  saveTechnopark({ ...mission, units, combatNote: note,
    enemyFrames: [{ actor: index, units, note, recovery: { target: index, amount } }] },
  { hero: { ...spendTreatmentStrength(hero), autoStimulatorPeriod: period } });
}

function addTechnoparkAutoStimulator(mission, actions) {
  const hero = technoparkActor(mission);
  if (!stationItem(hero.equipment?.armor)?.craftEffects?.includes("autoStimulator")) return;
  const index = technoparkPlayerIndex(mission);
  const unit = mission.units[index];
  const period = profile.campaign.goodsStock?.period ?? Math.floor(campaignCalendar(profile.campaign).elapsedDays / 14);
  const charged = hero.autoStimulatorPeriod !== period;
  actions.append(rosterButton(charged ? "Применить автостимулятор · 1 Сила" : "Автостимулятор · до следующего цикла",
    () => useTechnoparkAutoStimulator(mission), !charged || !unit?.hp || !treatmentStrength(hero) ||
    unit.hp >= (unit.maxBattleHealth ?? expeditionHealthLimit(hero))));
}

const sniperAimCap = 20;

function technoparkSmokeKeys(mission) {
  return new Set((mission.smokeZones ?? []).filter(zone => (mission.round ?? 1) < zone.expiresRound)
    .flatMap(zone => zone.cells.map(cell => key(cell.q, cell.r))));
}

function technoparkSmokePenalty(mission, source, target) {
  const smoke = technoparkSmokeKeys(mission);
  return 5 * [source, ...StationHexRules.hexLine(source, target)]
    .filter(cell => smoke.has(key(cell.q, cell.r))).length;
}

function prepareTechnoparkSniperShot(mission, weapon) {
  if (technoparkAnimating || profile.campaign.technopark !== mission || mission.stage !== "battle" ||
    mission.acted || mission.painPending || !weapon.craftEffects?.includes("scope")) return;
  const next = { ...mission, acted: true, attack: null };
  if (!reserveMovement(next, "sniper-aim")) return;
  const index = technoparkPlayerIndex(mission);
  const old = mission.units[index].sniperAim;
  const previous = old?.slot === weapon.slot && old.itemId === weapon.id ? old.bonus : 0;
  if (previous >= sniperAimCap) return;
  const bonus = Math.min(sniperAimCap, previous + (precisionRank(technoparkActor(mission)) ? 20 : 15));
  next.units = mission.units.map((unit, slot) => slot === index ? { ...unit,
    sniperAim: { slot: weapon.slot, itemId: weapon.id, bonus, ready: false } } : unit);
  next.combatNote = "Снайперский выстрел · накоплено +" + bonus + " п.п. Стрелять можно со следующего хода.";
  saveTechnopark(next);
}

function renderTechnoparkControls(mission, actions) {
  const weapons = technoparkWeapons();
  const weapon = weapons.find(item => item.slot === (mission.weaponSlot ?? mission.attack)) ?? weapons[0];
  const previous = technoparkActor();
  const load = previous.loadedWeapons?.[weapon.slot];
  const loadedAmmo = stationItem(load?.ammo);
  const settings = document.createElement("div");
  settings.className = "hex-control-settings";
  const buttons = document.createElement("div");
  buttons.className = "hex-control-buttons";
  const change = patch => saveTechnopark({ ...mission, ...patch,grenadeTarget:patch.attack!==undefined||patch.weaponSlot!==undefined?null:mission.grenadeTarget,flameTarget:patch.attack!==undefined||patch.weaponSlot!==undefined?null:mission.flameTarget });
  const button = (label, callback, disabled, active = false) => {
    const control = rosterButton(label, callback, disabled);
    if (active) control.setAttribute("aria-pressed", "true");
    control.dataset.hexAction=label;
    buttons.append(control);
    return control;
  };
  function choice(title, entries, value, onChange, disabled = false) {
    const label = document.createElement("label");
    label.append(title);
    const select = document.createElement("select");
    select.replaceChildren(...entries.map(([key, text]) => new Option(text, key)));
    select.value = value;
    select.disabled = disabled;
    if (onChange) select.onchange = () => onChange(select.value);
    label.append(select);
    settings.append(label);
    return select;
  }
  choice("Оружие", weapons.map(item => [
    item.slot, item.title + (item.loading ? " · " + (previous.loadedWeapons?.[item.slot]?.rounds ?? 0) +
      "/" + item.loading.capacity + " · " + item.hex.range + " кл." : "")
  ]), weapon.slot, slot => change({ weaponSlot: slot, attack: null, fireMode: "single", aimTarget: "body" }), mission.acted);
  const smgRank = technoparkSmgRank(previous, weapon);
  const modes = [["single", "Одиночный"]];
  if (weapon.hex.shots > 1) modes.push(["burst", (weapon.hex.fullBurst ? "Очередь" : "Дуплет") +
    " · " + (weapon.hex.shots + Number(smgRank >= 5)) + " выстр. · −" +
    (weapon.hex.shotPenalty - (smgRank >= 1 ? 10 : 0) + (smgRank >= 3 ? 5 : 0)) + " п.п."]);
  if (weapon.hex.longBurstShots) modes.push(["long-burst", "Длинная очередь · " +
    (weapon.hex.longBurstShots + Number(smgRank >= 5)) + " выстр. · полный ход · −" +
    (weapon.hex.shotPenalty - (smgRank >= 1 ? 10 : 0) + (smgRank >= 3 ? 5 : 0)) + " п.п."]);
  choice("Режим", modes, mission.fireMode ?? "single", fireMode => change({ fireMode }), mission.acted || modes.length === 1);
  const aims = [["body", "Корпус"], ["head", "Голова · −30"], ["arm", "Рука · −20"], ["leg", "Нога · −20"]];
  const dualAim = mission.attack?.startsWith("dual-");
  const bodyOnly = !dualAim && ((!weapon.loading && weapon.id !== "unarmed") || weapon.hex.flame || loadedAmmo?.bodyOnly);
  choice("Прицел", bodyOnly ? aims.slice(0, 1) : aims,
    bodyOnly ? "body" : mission.aimTarget ?? "body", aimTarget => change({ aimTarget }), (mission.acted && !dualAim) || bodyOnly);
  const pair = pairedPistols(weapons);
  if (pair) {
    const ready = pair.map(item => previous.loadedWeapons?.[item.slot]?.rounds ?? 0);
    const hasDualMove = RpgHexTurns.hasWholeMove(technoparkTurnState(mission));
    const selectDual = mode => change({ attack: mode, dualFirstTarget: null,
      combatNote: mode === "dual-series" ? "Выбери первую цель серии." : "Выбери цель для двух пистолетов." });
    if (hasAnyPerk(previous, "engineer-17", "saboteur-27")) {
      button("Два пистолета · основное действие", () => selectDual("dual-main"),
        mission.acted || !ready.every(Boolean), mission.attack === "dual-main");
      button("Два пистолета · перемещение", () => selectDual("dual-move"),
        !hasDualMove || !ready.every(Boolean), mission.attack === "dual-move");
    }
    if (hasAnyPerk(previous, "engineer-20", "saboteur-30")) {
      const full = pair.some(item => (item.baseId ?? item.id) === "mr73");
      const plan = pairedPistolReloadPlan(previous, pair, sharedCampaignInventory());
      button("Перезарядить оба · " + (full ? "полный ход" : "перемещение"), () => reloadPairedTechnoparkPistols(mission),
        !hasDualMove || (full && mission.acted) || !plan.refilled.length);
    }
    if (hasAnyPerk(previous, "engineer-21", "saboteur-31")) {
      button("Серия из двух пистолетов · 1 Сила", () => selectDual("dual-series"),
        !hasDualMove || mission.acted || !treatmentStrength(previous) || !ready.some(Boolean),
        mission.attack === "dual-series");
    }
  }
  const light = LIGHTING[mission.lighting ?? "lamps"];
  const lightInfo = document.createElement("small");
  lightInfo.textContent = light.name + " · −" + light.penalty + " п.п. за зону";
  settings.append(lightInfo);

  button("Перемещение", () => change({ attack: null, combatNote: "" }), false, !mission.attack);
  const longBurst = mission.fireMode === "long-burst" && weapon.hex.longBurstShots;
  const attackTitle = longBurst ? "Выстрел длинной очередью · полный ход" :
    mission.fireMode === "burst" ? (weapon.hex.fullBurst ? "Выстрел очередью" : "Выстрел дуплетом") :
      "Одиночный выстрел";
  button(weapon.loading ? attackTitle : "Атака", () => change({ attack: weapon.slot, combatNote: "Выбери цель на гексах." }),
    mission.acted || (weapon.loading && !load?.rounds) ||
      (longBurst && !RpgHexTurns.hasWholeMove(technoparkTurnState(mission))), mission.attack === weapon.slot);
  const steadyPistol = isTechnoparkPistol(weapon) &&
    heroPerks(previous).some(id => id === "engineer-18" || id === "saboteur-28");
  if (steadyPistol) button("Надёжный выстрел · бросок 50", () =>
    change({ attack: "steady-pistol", weaponSlot: weapon.slot, combatNote: "Выбери цель в первых двух зонах дальности." }),
    mission.acted || !load?.rounds, mission.attack === "steady-pistol");
  if (isTechnoparkPistol(weapon) && hasAnyPerk(previous, "engineer-16", "saboteur-26")) {
    button("Пистолет за перемещение · −10 п.п.", () => change({ attack: "pistol-move", weaponSlot: weapon.slot }),
      !RpgHexTurns.hasWholeMove(technoparkTurnState(mission)) || !load?.rounds, mission.attack === "pistol-move");
  }
  if (weapon.craftEffects?.includes("scope")) {
    const aim = mission.units[technoparkPlayerIndex(mission)].sniperAim;
    const aimBonus = aim?.slot === weapon.slot && aim.itemId === weapon.id ? aim.bonus : 0;
    button("Подготовить снайперский выстрел · " + aimBonus + "/" + sniperAimCap + " п.п.",
      () => prepareTechnoparkSniperShot(mission, weapon),
      mission.acted || !RpgHexTurns.hasWholeMove(technoparkTurnState(mission)) || aimBonus >= sniperAimCap);
    button("Снайперский выстрел · +" + aimBonus + " п.п.", () =>
      change({ attack: "sniper-shot", weaponSlot: weapon.slot }),
      mission.acted || !load?.rounds || !aimBonus || !aim.ready, mission.attack === "sniper-shot");
  }
  if (weapon.loading) {
    const stock = sharedCampaignInventory();
    const available = weapon.loading.types.filter(id =>
      stock[id] > 0 && (id !== load?.ammo || (load.rounds ?? 0) < weapon.loading.capacity));
    const fallback = load?.ammo ?? weapon.loading.types[0];
    const defaultAmmo = available.includes(fallback) ? fallback : available[0];
    const reloadUnavailable = weapon.loading.usesMovement
      ? !RpgHexTurns.hasWholeMove(technoparkTurnState(mission)) : mission.acted ||
        (weapon.loading.fullTurn && !RpgHexTurns.hasWholeMove(technoparkTurnState(mission)));
    const ammoSelect = available.length > 1 ? choice("Тип для перезарядки",
      available.map(id => [id, stationItem(id).title + " · " + stock[id]]),
      defaultAmmo, null, reloadUnavailable) : null;
    const reloadTitle = weapon.loading.usesMovement
      ? (weapon.loading.types.includes("bowArrows") ? "Зарядить стрелу" :
        weapon.loading.types.includes("crossbowBolts") ?
          (weapon.loading.capacity > 1 ? "Зарядить болты" : "Зарядить болт") : "Перезарядить") + " — действие перемещения"
      : weapon.loading.fullTurn ? "Перезарядить · полный ход" : "Перезарядить";
    button(reloadTitle, () => reloadTechnoparkWeapon(weapon, ammoSelect?.value ?? defaultAmmo),
      reloadUnavailable || !available.length);
  }
  const aim = { resources:technoparkTurnState(mission), steps: mission.steps, moveBudget: mission.moveBudget, movementChoice: mission.movementChoice };
  const fullMovement = reserveMovement(aim, "aim");
  const throwingStock = sharedCampaignInventory();
  for (const item of shopCatalog.throwing.filter(entry => entry.throwingAttack)) {
    const source = battleThrowingSource(previous, item.id, throwingStock);
    if (!source.count) continue;
    const attack = item.throwingAttack;
    const mode = "throw-weapon:" + item.id;
    const quick = source.quick && !source.slots.length;
    const throwButton = button("Бросить · " + item.title + " ×" + source.count + (attack.usesMovement ? " · перемещение" : ""),
      () => change({ attack: mode, ...(quick ? { pouchOpen: true } : {}),
        combatNote: "Выбери цель: до " + (attack.range * 5) + " кл.; без штрафа до " + attack.range + " кл." }),
      attack.usesMovement ? !fullMovement : mission.acted, mission.attack === mode);
    if (quick) throwButton.dataset.quickKnife = attack.usesMovement ? "move" : "main";

  }
  const accuracyRank = precisionRank(previous);
  if (accuracyRank) aim.aimBonus = accuracyRank >= 7 ? 25 : 20;
  button("Прицелиться", () => change(aim), !fullMovement);
  if (hasAnyPerk(previous, "assault-19", "saboteur-20") && weapon.loading && !weapon.hex.flame && !weapon.hex.cone) {
    const shooter = mission.units[technoparkPlayerIndex(mission)];
    button("Ответный огонь · основное действие", () => {
      if (profile.campaign.technopark !== mission || mission.acted || mission.painPending || !load?.rounds) return;
      const next = { ...mission, acted: true, attack: null };
      next.units = mission.units.map(unit => unit === shooter ? { ...unit, reactionFire: { slot: weapon.slot, shots: 2 } } : unit);
      next.combatNote = "Ответный огонь подготовлен до следующего хода.";
      saveTechnopark(next);
    }, !load?.rounds || mission.acted, Boolean(shooter.reactionFire));
  }
  const activeBandit = mission.units[technoparkPlayerIndex(mission)];
  if (hasAnyPerk(previous, "hunter-25", "engineer-31")) {
    button("Найти уязвимость · перемещение", () => change({ attack: "spot-weakness" }),
      !fullMovement, mission.attack === "spot-weakness");
  }
  const activeUnit = mission.units[technoparkPlayerIndex(mission)];
  if (hasAnyPerk(previous, "hunter-19", "saboteur-13")) {
    const enemyNearby = mission.units.some(unit => !unit.hero && !unit.ally && !unit.controlled &&
      unit.hp > 0 && distance(activeUnit, unit) === 1);
    button("Скрыться · 1 Ловкость", () => {
      if (profile.campaign.technopark !== mission || activeUnit.hiddenInBattle || enemyNearby ||
          !painAttributeAvailable(previous, "agility")) return;
      const units = mission.units.map(unit => unit === activeUnit ? { ...unit, hiddenInBattle: true } : unit);
      const resources = structuredClone(technoparkTurnState(mission));
      if (!activeUnit.hiddenMovementAdded) {
        const remainingMove = resources.moves.find(move => move.left > 0);
        if (remainingMove) {
          remainingMove.left++;
          units[technoparkPlayerIndex(mission)].hiddenMovementAdded = true;
        }
      }
      saveTechnopark({ ...mission, units, resources, combatNote: previous.name + " скрывается." },
        { hero: { ...previous, spentAttributes: { ...previous.spentAttributes,
          agility: (previous.spentAttributes?.agility ?? 0) + 1 } } });
    }, activeUnit.hiddenInBattle || enemyNearby || !painAttributeAvailable(previous, "agility"));
  }
  if (hasAnyPerk(previous, "bandit-1")) button("Провокация · за перемещение",
    () => change({ attack: "bandit-taunt" }), !fullMovement, mission.attack === "bandit-taunt");
  if (hasAnyPerk(previous, "bandit-5")) button("Конкретно попал · отметить цель",
    () => change({ attack: "bandit-mark" }), activeBandit.banditMark != null, mission.attack === "bandit-mark");
  if (hasAnyPerk(previous, "bandit-7")) button("Бывалый · 1 Сила", () => {
    if (profile.campaign.technopark !== mission || activeBandit.banditGuard || !treatmentStrength(previous)) return;
    const units = mission.units.map(unit => unit === activeBandit ? { ...unit, banditGuard: "ready" } : unit);
    saveTechnopark({ ...mission, units, combatNote: "Бывалый · защита до следующего хода." },
      { hero: spendTreatmentStrength(previous) });
  }, Boolean(activeBandit.banditGuard) || !treatmentStrength(previous));
  if (accuracyRank) {
    button("Точность · 1 Ловкость", () => takeTechnoparkPrecision(mission),
      !painAttributeAvailable(previous, "agility") || Boolean(mission.units[technoparkPlayerIndex(mission)].precisionBonus));
  }
  if (hasSharedPassive(previous, "dodge1") || hasSharedPassive(previous, "dodge9")) {
    const standing = mission.units[technoparkPlayerIndex(mission)]?.defensiveStance ?? 0;
    const bonus = hasSharedPassive(previous, "dodge9") ? 20 : 15;
    button("Защитная стойка · +" + bonus + " п.п.", () => takeTechnoparkDefensiveStance(mission),
      Boolean(standing) || !fullMovement, Boolean(standing));
    if (hasSharedPassive(previous, "dodge3")) {
      button("Стойка · 1 Ловкость", () => takeTechnoparkDefensiveStance(mission, true),
        Boolean(standing) || !painAttributeAvailable(previous, "agility"), Boolean(standing));
    }
  }
  if (technoparkSmgRank(previous, weapon) >= 9 && weapon.hex.shots > 1) {
    button("Очередь за перемещение", () => change({ attack: "smg-move", weaponSlot: weapon.slot }),
      !fullMovement || !load?.rounds, mission.attack === "smg-move");
  }
  if (canAssaultStandardBurst(previous, weapon)) {
    button("Очередь штурмовика · −10 п.п.", () => change({ attack: "assault-burst", weaponSlot: weapon.slot,
      combatNote: "Выбери цель для очереди за основное действие." }), mission.acted || !load?.rounds,
      mission.attack === "assault-burst");
  }
  if (heroPerks(previous).includes("assault-42")) {
    const unit = mission.units[technoparkPlayerIndex(mission)];
    button("Рывок · 1 Ловкость", () => change({ attack: "assault-dash", combatNote: "Выбери клетку в пределах 4 шагов." }),
      Boolean(unit.assaultDashUsed) || !painAttributeAvailable(previous, "agility"), mission.attack === "assault-dash");
  }
  const closeThrow=weapon.throwingAttack?.closeAttack;
  const closeMelee=!weapon.loading&&!weapon.throwingAttack&&weapon.id!=='unarmed';
  const closeMode=closeThrow?'throw-melee:'+weapon.id:'melee-move';
  button('Удар '+(closeThrow||closeMelee?weapon.title:'с ноги'),()=>change({attack:closeMode,closeWeaponSlot:closeMelee?weapon.slot:'unarmed',combatNote:'Выбери соседнюю цель.'}),!fullMovement,mission.attack===closeMode);
  const bayonet = weapons.find(item => item.isBayonet && (item.slot === weapon.slot || item.slot === weapon.slot + "-bayonet")) ??
    weapons.find(item => item.isBayonet);
  if (bayonet) {
    const attack = "bayonet-move:" + bayonet.slot;
    button("Удар штыком за перемещение", () => change({ attack, combatNote: "Выбери соседнюю цель." }),
      !fullMovement, mission.attack === attack);
  }

  if (previous.rpgOrigin && previous.nationality === "butovo_trickster") {
    button("Финт · выбрать цель", () => change({ attack: "feint" }),
      mission.steps < (mission.moveBudget ?? heroHexMovement(previous)) || Boolean(mission.movementChoice),
      mission.attack === "feint");
  }
  if (previous.rpgOrigin && ["italy_quick", "krasnodar_athlete"].includes(previous.nationality)) {
    const fullTurn = previous.nationality === "italy_quick";
    button(fullTurn ? "Дополнительный ход · 1 Сила" : "Усилие спортсмена · 1 Сила", () => {
      if (profile.campaign.technopark !== mission || mission.originExtraUsed || !mission.acted || !treatmentStrength(previous)) return;
      changeOriginExtraTurn(mission, previous, fullTurn);
    }, !technoparkCanActivateExtra(mission));
  }

  const consumables = document.createElement("div");
  consumables.className = "hex-control-buttons";
  for (const control of buttons.querySelectorAll("[data-quick-knife]")) consumables.append(control);
  const grenades = [...shopCatalog.grenades, stationItem("smokeGrenade")].filter(item => item && technoparkSupplyCount(item.id, true) > 0);
  const meds = [...new Set(previous.quickEquipment?.slots ?? [])].map(stationItem).filter(item => item &&
    (technoparkMedicines[item.id] || item.medicineCharges) && technoparkSupplyCount(item.id, true) > 0);
  function supplyControl(title, items, callback, disabled) {
    if (!items.length) return;
    const select = document.createElement("select");
    select.setAttribute("aria-label", title);
    select.replaceChildren(...items.map(item => new Option(item.title + " ×" + technoparkSupplyCount(item.id, true), item.id)));
    select.disabled = disabled;
    const control = rosterButton(title, () => callback(select.value), disabled);
    consumables.append(select, control);
  }
  supplyControl("Граната · " + grenadeRange({strength: technoparkStrength()}) + " кл.", grenades,
    id => change({attack: "grenade:" + id}), mission.acted);
  if (previous.rpgOrigin && previous.nationality === "ural_brawler" && technoparkSupplyCount("vodka", true)) {
    const canDrink = (mission.intoxication ?? 0) < 3 && !mission.movementChoice &&
      mission.steps >= (mission.moveBudget ?? heroHexMovement(previous));
    consumables.append(rosterButton("Выпить водку · движение", () => {
      if (!canDrink || profile.campaign.technopark !== mission) return;
      const changes = consumeTechnoparkSupply("vodka", true);
      if (changes) saveTechnopark({ ...mission, wholeMoveSpent:true, movementChoice: "vodka", attack: null,
        intoxication: (mission.intoxication ?? 0) + 1, combatNote: "Опьянение усилилось." }, changes);
    }, !canDrink));
  }
  const quickTreatment = hasAnyPerk(previous, "hunter-33", "heavy-tank-31");
  const healerIndex = technoparkPlayerIndex(mission);
  const patients = battleTreatmentPatients(mission, healerIndex, quickTreatment);
  const patientSelect = document.createElement("select");
  patientSelect.setAttribute("aria-label", "Кого лечить");
  patientSelect.replaceChildren(...patients.map(patient =>
    new Option(patient.name + " · " + patient.hp + "/" + patient.max + " НР", patient.index)));
  if (quickTreatment && meds.length && patients.length) consumables.append(patientSelect);
  const canTreat = !mission.acted && !mission.treatmentTurnSkipped && patients.length > 0 &&
    (quickTreatment || RpgHexTurns.hasWholeMove(technoparkTurnState(mission)));
  supplyControl(technoparkSkillAction("Лечение", "medicine"), meds, id => {
    if (profile.campaign.technopark !== mission || !canTreat || !treatmentStrength(previous)) return;
    const patient = battleTreatmentPatients(mission, healerIndex, quickTreatment)
      .find(entry => entry.index === (quickTreatment ? Number(patientSelect.value) : healerIndex));
    if (!patient) return;
    const changes = consumeTechnoparkSupply(id, true);
    if (!changes) return;
    const { units, healed } = battleTreatmentResult(mission, patient, medicineRecovery(id, previous), quickTreatment);
    saveTechnopark({ ...mission, units, hp: units[0].hp, acted: true, wholeMoveSpent: !quickTreatment,
      enemyFrames: [{ actor: healerIndex, units: structuredClone(units), recovery: { target: patient.index, amount: healed } }],
      combatNote: patient.name + " · +" + healed + " НР" + (quickTreatment ? " · пропустит следующий ход." : ".") },
      { ...changes, hero: spendTreatmentStrength(changes.hero ?? previous) });
  }, !canTreat || !treatmentStrength(previous));

  addMovementPerkButtons(mission, previous, button);
  addTechnoparkEnduranceButton(mission, consumables);
  const resources=technoparkTurnState(mission),lamps=document.createElement('div');lamps.className='rpg-action-lights';const owner=document.createElement('strong');owner.textContent=previous.name;lamps.append(owner);
  for(let i=0;i<resources.mainTotal;i++){const light=document.createElement('span');light.className='rpg-lamp main'+(i<resources.main?' lit':'');light.title='Основное действие';lamps.append(light);}
  for(let i=0;i<Math.max(resources.moveTotal,resources.moves.length);i++){const light=document.createElement('span');light.className='rpg-lamp move'+(i<resources.moves.length?' lit':'')+(resources.moves[i]&&!resources.moves[i].fresh?' partial':'');light.title='Перемещение'+(resources.moves[i]?' · '+resources.moves[i].left+' кл.'+(!resources.moves[i].fresh?' · только шаги':' · целое'):' · потрачено');lamps.append(light);}
  const grid=get('technopark-hex');grid.querySelector('.rpg-action-lights')?.remove();get('technopark-grid').closest('.technopark-arena-frame').after(lamps);
  const row=()=>{const el=document.createElement('div');el.className='hex-control-buttons';return el;};const weaponsRow=row(),attackRow=row(),movementRow=row(),extraRow=row();
  for(const label of [...settings.children]){if(['Оружие','Режим'].includes(label.dataset.hexSetting))weaponsRow.append(label);else attackRow.append(label);}
  for(const b of [...buttons.children]){const title=b.dataset.hexAction??'';if(/Дополнительн|Усилие спортсмена|Финт|Стойка · 1 Ловкость|Рывок|Точность · 1 Ловкость/.test(title))extraRow.append(b);else if(/Перемещение|Прицелиться|^Удар |Удар штыком|Найти уязвимость|Очередь за перемещение|Пистолет за перемещение|Два пистолета · перемещение|Перезарядить оба · перемещение|Защитная стойка/.test(title)){b.classList.add(resources.moves.length===0&&resources.main>0?'hex-cost-main':'hex-cost-move');movementRow.append(b);}else{b.classList.add(/Серия из двух пистолетов|Перезарядить оба · полный ход|Подготовить снайперский|Выстрел длинной очередью/.test(title)?'hex-cost-full':/Бег/.test(title)?'hex-cost-main':/Выстрел|Атака/.test(title)&&((weapon.hex.flame&&heavyWeaponPerkRank(previous,weapon)<9)||(mission.fireMode==='burst'&&burstUsesFullTurn({resources},technoparkBurstRules(weapon))))?'hex-cost-full':'hex-cost-main');attackRow.append(b);}}
  const pouch=document.createElement('details');pouch.open=Boolean(mission.pouchOpen);const pouchTitle=document.createElement('summary');pouchTitle.textContent='Действия с разгрузки';pouch.append(pouchTitle,consumables);pouch.ontoggle=()=>{mission.pouchOpen=pouch.open;};
  for(const b of consumables.querySelectorAll('button'))if(!b.textContent.startsWith('Живучий'))b.classList.add(b.textContent.startsWith('Лечение')?'hex-cost-full':b.textContent.includes('водку')||b.dataset.quickKnife==='move'?'hex-cost-move':'hex-cost-main');
  if(mission.attack?.startsWith('grenade:')){pouch.open=true;const confirm=rosterButton('Подтвердить бросок',()=>{if(profile.campaign.technopark===mission&&mission.grenadeTarget)technoparkHexAction(mission.grenadeTarget.q,mission.grenadeTarget.r,true);},!mission.grenadeTarget||mission.acted);confirm.classList.add('hex-cost-main');consumables.append(confirm);}
  if((weapon.hex.flame||weapon.hex.cone)&&mission.attack===weapon.slot){const confirm=rosterButton('Подтвердить огонь',()=>{if(profile.campaign.technopark===mission&&mission.flameTarget)technoparkHexAction(mission.flameTarget.q,mission.flameTarget.r,false,true);},!mission.flameTarget||mission.acted);confirm.classList.add(heavyWeaponPerkRank(previous,weapon)>=9?'hex-cost-main':'hex-cost-full');attackRow.append(confirm);}
  const extras=document.createElement('details');extras.open=Boolean(mission.extrasOpen);const extraTitle=document.createElement('summary');extraTitle.textContent='Дополнительные действия';extras.append(extraTitle,extraRow);extras.ontoggle=()=>{mission.extrasOpen=extras.open;};if(!extraRow.childNodes.length){const empty=document.createElement('small');empty.textContent='Нет доступных способностей';extraRow.append(empty);}
  actions.append(weaponsRow,attackRow,pouch,movementRow,extras);
  addTechnoparkAutoStimulator(mission, actions);
  actions.append(get('technopark-end-turn'));

}

function changeOriginExtraTurn(mission,hero,fullTurn){if(profile.campaign.technopark!==mission||!technoparkCanActivateExtra(mission))return;saveTechnopark({...mission,turnOperation:'extra',grantFullTurn:fullTurn,attack:null,originExtraUsed:true},{hero:spendTreatmentStrength(hero)});}

function technoparkStrength() {
  const {stationLife}=profile.campaign;const hero=technoparkActor();
  return Math.max(0, effectiveHeroAttribute(hero, "strength") - (hero.spentAttributes?.strength ?? 0) +
    Number(stationLife?.missionEffects.restAttribute === "strength") + (profile.campaign.technopark?.intoxication ?? 0));
}

function technoparkMeleeOption(weapons) {
  return weapons.find(item => item.slot !== "unarmed" && !item.loading && !item.isBayonet && !item.hex.mainOnly);
}

const technoparkPistolIds = new Set(["pistol", "ashot", "mr73", "brenTen", "fiveSeven", "Glock18"]);

function isTechnoparkPistol(item) {
  return technoparkPistolIds.has(item.baseId ?? item.id);
}

function technoparkSmgRank(hero, item) {
  if (!["bastard", "ppsh", "thompson", "Uzi"].includes(item.baseId ?? item.id)) return 0;
  const ids = heroPerks(hero);
  for (const [rank, engineer, assault] of [[9, 42, 29], [7, 41, 28], [5, 40, 27], [3, 39, 26], [1, 38, 25]]) {
    if (ids.includes("engineer-" + engineer) || ids.includes("assault-" + assault)) return rank;
  }
  return 0;
}

function heavyWeaponPerkRank(hero, weapon) {
  if (!weapon.hex.flame && !shopCatalog.heavy.some(item => item.id === (weapon.baseId ?? weapon.id))) return 0;
  return [9, 7, 5, 3, 1].find(rank => heroPerks(hero).includes("heavy-gunner-" + rank)) ?? 0;
}

function extraFlameDamage(rank, roll = rollBetween) {
  return (rank >= 1 ? roll(10, 60) : 0) + (rank >= 7 ? roll(10, 60) : 0);
}

function canAssaultStandardBurst(hero, item) {
  return heroPerks(hero).includes("assault-40") && item.hex.shots > 1 &&
    shopCatalog.light.some(weapon => weapon.id === (item.baseId ?? item.id));
}

function assaultExtraShots(hero) {
  const perks = heroPerks(hero);
  return Number(perks.includes("assault-41")) + Number(perks.includes("assault-43"));
}

function technoparkBurstRules(item) {
  return { shots: item.hex.fullBurst ? item.hex.shots : 0,
    burstStandardAction: item.hex.burstStandardAction || heavyWeaponPerkRank(technoparkActor(), item) >= 9 ||
      technoparkSmgRank(technoparkActor(), item) >= 3 };
}

const pairedPistolSlots = ["weapon", "secondaryWeapon"];

function pairedPistols(weapons) {
  const pair = pairedPistolSlots.map(slot => weapons.find(weapon => weapon.slot === slot));
  return pair.every(item => item?.loading && isTechnoparkPistol(item)) ? pair : null;
}

function pairedPistolReloadPlan(hero, pair, stock) {
  const inventory = { ...stock };
  const loadedWeapons = { ...hero.loadedWeapons };
  const refilled = [];
  for (const weapon of pair) {
    const load = loadedWeapons[weapon.slot];
    const types = weapon.loading.types;
    const ammo = types.includes(load?.ammo) && load.rounds ? load.ammo : types.find(id => inventory[id] > 0);
    if (!ammo) continue;
    const existing = load?.ammo === ammo ? load.rounds : 0;
    const count = Math.min(weapon.loading.capacity - existing, inventory[ammo] ?? 0);
    if (count <= 0) continue;
    loadedWeapons[weapon.slot] = { ammo, rounds: existing + count };
    inventory[ammo] -= count;
    if (!inventory[ammo]) delete inventory[ammo];
    refilled.push(weapon.title + " +" + count);
  }
  return { inventory, loadedWeapons, refilled };
}

function reloadPairedTechnoparkPistols(mission) {
  if (technoparkAnimating || profile.campaign.technopark !== mission || mission.stage !== "battle" || mission.painPending) return;
  const hero = technoparkActor(mission);
  const pair = pairedPistols(technoparkWeapons());
  if (!pair || !hasAnyPerk(hero, "engineer-20", "saboteur-30")) return;
  const fullTurn = pair.some(item => (item.baseId ?? item.id) === "mr73");
  if (fullTurn && mission.acted) return;
  const next = { ...mission, attack: null, acted: fullTurn || mission.acted };
  if (!reserveMovement(next, "reload-pair")) return;
  const { inventory, loadedWeapons, refilled } = pairedPistolReloadPlan(hero, pair, sharedCampaignInventory());
  if (!refilled.length) return;
  next.combatNote = "Перезарядка · " + refilled.join(" · ");
  saveTechnopark(next, { inventory, hero: { ...hero, loadedWeapons } });
}

function firePairedTechnoparkPistols(mission, targets, mode) {
  const hero = technoparkActor(mission);
  const actor = mission.units[technoparkPlayerIndex(mission)];
  const pair = pairedPistols(technoparkWeapons());
  const series = mode === "dual-series";
  const moving = mode === "dual-move";
  if (!pair || (!moving && mission.acted)) return;
  if (series ? !hasAnyPerk(hero, "engineer-21", "saboteur-31") || !treatmentStrength(hero) :
    !hasAnyPerk(hero, "engineer-17", "saboteur-27")) return;
  const loadedWeapons = structuredClone(hero.loadedWeapons ?? {});
  const loaded = pair.map(item => loadedWeapons[item.slot]?.rounds ?? 0);
  if (series ? !loaded.some(Boolean) : !loaded.every(Boolean)) return;
  if ((moving || series) && !reserveMovement(mission, series ? "dual-series" : "dual-fire")) return;
  mission.acted = !moving || mission.acted;
  mission.attack = null;
  mission.dualFirstTarget = undefined;
  actor.precisionTarget = undefined;
  actor.hiddenInBattle = false;
  const outcomes = [];
  const targetIndices = [];
  const aimParts = [];
  const log = [];
  const skill = hero.skills?.find(entry => entry.id === "lightWeapons");
  const rating = skill ? campaignSkillValue(hero, null, skill) : 0;
  let shots = series ? 6 : 2;
  for (let shot = 0; shot < shots; shot++) {
    const preferred = shot % 2;
    const index = loadedWeapons[pair[preferred].slot]?.rounds > 0 ? preferred : 1 - preferred;
    const item = pair[index];
    const load = loadedWeapons[item.slot];
    if (!load?.rounds) break;
    const target = targets[index]?.hp > 0 ? targets[index] : targets.find(candidate => candidate.hp > 0);
    if (!target) break;
    const targetIndex = mission.units.indexOf(target);
    const ammo = stationItem(load.ammo);
    const aimPart = ammo?.bodyOnly ? "body" : mission.aimTarget ?? "body";
    const range = technoparkRangePenalty(hero, item, distance(actor, target), mission.lighting ?? "lamps");
    const rank7 = hasAnyPerk(hero, "engineer-19", "saboteur-29");
    const rank9 = range.zone <= 1 && hasAnyPerk(hero, "engineer-20", "saboteur-30");
    const chance = Math.max(0, Math.min(100, 75 + 5 * rating + heroSheetCombatStats(hero).accuracy +
      (item.hex.accuracy ?? 0) + (ammo?.accuracyBonus ?? 0) + (mission.aimBonus ?? 0) +
      (actor.precisionBonus ?? 0) + (rank7 ? 5 : 0) + (rank9 ? 5 : 0) - 20 -
      range.penalty - technoparkSmokePenalty(mission, actor, target) - AIM_PENALTIES[aimPart] - (actor.armInjury ? 10 : 0) - 5 * expeditionWoundPenalty(hero, actor) -
      5 * (profile.campaign.stationLife?.missionEffects?.illness ?? 0) - 10 * (mission.intoxication ?? 0)));
    load.rounds--;
    let outcome = "промах";
    if (rollBetween(1, 100) <= chance) {
      const raw = rollBetween(item.hex.min, item.hex.max) + (rank7 ? 10 : 0) + (ammo?.damageBonus ?? 0) +
        (banditDesperation(hero, actor.hp) ? 20 : 0) +
        (actor.banditMark === mission.units.indexOf(target) ? 20 : 0) +
        ((hero.attributes?.strength ?? 0) + (mission.intoxication ?? 0)) * (item.hex.strengthMultiplier ?? 0);
      const armor = aimPart === "head" ? target.headArmor ?? 0 : target.armor ?? 0;
      const residual = item.hex.piercing ? raw : raw - armor;
      const critical = precisionRank(hero) >= 9 && rollBetween(1, 100) <= 5;
      const damage = Math.round((residual > 0 ? residual : rollBetween(1, 9)) *
        (aimPart === "head" ? 2 : 1) * (critical ? 1.5 : 1));
      target.hp = Math.max(0, target.hp - damage);
      if (aimPart === "arm" && rollBetween(1, 2) === 1) target.armInjury = true;
      if (aimPart === "leg" && rollBetween(1, 2) === 1) target.knockedDown = true;
      outcome = String(damage);
    }
    outcomes.push(outcome);
    targetIndices.push(targetIndex);
    aimParts.push(aimPart);
    log.push(item.title + " → " + target.name + " " + chance + "% · " + outcome);
    if (shot === 0) actor.facing = target.q + target.r / 2 < actor.q + actor.r / 2 ? -1 : 1;
  }
  if (!outcomes.length) return;
  mission.combatNote = (series ? "Серия" : "Два пистолета") + " · " + log.join(" / ");
  mission.shotFx = { from: { q: actor.q, r: actor.r }, to: targets[0], targetIndex: targetIndices[0],
    outcomes, targetIndices, aimParts };
  const updatedHero = { ...(series ? spendTreatmentStrength(hero) : hero), loadedWeapons };
  const enemiesAlive = mission.units.some(unit => unit.hp > 0 && !unit.hero && !unit.ally && !unit.controlled);
  saveTechnopark(enemiesAlive ? mission : finishTechnoparkFight(mission), { hero: updatedHero });
}

function recoverableProjectileShot(mission, id, chance, roll = rollBetween) {
  const die = roll(1, 100);
  const criticalFailure = die <= 5;
  const hit = !criticalFailure && die > 100 - chance;
  const lost = criticalFailure || (!hit && ["bowArrows", "crossbowBolts"].includes(id) && roll(1, 2) === 1);
  if (!lost) {
    mission.recoverableThrows ??= {};
    mission.recoverableThrows[id] = (mission.recoverableThrows[id] ?? 0) + 1;
  }
  return { hit, criticalFailure };
}

function battleThrowingSource(hero, id, inventory) {
  const slots = ["weapon", "secondaryWeapon"].filter(slot => hero.equipment?.[slot] === id);
  const quick = isQuickThrowingKnife(id) && Boolean(hero.quickEquipment?.slots?.includes(id));
  const spare = slots.length || quick || !isQuickThrowingKnife(id) ? Math.max(0, inventory[id] ?? 0) : 0;
  return { slots, quick, spare, count: slots.length + spare };
}

function spendBattleThrowingItem(hero, id, stock, source) {
  const inventory = { ...stock };
  if (source.spare > 0) {
    if (--inventory[id] <= 0) delete inventory[id];
    return { inventory };
  }
  const equipment = { ...hero.equipment };
  delete equipment[source.slots[0]];
  return { inventory, hero: { ...hero, equipment } };
}

function useTechnoparkThrowingWeapon(mission, target, item, close) {
  const index = technoparkPlayerIndex(mission);
  const unit = mission.units[index];
  const actor = technoparkActor(mission);
  const attack = item?.throwingAttack;
  const stock = sharedCampaignInventory();
  if (!target || !attack || (close && !attack.closeAttack)) return;
  const source = battleThrowingSource(actor, item.id, stock);
  if (!source.count) return;
  const cells = distance(unit, target);
  if (cells > (close ? 1 : attack.range * 5)) {
    saveTechnopark({ ...mission, combatNote: close ? "Для удара подойди вплотную." :
      "Цель вне дальности броска (" + (attack.range * 5) + " кл.)." });
    return;
  }
  const blocked = technoparkBlocked(mission);
  if (!close && StationHexRules.hexLine(unit, target).some(cell => blocked.has(key(cell.q, cell.r)))) {
    saveTechnopark({ ...mission, combatNote: "Препятствие перекрывает бросок." });
    return;
  }
  if (close || attack.usesMovement) {
    if (!reserveMovement(mission, "throwing-weapon")) return;
  } else {
    if (mission.acted) return;
    mission.acted = true;
  }
  const skill = actor.skills?.find(entry => entry.id === (close ? "melee" : "throwing"));
  const rating = skill ? campaignSkillValue(actor, null, skill) : 0;
  const evasion = (target.evasion ?? 35 + 7.5 * (target.agility ?? 0)) - (target.banditTaunt ? 20 : 0);
  const chance = Math.max(0, Math.min(100, 100 - evasion + 5 * rating + heroSheetCombatStats(actor).accuracy +
    banditGangsterBonus(actor) + (close ? heroSheetCombatStats(actor).meleeAccuracyBonus : 0) - (unit.armInjury ? 10 : 0) -
    5 * expeditionWoundPenalty(actor, unit) - (close ? 0 : technoparkSmokePenalty(mission, unit, target) + rangePenalty(cells, attack.range, mission.lighting ?? "lamps").penalty)));
  const result = close ? { hit: rollBetween(1, 100) <= chance } : recoverableProjectileShot(mission, item.id, chance);
  const hiddenBonus = result.hit && unit.hiddenInBattle && hasAnyPerk(actor, "hunter-18", "saboteur-12") ?
    rollBetween(20, 160) : 0;
  unit.hiddenInBattle = false;
  const targetIndex = mission.units.indexOf(target);
  const strength = effectiveHeroAttribute(actor, "strength");
  const damage = result.hit ? Math.max(0, rollBetween(attack.min, attack.max) + (attack.strengthMultiplier ?? 5) * strength + hiddenBonus +
    (unit.banditMark === targetIndex ? 10 * strength : 0) +
    (banditDesperation(actor, unit.hp) ? close ? 40 : 20 : 0) +
    (hasAnyPerk(actor, "bandit-11-health") ? 20 : 0) - (target.armor ?? 0)) : 0;
  const broken = close && rollBetween(1, 100) <= (attack.breakChance ?? 30);
  const changes = !close || broken ? spendBattleThrowingItem(actor, item.id, stock, source) : {};
  const outcome = result.hit ? String(damage) : "промах";
  mission.attack = null;
  mission.combatNote = item.title + " · " + chance + "% · " + outcome +
    (result.criticalFailure ? " · критический провал, предмет потерян" : broken ? " · предмет сломался" : "");
  const frame = { actor: index, units: structuredClone(mission.units), note: mission.combatNote };
  const feedback = { target: targetIndex, hit: result.hit, damage, aimPart: "body" };
  frame[close ? "attack" : "reactionShot"] = feedback;
  mission.enemyFrames = [frame];
  target.hp = Math.max(0, target.hp - damage);
  const victory = !mission.units.some(enemy => !enemy.hero && !enemy.ally && !enemy.controlled && enemy.hp > 0);
  saveTechnopark(victory ? finishTechnoparkFight(mission) : mission, changes);
}

function technoparkHexAction(q,r,confirmGrenade=false,confirmFlame=false) {
  if (profile.campaign.technopark?.units?.[technoparkPlayerIndex()]?.hp === 0) return;
  if (technoparkAnimating) return;
  const original = profile.campaign.technopark;
  if (original.stage !== "battle" || original.painPending || original.treatmentTurnSkipped) return;
  const mission = structuredClone(original);
  const { units } = mission;
  const hero = units[technoparkPlayerIndex(mission)];
  const enemies = units.filter(unit => !unit.hero && !unit.ally && !unit.controlled);
  const target = enemies.find(unit => unit.hp > 0 && unit.q === q && unit.r === r);
  if (mission.attack === "spot-weakness") {
    const actor = technoparkActor(mission);
    if (!target || !hasAnyPerk(actor, "hunter-25", "engineer-31") ||
        StationHexRules.hexLine(hero, target).some(cell => technoparkBlocked(mission).has(key(cell.q, cell.r))) ||
        !reserveMovement(mission, "spot-weakness")) return;
    const check = technoparkSkillCheck("awareness", 12 + (target.level ?? technoparkEnemyProfiles[mission.kind]?.level ?? 1), 0, actor);
    if (check.success) (hero.spottedWeaknesses ??= {})[units.indexOf(target)] = true;
    const note = check.text + technoparkExperienceNote(check.success, actor);
    saveTechnopark({ ...mission, attack: null, combatNote: note, checks: [...(mission.checks ?? []), note] },
      technoparkCheckExperience(check.success, actor));
    return;
  }
  if (/^throw-(weapon|melee):/.test(mission.attack ?? "")) {
    const [mode, id] = mission.attack.split(":");
    useTechnoparkThrowingWeapon(mission, target, stationItem(id), mode === "throw-melee");
    return;
  }
  if (mission.attack === "bandit-taunt" || mission.attack === "bandit-mark") {
    if (!target) return;
    const actor = technoparkActor(mission);
    if (mission.attack === "bandit-mark") {
      if (!hasAnyPerk(actor, "bandit-5") || hero.banditMark != null) return;
      hero.banditMark = units.indexOf(target);
      saveTechnopark({ ...mission, attack: null, combatNote: "Отмечена цель: " + target.name + "." });
      return;
    }
    if (!hasAnyPerk(actor, "bandit-1") || !reserveMovement(mission, "bandit-taunt")) return;
    const dc = 9 + effectiveHeroAttribute(actor, "perception");
    const roll = banditProvocationRoll(target);
    if (roll < dc) target.banditTaunt = { source: units.indexOf(hero), dc, turns: 10 };
    saveTechnopark({ ...mission, attack: null, combatNote: target.name + " · спасбросок " + roll + " / " + dc +
      (roll < dc ? " · цель спровоцирована." : " · цель устояла.") });
    return;
  }
  if (["dual-main", "dual-move", "dual-series"].includes(mission.attack)) {
    if (!target) return;
    if (mission.attack === "dual-series" && mission.dualFirstTarget == null) {
      saveTechnopark({ ...mission, dualFirstTarget: units.indexOf(target),
        combatNote: "Выбери вторую цель. Нажми на ту же цель, чтобы направить в неё всю серию." });
      return;
    }
    const first = mission.attack === "dual-series" ? units[mission.dualFirstTarget] : target;
    firePairedTechnoparkPistols(mission, [first, target], mission.attack);
    return;
  }
  if (mission.attack === "feint") {
    if (!target || mission.steps < (mission.moveBudget ?? heroHexMovement(technoparkActor())) || mission.movementChoice) return;
    const dc = rollBetween(1, 20) + (target.stealth ?? target.agility ?? 0);
    const check = technoparkSkillCheck("thievery", dc);
    const report = check.text + technoparkExperienceNote(check.success, check.actor);
    saveTechnopark({ ...mission, wholeMoveSpent:true, movementChoice: "feint", attack: null,
      checks: [...(mission.checks ?? []), report],
      feintTarget: check.success ? units.indexOf(target) : mission.feintTarget, combatNote: report },
    technoparkCheckExperience(check.success, check.actor));
    return;
  }
  let changes;
  const selectedWeapon=technoparkWeapons().find(item=>item.slot===(mission.attack??mission.weaponSlot));
  const grenade = mission.attack?.startsWith("grenade:") &&
    stationItem(mission.attack.slice(8));
  if (grenade) {
    if (mission.acted || distance(hero, {q,r}) > grenadeRange({strength: technoparkStrength()})) return;
    if(!confirmGrenade){saveTechnopark({...mission,grenadeTarget:{q,r},combatNote:'Проверь зону поражения и подтверди бросок.'});return;}
    if(technoparkBlocked(mission).has(key(q,r)))return;
    const thrower=technoparkActor(),throwing=thrower.skills?.find(entry=>entry.id==='throwing'),rating=(throwing?campaignSkillValue(thrower,null,throwing):0)-expeditionWoundPenalty(thrower,hero);
    const selfExplosion = Math.random() < (grenade.hex?.selfExplosionChance ?? 0);
    const scatter=selfExplosion ? {landing:{q:hero.q,r:hero.r},exact:false,path:[]} :
      HexGrenadeScatter.resolve({source:hero,target:{q,r},skill:rating,width:W,height:H,lightingPenalty:LIGHTING[mission.lighting??'lamps'].penalty,blocked:technoparkBlocked(mission)});
    q=scatter.landing.q;r=scatter.landing.r;mission.throwCheck=scatter;
    const throwNote=selfExplosion ? "Граната взорвалась в клетке героя." : 'Метательное: '+scatter.roll+' + '+scatter.bonus+' = '+scatter.total+' против '+scatter.difficulty+' · '+(scatter.exact?'точно':scatter.path.length?'отскок '+scatter.path.length+' кл.':'отскок заблокирован');
    mission.grenadeTarget=null;
    changes = consumeTechnoparkSupply(grenade.id, true);
    if (!changes) return;
    hero.hiddenInBattle = false;
    if (grenade.id === "smokeGrenade") {
      const round = mission.round ?? 1;
      const cells = [{ q, r }, ...neighbors(q, r)];
      const smokeZones = [...(mission.smokeZones ?? []).filter(zone => round < zone.expiresRound),
        { cells, expiresRound: round + 5 }];
      saveTechnopark({ ...mission, smokeZones, acted: true, attack: null,
        combatNote:'Дымовая граната · дым на 5 раундов. · '+throwNote,enemyFrames:[{actor:technoparkPlayerIndex(mission),units:original.units,blast:{q,r,source:hero,scatter,smoke:true,results:[]}}] },changes);
      return;
    }
    let selfPain;const source=hero,area=StationHexRules.blastCells(grenade.baseId??grenade.id,source,{q,r},grenade.hex.radius),bigExplosion=Math.random()<(grenade.hex.bigExplosionChance??StationHexRules.bigExplosionChance),results=[];
    const craftingDamage = grenade.hex.gunsmithingDamage ? 10 * skillCheckValue(thrower, "gunsmithing") : 0;
    for(const unit of units.filter(unit=>unit.hp>0&&area.some(cell=>cell.q===unit.q&&cell.r===unit.r))){
      const member=unit.controlled?(unit.hero?profile.campaign.hero:(profile.campaign.companions??[]).find(member=>member.id===unit.memberId)):null;
      const agility=member?Math.max(0,(member.attributes?.agility??0)-(member.spentAttributes?.agility??0)):unit.attributes?.agility??unit.agility??0;
      const result=technoparkAreaDodge(member,{agility,dc:grenade.hex.dodgeDc??13,damage:rollBetween(grenade.hex.min,grenade.hex.max)+craftingDamage,bigExplosion},true,unit);
      const stats=member?heroSheetCombatStats(member):null,armor=grenade.hex.damageType==="physical"||grenade.id==='tinGrenade'?(stats?.physical??unit.armor??0):(stats?.thermal??unit.thermalArmor??0);
      const {damage,protectedHit}=banditGuardDamage(unit,result.damage>armor?result.damage-armor:rollBetween(1,9),true);
      unit.hp=Math.max(0,unit.hp-damage);results.push({...result,damage,target:units.indexOf(unit)});
      if(!protectedHit&&units.indexOf(unit)===technoparkPlayerIndex(mission))selfPain=technoparkPainCheck(damage,unit.hp,unit.maxBattleHealth??expeditionHealthLimit(member??technoparkActor()),member??technoparkActor());
    }
    if(selfPain&&!selfPain.passed)mission.painNextTurn=selfPain.note;
    let addedFire; if((grenade.baseId??grenade.id)==='molotov')addedFire=HexFireZones.add(mission,{ownerId:technoparkPlayerIndex(mission),kind:'molotov',cells:area,spec:{min:grenade.hex.min,max:grenade.hex.max,dc:grenade.hex.dodgeDc??13,bigExplosion},initialVictims:results.map(result=>result.target)});
    mission.acted=true;mission.combatNote=grenade.title+(bigExplosion?' · Большой взрыв!':' · взрыв.')+' · '+throwNote;
    mission.enemyFrames=[{actor:technoparkPlayerIndex(mission),units:original.units,blast:{q,r,results,bigExplosion,source,scatter,newFireId:addedFire?.id},note:mission.combatNote}];
    if (selfPain) mission.enemyFrames.push({ actor: technoparkPlayerIndex(mission), units: structuredClone(units),
      pain: { target: technoparkPlayerIndex(mission), title: selfPain.title }, note: selfPain.note });
  } else if((selectedWeapon?.hex.flame||selectedWeapon?.hex.cone)&&mission.attack===selectedWeapon.slot){
    const current=technoparkActor(),load=current.loadedWeapons?.[selectedWeapon.slot],turn={...mission,resources:technoparkTurnState(mission)};
    const cone = selectedWeapon.hex.cone;
    const heavyRank=heavyWeaponPerkRank(current,selectedWeapon);
    const cells=distance(hero,{q,r});
    if(cells<1||cells>selectedWeapon.hex.range){saveTechnopark({...mission,flameTarget:null,combatNote:'Клетка вне дальности огнемёта.'});return;}
    if(mission.acted||(load?.rounds??0)<(cone?3:1)||(!cone&&heavyRank<9&&!reserveMovement(turn,'flame')))return;
    if(!confirmFlame){saveTechnopark({...mission,flameTarget:{q,r},combatNote:'Проверь линию огня и подтверди выстрел.'});return;}
    hero.hiddenInBattle = false;
    mission.flameTarget=null;
    const area=heavyAreaCells(hero,{q,r},cone),skill=current.skills?.find(entry=>entry.id==='heavyWeapons');
    const accuracy=75+5*(skill?campaignSkillValue(current,null,skill):0)+heroSheetCombatStats(current).accuracy+(mission.aimBonus??0)+(heavyRank>=3?10:0)-(heavyRank>=9?15:0)-5*expeditionWoundPenalty(current,hero);
    const dc=(rollBetween(1,100)+accuracy)/5,raw=rollBetween(selectedWeapon.hex.min,selectedWeapon.hex.max),results=[];
    for(const unit of units.filter(unit=>unit.hp>0&&area.some(cell=>cell.q===unit.q&&cell.r===unit.r))){
      const member=unit.controlled?(unit.hero?profile.campaign.hero:(profile.campaign.companions??[]).find(member=>member.id===unit.memberId)):null;
      const agility=member?Math.max(0,(member.attributes?.agility??0)-(member.spentAttributes?.agility??0)):unit.attributes?.agility??unit.agility??0;
      const targetDc=dc+(heavyRank>=5&&distance(hero,unit)<=1?3:0);
      const bonus=(banditDesperation(current,hero.hp)?20:0)+(hero.banditMark===units.indexOf(unit)?20:0);
      const result=technoparkAreaDodge(member,{agility,dc:targetDc,damage:raw+(cone?0:extraFlameDamage(heavyRank))+bonus},false,unit),armor=cone?(unit.armor??0):(member?heroSheetCombatStats(member).thermal:unit.thermalArmor??0);
      const {damage}=banditGuardDamage(unit,result.damage>armor?result.damage-armor:rollBetween(1,9),true);
      unit.hp=Math.max(0,unit.hp-damage);results.push({...result,damage,target:units.indexOf(unit)});
    }
    if(!cone) HexFireZones.add(mission,{ownerId:technoparkPlayerIndex(mission),kind:'flame',cells:area,spec:{min:raw+extraFlameDamage(heavyRank),max:raw+extraFlameDamage(heavyRank),dc,closeDcBonus:heavyRank>=5?3:0,source:{q:hero.q,r:hero.r}}});
    mission.acted=true;mission.wholeMoveSpent=!cone&&heavyRank<9;mission.attack=null;changes={hero:{...current,loadedWeapons:{...current.loadedWeapons,[selectedWeapon.slot]:{...load,rounds:load.rounds-(cone?3:1)}}}};
    mission.combatNote=selectedWeapon.title+(cone?' · конус картечи':' · огонь по линии')+(heavyRank>=5&&results.some(result=>distance(hero,units[result.target])<=1)?' · в упор':'');mission.enemyFrames=[{actor:technoparkPlayerIndex(mission),units:original.units,blast:{q,r,results,source:hero,isFlame:!cone},note:mission.combatNote}];
  } else if (mission.attack === "assault-dash") {
    const current = technoparkActor();
    if (hero.assaultDashUsed || !heroPerks(current).includes("assault-42") ||
      !painAttributeAvailable(current, "agility")) return;
    const route = paths(hero, units, technoparkBlocked(mission)).get(key(q, r));
    if (!route?.length || route.length > 4) return;
    hero.facing = q + r / 2 < hero.q + hero.r / 2 ? -1 : 1;
    for(const point of route){const from={q:hero.q,r:hero.r};[hero.q,hero.r]=point;technoparkFireMovement(mission,hero,from);if(hero.hp<=0||mission.stage!=='battle')break;}
    Object.assign(hero,{precisionTarget:undefined,assaultDashUsed:true,assaultDashEvasion:2});
    mission.attack = null;
    mission.combatNote = "Рывок · " + route.length + " кл. · +10 п.п. уклонения до конца следующего хода.";
    changes = { hero: { ...current, spentAttributes: { ...current.spentAttributes,
      agility: (current.spentAttributes?.agility ?? 0) + 1 } } };
  } else if (target) {
    const weapons = technoparkWeapons();
    const extraMelee = mission.attack === "melee-move";
    const bayonetSlot = mission.attack?.startsWith("bayonet-move:") ? mission.attack.slice("bayonet-move:".length) : null;
    const movingSmg = mission.attack === "smg-move";
    const steadyPistol = mission.attack === "steady-pistol";
    const sniperShot = mission.attack === "sniper-shot";
    const assaultBurst = mission.attack === "assault-burst";
    const movingPistol = mission.attack === "pistol-move";
    const movementAttack = extraMelee || bayonetSlot || movingSmg || movingPistol;
    if (mission.acted && !movementAttack) return;
    const slot = movingSmg || movingPistol || steadyPistol || assaultBurst || sniperShot ? mission.weaponSlot : mission.attack;
    const item = bayonetSlot ? weapons.find(option => option.isBayonet && option.slot === bayonetSlot) :
      extraMelee ? (mission.closeWeaponSlot === "unarmed" ? {id:"unarmed",slot:"unarmed",title:"Удар с ноги",hex:{min:20,max:20,reach:1,strengthMultiplier:10}} : weapons.find(w=>w.slot===mission.closeWeaponSlot) ?? technoparkMeleeOption(weapons)) :
      weapons.find(option => option.slot === slot || option.id === slot) ?? weapons[0];
    if (!item) return;
    const unarmed = item.id === "unarmed";
    if (sniperShot && (!item.craftEffects?.includes("scope") || !hero.sniperAim?.ready ||
      hero.sniperAim.slot !== item.slot || hero.sniperAim.itemId !== item.id)) return;
    if (mission.attack === "unarmed" && !unarmed) return;
    const cells = distance(hero, target);
    if (!item.loading && cells !== 1) return;
    const turn = { resources:technoparkTurnState(mission), steps: mission.steps, moveBudget: mission.moveBudget, movementChoice: mission.movementChoice, aimBonus: mission.aimBonus };
    const current = technoparkActor();
    if (movingPistol && (!isTechnoparkPistol(item) || !hasAnyPerk(current, "engineer-16", "saboteur-26"))) return;
    if (assaultBurst && !canAssaultStandardBurst(current, item)) return;
    const smgRank = technoparkSmgRank(current, item);
    const heavyRank = heavyWeaponPerkRank(current, item);
    if (steadyPistol && (!isTechnoparkPistol(item) ||
      !heroPerks(current).some(id => id === "engineer-18" || id === "saboteur-28") ||
      technoparkRangePenalty(current, item, cells, mission.lighting ?? "lamps").zone > 1)) return;
    if (movingSmg && (smgRank < 9 || item.hex.shots <= 1)) return;
    if (movementAttack && !reserveMovement(turn, extraMelee || bayonetSlot ? "melee" : "burst")) return;
    let shots = 1;
    const longBurst = mission.attack === item.slot && mission.fireMode === "long-burst" && item.hex.longBurstShots;
    const burst = item.loading && !sniperShot && !steadyPistol && !movingPistol &&
      (movingSmg || assaultBurst || mission.fireMode === "burst" || longBurst) && item.hex.shots > 1;
    const rules = longBurst ? { shots: item.hex.longBurstShots } : technoparkBurstRules(item);
    if (burst && !assaultBurst && !canFireBurst(turn, rules)) {
      saveTechnopark({ ...mission, combatNote: "Очередь требует полного хода." });
      return;
    }
    if (item.loading) {
      const load = current.loadedWeapons?.[item.slot];
      if (!load?.rounds) return;
      shots = Math.min(load.rounds, burst ? (longBurst || item.hex.shots) + assaultExtraShots(current) +
        Number(smgRank >= 5) + Number(heavyRank >= 1) + Number(heavyRank >= 7) : 1);
      const loadedWeapons = { ...current.loadedWeapons, [item.slot]: { ...load, rounds: load.rounds - shots } };
      changes = { inventory: { ...sharedCampaignInventory() }, hero: { ...current, loadedWeapons } };
    }
    if((burst&&!assaultBurst&&burstUsesFullTurn(turn,rules))||item.hex.flame){if(!reserveMovement(turn,"burst"))return;}
    Object.assign(mission, turn);
    if (!movementAttack) mission.acted = true;
    else mission.attack = null;
    hero.facing = target.q + target.r / 2 < hero.q + hero.r / 2 ? -1 : 1;
    const loadedAmmo = stationItem(current.loadedWeapons?.[item.slot]?.ammo);
    const aimPart = (unarmed || item.loading) && !item.hex.flame && !loadedAmmo?.bodyOnly ? (mission.aimTarget ?? "body") : "body";
    const sniperBonus = sniperShot ? hero.sniperAim.bonus : 0;
    if (item.loading) hero.sniperAim = undefined;
    const penalty = technoparkRangePenalty(current, item, cells, mission.lighting ?? "lamps").penalty +
      (item.loading ? technoparkSmokePenalty(mission, hero, target) : 0);
    const accuracyRank = precisionRank(current);
    const targetIndex = units.indexOf(target);
    const exposedWeakness = Boolean(hero.spottedWeaknesses?.[targetIndex]);
    const previousShot = hero.precisionTarget;
    const correction = item.loading && accuracyRank >= 3 && previousShot?.target === targetIndex &&
      previousShot.slot === item.slot && previousShot.q === hero.q && previousShot.r === hero.r ?
      Math.min(25, previousShot.bonus + 5) : 0;
    hero.precisionTarget = item.loading && accuracyRank >= 3 ?
      { target: targetIndex, slot: item.slot, q: hero.q, r: hero.r, bonus: correction } : undefined;
    const energy = Boolean(item.hex.flame || item.hex.energy || item.combatStats?.damageType === "thermal");
    const ufo = current.rpgOrigin && current.nationality === "ufa_researcher";
    const skillId = ufo && energy ? "energyWeapons" : rpgWeaponSkill(item);
    const strengthAttack = skillId === "melee" || skillId === "throwing";
    const skill = current.skills?.find(entry => entry.id === skillId);
    const rating = skill ? campaignSkillValue(current, null, skill) : 0;
    const ambush = mission.feintTarget === units.indexOf(target);
    if (ambush) mission.feintTarget = null;
    const intoxication = mission.intoxication ?? 0;
    const targetEvasion = (target.evasion ?? Math.min(100, 35 + 7.5 * (target.agility ?? 0))) -
      (target.banditTaunt ? 20 : 0);
    const baseChance = unarmed || steadyPistol ? 100 - targetEvasion : 75;
    const burstPenalty = burst ? item.hex.shotPenalty - (smgRank >= 1 ? 10 : 0) +
      (smgRank >= 3 ? 5 : 0) + (movingSmg ? 30 : 0) - (heavyRank >= 3 ? 10 : 0) + (heavyRank >= 9 ? 15 : 0) + (assaultBurst ? 10 : 0) : 0;
    const pistolPerk = hasSharedPassive(current, "pistol7") &&
      shopCatalog.pistols.some(pistol => pistol.id === (item.baseId ?? item.id));
    const pistolRangeBonus = isTechnoparkPistol(item) && hasAnyPerk(current, "engineer-20", "saboteur-30") &&
      technoparkRangePenalty(current, item, cells, mission.lighting ?? "lamps").zone <= 1 ? 5 : 0;
    const assaultAccuracy = burst && hasAnyPerk(current, "assault-44-accuracy") ? 10 : 0;
    const closeAccuracy = cells === 1 ? item.hex.closeAccuracy ?? 0 : 0;
    const chance = Math.max(0, Math.min(100, baseChance + 5 * rating + assaultAccuracy + pistolRangeBonus + (pistolPerk ? 5 : 0) + (burst && heavyRank >= 5 && cells <= 1 ? 15 : 0) + heroSheetCombatStats(current).accuracy + (item.hex.accuracy ?? 0) + closeAccuracy + (skillId === "melee" ? heroSheetCombatStats(current).meleeAccuracyBonus : 0) + (loadedAmmo?.accuracyBonus ?? 0) +
      (mission.aimBonus ?? 0) + sniperBonus + (hero.precisionBonus ?? 0) + correction + (exposedWeakness ? 5 : 0) - penalty - AIM_PENALTIES[aimPart] - burstPenalty - (movingPistol ? 10 : 0) -
      (hero.armInjury ? 10 : 0) - 5 * expeditionWoundPenalty(current, hero) - 5 * (profile.campaign.stationLife?.missionEffects?.illness ?? 0) -
      10 * intoxication + (strengthAttack ? banditGangsterBonus(current) : 0) +
      (ambush ? 7.5 * (target.agility ?? 0) : 0) + (ufo ? energy ? 5 : item.loading ? -10 : 0 : 0)));
    const hiddenAmbush = hero.hiddenInBattle && hasAnyPerk(current, "hunter-18", "saboteur-12");
    hero.hiddenInBattle = false;
    let hiddenBonusUsed = false;
    const texts = [];
    const ironHand = burst && heroPerks(current).includes("assault-45");
    let ironHandBonus = 0;
    for (let shot = 0; shot < shots && target.hp > 0; shot++) {
      const currentChance = Math.min(100, chance + ironHandBonus);
      const projectile = ["bowArrows", "crossbowBolts"].includes(loadedAmmo?.baseId);
      const hit = projectile ? recoverableProjectileShot(mission, loadedAmmo.id, currentChance).hit :
        (steadyPistol ? 50 : rollBetween(1, 100)) <= currentChance;
      if (!hit) { texts.push("промах"); continue; }
      if (ironHand) ironHandBonus += 5;
      const strength = effectiveHeroAttribute(current, "strength") + (unarmed ? 0 : intoxication);
      const hunterDamage = isHunterLongGun(item) ?
        hunterWeaponDamage(current, item) + (hasAnyPerk(current, "hunter-8") ? rollBetween(10, 80) : 0) : 0;
      const markBonus = hero.banditMark === units.indexOf(target) ? (strengthAttack ? 10 * strength : 20) : 0;
      const banditDamage = (banditDesperation(current, hero.hp) ? item.loading ? 20 : 40 : 0) +
        (strengthAttack && hasAnyPerk(current, "bandit-11-health") ? 20 : 0);
      const hiddenBonus = hiddenAmbush && !hiddenBonusUsed ? rollBetween(20, 160) : 0;
      hiddenBonusUsed ||= hiddenBonus > 0;
      const raw = rollBetween(item.hex.min, item.hex.max) + strength * item.hex.strengthMultiplier + (unarmed && current.rpgOrigin ? current.nationality === "brazil_footballer" ? 20 : current.nationality === "china_kungfu" ? 10 * rating : 0 : 0) + markBonus + banditDamage + hunterDamage + (loadedAmmo?.damageBonus ?? 0) + (exposedWeakness ? 10 : 0) + hiddenBonus +
        (!item.loading && hasAnyPerk(current, "saboteur-4") ? 10 * rating : 0) + (pistolPerk ? 10 : 0) + (smgRank >= 7 ? 20 : 0) +
        (ufo && energy ? 20 : 0) + (!unarmed && ambush ? current.surpriseDamageBonus ?? 0 : 0);
      const protection = unarmed && aimPart === "head" ? target.headArmor ?? 0 : item.hex.flame||item.hex.energy?target.thermalArmor??0:target.armor??0;
      const absorbed = item.hex.piercing ? raw : raw - protection;
      const closeMelee = !item.loading && hasAnyPerk(current, "saboteur-5");
      const criticalChance = (accuracyRank >= 9 ? 5 : 0) + (closeMelee ? 5 : 0);
      const critical = criticalChance > 0 && rollBetween(1, 100) <= criticalChance;
      const damage = Math.round((absorbed > 0 ? absorbed : unarmed ? 0 : rollBetween(1, 9)) *
        (aimPart === "head" || (exposedWeakness && aimPart !== "body") ? 2 : 1) * (critical ? closeMelee ? 2 : 1.5 : 1));
      target.hp = Math.max(0, target.hp - damage);
      if (critical && target.hp === 0 && hasAnyPerk(current, "saboteur-7")) {
        const planned = structuredClone(turn.resources);
        if (RpgHexTurns.grantAction(planned, "main")) mission.grantActionKind = "main";
      }
      if (aimPart === "arm" && rollBetween(1,2) === 1) target.armInjury = true;
      if (aimPart === "leg" && rollBetween(1,2) === 1) target.knockedDown = true;
      texts.push(String(damage));
    }
    if(item.loading&&texts.length<shots)changes.hero.loadedWeapons[item.slot].rounds+=shots-texts.length;
    mission.combatNote = target.name + (burst && heavyRank >= 5 && cells <= 1 ? " · в упор" : "") + (ambush ? " · внезапная атака" : "") + " · " + chance + "% · " + texts.join(" / ");
    if (item.loading) {
      mission.shotFx = { aimPart,piercing:Boolean(item.hex.piercing),from: {q:hero.q,r:hero.r}, to:{q:target.q,r:target.r}, targetIndex, outcomes:texts };
    } else {
      const visibleUnits = structuredClone(original.units);
      visibleUnits[technoparkPlayerIndex(mission)].facing = hero.facing;
      mission.enemyFrames = [{ actor: technoparkPlayerIndex(mission), units: visibleUnits, note: mission.combatNote,
        attack: { target: targetIndex, hit: texts.some(text => text !== "промах"),damage:texts.reduce((sum,text)=>sum+(Number(text)||0),0),aimPart,piercing:Boolean(item.hex.piercing) } }];
    }
  } else {
    if (mission.attack) return;
    const route = paths(hero, units,technoparkBlocked(mission)).get(key(q, r));
    if (!route?.length || route.length > mission.steps) return;
    if (q+r/2 !== hero.q+hero.r/2) hero.facing = q+r/2 > hero.q+hero.r/2 ? 1 : -1;
    let moved=0;for(const point of route){const from={q:hero.q,r:hero.r};[hero.q,hero.r]=point;moved++;technoparkFireMovement(mission,hero,from);if(hero.hp<=0||mission.stage!=='battle')break;}
    hero.precisionTarget=undefined;mission.steps-=moved;
  }
  if (!units[0].hp) rescueTechnoparkHeroForCat(mission);
  if (!units.some(unit => (unit.hero || unit.ally || unit.controlled) && unit.hp > 0)) {
    mission.stage = "defeat";
    changes = { ...changes, hero: { ...(changes?.hero ?? technoparkActor()), dead: true } };
  } else if (enemies.every(enemy => enemy.hp === 0)) {
    saveTechnopark(finishTechnoparkFight(mission), changes);
    return;
  }
  saveTechnopark(mission, changes);
}

function advanceTechnoparkUnit(unit, target, units, maxSteps = 4, onStep, obstacleMission=profile.campaign.technopark) {
  const routes = paths(unit, units,technoparkBlocked(obstacleMission));
  const route = neighbors(target.q, target.r).map(([q, r]) => routes.get(key(q, r)))
    .filter(Boolean).sort((a, b) => a.length - b.length)[0];
  const steps = route?.slice(0, maxSteps) ?? [];
  for (const step of steps) {
    const shift = step[0] + step[1] / 2 - unit.q - unit.r / 2;
    if (shift) unit.facing = Math.sign(shift);
    const from={q:unit.q,r:unit.r};[unit.q,unit.r]=step;technoparkFireMovement(obstacleMission,unit,from);
    onStep?.();if(unit.hp<=0||obstacleMission.stage!=='battle')break;
    if (unit.hp <= 0) break;
  }
  return steps.length > 0;
}

function technoparkEnemyStrike({ damage, accuracy, armor, headArmor, headAimChance, criticalChance = 5, evadeHit = false }, roll = rollBetween) {
  const head = accuracy >= 85 && headAimChance > 0 && roll(1, 100) <= headAimChance;
  const chance = accuracy - (head ? AIM_PENALTIES.head : 0);
  const rollHit = () => chance >= 100 || (chance > 0 && roll(1, 100) <= chance);
  const firstHit = rollHit();
  const evasionUsed = firstHit && evadeHit;
  const hit = evasionUsed ? rollHit() : firstHit;
  const critical = hit && head && roll(1, 100) <= criticalChance;
  const residual=damage-(head?headArmor:armor);const absorbed=residual>0?residual:roll(1,9);
  return { head, hit, critical, evasionUsed, damage: hit ? Math.round(absorbed * (head ? 2 : 1) * (critical ? 1.5 : 1)) : 0 };
}

function rescueTechnoparkHeroForCat(mission) {
  if (profile.campaign.hero.legend !== "stray-cat" || mission.catRescueUsed || mission.units[0].hp > 0) return false;
  mission.units[0].hp = 1;
  mission.hp = 1;
  mission.catRescueUsed = true;
  mission.order = [0, ...(mission.order ?? mission.units.map((_, index) => index)).filter(index => index !== 0)];
  Object.assign(mission, { acted: false, steps: mission.moveBudget ?? heroHexMovement(profile.campaign.hero),
    movementChoice: null, attack: null, aimBonus: 0, aimTarget: "body", fireMode: "single",
    combatNote: "Ради кота герой держится на 1 НР и сразу получает ход." });
  return true;
}

function finishTechnoparkFight(mission) {
  const recovered = [];
  for (const unit of mission.units) {
    if ((unit.hero || unit.ally || unit.controlled) && unit.hp === 0) {
      unit.hp = 1;
      recovered.push(unit.name);
    }
  }
  return { ...mission,fireZones:[],flameTarget:null,grenadeTarget:null,aftermathPhase:undefined,hp: mission.units[0].hp,
    stage: mission.kind === "rats" ? "rat-aftermath" : "guard-aftermath",
    ratsCleared: mission.ratsCleared || mission.kind === "rats",
    medicalNote: recovered.length ? "Восстановлены до 1 НР: " + recovered.join(", ") + "." : "" };
}

function isLivingAlliedCombatant(unit) {
  return Boolean(unit && (unit.hero || unit.ally || unit.controlled) && unit.hp > 0 && !unit.escaped);
}

function technoparkHeavyWound(unit, member) {
  const threshold = hasAnyPerk(member, "assault-34", "heavy-tank-25") ? 0.25 : 0.5;
  return unit.hp < (unit.maxBattleHealth ?? expeditionHealthLimit(member)) * threshold;
}

function expeditionWoundPenalty(member, unit) {
  const mission = profile.campaign?.technopark;
  const activeUnit = mission?.stage === "battle" ? mission.units.find(entry =>
    member === profile.campaign.hero ? entry.hero : entry.controlled && entry.memberId === member.id) : null;
  const health = unit ?? activeUnit ?? { hp: member === profile.campaign?.hero &&
    mission && !["complete", "defeat"].includes(mission.stage) ? mission.hp ?? heroCurrentHealth(member) : heroCurrentHealth(member) };
  return technoparkHeavyWound(health, member) ? 4 : 0;
}

function banditProvocationRoll(unit) {
  const perception = unit.perception ?? 0;
  return rollBetween(1, 20) + (unit.humanoid ? perception : Math.max(5, perception));
}

function fireTechnoparkReactions(mission, enemyIndex, from, frames) {
  const enemy = mission.units[enemyIndex];
  for (const [index, unit] of mission.units.entries()) {
    const reaction = unit.reactionFire;
    if (!enemy.hp || !unit.hp || !reaction?.shots) continue;
    const member = technoparkActor({ ...mission, playerUnit: index });
    const weapon = stationItem(member.equipment?.[reaction.slot]);
    if (!weapon?.loading || weapon.hex.flame || weapon.hex.cone) continue;
    const range = technoparkWeaponRange(member, weapon);
    if (distance(from, unit) <= range || distance(enemy, unit) > range) continue;
    const blocked = technoparkBlocked(mission);
    if (StationHexRules.hexLine(unit, enemy).some(cell => blocked.has(key(cell.q, cell.r)))) continue;
    const load = mission.reactionLoads?.[index]?.[reaction.slot] ?? member.loadedWeapons?.[reaction.slot];
    if (!load?.rounds) continue;
    const ammo = stationItem(load.ammo);
    const skillId = rpgWeaponSkill(weapon);
    const skill = member.skills?.find(entry => entry.id === skillId);
    const accuracy = 75 + 5 * (skill ? campaignSkillValue(member, null, skill) : 0) +
      heroSheetCombatStats(member).accuracy + (weapon.hex.accuracy ?? 0) + (ammo?.accuracyBonus ?? 0) +
      (skillId === "throwing" ? banditGangsterBonus(member) : 0) -
      (unit.armInjury ? 10 : 0) - 5 * expeditionWoundPenalty(member, unit) -
      technoparkSmokePenalty(mission, unit, enemy);
    let rounds = load.rounds;
    while (reaction.shots > 0 && rounds > 0 && enemy.hp > 0) {
      reaction.shots--;
      rounds--;
      const hit = ["bowArrows", "crossbowBolts"].includes(ammo?.baseId)
        ? recoverableProjectileShot(mission, ammo.id, accuracy).hit : rollBetween(1, 100) <= accuracy;
      const armor = weapon.hex.energy ? enemy.thermalArmor ?? 0 : enemy.armor ?? 0;
      const raw = hit ? rollBetween(weapon.hex.min, weapon.hex.max) + (ammo?.damageBonus ?? 0) +
        effectiveHeroAttribute(member, "strength") * (weapon.hex.strengthMultiplier ?? 0) : 0;
      const residual = raw - (weapon.hex.piercing ? 0 : armor);
      const damage = hit ? (residual > 0 ? residual : rollBetween(1, 9)) : 0;
      frames.push({ actor: index, units: structuredClone(mission.units), note: unit.name + " · ответный огонь",
        reactionShot: { target: enemyIndex, hit, damage, aimPart: "body" } });
      enemy.hp = Math.max(0, enemy.hp - damage);
    }
    mission.reactionLoads ??= {};
    mission.reactionLoads[index] ??= {};
    mission.reactionLoads[index][reaction.slot] = { ...load, rounds };
  }
}

function runTechnoparkEnemyTurns(mission, indices) {
  const hero = mission.units[0];
  const frames = [];
  mission.enemyFrames = frames;
  const frame = (actor, delay, note, attack) =>
    frames.push({ actor, delay, note, attack, units: structuredClone(mission.units) });
  for (const index of indices) {
    const unit = mission.units[index];
    technoparkFireOwnerTurn(mission,index);if(mission.stage!=='battle')return mission;
    if (!unit?.hp||unit.controlled||unit.escaped) continue;
    if (mission.resourceBattle) {
      resourceEnemyTurn(mission, index, frames);
      if (mission.stage !== "battle") return mission;
      continue;
    }
    frame(index, 500, unit.name + " · ход");
    if (unit.knockedDown) { unit.knockedDown = false; frame(index, 260, unit.name + " встаёт."); continue; }
    if (unit.ally) {
      if (unit.skipTreatmentTurn) {
        delete unit.skipTreatmentTurn;
        frame(index, 260, unit.name + " пропускает ход после лечения.");
        continue;
      }
      const enemy = mission.units.find(target => !target.hero && !target.ally && !target.controlled && target.hp > 0);
      if (!enemy) return finishTechnoparkFight(mission);
      if (distance(unit, enemy) > 4) advanceTechnoparkUnit(unit, enemy, mission.units, 4, () => frame(index, 170),mission);
      if (unit.hp>0&&mission.stage==='battle'&&distance(unit, enemy) <= 4 && unit.ammo > 0) {
        const shots = Math.min(3, unit.ammo);
        const damage = Array.from({ length: shots }, () => Math.random() < .6 ? rollBetween(30, 80) : 0)
          .reduce((sum, value) => sum + value, 0);
        unit.ammo -= shots;
        enemy.hp = Math.max(0, enemy.hp - damage);
        mission.combatNote = unit.name + ": " + damage + " урона · осталось " + unit.ammo + " патронов.";
        frame(index, 350, mission.combatNote);
        if (!mission.units.some(target => !target.hero && !target.ally && !target.controlled && target.hp > 0))
          return finishTechnoparkFight(mission);
      }
      continue;
    }
    const taunt = unit.banditTaunt;
    const provocateur = taunt && mission.units[taunt.source];
    if (taunt && (!(provocateur?.hp > 0) || taunt.turns <= 0)) delete unit.banditTaunt;
    const provoked = Boolean(unit.banditTaunt);
    if (provoked) taunt.turns--;
    const living = mission.units.filter(candidate => (candidate.hero || candidate.ally || candidate.controlled) && candidate.hp > 0)
      .sort((a, b) => distance(unit, a) - distance(unit, b));
    const target = (provoked && !provocateur.hiddenInBattle ? provocateur : null) ?? living.find(candidate => !candidate.hiddenInBattle);
    if (!target) {
      const hidden = living[0];
      if (!hidden) return { ...mission, stage: "defeat" };
      const member = technoparkActor({ ...mission, playerUnit: mission.units.indexOf(hidden) });
      const difficulty = 10 + skillCheckValue(member, "stealth");
      const total = rollBetween(1, 20) + (unit.awareness ?? unit.attributes?.perception ?? unit.agility ?? 0);
      if (total >= difficulty) hidden.hiddenInBattle = false;
      frame(index, 260, unit.name + " ищет героя · " + total + " против " + difficulty +
        (hidden.hiddenInBattle ? " · не обнаружил." : " · обнаружил " + hidden.name + "."));
      continue;
    }
    let from = { q: unit.q, r: unit.r };
    const enemyStep = delay => {
      frame(index, delay);
      fireTechnoparkReactions(mission, index, from, frames);
      from = { q: unit.q, r: unit.r };
    };
    advanceTechnoparkUnit(unit, target, mission.units, unit.moveBudget??4, () => enemyStep(170),mission);
    if (!unit.hp) {
      if (!mission.units.some(candidate => candidate.hp > 0 && !candidate.hero && !candidate.ally && !candidate.controlled)) return finishTechnoparkFight(mission);
      continue;
    }
    if(unit.hp<=0||mission.stage!=='battle')continue;
    if (distance(unit, target) > 1) {
      if (provoked) {
        const roll = banditProvocationRoll(unit);
        if (roll >= taunt.dc || !taunt.turns) delete unit.banditTaunt;
        frame(index, 260, unit.name + " · повторный спасбросок " + roll + " / " + taunt.dc);
        continue;
      }
      unit.ran = advanceTechnoparkUnit(unit, target, mission.units, unit.moveBudget??4, () => enemyStep(140),mission);
      if (!unit.hp) {
        if (!mission.units.some(candidate => candidate.hp > 0 && !candidate.hero && !candidate.ally && !candidate.controlled)) return finishTechnoparkFight(mission);
        continue;
      }
      if(unit.ran){frame(index,240,unit.name+" · бег");frames[frames.length-1].runActor=index;unit.ran=false;}
      unit.armInjury = false;
      continue;
    }
    if (distance(unit, target) === 1) {
      const restEvasion = target.hero ? profile.campaign.stationLife?.missionEffects?.evasionPoints ?? 0 : 0;
      const targetMember=target.controlled?(target.hero?profile.campaign.hero:(profile.campaign.companions??[]).find(member=>member.id===target.memberId)):null;
      const helmet=targetMember?stationItem(targetMember.equipment?.helmet):null;
      const perkEvasion = targetMember ? heroSheetCombatStats(targetMember).evasion -
        heroSheetCombatStats(targetMember, false).evasion : 0;
      const dodgeLimit = hasAnyPerk(targetMember, "hunter-52", "bandit-52") ? 2 :
        hasAnyPerk(targetMember, "hunter-50", "bandit-50") ? 1 : 0;
      const meleeRating = targetMember?.skills?.find(skill => skill.id === "melee");
      const saboteurBonus = hasAnyPerk(targetMember, "saboteur-2") && meleeRating ?
        5 * campaignSkillValue(targetMember, null, meleeRating) : 0;
      const armorCap = targetMember ? Math.min(...["armor", "helmet", "protective"].map(slot =>
        stationItem(targetMember.equipment?.[slot])?.combatStats?.evasionBonusCap ?? Infinity)) : Infinity;
      const remainingEvasion = targetMember ? Math.max(0, armorCap - heroSheetCombatStats(targetMember).passiveEvasionBeforeCap) : 0;
      const activePerkEvasion = Math.min(saboteurBonus + (target.defensiveStance ?? 0) +
        (target.assaultDashEvasion ? 10 : 0) + (hasAnyPerk(targetMember, "hunter-7") ? 10 : 0), remainingEvasion);
      const strike = technoparkEnemyStrike({
        evadeHit: (target.hitRerollsUsed ?? 0) < dodgeLimit,
        damage: unit.damageMin != null ? rollBetween(unit.damageMin, unit.damageMax) : unit.damage ?? technoparkEnemyProfiles[mission.kind].damage,
        accuracy: (unit.accuracy ?? 100) + (provoked ? 10 : 0) - (unit.armInjury ? 10 : 0) - restEvasion - perkEvasion - activePerkEvasion,
        armor: (target.armor ?? 0) + (target.hero ? 10 * (mission.intoxication ?? 0) +
          (target.controlled?0:profile.campaign.hero.legend === "ussr" ? 10 : 0) : 0),
        headArmor: targetMember ? heroSheetCombatStats(targetMember).headArmor : helmet?.combatStats?.headArmor ?? 0,
        headAimChance: target.hero ? unit.headAimChance ?? (mission.kind === "guard" ? 30 : 0) : 0
      });
      const guarded = banditGuardDamage(target, strike.damage, strike.hit);
      strike.damage = guarded.damage;
      if (guarded.protectedHit) frame(index, 260, target.name + " · Бывалый: урон уменьшен вдвое.");
      if (strike.evasionUsed) {
        target.hitRerollsUsed = (target.hitRerollsUsed ?? 0) + 1;
        frame(index, 450, target.name + " · Уклонение: противник перебрасывает попадание.");
      }
      frame(index, 0, unit.name + " → " + target.name + (strike.head ? " · в голову" : "") +
        (strike.hit ? (strike.critical ? " · крит" : "") + " · " + strike.damage + " НР" : " · промах"),
        { target: mission.units.indexOf(target), hit: strike.hit,damage:strike.damage,critical:strike.critical,aimPart:strike.head?"head":"body" });
      target.hp = Math.max(0, target.hp - strike.damage);
      frame(index, 110);
      if (target.hero && !guarded.protectedHit) {
        const pain = technoparkPainCheck(strike.damage, target.hp, technoparkMaxHealth(), profile.campaign.hero);
        if (pain) {
          if (!pain.passed) {
            mission.painPending = true;
            mission.painNote = pain.note;
          }
          frames.push({ actor: index, units: structuredClone(mission.units),
            pain: { target: mission.units.indexOf(target), title: pain.title }, note: pain.note });
        }
      }
    }
    if (provoked && !taunt.turns) delete unit.banditTaunt;
    unit.armInjury = false;
    if (!hero.hp && rescueTechnoparkHeroForCat(mission)) {
      frame(0, 0, mission.combatNote);
      return mission;
    }
    if (!mission.units.some(isLivingAlliedCombatant)) {
      return { ...mission, stage: "defeat" };
    }
  }
  return mission;
}

get("technopark-end-turn").onclick = () => endTechnoparkTurn();

function endTechnoparkTurn(skipPain=false){
 if(technoparkAnimating)return;const current=profile.campaign?.technopark;if(current?.stage!=='battle'||Boolean(current.painPending)!==skipPain)return;
 let mission=structuredClone(current);const actorIndex=technoparkPlayerIndex(mission);
 if(mission.units[actorIndex].assaultDashEvasion>0)mission.units[actorIndex].assaultDashEvasion-=1;
 mission.units[actorIndex].hexSettings={weaponSlot:mission.weaponSlot,aimTarget:mission.aimTarget,fireMode:mission.fireMode};mission.units[actorIndex].originExtraUsed=mission.originExtraUsed;mission.units[actorIndex].intoxication=mission.intoxication;
 mission.painPending=Boolean(mission.painNextTurn);mission.painNote=mission.painNextTurn;mission.painNextTurn=undefined;
 const order=mission.order??mission.units.map((_,index)=>index),pos=order.indexOf(actorIndex),automatic=[];let nextPlayer=null;
 for(let offset=1;offset<=order.length;offset++){const slot=(pos+offset)%order.length,index=order[slot];if(slot===0)mission.round=(mission.round??1)+1;if(isLivingAlliedCombatant(mission.units[index])&&(mission.units[index].controlled||index===0)){nextPlayer=index;break;}automatic.push(index);}
 mission=runTechnoparkEnemyTurns(mission,automatic);
 const changes=mission.stage==='defeat'?{hero:{...profile.campaign.hero,dead:true}}:{};
 if(mission.stage==='battle'&&nextPlayer!==null&&isLivingAlliedCombatant(mission.units[nextPlayer])){
  const unit=mission.units[nextPlayer];
  if(unit.banditGuard==="ready"){
   const member=technoparkActor({...mission,playerUnit:nextPlayer});
   const restored={...member,spentAttributes:{...member.spentAttributes,strength:Math.max(0,(member.spentAttributes?.strength??0)-1)}};
   if(nextPlayer===0)changes.hero=restored;
   else changes.companions=(profile.campaign.companions??[]).map(hero=>hero.id===restored.id?restored:hero);
  }
  delete unit.banditGuard;
  delete unit.reactionFire;
  mission=beginTechnoparkPlayerTurn(mission,nextPlayer);
 }else if(mission.stage==='battle'){
  mission.painPending=false;
  const survivingPlayer=order.find(index=>mission.units[index]?.controlled&&isLivingAlliedCombatant(mission.units[index]));
  if(survivingPlayer!=null)mission=beginTechnoparkPlayerTurn(mission,survivingPlayer);
 }
 saveTechnopark(mission,changes);
}

function applySettings() {
  document.documentElement.classList.toggle("large-text", profile.settings.largeText);
  document.documentElement.classList.toggle("reduce-motion", profile.settings.reduceMotion);
  get("large-text").checked = profile.settings.largeText;
  get("reduce-motion").checked = profile.settings.reduceMotion;
}

let draft;
const portraits = {
  young: { male: [[2, 2], [7, 6], [2, 14], [5, 10], [5, 14], [3, 8], [1, 0], [5, 4], [7, 0]], female: [[1, 3], [2, 3], [7, 5], [5, 11], [5, 15], [3, 5], [1, 7], [3, 13], [7, 1]] },
  older: { male: [[1, 8], [2, 10], [7, 10], [3, 14], [5, 2], [3, 4], [1, 10], [1, 12], [3, 0]], female: [[1, 9], [2, 11], [7, 11], [3, 15], [5, 7], [2, 7], [1, 13], [1, 15], [7, 3]] }
};
let displayedNationalities = [];
let portraitOffset = 0;

const introSlides = [
  ["Свет под землёй", "Когда-то Автозаводская подарила метро новый источник энергии. Жучиные батареи давали свет, кормили фермы и приводили в движение машины Серова. Вместе с богатством на станцию пришло внимание тех, кто хотел распоряжаться её будущим."],
  ["Пустые ловушки", "Потом жуков стало меньше. Однажды ловцы вернулись с пустыми руками — и больше не поймали ни одного. Производство остановилось. Оставшиеся батареи разошлись по метро, а причина исчезновения жуков так и осталась тайной."],
  ["Цена затишья", "Без новых батарей интерес к Автозаводской начал угасать. Чтобы закрепить затишье, новый смотритель передал Серова и его разработки Красным. Внимание больших фракций переместилось вслед за учёным."],
  ["Южнее — тьма", "С Каширской на Коломенскую проникало всё больше радиации. На поверхности рыскали аберрации, пауканы и мутировавшие упыри. Люди оставили станцию и переселились на Автозаводскую и Технопарк. Там ещё работали фермы, выращивали Пук-траву и разводили рыбу."],
  ["Твой дом", "Теперь Автозаводская — твой дом. Здесь относительно спокойно. Можно найти работу, обустроиться и жить. Пока за постами тихо. Но, возможно, скоро всё изменится…"]
];
let introIndex = 0;
function renderIntro() {
  const [title, text] = introSlides[introIndex];
  get("intro-art").src = "intro-art/slide-" + (introIndex + 1) + ".png";
  get("intro-art").alt = title;
  get("intro-title").textContent = title;
  get("intro-text").textContent = text;
  get("intro-progress").textContent = (introIndex + 1) + " / " + introSlides.length;
  get("intro-back").disabled = introIndex === 0;
  get("intro-next").textContent = introIndex === introSlides.length - 1 ? "Создать героя" : "Далее";
  show("intro", "intro-next");
}
function finishIntro() {
  resetDraft();
  renderTemplates();
  show("creator", "custom-hero");
}
get("new-game").onclick = () => {
  if (profile.campaign) {
    get("restart-campaign").click();
    return;
  }
  introIndex = 0;
  renderIntro();
};
get("intro-next").onclick = () => {
  if (introIndex === introSlides.length - 1) return finishIntro();
  introIndex += 1;
  renderIntro();
};
get("intro-back").onclick = () => {
  if (introIndex > 0) introIndex -= 1;
  renderIntro();
};
get("intro-skip").onclick = finishIntro;
get("custom-hero").onclick = () => show("origin", "origin-title");
get("back-to-creator").onclick = () => show("creator", "custom-hero");
get("continue").onclick = openCampaign;
get("options").onclick = () => {
  gameSettingsReturn = null;
  show("settings", "large-text");
};
get("game-settings").onclick = () => {
  if (activeScreen === "settings") return;
  gameSettingsReturn = activeScreen;
  show("settings", "large-text");
};
get("game-menu").onclick = () => {
  if (activeScreen === "game-system-menu") {
    show(gameMenuReturn);
    return;
  }
  gameMenuReturn = activeScreen === "settings" ? gameMenuReturn : activeScreen;
  gameSettingsReturn = null;
  show("game-system-menu", "game-system-title");
};
get("resume-game-screen").onclick = () => show(gameMenuReturn);
get("exit-game-menu").onclick = () => {
  gameSettingsReturn = null;
  show("menu", "new-game");
};

function campaignAchievements(campaign) {
  const achievements = new Set(campaign.completedAchievements ?? []);
  if (campaign.stationLife) achievements.add("first-two-weeks");
  return achievements;
}

get("restart-campaign").onclick = () => {
  const { campaign } = profile;
  if (!campaign) return;
  const { earned, total } = campaignSpiritResult(campaign, profile.spirit);
  if (!window.confirm("Завершить кампанию и начать сначала? Заработано за кампанию: " + earned +
    ". К распределению с бонусами: " + total + ".")) return;
  closeCampaignToSpirit();
};

function campaignSpiritBreakdown(campaign) {
  const members = [...new Map([...(campaign.reserveCompanions ?? []), ...(campaign.companions ?? [])]
    .map(member => [member.id ?? member.name, member])).values()];
  const recruited = new Set(members.map(member => member.id ?? member.name).filter(Boolean));
  if (campaign.stationDialogue?.anyaJoined) recruited.add("station-anya");
  if (campaign.stationDialogue?.recruits?.igor?.joined) recruited.add("station-igor");
  if (campaign.stationDialogue?.recruits?.["Майкл, помощник Серова"]?.joined ||
      campaign.stationDialogue?.recruits?.["Михаил, помощник Серова"]?.joined) recruited.add("station-mikhail");
  const levelUps = Math.max(0, (campaign.hero.level ?? 1) - (campaign.spiritStartLevel ?? 1)) +
    members.reduce((sum, member) => sum + Math.max(0, (member.level ?? 1) -
      (member.spiritStartLevel ?? (member.id === "station-igor" ? 2 : 1))), 0);
  const tracked = campaign.spiritEvents ?? { levels: levelUps, recruits: recruited.size,
    burials: campaign.buriedCompanionIds?.length ?? 0 };
  const legacy = Math.max(0, (campaign.spiritEarned ?? 0) - tracked.levels - tracked.recruits - tracked.burials);
  return { ...tracked, legacy, missions: campaign.completedMainMissionCount ?? 0 };
}

function recordSpiritEvent(campaign, type, count = 1) {
  if (!count) return {};
  const { legacy, missions, ...events } = campaignSpiritBreakdown(campaign);
  events[type] += count;
  return { spiritEvents: events,
    spiritEarned: legacy + events.levels + events.recruits + events.burials };
}

function campaignSpiritResult(campaign, spirit) {
  const breakdown = campaignSpiritBreakdown(campaign);
  const earned = Object.values(breakdown).reduce((sum, value) => sum + value, 0);
  const previous = spirit.lastCampaignEarned ?? spirit.lastEarned;
  const consolation = Number(previous != null && earned < previous);
  const achievementBonuses={rebirth:1,testBattle:Number((spirit.playerAchievements??[]).includes('hex-training'))};
  return {earned,consolation,total:earned+achievementBonuses.rebirth+achievementBonuses.testBattle+consolation,breakdown,achievementBonuses};
}

function campaignDefeatArt(campaign, random = Math.random) {
  const battle = campaign.technopark;
  const reason = campaign.lossReason ?? "";
  const legacyCause = /ловушк/i.test(reason) ? "trap" :
    /аномали/i.test(reason) ? "anomaly" : /падени|сорвал|упал/i.test(reason) ? "fall" : null;
  const defeat = campaign.defeatContext ?? (legacyCause ? {
    environment: campaign.resourceQuest?.stage === "road" || campaign.resourceQuest?.stage === "site"
      ? "surface" : battle?.environment ?? "tunnel",
    cause: legacyCause
  } : battle?.stage === "defeat" && !reason ? {
    environment: battle.environment ?? "tunnel",
    cause: battle.enemyType ?? (["rats", "guard"].includes(battle.kind) ? "monsters" : null)
  } : null);
  const mapped = { trap: "humans", anomaly: "monsters", fall: "monsters", accident: "monsters" }[defeat?.cause] ?? defeat?.cause;
  const cause = ["humans", "monsters"].includes(mapped) ? mapped : random() < .5 ? "monsters" : "humans";
  const environment = defeat?.environment ?? (["road", "site", "route"].includes(campaign.resourceQuest?.stage)
    ? "surface" : battle?.environment);
  const location = ["surface", "outdoor", "open"].includes(environment) ? "surface" : "tunnel";
  return "defeat-art/" + location + "-" + cause + ".png";
}

function openCampaignDefeat(reason) {
  const art = get("campaign-defeat-art");
  const source = campaignDefeatArt(profile.campaign);
  art.hidden = !source;
  if (source) art.src = source;
  else art.removeAttribute("src");
  get("campaign-defeat-reason").textContent = reason;
  get("collect-spirit").onclick = () => closeCampaignToSpirit(reason);
  show("campaign-defeat", "campaign-defeat-title");
}

function closeCampaignToSpirit(loss = "") {
  const { campaign, spirit } = profile;
  if (!campaign) return false;
  const { earned, consolation, total, breakdown } = campaignSpiritResult(campaign, spirit);
  const nextSpirit = {
    ...spirit,playerAchievements:[...new Set([...(spirit.playerAchievements??[]),'rebirth'])], lastLoss: loss, lastEarned: total, lastCampaignEarned: earned, lastConsolation: consolation,
    lastBreakdown: breakdown, upgrades: {}, singleCampaignUpgrades: true,
    revealed: true, experience: spirit.experience + total, level: spirit.level + total, points: total
  };
  if (!save({ ...profile, spirit: nextSpirit, campaign: null })) return false;
  openSpirit();
  return true;
}

function openSpirit() {
  const { spirit } = profile;
  get("spirit-loss").hidden = !spirit.lastLoss;
  get("spirit-loss").textContent = spirit.lastLoss ?? "";
  get("spirit-progress").textContent = "Уровень " + spirit.level + " · опыт " + spirit.experience +
    " · очки духа " + spirit.points;
  get("spirit-last-earned").textContent = spirit.lastCampaignEarned != null ?
    "Заработано за кампанию: " + spirit.lastCampaignEarned +
      " · к распределению с бонусами: " + spirit.lastEarned + "." : spirit.lastEarned == null ? "" :
      "За завершённую кампанию получено очков Духа: " + spirit.lastEarned + ".";
  const result = spirit.lastBreakdown;
  renderList("spirit-breakdown", [
    ["Повышения уровня основного героя и компаньонов · +1 за каждый уровень", result ? "+" + result.levels : "1 за уровень"],
    ["Новые постоянные компаньоны · +1 за каждого", result ? "+" + result.recruits : "1 за компаньона"],
    ["Похороны компаньонов · +1 за каждые", result ? "+" + result.burials : "1 за компаньона"],
    ["Выполненные задания после обучения · +1 за каждое", result ? "+" + result.missions : "1 за задание"],
    ...(result?.legacy ? [["Другие очки из старого сохранения", "+" + result.legacy]] : []),
    ...(result ? [["Достижение: перерождение", "+1"]] : []),
    ...((spirit.playerAchievements??[]).includes("hex-training")?[["Достижение: три победы в тестовом бою", "+1 к каждому расчёту"]]:[]),
    ...(spirit.lastConsolation ? [["Результат ниже предыдущей кампании", "+1"]] : [])
  ]);
  const list = get("spirit-upgrades");
  list.replaceChildren(...spiritUpgrades.map(upgrade => {
    const rank = spiritRank(upgrade.id);
    const cost = upgrade.costs ? upgrade.costs[rank] : upgrade.cost;
    const label = upgrade.label + " · куплено " + rank;
    return rosterButton(label + (cost == null ? " · максимум" : " · цена " + cost),
      () => buySpiritUpgrade(upgrade.id), cost == null || spirit.points < cost || Boolean(profile.campaign));
  }));
  show("spirit", "spirit-title");
}

function buySpiritUpgrade(id) {
  const { spirit, campaign } = profile;
  const upgrade = spiritUpgrades.find(choice => choice.id === id);
  if (!upgrade || !spirit.revealed || campaign) return;
  const rank = spiritRank(id);
  const cost = upgrade.costs ? upgrade.costs[rank] : upgrade.cost;
  if (cost == null || spirit.points < cost) return;
  if (save({ ...profile, spirit: { ...spirit, singleCampaignUpgrades: true, points: spirit.points - cost,
    upgrades: { ...spirit.upgrades, [id]: rank + 1 } } })) openSpirit();
}

get("open-spirit").onclick = openSpirit;
get("spirit-new-game").onclick = () => get("new-game").click();

for (const button of document.querySelectorAll("[data-back]")) {
  button.onclick = () => {
    if (activeScreen === "settings" && gameSettingsReturn) {
      const previous = gameSettingsReturn;
      gameSettingsReturn = null;
      show(previous);
      return;
    }
    show("menu", "new-game");
  };
}

const reservedTemplateSlots = 3;

function renderTemplates() {
  const options = get("preset-options");
  get("start-preset").disabled = true;
  options.replaceChildren(...Array.from({ length: Math.max(reservedTemplateSlots, profile.templates.length) }, (_, index) => {
    const hero = templateWithoutSpirit(profile.templates[index]);
    const label = makeRadio("preset", String(index), hero ? "" : (index + 1) + ". Свободный слот");
    const available = hero && rpgNationalityChoices.some(option => option.id === hero.nationality);
    label.firstElementChild.disabled = !available;
    if (hero) {
      const info = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = (index + 1) + ". " + hero.name;
      const identity = document.createElement("span");
      identity.className = "choice-detail";
      const nationality = nationalityChoices.find(option => option.id === hero.nationality)?.label;
      const profession = get("profession-options").querySelector('input[value="' + hero.profession + '"]')
        ?.closest("label").querySelector("strong").textContent;
      identity.textContent = [hero.age + " лет", nationality, profession].filter(Boolean).join(" · ");
      if (!available) identity.textContent += " · происхождение недоступно для новой кампании";
      const stats = document.createElement("span");
      stats.className = "choice-detail preset-stats";
      stats.textContent = attributes.map(([key, name]) => name + " " + hero.attributes[key]).join(" · ");
      info.append(title, identity, stats);
      label.append(info);
    }
    if (!hero) return label;
    const row = document.createElement("div");
    row.className = "preset-row";
    const remove = rosterButton("−", () => {
      const templates = profile.templates.filter((template, slot) => template && slot !== index);
      if (save({ ...profile, templates })) renderTemplates();
    });
    remove.className = "preset-remove";
    remove.setAttribute("aria-label", "Удалить шаблон " + hero.name);
    remove.title = "Удалить шаблон";
    row.append(label, remove);
    return row;
  }));
}

get("preset-options").onchange = () => { get("start-preset").disabled = false; };
get("start-preset").onclick = () => {
  const selected = get("preset-options").querySelector("input:checked");
  const hero = selected && profile.templates[Number(selected.value)];
  if (hero) startCampaign(structuredClone(hero), profile.templates);
};

for (const option of document.querySelectorAll('input[name="age"]')) {
  option.onchange = () => {
    draft.ageGroup = option.value;
    draft.portrait = null;
    get("confirm-age").disabled = false;

  };
}

get("confirm-age").onclick = () => {
  if (!draft.ageGroup) return;
  if (!displayedNationalities.length) rotateNationalities();
  renderPortraits();
  updateIdentity();
  show("identity", "identity-title");
};

function makeRadio(name, value, labelText) {
  const label = document.createElement("label");
  label.className = "choice";
  const input = document.createElement("input");
  input.type = "radio";
  input.name = name;
  input.value = value;
  input.required = true;
  label.append(input, labelText);
  return label;
}

function rotateNationalities() {
  const previous = new Set(displayedNationalities.map(option => option.id));
  const pool = rpgNationalityChoices.filter(option => !previous.has(option.id));
  displayedNationalities = Array.from({ length: 5 }, () => {
    const index = Math.floor(Math.random() * pool.length);
    return pool.splice(index, 1)[0];
  });
  draft.nationality = null;
  get("nationality-options").replaceChildren(...displayedNationalities.map(
    option => {
    const details = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = option.label;
    details.append(title);
    for (const [label, value] of [["Плюсы", option.description], ["Минусы", option.restriction]]) {
      const row = document.createElement("span");
      row.className = "choice-detail";
      row.textContent = label + ": " + (value || "Нет");
      details.append(row);
    }
    const choice = makeRadio("nationality", option.id, "");
    choice.append(details);
    return choice;
  }
  ));
}

function renderPortraits() {
  get("portrait-hint").hidden = Boolean(draft.gender);
  const pool = portraits[draft.ageGroup][draft.gender] ?? [];
  const variants = pool.slice(portraitOffset).concat(pool.slice(0, portraitOffset)).slice(0, 6);
  if (!variants.some(([atlas, cell]) => atlas + "-" + cell === draft.portrait)) draft.portrait = null;
  get("portrait-options").replaceChildren(...variants.map(([atlas, cell], index) => {
    const label = makeRadio("portrait", atlas + "-" + cell, "Портрет " + (index + 1));
    const input = label.firstElementChild;
    input.checked = input.value === draft.portrait;
    const art = document.createElement("span");
    art.className = "portrait-art";
    art.setAttribute("aria-hidden", "true");
    paintPortrait(art, atlas, cell);
    label.append(art);
    return label;
  }));
}

function updateIdentity() {
  get("confirm-identity").disabled = !(draft.nationality && draft.gender && draft.portrait);

}

get("back-to-origin").onclick = () => show("origin", "origin-title");
get("reroll-nationalities").onclick = () => {
  rotateNationalities();
  portraitOffset = (portraitOffset + 3) % 9;
  renderPortraits();
  updateIdentity();
  get("nationality-status").textContent = "Новые варианты: " + displayedNationalities.map(option => option.label).join(", ");
};
get("identity-form").onchange = ({ target }) => {
  draft[target.name] = target.value;
  if (target.name === "gender") {
    draft.portrait = null;
    renderPortraits();
  }
  updateIdentity();
};
get("identity-form").onsubmit = event => {
  event.preventDefault();
  if (get("confirm-identity").disabled) return;
  show("profession", "profession-title");
};

get("back-from-legend").onclick = () => show("menu", "continue");
function openLegendSelection() {
  const options = get("legend-options");
  options.replaceChildren();
  get("confirm-legend").disabled = true;
  const offered = profile.pendingCampaignStart?.legends ?? [];
  for (const legend of offered.map(id => heroLegends.find(entry => entry.id === id)).filter(Boolean)) {
    const choice = makeRadio("legend", legend.id, "");
    const details = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = legend.title;
    details.append(title);
    for (const text of [legend.story, "Плюсы: " + legend.plus, "Минусы: " + legend.minus]) {
      const row = document.createElement("span");
      row.className = "choice-detail";
      row.textContent = text;
      details.append(row);
    }
    choice.append(details);
    options.append(choice);
  }
  show("legend", "legend-title");
}

get("legend-form").onchange = () => { get("confirm-legend").disabled = false; };
get("legend-form").onsubmit = event => {
  event.preventDefault();
  const pending = profile.pendingCampaignStart;
  const legend = get("legend-form").querySelector("input:checked")?.value;
  if (pending?.legends.includes(legend)) createCampaign({ ...pending.hero, legend }, profile.templates);
};

function renderLegendIntro(id) {
  const legend = heroLegends.find(entry => entry.id === id);
  const [image, origin] = legendOpenings[id];
  get("legend-intro-title").textContent = legend.title;
  get("legend-intro-art").src = image;
  get("legend-intro-story").textContent = legend.story;
  get("legend-intro-origin").textContent = origin;
  show("legend-intro", "legend-intro-title");
}

const attributeBudget = 8;
const attributeMaximum = 6;
const attributes = [
  ["strength", "Сила", "+30 стартового здоровья за очко. Влияет на урон в ближнем бою. Для атлетики берётся, если выше Ловкости."],
  ["agility", "Ловкость", "Влияет на уклонение, инициативу и скрытность. Для атлетики берётся, если выше Силы."],
  ["intelligence", "Интеллект", "+1 стартовый навык за очко. Помогает в науке, инженерии, оружейном деле и работе с ловушками."],
  ["perception", "Восприятие", "+20 A и +1 плюшка за очко при создании. Влияет на внимательность, разговор, торговлю, медицину и выживание."]
];


function pointsLeft() {
  return attributeBudget + spiritRank("attributes") - Object.values(draft.attributes).reduce((sum, value) => sum + value, 0);
}

function updateProfession() {
  const remaining = pointsLeft();
  get("points-left").textContent = remaining;
  get("attribute-budget").textContent = attributeBudget + spiritRank("attributes");
  get("starting-hp").textContent = 120 + 30 * startingAttribute("strength") + (draftOrigin()?.hp ?? 0) + 20 * spiritRank("health");
  for (const [key] of attributes) {
    get(key + "-value").textContent = draft.attributes[key];
    get(key + "-minus").disabled = draft.attributes[key] === 0;
    get(key + "-plus").disabled = remaining === 0 || draft.attributes[key] >= attributeMaximum;
  }
  get("confirm-profession").disabled = !draft.profession || remaining !== 0;
}

for (const [key, title, description] of attributes) {
  const row = document.createElement("div");
  row.className = "attribute-row";
  const label = document.createElement("span");
  label.textContent = title;
  const value = document.createElement("output");
  value.id = key + "-value";
  const minus = document.createElement("button");
  const plus = document.createElement("button");
  for (const [button, step, suffix, symbol] of [[minus, -1, "minus", "−"], [plus, 1, "plus", "+"]]) {
    button.id = key + "-" + suffix;
    button.textContent = symbol;
    button.setAttribute("aria-label", (step < 0 ? "Уменьшить: " : "Увеличить: ") + title);
    button.onclick = () => {
      if ((step < 0 && draft.attributes[key] === 0) || (step > 0 && (pointsLeft() === 0 || draft.attributes[key] >= attributeMaximum))) return;
      draft.attributes[key] += step;
      updateProfession();
    };
  }
  const help = document.createElement("span");
  help.id = key + "-description";
  help.className = "attribute-description";
  help.textContent = description;
  minus.setAttribute("aria-describedby", help.id);
  plus.setAttribute("aria-describedby", help.id);
  row.append(label, minus, value, plus, help);
  get("attribute-options").append(row);
}

get("profession-options").onchange = ({ target }) => {
  draft.profession = target.value;
  updateProfession();
};
get("profession-back-to-identity").onclick = () => show("identity", "identity-title");
get("confirm-profession").onclick = () => {
  if (draft.profession && pointsLeft() === 0) {
    renderSkills();
    show("skills", "skills-title");
  }
};
get("back-to-profession").onclick = () => show("profession", "profession-title");

const startingLevel = 1;
const skillGroups = {
  "combat-skills": [
    ["lightWeapons", "Лёгкое оружие"],
    ["heavyWeapons", "Тяжёлое оружие"],
    ["energyWeapons", "Энергооружие"],
    ["melee", "Ближний бой"],
    ["throwing", "Метательное"]
  ],
  "civil-skills": [
    ["athletics", "Атлетика", ["strength", "agility"], "Лазанье по стенам, плавание, прыжки, бегство и тяжёлые физические нагрузки. Бонус даёт больший из Силы и Ловкости."],
    ["stealth", "Прятаться", "agility"],
    ["thievery", "Воровские умения", "agility"],
    ["speech", "Разговор", "perception"],
    ["trade", "Торговля", "perception"],
    ["medicine", "Медицина", "perception"],
    ["awareness", "Внимательность", "perception"],
    ["survival", "Выживание", "perception"],
    ["science", "Наука", "intelligence"],
    ["gunsmithing", "Оружейное дело", "intelligence"],
    ["traps", "Ловушки", "intelligence"],
    ["engineering", "Инженерия", "intelligence"],
    ["tunnelLore", "Знание тоннелей", "perception"]
  ]
};

function skillLimit() {
  return 2 + startingAttribute("intelligence") + (draftOrigin()?.skillSlots ?? 0) + spiritRank("skills");
}

function updateSkillSelection() {
  const count = draft.skills.size;
  const limit = skillLimit();
  get("skill-progress").textContent = "Выбрано " + count + " из " + limit +
    " (Интеллект с учётом происхождения: " + startingAttribute("intelligence") + ")";
  for (const input of document.querySelectorAll('input[name="starting-skill"]')) {
    input.disabled = !input.checked && count >= limit;
  }
  get("confirm-skills").disabled = count !== limit;

}

function renderSkills() {
  for (const [group, skills] of Object.entries(skillGroups)) {
    const choices = skills.filter(([id]) => id !== "energyWeapons").map(([id, title, attribute, description]) => {


      const label = document.createElement("label");
      label.className = "choice";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.name = "starting-skill";
      input.checked = draft.skills.has(id);
      input.onchange = () => {
        if (input.checked) draft.skills.add(id);
        else draft.skills.delete(id);
        updateSkillSelection();
      };
      const total = skillValue(id, attribute);
      const details = document.createElement("span");
      details.textContent = title + " — " + total;
      if (description) {
        const help = document.createElement("span");
        help.className = "choice-detail";
        help.textContent = description;
        details.append(help);
      }
      label.append(input, details);
      return label;
    });
    get(group).replaceChildren(...choices);
  }
  updateSkillSelection();
}

get("confirm-skills").onclick = () => {
  if (draft.skills.size !== skillLimit()) return;
  renderPerks();
  show("perks", "perks-title");
};


function renderPerks() {
  const options = startingPerks[draft.profession];
  if (!options.some(option => option.id === draft.perk)) draft.perk = null;
  const profession = get("profession-options").querySelector("input:checked");
  get("perk-profession").textContent = profession.closest("label").querySelector("strong").textContent;
  get("perk-options").replaceChildren(...options.map(option => {
    const details = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = option.title;
    const description = document.createElement("span");
    description.className = "choice-detail";
    description.textContent = rpgPerkDescription(option);
    details.append(title, description);

    const choice = makeRadio("starting-perk", option.id, "");
    choice.firstElementChild.checked = option.id === draft.perk;
    choice.append(details);
    return choice;
  }));
  get("confirm-perk").disabled = !draft.perk;

}

get("perk-options").onchange = ({ target }) => {
  draft.perk = target.value;
  get("confirm-perk").disabled = false;

};
get("confirm-perk").onclick = () => {
  if (!draft.perk) return;
  renderReview();
  show("review", "review-title");
};
get("back-to-skills").onclick = () => show("skills", "skills-title");

function skillValue(id, attribute) {
  const aptitude = attribute ? Math.max(...[attribute].flat().map(improvedAttribute)) : 0;
  const ageBonus = (attribute && draft.ageGroup === "older") ||
    (id === "melee" && draft.ageGroup === "young");
  return startingLevel + aptitude + Number(Boolean(ageBonus)) + (purchases.skills[id]?.bonus ?? 0) +
    (draftOriginSkillModifiers()[id] ?? 0) + legendSkillModifier(draft, id);
}

function draftOriginSkillModifiers() {
  if (draft.nationality !== "kazan_craftsman") return draftOrigin()?.skills ?? {};
  const [first, second, third, combat] = draft.kazanSkills ?? [];
  const civil = new Set([first, second, third]);
  return Object.fromEntries([...skillGroups["civil-skills"].map(([id]) => [id, civil.has(id) ? 1 : -1]),
    ...(combat ? [[combat, 1]] : [])]);
}

function renderOriginChoices() {
  const container = get("review-origin-choices");
  container.replaceChildren();
  function add(label, rows, value, onChange) {
    const control = document.createElement("label");
    control.textContent = label;
    const select = document.createElement("select");
    select.replaceChildren(new Option("Выбрать", ""), ...rows.map(([id, title]) => new Option(title, id)));
    select.value = value ?? "";
    select.onchange = () => onChange(select.value);
    control.append(select);
    container.append(control);
  }
  if (draft.nationality === "kazan_craftsman") {
    draft.kazanSkills ??= [];
    for (let index = 0; index < 4; index++) {
      const combat = index === 3;
      const rows = skillGroups[combat ? "combat-skills" : "civil-skills"].filter(([id]) =>
        id !== "energyWeapons" && (combat || !draft.kazanSkills.slice(0, 3).some((other, i) => i !== index && id === other)));
      add(combat ? "Боевой навык +1" : "Мирный навык +1 · " + (index + 1), rows, draft.kazanSkills[index], value => {
        draft.kazanSkills[index] = value;
        renderOriginChoices();
      });
    }
  }
  if (draft.nationality === "moscow_city_patron") {
    const perks = (startingPerks[draft.profession] ?? []).filter(perk => perk.id !== draft.perk);
    add("Дополнительная перка первого уровня", perks.map(perk => [perk.id, perk.title]), draft.originPerk,
      value => { draft.originPerk = value; });
  }
}

function paintPortrait(element, atlas, cell) {
  element.style.backgroundImage = 'url("portraits-' + atlas + '-small.jpg")';
  element.style.backgroundPosition = (cell % 4) * 100 / 3 + "% " + Math.floor(cell / 4) * 100 / 3 + "%";
}

function renderList(id, entries) {
  get(id).replaceChildren(...entries.map(([label, value, remaining]) => {
    const item = document.createElement("li");
    const title = document.createElement("span");
    title.textContent = label;
    const score = document.createElement("strong");
    score.textContent = value;
    if (remaining != null) {
      const current = document.createElement("span");
      current.className = "hero-attribute-remaining";
      current.setAttribute("aria-label", "Осталось " + remaining);
      current.textContent = " (" + remaining + ")";
      score.append(current);
    }
    item.append(title, score);
    return item;
  }));
}

function renderReview() {
  const nationality = draftOrigin();
  const profession = get("profession-options").querySelector("input:checked").closest("label").querySelector("strong").textContent;
  const perk = startingPerks[draft.profession].find(option => option.id === draft.perk);
  const [atlas, cell] = draft.portrait.split("-").map(Number);
  paintPortrait(get("review-portrait"), atlas, cell);
  get("review-identity").textContent = [profession, "уровень " + startingLevel, nationality.label].join(" · ");
  renderOriginChoices();

  get("review-name").value = draft.name ?? nationality.names[draft.gender] ?? "";
  const young = draft.ageGroup === "young";
  const age = get("review-age");
  age.min = young ? 20 : 31;
  age.max = young ? 29 : "";
  age.value = draft.ages?.[draft.ageGroup] ?? (young ? 24 : 35);
  get("review-age-hint").textContent = young ? "Молодой герой · 20–29 лет" : "Герой в возрасте · от 31 года";

  renderList("review-attributes", attributes.map(([key, title]) => [title, improvedAttribute(key)]));
  get("review-hp").textContent = "Здоровье — " + draftHealth();
  get("review-radiation").textContent = "Защита от радиации — " + ((draft.ageGroup === "young" ? 1 : 0) + purchases.radiation);
  renderList("review-skills", Object.values(skillGroups).flat()
    .filter(([id]) => draft.skills.has(id) || purchases.skills[id])
    .map(([id, title, attribute]) => [title, skillValue(id, attribute)]));
  get("review-perk").textContent = "Перк — " + perk.title + ". " + rpgPerkDescription(perk);

  const { money, treats } = availableResources();
  get("review-money").textContent = "Деньги — " + formatMoney(money);
  get("review-treats").textContent = "Плюшки — " + treats;
  updateBonusButton("open-bonus-skills", freeSkillChoices());
}

get("review-name").oninput = ({ target }) => { draft.name = target.value; };
get("review-age").oninput = ({ target }) => {
  if (!target.validity.valid) return;
  draft.ages ??= {};
  draft.ages[draft.ageGroup] = target.valueAsNumber;
};
get("review-age").onblur = ({ target }) => {
  if (!target.validity.valid) target.value = draft.ages?.[draft.ageGroup] ?? (draft.ageGroup === "young" ? 24 : 35);
};
get("back-to-perks").onclick = () => {
  if (purchases.treats || purchases.money) {
    if (!window.confirm("Вернуться к созданию героя и сбросить покупки?")) return;
    purchases = emptyPurchases();
  }
  show("perks", "perks-title");
};

const weaponPriceLimit = 1500;
const affordableWeapons = items => items.filter(item => item.price <= weaponPriceLimit);
const shopSections = [
  ["Оружие", [...shopCatalog.melee, ...shopCatalog.pistols, ...shopCatalog.light]],
  ["Тяжёлое и метательное", [...shopCatalog.heavy, ...shopCatalog.throwing, ...shopCatalog.grenades]],
  ["Броня и шлемы", [...shopCatalog.armor, ...shopCatalog.helmets.filter(item => !item.craftOnly)]],
  ["Предметы", shopCatalog.gear.filter(item => !item.craftOnly)],
  ["Медицина", [...shopCatalog.medicine, ...(shopCatalog.stimulants ?? []), ...(shopCatalog.food ?? [])]
    .filter(item => !item.craftOnly)],
  ["Патроны и заряды", shopCatalog.ammo.filter(item => !item.shopExcluded)]
];
const stationGoods = shopSections.flatMap(([, items]) => items);
const shopAmmoIds = new Set(shopCatalog.ammo.filter(item => !item.shopExcluded).map(item => item.id));
const regularThrowingKnifeId = "tabletopThrow38";
const permanentStationGoods = new Set([
  ...shopAmmoIds,
  ...Object.values(craftingSupplies).map(item => item.id),
  "gasMaskFilter", "bandage", "mushroomTea", "protectiveSuit", regularThrowingKnifeId
]);

function shopCompatibleAmmo() {
  const { items } = shopWallet();
  const ids = Object.keys(items).filter(id => items[id] > 0);
  if (campaignShop) {
    const { hero, companions, reserveCompanions, guest } = profile.campaign;
    for (const member of [hero, ...(companions ?? []), ...(reserveCompanions ?? []), guest]) {
      if (!member) continue;
      ids.push(...Object.values(member.equipment ?? {}), ...(member.quickEquipment?.slots ?? []));
    }
  }
  return new Set(ids.flatMap(id => stationItem(id)?.loading?.types ?? []));
}

function rollStationGoods(period, random = Math.random) {
  const maxPrice = weaponPriceLimit + 250 * period * (period + 1) / 2;
  const packs = {};
  const ids = stationGoods.filter(item => {
    if (permanentStationGoods.has(item.id)) return false;
    const quantity = item.throwingPack ? 3 + Math.floor(random() * 8) : 1;
    if (item.price * quantity > maxPrice || random() >= (item.shopChance ?? 0.5)) return false;
    if (item.throwingPack) packs[item.id] = quantity;
    return true;
  }).map(item => item.id);
  return { period, ids, packs };
}

function shopPackQuantity(item) {
  if (item.id === regularThrowingKnifeId) return 10;
  if (!item.throwingPack) return 1;
  return campaignShop ? profile.campaign.goodsStock?.packs?.[item.id] ?? 3 : 3;
}

function shopQuantityLimit(item, owned = 0) {
  if (item.throwingPack) return shopPackQuantity(item);
  return item.stack || item.id === "gasMaskFilter" ? Infinity : Number(!owned);
}

function stationGoodsAvailable(item) {
  return !item.shopExcluded &&
    (permanentStationGoods.has(item.id) || Boolean(profile.campaign.goodsStock?.ids.includes(item.id)));
}
const stationMarketProductGroups = new Map([
  ...[shopCatalog.medicine, shopCatalog.stimulants ?? [], shopCatalog.food ?? []].flat()
    .map(item => [item.id, "foodMedicine"]),
  ...[shopCatalog.melee, shopCatalog.pistols, shopCatalog.light, shopCatalog.heavy, shopCatalog.throwing, shopCatalog.ammo, shopCatalog.grenades]
    .flat().map(item => [item.id, "weapons"]),
  ...[shopCatalog.armor, shopCatalog.helmets].flat().map(item => [item.id, "armorProtection"]),
  ...shopCatalog.gear.filter(item => item.marketGroup).map(item => [item.id, item.marketGroup])
]);
const workshopArmor = shopCatalog.armor.find(item => item.id === "metalMediumArmor");
const loanedWorkshopArmor = {
  ...workshopArmor, id: "olegLoanArmor", title: workshopArmor.title + " · заём Олега"
};
function craftedEquipmentVariant(base, craftEffects, label, description, changes) {
  return { ...base, ...changes, craftBase: base.id, baseId: base.id, craftEffects,
    id: base.id + ":" + craftEffects.join("+"), title: label,
    description: base.description + " " + description };
}

const craftedEquipment = [
  ...shopCatalog.melee.filter(item => item.hex).flatMap(item => {
    const grip = { ...item.hex, accuracy: (item.hex.accuracy ?? 0) + 5 };
    const accuracy = { ...item.combatStats, accuracyBonus: (item.combatStats?.accuracyBonus ?? 0) + 5 };
    const damage = { min: item.hex.min + 8, max: item.hex.max + 8 };
    return [
      craftedEquipmentVariant(item, ["grip"], item.title + " с обмоткой", "+5 п.п. к точности ближней атаки.",
        {hex: grip, combatStats: accuracy}),
      craftedEquipmentVariant(item, ["sharpened"], "Заточенный «" + item.title + "»", "+8 урона за ближнее попадание.",
        {hex: { ...item.hex, ...damage }}),
      craftedEquipmentVariant(item, ["grip", "sharpened"], "Заточенный «" + item.title + "» с обмоткой",
        "+5 п.п. к точности ближней атаки и +8 урона за попадание.",
        {hex: { ...grip, ...damage }, combatStats: accuracy})
    ];
  }),
  ...[...shopCatalog.pistols, ...shopCatalog.light, ...shopCatalog.heavy].flatMap(item => {
    const canExtend = item.loading?.capacity > 1 && !item.hex?.flame;
    const canScope = item.loading?.types.some(ammo => ["akAmmo", "rifleAmmo", "shotgunAmmo"].includes(ammo)) &&
      !shopCatalog.heavy.includes(item);
    const expanded = { ...item.loading, capacity: Math.ceil((item.loading?.capacity ?? 0) * 4 / 3) };
    return [
      ...(canExtend ? [craftedEquipmentVariant(item, ["extendedMagazine"], item.title + " с расширенным магазином",
        "Ёмкость магазина увеличена на треть с округлением вверх.", { loading: expanded })] : []),
      ...(canScope ? [craftedEquipmentVariant(item, ["scope"], item.title + " с оптикой",
        "Подготовка снайперского выстрела в бою.", {})] : []),
      ...(canExtend && canScope ? [craftedEquipmentVariant(item, ["extendedMagazine", "scope"],
        item.title + " с расширенным магазином и оптикой", "Расширенный магазин и подготовка снайперского выстрела.",
        { loading: expanded })] : [])
    ];
  }),
  ...shopCatalog.armor.flatMap(item => [
    craftedEquipmentVariant(item, ["motionSensor"], item.title + " с сигнализатором",
      "+2 к обнаружению движущихся угроз.", {movingThreatDetection: 2}),
    craftedEquipmentVariant(item, ["autoStimulator"], item.title + " с автостимулятором",
      "Ручная активация в бою за 1 Силу. Один раз за цикл.", {}),
    craftedEquipmentVariant(item, ["motionSensor", "autoStimulator"], item.title + " с сигнализатором и автостимулятором",
      "+2 к обнаружению угроз. Ручная активация автостимулятора за 1 Силу.", {movingThreatDetection: 2})
  ])
];
const ammoConversions = {
  pst: { label: "ПСЦТ", accuracyBonus: -5, damageBonus: 20 },
  accurate1: { label: "Точные I", accuracyBonus: 5, damageBonus: 0 },
  accurate2: { label: "Точные II", accuracyBonus: 10, damageBonus: 0 },
  power1: { label: "Усиленные I", accuracyBonus: 0, damageBonus: 10 },
  power2: { label: "Усиленные II", accuracyBonus: 0, damageBonus: 20 }
};
const convertibleAmmoIds = new Set(["pistolAmmo", "ttAmmo", "rifleAmmo", "akAmmo", "shotgunAmmo"]);
const craftedAmmo = shopCatalog.ammo.filter(item => convertibleAmmoIds.has(item.id)).flatMap(item =>
  Object.entries(ammoConversions).filter(([effect]) => effect !== "pst" || item.id !== "shotgunAmmo")
    .map(([effect, { label, ...stats }]) => ({ ...item, ...stats, id: item.id + ":" + effect,
      ammoBase: item.id, title: item.title + " · " + label,
      description: label + ". Точность " + stats.accuracyBonus + " п.п. · урон +" + stats.damageBonus +
        ". Повторная переработка недоступна." })));
const craftedMedicine = [
  { id: "smokeGrenade", title: "Дымовая граната", description: "Дым на 5 раундов. −5 п.п. точности за каждую задымлённую клетку.", stack: true },
  { id: "regenerationSalve", title: "Мазь регенерации", description: "60–120 НР вне боя без расхода Силы.", stack: true },
  { id: "mushroomInfusion", title: "Настой из грибов", description: "На станции снимает 1–4 + Сила РАД, даёт 50 опыта и навсегда отнимает 3 макс. НР.", stack: true },
  { id: "foodSupplements", title: "Пищевые добавки", description: "+30 к текущим и максимальным НР до следующего цикла.", stack: true, bulk: true },
  ...Array.from({ length: 20 }, (_, index) => {
    const charges = index + 1;
    return { id: "medicalKit" + charges, title: "Основной меднабор · " + charges + "/20",
      description: "10 + 10 × Медицина лучшего медика отряда. Одно применение расходует 1 Силу.",
      medicineCharges: charges, stack: true };
  })
].map(item => ({ ...item, icon: shopCatalog.medicine[0].icon }));
const craftedTools = [
  ["repairKit", "Полевой ремонтный набор", "repair", 2, 4],
  ...[2, 4, 6].map(bonus => ["lockpick" + bonus + "x", "Отмычки +" + bonus, "lockpick", bonus, 5])
].flatMap(([toolBase, title, toolKind, toolBonus, count]) =>
  Array.from({ length: count }, (_, index) => ({
    id: toolBase + (index + 1), title: title + " · " + (index + 1) + "/" + count,
    description: "Бонус +" + toolBonus + " к подходящей проверке. Заряд расходуется при каждой попытке.",
    toolBase, toolKind, toolBonus, toolCharges: index + 1, stack: true, bulk: true, icon: shopCatalog.gear[0].icon
  })));
const shopItems = [...Object.values(shopCatalog).flat(), loanedWorkshopArmor, ...craftedEquipment, ...craftedAmmo,
  ...craftedMedicine, ...craftedTools];

function stationAmmoConversion(item, effect, cost) {
  if (!convertibleAmmoIds.has(item.id)) return null;
  const output = effect === "fineShot"
    ? item.id === "shotgunAmmo" && shopCatalog.ammo.find(ammo => ammo.id === "fineShot")
    : craftedAmmo.find(ammo => ammo.id === item.id + ":" + effect);
  return output ? { inputQuantity: 10, supplies: { gunsmithingSupplies: cost },
    output: { [output.id]: 10 } } : null;
}
const stationRarities = ["", "rare", "unique", "epic"];
const stationQualityMultipliers = [1, 2, 3.5, 6, 8, 11];

function stationItemId(id, quality = 0, rarity = "", serial = "", condition = "") {
  if (condition) return [id, quality, rarity, serial, condition].join("@");
  if (serial) return [id, quality, rarity, serial].join("@");
  return quality || rarity ? [id, quality, rarity].join("@") : id;
}

function stationItem(id) {
  if (!id) return null;
  const [variantId, grade, lootRarity = "", serial = "", condition = ""] = id.split("@");
  const defective = condition === "defective";
  const catalogItem = shopItems.find(item => item.id === variantId);
  const baseId = catalogItem?.baseId ?? variantId;
  const trophy = drawTechnoparkReward.item(baseId);
  if (!catalogItem && !trophy) return null;
  const item = catalogItem ?? { title: trophy.name, price: trophy.value, description: trophy.description ?? "Трофей из вылазки.",
    icon: expeditionHabarIcons[baseId] ?? "M5 8h14v12H5zM8 8V5h8v3" };
  const quality = Math.max(0, Math.min(5, Number.parseInt(grade, 10) || 0));
  const originalValue = defective ? item.price * 0.8 : item.baseValue ?? item.price;
  const priceBonus = (item.craftEffects?.includes("sharpened") ? 5 : 0) +
    (item.craftEffects?.includes("extendedMagazine") ? 10 : 0) +
    (item.craftEffects?.includes("autoStimulator") ? 25 : 0) + (item.craftEffects?.includes("scope") ? 10 : 0);
  const markup = 1 + priceBonus / 100;
  const loading = item.loading ? { ...item.loading, types: [...new Set([...item.loading.types,
    ...(item.loading.types.includes("shotgunAmmo") ? ["fineShot"] : []),
    ...craftedAmmo.filter(ammo => item.loading.types.includes(ammo.ammoBase)).map(ammo => ammo.id)])] } : undefined;
  const baseValue = originalValue == null ? undefined : Math.round(originalValue * stationQualityMultipliers[quality] * markup);
  const armor = quality && shopCatalog.armor.some(entry => entry.id === baseId)
    ? { armor: (item.combatStats?.armor ?? 0) + 7 * quality, thermalArmor: (item.combatStats?.thermalArmor ?? 0) + 5 * quality }
    : {};
  if (defective && !item.hex) {
    armor.armor = Math.max(0, (armor.armor ?? item.combatStats?.armor ?? 0) - 7);
    armor.thermalArmor = Math.max(0, (armor.thermalArmor ?? item.combatStats?.thermalArmor ?? 0) - 5);
  }
  const hex = item.hex && (quality || defective) ? { ...item.hex, min: item.hex.min + 10 * quality,
    max: item.hex.max + 10 * quality, accuracy: (item.hex.accuracy ?? 0) - (defective ? 5 : 0) } : item.hex;
  const familiarity = serial ? Object.values(profile.campaign?.hunterWeaponFamiliarity?.[serial] ?? {}) : [];
  const trained = Math.max(0, ...familiarity);
  return { ...item, loading, id, variantId, baseId, quality, lootRarity, serial, condition, originalValue, baseValue,
    title: item.title + (quality ? " +" + quality : "") + (defective ? " · с изъяном" : "") +
      (trained ? " · охотник +" + trained + " урона" : ""),
    rarity: item.rarity ?? trophy?.rarity,
    upgradeLimit: item.upgradeLimit ?? trophy?.upgradeLimit,
    special: item.rainbowBorder || trophy?.rainbowBorder || ["special", "pet"].includes(trophy?.type),
    combatStats: { ...item.combatStats, ...armor, ...(defective && item.hex ? {
      accuracyBonus: (item.combatStats?.accuracyBonus ?? 0) - 5 } : {}) },
    hex };
}

function stationItemUpgradeLimit(item) {
  return Math.min(item.upgradeLimit ?? 3, item.quality >= 1 ? 3 : 2);
}

function applyStationItemColor(element, item) {
  if (!item) return;
  if (drawTechnoparkReward.item(item.baseId ?? item.id)?.type === "habar") {
    element.classList.add("inventory-habar");
    return;
  }
  const rank = Math.max(stationRarities.indexOf(item.rarity), stationRarities.indexOf(item.lootRarity),
    Math.min(3, item.craftEffects?.length ?? 0), item.quality > 1 ? 3 : item.quality === 1 ? 1 : 0);
  if (item.special) element.classList.add("special-item-border");
  else if (rank > 0) element.classList.add("tier-" + rank);
}
let shopCategory = 0;
let selectedShopItem = null;
let selectedReturnItem = null;
const tradeBuy = new Map();
const tradeSell = new Map();

shopSections.forEach(([title], index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = title;
  button.onclick = () => {
    shopCategory = index;
    selectedShopItem = null;
    renderShopGoods();
  };
  get("shop-categories").append(button);
});

function emptyPurchases() {
  return { money: 0, treats: 0, attributes: {}, health: 0, radiation: 0, freeSkillsUsed: 0, skills: {}, items: {} };
}

let purchases = emptyPurchases();

function draftOrigin() {
  return rpgNationalityChoices.find(option => option.id === draft.nationality);
}

function startingAttribute(key) {
  return Math.max(0, draft.attributes[key] + (draftOrigin()?.attributes[key] ?? 0));
}

function improvedAttribute(key) {
  return startingAttribute(key) + (purchases.attributes[key] ?? 0);
}

function draftHealth() {
  return 120 + 30 * startingAttribute("strength") + 10 * (purchases.attributes.strength ?? 0) +
    purchases.health + (draftOrigin()?.hp ?? 0) + 20 * spiritRank("health");
}

// Store money in tenths of A, as in the catalog.
function availableResources() {
  const nationality = draftOrigin();
  return {
    money: 2000 + 200 * startingAttribute("perception") + 10 * (nationality?.money ?? 0) + 200 * spiritRank("money") - purchases.money,
    treats: 3 + improvedAttribute("perception") + (purchases.attributes.intelligence ?? 0) +
      (nationality?.treats ?? 0) + spiritRank("treats") - purchases.treats
  };
}

function formatMoney(value) {
  return (value / 10).toLocaleString("ru-RU") + " A";
}

function makePurchase(title, costLabel, disabled, buy) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = title + " · " + costLabel;
  button.disabled = disabled;
  button.onclick = buy;
  return button;
}

function renderUpgrades() {
  const { treats } = availableResources();
  get("upgrade-balance").textContent = "Плюшки — " + treats;
  const skills = Object.values(skillGroups).flat();
  renderLearnSkill(skills);
  const options = skills.flatMap(([id, title]) => {
    const bonus = purchases.skills[id]?.bonus ?? 0;
    const known = draft.skills.has(id) || Boolean(purchases.skills[id]);
    if (!known || bonus === 2) return [];
    const cost = bonus === 1 ? 4 : 2;
    const action = bonus === 1 ? "Мастерский навык" : "Любимый навык";
    return [makePurchase(action + " — " + title, cost + " пл.", treats < cost, () => {
      buyUpgrade(cost, () => { purchases.skills[id] = { bonus: bonus + 1 }; });
    })];
  });
  const statOptions = attributes.map(([key, title]) => {
    const value = improvedAttribute(key);
    const cost = attributeTreatCost(value);
    return makePurchase(title + " +1 (" + value + ")", cost + " пл.", treats < cost, () => {
      buyUpgrade(attributeTreatCost(improvedAttribute(key)), () => {
        purchases.attributes[key] = (purchases.attributes[key] ?? 0) + 1;
      });
    });
  });
  const health = makePurchase("Здоровье +10", "1 пл.", treats < 1, () => {
    buyUpgrade(1, () => { purchases.health += 10; });
  });
  const radiation = makePurchase("Защита от радиации +1", "4 пл.", treats < 4, () => {
    buyUpgrade(4, () => { purchases.radiation += 1; });
  });
  get("upgrade-stats").replaceChildren(...statOptions, health, radiation);
  get("upgrade-options").replaceChildren(...options);
}

function freeSkillChoices() {
  const perk = startingPerks[draft.profession]?.find(option => option.id === draft.perk);
  const nationality = draftOrigin();
  return (purchases.attributes.intelligence ?? 0) + (perk?.bonusSkillChoices ?? 0) +
    (nationality?.bonusSkillChoices ?? 0) - purchases.freeSkillsUsed;
}

function renderLearnSkill(skills) {
  const unknown = skills.filter(([id]) => !draft.skills.has(id) && !purchases.skills[id]);
  const select = get("learn-skill-select");
  const selection = select.value;
  select.replaceChildren(new Option(unknown.length ? "Выбери навык" : "Все навыки изучены", ""),
    ...unknown.map(([id, title]) => new Option(title, id)));
  if (unknown.some(([id]) => id === selection)) select.value = selection;
  select.disabled = !unknown.length;
  const selected = unknown.find(([id]) => id === select.value);
  get("learn-skill-description").textContent = selected?.[3] ?? "";
  get("learn-skill-description").hidden = !selected?.[3];
  const button = get("buy-skill");
  button.textContent = "Изучить за 2 плюшки";
  button.disabled = !select.value || availableResources().treats < 2;
}

get("learn-skill-select").onchange = () => renderLearnSkill(Object.values(skillGroups).flat());
get("buy-skill").onclick = () => {
  const id = get("learn-skill-select").value;
  if (!id || draft.skills.has(id) || purchases.skills[id]) return;
  buyUpgrade(2, () => {
    purchases.skills[id] = { bonus: 0 };

  });
};

function buyUpgrade(cost, apply) {
  if (availableResources().treats < cost) return;
  purchases.treats += cost;
  apply();
  renderUpgrades();
}

const shopPageSize = 25;

function shopWallet() {
  const hero = profile.campaign?.hero;
  return campaignShop ? { money: hero.resources?.money ?? 0, items: sharedCampaignInventory() } :
    { money: availableResources().money, items: purchases.items };
}

function shopIcon(item) {
  const namespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(namespace, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(namespace, "path");
  path.setAttribute("d", expeditionHabarIcons[item.baseId ?? item.id] ?? item.icon);
  icon.append(path);
  return icon;
}

function renderShopSelection() {
  get("shop-detail").querySelector("[data-trader-used]")?.remove();
  const item = selectedShopItem;
  get("shop-detail").hidden = !item;
  for (const cell of get("shop-goods").querySelectorAll("button")) {
    cell.setAttribute("aria-pressed", String(cell.dataset.item === item?.id));
    cell.classList.toggle("trade-marked", tradeBuy.has(cell.dataset.item));
  }
  if (!item) return;
  const { money } = shopWallet();
  if (campaignShop && traderUsedPrice(item) != null) {
    const price = traderUsedPrice(item);
    const button = rosterButton("Купить б/у · " + formatMoney(price), () => applyTraderDeal("buy", item.id), money < price);
    button.dataset.traderUsed = "";
    get("shop-detail").append(button);
  }
  const owned = shopWallet().items[item.id] ?? 0;
  get("shop-item-title").textContent = item.title;
  const pack = shopPackQuantity(item);
  get("shop-item-details").textContent = item.description + (item.throwingPack ? " Доступно: " + pack + " шт." : "");
  get("shop-item-ammo").hidden = !item.ammo;
  get("shop-item-ammo").textContent = item.ammo ? "Боеприпасы — " +
    (item.loading?.types.map(id => stationItem(id).title).join(", ") ?? item.ammo) : "";
  const isAmmo = shopAmmoIds.has(item.id);
  const limit = shopQuantityLimit(item, owned);
  get("shop-ammo-quantity").hidden = limit <= 1;
  const input = get("shop-quantity");
  input.max = Number.isFinite(limit) ? String(limit) : "";
  const quantity = input.valueAsNumber;
  const eligible = money >= 0 && limit > 0;
  const chosen = tradeBuy.get(item.id);
  for (const button of document.querySelectorAll("[data-buy-quantity]")) {
    const preset = Number(button.dataset.buyQuantity);
    button.hidden = (limit <= 1 && preset !== 1) || (preset === 30 && !isAmmo);
    button.disabled = !eligible || preset > limit || chosen === preset;
  }
  get("mark-shop-buy-custom").disabled = !eligible || !Number.isSafeInteger(quantity) || quantity <= 0 || quantity > limit || chosen === quantity;
  const remove = get("unmark-shop-buy");
  remove.hidden = !chosen;
  remove.textContent = "Снять выбор · ×" + (chosen ?? 0);
}

function renderShopGoods() {
  const [section, stock] = shopSections[shopCategory];
  const recipes = campaignShop ? recipeShopItems(profile.campaign) : [];
  const compatibleAmmo = shopCompatibleAmmo();
  const eligible = stock.filter(item => !shopAmmoIds.has(item.id) || compatibleAmmo.has(item.id));
  const available = campaignShop ? eligible.filter(stationGoodsAvailable) :
    (shopCategory <= 1 ? affordableWeapons(eligible) : eligible.filter(item => !item.stationOnly));
  const items = section === "Предметы" ? [...recipes, ...available] : available;
  for (const id of tradeBuy.keys()) {
    if (!tradePurchaseItem(id)) tradeBuy.delete(id);
  }
  if (selectedShopItem && !tradePurchaseItem(selectedShopItem.id)) selectedShopItem = null;
  Array.from(get("shop-categories").children).forEach((button, index) => {
    button.setAttribute("aria-pressed", String(index === shopCategory));
  });
  const grid = get("shop-goods");
  grid.hidden = !items.length;
  get("shop-empty").hidden = Boolean(items.length);
  get("shop-empty").textContent = section === "Патроны и заряды"
    ? "В инвентаре и экипировке нет оружия для доступных боеприпасов." : "В этом разделе сейчас нет товаров.";
  grid.replaceChildren(...items.map(item => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.dataset.item = item.id;
    cell.title = item.title;
    applyStationItemColor(cell, stationItem(item.id));
    const label = document.createElement("span");
    label.textContent = item.title;
    const price = document.createElement("span");
    price.className = "shop-cell-price";
    const unitPrice = campaignShop && !item.recipe ? stationMarketPrice(item) : item.price;
    const pack = shopPackQuantity(item);
    price.textContent = formatMoney(unitPrice) + (item.throwingPack ? " · " + pack + " шт." : "");
    cell.append(shopIcon(item), label, price);
    cell.onclick = () => {
      selectedShopItem = item;
      get("shop-quantity").value = 1;
      renderShopSelection();
    };
    return cell;
  }));
  grid.scrollTop = 0;
  renderShopSelection();
}

let bonusSkillsFromCampaign = false;

function updateBonusButton(id, remaining) {
  const button = get(id);
  button.hidden = remaining <= 0;
  button.textContent = "Выбрать бонусные навыки · " + remaining;
}

function renderBonusSkills() {
  const hero = profile.campaign?.hero;
  const remaining = bonusSkillsFromCampaign ? hero.pendingBonusSkills : freeSkillChoices();
  const known = bonusSkillsFromCampaign ? new Set(hero.skills.map(skill => skill.id)) :
    new Set([...draft.skills, ...Object.keys(purchases.skills)]);
  const options = Object.values(skillGroups).flat().filter(([id]) => !known.has(id));
  get("bonus-skills-balance").textContent = "Осталось бесплатных выборов: " + remaining;
  const select = get("bonus-skill-select");
  select.replaceChildren(new Option(options.length ? "Выбери навык" : "Все навыки изучены", ""),
    ...options.map(([id, title]) => new Option(title, id)));
  select.disabled = remaining <= 0 || !options.length;
  get("claim-bonus-skill").disabled = true;
}

function openBonusSkills(fromCampaign) {
  bonusSkillsFromCampaign = fromCampaign;
  renderBonusSkills();
  show("bonus-skills", "bonus-skills-title");
}

get("open-bonus-skills").onclick = () => openBonusSkills(false);
get("campaign-bonus-skills").onclick = () => openBonusSkills(true);
get("bonus-skill-select").onchange = ({ target }) => {
  get("claim-bonus-skill").disabled = !target.value;
};
get("claim-bonus-skill").onclick = () => {
  const id = get("bonus-skill-select").value;
  const option = Object.values(skillGroups).flat().find(([key]) => key === id);
  if (!option) return;
  if (bonusSkillsFromCampaign) {
    const { campaign } = profile;
    const { hero } = campaign;
    if (hero.pendingBonusSkills <= 0 || hero.skills.some(skill => skill.id === id)) return;
    const nextHero = claimRosterBonusSkill(hero, id);
    if (!save({ ...profile, campaign: { ...campaign, hero: nextHero } })) return;
  } else {
    if (freeSkillChoices() <= 0 || draft.skills.has(id) || purchases.skills[id]) return;
    purchases.skills[id] = { bonus: 0 };
    purchases.freeSkillsUsed += 1;
  }
  renderBonusSkills();
};
get("back-from-bonus-skills").onclick = () => {
  if (bonusSkillsFromCampaign) {
    openCampaign();
  } else {
    renderReview();
    show("review", "review-title");
  }
};

function resetDraft() {
  draft = {
    ageGroup: null, nationality: null, gender: null, portrait: null,
    profession: null, perk: null, skills: new Set(),
    attributes: Object.fromEntries(attributes.map(([key]) => [key, 0]))
  };
  purchases = emptyPurchases();
  tradeBuy.clear();
  tradeSell.clear();
  displayedNationalities = [];
  portraitOffset = 0;
  shopCategory = 0;
  selectedShopItem = null;
  selectedReturnItem = null;
  get("identity-form").reset();
  get("legend-form").reset();
  for (const input of document.querySelectorAll('#origin input, #profession-options input')) {
    input.checked = false;
  }
  for (const id of ["nationality-options", "portrait-options", "legend-options", "perk-options", ...Object.keys(skillGroups)]) {
    get(id).replaceChildren();
  }
  for (const id of ["confirm-age", "confirm-identity", "confirm-legend", "confirm-skills", "confirm-perk"]) {
    get(id).disabled = true;
  }
  updateProfession();
  showNotice("");
}

function snapshotHero() {
  const nameInput = get("review-name");
  const name = nameInput.value.trim();
  if (!name) {
    showNotice("Введите имя героя.");
    nameInput.focus();
    return;
  }
  if (!get("review-age").reportValidity()) return;
  if (draft.nationality === "kazan_craftsman" && (draft.kazanSkills?.filter(Boolean).length ?? 0) !== 4) {
    showNotice("Выберите три мирных навыка и один боевой навык для бонусов Казани.");
    return;
  }
  if (draft.nationality === "moscow_city_patron" &&
    !(startingPerks[draft.profession] ?? []).some(perk => perk.id === draft.originPerk && perk.id !== draft.perk)) {
    showNotice("Выберите дополнительную перку первого уровня.");
    return;
  }
  return {
    name,
    level: startingLevel,
    experience: 0,
    age: get("review-age").valueAsNumber,
    ageGroup: draft.ageGroup,
    gender: draft.gender,
    portrait: draft.portrait,
    nationality: draft.nationality,
    rpgOrigin: true,
    reputation: draft.nationality === "saratov_diplomat" ? -1 : 0,
    originSkillModifiers: draftOriginSkillModifiers(),
    profession: draft.profession,
    perk: draft.perk,
    ...(draft.nationality === "moscow_city_patron" ? { perks: [draft.originPerk] } : {}),
    attributes: Object.fromEntries(attributes.map(([key]) => [key, improvedAttribute(key)])),
    health: draftHealth(),
    radiation: draft.nationality === "novosibirsk_academic" ? 4 : 0,
    radiationProtection: Number(draft.ageGroup === "young") + purchases.radiation,
    skills: [...new Set([...draft.skills, ...Object.keys(purchases.skills),
      ...(draft.nationality === "ufa_researcher" ? ["energyWeapons"] : [])])]
      .map(id => ({ id, bonus: purchases.skills[id]?.bonus ?? 0 })),
    pendingBonusSkills: freeSkillChoices(),
    spiritUpgrades: { ...profile.spirit.upgrades },
    resources: availableResources(),
    inventory: { ...purchases.items }
  };
}

function addTemplate(hero) {
  const templates = profile.templates.filter(Boolean).slice(-maximumSavedTemplates).map(templateWithoutSpirit);
  const cleanHero = templateWithoutSpirit(hero);
  const signature = JSON.stringify(cleanHero);
  const existing = templates.findIndex(template => template && JSON.stringify(template) === signature);
  if (existing >= 0) return { templates, index: existing };

  if (templates.length === maximumSavedTemplates) templates.shift();
  templates.push(cleanHero);
  return { templates, index: templates.length - 1 };
}

function templateWithoutSpirit(hero) {
  if (!hero || !Object.values(hero.spiritUpgrades ?? {}).some(Boolean)) return hero;
  const { spiritUpgrades: ranks, ...base } = hero;
  const stats = { ...hero.attributes };
  let extra = spiritRank("attributes", ranks);
  while (extra > 0) {
    const [key] = [...attributes].sort((a, b) => stats[b[0]] - stats[a[0]])[0];
    if (!(stats[key] > 0)) break;
    stats[key]--;
    extra--;
  }
  const growth = key => hero.attributes[key] - stats[key];
  const skillBonus = spiritRank("skills", ranks) + growth("intelligence");
  const pending = hero.pendingBonusSkills ?? 0;
  let learnedBonus = Math.max(0, skillBonus - pending);
  const skills = [...(hero.skills ?? [])].reverse().filter(skill => {
    if (!learnedBonus || skill.id === "energyWeapons") return true;
    learnedBonus--;
    return false;
  }).reverse();
  return {
    ...base, attributes: stats, skills,
    health: (hero.health ?? 120) - 20 * spiritRank("health", ranks) - 30 * growth("strength"),
    pendingBonusSkills: Math.max(0, pending - skillBonus),
    resources: { ...hero.resources,
      money: (hero.resources?.money ?? 0) - 200 * (spiritRank("money", ranks) + growth("perception")),
      treats: (hero.resources?.treats ?? 0) - spiritRank("treats", ranks) - growth("perception") }
  };
}

function applySpiritToTemplate(hero) {
  const extra = id => Math.max(0, spiritRank(id) - spiritRank(id, hero.spiritUpgrades ?? {}));
  const stats = { ...hero.attributes };
  let unspent = extra("attributes");
  for (const [key] of [...attributes].sort((a, b) => stats[b[0]] - stats[a[0]])) {
    const add = Math.min(unspent, Math.max(0, attributeMaximum - stats[key]));
    stats[key] += add;
    unspent -= add;
  }
  const growth = key => stats[key] - hero.attributes[key];
  return { ...hero, attributes: stats,
    health: hero.health + 20 * extra("health") + 30 * growth("strength"),
    pendingBonusSkills: (hero.pendingBonusSkills ?? 0) + extra("skills") + growth("intelligence"),
    resources: { ...hero.resources,
      money: (hero.resources?.money ?? 0) + 200 * (extra("money") + growth("perception")),
      treats: (hero.resources?.treats ?? 0) + extra("treats") + growth("perception") }
  };
}

function startCampaign(hero, templates, fromCreator = false) {
  if (!rpgNationalityChoices.some(option => option.id === hero.nationality)) return;
  if (profile.campaign) {
    get("restart-campaign").click();
    return;
  }
  const { legend: oldLegend, ...character } = fromCreator ? hero : templateWithoutSpirit(hero);
  const pool = heroLegends.map(entry => entry.id);
  const legends = Array.from({ length: 4 }, () => pool.splice(rollBetween(0, pool.length - 1), 1)[0]);
  if (save({ ...profile, templates, pendingCampaignStart: { hero: character, legends, fromCreator } })) openLegendSelection();
}

function createCampaign(hero, templates) {
  if (profile.campaign || !profile.pendingCampaignStart?.legends.includes(hero.legend)) return;
  const prepared = profile.pendingCampaignStart.fromCreator ? hero : templateWithoutSpirit(hero);
  hero = syncPerkHealth(applySpiritToTemplate(prepared));
  const inventory = { ...hero.inventory };
  const gifts = {
    "missing-brother": { [stationItemId("qualityJacket", 1)]: 1 },
    "last-caravan": { caravanCrate: 4 },
    "ex-bandit": { awl: 1 },
    wastelander: { protectiveSuit: 1 },
    "hero-child": { ak74: 1, akAmmo: 30 }
  };
  for (const [id, quantity] of Object.entries(gifts[hero.legend] ?? {})) {
    inventory[id] = (inventory[id] ?? 0) + quantity;
  }
  hero = { ...hero, inventory, reputation: (hero.reputation ?? 0) + (hero.legend === "hero-child" ? 2 : 0),
    resources: { ...hero.resources,
      money: (hero.resources?.money ?? 0) + (hero.legend === "closed-station" ? 1000 : 0),
      filters: (hero.resources?.filters ?? 0) + (hero.legend === "wastelander" ? 4 : 0) } };
  if (save({ ...profile, spirit: { ...profile.spirit, points: 0 }, templates, pendingCampaignStart: null,
    campaign: { hero, chapter: 1, spiritEarned: 0, spiritEvents: { levels: 0, recruits: 0, burials: 0 },
    spiritStartLevel: hero.level ?? 1, openingStage: "legend",
    ...(hero.legend === "last-caravan" ? { caravanDebt: 10000 } : {}),
    stationStatus: { population: 258, hope: 50, threat: 20, marketPercent: {} },
    calendar: { elapsedDays: 0, freeDays: 0 }, knownRecipes: startingRecipeIds(hero), recipeStock: { cycle: 0, approvedOnly: true, ids: [] } } })) {
    currentStationScene = "home";
    stationRecipeActors.clear();
    tradeBuy.clear();
    tradeSell.clear();
    selectedRosterIndex = null;
    rosterMode = null;
    stationNpc = null;
    get("station-level-result").hidden = true;
    get("station-crate-result").hidden = true;
    get("station-life-form").reset();
    openCampaign();
  }
}

get("save-preset").onclick = () => {
  const hero = snapshotHero();
  if (!hero) return;
  const { templates, index } = addTemplate(hero);
  if (save({ ...profile, templates })) showNotice("Шаблон сохранён в слот " + (index + 1) + ".");
};

get("start-campaign").onclick = () => {
  const hero = snapshotHero();
  if (hero) startCampaign(hero, addTemplate(hero).templates, true);
};

function renderShop() {
  const { money, items } = shopWallet();
  get("shop-balance").hidden = campaignShop;
  get("shop-balance").textContent = "Деньги — " + formatMoney(money);
  renderShopSelection();

  const filters = get("shop-inventory-filters");
  filters.hidden = !campaignShop;
  if (campaignShop) renderInventoryFilters(filters, tradeInventoryFilter, id => {
    tradeInventoryFilter = id;
    if (selectedReturnItem && id && inventoryItemCategory(stationItem(selectedReturnItem), selectedReturnItem) !== id) {
      selectedReturnItem = null;
    }
    renderShop();
  });
  const bought = Object.entries(items).filter(([id, quantity]) => quantity > 0 &&
    (campaignShop ? !tradeInventoryFilter || inventoryItemCategory(stationItem(id), id) === tradeInventoryFilter :
      shopItems.some(item => item.id === id)));
  if (campaignShop && tradeInventoryFilter === "habar") {
    const sellable = bought.filter(([id]) => tradeInventoryItem(id));
    filters.append(rosterButton("Выбрать весь хабар для продажи", () => {
      for (const [id, quantity] of sellable) tradeSell.set(id, quantity);
      renderShop();
    }, !sellable.some(([id, quantity]) => tradeSell.get(id) !== quantity)));
  }
  get("shop-purchases-title").textContent = (campaignShop ? "Общий инвентарь" : "Покупки") + " · " +
    bought.length + (campaignShop ? "" : "/" + shopPageSize);
  const bag = get("shop-bag");
  bag.classList.toggle("campaign-inventory", campaignShop);
  bag.setAttribute("aria-label", campaignShop ? "Общий инвентарь" : "Ячейки покупок");
  const cellCount = campaignShop ? bought.length : Math.max(shopPageSize, bought.length);
  bag.replaceChildren(...Array.from({ length: cellCount }, (_, index) => {
    const slot = document.createElement("li");
    if (index >= bought.length) {
      slot.setAttribute("aria-hidden", "true");
      return slot;
    }
    const [id, quantity] = bought[index];
    const item = id === loanedWorkshopArmor.id ? loanedWorkshopArmor :
      stationItem(id) ?? { title: id, icon: "M5 8h14v12H5z" };
    slot.title = item.title + " ×" + quantity;
    const icon = shopIcon(item);
    const count = document.createElement("span");
    count.textContent = "×" + quantity;
    const label = document.createElement("span");
    label.className = "sr-only";
    label.textContent = item.title;

    const select = document.createElement("button");
    select.type = "button";
    select.setAttribute("aria-label", slot.title);
    select.setAttribute("aria-pressed", String(selectedReturnItem === id));
    select.classList.toggle("trade-marked", campaignShop && tradeSell.has(id));
    applyStationItemColor(slot, item);
    select.onclick = () => {
      selectedReturnItem = id;
      for (const button of get("shop-bag").querySelectorAll("button")) {
        button.setAttribute("aria-pressed", String(button === select));
      }
      get("trade-sale-quantity").value = tradeSell.get(id) ?? 1;
      renderReturnChoice();
      renderTrade();
    };
    select.append(icon, label, count);
    slot.append(select);
    return slot;
  }));
  renderReturnChoice();
  renderTrade();
}


function tradeInventoryItem(id) {
  if (id === loanedWorkshopArmor.id) return null;
  const item = stationItem(id);
  return item?.price != null && !item.craftOnly ? item : null;
}

function sellsAtFullBasePrice(item) {
  const id = item?.baseId ?? item?.id;
  return id === "vodka" || drawTechnoparkReward.item(id)?.type === "habar";
}

function stationSaleUnitPrice(item) {
  const value = item?.baseValue ?? item?.price ?? 0;
  return sellsAtFullBasePrice(item) ? value : value / 4;
}

function tradeBase(direction) {
  const selection = direction === "buy" ? tradeBuy : tradeSell;
  const price = [...selection].reduce((sum, [id, quantity]) => {
    const item = direction === "buy" ? tradePurchaseItem(id) : tradeInventoryItem(id);
    const unitPrice = direction === "buy" ? item?.price : stationSaleUnitPrice(item);
    return sum + (unitPrice ?? 0) * quantity;
  }, 0);
  return price;
}

function tradePercent(total) {
  if (total >= 14) return 5 * (1 + Math.floor((total - 14) / 3));
  if (total <= 1) return -15;
  if (total <= 5) return -10;
  if (total < 9) return -5;
  return 0;
}

function tradeDealAvailable(direction) {
  const { money, items } = shopWallet();
  if (direction === "sell") return tradeSell.size > 0 &&
    [...tradeSell].every(([id, quantity]) => quantity <= (items[id] ?? 0) && tradeInventoryItem(id));
  if (!tradeBuy.size || money < 0 || tradeBase("buy") > money) return false;
  const newSlots = [...tradeBuy.keys()].filter(id => !items[id]).length;
  return (campaignShop || newSlots === 0 || Object.keys(items).length + newSlots <= shopPageSize) &&
    [...tradeBuy].every(([id, quantity]) => {
      const item = tradePurchaseItem(id);
      return item && Number.isSafeInteger(quantity) && quantity > 0 && quantity <= shopQuantityLimit(item, items[id] ?? 0);
    });
}

function renderTrade() {
  get("trade-sale-detail").querySelector("[data-trader-used]")?.remove();
  get("trade-deals").hidden = !campaignShop && !tradeBuy.size;
  get("trade-sale-deal").hidden = !campaignShop;
  get("trade-buy-haggle").hidden = !campaignShop;
  get("trade-haggle-note").hidden = !campaignShop;
  get("trade-buy-items").replaceChildren(...[...tradeBuy].map(([id, quantity]) => {
    const row = document.createElement("li");
    row.textContent = (tradePurchaseItem(id)?.title ?? id) + " ×" + quantity;
    return row;
  }));
  const inventory = campaignShop ? sharedCampaignInventory() : {};
  const saleItem = campaignShop && inventory[selectedReturnItem] > 0 ? tradeInventoryItem(selectedReturnItem) : null;
  get("trade-sale-detail").hidden = !saleItem;
  if (saleItem) {
    if (traderDirectSaleAvailable(profile.campaign) && !sellsAtFullBasePrice(saleItem)) {
      const price = Math.round((saleItem.baseValue ?? saleItem.price) / 2);
      const button = rosterButton("Продать одну вещь за половину цены · " + formatMoney(price),
        () => applyTraderDeal("sell", saleItem.id));
      button.dataset.traderUsed = "";
      get("trade-sale-detail").append(button);
    }
    get("trade-sale-title").textContent = saleItem.title;
    get("trade-sale-description").textContent = saleItem.description + " Цена продажи за штуку: " + formatMoney(stationSaleUnitPrice(saleItem)) + ".";
    const count = get("trade-sale-quantity");
    count.max = inventory[saleItem.id];
    const mark = get("mark-shop-sale");
    mark.textContent = tradeSell.has(saleItem.id) ? "Снять выбор продажи · ×" + tradeSell.get(saleItem.id) : "Выбрать для продажи";
    mark.disabled = !tradeSell.has(saleItem.id) && !count.checkValidity();
  }

  for (const [direction, label, selection] of [["buy", "Покупка", tradeBuy], ["sale", "Продажа", tradeSell]]) {
    const key = direction === "sale" ? "sell" : "buy";
    const count = [...selection.values()].reduce((sum, value) => sum + value, 0);
    get("trade-" + direction + "-total").textContent = label + " · " + count + " шт. · " + formatMoney(Math.round(tradeBase(key)));
    const disabled = !tradeDealAvailable(key);
    get("trade-" + direction + "-base").disabled = disabled;
    get("trade-" + direction + "-haggle").disabled = disabled;
  }
}

function traderUsedPrice(item) {
  if (!item || profile.campaign.traderUsedPurchases ||
      !stationRoster().some(hero => !hero.dead && hasAnyPerk(hero, "bandit-trader-1"))) return null;
  const base = stationItem(item.id);
  if (!base || base.stack || (!base.hex && !shopCatalog.armor.some(armor => armor.id === base.id)) ||
      shopCatalog.grenades.some(grenade => grenade.id === base.id)) return null;
  return Math.round(base.price * 0.7);
}

function traderDirectSaleAvailable(campaign) {
  return (campaign.traderDirectSales ?? 0) < 2 &&
    completedMissionCount(campaign) > 0 &&
    stationRoster().some(hero => !hero.dead && hasAnyPerk(hero, "bandit-trader-3"));
}

function applyTraderDeal(direction, id) {
  if (!campaignShop) return;
  const { campaign } = profile;
  const { hero } = campaign;
  const { money, items } = shopWallet();
  const inventory = { ...items };
  const purchase = direction === "buy";
  const purchased = purchase ? tradePurchaseItem(id) : null;
  const sold = purchase ? null : tradeInventoryItem(id);
  const price = purchase ? traderUsedPrice(purchased) : Math.round((sold?.baseValue ?? sold?.price ?? 0) / 2);
  if (purchase ? price == null || money < price :
    !sold || sellsAtFullBasePrice(sold) || !inventory[id] || !traderDirectSaleAvailable(campaign)) return;
  if (purchase) {
    const acquired = rollBetween(1, 100) <= 35 ? stationItemId(id, 0, "", "", "defective") : id;
    inventory[acquired] = (inventory[acquired] ?? 0) + 1;
  } else if (--inventory[id] === 0) delete inventory[id];
  if (!save({ ...profile, campaign: { ...campaign, inventory,
    traderUsedPurchases: (campaign.traderUsedPurchases ?? 0) + Number(purchase),
    traderDirectSales: (campaign.traderDirectSales ?? 0) + Number(!purchase),
    hero: { ...hero, resources: { ...hero.resources, money: money + (purchase ? -price : price) } }
  } })) return;
  if (purchase) tradeBuy.delete(id);
  else tradeSell.delete(id);
  refreshGameToolbar();
  renderShopGoods();
  renderTrade();
}

function resolveTrade(direction, haggle) {
  if ((!campaignShop && (haggle || direction !== "buy")) || !tradeDealAvailable(direction)) return;
  if (!campaignShop) {
    const total = tradeBase("buy");
    for (const [id, quantity] of tradeBuy) purchases.items[id] = (purchases.items[id] ?? 0) + quantity;
    purchases.money += total;
    tradeBuy.clear();
    renderShopGoods();
    renderShop();
    return;
  }
  const { campaign } = profile;
  const { hero } = campaign;
  const { money, items } = shopWallet();
  const sale = direction === "sell";
  const selection = sale ? tradeSell : tradeBuy;
  const inventory = { ...items };
  let adjustment = 0;
  let outcome = "";
  let award = stationSkillExperienceAward(campaign, "main", "trade", false);
  if (haggle) {
    const trade = hero.skills?.find(skill => skill.id === "trade");
    const bonus = (trade ? campaignSkillValue(hero, "perception", trade) : (hero.attributes?.perception ?? 0)) -
      expeditionWoundPenalty(hero);
    const die = rollBetween(1, 20);
    const total = die + bonus;
    adjustment = tradePercent(total);
    const modifier = (sale ? 1 : -1) * adjustment;
    outcome = "Торговля: " + die + " + " + bonus + " = " + total +
      " · изменение цены " + (modifier > 0 ? "+" : "") + modifier + "%.";
    award = stationSkillExperienceAward(campaign, "main", "trade", adjustment > 0);
  }
  const xp = award.experience;
  const value = Math.round(tradeBase(direction) * (1 + (sale ? adjustment : -adjustment) / 100));
  const balance = money + (sale ? value : -value);
  const knownRecipes = new Set(campaign.knownRecipes ?? []);
  const acquiredRecipes = [];
  let filters = hero.resources?.filters ?? 0;
  for (const [id, quantity] of selection) {
    if (!sale && id === "gasMaskFilter") {
      filters += quantity;
      continue;
    }
    if (!sale && tradePurchaseItem(id)?.recipe) {
      knownRecipes.add(id);
      acquiredRecipes.push(tradePurchaseItem(id).title);
      continue;
    }
    inventory[id] = (inventory[id] ?? 0) + (sale ? -quantity : quantity);
    if (!inventory[id]) delete inventory[id];
  }
  const nextHero = { ...hero, experience: (hero.experience ?? 0) + xp, resources: { ...hero.resources, money: balance, filters } };
  const boughtPacks = sale ? [] : [...selection.keys()].filter(id =>
    id !== regularThrowingKnifeId && tradePurchaseItem(id)?.throwingPack);
  let goodsStock = campaign.goodsStock;
  if (boughtPacks.length) {
    const packs = { ...goodsStock?.packs };
    for (const id of boughtPacks) packs[id] = shopPackQuantity(tradePurchaseItem(id)) - selection.get(id);
    goodsStock = { ...goodsStock, packs, ids: (goodsStock?.ids ?? []).filter(id => !boughtPacks.includes(id) || packs[id] > 0) };
  }
  if (!save({ ...profile, campaign: { ...campaign, hero: nextHero, inventory, goodsStock, knownRecipes: [...knownRecipes],
    stationSkillExperience: award.earned } })) return;
  selection.clear();
  if (sale) selectedReturnItem = null;
  if (acquiredRecipes.length && selectedShopItem?.recipe) selectedShopItem = null;
  renderShopGoods();
  get(sale ? "trade-sale-outcome" : "trade-outcome").textContent = [outcome, (sale ? "Выручка: " : "Покупка: ") + formatMoney(value) + ".",
    stationSkillExperienceText(award).trim(), acquiredRecipes.length ? "Изучено: " + acquiredRecipes.join(", ") + "." : "", balance < 0 ? "Долг: " + formatMoney(-balance) + "." : ""].filter(Boolean).join(" ");
  renderShop();
  refreshGameToolbar();
}

function selectShopQuantity(quantity) {
  const item = selectedShopItem;
  const { money, items } = shopWallet();
  if (!item || money < 0 || !Number.isSafeInteger(quantity) || quantity <= 0) return;
  if (quantity > shopQuantityLimit(item, items[item.id] ?? 0)) return;
  tradeBuy.set(item.id, quantity);
  renderShopSelection();
  renderTrade();
}

for (const button of document.querySelectorAll("[data-buy-quantity]")) {
  button.onclick = () => selectShopQuantity(Number(button.dataset.buyQuantity));
}
get("shop-quantity").oninput = renderShopSelection;
get("mark-shop-buy-custom").onclick = () => selectShopQuantity(get("shop-quantity").valueAsNumber);
get("unmark-shop-buy").onclick = () => {
  if (selectedShopItem) tradeBuy.delete(selectedShopItem.id);
  renderShopSelection();
  renderTrade();
};
get("trade-sale-quantity").oninput = renderTrade;
get("mark-shop-sale").onclick = () => {
  const id = selectedReturnItem;
  if (!campaignShop || !tradeInventoryItem(id)) return;
  if (tradeSell.has(id)) tradeSell.delete(id);
  else {
    const input = get("trade-sale-quantity");
    if (!input.checkValidity() || !Number.isSafeInteger(input.valueAsNumber)) return;
    tradeSell.set(id, input.valueAsNumber);
  }
  renderShop();
};
get("trade-buy-base").onclick = () => resolveTrade("buy", false);
get("trade-buy-haggle").onclick = () => resolveTrade("buy", true);
get("trade-sale-base").onclick = () => resolveTrade("sell", false);
get("trade-sale-haggle").onclick = () => resolveTrade("sell", true);

function renderReturnChoice() {
  const item = shopItems.find(({ id }) => id === selectedReturnItem && purchases.items[id]);
  get("shop-return-detail").hidden = campaignShop || !item;
  if (!item) return;
  get("shop-return-item").textContent = item.title + " ×" + purchases.items[item.id];
  get("return-shop-item").textContent = "Вернуть 1 шт. · " + formatMoney(item.price);
}

get("return-shop-item").onclick = () => {
  if (campaignShop) return;
  const item = shopItems.find(({ id }) => id === selectedReturnItem && purchases.items[id]);
  if (!item) return;
  purchases.money -= item.price;
  purchases.items[item.id] -= 1;
  if (purchases.items[item.id] === 0) {
    delete purchases.items[item.id];
    selectedReturnItem = null;
  }
  renderShopGoods();
  renderShop();
};

get("open-upgrades").onclick = () => {
  renderUpgrades();
  show("upgrades", "upgrades-title");
};
get("open-shop").onclick = () => {
  if (campaignShop) tradeBuy.clear();
  campaignShop = false;
  get("trade-outcome").textContent = "";
  get("shop").insertBefore(get("shop-content"), get("shop").querySelector("[data-review-back]"));
  renderShopGoods();
  renderShop();
  show("shop", "shop-title");
};
for (const button of document.querySelectorAll("[data-review-back]")) {
  button.onclick = () => {
    renderReview();
    show("review", "review-title");
  };
}

for (const [id, key] of [["large-text", "largeText"], ["reduce-motion", "reduceMotion"]]) {
  get(id).onchange = event => {
    save({ ...profile, settings: { ...profile.settings, [key]: event.target.checked } });
    applySettings();
  };
}

applySettings();
const illustration = document.querySelector(".station");
illustration.decode().catch(() => {}).then(() => requestAnimationFrame(() => { if (!new URLSearchParams(location.search).has("hexTest")) show("menu"); }));

// Shared map viewer: opening it never changes the current campaign or briefing slide.
let metroMapScale = 1;
function updateMetroMapScale(value) {
  metroMapScale = Math.max(1, Math.min(5, value));
  get("metro-map-image").style.width = (metroMapScale * 100) + "%";
  get("metro-map-scale").textContent = Math.round(metroMapScale * 100) + "%";
  get("metro-map-minus").disabled = metroMapScale <= 1;
  get("metro-map-plus").disabled = metroMapScale >= 5;
}
function openMetroMap() {
  updateMetroMapScale(1);
  get("metro-map-dialog").showModal();
  get("metro-map-viewport").scrollTo(0, 0);
}
get("open-metro-map").onclick = openMetroMap;
get("station-intro-map-open").onclick = openMetroMap;
get("metro-map-minus").onclick = () => updateMetroMapScale(metroMapScale - .5);
get("metro-map-plus").onclick = () => updateMetroMapScale(metroMapScale + .5);
get("metro-map-fit").onclick = () => { updateMetroMapScale(1); get("metro-map-viewport").scrollTo(0, 0); };

if(new URLSearchParams(location.search).get("menu")==="1")show("menu");
