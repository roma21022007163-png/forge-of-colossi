// === js/data/combat-data.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.CONFIG = FCL.CONFIG || {};
Object.assign(FCL.CONFIG, {
  FORGE_BLESSINGS: [
    {
      id: 'flame',
      ico: '',
      name: 'ЗАКАЛКА ПЛАМЕНИ',
      col: '#ff7b1c',
      desc: 'Активный боец получает +40% урона на этот ход и поджигает цель (Горение 2 хода).'
    },
    {
      id: 'aegis',
      ico: '',
      name: 'ЭГИДА ГОРНА',
      col: '#5ceeff',
      desc: 'Весь отряд получает щит 24% HP и снимает по 1 случайному ослаблению.'
    },
    {
      id: 'anvil',
      ico: '',
      name: 'УДАР НАКОВАЛЬНИ',
      col: '#ffe066',
      desc: 'Весь отряд получает +40% Шкалы Хода и Ярость (+30% урона) на 2 хода.'
    },
    {
      id: 'rift',
      ico: '',
      name: 'ВИХРЬ РАЗЛОМА',
      col: '#d63bff',
      desc: 'Снимает усиления и щиты с врагов, откатывает КД навыков отряда на 1 ход и бьёт всех врагов!'
    }
  ],

  DUO_ULTIMATES: [
    { any: 'aurelion_apex', flipbook: 'ult_duo_apex', name: 'ЗОВ ЗОЛОТОГО ДРАКОНА', colA: '#ffd84a', colB: '#46ffbe', mult: 3.30, breakPts: 4, apply: 'break', ignoreDef: true, shieldPct: 0.28, tmBoost: 0.25, word: 'ЧЕТЫРЕ СТИХИИ!' },
    { pair: ['chronos_zero','morra'], flipbook: 'ult_duo_time_eclipse', name: 'ЗАТМЕНИЕ ВРЕМЕНИ', colA: '#4cf4ff', colB: '#ff385c', mult: 3.05, breakPts: 3, apply: 'mark', ignoreDef: true, tmDrain: 0.45, mythicDuo: 'time_eclipse', word: 'ЗАТМЕНИЕ ВРЕМЕНИ!' },
    { pair: ['chronos_zero','hephaestion'], flipbook: 'ult_duo_eternal_forge', name: 'КУЗНИЦА ВЕЧНОСТИ', colA: '#4cf4ff', colB: '#ff962e', mult: 2.95, breakPts: 3, apply: 'break', shieldPct: 0.28, tmDrain: 0.50, mythicDuo: 'eternal_forge', word: 'КУЗНИЦА ВЕЧНОСТИ!' },
    { pair: ['morra','hephaestion'], flipbook: 'ult_duo_ash_crucible', name: 'ПЕПЕЛЬНЫЙ ТИГЕЛЬ', colA: '#ff385c', colB: '#ff962e', mult: 3.00, breakPts: 3, apply: 'burn', healPct: 0.22, stripShield: true, mythicDuo: 'ash_crucible', word: 'ПЕПЕЛЬНЫЙ ТИГЕЛЬ!' },
    { pair: ['bastion','ragnar'], name: 'МОЛОТ И ПЛАМЯ', flipbook: 'ult_duo_hammer', colA: '#ffd826', colB: '#ff521c', mult: 2.55, breakPts: 3, apply: 'burn', shieldPct: 0.24, word: 'СОКРУШЕНИЕ!' },
    { pair: ['ragnar','iskra'], flipbook: 'ult_duo_storm',   name: 'ОГНЕННЫЙ ШТОРМ',     colA: '#ff521c', colB: '#24d8ff', mult: 2.45, breakPts: 2, apply: 'freeze', tmDrain: 0.35, word: 'ТЕРМОШОК!' },
    { pair: ['bastion','iskra'], flipbook: 'ult_duo_bastion_storm', name: 'ГРОЗОВОЙ БАСТИОН',   colA: '#24d8ff', colB: '#8e3bff', mult: 2.25, breakPts: 2, apply: 'freeze', shieldPct: 0.28, cleanse: 1, word: 'ГРОМОБОЙ!' },
    { any: 'valkyrie', flipbook: 'ult_duo_valkyrie',          name: 'КРЫЛЬЯ ВОЗМЕЗДИЯ',   colA: '#ffd826', colB: '#ff8826', mult: 2.55, breakPts: 2, apply: 'mark', tmBoost: 0.35, ignoreDef: true, word: 'ВОЗМЕЗДИЕ!' },
    { any: 'seraphima', flipbook: 'ult_duo_phoenix',           name: 'РАССВЕТ ФЕНИКСА',    colA: '#ffd826', colB: '#52e86b', mult: 2.15, breakPts: 2, apply: 'burn', healPct: 0.32, revive: true, word: 'ВОЗРОЖДЕНИЕ!' },
    { any: 'ash_dragon', flipbook: 'ult_duo_dragon',          name: 'ПЛАМЯ ДРАКОНА',      colA: '#ffae24', colB: '#ff361c', mult: 2.65, breakPts: 3, apply: 'burn', ignoreDef: true, word: 'ИНФЕРНО!' },
    { pair: ['bastion','prime_colossus'], flipbook: 'ult_duo_anvil', name: 'ВЕЧНАЯ НАКОВАЛЬНЯ', colA: '#ffd84a', colB: '#38e8ff', mult: 2.80, breakPts: 3, apply: 'break', shieldPct: 0.22, word: 'ПЕРВОУДАР!' },
    { pair: ['vulcan','vector'], flipbook: 'ult_duo_gears', name: 'ШТОРМ ШЕСТЕРЁН', colA: '#ff7b1c', colB: '#38e8ff', mult: 2.60, breakPts: 3, apply: 'break', tmBoost: 0.30, word: 'ПЕРЕГРУЗ!' },
    { pair: ['selena','freya'], flipbook: 'ult_duo_eclipse', name: 'СЕВЕРНОЕ ЗАТМЕНИЕ', colA: '#c45cff', colB: '#46ffbe', mult: 2.55, breakPts: 2, apply: 'freeze', tmDrain: 0.40, shieldPct: 0.24, word: 'ЗАТМЕНИЕ!' },
    { pair: ['astral_architect','prime_colossus'], flipbook: 'ult_duo_eternity', name: 'СПЛАВ ВЕЧНОСТИ', colA: '#c45cff', colB: '#ffd84a', mult: 2.95, breakPts: 3, apply: 'mark', ignoreDef: true, shieldPct: 0.26, tmBoost: 0.25, word: 'ВЕЧНЫЙ СПЛАВ!' },
    { any: 'astral_architect', flipbook: 'ult_duo_astral', name: 'АСТРАЛЬНЫЙ ПРЕДЕЛ', colA: '#c45cff', colB: '#38e8ff', mult: 2.75, breakPts: 3, apply: 'break', ignoreDef: true, tmBoost: 0.20, word: 'ПЕРЕКОВКА!' },
    { anyBoss: true, flipbook: 'ult_duo_colossus',             name: 'КАТАКЛИЗМ КОЛОССОВ', colA: '#ff6e1c', colB: '#ffd826', mult: 2.65, breakPts: 3, apply: 'break', word: 'КАТАКЛИЗМ!' },
    { fallback: true, flipbook: 'ult_duo_legend',              name: 'ЛЕГЕНДАРНЫЙ ДУЭТ',   colA: '#ffd826', colB: '#ff521c', mult: 2.35, breakPts: 2, apply: 'break', tmBoost: 0.25, word: 'ДУЭТ-УЛЬТА!' }
  ],

  // v2.1.0 Stage 3.1: All 10 HD 21:9 Duo Ultimates — Full 2.85s (Apex 3.05s) cinema pacing + Fast 1.55s mode
  DUO_FLIPBOOKS: {
    ult_duo_hammer: {
      asset: 'ult_duo_hammer', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_hit_slash', vfxB: 'anim_shockwave_ring', tiltDir: -1,
      title: 'МОЛОТ И ПЛАМЯ'
    },
    ult_duo_anvil: {
      asset: 'ult_duo_anvil', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_anvil_upgrade', vfxB: 'anim_lightning_beam', tiltDir: 1,
      title: 'ВЕЧНАЯ НАКОВАЛЬНЯ'
    },
    ult_duo_storm: {
      asset: 'ult_duo_storm', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_rx_thermal_shock', vfxB: 'anim_sky_thunder', tiltDir: -1,
      title: 'ОГНЕННЫЙ ШТОРМ'
    },
    ult_duo_bastion_storm: {
      asset: 'ult_duo_bastion_storm', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_shield_dome', vfxB: 'anim_lightning_beam', tiltDir: 1,
      title: 'ГРОЗОВОЙ БАСТИОН'
    },
    ult_duo_valkyrie: {
      asset: 'ult_duo_valkyrie', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_ult_aura', vfxB: 'anim_hit_slash', tiltDir: -1,
      title: 'КРЫЛЬЯ ВОЗМЕЗДИЯ'
    },
    ult_duo_phoenix: {
      asset: 'ult_duo_phoenix', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_resurrect_wings', vfxB: 'anim_heal_pillar', tiltDir: 1,
      title: 'РАССВЕТ ФЕНИКСА'
    },
    ult_duo_dragon: {
      asset: 'ult_duo_dragon', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_forge_fire', vfxB: 'anim_boss_rage_burst', tiltDir: -1,
      title: 'ПЛАМЯ ДРАКОНА'
    },
    ult_duo_colossus: {
      asset: 'ult_duo_colossus', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_shockwave_ring', vfxB: 'anim_armor_shatter', tiltDir: 1,
      title: 'КАТАКЛИЗМ КОЛОССОВ'
    },
    ult_duo_legend: {
      asset: 'ult_duo_legend', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_hit_slash', vfxB: 'anim_ult_aura', tiltDir: -1,
      title: 'ЛЕГЕНДАРНЫЙ ДУЭТ'
    },
    ult_duo_apex: {
      asset: 'ult_duo_apex', mode: 'hd_cinema', dur: 3.05, impactAt: 1.32, fastDur: 1.68, fastImpactAt: 0.78,
      vfxA: 'anim_rx_thermal_shock', vfxB: 'anim_sky_thunder', tiltDir: -1,
      title: 'ЗОВ ЗОЛОТОГО ДРАКОНА'
    },
    ult_duo_time_eclipse: {
      asset: 'ult_duo_time_eclipse', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_rx_void_eclipse', vfxB: 'anim_hit_slash', tiltDir: -1,
      title: 'ЗАТМЕНИЕ ВРЕМЕНИ'
    },
    ult_duo_eternal_forge: {
      asset: 'ult_duo_eternal_forge', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_anvil_upgrade', vfxB: 'anim_shockwave_ring', tiltDir: 1,
      title: 'КУЗНИЦА ВЕЧНОСТИ'
    },
    ult_duo_ash_crucible: {
      asset: 'ult_duo_ash_crucible', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_forge_fire', vfxB: 'anim_boss_rage_burst', tiltDir: -1,
      title: 'ПЕПЕЛЬНЫЙ ТИГЕЛЬ'
    },
    ult_duo_gears: {
      asset: 'ult_duo_gears', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_rx_overload', vfxB: 'anim_lightning_beam', tiltDir: -1,
      title: 'ШТОРМ ШЕСТЕРЁН'
    },
    ult_duo_eclipse: {
      asset: 'ult_duo_eclipse', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_rx_void_eclipse', vfxB: 'anim_aura_freeze', tiltDir: 1,
      title: 'СЕВЕРНОЕ ЗАТМЕНИЕ'
    },
    ult_duo_eternity: {
      asset: 'ult_duo_eternity', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_anvil_upgrade', vfxB: 'anim_shockwave_ring', tiltDir: -1,
      title: 'СПЛАВ ВЕЧНОСТИ'
    },
    ult_duo_astral: {
      asset: 'ult_duo_astral', mode: 'hd_cinema', dur: 2.85, impactAt: 1.24, fastDur: 1.55, fastImpactAt: 0.72,
      vfxA: 'anim_sky_thunder', vfxB: 'anim_void_portal', tiltDir: 1,
      title: 'АСТРАЛЬНЫЙ ПРЕДЕЛ'
    }
  },

  FORGE_ORBS: {
    flame: { id: 'flame', name: 'Сфера Пламени', ico: '', col: '#ff7a1c', col2: '#ffd826', word: 'ЯРОСТЬ +35%!' },
    cryo:  { id: 'cryo',  name: 'Сфера Крио',    ico: '', col: '#24e2ff', col2: '#ffffff', word: 'ЩИТ И КД -1!' },
    storm: { id: 'storm', name: 'Сфера Бури',    ico: '', col: '#d64cff', col2: '#ffe066', word: 'РАЗРЯД БУРИ!' },
    void:  { id: 'void',  name: 'Сфера Бездны',  ico: '', col: '#b83cff', col2: '#ff4ce0', word: 'СРЫВ ЩИТОВ!' },
    solar: { id: 'solar', name: 'Сфера Солнца',  ico: '', col: '#ffd84a', col2: '#fff6b8', word: 'СВЕТ ГОРНА!' }
  },

  RELICS: [
    {
      id: 'phoenix_ember', art: 'ui_rel_phoenix_ember', set: 'set_flame', name: 'Уголь Феникса', ico: '', col: '#ff6e26',
      gold: 320, mats: { ember: 3, core: 1 },
      short: 'Крит → Горение +15% крит.урон',
      desc: 'Критические атаки накладывают Горение (2 х.) и наносят +15% крит-урона.'
    },
    {
      id: 'titan_shield', art: 'ui_rel_titan_shield', set: 'set_aegis', name: 'Щит Титана', ico: '', col: '#5ceeff',
      gold: 300, mats: { ingot: 3, rune: 1 },
      short: 'Старт: 20% Щит • -12% урон',
      desc: 'В начале каждого этапа герой получает Щит 20% HP и снижает входящий урон на 12%.'
    },
    {
      id: 'spark_pendulum', art: 'ui_rel_spark_pendulum', set: 'set_chrono', name: 'Маятник Искр', ico: '', col: '#ffd826',
      gold: 340, mats: { frost: 3, rune: 1 },
      short: '+14 СКР • +15% ход от Комбо',
      desc: 'Даёт +14 скорости и +15% шкалы хода владельцу после любой комбо-детонации.'
    },
    {
      id: 'berserk_fang', art: 'ui_rel_berserk_fang', set: 'set_flame', name: 'Клык Берсерка', ico: '', col: '#ff4265',
      gold: 360, mats: { ember: 3, essence: 1 },
      short: '18% Вампиризм • +18% АТК (<55% HP)',
      desc: 'Восстанавливает 18% от нанесённого урона и даёт +18% АТК при здоровье ниже 55%.'
    },
    {
      id: 'winter_shard', art: 'ui_rel_winter_shard', set: 'set_chrono', name: 'Осколок Зимы', ico: '', col: '#4ce8ff',
      gold: 340, mats: { frost: 3, essence: 1 },
      short: 'Удар по Льду → -12% хода врагу',
      desc: 'Атаки по врагам с Заморозкой откатывают их шкалу хода на -12%.'
    },
    {
      id: 'colossus_seal', art: 'ui_rel_colossus_seal', set: 'set_prime', name: 'Печать Колосса', ico: '', col: '#c06bff',
      gold: 420, mats: { core: 2, rune: 1 },
      short: '+1 заряд Горна • +20% Ульта',
      desc: 'Отряд начинает бой с +1 зарядом Удара Горна, а Ульта владельца наносит +20% урона.'
    },
    {
      id: 'storm_heart', art: 'ui_rel_storm_heart', set: 'set_void', name: 'Сердце Бури', ico: '', col: '#ff4ce2',
      gold: 400, mats: { rune: 3, core: 1 },
      short: '+25% Ярости Дуэта • +25% Дуэт-Ульта',
      desc: 'Ускоряет набор шкалы Ярости Дуэта на 25% и усиливает урон Дуэт-Ульты на 25%.'
    },
    {
      id: 'bastion_mirror', art: 'ui_rel_bastion_mirror', set: 'set_aegis', name: 'Зеркало Бастиона', ico: '', col: '#24d8ff',
      gold: 380, mats: { ingot: 3, essence: 1 },
      short: 'Отражает 25% щита • Шире окно блока',
      desc: 'Возвращает врагу 25% урона, поглощённого щитом, и расширяет окно Парирования боссов.'
    },
    {
      id: 'dragon_heart', art: 'ui_rel_dragon_heart', set: 'set_flame', name: 'Сердце Дракона', ico: '', col: '#ffae24',
      gold: 460, mats: { ember: 3, core: 2 },
      short: '+22% добивания (<45% HP) • +14% крита',
      desc: 'Усиливает урон владельца на 22% по врагам ниже 45% HP и даёт +14% шанса крита.'
    },
    {
      id: 'ether_eye', art: 'ui_rel_ether_eye', set: 'set_void', name: 'Око Эфира', ico: '', col: '#d64cff',
      gold: 420, mats: { rune: 3, essence: 2 },
      short: 'Сфера Горна → +30% хода и щит 14%',
      desc: 'При сборе любой Сферы Горна на арене владелец получает +30% Шкалы Хода и щит 14% HP.'
    },
    {
      id: 'undying_anvil', art: 'ui_rel_undying_anvil', set: 'set_aegis', name: 'Наковальня Бессмертия', ico: '', col: '#ff8826',
      gold: 440, mats: { ingot: 3, core: 2 },
      short: '1×/бой: 1 HP + Щит 35% + мгн. ход',
      desc: 'Раз за бой при смертельном ударе герой выживает с 1 HP, снимает ослабления, получает Щит 35% HP и +100% хода!'
    },
    {
      id: 'chrono_gear', art: 'ui_rel_chrono_gear', set: 'set_chrono', name: 'Хроно-Шестерня', ico: '', col: '#44ffba',
      gold: 460, mats: { frost: 2, rune: 2, core: 1 },
      short: 'Добивание → -2 КД всем навыкам +65% хода',
      desc: 'Когда владелец добивает врага, перезарядка всех его навыков сокращается на 2 хода, а шкала хода растёт на +65%.'
    },
    {
      id: 'plague_prism', art: 'ui_rel_plague_prism', set: 'set_void', name: 'Призма Разлома', ico: '', col: '#c75cff',
      gold: 450, mats: { essence: 3, rune: 2 },
      short: 'Комбо/2 ослабления → Заражение соседа +Пробой',
      desc: 'При Комбо-детонации или ударе по цели с 2+ ослаблениями переносит их на соседа (2 х.) и бьёт по шкале Пробоя Босса!'
    },
    {
      id: 'prime_brand', art: 'ui_rel_prime_brand', set: 'set_prime', name: 'Клеймо Первого Горна', ico: '', col: '#ffd84a',
      gold: 520, mats: { core: 3, essence: 2, rune: 2 },
      short: 'Сфера/Пробой → +15% хода • +20% крит-урон',
      desc: 'Подбор Сферы Горна или Пробитие босса дают владельцу +15% шкалы хода, а его криты наносят +20% доп. урона!'
    },
    {
      id: 'eternal_crucible', art: 'ui_rel_eternal_crucible', set: 'set_prime', name: 'Вечный Тигель', ico: '', col: '#ffae36',
      gold: 560, mats: { core: 3, essence: 3, ember: 3 },
      short: '1/волну Комбо/Ульта → Очищение +12% Ярость +15% щит',
      desc: 'Раз в волну при Комбо или Ульте владельца снимает 1 ослабление со всего отряда, даёт +12% Ярости Дуэта и щит 15% HP самому раненому союзнику!'
    },
    {
      id: 'vulcan_chain', art: 'ui_rel_vulcan_chain', set: 'set_vanguard', name: 'Цепь Вулкана', ico: '', col: '#ff7b1c',
      gold: 480, mats: { ember: 3, ingot: 2, core: 1 },
      short: 'Пролом/Срыв щита → Горение +25% ход +12 Ярость',
      desc: 'Удар по цели с Проломом брони или срыв её щита поджигает врага (2 х.), даёт владельцу +25% хода и +12 Ярости Дуэта!'
    },
    {
      id: 'vector_core', art: 'ui_rel_vector_core', set: 'set_vanguard', name: 'Ядро Вектора', ico: '', col: '#38e8ff',
      gold: 480, mats: { rune: 3, core: 2 },
      short: 'Кажд. 2-й ход → Дрон 12% HP + Метка',
      desc: 'После каждого 2-го хода владельца боевой дрон бьёт врага с наименьшим HP (12% макс. HP, не более 280 боссу) и вешает Метку (2 х.).'
    },
    {
      id: 'selena_crescent', art: 'ui_rel_selena_crescent', set: 'set_vanguard', name: 'Серп Селены', ico: '', col: '#c45cff',
      gold: 500, mats: { essence: 3, rune: 2, core: 1 },
      short: 'Реакция стихий → отряду +10% хода и 12% щит',
      desc: 'При срабатывании любой Стихийной Реакции в бою весь отряд получает +10% шкалы хода и щит 12% от макс. HP!'
    },
    {
      id: 'freya_arrow', art: 'ui_rel_freya_arrow', set: 'set_vanguard', name: 'Стрела Фрейи', ico: '', col: '#46ffbe',
      gold: 500, mats: { frost: 3, essence: 2, core: 1 },
      short: 'Крит по Льду/Метке → +28% урон и -1 Пробой',
      desc: 'Критический удар владельца по врагу с Заморозкой или Меткой наносит +28% доп. урона и дополнительно снимает 1 щит Стойкости босса!'
    },
    {
      id: 'chronos_sphere', art: 'ui_rel_chronos_sphere', set: 'set_chrono', signatureHero: 'chronos_zero', isMythicRelic: true,
      name: 'Хроно-Сфера Вечности', ico: '', col: '#4cf4ff',
      gold: 750, mats: { rune: 3, core: 2, essence: 2 },
      short: '+12% ход отряду • Хронос-0: +1 Откат Времени!',
      desc: 'Старт волны: +12% хода отряду и +12 СКР владельцу. ★ РЕЗОНАНС ХРОНОСА-0: даёт +1 дополнительный Откат Времени за бой!'
    },
    {
      id: 'morra_lantern', art: 'ui_rel_morra_lantern', set: 'set_void', signatureHero: 'morra', isMythicRelic: true,
      name: 'Фонарь Затмения', ico: '', col: '#ff385c',
      gold: 750, mats: { ember: 3, core: 2, essence: 2 },
      short: 'Добивание → +18% щит • Морра: потолок крови ×2.75!',
      desc: 'Добивание врага даёт +18% щита и +15% крит-урона. ★ РЕЗОНАНС МОРРЫ: порог силы крови растёт с ×2.40 до ×2.75!'
    },
    {
      id: 'hephaestion_core', art: 'ui_rel_hephaestion_core', set: 'set_prime', signatureHero: 'hephaestion', isMythicRelic: true,
      name: 'Ядро Первогорна', ico: '', col: '#ffae36',
      gold: 750, mats: { ingot: 4, ember: 3, core: 2 },
      short: '+14% АТК • Гефестион: старт СПЛАВ ×2 и +30% Выплавки!',
      desc: 'Усиливает АТК владельца на +14% и даёт +12% щита на старте волны. ★ РЕЗОНАНС ГЕФЕСТИОНА: старт со СПЛАВ ×2 и +30% к Выплавке золота!'
    }
  ],

  RELIC_SETS: [
    { id: 'set_flame',  name: 'Школа Пламени',       ico: 'ember',      col: '#ff7b24', req: 2, relics: ['phoenix_ember','berserk_fang','dragon_heart'], short: '1-я Ульта +25% и Ожог • Горящие -15% ЗАЩ', desc: '2+ реликвии Пламени в отряде: первая Ульта каждого героя наносит +25% урона и поджигает врагов (2 х.), а враги в Горении теряют 15% брони.' },
    { id: 'set_aegis',  name: 'Школа Оплота',        ico: 'shield',     col: '#38d8ff', req: 2, relics: ['titan_shield','bastion_mirror','undying_anvil'], short: 'Старт волны +12% щит • Парир: +12% HP и снятие', desc: '2+ реликвии Оплота в отряде: на старте каждой волны весь отряд получает +12% щита, а успешное Парирование босса лечит всех на 12% HP и снимает 1 ослабление.' },
    { id: 'set_chrono', name: 'Школа Хроноса',       ico: 'crit_burst', col: '#44ffba', req: 2, relics: ['spark_pendulum','winter_shard','chrono_gear','chronos_sphere'], short: 'Кажд. 3-й ход: отряд +15% хода, враги -10%', desc: '2+ реликвии Хроноса в отряде: каждый 3-й ход героев ускоряет весь отряд на +15% шкалы хода и откатывает шкалу хода врагов на -10%.' },
    { id: 'set_void',   name: 'Школа Бездны',        ico: 'void_orb',   col: '#d64cff', req: 2, relics: ['storm_heart','ether_eye','plague_prism','morra_lantern'], short: 'Сфера/Комбо → -1 Пробой босса и +10% Ярости', desc: '2+ реликвии Бездны в отряде: сбор любой Сферы Горна или Комбо-детонация дополнительно снимают 1 щит Пробоя с босса и дают +10% Ярости Дуэта.' },
    { id: 'set_prime',  name: 'Школа Первого Горна', ico: 'anvil',      col: '#ffd84a', req: 2, relics: ['colossus_seal','prime_brand','eternal_crucible','hephaestion_core'], short: 'Горн: возврат 1 зар. • Дуэт: +1 Пробой и Метка', desc: '2+ реликвии Первого Горна в отряде: Удар Горна сразу возвращает 1 заряд (заряжается быстрее!), а Дуэт-Ульта пробивает +1 доп. щит Пробоя и накладывает Метку (2 х.).' }
,
    { id: 'set_vanguard', name: 'Школа Авангарда', ico: 'ether_eye', col: '#46ffbe', req: 2, relics: ['vulcan_chain','vector_core','selena_crescent','freya_arrow'], short: 'Стихийные Реакции +25% урона и +15 Ярости', desc: '2+ реликвии Авангарда в отряде: все Стихийные Реакции наносят на 25% больше урона и мгновенно заливают +15% Ярости Дуэта!' }
  ],

  // === v17.6 (Act 3: 3.3 + 3.4): Awakening Modules for all 17 Non-Mythic Heroes (Arknights Modules) ===
  HERO_MODULES: {
    bastion:          { name: 'Резонанс Оплота',    col: '#4ce8ff', desc: 'Удар по щиту Бастиона даёт +12 Стиля и наносит -1 Стойкости атакующему боссу (до 1 раза за ход босса).' },
    ragnar:           { name: 'Ярость Берсерка',    col: '#ff521c', desc: 'При HP < 50% атаки Рагнара лечат 12% от урона и дают +10 Ярости Дуэта.' },
    iskra:            { name: 'Грозовая Цепь',      col: '#5ee2ff', desc: 'Каждый 3-й крит Искры бьёт бесплатной цепной молнией по всем врагам (-10% хода).' },
    seraphima:        { name: 'Свет Оплота',        col: '#ffd84a', desc: '30% избыточного исцеления Серафимы превращается в золотой щит союзнику.' },
    valkyrie:         { name: 'Крылья Перехвата',   col: '#ffae36', desc: 'Убийство врага или пробой босса даёт Валькирии +40% хода и +12 Стиля.' },
    alchemist:        { name: 'Катализ Яда',        col: '#5cff9d', desc: 'Ульта Алхимика мгновенно взрывает все активные ходы Яда на цели разом.' },
    goblin_pyro:      { name: 'Детонатор Пепла',    col: '#ff7b1c', desc: 'Удар по Горящему врагу при 2+ Горениях разбрасывает Ожог и роняет Сферу Пламени (1/волну).' },
    vulcan:           { name: 'Переплавка Жара',    col: '#ff6e24', desc: 'При Жаре ≥ 60% удары Вулкана бьют на +16% сильнее и дают 6% щита.' },
    vector:           { name: 'Тактовый Разгон',    col: '#38e8ff', desc: 'Накладывая Метку или сбивая ход, Вектор ускоряет быстрейшего союзника на +14%.' },
    selena:           { name: 'Лунное Эхо',         col: '#c45cff', desc: 'Лечение или щит Селены откатывает на -1 ход КД случайного союзника (раз в 2 хода).' },
    freya:            { name: 'Хрустальный Раскол', col: '#6ef6ff', desc: 'Крит по Замороженному врагу пробивает 45% ЗАЩ и наносит +1 Стойкости боссу.' },
    lord_lava:        { name: 'Магмовый Разлом',    col: '#ff5c28', desc: 'Стихийная Реакция с Ожогом даёт Лорду Лавы +15% хода и +10 Ярости.' },
    cryo_colossus:    { name: 'Абсолютный Ноль',    col: '#4ce8ff', desc: 'Удар по Замороженному врагу даёт Крио-Колоссу +8% щита и сбивает -12% хода цели.' },
    ash_dragon:       { name: 'Пепельный Натиск',   col: '#ff962e', desc: 'Атака по Горящему врагу продлевает Горение на +1 ход и даёт +10 Стиля.' },
    void_lord:        { name: 'Энтропия Разлома',   col: '#c45cff', desc: 'По врагу под 2+ ослаблениями: +14% урона и кража 10% шкалы хода.' },
    prime_colossus:   { name: 'Молот Судьи',        col: '#ffd84a', desc: 'Под щитом атаки Первоколосса дают +1 заряд Горна (раз в 2 х.) и +1 к срыву Омена.' },
    astral_architect: { name: 'Ось Мироздания',     col: '#b87dff', desc: 'Любая Стихийная Реакция в бою даёт всему отряду +8% хода и +12 Стиля.' }
  },

  // v20.0.4 Stage 5: 4 Elemental Coalitions (Rule-Breaker Mechanics, 2+ heroes or 4-Element Harmony)
  COALITIONS: {
    flame: {
      id: 'flame', name: 'Коалиция Пламени', short: 'ПЛАМЯ', ico: 'ember', sealImg: 'assets/ui/seal_flame.webp', col: '#ff6e26',
      need: 2, ruleTitle: 'Пепельный Накал',
      desc: '2+ Пламени: каждые 2 Горения взрывают шлак по всем врагам (26% АТК) и дают +12 Жара.'
    },
    frost: {
      id: 'frost', name: 'Коалиция Мороза', short: 'МОРОЗ', ico: 'frost', sealImg: 'assets/ui/seal_frost.webp', col: '#4ce8ff',
      need: 2, ruleTitle: 'Ледяной Срез',
      desc: '2+ Мороза: крит по Замороженному откатывает -20% хода, вешает Пролом и даёт +8 Ярости.'
    },
    storm: {
      id: 'storm', name: 'Коалиция Молнии', short: 'МОЛНИЯ', ico: 'bolt_ico', sealImg: 'assets/ui/seal_storm.webp', col: '#c45cff',
      need: 2, ruleTitle: 'Цепной Разряд',
      desc: '2+ Молнии: детонация КОМБО бьёт цепью в соседа (42% АТК) и даёт -1 ход КД герою.'
    },
    earth: {
      id: 'earth', name: 'Коалиция Земли', short: 'ЗЕМЛЯ', ico: 'shield', sealImg: 'assets/ui/seal_earth.webp', col: '#e6b84c',
      need: 2, ruleTitle: 'Каменный Бастион',
      desc: '2+ Земли: Пробитие босса или Парирование даёт отряду щит 12% HP и снимает 1 ослабление.'
    }
  },

  COALITION_HARMONY: {
    id: 'harmony4', name: 'Гармония 4 Стихий', short: '4 СТИХИИ', ico: 'star', col: '#ffd84a',
    desc: 'Все 4 стихии в отряде: +15% стартовой Ярости, +12% урона Реакций и стартовые заряды всех 4 стихий!'
  },

  SYNERGIES: [
    { id: 'fire_front', name: 'Огненный Фронт', desc: '+15% по Горению • Каждый 3-й удар по горящему вызывает AoE ВЗРЫВ ШЛАКА (28% АТК, +10 Стиля)', check: 'fire' },
    { id: 'iron_bastion', name: 'Стальной Бастион', desc: '+15% щит/хил • Блок щитом запускает КОНТР-МОЛОТ по врагу и +8 Ярости (1 раз в 2 хода врагов)', check: 'bastion' },
    { id: 'combo_storm', name: 'Шторм Комбо', desc: '+12% КОМБО • Детонация бьёт цепью по врагам, даёт -1 КД герою и +18% хода самому медленному союзнику', check: 'diverse' },
    { id: 'colossus_council', name: 'Совет Колоссов', desc: '+12% АТК и +10 СКР всему отряду (2+ босса в отряде)', check: 'bosses' },
    { id: 'ash_wings', name: 'Крылья Пепла', desc: '+18% крит-урона и Сфера Пламени на старте боя (Дракон + Валькирия/Рагнар)', check: 'dragon' },
    { id: 'elemental_lords', name: 'Повелители Стихий', desc: 'Все статусы держатся +1 ход и +15% шанса наложения (Искра + Алхимик/Серафима)', check: 'elemental' },
    { id: 'vanguard_forge', name: 'Авангард Горна', desc: '+18% Реакций • Наложение Метки запускает бесплатный ЗАЛП ДРОНА (45% АТК, +8 Ярости)', check: 'vanguard' },
    { id: 'frost_eclipse', name: 'Ледяное Затмение', desc: '+16% по Заморозке/Метке • Крит вызывает ЛЕДЯНОЙ РАСКОЛ в соседа (32% АТК + Метка) и +8 Ярости', check: 'frost_eclipse' },
    { id: 'astral_axis', name: 'Ось Разлома', desc: '+15% урона Стихийных Реакций, +10% к стартовой Ярости и +10 СКР отряду (Архитектор + Колосс/Авангард)', check: 'astral_axis' },
    { id: 'pantheon_forge', name: 'Пантеон Первогорна', desc: '+18% к скорости набора Стиля и +12% крит-урона всему отряду (2+ Секретных Мифика)', check: 'pantheon_forge' },
    { id: 'time_lords', name: 'Владыки Времени', desc: 'Старт: +20% хода отряду • Крит по врагу >=45% хода крадёт 22% хода, даёт +14% хода, -1 КД и +10 Ярости', check: 'time_lords' },
    { id: 'blood_ash', name: 'Кровь и Пепел', desc: 'При HP <65%: +18% шанса крита и +20% урона по Горящим (Морра + Рагнар/Дракон/Гефестион)', check: 'blood_ash' }
  ],

  // Phase 6 (v12.0): Elemental Reactions triggered when opposing statuses collide
  ELEMENTAL_REACTIONS: [
    { id: 'thermal_shock',  statuses: ['burn', 'freeze'], consume: true,  word: 'ТЕРМОШОК!',    col: '#ff9642', pctHp: 0.16, capBoss: 420, breakPts: 1, desc: 'Взрывной урон (16% HP) и +1 к пробитию' },
    { id: 'overload',       statuses: ['burn', 'stun'],   consume: true,  word: 'ПЕРЕГРУЗКА!',  col: '#ffd84a', pctHp: 0.12, capBoss: 320, aoePct: 0.55, heatGain: 15, desc: 'Взрыв + урон соседним врагам и +15 Жара' },
    { id: 'superconductor', statuses: ['freeze', 'mark'], consume: false, word: 'ПРОВОДНИК!',   col: '#3ce8ff', apply: 'break', applyDur: 1, tmBoost: 12, desc: 'Пролом брони и +12% хода отряду' },
    { id: 'void_eclipse',   statuses: ['poison', 'burn'], consume: true,  word: 'ЗАТМЕНИЕ!',    col: '#c45cff', pctHp: 0.14, capBoss: 360, apply: 'break', applyDur: 1, desc: 'Детонация яда (14% HP) + Пролом' },
    { id: 'cryo_plague',    statuses: ['freeze', 'poison'], consume: true, word: 'КРИСТАЛЛИЗАЦИЯ!', col: '#46ffbe', pctHp: 0.15, capBoss: 380, tmDrain: 35, spreadStatus: 'poison', desc: 'Ледяной распад (15% HP), −35% хода врагу и заражение соседей Ядом' },
    { id: 'execution_seal', statuses: ['break', 'mark'],  consume: true,  word: 'КАЗНЬ ГОРНА!', col: '#ff4268', pctHp: 0.18, capBoss: 460, breakPts: 2, furyGain: 20, desc: 'Смертельный удар (18% HP), −2 щита Стойкости босса и +20 Ярости Дуэта' }
  ],

  // Phase 6 (v12.0): Prestige Skins (auto-load assets/sprites/skins/skin_*.webp if placed, else aura tint fallback)
  PRESTIGE_SKINS: [
    {
      id: 'skin_bastion_prime', heroId: 'bastion',
      name: 'Первокузнец', costSeals: 15, costGold: 800,
      asset: 'skin_bastion_prime', path: 'assets/sprites/skins/skin_bastion_prime.webp',
      col: '#ffd84a', glow: '#38e8ff', bonusDesc: 'Визуальный облик • Королевское золото + циановое ядро',
      filterFallback: 'brightness(1.16) saturate(1.38) contrast(1.08) hue-rotate(-14deg)'
    },
    {
      id: 'skin_ragnar_abyss', heroId: 'ragnar',
      name: 'Рагнар Бездны', costSeals: 15, costGold: 800,
      asset: 'skin_ragnar_abyss', path: 'assets/sprites/skins/skin_ragnar_abyss.webp',
      col: '#c04cff', glow: '#ff36e0', bonusDesc: 'Визуальный облик • Обсидиан и молнии Бездны',
      filterFallback: 'brightness(1.04) saturate(1.52) contrast(1.14) hue-rotate(228deg)'
    },
    {
      id: 'skin_iskra_solar', heroId: 'iskra',
      name: 'Солнечная Искра', costSeals: 15, costGold: 800,
      asset: 'skin_iskra_solar', path: 'assets/sprites/skins/skin_iskra_solar.webp',
      col: '#ffe878', glow: '#ff9624', bonusDesc: 'Визуальный облик • Бело-золотое одеяние архимага',
      filterFallback: 'brightness(1.22) saturate(1.42) contrast(1.06) hue-rotate(-148deg)'
    },
    {
      id: 'skin_seraphima_phoenix', heroId: 'seraphima',
      name: 'Феникс Серафима', costSeals: 15, costGold: 800,
      asset: 'skin_seraphima_phoenix', path: 'assets/sprites/skins/skin_seraphima_phoenix.webp',
      col: '#ff7e24', glow: '#ffd84a', bonusDesc: 'Визуальный облик • Крылья и пламя Феникса',
      filterFallback: 'brightness(1.12) saturate(1.45) contrast(1.08) hue-rotate(-24deg)'
    },
    {
      id: 'skin_alchemist_void', heroId: 'alchemist',
      name: 'Алхимик Бездны', costSeals: 15, costGold: 800,
      asset: 'skin_alchemist_void', path: 'assets/sprites/skins/skin_alchemist_void.webp',
      col: '#c45cff', glow: '#ff36e0', bonusDesc: 'Визуальный облик • Чумная маска и эликсиры Бездны',
      filterFallback: 'brightness(1.05) saturate(1.48) contrast(1.12) hue-rotate(195deg)'
    },
    {
      id: 'skin_valkyrie_eclipse', heroId: 'valkyrie',
      name: 'Валькирия Затмения', costSeals: 15, costGold: 800,
      asset: 'skin_valkyrie_eclipse', path: 'assets/sprites/skins/skin_valkyrie_eclipse.webp',
      col: '#a878ff', glow: '#ffd84a', bonusDesc: 'Визуальный облик • Астральные крылья и копьё Затмения',
      filterFallback: 'brightness(1.06) saturate(1.40) contrast(1.12) hue-rotate(210deg)'
    },
    {
      id: 'skin_vulcan_inferno', heroId: 'vulcan',
      name: 'Повелитель Недр', costSeals: 18, costGold: 950,
      asset: 'skin_vulcan_inferno', path: 'assets/sprites/skins/skin_vulcan_inferno.webp',
      col: '#ff7b1c', glow: '#ffd84a', bonusDesc: 'Визуальный облик • Обсидиановый гладиатор и цепи магмы',
      filterFallback: 'brightness(1.10) saturate(1.45) contrast(1.10)'
    },
    {
      id: 'skin_vector_chrono', heroId: 'vector',
      name: 'Хроно-Мастер', costSeals: 18, costGold: 950,
      asset: 'skin_vector_chrono', path: 'assets/sprites/skins/skin_vector_chrono.webp',
      col: '#38e8ff', glow: '#ffe878', bonusDesc: 'Визуальный облик • Шестерни времени и хроно-пушка',
      filterFallback: 'brightness(1.12) saturate(1.38) contrast(1.08)'
    },
    {
      id: 'skin_selena_eclipse', heroId: 'selena',
      name: 'Звёздный Оракул', costSeals: 18, costGold: 950,
      asset: 'skin_selena_eclipse', path: 'assets/sprites/skins/skin_selena_eclipse.webp',
      col: '#c45cff', glow: '#ffd84a', bonusDesc: 'Визуальный облик • Астральная мантия и посох Затмения',
      filterFallback: 'brightness(1.08) saturate(1.42) contrast(1.10)'
    },
    {
      id: 'skin_freya_aurora', heroId: 'freya',
      name: 'Охотница Сияния', costSeals: 18, costGold: 950,
      asset: 'skin_freya_aurora', path: 'assets/sprites/skins/skin_freya_aurora.webp',
      col: '#46ffbe', glow: '#38e8ff', bonusDesc: 'Визуальный облик • Кристальная броня и лук Полярного Сияния',
      filterFallback: 'brightness(1.10) saturate(1.40) contrast(1.06)'
    },
    {
      id: 'skin_goblin_grenadier', heroId: 'goblin_pyro',
      name: 'Имперский Гренадер', costSeals: 16, costGold: 850,
      asset: 'skin_goblin_grenadier', path: 'assets/sprites/skins/skin_goblin_grenadier.webp',
      col: '#38d8ff', glow: '#ffd84a', bonusDesc: 'Визуальный облик • Мундир бомбардира и плазменные бомбы',
      filterFallback: 'brightness(1.08) saturate(1.36) contrast(1.08)'
    },
    {
      id: 'skin_lava_solar', heroId: 'lord_lava',
      name: 'Солнечный Титан', costSeals: 22, costGold: 1200,
      asset: 'skin_lava_solar', path: 'assets/sprites/skins/skin_lava_solar.webp',
      col: '#ff9624', glow: '#ffe878', bonusDesc: 'Визуальный облик • Корона Солнца и цепи Первого Пламени',
      filterFallback: 'brightness(1.14) saturate(1.42) contrast(1.08)'
    },
    {
      id: 'skin_cryo_diamond', heroId: 'cryo_colossus',
      name: 'Алмазный Государь', costSeals: 22, costGold: 1200,
      asset: 'skin_cryo_diamond', path: 'assets/sprites/skins/skin_cryo_diamond.webp',
      col: '#46ffbe', glow: '#38e8ff', bonusDesc: 'Визуальный облик • Королевский алмазный лёд и ядро Сияния',
      filterFallback: 'brightness(1.12) saturate(1.35) contrast(1.06)'
    },
    {
      id: 'skin_dragon_phoenix', heroId: 'ash_dragon',
      name: 'Золотой Феникс', costSeals: 22, costGold: 1200,
      asset: 'skin_dragon_phoenix', path: 'assets/sprites/skins/skin_dragon_phoenix.webp',
      col: '#ffd84a', glow: '#ff6e1c', bonusDesc: 'Визуальный облик • Имперские латы и крылья Золотого Феникса',
      filterFallback: 'brightness(1.15) saturate(1.40) contrast(1.06)'
    },
    {
      id: 'skin_void_astral', heroId: 'void_lord',
      name: 'Астральный Владыка', costSeals: 24, costGold: 1350,
      asset: 'skin_void_astral', path: 'assets/sprites/skins/skin_void_astral.webp',
      col: '#a864ff', glow: '#ffd84a', bonusDesc: 'Визуальный облик • Звёздная броня, золотой нимб и посох Затмения',
      filterFallback: 'brightness(1.08) saturate(1.42) contrast(1.10)'
    },
    {
      id: 'skin_prime_celestial', heroId: 'prime_colossus',
      name: 'Небесный Первоколосс', costSeals: 28, costGold: 1600,
      asset: 'skin_prime_celestial', path: 'assets/sprites/skins/skin_prime_celestial.webp',
      col: '#fff2a6', glow: '#38e8ff', bonusDesc: 'Визуальный облик • Пробуждённая бело-золотая броня Первого Горна',
      filterFallback: 'brightness(1.18) saturate(1.32) contrast(1.06)'
    },
    {
      id: 'skin_astral_sovereign', heroId: 'astral_architect',
      name: 'Владыка Вечности', costSeals: 32, costGold: 1850,
      asset: 'skin_astral_sovereign', path: 'assets/sprites/skins/skin_astral_sovereign.webp',
      col: '#ffe878', glow: '#4ce8ff', bonusDesc: 'Визуальный облик • Бело-мраморная и золотая броня Вечного Сплава',
      filterFallback: 'brightness(1.22) saturate(1.28) contrast(1.08)'
    },
    {
      id: 'skin_chronos_celestial', heroId: 'chronos_zero',
      name: 'Звёздный Судия', costEssence: 5, costSeals: 45, costGold: 2600,
      asset: 'skin_chronos_celestial', path: 'assets/sprites/skins/skin_chronos_celestial.webp',
      anchorX: 0.36, anchorAtkX: 0.43,
      col: '#ffe888', glow: '#5ef4ff', bonusDesc: 'Престиж-облик Мифика • Небесно-золотая броня и звёздная астролябия',
      filterFallback: 'brightness(1.22) saturate(1.30) contrast(1.06)'
    },
    {
      id: 'skin_morra_seraph', heroId: 'morra',
      name: 'Пепельная Серафима', costEssence: 5, costSeals: 45, costGold: 2600,
      asset: 'skin_morra_seraph', path: 'assets/sprites/skins/skin_morra_seraph.webp',
      anchorX: 0.43, anchorAtkX: 0.54,
      col: '#ff6e36', glow: '#ffe066', bonusDesc: 'Престиж-облик Мифика • Пылающие крылья Серафимы и коса солнечного затмения',
      filterFallback: 'brightness(1.18) saturate(1.34) contrast(1.08)'
    },
    {
      id: 'skin_hephaestion_solar', heroId: 'hephaestion',
      name: 'Солнечный Реактор', costEssence: 5, costSeals: 45, costGold: 2600,
      asset: 'skin_hephaestion_solar', path: 'assets/sprites/skins/skin_hephaestion_solar.webp',
      anchorX: 0.38, anchorAtkX: 0.39,
      col: '#ffdc52', glow: '#fff2a6', bonusDesc: 'Престиж-облик Мифика • Золотой плазменный реактор и солнечный молот Первокузни',
      filterFallback: 'brightness(1.20) saturate(1.32) contrast(1.06)'
    }
  ]

});
