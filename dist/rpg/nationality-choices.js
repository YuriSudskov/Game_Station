const nationalityChoices = [
  {
    "id": "nizhny_mechanic",
    "label": "Нижегородец: механик",
    "description": "Интеллект +1. Шанс качества Цеха и Стрелкового +5 п.п. Точность с оружием своего производства +5 п.п.",
    "restriction": "Восприятие −1. Точность с покупным оружием −10 п.п.",
    "names": {
      "male": "Никита",
      "female": "Анастасия"
    },
    "startingMoney": 0
  },
  {
    "id": "neva_experimenter",
    "label": "Невский экспериментатор",
    "description": "Положительные эффекты любых стимуляторов сильнее на 50%.",
    "restriction": "Максимум HP −40. Усиление не складывается с аналогичным профессиональным эффектом.",
    "names": {
      "male": "Тимофей",
      "female": "Софья"
    },
    "startingMoney": 0
  },
  {
    "id": "petersburg_dreamer",
    "label": "Петербуржец: мечтатель",
    "description": "Одно дополнительное очко выбора перка при найме. Интеллект +1.",
    "restriction": "Восприятие −1. Максимум HP −30.",
    "names": {
      "male": "Лев",
      "female": "Лилия"
    },
    "startingMoney": 0
  },
  {
    "id": "butovo_trickster",
    "label": "Бутово: ловкач",
    "description": "Ловкость +1. Инициатива +2. Первая атака вплотную в каждом бою получает +5 п.п. точности.",
    "restriction": "Интеллект −1. Восприятие −1.",
    "names": {
      "male": "Дэг",
      "female": "Верка"
    },
    "startingMoney": 0
  },
  {
    "id": "moscow_city_patron",
    "label": "Москва-Сити: наследник",
    "description": "Дополнительное очко выбора перка при найме. и 200А на старте",
    "restriction": "Восприятие −1. Денежная награда вылазок −10%.",
    "names": {
      "male": "Глеб",
      "female": "Кира"
    },
    "startingMoney": 200
  },
  {
    "id": "kazan_craftsman",
    "label": "Казань: умелец",
    "description": "Восприятие +1. Шанс качества Медицина и Брони +5 п.п.",
    "restriction": "Сила −1.",
    "names": {
      "male": "Рустам",
      "female": "Алия"
    },
    "startingMoney": 50
  },
  {
    "id": "murmansk_captain",
    "label": "Мурманск: капитан",
    "description": "Восприятие +1. Термическое поглощение +20. После потери не менее 20% HP в бою: +5% п.п. точности до конца боя.",
    "restriction": "Ловкость −1. Уклонение −5 п.п.",
    "names": {
      "male": "Андрей",
      "female": "Марина"
    },
    "startingMoney": 0,
    "combatStats": {
      "thermalArmor": 20,
      "evasion": -5
    }
  },
  {
    "id": "saratov_diplomat",
    "label": "Саратов: дипломат",
    "description": "A от НПЦ квестов +15%. Цена покупки предметов у НПЦ и торговцев −10%.",
    "restriction": "Точность оружия −5 п.п.",
    "names": {
      "male": "Станислав",
      "female": "Виолетта"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": -5
    }
  },
  {
    "id": "volgograd_farmer",
    "label": "Волгоград: фермер",
    "description": "Все производства Еды +10% качества и фермы на станции будут производить на 15% больше доходов и результатов.",
    "restriction": "Ловкость −1.",
    "names": {
      "male": "Тихон",
      "female": "Дарья"
    },
    "startingMoney": 0
  },
  {
    "id": "krasnodar_athlete",
    "label": "Краснодар: спортсмен",
    "description": "Максимум HP +30. Одна дополнительная атака основным оружием в первом ходе боя в одну вылазку.",
    "restriction": "Интеллект −1. Точность на дистанции 1 и более −5 п.п.",
    "names": {
      "male": "Виктор",
      "female": "Валерия"
    },
    "startingMoney": 0
  },
  {
    "id": "ufa_researcher",
    "label": "Уфа: исследователь",
    "description": "Интеллект +1. Энергетическое оружие, или огнемёты: +10 п.п. точности и +20 урона.",
    "restriction": "Восприятие −1. Обычное огнестрельное оружие: −10 п.п. точности.",
    "names": {
      "male": "Артур",
      "female": "Элина"
    },
    "startingMoney": 0
  },
  {
    "id": "ural_brawler",
    "label": "Урал: забияка",
    "description": "Сила +1. Физическое поглощение +10.",
    "restriction": "Точность всех атак −5 п.п.",
    "names": {
      "male": "И-горь",
      "female": "Татьишка"
    },
    "startingMoney": 0,
    "combatStats": {
      "armor": 10,
      "accuracy": -5
    }
  },
  {
    "id": "tula_gunsmith",
    "label": "Тула: оружейник",
    "description": "Шанс успеха Оружейного дела +5 п.п. Пистолеты: +5 п.п. точности.",
    "restriction": "Шанс качества Науки −5 п.п.",
    "names": {
      "male": "Семён",
      "female": "Ульяна"
    },
    "startingMoney": 0,
    "combatStats": {
      "pistolAccuracy": 5
    }
  },
  {
    "id": "novosibirsk_academic",
    "label": "Новосибирск: академик",
    "description": "Интеллект +1. Шанс успеха Науки +5 п.п. и качетво Медицины +5 п.п.",
    "restriction": "Восприятие −1. На старте Облучён (4).",
    "names": {
      "male": "Михаил",
      "female": "Катерина"
    },
    "startingMoney": 0
  },
  {
    "id": "tajik_builder",
    "label": "Таджикистан: строитель",
    "description": "Ловкость +1. Награды квестов станции +100%, стоимость построек станции -30%",
    "restriction": "Интеллект −1. Восприятие −1.",
    "names": {
      "male": "Фарид",
      "female": "Шабнам"
    },
    "startingMoney": 0
  },
  {
    "id": "uzbek_assistant",
    "label": "Узбекистан: помощник",
    "description": "Сила +1. Дополнительное очко перка при найме. бонус 50А",
    "restriction": "Интеллект −1, получаемый опыт -10%",
    "names": {
      "male": "Бахтиёр",
      "female": "Нулуфа"
    },
    "startingMoney": 50,
    "experiencePenalty": 10
  },
  {
    "id": "baikal_firekeeper",
    "label": "Байкал: хранитель огня",
    "description": "Любой термический урон героя +30 до поглощения, включая гранаты.",
    "restriction": "Термическое поглощение −30; допускается уязвимость ниже нуля.",
    "names": {
      "male": "Бато",
      "female": "Саяна"
    },
    "startingMoney": 0,
    "combatStats": {
      "thermalArmor": -30
    }
  },
  {
    "id": "azerbaijan_trader",
    "label": "Азербайджан: торговец",
    "description": "Продажа предметов +10%.",
    "restriction": "Инициатива −2.",
    "names": {
      "male": "Эльдар",
      "female": "Лейла"
    },
    "startingMoney": 30
  },
  {
    "id": "siberian_tracker",
    "label": "Сибирь: следопыт",
    "description": "Урон против зверей и мутантов +20. Лечение расходником +10 HP.",
    "restriction": "Интеллект −1. Дополнительная плата за найм 50A (может сделать А отрицательным) ",
    "names": {
      "male": "Данила",
      "female": "Полина"
    },
    "startingMoney": 0
  },
  {
    "id": "kamchatka_survivor",
    "label": "Камчатка: выживальщик",
    "description": "Максимум HP +30. Термическое поглощение +10. Защита РАД +2.",
    "restriction": "Интеллект −2.",
    "names": {
      "male": "Максим",
      "female": "Арина"
    },
    "startingMoney": 0,
    "combatStats": {
      "thermalArmor": 10,
      "radiationProtection": 2
    }
  },
  {
    "id": "usa_survivor",
    "label": "США: выживальщик",
    "description": "После успешной боевой вылазки с хотя бы одним побеждённым врагом получает 5 A + 1 A за уровень.",
    "restriction": "Максимум HP −20.",
    "names": {
      "male": "Джек",
      "female": "Джесс"
    },
    "startingMoney": 0
  },
  {
    "id": "usa_cowboy",
    "label": "США: ковбой",
    "description": "Пистолеты: +5 п.п. точности и +10 урона.",
    "restriction": "Остальное оружие: −10 п.п. точности.",
    "names": {
      "male": "Уильям",
      "female": "Джейн"
    },
    "startingMoney": 0,
    "combatStats": {
      "pistolAccuracy": 5
    }
  },
  {
    "id": "english_detective",
    "label": "Англия: сыщик",
    "description": "Интеллект +1. Проверки обнаружения врагов, добычи и ловушек +2.",
    "restriction": "Максимум HP −30. Покупка у НПЦ на 10% дороже.",
    "names": {
      "male": "Оливер",
      "female": "Элис"
    },
    "startingMoney": 0
  },
  {
    "id": "english_gentleman",
    "label": "Англия: джентльмен",
    "description": "Восприятие +1. Точность всех атак +5 п.п.",
    "restriction": "Инициатива −4. Уклонение −5 п.п.",
    "names": {
      "male": "Эдвард",
      "female": "Элеонора"
    },
    "startingMoney": 0,
    "combatStats": {
      "evasion": -5,
      "accuracy": 5
    }
  },
  {
    "id": "arab_skirmisher",
    "label": "Арабский шайтан",
    "description": "Ловкость +1. Точность ближнего оружия +5 п.п., урон ближнего +10",
    "restriction": "Интеллект −2.",
    "names": {
      "male": "Халид",
      "female": "Надия"
    },
    "startingMoney": 0,
    "combatStats": {
      "meleeAccuracy": 5
    }
  },
  {
    "id": "arab_demolitionist",
    "label": "Арабский подрывник",
    "description": "Урон всех гранат +30 до поглощения.",
    "restriction": "Граната взрывается под ногами с вероятностью 10% вместо 5%.",
    "names": {
      "male": "Самир",
      "female": "Сальма"
    },
    "startingMoney": 0
  },
  {
    "id": "afroamerican_explorer",
    "label": "Афроамериканец",
    "description": "Физическое поглощение +15. Проверки поиска добычи +1.",
    "restriction": "Интеллект -1",
    "names": {
      "male": "Ачол",
      "female": "Наоми"
    },
    "startingMoney": 0,
    "combatStats": {
      "armor": 15
    }
  },
  {
    "id": "belarus_stalwart",
    "label": "Беларусь: крепыш",
    "description": "Максимум HP +50 на старте и ещё +8 за каждый уровень после первого.",
    "restriction": "Всё лечение и отдых для него -20% эффективности",
    "names": {
      "male": "Алеша",
      "female": "Леська"
    },
    "startingMoney": 0
  },
  {
    "id": "brazil_footballer",
    "label": "Бразилия: футболист",
    "description": "В каждом бою стартовая дистанция на 1 больше. Уклонение +5 п.п.",
    "restriction": "Дистанционное оружие: −5 п.п. точности.",
    "names": {
      "male": "Рафаэл",
      "female": "Камила"
    },
    "startingMoney": 0,
    "combatStats": {
      "evasion": 5,
      "rangedAccuracy": -5
    }
  },
  {
    "id": "greek_talent",
    "label": "Греция: талант",
    "description": "Дополнительные очки выбора перка 1 при найме и 1 на 3тьем ур.",
    "restriction": "Ловкость −1. Стартовый максимум HP −15.",
    "names": {
      "male": "Никос",
      "female": "Елена"
    },
    "startingMoney": 0
  },
  {
    "id": "jewish_family",
    "label": "Еврей: заботливая семья",
    "description": "Если герой за всю вылазку ни разу не опускался ниже 2/3 доступного HP, при успехе получает 5 A + 2 A за уровень.",
    "restriction": "Максимум HP −30.",
    "names": {
      "male": "Иосиф",
      "female": "Рахель"
    },
    "startingMoney": 0
  },
  {
    "id": "jewish_merchant",
    "label": "Еврей: торговец",
    "description": "Покупка у НПЦ −10%. Продажа предметов +8%.",
    "restriction": "Точность −5 п.п.",
    "names": {
      "male": "Мойша",
      "female": "Саарэ"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": -5
    }
  },
  {
    "id": "egypt_sunwalker",
    "label": "Египет: путник",
    "description": "На поверхности проверки Восприятия и скрытности +2",
    "restriction": "В подземных локациях эти проверки −1.",
    "names": {
      "male": "Омар",
      "female": "Амина"
    },
    "startingMoney": 0
  },
  {
    "id": "india_yogi",
    "label": "Индия: йог",
    "description": "Ловкость +1. Лечение медикаментами на 20% эффективнее.",
    "restriction": "Точность −5 п.п. Урон оружия −5",
    "names": {
      "male": "Арун",
      "female": "Пурия"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": -5
    }
  },
  {
    "id": "spain_dancer",
    "label": "Испания: танцор",
    "description": "Инициатива +4. После первого полученного урона в бою уклонение +5 п.п. до конца боя.",
    "restriction": "Максимум HP −30.",
    "names": {
      "male": "Диего",
      "female": "Лусия"
    },
    "startingMoney": 0
  },
  {
    "id": "spain_gambler",
    "label": "Испания: азартный",
    "description": "Один раз за бой после промаха врага вплотную делает ответную атаку основным оружием.",
    "restriction": "Точность всех атак −5 п.п.",
    "names": {
      "male": "Хавьер",
      "female": "Кармен"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": -5
    }
  },
  {
    "id": "italy_vendetta",
    "label": "Италия: вендетта",
    "description": "Против врага, который уже ранил героя в этом бою: +10 п.п. точности и +10 урона.",
    "restriction": "Против остальных целей точность −5 п.п.",
    "names": {
      "male": "Лоренцо",
      "female": "Виттория"
    },
    "startingMoney": 0
  },
  {
    "id": "italy_quick",
    "label": "Италия: стремительный",
    "description": "Одна дополнительная атака основным оружием в первом бою на своём ходу один раз за вылазку.",
    "restriction": "Максимум HP −40. Получаемый опыт -10%",
    "names": {
      "male": "Маттео",
      "female": "Кьяра"
    },
    "startingMoney": 0,
    "experiencePenalty": 10
  },
  {
    "id": "china_endurance",
    "label": "Китай: выносливый",
    "description": "Максимум HP +40. Ловкость +1. Восприятие +1. Каждый лимит носимой расходки +2.",
    "restriction": "Сила −1 Получаемый опыт -10%",
    "names": {
      "male": "Вэй",
      "female": "Мэй"
    },
    "startingMoney": 0,
    "experiencePenalty": 10
  },
  {
    "id": "china_kungfu",
    "label": "Китай: кун-фу",
    "description": "Уклонение +10 п.п. Ближнее оружие: +7 урона.",
    "restriction": "Сила −1. Огнестрельное оружие: −5 п.п. точности.",
    "names": {
      "male": "Лян",
      "female": "Линь"
    },
    "startingMoney": 0,
    "combatStats": {
      "evasion": 10
    }
  },
  {
    "id": "korea_prepared",
    "label": "КНДР: подготовленный",
    "description": "Точность +5 п.п. Максимум HP +40. Физическое и термическое поглощение +10. Защита РАД +1",
    "restriction": "Сила −1, Получаемый опыт -10%",
    "names": {
      "male": "Чхоль",
      "female": "Ынхи"
    },
    "startingMoney": 0,
    "experiencePenalty": 10,
    "combatStats": {
      "armor": 10,
      "thermalArmor": 10,
      "radiationProtection": 1,
      "accuracy": 5
    }
  },
  {
    "id": "latin_adventurer",
    "label": "Латинос",
    "description": "Покупка −5%, продажа +5%. Проверки поиска добычи +2",
    "restriction": "Максимум HP −30. Восприятие −1.",
    "names": {
      "male": "Карлос",
      "female": "Изабель"
    },
    "startingMoney": 50
  },
  {
    "id": "mexico_musician",
    "label": "Мексика: музыкант",
    "description": "Пистолеты на дистанциях 0 и 1: +10 п.п. точности.",
    "restriction": "Другое оружие: −5 п.п. точности. Дополнительная плата за найм 80 A",
    "names": {
      "male": "Мигель",
      "female": "Долорес"
    },
    "startingMoney": 0
  },
  {
    "id": "mongolia_destroyer",
    "label": "Монгол разрушитель",
    "description": "Урон стрелкового оружия и гранат +20.",
    "restriction": "Инициатива −2. Точность −10 п.п.",
    "names": {
      "male": "Бат",
      "female": "Саруул"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": -10
    }
  },
  {
    "id": "freed_prisoner",
    "label": "Африканец пленник",
    "description": "Сила +1. Физическое и термическое поглощение +10.",
    "restriction": "Интеллект −1. Восприятие −1. Получаемый опыт -15%",
    "names": {
      "male": "Джамал",
      "female": "Аиша"
    },
    "startingMoney": 0,
    "experiencePenalty": 15,
    "combatStats": {
      "armor": 10,
      "thermalArmor": 10
    }
  },
  {
    "id": "germany_traditionalist",
    "label": "Германия: Каска",
    "description": "Крит. урон по герою снижается на 20%",
    "restriction": "Инициатива −2.",
    "names": {
      "male": "Отто",
      "female": "Грета"
    },
    "startingMoney": 0
  },
  {
    "id": "germany_engineer",
    "label": "Германия: мастер",
    "description": "Максимум HP +30. Шанс успеха Оружейного дела +7 п.п. Шанс качества Цеха и Стрелкового +5 п.п.",
    "restriction": "Денежная награда вылазок −20%. Дополнительная плата за найм 50 A.",
    "names": {
      "male": "Фридрих",
      "female": "Хильда"
    },
    "startingMoney": 0
  },
  {
    "id": "norway_berserk",
    "label": "Норвегия: берсерк",
    "description": "Каждое попадание врага по герою даёт +5 урона до конца боя, максимум +30.",
    "restriction": "Уклонение −5 п.п.",
    "names": {
      "male": "Эрик",
      "female": "Фрейя"
    },
    "startingMoney": 0,
    "combatStats": {
      "evasion": -5
    }
  },
  {
    "id": "portugal_sailor",
    "label": "Португалия: моряк",
    "description": "Сила +1. Точность любого оружия +5 п.п.",
    "restriction": "Проверки поиска добычи −2. Дополнительная плата за найм 40 A.",
    "names": {
      "male": "Тьягу",
      "female": "Инеш"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": 5
    }
  },
  {
    "id": "russian_pilgrim",
    "label": "Русский паломник",
    "description": "Максимум HP +20 и ещё +15 за уровень после первого.",
    "restriction": "Точность оружия −5 п.п., Максимум расходок уменьшается на 3.",
    "names": {
      "male": "Фёдор",
      "female": "Евдокия"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": -5
    }
  },
  {
    "id": "nigeria_tracker",
    "label": "Нигерия: следопыт",
    "description": "Сила, Ловкость и Восприятие +1. Максимум HP +40 и ещё +10 за уровень после первого. Защита РАД +2.",
    "restriction": "Интеллект −2. Точность огнестрельного оружия −10 п.п. получаемый опыт -10%",
    "names": {
      "male": "Кофе",
      "female": "Н-нека"
    },
    "startingMoney": 0,
    "experiencePenalty": 10,
    "combatStats": {
      "radiationProtection": 2
    }
  },
  {
    "id": "poland_risk",
    "label": "Польша: рисковый",
    "description": "Восприятие +1. Шанс критического попадания +5 п.п.",
    "restriction": "Интеллект −1. Шанс уронить гранату под ноги — 10%.",
    "names": {
      "male": "Петро",
      "female": "Зофья"
    },
    "startingMoney": 0
  },
  {
    "id": "indigenous_scout",
    "label": "Потомок коренных американцев: разведчик",
    "description": "Уклонение +5 п.п. Обнаружение ловушек +2. Уклонение от гранат +2 к броску.",
    "restriction": "Огнестрельное оружие: −5 п.п. точности.",
    "names": {
      "male": "Такая",
      "female": "Айяна"
    },
    "startingMoney": 0,
    "combatStats": {
      "evasion": 5
    }
  },
  {
    "id": "soviet_veteran",
    "label": "Советский ветеран",
    "description": "Первый полученный урон в каждом бою уменьшается на 15. Точность оружия +5 п.п.",
    "restriction": "Инициатива −4",
    "names": {
      "male": "Григорий",
      "female": "Зинаида"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": 5
    }
  },
  {
    "id": "yakut_hunter",
    "label": "Якутия: охотник",
    "description": "Проверки скрытности и ловушек +2. Винтовки и дробовики: +5 п.п. точности. Максимум HP +30.",
    "restriction": "Покупка у НПЦ на 10% дороже.",
    "names": {
      "male": "Айтал",
      "female": "Сардана"
    },
    "startingMoney": 0
  },
  {
    "id": "france_charmer",
    "label": "Франция: обаятельный",
    "description": "Покупка у NPC −10%. Кулдаун возвращения торговцев −20%.",
    "restriction": "Точность оружия −5 п.п.",
    "names": {
      "male": "Люк",
      "female": "Жюли"
    },
    "startingMoney": 0,
    "combatStats": {
      "accuracy": -5
    }
  },
  {
    "id": "france_marksman",
    "label": "Франция: стрелок",
    "description": "Автоматы и винтовки у него: +5 п.п. точности и +10 урона.",
    "restriction": "Пистолеты и ближнее оружие: −10 п.п. точности.",
    "names": {
      "male": "Пьер",
      "female": "Селин"
    },
    "startingMoney": 0
  },
  {
    "id": "roma_trader",
    "label": "Рома: торговец",
    "description": "Уклонение +5 п.п. Покупка −10%, продажа +10%.",
    "restriction": "Проверки поиска добычи −1. Получаемый опыт -15%",
    "names": {
      "male": "Милан",
      "female": "Рада"
    },
    "startingMoney": 0,
    "experiencePenalty": 15,
    "combatStats": {
      "evasion": 5
    }
  },
  {
    "id": "roma_finder",
    "label": "Рома: находчивый",
    "description": "Ловкость +1. После успешной боевой вылазки 20% шанс дополнительно принести один предмет из обычной добычи её локации.",
    "restriction": "Восприятие −1.",
    "names": {
      "male": "Даниэль",
      "female": "Людмила"
    },
    "startingMoney": 0
  },
  {
    "id": "swiss_precise",
    "label": "Швейцария: точный",
    "description": "Точность +5 п.п. A от успешной вылазки +10%, минимум +1 A.",
    "restriction": "Уклонение −7 п.п.",
    "names": {
      "male": "Леон",
      "female": "Урсула"
    },
    "startingMoney": 30,
    "combatStats": {
      "evasion": -7,
      "accuracy": 5
    }
  },
  {
    "id": "estonia_delayed",
    "label": "Эстония: невозмутимый",
    "description": "Первый полученный урон в каждом бою уменьшается на 25% и применяется после следующего собственного хода героя или при завершении боя.",
    "restriction": "Инициатива -10. Интеллект −1.",
    "names": {
      "male": "Март",
      "female": "Кадри"
    },
    "startingMoney": 0
  },
  {
    "id": "japan_scientist",
    "label": "Япония: учёный",
    "description": "Шанс успеха Науки +5 п.п. Одно дополнительное очко перка при найме.",
    "restriction": "Сила −1.",
    "names": {
      "male": "Кэндзо",
      "female": "Юки"
    },
    "startingMoney": 0
  },
  {
    "id": "japan_samurai",
    "label": "Япония: самурай",
    "description": "Уклонение +5 п.п. Ближнее оружие: +20 урона.",
    "restriction": "Огнестрельное оружие: −10 п.п. точности.",
    "names": {
      "male": "Харуто",
      "female": "Акико"
    },
    "startingMoney": 0,
    "combatStats": {
      "evasion": 5
    }
  },
  {
    "id": "japan_ninja",
    "label": "Япония: ниндзя",
    "description": "Уклонение вплотную +10 п.п. Проверки скрытности +2. Первая атака вплотную в каждом бою: +10–40 урона.",
    "restriction": "Огнестрельное оружие: −10 п.п. точности. Получаемый опыт -10%",
    "names": {
      "male": "Рэн",
      "female": "Хана"
    },
    "startingMoney": 0,
    "experiencePenalty": 10
  },
  {
    "id": "armenia_connected",
    "label": "Армения: знакомый всем",
    "description": "Отношение торговцев растёт в 2 раза быстрее, торговцы получают +20% опыта",
    "restriction": "Уклонение −5 п.п.",
    "names": {
      "male": "Арам",
      "female": "Анаит"
    },
    "startingMoney": 0,
    "combatStats": {
      "evasion": -5
    }
  },
  {
    "id": "chechen_wrestler",
    "label": "Чечня: борец",
    "description": "Сила +1. Ловкость +1. Точность ближнего оружия +5 п.п. Первое попадание вплотную в каждом бою заменяется броском с прогиба: 20–60 + Сила × 10 урона. Цель пропускает следующий ход.",
    "restriction": "Интеллект −1. Восприятие −1. получаемый опыт -10%",
    "names": {
      "male": "Аслан",
      "female": "Мадина"
    },
    "startingMoney": 0,
    "experiencePenalty": 10,
    "combatStats": {
      "meleeAccuracy": 5
    }
  },
  {
    "id": "kabarda_negotiator",
    "label": "Кабардин: переговорщик",
    "description": "Покупка у НПЦ −10%, продажа у НПЦ +10%",
    "restriction": "Проверки обнаружения ловушек −2.",
    "names": {
      "male": "Тимур",
      "female": "Зарина"
    },
    "startingMoney": 0
  }
];
