// === js/state.js ===
/* ============================================================================
   STATE & PROGRESSION — Save/Load, Stats, Shards, Materials, Shop, Quests
   ============================================================================ */
window.FCL = window.FCL || {};

FCL.STATE = {
  meta: null,

  defaultMeta() {
    var heroes = {};
    FCL.CONFIG.HEROES.forEach(function(h) {
      heroes[h.id] = {
        unlocked: Boolean(h.starter),
        lv: 1,
        xp: 0,
        stars: h.starter ? (h.id === 'bastion' ? 2 : 1) : (h.isMythic ? (h.startStars || 3) : 1),
        shards: h.starter ? 3 : (h.id === 'valkyrie' ? 2 : 0),
        skills: [1, 1, 1, 1, 1]
      };
    });
    return {
      v: 1,
      playerName: 'Кузнец Горна',
      playerLv: 1,
      playerXp: 0,
      gold: 350,
      sparks: 360,
      seals: 15,
      squad: ['bastion', 'ragnar', 'iskra'],
      heroes: heroes,
      mats: { ingot: 6, ember: 6, frost: 4, rune: 4, core: 2, essence: 2 },
      starsNorm: {}, // epId -> 1..3
      starsHard: {}, // epId -> 1..3
      arenaPts: 0,
      towerFloor: 1,
      towerBest: 0,
      base: { forge: 0, bastion: 0, mine: 0, spire: 0 },
      baseBlueprints: { forge: 0, bastion: 0, mine: 0, spire: 0 },
      activeOrder: 'anvil',
      cardsOwned: {
        card_cryo_anvil:  { lv: 1, qty: 0 },
        card_titan_horn:  { lv: 1, qty: 0 },
        card_ether_blade: { lv: 1, qty: 0 },
        card_compass:     { lv: 1, qty: 0 }
      },
      cardsEquipped: {
        hero: 'card_cryo_anvil',
        buff: 'card_titan_horn',
        gear: 'card_ether_blade',
        perk: 'card_compass'
      },
      arenaStreak: 0,
      arenaBestStreak: 0,
      arenaWager: false,
      raid: { day: '', dayScale: 0, todayDmg: 0, bestRun: 0, claimed: {} },
      records: { maxHit: 0, maxCombo: 0, totalParries: 0, totalDuos: 0, totalOrbs: 0 },
      trophiesClaimed: {},
      activeTitle: null,
      tribute: { wins: 0, gold: 0, sparks: 0 },
      starEssence: 0,
      mythicPity: 0,
      pactSeals: [],
      mentorStep: 0,
      mentorMuted: false,
      cinemaMode: 'full',
      postFx: true,
      stats: { wins: 0, combos: 0, forgeUses: 0, ch1Clear: 0, ch2Clear: 0, ch3Clear: 0, ch4Clear: 0, ch5Clear: 0, ch6Clear: 0, arenaWins: 0, upgrades: 0, smelts: 0, relicsForged: 0, advWins: 0, raidRuns: 0, raidChests: 0, armorSplinters: 0, sRanks: 0, masterworks: 0 },
      relicsOwned: {},
      heroRelics: {},
      relicLevels: {},
      relicMasterworks: {},
      squadPresets: [
        ['bastion', 'ragnar', 'iskra'],
        ['bastion', 'ragnar', 'iskra'],
        ['bastion', 'ragnar', 'iskra']
      ],
      activePreset: 0,
      skinsOwned: {},
      heroSkins: {},
      battleTipsSeen: {},
      loginStreak: { day: 0, lastClaim: '' },
      bestDummyDmg: 0,
      bestRiftWave: 0,
      packPity: 0,
      adventuresCleared: {},
      prologueDone: false,
      endingChoice: null,
      storyChoicesDone: {},
      seenIntros: {},
      seenOutros: {},
      seenChapterTitles: {},
      questsClaimed: {},
      shopDay: '',
      shopBought: {},
      dailyOrder: { day: '', claimed: false },
      sweepState: { day: '', used: 0, bonus: 0 },
      enemiesSeen: {},
      styleHunt: { streak: 0, chestsOpened: 0 },
      sfxOn: true,
      bgmOn: true,
      sfxVol: 0.85,
      bgmVol: 0.75,
      hapticsOn: true
    };
  },

  load() {
    var def = this.defaultMeta();
    try {
      var raw = localStorage.getItem(FCL.CONFIG.SAVE_KEY);
      if (!raw && Array.isArray(FCL.CONFIG.PREV_SAVE_KEYS)) {
        for (var pk = 0; pk < FCL.CONFIG.PREV_SAVE_KEYS.length; pk++) {
          var prevRaw = localStorage.getItem(FCL.CONFIG.PREV_SAVE_KEYS[pk]);
          if (prevRaw) { raw = prevRaw; break; }
        }
      }
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.keys(def).forEach(function(k) {
            if (parsed[k] !== undefined && parsed[k] !== null) {
              if (k === 'heroes') {
                Object.keys(def.heroes).forEach(function(hid) {
                  if (parsed.heroes && parsed.heroes[hid]) {
                    def.heroes[hid] = Object.assign({}, def.heroes[hid], parsed.heroes[hid]); if (typeof def.heroes[hid].xp !== 'number') def.heroes[hid].xp = 0;
                  }
                });
              } else if (k === 'mats' || k === 'base' || k === 'baseBlueprints' || k === 'stats' || k === 'tribute' || k === 'relicsOwned' || k === 'heroRelics' || k === 'relicLevels' || k === 'relicMasterworks' || k === 'skinsOwned' || k === 'heroSkins' || k === 'battleTipsSeen' || k === 'loginStreak' || k === 'adventuresCleared' || k === 'seenIntros' || k === 'seenOutros' || k === 'seenChapterTitles' || k === 'raid' || k === 'records' || k === 'trophiesClaimed' || k === 'storyChoicesDone' || k === 'enemiesSeen') {
                def[k] = Object.assign({}, def[k], parsed[k]);
              } else {
                def[k] = parsed[k];
              }
            }
          });
        }
      }
    } catch (e) {}
    if (typeof def.starEssence !== 'number' || isNaN(def.starEssence)) def.starEssence = 0;
    if (typeof def.mythicPity !== 'number' || isNaN(def.mythicPity)) def.mythicPity = 0;
    if (!Array.isArray(def.pactSeals)) def.pactSeals = [];
    if (!def.relicMasterworks || typeof def.relicMasterworks !== 'object') def.relicMasterworks = {};
    if (!def.dailyOrder || typeof def.dailyOrder !== 'object') def.dailyOrder = { day: '', claimed: false };
    if (!def.sweepState || typeof def.sweepState !== 'object') def.sweepState = { day: '', used: 0, bonus: 0 };
    if (!def.enemiesSeen || typeof def.enemiesSeen !== 'object') def.enemiesSeen = {};
    if (!def.seenChapterTitles || typeof def.seenChapterTitles !== 'object') def.seenChapterTitles = {};
    if (!def.styleHunt || typeof def.styleHunt !== 'object') def.styleHunt = { streak: 0, chestsOpened: 0 };
    if (typeof def.styleHunt.streak !== 'number' || isNaN(def.styleHunt.streak)) def.styleHunt.streak = 0;
    if (typeof def.styleHunt.chestsOpened !== 'number' || isNaN(def.styleHunt.chestsOpened)) def.styleHunt.chestsOpened = 0;
    if (def.cinemaMode !== 'fast' && def.cinemaMode !== 'full') def.cinemaMode = 'full';
    if (typeof def.postFx !== 'boolean') def.postFx = true;
    if (typeof def.arenaWager !== 'boolean') def.arenaWager = false;
    if ((def.arenaStreak || 0) < 2) def.arenaWager = false;
    if (typeof def.playerLv !== 'number' || isNaN(def.playerLv)) def.playerLv = 1;
    def.playerLv = Math.max(1, Math.min(FCL.CONFIG.MAX_LEVEL || 30, Math.floor(def.playerLv)));
    this.meta = def;
    this.sanitizeSquadState();
    this.refreshDailyShop();
    FCL.AUDIO.sfxOn = this.meta.sfxOn !== false;
    FCL.AUDIO.bgmOn = this.meta.bgmOn !== false;
    if (typeof this.meta.sfxVol !== 'number' || isNaN(this.meta.sfxVol)) this.meta.sfxVol = 0.85;
    if (typeof this.meta.bgmVol !== 'number' || isNaN(this.meta.bgmVol)) this.meta.bgmVol = 0.75;
    if (FCL.AUDIO.setSfxVol) FCL.AUDIO.setSfxVol(this.meta.sfxVol);
    if (FCL.AUDIO.setBgmVol) FCL.AUDIO.setBgmVol(this.meta.bgmVol);
    return this.meta;
  },

  save() {
    try {
      localStorage.setItem(FCL.CONFIG.SAVE_KEY, JSON.stringify(this.meta));
    } catch (e) {}
  },

  todayKey() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  },

  refreshDailyShop() {
    var k = this.todayKey();
    if (this.meta.shopDay !== k) {
      this.meta.shopDay = k;
      this.meta.shopBought = {};
    }
    if (!this.meta.dailyOrder || this.meta.dailyOrder.day !== k) {
      this.meta.dailyOrder = { day: k, claimed: false };
    }
    if (!this.meta.sweepState || this.meta.sweepState.day !== k) {
      this.meta.sweepState = { day: k, used: 0, bonus: 0 };
    }
  },

  sanitizeSquadState() {
    if (!this.meta || !this.meta.heroes) return;
    var hs = this.meta.heroes;
    var isOk = function(hid) { return Boolean(hid && hs[hid] && hs[hid].unlocked); };
    var sq = Array.isArray(this.meta.squad) ? this.meta.squad.filter(isOk) : [];
    var uniq = [];
    sq.forEach(function(id) { if (uniq.indexOf(id) === -1) uniq.push(id); });
    if (!uniq.length) {
      ['bastion', 'ragnar', 'iskra'].forEach(function(id) { if (isOk(id)) uniq.push(id); });
    }
    this.meta.squad = uniq.slice(0, 4);
    if (Array.isArray(this.meta.squadPresets) && this.meta.squadPresets.length === 3) {
      for (var pi = 0; pi < 3; pi++) {
        var arr = Array.isArray(this.meta.squadPresets[pi]) ? this.meta.squadPresets[pi].filter(isOk) : [];
        this.meta.squadPresets[pi] = arr.length ? arr.slice(0, 4) : this.meta.squad.slice(0, 4);
      }
    }
  },

  getSweepCharges() {
    this.refreshDailyShop();
    var baseMax = (FCL.CONFIG && FCL.CONFIG.DAILY_SWEEP_MAX) || 6;
    var st = this.meta.sweepState || { day: this.todayKey(), used: 0, bonus: 0 };
    var bonusCap = 3;
    var cap = baseMax + Math.min(bonusCap, Math.max(0, st.bonus || 0));
    var used = Math.max(0, st.used || 0);
    return { left: Math.max(0, cap - used), max: cap, baseMax: baseMax, used: used, bonus: Math.min(bonusCap, Math.max(0, st.bonus || 0)) };
  },

  consumeSweepCharges(count) {
    var need = Math.max(1, Math.floor(count || 1));
    var info = this.getSweepCharges();
    if (info.left < need) return false;
    this.meta.sweepState.used = (this.meta.sweepState.used || 0) + need;
    this.save();
    return true;
  },

  addBonusSweepCharge(count) {
    this.refreshDailyShop();
    var st = this.meta.sweepState;
    var prev = Math.min(3, Math.max(0, st.bonus || 0));
    var next = Math.min(3, prev + Math.max(1, Math.floor(count || 1)));
    if (next > prev) {
      st.bonus = next;
      return next - prev;
    }
    return 0;
  },

  getSmeltRecipeCost(rec) {
    if (!rec) return 0;
    return Math.max(0, Math.round(Number(rec.gold) || 0));
  },

  markEnemiesSeen(enemyIds) {
    if (!this.meta || !Array.isArray(enemyIds) || !enemyIds.length) return;
    if (!this.meta.enemiesSeen || typeof this.meta.enemiesSeen !== 'object') this.meta.enemiesSeen = {};
    var changed = false;
    var seen = this.meta.enemiesSeen;
    enemyIds.forEach(function(eid) {
      if (eid && eid !== 'dummy' && !seen[eid]) {
        seen[eid] = true;
        changed = true;
      }
    });
    if (changed) this.save();
  },

  isEnemySeen(enemyId) {
    if (!enemyId) return false;
    var m = this.meta || {};
    if (m.enemiesSeen && m.enemiesSeen[enemyId]) return true;
    var chs = (FCL.CONFIG && FCL.CONFIG.CHAPTERS) || [];
    var sn = m.starsNorm || {};
    var sh = m.starsHard || {};
    for (var ci = 0; ci < chs.length; ci++) {
      var eps = chs[ci].episodes || [];
      for (var ei = 0; ei < eps.length; ei++) {
        var ep = eps[ei];
        if ((sn[ep.id] || 0) > 0 || (sh[ep.id] || 0) > 0) {
          var ws = ep.waves || [];
          for (var wi = 0; wi < ws.length; wi++) {
            if (ws[wi].indexOf(enemyId) !== -1) return true;
          }
        }
      }
    }
    return false;
  },

  getEnemyFirstChapter(enemyId) {
    var chs = (FCL.CONFIG && FCL.CONFIG.CHAPTERS) || [];
    for (var ci = 0; ci < chs.length; ci++) {
      var eps = chs[ci].episodes || [];
      for (var ei = 0; ei < eps.length; ei++) {
        var ws = eps[ei].waves || [];
        for (var wi = 0; wi < ws.length; wi++) {
          if (ws[wi].indexOf(enemyId) !== -1) return chs[ci].num || (ci + 1);
        }
      }
    }
    return 1;
  },

  getTodayForgeOrder() {
    var list = (FCL.CONFIG && FCL.CONFIG.DAILY_FORGE_ORDERS) || [];
    if (!list.length) return null;
    var k = this.todayKey();
    var parts = k.split('-');
    var num = (parseInt(parts[0], 10) || 2026) * 372 + (parseInt(parts[1], 10) || 1) * 31 + (parseInt(parts[2], 10) || 1);
    return list[Math.abs(num) % list.length];
  },

  isTodayOrderClaimed() {
    var k = this.todayKey();
    return Boolean(this.meta && this.meta.dailyOrder && this.meta.dailyOrder.day === k && this.meta.dailyOrder.claimed);
  },

  getPortraitSrc(assetKey) {
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var pm = (FCL.CONFIG && FCL.CONFIG.STORY_PORTRAIT_MAP) || {};
    if (assetKey && pm[assetKey] && A[pm[assetKey]]) return A[pm[assetKey]];
    return (assetKey && A[assetKey]) || '';
  },

  getHeroDisplayAsset(heroId) {
    var cfg = this.getHeroCfg(heroId);
    if (!cfg) return '';
    var st = this.getHeroState(heroId);
    var aSk = (st && st.unlocked && this.getActiveSkin) ? this.getActiveSkin(heroId) : null;
    if (aSk && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[aSk.asset]) return aSk.asset;
    return cfg.asset;
  },

  getHeroCfg(id) {
    return FCL.CONFIG.HEROES.find(function(h) { return h.id === id; }) || FCL.CONFIG.HEROES[0];
  },

  getHeroState(id) {
    if (!this.meta || !this.meta.heroes) return null;
    if (!this.meta.heroes[id]) {
      var hc = this.getHeroCfg(id);
      if (hc && hc.id === id) {
        this.meta.heroes[id] = { unlocked: Boolean(hc.starter), lv: 1, xp: 0, stars: hc.isMythic ? (hc.startStars || 3) : 1, shards: 0, skills: [1, 1, 1, 1, 1] };
      }
    }
    return this.meta.heroes[id];
  },

  getResonanceLevel() {
    var spireLv = (this.meta && this.meta.base && this.meta.base.spire) || 0;
    if (spireLv <= 0) return 0;
    var cap = Math.min(FCL.CONFIG.MAX_LEVEL, spireLv * 6);
    var lvs = [];
    var hs = (this.meta && this.meta.heroes) || {};
    Object.keys(hs).forEach(function(hid) {
      if (hs[hid] && hs[hid].unlocked) lvs.push(hs[hid].lv || 1);
    });
    if (!lvs.length) return 0;
    lvs.sort(function(a, b) { return b - a; });
    var anchor = lvs[Math.min(2, lvs.length - 1)] || 1;
    return Math.min(cap, anchor);
  },

  getEffectiveHeroLevel(id) {
    var st = this.getHeroState(id);
    var raw = (st && st.lv) ? st.lv : 1;
    if (!st || !st.unlocked) return raw;
    return Math.max(raw, this.getResonanceLevel());
  },

  getStoryChoicePerk() {
    var ch = this.meta && this.meta.endingChoice;
    if (ch === 'forgive') {
      return {
        id: 'forgive',
        name: 'Печать Пламени',
        col: '#ffd84a',
        healMult: 1.10,
        shieldMult: 1.10,
        defIgn: 0,
        brokenDmgMult: 1.0,
        short: '+10% к Щитам и Лечению отряда'
      };
    }
    if (ch === 'exile') {
      return {
        id: 'exile',
        name: 'Печать Железного Судьи',
        col: '#4ce8ff',
        healMult: 1.0,
        shieldMult: 1.0,
        defIgn: 0.08,
        brokenDmgMult: 1.10,
        short: 'Игнор 8% БРН и +10% урона по Пробитым боссам'
      };
    }
    return null;
  },

  claimStoryChoice(choiceKey, opt) {
    if (!choiceKey || !opt) return { claimed: false, already: false };
    var m = this.meta;
    if (!m.storyChoicesDone) m.storyChoicesDone = {};
    if (m.storyChoicesDone[choiceKey]) {
      return { claimed: false, already: true, prevIdx: m.storyChoicesDone[choiceKey] };
    }
    m.storyChoicesDone[choiceKey] = opt.label || true;
    if (opt.rewardMat && opt.rewardQty) {
      if (!m.mats) m.mats = {};
      m.mats[opt.rewardMat] = (m.mats[opt.rewardMat] || 0) + opt.rewardQty;
    }
    if (opt.rewardSeals) {
      m.seals = (m.seals || 0) + opt.rewardSeals;
    }
    if (opt.rewardStarEssence) {
      m.starEssence = (m.starEssence || 0) + opt.rewardStarEssence;
    }
    this.save();
    return { claimed: true, already: false };
  },

  getUnlockedModes() {
    var m = this.meta || {};
    var st = m.stats || {};
    var eps = m.epStars || {};
    var wins = st.wins || 0;
    var vet = (wins >= 4) || Boolean(eps.ch1_e4 > 0) || Boolean(m.towerFloor > 1) || Boolean(m.arenaPts > 0);
    var e1 = vet || Boolean(eps.ch1_e1 > 0) || (wins >= 1);
    var e2 = vet || Boolean(eps.ch1_e2 > 0) || (wins >= 2);
    var e4 = vet;
    return {
      story: true,
      roster: true,
      base: e1,
      quests: e1,
      daily: e2,
      shop: e2,
      adventures: e4,
      tower: e4,
      arena: e4,
      challenges: e4,
      raid: e4,
      rift: e4
    };
  },

  getCitadelTrophyBonuses() {
    var list = (FCL.CONFIG && FCL.CONFIG.CITADEL_BOSS_TROPHIES) || [];
    var m = this.meta || {};
    var epStars = m.epStars || {};
    var sn = m.starsNorm || {};
    var sh = m.starsHard || {};
    var heroes = m.heroes || {};
    var out = { count: 0, atkPct: 0, hpPct: 0, critAdd: 0, reactPct: 0, furyAdd: 0, allPct: 0, unlocked: {} };
    list.forEach(function(tr) {
      var has = Boolean(
        (epStars[tr.epId] && epStars[tr.epId] > 0) ||
        (sn[tr.epId] && sn[tr.epId] > 0) ||
        (sh[tr.epId] && sh[tr.epId] > 0) ||
        (heroes[tr.heroId] && heroes[tr.heroId].unlocked)
      );
      if (has) {
        out.count++;
        out.unlocked[tr.id] = true;
        if (tr.stat && typeof out[tr.stat] === 'number') out[tr.stat] += tr.val;
      }
    });
    return out;
  },

  calcHeroStats(id) {
    var cfg = this.getHeroCfg(id);
    var st = this.getHeroState(id);
    var rawLv = st ? st.lv : 1;
    var lv = (st && st.unlocked) ? this.getEffectiveHeroLevel(id) : rawLv;
    var isResonated = Boolean(st && st.unlocked && lv > rawLv);
    var stars = st ? st.stars : 1;
    var lvMult = 1 + (lv - 1) * 0.14;
    var starMult = 1 + (stars - 1) * 0.18;
    var tb = this.getCitadelTrophyBonuses ? this.getCitadelTrophyBonuses() : { atkPct: 0, hpPct: 0, critAdd: 0 };
    var allB = (tb.allPct || 0);
    var forgeMult = 1 + (this.meta.base.forge || 0) * 0.08 + (tb.atkPct || 0) + allB;
    var bastMult = 1 + (this.meta.base.bastion || 0) * 0.10 + (tb.hpPct || 0) + allB;
    var hp = Math.round(cfg.baseHp * lvMult * starMult * bastMult);
    var atk = Math.round(cfg.baseAtk * lvMult * starMult * forgeMult);
    var def = Math.round(cfg.baseDef * lvMult * starMult * (1 + allB));
    var relId = this.meta && this.meta.heroRelics ? this.meta.heroRelics[id] : null;
    var spd = Math.round(cfg.baseSpd + (stars - 1) * 3 + (relId === 'spark_pendulum' ? 14 : 0));
    var cm = this.getCollectionMastery();
    var critTot = Math.min(85, +(cfg.crit + (stars - 1) * 2 + cm.critBonus + (tb.critAdd || 0)).toFixed(1));
    var relLv = (relId && this.getRelicLevel) ? this.getRelicLevel(relId) : 0;
    if (relLv > 0) {
      var relEnhMult = 1 + relLv * 0.05;
      hp = Math.round(hp * relEnhMult);
      atk = Math.round(atk * relEnhMult);
      def = Math.round(def * relEnhMult);
      spd += Math.floor(relLv / 3);
    }
    var isMasterwork = Boolean(relId && this.isRelicMasterwork && this.isRelicMasterwork(relId));
    if (isMasterwork) {
      hp = Math.round(hp * 1.15);
      atk = Math.round(atk * 1.15);
      def = Math.round(def * 1.15);
      critTot = Math.min(85, +(critTot + 3.0).toFixed(1));
    }
    var power = Math.round(hp * 0.35 + atk * 3.2 + def * 2.1 + spd * 2.5);
    return { hp: hp, atk: atk, def: def, spd: spd, crit: critTot, power: power, effLv: lv, isResonated: isResonated, relicLv: relLv, isMasterwork: isMasterwork };
  },


  // v19.5.1 Balance: Honest Enemy Level curve aligned to Hero MAX_LEVEL=30 (Ch1-1 -> Lv.1-2, Ch2-3 -> Lv.7-8, Ch6-4 -> Lv.30)
  calcEnemyLevel(scale, isBoss, waveIdx, isDummy) {
    if (isDummy) return 10;
    var sc = Number(scale || 1.0);
    var w = Math.min(2, Math.max(0, waveIdx || 0));
    var lv = Math.round((sc - 0.56) * 5.05 + (isBoss ? 1.5 : 0) + w * 0.45);
    return Math.max(1, Math.min(35, lv));
  },

  getBossBalance(bossId) {
    var map = {
      boss_lava:   { hp: 1.28, atk: 1.42 },
      boss_cryo:   { hp: 1.52, atk: 2.08 },
      boss_dragon: { hp: 1.58, atk: 2.18 },
      boss_void:   { hp: 1.68, atk: 2.28 },
      boss_prime:  { hp: 1.65, atk: 2.26 },
      boss_astral: { hp: 1.78, atk: 2.40 }
    };
    return (bossId && map[bossId]) ? map[bossId] : { hp: 1.0, atk: 1.0 };
  },

  calcMatchEnemySummary(matchCfg) {
    var waves = (matchCfg && matchCfg.waves) || [];
    var scale = (matchCfg && matchCfg.scale) || 1.0;
    var mut = matchCfg && matchCfg.mutator;
    var bossRush = Boolean(mut === 'boss_rush');
    var isRaid = Boolean(matchCfg && matchCfg.mode === 'raid');
    var isPrologue = Boolean(matchCfg && matchCfg.isPrologue);
    var isDummyCfg = Boolean(matchCfg && (matchCfg.mode === 'dummy' || matchCfg.isDummy));
    var pactArr = (!isDummyCfg && !isPrologue && matchCfg && Array.isArray(matchCfg.pactSeals)) ? matchCfg.pactSeals : [];
    var pactCnt = pactArr.length;
    var pactHpMult = 1 + pactCnt * 0.10;
    var pactAtkMult = 1 + pactCnt * 0.12;
    var hasPactHaste = pactArr.indexOf('pact_haste') !== -1;
    var hasPactPierce = pactArr.indexOf('pact_pierce') !== -1;
    var dOrd = matchCfg && matchCfg.dailyOrderId;
    var dHpMul = (dOrd === 'day_frost_rift') ? 1.15 : 1.0;
    var dAtkMul = (dOrd === 'day_inferno') ? 1.15 : 1.0;
    var wavePows = [];
    var totalEnemies = 0;
    var unitMap = {};
    var classWeights = { might: 0, tech: 0, spirit: 0, agility: 0, steel: 0 };
    var bossCls = null;

    waves.forEach(function(w, wIdx) {
      var wp = 0;
      (w || []).forEach(function(eid) {
        var tpl = FCL.CONFIG.ENEMIES[eid] || FCL.CONFIG.ENEMIES.goblin;
        var isLiveFoe = Boolean(!tpl.isDummy && !isPrologue);
        var bBal = (tpl.isBoss && !isRaid && isLiveFoe) ? FCL.STATE.getBossBalance(tpl.id) : { hp: 1.0, atk: 1.0 };
        var hardAtkMult = (matchCfg && matchCfg.hard && tpl.isBoss) ? 1.14 : 1.0;
        var hp = (isRaid && tpl.isBoss && matchCfg.raidPhaseHp)
          ? Math.max(4500, Math.round(matchCfg.raidPhaseHp * pactHpMult))
          : Math.round(tpl.hp * scale * bBal.hp * pactHpMult * dHpMul);
        var mythAtkB = (matchCfg && matchCfg.towerFloor >= 26) ? 1.55 : ((matchCfg && matchCfg.towerFloor >= 21) ? 1.24 : 1.0);
        var atkMult = bBal.atk * (isLiveFoe ? 1.12 : 1.0) * mythAtkB * pactAtkMult * hardAtkMult * dAtkMul * (bossRush ? 1.15 : (mut === 'tower_overheat' ? 1.10 : 1.0));
        var atk = Math.round(tpl.atk * scale * atkMult);
        var def = Math.round(tpl.def * (0.75 + scale * 0.25) * (mut === 'tower_break' && !tpl.isBoss ? 1.12 : 1.0));
        var baseSpd = tpl.spd + ((matchCfg && matchCfg.towerFloor >= 26) ? 28 : ((matchCfg && matchCfg.towerFloor >= 21) ? 16 : 0)) + (mut === 'tower_haste' ? 25 : 0);
        var spd = Math.round(baseSpd * (hasPactHaste ? 1.30 : 1.0) * (dOrd === 'day_overclock' ? 1.18 : 1.0));
        // Honest tactical weight: bosses have Phase 2 enrage, AoE specials, parts & arena scars
        var kitWeight = tpl.isBoss ? 0.72 : 0.60;
        var pow = Math.round((hp * 0.35 + atk * 3.2 + def * 2.1 + spd * 2.5) * kitWeight);
        wp += pow;
        totalEnemies++;
        if (tpl.isBoss) bossCls = tpl.cls;
        if (classWeights[tpl.cls] !== undefined) {
          classWeights[tpl.cls] += tpl.isBoss ? 2.5 : 1.0;
        }
        var lvNow = FCL.STATE.calcEnemyLevel(scale, tpl.isBoss, wIdx, tpl.isDummy);
        if (!unitMap[tpl.id]) {
          unitMap[tpl.id] = {
            id: tpl.id, name: tpl.name, asset: tpl.asset, cls: tpl.cls,
            isBoss: Boolean(tpl.isBoss), count: 0, baseHp: tpl.hp, lv: lvNow
          };
        }
        unitMap[tpl.id].count++;
        if (lvNow > unitMap[tpl.id].lv) unitMap[tpl.id].lv = lvNow;
      });
      wavePows.push(wp);
    });

    var maxW = wavePows.length ? Math.max.apply(null, wavePows) : 0;
    var totW = wavePows.reduce(function(a, b) { return a + b; }, 0);
    var dangerMult = (matchCfg && matchCfg.noHeal ? 1.18 : 1.0) * (hasPactPierce ? 1.08 : 1.0);
    var enemyPower = Math.round((maxW + (totW - maxW) * 0.22) * dangerMult);

    var units = Object.keys(unitMap).map(function(k) { return unitMap[k]; }).sort(function(a, b) {
      if (a.isBoss !== b.isBoss) return a.isBoss ? -1 : 1;
      return b.baseHp - a.baseHp;
    });

    var maxEnemyLv = units.reduce(function(mx, u) { return Math.max(mx, u.lv || 1); }, 1);
    return {
      enemyPower: enemyPower,
      waveCount: waves.length,
      totalEnemies: totalEnemies,
      units: units,
      classWeights: classWeights,
      bossCls: bossCls,
      maxEnemyLv: maxEnemyLv
    };
  },

  getHeroMatchup(heroCls, summary) {
    if (!summary || !heroCls) return 0;
    var cH = FCL.CONFIG.CLASSES[heroCls];
    if (!cH) return 0;
    var adv = 0, dis = 0;
    Object.keys(summary.classWeights || {}).forEach(function(eCls) {
      var w = summary.classWeights[eCls] || 0;
      if (!w) return;
      var cE = FCL.CONFIG.CLASSES[eCls];
      if (cH.beats === eCls) adv += w;
      if (cE && cE.beats === heroCls) dis += w;
    });
    if (adv > dis + 0.25) return 1;
    if (dis > adv + 0.25) return -1;
    return 0;
  },

  autoPickSquad(matchCfg) {
    var allowed = (matchCfg && matchCfg.allowedCls) || null;
    var summary = this.calcMatchEnemySummary(matchCfg);
    var self = this;
    var cands = FCL.CONFIG.HEROES.filter(function(h) {
      var st = self.getHeroState(h.id);
      return st && st.unlocked && (!allowed || allowed.indexOf(h.cls) !== -1);
    }).map(function(h) {
      var p = self.calcHeroStats(h.id).power;
      var mu = self.getHeroMatchup(h.cls, summary);
      var mult = mu > 0 ? 1.24 : (mu < 0 ? 0.86 : 1.0);
      return { id: h.id, score: p * mult };
    });
    cands.sort(function(a, b) { return b.score - a.score; });
    return cands.slice(0, 4).map(function(x) { return x.id; });
  },

  calcSquadPower(ids) {
    var self = this;
    var list = ids || this.meta.squad || [];
    var basePow = list.reduce(function(sum, id) { return sum + self.calcHeroStats(id).power; }, 0);
    var tacBonus = 0;
    if (this.meta && this.meta.activeOrder) tacBonus += 0.04;
    if (this.getActiveSynergies && list && list.length) {
      var syns = this.getActiveSynergies(list) || [];
      tacBonus += Math.min(0.12, syns.length * 0.04);
    }
    if (this.getEquippedCardsList) {
      var eqC = this.getEquippedCardsList() || [];
      var lvSum = eqC.reduce(function(a, c) { return a + (c.lv || 1); }, 0);
      tacBonus += Math.min(0.14, lvSum * 0.015);
    }
    return Math.round(basePow * (1 + tacBonus));
  },

  getLevelUpCost(lv) {
    return Math.round(90 + (lv - 1) * 55 + Math.pow(lv - 1, 1.35) * 18);
  },

  getSkillUpCost(skLv) {
    return { gold: 140 + (skLv - 1) * 140, matQty: 1 + skLv };
  },

  getUpgradeableSkillIndices(heroId) {
    var out = [];
    var cfg = this.getHeroCfg(heroId);
    var st = this.getHeroState(heroId);
    if (!cfg || !st || !st.unlocked || !cfg.skills) return out;
    var m = this.meta || {};
    var gold = m.gold || 0;
    var matsBag = m.mats || {};
    for (var i = 0; i < cfg.skills.length; i++) {
      var sk = cfg.skills[i];
      if (!sk) continue;
      if (sk.unlockStar && !sk.timedRing && sk.unlockStar !== 3 && st.stars < sk.unlockStar) continue;
      var curLv = (st.skills && st.skills[i]) || 1;
      if (curLv >= FCL.CONFIG.MAX_SKILL_LV) continue;
      var cost = this.getSkillUpCost(curLv);
      if (gold < cost.gold) continue;
      var reqMats = sk.mats || ['ingot'];
      var okM = true;
      for (var mi = 0; mi < reqMats.length; mi++) {
        if ((matsBag[reqMats[mi]] || 0) < cost.matQty) { okM = false; break; }
      }
      if (okM) out.push(i);
    }
    return out;
  },

  getHeroXpNeed(lv) {
    return Math.round(90 + (lv - 1) * 52 + Math.pow(lv - 1, 1.25) * 12);
  },

  grantHeroBattleXp(heroIds, xpAmt) {
    var self = this;
    var results = [];
    (heroIds || []).forEach(function(id) {
      var st = self.getHeroState(id);
      var cfg = self.getHeroCfg(id);
      if (!st || !st.unlocked) return;
      st.xp = st.xp || 0;
      var oldLv = st.lv;
      var gained = Math.max(25, Math.round(xpAmt));
      if (st.lv < FCL.CONFIG.MAX_LEVEL) {
        st.xp += gained;
        var need = self.getHeroXpNeed(st.lv);
        while (st.lv < FCL.CONFIG.MAX_LEVEL && st.xp >= need) {
          st.xp -= need;
          st.lv++;
          need = self.getHeroXpNeed(st.lv);
        }
        if (st.lv >= FCL.CONFIG.MAX_LEVEL) st.xp = 0;
      }
      results.push({
        id: id, name: cfg.name, asset: cfg.asset,
        oldLv: oldLv, newLv: st.lv, gained: gained,
        xp: st.xp, need: self.getHeroXpNeed(st.lv),
        leveledUp: st.lv > oldLv
      });
    });
    return results;
  },

  levelUpHeroMulti(id, maxSteps) {
    var done = 0;
    for (var i = 0; i < (maxSteps || 5); i++) {
      if (this.levelUpHero(id)) done++;
      else break;
    }
    return done;
  },

  getApexSealsStatus() {
    var m = this.meta || {};
    var sn = m.starsNorm || {};
    var sh = m.starsHard || {};
    var st = m.stats || {};
    function cleared(epId, statKey) {
      return Boolean((sn[epId] || 0) > 0 || (sh[epId] || 0) > 0 || (st[statKey] || 0) > 0);
    }
    var flame = cleared('ch1_e4', 'ch1Clear');
    var frost = cleared('ch2_e4', 'ch2Clear');
    var storm = cleared('ch3_e4', 'ch3Clear');
    var earth = cleared('ch4_e4', 'ch4Clear');
    var cnt = (flame ? 1 : 0) + (frost ? 1 : 0) + (storm ? 1 : 0) + (earth ? 1 : 0);
    return { flame: flame, frost: frost, storm: storm, earth: earth, count: cnt, allReady: cnt >= 4 };
  },

  isHeroStoryUnlocked(id) {
    var cfg = this.getHeroCfg(id);
    if (!cfg) return true;
    if (cfg.isApex) return this.getApexSealsStatus().allReady;
    if (!cfg.storyLockEp) return true;
    var m = this.meta || {};
    var sn = m.starsNorm || {};
    var sh = m.starsHard || {};
    if ((sn[cfg.storyLockEp] || 0) > 0 || (sh[cfg.storyLockEp] || 0) > 0) return true;
    var st = m.stats || {};
    var epMap = { ch1_e4: 'ch1Clear', ch2_e4: 'ch2Clear', ch3_e4: 'ch3Clear', ch4_e4: 'ch4Clear', ch5_e4: 'ch5Clear', ch6_e4: 'ch6Clear' };
    var sk = epMap[cfg.storyLockEp];
    return Boolean(sk && (st[sk] || 0) > 0);
  },

  canUnlockHero(id) {
    var cfg = this.getHeroCfg(id);
    var st = this.getHeroState(id);
    if (!cfg || !st || st.unlocked) return false;
    var need = cfg.unlockShards || 30;
    return (st.shards || 0) >= need && this.isHeroStoryUnlocked(id);
  },

  recruitHeroByPoints(id) {
    // v20.0.3: Disabled cheap 30-seal instant hero buyout — heroes are earned via shards, packs & campaign milestones!
    return false;
  },

  levelUpHero(id) {
    var st = this.getHeroState(id);
    if (!st || !st.unlocked || st.lv >= FCL.CONFIG.MAX_LEVEL) return false;
    var cost = this.getLevelUpCost(st.lv);
    if (this.meta.sparks < cost) return false;
    this.meta.sparks -= cost;
    st.lv++;
    this.meta.stats.upgrades = (this.meta.stats.upgrades || 0) + 1;
    this.addPlayerXp(35);
    this.save();
    return true;
  },

  unlockOrStarUpHero(id) {
    var cfg = this.getHeroCfg(id);
    var st = this.getHeroState(id);
    if (!st) return false;
    if (!st.unlocked) {
      var need = cfg.unlockShards || 30;
      if (!this.isHeroStoryUnlocked(id)) return false;
      if (st.shards < need) return false;
      st.shards -= need;
      st.unlocked = true;
      st.stars = cfg.startStars || 2;
      st.lv = Math.max(st.lv, 3);
      if (this.meta.squad.length < 4 && this.meta.squad.indexOf(id) === -1) {
        this.meta.squad.push(id);
      }
      this.meta.stats.upgrades = (this.meta.stats.upgrades || 0) + 1;
      this.addPlayerXp(80);
      this.save();
      return 'unlocked';
    }
    if (st.stars >= FCL.CONFIG.MAX_STARS) return false;
    var nextNeed = FCL.CONFIG.STAR_SHARDS[st.stars + 1] || 50;
    if (st.shards < nextNeed) return false;
    st.shards -= nextNeed;
    st.stars++;
    this.meta.stats.upgrades = (this.meta.stats.upgrades || 0) + 1;
    this.addPlayerXp(95);
    this.save();
    return 'starred';
  },

  upgradeSkill(heroId, slotIdx) {
    var cfg = this.getHeroCfg(heroId);
    var st = this.getHeroState(heroId);
    if (!st || !st.unlocked) return false;
    var sk = cfg.skills[slotIdx];
    if (!sk) return false;
    if (sk.unlockStar && st.stars < sk.unlockStar) return false;
    var curLv = st.skills[slotIdx] || 1;
    if (curLv >= FCL.CONFIG.MAX_SKILL_LV) return false;
    var cost = this.getSkillUpCost(curLv);
    if (this.meta.gold < cost.gold) return false;
    var mats = sk.mats || ['ingot'];
    for (var i = 0; i < mats.length; i++) {
      if ((this.meta.mats[mats[i]] || 0) < cost.matQty) return false;
    }
    this.meta.gold -= cost.gold;
    for (var j = 0; j < mats.length; j++) {
      this.meta.mats[mats[j]] -= cost.matQty;
    }
    st.skills[slotIdx] = curLv + 1;
    this.meta.stats.upgrades = (this.meta.stats.upgrades || 0) + 1;
    this.addPlayerXp(45);
    this.save();
    return true;
  },

  addPlayerXp(amt) {
    var maxLv = (FCL.CONFIG && FCL.CONFIG.MAX_LEVEL) || 30;
    if ((this.meta.playerLv || 1) >= maxLv) {
      this.meta.playerLv = maxLv;
      this.meta.playerXp = (this.meta.playerXp || 0) + amt;
      var overNeed = this.playerXpNeeded();
      while (this.meta.playerXp >= overNeed) {
        this.meta.playerXp -= overNeed;
        this.meta.gold += 150;
      }
      return;
    }
    this.meta.playerXp = (this.meta.playerXp || 0) + amt;
    var need = this.playerXpNeeded();
    while (this.meta.playerLv < maxLv && this.meta.playerXp >= need) {
      this.meta.playerXp -= need;
      this.meta.playerLv++;
      this.meta.gold += 150;
      this.meta.seals += 10;
      need = this.playerXpNeeded();
    }
    if (this.meta.playerLv >= maxLv) {
      this.meta.playerLv = maxLv;
      this.meta.playerXp = Math.min(this.meta.playerXp, this.playerXpNeeded() - 1);
    }
  },

  playerXpNeeded() {
    return 180 + (this.meta.playerLv - 1) * 90;
  },

  isChapterUnlocked(chIdx) {
    if (chIdx <= 0) return true;
    var prev = FCL.CONFIG.CHAPTERS[chIdx - 1];
    if (!prev) return false;
    var lastEp = prev.episodes[prev.episodes.length - 1];
    return (this.meta.starsNorm[lastEp.id] || 0) > 0;
  },

  isChapterHardUnlocked(chIdx) {
    if (!this.isChapterUnlocked(chIdx)) return false;
    var ch = FCL.CONFIG.CHAPTERS[chIdx];
    if (!ch || !ch.episodes || !ch.episodes.length) return false;
    var bossEp = ch.episodes[ch.episodes.length - 1];
    return (this.meta.starsNorm[bossEp.id] || 0) > 0;
  },

  isEpisodeUnlocked(chIdx, epIdx, hard) {
    if (!this.isChapterUnlocked(chIdx)) return false;
    var ch = FCL.CONFIG.CHAPTERS[chIdx];
    if (!ch || !ch.episodes || !ch.episodes[epIdx]) return false;
    if (hard) {
      // Hard mode unlocks ONLY after clearing the chapter's Normal boss, then sequentially!
      if (!this.isChapterHardUnlocked(chIdx)) return false;
      if (epIdx <= 0) return true;
      var prevHardEp = ch.episodes[epIdx - 1];
      return (this.meta.starsHard[prevHardEp.id] || 0) > 0;
    }
    if (epIdx <= 0) return true;
    var prevEp = ch.episodes[epIdx - 1];
    return (this.meta.starsNorm[prevEp.id] || 0) > 0;
  },

  getChapterStars(chIdx) {
    var ch = FCL.CONFIG.CHAPTERS[chIdx];
    var got = 0;
    var max = ch.episodes.length * 6; // 3 normal + 3 hard
    var self = this;
    ch.episodes.forEach(function(ep) {
      got += (self.meta.starsNorm[ep.id] || 0) + (self.meta.starsHard[ep.id] || 0);
    });
    return { got: got, max: max };
  },

  getTotalStars() {
    var sum = 0;
    var self = this;
    FCL.CONFIG.CHAPTERS.forEach(function(ch, idx) {
      sum += self.getChapterStars(idx).got;
    });
    return sum;
  },

  getStoryStars() {
    var total = 0, got = 0;
    var self = this;
    FCL.CONFIG.CHAPTERS.forEach(function(ch, idx) {
      var s = self.getChapterStars(idx);
      got += s.got;
      total += s.max;
    });
    return { got: got, max: total };
  },

  recordBattleMetrics(res) {
    if (!res || !res.stats) return;
    if (!this.meta.records || typeof this.meta.records !== 'object') {
      this.meta.records = { maxHit: 0, maxCombo: 0, totalParries: 0, totalDuos: 0, totalOrbs: 0 };
    }
    var rec = this.meta.records;
    var bs = res.stats;
    if ((bs.maxHit || 0) > (rec.maxHit || 0)) rec.maxHit = Math.round(bs.maxHit);
    if ((bs.maxCombo || 0) > (rec.maxCombo || 0)) rec.maxCombo = bs.maxCombo;
    rec.totalParries = (rec.totalParries || 0) + (bs.parries || 0);
    rec.totalDuos = (rec.totalDuos || 0) + (bs.duosUsed || 0);
    rec.totalOrbs = (rec.totalOrbs || 0) + (bs.orbsCollected || 0);
    this.save();
  },

  getTrophyProgress(tr) {
    var m = this.meta;
    var rec = m.records || {};
    var st = m.stats || {};
    if (tr.stat === 'ch5Clear') return (st.ch5Clear || ((m.starsNorm && m.starsNorm.ch5_e4 > 0) ? 1 : 0));
    if (tr.stat === 'ch6Clear') return (st.ch6Clear || ((m.starsNorm && m.starsNorm.ch6_e4 > 0) ? 1 : 0));
    if (tr.stat === 'towerBest') return m.towerBest || 0;
    if (tr.stat === 'raidChests') return st.raidChests || 0;
    if (tr.stat === 'arenaPts') return m.arenaPts || 0;
    if (tr.stat === 'totalParries') return rec.totalParries || 0;
    if (tr.stat === 'relicsOwned') return Object.keys(m.relicsOwned || {}).length;
    if (tr.stat === 'collStars') return this.getCollectionMastery().totalStars;
    if (tr.stat === 'nukeFeat') {
      if ((rec.totalDuos || 0) >= 10) return tr.goal;
      return rec.maxHit || 0;
    }
    return 0;
  },

  getReadyTrophyCount() {
    var self = this;
    var claimed = this.meta.trophiesClaimed || {};
    var cnt = 0;
    (FCL.CONFIG.HALL_TROPHIES || []).forEach(function(tr) {
      if (!claimed[tr.id] && self.getTrophyProgress(tr) >= tr.goal) cnt++;
    });
    return cnt;
  },

  claimTrophy(trId) {
    var tr = (FCL.CONFIG.HALL_TROPHIES || []).find(function(t) { return t.id === trId; });
    if (!tr) return null;
    if (!this.meta.trophiesClaimed || typeof this.meta.trophiesClaimed !== 'object') this.meta.trophiesClaimed = {};
    if (!this.meta.activeOrder || !(FCL.CONFIG.EMPIRE_ORDERS || []).some(function(o){ return o.id === this.meta.activeOrder; }.bind(this))) this.meta.activeOrder = 'anvil';
    if (!this.meta.cardsOwned || typeof this.meta.cardsOwned !== 'object') {
      this.meta.cardsOwned = {
        card_cryo_anvil:  { lv: 1, qty: 0 },
        card_titan_horn:  { lv: 1, qty: 0 },
        card_ether_blade: { lv: 1, qty: 0 },
        card_compass:     { lv: 1, qty: 0 }
      };
    }
    if (!this.meta.cardsEquipped || typeof this.meta.cardsEquipped !== 'object') {
      this.meta.cardsEquipped = {
        hero: 'card_cryo_anvil',
        buff: 'card_titan_horn',
        gear: 'card_ether_blade',
        perk: 'card_compass'
      };
    }
    if (this.meta.trophiesClaimed[tr.id]) return null;
    if (this.getTrophyProgress(tr) < tr.goal) return null;
    this.meta.trophiesClaimed[tr.id] = true;
    this.meta.gold += (tr.gold || 0);
    this.meta.sparks += (tr.sparks || 0);
    this.meta.seals += (tr.seals || 0);
    if (tr.shardHero && tr.shardQty) this.addShards(tr.shardHero, tr.shardQty);
    if (!this.meta.activeTitle) this.meta.activeTitle = tr.id;
    this.save();
    return tr;
  },

  equipTitle(trId) {
    var claimed = this.meta.trophiesClaimed || {};
    if (!trId || !claimed[trId]) {
      this.meta.activeTitle = null;
      this.save();
      return null;
    }
    this.meta.activeTitle = (this.meta.activeTitle === trId) ? null : trId;
    this.save();
    return this.getActiveBanner();
  },

  getActiveBanner() {
    var id = this.meta && this.meta.activeTitle;
    if (!id || !(this.meta.trophiesClaimed && this.meta.trophiesClaimed[id])) return null;
    return (FCL.CONFIG.HALL_TROPHIES || []).find(function(t) { return t.id === id; }) || null;
  },

  getActiveOrder() {
    var list = FCL.CONFIG.EMPIRE_ORDERS || [];
    var id = (this.meta && this.meta.activeOrder) || 'anvil';
    return list.find(function(o) { return o.id === id; }) || list[0] || null;
  },

  setActiveOrder(orderId) {
    var list = FCL.CONFIG.EMPIRE_ORDERS || [];
    var found = list.find(function(o) { return o.id === orderId; });
    if (!found) return null;
    this.meta.activeOrder = found.id;
    this.save();
    return found;
  },

  getCardCfg(cardId) {
    return (FCL.CONFIG.FORGE_CARDS || []).find(function(c) { return c.id === cardId; }) || null;
  },

  getEquippedCardLv(cardId) {
    var m = this.meta;
    if (!m || !m.cardsEquipped || !m.cardsOwned) return 0;
    var cfg = this.getCardCfg(cardId);
    if (!cfg) return 0;
    if (m.cardsEquipped[cfg.cat] !== cardId) return 0;
    var st = m.cardsOwned[cardId];
    return st ? (st.lv || 1) : 0;
  },

  getEquippedCardsList() {
    var m = this.meta || {};
    var eq = m.cardsEquipped || {};
    var ow = m.cardsOwned || {};
    var out = [];
    (FCL.CONFIG.CARD_CATS || []).forEach(function(cat) {
      var cid = eq[cat.id];
      if (cid && ow[cid]) {
        var cfg = this.getCardCfg(cid);
        if (cfg) out.push({ cfg: cfg, lv: ow[cid].lv || 1, qty: ow[cid].qty || 0 });
      }
    }.bind(this));
    return out;
  },

  getLuck(squadIds) {
    var m = this.meta || {};
    var luck = 10;
    luck += ((m.base && m.base.spire) || 0) * 4;
    var ord = this.getActiveOrder();
    if (ord && ord.luckBonus) luck += ord.luckBonus;
    var sq = squadIds || m.squad || [];
    for (var i = 0; i < sq.length; i++) {
      var hs = m.heroes && m.heroes[sq[i]];
      if (hs && hs.unlocked) luck += (hs.stars || 1) * 2;
    }
    var compLv = this.getEquippedCardLv('card_compass');
    if (compLv > 0) luck += 14 + (compLv - 1) * 4;
    return luck;
  },

  getLuckRates(luckVal) {
    var L = (typeof luckVal === 'number') ? luckVal : this.getLuck();
    var legPct = Math.min(34, Math.round(7 + L * 0.28));
    var epicPct = Math.min(44, Math.round(25 + L * 0.20));
    var rarePct = Math.max(22, 100 - legPct - epicPct);
    var dblPct = Math.min(45, Math.round(8 + L * 0.42));
    var critBonus = Math.min(15, Math.floor(L / 6));
    var lootBonusPct = Math.min(40, Math.floor(L * 0.35));
    var compLv = this.getEquippedCardLv('card_compass');
    if (compLv > 0) lootBonusPct += 18 + (compLv - 1) * 4;
    return {
      luck: L,
      rarePct: rarePct,
      epicPct: epicPct,
      legPct: legPct,
      dblPct: dblPct,
      critBonus: critBonus,
      lootBonusPct: lootBonusPct
    };
  },

  equipCard(cardId) {
    var m = this.meta;
    var cfg = this.getCardCfg(cardId);
    if (!cfg || !m.cardsOwned || !m.cardsOwned[cardId]) return false;
    m.cardsEquipped[cfg.cat] = cardId;
    this.save();
    return true;
  },

  upgradeCard(cardId) {
    var m = this.meta;
    var cfg = this.getCardCfg(cardId);
    var st = m.cardsOwned && m.cardsOwned[cardId];
    if (!cfg || !st) return { ok: false, msg: 'Карта не открыта' };
    var lv = st.lv || 1;
    if (lv >= 5) return { ok: false, msg: 'Максимальный уровень!' };
    var rarCfg = FCL.CONFIG.CARD_RARITIES[cfg.rar] || FCL.CONFIG.CARD_RARITIES.rare;
    var needDupe = rarCfg.dupes[lv] || 2;
    var goldCost = (lv * 160) + (cfg.rar === 'legendary' ? 200 : (cfg.rar === 'epic' ? 100 : 0));
    if ((st.qty || 0) < needDupe) return { ok: false, msg: 'Нужно дубликатов: ' + needDupe };
    if (m.gold < goldCost) return { ok: false, msg: 'Не хватает золота (' + goldCost + ')' };
    m.gold -= goldCost;
    st.qty -= needDupe;
    st.lv = lv + 1;
    this.save();
    return { ok: true, lv: st.lv, cfg: cfg };
  },

  rollCardDrop(count, freeSource) {
    var m = this.meta;
    var n = count || 1;
    var rates = this.getLuckRates();
    var all = FCL.CONFIG.FORGE_CARDS || [];
    var byRar = { rare: [], epic: [], legendary: [] };
    all.forEach(function(c) { if (byRar[c.rar]) byRar[c.rar].push(c); });
    var drops = [];
    for (var i = 0; i < n; i++) {
      var roll = Math.random() * 100;
      var rar = (roll < rates.legPct) ? 'legendary' : (roll < rates.legPct + rates.epicPct ? 'epic' : 'rare');
      var pool = byRar[rar].length ? byRar[rar] : all;
      var pick = pool[Math.floor(Math.random() * pool.length)];
      var isDouble = (Math.random() * 100) < rates.dblPct;
      var addAmt = isDouble ? 2 : 1;
      var isNew = !m.cardsOwned[pick.id];
      var refund = 0;
      if (isNew) {
        m.cardsOwned[pick.id] = { lv: 1, qty: addAmt - 1 };
        if (!m.cardsEquipped[pick.cat]) m.cardsEquipped[pick.cat] = pick.id;
      } else if ((m.cardsOwned[pick.id].lv || 1) >= 5) {
        var rCfg = FCL.CONFIG.CARD_RARITIES[pick.rar] || FCL.CONFIG.CARD_RARITIES.rare;
        refund = (rCfg.goldRefund || 120) * addAmt;
        m.gold += refund;
      } else {
        m.cardsOwned[pick.id].qty = (m.cardsOwned[pick.id].qty || 0) + addAmt;
      }
      drops.push({ cfg: pick, qty: addAmt, isNew: isNew, isDouble: isDouble, refund: refund, luck: rates.luck });
    }
    if (!freeSource) this.save();
    return drops;
  },

  drawForgeCards(count) {
    var m = this.meta;
    var cost = (count >= 3) ? 650 : 250;
    if (m.gold < cost) return { ok: false, msg: 'Нужно ' + cost + ' золота!' };
    m.gold -= cost;
    var drops = this.rollCardDrop(count, false);
    return { ok: true, drops: drops, cost: cost };
  },

  getStoryPct() {
    var total = 0, got = 0;
    var self = this;
    FCL.CONFIG.CHAPTERS.forEach(function(ch, idx) {
      var s = self.getChapterStars(idx);
      got += s.got;
      total += s.max;
    });
    return total > 0 ? Math.round((got / total) * 100) : 0;
  },

  // Find Episodes dropping a specific Material OR Hero Shard (for the "НАЙТИ" feature!)
  findSourcesForMaterial(matId) {
    var res = [];
    var self = this;
    FCL.CONFIG.CHAPTERS.forEach(function(ch, ci) {
      ch.episodes.forEach(function(ep, ei) {
        if (ep.mats && ep.mats.indexOf(matId) !== -1) {
          res.push({
            chIdx: ci, epIdx: ei, hard: false,
            chTitle: ch.title, epName: ep.name, epNum: ep.num,
            unlocked: self.isEpisodeUnlocked(ci, ei, false)
          });
        }
      });
    });
    return res;
  },

  findSourcesForShard(heroId) {
    var res = [];
    var self = this;
    FCL.CONFIG.CHAPTERS.forEach(function(ch, ci) {
      ch.episodes.forEach(function(ep, ei) {
        if (ep.hardShard === heroId) {
          res.push({
            chIdx: ci, epIdx: ei, hard: true,
            chTitle: ch.title, epName: ep.name, epNum: ep.num,
            unlocked: self.isEpisodeUnlocked(ci, ei, true)
          });
        }
      });
    });
    if (heroId === 'aurelion_apex') {
      var lgNow = this.getArenaLeague ? this.getArenaLeague() : null;
      var goldOpen = Boolean(lgNow && (lgNow.minPts || 0) >= 380);
      res.unshift({
        isArenaWager: true,
        title: 'Арена • Ставка Чести ×2 (Золото+)',
        sub: goldOpen ? ('Победа по Ставке Чести: +' + this.getArenaWagerApexShards(lgNow) + ' оск. Аурелиона!') : 'Дойди до Золотой лиги (380+ очк.) и побеждай по Ставке Чести ×2 (+4..6 оск.)',
        unlocked: true
      });
    }
    return res;
  },

  canUseArenaWager() {
    return Boolean(this.meta && (this.meta.arenaStreak || 0) >= 2);
  },

  isArenaWagerOn() {
    return Boolean(this.canUseArenaWager() && this.meta && this.meta.arenaWager);
  },

  toggleArenaWager() {
    if (!this.canUseArenaWager()) {
      if (this.meta) this.meta.arenaWager = false;
      return false;
    }
    this.meta.arenaWager = !this.meta.arenaWager;
    this.save();
    return this.meta.arenaWager;
  },

  getArenaWagerApexShards(leagueObj) {
    var lg = leagueObj || this.getArenaLeague();
    if (!lg) return 0;
    if (lg.id === 'legend' || lg.id === 'prime') return 6;
    if (lg.id === 'gold' || lg.id === 'master') return 4;
    return 0;
  },

  getArenaLeague() {
    var pts = this.meta.arenaPts || 0;
    var list = FCL.CONFIG.ARENA_LEAGUES;
    var cur = list[0];
    for (var i = 0; i < list.length; i++) {
      if (pts >= list[i].minPts) cur = list[i];
    }
    return cur;
  },

  getQuestProgress(q) {
    if (q.stat === 'totalStars') return this.getTotalStars();
    if (q.stat === 'towerBest') return this.meta.towerBest || 0;
    if (q.stat === 'spireLv') return (this.meta.base && this.meta.base.spire) || 0;
    if (q.stat === 'arenaPts') return this.meta.arenaPts || 0;
    if (q.stat === 'collStars') return this.getCollectionMastery().totalStars;
    var chMap = { ch1Clear: 'ch1_e4', ch2Clear: 'ch2_e4', ch3Clear: 'ch3_e4', ch4Clear: 'ch4_e4', ch5Clear: 'ch5_e4', ch6Clear: 'ch6_e4' };
    if (chMap[q.stat]) {
      var epK = chMap[q.stat];
      var sn = this.meta.starsNorm || {}, sh = this.meta.starsHard || {};
      if ((sn[epK] || 0) > 0 || (sh[epK] || 0) > 0) return 1;
    }
    return (this.meta.stats && this.meta.stats[q.stat]) || 0;
  },

  getReadyQuestCount() {
    var self = this;
    var cnt = 0;
    FCL.CONFIG.QUESTS.forEach(function(q) {
      if (!self.meta.questsClaimed[q.id] && self.getQuestProgress(q) >= q.goal) cnt++;
    });
    return cnt;
  },

  getReadyRosterCount() {
    var self = this;
    var cnt = 0;
    FCL.CONFIG.HEROES.forEach(function(cfg) {
      var st = self.getHeroState(cfg.id);
      if (!st) return;
      if (!st.unlocked && self.canUnlockHero(cfg.id)) cnt++;
      else if (st.unlocked && st.stars < FCL.CONFIG.MAX_STARS && st.shards >= (FCL.CONFIG.STAR_SHARDS[st.stars + 1] || 50)) cnt++;
    });
    return cnt;
  },

  addTributeFromWin() {
    var mineMult = 1 + (this.meta.base.mine || 0) * 0.15;
    this.meta.tribute.wins = Math.min(8, (this.meta.tribute.wins || 0) + 1);
    this.meta.tribute.gold = Math.min(2500, (this.meta.tribute.gold || 0) + Math.round(75 * mineMult));
    this.meta.tribute.sparks = Math.min(2000, (this.meta.tribute.sparks || 0) + Math.round(60 * mineMult));
  },

  collectTribute() {
    var g = this.meta.tribute.gold || 0;
    var s = this.meta.tribute.sparks || 0;
    if (g <= 0 && s <= 0) return null;
    this.meta.gold += g;
    this.meta.sparks += s;
    this.meta.tribute = { wins: 0, gold: 0, sparks: 0 };
    this.save();
    return { gold: g, sparks: s };
  },

  getBaseUpgradeCost(bCfg, lv) {
    if (!bCfg) return 999999;
    return Math.round((bCfg.baseCost || 420) * Math.pow(2.05, Math.max(0, lv || 0)));
  },

  upgradeBaseBuilding(bid) {
    var bCfg = FCL.CONFIG.BASE_BUILDINGS.find(function(b) { return b.id === bid; });
    if (!bCfg) return false;
    var lv = this.meta.base[bid] || 0;
    if (lv >= bCfg.maxLv) return false;
    if (!this.meta.baseBlueprints) this.meta.baseBlueprints = { forge: 0, bastion: 0, mine: 0, spire: 0 };
    var bpCnt = this.meta.baseBlueprints[bid] || 0;
    if (bpCnt > 0) {
      this.meta.baseBlueprints[bid] = bpCnt - 1;
    } else {
      var cost = this.getBaseUpgradeCost(bCfg, lv);
      if (this.meta.gold < cost) return false;
      this.meta.gold -= cost;
    }
    this.meta.base[bid] = lv + 1;
    this.meta.stats.upgrades = (this.meta.stats.upgrades || 0) + 1;
    this.save();
    return true;
  },

  // v10.2.0 IMPERIAL PACKS (Heroes + Empire Blueprints + Forge Cards + Forge Materials!)
  drawImperialPack(packType) {
    var m = this.meta;
    if (!m.baseBlueprints) m.baseBlueprints = { forge: 0, bastion: 0, mine: 0, spire: 0 };
    var isGrand = (packType === 'grand' || packType === 5);
    var cost = isGrand ? 1200 : 500;
    if (m.gold < cost) return { ok: false, msg: 'Нужно ' + cost + ' золота!' };
    m.gold -= cost;

    var lr = this.getLuckRates();
    var self = this;
    var items = [];

    function getUnlockedBossPool() {
      var allBoss = ['lord_lava', 'cryo_colossus', 'ash_dragon', 'void_lord', 'prime_colossus', 'astral_architect'];
      return allBoss.filter(function(bid) { return self.isHeroStoryUnlocked(bid); });
    }

    function rollHeroCard(preferNewOrHigh) {
      var poolNew = ['vulcan', 'vector', 'selena', 'freya'];
      var poolBoss = getUnlockedBossPool();
      var poolLeg = poolBoss.length ? poolBoss : poolNew;
      var poolCore = ['bastion', 'ragnar', 'iskra', 'valkyrie', 'alchemist', 'goblin_pyro'];
      if (self.isHeroStoryUnlocked('seraphima') || (m.heroes && m.heroes.seraphima && m.heroes.seraphima.unlocked)) {
        poolCore.push('seraphima');
      }
      var r = Math.random() * 100;
      var rar = (r < lr.legPct + (preferNewOrHigh ? 10 : 0)) ? 'legendary' : (r < lr.legPct + lr.epicPct + (preferNewOrHigh ? 22 : 12) ? 'epic' : 'rare');
      var pickId = rar === 'legendary'
        ? poolLeg[Math.floor(Math.random() * poolLeg.length)]
        : (rar === 'epic' ? poolNew[Math.floor(Math.random() * poolNew.length)] : poolCore[Math.floor(Math.random() * poolCore.length)]);
      var hCfg = self.getHeroCfg(pickId) || FCL.CONFIG.HEROES[0];
      var hSt = self.getHeroState(hCfg.id);
      var isDbl = (Math.random() * 100) < lr.dblPct;
      var baseQty = (rar === 'legendary' || rar === 'epic') ? 3 : 2;
      var qty = baseQty + (isDbl ? (rar === 'rare' ? 1 : 2) : 0);
      var wasLocked = !hSt.unlocked;
      var unlockedNow = false;
      var storyBlocked = wasLocked && !self.isHeroStoryUnlocked(hCfg.id);
      hSt.shards = (hSt.shards || 0) + qty;
      var need = hCfg.unlockShards || 30;
      if (wasLocked && !storyBlocked && hSt.shards >= need) {
        hSt.shards -= need;
        hSt.unlocked = true;
        hSt.stars = Math.max(1, hCfg.startStars || 1);
        if (m.squad && m.squad.length < 4 && m.squad.indexOf(hCfg.id) === -1) m.squad.push(hCfg.id);
        unlockedNow = true;
      }
      return {
        kind: 'hero',
        rar: rar,
        isDouble: isDbl,
        badge: unlockedNow ? 'НОВЫЙ ГЕРОЙ!' : 'ОСКОЛКИ ГЕРОЯ',
        title: hCfg.name,
        sub: unlockedNow
          ? ('Призван в отряд! ' + hCfg.title)
          : (storyBlocked ? ('+' + qty + ' оск. • ' + (hCfg.storyLockLabel || 'Откроется в Сюжете')) : ('+' + qty + ' оск. (' + hSt.shards + '/' + need + ')')),
        art: FCL.CONFIG.ASSETS[hCfg.asset],
        isHeroSprite: true,
        heroId: hCfg.id
      };
    }

    function rollBlueprintCard() {
      var blds = FCL.CONFIG.BASE_BUILDINGS || [];
      var nonMax = blds.filter(function(b) { return (m.base[b.id] || 0) < b.maxLv; });
      var pickB = (nonMax.length ? nonMax : blds)[Math.floor(Math.random() * (nonMax.length ? nonMax.length : blds.length))];
      var isMaxed = (m.base[pickB.id] || 0) >= pickB.maxLv;
      var isDbl = (Math.random() * 100) < lr.dblPct;
      var amt = isDbl ? 2 : 1;
      var bpArtMap = { forge: 'ui_card_art_ember_heart', bastion: 'ui_card_art_aegis_shield', mine: 'ui_card_art_compass', spire: 'ui_card_art_void_crystal' };
      if (isMaxed) {
        var bonusG = 220 * amt;
        m.gold += bonusG;
        return {
          kind: 'blueprint', rar: 'epic', isDouble: isDbl,
          badge: 'ЧЕРТЁЖ ИМПЕРИИ',
          title: pickB.name,
          sub: 'Здание MAX → возврат +' + bonusG + ' золота!',
          art: FCL.CONFIG.ASSETS[bpArtMap[pickB.id] || 'ui_card_art_hammer']
        };
      }
      m.baseBlueprints[pickB.id] = (m.baseBlueprints[pickB.id] || 0) + amt;
      return {
        kind: 'blueprint', rar: isDbl ? 'epic' : 'rare', isDouble: isDbl,
        badge: 'ЧЕРТЁЖ ЦИТАДЕЛИ',
        title: pickB.name + ' ×' + amt,
        sub: 'Бесплатное возведение постройки в Цитадели!',
        art: FCL.CONFIG.ASSETS[bpArtMap[pickB.id] || 'ui_card_art_hammer']
      };
    }

    function rollDeckCard() {
      var dr = self.rollCardDrop(1, true)[0];
      var c = dr.cfg;
      var addN = dr.qty || 1;
      var dupWord = (addN === 1) ? 'дубль' : ((addN >= 2 && addN <= 4) ? 'дубля' : 'дублей');
      return {
        kind: 'deck', rar: c.rar || 'rare', isDouble: dr.isDouble,
        badge: dr.isNew ? 'НОВАЯ КАРТА' : 'КОЛОДА ГОРНА',
        title: c.name,
        sub: dr.refund ? ('МАКС → +' + dr.refund + ' золота') : (dr.isNew ? 'Добавлена в Колоду Горна!' : ('+' + addN + ' ' + dupWord + ' для уровня')),
        art: FCL.CONFIG.ASSETS[c.art || 'ui_card_art_hammer']
      };
    }

    function rollMatBundleCard(highTier) {
      var isDbl = (Math.random() * 100) < lr.dblPct;
      var mult = isDbl ? 2 : 1;
      if (highTier || Math.random() < 0.45) {
        var cAmt = 2 * mult, rAmt = 3 * mult, spAmt = 320 * mult;
        m.mats.core = (m.mats.core || 0) + cAmt;
        m.mats.rune = (m.mats.rune || 0) + rAmt;
        m.sparks = (m.sparks || 0) + spAmt;
        return {
          kind: 'mats', rar: 'epic', isDouble: isDbl,
          badge: 'КУЗНЯ ИМПЕРИИ',
          title: 'Ядра и Искры ×' + mult,
          sub: '+' + cAmt + ' Ядер, +' + rAmt + ' Рун, +' + spAmt + ' Искр',
          art: FCL.CONFIG.ASSETS.ui_card_art_soul_chalice
        };
      }
      var iAmt = 4 * mult, eAmt = 4 * mult, fAmt = 3 * mult;
      m.mats.ingot = (m.mats.ingot || 0) + iAmt;
      m.mats.ember = (m.mats.ember || 0) + eAmt;
      m.mats.frost = (m.mats.frost || 0) + fAmt;
      return {
        kind: 'mats', rar: 'rare', isDouble: isDbl,
        badge: 'РЕСУРСЫ КУЗНИ',
        title: 'Слитки и Стихии',
        sub: '+' + iAmt + ' Слитков, +' + eAmt + ' Угля, +' + fAmt + ' Кристаллов',
        art: FCL.CONFIG.ASSETS.ui_card_art_cryo_anvil
      };
    }

    // v16.26 Step 19: Prismatic Secret Mythic Roll (1.8% Small / 4.5% Grand + Soft Pity after 20 + Hard Guarantee @ 30!)
    function rollMythicCard(viaPity) {
      var mythicIds = ['chronos_zero', 'morra', 'hephaestion'];
      var lockedMythics = mythicIds.filter(function(mid) {
        var mst = self.getHeroState(mid);
        return mst && !mst.unlocked;
      });
      var poolM = lockedMythics.length ? lockedMythics : mythicIds;
      var pickM = poolM[Math.floor(Math.random() * poolM.length)];
      var mCfg = self.getHeroCfg(pickM);
      var mSt = self.getHeroState(mCfg.id);
      var wasLocked = !mSt.unlocked;
      var unlockedNow = false;
      var bonusEss = 0;
      if (wasLocked) {
        mSt.unlocked = true;
        mSt.stars = Math.max(3, mCfg.startStars || 3);
        mSt.lv = Math.max(mSt.lv || 1, Math.min(FCL.CONFIG.MAX_LEVEL, Math.max(3, m.playerLv || 1)));
        mSt.xp = 0;
        unlockedNow = true;
      } else {
        mSt.shards = (mSt.shards || 0) + 30;
        bonusEss = 2;
        m.starEssence = (m.starEssence || 0) + bonusEss;
      }
      return {
        kind: 'hero',
        rar: 'mythic',
        isMythicPull: true,
        isPity: Boolean(viaPity),
        isDouble: false,
        unlockedNow: unlockedNow,
        badge: unlockedNow ? (viaPity ? '★ ПРИЗМА-ГАРАНТ 40/40 ★' : '★ СЕКРЕТНЫЙ МИФИК! ★') : '★ ДУБЛЬ МИФИКА ★',
        title: mCfg.name,
        sub: unlockedNow
          ? ('ПРИЗВАН НА ★' + mSt.stars + '! ' + mCfg.title)
          : ('+30 осколков Мифика и +' + bonusEss + ' ★ Зв. Эссенции!'),
        art: FCL.CONFIG.ASSETS[mCfg.asset],
        isHeroSprite: true,
        heroId: mCfg.id,
        mythicCol: mCfg.mythicCol || '#4cf4ff',
        mythicCol2: mCfg.mythicCol2 || '#c468ff'
      };
    }

    m.mythicPity = (m.mythicPity || 0) + (isGrand ? 2 : 1);
    var softBoost = m.mythicPity > 26 ? (m.mythicPity - 26) * 0.45 : 0;
    var mythicChancePct = (isGrand ? 2.4 : 0.9) + softBoost;
    var mythicHardPity = (m.mythicPity >= 40);
    var mythicTriggered = mythicHardPity || ((Math.random() * 100) < mythicChancePct);
    var mythicHeroId = null;

    m.packPity = (m.packPity || 0) + (isGrand ? 2 : 1);
    var pityTriggered = (m.packPity >= 10);

    if (mythicTriggered) {
      m.mythicPity = 0;
      // Fair pity preservation: never eat 10/10 Legend pity when a Mythic lands on the same pull!
      if (pityTriggered) {
        m.packPity = 9;
        pityTriggered = false;
      }
      var mCard = rollMythicCard(mythicHardPity);
      mythicHeroId = mCard.heroId;
      items.push(mCard);
    } else if (pityTriggered) {
      m.packPity = 0;
      var pityPool = getUnlockedBossPool().concat(['vulcan', 'vector', 'selena', 'freya']);
      var pId = pityPool[Math.floor(Math.random() * pityPool.length)];
      var pCfg = this.getHeroCfg(pId) || FCL.CONFIG.HEROES[0];
      var pShards = 4;
      if (this.addShards) this.addShards(pCfg.id, pShards);
      items.push({
        kind: 'hero', rar: 'legendary', isDouble: false, isPity: true,
        badge: 'ГАРАНТ ЛЕГЕНДЫ!',
        title: pCfg.name + ' ×' + pShards,
        sub: 'Гарант 10/10! Осколки элитного героя',
        art: FCL.CONFIG.ASSETS[pCfg.asset],
        isHeroSprite: true,
        heroId: pCfg.id
      });
    } else {
      items.push(rollHeroCard(isGrand));
    }

    var starEssGot = 0;
    if (isGrand) {
      items.push(rollBlueprintCard());
      items.push(rollDeckCard());
      items.push(rollMatBundleCard(true));
      items.push(Math.random() < 0.55 ? rollHeroCard(true) : rollDeckCard());
      starEssGot = 1;
      m.starEssence = (m.starEssence || 0) + starEssGot;
    } else {
      items.push(Math.random() < 0.65 ? rollBlueprintCard() : rollDeckCard());
      items.push(Math.random() < 0.55 ? rollDeckCard() : rollMatBundleCard(false));
    }

    this.save();
    return { ok: true, packType: isGrand ? 'grand' : 'small', cost: cost, items: items, pity: m.packPity, pityTriggered: pityTriggered, mythicPity: m.mythicPity, mythicTriggered: mythicTriggered, mythicHeroId: mythicHeroId, starEssenceGot: starEssGot };
  },

  getShopOffers() {
    this.refreshDailyShop();
    return [
      { id: 'sh_valk',   title: 'Осколки Валькирии ×3',  ico: '', heroId: 'valkyrie',      qty: 3,  cur: 'gold',  cost: 360 },
      { id: 'sh_sera',   title: 'Осколки Серафимы ×3',   ico: '', heroId: 'seraphima',     qty: 3,  cur: 'gold',  cost: 360 },
      { id: 'sh_alch',   title: 'Осколки Алхимика ×3',   ico: '', heroId: 'alchemist',     qty: 3,  cur: 'gold',  cost: 380 },
      { id: 'sh_vulcan', title: 'Осколки Вулкана ×3',    ico: '', heroId: 'vulcan',        qty: 3,  cur: 'gold',  cost: 440 },
      { id: 'sh_vector', title: 'Осколки Вектора ×3',    ico: '', heroId: 'vector',        qty: 3,  cur: 'gold',  cost: 440 },
      { id: 'sh_selena', title: 'Осколки Селены ×3',     ico: '', heroId: 'selena',        qty: 3,  cur: 'gold',  cost: 440 },
      { id: 'sh_freya',  title: 'Осколки Фрейи ×3',      ico: '', heroId: 'freya',         qty: 3,  cur: 'gold',  cost: 440 },
      { id: 'sh_lava',   title: 'Осколки Лорда Лавы ×3', ico: '', heroId: 'lord_lava',     qty: 3,  cur: 'seals', cost: 32 },
      { id: 'sh_cryo',   title: 'Осколки Крио-Колосса ×3',ico: '', heroId: 'cryo_colossus', qty: 3,  cur: 'seals', cost: 38 },
      { id: 'sh_void',   title: 'Осколки Лорда Бездны ×3',ico: '', heroId: 'void_lord',     qty: 3,  cur: 'seals', cost: 48 },
      { id: 'sh_drag',   title: 'Осколки Пепел. Дракона ×3',ico: '', heroId: 'ash_dragon',   qty: 3,  cur: 'seals', cost: 42 },
      { id: 'sh_prime',  title: 'Осколки Первоколосса ×3', ico: '', heroId: 'prime_colossus',qty: 3,  cur: 'seals', cost: 65 },
      { id: 'sh_mats1',  title: 'Набор Слитков и Угля ×4',ico: '', desc: '+4 Слитка Стали, +4 Угля Горна', mats: { ingot: 4, ember: 4 },     cur: 'gold',  cost: 240 },
      { id: 'sh_mats2',  title: 'Набор Рун и Ядер ×3',   ico: '', desc: '+3 Руны, +3 Ядра, +3 Крио-Кристалла', mats: { rune: 3, core: 3, frost: 3 }, cur: 'gold', cost: 380 },
      { id: 'sh_mats3',  title: 'Ядра и Эссенции ×3',    ico: '', desc: '+3 Ядра Колосса, +3 Эссенции Бездны', mats: { core: 3, essence: 3 },    cur: 'gold',  cost: 480 },
      { id: 'sh_sparks', title: 'Сосуд Искр Опыта ×500', ico: '', desc: '+500 Искр для повышения уровней', sparks: 500,                       cur: 'gold',  cost: 300 }
    ];
  }
