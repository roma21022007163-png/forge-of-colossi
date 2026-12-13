/* ============================================================================
   STATE — Forge of Colossi v5.2 (State, Save/Load, Economy, Empire, Quests)
   ============================================================================ */
window.FC = window.FC || {};

FC.GAME = {
  dom: {},

  canvas: null, ctx: null,

  w: 360, h: 360, dpr: 1,

  imgs: {}, warmImgs: {}, redImgs: {}, frostImgs: {},


  meta: {
    gold: 0,
    shards: 0,
    bossIdx: 0,
    diffIdx: 0,
    towerBest: 0,
    tutDone: false,
    defeated: [false, false, false, false],
    firstClears: {},
    muted: false,
    squad: ['tank', 'berserk', 'mage'],
    unlocked: { tank: true, berserk: true, mage: true, valkyrie: false, alchemist: false, priestess: false },
    heroLevels: { tank: 1, berserk: 1, mage: 1, valkyrie: 1, alchemist: 1, priestess: 1 },
    equip: {
      tank: { weapon: null, talisman: null },
      berserk: { weapon: null, talisman: null },
      mage: { weapon: null, talisman: null },
      valkyrie: { weapon: null, talisman: null },
      alchemist: { weapon: null, talisman: null },
      priestess: { weapon: null, talisman: null }
    },
    inventory: [],
    nextArtId: 1,
    anvil: { energy: 0, temper: 0, crit: 0 },
    stats: {
      parries: 0, interrupts: 0, armorBreaks: 0, breaks: 0,
      alchemyCrafts: 0, meteorsSliced: 0, hazardsCleared: 0,
      totalWins: 0, buildingsBuilt: 0, mineCollects: 0, decreeWins: 0, kills: {}
    },
    claimedQuests: {},
    empire: {
      seals: 0,
      sealsEarned: 0,
      buildings: { forge: 0, hall: 0, mines: 0, workshop: 0, spire: 0 },
      mineStash: { gold: 0, shards: 0, battles: 0 },
      activeDecrees: []
    }
  },


  hubOpen: true,

  hubTab: 'citadel',

  hubSquadSub: 'heroes',

  selectedBuilding: null,

  wsCraftSlot: 'any',

  citCanvas: null, citCtx: null, citW: 360, citH: 520,

  citEmbers: [],

  citBursts: [],

  hubToastTimer: null,


  bTab: 'heroes',

  recTab: 'tactics',

  bHeroId: 'tank',

  bArtFilter: 'all',

  bEquipTarget: 'tank',

  lastLoot: null,

  ovMode: 'start',

  notifiedQuests: {},

  questToastTimer: null,

  tut: { active: false, step: 0, forcedReplay: false, targetCell: -1 },

  run: {
    active: false,
    mode: 'act',
    floor: 1,
    actIdx: 0,
    step: 0,
    relics: [],
    mutator: null,
    mutatorOrder: [],
    towerStartBest: 0,
    heroHpRatios: null,
    bonusDmgMult: 1.0,
    enemyHpMult: 1.0,
    startTwoStar: false,
    magnetAcc: 0,
    pendingElite: false,
    curEvent: null
  },

  fmtNum(n) {
    const v = Math.ceil(Math.max(0, n || 0));
    if (v >= 10000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(v);
  },


  calcWpnCharges(level, tempered) {
    const base = (FC.CONFIG.WPN_DURABILITY[level] || 5) + (tempered ? (FC.CONFIG.TEMPER_BONUS_HITS || 3) : 0);
    let total = base + (this.hasRelic('eternal_steel') ? 3 : 0);
    if (this.hasRelic('brittle_damascus')) total = Math.max(2, Math.floor(total * 0.5));
    return total;
  },


  addHeroShield(h, amt) {
    if (!h || !h.alive || amt <= 0) return 0;
    const cap = Math.round(h.maxHp * (FC.CONFIG.SHIELD_CAP_RATIO || 0.45));
    const prev = h.shield || 0;
    h.shield = Math.min(cap, prev + Math.round(amt));
    return h.shield - prev;
  },


  addForgeEnergy(amt) {
    if (amt <= 0) return 0;
    const prev = this.forgeEnergy;
    this.forgeEnergy = Math.min(this.forgeMaxEnergy, this.forgeEnergy + amt);
    return this.forgeEnergy - prev;
  },


  dropSkillSteel(level = 1, tempered = true, forcedType = null) {
    const empty = this.findFreeAnvilCell();
    if (empty === -1) return null;
    const pool = ['hammer', 'shield', 'spear', 'bomb'];
    const tp = forcedType || pool[Math.floor(Math.random() * pool.length)];
    this.grid[empty] = { type: tp, level, tempered };
    this.renderGrid();
    return { type: tp, level, tempered };
  },


  getAnvilIceSlow() {
    let iceCount = 0;
    for (let i = 0; i < 12; i++) {
      if (this.cellHazards[i] && this.cellHazards[i].kind === 'ice') iceCount++;
    }
    return Math.min(FC.CONFIG.ICE_MAX_SLOW || 0.45, iceCount * (FC.CONFIG.ICE_SLOW_PER_CELL || 0.15));
  },


  syncHazardAlertBar() {
    const bar = this.dom['recipe-bar'];
    if (!bar) return;
    let voidCnt = 0, iceCnt = 0, lavaCnt = 0;
    for (let i = 0; i < 12; i++) {
      const hz = this.cellHazards[i];
      if (!hz) continue;
      if (hz.kind === 'void') voidCnt++;
      else if (hz.kind === 'ice') iceCnt++;
      else if (hz.kind === 'lava') lavaCnt++;
    }
    bar.classList.remove('haz-alert-void', 'haz-alert-ice', 'haz-alert-lava');
    if (voidCnt > 0) {
      const pct = Math.min(Math.round((FC.CONFIG.VOID_CURSE_MAX_HEAL || 0.09) * 100), voidCnt * Math.round((FC.CONFIG.VOID_CURSE_HEAL_PCT || 0.03) * 100));
      const rem = Math.max(0, (FC.CONFIG.VOID_CURSE_INTERVAL || 2.5) - this.voidCurseAcc);
      bar.classList.add('haz-alert-void');
      bar.textContent = `🟣 ПРОКЛЯТИЕ ×${voidCnt}: ХИЛ БОССА +${pct}% ЧЕРЕЗ ${rem.toFixed(1)}с! СНИМИ ТАПОМ (+1⚡)`;
    } else if (iceCnt > 0) {
      const slowPct = Math.round(this.getAnvilIceSlow() * 100);
      bar.classList.add('haz-alert-ice');
      bar.textContent = `❄️ ЛЁД ×${iceCnt}: ОТРЯД ЗАМЕДЛЕН -${slowPct}%! РАЗБЕЙ ТАПОМ (+1⚡)`;
    } else if (lavaCnt > 0) {
      bar.classList.add('haz-alert-lava');
      bar.textContent = `🔥 ЛАВА ×${lavaCnt}: СПАСИ СТАЛЬ (>1с БЕЗ ОЖОГА) — ИНАЧЕ ВСПЫХНЕТ!`;
    } else {
      bar.innerHTML = '<span class="rb-book-chip">📖 РЕЦЕПТЫ</span><span>🔨+🛡️=💣</span><span>🔨+💣=⚡</span><span>🛡️+⚡=🔨</span><span>⚡+💣=🛡️</span>';
    }
  },


  hasRelic(id) { return this.run && this.run.relics.includes(id); },

  hasMutator(id) { return Boolean(this.run && this.run.active && this.run.mode === 'tower' && this.run.mutator && this.run.mutator.id === id); },

  getDiff() { return FC.CONFIG.DIFFICULTIES[this.meta.diffIdx] || FC.CONFIG.DIFFICULTIES[0]; },


  running: false, ended: false, t: 0, hitStop: 0, shake: 0,

  forgeEnergy: 5, forgeMaxEnergy: 5, forgeRegenAcc: 0, autoDropAcc: 0, voidCurseAcc: 0,

  grid: Array(12).fill(null),

  cellHazards: Array(12).fill(null),

  crucible: null,


  fever: 0, feverActiveT: 0, combo: 0, comboDecayT: 0, giveCount: 0,


  heroes: [],

  boss: null,

  minions: [],

  projs: [],

  boulders: [],

  waves: [],

  debris: [],

  slashes: [],

  bolts: [],

  rings: [],

  beams: [],

  particles: [],

  floats: [],

  embers: [],


  drag: null,

  swipe: null,

  announcerTimer: null,

  ultCutinTimer: null,

  cellPop: null,

  battleStats: null,


  resetBattleStats() {
    this.battleStats = {
      dur: 0,
      totalDmg: 0,
      forgeDmg: 0,
      heroDmg: {},
      parries: 0,
      interrupts: 0,
      armorBreaks: 0,
      breaks: 0,
      alchemyCrafts: 0,
      meteorsSliced: 0,
      hazardsCleared: 0,
      ricochets: 0,
      lavaBurned: 0,
      bossHealed: 0,
      unblockedSpecials: 0,
      enragedHit: false,
      lastHitCause: ''
    };
  },


  // ===== META SAVE / LOAD & ECONOMY =====
  loadMeta() {
    try {
      let raw = localStorage.getItem(FC.CONFIG.SAVE_KEY);
      let migrated = false;
      if (!raw && Array.isArray(FC.CONFIG.PREV_SAVE_KEYS)) {
        for (const pk of FC.CONFIG.PREV_SAVE_KEYS) {
          const cand = localStorage.getItem(pk);
          if (cand) { raw = cand; migrated = true; break; }
        }
      }
      if (raw) {
        const d = JSON.parse(raw);
        this.meta.tutDone = typeof d.tutDone === 'boolean' ? d.tutDone : (migrated && ((d.gold || 0) > 0 || (Array.isArray(d.defeated) && d.defeated.some(Boolean))));
        if (typeof d.gold === 'number') this.meta.gold = Math.max(0, Math.floor(d.gold));
        if (typeof d.shards === 'number') this.meta.shards = Math.max(0, Math.floor(d.shards));
        if (typeof d.bossIdx === 'number') this.meta.bossIdx = Math.max(0, Math.min(3, Math.floor(d.bossIdx)));
        if (typeof d.diffIdx === 'number') this.meta.diffIdx = Math.max(0, Math.min(2, Math.floor(d.diffIdx)));
        if (typeof d.towerBest === 'number') this.meta.towerBest = Math.max(0, Math.floor(d.towerBest));
        if (Array.isArray(d.defeated) && d.defeated.length === 4) this.meta.defeated = d.defeated.map(Boolean);
        if (d.firstClears && typeof d.firstClears === 'object') {
          this.meta.firstClears = { ...d.firstClears };
        } else {
          this.meta.firstClears = {};
          this.meta.defeated.forEach((def, idx) => { if (def) this.meta.firstClears[`${idx}_0`] = true; });
        }
        this.meta.muted = Boolean(d.muted);
        if (d.unlocked && typeof d.unlocked === 'object') {
          for (const h of FC.CONFIG.HERO_ROSTER) {
            this.meta.unlocked[h.id] = h.starter ? true : Boolean(d.unlocked[h.id]);
          }
        }
        if (d.heroLevels && typeof d.heroLevels === 'object') {
          for (const h of FC.CONFIG.HERO_ROSTER) {
            const v = Number(d.heroLevels[h.id]) || 1;
            this.meta.heroLevels[h.id] = Math.max(1, Math.min(FC.CONFIG.MAX_HERO_LV, Math.floor(v)));
          }
        }
        if (Array.isArray(d.squad)) {
          const valid = d.squad.filter((id) => this.meta.unlocked[id]);
          if (valid.length === 3) this.meta.squad = valid;
        }
        if (Array.isArray(d.inventory)) {
          this.meta.inventory = d.inventory.filter((a) => a && a.uid && FC.CONFIG.ARTIFACT_TEMPLATES.some((t) => t.tid === a.tid));
        }
        if (typeof d.nextArtId === 'number') this.meta.nextArtId = Math.max(1, Math.floor(d.nextArtId));
        if (d.equip && typeof d.equip === 'object') {
          const uids = new Set(this.meta.inventory.map((a) => a.uid));
          for (const h of FC.CONFIG.HERO_ROSTER) {
            const eq = d.equip[h.id] || {};
            this.meta.equip[h.id] = {
              weapon: uids.has(eq.weapon) ? eq.weapon : null,
              talisman: uids.has(eq.talisman) ? eq.talisman : null
            };
          }
        }
        if (d.anvil && typeof d.anvil === 'object') {
          this.meta.anvil.energy = Math.max(0, Math.min(2, Math.floor(d.anvil.energy || 0)));
          this.meta.anvil.temper = Math.max(0, Math.min(3, Math.floor(d.anvil.temper || 0)));
          this.meta.anvil.crit   = Math.max(0, Math.min(4, Math.floor(d.anvil.crit || 0)));
        }
        if (d.stats && typeof d.stats === 'object') {
          for (const k of ['parries', 'interrupts', 'armorBreaks', 'breaks', 'alchemyCrafts', 'meteorsSliced', 'hazardsCleared', 'totalWins', 'buildingsBuilt', 'mineCollects', 'decreeWins']) {
            this.meta.stats[k] = Math.max(0, Math.floor(Number(d.stats[k]) || 0));
          }
          if (d.stats.kills && typeof d.stats.kills === 'object') {
            this.meta.stats.kills = { ...d.stats.kills };
          }
        }
        // Backfill boss kill counts from defeated flags on migrated saves
        ['lava', 'dragon', 'cryo', 'void'].forEach((bid, bi) => {
          if (this.meta.defeated[bi] && !(this.meta.stats.kills[bid] > 0)) this.meta.stats.kills[bid] = 1;
        });
        if (d.claimedQuests && typeof d.claimedQuests === 'object') {
          this.meta.claimedQuests = { ...d.claimedQuests };
        }
        if (d.empire && typeof d.empire === 'object') {
          const em = d.empire;
          const b = (em.buildings && typeof em.buildings === 'object') ? em.buildings : {};
          const ms = (em.mineStash && typeof em.mineStash === 'object') ? em.mineStash : {};
          const validDecIds = new Set((FC.CONFIG.EMPIRE_DECREES || []).map((x) => x.id));
          const decs = Array.isArray(em.activeDecrees) ? em.activeDecrees.filter((id) => validDecIds.has(id)) : [];
          this.meta.empire = {
            seals: Math.max(0, Math.floor(Number(em.seals) || 0)),
            sealsEarned: Math.max(Math.floor(Number(em.seals) || 0), Math.floor(Number(em.sealsEarned) || 0)),
            buildings: {
              forge: Math.max(0, Math.min(5, Math.floor(Number(b.forge) || 0))),
              hall: Math.max(0, Math.min(5, Math.floor(Number(b.hall) || 0))),
              mines: Math.max(0, Math.min(5, Math.floor(Number(b.mines) || 0))),
              workshop: Math.max(0, Math.min(5, Math.floor(Number(b.workshop) || 0))),
              spire: Math.max(0, Math.min(5, Math.floor(Number(b.spire) || 0)))
            },
            mineStash: {
              gold: Math.max(0, Math.floor(Number(ms.gold) || 0)),
              shards: Math.max(0, Math.floor(Number(ms.shards) || 0)),
              battles: Math.max(0, Math.floor(Number(ms.battles) || 0))
            },
            activeDecrees: decs
          };
        } else {
          // Auto-backfill Province Seals when migrating from v4.0–v4.7
          const defCnt = this.meta.defeated.filter(Boolean).length;
          const towerBonus = Math.floor((this.meta.towerBest || 0) / 5);
          const backSeals = defCnt + towerBonus;
          this.meta.empire = {
            seals: backSeals,
            sealsEarned: backSeals,
            buildings: { forge: 0, hall: 0, mines: 0, workshop: 0, spire: 0 },
            mineStash: { gold: 0, shards: 0, battles: 0 },
            activeDecrees: []
          };
        }
        // Backfill buildingsBuilt from existing building levels on migrated saves
        if ((this.meta.stats.buildingsBuilt || 0) === 0 && this.meta.empire && this.meta.empire.buildings) {
          const b = this.meta.empire.buildings;
          this.meta.stats.buildingsBuilt = (b.forge || 0) + (b.hall || 0) + (b.mines || 0) + (b.workshop || 0) + (b.spire || 0);
        }
        this.syncInitialQuestNotified();
        return;
      }
    } catch (e) {}
    this.meta.inventory.push({ uid: this.meta.nextArtId++, tid: 'w_axe', rarity: 'common', enh: 0 });
  },


  saveMeta() {
    try { localStorage.setItem(FC.CONFIG.SAVE_KEY, JSON.stringify(this.meta)); } catch (e) {}
  },


  ensureEmpire() {
    if (!this.meta.empire) {
      this.meta.empire = {
        seals: 0, sealsEarned: 0,
        buildings: { forge: 0, hall: 0, mines: 0, workshop: 0, spire: 0 },
        mineStash: { gold: 0, shards: 0, battles: 0 },
        activeDecrees: []
      };
    }
    if (!this.meta.empire.buildings) this.meta.empire.buildings = { forge: 0, hall: 0, mines: 0, workshop: 0, spire: 0 };
    if (!this.meta.empire.mineStash) this.meta.empire.mineStash = { gold: 0, shards: 0, battles: 0 };
    if (!Array.isArray(this.meta.empire.activeDecrees)) this.meta.empire.activeDecrees = [];
    return this.meta.empire;
  },


  getBuildingLv(id) {
    return (this.ensureEmpire().buildings || {})[id] || 0;
  },


  getHallLevelCap() {
    const caps = FC.CONFIG.HALL_LV_CAPS || [5, 8, 12, 16, 16, 20];
    const lv = Math.max(0, Math.min(5, this.getBuildingLv('hall')));
    return caps[lv] || 5;
  },


  getWorkshopEnhCap() {
    const caps = FC.CONFIG.WORKSHOP_ENH_CAPS || [3, 5, 7, 8, 8, 10];
    const lv = Math.max(0, Math.min(5, this.getBuildingLv('workshop')));
    return caps[lv] || 3;
  },


  getMineTier() {
    const lv = Math.max(0, Math.min(5, this.getBuildingLv('mines')));
    return (FC.CONFIG.MINE_TIERS || [])[lv] || null;
  },


  getMaxActiveDecrees() {
    const lv = this.getBuildingLv('spire');
    return lv >= 5 ? 2 : (lv >= 1 ? 1 : 0);
  },


  hasDecree(id) {
    const dec = (FC.CONFIG.EMPIRE_DECREES || []).find((d) => d.id === id);
    if (!dec) return false;
    if (this.getBuildingLv('spire') < dec.reqLv) return false;
    return this.ensureEmpire().activeDecrees.includes(id);
  },


  toggleDecree(id) {
    const dec = (FC.CONFIG.EMPIRE_DECREES || []).find((d) => d.id === id);
    if (!dec) return;
    if (this.getBuildingLv('spire') < dec.reqLv) {
      this.showHubToast(`🔒 Требуется 👑 Тронный Шпиль Ур.${dec.reqLv}`, '#ff944d');
      return;
    }
    const em = this.ensureEmpire();
    const idx = em.activeDecrees.indexOf(id);
    if (idx !== -1) {
      em.activeDecrees.splice(idx, 1);
      FC.AUDIO.clang(0.95);
      this.showHubToast(`Указ «${dec.name}» отменён`, '#c7b8d9');
    } else {
      const cap = this.getMaxActiveDecrees();
      while (em.activeDecrees.length >= cap) em.activeDecrees.shift();
      em.activeDecrees.push(id);
      FC.AUDIO.upgrade();
      this.showHubToast(`👑 Активирован указ «${dec.name}»!`, '#ffe066');
    }
    this.saveMeta();
    this.renderHubMap();
  },


  canUpgradeBuilding(id) {
    const bld = (FC.CONFIG.EMPIRE_BUILDINGS || []).find((x) => x.id === id);
    if (!bld) return false;
    const lv = this.getBuildingLv(id);
    if (lv >= bld.maxLv) return false;
    const nxt = bld.levels && bld.levels[lv];
    if (!nxt || !nxt.cost) return false;
    const em = this.ensureEmpire();
    return this.meta.gold >= nxt.cost.gold && this.meta.shards >= nxt.cost.shards && (em.seals || 0) >= nxt.cost.seals;
  },


  canAffordAnyBuilding() {
    return (FC.CONFIG.EMPIRE_BUILDINGS || []).some((b) => this.canUpgradeBuilding(b.id));
  },


  hasMineTributeReady() {
    const st = this.ensureEmpire().mineStash;
    return this.getBuildingLv('mines') >= 1 && (st.gold > 0 || st.shards > 0);
  },


  spawnCitadelBurst(xPct, yPct, col = '#ffe066') {
    this.citBursts.push({ xPct, yPct, col, life: 0, maxLife: 0.72 });
  },


  showHubToast(msg, col = '#ffe066') {
    const el = this.dom['hub-toast'];
    if (!el) return;
    el.textContent = msg;
    el.style.color = col;
    el.style.borderColor = col;
    el.classList.add('show');
    clearTimeout(this.hubToastTimer);
    this.hubToastTimer = setTimeout(() => el.classList.remove('show'), 2300);
  },


  jumpToCitadelBuilding(id) {
    this.selectedBuilding = id;
    if (this.dom['barracks-modal']) this.dom['barracks-modal'].classList.remove('open');
    this.openHub('citadel');
  },


  upgradeBuilding(id) {
    const bld = (FC.CONFIG.EMPIRE_BUILDINGS || []).find((x) => x.id === id);
    if (!bld) return false;
    const lv = this.getBuildingLv(id);
    if (lv >= bld.maxLv) return false;
    const nxt = bld.levels && bld.levels[lv];
    if (!nxt || !nxt.cost) return false;
    const em = this.ensureEmpire();
    if (this.meta.gold < nxt.cost.gold || this.meta.shards < nxt.cost.shards || (em.seals || 0) < nxt.cost.seals) return false;

    const prevRank = this.getEmpireProgress().cur.lv;
    this.meta.gold -= nxt.cost.gold;
    this.meta.shards -= nxt.cost.shards;
    em.seals -= nxt.cost.seals;
    em.buildings[id] = lv + 1;

    // Auto-activate first decree when Spire reaches Lv 1!
    if (id === 'spire' && lv + 1 === 1 && em.activeDecrees.length === 0) {
      em.activeDecrees.push('mobilize');
    }

    if (!this.meta.stats) this.meta.stats = { parries: 0, interrupts: 0, armorBreaks: 0, breaks: 0, alchemyCrafts: 0, meteorsSliced: 0, hazardsCleared: 0, totalWins: 0, buildingsBuilt: 0, mineCollects: 0, decreeWins: 0, kills: {} };
    this.meta.stats.buildingsBuilt = (this.meta.stats.buildingsBuilt || 0) + 1;
    this.saveMeta();
    this.checkQuestToasts();
    const newProg = this.getEmpireProgress();
    this.spawnCitadelBurst(bld.x, bld.y, bld.col || '#ffe066');
    this.flashScreen();
    if (newProg.cur.lv > prevRank) {
      FC.AUDIO.win();
      this.showHubToast(`👑 НОВЫЙ ТИТУЛ: «${newProg.cur.title}»! ${bld.ico} ${bld.name} Ур.${lv + 1}!`, '#ffe066');
    } else {
      FC.AUDIO.upgrade();
      this.showHubToast(`${bld.ico} ${bld.name} → Ур.${lv + 1}: ${nxt.name}!`, '#6dff9e');
    }
    this.refreshMetaViews();
    return true;
  },


  depositMineTribute(isVictory, isBossBattle = false) {
    const tier = this.getMineTier();
    if (!tier) return null;
    const st = this.ensureEmpire().mineStash;
    if (st.battles >= tier.maxBattles) return { gold: 0, shards: 0, capped: true, battles: st.battles, maxBattles: tier.maxBattles };
    const addG = isVictory ? tier.gold : Math.round(tier.gold * 0.5);
    const nextBattles = Math.min(tier.maxBattles, st.battles + 1);
    let addS = 0;
    if (tier.shards > 0 && isVictory) {
      const ev = tier.shardEvery || 2;
      if (isBossBattle || (nextBattles % ev === 0)) addS = tier.shards;
    }
    st.gold += addG;
    st.shards += addS;
    st.battles = nextBattles;
    return { gold: addG, shards: addS, battles: st.battles, maxBattles: tier.maxBattles, full: st.battles >= tier.maxBattles };
  },


  collectMineTribute() {
    const tier = this.getMineTier();
    if (!tier) return false;
    const st = this.ensureEmpire().mineStash;
    if (st.gold <= 0 && st.shards <= 0) return false;
    const wasFull = st.battles >= tier.maxBattles;
    const g = st.gold, s = st.shards;
    this.meta.gold += g;
    this.meta.shards += s;
    st.gold = 0; st.shards = 0; st.battles = 0;

    let bonusArt = null;
    if (tier.fullArt && wasFull) {
      bonusArt = this.rollArtifact([0, 55, 38, 7]);
    }
    if (!this.meta.stats) this.meta.stats = { parries: 0, interrupts: 0, armorBreaks: 0, breaks: 0, alchemyCrafts: 0, meteorsSliced: 0, hazardsCleared: 0, totalWins: 0, buildingsBuilt: 0, mineCollects: 0, decreeWins: 0, kills: {} };
    this.meta.stats.mineCollects = (this.meta.stats.mineCollects || 0) + 1;
    this.saveMeta();
    this.checkQuestToasts();
    FC.AUDIO.loot();
    this.spawnCitadelBurst(24, 66, '#ffe066');
    const artTxt = bonusArt ? ` + 🎁 ${this.getArtStats(bonusArt).name}!` : '';
    this.showHubToast(`⛏️ СОБРАНО ИЗ ШАХТ: +${g} 🪙${s ? ` +${s} 💠` : ''}${artTxt}`, '#ffe066');
    this.refreshMetaViews();
    return true;
  },


  awardSeals(n) {
    if (!n || n <= 0) return;
    const em = this.ensureEmpire();
    em.seals = (em.seals || 0) + n;
    em.sealsEarned = Math.max(em.seals, (em.sealsEarned || 0) + n);
  },


  getEmpireProgress() {
    const em = this.ensureEmpire();
    const b = em.buildings || {};
    const totalBuildLv = (b.forge || 0) + (b.hall || 0) + (b.mines || 0) + (b.workshop || 0) + (b.spire || 0);
    const sealScore = Math.min(10, Math.max(em.seals || 0, em.sealsEarned || 0));
    const score = totalBuildLv + sealScore;
    const tiers = FC.CONFIG.EMPIRE_TITLES || [];
    let cur = tiers[0] || { lv: 0, title: 'Уцелевший Кузнец', citadelName: 'Сожжённые Руины', asset: 'citadel_ruin', minScore: 0, accent: '#a792bf', glow: 'rgba(130,88,165,0.25)', desc: '' };
    let next = null;
    for (let i = 0; i < tiers.length; i++) {
      if (score >= tiers[i].minScore) {
        cur = tiers[i];
        next = tiers[i + 1] || null;
      }
    }
    let pct = 100;
    if (next) {
      const span = Math.max(1, next.minScore - cur.minScore);
      pct = Math.max(0, Math.min(100, Math.round(((score - cur.minScore) / span) * 100)));
    }
    return { cur, next, score, totalBuildLv, pct, seals: em.seals || 0 };
  },


  canAffordSquadTab() {
    const hallLv = this.getBuildingLv('hall');
    const hallCap = this.getHallLevelCap();
    for (const h of FC.CONFIG.HERO_ROSTER) {
      if (!this.meta.unlocked[h.id] && hallLv >= (h.reqHallLv || 0) && this.meta.gold >= h.unlockGold && this.meta.shards >= h.unlockShards) return true;
    }
    for (const hid of this.meta.squad) {
      const lv = this.meta.heroLevels[hid] || 1;
      if (lv < hallCap && this.meta.gold >= this.heroLevelCost(lv)) return true;
    }
    for (const u of FC.CONFIG.ANVIL_UPGRADES) {
      const cur = this.meta.anvil[u.id] || 0;
      if (cur < u.costs.length && this.meta.gold >= u.costs[cur]) return true;
    }
    return false;
  },


  canAffordLootTab() {
    return this.meta.gold >= FC.CONFIG.CRAFT_ART_COST;
  },


  refreshMetaViews() {
    if (this.dom['barracks-modal'] && this.dom['barracks-modal'].classList.contains('open')) {
      this.renderBarracks();
    }
    if (this.hubOpen) {
      this.renderHub();
    }
    this.syncHUD();
  },


  syncInitialQuestNotified() {
    this.notifiedQuests = {};
    for (const q of (FC.CONFIG.QUESTS || [])) {
      if (this.meta.claimedQuests[q.id] || this.getQuestProgress(q) >= q.target) {
        this.notifiedQuests[q.id] = true;
      }
    }
  },


  getQuestProgress(q) {
    if (!q) return 0;
    const st = this.meta.stats || {};
    if (q.stat === 'towerBest') return this.meta.towerBest || 0;
    if (q.stat === 'totalBuildLv') {
      const b = (this.ensureEmpire().buildings) || {};
      return (b.forge || 0) + (b.hall || 0) + (b.mines || 0) + (b.workshop || 0) + (b.spire || 0);
    }
    if (q.stat === 'maxHeroLv') return Math.max(1, ...Object.values(this.meta.heroLevels || { tank: 1 }));
    if (q.stat.startsWith('kill_')) {
      const bid = q.stat.slice(5);
      return (st.kills && st.kills[bid]) ? st.kills[bid] : 0;
    }
    return st[q.stat] || 0;
  },


  countClaimableQuests() {
    let n = 0;
    for (const q of (FC.CONFIG.QUESTS || [])) {
      if (!this.meta.claimedQuests[q.id] && this.getQuestProgress(q) >= q.target) n++;
    }
    return n;
  },


  recordStat(key, delta = 1) {
    if (!this.meta.stats) this.meta.stats = { parries: 0, interrupts: 0, armorBreaks: 0, breaks: 0, alchemyCrafts: 0, meteorsSliced: 0, hazardsCleared: 0, totalWins: 0, kills: {} };
    this.meta.stats[key] = (this.meta.stats[key] || 0) + delta;
    this.saveMeta();
    this.checkQuestToasts();
  },


  recordEnemyKill(enemyId) {
    if (!enemyId) return;
    if (!this.meta.stats) this.meta.stats = { parries: 0, interrupts: 0, armorBreaks: 0, breaks: 0, alchemyCrafts: 0, meteorsSliced: 0, hazardsCleared: 0, totalWins: 0, kills: {} };
    if (!this.meta.stats.kills) this.meta.stats.kills = {};
    this.meta.stats.kills[enemyId] = (this.meta.stats.kills[enemyId] || 0) + 1;
    this.meta.stats.totalWins = (this.meta.stats.totalWins || 0) + 1;
    this.saveMeta();
    this.checkQuestToasts();
  },


  showQuestToast(q) {
    const el = this.dom['quest-toast'];
    if (!el || !q) return;
    if (this.dom['qt-title']) this.dom['qt-title'].textContent = `🏆 ВЫПОЛНЕНО: «${q.name}»!`;
    if (this.dom['qt-sub']) {
      const rew = `+${q.gold} 🪙${q.shards ? ` +${q.shards} 💠` : ''}${q.seals ? ` +${q.seals} 🏅` : ''}`;
      this.dom['qt-sub'].textContent = `Награда ${rew} ждёт в Цитадели → Задания`;
    }
    el.classList.add('show');
    FC.AUDIO.loot();
    clearTimeout(this.questToastTimer);
    this.questToastTimer = setTimeout(() => el.classList.remove('show'), 2700);
  },


  checkQuestToasts() {
    for (const q of (FC.CONFIG.QUESTS || [])) {
      if (this.meta.claimedQuests[q.id] || this.notifiedQuests[q.id]) continue;
      if (this.getQuestProgress(q) >= q.target) {
        this.notifiedQuests[q.id] = true;
        this.showQuestToast(q);
        break;
      }
    }
  },


  claimQuest(q) {
    if (!q || this.meta.claimedQuests[q.id] || this.getQuestProgress(q) < q.target) return false;
    this.meta.claimedQuests[q.id] = true;
    this.meta.gold += q.gold;
    this.meta.shards += q.shards;
    if (q.seals) this.awardSeals(q.seals);
    this.saveMeta();
    FC.AUDIO.loot();
    this.announce(`🏆 НАГРАДА ПОЛУЧЕНА: +${q.gold} 🪙${q.shards ? ` +${q.shards} 💠` : ''}${q.seals ? ` +${q.seals} 🏅` : ''}!`, '#ffe066');
    return true;
  },


  heroLevelCost(lv) {
    const base = FC.CONFIG.HERO_LV_BASE || 65;
    const g = FC.CONFIG.HERO_LV_GROWTH || 1.28;
    return Math.round(base * Math.pow(g, lv - 1));
  },


  calcArtPower(st) {
    if (!st) return 0;
    if (st.slot === 'weapon') return Math.round(st.atk * 2.1 + (st.poisePct + st.critPct) * 4.5);
    return Math.round(st.hp * 0.28 + st.startShield * 0.5 + st.ragePct * 4.5 + st.regen * 3.0);
  },


  calcHeroPower(comp) {
    if (!comp) return 0;
    const perks = (comp.lv >= 3 ? 1 : 0) + (comp.lv >= 6 ? 1 : 0) + (comp.lv >= 10 ? 1 : 0);
    return Math.round(
      comp.atk * 2.1 + comp.hp * 0.28 + (comp.startShield || 0) * 0.5 +
      ((comp.poisePct || 0) + (comp.critPct || 0) + (comp.ragePct || 0)) * 4.5 +
      (comp.regen || 0) * 3.0 + perks * 85
    );
  },


  calcSquadPower() {
    return this.meta.squad.reduce((sum, hid) => sum + this.calcHeroPower(this.getHeroComputed(hid)), 0);
  },


  getRecommendedPower(bossIdx = this.meta.bossIdx) {
    const b = FC.CONFIG.BOSS_TIERS[bossIdx] || FC.CONFIG.BOSS_TIERS[0];
    const d = this.getDiff();
    return Math.round((b.recPower || 2300) * (d.powerMult || 1.0));
  },


  getArtTemplate(tid) {
    return FC.CONFIG.ARTIFACT_TEMPLATES.find((t) => t.tid === tid) || FC.CONFIG.ARTIFACT_TEMPLATES[0];
  },


  getArtStats(art) {
    if (!art) return null;
    const tpl = this.getArtTemplate(art.tid);
    const rar = FC.CONFIG.RARITIES[art.rarity] || FC.CONFIG.RARITIES.common;
    const mult = rar.mult * (1 + (art.enh || 0) * 0.22);
    if (tpl.slot === 'weapon') {
      return {
        slot: 'weapon', icon: tpl.icon, name: tpl.name, rar,
        atk: Math.round(tpl.atk * mult),
        poisePct: Math.round(tpl.poisePct * (1 + (art.enh || 0) * 0.14) * (0.85 + rar.mult * 0.15)),
        critPct: Math.round(tpl.critPct * (1 + (art.enh || 0) * 0.10) * (0.85 + rar.mult * 0.15))
      };
    }
    return {
      slot: 'talisman', icon: tpl.icon, name: tpl.name, rar,
      hp: Math.round(tpl.hp * mult),
      startShield: Math.round(tpl.startShield * mult),
      ragePct: Math.round(tpl.ragePct * (1 + (art.enh || 0) * 0.10) * (0.85 + rar.mult * 0.15)),
      regen: Math.round(tpl.regen * mult)
    };
  },


  artEnhanceStepCost(rarity, enh) {
    const rsMap = { common: 1.00, rare: 1.32, epic: 1.72, legendary: 2.20 };
    const rs = rsMap[rarity] || 1.00;
    const gold = Math.round(60 * rs * (1 + enh * 0.55));
    let shards = 0;
    if (enh >= 4 && enh < 6) shards = 1;
    else if (enh >= 6 && enh < 8) shards = (rarity === 'epic' || rarity === 'legendary') ? 2 : 1;
    else if (enh >= 8) shards = (rarity === 'legendary') ? 3 : 2;
    return { gold, shards };
  },


  artEnhanceCost(art) {
    return this.artEnhanceStepCost(art.rarity || 'common', art.enh || 0);
  },


  artDismantleValue(art) {
    const rar = FC.CONFIG.RARITIES[art.rarity] || FC.CONFIG.RARITIES.common;
    const enh = art.enh || 0;
    let invGold = 0, invShards = 0;
    for (let e = 0; e < enh; e++) {
      const sc = this.artEnhanceStepCost(art.rarity || 'common', e);
      invGold += sc.gold;
      invShards += sc.shards;
    }
    const refGold = Math.round(invGold * 0.60);
    const refShards = invShards > 0 ? Math.max(1, Math.floor(invShards * 0.60)) : 0;
    return { gold: rar.dismGold + refGold, shards: rar.dismShard + refShards, refunded: enh > 0 };
  },


  findArtOwner(uid) {
    for (const h of FC.CONFIG.HERO_ROSTER) {
      const eq = this.meta.equip[h.id];
      if (eq && (eq.weapon === uid || eq.talisman === uid)) return h;
    }
    return null;
  },


  rollArtifact(weights = [46, 38, 13, 3], forcedSlot = null, forcedRarity = null) {
    const keys = ['common', 'rare', 'epic', 'legendary'];
    let rar = forcedRarity || 'common';
    if (!forcedRarity) {
      const total = weights.reduce((s, w) => s + w, 0);
      let r = Math.random() * total;
      for (let i = 0; i < keys.length; i++) {
        r -= weights[i];
        if (r <= 0) { rar = keys[i]; break; }
      }
    }
    let pool = FC.CONFIG.ARTIFACT_TEMPLATES;
    if (forcedSlot === 'weapon' || forcedSlot === 'talisman') {
      const filt = pool.filter((t) => t.slot === forcedSlot);
      if (filt.length) pool = filt;
    }
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const art = { uid: this.meta.nextArtId++, tid: tpl.tid, rarity: rar, enh: 0 };
    this.meta.inventory.unshift(art);
    return art;
  },


  getHeroComputed(heroId, overrideLv = null) {
    const cfg = FC.CONFIG.HERO_ROSTER.find((h) => h.id === heroId) || FC.CONFIG.HERO_ROSTER[0];
    const lv = overrideLv != null ? overrideLv : (this.meta.heroLevels[heroId] || 1);
    const eq = this.meta.equip[heroId] || { weapon: null, talisman: null };
    const wArt = this.meta.inventory.find((a) => a.uid === eq.weapon);
    const tArt = this.meta.inventory.find((a) => a.uid === eq.talisman);
    const ws = this.getArtStats(wArt);
    const ts = this.getArtStats(tArt);

    const hp = Math.round(cfg.baseHp * (1 + (lv - 1) * 0.13)) + (ts ? ts.hp : 0);
    const atk = Math.round(cfg.baseAtk * (1 + (lv - 1) * 0.14)) + (ws ? ws.atk : 0);
    const ultScale = 1 + (lv - 1) * 0.13 + (ws ? ws.atk / 420 : 0);
    return {
      cfg, lv, hp, atk, ultScale,
      poisePct: ws ? ws.poisePct : 0,
      critPct: ws ? ws.critPct : 0,
      startShield: ts ? ts.startShield : 0,
      ragePct: ts ? ts.ragePct : 0,
      regen: ts ? ts.regen : 0,
      wArt, tArt, ws, ts
    };
  },


  hasPerk(hr, reqLv) { return hr && hr.alive && (hr.lv || 1) >= reqLv; },


  maxForgeEnergy() { return 5 + (this.meta.anvil.energy || 0); },

  temperNeed()     {
    if (this.hasRelic('blood_crucible')) return 0.40;
    let base = [1.8, 1.5, 1.25, 1.0][this.meta.anvil.temper || 0] || 1.8;
    if (this.getBuildingLv('forge') >= 1) base *= 0.80;
    if (this.hasMutator('hot_crucible')) base *= 0.60;
    return Number(Math.max(0.40, base).toFixed(2));
  },

  burnAt()         {
    const fLv = this.getBuildingLv('forge');
    if (fLv >= 5) return Infinity;
    return this.temperNeed() + (fLv >= 1 ? 5.0 : 3.0);
  },

  masterCritChance() { return [0, 0.12, 0.22, 0.32, 0.42][this.meta.anvil.crit || 0] || 0; },


  canAffordBarracks() {
    if (this.countClaimableQuests() > 0) return true;
    if (this.canAffordSquadTab()) return true;
    return this.meta.gold >= FC.CONFIG.CRAFT_ART_COST;
  }
};
