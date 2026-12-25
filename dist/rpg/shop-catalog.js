const craftingSupplies = {
  medicine: { id: "medicineSupplies", title: "Расходники медицины" },
  science: { id: "scienceSupplies", title: "Расходники науки" },
  gunsmithing: { id: "gunsmithingSupplies", title: "Расходники оружейного дела" },
  engineering: { id: "engineeringSupplies", title: "Расходники инженерии" }
};

const throwingWeaponDrafts = [
  {
    "id": "tabletopThrow38",
    "title": "Метательный нож",
    "damage": "д6",
    "piercing": "3",
    "weight": "0,5",
    "range": "3",
    "tabletopPrice": "$100",
    "notes": "метательное / можно использовать в ближнем бою - как нож (урон: д6)",
    "sourceRow": 38
  },
  {
    "id": "tabletopThrow46",
    "title": "Метательный топор Hurlbat",
    "damage": "2д8+3",
    "piercing": "5",
    "weight": "1",
    "range": "3",
    "tabletopPrice": "400",
    "notes": "Треб. метат 5. наносит крит на 18-20. треб силу +3 ( в ближнем ломается с 50%)",
    "sourceRow": 46
  },
  {
    "id": "tabletopThrow48",
    "title": "Стальной бумеранг",
    "damage": "2д12",
    "piercing": "5",
    "weight": "1",
    "range": "4",
    "tabletopPrice": "500",
    "notes": "треб. метательное 6 (или Ат -4) (возвращается в след. ход на промахе)",
    "sourceRow": 48
  },
  {
    "id": "tabletopThrow51",
    "title": "Профессиональный метательный нож",
    "damage": "2д10",
    "piercing": "7",
    "weight": "0,3",
    "range": "3",
    "tabletopPrice": "800",
    "notes": "треб. метательное 6, можно метать за мув",
    "sourceRow": 51
  },
  {
    "id": "tabletopThrow52",
    "title": "Метательный топор «Томагавк»",
    "damage": "2д12+2",
    "piercing": "6",
    "weight": "1",
    "range": "3",
    "tabletopPrice": "850",
    "notes": "треб. метательное 7, в ближнем бою ломается на 1-5 (25%)",
    "sourceRow": 52
  }
];

