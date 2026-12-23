/* Test scenario 01-1. Unapproved encounters and resource amounts remain placeholders. */
const resourcePlaces = [
  ["Заброшенный склад", "Смешанные технические запасы"],
  ["Металлообрабатывающий завод", "Алюминий, олово и заготовки"],
  ["Автомобильное производство", "Детали машин и механизмов"],
  ["Цех электроники", "Компоненты для ремонта электроприборов"],
  ["Склад электротоваров", "Аккумуляторы и электротехнические детали"],
  ["Мастерская электровелосипедов", "Аккумуляторы и зарядное оборудование"],
  ["Сервис генераторов", "Запасные узлы генераторов"]
];
const resourceRoads = ["Группа Стражей: укрыться или сражаться", "Разрушенный мост: переход с Атлетикой",
  "Закрытые ворота: вскрытие, взрывчатка или Сила 18", "Торговец с охраной: разговор и торговля",
  "Магнитная ловушка: Выживание, уступка предмета или Сила 18",
  "Радиоактивный участок: осмотреть тело или пройти мимо", "ГМП-аномалия: отказ электроники"];
const resourceEncounters = ["Трое мародёров: переговоры; на одиночку нападают всегда",
  "Несколько Стражей, возможно матёрый Страж", "Мутанты-пауки",
  "Ловушки и схрон сталкера", "Заражённые собаки: укрыться, отвлечь или сражаться"];

const resourcePlaceArt = [
  ["warehouse.webp", "Заброшенный склад"],
  ["workshop.webp", "Заброшенный промышленный цех"],
  ["arena.png", "Промышленный цех · временно, без автомобильной линии"],
  ["parts.webp", "Технические запасы · временно, без электронного верстака"],
  ["warehouse.webp", "Складские помещения · аккумуляторы отдельно не показаны"],
  ["workshop.webp", "Цех · временно, без электровелосипедов"],
  ["parts.webp", "Запчасти · временно, без разобранного генератора"]
];
const resourceRoadArt = [
  ["resource-art/guard-road.webp", "Стражи на поверхности"],
  ["resource-art/pit.webp", "Разрушенный путь · временно вместо моста"],
  ["resource-art/warehouse.webp", "Закрытые двери склада · временно вместо ворот"],
  ["resource-art/trader.png", "Торговец · временно, интерьер станции, охрана не показана"],
  ["technopark-anomaly.jpg", "Аномалия · временно, магнитный эффект не изображён"],
  ["resource-art/remains.webp", "Останки на поверхности · временно, человеческое тело и фон радиации не показаны"],
  ["technopark-anomaly.jpg", "Аномалия · временно, отказ электроники не изображён"]
];
const resourceEncounterArt = [
  ["resource-art/bandits.jpg", "Вооружённая встреча · временно, число людей и форма отличаются"],
  ["resource-art/guards.webp", "Стражи в промышленном помещении"],
  ["resource-art/spiders.jpg", "Пауки · временно, тоннельное окружение"],
  ["resource-art/parts.webp", "Запасы для схрона · ловушки не показаны"],
  ["resource-art/surface.webp", "Промзона · временно, собак в кадре нет"]
];

function renderResourceArt(quest) {
  let scene = ["expedition-prep.jpg", "Подготовка снаряжения"];
  let encounter = null;
  if (quest.stage === "keeper" || quest.stage === "final") {
    scene = ["station-keeper-v2.png", "Разговор со смотрителем"];
  } else if (quest.stage === "molchun") {
    scene = ["resource-art/molchun.jpg", "Разговор с Молчуном в кафе"];
  } else if (quest.stage === "route") {
    scene = ["resource-art/exit.webp", "Выход в промзону"];
  } else if (quest.stage === "road") {
    const index = quest.places.indexOf(quest.current);
    scene = resourceRoadArt[quest.roads[index]] ?? scene;
  } else if (quest.stage === "site") {
    const index = quest.places.indexOf(quest.current);
    const place = resourcePlaceArt[quest.current];
    if (place) scene = ["resource-art/" + place[0], place[1]];
    encounter = resourceEncounterArt[quest.encounters[index]];
  }
  const art = get("resource-art");
  art.src = scene[0];
  art.alt = scene[1];
  get("resource-art-note").textContent = scene[1];
  const second = get("resource-encounter-art");
  const caption = get("resource-encounter-art-note");
  second.hidden = !encounter;
  caption.hidden = !encounter;
  if (encounter) {
    second.src = encounter[0];
    second.alt = encounter[1];
    caption.textContent = encounter[1];
  } else {
    second.removeAttribute("src");
  }
}

