const stationNpcs = {
  molchun: ["Молчун", "molchun.jpg", "«Вот смотрю на тебя зелёного и всё гадаю, как ты ещё не сдох-то тут от каких-нибудь случайных крыс или упырей. Может, у тебя действительно какой-то талант. Ладно, когда опыта наберёшься, приходи, поговорим, расскажу тебе, как по поверхности шариться»."],
  dima: ["Дима Лось", "technopark-dima.jpg", "«В охрану берём тех, кто умеет держать пост. Покажи, с чем пришёл, или расскажи, где уже доводилось стоять под огнём»."],
  oleg: ["Олег, начальник цеха", "station-oleg-v2.png", "«Руки нужны. Есть опыт работы с техникой или оружием? Покажи, что умеешь»."],
  keeper: ["Смотритель станции", "station-keeper-v2.png", "«Ты пока зелёный. Сначала помоги Диме Лосю, потом, может, найдётся дело и у меня»."],
  anya: ["Аня, помощница медика", "station-anya.png", "«Я хочу выбраться со станции и посмотреть, что там дальше. Но одной мне нельзя. Нужен кто-то, кто прикроет»."],
  igor: ["Игорь «Драчун»", "station-igor.webp", "«Хочешь, чтобы я пошёл с тобой? Покажи, на что способен за столом». "],
  bobrov: ["Товарищ Бобров", "station.png", "«Говори тише. Здесь нас могут услышать»."]
};
let stationNpc = null;

function stationJobs() {
  const { hero, stationDialogue } = profile.campaign;
  const jobs = [{ id: "basic", title: hero.gender === "female" ? "Посудомойка в кафе" : "Подсобный рабочий в цеху", dailyPay: 100 }];
  if (stationDialogue?.guardJob) jobs.push({ id: "guard", title: "Охранник на посту Димы Лося", dailyPay: 140 });
  if (stationDialogue?.engineerJob) jobs.push({ id: "engineer", title: "Помощник инженера в цеху Олега Ивановича", dailyPay: 120 });
  if (stationDialogue?.medicJob) jobs.push({ id: "medic", title: "Работа в медпункте", dailyPay: 160 });
  jobs.push({ id: "unemployed", title: "Не работать", dailyPay: 0 });
  return jobs;
}

function dialogueState() {
  return profile.campaign.stationDialogue ?? {};
}

function saveStationDialogue(state, changes = {}) {
  const { campaign } = profile;
  const previous = campaign.hero.reputation ?? 0;
  const missed = (state.bubiMissedJobs ?? 0) - (campaign.stationDialogue?.bubiMissedJobs ?? 0);
  if (campaign.hero.legend === "ex-bandit" && missed > 0) {
    const hero = changes.hero ?? campaign.hero;
    changes = { ...changes, hero: { ...hero, reputation: (hero.reputation ?? 0) - missed } };
  }
  if (campaign.hero.legend === "hero-child" && changes.hero?.reputation < previous) {
    changes = { ...changes, hero: { ...changes.hero, reputation: previous + 2 * (changes.hero.reputation - previous) } };
  }
  if (save({ ...profile, campaign: { ...campaign, ...changes, stationDialogue: state } })) {
    if (currentStationScene === "hero") renderStationRoster();
    else renderStationDialogue();
    refreshGameToolbar();
  }
}

function stationDialogueCheck(key, id, dc, flag, passed, failed, index, replacement) {
  const state = dialogueState();
  if (state[key] != null) return;
  const roster = stationRoster();
  const actor = roster[index];
  if (!actor || actor.dead) return;
  const [, title] = skillGroups["civil-skills"].find(([skillId]) => skillId === id);
  const check = technoparkCheckResult(actor.name + " · " + title, skillCheckValue(actor, id) - expeditionWoundPenalty(actor), dc);
  const xp = check.success ? technoparkExperienceAmount(actor, 5) : 0;
  let next = { ...state, [key]: check.success,
    [stationNpc + "Result"]: check.text + (xp ? " +" + xp + " опыта." : "") +
      "\n" + stationNpcs[stationNpc][0] + ": «" + (check.success ? passed : failed) + "»" };
  if (flag && check.success) next = { ...next, [flag]: true };
  roster[index] = { ...actor, experience: (actor.experience ?? 0) + xp };
  const party = { hero: roster[0], companions: roster.slice(1) };
  if (key === "armorTalk" && check.success) {
    issueWorkshopArmor(next, party.hero, party);
    return;
  }
  if (key === "anyaTalk" && check.success) {
    recruitStationAnya(next, party.hero, 0, party.companions, replacement);
    return;
  }
  saveStationDialogue(next, party);
}

