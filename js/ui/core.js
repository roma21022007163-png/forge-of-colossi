// === js/ui/core.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
  curScreen: 'modes',

  // modes | chapters | episodes | daily | arena | challenges | roster | hero | base | shop | quests | battle
  curChIdx: 0,

  curEpIdx: 0,

  curHard: false,

  curHeroId: 'bastion',

  rosterSelId: null,

  showHdStats: false,

  curSkillIdx: 0,

  baseSelBld: null,

  baseSmeltOpen: false,

  baseOrderOpen: false,

  pendingMatch: null,

  toastTimer: null,

  showToast(msg, col) {
    var el = document.getElementById('comic-toast');
    if (!el) return;
    el.textContent = msg;
    el.style.borderColor = col || '#ffd826';
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(function() { el.classList.remove('show'); }, 2200);
  },

  _lastTapX: null,
  _lastTapY: null,
  _tapBound: false,
  _prevTopRes: null,
  _pendingTopFly: null,
  _topRollRafs: {},
  _lootPool: [],
  _lootRaf: null,
  _lootLastTs: 0,

  bindGlobalTapTracker() {
    if (this._tapBound || typeof document === 'undefined') return;
    this._tapBound = true;
    var self = this;
    var track = function(ev) {
      if (ev && typeof ev.clientX === 'number' && ev.clientX > 0) {
        self._lastTapX = ev.clientX;
        self._lastTapY = ev.clientY;
      }
    };
    document.addEventListener('pointerdown', track, { passive: true });
    document.addEventListener('click', track, { passive: true });
  },

  clearResourceFly() {
    this._lootPool = [];
    if (this._lootRaf) {
      cancelAnimationFrame(this._lootRaf);
      this._lootRaf = null;
    }
    var cvs = document.getElementById('fcl-loot-fx-canvas');
    if (cvs) {
      var ctx = cvs.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, cvs.width, cvs.height);
    }
  },

  pulseTopPill(kind) {
    var idMap = { gold: 'top-gold', sparks: 'top-sparks', seals: 'top-seals' };
    var numEl = document.getElementById(idMap[kind] || 'top-gold');
    if (!numEl) return;
    var pill = numEl.closest ? numEl.closest('.res-pill') : numEl.parentNode;
    if (!pill) return;
    pill.classList.remove('is-res-pop');
    void pill.offsetWidth;
    pill.classList.add('is-res-pop');
    clearTimeout(pill._popT);
    pill._popT = setTimeout(function() { pill.classList.remove('is-res-pop'); }, 260);
  },

  animateTopCounter(kind, fromVal, toVal) {
    var idMap = { gold: 'top-gold', sparks: 'top-sparks', seals: 'top-seals' };
    var el = document.getElementById(idMap[kind]);
    if (!el) return;
    if (this._topRollRafs[kind]) {
      cancelAnimationFrame(this._topRollRafs[kind]);
      this._topRollRafs[kind] = null;
    }
    if (typeof fromVal !== 'number' || fromVal === toVal || Math.abs(toVal - fromVal) < 2) {
      el.textContent = String(toVal);
      return;
    }
    var startTs = performance.now();
    var dur = Math.min(520, Math.max(220, Math.abs(toVal - fromVal) * 0.6));
    var self = this;
    function step(ts) {
      var p = Math.min(1, (ts - startTs) / dur);
      var ease = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(fromVal + (toVal - fromVal) * ease));
      if (p < 1) {
        self._topRollRafs[kind] = requestAnimationFrame(step);
      } else {
        el.textContent = String(toVal);
        self._topRollRafs[kind] = null;
      }
    }
    this._topRollRafs[kind] = requestAnimationFrame(step);
  },

  spawnResourceFly(kind, count, originX, originY) {
    if (this.curScreen === 'battle') return;
    var cvs = document.getElementById('fcl-loot-fx-canvas');
    if (!cvs) return;
    var idMap = { gold: 'top-gold', sparks: 'top-sparks', seals: 'top-seals' };
    var colMap = {
      gold:   { c1: '#ffe678', c2: '#e8961c', glow: 'rgba(255, 208, 64, 0.72)' },
      sparks: { c1: '#86ffaa', c2: '#28c864', glow: 'rgba(84, 255, 140, 0.70)' },
      seals:  { c1: '#84f4ff', c2: '#249ee8', glow: 'rgba(76, 232, 255, 0.70)' }
    };
    var tgtEl = document.getElementById(idMap[kind] || 'top-gold');
    if (!tgtEl) return;
    var rect = tgtEl.getBoundingClientRect ? tgtEl.getBoundingClientRect() : null;
    var vw = window.innerWidth || 960;
    var vh = window.innerHeight || 432;
    var tx = (rect && rect.width > 0) ? (rect.left + rect.width * 0.5) : (vw * 0.55);
    var ty = (rect && rect.height > 0) ? (rect.top + rect.height * 0.5) : 22;
    var ox = (typeof originX === 'number' && originX > 0) ? originX : (this._lastTapX || vw * 0.5);
    var oy = (typeof originY === 'number' && originY > 0) ? originY : (this._lastTapY || vh * 0.62);

    if (!this._resAtlasImg && typeof Image !== 'undefined') {
      var rImg = new Image();
      rImg.src = 'assets/ui/atlases/fcl_atl_res1.webp';
      this._resAtlasImg = rImg;
    }
    var n = Math.max(2, Math.min(5, Math.round((count || 5) * 0.7)));
    var pal = colMap[kind] || colMap.gold;
    var colIdx = kind === 'sparks' ? 1 : (kind === 'seals' ? 2 : 0);
    var cap = 16;
    for (var i = 0; i < n; i++) {
      if (this._lootPool.length >= cap) this._lootPool.shift();
      var spreadX = (Math.random() - 0.5) * 34;
      var spreadY = (Math.random() - 0.5) * 22;
      var sx = ox + spreadX;
      var sy = oy + spreadY;
      var cx = (sx + tx) * 0.5 + (Math.random() - 0.5) * 90;
      var cy = Math.min(sy, ty) - 36 - Math.random() * 48;
      this._lootPool.push({
        kind: kind, colIdx: colIdx,
        sx: sx, sy: sy, cx: cx, cy: cy, tx: tx, ty: ty,
        t: -(i * 0.055),
        dur: 0.42 + Math.random() * 0.14,
        r: 7.5 + Math.random() * 1.6,
        spin: (Math.random() - 0.5) * 3.2,
        c1: pal.c1, c2: pal.c2, glow: pal.glow
      });
    }
    if (!this._lootRaf) {
      this._lootLastTs = performance.now();
      this._runLootFlyLoop();
    }
  },

  _runLootFlyLoop() {
    var self = this;
    var cvs = document.getElementById('fcl-loot-fx-canvas');
    if (!cvs) { this._lootRaf = null; return; }
    var ctx = cvs.getContext('2d');
    if (!ctx) { this._lootRaf = null; return; }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    function tick(ts) {
      if (!self._lootPool.length || self.curScreen === 'battle') {
        self.clearResourceFly();
        return;
      }
      var dt = Math.min(0.05, Math.max(0.001, (ts - self._lootLastTs) / 1000));
      self._lootLastTs = ts;
      var w = window.innerWidth || 960;
      var h = window.innerHeight || 432;
      var tw = Math.round(w * dpr), th = Math.round(h * dpr);
      if (cvs.width !== tw || cvs.height !== th) {
        cvs.width = tw; cvs.height = th;
      }
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var atl = self._resAtlasImg;
      var hasAtl = Boolean(atl && atl.complete && atl.naturalWidth > 0);
      for (var i = self._lootPool.length - 1; i >= 0; i--) {
        var p = self._lootPool[i];
        p.t += dt;
        if (p.t < 0) continue;
        var u = Math.min(1, p.t / p.dur);
        var e = u < 0.5 ? (2 * u * u) : (1 - Math.pow(-2 * u + 2, 2) * 0.5);
        var inv = 1 - e;
        var x = inv * inv * p.sx + 2 * inv * e * p.cx + e * e * p.tx;
        var y = inv * inv * p.sy + 2 * inv * e * p.cy + e * e * p.ty;
        var sc = (u < 0.18 ? (0.55 + (u / 0.18) * 0.55) : (u > 0.85 ? (1.1 - ((u - 0.85) / 0.15) * 0.35) : 1.0));
        var rad = p.r * sc;

        // Soft ambient coin glow (NO acid straight laser stripes!)
        ctx.save();
        ctx.globalAlpha = 0.42 * (1 - u * 0.35);
        ctx.fillStyle = p.c2;
        ctx.beginPath();
        ctx.arc(x, y, rad * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Real forged resource art medallion from fcl_atl_res1.webp!
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.spin * u);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        if (hasAtl) {
          var cell = atl.naturalWidth / 3;
          var inset = cell * 0.13;
          ctx.drawImage(atl, p.colIdx * cell + inset, inset, cell - inset * 2, cell - inset * 2, -rad, -rad, rad * 2, rad * 2);
        } else {
          ctx.fillStyle = p.c2;
          ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
        }
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = p.c1;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (u >= 1) {
          self._lootPool.splice(i, 1);
          self.pulseTopPill(p.kind);
          if (FCL.AUDIO && FCL.AUDIO.coin && (!self._lastFlyCoinAt || (ts - self._lastFlyCoinAt) > 95)) {
            self._lastFlyCoinAt = ts;
            FCL.AUDIO.coin();
          }
        }
      }
      ctx.restore();
      if (self._lootPool.length) {
        self._lootRaf = requestAnimationFrame(tick);
      } else {
        self.clearResourceFly();
      }
    }
    this._lootRaf = requestAnimationFrame(tick);
  },

  syncTopBar() {
    this.bindGlobalTapTracker();
    var m = FCL.STATE.meta;
    document.getElementById('top-lv').textContent = m.playerLv;
    document.getElementById('top-name').textContent = m.playerName;
    var tEl = document.getElementById('top-title');
    if (tEl) {
      var actB = FCL.STATE.getActiveBanner ? FCL.STATE.getActiveBanner() : null;
      if (actB) {
        tEl.textContent = actB.title; tEl.className = 'tb-title-tag gold';
      } else if (m.stats && m.stats.ch5Clear) {
        if (m.endingChoice === 'exile') { tEl.textContent = 'ВЛАДЫКА НАКОВАЛЬНИ'; tEl.className = 'tb-title-tag cyan'; }
        else { tEl.textContent = 'ХРАНИТЕЛЬ ПЕРВОГО ГОРНА'; tEl.className = 'tb-title-tag gold'; }
      } else if (m.endingChoice === 'forgive') { tEl.textContent = 'ХРАНИТЕЛЬ ПЛАМЕНИ'; tEl.className = 'tb-title-tag gold'; }
      else if (m.endingChoice === 'exile') { tEl.textContent = 'ЖЕЛЕЗНЫЙ СУДЬЯ'; tEl.className = 'tb-title-tag cyan'; }
      else { tEl.textContent = 'ЗАЛ СЛАВЫ ▸'; tEl.className = 'tb-title-tag cyan'; }
    }
    var prevR = this._prevTopRes;
    if (!prevR) {
      document.getElementById('top-gold').textContent = m.gold;
      document.getElementById('top-sparks').textContent = m.sparks;
      document.getElementById('top-seals').textContent = m.seals;
      this._prevTopRes = { gold: m.gold, sparks: m.sparks, seals: m.seals };
    } else {
      var dG = (m.gold || 0) - (prevR.gold || 0);
      var dSp = (m.sparks || 0) - (prevR.sparks || 0);
      var dSe = (m.seals || 0) - (prevR.seals || 0);
      if (this.curScreen === 'battle') {
        if (dG > 0 || dSp > 0 || dSe > 0) {
          if (!this._pendingTopFly) this._pendingTopFly = { gold: 0, sparks: 0, seals: 0, fromGold: prevR.gold, fromSparks: prevR.sparks, fromSeals: prevR.seals };
          if (dG > 0) this._pendingTopFly.gold += dG;
          if (dSp > 0) this._pendingTopFly.sparks += dSp;
          if (dSe > 0) this._pendingTopFly.seals += dSe;
        }
        document.getElementById('top-gold').textContent = m.gold;
        document.getElementById('top-sparks').textContent = m.sparks;
        document.getElementById('top-seals').textContent = m.seals;
      } else {
        var pend = this._pendingTopFly;
        this._pendingTopFly = null;
        var effG = dG + (pend ? pend.gold : 0);
        var effSp = dSp + (pend ? pend.sparks : 0);
        var effSe = dSe + (pend ? pend.seals : 0);
        var fromG = pend ? pend.fromGold : prevR.gold;
        var fromSp = pend ? pend.fromSparks : prevR.sparks;
        var fromSe = pend ? pend.fromSeals : prevR.seals;
        var vw0 = window.innerWidth || 960;
        var vh0 = window.innerHeight || 432;
        if (effG > 0) {
          this.animateTopCounter('gold', fromG, m.gold);
          this.spawnResourceFly('gold', effG >= 400 ? 8 : 5, pend ? vw0 * 0.45 : null, pend ? vh0 * 0.56 : null);
        } else {
          document.getElementById('top-gold').textContent = m.gold;
        }
        if (effSp > 0) {
          this.animateTopCounter('sparks', fromSp, m.sparks);
          this.spawnResourceFly('sparks', effSp >= 300 ? 7 : 4, pend ? vw0 * 0.52 : null, pend ? vh0 * 0.56 : null);
        } else {
          document.getElementById('top-sparks').textContent = m.sparks;
        }
        if (effSe > 0) {
          this.animateTopCounter('seals', fromSe, m.seals);
          this.spawnResourceFly('seals', effSe >= 20 ? 6 : 4, pend ? vw0 * 0.58 : null, pend ? vh0 * 0.56 : null);
        } else {
          document.getElementById('top-seals').textContent = m.seals;
        }
      }
      this._prevTopRes = { gold: m.gold, sparks: m.sparks, seals: m.seals };
    }

    // v18.3.3 Honest Quest & Hall of Fame Sub-Tab Badges (zero phantom 'ЗАДАНИЯ 1'!)
    var readyQ = FCL.STATE.getReadyQuestCount();
    var readyT = FCL.STATE.getReadyTrophyCount ? FCL.STATE.getReadyTrophyCount() : 0;
    var qCnt = readyQ + readyT;
    var onQuestsTab = (this.curScreen === 'quests' || this.curScreen === 'hall');
    var qDot = document.getElementById('nav-badge-quests');
    if (qDot) {
      qDot.textContent = qCnt > 9 ? '9+' : String(qCnt);
      qDot.className = 'bnav-badge is-gold-pill';
      qDot.style.display = (qCnt > 0 && !onQuestsTab) ? 'flex' : 'none';
    }
    var setSubTabBadge = function(btnId, cnt) {
      var btn = document.getElementById(btnId);
      if (!btn) return;
      var bd = btn.querySelector('.subtab-dot');
      if (cnt > 0) {
        if (!bd) {
          bd = document.createElement('i');
          bd.className = 'subtab-dot';
          btn.appendChild(bd);
        }
        bd.textContent = cnt > 9 ? '9+' : String(cnt);
      } else if (bd) {
        bd.remove();
      }
    };
    setSubTabBadge('btn-q-tab-q', readyQ);
    setSubTabBadge('btn-q-tab-hall', readyT);
    setSubTabBadge('btn-hall-tab-q', readyQ);
    setSubTabBadge('btn-hall-tab-hall', readyT);

    var rCnt = FCL.STATE.getReadyRosterCount();
    var onRosterTab = (this.curScreen === 'roster' || this.curScreen === 'hero');
    var rDot = document.getElementById('nav-badge-roster');
    if (rDot) {
      rDot.textContent = '';
      rDot.className = 'bnav-badge is-gold-dot';
      rDot.style.display = (rCnt > 0 && !onRosterTab) ? 'block' : 'none';
    }

    var onBaseTab = (this.curScreen === 'base');
    var bDot = document.getElementById('nav-badge-base');
    if (bDot) {
      var hasTrib = (m.tribute && m.tribute.gold > 0);
      var hasBp = Boolean(m.baseBlueprints && Object.keys(m.baseBlueprints).some(function(k) { return (m.baseBlueprints[k] || 0) > 0; }));
      bDot.textContent = '';
      bDot.className = 'bnav-badge is-gold-dot';
      bDot.style.display = ((hasTrib || hasBp) && !onBaseTab) ? 'block' : 'none';
    }

    var btnSfx = document.getElementById('btn-top-sfx');
    if (btnSfx) { btnSfx.innerHTML = FCL.ICONS.get(FCL.AUDIO.sfxOn ? 'sfx_on' : 'sfx_off', 'ico-xs'); btnSfx.classList.toggle('off', !FCL.AUDIO.sfxOn); }
    var btnBgm = document.getElementById('btn-top-bgm');
    if (btnBgm) { btnBgm.innerHTML = FCL.ICONS.get(FCL.AUDIO.bgmOn ? 'bgm_on' : 'bgm_off', 'ico-xs'); btnBgm.classList.toggle('off', !FCL.AUDIO.bgmOn); }
    this.syncSettingsAudio();
  },

  syncSettingsAudio() {
    var bBgm = document.getElementById('btn-set-bgm');
    if (bBgm) {
      bBgm.innerHTML = FCL.ICONS.get(FCL.AUDIO.bgmOn ? 'bgm_on' : 'bgm_off', 'ico-xs') + '<span>МУЗЫКА: ' + (FCL.AUDIO.bgmOn ? 'ВКЛ' : 'ВЫКЛ') + '</span>';
      bBgm.classList.toggle('off', !FCL.AUDIO.bgmOn);
    }
    var bSfx = document.getElementById('btn-set-sfx');
    if (bSfx) {
      bSfx.innerHTML = FCL.ICONS.get(FCL.AUDIO.sfxOn ? 'sfx_on' : 'sfx_off', 'ico-xs') + '<span>ЗВУКИ: ' + (FCL.AUDIO.sfxOn ? 'ВКЛ' : 'ВЫКЛ') + '</span>';
      bSfx.classList.toggle('off', !FCL.AUDIO.sfxOn);
    }
    var bVib = document.getElementById('btn-set-vib');
    if (bVib && FCL.MOBILE) {
      bVib.textContent = 'ВИБРО: ' + (FCL.MOBILE.hapticsOn ? 'ВКЛ' : 'ВЫКЛ');
      bVib.classList.toggle('off', !FCL.MOBILE.hapticsOn);
    }
    var bCin = document.getElementById('btn-set-cinema');
    if (bCin && FCL.STATE && FCL.STATE.meta) {
      var isFastC = FCL.STATE.meta.cinemaMode === 'fast';
      bCin.textContent = isFastC ? 'КИНО: БЫСТРОЕ' : 'КИНО: ПОЛНОЕ';
      bCin.classList.toggle('off', isFastC);
    }
    var bPfx = document.getElementById('btn-set-postfx');
    if (bPfx && FCL.STATE && FCL.STATE.meta) {
      var pfxOn = FCL.STATE.meta.postFx !== false;
      var pfxFail = Boolean(FCL.POSTFX && FCL.POSTFX.failed);
      bPfx.textContent = pfxFail ? 'ШЕЙДЕРЫ: Н/Д' : (pfxOn ? 'ШЕЙДЕРЫ: ВКЛ' : 'ШЕЙДЕРЫ: ВЫКЛ');
      bPfx.classList.toggle('off', !pfxOn || pfxFail);
    }
    var rBgm = document.getElementById('rng-set-bgm');
    var vBgm = document.getElementById('val-set-bgm');
    var pctBgm = Math.round((typeof FCL.AUDIO.bgmVol === 'number' ? FCL.AUDIO.bgmVol : 0.75) * 100);
    if (rBgm) rBgm.value = String(pctBgm);
    if (vBgm) vBgm.textContent = FCL.AUDIO.bgmOn ? (pctBgm + '%') : '0%';
    var rSfx = document.getElementById('rng-set-sfx');
    var vSfx = document.getElementById('val-set-sfx');
    var pctSfx = Math.round((typeof FCL.AUDIO.sfxVol === 'number' ? FCL.AUDIO.sfxVol : 0.85) * 100);
    if (rSfx) rSfx.value = String(pctSfx);
    if (vSfx) vSfx.textContent = FCL.AUDIO.sfxOn ? (pctSfx + '%') : '0%';
  },

  // v16.4: Hardware Back / Android Gesture Handler (returns true if consumed, false on Modes hub to allow exit)
  handleHardwareBack() {
    var showOv = document.getElementById('hd-showcase-overlay');
    if (showOv) { showOv.remove(); if (FCL.AUDIO) FCL.AUDIO.click(); return true; }

    var openMods = document.querySelectorAll('.comic-modal.open');
    if (openMods && openMods.length) {
      var topMod = openMods[openMods.length - 1];
      if (topMod.id === 'intro-video-modal' && FCL.INTRO && FCL.INTRO.close) {
        if (FCL.AUDIO) FCL.AUDIO.click();
        FCL.INTRO.close();
        return true;
      }
      if (topMod.id === 'prologue-modal') {
        if (FCL.BATTLE && FCL.BATTLE.isDummy) return false;
        if (FCL.STATE && FCL.STATE.meta && !FCL.STATE.meta.prologueDone) return true;
        if (this._prOnBack) return this._prOnBack();
      }
      if (topMod.id === 'forge-strike-modal' && this._tapForgeStrike) {
        this._tapForgeStrike();
        return true;
      }
      if (topMod.id === 'cutscene-modal' && this._csOnBack) {
        return this._csOnBack();
      }
      topMod.classList.remove('open');
      if (topMod.id === 'pack-modal') {
        if (this._clearPackTimers) this._clearPackTimers();
        if (this._packCloseCb) { var pcbB = this._packCloseCb; this._packCloseCb = null; pcbB(); }
      }
      if ((topMod.id === 'inspect-modal' || topMod.id === 'help-modal' || topMod.id === 'settings-modal') && FCL.BATTLE && FCL.BATTLE.active) {
        FCL.BATTLE.paused = false;
        FCL.BATTLE.lastTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      }
      if (topMod.id === 'cards-modal' && this._cardsCloseCb) {
        var cb = this._cardsCloseCb; this._cardsCloseCb = null; cb();
      }
      if (FCL.AUDIO) FCL.AUDIO.click();
      return true;
    }

    if (this.curScreen === 'battle') {
      if (FCL.BATTLE && FCL.BATTLE.stop) FCL.BATTLE.stop();
      this.go('modes');
      return true;
    }
    if (this.curScreen === 'hero') { this.go('roster'); return true; }
    if (this.curScreen === 'episodes') { this.go('chapters'); return true; }
    if (this.curScreen && this.curScreen !== 'modes') { this.go('modes'); return true; }
    return false;
  },

  go(screen) {
    FCL.AUDIO.tab();
    var openMods = document.querySelectorAll('.comic-modal.open');
    for (var mi = 0; mi < openMods.length; mi++) {
      var mEl = openMods[mi];
      if (mEl.id === 'intro-video-modal' && FCL.INTRO && FCL.INTRO.active) {
        FCL.INTRO.close();
        continue;
      }
      if (mEl.id === 'prologue-modal') {
        if (screen !== 'modes' || (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.prologueDone)) {
          if (this._prOnBack) this._prOnBack();
          else mEl.classList.remove('open');
        }
        continue;
      }
      if (mEl.id === 'cutscene-modal') {
        if (this.stopStoryModalFx) this.stopStoryModalFx();
        if (this.stopTypewriter) this.stopTypewriter();
        if (FCL.AUDIO && FCL.AUDIO.stopHistoryDrone) FCL.AUDIO.stopHistoryDrone(0.45);
        this._csOnBack = null;
      }
      if (mEl.id === 'pack-modal' && this._clearPackTimers) {
        this._clearPackTimers();
      }
      mEl.classList.remove('open');
    }
    if (this.curScreen === 'battle' && screen !== 'battle') {
      FCL.BATTLE.stop();
    }
    if (this.stopPrologueFx && screen !== 'modes') { this.stopPrologueFx(); }
    if (this.curScreen === 'base' && screen !== 'base' && this.stopBaseFx) {
      this.stopBaseFx();
    }
    if (this.curScreen === 'modes' && screen !== 'modes' && this.stopModesFx) {
      this.stopModesFx();
    }
    if (this.curScreen === 'hero' && screen !== 'hero' && this.stopHeroFx) {
      this.stopHeroFx();
    }
    if (this.curScreen === 'episodes' && screen !== 'episodes' && this.stopEpisodesFx) {
      this.stopEpisodesFx();
    }
    if (FCL.STATE && FCL.STATE.getUnlockedModes) {
      var ulG = FCL.STATE.getUnlockedModes();
      var lockMsg = {
        daily: 'Откроется после победы в 1-2 (Рудные штольни)!',
        adventures: 'Откроется после победы над Лордом Лавы (Глава 1)!',
        tower: 'Откроется после победы над Лордом Лавы (Глава 1)!',
        arena: 'Откроется после победы над Лордом Лавы (Глава 1)!',
        challenges: 'Откроется после победы над Лордом Лавы (Глава 1)!',
        raid: 'Откроется после победы над Лордом Лавы (Глава 1)!'
      };
      if (lockMsg[screen] && !ulG[screen]) {
        if (this.showToast) this.showToast('ЗАКРЫТО: ' + lockMsg[screen], '#ffd84a');
        return;
      }
    }
    var prevScreen = this.curScreen;
    if (prevScreen && prevScreen !== screen && (screen === 'battle' || prevScreen === 'battle')) {
      var curt = document.getElementById('fcl-slash-curtain');
      if (curt) {
        curt.classList.remove('go');
        void curt.offsetWidth;
        curt.classList.add('go');
      }
    }
    this.curScreen = screen;
    if (FCL.MENTOR && FCL.MENTOR.sync) FCL.MENTOR.sync(screen);
    var inBattle = (screen === 'battle');
    var sh = document.getElementById('app-shell');
    if (sh) { sh.classList.toggle('in-battle', inBattle); sh.setAttribute('data-screen', screen); }
    document.getElementById('top-bar').style.display = inBattle ? 'none' : 'flex';
    document.getElementById('bottom-nav').style.display = inBattle ? 'none' : 'flex';
    var ms = document.getElementById('main-stage');
    if (ms) ms.classList.toggle('in-battle', inBattle);

    // Highlight bottom nav immediately
    var navMap = {
      base: 'base', roster: 'roster', hero: 'roster',
      modes: 'modes', chapters: 'modes', episodes: 'modes', daily: 'modes', arena: 'modes', challenges: 'modes', raid: 'modes', tower: 'modes', adventures: 'modes',
      shop: 'shop', quests: 'quests', hall: 'quests'
    };
    var activeNav = navMap[screen] || 'modes';
    var navBtns = document.querySelectorAll('.bnav-btn');
    for (var j = 0; j < navBtns.length; j++) {
      navBtns[j].classList.toggle('active', navBtns[j].dataset.nav === activeNav);
    }

    // v18.3.3 Zero-Blank Navigation: populate screen DOM FIRST, then reveal atomically!
    this.syncTopBar();
    if (screen === 'modes') this.renderModes();
    else if (screen === 'chapters') this.renderChapters();
    else if (screen === 'episodes') this.renderEpisodes();
    else if (screen === 'daily') this.renderDaily();
    else if (screen === 'arena') this.renderArena();
    else if (screen === 'challenges') this.renderChallenges();
    else if (screen === 'raid') this.renderRaid();
    else if (screen === 'tower') this.renderTower();
    else if (screen === 'adventures') this.renderAdventures();
    else if (screen === 'roster') this.renderRoster();
    else if (screen === 'hero') this.renderHeroDetail();
    else if (screen === 'base') { this.baseSelBld = null; this.baseSmeltOpen = false; this.baseOrderOpen = false; this.renderBase(); }
    else if (screen === 'shop') this.renderShop();
    else if (screen === 'quests') this.renderQuests();
    else if (screen === 'hall') this.renderHall();

    if (screen === 'battle') this.clearResourceFly();
    var toastEl = document.getElementById('comic-toast');
    if (toastEl && prevScreen && prevScreen !== screen) {
      toastEl.classList.remove('show');
      if (this.toastTimer) { clearTimeout(this.toastTimer); this.toastTimer = null; }
    }
    if (screen === 'modes' || screen === 'roster' || screen === 'shop') {
      if (this.startAmbientScreenFx) this.startAmbientScreenFx(screen);
    } else if (prevScreen === 'modes' || prevScreen === 'roster' || prevScreen === 'shop') {
      if (this.stopAmbientScreenFx) this.stopAmbientScreenFx();
    }
    var navOrder = { base: 0, roster: 1, modes: 2, shop: 3, quests: 4 };
    var prevNavKey = navMap[prevScreen] || 'modes';
    var enterCls = 'view-enter-up';
    if (prevScreen && prevScreen !== screen && prevNavKey !== activeNav) {
      var oPrev = (navOrder[prevNavKey] !== undefined) ? navOrder[prevNavKey] : 2;
      var oNext = (navOrder[activeNav] !== undefined) ? navOrder[activeNav] : 2;
      enterCls = (oNext > oPrev) ? 'view-enter-right' : 'view-enter-left';
    }
    var views = document.querySelectorAll('.screen-view');
    var targetView = null;
    for (var i = 0; i < views.length; i++) {
      var isTarget = (views[i].id === 'view-' + screen);
      views[i].classList.toggle('active', isTarget);
      views[i].classList.remove('view-enter', 'view-enter-left', 'view-enter-right', 'view-enter-up');
      if (isTarget) targetView = views[i];
    }
    if (this._viewEnterTimer) { clearTimeout(this._viewEnterTimer); this._viewEnterTimer = null; }
    if (targetView && screen !== 'battle') {
      void targetView.offsetWidth;
      targetView.classList.add('view-enter', enterCls);
      var sweepEl = document.getElementById('fcl-tab-sweep');
      if (sweepEl && prevScreen && prevScreen !== screen) {
        sweepEl.classList.remove('go');
        void sweepEl.offsetWidth;
        sweepEl.classList.add('go');
      }
      this._viewEnterTimer = setTimeout(function() {
        if (targetView) targetView.classList.remove('view-enter', 'view-enter-left', 'view-enter-right', 'view-enter-up');
      }, 230);
    }
  },

  // ===== 1. MODE HUB ("ВЫБЕРИТЕ БОЙ" — Full-Bleed Comic Poster Wall!) =====
  renderModes() {
    var pct = FCL.STATE.getStoryPct();
    var lg = FCL.STATE.getArenaLeague();
    var m = FCL.STATE.meta;
    var tFloor = Math.min(FCL.CONFIG.TOWER_FLOORS.length, m.towerFloor || 1);
    var advCleared = Object.keys(m.adventuresCleared || {}).length;
    var raidReady = (FCL.STATE.getRaidChests ? FCL.STATE.getRaidChests().filter(function(c) { return c.ready; }).length : 0);
    var ulM = (FCL.STATE && FCL.STATE.getUnlockedModes) ? FCL.STATE.getUnlockedModes() : { daily:true, adventures:true, arena:true, challenges:true, rift:true };
    var A = FCL.CONFIG.ASSETS;
    var root = document.getElementById('modes-grid');
    root.innerHTML =
      FCL.ICONS.inkFrameOverlay() +
      '<button type="button" class="poster-card poster-tall poster-story-hero" id="go-story">' +
        '<div class="poster-banner yellow"><span>СЮЖЕТ • КАМПАНИЯ</span></div>' +
        '<div class="poster-art-wrap poster-art-full" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.06) 0%, rgba(10,6,4,0.10) 56%, rgba(10,6,4,0.88) 100%), url(' + (A.ui_poster_story || A.bg_lava) + ')">' +
          '<span class="hub-live-fire" aria-hidden="true"></span><em class="poster-timer-bar gold">ГЛАВНАЯ КАМПАНИЯ • 6 ГЛАВ</em>' +
        '</div>' +
        '<div class="poster-foot">' +
          '<div class="pf-txt">6 Глав, Колоссы и тайна Первого Горна!</div>' +
          '<div class="poster-foot-row"><span class="poster-stat">' + FCL.ICONS.diamondStar(true) + ' <b>ПРОЙДЕНО ' + pct + '%</b></span><i class="pf-i">›</i></div>' +
        '</div>' +
      '</button>' +
      '<button type="button" class="poster-card poster-tall poster-adv' + (ulM.adventures ? '' : ' is-mode-locked') + '" id="go-adventures">' +
        '<div class="poster-banner red"><span>ПОХОДЫ И БАШНЯ</span></div>' +
        '<div class="poster-art-wrap poster-art-full" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.08) 0%, rgba(10,6,4,0.04) 56%, rgba(10,6,4,0.82) 100%), url(' + (A.ui_poster_tower || A.bg_void) + ')">' +
          '<span class="hub-live-portal" aria-hidden="true"></span><em class="poster-timer-bar">ПОХОДЫ • БАШНЯ ' + tFloor + '/' + FCL.CONFIG.TOWER_FLOORS.length + '</em>' +
        '</div>' +
        '<div class="poster-foot">' +
          '<div class="pf-txt">Особые походы с мутаторами и Башня Колоссов!</div>' +
          '<div class="poster-foot-row"><span class="poster-stat">' + FCL.ICONS.diamondStar(true) + ' <b>' + advCleared + '/' + FCL.CONFIG.ADVENTURES.length + ' • ЭТ.' + tFloor + '</b></span><i class="pf-i">›</i></div>' +
        '</div>' +
      '</button>' +
      '<button type="button" class="poster-card poster-tall poster-arena' + (ulM.arena ? '' : ' is-mode-locked') + '" id="go-arena">' +
        '<div class="poster-banner cyan"><span>ТУРНИРНАЯ АРЕНА</span></div>' +
        '<div class="poster-art-wrap poster-art-full" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.08) 0%, rgba(10,6,4,0.04) 56%, rgba(10,6,4,0.82) 100%), url(' + (A.ui_poster_arena || A.bg_dragon) + ')">' +
          '<span class="hub-live-arena" aria-hidden="true"></span><em class="poster-timer-bar cyan">ЛИГА: ' + lg.name.toUpperCase() + '</em>' +
        '</div>' +
        '<div class="poster-foot">' +
          '<div class="pf-txt">Сражайся за высшую лигу и осколки Валькирии!</div>' +
          '<div class="poster-foot-row"><span class="poster-stat">' + FCL.ICONS.diamondStar(true) + ' <b>' + (m.arenaPts || 0) + '</b></span><i class="pf-i">›</i></div>' +
        '</div>' +
      '</button>' +
      '<button type="button" class="poster-card poster-tall poster-chal' + (ulM.challenges ? '' : ' is-mode-locked') + '" id="go-challenges">' +
        '<div class="poster-banner orange"><span>ИСПЫТАНИЯ И РЕЙД</span></div>' +
        '<div class="poster-art-wrap poster-art-full" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.08) 0%, rgba(10,6,4,0.04) 56%, rgba(10,6,4,0.82) 100%), url(' + (A.ui_poster_raid || A.bg_lava) + ')">' +
          ('<span class="hub-live-raid" aria-hidden="true"></span><em class="poster-timer-bar red">' + (raidReady > 0 ? ('СУНДУКИ РЕЙДА: ' + raidReady + '!') : 'РЕЙД ТИТАНА • 10 СУНДУКОВ') + '</em>') +
        '</div>' +
        '<div class="poster-foot">' +
          '<div class="pf-txt">Тактические правила и Мировой Рейд Титана!</div>' +
          '<div class="poster-foot-row"><span class="poster-stat">' + FCL.ICONS.diamondStar(true) + ' <b>5 РЕЖ.</b></span><i class="pf-i">›</i></div>' +
        '</div>' +
      '</button>';

    var rhbBest = document.getElementById('rhb-best');
    if (rhbBest) rhbBest.textContent = 'РЕКОРД: ' + (FCL.STATE.meta.bestRiftWave || 0) + ' ВОЛН';
    var btnRift = document.getElementById('btn-mode-rift');
    if (btnRift) {
      btnRift.style.backgroundImage = '';
      btnRift.classList.toggle('is-mode-locked', !ulM.rift);
      if (rhbBest && !ulM.rift) rhbBest.innerHTML = FCL.ICONS.get('lock', 'ico-xs') + ' ПОСЛЕ ГЛАВЫ 1';
      btnRift.onclick = function() {
        FCL.AUDIO.click();
        if (!ulM.rift) {
          if (self.showToast) self.showToast('ЗАКРЫТО: Бесконечный Разлом откроется после победы над Лордом Лавы (Глава 1)!', '#c45cff');
          return;
        }
        self.openSquadPicker({
          mode: 'rift',
          title: 'БЕСКОНЕЧНЫЙ РАЗЛОМ • РОГАЛИК',
          bg: 'bg_astral',
          scale: 1.0,
          waves: [['imp', 'goblin', 'imp']],
          rewardGold: 0, rewardSparks: 0, rewardSeals: 0, rewardMats: []
        });
      };
    }
    var btnDaily = document.getElementById('go-daily');
    if (btnDaily) {
      btnDaily.style.backgroundImage = '';
      btnDaily.classList.toggle('is-mode-locked', !ulM.daily);
      var dStat = document.getElementById('dhb-stat');
      if (dStat) dStat.innerHTML = ulM.daily ? 'ПОПЫТОК: 6/6' : (FCL.ICONS.get('lock', 'ico-xs') + ' ПОСЛЕ 1-2');
      btnDaily.onclick = function() {
        FCL.AUDIO.click();
        if (!ulM.daily) {
          if (self.showToast) self.showToast('ЗАКРЫТО: Ежедневные Добычи откроются после Эпизода 1-2!', '#e0a42b');
          return;
        }
        FCL.UI.go('daily');
      };
    }
    document.getElementById('go-story').addEventListener('click', function() { FCL.UI.go('chapters'); });
    document.getElementById('go-adventures').addEventListener('click', function() { FCL.UI.go('adventures'); });
    document.getElementById('go-arena').addEventListener('click', function() { FCL.UI.go('arena'); });
    document.getElementById('go-challenges').addEventListener('click', function() { FCL.UI.go('challenges'); });
    this._modesVfxAnchorsKey = '';
    if (this.startModesFx) this.startModesFx();
    if (FCL.MENTOR && FCL.MENTOR.sync) FCL.MENTOR.sync('modes');
  },

  _modesFxRaf: null,
  _modesFxState: null,

  stopModesFx() {
    if (this._modesFxRaf) {
      cancelAnimationFrame(this._modesFxRaf);
      this._modesFxRaf = null;
    }
  },

  // v16.18 Step 5: Living Forge Hub Ambient Canvas (Hades/Diablo-grade rising molten embers, drifting heat rays & Endless Rift sparks — zero shadowBlur, stops on tab exit!)
  startModesFx() {
    this.stopModesFx();
    var cvs = document.getElementById('modes-fx-canvas');
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    var self = this;

    if (!this._modesFxState) {
      var s = 42421337;
      function rnd() {
        s = (s + 0x6D2B79F5) | 0;
        var t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      var embers = [];
      for (var i = 0; i < 42; i++) {
        var isRift = (i >= 30);
        embers.push({
          x: isRift ? (0.04 + rnd() * 0.92) : rnd(),
          y: isRift ? (0.72 + rnd() * 0.26) : (0.04 + rnd() * 0.94),
          vx: (rnd() - 0.36) * (isRift ? 0.028 : 0.024),
          vy: -(0.042 + rnd() * (isRift ? 0.045 : 0.075)),
          r: isRift ? (1.7 + rnd() * 2.1) : (1.6 + rnd() * 2.6),
          ph: rnd() * 6.28,
          kind: isRift ? 'rift' : (i < 14 ? 'gold' : 'ember')
        });
      }
      this._modesFxState = { embers: embers, t: 0 };
    }
    var st = this._modesFxState;
    var last = performance.now();

    function drawFrame(dt) {
      var host = cvs.parentElement;
      var w = Math.max(320, (host && host.clientWidth) ? host.clientWidth : (window.innerWidth || 844));
      var h = Math.max(200, (host && host.clientHeight) ? host.clientHeight : 300);
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      var tw = Math.round(w * dpr), th = Math.round(h * dpr);
      if (cvs.width !== tw || cvs.height !== th) {
        cvs.width = tw;
        cvs.height = th;
      }
      st.t += dt;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. v19.1.0: Cached offscreen light beams & hearth/rift glow stamps (0 per-frame gradient allocations!)
      if (!self._modesFxGlowCache) {
        var bCvs = document.createElement('canvas'); bCvs.width = 96; bCvs.height = 256;
        var bCtx = bCvs.getContext('2d');
        var bGrad = bCtx.createLinearGradient(58, 0, 26, 256);
        bGrad.addColorStop(0, 'rgba(255, 206, 98, 0.85)');
        bGrad.addColorStop(0.55, 'rgba(255, 138, 42, 0.35)');
        bGrad.addColorStop(1, 'rgba(255, 110, 24, 0)');
        bCtx.fillStyle = bGrad;
        bCtx.beginPath();
        bCtx.moveTo(32, 0); bCtx.lineTo(96, 0); bCtx.lineTo(64, 256); bCtx.lineTo(0, 256);
        bCtx.closePath(); bCtx.fill();

        var hCvs = document.createElement('canvas'); hCvs.width = 160; hCvs.height = 160;
        var hCtx = hCvs.getContext('2d');
        var hGrad = hCtx.createRadialGradient(80, 80, 4, 80, 80, 80);
        hGrad.addColorStop(0, 'rgba(255, 132, 32, 1)');
        hGrad.addColorStop(0.55, 'rgba(255, 76, 16, 0.34)');
        hGrad.addColorStop(1, 'rgba(255, 76, 16, 0)');
        hCtx.fillStyle = hGrad; hCtx.fillRect(0, 0, 160, 160);

        var rCvs = document.createElement('canvas'); rCvs.width = 160; rCvs.height = 160;
        var rCtx = rCvs.getContext('2d');
        var rGrad = rCtx.createRadialGradient(80, 80, 4, 80, 80, 80);
        rGrad.addColorStop(0, 'rgba(196, 86, 255, 1)');
        rGrad.addColorStop(1, 'rgba(196, 86, 255, 0)');
        rCtx.fillStyle = rGrad; rCtx.fillRect(0, 0, 160, 160);

        self._modesFxGlowCache = { beam: bCvs, hearth: hCvs, rift: rCvs };
      }
      var gc = self._modesFxGlowCache;
      var breath = 0.5 + 0.5 * Math.sin(st.t * 1.45);
      ctx.globalAlpha = 0.065 + breath * 0.032;
      for (var r = 0; r < 3; r++) {
        var rx = w * (0.14 + r * 0.34) + Math.sin(st.t * 0.42 + r * 2.1) * 26;
        var rw = w * (0.095 + (r % 2) * 0.035);
        ctx.drawImage(gc.beam, rx - 74, 0, rw + 74, h);
      }

      // Warm Forge hearth rim along bottom-left & Arcane Rift pulse along bottom-right
      var hrRad = w * 0.40;
      ctx.globalAlpha = 0.14 + breath * 0.07;
      ctx.drawImage(gc.hearth, w * 0.22 - hrRad, h * 1.05 - hrRad, hrRad * 2, hrRad * 2);

      var rfRad = w * 0.36;
      ctx.globalAlpha = 0.12 + (1 - breath) * 0.06;
      ctx.drawImage(gc.rift, w * 0.78 - rfRad, h * 0.94 - rfRad, rfRad * 2, rfRad * 2);
      ctx.globalAlpha = 1;

      // 2. Crisp rising molten embers, glowing spark streaks & violet rift wisps!
      for (var i = 0; i < st.embers.length; i++) {
        var e = st.embers[i];
        var swx = e.vx + Math.sin(st.t * 1.9 + e.ph) * 0.014;
        e.x += swx * dt;
        e.y += e.vy * dt;
        if (e.kind === 'rift') {
          if (e.y < 0.66) { e.y = 0.99; e.x = 0.04 + ((e.x + 0.37) % 0.92); }
        } else {
          if (e.y < -0.04) { e.y = 1.03; e.x = ((e.x + 0.29) % 1 + 1) % 1; }
        }
        if (e.x < -0.02) e.x = 1.02;
        if (e.x > 1.02) e.x = -0.02;

        var px = e.x * w;
        var py = e.y * h;
        var edgeFade = Math.min(1, Math.min((e.y + 0.03) * 6.0, (1.03 - e.y) * 6.0));
        var twk = 0.52 + 0.48 * Math.sin(st.t * 4.8 + e.ph);
        var al = Math.max(0, Math.min(0.95, edgeFade * twk * (e.kind === 'rift' ? 0.88 : 0.92)));
        if (al <= 0.04) continue;

        var colRgb = e.kind === 'rift' ? '210,108,255' : (e.kind === 'gold' ? '255,212,68' : '255,112,28');
        var colCore = e.kind === 'rift' ? '#fae6ff' : '#fffbe6';

        // v16.18 Step 6: Cached 32x32 offscreen glow stamp (ZERO gradient allocations per frame!)
        if (!self._modesFxStamps) {
          self._modesFxStamps = {};
          var defs = { rift: '210,108,255', gold: '255,212,68', ember: '255,112,28' };
          Object.keys(defs).forEach(function(dk) {
            var sc = document.createElement('canvas'); sc.width = 32; sc.height = 32;
            var sctx = sc.getContext('2d');
            var sg = sctx.createRadialGradient(16, 16, 1, 16, 16, 16);
            sg.addColorStop(0, 'rgba(' + defs[dk] + ',0.78)');
            sg.addColorStop(0.45, 'rgba(' + defs[dk] + ',0.28)');
            sg.addColorStop(1, 'rgba(' + defs[dk] + ',0)');
            sctx.fillStyle = sg; sctx.fillRect(0, 0, 32, 32);
            self._modesFxStamps[dk] = sc;
          });
        }
        var hr = e.r * 3.8;
        var stImg = self._modesFxStamps[e.kind] || self._modesFxStamps.ember;
        if (stImg) {
          ctx.globalAlpha = al * 0.85;
          ctx.drawImage(stImg, px - hr, py - hr, hr * 2, hr * 2);
          ctx.globalAlpha = 1;
        }

        // Visible rising spark trail
        var tailX = px - swx * w * 0.28;
        var tailY = py - e.vy * h * 0.34;
        ctx.strokeStyle = 'rgba(' + colRgb + ',' + (al * 0.72).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.1, e.r * 0.78);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Razor-sharp incandescent core
        ctx.fillStyle = colCore;
        ctx.globalAlpha = al;
        ctx.beginPath();
        ctx.arc(px, py, e.r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // 3. v20.0.1 Real 8-Frame (4x2) Live Poster VFX on 2D Canvas (60 FPS, ZERO CSS repaint!)
      if (!self._modesVfxSheets) {
        self._modesVfxSheets = {};
        var sDefs = {
          fire:   'assets/sprites/vfx/anim_forge_fire.webp',
          portal: 'assets/sprites/vfx/anim_void_portal.webp',
          arena:  'assets/sprites/vfx/anim_ult_aura.webp',
          raid:   'assets/sprites/vfx/anim_boss_rage_burst.webp'
        };
        Object.keys(sDefs).forEach(function(sk) {
          var im = new Image();
          im.src = sDefs[sk];
          self._modesVfxSheets[sk] = im;
        });
      }
      var aKey = w + 'x' + h;
      if (self._modesVfxAnchorsKey !== aKey || !self._modesVfxAnchors) {
        self._modesVfxAnchorsKey = aKey;
        var cRect = cvs.getBoundingClientRect();
        var specs = [
          { btnId: 'go-story',      sheet: 'fire',   fps: 8.5, sz: 62, alpha: 0.86, ox: 26, oy: 24 },
          { btnId: 'go-adventures', sheet: 'portal', fps: 7.5, sz: 58, alpha: 0.80, ox: 24, oy: 26 },
          { btnId: 'go-arena',      sheet: 'arena',  fps: 8.0, sz: 58, alpha: 0.82, ox: 24, oy: 24 },
          { btnId: 'go-challenges', sheet: 'raid',   fps: 7.2, sz: 62, alpha: 0.82, ox: 26, oy: 24 }
        ];
        var anchors = [];
        for (var ai = 0; ai < specs.length; ai++) {
          var sp = specs[ai];
          var bEl = document.getElementById(sp.btnId);
          var artEl = bEl ? bEl.querySelector('.poster-art-wrap') : null;
          if (artEl && cRect && cRect.width > 0) {
            var ar = artEl.getBoundingClientRect();
            if (ar.width > 20 && ar.height > 20) {
              var sz = Math.min(sp.sz, Math.round(Math.min(ar.width, ar.height) * 0.56));
              anchors.push({
                sheet: sp.sheet, fps: sp.fps, alpha: sp.alpha * 0.72, sz: Math.round(sz * 0.84),
                cx: (ar.left - cRect.left) + ar.width * 0.50,
                cy: (ar.top - cRect.top) + ar.height * 0.40,
                phase: ai * 2
              });
            }
          }
        }
        self._modesVfxAnchors = anchors;
      }
      var vAnch = self._modesVfxAnchors;
      if (vAnch && vAnch.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var vi = 0; vi < vAnch.length; vi++) {
          var va = vAnch[vi];
          var sImg = self._modesVfxSheets[va.sheet];
          if (!sImg || !sImg.complete || !sImg.naturalWidth) continue;
          var frame = (Math.floor(st.t * va.fps) + va.phase) % 8;
          var col = frame % 4;
          var row = Math.floor(frame / 4);
          var cw = sImg.naturalWidth / 4;
          var ch = sImg.naturalHeight / 2;
          ctx.globalAlpha = va.alpha;
          ctx.drawImage(sImg, col * cw, row * ch, cw, ch, va.cx - va.sz * 0.5, va.cy - va.sz * 0.5, va.sz, va.sz);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    this._stepModesFx = drawFrame;
    drawFrame(0.016);

    function tick(now) {
      if (self.curScreen !== 'modes' || !document.body.contains(cvs) || document.hidden) {
        self._modesFxRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (!document.querySelector('.comic-modal.open')) {
        drawFrame(dt);
      }
      self._modesFxRaf = requestAnimationFrame(tick);
    }
    if (!self._modesFxVisBound && typeof document !== 'undefined') {
      self._modesFxVisBound = true;
      document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
          self.stopModesFx();
        } else if (self.curScreen === 'modes' && !self._modesFxRaf) {
          self.startModesFx();
        }
      });
    }
    if (!document.hidden) {
      this._modesFxRaf = requestAnimationFrame(tick);
    }
  }
});
