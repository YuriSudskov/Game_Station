const get = id => document.getElementById(id);
function rollBetween(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

const storageKey = "avtozavodskaya.expeditions.v1";
if (window.location.protocol === "file:") get("open-old-station").href = "http://127.0.0.1:4173/";
const baseQuickSlots = 2;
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
    profile = {
      spirit: { ...initialProfile.spirit, ...saved.spirit },
      settings: { ...initialProfile.settings, ...saved.settings },
      campaign: saved.campaign?.hero?.name ? migrateQuickSlots(migrateAnyaProfile(migrateRpkAmmo(saved.campaign))) : null,
      templates: Array.isArray(saved.templates) ? saved.templates : initialProfile.templates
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
      for (const id of equipment.slots.slice(capacity).filter(Boolean)) {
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
  get("game-free-days").hidden = freeDays <= 0;
  get("game-free-days").textContent = freeDays === 1 ? "1 свободный день" : "Свободных дней: " + freeDays;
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
  const inGame = screen === "campaign" || screen === "station-life-intro" || screen === "station-life" ||
    screen === "game-system-menu" || screen === "technopark" ||
    (screen === "bonus-skills" && bonusSkillsFromCampaign) || (screen === "settings" && gameSettingsReturn);
  activeScreen = screen;
  document.body.classList.toggle("intro-mode", screen === "intro");
  document.body.classList.toggle("game-mode", Boolean(inGame));
  get("game-toolbar").hidden = !inGame;
  if (inGame) refreshGameToolbar();
  for (const id of ["loading", "menu", "intro", "creator", "origin", "identity", "legend", "profession", "skills", "perks", "review", "bonus-skills", "upgrades", "shop", "settings", "campaign", "station-life-intro", "station-life", "game-system-menu", "campaign-defeat", "spirit", "technopark"]) {
    get(id).hidden = id !== screen;
  }
  get("continue").disabled = !profile.campaign;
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
  const deadline = legendDeadlineLoss(profile.campaign);
  if (deadline || profile.campaign.lossReason || profile.campaign.technopark?.stage === "defeat") {
    openCampaignDefeat(deadline || profile.campaign.lossReason || "В вылазке никто не выжил.");
    return;
  }
  if (profile.campaign.stationLifeIntroPending) {
    show("station-life-intro", "station-life-intro-title");
    return;
  }
  if (profile.campaign.pendingRecipe) tickStationCraft();
  if (!profile.campaign.knownRecipes || profile.campaign.recipeStock?.cycle !== Math.floor(campaignCalendar(profile.campaign).elapsedDays / 14)) {
    const campaign = profile.campaign;
    save({ ...profile, campaign: { ...campaign, ...campaignRecipeState(campaign) } });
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
    renderStationLife();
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
  const maxHealth = hero.health ?? 120;
  return Math.min(maxHealth, heroCurrentHealth(hero) + amount);
}

function treatmentStrength(hero) {
  return Math.max(0, (hero.attributes?.strength ?? 0) - (hero.spentAttributes?.strength ?? 0));
}

function spendTreatmentStrength(hero) {
  return { ...hero, spentAttributes: { ...hero.spentAttributes, strength: (hero.spentAttributes?.strength ?? 0) + 1 } };
}

function stationImprovementHours(overtime) {
  return 10 * (overtime ? 1 : 2);
}

function stationImprovementLabel(hours) {
  return "Часы на улучшения — " + hours + " ч · доступно попыток: " + hours;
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
  const { hero } = profile.campaign;
  const origin = hero.rpgOrigin ? hero.nationality : null;
  const workIncome = Math.round(10 * job.dailyPay * (overtime ? 1.25 : shorter ? 0.85 : 1));
  const farmIncome = origin === "volgograd_farmer" ? 100 + 200 * (hero.level ?? 1) : 0;
  const income = workIncome + farmIncome + (campaign.pendingFamilyAid ?? 0);
  const foodMultiplier = ["belarus_stalwart", "india_yogi"].includes(origin) ? 2 : origin === "china_kungfu" ? 1.5 : 1;
  const foodSurcharge = ["usa_survivor", "latin_adventurer", "portugal_sailor"].includes(origin) ? 200 : 0;
  const foodCost = Math.round(stationFood[food].cost * foodMultiplier) + foodSurcharge +
    (hero.legend === "stray-cat" ? 150 : 0);
  const expenses = foodCost + stationLodging[lodging] + rest.reduce((sum, choice) => sum + stationRest[choice], 0);
  const balance = (hero.resources?.money ?? 0) + income - expenses;
  const dailyRecovery = stationDailyRecovery(lodging, food, rest);
  return { job: job.id, schedule, overtime, workDays, freeDays, food, lodging, rest, workIncome, income, expenses, balance, dailyRecovery,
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
const stationMarketLevels = ["Изобилие ×0,7", "Изобилие ×0,8", "Изобилие ×0,9", "Обычные цены",
  "Дефицит ×1,5", "Дефицит ×2", "Дефицит ×2,5"];
const stationMarketMultipliers = [0.7, 0.8, 0.9, 1, 1.5, 2, 2.5];

function advanceStationMarket(status, roll = rollBetween) {
  const market = Object.fromEntries(Object.keys(stationMarketGroups).map(group => {
    const result = roll(1, 100);
    const change = result <= 5 ? -2 : result <= 35 ? -1 : result <= 65 ? 0 : result <= 95 ? 1 : 2;
    return [group, Math.max(-3, Math.min(3, (status?.market?.[group] ?? 0) + change))];
  }));
  return { ...status, previousMarket: status?.market ?? {}, market };
}

function stationMarketPrice(item) {
  const group = stationMarketProductGroups.get(item.baseId ?? item.id);
  const market = profile.campaign.stationStatus?.market;
  const multiplier = stationMarketMultipliers[3 + (market?.[group] ?? 0)] ?? 1;
  return Math.round(item.price * multiplier);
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
    [title, stationMarketLevels[3 + (status?.market?.[id] ?? 0)] ?? stationMarketLevels[3]]));
}

function stationEngineerSkill(hero) {
  return [["gunsmithing", "Оружейное дело"], ["engineering", "Инженерия"]]
    .map(([id, title]) => {
      const known = hero.skills?.find(skill => skill.id === id);
      return { title, value: known ? campaignSkillValue(hero, "intelligence", known) : (hero.attributes?.intelligence ?? 0) };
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
    const checks = Array.from({ length: life.workDays ?? 10 }, () => roll(1, 20) + skill.value);
    const successes = checks.filter(total => total >= 5).length;
    const extraPay = successes * 20;
    const experience = successes * technoparkExperienceAmount(hero, 4);
    return { currentHealth: recoveredHealth, extraPay, experience, checks,
      report: skill.title + " · сложность 5 · успехов " + successes + "/" + checks.length + ". " +
        "Доплата: +" + formatMoney(extraPay) + " · опыт: +" + experience + "." };
  }
  if (life.job === "medic") {
    const skill = skillCheckValue(hero, "medicine");
    const checks = Array.from({ length: 4 }, () => roll(1, 20) + skill);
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
    const total = roll(1, 20) + skillCheckValue(hero, "awareness");
    if (total >= 12) return "Внимательность " + total + "/12. Герой заметил вора и сохранил вещи.";
  }
  const id = items[roll(0, items.length - 1)];
  if (--inventory[id] === 0) delete inventory[id];
  return "За время ночлега украли: " + (stationItem(id)?.title ?? id) + " ×1.";
}

function renderStationLife() {
  const field = get("station-job");
  const previouslySelected = field.value;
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
  get("station-life-budget").textContent = "Оплата " + formatMoney(quote.income) +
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

get("station-life-form").onchange = renderStationLife;
get("station-life-form").onsubmit = event => {
  event.preventDefault();
  const { campaign } = profile;
  if (!campaign || !needsStationRoutine(campaign) || campaign.hero.dead) return;
  const life = quoteStationLife();
  if (life.balance < 0) return;
  applyStationRest(life);
  const recoveredHealth = recoverHealth(campaign.hero, life.dailyRecovery * 14);
  life.recoveredHealth = recoveredHealth - heroCurrentHealth(campaign.hero);
  const work = resolveStationWork(campaign, life, recoveredHealth);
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
  const hero = { ...campaign.hero, currentHealth: work.currentHealth, spentAttributes: {},
    radiation: (campaign.hero.radiation ?? 0) + life.waterRadiation,
    experience: (campaign.hero.experience ?? 0) + work.experience,
    resources: { ...campaign.hero.resources, money: life.balance } };
  const calendar = advanceCampaignCalendar(campaign, 14, life.freeDays);
  const technopark = campaign.technopark?.stage === "complete"
    ? { ...campaign.technopark, restCycleDone: true } : campaign.technopark;
  const completedAchievements = [...campaignAchievements(campaign), "first-two-weeks"];
  if (save({ ...profile, campaign: {
    ...campaign, hero, inventory, stationLife: life, calendar, technopark, pendingFamilyAid: 0, craftRetry: null,
    stationStatus: advanceStationMarket(campaign.stationStatus),
    goodsStock: rollStationGoods((campaign.goodsStock?.period ?? Math.floor(campaignCalendar(campaign).elapsedDays / 14)) + 1),
    completedAchievements: [...new Set(completedAchievements)]
  } })) {
    currentStationScene = "home";
    openCampaign();
  }
};
get("open-station-life").onclick = openCampaign;
get("station-life-intro-next").onclick = () => {
  const { campaign } = profile;
  if (campaign?.stationLifeIntroPending &&
    save({ ...profile, campaign: { ...campaign, stationLifeIntroPending: false } })) openCampaign();
};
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
  get("station-work-result").textContent = [life.work?.report, life.theftReport,
    life.waterRadiation ? "Из-за некачественной воды герой получил +1 РАД." : ""].filter(Boolean).join(" ");
  get("spend-station-free-day").hidden = campaignCalendar(profile.campaign).freeDays < 1;
  get("station-recovery-status").textContent = "Здоровье: " + heroCurrentHealth(hero) + " / " + (hero.health ?? 120) +
    " НР · восстановлено за период: " + (life.recoveredHealth ?? 0) +
    " НР · Сила для лечения: " + treatmentStrength(hero) + " / " + (hero.attributes?.strength ?? 0);
  const medicines = heroCurrentHealth(hero) < (hero.health ?? 120) ? Object.keys(technoparkMedicines) : [];
  get("station-treatment-options").replaceChildren(...medicines.filter(id => technoparkSupplyCount(id) > 0).map(id => {
    const item = shopCatalog.medicine.find(option => option.id === id);
    const practitioner = stationSkillUsers("medicine")[0];
    return rosterButton("Применить: " + item.title + " · " + practitioner?.hero.name + " (Медицина " + practitioner?.skill + ") · 1 Сила", () => healOnStation(id), !treatmentStrength(hero));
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
  const aptitude = attribute ? Math.max(...[attribute].flat().map(key => hero.attributes?.[key] ?? 0)) : 0;
  const ageBonus = Number(Boolean(attribute && hero.ageGroup === "older") ||
    (skill.id === "melee" && hero.ageGroup === "young"));
  return (hero.level ?? 1) + aptitude + ageBonus + (skill.bonus ?? 0) + (hero.originSkillModifiers?.[skill.id] ?? 0) +
    legendSkillModifier(hero, skill.id);
}

function skillCheckValue(hero, id) {
  const [, , attribute] = skillGroups["civil-skills"].find(([key]) => key === id);
  const known = hero.skills?.find(skill => skill.id === id);
  const intoxication = hero === profile.campaign?.hero && profile.campaign.technopark?.stage === "battle"
    ? profile.campaign.technopark.intoxication ?? 0 : 0;
  return (known ? campaignSkillValue(hero, attribute, known) :
    Math.max(...[attribute].flat().map(key => hero.attributes?.[key] ?? 0)) +
      Number(id === "medicine" && hero.ageGroup === "older") + (hero.originSkillModifiers?.[id] ?? 0) +
      legendSkillModifier(hero, id)) - intoxication;
}

function stationSkillUsers(id) {
  return stationRoster().map((hero, index) => ({ hero, index, skill: skillCheckValue(hero, id) }))
    .filter(({ hero }) => !hero.dead).sort((a, b) => b.skill - a.skill);
}

function medicineRecovery(id, practitioner) {
  return rollBetween(...technoparkMedicines[id]) + 10 * skillCheckValue(practitioner, "medicine");
}

function technoparkSkillAction(title, skill) {
  const hero = profile.campaign.hero;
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
    const count = trained ? Math.max(1, Math.floor(skillCheckValue(hero, skill) / 2)) : 1;
    for (let i = 0; i < count; i++) {
      const id = drawUnknownRecipe(recipes, known, 6, random);
      if (id) known.add(id);
    }
  }
  return [...known];
}

function campaignRecipeState(campaign) {
  const knownRecipes = campaign.knownRecipes ?? startingRecipeIds(campaign.hero);
  const cycle = Math.floor(campaignCalendar(campaign).elapsedDays / 14);
  let recipeStock = campaign.recipeStock;
  if (recipeStock?.cycle !== cycle) {
    recipeStock = { cycle, ids: cycle < 1 ? [] : Object.values(campaignRecipes)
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
  if (!campaignShop) return item;
  if (item) return stationGoodsAvailable(item) ? { ...item, price: stationMarketPrice(item) } : null;
  return recipeShopItems(profile.campaign).find(recipe => recipe.id === id);
}

let stationRecipeSkill = "medicine";
const stationRecipeActors = new Map();

function stationCraftPractitioners(skill) {
  const bonus = profile.campaign.stationLife?.improvementBonus ?? 0;
  return stationSkillUsers(skill).filter(({ hero }) => hero.skills?.some(entry => entry.id === skill))
    .map(candidate => ({ ...candidate, skill: candidate.skill + bonus,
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
    stationLife.improvementHours ?? stationImprovementHours(stationLife.overtime)
  );
  const known = new Set(profile.campaign.knownRecipes ?? []);
  const list = get("station-recipe-list");
  const expanded = new Set([...list.querySelectorAll("details[open]")].map(details => details.dataset.recipe));
  const availableRecipes = skill => campaignRecipes[skill].filter(recipe => known.has(recipe.id));
  get("station-recipe-tabs").replaceChildren(...["medicine", "gunsmithing", "science", "survival", "engineering"].map(skill => {
    const [, title] = skillGroups["civil-skills"].find(([id]) => id === skill);
    const tab = rosterButton(title + " · " + (availableRecipes(skill).length + 1), () => {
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
        const target = profile.campaign.craftRetry.targetId;
        details.append(rosterButton("Повторить попытку без затрат", retryStationCraft, !sharedCampaignInventory()[target]));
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
  spendDay.textContent = "Потратить свободный день · +10 попыток улучшения · доступно дней: " + freeDays;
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
  if (plan.upgrade && !upgrade) return null;
  const practitioner = stationCraftPractitioner(recipe.skill);
  const supplies = { ...plan.supplies, ...upgrade?.supplies };
  const missing = Object.entries(supplies).map(([id, quantity]) => [id, Math.max(0, quantity - (inventory[id] ?? 0))])
    .filter(([, quantity]) => quantity > 0);
  const suppliesCost = missing.reduce((total, [id, quantity]) => total + shopItems.find(item => item.id === id).price * quantity, 0);
  const fee = upgrade?.fee ?? 0;
  const dc = upgrade?.dc ?? recipe.dc;
  return { practitioner, supplies, missing, suppliesCost, fee, dc, output: upgrade?.output ?? plan.output };
}

function stationCraftUpgrade(item, effect, supplyId, percentage) {
  if ((item.craftEffects?.length ?? 0) >= stationItemUpgradeLimit(item)) return null;
  const next = craftedEquipment.find(candidate => candidate.craftBase === (item.baseId ?? item.id) &&
    candidate.craftEffects.length === (item.craftEffects?.length ?? 0) + 1 &&
    candidate.craftEffects.includes(effect) && !item.craftEffects?.includes(effect) &&
    (item.craftEffects ?? []).every(previous => candidate.craftEffects.includes(previous)));
  if (!next) return null;
  return { output: { [stationItemId(next.id, item.quality, item.lootRarity)]: 1 },
    supplies: supplyId ? { [supplyId]: Math.ceil((item.originalValue ?? item.baseValue ?? item.price) * percentage / 1000) } : {} };
}

function stationCraftControls(recipe, plan) {
  const controls = document.createElement("div");
  const targets = document.createElement("select");
  if (plan.upgrade) {
    targets.setAttribute("aria-label", "Предмет для улучшения");
    targets.append(new Option("Выберите предмет", ""));
    for (const [id, quantity] of Object.entries(sharedCampaignInventory())) {
      const item = tradeInventoryItem(id);
      if (quantity > 0 && item && plan.upgrade(item)) targets.append(new Option(item.title, id));
    }
    controls.append(targets);
  }
  const preview = document.createElement("p");
  const launch = rosterButton("Запустить", () => startStationCraft(recipe, plan, targets.value));
  controls.append(preview, launch);
  const update = () => {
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
      ...Object.entries(quote.supplies).map(([id, quantity]) => shopItems.find(item => item.id === id).title + " ×" + quantity),
      practitioner ? practitioner.hero.name + " (навык " + practitioner.skill + "), шанс " +
        (5 * Math.max(0, Math.min(20, 21 + practitioner.skill - dc))) + "%" : "Нужен герой с изученным навыком",
      ...(missing.length ? ["Докупить: " + missing.map(([id, qty]) =>
        shopItems.find(item => item.id === id).title + " ×" + qty).join(", ") + " за " + formatMoney(suppliesCost)] : []),
      ...(fee ? ["Работа: " + formatMoney(fee)] : []),
      ...(stationSalvageHours() < plan.hours ? ["Не хватает часов"] : []),
      ...(suppliesCost + fee > 0 && money < suppliesCost + fee ? ["Не хватает патронов"] : [])
    ].join(" · ");
    launch.textContent = missing.length ? "Докупить за " + formatMoney(suppliesCost) + " и запустить" : "Запустить";
    launch.disabled = Boolean(profile.campaign.pendingRecipe) || !practitioner || stationSalvageHours() < plan.hours ||
      (suppliesCost + fee > 0 && money < suppliesCost + fee);
  };
  targets.addEventListener("change", update);
  update();
  return controls;
}

function startStationCraft(recipe, plan, targetId) {
  const { campaign } = profile;
  if (campaign.pendingRecipe || !campaign.knownRecipes?.includes(recipe.id)) return;
  const quote = stationCraftQuote(recipe, plan, targetId);
  const hours = stationSalvageHours();
  const money = campaign.hero.resources?.money ?? 0;
  const cost = quote ? quote.suppliesCost + quote.fee : 0;
  if (!quote?.practitioner || hours < plan.hours || (cost > 0 && money < cost)) return;
  const inventory = { ...sharedCampaignInventory() };
  for (const [id, quantity] of Object.entries(quote.supplies)) {
    const left = (inventory[id] ?? 0) - quantity;
    if (left > 0) inventory[id] = left;
    else delete inventory[id];
  }
  if (targetId && --inventory[targetId] === 0) delete inventory[targetId];
  const { hero, index, skill } = quote.practitioner;
  const check = technoparkCheckResult(hero.name, skill, quote.dc);
  const pendingRecipe = { recipeId: recipe.id, title: plan.title ?? recipe.title, endsAt: Date.now() + stationCraftDuration, targetId, skill, dc: quote.dc,
    check, output: quote.output, index, actorId: hero.id,
    experience: check.success ? technoparkSkillExperience : 0 };
  if (!save({ ...profile, campaign: { ...campaign, pendingRecipe, recipeResult: null, craftRetry: null, inventory,
    hero: { ...campaign.hero, resources: { ...campaign.hero.resources, money: money - cost } },
    stationLife: { ...campaign.stationLife, improvementHours: hours - plan.hours } } })) return;
  refreshGameToolbar();
  renderStationImprovements();
  tickStationCraft();
}

function retryStationCraft() {
  const { campaign } = profile;
  const failed = campaign.craftRetry;
  if (!failed || campaign.pendingRecipe || campaign.stationLife?.freeCraftRetryUsed || needsStationRoutine(campaign)) return;
  const inventory = { ...sharedCampaignInventory() };
  if (!inventory[failed.targetId]) return;
  if (--inventory[failed.targetId] === 0) delete inventory[failed.targetId];
  const check = technoparkCheckResult("Повтор · " + failed.title, failed.skill, failed.dc);
  const pendingRecipe = { ...failed, check, endsAt: Date.now(), experience: check.success ? technoparkSkillExperience : 0 };
  if (save({ ...profile, campaign: { ...campaign, inventory, pendingRecipe, craftRetry: null,
    stationLife: { ...campaign.stationLife, freeCraftRetryUsed: true } } })) tickStationCraft();
}

function renderStationCraftProgress() {
  const { pendingRecipe } = profile.campaign;
  const bar = get("station-craft-bar");
  if (bar && pendingRecipe) bar.value = Math.max(0, stationCraftDuration - (pendingRecipe.endsAt - Date.now()));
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
  const output = pending.check.success ? pending.output : pending.targetId ? { [pending.targetId]: 1 } : {};
  const inventory = { ...sharedCampaignInventory() };
  for (const [id, quantity] of Object.entries(output)) inventory[id] = (inventory[id] ?? 0) + quantity;
  const roster = stationRoster();
  const actorIndex = pending.index === 0 || !pending.actorId ? pending.index :
    roster.findIndex(hero => hero.id === pending.actorId);
  const actor = roster[actorIndex];
  const experience = actor && actor.id === pending.actorId ? pending.experience : 0;
  if (experience) roster[actorIndex] = { ...actor, experience: (actor.experience ?? 0) + experience };
  const received = Object.entries(output).map(([id, quantity]) => (stationItem(id)?.title ?? id) + " ×" + quantity);
  const recipeResult = pending.title + " · " + pending.check.text +
    (pending.check.success && received.length ? " Получено: " + received.join(", ") + "." : "") +
    (!pending.check.success && pending.targetId ? " Предмет возвращён в инвентарь." : "") +
    (experience ? " +" + experience + " опыта." : "");
  if (!save({ ...profile, campaign: {
    ...campaign, pendingRecipe: null, recipeResult, recipeResultId: pending.recipeId, recipeResultTitle: pending.title,
    craftRetry: !pending.check.success && pending.targetId && pending.dc && campaign.hero.rpgOrigin &&
      campaign.hero.nationality === "novosibirsk_academic" && !campaign.stationLife?.freeCraftRetryUsed ? pending : null,
    inventory, hero: roster[0], companions: roster.slice(1)
  } })) return;
  if (activeScreen === "campaign") openStationScene(currentStationScene);
}

const salvageDifficulty = 14;
const engineeringSalvageItems = new Set([
  "homemadeRifle", "nailGun", "handCrossbow", "metalMediumArmor",
  "workshopHeavyArmor", "tabletopHelmet44", "electronicParts"
]);

function stationSalvageOptions() {
  return Object.entries(sharedCampaignInventory()).flatMap(([id, quantity]) => {
    const item = tradeInventoryItem(id);
    if (!item || quantity < 1) return [];
    const baseId = item.craftBase ?? item.baseId ?? id;
    const trophy = drawTechnoparkReward.item(baseId);
    const skills = [];
    if ([shopCatalog.melee, shopCatalog.pistols, shopCatalog.light, shopCatalog.heavy]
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

function stationSalvageHours() {
  const { stationLife } = profile.campaign;
  return stationLife.improvementHours ?? stationImprovementHours(stationLife.overtime);
}

function dismantleStationItem() {
  const selected = stationSalvageOptions().find(({ key }) => key === get("station-salvage-choice").value);
  const practitioner = selected && stationSalvagePractitioner(selected.skill);
  const hours = stationSalvageHours();
  if (!practitioner || hours < 1) return;
  const { campaign } = profile;
  const inventory = { ...sharedCampaignInventory() };
  if (--inventory[selected.item.id] === 0) delete inventory[selected.item.id];
  const check = technoparkCheckResult(practitioner.hero.name, practitioner.skill, salvageDifficulty);
  const quantity = salvageYield(selected.item, check.success, practitioner.hero);
  const supply = craftingSupplies[selected.skill];
  if (quantity) inventory[supply.id] = (inventory[supply.id] ?? 0) + quantity;
  const roster = stationRoster();
  const experience = check.success ? technoparkSkillExperience : 0;
  if (experience) roster[practitioner.index] = {
    ...practitioner.hero, experience: (practitioner.hero.experience ?? 0) + experience
  };
  if (!save({ ...profile, campaign: { ...campaign, inventory, hero: roster[0], companions: roster.slice(1),
    stationLife: { ...campaign.stationLife, improvementHours: hours - 1 } } })) return;
  renderStationImprovements();
  get("station-salvage-result").textContent = check.text + " Получено " + quantity + " ед. · " + supply.title +
    (experience ? ". +" + experience + " опыта." : ".");
}

get("station-salvage-choice").addEventListener("change", renderStationSalvage);
get("station-salvage-apply").addEventListener("click", dismantleStationItem);
get("station-spend-day-for-upgrades").onclick = () => {
  const { campaign } = profile;
  const { freeDays } = campaignCalendar(campaign);
  if (needsStationRoutine(campaign) || freeDays < 1) return;
  const next = { ...campaign, calendar: advanceCampaignCalendar(campaign, 1, freeDays - 1),
    stationLife: { ...campaign.stationLife, improvementHours: stationSalvageHours() + 10 } };
  if (save({ ...profile, campaign: { ...next, ...campaignRecipeState(next) } })) {
    refreshGameToolbar();
    renderStationImprovements();
  }
};

function formatHeroPercent(value) {
  return value.toLocaleString("ru-RU") + "%";
}

function heroSheetCombatStats(hero) {
  const rest = hero === profile.campaign.hero ? profile.campaign.stationLife?.missionEffects : null;
  const nationality = hero.rpgOrigin ? {} : nationalityChoices.find(option => option.id === hero.nationality)?.combatStats ?? {};
  const gear = ["armor", "helmet", "protective"].map(slot => stationItem(hero.equipment?.[slot])?.combatStats ?? {});
  const sum = key => gear.reduce((total, item) => total + (item[key] ?? 0), 0);
  const cap = Math.min(...gear.map(item => item.evasionBonusCap ?? Infinity));
  const evasionBonus = 7.5 * (hero.attributes?.agility ?? 0) +
    (hero.ageGroup === "young" ? 5 : 0) + (nationality.evasion ?? 0) + sum("evasionBonus");
  return {
    nationality,
    physical: Math.max(0, sum("armor") + (nationality.armor ?? 0) + (hero.legend === "ussr" ? 10 : 0)),
    headArmor: sum("headArmor"),
    thermal: Math.max(0, sum("thermalArmor") + (nationality.thermalArmor ?? 0) + (hero.legend === "ussr" ? 10 : 0)),
    radiation: Math.max(0, (hero.radiationProtection ?? 0) + sum("radiationProtection") +
      (nationality.radiationProtection ?? 0) + (rest?.radiationProtection ?? 0)),
    evasion: Math.max(0, Math.min(100, 35 + Math.min(cap, evasionBonus) + (rest?.evasionPoints ?? 0))),
    accuracy: sum("accuracyBonus") - sum("accuracyPenalty")
  };
}

function heroSkillAccuracyLabel(hero, combat, id, value) {
  const { nationality } = combat;
  const base = combat.accuracy + (nationality.accuracy ?? 0) +
    (["lightWeapons", "heavyWeapons"].includes(id) ? nationality.rangedAccuracy ?? 0 : 0) +
    (id === "melee" ? nationality.meleeAccuracy ?? 0 : 0);
  const matching = ["weapon", "secondaryWeapon"].flatMap((slot, index) => {
    const item = stationItem(hero.equipment?.[slot]);
    const stats = item?.combatStats;
    if (!stats?.combat) return [];
    const skill = stats.combat === "melee" ? "melee" : stats.weaponClass === "heavy" ? "heavyWeapons" : "lightWeapons";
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
    hero.age ? hero.age + " лет" : null, hero.id === "station-anya" ? "Краснодар: спортсменка" : nationality, profession ?? (hero.profession === "medic" ? "Медик" : null)
  ].filter(Boolean).join(" · ");
  const combat = heroSheetCombatStats(hero);
  const stats = attributes.map(([key, title]) => {
    const base = hero.attributes?.[key];
    const spent = hero.spentAttributes?.[key] ?? 0;
    return [title, base ?? "—", base != null && spent > 0 ? Math.max(0, base - spent) : null];
  });
  stats.push(["РАД", combat.radiation]);
  renderList("station-hero-stats", stats);
  renderList("station-hero-extra-stats", [["Уклонение", formatHeroPercent(combat.evasion)],
    ["Физ. / терм. защита", combat.physical + " / " + combat.thermal],
    ["Каска", combat.headArmor], ["Движение", heroHexMovement(hero) + " кл."]]);
  get("station-hero-nationality-effects").textContent = hero.id === "station-anya" ?
    "Краснодар: +30 макс. НР, −1 Интеллект, −5 п.п. точности на дистанции 1+. Одна дополнительная атака основным оружием в первом ходе раз за вылазку." : "";
  get("station-hero-personal").textContent = hero.personalSupplies?.bandage
    ? "Личный запас · старые бинты ×" + hero.personalSupplies.bandage : "";
  const perks = [...(startingPerks[hero.profession] ?? []), ...(advancedPerkRows[hero.profession] ?? []).map(
    ([row, , , title]) => ({ id: hero.profession + "-" + row, title })
  )];
  const perkTitles = heroPerks(hero).map(id => perks.find(perk => perk.id === id)?.title).filter(Boolean);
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
  updateRosterHero(selectedRosterIndex, hero => ({ ...hero, quickEquipment: equipment }));
}

function renderQuickEquipment(hero) {
  const equipment = hero.quickEquipment;
  const rig = ownedRigs(hero).find(item => item.id === equipment?.rig);
  const count = rig?.quickSlots ?? baseQuickSlots;
  get("hero-quick-count").textContent = "Быстрых ячеек: " + count;
  const slots = Array.from({ length: count }, (_, index) => equipment?.slots?.[index] ?? "");
  const knives = shopCatalog.melee.filter(item => ["knife", "kaBar"].includes(item.id));
  const allowed = new Set([...shopCatalog.grenades, ...shopCatalog.medicine, ...shopCatalog.pistols, ...knives].map(item => item.id));
  const stock = sharedCampaignInventory();
  get("hero-quick-slots").replaceChildren(...slots.map((current, index) => {
    const available = [...new Set([...Object.keys(stock), current])].map(stationItem).filter(item => item && allowed.has(item.baseId));
    return heroEquipmentCell("Быстрая ячейка " + (index + 1), current, available, id => {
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

function stationRoster() {
  const { hero, companions } = profile.campaign;
  return [hero, ...(companions ?? [])];
}

function assignedItems(hero) {
  return [...Object.values(hero.equipment ?? {}), hero.quickEquipment?.rig,
    ...(hero.quickEquipment?.slots ?? []),
    ...Object.values(hero.loadedWeapons ?? {}).flatMap(load => Array(load.rounds).fill(load.ammo))].filter(Boolean);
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
  const next = update(previous);
  const inventory = { ...sharedCampaignInventory() };
  for (const id of assignedItems(previous)) inventory[id] = (inventory[id] ?? 0) + 1;
  for (const id of assignedItems(next)) {
    if (!inventory[id]) return;
    if (--inventory[id] === 0) delete inventory[id];
  }
  roster[index] = next;
  if (save({ ...profile, campaign: { ...campaign, inventory, hero: roster[0], companions: roster.slice(1),
    spiritEarned: (campaign.spiritEarned ?? 0) + Math.max(0, (next.level ?? 1) - (previous.level ?? 1)) } })) {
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

function renderStationRoster() {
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
      health.setAttribute("aria-label", "Здоровье: " + health.value + " из " + health.max);
      card.append(health);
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
    heroCurrentHealth(selected) + " / " + selected.health + " НР";
  if (details) renderStationHero(selected);
  if (development) renderRosterDevelopment(selected);
  if (leveling) renderLevelUp(selected);
  renderStationHeroInventory();
}

function buryStationCompanion(hero) {
  const { campaign } = profile;
  const companions = campaign.companions ?? [];
  if (!hero.dead || !companions.includes(hero) || !window.confirm("Похоронить: " + hero.name + "?")) return;
  const inventory = { ...sharedCampaignInventory() };
  for (const id of assignedItems(hero)) inventory[id] = (inventory[id] ?? 0) + 1;
  if (save({ ...profile, campaign: { ...campaign, inventory, companions: companions.filter(member => member !== hero),
    spiritEarned: (campaign.spiritEarned ?? 0) + 1 } })) {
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
    if (state.anyaTalk === false) recruitStationAnya(state, campaign.hero, 150);
    else stationDialogueCheck("anyaTalk", "speech", 15, null,
      "Хорошо, я пойду с тобой. Только дай собрать сумку.",
      "Я должна аптекарю 150 A. Пока долг висит, уйти не могу.", stationSkillUsers("speech")[0]?.index);
    if (!dialogueState().anyaJoined) renderStationRecruitment(index);
  };
  panel.append(rosterButton(state.anyaTalk === false ? "Погасить долг Ани · 150 A" : "Пригласить Аню · Разговор 15",
    recruit, state.anyaTalk === false && (campaign.hero.resources?.money ?? 0) < 1500));
}

function renderStationHeroInventory() {
  const stock = Object.entries(sharedCampaignInventory()).filter(([, count]) => count > 0);
  const filters = [["", "Все"], ["gear", "Вещи"], ["supplies", "Расходка"], ["loot", "Лут"], ["habar", "Хабар"]];
  get("station-inventory-filters").replaceChildren(...filters.map(([id, title]) => {
    const button = rosterButton(title, () => { stationInventoryFilter = id; renderStationHeroInventory(); });
    button.setAttribute("aria-pressed", String(stationInventoryFilter === id));
    return button;
  }));
  let weight = 0;
  let unknown = 0;
  const cells = [];
  const supplies = [...shopCatalog.ammo, ...shopCatalog.medicine, ...shopCatalog.grenades];
  for (const [id, quantity] of stock) {
    const item = stationItem(id);
    const baseId = item?.baseId ?? id;
    const type = drawTechnoparkReward.item(baseId)?.type;
    const category = type === "habar" ? "habar" : item?.bulk || supplies.some(entry => entry.id === baseId) ||
      ["medicine", "food", "stimulant", "grenade"].includes(type) ? "supplies" :
      item?.hex || ["weapon", "body", "accessory"].includes(type) ||
      [shopCatalog.armor, shopCatalog.helmets, shopCatalog.gear].some(group => group.some(entry => entry.id === baseId)) ? "gear" : "loot";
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
    cells.push(cell);
  }
  const team = [...stationRoster(), profile.campaign.guest].filter(hero => hero && !hero.dead);
  const capacity = team.reduce((sum, hero) => sum + (1 + (hero.attributes?.strength ?? 0)) * 10, 0);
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
  return hero.dead ? 0 : Math.min(hero.health ?? 120, hero.currentHealth ?? hero.health ?? 120);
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
  return [...new Set([hero.perk, ...(hero.perks ?? [])].filter(Boolean))];
}

function availableHeroPerks(hero, level) {
  const known = new Set(heroPerks(hero));
  const starting = startingPerks[hero.profession] ?? [];
  const advanced = level >= 3 ? (advancedPerkRows[hero.profession] ?? []).map(
    ([row, requiredLevel, prior, title, description]) => ({
      id: hero.profession + "-" + row, level: requiredLevel, requires: hero.profession + "-" + prior, title, description
    })
  ) : [];
  return [...starting, ...advanced].filter(perk => !known.has(perk.id) &&
    (perk.level ?? 1) <= level && (!perk.requires || known.has(perk.requires)));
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
  const confirm = rosterButton("Поднять уровень", () => levelUpRosterHero(selectedRosterIndex, selected), Boolean(perks.length));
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
    effect.textContent = perk.description;
    content.append(name, rank, effect);
    card.append(content);
    card.firstElementChild.onchange = () => {
      selected = perk.id;
      confirm.disabled = false;
    };
    choices.append(card);
  }
  get("station-level-up").replaceChildren(title, choices, confirm);
}

function levelUpRosterHero(index, perkId) {
  const hero = stationRoster()[index];
  const level = hero.level ?? 1;
  const threshold = experienceThresholds[level - 1];
  if (hero.dead || threshold == null || (hero.experience ?? 0) < threshold) return;
  const perks = availableHeroPerks(hero, level + 1);
  const selected = perks.find(perk => perk.id === perkId);
  if (perks.length && !selected) return;

  const gain = 10 * (rollBetween(1, 4) + (hero.attributes?.strength ?? 0));
  const treats = 4 + (hero.attributes?.intelligence ?? 0);
  rosterMode = "detail";
  if (updateRosterHero(index, current => ({
    ...current, level: level + 1, experience: current.experience - threshold,
    health: (current.health ?? 120) + gain, currentHealth: heroCurrentHealth(current) + gain,
    perks: selected ? [...heroPerks(current), selected.id] : heroPerks(current),
    pendingLevelPerks: (current.pendingLevelPerks ?? 0) + Number(!selected),
    resources: { ...current.resources, treats: (current.resources?.treats ?? 0) + treats }
  }))) {
    const result = get("station-level-result");
    result.textContent = hero.name + " · уровень " + (level + 1) + " · здоровье +" + gain + " НР · +" +
      treats + " плюшек" + (selected ? " · перк: " + selected.title : " · выбор перка отложен");
    result.hidden = false;
  } else {
    rosterMode = "level";
  }
}

function renderRosterDevelopment(hero) {
  const balance = hero.resources?.treats ?? 0;
  const heading = document.createElement("h3");
  heading.textContent = "Плюшки · " + hero.name + " · " + balance;
  const buy = (title, cost, update) => makePurchase(title, cost + " пл.", balance < cost, () => {
    updateRosterHero(selectedRosterIndex, current => {
      if ((current.resources?.treats ?? 0) < cost) return current;
      const updated = update(current);
      return { ...updated, resources: { ...updated.resources, treats: current.resources.treats - cost } };
    });
  });
  const statButtons = attributes.filter(([key]) => (hero.attributes?.[key] ?? 0) < attributeMaximum)
    .map(([key, title]) => buy(title + " +1", 6, current => ({
      ...current,
      health: key === "strength" ? (current.health ?? 120) + 30 : current.health,
      pendingBonusSkills: (current.pendingBonusSkills ?? 0) + Number(key === "intelligence"),
      attributes: { ...current.attributes, [key]: (current.attributes?.[key] ?? 0) + 1 }
    })));
  const skills = hero.skills ?? [];
  const allSkills = Object.values(skillGroups).flat();
  const skillButtons = allSkills.flatMap(([id, title]) => {
    const learned = skills.find(skill => skill.id === id);
    if ((learned?.bonus ?? 0) >= 2) return [];
    const bonus = learned ? (learned.bonus ?? 0) + 1 : 0;
    return [buy((!learned ? "Изучить" : bonus === 1 ? "Любимый навык" : "Мастерский навык") + " — " + title,
      bonus === 2 ? 4 : 2, current => ({
        ...current, skills: [...(current.skills ?? []).filter(skill => skill.id !== id), { id, bonus }]
      }))];
  });
  const bonusSelect = document.createElement("select");
  bonusSelect.setAttribute("aria-label", "Бонусный навык");
  bonusSelect.replaceChildren(new Option("Выбери бонусный навык", ""),
    ...allSkills.filter(([id]) => !skills.some(skill => skill.id === id)).map(([id, title]) => new Option(title, id)));
  const claim = rosterButton("Изучить бесплатно · " + (hero.pendingBonusSkills ?? 0), () => {
    const id = bonusSelect.value;
    if (!id) return;
    updateRosterHero(selectedRosterIndex, current => {
      if (!(current.pendingBonusSkills > 0) || (current.skills ?? []).some(skill => skill.id === id)) return current;
      return { ...current, pendingBonusSkills: current.pendingBonusSkills - 1,
        skills: [...(current.skills ?? []), { id, bonus: 0 }] };
    });
  }, true);
  bonusSelect.onchange = () => { claim.disabled = !bonusSelect.value; };
  const bonusControls = hero.pendingBonusSkills > 0 ? [bonusSelect, claim] : [];
  const perkPrice = 4 + (hero.purchasedPerks ?? 0);
  const purchasable = availableHeroPerks(hero, hero.level ?? 1);
  const perkChoice = document.createElement("select");
  perkChoice.setAttribute("aria-label", "Перк для покупки");
  perkChoice.replaceChildren(new Option(purchasable.length ? "Выбери перк" : "Нет доступных перков", ""),
    ...purchasable.map(perk => new Option(perk.title, perk.id)));
  const perkDescription = document.createElement("p");
  const purchasePerk = rosterButton("Купить перк · " + perkPrice + " пл.", () =>
    acquireRosterPerk(perkChoice.value, true), true);
  const claimPerk = rosterButton("Выбрать отложенный перк", () => acquireRosterPerk(perkChoice.value, false), true);
  claimPerk.hidden = !(hero.pendingLevelPerks > 0);
  perkChoice.onchange = () => {
    perkDescription.textContent = purchasable.find(perk => perk.id === perkChoice.value)?.description ?? "";
    purchasePerk.disabled = !perkChoice.value || balance < perkPrice;
    claimPerk.disabled = !perkChoice.value;
  };
  get("station-hero-development").replaceChildren(heading, ...bonusControls, ...statButtons,
    buy("Здоровье +10", 1, current => ({ ...current, health: (current.health ?? 120) + 10 })),
    buy("Защита от радиации +1", 4, current => ({ ...current, radiationProtection: (current.radiationProtection ?? 0) + 1 })),
    ...skillButtons, perkChoice, perkDescription, purchasePerk, claimPerk);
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
  const weapons = [...shopCatalog.melee, ...shopCatalog.pistols, ...shopCatalog.light, ...shopCatalog.heavy,
    ...craftedEquipment.filter(item => item.craftEffects.includes("grip") || item.craftEffects.includes("sharpened"))];
  const stock = sharedCampaignInventory();
  const slotTypes = [
    ["weapon", "Основное оружие", weapons],
    ["secondaryWeapon", "Второе оружие", weapons],
    ["armor", "Броня", [...shopCatalog.armor, loanedWorkshopArmor,
      ...craftedEquipment.filter(item => item.craftEffects.includes("motionSensor"))]],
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
  const types = weapon.loading.types.map(id => shopCatalog.ammo.find(item => item.id === id));
  ammo.replaceChildren(...types.map(item => new Option(item.title + " · в запасе " + (stock[item.id] ?? 0), item.id)));
  ammo.value = loaded?.ammo ?? types[0].id;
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
  block.append(count, ammo, fill, unload);
  return block;
}

function openStationScene(scene) {
  currentStationScene = scene;
  const [title, image, alt] = stationScenes[scene];
  get("station-scene-title").textContent = title;
  const art = get("station-scene-art");
  art.classList.remove("station-dialogue-portrait");
  art.hidden = scene === "hero";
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
    const due = stage === "complete" ? technoparkSubmissionExperience(profile.campaign.hero, profile.campaign.technopark) : null;
    get("technopark-status").textContent = due
      ? "Охранник вернулся на Автозаводскую. Дима Лось выдал " + formatMoney(profile.campaign.technopark.moneyAward ??
        technoparkMoneyReward(profile.campaign.hero)) + " и " + (due.mission + due.medicine) + " опыта."
      : stage === "defeat" ? "Задание провалено." : "";
  }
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
  if (needsStationRoutine(campaign) || campaign.stationDialogue?.armorLoan === "due" || campaign.hero.dead || (campaign.technopark && campaign.technopark.stage !== "complete")) return;
  saveTechnopark({
    stage: "briefing", guestParticipates: Boolean(campaign.guest && completedMissionCount(campaign) > 0),
    hp: heroCurrentHealth(campaign.hero) + (campaign.stationLife?.missionEffects.health ?? 0),
    ratsCleared: false, searched: false
  }, { calendar: advanceCampaignCalendar(campaign, 0, 0) });
};

let technoparkAnimating = false;

function saveTechnopark(mission, changes = {}) {
  if (technoparkAnimating) return;
  const { campaign } = profile;
  const previous = campaign.technopark;
  const observedHealth = mission.units?.[0]?.hp ?? mission.hp;
  if (Number.isFinite(observedHealth)) {
    mission = { ...mission, lowestHealth: Math.min(mission.lowestHealth ?? observedHealth, observedHealth) };
  }
  if (previous?.stage !== mission.stage) {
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

function displaySavedTechnopark(mission, bannerShown = false) {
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
    openCampaignDefeat("В вылазке никто не выжил.");
  } else {
    openTechnopark();
  }
}

function heroHexMovement(hero) {
  const armor = stationItem(hero.equipment?.armor);
  const penalty = armor?.armorClass === "heavy" ? 2 : armor?.armorClass === "medium" ? 1 : 0;
  const bonus = heroPerks(hero).some(id => id === "assault-10" || id === "heavy-tank-16") ? 1 : 0;
  return 4 - penalty + bonus;
}

function technoparkBattle(mission, kind, changes) {
  const { hero: character, stationLife } = profile.campaign;
  const hero = { hero: true, name: character.name, q: 1, r: 2, hp: mission.hp };
  const rats = kind === "rats";
  let checks = mission.checks ?? [];
  let distanceFromHero = 5;
  if (rats) {
    const stealth = rollBetween(1, 20) + 4;
    const armor = stationItem(character.equipment?.armor);
    const awareness = technoparkSkillCheck("awareness", stealth, armor?.movingThreatDetection ?? 0);
    distanceFromHero = awareness.success ? 4 : 2;
    if (awareness.success) changes = { ...changes, ...technoparkCheckExperience(true, changes?.hero ?? character) };
    checks = [...checks, "Крысы: Скрытность " + stealth + ". " + awareness.text +
      technoparkExperienceNote(awareness.success) + " Начальная дистанция: " + distanceFromHero + " гекса."];
  }
  const positions = [];
  for (let r = 0; r < H; r++) for (let col = 0; col < W - r % 2; col++) {
    const q = col - Math.floor(r / 2);
    if (q > hero.q && distance(hero, { q, r }) >= distanceFromHero) positions.push({ q, r });
  }
  positions.sort((a, b) => distance(hero, a) - distance(hero, b) || Math.abs(a.r - hero.r) - Math.abs(b.r - hero.r));
  const enemies = positions.slice(0, rats ? rollBetween(3, 5) : 1).map((position, index) => ({
    ...position, name: rats ? "Крыса " + (index + 1) : "Страж", hp: rats ? 35 : 120,
    agility: rats ? 2 : 3, headAimChance: rats ? 0 : 30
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
  const units = [hero, ...(!rats && mission.guardJoins ? [guard] : []),
    ...(guest?.hp > 0 ? [guest] : []), ...enemies];
  const order = units.map((unit, index) => ({
    index, result: rollBetween(1, 20) + (unit.hero ? (character.attributes?.agility ?? 0) + bonusAgility : unit.attributes?.agility ?? unit.agility)
  })).sort((a, b) => b.result - a.result).map(entry => entry.index);
  const moveBudget = heroHexMovement(character);
  let battle = { ...mission, checks, stage: "battle", kind, acted: false, steps: moveBudget, moveBudget, lighting: "lamps", round: 1, attack: null,
    combatNote: "", units, order, originExtraUsed: false, intoxication: 0, feintTarget: null, catRescueUsed: false };
  battle = runTechnoparkEnemyTurns(battle, order.slice(0, order.indexOf(0)));
  saveTechnopark(battle, battle.stage === "defeat" ? {
    ...changes, hero: { ...(changes?.hero ?? character), dead: true }
  } : changes);
}

function technoparkSkillCheck(id, dc, equipmentBonus = 0) {
  const { hero, stationLife } = profile.campaign;
  const [, , attribute] = skillGroups["civil-skills"].find(([key]) => key === id);
  const bonus = skillCheckValue(hero, id);
  const effects = stationLife?.missionEffects;
  const restBonus = Number(effects?.restSkills?.includes(id) ?? false) + Number(effects?.restAttribute === attribute);
  const [, title] = skillGroups["civil-skills"].find(([key]) => key === id);
  return technoparkCheckResult(hero.name + " · " + title, bonus + restBonus + (effects?.actions ?? 0) + equipmentBonus -
    Number(hero.legend === "wastelander"), dc);
}

function technoparkCheckResult(title, bonus, dc) {
  const die = rollBetween(1, 20);
  const total = die + bonus;
  const success = total >= dc;
  const modifier = bonus < 0 ? " − " + Math.abs(bonus) : " + " + bonus;
  return { success, total, text: title + ": " + die + modifier + " = " + total +
    ", сложность " + dc + " — " + (success ? "удалось." : "не удалось.") };
}

const technoparkSkillExperience = 5;

function technoparkCheckExperience(success, hero = profile.campaign.hero) {
  return success ? { hero: { ...hero, experience: (hero.experience ?? 0) + technoparkExperienceAmount(hero, technoparkSkillExperience) } } : {};
}

function technoparkExperienceNote(success) {
  return success ? " +" + technoparkExperienceAmount(profile.campaign.hero, technoparkSkillExperience) + " опыта." : "";
}

function recordTechnoparkCheck(mission, flag, id, dc, successText, failureText) {
  if (mission[flag] != null) return;
  const { success, text } = technoparkSkillCheck(id, dc);
  saveTechnopark({ ...mission, [flag]: success, checks: [...(mission.checks ?? []), text + technoparkExperienceNote(success)],
    note: success ? successText : failureText }, technoparkCheckExperience(success));
}

function sneakPastTechnoparkGuard(mission) {
  const check = technoparkSkillCheck("stealth", 12);
  mission = { ...mission, checks: [...(mission.checks ?? []), check.text + technoparkExperienceNote(check.success)] };
  if (!check.success) {
    saveTechnopark({ ...mission, stage: "guard-encounter", note: "Страж заметил вас и перекрыл выход." });
    return;
  }
  saveTechnopark({ ...mission, stage: "rescue", note: "Вы с охранником тихо обошли Стража." }, technoparkCheckExperience(true));
}

function technoparkDoor(mission, method) {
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
  const skill = hero.skills?.find(entry => entry.id === "thievery");
  const bonus = method === "lock" ?
    (skill ? campaignSkillValue(hero, "agility", skill) : (hero.attributes?.agility ?? 0)) :
    (hero.attributes?.strength ?? 0);
  const dc = method === "lock" ? (mission.latchExamined ? 12 : 15) : 12;
  const check = technoparkCheckResult(hero.name + " · " + (method === "lock" ? "Воровские умения" : "Сила"),
    bonus + fatigue - Number(method === "lock" && hero.legend === "wastelander"), dc);
  mission = { ...mission, checks: [...(mission.checks ?? []), check.text + technoparkExperienceNote(check.success)] };
  const tries = lockAttempts + Number(method === "lock");
  mission.lockAttempts = tries;
  if (check.success) {
    saveTechnopark({ ...mission, stage: method === "lock" ? "guard-choice" : "guard-encounter",
      note: method === "lock" ? "" : "Дверь поддалась. На шум прибежал Страж." }, technoparkCheckExperience(true));
  } else {
    saveTechnopark({ ...mission, note: tries >= 3
      ? "Защёлку больше не вскрыть отмычкой. Остаётся выломать дверь. Страж уже услышал шум."
      : "Защёлка не поддалась." });
  }
}

function recruitTechnoparkGuard(mission) {
  if (mission.guardJoins != null) return;
  const check = technoparkSkillCheck("speech", 12);
  saveTechnopark({ ...mission, guardJoins: check.success,
    checks: [...(mission.checks ?? []), check.text + technoparkExperienceNote(check.success)] },
    technoparkCheckExperience(check.success));
}

function finishTechnopark(mission) {
  if (profile.campaign.technopark?.stage !== "rescue") return;
  const medical = technoparkSkillCheck("medicine", 10);
  saveTechnopark({ ...mission, stage: "debrief", medicalSuccess: medical.success, medicalCheck: medical.text,
    checks: [...(mission.checks ?? []), medical.text] });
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

function technoparkSubmissionExperience(hero, mission) {
  return {
    mission: technoparkExperienceAmount(hero, 80),
    medicine: technoparkExperienceAmount(hero, mission.medicalSuccess ? 10 : 0)
  };
}

function renderTechnoparkExperienceSummary(mission) {
  const { hero } = profile.campaign;
  const checks = (mission.checks ?? []).flatMap(text => {
    const match = /^(.*?)\s*\+(\d+) опыта\./.exec(text);
    return match ? [{ title: match[1].trim(), xp: Number(match[2]) }] : [];
  });
  const earned = checks.reduce((sum, check) => sum + check.xp, 0);
  const due = technoparkSubmissionExperience(hero, mission);
  const row = (title, xp) => [title, "+" + xp + " опыта"];
  renderList("technopark-experience-lines", [
    ...checks.map(check => row(check.title, check.xp)),
    ...(mission.medicalSuccess ? [row("Первая помощь · Медицина", due.medicine)] : []),
    row("Выполнение задания", due.mission)
  ]);
  const { penalty, bonus } = technoparkExperienceModifiers(hero);
  const modifiers = [];
  if (penalty) modifiers.push("−" + penalty + "% за национальность");
  if (bonus) modifiers.push("+" + bonus + "% к получаемому опыту");
  get("technopark-experience-modifiers").hidden = !modifiers.length;
  get("technopark-experience-modifiers").textContent = "Модификаторы опыта: " + modifiers.join(", ");
  get("technopark-experience-total").textContent = "Уже начислено: " + earned +
    " · при сдаче: +" + (due.mission + due.medicine) + " · всего за вылазку: " + (earned + due.mission + due.medicine);
}

function completedMissionCount(campaign) {
  return campaign.completedMissionCount ?? Number(campaignAchievements(campaign).has("technopark-tunnel") ||
    campaign.technopark?.stage === "complete");
}

function recordMissionCompletion(campaign, id, { tutorial = false } = {}) {
  const achievements = campaignAchievements(campaign);
  achievements.add(id);
  return {
    completedMissionCount: completedMissionCount(campaign) + 1,
    completedMainMissionCount: (campaign.completedMainMissionCount ?? 0) + Number(!tutorial),
    completedAchievements: [...achievements]
  };
}

function collectTechnoparkReward() {
  const { campaign } = profile;
  const mission = campaign.technopark;
  if (mission?.stage !== "debrief") return;
  const due = technoparkSubmissionExperience(campaign.hero, mission);
  const hero = { ...campaign.hero, currentHealth: Math.min(campaign.hero.health ?? 120, mission.hp ?? heroCurrentHealth(campaign.hero)),
    experience: (campaign.hero.experience ?? 0) + due.mission + due.medicine,
    resources: { ...campaign.hero.resources, money: (campaign.hero.resources?.money ?? 0) + technoparkMoneyReward(campaign.hero) } };
  saveTechnopark({ ...mission, stage: "complete", moneyAward: technoparkMoneyReward(campaign.hero) }, {
    hero, stationLife: null, calendar: campaignCalendar(campaign),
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

function searchTechnoparkLoot(flag) {
  const { hero, technopark: mission } = profile.campaign;
  if (mission[flag]) return;
  const reward = drawTechnoparkReward({ int: rollBetween });
  reward.money = technoparkMoneyReward(hero, reward.money);
  const inventory = { ...sharedCampaignInventory() };
  const loot = addExpeditionReward(inventory, reward);
  saveTechnopark({ ...mission, [flag]: true, loot: { ...mission.loot, [flag]: "Найдено: " + loot + "." },
    lootRewards: { ...mission.lootRewards, [flag]: reward }
  }, {
    inventory,
    hero: { ...hero, resources: { ...hero.resources, money: (hero.resources?.money ?? 0) + reward.money } }
  });
}

function openTechnopark() {
  const mission = profile.campaign.technopark;
  if (mission.stage === "battle" && mission.moveBudget == null) {
    const moveBudget = heroHexMovement(profile.campaign.hero);
    const steps = mission.movementChoice ? 0 : Math.max(0, moveBudget - (5 - mission.steps));
    if (save({ ...profile, campaign: { ...profile.campaign, technopark: { ...mission, moveBudget, steps } } })) {
      openTechnopark();
      return;
    }
  }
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
  const go = stage => saveTechnopark({ ...mission, stage, note: "" });
  const art = get("technopark-art");
  const grid = get("technopark-hex");
  grid.hidden = mission.stage !== "battle";
  get("expedition-inventory").hidden = !grid.hidden;
  if (grid.hidden) renderSharedInventory("expedition-inventory-cells");
  art.hidden = !grid.hidden;
  art.classList.toggle("technopark-npc", mission.stage === "briefing");
  let text;
  switch (mission.stage) {
    case "briefing":
      art.src = "technopark-dima.jpg";
      text = "У заставы Дима Лось указывает на тоннель. «Охранник ушёл в сторону Технопарка и не вернулся. Дальше развилка. Посмотри оба хода, если понадобится».";
      if (mission.tunnelStudied == null) add(technoparkSkillAction("Изучить маршрут · Знание тоннелей 10", "tunnelLore"), () =>
        recordTechnoparkCheck(mission, "tunnelStudied", "tunnelLore", 10,
          "Ты узнаёшь служебное ответвление на схеме заставы.", "Разобраться в схеме не удалось."));
      if (mission.note) text += " " + mission.note;
      add("Войти в тоннель", () => go("fork"));
      break;
    case "fork":
      art.src = "technopark-fork.jpg";
      text = "Тоннель раздваивается. Слева слышится шорох. Справа виден технический проход.";
      if (mission.tracksExamined) text += " Следы сапог ведут вправо, крысиные следы — влево.";
      if (mission.tracksExamined == null) add(technoparkSkillAction("Осмотреть следы · Внимательность 10", "awareness"), () =>
        recordTechnoparkCheck(mission, "tracksExamined", "awareness", 10, "", "Следы разобрать не удалось."));
      if (mission.note) text += " " + mission.note;
      add("Пойти на шорох", () => mission.ratsCleared ? go("rat-aftermath") : technoparkBattle(mission, "rats"));
      add("Осмотреть технический проход", () => go("door"));
      break;
    case "corpse":
    case "rat-aftermath":
    case "guard-aftermath": {
      const rats = mission.stage !== "guard-aftermath";
      art.src = rats ? "technopark-corpse.jpg" : "technopark-guard-art.png";
      text = rats ? "Крысы повержены. На полу тело жителя станции. Это не пропавший охранник." :
        "Страж повержен. Охранник ждёт, пока ты осмотришь место боя.";
      text += " Здоровье: " + mission.hp + " из " + technoparkMaxHealth() + " НР.";
      if (mission.medicalNote) text += " " + mission.medicalNote;
      const strength = treatmentStrength(profile.campaign.hero);
      text += " Сила для лечения: " + strength + ".";
      const patients = technoparkPatients(mission);
      for (const patient of patients) {
        if (patient.index) text += " " + patient.name + ": " + patient.hp + " из " + patient.max + " НР.";
        if (patient.hp >= patient.max) continue;
        for (const id of Object.keys(technoparkMedicines)) {
          const count = technoparkSupplyCount(id);
          const name = shopCatalog.medicine.find(item => item.id === id).title;
          if (count) add(technoparkSkillAction(patient.name + " · " + name + " ×" + count + " · 1 Сила", "medicine"),
            () => healAfterTechnoparkFight(id, patient.index), !strength);
        }
      }
      const flag = rats ? "searched" : "searchedGuard";
      if (mission[flag]) text += " " + (mission.loot?.[flag] ?? "Осмотр завершён.");
      else add(rats ? "Обыскать тела" : "Обыскать Стража", () => searchTechnoparkLoot(flag));
      add(rats ? "Вернуться к развилке" : "Вернуться к охраннику", () => go(rats ? "fork" : "rescue"));
      break;
    }
    case "door":
      art.src = "technopark-door.webp";
      text = "Из-за двери с защёлкой слышен голос охранника. Он полез в ответвление за ценностями, дверь захлопнулась. Изнутри до защёлки не дотянуться.";
      if (mission.note) text += " " + mission.note;
      else if ((mission.lockAttempts ?? 0) >= 3) text += " Остаётся выломать дверь. Страж уже услышал шум.";
      if ((mission.lockAttempts ?? 0) < 3 && mission.latchExamined == null) add(technoparkSkillAction("Изучить защёлку · Инженерия 10", "engineering"), () =>
        recordTechnoparkCheck(mission, "latchExamined", "engineering", 10,
          "Ты разобрался в устройстве защёлки. Вскрыть её будет проще.", "Устройство защёлки осталось непонятным."));
      if (mission.latchExamined && !mission.note) text += " Ты знаешь, как устроена защёлка.";
      if ((mission.lockAttempts ?? 0) < 3) add(technoparkSkillAction("Вскрыть защёлку · Воровские умения " +
        (mission.latchExamined ? 12 : 15) + " · попыток осталось " + (3 - (mission.lockAttempts ?? 0)), "thievery"), () => technoparkDoor(mission, "lock"));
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
      add(quiet ? "Отправиться искать Стража" : "Вступить в бой со Стражем", () => technoparkBattle(mission, "guard"));
      break;
    }
    case "battle":
      text = mission.kind === "rats" ? "Стая крыс бросается на героя." : "На шум прибегает Страж.";
      renderTechnoparkHex(mission);
      if (mission.units[0].hp > 0) {
        if (mission.painPending) renderTechnoparkPainChoice(mission, actions);
        else renderTechnoparkControls(mission, actions);
      } else {
        text = "Герой повержен. Союзники продолжают бой.";
        actions.append(get("technopark-end-turn"));
      }
      break;
    case "rescue":
      art.src = "technopark-rescue-art.png";
      text = "Охранник жив. После первой помощи он сможет дойти до Автозаводской.";
      if (mission.note) text += " " + mission.note;
      add(technoparkSkillAction("Оказать первую помощь и вернуться · Медицина 10", "medicine"), () => finishTechnopark(mission));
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
  get("technopark-text").textContent = text;
  if (activeScreen !== "technopark") show("technopark", "technopark-title");
}

const technoparkMedicines = { bandage: [10, 30], sterileBandage: [10, 20], dressingKit: [20, 50], medicKit: [30, 80], doctorKit: [40, 100] };

function technoparkMaxHealth() {
  const { hero, stationLife } = profile.campaign;
  return (hero.health ?? 120) + (stationLife?.missionEffects.health ?? 0);
}

function technoparkSupplyCount(id, combat = false) {
  const { hero } = profile.campaign;
  const quick = (hero.quickEquipment?.slots ?? []).filter(item => item === id).length;
  return (combat ? 0 : (sharedCampaignInventory()[id] ?? 0)) + quick;
}

function consumeTechnoparkSupply(id, combat = false) {
  const { hero } = profile.campaign;
  const inventory = { ...sharedCampaignInventory() };
  if (!combat && inventory[id] > 0) {
    if (--inventory[id] === 0) delete inventory[id];
    return { inventory };
  }
  const slots = [...(hero.quickEquipment?.slots ?? [])];
  const index = slots.indexOf(id);
  if (index < 0) return null;
  slots[index] = "";
  return { inventory, hero: { ...hero, quickEquipment: { ...hero.quickEquipment, slots } } };
}

function healOnStation(id) {
  const { campaign } = profile;
  const { hero } = campaign;
  if (needsStationRoutine(campaign) || hero.dead || !treatmentStrength(hero) ||
      heroCurrentHealth(hero) >= (hero.health ?? 120) || !technoparkMedicines[id]) return;
  const changes = consumeTechnoparkSupply(id);
  if (!changes) return;
  const practitioner = stationSkillUsers("medicine")[0]?.hero ?? hero;
  const healed = recoverHealth(hero, medicineRecovery(id, practitioner));
  const nextHero = { ...spendTreatmentStrength(changes.hero ?? hero), currentHealth: healed };
  if (save({ ...profile, campaign: { ...campaign, ...changes, hero: nextHero } })) openStationScene("home");
}

function technoparkPatients(mission) {
  const { hero, guest } = profile.campaign;
  const patients = [{ index: 0, name: hero.name, hp: mission.hp, max: technoparkMaxHealth() }];
  mission.units?.forEach((unit, index) => {
    if (unit.ally && unit.hp > 0 && (unit.guest || mission.stage === "guard-aftermath")) {
      patients.push({ index, name: unit.name, hp: unit.hp, max: unit.guest ? guest?.health ?? 120 : 140 });
    }
  });
  return patients;
}

function healAfterTechnoparkFight(id, index = 0) {
  const { hero, technopark: mission } = profile.campaign;
  if (!["corpse", "rat-aftermath", "guard-aftermath"].includes(mission.stage)) return;
  const patient = technoparkPatients(mission).find(choice => choice.index === index);
  if (!patient || patient.hp >= patient.max || !technoparkMedicines[id] || !treatmentStrength(hero)) return;
  const changes = consumeTechnoparkSupply(id);
  if (!changes) return;
  const roll = medicineRecovery(id, hero);
  const gain = Math.min(patient.max - patient.hp, roll);
  const hp = patient.hp + gain;
  const units = mission.units?.map((unit, slot) => slot === index ? { ...unit, hp } : unit);
  saveTechnopark({ ...mission, units, hp: index ? mission.hp : hp,
    medicalNote: patient.name + ": восстановлено " + gain + " НР. Потрачено 1 очко Силы." },
    { ...changes, hero: spendTreatmentStrength(changes.hero ?? hero) });
}

function technoparkWeapons() {
  const { hero } = profile.campaign;
  const equipped = ["weapon", "secondaryWeapon"].flatMap(slot => {
    const item = stationItem(hero.equipment?.[slot]);
    return item?.hex ? [{ ...item, slot }] : [];
  });
  return [{ id: "unarmed", slot: "unarmed", title: "Удар в ближнем бою",
    hex: { min: 35, max: 35, reach: 1, strengthMultiplier: 5 } }, ...equipped];
}

function reloadTechnoparkWeapon(item, ammo) {
  const { hero, technopark: mission } = profile.campaign;
  if (mission.stage !== "battle" || mission.acted || !item.loading.types.includes(ammo)) return;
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
  const chosen = shopCatalog.ammo.find(entry => entry.id === ammo);
  saveTechnopark({ ...mission, acted: true, attack: null,
    aimTarget: chosen.bodyOnly ? "body" : mission.aimTarget,
    combatNote: "Заряжено: " + chosen.title + " ×" + count + "." }, {
    inventory, hero: { ...hero, loadedWeapons: { ...hero.loadedWeapons, [item.slot]: { ammo, rounds: existing + count } } }
  });
}

function technoparkCellCenter(q, r) {
  return [17 + (q + r / 2) * 25, 88 + r * 10.8253];
}

function playTechnoparkShots(mission, { from, to, outcomes, targetIndex }) {
  const arena = get("technopark-grid");
  const namespace = arena.namespaceURI;
  const [x, y] = technoparkCellCenter(from.q, from.r);
  const [tx, ty] = technoparkCellCenter(to.q, to.r);
  technoparkAnimating = true;
  let index = 0;
  const delay = profile.settings.reduceMotion ? 20 : 125;
  function showShot() {
    if (activeScreen !== "technopark" || index >= outcomes.length) {
      technoparkAnimating = false;
      if (activeScreen === "technopark") displaySavedTechnopark(mission);
      return;
    }
    const hit = outcomes[index++] !== "промах";
    const target = arena.querySelector('[data-hex-sprite="' + targetIndex + '"]');
    if (hit && target) {
      target.classList.remove("hex-impact-flash");
      target.getBoundingClientRect();
      target.classList.add("hex-impact-flash");
    }
    const line = document.createElementNS(namespace, "line");
    for (const [key, value] of Object.entries({ x1: x, y1: y - 18, x2: tx, y2: ty - (hit ? 10 : 24) })) {
      line.setAttribute(key, value);
    }
    line.setAttribute("class", hit ? "hex-shot-hit" : "hex-shot-miss");
    arena.append(line);
    setTimeout(() => {
      line.remove();
      const last = index >= outcomes.length;
      if (last && activeScreen === "technopark" && !profile.settings.reduceMotion) setTimeout(showShot, 260);
      else showShot();
    }, delay);
  }
  showShot();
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
      renderTechnoparkHex({ ...mission, units: frame.units, activeUnit: frame.actor,
        combatNote: frame.note ?? "" });
      if (frame.blast) {
        const arena = get("technopark-grid");
        const [x, y] = technoparkCellCenter(frame.blast.q, frame.blast.r);
        const ring = document.createElementNS(arena.namespaceURI, "ellipse");
        ring.setAttribute("cx", x);
        ring.setAttribute("cy", y);
        ring.setAttribute("rx", "35");
        ring.setAttribute("ry", "15");
        ring.setAttribute("class", "hex-blast-flash");
        arena.append(ring);
        await delay(380);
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
        await delay(260);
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

function renderTechnoparkHex(mission) {
  const arena = get("technopark-grid");
  const hero = mission.units[0];
  const enemies = mission.units.filter(unit => !unit.hero && !unit.ally);

  arena.replaceChildren();
  const order = mission.order ?? mission.units.map((_, index) => index);
  const active = mission.activeUnit ?? 0;
  const playerIndex = order.indexOf(active);
  const turns = [...order.slice(playerIndex), ...order.slice(0, playerIndex)];
  get("technopark-initiative").replaceChildren(...turns.filter(index => mission.units[index].hp > 0).map(index => {
    const chip = document.createElement("li");
    chip.textContent = mission.units[index].hero ? "Ты" : mission.units[index].name;
    if (index === active) chip.setAttribute("aria-current", "step");
    return chip;
  }));
  const svg = name => document.createElementNS("http://www.w3.org/2000/svg", name);
  const background = svg("image");
  background.setAttribute("href", mission.kind === "rats" ? "technopark-rats-art.png" : "technopark-guard-art.png");
  background.setAttribute("x", "0");
  background.setAttribute("y", "-105");
  background.setAttribute("width", "400");
  background.setAttribute("height", "300");
  background.setAttribute("preserveAspectRatio", mission.kind === "rats" ? "xMidYMax slice" : "xMaxYMax slice");
  arena.append(background);
  for (let r = 0; r < H; r++) for (let col = 0; col < W - r % 2; col++) {
    const q = col - Math.floor(r / 2);
    const [x, y] = technoparkCellCenter(q, r);
    const cell = svg("polygon");
    cell.setAttribute("points", Array.from({ length: 6 }, (_, index) => {
      const angle = (60 * index + 30) * Math.PI / 180;
      return [x + 14.45 * Math.cos(angle), y + 7.2169 * Math.sin(angle)].join(",");
    }).join(" "));
    const unit = mission.units.find(entry => entry.hp > 0 && entry.q === q && entry.r === r);
    cell.setAttribute("class", unit?.hero || unit?.ally ? "hex-hero" : unit ? "hex-enemy" : "hex-ground");
    cell.onclick = () => technoparkHexAction(q, r);
    arena.append(cell);
    if (unit) {
      const index = mission.units.indexOf(unit);
      const spriteGroup = svg("g");
      spriteGroup.dataset.hexSprite = String(index);
      spriteGroup.setAttribute("pointer-events", "none");
      if (index === active) spriteGroup.classList.add(unit.hero || unit.ally ? "hex-active-hero" : "hex-active-enemy");
      const sprite = svg("image");
      sprite.setAttribute("href", unit.hero || unit.ally ? "technopark-hero-sprite.png" :
        mission.kind === "rats" ? "technopark-rat-sprite.png" : "technopark-guard-sprite.png");
      sprite.setAttribute("x", x - 19);
      sprite.setAttribute("y", y - (mission.kind === "rats" && !unit.hero ? 18 : 46));
      sprite.setAttribute("width", "38");
      sprite.setAttribute("height", mission.kind === "rats" && !unit.hero ? "25" : "53");
      sprite.setAttribute("preserveAspectRatio", "xMidYMax meet");
      sprite.setAttribute("pointer-events", "none");
      if (unit.facing === -1) sprite.setAttribute("transform", "translate(" + 2*x + " 0) scale(-1 1)");
      spriteGroup.append(sprite);
      arena.append(spriteGroup);
      const label = svg("text");
      label.setAttribute("x", x);
      label.setAttribute("y", y + 14);
      label.textContent = unit.hero ? "Ты" : unit.name;
      arena.append(label);
      if (unit.ran) {
        const popup = svg("text");
        popup.setAttribute("class", "hex-run-popup");
        popup.setAttribute("x", x);
        popup.setAttribute("y", y - (mission.kind === "rats" ? 22 : 49));
        popup.textContent = "бег";
        arena.append(popup);
      }
    }
  }
  get("technopark-combat-log").textContent = "Раунд " + (mission.round ?? 1) + " · НР: " + hero.hp + " · шагов: " + mission.steps + "/" + ((mission.moveBudget ?? heroHexMovement(profile.campaign.hero)) +
      (mission.movementChoice === "run" ? technoparkRunSteps : 0)) +
    " · " + enemies.filter(enemy => enemy.hp > 0).map(enemy => enemy.name + " " + enemy.hp + " НР").join(" · ") +
    (mission.combatNote ? " · " + mission.combatNote : "");
}

const technoparkRunSteps = 4;

function runTechnoparkHero(mission) {
  if (mission !== profile.campaign.technopark || mission.stage !== "battle" || mission.acted) return;
  saveTechnopark({ ...mission, steps: mission.steps + technoparkRunSteps, acted: true, attack: null,
    movementChoice: "run", combatNote: "Бег · +" + technoparkRunSteps + " клетки." });
}

function technoparkPainCheck(damage, remainingHp, maxHp, hero, roll = rollBetween) {
  if (remainingHp <= 0 || damage * 10 <= maxHp) return null;
  const dc = 5 + Math.round(damage / 20);
  const die = roll(1, 20);
  const bonus = (hero.attributes?.perception ?? 0) + (hero.legend === "ussr" ? 2 : 0);
  const total = die + bonus;
  const passed = total >= dc;
  const title = passed ? "Сила воли" : "Больно";
  return { passed, title, note: title + " · Восприятие: " + die + " + " + bonus + " = " + total + " · сложность " + dc };
}

function painAttributeAvailable(hero, attribute) {
  return (hero.attributes?.[attribute] ?? 0) > (hero.spentAttributes?.[attribute] ?? 0);
}

function renderTechnoparkPainChoice(mission, actions) {
  const { hero } = profile.campaign;
  const note = document.createElement("p");
  note.textContent = mission.painNote ?? "Больно. Потрать Волю или пропусти ход.";
  actions.append(note);
  const options = [["perception", "Потратить 1 Волю"]];
  if (heroPerks(hero).some(id => id === "engineer-27" || id === "heavy-tank-13")) {
    options.push(["strength", "Каменная стена · потратить 1 Силу"]);
  }
  for (const [attribute, label] of options) {
    actions.append(rosterButton(label, () => {
      if (profile.campaign.technopark !== mission || !painAttributeAvailable(profile.campaign.hero, attribute)) return;
      const spentAttributes = { ...hero.spentAttributes, [attribute]: (hero.spentAttributes?.[attribute] ?? 0) + 1 };
      saveTechnopark({ ...mission, painPending: false, combatNote: "Герой преодолел боль." },
        { hero: { ...hero, spentAttributes } });
    }, !painAttributeAvailable(hero, attribute)));
  }
  actions.append(rosterButton("Пропустить ход", () => endTechnoparkTurn(true)));
}

function renderTechnoparkControls(mission, actions) {
  const weapons = technoparkWeapons();
  const weapon = weapons.find(item => item.slot === (mission.weaponSlot ?? mission.attack)) ?? weapons[0];
  const previous = profile.campaign.hero;
  const load = previous.loadedWeapons?.[weapon.slot];
  const loadedAmmo = shopCatalog.ammo.find(item => item.id === load?.ammo);
  const settings = document.createElement("div");
  settings.className = "hex-control-settings";
  const buttons = document.createElement("div");
  buttons.className = "hex-control-buttons";
  const change = patch => saveTechnopark({ ...mission, ...patch });
  const button = (label, callback, disabled, active = false) => {
    const control = rosterButton(label, callback, disabled);
    if (active) control.setAttribute("aria-pressed", "true");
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
      "/" + item.loading.capacity + " · зона " + item.hex.range + " кл." : "")
  ]), weapon.slot, slot => change({ weaponSlot: slot, attack: null, fireMode: "single", aimTarget: "body" }), mission.acted);
  const modes = [["single", "Одиночный"]];
  if (weapon.hex.shots > 1) modes.push(["burst", (weapon.hex.fullBurst ? "Очередь" : "Дуплет") +
    " · " + weapon.hex.shots + " выстр. · −" + weapon.hex.shotPenalty + " п.п."]);
  choice("Режим", modes, mission.fireMode ?? "single", fireMode => change({ fireMode }), mission.acted || modes.length === 1);
  const aims = [["body", "Корпус"], ["head", "Голова · −30"], ["arm", "Рука · −20"], ["leg", "Нога · −20"]];
  const bodyOnly = !weapon.loading || weapon.hex.flame || loadedAmmo?.bodyOnly;
  choice("Прицел", bodyOnly ? aims.slice(0, 1) : aims,
    bodyOnly ? "body" : mission.aimTarget ?? "body", aimTarget => change({ aimTarget }), mission.acted || bodyOnly);
  const light = LIGHTING[mission.lighting ?? "lamps"];
  const lightInfo = document.createElement("small");
  lightInfo.textContent = light.name + " · −" + light.penalty + " п.п. за зону";
  settings.append(lightInfo);

  button("Перемещение", () => change({ attack: null, combatNote: "" }), false, !mission.attack);
  button(weapon.loading ? "Выстрел" : "Атака", () => change({ attack: weapon.slot, combatNote: "Выбери цель на гексах." }),
    mission.acted || (weapon.loading && !load?.rounds), mission.attack === weapon.slot);
  if (weapon.loading) {
    const stock = sharedCampaignInventory();
    const available = weapon.loading.types.filter(id =>
      stock[id] > 0 && (id !== load?.ammo || (load.rounds ?? 0) < weapon.loading.capacity));
    const fallback = load?.ammo ?? weapon.loading.types[0];
    const defaultAmmo = available.includes(fallback) ? fallback : available[0];
    const ammoSelect = available.length > 1 ? choice("Тип для перезарядки",
      available.map(id => [id, shopCatalog.ammo.find(item => item.id === id).title + " · " + stock[id]]),
      defaultAmmo, null, mission.acted) : null;
    button("Перезарядить", () => reloadTechnoparkWeapon(weapon, ammoSelect?.value ?? defaultAmmo),
      mission.acted || !available.length);
  }
  const aim = { steps: mission.steps, moveBudget: mission.moveBudget, movementChoice: mission.movementChoice };
  const fullMovement = reserveMovement(aim, "aim");
  button("Прицелиться", () => change(aim), !fullMovement);
  if (technoparkMeleeOption(weapons)) button("Удар вместо движения", () => change({ attack: "melee-move" }), !fullMovement);
  button("Бег · +4 клетки", () => runTechnoparkHero(mission), mission.acted);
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
    }, mission.originExtraUsed || !mission.acted || !treatmentStrength(previous));
  }

  const consumables = document.createElement("div");
  consumables.className = "hex-control-buttons";
  const grenades = shopCatalog.grenades.filter(item => technoparkSupplyCount(item.id, true) > 0);
  const meds = shopCatalog.medicine.filter(item => technoparkMedicines[item.id] && technoparkSupplyCount(item.id, true) > 0);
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
      if (changes) saveTechnopark({ ...mission, steps: 0, movementChoice: "vodka", attack: null,
        intoxication: (mission.intoxication ?? 0) + 1, combatNote: "Опьянение усилилось." }, changes);
    }, !canDrink));
  }
  supplyControl(technoparkSkillAction("Лечение", "medicine"), meds, id => {
    if (profile.campaign.technopark !== mission || mission.acted) return;
    const changes = consumeTechnoparkSupply(id, true);
    if (!changes) return;
    const units = structuredClone(mission.units);
    units[0].hp = Math.min(technoparkMaxHealth(), units[0].hp +
      medicineRecovery(id, previous));
    saveTechnopark({ ...mission, units, acted: true, combatNote: "Медикамент применён." },
      { ...changes, hero: spendTreatmentStrength(changes.hero ?? previous) });
  }, mission.acted || !treatmentStrength(previous) || mission.units[0].hp >= technoparkMaxHealth());
  actions.append(settings, buttons, consumables, get("technopark-end-turn"));
}

function changeOriginExtraTurn(mission, hero, fullTurn) {
  const movement = fullTurn ? { steps: mission.moveBudget ?? heroHexMovement(hero), movementChoice: null } : {};
  saveTechnopark({ ...mission, ...movement, acted: false, attack: null, originExtraUsed: true },
    { hero: spendTreatmentStrength(hero) });
}

function technoparkStrength() {
  const { hero, stationLife } = profile.campaign;
  return Math.max(0, (hero.attributes?.strength ?? 0) - (hero.spentAttributes?.strength ?? 0) +
    Number(stationLife?.missionEffects.restAttribute === "strength") + (profile.campaign.technopark?.intoxication ?? 0));
}

function technoparkMeleeOption(weapons) {
  return weapons.find(item => item.slot !== "unarmed" && !item.loading) ??
    profile.campaign.hero.quickEquipment?.slots?.map(stationItem).find(item => ["knife", "kaBar"].includes(item?.baseId));
}

function technoparkBurstRules(item) {
  return { shots: item.hex.fullBurst ? item.hex.shots : 0,
    burstStandardAction: heroPerks(profile.campaign.hero).includes("assault-40") &&
      [...shopCatalog.pistols, ...shopCatalog.light].some(weapon => weapon.id === (item.baseId ?? item.id)) };
}

function technoparkHexAction(q, r) {
  if (profile.campaign.technopark?.units?.[0]?.hp === 0) return;
  if (technoparkAnimating) return;
  const original = profile.campaign.technopark;
  if (original.stage !== "battle" || original.painPending) return;
  const mission = structuredClone(original);
  const { units } = mission;
  const hero = units[0];
  const enemies = units.filter(unit => !unit.hero && !unit.ally);
  const target = enemies.find(unit => unit.hp > 0 && unit.q === q && unit.r === r);
  if (mission.attack === "feint") {
    if (!target || mission.steps < (mission.moveBudget ?? heroHexMovement(profile.campaign.hero)) || mission.movementChoice) return;
    const dc = rollBetween(1, 20) + (target.stealth ?? target.agility ?? 0);
    const check = technoparkSkillCheck("thievery", dc);
    saveTechnopark({ ...mission, steps: 0, movementChoice: "feint", attack: null,
      feintTarget: check.success ? units.indexOf(target) : mission.feintTarget, combatNote: check.text },
    technoparkCheckExperience(check.success));
    return;
  }
  let changes;
  const grenade = mission.attack?.startsWith("grenade:") &&
    shopCatalog.grenades.find(item => item.id === mission.attack.slice(8));
  if (grenade) {
    if (mission.acted || distance(hero, {q,r}) > grenadeRange({strength: technoparkStrength()})) return;
    changes = consumeTechnoparkSupply(grenade.id, true);
    if (!changes) return;
    let selfPain;
    for (const unit of units.filter(unit => unit.hp > 0 && distance(unit, {q,r}) <= 1)) {
      const damage = rollBetween(grenade.hex.min, grenade.hex.max);
      unit.hp = Math.max(0, unit.hp - damage);
      if (unit.hero) selfPain = technoparkPainCheck(damage, unit.hp, technoparkMaxHealth(), profile.campaign.hero);
    }
    if (selfPain && !selfPain.passed) mission.painNextTurn = selfPain.note;
    mission.acted = true;
    mission.combatNote = grenade.title + " · взрыв.";
    mission.enemyFrames = [{ actor: 0, units: original.units, blast: { q, r }, note: mission.combatNote }];
    if (selfPain) mission.enemyFrames.push({ actor: 0, units: structuredClone(units),
      pain: { target: 0, title: selfPain.title }, note: selfPain.note });
  } else if (target) {
    const weapons = technoparkWeapons();
    const extraMelee = mission.attack === "melee-move";
    if (mission.acted && !extraMelee) return;
    const item = extraMelee ? technoparkMeleeOption(weapons) :
      weapons.find(option => option.slot === mission.attack || option.id === mission.attack) ?? weapons[0];
    if (!item) return;
    const cells = distance(hero, target);
    if (!item.loading && cells !== 1) return;
    const turn = { steps: mission.steps, moveBudget: mission.moveBudget, movementChoice: mission.movementChoice, aimBonus: mission.aimBonus };
    if (extraMelee && !reserveMovement(turn, "melee")) return;
    let shots = 1;
    const current = profile.campaign.hero;
    const burst = item.loading && mission.fireMode === "burst" && item.hex.shots > 1;
    const rules = technoparkBurstRules(item);
    if (burst && !canFireBurst(turn, rules)) {
      saveTechnopark({ ...mission, combatNote: "Очередь требует полного хода." });
      return;
    }
    if (item.loading) {
      const load = current.loadedWeapons?.[item.slot];
      if (!load?.rounds) return;
      shots = Math.min(load.rounds, burst ? item.hex.shots : 1);
      const loadedWeapons = { ...current.loadedWeapons, [item.slot]: { ...load, rounds: load.rounds - shots } };
      changes = { inventory: { ...sharedCampaignInventory() }, hero: { ...current, loadedWeapons } };
    }
    if (burst && burstUsesFullTurn(turn, rules)) reserveMovement(turn, "burst");
    Object.assign(mission, turn);
    if (!extraMelee) mission.acted = true;
    else mission.attack = null;
    hero.facing = target.q + target.r / 2 < hero.q + hero.r / 2 ? -1 : 1;
    const loadedAmmo = shopCatalog.ammo.find(entry => entry.id === current.loadedWeapons?.[item.slot]?.ammo);
    const aimPart = item.loading && !item.hex.flame && !loadedAmmo?.bodyOnly ? (mission.aimTarget ?? "body") : "body";
    const penalty = item.loading ? rangePenalty(cells, item.hex.range, mission.lighting ?? "lamps").penalty : 0;
    const energy = Boolean(item.hex.flame || item.hex.energy || item.combatStats?.damageType === "thermal");
    const ufo = current.rpgOrigin && current.nationality === "ufa_researcher";
    const skillId = ufo && energy ? "energyWeapons" : !item.loading ? "melee" :
      shopCatalog.heavy.some(w => w.id === (item.baseId ?? item.id)) ? "heavyWeapons" : "lightWeapons";
    const skill = current.skills?.find(entry => entry.id === skillId);
    const rating = skill ? campaignSkillValue(current, null, skill) : 0;
    const ambush = mission.feintTarget === units.indexOf(target);
    if (ambush) mission.feintTarget = null;
    const intoxication = mission.intoxication ?? 0;
    const chance = Math.max(0, Math.min(100, 75 + 5 * rating + (item.hex.accuracy ?? 0) + (loadedAmmo?.accuracyBonus ?? 0) +
      (mission.aimBonus ?? 0) - penalty - AIM_PENALTIES[aimPart] - (burst ? item.hex.shotPenalty : 0) -
      (hero.armInjury ? 10 : 0) - 5 * (profile.campaign.stationLife?.missionEffects?.illness ?? 0) -
      10 * intoxication + (ambush ? 7.5 * (target.agility ?? 0) : 0) + (ufo ? energy ? 5 : item.loading ? -10 : 0 : 0)));
    const texts = [];
    for (let shot = 0; shot < shots && target.hp > 0; shot++) {
      if (rollBetween(1,100) > chance) { texts.push("промах"); continue; }
      const raw = rollBetween(item.hex.min, item.hex.max) + ((current.attributes?.strength ?? 0) + intoxication) *
        item.hex.strengthMultiplier + (ufo && energy ? 20 : 0) + (ambush ? current.surpriseDamageBonus ?? 0 : 0);
      const absorbed = item.hex.piercing ? raw : raw - (target.armor ?? 0);
      const damage = Math.max(1, absorbed) * (aimPart === "head" ? 2 : 1);
      target.hp = Math.max(0, target.hp - damage);
      if (aimPart === "arm" && rollBetween(1,2) === 1) target.armInjury = true;
      if (aimPart === "leg" && rollBetween(1,2) === 1) target.knockedDown = true;
      texts.push(String(damage));
    }
    mission.combatNote = target.name + (ambush ? " · внезапная атака" : "") + " · " + chance + "% · " + texts.join(" / ");
    const targetIndex = units.indexOf(target);
    if (item.loading) {
      mission.shotFx = { from: {q:hero.q,r:hero.r}, to:{q:target.q,r:target.r}, targetIndex, outcomes:texts };
    } else {
      const visibleUnits = structuredClone(original.units);
      visibleUnits[0].facing = hero.facing;
      mission.enemyFrames = [{ actor: 0, units: visibleUnits, note: mission.combatNote,
        attack: { target: targetIndex, hit: texts.some(text => text !== "промах") } }];
    }
  } else {
    if (mission.attack) return;
    const route = paths(hero, units).get(key(q, r));
    if (!route?.length || route.length > mission.steps) return;
    if (q+r/2 !== hero.q+hero.r/2) hero.facing = q+r/2 > hero.q+hero.r/2 ? 1 : -1;
    hero.q = q;
    hero.r = r;
    mission.steps -= route.length;
  }
  if (!hero.hp) rescueTechnoparkHeroForCat(mission);
  if (!units.some(unit => (unit.hero || unit.ally) && unit.hp > 0)) {
    mission.stage = "defeat";
    changes = { ...changes, hero: { ...(changes?.hero ?? profile.campaign.hero), dead: true } };
  } else if (enemies.every(enemy => enemy.hp === 0)) {
    saveTechnopark(finishTechnoparkFight(mission), changes);
    return;
  }
  saveTechnopark(mission, changes);
}

function advanceTechnoparkUnit(unit, target, units, maxSteps = 4, onStep) {
  const routes = paths(unit, units);
  const route = neighbors(target.q, target.r).map(([q, r]) => routes.get(key(q, r)))
    .filter(Boolean).sort((a, b) => a.length - b.length)[0];
  const steps = route?.slice(0, maxSteps) ?? [];
  for (const step of steps) {
    const shift = step[0] + step[1] / 2 - unit.q - unit.r / 2;
    if (shift) unit.facing = Math.sign(shift);
    [unit.q, unit.r] = step;
    onStep?.();
  }
  return steps.length > 0;
}

function technoparkEnemyStrike({ damage, accuracy, armor, headArmor, headAimChance, criticalChance = 5 }, roll = rollBetween) {
  const head = accuracy >= 85 && headAimChance > 0 && roll(1, 100) <= headAimChance;
  const chance = accuracy - (head ? AIM_PENALTIES.head : 0);
  const hit = chance >= 100 || (chance > 0 && roll(1, 100) <= chance);
  const critical = hit && head && roll(1, 100) <= criticalChance;
  const absorbed = Math.max(0, damage - (head ? headArmor : armor));
  return { head, hit, critical, damage: hit ? Math.round(absorbed * (head ? 2 : 1) * (critical ? 1.5 : 1)) : 0 };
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
    if ((unit.hero || unit.ally) && unit.hp === 0) {
      unit.hp = 1;
      recovered.push(unit.name);
    }
  }
  return { ...mission, hp: mission.units[0].hp,
    stage: mission.kind === "rats" ? "rat-aftermath" : "guard-aftermath",
    ratsCleared: mission.ratsCleared || mission.kind === "rats",
    medicalNote: recovered.length ? "Восстановлены до 1 НР: " + recovered.join(", ") + "." : "" };
}

function runTechnoparkEnemyTurns(mission, indices) {
  const hero = mission.units[0];
  const frames = [];
  mission.enemyFrames = frames;
  const frame = (actor, delay, note, attack) =>
    frames.push({ actor, delay, note, attack, units: structuredClone(mission.units) });
  for (const index of indices) {
    const unit = mission.units[index];
    if (!unit?.hp) continue;
    frame(index, 500, unit.name + " · ход");
    if (unit.knockedDown) { unit.knockedDown = false; frame(index, 260, unit.name + " встаёт."); continue; }
    if (unit.ally) {
      const enemy = mission.units.find(target => !target.hero && !target.ally && target.hp > 0);
      if (!enemy) return finishTechnoparkFight(mission);
      if (distance(unit, enemy) > 4) advanceTechnoparkUnit(unit, enemy, mission.units, 4, () => frame(index, 170));
      if (distance(unit, enemy) <= 4 && unit.ammo > 0) {
        const shots = Math.min(3, unit.ammo);
        const damage = Array.from({ length: shots }, () => Math.random() < .6 ? rollBetween(30, 80) : 0)
          .reduce((sum, value) => sum + value, 0);
        unit.ammo -= shots;
        enemy.hp = Math.max(0, enemy.hp - damage);
        mission.combatNote = unit.name + ": " + damage + " урона · осталось " + unit.ammo + " патронов.";
        frame(index, 350, mission.combatNote);
        if (!mission.units.some(target => !target.hero && !target.ally && target.hp > 0))
          return finishTechnoparkFight(mission);
      }
      continue;
    }
    const target = mission.units.filter(candidate => (candidate.hero || candidate.ally) && candidate.hp > 0)
      .sort((a, b) => distance(unit, a) - distance(unit, b))[0];
    if (!target) return { ...mission, stage: "defeat" };
    advanceTechnoparkUnit(unit, target, mission.units, 4, () => frame(index, 170));
    if (distance(unit, target) > 1) {
      unit.ran = advanceTechnoparkUnit(unit, target, mission.units, technoparkRunSteps, () => frame(index, 140));
      if (unit.ran) frame(index, 240, unit.name + " · бег");
      unit.armInjury = false;
      continue;
    }
    if (distance(unit, target) === 1) {
      const restEvasion = target.hero ? profile.campaign.stationLife?.missionEffects?.evasionPoints ?? 0 : 0;
      const helmet = target.hero ? stationItem(profile.campaign.hero.equipment?.helmet) : null;
      const strike = technoparkEnemyStrike({
        damage: mission.kind === "rats" ? 12 : 24,
        accuracy: (unit.accuracy ?? 100) - (unit.armInjury ? 10 : 0) - restEvasion,
        armor: (target.armor ?? 0) + (target.hero ? 10 * (mission.intoxication ?? 0) +
          (profile.campaign.hero.legend === "ussr" ? 10 : 0) : 0),
        headArmor: helmet?.combatStats?.headArmor ?? 0,
        headAimChance: target.hero ? unit.headAimChance ?? (mission.kind === "guard" ? 30 : 0) : 0
      });
      frame(index, 0, unit.name + " → " + target.name + (strike.head ? " · в голову" : "") +
        (strike.hit ? (strike.critical ? " · крит" : "") + " · " + strike.damage + " НР" : " · промах"),
        { target: mission.units.indexOf(target), hit: strike.hit });
      target.hp = Math.max(0, target.hp - strike.damage);
      frame(index, 110);
      if (target.hero) {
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
    unit.armInjury = false;
    if (!hero.hp && rescueTechnoparkHeroForCat(mission)) {
      frame(0, 0, mission.combatNote);
      return mission;
    }
    if (!mission.units.some(candidate => (candidate.hero || candidate.ally) && candidate.hp > 0)) {
      return { ...mission, stage: "defeat" };
    }
  }
  return mission;
}

get("technopark-end-turn").onclick = () => endTechnoparkTurn();

function endTechnoparkTurn(skipPain = false) {
  if (technoparkAnimating) return;
  const { campaign } = profile;
  const current = campaign?.technopark;
  if (current?.stage !== "battle" || Boolean(current.painPending) !== skipPain) return;
  const mission = structuredClone(current);
  mission.painPending = Boolean(mission.painNextTurn);
  mission.painNote = mission.painNextTurn;
  mission.painNextTurn = undefined;
  const order = mission.order ?? mission.units.map((_, index) => index);
  const heroIndex = order.indexOf(0);
  for (const unit of mission.units) unit.ran = false;
  const updated = runTechnoparkEnemyTurns(mission, [...order.slice(heroIndex + 1), ...order.slice(0, heroIndex)]);
  if (updated.stage === "defeat") {
    saveTechnopark(updated, { hero: { ...campaign.hero, dead: true } });
    return;
  }
  saveTechnopark({ ...updated, acted: false, steps: mission.moveBudget ?? heroHexMovement(campaign.hero), movementChoice: null, aimBonus: 0, aimTarget: "body", fireMode: "single", round: (mission.round ?? 1) + 1, attack: null });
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
  const earned = campaignSpiritPoints(campaign);
  if (!window.confirm("Завершить текущую кампанию и начать сначала? Опыт духа за достижения: +" + earned + ".")) return;
  closeCampaignToSpirit();
};

function campaignSpiritPoints(campaign) {
  return (campaign.spiritEarned ?? 0) + (campaign.completedMainMissionCount ?? 0);
}

function openCampaignDefeat(reason) {
  get("campaign-defeat-reason").textContent = reason;
  get("collect-spirit").onclick = () => closeCampaignToSpirit(reason);
  show("campaign-defeat", "campaign-defeat-title");
}

function closeCampaignToSpirit(loss = "") {
  const { campaign, spirit } = profile;
  if (!campaign) return false;
  const earned = campaignSpiritPoints(campaign);
  const nextSpirit = {
    ...spirit, lastLoss: loss, lastEarned: earned, revealed: true, experience: spirit.experience + earned,
    level: spirit.level + earned, points: spirit.points + earned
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
  get("spirit-last-earned").textContent = spirit.lastEarned == null ? "" :
    "За завершённую кампанию получено очков Духа: " + spirit.lastEarned + ".";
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
  if (save({ ...profile, spirit: { ...spirit, points: spirit.points - cost,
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
    const hero = profile.templates[index];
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
    return label;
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
  offerLegends();
  show("legend", "legend-title");
};

get("back-to-identity").onclick = () => show("identity", "identity-title");
function offerLegends() {
  const options = get("legend-options");
  if (options.childElementCount) return;

  const pool = [...heroLegends];
  const offers = Array.from({ length: 4 }, () =>
    pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
  );
  for (const legend of offers) {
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
}

get("legend-form").onchange = ({ target }) => {
  draft.legend = target.value;
  get("confirm-legend").disabled = false;

};
get("legend-form").onsubmit = event => {
  event.preventDefault();
  if (draft.legend) show("profession", "profession-title");
};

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
get("back-to-legend").onclick = () => show("legend", "legend-title");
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
    description.textContent = option.description;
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
  const legend = get("legend-form").querySelector("input:checked").closest("label").querySelector("strong").textContent;
  const perk = startingPerks[draft.profession].find(option => option.id === draft.perk);
  const [atlas, cell] = draft.portrait.split("-").map(Number);
  paintPortrait(get("review-portrait"), atlas, cell);
  get("review-identity").textContent = [profession, "уровень " + startingLevel, nationality.label, legend].join(" · ");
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
  get("review-perk").textContent = "Перк — " + perk.title;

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
  ["Тяжёлое и гранаты", [...shopCatalog.heavy, ...shopCatalog.grenades]],
  ["Броня и шлемы", [...shopCatalog.armor, ...shopCatalog.helmets.filter(item => !item.craftOnly)]],
  ["Предметы", shopCatalog.gear.filter(item => !item.craftOnly)],
  ["Медицина", [...shopCatalog.medicine, ...(shopCatalog.stimulants ?? []), ...(shopCatalog.food ?? [])]
    .filter(item => !item.craftOnly)],
  ["Патроны и заряды", shopCatalog.ammo]
];
const stationGoods = shopSections.flatMap(([, items]) => items);
const permanentStationGoods = new Set([
  ...shopCatalog.ammo.map(item => item.id),
  ...Object.values(craftingSupplies).map(item => item.id),
  "gasMaskFilter"
]);

function rollStationGoods(period, random = Math.random) {
  const maxPrice = weaponPriceLimit + 250 * period * (period + 1) / 2;
  return { period, ids: stationGoods.filter(item =>
    !permanentStationGoods.has(item.id) && item.price <= maxPrice && random() < (item.shopChance ?? 0.5)).map(item => item.id) };
}

function stationGoodsAvailable(item) {
  return permanentStationGoods.has(item.id) || Boolean(profile.campaign.goodsStock?.ids.includes(item.id));
}
const stationMarketProductGroups = new Map([
  ...[shopCatalog.medicine, shopCatalog.stimulants ?? [], shopCatalog.food ?? []].flat()
    .map(item => [item.id, "foodMedicine"]),
  ...[shopCatalog.melee, shopCatalog.pistols, shopCatalog.light, shopCatalog.heavy, shopCatalog.ammo, shopCatalog.grenades]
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
  ...shopCatalog.armor.map(item => craftedEquipmentVariant(item, ["motionSensor"], item.title + " с сигнализатором",
    "+2 к обнаружению движущихся угроз.", {movingThreatDetection: 2}))
];
const shopItems = [...Object.values(shopCatalog).flat(), loanedWorkshopArmor, ...craftedEquipment];
const stationRarities = ["", "rare", "unique", "epic"];
const stationQualityMultipliers = [1, 2, 3.5, 6, 8, 11];

function stationItemId(id, quality = 0, rarity = "") {
  return quality || rarity ? [id, quality, rarity].join("@") : id;
}

function stationItem(id) {
  if (!id) return null;
  const [variantId, grade, lootRarity = ""] = id.split("@");
  const catalogItem = shopItems.find(item => item.id === variantId);
  const baseId = catalogItem?.baseId ?? variantId;
  const trophy = drawTechnoparkReward.item(baseId);
  if (!catalogItem && !trophy) return null;
  const item = catalogItem ?? { title: trophy.name, price: trophy.value, description: "Трофей из вылазки.",
    icon: "M5 8h14v12H5zM8 8V5h8v3" };
  const quality = Math.max(0, Math.min(5, Number.parseInt(grade, 10) || 0));
  const originalValue = item.baseValue ?? item.price;
  const markup = item.craftEffects?.includes("sharpened") ? 1.05 : 1;
  const baseValue = originalValue == null ? undefined : Math.round(originalValue * stationQualityMultipliers[quality] * markup);
  const armor = quality && shopCatalog.armor.some(entry => entry.id === baseId)
    ? { armor: (item.combatStats?.armor ?? 0) + 7 * quality, thermalArmor: (item.combatStats?.thermalArmor ?? 0) + 5 * quality }
    : {};
  return { ...item, id, variantId, baseId, quality, lootRarity, originalValue, baseValue,
    title: item.title + (quality ? " +" + quality : ""),
    rarity: item.rarity ?? trophy?.rarity,
    upgradeLimit: item.upgradeLimit ?? trophy?.upgradeLimit,
    special: item.rainbowBorder || trophy?.rainbowBorder || ["special", "pet"].includes(trophy?.type),
    combatStats: { ...item.combatStats, ...armor },
    hex: item.hex && quality ? { ...item.hex, min: item.hex.min + 10 * quality, max: item.hex.max + 10 * quality } : item.hex };
}

function stationItemUpgradeLimit(item) {
  return Math.min(item.upgradeLimit ?? 3, item.quality >= 1 ? 3 : 2);
}

function applyStationItemColor(element, item) {
  if (!item) return;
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
  return 120 + 30 * improvedAttribute("strength") + purchases.health + (draftOrigin()?.hp ?? 0) + 20 * spiritRank("health");
}

// Store money in tenths of A, as in the catalog.
function availableResources() {
  const nationality = draftOrigin();
  return {
    money: 2000 + 200 * startingAttribute("perception") + 10 * (nationality?.money ?? 0) + 200 * spiritRank("money") - purchases.money,
    treats: 3 + improvedAttribute("perception") + (nationality?.treats ?? 0) + spiritRank("treats") - purchases.treats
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
    return makePurchase(title + " +1 (" + value + ")", "6 пл.", value >= attributeMaximum || treats < 6, () => {
      if (improvedAttribute(key) >= attributeMaximum) return;
      buyUpgrade(6, () => {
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
  path.setAttribute("d", item.icon);
  icon.append(path);
  return icon;
}

function renderShopSelection() {
  const item = selectedShopItem;
  get("shop-detail").hidden = !item;
  for (const cell of get("shop-goods").querySelectorAll("button")) {
    cell.setAttribute("aria-pressed", String(cell.dataset.item === item?.id));
    cell.classList.toggle("trade-marked", tradeBuy.has(cell.dataset.item));
  }
  if (!item) return;
  const { money } = shopWallet();
  const owned = shopWallet().items[item.id] ?? 0;
  get("shop-item-title").textContent = item.title;
  get("shop-item-details").textContent = item.description;
  get("shop-item-ammo").hidden = !item.ammo;
  get("shop-item-ammo").textContent = item.ammo ? "Боеприпасы — " +
    (item.loading?.types.map(id => shopCatalog.ammo.find(entry => entry.id === id).title).join(", ") ?? item.ammo) : "";
  const isAmmo = item.bulk || shopCatalog.ammo.includes(item);
  get("shop-ammo-quantity").hidden = !isAmmo;
  const quantity = get("shop-quantity").valueAsNumber;
  const eligible = money >= 0 && (!owned || item.stack);
  const chosen = tradeBuy.get(item.id);
  for (const button of document.querySelectorAll("[data-buy-quantity]")) {
    const amount = Number(button.dataset.buyQuantity);
    button.hidden = !isAmmo && amount !== 1;
    button.disabled = !eligible || chosen === amount;
  }
  get("mark-shop-buy-custom").disabled = !eligible || !Number.isSafeInteger(quantity) || quantity <= 0 || chosen === quantity;
  const remove = get("unmark-shop-buy");
  remove.hidden = !chosen;
  remove.textContent = "Снять выбор · ×" + (chosen ?? 0);
}

function renderShopGoods() {
  const [section, stock] = shopSections[shopCategory];
  const throwing = get("shop-throwing-drafts");
  throwing.hidden = !campaignShop || section !== "Оружие";
  if (!throwing.hidden && !get("shop-throwing-draft-list").children.length) {
    get("shop-throwing-draft-list").replaceChildren(...throwingWeaponDrafts.map(item => {
      const row = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = item.title;
      const stats = document.createElement("p");
      stats.textContent = "Настольные параметры · урон " + item.damage + " · пробитие " + item.piercing +
        " · дистанция " + item.range + " · вес " + item.weight + " кг";
      row.append(title, stats);
      return row;
    }));
  }
  const recipes = campaignShop ? recipeShopItems(profile.campaign) : [];
  const available = campaignShop ? stock.filter(stationGoodsAvailable) :
    (shopCategory <= 1 ? affordableWeapons(stock) : stock.filter(item => !item.stationOnly));
  const items = section === "Предметы" ? [...recipes, ...available] : available;
  for (const id of tradeBuy.keys()) {
    if (campaignShop && !tradePurchaseItem(id)) tradeBuy.delete(id);
  }
  if (selectedShopItem && campaignShop && !tradePurchaseItem(selectedShopItem.id)) selectedShopItem = null;
  Array.from(get("shop-categories").children).forEach((button, index) => {
    button.setAttribute("aria-pressed", String(index === shopCategory));
  });
  const grid = get("shop-goods");
  grid.hidden = !items.length;
  get("shop-empty").hidden = Boolean(items.length);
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
    price.textContent = formatMoney(campaignShop && !item.recipe ? stationMarketPrice(item) : item.price);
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
    const nextHero = {
      ...hero,
      skills: [...hero.skills, { id, bonus: 0 }],
      pendingBonusSkills: hero.pendingBonusSkills - 1
    };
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
    ageGroup: null, nationality: null, gender: null, portrait: null, legend: null,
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
    legend: draft.legend,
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

function addTemplate(hero, useReservedSlot) {
  const templates = Array.from({ length: Math.max(reservedTemplateSlots, profile.templates.length) },
    (_, index) => profile.templates[index] ?? null);
  const signature = JSON.stringify(hero);
  const existing = templates.findIndex(template => template && JSON.stringify(template) === signature);
  if (existing >= 0) return { templates, index: existing };

  const vacant = useReservedSlot ? templates.findIndex(template => !template) : -1;
  const index = vacant >= 0 ? vacant : templates.length;
  templates[index] = hero;
  return { templates, index };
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

function startCampaign(hero, templates) {
  if (!rpgNationalityChoices.some(option => option.id === hero.nationality)) return;
  if (profile.campaign) {
    get("restart-campaign").click();
    return;
  }
  hero = applySpiritToTemplate(hero);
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
  if (save({ ...profile, templates, campaign: { hero, chapter: 1, spiritEarned: 0, stationLifeIntroPending: true,
    ...(hero.legend === "last-caravan" ? { caravanDebt: 10000 } : {}),
    stationStatus: { population: 258, hope: 50, threat: 20, market: {} },
    calendar: { elapsedDays: 0, freeDays: 0 }, knownRecipes: startingRecipeIds(hero), recipeStock: { cycle: 0, ids: [] } } })) {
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
  const { templates, index } = addTemplate(hero, true);
  if (save({ ...profile, templates })) showNotice("Шаблон сохранён в слот " + (index + 1) + ".");
};

get("start-campaign").onclick = () => {
  const hero = snapshotHero();
  if (hero) startCampaign(hero, addTemplate(hero, false).templates);
};

function renderShop() {
  const { money, items } = shopWallet();
  get("shop-balance").hidden = campaignShop;
  get("shop-balance").textContent = "Деньги — " + formatMoney(money);
  renderShopSelection();

  const bought = Object.entries(items).filter(([id, quantity]) => quantity > 0 &&
    (campaignShop || shopItems.some(item => item.id === id)));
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

function tradeBase(direction) {
  const selection = direction === "buy" ? tradeBuy : tradeSell;
  const price = [...selection].reduce((sum, [id, quantity]) => {
    const item = direction === "buy" ? tradePurchaseItem(id) : tradeInventoryItem(id);
    const unitPrice = direction === "buy" ? item?.price : item?.baseValue ?? item?.price;
    return sum + (unitPrice ?? 0) * quantity;
  }, 0);
  return direction === "sell" ? price / 4 : price;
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
      return item && (item.stack || (!items[id] && quantity === 1));
    });
}

function renderTrade() {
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
    get("trade-sale-title").textContent = saleItem.title;
    get("trade-sale-description").textContent = saleItem.description + " Базовая цена: " + formatMoney(saleItem.baseValue ?? saleItem.price) + ".";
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

function resolveTrade(direction, haggle) {
  if ((!campaignShop && (haggle || direction !== "buy")) || !tradeDealAvailable(direction)) return;
  if (!campaignShop) {
    const total = tradeBase("buy");
    for (const [id, quantity] of tradeBuy) purchases.items[id] = (purchases.items[id] ?? 0) + quantity;
    purchases.money += total;
    tradeBuy.clear();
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
  let xp = 0;
  if (haggle) {
    const trade = hero.skills?.find(skill => skill.id === "trade");
    const bonus = trade ? campaignSkillValue(hero, "perception", trade) : (hero.attributes?.perception ?? 0);
    const die = rollBetween(1, 20);
    const total = die + bonus;
    adjustment = tradePercent(total);
    const modifier = (sale ? 1 : -1) * adjustment;
    outcome = "Торговля: " + die + " + " + bonus + " = " + total +
      " · изменение цены " + (modifier > 0 ? "+" : "") + modifier + "%.";
    if (adjustment > 0) xp = technoparkExperienceAmount(hero, 5);
  }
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
  if (!save({ ...profile, campaign: { ...campaign, hero: nextHero, inventory, knownRecipes: [...knownRecipes] } })) return;
  selection.clear();
  if (sale) selectedReturnItem = null;
  if (acquiredRecipes.length && selectedShopItem?.recipe) selectedShopItem = null;
  if (acquiredRecipes.length) renderShopGoods();
  get(sale ? "trade-sale-outcome" : "trade-outcome").textContent = [outcome, (sale ? "Выручка: " : "Покупка: ") + formatMoney(value) + ".",
    xp ? "+" + xp + " опыта." : "", acquiredRecipes.length ? "Изучено: " + acquiredRecipes.join(", ") + "." : "", balance < 0 ? "Долг: " + formatMoney(-balance) + "." : ""].filter(Boolean).join(" ");
  renderShop();
  refreshGameToolbar();
}

function selectShopQuantity(quantity) {
  const item = selectedShopItem;
  const { money, items } = shopWallet();
  if (!item || money < 0 || !Number.isSafeInteger(quantity) || quantity <= 0) return;
  if (!item.stack && (quantity !== 1 || items[item.id])) return;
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
illustration.decode().catch(() => {}).then(() => requestAnimationFrame(() => show("menu")));