function qualifiesForGuardJob(hero) {
  const mediumArmor = ["metalMediumArmor", "shieldUni", "heavyStarterArmor", "plasticGuardArmor", loanedWorkshopArmor.id];
  return mediumArmor.includes(stationItem(hero.equipment?.armor)?.baseId) && ["weapon", "secondaryWeapon"].some(slot => {
    const item = stationItem(hero.equipment?.[slot]);
    if (!item?.loading || item.loading.types.every(id => ["nails", "crossbowBolts", "flamerFuel"].includes(id))) return false;
    return item.loading.types.some(id => sharedCampaignInventory()[id] > 0) ||
      (hero.loadedWeapons?.[slot]?.rounds ?? 0) > 0;
  });
}

function recruitStationAnya(state, hero, cost, companions = profile.campaign.companions ?? [], replacement) {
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
  const formation = placeStationCompanion(campaign, applyAnyaProfile(anya), replacement, companions);
  if (!formation) return;
  const result = cost ? "Долг аптекарю погашен. Аня вступает в команду." :
    state.anyaResult + " Аня вступает в команду.";
  saveStationDialogue({ ...state, anyaJoined: true, anyaResult: result }, {
    inventory: sharedCampaignInventory(),
    hero: { ...hero, resources: { ...hero.resources, money: money - cost } },
    ...formation,
    ...recordSpiritEvent(campaign, "recruits")
  });
}

function stationKeeperReward(total, roll = rollBetween) {
  const money = roll(1, 4) * 10;
  if (total >= 20) {
    const items = [...shopCatalog.medicine, ...shopCatalog.grenades, ...shopCatalog.melee]
      .filter(item => item.price > 0 && item.price <= 300 && !item.craftOnly);
    return { money, item: items[roll(0, items.length - 1)], quantity: 1 };
  }
  if (total >= 16) {
    const supplies = Object.values(craftingSupplies);
    return { money, item: supplies[roll(0, supplies.length - 1)], quantity: roll(5, 10) };
  }
  return { money };
}

function helpStationKeeper() {
  const { campaign } = profile;
  const { hero } = campaign;
  const calendar = campaignCalendar(campaign);
  if (needsStationRoutine(campaign) || calendar.freeDays < 1) return;
  let xp = 0;
  let money = 0;
  const inventory = { ...sharedCampaignInventory() };
  const checks = attributes.map(([key, title]) => {
    const check = technoparkCheckResult(title, effectiveHeroAttribute(hero, key) - expeditionWoundPenalty(hero), 12);
    if (!check.success) return check.text;
    const gain = technoparkExperienceAmount(hero, 5);
    xp += gain;
    const reward = stationKeeperReward(check.total);
    money += reward.money;
    if (reward.item) inventory[reward.item.id] = (inventory[reward.item.id] ?? 0) + reward.quantity;
    const loot = reward.item ? ", " + reward.item.title + " ×" + reward.quantity : "";
    return check.text + " +" + gain + " опыта, +" + formatMoney(reward.money) + loot + ".";
  });
  const result = checks.join("\n") + "\nСмотритель: «" +
    (money ? "Полезный вышел день. Вот твоя доля." : "Старался, вижу. В другой раз сработаемся.") + "» Свободный день потрачен.";
  saveStationDialogue({ ...dialogueState(), keeperResult: result }, {
    inventory,
    calendar: advanceCampaignCalendar(campaign, 1, calendar.freeDays - 1),
    hero: { ...hero, experience: (hero.experience ?? 0) + xp,
      resources: { ...hero.resources, money: (hero.resources?.money ?? 0) + money } }
  });
}

