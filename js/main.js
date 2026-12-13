/* ============================================================================
   MAIN — Forge of Colossi v5.2 (Bootstrap, Asset Preloader, Input Bindings)
   ============================================================================ */
window.FC = window.FC || {};
FC.GAME = FC.GAME || {};

Object.assign(FC.GAME, {

  preloadAssets(onDone) {
    const entries = Object.entries(FC.CONFIG.ASSETS);
    const total = entries.length;
    let left = total;
    const updBoot = () => {
      const done = total - left;
      const pct = Math.round((done / Math.max(1, total)) * 100);
      if (this.dom['boot-fill']) this.dom['boot-fill'].style.width = `${pct}%`;
      if (this.dom['boot-pct']) this.dom['boot-pct'].textContent = `Загрузка Цитадели... ${pct}%`;
    };
    updBoot();
    const makeTint = (img, fillStyle) => {
      try {
        const oc = document.createElement('canvas');
        oc.width = img.naturalWidth || img.width;
        oc.height = img.naturalHeight || img.height;
        const octx = oc.getContext('2d');
        octx.drawImage(img, 0, 0);
        octx.globalCompositeOperation = 'source-in';
        octx.fillStyle = fillStyle;
        octx.fillRect(0, 0, oc.width, oc.height);
        return oc;
      } catch (e) { return null; }
    };
    const heroIds = new Set(FC.CONFIG.HERO_ROSTER.map((h) => h.asset));
    entries.forEach(([k, src]) => {
      const img = new Image();
      img.onload = () => {
        this.imgs[k] = img;
        if (!k.startsWith('bg_') && !k.startsWith('citadel_')) {
          this.warmImgs[k] = makeTint(img, '#fff2c2');
          if (heroIds.has(k)) this.redImgs[k] = makeTint(img, '#ff2e4c');
          if (k.startsWith('boss_') || k.startsWith('enemy_')) this.frostImgs[k] = makeTint(img, '#70f2ff');
        }
        left--; updBoot(); if (left <= 0) onDone();
      };
      img.onerror = () => { left--; updBoot(); if (left <= 0) onDone(); };
      img.src = src;
    });
  },


  init() {
    document.querySelectorAll('[id]').forEach((el) => { this.dom[el.id] = el; });
    this.loadMeta();
    FC.AUDIO.init(this.meta.muted);
    this.dom['btn-mute'].textContent = this.meta.muted ? '🔇' : '🔊';

    this.canvas = this.dom['arena-canvas'];
    this.ctx = this.canvas.getContext('2d');
    this.citCanvas = this.dom['citadel-canvas'];
    this.citCtx = this.citCanvas ? this.citCanvas.getContext('2d') : null;
    if (this.dom['btn-hub-mute']) this.dom['btn-hub-mute'].textContent = this.meta.muted ? '🔇' : '🔊';

    this.resize();
    window.addEventListener('resize', () => this.resize());

    for (let i = 0; i < 24; i++) {
      this.embers.push({
        x: Math.random() * 400, y: Math.random() * 360,
        vx: (Math.random() - 0.5) * 14, vy: -(16 + Math.random() * 26),
        s: 1.5 + Math.random() * 2.4, a: 0.30 + Math.random() * 0.58
      });
    }
    for (let i = 0; i < 28; i++) {
      this.citEmbers.push({
        x: Math.random() * 420, y: Math.random() * 620,
        vx: (Math.random() - 0.5) * 16, vy: -(12 + Math.random() * 24),
        s: 1.4 + Math.random() * 2.4, a: 0.28 + Math.random() * 0.62,
        ph: Math.random() * Math.PI * 2
      });
    }

    this.bind();
    this.prepareWave(false);
    this.openHub('citadel');
    this.preloadAssets(() => {
      this.renderGrid();
      this.syncUltDock();
      this.renderHub();
      this.renderCitadelCanvas(0);
      if (this.dom['boot-screen']) {
        setTimeout(() => this.dom['boot-screen'].classList.add('hidden'), 140);
      }
    });

    let last = performance.now(), hudAcc = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      this.tick(dt);
      hudAcc += dt;
      if (hudAcc >= 0.08) { hudAcc = 0; this.syncHUD(); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },


  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.dom['arena-section'].getBoundingClientRect();
    this.w = Math.max(260, r.width);
    this.h = Math.max(220, r.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    if (this.citCanvas && this.dom['citadel-stage-wrap']) {
      const cr = this.dom['citadel-stage-wrap'].getBoundingClientRect();
      if (cr.width > 40 && cr.height > 40) {
        this.citW = Math.round(cr.width);
        this.citH = Math.round(cr.height);
        this.citCanvas.width = Math.round(this.citW * this.dpr);
        this.citCanvas.height = Math.round(this.citH * this.dpr);
      }
    }
  },


  bind() {
    const toggleSound = () => {
      const m = FC.AUDIO.toggleMute();
      this.meta.muted = m;
      const ico = m ? '🔇' : '🔊';
      if (this.dom['btn-mute']) this.dom['btn-mute'].textContent = ico;
      if (this.dom['btn-hub-mute']) this.dom['btn-hub-mute'].textContent = ico;
      this.saveMeta();
    };
    this.dom['btn-mute'].addEventListener('click', toggleSound);
    if (this.dom['btn-hub-mute']) this.dom['btn-hub-mute'].addEventListener('click', toggleSound);
    if (this.dom['btn-hub-book']) this.dom['btn-hub-book'].addEventListener('click', () => { FC.AUDIO.clang(1.15); this.openRecipesModal('bestiary'); });

    // Permanent 4-tab bottom navigation
    ['citadel', 'map', 'squad', 'loot'].forEach((tab) => {
      const btn = this.dom[`nav-${tab}`];
      if (btn) btn.addEventListener('click', () => {
        FC.AUDIO.clang(1.1);
        this.openHub(tab);
      });
    });

    // Citadel quick actions & drawer
    if (this.dom['btn-hub-quests']) this.dom['btn-hub-quests'].addEventListener('click', () => { FC.AUDIO.clang(1.15); this.openBarracks('quests'); });
    if (this.dom['btn-hub-to-map']) this.dom['btn-hub-to-map'].addEventListener('click', () => { FC.AUDIO.clang(1.2); this.openHub('map'); });
    if (this.dom['btn-cd-close']) this.dom['btn-cd-close'].addEventListener('click', () => { this.selectedBuilding = null; this.renderCitadelPins(); this.syncCitadelDrawer(); this.syncMineBanner(); });
    if (this.dom['btn-cd-build']) this.dom['btn-cd-build'].addEventListener('click', () => {
      if (this.selectedBuilding) this.upgradeBuilding(this.selectedBuilding);
    });
    if (this.dom['citadel-mine-banner']) this.dom['citadel-mine-banner'].addEventListener('click', () => this.collectMineTribute());
    if (this.dom['btn-cd-mine-collect']) this.dom['btn-cd-mine-collect'].addEventListener('click', () => this.collectMineTribute());
    if (this.dom['btn-cd-jump']) this.dom['btn-cd-jump'].addEventListener('click', () => {
      const bld = (FC.CONFIG.EMPIRE_BUILDINGS || []).find((x) => x.id === this.selectedBuilding);
      if (!bld) return;
      FC.AUDIO.clang(1.15);
      if (bld.jumpTab === 'quests') { this.openBarracks('quests'); return; }
      if (bld.jumpSub) this.hubSquadSub = bld.jumpSub;
      this.openHub(bld.jumpTab || 'map');
    });

    // Squad sub-tabs (Heroes vs Anvil)
    if (this.dom['sq-sub-heroes']) this.dom['sq-sub-heroes'].addEventListener('click', () => { FC.AUDIO.clang(1.08); this.hubSquadSub = 'heroes'; this.renderHubSquad(); });
    if (this.dom['sq-sub-anvil']) this.dom['sq-sub-anvil'].addEventListener('click', () => { FC.AUDIO.clang(1.08); this.hubSquadSub = 'anvil'; this.renderHubSquad(); });

    // Map tab launch controls
    if (this.dom['btn-map-go']) this.dom['btn-map-go'].addEventListener('click', () => {
      FC.AUDIO.clang(1.25);
      this.lastLoot = null;
      this.closeHub();
      this.startNewRun(this.meta.bossIdx);
    });
    if (this.dom['btn-map-tower']) this.dom['btn-map-tower'].addEventListener('click', () => {
      FC.AUDIO.clang(1.25);
      this.lastLoot = null;
      this.closeHub();
      this.startTowerRun();
    });
    if (this.dom['btn-map-tut']) this.dom['btn-map-tut'].addEventListener('click', () => {
      FC.AUDIO.clang(1.2);
      this.tut.forcedReplay = true;
      this.meta.bossIdx = 0;
      this.lastLoot = null;
      this.closeHub();
      this.startNewRun(0);
    });
    if (this.dom['btn-map-bestiary']) this.dom['btn-map-bestiary'].addEventListener('click', () => { FC.AUDIO.clang(1.15); this.openRecipesModal('bestiary'); });

    // Post-battle Victory/Defeat overlay controls
    this.dom['btn-ov-go'].addEventListener('click', () => {
      FC.AUDIO.clang(1.2);
      if (this.ovMode === 'win' && this.meta.bossIdx < FC.CONFIG.BOSS_TIERS.length - 1) {
        this.meta.bossIdx++;
        this.saveMeta();
      }
      this.lastLoot = null;
      this.dom['stage-overlay'].classList.remove('open');
      this.closeHub();
      this.startNewRun(this.meta.bossIdx);
    });

    if (this.dom['btn-ov-citadel']) this.dom['btn-ov-citadel'].addEventListener('click', () => {
      FC.AUDIO.clang(1.15);
      this.dom['stage-overlay'].classList.remove('open');
      this.openHub('citadel');
    });

    this.dom['btn-ov-barracks'].addEventListener('click', () => {
      FC.AUDIO.clang(1.1);
      if (this.countClaimableQuests() > 0) {
        this.openBarracks('quests');
      } else {
        this.dom['stage-overlay'].classList.remove('open');
        this.openHub('squad');
      }
    });
    if (this.dom['btn-ov-tower']) this.dom['btn-ov-tower'].addEventListener('click', () => { FC.AUDIO.clang(1.25); this.lastLoot = null; this.dom['stage-overlay'].classList.remove('open'); this.closeHub(); this.startTowerRun(); });
    this.dom['btn-tut-skip'].addEventListener('click', () => { FC.AUDIO.clang(1.1); this.finishTutorial(true); });
    if (this.dom['btn-ov-tut']) this.dom['btn-ov-tut'].addEventListener('click', () => { FC.AUDIO.clang(1.2); this.tut.forcedReplay = true; this.meta.bossIdx = 0; this.lastLoot = null; this.dom['stage-overlay'].classList.remove('open'); this.closeHub(); this.startNewRun(0); });
    if (this.dom['btn-ov-bestiary']) this.dom['btn-ov-bestiary'].addEventListener('click', () => { FC.AUDIO.clang(1.15); this.openRecipesModal('bestiary'); });
    this.dom['btn-barracks'].addEventListener('click', () => { FC.AUDIO.clang(1.1); this.openBarracks('heroes'); });
    this.dom['btn-barracks-close'].addEventListener('click', () => this.closeBarracks());
    if (this.dom['recipe-bar']) this.dom['recipe-bar'].addEventListener('click', () => { FC.AUDIO.clang(1.15); this.openRecipesModal(); });
    if (this.dom['btn-recipes-close']) this.dom['btn-recipes-close'].addEventListener('click', () => this.closeRecipesModal());

    this.dom['tab-heroes'].addEventListener('click', () => { this.bTab = 'heroes'; this.renderBarracks(); });
    this.dom['tab-artifacts'].addEventListener('click', () => { this.bTab = 'artifacts'; this.renderBarracks(); });
    this.dom['tab-anvil'].addEventListener('click', () => { this.bTab = 'anvil'; this.renderBarracks(); });
    if (this.dom['tab-quests']) this.dom['tab-quests'].addEventListener('click', () => { this.bTab = 'quests'; this.renderBarracks(); });
    if (this.dom['rec-tab-tactics']) this.dom['rec-tab-tactics'].addEventListener('click', () => { this.recTab = 'tactics'; this.renderRecipesModal(); });
    if (this.dom['rec-tab-bestiary']) this.dom['rec-tab-bestiary'].addEventListener('click', () => { this.recTab = 'bestiary'; this.renderRecipesModal(); });

    for (let i = 0; i < 3; i++) {
      this.dom[`ult-btn-${i}`].addEventListener('click', () => {
        if (!this.running || this.ended) return;
        const hr = this.heroes[i];
        if (!hr || !hr.alive) return;
        if (hr.ultCdLeft > 0) {
          this.announce(`⏱ ${hr.name.toUpperCase()}: ПЕРЕЗАРЯДКА ${Math.ceil(hr.ultCdLeft)}с`, '#ff8c9e');
          return;
        }
        if (hr.rage < 100) {
          this.announce(`⚡ ${hr.name.toUpperCase()}: ЯРОСТЬ ${Math.floor(hr.rage)}% (ДАЙ ЕМУ ОРУЖИЕ!)`, '#ffbe3b');
          return;
        }
        this.triggerHeroUltimate(hr);
      });
    }

    this.dom['btn-forge'].addEventListener('click', () => {
      if (!this.running || this.ended) return;
      if (this.forgeEnergy <= 0) { this.announce('НЕТ ЗАРЯДОВ КОВКИ!', '#ff6677'); return; }
      const emptyIdx = this.findFreeAnvilCell();
      if (emptyIdx === -1) { this.announce('НАКОВАЛЬНЯ ПОЛНА! СОЕДИНИ ИЛИ РАЗБЕЙ ЛЁД!', '#ffaa44'); return; }
      this.forgeEnergy--;
      const pool = ['hammer', 'shield', 'spear', 'bomb'];
      const tp = pool[Math.floor(Math.random() * pool.length)];
      const isCrit = this.feverActiveT > 0 || Math.random() < this.masterCritChance();
      this.grid[emptyIdx] = { type: tp, level: isCrit ? 2 : 1, tempered: false };
      FC.AUDIO.clang(isCrit ? 1.3 : 1.05);
      if (isCrit && this.feverActiveT <= 0) this.announce(`⚒ КРИТ-КОВКА! ${FC.CONFIG.WEAPONS[tp].name} ★2!`, '#ffe066');
      this.renderGrid();
      this.syncHUD();
    });

    this.dom['crucible-slot'].addEventListener('pointerdown', (e) => {
      if (!this.running || this.ended || !this.crucible) return;
      e.preventDefault();
      this.startCrucibleDrag(e.clientX, e.clientY);
    });

    const ac = this.canvas;
    ac.addEventListener('pointerdown', (e) => {
      if (!this.running || this.ended || this.drag) return;
      e.preventDefault();
      const pt = this.clientToArena(e.clientX, e.clientY);
      for (const hr of this.heroes) {
        if (!hr.alive || hr.rage < 100 || hr.ultCdLeft > 0) continue;
        if (Math.hypot(pt.x - hr.rx * this.w, pt.y - hr.ry * this.h) <= 44) {
          this.triggerHeroUltimate(hr);
          return;
        }
      }
      this.swipe = { active: true, points: [{ x: pt.x, y: pt.y, life: 0.22 }] };
      this.checkSwipeHit(pt.x, pt.y);
    });

    window.addEventListener('pointermove', (e) => {
      if (this.drag) {
        this.updateDrag(e.clientX, e.clientY);
      } else if (this.swipe && this.swipe.active) {
        const pt = this.clientToArena(e.clientX, e.clientY);
        this.swipe.points.push({ x: pt.x, y: pt.y, life: 0.22 });
        if (this.swipe.points.length > 14) this.swipe.points.shift();
        this.checkSwipeHit(pt.x, pt.y);
      }
    });
    const finishPointers = (e) => {
      if (this.drag) this.endDrag(e.clientX, e.clientY);
      if (this.swipe) this.swipe.active = false;
    };
    window.addEventListener('pointerup', finishPointers);
    window.addEventListener('pointercancel', finishPointers);
  }
});

window.addEventListener('DOMContentLoaded', () => FC.GAME.init());