function resourceQuestUnlocked(campaign = profile.campaign) {
  return Boolean(campaign && campaignAchievements(campaign).has("technopark-tunnel") && !needsStationRoutine(campaign));
}
function resourceQuestActive(campaign = profile.campaign) {
  return Boolean(campaign?.resourceQuest && campaign.resourceQuest.stage !== "complete");
}
function saveResourceQuest(quest, changes = {}) {
  const campaign = profile.campaign;
  return save({ ...profile, campaign: { ...campaign, ...changes, resourceQuest: quest } });
}
function resourceAction(text, action, className = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.className = className;
  button.onclick = action;
  get("resource-actions").append(button);
}
function resourceUpdate(changes) {
  if (saveResourceQuest({ ...profile.campaign.resourceQuest, ...changes })) openResourceQuest();
}
function workshopFilterCost(participants) {
  return 2 * participants.length;
}
function workshopFilterHero(hero, change) {
  return { ...hero, resources: { ...hero.resources, filters: (hero.resources?.filters ?? 0) + change } };
}
function workshopParticipants() {
  return stationRoster().filter(hero => !hero.dead).map(hero => hero.id ?? "main");
}
function workshopFilterAllowance(quest, cost) {
  return quest.filtersIssued ? 0 : cost * Math.max(0, 3 - quest.visited.length);
}
function visitWorkshopResourceSite(id) {
  const { hero, resourceQuest: quest } = profile.campaign;
  if (quest?.stage !== "route" || quest.visited.length >= 4 ||
      !quest.places.includes(id) || quest.visited.includes(id)) return;
  const participants = quest.participants ?? workshopParticipants();
  const cost = workshopFilterCost(participants);
  const allowance = workshopFilterAllowance(quest, cost);
  if ((hero.resources?.filters ?? 0) + allowance < cost) return;
  if (saveResourceQuest({ ...quest, participants, filtersIssued: true, stage: "road", current: id },
    { hero: workshopFilterHero(hero, allowance - cost) })) openResourceQuest();
}
function renderResourceMissionCard() {
  const campaign = profile.campaign;
  const quest = campaign.resourceQuest;
  const pending = resourceQuestActive(campaign);
  get("resource-card").hidden = !resourceQuestUnlocked(campaign);
  get("inspect-technopark").hidden = pending;
  get("technopark-mission").hidden = pending || get("technopark-mission").hidden;
  const ready = pending && quest.stage === "ready";
  const select = get("resource-select");
  select.disabled = needsStationRoutine(campaign) || campaign.hero.dead ||
    campaign.stationDialogue?.armorLoan === "due" || Boolean(campaign.technopark && campaign.technopark.stage !== "complete");
  select.classList.toggle("mission-departure", ready);
  select.textContent = pending
    ? ready ? "Выдвинуться за ресурсами для цеха" : "Продолжить задание"
    : "Выбрать задание";
  get("resource-status").textContent = quest?.stage === "complete"
    ? "Тест завершён. Начался новый цикл жизни и отдыха." : pending
    ? ready
      ? "Смотритель выдаст " + 3 * workshopFilterCost(workshopParticipants()) + " фильтров на три места."
      : "Выбрано задание «Ресурсы для цеха»." : "";
}
function departForWorkshopResources() {
  const campaign = profile.campaign;
  if (!resourceQuestUnlocked(campaign) || campaign.resourceQuest?.stage !== "ready" ||
      campaign.hero.dead || campaign.stationDialogue?.armorLoan === "due" ||
      (campaign.technopark && campaign.technopark.stage !== "complete")) return;
  const participants = workshopParticipants();
  const filters = 3 * workshopFilterCost(participants);
  const aidHealth = expeditionAidHealth(stationRoster());
  if (saveResourceQuest({ ...campaign.resourceQuest, stage: "route", participants, filtersIssued: true, aidHealth },
    { hero: workshopFilterHero(addExpeditionHealth(campaign.hero, aidHealth), filters),
      companions: campaign.companions?.map(hero => addExpeditionHealth(hero, aidHealth)) })) openResourceQuest();
}
get("resource-select").onclick = () => {
  if (!resourceQuestUnlocked() || get("resource-select").disabled) return;
  if (profile.campaign.resourceQuest?.stage === "ready") {
    departForWorkshopResources();
    return;
  }
  if (!resourceQuestActive()) {
    if (!saveResourceQuest({ stage: "keeper", visited: [], records: [], hired: false })) return;
  }
  openResourceQuest();
};
function openResourceQuest() {
  const quest = profile.campaign.resourceQuest;
  if (!quest || quest.stage === "complete") return;
  show("resource-quest", "resource-title");
  const actions = get("resource-actions");
  actions.replaceChildren();
  renderResourceArt(quest);
  get("resource-title").textContent = "Ресурсы для цеха · тест";
  const text = get("resource-text");
  if (quest.stage === "keeper") {
    text.textContent = "Смотритель: «Молодец, теперь я могу доверить тебе задание. Жучиные батареи больше не производятся, остался только запас. Нужны аккумуляторы от самокатов и электровелосипедов: будем заряжать их от батарей и питать больше оборудования. Ещё нужны алюминий, олово и запчасти. С ними сможем выполнять больше заказов Ганзы и Красных. Молчун расскажет, где искать».";
    resourceAction("Поговорить с Молчуном", () => {
      const remaining = resourcePlaces.map((_, index) => index);
      const places = [];
      while (places.length < 5) places.push(remaining.splice(rollBetween(0, remaining.length - 1), 1)[0]);
      resourceUpdate({ stage: "molchun", places,
        roads: places.map(() => rollBetween(0, resourceRoads.length - 1)),
        encounters: places.map(() => rollBetween(0, resourceEncounters.length - 1)) });
    });
  } else if (quest.stage === "molchun") {
    text.textContent = "Молчун: «Зелёные вы ещё. Вот пять мест, отмечу на карте:\n" +
      quest.places.map(id => resourcePlaces[id].join(" — ")).join("\n") +
      "\nОбычно я хожу за 150 А. Смотритель попросил — в этот раз за сотку из награды. Фильтры даст на три места, за день успеем четыре. Хотите четвёртое — докупите. На поверхности не ночевать. Выходим в семь утра».\nМолчун: " +
      (quest.hired ? "пойдёт с группой за 100 А." : "пока не нанят.");
    resourceAction(quest.hired ? "Идти своей группой" : "Позвать Молчуна за 100 А", () => resourceUpdate({ hired: !quest.hired }));
    resourceAction("Всё понятно, идём собираться", () => {
      if (saveResourceQuest({ ...quest, stage: "ready" })) openStationScene("missions");
    });
  } else if (quest.stage === "ready") {
    text.textContent = "Выход в 07:00. Смотритель выдаст фильтры на три места: по два на каждого героя на одно место. Молчун берёт свои. Для четвёртого места пригодится собственный запас.";
    resourceAction("На станцию", () => openStationScene("home"));
    resourceAction("Выдвинуться за ресурсами для цеха", departForWorkshopResources, "mission-departure");
  } else if (quest.stage === "route") {
    const cost = workshopFilterCost(quest.participants ?? workshopParticipants());
    const filters = (profile.campaign.hero.resources?.filters ?? 0) + workshopFilterAllowance(quest, cost);
    text.textContent = "07:00 — выход на поверхность. Осмотрено " + quest.visited.length +
      " из 4 мест. Фильтры: " + filters + ". На одно место нужно " + cost + "." +
      (filters < cost ? " Фильтров на следующее место не хватает." : "");
    for (const id of quest.places.filter(id => !quest.visited.includes(id))) {
      resourceAction(resourcePlaces[id][0] + " · фильтры: " + cost, () => visitWorkshopResourceSite(id));
      actions.lastElementChild.disabled = filters < cost || quest.visited.length >= 4;
    }
    resourceAction("Вернуться на Автозаводскую", () => resourceUpdate({ stage: "final" }));
  } else if (quest.stage === "road") {
    const index = quest.places.indexOf(quest.current);
    text.textContent = "По дороге: " + resourceRoads[quest.roads[index]] +
      ".\nСкоро — проверки, бой, торговля и последствия этой сцены.";
    resourceAction("Продолжить тест: к объекту", () => resourceUpdate({ stage: "site" }));
    resourceAction("Вернуться на станцию", () => resourceUpdate({ stage: "final" }));
  } else if (quest.stage === "site") {
    const index = quest.places.indexOf(quest.current);
    text.textContent = resourcePlaces[quest.current].join(" — ") + ".\nВстреча: " +
      resourceEncounters[quest.encounters[index]] +
      ".\nСкоро — параметры встречи и находки. Тестовый осмотр отмечает место в отчёте.";
    resourceAction("Завершить тестовый осмотр", () => {
      const visited = [...quest.visited, quest.current];
      resourceUpdate({ visited, stage: visited.length >= 4 ? "final" : "route" });
    });
  } else if (quest.stage === "final") {
    text.textContent = "Группа вернулась на Автозаводскую. Осмотренные места:\n" +
      (quest.visited.map(id => resourcePlaces[id][0]).join("\n") || "Нет") +
      "\nСмотритель принимает доклад. Добыча и порог сдачи — Скоро. В тесте сдача после хотя бы одного осмотра выдаёт согласованную награду: 450 базового опыта и " +
      (quest.hired ? "200 А (100 А получает Молчун)" : "300 А") +
      ". Открывается помощь с постройками; сами работы — Скоро.";
    resourceAction(quest.visited.length ? "Сдать тестовое задание" : "Завершить без награды", collectResourceReward);
  }
}
function collectResourceReward() {
  const campaign = profile.campaign;
  const quest = campaign.resourceQuest;
  if (quest?.stage !== "final") return;
  const rewarded = quest.visited.length > 0;
  const participants = (quest.participants ?? workshopParticipants()).map(id =>
    id === (campaign.hero.id ?? "main") ? "main" : id);
  const awards = expeditionExperienceShares(campaign, participants, rewarded ? 450 : 0);
  const credited = applyExpeditionExperience(campaign, awards);
  const xp = awards.reduce((total, award) => total + award.xp, 0);
  const money = rewarded ? (quest.hired ? 2000 : 3000) : 0;
  const hero = { ...credited.hero,
    resources: { ...campaign.hero.resources, money: (campaign.hero.resources?.money ?? 0) + money } };
  const changes = { ...credited, hero: removeExpeditionHealth(hero), stationLife: null,
    companions: credited.companions.map(removeExpeditionHealth),
    stationLifePreferences: campaign.stationLifePreferences ?? stationLifePreferences(campaign.stationLife),
    constructionHelpUnlocked: campaign.constructionHelpUnlocked || rewarded,
    ...(rewarded ? recordMissionCompletion(campaign, "ssm-resources") : {}) };
  if (saveResourceQuest({ ...quest, stage: "complete", xp, awards, money }, changes)) {
    openCampaign();
    showNotice("Тест вылазки завершён. " + formatMoney(money) + "." +
      (awards.length ? " Опыт: " + awards.map(award => award.name + " +" + award.xp).join(", ") + "." : ""));
  }
}