function issueWorkshopArmor(state, hero, party = {}) {
  if (state.armorLoan) return;
  const stock = sharedCampaignInventory();
  saveStationDialogue({ ...state, armorLoan: "issued" }, {
    ...party, hero, inventory: { ...stock, [loanedWorkshopArmor.id]: 1 }
  });
}

function settleWorkshopArmor(mode) {
  const { campaign } = profile;
  const { hero } = campaign;
  const state = dialogueState();
  if (state.armorLoan !== "due" || needsStationRoutine(campaign)) return;
  const money = hero.resources?.money ?? 0;
  const base = workshopArmor.price;
  const buy = mode !== "return";
  if (buy && money < base) return;
  let cost = buy ? base : 0;
  let xp = 0;
  let checkText = "";
  if (mode === "haggle") {
    const skill = hero.skills?.find(item => item.id === "trade");
    const bonus = (skill ? campaignSkillValue(hero, "perception", skill) : (hero.attributes?.perception ?? 0)) -
      expeditionWoundPenalty(hero);
    const die = rollBetween(1, 20);
    const total = die + bonus;
    const percent = tradePercent(total);
    cost = Math.round(base * (1 - percent / 100));
    if (percent > 0) xp = technoparkExperienceAmount(hero, 5);
    checkText = "Торговля: " + die + " + " + bonus + " = " + total +
      " · сложность 14 · " + (percent > 0 ? "удалось" : "не удалось") +
      " · цена " + formatMoney(cost) + (xp ? " · +" + xp + " опыта" : "") + ".\n";
  }
  const inventory = { ...sharedCampaignInventory() };
  if (buy && inventory[loanedWorkshopArmor.id]) {
    inventory[workshopArmor.id] = (inventory[workshopArmor.id] ?? 0) + inventory[loanedWorkshopArmor.id];
  }
  delete inventory[loanedWorkshopArmor.id];
  const convert = member => member.equipment?.armor === loanedWorkshopArmor.id
    ? { ...member, equipment: { ...member.equipment, armor: buy ? workshopArmor.id : null } } : member;
  const nextHero = { ...convert(hero), experience: (hero.experience ?? 0) + xp, resources: { ...hero.resources, money: money - cost } };
  const result = buy ? "Олег: «Договорились. Теперь броня твоя»." : "Олег: «Принял. За броню больше ничего не должен».";
  saveStationDialogue({ ...state, armorLoan: buy ? "bought" : "returned", olegResult: checkText + result }, {
    hero: nextHero, inventory, companions: (campaign.companions ?? []).map(convert)
  });
}

const walkDestinations = {
  paveletskaya: { name: "Павелецкая", places: ["Ларёк Васька", "Алла", "Торговец Ара", "Офис караванов Ганзы"] },
  technopark: { name: "Технопарк", places: ["Лавка Дымки", "Майкл, помощник Серова", "Висячие фермы"] }
};

const remoteWalkGreetings = {
  "Ларёк Васька": "Васёк: «Заходи. Скоро привезут новый товар». ",
  "Алла": "Алла: «Подходи. С чем пришёл на Павелецкую?»",
  "Торговец Ара": "Ара: «Скажи, что ищешь. Может, найдётся». ",
  "Лавка Дымки": "Дымка: «Если принёс травы с поверхности, покажи. А если за настоем пришёл — скажи, кому он нужен». ",
  "Майкл, помощник Серова": "Майкл: «Я помогаю Серову. Фермы вон там, под лампами». "
};

const remoteWalkScenes = {
  "Офис караванов Ганзы": "У проходной Ганзы проверяют документы и оформляют караваны.",
  "Висячие фермы": "Под починенной крышей висят грядки с травами, в том числе с бути-травой. Ультрафиолетовые лампы питаются от жучиных батарей. У края платформы затопленные пути превратились в водоём: под лампами растут водоросли, среди них ходит рыба."
};

const remoteWalkArt = {
  "Ларёк Васька": "walk-vasek.png",
  "Алла": "walk-alla.webp",
  "Торговец Ара": "walk-ara.webp",
  "Офис караванов Ганзы": "walk-hansa-office.webp",
  "Лавка Дымки": "walk-dymka.webp",
  "Висячие фермы": "walk-technopark-farms.webp"
};

