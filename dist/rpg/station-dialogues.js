const stationNpcs = {
  molchun: ["Молчун", "molchun.jpg", "«Вот смотрю на тебя зелёного и всё гадаю, как ты ещё не сдох-то тут от каких-нибудь случайных крыс или упырей. Может, у тебя действительно какой-то талант. Ладно, когда опыта наберёшься, приходи, поговорим, расскажу тебе, как по поверхности шариться»."],
  dima: ["Дима Лось", "technopark-dima.jpg", "«В охрану берём тех, кто умеет держать пост. Покажи, с чем пришёл, или расскажи, где уже доводилось стоять под огнём»."],
  oleg: ["Олег, начальник цеха", "station-oleg-v2.png", "«Руки нужны. Есть опыт работы с техникой или оружием? Покажи, что умеешь»."],
  keeper: ["Смотритель станции", "station-keeper-v2.png", "«Ты пока зелёный. Сначала помоги Диме Лосю, потом, может, найдётся дело и у меня»."],
  anya: ["Аня, помощница медика", "station-anya.png", "«Я хочу выбраться со станции и посмотреть, что там дальше. Но одной мне нельзя. Нужен кто-то, кто прикроет»."]
};
let stationNpc = null;

function stationJobs() {
  const { hero, stationDialogue } = profile.campaign;
  const jobs = [{ id: "basic", title: hero.gender === "female" ? "Посудомойка в кафе" : "Подсобный рабочий в цеху", dailyPay: 20 }];
  if (stationDialogue?.guardJob) jobs.push({ id: "guard", title: "Охранник на заставе", dailyPay: 20 });
  if (stationDialogue?.engineerJob) jobs.push({ id: "engineer", title: "Инженер в цеху", dailyPay: 20 });
  return jobs;
}

function dialogueState() {
  return profile.campaign.stationDialogue ?? {};
}

function saveStationDialogue(state, changes = {}) {
  const { campaign } = profile;
  if (save({ ...profile, campaign: { ...campaign, ...changes, stationDialogue: state } })) {
    renderStationDialogue();
    refreshGameToolbar();
  }
}

function stationDialogueCheck(key, id, dc, flag, passed, failed) {
  const state = dialogueState();
  if (state[key] != null) return;
  const { hero } = profile.campaign;
  const [, title, attribute] = skillGroups["civil-skills"].find(([skillId]) => skillId === id);
  const known = hero.skills?.find(skill => skill.id === id);
  const bonus = known ? campaignSkillValue(hero, attribute, known) : (hero.attributes?.[attribute] ?? 0);
  const check = technoparkCheckResult(title, bonus, dc);
  const xp = check.success ? technoparkExperienceAmount(hero, 5) : 0;
  let next = { ...state, [key]: check.success,
    [stationNpc + "Result"]: check.text + (xp ? " +" + xp + " опыта." : "") + " " + (check.success ? passed : failed) };
  if (flag && check.success) next = { ...next, [flag]: true };
  const earned = { ...hero, experience: (hero.experience ?? 0) + xp };
  if (key === "anyaTalk" && check.success) {
    recruitStationAnya(next, earned, 0);
    return;
  }
  saveStationDialogue(next, { hero: earned });
}

function qualifiesForGuardJob(hero) {
  const mediumArmor = ["metalMediumArmor", "shieldUni", "heavyStarterArmor", "plasticGuardArmor"];
  return mediumArmor.includes(hero.equipment?.armor) && ["weapon", "secondaryWeapon"].some(slot => {
    const item = shopItems.find(weapon => weapon.id === hero.equipment?.[slot]);
    if (!item?.loading || item.loading.types.every(id => ["nails", "crossbowBolts", "flamerFuel"].includes(id))) return false;
    return item.loading.types.some(id => sharedCampaignInventory()[id] > 0) ||
      (hero.loadedWeapons?.[slot]?.rounds ?? 0) > 0;
  });
}

function recruitStationAnya(state, hero, cost) {
  const { campaign } = profile;
  if (state.anyaJoined || (campaign.companions ?? []).some(member => member.id === "station-anya")) return;
  const money = hero.resources?.money ?? 0;
  if (cost && money < cost) return;
  const anya = {
    id: "station-anya", name: "Аня", age: 18, ageGroup: "young", gender: "female",
    portraitAsset: "station-anya.png", profession: "medic", level: 1, experience: 0,
    attributes: { strength: 1, agility: 2, intelligence: 3, perception: 3 },
    health: 150, currentHealth: 150, radiationProtection: 1, perk: "medic-2",
    resources: { treats: 0 }, equipment: { armor: "qualityJacket", weapon: "pistol" },
    personalSupplies: { bandage: 5 }, skills: []
  };
  const result = cost ? "Долг аптекарю погашен. Аня вступает в команду." :
    state.anyaResult + " Аня вступает в команду.";
  saveStationDialogue({ ...state, anyaJoined: true, anyaResult: result }, {
    inventory: sharedCampaignInventory(),
    hero: { ...hero, resources: { ...hero.resources, money: money - cost } },
    companions: [...(campaign.companions ?? []), anya]
  });
}

function helpStationKeeper() {
  const { campaign } = profile;
  const { hero } = campaign;
  const calendar = campaignCalendar(campaign);
  if (needsStationRoutine(campaign) || calendar.freeDays < 1) return;
  let xp = 0;
  let money = 0;
  const checks = attributes.map(([key, title]) => {
    const check = technoparkCheckResult(title, hero.attributes?.[key] ?? 0, 12);
    if (!check.success) return check.text;
    const gain = technoparkExperienceAmount(hero, 5);
    xp += gain;
    money += 10;
    return check.text + " +" + gain + " опыта, +1 A.";
  });
  const result = checks.join(" ") + " Свободный день потрачен.";
  saveStationDialogue({ ...dialogueState(), keeperResult: result }, {
    calendar: advanceCampaignCalendar(campaign, 1, calendar.freeDays - 1),
    hero: { ...hero, experience: (hero.experience ?? 0) + xp,
      resources: { ...hero.resources, money: (hero.resources?.money ?? 0) + money } }
  });
}