const shopCatalog = {
  "melee": [
    {
      "id": "knife",
      "shopChance": 0.2,
      "title": "Нож",
      "price": 50,
      "stack": false,
      "icon": "M3 22l6-6m-4 2 3 3m-1-8 4 4L20 3l-1 8-8 6-4-4Z",
      "description": "Простой стальной нож. Физический урон 10–40, плюс Сила × 10 владельца.",
      "hex": {
        "min": 10,
        "max": 40,
        "reach": 1,
        "strengthMultiplier": 0,
        "range": 1,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "combatStats": {
        "combat": "melee"
      }
    },
    {
      "id": "kaBar",
      "shopChance": 0.6,
      "title": "Нож «Ка-Бар»",
      "price": 100,
      "stack": false,
      "icon": "M3 22l6-6m-4 2 3 3m-1-8 5 5m-2-3L20 3v7l-7 7-3-2Zm4-5 3 1m-6 2 3 1",
      "description": "Боевой Нож. Физический урон 10–60 + Сила × 10.",
      "hex": {
        "min": 10,
        "max": 60,
        "reach": 1,
        "strengthMultiplier": 0,
        "range": 1,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "combatStats": {
        "combat": "melee"
      }
    },
    {
      "id": "crowbar",
      "shopChance": 0.4,
      "title": "Монтировка",
      "price": 140,
      "stack": false,
      "icon": "M4 21 17 8V3l3-2 2 2-2 3-2 1M2 19l4 3",
      "description": "Тяжелая, взлом силой +2, Физ. урон 0–80 + Сила × 10.",
      "hex": {
        "min": 0,
        "max": 80,
        "reach": 1,
        "mainOnly": true,
        "strengthMultiplier": 0,
        "range": 1,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "combatStats": {
        "combat": "melee"
      }
    },
    {
      "id": "clawKnuckles",
      "shopChance": 0.4,
      "title": "Когтистый кастет",
      "price": 300,
      "stack": false,
      "icon": "M3 9a2 2 0 0 1 4 0 2 2 0 0 1 4 0 2 2 0 0 1 4 0 2 2 0 0 1 4 0v7H3V9Zm3-3V2m5 4V1m5 5V2m-9 14v5h8v-5",
      "description": "Ударь стража его же клыками ) Физ.урон 30–100 + Сила × 10.",
      "hex": {
        "min": 30,
        "max": 100,
        "reach": 1,
        "strengthMultiplier": 0,
        "range": 1,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "combatStats": {
        "combat": "melee"
      }
    },
    {
      "id": "machete",
      "title": "Мачете",
      "price": 500,
      "stack": false,
      "icon": "M3 21l4-4m-3 1 2 2m1-5L18 2l3 2-4 10-7 4-3-3Z",
      "description": "В целом рубит всё что попадётся. Физ урон 20-110 + Сила х10",
      "hex": {
        "min": 20,
        "max": 110,
        "reach": 1,
        "strengthMultiplier": 0,
        "range": 1,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "combatStats": {
        "combat": "melee"
      }
    },
    {
      "id": "awl",
      "shopChance": 0.35,
      "title": "Шило",
      "price": 900,
      "stack": false,
      "icon": "M4 21l5-5m-3 2 2 2m0-7 4 4m-2-2L21 2 10 15Z",
      "description": "Попробуй спрятать в мешке ) Физ. урон 10–80 + Сила × 10. Игнорирует защиту цели.",
      "hex": {
        "min": 10,
        "max": 80,
        "reach": 1,
        "strengthMultiplier": 0,
        "range": 1,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": true
      },
      "combatStats": {
        "combat": "melee"
      }
    },
    {
      "id": "butcherCleaver",
      "title": "Тесак Мясника",
      "price": 1000,
      "stack": false,
      "icon": "M3 21l5-5m-3 2 2 2m0-7L17 3l5 5-10 10-5-5Zm10-7 2 2",
      "description": "Редкое оружие ближнего боя. Физический урон 40–120 + Сила × 10. −5 п.п. точности.",
      "hex": {
        "min": 40,
        "max": 120,
        "reach": 1,
        "strengthMultiplier": 0,
        "range": 1,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": -5,
        "flame": false,
        "piercing": false
      },
      "combatStats": {
        "accuracyBonus": -5,
        "combat": "melee"
      }
    }
  ],
  "pistols": [
    {
      "id": "pistol",
      "shopChance": 0.4,
      "title": "Пистолет ТТ",
      "price": 400,
      "stack": false,
      "icon": "M3 6h17v6H10l-2 8H3l2-8H3V6ZM10 12h5l-1 4H9M17 6V4M5 9h12",
      "ammo": "Пистолетные патроны 7,62 ТТ",
      "description": "Их быстро разбирают...  Физ. урон 20–80.",
      "hex": {
        "min": 20,
        "max": 80,
        "reach": 2,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 8,
        "types": [
          "ttAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "pistol",
        "combat": "ranged"
      }
    },
    {
      "id": "ashot",
      "shopChance": 0.6,
      "title": "АШОТ",
      "price": 300,
      "stack": false,
      "icon": "M3 8h15v5H9l-2 7H2l2-7H3V8Zm12 0V6h5v7h-5m-6 0h4v4H8",
      "ammo": "Дробь 12 калибра",
      "description": "Пистолет однозарядный. 12кал. Физ.урон 20–160. ",
      "hex": {
        "min": 20,
        "max": 160,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 2,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 1,
        "types": [
          "shotgunAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "pistol",
        "combat": "ranged"
      }
    },
    {
      "id": "mr73",
      "title": "Револьвер MR-73",
      "price": 1100,
      "stack": false,
      "icon": "M2 7h8l2-2h5v3h6v3h-7l-3 3H9l-2 7H2l2-9H2V7Zm7 1h5v5H9V8Z",
      "ammo": "Пистолетные патроны 9 мм",
      "description": "Револьвер Манурхин. Физ.урон 30–130. 6 патронов 9мм",
      "hex": {
        "min": 30,
        "max": 130,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 2,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 6,
        "types": [
          "pistolAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "pistol",
        "combat": "ranged"
      }
    },
    {
      "id": "brenTen",
      "title": "Bren Ten",
      "price": 3000,
      "stack": false,
      "icon": "M2 7h19v5H10l-2 9H2l3-9H2V7Zm12 0V4h5v3m-9 5h5v5H9",
      "ammo": "Пистолетные патроны 9 мм",
      "description": "Урон 30–170. Дистанция 0–2.",
      "hex": {
        "min": 30,
        "max": 170,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 10,
        "types": [
          "pistolAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "pistol",
        "combat": "ranged"
      }
    },
    {
      "id": "fiveSeven",
      "title": "FN Five Seven",
      "price": 4000,
      "stack": false,
      "icon": "M2 6h20v6H11l-2 8H3l2-8H2V6Zm4 3h12m-7 3h5l-1 4h-5",
      "ammo": "Пистолетные патроны 9 мм",
      "description": "Урон 40–190. Дистанция 0–2.",
      "hex": {
        "min": 40,
        "max": 190,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 5,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 20,
        "types": [
          "pistolAmmo"
        ]
      },
      "combatStats": {
        "accuracyBonus": 5,
        "weaponClass": "pistol",
        "combat": "ranged"
      }
    }
  ],
  "light": [
    {
      "id": "oldShotgun",
      "shopChance": 0.3,
      "title": "Старое ружьё",
      "price": 600,
      "stack": false,
      "icon": "M1 14l5-4h17m-17 2h17M6 12l-2 6H1v-4m8-2v4h3v-4",
      "ammo": "Дробь 12 калибра",
      "description": "Дробовик 2 патрона, возможен дуплет. Физ.урон 20–120, Ход на перезарядку.",
      "hex": {
        "min": 20,
        "max": 120,
        "reach": 6,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 2,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 2,
        "fullTurn": true,
        "types": [
          "shotgunAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "shotgun",
        "combat": "ranged"
      }
    },
    {
      "id": "homemadeRifle",
      "shopChance": 0.4,
      "title": "Самодельная винтовка",
      "price": 800,
      "stack": false,
      "icon": "M1 14l5-4h7V8h10v3H13l-2 2H6l-2 5H1v-4Zm6-4 2 3m1-3 2 3",
      "ammo": "Винтовочные патроны 7,62",
      "description": "Однозарядное. Урон 40–140. Перезарядка каждый второй ход",
      "hex": {
        "min": 40,
        "max": 140,
        "reach": 2,
        "strengthMultiplier": 0,
        "range": 4,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 1,
        "types": [
          "rifleAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "rifle",
        "combat": "ranged"
      }
    },
    {
      "id": "bastard",
      "title": "Бастард ПП",
      "price": 500,
      "stack": false,
      "icon": "M1 10h4V7h12v6H5l-4 5v-8Zm7 3v7h3v-7m6-5h6v3h-6M6 8v4",
      "ammo": "Пистолетные патроны 9 мм",
      "description": "Очередь из трёх выстрелов. У каждого своя проверка попадания со штрафом −20 п.п. и отдельный расчёт физического урона.",
      "hex": {
        "min": 20,
        "max": 80,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 3,
        "fullBurst": true,
        "shotPenalty": 20,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 30,
        "types": [
          "pistolAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "automatic",
        "combat": "ranged"
      }
    },
    {
      "id": "sawedOff",
      "title": "Обрез",
      "price": 1000,
      "stack": false,
      "icon": "M2 12l4-3h13v3H7l-3 6H1v-4m6-5v3m3-2h9M9 12v3h3v-3",
      "ammo": "Дробь 12 калибра",
      "description": "Дробовик. 40–140 физического урона. Дуплет со штрафом −10 п.п. точности, два броска урона.",
      "hex": {
        "min": 40,
        "max": 140,
        "reach": 2,
        "strengthMultiplier": 0,
        "range": 2,
        "shots": 2,
        "fullBurst": false,
        "shotPenalty": 10,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 2,
        "types": [
          "shotgunAmmo",
          "fineShot"
        ]
      },
      "combatStats": {
        "weaponClass": "shotgun",
        "combat": "ranged"
      }
    },
    {
      "id": "browning",
      "title": "Браунинг",
      "price": 1200,
      "stack": false,
      "icon": "M1 14l5-4h17m-17 3h17M6 13l-2 5H1v-4m7-1v4h4v-4m2-3v3",
      "ammo": "Дробь 12 калибра",
      "description": "Дробовик. 30–130 физического урона, магазин на 5 патронов 12 калибра.",
      "hex": {
        "min": 30,
        "max": 130,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 5,
        "types": [
          "shotgunAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "shotgun",
        "combat": "ranged"
      },
      "shopChance": 0.4
    },
    {
      "id": "mosin",
      "title": "Винтовка Мосина",
      "price": 900,
      "stack": false,
      "icon": "M1 14l5-4h13l3-2m-16 4h13l4-2M6 12l-2 6H1v-4m9-2v4h3v-4m3-6v4",
      "ammo": "Винтовочные патроны 7,62",
      "description": "Пробивающий выстрел. 40–160 физического урона и +5 п.п. точности. Перезарядка за перемещение. Удар штыком вплотную за основное действие или перемещение: 10–60 + Сила × 10, навык «Ближний бой».",
      "hex": {
        "min": 40,
        "max": 160,
        "reach": 6,
        "strengthMultiplier": 0,
        "range": 5,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 5,
        "flame": false,
        "piercing": true
      },
      "loading": {
        "capacity": 5,
        "types": [
          "rifleAmmo"
        ],
        "usesMovement": true
      },
      "combatStats": {
        "weaponClass": "rifle",
        "combat": "ranged"
      },
      "shopChance": 0.3,
      "rarity": "rare",
      "bayonet": {
        "min": 10,
        "max": 60,
        "reach": 1,
        "range": 1,
        "strengthMultiplier": 10
      }
    },
    {
      "id": "ak74",
      "title": "АК74",
      "price": 1000,
      "stack": false,
      "icon": "M1 10h6l2-3h8V5h3v3h3v3H13l-1 4 3 6h-4l-2-6 1-4H7l-4 5H1v-6Zm9-6h6m-1 3v4m3-3v3m-7 5h3",
      "ammo": "Автоматные патроны 5,45",
      "description": "Очередь из трёх выстрелов, −20 п.п. точности. Вплотную +5 п.п. точности.",
      "hex": {
        "min": 30,
        "max": 120,
        "reach": 6,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 3,
        "fullBurst": true,
        "shotPenalty": 20,
        "accuracy": 0,
        "flame": false,
        "piercing": false,
        "closeAccuracy": 5
      },
      "loading": {
        "capacity": 30,
        "types": [
          "akAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "automatic",
        "combat": "ranged"
      }
    },
    {
      "id": "slugShotgun",
      "title": "Убойник",
      "price": 1500,
      "stack": false,
      "icon": "M1 14l5-4h17v3H7l-3 5H1v-4m8-1v4h3v-4m3-3v3m2-3v3m2-3v3",
      "ammo": "Дробь 12 калибра",
      "description": "Дробовик. 30–170 физического урона. Дистанция 0–3, один выстрел за ход.",
      "hex": {
        "min": 30,
        "max": 170,
        "reach": 6,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 5,
        "types": [
          "shotgunAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "shotgun",
        "combat": "ranged"
      }
    },
    {
      "id": "ak47",
      "title": "АК47",
      "price": 2000,
      "stack": false,
      "icon": "M1 10h5l3-3h8V5h3v3h3v3H13l-1 3 4 4-2 3-5-5 1-5H7l-4 5H1v-6Zm7-3h8m-5 7 4 4m-1-9h9",
      "ammo": "Винтовочные патроны 7,62",
      "description": "Уникальный автомат. Одиночный выстрел или очередь по три со штрафом −20 п.п. точности. 20–110 физического урона, игнорирует защиту цели.",
      "hex": {
        "min": 20,
        "max": 110,
        "reach": 6,
        "strengthMultiplier": 0,
        "range": 4,
        "shots": 3,
        "fullBurst": true,
        "shotPenalty": 20,
        "accuracy": 0,
        "flame": false,
        "piercing": true
      },
      "loading": {
        "capacity": 30,
        "types": [
          "rifleAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "automatic",
        "combat": "ranged"
      },
      "shopChance": 0.15,
      "rarity": "unique"
    },
    {
      "id": "nailGun",
      "title": "Гвоздемёт",
      "price": 2000,
      "stack": false,
      "icon": "M3 6h13v3h6v4h-9l-2 7H5l1-7H3V6Zm10 7h6v7h-6v-7M7 6V3h5v3",
      "ammo": "Гвозди для гвоздемёта",
      "description": "30–160 физического урона, дистанция 0–2. Очередь из 3 выстрелов, каждый со штрафом −20 п.п. точности.",
      "hex": {
        "min": 30,
        "max": 160,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 3,
        "fullBurst": true,
        "shotPenalty": 20,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 30,
        "types": [
          "nails"
        ]
      },
      "combatStats": {
        "weaponClass": "automatic",
        "combat": "ranged"
      }
    },
    {
      "id": "ppsh",
      "title": "ПП Шпагина",
      "price": 2500,
      "stack": false,
      "icon": "M1 9l5 2h11l2-3h4v4h-7l-3 2H7l-6 4V9Zm9 5a3 3 0 1 0 6 0 3 3 0 0 0-6 0M18 8v4",
      "ammo": "Пистолетные патроны 7,62 ТТ",
      "description": "10–110 физического урона, дистанция 0–1. Очередь из 10 выстрелов, каждый со штрафом −25 п.п. точности. Шанс заклинить в начале хода — 10%.",
      "hex": {
        "min": 10,
        "max": 110,
        "reach": 2,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 10,
        "fullBurst": true,
        "shotPenalty": 25,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 71,
        "types": [
          "ttAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "automatic",
        "combat": "ranged"
      }
    },
    {
      "id": "remington",
      "title": "Remington",
      "price": 3600,
      "stack": false,
      "icon": "M1 14l5-4h17m-17 3h14M6 13l-2 5H1v-4m8-1v4h3v-4M10 6h8m-6 0v4m4-4v4",
      "ammo": "Винтовочные патроны 7,62",
      "description": "Урон 40–210. Дистанция 0–3.",
      "hex": {
        "min": 40,
        "max": 210,
        "reach": 6,
        "strengthMultiplier": 0,
        "range": 5,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 5,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 5,
        "types": [
          "rifleAmmo"
        ]
      },
      "combatStats": {
        "accuracyBonus": 5,
        "weaponClass": "rifle",
        "combat": "ranged"
      }
    },
    {
      "id": "saiga20k",
      "title": "Сайга 20К",
      "price": 4000,
      "stack": false,
      "icon": "M1 9l5 2h11V8h6v4h-6l-3 2H7l-5 4V9Zm8 5-1 6h3l2-6m2-1h4v7h-4v-7",
      "ammo": "Дробь 12 калибра",
      "description": "Урон 40–200. Дистанция 0–2.",
      "hex": {
        "min": 40,
        "max": 200,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 4,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 5,
        "types": [
          "shotgunAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "shotgun",
        "combat": "ranged"
      }
    },
    {
      "id": "zauerM",
      "title": "ZauerM",
      "price": 4000,
      "stack": false,
      "icon": "M2 11h5l3-3h13v4H12l-2 9H6l2-9H6l-4 5v-6Zm9-3v4m1-2h11M8 14h4",
      "ammo": "Дробь 12 калибра",
      "description": "Урон 20–200. Дистанция 0–2.",
      "hex": {
        "min": 20,
        "max": 200,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 2,
        "fullBurst": false,
        "shotPenalty": 10,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 2,
        "types": [
          "shotgunAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "shotgun",
        "combat": "ranged"
      }
    }
  ],
  "throwing": [
    {
      "id": "handCrossbow",
      "title": "Ручной арбалет",
      "price": 1200,
      "stack": false,
      "icon": "M2 16l5-4h10l5-3M8 4l5 3 4 5-1 7m-8-15 8 15M7 12l-3 7H1v-3",
      "ammo": "Арбалетные болты",
      "description": "Метательное. Физический урон 20–120 + Сила × 5. Магазин на 3 болта. Зарядить болты — действие перемещения.",
      "hex": {
        "min": 20,
        "max": 120,
        "reach": 4,
        "strengthMultiplier": 5,
        "range": 3,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 3,
        "types": [
          "crossbowBolts"
        ],
        "usesMovement": true
      },
      "combatStats": {
        "weaponClass": "crossbow",
        "combat": "ranged"
      }
    }
  ],
  "heavy": [
    {
      "id": "rpk",
      "title": "РПК",
      "price": 1250,
      "stack": false,
      "icon": "M1 9l5 2h10l2-3h5v4h-6l-3 2H7l-6 4V9Zm9 5-1 6h3l2-6m5-2-2 8m2-8 3 8",
      "ammo": "Автоматные патроны 5,45",
      "description": "Урон 20–120. Дистанция 0–3.",
      "hex": {
        "min": 20,
        "max": 120,
        "reach": 6,
        "strengthMultiplier": 0,
        "range": 4,
        "shots": 10,
        "fullBurst": true,
        "shotPenalty": 30,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 100,
        "types": [
          "akAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "heavy",
        "combat": "ranged"
      }
    },
    {
      "id": "velocipedel",
      "title": "Велосипедель",
      "price": 1400,
      "stack": false,
      "icon": "M2 11l4-3h7l2-2h8v4h-7l-2 2H7l-3 4H1v-4ZM17 6V4h5v2M7 12l-1 4h3l1-4M16 13v-1m0 10v-1m4-4h1m-10 0h1m1-3-1-1m7 7 1 1m-1-7 1-1m-7 7-1 1M20 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-3 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z",
      "ammo": "Дробь 12 калибра",
      "description": "Тяжёлый дробовик. Очередь из 6 выстрелов на дистанциях 0–2, −30 п.п. точности. Каждый выстрел расходует один патрон.",
      "hex": {
        "min": 20,
        "max": 140,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 6,
        "fullBurst": true,
        "shotPenalty": 30,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 60,
        "types": [
          "shotgunAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "heavy",
        "combat": "ranged"
      }
    },
    {
      "id": "abzats",
      "title": "Абзац",
      "price": 2920,
      "stack": false,
      "icon": "M1 9h5V7h13v3h4v3h-4v2H6l-2 4H1V9Zm7 6v5h3v-5m2 0h6v6h-6v-6M8 10h8",
      "ammo": "Дробь 12 калибра",
      "description": "Тяжёлый дробомёт. Урон 30–220 за попадание, очередь из 5 выстрелов со штрафом точности −25 п.п. Дистанции 0–2. Каждый выстрел расходует заранее заряженный патрон стоимостью 1 А. Поддерживает улучшения для дробовиков.",
      "hex": {
        "min": 30,
        "max": 220,
        "reach": 4,
        "strengthMultiplier": 0,
        "range": 3,
        "shots": 5,
        "fullBurst": true,
        "shotPenalty": 25,
        "accuracy": 0,
        "flame": false,
        "piercing": false
      },
      "loading": {
        "capacity": 20,
        "types": [
          "shotgunAmmo"
        ]
      },
      "combatStats": {
        "weaponClass": "heavy",
        "combat": "ranged"
      }
    },
    {
      "id": "rox",
      "title": "РОКС2",
      "price": 4000,
      "stack": false,
      "icon": "M2 8h3v13H2V8Zm4 0h3v13H6V8Zm3 10c4 0 0-9 5-9h5v3h-5l-2 8m7-10h3m-2-4 2 2-2 2",
      "ammo": "Топливо для огнемёта",
      "description": "Урон 120–320. Дистанция 0–1.",
      "hex": {
        "min": 120,
        "max": 320,
        "reach": 2,
        "strengthMultiplier": 0,
        "range": 7,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": true,
        "piercing": false
      },
      "loading": {
        "capacity": 6,
        "types": [
          "flamerFuel"
        ]
      },
      "combatStats": {
        "weaponClass": "heavy",
        "combat": "ranged"
      }
    }
  ],
  "armor": [
    {
      "id": "jacket",
      "title": "Старая куртка",
      "price": 100,
      "stack": false,
      "icon": "M8 3 3 8v7l3-1v7h12v-7l3 1V8l-5-5-4 4-4-4ZM12 7v14M6 12l3 2m6 3 3-2",
      "description": "Поношенная кожа ещё держит удар. Поглощает 7 физического урона.",
      "armorClass": "light",
      "combatStats": {
        "armor": 7
      }
    },
    {
      "id": "qualityJacket",
      "title": "Кожанка",
      "price": 220,
      "stack": false,
      "icon": "M8 3 3 8v6l3-1v8h12v-8l3 1V8l-5-5-4 4-4-4ZM8 3l1 7 3-3 3 3 1-7M12 10v11",
      "description": "Поглощает 14 физического и 10 термического урона.",
      "armorClass": "light",
      "combatStats": {
        "armor": 14,
        "thermalArmor": 10
      }
    },
    {
      "id": "heavyStarterArmor",
      "title": "Средняя броня Тяжа",
      "price": 250,
      "stack": false,
      "icon": "M7 3h3v4h4V3h3v5l3 3-2 10H6L4 11l3-3V3ZM8 11h8v7H8Z",
      "description": "Физическое поглощение — 45.",
      "armorClass": "medium",
      "combatStats": {
        "armor": 45,
        "thermalArmor": 0,
        "evasionBonusCap": 40,
        "accuracyPenalty": 5
      }
    },
    {
      "id": "hideArmor",
      "title": "Доспех Шкура",
      "price": 400,
      "stack": false,
      "icon": "M8 3 3 8l1 7 3-2-1 7 3 1 3-2 3 2 3-1-1-7 3 2 1-7-5-5-4 4-4-4ZM9 8l2 2m2 3 2 2",
      "description": "Поглощает 20 физического и 20 термического урона. Защита от РАД +1.",
      "armorClass": "light",
      "combatStats": {
        "armor": 20,
        "thermalArmor": 20,
        "radiationProtection": 1
      }
    },
    {
      "id": "ghoulJacket",
      "title": "Куртка из Упыря",
      "price": 800,
      "stack": false,
      "icon": "M8 3 3 8v7l3-1v7h12v-7l3 1V8l-5-5-4 4-4-4ZM8 11l2-2 2 2 2-2 2 2M9 15l3 2 3-2",
      "description": "Редкая броня. Поглощает 40 физического и 10 термического урона. +5 п.п. к точности атак оружием ближнего боя.",
      "armorClass": "light",
      "combatStats": {
        "armor": 40,
        "thermalArmor": 10
      }
    },
    {
      "id": "shieldUni",
      "title": "Shield Uni",
      "price": 800,
      "stack": false,
      "icon": "M7 3h3v4h4V3h3v5l3 3-2 10H6L4 11l3-3V3ZM8 10h8v6l-4 3-4-3v-6Z",
      "description": "Средний бронежилет. Поглощает 50 физического и 20 термического урона. −5 п.п. точности, задания на 10% дольше. Прибавки уклонения сверх базы ограничены 40 п.п.; рикошет +5% отдельно.",
      "armorClass": "medium",
      "combatStats": {
        "armor": 50,
        "thermalArmor": 20,
        "evasionBonusCap": 40,
        "accuracyPenalty": 5
      }
    },
    {
      "id": "pilotJacket",
      "title": "Куртка пилота",
      "price": 900,
      "stack": false,
      "icon": "M8 3h8l5 5v8l-4-2v8H7v-8l-4 2V8l5-5Zm0 0 1 6 3-3 3 3 1-6M12 6v16m-4-7h3m2 0h3m-9 5h10",
      "description": "Редкая лёгкая броня. Поглощает 30 физического и 30 термического урона. −5 п.п. точности.",
      "armorClass": "light",
      "combatStats": {
        "armor": 30,
        "thermalArmor": 30,
        "accuracyPenalty": 5
      }
    },
    {
      "id": "kazakVest",
      "title": "Бронежилет Казак",
      "price": 1050,
      "stack": false,
      "icon": "M7 3h3v4h4V3h3v5l3 3-2 10H6L4 11l3-3V3ZM8 10h8v9H8Zm-1 4h10",
      "description": "Поглощает 45 физического и 25 термического урона. −5 п.п. точности с любым оружием.",
      "armorClass": "light",
      "combatStats": {
        "armor": 45,
        "thermalArmor": 25,
        "accuracyPenalty": 5
      }
    },
    {
      "id": "metalMediumArmor",
      "title": "Средний металлический доспех",
      "price": 1300,
      "stack": false,
      "icon": "M7 2h3v5h4V2h3l4 5-3 4v11H6V11L3 7l4-5Zm1 9 4 2 4-2v7l-4 3-4-3v-7m4 2v8",
      "description": "Средняя броня. Поглощает 60 физического и 10 термического урона. −5 п.п. точности, прохождение локаций на 10% дольше, рикошет 5%. Прибавки к уклонению сверх базы ограничены 40 п.п.",
      "armorClass": "medium",
      "combatStats": {
        "armor": 60,
        "thermalArmor": 10,
        "evasionBonusCap": 40,
        "accuracyPenalty": 5
      }
    },
    {
      "id": "heavyVest",
      "title": "Тяжёлый бронежилет",
      "price": 1800,
      "stack": false,
      "icon": "M8 2h8v4l5 2 1 7-4-1v8H6v-8l-4 1 1-7 5-2V2ZM8 9h8v8H8Zm-2 11h12",
      "description": "Тяжёлая броня. Поглощает 70 физического и 20 термического урона. −10 п.п. точности, задания на 20% дольше. Прибавки уклонения сверх базы ограничены 25 п.п.; рикошет +10% отдельно.",
      "armorClass": "heavy",
      "combatStats": {
        "armor": 70,
        "thermalArmor": 20,
        "evasionBonusCap": 25,
        "accuracyPenalty": 10
      }
    },
    {
      "id": "plasticGuardArmor",
      "title": "Страж 3 (пластик)",
      "price": 2000,
      "stack": false,
      "icon": "M7 3h3v4h4V3h3v5l3 3-2 10H6L4 11l3-3V3ZM8 10h8m-8 4h8m-8 4h8",
      "description": "Физическое поглощение — 70.",
      "armorClass": "medium",
      "combatStats": {
        "armor": 70,
        "thermalArmor": 30,
        "evasionBonusCap": 40
      }
    },
    {
      "id": "chitinArmor",
      "title": "Броня из хитина",
      "price": 2500,
      "stack": false,
      "icon": "M8 3 4 7l-1 7 4-1v8h10v-8l4 1-1-7-4-4-4 3-4-3ZM7 9l5 3 5-3m-10 5 5 3 5-3m-5-8v15",
      "description": "Редкая лёгкая броня. Поглощает 60 физического и 30 термического урона. −5 п.п. точности, рикошет 5%.",
      "armorClass": "light",
      "combatStats": {
        "armor": 60,
        "thermalArmor": 30,
        "accuracyPenalty": 5
      }
    },
    {
      "id": "workshopHeavyArmor",
      "title": "Тяжёлая броня ЦЕХ",
      "price": 3500,
      "stack": false,
      "icon": "M6 2h4v4h4V2h4l5 5-4 5-1-2v12H6V10l-1 2-4-5 5-5Zm2 8h8v10H8V10m0 5h8M4 6h3m10 0h3m-14 16h12",
      "description": "Тяжёлая броня. Поглощает 80 физического и 20 термического урона. Рикошет 10%. −10 п.п. точности. Задания длятся на 20% дольше. Прибавки к уклонению сверх базы ограничены 25 п.п.",
      "armorClass": "heavy",
      "combatStats": {
        "armor": 80,
        "thermalArmor": 20,
        "evasionBonusCap": 25,
        "accuracyPenalty": 10
      }
    },
    {
      "id": "airForceJacket",
      "title": "Жёлтая куртка ВВС",
      "price": 4000,
      "stack": false,
      "icon": "M8 3l4 4 4-4 5 5v8l-4-2v8H7v-8l-4 2V8l5-5Zm0 0v7l4-3 4 3V3m-4 4v15m3-10 2-1 2 1-2 2-2-2",
      "description": "Физическое поглощение — 65.",
      "armorClass": "light",
      "combatStats": {
        "armor": 65,
        "thermalArmor": 40,
        "evasionBonus": 5
      }
    }
  ],
  "helmets": [
    {
      id: "craftedHelmet", title: "Самодельный шлем", craftOnly: true, stack: false,
      icon: "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      combatStats: {headArmor: 30}, description: "Лёгкий шлем. Защита головы — 30."
    },
    {
      "id": "tabletopHelmet44",
      "title": "Самодельный шлем (пробковый)",
      "price": 100,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 20 },
      "description": "Защита головы — 20. Вес — 1 кг. Тип — лёгкий."
    },
    {
      "id": "tabletopHelmet45",
      "title": "Каска армейская обр. 60х годов",
      "price": 200,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 30 },
      "description": "Защита головы — 30. Вес — 1 кг. Тип — лёгкий."
    },
    {
      "id": "tabletopHelmet46",
      "title": "Каска PAB FIRE (пожарного)",
      "price": 500,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 30, "thermalArmor": 10 },
      "description": "Защита головы — 30. Вес — 1 кг. Тип — лёгкий. Термозащита +10."
    },
    {
      "id": "tabletopHelmet47",
      "title": "Каска инженерная",
      "price": 500,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 30, "thermalArmor": 10 },
      "description": "Защита головы — 30. Вес — 1 кг. Тип — лёгкий. Термозащита +10."
    },
    {
      "id": "tabletopHelmet48",
      "title": "Шлем полицейского США",
      "price": 600,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 40 },
      "description": "Защита головы — 40. Вес — 1 кг. Тип — лёгкий."
    },
    {
      "id": "tabletopHelmet49",
      "title": "Каска Универсал",
      "price": 1200,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 40, "thermalArmor": 10 },
      "description": "Защита головы — 40. Вес — 1 кг. Тип — лёгкий. Термозащита +10."
    },
    {
      "id": "tabletopHelmet50",
      "title": "Каска армейская СШ-68М",
      "price": 1000,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 50 },
      "description": "Защита головы — 50. Вес — 1 кг. Тип — лёгкий."
    },
    {
      "id": "tabletopHelmet51",
      "title": "Шлем 3Ш-1 (со стеклом)",
      "price": 1600,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 60 },
      "description": "Защита головы — 60. Вес — 2 кг. Тип — средний."
    },
    {
      "id": "tabletopHelmet52",
      "title": "Шлем с защитными очками",
      "price": 2200,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 60, "thermalArmor": 10 },
      "description": "Защита головы — 60. Вес — 2 кг. Тип — средний. Термозащита +10."
    },
    {
      "id": "tabletopHelmet53",
      "title": "БЗШ, бронешлем",
      "price": 2800,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 70 },
      "description": "Защита головы — 70. Вес — 2 кг. Тип — средний."
    },
    {
      "id": "tabletopHelmet54",
      "title": "Каска спец. войск",
      "price": 4400,
      "stack": false,
      "icon": "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3 0v4h5l4-4M3 16h18",
      "combatStats": { "headArmor": 80 },
      "description": "Защита головы — 80. Вес — 2 кг. Тип — средний."
    }
  ],
  "gear": [
    { id: "caravanCrate", title: "Ящик каравана", stack: true, craftOnly: true,
      icon: "M4 7h16v13H4zM4 11h16M9 7V4h6v3", description: "Закрытый ящик с товарами каравана." },
    { id: "gasMaskFilter", title: "Фильтр для противогаза", price: 200, stack: true, bulk: true,
      marketGroup: "filters", stationOnly: true, icon: "M5 8h14v12H5zM8 11v6m4-6v6m4-6v6",
      description: "Пополняет запас фильтров героя." },
    {
      id: "sampleContainer", title: "Контейнер для образцов", craftOnly: true, stack: true,
      icon: "M7 3h10v4H7zm1 4v3l-2 2v8h12v-8l-2-2V7",
      description: "Предохраняет найденный образец от порчи."
    },
    ...Object.values(craftingSupplies).map(supply => ({
      ...supply, stack: true, bulk: true, price: 20, baseValue: 10,
      icon: "M4 7h16v13H4zM4 11h16M9 7V4h6v3m-4 9h2",
      description: "Универсальный компонент для рецептов. Базовая стоимость — 1 A за единицу."
    })),
    {
      "id": "protectiveSuit",
      "marketGroup": "armorProtection",
      "title": "Защитный костюм",
      "price": 610,
      "stack": false,
      "icon": "M5 12V8a7 7 0 0 1 14 0v4M6 10a3 3 0 1 1 6 0 3 3 0 0 1-6 0Zm6 0a3 3 0 1 1 6 0 3 3 0 0 1-6 0ZM5 13c-3 0-4 2-3 5l2 3h3l1-5-3-3Zm14 0c3 0 4 2 3 5l-2 3h-3l-1-5 3-3ZM8 14l2 3h4l2-3M10 17v4h4v-4M3 16h3m12 0h3M5 5l2-2m10 0 2 2",
      "description": "Дополнительная защита. +2 РАД, ещё +1 РАД за каждый плюс качества. Сочетается с бронёй.",
      "combatStats": {
        "radiationProtection": 2
      }
    },
    {
      "id": "radiationCloak",
      "title": "Плащ РАД-защиты",
      "price": 1500,
      "stack": false,
      "icon": "M8 7V5a4 4 0 0 1 8 0v2l5 15H3L8 7Zm0 0h8m-4 0v15m-4-9-2 6m10-6 2 6",
      "description": "Дополнительный слот снаряжения. +3 к защите от радиации, сочетается с бронёй.",
      "combatStats": {
        "radiationProtection": 3
      }
    },
    {
      "id": "pocketBelt",
      "title": "Пояс с кармашками",
      "price": 100,
      "stack": false,
      "icon": "M4 3h5l3 4 3-4h5l2 6-3 3v9H5v-9L2 9l2-6Zm1 12h14M8 15v4m4-4v4m4-4v4",
      "quickSlots": 4,
      "description": "4 быстрые ячейки для гранат и медицинских предметов."
    },
    {
      "id": "loadBearingVest",
      "title": "Разгрузочный жилет",
      "price": 500,
      "stack": false,
      "icon": "M4 3h5l3 4 3-4h5l2 6-3 3v9H5v-9L2 9l2-6Zm1 12h14M8 15v4m4-4v4m4-4v4",
      "quickSlots": 6,
      "description": "6 быстрых ячеек для гранат и медицинских предметов."
    }
  ],
  "medicine": [
    { id: "vodka", title: "Водка", price: 50, stack: true,
      icon: "M9 3h6v4l3 5v8H6v-8l3-5Z",
      description: "Боевая расходка. Даёт одну ступень опьянения до конца боя." },
    {
      id: "sterileBandage", title: "Стерильные бинты", stack: true, craftOnly: true,
      icon: "M5 8h14v12H5zM8 8V5h8v3m-6 7h4m-2-2v4",
      description: "Восстанавливают 10–20 НР плюс 10 НР за каждый пункт Медицины."
    },
    {
      "id": "bandage",
      "title": "Старые бинты",
      "price": 30,
      "stack": true,
      "icon": "M4 8a5 5 0 1 1 10 0v9a5 5 0 0 1-10 0V8Zm0 0a5 5 0 0 0 10 0m-7 0a2 2 0 1 0 4 0m3 8h7v5h-7",
      "description": "Восстанавливают 10–30 + 10 × Медицина НР."
    },
    {
      "id": "dressingKit",
      "title": "Перевязочный набор",
      "price": 110,
      "stack": true,
      "icon": "M5 3h14v18H5V3Zm0 4h14M9 11h6m-3-3v6m-4 4h8",
      "description": "Восстанавливает 20–50 + 10 × Медицина НР. Можно взять в лечебный слот."
    },
    {
      "id": "medicKit",
      "title": "Аптечка медика",
      "price": 300,
      "stack": true,
      "icon": "M3 8h18v13H3V8Zm5 0V4h8v4m-7 6h6m-3-3v6",
      "description": "Лечит 30–80 + 10 × Медицина НР. Можно взять с собой на задание."
    },
    {
      "id": "doctorKit",
      "title": "Аптечка доктора",
      "price": 890,
      "stack": true,
      "icon": "M2 8h20v13H2V8Zm6 0V4h8v4M6 8v13m12-13v13m-9-7h6m-3-3v6",
      "description": "Лечит 40–100 + 10 × Медицина НР."
    },
    {
      "id": "combatStimulator",
      "title": "Боевой стимулятор",
      "price": 500,
      "stack": true,
      "icon": "M7 3h10v4l-2 3v10H9V10L7 7V3ZM9 14h6M12 11v6",
      "description": "10 применений, по одному за прохождение локации. На время прохождения +40 максимального и текущего HP, +5 п.п. точности."
    },
    {
      "id": "cardioStimulator",
      "title": "Кардио-стимулятор",
      "price": 850,
      "stack": true,
      "icon": "M7 3h10v4l-2 3v10H9V10L7 7V3ZM9 14h6M12 11v6",
      "description": "10 применений. На время прохождения локации увеличивает максимальное и текущее HP на 15%."
    }
  ],
  "ammo": [
    {
      "id": "pistolAmmo",
      "title": "Пистолетные патроны 9 мм",
      "price": 10,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    },
    {
      "id": "ttAmmo",
      "title": "Пистолетные патроны 7,62 ТТ",
      "price": 20,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    },
    {
      "id": "rifleAmmo",
      "title": "Винтовочные патроны 7,62",
      "price": 20,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    },
    {
      "id": "akAmmo",
      "title": "Автоматные патроны 5,45",
      "price": 10,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    },
    {
      "id": "shotgunAmmo",
      "title": "Дробь 12 калибра",
      "price": 30,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    },
    {
      "id": "fineShot",
      "shopExcluded": true,
      "title": "Мелкая дробь 12 калибра",
      "price": 30,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. +15 п.п. к точности. Прицел по частям тела недоступен.",
      "accuracyBonus": 15,
      "bodyOnly": true
    },
    {
      "id": "crossbowBolts",
      "title": "Арбалетные болты",
      "price": 20,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    },
    {
      "id": "nails",
      "title": "Гвозди для гвоздемёта",
      "price": 10,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    },
    {
      "id": "flamerFuel",
      "title": "Топливо для огнемёта",
      "price": 100,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    },
    {
      "id": "launcherAmmo",
      "title": "Выстрел для гранатомёта (подствол 40 мм)",
      "price": 200,
      "stack": true,
      "icon": "M9 4 12 1l3 3v16H9V4Zm0 12h6M7 23h10",
      "description": "Одна единица боезапаса. Совместимый тип указан в карточке оружия."
    }
  ],
  "grenades": [
    {
      "id": "pipeGrenade",
      "title": "Трубная граната",
      "price": 150,
      "stack": true,
      "icon": "M8 7h8v14H8V7Zm0 3h8m-8 8h8m-5-11V4l5-2 3 2",
      "description": "Одна граната в начале боя. Термический урон 30–180. Уклонение против 13 уменьшает урон вдвое. Шанс задеть себя 5%, шанс сильного взрыва 10%.",
      "hex": {
        "min": 30,
        "max": 180
      }
    },
    {
      "id": "molotov",
      "title": "Коктейль Молотова",
      "price": 150,
      "stack": true,
      "icon": "M10 7V3h4v4l3 5v9H7v-9l3-5Zm-1 9h6M12 3l5-2 2 2m-1 2 2 2",
      "description": "Термический урон 20–120 в начале боя и повторный урон огнём на втором ходу. Уклонение против 13 уменьшает урон вдвое.",
      "hex": {
        "min": 20,
        "max": 120
      }
    }
  ]
};

shopCatalog.melee.push({
  id: "wrench32", title: "Разводной ключ №32", price: 1400, shopChance: .35,
  icon: "M4 20l9-9 1-5 5-3-1 5 3 2-5 3-9 9z",
  description: "20–140 физического урона + Сила × 10. Удар за основное действие. Даёт отряду +1 к Инженерии.",
  hex: { min: 20, max: 140, range: 1, reach: 1, strengthMultiplier: 10, mainOnly: true },
  combatStats: { combat: "melee" }
});
shopCatalog.pistols.push({
  id: "Glock18", title: "Glock 18", price: 1500, shopChance: .40,
  icon: shopCatalog.pistols[0].icon, ammo: "Пистолетные патроны 9 мм",
  description: "30–90 физического урона. Одиночный выстрел или очередь из трёх за основное действие.",
  hex: { min: 30, max: 90, range: 3, reach: 3, strengthMultiplier: 0, shots: 3,
    fullBurst: true, burstStandardAction: true, shotPenalty: 0, accuracy: 0 },
  combatStats: { combat: "ranged", weaponClass: "pistol" },
  loading: { capacity: 17, types: ["pistolAmmo"] }
});

shopCatalog.light.push({
  id: "Uzi", title: "Узи (Израиль)", price: 1200, shopChance: 0.35,
  icon: shopCatalog.light.find(item => item.id === "bastard").icon, ammo: "Пистолетные патроны 9 мм",
  description: "30–90 физического урона. Очередь из 3 за основное действие или из 10 за полный ход. Штраф обеих очередей −30 п.п.",
  hex: { min: 30, max: 90, range: 3, reach: 3, strengthMultiplier: 0, shots: 3, longBurstShots: 10,
    fullBurst: true, burstStandardAction: true, shotPenalty: 30 },
  combatStats: { combat: "ranged", weaponClass: "automatic" },
  loading: { capacity: 32, types: ["pistolAmmo"] }
});

const buckshotIcon = "M3 11h18v6H3zM6 11V8h12v3";
shopCatalog.ammo.push({ id: "buckshotCharges", title: "Картечь", price: 60, stack: true, bodyOnly: true,
  icon: buckshotIcon, description: "Заряд для мушкетона и аркебуза." });
for (const spec of [
  { id: "musketoon", title: "Тяжёлый мушкетон", price: 3000, min: 30, max: 250, range: 3, charges: 1, accuracy: 15, weaponClass: "shotgun", description: "+15 п.п. точности. Стреляет только в корпус." },
  { id: "arquebus", title: "Аркебуз", price: 2000, min: 60, max: 360, range: 5, charges: 3, accuracy: 0, weaponClass: "arquebus", cone: true, description: "Конус 1+2+3 гекса. Расходует 3 единицы картечи." }
]) {
  const { id, title, price, min, max, range, accuracy, charges, weaponClass, cone, description } = spec;
  shopCatalog.heavy.push({ id, title, price, shopChance: .25, icon: buckshotIcon, ammo: "Картечь",
    description: description + " Урон " + min + "–" + max + ". Перезарядка за полный ход.",
    hex: { min, max, range, accuracy, strengthMultiplier: 0, shots: 1, cone },
    combatStats: { combat: "ranged", weaponClass, accuracyBonus: accuracy },
    loading: { capacity: charges, types: ["buckshotCharges"], fullTurn: true } });
}

const throwingBowIcon = "M6 3q17 9 0 18M6 3v18m0-9h15m-4-3 4 3-4 3";
const throwingRangedModels = [
  { id: "sportBow", title: "Спортивный лук", price: 600, min: 20, max: 60, range: 3, accuracy: 5, usesMovement: true },
  { id: "compoundBow", title: "Составной лук", price: 950, min: 30, max: 90, range: 3, accuracy: 5 },
  { id: "professionalBow", title: "Лук-профессионал", price: 1400, min: 40, max: 110, range: 4, accuracy: 10 },
  { id: "engineeringCrossbow", title: "Инженерный арбалет", price: 1500, min: 40, max: 140, range: 4, accuracy: 5, crossbow: true, usesMovement: true }
];

for (const { id, title, price, min, max, range, accuracy, crossbow, usesMovement } of throwingRangedModels) {
  shopCatalog.throwing.push({
    id, title, price, ammo: crossbow ? "Арбалетные болты" : "Стрелы", stack: false, icon: throwingBowIcon,
    description: "Метательное. Физический урон " + min + "–" + max + " + Сила × 5. Размер зоны дальности: " + range +
      " кл. " + (usesMovement ? (crossbow ? "Зарядить болт" : "Зарядить стрелу") + " — действие перемещения." : "После выстрела нужна перезарядка."),
    hex: { min, max, range, reach: range, strengthMultiplier: 5, accuracy, shots: 1,
      fullBurst: false, shotPenalty: 0, flame: false, piercing: false },
    loading: { capacity: 1, types: [crossbow ? "crossbowBolts" : "bowArrows"], usesMovement },
    combatStats: { combat: "ranged", weaponClass: crossbow ? "crossbow" : "bow", accuracyBonus: accuracy }
  });
}

shopCatalog.ammo.push({
  id: "bowArrows", title: "Стрелы", price: 10, stack: true, icon: throwingBowIcon,
  description: "Одна стрела для спортивного, составного или профессионального лука."
});

const throwingPackStats = [
  [40, 10, 60], [80, 50, 190], [100, 20, 240], [90, 20, 200], [120, 40, 260]
];
shopCatalog.throwing.push(...throwingWeaponDrafts.map((item, index) => {
  const [price, min, max] = throwingPackStats[index];
  return {
    id: item.id, title: item.title, price, stack: true, throwingPack: true,
    throwingAttack: { min, max, range: Number(item.range), usesMovement: item.id === "tabletopThrow51",
      closeAttack: item.id !== "tabletopThrow46" },
    weight: Number(item.weight.replace(",", ".")), icon: "M4 20L19 5l1 1-3 6-5 3-6 7z",
    description: "Метательное. Физический урон " + min + "–" + max + " + Сила × 5. Дистанция " + item.range + " кл."
  };
}));

// RPG equipment balance from the station catalog.
for (const [id, fields, attack, loading] of [
  ["ppsh",{"title":"ПП Шпагина","price":2500,"description":"Одиночный или Очередь из 10 со штрафом −30 п.п. точности. 20–110 физ.урона, Шанс заклинить в начале хода — 10%.","shopChance":0.4,"jamChance":0.1},{"min":20,"max":110,"range":3,"shotPenalty":30},{"capacity":71}],
  ["saiga20k",{"title":"Сайга 20К","price":4000,"description":"Дробовик 10 патронов. Урон 40–200.","shopChance":0.5},{"min":40,"max":200,"range":4},{"capacity":10}],
  ["zauerM",{"title":"ZauerM","price":4000,"description":"Редкий дробовик. Урон 40–210. Дуплет -10%","shopChance":0.3,"rarity":"rare"},{"min":40,"max":210,"range":3,"shots":2,"fullBurst":false,"shotPenalty":10},{"capacity":2}],
  ["handCrossbow",{"title":"Ручной арбалет","price":1200,"description":"Метательное. Физ.урон 20–120 + Сила × 10. Зарядить за перемещение.","shopChance":0.4},{"min":20,"max":120,"range":3,"strengthMultiplier":10},{"capacity":1,"usesMovement":true}],
  ["rpk",{"title":"РПК","price":1250,"description":"Одиночный или Очередь 8 со штрафом -30% точности, Урон 20–120. Тяжелое","shopChance":0.5},{"min":20,"max":120,"range":3,"shotPenalty":30,"shots":8,"fullBurst":true},{"capacity":100}],
  ["velocipedel",{"title":"Велосипедель","price":1400,"description":"Тяжёлый дробовик. Очередь из 6 выстрелов с −30 п.п. точности. Урон 30–140, перезарядка полный ход","shopChance":0.4},{"min":30,"max":140,"range":3},{"capacity":6,"fullTurn":true}],
  ["abzats",{"title":"Абзац","price":3000,"description":"Тяжёлый дробовик. Урон 30–220 за попадание, очередь из 5 со штрафом точности −30 п.п. ","shopChance":0.5},{"min":30,"max":220,"range":3,"shotPenalty":30},{"capacity":20}],
  ["rox",{"title":"РОКС2","price":4000,"description":"Огнемёт, линия 6 клеток. Терм. Урон 120–320. Горит 1 ход","shopChance":0.5},{"min":120,"max":320,"range":6},{"capacity":6}],
  ["sportBow",{"title":"Спортивный лук","price":600,"description":"Метательное. Физ.урон 20–100 + Сила × 10; +5 п.п. точности, Зарядить стрелу за перемещения.","shopChance":0.3},{"min":20,"max":100,"range":3,"strengthMultiplier":10},{"capacity":1,"usesMovement":true}],
  ["compoundBow",{"title":"Составной лук","price":1200,"description":"Метательное. Физ.урон 30–140 + Сила × 10; Зарядить стрелу за перемещения.","shopChance":0.4},{"min":30,"max":140,"range":3,"strengthMultiplier":10,"accuracy":0},{"capacity":1,"usesMovement":true}],
  ["professionalBow",{"title":"Лук-профессионал","price":5000,"description":"Метательное. Физ.урон 40–180 + Сила × 10; Зарядить стрелу за перемещения.","shopChance":0.4},{"min":40,"max":180,"range":4,"strengthMultiplier":10,"accuracy":0},{"capacity":1,"usesMovement":true}],
  ["engineeringCrossbow",{"title":"Инженерный арбалет","price":2200,"description":"Метательное. Физ.урон 20–150 + Сила × 10; Зарядить стрелу за перемещения. Пробивающий.","shopChance":0.3,"rarity":"rare"},{"min":20,"max":150,"range":4,"strengthMultiplier":10,"piercing":true,"accuracy":0},{"capacity":1,"usesMovement":true}],
  ["tabletopThrow38",{"title":"Метательный нож","price":100,"description":"10-60 физ. урона + Сила × 5.  Можно ударить вплотную, навык «Ближний бой» и 30% шанс, что сломается.","shopChance":0.8},{"min":10,"max":60,"range":2,"strengthMultiplier":5,"closeAttack":true,"breakChance":30},null],
  ["tabletopThrow46",{"title":"Метательный топор Hurlbat","price":800,"description":"50-190 физ.урона + Сила × 10. Расходуется одна штука за бросок. После попытки вплотную удара 30% шанс, что предмет сломается.","shopChance":0.5},{"min":50,"max":190,"range":3,"strengthMultiplier":10,"closeAttack":true,"breakChance":30},null],
  ["tabletopThrow48",{"title":"Стальной бумеранг","price":1200,"description":"30-230 физ. урона + Сила × 10.  После попытки удара 30% шанс, что предмет сломается.","shopChance":0.4},{"min":30,"max":230,"range":3,"strengthMultiplier":10,"closeAttack":true,"breakChance":30},null],
  ["tabletopThrow51",{"title":"Проф. метательный нож","price":1600,"description":"20-200 физ.урона + Сила × 10. Бросок можно за действие перемещения. Можно ударить вплотную, навык «Ближний бой» и 30% шанс, что сломается.","shopChance":0.3,"rarity":"rare"},{"min":20,"max":200,"range":3,"strengthMultiplier":10,"closeAttack":true,"breakChance":30},null],
  ["tabletopThrow52",{"title":"Метательный топор «Томагавк»","price":1800,"description":"40-260 физ.урона + Сила × 10. Расходуется одна штука за бросок. После попытки вплотную удара 15% шанс, что предмет сломается.","shopChance":0.4},{"min":40,"max":260,"range":3,"strengthMultiplier":10,"closeAttack":true,"breakChance":15},null],
  ["musketoon",{"title":"Тяжёлый мушкетон","price":2000,"description":"Тяжелый картечный Дробовик. +15 п.п. точности. Только корпус. Перезарядка за полный ход.","shopChance":0.25},{"min":30,"max":250,"range":3},{"capacity":1}],
  ["arquebus",{"title":"Аркебуз","price":2000,"description":"Конус 1+2+3. Расход 3 картечи за выстрел. Площадный 60-300 физ.урон . Перезарядка за полный ход.","shopChance":0.25,"rarity":"rare"},{"min":60,"max":300,"range":5},{"capacity":3}]
]) {
  const item = Object.values(shopCatalog).flat().find(entry => entry.id === id);
  Object.assign(item, fields);
  Object.assign(item.throwingAttack ?? item.hex, attack);
  if (loading) Object.assign(item.loading, loading);
}

for (const entry of [
  {"id":"qualityJacket","title":"Кожанка","price":500,"description":"Поглощает 20 физического и 10 термического урона.","armorClass":"light","shopChance":0.6,"combatStats":{"armor":20,"thermalArmor":10,"headArmor":0,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"heavyStarterArmor","title":"Самоделка-Броня","price":700,"description":"Средняя. Физическое поглощение — 45. −5 п.п. точности, -1 клетка хода. Уклонение макс +40 п.п.; ","armorClass":"medium","shopChance":0.4,"combatStats":{"armor":45,"thermalArmor":0,"headArmor":0,"radiationProtection":0,"evasionBonusCap":40,"accuracyPenalty":5,"ricochet":0}},
  {"id":"hideArmor","title":"Доспех Шкурный","price":900,"description":"Поглощает 30 физического / 20 термического урона. Защита от РАД +1.","armorClass":"light","shopChance":0.5,"combatStats":{"armor":30,"thermalArmor":20,"headArmor":0,"radiationProtection":1,"accuracyPenalty":0,"ricochet":0}},
  {"id":"ghoulJacket","title":"Куртка из Упыря","price":1500,"description":"Редкая. Поглощает 40 физического и 10 термического урона. +5 п.п. к точности атак оружием ближнего боя.","armorClass":"light","shopChance":0.3,"rarity":"rare","combatStats":{"armor":40,"thermalArmor":10,"headArmor":0,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0,"meleeAccuracyBonus":5}},
  {"id":"shieldUni","title":"Shield Uni","price":1500,"description":"Средний бронежилет. Поглощает 50 физического и 20 термического урона. Рикошет +5% отдельно. −5 п.п. точности, -1 клетка хода. Уклонение макс +40 п.п.; ","armorClass":"medium","shopChance":0.5,"combatStats":{"armor":50,"thermalArmor":20,"headArmor":0,"radiationProtection":0,"evasionBonusCap":40,"accuracyPenalty":5,"ricochet":5}},
  {"id":"pilotJacket","title":"Куртка пилота","price":1100,"description":"Редкая броня. Поглощает 40 физического и 30 термического урона. −5 п.п. точности.","armorClass":"light","shopChance":0.3,"rarity":"rare","combatStats":{"armor":40,"thermalArmor":30,"headArmor":0,"radiationProtection":0,"accuracyPenalty":5,"ricochet":0}},
  {"id":"Yamaika","title":"броня \"ямайка\"","price":1600,"description":"Редкая броня. Поглощает 40 физического и 20 термического урона. без штрафов, на вид не выглядит как броня","armorClass":"light","shopChance":0.1,"rarity":"unique","combatStats":{"armor":40,"thermalArmor":20,"headArmor":0,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"kazakVest","title":"Бронежилет Казак","price":1000,"description":"Поглощает 40 физического и 20 термического урона.Рикошет +5% отдельно. −5 п.п. точности","armorClass":"light","shopChance":0.7,"combatStats":{"armor":40,"thermalArmor":20,"headArmor":0,"radiationProtection":0,"accuracyPenalty":5,"ricochet":5}},
  {"id":"metalMediumArmor","title":"Металическая \"Кираса-А\"","price":1800,"description":"Средняя броня. Поглощает 60 физического и 10 термического урона. Рикошет +5% отдельно. −5 п.п. точности, -1 клетка хода. Уклонение макс +40 п.п.; ","armorClass":"medium","shopChance":0.7,"combatStats":{"armor":60,"thermalArmor":10,"headArmor":0,"radiationProtection":0,"evasionBonusCap":40,"accuracyPenalty":5,"ricochet":5}},
  {"id":"heavyVest","title":"Тяжёлый бронежилет","price":2800,"description":"Тяжёлая. Поглощает 70 физического и 20 термического урона. Рикошет +10% отдельно. −10 п.п. точности, -2 клетка хода. Уклонение макс +25 п.п.;","armorClass":"heavy","shopChance":0.4,"combatStats":{"armor":70,"thermalArmor":20,"headArmor":0,"radiationProtection":0,"evasionBonusCap":25,"accuracyPenalty":10,"ricochet":10}},
  {"id":"plasticGuardArmor","title":"Страж 3 \"Пластик\"","price":3600,"description":"Редкая Средняя. Поглощает 60 физического и 60(!) терм. нет штрафа точности, -1 клетка хода. Уклонение макс +45 п.п.; ","armorClass":"medium","shopChance":0.25,"rarity":"rare","combatStats":{"armor":60,"thermalArmor":60,"headArmor":0,"radiationProtection":0,"evasionBonusCap":45,"accuracyPenalty":0,"ricochet":0}},
  {"id":"chitinArmor","title":"Легкая из хитина","price":2500,"description":"Редкая лёгкая броня. Поглощает 60 физического и 20 термического урона. −5 п.п. точности","armorClass":"light","shopChance":0.3,"rarity":"rare","combatStats":{"armor":60,"thermalArmor":20,"headArmor":0,"radiationProtection":0,"accuracyPenalty":5,"ricochet":0}},
  {"id":"chitinMedium","title":"Средняя Хитиновая","price":3000,"description":"Средняя. Поглощает 70 физического и 20 термического урона. Рикошет +5% отдельно. −5 п.п. точности, -1 клетка хода. Уклонение макс +40 п.п.; ","armorClass":"medium","shopChance":0.3,"rarity":"rare","combatStats":{"armor":70,"thermalArmor":30,"headArmor":0,"radiationProtection":0,"evasionBonusCap":40,"accuracyPenalty":5,"ricochet":5}},
  {"id":"workshopHeavyArmor","title":"Тяжёлая броня ЦЕХ","price":6500,"description":"Тяжёлая броня. Поглощает 80 физического и 20 термического урона. Рикошет 10%. −10 п.п. точности, -2 клетка хода. Уклонение макс +25 п.п.;","armorClass":"heavy","shopChance":0.5,"combatStats":{"armor":80,"thermalArmor":20,"headArmor":0,"radiationProtection":0,"evasionBonusCap":25,"accuracyPenalty":10,"ricochet":10}},
  {"id":"airForceJacket","title":"Жёлтая куртка ВВС","price":4000,"description":"Уникальная легкая. Поглощает 60 физического и 40 термического урона. Рикошет +5% отдельно.","armorClass":"light","shopChance":0.2,"rarity":"unique","combatStats":{"armor":60,"thermalArmor":40,"headArmor":0,"radiationProtection":0,"accuracyPenalty":0,"ricochet":5}},
  {"id":"blueOficierArmor","title":"Защита офицера Синих","price":6000,"description":"Фракционная Средняя. Поглощает 80 физического и 50 термического урона. −10 п.п. точности, -1 клетка хода. Уклонение макс +40 п.п.; ","armorClass":"medium","shopChance":0,"rarity":"rare","combatStats":{"armor":80,"thermalArmor":50,"headArmor":0,"radiationProtection":0,"evasionBonusCap":40,"accuracyPenalty":10,"ricochet":0}}
]) {
  const group = shopCatalog.armor;
  const item = group.find(item => item.id === entry.id);
  if (item) {
    const combatStats = { ...item.combatStats, ...entry.combatStats };
    Object.assign(item, entry, { combatStats });
  } else group.push({ icon: group[0].icon, ...entry });
}

for (const entry of [
  {"id":"tabletopHelmet44","title":"Шлем пробковый","price":100,"description":"Как ведро на голове. Защита 20","armorClass":"light","shopChance":0.3,"combatStats":{"armor":0,"thermalArmor":0,"headArmor":20,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHelmet45","title":"Каска армейская","price":200,"description":"с 60х актуально... Защита головы 30.","armorClass":"light","shopChance":0.8,"combatStats":{"armor":0,"thermalArmor":0,"headArmor":30,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHelmet46","title":"Каска Пожарного","price":500,"description":"Редкая. Защита головы 30. Терм защита +10","armorClass":"light","shopChance":0.2,"rarity":"rare","combatStats":{"armor":0,"thermalArmor":10,"headArmor":30,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHelmet47","title":"Каска инженерная","price":500,"description":"Редкая. Защита головы 30. спас бросок от урона +1","armorClass":"light","shopChance":0.3,"rarity":"rare","combatStats":{"armor":0,"thermalArmor":0,"headArmor":30,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0,"areaSaveBonus":1}},
  {"id":"tabletopHelmet48","title":"Шлем полицейского","price":600,"description":"Хорошо защищает голову .... от дождя и солнечного удара. Защита головы 40.","armorClass":"light","shopChance":0.5,"combatStats":{"armor":0,"thermalArmor":0,"headArmor":40,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHelmet49","title":"Каска Универсал","price":1200,"description":"Редкая. Защита головы 40. Терм защита +10","armorClass":"light","shopChance":0.3,"combatStats":{"armor":0,"thermalArmor":10,"headArmor":40,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHelmet50","title":"Каска армейская СШ-68М","price":1000,"description":"1 класс ГОСТ Р 50744-95... Защита головы 50","armorClass":"light","shopChance":0.7,"combatStats":{"armor":0,"thermalArmor":0,"headArmor":50,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHelmet51","title":"Шлем 3Ш-1 (со стеклом)","price":1600,"description":"Вес 2 кг. Защита головы 60","armorClass":"medium","shopChance":0.5,"combatStats":{"armor":0,"thermalArmor":0,"headArmor":60,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHelmet52","title":"Шлем с защитными очками","price":2200,"description":"Вес 2 кг. Защита головы 60. защита от ослепления +2 к броску","armorClass":"medium","shopChance":0.5,"combatStats":{"armor":0,"thermalArmor":0,"headArmor":0,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHorned","title":"Каска с рогами","price":3000,"description":"Редкая. Защита головы 60, точность +5% с любым оружием","armorClass":"medium","shopChance":0,"rarity":"unique","combatStats":{"armor":0,"thermalArmor":0,"headArmor":60,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0,"accuracyBonus":5}},
  {"id":"tabletopHelmet53","title":"БЗШ, бронешлем","price":2800,"description":"Вес 2 кг. Защита головы 70","armorClass":"medium","shopChance":0.5,"combatStats":{"armor":0,"thermalArmor":0,"headArmor":70,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}},
  {"id":"tabletopHelmet54","title":"Каска спец. войск","price":4400,"description":"Вес 2 кг. Защита головы 80","armorClass":"medium","shopChance":0.5,"combatStats":{"armor":0,"thermalArmor":0,"headArmor":80,"radiationProtection":0,"accuracyPenalty":0,"ricochet":0}}
]) {
  const group = shopCatalog.helmets;
  const item = group.find(item => item.id === entry.id);
  if (item) {
    const combatStats = { ...item.combatStats, ...entry.combatStats };
    Object.assign(item, entry, { combatStats });
  } else group.push({ icon: group[0].icon, ...entry });
}

for (const [id, title, price, quickSlots, shopChance] of [
  ["pocketBelt3", "Удобный ремень", 100, 3, 0.5],
  ["pocketBelt", "Пояс с кармашками", 200, 4, 0.7],
  ["loadBearingVest5", "Разгрузочный жилет", 400, 5, 0.5],
  ["loadBearingVest", "Качественная разгрузка", 700, 6, 0.4]
]) {
  const update = { id, title, price, quickSlots, shopChance, description: "Быстрые ячейки: " + quickSlots + "." };
  const existing = shopCatalog.gear.find(item => item.id === id);
  if (existing) Object.assign(existing, update);
  else shopCatalog.gear.push({ ...update, icon: shopCatalog.gear.find(item => item.id === "pocketBelt").icon });
}
shopCatalog.gear.push(
  { id: "camouflageSuit", title: "Маскировочный костюм", price: 500, shopChance: 0.6,
    description: "+2 к Скрытности. Занимает слот защитного костюма.", icon: shopCatalog.gear[0].icon },
  { id: "survivalKit", title: "Набор выживания", price: 400, shopChance: 0.3, rarity: "rare", bulk: true,
    description: "+2 к Выживанию. Достаточно одного набора в общем инвентаре.", icon: shopCatalog.gear[0].icon }
);
for (const [id, price, chance] of [["protectiveSuit", 650, 0.9], ["radiationCloak", 1500, 0.2]]) {
  const item = shopCatalog.gear.find(item => item.id === id);
  if (item) Object.assign(item, { price, shopChance: chance });
}
for (const [id, price] of [["bandage", 80], ["dressingKit", 150], ["medicKit", 220], ["doctorKit", 380], ["combatStimulator", 400], ["cardioStimulator", 850]]) {
  const item = [...shopCatalog.medicine, ...(shopCatalog.stimulants ?? [])].find(item => item.id === id);
  if (item) item.price = price;
}
shopCatalog.ammo.find(item => item.id === "fineShot").price = 50;
for (const [id, title, price, radius, min, max, dodgeDc, damageType, shopChance] of [
  ["pipeGrenade", "Трубная граната", 150, 1, 30, 180, 13, "thermal", 0.5],
  ["nailPipeGrenade", "Трубная с гвоздями", 200, 2, 40, 240, 11, "physical", 0.5],
  ["lu216Grenade", "LU 216 фугасная", 300, 1, 50, 200, 13, "thermal", 0.5],
  ["tinGrenade", "Граната «Жестянка»", 400, 3, 50, 300, 12, "physical", 0.5],
  ["dynamite", "Динамит", 500, 4, 10, 100, 12, "thermal", 0.35]
]) {
  const dynamite = id === "dynamite";
  const hex = { radius, min, max, dodgeDc, damageType, gunsmithingDamage: dynamite,
    selfExplosionChance: 0.05, bigExplosionChance: 0.1 };
  const description = "Радиус " + radius + ". Урон " + min + "–" + max +
    (dynamite ? " + 10 × Оружейное дело" : "") + ". Спасбросок " + dodgeDc +
    " уменьшает урон вдвое. 5% взрыв в своей клетке, 10% сильный взрыв.";
  const entry = { id, title, price, shopChance, stack: true, hex, description, ...(dynamite ? { rarity: "rare" } : {}) };
  const item = shopCatalog.grenades.find(item => item.id === id);
  if (item) Object.assign(item, entry);
  else shopCatalog.grenades.push({ icon: shopCatalog.grenades[0].icon, ...entry });
}

// Reuse Station item silhouettes and extend the same outline set for RPG-only items.
const rpgItemIconPaths = {
  medicineSupplies: "M3 7h18v14H3Zm5 0V4h8v3m-7 7h6m-3-3v6",
  scienceSupplies: "M4 20h16M8 3h8m-6 0v7l-4 8h12l-4-8V3m-6 12h8",
  gunsmithingSupplies: "M3 8h18v13H3Zm4 7 3-3 3 3-3 3Zm9 3v-6h2v6Z",
  engineeringSupplies: "M3 6h18v15H3Zm4 7h10m-5-4v8m-5 2h10",
  combatStimulator: "M9 1h6v4l2 3v14H7V8l2-3V1Zm0 3h6m-5 7h4l-3 4h3l-4 5 1-5H9l1-4",
  cardioStimulator: "M8 2h8v4l-1 3v13H9V9L8 6V2Zm1 12h2l1-3 2 7 1-4h2M8 5h8",
  tinGrenade: "M6 9h12v12H6V9Zm0 3h12M9 6h6v3m0-3 4-3m-2 12h-3",
  lu216Grenade: "M9 3h6v4l4 4-2 10H7L5 11l4-4V3Zm0 8h6m-7 4h8m-4-8v14M15 4l5 2",
  dynamite: "M4 8h4v13H4V8Zm6 0h4v13h-4V8Zm6 0h4v13h-4V8ZM4 12h16M4 17h16M12 8V4l4-2",
  blueOficierArmor: "M7 2h3v5h4V2h3l4 5-3 4v11H6V11L3 7l4-5Zm2 9h6l-1 6-2 2-2-2-1-6m-3 9h12",
  protectiveSuit: "M8 8V5a4 4 0 0 1 8 0v3l4 4-2 4-2-2v8h-4v-6h-1v6H7v-8l-2 2-2-4 5-4Zm1-4h6v4H9V4Zm1 6h4m-2 0v5m-3-4 3 3 3-3",
  gasMaskFilter: "M5 7h14v12H5zM8 3h8v4M8 11h8m-8 4h8",
  Glock18: "M2 5h20v7H11l-2 9H4l2-9H2V5Zm10 7h5l-1 4h-5M4 8h13m1-2v5m2-5v5",
  Uzi: "M2 8h19v6H2zM21 10h2m-19 4v5h5v-5m3 0-1 8h4l1-8M2 8V5h8m7 3V6",
  wrench32: "M16 3 12 7l1 4 4 1 4-4c1 5-3 9-8 7l-6 7-4-4 7-6C8 7 11 3 16 3Z",
  sportBow: "M5 3c12-1 19 14 8 19M5 3l8 19M8 13l12-5m-4-1 4 1-2 4",
  compoundBow: "M6 4c9 0 15 7 13 13M6 4l13 13m-13-13a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm15 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM7 14l10-7",
  professionalBow: "M3 4l5 4c7-4 14 3 10 10l3 3M3 4l18 17M6 15 20 5m-5 0h5v5m-9 0 3 3",
  engineeringCrossbow: "M3 6c5 7 13 7 18 0M3 6h18M12 3v18m-3 0h6M8 12l1 5m7-5-1 5M10 5l2-2 2 2",
  tabletopThrow38: "M4 20l5-8 2 1L20 3l-2 9-7 5-4 5ZM8 15l4 2",
  tabletopThrow46: "M5 22 14 8l2 1L7 23ZM9 5l12-3-1 7-6 3-1-3-4-4Z",
  tabletopThrow48: "M3 17 10 4l3-1 9 10-2 3-8-6-6 9zM8 12l2 1m5-7 2 2",
  tabletopThrow51: "M3 20l6-6-1-2L21 2l-3 10-8 6-5 5ZM12 12l5-4M7 17l2 2",
  tabletopThrow52: "M5 22 13 7l2 1-8 15ZM8 5l4-4 9 4-2 7-5-3-1-3-5-1Z",
  musketoon: "M2 15l6-5h7l3-3h5v5H12l-5 7H2ZM11 12l-1 5h4l1-5m5-5v5",
  arquebus: "M2 15l5-4h8l2-4h6v5H12l-6 7H2Zm7-4 2-4 3 1m6-1v5M9 15h5l-1 4h-4",
  Yamaika: "M7 4 3 7l2 5 3-1v9h8v-9l3 1 2-5-4-3h-2a3 3 0 0 1-6 0H7Z",
  chitinMedium: "M6 3 2 8l1 6 4-1v8h10v-8l4 1 1-6-4-5-6 3Zm1 7 5 3 5-3m-10 5 5 3 5-3M12 6v15",
  craftedHelmet: "M3 16v-3a9 9 0 0 1 18 0v3H3Zm3-5h3m8 0h2M7 16v4h9",
  tabletopHelmet44: "M2 15h20l-3-3a7 7 0 0 0-14 0ZM7 16v3h10",
  tabletopHelmet45: "M3 15v-2a9 9 0 0 1 18 0v2H3Zm1 2h16m-13 0 2 4h5",
  tabletopHelmet46: "M2 15h20l-4-2V9a6 6 0 0 0-12 0v4Zm4 1v5h12l2-5M10 6h4v5",
  tabletopHelmet47: "M2 16h20M4 16v-3a8 8 0 0 1 16 0v3M10 5v8m4-8v8M4 13h16",
  tabletopHelmet48: "M3 14a9 9 0 0 1 18 0v3H3Zm14 3v4h-7l-3-4M10 9h4v3h-4z",
  tabletopHelmet49: "M3 15V9l4-5h10l4 5v6ZM3 12h18m-14 3v5h10v-5M12 6v4",
  tabletopHelmet50: "M2 15l2-6 4-5h8l4 5 2 6ZM5 15l3 5h8l3-5M4 12h16",
  tabletopHelmet51: "M3 14V9l5-5h8l5 5v9l-5 3H8l-5-4Zm4-4h13v6H7Z",
  tabletopHelmet52: "M3 14a9 9 0 0 1 18 0v4H3Zm3 0h5v3H6Zm7 0h5v3h-5Z",
  tabletopHelmet53: "M2 13l3-6 4-3h6l4 3 3 6-3 7H5Zm3-1h14M7 16h10m-5-9v5",
  tabletopHelmet54: "M3 11l4-6h10l4 6v7l-4 3H7l-4-3Zm3 1h12v3H6Zm3 6h6",
  tabletopHorned: "M4 10 2 2l6 6m12 2 2-8-6 6M3 17v-2a9 9 0 0 1 18 0v2Zm4 0v4h10v-4",
  pocketBelt3: "M2 8h20v7H2Zm4 0v7m6-7v7m6-7v7",
  pocketBelt: "M2 7h20v9H2Zm2 2h3v5H4Zm5 0h3v5H9Zm5 0h3v5h-3Zm5 0h2v5h-2Z",
  loadBearingVest5: "M8 3 4 5v16h16V5l-4-2-4 5ZM6 10h4v4H6Zm8 0h4v4h-4ZM6 16h3v3H6Zm4 0h3v3h-3Zm4 0h4v3h-4Z",
  loadBearingVest: "M8 3 3 6v15h18V6l-5-3-4 4ZM5 10h4v3H5Zm5 0h4v3h-4Zm5 0h4v3h-4ZM5 15h4v4H5Zm5 0h4v4h-4Zm5 0h4v4h-4Z",
  camouflageSuit: "M8 4 4 7l-2 8 4 1 2-6-1 11h10l-1-11 2 6 4-1-2-8-4-3-4 3ZM8 12l3 2-3 3m8-5-3 2 3 3",
  survivalKit: "M3 8h18v13H3Zm5 0V4h8v4M7 14h4m-2-2v4m5 1 4-5-1 5-3 2Z",
  nailPipeGrenade: "M8 7h8v14H8V7Zm0 3h8m-8 8h8m-5-11V4l5-2 3 2M5 10h3m-3 4h3m8-3h3m-3 4h3",
  pistolAmmo: "M5 20V9l2-3 2 3v11Zm8 0V9l2-3 2 3v11ZM5 17h4m4 0h4",
  ttAmmo: "M7 22V10l2-2V5l3-3 3 3v3l2 2v12ZM7 18h10",
  rifleAmmo: "M8 22V10l2-3V4l2-3 2 3v3l2 3v12ZM8 20h8",
  akAmmo: "M9 22V9l2-3V3l1-2 1 2v3l2 3v13ZM9 18h6m-6 2h6",
  shotgunAmmo: "M7 4h10v17H7Zm0 12h10M7 18h10M9 7h6",
  fineShot: "M7 4h10v17H7Zm0 12h10M7 18h10m3-10h.1m3 0h.1m3 0h.1",
  crossbowBolts: "M4 20 20 4m-6 0h6v6M4 14v6h6m-6-2 4 2",
  bowArrows: "M4 20 21 3m-5 2 5-2-2 5M4 14v6h6m-2-9v5h5",
  nails: "M3 20 16 7m-2-2 4 4M8 22 21 9m-2-2 4 4",
  flamerFuel: "M6 7h12v14H6Zm3 0V4h6v3m-3 12c-4-2-2-4 0-7 2 3 4 5 0 7Z",
  launcherAmmo: "M5 20V9l3-5h8l3 5v11Zm0-3h14M8 9h8",
  buckshotCharges: "M6 6h12v15H6Zm0 11h12M9 9h.1m5 0h.1m-2 4h.1"
};
for (const item of Object.values(shopCatalog).flat()) {
  item.icon = rpgItemIconPaths[item.id] ?? item.icon;
}

shopCatalog.medicine.push({
  id: "mushroomTea",
  title: "Чай из грибов",
  price: 500,
  stack: true,
  stationUseOnly: true,
  icon: "M4 10h13v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Zm13 1h2a2 2 0 0 1 0 4h-2M2 22h19M8 7c-2-2 2-3 0-5m5 5c-2-2 2-3 0-5",
  description: "На станции снимает 1–4 + Сила РАД, даёт 50 опыта и навсегда снижает максимум НР на 3."
});
