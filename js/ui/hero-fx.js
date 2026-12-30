// === js/ui/hero-fx.js (v24 — Extracted from js/ui/heroes.js) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
  _heroFxRaf: null,
  _heroFxState: null,
  _heroFxStamps: null,
  _heroImgCache: null,
  _heroQuoteTimer: null,
  _heroQuoteIdx: {},
  _heroCountRaf: null,
  _pendingHeroForgeFx: null,

  _getUiGlowStamp(hexCol) {
    if (!this._heroFxStamps) this._heroFxStamps = {};
    var key = String(hexCol || '#ffd84a');
    if (this._heroFxStamps[key]) return this._heroFxStamps[key];
    var sc = document.createElement('canvas');
    sc.width = 48; sc.height = 48;
    var sctx = sc.getContext('2d');
    var g = sctx.createRadialGradient(24, 24, 2, 24, 24, 24);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, key);
    g.addColorStop(0.68, key + '55');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 48, 48);
    this._heroFxStamps[key] = sc;
    return sc;
  },

  _resolveHeroFxColors(cfg, clsCfg, actSk) {
    if (cfg && cfg.isMythic && !actSk) {
      return { col: cfg.mythicCol || '#4cf4ff', col2: cfg.mythicCol2 || '#c468ff' };
    }
    var col = (actSk && actSk.col) ? actSk.col : ((clsCfg && clsCfg.col) || '#ffd84a');
    var id = cfg ? cfg.id : '';
    var col2 = '#ffd84a';
    if (actSk && actSk.id && actSk.id.indexOf('abyss') !== -1) col2 = '#ff54d9';
    else if (actSk && actSk.id && (actSk.id.indexOf('solar') !== -1 || actSk.id.indexOf('phoenix') !== -1 || actSk.id.indexOf('celestial') !== -1)) col2 = '#fff29c';
    else if (id === 'iskra' || id === 'cryo_colossus' || id === 'freya' || id === 'vector') col2 = '#66f2ff';
    else if (id === 'void_lord' || id === 'astral_architect' || id === 'selena') col2 = '#d478ff';
    else if (id === 'alchemist') col2 = '#7dff88';
    else if (id === 'ragnar' || id === 'lord_lava' || id === 'vulcan' || id === 'ash_dragon' || id === 'goblin_pyro') col2 = '#ff8c2e';
    return { col: col, col2: col2 };
  },

  _loadHeroFxImg(assetKey) {
    if (!assetKey || !FCL.CONFIG || !FCL.CONFIG.ASSETS || !FCL.CONFIG.ASSETS[assetKey]) return null;
    if (!this._heroImgCache) this._heroImgCache = {};
    if (!this._heroImgCache[assetKey]) {
      var im = new Image();
      im.src = FCL.CONFIG.ASSETS[assetKey];
      this._heroImgCache[assetKey] = im;
    }
    return this._heroImgCache[assetKey];
  },

  _drawHeroStrips(ctx, img, drawX, drawY, drawW, drawH, bendPx, waveAmp, wavePhase) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    var strips = 12;
    for (var s = 0; s < strips; s++) {
      var frac = (s + 0.5) / strips;
      var plantK = Math.max(0, 1.0 - Math.pow(frac, 2.2));
      var bell = Math.exp(-Math.pow((frac - 0.44) / 0.26, 2));
      var dx = bendPx * bell * plantK + Math.sin(wavePhase + frac * 4.2) * waveAmp * plantK;
      var sy0 = Math.round((s * ih) / strips);
      var sy1 = Math.round(((s + 1) * ih) / strips);
      var dy0 = Math.round(drawY + (s * drawH) / strips);
      var dy1 = Math.round(drawY + ((s + 1) * drawH) / strips);
      if (sy1 > sy0 && dy1 > dy0) {
        ctx.drawImage(img, 0, sy0, iw, sy1 - sy0, drawX + dx, dy0, drawW, dy1 - dy0);
      }
    }
  },

  stopHeroFx() {
    if (this._heroFxRaf) {
      cancelAnimationFrame(this._heroFxRaf);
      this._heroFxRaf = null;
    }
    if (this._heroCountRaf) {
      cancelAnimationFrame(this._heroCountRaf);
      this._heroCountRaf = null;
    }
    if (this._heroQuoteTimer) {
      clearTimeout(this._heroQuoteTimer);
      this._heroQuoteTimer = null;
    }
  },

  _animateHeroCounters(prevLv, newLv, prevAtk, newAtk) {
    if (this._heroCountRaf) { cancelAnimationFrame(this._heroCountRaf); this._heroCountRaf = null; }
    var atkEl = document.getElementById('hd-atk-val');
    var lvNum = document.getElementById('hd-lv-num');
    var lvHex = document.getElementById('hd-lv-hex');
    if (lvHex) {
      lvHex.classList.remove('is-counter-pop');
      void lvHex.offsetWidth;
      lvHex.classList.add('is-counter-pop');
    }
    if (atkEl) {
      atkEl.classList.remove('is-counter-pop');
      void atkEl.offsetWidth;
      atkEl.classList.add('is-counter-pop');
    }
    if ((prevAtk === undefined || prevAtk === newAtk) && (prevLv === undefined || prevLv === newLv)) return;
    var self = this;
    if (lvNum && newLv !== undefined) lvNum.textContent = String(newLv);
    var t0 = performance.now();
    var dur = 180;
    function stepC(now) {
      var p = Math.min(1, (now - t0) / dur);
      var ease = 1 - Math.pow(1 - p, 3);
      if (atkEl && prevAtk !== undefined && newAtk !== undefined) {
        atkEl.textContent = Math.round(prevAtk + (newAtk - prevAtk) * ease) + ' АТК';
      }
      if (p < 1 && self.curScreen === 'hero') {
        self._heroCountRaf = requestAnimationFrame(stepC);
      } else {
        if (atkEl && newAtk !== undefined) atkEl.textContent = newAtk + ' АТК';
        self._heroCountRaf = null;
      }
    }
    this._heroCountRaf = requestAnimationFrame(stepC);
  },

  triggerHeroForgeBurst(burstCol) {
    var hs = this._heroFxState;
    if (!hs) return;
    var col = burstCol || hs.col || '#ffd84a';
    hs.rings.push({ r: 10, maxR: 118, life: 0.44, max: 0.44, col: col });
    hs.flash = Math.max(hs.flash, 0.72);
    for (var i = 0; i < 22; i++) {
      var ang = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.25;
      var spd = 75 + Math.random() * 145;
      hs.bursts.push({
        x: 0.50, y: 0.54,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        r: 2.0 + Math.random() * 2.8,
        life: 0.40 + Math.random() * 0.34,
        max: 0.74,
        col: (i % 3 === 0) ? '#fff7d6' : col
      });
    }
  },

  triggerHeroTapStrike(cfg, st, clsCfg, actSk) {
    var nowTap = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (this._lastHeroTapAt && (nowTap - this._lastHeroTapAt) < 420) return;
    this._lastHeroTapAt = nowTap;
    if (this._heroTapTimers && this._heroTapTimers.length) {
      this._heroTapTimers.forEach(function(tid) { clearTimeout(tid); });
    }
    this._heroTapTimers = [];
    var hs = this._heroFxState;
    if (FCL.AUDIO) {
      if (!FCL.AUDIO.playBuf || !FCL.AUDIO.playBuf('parry', 0.34, 1.06, 0, 0, 0.28)) {
        FCL.AUDIO.click();
      }
      if (FCL.AUDIO.voiceBlip && cfg) {
        this._heroTapTimers.push(setTimeout(function() { if (FCL.AUDIO && FCL.AUDIO.voiceBlip) FCL.AUDIO.voiceBlip(cfg.name || cfg.id, 1); }, 95));
      }
    }
    if (hs) {
      hs.strikeT = 0.56;
      hs.strikeMax = 0.56;
      hs.slashDir = (hs.slashDir === 1) ? -1 : 1;
      this.triggerHeroForgeBurst(hs.col);
    }
    // Show cycling character quote in #hd-quote-bubble (does not block any buttons!)
    var qEl = document.getElementById('hd-quote-bubble');
    if (qEl && cfg) {
      var pool = (this.HERO_TAP_QUOTES && this.HERO_TAP_QUOTES[cfg.id]) || ['«Готов к бою за Первый Горн!»'];
      var qi = (this._heroQuoteIdx[cfg.id] || 0) % pool.length;
      this._heroQuoteIdx[cfg.id] = qi + 1;
      var qCol = (actSk && actSk.col) || (clsCfg && clsCfg.col) || '#ffd84a';
      qEl.textContent = pool[qi];
      qEl.style.borderColor = qCol;
      qEl.classList.remove('show');
      void qEl.offsetWidth;
      qEl.classList.add('show');
      if (this._heroQuoteTimer) clearTimeout(this._heroQuoteTimer);
      this._heroQuoteTimer = setTimeout(function() {
        var el = document.getElementById('hd-quote-bubble');
        if (el) el.classList.remove('show');
      }, 2400);
    }
  },

  startHeroFx(cfg, st, clsCfg, actSk) {
    this.stopHeroFx();
    var cvs = document.getElementById('hero-fx-canvas');
    if (!cvs || !cfg) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    var self = this;

    var cols = this._resolveHeroFxColors(cfg, clsCfg, actSk);
    var idleKey = (actSk && FCL.CONFIG.ASSETS[actSk.asset]) ? actSk.asset : cfg.asset;
    var atkKey = (actSk && FCL.CONFIG.ASSETS[actSk.asset + '_atk'])
      ? (actSk.asset + '_atk')
      : (FCL.CONFIG.ASSETS[cfg.asset + '_atk'] ? (cfg.asset + '_atk') : idleKey);
    var idleImg = this._loadHeroFxImg(idleKey);
    var atkImg = this._loadHeroFxImg(atkKey);
    var pedRuneImg = this._loadHeroFxImg('anim_pedestal_rune');
    var coalKey = cfg.coalition || 'earth';
    var tapVfxKey = cfg.isApex
      ? 'anim_rx_execution_seal'
      : (coalKey === 'flame' ? 'anim_rx_thermal_shock'
        : (coalKey === 'frost' ? 'anim_rx_cryo_plague'
          : (coalKey === 'storm' ? 'anim_rx_superconductor' : 'anim_shockwave_ring')));
    var tapSlashImg = this._loadHeroFxImg(tapVfxKey);
    var apexSealImg = cfg.isApex ? this._loadHeroFxImg('vfx_apex_floor_seal') : null;
    var mythicShimImg = cfg.isMythic ? this._loadHeroFxImg('anim_mythic_shimmer') : null;
    var elemAuraKey = (cfg.id === 'iskra' || cfg.id === 'cryo_colossus' || cfg.id === 'freya')
      ? 'anim_aura_freeze'
      : ((cfg.id === 'void_lord' || cfg.id === 'astral_architect' || cfg.id === 'selena' || cfg.id === 'morra')
        ? 'anim_void_portal'
        : ((cfg.id === 'alchemist') ? 'anim_aura_poison' : (cfg.isMythic ? 'anim_ult_aura' : 'anim_forge_fire')));
    var elemAuraImg = this._loadHeroFxImg(elemAuraKey);
    var unlocked = Boolean(st && st.unlocked);

    // Build deterministic 18-spark ambient elemental mote pool
    var s = 8812345;
    function rnd() {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var motes = [];
    for (var i = 0; i < 18; i++) {
      motes.push({
        x: 0.14 + rnd() * 0.72,
        y: 0.12 + rnd() * 0.80,
        vx: (rnd() - 0.5) * 0.04,
        vy: -(0.06 + rnd() * 0.11),
        r: 1.5 + rnd() * 2.2,
        ph: rnd() * 6.28,
        alt: (i % 3 === 0)
      });
    }

    this._heroFxState = {
      heroId: cfg.id,
      coalition: coalKey,
      isApex: Boolean(cfg.isApex),
      isMythic: Boolean(cfg.isMythic),
      anchorX: (actSk && actSk.anchorX) || cfg.anchorX || 0.5,
      anchorAtkX: (actSk && actSk.anchorAtkX) || (actSk && actSk.anchorX) || cfg.anchorAtkX || 0.5,
      hoverAmp: cfg.hoverAmp || 0,
      unlocked: unlocked,
      idleImg: idleImg,
      atkImg: atkImg,
      col: cols.col,
      col2: cols.col2,
      t: 0,
      strikeT: 0,
      strikeMax: 0.56,
      slashDir: 1,
      flash: 0,
      beamT: 0,
      beamMax: 0.44,
      beamCol: cols.col,
      motes: motes,
      bursts: [],
      rings: [],
      floats: []
    };
    var hs = this._heroFxState;

    // Consume pending Anvil Strike upgrade celebration right on mount!
    if (this._pendingHeroForgeFx && this._pendingHeroForgeFx.heroId === cfg.id) {
      var pfx = this._pendingHeroForgeFx;
      this._pendingHeroForgeFx = null;
      hs.strikeT = 0.62;
      hs.strikeMax = 0.62;
      hs.beamT = pfx.beam ? 0.44 : 0;
      hs.beamMax = 0.44;
      hs.beamCol = pfx.col || cols.col;
      this.triggerHeroForgeBurst(pfx.col || cols.col);
      if (Array.isArray(pfx.floats)) {
        var flLen = pfx.floats.length;
        pfx.floats.forEach(function(fl, fi) {
          var offX = (flLen >= 3) ? (fi === 1 ? -0.18 : (fi === 2 ? 0.18 : 0)) : 0;
          hs.floats.push({
            txt: fl.txt, col: fl.col || '#ffe266', big: Boolean(fl.big),
            x: 0.50 + offX,
            y: 0.42 + fi * 0.10,
            vy: -(36 + fi * 4),
            life: 1.30 + fi * 0.12,
            max: 1.30 + fi * 0.12
          });
        });
      }
      if (pfx.shake) {
        var stEl = document.getElementById('hd-stage-tap');
        if (stEl) {
          stEl.classList.remove('hd-anvil-shake');
          void stEl.offsetWidth;
          stEl.classList.add('hd-anvil-shake');
        }
      }
      if (pfx.prevAtk !== undefined || pfx.prevLv !== undefined) {
        this._animateHeroCounters(pfx.prevLv, pfx.newLv, pfx.prevAtk, pfx.newAtk);
      }
    }
    var last = performance.now();

    function drawFrame(dt) {
      var host = cvs.parentElement;
      if (!host) return;
      var w = Math.max(180, host.clientWidth || 320);
      var h = Math.max(140, host.clientHeight || 220);
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      var tw = Math.round(w * dpr), th = Math.round(h * dpr);
      if (cvs.width !== tw || cvs.height !== th) {
        cvs.width = tw;
        cvs.height = th;
      }
      hs.t += dt;
      if (hs.strikeT > 0) hs.strikeT = Math.max(0, hs.strikeT - dt);
      if (hs.beamT > 0) hs.beamT = Math.max(0, hs.beamT - dt);
      if (hs.flash > 0) hs.flash = Math.max(0, hs.flash - dt * 3.4);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var cx = w * 0.50;
      // Plant hero boots squarely on the flat stone top surface (measured 64% from bottom of hero_pedestal.webp)!
      var footY = h - Math.max(36, Math.round(h * 0.175));
      var stMain = self._getUiGlowStamp(hs.col);
      var stAlt = self._getUiGlowStamp(hs.col2);

      // 0. Overhead Atmospheric Forge Spotlight Cone (0 per-frame allocations!)
      var pedPulse = 0.5 + 0.5 * Math.sin(hs.t * 2.6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.16 + pedPulse * 0.06 + hs.flash * 0.14;
      ctx.drawImage(stMain, cx - w * 0.34, -h * 0.18, w * 0.68, h * 0.72);
      ctx.restore();

      // 1. Subtle Elemental Floor Bounce Glow + Soft Ground Contact Shadow + Apex Rotating Seal
      ctx.save();
      ctx.fillStyle = 'rgba(5, 3, 4, 0.58)';
      ctx.beginPath();
      ctx.ellipse(cx, footY + 1, Math.min(w * 0.24, 62), 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.34 + pedPulse * 0.14 + hs.flash * 0.32;
      ctx.drawImage(stMain, cx - w * 0.32, footY - 26, w * 0.64, 42);

      if (hs.isApex && apexSealImg && apexSealImg.complete && apexSealImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(cx, footY - 4);
        ctx.scale(1.0, 0.34);
        ctx.rotate(hs.t * 0.42);
        ctx.globalAlpha = 0.58 + pedPulse * 0.18;
        var asSz = Math.min(w * 0.64, 210);
        ctx.drawImage(apexSealImg, -asSz * 0.5, -asSz * 0.5, asSz, asSz);
        ctx.restore();
      }
      var activePedSheet = (hs.isMythic && mythicShimImg && mythicShimImg.complete && mythicShimImg.naturalWidth > 0) ? mythicShimImg : pedRuneImg;
      if (activePedSheet && activePedSheet.complete && activePedSheet.naturalWidth > 0) {
        var prW = Math.min(w * 0.68, 220);
        var prH = prW * 0.66;
        var pcw = activePedSheet.naturalWidth * 0.25, pch = activePedSheet.naturalHeight * 0.5;
        var pRaw = (hs.t * 10) % 8;
        var pf0 = Math.floor(pRaw) & 7, pf1 = (pf0 + 1) & 7, pFr = pRaw - Math.floor(pRaw);
        var pAl = 0.72 + pedPulse * 0.20 + hs.flash * 0.25;
        ctx.globalAlpha = Math.min(1, pAl * (1 - pFr * 0.42));
        ctx.drawImage(activePedSheet, (pf0 & 3) * pcw, (pf0 >> 2) * pch, pcw, pch, cx - prW * 0.5, footY - prH * 0.56, prW, prH);
        if (pFr > 0.06) {
          ctx.globalAlpha = Math.min(1, pAl * pFr * 0.62);
          ctx.drawImage(activePedSheet, (pf1 & 3) * pcw, (pf1 >> 2) * pch, pcw, pch, cx - prW * 0.5, footY - prH * 0.56, prW, prH);
        }
      } else {
        ctx.translate(cx, footY - 2);
        ctx.scale(1, 0.28);
        ctx.rotate(hs.t * 0.45);
        ctx.strokeStyle = hs.col;
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.52 + pedPulse * 0.22;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(w * 0.27, 86), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Hero Sprite with 12-Strip Breathing + Instant Tap-to-Strike _atk Pose!
      var useAtk = Boolean(hs.strikeT > 0.06 && hs.atkImg && hs.atkImg.complete && hs.atkImg.naturalWidth > 0);
      var curImg = useAtk ? hs.atkImg : hs.idleImg;
      var fallbackEl = document.getElementById('hd-big-hero');
      if (hs.unlocked && curImg && curImg.complete && curImg.naturalWidth > 0) {
        if (fallbackEl && !fallbackEl.classList.contains('is-canvas-driven')) {
          fallbackEl.classList.add('is-canvas-driven');
        }
        var spProg = hs.strikeT > 0 ? (1 - hs.strikeT / Math.max(0.01, hs.strikeMax)) : 0;
        var strikeEase = hs.strikeT > 0 ? Math.sin(Math.min(1, spProg * 1.15) * Math.PI) : 0;
        var breath = Math.sin(hs.t * 2.5);
        var maxH = h * (useAtk ? 0.82 : 0.78);
        var asp = curImg.naturalWidth / Math.max(1, curImg.naturalHeight);
        var drawH = Math.round(maxH);
        var drawW = Math.round(drawH * asp);
        if (drawW > w * 0.90) {
          drawW = Math.round(w * 0.90);
          drawH = Math.round(drawW / Math.max(0.2, asp));
        }

        // v19.4.0 Director Remaster S4: Layered Elemental Showcase Aura (Dual Glow + Animated 4x2 Elemental Sheet!)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var auraY = footY - drawH * 0.48;
        var auraR = Math.max(drawW, drawH) * 0.62;
        ctx.globalAlpha = 0.36 + pedPulse * 0.16 + strikeEase * 0.32;
        ctx.drawImage(stMain, cx - auraR, auraY - auraR, auraR * 2, auraR * 2);
        var altR = auraR * (0.72 + pedPulse * 0.10);
        ctx.globalAlpha = 0.24 + (1 - pedPulse) * 0.14 + strikeEase * 0.24;
        ctx.drawImage(stAlt, cx - altR, auraY - altR * 0.92, altR * 2, altR * 1.84);
        if (elemAuraImg && elemAuraImg.complete && elemAuraImg.naturalWidth > 0) {
          var eaW = Math.min(w * 0.86, drawW * 1.48);
          var eaH = Math.min(h * 0.92, drawH * 1.18);
          var ecw = elemAuraImg.naturalWidth * 0.25, ech = elemAuraImg.naturalHeight * 0.5;
          var eRaw = (hs.t * 9.5) % 8;
          var ef0 = Math.floor(eRaw) & 7, ef1 = (ef0 + 1) & 7, eFr = eRaw - Math.floor(eRaw);
          var eAl = (hs.isMythic ? 0.44 : 0.34) + pedPulse * 0.10 + strikeEase * 0.22;
          ctx.globalAlpha = Math.min(0.66, eAl * (1 - eFr * 0.40));
          ctx.drawImage(elemAuraImg, (ef0 & 3) * ecw, (ef0 >> 2) * ech, ecw, ech, cx - eaW * 0.5, auraY - eaH * 0.50, eaW, eaH);
          if (eFr > 0.08) {
            ctx.globalAlpha = Math.min(0.66, eAl * eFr * 0.58);
            ctx.drawImage(elemAuraImg, (ef1 & 3) * ecw, (ef1 >> 2) * ech, ecw, ech, cx - eaW * 0.5, auraY - eaH * 0.50, eaW, eaH);
          }
        }
        ctx.restore();

        // Elastic breathing + tap strike transform (boots stay planted!)
        ctx.save();
        var sx = 1.0 + breath * 0.012 + strikeEase * 0.085;
        var sy = 1.0 - breath * 0.014 + strikeEase * 0.055;
        var lungeX = strikeEase * 12 * hs.slashDir;
        var levY = hs.hoverAmp ? (-4 + Math.sin(hs.t * 3.6) * hs.hoverAmp) : 0;
        var hopY = -strikeEase * 8 + levY;
        var ancX = useAtk ? (hs.anchorAtkX || 0.5) : (hs.anchorX || 0.5);
        ctx.translate(cx + lungeX, footY + hopY);
        ctx.scale(sx, sy);
        var bendPx = strikeEase * 11 * hs.slashDir;
        var waveAmp = useAtk ? 2.4 : (hs.isMythic ? 2.0 : 1.5);
        self._drawHeroStrips(ctx, curImg, -drawW * ancX, -drawH, drawW, drawH, bendPx, waveAmp, hs.t * (useAtk ? 6.5 : 3.0));
        ctx.restore();

        // Orbiting 4-Element Art Orbs around Aurelion on Pedestal!
        if (hs.isApex) {
          var orbKeys = ['orb_apex_flame', 'orb_apex_frost', 'orb_apex_storm', 'orb_apex_earth'];
          for (var oi = 0; oi < 4; oi++) {
            var oImg = self._loadHeroFxImg(orbKeys[oi]);
            if (!oImg || !oImg.complete || !oImg.naturalWidth) continue;
            var ang = hs.t * 1.15 + oi * (Math.PI * 0.5);
            var ox = cx + Math.cos(ang) * Math.min(w * 0.31, 92);
            var oy = footY - drawH * 0.52 + Math.sin(ang) * 24;
            var oz = 0.78 + 0.24 * Math.sin(ang);
            var osz = Math.round(24 * oz);
            ctx.save();
            ctx.globalAlpha = 0.72 + 0.26 * Math.sin(ang);
            ctx.drawImage(oImg, ox - osz * 0.5, oy - osz * 0.5, osz, osz);
            ctx.restore();
          }
        }
      }

      // 3.5. Vertical Molten Anvil Strike Beam on Upgrade!
      if (hs.strikeT > 0.02 && tapSlashImg && tapSlashImg.complete && tapSlashImg.naturalWidth > 0) {
        var spT = 1 - hs.strikeT / Math.max(0.01, hs.strikeMax);
        var sfi = Math.min(7, Math.floor(spT * 8));
        var tcw = tapSlashImg.naturalWidth * 0.25, tch = tapSlashImg.naturalHeight * 0.5;
        var tsSz = Math.min(w, h) * 0.72;
        ctx.save();
        ctx.translate(cx + 18, footY - h * 0.40);
        ctx.scale(hs.slashDir || 1, 1);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - spT * 0.65);
        ctx.drawImage(tapSlashImg, (sfi & 3) * tcw, (sfi >> 2) * tch, tcw, tch, -tsSz * 0.5, -tsSz * 0.5, tsSz, tsSz);
        ctx.restore();
      }
      if (hs.beamT > 0) {
        var bp = hs.beamT / Math.max(0.01, hs.beamMax || 0.44);
        var bCol = hs.beamCol || '#ffd84a';
        var bW = (24 + bp * 58);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (!self._heroBeamStamps) self._heroBeamStamps = {};
        var bSt = self._heroBeamStamps[bCol];
        if (!bSt) {
          var bc = document.createElement('canvas'); bc.width = 64; bc.height = 8;
          var bx = bc.getContext('2d');
          var bg = bx.createLinearGradient(0, 0, 64, 0);
          bg.addColorStop(0, 'rgba(255,216,74,0)');
          bg.addColorStop(0.32, bCol + '99');
          bg.addColorStop(0.5, '#fffbe6');
          bg.addColorStop(0.68, bCol + '99');
          bg.addColorStop(1, 'rgba(255,216,74,0)');
          bx.fillStyle = bg; bx.fillRect(0, 0, 64, 8);
          bSt = self._heroBeamStamps[bCol] = bc;
        }
        ctx.globalAlpha = Math.min(0.92, bp * 1.15);
        ctx.drawImage(bSt, cx - bW, 0, bW * 2, footY + 6);
        // Anvil floor flare burst
        ctx.globalAlpha = bp * 0.85;
        var stBeam = self._getUiGlowStamp(bCol);
        ctx.drawImage(stBeam, cx - w * 0.42, footY - 38, w * 0.84, 64);
        ctx.restore();
      }

      // 4. Shockwave Rings (Tap / Forge Upgrade)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var ri = hs.rings.length - 1; ri >= 0; ri--) {
        var rg = hs.rings[ri];
        rg.life -= dt;
        if (rg.life <= 0) { hs.rings.splice(ri, 1); continue; }
        var rp = 1 - rg.life / rg.max;
        ctx.globalAlpha = (1 - rp) * 0.82;
        ctx.strokeStyle = rg.col;
        ctx.lineWidth = 4.5 * (1 - rp) + 1.2;
        ctx.beginPath();
        ctx.arc(cx, footY - h * 0.42, rg.r + (rg.maxR - rg.r) * rp, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 5. v18.5.6 Element-Specific Hero Diorama Particles (Reverse:1999 / AFK Journey — zero soap bubbles!)
      var hId = hs.heroId || '';
      var isCryoH = (hId === 'iskra' || hId === 'cryo_colossus' || hId === 'freya');
      var isVoidH = (hId === 'void_lord' || hId === 'astral_architect' || hId === 'selena' || hId === 'morra');
      var isChronoH = (hId === 'chronos_zero' || hId === 'vector' || hId === 'prime_colossus' || hId === 'seraphima');
      for (var mi = 0; mi < hs.motes.length; mi++) {
        var m = hs.motes[mi];
        var dvx = isCryoH ? (-Math.abs(m.vx) * 1.4 - 0.04) : (m.vx + Math.sin(hs.t * 2.1 + m.ph) * 0.024);
        var dvy = isCryoH ? (Math.abs(m.vy) * 0.75) : m.vy;
        m.x += dvx * dt;
        m.y += dvy * dt;
        if (isCryoH && m.y > 0.94) { m.y = 0.04; m.x = 0.14 + ((m.x + 0.37) % 0.78); }
        else if (!isCryoH && m.y < 0.04) { m.y = 0.92; m.x = 0.14 + ((m.x + 0.31) % 0.72); }
        if (m.x < 0.04) m.x = 0.96; else if (m.x > 0.96) m.x = 0.04;
        var mx = m.x * w, my = m.y * h;
        var mFade = Math.min(1, Math.min(m.y * 5, (0.98 - m.y) * 5));
        var mTw = 0.45 + 0.55 * Math.sin(hs.t * 4.8 + m.ph);
        var mA = Math.max(0, Math.min(0.86, mFade * mTw * 0.80));
        if (isVoidH && mi % 3 === 0) {
          // Dark drifting spectral ash flake for Morra / Void / Selena
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = mA * 0.65;
          ctx.translate(mx, my);
          ctx.rotate(hs.t * 1.8 + m.ph);
          ctx.fillStyle = '#120814';
          ctx.beginPath(); ctx.ellipse(0, 0, m.r * 1.6, m.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (isCryoH) {
          // Crisp angled frost crystal needle
          ctx.globalAlpha = mA * 0.72;
          ctx.strokeStyle = '#d4fbff';
          ctx.lineWidth = Math.max(1.0, m.r * 0.45);
          ctx.beginPath();
          ctx.moveTo(mx, my); ctx.lineTo(mx - m.r * 2.4, my + m.r * 1.9);
          ctx.stroke();
        } else if (isChronoH) {
          // Diamond star/clock spark glint
          var mrC = m.r * 2.5;
          ctx.globalAlpha = mA * 0.65;
          ctx.drawImage(m.alt ? stAlt : stMain, mx - mrC, my - mrC, mrC * 2, mrC * 2);
          ctx.globalAlpha = mA * 0.92;
          ctx.fillStyle = '#fff9de';
          var dR = m.r * 1.35;
          ctx.beginPath();
          ctx.moveTo(mx, my - dR); ctx.lineTo(mx + dR * 0.55, my); ctx.lineTo(mx, my + dR); ctx.lineTo(mx - dR * 0.55, my);
          ctx.closePath(); ctx.fill();
        } else {
          // Tapered molten forge ember streak
          var mrF = m.r * 2.4;
          ctx.globalAlpha = mA * 0.62;
          ctx.drawImage(m.alt ? stAlt : stMain, mx - mrF, my - mrF, mrF * 2, mrF * 2);
          ctx.save();
          ctx.globalAlpha = mA * 0.90;
          ctx.translate(mx, my);
          ctx.rotate(Math.atan2(dvy, dvx));
          var eL = 2.5 + m.r * 2.0;
          ctx.fillStyle = '#fff5cc';
          ctx.beginPath();
          ctx.moveTo(eL, 0); ctx.lineTo(0, m.r * 0.34); ctx.lineTo(-eL * 0.75, 0); ctx.lineTo(0, -m.r * 0.34);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }

      // 6. Burst Sparks from Tap-Strike / Forge Upgrade
      for (var bi = hs.bursts.length - 1; bi >= 0; bi--) {
        var bp = hs.bursts[bi];
        bp.life -= dt;
        if (bp.life <= 0) { hs.bursts.splice(bi, 1); continue; }
        bp.x += (bp.vx * dt) / w;
        bp.y += (bp.vy * dt) / h;
        bp.vy += 240 * dt;
        var ba = Math.max(0, bp.life / bp.max);
        var bx = bp.x * w, by = bp.y * h;
        var br = bp.r * 2.8;
        ctx.globalAlpha = ba * 0.82;
        ctx.drawImage(stMain, bx - br, by - br, br * 2, br * 2);
        ctx.globalAlpha = ba;
        ctx.fillStyle = bp.col;
        ctx.beginPath(); ctx.arc(bx, by, bp.r * 0.75, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 7. Crisp Floating Stat-Gain Popups (+5 УР!, +660 HP, +167 ATK) right off the hero!
      if (hs.floats && hs.floats.length) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var fi = hs.floats.length - 1; fi >= 0; fi--) {
          var fl = hs.floats[fi];
          fl.life -= dt;
          if (fl.life <= 0) { hs.floats.splice(fi, 1); continue; }
          fl.y += (fl.vy * dt) / h;
          fl.vy *= Math.pow(0.28, dt);
          var fp = 1 - fl.life / fl.max;
          var fa = fp < 0.14 ? (fp / 0.14) : (fl.life < 0.28 ? (fl.life / 0.28) : 1);
          var fSc = fp < 0.14 ? (0.72 + (fp / 0.14) * 0.36) : 1.0;
          var fx = fl.x * w;
          var fy = Math.max(22, fl.y * h);
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, fa));
          ctx.translate(fx, fy);
          ctx.scale(fSc, fSc);
          ctx.font = (fl.big ? 'italic 900 15px "FCSerif", Georgia, serif' : '900 13px "FCNarrow", sans-serif');
          ctx.lineWidth = fl.big ? 4.5 : 3.8;
          ctx.strokeStyle = '#090403';
          ctx.strokeText(fl.txt, 0, 0);
          ctx.fillStyle = fl.col;
          ctx.fillText(fl.txt, 0, 0);
          ctx.restore();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    this._stepHeroFx = drawFrame;
    drawFrame(0.016);

    function tick(now) {
      if (self.curScreen !== 'hero' || !document.body.contains(cvs) || document.hidden) {
        self._heroFxRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (!document.hidden && !document.querySelector('.comic-modal.open')) {
        drawFrame(dt);
      }
      self._heroFxRaf = requestAnimationFrame(tick);
    }
    this._heroFxRaf = requestAnimationFrame(tick);
  },

  // ===== 7. LIVING CITADEL BASE ("БАЗА" — Interactive 2.5D Diorama + GPU Zoom into 4 Interior Rooms!) =====
  _baseZoomTimer: null,
  _baseZooming: false,
  _baseRoomFxRaf: null,
  _baseReturnZoom: false,

});