function renderStationDialogue() {
  const panel = get("station-npc-dialogue");
  panel.hidden = !stationNpc;
  for (const button of get("station-walk-npcs").querySelectorAll("button")) {
    const selected = button.dataset.npc === stationNpc;
    button.hidden = selected;
    button.setAttribute("aria-pressed", String(selected));
  }
  if (!stationNpc) return;
  const state = dialogueState();
  const { campaign } = profile;
  const { hero } = campaign;
  const [name, image, introduction] = stationNpcs[stationNpc];
  const portrait = get("station-scene-art");
  portrait.src = image;
  portrait.alt = name;
  portrait.classList.add("station-dialogue-portrait");
  get("station-scene-title").textContent = name;
  get("station-npc-text").textContent = introduction;
  get("station-npc-result").textContent = state[stationNpc + "Result"] ?? "";
  const actions = get("station-npc-actions");
  actions.replaceChildren();
  const add = (title, callback, disabled = false) => actions.append(rosterButton(title, callback, disabled || Boolean(hero.dead)));
  const check = (title, key, skill, dc, flag, passed, failed) =>
    add(title + " · сложность " + dc, () => stationDialogueCheck(key, skill, dc, flag, passed, failed), state[key] != null);
  const technoparkDone = campaignAchievements(campaign).has("technopark-tunnel") || campaign.technopark?.stage === "complete";
  switch (stationNpc) {
    case "molchun": {
      if (state.molchunTrust) {
        add("Расспросить о вылазках на поверхность · скоро", null, true);
        break;
      }
      check("Убедить Молчуна, что опыта достаточно · Разговор", "molchunTalk", "speech", 20, "molchunTrust",
        "Молчун готов рассказать о поверхности. Продолжение — скоро.", "Молчун пока не убеждён.");
      const missions = completedMissionCount(campaign);
      const hasCompanion = (campaign.companions ?? []).some(member => !member.dead);
      const ready = (hero.level ?? 1) >= 3 && missions >= 2 && hasCompanion;
      add("Показать опыт · уровень 3, задания " + Math.min(missions, 2) + "/2, компаньон " +
        (hasCompanion ? "есть" : "нужен"), () => {
        if (ready) saveStationDialogue({ ...state, molchunTrust: true,
          molchunResult: "Молчун признаёт твой опыт и готов рассказать о поверхности. Продолжение — скоро." });
      }, !ready);
      break;
    }
    case "dima":
      if (state.guardJob) add("Работа в охране доступна", null, true);
      else {
        add("Показать среднюю броню, оружие и патроны", () => {
          if (qualifiesForGuardJob(hero)) saveStationDialogue({ ...state, guardJob: true,
            dimaResult: "Дима принимает героя в охрану. Работа появится в «Жизни и отдыхе»." });
        }, !qualifiesForGuardJob(hero));
        check("Убедить Диму взять в охрану · Разговор", "guardTalk", "speech", 14, "guardJob",
          "Работа в охране открыта.", "Дима пока не готов взять тебя на пост. Можно вернуться с подходящим снаряжением.");
      }
      break;
    case "oleg":
      check("Попросить экспериментальную броню · Разговор", "armorTalk", "speech", 17, "experimentalArmor",
        "Олег согласился выделить броню. Выдача — скоро.", "Олег отказывается выдать броню.");
      if (state.engineerJob) add("Работа инженером доступна", null, true);
      else {
        check("Блеснуть инженерией", "engineerTest", "engineering", 17, "engineerJob",
          "Работа инженером открыта.", state.gunsmithTest === false ? "Обе попытки исчерпаны. Олег не берёт героя на работу." : "Инженерная проверка не удалась.");
        check("Блеснуть оружейным делом", "gunsmithTest", "gunsmithing", 17, "engineerJob",
          "Работа инженером открыта.", state.engineerTest === false ? "Обе попытки исчерпаны. Олег не берёт героя на работу." : "Проверка оружейного дела не удалась.");
      }
      break;
    case "keeper":
      add("Помочь на станции · 1 свободный день", helpStationKeeper,
        needsStationRoutine(campaign) || campaignCalendar(campaign).freeDays < 1);
      check("Обсудить жилищные условия · Разговор", "housingTalk", "speech", 18, "housingApproved",
        "Смотритель согласен рассмотреть улучшение жилья. Новые условия — скоро.", "Смотритель пока не готов менять условия.");
      if (technoparkDone) add("Другие задания · скоро", null, true);
      break;
    case "anya":
      if (state.anyaJoined) add("Аня уже в команде", null, true);
      else if (!technoparkDone) add("Сначала выполни задание Димы Лося", null, true);
      else if (state.anyaTalk === false) add("Погасить долг аптекарю · 150 A", () => recruitStationAnya(state, hero, 150),
        (hero.resources?.money ?? 0) < 1500);
      else check("Предложить Ане вступить в команду · Разговор", "anyaTalk", "speech", 15, null,
        "Аня согласна отправиться с тобой.", "Аня пока отказывается. Можно погасить её долг аптекарю за 150 A.");
      break;
  }
}

for (const button of get("station-walk-npcs").querySelectorAll("button")) {
  button.onclick = () => {
    stationNpc = button.dataset.npc;
    renderStationDialogue();
    window.scrollTo(0, 0);
    get("station-scene-title").focus({ preventScroll: true });
  };
}