,

  smeltMaterial(recipeId) {
    var rec = FCL.CONFIG.SMELT_RECIPES.find(function(r) { return r.id === recipeId; });
    if (!rec) return false;
    var costGold = this.getSmeltRecipeCost(rec);
    if ((this.meta.mats[rec.from] || 0) < rec.fromQty) return false;
    if (this.meta.gold < costGold) return false;
    this.meta.mats[rec.from] -= rec.fromQty;
    this.meta.gold -= costGold;
    this.meta.mats[rec.to] = (this.meta.mats[rec.to] || 0) + rec.toQty;
    this.meta.stats.smelts = (this.meta.stats.smelts || 0) + 1;
    this.save();
    return rec;
  },

  exportSaveCode() {
    try {
      var json = JSON.stringify(this.meta);
      return btoa(unescape(encodeURIComponent(json)));
    } catch (e) { return ''; }
  },

  importSaveCode(code) {
    try {
      var clean = String(code || '').trim();
      if (!clean) return false;
      var json = decodeURIComponent(escape(atob(clean)));
      var parsed = JSON.parse(json);
      if (!parsed || typeof parsed !== 'object' || !parsed.heroes) return false;
      var def = this.defaultMeta();
      Object.keys(def).forEach(function(k) {
        if (parsed[k] !== undefined && parsed[k] !== null) {
          if (k === 'heroes') {
            Object.keys(def.heroes).forEach(function(hid) {
              if (parsed.heroes && parsed.heroes[hid]) def.heroes[hid] = Object.assign({}, def.heroes[hid], parsed.heroes[hid]); if (typeof def.heroes[hid].xp !== 'number') def.heroes[hid].xp = 0;
            });
          } else if (k === 'mats' || k === 'base' || k === 'baseBlueprints' || k === 'stats' || k === 'tribute' || k === 'relicsOwned' || k === 'heroRelics' || k === 'relicLevels' || k === 'relicMasterworks' || k === 'skinsOwned' || k === 'heroSkins' || k === 'battleTipsSeen' || k === 'loginStreak' || k === 'adventuresCleared' || k === 'seenIntros' || k === 'seenOutros' || k === 'seenChapterTitles' || k === 'raid' || k === 'records' || k === 'trophiesClaimed' || k === 'storyChoicesDone' || k === 'enemiesSeen') {
            def[k] = Object.assign({}, def[k], parsed[k]);
          } else {
            def[k] = parsed[k];
          }
        }
      });
      if (typeof def.starEssence !== 'number' || isNaN(def.starEssence)) def.starEssence = 0;
      if (typeof def.mythicPity !== 'number' || isNaN(def.mythicPity)) def.mythicPity = 0;
    if (!Array.isArray(def.pactSeals)) def.pactSeals = [];
      if (!def.relicMasterworks || typeof def.relicMasterworks !== 'object') def.relicMasterworks = {};
      if (typeof def.mentorStep !== 'number') def.mentorStep = 0;
      if (typeof def.mentorMuted !== 'boolean') def.mentorMuted = false;
      if (typeof def.arenaWager !== 'boolean') def.arenaWager = false;
      if ((def.arenaStreak || 0) < 2) def.arenaWager = false;
      if (!def.sweepState || typeof def.sweepState !== 'object') def.sweepState = { day: '', used: 0, bonus: 0 };
      if (typeof def.playerLv !== 'number' || isNaN(def.playerLv)) def.playerLv = 1;
      def.playerLv = Math.max(1, Math.min(FCL.CONFIG.MAX_LEVEL || 30, Math.floor(def.playerLv)));
      this.meta = def;
      this.sanitizeSquadState();
      this.refreshDailyShop();
      this.save();
      return true;
    } catch (e) { return false; }
  },

  resetSave() {
    try { localStorage.removeItem(FCL.CONFIG.SAVE_KEY); } catch (e) {}
    this.meta = this.defaultMeta();
    if (typeof this.meta.mentorStep !== 'number') this.meta.mentorStep = 0;
    if (typeof this.meta.mentorMuted !== 'boolean') this.meta.mentorMuted = false;
    this.save();
    return this.meta;
  }
