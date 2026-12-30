// === js/data/modes-data.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.CONFIG = FCL.CONFIG || {};
Object.assign(FCL.CONFIG, {
  // 4 Full Story Chapters x 4 Multi-Stage Episodes (Normal & Hard!)
  CHAPTERS: [
    {
      id: 'ch1', num: 1, title: 'ПЕПЕЛЬНЫЕ ПРЕДЕЛЫ', bg: 'bg_lava', map: 'ui_map_ch1', cover: 'boss_lava', accent: '#ff7b1c',
      desc: 'Обрушенная Вторая штольня за Пепельными Вратами. Сквозь гарь и завалы — к стражу, о котором десять лет молчала Цитадель.',
      episodes: [
        {
          id: 'ch1_e1', num: 1, name: 'ВРАТА ПЕПЛА', icon: 'enemy_goblin', scale: 0.86,
          waves: [['imp','imp'], ['goblin','imp'], ['goblin','golem']],
          gold: 190, sparks: 150, seals: 12, mats: ['ingot','ember'], hardShard: 'bastion'
        },
        {
          id: 'ch1_e2', num: 2, name: 'РУДНЫЕ ШТОЛЬНИ', icon: 'enemy_golem', scale: 1.04,
          waves: [['imp','golem'], ['goblin','ash_bomber'], ['golem','ash_bomber','imp']],
          gold: 240, sparks: 185, seals: 14, mats: ['ingot','ember','rune'], hardShard: 'ragnar'
        },
        {
          id: 'ch1_e3', num: 3, name: 'ЛИТЕЙНЫЙ МОСТ', icon: 'enemy_goblin', scale: 1.22,
          waves: [['ash_bomber','imp','imp'], ['golem','ash_bomber'], ['goblin','golem','ash_bomber']],
          gold: 300, sparks: 235, seals: 16, mats: ['ember','rune','ingot'], hardShard: 'goblin_pyro'
        },
        {
          id: 'ch1_e4', num: 4, name: 'ТРОН ЛОРДА ЛАВЫ', icon: 'boss_lava', isBossEp: true, scale: 1.36,
          waves: [['ash_bomber','golem'], ['golem','goblin','ash_bomber'], ['boss_lava','ash_bomber','imp']],
          gold: 480, sparks: 380, seals: 26, mats: ['ember','core','ingot'], hardShard: 'lord_lava'
        }
      ]
    },
    {
      id: 'ch2', num: 2, title: 'ЛЕДЯНАЯ ЦИТАДЕЛЬ', bg: 'bg_cryo', map: 'ui_map_ch2', cover: 'boss_cryo', accent: '#1cc4ff',
      desc: 'Застывший Северный квартал под стеной синего льда. За прозрачным затвором ждёт тайна приказа Верхней Кузни.',
      episodes: [
        {
          id: 'ch2_e1', num: 1, name: 'МОРОЗНЫЙ ПЕРЕВАЛ', icon: 'enemy_lich', scale: 1.82,
          waves: [['frost_sapper','frost_imp'], ['cryo_guard','frost_imp'], ['cryo_guard','frost_sapper','frost_imp']],
          gold: 380, sparks: 300, seals: 18, mats: ['frost','ingot'], hardShard: 'iskra'
        },
        {
          id: 'ch2_e2', num: 2, name: 'ХРУСТАЛЬНЫЙ ЗАЛ', icon: 'enemy_golem', scale: 2.04,
          waves: [['cryo_guard','golem'], ['lich','cryo_guard','lich'], ['cryo_guard','lich','lich']],
          gold: 440, sparks: 350, seals: 20, mats: ['frost','rune'], hardShard: 'valkyrie'
        },
        {
          id: 'ch2_e3', num: 3, name: 'БАШНЯ БУРАНА', icon: 'enemy_lich', scale: 2.26,
          waves: [['lich','cryo_guard','golem'], ['cryo_guard','lich','cryo_guard'], ['lich','cryo_guard','lich']],
          gold: 510, sparks: 410, seals: 22, mats: ['frost','rune','core'], hardShard: 'freya'
        },
        {
          id: 'ch2_e4', num: 4, name: 'СЕРДЦЕ ЛЕДНИКА', icon: 'boss_cryo', isBossEp: true, scale: 2.55,
          waves: [['frost_sapper','frost_imp'], ['cryo_guard','frost_sapper','frost_imp'], ['boss_cryo','frost_sapper','frost_imp']],
          gold: 680, sparks: 520, seals: 25, mats: ['frost','core','rune'], hardShard: 'ash_dragon'
        }
      ]
    },
    {
      id: 'ch3', num: 3, title: 'ХРЕБЕТ ДРАКОНА', bg: 'bg_dragon', map: 'ui_map_ch3', cover: 'boss_dragon', accent: '#ffae24',
      desc: 'Обгоревший мост над пропастью Разлома. Последний кордон, за которым кончается ложь и начинается спуск вниз.',
      episodes: [
        {
          id: 'ch3_e1', num: 1, name: 'ГНЕЗДО ПЕПЛА', icon: 'enemy_goblin', scale: 2.72,
          waves: [['dragonkin','cinder_wyrm','ash_bomber'], ['ash_drake','dragonkin'], ['dragonkin','cinder_wyrm','ash_drake']],
          gold: 540, sparks: 430, seals: 24, mats: ['ember','rune','essence'], hardShard: 'alchemist'
        },
        {
          id: 'ch3_e2', num: 2, name: 'ОБСИДИАНОВЫЙ КАНЬОН', icon: 'enemy_golem', scale: 2.96,
          waves: [['golem','ash_drake','ash_bomber'], ['ash_drake','ash_drake','golem'], ['golem','ash_drake','ash_bomber']],
          gold: 620, sparks: 490, seals: 26, mats: ['ingot','core','essence'], hardShard: 'valkyrie'
        },
        {
          id: 'ch3_e3', num: 3, name: 'КРЫЛО БУРИ', icon: 'enemy_lich', scale: 3.18,
          waves: [['ash_drake','ash_bomber','golem'], ['ash_drake','lich','ash_drake'], ['golem','ash_drake','ash_bomber','imp']],
          gold: 720, sparks: 560, seals: 28, mats: ['rune','core','ember'], hardShard: 'lord_lava'
        },
        {
          id: 'ch3_e4', num: 4, name: 'ПИК ДРАКОНА', icon: 'boss_dragon', isBossEp: true, scale: 3.45,
          waves: [['dragonkin','cinder_wyrm','ash_drake'], ['golem','dragonkin','cinder_wyrm'], ['boss_dragon','dragonkin','cinder_wyrm']],
          gold: 980, sparks: 760, seals: 35, mats: ['core','ember','rune'], hardShard: 'cryo_colossus'
        }
      ]
    },
    {
      id: 'ch4', num: 4, title: 'СЕРДЦЕ БЕЗДНЫ', bg: 'bg_void', map: 'ui_map_ch4', cover: 'boss_void', accent: '#b84dff',
      desc: 'Дно Первого Горна, где глохнут шаги. В чёрной броне пустоты ждёт тот, кого отдали печи десять лет назад.',
      episodes: [
        {
          id: 'ch4_e1', num: 1, name: 'ГРАНИЦА ТЬМЫ', icon: 'enemy_lich', scale: 3.78,
          waves: [['void_acolyte','rift_imp'], ['void_cultist','rift_imp'], ['void_acolyte','void_cultist','rift_imp']],
          gold: 820, sparks: 660, seals: 32, mats: ['essence','rune'], hardShard: 'alchemist'
        },
        {
          id: 'ch4_e2', num: 2, name: 'ЗАЛ ОТРАЖЕНИЙ', icon: 'enemy_golem', scale: 4.08,
          waves: [['golem','void_cultist','lich'], ['void_cultist','golem','cryo_guard'], ['void_cultist','golem','lich','void_cultist']],
          gold: 940, sparks: 750, seals: 36, mats: ['essence','core','frost'], hardShard: 'seraphima'
        },
        {
          id: 'ch4_e3', num: 3, name: 'АЛТАРЬ ХАОСА', icon: 'boss_lava', scale: 4.36,
          waves: [['golem','void_cultist','ash_drake'], ['boss_lava','ash_bomber'], ['boss_cryo','cryo_guard']],
          gold: 1120, sparks: 880, seals: 42, mats: ['essence','core','rune'], hardShard: 'void_lord'
        },
        {
          id: 'ch4_e4', num: 4, name: 'ПОВЕЛИТЕЛЬ БЕЗДНЫ', icon: 'boss_void', isBossEp: true, scale: 4.35,
          waves: [['void_acolyte','rift_imp'], ['void_cultist','void_acolyte','rift_imp'], ['boss_void','void_acolyte','rift_imp']],
          gold: 1600, sparks: 1250, seals: 60, mats: ['essence','core','rune'], hardShard: 'void_lord'
        }
      ]
    },
    {
      id: 'ch5', num: 5, title: 'ПЕРВЫЙ ГОРН', bg: 'bg_prime', map: 'ui_map_ch5', cover: 'boss_prime', accent: '#ffd84a',
      desc: 'Собор золотого железа под фундаментом Цитадели. Испытание Первоколосса — и затвор, скрывающий истинный механизм Горна.',
      episodes: [
        {
          id: 'ch5_e1', num: 1, name: 'ЗАЛ НАКОВАЛЕН', icon: 'enemy_golem', scale: 4.95,
          waves: [['prime_sentinel','ash_bomber','golem'], ['boss_lava','ash_drake'], ['prime_sentinel','void_cultist','ash_drake']],
          gold: 1180, sparks: 940, seals: 44, mats: ['core','ember','rune'], hardShard: 'lord_lava'
        },
        {
          id: 'ch5_e2', num: 2, name: 'КУЗНЯ ТИТАНОВ', icon: 'enemy_lich', scale: 5.20,
          waves: [['prime_sentinel','cryo_guard','lich'], ['boss_cryo','cryo_guard'], ['prime_sentinel','cryo_guard','void_cultist']],
          gold: 1320, sparks: 1040, seals: 48, mats: ['core','frost','essence'], hardShard: 'cryo_colossus'
        },
        {
          id: 'ch5_e3', num: 3, name: 'ПЕПЕЛЬНЫЙ СВОД', icon: 'boss_dragon', scale: 5.46,
          waves: [['prime_sentinel','ash_drake','void_cultist'], ['boss_dragon','ash_drake'], ['boss_lava','prime_sentinel']],
          gold: 1480, sparks: 1160, seals: 54, mats: ['core','essence','rune'], hardShard: 'ash_dragon'
        },
        {
          id: 'ch5_e4', num: 4, name: 'СЕРДЦЕ ПЕРВОГО ГОРНА', icon: 'boss_prime', isBossEp: true, scale: 5.75,
          waves: [['prime_sentinel','void_cultist','ash_drake'], ['boss_void','void_cultist'], ['boss_prime','prime_sentinel','void_cultist']],
          gold: 2100, sparks: 1650, seals: 80, mats: ['core','essence','rune'], hardShard: 'prime_colossus'
        }
      ]
    },
    {
      id: 'ch6', num: 6, title: 'ЗА ГРАНЬЮ РАЗЛОМА', bg: 'bg_astral', map: 'ui_map_ch6', cover: 'boss_astral', accent: '#c45cff',
      desc: 'Звёздная пропасть за вскрытым шлюзом. Бронзовые кольца Астролябии и тот, кто семь веков назад вписал жертву в чертёж.',
      episodes: [
        {
          id: 'ch6_e1', num: 1, name: 'ЦЕПИ ПУСТОТЫ', icon: 'enemy_astral_golem', scale: 6.05,
          waves: [['astral_golem','astral_weaver','void_cultist'], ['boss_void','astral_weaver'], ['astral_golem','astral_weaver','prime_sentinel']],
          gold: 1580, sparks: 1240, seals: 58, mats: ['core','essence','rune'], hardShard: 'vulcan'
        },
        {
          id: 'ch6_e2', num: 2, name: 'ОБСЕРВАТОРИЯ ЭПОХ', icon: 'enemy_astral_weaver', scale: 6.32,
          waves: [['astral_golem','astral_weaver','cryo_guard'], ['boss_cryo','astral_golem'], ['astral_weaver','astral_golem','void_cultist']],
          gold: 1740, sparks: 1380, seals: 64, mats: ['core','essence','frost'], hardShard: 'vector'
        },
        {
          id: 'ch6_e3', num: 3, name: 'КОЛЬЦА АСТРОЛЯБИИ', icon: 'boss_prime', scale: 6.58,
          waves: [['astral_golem','astral_weaver','ash_drake'], ['boss_dragon','boss_void'], ['boss_prime','astral_weaver']],
          gold: 1950, sparks: 1540, seals: 72, mats: ['core','essence','ember'], hardShard: 'selena'
        },
        {
          id: 'ch6_e4', num: 4, name: 'ПРЕСТОЛ АРХИТЕКТОРА', icon: 'boss_astral', isBossEp: true, scale: 6.95,
          waves: [['astral_golem','astral_weaver','prime_sentinel'], ['boss_prime','astral_weaver'], ['boss_astral','astral_golem','astral_weaver']],
          gold: 2800, sparks: 2200, seals: 110, mats: ['core','essence','rune'], hardShard: 'astral_architect'
        }
      ]
    }
  ],

  // Daily Rotating Modes
  DAILY_FORGE_ORDERS: [
    { id: 'day_inferno',     name: 'ДЕНЬ РАЗДУТЫХ МЕХОВ',     ico: 'ember',      col: '#ff7028', bonusDesc: 'Криты героев поджигают врага (2х)',               enemyRule: 'Враги +15% АТК',                     rewardGold: 400, rewardSeals: 20, rewardStarEss: 2 },
    { id: 'day_overclock',   name: 'ДЕНЬ ШЕСТЕРЁН ГОРНА',     ico: 'cls_tech',   col: '#38e8ff', bonusDesc: '+50% набора Ярости Дуэта и -1 КД за убийство',   enemyRule: 'Враги +18% СКР',                     rewardGold: 400, rewardSeals: 20, rewardStarEss: 2 },
    { id: 'day_iron_parry',  name: 'ДЕНЬ СТАЛЬНОЙ НАКОВАЛЬНИ', ico: 'cls_steel', col: '#62d4ff', bonusDesc: 'Идеальный блок бьёт ×2 и даёт +12% щита отряду', enemyRule: 'Враги стартуют с 15% щитом',         rewardGold: 400, rewardSeals: 20, rewardStarEss: 2 },
    { id: 'day_glass_forge', name: 'ДЕНЬ КРИТИЧЕСКОГО НАКАЛА', ico: 'crit_burst', col: '#ffd84a', bonusDesc: 'Все стороны: +30% урона и +20% шанса крита',     enemyRule: 'Смертельный накал для обеих сторон', rewardGold: 400, rewardSeals: 20, rewardStarEss: 2 },
    { id: 'day_frost_rift',  name: 'ДЕНЬ АСТРАЛЬНОЙ СТУЖИ',   ico: 'frost',      col: '#c464ff', bonusDesc: 'Стихийные Реакции +45% урона + Сфера Горна',     enemyRule: 'Враги +15% HP',                      rewardGold: 400, rewardSeals: 20, rewardStarEss: 2 },
    { id: 'day_titan_hunt',  name: 'ДЕНЬ ОХОТЫ НА КОЛОССОВ',  ico: 'boss_crown', col: '#ffae36', bonusDesc: '+25% по пробитому боссу и +1 Зв. Эсс. за пробой', enemyRule: 'У боссов +1 очко Пробоя',           rewardGold: 400, rewardSeals: 20, rewardStarEss: 2 }
  ],

  DAILY_DUNGEON_MAX: 2,
  DAILY_CONTRACTS: [
    { id: 'dc_break', title: 'Сломать 2 части босса', rewardGold: 220 },
    { id: 'dc_quench', title: 'Активировать ЗАКАЛИТЬ ×3', rewardSparks: 160 },
    { id: 'dc_react', title: 'Вызвать 2 стихийные реакции', rewardGold: 180 }
  ],
  DAILY_STAGES: [
    { id: 'd_gold',   name: 'ЗОЛОТОЙ КОНВОЙ',  ico: '', bg: 'bg_lava',   desc: 'Горы Золота на прокачку и Кузню!', scale: 1.0, waves: [['ash_bomber','imp'], ['goblin','golem'], ['boss_lava','ash_bomber']], rewardGold: 950, rewardSparks: 180, mats: ['ingot','ember'] },
    { id: 'd_sparks', name: 'ИСТОЧНИК ИСКР',   ico: '', bg: 'bg_cryo',   desc: 'Заряд Искр Опыта для быстрых уровней!', scale: 1.15, waves: [['cryo_guard','lich'], ['lich','cryo_guard'], ['boss_cryo','cryo_guard']], rewardGold: 320, rewardSparks: 900, mats: ['frost','rune'] },
    { id: 'd_mats',   name: 'РУДНАЯ ЖИЛА',     ico: '', bg: 'bg_dragon', desc: 'Редкие материалы для усиления навыков!', scale: 1.35, waves: [['ash_drake','golem'], ['ash_drake','ash_bomber'], ['boss_dragon','ash_drake']], rewardGold: 420, rewardSparks: 340, mats: ['ingot','ember','frost','rune','core','essence'] }
  ],

  // Tactical Class/Rule Challenges
  CHALLENGES: [
    { id: 'c_steel',  name: 'СТЕНА И МОЛОТ',  ico: '', bg: 'bg_lava',   rule: 'Только классы Сталь и Мощь', allowedCls: ['steel','might'], scale: 1.25, waves: [['ash_bomber','golem'], ['boss_lava','ash_bomber']], rewardGold: 650, rewardSparks: 420, rewardSeals: 25, shardHero: 'valkyrie', shardQty: 5 },
    { id: 'c_noheal', name: 'БЕЗ ПОЩАДЫ',     ico: '', bg: 'bg_dragon', rule: 'Лечение в бою отключено! Пробейся уроном.', noHeal: true, scale: 1.45, waves: [['ash_drake','ash_bomber'], ['boss_dragon','ash_drake']], rewardGold: 780, rewardSparks: 500, rewardSeals: 30, shardHero: 'alchemist', shardQty: 5 },
    { id: 'c_combo',  name: 'МАСТЕР КОМБО',   ico: '', bg: 'bg_cryo',   rule: 'Враги крепче, но КОМБО-детонация бьёт ×2.2!', comboBoost: 2.2, scale: 1.55, waves: [['cryo_guard','lich'], ['boss_cryo','cryo_guard']], rewardGold: 880, rewardSparks: 580, rewardSeals: 35, shardHero: 'seraphima', shardQty: 5 },
    { id: 'c_rush',   name: 'МАРШ КОЛОССОВ',  ico: '', bg: 'bg_void',   rule: '3 Колосса подряд! Главный экзамен отряда.', scale: 1.85, waves: [['boss_lava'], ['boss_cryo'], ['boss_void']], rewardGold: 1350, rewardSparks: 950, rewardSeals: 50, shardHero: 'lord_lava', shardQty: 6 },
    { id: 'c_dragon', name: 'ОХОТА НА ДРАКОНА', ico: '', bg: 'bg_dragon', rule: 'Срази Пепельного Дракона! На арене чаще падают Сферы Горна.', orbBonus: true, scale: 1.55, waves: [['ash_drake','ash_bomber','golem'], ['boss_dragon','ash_drake']], rewardGold: 1150, rewardSparks: 780, rewardSeals: 45, shardHero: 'ash_dragon', shardQty: 6 },
    { id: 'c_vanguard', name: 'АВАНГАРД ГОРНА', ico: '', bg: 'bg_prime', rule: 'Только Ловкость, Техника и Дух! Испытание элиты.', allowedCls: ['agility','tech','spirit'], scale: 1.75, waves: [['prime_sentinel','void_cultist'], ['boss_prime','prime_sentinel']], rewardGold: 1280, rewardSparks: 880, rewardSeals: 52, shardHero: 'vulcan', shardQty: 6 },
    { id: 'c_reactions', name: 'ШТОРМ СТИХИЙ', ico: '', bg: 'bg_astral', rule: 'Стихийные Реакции наносят ×2.0 урона! Взрывай статусы.', reactBoost: 2.0, scale: 1.95, waves: [['cryo_guard','ash_bomber','void_cultist'], ['boss_void','ash_drake','cryo_guard']], rewardGold: 1420, rewardSparks: 980, rewardSeals: 58, shardHero: 'selena', shardQty: 6 },
    { id: 'c_storm_peak', name: 'ГРОЗОВОЙ ПИК', ico: '', bg: 'bg_storm', rule: 'Прорвись сквозь бурю к Колоссу Шторма! Реакции ×1.5.', reactBoost: 1.5, scale: 1.80, waves: [['storm_herald','storm_imp','storm_imp'], ['boss_storm','storm_herald','storm_imp']], rewardGold: 1380, rewardSparks: 920, rewardSeals: 54, shardHero: 'iskra', shardQty: 6 }
  ],

  // Offline Arena Leagues
  ARENA_LEAGUES: [
    { id: 'bronze', name: 'БРОНЗА',      ico: '', minPts: 0,    scale: 0.90, winPts: 35, winSeals: 10, winGold: 260,  shardHero: 'valkyrie',       shardQty: 2, bg: 'bg_cryo',   rivals: ['КУЗНЕЦ ВАРГ • СТАЛЬНОЙ КЛИН', 'КУЗНЕЦ ЛИРА • ЗАРЯ ГОРНА'],           teams: [['arena_bastion','arena_ragnar','arena_iskra'], ['arena_bastion','arena_seraphima','arena_alchemist']] },
    { id: 'silver', name: 'СЕРЕБРО',     ico: '', minPts: 150,  scale: 1.28, winPts: 40, winSeals: 16, winGold: 420,  shardHero: 'valkyrie',       shardQty: 2, bg: 'bg_lava',   rivals: ['КУЗНЕЦ ТОРН • ГРОЗОВОЙ СПЛАВ', 'КУЗНЕЦ ВЕКС • КИСЛОТНЫЙ ТИГЕЛЬ'],     teams: [['arena_valkyrie','arena_iskra','arena_bastion'], ['arena_ragnar','arena_alchemist','arena_seraphima']] },
    { id: 'gold',   name: 'ЗОЛОТО',      ico: '', minPts: 380,  scale: 1.72, winPts: 45, winSeals: 24, winGold: 640,  shardHero: 'valkyrie',       shardQty: 3, bg: 'bg_cryo',   rivals: ['МАСТЕР КАЙ • АВАНГАРД ПЛАМЕНИ', 'МАСТЕР ФРОСТ • ЛЕДЯНОЙ ЗАТВОР'],     teams: [['arena_vulcan','arena_valkyrie','arena_seraphima'], ['arena_freya','arena_vector','arena_bastion']] },
    { id: 'master', name: 'МАСТЕР',      ico: '', minPts: 700,  scale: 2.25, winPts: 50, winSeals: 35, winGold: 920,  shardHero: 'ash_dragon',     shardQty: 3, bg: 'bg_dragon', rivals: ['АРХОНТ СЕЛЕНА • ОРДЕН ЗАТМЕНИЯ', 'АРХОНТ МАГМА • КОВКА ВУЛКАНА'],     teams: [['arena_selena','arena_freya','arena_vulcan'], ['arena_lava','arena_valkyrie','arena_vector']] },
    { id: 'legend', name: 'ЛЕГЕНДА',     ico: '', minPts: 1100, scale: 2.85, winPts: 60, winSeals: 50, winGold: 1400, shardHero: 'void_lord',      shardQty: 3, bg: 'bg_void',   rivals: ['ВЛАДЫКА КРИО • ВЕЧНАЯ СТУЖА', 'ВЛАДЫКА БЕЗДНЫ • ГРАНИ РАЗЛОМА'],      teams: [['arena_cryo','arena_dragon','arena_selena'], ['arena_void','arena_lava','arena_freya']] },
    { id: 'prime',  name: 'ПЕРВОКОЛОСС', ico: '', minPts: 1600, scale: 3.45, winPts: 75, winSeals: 70, winGold: 1900, shardHero: 'prime_colossus', shardQty: 3, bg: 'bg_prime',  rivals: ['ПЕРВОКУЗНЕЦ ОРН • ПАНТЕОН', 'ХРАНИТЕЛЬ ОСИ • СУД ЭПОХ'],              teams: [['arena_prime','arena_dragon','arena_selena'], ['arena_prime','arena_void','arena_cryo']] }
  ],

  ARENA_MODS: ['tower_overheat', 'tower_aegis', 'tower_haste', 'tower_break'],

  // Citadel Base Buildings
  BASE_BUILDINGS: [
    { id: 'forge',   name: 'Великая Кузница', ico: '', maxLv: 5, baseCost: 420, bonusPerLv: 8,  desc: '+8% к Атаке всех бойцов за уровень.' },
    { id: 'bastion', name: 'Бастион Стражей', ico: '', maxLv: 5, baseCost: 420, bonusPerLv: 10, desc: '+10% к HP всех бойцов за уровень.' },
    { id: 'mine',    name: 'Шахта и Казна',   ico: '', maxLv: 5, baseCost: 360, bonusPerLv: 15, desc: '+15% к золоту и искрам в сундуке дани.' },
    { id: 'spire',   name: 'Шпиль Резонанса', ico: '', maxLv: 5, baseCost: 480, bonusPerLv: 4,  desc: 'Резонанс по 3-му герою (потолок Ур.6/12/18/24/30), +4% ст. Ярости и +4% Сфер за ур.' }
  ],

  SMELT_RECIPES: [
    { id: 'sm_rune',    from: 'ingot', fromQty: 3, gold: 80,  to: 'rune',    toQty: 1, name: 'Ковка Руны Древних' },
    { id: 'sm_core',    from: 'ember', fromQty: 3, gold: 120, to: 'core',    toQty: 1, name: 'Сплав Ядра Колосса' },
    { id: 'sm_essence', from: 'frost', fromQty: 3, gold: 120, to: 'essence', toQty: 1, name: 'Дистиллят Бездны' }
  ],

  EMPIRE_ORDERS: [
    {
      id: 'anvil',
      name: 'Орден Наковальни',
      short: 'НАКОВАЛЬНЯ',
      motto: 'Сталь держит удар',
      ico: 'ord_anvil',
      emblem: 'ui_order_anvil',
      luckBonus: 4,
      col: '#4ce8ff',
      rule1: 'Старт боя: Щит 10% HP всем • Пробитие босса: Щит 10% и +15% хода.',
      rule2: 'Парирование: ответный удар 100% АТК по врагу и +12 Ярости.'
    },
    {
      id: 'ember',
      name: 'Орден Жара',
      short: 'ЖАР',
      motto: 'Перегрев — не риск, а оружие',
      ico: 'ord_ember',
      emblem: 'ui_order_ember',
      luckBonus: 4,
      col: '#ff8c24',
      rule1: 'Накал +50% быстрее • Закалка бьёт на +35% сильнее и поджигает всех.',
      rule2: 'Добивание врага: +35% хода и -1 ход КД ко всем навыкам героя.'
    },
    {
      id: 'eclipse',
      name: 'Орден Затмения',
      short: 'ЗАТМЕНИЕ',
      motto: 'Ритм и слабое место',
      ico: 'ord_eclipse',
      emblem: 'ui_order_eclipse',
      luckBonus: 8,
      col: '#d978ff',
      rule1: 'Слабые зоны босса с 1-го хода: +25% урона, доп. -1 Пробитие, +18 Ярости.',
      rule2: 'После Дуэт-Ульты следующий удар каждого героя — гарантированный КРИТ.'
    }
  ],

  CARD_CATS: [
    { id: 'hero', name: 'ГЕРОИ',      ico: 'art_cryo_anvil', col: '#4ce8ff' },
    { id: 'buff', name: 'УСИЛЕНИЯ',   ico: 'art_titan_horn', col: '#ffd84a' },
    { id: 'gear', name: 'СНАРЯЖЕНИЕ', ico: 'art_hammer',     col: '#ff8c24' },
    { id: 'perk', name: 'КЛЕЙМА',     ico: 'art_compass',    col: '#d978ff' }
  ],

  CARD_RARITIES: {
    rare:      { name: 'РЕДКАЯ',     col: '#4ce8ff', dupes: [1, 2, 3, 5, 8],  goldRefund: 120 },
    epic:      { name: 'ЭПИЧЕСКАЯ',  col: '#d978ff', dupes: [1, 2, 3, 4, 6],  goldRefund: 220 },
    legendary: { name: 'ЛЕГЕНДАРНАЯ',col: '#ffd84a', dupes: [1, 1, 2, 3, 5],  goldRefund: 380 },
    mythic:    { name: '★ МИФИК ★',  col: '#4cf4ff', dupes: [1, 1, 1, 2, 3],  goldRefund: 600 }
  },

  FORGE_CARDS: [
    // ПЕРСЫ (Hero Cards)
    { id: 'card_cryo_anvil', art: 'ui_card_art_cryo_anvil',  cat: 'hero', rar: 'rare',      ico: 'art_cryo_anvil',  name: 'Ледяная Наковальня',
      desc: 'Герои Стали/Мощи: +10% БРН (+2%/ур.) и контратака 40% АТК (+8%/ур.) при ударе врага.' },
    { id: 'card_ember_heart', art: 'ui_card_art_ember_heart', cat: 'hero', rar: 'epic',      ico: 'art_ember_heart', name: 'Сердце Жара',
      desc: 'Первый КРИТ каждого героя в волне вешает Ожог (2 х.) и даёт +10 (+2/ур.) Ярости.' },
    { id: 'card_void_crystal', art: 'ui_card_art_void_crystal',cat: 'hero', rar: 'legendary', ico: 'art_void_crystal',name: 'Кристалл Бездны',
      desc: 'Герои Духа/Ловкости: +14% (+3%/ур.) урона по врагам под ослаблениями и усиление пробоя щитов.' },

    // БАФФЫ (Buff Cards)
    { id: 'card_titan_horn', art: 'ui_card_art_titan_horn',  cat: 'buff', rar: 'rare',      ico: 'art_titan_horn',  name: 'Горн Титанов',
      desc: 'Старт волны: всем героям +18% (+4%/ур.) шкалы хода и АТК+ на 1 ход.' },
    { id: 'card_aegis_shield', art: 'ui_card_art_aegis_shield',cat: 'buff', rar: 'epic',      ico: 'art_aegis_shield',name: 'Щит Стойкости',
      desc: 'Первые 2 хода волны: -16% (-2%/ур.) входящего урона и +20% (+4%/ур.) к прочности всех щитов.' },
    { id: 'card_order_charm', art: 'ui_card_art_order_charm', cat: 'buff', rar: 'legendary', ico: 'art_order_charm', name: 'Оберег Ордена',
      desc: 'Старт боя: +20 (+5/ур.) Накала и +22% (+4%/ур.) урона Закалке и контратакам Ордена.' },

    // ГИРСЫ / СНАРЯГА (Gear Cards)
    { id: 'card_ether_blade', art: 'ui_card_art_ether_blade', cat: 'gear', rar: 'rare',      ico: 'art_ether_blade', name: 'Эфирный Клинок',
      desc: 'Атаки героев игнорируют 18% (+3%/ур.) Брони и дают +10% (+2%/ур.) крит-урона.' },
    { id: 'card_colossus_hammer', art: 'ui_card_art_hammer', cat: 'gear', rar: 'epic',  ico: 'art_hammer',      name: 'Молот Колосса',
      desc: 'Ульта героев снимает доп. -1 Стойкости босса и наносит +12% (+3%/ур.) урона по боссам.' },
    { id: 'card_hourglass', art: 'ui_card_art_hourglass',   cat: 'gear', rar: 'legendary', ico: 'art_hourglass',   name: 'Часы Времени',
      desc: 'Каждые 3 хода отряда: -1 ход КД всех навыков активному герою и +20% (+3%/ур.) хода.' },

    // ПЕРКИ (Perk Cards)
    { id: 'card_compass', art: 'ui_card_art_compass',     cat: 'perk', rar: 'rare',      ico: 'art_compass',     name: 'Рунический Компас',
      desc: '+14 (+4/ур.) Удачи отряда (шанс карт/крита) и +18% (+4%/ур.) Золота и Искр с побед.' },
    { id: 'card_eclipse_eye', art: 'ui_card_art_eclipse_eye', cat: 'perk', rar: 'epic',      ico: 'art_eclipse_eye', name: 'Око Затмения',
      desc: 'Попадание в Слабую зону босса: +25% (+5%/ур.) урона и лечение всего отряда на 7% HP.' },
    { id: 'card_soul_chalice', art: 'ui_card_art_soul_chalice',cat: 'perk', rar: 'legendary', ico: 'art_soul_chalice',name: 'Горнило Душ',
      desc: 'Добивание врага лечит самого раненого героя на 10% (+2%/ур.) HP и даёт +14 Ярости.' },

    // МИФИЧЕСКИЕ КАРТЫ v14.7 (+1 В КАЖДУЮ КАТЕГОРИЮ)
    { id: 'card_colossus_heart', art: 'ui_card_art_colossus_heart', cat: 'hero', rar: 'legendary', ico: 'art_ember_heart', name: 'Сердце Колосса',
      desc: 'Герои-Колоссы и Авангард: +12% (+3%/ур.) АТК и +10% (+2%/ур.) макс. HP в бою.' },
    { id: 'card_aurora_banner', art: 'ui_card_art_aurora_banner', cat: 'buff', rar: 'legendary', ico: 'art_aegis_shield', name: 'Знамя Сияния',
      desc: 'Старт волны: снимает 1 ослабление с отряда и накладывает Щит 10% (+2%/ур.) от макс. HP.' },
    { id: 'card_rift_gauntlet', art: 'ui_card_art_rift_gauntlet', cat: 'gear', rar: 'legendary', ico: 'art_void_crystal', name: 'Перчатка Разлома',
      desc: 'Стихийные Реакции наносят +16% (+3%/ур.) урона и снимают +1 щит Стойкости босса.' },
    { id: 'card_prime_edict', art: 'ui_card_art_prime_edict', cat: 'perk', rar: 'legendary', ico: 'art_order_charm', name: 'Указ Первокузнеца',
      desc: 'Старт боя: +14 (+3/ур.) Ярости Дуэта и +15% (+3%/ур.) урона Дуэт-Ульте.' }
  ],

  TOWER_FLOORS: [
    { floor: 1,  name: 'ПОРОГ БАШНИ',     bg: 'bg_lava',   scale: 0.90, waves: [['imp','goblin'], ['goblin','golem']], gold: 220, sparks: 180, seals: 8 },
    { floor: 2,  name: 'ЗАЛ ИСКР',        bg: 'bg_lava',   scale: 1.05, waves: [['ash_bomber','golem'], ['goblin','ash_bomber','imp']], gold: 260, sparks: 210, seals: 10 },
    { floor: 3,  name: 'МОРОЗНЫЙ ЯРУС',   bg: 'bg_cryo',   scale: 1.20, waves: [['cryo_guard','lich'], ['cryo_guard','lich','golem']], gold: 310, sparks: 250, seals: 12 },
    { floor: 4,  name: 'КУЗНЯ ТЕНЕЙ',     bg: 'bg_cryo',   scale: 1.35, waves: [['cryo_guard','lich'], ['lich','cryo_guard','golem']], gold: 360, sparks: 290, seals: 14 },
    { floor: 5,  name: 'СТРАЖ ЯРУСА I',   bg: 'bg_lava',   scale: 1.50, isBoss: true, waves: [['goblin','golem'], ['boss_lava','imp']], gold: 560, sparks: 420, seals: 25, shardHero: 'lord_lava', shardQty: 5 },
    { floor: 6,  name: 'КАНЬОН ВЕТРОВ',   bg: 'bg_dragon', scale: 1.68, waves: [['ash_drake','ash_bomber','imp'], ['golem','ash_drake','ash_bomber']], gold: 440, sparks: 350, seals: 16 },
    { floor: 7,  name: 'ОБСИДИАН-ЗАЛ',    bg: 'bg_dragon', scale: 1.85, waves: [['golem','ash_drake'], ['ash_drake','golem','ash_bomber']], gold: 500, sparks: 400, seals: 18 },
    { floor: 8,  name: 'ЛЕДЯНОЙ ШПИЛЬ',   bg: 'bg_cryo',   scale: 2.02, waves: [['cryo_guard','lich','cryo_guard'], ['cryo_guard','lich','lich']], gold: 560, sparks: 450, seals: 20 },
    { floor: 9,  name: 'РАЗЛОМ ПЕПЛА',    bg: 'bg_void',   scale: 2.20, waves: [['void_cultist','golem','lich'], ['void_cultist','lich','ash_bomber','imp']], gold: 640, sparks: 520, seals: 22 },
    { floor: 10, name: 'СТРАЖ ЯРУСА II',  bg: 'bg_cryo',   scale: 2.40, isBoss: true, waves: [['cryo_guard','lich'], ['boss_cryo','cryo_guard']], gold: 880, sparks: 680, seals: 35, shardHero: 'cryo_colossus', shardQty: 6 },
    { floor: 11, name: 'ПИК ПЛАМЕНИ',     bg: 'bg_dragon', scale: 2.62, waves: [['ash_drake','golem','ash_bomber'], ['boss_lava','ash_drake']], gold: 760, sparks: 600, seals: 25 },
    { floor: 12, name: 'ЧЕРТОГ СТУЖИ',    bg: 'bg_cryo',   scale: 2.85, isBoss: true, waves: [['cryo_guard','golem','lich'], ['boss_cryo','cryo_guard']], gold: 840, sparks: 660, seals: 28, shardHero: 'freya', shardQty: 6 },
    { floor: 13, name: 'ТРОПА ДРАКОНА',   bg: 'bg_dragon', scale: 3.10, isBoss: true, waves: [['ash_drake','golem','ash_bomber'], ['boss_dragon','ash_drake']], gold: 980, sparks: 780, seals: 36, shardHero: 'ash_dragon', shardQty: 6 },
    { floor: 14, name: 'ПРЕДВРАТЬЕ ТЬМЫ', bg: 'bg_void',   scale: 3.35, waves: [['boss_lava','imp'], ['boss_cryo','lich']], gold: 1100, sparks: 860, seals: 38 },
    { floor: 15, name: 'ВЕРШИНА КОЛОССОВ',bg: 'bg_void',   scale: 3.65, isBoss: true, waves: [['boss_dragon','ash_drake'], ['boss_void','void_cultist','golem']], gold: 1800, sparks: 1400, seals: 75, shardHero: 'void_lord', shardQty: 10 },
    { floor: 16, name: 'ПОРОГ ПЕРВОГО ГОРНА', bg: 'bg_lava',   scale: 3.72, mythic: true, mutator: 'tower_overheat', waves: [['golem','lich','goblin'], ['boss_lava','imp','goblin']], gold: 1250, sparks: 980, seals: 42 },
    { floor: 17, name: 'РУННЫЙ БАСТИОН',      bg: 'bg_cryo',   scale: 3.78, mythic: true, mutator: 'tower_aegis',    waves: [['cryo_guard','golem','lich'], ['boss_cryo','cryo_guard']], gold: 1320, sparks: 1040, seals: 45 },
    { floor: 18, name: 'ВИХРЬ ШЕСТЕРЁН',      bg: 'bg_dragon', scale: 3.84, mythic: true, mutator: 'tower_haste',    waves: [['ash_drake','ash_bomber','lich'], ['boss_dragon','ash_drake']], gold: 1400, sparks: 1100, seals: 48 },
    { floor: 19, name: 'МОЛОТ РАЗЛОМА',       bg: 'bg_void',   scale: 3.90, mythic: true, mutator: 'tower_break',    waves: [['void_cultist','golem','lich'], ['boss_void','void_cultist']], gold: 1480, sparks: 1160, seals: 52 },
    { floor: 20, name: 'СТРАЖ ЯРУСА III',     bg: 'bg_dragon', scale: 3.96, mythic: true, isBoss: true, mutator: 'tower_aegis', waves: [['boss_lava','imp'], ['boss_dragon','lich','golem']], gold: 2150, sparks: 1680, seals: 85, shardHero: 'ash_dragon', shardQty: 10 },
    { floor: 21, name: 'ПЛАВИЛЬНЯ ТИТАНОВ',   bg: 'bg_lava',   scale: 4.15, mythic: true, mutator: 'tower_overheat', waves: [['golem','goblin','lich'], ['boss_lava','lich','imp']], gold: 1580, sparks: 1240, seals: 56 },
    { floor: 22, name: 'ХРУСТАЛЬНЫЙ ЩИТ',     bg: 'bg_cryo',   scale: 4.30, mythic: true, mutator: 'tower_aegis',    waves: [['lich','golem','goblin'], ['boss_cryo','lich','imp']], gold: 1660, sparks: 1300, seals: 58 },
    { floor: 23, name: 'ГРОЗОВОЙ ПОРТАЛ',     bg: 'bg_void',   scale: 4.45, mythic: true, mutator: 'tower_haste',    waves: [['void_cultist','lich','golem'], ['boss_void','void_cultist','ash_bomber']], gold: 1740, sparks: 1360, seals: 62 },
    { floor: 24, name: 'КРЕПОСТЬ НАКОВАЛЬНИ', bg: 'bg_prime',  scale: 4.60, mythic: true, mutator: 'tower_break',    waves: [['boss_lava','prime_sentinel'], ['boss_dragon','prime_sentinel']], gold: 1820, sparks: 1420, seals: 66 },
    { floor: 25, name: 'СТРАЖ ЯРУСА IV',      bg: 'bg_void',   scale: 4.78, mythic: true, isBoss: true, mutator: 'tower_haste', waves: [['boss_cryo','lich'], ['boss_void','golem','lich']], gold: 2550, sparks: 2000, seals: 105, shardHero: 'void_lord', shardQty: 12 },
    { floor: 26, name: 'КУЗНЯ ЗАТМЕНИЯ',      bg: 'bg_prime',  scale: 4.95, mythic: true, mutator: 'tower_overheat', waves: [['boss_lava','prime_sentinel'], ['boss_dragon','ash_drake','ash_bomber']], gold: 1940, sparks: 1520, seals: 72 },
    { floor: 27, name: 'ЗАЛ ВЕЧНОЙ БРОНИ',    bg: 'bg_cryo',   scale: 5.12, mythic: true, mutator: 'tower_aegis',    waves: [['boss_cryo','golem'], ['boss_void','lich']], gold: 2040, sparks: 1600, seals: 76 },
    { floor: 28, name: 'ХРОНО-КОЛОССАЛИУМ',   bg: 'bg_prime',  scale: 5.30, mythic: true, mutator: 'tower_haste',    waves: [['boss_dragon','prime_sentinel'], ['boss_void','prime_sentinel','void_cultist']], gold: 2160, sparks: 1680, seals: 82 },
    { floor: 29, name: 'ПРЕДТРОНЬЕ ГОРНА',    bg: 'bg_prime',  scale: 5.50, mythic: true, mutator: 'tower_overheat', waves: [['boss_lava','boss_cryo'], ['boss_dragon','lich']], gold: 2300, sparks: 1800, seals: 90 },
    { floor: 30, name: 'ТРОН ПЕРВОКОЛОССА',   bg: 'bg_prime',  scale: 5.85, mythic: true, isBoss: true, mutator: 'tower_break', waves: [['boss_void','void_cultist'], ['boss_prime','prime_sentinel','void_cultist']], gold: 3200, sparks: 2600, seals: 140, shardHero: 'prime_colossus', shardQty: 20 }
  ],

  TOWER_MUTATORS: {
    tower_overheat: { id: 'tower_overheat', name: 'РАСКАЛЁННЫЙ ПОЛ',  short: 'Враги горят и +10% АТК • Герои +20% крит-урон',       ico: 'ember',      col: '#ff6a1c', tagCls: 'is-orange' },
    tower_aegis:    { id: 'tower_aegis',    name: 'РУННЫЕ ЩИТЫ',      short: 'Враги: щит 18% • Слом щита/пробой = +20% хода отряду', ico: 'shield',     col: '#38d8ff', tagCls: 'is-cyan'   },
    tower_haste:    { id: 'tower_haste',    name: 'ВИХРЬ ХРОНОСА',    short: 'Все +25 СКР • Отряд +1 заряд Горна на старте',         ico: 'crit_burst', col: '#ffd826', tagCls: 'is-gold'   },
    tower_break:    { id: 'tower_break',    name: 'ИСПЫТАНИЕ ПРОБОЯ', short: 'Боссы +2 Пробоя • Пробитые +35% урона • Парир = Сфера',ico: 'anvil',      col: '#ff475e', tagCls: 'is-red'    }
  },

  WORLD_RAID_TURNS: 15,

  WORLD_RAID_BOSSES: [
    { id: 'raid_lava',   enemyId: 'boss_lava',   name: 'ТИТАН ВУЛКАНА',     bg: 'bg_lava',   shardHero: 'lord_lava',      mutator: 'tower_overheat', rule: 'Жар Разлома: +20% крит-урон отряда, но Титан бьёт сильнее. Пробивай фазы!' },
    { id: 'raid_cryo',   enemyId: 'boss_cryo',   name: 'ЛЕДЯНОЙ ТИТАН',     bg: 'bg_cryo',   shardHero: 'cryo_colossus',  mutator: 'tower_aegis',    rule: 'Ледяной Оплот: пробитие щитов даёт +20% хода отряду. Срывай Заморозку!' },
    { id: 'raid_dragon', enemyId: 'boss_dragon', name: 'ДРАКОНИЙ ТИТАН',    bg: 'bg_dragon', shardHero: 'ash_dragon',     mutator: 'tower_overheat', rule: 'Огненный Шквал: массовое Горение — комбинируй Льдом для Термошока!' },
    { id: 'raid_void',   enemyId: 'boss_void',   name: 'ТИТАН БЕЗДНЫ',      bg: 'bg_void',   shardHero: 'void_lord',      mutator: 'tower_haste',    rule: 'Вихрь Разлома: +25 СКР всем и +1 заряд Горна на старте. Цепи Комбо решают!' },
    { id: 'raid_prime',  enemyId: 'boss_prime',  name: 'ПЕРВОРОДНЫЙ ТИТАН', bg: 'bg_prime',  shardHero: 'prime_colossus', mutator: 'tower_break',    rule: 'Испытание Пробоя: +35% урона по Пробитому Титану, парирование даёт Сферу!' },
    { id: 'raid_astral', enemyId: 'boss_astral', name: 'АРХИТЕКТОР РАЗЛОМА', bg: 'bg_astral', shardHero: 'astral_architect', mutator: 'tower_haste', rule: 'Астральный Предел: +25 СКР всем и призыв Сфер Бездны — взрывай Метки и Пробой!' }
  ],

  // 10 Raid Chests calibrated via Python balance sim so 10/10 takes ~2.2-3.0 strong active runs
  WORLD_RAID_CHESTS: [
    { id: 1,  mult: 0.28, tier: 1, gold: 240,  sparks: 180,  seals: 10, mats: { ingot: 2 },             shards: 1 },
    { id: 2,  mult: 0.58, tier: 1, gold: 320,  sparks: 240,  seals: 14, mats: { ember: 2 },             shards: 1 },
    { id: 3,  mult: 0.92, tier: 1, gold: 420,  sparks: 320,  seals: 18, mats: { frost: 2 },             shards: 2 },
    { id: 4,  mult: 1.32, tier: 1, gold: 520,  sparks: 400,  seals: 22, mats: { rune: 2 },              shards: 2 },
    { id: 5,  mult: 1.78, tier: 2, gold: 680,  sparks: 520,  seals: 30, mats: { core: 2, rune: 1 },     shards: 3 },
    { id: 6,  mult: 2.28, tier: 2, gold: 820,  sparks: 640,  seals: 36, mats: { essence: 2, ember: 2 }, shards: 3 },
    { id: 7,  mult: 2.82, tier: 2, gold: 980,  sparks: 780,  seals: 44, mats: { core: 2, essence: 2 },  shards: 4 },
    { id: 8,  mult: 3.40, tier: 2, gold: 1180, sparks: 940,  seals: 54, mats: { rune: 3, core: 2 },     shards: 4 },
    { id: 9,  mult: 4.02, tier: 3, gold: 1420, sparks: 1150, seals: 66, mats: { core: 3, essence: 3 },  shards: 5 },
    { id: 10, mult: 4.70, tier: 3, gold: 1850, sparks: 1500, seals: 85, mats: { core: 4, essence: 4 },  shards: 8 }
  ],

  COLLECTION_MILESTONES: [
    { stars: 12, id: 'cm_12', name: 'Клеймо Мастера', short: '+4% Крит • +10% Кр.Ур', desc: '12★ в Коллекции: +4% шанса крита и +10% крит-урона всему отряду.' },
    { stars: 24, id: 'cm_24', name: 'Хор Кузницы',    short: 'Старт +10% Хода',       desc: '24★ в Коллекции: все герои начинают бой с +10% шкалы хода.' },
    { stars: 36, id: 'cm_36', name: 'Печать Легенд',  short: 'Крит → +4% Ярости',     desc: '36★ в Коллекции: каждый крит отряда добавляет +4% Ярости Дуэта.' },
    { stars: 48, id: 'cm_48', name: 'Венец Колоссов', short: '+1 Горн • +20% Рейд',   desc: '48★ в Коллекции: старт боя с +1 зарядом Горна и +20% золота/искр/печатей в сундуках Рейда!' }
  ],

  ADVENTURES: [
    {
      id: 'adv_meteor', name: 'КАНЬОН МЕТЕОРОВ', ico: '', bg: 'bg_lava', scale: 1.15,
      mutator: 'meteor_rain', mutatorTxt: 'Каждый 3-й ход героев с неба падает бесплатный метеор!',
      waves: [['imp','ash_bomber','goblin'], ['golem','ash_bomber','goblin'], ['boss_lava','ash_bomber']],
      gold: 420, sparks: 320, seals: 16, mats: ['ember','core'], shardHero: 'goblin_pyro', shardQty: 4
    },
    {
      id: 'adv_frost', name: 'ЛЕДЯНОЙ ПЛЕН', ico: '', bg: 'bg_cryo', scale: 1.45,
      mutator: 'frozen_ambush', mutatorTxt: 'Враги начинают каждый этап с Заморозкой — взрывай Комбо!',
      waves: [['cryo_guard','lich','golem'], ['cryo_guard','lich','cryo_guard'], ['boss_cryo','cryo_guard']],
      gold: 520, sparks: 400, seals: 20, mats: ['frost','rune'], shardHero: 'freya', shardQty: 5
    },
    {
      id: 'adv_forge', name: 'КУЗНЯ ВЕЧНОСТИ', ico: '', bg: 'bg_dragon', scale: 1.78,
      mutator: 'relic_forge', mutatorTxt: 'Удар Горна заряжается в 2× быстрее от каждого удара!',
      waves: [['ash_drake','ash_bomber','golem'], ['boss_lava','ash_bomber'], ['boss_dragon','ash_drake']],
      gold: 680, sparks: 520, seals: 26, mats: ['core','essence','rune'], shardHero: 'alchemist', shardQty: 5
    },
    {
      id: 'adv_bossrush', name: 'ОХОТА НА КОЛОССОВ', ico: '', bg: 'bg_void', scale: 2.15,
      mutator: 'boss_rush', mutatorTxt: '3 Босса подряд! Герои стартуют с +20% хода, боссы +15% АТК.',
      waves: [['boss_lava','ash_bomber'], ['boss_cryo','cryo_guard'], ['boss_void','void_cultist']],
      gold: 980, sparks: 760, seals: 40, mats: ['core','essence','rune'], shardHero: 'valkyrie', shardQty: 6
    },
    {
      id: 'adv_astral', name: 'АСТРАЛЬНЫЙ ШТОРМ', ico: '', bg: 'bg_astral', scale: 2.45,
      mutator: 'astral_surge', mutatorTxt: 'Астральный вихрь: старт волны спавнит Сферу Бездны/Солнца, Реакции +35%!',
      waves: [['astral_golem','astral_weaver','void_cultist'], ['boss_dragon','astral_golem'], ['boss_prime','astral_weaver','astral_golem']],
      gold: 1350, sparks: 1050, seals: 55, mats: ['core','essence','rune'], shardHero: 'vector', shardQty: 7
    }
  ],

  QUESTS: [
    { id: 'q_win1',   name: 'Первая Победа',      ico: '', desc: 'Одержать 1 победу в любом режиме боя', stat: 'wins',       goal: 1,   gold: 250, sparks: 200, seals: 10, shardHero: 'valkyrie', shardQty: 4 },
    { id: 'q_win5',   name: 'Ветеран Пределов',   ico: '', desc: 'Одержать 5 побед в любых боях', stat: 'wins',       goal: 5,   gold: 450, sparks: 350, seals: 15, shardHero: 'valkyrie', shardQty: 6 },
    { id: 'q_combo3', name: 'Искусство Комбо',    ico: '', desc: 'Выполнить 3 Комбо-детонации в боях', stat: 'combos',     goal: 3,   gold: 350, sparks: 300, seals: 15, shardHero: 'seraphima', shardQty: 5 },
    { id: 'q_forge3', name: 'Сила Наковальни',    ico: '', desc: 'Применить «Удар Горна» 3 раза в боях', stat: 'forgeUses',  goal: 3,   gold: 400, sparks: 300, seals: 15, shardHero: 'seraphima', shardQty: 5 },
    { id: 'q_ch1',    name: 'Падение Лорда Лавы', ico: '', desc: 'Победить Лорда Лавы (Глава 1, Эпизод 4)', stat: 'ch1Clear',   goal: 1,   gold: 600, sparks: 450, seals: 25, shardHero: 'lord_lava', shardQty: 8 },
    { id: 'q_ch2',    name: 'Слом Ледника',       ico: '', desc: 'Победить Крио-Колосса (Глава 2, Эпизод 4)', stat: 'ch2Clear',   goal: 1,   gold: 850, sparks: 650, seals: 35, shardHero: 'cryo_colossus', shardQty: 10 },
    { id: 'q_arena3', name: 'Гладиатор Арены',    ico: '', desc: 'Одержать 3 победы на Турнирной Арене', stat: 'arenaWins',  goal: 3,   gold: 550, sparks: 420, seals: 25, shardHero: 'alchemist', shardQty: 6 },
    { id: 'q_upg5',   name: 'Мастер Закалки',     ico: '', desc: 'Сделать 5 улучшений героев, навыков или Базы', stat: 'upgrades',   goal: 5,   gold: 420, sparks: 380, seals: 15, shardHero: 'goblin_pyro', shardQty: 6 },
    { id: 'q_stars12',name: 'Идеальный Тактик',   ico: '', desc: 'Собрать 12 звёзд в сюжетных главах', stat: 'totalStars', goal: 12,  gold: 700, sparks: 550, seals: 30, shardHero: 'lord_lava', shardQty: 10 },
    { id: 'q_ch4',    name: 'Повелитель Горна',   ico: '', desc: 'Победить Лорда Бездны (Глава 4, Эпизод 4)', stat: 'ch4Clear',   goal: 1,   gold: 1500, sparks: 1200, seals: 60, shardHero: 'void_lord', shardQty: 15 },
    { id: 'q_tow5',   name: 'Штурм Башни (5 эт.)',ico: '', desc: 'Пройти 5-й этаж Башни Колоссов', stat: 'towerBest',  goal: 5,   gold: 650, sparks: 520, seals: 30, shardHero: 'valkyrie', shardQty: 6 },
    { id: 'q_smelt2', name: 'Мастер Тигля',       ico: '', desc: 'Переплавить 2 редких материала в Тигле на Базе', stat: 'smelts',     goal: 2,   gold: 400, sparks: 350, seals: 20, shardHero: 'alchemist', shardQty: 6 },
    { id: 'q_relic1', name: 'Хранитель Реликвий', ico: '', desc: 'Выковать 1 Реликвию Горна в карточке героя', stat: 'relicsForged', goal: 1, gold: 520, sparks: 420, seals: 25, shardHero: 'goblin_pyro', shardQty: 6 },
    { id: 'q_adv2',   name: 'Искатель Приключений',ico: '', desc: 'Пройти 2 похода в разделе «Приключения»', stat: 'advWins',      goal: 2, gold: 680, sparks: 540, seals: 32, shardHero: 'seraphima', shardQty: 6 },
    { id: 'q_ch5',    name: 'Сердце Первого Горна',ico: '', desc: 'Победить Первоколосса (Глава 5, Эпизод 4)', stat: 'ch5Clear',     goal: 1, gold: 2200, sparks: 1800, seals: 90, shardHero: 'prime_colossus', shardQty: 15 },
    { id: 'q_stars36',name: 'Хранитель Хроник',   ico: '', desc: 'Собрать 36 звёзд в сюжетных главах', stat: 'totalStars',   goal: 36, gold: 1400, sparks: 1100, seals: 55, shardHero: 'ash_dragon', shardQty: 15 },
    { id: 'q_tow15',  name: 'Покоритель Башни (15 эт.)', ico: '', desc: 'Пройти 15-й этаж Башни Колоссов', stat: 'towerBest', goal: 15, gold: 1400, sparks: 1100, seals: 60, shardHero: 'ash_dragon', shardQty: 12 },
    { id: 'q_tow30',  name: 'Владыка Вершины (30 эт.)',  ico: '', desc: 'Пройти 30-й этаж Мифической Башни', stat: 'towerBest', goal: 30, gold: 3000, sparks: 2400, seals: 120, shardHero: 'prime_colossus', shardQty: 25 },
    { id: 'q_spire',  name: 'Пробуждение Шпиля (Ур.3)',  ico: '', desc: 'Улучшить «Шпиль Резонанса» на Базе до Ур.3', stat: 'spireLv',   goal: 3,  gold: 1600, sparks: 1200, seals: 65,  shardHero: 'prime_colossus', shardQty: 10 },
    { id: 'q_ar_pr',  name: 'Лига Первоколосса (1600)',  ico: '', desc: 'Набрать 1600 очков на Турнирной Арене', stat: 'arenaPts',  goal: 1600, gold: 2400, sparks: 1800, seals: 100, shardHero: 'prime_colossus', shardQty: 15 },
    { id: 'q_raid1',  name: 'Удар по Титану (3 Рейда)',  ico: '', desc: 'Совершить 3 захода в Мировой Рейд Титана', stat: 'raidRuns',  goal: 3,    gold: 1200, sparks: 900,  seals: 50,  shardHero: 'ash_dragon',     shardQty: 10 },
    { id: 'q_coll36', name: 'Мастер Коллекции (36★)',    ico: '', desc: 'Собрать 36★ суммарно на всех открытых героях', stat: 'collStars', goal: 36,   gold: 2000, sparks: 1500, seals: 85,  shardHero: 'prime_colossus', shardQty: 12 },
    { id: 'q_ch6',    name: 'Престол Архитектора (Гл. 6)',ico: '', desc: 'Победить Архитектора Разлома в финале Главы 6', stat: 'ch6Clear',  goal: 1,    gold: 2600, sparks: 2000, seals: 110, shardHero: 'astral_architect', shardQty: 10 }
  ],

  // v12.7: 7-Day Login Streak Calendar Rewards
  LOGIN_REWARDS: [
    { day: 1, title: '400 Золота + 250 Искр',   badge: 'ДЕНЬ 1', gold: 400,  sparks: 250, seals: 0,  col: '#ffd84a', ico: 'gold' },
    { day: 2, title: '12 Печатей + 6 Слитков',  badge: 'ДЕНЬ 2', gold: 0,    sparks: 0,   seals: 12, mat: 'ingot', matQty: 6, col: '#38e8ff', ico: 'seals' },
    { day: 3, title: '650 Золота + 450 Искр',   badge: 'ДЕНЬ 3', gold: 650,  sparks: 450, seals: 0,  col: '#ff9624', ico: 'sparks' },
    { day: 4, title: 'Валькирия ×5 + 12 Печатей', badge: 'ДЕНЬ 4', gold: 0,  sparks: 0,   seals: 12, shardHero: 'valkyrie', shardQty: 5, col: '#ff66c4', ico: 'dna' },
    { day: 5, title: '950 Золота + 4 Ядра',     badge: 'ДЕНЬ 5', gold: 950,  sparks: 500, seals: 0,  mat: 'core', matQty: 4, col: '#c45cff', ico: 'core' },
    { day: 6, title: '20 Печатей + Чертёж',     badge: 'ДЕНЬ 6', gold: 300,  sparks: 0,   seals: 20, blueprint: 'forge', col: '#5cff9d', ico: 'anvil' },
    { day: 7, title: 'КОРОЛЕВСКИЙ СУНДУК + 1500 ЗОЛ.', badge: 'ДЕНЬ 7 ★', gold: 1500, sparks: 800, seals: 25, shardHero: 'ash_dragon', shardQty: 6, freeGrandPack: true, col: '#ffe878', ico: 'star' }
  ],

  // v13.0: Endless Rift Roguelike Blessings (1-of-3 between waves)
  // === v17.8 (Act 4: 4.1): Pact of the Forge (Hades Pact of Punishment / Arknights Contingency Contract) ===
  PACT_SEALS: [
    { id: 'pact_haste',  name: 'Ускорение Титана', short: '+30% СКР',    col: '#ff6e24', desc: 'Враги получают +30% СКР, +15% хода на старте, а каждое клеймо Пакта усиливает их на +12% АТК и +10% HP.' },
    { id: 'pact_pierce', name: 'Пронзающий Жар',   short: 'ПРОБОЙ +35%', col: '#ff385c', desc: 'Все атаки врагов дополнительно пробивают +35% щитов напрямую в HP (до 75% у боссов).' },
    { id: 'pact_omen',   name: 'Первородный Омен', short: 'ОМЕН +1 СТ.', col: '#d678ff', desc: 'Боссы стартуют с Оменом Катаклизма (×1.85 урона) и +1 щитом Стойкости.' },
    { id: 'pact_parry',  name: 'Лезвие Судьи',     short: 'УЗКИЙ БЛОК',  col: '#4ce8ff', desc: 'Окно блока сужено, а пропущенный удар босса (и автобой!) бьёт +35% больнее. Идеальный блок: -2 Стойкости и +45 Стиля.' }
  ],

  // === v17.8 (Act 4: 4.2): Cursed Mythic Altars in Endless Rift (Slay the Spire / Balatro High-Risk Deals) ===
  RIFT_MYTHIC_ALTARS: [
    {
      id: 'altar_chronos', heroId: 'chronos_zero', port: 'port_chronos',
      name: 'АЛТАРЬ ХРОНОСА-0', title: 'Расколотый Маятник', col: '#4cf4ff',
      gain: 'Сброс всех КД + 1 доп. Откат Смерти на забег',
      cost: 'ЦЕНА: враги получают +20% СКР до конца Разлома'
    },
    {
      id: 'altar_morra', heroId: 'morra', port: 'port_morra',
      name: 'АЛТАРЬ МОРРЫ', title: 'Кровавая Клятва', col: '#ff385c',
      gain: '+45% крит-урона и +10% вампиризма до конца забега',
      cost: 'ЦЕНА: отряд теряет 30% текущего HP прямо сейчас'
    },
    {
      id: 'altar_hephaestion', heroId: 'hephaestion', port: 'port_hephaestion',
      name: 'АЛТАРЬ ГЕФЕСТИОНА', title: 'Перековка Шедевра', col: '#ffae36',
      gain: '+25% АТК, +20% щит каждую волну и +35% к Реакциям',
      cost: 'ЦЕНА: отдать 400 золота прямо сейчас (бесплатно при нехватке → -15% HP)'
    }
  ],

  RIFT_BLESSINGS: [
    // v2.0.0 Rule-Breaker Blessings (Hades / Balatro — every pick rewires combat mechanics!)
    { id: 'rift_greedy_furnace', name: 'Жадная Печь',        desc: 'Лимит Слитков = 7 (+2 сразу). Трата 3+ Слитков роняет Наковальню по всем врагам!', col: '#ffae24', ico: 'anvil' },
    { id: 'rift_parry_echo',     name: 'Эхо Парирования',    desc: 'Идеальный Блок даёт +2 Слитка и бьёт ледяным залпом (12% HP + Заморозка) по всем!', col: '#4ce8ff', ico: 'frost' },
    { id: 'rift_chain_shatter',  name: 'Цепной Слом',        desc: 'Слом Части босса или Пролом даёт +2 Слитка, −1 КД всему отряду и Совместку!',       col: '#ffd84a', ico: 'crit_burst' },
    { id: 'rift_overforge_nova', name: 'Сверхновая Перековка',desc: 'Любая Закалка ×2/×3 бьёт ударной волной по ВСЕМ врагам (45% урона) и вешает Метку!',col: '#ff6428', ico: 'ember' },
    { id: 'rift_ingot_engine',   name: 'Вечный Мех Горна',   desc: 'Каждую волну полные Слитки, а базовая атака даёт +2 Слитка вместо +1!',             col: '#5cff9d', ico: 'sparks' },
    { id: 'rift_vamp',           name: 'Кровавый Горн',      desc: 'Все герои получают +16% Вампиризма от урона до конца забега',                       col: '#ff4268', ico: 'ember' },
    { id: 'rift_breaker',        name: 'Крушитель Стойкости',desc: 'Боссы теряют −2 щита Стойкости и получают +25% урона в Пробитии',                   col: '#ffd84a', ico: 'anvil' },
    { id: 'rift_react',          name: 'Катаклизм Стихий',   desc: 'Стихийные Реакции бьют +45% сильнее + 2 Сферы Горна сразу!',                        col: '#c45cff', ico: 'ether_eye' },
    { id: 'rift_overclock',      name: 'Хроно-Разгон',       desc: 'Сброс всех КД отряда, +35% шкалы хода и +18% крит-шанса!',                          col: '#38e8ff', ico: 'sparks' },
    { id: 'rift_heal',           name: 'Живой Огонь',        desc: 'Лечит 45% HP всему отряду, снимает ослабления и даёт +2 Слитка',                    col: '#5cff9d', ico: 'sacred_mend' },
    { id: 'rift_revive',         name: 'Зов Феникса',        desc: 'Воскрешает павшего союзника (60% HP) или +20% макс. HP отряду',                     col: '#ffae38', ico: 'star' },
    { id: 'rift_shield',         name: 'Бастион Эгиды',      desc: 'Щит 30% от макс. HP всем союзникам + 12% ЗАЩ и +1 Слиток',                          col: '#38e8ff', ico: 'frost' },
    // Cursed Devil's Bargain Rule-Breakers!
    { id: 'rift_blood_boost', cursed: true, name: 'Кровавая Закалка',    desc: 'Закалка возвращает 1 Слиток и бьёт +40% сильнее, но стоит 10% HP героя!',        col: '#ff385c', ico: 'crit_burst' },
    { id: 'rift_glass_pact',  cursed: true, name: 'Клятва Хрусталя',     desc: '−45% макс. HP отряда, но +85% АТК и +30% Крит до конца забега!',                 col: '#ff3b5c', ico: 'crit_burst' },
    { id: 'rift_blood_forge', cursed: true, name: 'Кровавая Наковальня', desc: 'Все герои падают до 1 HP, но получают Щит 220% HP и +55% крит-урона!',           col: '#ff4268', ico: 'anvil' },
    { id: 'rift_zero_cd',     cursed: true, name: 'Безумие Хроноса',     desc: 'КД всех навыков = 0 на 2 волны и +25% СКР, но враги бьют +30% сильнее!',         col: '#d85cff', ico: 'ether_eye' },
    { id: 'rift_burn_world',  cursed: true, name: 'Пепельный Пакт',      desc: 'Каждая волна поджигает И врагов, И отряд — урон по горящим +70%!',               col: '#ff6a1c', ico: 'ember' }
  ]

});