function travelForStationWalk(destination) {
  const { campaign } = profile;
  if (needsStationRoutine(campaign) || campaign.hero.dead) return;
  const { freeDays } = campaignCalendar(campaign);
  const leaving = Boolean(destination);
  if (leaving ? campaign.walkLocation || freeDays < 1 : !campaign.walkLocation) return;
  const hours = stationFreeHours(campaign) + (leaving ? 10 : 0) - stationTravelHours;
  if (hours < 0) return;
  const calendar = leaving ? advanceCampaignCalendar(campaign, 1, freeDays - 1) : campaignCalendar(campaign);
  if (!save({ ...profile, campaign: { ...campaign, calendar, walkLocation: destination,
    stationLife: { ...campaign.stationLife, improvementHours: hours } } })) return;
  stationNpc = null;
  openStationScene("walk");
}

function recordMercenaryMeeting(campaign, id) {
  return { ...campaign, metMercenaries: { ...campaign.metMercenaries, [id]: true } };
}

function hasMercenaryMeeting(campaign, id) {
  if (campaign.metMercenaries?.[id]) return true;
  const state = campaign.stationDialogue ?? {};
  const legacyKeys = {
    "station-anya": ["home:anya"],
    "station-molchun": ["home:molchun"],
    "station-igor": ["home:igor"],
    "station-mikhail": ["technopark:Майкл, помощник Серова", "technopark:Михаил, помощник Серова"]
  };
  if (legacyKeys[id]?.some(key => campaign.stationLife?.walkConversations?.includes(key))) return true;
  if (id === "station-anya") return state.anyaTalk != null;
  if (id === "station-molchun") return state.molchunTalk != null || Boolean(state.molchunTrust);
  if (id === "station-mikhail") return Boolean(state.recruits?.["Майкл, помощник Серова"]?.met);
  return Boolean(id === "station-igor" && state.recruits?.igor?.met);
}

function openStationWalkConversation(id) {
  const { campaign } = profile;
  const key = (campaign.walkLocation ?? "home") + ":" + id;
  const visited = campaign.stationLife?.walkConversations ?? [];
  const firstThisCycle = !visited.includes(key);
  if (firstThisCycle && stationSalvageHours() < 1) return;
  const mercenaryId = stationRecruits[id]?.hero.id ?? { anya: "station-anya", molchun: "station-molchun" }[id];
  const next = mercenaryId ? recordMercenaryMeeting(campaign, mercenaryId) : campaign;
  if (firstThisCycle || (mercenaryId && !campaign.metMercenaries?.[mercenaryId])) {
    const stationLife = firstThisCycle ? { ...campaign.stationLife, improvementHours: stationFreeHours(campaign) - 1,
      walkConversations: [...visited, key] } : campaign.stationLife;
    if (!save({ ...profile, campaign: { ...next, stationLife } })) return;
  }
  stationNpc = id;
  openStationScene("walk");
}

const stationRecruits = {
  igor: {
    hero: { id: "station-igor", name: "Игорь «Драчун»", originLabel: "Русский с Урала", portraitAsset: "station-igor.webp", profession: "saboteur", level: 2, health: 220,
      attributes: { strength: 2, agility: 3, intelligence: 1, perception: 2 },
      perk: "saboteur-2", perks: ["saboteur-19"],
      skills: ["melee", "lightWeapons", "athletics"].map(id => ({ id, bonus: 0 })),
      equipment: { weapon: "machete", secondaryWeapon: "bastard", armor: "kazakVest" } },
    supplies: { pistolAmmo: 20 }, attribute: "strength", bonus: 4, lossCost: 300
  },
  "Майкл, помощник Серова": {
    hero: { id: "station-mikhail", name: "Майкл", originLabel: "Англичанин", portraitAsset: "station-michael.webp", profession: "engineer", level: 1, health: 180,
      attributes: { strength: 2, agility: 1, intelligence: 4, perception: 1 },
      perk: "engineer-9",
      skills: ["engineering", "gunsmithing", "science", "traps", "lightWeapons", "tunnelLore", "awareness"].map(id => ({ id, bonus: 0 })),
      equipment: { weapon: "homemadeRifle", armor: "shieldUni", protective: "protectiveSuit" },
      quickEquipment: { rig: "pocketBelt", slots: ["", "", "", ""] } },
    supplies: { rifleAmmo: 10, bandage: 3 }, attribute: "intelligence", bonus: 4, lossCost: 0
  }
};