,

  getRelicCfg(relicId) {
    if (!relicId) return null;
    return FCL.CONFIG.RELICS.find(function(r) { return r.id === relicId; }) || null;
  },

  getHeroRelic(heroId) {
    var rid = this.meta && this.meta.heroRelics ? this.meta.heroRelics[heroId] : null;
    return rid ? this.getRelicCfg(rid) : null;
  },

  getRelicHolder(relicId) {
    var map = (this.meta && this.meta.heroRelics) || {};
    var keys = Object.keys(map);
    for (var i = 0; i < keys.length; i++) {
      if (map[keys[i]] === relicId) return keys[i];
    }
    return null;
  },

  canForgeRelic(relicId) {
    var rec = this.getRelicCfg(relicId);
    if (!rec || (this.meta.relicsOwned && this.meta.relicsOwned[relicId])) return false;
    if (this.meta.gold < rec.gold) return false;
    var mats = rec.mats || {};
    var ks = Object.keys(mats);
    for (var i = 0; i < ks.length; i++) {
      if ((this.meta.mats[ks[i]] || 0) < mats[ks[i]]) return false;
    }
    return true;
  },

  forgeRelic(relicId) {
    if (!this.canForgeRelic(relicId)) return false;
    var rec = this.getRelicCfg(relicId);
    this.meta.gold -= rec.gold;
    var mats = rec.mats || {};
    var self = this;
    Object.keys(mats).forEach(function(k) {
      self.meta.mats[k] = Math.max(0, (self.meta.mats[k] || 0) - mats[k]);
    });
    if (!this.meta.relicsOwned) this.meta.relicsOwned = {};
    this.meta.relicsOwned[relicId] = true;
    this.meta.stats.relicsForged = (this.meta.stats.relicsForged || 0) + 1;
    this.addPlayerXp(45);
    this.save();
    return rec;
  },

  equipRelic(heroId, relicId) {
    if (!this.meta.heroRelics) this.meta.heroRelics = {};
    if (!relicId) {
      delete this.meta.heroRelics[heroId];
      this.save();
      return true;
    }
    if (!this.meta.relicsOwned || !this.meta.relicsOwned[relicId]) return false;
    var prev = this.getRelicHolder(relicId);
    if (prev && prev !== heroId) delete this.meta.heroRelics[prev];
    this.meta.heroRelics[heroId] = relicId;
    this.save();
    return true;
  },

  getActiveCoalitions(squadIds) {
    var ids = squadIds || (this.meta && this.meta.squad) || [];
    var counts = { flame: 0, frost: 0, storm: 0, earth: 0 };
    var hasApex = false;
    ids.forEach(function(id) {
      var c = FCL.STATE.getHeroCfg(id);
      if (c && c.isApex) hasApex = true;
      if (c && c.coalition && counts[c.coalition] !== undefined) counts[c.coalition]++;
    });
    var defs = (FCL.CONFIG && FCL.CONFIG.COALITIONS) || {};
    var activeIds = [];
    var activeList = [];
    ['flame', 'frost', 'storm', 'earth'].forEach(function(cid) {
      var def = defs[cid];
      if (def && counts[cid] >= (def.need || 2)) {
        activeIds.push(cid);
        activeList.push(def);
      }
    });
    var litTypes = (counts.flame >= 1 ? 1 : 0) + (counts.frost >= 1 ? 1 : 0) + (counts.storm >= 1 ? 1 : 0) + (counts.earth >= 1 ? 1 : 0);
    var harmony4 = Boolean(litTypes >= 4 || (hasApex && litTypes >= 3));
    return { counts: counts, activeIds: activeIds, activeList: activeList, harmony4: harmony4 };
  },

  getActiveSynergies(squadIds) {
    var ids = squadIds || (this.meta && this.meta.squad) || [];
    var cfgs = ids.map(function(id) { return FCL.STATE.getHeroCfg(id); });
    var out = [];
    var fireCnt = ids.filter(function(id) { return id === 'ragnar' || id === 'goblin_pyro' || id === 'lord_lava' || id === 'ash_dragon' || id === 'prime_colossus' || id === 'vulcan'; }).length;
    if (fireCnt >= 2) out.push(FCL.CONFIG.SYNERGIES[0]);
    if (ids.indexOf('bastion') >= 0 && (ids.indexOf('seraphima') >= 0 || ids.indexOf('cryo_colossus') >= 0 || ids.indexOf('prime_colossus') >= 0 || ids.indexOf('selena') >= 0)) {
      out.push(FCL.CONFIG.SYNERGIES[1]);
    }
    var clsSet = {};
    cfgs.forEach(function(c) { if (c && c.cls) clsSet[c.cls] = true; });
    if (Object.keys(clsSet).length >= 3) out.push(FCL.CONFIG.SYNERGIES[2]);
    var bossCnt = cfgs.filter(function(c) { return c && c.isBossHero; }).length;
    if (bossCnt >= 2) out.push(FCL.CONFIG.SYNERGIES[3]);
    if (ids.indexOf('ash_dragon') >= 0 && (ids.indexOf('valkyrie') >= 0 || ids.indexOf('ragnar') >= 0)) {
      out.push(FCL.CONFIG.SYNERGIES[4]);
    }
    if (ids.indexOf('iskra') >= 0 && (ids.indexOf('alchemist') >= 0 || ids.indexOf('seraphima') >= 0)) {
      out.push(FCL.CONFIG.SYNERGIES[5]);
    }
    var vanCnt = ids.filter(function(x) { return x === 'vulcan' || x === 'vector' || x === 'selena' || x === 'freya'; }).length;
    if (vanCnt >= 2 && FCL.CONFIG.SYNERGIES[6]) out.push(FCL.CONFIG.SYNERGIES[6]);
    if (ids.indexOf('freya') >= 0 && (ids.indexOf('selena') >= 0 || ids.indexOf('iskra') >= 0 || ids.indexOf('cryo_colossus') >= 0) && FCL.CONFIG.SYNERGIES[7]) {
      out.push(FCL.CONFIG.SYNERGIES[7]);
    }
    if (ids.indexOf('astral_architect') >= 0 && (bossCnt >= 2 || vanCnt >= 1) && FCL.CONFIG.SYNERGIES[8]) {
      out.push(FCL.CONFIG.SYNERGIES[8]);
    }
    var mythicCnt = cfgs.filter(function(c) { return c && c.isMythic; }).length;
    if (mythicCnt >= 2 && FCL.CONFIG.SYNERGIES[9]) out.push(FCL.CONFIG.SYNERGIES[9]);
    if (ids.indexOf('chronos_zero') >= 0 && (ids.indexOf('vector') >= 0 || ids.indexOf('selena') >= 0 || ids.indexOf('astral_architect') >= 0) && FCL.CONFIG.SYNERGIES[10]) {
      out.push(FCL.CONFIG.SYNERGIES[10]);
    }
    if (ids.indexOf('morra') >= 0 && (ids.indexOf('ragnar') >= 0 || ids.indexOf('ash_dragon') >= 0 || ids.indexOf('hephaestion') >= 0) && FCL.CONFIG.SYNERGIES[11]) {
      out.push(FCL.CONFIG.SYNERGIES[11]);
    }
    return out;
  },

  getCollectionMastery() {
    var totalStars = 0, totalExtraLv = 0, unlockedCnt = 0;
    var mythicUnlockedCnt = 0, mythicTotalCnt = 0, regularUnlockedCnt = 0, regularTotalCnt = 0;
    var hs = (this.meta && this.meta.heroes) || {};
    (FCL.CONFIG.HEROES || []).forEach(function(h) {
      var st = hs[h.id];
      if (h.isMythic && !h.isApex) mythicTotalCnt++;
      else if (!h.isApex) regularTotalCnt++;
      if (st && st.unlocked) {
        unlockedCnt++;
        if (h.isMythic && !h.isApex) mythicUnlockedCnt++;
        else if (!h.isApex) regularUnlockedCnt++;
        totalStars += (st.stars || 1);
        totalExtraLv += Math.max(0, (st.lv || 1) - 1);
      }
    });
    var critBonus = Math.min(25, Math.round((totalStars * 0.30 + totalExtraLv * 0.03 + (totalStars >= 12 ? 4 : 0)) * 10) / 10);
    var active = (FCL.CONFIG.COLLECTION_MILESTONES || []).filter(function(ms) { return totalStars >= ms.stars; });
    return {
      totalStars: totalStars,
      maxStars: (FCL.CONFIG.HEROES || []).length * (FCL.CONFIG.MAX_STARS || 5),
      unlockedCnt: unlockedCnt,
      mythicUnlockedCnt: mythicUnlockedCnt,
      mythicTotalCnt: mythicTotalCnt,
      regularUnlockedCnt: regularUnlockedCnt,
      regularTotalCnt: regularTotalCnt,
      critBonus: critBonus,
      milestones: active,
      has12: totalStars >= 12,
      has24: totalStars >= 24,
      has36: totalStars >= 36,
      has48: totalStars >= 48
    };
  },

  getTodayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  },

  syncRaidDay() {
    if (!this.meta.raid || typeof this.meta.raid !== 'object') {
      this.meta.raid = { day: '', dayScale: 0, todayDmg: 0, bestRun: 0, claimed: {} };
    }
    var r = this.meta.raid;
    if (!r.claimed || typeof r.claimed !== 'object') r.claimed = {};
    var today = this.getTodayKey();
    var sqPow = Math.max(3000, this.calcSquadPower(this.meta.squad));
    var changed = false;
    if (r.day !== today) {
      r.day = today;
      r.todayDmg = 0;
      r.claimed = {};
      r.dayScale = sqPow;
      changed = true;
    } else if (!r.dayScale || r.todayDmg === 0 || sqPow > r.dayScale * 1.5) {
      var nextSc = Math.max(r.dayScale || 0, sqPow);
      if (nextSc !== r.dayScale) { r.dayScale = nextSc; changed = true; }
    }
    if (changed) this.save();
    return r;
  },

  getRaidBoss() {
    var list = FCL.CONFIG.WORLD_RAID_BOSSES || [];
    var d = new Date();
    var dayNum = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return list[Math.abs(dayNum) % list.length] || list[0];
  },

  getRaidChests() {
    var r = this.syncRaidDay();
    var base = Math.max(3000, r.dayScale || 3000);
    var cm = this.getCollectionMastery();
    var rewMult = cm.has48 ? 1.20 : 1.0;
    return (FCL.CONFIG.WORLD_RAID_CHESTS || []).map(function(ch) {
      var reqDmg = Math.round(base * ch.mult);
      var claimed = Boolean(r.claimed && r.claimed[ch.id]);
      var unlocked = (r.todayDmg || 0) >= reqDmg;
      return {
        id: ch.id, tier: ch.tier, reqDmg: reqDmg,
        gold: Math.round(ch.gold * rewMult),
        sparks: Math.round(ch.sparks * rewMult),
        seals: Math.round(ch.seals * rewMult),
        mats: ch.mats, shards: ch.shards,
        unlocked: unlocked, claimed: claimed, ready: unlocked && !claimed
      };
    });
  },

  recordRaidRun(dmg, phases) {
    var r = this.syncRaidDay();
    var dealt = Math.max(0, Math.round(dmg || 0));
    var prevBest = r.bestRun || 0;
    r.todayDmg = (r.todayDmg || 0) + dealt;
    var isRecord = dealt > prevBest;
    if (isRecord) r.bestRun = dealt;
    this.meta.stats.raidRuns = (this.meta.stats.raidRuns || 0) + 1;
    this.save();
    var readyCnt = this.getRaidChests().filter(function(c) { return c.ready; }).length;
    return { dealt: dealt, todayDmg: r.todayDmg, bestRun: r.bestRun, isRecord: isRecord, phases: phases || 1, readyChests: readyCnt };
  },

  addShards(heroId, qty) {
    if (!heroId || !qty) return 0;
    var st = this.getHeroState(heroId);
    if (!st) return 0;
    st.shards = (st.shards || 0) + qty;
    return st.shards;
  },

  claimRaidChest(chestId) {
    var list = this.getRaidChests();
    var ch = list.find(function(c) { return c.id === chestId; });
    if (!ch || !ch.ready) return null;
    var boss = this.getRaidBoss();
    var m = this.meta;
    m.raid.claimed[ch.id] = true;
    m.gold += ch.gold;
    m.sparks += ch.sparks;
    m.seals += ch.seals;
    if (ch.mats) {
      Object.keys(ch.mats).forEach(function(mk) { m.mats[mk] = (m.mats[mk] || 0) + ch.mats[mk]; });
    }
    var shHero = boss ? boss.shardHero : 'prime_colossus';
    if (ch.shards) this.addShards(shHero, ch.shards);
    m.stats.raidChests = (m.stats.raidChests || 0) + 1;
    this.save();
    return { chest: ch, shardHero: shHero };
  },

  getActiveRelicSets(squadIds) {
    var ids = squadIds || (this.meta && this.meta.squad) || [];
    var hr = (this.meta && this.meta.heroRelics) || {};
    var counts = {};
    ids.forEach(function(hid) {
      var rid = hr[hid];
      if (!rid) return;
      var rCfg = FCL.CONFIG.RELICS.find(function(r) { return r.id === rid; });
      if (rCfg && rCfg.set) counts[rCfg.set] = (counts[rCfg.set] || 0) + 1;
    });
    return (FCL.CONFIG.RELIC_SETS || []).filter(function(s) {
      return (counts[s.id] || 0) >= (s.req || 2);
    }).map(function(s) {
      return Object.assign({}, s, { count: counts[s.id] || 0 });
    });
  },

  // ===== PHASE 6 (v12.0): SQUAD PRESETS (1 / 2 / 3) =====
  ensureSquadPresets() {
    if (!this.meta) return [];
    this.sanitizeSquadState();
    if (!Array.isArray(this.meta.squadPresets) || this.meta.squadPresets.length !== 3) {
      var base = Array.isArray(this.meta.squad) && this.meta.squad.length ? this.meta.squad.slice(0, 4) : ['bastion', 'ragnar', 'iskra'];
      this.meta.squadPresets = [base.slice(), base.slice(), base.slice()];
    }
    if (typeof this.meta.activePreset !== 'number') this.meta.activePreset = 0;
    return this.meta.squadPresets;
  },

  saveSquadPreset(slotIdx, squadOverride) {
    var ps = this.ensureSquadPresets();
    var idx = Math.max(0, Math.min(2, slotIdx | 0));
    var src = Array.isArray(squadOverride) && squadOverride.length ? squadOverride : (this.meta.squad || []);
    ps[idx] = src.slice(0, 4);
    this.meta.activePreset = idx;
    this.save();
    return ps[idx].slice();
  },

  loadSquadPreset(slotIdx, allowedCls) {
    var ps = this.ensureSquadPresets();
    var idx = Math.max(0, Math.min(2, slotIdx | 0));
    var raw = ps[idx] || [];
    var self = this;
    var valid = raw.filter(function(hid) {
      var st = self.getHeroState(hid);
      var cfg = self.getHeroCfg(hid);
      return st && st.unlocked && cfg && (!allowedCls || allowedCls.indexOf(cfg.cls) !== -1);
    });
    if (!valid.length && !allowedCls) {
      valid = (this.meta.squad || ['bastion']).slice(0, 4);
    }
    this.meta.activePreset = idx;
    if (!allowedCls && valid.length) this.meta.squad = valid.slice(0, 4);
    this.save();
    return valid;
  },

  // ===== PHASE 6 (v12.0): RELIC ENHANCEMENT (+1..+10) =====
  getRelicLevel(relicId) {
    if (!relicId || !this.meta || !this.meta.relicLevels) return 0;
    return Math.max(0, Math.min(10, this.meta.relicLevels[relicId] || 0));
  },

  getRelicUpgradeCost(relicId) {
    var lv = this.getRelicLevel(relicId);
    if (lv >= 10) return null;
    var n = lv + 1;
    return {
      lv: n,
      gold: 160 + n * 110,
      sparks: 120 + n * 85,
      ingot: Math.max(1, Math.ceil(n * 0.8))
    };
  },

  upgradeRelic(relicId) {
    if (!this.meta || !this.meta.relicsOwned || !this.meta.relicsOwned[relicId]) return { ok: false, msg: 'Сначала выкуй реликвию' };
    var cost = this.getRelicUpgradeCost(relicId);
    if (!cost) return { ok: false, msg: 'Максимальная заточка +10!' };
    if (this.meta.gold < cost.gold) return { ok: false, msg: 'Не хватает золота (' + cost.gold + ')' };
    if (this.meta.sparks < cost.sparks) return { ok: false, msg: 'Не хватает искр (' + cost.sparks + ')' };
    if (((this.meta.mats && this.meta.mats.ingot) || 0) < cost.ingot) return { ok: false, msg: 'Не хватает слитков (' + cost.ingot + ')' };
    this.meta.gold -= cost.gold;
    this.meta.sparks -= cost.sparks;
    this.meta.mats.ingot -= cost.ingot;
    if (!this.meta.relicLevels) this.meta.relicLevels = {};
    this.meta.relicLevels[relicId] = cost.lv;
    if (this.meta.stats) this.meta.stats.upgrades = (this.meta.stats.upgrades || 0) + 1;
    this.save();
    return { ok: true, lv: cost.lv };
  },

  // ===== v16.19 Step 9: STAR ESSENCE (ЗВЁЗДНАЯ ЭССЕНЦИЯ) & RELIC MASTERWORK TEMPERING (+15% STATS, +3% CRIT) =====
  addStarEssence(qty) {
    var add = Math.max(0, Math.round(Number(qty) || 0));
    if (!this.meta || add <= 0) return (this.meta && this.meta.starEssence) || 0;
    this.meta.starEssence = (this.meta.starEssence || 0) + add;
    this.save();
    return this.meta.starEssence;
  },

  isRelicMasterwork(relicId) {
    return Boolean(relicId && this.meta && this.meta.relicMasterworks && this.meta.relicMasterworks[relicId]);
  },

  temperRelicMasterwork(relicId, freeMasterwork) {
    if (!this.meta || !this.meta.relicsOwned || !this.meta.relicsOwned[relicId]) {
      return { ok: false, msg: 'Сначала выкуй реликвию' };
    }
    if (this.isRelicMasterwork(relicId)) {
      return { ok: false, msg: 'Уже закалено в ШЕДЕВР!' };
    }
    var cost = freeMasterwork ? 0 : 3;
    if ((this.meta.starEssence || 0) < cost) {
      return { ok: false, msg: 'Нужно ' + cost + ' Звёздной Эссенции (Осколки боссов / Ранг S+ / Великий Пак)' };
    }
    if (cost > 0) this.meta.starEssence -= cost;
    if (!this.meta.relicMasterworks) this.meta.relicMasterworks = {};
    this.meta.relicMasterworks[relicId] = true;
    if (this.meta.stats) this.meta.stats.masterworks = (this.meta.stats.masterworks || 0) + 1;
    this.save();
    return { ok: true, relicId: relicId };
  },

  // ===== PHASE 6 (v12.0): PRESTIGE SKINS =====
  getHeroSkins(heroId) {
    return (FCL.CONFIG && FCL.CONFIG.PRESTIGE_SKINS || []).filter(function(s) { return s.heroId === heroId; });
  },

  getSkinCfg(skinId) {
    if (!skinId) return null;
    return (FCL.CONFIG && FCL.CONFIG.PRESTIGE_SKINS || []).find(function(s) { return s.id === skinId; }) || null;
  },

  isSkinOwned(skinId) {
    return Boolean(this.meta && this.meta.skinsOwned && this.meta.skinsOwned[skinId]);
  },

  getActiveSkin(heroId) {
    var sid = (this.meta && this.meta.heroSkins && this.meta.heroSkins[heroId]) || null;
    if (!sid || !this.isSkinOwned(sid)) return null;
    return this.getSkinCfg(sid);
  },

  unlockSkin(skinId) {
    var sk = this.getSkinCfg(skinId);
    if (!sk) return { ok: false, msg: 'Облик не найден' };
    if (this.isSkinOwned(skinId)) return { ok: true, already: true };
    if (sk.costEssence && (this.meta.starEssence || 0) >= sk.costEssence) {
      this.meta.starEssence -= sk.costEssence;
    } else if ((this.meta.seals || 0) >= sk.costSeals) {
      this.meta.seals -= sk.costSeals;
    } else if ((this.meta.gold || 0) >= sk.costGold) {
      this.meta.gold -= sk.costGold;
    } else {
      var needMsg = sk.costEssence
        ? ('Нужно ' + sk.costEssence + ' ★ Эссенции (или ' + sk.costSeals + ' печатей / ' + sk.costGold + ' золота)')
        : ('Нужно ' + sk.costSeals + ' печатей или ' + sk.costGold + ' золота');
      return { ok: false, msg: needMsg };
    }
    if (!this.meta.skinsOwned) this.meta.skinsOwned = {};
    if (!this.meta.heroSkins) this.meta.heroSkins = {};
    this.meta.skinsOwned[skinId] = true;
    this.meta.heroSkins[sk.heroId] = skinId;
    this.save();
    return { ok: true, skin: sk };
  },

  equipSkin(heroId, skinId) {
    if (!this.meta.heroSkins) this.meta.heroSkins = {};
    if (!skinId) {
      delete this.meta.heroSkins[heroId];
      this.save();
      return true;
    }
    if (!this.isSkinOwned(skinId)) return false;
    this.meta.heroSkins[heroId] = skinId;
    this.save();
    return true;
  },

  // ===== v12.7: 7-DAY LOGIN CALENDAR =====
  getLoginState() {
    if (!this.meta) return { day: 0, canClaim: false, nextDay: 1 };
    if (!this.meta.loginStreak || typeof this.meta.loginStreak !== 'object') {
      this.meta.loginStreak = { day: 0, lastClaim: '' };
    }
    var ls = this.meta.loginStreak;
    var today = this.todayKey ? this.todayKey() : new Date().toISOString().slice(0, 10);
    var claimedToday = (ls.lastClaim === today);
    var curDay = Math.max(0, Math.min(7, ls.day || 0));
    var nextDay = claimedToday ? curDay : ((curDay % 7) + 1);
    return {
      day: curDay,
      nextDay: nextDay,
      canClaim: !claimedToday,
      claimedToday: claimedToday,
      today: today
    };
  },

  claimLoginReward() {
    var st = this.getLoginState();
    if (!st.canClaim) return { ok: false, msg: 'Награда за сегодня уже получена!' };
    var list = (FCL.CONFIG && FCL.CONFIG.LOGIN_REWARDS) || [];
    var rec = list[st.nextDay - 1];
    if (!rec) return { ok: false, msg: 'Награда не найдена' };

    if (rec.gold) this.meta.gold = (this.meta.gold || 0) + rec.gold;
    if (rec.sparks) this.meta.sparks = (this.meta.sparks || 0) + rec.sparks;
    if (rec.seals) this.meta.seals = (this.meta.seals || 0) + rec.seals;
    if (rec.mat && rec.matQty) {
      if (!this.meta.mats) this.meta.mats = {};
      this.meta.mats[rec.mat] = (this.meta.mats[rec.mat] || 0) + rec.matQty;
    }
    if (rec.shardHero && rec.shardQty && this.addShards) {
      this.addShards(rec.shardHero, rec.shardQty);
    }
    if (rec.blueprint) {
      if (!this.meta.baseBlueprints) this.meta.baseBlueprints = { forge: 0, bastion: 0, mine: 0, spire: 0 };
      this.meta.baseBlueprints[rec.blueprint] = (this.meta.baseBlueprints[rec.blueprint] || 0) + 1;
    }
    this.meta.loginStreak = { day: st.nextDay, lastClaim: st.today };
    this.save();
    return { ok: true, reward: rec, day: st.nextDay };
  },

  recordDummyDmg(dmg) {
    var d = Math.max(0, Math.round(dmg || 0));
    var prev = (this.meta && this.meta.bestDummyDmg) || 0;
    var isNew = d > prev;
    if (isNew && this.meta) {
      this.meta.bestDummyDmg = d;
      this.save();
    }
    return { dmg: d, best: Math.max(prev, d), isNew: isNew };
  },

  recordRiftRun(wavesCleared) {
    var w = Math.max(0, Math.floor(wavesCleared || 0));
    var prev = (this.meta && this.meta.bestRiftWave) || 0;
    var isNew = w > prev;
    if (isNew && this.meta) {
      this.meta.bestRiftWave = w;
    }
    var gold = w * 95;
    var sparks = w * 55;
    var seals = Math.floor(w / 2) * 3;
    if (this.meta) {
      this.meta.gold = (this.meta.gold || 0) + gold;
      this.meta.sparks = (this.meta.sparks || 0) + sparks;
      this.meta.seals = (this.meta.seals || 0) + seals;
      this.save();
    }
    return { waves: w, best: Math.max(prev, w), isNew: isNew, gold: gold, sparks: sparks, seals: seals };
  },

  // v13.2: One-tap Auto-Equip highest-level owned relics onto active squad
  autoEquipSquadRelics(squadIds) {
    var m = this.meta;
    if (!m || !m.relicsOwned) return 0;
    var squad = (Array.isArray(squadIds) && squadIds.length) ? squadIds.slice(0, 4) : (m.squad || []).slice(0, 4);
    var ownedIds = Object.keys(m.relicsOwned).filter(function(rid) { return m.relicsOwned[rid]; });
    if (!ownedIds.length || !squad.length) return 0;
    var self = this;
    ownedIds.sort(function(a, b) {
      var la = self.getRelicLevel ? self.getRelicLevel(a) : 0;
      var lb = self.getRelicLevel ? self.getRelicLevel(b) : 0;
      return lb - la;
    });
    if (!m.heroRelics) m.heroRelics = {};
    var assigned = 0;
    for (var i = 0; i < squad.length && i < ownedIds.length; i++) {
      var hid = squad[i];
      var rid = ownedIds[i];
      var prev = this.getRelicHolder ? this.getRelicHolder(rid) : null;
      if (prev && prev !== hid) delete m.heroRelics[prev];
      m.heroRelics[hid] = rid;
      assigned++;
    }
    this.save();
    return assigned;
  }

};
