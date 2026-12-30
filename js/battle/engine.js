// === js/battle/engine.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  active: false,

  paused: false,

  canvas: null,

  ctx: null,

  w: 800,

  h: 360,

  dpr: 1,

  imgs: {},

  rafId: null,

  lastTs: 0,

  t: 0,

  // Match Context
  cfg: null,

  // { mode, title, bg, waves, scale, noHeal, comboBoost, onFinish }
  waveIdx: 0,

  heroes: [],

  enemies: [],

  targetId: null,

  activeUnit: null,

  phase: 'idle',

  // 'intro' | 'turn_advance' | 'player_input' | 'timed_ring' | 'animating' | 'wave_transition' | 'ended'
  phaseT: 0,

  speedMult: 1,

  autoMode: false,

  // Forge Strike (Calm Turn-Based Forge Mechanic)
  forgeCharge: 1,

  forgeMax: 3,

  forgeFlameBuff: false,

  // Active Animation & VFX
  anim: null,

  timedRing: null,

  particles: [],

  floats: [],

  comicWords: [],

  rings: [],

  bursts: [],

  projectiles: [],

  slashes: [],

  bolts: [],

  ghosts: [],

  decals: [],

  motes: [],

  flashDim: 0,

  finisherT: 0,

  pendingWin: null,

  fury: 0,

  comboChain: 0,

  parryRing: null,

  duoCutIn: null,

  duoCine: null,

  bossIntro: null,

  bossPhase2: null,

  duoExitFlash: 0,

  shards: [],

  orbs: [],

  speedLinesT: 0,

  speedLinesCol: '#ffd826',

  impactFlash: 0,

  impactLight: null,

  battleStats: { maxHit: 0, maxCombo: 0, orbsCollected: 0, parries: 0, duosUsed: 0 },

  cutIn: null,

  queuedCutIn: null,

  shake: 0,

  hitStop: 0,

  camZoom: 1,

  camZoomTarget: 1,

  dust: [],

  camFocusX: 400,

  camFocusY: 180,

  camFocusTargetX: 400,

  camFocusTargetY: 180,

  activeSynergies: [],

  heroTurnCount: 0,

  bgScroll: 0,

  bgScrollTarget: 0,

  worldDist: 0,

  worldDistFrom: 0,

  worldDistTo: 0,

  waveTransT: 0,

  waveTransDur: 1.50,

  runSpeed: 0,

  footstepAcc: 0,

  stepCount: 0,

  introT: 0,

  introDur: 0.56,

  parallaxCache: {},

  flashMaskCache: {},

  _glowCache: {},

  _vignetteGrad: null,

  _vignetteKey: '',

  _arenaGradCache: {},

  heat: 0,

  heatMax: 100,

  quenchFlash: 0,

  weakZone: null,

  weakZoneCd: 1,

  bannerText: '',

  bannerCol: '#ffd826',

  bannerT: 0,

  initCanvas() {
    this.canvas = document.getElementById('battle-canvas');
    if (!this.canvas) return;
    this.ctx = this.canvas.getContext('2d');
    var self = this;
    this.canvas.addEventListener('pointerdown', function(e) { self.onCanvasTap(e); });
    this.resize();
  },

  resize() {
    if (!this.canvas) return;
    var rect = this.canvas.parentElement.getBoundingClientRect();
    this.w = Math.max(320, Math.round(rect.width));
    this.h = Math.max(180, Math.round(rect.height));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this._vignetteGrad = null;
    this._vignetteKey = '';
    this._arenaGradCache = {};
    this.layoutUnits();
  },

  preloadAssets(cb) {
    if (FCL.LOADER && FCL.LOADER.preloadCritical) {
      FCL.LOADER.preloadCritical(cb);
      return;
    }
    if (cb) cb();
  },

  start(matchCfg) {
    this.cfg = matchCfg;
    if (FCL.LOADER && FCL.LOADER.ensureBattleAssets) FCL.LOADER.ensureBattleAssets(matchCfg);
    this.active = true;
    if (FCL.MOBILE && FCL.MOBILE.setKeepScreenOn) FCL.MOBILE.setKeepScreenOn(true);
    this.paused = false;
    this.waveIdx = 0;
    this.forgeCharge = 1;
    this.forgeFlameBuff = false;
    this.particles = [];
    this.floats = [];
    this.comicWords = [];
    this.eventBanner = null;
    this.eventQueue = [];
    this.rings = [];
    this.bursts = [];
    this.animBursts = [];
    this.projectiles = [];
    this.slashes = [];
    this.needles = [];
    this.ddSpot = null;
    this.bolts = [];
    this.ghosts = [];
    this.decals = []; this.dust = [];
    this.shatterPieces = [];
    this.slowMo = null;
    this.camRoll = 0;
    this._bossCalloutT = 0;
    this._bossCalloutPartShown = false;
    this._roadTipT = 0;
    this._roadTipCfg = null;
    this.activeArenaScar = null;
    this.fxShapes = [];
    this.speech = null; this.queuedSpeech = null;
    this.lowHpSpoken = false;
    this.flashDim = 0;
    this.battleEntryFadeMax = 0.28;
    this.battleEntryFadeT = 0.28;
    this.chapterTitleCard = null;
    if (matchCfg && matchCfg.mode === 'story' && typeof matchCfg.chIdx === 'number' && !matchCfg.isPrologue && FCL.CONFIG && FCL.CONFIG.CHAPTERS) {
      var chCardCfg = FCL.CONFIG.CHAPTERS[matchCfg.chIdx];
      if (chCardCfg && FCL.STATE && FCL.STATE.meta) {
        var seenChT = FCL.STATE.meta.seenChapterTitles || (FCL.STATE.meta.seenChapterTitles = {});
        if (!seenChT[chCardCfg.id]) {
          seenChT[chCardCfg.id] = true;
          if (FCL.STATE.save) FCL.STATE.save();
          var subMap = {
            ch1: 'ОБРУШЕННЫЕ ШТОЛЬНИ И ПЕПЕЛЬНЫЕ ВРАТА',
            ch2: 'ЗАМЁРЗШИЕ УЛИЦЫ ПОД ПЕЧАТЬЮ ЛЬДА',
            ch3: 'ОБОЖЖЁННЫЙ КОРДОН НАД ПРОПАСТЬЮ',
            ch4: 'ДНО ПЕРВОГО ГОРНА И ТИШИНА ПУСТОТЫ',
            ch5: 'СОБОР ЗОЛОТОГО ЖЕЛЕЗА И ВЕЧНЫЙ ОГОНЬ',
            ch6: 'ПРЕСТОЛ АСТРОЛЯБИИ ЗА КРАЕМ НЕБА'
          };
          var romArr = ['I', 'II', 'III', 'IV', 'V', 'VI'];
          var isFastCard = Boolean(this.isFastCinema && this.isFastCinema());
          this.chapterTitleCard = {
            chId: chCardCfg.id,
            kicker: 'ГЛАВА ' + (romArr[(chCardCfg.num || 1) - 1] || String(chCardCfg.num || 1)),
            title: String(chCardCfg.title || ''),
            sub: subMap[chCardCfg.id] || '',
            col: chCardCfg.accent || '#ffd84a',
            t: 0,
            dur: isFastCard ? 1.85 : 2.65,
            chimePlayed: false
          };
        }
      }
    }
    // Stage S2: Arm 4.8s atmospheric road micro-banter on non-boss story stages (e1-e3 across Ch1-Ch6)
    var rTips = (FCL.CONFIG && FCL.CONFIG.STAGE_ROAD_TIPS) || null;
    if (rTips && matchCfg && matchCfg.mode === 'story' && !matchCfg.isPrologue && matchCfg.epId && rTips[matchCfg.epId]) {
      var rt = rTips[matchCfg.epId];
      var eCh = (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.endingChoice) || 'forgive';
      var rtTxt = (eCh === 'exile' && rt.exileText) ? rt.exileText : ((eCh !== 'exile' && rt.forgiveText) ? rt.forgiveText : (rt.text || rt.forgiveText || ''));
      var rtSpk = (eCh === 'exile' && rt.exileSpeaker) ? rt.exileSpeaker : (rt.speaker || '');
      if (rtTxt) {
        this._roadTipCfg = { ico: rt.ico || 'anvil', speaker: rtSpk, text: rtTxt, key: 'road:' + matchCfg.epId };
        this._roadTipT = 5.2;
      }
    }
    this.finisherT = 0;
    this.pendingWin = null;
    this.spireLv = (FCL.STATE.meta && FCL.STATE.meta.base && FCL.STATE.meta.base.spire) || 0;
    this.collMastery = FCL.STATE.getCollectionMastery ? FCL.STATE.getCollectionMastery() : { has12:false, has24:false, has36:false, has48:false };
    this.activeBanner = FCL.STATE.getActiveBanner ? FCL.STATE.getActiveBanner() : null;
    this.bannerId = this.activeBanner ? this.activeBanner.id : null;
    this.bannerFirstHitUsed = false;
    this.isRaid = Boolean(matchCfg && matchCfg.mode === 'raid');
    this.isDummy = Boolean(matchCfg && matchCfg.mode === 'dummy');
    this.dummyDmg = 0;
    this.isRift = Boolean(matchCfg && matchCfg.mode === 'rift');
    this.riftWave = 1;
    this.riftBlessings = [];
    this.raidDmg = 0;
    this.raidPhase = 1;
    this.raidTurnsMax = (matchCfg && matchCfg.raidTurns) || FCL.CONFIG.WORLD_RAID_TURNS || 15;
    this.relicSets = [];
    this.setMult = this.spireLv >= 3 ? 1.25 : 1.0;
    this.forgeMax = 3;
    this.forgeIngotsMax = 5;
    this.forgeIngots = 3;
    this.boostLv = 0;
    this._rxFollowUpTurn = -1;
    this._overforgeScarCd = 0;
    this.trophyBonuses = (FCL.STATE.getCitadelTrophyBonuses) ? FCL.STATE.getCitadelTrophyBonuses() : { reactPct: 0, furyAdd: 0 };
    this.riftVampPct = 0;
    this.riftBreakBonus = 0;
    this.riftReactMult = 0;
    this.riftGreedyFurnace = false;
    this.riftParryEcho = false;
    this.riftChainShatter = false;
    this.riftOverforgeNova = false;
    this.riftIngotEngine = false;
    this.riftBloodBoost = false;
    this.fury = Math.min(50, 10 + this.spireLv * 4 + (this.trophyBonuses.furyAdd || 0));
    this.comboChain = 0;
    this.parryRing = null;
    this.duoCutIn = null;
    if (this._duoDomTimer) { clearTimeout(this._duoDomTimer); this._duoDomTimer = null; }
    this._duoDomCtx = null;
    var oldDuoDom = (typeof document !== 'undefined') ? document.getElementById('fcl-duo-dom-ov') : null;
    if (oldDuoDom && oldDuoDom.parentNode) oldDuoDom.parentNode.removeChild(oldDuoDom);
    if (this._bp2AutoTimer) { clearTimeout(this._bp2AutoTimer); this._bp2AutoTimer = null; }
    this.eyeClash = null;
    this.duoCine = null;
    this._duoCdT = 0;
    this._duoCdTurns = 0;
    this._duoUsedThisWave = 0;
    this.eyeClash = null;
    this.bossIntro = null;
    this.bossPhase2 = null;
    this.duoExitFlash = 0;
    this._tipLastKey = '';
    this._tipShownAt = 0;
    this._tipDismissed = {};
    this._prologueBuffApplied = false;
    this._prologueParryDone = false;
    this._prologueDuoDone = false;
    this._arenaMidTauntDone = false;
    var vb0 = document.getElementById('view-battle'); if (vb0) vb0.classList.remove('in-cine');
    this.shards = [];
    this.orbs = [];
    this.armorSplinters = [];
    this.speedLinesT = 0;
    this.speedLinesCol = '#ffd826';
    this.impactFlash = 0;
    this.arenaGlow = null;
    this.heat = 0;
    this.heatMax = 100;
    this.quenchFlash = 0;
    this.activeOrder = FCL.STATE.getActiveOrder ? FCL.STATE.getActiveOrder() : null;
    this.orderId = this.activeOrder ? this.activeOrder.id : 'anvil';
    this.luckRates = FCL.STATE.getLuckRates ? FCL.STATE.getLuckRates(FCL.STATE.getLuck(matchCfg.squad)) : { luck: 10, critBonus: 1 };
    this.cardsLv = {};
    var selfC = this;
    (FCL.CONFIG.FORGE_CARDS || []).forEach(function(fc) {
      var lv = FCL.STATE.getEquippedCardLv ? FCL.STATE.getEquippedCardLv(fc.id) : 0;
      if (lv > 0) selfC.cardsLv[fc.id] = lv;
    });
    if (this.cardsLv.card_prime_edict) {
      this.fury = Math.min(100, (this.fury || 0) + 14 + (this.cardsLv.card_prime_edict - 1) * 3);
    }
    this.waveHeroTurns = 0;
    this.totalHeroTurns = 0;
    this._banterCd = 0;
    this.weakZone = null;
    this.weakZoneCd = (this.orderId === 'eclipse') ? 0 : 1;
    this.bossTotem = null;
    this.stylePts = 0;
    this.styleRankIdx = 0;
    this.styleFeed = [];
    this.stylePopT = 0;
    this.styleCrackT = 0;
    this._styleDropCd = 0;
    this._styleCritCd = 0;
    this._synBurnHits = 0;
    this._synIronCd = 0;
    this._synVanguardUsed = false;
    this._synTimeUsed = false;
    this._inSynProc = false;
    this._inCoalitionProc = false;
    this._coalitionBurnCnt = 0;
    this.coalitionCharges = { flame: 0, frost: 0, storm: 0, earth: 0 };
    this._dailyTitanEssGiven = false;
    this.battleStats = { maxHit: 0, maxCombo: 0, orbsCollected: 0, armorSplinters: 0, starEssenceEarned: 0, smeltedGold: 0, smeltedMats: {}, peakStyleIdx: 0, peakStyleRank: 'D', styleLootPct: 0, styleStarEss: 0, parries: 0, duosUsed: 0, quenches: 0, weakHits: 0, orderProcs: 0, synProcs: 0, coalitionProcs: 0, usedAuto: false, banterCount: 0, cardProcs: 0, reactions: 0, unitMetrics: {} };
    if (this.cardsLv.card_order_charm) {
      var charmHeat = 20 + (this.cardsLv.card_order_charm - 1) * 5;
      this.heat = Math.min(this.heatMax || 100, (this.heat || 0) + charmHeat);
      this.battleStats.cardProcs++;
    }
    this.initMotes(matchCfg.bg || 'bg_lava');
    this.cutIn = null;
    this.queuedCutIn = null;
    this.shake = 0;
    this.hitStop = 0;
    this.impactFrameT = 0;
    this.impactKind = 'gold';
    this.impactX = 0;
    this.weaponTrails = [];
    this._lastHeroCutInT = -99;
    this._forgeCutInShown = false;
    this._cutInHistory = {};
    this.chromaT = 0;
    this.skillTag = null;
    this.frozenSkillSlot = null;
    this.burningSkillSlot = null;
    this.dragonCounterSlot = null;
    this.dragonGustT = 0;
    this.primeOverloadT = 0;
    this.voidShroudT = 0;
    this.astralGlitchT = 0;
    this.deathDoorUsed = false;
    this.deathDoorT = 0;
    this.chronosRewindUsed = false;
    this.timeStopT = 0;
    this.timeStopMax = 2.8;
    this.domainFx = null;
    this.timeRewindFx = null;
    this.shadowScytheFx = [];
    this.counterBanner = null;
    this.bossTotem = null;
    this.previewSkillIdx = null;
    this.queuedSpeech = null;
    this.riftCritDmgBonus = 0;
    this.riftZeroCdWaves = 0;
    this.riftEnemyAtkMult = 1.0;
    this.riftEnemySpdMult = 1.0;
    this.riftVampPct = 0;
    this.riftWaveShieldPct = 0;
    this.riftExtraRewinds = 0;
    this.sphereExtraRewinds = 0;
    this.riftBurnWorld = false;
    this.activePactSeals = Array.isArray(matchCfg.pactSeals) ? matchCfg.pactSeals.slice() : [];
    this.impactY = 0;
    this.pendingFollowUp = null;
    this.lastKiller = null;
    this.lastKillDmg = 0;
    this.finisherMaxT = 1.25;
    this.victorySaluteT = 0;
    this.victorySaluteMaxT = 0.78;
    this.killCamT = 0;
    this.camZoom = 1;
    this.camZoomTarget = 1;
    this.camFocusX = this.w * 0.5;
    this.camFocusY = this.h * 0.5;
    this.heroTurnCount = 0;
    this.bgScroll = 0;
    this.bgScrollTarget = 0;
    this.worldDist = 0;
    this.worldDistFrom = 0;
    this.worldDistTo = 0;
    this.waveTransT = 0;
    this.waveTransDur = 1.50;
    this.runSpeed = 0;
    this.footstepAcc = 0;
    this.stepCount = 0;
    this.introT = 0;
    this.introDur = 0.56;
    this.timedRing = null;
    this.anim = null;
    this.activeUnit = null;
    this._lastActiveHero = null;
    if (this._autoTurnTimer) { clearTimeout(this._autoTurnTimer); this._autoTurnTimer = null; }

    var self = this;
    var rawSquad = (matchCfg.squad && matchCfg.squad.length) ? matchCfg.squad.slice() : FCL.STATE.meta.squad.slice();
    var squadIds = matchCfg.isPrologue
      ? rawSquad
      : rawSquad.filter(function(hid) {
          var stCheck = FCL.STATE.getHeroState && FCL.STATE.getHeroState(hid);
          return Boolean(stCheck && stCheck.unlocked);
        });
    if (!squadIds.length) {
      squadIds = (FCL.STATE.meta.squad || ['bastion', 'ragnar', 'iskra']).filter(function(hid) {
        var stCheck = FCL.STATE.getHeroState && FCL.STATE.getHeroState(hid);
        return Boolean(stCheck && stCheck.unlocked);
      });
    }
    if (!squadIds.length) squadIds = ['bastion'];
    if (squadIds.indexOf('aurelion_apex') !== -1 && FCL.LOADER && FCL.LOADER.ensure) {
      FCL.LOADER.ensure(['hero_apex', 'hero_apex_atk', 'hero_apex_gold', 'hero_apex_gold_atk', 'port_apex', 'port_apex_gold', 'cutin_hero_apex', 'ult_duo_apex', 'vfx_apex_floor_seal']);
    }
    if (matchCfg && Array.isArray(matchCfg.waves) && FCL.LOADER && FCL.LOADER.ensure) {
      var hasLavaBoss = matchCfg.waves.some(function(wArr) { return Array.isArray(wArr) && wArr.indexOf('boss_lava') !== -1; });
      if (hasLavaBoss) FCL.LOADER.ensure(['boss_lava', 'boss_lava_atk', 'boss_lava_break', 'boss_lava_enrage', 'boss_lava_enrage_atk', 'port_lava', 'cutin_boss_lava']);
      var hasDragonBoss = matchCfg.waves.some(function(wArr) { return Array.isArray(wArr) && wArr.indexOf('boss_dragon') !== -1; });
      if (hasDragonBoss) FCL.LOADER.ensure(['boss_dragon', 'boss_dragon_atk', 'boss_dragon_break', 'boss_dragon_enrage', 'boss_dragon_enrage_atk', 'port_dragon', 'cutin_boss_dragon', 'bg_dragon']);
      if (squadIds.indexOf('ash_dragon') !== -1) FCL.LOADER.ensure(['hero_dragon', 'hero_dragon_atk', 'port_dragon', 'cutin_hero_dragon']);
      var hasVoidBoss = matchCfg.waves.some(function(wArr) { return Array.isArray(wArr) && wArr.indexOf('boss_void') !== -1; });
      if (hasVoidBoss) FCL.LOADER.ensure(['boss_void', 'boss_void_atk', 'boss_void_break', 'boss_void_enrage', 'boss_void_enrage_atk', 'port_void', 'cutin_boss_void', 'bg_void', 'vfx_orbital_beam', 'vfx_astrolabe_ring']);
      if (squadIds.indexOf('void_lord') !== -1) FCL.LOADER.ensure(['hero_void', 'hero_void_atk', 'port_void', 'cutin_hero_void']);
    }
    this.relicSets = FCL.STATE.getActiveRelicSets(squadIds);
    this.heroes = squadIds.map(function(hid, idx) {
      var hCfg = FCL.STATE.getHeroCfg(hid);
      var hSt = FCL.STATE.getHeroState(hid);
      var stats = FCL.STATE.calcHeroStats(hid);
      if (self.cardsLv && self.cardsLv.card_colossus_heart && (hCfg.isBossHero || hid === 'vulcan' || hid === 'vector' || hid === 'selena' || hid === 'freya')) {
        var chLv = self.cardsLv.card_colossus_heart;
        stats = Object.assign({}, stats, {
          atk: Math.round(stats.atk * (1.12 + (chLv - 1) * 0.03)),
          hp: Math.round(stats.hp * (1.10 + (chLv - 1) * 0.02))
        });
      }
      var actSkin = FCL.STATE.getActiveSkin ? FCL.STATE.getActiveSkin(hid) : null;
      return {
        uid: 'h_' + idx,
        side: 'hero',
        slot: idx,
        id: hCfg.id,
        name: hCfg.name,
        cls: hCfg.cls,
        coalition: hCfg.coalition || 'earth',
        asset: hCfg.asset,
        isMythic: Boolean(hCfg.isMythic),
        isApex: Boolean(hCfg.isApex),
        apexGold: false,
        apexOrbs: hCfg.isApex ? { flame: false, frost: false, storm: false, earth: false } : null,
        anchorX: hCfg.anchorX || 0,
        anchorAtkX: hCfg.anchorAtkX || 0,
        spriteScale: hCfg.spriteScale || 1.0,
        hoverAmp: hCfg.hoverAmp || 0,
        mythicCol: hCfg.mythicCol || null,
        mythicCol2: hCfg.mythicCol2 || null,
        mythicScar: hCfg.mythicScar || null,
        alloyStacks: 0,
        skin: actSkin ? actSkin.id : null,
        skinFilter: actSkin ? actSkin.filterFallback : null,
        skinCol: actSkin ? actSkin.col : null,
        skinPath: actSkin ? actSkin.path : null,
        lv: stats.effLv || hSt.lv,
        stars: hSt.stars,
        maxHp: stats.hp,
        hp: stats.hp,
        hpGhost: stats.hp,
        hpGhostHold: 0,
        shield: 0,
        atk: stats.atk,
        def: stats.def,
        spd: stats.spd,
        crit: stats.crit,
        tm: 15 + idx * 4,
        alive: true,
        skills: hCfg.skills,
        skillLvs: hSt.skills || [1,1,1,1,1],
        cds: (hCfg.skills || []).map(function(sk0) {
          return (sk0 && (sk0.timedRing || sk0.unlockStar === 3)) ? ((matchCfg && matchCfg.isPrologue) ? 1 : 2) : 0;
        }),
        relic: (FCL.STATE.meta.heroRelics && FCL.STATE.meta.heroRelics[hCfg.id]) || null,
        undyingUsed: false,
        statuses: [],
        x: 0, y: 0, ox: 0, oy: 0, airY: 0, recoilX: 0, tilt: 0, flash: 0, koDir: -1
      };
    });

    // v16.17 Step 1.3: Ensure equipped Prestige Skin idle & _atk sprites are warmed into this.imgs immediately!
    this.heroes.forEach(function(hh) {
      if (FCL.CONFIG && FCL.CONFIG.ASSETS) {
        var hCutK = 'cutin_' + hh.asset;
        if (FCL.CONFIG.ASSETS[hCutK] && !self.imgs[hCutK]) {
          var hcIm = new Image(); hcIm.src = FCL.CONFIG.ASSETS[hCutK]; self.imgs[hCutK] = hcIm;
        }
        if (hh.isMythic) {
          var mKeys = [hh.asset, hh.asset + '_atk', 'cutin_' + hh.asset];
          if (hh.mythicScar) mKeys.push('scar_' + hh.mythicScar);
          mKeys.forEach(function(mk) {
            if (FCL.CONFIG.ASSETS[mk] && !self.imgs[mk]) {
              var mIm = new Image(); mIm.src = FCL.CONFIG.ASSETS[mk]; self.imgs[mk] = mIm;
            }
          });
        }
        if (hh.skin) {
          [hh.skin, hh.skin + '_atk'].forEach(function(skK) {
            if (FCL.CONFIG.ASSETS[skK] && !self.imgs[skK]) {
              var sIm = new Image(); sIm.src = FCL.CONFIG.ASSETS[skK]; self.imgs[skK] = sIm;
            }
          });
        }
      }
    });

    // v2.0.1: Warm 2K Boss Cinema Splashes for ALL boss waves at match start (zero Act 1 race condition!)
    if (matchCfg && matchCfg.waves && FCL.CONFIG && FCL.CONFIG.ASSETS) {
      matchCfg.waves.forEach(function(wv) {
        (wv || []).forEach(function(eid) {
          if (typeof eid === 'string' && eid.indexOf('boss_') === 0) {
            var spK = 'splash_' + eid;
            if (FCL.CONFIG.ASSETS[spK] && self.imgs && !self.imgs[spK]) {
              var bSpIm = new Image();
              bSpIm.src = FCL.CONFIG.ASSETS[spK];
              self.imgs[spK] = bSpIm;
            }
          }
        });
      });
    }

    // Active Squad Synergies
    this.activeSynergies = FCL.STATE.getActiveSynergies(squadIds);
    this.activeCoalitions = FCL.STATE.getActiveCoalitions ? FCL.STATE.getActiveCoalitions(squadIds) : { counts: { flame:0, frost:0, storm:0, earth:0 }, activeIds: [], activeList: [], harmony4: false };
    if (this.activeCoalitions && this.activeCoalitions.harmony4) {
      this.fury = Math.min(100, (this.fury || 0) + 15);
      this.coalitionCharges = { flame: 1, frost: 1, storm: 1, earth: 1 };
      this.heroes.forEach(function(hh) {
        if (hh && hh.isApex && hh.apexOrbs) { hh.apexOrbs.flame = true; hh.apexOrbs.earth = true; }
      });
    }
    var hasSyn = function(sid) { return self.activeSynergies.some(function(s) { return s.id === sid; }); };

    // Apply Start-of-Battle Passives, Relics & Synergies
    var hasColossusSeal = false;
    this.heroes.forEach(function(h) {
      if (h.relic === 'colossus_seal') hasColossusSeal = true;
      if (h.relic === 'chronos_sphere') {
        h.spd += 12;
        if (h.id === 'chronos_zero') self.sphereExtraRewinds = (self.sphereExtraRewinds || 0) + 1;
      }
      if (hasSyn('astral_axis')) {
        h.spd += 10;
      }
      if (hasSyn('colossus_council')) {
        h.atk = Math.round(h.atk * 1.12);
        h.spd += 10;
      }
      if (matchCfg.mutator === 'boss_rush') {
        h.tm = Math.min(95, h.tm + 20);
      }
      if (matchCfg.mutator === 'tower_haste') {
        h.spd += 25;
      }
      if (h.stars >= 2) {
        if (h.id === 'iskra') {
          self.heroes.forEach(function(a) { a.tm = Math.min(98, a.tm + 18); });
        }
        if (h.id === 'valkyrie') {
          h.spd += 15;
        }
      }
    });
    if (hasSyn('astral_axis')) this.fury = Math.min(100, (this.fury || 0) + 10);
    if (this.collMastery && this.collMastery.has24) {
      this.heroes.forEach(function(hh) { hh.tm = Math.min(95, hh.tm + 10); });
    }
    var extraForge = (hasColossusSeal ? 1 : 0) + (matchCfg.mutator === 'tower_haste' ? 1 : 0) + ((this.collMastery && this.collMastery.has48) ? 1 : 0);
    if (extraForge > 0) {
      this.forgeCharge = Math.min(this.forgeMax, this.forgeCharge + extraForge);
    }

    if (FCL.AUDIO && FCL.AUDIO.setBiome) FCL.AUDIO.setBiome(matchCfg.bg || 'bg_lava');
    this.spawnWave(0);
    if (FCL.AUDIO && FCL.AUDIO.setStyleRank) FCL.AUDIO.setStyleRank(0);
    FCL.AUDIO.setMode('battle');
    this.resize();
    this.syncHud();
    this.render();
    this.lastTs = performance.now();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    var isBlockedByModal = function() {
      return typeof document !== 'undefined' && Boolean(document.querySelector('.comic-modal.open'));
    };
    this.isBlockedByModal = isBlockedByModal;
    var hasMO = (typeof MutationObserver !== 'undefined' || typeof WebKitMutationObserver !== 'undefined');
    var loop = function(ts) {
      if (!self.active) { self.rafId = null; return; }
      if (typeof document !== 'undefined' && document.hidden) {
        self.rafId = null;
        return;
      }
      if (self.isBlockedByModal()) {
        if (hasMO) {
          self.rafId = null;
          return;
        }
        self.lastTs = ts;
        self.rafId = requestAnimationFrame(loop);
        return;
      }
      var rawDt = Math.min(0.05, Math.max(0.001, (ts - self.lastTs) / 1000));
      self.lastTs = ts;
      if (!self.paused) {
        self.update(rawDt);
        self.render();
      }
      self.rafId = requestAnimationFrame(loop);
    };
    this._battleLoopFn = loop;
    this.resumeBattleLoop = function() {
      if (!self.active || self.rafId || !self._battleLoopFn) return;
      if (typeof document !== 'undefined' && (document.hidden || self.isBlockedByModal())) return;
      self.lastTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      self.rafId = requestAnimationFrame(self._battleLoopFn);
    };
    if (!this._battleVisBound && typeof document !== 'undefined') {
      this._battleVisBound = true;
      document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
          if (self.rafId) { cancelAnimationFrame(self.rafId); self.rafId = null; }
        } else {
          self.resumeBattleLoop();
        }
      });
    }
    if (!this._battleModalObsBound && typeof document !== 'undefined' && hasMO) {
      this._battleModalObsBound = true;
      var MO = typeof MutationObserver !== 'undefined' ? MutationObserver : WebKitMutationObserver;
      this._battleModalObs = new MO(function() {
        if (!self.active) return;
        if (self.isBlockedByModal()) {
          if (self.rafId) { cancelAnimationFrame(self.rafId); self.rafId = null; }
        } else {
          self.resumeBattleLoop();
        }
      });
      var modals = document.querySelectorAll('.comic-modal');
      for (var mi = 0; mi < modals.length; mi++) {
        this._battleModalObs.observe(modals[mi], { attributes: true, attributeFilter: ['class'] });
      }
    }
    if (typeof document === 'undefined' || (!document.hidden && !this.isBlockedByModal())) {
      this.rafId = requestAnimationFrame(loop);
    }
  },

  stop() {
    this.active = false;
    if (FCL.MOBILE && FCL.MOBILE.setKeepScreenOn) FCL.MOBILE.setKeepScreenOn(false);
    if (this._autoTurnTimer) { clearTimeout(this._autoTurnTimer); this._autoTurnTimer = null; }
    this.activeUnit = null;
    this._lastActiveHero = null;
    this.anim = null;
    this.pendingFollowUp = null;
    this.chapterTitleCard = null;
    this.slowMo = null;
    this.shatterPieces = [];
    this.camRoll = 0;
    this._bossCalloutT = 0;
    this._bossCalloutPartShown = false;
    this._roadTipT = 0;
    this._roadTipCfg = null;
    if (this._duoDomTimer) { clearTimeout(this._duoDomTimer); this._duoDomTimer = null; }
    if (this._duoDomSkipTimer) { clearTimeout(this._duoDomSkipTimer); this._duoDomSkipTimer = null; }
    this._duoDomCtx = null;
    var oldDuoDomS = (typeof document !== 'undefined') ? document.getElementById('fcl-duo-dom-ov') : null;
    if (oldDuoDomS && oldDuoDomS.parentNode) oldDuoDomS.parentNode.removeChild(oldDuoDomS);
    this.eyeClash = null;
    this.duoCine = null;
    this.duoExitFlash = 0;
    this.shadowScytheFx = [];
    this.counterBanner = null;
    this.bossTotem = null;
    this.previewSkillIdx = null;
    var vbS = document.getElementById('view-battle'); if (vbS) vbS.classList.remove('in-cine');
    var stTip = document.getElementById('bat-story-tip'); if (stTip) stTip.classList.add('hidden');
    var dkS = document.getElementById('bat-skill-dock'); if (dkS) { dkS._skillSig = ''; dkS._skillBtns = null; dkS._lastBannerHtml = ''; }
    var infS = document.getElementById('bat-actor-info'); if (infS) infS._lastHtml = '';
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
    if (FCL.AUDIO && FCL.AUDIO.setMode) FCL.AUDIO.setMode('hub');
    if (this.clearBossCallout) this.clearBossCallout();
    if (FCL.POSTFX && FCL.POSTFX.hide) FCL.POSTFX.hide();
    if (FCL.LOADER && FCL.LOADER.releaseBattleTextures) FCL.LOADER.releaseBattleTextures();
  },

  spawnWave(idx) {
    this.waveIdx = idx;
    this._duoUsedThisWave = 0;
    var waveIds = this.cfg.waves[idx] || ['goblin'];
    if (FCL.STATE && FCL.STATE.markEnemiesSeen && !this.isDummy) FCL.STATE.markEnemiesSeen(waveIds);
    var scale = this.cfg.scale || 1.0;
    var self = this;

    var shBoost = this.hasSynergy('iron_bastion') ? 1.15 : 1.0;
    // Stage-start hero passives & Titan Shield relic
    this.heroes.forEach(function(h) {
      if (!h.alive) return;
      if (h.stars >= 2 && h.id === 'bastion') {
        h.shield = Math.max(h.shield, Math.round(h.maxHp * 0.10 * shBoost));
      }
      if (h.relic === 'titan_shield') {
        h.shield = Math.max(h.shield, Math.round(h.maxHp * 0.20 * shBoost));
      }
      if (h.relic === 'chronos_sphere') {
        self.heroes.forEach(function(al) { if (al.alive) al.tm = Math.min(99, (al.tm || 0) + 12); });
      }
      if (h.relic === 'hephaestion_core') {
        h.shield = Math.max(h.shield, Math.round(h.maxHp * 0.12 * shBoost));
      }
      if (h.stars >= 2 && h.id === 'prime_colossus') {
        h.shield = Math.max(h.shield, Math.round(h.maxHp * 0.14 * shBoost));
        self.forgeCharge = Math.min(self.forgeMax, self.forgeCharge + 1);
      }
      if (h.stars >= 2 && h.id === 'astral_architect') {
        h.shield = Math.max(h.shield, Math.round(h.maxHp * 0.16 * shBoost));
        self.forgeCharge = Math.min(self.forgeMax, self.forgeCharge + 1);
        self.addFury(12);
      }
      if (h.stars >= 2 && h.id === 'vulcan') {
        self.heat = Math.min(self.heatMax || 100, (self.heat || 0) + 20);
      }
      if (h.stars >= 2 && h.id === 'vector') {
        h.tm = Math.min(99, (h.tm || 0) + 15);
      }
      if (h.stars >= 2 && h.id === 'selena') {
        self.addFury(12);
        self.heroes.forEach(function(al) { if (al.alive) al.tm = Math.min(99, (al.tm || 0) + 10); });
      }
      if (h.stars >= 2 && h.id === 'freya') {
        h.tm = Math.min(99, (h.tm || 0) + 20);
      }
      if (h.stars >= 2 && h.id === 'chronos_zero') {
        h.tm = Math.min(99, (h.tm || 0) + 18);
        h.shield = Math.max(h.shield, Math.round(h.maxHp * 0.16 * shBoost));
      }
      if (h.stars >= 2 && h.id === 'hephaestion') {
        h.alloyStacks = Math.min(10, (h.alloyStacks || 0) + 1);
        h.shield = Math.max(h.shield, Math.round(h.maxHp * 0.14 * shBoost));
      }
      if (h.relic === 'hephaestion_core' && h.id === 'hephaestion') {
        h.alloyStacks = Math.max(h.alloyStacks || 0, 2);
      }
      if (self.riftWaveShieldPct > 0) {
        h.shield += Math.round(h.maxHp * self.riftWaveShieldPct * shBoost);
      }
      if (self.cardsLv && self.cardsLv.card_aurora_banner) {
        var abLv = self.cardsLv.card_aurora_banner;
        if (self.cleanseUnit) self.cleanseUnit(h, 1);
        h.shield += Math.round(h.maxHp * (0.10 + (abLv - 1) * 0.02) * shBoost);
      }
            if (self.hasRelicSet('set_aegis')) {
        h.shield += Math.round(h.maxHp * 0.12 * self.setMult * shBoost);
      }
      h.crucibleUsed = false;
      h._modGobOrbUsed = false;
    });
    if (this.hasSynergy && this.hasSynergy('time_lords')) {
      this.heroes.forEach(function(hh) { if (hh.alive) hh.tm = Math.min(99, (hh.tm || 0) + 20); });
      this.enemies.forEach(function(ee) { if (ee.alive) ee.tm = Math.max(0, (ee.tm || 0) - 15); });
    }
    if (this.cfg && this.cfg.mutator === 'astral_surge' && this.spawnForgeOrb) {
      this.spawnForgeOrb(idx % 2 === 0 ? 'void' : 'solar');
    }
    if (this.riftZeroCdWaves > 0) {
      this.riftZeroCdWaves--;
      this.heroes.forEach(function(hh) { if (hh.alive && hh.cds) { for (var zc = 0; zc < hh.cds.length; zc++) hh.cds[zc] = 0; } });
    }
    if (this.riftIngotEngine) {
      this.forgeIngots = this.forgeIngotsMax || 5;
    }

    this.enemies = waveIds.map(function(eid, i) {
      var tpl = FCL.CONFIG.ENEMIES[eid] || FCL.CONFIG.ENEMIES.goblin;
      var mut = self.cfg && self.cfg.mutator;
      var pactCnt = (!self.isDummy && !(self.cfg && self.cfg.isPrologue) && self.activePactSeals) ? self.activePactSeals.length : 0;
      var pactHpMult = 1 + pactCnt * 0.10;
      var pactAtkMult = 1 + pactCnt * 0.12;
      var hardAtkMult = (self.cfg && self.cfg.hard && tpl.isBoss) ? 1.14 : 1.0;
      var dOrd = self.cfg && self.cfg.dailyOrderId;
      var dHpMul = (dOrd === 'day_frost_rift') ? 1.15 : 1.0;
      var dAtkMul = (dOrd === 'day_inferno') ? 1.15 : 1.0;
      var bBal = (tpl.isBoss && !self.isRaid && !self.isDummy && !(self.cfg && self.cfg.isPrologue) && FCL.STATE && FCL.STATE.getBossBalance)
        ? FCL.STATE.getBossBalance(tpl.id)
        : { hp: 1.0, atk: 1.0 };
      var hp = (self.isRaid && tpl.isBoss) ? Math.max(4500, Math.round((self.cfg.raidPhaseHp || 9000) * pactHpMult)) : Math.round(tpl.hp * scale * bBal.hp * pactHpMult * dHpMul);
      var mythAtkB = (self.cfg && self.cfg.towerFloor >= 26) ? 1.55 : ((self.cfg && self.cfg.towerFloor >= 21) ? 1.24 : 1.0);
      var baseThreatMul = (!self.isDummy && !(self.cfg && self.cfg.isPrologue)) ? 1.12 : 1.0;
      var atk = Math.round(tpl.atk * scale * bBal.atk * baseThreatMul * mythAtkB * pactAtkMult * hardAtkMult * dAtkMul * (self.riftEnemyAtkMult || 1.0) * (mut === 'boss_rush' ? 1.15 : (mut === 'tower_overheat' ? 1.10 : 1.0)));
      var def = Math.round(tpl.def * (0.75 + scale * 0.25) * (mut === 'tower_break' && !tpl.isBoss ? 1.12 : 1.0));
      var hasPactOmen = Boolean(self.activePactSeals && self.activePactSeals.indexOf('pact_omen') !== -1);
      var hasPactHaste = Boolean(self.activePactSeals && self.activePactSeals.indexOf('pact_haste') !== -1);
      var brkMax = tpl.isBoss ? Math.max(2, (tpl.maxBreak || 5) + (mut === 'tower_break' ? 2 : 0) + (hasPactOmen ? 1 : 0) + (dOrd === 'day_titan_hunt' ? 1 : 0) - (self.riftBreakBonus || 0)) : 0;
      var useLocks = Boolean(tpl.isBoss && !self.isRaid && !self.isDummy && !(self.cfg && self.cfg.isPrologue));
      var pGates = useLocks ? ((tpl.id === 'boss_prime' || tpl.id === 'boss_astral') ? [0.60, 0.25] : [0.50]) : [];
      return {
        uid: 'e_' + idx + '_' + i,
        side: 'enemy',
        slot: i,
        id: tpl.id,
        name: tpl.name,
        cls: tpl.cls,
        asset: tpl.asset,
        isBoss: Boolean(tpl.isBoss),
        isDummy: Boolean(tpl.isDummy),
        baseBreak: brkMax,
        breakCount: 0,
        poiseImmuneTurns: 0,
        maxBreak: brkMax,
        breakPts: brkMax,
        broken: false,
        phaseGates: pGates,
        phaseGateIdx: 0,
        bossTurns: 0,
        omen: null,
        omenBrokenBonusTurns: 0,
        lv: (FCL.STATE && FCL.STATE.calcEnemyLevel) ? FCL.STATE.calcEnemyLevel(scale, tpl.isBoss, idx, tpl.isDummy) : Math.max(1, Math.round((scale - 0.64) * 5.65 + (tpl.isBoss ? 1.2 : 0) + idx * 0.45)),
        maxHp: hp,
        hp: hp,
        hpGhost: hp,
        hpGhostHold: 0,
        shield: 0,
        atk: atk,
        def: def,
        spd: Math.round((tpl.spd + ((self.cfg && self.cfg.towerFloor >= 26) ? 28 : ((self.cfg && self.cfg.towerFloor >= 21) ? 16 : 0))) * (hasPactHaste ? 1.30 : 1.0) * (dOrd === 'day_overclock' ? 1.18 : 1.0) * (self.riftEnemySpdMult || 1.0)),
        crit: 10,
        tm: Math.min(95, Math.max(0, (tpl.isBoss ? 62 : (38 + i * 11)) - (self.bannerId === 'tr_tower' ? 8 : 0) + (hasPactHaste ? 15 : 0))),
        alive: true,
        skills: tpl.skills || [{ name: 'Удар', mult: 1.0 }],
        cds: [0, 0, 0],
        statuses: [],
        x: 0, y: 0, ox: 0, oy: 0, airY: 0, recoilX: 0, tilt: 0, flash: 0, koDir: 1
      };
    });

    // Adventure & Mythic Tower Mutators on Wave Start
    if (this.activePactSeals && this.activePactSeals.indexOf('pact_omen') !== -1) {
      this.enemies.forEach(function(e) {
        if (e.isBoss && self.startBossOmen) self.startBossOmen(e);
      });
    }
    if (this.cfg.mutator === 'frozen_ambush') {
      this.enemies.forEach(function(e) { self.addStatus(e, 'freeze', 2); });
    } else if (this.cfg.mutator === 'tower_overheat') {
      this.enemies.forEach(function(e) { self.addStatus(e, 'burn', 2); });
    } else if (this.cfg.mutator === 'tower_aegis') {
      this.enemies.forEach(function(e) { e.shield = Math.round(e.maxHp * 0.18); });
    } else if (this.cfg.mutator === 'tower_haste') {
      this.enemies.forEach(function(e) { e.spd += 25; });
    }
    if (this.cfg && this.cfg.dailyOrderId === 'day_iron_parry') {
      this.enemies.forEach(function(e) { e.shield = Math.max(e.shield || 0, Math.round(e.maxHp * 0.15)); });
    }

    // Cryo-Colossus passive slows enemies at wave start
    if (this.heroes.some(function(h) { return h.alive && h.id === 'cryo_colossus' && h.stars >= 2; })) {
      this.enemies.forEach(function(e) { e.tm = Math.max(0, e.tm - 20); });
    }
    // Vector 2★ passive: Mecha-Drone marks an enemy at wave start!
    if (this.enemies.length && this.heroes.some(function(h) { return h.alive && h.id === 'vector' && h.stars >= 2; })) {
      var mTgt = this.enemies.find(function(e) { return e.alive && e.isBoss; }) || this.enemies[0];
      if (mTgt && this.addStatus) this.addStatus(mTgt, 'mark', 2);
    }

    this.targetId = this.enemies[0] ? this.enemies[0].uid : null;
    this.layoutUnits();
    if (this.riftBurnWorld) {
      var selfBw = this;
      this.heroes.forEach(function(hh) { if (hh.alive) selfBw.addStatus(hh, 'burn', 2); });
      this.enemies.forEach(function(ee) { if (ee.alive) selfBw.addStatus(ee, 'burn', 3); });
    }
    if (idx === 0) {
      var hasDragonOrb = this.heroes.some(function(h) { return h.alive && h.id === 'ash_dragon' && h.stars >= 2; }) || this.hasSynergy('ash_wings') || (this.cfg && this.cfg.orbBonus);
      if (hasDragonOrb) this.spawnForgeOrb('flame', this.w * 0.49, this.h * 0.64);
      if (this.spireLv >= 5 && this.orbs.length < 2) this.spawnForgeOrb('storm', this.w * 0.54, this.h * 0.56);
      this.waveHeroTurns = 0;
      var selfOrd = this;
      this.heroes.forEach(function(hh) { hh._cardEmberCritUsed = false; });
      if (this.orderId === 'anvil') {
        this.heroes.forEach(function(hh) {
          if (!hh.alive) return;
          var shA = Math.round(hh.maxHp * 0.10);
          selfOrd.addShield(hh, shA);
        });
        this.battleStats.orderProcs = (this.battleStats.orderProcs || 0) + 1;
        this.spawnFloat(this.w * 0.42, this.h * 0.34, 'ОРДЕН: ЩИТ +10%', '#4ce8ff', false);
      }
      if (this.cardsLv && this.cardsLv.card_titan_horn) {
        var thLv = this.cardsLv.card_titan_horn;
        var tmGain = 18 + (thLv - 1) * 4;
        this.heroes.forEach(function(hh) {
          if (!hh.alive) return;
          hh.tm = Math.min(99, (hh.tm || 0) + tmGain);
          selfOrd.addStatus(hh, 'atkUp', 1);
        });
        this.battleStats.cardProcs = (this.battleStats.cardProcs || 0) + 1;
        this.spawnFloat(this.w * 0.42, this.h * 0.42, 'ГОРН: +' + tmGain + '% ХОД!', '#ffd84a', false);
      }
      if (this.relicSets && this.relicSets.length && FCL.AUDIO && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);
      if (FCL.AUDIO && FCL.AUDIO.setMode) FCL.AUDIO.setMode('battle');
      var bnt = FCL.CONFIG.BATTLE_BANTER || {};
      var waveBoss = this.enemies.find(function(e) { return e.isBoss; });
      var mirrorMap = bnt.mirrorClash || {};
      var mirrorHero = null;
      if (waveBoss) {
        for (var mhi = 0; mhi < this.heroes.length; mhi++) {
          var hh = this.heroes[mhi];
          if (!hh.alive || !mirrorMap[hh.id]) continue;
          if ((hh.id === 'lord_lava' && waveBoss.id === 'boss_lava') ||
              (hh.id === 'cryo_colossus' && waveBoss.id === 'boss_cryo') ||
              (hh.id === 'ash_dragon' && waveBoss.id === 'boss_dragon') ||
              (hh.id === 'void_lord' && waveBoss.id === 'boss_void') ||
              (hh.id === 'prime_colossus' && waveBoss.id === 'boss_prime') ||
              (hh.id === 'astral_architect' && waveBoss.id === 'boss_astral')) { mirrorHero = hh; break; }
        }
      }
      var chronosAlly = (waveBoss && waveBoss.id === 'boss_astral')
        ? this.heroes.find(function(hh) { return hh.alive && hh.id === 'chronos_zero'; })
        : null;
      if (chronosAlly && bnt.chronosVsArchitect) {
        this.spawnSpeech(chronosAlly, bnt.chronosVsArchitect.chronos, '#4cf4ff', 2.5);
        this.queueSpeech(waveBoss, bnt.chronosVsArchitect.architect, '#c45cff', 2.7);
      } else if (mirrorHero) {
        this.spawnSpeech(mirrorHero, mirrorMap[mirrorHero.id], '#4ce8ff');
      } else if (waveBoss && bnt.bossTaunt && bnt.bossTaunt[waveBoss.id]) {
        this.spawnSpeech(waveBoss, bnt.bossTaunt[waveBoss.id], '#ff475e');
      } else if (idx === 0 && this.cfg && this.cfg.mode === 'arena' && this.enemies.length && FCL.CONFIG.ARENA_TAUNTS) {
        var arPool = this.cfg.arenaWager ? FCL.CONFIG.ARENA_TAUNTS.wagerIntro : FCL.CONFIG.ARENA_TAUNTS.normalIntro;
        if (arPool && arPool.length) {
          var arLine = arPool[Math.floor(Math.random() * arPool.length)];
          this.spawnSpeech(this.enemies[0], arLine, this.cfg.arenaWager ? '#ff475e' : '#ffd84a', 2.9);
        }
        if (this.cfg.arenaWager && this.showBanner) {
          this.showBanner('СТАВКА ЧЕСТИ ×2 • ЧЕМПИОН ЛИГИ!', '#ff475e', 2.0);
        }
      } else if (idx === 0 && this.heroes.length && bnt.waveStart) {
        var spk = this.heroes[Math.min(1, this.heroes.length - 1)];
        var line0 = bnt.waveStart[spk.id];
        if (line0) this.spawnSpeech(spk, line0, '#ffd826');
      }
    }
    if (this.cfg && this.cfg.isPrologue) {
      if (idx === 0) {
        this.fury = 28;
        this.forgeIngots = 3;
        var pOath = this.cfg.prologueBuff;
        if (pOath && !this._prologueBuffApplied) {
          this._prologueBuffApplied = true;
          var selfPr = this;
          if (pOath === 'shield') {
            this.heroes.forEach(function(hh) {
              if (!hh.alive) return;
              var shAdd = Math.round(hh.maxHp * 0.25);
              hh.shield = Math.min(Math.round(hh.maxHp * 0.60), (hh.shield || 0) + shAdd);
              selfPr.spawnFloat(hh.x, hh.y - 54, '+ЩИТ ' + shAdd, '#62d4ff', false);
            });
            this.showBanner('КЛЯТВА ЩИТА • +25% ЩИТ ОТРЯДУ!', '#62d4ff');
          } else if (pOath === 'fury') {
            this.fury = Math.min(72, (this.fury || 28) + 25);
            this.heroes.forEach(function(hh) {
              if (!hh.alive) return;
              if (selfPr.addStatus) selfPr.addStatus(hh, 'atkUp', 2);
              selfPr.spawnFloat(hh.x, hh.y - 54, '+25% АТК!', '#ff9b38', false);
            });
            this.showBanner('КЛЯТВА МОЛОТА • +25% АТК И +25% ЯРОСТИ!', '#ff9b38');
          }
        }
      } else {
        // Wave 2: preserve Fury from Wave 1, cap at 85 before first Parry so Parry visibly surges Fury to 100%!
        this.fury = Math.max(68, Math.min(85, this.fury || 68));
        this._duoCdT = 0;
      }
      // Squad-relative HP calibration so Prologue is ~40-46s at Lv.1 AND never 1-shot on Lv.15+ replay!
      var prAliveH = this.heroes.filter(function(hh) { return hh.alive; });
      var prAvgAtk = prAliveH.length
        ? (prAliveH.reduce(function(acc, hh) { return acc + (hh.atk || 150); }, 0) / prAliveH.length)
        : 162;
      var prAvgHp = prAliveH.length
        ? (prAliveH.reduce(function(acc, hh) { return acc + (hh.maxHp || 800); }, 0) / prAliveH.length)
        : 800;

      if (idx === 0) {
        // Apply Prologue Bridge Tactic choice (Scene 3: 'hold' vs 'flank')
        var pTac = this.cfg.prologueTactic || 'hold';
        var tmMapW1 = (pTac === 'flank')
          ? { ragnar: 98, iskra: 86, bastion: 76, seraphima: 64 }
          : { bastion: 98, ragnar: 86, iskra: 74, seraphima: 62 };
        var selfTac = this;
        this.heroes.forEach(function(hh) {
          if (!hh.alive) return;
          if (tmMapW1[hh.id] !== undefined) hh.tm = tmMapW1[hh.id];
          if (selfTac.addStatus) {
            selfTac.addStatus(hh, pTac === 'flank' ? 'spdUp' : 'defUp', 2);
          }
        });
        this.enemies.forEach(function(e, ei) {
          var hpK = (e.id === 'goblin') ? 6.8 : 4.6;
          var tgtHp = Math.max(580, Math.round(prAvgAtk * hpK));
          e.maxHp = tgtHp; e.hp = tgtHp; e.hpGhost = tgtHp;
          e.atk = Math.max(95, Math.round(prAvgHp * 0.18));
          e.def = Math.round(e.def * 0.88);
          e.tm = ei === 0 ? 36 : 26;
        });
      } else {
        // Wave 2: LORD LAVA arrives with Poise 3 and telegraphs Wave of Lava right after Bastion's opening blow!
        var tmMapW2 = { bastion: 96, ragnar: 76, iskra: 62, seraphima: 52 };
        this.heroes.forEach(function(hh) {
          if (hh.alive && tmMapW2[hh.id] !== undefined) hh.tm = tmMapW2[hh.id];
        });
        this.enemies.forEach(function(e) {
          if (e.isBoss) {
            var bossHp = Math.max(4700, Math.round(prAvgAtk * 33.5));
            e.maxHp = bossHp; e.hp = bossHp; e.hpGhost = bossHp;
            e.atk = Math.max(150, Math.round(prAvgHp * 0.26));
            e.def = Math.round(e.def * 0.82);
            e.maxBreak = 4; e.breakPts = 4;
            e.name = 'ЛОРД ЛАВЫ';
            e.tm = 84;
            e.cds = [0, 0];
            e.intent = {
              pickIdx: 1, sk: e.skills[1] || e.skills[0],
              isAoe: true, isSupport: false, isLethal: true,
              targetUid: null, label: 'ВОЛНА ЛАВЫ!'
            };
          }
        });
      }
    }
    this.weakZone = null;
    this.weakZoneCd = (this.orderId === 'eclipse') ? 0 : 1;
    this.bossTotem = null;
    this.refreshEnemyIntents();
    var bossUnit = this.enemies.find(function(e) { return e.isBoss; });
    var hasBoss = Boolean(bossUnit);
    var totalW = this.cfg.waves.length;
    if (hasBoss) {
      if (this.initBossParts) this.initBossParts(bossUnit);
      var cMeta = (this.BOSS_CINEMA_META && this.BOSS_CINEMA_META[bossUnit.id]) || {
        splash: 'splash_boss_lava', sub: 'БОСС-КОЛОСС', col: '#ff7b1c', burst: 'anim_boss_rage_burst',
        threat: 'СЛОМАЙ ЧАСТИ БРОНИ И ПРОБЕЙ ЩИТЫ СТОЙКОСТИ'
      };
      // Warm boss 2K splash art immediately into this.imgs
      if (cMeta.splash && FCL.CONFIG && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[cMeta.splash] && this.imgs && !this.imgs[cMeta.splash]) {
        var spIm = new Image();
        spIm.src = FCL.CONFIG.ASSETS[cMeta.splash];
        this.imgs[cMeta.splash] = spIm;
      }
      var seenMap = (FCL.STATE && FCL.STATE.meta) ? (FCL.STATE.meta.seenBossCinema || (FCL.STATE.meta.seenBossCinema = {})) : {};
      var isFirstCine = !seenMap[bossUnit.id] && !(this.cfg && this.cfg.isPrologue);
      if (isFirstCine && FCL.STATE && FCL.STATE.save) {
        seenMap[bossUnit.id] = true;
        FCL.STATE.save();
      }
      FCL.AUDIO.playBuf('horn', 0.58, 0.90, 0, 0.35, 0.55);
      bossUnit.oy = 0;
      bossUnit.airY = -210;
      this.enemies.forEach(function(e, ei) {
        if (!e.isBoss) {
          e.entryFromX = 210 + ei * 38;
          e.ox = e.entryFromX;
        }
      });
      var biFast = this.isFastCinema ? this.isFastCinema() : false;
      var fullDur = (isFirstCine && !biFast) ? 4.60 : (biFast ? 1.45 : 2.20);
      var act1End = (isFirstCine && !biFast) ? 2.10 : (biFast ? 0.55 : 0.90);
      var act2End = (isFirstCine && !biFast) ? 2.35 : (biFast ? 0.72 : 1.10);
      var vsEnd   = (isFirstCine && !biFast) ? 3.80 : (biFast ? 1.25 : 1.88);
      this.bossIntro = {
        boss: bossUnit, meta: cMeta, isFull: isFirstCine && !biFast, isFast: biFast,
        t: 0, dur: fullDur, act1End: act1End, act2End: act2End, vsEnd: vsEnd,
        slammed: false, vsSounded: false
      };
      this.battleEntryFadeT = 0;
      this.phase = 'boss_intro';
      this.setCamFocus(this.w * 0.56, this.h * 0.56, 1.10);
      var vbBi = document.getElementById('view-battle');
      if (vbBi) vbBi.classList.add('in-cine');
      this.syncHud();
      return;
    }
    // Non-boss wave: real dash-in from right edge (+ crisp hero jog-in on Wave 1!)
    this.enemies.forEach(function(e, ei) {
      e.entryFromX = 230 + ei * 40;
      e.ox = e.entryFromX;
      e.oy = 0;
      e.airY = 0;
      e.tilt = -0.14;
    });
    this.heroes.forEach(function(h, hi) {
      if (!h.alive) return;
      if (idx === 0) {
        h.entryFromX = -(88 + hi * 18);
        h.ox = h.entryFromX;
        h.tilt = 0.12;
      } else {
        h.entryFromX = 0;
        h.ox = 0;
        h.oy = 0;
        h.airY = 0;
        h.tilt = 0;
      }
    });
    var mutObj = (idx === 0 && this.cfg && this.cfg.mutator && FCL.CONFIG.TOWER_MUTATORS) ? FCL.CONFIG.TOWER_MUTATORS[this.cfg.mutator] : null;
    this.showBanner(
      mutObj ? ('ВОЛНА 1/' + totalW + ' • ' + mutObj.name) : ('ВОЛНА ' + (idx + 1) + ' ИЗ ' + totalW),
      mutObj ? mutObj.col : '#ffd826',
      mutObj ? 1.10 : 0.78
    );
    this.phase = 'intro';
    this.introT = 0;
    this.introDur = 0.58 / (this.speedMult > 1 ? 1.35 : 1.0);
    this.phaseT = this.introDur;
    this.syncHud();
  },

  layoutUnits() {
    var w = this.w, h = this.h;
    // v16.7 Spacious 2-Row Vanguard/Backline Valley Formation: zero left-rock clip, zero HP-bar collision!
    // v18.5.13 20:9 Safe Valley Formation: bottom row lifted cleanly above #battle-dock
    var hPos = [
      { rx: 0.455, ry: 0.785, d: 1.02 },
      { rx: 0.365, ry: 0.635, d: 0.93 },
      { rx: 0.198, ry: 0.630, d: 0.90 },
      { rx: 0.270, ry: 0.792, d: 0.98 }
    ];
    if (this.heroes.length <= 3) {
      hPos = [
        { rx: 0.440, ry: 0.780, d: 1.05 },
        { rx: 0.320, ry: 0.640, d: 0.96 },
        { rx: 0.195, ry: 0.745, d: 1.00 }
      ];
    }
    this.heroes.forEach(function(u, i) {
      var p = hPos[i % hPos.length];
      u.x = Math.round(w * p.rx);
      u.y = Math.round(h * p.ry);
      u.depthScale = p.d;
    });

    var foes = this.enemies;
    var n = foes.length;
    var bossIdx = -1;
    for (var bi = 0; bi < n; bi++) {
      if (foes[bi] && foes[bi].isBoss) { bossIdx = bi; break; }
    }
    var assigned = new Array(n);
    if (n === 1) {
      var isB1 = bossIdx === 0;
      assigned[0] = { rx: isB1 ? 0.745 : 0.71, ry: isB1 ? 0.77 : 0.63, d: isB1 ? 1.04 : 1.04 };
    } else if (n === 2) {
      if (bossIdx !== -1) {
        assigned[bossIdx] = { rx: 0.72, ry: 0.73, d: 1.05 };
        assigned[1 - bossIdx] = { rx: 0.56, ry: 0.53, d: 0.90 };
      } else {
        assigned[0] = { rx: 0.60, ry: 0.54, d: 0.94 };
        assigned[1] = { rx: 0.79, ry: 0.63, d: 1.02 };
      }
    } else if (n === 3) {
      if (bossIdx !== -1) {
        assigned[bossIdx] = { rx: 0.695, ry: 0.70, d: 1.02 };
        var flank2 = [
          { rx: 0.545, ry: 0.51, d: 0.86 },
          { rx: 0.835, ry: 0.55, d: 0.90 }
        ];
        var fi = 0;
        for (var ei = 0; ei < n; ei++) {
          if (ei !== bossIdx) assigned[ei] = flank2[fi++];
        }
      } else {
        assigned[0] = { rx: 0.555, ry: 0.52, d: 0.88 };
        assigned[1] = { rx: 0.695, ry: 0.58, d: 0.96 };
        assigned[2] = { rx: 0.83,  ry: 0.64, d: 1.00 };
      }
    } else {
      var std4 = [
        { rx: 0.55,  ry: 0.51, d: 0.86 },
        { rx: 0.68,  ry: 0.57, d: 0.94 },
        { rx: 0.825, ry: 0.63, d: 0.98 },
        { rx: 0.645, ry: 0.45, d: 0.82 }
      ];
      if (bossIdx !== -1) {
        assigned[bossIdx] = { rx: 0.70, ry: 0.63, d: 1.02 };
        var fi4 = 0;
        var esc3 = [
          { rx: 0.545, ry: 0.51, d: 0.84 },
          { rx: 0.83,  ry: 0.54, d: 0.88 },
          { rx: 0.63,  ry: 0.44, d: 0.80 }
        ];
        for (var ei4 = 0; ei4 < n; ei4++) {
          if (ei4 !== bossIdx) assigned[ei4] = esc3[fi4++ % esc3.length];
        }
      } else {
        for (var j = 0; j < n; j++) assigned[j] = std4[j % std4.length];
      }
    }
    foes.forEach(function(u, i) {
      var p = assigned[i] || { rx: 0.70, ry: 0.58, d: 0.96 };
      u.x = Math.round(w * p.rx);
      u.y = Math.round(h * p.ry);
      u.depthScale = p.d;
    });
  },

  showBanner(txt, col, dur) {
    this.bannerText = txt;
    this.bannerCol = col || '#ffd826';
    this.bannerT = dur || 1.1;
  },

  getUnitStatus(u, stId) {
    if (!u || !u.statuses) return null;
    return u.statuses.find(function(s) { return s.id === stId; }) || null;
  },

  getCoalitionCounts() {
    return (this.activeCoalitions && this.activeCoalitions.counts) ? this.activeCoalitions.counts : { flame: 0, frost: 0, storm: 0, earth: 0 };
  },

  hasCoalition(cid) {
    return Boolean(this.activeCoalitions && this.activeCoalitions.activeIds && this.activeCoalitions.activeIds.indexOf(cid) !== -1);
  },

  lightApexOrb(u, preferredCid) {
    if (!u || !u.alive || !u.isApex || !u.apexOrbs || u.apexGold) return false;
    var order = ['flame', 'frost', 'storm', 'earth'];
    var pick = (preferredCid && u.apexOrbs[preferredCid] === false) ? preferredCid : null;
    if (!pick) {
      for (var i = 0; i < order.length; i++) {
        if (!u.apexOrbs[order[i]]) { pick = order[i]; break; }
      }
    }
    if (!pick) return false;
    u.apexOrbs[pick] = true;
    var colMap = { flame: '#ff6e26', frost: '#4ce8ff', storm: '#c45cff', earth: '#ffd84a' };
    var nameMap = { flame: 'ПЛАМЯ', frost: 'МОРОЗ', storm: 'МОЛНИЯ', earth: 'ЗЕМЛЯ' };
    var litCnt = order.filter(function(k) { return u.apexOrbs[k]; }).length;
    if (this.spawnRing) this.spawnRing(u.x, u.y - 36, colMap[pick] || '#ffd84a', 10, 62);
    if (this.spawnFloat) this.spawnFloat(u.x, u.y - 72, 'СФЕРА ' + nameMap[pick] + ' (' + litCnt + '/4)', colMap[pick] || '#ffd84a', false);
    if (litCnt < 4 && FCL.AUDIO && FCL.AUDIO.elementOrbGain) FCL.AUDIO.elementOrbGain(litCnt, pick, this.unitPan ? this.unitPan(u) : 0);
    if (litCnt >= 4) {
      this.triggerApexGoldenAwakening(u);
    }
    return true;
  },

  triggerApexGoldenAwakening(u) {
    if (!u || !u.alive || !u.isApex || u.apexGold) return false;
    u.apexGold = true;
    u.asset = 'hero_apex_gold';
    u.atk = Math.round((u.atk || 280) * 1.28);
    u.crit = Math.min(95, (u.crit || 32) + 20);
    if (u.cds) {
      for (var ci = 0; ci < u.cds.length; ci++) u.cds[ci] = 0;
    }
    if (this.addShield) this.addShield(u, Math.round(u.maxHp * 0.35));
    if (this.addFury) this.addFury(25);
    if (this.battleStats) this.battleStats.apexAwakened = true;
    this.shake = Math.max(this.shake || 0, 14);
    this.impactFlash = Math.max(this.impactFlash || 0, 0.45);
    this.speedLinesT = Math.max(this.speedLinesT || 0, 0.65);
    this.speedLinesCol = '#ffd84a';
    if (this.spawnRing) this.spawnRing(u.x, u.y - 38, '#ffd84a', 18, 128);
    if (this.spawnBurst) this.spawnBurst(u.x, u.y - 42, '#ffd84a', 54);
    if (this.spawnComicWord) this.spawnComicWord(u.x, u.y - 88, 'ЗОЛОТОЕ ПРОБУЖДЕНИЕ!', '#ffd84a');
    if (FCL.AUDIO && FCL.AUDIO.apexAscend) FCL.AUDIO.apexAscend(this.unitPan ? this.unitPan(u) : 0); else if (FCL.AUDIO && FCL.AUDIO.duoUlt) FCL.AUDIO.duoUlt();
    // Anti-softlock: only fire anime cut-in if battle hasn't already ended!
    if (this.phase !== 'ended' && this.phase !== 'victory_salute' && this.triggerCutIn && !this.duoCine && !this.duoCutIn && !this.eyeClash) {
      this.triggerCutIn('hero_apex', 'АУРЕЛИОН: ЗОЛОТОЕ ПРОБУЖДЕНИЕ!', '#ffd84a', 'hero');
    }
    if (this.syncHud) this.syncHud();
    return true;
  },

  addCoalitionCharge(cid, amt) {
    if (cid && this.coalitionCharges && this.coalitionCharges[cid] !== undefined) {
      this.coalitionCharges[cid] = Math.min(9, (this.coalitionCharges[cid] || 0) + (amt || 1));
    }
    if (this.heroes && this.heroes.length) {
      var selfAp = this;
      this.heroes.forEach(function(hh) {
        if (hh && hh.alive && hh.isApex && !hh.apexGold) {
          selfAp.lightApexOrb(hh, (cid && cid !== 'apex') ? cid : null);
        }
      });
    }
  },

  triggerEarthCoalitionShield(reasonLabel) {
    if (this._inCoalitionProc || !this.hasCoalition('earth')) return;
    this._inCoalitionProc = true;
    try {
      var selfE = this;
      this.heroes.forEach(function(hh) {
        if (!hh || !hh.alive) return;
        if (selfE.addShield) selfE.addShield(hh, Math.round(hh.maxHp * 0.12));
        if (selfE.cleanseUnit) selfE.cleanseUnit(hh, 1);
        if (selfE.spawnRing) selfE.spawnRing(hh.x, hh.y - 20, '#e6b84c', 10, 56);
      });
      if (this.battleStats) this.battleStats.coalitionProcs = (this.battleStats.coalitionProcs || 0) + 1;
      if (this.spawnFloat) this.spawnFloat(this.w * 0.28, this.h * 0.36, reasonLabel || 'ЗЕМЛЯ: БАСТИОН +12% ЩИТ!', '#e6b84c', true);
    } finally {
      this._inCoalitionProc = false;
    }
  },

  addStatus(u, stId, dur) {
    if (u && u.isBoss && !u.broken && stId === 'stun') { this.spawnFloat(u.x, u.y - 54, 'СТОЙКОСТЬ БОССА!', '#ffd826', false); return; }
    if (!u || !u.alive) return;
    var ex = this.getUnitStatus(u, stId);
    if (ex) { ex.dur = Math.max(ex.dur, dur); }
    else { u.statuses.push({ id: stId, dur: dur }); }
    // Phase 6 (v12.0): Check Elemental Reactions on opposing statuses
    if (!this._inReaction && u.side === 'enemy' && this.checkElementalReaction) {
      this.checkElementalReaction(u, stId);
    }
    // v18.5.17 Rule-Breaker Synergy: Vanguard Forge -> Applying Mark triggers free Drone Salvo (once/hero turn)!
    if (!this._inReaction && !this._inSynProc && !this._synVanguardUsed && stId === 'mark' && u.side === 'enemy' && u.alive && this.hasSynergy && this.hasSynergy('vanguard_forge')) {
      var vShooter = (this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive)
        ? this.activeUnit
        : (this.heroes && this.heroes.find(function(hh) { return hh.alive && (hh.id === 'vector' || hh.id === 'vulcan' || hh.id === 'selena' || hh.id === 'freya'); }));
      if (vShooter) {
        this._synVanguardUsed = true;
        this._inSynProc = true;
        try {
          var sDmg = Math.max(32, Math.round((vShooter.atk || 150) * 0.45));
          if (u.isBoss) sDmg = Math.min(sDmg, Math.max(90, Math.round(u.maxHp * 0.10)));
          if (this.spawnBolt) this.spawnBolt(vShooter.x + 16, vShooter.y - 42, u.x, u.y - 26, '#38e8ff', 3);
          if (this.applyDirectDmg) this.applyDirectDmg(u, sDmg, '#38e8ff', 'ЗАЛП АВАНГАРДА!');
          if (this.addFury) this.addFury(8);
          if (this.battleStats) this.battleStats.synProcs = (this.battleStats.synProcs || 0) + 1;
          if (this.spawnFloat) this.spawnFloat(vShooter.x, vShooter.y - 76, 'ЗАЛП ДРОНА +8 ЯР.!', '#38e8ff', false);
        } finally { this._inSynProc = false; }
      }
    }
    // v20.0.4 Stage 5: Flame Coalition (2+ Flame) -> Every 2nd Burn triggers AoE Slag Burst (26% ATK) + 12 Heat!
    if (!this._inReaction && !this._inCoalitionProc && stId === 'burn' && u.side === 'enemy' && this.hasCoalition && this.hasCoalition('flame')) {
      this._coalitionBurnCnt = (this._coalitionBurnCnt || 0) + 1;
      if (this._coalitionBurnCnt % 2 === 0) {
        var fActor = (this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive)
          ? this.activeUnit
          : (this.heroes && this.heroes.find(function(hh) { return hh.alive && hh.coalition === 'flame'; }));
        var liveFoes = (this.enemies || []).filter(function(ee) { return ee && ee.alive; });
        if (fActor && liveFoes.length) {
          this._inCoalitionProc = true;
          try {
            var selfFl = this;
            liveFoes.forEach(function(fe) {
              var flDmg = Math.max(24, Math.round((fActor.atk || 150) * 0.26));
              if (fe.isBoss) flDmg = Math.min(flDmg, Math.max(80, Math.round(fe.maxHp * 0.09)));
              if (selfFl.spawnRing) selfFl.spawnRing(fe.x, fe.y - 24, '#ff6e26', 10, 62);
              if (selfFl.applyDirectDmg) selfFl.applyDirectDmg(fe, flDmg, '#ff6e26', 'ПЕПЕЛЬНЫЙ НАКАЛ!');
            });
            if (this.addHeat) this.addHeat(12);
            if (this.battleStats) this.battleStats.coalitionProcs = (this.battleStats.coalitionProcs || 0) + 1;
            if (this.spawnFloat) this.spawnFloat(fActor.x, fActor.y - 74, 'ПЛАМЯ: +12 ЖАРА!', '#ff6e26', false);
          } finally { this._inCoalitionProc = false; }
        }
      }
    }
  },

  addForgeIngots(delta, fxUnit) {
    var d = Math.round(Number(delta) || 0);
    if (!d) return 0;
    var maxI = this.forgeIngotsMax || 5;
    var prev = (typeof this.forgeIngots === 'number') ? this.forgeIngots : 3;
    var next = Math.max(0, Math.min(maxI, prev + d));
    this.forgeIngots = next;
    if (this.boostLv > next) this.boostLv = next;
    var diff = next - prev;
    if (diff > 0 && fxUnit && this.spawnFloat) {
      this.spawnFloat(fxUnit.x, fxUnit.y - 78, '+' + diff + ' СЛИТОК', '#ffae36', false);
    }
    return diff;
  },

  isHeroSkillUnlocked(u, sk) {
    if (!sk || sk.passive) return false;
    if (sk.timedRing || sk.unlockStar === 3) return true; // v1.4.0: ALL 21 Hero Ultimates (incl. Seraphima) unlocked from ★1!
    return !(sk.unlockStar && (!u || (u.stars || 1) < sk.unlockStar));
  },

  getSkillIngotCost(u, slotIdx) {
    if (!u || !u.skills) return 0;
    var sk = u.skills[slotIdx];
    if (!sk || sk.passive || slotIdx === 0) return 0;
    if (sk.timedRing || sk.isUlt || slotIdx >= 3) {
      return (u.stars >= 3) ? 1 : 2;
    }
    return 1;
  },

  cycleForgeBoost(targetLv) {
    if (this.phase !== 'player_input' || this.autoMode || !this.activeUnit || this.activeUnit.side !== 'hero') return;
    var maxB = Math.min(3, this.forgeIngots || 0);
    if (maxB <= 0) {
      this.boostLv = 0;
      if (FCL.AUDIO) FCL.AUDIO.click();
      this.syncHud();
      return;
    }
    if (typeof targetLv === 'number') {
      this.boostLv = (this.boostLv === targetLv) ? 0 : Math.min(maxB, Math.max(0, targetLv));
    } else {
      this.boostLv = (this.boostLv >= maxB) ? 0 : (this.boostLv + 1);
    }
    if (FCL.AUDIO && FCL.AUDIO.playBuf) {
      FCL.AUDIO.playBuf('anvil', 0.28 + this.boostLv * 0.10, 0.96 + this.boostLv * 0.14);
    } else if (FCL.AUDIO) {
      FCL.AUDIO.click();
    }
    if (this.boostLv > 0 && this.activeUnit) {
      var bCols = ['#ffd84a', '#ffae36', '#ff6428', '#fff4a8'];
      this.spawnRing(this.activeUnit.x, this.activeUnit.y - 26, bCols[this.boostLv], 10, 44 + this.boostLv * 14);
    }
    this.syncHud();
  },

  getBattleHeroEmotionQuad(u) {
    if (!u || u.side !== 'hero') return null;
    var sMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTION_SHEETS) || {};
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var sk = sMap[u.id] || sMap[u.asset];
    if (!sk || !A[sk]) return null;
    var hpR = u.hp / Math.max(1, u.maxHp);
    var quad = [0, 0];
    var isBossBrk = Boolean(this.enemies && this.enemies.some(function(e) { return e.alive && e.isBoss && e.broken; }));
    if ((this.phase === 'animating' && this.anim && this.anim.actor === u) || (this.activeUnit === u && (this.boostLv || 0) >= 2)) {
      quad = [1, 0]; // fierce / rage
    } else if (hpR < 0.40) {
      quad = [0, 1]; // strained / hurt
    } else if ((this.comboChain || 0) >= 3 || isBossBrk) {
      quad = [1, 1]; // proud / confident
    }
    return { src: A[sk], bx: quad[0] ? '100%' : '0%', by: quad[1] ? '100%' : '0%' };
  },

  BOSS_CINEMA_META: {
    boss_lava:   { splash: 'splash_boss_lava',   sub: 'ПАЛАЧ ВТОРОЙ ШТОЛЬНИ',   col: '#ff6a1c', burst: 'anim_boss_rage_burst', threat: 'СЛОМАЙ МОЛОТ — ОТКЛЮЧИШЬ ОЖОГ КНОПОК И −22% АОЕ' },
    boss_cryo:   { splash: 'splash_boss_cryo',   sub: 'СТРАЖ ВЕЧНОЙ МЕРЗЛОТЫ',  col: '#3ce8ff', burst: 'anim_aura_freeze',     threat: 'СЛОМАЙ КРИСТАЛЛ — ОТКЛЮЧИШЬ ЗАМОРОЗКУ КНОПОК' },
    boss_dragon: { splash: 'splash_boss_dragon', sub: 'ВЛАДЫКА ПЕПЕЛЬНОГО НЕБА',col: '#ff9426', burst: 'anim_boss_rage_burst', threat: 'СЛОМАЙ КРЫЛЬЯ — ОТКЛЮЧИШЬ ПОРЫВ И −18% СКР' },
    boss_void:   { splash: 'splash_boss_void',   sub: 'ТЕНЬ ПЕРВОГО РАЗЛОМА',   col: '#c45cff', burst: 'anim_void_portal',     threat: 'СЛОМАЙ КОПЬЁ — СНИМЕШЬ ПЕЛЕНУ ПУСТОТЫ И −20% АТК' },
    boss_prime:  { splash: 'splash_boss_prime',  sub: 'СЕРДЦЕ ПЕРВОГО ГОРНА',   col: '#ffd84a', burst: 'anim_shockwave_ring',  threat: 'СЛОМАЙ ПЕРВОМОЛОТ — ОТКЛЮЧИШЬ ПРОБОЙ ЩИТОВ' },
    boss_astral: { splash: 'splash_boss_astral', sub: 'ТВОРЕЦ ЧЕРТЕЖА МИРА',    col: '#b868ff', burst: 'anim_sky_thunder',     threat: 'СЛОМАЙ АСТРОЛЯБИЮ — ОСТАНОВИШЬ СБОЙ ОЧЕРЕДИ' }
  },

  BOSS_PARTS_DEFS: {
    boss_lava: [
      { id: 'lava_hammer', name: 'МОЛОТ МАГМЫ',   short: 'МОЛОТ',   hpPct: 0.28, rx: -0.26, ry: -0.56, col: '#ff7a28', effect: 'no_burn_slot',  breakDesc: 'НЕТ ОЖОГА КНОПОК • −22% АОЕ' },
      { id: 'lava_core',   name: 'РЕАКТОР ГРУДИ', short: 'РЕАКТОР', hpPct: 0.30, rx:  0.04, ry: -0.44, col: '#ffd84a', effect: 'core_blast',    breakDesc: 'ВЗРЫВ −12% HP • +22% УРОН' }
    ],
    boss_cryo: [
      { id: 'cryo_crystal', name: 'КРИСТАЛЛ ПЛЕЧА', short: 'КРИСТАЛЛ', hpPct: 0.28, rx:  0.22, ry: -0.66, col: '#5ef2ff', effect: 'no_freeze_slot', breakDesc: 'НЕТ ЗАМОРОЗКИ КНОПОК' },
      { id: 'cryo_shell',   name: 'ЛЕДЯНОЙ ПАНЦИРЬ',short: 'ПАНЦИРЬ',  hpPct: 0.30, rx: -0.06, ry: -0.42, col: '#9ceeff', effect: 'shatter_def',    breakDesc: 'ЩИТ СОРВАН • −30% ЗАЩ' }
    ],
    boss_dragon: [
      { id: 'dragon_wings', name: 'КРЫЛЬЯ ПЕПЛА',   short: 'КРЫЛЬЯ',   hpPct: 0.28, rx:  0.24, ry: -0.64, col: '#ff9632', effect: 'no_dragon_gust', breakDesc: 'НЕТ ПОРЫВА • −18% СКР' },
      { id: 'dragon_maw',   name: 'ОГНЕННАЯ ПАСТЬ', short: 'ПАСТЬ',    hpPct: 0.30, rx: -0.22, ry: -0.54, col: '#ff4e28', effect: 'weak_breath',    breakDesc: '−25% ДЫХАНИЕ • +2 СЛИТКА' }
    ],
    boss_void: [
      { id: 'void_spear', name: 'КОПЬЁ БЕЗДНЫ',    short: 'КОПЬЁ',  hpPct: 0.28, rx: -0.26, ry: -0.58, col: '#d668ff', effect: 'no_void_shroud', breakDesc: 'НЕТ ПЕЛЕНЫ • −20% АТК' },
      { id: 'void_seal',  name: 'ПЕЧАТЬ РАЗЛОМА',  short: 'ПЕЧАТЬ', hpPct: 0.30, rx:  0.06, ry: -0.44, col: '#9c4cff', effect: 'react_vuln',     breakDesc: '+25% РЕАКЦИИ • −1 СТОЙК.' }
    ],
    boss_prime: [
      { id: 'prime_hammer', name: 'ПЕРВОМОЛОТ',    short: 'МОЛОТ',  hpPct: 0.28, rx: -0.26, ry: -0.62, col: '#ffe266', effect: 'no_pierce',  breakDesc: 'НЕТ ПРОБОЯ ЩИТОВ • −20% АТК' },
      { id: 'prime_heart',  name: 'СЕРДЦЕ ГОРНА',  short: 'СЕРДЦЕ', hpPct: 0.30, rx:  0.04, ry: -0.44, col: '#ff9e2c', effect: 'prime_vuln', breakDesc: '+22% УРОН • +2 СЛИТКА' }
    ],
    boss_astral: [
      { id: 'astral_ring',    name: 'АСТРОЛЯБИЯ',       short: 'АСТРОЛЯБ.', hpPct: 0.28, rx:  0.24, ry: -0.68, col: '#c47cff', effect: 'no_glitch',   breakDesc: 'НЕТ СБОЯ ХОДА • −18% СКР' },
      { id: 'astral_halberd', name: 'АЛЕБАРДА РАЗЛОМА', short: 'АЛЕБАРДА',  hpPct: 0.30, rx: -0.24, ry: -0.52, col: '#ffe078', effect: 'weak_astral', breakDesc: '−22% АТК • −1 СТОЙК.' }
    ]
  },

  initBossParts(boss) {
    if (!boss || !boss.isBoss || this.isDummy) return;
    var defs = this.BOSS_PARTS_DEFS && this.BOSS_PARTS_DEFS[boss.id];
    if (!defs || !defs.length) return;
    boss.parts = defs.map(function(d) {
      var mhp = Math.max(240, Math.round(boss.maxHp * (d.hpPct || 0.28)));
      return {
        id: d.id, name: d.name, short: d.short, col: d.col,
        rx: d.rx || 0, ry: d.ry || -0.50,
        effect: d.effect, breakDesc: d.breakDesc,
        hp: mhp, maxHp: mhp, broken: false
      };
    });
    boss.targetPartIdx = 0;
    boss.brokenEffects = {};
    boss.partVuln = 0;
  },

  isBossPartBroken(boss, effKey) {
    return Boolean(boss && boss.brokenEffects && boss.brokenEffects[effKey]);
  },

  getBossPartScreenPos(boss, partIdx) {
    if (!boss || !boss.alive || !boss.parts || !boss.parts[partIdx]) return null;
    var pt = boss.parts[partIdx];
    var sprH = Math.round(Math.min(this.w * 0.25, this.h * 0.48) * (boss.depthScale || 1.0));
    return {
      x: Math.round((boss.x + (boss.ox || 0)) + sprH * (pt.rx || 0)),
      y: Math.round((boss.y + (boss.oy || 0) + (boss.airY || 0)) + sprH * (pt.ry || -0.5))
    };
  },

  selectBossPart(partIdx, showToast) {
    var boss = this.enemies && this.enemies.find(function(e) { return e && e.alive && e.isBoss; });
    if (!boss || !boss.parts || !boss.parts[partIdx]) return;
    if (boss.parts[partIdx].broken) return;
    boss.targetPartIdx = partIdx;
    this.selectedEnemy = boss;
    this.targetId = boss.uid;
    if (showToast) {
      var pt = boss.parts[partIdx];
      var pos = this.getBossPartScreenPos(boss, partIdx);
      if (pos) {
        this.spawnRing(pos.x, pos.y, pt.col || '#ffd84a', 8, 36);
        this.spawnFloat(pos.x, pos.y - 22, 'ФОКУС: ' + pt.short + '!', pt.col || '#ffd84a', false);
      }
    }
    if (FCL.AUDIO) FCL.AUDIO.click();
    this.syncHud();
  },

  damageBossPart(boss, dmg, isAoe, boostLv, actor) {
    if (!boss || !boss.alive || !boss.isBoss || !boss.parts || !boss.parts.length || dmg <= 0) return;
    // Honest AUTO does not focus parts (only light 22% incidental chip!)
    var autoMult = this.autoMode ? 0.22 : (isAoe ? 0.45 : 1.0);
    var focusMult = (!this.autoMode && (boostLv || 0) > 0) ? (1.0 + boostLv * 0.18) : 1.0;
    var partDmg = Math.max(1, Math.round(dmg * autoMult * focusMult));

    // Pick targeted alive part (fallback to other alive part)
    var pIdx = (typeof boss.targetPartIdx === 'number') ? boss.targetPartIdx : 0;
    var part = boss.parts[pIdx];
    if (!part || part.broken) {
      part = boss.parts.find(function(p) { return !p.broken; });
      if (!part) return;
      boss.targetPartIdx = boss.parts.indexOf(part);
    }
    part.hp = Math.max(0, part.hp - partDmg);
    if (part.hp > 0) return;

    // PART SHATTERED! (Monster Hunter / Limbus Company payoff!)
    part.broken = true;
    boss.brokenEffects = boss.brokenEffects || {};
    boss.brokenEffects[part.effect] = true;
    if (this.battleStats) this.battleStats.partsBroken = (this.battleStats.partsBroken || 0) + 1;

    // Auto-switch target to remaining intact part if any
    var nextAlive = boss.parts.findIndex(function(p) { return !p.broken; });
    boss.targetPartIdx = nextAlive;

    // Cinematic Impact Frame + Splinter + Sound + Forge Ingot + Poise break!
    this.impactFrameT = Math.max(this.impactFrameT || 0, 0.075);
    this.impactKind = 'gold';
    this.impactX = boss.x;
    this.impactY = boss.y - 38;
    this.hitStop = Math.max(this.hitStop || 0, 0.088);
    this.shake = Math.max(this.shake || 0, 15);
    this.spawnShards(boss.x, boss.y - 38, part.col || '#ffd84a', 20, true, boss.y + 6);
    this.spawnRing(boss.x, boss.y - 34, part.col || '#ffd84a', 16, 118);
    if (this.spawnArmorSplinter) this.spawnArmorSplinter(boss);
    if (this.triggerSlowMo) this.triggerSlowMo(0.24, 0.36, 0.44);
    this.camRoll = -0.032;
    if (FCL.AUDIO && FCL.AUDIO.impactMicroSilence) FCL.AUDIO.impactMicroSilence(40);
    if (this.setCamFocus) this.setCamFocus(boss.x, boss.y - 42, 1.14);
    if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('break_shatter', 0.78, 1.05, 0, this.unitPan(boss), 0.45);
    if (this.addForgeIngots) this.addForgeIngots(this.riftChainShatter ? 2 : 1, actor || this.heroes[0]);
    if (this.riftChainShatter) {
      this.heroes.forEach(function(hh) {
        if (!hh.alive || !hh.cds) return;
        for (var ciC = 0; ciC < hh.cds.length; ciC++) if (hh.cds[ciC] > 0) hh.cds[ciC]--;
      });
      if (!this.pendingFollowUp && boss.alive) {
        var csPool = this.heroes.filter(function(hh) { return hh.alive && hh !== actor; });
        if (csPool.length) this.pendingFollowUp = { hero: csPool[0], target: boss, fromReaction: true };
      }
      this.spawnFloat(boss.x, boss.y - 102, 'ЦЕПНОЙ СЛОМ: -1 КД!', '#ffd84a', true);
    }
    if (this.addStylePoints) this.addStylePoints(24, 'СЛОМ: ' + part.short, part.col || '#ffd84a');
    if (this.enqueueCombatEvent) this.enqueueCombatEvent('СЛОМАНО: ' + part.name + ' • ' + part.breakDesc, part.col || '#ffd84a');
    if (!this._bossCalloutPartShown && this.showBossCallout) {
      this._bossCalloutPartShown = true;
      var bntP = (FCL.CONFIG && FCL.CONFIG.BATTLE_BANTER) || {};
      var brkLine = (bntP.bossBreak && bntP.bossBreak[boss.id]) || '';
      var rivalMap = { boss_lava: 'ragnar', boss_cryo: 'iskra', boss_dragon: 'valkyrie', boss_astral: 'chronos_zero' };
      var rId = rivalMap[boss.id];
      var hasRival = Boolean(rId && this.heroes && this.heroes.some(function(hh) { return hh && hh.alive && hh.id === rId; }));
      if (hasRival && boss.id === 'boss_lava') brkLine = 'Рагнар... я не враг твоему отряду. Я закрывал эту штольню от Бездны!';
      else if (hasRival && boss.id === 'boss_cryo') brkLine = 'Искра... мой лёд — единственное, что удерживает ваш квартал от пепла!';
      else if (hasRival && boss.id === 'boss_dragon') brkLine = 'Крылья рвутся, но я держал этот мост дольше, чем жила ваша Цитадель!';
      else if (hasRival && boss.id === 'boss_astral') brkLine = 'Хронос, ты же видел чертёж! Разорви цепь — и сгорит сам Первый Горн!';
      if (brkLine) this.showBossCallout(boss, 'guilt', brkLine, part.col || '#ffd84a', 3.6);
    }
    this.spawnComicWord(boss.x, boss.y - 84, part.short + ' СЛОМАН!', part.col || '#ffd84a');

    // Apply concrete mechanical debuff to the boss!
    if (part.effect === 'no_burn_slot') {
      this.burningSkillSlot = null;
    } else if (part.effect === 'core_blast') {
      boss.partVuln = (boss.partVuln || 0) + 0.22;
      var blast = Math.max(120, Math.round(boss.maxHp * 0.12));
      this.applyDirectDmg(boss, blast, '#ffd84a', 'ВЗРЫВ ЯДРА!');
    } else if (part.effect === 'no_freeze_slot') {
      this.frozenSkillSlot = null;
    } else if (part.effect === 'shatter_def') {
      boss.shield = 0;
      boss.def = Math.max(10, Math.round(boss.def * 0.70));
    } else if (part.effect === 'no_dragon_gust') {
      this.dragonCounterSlot = null;
      this.dragonGustT = 0;
      boss.spd = Math.max(40, Math.round(boss.spd * 0.82));
    } else if (part.effect === 'weak_breath') {
      if (this.addForgeIngots) this.addForgeIngots(2, actor || this.heroes[0]);
    } else if (part.effect === 'no_void_shroud') {
      this.voidShroudT = 0;
      boss.atk = Math.max(40, Math.round(boss.atk * 0.80));
    } else if (part.effect === 'react_vuln') {
      boss.partReactBonus = (boss.partReactBonus || 0) + 0.25;
      if (!boss.broken && this.hitBossBreak) this.hitBossBreak(boss, 1.0, false);
    } else if (part.effect === 'no_pierce') {
      boss.atk = Math.max(40, Math.round(boss.atk * 0.80));
    } else if (part.effect === 'prime_vuln') {
      boss.partVuln = (boss.partVuln || 0) + 0.22;
      if (this.addForgeIngots) this.addForgeIngots(2, actor || this.heroes[0]);
    } else if (part.effect === 'no_glitch') {
      this.astralGlitchT = 0;
      boss.spd = Math.max(40, Math.round(boss.spd * 0.82));
    } else if (part.effect === 'weak_astral') {
      boss.atk = Math.max(40, Math.round(boss.atk * 0.78));
      if (!boss.broken && this.hitBossBreak) this.hitBossBreak(boss, 1.0, false);
    }
    if (!boss.broken && boss.alive && this.hitBossBreak) {
      this.hitBossBreak(boss, 1.0, false);
    }
    this.syncHud();
  },

  activateArenaScar(kind, col, isPermanent) {
    if (!kind) return;
    var defs = {
      magma:  { stat: 'burn',  name: 'ЛАВОВЫЙ РАЗЛОМ',    short: 'ОЖОГ +20%',    desc: 'Горение по врагам наносит +20% урона', col: '#ff7b1c' },
      scorch: { stat: 'burn',  name: 'ЛАВОВЫЙ РАЗЛОМ',    short: 'ОЖОГ +20%',    desc: 'Горение по врагам наносит +20% урона', col: '#ff7b1c' },
      lava:   { stat: 'burn',  name: 'ЛАВОВЫЙ РАЗЛОМ',    short: 'ОЖОГ +20%',    desc: 'Горение по врагам наносит +20% урона', col: '#ff7b1c' },
      dragon: { stat: 'burn',  name: 'ПЕПЕЛЬНЫЙ РАЗЛОМ',  short: 'ОЖОГ +20%',    desc: 'Горение по врагам наносит +20% урона', col: '#ff6424' },
      ice:    { stat: 'slow',  name: 'ЛЕДЯНАЯ ТРЕЩИНА',   short: 'ВРАГ −12% СКР', desc: 'Скорость шкалы хода врагов −12%',     col: '#5ef2ff' },
      void:   { stat: 'react', name: 'РАЗЛОМ БЕЗДНЫ',     short: 'РЕАКЦИИ +25%', desc: 'Урон Стихийных Реакций +25%',         col: '#c864ff' },
      astral: { stat: 'react', name: 'АСТРАЛЬНЫЙ ШРАМ',   short: 'РЕАКЦИИ +25%', desc: 'Урон Стихийных Реакций +25%',         col: '#b87dff' },
      prime:  { stat: 'shred', name: 'ПЕЧАТЬ ПЕРВОГОРНА', short: 'ПРОБОЙ +15%',  desc: 'Урон по щитам врагов +15%',           col: '#ffd84a' }
    };
    var d = defs[kind] || (String(kind).indexOf('mythic_') === 0 ? defs.prime : defs.magma);
    var wasSame = this.activeArenaScar && this.activeArenaScar.stat === d.stat;
    this.activeArenaScar = {
      kind: kind,
      stat: d.stat,
      name: d.name,
      short: d.short,
      desc: d.desc,
      col: col || d.col,
      turnsLeft: 3,
      permanent: Boolean(isPermanent)
    };
    if (!wasSame && this.enqueueCombatEvent) {
      this.enqueueCombatEvent(d.name + ' • ' + d.short, this.activeArenaScar.col);
    }
    if (this.syncHud) this.syncHud();
  },

  ensureUnitMetric(unit) {
    if (!unit || unit.side !== 'hero' || !this.battleStats) return null;
    if (!this.battleStats.unitMetrics) this.battleStats.unitMetrics = {};
    var k = unit.id;
    if (!this.battleStats.unitMetrics[k]) {
      this.battleStats.unitMetrics[k] = {
        id: unit.id, name: unit.name, asset: unit.asset,
        dmgDealt: 0, dmgTaken: 0, healDone: 0, shieldDone: 0, reactions: 0
      };
    }
    return this.battleStats.unitMetrics[k];
  },

  checkElementalReaction(target, newStId) {
    var reacts = (FCL.CONFIG && FCL.CONFIG.ELEMENTAL_REACTIONS) || [];
    if (!reacts.length || !target || !target.alive) return;
    for (var ri = 0; ri < reacts.length; ri++) {
      var rx = reacts[ri];
      if (!rx.statuses || rx.statuses.length !== 2) continue;
      if (rx.statuses.indexOf(newStId) === -1) continue;
      var otherId = rx.statuses[0] === newStId ? rx.statuses[1] : rx.statuses[0];
      if (!this.getUnitStatus(target, otherId)) continue;

      this._inReaction = true;
      try {
        if (rx.consume) {
          target.statuses = target.statuses.filter(function(s) { return s.id !== newStId && s.id !== otherId; });
        }
        var dmg = rx.pctHp ? Math.round(target.maxHp * rx.pctHp) : 0;
        if (target.isBoss && rx.capBoss) dmg = Math.min(rx.capBoss, dmg);
        if (dmg > 0) {
          var rxMult = 1.0;
          if (this.hasSynergy && this.hasSynergy('vanguard_forge')) rxMult += 0.18;
          if (this.hasSynergy && this.hasSynergy('astral_axis')) rxMult += 0.15;
          if (this.activeCoalitions && this.activeCoalitions.harmony4) rxMult += 0.12;
          if (this.hasRelicSet && this.hasRelicSet('set_vanguard')) rxMult += 0.25 * (this.setMult || 1);
          if (this.trophyBonuses && this.trophyBonuses.reactPct) rxMult += this.trophyBonuses.reactPct;
          if (this.cardsLv && this.cardsLv.card_rift_gauntlet) rxMult += 0.16 + (this.cardsLv.card_rift_gauntlet - 1) * 0.03;
          if (this.riftReactMult) rxMult += this.riftReactMult;
          if (this.bannerId === 'tr_astral') rxMult += 0.12;
          if (this.cfg && this.cfg.mutator === 'astral_surge') rxMult += 0.35;
          if (this.cfg && this.cfg.dailyOrderId === 'day_frost_rift') rxMult += 0.45;
          if (this.activeArenaScar && this.activeArenaScar.stat === 'react') rxMult += 0.25;
          if (target && target.partReactBonus) rxMult += target.partReactBonus;
          if (this.cfg && this.cfg.reactBoost) rxMult *= this.cfg.reactBoost;
          dmg = Math.round(dmg * rxMult);
        }
        if (dmg > 0) this.applyDirectDmg(target, dmg, rx.col, rx.word);
        else this.spawnFloat(target.x, target.y - 68, rx.word, rx.col, true);

        this.spawnComicWord(target.x, target.y - 78, rx.word, rx.col);
        if (this.spawnAnimBurst) {
          var rxSheetMap = {
            thermal_shock:  'anim_rx_thermal_shock',
            overload:       'anim_rx_overload',
            superconductor: 'anim_rx_superconductor',
            void_eclipse:   'anim_rx_void_eclipse',
            cryo_plague:    'anim_rx_cryo_plague',
            execution_seal: 'anim_rx_execution_seal'
          };
          var rxKey = rxSheetMap[rx.id];
          if (rxKey) this.spawnAnimBurst(rxKey, target.x, target.y - (target.isBoss ? 52 : 36), target.isBoss ? 275 : 225, 0.62, 0, 1.0);
        }
        this.spawnRing(target.x, target.y - 26, rx.col, 16, 118);
        this.spawnShards(target.x, target.y - 32, rx.col, 14, true, target.y + 4);
        this.shake = Math.max(this.shake, 11);
        if (FCL.AUDIO && FCL.AUDIO.reaction) FCL.AUDIO.reaction(rx.id, this.unitPan(target));
        else if (FCL.AUDIO && FCL.AUDIO.combo) FCL.AUDIO.combo(this.unitPan(target));

        if (rx.breakPts && target.alive && target.isBoss && this.hitBossBreak) this.hitBossBreak(target, rx.breakPts, false);
        if (this.cardsLv && this.cardsLv.card_rift_gauntlet && target.alive && target.isBoss && this.hitBossBreak) this.hitBossBreak(target, 1.0, false);
        if (rx.apply && target.alive) this.addStatus(target, rx.apply, rx.applyDur || 1);
        if (rx.heatGain) this.heat = Math.min(this.heatMax || 100, (this.heat || 0) + rx.heatGain);
        if (rx.tmBoost) {
          this.heroes.forEach(function(h) { if (h.alive) h.tm = Math.min(99, h.tm + rx.tmBoost); });
        }
        if (this.cfg && this.cfg.dailyOrderId === 'day_frost_rift' && this.spawnForgeOrb) {
          this.spawnForgeOrb('cryo');
        }
        if (rx.statuses.indexOf('burn') !== -1) {
          var lavaU = this.heroes.find(function(h) { return h.alive && h.id === 'lord_lava'; });
          if (lavaU) {
            lavaU.tm = Math.min(99, (lavaU.tm || 0) + 15);
            this.addFury(10);
            if (this.battleStats) this.battleStats.moduleProcs = (this.battleStats.moduleProcs || 0) + 1;
            this.spawnFloat(lavaU.x, lavaU.y - 64, 'МАГМ. РАЗЛОМ +15%!', '#ff5c28', false);
          }
        }
        var astU = this.heroes.find(function(h) { return h.alive && h.id === 'astral_architect'; });
        if (astU) {
          this.heroes.forEach(function(h) { if (h.alive) h.tm = Math.min(99, (h.tm || 0) + 8); });
          if (this.addStylePoints) this.addStylePoints(12, 'ОСЬ МИРОЗДАНИЯ!', '#b87dff');
          if (this.battleStats) this.battleStats.moduleProcs = (this.battleStats.moduleProcs || 0) + 1;
        }
        if (rx.tmDrain && target.alive) {
          target.tm = Math.max(0, (target.tm || 0) - rx.tmDrain);
          this.spawnFloat(target.x, target.y - 50, '−' + rx.tmDrain + '% ХОД', rx.col, false);
        }
        if (rx.furyGain && this.addFury) {
          this.addFury(rx.furyGain);
        }
        if (rx.spreadStatus) {
          var selfSp = this;
          this.enemies.forEach(function(oe) {
            if (oe.alive && oe.uid !== target.uid) selfSp.addStatus(oe, rx.spreadStatus, 1);
          });
        }
        if (rx.aoePct && dmg > 0) {
          var splash = Math.round(dmg * rx.aoePct);
          var self = this;
          this.enemies.forEach(function(oe) {
            if (oe.alive && oe.uid !== target.uid) self.applyDirectDmg(oe, splash, rx.col, 'ВЗРЫВ!');
          });
        }
        if (this.battleStats) this.battleStats.reactions = (this.battleStats.reactions || 0) + 1;
        if (this.addStylePoints) this.addStylePoints(24, (rx && rx.word) ? rx.word : 'РЕАКЦИЯ!', (rx && rx.col) || '#ffd84a');
        if (this._rxFollowUpTurn !== (this.totalHeroTurns || 0) && target && target.alive && !this.pendingFollowUp && !(this.anim && this.anim.isFollowUp)) {
          var rxAct = (this.anim && this.anim.actor) || this.activeUnit;
          var rxPool = this.heroes.filter(function(hh) { return hh.alive && hh !== rxAct; });
          if (rxPool.length) {
            this._rxFollowUpTurn = (this.totalHeroTurns || 0);
            rxPool.sort(function(a, b) { return (b.atk || 0) - (a.atk || 0); });
            this.pendingFollowUp = { hero: rxPool[0], target: target, fromReaction: true };
          }
        }
        if (this.hasRelicSet && this.hasRelicSet('set_vanguard') && this.addFury) {
          this.addFury(Math.round(15 * (this.setMult || 1)));
        }
        var hasSelCres = this.heroes && this.heroes.some(function(hh) { return hh.alive && hh.relic === 'selena_crescent'; });
        if (hasSelCres) {
          var selfSC = this;
          this.heroes.forEach(function(hh) {
            if (!hh.alive) return;
            hh.tm = Math.min(99, hh.tm + 10);
            if (selfSC.addShield) selfSC.addShield(hh, Math.round(hh.maxHp * 0.12));
          });
          this.spawnFloat(this.w * 0.30, this.h * 0.34, 'СЕРП СЕЛЕНЫ: ЩИТ +10% ХОД!', '#c45cff', true);
        }
        var act = (this.anim && this.anim.actor) || this.activeUnit;
        var um = this.ensureUnitMetric(act);
        if (um) um.reactions++;
      } finally {
        this._inReaction = false;
      }
      break;
    }
  },

  cleanseUnit(u, count) {
    var removed = 0;
    u.statuses = u.statuses.filter(function(s) {
      var sc = FCL.CONFIG.STATUSES[s.id];
      if (removed < count && sc && sc.isDebuff) { removed++; return false; }
      return true;
    });
    return removed;
  },

  getClassMult(atkCls, defCls) {
    var cA = FCL.CONFIG.CLASSES[atkCls];
    var cD = FCL.CONFIG.CLASSES[defCls];
    if (cA && cA.beats === defCls) return 1.25;
    if (cD && cD.beats === atkCls) return 0.85;
    return 1.0;
  },

  getValidTarget() {
    var aliveE = this.enemies.filter(function(e) { return e.alive; });
    if (!aliveE.length) return null;
    var taunter = aliveE.find(function(e) { return e.statuses.some(function(s) { return s.id === 'taunt'; }); });
    if (taunter) { this.targetId = taunter.uid; return taunter; }
    var cur = aliveE.find(function(e) { return e.uid === this.targetId; }, this);
    if (!cur) { cur = aliveE[0]; this.targetId = cur.uid; }
    return cur;
  },

  predictTurnOrder(count) {
    var pool = this.heroes.concat(this.enemies).filter(function(u) { return u.alive; }).map(function(u) {
      var slow = u.statuses.some(function(s) { return s.id === 'freeze'; }) ? 0.70 : 1.0;
      return { unit: u, tm: u.tm, spd: Math.max(25, u.spd * slow) };
    });
    var order = [];
    if (!pool.length) return order;
    for (var n = 0; n < (count || 6); n++) {
      var minT = 9999, pick = pool[0];
      for (var i = 0; i < pool.length; i++) {
        var rem = Math.max(0, 100 - pool[i].tm);
        var tNeeded = rem / pool[i].spd;
        if (tNeeded < minT) { minT = tNeeded; pick = pool[i]; }
      }
      for (var j = 0; j < pool.length; j++) {
        pool[j].tm += pool[j].spd * minT;
      }
      order.push(pick.unit);
      pick.tm -= 100;
    }
    return order;
  },

  // Stage R4: Non-blocking Live In-Battle Boss Emotion Portrait Callout (uses 2x2 story_boss_*_emotions.webp!)
  showBossCallout(boss, emo, text, accentCol, durSec) {
    if (!boss || !text || typeof document === 'undefined') return false;
    var el = document.getElementById('bat-boss-callout');
    if (!el) return false;
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var shMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTION_SHEETS) || {};
    var emoMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTIONS) || {};
    var shKey = shMap[boss.id] || shMap[boss.asset] || '';
    var emoMeta = emoMap[emo || 'grim'] || emoMap.grim || { label: 'ЯРОСТЬ', quad: [0, 0] };
    var quad = emoMeta.quad || [0, 0];
    var bgPos = (quad[0] * 100) + '% ' + (quad[1] * 100) + '%';
    var hasSheet = Boolean(shKey && A[shKey]);
    var portUrl = hasSheet ? A[shKey] : (A[boss.asset] || '');
    var col = accentCol || '#e0a43b';
    var safeTxt = String(text).replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var safeName = String(boss.name || 'КОЛОСС').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    el.style.setProperty('--bc-col', col);
    el.innerHTML =
      '<div class="bbc-body">' +
        '<div class="bbc-kicker">' + safeName + ' • ' + (emoMeta.label || '') + '</div>' +
        '<div class="bbc-text">«' + safeTxt + '»</div>' +
      '</div>' +
      '<div class="bbc-port' + (hasSheet ? '' : ' is-single') + '" style="background-image:url(' + portUrl + ');' + (hasSheet ? ('background-position:' + bgPos + ';') : '') + '"></div>';
    el.classList.remove('hidden');
    el.removeAttribute('aria-hidden');
    el.classList.add('is-show');
    this._bossCalloutT = Math.max(1.5, Math.min(5.0, Number(durSec) || 3.4));
    return true;
  },

  clearBossCallout() {
    this._bossCalloutT = 0;
    if (typeof document === 'undefined') return;
    var el = document.getElementById('bat-boss-callout');
    if (el) {
      el.classList.remove('is-show');
      el.classList.add('hidden');
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '';
    }
  },

  // Stage 7.1: Unified smooth eased slow-motion controller (Hades/Sekiro climax impact, 0 stalls!)
  triggerSlowMo(scale, dur, holdFrac) {
    var minSc = Math.max(0.14, Math.min(0.65, typeof scale === 'number' ? scale : 0.24));
    var baseDur = Math.max(0.14, Math.min(0.62, typeof dur === 'number' ? dur : 0.36));
    if (this.isFastCinema && this.isFastCinema()) baseDur *= 0.55;
    var hFrac = Math.max(0.20, Math.min(0.70, typeof holdFrac === 'number' ? holdFrac : 0.45));
    if (this.slowMo) {
      var curRem = Math.max(0, this.slowMo.dur - this.slowMo.t);
      if (minSc <= this.slowMo.minScale || baseDur > curRem) {
        this.slowMo = { minScale: Math.min(minSc, this.slowMo.minScale), t: 0, dur: Math.max(baseDur, curRem), holdFrac: hFrac };
      }
    } else {
      this.slowMo = { minScale: minSc, t: 0, dur: baseDur, holdFrac: hFrac };
    }
  },

  update(rawDt) {
    if (this.battleEntryFadeT > 0) this.battleEntryFadeT = Math.max(0, this.battleEntryFadeT - rawDt);
    if (this._bossCalloutT > 0) {
      this._bossCalloutT = Math.max(0, this._bossCalloutT - rawDt);
      if (this._bossCalloutT <= 0 && this.clearBossCallout) this.clearBossCallout();
    }
    if (this._roadTipT > 0 && !this.chapterTitleCard && this.phase !== 'boss_intro' && this.phase !== 'duo_cinematic') {
      this._roadTipT = Math.max(0, this._roadTipT - rawDt);
      if (this._roadTipT <= 0) {
        var rEl = (typeof document !== 'undefined') ? document.getElementById('bat-story-tip') : null;
        if (rEl && !(this.cfg && this.cfg.isPrologue)) rEl.classList.add('hidden');
        this._roadTipCfg = null;
      }
    }
    if (this.chapterTitleCard && this.phase !== 'boss_intro' && this.phase !== 'boss_phase2' && this.phase !== 'duo_cinematic' && this.phase !== 'duo_eye_clash' && this.phase !== 'finisher') {
      if (!this.chapterTitleCard.chimePlayed) {
        this.chapterTitleCard.chimePlayed = true;
        if (FCL.AUDIO && FCL.AUDIO.historyBell) FCL.AUDIO.historyBell(0, 0.50);
      }
      this.chapterTitleCard.t += rawDt;
      if (this.chapterTitleCard.t >= this.chapterTitleCard.dur) {
        this.chapterTitleCard = null;
        if (this.syncStoryTip) this.syncStoryTip();
      }
    }
    if (this.impactFrameT > 0) this.impactFrameT = Math.max(0, this.impactFrameT - rawDt);
    if (this.chromaT > 0) this.chromaT = Math.max(0, this.chromaT - rawDt);
    if (this.astralGlitchT > 0) this.astralGlitchT = Math.max(0, this.astralGlitchT - rawDt);
    if (this.voidShroudT > 0) this.voidShroudT = Math.max(0, this.voidShroudT - rawDt);
    if (this.dragonGustT > 0) this.dragonGustT = Math.max(0, this.dragonGustT - rawDt);
    if (this.primeOverloadT > 0) this.primeOverloadT = Math.max(0, this.primeOverloadT - rawDt);
    if (this.stylePopT > 0) this.stylePopT = Math.max(0, this.stylePopT - rawDt);
    if (this.styleCrackT > 0) this.styleCrackT = Math.max(0, this.styleCrackT - rawDt);
    if (this._styleDropCd > 0) this._styleDropCd = Math.max(0, this._styleDropCd - rawDt);
    if (this._styleCritCd > 0) this._styleCritCd = Math.max(0, this._styleCritCd - rawDt);
    if (this.styleFeed && this.styleFeed.length) {
      for (var sfi = this.styleFeed.length - 1; sfi >= 0; sfi--) {
        this.styleFeed[sfi].life -= rawDt;
        if (this.styleFeed[sfi].life <= 0) this.styleFeed.splice(sfi, 1);
      }
    }
    if (this.deathDoorT > 0) this.deathDoorT = Math.max(0, this.deathDoorT - rawDt);
    if (this.skillTag) { this.skillTag.life -= rawDt; if (this.skillTag.life <= 0) this.skillTag = null; }
    var slowK = 1.0;
    if (this.slowMo && this.slowMo.dur > 0) {
      this.slowMo.t += rawDt;
      var smP = this.slowMo.t / this.slowMo.dur;
      if (smP >= 1) {
        this.slowMo = null;
      } else {
        var hF = this.slowMo.holdFrac || 0.45;
        if (smP <= hF) {
          slowK = this.slowMo.minScale;
        } else {
          var ramp = (smP - hF) / Math.max(0.05, 1 - hF);
          var ease = ramp * ramp * ramp;
          slowK = this.slowMo.minScale + (1.0 - this.slowMo.minScale) * ease;
        }
      }
    }
    if (this.killCamT > 0) {
      this.killCamT = Math.max(0, this.killCamT - rawDt);
      var legacyK = this._bossKillSlow ? 0.20 : 0.28;
      if (legacyK < slowK) slowK = legacyK;
      if (this.killCamT <= 0) this._bossKillSlow = false;
    }
    var dt = rawDt * (this.speedMult === 1 ? 1.0 : this.speedMult === 2 ? 1.75 : 2.5) * slowK;
    this.t += rawDt * slowK;

    if (this.bannerT > 0) this.bannerT = Math.max(0, this.bannerT - rawDt);
    if ((this._bannerDimT || 0) > 0) this._bannerDimT = Math.max(0, this._bannerDimT - rawDt);
    if (this._duoCdT > 0) this._duoCdT = Math.max(0, this._duoCdT - rawDt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - rawDt * 38);
    if (this.camRoll) {
      this.camRoll *= Math.pow(0.0018, rawDt);
      if (Math.abs(this.camRoll) < 0.0008) this.camRoll = 0;
    }

    // Stage 3.1: Real-time Duo Cinema Playback (Full 2.85s / Eye Clash 2.20s; independent of x2/x3 unless Fast Cinema enabled!)
    if (this.phase === 'duo_eye_clash' && this.eyeClash) {
      var ec = this.eyeClash;
      ec.t += rawDt;
      if (ec.impactFrameT > 0) ec.impactFrameT = Math.max(0, ec.impactFrameT - rawDt);
      if (!ec.impacted && ec.t >= ec.dur * 0.56) {
        ec.impacted = true;
        ec.impactFrameT = 0.090;
        this.impactFrameT = 0.090;
        this.impactKind = 'gold';
        this.shake = 18;
        if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('crush', 0.78, 1.05, 0, 0, 0.42);
      }
      if (ec.t >= ec.dur) {
        this.finishEyeClash();
      }
      return;
    }

    if (this.phase === 'duo_cinematic' && this.duoCine) {
      var dc = this.duoCine;
      dc.t += rawDt;
      if (dc.impactFrameT > 0) dc.impactFrameT = Math.max(0, dc.impactFrameT - rawDt);
      var isPrimeFb = (dc.fb.asset === 'ult_duo_prime' || dc.fb.asset === 'ult_duo_anvil');
      if (dc.fb.isHdScene) {
        var impAt = (typeof dc.impactAt === 'number') ? dc.impactAt : (dc.fb.impactAt || (dc.dur * 0.44));
        if (!dc.chargeDone && dc.t >= impAt * 0.18) {
          dc.chargeDone = true;
          if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('parry', 0.66, isPrimeFb ? 0.96 : 0.88);
        }
        if (!dc.buildDone && dc.t >= impAt * 0.55) {
          dc.buildDone = true;
          if (isPrimeFb && FCL.AUDIO && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);
          else if (FCL.AUDIO && FCL.AUDIO.vfxSfx) FCL.AUDIO.vfxSfx('fireball');
        }
        if (!dc.hornDone && dc.t >= impAt * 0.79) {
          dc.hornDone = true;
          if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('horn', 0.50, isPrimeFb ? 1.04 : 1.16);
        }
        if (!dc.impactTriggered && dc.t >= impAt) {
          dc.impactTriggered = true;
          dc.impactFrameT = 0.090;
          dc.impactFrameMax = 0.090;
          if (isPrimeFb && FCL.AUDIO && FCL.AUDIO.primeAnvil) FCL.AUDIO.primeAnvil(0);
          if (FCL.AUDIO && FCL.AUDIO.playBuf) {
            FCL.AUDIO.playBuf('anvil', 0.76, isPrimeFb ? 0.76 : 0.82);
            FCL.AUDIO.playBuf('crush', 0.74, 0.76);
          }
          this.shake = isPrimeFb ? 18 : 16;
          this.chromaT = 0.18;
        }
      } else {
        var fIdx = Math.min(dc.fb.frames - 1, Math.floor(dc.t * dc.fb.fps));
        if (fIdx !== dc.lastFrame) {
          dc.lastFrame = fIdx;
          var fCharge = Math.max(1, Math.floor(dc.fb.frames * 0.12));
          var fBuild  = Math.max(2, Math.floor(dc.fb.frames * 0.34));
          var fHorn   = Math.max(3, Math.floor(dc.fb.frames * 0.56));
          if (fIdx === dc.fb.impactFrame) {
            dc.impactFrameT = 0.090;
            dc.impactFrameMax = 0.090;
            if (isPrimeFb && FCL.AUDIO.primeAnvil) FCL.AUDIO.primeAnvil(0);
            FCL.AUDIO.playBuf('anvil', 0.74, isPrimeFb ? 0.76 : 0.82);
            FCL.AUDIO.playBuf('crush', 0.70, 0.76);
            this.shake = isPrimeFb ? 16 : 14;
            this.chromaT = 0.14;
          } else if (fIdx === fCharge) {
            FCL.AUDIO.playBuf('parry', 0.62, isPrimeFb ? 0.96 : 0.88);
          } else if (fIdx === fBuild) {
            if (isPrimeFb && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);
            else if (FCL.AUDIO.vfxSfx) FCL.AUDIO.vfxSfx('fireball');
          } else if (fIdx === fHorn) {
            FCL.AUDIO.playBuf('horn', 0.48, isPrimeFb ? 1.04 : 1.16);
          }
        }
      }
      if (dc.t >= dc.dur) {
        this.finishDuoCinematic();
      }
      return;
    }

    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - rawDt);
      return;
    }
    if (this.duoExitFlash > 0) {
      this.duoExitFlash *= Math.exp(-6.5 * rawDt); if (this.duoExitFlash < 0.01) this.duoExitFlash = 0;
    }

    // Update particles, rings, floats, comic words
    this.updateFx(this.phase === 'finisher' ? rawDt * 0.14 : rawDt);

    // Decay unit flash, squash & delayed gold HP damage trail (hpGhost)
    var all = this.heroes.concat(this.enemies);
    for (var i = 0; i < all.length; i++) {
      var uu = all[i];
      if (uu.flash > 0) uu.flash *= Math.exp(-8.5 * rawDt); if (uu.flash < 0.01) uu.flash = 0;
      if (uu.recoilX) { uu.recoilX *= Math.pow(0.004, rawDt); if (Math.abs(uu.recoilX) < 0.3) uu.recoilX = 0; }
      if (uu.hitSquash > 0) { uu.hitSquash = Math.max(0, uu.hitSquash - rawDt * 4.8); }
      if (uu.shieldRipple > 0) { uu.shieldRipple *= Math.exp(-6.8 * rawDt); if (uu.shieldRipple < 0.01) uu.shieldRipple = 0; }
      if (uu.atkSx && (!this.anim || this.anim.actor !== uu)) { uu.atkSx += (1 - uu.atkSx) * Math.min(1, rawDt * 14); uu.atkSy += (1 - uu.atkSy) * Math.min(1, rawDt * 14); }
      if (uu.hpGhost === undefined) uu.hpGhost = uu.hp;
      if (uu.hpGhost > uu.hp) {
        if (uu.hpGhostHold > 0) {
          uu.hpGhostHold = Math.max(0, uu.hpGhostHold - rawDt);
        } else {
          var drainRate = Math.max(uu.maxHp * 0.42, (uu.hpGhost - uu.hp) * 4.2);
          uu.hpGhost = Math.max(uu.hp, uu.hpGhost - drainRate * rawDt);
        }
      } else {
        uu.hpGhost = uu.hp;
      }
    }

    // Smooth background scroll between stages
    if (Math.abs(this.bgScroll - this.bgScrollTarget) > 0.5) {
      this.bgScroll += (this.bgScrollTarget - this.bgScroll) * 1 - Math.exp(-5.0 * rawDt);
    }

    // v16.17 Step 1.3: Triumphant Victory Salute (0.78s) — alive heroes strike _atk pose & vacuum leftover orbs before Finisher Poster!
    if (this.phase === 'victory_salute') {
      this.victorySaluteT -= rawDt;
      var vp = Math.min(1, 1 - Math.max(0, this.victorySaluteT) / Math.max(0.01, this.victorySaluteMaxT || 0.78));
      var aliveH = this.heroes.filter(function(hh) { return hh.alive; });
      for (var hi = 0; hi < aliveH.length; hi++) {
        var hh = aliveH[hi];
        hh.airY = -Math.sin(Math.min(1, vp * 1.35) * Math.PI) * 14;
      }
      // Magnetize any remaining Forge Orbs smoothly into surviving heroes!
      if (this.orbs && this.orbs.length && aliveH.length) {
        for (var oi = this.orbs.length - 1; oi >= 0; oi--) {
          var ob = this.orbs[oi];
          ob.magnetizing = true;
          var tgtH = aliveH[oi % aliveH.length];
          var dxO = tgtH.x - ob.x;
          var dyO = (tgtH.y - 34) - ob.y;
          var distO = Math.sqrt(dxO * dxO + dyO * dyO);
          var pull = 1 - Math.exp(-(9.5 + vp * 12) * rawDt);
          ob.x += dxO * pull;
          ob.y += dyO * pull;
          if (distO < 22 || vp > 0.78) {
            this.spawnParticles(tgtH.x, tgtH.y - 34, (ob.cfg && ob.cfg.col2) || '#ffd84a', 12);
            this.spawnRing(tgtH.x, tgtH.y - 26, (ob.cfg && ob.cfg.col) || '#ffd84a', 8, 46);
            this.battleStats.orbsCollected = (this.battleStats.orbsCollected || 0) + 1;
            this.orbs.splice(oi, 1);
            if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('orb_pickup', 0.42, 1.15);
          }
        }
      }
      // Vacuum any uncollected Boss Armor Splinters into heroes during Victory Salute!
      if (this.armorSplinters && this.armorSplinters.length && aliveH.length) {
        for (var siV = this.armorSplinters.length - 1; siV >= 0; siV--) {
          var splV = this.armorSplinters[siV];
          if (splV.state === 'flying') { this.armorSplinters.splice(siV, 1); continue; }
          splV.magnetizing = true;
          var tgtV = aliveH[siV % aliveH.length];
          var pullV = 1 - Math.exp(-(10 + vp * 12) * rawDt);
          splV.x += (tgtV.x - splV.x) * pullV;
          splV.y += ((tgtV.y - 34) - splV.y) * pullV;
          if (Math.hypot(tgtV.x - splV.x, (tgtV.y - 34) - splV.y) < 24 || vp > 0.78) {
            this.spawnParticles(tgtV.x, tgtV.y - 34, splV.col2 || '#f4b8ff', 14);
            this.spawnRing(tgtV.x, tgtV.y - 26, splV.col || '#ffd84a', 10, 52);
            this.battleStats.armorSplinters = (this.battleStats.armorSplinters || 0) + 1;
            this.battleStats.starEssenceEarned = (this.battleStats.starEssenceEarned || 0) + 1;
            if (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.stats) {
              FCL.STATE.meta.stats.armorSplinters = (FCL.STATE.meta.stats.armorSplinters || 0) + 1;
            }
            this.armorSplinters.splice(siV, 1);
          }
        }
      }
      if (this.victorySaluteT <= 0) {
        this.orbs = [];
        this.armorSplinters = [];
        for (var hi2 = 0; hi2 < aliveH.length; hi2++) aliveH[hi2].airY = 0;
        this.phase = 'finisher';
        var vbFin = document.getElementById('view-battle');
        if (vbFin) vbFin.classList.add('in-cine');
        var finFast = this.isFastCinema ? this.isFastCinema() : false;
        this.finisherMaxT = finFast ? 1.35 : 2.60;
        this.finisherT = this.finisherMaxT;
        this.syncHud();
      }
      return;
    }
    if (this.phase === 'finisher') {
      this.finisherT -= rawDt;
      if (this.finisherT <= 0) {
        this.phase = 'ended';
        this.orbs = [];
        this.armorSplinters = [];
        this.camZoomTarget = 1.0;
        if (FCL.AUDIO && FCL.AUDIO.setMode) FCL.AUDIO.setMode('victory');
        if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('anvil', 0.44, 0.96, 0, 0, 0.42);
        this.syncHud();
        if (this.cfg && this.cfg.onFinish && this.pendingWin) {
          this.cfg.onFinish(this.pendingWin);
        }
      }
      return;
    }
    if (this.phase === 'boss_phase2' && this.bossPhase2) {
      var bp2 = this.bossPhase2;
      bp2.t += rawDt;
      var p2 = Math.min(1, bp2.t / Math.max(0.1, bp2.dur));
      if (bp2.boss && !bp2.morphed && p2 >= 0.44) {
        bp2.morphed = true;
        bp2.boss.enraged = true;
        bp2.boss.hitSquash = 0.85;
        this.shake = 18;
        this.impactFlash = 0.40;
        this.impactFrameT = 0.082;
        this.chromaT = 0.16;
        if (bp2.boss && bp2.boss.id === 'boss_astral') this.astralGlitchT = 3.2;
        this.speedLinesT = 0.75;
        this.speedLinesCol = bp2.col;
        this.spawnRing(bp2.boss.x, bp2.boss.y - 36, bp2.col, 18, 165);
        this.spawnRing(bp2.boss.x, bp2.boss.y - 36, '#fff5cc', 10, 110);
        this.spawnShards(bp2.boss.x, bp2.boss.y - 40, bp2.col, 18, true, bp2.boss.y + 6);
        this.spawnDecal(bp2.boss.x, bp2.boss.y + 6, 60, null, bp2.col, { tactical: true });
        if ((bp2.boss.id === 'boss_lava' || bp2.boss.id === 'boss_dragon') && this.spawnFxShape) {
          this.spawnFxShape('meteor_impact', bp2.boss.x, bp2.boss.y + 8, bp2.boss.id === 'boss_dragon' ? '#ff9624' : '#ff7b1c', 0.64);
        } else if (bp2.boss.id === 'boss_void' && this.spawnFxShape) {
          this.spawnFxShape('orbital_rift', bp2.boss.x, bp2.boss.y + 6, '#c45cff', 0.68, { col2: '#ff52e8', dir: -1 });
        }
      }
      if (bp2.t >= bp2.dur) {
        this.finishBossPhase2();
      }
      return;
    } else if (this.phase === 'boss_intro' && this.bossIntro) {
      var bi = this.bossIntro;
      bi.t += rawDt;
      var bU = bi.boss;
      var a1 = bi.act1End || 0.35;
      var a2 = bi.act2End || 0.85;
      var dropElapsed = Math.max(0, bi.t - a1);
      var dropF = Math.min(1, dropElapsed / 0.26);
      bU.oy = 0;
      bU.airY = bi.t < a1 ? -210 : (1 - dropF * dropF * dropF) * -210;
      var escF = Math.min(1, dropElapsed / 0.42);
      var escEase = 1 - Math.pow(1 - escF, 3);
      this.enemies.forEach(function(e) {
        if (!e.isBoss && e.entryFromX) {
          e.ox = e.entryFromX * (1 - escEase);
          e.oy = 0;
          e.airY = -Math.sin(escF * Math.PI) * 18;
          e.tilt = -0.14 * (1 - escEase);
        }
      });
      if (dropF >= 1 && !bi.slammed) {
        bi.slammed = true;
        bU.oy = 0;
        bU.airY = 0;
        var bScarMap = {
          boss_lava: { k: 'lava', c: '#ff7b1c' },
          boss_cryo: { k: 'ice', c: '#4ce8ff' },
          boss_dragon: { k: 'dragon', c: '#ff9426' },
          boss_void: { k: 'void', c: '#c45cff' },
          boss_prime: { k: 'prime', c: '#ffd84a' },
          boss_astral: { k: 'astral', c: '#b868ff' }
        };
        var bSc = bScarMap[bU.id] || { k: 'lava', c: '#ff8826' };
        this.spawnDecal(bU.x, bU.y + 8, 78, bSc.k, bSc.c, { permanent: true });
        bU.hitSquash = 0.88;
        this.shake = 18;
        this.impactFlash = 0.48;
        this.impactFrameT = 0.088;
        this.impactKind = (bSc.k === 'void' || bSc.k === 'astral') ? 'mythic' : (bSc.k === 'ice' ? 'parry' : 'gold');
        this.impactX = bU.x;
        this.impactY = bU.y - 34;
        this.speedLinesT = 0.65;
        this.speedLinesCol = bSc.c;
        if (this.spawnAnimBurst) {
          this.spawnAnimBurst('anim_shockwave_ring', bU.x, bU.y + 4, 240, 0.56, 0, 0.92);
          if (bi.meta && bi.meta.burst) {
            this.spawnAnimBurst(bi.meta.burst, bU.x, bU.y - 42, 260, 0.64, 0, 0.95);
          }
        }
        FCL.AUDIO.playBuf('anvil', 0.72, 0.74);
        FCL.AUDIO.playBuf('crush', 0.76, 0.70);
        this.spawnRing(bU.x, bU.y + 4, '#ffd826', 24, 165);
        this.spawnRing(bU.x, bU.y + 4, bSc.c, 14, 118);
        this.spawnDust(bU.x, bU.y + 6, '#e8c49a', 14);
        this.spawnParticles(bU.x, bU.y - 12, bSc.c, 26);
      }
      if (bi.t >= a2 && !bi.vsSounded) {
        bi.vsSounded = true;
        if (FCL.AUDIO && FCL.AUDIO.vsClash) FCL.AUDIO.vsClash();
      }
      if (bi.t >= bi.dur) {
        bU.oy = 0; bU.airY = 0;
        this.enemies.forEach(function(e) { e.ox = 0; e.oy = 0; e.airY = 0; e.tilt = 0; e.entryFromX = 0; });
        this.bossIntro = null;
        this.camZoomTarget = 1.0;
        this.camFocusTargetX = this.w * 0.5;
        this.camFocusTargetY = this.h * 0.5;
        var vbBiEnd = document.getElementById('view-battle');
        if (vbBiEnd) vbBiEnd.classList.remove('in-cine');
        this.phase = 'turn_advance';
        this.syncHud();
      }
    } else if (this.phase === 'boss_intro' && !this.bossIntro) {
      var vbBiSafe = document.getElementById('view-battle');
      if (vbBiSafe) vbBiSafe.classList.remove('in-cine');
      this.enemies.forEach(function(e) { e.ox = 0; e.oy = 0; e.airY = 0; e.tilt = 0; e.entryFromX = 0; });
      this.phase = 'turn_advance';
      this.syncHud();
    } else if (this.phase === 'intro') {
      this.introT += rawDt;
      this.phaseT = Math.max(0, this.introDur - this.introT);
      var fIn = Math.min(1, this.introT / Math.max(0.08, this.introDur));
      var easeOut = 1 - Math.pow(1 - fIn, 3);
      var selfI = this;
      this.enemies.forEach(function(e, ei) {
        if (!e.alive || !e.entryFromX) return;
        e.ox = e.entryFromX * (1 - easeOut);
        e.oy = 0;
        e.airY = -Math.sin(fIn * Math.PI) * 24;
        e.tilt = -0.16 * (1 - easeOut);
        if (fIn > 0.72 && !e._landed) {
          e._landed = true;
          e.hitSquash = 0.30;
          selfI.spawnDust(e.x, e.y + 5, '#d8be98', 5);
        }
      });
      this.heroes.forEach(function(h, hi) {
        if (!h.alive || !h.entryFromX) return;
        h.ox = h.entryFromX * (1 - easeOut);
        var jStride = Math.sin(fIn * Math.PI * 3 + hi * 0.9);
        h.oy = 0;
        h.airY = -Math.abs(jStride) * 10 * (1 - fIn);
        h.tilt = 0.12 * (1 - easeOut);
      });
      if (this.introT >= this.introDur) {
        this.enemies.forEach(function(e) { e.ox = 0; e.oy = 0; e.airY = 0; e.tilt = 0; e.entryFromX = 0; e._landed = false; });
        this.heroes.forEach(function(h) { h.ox = 0; h.oy = 0; h.airY = 0; h.tilt = 0; h.entryFromX = 0; });
        this.phase = 'turn_advance';
      }
    } else if (this.phase === 'wave_transition') {
      this.waveTransT += rawDt;
      var pW = Math.min(1, this.waveTransT / Math.max(0.2, this.waveTransDur));
      this.phaseT = Math.max(0, this.waveTransDur - this.waveTransT);
      // Smooth S-curve world scroll (exact 1.0 tile travel -> clean sister chamber landing!)
      var easeW = pW < 0.5 ? (2 * pW * pW) : (1 - Math.pow(-2 * pW + 2, 2) / 2);
      var prevDist = this.worldDist;
      this.worldDist = this.worldDistFrom + (this.worldDistTo - this.worldDistFrom) * easeW;
      var dDist = this.worldDist - prevDist;
      var spdW = Math.sin(pW * Math.PI);
      this.runSpeed = spdW;
      this.bgScroll = this.worldDist * (this.w || 880);
      this.bgScrollTarget = this.bgScroll;

      // Scroll ground decals, orbs & KO enemy corpses backward with the floor!
      var groundShiftPx = dDist * (this.w || 880) * 1.05;
      for (var dci = this.decals.length - 1; dci >= 0; dci--) {
        this.decals[dci].x -= groundShiftPx;
        if (this.decals[dci].x < -120) this.decals.splice(dci, 1);
      }
      for (var obi = this.orbs.length - 1; obi >= 0; obi--) {
        this.orbs[obi].x -= groundShiftPx;
        if (this.orbs[obi].x < -60) this.orbs.splice(obi, 1);
      }
      this.enemies.forEach(function(e) { e.ox -= groundShiftPx; });

      // Dynamic camera lead ahead of charging squad (safe 1.055x zoom)
      this.setCamFocus(this.w * (0.50 + spdW * 0.055), this.h * 0.54, 1.0 + spdW * 0.055);
      if (pW > 0.14 && pW < 0.84) {
        this.speedLinesT = Math.max(this.speedLinesT, 0.12);
        this.speedLinesCol = (this.cfg && this.cfg.bg === 'bg_cryo') ? '#8ef6ff' : ((this.cfg && this.cfg.bg === 'bg_void') ? '#df78ff' : '#ffe082');
      }

      // Rhythmic stone footstep SFX synced to squad sprint cadence
      this.footstepAcc += rawDt * (0.65 + spdW * 1.15);
      if (spdW > 0.26 && this.footstepAcc >= 0.19) {
        this.footstepAcc = 0;
        this.stepCount++;
        if (FCL.AUDIO && FCL.AUDIO.footstep) FCL.AUDIO.footstep(this.stepCount);
      }

      var selfW = this;
      var dustCol = (this.cfg && this.cfg.bg === 'bg_cryo') ? 'rgba(205,244,255,0.82)'
        : ((this.cfg && this.cfg.bg === 'bg_void') ? 'rgba(205,155,255,0.75)' : 'rgba(232,196,154,0.82)');
      var braking = (pW > 0.82);
      this.heroes.forEach(function(h, hi) {
        if (!h.alive) return;
        var isFlier = (h.id === 'valkyrie' || h.id === 'ash_dragon');
        var stridePhase = selfW.t * 18.5 + hi * 1.45;
        var stride = Math.sin(stridePhase);
        // Squad genuinely surges forward across the arena and brakes cleanly back into slot!
        h.ox = spdW * (54 + hi * 10) + Math.sin(selfW.t * 9 + hi) * 5 * spdW;
        h.oy = 0;
        if (isFlier) {
          h.airY = -10 * spdW + Math.sin(selfW.t * 7.2 + hi) * 4;
          h.tilt = braking ? -0.05 : (0.18 * spdW);
          h.atkSx = 1 + spdW * 0.06;
          h.atkSy = 1 - spdW * 0.04;
        } else {
          h.airY = -Math.abs(stride) * (15 * spdW);
          h.tilt = braking ? (-0.07 * (1 - pW) * 5.5) : (0.16 * spdW + stride * 0.045 * spdW);
          h.atkSx = 1 + spdW * 0.065 * Math.cos(stridePhase * 2);
          h.atkSy = 1 - spdW * 0.055 * Math.cos(stridePhase * 2);
          if ((spdW > 0.30 && Math.abs(stride) < 0.24 && Math.random() < 0.65) || (braking && Math.random() < 0.45)) {
            selfW.spawnDust(h.x + h.ox - 12, h.y + 6, dustCol, 1);
          }
        }
        if (spdW > 0.72 && (hi === 0 || hi === 2) && selfW.ghosts.length < 10 && Math.random() < 0.28) {
          var gCol = (selfW.cfg && selfW.cfg.bg === 'bg_cryo') ? '#4ce8ff' : ((selfW.cfg && selfW.cfg.bg === 'bg_void') ? '#d86bff' : '#ffd826');
          selfW.ghosts.push({
            asset: h.asset, x: h.x + h.ox, y: h.y + (h.airY || 0), dScale: h.depthScale || 1,
            isBoss: false, side: 'hero', tilt: h.tilt, sx: h.atkSx || 1, sy: h.atkSy || 1,
            col: gCol, life: 0.20, max: 0.20
          });
        }
      });

      if (pW >= 1) {
        this.runSpeed = 0;
        this.worldDist = this.worldDistTo;
        this.camZoomTarget = 1.0;
        this.camFocusTargetX = this.w * 0.5;
        this.camFocusTargetY = this.h * 0.5;
        this.heroes.forEach(function(h) { h.ox = 0; h.oy = 0; h.airY = 0; h.tilt = 0; h.atkSx = 1; h.atkSy = 1; });
        this.spawnWave(this.waveIdx + 1);
      }
    } else if (this.phase === 'turn_advance') {
      var alive = all.filter(function(u) { return u.alive; });
      if (!alive.length) return;
      // Advance turn meters smoothly
      var step = dt * 62;
      var ready = null;
      for (var k = 0; k < alive.length; k++) {
        var u = alive[k];
        if (this.timeStopT > 0 && u.side === 'enemy') continue;
        var spdMult = this.getUnitStatus(u, 'freeze') ? (u.isBoss ? 0.85 : 0.72) : 1.0;
        if (u.side === 'enemy' && this.activeArenaScar && this.activeArenaScar.stat === 'slow') spdMult *= 0.88;
        u.tm += (u.spd / 100) * step * spdMult;
        if (u.tm >= 100 && (!ready || u.tm > ready.tm)) ready = u;
      }
      if (ready) {
        ready.tm = 0;
        this.beginTurn(ready);
      }
    } else if (this.phase === 'timed_ring' && this.timedRing) {
      this.timedRing.t += rawDt;
      if (this.timedRing.t >= this.timedRing.dur) {
        var tr = this.timedRing;
        this.timedRing = null;
        this.launchSkillAnim(tr.actor, tr.skillIdx, tr.target, false);
      }
    } else if (this.phase === 'parry_ring' && this.parryRing) {
      this.parryRing.t += rawDt;
      if (this.parryRing.t >= this.parryRing.dur) {
        var pr0 = this.parryRing;
        this.parryRing = null;
        if (pr0.isPrologueParry) {
          this._prologueParryDone = true;
          this.fury = 100;
          this._duoCdT = 0;
          this.spawnComicWord(this.w * 0.5, this.h * 0.30, 'ЩИТ БАСТИОНА ДЕРЖИТ! +100% ДУЭТ', '#ffd84a');
          this.showBanner('ЯРОСТЬ 100%! ЖМИ «ДУЭТ» ДЛЯ ПАРНОЙ УЛЬТЫ!', '#ffd84a', 2.4);
          var bastMiss = this.heroes.find(function(hh) { return hh.alive && hh.id === 'bastion'; }) || pr0.target;
          if (bastMiss && pr0.enemy && pr0.enemy.alive) {
            this.applyDirectDmg(pr0.enemy, Math.max(85, Math.round(bastMiss.atk * 1.15)), '#ffd84a', 'ОТПОР ЩИТА!');
            this.hitBossBreak(pr0.enemy, 1.0, false);
          }
          this.launchEnemyAnim(pr0.enemy, pr0.pickIdx, pr0.sk, pr0.target, false);
        } else {
          this._bannerDimT = 0.35;
          this.spawnComicWord(this.w * 0.5, this.h * 0.56, 'БЛОК ПРОПУЩЕН!', '#ff364a');
          this.launchEnemyAnim(pr0.enemy, pr0.pickIdx, pr0.sk, pr0.target, false);
        }
      }
    } else if (this.phase === 'animating' && this.anim) {
      this.updateAnim(dt);
    }
  },

  triggerBiomeWeatherEffect(hero) {
    if (!this.cfg || this.isDummy) return;
    var bg = this.cfg.bg || 'bg_lava';
    var turn = this.heroTurnCount || 0;
    var aliveE = this.enemies.filter(function(e) { return e.alive; });
    if (!aliveE.length || turn < 2) return;
    if (bg === 'bg_lava' && turn % 3 === 0) {
      var burned = aliveE.filter(function(e) { return e.statuses && e.statuses.some(function(s) { return s.id === 'burn'; }); });
      if (burned.length) {
        var self = this;
        burned.forEach(function(e) {
          var d = Math.max(25, Math.min(260, Math.round(e.maxHp * 0.045)));
          self.applyDirectDmg(e, d, '#ff6e1c', 'ЖАР ЛАВЫ!');
        });
      }
    } else if (bg === 'bg_cryo' && turn % 4 === 0) {
      var pickC = aliveE[Math.floor(Math.random() * aliveE.length)];
      if (pickC) {
        this.addStatus(pickC, 'freeze', 1);
        this.spawnFloat(pickC.x, pickC.y - 64, 'БУРЯ: ЛЁД!', '#78f0ff', true);
        this.spawnRing(pickC.x, pickC.y - 24, '#78f0ff', 12, 72);
      }
    } else if (bg === 'bg_void' && turn % 3 === 0) {
      var pickV = aliveE[Math.floor(Math.random() * aliveE.length)];
      if (pickV) {
        var vd = Math.max(30, Math.min(240, Math.round(pickV.maxHp * 0.06)));
        this.applyDirectDmg(pickV, vd, '#c45cff', 'МОЛНИЯ РАЗЛОМА!');
        if (this.spawnAnimBurst) this.spawnAnimBurst('anim_sky_thunder', pickV.x, pickV.y - 84, 250, 0.58, 0, 0.98);
        this.fury = Math.min(100, (this.fury || 0) + 15);
        this.spawnFloat(hero.x, hero.y - 68, '+15% ДУЭТ', '#c45cff', false);
      }
    } else if (bg === 'bg_dragon' && turn % 4 === 0 && hero && hero.alive) {
      this.addStatus(hero, 'atkUp', 1);
      this.spawnFloat(hero.x, hero.y - 68, 'ПЕПЕЛ: +АТК!', '#ff9624', true);
    } else if (bg === 'bg_prime' && turn % 4 === 0) {
      var low = this.getLowestAlly();
      if (low && this.addShield) {
        var sh = Math.round(low.maxHp * 0.08);
        this.addShield(low, sh);
        this.spawnFloat(low.x, low.y - 68, 'ГОРН: +' + sh + ' ЩИТ', '#ffd84a', true);
      }
    }
  },

  beginTurn(u) {
    if (u && u.side === 'hero' && this.triggerBiomeWeatherEffect) {
      this.triggerBiomeWeatherEffect(u);
    }
    if (u && u.side === 'hero' && this.isDummy && (this.heroTurnCount || 0) >= (this.raidTurnsMax || 10)) {
      this.phase = 'ended';
      FCL.AUDIO.win();
      this.syncHud();
      if (this.cfg && this.cfg.onFinish) {
        this.cfg.onFinish({
          win: true, stars: 3, stats: this.battleStats,
          dummyDmg: this.dummyDmg,
          squadIds: this.heroes.map(function(h) { return h.id; })
        });
      }
      return;
    }
    if (u.isBoss && (u.omenBrokenBonusTurns || 0) > 0) {
      u.omenBrokenBonusTurns = Math.max(0, u.omenBrokenBonusTurns - 1);
    }
    if (u.isBoss) u._bastResBrokenThisTurn = false;
    if (u.isBoss && !(this.cfg && this.cfg.isPrologue) && !this.isDummy && !this.isRaid) {
      u.bossTurnsTaken = (u.bossTurnsTaken || 0) + 1;
      if (u.bossTurnsTaken >= 4) {
        u.bossEscalation = (u.bossEscalation || 0) + 1;
        u.atk = Math.round(u.atk * 1.13);
        if (u.bossEscalation === 1) {
          this.spawnFloat(u.x, u.y - 84, 'ЯРОСТЬ КОЛОССА РАСТЁТ!', '#ff4e58', true);
        }
      }
    }
    if (u.isBoss && u.broken && !this.getUnitStatus(u, 'stun')) {
      u.broken = false;
      u.breakCount = (u.breakCount || 0) + 1;
      u.maxBreak = (u.baseBreak || u.maxBreak || 5) + Math.min(6, u.breakCount * 2);
      u.breakPts = u.maxBreak;
      u.poiseImmuneTurns = 1;
      u._poiseMsgShown = false;
      this.spawnFloat(u.x, u.y - 68, 'ЗАКАЛКА СТОЙКОСТИ!', '#d8e8ff', true);
    }
    this.activeUnit = u;
    this.previewSkillIdx = null;
    if (u && (this.camZoomTarget || 1) <= 1.01) {
      this.camFocusTargetX = this.w * (u.side === 'hero' ? 0.475 : 0.525);
    }
    // Tick cooldowns
    for (var i = 0; i < u.cds.length; i++) {
      if (u.cds[i] > 0) u.cds[i]--;
    }

    if (u.side === 'hero') {
      this.waveHeroTurns = (this.waveHeroTurns || 0) + 1;
      this.totalHeroTurns = (this.totalHeroTurns || 0) + 1;
      if ((this._duoCdTurns || 0) > 0) this._duoCdTurns--;
      if (this.cardsLv && this.cardsLv.card_hourglass && (this.totalHeroTurns % 3 === 0)) {
        var hgLv = this.cardsLv.card_hourglass;
        for (var hci = 0; hci < u.cds.length; hci++) {
          if (u.cds[hci] > 0) u.cds[hci] = Math.max(0, u.cds[hci] - 1);
        }
        u.tm = Math.min(99, (u.tm || 0) + 20 + (hgLv - 1) * 3);
        this.battleStats.cardProcs = (this.battleStats.cardProcs || 0) + 1;
        this.spawnFloat(u.x, u.y - 68, 'ЧАСЫ ВРЕМЕНИ: -1 КД!', '#ffd84a', false);
      }
    }

    // Start-of-turn passives (Seraphima heal & Hephaestion Living Alloy growth)
    if (u.side === 'hero') {
      if ((u._modSelenaCd || 0) > 0) u._modSelenaCd--;
      if ((u._modPrimeCd || 0) > 0) u._modPrimeCd--;
      if ((this._overforgeScarCd || 0) > 0) this._overforgeScarCd--;
      if (this.activeArenaScar && !this.activeArenaScar.permanent) {
        this.activeArenaScar.turnsLeft--;
        if (this.activeArenaScar.turnsLeft <= 0) this.activeArenaScar = null;
      }
    }
    if (u.side === 'hero' && u.id === 'seraphima' && u.stars >= 2 && !this.cfg.noHeal) {
      var low = this.getLowestAlly();
      if (low) this.healUnit(low, Math.round(low.maxHp * 0.05), u);
    }
    if (u.side === 'hero' && u.id === 'hephaestion' && u.stars >= 2 && this.addAlloyStacks) {
      this.addAlloyStacks(u, 1, false);
    }

    // Process DoTs (Burn / Poison)
    var burn = this.getUnitStatus(u, 'burn');
    if (burn) {
      var bd = Math.round(u.maxHp * 0.08);
      if (u.side === 'enemy' && this.activeArenaScar && this.activeArenaScar.stat === 'burn') {
        bd = Math.round(bd * 1.20);
      }
      this.applyDirectDmg(u, bd, '#ff7b1c', 'ГОРЕНИЕ');
    }
    var pois = this.getUnitStatus(u, 'poison');
    if (pois && u.alive) {
      var pd = Math.round(u.maxHp * 0.07);
      this.applyDirectDmg(u, pd, '#5cff9d', 'ЯД');
    }

    if (!u.alive) {
      this.checkWaveEnd();
      return;
    }

    // Check Stun
    var stunned = this.getUnitStatus(u, 'stun');
    if (stunned) {
      this.spawnFloat(u.x, u.y - 52, 'ОГЛУШЁН!', '#ffe066', true);
      this.tickStatuses(u);
      this.phase = 'intro';
      this.phaseT = 0.45 / this.speedMult;
      this.syncHud();
      return;
    }

    if (u.side === 'hero') {
      this.boostLv = 0;
      this.forgeCharge = Math.min(this.forgeMax, this.forgeCharge + 1);
      this.refreshEnemyIntents();
      if (FCL.AUDIO && FCL.AUDIO.lethalWarn) {
        var lethalEn = this.enemies.find(function(en) { return en.alive && en.intent && en.intent.isLethal && en.tm >= 45; });
        if (lethalEn) FCL.AUDIO.lethalWarn(this.unitPan(lethalEn));
      }
      this.maybeSpawnWeakZone();
      this._synVanguardUsed = false;
      this._synTimeUsed = false;
      this.getValidTarget();
      this.phase = 'player_input';
      this.camZoomTarget = 1.0;
      this.camFocusTargetX = this.w * 0.5;
      this.camFocusTargetY = this.h * 0.5;
      this.syncHud();
      if (this.autoMode) {
        var self = this;
        if (this._autoTurnTimer) clearTimeout(this._autoTurnTimer);
        var runAutoCheck = function() {
          self._autoTurnTimer = null;
          if (!self.active || self.phase !== 'player_input' || self.activeUnit !== u) return;
          if ((self.isBlockedByModal && self.isBlockedByModal()) || (typeof document !== 'undefined' && document.hidden)) {
            self._autoTurnTimer = setTimeout(runAutoCheck, 250);
            return;
          }
          self.runAutoHeroTurn(u);
        };
        this._autoTurnTimer = setTimeout(runAutoCheck, Math.round(360 / this.speedMult));
      }
    } else {
      this.phase = 'animating';
      this.runEnemyTurn(u);
      this.syncHud();
    }
  },

  tickStatuses(u) {
    u.statuses.forEach(function(s) { s.dur--; });
    u.statuses = u.statuses.filter(function(s) { return s.dur > 0; });
  },

  getLowestAlly() {
    var alive = this.heroes.filter(function(h) { return h.alive; });
    if (!alive.length) return null;
    alive.sort(function(a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); });
    return alive[0];
  },

  checkWaveEnd() {
    if (this.phase === 'wave_transition' || this.phase === 'victory_salute' || this.phase === 'finisher' || this.phase === 'ended') return;
    var aliveH = this.heroes.filter(function(h) { return h.alive; });
    var aliveE = this.enemies.filter(function(e) { return e.alive; });
    if (!aliveH.length) {
      this.phase = 'ended';
      if (this.isRaid && this.raidDmg > 0) {
        FCL.AUDIO.win();
        this.syncHud();
        if (this.cfg && this.cfg.onFinish) {
          this.cfg.onFinish({
            win: true,
            stars: this.raidPhase >= 3 ? 3 : (this.raidPhase >= 2 ? 2 : 1),
            stats: this.battleStats,
            raidDmg: this.raidDmg,
            raidPhase: this.raidPhase,
            squadIds: this.heroes.map(function(h){ return h.id; })
          });
        }
        return;
      }
      if (this.isRift && (this.riftWave || 1) > 1) {
        FCL.AUDIO.win();
        this.syncHud();
        var cleared = Math.max(1, (this.riftWave || 1) - 1);
        if (this.cfg && this.cfg.onFinish) {
          this.cfg.onFinish({
            win: true,
            stars: Math.min(3, Math.floor((cleared - 1) / 3) + 1),
            riftWaves: cleared,
            stats: this.battleStats,
            squadIds: this.heroes.map(function(h) { return h.id; })
          });
        }
        return;
      }
      var vbLose = document.getElementById('view-battle');
      if (vbLose) vbLose.classList.add('in-cine');
      FCL.AUDIO.lose();
      this.syncHud();
      if (this.cfg && this.cfg.onFinish) this.cfg.onFinish({ win: false, stars: 0, stats: this.battleStats });
      return;
    }
    if (!aliveE.length) {
      if (this.isRift) {
        this.riftWave = (this.riftWave || 1) + 1;
        this.cfg.scale = 1.0 + (this.riftWave - 1) * 0.14;
        var nextWave = this.generateRiftWave(this.riftWave);
        this.cfg.waves.push(nextWave);
        this.paused = true;
        var selfR = this;
        if (FCL.UI && FCL.UI.openRiftBlessingModal) {
          FCL.UI.openRiftBlessingModal(this.riftWave, function(blId) {
            selfR.applyRiftBlessing(blId);
            selfR.paused = false;
            selfR.startNextWaveTransition();
          });
        } else {
          this.paused = false;
          this.startNextWaveTransition();
        }
        return;
      }
      if (this.waveIdx + 1 < this.cfg.waves.length) {
        // Stage 2: Full 3-Layer Parallax Run across 1 exact tile into the next chamber!
        this.activeUnit = null;
        this.anim = null;
        this.speech = null; this.queuedSpeech = null;
        this.phase = 'wave_transition';
        this.waveTransT = 0;
        this.waveTransDur = 1.50 / (this.speedMult > 1 ? 1.45 : 1.0);
        this.phaseT = this.waveTransDur;
        this.worldDistFrom = this.worldDist;
        this.worldDistTo = Math.round(this.worldDist) + 1.0;
        this.footstepAcc = 0;
        this.stepCount = 0;
        var self = this;
        this.heroes.forEach(function(h, hi) {
          if (!h.alive) return;
          if (!self.cfg.noHeal && h.hp < h.maxHp) {
            var healAmt = Math.min(h.maxHp - h.hp, Math.round(h.maxHp * 0.10));
            if (healAmt > 0) {
              h.hp += healAmt;
              self._floatStaggerY = hi * 12 - 16;
              self.spawnFloat(h.x, h.y - 68, '+' + healAmt, '#5cff9d', false);
              self._floatStaggerY = 0;
            }
          }
          for (var c = 0; c < h.cds.length; c++) if (h.cds[c] > 0) h.cds[c]--;
        });
        this.showBanner('ПРОРЫВ → ВОЛНА ' + (this.waveIdx + 2) + '/' + this.cfg.waves.length, '#ffd826', 1.15);
        this.syncHud();
      } else {
        var fallen = this.heroes.length - aliveH.length;
        var stars = fallen === 0 ? 3 : (fallen === 1 ? 2 : 1);
        var lastFoe = this.enemies[this.enemies.length - 1];
        this.phase = 'victory_salute';
        var vbVic = document.getElementById('view-battle');
        if (vbVic) vbVic.classList.add('in-cine');
        var vicFast = this.isFastCinema ? this.isFastCinema() : false;
        this.victorySaluteMaxT = vicFast ? 0.78 : 1.15;
        this.victorySaluteT = this.victorySaluteMaxT;
        this.finisherMaxT = vicFast ? 1.35 : 2.60;
        this.finisherT = this.finisherMaxT;
        this.comicWords = [];
        this.speech = null; this.queuedSpeech = null;
        this.cutIn = null;
        this.pendingWin = { win: true, stars: stars, stats: this.battleStats, squadIds: this.heroes.map(function(h){ return h.id; }) };
        this.flashDim = 0.24;
        this.shake = 10;
        this.setCamFocus(this.w * 0.34, this.h * 0.68, 1.07);
        var selfSal = this;
        aliveH.forEach(function(hh) {
          selfSal.spawnRing(hh.x, hh.y - 22, hh.skinCol || '#ffd84a', 12, 68);
          selfSal.spawnParticles(hh.x, hh.y - 30, hh.skinCol || '#ffd84a', 14);
        });
        if (lastFoe) {
          this.spawnBurst(lastFoe.x, lastFoe.y - 32, '#ffd826', 72);
        }
        this.spawnComicWord(this.w * 0.36, this.h * 0.22, 'ПОБЕДА ОТРЯДА!', '#ffd84a');
        if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('horn', 0.45, 1.12);
        this.syncHud();
      }
      return;
    }
    this.refreshEnemyIntents();
    this.phase = 'turn_advance';
    this.syncHud();
  },

  onCanvasTap(e) {
    FCL.AUDIO.init();
    var rect = this.canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var zCam = this.camZoom || 1;
    if (zCam > 1.003) {
      x = (x - this.camFocusX) / zCam + this.camFocusX;
      y = (y - this.camFocusY) / zCam + this.camFocusY;
    }

    // -1.7 Tap-to-skip Victory Finisher Poster (unlocked after 0.70s -> sleek exit to loot!)
    if (this.phase === 'finisher' && this.finisherT > 0.35) {
      var finElapsed = (this.finisherMaxT || 2.60) - this.finisherT;
      if (finElapsed >= 0.70) {
        this.finisherT = 0.34;
      }
      return;
    }

    // -1.6 Tap-to-skip Boss Phase 2 Awakening (unlocked after 0.55s!)
    if (this.phase === 'boss_phase2' && this.bossPhase2 && this.bossPhase2.t >= 0.55) {
      this.finishBossPhase2();
      return;
    }

    // -1.5 Tap-to-skip Boss Cinematic Entrance (unlocked after 0.45s!)
    if (this.phase === 'boss_intro' && this.bossIntro && this.bossIntro.t >= 0.45) {
      this.bossIntro.t = this.bossIntro.dur;
      return;
    }

    // -1.1 Tap-to-skip Duo Eye Clash (unlocked after 0.55s!)
    if (this.phase === 'duo_eye_clash' && this.eyeClash) {
      if (this.eyeClash.t >= 0.55) {
        FCL.AUDIO.playBuf('anvil', 0.70, 0.86);
        FCL.AUDIO.playBuf('crush', 0.66, 0.80);
        this.finishEyeClash();
      }
      return;
    }

    // -1. Tap-to-skip Anime DUO Ultimate Cinema (unlocked after 0.55s!)
    if (this.phase === 'duo_cinematic' && this.duoCine) {
      if (this.duoCine.t >= 0.55) {
        FCL.AUDIO.playBuf('anvil', 0.72, 0.84);
        FCL.AUDIO.playBuf('crush', 0.66, 0.78);
        this.finishDuoCinematic();
      }
      return;
    }

    // 0. Interactive Boss Parry Ring Hit!
    if (this.phase === 'parry_ring' && this.parryRing) {
      var pr = this.parryRing;
      var pf = pr.t / pr.dur;
      var hasPactParry = Boolean(this.activePactSeals && this.activePactSeals.indexOf('pact_parry') !== -1);
      var loP = pr.isPrologueParry ? 0.28 : (hasPactParry ? (pr.wide ? 0.44 : 0.50) : (pr.wide ? 0.34 : 0.42));
      var hiP = pr.isPrologueParry ? 0.92 : (hasPactParry ? (pr.wide ? 0.86 : 0.80) : (pr.wide ? 0.92 : 0.88));
      var okParry = (pf >= loP && pf <= hiP);
      this.parryRing = null;
      if (pr.isPrologueParry) {
        this._prologueParryDone = true;
        this.fury = 100;
        this._duoCdT = 0;
        if (!okParry) {
          this.spawnComicWord(this.w * 0.5, this.h * 0.30, 'СКОЛЬЗЯЩИЙ БЛОК! +100% ДУЭТ', '#ffd84a');
          this.showBanner('ЯРОСТЬ 100%! ЖМИ «ДУЭТ» ДЛЯ ПАРНОЙ УЛЬТЫ!', '#ffd84a', 2.4);
          var bastGr = this.heroes.find(function(hh) { return hh.alive && hh.id === 'bastion'; }) || pr.target;
          if (bastGr && pr.enemy && pr.enemy.alive) {
            this.applyDirectDmg(pr.enemy, Math.max(85, Math.round(bastGr.atk * 1.15)), '#ffd84a', 'ОТПОР ЩИТА!');
            this.hitBossBreak(pr.enemy, 1.0, false);
          }
        }
      }
      if (okParry) {
        if (pr.isPrologueParry) {
          this.showBanner('ИДЕАЛЬНОЕ ПАРИРОВАНИЕ! ЯРОСТЬ 100% — ЖМИ ДУЭТ!', '#4ce8ff', 2.4);
          if (pr.enemy && pr.enemy.alive && !pr.enemy.broken && this.hitBossBreak) {
            this.hitBossBreak(pr.enemy, 1.0, false);
          }
        }
        var pU = pr.target || pr.enemy;
        if (this.spawnAnimBurst && pU) {
          this.spawnAnimBurst('anim_parry_clash', pU.x + (pU.side === 'hero' ? 18 : 0), pU.y - 40, 235, 0.46, 0, 1.0);
        }
        FCL.AUDIO.parryDeflect(this.unitPan(pU));
        this.addFury(30);
        this.addForgeIngots(this.riftParryEcho ? 2 : 1, pr.target || this.heroes[0]);
        if (this.riftParryEcho) {
          var selfPe = this;
          this.enemies.forEach(function(oe) {
            if (!oe.alive) return;
            var peDmg = Math.max(45, Math.round(oe.maxHp * 0.12));
            selfPe.applyDirectDmg(oe, peDmg, '#5ef2ff', 'ЭХО БЛОКА!');
            selfPe.addStatus(oe, 'freeze', 1);
            selfPe.spawnRing(oe.x, oe.y - 24, '#5ef2ff', 10, 56);
          });
        }
        if (pr.enemy && pr.enemy.isBoss && pr.enemy.alive && !pr.enemy.broken && !pr.isPrologueParry && this.hitBossBreak) {
          this.hitBossBreak(pr.enemy, 1.0, false);
        }
        this.heroes.forEach(function(hh) {
          if (hh && hh.alive) hh.tm = Math.min(99, (hh.tm || 0) + 15);
        });
        this.comboChain = Math.min(5, this.comboChain + 1);
        this.battleStats.parries++;
        if (this.triggerEarthCoalitionShield) this.triggerEarthCoalitionShield('ЗЕМЛЯ: КАМЕННЫЙ ЩИТ!');
        if (this.addStylePoints) this.addStylePoints(hasPactParry ? 45 : 30, hasPactParry ? 'ЛЕЗВИЕ СУДЬИ!' : 'ИДЕАЛЬНЫЙ БЛОК!', '#5ee2ff');
        if (hasPactParry && pr.enemy && pr.enemy.isBoss && pr.enemy.alive && !pr.enemy.broken && this.hitBossBreak) {
          this.hitBossBreak(pr.enemy, 1.0, false);
        }
        if (this.bannerId === 'tr_parry' && pr.target && pr.target.alive && !(this.cfg && this.cfg.noHeal)) {
          this.healUnit(pr.target, Math.round(pr.target.maxHp * 0.06));
        }
        this.speedLinesT = 0.45; this.speedLinesCol = '#4ce8ff';
        this.impactFlash = Math.max(this.impactFlash || 0, 0.30);
        this.hitStop = Math.max(this.hitStop || 0, 0.068);
        this.impactFrameT = Math.max(this.impactFrameT || 0, 0.068);
        if (this.triggerSlowMo) this.triggerSlowMo(0.26, 0.30, 0.42);
        this.camRoll = 0.026;
        if (FCL.AUDIO && FCL.AUDIO.impactMicroSilence) FCL.AUDIO.impactMicroSilence(36);
        this.impactKind = 'parry';
        this.impactX = pr.x;
        this.impactY = pr.y;
        this.counterBanner = { text: 'ПЕРЕХВАТ!', col: '#4ce8ff', life: 0.46, max: 0.46 };
        this.setCamFocus(pr.x, pr.y, 1.11);
        if (pr.target && pr.target.alive) { pr.target.ox = (pr.target.ox || 0) + 34; pr.target.flash = 0.36; }
        this.spawnForgeOrb('cryo');
        if (this.cfg && this.cfg.mutator === 'tower_break') this.spawnForgeOrb('storm');
        if (this.hasRelicSet('set_aegis')) {
          var selfB = this;
          var aegPct = 0.12 * this.setMult;
          this.heroes.forEach(function(hh) {
            if (!hh.alive) return;
            if (!selfB.cfg || !selfB.cfg.noHeal) selfB.healUnit(hh, Math.round(hh.maxHp * aegPct));
            selfB.cleanseUnit(hh, 1);
          });
          this.spawnFloat(this.w * 0.28, this.h * 0.42, 'РЕЗОНАНС ОПЛОТА!', '#38d8ff', true);
          FCL.AUDIO.resonance(-0.2);
        }
        this.spawnRing(pr.x, pr.y, '#24d8ff', 14, 78);
        this.spawnBurst(pr.x, pr.y, '#24d8ff', 54);
        this.spawnComicWord(this.w * 0.32, this.h * 0.32, 'ИДЕАЛЬНЫЙ БЛОК! -75% • +15% ХОД', '#4ce8ff');
        if (this.cfg && this.cfg.dailyOrderId === 'day_iron_parry') {
          var selfIp = this;
          this.heroes.forEach(function(hh) { if (hh.alive && selfIp.addShield) selfIp.addShield(hh, Math.round(hh.maxHp * 0.12)); });
          var ipHero = (pr.target && pr.target.alive) ? pr.target : this.heroes.find(function(hh){ return hh.alive; });
          if (ipHero && pr.enemy && pr.enemy.alive) {
            var ipDmg = Math.max(60, Math.round(ipHero.atk * 1.60));
            this.applyDirectDmg(pr.enemy, ipDmg, '#62d4ff', 'ЗАКАЗ ДНЯ: КОНТР ×2!');
          }
        }
        if (this.orderId === 'anvil' && pr.enemy && pr.enemy.alive) {
          var defHero = (pr.target && pr.target.alive) ? pr.target : this.heroes.find(function(hh){ return hh.alive; });
          if (defHero) {
            var charmC = (this.cardsLv && this.cardsLv.card_order_charm) ? (1.22 + (this.cardsLv.card_order_charm - 1) * 0.04) : 1.0;
            var ctrDmg = Math.max(45, Math.round(defHero.atk * 1.0 * charmC));
            this.applyDirectDmg(pr.enemy, ctrDmg, '#4ce8ff', 'КОНТР-НАКОВАЛЬНЯ!');
            this.addFury(12);
            this.battleStats.orderProcs = (this.battleStats.orderProcs || 0) + 1;
            this.triggerReactiveBanter('order', defHero, pr.enemy);
            if (!pr.enemy.alive) {
              if (!this.enemies.some(function(e){ return e.alive; })) {
                this.checkWaveEnd();
              } else {
                this.phase = 'turn_advance';
                this.getValidTarget();
                this.syncHud();
              }
              return;
            }
          }
        }
      }
      this.launchEnemyAnim(pr.enemy, pr.pickIdx, pr.sk, pr.target, okParry);
      return;
    }

    // 1. Timed Critical Ring Hit
    if (this.phase === 'timed_ring' && this.timedRing) {
      var tr = this.timedRing;
      var frac = tr.t / tr.dur;
      var isSweet = frac >= 0.45 && frac <= 0.88;
      this.timedRing = null;
      if (isSweet) {
        FCL.AUDIO.perfect();
        this.addFury(24);
        this.addHeat(16);
        this.comboChain = Math.min(5, this.comboChain + 1);
        this.spawnComicWord(tr.x, tr.y - 38, 'ИДЕАЛЬНО! +25%', '#ffe066');
        if (this.addStylePoints) this.addStylePoints(22, 'ИДЕАЛЬНАЯ УЛЬТА!', '#ffe266');
      }
      this.launchSkillAnim(tr.actor, tr.skillIdx, tr.target, isSweet);
      return;
    }

    // 1.4 Monster Hunter Boss Armor Splinter Tap (46px mobile hitbox -> Counter-Throw at Boss + 1 Star Essence!)
    if (this.armorSplinters && this.armorSplinters.length) {
      for (var siT = this.armorSplinters.length - 1; siT >= 0; siT--) {
        var splT = this.armorSplinters[siT];
        if (splT.state !== 'ground') continue;
        var dxS = x - splT.x, dyS = y - splT.y;
        if (dxS * dxS + dyS * dyS <= 46 * 46) {
          this.collectArmorSplinter(splT);
          return;
        }
      }
    }

    // 1.45 v17.3 (2.4): Clickable Phase 2 Boss Elemental Totem Tap (48px mobile hitbox!)
    if (this.bossTotem && this.bossTotem.hp > 0 && (this.phase === 'player_input' || this.phase === 'turn_advance')) {
      var btT = this.bossTotem;
      var dxT = x - btT.x, dyT = y - (btT.y - 24);
      if (dxT * dxT + dyT * dyT <= 48 * 48) {
        if (this.hitBossTotem) this.hitBossTotem(1, true);
        return;
      }
    }

    // 1.5 Interactive Forge Orb Collection!
    for (var oi = this.orbs.length - 1; oi >= 0; oi--) {
      var ob = this.orbs[oi];
      var dxO = x - ob.x, dyO = y - ob.y;
      if (dxO * dxO + dyO * dyO <= 38 * 38) {
        this.collectForgeOrb(ob);
        return;
      }
    }

    // 1.75 Stage 4 Interactive Boss Weak Zone Tap!
    if (this.weakZone && this.weakZone.life > 0 && (this.phase === 'player_input' || this.phase === 'turn_advance')) {
      var wp = this.getWeakZoneScreenPos(this.weakZone);
      if (wp) {
        var dxW = x - wp.x, dyW = y - wp.y;
        var hitR = Math.max(40, wp.r + 16);
        if (dxW * dxW + dyW * dyW <= hitR * hitR) {
          this.triggerWeakZoneHit(this.weakZone, wp.boss, wp.x, wp.y);
          return;
        }
      }
    }

    // 1.85 v2.0.2 Direct On-Body Clickable Boss Part Reticles (34px mobile hitbox!)
    if ((this.phase === 'player_input' || this.phase === 'turn_advance') && this.enemies) {
      var tapBoss = this.enemies.find(function(e) { return e && e.alive && e.isBoss && e.parts && e.parts.length; });
      if (tapBoss && this.getBossPartScreenPos) {
        for (var bpi = 0; bpi < tapBoss.parts.length; bpi++) {
          if (tapBoss.parts[bpi].broken) continue;
          var bpPos = this.getBossPartScreenPos(tapBoss, bpi);
          if (bpPos) {
            var dxP = x - bpPos.x, dyP = y - bpPos.y;
            if (dxP * dxP + dyP * dyP <= 34 * 34) {
              this.selectBossPart(bpi, true);
              return;
            }
          }
        }
      }
    }

    // 2. Select Enemy Target
    var best = null, bestD = 75;
    for (var i = 0; i < this.enemies.length; i++) {
      var en = this.enemies[i];
      if (!en.alive) continue;
      var d = Math.hypot(x - en.x, y - (en.y - 32));
      if (d < bestD) { bestD = d; best = en; }
    }
    if (best) {
      var taunter = this.enemies.find(function(en) { return en.alive && en.statuses.some(function(s) { return s.id === 'taunt'; }); });
      if (taunter && taunter !== best) {
        this.spawnFloat(taunter.x, taunter.y - 62, 'ПРОВОКАЦИЯ!', '#38e2ff', true);
        return;
      }
      this.targetId = best.uid;
      FCL.AUDIO.click();
      this.syncHud();
    }
  },

  buildMiniSquadHtml(activeUid) {
    return '<div class="ba-squad-row">' + this.heroes.map(function(h) {
      var pct = h.alive ? Math.max(4, Math.min(100, Math.round((h.hp / Math.max(1, h.maxHp)) * 100))) : 0;
      var cls = 'bas-chip' + (h.uid === activeUid ? ' is-now' : '') + (!h.alive ? ' is-ko' : '') + (pct > 0 && pct <= 30 ? ' is-low' : '');
      var mSrc = (FCL.STATE && FCL.STATE.getPortraitSrc) ? FCL.STATE.getPortraitSrc(h.asset) : (FCL.CONFIG.ASSETS[h.asset] || '');
      return '<div class="' + cls + ' is-port-av" title="' + h.name + ' (' + h.hp + '/' + h.maxHp + ')">' +
        '<img src="' + mSrc + '" alt="">' +
        '<span class="bas-bar"><i style="width:' + pct + '%"></i></span>' +
      '</div>';
    }).join('') + '</div>';
  },

  showBattleTip(tipId, text) {
    if (!tipId || !text || typeof document === 'undefined') return;
    var m = FCL.STATE && FCL.STATE.meta;
    if (m && m.battleTipsSeen && m.battleTipsSeen[tipId]) return;
    if (m) {
      if (!m.battleTipsSeen) m.battleTipsSeen = {};
      m.battleTipsSeen[tipId] = true;
      FCL.STATE.save();
    }
    var vb = document.getElementById('view-battle');
    if (!vb) return;
    var old = document.getElementById('bat-tip-banner');
    if (old) old.remove();
    var el = document.createElement('div');
    el.id = 'bat-tip-banner';
    el.className = 'bat-tip-banner';
    el.innerHTML = '<span class="btip-ico">' + FCL.ICONS.get('anvil', 'ico-xs') + '</span><span class="btip-txt">' + text + '</span><span class="btip-x">✕</span>';
    el.addEventListener('click', function() { el.remove(); });
    vb.appendChild(el);
    setTimeout(function() { if (el && el.parentNode) el.remove(); }, 5800);
  },

  checkBattleTips() {
    if (!this.active || this.phase === 'ended' || this.phase === 'duo_cinematic' || this.phase === 'boss_intro') return;
    var m = FCL.STATE && FCL.STATE.meta;
    var seen = (m && m.battleTipsSeen) || {};
    if (!seen.atb && (this.heroTurnCount || 0) >= 1) {
      this.showBattleTip('atb', 'Следи за лентой ХОД сверху и комбинируй статусы (Горение + Лёд = ТЕРМОШОК!)');
    } else if (!seen.quench && ((this.orbs && this.orbs.length > 0) || (this.heat || 0) >= 50)) {
      this.showBattleTip('quench', 'Тапай по Сферам на поле и жми ЗАКАЛКУ при 100% Жара для взрыва!');
    } else if (!seen.duo && (this.duoGauge || 0) >= 100) {
      this.showBattleTip('duo', 'Шкала ДУЭТА полна! Жми ДУЭТ-УЛЬТУ для кино-атаки двух героев!');
    }
  },

  syncHud() {
    if (!this.active) return;
    if (this.syncStoryTip) this.syncStoryTip();
    var elStage = document.getElementById('bat-stage-pill');
    if (elStage) {
      if (this.isRift) {
        elStage.innerHTML = '<span>РАЗЛОМ • ВОЛНА ' + this.riftWave + (this.riftWave % 3 === 0 ? ' • БОСС' : '') + '</span>';
      } else if (this.isDummy) {
        var fmtDm = this.dummyDmg >= 1000 ? (this.dummyDmg / 1000).toFixed(1) + 'K' : String(this.dummyDmg);
        elStage.innerHTML = '<span>ПОЛИГОН • ХОД ' + Math.min(this.raidTurnsMax, this.heroTurnCount || 0) + '/' + this.raidTurnsMax + ' • УРОН ' + fmtDm + '</span>';
      } else if (this.isRaid) {
        var fmtD = this.raidDmg >= 1000 ? (this.raidDmg / 1000).toFixed(1) + 'K' : String(this.raidDmg);
        elStage.innerHTML = '<span>ХОД ' + Math.min(this.raidTurnsMax, this.heroTurnCount || 0) + '/' + this.raidTurnsMax + ' • ФАЗА ' + this.raidPhase + ' • УРОН ' + fmtD + '</span>';
      } else {
        elStage.innerHTML = '<span>ВОЛНА ' + (this.waveIdx + 1) + '/' + this.cfg.waves.length + '</span>';
      }
    }

    var elOrd = document.getElementById('bat-order-pill');
    if (elOrd && this.activeOrder) {
      var embS = (this.activeOrder.emblem && FCL.CONFIG.ASSETS[this.activeOrder.emblem]) ? FCL.CONFIG.ASSETS[this.activeOrder.emblem] : '';
      var lkN = this.luckRates ? this.luckRates.luck : 10;
      elOrd.style.borderColor = this.activeOrder.col || '#e0a42b';
      elOrd.innerHTML =
        (embS ? '<img class="bop-img" src="' + embS + '" alt="">' : FCL.ICONS.get(this.activeOrder.ico, 'ico-xs')) +
        '<span style="color:' + (this.activeOrder.col || '#ffe285') + '">' + this.activeOrder.short + '</span>' +
        '<em>★' + lkN + '</em>';
    }

    if (this.checkBattleTips) this.checkBattleTips();
    var elSpd = document.getElementById('btn-bat-speed');
    if (elSpd) elSpd.textContent = '×' + this.speedMult;

    // Stage R4: Progressive Chapter 1 HUD Reveal (1-1 Core+Ingots -> 1-2 Forge -> 1-3 Quench -> 1-4 Boss Full HUD)
    var vbTier = document.getElementById('view-battle');
    if (vbTier) {
      var hudTier = 4;
      var mStats = (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.stats) || {};
      if (this.cfg && this.cfg.mode === 'story' && this.cfg.chIdx === 0 && !this.cfg.isHard && !this.cfg.isPrologue && !(mStats.ch1Clear > 0)) {
        var eIdx = Number(this.cfg.epIdx) || 0;
        hudTier = eIdx === 0 ? 1 : (eIdx === 1 ? 2 : (eIdx === 2 ? 3 : 4));
      }
      vbTier.setAttribute('data-hud-tier', String(hudTier));
      vbTier.classList.toggle('hud-tier-1', hudTier === 1);
      vbTier.classList.toggle('hud-tier-2', hudTier === 2);
      vbTier.classList.toggle('hud-tier-3', hudTier === 3);
    }
    var elAuto = document.getElementById('btn-bat-auto');
    if (elAuto) {
      elAuto.classList.toggle('on', this.autoMode);
      elAuto.textContent = this.autoMode ? 'АВТО ✓' : 'АВТО';
    }

    var elQuench = document.getElementById('btn-bat-quench');
    var elHeatFill = document.getElementById('bat-heat-fill');
    var elQLbl = document.getElementById('bat-quench-lbl');
    if (elQuench && elHeatFill && elQLbl) {
      var heatPct = Math.min(100, Math.round(((this.heat || 0) / (this.heatMax || 100)) * 100));
      var isPrimeOv = Boolean(this.primeOverloadT > 0);
      var qReady = heatPct >= 100 && this.phase === 'player_input';
      elQuench.classList.toggle('ready', qReady);
      elQuench.classList.toggle('is-prime-overload', isPrimeOv);
      elQuench.disabled = !qReady;
      elHeatFill.style.width = heatPct + '%';
      elQLbl.innerHTML = qReady
        ? (FCL.ICONS.get('quench_blade', 'ico-xs') + (isPrimeOv ? ' ПЕРЕГРУЗКА!' : ' ЗАКАЛКА!'))
        : (FCL.ICONS.get('heat_crucible', 'ico-xs') + ' ' + heatPct + '%');
    }

    var elDuo = document.getElementById('btn-bat-duo');
    var elFuryFill = document.getElementById('bat-fury-fill');
    var elDuoLbl = document.getElementById('bat-duo-lbl');
    if (elDuo && elFuryFill && elDuoLbl) {
      var dReady = this.canUseDuoUltimate ? this.canUseDuoUltimate() : (this.fury >= 100 && this.phase === 'player_input' && !(this._duoCdT > 0) && !this.duoCine && !this.duoCutIn && !this.eyeClash);
      elDuo.classList.toggle('ready', dReady);
      elDuo.disabled = !dReady;
      elFuryFill.style.width = Math.min(100, Math.round(this.fury)) + '%';
      elDuoLbl.innerHTML = dReady
        ? (FCL.ICONS.get('duo_flame', 'ico-xs') + ' ДУЭТ!')
        : (FCL.ICONS.get('duo_flame', 'ico-xs') + ' ' + Math.round(this.fury) + '%');
    }
    var elCombo = document.getElementById('bat-combo-badge');
    if (elCombo) {
      if (this.comboChain >= 2) {
        var bonusPct = Math.min(4, this.comboChain - 1) * 6;
        elCombo.className = 'combo-tier-' + Math.min(5, this.comboChain);
        elCombo.innerHTML = '<span>×' + this.comboChain + '</span><em>+' + bonusPct + '%</em>';
      } else {
        elCombo.className = 'hidden';
      }
    }
    var elScar = document.getElementById('bat-scar-pill');
    if (elScar) {
      var sc = this.activeArenaScar;
      if (sc && (sc.permanent || sc.turnsLeft > 0)) {
        elScar.className = 'bat-scar-pill';
        elScar.style.setProperty('--scar-col', sc.col || '#ff8828');
        elScar.title = sc.name + ': ' + sc.desc;
        var scTurnTxt = sc.permanent ? '∞' : (sc.turnsLeft + 'х');
        var scHtml = '<img class="bsp-ico" src="assets/ui/ico_arena_scar.webp" alt=""><span>' + sc.short + '</span><em>' + scTurnTxt + '</em>';
        if (elScar._lastHtml !== scHtml) { elScar._lastHtml = scHtml; elScar.innerHTML = scHtml; }
      } else {
        elScar.className = 'hidden';
        elScar._lastHtml = '';
      }
    }

    var elForge = document.getElementById('btn-bat-forge');
    if (elForge) {
      var ready = this.forgeCharge >= this.forgeMax && this.phase === 'player_input';
      elForge.classList.toggle('ready', ready);
      elForge.disabled = !ready;
      var elForgeFill = document.getElementById('bat-forge-fill');
      if (elForgeFill) elForgeFill.style.width = Math.min(100, Math.round((this.forgeCharge / Math.max(1, this.forgeMax)) * 100)) + '%';
      var elForgeLbl = document.getElementById('bat-forge-lbl');
      var fHtml = FCL.ICONS.get('anvil', 'ico-xs') + ' ГОРН ' + this.forgeCharge + '/' + this.forgeMax;
      if (elForgeLbl) {
        if (elForgeLbl._lastHtml !== fHtml) { elForgeLbl._lastHtml = fHtml; elForgeLbl.innerHTML = fHtml; }
      } else {
        elForge.innerHTML = fHtml;
      }
    }

    // v6.0 Airy Sky: Turn Meter & Boss Bar live cleanly over fighters on the 2.5D arena!
    var qEl = document.getElementById('bat-queue');
    if (qEl) {
      var inCine = (this.phase === 'duo_cinematic' || this.phase === 'boss_intro' || this.phase === 'boss_phase2' || this.phase === 'ended');
      var order = (!inCine && this.predictTurnOrder) ? this.predictTurnOrder(7) : [];
      if (order.length) {
        var hasEnrAstral = this.enemies && this.enemies.some(function(e) { return e.alive && e.id === 'boss_astral' && e.enraged; });
        var glitchNow = (this.astralGlitchT > 0);
        qEl.className = 'bat-atb-queue' + (glitchNow ? ' is-astral-glitch' : (hasEnrAstral ? ' is-astral-aura' : ''));
        qEl.removeAttribute('aria-hidden');
        qEl.innerHTML = '<span class="atb-lbl' + (glitchNow ? ' is-glitch' : '') + '">' + (glitchNow ? 'СБОЙ' : 'ХОД') + '</span>' + order.map(function(u, idx) {
          var src = (FCL.STATE && FCL.STATE.getPortraitSrc) ? FCL.STATE.getPortraitSrc(u.asset) : ((FCL.CONFIG && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[u.asset]) || '');
          var isPort = Boolean(src && src.indexOf('/portraits/') !== -1);
          var isCur = (idx === 0 && (this.activeUnit === u || this.phase === 'player_input'));
          var isFrz = u.statuses && u.statuses.some(function(s) { return s.id === 'freeze'; });
          var cls = 'atb-slot ' + (u.side === 'hero' ? 'is-hero' : (u.isBoss ? 'is-boss' : 'is-enemy')) +
            (isCur ? ' is-now' : '') + (isFrz ? ' is-frz' : '');
          return '<div class="' + cls + (isPort ? ' is-port-av' : '') + '" title="' + u.name + ' • СКР ' + Math.round(u.spd) + '">' +
            (src ? '<img src="' + src + '" alt="">' : '<span>' + (u.name || '?')[0] + '</span>') +
            (idx === 0 ? '<i class="atb-arrow">▾</i>' : '') +
          '</div>';
        }, this).join('');
      } else {
        qEl.className = 'hidden';
        qEl.innerHTML = '';
      }
    }
    var bossEl = document.getElementById('bat-boss-bar');
    if (bossEl) {
      var aliveBoss = null;
      for (var bi = 0; bi < this.enemies.length; bi++) {
        if (this.enemies[bi] && this.enemies[bi].alive && this.enemies[bi].isBoss) { aliveBoss = this.enemies[bi]; break; }
      }
      if (aliveBoss && this.phase !== 'boss_intro') {
        var bHpPct = Math.max(0, Math.min(100, (aliveBoss.hp / Math.max(1, aliveBoss.maxHp)) * 100));
        var bGhostVal = (aliveBoss.hpGhost !== undefined) ? aliveBoss.hpGhost : aliveBoss.hp;
        var bGhostPct = Math.max(bHpPct, Math.min(100, (bGhostVal / Math.max(1, aliveBoss.maxHp)) * 100));
        var bShieldPct = aliveBoss.shield > 0 ? Math.min(100, (aliveBoss.shield / Math.max(1, aliveBoss.maxHp)) * 100) : 0;
        var isLowExec = Boolean(aliveBoss.hp > 0 && (aliveBoss.hp / Math.max(1, aliveBoss.maxHp)) <= 0.28);
        var brHtml = '';
        if (aliveBoss.maxBreak > 0) {
          if (aliveBoss.broken) {
            brHtml = '<span class="bb-brk-tag is-brk">ПРОБИТ +50%</span>';
          } else {
            var pips = '';
            var isPoiseImm = Boolean(aliveBoss.poiseImmuneTurns > 0);
            for (var bp = 0; bp < aliveBoss.maxBreak; bp++) {
              pips += '<i class="bb-pip' + (bp < aliveBoss.breakPts ? ' on' : '') + (isPoiseImm ? ' is-imm' : '') + '"></i>';
            }
            brHtml = '<span class="bb-pips" title="Стойкость босса">' + pips + '</span>';
          }
        }
        var bSkOrbs = (aliveBoss.skills || []).slice(0, 3).map(function(bsk, sIdx) {
          var bcd = (aliveBoss.cds && aliveBoss.cds[sIdx]) || 0;
          var icoKey = bsk.aoe ? 'magma_wave' : (bsk.shieldPct ? 'fortress_wall' : (bsk.apply && bsk.apply.id === 'freeze' ? 'frost_shard' : 'blood_axe'));
          return '<div class="bb-sk-orb' + (bcd > 0 ? ' on-cd' : (bsk.aoe ? ' is-aoe' : '')) + '" title="' + (bsk.name || 'Удар') + '">' +
            FCL.ICONS.get(icoKey, 'bb-sk-ico') +
            (bcd > 0 ? '<span class="bb-sk-cd">' + bcd + '</span>' : '') +
          '</div>';
        }).join('');
        var isVoidShr = Boolean(this.voidShroudT > 0 && !aliveBoss.broken);
        var phHtml = '';
        var phNotches = '';
        if (aliveBoss.phaseGates && aliveBoss.phaseGates.length) {
          var pRem = aliveBoss.phaseGates.length - (aliveBoss.phaseGateIdx || 0);
          var crys = '';
          for (var pc = 0; pc < aliveBoss.phaseGates.length; pc++) {
            crys += '<i class="bb-phase-crys' + (pc < pRem ? ' on' : ' off') + '"></i>';
          }
          phHtml = '<span class="bb-phase-wrap" title="Фазовые замки HP">' + crys + '</span>';
          for (var pg = aliveBoss.phaseGateIdx || 0; pg < aliveBoss.phaseGates.length; pg++) {
            var pctGate = Math.round(aliveBoss.phaseGates[pg] * 100);
            phNotches += '<span class="bb-phase-notch" style="left:' + pctGate + '%"></span>';
          }
        }
        var omenHtml = '';
        if (aliveBoss.omen) {
          var om = aliveBoss.omen;
          omenHtml = '<span class="bb-omen-pill">' + FCL.ICONS.get('skull', 'ico-xs') + ' ' + om.label + ' ' + om.prog + '/' + om.need + '</span>';
        } else if ((aliveBoss.omenBrokenBonusTurns || 0) > 0) {
          omenHtml = '<span class="bb-omen-pill is-vuln">УЯЗВИМ ×1.6</span>';
        }
        var stChips = '';
        if (aliveBoss.statuses && aliveBoss.statuses.length) {
          var stShortMap = {
            burn: 'ОЖГ', freeze: 'МРЗ', break: 'ПРЛ', poison: 'ЯД',
            stun: 'СТН', mark: 'МТК', taunt: 'ПРВ', atkUp: '+АТК', defUp: '+БРО', weak: 'СЛБ', healCut: 'РАНА'
          };
          var stPosMap = {
            burn: '0% 0%', freeze: '33.33% 0%', poison: '66.67% 0%', stun: '100% 0%',
            break: '0% 50%', mark: '33.33% 50%', taunt: '66.67% 50%', atkUp: '100% 50%',
            defUp: '0% 100%', weak: '33.33% 100%', healCut: '66.67% 100%'
          };
          stChips = '<span class="bb-status-row">' + aliveBoss.statuses.slice(0, 4).map(function(st) {
            var sc = (FCL.CONFIG && FCL.CONFIG.STATUSES && FCL.CONFIG.STATUSES[st.id]) || { col: '#d99b2e', name: st.id };
            var shortLbl = stShortMap[st.id] || (sc.name || st.id).slice(0, 3).toUpperCase();
            var icoHtml = stPosMap[st.id] ? ('<span class="st-atl-ico is-bb" style="background-position:' + stPosMap[st.id] + '" aria-hidden="true"></span>') : '';
            return '<span class="bb-st-chip" style="border-color:' + sc.col + ';color:' + sc.col + '" title="' + sc.name + '">' +
              icoHtml + shortLbl + '<em>' + (st.dur || 1) + '</em></span>';
          }).join('') + '</span>';
        }
        var execTag = isLowExec ? '<span class="bb-exec-tag">ДОБИТЬ!</span>' : '';
        var hpText = isVoidShr ? '??? / ???' : (aliveBoss.hp + ' / ' + aliveBoss.maxHp);
        var headHtml = '<span class="bb-name-wrap">' + FCL.ICONS.get('cls_' + aliveBoss.cls, 'ico-xs') + ' <b>' + aliveBoss.name + '</b><em class="bb-lv-tag">УР.' + (aliveBoss.lv || 1) + '</em>' + phHtml + execTag + '</span>';
        var subLeftHtml = brHtml + omenHtml + stChips;
        var bUidKey = String(aliveBoss.uid || aliveBoss.id || aliveBoss.name);

        bossEl.className = 'is-boss-live is-forged-art' + (isVoidShr ? ' is-void-shroud' : '') + (aliveBoss.omen ? ' has-omen' : '') + (aliveBoss.enraged ? ' is-enraged' : '');
        bossEl.removeAttribute('aria-hidden');

        // Zero-flicker in-place DOM update so boss_bar_frame.webp never reloads & ghost bar glides smoothly!
        if (bossEl.getAttribute('data-boss-uid') !== bUidKey || !bossEl.querySelector('.bb-frame-img')) {
          bossEl.setAttribute('data-boss-uid', bUidKey);
          bossEl.innerHTML =
            '<div class="bb-art-wrap">' +
              '<div class="bb-art-head">' + headHtml + '</div>' +
              '<div class="bb-frame-box">' +
                '<div class="bb-track-slot">' +
                  '<div class="bb-ghost" style="width:' + bGhostPct.toFixed(2) + '%"></div>' +
                  '<div class="bb-fill" style="width:' + bHpPct.toFixed(2) + '%"></div>' +
                  '<div class="bb-shield-strip" style="width:' + bShieldPct.toFixed(2) + '%"></div>' +
                  '<span class="bb-tick t25"></span><span class="bb-tick t50"></span><span class="bb-tick t75"></span>' +
                  '<span class="bb-phase-notches">' + phNotches + '</span>' +
                '</div>' +
                '<img class="bb-frame-img" src="assets/ui/boss_bar_frame.webp" alt="" draggable="false">' +
                '<img class="bb-rage-emblem" src="assets/ui/boss_rage_emblem.webp" alt="" draggable="false">' +
                '<span class="bb-hp-overlay">' + hpText + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="bb-sub-row">' +
              '<div class="bb-sub-left">' + subLeftHtml + '</div>' +
              '<div class="bb-sk-row">' + bSkOrbs + '</div>' +
            '</div>' +
            '<div class="bb-parts-row"></div>';
        } else {
          var qFill = bossEl.querySelector('.bb-fill');
          var qGhost = bossEl.querySelector('.bb-ghost');
          var qShield = bossEl.querySelector('.bb-shield-strip');
          var qHp = bossEl.querySelector('.bb-hp-overlay');
          var qHead = bossEl.querySelector('.bb-art-head');
          var qSubL = bossEl.querySelector('.bb-sub-left');
          var qSk = bossEl.querySelector('.bb-sk-row');
          var qNotch = bossEl.querySelector('.bb-phase-notches');
          if (qFill) qFill.style.width = bHpPct.toFixed(2) + '%';
          if (qGhost) qGhost.style.width = bGhostPct.toFixed(2) + '%';
          if (qShield) qShield.style.width = bShieldPct.toFixed(2) + '%';
          if (qHp && qHp.textContent !== hpText) qHp.textContent = hpText;
          if (qHead && qHead.innerHTML !== headHtml) qHead.innerHTML = headHtml;
          if (qSubL && qSubL.innerHTML !== subLeftHtml) qSubL.innerHTML = subLeftHtml;
          if (qSk && qSk.innerHTML !== bSkOrbs) qSk.innerHTML = bSkOrbs;
          if (qNotch && qNotch.innerHTML !== phNotches) qNotch.innerHTML = phNotches;
        }
        var qParts = bossEl.querySelector('.bb-parts-row');
        if (qParts) {
          if (aliveBoss.parts && aliveBoss.parts.length) {
            var pHtml = aliveBoss.parts.map(function(pt, pi) {
              var pPct = pt.broken ? 0 : Math.max(0, Math.min(100, Math.round((pt.hp / Math.max(1, pt.maxHp)) * 100)));
              var isFoc = (!pt.broken && aliveBoss.targetPartIdx === pi);
              return '<button type="button" class="bb-part-btn' + (isFoc ? ' is-focus' : '') + (pt.broken ? ' is-broken' : '') + '" data-pidx="' + pi + '" style="--pt-col:' + (pt.col || '#ffd84a') + '" title="' + pt.name + ': ' + pt.breakDesc + '"' + (pt.broken ? ' disabled' : '') + '>' +
                '<span class="bbp-fill" style="width:' + pPct + '%"></span>' +
                '<span class="bbp-txt">' + (isFoc ? '◎ ' : (pt.broken ? '✕ ' : '')) + pt.short + ' <em>' + (pt.broken ? 'СЛОМАНО' : (pPct + '%')) + '</em></span>' +
              '</button>';
            }).join('');
            if (qParts._lastHtml !== pHtml) {
              qParts._lastHtml = pHtml;
              qParts.innerHTML = pHtml;
              var selfBp = this;
              Array.prototype.slice.call(qParts.querySelectorAll('.bb-part-btn')).forEach(function(pb) {
                pb.onclick = function(ev) {
                  if (ev) ev.stopPropagation();
                  selfBp.selectBossPart(Number(this.getAttribute('data-pidx')) || 0);
                };
              });
            }
          } else if (qParts._lastHtml !== '') {
            qParts._lastHtml = '';
            qParts.innerHTML = '';
          }
        }
      } else {
        bossEl.className = 'hidden';
        bossEl.setAttribute('aria-hidden', 'true');
        bossEl.removeAttribute('data-boss-uid');
        bossEl.innerHTML = '';
      }
    }

    // Active Hero / Actor Info + Mini Squad Status + Forged Medallion Skill Dock
    var dock = document.getElementById('bat-skill-dock');
    var info = document.getElementById('bat-actor-info');
    var ingBar = document.getElementById('bat-ingot-bar');
    if (!dock || !info) return;

    var u = this.activeUnit;
    if (u && u.side === 'hero' && u.alive) this._lastActiveHero = u;
    var canBoostNow = Boolean(u && u.side === 'hero' && this.phase === 'player_input' && !this.autoMode);
    if (ingBar) {
      var curIng = (typeof this.forgeIngots === 'number') ? this.forgeIngots : 3;
      var maxIng = this.forgeIngotsMax || 5;
      var curBst = canBoostNow ? Math.min(3, Math.min(curIng, this.boostLv || 0)) : 0;
      if (this.boostLv !== curBst && canBoostNow) this.boostLv = curBst;
      var pipsHtml = '';
      for (var ip = 0; ip < maxIng; ip++) {
        var filled = ip < curIng;
        var spend = filled && ip >= (curIng - curBst);
        pipsHtml += '<span class="bi-pip' + (filled ? ' is-on' : '') + (spend ? ' is-spend' : '') + '"><img src="assets/ui/ico_forge_ingot.webp" alt="" draggable="false"></span>';
      }
      var bstLbl = curBst === 3 ? 'ПЕРЕКОВКА ×3!' : (curBst > 0 ? ('ЗАКАЛКА ×' + curBst) : 'ЗАКАЛИТЬ');
      var bstSub = curBst === 3 ? '+125% • ПРОБОЙ' : (curBst === 2 ? '+75% • +2 ПРБ' : (curBst === 1 ? '+35% • +1 ПРБ' : (curIng + '/' + maxIng + ' СЛИТ.')));
      var ingHtml =
        '<div class="bi-pips" title="Общие Слитки Горна: База даёт +1, Навык тратит 1, Ульта 2 (1 на ★3)">' + pipsHtml + '</div>' +
        '<button type="button" class="bi-boost-btn is-bst-' + curBst + '" id="btn-bat-boost"' + ((canBoostNow && curIng > 0) ? '' : ' disabled') + '>' +
          '<b>' + bstLbl + '</b><span>' + bstSub + '</span>' +
        '</button>';
      ingBar.className = 'bat-ingot-bar' + (curBst > 0 ? (' is-hot-' + curBst) : '') + (canBoostNow ? '' : ' is-idle');
      if (ingBar._lastHtml !== ingHtml) {
        ingBar._lastHtml = ingHtml;
        ingBar.innerHTML = ingHtml;
        var selfIng = this;
        var bBtn = ingBar.querySelector('#btn-bat-boost');
        if (bBtn) bBtn.onclick = function() { selfIng.cycleForgeBoost(); };
      }
    }
    if (!u || u.side !== 'hero' || this.phase !== 'player_input' || this.autoMode) {
      var leadHero = (this._lastActiveHero && this._lastActiveHero.alive)
        ? this._lastActiveHero
        : (this.heroes.find(function(hh) { return hh.alive; }) || this.heroes[0]);
      // v18.5.13 Keep left squad HUD strictly bound to ally hero (never swap to enemy portrait/HP)
      var showU = (u && u.side === 'hero' && (u.alive || this.phase === 'animating')) ? u : leadHero;
      if (showU) {
        var sCls = FCL.CONFIG.CLASSES[showU.cls] || FCL.CONFIG.CLASSES.might;
        var sHpPct = Math.max(0, Math.min(100, Math.round((showU.hp / Math.max(1, showU.maxHp)) * 100)));
        var isFoe = (showU.side === 'enemy');
        var sPortSrc = (FCL.STATE && FCL.STATE.getPortraitSrc) ? FCL.STATE.getPortraitSrc(showU.asset) : (FCL.CONFIG.ASSETS[showU.asset] || '');
        var sSkObj = (!isFoe && showU.skin && FCL.STATE.getSkinCfg) ? FCL.STATE.getSkinCfg(showU.skin) : null;
        var sPortStyle = sSkObj ? (' style="border-color:' + sSkObj.col + ';box-shadow:0 0 10px ' + sSkObj.col + '88"') : '';
        var sMorraMult = (!isFoe && showU.id === 'morra' && this.getMorraMult) ? this.getMorraMult(showU) : 1.0;
        var sMorraCls = (sMorraMult >= 2.0) ? ' is-morra-peak' : (sMorraMult >= 1.35 ? ' is-morra-rage' : '');
        var sMorraPill = (!isFoe && showU.id === 'morra' && sMorraMult >= 1.10) ? ('<span class="ba-morra-mult' + sMorraCls + '">×' + sMorraMult.toFixed(2) + '</span>') : '';
        var sAlloy = (!isFoe && showU.id === 'hephaestion') ? Math.min(10, showU.alloyStacks || 0) : 0;
        var sAlloyCls = (sAlloy >= 7) ? ' is-alloy-peak' : (sAlloy >= 3 ? ' is-alloy-hot' : '');
        var sAlloyPill = (sAlloy > 0) ? ('<span class="ba-alloy-pill' + sAlloyCls + '">СПЛАВ ×' + sAlloy + '</span>') : '';
        var sEmoQ = (!isFoe && this.getBattleHeroEmotionQuad) ? this.getBattleHeroEmotionQuad(showU) : null;
        var sPortInner = sEmoQ
          ? ('<div class="ba-emo-sheet" style="background-image:url(' + sEmoQ.src + ');background-position:' + sEmoQ.bx + ' ' + sEmoQ.by + '"></div>')
          : ('<img class="ba-img" src="' + sPortSrc + '" alt="">');
        var nonInputInfoHtml =
          '<div class="ba-port-wrap is-medallion' + (isFoe ? ' is-foe' : '') + (sEmoQ ? ' is-emo-live' : (sPortSrc.indexOf('/portraits/') !== -1 ? ' is-port-av' : '')) + sMorraCls + sAlloyCls + '"' + sPortStyle + '>' +
            '<div class="ba-port-inner">' + sPortInner + '</div>' +
            '<img class="ba-medallion-frame" src="assets/ui/hero_medallion_frame.webp" alt="" draggable="false">' +
            '<span class="ba-lv-pin">' + (showU.lv || 1) + '</span>' +
          '</div>' +
          '<div class="ba-meta">' +
            '<div class="ba-head-row">' +
              '<div class="ba-name' + (isFoe ? ' is-foe' : '') + '">' + showU.name + '</div>' +
              '<div class="ba-cls" style="color:' + (isFoe ? '#ff949c' : sCls.col) + ';border-color:' + (isFoe ? '#e04248' : sCls.col) + '88">' + FCL.ICONS.get('cls_' + showU.cls, 'ico-xs') + '<span>' + sCls.name + '</span></div>' +
              sMorraPill + sAlloyPill +
            '</div>' +
            '<div class="ba-hp-mini' + (isFoe ? ' is-foe' : '') + '"><div class="ba-hp-fill" style="width:' + sHpPct + '%"></div><span>' + showU.hp + '/' + showU.maxHp + '</span></div>' +
            this.buildMiniSquadHtml(isFoe ? null : showU.uid) +
          '</div>';
        if (info._lastHtml !== nonInputInfoHtml) {
          info._lastHtml = nonInputInfoHtml;
          info.innerHTML = nonInputInfoHtml;
        }
      } else {
        var waitHtml = '<div class="ba-wait">ПОДГОТОВКА ОТРЯДА...</div>';
        if (info._lastHtml !== waitHtml) {
          info._lastHtml = waitHtml;
          info.innerHTML = waitHtml;
        }
      }
      var bannerCls = 'bat-phase-bar';
      var bannerHtml = '';
      if (this.phase === 'duo_cinematic' && this.duoCine) {
        bannerCls += ' is-cine';
        bannerHtml = FCL.ICONS.get('duo_flame', 'ico-sm') +
          '<div><b>ДУЭТ-УЛЬТА: ' + this.duoCine.duo.name + '!</b>' +
          '<span>' + this.duoCine.hA.name + ' + ' + this.duoCine.hB.name + ' • Тапни по экрану для пропуска</span></div>';
      } else if (this.phase === 'parry_ring' && this.parryRing) {
        bannerCls += ' is-parry';
        bannerHtml = FCL.ICONS.get('cls_steel', 'ico-sm') +
          '<div><b>ПАРИРОВАНИЕ! ТАПНИ ПО АРЕНЕ СЕЙЧАС!</b><span>Снизит урон на 75%, даст контратаку, +30% Дуэта и +15% хода отряду</span></div>';
      } else if (this.phase === 'timed_ring') {
        bannerCls += ' is-qte';
        bannerHtml = FCL.ICONS.get('cls_agility', 'ico-sm') +
          '<div><b>ИДЕАЛЬНЫЙ УДАР! ТАПНИ В ЗОЛОТОЙ КРУГ!</b><span>+25% к урону, +50% крита и +24% к Ярости Дуэта</span></div>';
      } else if (this.autoMode && this.phase === 'player_input' && u && u.side === 'hero') {
        bannerCls += ' is-ally';
        bannerHtml = FCL.ICONS.get('cls_agility', 'ico-sm') +
          '<div><b>АВТОБОЙ • ХОДИТ ' + u.name + '</b>' +
          '<span>Отряд действует сам • Нажми «АВТО ✓» сверху для ручного управления</span></div>';
      } else if (this.anim && this.anim.actor && this.anim.sk) {
        var isEn = (this.anim.actor.side === 'enemy');
        var skTgt = this.anim.sk.target || '';
        var tgtLabel = (skTgt === 'all_allies')
          ? (isEn ? 'Усиление отряда врагов' : 'Цель: Весь отряд (Поддержка)')
          : (skTgt === 'self')
            ? ('Цель: ' + this.anim.actor.name + ' (На себя)')
            : (skTgt === 'all_enemies')
              ? (isEn ? 'Массовая атака по отряду' : 'Цель: Все враги')
              : (this.anim.target ? ('Цель: ' + this.anim.target.name) : 'Массовое действие по арене');
        bannerCls += isEn ? ' is-enemy' : ' is-ally';
        bannerHtml = FCL.ICONS.get(isEn ? 'cls_might' : 'cls_agility', 'ico-sm') +
          '<div><b>' + (isEn ? 'АТАКУЕТ ВРАГ: ' : 'ПРИЁМ: ') + this.anim.sk.name.toUpperCase() + '</b>' +
          '<span>' + tgtLabel + '</span></div>';
      } else {
        var synTxt = (this.activeSynergies && this.activeSynergies.length)
          ? ('Синергии: ' + this.activeSynergies.map(function(s){ return s.name.replace(/^[^\wА-Яа-я]+/,''); }).join(' • '))
          : 'Тапни по ядру босса или врагу • Копи НАКАЛ для Закалки!';
        bannerHtml = FCL.ICONS.get('nav_fight', 'ico-sm') +
          '<div><b>' + (this.phase === 'wave_transition' ? ('ПРОРЫВ ОТРЯДА НА ВОЛНУ ' + (this.waveIdx + 2) + '/' + (this.cfg ? this.cfg.waves.length : 3) + '...') : 'РАСЧЁТ ОЧЕРЁДНОСТИ ХОДА...') + '</b>' +
          '<span>' + synTxt + '</span></div>';
      }
      dock._skillSig = '';
      dock._skillBtns = null;
      var fullBannerHtml = '<div class="' + bannerCls + '">' + bannerHtml + '</div>';
      if (dock._lastBannerHtml !== fullBannerHtml) {
        dock._lastBannerHtml = fullBannerHtml;
        dock.innerHTML = fullBannerHtml;
      }
      return;
    }

    var clsCfg = FCL.CONFIG.CLASSES[u.cls] || FCL.CONFIG.CLASSES.might;
    var hpPct = Math.max(0, Math.min(100, Math.round((u.hp / u.maxHp) * 100)));
    var uPortSrc = (FCL.STATE && FCL.STATE.getPortraitSrc) ? FCL.STATE.getPortraitSrc(u.asset) : (FCL.CONFIG.ASSETS[u.asset] || '');
    var uSkObj = (u.skin && FCL.STATE.getSkinCfg) ? FCL.STATE.getSkinCfg(u.skin) : null;
    var uPortStyle = uSkObj ? (' style="border-color:' + uSkObj.col + ';box-shadow:0 0 10px ' + uSkObj.col + '88"') : '';
    var morraMultHud = (u.id === 'morra' && this.getMorraMult) ? this.getMorraMult(u) : 1.0;
    var morraRageCls = (morraMultHud >= 2.0) ? ' is-morra-peak' : (morraMultHud >= 1.35 ? ' is-morra-rage' : '');
    var morraPillHtml = (u.id === 'morra' && morraMultHud >= 1.10) ? ('<span class="ba-morra-mult' + morraRageCls + '">×' + morraMultHud.toFixed(2) + '</span>') : '';
    var alloyHud = (u.id === 'hephaestion') ? Math.min(10, u.alloyStacks || 0) : 0;
    var alloyCls = (alloyHud >= 7) ? ' is-alloy-peak' : (alloyHud >= 3 ? ' is-alloy-hot' : '');
    var alloyPillHtml = (alloyHud > 0) ? ('<span class="ba-alloy-pill' + alloyCls + '">СПЛАВ ×' + alloyHud + '</span>') : '';
    var uEmoQ = this.getBattleHeroEmotionQuad ? this.getBattleHeroEmotionQuad(u) : null;
    var uPortInner = uEmoQ
      ? ('<div class="ba-emo-sheet" style="background-image:url(' + uEmoQ.src + ');background-position:' + uEmoQ.bx + ' ' + uEmoQ.by + '"></div>')
      : ('<img class="ba-img" src="' + uPortSrc + '" alt="">');
    var activeInfoHtml =
      '<div class="ba-port-wrap is-medallion' + (uEmoQ ? ' is-emo-live' : (uPortSrc.indexOf('/portraits/') !== -1 ? ' is-port-av' : '')) + morraRageCls + alloyCls + '"' + uPortStyle + '>' +
        '<div class="ba-port-inner">' + uPortInner + '</div>' +
        '<img class="ba-medallion-frame" src="assets/ui/hero_medallion_frame.webp" alt="" draggable="false">' +
        '<span class="ba-lv-pin">' + u.lv + '</span>' +
      '</div>' +
      '<div class="ba-meta">' +
        '<div class="ba-head-row">' +
          '<div class="ba-name">' + u.name + '</div>' +
          '<div class="ba-cls" style="color:' + clsCfg.col + ';border-color:' + clsCfg.col + '88">' + FCL.ICONS.get('cls_' + u.cls, 'ico-xs') + '<span>' + clsCfg.name + '</span>' + (this.forgeFlameBuff ? ' <b>+40%</b>' : '') + '</div>' +
          morraPillHtml + alloyPillHtml +
        '</div>' +
        '<div class="ba-hp-mini"><div class="ba-hp-fill" style="width:' + hpPct + '%"></div><span>' + u.hp + '/' + u.maxHp + (u.shield ? ' +' + u.shield : '') + '</span></div>' +
        this.buildMiniSquadHtml(u.uid) +
      '</div>';
    if (info._lastHtml !== activeInfoHtml) {
      info._lastHtml = activeInfoHtml;
      info.innerHTML = activeInfoHtml;
    }

    var tgt = this.getValidTarget();
    var self = this;
    dock.classList.toggle('is-dragon-gust', Boolean(this.dragonGustT > 0));
    dock._lastBannerHtml = '';

    var activeSkills = [];
    for (var sIdx = 0; sIdx < u.skills.length; sIdx++) {
      if (u.skills[sIdx] && !u.skills[sIdx].passive) {
        activeSkills.push({ sk: u.skills[sIdx], idx: sIdx });
      }
    }
    var skillSig = String(u.uid || u.id) + ':' + activeSkills.map(function(entry) {
      return entry.idx + '_' + (entry.sk.id || entry.sk.name || '');
    }).join(',');

    var reuseDock = Boolean(
      dock._skillSig === skillSig &&
      dock._skillBtns &&
      dock._skillBtns.length === activeSkills.length &&
      dock._skillBtns.length > 0 &&
      dock._skillBtns[0].parentNode === dock
    );

    if (!reuseDock) {
      dock.innerHTML = '';
      dock._skillSig = skillSig;
      dock._skillBtns = [];
      for (var bi = 0; bi < activeSkills.length; bi++) {
        (function(entry) {
          var sk = entry.sk;
          var idx = entry.idx;
          var rawShort = (sk.short || sk.name || '').trim();
          var shortTag;
          if ((sk.timedRing || rawShort.toUpperCase().indexOf('УЛЬТА') === 0) && rawShort.indexOf('•') !== -1) {
            shortTag = rawShort.split('•').slice(1).join(' ').replace(/\s*\+\s*/g, '+').trim();
          } else {
            shortTag = rawShort.split('•')[0].split('+')[0].split('-')[0].trim();
          }
          if (shortTag.toUpperCase().indexOf('УЛЬТА') === 0) {
            shortTag = sk.aoe ? 'Всем' : (sk.healPct ? 'Хил' : (sk.shieldPct ? 'Щит' : (sk.ignoreDef ? 'Игнор' : 'Удар')));
          }
          if (shortTag.length > 8) shortTag = shortTag.split(' ')[0].slice(0, 8);

          var btn = document.createElement('button');
          btn.type = 'button';
          btn._skIdx = idx;
          btn._canUse = false;
          btn.innerHTML =
            '<div class="bsk-sq-art">' + FCL.ICONS.skillTile(sk) + '</div>' +
            '<img class="bsk-art-frame" src="assets/ui/skill_slot_frame.webp" alt="" draggable="false">' +
            '<span class="bsk-ing-cost"></span>' +
            '<span class="bsk-sq-tag">' + shortTag + '</span>' +
            '<span class="bsk-sq-ov" style="display:none"></span>' +
            '<span class="bsk-dyn-badge" style="display:none"></span>';
          btn._elCost = btn.querySelector('.bsk-ing-cost');
          btn._elOv = btn.querySelector('.bsk-sq-ov');
          btn._elBadge = btn.querySelector('.bsk-dyn-badge');
          btn.addEventListener('mouseenter', function() { if (btn._canUse) self.previewSkillIdx = btn._skIdx; });
          btn.addEventListener('mouseleave', function() { if (self.previewSkillIdx === btn._skIdx) self.previewSkillIdx = null; });
          btn.addEventListener('touchstart', function() { if (btn._canUse) self.previewSkillIdx = btn._skIdx; }, { passive: true });
          btn.addEventListener('click', function() { self.previewSkillIdx = null; self.playerSelectSkill(btn._skIdx); });
          dock.appendChild(btn);
          dock._skillBtns.push(btn);
        })(activeSkills[bi]);
      }
    }

    for (var ui = 0; ui < activeSkills.length; ui++) {
      var skU = activeSkills[ui].sk;
      var idxU = activeSkills[ui].idx;
      var btnU = dock._skillBtns[ui];
      if (!btnU) continue;
      var locked = self.isHeroSkillUnlocked ? !self.isHeroSkillUnlocked(u, skU) : Boolean(skU.unlockStar && !skU.timedRing && u.stars < skU.unlockStar);
      var cd = u.cds[idxU] || 0;
      var baseCost = self.getSkillIngotCost ? self.getSkillIngotCost(u, idxU) : 0;
      var curIngU = (typeof self.forgeIngots === 'number') ? self.forgeIngots : 3;
      var noIngots = !locked && cd <= 0 && curIngU < baseCost;
      var effBst = (!locked && cd <= 0 && !noIngots) ? Math.min(self.boostLv || 0, Math.max(0, curIngU - baseCost)) : 0;
      var willCombo = !locked && cd <= 0 && !noIngots && self.skillWillCombo(skU, tgt);
      var isCryoFrz = Boolean(!locked && cd <= 0 && self.frozenSkillSlot && self.frozenSkillSlot.idx === idxU && self.frozenSkillSlot.taps > 0);
      var isLavaBurn = Boolean(!locked && cd <= 0 && !isCryoFrz && self.burningSkillSlot && self.burningSkillSlot.idx === idxU);
      var isDragCtr = Boolean(!locked && cd <= 0 && !isCryoFrz && !isLavaBurn && self.dragonCounterSlot && self.dragonCounterSlot.idx === idxU);
      btnU._canUse = (!locked && cd <= 0 && !noIngots);

      var nextCls = 'bat-sk-btn' +
        (locked ? ' locked' : '') +
        (cd > 0 ? ' on-cd' : '') +
        (noIngots ? ' no-ingots' : '') +
        (effBst > 0 ? (' is-boosted-' + effBst) : '') +
        (isCryoFrz ? ' is-cryo-frozen' : '') +
        (isLavaBurn ? ' is-lava-burning' : '') +
        (isDragCtr ? ' is-dragon-counter' : '') +
        (willCombo && !isCryoFrz && !isLavaBurn && !isDragCtr ? ' is-combo' : '') +
        (skU.timedRing ? ' is-ult' : '');
      if (btnU.className !== nextCls) btnU.className = nextCls;

      var nextDis = (locked || cd > 0 || noIngots) && !isCryoFrz;
      if (btnU.disabled !== nextDis) btnU.disabled = nextDis;

      if (btnU._elCost) {
        var cTxt = (idxU === 0 && effBst === 0) ? '+1' : String(baseCost + effBst);
        var cCls = 'bsk-ing-cost' + ((idxU === 0 && effBst === 0) ? ' is-gain' : (noIngots ? ' is-short' : (effBst > 0 ? ' is-boost' : '')));
        if (btnU._elCost.className !== cCls) btnU._elCost.className = cCls;
        if (btnU._elCost.textContent !== cTxt) btnU._elCost.textContent = cTxt;
      }

      var nextTitle = skU.desc || '';
      if (btnU.title !== nextTitle) btnU.title = nextTitle;

      if (btnU._elOv) {
        var ovTxt = locked ? ('★' + skU.unlockStar) : (cd > 0 ? String(cd) : '');
        if (ovTxt) {
          if (btnU._elOv.textContent !== ovTxt) btnU._elOv.textContent = ovTxt;
          if (btnU._elOv.style.display !== '') btnU._elOv.style.display = '';
        } else {
          if (btnU._elOv.style.display !== 'none') btnU._elOv.style.display = 'none';
          if (btnU._elOv.textContent !== '') btnU._elOv.textContent = '';
        }
      }

      if (btnU._elBadge) {
        var bCls = '';
        var bTxt = '';
        if (isCryoFrz) {
          bCls = 'bsk-cryo-ice';
          bTxt = 'ТАП ×' + self.frozenSkillSlot.taps + '!';
        } else if (isLavaBurn) {
          bCls = 'bsk-lava-burn';
          bTxt = 'РИСК +35%';
        } else if (isDragCtr) {
          bCls = 'bsk-dragon-ctr';
          bTxt = 'КОНТР +30%';
        } else if (willCombo) {
          bCls = 'bsk-combo';
          bTxt = 'КОМБО!';
        } else if (skU.timedRing && !locked && cd <= 0) {
          bCls = 'bsk-ult-tag';
          bTxt = 'УЛЬТА';
        } else if (skU.hpCostPct && !locked && cd <= 0) {
          bCls = 'bsk-hp-cost';
          bTxt = '-' + Math.round(skU.hpCostPct * 100) + '% HP';
        }
        if (bCls) {
          if (btnU._elBadge.className !== bCls) btnU._elBadge.className = bCls;
          if (btnU._elBadge.textContent !== bTxt) btnU._elBadge.textContent = bTxt;
          if (btnU._elBadge.style.display !== '') btnU._elBadge.style.display = '';
        } else {
          if (btnU._elBadge.style.display !== 'none') btnU._elBadge.style.display = 'none';
          if (btnU._elBadge.className !== 'bsk-dyn-badge') btnU._elBadge.className = 'bsk-dyn-badge';
          if (btnU._elBadge.textContent !== '') btnU._elBadge.textContent = '';
        }
      }
    }

  },

  syncStoryTip() {
    var self = this;
    var stTip = (typeof document !== 'undefined') ? document.getElementById('bat-story-tip') : null;
    if (!stTip) return;
    if (this.cfg && this.cfg.isPrologue && this.active && this.phase !== 'ended') {
      var tipIco = 'anvil';
      var tipTxt = '';
      if (this.phase === 'parry_ring') {
        tipIco = 'cls_steel';
        tipTxt = 'ПАРИРОВАНИЕ! Тапни по экрану в золотое кольцо — отразишь удар и дашь КОНТРУДАР!';
      } else if (this.fury >= 100) {
        tipIco = 'duo_flame';
        tipTxt = 'ЯРОСТЬ 100%! Жми «ДУЭТ» сверху справа — проведи HD-ульту «МОЛОТ И ПЛАМЯ»!';
      } else if (this.orbs.length > 0) {
        tipIco = 'ember';
        tipTxt = 'СФЕРА ГОРНА! Тапни по кристаллу на арене для мгновенного усиления!';
      } else if (this.waveIdx === 0 && this.activeUnit && this.activeUnit.id === 'bastion') {
        tipIco = 'cls_steel';
        tipTxt = 'СЛИТКИ ГОРНА: База даёт +1 Слиток. Попробуй «ЗАКАЛИТЬ» по центру и ударь «Ударом Щитом»!';
      } else if (this.waveIdx === 0 && this.activeUnit && this.activeUnit.id === 'ragnar') {
        tipIco = 'cls_might';
        tipTxt = 'КОМБО • РАГНАР: Нажми «ЗАКАЛИТЬ» и бей «Тараном Берсерка» — сокрушительный КРАШ!';
      } else if (this.waveIdx >= 1) {
        tipIco = 'anvil';
        tipTxt = 'ЛОРД ЛАВЫ: Фокусируй «МОЛОТ» под HP босса — слом отключит Ожог кнопок и даст +1 Слиток!';
      } else {
        tipIco = 'anvil';
        tipTxt = 'ОСАДА НАКОВАЛЬНИ: Добивай разведчиков — Лорд Лавы уже прорывает ворота!';
      }
      var tipKey = tipIco + ':' + tipTxt.slice(0, 22);
      if (!stTip._tapBound) {
        stTip._tapBound = true;
        stTip.addEventListener('click', function() {
          if (self._tipLastKey) self._tipDismissed[self._tipLastKey] = true;
          self._roadTipT = 0;
          self._roadTipCfg = null;
          stTip.classList.add('hidden');
        });
      }
      var nowTs = Date.now();
      if (tipKey !== this._tipLastKey) {
        this._tipLastKey = tipKey;
        if (!this._tipDismissed[tipKey]) this._tipShownAt = nowTs;
      }
      var elapsed = nowTs - (this._tipShownAt || 0);
      if (this._tipDismissed[tipKey] || elapsed > 3600) {
        this._tipDismissed[tipKey] = true;
        stTip.classList.add('hidden');
      } else {
        stTip.innerHTML = FCL.ICONS.get(tipIco, 'ico-xs') + '<span>' + tipTxt + '</span>';
        stTip.classList.remove('hidden');
      }
    } else if (this._roadTipCfg && this._roadTipT > 0 && this.active && this.phase !== 'ended' && !this.chapterTitleCard && this.waveIdx === 0) {
      var rc = this._roadTipCfg;
      if (!stTip._tapBound) {
        stTip._tapBound = true;
        stTip.addEventListener('click', function() {
          if (self._tipLastKey) self._tipDismissed[self._tipLastKey] = true;
          self._roadTipT = 0;
          self._roadTipCfg = null;
          stTip.classList.add('hidden');
        });
      }
      var rHtml = FCL.ICONS.get(rc.ico || 'anvil', 'ico-xs') + '<span>' + (rc.speaker ? ('<b>' + rc.speaker + ':</b> ') : '') + '«' + rc.text + '»</span>';
      if (stTip._lastRoadHtml !== rHtml) {
        stTip._lastRoadHtml = rHtml;
        stTip.innerHTML = rHtml;
      }
      stTip.classList.remove('hidden');
    } else {
      stTip.classList.add('hidden');
    }
  },

  generateRiftWave(w) {
    var bosses = ['boss_lava', 'boss_cryo', 'boss_dragon', 'boss_void', 'boss_prime', 'boss_astral'];
    var mobs = ['imp', 'goblin', 'golem', 'lich', 'cryo_guard', 'ash_bomber', 'ash_drake', 'void_cultist', 'prime_sentinel', 'astral_golem', 'astral_weaver'];
    if (w % 3 === 0) {
      var bId = bosses[Math.floor((w / 3) - 1) % bosses.length];
      return w >= 6 ? [mobs[w % mobs.length], bId, mobs[(w + 1) % mobs.length]] : [bId];
    }
    var cnt = w >= 4 ? 3 : 2;
    var arr = [];
    for (var i = 0; i < cnt; i++) {
      arr.push(mobs[(w + i) % mobs.length]);
    }
    return arr;
  },

  applyRiftBlessing(blId) {
    this.riftBlessings.push(blId);
    if (blId === 'rift_vamp') this.riftVampPct = Math.min(0.40, (this.riftVampPct || 0) + 0.16);
    if (blId === 'rift_breaker') this.riftBreakBonus = Math.min(4, (this.riftBreakBonus || 0) + 2);
    if (blId === 'rift_react') {
      this.riftReactMult = (this.riftReactMult || 0) + 0.45;
      if (this.spawnForgeOrb) { this.spawnForgeOrb('void'); this.spawnForgeOrb('solar'); }
    }
    if (blId === 'rift_greedy_furnace') {
      this.riftGreedyFurnace = true;
      this.forgeIngotsMax = 7;
      this.addForgeIngots(2, this.heroes[0]);
    }
    if (blId === 'rift_parry_echo') this.riftParryEcho = true;
    if (blId === 'rift_chain_shatter') this.riftChainShatter = true;
    if (blId === 'rift_overforge_nova') this.riftOverforgeNova = true;
    if (blId === 'rift_ingot_engine') {
      this.riftIngotEngine = true;
      this.forgeIngots = this.forgeIngotsMax || 5;
    }
    if (blId === 'rift_blood_boost') this.riftBloodBoost = true;
    if (blId === 'rift_heal') this.addForgeIngots(2, this.heroes[0]);
    if (blId === 'rift_shield') this.addForgeIngots(1, this.heroes[0]);
    var self = this;
    var dead = this.heroes.filter(function(h) { return !h.alive; });
    if (blId === 'rift_revive' && dead.length > 0) {
      var rv = dead[0];
      rv.alive = true;
      rv.koT = 0;
      rv.hp = Math.round(rv.maxHp * 0.60);
      rv.hpGhost = rv.hp;
      rv.statuses = [];
      this.spawnFloat(rv.x, rv.y - 60, 'ВОСКРЕС!', '#ffae38', true);
      if (this.spawnAnimBurst) this.spawnAnimBurst('anim_resurrect_wings', rv.x, rv.y - 54, 240, 0.78, 0, 1.0);
      this.spawnRing(rv.x, rv.y - 24, '#ffd84a', 14, 72);
      return;
    }
    this.heroes.forEach(function(h) {
      if (!h.alive) return;
      if (blId === 'rift_atk') {
        h.atk = Math.round(h.atk * 1.22);
      } else if (blId === 'rift_shield') {
        h.shield = Math.min(Math.round(h.maxHp * 0.60), (h.shield || 0) + Math.round(h.maxHp * 0.30));
        h.def = Math.round(h.def * 1.12);
      } else if (blId === 'rift_spd') {
        h.spd = Math.round(h.spd * 1.18);
        h.tm = Math.min(99, (h.tm || 0) + 25);
      } else if (blId === 'rift_heal') {
        if (!(self.cfg && self.cfg.noHeal)) {
          h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.45));
          h.hpGhost = Math.max(h.hpGhost || 0, h.hp);
        }
        if (self.cleanseUnit) self.cleanseUnit(h, 9);
      } else if (blId === 'rift_fury') {
        h.atk = Math.round(h.atk * 1.15);
        self.fury = Math.min(100, (self.fury || 0) + 55);
      } else if (blId === 'rift_revive') {
        h.maxHp = Math.round(h.maxHp * 1.20);
        if (!(self.cfg && self.cfg.noHeal)) {
          h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.20));
          h.hpGhost = Math.max(h.hpGhost || 0, h.hp);
        }
      } else if (blId === 'rift_forge') {
        self.forgeCharge = self.forgeMax;
        if (!(self.cfg && self.cfg.noHeal)) {
          h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.20));
          h.hpGhost = Math.max(h.hpGhost || 0, h.hp);
        }
      } else if (blId === 'rift_vamp') {
        h.atk = Math.round(h.atk * 1.06);
      } else if (blId === 'rift_overclock') {
        for (var ci = 0; ci < h.cds.length; ci++) h.cds[ci] = 0;
        h.tm = Math.min(99, (h.tm || 0) + 35);
        h.crit = Math.min(95, (h.crit || 12) + 18);
      } else if (blId === 'rift_def') {
        h.def = Math.round(h.def * 1.24);
        h.maxHp = Math.round(h.maxHp * 1.15);
        if (!(self.cfg && self.cfg.noHeal)) {
          h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.15));
          h.hpGhost = Math.max(h.hpGhost || 0, h.hp);
        }
      } else if (blId === 'rift_blitz') {
        h.atk = Math.round(h.atk * 1.14);
        h.spd = Math.round(h.spd * 1.14);
      } else if (blId === 'rift_glass_pact') {
        h.maxHp = Math.max(120, Math.round(h.maxHp * 0.55));
        h.hp = Math.min(h.maxHp, h.hp);
        h.hpGhost = h.hp;
        h.atk = Math.round(h.atk * 1.85);
        h.crit = Math.min(95, (h.crit || 12) + 30);
      } else if (blId === 'rift_blood_forge') {
        h.hp = 1;
        h.hpGhost = 1;
        h.shield = Math.max(h.shield || 0, Math.round(h.maxHp * 2.20));
      } else if (blId === 'rift_zero_cd') {
        for (var zci = 0; zci < h.cds.length; zci++) h.cds[zci] = 0;
        h.spd = Math.round(h.spd * 1.25);
      }
    });
    if (blId === 'rift_blood_forge') this.riftCritDmgBonus = (this.riftCritDmgBonus || 0) + 0.55;
    if (blId === 'rift_zero_cd') { this.riftZeroCdWaves = (this.riftZeroCdWaves || 0) + 2; this.riftEnemyAtkMult = (this.riftEnemyAtkMult || 1.0) * 1.30; }
    if (blId === 'rift_burn_world') this.riftBurnWorld = true;
    // === v17.8 (4.2): Cursed Mythic Altar Deals in Endless Rift ===
    if (blId === 'altar_chronos') {
      this.heroes.forEach(function(hh) {
        if (!hh.alive || !hh.cds) return;
        for (var ci = 0; ci < hh.cds.length; ci++) hh.cds[ci] = 0;
      });
      this.riftExtraRewinds = (this.riftExtraRewinds || 0) + 1;
      this.chronosRewindUsed = false;
      this.riftEnemySpdMult = (this.riftEnemySpdMult || 1.0) * 1.20;
      if (this.battleStats) this.battleStats.altarsTaken = (this.battleStats.altarsTaken || 0) + 1;
    } else if (blId === 'altar_morra') {
      this.heroes.forEach(function(hh) {
        if (!hh.alive) return;
        hh.hp = Math.max(1, Math.round(hh.hp * 0.70));
        hh.hpGhost = hh.hp;
      });
      this.riftCritDmgBonus = (this.riftCritDmgBonus || 0) + 0.45;
      this.riftVampPct = Math.min(0.30, (this.riftVampPct || 0) + 0.10);
      if (this.battleStats) this.battleStats.altarsTaken = (this.battleStats.altarsTaken || 0) + 1;
    } else if (blId === 'altar_hephaestion') {
      var paidGold = false;
      if (FCL.STATE && FCL.STATE.meta && (FCL.STATE.meta.gold || 0) >= 400) {
        FCL.STATE.meta.gold -= 400;
        FCL.STATE.save();
        if (FCL.UI && FCL.UI.syncTopBar) FCL.UI.syncTopBar();
        paidGold = true;
      }
      this.heroes.forEach(function(hh) {
        if (!hh.alive) return;
        hh.atk = Math.round(hh.atk * 1.25);
        hh.shield = Math.max(hh.shield || 0, Math.round(hh.maxHp * 0.20));
        if (!paidGold) { hh.hp = Math.max(1, Math.round(hh.hp * 0.85)); hh.hpGhost = hh.hp; }
      });
      this.riftWaveShieldPct = Math.min(0.45, (this.riftWaveShieldPct || 0) + 0.20);
      this.riftReactMult = (this.riftReactMult || 0) + 0.35;
      if (this.battleStats) this.battleStats.altarsTaken = (this.battleStats.altarsTaken || 0) + 1;
    }
  },

  startNextWaveTransition() {
    this.activeUnit = null;
    this.anim = null;
    this.speech = null; this.queuedSpeech = null;
    this.phase = 'wave_transition';
    this.waveTransT = 0;
    this.waveTransDur = 1.40 / (this.speedMult > 1 ? 1.45 : 1.0);
    this.phaseT = this.waveTransDur;
    this.worldDistFrom = this.worldDist;
    this.worldDistTo = Math.round(this.worldDist) + 1.0;
    this.footstepAcc = 0;
    this.stepCount = 0;
    this.heroes.forEach(function(h) {
      if (!h.alive || !h.cds) return;
      for (var c = 0; c < h.cds.length; c++) if (h.cds[c] > 0) h.cds[c]--;
    });
    if (FCL.LOADER && FCL.LOADER.ensureBattleAssets) FCL.LOADER.ensureBattleAssets(this.cfg);
    this.showBanner('РАЗЛОМ → ВОЛНА ' + (this.riftWave || (this.waveIdx + 2)), '#c45cff');
    this.syncHud();
  }

});
