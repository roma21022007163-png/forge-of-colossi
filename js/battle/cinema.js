// === js/battle/cinema.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  resolveFlipbookMeta(fbRaw, img) {
    var nw = img.naturalWidth || 1440;
    var nh = img.naturalHeight || 617;
    if (fbRaw.mode === 'hd_cinema' || (nw / Math.max(1, nh)) >= 2.05) {
      return {
        asset: fbRaw.asset,
        title: fbRaw.title || '',
        isHdScene: true,
        dur: fbRaw.dur || 1.58,
        impactAt: fbRaw.impactAt || 0.94,
        vfxA: fbRaw.vfxA || 'anim_hit_slash',
        vfxB: fbRaw.vfxB || 'anim_shockwave_ring',
        tiltDir: fbRaw.tiltDir || -1,
        cols: 1, rows: 1, frames: 1, fps: 1, impactFrame: 0,
        fw: nw, fh: nh
      };
    }
    var lg = fbRaw.legacyGrid;
    var useLegacy = Boolean(lg && nw === lg.w && nh === lg.h);
    var cols = useLegacy ? lg.cols : (fbRaw.cols || 4);
    var rows = useLegacy ? lg.rows : (fbRaw.rows || 4);
    var frames = useLegacy ? lg.frames : (fbRaw.frames || (cols * rows));
    var fps = useLegacy ? lg.fps : (fbRaw.fps || 11.5);
    var impactFrame = useLegacy ? lg.impactFrame : (fbRaw.impactFrame !== undefined ? fbRaw.impactFrame : Math.floor(frames * 0.72));
    return {
      asset: fbRaw.asset, title: fbRaw.title || '', isHdScene: false,
      cols: cols, rows: rows, frames: frames, fps: fps, impactFrame: impactFrame,
      fw: nw / cols, fh: nh / rows
    };
  },

  startBossPhase2(boss) {
    if (!boss || !boss.alive) return;
    var resumePhase = (this.phase && this.phase !== 'boss_phase2' && this.phase !== 'ended') ? this.phase : 'turn_advance';
    var colMap = {
      boss_lava: '#ff4e1c',
      boss_cryo: '#3ce8ff',
      boss_dragon: '#ff9624',
      boss_void: '#c04cff',
      boss_prime: '#ffd84a',
      boss_astral: '#c45cff'
    };
    var bp2Fast = this.isFastCinema ? this.isFastCinema() : false;
    this.bossPhase2 = {
      boss: boss,
      t: 0,
      dur: bp2Fast ? 1.25 : 2.35,
      isFast: bp2Fast,
      morphed: false,
      col: colMap[boss.id] || '#ff2244',
      resumePhase: resumePhase
    };
    this.phase = 'boss_phase2';
    this.speech = null;
    this.cutIn = null;
    this.setCamFocus(boss.x, boss.y - 36, 1.16);
    if (this.spawnAnimBurst) {
      this.spawnAnimBurst('anim_boss_rage_burst', boss.x, boss.y - 54, 310, 0.96, 0, 1.0);
    }
    var vb = document.getElementById('view-battle');
    if (vb) vb.classList.add('in-cine');
    if (FCL.AUDIO && FCL.AUDIO.setMode) FCL.AUDIO.setMode('boss_rage');
    if (FCL.AUDIO && FCL.AUDIO.bossPhase2) FCL.AUDIO.bossPhase2(boss.id, this.unitPan(boss));
    if (boss.id === 'boss_astral' && FCL.AUDIO.astralPulse) FCL.AUDIO.astralPulse(this.unitPan(boss));
    else if (boss.id === 'boss_prime' && FCL.AUDIO.primeAnvil) FCL.AUDIO.primeAnvil(this.unitPan(boss));
    else if (FCL.AUDIO.bossEnrage) FCL.AUDIO.bossEnrage(this.unitPan(boss));
    this.syncHud();
  },

  finishBossPhase2() {
    if (!this.bossPhase2) return;
    var bp = this.bossPhase2;
    var boss = bp.boss;
    if (boss) {
      boss.enraged = true;
      if (boss.cds && boss.skills && boss.skills.length > 2) boss.cds[2] = 0;
      if (!boss.broken) boss.tm = Math.max(boss.tm || 0, 78);
    }
    this.bossPhase2 = null;
    this.camZoomTarget = 1.0;
    this.camFocusTargetX = this.w * 0.5;
    this.camFocusTargetY = this.h * 0.5;
    var vb = document.getElementById('view-battle');
    if (vb) vb.classList.remove('in-cine');
    var bnt2 = FCL.CONFIG.BATTLE_BANTER || {};
    if (boss && bnt2.bossEnrage && bnt2.bossEnrage[boss.id]) {
      this.spawnSpeech(boss, bnt2.bossEnrage[boss.id], bp.col);
      if (this.showBossCallout) this.showBossCallout(boss, 'rage', bnt2.bossEnrage[boss.id], bp.col, 3.6);
    }
    if (this.refreshEnemyIntents) this.refreshEnemyIntents();
    this.phase = bp.resumePhase || 'turn_advance';
    this.syncHud();
    if (this.phase === 'player_input' && this.autoMode && this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive) {
      var selfBp = this;
      var au = this.activeUnit;
      if (this._bp2AutoTimer) { clearTimeout(this._bp2AutoTimer); this._bp2AutoTimer = null; }
      var runBp2Auto = function() {
        selfBp._bp2AutoTimer = null;
        if (!selfBp.active || selfBp.phase !== 'player_input' || selfBp.activeUnit !== au) return;
        if (selfBp.isBlockedByModal && selfBp.isBlockedByModal()) {
          selfBp._bp2AutoTimer = setTimeout(runBp2Auto, 250);
          return;
        }
        selfBp.runAutoHeroTurn(au);
      };
      this._bp2AutoTimer = setTimeout(runBp2Auto, Math.round(360 / (this.speedMult || 1)));
    }
  },

  getDuoConfig(hA, hB) {
    var list = FCL.CONFIG.DUO_ULTIMATES || [];
    var ids = [hA.id, hB.id];
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (d.pair && ids.indexOf(d.pair[0]) !== -1 && ids.indexOf(d.pair[1]) !== -1) return d;
    }
    for (var j = 0; j < list.length; j++) {
      var d2 = list[j];
      if (d2.any && ids.indexOf(d2.any) !== -1) return d2;
    }
    var bossIds = ['lord_lava','cryo_colossus','void_lord','goblin_pyro','ash_dragon','prime_colossus','astral_architect'];
    if (bossIds.indexOf(hA.id) !== -1 || bossIds.indexOf(hB.id) !== -1) {
      var bd = list.find(function(x) { return x.anyBoss; });
      if (bd) return bd;
    }
    return list[list.length - 1] || { name: 'ЛЕГЕНДАРНЫЙ ДУЭТ', colA: '#ffd826', colB: '#e622b8', mult: 2.35, breakPts: 2, word: 'ДУЭТ!' };
  },

  isFastCinema() {
    var pref = (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.cinemaMode) || 'full';
    if (pref === 'fast') return true;
    if (this.autoMode && (this.speedMult || 1) >= 2) return true;
    return false;
  },

  finishDuoDomCutIn(skipped) {
    if (this._duoDomTimer) {
      clearTimeout(this._duoDomTimer);
      this._duoDomTimer = null;
    }
    if (this._duoDomSkipTimer) {
      clearTimeout(this._duoDomSkipTimer);
      this._duoDomSkipTimer = null;
    }
    var ctx = this._duoDomCtx;
    this._duoDomCtx = null;
    var ov = document.getElementById('fcl-duo-dom-ov');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    var vb2 = document.getElementById('view-battle');
    if (vb2) vb2.classList.remove('in-cine');
    if (ctx && this.phase === 'duo_cutin') {
      this.phase = 'player_input';
      this.duoExitFlash = 1.0;
      if (skipped && FCL.AUDIO && FCL.AUDIO.playBuf) {
        FCL.AUDIO.playBuf('anvil', 0.68, 0.86);
        FCL.AUDIO.playBuf('crush', 0.64, 0.80);
      }
      this.applyDuoImpact(ctx.hA, ctx.hB, ctx.aliveH, ctx.duo, true);
    }
  },

  triggerDuoUltimate() {
    if (this.canUseDuoUltimate ? !this.canUseDuoUltimate() : (this.phase !== 'player_input' || this.fury < 100 || !this.activeUnit || (this._duoCdT || 0) > 0 || this.duoCine || this.duoCutIn || this.eyeClash)) return;
    var aliveH = this.heroes.filter(function(h) { return h.alive; });
    if (!aliveH.length) return;
    var hA = this.activeUnit.side === 'hero' ? this.activeUnit : aliveH[0];
    var hB = aliveH.find(function(h) { return h !== hA; }) || hA;

    // Prefer flagship flipbook pairs: Eternal Anvil (Bastion + Prime Colossus) or Hammer & Flame (Bastion + Ragnar)
    var hBas = aliveH.find(function(h) { return h.id === 'bastion'; });
    var hPri = aliveH.find(function(h) { return h.id === 'prime_colossus'; });
    var hRag = aliveH.find(function(h) { return h.id === 'ragnar'; });
    var hVul = aliveH.find(function(h) { return h.id === 'vulcan'; });
    var hVec = aliveH.find(function(h) { return h.id === 'vector'; });
    var hSel = aliveH.find(function(h) { return h.id === 'selena'; });
    var hFre = aliveH.find(function(h) { return h.id === 'freya'; });
    var hChr = aliveH.find(function(h) { return h.id === 'chronos_zero'; });
    var hMor = aliveH.find(function(h) { return h.id === 'morra'; });
    var hHep = aliveH.find(function(h) { return h.id === 'hephaestion'; });
    var hAst = aliveH.find(function(h) { return h.id === 'astral_architect'; });
    var hApx = aliveH.find(function(h) { return h.id === 'aurelion_apex'; });
    var mythicPairPicked = false;
    if (hApx) { hA = hApx; hB = aliveH.find(function(h) { return h !== hApx; }) || hApx; mythicPairPicked = true; }
    // Pick Divine Mythic Pair cleanly respecting the active unit so all 3 Mythic pairs can trigger!
    if (hA.id === 'chronos_zero' && hMor) { hA = hChr; hB = hMor; mythicPairPicked = true; }
    else if (hA.id === 'chronos_zero' && hHep) { hA = hChr; hB = hHep; mythicPairPicked = true; }
    else if (hA.id === 'morra' && hHep) { hA = hMor; hB = hHep; mythicPairPicked = true; }
    else if (hA.id === 'morra' && hChr) { hA = hChr; hB = hMor; mythicPairPicked = true; }
    else if (hA.id === 'hephaestion' && hChr) { hA = hChr; hB = hHep; mythicPairPicked = true; }
    else if (hA.id === 'hephaestion' && hMor) { hA = hMor; hB = hHep; mythicPairPicked = true; }
    else if (hChr && hMor) { hA = hChr; hB = hMor; mythicPairPicked = true; }
    else if (hChr && hHep) { hA = hChr; hB = hHep; mythicPairPicked = true; }
    else if (hMor && hHep) { hA = hMor; hB = hHep; mythicPairPicked = true; }
    if (!mythicPairPicked) {
      if (hAst && hPri && (hA.id === 'astral_architect' || hA.id === 'prime_colossus')) {
        hA = hAst; hB = hPri;
      } else if (hAst && hA.id !== 'astral_architect' && hB.id !== 'astral_architect') {
        hB = hAst;
      }
    }
    if (mythicPairPicked) {
      // keep Divine Mythic pair intact!
    } else if (hAst && hPri && hA === hAst && hB === hPri) {
      // keep astral_architect + prime_colossus flagship pair
    } else if (hVul && hVec && (hA.id === 'vulcan' || hA.id === 'vector')) {
      hA = hVul; hB = hVec;
    } else if (hSel && hFre && (hA.id === 'selena' || hA.id === 'freya')) {
      hA = hSel; hB = hFre;
    } else if (hBas && hPri && (hA.id === 'bastion' || hA.id === 'prime_colossus' || (!hRag && !(this.cfg && this.cfg.isPrologue)))) {
      hA = hBas;
      hB = hPri;
    } else if (hBas && hRag && (hA.id === 'bastion' || hA.id === 'ragnar' || (this.cfg && this.cfg.isPrologue))) {
      hA = hBas;
      hB = hRag;
    }

    var duo = this.getDuoConfig(hA, hB);
    this.fury = 0;
    this._duoCdT = (this.cfg && this.cfg.isPrologue) ? 4.0 : 9.0;
    this._duoCdTurns = (this.cfg && this.cfg.isPrologue) ? 0 : 4;
    this._duoUsedThisWave = (this._duoUsedThisWave || 0) + 1;
    this.comboChain = Math.min(5, this.comboChain + 2);
    this.battleStats.duosUsed++;

    // v15.1 (Stage 7): Honest Dual Eye-Clash Cinema for Vanguard pairs using their real AI eye cut-ins (0 MB extra RAM!)
    if (duo.mode === 'eye_clash') {
      var resCutKey = function(k, u) {
        if (k) return k;
        var a = u ? u.asset : '';
        var ck = 'cutin_' + String(a || '').replace(/_gold$/, '');
        if (FCL.CONFIG && FCL.CONFIG.ASSETS && !FCL.CONFIG.ASSETS[ck] && a.indexOf('hero_') === 0) {
          ck = 'cutin_' + a.replace(/^hero_/, 'boss_');
        }
        return ck;
      };
      var kA = resCutKey(duo.cutinA, hA);
      var kB = resCutKey(duo.cutinB, (hB && hB !== hA) ? hB : (aliveH.find(function(x){ return x !== hA; }) || hA));
      var imgEA = kA ? this.imgs[kA] : null;
      var imgEB = kB ? this.imgs[kB] : null;
      if (FCL.LOADER && FCL.LOADER.ensure) {
        var reqK = [];
        if (kA && (!imgEA || !imgEA.complete)) reqK.push(kA);
        if (kB && (!imgEB || !imgEB.complete)) reqK.push(kB);
        if (reqK.length) FCL.LOADER.ensure(reqK);
      }
      this.phase = 'duo_eye_clash';
      var ecFast = this.isFastCinema();
      this.eyeClash = {
        duo: duo, hA: hA, hB: hB, aliveH: aliveH,
        cutinA: kA,
        cutinB: kB,
        t: 0, dur: ecFast ? 1.20 : 2.20, isFast: ecFast,
        impacted: false, impactFrameT: 0
      };
      this.speech = null;
      this.bannerT = 0;
      var vbE = document.getElementById('view-battle');
      if (vbE) vbE.classList.add('in-cine');
      FCL.AUDIO.duoUlt();
      this.syncHud();
      return;
    }

    // Phase 3 (v11.3): Auto-resolve 4x4 16:9 or legacy flipbook grid directly from naturalWidth/Height
    var fbRaw = (duo.flipbook && FCL.CONFIG.DUO_FLIPBOOKS) ? FCL.CONFIG.DUO_FLIPBOOKS[duo.flipbook] : null;
    var fbImg = fbRaw ? this.imgs[fbRaw.asset] : null;
    if (fbRaw && (!fbImg || !fbImg.complete || !fbImg.naturalWidth) && FCL.LOADER && FCL.LOADER.loadOne) {
      FCL.LOADER.loadOne(fbRaw.asset);
      // Fallback to any already-loaded squad flipbook before falling back to cut-in
      var altFbKey = Object.keys(FCL.CONFIG.DUO_FLIPBOOKS || {}).find(function(k) {
        var im = this.imgs[FCL.CONFIG.DUO_FLIPBOOKS[k].asset];
        return im && im.complete && im.naturalWidth > 0;
      }, this);
      if (altFbKey) {
        fbRaw = FCL.CONFIG.DUO_FLIPBOOKS[altFbKey];
        fbImg = this.imgs[fbRaw.asset];
      }
    }
    if (fbRaw && fbImg && fbImg.complete && fbImg.naturalWidth > 0) {
      var fb = this.resolveFlipbookMeta(fbRaw, fbImg);
      this.phase = 'duo_cinematic';
      var dcFast = this.isFastCinema();
      var dcDur = fb.isHdScene ? (dcFast ? (fb.fastDur || 1.55) : (fb.dur || 2.85)) : (fb.frames / fb.fps);
      var dcImpAt = fb.isHdScene ? (dcFast ? (fb.fastImpactAt || dcDur * 0.46) : (fb.impactAt || 1.24)) : (fb.impactFrame / Math.max(1, fb.fps));
      this.duoCine = {
        fb: fb, duo: duo, hA: hA, hB: hB, aliveH: aliveH,
        t: 0, dur: dcDur, impactAt: dcImpAt, isFast: dcFast,
        lastFrame: -1, skipped: false,
        chargeDone: false, buildDone: false, hornDone: false,
        impactTriggered: false, impactFrameT: 0, impactFrameMax: 0.090
      };
      this.speech = null;
      this.bannerT = 0;
      var vb = document.getElementById('view-battle');
      if (vb) vb.classList.add('in-cine');
      FCL.AUDIO.duoUlt();
      this.syncHud();
      return;
    }

    var cutinKey = duo.cutin || null;
    var cutinImg = cutinKey ? this.imgs[cutinKey] : null;
    if (cutinImg && cutinImg.complete && cutinImg.naturalWidth > 0) {
      var selfCut = this;
      this.phase = 'duo_cutin';
      this.speech = null;
      this.bannerT = 0;
      var vb2 = document.getElementById('view-battle');
      if (vb2) vb2.classList.add('in-cine');
      if (FCL.AUDIO && FCL.AUDIO.duoUlt) FCL.AUDIO.duoUlt();
      var host = document.getElementById('battle-canvas-wrap') || document.getElementById('view-battle');
      if (this._duoDomTimer) { clearTimeout(this._duoDomTimer); this._duoDomTimer = null; }
      var oldOv = document.getElementById('fcl-duo-dom-ov');
      if (oldOv && oldOv.parentNode) oldOv.parentNode.removeChild(oldOv);
      var domFast = this.isFastCinema();
      var domDurMs = domFast ? 1200 : 2200;
      var domStartMs = Date.now();
      this._duoDomCtx = { hA: hA, hB: hB, aliveH: aliveH, duo: duo };
      var ov = document.createElement('div');
      ov.id = 'fcl-duo-dom-ov';
      ov.style.cssText = 'position:absolute;top:0;right:0;bottom:0;left:0;z-index:26;background:#050304;display:flex;align-items:center;justify-content:center;overflow:hidden;pointer-events:auto;opacity:0;transition:opacity 0.26s ease;';
      var imgEl = document.createElement('img');
      imgEl.src = cutinImg.src;
      imgEl.style.cssText = 'width:100%;height:78%;object-fit:cover;transform:scale(1.03);transition:transform ' + (domDurMs / 1000).toFixed(2) + 's cubic-bezier(0.16,1,0.3,1);border-top:3px solid ' + (duo.colA||'#ffd826') + ';border-bottom:3px solid ' + (duo.colA||'#ffd826') + ';';
      var lbl = document.createElement('div');
      lbl.textContent = duo.name || 'ДУЭТ-УЛЬТА';
      lbl.style.cssText = 'position:absolute;bottom:14%;left:0;right:0;text-align:center;font-family:"FCSerif",Georgia,serif;font-style:italic;font-weight:900;font-size:28px;color:#fff3b8;text-shadow:0 3px 0 #0a0504,0 0 18px ' + (duo.colB||'#ff521c') + ';';
      var skipHint = document.createElement('div');
      skipHint.textContent = 'ТАП — ПРОПУСК ▸';
      skipHint.style.cssText = 'position:absolute;top:16px;right:14px;padding:3px 9px;border-radius:4px;background:rgba(8,4,6,0.72);border:1px solid rgba(255,216,120,0.45);font-family:"FCNarrow",sans-serif;font-size:9.5px;font-weight:800;color:rgba(255,240,200,0.86);opacity:0;transition:opacity 0.2s ease;';
      ov.appendChild(imgEl); ov.appendChild(lbl); ov.appendChild(skipHint);
      ov.onclick = function() {
        if ((Date.now() - domStartMs) >= 550) selfCut.finishDuoDomCutIn(true);
      };
      if (host) host.appendChild(ov);
      requestAnimationFrame(function(){ ov.style.opacity = '1'; imgEl.style.transform = 'scale(1.16)'; });
      this._duoDomSkipTimer = setTimeout(function() { selfCut._duoDomSkipTimer = null; if (skipHint && skipHint.parentNode) skipHint.style.opacity = '1'; }, 550);
      this._duoDomTimer = setTimeout(function() { selfCut.finishDuoDomCutIn(false); }, domDurMs);
      return;
    }

    this.applyDuoImpact(hA, hB, aliveH, duo, false);
  },

  finishEyeClash() {
    if (!this.eyeClash) return;
    var ec = this.eyeClash;
    this.eyeClash = null;
    this.phase = 'player_input';
    this.autoTimer = 0.55;
    this._duoCdT = Math.max(this._duoCdT || 0, 3.6);
    this.duoExitFlash = 1.0;
    var vbE = document.getElementById('view-battle');
    if (vbE) vbE.classList.remove('in-cine');
    this.applyDuoImpact(ec.hA, ec.hB, ec.aliveH, ec.duo, true);
  },

  finishDuoCinematic() {
    if (!this.duoCine) return;
    var dc = this.duoCine;
    this.duoCine = null;
    var vb = document.getElementById('view-battle');
    if (vb) vb.classList.remove('in-cine');
    this.phase = 'player_input';
    this.autoTimer = 0.55;
    this._duoCdT = Math.max(this._duoCdT || 0, 3.6);
    this._lastDuoAsset = dc.fb ? dc.fb.asset : null;
    this.duoExitFlash = 1.0;
    this.applyDuoImpact(dc.hA, dc.hB, dc.aliveH, dc.duo, true);
  },

  applyDuoImpact(hA, hB, aliveH, duo, fromCine) {
    var self = this;
    this.speedLinesT = 0.95; this.speedLinesCol = duo.colA;
    this.arenaGlow = { col: duo.colA, life: 0.95, max: 0.95 };
    this.impactFlash = fromCine ? 0.85 : 0.65;
    if (!fromCine) {
      this.cutIn = null;
      this.duoCutIn = {
        unitA: hA, unitB: hB,
        assetA: hA.asset, assetB: hB.asset,
        nameA: hA.name, nameB: hB.name,
        title: duo.name, colA: duo.colA, colB: duo.colB,
        life: this.isFastCinema() ? 1.20 : 2.20, max: this.isFastCinema() ? 1.20 : 2.20
      };
      FCL.AUDIO.duoUlt();
    }
    this.hitStop = fromCine ? 0.068 : 0.075;
    this.shake = fromCine ? 22 : 18;
    this.flashDim = fromCine ? 0.36 : 0.54;
    if (this.addStylePoints) this.addStylePoints(22, 'ДУЭТ-УЛЬТА!', duo.colA || '#ffd84a');
    this.setCamFocus(this.w * 0.62, this.h * 0.52, 1.14);
    var dCries = (FCL.CONFIG.BATTLE_BANTER && FCL.CONFIG.BATTLE_BANTER.duoCry) || [];
    if (dCries.length && !fromCine) this.spawnSpeech(hA, dCries[Math.floor(Math.random() * dCries.length)], duo.colA);

    var hasHeart = aliveH.some(function(h) { return h.relic === 'storm_heart'; });
    var edictMult = (this.cardsLv && this.cardsLv.card_prime_edict) ? (1.15 + (this.cardsLv.card_prime_edict - 1) * 0.03) : 1.0;
    var baseAtk = Math.round(((hA.atk + hB.atk) * 0.56) * (hasHeart ? 1.25 : 1.0) * edictMult);
    var duoLv = Math.round(((hA.lv || 1) + (hB.lv || 1)) * 0.5);
    var fakeActor = { side: 'hero', lv: duoLv, cls: hA.cls, atk: baseAtk, crit: Math.max(hA.crit, hB.crit) + 35, relic: hA.relic, statuses: hA.statuses || [] };
    var fakeSk = { id: 'duo', timedRing: true, ignoreDef: Boolean(duo.ignoreDef) };

    if (duo.shieldPct) {
      aliveH.forEach(function(h) {
        self.addShield(h, Math.round(h.maxHp * duo.shieldPct));
        if (duo.cleanse) self.cleanseUnit(h, duo.cleanse);
        self.spawnRing(h.x, h.y - 16, duo.colA, 14, 68);
      });
    }
    if (this.orderId === 'eclipse') {
      aliveH.forEach(function(h) {
        h.orderCritNext = true;
        self.addStatus(h, 'atkUp', 2);
      });
      this.battleStats.orderProcs = (this.battleStats.orderProcs || 0) + 1;
      this.spawnFloat(this.w * 0.28, this.h * 0.34, 'ЗАТМЕНИЕ: 100% КРИТ!', '#d978ff', true);
    }
    if (duo.revive && !this.cfg.noHeal) {
      var dead = this.heroes.find(function(h) { return !h.alive; });
      if (dead) { dead.alive = true; dead.hp = Math.round(dead.maxHp * 0.55); dead.tm = 40; }
    }
    if (duo.healPct && !this.cfg.noHeal) {
      aliveH.forEach(function(h) { self.healUnit(h, Math.round(h.maxHp * duo.healPct)); });
    }
    if (duo.tmBoost) {
      aliveH.forEach(function(h) { h.tm = Math.min(99, h.tm + Math.round(duo.tmBoost * 100)); });
    }
    if (this.bannerId === 'tr_story') {
      aliveH.forEach(function(h) { self.addShield(h, Math.round(h.maxHp * 0.10)); });
    }

    var foes = this.enemies.filter(function(e) { return e.alive; });
    this._inDuo = true;
    foes.forEach(function(foe) {
      var res = self.calcDamage(fakeActor, foe, duo.mult, fakeSk, true);
      self.spawnSlash(foe.x, foe.y - 26, duo.colA, 1.45);
      self.spawnBolt(hB.x, hB.y - 34, foe.x, foe.y - 28, duo.colB);
      self.spawnBurst(foe.x, foe.y - 26, duo.colA, 74);
      self.spawnRing(foe.x, foe.y - 22, '#fff5ad', 16, 110);
      self.decals.push({ x: foe.x, y: foe.y + 4, r: 42, kind: 'crack', col: duo.colA, life: 2.0, max: 2.0 });
      self.spawnShards(foe.x, foe.y - 24, duo.colA, 9);
      self.applyDirectDmg(foe, res.dmg, duo.colA, 'ДУЭТ!');
      var bpCnt = (duo.breakPts || 2) + (self.hasRelicSet('set_prime') ? 1 : 0);
      for (var bp = 0; bp < bpCnt; bp++) {
        self.hitBossBreak(foe, 1.0, false);
      }
      if (duo.stripShield && foe.alive && foe.shield > 0) foe.shield = 0;
      if (duo.apply && foe.alive) self.addStatus(foe, duo.apply, 2);
      if (self.hasRelicSet('set_prime') && foe.alive) self.addStatus(foe, 'mark', 2);
      if (duo.tmDrain && foe.alive) foe.tm = Math.max(0, foe.tm - Math.round(duo.tmDrain * 100));
      if (duo.mythicDuo === 'time_eclipse' && foe.alive && !foe.isBoss && (foe.hp / Math.max(1, foe.maxHp)) < 0.24) {
        self.applyDirectDmg(foe, foe.hp + 99, '#ff385c', 'ЗАТМЕНИЕ КАЗНИ!');
      }
    });
    if (duo.mythicDuo === 'time_eclipse') {
      this.timeStopT = Math.max(this.timeStopT || 0, 2.4);
      this.timeStopMax = Math.max(this.timeStopMax || 2.4, this.timeStopT);
    } else if (duo.mythicDuo === 'eternal_forge') {
      var hepU = aliveH.find(function(h) { return h.id === 'hephaestion'; });
      if (hepU && this.addAlloyStacks) this.addAlloyStacks(hepU, 3, false);
      this.enemies.forEach(function(e) { if (e.alive) e.tm = 0; });
    } else if (duo.mythicDuo === 'ash_crucible') {
      var hepU2 = aliveH.find(function(h) { return h.id === 'hephaestion'; });
      if (hepU2 && this.smeltHephaestionLoot) this.smeltHephaestionLoot(hepU2, true, hepU2.stars >= 5);
    }
    this._inDuo = false;
    this.spawnComicWord(this.w * 0.64, this.h * 0.34, duo.word || 'ДУЭТ-УЛЬТА!', duo.colA);
    this.checkWaveEnd();
    if (this.phase === 'player_input') {
      setTimeout(function() { FCL.BATTLE.camZoomTarget = 1.0; }, 520);
      this.syncHud();
    }
  },

  triggerCutIn(asset, text, col, side) {
    if (this.duoCutIn) {
      if (!this.queuedCutIn) this.queuedCutIn = { asset: asset, text: text, col: col || '#ffd826', side: side || 'hero' };
      return;
    }
    var sSide = side || 'hero';
    var nowT = this.t || 0;
    if (sSide === 'hero' && (nowT - (this._lastHeroCutInT || -99)) < 0.85) {
      return;
    }
    var txtKey = sSide + ':' + String(text || '').trim().toUpperCase();
    if (!this._cutInHistory) this._cutInHistory = {};
    if (sSide === 'hero' && this._cutInHistory[txtKey] !== undefined && (nowT - this._cutInHistory[txtKey]) < 2.8) {
      return;
    }
    if (sSide === 'hero') {
      this._lastHeroCutInT = nowT;
      this._cutInHistory[txtKey] = nowT;
    }
    var ciDur = this.isFastCinema() ? 0.65 : 1.15;
    this.speedLinesT = Math.max(this.speedLinesT, ciDur);
    this.speedLinesCol = col || '#ffd826';
    this.cutIn = { asset: asset, text: text, col: col || '#ffd826', side: sSide, life: ciDur, max: ciDur };
  },

  // v9.1 Darkest-Dungeon-Style Brief Dramatic Ink Spotlight on Crits / Breaks / Kills
  triggerDarkestSpot(ax, ay, tx, ty, col, dur) {
    var d = dur || 0.24;
    if (this.ddSpot && this.ddSpot.life > d * 0.75) return;
    this.ddSpot = { ax: ax, ay: ay, tx: tx, ty: ty, col: col || '#ffd84a', life: d, max: d };
  },

  spawnSpeech(unit, text, col, dur) {
    if (!unit || !text) return;
    var d = dur || 2.2;
    this.speech = { unit: unit, text: text, col: col || '#ffd826', life: d, max: d };
    if (FCL.AUDIO && FCL.AUDIO.voiceBlip) {
      FCL.AUDIO.voiceBlip(unit.name || unit.id, 1);
    }
  },

  queueSpeech(unit, text, col, dur) {
    if (!unit || !text) return;
    this.queuedSpeech = { unit: unit, text: text, col: col || '#ffd826', dur: dur || 2.4 };
  },

  triggerReactiveBanter(evType, actor, target) {
    if (!actor || !actor.alive || actor.side !== 'hero') return;
    if ((this._banterCd || 0) > 0 || this.bossIntro || this.parryRing || this.timedRing) return;
    if (this.speech && evType === 'crit') return;
    var bnt = FCL.CONFIG.BATTLE_BANTER || {};
    var sq = bnt.squadBanter || {};
    var speaker = actor;
    var line = null;
    var col = '#ffd826';
    var hasAlly = function(id) { return this.heroes.find(function(h) { return h.alive && h.id === id; }); }.bind(this);

    if (evType === 'save') {
      line = (bnt.onSave && bnt.onSave[actor.id]) || (actor.id === 'seraphima' ? sq.seraphima_save : null);
      col = '#5cff9d';
    } else if (evType === 'order') {
      line = bnt.onOrderProc && bnt.onOrderProc[this.orderId];
      col = (this.activeOrder && this.activeOrder.col) || '#4ce8ff';
    } else if (evType === 'kill') {
      if (actor.id === 'ragnar' && hasAlly('bastion') && sq.ragnar_bastion) {
        line = sq.ragnar_bastion; col = '#ff9c2a';
      } else if (actor.id === 'ragnar' && hasAlly('iskra') && sq.iskra_ragnar) {
        speaker = hasAlly('iskra'); line = sq.iskra_ragnar; col = '#4ce8ff';
      } else if (actor.id === 'iskra' && hasAlly('valkyrie') && sq.valkyrie_iskra) {
        speaker = hasAlly('valkyrie'); line = sq.valkyrie_iskra; col = '#ffe066';
      } else if (actor.id === 'lord_lava' && hasAlly('cryo_colossus') && sq.lord_lava_cryo) {
        line = sq.lord_lava_cryo; col = '#ff7038';
      } else if (actor.id === 'vulcan' && hasAlly('vector') && sq.vulcan_vector) {
        line = sq.vulcan_vector; col = '#ff7b1c';
      } else if (actor.id === 'vector' && hasAlly('vulcan') && sq.vector_vulcan) {
        line = sq.vector_vulcan; col = '#38e8ff';
      } else if (actor.id === 'selena' && hasAlly('freya') && sq.selena_freya) {
        line = sq.selena_freya; col = '#c45cff';
      } else if (actor.id === 'freya' && hasAlly('selena') && sq.freya_selena) {
        line = sq.freya_selena; col = '#46ffbe';
      } else if (actor.id === 'vulcan' && hasAlly('ragnar') && sq.vulcan_ragnar) {
        line = sq.vulcan_ragnar; col = '#ff7b1c';
      } else if (actor.id === 'vector' && hasAlly('iskra') && sq.vector_iskra) {
        line = sq.vector_iskra; col = '#38e8ff';
      } else if (actor.id === 'selena' && hasAlly('seraphima') && sq.selena_seraphima) {
        line = sq.selena_seraphima; col = '#c45cff';
      } else if (actor.id === 'freya' && hasAlly('bastion') && sq.freya_bastion) {
        line = sq.freya_bastion; col = '#46ffbe';
      } else if (actor.id === 'chronos_zero' && hasAlly('astral_architect') && sq.chronos_architect) {
        line = sq.chronos_architect; col = '#4cf4ff';
      } else if (actor.id === 'morra' && hasAlly('seraphima') && sq.morra_seraphima) {
        line = sq.morra_seraphima; col = '#ff4668';
      } else if (actor.id === 'hephaestion' && hasAlly('prime_colossus') && sq.hephaestion_prime) {
        line = sq.hephaestion_prime; col = '#ff8c2e';
      } else if (actor.id === 'void_lord' && hasAlly('bastion') && sq.void_bastion) {
        line = sq.void_bastion; col = '#c45cff';
      } else if (actor.id === 'cryo_colossus' && hasAlly('iskra') && sq.cryo_iskra) {
        line = sq.cryo_iskra; col = '#4ce8ff';
      } else if (actor.id === 'morra' && hasAlly('ragnar') && sq.morra_ragnar) {
        line = sq.morra_ragnar; col = '#ff4668';
      } else if (bnt.onKill && bnt.onKill.length && Math.random() < 0.85) {
        line = bnt.onKill[Math.floor(Math.random() * bnt.onKill.length)];
      }
    } else if (evType === 'crit') {
      if (Math.random() < 0.60) {
        line = (bnt.onCrit && bnt.onCrit[actor.id]) || (actor.id === 'alchemist' ? sq.alchemist_crit : null);
      }
    }

    if (line) {
      this._banterCd = 5.2;
      this.battleStats.banterCount = (this.battleStats.banterCount || 0) + 1;
      this.spawnSpeech(speaker, line, col);
    }
  },

  spawnComicWord(x, y, text, col) {
    if (this.enqueueCombatEvent) {
      this.enqueueCombatEvent(text, col);
    }
  },

  renderScreenOverlays(ctx, w, h) {
    var self = this;
    // v6.1 FORGED OBSIDIAN + MOLTEN GOLD SCREEN-SPACE DUO ULTIMATE CUT-IN!
    if (this.duoCutIn) {
      var dc = this.duoCutIn;
      var dfrac = 1 - dc.life / dc.max;
      var slide = dfrac < 0.16 ? (dfrac / 0.16) : (dfrac > 0.80 ? ((1 - dfrac) / 0.20) : 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, slide * 1.15);
      // Warm obsidian forge cinema dim + top/bottom letterbox bars
      ctx.fillStyle = 'rgba(10, 5, 4, 0.72)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#090403';
      ctx.fillRect(0, 0, w, 24);
      ctx.fillRect(0, h - 24, w, 24);

      var midY = h * 0.48;
      var bandH = 112;
      ctx.translate(0, midY);
      ctx.transform(1, -0.055, 0, 1, 0, 0);

      var gL = self.getLinearGrad(ctx, 'dcL|' + w + '|' + (dc.colA || '#ff6e1c'), 0, -bandH * 0.5, w * 0.55, bandH * 0.5, [
        [0, '#160906'], [0.55, '#3b1509'], [1, dc.colA || '#ff6e1c']
      ]);
      ctx.fillStyle = gL;
      ctx.beginPath();
      ctx.moveTo(-40, -bandH * 0.5);
      ctx.lineTo(w * 0.53, -bandH * 0.5);
      ctx.lineTo(w * 0.47, bandH * 0.5);
      ctx.lineTo(-40, bandH * 0.5);
      ctx.closePath();
      ctx.fill();

      var gR = self.getLinearGrad(ctx, 'dcR|' + w + '|' + (dc.colB || '#ffd826'), w * 0.45, -bandH * 0.5, w, bandH * 0.5, [
        [0, dc.colB || '#ffd826'], [0.48, '#361a09'], [1, '#120806']
      ]);
      ctx.fillStyle = gR;
      ctx.beginPath();
      ctx.moveTo(w * 0.53, -bandH * 0.5);
      ctx.lineTo(w + 40, -bandH * 0.5);
      ctx.lineTo(w + 40, bandH * 0.5);
      ctx.lineTo(w * 0.47, bandH * 0.5);
      ctx.closePath();
      ctx.fill();

      // Molten forge sparks & speed lines inside the band
      ctx.fillStyle = 'rgba(255, 224, 128, 0.34)';
      for (var ds = 0; ds < 12; ds++) {
        var dsy = -bandH * 0.44 + ds * 8.5;
        var dsw = 95 + (ds % 3) * 52;
        var dsx = ((self.t * 740 + ds * 135) % (w + 240)) - 150;
        ctx.fillRect(dsx, dsy, dsw, ds % 2 === 0 ? 3 : 1.6);
      }

      // Heavy Forged Gold + Black Border Rails
      ctx.fillStyle = '#090403';
      ctx.fillRect(-40, -bandH * 0.5 - 6, w + 80, 8);
      ctx.fillRect(-40, bandH * 0.5 - 2, w + 80, 8);
      ctx.fillStyle = '#e8aa38';
      ctx.fillRect(-40, -bandH * 0.5 - 1, w + 80, 2.5);
      ctx.fillRect(-40, bandH * 0.5 - 1.5, w + 80, 2.5);

      // Molten crack lightning down the split seam
      ctx.strokeStyle = '#ffe994'; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.53, -bandH * 0.5);
      ctx.lineTo(w * 0.495, -12);
      ctx.lineTo(w * 0.515, 8);
      ctx.lineTo(w * 0.47, bandH * 0.5);
      ctx.stroke();

      // Dynamic Hero Portraits sliding in from opposite sides (respects Prestige Skins!)
      var imgA = (dc.unitA && self.getUnitSpriteImg) ? self.getUnitSpriteImg(dc.unitA, false) : self.imgs[dc.assetA];
      var imgB = (dc.unitB && self.getUnitSpriteImg) ? self.getUnitSpriteImg(dc.unitB, false) : self.imgs[dc.assetB];
      var xA = Math.round(w * 0.11 * slide) + 12;
      var xB = Math.round(w - w * 0.11 * slide) - 134;
      if (imgA && imgA.complete) {
        var aspA = (imgA.width && imgA.height) ? (imgA.width / imgA.height) : 1;
        var hA = 122, wA = Math.round(hA * aspA);
        ctx.drawImage(imgA, xA, -hA * 0.52, wA, hA);
      }
      if (imgB && imgB.complete) {
        var aspB = (imgB.width && imgB.height) ? (imgB.width / imgB.height) : 1;
        var hB = 122, wB = Math.round(hB * aspB);
        ctx.save();
        ctx.translate(xB + wB * 0.5, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(imgB, -wB * 0.5, -hB * 0.52, wB, hB);
        ctx.restore();
      }

      // v18.1.3 Forged Winged Golden-Bronze Duo Title Banner (assets/ui/duo_ult_banner.webp)
      var dBan = self.imgs && self.imgs.ui_duo_banner;
      if (dBan && dBan.complete && dBan.naturalWidth > 0) {
        var bW = Math.min(w * 0.64, 520);
        var bH = Math.round(bW * (dBan.naturalHeight / dBan.naturalWidth));
        ctx.drawImage(dBan, (w - bW) * 0.5, -bH * 0.5, bW, bH);
        ctx.font = '900 9.5px "FCNarrow", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#e6b85c';
        ctx.fillText(dc.nameA + ' + ' + dc.nameB, w * 0.5, -11, bW * 0.44);
        ctx.font = 'italic 900 18px "FCSerif", Georgia, serif';
        ctx.lineWidth = 4.0; ctx.strokeStyle = '#070303';
        ctx.strokeText(dc.title, w * 0.5, 9, bW * 0.46);
        ctx.fillStyle = '#fff3cf';
        ctx.fillText(dc.title, w * 0.5, 9, bW * 0.46);
      } else {
        var plW = Math.min(w * 0.52, 430);
        var plX = (w - plW) * 0.5;
        self.roundRect(ctx, plX, -26, plW, 52, 8);
        ctx.fillStyle = '#180c08'; ctx.fill();
        ctx.lineWidth = 2.4; ctx.strokeStyle = '#f2b83e'; ctx.stroke();
        ctx.font = 'italic 900 20px "FCSerif", Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff3cf';
        ctx.fillText(dc.title, w * 0.5, 2);
      }
      ctx.restore();
    }

    // Dynamic Comic Panel Edge Pulse (Golden when DUO ready, Crimson when Hero Low HP!)
    var lowHero = this.heroes.some(function(h) { return h.alive && (h.hp / h.maxHp) < 0.30; });
    if (this.fury >= 100 || lowHero) {
      ctx.save();
      var pAlpha = 0.22 + Math.sin(this.t * 7) * 0.12;
      ctx.strokeStyle = this.fury >= 100 ? ('rgba(255,216,38,' + pAlpha.toFixed(2) + ')') : ('rgba(255,46,76,' + pAlpha.toFixed(2) + ')');
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.restore();
    }

    // v6.0 High-Impact Anime Close-Up Slash Panel (Special Skills, Ultimates & Boss Attacks!)
    if (this.cutIn && !this.duoCutIn) {
      var ci = this.cutIn;
      var frac = 1 - ci.life / ci.max;
      var enterP = Math.min(1, frac / 0.14);
      var exitP = frac > 0.79 ? Math.max(0, (1 - frac) / 0.21) : 1;
      var slideIn = frac < 0.14 ? (1 - Math.pow(1 - enterP, 3)) : exitP;
      var isEnSide = (ci.side === 'enemy');
      var cy = h * 0.24;
      ctx.save();
      ctx.fillStyle = 'rgba(5, 3, 6, ' + (0.38 * Math.min(1, slideIn)).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = Math.min(1, slideIn * 1.12);
      ctx.translate(0, cy);
      ctx.transform(1, isEnSide ? 0.065 : -0.065, 0, 1, 0, 0);
      var cutKey = 'cutin_' + String(ci.asset || '').replace(/_gold$/, '');
      if (self.imgs && !self.imgs[cutKey] && ci.asset && ci.asset.indexOf('hero_') === 0) {
        cutKey = 'cutin_' + ci.asset.replace(/^hero_/, 'boss_');
      }
      var cutBanner = self.imgs && self.imgs[cutKey];
      var hasCutBanner = Boolean(cutBanner && cutBanner.complete && cutBanner.naturalWidth > 0);
      var px0 = isEnSide ? Math.round(w - w * 0.22 * slideIn) : Math.round(w * 0.22 * slideIn);
      var bandG = self.getLinearGrad(ctx, 'ciBand', 0, -44, 0, 44, [
        [0, '#140a07'], [0.5, '#2b140c'], [1, '#100705']
      ]);
      ctx.fillStyle = bandG;
      ctx.fillRect(-24, -40, w + 48, 80);
      if (hasCutBanner) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-24, -36, w + 48, 72);
        ctx.clip();
        // v17.8 (4.1): True 1:1 Native Aspect Ratio Cut-In (ZERO vertical squash!) + Upper-Third Eye Focus!
        var punchEase = frac < 0.24 ? (1 - Math.pow(1 - frac / 0.24, 3)) : 1;
        var cbZoom = (1.07 - punchEase * 0.06) + frac * 0.025;
        var natW = Math.max(1, cutBanner.naturalWidth), natH = Math.max(1, cutBanner.naturalHeight);
        var coverSc = Math.max((w + 64) / natW, 78 / natH) * cbZoom;
        var cbW = Math.round(natW * coverSc);
        var cbH = Math.round(natH * coverSc);
        var cbPan = (isEnSide ? -1 : 1) * (frac - 0.5) * 26;
        var eyeY = Math.max(-cbH + 36, Math.min(-36, -cbH * 0.30));
        ctx.drawImage(cutBanner, (w - cbW) * 0.5 + cbPan, eyeY, cbW, cbH);
        // Contrast shade on text side so skill title stays razor-sharp
        var txFade = self.getLinearGrad(ctx, 'ciTx|' + (isEnSide ? 'e' : 'h') + '|' + w, isEnSide ? 0 : w, 0, isEnSide ? w * 0.72 : w * 0.28, 0, [
          [0, 'rgba(8,4,6,0.78)'], [0.55, 'rgba(10,5,8,0.34)'], [1, 'rgba(10,5,8,0.08)']
        ]);
        ctx.fillStyle = txFade;
        ctx.fillRect(-24, -38, w + 48, 76);
        if (frac < 0.62) {
          var shP = frac / 0.62;
          var shX = isEnSide ? (w + 140 - shP * (w + 300)) : (-140 + shP * (w + 300));
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.sin(shP * Math.PI) * 0.44;
          ctx.fillStyle = '#fff9d6';
          ctx.beginPath();
          ctx.moveTo(shX - 38, -42); ctx.lineTo(shX + 18, -42);
          ctx.lineTo(shX - 10, 42); ctx.lineTo(shX - 66, 42);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      // v18.5.5 REAL Forged 4:1 Cut-In Frame (assets/ui/ult_cutin_frame.webp) + Tapered Razor Speed-Streaks!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 246, 212, 0.34)';
      for (var sl = 0; sl < 9; sl++) {
        var sy = -31 + sl * 7.6;
        var dirS = isEnSide ? -1 : 1;
        var lx = (((self.t * 820 * dirS + sl * 155) % (w + 260)) + (w + 260)) % (w + 260) - 150;
        var sLen = (sl % 2 === 0) ? 148 : 96;
        var sH = (sl % 2 === 0) ? 1.8 : 1.0;
        ctx.beginPath();
        ctx.moveTo(lx, sy);
        ctx.lineTo(lx + sLen * 0.5, sy - sH);
        ctx.lineTo(lx + sLen, sy);
        ctx.lineTo(lx + sLen * 0.5, sy + sH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      var cutFrameImg = self.imgs && self.imgs.ui_ult_cutin_frame;
      if (cutFrameImg && cutFrameImg.complete && cutFrameImg.naturalWidth > 0) {
        // Draw hollow forged bronze-iron frame edge-to-edge (clean under tilt, no protruding bars!)
        ctx.save();
        ctx.drawImage(cutFrameImg, -28, -56, w + 56, 112);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = ci.col || '#ffd84a';
        ctx.globalAlpha = 0.42;
        ctx.fillRect(18, -32.2, Math.max(0, w - 36), 1.4);
        ctx.fillRect(18, 30.8, Math.max(0, w - 36), 1.4);
        ctx.restore();
      } else {
        // Clean dual-gradient fallback (fixed both top and bottom metallic bevels!)
        ctx.fillStyle = '#090404';
        ctx.fillRect(-24, -44, w + 48, 6.5);
        ctx.fillRect(-24, 37.5, w + 48, 6.5);
        var bTop = self.getLinearGrad(ctx, 'ciBTop', 0, -41, 0, -36.5, [
          [0, '#5a3a18'], [0.45, '#f2c86c'], [1, '#7a4b1a']
        ]);
        ctx.fillStyle = bTop;
        ctx.fillRect(-24, -41, w + 48, 4.5);
        var bBot = self.getLinearGrad(ctx, 'ciBBot', 0, 36.5, 0, 41, [
          [0, '#7a4b1a'], [0.55, '#f2c86c'], [1, '#5a3a18']
        ]);
        ctx.fillStyle = bBot;
        ctx.fillRect(-24, 36.5, w + 48, 4.5);
      }
      if (!hasCutBanner) {
        ctx.save();
        ctx.translate(px0, 0);
        ctx.fillStyle = ci.col; ctx.globalAlpha = 0.42;
        for (var cr = 0; cr < 14; cr++) {
          var ca = (cr / 14) * Math.PI * 2 + self.t * 3.8;
          ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ca) * 118, Math.sin(ca) * 118);
          ctx.lineTo(Math.cos(ca + 0.14) * 118, Math.sin(ca + 0.14) * 118);
          ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        var cImg = self.imgs[ci.asset];
        if (cImg && cImg.complete) {
          var pZoom = 1.0 + frac * 0.08;
          var ph = Math.round(138 * pZoom);
          var pAsp = (cImg.width && cImg.height) ? (cImg.width / cImg.height) : 1;
          var pw = Math.round(ph * pAsp);
          ctx.save();
          ctx.translate(px0, 4);
          if (isEnSide && ci.asset.indexOf('boss_') !== 0 && ci.asset.indexOf('enemy_') !== 0) ctx.scale(-1, 1);
          ctx.drawImage(cImg, -pw * 0.5, -ph * 0.52, pw, ph);
          ctx.restore();
        }
      }
      ctx.font = 'italic 900 23px "FCSerif", Georgia, serif';
      ctx.textAlign = isEnSide ? 'right' : 'left';
      ctx.textBaseline = 'middle';
      var txtX = isEnSide ? (px0 - 78) : (px0 + 78);
      var txtMaxW = isEnSide ? Math.max(180, txtX - 18) : Math.max(180, w - txtX - 18);
      ctx.lineWidth = 6.5; ctx.strokeStyle = '#0c0504';
      ctx.strokeText(ci.text.toUpperCase(), txtX, 2, txtMaxW);
      ctx.fillStyle = '#fff9de';
      ctx.fillText(ci.text.toUpperCase(), txtX, -0.5, txtMaxW);
      ctx.fillStyle = ci.col;
      ctx.fillText(ci.text.toUpperCase(), txtX, 2.5, txtMaxW);
      ctx.restore();
    }

    // Phase 3 (v11.3): Boss Phase 2 Enrage Transition Animation Overlay!
    if (this.phase === 'boss_phase2' && this.bossPhase2) {
      var bp2 = this.bossPhase2;
      var p2 = Math.min(1, bp2.t / Math.max(0.1, bp2.dur));
      var fIn2 = Math.min(1, bp2.t / 0.18);
      var fOut2 = bp2.t > (bp2.dur - 0.22) ? Math.max(0, (bp2.dur - bp2.t) / 0.22) : 1;
      var lb2 = Math.min(fIn2, fOut2);
      var bar2 = Math.round(28 * lb2);
      var bCol = bp2.col || '#ff3244';
      var bx2 = bp2.boss ? bp2.boss.x : w * 0.68;
      var by2 = bp2.boss ? (bp2.boss.y - 46) : h * 0.54;

      ctx.save();
      // Radial energy charge before morph (0..0.44) & shockwave burst after morph (0.44..1.0)
      if (!bp2.morphed) {
        var chP = Math.min(1, p2 / 0.44);
        ctx.fillStyle = 'rgba(8, 3, 6, ' + (chP * 0.52).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = bCol;
        ctx.lineWidth = 3.2;
        for (var rk = 0; rk < 3; rk++) {
          var rRad = Math.max(12, (1 - ((chP + rk * 0.33) % 1)) * 165);
          ctx.globalAlpha = 0.55 * chP;
          ctx.beginPath(); ctx.arc(bx2, by2, rRad, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      } else {
        var burstP = Math.min(1, (p2 - 0.44) / 0.56);
        // v2.0.2 Phase 2 Mini-Climax: Brief crimson-tinted 2K Boss Splash flash right on morph!
        var p2SpKey = (bp2.boss && self.BOSS_CINEMA_META && self.BOSS_CINEMA_META[bp2.boss.id]) ? self.BOSS_CINEMA_META[bp2.boss.id].splash : null;
        var p2SpImg = (p2SpKey && self.imgs) ? self.imgs[p2SpKey] : null;
        if (p2SpImg && p2SpImg.complete && p2SpImg.naturalWidth > 0 && burstP < 0.48) {
          var sp2Norm = burstP / 0.48;
          var sp2HoldA = sp2Norm < 0.72 ? 1.0 : Math.max(0, 1 - (sp2Norm - 0.72) / 0.28);
          var sp2Z = 1.08 + sp2Norm * 0.12;
          var sp2W = Math.max(w, h * (p2SpImg.naturalWidth / Math.max(1, p2SpImg.naturalHeight))) * sp2Z;
          var sp2H = sp2W * (p2SpImg.naturalHeight / Math.max(1, p2SpImg.naturalWidth));
          ctx.save();
          ctx.globalAlpha = sp2HoldA;
          ctx.fillStyle = '#050304';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(p2SpImg, (w - sp2W) * 0.5, (h - sp2H) * 0.5, sp2W, sp2H);
          ctx.fillStyle = bCol;
          ctx.globalAlpha = sp2HoldA * 0.20;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
        if (burstP < 0.20) {
          ctx.fillStyle = 'rgba(255, 245, 220, ' + ((1 - burstP / 0.20) * 0.34).toFixed(3) + ')';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, (1 - burstP) * 0.85);
        ctx.strokeStyle = bCol;
        ctx.lineWidth = 6 * (1 - burstP) + 2;
        ctx.beginPath(); ctx.arc(bx2, by2, 30 + burstP * 230, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
              var bEyeImg = (bp2.boss && self.imgs) ? self.imgs['cutin_' + bp2.boss.asset] : null;
        if (bEyeImg && bEyeImg.complete && bEyeImg.naturalWidth > 0 && burstP < 0.78) {
          var eFrac = burstP / 0.78;
          var eA = eFrac < 0.16 ? (eFrac / 0.16) : (eFrac > 0.72 ? ((1 - eFrac) / 0.28) : 1);
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(0.95, eA));
          ctx.translate(0, h * 0.44);
          ctx.transform(1, 0.055, 0, 1, 0, 0);
          ctx.beginPath(); ctx.rect(-24, -46, w + 48, 92); ctx.clip();
          var ewH = Math.round(104 * (1.02 + eFrac * 0.10));
          var ewW = Math.max(w + 72, Math.round(ewH * (bEyeImg.naturalWidth / Math.max(1, bEyeImg.naturalHeight))));
          ctx.drawImage(bEyeImg, (w - ewW) * 0.5, -ewH * 0.5, ewW, ewH);
          ctx.restore();
          // v18.5.11 Forged Cut-In Frame around Boss Phase 2 Eye Cut-In (kills flat fillRect bars!)
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(0.96, eA));
          ctx.translate(0, h * 0.44);
          ctx.transform(1, 0.055, 0, 1, 0, 0);
          var p2Frame = self.imgs && self.imgs.ui_ult_cutin_frame;
          if (p2Frame && p2Frame.complete && p2Frame.naturalWidth > 0) {
            ctx.drawImage(p2Frame, -28, -66, w + 56, 132);
          } else {
            ctx.fillStyle = bCol;
            ctx.fillRect(-24, -46, w + 48, 4.5);
            ctx.fillRect(-24, 41.5, w + 48, 4.5);
          }
          ctx.restore();
        }
        // v18.5.11 Horned Colossus Boss Rage Emblem Slam Stamp on Phase 2 Burst!
        var rageEmb = self.imgs && self.imgs.ui_boss_rage_emblem;
        if (rageEmb && rageEmb.complete && rageEmb.naturalWidth > 0 && burstP < 0.86) {
          var emP = burstP / 0.86;
          var emSlam = emP < 0.16 ? (1.72 - (emP / 0.16) * 0.72) : (1.0 + Math.sin(emP * Math.PI) * 0.05);
          var emAlpha = emP < 0.12 ? (emP / 0.12) : (emP > 0.72 ? Math.max(0, (1 - emP) / 0.28) : 1);
          var emSz = Math.round(Math.min(132, h * 0.34) * emSlam);
          var emX = w * 0.5;
          var emY = h * 0.42;
          ctx.save();
          ctx.globalAlpha = emAlpha * 0.96;
          var emGlow = self.getGlowStamp('#fff2c4', bCol);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = emAlpha * 0.72;
          ctx.drawImage(emGlow, emX - emSz * 0.85, emY - emSz * 0.85, emSz * 1.7, emSz * 1.7);
          ctx.restore();
          ctx.drawImage(rageEmb, emX - emSz * 0.5, emY - emSz * 0.5, emSz, emSz);
          ctx.restore();
        }
      }
      // Cinema letterbox bars
      ctx.fillStyle = '#070304';
      ctx.fillRect(0, 0, w, bar2);
      ctx.fillRect(0, h - bar2, w, bar2);
      ctx.fillStyle = bCol;
      ctx.fillRect(0, bar2, w, 2);
      ctx.fillRect(0, h - bar2 - 2, w, 2);

      // Dramatic Phase 2 Awakening Nameplate
      if (bp2.t >= 0.24 && bp2.boss) {
        var np2A = Math.min(1, (bp2.t - 0.24) / 0.16) * fOut2;
        var np2Y = h - bar2 - 36;
        ctx.globalAlpha = np2A;
        var g2 = self.getLinearGrad(ctx, 'bp2Np|' + w, 0, 0, w * 0.74, 0, [
          [0, 'rgba(18, 6, 8, 0.95)'], [0.75, 'rgba(54, 14, 16, 0.86)'], [1, 'rgba(18, 6, 8, 0)']
        ]);
        ctx.fillStyle = g2;
        ctx.fillRect(0, np2Y - 22, w * 0.74, 44);
        ctx.fillStyle = bCol;
        ctx.fillRect(0, np2Y - 22, w * 0.62, 2.2);
        ctx.fillRect(0, np2Y + 20, w * 0.62, 2.2);
        ctx.font = 'italic 900 20px "FCSerif", Georgia, serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 5; ctx.strokeStyle = '#090404';
        var p2Title = (bp2.boss.id === 'boss_astral' ? 'ФАЗА 2 • АСТРАЛЬНЫЙ ПРЕДЕЛ: ' : (bp2.boss.id === 'boss_prime' ? 'ФАЗА 2 • ВЕЧНОЕ ПЛАМЯ: ' : 'ФАЗА 2 • ЯРОСТЬ: ')) + bp2.boss.name;
        ctx.strokeText(p2Title, 22, np2Y - 5);
        ctx.fillStyle = '#fff2c4';
        ctx.fillText(p2Title, 22, np2Y - 5);
        ctx.font = '800 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = bCol;
        ctx.fillText('+22% АТК • БРОНЯ ОБНОВЛЕНА • ПРОБИТИЕ ДАЁТ +50% ДУЭТА И ×2 СФЕРЫ', 22, np2Y + 11);
      }
      if (bp2.t >= 0.55) {
        ctx.globalAlpha = 0.85 * lb2;
        ctx.fillStyle = 'rgba(8, 4, 6, 0.72)';
        ctx.fillRect(w - 122, 10, 108, 20);
        ctx.strokeStyle = 'rgba(255, 216, 120, 0.48)'; ctx.lineWidth = 1;
        ctx.strokeRect(w - 122, 10, 108, 20);
        ctx.font = '700 9.5px "FCNarrow", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f5e2ba';
        ctx.fillText('ТАП — ПРОПУСК ▸', w - 68, 20);
      }
      ctx.restore();
    }

    // v6.0 Cinema Giant Boss Entrance Letterbox & Forged Nameplate!
    if (this.phase === 'boss_intro' && this.bossIntro) {
      var bi = this.bossIntro;
      var fIn = Math.min(1, bi.t / 0.22);
      var fOut = bi.t > (bi.dur - 0.24) ? Math.max(0, (bi.dur - bi.t) / 0.24) : 1;
      var lbA = Math.min(fIn, fOut);
      var barSz = Math.round(24 * lbA);
      ctx.save();
      var a1 = bi.act1End || 0.35;
      var a2 = bi.act2End || 0.85;
      var cMeta = bi.meta || { splash: 'splash_boss_lava', sub: 'БОСС-КОЛОСС', col: '#ff7b1c', threat: 'ПРОБЕЙ ЩИТЫ СТОЙКОСТИ И ЧАСТИ БРОНИ' };
      var dimEnv = Math.min(1, lbA * 1.15);
      // ACT 1: 100% Opaque #050304 Cinema Backing + Full-Bleed 2K Boss Splash (ZERO arena sprite bleed-through!)
      var spImg = (self.imgs && cMeta.splash) ? self.imgs[cMeta.splash] : null;
      var hasSplash = Boolean(spImg && spImg.complete && spImg.naturalWidth > 0);
      if (bi.t < a2 && hasSplash) {
        var spProg = Math.min(1, bi.t / Math.max(0.1, a1));
        var kbZoom = 1.03 + spProg * 0.11;
        var sw0 = Math.max(w, h * (spImg.naturalWidth / Math.max(1, spImg.naturalHeight))) * kbZoom;
        var sh0 = sw0 * (spImg.naturalHeight / Math.max(1, spImg.naturalWidth));
        var cutSpan = Math.max(0.08, a2 - a1);
        if (bi.t < a1) {
          // Pure opaque #050304 canvas beneath full-alpha 2K splash art!
          ctx.fillStyle = '#050304';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(spImg, (w - sw0) * 0.5, (h - sh0) * 0.5, sw0, sh0);
          var spTopFade = self.getLinearGrad(ctx, 'biTop|' + h, 0, 0, 0, Math.round(h * 0.24), [
            [0, 'rgba(5, 3, 4, 0.86)'], [1, 'rgba(5, 3, 4, 0)']
          ]);
          ctx.fillStyle = spTopFade;
          ctx.fillRect(0, 0, w, Math.round(h * 0.24));
          // Sleek dark opening fade-in (0.35s full / 0.18s fast)
          var blkIn = bi.isFull ? 0.35 : 0.18;
          if (bi.t < blkIn) {
            ctx.fillStyle = 'rgba(5, 3, 4, ' + Math.max(0, 1 - bi.t / blkIn).toFixed(3) + ')';
            ctx.fillRect(0, 0, w, h);
          }
          // Readable gradient kicker ribbon independent of image fade!
          var kickA = bi.t < 0.22 ? Math.min(1, bi.t / 0.22) : 1;
          var kickY = barSz + 24;
          var kickTxt = 'ПРОБУЖДЕНИЕ КОЛОССА • ' + cMeta.sub;
          ctx.save();
          ctx.globalAlpha = kickA;
          var kGrad = self.getLinearGrad(ctx, 'biKick|' + w, w * 0.16, 0, w * 0.84, 0, [
            [0, 'rgba(6, 3, 4, 0)'], [0.18, 'rgba(10, 5, 6, 0.90)'], [0.82, 'rgba(10, 5, 6, 0.90)'], [1, 'rgba(6, 3, 4, 0)']
          ]);
          ctx.fillStyle = kGrad;
          ctx.fillRect(w * 0.14, kickY - 14, w * 0.72, 28);
          ctx.fillStyle = cMeta.col || '#ffd84a';
          ctx.globalAlpha = kickA * 0.78;
          ctx.fillRect(w * 0.26, kickY - 14, w * 0.48, 1.5);
          ctx.fillRect(w * 0.26, kickY + 12.5, w * 0.48, 1.5);
          ctx.globalAlpha = kickA;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = 'italic 900 13.5px "FCSerif", Georgia, serif';
          ctx.lineWidth = 4; ctx.strokeStyle = '#070303';
          ctx.strokeText(kickTxt, w * 0.5, kickY + 0.5);
          ctx.fillStyle = '#fff0c2';
          ctx.fillText(kickTxt, w * 0.5, kickY + 0.5);
          ctx.restore();
        } else {
          // Crisp 0.25s black Impact Cut transition from 2K Splash into Arena Drop-In!
          var cutP = (bi.t - a1) / cutSpan;
          var blkCutA = cutP < 0.45 ? 1.0 : Math.max(0, 1 - (cutP - 0.45) / 0.55);
          ctx.fillStyle = 'rgba(5, 3, 4, ' + blkCutA.toFixed(3) + ')';
          ctx.fillRect(0, 0, w, h);
          if (cutP >= 0.30 && cutP <= 0.65) {
            ctx.fillStyle = 'rgba(255, 240, 200, ' + (Math.sin((cutP - 0.30) / 0.35 * Math.PI) * 0.28).toFixed(3) + ')';
            ctx.fillRect(0, 0, w, h);
          }
        }
      } else {
        ctx.fillStyle = 'rgba(6, 3, 6, ' + (0.58 * dimEnv).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
      }
      if (bi.boss) {
        var bHalo = self.getGlowStamp('#fff2c4', bi.boss.id === 'boss_cryo' ? '#3ce8ff' : ((bi.boss.id === 'boss_void' || bi.boss.id === 'boss_astral') ? '#c45cff' : '#ff6a1c'));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (bi.slammed ? 0.42 : 0.24) * dimEnv;
        var bhR = Math.min(w, h) * 0.44;
        ctx.drawImage(bHalo, bi.boss.x - bhR, bi.boss.y - bhR * 0.95, bhR * 2, bhR * 1.5);
        ctx.restore();
      }
      ctx.fillStyle = '#090504';
      ctx.fillRect(0, 0, w, barSz);
      ctx.fillRect(0, h - barSz, w, barSz);
      ctx.fillStyle = 'rgba(224, 164, 43, 0.82)';
      ctx.fillRect(0, barSz, w, 1.8);
      ctx.fillRect(0, h - barSz - 1.8, w, 1.8);
      // ACT 3: Diagonal Anime VS Clash Strip (Real Squad Leader vs Colossus!)
      var vsStart = a2, vsEnd = bi.vsEnd || Math.max(a2 + 0.35, bi.dur - 0.32);
      if (bi.t >= vsStart && bi.t <= vsEnd && bi.boss) {
        var vsP = (bi.t - vsStart) / Math.max(0.1, vsEnd - vsStart);
        var vsIn = Math.min(1, vsP / 0.20);
        var vsOut = vsP > 0.78 ? Math.max(0, (1 - vsP) / 0.22) : 1;
        var vsA = Math.min(vsIn, vsOut);
        var leadH = (self.heroes && self.heroes.find(function(hh) { return hh && hh.alive; })) || (self.heroes && self.heroes[0]);
        var hKey = leadH ? ('cutin_' + String(leadH.asset || '').replace(/_gold$/, '')) : '';
        if (hKey && self.imgs && !self.imgs[hKey] && leadH.asset.indexOf('hero_') === 0) {
          hKey = 'cutin_' + leadH.asset.replace(/^hero_/, 'boss_');
        }
        var bKey = 'cutin_' + bi.boss.asset;
        var hImg = (self.imgs && hKey) ? self.imgs[hKey] : null;
        var bImg = (self.imgs && bKey) ? self.imgs[bKey] : null;
        if ((bImg && bImg.complete && bImg.naturalWidth > 0) || (hImg && hImg.complete && hImg.naturalWidth > 0)) {
          var bandTop = Math.round(h * 0.28);
          var bandH = Math.round(h * 0.30);
          var bandMidY = bandTop + bandH * 0.5;
          var slideL = (1 - vsIn) * (-w * 0.55);
          var slideR = (1 - vsIn) * (w * 0.55);
          var seamX = w * 0.50;
          var slant = 28;
          ctx.save();
          ctx.globalAlpha = Math.min(0.96, vsA);
          // Left Polygon (Squad Leader)
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(0, bandTop);
          ctx.lineTo(seamX + slant, bandTop);
          ctx.lineTo(seamX - slant, bandTop + bandH);
          ctx.lineTo(0, bandTop + bandH);
          ctx.closePath();
          ctx.clip();
          ctx.fillStyle = '#0d1828';
          ctx.fillRect(0, bandTop, w * 0.6, bandH);
          if (hImg && hImg.complete && hImg.naturalWidth > 0) {
            var hhH = Math.round(bandH * 1.16);
            var hhW = Math.max(w * 0.62, Math.round(hhH * (hImg.naturalWidth / Math.max(1, hImg.naturalHeight))));
            ctx.drawImage(hImg, slideL + (w * 0.26 - hhW * 0.5), bandMidY - hhH * 0.5, hhW, hhH);
          }
          ctx.restore();
          // Right Polygon (Boss Colossus)
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(seamX + slant, bandTop);
          ctx.lineTo(w, bandTop);
          ctx.lineTo(w, bandTop + bandH);
          ctx.lineTo(seamX - slant, bandTop + bandH);
          ctx.closePath();
          ctx.clip();
          ctx.fillStyle = '#24090c';
          ctx.fillRect(w * 0.4, bandTop, w * 0.6, bandH);
          if (bImg && bImg.complete && bImg.naturalWidth > 0) {
            var bbH = Math.round(bandH * 1.16);
            var bbW = Math.max(w * 0.62, Math.round(bbH * (bImg.naturalWidth / Math.max(1, bImg.naturalHeight))));
            ctx.drawImage(bImg, slideR + (w * 0.74 - bbW * 0.5), bandMidY - bbH * 0.5, bbW, bbH);
          }
          ctx.restore();
          // Top & bottom forged golden trim
          ctx.fillStyle = '#ffd84a';
          ctx.fillRect(0, bandTop - 3, w, 3.5);
          ctx.fillRect(0, bandTop + bandH, w, 3.5);
          // Diagonal glowing lightning seam
          ctx.strokeStyle = '#ffd84a';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(seamX + slant, bandTop - 4);
          ctx.lineTo(seamX - slant, bandTop + bandH + 4);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(seamX + slant, bandTop - 4);
          ctx.lineTo(seamX - slant, bandTop + bandH + 4);
          ctx.stroke();
          // v18.5.6 Central Forged Crossed-Swords Shield VS Emblem (assets/ui/battle_vs_crest.webp!)
          var vsPop = vsIn < 1 ? (1.48 - vsIn * 0.48) : (1.0 + Math.sin(self.t * 16) * 0.045);
          ctx.save();
          ctx.translate(seamX, bandMidY);
          ctx.scale(vsPop, vsPop);
          var vsCrest = self.imgs && self.imgs.ui_battle_vs_crest;
          if (vsCrest && vsCrest.complete && vsCrest.naturalWidth > 0) {
            var vsGlow = self.getGlowStamp('#fff4c2', '#ff7824');
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.65;
            ctx.drawImage(vsGlow, -58, -58, 116, 116);
            ctx.restore();
            ctx.drawImage(vsCrest, -45, -45, 90, 90);
            ctx.font = 'italic 900 18px "FCSerif", Georgia, serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.lineWidth = 4; ctx.strokeStyle = '#080403';
            ctx.strokeText('VS', 0, 1.5);
            ctx.fillStyle = '#fff0b2';
            ctx.fillText('VS', 0, 1.5);
          } else {
            ctx.fillStyle = '#120705';
            ctx.strokeStyle = '#ffd84a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, -24); ctx.lineTo(28, 0); ctx.lineTo(0, 24); ctx.lineTo(-28, 0);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.font = 'italic 900 21px "FCSerif", Georgia, serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.lineWidth = 4; ctx.strokeStyle = '#090404';
            ctx.strokeText('VS', 0, 1);
            ctx.fillStyle = '#fff5b8';
            ctx.fillText('VS', 0, 1);
          }
          ctx.restore();
          ctx.restore();
        }
      }
      if (bi.t >= a1) {
        var npA = Math.min(1, (bi.t - a1) / 0.18) * fOut;
        var npY = h - barSz - 36;
        ctx.globalAlpha = npA;
        var npG = self.getLinearGrad(ctx, 'biNp|' + w, 0, 0, w * 0.78, 0, [
          [0, 'rgba(18, 9, 7, 0.95)'], [0.78, 'rgba(42, 16, 10, 0.88)'], [1, 'rgba(18, 9, 7, 0)']
        ]);
        ctx.fillStyle = npG;
        ctx.fillRect(0, npY - 24, w * 0.78, 48);
        ctx.fillStyle = cMeta.col || '#f0b636';
        ctx.fillRect(0, npY - 24, w * 0.64, 2);
        ctx.fillRect(0, npY + 22, w * 0.64, 2);
        ctx.font = 'italic 900 20px "FCSerif", Georgia, serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 5; ctx.strokeStyle = '#090504';
        ctx.strokeText(bi.boss.name + ' • ' + cMeta.sub, 22, npY - 6, w * 0.70);
        ctx.fillStyle = '#ffe866';
        ctx.fillText(bi.boss.name + ' • ' + cMeta.sub, 22, npY - 6, w * 0.70);
        ctx.font = '800 10.5px "FCNarrow", sans-serif';
        ctx.fillStyle = '#ffcfb0';
        ctx.fillText('УГРОЗА: ' + cMeta.threat, 22, npY + 11, w * 0.72);
      }
      if (bi.t >= 0.45) {
        ctx.globalAlpha = 0.82 * lbA;
        ctx.font = '700 9.5px "FCNarrow", sans-serif';
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#e8d0a8';
        ctx.fillText('ТАП ПО ЭКРАНУ — ПРОПУСТИТЬ ▸', w - 16, h - barSz * 0.5);
      }
      ctx.restore();
    }

    // v18.1.1 Zone 3 Single-Slot Combat Event Banner (Screen Space)
    if (this.renderCombatEventBanner) {
      this.renderCombatEventBanner(ctx, w, h);
    }

    // v18.1.1 Clean Bottom-Center Cinematic Subtitle Ribbon (NEVER covers SSS rank, orbs, or heads!)
    if (this.speech && this.speech.unit && this.bannerT <= 0.05 && !this.duoCutIn && !this.cutIn && !this.bossIntro && !this.parryRing && !this.timedRing) {
      var sp = this.speech;
      var su = sp.unit;
      var age = Math.max(0, sp.max - sp.life);
      var enter = Math.min(1, age / 0.16);
      var easeIn = 1 - Math.pow(1 - enter, 3);
      var spA = sp.life > 0.28 ? enter : Math.max(0, sp.life / 0.28);
      var isHero = (su.side === 'hero');
      var accent = sp.col || (isHero ? '#e6b24a' : '#ff4d66');
      var pm = (FCL.CONFIG && FCL.CONFIG.STORY_PORTRAIT_MAP) || {};
      var portKey = (su.asset && pm[su.asset]) ? pm[su.asset] : null;
      var pImg = (portKey && this.imgs) ? this.imgs[portKey] : null;
      if (portKey && !pImg && FCL.CONFIG && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[portKey] && this.imgs) {
        var nIm = new Image();
        nIm.src = FCL.CONFIG.ASSETS[portKey];
        this.imgs[portKey] = nIm;
        pImg = nIm;
      }
      if (!pImg || !pImg.complete || !pImg.naturalWidth) pImg = (this.imgs && su.asset) ? this.imgs[su.asset] : null;
      ctx.save();
      ctx.globalAlpha = spA;
      var spPrefix = (su.name || '').toUpperCase() + ': ';
      ctx.font = '700 10.5px "FCNarrow", sans-serif';
      var lineW = ctx.measureText(spPrefix + sp.text).width;
      var cardH = 26;
      var cardW = Math.min(w - 28, Math.max(196, lineW + 46));
      var cx0 = Math.round((w - cardW) * 0.5);
      var cy0 = Math.round(h - cardH - 6 + (1 - easeIn) * 8);
      this._lastSpeechRect = { left: cx0, right: cx0 + cardW, top: cy0, bottom: cy0 + cardH, w: w };

      var spGKey = 'spBg|' + (isHero ? 'h' : 'e') + '|' + Math.round(cx0) + '|' + Math.round(cardW);
      var bgGrad = self.getLinearGrad(ctx, spGKey, cx0, 0, cx0 + cardW, 0, [
        [0, 'rgba(12, 7, 6, 0.76)'],
        [0.15, isHero ? 'rgba(18, 11, 8, 0.90)' : 'rgba(26, 8, 12, 0.90)'],
        [0.85, isHero ? 'rgba(18, 11, 8, 0.90)' : 'rgba(26, 8, 12, 0.90)'],
        [1, 'rgba(12, 7, 6, 0.76)']
      ]);
      self.roundRect(ctx, cx0, cy0, cardW, cardH, 6);
      ctx.fillStyle = bgGrad; ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 1.2; ctx.stroke();

      var pSz = 20;
      var px = cx0 + 4, py = cy0 + 3;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px + pSz * 0.5, py + pSz * 0.5, pSz * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#140b08'; ctx.fill();
      ctx.clip();
      if (pImg && pImg.complete && pImg.naturalWidth > 0) {
        var iw = pImg.naturalWidth, ih = pImg.naturalHeight;
        var sc = Math.max(pSz / iw, pSz / ih);
        var dw = iw * sc, dh = ih * sc;
        ctx.drawImage(pImg, px + (pSz - dw) * 0.5, py + Math.min(0, (pSz - dh) * 0.14), dw, dh);
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(px + pSz * 0.5, py + pSz * 0.5, pSz * 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = accent; ctx.lineWidth = 1.3; ctx.stroke();

      var txL = px + pSz + 8;
      var txMaxW = cardW - pSz - 18;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = 'italic 900 10px "FCSerif", Georgia, serif';
      var prefW = Math.min(txMaxW * 0.42, ctx.measureText(spPrefix).width);
      ctx.fillStyle = accent;
      ctx.fillText(spPrefix, txL, cy0 + cardH * 0.52, prefW);
      ctx.font = '700 10.5px "FCNarrow", sans-serif';
      ctx.fillStyle = '#f8ecd4';
      ctx.fillText(sp.text, txL + prefW + 2, cy0 + cardH * 0.52, Math.max(40, txMaxW - prefW - 2));
      ctx.restore();
    }

        // v5.3 Forged Obsidian-Gold Stage Ribbon (Zero shadowBlur, respects Boss Crown Bar!)
    if (this.bannerT > 0 && this.bannerText) {
      var bossBanU = (this.enemies && this.phase !== 'boss_intro') ? this.enemies.find(function(e) { return e && e.alive && e.isBoss; }) : null;
      var by = bossBanU ? ((bossBanU.parts && bossBanU.parts.length) ? 148 : 122) : 74;
      var bw = Math.min(260, w * 0.34);
      var bx = (w - bw) * 0.5;
      ctx.save();
      var _banDim = ((this.impactFrameT || 0) > 0 || (this._bannerDimT || 0) > 0) ? 0.30 : 1.0;
      ctx.globalAlpha = Math.min(0.95, this.bannerT * 2.5) * _banDim;
      var bKeyW = Math.round(bx) + '|' + Math.round(bw);
      var bgG = self.getLinearGrad(ctx, 'stBg|' + bKeyW, bx, 0, bx + bw, 0, [
        [0, 'rgba(16, 10, 8, 0)'], [0.18, 'rgba(22, 13, 9, 0.92)'], [0.82, 'rgba(22, 13, 9, 0.92)'], [1, 'rgba(16, 10, 8, 0)']
      ]);
      ctx.fillStyle = bgG;
      ctx.fillRect(bx, by - 12, bw, 24);
      var lnG = self.getLinearGrad(ctx, 'stLn|' + bKeyW + '|' + this.bannerCol, bx, 0, bx + bw, 0, [
        [0, 'rgba(224,164,43,0)'], [0.24, this.bannerCol], [0.76, this.bannerCol], [1, 'rgba(224,164,43,0)']
      ]);
      ctx.fillStyle = lnG;
      ctx.fillRect(bx, by - 12, bw, 1.8);
      ctx.fillRect(bx, by + 10.2, bw, 1.8);
      ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(10, 5, 4, 0.92)';
      ctx.strokeText(this.bannerText, w * 0.5, by);
      ctx.fillStyle = this.bannerCol;
      ctx.fillText(this.bannerText, w * 0.5, by);
      ctx.restore();
    }

    // Soft warm cinematic afterglow after Duo Ultimate (ZERO blinding white/yellow full-screen wash!)
    if (this.duoExitFlash > 0 && !this.duoCine) {
      ctx.save();
      var ef = this.duoExitFlash;
      var isPrExit = (this._lastDuoAsset === 'ult_duo_prime' || this._lastDuoAsset === 'ult_duo_anvil');
      ctx.fillStyle = isPrExit ? ('rgba(72, 234, 255, ' + (ef * 0.06).toFixed(3) + ')') : ('rgba(255, 118, 32, ' + (ef * 0.06).toFixed(3) + ')');
      ctx.fillRect(0, 0, w, h);
      var exSt = this.getGlowStamp(isPrExit ? '#7aefff' : '#ffcf6b', isPrExit ? '#2498d4' : '#d46a18');
      var exR = w * 0.34;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.24, ef * 0.28);
      ctx.drawImage(exSt, w * 0.62 - exR, h * 0.50 - exR, exR * 2, exR * 2);
      ctx.restore();
    }

    // Phase 3 (v11.3): FULL-SCREEN 16:9 WIDESCREEN FLIPBOOK RENDERER WITH SUB-FRAME CROSS-DISSOLVE SMOOTHING!
    // v15.1 (Stage 7): Dual Eye-Clash Cinema Renderer (Vanguard real AI eye-cutins colliding!)
    if (this.phase === 'duo_eye_clash' && this.eyeClash) {
      var ec = this.eyeClash;
      var ep = Math.min(1, ec.t / ec.dur);
      var enter = Math.min(1, ec.t / 0.24);
      var ease = 1 - Math.pow(1 - enter, 3);
      var fadeInBlk = Math.max(0, 1 - ec.t / 0.22);
      var fadeOutBlk = ec.t > (ec.dur - 0.26) ? Math.min(1, (ec.t - (ec.dur - 0.26)) / 0.26) : 0;
      var exitA = 1;
      var colA = ec.duo.colA || '#ff7b1c';
      var colB = ec.duo.colB || '#38e8ff';
      ctx.save();
      ctx.globalAlpha = exitA;
      ctx.fillStyle = '#07040a';
      ctx.fillRect(0, 0, w, h);

      var barH = Math.round(h * 0.11);
      var bandTop = barH;
      var bandBot = h - barH;
      var bandH = bandBot - bandTop;
      var midY = bandTop + bandH * 0.5;
      var slant = Math.round(h * 0.06);

      // Top banner: Hero A sliding in from Left
      var imgA = this.imgs[ec.cutinA];
      var offA = -(1 - ease) * w * 0.65;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, bandTop);
      ctx.lineTo(w, bandTop);
      ctx.lineTo(w, midY - slant);
      ctx.lineTo(0, midY + slant);
      ctx.closePath();
      ctx.clip();
      var gTop = self.getLinearGrad(ctx, 'ecTop|' + w + '|' + h + '|' + colA, 0, bandTop, w, midY, [
        [0, '#120706'], [1, colA]
      ]);
      ctx.fillStyle = gTop;
      ctx.fillRect(0, bandTop, w, bandH);
      if (imgA && imgA.complete && imgA.naturalWidth > 0) {
        var scA = Math.max(w / imgA.naturalWidth, (bandH * 0.64) / imgA.naturalHeight) * (1.02 + ep * 0.06);
        var dwA = imgA.naturalWidth * scA, dhA = imgA.naturalHeight * scA;
        var yTopA = Math.min(bandTop, bandTop + (bandH * 0.50 - dhA) * 0.28);
        ctx.drawImage(imgA, (w - dwA) * 0.5 + offA, yTopA, dwA, dhA);
      }
      ctx.restore();

      // Bottom banner: Hero B sliding in from Right
      var imgB = this.imgs[ec.cutinB];
      var offB = (1 - ease) * w * 0.65;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, midY + slant);
      ctx.lineTo(w, midY - slant);
      ctx.lineTo(w, bandBot);
      ctx.lineTo(0, bandBot);
      ctx.closePath();
      ctx.clip();
      var gBot = self.getLinearGrad(ctx, 'ecBot|' + w + '|' + h + '|' + colB, 0, midY, w, bandBot, [
        [0, colB], [1, '#080c18']
      ]);
      ctx.fillStyle = gBot;
      ctx.fillRect(0, midY - slant, w, bandH);
      if (imgB && imgB.complete && imgB.naturalWidth > 0) {
        var scB = Math.max(w / imgB.naturalWidth, (bandH * 0.66) / imgB.naturalHeight) * (1.03 + ep * 0.08);
        var dwB = imgB.naturalWidth * scB, dhB = imgB.naturalHeight * scB;
        ctx.drawImage(imgB, (w - dwB) * 0.5 + offB, midY - slant * 0.5 + (bandH * 0.52 - dhB) * 0.5, dwB, dhB);
      }
      ctx.restore();

      // Electric diagonal clash seam
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = colA;
      ctx.lineWidth = 7 + Math.sin(ec.t * 48) * 2.5;
      ctx.beginPath(); ctx.moveTo(-10, midY + slant); ctx.lineTo(w + 10, midY - slant); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-10, midY + slant); ctx.lineTo(w + 10, midY - slant); ctx.stroke();
      ctx.restore();

      // Top/bottom letterbox bars + hero names + Duo Title
      ctx.fillStyle = '#070406';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, bandBot, w, barH);
      ctx.fillStyle = colA; ctx.fillRect(0, barH - 2, w, 2.5);
      ctx.fillStyle = colB; ctx.fillRect(0, bandBot, w, 2.5);

      ctx.font = 'italic 900 ' + Math.round(Math.max(12, Math.min(18, h * 0.044))) + 'px "FCSerif",Georgia,serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = colA;
      ctx.fillText(ec.hA.name, 14, barH * 0.52);
      ctx.textAlign = 'right';
      ctx.fillStyle = colB;
      ctx.fillText(ec.hB.name, w - 14, bandBot + barH * 0.52);

      // Center Duo Ultimate Forged Art Banner (ui_duo_banner)
      var tScale = ep < 0.20 ? (1.42 - 0.42 * ease) : 1.0;
      var ecBan = this.imgs && this.imgs.ui_duo_banner;
      ctx.save();
      ctx.translate(w * 0.5, midY);
      ctx.scale(tScale, tScale);
      if (ecBan && ecBan.complete && ecBan.naturalWidth > 0) {
        var ebW = Math.min(w * 0.62, 480);
        var ebH = Math.round(ebW * (ecBan.naturalHeight / ecBan.naturalWidth));
        ctx.drawImage(ecBan, -ebW * 0.5, -ebH * 0.5, ebW, ebH);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '900 ' + Math.round(Math.max(8.5, ebH * 0.11)) + 'px "FCNarrow",sans-serif';
        ctx.fillStyle = '#e8ba62';
        ctx.fillText(((ec.hA ? ec.hA.name : '') + (ec.hB && ec.hB !== ec.hA ? (' + ' + ec.hB.name) : '')).toUpperCase(), 0, -ebH * 0.12, ebW * 0.46);
        ctx.font = 'italic 900 ' + Math.round(Math.max(14, ebH * 0.20)) + 'px "FCSerif",Georgia,serif';
        ctx.lineWidth = 4; ctx.strokeStyle = '#070303';
        ctx.strokeText(ec.duo.name, 0, ebH * 0.10, ebW * 0.48);
        ctx.fillStyle = '#fff5d4';
        ctx.fillText(ec.duo.name, 0, ebH * 0.10, ebW * 0.48);
      } else {
        ctx.font = 'italic 900 ' + Math.round(Math.max(20, Math.min(34, h * 0.088))) + 'px "FCSerif",Georgia,serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 7; ctx.strokeStyle = '#08040b';
        ctx.strokeText(ec.duo.name, 0, 0);
        ctx.fillStyle = '#fff5cc';
        ctx.fillText(ec.duo.name, 0, 0);
      }
      ctx.restore();
      if (ec.impactFrameT > 0) {
        var ecDark = ec.impactFrameT > 0.045;
        ctx.fillStyle = ecDark ? 'rgba(6,3,10,0.82)' : 'rgba(255,250,232,0.78)';
        ctx.fillRect(0, 0, w, h);
      }
      if (ec.t >= 0.55) {
        ctx.fillStyle = 'rgba(8,4,6,0.70)';
        ctx.fillRect(w - 118, 12, 106, 20);
        ctx.strokeStyle = 'rgba(255,216,120,0.45)'; ctx.lineWidth = 1;
        ctx.strokeRect(w - 118, 12, 106, 20);
        ctx.font = '700 9.5px "FCNarrow", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255, 240, 200, 0.90)';
        ctx.fillText('ТАП — ПРОПУСК ▸', w - 65, 22);
      }
      var ecBlk = Math.max(fadeInBlk, fadeOutBlk);
      if (ecBlk > 0.01) {
        ctx.fillStyle = 'rgba(5, 3, 4, ' + ecBlk.toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }

    // v19.3.0 Director Remaster S3: Multi-Layer 60 FPS HD 21:9 Duo Ultimate Cinema
    if (this.phase === 'duo_cinematic' && this.duoCine) {
      var dc = this.duoCine;
      var fb = dc.fb;
      var img = this.imgs[fb.asset];
      if (img && img.complete && img.naturalWidth > 0) {
        var colA = (dc.duo && dc.duo.colA) ? dc.duo.colA : '#ff9426';
        var colB = (dc.duo && dc.duo.colB) ? dc.duo.colB : '#ffd84a';
        var prog = Math.min(1, dc.t / Math.max(0.01, dc.dur));
        var impAt = (typeof dc.impactAt === 'number') ? dc.impactAt : (fb.isHdScene ? (fb.impactAt || dc.dur * 0.44) : (fb.impactFrame / Math.max(1, fb.fps)));
        var postImp = dc.t >= impAt;
        var postFrac = postImp ? Math.min(1, (dc.t - impAt) / Math.max(0.12, dc.dur - impAt)) : 0;

        var shX = 0, shY = 0;
        if (postImp) {
          var exShake = Math.max(0, 1 - postFrac * 1.18) * 12;
          shX = Math.sin(dc.t * 140) * exShake;
          shY = Math.cos(dc.t * 118) * exShake * 0.72;
        }

        ctx.save();
        ctx.fillStyle = '#07030e';
        ctx.fillRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        if (fb.isHdScene) {
          var preZoom = 1.05 + Math.min(1, dc.t / Math.max(0.1, impAt)) * 0.09;
          var impKick = postImp ? (Math.sin(Math.min(1, postFrac * 3.2) * Math.PI) * 0.085 + postFrac * 0.055) : 0;
          var zoomF = preZoom + impKick;
          var tiltRad = (fb.tiltDir || -1) * (postImp ? (0.022 * (1 - postFrac * 0.7)) : (0.032 * (1 - prog * 0.55)));
          var panX = (fb.tiltDir || -1) * (0.5 - prog) * w * 0.045;
          var panY = (postImp ? -4 : 6) * (1 - postFrac);
          var coverSc = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoomF;
          var dw = img.naturalWidth * coverSc;
          var dh = img.naturalHeight * coverSc;

          ctx.save();
          ctx.translate(w * 0.5 + panX + shX, h * 0.5 + panY + shY);
          ctx.rotate(tiltRad);
          ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
          ctx.restore();

          if (dc.t >= 0.24 && this.drawAnimSheet4x2) {
            var vfxA = fb.vfxA || 'anim_hit_slash';
            var l1Al = postImp ? Math.max(0.28, 0.76 * (1 - postFrac * 0.65)) : Math.min(0.68, (dc.t - 0.24) * 1.6);
            var l1Sz = Math.min(w, h) * (postImp ? (1.18 + postFrac * 0.26) : (0.86 + prog * 0.28));
            this.drawAnimSheet4x2(ctx, vfxA, w * 0.50 + shX * 0.7, h * 0.48 + shY * 0.7, l1Sz, l1Sz * 0.78, 12, dc.t, l1Al, true, 0, tiltRad * 1.4);
          }
          if (postImp && this.drawAnimSheet4x2) {
            var vfxB = fb.vfxB || 'anim_shockwave_ring';
            var l2Al = Math.max(0.18, 0.92 * (1 - postFrac * 0.55));
            var l2Sz = Math.max(w, h) * (0.52 + postFrac * 0.46);
            this.drawAnimSheet4x2(ctx, vfxB, w * 0.50 + shX, h * 0.50 + shY, l2Sz, l2Sz * 0.72, 13, dc.t - impAt, l2Al, true, 0, -tiltRad);
          }
        } else {
          var rawF = dc.t * fb.fps;
          var fIdx = Math.min(fb.frames - 1, Math.floor(rawF));
          var col = fIdx % fb.cols;
          var row = Math.floor(fIdx / fb.cols);
          var sx = col * fb.fw, sy = row * fb.fh;
          var scale = Math.max(w / fb.fw, h / fb.fh) * (1.0 + prog * 0.075);
          var dwL = fb.fw * scale, dhL = fb.fh * scale;
          ctx.drawImage(img, sx, sy, fb.fw, fb.fh, (w - dwL) * 0.5 + shX, (h - dhL) * 0.5 + shY, dwL, dhL);
        }

        if (!this._duoVigCvs) {
          var vc = document.createElement('canvas'); vc.width = 128; vc.height = 128;
          var vx = vc.getContext('2d');
          var vg = vx.createRadialGradient(64, 64, 24, 64, 64, 64);
          vg.addColorStop(0, 'rgba(8, 4, 6, 0)');
          vg.addColorStop(0.72, 'rgba(8, 4, 6, 0.22)');
          vg.addColorStop(1, 'rgba(6, 3, 4, 0.68)');
          vx.fillStyle = vg; vx.fillRect(0, 0, 128, 128);
          this._duoVigCvs = vc;
        }
        ctx.drawImage(this._duoVigCvs, 0, 0, w, h);

        var slStart = dc.isFast ? 0.08 : 0.20;
        var slEnd = Math.max(slStart + 0.34, impAt * 0.88);
        if (dc.t >= slStart && dc.t < slEnd && dc.hA && dc.hB && this.imgs) {
          var slLocal = dc.t - slStart;
          var slSpan = Math.max(0.25, slEnd - slStart);
          var sIn = Math.min(1, slLocal / (slSpan * 0.26));
          var sOut = slLocal > (slSpan * 0.72) ? Math.max(0, 1 - (slLocal - slSpan * 0.72) / (slSpan * 0.28)) : 1;
          var slAl = Math.min(1, sIn * sOut);
          var slEase = 1 - Math.pow(1 - sIn, 3);
          var kA = 'cutin_' + String(dc.hA.asset || '').replace(/_gold$/, '');
          if (!this.imgs[kA] && /^hero_/.test(dc.hA.asset)) kA = 'cutin_' + dc.hA.asset.replace(/^hero_/, 'boss_');
          var kB = 'cutin_' + String(dc.hB.asset || '').replace(/_gold$/, '');
          if (!this.imgs[kB] && /^hero_/.test(dc.hB.asset)) kB = 'cutin_' + dc.hB.asset.replace(/^hero_/, 'boss_');
          var imgA = this.imgs[kA] || this.imgs[dc.hA.asset];
          var imgB = this.imgs[kB] || this.imgs[dc.hB.asset];
          var bandH = Math.round(h * 0.27);
          var bandW = Math.round(w * 0.49);
          var slantPx = Math.round(bandH * 0.34);

          if (slAl > 0.02 && imgA && imgA.complete && imgA.naturalWidth > 0) {
            ctx.save();
            ctx.globalAlpha = slAl * 0.96;
            var ax = -bandW * (1 - slEase) - 10;
            var ay = 18;
            ctx.beginPath();
            ctx.moveTo(ax, ay); ctx.lineTo(ax + bandW, ay); ctx.lineTo(ax + bandW - slantPx, ay + bandH); ctx.lineTo(ax, ay + bandH); ctx.closePath();
            ctx.clip();
            ctx.fillStyle = '#12080a'; ctx.fillRect(ax, ay, bandW, bandH);
            var scA = Math.max(bandW / imgA.naturalWidth, bandH / imgA.naturalHeight) * (1.06 - slEase * 0.04);
            ctx.drawImage(imgA, ax + (bandW - imgA.naturalWidth * scA) * 0.5, ay + (bandH - imgA.naturalHeight * scA) * 0.30, imgA.naturalWidth * scA, imgA.naturalHeight * scA);
            ctx.restore();
            ctx.save();
            ctx.globalAlpha = slAl;
            ctx.strokeStyle = colA; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(ax, ay + bandH); ctx.lineTo(ax + bandW - slantPx, ay + bandH); ctx.lineTo(ax + bandW, ay); ctx.stroke();
            ctx.strokeStyle = '#fff8dc'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(ax + bandW - slantPx, ay + bandH); ctx.lineTo(ax + bandW, ay); ctx.stroke();
            ctx.restore();
          }
          if (slAl > 0.02 && imgB && imgB.complete && imgB.naturalWidth > 0) {
            ctx.save();
            ctx.globalAlpha = slAl * 0.96;
            var bx = w - bandW * slEase + 10;
            var by = h - bandH - 22;
            ctx.beginPath();
            ctx.moveTo(bx + slantPx, by); ctx.lineTo(bx + bandW, by); ctx.lineTo(bx + bandW, by + bandH); ctx.lineTo(bx, by + bandH); ctx.closePath();
            ctx.clip();
            ctx.fillStyle = '#12080a'; ctx.fillRect(bx, by, bandW, bandH);
            var scB = Math.max(bandW / imgB.naturalWidth, bandH / imgB.naturalHeight) * (1.06 - slEase * 0.04);
            ctx.drawImage(imgB, bx + (bandW - imgB.naturalWidth * scB) * 0.5, by + (bandH - imgB.naturalHeight * scB) * 0.30, imgB.naturalWidth * scB, imgB.naturalHeight * scB);
            ctx.restore();
            ctx.save();
            ctx.globalAlpha = slAl;
            ctx.strokeStyle = colB; ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(bx + bandW, by); ctx.lineTo(bx + slantPx, by); ctx.lineTo(bx, by + bandH); ctx.stroke();
            ctx.strokeStyle = '#fff8dc'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(bx + slantPx, by); ctx.lineTo(bx, by + bandH); ctx.stroke();
            ctx.restore();
          }
          if (slEase > 0.65 && slAl > 0.1) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = slAl * 0.72;
            ctx.strokeStyle = colA; ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(w * 0.44, 16); ctx.lineTo(w * 0.56, h - 16); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(w * 0.44, 16); ctx.lineTo(w * 0.56, h - 16); ctx.stroke();
            ctx.restore();
          }
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var em = 0; em < 16; em++) {
          var ea = (em / 16) * Math.PI * 2 + prog * 0.48;
          var er0 = w * (0.31 + ((em * 0.13 + prog * 1.25) % 0.26));
          var er1 = er0 + 26 + (em % 3) * 16;
          ctx.strokeStyle = (em % 2 === 0) ? colA : colB;
          ctx.globalAlpha = postImp ? 0.56 : 0.40;
          ctx.lineWidth = (em % 3 === 0) ? 2.4 : 1.3;
          ctx.beginPath();
          ctx.moveTo(w * 0.5 + Math.cos(ea) * er0 + shX, h * 0.5 + Math.sin(ea) * er0 * 0.58 + shY);
          ctx.lineTo(w * 0.5 + Math.cos(ea) * er1 + shX, h * 0.5 + Math.sin(ea) * er1 * 0.58 + shY);
          ctx.stroke();
        }
        ctx.restore();

        if (dc.impactFrameT > 0) {
          var isImpFrame1 = dc.impactFrameT > ((dc.impactFrameMax || 0.090) * 0.5);
          ctx.save();
          if (isImpFrame1) {
            ctx.fillStyle = 'rgba(6, 3, 10, 0.86)';
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'lighter';
            var ifSt = this.getGlowStamp('#ffffff', colA);
            var ifR = Math.max(w, h) * 0.46;
            ctx.drawImage(ifSt, w * 0.5 - ifR, h * 0.5 - ifR, ifR * 2, ifR * 2);
            ctx.fillStyle = '#ffffff';
          } else {
            ctx.fillStyle = 'rgba(255, 250, 232, 0.84)';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#09040c';
          }
          var ifAngles = [-0.46, 0.42, -2.02, 1.96, 0.05, 3.09];
          for (var iai = 0; iai < ifAngles.length; iai++) {
            var ang = ifAngles[iai] + (isImpFrame1 ? 0 : 0.05);
            var slLen = (iai < 2 ? 0.88 : 0.52) * Math.max(w, h);
            var slHw = (iai < 2 ? 7.5 : 3.4);
            var caI = Math.cos(ang), saI = Math.sin(ang);
            var nxI = -saI * slHw, nyI = caI * slHw;
            ctx.beginPath();
            ctx.moveTo(w * 0.5 - caI * 22, h * 0.5 - saI * 22);
            ctx.lineTo(w * 0.5 + caI * 36 + nxI, h * 0.5 + saI * 36 + nyI);
            ctx.lineTo(w * 0.5 + caI * slLen, h * 0.5 + saI * slLen);
            ctx.lineTo(w * 0.5 + caI * 36 - nxI, h * 0.5 + saI * 36 - nyI);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        ctx.fillStyle = '#070305';
        ctx.fillRect(0, 0, w, 12);
        ctx.fillRect(0, h - 12, w, 12);
        ctx.fillStyle = colA;
        ctx.globalAlpha = 0.82;
        ctx.fillRect(0, 12, w, 1.6);
        ctx.fillRect(0, h - 13.6, w, 1.6);
        ctx.globalAlpha = 1;

        // Sleek black cinema entry fade (0.28s full / 0.16s fast) — kills harsh yellow flash!
        var blkInDur = dc.isFast ? 0.16 : 0.28;
        if (dc.t < blkInDur) {
          var blkInA = 1 - (dc.t / blkInDur);
          ctx.fillStyle = 'rgba(5, 3, 4, ' + blkInA.toFixed(3) + ')';
          ctx.fillRect(0, 0, w, h);
        }

        // Clean cinema exit transition (0.35s full / 0.22s fast) — savor hold stays crystal sharp right up to exit!
        var exitFadeDur = dc.isFast ? 0.22 : 0.35;
        var exitStart = Math.max(impAt + 0.30, dc.dur - exitFadeDur);
        if (dc.t >= exitStart) {
          var cf = Math.min(1, (dc.t - exitStart) / Math.max(0.08, exitFadeDur));
          ctx.save();
          ctx.fillStyle = 'rgba(5, 3, 4, ' + (cf * 0.92).toFixed(3) + ')';
          ctx.fillRect(0, 0, w, h);
          var clSt = this.getGlowStamp('#fff6dc', colA);
          var clR = w * (0.36 + cf * 0.20);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.sin(cf * Math.PI) * 0.34;
          ctx.drawImage(clSt, w * 0.5 - clR, h * 0.5 - clR, clR * 2, clR * 2);
          ctx.restore();
        }

        if (dc.t > (blkInDur * 0.7) && dc.t < (dc.dur - 0.10)) {
          var banEnter = Math.min(1, (dc.t - 0.10) / 0.18);
          var banEase = 1 - Math.pow(1 - banEnter, 3);
          var banImg = this.imgs && this.imgs.ui_duo_banner;
          ctx.save();
          ctx.globalAlpha = banEnter;
          if (banImg && banImg.complete && banImg.naturalWidth > 0) {
            var bW = Math.min(w * 0.56, 460);
            var bH = Math.round(bW * (banImg.naturalHeight / banImg.naturalWidth));
            var bX = (w - bW) * 0.5;
            var bY = h - bH - 14 + (1 - banEase) * 26;
            ctx.drawImage(banImg, bX, bY, bW, bH);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = '900 ' + Math.round(Math.max(8.5, bH * 0.105)) + 'px "FCNarrow", sans-serif';
            ctx.fillStyle = '#e8ba62';
            ctx.fillText(((dc.hA ? dc.hA.name : '') + (dc.hB && dc.hB !== dc.hA ? (' + ' + dc.hB.name) : '')).toUpperCase(), w * 0.5, bY + bH * 0.37, bW * 0.44);
            ctx.font = 'italic 900 ' + Math.round(Math.max(13, bH * 0.185)) + 'px "FCSerif", Georgia, serif';
            ctx.lineWidth = 3.8;
            ctx.strokeStyle = '#070303';
            ctx.strokeText(dc.duo.name, w * 0.5, bY + bH * 0.58, bW * 0.46);
            ctx.fillStyle = '#fff5d4';
            ctx.fillText(dc.duo.name, w * 0.5, bY + bH * 0.58, bW * 0.46);
          } else {
            ctx.font = 'italic 900 16px "FCSerif", Georgia, serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8, 4, 10, 0.94)';
            ctx.strokeText(dc.duo.name, w * 0.5, h - 34);
            ctx.fillStyle = '#ffe866';
            ctx.fillText(dc.duo.name, w * 0.5, h - 34);
          }
          if (dc.t >= 0.55) {
            ctx.fillStyle = 'rgba(8, 4, 6, 0.70)';
            ctx.fillRect(w - 118, 18, 106, 20);
            ctx.strokeStyle = 'rgba(255, 216, 120, 0.45)'; ctx.lineWidth = 1;
            ctx.strokeRect(w - 118, 18, 106, 20);
            ctx.font = '700 9.5px "FCNarrow", sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = 'rgba(255, 240, 200, 0.90)';
            ctx.fillText('ТАП — ПРОПУСК ▸', w - 65, 28);
          }
          ctx.restore();
        }
        ctx.restore();
      }
    }
  }
});
