// === js/battle/cinema.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  resolveFlipbookMeta(fbRaw, img) {
    var nw = img.naturalWidth || 1280;
    var nh = img.naturalHeight || 720;
    var lg = fbRaw.legacyGrid;
    var useLegacy = Boolean(lg && nw === lg.w && nh === lg.h);
    var cols = useLegacy ? lg.cols : (fbRaw.cols || 4);
    var rows = useLegacy ? lg.rows : (fbRaw.rows || 4);
    var frames = useLegacy ? lg.frames : (fbRaw.frames || (cols * rows));
    var fps = useLegacy ? lg.fps : (fbRaw.fps || 11.5);
    var impactFrame = useLegacy ? lg.impactFrame : (fbRaw.impactFrame !== undefined ? fbRaw.impactFrame : Math.floor(frames * 0.72));
    return {
      asset: fbRaw.asset,
      title: fbRaw.title || '',
      cols: cols,
      rows: rows,
      frames: frames,
      fps: fps,
      impactFrame: impactFrame,
      fw: nw / cols,
      fh: nh / rows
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
    this.bossPhase2 = {
      boss: boss,
      t: 0,
      dur: 1.25 / (this.speedMult > 1 ? 1.25 : 1.0),
      morphed: false,
      col: colMap[boss.id] || '#ff2244',
      resumePhase: resumePhase
    };
    this.phase = 'boss_phase2';
    this.speech = null;
    this.cutIn = null;
    this.setCamFocus(boss.x, boss.y - 36, 1.16);
    var vb = document.getElementById('view-battle');
    if (vb) vb.classList.add('in-cine');
    if (FCL.AUDIO && FCL.AUDIO.setMode) FCL.AUDIO.setMode('boss_rage');
    if (boss.id === 'boss_astral' && FCL.AUDIO.astralPulse) FCL.AUDIO.astralPulse(this.unitPan(boss));
    else if (boss.id === 'boss_prime' && FCL.AUDIO.primeAnvil) FCL.AUDIO.primeAnvil(this.unitPan(boss));
    else if (FCL.AUDIO.bossEnrage) FCL.AUDIO.bossEnrage(this.unitPan(boss));
    this.syncHud();
  },

  finishBossPhase2() {
    if (!this.bossPhase2) return;
    var bp = this.bossPhase2;
    var boss = bp.boss;
    if (boss && !boss.enraged) {
      boss.enraged = true;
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
    }
    this.phase = bp.resumePhase || 'turn_advance';
    this.syncHud();
    if (this.phase === 'player_input' && this.autoMode && this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive) {
      var selfBp = this;
      var au = this.activeUnit;
      setTimeout(function() {
        if (selfBp.active && selfBp.phase === 'player_input' && selfBp.activeUnit === au) {
          selfBp.runAutoHeroTurn(au);
        }
      }, Math.round(360 / (this.speedMult || 1)));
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

  triggerDuoUltimate() {
    if (this.phase !== 'player_input' || this.fury < 100 || !this.activeUnit) return;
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
    var mythicPairPicked = false;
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
    this.comboChain = Math.min(5, this.comboChain + 2);
    this.battleStats.duosUsed++;

    // v15.1 (Stage 7): Honest Dual Eye-Clash Cinema for Vanguard pairs using their real AI eye cut-ins (0 MB extra RAM!)
    if (duo.mode === 'eye_clash') {
      var resCutKey = function(k, u) {
        if (k) return k;
        var a = u ? u.asset : '';
        var ck = 'cutin_' + a;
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
      this.eyeClash = {
        duo: duo, hA: hA, hB: hB, aliveH: aliveH,
        cutinA: kA,
        cutinB: kB,
        t: 0, dur: 1.35, impacted: false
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
    if (fbRaw && fbImg && fbImg.complete && fbImg.naturalWidth > 0) {
      var fb = this.resolveFlipbookMeta(fbRaw, fbImg);
      this.phase = 'duo_cinematic';
      this.duoCine = {
        fb: fb, duo: duo, hA: hA, hB: hB, aliveH: aliveH,
        t: 0, dur: fb.frames / fb.fps, lastFrame: -1, skipped: false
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
      var ov = document.createElement('div');
      ov.style.cssText = 'position:absolute;inset:0;z-index:26;background:#070403;display:flex;align-items:center;justify-content:center;overflow:hidden;pointer-events:none;';
      var imgEl = document.createElement('img');
      imgEl.src = cutinImg.src;
      imgEl.style.cssText = 'width:100%;height:78%;object-fit:cover;transform:scale(1.04);transition:transform 1.12s cubic-bezier(0.16,1,0.3,1);border-top:3px solid ' + (duo.colA||'#ffd826') + ';border-bottom:3px solid ' + (duo.colA||'#ffd826') + ';';
      var lbl = document.createElement('div');
      lbl.textContent = duo.name || 'ДУЭТ-УЛЬТА';
      lbl.style.cssText = 'position:absolute;bottom:14%;left:0;right:0;text-align:center;font-family:"FCSerif",Georgia,serif;font-style:italic;font-weight:900;font-size:28px;color:#fff3b8;text-shadow:0 3px 0 #0a0504,0 0 18px ' + (duo.colB||'#ff521c') + ';';
      ov.appendChild(imgEl); ov.appendChild(lbl);
      if (host) host.appendChild(ov);
      requestAnimationFrame(function(){ imgEl.style.transform = 'scale(1.18)'; });
      setTimeout(function() {
        if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
        if (vb2) vb2.classList.remove('in-cine');
        if (selfCut.phase === 'duo_cutin') {
          selfCut.phase = 'player_input';
          selfCut.duoExitFlash = 1.0;
          selfCut.applyDuoImpact(hA, hB, aliveH, duo, true);
        }
      }, 1150);
      return;
    }

    this.applyDuoImpact(hA, hB, aliveH, duo, false);
  },

  finishEyeClash() {
    if (!this.eyeClash) return;
    var ec = this.eyeClash;
    this.eyeClash = null;
    this.phase = 'player_input';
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
        life: 1.05, max: 1.05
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
    var fakeActor = { side: 'hero', cls: hA.cls, atk: baseAtk, crit: Math.max(hA.crit, hB.crit) + 35, relic: hA.relic, statuses: hA.statuses || [] };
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
    if (sSide === 'hero' && (nowT - (this._lastHeroCutInT || -99)) < 3.4) {
      return;
    }
    var txtKey = sSide + ':' + String(text || '').trim().toUpperCase();
    if (!this._cutInHistory) this._cutInHistory = {};
    if (sSide === 'hero' && this._cutInHistory[txtKey] !== undefined && (nowT - this._cutInHistory[txtKey]) < 12.0) {
      return;
    }
    if (sSide === 'hero') {
      this._lastHeroCutInT = nowT;
      this._cutInHistory[txtKey] = nowT;
    }
    this.speedLinesT = Math.max(this.speedLinesT, 0.44);
    this.speedLinesCol = col || '#ffd826';
    this.cutIn = { asset: asset, text: text, col: col || '#ffd826', side: sSide, life: 0.44, max: 0.44 };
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
      } else if (bnt.onKill && bnt.onKill.length && Math.random() < 0.85) {
        line = bnt.onKill[Math.floor(Math.random() * bnt.onKill.length)];
      }
    } else if (evType === 'crit') {
      if (Math.random() < 0.60) {
        line = (bnt.onCrit && bnt.onCrit[actor.id]) || (actor.id === 'alchemist' ? sq.alchemist_crit : null);
      }
    }

    if (line) {
      this._banterCd = 3.6;
      this.battleStats.banterCount = (this.battleStats.banterCount || 0) + 1;
      this.spawnSpeech(speaker, line, col);
    }
  },

  spawnComicWord(x, y, text, col) {
    if (this.comicWords.length >= 1) this.comicWords.shift();
    var nx = Math.max(90, Math.min(this.w - 90, x));
    var ny = Math.max(54, Math.min(this.h - 48, y));
    for (var i = 0; i < this.comicWords.length; i++) {
      var cw0 = this.comicWords[i];
      if (Math.abs(cw0.x - nx) < 155 && Math.abs(cw0.y - ny) < 46) {
        ny = (cw0.y > 96) ? (cw0.y - 46) : (cw0.y + 46);
      }
    }
    this.comicWords.push({ x: nx, y: ny, text: text, col: col, life: 0.68, max: 0.68, rot: (Math.random() - 0.5) * 0.10 });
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

      // Left Forged Obsidian-Ember half
      var gL = ctx.createLinearGradient(0, -bandH * 0.5, w * 0.55, bandH * 0.5);
      gL.addColorStop(0, '#160906');
      gL.addColorStop(0.55, '#3b1509');
      gL.addColorStop(1, dc.colA || '#ff6e1c');
      ctx.fillStyle = gL;
      ctx.beginPath();
      ctx.moveTo(-40, -bandH * 0.5);
      ctx.lineTo(w * 0.53, -bandH * 0.5);
      ctx.lineTo(w * 0.47, bandH * 0.5);
      ctx.lineTo(-40, bandH * 0.5);
      ctx.closePath();
      ctx.fill();

      // Right Forged Obsidian-Gold half
      var gR = ctx.createLinearGradient(w * 0.45, -bandH * 0.5, w, bandH * 0.5);
      gR.addColorStop(0, dc.colB || '#ffd826');
      gR.addColorStop(0.48, '#361a09');
      gR.addColorStop(1, '#120806');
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

      // Forged Obsidian Center Title Plaque
      var plW = Math.min(w * 0.52, 430);
      var plX = (w - plW) * 0.5;
      self.roundRect(ctx, plX, -26, plW, 52, 8);
      var plG = ctx.createLinearGradient(0, -26, 0, 26);
      plG.addColorStop(0, '#24120c');
      plG.addColorStop(1, '#100705');
      ctx.fillStyle = plG; ctx.fill();
      ctx.lineWidth = 2.6; ctx.strokeStyle = '#f2b83e'; ctx.stroke();

      ctx.font = 'italic 900 10.5px "FCNarrow", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffbe48';
      ctx.fillText('ДУЭТ-УЛЬТА  •  ' + dc.nameA + ' + ' + dc.nameB, w * 0.5, -12);

      ctx.font = 'italic 900 21px "FCSerif", Georgia, serif';
      ctx.lineWidth = 4.5; ctx.strokeStyle = '#090403';
      ctx.strokeText(dc.title, w * 0.5, 10);
      ctx.fillStyle = '#fff3cf';
      ctx.fillText(dc.title, w * 0.5, 10);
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
      var slideIn = frac < 0.20 ? (frac / 0.20) : (frac > 0.78 ? ((1 - frac) / 0.22) : 1);
      var isEnSide = (ci.side === 'enemy');
      var cy = h * 0.22;
      ctx.save();
      ctx.globalAlpha = Math.min(1, slideIn * 1.15);
      ctx.translate(0, cy);
      ctx.transform(1, isEnSide ? 0.065 : -0.065, 0, 1, 0, 0);
      var cutKey = 'cutin_' + ci.asset;
      if (self.imgs && !self.imgs[cutKey] && ci.asset && ci.asset.indexOf('hero_') === 0) {
        cutKey = 'cutin_' + ci.asset.replace(/^hero_/, 'boss_');
      }
      var cutBanner = self.imgs && self.imgs[cutKey];
      var hasCutBanner = Boolean(cutBanner && cutBanner.complete && cutBanner.naturalWidth > 0);
      var px0 = isEnSide ? Math.round(w - w * 0.22 * slideIn) : Math.round(w * 0.22 * slideIn);
      var bandG = ctx.createLinearGradient(0, -44, 0, 44);
      bandG.addColorStop(0, '#140a07');
      bandG.addColorStop(0.5, '#2b140c');
      bandG.addColorStop(1, '#100705');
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
        var txFade = ctx.createLinearGradient(isEnSide ? 0 : w, 0, isEnSide ? w * 0.72 : w * 0.28, 0);
        txFade.addColorStop(0, 'rgba(8,4,6,0.78)');
        txFade.addColorStop(0.55, 'rgba(10,5,8,0.34)');
        txFade.addColorStop(1, 'rgba(10,5,8,0.08)');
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
      ctx.fillStyle = ci.col;
      ctx.fillRect(-24, -40, w + 48, 4.0);
      ctx.fillRect(-24, 36, w + 48, 4.0);
      ctx.fillStyle = '#fff5cc';
      ctx.fillRect(-24, -36, w + 48, 1.4);
      ctx.fillRect(-24, 34.6, w + 48, 1.4);
      ctx.fillStyle = 'rgba(255,244,206,0.30)';
      for (var sl = 0; sl < 10; sl++) {
        var sy = -33 + sl * 7.2;
        var dirS = isEnSide ? -1 : 1;
        var lx = (((self.t * 720 * dirS + sl * 140) % (w + 220)) + (w + 220)) % (w + 220) - 140;
        ctx.fillRect(lx, sy, 138, sl % 2 === 0 ? 3.2 : 1.6);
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
        if (burstP < 0.26) {
          ctx.fillStyle = 'rgba(255, 245, 220, ' + ((1 - burstP / 0.26) * 0.72).toFixed(3) + ')';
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
          ctx.fillStyle = bCol;
          ctx.fillRect(-24, -46, w + 48, 4.5);
          ctx.fillRect(-24, 41.5, w + 48, 4.5);
          ctx.fillStyle = '#fff5cc';
          ctx.fillRect(-24, -41.5, w + 48, 1.5);
          ctx.fillRect(-24, 40, w + 48, 1.5);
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
        var g2 = ctx.createLinearGradient(0, np2Y, w * 0.74, np2Y);
        g2.addColorStop(0, 'rgba(18, 6, 8, 0.95)');
        g2.addColorStop(0.75, 'rgba(54, 14, 16, 0.86)');
        g2.addColorStop(1, 'rgba(18, 6, 8, 0)');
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
      ctx.fillStyle = '#090504';
      ctx.fillRect(0, 0, w, barSz);
      ctx.fillRect(0, h - barSz, w, barSz);
      ctx.fillStyle = 'rgba(224, 164, 43, 0.82)';
      ctx.fillRect(0, barSz, w, 1.8);
      ctx.fillRect(0, h - barSz - 1.8, w, 1.8);
      // v14.6: Diagonal Anime VS Clash Strip (Leader Hero Eyes vs Boss Eyes!)
      var vsStart = 0.14, vsEnd = Math.max(0.55, bi.dur - 0.18);
      if (bi.t >= vsStart && bi.t <= vsEnd && bi.boss) {
        var vsP = (bi.t - vsStart) / Math.max(0.1, vsEnd - vsStart);
        var vsIn = Math.min(1, vsP / 0.20);
        var vsOut = vsP > 0.78 ? Math.max(0, (1 - vsP) / 0.22) : 1;
        var vsA = Math.min(vsIn, vsOut);
        var leadH = (self.heroes && self.heroes.find(function(hh) { return hh && hh.alive; })) || (self.heroes && self.heroes[0]);
        var hKey = leadH ? ('cutin_' + leadH.asset) : '';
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
          // Central VS Clash Emblem
          var vsPop = vsIn < 1 ? (1.45 - vsIn * 0.45) : (1.0 + Math.sin(self.t * 18) * 0.04);
          ctx.save();
          ctx.translate(seamX, bandMidY);
          ctx.scale(vsPop, vsPop);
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
          ctx.restore();
          ctx.restore();
        }
      }
      if (bi.t >= 0.20) {
        var npA = Math.min(1, (bi.t - 0.20) / 0.18) * fOut;
        var npY = h - barSz - 36;
        ctx.globalAlpha = npA;
        var npG = ctx.createLinearGradient(0, npY, w * 0.65, npY);
        npG.addColorStop(0, 'rgba(18, 9, 7, 0.94)');
        npG.addColorStop(0.75, 'rgba(42, 16, 10, 0.88)');
        npG.addColorStop(1, 'rgba(18, 9, 7, 0)');
        ctx.fillStyle = npG;
        ctx.fillRect(0, npY - 22, w * 0.68, 44);
        ctx.fillStyle = '#f0b636';
        ctx.fillRect(0, npY - 22, w * 0.56, 2);
        ctx.fillRect(0, npY + 20, w * 0.56, 2);
        ctx.font = 'italic 900 21px "FCSerif", Georgia, serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 5; ctx.strokeStyle = '#090504';
        ctx.strokeText(bi.boss.name, 22, npY - 5);
        ctx.fillStyle = '#ffe866';
        ctx.fillText(bi.boss.name, 22, npY - 5);
        ctx.font = '800 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#f2cfa0';
        ctx.fillText('БОСС-КОЛОСС • ПРОБЕЙ ЗОЛОТЫЕ ЩИТЫ СТОЙКОСТИ', 22, npY + 11);
      }
      ctx.restore();
    }

    // v16.13 Hades / Persona 5 Live Sliding Portrait Banter Card (HD port_* portrait + Forged Obsidian Toast!)
    if (this.speech && this.speech.unit && this.bannerT <= 0.05 && !this.duoCutIn && !this.cutIn && !this.bossIntro && !this.parryRing && !this.timedRing && !this.comicWords.length) {
      var sp = this.speech;
      var su = sp.unit;
      var age = Math.max(0, sp.max - sp.life);
      var enter = Math.min(1, age / 0.16);
      var easeIn = 1 - Math.pow(1 - enter, 3);
      var spA = sp.life > 0.30 ? enter : Math.max(0, sp.life / 0.30);
      var isHero = (su.side === 'hero');
      var accent = sp.col || (isHero ? '#ffd84a' : '#ff4d66');
      // Resolve HD portrait from STORY_PORTRAIT_MAP (lazy-cache in this.imgs if needed)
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
      ctx.font = '700 11px "FCNarrow", sans-serif';
      var rawTxtW = ctx.measureText(sp.text).width;
      var cardW = Math.min(isHero ? 304 : 292, Math.max(176, rawTxtW + 66));
      var cardH = 40;
      var slideOff = (1 - easeIn) * (isHero ? -36 : 36);
      // v16.16: Place Boss banter in open center-left sky (zero collision with Boss Intent Pill & HP bar on right!)
      var styleClearX = ((this.stylePts || 0) > 0 || (this.styleFeed && this.styleFeed.length)) ? 174 : 16;
      var bossSafeX = Math.max(styleClearX, Math.min(w * 0.56 - cardW, w - cardW - 236));
      var cx0 = isHero ? (styleClearX + slideOff) : (bossSafeX + slideOff);
      var cy0 = isHero ? 56 : 50;
      this._lastSpeechRect = { left: cx0, right: cx0 + cardW, top: cy0, bottom: cy0 + cardH, w: w };
      // Drop shadow + Forged Obsidian-Gold Panel
      self.roundRect(ctx, cx0 + 2, cy0 + 3, cardW, cardH, 10);
      ctx.fillStyle = 'rgba(6, 3, 5, 0.72)'; ctx.fill();
      var bgGrad = ctx.createLinearGradient(cx0, cy0, cx0 + cardW, cy0 + cardH);
      bgGrad.addColorStop(0, isHero ? 'rgba(20, 12, 8, 0.95)' : 'rgba(28, 8, 14, 0.95)');
      bgGrad.addColorStop(1, 'rgba(11, 7, 10, 0.94)');
      self.roundRect(ctx, cx0, cy0, cardW, cardH, 10);
      ctx.fillStyle = bgGrad; ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2.0; ctx.stroke();
      // Portrait Frame (left for Hero, right for Boss/Enemy)
      var pSz = 32;
      var px = isHero ? (cx0 + 5) : (cx0 + cardW - pSz - 5);
      var py = cy0 + 4;
      ctx.save();
      self.roundRect(ctx, px, py, pSz, pSz, 7);
      ctx.fillStyle = '#140b08'; ctx.fill();
      ctx.clip();
      if (pImg && pImg.complete && pImg.naturalWidth > 0) {
        var iw = pImg.naturalWidth, ih = pImg.naturalHeight;
        var sc = Math.max(pSz / iw, pSz / ih);
        var dw = iw * sc, dh = ih * sc;
        ctx.drawImage(pImg, px + (pSz - dw) * 0.5, py + Math.min(0, (pSz - dh) * 0.14), dw, dh);
      }
      ctx.restore();
      self.roundRect(ctx, px, py, pSz, pSz, 7);
      ctx.strokeStyle = accent; ctx.lineWidth = 1.6; ctx.stroke();
      // Speaker Name Header + Dialogue Line
      var txL = isHero ? (cx0 + pSz + 12) : (cx0 + 10);
      var txMaxW = cardW - pSz - 22;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = 'italic 900 10px "FCSerif", Georgia, serif';
      ctx.fillStyle = accent;
      ctx.fillText((su.name || '').toUpperCase(), txL, cy0 + 12, txMaxW);
      ctx.font = '700 10.5px "FCNarrow", sans-serif';
      ctx.fillStyle = '#fff3d6';
      ctx.fillText(sp.text, txL, cy0 + 28, txMaxW);
      ctx.restore();
    }

        // v5.3 Forged Obsidian-Gold Stage Ribbon (Zero shadowBlur, respects Boss Crown Bar!)
    if (this.bannerT > 0 && this.bannerText) {
      var by = 24;
      var bw = Math.min(260, w * 0.34);
      var bx = (w - bw) * 0.5;
      ctx.save();
      ctx.globalAlpha = Math.min(0.95, this.bannerT * 2.5);
      var bgG = ctx.createLinearGradient(bx, by, bx + bw, by);
      bgG.addColorStop(0, 'rgba(16, 10, 8, 0)');
      bgG.addColorStop(0.18, 'rgba(22, 13, 9, 0.92)');
      bgG.addColorStop(0.82, 'rgba(22, 13, 9, 0.92)');
      bgG.addColorStop(1, 'rgba(16, 10, 8, 0)');
      ctx.fillStyle = bgG;
      ctx.fillRect(bx, by - 12, bw, 24);
      var lnG = ctx.createLinearGradient(bx, by, bx + bw, by);
      lnG.addColorStop(0, 'rgba(224,164,43,0)');
      lnG.addColorStop(0.24, this.bannerCol);
      lnG.addColorStop(0.76, this.bannerCol);
      lnG.addColorStop(1, 'rgba(224,164,43,0)');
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

    // SEAMLESS EXIT FLASH AFTER ANIME VIDEO-ULTIMATE (Melts explosion into live arena!)
    if (this.duoExitFlash > 0 && !this.duoCine) {
      ctx.save();
      var ef = this.duoExitFlash;
      var rg = ctx.createRadialGradient(w * 0.62, h * 0.50, 12, w * 0.62, h * 0.50, w * 0.72);
      var isPrExit = (this._lastDuoAsset === 'ult_duo_prime');
      rg.addColorStop(0, 'rgba(255, 252, 238, ' + Math.min(0.95, ef * 1.15).toFixed(3) + ')');
      rg.addColorStop(0.45, isPrExit ? ('rgba(72, 234, 255, ' + (ef * 0.74).toFixed(3) + ')') : ('rgba(255, 196, 64, ' + (ef * 0.72).toFixed(3) + ')'));
      rg.addColorStop(1, isPrExit ? ('rgba(255, 206, 56, ' + (ef * 0.34).toFixed(3) + ')') : ('rgba(255, 92, 18, ' + (ef * 0.28).toFixed(3) + ')'));
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Phase 3 (v11.3): FULL-SCREEN 16:9 WIDESCREEN FLIPBOOK RENDERER WITH SUB-FRAME CROSS-DISSOLVE SMOOTHING!
    // v15.1 (Stage 7): Dual Eye-Clash Cinema Renderer (Vanguard real AI eye-cutins colliding!)
    if (this.phase === 'duo_eye_clash' && this.eyeClash) {
      var ec = this.eyeClash;
      var ep = Math.min(1, ec.t / ec.dur);
      var enter = Math.min(1, ep / 0.22);
      var ease = 1 - Math.pow(1 - enter, 3);
      var exitA = ep > 0.86 ? Math.max(0, 1 - (ep - 0.86) / 0.14) : 1;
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
      var gTop = ctx.createLinearGradient(0, bandTop, w, midY);
      gTop.addColorStop(0, '#120706'); gTop.addColorStop(1, colA);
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
      var gBot = ctx.createLinearGradient(0, midY, w, bandBot);
      gBot.addColorStop(0, colB); gBot.addColorStop(1, '#080c18');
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

      // Center Duo Ultimate Title plate
      var tScale = ep < 0.25 ? (1.55 - 0.55 * ease) : 1.0;
      ctx.save();
      ctx.translate(w * 0.5, midY);
      ctx.scale(tScale, tScale);
      ctx.font = 'italic 900 ' + Math.round(Math.max(20, Math.min(34, h * 0.088))) + 'px "FCSerif",Georgia,serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#08040b';
      ctx.strokeText(ec.duo.name, 0, 0);
      ctx.fillStyle = '#fff5cc';
      ctx.fillText(ec.duo.name, 0, 0);
      ctx.restore();
      ctx.restore();
    }

    if (this.phase === 'duo_cinematic' && this.duoCine) {
      var dc = this.duoCine;
      var fb = dc.fb;
      var img = this.imgs[fb.asset];
      if (img && img.complete && img.naturalWidth > 0) {
        var rawF = dc.t * fb.fps;
        var fIdx = Math.min(fb.frames - 1, Math.floor(rawF));
        var nextIdx = Math.min(fb.frames - 1, fIdx + 1);
        var subF = rawF - Math.floor(rawF);
        // Smooth sub-frame cross-dissolve in the final 32% of each frame for silky anime playback
        var blendNext = (nextIdx > fIdx && subF > 0.68) ? ((subF - 0.68) / 0.32) : 0;
        var col = fIdx % fb.cols;
        var row = Math.floor(fIdx / fb.cols);
        var sx = col * fb.fw;
        var sy = row * fb.fh;
        var nx = (nextIdx % fb.cols) * fb.fw;
        var ny = Math.floor(nextIdx / fb.cols) * fb.fh;

        var fbAr = fb.fw / Math.max(1, fb.fh);
        var prog = Math.min(1, dc.t / Math.max(0.01, dc.dur));
        var impactPunch = (fIdx === fb.impactFrame) ? (Math.sin(subF * Math.PI) * 0.045) : 0;
        var zoomF = 1.0 + prog * 0.075 + impactPunch;
        var shX = 0, shY = 0;
        var postFrames = Math.max(2, fb.frames - fb.impactFrame);
        if (fIdx >= fb.impactFrame) {
          var exShake = Math.max(0, (1 - (fIdx - fb.impactFrame) / postFrames)) * 9;
          shX = (Math.random() - 0.5) * exShake * 2;
          shY = (Math.random() - 0.5) * exShake * 2;
        }

        ctx.save();
        ctx.fillStyle = '#07030e';
        ctx.fillRect(0, 0, w, h);
        if (fbAr < 1.35) {
          var bgSc = Math.max(w / fb.fw, h / fb.fh) * (zoomF * 1.08);
          var bw = fb.fw * bgSc, bh = fb.fh * bgSc;
          ctx.save();
          ctx.globalAlpha = 0.34;
          ctx.drawImage(img, sx, sy, fb.fw, fb.fh, (w - bw) * 0.5 + shX * 0.5, (h - bh) * 0.5 + shY * 0.5, bw, bh);
          ctx.restore();
          var fgSc = Math.min(w / fb.fw, (h - 32) / fb.fh) * zoomF;
          var dw = fb.fw * fgSc, dh = fb.fh * fgSc;
          var dx = (w - dw) * 0.5 + shX, dy = (h - dh) * 0.5 + shY;
          ctx.drawImage(img, sx, sy, fb.fw, fb.fh, dx, dy, dw, dh);
          if (blendNext > 0.01) {
            ctx.save();
            ctx.globalAlpha = blendNext * 0.65;
            ctx.drawImage(img, nx, ny, fb.fw, fb.fh, dx, dy, dw, dh);
            ctx.restore();
          }
          ctx.strokeStyle = (dc.duo && dc.duo.colA) ? dc.duo.colA : 'rgba(255,206,72,0.8)';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(dx, Math.max(15, dy), dw, Math.min(h - 30, dh));
        } else {
          // 16:9 edge-to-edge full-bleed widescreen cover with 1px safety inset to avoid any atlas bleed
          var scale = Math.max(w / fb.fw, h / fb.fh) * zoomF;
          var dw = fb.fw * scale, dh = fb.fh * scale;
          var dx = (w - dw) * 0.5 + shX, dy = (h - dh) * 0.5 + shY;
          var insX = Math.min(1.5, fb.fw * 0.004), insY = Math.min(1.5, fb.fh * 0.004);
          // v16.8: Pure 100% HD Procedural Storm Backdrop (zero 320x180 blurry flipbook ghost!)
        }
        var colA = (dc.duo && dc.duo.colA) ? dc.duo.colA : '#ff9426';
        var colB = (dc.duo && dc.duo.colB) ? dc.duo.colB : '#38e8ff';
        // v16.9 Epic Seven HD Duo Backdrop: live darkened arena + dramatic clash wedges + concentric shockwave rings!
        var arenaKey = (this.cfg && this.cfg.bg) || 'bg_lava';
        var arenaImg = (this.imgs && (this.imgs[arenaKey] || this.imgs.bg_lava)) || null;
        ctx.fillStyle = '#09040a';
        ctx.fillRect(0, 0, w, h);
        if (arenaImg && arenaImg.complete && arenaImg.naturalWidth > 0) {
          var aSc = Math.max(w / arenaImg.naturalWidth, h / arenaImg.naturalHeight) * (1.12 + prog * 0.10);
          var aw = arenaImg.naturalWidth * aSc, ah = arenaImg.naturalHeight * aSc;
          ctx.save();
          ctx.globalAlpha = 0.38;
          ctx.drawImage(arenaImg, (w - aw) * 0.5 + shX * 0.6, (h - ah) * 0.5 + shY * 0.6, aw, ah);
          ctx.restore();
        }
        var bgSp = ctx.createLinearGradient(0, 0, w, h);
        bgSp.addColorStop(0, 'rgba(20, 7, 5, 0.72)');
        bgSp.addColorStop(0.50, 'rgba(14, 6, 18, 0.52)');
        bgSp.addColorStop(1, 'rgba(9, 6, 18, 0.76)');
        ctx.fillStyle = bgSp;
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.38;
        var glL = this.getGlowStamp(colA, null);
        ctx.drawImage(glL, -w * 0.12, -h * 0.18, w * 0.76, h * 1.36);
        var glR = this.getGlowStamp(colB, null);
        ctx.drawImage(glR, w * 0.36, -h * 0.18, w * 0.76, h * 1.36);
        // Tapered anime speed-wedges converging on clash center
        for (var wd = 0; wd < 20; wd++) {
          var wa = (wd / 20) * Math.PI * 2 + prog * 0.25;
          var wSp = (wd % 2 === 0) ? 0.022 : 0.011;
          ctx.fillStyle = (wd % 2 === 0) ? colA : colB;
          ctx.globalAlpha = (wd % 3 === 0) ? 0.24 : 0.13;
          ctx.beginPath();
          ctx.moveTo(w * 0.5 + Math.cos(wa) * (w * 0.12) + shX, h * 0.5 + Math.sin(wa) * (h * 0.14) + shY);
          ctx.lineTo(w * 0.5 + Math.cos(wa - wSp) * (w * 0.78) + shX, h * 0.5 + Math.sin(wa - wSp) * (w * 0.78) + shY);
          ctx.lineTo(w * 0.5 + Math.cos(wa + wSp) * (w * 0.78) + shX, h * 0.5 + Math.sin(wa + wSp) * (w * 0.78) + shY);
          ctx.closePath();
          ctx.fill();
        }
        // Dual shockwave clash rings + sparks
        var ringR1 = h * (0.18 + prog * 0.42);
        var ringR2 = h * (0.11 + prog * 0.28);
        ctx.strokeStyle = '#fff5cc';
        ctx.globalAlpha = Math.max(0.15, 0.78 - prog * 0.45);
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(w * 0.5 + shX, h * 0.5 + shY, ringR1, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = colA;
        ctx.globalAlpha = Math.max(0.18, 0.65 - prog * 0.35);
        ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.arc(w * 0.5 + shX, h * 0.5 + shY, ringR2, 0, Math.PI * 2); ctx.stroke();
        for (var em = 0; em < 28; em++) {
          var ea = (em / 28) * Math.PI * 2 + prog * 0.55;
          var er0 = w * (0.07 + ((em * 0.17 + prog * 1.45) % 0.44));
          var er1 = er0 + 28 + (em % 4) * 16;
          ctx.strokeStyle = (em % 2 === 0) ? colA : '#fff5cc';
          ctx.globalAlpha = 0.68;
          ctx.lineWidth = (em % 3 === 0) ? 2.8 : 1.5;
          ctx.beginPath();
          ctx.moveTo(w * 0.5 + Math.cos(ea) * er0 + shX, h * 0.5 + Math.sin(ea) * er0 * 0.68 + shY);
          ctx.lineTo(w * 0.5 + Math.cos(ea) * er1 + shX, h * 0.5 + Math.sin(ea) * er1 * 0.68 + shY);
          ctx.stroke();
        }
        ctx.restore();
        var sprA = dc.hA ? (this.getUnitSpriteImg ? this.getUnitSpriteImg(dc.hA, true) : (this.imgs[dc.hA.asset + '_atk'] || this.imgs[dc.hA.asset])) : null;
        var sprB = dc.hB ? (this.getUnitSpriteImg ? this.getUnitSpriteImg(dc.hB, true) : (this.imgs[dc.hB.asset + '_atk'] || this.imgs[dc.hB.asset])) : null;
        if (dc.hA && dc.hA.skinCol) colA = dc.hA.skinCol;
        if (dc.hB && dc.hB.skinCol) colB = dc.hB.skinCol;
        var clashProg = Math.min(1, dc.t / Math.max(0.18, (fb.impactFrame / fb.fps)));
        var clashEase = 1 - Math.pow(1 - clashProg, 3);
        var postRecoil = (fIdx >= fb.impactFrame) ? Math.sin(Math.min(1, (fIdx - fb.impactFrame) / Math.max(2, postFrames)) * Math.PI) * 18 : 0;
        var dvg = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.16, w * 0.5, h * 0.5, w * 0.65);
        dvg.addColorStop(0, 'rgba(8,4,14,0.0)');
        dvg.addColorStop(1, 'rgba(8,4,14,0.74)');
        ctx.fillStyle = dvg;
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var sl = 0; sl < 18; sl++) {
          var sa = (Math.PI * 2 * sl) / 18 + prog * 0.35;
          ctx.strokeStyle = (sl % 2 === 0) ? colA : colB;
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = (sl % 3 === 0) ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.moveTo(w * 0.5 + Math.cos(sa) * (w * 0.16), h * 0.5 + Math.sin(sa) * (h * 0.16));
          ctx.lineTo(w * 0.5 + Math.cos(sa) * (w * 0.72), h * 0.5 + Math.sin(sa) * (h * 0.72));
          ctx.stroke();
        }
        ctx.restore();
        var hDrawH = Math.round(h * (0.72 + clashEase * 0.06));
        if (sprA && sprA.complete && sprA.naturalWidth > 0) {
          var aW = Math.round(hDrawH * (sprA.naturalWidth / sprA.naturalHeight));
          var ax = (-aW * 0.5) + (w * 0.05 + aW * 0.5) * clashEase - postRecoil + shX;
          var ay = h * 0.52 - hDrawH * 0.5 + shY;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          var gA = this.getGlowStamp(colA, '#ffffff');
          ctx.globalAlpha = 0.52;
          ctx.drawImage(gA, ax - aW * 0.16, ay - hDrawH * 0.10, aW * 1.32, hDrawH * 1.20);
          ctx.restore();
          ctx.drawImage(sprA, ax, ay, aW, hDrawH);
        }
        if (sprB && sprB.complete && sprB.naturalWidth > 0) {
          var bW = Math.round(hDrawH * (sprB.naturalWidth / sprB.naturalHeight));
          var bx = (w + bW * 0.5) - (w * 0.05 + bW * 0.5) * clashEase + postRecoil + shX;
          var by = h * 0.52 - hDrawH * 0.5 + shY;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          var gB = this.getGlowStamp(colB, '#ffffff');
          ctx.globalAlpha = 0.52;
          ctx.drawImage(gB, bx - bW * 1.16, by - hDrawH * 0.10, bW * 1.32, hDrawH * 1.20);
          ctx.restore();
          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(-1, 1);
          ctx.drawImage(sprB, 0, 0, bW, hDrawH);
          ctx.restore();
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var coreR = Math.round(h * (fIdx >= fb.impactFrame ? 0.52 : (0.18 + clashEase * 0.22)));
        var cSt = this.getGlowStamp('#ffffff', colA);
        ctx.globalAlpha = fIdx >= fb.impactFrame ? 0.92 : (0.45 + clashEase * 0.35);
        ctx.drawImage(cSt, w * 0.5 - coreR + shX, h * 0.5 - coreR + shY, coreR * 2, coreR * 2);
        ctx.restore();

        if (fIdx >= fb.impactFrame) {
          var ip = Math.min(1, (fIdx - fb.impactFrame + 1) / Math.max(3, postFrames));
          this.drawVfxCell16(ctx, 2, 0, w * 0.52, h * 0.50, Math.max(w, h) * (0.46 + ip * 0.54), ip * 1.1, (1 - ip * 0.65) * 0.78, 1);
          this.drawVfxCell16(ctx, this.vfxCellForColor(dc.duo && dc.duo.colA), 2, w * 0.50, h * 0.50, Math.max(w, h) * (0.50 + ip * 0.42), -0.35 + ip * 0.8, (1 - ip * 0.72) * 0.68, 1);
        }

        // Cinema letterbox bars with duo-matched molten hairline
        ctx.fillStyle = '#07030e';
        ctx.fillRect(0, 0, w, 14);
        ctx.fillRect(0, h - 14, w, 14);
        ctx.fillStyle = (dc.duo && dc.duo.colA) ? dc.duo.colA : 'rgba(255, 206, 72, 0.78)';
        ctx.fillRect(0, 14, w, 1.8);
        ctx.fillRect(0, h - 15.8, w, 1.8);

        // Entry burst flash (0.00 -> 0.14s)
        if (dc.t < 0.14) {
          var ea = 1 - (dc.t / 0.14);
          ctx.fillStyle = 'rgba(255, 228, 128, ' + (ea * 0.72).toFixed(3) + ')';
          ctx.fillRect(0, 0, w, h);
        }

        // Climax white-gold transition ramp (final 20% of playback -> merges invisibly into duoExitFlash!)
        var climaxStart = Math.max(fb.impactFrame + 1, Math.floor(fb.frames * 0.80));
        if (fIdx >= climaxStart) {
          var cf = Math.min(1, (dc.t - (climaxStart / fb.fps)) / Math.max(0.12, (fb.frames - climaxStart) / fb.fps));
          var cg = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.65);
          cg.addColorStop(0, 'rgba(255, 253, 240, ' + (cf * 0.96).toFixed(3) + ')');
          cg.addColorStop(0.55, 'rgba(255, 208, 84, ' + (cf * 0.72).toFixed(3) + ')');
          cg.addColorStop(1, 'rgba(255, 112, 24, ' + (cf * 0.35).toFixed(3) + ')');
          ctx.fillStyle = cg;
          ctx.fillRect(0, 0, w, h);
        }

        // Sleek floating title ribbon (top-left) + skip hint (bottom-right)
        if (dc.t > 0.12 && fIdx < fb.frames - 2) {
          ctx.font = 'italic 900 14px "FCSerif", Georgia, serif';
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8, 4, 14, 0.92)';
          ctx.strokeText('ДУЭТ • ' + dc.duo.name, 16, 30);
          ctx.fillStyle = '#ffe866';
          ctx.fillText('ДУЭТ • ' + dc.duo.name, 16, 30);

          ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillStyle = 'rgba(255, 240, 200, 0.75)';
          ctx.fillText('ТАП — ПРОПУСК ▸', w - 14, h - 25);
        }
        ctx.restore();
      }
    }
  }
});