function repairStationRecruitReplacement(campaign) {
  const active = campaign.companions ?? [];
  const reserve = campaign.reserveCompanions ?? [];
  const activeIds = new Set(active.map(member => member.id));
  const duplicate = reserve.find(member => member.id && activeIds.has(member.id));
  if (!duplicate) return campaign;

  const knownIds = new Set([...active, ...reserve].map(member => member.id));
  const records = campaign.stationDialogue?.recruits ?? {};
  const missing = Object.entries(stationRecruits).filter(([key, { hero }]) =>
    !knownIds.has(hero.id) && !campaign.buriedCompanionIds?.includes(hero.id) &&
    (records[key]?.joined || (hero.id === "station-mikhail" && records["Михаил, помощник Серова"]?.joined)));
  const cleanedReserve = reserve.filter(member => !member.id || !activeIds.has(member.id));
  if (missing.length !== 1 || duplicate.dead) return { ...campaign, reserveCompanions: cleanedReserve };

  // The old selector put the outgoing hero in reserve without changing the active slot.
  const [, recruit] = missing[0];
  const companion = { ...structuredClone(recruit.hero), experience: 0, resources: { treats: 0 } };
  const formation = placeStationCompanion({ ...campaign, reserveCompanions: cleanedReserve },
    companion, active.findIndex(member => member.id === duplicate.id));
  return formation ? { ...campaign, ...formation } : { ...campaign, reserveCompanions: cleanedReserve };
}

if (profile.campaign) {
  const repaired = repairStationRecruitReplacement(profile.campaign);
  if (repaired !== profile.campaign) save({ ...profile, campaign: repaired });
}

function renderStationRecruitOffer(key, actions) {
  const recruit = stationRecruits[key];
  const { campaign } = profile;
  const state = dialogueState();
  const record = state.recruits?.[key] ?? (recruit.hero.id === "station-mikhail" ? state.recruits?.["Михаил, помощник Серова"] : null) ?? {};
  if (record.joined) {
    actions.append(rosterButton("Уже вступил в команду", null, true));
    return;
  }
  const period = campaign.goodsStock?.period ?? Math.floor(campaignCalendar(campaign).elapsedDays / 14);
  const contenders = stationRoster().filter(hero => !hero.dead)
    .sort((a, b) => effectiveHeroAttribute(b, recruit.attribute) - effectiveHeroAttribute(a, recruit.attribute));
  const contender = contenders[0];
  const speaker = stationSkillUsers("speech")[0];
  const money = campaign.hero.resources?.money ?? 0;
  const replacement = stationCompanionDestination(actions, campaign);
  const offerButtons = [];
  const act = method => {
    if (profile.campaign !== campaign || (replacement && !replacement.value) || campaign.hero.dead) return;
    let message, won, cost = 0;
    const updated = { ...record };
    if (method === "pay") {
      won = money >= 2000;
      if (!won) return;
      cost = 2000;
      message = "Договорились за 200 А.";
    } else if (method === "talk") {
      if (!speaker || record.talkPeriod === period) return;
      updated.talkPeriod = period;
      const check = technoparkCheckResult(speaker.hero.name + " · Разговор", speaker.skill - expeditionWoundPenalty(speaker.hero), 21);
      won = check.success;
      message = check.text;
    } else {
      if (!contender || record.contestPeriod === period || money < recruit.lossCost) return;
      updated.contestPeriod = period;
      const own = rollBetween(1, 20) + effectiveHeroAttribute(contender, recruit.attribute) - expeditionWoundPenalty(contender);
      const other = rollBetween(1, 20) + recruit.bonus;
      won = own > other;
      const draw = own === other;
      cost = own < other ? recruit.lossCost : 0;
      message = contender.name + " " + own + " · " + recruit.hero.name + " " + other +
        (won ? " · Победа." : draw ? " · Ничья." : " · Поражение.") + (cost ? " Уплачено 30 А." : "");
    }
    const hero = { ...campaign.hero, resources: { ...campaign.hero.resources, money: money - cost } };
    const changes = { hero };
    if (won) {
      updated.joined = true;
      const inventory = { ...sharedCampaignInventory() };
      for (const [id, quantity] of Object.entries(recruit.supplies)) inventory[id] = (inventory[id] ?? 0) + quantity;
      const companion = { ...structuredClone(recruit.hero), experience: 0, resources: { treats: 0 } };
      changes.inventory = inventory;
      const formation = placeStationCompanion(campaign, companion, replacement?.value);
      if (!formation) return;
      Object.assign(changes, formation);
      Object.assign(changes, recordSpiritEvent(campaign, "recruits"));
      message += " " + recruit.hero.name + " вступает в группу.";
    }
    saveStationDialogue({ ...state, recruits: { ...state.recruits, [key]: { ...updated, message } } }, changes);
  };
  if (record.message) {
    const message = document.createElement("p");
    message.textContent = record.message;
    actions.append(message);
  }
  const offer = (title, method, unavailable) => {
    const button = rosterButton(title, () => act(method), unavailable || Boolean(replacement));
    offerButtons.push([button, unavailable]);
    actions.append(button);
  };
  offer("Соревноваться · " + (key === "igor" ? "Сила (при проигрыше 30 А)" : "Интеллект") +
    (contender ? " · " + contender.name : ""), "contest",
    !contender || record.contestPeriod === period || money < recruit.lossCost);
  if (key === "igor") offer("Убедить · Разговор 21", "talk", !speaker || record.talkPeriod === period);
  offer("Нанять за 200 А", "pay", money < 2000);
  if (replacement) replacement.onchange = () => {
    for (const [button, unavailable] of offerButtons) button.disabled = unavailable || !replacement.value;
  };
}

