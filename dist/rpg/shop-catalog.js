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
      "title": "Нож",
      "price": 50,
      "stack": false,
      "icon": "M3 22l6-6m-4 2 3 3m-1-8 4 4L20 3l-1 8-8 6-4-4Z",
      "description": "Простой стальной нож. Физический урон 10–30, плюс Сила × 10 владельца.",
      "hex": {
        "min": 10,
        "max": 30,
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
      "title": "Нож «Ка-Бар»",
      "price": 100,
      "stack": false,
      "icon": "M3 22l6-6m-4 2 3 3m-1-8 5 5m-2-3L20 3v7l-7 7-3-2Zm4-5 3 1m-6 2 3 1",
      "description": "Стартовое оружие Штурмовика и Диверсанта. Физический урон 5–60 + Сила × 10.",
      "hex": {
        "min": 5,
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
      "title": "Монтировка",
      "price": 140,
      "stack": false,
      "icon": "M4 21 17 8V3l3-2 2 2-2 3-2 1M2 19l4 3",
      "description": "Физический урон 0–80 + Сила × 10.",
      "hex": {
        "min": 0,
        "max": 80,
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
      "id": "clawKnuckles",
      "title": "Когтистый кастет",
      "price": 250,
      "stack": false,
      "icon": "M3 9a2 2 0 0 1 4 0 2 2 0 0 1 4 0 2 2 0 0 1 4 0 2 2 0 0 1 4 0v7H3V9Zm3-3V2m5 4V1m5 5V2m-9 14v5h8v-5",
      "description": "Физический урон 30–100 + Сила × 10.",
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
      "description": "Оружие ближнего боя.",
      "hex": {
        "min": 20,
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
      "id": "awl",
      "title": "Шило",
      "price": 800,
      "stack": false,
      "icon": "M4 21l5-5m-3 2 2 2m0-7 4 4m-2-2L21 2 10 15Z",
      "description": "Редкое оружие. Физический урон 10–80 + Сила × 10. Пробивающий: игнорирует защиту цели.",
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
      "title": "Пистолет ТТ",
      "price": 70,
      "stack": false,
      "icon": "M3 6h17v6H10l-2 8H3l2-8H3V6ZM10 12h5l-1 4H9M17 6V4M5 9h12",
      "ammo": "Пистолетные патроны 7,62 ТТ",
      "description": "Пистолет. Физический урон 10–50 без прибавки силы.",
      "hex": {
        "min": 10,
        "max": 50,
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
      "title": "АШОТ",
      "price": 150,
      "stack": false,
      "icon": "M3 8h15v5H9l-2 7H2l2-7H3V8Zm12 0V6h5v7h-5m-6 0h4v4H8",
      "ammo": "Дробь 12 калибра",
      "description": "Физический урон 20–100. Штраф точности −15 п.п. за единицу дистанции.",
      "hex": {
        "min": 20,
        "max": 100,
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
      "price": 760,
      "stack": false,
      "icon": "M2 7h8l2-2h5v3h6v3h-7l-3 3H9l-2 7H2l2-9H2V7Zm7 1h5v5H9V8Z",
      "ammo": "Пистолетные патроны 9 мм",
      "description": "Пистолет. Физический урон 20–160. Работает на дистанциях 0–2. Штраф точности −15 п.п. за единицу дистанции.",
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
      "price": 4000,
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
      "title": "Старое ружьё",
      "price": 150,
      "stack": false,
      "icon": "M1 14l5-4h17m-17 2h17M6 12l-2 6H1v-4m8-2v4h3v-4",
      "ammo": "Дробь 12 калибра",
      "description": "Дробовик. Физический урон 20–70, дистанции 0–3, штраф −15 п.п. точности за каждую дистанцию. После выстрела следующий ход уходит на перезарядку.",
      "hex": {
        "min": 20,
        "max": 70,
        "reach": 6,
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
        "capacity": 2,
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
      "title": "Самодельная винтовка",
      "price": 200,
      "stack": false,
      "icon": "M1 14l5-4h7V8h10v3H13l-2 2H6l-2 5H1v-4Zm6-4 2 3m1-3 2 3",
      "ammo": "Винтовочные патроны 7,62",
      "description": "Урон 30–140.",
      "hex": {
        "min": 30,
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
      "price": 250,
      "stack": false,
      "icon": "M1 10h4V7h12v6H5l-4 5v-8Zm7 3v7h3v-7m6-5h6v3h-6M6 8v4",
      "ammo": "Пистолетные патроны 9 мм",
      "description": "Очередь из трёх выстрелов. У каждого своя проверка попадания со штрафом −20 п.п. и отдельный расчёт физического урона.",
      "hex": {
        "min": 30,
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
      "price": 600,
      "stack": false,
      "icon": "M2 12l4-3h13v3H7l-3 6H1v-4m6-5v3m3-2h9M9 12v3h3v-3",
      "ammo": "Дробь 12 калибра",
      "description": "Дуплет на дистанции 0–1: одна проверка попадания со штрафом −10 п.п., два броска урона. В основном слоте следующий ход после выстрела уходит на перезарядку.",
      "hex": {
        "min": 40,
        "max": 130,
        "reach": 2,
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
      "price": 900,
      "stack": false,
      "icon": "M1 14l5-4h17m-17 3h17M6 13l-2 5H1v-4m7-1v4h4v-4m2-3v3",
      "ammo": "Дробь 12 калибра",
      "description": "Дробовик. Физический урон 20–140, дистанции 0–2. Стреляет каждый ход, без отдельного хода перезарядки. Штраф точности −15 п.п. за единицу дистанции.",
      "hex": {
        "min": 20,
        "max": 140,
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
      "id": "mosin",
      "title": "Винтовка Мосина",
      "price": 900,
      "stack": false,
      "icon": "M1 14l5-4h13l3-2m-16 4h13l4-2M6 12l-2 6H1v-4m9-2v4h3v-4m3-6v4",
      "ammo": "Винтовочные патроны 7,62",
      "description": "Занимает оба слота. Пробивающий выстрел на дистанциях 0–3. Штраф точности −10 п.п. за единицу дистанции. После выстрела перезаряжается, а вплотную в этот же ход атакует штыком.",
      "hex": {
        "min": 60,
        "max": 150,
        "reach": 6,
        "strengthMultiplier": 0,
        "range": 6,
        "shots": 1,
        "fullBurst": false,
        "shotPenalty": 0,
        "accuracy": 0,
        "flame": false,
        "piercing": true
      },
      "loading": {
        "capacity": 5,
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
        "range": 4,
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
      "id": "ak47",
      "title": "АК47",
      "price": 2000,
      "stack": false,
      "icon": "M1 10h5l3-3h8V5h3v3h3v3H13l-1 3 4 4-2 3-5-5 1-5H7l-4 5H1v-6Zm7-3h8m-5 7 4 4m-1-9h9",
      "ammo": "Винтовочные патроны 7,62",
      "description": "Эпический автомат. Очередь из трёх выстрелов, −20 п.п. точности на каждый. Пробивающий физический урон 20–110 за попадание, защита цели игнорируется.",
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
      }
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
      "stack": false,
      "icon": "M7 3h10v4l-2 3v10H9V10L7 7V3ZM9 14h6M12 11v6",
      "description": "10 применений, по одному за прохождение локации. На время прохождения +40 максимального и текущего HP, +5 п.п. точности."
    },
    {
      "id": "cardioStimulator",
      "title": "Кардио-стимулятор",
      "price": 850,
      "stack": false,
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
