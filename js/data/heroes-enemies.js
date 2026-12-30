// === js/data/heroes-enemies.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.CONFIG = FCL.CONFIG || {};
Object.assign(FCL.CONFIG, {
  SAVE_KEY: 'foc_legends_v15_0',

  PREV_SAVE_KEYS: ['foc_legends_v1_0', 'foc_legends_v0_9', 'forge_of_colossi_legends_v1'],

  MAX_LEVEL: 30,

  MAX_STARS: 5,

  MAX_SKILL_LV: 5,

  STAR_SHARDS: [0, 10, 15, 25, 40, 60],

  // 5-Class Advantage Matrix (+25% dmg vs target, -15% if countered)
  CLASSES: {
    might:   { id: 'might',   name: 'Мощь',     ico: '', col: '#ff3b52', bg: 'linear-gradient(135deg,#8c0d24,#ff3b52)', beats: 'tech' },
    tech:    { id: 'tech',    name: 'Техника',  ico: '', col: '#b84dff', bg: 'linear-gradient(135deg,#4f128a,#b84dff)', beats: 'spirit' },
    spirit:  { id: 'spirit',  name: 'Дух',      ico: '', col: '#1cc4ff', bg: 'linear-gradient(135deg,#09508a,#1cc4ff)', beats: 'agility' },
    agility: { id: 'agility', name: 'Ловкость', ico: '', col: '#ffae24', bg: 'linear-gradient(135deg,#994806,#ffbe26)', beats: 'steel' },
    steel:   { id: 'steel',   name: 'Сталь',    ico: '', col: '#36e67a', bg: 'linear-gradient(135deg,#0d6938,#36e67a)', beats: 'might' }
  },

  MATERIALS: {
    ingot:   { id: 'ingot',   name: 'Слиток Стали',     ico: '', col: '#b9d6ff' },
    ember:   { id: 'ember',   name: 'Уголь Горна',      ico: '', col: '#ff8a2b' },
    frost:   { id: 'frost',   name: 'Крио-Кристалл',    ico: '', col: '#69ecff' },
    rune:    { id: 'rune',    name: 'Руна Древних',     ico: '', col: '#ffe066' },
    core:    { id: 'core',    name: 'Ядро Колосса',     ico: '', col: '#ff5277' },
    essence: { id: 'essence', name: 'Эссенция Бездны',  ico: '', col: '#df85ff' }
  },

  STATUSES: {
    burn:   { id: 'burn',   name: 'Горение',     ico: '', col: '#ff7b1c', isDebuff: true, desc: 'Теряет 8% HP в начале хода. Детонируется комбо-ударами.' },
    freeze: { id: 'freeze', name: 'Заморозка',   ico: '', col: '#5ceeff', isDebuff: true, desc: '-30% скорости хода. Детонируется комбо-ударами.' },
    break:  { id: 'break',  name: 'Пролом',      ico: '', col: '#ff4f62', isDebuff: true, desc: 'Получает +30% входящего урона. Детонируется комбо-ударами.' },
    poison: { id: 'poison', name: 'Яд',          ico: '', col: '#5cff9d', isDebuff: true, desc: 'Теряет 7% HP каждый ход и -15% атаки.' },
    stun:   { id: 'stun',   name: 'Оглушение',   ico: '', col: '#ffe066', isDebuff: true, desc: 'Пропускает свой следующий ход.' },
    mark:   { id: 'mark',   name: 'Метка',       ico: '', col: '#ffcf54', isDebuff: true, desc: '+25% шанса крита по цели. Детонируется комбо-ударами.' },
    taunt:  { id: 'taunt',  name: 'Провокация',  ico: '', col: '#38e2ff', isDebuff: false, desc: 'Враги вынуждены атаковать этого бойца.' },
    atkUp:  { id: 'atkUp',  name: 'Ярость +30%', ico: '', col: '#ff9436', isDebuff: false, desc: '+30% к наносимому урону.' },
    defUp:  { id: 'defUp',  name: 'Броня +30%',  ico: '', col: '#7ce2ff', isDebuff: false, desc: '-30% входящего урона.' },
    weak:    { id: 'weak',    name: 'Слабость',    ico: '', col: '#b88cff', isDebuff: true,  desc: 'Атака цели снижена на 25%.' },
    healCut: { id: 'healCut', name: 'Рана',        ico: '', col: '#ff3864', isDebuff: true,  desc: 'Входящее исцеление снижено на 50%.' }
  },

  // 10 Playable Fighters (6 Heroes + 4 Unlockable Bosses/Villains!)
  HEROES: [
    {
      id: 'bastion', name: 'БАСТИОН', title: 'Страж Наковальни', cls: 'steel', coalition: 'earth',
      asset: 'tank', role: 'Танк • Провокация и Пролом', starter: true, startStars: 2, unlockShards: 30, unlockPoints: 0,
      baseHp: 940, baseAtk: 135, baseDef: 92, baseSpd: 98, crit: 12,
      comicBg: 'radial-gradient(circle at 50% 45%,#1c78c4 0%,#0b254a 75%)',
      skills: [
        { id: 'b1', vfx: 'melee', short: 'Урон + Пролом', name: 'Удар Щитом', ico: '', cd: 0, target: 'enemy', mult: 1.05, apply: { id: 'break', dur: 2, chance: 0.65 }, mats: ['ingot','ember'], desc: 'Наносит урон и с шансом 65% накладывает Пролом брони на 2 хода.' },
        { id: 'b2', short: 'Щит + Провок.', name: 'Стена Горна', ico: '', cd: 3, target: 'self', shieldPct: 0.30, teamShieldPct: 0.14, applySelf: { id: 'taunt', dur: 2 }, applySelf2: { id: 'defUp', dur: 2 }, mats: ['ingot','frost'], desc: 'Включает Провокацию и Броню на 2 хода, даёт себе щит 30% HP и отряду 14%.' },
        { id: 'b3', vfx: 'quake', short: 'Всем • Горение', name: 'Сотрясение', ico: '', cd: 3, target: 'all_enemies', mult: 0.95, comboDetonate: 'burn', comboMult: 1.55, comboWord: 'РАСКОЛ!', apply: { id: 'break', dur: 2, chance: 0.8 }, mats: ['ingot','rune'], desc: 'Удар по всем врагам + Пролом. КОМБО по Горению: +55% урона и оглушение цели!' },
        { id: 'b4', name: 'Несокрушимый', ico: '', passive: true, unlockStar: 2, mats: ['ingot','core'], desc: 'ПАССИВКА: В начале каждого этапа получает щит 15% HP и +15% защиты.' },
        { id: 'b5', vfx: 'quake', short: 'УЛЬТА • Стан', name: 'ЭГИДА ИМПЕРИИ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 1.45, timedRing: true, teamShieldPct: 0.25, apply: { id: 'stun', dur: 1, chance: 0.65 }, mats: ['core','rune'], desc: 'УЛЬТА: Сокрушительный удар по всем врагам, шанс Оглушения 65% и щит 25% HP отряду.' }
      ]
    },
    {
      id: 'ragnar', name: 'РАГНАР', title: 'Берсерк Пламени', cls: 'might', coalition: 'flame',
      asset: 'berserk', role: 'Урон • Горение и Детонация', starter: true, startStars: 2, unlockShards: 30, unlockPoints: 0,
      baseHp: 760, baseAtk: 192, baseDef: 62, baseSpd: 108, crit: 22,
      comicBg: 'radial-gradient(circle at 50% 45%,#d9321c 0%,#4f0912 75%)',
      skills: [
        { id: 'r1', vfx: 'melee', short: 'Урон + Ожог', name: 'Раскалённый Руб', ico: '', cd: 0, target: 'enemy', mult: 1.12, apply: { id: 'burn', dur: 2, chance: 0.70 }, mats: ['ember','ingot'], desc: 'Мощный удар топором. Шанс 70% поджечь врага (Горение 2 хода).' },
        { id: 'r2', vfx: 'melee', short: 'Урон • Пролом', name: 'Таран Берсерка', ico: '', cd: 2, target: 'enemy', mult: 1.55, comboDetonate: 'break', comboMult: 1.65, comboWord: 'КРАШ!', mats: ['ember','rune'], desc: 'Сокрушительный удар. КОМБО по Пролому: +65% урона и гарантированный крит!' },
        { id: 'r3', vfx: 'quake', short: 'Всем + Ярость', name: 'Вихрь Горна', ico: '', cd: 3, target: 'all_enemies', mult: 1.10, apply: { id: 'burn', dur: 2, chance: 0.80 }, applySelf: { id: 'atkUp', dur: 2 }, mats: ['ember','core'], desc: 'Атакует всех врагов огненным вихрем, поджигает их и даёт себе Ярость +30%.' },
        { id: 'r4', name: 'Кровь Воина', ico: '', passive: true, unlockStar: 2, mats: ['ember','core'], desc: 'ПАССИВКА: Каждый крит восстанавливает Рагнару 12% HP и даёт +20% Шкалы Хода.' },
        { id: 'r5', vfx: 'meteor', short: 'УЛЬТА • Ожог', name: 'МЕТЕОР РАГНАРА', ico: '', cd: 4, unlockStar: 3, target: 'enemy', mult: 2.35, timedRing: true, comboDetonate: 'burn', comboMult: 1.45, comboWord: 'ВЗРЫВ!', mats: ['core','ember'], desc: 'УЛЬТА: Гигантский прыжок с молотом. По цели в Горении наносит +45% взрывного урона!' }
      ]
    },
    {
      id: 'iskra', name: 'ИСКРА', title: 'Маг Шторма и Льда', cls: 'spirit', coalition: 'frost',
      asset: 'mage', role: 'Маг • Контроль и Заморозка', starter: true, startStars: 2, unlockShards: 30, unlockPoints: 0,
      baseHp: 690, baseAtk: 178, baseDef: 58, baseSpd: 114, crit: 18,
      comicBg: 'radial-gradient(circle at 50% 45%,#1290e6 0%,#0b1a4d 75%)',
      skills: [
        { id: 'i1', vfx: 'frostbolt', short: 'Урон + Лёд', name: 'Искра Холода', ico: '', cd: 0, target: 'enemy', mult: 1.05, apply: { id: 'freeze', dur: 2, chance: 0.70 }, mats: ['frost','rune'], desc: 'Ледяной разряд. Шанс 70% наложить Заморозку (-30% скорости хода).' },
        { id: 'i2', vfx: 'blizzard', short: 'Всем • Лёд', name: 'Цепная Молния', ico: '', cd: 2, target: 'all_enemies', mult: 1.02, comboDetonate: 'freeze', comboMult: 1.60, comboWord: 'ШОК!', mats: ['frost','ember'], desc: 'Бьёт всех врагов током. КОМБО по Заморозке: +60% урона и срез 30% шкалы хода!' },
        { id: 'i3', vfx: 'lightning', short: 'Метка -35%ход', name: 'Печать Бури', ico: '', cd: 3, target: 'enemy', mult: 1.45, apply: { id: 'mark', dur: 2, chance: 1.0 }, tmDrain: 0.35, mats: ['rune','frost'], desc: 'Сильный удар, 100% Метка на 2 хода и откат Шкалы Хода врага на 35%.' },
        { id: 'i4', name: 'Отклик Маны', ico: '', passive: true, unlockStar: 2, mats: ['rune','essence'], desc: 'ПАССИВКА: В начале битвы даёт всему отряду +18% Шкалы Хода.' },
        { id: 'i5', vfx: 'storm', short: 'УЛЬТА • Всем', name: 'ГРОЗА ЦИТАДЕЛИ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 1.65, timedRing: true, apply: { id: 'freeze', dur: 2, chance: 0.85 }, mats: ['core','essence'], desc: 'УЛЬТА: Шквал молний по всей арене с высоким шансом Заморозки.' }
      ]
    },
    {
      id: 'valkyrie', name: 'ВАЛЬКИРИЯ', title: 'Небесное Копьё', cls: 'agility', coalition: 'storm',
      asset: 'valkyrie', role: 'Убийца • Скорость и Метка', starter: false, startStars: 2, unlockShards: 30, unlockPoints: 0,
      baseHp: 710, baseAtk: 196, baseDef: 60, baseSpd: 126, crit: 28,
      comicBg: 'radial-gradient(circle at 50% 45%,#f2a81d 0%,#542505 75%)',
      skills: [
        { id: 'v1', vfx: 'spear', short: 'Урон + Метка', name: 'Выпад Копьём', ico: '', cd: 0, target: 'enemy', mult: 1.08, apply: { id: 'mark', dur: 2, chance: 0.75 }, mats: ['ingot','rune'], desc: 'Быстрый укол с шансом 75% повесить Метку (+25% крита по цели).' },
        { id: 'v2', vfx: 'backstab_blink', short: 'Урон • Метка', name: 'Крылатая Казнь', ico: '', cd: 2, target: 'enemy', mult: 1.60, comboDetonate: 'mark', comboMult: 1.70, comboWord: 'КАЗНЬ!', mats: ['rune','core'], desc: 'Смертельный удар. КОМБО по Метке: +70% урона и +50% Шкалы Хода при крите!' },
        { id: 'v3', short: 'Отряд +30%ход', name: 'Клич Вальгаллы', ico: '', cd: 3, target: 'all_allies', tmBoost: 0.30, applyAllies: { id: 'atkUp', dur: 2 }, mats: ['rune','ember'], desc: 'Ускоряет весь отряд на +30% Шкалы Хода и даёт Ярость +30% на 2 хода.' },
        { id: 'v4', name: 'Полёт Сокола', ico: '', passive: true, unlockStar: 2, mats: ['ingot','core'], desc: 'ПАССИВКА: +15 к Скорости и +12% шанса крита в первом раунде каждого этапа.' },
        { id: 'v5', vfx: 'spear', short: 'УЛЬТА • Сквозь броню', name: 'КОПЬЁ РАССВЕТА', ico: '', cd: 4, unlockStar: 3, target: 'enemy', mult: 2.45, timedRing: true, ignoreDef: true, mats: ['core','rune'], desc: 'УЛЬТА: Игнорирует броню цели и пробивает любые щиты!' }
      ]
    },
    {
      id: 'seraphima', name: 'СЕРАФИМА', title: 'Жрица Света', cls: 'spirit', coalition: 'earth',
      asset: 'priestess', role: 'Поддержка • Лечение и Очищение', starter: false, startStars: 2, unlockShards: 30, unlockPoints: 0, storyGrantEp: 'ch1_e4',
      baseHp: 820, baseAtk: 142, baseDef: 74, baseSpd: 110, crit: 12,
      comicBg: 'radial-gradient(circle at 50% 45%,#36d6a8 0%,#0b3b3d 75%)',
      skills: [
        { id: 's1', vfx: 'lightbeam', short: 'Урон + Хил 7%', name: 'Луч Рассвета', ico: '', cd: 0, target: 'enemy', mult: 1.00, healLowestPct: 0.07, mats: ['rune','frost'], desc: 'Бьёт врага светом и лечит самого раненого союзника на 7% его HP.' },
        { id: 's2', short: 'Хил 28% + Снятие', name: 'Молитва Горна', ico: '', cd: 3, target: 'all_allies', healPct: 0.28, cleanse: 2, mats: ['frost','rune'], desc: 'Восстанавливает всему отряду 28% HP и снимает до 2 ослаблений с каждого.' },
        { id: 's3', vfx: 'lightbeam', short: 'Всем • Метка', name: 'Свет Возмездия', ico: '', cd: 3, target: 'all_enemies', mult: 1.00, comboDetonate: 'mark', comboMult: 1.50, comboWord: 'ОЧИЩЕНИЕ!', applyAllies: { id: 'defUp', dur: 2 }, mats: ['rune','ember'], desc: 'Урон всем врагам + Броня отряду. КОМБО по Метке: +50% урона и исцеление отряда.' },
        { id: 's4', name: 'Благословение', ico: '', passive: true, unlockStar: 2, mats: ['rune','essence'], desc: 'ПАССИВКА: В начале каждого хода Серафимы самый раненый союзник получает +5% HP.' },
        { id: 's5', short: 'УЛЬТА • Рес + Хил', name: 'ФЕНИКС РАССВЕТА', ico: '', cd: 5, unlockStar: 3, target: 'all_allies', healPct: 0.40, revive: true, teamShieldPct: 0.18, mats: ['core','essence'], desc: 'УЛЬТА: Воскрешает 1 павшего союзника с 50% HP, лечит весь отряд на 40% и даёт щит!' }
      ]
    },
    {
      id: 'alchemist', name: 'АЛХИМИК', title: 'Мастер Кислоты', cls: 'tech', coalition: 'storm',
      asset: 'alchemist', role: 'Алхимия • Яд и Взрывные колбы', starter: false, startStars: 2, unlockShards: 30, unlockPoints: 0,
      baseHp: 740, baseAtk: 175, baseDef: 66, baseSpd: 112, crit: 18,
      comicBg: 'radial-gradient(circle at 50% 45%,#28b85c 0%,#152b16 75%)',
      skills: [
        { id: 'a1', vfx: 'flask', short: 'Урон + Яд', name: 'Кислотная Колба', ico: '', cd: 0, target: 'enemy', mult: 1.04, apply: { id: 'poison', dur: 2, chance: 0.80 }, mats: ['essence','ember'], desc: 'Бросает колбу: 80% шанс Яда на 2 хода (-7% HP и -15% атаки врага).' },
        { id: 'a2', vfx: 'flask', short: 'Всем • Яд', name: 'Бомба-Детонатор', ico: '', cd: 2, target: 'all_enemies', mult: 0.98, comboDetonate: 'poison', comboMult: 1.70, comboWord: 'БУМ!', apply: { id: 'break', dur: 2, chance: 0.65 }, mats: ['ember','essence'], desc: 'Взрыв по всем. КОМБО по Яду: +70% урона и накладывает Пролом!' },
        { id: 'a3', short: 'Хил + 25%ход', name: 'Эликсир Ускорения', ico: '', cd: 3, target: 'all_allies', tmBoost: 0.25, healPct: 0.16, applyAllies: { id: 'atkUp', dur: 2 }, mats: ['frost','essence'], desc: 'Лечит отряд на 16%, даёт +25% Шкалы Хода и Ярость на 2 хода.' },
        { id: 'a4', name: 'Цепная Реакция', ico: '', passive: true, unlockStar: 2, mats: ['essence','core'], desc: 'ПАССИВКА: За каждое ослабление на цели Алхимик наносит +12% дополнительного урона.' },
        { id: 'a5', vfx: 'flask', short: 'УЛЬТА • Всем', name: 'БУРЯ РЕАКТИВОВ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 1.60, timedRing: true, apply: { id: 'poison', dur: 3, chance: 1.0 }, mats: ['core','essence'], desc: 'УЛЬТА: Заливает всю арену реагентами — 100% Яд на 3 хода и мощный взрыв!' }
      ]
    },
    {
      id: 'goblin_pyro', name: 'ПОДЖИГАТЕЛЬ', title: 'Диверсант Гоблинов', cls: 'agility', coalition: 'flame',
      asset: 'hero_goblin', role: 'Боец-Злодей • Гранаты и Горение', starter: false, startStars: 2, unlockShards: 30, unlockPoints: 0,
      baseHp: 700, baseAtk: 188, baseDef: 55, baseSpd: 122, crit: 25,
      comicBg: 'radial-gradient(circle at 50% 45%,#d96612 0%,#3d100a 75%)',
      skills: [
        { id: 'g1', vfx: 'bomb', short: 'Урон + Ожог', name: 'Коктейль Гоблина', ico: '', cd: 0, target: 'enemy', mult: 1.06, apply: { id: 'burn', dur: 2, chance: 0.85 }, mats: ['ember','ingot'], desc: 'Быстрый бросок: 85% шанс наложить Горение на 2 хода.' },
        { id: 'g2', vfx: 'bomb', short: 'Всем • Горение', name: 'Граната с Таймером', ico: '', cd: 2, target: 'all_enemies', mult: 1.15, comboDetonate: 'burn', comboMult: 1.55, comboWord: 'БАБАХ!', mats: ['ember','essence'], desc: 'Взрывает всех врагов! КОМБО по Горению: +55% урона!' },
        { id: 'g3', vfx: 'bomb', short: 'Стан -30%ход', name: 'Дымовая Завеса', ico: '', cd: 3, target: 'enemy', mult: 1.35, apply: { id: 'stun', dur: 1, chance: 0.75 }, tmDrain: 0.30, mats: ['ingot','rune'], desc: 'Оглушает врага с шансом 75% и откатывает его Шкалу Хода.' },
        { id: 'g4', name: 'Пиромания', ico: '', passive: true, unlockStar: 2, mats: ['ember','core'], desc: 'ПАССИВКА: +10% урона за каждого горящего врага на поле.' },
        { id: 'g5', vfx: 'meteor', short: 'УЛЬТА • Всем', name: 'САЛЮТ ГОРНА', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 1.75, timedRing: true, apply: { id: 'burn', dur: 3, chance: 1.0 }, mats: ['core','ember'], desc: 'УЛЬТА: Шквал бомб по всей команде противника + 100% Горение!' }
      ]
    },
    {
      id: 'lord_lava', name: 'ЛОРД ЛАВЫ', title: 'Колосс Главы 1', cls: 'might', coalition: 'flame',
      asset: 'hero_lava', role: 'Колосс • Магма и Сокрушение', isBossHero: true, starter: false, startStars: 3, unlockShards: 60, unlockPoints: 0, storyLockEp: 'ch1_e4', storyLockLabel: 'Победи Лорда Лавы (Глава 1)',
      baseHp: 1120, baseAtk: 215, baseDef: 88, baseSpd: 96, crit: 20,
      comicBg: 'radial-gradient(circle at 50% 45%,#ff5200 0%,#360708 75%)',
      skills: [
        { id: 'l1', vfx: 'fireball', short: 'Урон + Ожог', name: 'Кулак Магмы', ico: '', cd: 0, target: 'enemy', mult: 1.15, apply: { id: 'burn', dur: 2, chance: 0.85 }, mats: ['ember','core'], desc: 'Тяжёлый удар магмой, 85% шанс Горения.' },
        { id: 'l2', vfx: 'meteor', short: 'Всем • Горение', name: 'Извержение', ico: '', cd: 3, target: 'all_enemies', mult: 1.22, comboDetonate: 'burn', comboMult: 1.60, comboWord: 'КАТАКЛИЗМ!', mats: ['ember','core'], desc: 'Лавовая волна по всем. КОМБО по Горению: +60% урона!' },
        { id: 'l3', short: 'Щит + Ярость', name: 'Панцирь Базальта', ico: '', cd: 3, target: 'self', shieldPct: 0.35, applySelf: { id: 'atkUp', dur: 2 }, applySelf2: { id: 'defUp', dur: 2 }, mats: ['ingot','core'], desc: 'Укрепляется щитом 35% HP, Яростью и Бронёй на 2 хода.' },
        { id: 'l4', name: 'Сердце Вулкана', ico: '', passive: true, unlockStar: 2, mats: ['core','ember'], desc: 'ПАССИВКА: Атакующие Лорда Лавы враги с шансом 50% получают Горение.' },
        { id: 'l5', vfx: 'meteor', short: 'УЛЬТА • Всем', name: 'МОЛОТ КОЛОССА', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 1.90, timedRing: true, apply: { id: 'break', dur: 2, chance: 1.0 }, mats: ['core','rune'], desc: 'УЛЬТА: Раскалывает землю — колоссальный урон всем и 100% Пролом!' }
      ]
    },
    {
      id: 'cryo_colossus', name: 'КРИО-КОЛОСС', title: 'Колосс Главы 2', cls: 'steel', coalition: 'frost',
      asset: 'hero_cryo', role: 'Колосс • Вечная Мерзлота', isBossHero: true, starter: false, startStars: 3, unlockShards: 60, unlockPoints: 0, storyLockEp: 'ch2_e4', storyLockLabel: 'Победи Крио-Колосса (Глава 2)',
      baseHp: 1180, baseAtk: 185, baseDef: 105, baseSpd: 94, crit: 15,
      comicBg: 'radial-gradient(circle at 50% 45%,#1cc4ff 0%,#081f3b 75%)',
      skills: [
        { id: 'c1', vfx: 'frostbolt', short: 'Урон + Лёд', name: 'Ледяная Глыба', ico: '', cd: 0, target: 'enemy', mult: 1.10, apply: { id: 'freeze', dur: 2, chance: 0.85 }, mats: ['frost','core'], desc: 'Бьёт льдом с шансом 85% Заморозки.' },
        { id: 'c2', vfx: 'ice_pillars', short: 'Всем • Лёд', name: 'Снежный Буран', ico: '', cd: 3, target: 'all_enemies', mult: 1.15, comboDetonate: 'freeze', comboMult: 1.65, comboWord: 'КОЛАПС!', apply: { id: 'freeze', dur: 2, chance: 0.70 }, mats: ['frost','core'], desc: 'Массовый удар морозом. КОМБО по Заморозке: +65% урона и Оглушение!' },
        { id: 'c3', short: 'Щит отряду 26%', name: 'Крио-Барьер', ico: '', cd: 3, target: 'all_allies', teamShieldPct: 0.26, applyAllies: { id: 'defUp', dur: 2 }, mats: ['frost','ingot'], desc: 'Укрывает весь отряд ледяным щитом 26% HP и Бронёй на 2 хода.' },
        { id: 'c4', name: 'Стужа Веков', ico: '', passive: true, unlockStar: 2, mats: ['frost','rune'], desc: 'ПАССИВКА: В начале битвы замедляет всех врагов на 20% Шкалы Хода.' },
        { id: 'c5', vfx: 'ice_pillars', short: 'УЛЬТА • Всем', name: 'АБСОЛЮТНЫЙ НОЛЬ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 1.80, timedRing: true, apply: { id: 'stun', dur: 1, chance: 0.75 }, mats: ['core','frost'], desc: 'УЛЬТА: Замораживает всю арену с шансом Оглушения 75%!' }
      ]
    },
    {
      id: 'void_lord', name: 'ЛОРД БЕЗДНЫ', title: 'Колосс Главы 4', cls: 'tech', coalition: 'storm',
      asset: 'hero_void', role: 'Колосс • Проклятия и Хаос', isBossHero: true, starter: false, startStars: 3, unlockShards: 60, unlockPoints: 0, storyLockEp: 'ch4_e4', storyLockLabel: 'Победи Лорда Бездны (Глава 4)',
      baseHp: 1050, baseAtk: 228, baseDef: 82, baseSpd: 118, crit: 26,
      comicBg: 'radial-gradient(circle at 50% 45%,#a832ff 0%,#1a0633 75%)',
      skills: [
        { id: 'vl1', vfx: 'voidorb', short: 'Урон + Пролом', name: 'Клинок Пустоты', ico: '', cd: 0, target: 'enemy', mult: 1.18, apply: { id: 'break', dur: 2, chance: 0.80 }, mats: ['essence','core'], desc: 'Тёмный удар с 80% шансом Пролома брони.' },
        { id: 'vl2', vfx: 'orbital_rift', short: 'Всем • Пролом', name: 'Разлом Бездны', ico: '', cd: 2, target: 'all_enemies', mult: 1.25, comboDetonate: 'break', comboMult: 1.65, comboWord: 'АННИГИЛЯЦИЯ!', tmDrain: 0.25, mats: ['essence','core'], desc: 'Урон всем и откат хода. КОМБО по Пролому: +65% урона!' },
        { id: 'vl3', vfx: 'voidorb', short: 'Яд + Вампиризм', name: 'Высасывание Душ', ico: '', cd: 3, target: 'enemy', mult: 1.85, healSelfPct: 0.30, apply: { id: 'poison', dur: 3, chance: 1.0 }, mats: ['essence','rune'], desc: 'Мощный удар, 100% Яд на 3 хода и самоисцеление на 30% HP.' },
        { id: 'vl4', name: 'Владыка Разлома', ico: '', passive: true, unlockStar: 2, mats: ['essence','core'], desc: 'ПАССИВКА: +15% крита и +15% урона всему отряду против боссов.' },
        { id: 'vl5', vfx: 'orbital_rift', short: 'УЛЬТА • Сквозь броню', name: 'КОНЕЦ ВРЕМЁН', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.05, timedRing: true, ignoreDef: true, mats: ['core','essence'], desc: 'УЛЬТА: Игнорирует броню всех врагов и наносит сокрушительный урон Бездны!' }
      ]
    },
    {
      id: 'ash_dragon', name: 'ПЕПЕЛЬНЫЙ ДРАКОН', title: 'Повелитель Пиков', cls: 'agility', coalition: 'flame',
      asset: 'hero_dragon', role: 'БОСС • Добивание и Сферы Пламени', isBossHero: true, starter: false, startStars: 2, unlockShards: 45, unlockPoints: 0, storyLockEp: 'ch3_e4', storyLockLabel: 'Победи Пепельного Дракона (Глава 3)',
      baseHp: 870, baseAtk: 214, baseDef: 72, baseSpd: 118, crit: 26,
      comicBg: 'radial-gradient(circle at 50% 45%,#ff9e24 0%,#5c1208 75%)',
      skills: [
        { id: 'ad1', vfx: 'melee', short: 'Урон + Пролом', name: 'Коготь Пепла', ico: '', cd: 0, target: 'enemy', mult: 1.16, apply: { id: 'break', dur: 2, chance: 0.75 }, mats: ['ember','ingot'], desc: 'Рвёт броню врага когтями и с шансом 75% накладывает Пролом на 2 хода.' },
        { id: 'ad2', vfx: 'fireball', short: 'Всем • ++Ход', name: 'Крыло Бури', ico: '', cd: 2, target: 'all_enemies', mult: 1.08, apply: { id: 'burn', dur: 2, chance: 0.85 }, apply2: { id: 'mark', dur: 2, chance: 0.75 }, tmBoostSelf: 0.25, mats: ['ember','rune'], desc: 'Накрывает врагов пламенем, накладывает Горение и Метку, ускоряя свой ход на 25%.' },
        { id: 'ad3', vfx: 'spear', short: 'Добив. • Метка', name: 'Опаляющий Рывок', ico: '', cd: 3, target: 'enemy', mult: 1.72, executeBonus: true, comboDetonate: 'mark', comboMult: 1.70, comboWord: 'КАЗНЬ ПЕПЛА!', ignoreDef: true, mats: ['core','ember'], desc: 'Игнорирует броню и бьёт +25% по врагам ниже 45% HP. КОМБО по Метке: +70% урона!' },
        { id: 'ad4', name: 'Небесная Чешуя', ico: '', passive: true, unlockStar: 2, mats: ['core','rune'], desc: 'ПАССИВКА: +20% крит-урона и в начале каждого боя призывает на арену Сферу Пламени!' },
        { id: 'ad5', vfx: 'meteor', short: 'УЛЬТА • Ожог', name: 'СУД ПЕПЛА', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.15, timedRing: true, comboDetonate: 'burn', comboMult: 1.50, comboWord: 'ИНФЕРНО!', stripShield: true, mats: ['core','essence'], desc: 'УЛЬТА: Сметает вражеские щиты и обрушивает огненный шквал. КОМБО по Горению: +50% урона!' }
      ]
    },
    {
      id: 'prime_colossus', name: 'ПЕРВОКОЛОСС', title: 'Сердце Первого Горна', cls: 'steel', coalition: 'earth',
      asset: 'hero_prime', role: 'КОЛОСС • Щиты, Очищение и Суд Горна', isBossHero: true, starter: false, startStars: 3, unlockShards: 60, unlockPoints: 0, storyLockEp: 'ch5_e4', storyLockLabel: 'Победи Первоколосса (Глава 5)',
      baseHp: 1120, baseAtk: 232, baseDef: 96, baseSpd: 116, crit: 24,
      comicBg: 'radial-gradient(circle at 50% 45%,#ffd84a 0%,#361606 75%)',
      skills: [
        { id: 'pc1', vfx: 'quake', short: 'Урон + Пролом', name: 'Молот Первого Горна', ico: '', cd: 0, target: 'enemy', mult: 1.20, apply: { id: 'break', dur: 2, chance: 0.85 }, mats: ['core','ingot'], desc: 'Тяжёлый удар рунной наковальней с 85% шансом Пролома брони на 2 хода.' },
        { id: 'pc2', vfx: 'support', short: 'Щит + АТК + Снятие', name: 'Бастион Эпох', ico: '', cd: 3, target: 'all_allies', teamShieldPct: 0.24, applyAllies: { id: 'atkUp', dur: 2 }, cleanseAll: 1, mats: ['core','rune'], desc: 'Накрывает весь отряд рунным щитом 24% HP, даёт +30% АТК и снимает 1 ослабление с каждого!' },
        { id: 'pc3', vfx: 'fireball', short: 'Всем • Ожог', name: 'Расплав Стали', ico: '', cd: 2, target: 'all_enemies', mult: 1.28, comboDetonate: 'burn', comboMult: 1.65, comboWord: 'ПЕРВОПЛАМЯ!', apply: { id: 'burn', dur: 2, chance: 0.85 }, mats: ['ember','core'], desc: 'Обжигает всех врагов пламенем (85% Горение). КОМБО по Горению: +65% урона!' },
        { id: 'pc4', name: 'Сердце Наковальни', ico: '', passive: true, unlockStar: 2, mats: ['core','essence'], desc: 'ПАССИВКА: В начале каждой волны даёт отряду +1 заряд Удара Горна и личный щит 14% HP!' },
        { id: 'pc5', vfx: 'meteor', short: 'УЛЬТА • Пролом', name: 'СУД ПЕРВОГО ГОРНА', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.25, timedRing: true, ignoreDef: true, spawnOrb: true, comboDetonate: 'break', comboMult: 1.55, comboWord: 'КЛЕЙМО ЭПОХ!', mats: ['core','essence'], desc: 'УЛЬТА: Игнорирует броню, призывает Сферу Горна на арену и взрывает Пролом (+55% урона)!' }
      ]
    },
    {
      id: 'astral_architect', name: 'АРХИТЕКТОР', title: 'Зодчий Разлома', cls: 'tech', coalition: 'storm',
      asset: 'hero_astral', role: 'МИФИК • Астральный Контроль, Сферы и Пробой', isBossHero: true, starter: false, startStars: 3, unlockShards: 60, unlockPoints: 0, storyLockEp: 'ch6_e4', storyLockLabel: 'Победи Архитектора (Глава 6)',
      baseHp: 1180, baseAtk: 248, baseDef: 102, baseSpd: 124, crit: 26,
      comicBg: 'radial-gradient(circle at 50% 45%,#a44dff 0%,#140826 76%)',
      skills: [
        { id: 'aa1', vfx: 'crescent', short: 'Срез • Метка', name: 'Компас Разлома', ico: '', cd: 0, target: 'enemy', mult: 1.24, ignoreDef: true, apply: { id: 'mark', dur: 2, chance: 0.85 }, mats: ['core','rune'], desc: 'Рассекает пространство в обход брони с 85% шансом Метки на 2 хода.' },
        { id: 'aa2', vfx: 'support', short: 'Щит + Ход + Ярость', name: 'Орбитальный Контур', ico: '', cd: 3, target: 'all_allies', teamShieldPct: 0.25, tmBoost: 0.18, cleanseAll: 1, mats: ['core','essence'], desc: 'Окружает отряд щитом 25% HP, ускоряет ход на +18% и снимает 1 ослабление.' },
        { id: 'aa3', vfx: 'blade_rain', short: 'Всем • Пролом', name: 'Астролябия Бездны', ico: '', cd: 2, target: 'all_enemies', mult: 1.32, apply: { id: 'break', dur: 2, chance: 0.85 }, comboDetonate: 'mark', comboMult: 1.65, comboWord: 'СИНГУЛЯРНОСТЬ!', mats: ['rune','essence'], desc: 'Обрушивает звёздный разлом на всех врагов (85% Пролом). КОМБО по Метке: +65% урона!' },
        { id: 'aa4', name: 'Сердце Астролябии', ico: '', passive: true, unlockStar: 2, mats: ['core','essence'], desc: 'ПАССИВКА: В начале волны даёт себе Щит 16% HP, +12% Ярости Дуэта и +1 заряд Горна!' },
        { id: 'aa5', vfx: 'orbital_rift', short: 'УЛЬТА • Сфера', name: 'ЭДИКТ ВЕЧНОСТИ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.38, timedRing: true, ignoreDef: true, spawnOrb: true, comboDetonate: 'break', comboMult: 1.65, comboWord: 'ПЕРЕКОВКА МИРА!', mats: ['core','essence'], desc: 'УЛЬТА: Игнорирует броню, призывает Сферу Бездны и взрывает Пролом (+65% урона)!' }
      ]
    },
    {
      id: 'vulcan', name: 'ВУЛКАН', title: 'Гладиатор Горна', cls: 'might', coalition: 'flame',
      asset: 'hero_vulcan', role: 'Разрушитель щитов • Цепи • Накал', starter: false, startStars: 1, unlockShards: 45, unlockPoints: 0,
      baseHp: 890, baseAtk: 174, baseDef: 76, baseSpd: 105, crit: 20,
      comicBg: 'radial-gradient(circle at 50% 45%,#d94212 0%,#260a05 78%)',
      skills: [
        { id: 'vu1', vfx: 'melee', short: 'Щит-бой • Накал', name: 'Цепной Разрез', ico: '', cd: 0, target: 'enemy', mult: 1.08, stripShield: true, apply: { id: 'burn', dur: 2, chance: 0.65 }, mats: ['ember','ingot'], desc: 'Рубит врага цепным клинком, срывает Щит и с шансом 65% вешает Горение (2 х.).' },
        { id: 'vu2', vfx: 'chain_pull', short: 'Пролом • Комбо', name: 'Раскалённый Захват', ico: '', cd: 2, target: 'enemy', mult: 1.42, apply: { id: 'break', dur: 2, chance: 0.85 }, comboDetonate: 'break', comboMult: 1.55, comboWord: 'ВЗРЫВ ЦЕПИ!', mats: ['ember','rune'], desc: 'Тяжёлый захват с Проломом (85%). КОМБО по Пролому: +55% урона!' },
        { id: 'vu3', vfx: 'quake', short: 'Всем • Ожог', name: 'Лавовый Вихрь', ico: '', cd: 3, target: 'all_enemies', mult: 1.04, apply: { id: 'burn', dur: 2, chance: 0.78 }, comboDetonate: 'burn', comboMult: 1.55, comboWord: 'ПЛАВКА!', mats: ['ember','core'], desc: 'Круговой удар магмы по всем врагам. КОМБО по Горению: +55% урона!' },
        { id: 'vu4', name: 'Цепи Магмы', ico: '', passive: true, unlockStar: 2, mats: ['ember','core'], desc: 'ПАССИВКА: На старте волны даёт +20 Накала и +14% урона по врагам с Проломом или Щитом.' },
        { id: 'vu5', vfx: 'chain_pull', short: 'УЛЬТА • Пробой', name: 'ГНЕВ ТИГЛЯ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.25, timedRing: true, stripShield: true, comboDetonate: 'burn', comboMult: 1.65, comboWord: 'КАЗНЬ ГОРНА!', mats: ['core','essence'], desc: 'УЛЬТА: Срывает вражеские щиты, крушит всех врагов и взрывает Горение (+65%)!' }
      ]
    },
    {
      id: 'vector', name: 'ВЕКТОР', title: 'Инженер Шестерён', cls: 'tech', coalition: 'storm',
      asset: 'hero_vector', role: 'Дрон-добивание • Метка • Ускорение', starter: false, startStars: 1, unlockShards: 45, unlockPoints: 0,
      baseHp: 780, baseAtk: 168, baseDef: 68, baseSpd: 118, crit: 22,
      comicBg: 'radial-gradient(circle at 50% 45%,#6e26c4 0%,#140b24 78%)',
      skills: [
        { id: 've1', vfx: 'lightning', short: 'Метка + Ход', name: 'Эфирный Выстрел', ico: '', cd: 0, target: 'enemy', mult: 1.04, tmBoostSelf: 0.12, apply: { id: 'mark', dur: 2, chance: 0.75 }, mats: ['rune','ingot'], desc: 'Стреляет из паровой пушки: 75% шанс Метки (2 х.) и +12% своей шкалы хода.' },
        { id: 've2', vfx: 'drone', short: 'Игнор • Метка', name: 'Залп Дрона', ico: '', cd: 2, target: 'enemy', mult: 1.44, ignoreDef: true, comboDetonate: 'mark', comboMult: 1.60, comboWord: 'ПРИЦЕЛ!', mats: ['rune','core'], desc: 'Дрон бьёт в обход брони! КОМБО по Метке: +60% урона.' },
        { id: 've3', vfx: 'support', short: 'Отряд • +Ход', name: 'Паровая Перегрузка', ico: '', cd: 3, target: 'all_allies', teamShieldPct: 0.14, tmBoost: 0.22, applyAllies: { id: 'atkUp', dur: 2 }, mats: ['ingot','rune'], desc: 'Ускоряет весь отряд на +22% шкалы хода, даёт Щит 14% HP и +30% АТК (2 х.).' },
        { id: 've4', name: 'Механо-Дрон', ico: '', passive: true, unlockStar: 2, mats: ['rune','essence'], desc: 'ПАССИВКА: В начале этапа дрон вешает Метку на врага и даёт Вектору +15% шкалы хода.' },
        { id: 've5', vfx: 'orbital_rift', short: 'УЛЬТА • Разряд', name: 'ОРБИТАЛЬНЫЙ РАЗРЯД', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.10, timedRing: true, ignoreDef: true, comboDetonate: 'mark', comboMult: 1.60, comboWord: 'ПЕРЕГРУЗКА!', mats: ['core','essence'], desc: 'УЛЬТА: Игнорирует броню всех врагов и взрывает Метку (+60% урона)!' }
      ]
    },
    {
      id: 'selena', name: 'СЕЛЕНА', title: 'Оракул Затмения', cls: 'spirit', coalition: 'frost',
      asset: 'hero_selena', role: 'Контроль хода • Щиты • Рассеивание', starter: false, startStars: 1, unlockShards: 45, unlockPoints: 0,
      baseHp: 820, baseAtk: 154, baseDef: 74, baseSpd: 114, crit: 18,
      comicBg: 'radial-gradient(circle at 50% 45%,#7e24b8 0%,#12081c 78%)',
      skills: [
        { id: 'se1', vfx: 'crescent', short: 'Срыв щита • -Ход', name: 'Лунный Удар', ico: '', cd: 0, target: 'enemy', mult: 1.02, stripShield: true, tmDrain: 0.15, apply: { id: 'weak', dur: 2, chance: 0.65 }, mats: ['rune','essence'], desc: 'Срывает вражеский Щит, ослабляет цель (65%) и замедляет её ход.' },
        { id: 'se2', vfx: 'support', short: 'Очищ. + Щит', name: 'Покров Затмения', ico: '', cd: 3, target: 'all_allies', teamShieldPct: 0.18, cleanseAll: 1, applyAllies: { id: 'atkUp', dur: 2 }, mats: ['rune','frost'], desc: 'Снимает 1 ослабление с отряда, даёт Щит 18% HP и +30% АТК (2 х.).' },
        { id: 'se3', vfx: 'blade_rain', short: 'Всем • Слабость', name: 'Сдвиг Фазы', ico: '', cd: 3, target: 'all_enemies', mult: 1.00, apply: { id: 'weak', dur: 2, chance: 0.80 }, comboDetonate: 'mark', comboMult: 1.55, comboWord: 'ЗАТМЕНИЕ!', mats: ['essence','rune'], desc: 'Накрывает всех врагов Слабостью (80%). КОМБО по Метке: +55% урона!' },
        { id: 'se4', name: 'Орбита Луны', ico: '', passive: true, unlockStar: 2, mats: ['essence','core'], desc: 'ПАССИВКА: На старте волны даёт отряду +12 Ярости Дуэта и +10% шкалы хода.' },
        { id: 'se5', vfx: 'blade_rain', short: 'УЛЬТА • Пролом', name: 'ПОЛНОЕ ЗАТМЕНИЕ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.05, timedRing: true, stripShield: true, apply: { id: 'break', dur: 2, chance: 0.90 }, healPct: 0.14, mats: ['essence','core'], desc: 'УЛЬТА: Срывает щиты всех врагов, вешает Пролом (90%) и лечит отряд на 14% HP!' }
      ]
    },
    {
      id: 'freya', name: 'ФРЕЙЯ', title: 'Крио-Охотница', cls: 'agility', coalition: 'frost',
      asset: 'hero_freya', role: 'Снайпер • Заморозка • Пробитие', starter: false, startStars: 1, unlockShards: 45, unlockPoints: 0,
      baseHp: 740, baseAtk: 184, baseDef: 62, baseSpd: 122, crit: 26,
      comicBg: 'radial-gradient(circle at 50% 45%,#1c98d4 0%,#081c2e 78%)',
      skills: [
        { id: 'fr1', vfx: 'aurora_arrow', short: 'Игнор • Лёд', name: 'Ледяная Стрела', ico: '', cd: 0, target: 'enemy', mult: 1.08, ignoreDef: true, apply: { id: 'freeze', dur: 1, chance: 0.55 }, mats: ['frost','ingot'], desc: 'Точный выстрел в обход брони с шансом 55% наложить Заморозку.' },
        { id: 'fr2', vfx: 'spear', short: 'Снайпер • Лёд', name: 'Пробивной Залп', ico: '', cd: 2, target: 'enemy', mult: 1.52, ignoreDef: true, comboDetonate: 'freeze', comboMult: 1.65, comboWord: 'РАСКОЛ ЛЬДА!', mats: ['frost','rune'], desc: 'Сверхточный выстрел без учёта брони! КОМБО по Заморозке: +65% урона!' },
        { id: 'fr3', vfx: 'ice_pillars', short: 'Всем • Лёд', name: 'Град Инея', ico: '', cd: 3, target: 'all_enemies', mult: 1.02, apply: { id: 'freeze', dur: 1, chance: 0.72 }, comboDetonate: 'break', comboMult: 1.50, comboWord: 'СТУЖА!', mats: ['frost','core'], desc: 'Обрушивает ледяные стрелы на всех врагов (72% Заморозка). КОМБО по Пролому: +50%!' },
        { id: 'fr4', name: 'Охотничий Глаз', ico: '', passive: true, unlockStar: 2, mats: ['frost','essence'], desc: 'ПАССИВКА: Начинает каждую волну с +20% шкалы хода и получает +18% крита по целям со Льдом.' },
        { id: 'fr5', vfx: 'blade_rain', short: 'УЛЬТА • Крио', name: 'СТРЕЛА ЗИМЫ', ico: '', cd: 4, unlockStar: 3, target: 'enemy', mult: 2.55, timedRing: true, ignoreDef: true, comboDetonate: 'freeze', comboMult: 1.70, comboWord: 'АБСОЛЮТ!', mats: ['frost','core'], desc: 'УЛЬТА: Сокрушительный снайперский выстрел в обход брони! КОМБО по Льду: +70%!' }
      ]
    },
    // === v16.22 Step 15: 3 SECRET MYTHICS (Prismatic Tier — Gods of the Forge) ===
    {
      id: 'chronos_zero', name: 'ХРОНОС-0', title: 'Повелитель Нулевого Часа', cls: 'tech', coalition: 'frost',
      asset: 'hero_chronos', role: 'МИФИК • Остановка Времени, Откат и Воскрешение',
      isMythic: true, isBossHero: true, starter: false, startStars: 3, unlockShards: 100, unlockPoints: 0,
      baseHp: 1320, baseAtk: 274, baseDef: 112, baseSpd: 132, crit: 30,
      spriteScale: 1.07, anchorX: 0.416, anchorAtkX: 0.459,
      mythicCol: '#4cf4ff', mythicCol2: '#c468ff', mythicScar: 'mythic_chronos',
      comicBg: 'radial-gradient(circle at 50% 45%,#36d8ff 0%,#140b30 76%)',
      skills: [
        { id: 'ch1', vfx: 'crescent', short: 'Игнор • -Ход', name: 'Разрез Хроноса', ico: '', cd: 0, target: 'enemy', mult: 1.28, ignoreDef: true, tmDrain: 0.18, apply: { id: 'mark', dur: 2, chance: 0.90 }, mats: ['rune','essence'], desc: 'Рассекает время в обход брони, крадёт 18% шкалы хода и с шансом 90% вешает Метку.' },
        { id: 'ch2', vfx: 'support', short: 'Откат • Щит • Ход', name: 'Петля Времени', ico: '', cd: 3, target: 'all_allies', teamShieldPct: 0.28, tmBoost: 0.28, healPct: 0.18, cleanseAll: 2, mats: ['rune','core'], desc: 'Перематывает раны отряда: лечит 18% HP, даёт Щит 28% HP, +28% хода и снимает 2 ослабления.' },
        { id: 'ch3', vfx: 'orbital_rift', short: 'Всем • Заморозка', name: 'Осколок Эпох', ico: '', cd: 2, target: 'all_enemies', mult: 1.42, apply: { id: 'freeze', dur: 1, chance: 0.85 }, apply2: { id: 'break', dur: 2, chance: 0.85 }, comboDetonate: 'mark', comboMult: 1.75, comboWord: 'ВНЕ ВРЕМЕНИ!', mats: ['essence','core'], desc: 'Дробит циферблат над врагами (85% Заморозка и Пролом). КОМБО по Метке: +75% урона!' },
        { id: 'ch4', name: 'Хранитель Циферблата', ico: '', passive: true, unlockStar: 2, mats: ['core','essence'], desc: 'ПАССИВКА: Раз за бой отматывает смертельный удар по союзнику, возвращая его в строй! На старте волны +18% шкалы хода и Щит.' },
        { id: 'ch5', vfx: 'orbital_rift', short: 'УЛЬТА • Стоп-Время', name: 'ОСТАНОВКА ВЕЧНОСТИ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.65, timedRing: true, ignoreDef: true, tmDrain: 0.45, apply: { id: 'stun', dur: 1, chance: 0.85 }, mythicScar: 'mythic_chronos', comboDetonate: 'freeze', comboMult: 1.75, comboWord: 'НУЛЕВОЙ ЧАС!', mats: ['core','essence'], desc: 'УЛЬТА: Останавливает время врагов (-45% хода, 85% Стан), бьёт сквозь броню и впечатывает Разлом Времени в арену!' }
      ]
    },
    {
      id: 'morra', name: 'МОРРА', title: 'Жнец Пепла и Душ', cls: 'agility', coalition: 'storm',
      asset: 'hero_morra', role: 'МИФИК • Кровь как Сила ×2.4, Души и Казнь',
      isMythic: true, isBossHero: true, starter: false, startStars: 3, unlockShards: 100, unlockPoints: 0,
      baseHp: 1240, baseAtk: 296, baseDef: 98, baseSpd: 136, crit: 34,
      spriteScale: 1.07, anchorX: 0.400, anchorAtkX: 0.472, hoverAmp: 5.5,
      mythicCol: '#ff385c', mythicCol2: '#46ffd2', mythicScar: 'mythic_morra',
      comicBg: 'radial-gradient(circle at 50% 45%,#d91c3e 0%,#12060c 76%)',
      skills: [
        { id: 'mo1', vfx: 'crescent', short: 'Игнор • Жатва', name: 'Жатва Душ', ico: '', cd: 0, target: 'enemy', mult: 1.32, ignoreDef: true, healSelfPct: 0.08, apply: { id: 'burn', dur: 2, chance: 0.85 }, mats: ['ember','essence'], desc: 'Рассекает цель двойной косой в обход брони (85% Ожог) и поглощает 8% HP из фонарей душ.' },
        { id: 'mo2', vfx: 'voidorb', short: 'Казнь • -15%HP', name: 'Кровавый Обет', ico: '', cd: 2, target: 'enemy', mult: 1.92, hpCostPct: 0.15, executeBonus: true, ignoreDef: true, apply: { id: 'break', dur: 2, chance: 0.90 }, comboDetonate: 'burn', comboMult: 1.75, comboWord: 'ПЕПЕЛ ДУШ!', mats: ['core','essence'], desc: 'Жертвует 15% HP ради разгона урона (до ×2.4): смертоносный выпад в обход брони с добиванием и 90% Проломом. КОМБО по Горению: +75%!' },
        { id: 'mo3', vfx: 'backstab_blink', short: 'Всем • -15%HP', name: 'Фонари Затмения', ico: '', cd: 3, target: 'all_enemies', mult: 1.38, hpCostPct: 0.15, stripShield: true, tmBoostSelf: 0.25, apply: { id: 'mark', dur: 2, chance: 0.90 }, apply2: { id: 'weak', dur: 2, chance: 0.80 }, mats: ['rune','essence'], desc: 'Жертвует 15% HP и выпускает духов из трёх фонарей: срывает щиты, вешает Метку и Слабость, ускоряя Морру на +25% хода.' },
        { id: 'mo4', name: 'Цена Бессмертия', ico: '', passive: true, unlockStar: 2, mats: ['core','essence'], desc: 'ПАССИВКА: Чем ниже HP Морры, тем яростнее горят три орбитальные души (до ×2.4 урона и призрачный доп. удар)!' },
        { id: 'mo5', vfx: 'backstab_blink', short: 'УЛЬТА • Жатва Богов', name: 'ЗАТМЕНИЕ ЖНЕЦА', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.75, timedRing: true, ignoreDef: true, stripShield: true, executeBonus: true, mythicScar: 'mythic_morra', comboDetonate: 'mark', comboMult: 1.80, comboWord: 'ЖАТВА БОГОВ!', mats: ['core','essence'], desc: 'УЛЬТА: Срывает щиты, казнит ослабленных врагов сквозь броню и выжигает Печать Жнеца на полу арены!' }
      ]
    },
    {
      id: 'hephaestion', name: 'ГЕФЕСТИОН', title: 'Первокузнец Титанов', cls: 'might', coalition: 'earth',
      asset: 'hero_hephaestion', role: 'МИФИК • Живой Сплав, Рост Титана и Выплавка',
      isMythic: true, isBossHero: true, starter: false, startStars: 3, unlockShards: 100, unlockPoints: 0,
      baseHp: 1460, baseAtk: 282, baseDef: 124, baseSpd: 118, crit: 28,
      spriteScale: 1.09, anchorX: 0.473, anchorAtkX: 0.435,
      mythicCol: '#ff7b1c', mythicCol2: '#ffe252', mythicScar: 'mythic_hephaestion',
      comicBg: 'radial-gradient(circle at 50% 45%,#ff6b14 0%,#260904 76%)',
      skills: [
        { id: 'he1', vfx: 'quake', short: 'Пролом • Ожог', name: 'Наковальня Титана', ico: '', cd: 0, target: 'enemy', mult: 1.30, stripShield: true, apply: { id: 'break', dur: 2, chance: 0.90 }, apply2: { id: 'burn', dur: 2, chance: 0.80 }, mats: ['ember','ingot'], desc: 'Сокрушает щит цели молотом-наковальней, накладывая Пролом (90%) и Ожог (80%).' },
        { id: 'he2', vfx: 'support', short: 'Щит Титана • АТК+', name: 'Доменный Сплав', ico: '', cd: 3, target: 'self', shieldPct: 0.42, teamShieldPct: 0.22, applySelf: { id: 'atkUp', dur: 2 }, applySelf2: { id: 'defUp', dur: 2 }, mats: ['ember','core'], desc: 'Закаляет броню расплавом: Щит 42% себе, 22% отряду, Ярость +30% и Броня +30% на 2 хода.' },
        { id: 'he3', vfx: 'meteor', short: 'Всем • Расплав', name: 'Молот Катаклизма', ico: '', cd: 2, target: 'all_enemies', mult: 1.48, apply: { id: 'burn', dur: 2, chance: 0.95 }, comboDetonate: 'break', comboMult: 1.75, comboWord: 'ПЕРЕПЛАВКА!', mats: ['ember','core'], desc: 'Заливает арену жидким металлом (95% Горение). КОМБО по Пролому: +75% урона!' },
        { id: 'he4', name: 'Живой Сплав', ico: '', passive: true, unlockStar: 2, mats: ['core','essence'], desc: 'ПАССИВКА: Каждый ход и удар копит стаки «Живого Сплава» — Гефестион физически растёт в бою, усиливает урон и выплавляет золото!' },
        { id: 'he5', vfx: 'meteor', short: 'УЛЬТА • Переплавка', name: 'КЛЕЙМО ПЕРВОГОРНА', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.70, timedRing: true, ignoreDef: true, stripShield: true, spawnOrb: true, mythicScar: 'mythic_hephaestion', comboDetonate: 'burn', comboMult: 1.80, comboWord: 'КУЗНИЦА МИРОВ!', mats: ['core','essence'], desc: 'УЛЬТА: Вбивает раскалённую наковальню в арену сквозь броню, призывает Сферу Горна и взрывает Горение (+80%)!' }
      ]
    },
    {
      id: 'aurelion_apex', name: 'АУРЕЛИОН', title: 'Владыка Четырёх Стихий', cls: 'spirit', coalition: 'apex',
      asset: 'hero_apex', goldAsset: 'hero_apex_gold', role: 'АПЕКС • Сбор 4 Стихий и Золотое Пробуждение',
      isApex: true, isMythic: true, isBossHero: true, starter: false, startStars: 3, unlockShards: 120, unlockPoints: 0, storyLockLabel: 'Собери 4 Стихийные Печати (Гл.1–4)',
      baseHp: 1580, baseAtk: 312, baseDef: 132, baseSpd: 134, crit: 32,
      spriteScale: 1.15, anchorX: 0.48, anchorAtkX: 0.45,
      mythicCol: '#46ffbe', mythicCol2: '#ffd84a', mythicScar: 'mythic_hephaestion',
      comicBg: 'radial-gradient(circle at 50% 45%,#46ffbe 0%,#ffd84a 36%,#120a1c 82%)',
      skills: [
        { id: 'ap1', vfx: 'lightning', short: 'Игнор • Сфера', name: 'Клинок Стихий', ico: '', cd: 0, target: 'enemy', mult: 1.36, ignoreDef: true, apply: { id: 'burn', dur: 2, chance: 0.85 }, mats: ['rune','core'], desc: 'Удар в обход брони (85% Горение). Зажигает недостающую Сферу Стихии вокруг Аурелиона.' },
        { id: 'ap2', vfx: 'support', short: 'Щит • +2 Сферы', name: 'Колесо Четырёх Печатей', ico: '', cd: 3, target: 'all_allies', teamShieldPct: 0.26, tmBoost: 0.24, applyAllies: { id: 'atkUp', dur: 2 }, apexOrbGain: 2, mats: ['rune','essence'], desc: 'Даёт отряду Щит 26% HP, +24% хода, Ярость +30% и зажигает сразу 2 недостающие Стихии!' },
        { id: 'ap3', vfx: 'elemental_vortex', short: 'Всем • Лёд+Пролом', name: 'Вихрь Первогорна', ico: '', cd: 2, target: 'all_enemies', mult: 1.54, apply: { id: 'freeze', dur: 1, chance: 0.85 }, apply2: { id: 'break', dur: 2, chance: 0.85 }, comboDetonate: 'burn', comboMult: 1.75, comboWord: 'КАТАКЛИЗМ СТИХИЙ!', mats: ['frost','core'], desc: 'Замораживает и пробивает всех врагов (85%). КОМБО по Горению: +75% урона!' },
        { id: 'ap4', name: 'Золотое Пробуждение', ico: '', passive: true, unlockStar: 2, mats: ['core','essence'], desc: 'ПАССИВКА: Ходы союзников Пламени, Мороза, Молнии и Земли зажигают 4 Сферы. При 4/4 Аурелион пробуждается в ЗОЛОТУЮ ФОРМУ: сбрасывает КД, получает Золотой Щит 35%, +28% АТК и +20% крита!' },
        { id: 'ap5', vfx: 'elemental_vortex', short: 'УЛЬТА • 4 Стихии', name: 'СУД ЧЕТЫРЁХ СТИХИЙ', ico: '', cd: 4, unlockStar: 3, target: 'all_enemies', mult: 2.85, timedRing: true, ignoreDef: true, stripShield: true, apply: { id: 'stun', dur: 1, chance: 0.90 }, comboDetonate: 'break', comboMult: 1.85, comboWord: 'ЗОЛОТОЙ ДРАКОН!', mats: ['core','essence'], desc: 'УЛЬТА: Золотой Дракон обрушивает вихрь 4 стихий сквозь броню и щиты (90% Стан). В Золотой Форме +25% урона!' }
      ]
    }
  ],

  // Enemy Templates for Multi-Stage Waves
  ENEMIES: {
    imp:       { id: 'imp',       name: 'Бес Пепла',      asset: 'minion_imp',   cls: 'agility', hp: 940,  atk: 195, def: 58, spd: 120, skills: [{ name: 'Укус Искры', mult: 1.0, apply: { id: 'burn', dur: 2, chance: 0.45 } }] },
    goblin:    { id: 'goblin',    name: 'Поджигатель',    asset: 'enemy_goblin', cls: 'agility', hp: 1380, atk: 248, def: 74, spd: 126, skills: [{ name: 'Коктейль', mult: 1.0, apply: { id: 'burn', dur: 2, chance: 0.65 } }, { name: 'Граната', mult: 0.85, aoe: true, cd: 3 }] },
    golem:     { id: 'golem',     name: 'Рудный Голем',   asset: 'enemy_golem',  cls: 'steel',   hp: 2050, atk: 235, def: 112, spd: 106,  skills: [{ name: 'Каменный Кулак', mult: 1.1, apply: { id: 'break', dur: 2, chance: 0.55 } }, { name: 'Панцирь', shieldPct: 0.25, selfBuff: 'taunt', cd: 3 }] },
    lich:      { id: 'lich',      name: 'Крио-Лич',       asset: 'enemy_lich',   cls: 'spirit',  hp: 1680, atk: 285, def: 86, spd: 120, skills: [{ name: 'Луч Стужи', mult: 1.05, apply: { id: 'freeze', dur: 2, chance: 0.65 } }, { name: 'Проклятие', mult: 0.88, aoe: true, apply: { id: 'poison', dur: 2, chance: 0.60 }, cd: 3 }] },
    frost_sapper:   { id: 'frost_sapper',   name: 'Сапёр Мороза',     asset: 'enemy_frost_sapper',   cls: 'agility', hp: 1460, atk: 268, def: 74,  spd: 127, skills: [{ name: 'Бочка Стужи', mult: 1.06, apply: { id: 'freeze', dur: 2, chance: 0.68 } }, { name: 'Ледяной Подрыв', mult: 0.88, aoe: true, apply: { id: 'freeze', dur: 1, chance: 0.50 }, cd: 3 }] },
    frost_imp:      { id: 'frost_imp',      name: 'Ледяной Бес',      asset: 'minion_frost_imp',     cls: 'agility', hp: 1120, atk: 232, def: 64,  spd: 124, skills: [{ name: 'Коготь Инея', mult: 1.02, apply: { id: 'freeze', dur: 2, chance: 0.55 } }] },
    cryo_guard:     { id: 'cryo_guard',     name: 'Крио-Страж',       asset: 'enemy_cryo_guard',     cls: 'steel',   hp: 2180, atk: 245, def: 118, spd: 108, skills: [{ name: 'Ледяная Секира', mult: 1.08, apply: { id: 'freeze', dur: 2, chance: 0.58 } }, { name: 'Морозный Оплот', shieldPct: 0.26, selfBuff: 'taunt', cd: 3 }] },
    ash_bomber:     { id: 'ash_bomber',     name: 'Подрывник Пепла',  asset: 'enemy_ash_bomber',     cls: 'agility', hp: 1360, atk: 276, def: 70,  spd: 129, skills: [{ name: 'Бочка Магмы', mult: 1.06, apply: { id: 'burn', dur: 2, chance: 0.72 } }, { name: 'Подрыв Пороха', mult: 0.90, aoe: true, apply: { id: 'break', dur: 2, chance: 0.55 }, cd: 3 }] },
    ash_drake:      { id: 'ash_drake',      name: 'Пепельный Дрейк',  asset: 'enemy_ash_drake',      cls: 'might',   hp: 1960, atk: 294, def: 96,  spd: 128, skills: [{ name: 'Укус Пламени', mult: 1.12, apply: { id: 'burn', dur: 2, chance: 0.70 } }, { name: 'Шквал Крыльев', mult: 0.92, aoe: true, apply: { id: 'burn', dur: 2, chance: 0.65 }, cd: 3 }] },
    void_acolyte:   { id: 'void_acolyte',   name: 'Жрец Бездны',      asset: 'enemy_void_acolyte',   cls: 'spirit',  hp: 1920, atk: 326, def: 94,  spd: 126, skills: [{ name: 'Разлом Души', mult: 1.12, apply: { id: 'mark', dur: 2, chance: 0.78 } }, { name: 'Аметистовая Волна', mult: 0.94, aoe: true, apply: { id: 'poison', dur: 2, chance: 0.65 }, cd: 3 }] },
    rift_imp:       { id: 'rift_imp',       name: 'Бес Разлома',      asset: 'minion_rift_imp',      cls: 'agility', hp: 1320, atk: 274, def: 72,  spd: 134, skills: [{ name: 'Коготь Пустоты', mult: 1.06, apply: { id: 'break', dur: 2, chance: 0.58 } }] },
    storm_herald:   { id: 'storm_herald',   name: 'Вестник Шторма',   asset: 'enemy_storm_herald',   cls: 'steel',   hp: 2380, atk: 318, def: 122, spd: 118, skills: [{ name: 'Секира Грома', mult: 1.14, apply: { id: 'stun', dur: 1, chance: 0.42 } }, { name: 'Дуговой Разряд', mult: 0.95, aoe: true, apply: { id: 'mark', dur: 2, chance: 0.68 }, cd: 3 }] },
    storm_imp:      { id: 'storm_imp',      name: 'Искробес',         asset: 'minion_storm_imp',     cls: 'agility', hp: 1390, atk: 286, def: 70,  spd: 136, skills: [{ name: 'Шоковый Коготь', mult: 1.08, apply: { id: 'weak', dur: 2, chance: 0.62 } }] },
    dragonkin:      { id: 'dragonkin',      name: 'Драконорождённый', asset: 'enemy_dragonkin',      cls: 'might',   hp: 2260, atk: 312, def: 118, spd: 120, skills: [{ name: 'Клинок Пепла', mult: 1.16, apply: { id: 'burn', dur: 2, chance: 0.72 } }, { name: 'Жаровня Чешуи', mult: 0.94, aoe: true, apply: { id: 'break', dur: 2, chance: 0.64 }, cd: 3 }] },
    cinder_wyrm:    { id: 'cinder_wyrm',    name: 'Пепельный Змей',   asset: 'minion_cinder_wyrm',   cls: 'agility', hp: 1420, atk: 288, def: 74,  spd: 135, skills: [{ name: 'Искровое Дыхание', mult: 1.09, apply: { id: 'burn', dur: 2, chance: 0.68 } }] },
    void_cultist:   { id: 'void_cultist',   name: 'Культист Разлома', asset: 'enemy_void_cultist',   cls: 'tech',    hp: 1760, atk: 312, def: 88,  spd: 124, skills: [{ name: 'Сглаз Пустоты', mult: 1.08, apply: { id: 'poison', dur: 2, chance: 0.75 } }, { name: 'Разрыв Печати', mult: 0.94, aoe: true, apply: { id: 'break', dur: 2, chance: 0.65 }, cd: 3 }] },
    prime_sentinel: { id: 'prime_sentinel', name: 'Страж Печати',     asset: 'enemy_prime_sentinel', cls: 'steel',   hp: 2440, atk: 278, def: 132, spd: 112, skills: [{ name: 'Удар Бастиона', mult: 1.14, apply: { id: 'break', dur: 2, chance: 0.65 } }, { name: 'Золотой Оплот', shieldPct: 0.28, selfBuff: 'taunt', cd: 3 }] },
    astral_golem:   { id: 'astral_golem',   name: 'Астральный Голем', asset: 'enemy_astral_golem',   cls: 'steel',   hp: 2680, atk: 305, def: 142, spd: 116, skills: [{ name: 'Звёздный Кулак', mult: 1.18, apply: { id: 'break', dur: 2, chance: 0.72 } }, { name: 'Грави-Щит', shieldPct: 0.26, selfBuff: 'taunt', cd: 3 }] },
    astral_weaver:  { id: 'astral_weaver',  name: 'Ткач Разлома',     asset: 'enemy_astral_weaver',  cls: 'spirit',  hp: 2040, atk: 342, def: 98,  spd: 132, skills: [{ name: 'Луч Пустоты', mult: 1.12, apply: { id: 'mark', dur: 2, chance: 0.80 } }, { name: 'Сдвиг Орбит', mult: 0.96, aoe: true, apply: { id: 'weak', dur: 2, chance: 0.70 }, cd: 3 }] },
    boss_lava:   { id: 'boss_lava',   name: 'ЛОРД ЛАВЫ',       asset: 'boss_lava',   cls: 'might', isBoss: true, hp: 4600, atk: 345, def: 102, spd: 114,  skills: [{ name: 'Кулак Магмы', mult: 1.15, apply: { id: 'burn', dur: 2, chance: 0.75 } }, { name: 'Волна Лавы', mult: 1.05, aoe: true, shieldPierce: 0.65, apply: { id: 'burn', dur: 2, chance: 0.75 }, cd: 3 }, { name: 'Разлом Магмы', vfx: 'chain_pull', phase2Only: true, mult: 1.18, aoe: true, shieldPierce: 0.65, spawnOrb: true, apply: { id: 'burn', dur: 3, chance: 0.90 }, p2Fx: 'lava_eruption', cd: 4 }] },
    boss_cryo:   { id: 'boss_cryo',   name: 'КРИО-КОЛОСС',     asset: 'boss_cryo',   cls: 'steel', isBoss: true, hp: 6800, atk: 505, def: 138, spd: 126,  skills: [{ name: 'Молот Льда', mult: 1.15, apply: { id: 'freeze', dur: 2, chance: 0.75 } }, { name: 'Ледяной Буран', mult: 1.04, aoe: true, shieldPierce: 0.60, apply: { id: 'freeze', dur: 2, chance: 0.75 }, cd: 3 }, { name: 'Абсолютный Ноль', vfx: 'ice_pillars', phase2Only: true, mult: 1.14, aoe: true, shieldPct: 0.14, shieldPierce: 0.60, tmDrain: 0.20, apply: { id: 'freeze', dur: 2, chance: 0.85 }, p2Fx: 'cryo_shatter', cd: 4 }] },
    boss_dragon: { id: 'boss_dragon', name: 'ПЕПЕЛЬНЫЙ ДРАКОН',asset: 'boss_dragon', cls: 'agility',isBoss: true, hp: 7900, atk: 520, def: 132, spd: 134, skills: [{ name: 'Коготь Неба', mult: 1.20, apply: { id: 'break', dur: 2, chance: 0.70 } }, { name: 'Дыхание Пепла', mult: 1.00, aoe: true, apply: { id: 'burn', dur: 2, chance: 0.80 }, cd: 3 }, { name: 'Метеоритный Смерч', vfx: 'meteor', phase2Only: true, mult: 1.16, aoe: true, apply: { id: 'burn', dur: 2, chance: 0.90 }, apply2: { id: 'break', dur: 2, chance: 0.70 }, p2Fx: 'dragon_dive', cd: 4 }] },
    boss_void:   { id: 'boss_void',   name: 'ЛОРД БЕЗДНЫ',     asset: 'boss_void',   cls: 'tech',  isBoss: true, hp: 8600, atk: 530, def: 144, spd: 136, skills: [{ name: 'Копьё Тьмы', mult: 1.22, apply: { id: 'poison', dur: 2, chance: 0.80 } }, { name: 'Разлом Хаоса', mult: 1.05, aoe: true, apply: { id: 'break', dur: 2, chance: 0.75 }, cd: 3 }, { name: 'Поглощение Пустоты', vfx: 'orbital_rift', phase2Only: true, mult: 1.18, aoe: true, stripHeroShield: 0.50, selfHealPct: 0.05, apply: { id: 'weak', dur: 2, chance: 0.85 }, p2Fx: 'void_siphon', cd: 4 }] },
    boss_storm:  { id: 'boss_storm',  name: 'КОЛОСС ШТОРМА',   asset: 'boss_storm',  cls: 'steel', isBoss: true, maxBreak: 6, hp: 9100, atk: 548, def: 148, spd: 132, skills: [{ name: 'Молот Бури', mult: 1.24, apply: { id: 'stun', dur: 1, chance: 0.48 } }, { name: 'Цепная Молния', mult: 1.06, aoe: true, apply: { id: 'mark', dur: 2, chance: 0.78 }, cd: 3 }, { name: 'Гнев Грозового Ядра', vfx: 'chain_lightning', phase2Only: true, mult: 1.20, aoe: true, tmDrain: 0.18, apply: { id: 'weak', dur: 2, chance: 0.85 }, apply2: { id: 'break', dur: 2, chance: 0.70 }, p2Fx: 'storm_overcharge', cd: 4 }] },
    boss_prime:  { id: 'boss_prime',  name: 'ПЕРВОКОЛОСС',     asset: 'boss_prime',  cls: 'steel', isBoss: true, maxBreak: 7, hp: 10200, atk: 580, def: 150, spd: 136, skills: [{ name: 'Удар Первого Молота', mult: 1.24, shieldPct: 0.14, apply: { id: 'break', dur: 2, chance: 0.75 } }, { name: 'Расплав Эпох', mult: 1.06, aoe: true, spawnOrb: true, apply: { id: 'burn', dur: 2, chance: 0.85 }, cd: 3 }, { name: 'Суд Первой Наковальни', vfx: 'elemental_vortex', phase2Only: true, mult: 1.22, aoe: true, shieldPct: 0.16, spawnOrb: true, apply: { id: 'break', dur: 2, chance: 0.85 }, p2Fx: 'prime_edict', cd: 4 }] },
    boss_astral: { id: 'boss_astral', name: 'АРХИТЕКТОР РАЗЛОМА', asset: 'boss_astral', cls: 'tech',  isBoss: true, maxBreak: 8, hp: 12400, atk: 645, def: 164, spd: 142, skills: [{ name: 'Алебарда Сингулярности', mult: 1.28, shieldPct: 0.16, apply: { id: 'mark', dur: 2, chance: 0.85 } }, { name: 'Сдвиг Реальности', mult: 1.12, aoe: true, spawnOrb: true, apply: { id: 'break', dur: 2, chance: 0.85 }, cd: 3 }, { name: 'Коллапс Астролябии', vfx: 'blade_rain', phase2Only: true, mult: 1.24, aoe: true, spawnOrb: true, tmDrain: 0.22, selfTmBoost: 0.20, apply: { id: 'mark', dur: 2, chance: 0.90 }, p2Fx: 'astral_collapse', cd: 4 }] },
    dummy:       { id: 'dummy',       name: 'МАНЕКЕН ГОРНА',   asset: 'training_dummy_art', cls: 'steel', isBoss: true, isDummy: true, maxBreak: 6, hp: 250000, atk: 65, def: 70, spd: 92, skills: [{ name: 'Учебный Толчок', mult: 0.75 }, { name: 'Удар Проверка', mult: 0.65, aoe: true, spawnOrb: true, cd: 3 }] },
    // v18.3.4 Real Hero Rival Templates for Tournament Arena (automatically flipped left in renderer.js!)
    arena_bastion:   { id: 'arena_bastion',   isArenaHero: true, name: 'БАСТИОН',         asset: 'tank',         cls: 'steel',   hp: 2150, atk: 245, def: 122, spd: 108, skills: [{ name: 'Удар Щитом', mult: 1.05, apply: { id: 'break', dur: 2, chance: 0.60 } }, { name: 'Стена Горна', shieldPct: 0.26, selfBuff: 'taunt', cd: 3 }] },
    arena_ragnar:    { id: 'arena_ragnar',    isArenaHero: true, name: 'РАГНАР',          asset: 'berserk',      cls: 'might',   hp: 1780, atk: 315, def: 82,  spd: 124, skills: [{ name: 'Рассечение', mult: 1.12, apply: { id: 'burn', dur: 2, chance: 0.65 } }, { name: 'Вихрь Топоров', mult: 0.96, aoe: true, apply: { id: 'burn', dur: 2, chance: 0.60 }, cd: 3 }] },
    arena_iskra:     { id: 'arena_iskra',     isArenaHero: true, name: 'ИСКРА',           asset: 'mage',         cls: 'spirit',  hp: 1580, atk: 310, def: 76,  spd: 128, skills: [{ name: 'Ледяной Осколок', mult: 1.06, apply: { id: 'freeze', dur: 1, chance: 0.55 } }, { name: 'Цепная Молния', mult: 0.92, aoe: true, apply: { id: 'freeze', dur: 1, chance: 0.50 }, cd: 3 }] },
    arena_seraphima: { id: 'arena_seraphima', isArenaHero: true, name: 'СЕРАФИМА',        asset: 'priestess',    cls: 'spirit',  hp: 1860, atk: 255, def: 96,  spd: 118, skills: [{ name: 'Луч Рассвета', mult: 1.02, apply: { id: 'mark', dur: 2, chance: 0.55 } }, { name: 'Благодать Горна', shieldPct: 0.24, selfBuff: 'defUp', cd: 3 }] },
    arena_valkyrie:  { id: 'arena_valkyrie',  isArenaHero: true, name: 'ВАЛЬКИРИЯ',       asset: 'valkyrie',     cls: 'agility', hp: 1720, atk: 332, def: 84,  spd: 134, skills: [{ name: 'Небесное Копьё', mult: 1.15, apply: { id: 'mark', dur: 2, chance: 0.65 } }, { name: 'Шторм Рассвета', mult: 0.98, aoe: true, apply: { id: 'break', dur: 2, chance: 0.55 }, cd: 3 }] },
    arena_alchemist: { id: 'arena_alchemist', isArenaHero: true, name: 'АЛХИМИК',         asset: 'alchemist',    cls: 'tech',    hp: 1640, atk: 295, def: 82,  spd: 122, skills: [{ name: 'Кислотная Колба', mult: 1.05, apply: { id: 'poison', dur: 2, chance: 0.72 } }, { name: 'Буря Реактивов', mult: 0.92, aoe: true, apply: { id: 'poison', dur: 2, chance: 0.70 }, cd: 3 }] },
    arena_vulcan:    { id: 'arena_vulcan',    isArenaHero: true, name: 'ВУЛКАН',          asset: 'hero_vulcan',  cls: 'might',   hp: 2040, atk: 328, def: 96,  spd: 118, skills: [{ name: 'Цепной Разрез', mult: 1.12, apply: { id: 'burn', dur: 2, chance: 0.68 } }, { name: 'Лавовый Вихрь', mult: 0.98, aoe: true, apply: { id: 'break', dur: 2, chance: 0.60 }, cd: 3 }] },
    arena_vector:    { id: 'arena_vector',    isArenaHero: true, name: 'ВЕКТОР',          asset: 'hero_vector',  cls: 'tech',    hp: 1740, atk: 318, def: 88,  spd: 132, skills: [{ name: 'Эфирный Выстрел', mult: 1.10, apply: { id: 'mark', dur: 2, chance: 0.70 } }, { name: 'Залп Дрона', mult: 1.24, apply: { id: 'break', dur: 2, chance: 0.60 }, cd: 3 }] },
    arena_selena:    { id: 'arena_selena',    isArenaHero: true, name: 'СЕЛЕНА',          asset: 'hero_selena',  cls: 'spirit',  hp: 1880, atk: 298, def: 94,  spd: 128, skills: [{ name: 'Лунный Удар', mult: 1.08, apply: { id: 'weak', dur: 2, chance: 0.65 } }, { name: 'Покров Затмения', shieldPct: 0.25, selfBuff: 'atkUp', cd: 3 }] },
    arena_freya:     { id: 'arena_freya',     isArenaHero: true, name: 'ФРЕЙЯ',           asset: 'hero_freya',   cls: 'agility', hp: 1680, atk: 344, def: 82,  spd: 136, skills: [{ name: 'Ледяная Стрела', mult: 1.16, apply: { id: 'freeze', dur: 1, chance: 0.60 } }, { name: 'Град Инея', mult: 0.96, aoe: true, apply: { id: 'freeze', dur: 1, chance: 0.58 }, cd: 3 }] },
    arena_lava:      { id: 'arena_lava',      isArenaHero: true, name: 'ЛОРД ЛАВЫ',       asset: 'hero_lava',    cls: 'might',   hp: 2560, atk: 365, def: 112, spd: 120, skills: [{ name: 'Кулак Магмы', mult: 1.18, apply: { id: 'burn', dur: 2, chance: 0.72 } }, { name: 'Извержение', mult: 1.02, aoe: true, apply: { id: 'burn', dur: 2, chance: 0.70 }, cd: 3 }] },
    arena_cryo:      { id: 'arena_cryo',      isArenaHero: true, name: 'КРИО-КОЛОСС',     asset: 'hero_cryo',    cls: 'steel',   hp: 2680, atk: 345, def: 128, spd: 114, skills: [{ name: 'Молот Льда', mult: 1.15, apply: { id: 'freeze', dur: 1, chance: 0.65 } }, { name: 'Барьер Ледника', shieldPct: 0.28, selfBuff: 'defUp', cd: 3 }] },
    arena_dragon:    { id: 'arena_dragon',    isArenaHero: true, name: 'ПЕПЕЛЬНЫЙ ДРАКОН',asset: 'hero_dragon',  cls: 'agility', hp: 2480, atk: 378, def: 108, spd: 134, skills: [{ name: 'Коготь Неба', mult: 1.20, apply: { id: 'break', dur: 2, chance: 0.68 } }, { name: 'Огненный Шквал', mult: 1.04, aoe: true, apply: { id: 'burn', dur: 2, chance: 0.72 }, cd: 3 }] },
    arena_void:      { id: 'arena_void',      isArenaHero: true, name: 'ЛОРД БЕЗДНЫ',     asset: 'hero_void',    cls: 'tech',    hp: 2640, atk: 382, def: 118, spd: 130, skills: [{ name: 'Копьё Тьмы', mult: 1.22, apply: { id: 'poison', dur: 2, chance: 0.72 } }, { name: 'Разлом Хаоса', mult: 1.05, aoe: true, apply: { id: 'break', dur: 2, chance: 0.68 }, cd: 3 }] },
    arena_prime:     { id: 'arena_prime',     isArenaHero: true, name: 'ПЕРВОКОЛОСС',     asset: 'hero_prime',   cls: 'steel',   hp: 2920, atk: 396, def: 134, spd: 128, skills: [{ name: 'Молот Первого Горна', mult: 1.24, apply: { id: 'break', dur: 2, chance: 0.72 } }, { name: 'Бастион Эпох', shieldPct: 0.26, selfBuff: 'atkUp', cd: 3 }] }
  },

  STAR_EVOLUTIONS: {
    bastion:       { s4Name: 'Раскол Щитом',    s4Desc: 'Базовая атака бьёт 2-го врага (55% АТК) и вешает Пролом.',        s5Name: 'Несокрушимый Бастион', s5Desc: 'Ульта даёт всему отряду Щит +12% HP и +15 Ярости.' },
    ragnar:        { s4Name: 'Вихрь Крови',     s4Desc: 'Базовая атака при HP<75% бьёт 2-й раз (65%) и лечит 10% урона.', s5Name: 'Ярость Колосса',       s5Desc: 'Ульта добивает врагов <22% HP и даёт +40% шкалы хода.' },
    iskra:         { s4Name: 'Цепь Молний',     s4Desc: 'Базовая атака перескакивает на 2-го врага за 65% АТК.',          s5Name: 'Сверхновая Буря',      s5Desc: 'Ульта снижает КД навыков Искры на -1 и бьёт +1 Стойкость.' },
    valkyrie:      { s4Name: 'Пронзающее Копьё',s4Desc: 'Базовая атака сжигает вражеский щит и бьёт +25% по боссам.',     s5Name: 'Крылья Рассвета',      s5Desc: 'Ульта ускоряет весь отряд на +22% хода и даёт АТК+.' },
    seraphima:     { s4Name: 'Солнечный Луч',   s4Desc: 'Базовая атака лечит самого раненого союзника на 8% HP.',         s5Name: 'Обет Феникса',         s5Desc: 'Ульта даёт отряду Щит 14% HP и +18 Ярости.' },
    alchemist:     { s4Name: 'Кислотный Всплеск',s4Desc: 'Базовая атака вешает Яд (2 х.) на 2-го случайного врага.',      s5Name: 'Детонация',            s5Desc: 'Ульта наносит +14% доп. урона за каждое ослабление на цели.' },
    goblin_pyro:   { s4Name: 'Залп Искр',       s4Desc: 'Базовая атака поджигает соседа (Ожог 2 х.) и даёт +10 Накала.',  s5Name: 'Пиро-Шквал',           s5Desc: 'Ульта бьёт доп. волной (70% АТК) по всем горящим врагам.' },
    lord_lava:     { s4Name: 'Магмовый Разлом', s4Desc: 'Базовая атака сжигает щит цели и вешает Ожог (2 х.).',           s5Name: 'Извержение',           s5Desc: 'Ульта наносит доп. +1 Стойкости и даёт +25 Накала.' },
    cryo_colossus: { s4Name: 'Осколок Стужи',   s4Desc: 'Базовая атака откатывает шкалу хода цели на -15%.',              s5Name: 'Вечная Зима',          s5Desc: 'Ульта даёт Крио-Колоссу Щит 18% HP и морозит случайного врага.' },
    void_lord:     { s4Name: 'Разрыв Пустоты',  s4Desc: 'Базовая атака вешает Метку и крадёт +12% шкалы хода.',           s5Name: 'Сингулярность',        s5Desc: 'Ульта наносит 2-й удар Бездны (60% АТК) и -1 Стойкость.' },
    ash_dragon:    { s4Name: 'Опаляющее Пламя', s4Desc: 'Базовая атака накрывает 2-го врага (60% АТК) и +8 Ярости.',      s5Name: 'Небесный Катаклизм',   s5Desc: 'Ульта поджигает всех врагов на 2 х. и даёт гарантированный КРИТ.' },
    prime_colossus:{ s4Name: 'Удар Первокузни', s4Desc: 'Базовая атака наносит чистый урон +6% от макс. HP цели.',        s5Name: 'Суд Титанов',          s5Desc: 'Ульта снимает доп. -1 Стойкость и даёт отряду Щит 15% + АТК+.' },
    vulcan:        { s4Name: 'Цепь Магмы',      s4Desc: 'Базовая атака бьёт 2-го врага (60% АТК) и вешает Ожог (2 х.).',   s5Name: 'Клеймо Вулкана',       s5Desc: 'Ульта бьёт 2-й волной (65% АТК) по горящим врагам и оглушает цель.' },
    vector:        { s4Name: 'Добивание Дрона', s4Desc: 'Дрон делает 2-й выстрел (60% АТК) по самому раненому врагу.',     s5Name: 'Реактор Хроно',        s5Desc: 'Ульта даёт -1 КД навыкам Вектора и +20% шкалы хода всему отряду.' },
    selena:        { s4Name: 'Тёмный Отлив',    s4Desc: 'Базовая атака крадёт -15% хода врага и даёт +15% союзнику.',      s5Name: 'Звёздный Зенит',       s5Desc: 'Ульта даёт отряду гарантированный КРИТ на след. удар и +18 Ярости.' },
    freya:         { s4Name: 'Двойная Стрела',  s4Desc: 'Выпускает 2-ю ледяную стрелу (65% АТК) с шансом Льда 50%.',       s5Name: 'Ледяной Шквал',        s5Desc: 'Ульта бьёт всех замороженных (60% АТК) и даёт Фрейе +50% хода.' },
    astral_architect:{ s4Name: 'Орбитальный Срез', s4Desc: 'Базовая атака наносит чистый урон +7% HP цели и даёт +10 Ярости.', s5Name: 'Перековка Эпох',       s5Desc: 'Ульта снимает -1 Стойкость, ускоряет отряд +20% хода и даёт АТК+.' },
    chronos_zero:    { s4Name: 'Сдвиг Секунд',     s4Desc: 'Базовая атака крадёт -25% хода цели и снижает КД Хроноса-0 на -1.', s5Name: 'Владыка Нулевого Часа', s5Desc: 'Ульта полностью обнуляет шкалу хода врагов, даёт отряду +25% хода и +20 Ярости.' },
    morra:           { s4Name: 'Тень Косы',        s4Desc: 'Базовая атака всегда вызывает призрачный удар (75–85% АТК × Кровь) в обход брони.', s5Name: 'Бессмертный Жнец',      s5Desc: 'Ульта гарантированно критует, казнит врагов <28% HP (боссов +10% HP) и лечит Морру на 20%.' },
    hephaestion:     { s4Name: 'Молот Сплава',     s4Desc: 'Базовая атака даёт +2 заряда «Живого Сплава» и наносит +8% чистого урона HP цели.', s5Name: 'Титан Первогорна',     s5Desc: 'Ульта сносит -2 Стойкости босса, заливает арену магмой и удваивает выплавку золота.' }
  }
});