function renderStationDialogue() {
  const { walkLocation } = profile.campaign;
  const travel = get("station-walk-travel");
  travel.replaceChildren();
  const npcList = get("station-walk-npcs");
  npcList.hidden = Boolean(walkLocation);
  const panel = get("station-npc-dialogue");
  if (walkLocation) {
    const { name, places } = walkDestinations[walkLocation];
    panel.hidden = !stationNpc;
    get("station-npc-actions").replaceChildren();
    get("station-npc-result").textContent = "";
    get("station-npc-text").textContent = (remoteWalkGreetings[stationNpc] ?? remoteWalkScenes[stationNpc]) || "";
    const art = get("station-scene-art");
    if (remoteWalkArt[stationNpc]) {
      art.src = remoteWalkArt[stationNpc];
      art.alt = stationNpc;
      art.classList.toggle("station-dialogue-portrait", stationNpc === "Ларёк Васька");
    }
    if (stationNpc === "Висячие фермы") {
      get("station-npc-actions").append(rosterButton("Помочь на ферме · Скоро", null, true),
        rosterButton("Расширить ферму · 500 А или жучиная батарея · Скоро", null, true));
    }
    if (stationRecruits[stationNpc]) {
      const portrait = get("station-scene-art");
      portrait.src = stationRecruits[stationNpc].hero.portraitAsset;
      portrait.alt = stationRecruits[stationNpc].hero.name;
      portrait.classList.add("station-dialogue-portrait");
      renderStationRecruitOffer(stationNpc, get("station-npc-actions"));
    }
    get("station-scene-title").textContent = name + " · Прогулка";
    const note = document.createElement("p");
    note.textContent = "На разговоры доступно " + stationSalvageHours() + " ч. Ещё 2 ч отложены на обратную дорогу.";
    travel.append(note);
    const visited = profile.campaign.stationLife?.walkConversations ?? [];
    for (const place of places) {
      const paid = visited.includes(walkLocation + ":" + place);
      if (remoteWalkGreetings[place]) {
        travel.append(rosterButton(place + (paid ? "" : " · 1 ч"), () => openStationWalkConversation(place),
          place === stationNpc || (!paid && stationSalvageHours() < 1)));
      } else if (remoteWalkScenes[place]) {
        travel.append(rosterButton(place, () => {
          stationNpc = place;
          openStationScene("walk");
        }, place === stationNpc));
      }
    }
    travel.append(rosterButton("Вернуться на Автозаводскую · 2 ч", () => travelForStationWalk(null),
      stationFreeHours(profile.campaign) < stationTravelHours));
    return;
  }
  if (campaignAchievements(profile.campaign).has("technopark-tunnel")) {
    for (const [id, { name }] of Object.entries(walkDestinations)) {
      travel.append(rosterButton("На дрезине: " + name + " · 1 день, дорога 2 ч", () => travelForStationWalk(id),
        campaignCalendar(profile.campaign).freeDays < 1));
    }
  }
  panel.hidden = !stationNpc;
  for (const button of get("station-walk-npcs").querySelectorAll("button")) {
    const selected = button.dataset.npc === stationNpc;
    button.hidden = selected || (button.dataset.npc === "igor" && !campaignAchievements(profile.campaign).has("technopark-tunnel")) || (button.dataset.npc === "bobrov" && profile.campaign.hero.legend !== "red-spy");
    const visited = profile.campaign.stationLife?.walkConversations?.includes("home:" + button.dataset.npc);
    button.disabled = !visited && stationSalvageHours() < 1;
    button.title = visited ? "Разговор уже оплачен в этом цикле" : "Начать разговор · 1 ч";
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
  get("station-npc-text").textContent = stationNpc === "keeper" && resourceQuestUnlocked(campaign)
    ? "«Молодец, теперь я могу доверить тебе задание. Нам нужны материалы. Если готов — отправляйся на поверхность и принеси то, что нужно цеху». Задание «Ресурсы для цеха» доступно в разделе заданий."
    : introduction;
  get("station-npc-result").textContent = state[stationNpc + "Result"] ?? "";
  const actions = get("station-npc-actions");
  actions.replaceChildren();
  const add = (title, callback, disabled = false) => actions.append(rosterButton(title, callback, disabled || Boolean(hero.dead)));
  const check = (title, key, skill, dc, flag, passed, failed) => {
    const users = stationSkillUsers(skill);
    const row = document.createElement("div");
    row.className = "station-dialogue-check";
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Кто выполняет проверку: " + title);
    select.replaceChildren(...users.map(({ hero, index, skill: value }) =>
      new Option(hero.name + " · навык " + value, String(index))));
    const disabled = state[key] != null || !users.length || Boolean(hero.dead);
    select.disabled = disabled || users.length < 2;
    const button = rosterButton(title + " · сложность " + dc, () =>
      stationDialogueCheck(key, skill, dc, flag, passed, failed, Number(select.value)), disabled);
    row.append(select, button);
    actions.append(row);
  };
  const technoparkDone = campaignAchievements(campaign).has("technopark-tunnel") || campaign.technopark?.stage === "complete";
  switch (stationNpc) {
    case "igor":
      if (technoparkDone) renderStationRecruitOffer(stationNpc, actions);
      break;
    case "bobrov": {
      const period = campaign.goodsStock?.period ?? Math.floor(campaignCalendar(campaign).elapsedDays / 14);
      add("Псс, мы же знакомы, что там мне прислали?", () => {
        if (hero.legend !== "red-spy" || dialogueState().bobrovGiftPeriod === period) return;
        const inventory = { ...sharedCampaignInventory() };
        const reward = drawTechnoparkReward({ int: rollBetween }, (hero.level ?? 1) + 1);
        const contents = addExpeditionReward(inventory, reward);
        saveStationDialogue({ ...dialogueState(), bobrovGiftPeriod: period,
          bobrovResult: "Бобров передал: " + contents + "." }, {
          inventory, hero: { ...hero, resources: { ...hero.resources, money: (hero.resources?.money ?? 0) + reward.money } }
        });
      }, state.bobrovGiftPeriod === period);
      break;
    }
    case "molchun": {
      if (state.molchunTrust) {
        add("Расспросить о вылазках на поверхность · скоро", null, true);
        break;
      }
      check("Убедить Молчуна, что опыта достаточно · Разговор", "molchunTalk", "speech", 20, "molchunTrust",
        "Ладно, вижу, кое-что уже умеешь. О поверхности ещё поговорим. Продолжение — скоро.", "Того, что ты рассказал, пока маловато. Покажи, что умеешь, и возвращайся.");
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
          "Ладно, поставлю тебя на смену. Подойди, когда будешь готов работать.", "На пост пока не поставлю. Придёшь с бронёй и оружием — посмотрим.");
      }
      break;
    case "oleg":
      if (state.armorLoan === "due" && !needsStationRoutine(campaign)) {
        get("station-npc-text").textContent = "«Вернулся? Давай решим, что с бронёй. Можешь вернуть её или оставить себе за " +
          formatMoney(workshopArmor.price) + "»."; 
        add("Вернуть броню Олегу", () => settleWorkshopArmor("return"));
        const cannotPay = (hero.resources?.money ?? 0) < workshopArmor.price;
        add("Выкупить броню · " + formatMoney(workshopArmor.price), () => settleWorkshopArmor("buy"), cannotPay);
        add("Торговаться за броню · сделка обязательна", () => settleWorkshopArmor("haggle"), cannotPay);
        break;
      }
      if (!state.armorLoan && state.experimentalArmor) {
        add("Забрать обещанную среднюю металлическую броню", () => issueWorkshopArmor(state, hero));
      } else if (!state.armorLoan) {
        check("Попросить экспериментальную броню · Разговор", "armorTalk", "speech", 17, "experimentalArmor",
          "Ладно, дам средний металлический доспех на одну вылазку. После вернёшь или выкупишь.",
          "Такую броню кому попало не выдаю. Пока обойдёшься своим снаряжением.");
      }
      if (state.engineerJob) add("Работа помощником инженера доступна", null, true);
      else {
        check("Блеснуть инженерией", "engineerTest", "engineering", 17, "engineerJob",
          "Вижу, руки на месте. Возьму в цех помощником инженера.", state.gunsmithTest === false ? "Обе попытки исчерпаны. Олег не берёт героя на работу." : "С этим узлом пока не справился. Можешь показать, как работаешь с оружием.");
        check("Блеснуть оружейным делом", "gunsmithTest", "gunsmithing", 17, "engineerJob",
          "Вижу, руки на месте. Возьму в цех помощником инженера.", state.engineerTest === false ? "Обе попытки исчерпаны. Олег не берёт героя на работу." : "С оружием пока не убедил. Если знаешь технику, покажи на верстаке.");
      }
      break;
    case "keeper":
      add("Помочь на станции · 1 свободный день", helpStationKeeper,
        needsStationRoutine(campaign) || campaignCalendar(campaign).freeDays < 1);
      check("Обсудить жилищные условия · Разговор", "housingTalk", "speech", 18, "housingApproved",
        "Запишу тебя на рассмотрение. Как освободится место, поговорим. Новые условия — скоро.", "Пока с местами туго. Оставайся там, где поселился.");
      if (technoparkDone) add("Другие задания · скоро", null, true);
      break;
    case "anya":
      if (state.anyaJoined) {
        const period = campaign.goodsStock?.period ?? Math.floor(campaignCalendar(campaign).elapsedDays / 14);
        add(state.medicJob ? "Работа в медпункте доступна" : "Спросить о работе в медпункте · Медицина 16", () => {
          if (dialogueState().medicJob || dialogueState().medicJobAttemptPeriod === period) return;
          const result = technoparkCheckResult(hero.name + " · Медицина", skillCheckValue(hero, "medicine") - expeditionWoundPenalty(hero), 16);
          const xp = result.success ? technoparkSkillExperience : 0;
          saveStationDialogue({ ...dialogueState(), medicJob: result.success, medicJobAttemptPeriod: period,
            anyaResult: result.text + (result.success ? " Аня: «Договорились, тебя ждут в медпункте». +5 опыта." :
              " Аня: «Попробуй снова после следующего рабочего периода»." ) },
          { hero: { ...hero, experience: (hero.experience ?? 0) + xp } });
        }, state.medicJob || state.medicJobAttemptPeriod === period);
      }
      else if (!technoparkDone) add("Сначала выполни задание Димы Лося", null, true);
      else add("Открыть команду", () => openStationScene("hero"));
      break;
  }
}

for (const button of get("station-walk-npcs").querySelectorAll("button")) {
  button.onclick = () => {
    openStationWalkConversation(button.dataset.npc);
    window.scrollTo(0, 0);
    get("station-scene-title").focus({ preventScroll: true });
  };
}
