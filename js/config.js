/* ============================================================================
   CONFIG v4.2 — STAGE 1.1: HONEST COMBAT MATH & ANTI-STUNLOCK
   - Diminishing Break Windows: 3.6s -> 2.5s -> 1.8s -> 1.4s + 4.0s Poise Immunity
   - Escalating Boss Poise: x1.45 per Break (up to x4.2 base)
   - Boss Regular Cleave Attacks during Idle/Armor (Real Frontline Pressure!)
   - Global Shield Cap: 45% of Hero maxHp (Ends Bastion Invincibility!)
   - Controlled Damage Scaling + Soft-Cap x4.0 (Ends -15,851 Melts!)
   ============================================================================ */
window.FC = window.FC || {};

FC.CONFIG = {
  SAVE_KEY: 'forge_of_colossi_v5_2_s2_3',
  PREV_SAVE_KEYS: ['forge_of_colossi_v5_1_s2_2', 'forge_of_colossi_v5_0_s2_1', 'forge_of_colossi_v4_7_s2_3', 'forge_of_colossi_v4_6_s2_2', 'forge_of_colossi_v4_5_s2_1', 'forge_of_colossi_v4_4_s1_3', 'forge_of_colossi_v4_3_s1_2', 'forge_of_colossi_v4_2_s1_1', 'forge_of_colossi_v4_1', 'forge_of_colossi_v4_0_s3'],
  MAX_HERO_LV: 20,
  MAX_ART_ENH: 10,
  CRAFT_ART_COST: 160,
  HERO_LV_BASE: 70,
  HERO_LV_GROWTH: 1.19,

  // Honest Combat Constants (Simulated & Verified!)
  RANK_MULTS:          [1.0, 1.0, 2.2, 5.2, 11.0],
  HERO_WPN_MULTS:      [1.0, 1.0, 1.55, 2.4, 3.8],
  WPN_DURABILITY:      [5, 5, 7, 9, 12],
  TEMPER_BONUS_HITS:   3,
  TEMPER_DMG_MULT:     1.55,
  FEVER_DMG_MULT:      1.30,
  WEAK_DMG_MULT:       1.35,
  MAX_DMG_MULT:        4.00,

  // Anti-Stunlock & Shield Cap
  SHIELD_CAP_RATIO:     0.45,
  BREAK_DURS:           [3.6, 2.5, 1.8, 1.4],
  BREAK_DMG_MULT:       1.85,
  BREAK_DMG_MULT_FROST: 2.15,
  POISE_IMMUNE_SEC:     4.0,
  POISE_ESCALATE:       1.45,
  POISE_MAX_CAP_MULT:   4.2,

  // Stage 1.2: Real Cost of Mistakes & Anti-Spam Rhythm
  FORGE_REGEN_SEC:       2.35,
  AUTODROP_NORMAL:       4.40,
  AUTODROP_LOW:          2.60,
  AUTODROP_FEVER:        1.95,
  VOID_CURSE_INTERVAL:   2.50,
  VOID_CURSE_HEAL_PCT:   0.03,
  VOID_CURSE_MAX_HEAL:   0.09,
  VOID_CURSE_RAGE_DRAIN: 10,
  ICE_SLOW_PER_CELL:     0.15,
  ICE_MAX_SLOW:          0.45,
  LAVA_SAFE_RESCUE_SEC:  1.00,
  LAVA_BURN_HP_PCT:      0.08,
  PIERCE_SPECIAL_PCT:    0.60,
  PIERCE_WINDUP_PCT:     0.35,

  ASSETS: {
    bg_lava:      'assets/bg_lava.webp',
    bg_cryo:      'assets/bg_cryo.webp',
    citadel_ruin: 'assets/citadel_ruin.webp',
    citadel_mid:  'assets/citadel_mid.webp',
    citadel_peak: 'assets/citadel_peak.webp',
    tank:         'assets/tank.webp',
    berserk:      'assets/berserk.webp',
    mage:         'assets/mage.webp',
    valkyrie:     'assets/valkyrie.webp',
    alchemist:    'assets/alchemist.webp',
    priestess:    'assets/priestess.webp',
    boss_lava:    'assets/boss_lava.webp',
    boss_dragon:  'assets/boss_dragon.webp',
    boss_cryo:    'assets/boss_cryo.webp',
    boss_void:    'assets/boss_void.webp',
    minion_imp:   'assets/minion_imp.webp',
    enemy_golem:  'assets/enemy_golem.webp',
    enemy_goblin: 'assets/enemy_goblin.webp',
    enemy_lich:   'assets/enemy_lich.webp',
    hammer:       'assets/hammer.webp',
    shield:       'assets/shield.webp',
    spear:        'assets/spear.webp',
    bomb:         'assets/bomb.webp'
  },

  WEAPONS: {
    hammer: { id: 'hammer', name: 'Молот', asset: 'hammer', color: '#ff7b1c', baseDmg: 120, poiseDmg: 18, armorMult: 1.40 },
    shield: { id: 'shield', name: 'Щит',   asset: 'shield', color: '#4ce8ff', baseDmg: 65,  poiseDmg: 10, armorMult: 1.00 },
    spear:  { id: 'spear',  name: 'Копьё', asset: 'spear',  color: '#ffe066', baseDmg: 115, poiseDmg: 20, armorMult: 1.30 },
    bomb:   { id: 'bomb',   name: 'Бомба', asset: 'bomb',   color: '#6ef1ff', baseDmg: 140, poiseDmg: 24, armorMult: 1.25 }
  },

  ALCHEMY: [
    {
      a: 'hammer', b: 'shield', out: 'bomb', bonusLv: 0, tempered: true,
      name: 'Крио-Бомба 🔥', badge: '🔥',
      desc: 'Закалённая Бомба: счищает все метеоры/бесов, морозит босса и продлевает СЛОМ.',
      label: 'КРИО-БОМБА 🔥!'
    },
    {
      a: 'hammer', b: 'bomb', out: 'spear', bonusLv: 1, tempered: false,
      name: 'Копьё Молнии +1★', badge: '+1★',
      desc: 'Сразу +1★! Идеально сбивает 🟨 Каст, 🪽 Полёт Дракона и Крио-Барьер.',
      label: 'КОПЬЁ МОЛНИИ +1★!'
    },
    {
      a: 'shield', b: 'spear', out: 'hammer', bonusLv: 1, tempered: false, bonusEnergy: 1,
      name: 'Молот Грома +1★', badge: '+1★⚡',
      desc: 'Сразу +1★ и возвращает +1⚡ Ковки! Отлично ломает 🟦 Панцирь и броню.',
      label: 'МОЛОТ ГРОМА +1★ (+1⚡)!'
    },
    {
      a: 'spear', b: 'bomb', out: 'shield', bonusLv: 0, tempered: true, squadShield: 110,
      name: 'Щит Эгиды 🔥', badge: '🔥🛡️',
      desc: 'Закалённый Щит + мгновенно +110 🛡️ всему отряду! Спасает от пробития и замахов.',
      label: 'ЩИТ ЭГИДЫ 🔥 (+110🛡️)!'
    }
  ],

  BOSS_ACTION_META: {
    winding:        { ico: '🟥', short: 'Замах',       intent: '⏭️ ЗАМАХ (Щит)' },
    lava_slam:      { ico: '🌋', short: 'Лава-Удар',   intent: '⏭️ ЛАВА-УДАР (Щит)' },
    armor:          { ico: '🟦', short: 'Панцирь',     intent: '⏭️ ПАНЦИРЬ (Молот🔥)' },
    casting:        { ico: '🟨', short: 'Каст',        intent: '⏭️ КАСТ (Копьё★2)' },
    flying:         { ico: '🪽', short: 'Полёт',       intent: '⏭️ ПОЛЁТ (Копьё★2)' },
    meteor_barrage: { ico: '☄️', short: 'Метеоры',     intent: '⏭️ МЕТЕОРЫ (Свайп)' },
    cryo_lock:      { ico: '❄️', short: 'Крио-Залп',   intent: '⏭️ КРИО-ЗАЛП (Лёд)' },
    void_swarm:     { ico: '👾', short: 'Разлом',      intent: '⏭️ РАЗЛОМ (Бесы+🟣)' }
  },

  SLOTS: [
    { rx: 0.14, ry: 0.58, scale: 0.75 },
    { rx: 0.34, ry: 0.70, scale: 0.81 },
    { rx: 0.16, ry: 0.85, scale: 0.84 }
  ],

  HERO_ROSTER: [
    {
      id: 'tank', name: 'Бастион', shortName: 'Баст.', role: '🛡️ Танк • Стена и Шипы', asset: 'tank',
      starter: true, unlockGold: 0, unlockShards: 0,
      baseHp: 1550, baseAtk: 155, cd: 1.75, matchWpn: 'shield', ultCd: 12,
      techName: 'СТЕНА КУЗНИ', ultName: 'ЭГИДА КУЗНИ', ultCol: '#ffe066',
      perks: [
        { lv: 3,  name: 'Стальные Шипы',   desc: 'Шипы возвращают 50% (вместо 30%) урона по Бастиону и сносят +8 Стойкости.' },
        { lv: 6,  name: 'Несокрушимый',    desc: 'Стартовый щит +180 отряду; Парирование даёт на +25% больше щита.' },
        { lv: 10, name: 'Молот Титана',    desc: 'Стена Кузни и Эгида сносят на +35% больше Стойкости и бьют на +30% сильнее.' }
      ]
    },
    {
      id: 'berserk', name: 'Берсерк', shortName: 'Берс.', role: '🔥 Рубака • Кровавый Рывок', asset: 'berserk',
      starter: true, unlockGold: 0, unlockShards: 0,
      baseHp: 1180, baseAtk: 235, cd: 1.35, matchWpn: 'hammer', ultCd: 12,
      techName: 'КРОВАВЫЙ РЫВОК', ultName: 'ВИХРЬ ГОРНА', ultCol: '#ff7b1c',
      perks: [
        { lv: 3,  name: 'Рваные Раны',     desc: 'Удары оружием вешают Кровотечение (85 урона/с × 4с, до 3 стаков).' },
        { lv: 6,  name: 'Жажда Крови',     desc: 'При HP < 55%: урон и скорость +30%, Рывок хилит 14% от нанесённого урона.' },
        { lv: 10, name: 'Ярость Кузнеца',  desc: 'Слияние Молотов на Наковальне бьёт на +45% сильнее и сносит +35% Стойкости.' }
      ]
    },
    {
      id: 'mage', name: 'Маг Искры', shortName: 'Маг', role: '⚡ Маг • ПВО и Сбитие Каста', asset: 'mage',
      starter: true, unlockGold: 0, unlockShards: 0,
      baseHp: 980, baseAtk: 205, cd: 1.50, matchWpn: 'spear', ultCd: 12,
      techName: 'ГРОЗОВАЯ ДУГА', ultName: 'ШТОРМ ТИТАНА', ultCol: '#5cf2ff',
      perks: [
        { lv: 3,  name: 'Двойной Разряд',  desc: 'Удары оружием бьют 2 молниями (вторая на 50% урона) и сильнее бьют Стойкость.' },
        { lv: 6,  name: 'Перегрузка',      desc: 'Каждые 2 (вместо 3) переданных оружия вызывают бесплатную небесную Дугу Искры.' },
        { lv: 10, name: 'Громоотвод',      desc: 'Грозовая Дуга и Шторм наносят +40% по Стойкости/Полёту и дают +10% Ярости отряду.' }
      ]
    },
    {
      id: 'valkyrie', reqHallLv: 1, name: 'Валькирия', shortName: 'Вальк.', role: '🪽 Охотница • Метка ×1.75', asset: 'valkyrie',
      starter: false, unlockGold: 340, unlockShards: 1,
      baseHp: 1100, baseAtk: 225, cd: 1.40, matchWpn: 'spear', ultCd: 12,
      techName: 'ПРОНЗАЮЩИЙ БРОСОК', ultName: 'КОПЬЁ ВАЛЬГАЛЛЫ', ultCol: '#ffd84d',
      perks: [
        { lv: 3,  name: 'Метка Охотницы',  desc: 'Метка держится 6с (вместо 4с) и увеличивает урон по Боссу в ×1.95.' },
        { lv: 6,  name: 'Крылья Бури',     desc: 'Каждая 3-я атака — Пронзающий удар, ломающий Барьер, Панцирь и Полёт.' },
        { lv: 10, name: 'Казнь Вальгаллы', desc: 'В окне СЛОМа Валькирия наносит +40% урона и сокращает свой КД Ульты на 3с.' }
      ]
    },
    {
      id: 'alchemist', reqHallLv: 2, name: 'Алхимик', shortName: 'Алхим.', role: '💣 Подрывник • Ломает Панцирь', asset: 'alchemist',
      starter: false, unlockGold: 560, unlockShards: 2,
      baseHp: 1060, baseAtk: 210, cd: 1.48, matchWpn: 'bomb', ultCd: 12,
      techName: 'ТЕРМО-ЗАЛП', ultName: 'МЕГА-КАТАКЛИЗМ', ultCol: '#ff6b2b',
      perks: [
        { lv: 3,  name: 'Кислотный Жар',   desc: 'Термо-Залп и колбы плавят броню Босса (+22% входящего урона на 5с).' },
        { lv: 6,  name: 'Цепная Реакция',  desc: 'Алхимический крафт запускает 2 огненные колбы и восстанавливает +1⚡ Ковки.' },
        { lv: 10, name: 'Сверхновая',      desc: 'Термо-Залп и Катаклизм чистят Лёд, Лаву и Проклятия, давая +20% Жара.' }
      ]
    },
    {
      id: 'priestess', reqHallLv: 3, name: 'Жрица Кузни', shortName: 'Жрица', role: '✨ Целитель • Ревайв и Снятие', asset: 'priestess',
      starter: false, unlockGold: 820, unlockShards: 3,
      baseHp: 1040, baseAtk: 165, cd: 1.65, matchWpn: 'shield', ultCd: 13,
      techName: 'ЛУЧ ИСЦЕЛЕНИЯ', ultName: 'ВОСКРЕШЕНИЕ СВЕТА', ultCol: '#5cff9d',
      perks: [
        { lv: 3,  name: 'Очищение',        desc: 'Атаки оружием исцеляют самого раненого союзника на 35% от нанесённого урона.' },
        { lv: 6,  name: 'Благословение',   desc: 'Луч Исцеления даёт +14% Ярости всему отряду и снимает Крио-замедление.' },
        { lv: 10, name: 'Ангел Кузни',     desc: '1 раз за бой автоматически спасает павшего героя с 45% HP и щитом +220!' }
      ]
    }
  ],

  RARITIES: {
    common:    { id: 'common',    name: 'Обычный',     mult: 1.00, col: 'col-common',    cls: 'rar-common',    dismGold: 45,  dismShard: 0 },
    rare:      { id: 'rare',      name: 'Редкий',      mult: 1.38, col: 'col-rare',      cls: 'rar-rare',      dismGold: 95,  dismShard: 1 },
    epic:      { id: 'epic',      name: 'Эпический',   mult: 1.85, col: 'col-epic',      cls: 'rar-epic',      dismGold: 185, dismShard: 2 },
    legendary: { id: 'legendary', name: 'Легендарный', mult: 2.45, col: 'col-legendary', cls: 'rar-legendary', dismGold: 340, dismShard: 4 }
  },

  ARTIFACT_TEMPLATES: [
    { tid: 'w_axe',   slot: 'weapon', icon: '🪓', name: 'Топор Горна',       atk: 38, poisePct: 12, critPct: 8  },
    { tid: 'w_spear', slot: 'weapon', icon: '🔱', name: 'Грозовое Копьё',    atk: 32, poisePct: 18, critPct: 10 },
    { tid: 'w_ham',   slot: 'weapon', icon: '🔨', name: 'Молот Титана',      atk: 42, poisePct: 20, critPct: 5  },
    { tid: 'w_blade', slot: 'weapon', icon: '⚔️', name: 'Клинок Вальгаллы',  atk: 36, poisePct: 10, critPct: 16 },
    { tid: 't_heart', slot: 'talisman', icon: '❤️‍🔥', name: 'Сердце Лавы',     hp: 220, startShield: 110, ragePct: 10, regen: 16 },
    { tid: 't_aegis', slot: 'talisman', icon: '🛡️', name: 'Амулет Эгиды',    hp: 270, startShield: 170, ragePct: 6,  regen: 12 },
    { tid: 't_spark', slot: 'talisman', icon: '💎', name: 'Кристалл Искры',  hp: 160, startShield: 90,  ragePct: 22, regen: 14 },
    { tid: 't_void',  slot: 'talisman', icon: '🔮', name: 'Печать Бездны',   hp: 190, startShield: 100, ragePct: 18, regen: 24 }
  ],

  ANVIL_UPGRADES: [
    { id: 'energy', name: '⚡ Меха Кузницы',   desc: 'Увеличивает макс. заряды Ковки: 5 → 6 → 7.', costs: [180, 420] },
    { id: 'temper', name: '🔥 Пламя Тигля',    desc: 'Ускоряет закалку в Тигле: 1.8с → 1.5с → 1.25с → 1.0с.', costs: [150, 320, 560] },
    { id: 'crit',   name: '⚒ Ковка Мастера',   desc: 'Шанс выковать сразу ★2 оружие: 12% → 22% → 32% → 42%.', costs: [200, 380, 640, 960] }
  ],

  DIFFICULTIES: [
    { id: 'normal', name: 'Обычный',     sub: '×1.0 Лут',  cls: 'dp-normal', hpMult: 1.00, atkMult: 1.00, poiseMult: 1.00, powerMult: 1.00, goldMult: 1.00, shardBonus: 0, lootShift: 0 },
    { id: 'heroic', name: 'Героический', sub: '×1.6 Лут',  cls: 'dp-heroic', hpMult: 1.50, atkMult: 1.35, poiseMult: 1.20, powerMult: 1.35, goldMult: 1.60, shardBonus: 1, lootShift: 1 },
    { id: 'mythic', name: 'Мифический',  sub: '×2.3 +Эпик', cls: 'dp-mythic', hpMult: 2.15, atkMult: 1.70, poiseMult: 1.40, powerMult: 1.75, goldMult: 2.30, shardBonus: 2, lootShift: 2 }
  ],

  RUN_STEPS: [
    { ico: '⚔️', lbl: 'Застава' },
    { ico: '🔀', lbl: 'Развилка' },
    { ico: '🏕️', lbl: 'Событие' },
    { ico: '💀', lbl: 'Элитка' },
    { ico: '👹', lbl: 'КОЛОСС' }
  ],

  ENEMY_TEMPLATES: {
    golem: {
      id: 'golem', weakWpn: 'hammer', weakLbl: '🔥 Молот ×1.35', name: 'БРОНЕ-ГОЛЕМ', asset: 'enemy_golem',
      bg: 'bg_lava', arenaFx: 'lava',
      hpMult: 0.42, poiseMult: 0.65, atkMult: 0.78, specialDmgMult: 0.70,
      windup: 2.25, idle: 1.90, autoCd: 2.70, enrageSec: 60,
      elemCol: '#ff7b1c', elemGlow: '#ffe066',
      archetype: 'Тяжёлый Страж • Крепкий Панцирь',
      pattern: ['armor', 'winding', 'armor', 'casting'],
      nodes: ['🛡️ ПАНЦИРЬ', '🔥 ЯДРО', '💎 ОСКОЛОК'],
      hint: 'Ломай 🟦 Панцирь закалённым Молотом ★2+ или крафтом 🛡️+⚡=🔨+1★!'
    },
    goblin: {
      id: 'goblin', weakWpn: 'bomb', weakLbl: '❄️ Бомба ×1.35', name: 'ГОБЛИН-ПОДЖИГАТЕЛЬ', asset: 'enemy_goblin',
      bg: 'bg_lava', arenaFx: 'lava',
      hpMult: 0.36, poiseMult: 0.55, atkMult: 0.72, specialDmgMult: 0.75,
      windup: 2.00, idle: 1.65, autoCd: 2.45, enrageSec: 55,
      elemCol: '#ff551c', elemGlow: '#ffcf54',
      archetype: 'Подрывник • Метеоры и Поджог',
      pattern: ['casting', 'meteor_barrage', 'winding'],
      nodes: ['🔥 ФИТИЛЬ', '💣 БОЧКА', '💎 ПОРОХ'],
      hint: 'Сбивай 🟨 Каст за +2⚡ и 🔥Сталь, а метеоры свайпай за бесплатное ★2!'
    },
    lich: {
      id: 'lich', weakWpn: 'spear', weakLbl: '⚡ Копьё ×1.35', name: 'РУНИЧЕСКИЙ ЛИЧ', asset: 'enemy_lich',
      bg: 'bg_cryo', arenaFx: 'cryo',
      hpMult: 0.48, poiseMult: 0.72, atkMult: 0.84, specialDmgMult: 0.82,
      windup: 2.10, idle: 1.80, autoCd: 2.60, enrageSec: 60,
      elemCol: '#38e2ff', elemGlow: '#dffeff',
      archetype: 'Крио-Маг • Мороз и Касты',
      pattern: ['cryo_lock', 'casting', 'winding'],
      nodes: ['❄️ КРИСТАЛЛ', '🧊 СТУЖА', '💎 ФИЛАКТ.'],
      hint: '❄️ Лёд замедляет отряд, а несбитый Каст пробивает 60% щитов — сбивай за +2⚡!'
    }
  },

  RUN_RELICS: [
    { id: 'reaper_blades',    ico: '💥', name: 'Клинки Жнеца',        desc: 'Поломка оружия в руках героя взрывается на 175% ATK урона!' },
    { id: 'forge_echo',       ico: '⚡', name: 'Эхо Кузни',           desc: 'Поломка оружия даёт герою +20% Ярости и +1⚡ Ковки.' },
    { id: 'brittle_damascus', ico: '🔨', name: 'Хрупкий Дамаск',      desc: 'Прочность оружия вдвое ниже, но удары в ×1.60 сильнее!' },
    { id: 'eternal_steel',    ico: '🛡️', name: 'Вечная Сталь',        desc: 'Всё оружие в руках героев держит +3 лишних удара.' },
    { id: 'storm_anvil',      ico: '🌩️', name: 'Грозовая Наковальня', desc: 'Каждый мердж ★2+ бьёт врага молнией (220 урона + 8 Стойкости).' },
    { id: 'blood_crucible',   ico: '🔥', name: 'Кровавый Тигель',     desc: 'Тигель калит за 0.4с, но жжёт 6% HP первому герою.' },
    { id: 'chain_alchemy',    ico: '💣', name: 'Цепная Алхимия',      desc: 'Алхимия чистит весь Лёд/Лаву с Наковальни и даёт +20% Жара.' },
    { id: 'forge_magnet',     ico: '🧲', name: 'Магнит Горна',        desc: 'Раз в 7с на Наковальню бесплатно падает готовое ★2 оружие.' },
    { id: 'parry_mirror',     ico: '🪞', name: 'Зеркало Щита',        desc: 'Идеальное Парирование кладёт на Наковальню ★2 Закалённый Молот!' },
    { id: 'frost_break',      ico: '❄️', name: 'Ледяной Слом',        desc: 'СЛОМ длится +0.8с дольше, а урон в Сломе ×2.15 (вместо ×1.85)!' },
    { id: 'vamp_temper',      ico: '🩸', name: 'Вампирская Закалка',  desc: 'Удары закалённым оружием лечат раненого героя на 12% от урона.' },
    { id: 'colossus_banner',  ico: '👑', name: 'Знамя Колосса',       desc: 'Когда все 3 героя вооружены, их скорость атаки +28%.' },
    { id: 'iron_vanguard',    ico: '🏰', name: 'Железный Авангард',   desc: 'В начале каждого боя весь отряд получает +180 Щита.' },
    { id: 'fury_drum',        ico: '🥁', name: 'Барабан Ярости',      desc: 'Перезарядка Ульт всех героев сокращена на -2.5с.' },
    { id: 'crit_edge',        ico: '🎯', name: 'Бритвенная Заточка',  desc: '+18% шанса критического удара (×1.55) всему отряду.' },
    { id: 'titan_poise',      ico: '💠', name: 'Сокрушитель Стойк.',  desc: 'Весь урон по Стойкости врага увеличен на +25%.' },
    { id: 'gold_greed',       ico: '🪙', name: 'Кузнечная Жила',      desc: '+40% золота за каждую победу в Походе.' },
    { id: 'phoenix_ember',    ico: '🐦‍🔥', name: 'Уголь Феникса',     desc: 'В начале каждого боя отряд восстанавливает +18% HP.' }
  ],

  CAMP_EVENTS: [
    {
      title: '🏕️ ПРИВАЛ У ГОРНА',
      desc: 'Отряд нашёл походный горн. Как использовать передышку?',
      choices: [
        { id: 'heal', ico: '💚', cls: 'ch-camp', title: 'Отдохнуть (+50% HP и ревайв)', desc: 'Восстанавливает 50% HP всем героям и поднимает павших.' },
        { id: 'sharpen', ico: '⚔️', cls: 'ch-relic', title: 'Закалить отряд (+20% урона)', desc: '+20% ко всему урону до конца забега, без лечения.' }
      ]
    },
    {
      title: '😈 СДЕЛКА С БЕЗДНОЙ',
      desc: 'Тень Бездны предлагает силу в обмен на проклятие врагов.',
      choices: [
        { id: 'pact', ico: '🎁', cls: 'ch-elite', title: 'Принять (+Реликвия и +180 🪙)', desc: 'Случайная Реликвия + 180 золота, но враги получают +22% HP.' },
        { id: 'refuse', ico: '🛡️', cls: 'ch-camp', title: 'Отказаться (+30% HP отряду)', desc: 'Безопасный путь: отряд переводит дух и лечит 30% HP.' }
      ]
    },
    {
      title: '⚒ СТРАНСТВУЮЩИЙ МАСТЕР',
      desc: 'Старый мастер готов перековать инвентарь перед боем.',
      choices: [
        { id: 'twostar', ico: '✨', cls: 'ch-relic', title: 'Стартовая сталь ★2', desc: 'Начинай каждый оставшийся бой с двумя ★2 пушками!' },
        { id: 'buyrelic', ico: '🪙', cls: 'ch-camp', title: 'Купить Реликвию (120 🪙)', desc: 'Отдать 120 золота за выбор 1 из 3 Реликвий.' }
      ]
    }
  ],


  QUESTS: [
    { id: 'q_build_1',    ico: '🏗️', name: 'Первый Камень',      desc: 'Построй или улучши любое здание в Цитадели.',            stat: 'buildingsBuilt', target: 1,  gold: 160, shards: 0, seals: 0 },
    { id: 'q_parry_1',    ico: '🛡️', name: 'Первый Ответ',        desc: 'Выполни 1 идеальное Парирование Щитом в Замах.',        stat: 'parries',        target: 1,  gold: 140, shards: 0, seals: 0 },
    { id: 'q_mines_1',    ico: '⛏️', name: 'Дань Штолен',         desc: 'Собери добычу из Рудных Шахт в Цитадели 1 раз.',        stat: 'mineCollects',   target: 1,  gold: 180, shards: 1, seals: 0 },
    { id: 'q_alch_3',     ico: '✨', name: 'Подмастерье Алхимии', desc: 'Свари 3 рецепта Алхимии на Наковальне.',                stat: 'alchemyCrafts',  target: 3,  gold: 200, shards: 1, seals: 0 },
    { id: 'q_int_4',      ico: '⚡', name: 'Гроза Кастеров',      desc: 'Сбей 4 Каста боссов (Копьём/Бомбой ★2+ или Магом).',    stat: 'interrupts',     target: 4,  gold: 220, shards: 1, seals: 0 },
    { id: 'q_brk_6',      ico: '💥', name: 'Сокрушитель',         desc: 'Отправь врагов в окно СЛОМа 6 раз.',                    stat: 'breaks',         target: 6,  gold: 250, shards: 1, seals: 0 },
    { id: 'q_slice_6',    ico: '✂️', name: 'Клинок Ветра',        desc: 'Срежь свайпом 6 Метеоров или Бесов Бездны.',            stat: 'meteorsSliced',  target: 6,  gold: 240, shards: 1, seals: 0 },
    { id: 'q_haz_8',      ico: '🧹', name: 'Чистая Наковальня',   desc: 'Разбей Лёд, сними Проклятия или спаси от Лавы 8 раз.',  stat: 'hazardsCleared', target: 8,  gold: 240, shards: 1, seals: 0 },
    { id: 'q_decree_win', ico: '👑', name: 'Воля Империи',        desc: 'Одержи 1 победу в бою с активным Имперским Указом.',    stat: 'decreeWins',     target: 1,  gold: 260, shards: 1, seals: 1 },
    { id: 'q_parry_12',   ico: '🪞', name: 'Мастер Эгиды',        desc: 'Выполни 12 идеальных Парирований.',                     stat: 'parries',        target: 12, gold: 340, shards: 2, seals: 0 },
    { id: 'q_hero_5',     ico: '⬆️', name: 'Закалённый Герой',    desc: 'Подними любого героя до 5-го уровня в Казарме.',        stat: 'maxHeroLv',      target: 5,  gold: 300, shards: 2, seals: 0 },
    { id: 'q_build_10',   ico: '🏰', name: 'Зодчий Горна',        desc: 'Доведи суммарный уровень 5 зданий Цитадели до 10.',     stat: 'totalBuildLv',   target: 10, gold: 520, shards: 2, seals: 1 },
    { id: 'q_kill_lava',  ico: '🌋', name: 'Гаситель Горна',      desc: 'Одолей Лорда Лавы (Акт 1).',                            stat: 'kill_lava',      target: 1,  gold: 300, shards: 2, seals: 1 },
    { id: 'q_kill_drag',  ico: '🐉', name: 'Убийца Дракона',      desc: 'Одолей Дракона Горна (Акт 2).',                         stat: 'kill_dragon',    target: 1,  gold: 460, shards: 2, seals: 1 },
    { id: 'q_kill_cryo',  ico: '❄️', name: 'Ледокол',             desc: 'Одолей Крио-Меха Колосса (Акт 3).',                     stat: 'kill_cryo',      target: 1,  gold: 640, shards: 3, seals: 1 },
    { id: 'q_kill_void',  ico: '🟣', name: 'Покоритель Бездны',   desc: 'Одолей Повелителя Бездны (Акт 4).',                     stat: 'kill_void',      target: 1,  gold: 950, shards: 4, seals: 1 },
    { id: 'q_tower_5',    ico: '🗼', name: 'Восхождение I',       desc: 'Пройди 5-й этаж Бесконечной Башни.',                    stat: 'towerBest',      target: 5,  gold: 420, shards: 2, seals: 1 },
    { id: 'q_tower_10',   ico: '👑', name: 'Владыка Башни',       desc: 'Пройди 10-й этаж Бесконечной Башни.',                   stat: 'towerBest',      target: 10, gold: 880, shards: 4, seals: 1 }
  ],

  TOWER_MUTATORS: [
    { id: 'hot_crucible', ico: '🔥', name: 'Раскалённый Тигель', desc: 'Тигель калит на 40% быстрее, но враг бьёт на +15% сильнее.' },
    { id: 'storm_tower',  ico: '⚡', name: 'Грозовая Башня',     desc: '+1⚡ Ковки за Сбитие Каста и срез метеора; враг на +15% быстрее.' },
    { id: 'iron_floor',   ico: '🛡️', name: 'Стальной Бастион',   desc: 'Отряд стартует со щитом +200; у врага +20% Стойкости.' },
    { id: 'blood_arena',  ico: '💥', name: 'Кровавая Арена',     desc: 'Урон в окне СЛОМа +30%, но Ярость врага на 10с раньше.' },
    { id: 'gold_vein',    ico: '💎', name: 'Золотая Жила',       desc: '+50% 🪙 и +1 💠 за этаж, но у врага +18% HP.' },
    { id: 'frost_heal',   ico: '❄️', name: 'Ледяное Дыхание',    desc: 'В начале боя 1 клетка во Льду; разбитие Льда лечит отряд на +12% HP.' }
  ],


  EMPIRE_TITLES: [
    { lv: 0, title: 'Уцелевший Кузнец', citadelName: 'Сожжённые Руины',      asset: 'citadel_ruin', minScore: 0,  accent: '#a792bf', glow: 'rgba(130, 88, 165, 0.25)', desc: 'Крепость лежит в пепле. Построй первые здания и разжги Горн.' },
    { lv: 1, title: 'Хранитель Пепла',   citadelName: 'Тлеющий Форпост',      asset: 'citadel_ruin', minScore: 2,  accent: '#ff944d', glow: 'rgba(255, 110, 30, 0.28)', desc: 'Первые угли вспыхнули в руинах. Крепость начинает оживать.' },
    { lv: 2, title: 'Барон Огня',        citadelName: 'Восстановленные Стены', asset: 'citadel_mid',  minScore: 7,  accent: '#ffbe3b', glow: 'rgba(255, 168, 42, 0.34)', desc: 'Башни и стены Цитадели вновь поднялись над лавовыми утёсами.' },
    { lv: 3, title: 'Маршал Горна',      citadelName: 'Крепость Кузнецов',    asset: 'citadel_mid',  minScore: 13, accent: '#ffe066', glow: 'rgba(255, 210, 66, 0.40)', desc: 'Пламя горнов ревёт в трубах, а знамёна Империи видны за перевалом.' },
    { lv: 4, title: 'Владыка Колоссов',  citadelName: 'Цитадель Пламени',     asset: 'citadel_peak', minScore: 20, accent: '#5cf2ff', glow: 'rgba(255, 130, 20, 0.48)', desc: 'Потоки расплавленного золота и стали питают руническую Наковальню.' },
    { lv: 5, title: 'Император Стали',   citadelName: 'Имперская Цитадель',   asset: 'citadel_peak', minScore: 28, accent: '#ffe066', glow: 'rgba(255, 224, 102, 0.58)', desc: 'Вершина могущества! Отстроенная Империя Горна непобедима.' }
  ],

  HALL_LV_CAPS:      [5, 8, 12, 16, 16, 20],
  WORKSHOP_ENH_CAPS: [3, 5, 7, 8, 8, 10],
  MINE_TIERS: [
    null,
    { gold: 55,  shards: 0, shardEvery: 0, maxBattles: 4, fullArt: false },
    { gold: 95,  shards: 0, shardEvery: 0, maxBattles: 5, fullArt: false },
    { gold: 130, shards: 1, shardEvery: 2, maxBattles: 6, fullArt: false },
    { gold: 175, shards: 1, shardEvery: 2, maxBattles: 7, fullArt: false },
    { gold: 220, shards: 1, shardEvery: 2, maxBattles: 8, fullArt: true  }
  ],

  EMPIRE_DECREES: [
    {
      id: 'mobilize', reqLv: 1, ico: '⚡', name: 'Мобилизация Кузни',
      short: '+2⚡ на старте, дроп -25%',
      desc: 'Старт каждого боя с +2⚡ сверх лимита и авто-дроп стали на 25% быстрее.'
    },
    {
      id: 'punish', reqLv: 2, ico: '🛡️', name: 'Кара Колоссов',
      short: 'Парир/Сбит ×2 Стойк. и ★2🔥',
      desc: 'Идеальное Парирование и Сбитие Каста сносят ×2 Стойкости и кладут на Наковальню ★2🔥 сталь.'
    },
    {
      id: 'blood_tax', reqLv: 3, ico: '🩸', name: 'Кровавая Дань',
      short: 'Враги +20% ATK → +50%🪙 +1🏅',
      desc: 'Враги бьют на +20% сильнее, но финальный Колосс и Босс Башни дают +50% 🪙 и +1 🏅 Печать!'
    },
    {
      id: 'iron_guard', reqLv: 4, ico: '🏰', name: 'Железный Авангард',
      short: '45% Щит + 1-я сталь не ломается',
      desc: 'Весь отряд стартует с полным щитом (45% HP), а первая поломка оружия у каждого героя не тратит прочность.'
    }
  ],

  EMPIRE_BUILDINGS: [
    {
      id: 'forge', ico: '🔥', name: 'Великий Горн', short: 'Горн',
      x: 56, y: 74, maxLv: 5, col: '#ff7b1c',
      summary: 'Сердце крепости. Открывает техники Тигля, Алхимии и стартовую закалённую сталь.',
      jumpTab: 'squad', jumpSub: 'anvil', jumpLbl: '🔨 В Кузню',
      levels: [
        { cost: { gold: 160,  shards: 0, seals: 0 }, name: 'Раздутые Меха',     desc: 'Тигель калит на 20% быстрее и держит сталь на +2.0с дольше без пережога.' },
        { cost: { gold: 320,  shards: 1, seals: 1 }, name: 'Алхимия без Потерь',desc: 'Каждый алхимический крафт возвращает +1⚡ Ковки и чистит соседнюю Лаву/Лёд.' },
        { cost: { gold: 580,  shards: 2, seals: 1 }, name: 'Огненный Сплав',    desc: 'Слияние двух закалённых предметов (🔥+🔥) бьёт босса волной жара (320×★ + 18 Стойк.).' },
        { cost: { gold: 920,  shards: 3, seals: 2 }, name: 'Стартовая Сталь',   desc: 'Каждый бой начинается с двумя готовыми ★2🔥 предметами на Наковальне.' },
        { cost: { gold: 1380, shards: 5, seals: 2 }, name: 'Вечное Пламя',      desc: 'Оружие в Тигле больше никогда не перегорает (∞), а Жар Горна даёт ★3🔥!' }
      ]
    },
    {
      id: 'hall', ico: '⚔️', name: 'Зал Героев', short: 'Зал Героев',
      x: 24, y: 42, maxLv: 5, col: '#5cf2ff',
      summary: 'Казармы Империи. Повышает потолок уровней героев и открывает найм элитных бойцов.',
      jumpTab: 'squad', jumpSub: 'heroes', jumpLbl: '⚔️ К Отряду',
      levels: [
        { cost: { gold: 160,  shards: 0, seals: 0 }, name: 'Пост Валькирии',    desc: 'Открывает найм 🪽 Валькирии и поднимает потолок прокачки героев с Ур.5 до Ур.8.' },
        { cost: { gold: 320,  shards: 1, seals: 1 }, name: 'Цех Алхимика',      desc: 'Открывает найм 💣 Алхимика и поднимает потолок прокачки героев до Ур.12.' },
        { cost: { gold: 580,  shards: 2, seals: 1 }, name: 'Алтарь Жрицы',      desc: 'Открывает найм ✨ Жрицы Кузни и поднимает потолок прокачки героев до Ур.16.' },
        { cost: { gold: 920,  shards: 3, seals: 2 }, name: 'Боевой Сбор',       desc: 'Весь отряд начинает каждый бой уже с 35% накопленной Ярости.' },
        { cost: { gold: 1380, shards: 5, seals: 2 }, name: 'Клятва Отряда',     desc: 'Потолок Ур.20 + первый смертельный удар по каждому герою оставляет 1 HP и даёт щит!' }
      ]
    },
    {
      id: 'mines', ico: '⛏️', name: 'Рудные Шахты', short: 'Шахты',
      x: 24, y: 66, maxLv: 5, col: '#ffe066',
      summary: 'Базальтовые штольни под Цитаделью. Копят живую дань после каждого боя.',
      jumpTab: 'map', jumpSub: null, jumpLbl: '🗺️ На Карту',
      levels: [
        { cost: { gold: 160,  shards: 0, seals: 0 }, name: 'Первые Штольни',    desc: '+55 🪙 в копилку Шахт после каждого боя (вместимость: 4 боя → кнопка «Собрать»).' },
        { cost: { gold: 320,  shards: 1, seals: 1 }, name: 'Глубокий Горизонт', desc: '+95 🪙 после каждого боя (вместимость копилки увеличена до 5 боёв).' },
        { cost: { gold: 580,  shards: 2, seals: 1 }, name: 'Кристальная Жила',  desc: '+130 🪙 за бой и +1 💠 каждые 2 боя (вместимость: 6 боёв).' },
        { cost: { gold: 920,  shards: 3, seals: 2 }, name: 'Базальтовые Печи',  desc: '+175 🪙 за бой и +1 💠 каждые 2 боя (вместимость: 7 боёв).' },
        { cost: { gold: 1380, shards: 5, seals: 2 }, name: 'Золотая Магма',     desc: '+220 🪙 за бой, +1 💠 каждые 2 боя (до 8 боёв) + Редкий/Эпик артефакт при сборе полной копилки!' }
      ]
    },
    {
      id: 'workshop', ico: '🔮', name: 'Мастерская Артефактов', short: 'Мастерская',
      x: 78, y: 55, maxLv: 5, col: '#df85ff',
      summary: 'Кузница реликвий. Открывает выбор слота, крафт Редких/Эпиков/Легенд и перековку.',
      jumpTab: 'loot', jumpSub: null, jumpLbl: '🎒 К Луту',
      levels: [
        { cost: { gold: 160,  shards: 0, seals: 0 }, name: 'Прицельная Ковка',  desc: 'Выбор слота (⚔️ Оружие или 📿 Талисман) при крафте + потолок заточки +3 → +5.' },
        { cost: { gold: 320,  shards: 1, seals: 1 }, name: 'Синяя Сталь',       desc: 'Открывает 🔵 Ковку Редкого+ (320 🪙, без Обычных) + потолок заточки до +7.' },
        { cost: { gold: 580,  shards: 2, seals: 1 }, name: 'Фиолетовый Тигель', desc: 'Открывает 🟣 Ковку Эпического+ (480 🪙 + 2 💠) + потолок заточки до +8.' },
        { cost: { gold: 920,  shards: 3, seals: 2 }, name: '♻️ Перековка',      desc: 'Синтез: 3 не надетых артефакта одной редкости → 1 артефакт рангом выше!' },
        { cost: { gold: 1380, shards: 5, seals: 2 }, name: 'Мифический Горн',   desc: 'Открывает 🟡 Легендарную ковку (900 🪙 + 4 💠) и полный потолок заточки +10!' }
      ]
    },
    {
      id: 'spire', ico: '👑', name: 'Тронный Шпиль', short: 'Шпиль',
      x: 42, y: 24, maxLv: 5, col: '#ffe066',
      summary: 'Центр Империи. Открывает тактические Имперские Указы на Карте перед походом.',
      jumpTab: 'map', jumpSub: null, jumpLbl: '🗺️ К Указам',
      levels: [
        { cost: { gold: 160,  shards: 0, seals: 0 }, name: 'Указ: Мобилизация', desc: 'Открывает Указ «⚡ Мобилизация Кузни» (+2⚡ сверх лимита на старте, дроп -25%).' },
        { cost: { gold: 320,  shards: 1, seals: 1 }, name: 'Указ: Кара Колоссов',desc: 'Открывает Указ «🛡️ Кара Колоссов» (Парир/Сбит ×2 Стойк. и ★2🔥 сталь).' },
        { cost: { gold: 580,  shards: 2, seals: 1 }, name: 'Указ: Кровавая Дань',desc: 'Открывает Указ «🩸 Кровавая Дань» (враги +20% ATK → +50% 🪙 и +1 🏅 с босса).' },
        { cost: { gold: 920,  shards: 3, seals: 2 }, name: 'Указ: Авангард',    desc: 'Открывает Указ «🏰 Железный Авангард» (щит 45% + 1-я поломка не тратит сталь).' },
        { cost: { gold: 1380, shards: 5, seals: 2 }, name: '👑 Двойной Указ',   desc: 'Позволяет активировать сразу 2 Имперских Указа одновременно перед походом!' }
      ]
    }
  ],

  BOSS_TIERS: [
    {
      id: 'lava', provinceName: 'Пепельные Пределы', seals: 1, weakWpn: 'bomb', weakLbl: '❄️ Бомба ×1.35', shortName: '1. Лава', recLv: 'Ур.1+', recPower: 2300, name: 'ЛОРД ЛАВЫ', asset: 'boss_lava', bg: 'bg_lava', arenaFx: 'lava',
      hp: 24500, poise: 220, atk: 540, specialDmg: 440, windup: 2.20, idle: 1.85, autoCd: 2.55, enrageSec: 75,
      gold: 260, shards: 1, lootWeights: [48, 38, 12, 2],
      elemCol: '#ff6a14', elemGlow: '#ffe066',
      archetype: 'Мастер Горна • Замахи и Лава',
      pattern: ['winding', 'lava_slam', 'armor', 'casting'],
      phase2Pattern: ['lava_slam', 'winding', 'casting', 'lava_slam'],
      nodes: ['🛡️ ЩИТ', '🌋 ФАЗА 2', '💎 ЯДРО'],
      phaseName: '🌋 ИЗВЕРЖЕНИЕ ГОРНА!',
      hint: 'Парируй 🌋 Лава-Удар Щитом — потушишь Лаву и получишь +2⚡ + 🔥Сталь!'
    },
    {
      id: 'dragon', provinceName: 'Хребет Инферно', seals: 1, weakWpn: 'spear', weakLbl: '⚡ Копьё ×1.35', shortName: '2. Дракон', recLv: 'Ур.4+', recPower: 4200, name: 'ДРАКОН ГОРНА', asset: 'boss_dragon', bg: 'bg_lava', arenaFx: 'lava',
      hp: 44000, poise: 300, atk: 800, specialDmg: 800, windup: 2.05, idle: 1.70, autoCd: 2.35, enrageSec: 75,
      gold: 440, shards: 2, lootWeights: [24, 44, 25, 7],
      elemCol: '#ff3b1f', elemGlow: '#ffcf54',
      archetype: 'Хищник Неба • Полёты и Метеоры',
      pattern: ['winding', 'meteor_barrage', 'flying', 'winding'],
      phase2Pattern: ['flying', 'meteor_barrage', 'winding', 'flying'],
      nodes: ['🛡️ ЧЕШУЯ', '🪽 ПОЛЁТ', '💎 СЕРДЦЕ'],
      phaseName: '🪽 ПОЛЁТ ИНФЕРНО!',
      hint: 'Не носит Панцирь, зато закидывает метеорами и взлетает — куй 🔨+💣=⚡+1★!'
    },
    {
      id: 'cryo', provinceName: 'Ледяная Цитадель', seals: 2, weakWpn: 'hammer', weakLbl: '🔥 Молот ×1.35', shortName: '3. Крио-Мех', recLv: 'Ур.7+', recPower: 6200, name: 'КРИО-МЕХ КОЛОСС', asset: 'boss_cryo', bg: 'bg_cryo', arenaFx: 'cryo',
      hp: 66000, poise: 380, atk: 1080, specialDmg: 760, windup: 1.95, idle: 1.60, autoCd: 2.20, enrageSec: 75,
      gold: 660, shards: 3, lootWeights: [10, 35, 39, 16],
      elemCol: '#38e2ff', elemGlow: '#dffeff',
      archetype: 'Ледяная Крепость • Панцирь и Стужа',
      pattern: ['armor', 'cryo_lock', 'winding', 'casting'],
      phase2Pattern: ['armor', 'casting', 'cryo_lock', 'winding'],
      nodes: ['❄️ БАРЬЕР', '🧊 НОЛЬ', '💎 РЕАКТОР'],
      phaseName: '❄️ АБСОЛЮТНЫЙ НОЛЬ!',
      hint: 'Начинает с 🟦 Панциря и ❄️ Крио-Залпа! Бей Молотом 🔥 (🛡️+⚡=🔨+1★) и разбивай Лёд!'
    },
    {
      id: 'void', provinceName: 'Разлом Бездны', seals: 2, weakWpn: 'shield', weakLbl: '🛡️ Щит ×1.35', shortName: '4. Бездна', recLv: 'Ур.10+', recPower: 8400, name: 'ПОВЕЛИТЕЛЬ БЕЗДНЫ', asset: 'boss_void', bg: 'bg_cryo', arenaFx: 'void',
      hp: 88000, poise: 460, atk: 1340, specialDmg: 920, windup: 1.85, idle: 1.50, autoCd: 2.10, enrageSec: 75,
      gold: 960, shards: 4, lootWeights: [0, 22, 48, 30],
      elemCol: '#d94dff', elemGlow: '#ff9ce6',
      archetype: 'Некромант-Вор • Проклятия и Рой',
      pattern: ['casting', 'void_swarm', 'winding', 'casting'],
      phase2Pattern: ['void_swarm', 'casting', 'void_swarm', 'winding'],
      nodes: ['🟣 ПЛАЩ', '💀 ЖНЕЦ', '💎 ДУША'],
      phaseName: '💀 ЖНЕЦ ДУШ!',
      hint: 'Давит 🟨 Кастами и 👾 Разломами Бездны! Снимай 🟣 тапом и держи ⚡+💣=🛡️🔥!'
    }
  ]
};
