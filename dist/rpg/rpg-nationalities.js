// Approved RPG origins from the nationality design sheet, keyed by stable save IDs.
const rpgNationalityChoices = [
  {
    "id": "nizhny_mechanic",
    "description": "Интеллект +1, Инженерия +2, самоделки +5 п.п. точности, Шанс качественной сабоделки +5%",
    "restriction": "Восприятие −1, покупное оружие −5 п.п. точность",
    "attributes": {
      "intelligence": 1,
      "perception": -1
    },
    "skills": {
      "engineering": 2
    },
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "neva_experimenter",
    "description": "Стимуляторы +50% к положительным эффектам, наркотики х2 сильнее",
    "restriction": "−20 макс. НР. Усиление не складывается с аналогичным перком медика",
    "attributes": {},
    "skills": {},
    "hp": -20,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "butovo_trickster",
    "description": "Ловкость +1, Воровские умения +2, ветка перков реакция (и 1вая изученная перка в ней), и Финт",
    "restriction": "Интеллект и Восприятие −1",
    "attributes": {
      "agility": 1,
      "intelligence": -1,
      "perception": -1
    },
    "skills": {
      "thievery": 2
    },
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "moscow_city_patron",
    "description": "+300 A на старте по текущему каталогу RPG, получает дополнительную перку на старте",
    "restriction": "Восприятие −1, вся награда от заданий (и вылазок) -15%",
    "attributes": {
      "perception": -1
    },
    "skills": {},
    "hp": 0,
    "money": 300,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "kazan_craftsman",
    "description": "Восприятие +1, +1 к трём выбранным мирным и одному боевому навыку, на старте +80 А",
    "restriction": "Сила −1, прочие мирные навыки −1",
    "attributes": {
      "perception": 1,
      "strength": -1
    },
    "skills": {},
    "hp": 0,
    "money": 80,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "saratov_diplomat",
    "description": "Получает сразу навыки Разговор и торговля и бонус +2 к ним, в диалогах убеждения получает дополнительную попытку при провале основной попытки",
    "restriction": "Стартовая репутация −1 ( каждая отрицательная репутация уменьшает общую награду на 3%)",
    "attributes": {},
    "skills": {
      "speech": 2,
      "trade": 2
    },
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "volgograd_farmer",
    "description": "Каждый цикл отдыха получается доход со своей фермы 10А+20А*уровень, Пилотирование и Выживание +2",
    "restriction": "Ловкость −1",
    "attributes": {
      "agility": -1
    },
    "skills": {
      "survival": 2
    },
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "krasnodar_athlete",
    "description": "+30 НР, Алтелика +2, раз в бой может получить доп. действие затратив 1 Силу (доп кнопка \"Усилие Спротсмена\"), на старте +2 плюшки",
    "restriction": "Интеллект −1, -4 разговор,",
    "attributes": {
      "intelligence": -1
    },
    "skills": {
      "athletics": 2,
      "speech": -4
    },
    "hp": 30,
    "money": 0,
    "treats": 2,
    "skillSlots": 0
  },
  {
    "id": "ufa_researcher",
    "description": "Интеллект +1, Начинает с навыком энерго оружия, с энерго и огнемётами +5 п.п. точности и +20 урона",
    "restriction": "Восприятие −1, с обычным огнестрельным −10 п.п. точности",
    "attributes": {
      "intelligence": 1,
      "perception": -1
    },
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "ural_brawler",
    "description": "за Опьянение: +1 к Силе и +10 к физзащите за ступень, но -10% точность и -1 все навыки (максимум 3 фазы), добавляем в магазин медицина \"Водку (по 5А)\" - это стимулятор, который можно применять в бою на себя за мув, даёт одну стадию опьянения",
    "restriction": "−10 п.п. точности и −1 к мирным навыкам за ступень (опьяненине держится в ходе одного боя, потом спадает)",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "tula_gunsmith",
    "description": "Оружейное дело +2, Лёгкое оружие +1, стартовый ТТ +2, разбор предметов приносить на 10% больше расходников",
    "restriction": "Наука −2",
    "attributes": {},
    "skills": {
      "gunsmithing": 2,
      "lightWeapons": 1,
      "science": -2
    },
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "novosibirsk_academic",
    "description": "Интеллект +1, Наука +2, Медицина +1 (один раз за цикл может перебросить любое проваленное улучшение - опция \"повторить попытку без затрат\")",
    "restriction": "Восприятие −1, на старте облучен на 4",
    "attributes": {
      "intelligence": 1,
      "perception": -1
    },
    "skills": {
      "science": 2,
      "medicine": 1
    },
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "uzbek_assistant",
    "description": "Сила +1, на старте дополнительная перка, доступны все чужие общие ветки перков, доп перка каждый четный уровень",
    "restriction": "Интеллект −2, свою основную профессию не развивает больше перки первого уровня",
    "attributes": {
      "strength": 1,
      "intelligence": -2
    },
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "baikal_firekeeper",
    "description": "+30 термического урона (с любым оружием термического урона)",
    "restriction": "−30 к термозащите",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "siberian_tracker",
    "description": "+20 урона по зверям и мутантам, Выживание и Медицина +2",
    "restriction": "Интеллект −1, −50 A на старте",
    "attributes": {
      "intelligence": -1
    },
    "skills": {
      "survival": 2,
      "medicine": 2
    },
    "hp": 0,
    "money": -50,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "kamchatka_survivor",
    "description": "+1 к спасброскам, +2 защиты от РАД, +30 НР, поглощение от термич +10, на старте ветка перков выносливость и первая перка в ней",
    "restriction": "Интеллект −2",
    "attributes": {
      "intelligence": -2
    },
    "skills": {},
    "hp": 30,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "usa_survivor",
    "description": "Получает раз в цикл 30А + 20А на уровень, и один случайный подарок (рандом награда его уровня).",
    "restriction": "Сигары добавляются как расход к питанию увеличивая на 20А все варианты еды в цекле",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "usa_cowboy",
    "description": "Все пистолеты +5 п.п. точности и +10 урона, получает дополнительный третий слот оружия только для пистолетов",
    "restriction": "Остальное оружие −5 п.п. точности",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "english_detective",
    "description": "Интеллект +1, Внимательность +2",
    "restriction": "−30 НР, Разговор и Торговля −2",
    "attributes": {
      "intelligence": 1
    },
    "skills": {
      "awareness": 2,
      "speech": -2,
      "trade": -2
    },
    "hp": -30,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "english_gentleman",
    "description": "Восприятие +1, +5 п.п. точности со всем оружием",
    "restriction": "Инициатива −5, уклонение −5 п.п.",
    "attributes": {
      "perception": 1
    },
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "arab_skirmisher",
    "description": "Ближний бой +1, Ловкость +1",
    "restriction": "Интеллект −1, Разговор и Торговля −2",
    "attributes": {
      "agility": 1,
      "intelligence": -1
    },
    "skills": {
      "melee": 1,
      "speech": -2,
      "trade": -2
    },
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "arab_demolitionist",
    "description": "урон любых гранат +30",
    "restriction": "гранаты падают под ноги +5% шанса",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "afroamerican_explorer",
    "description": "Каждый уровень получает +2 плюшки дополнительно",
    "restriction": "вместо шлема - всегда написано Афро (защита 30) снять его нельзя",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "belarus_stalwart",
    "description": "+50 НР на старте, +20 НР при повышении уровня",
    "restriction": "все варианты Питания в цикле увеличено в цене х2, самое слабое питание даёт усталость -2 на все действия",
    "attributes": {},
    "skills": {},
    "hp": 50,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "brazil_footballer",
    "description": "В бою доп опция \"Футболист\", добавляет ещё одно полное действие перемещения, 1 раз в бой, удары без оружия +20 урона",
    "restriction": "Стартовые деньги -40А, и минус 1 доступный навык на старте",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": -40,
    "treats": 0,
    "skillSlots": -1
  },
  {
    "id": "jewish_family",
    "description": "Семейная помощь за вылазку, если герой всё время держался выше ⅔ НР, за цикл начиная со второго цикла 170А + 30А * уровень",
    "restriction": "Без выплаты при падении ниже порога",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "jewish_merchant",
    "description": "Скидка / наценка на все товары +10% (учитывается сразу ещё до бросков торговли)",
    "restriction": "с любым оружием -5% точности, кроме Израильского (это только ТАР и УЗИ)",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "egypt_sunwalker",
    "description": "На поверхности +2 к мирным навыкам и +5% точности",
    "restriction": "В тоннелях или ночью −1 к мирным навыкам",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "india_yogi",
    "description": "Ловкость +1, на старте откртыа ветка Первая Помощь и (1) перка в ней",
    "restriction": "−5 п.п. точности и −10 урона с любым оружием, и стоимость еды х2",
    "attributes": {
      "agility": 1
    },
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "spain_dancer",
    "description": "Инициатива +4. После ранения +2 клетки перемещения до конца следующего хода",
    "restriction": "−30 НР",
    "attributes": {},
    "skills": {},
    "hp": -30,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "spain_gambler",
    "description": "Раз за бой, при промахе враза, добавляет доп основное действие в след. ходу",
    "restriction": "броски на Волю -2 (в том числе и болевые от урона)",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "italy_vendetta",
    "description": "После ранения в бою +10 п.п. точности и +10 урона по любой раневшей его цели",
    "restriction": "разговор -2, стартовые деньги -40А",
    "attributes": {},
    "skills": {
      "speech": -2
    },
    "hp": 0,
    "money": -40,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "italy_quick",
    "description": "Раз за бой дополнительное основное действие за 1 Силы",
    "restriction": "−40 НР",
    "attributes": {},
    "skills": {},
    "hp": -40,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "china_endurance",
    "description": "+4 к длительным проверкам Атлетики и побега, +40 НР, +10 к переносиму весу, Ловкость и Восприятие +1",
    "restriction": "Сила −2",
    "attributes": {
      "strength": -2,
      "agility": 1,
      "perception": 1
    },
    "skills": {},
    "hp": 40,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "china_kungfu",
    "description": "Урон без оружия или подручными средствами (типа кастет) растёт от Ближнего боя *10. Уклонение +10 п.п.",
    "restriction": "Сила −1, питание *1,5",
    "attributes": {
      "strength": -1
    },
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "korea_prepared",
    "description": "+1 к боевым навыкам, +40 НР, +2 защиты от радиации, поглощение физ и терм +10, отношение Красных +1",
    "restriction": "Сила −2, отношение синих -1",
    "attributes": {
      "strength": -2
    },
    "skills": {},
    "hp": 40,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "latin_adventurer",
    "description": "+2 Внимательности, +100 A на старте, +10% наценка на продажу всего",
    "restriction": "Восприятие −1, −30 НР, текила добавляет 20А во все варианты питания",
    "attributes": {
      "perception": -1
    },
    "skills": {
      "awareness": 2
    },
    "hp": -30,
    "money": 100,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "mexico_musician",
    "description": "+10 п.п. из лёгкого оружия на первых 2х дистанцииях",
    "restriction": "−5 п.п. с третей и далее. Гитара за 30 A (которую нельзя продать), и минус 1 навык на старте",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": -30,
    "treats": 0,
    "skillSlots": -1
  },
  {
    "id": "mongolia_destroyer",
    "description": "+20 к урону с любым оружием",
    "restriction": "Критический провал на 5% чаще случается",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "freed_prisoner",
    "description": "Сила +1, поглощение 10 физическое и терм",
    "restriction": "Интеллект и Восприятие −1, на старте −100 A, разговор -4",
    "attributes": {
      "strength": 1,
      "intelligence": -1,
      "perception": -1
    },
    "skills": {
      "speech": -4
    },
    "hp": 0,
    "money": -100,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "germany_traditionalist",
    "description": "+2 плюшки на старте, К любому шлему добавляется +20",
    "restriction": "на страте - 40А",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": -40,
    "treats": 2,
    "skillSlots": 0
  },
  {
    "id": "germany_engineer",
    "description": "Оружейное дело и Инженерия +2, +30 НР, набор оружейника (10 применений) + 2 к оружейному делу",
    "restriction": "−50 A на старте, и каждый цикл после первого - 20А*уровень - отправляет деньги близким",
    "attributes": {},
    "skills": {
      "gunsmithing": 2,
      "engineering": 2
    },
    "hp": 30,
    "money": -50,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "nigeria_tracker",
    "description": "Сила, Ловкость и Восприятие +1, +1 клетка движения, +2 РАД-защиты, НР +40 и +10 каждый след уровень",
    "restriction": "Интеллект −2, разговор -4, торговля -2",
    "attributes": {
      "strength": 1,
      "agility": 1,
      "perception": 1
    },
    "skills": {
      "speech": -4,
      "trade": -2
    },
    "hp": 40,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "norway_berserk",
    "description": "Ярость +1 от каждого отдельного полученного урона. За 2 ярости +10 п.п. точности или +20 урона, за 4 ярости на доп. основное действие в ход",
    "restriction": "Ярость обнуляется после боя",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "poland_risk",
    "description": "Восприятие +1, повышенный шанс крита +5%",
    "restriction": "Интеллект −1, повышенный +5% шанс крит провала, поломки и гранат под ноги",
    "attributes": {
      "perception": 1,
      "intelligence": -1
    },
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "portugal_sailor",
    "description": "Сила +1, боевые навыки +1",
    "restriction": "Мирные навыки −1, −100 A, алкоголь добавляет 20А доп расхода во все варианты питания",
    "attributes": {
      "strength": 1
    },
    "skills": {},
    "hp": 0,
    "money": -100,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "indigenous_scout",
    "description": "Выживание и Скрытность +2, +2 плюшки + 2к метательному, выбирает тотемный дух (Сова (+1 броски на восприятие), Медведь( +7 НР в уровень), Волк (+7 урон в ближнем бою), Лиса (+1 плюшка на четный уровень), Пантера (+3% уклоненине), Краб (+7 физ защиты), Лягушки (+1 РАД), паука (+1 скрытность), Скоробей (+7 терм зашиты), попугай (+1 разговор)",
    "restriction": "Огнестрел −10 п.п. точности",
    "attributes": {},
    "skills": {
      "survival": 2,
      "stealth": 2,
      "throwing": 2
    },
    "hp": 0,
    "money": 0,
    "treats": 2,
    "skillSlots": 0
  },
  {
    "id": "soviet_veteran",
    "description": "Один раз за вылазку \"Песня\" - действие, которое поднимает боевой настрой для всего отряда: +5 п.п. точности и +10 урона, от первого урона в бою отнимается 10",
    "restriction": "на страте - 40А",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": -40,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "russian_pilgrim",
    "description": "+40 НР на старте и +20 НР за уровень",
    "restriction": "Боевые навыки −1, переносимый вес -10 кг",
    "attributes": {},
    "skills": {},
    "hp": 40,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "yakut_hunter",
    "description": "Скрытность, Выживание, Ловушки +2, +30 НР. Дробовики и обрезы +5 п.п.",
    "restriction": "Разговор и Торговля −3",
    "attributes": {},
    "skills": {
      "stealth": 2,
      "survival": 2,
      "traps": 2,
      "speech": -3,
      "trade": -3
    },
    "hp": 30,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  },
  {
    "id": "france_marksman",
    "description": "Двуручный огнестрел +5 п.п. точности и +10 урона",
    "restriction": "Прочее оружие −10 п.п. точности",
    "attributes": {},
    "skills": {},
    "hp": 0,
    "money": 0,
    "treats": 0,
    "skillSlots": 0
  }
].map(entry => {
  const legacy = nationalityChoices.find(option => option.id === entry.id);
  return { ...entry, label: legacy.label, names: legacy.names };
});
