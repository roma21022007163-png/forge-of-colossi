// === js/battle/renderer.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  // === Parallax/arena background methods moved to js/battle/renderer-arena.js (v25) ===

  render() {
    var ctx = this.ctx;
    if (!ctx) return;
    var w = this.w, h = this.h;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // World-space camera transform (restored cleanly before screen-space Cut-Ins, Boss Letterbox & Video-Ult!)
    var _shT = this.t || 0;
    this._shX = (this.shake > 0.15) ? ((Math.sin(_shT * 53) * 0.72 + Math.sin(_shT * 119 + 1.3) * 0.28) * this.shake) : 0;
    this._shY = (this.shake > 0.15) ? ((Math.cos(_shT * 47) * 0.68 + Math.cos(_shT * 107 + 0.7) * 0.32) * this.shake) : 0;
    ctx.save();
    if (this._shX || this._shY) {
      ctx.translate(this._shX, this._shY);
    }
    var z = this.camZoom || 1;
    var roll = this.camRoll || 0;
    if (Math.abs(roll) > 0.001) z = Math.max(z, 1.045);
    if (z > 1.003 || Math.abs(roll) > 0.001) {
      ctx.translate(this.camFocusX, this.camFocusY);
      if (Math.abs(roll) > 0.001) ctx.rotate(roll);
      if (z > 1.003) ctx.scale(z, z);
      ctx.translate(-this.camFocusX, -this.camFocusY);
    }

    this.renderArenaAndFloor(ctx, w, h);
    // v5: Obsidian arena pillars with chains/hooks drawn BEHIND unit HP bars & intent pills (zero chain occlusion!)
    if (!this.isPrologue) {
      var _fgP = (this.imgs && this.imgs.fg_arena_pillars) || (FCL.LOADER && FCL.LOADER.cache && FCL.LOADER.cache.fg_arena_pillars);
      if (_fgP && _fgP.complete && _fgP.naturalWidth > 0) {
        var _pOx = Math.sin((this.t || 0) * 0.35) * 3.5;
        var _padW = Math.round(w * 0.038);
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.88;
        ctx.drawImage(_fgP, -_padW + _pOx, -4, w + _padW * 2, h + 8);
        ctx.restore();
      }
    }
    // v16.24 Step 17: World-Space Mythic Sky Monuments (BEHIND fighters so heroes & bosses silhouette cleanly in front!)
    if (this.phase !== 'finisher' && this.phase !== 'ended') {
      if (this.timeStopT > 0) {
        var tsSky = Math.min(1, this.timeStopT / 0.55);
        var clX = w * 0.66, clY = h * 0.36, clR = Math.min(w, h) * 0.32;
        ctx.save();
        ctx.translate(clX, clY);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.28 * tsSky;
        ctx.strokeStyle = '#ffd866';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, clR, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#4cf4ff';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, clR * 0.82, 0, Math.PI * 2); ctx.stroke();
        for (var ck = 0; ck < 12; ck++) {
          var ca = (ck * Math.PI) / 6;
          var inK = (ck % 3 === 0) ? 0.72 : 0.84;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ca) * clR * inK, Math.sin(ca) * clR * inK);
          ctx.lineTo(Math.cos(ca) * clR, Math.sin(ca) * clR);
          ctx.stroke();
        }
        ctx.strokeStyle = '#fff4b8';
        ctx.lineWidth = 3.0;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -clR * 0.64); ctx.stroke();
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(clR * 0.14, -clR * 0.42); ctx.stroke();
        ctx.restore();
      }
      if (this.domainFx && this.domainFx.t > 0 && this.domainFx.kind === 'mythic_morra') {
        var dfS = this.domainFx;
        var dfF = dfS.t / Math.max(0.01, dfS.max || 2.35);
        var dfA = Math.sin(Math.min(1, (1 - dfF) * 5.0) * Math.PI * 0.5) * Math.min(1, dfF * 2.2);
        var ex = w * 0.64, ey = h * 0.28, eR = Math.min(w, h) * 0.18;
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.74 * dfA;
        ctx.fillStyle = '#070208';
        ctx.beginPath(); ctx.arc(ex, ey, eR, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.88 * dfA;
        ctx.strokeStyle = '#ff284c';
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(ex, ey, eR + 1.5, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#46ffd2';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(ex, ey, eR * 1.24, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (this.domainFx && this.domainFx.t > 0 && this.domainFx.kind === 'mythic_hephaestion') {
        // Blast-Furnace Molten Sky Dome & Solar Forge Pillars BEHIND fighters!
        var hfS = this.domainFx;
        var hfF = hfS.t / Math.max(0.01, hfS.max || 2.35);
        var hfA = Math.sin(Math.min(1, (1 - hfF) * 5.0) * Math.PI * 0.5) * Math.min(1, hfF * 2.2);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = hfA;
        var hfKey = w + 'x' + h;
        if (!this._hfSkyGrad || this._hfGradKey !== hfKey) {
          var fgSky = ctx.createRadialGradient(w * 0.65, h * 0.66, 12, w * 0.65, h * 0.66, Math.max(w, h) * 0.56);
          fgSky.addColorStop(0, 'rgba(255, 226, 108, 0.46)');
          fgSky.addColorStop(0.45, 'rgba(255, 104, 24, 0.28)');
          fgSky.addColorStop(1, 'rgba(0, 0, 0, 0)');
          var rayGrad = ctx.createLinearGradient(0, 0, 0, h * 0.82);
          rayGrad.addColorStop(0, 'rgba(255, 224, 118, 0.28)');
          rayGrad.addColorStop(0.55, 'rgba(255, 138, 36, 0.14)');
          rayGrad.addColorStop(1, 'rgba(255, 96, 18, 0)');
          this._hfSkyGrad = fgSky;
          this._hfRayGrad = rayGrad;
          this._hfGradKey = hfKey;
        }
        ctx.fillStyle = this._hfSkyGrad;
        ctx.fillRect(0, 0, w, h);
        // 3 soft tapered diagonal molten forge god-rays (cached gradient, 0 allocs!)
        ctx.fillStyle = this._hfRayGrad;
        for (var fpI = 0; fpI < 3; fpI++) {
          var topX = w * (0.48 + fpI * 0.16);
          var botX = topX + w * 0.07;
          ctx.beginPath();
          ctx.moveTo(topX - 10, 0);
          ctx.lineTo(topX + 14, 0);
          ctx.lineTo(botX + 42, h * 0.82);
          ctx.lineTo(botX - 28, h * 0.82);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }
    // v17.1 (1.4): Guilty Gear Strive Dramatic Translucent 'ПЕРЕХВАТ!' Counter Watermark BEHIND fighters!
    if (this.counterBanner && this.counterBanner.life > 0 && !this.duoCine && !this.eyeClash) {
      var cb = this.counterBanner;
      var cbp = 1 - (cb.life / Math.max(0.01, cb.max || 0.46));
      var cbA = (cbp < 0.18 ? (cbp / 0.18) : (1 - (cbp - 0.18) / 0.82)) * 0.32;
      var cbSc = cbp < 0.16 ? (1.35 - (cbp / 0.16) * 0.35) : (1.0 + (cbp - 0.16) * 0.06);
      ctx.save();
      ctx.translate(w * 0.50, h * 0.44);
      ctx.rotate(-0.045);
      ctx.scale(cbSc, cbSc);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, cbA);
      ctx.font = 'italic 900 ' + Math.round(Math.min(82, w * 0.095)) + 'px "FCSerif", Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.0;
      ctx.strokeText(cb.text, 0, 0);
      ctx.fillStyle = cb.col || '#4ce8ff';
      ctx.fillText(cb.text, 0, 0);
      ctx.restore();
    }
    // v18.1.2 Atmospheric Depth Haze between far background & fighter plane (Reverse:1999 / AFK Journey depth!)
    var hzBg = (this.cfg && this.cfg.bg) || 'bg_lava';
    var hzTop = Math.round(h * 0.34);
    var hzBot = Math.round(h * 0.84);
    var hzCol = (hzBg === 'bg_cryo') ? 'rgba(90, 210, 245, 0.13)'
              : ((hzBg === 'bg_void' || hzBg === 'bg_astral' || hzBg === 'ui_bg_rift') ? 'rgba(148, 66, 224, 0.13)'
              : (hzBg === 'bg_prime' ? 'rgba(245, 198, 92, 0.11)' : 'rgba(245, 96, 32, 0.13)'));
    var hzGrad = this.getLinearGrad(ctx, 'depthHaze|' + hzBg + '|' + h, 0, hzTop, 0, hzBot, [
      [0, 'rgba(0,0,0,0)'],
      [0.45, hzCol],
      [1, 'rgba(0,0,0,0)']
    ]);
    ctx.save();
    ctx.fillStyle = hzGrad;
    ctx.fillRect(0, hzTop, w, hzBot - hzTop);
    ctx.restore();
    if (this.renderBiomeBackdropFx) this.renderBiomeBackdropFx(ctx, w, h);
    this.renderUnitsAndHud(ctx, w, h);
    if (this.renderWeather) this.renderWeather(ctx, w, h);
    if (this.renderArenaForeground) this.renderArenaForeground(ctx, w, h);
    this.renderDepthBokeh(ctx, w, h);
    this.renderCombatVfx(ctx, w, h);
    if (this.shadowScytheFx && this.shadowScytheFx.length) {
      for (var sfi = 0; sfi < this.shadowScytheFx.length; sfi++) {
        var sf = this.shadowScytheFx[sfi];
        var sp = 1 - (sf.life / Math.max(0.01, sf.max || 0.44));
        var sA = Math.sin(Math.min(1, sp * 3.2) * Math.PI * 0.5) * Math.max(0, 1 - sp);
        var rad = 36 + sp * 46;
        ctx.save();
        ctx.translate(sf.x, sf.y);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = sA * 0.94;
        ctx.lineCap = 'round';
        ctx.strokeStyle = sf.rage ? '#ff1e46' : '#ff385c';
        ctx.lineWidth = (1 - sp * 0.55) * 9.5;
        ctx.beginPath();
        ctx.arc(-12, 8, rad, -1.35 + sp * 0.35, 0.55 + sp * 0.25);
        ctx.stroke();
        ctx.strokeStyle = '#46ffd2';
        ctx.lineWidth = (1 - sp * 0.55) * 7.0;
        ctx.beginPath();
        ctx.arc(12, -8, rad * 0.92, 1.85 - sp * 0.35, 3.65 - sp * 0.25);
        ctx.stroke();
        ctx.strokeStyle = '#fff8ec';
        ctx.lineWidth = (1 - sp * 0.65) * 3.0;
        ctx.beginPath();
        ctx.arc(-12, 8, rad, -1.15 + sp * 0.35, 0.35 + sp * 0.25);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (this.timeRewindFx && this.timeRewindFx.t > 0) {
      var rf = this.timeRewindFx;
      var rp = 1 - (rf.t / Math.max(0.01, rf.max || 1.15));
      var rA = Math.sin(Math.min(1, rp * 4.0) * Math.PI * 0.5) * Math.max(0, 1 - rp);
      var rR = 26 + rp * 54;
      ctx.save();
      ctx.translate(rf.x, rf.y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = rA * 0.92;
      ctx.strokeStyle = '#4cf4ff';
      ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.arc(0, 0, rR, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd866';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(0, 0, rR * 0.70, 0, Math.PI * 2); ctx.stroke();
      // Counter-clockwise spinning clock hands!
      var revAng = -rp * Math.PI * 5.5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(Math.cos(revAng) * rR * 0.68, Math.sin(revAng) * rR * 0.68);
      ctx.moveTo(0, 0); ctx.lineTo(Math.cos(revAng * 0.45) * rR * 0.46, Math.sin(revAng * 0.45) * rR * 0.46);
      ctx.stroke();
      ctx.restore();
    }

    // Exit World-Space Camera Zoom/Shake -> Render Screen-Space Cinematic Overlays at 1:1 Viewport!
    ctx.restore();
    this.renderScreenOverlays(ctx, w, h);
    if (this.skillTag && this.skillTag.life > 0 && !this.cutIn && !this.duoCutIn && this.phase !== 'duo_cinematic' && this.phase !== 'boss_phase2' && this.phase !== 'finisher') {
      this.renderSkillTag(ctx, w, h);
    }
    var styleBlocked = Boolean(this.cutIn || this.duoCutIn || this.bossIntro || this.phase === 'duo_cinematic' || this.phase === 'duo_eye_clash' || this.phase === 'boss_phase2' || this.phase === 'finisher' || this.phase === 'ended');
    if (!styleBlocked && this.renderStyleHud && ((this.stylePts || 0) > 0 || (this.styleFeed && this.styleFeed.length))) {
      this.renderStyleHud(ctx, w, h);
    }
    // v16.23 Step 16: Mythic Domain Expansion Tint & Chronos-0 Time-Stop Clockface Overlay (60 FPS, 0 shadowBlur)
    if (this.domainFx && this.domainFx.t > 0 && this.phase !== 'finisher' && this.phase !== 'ended') {
      var df = this.domainFx;
      var dfrac = df.t / Math.max(0.01, df.max || 2.35);
      var dA = Math.sin(Math.min(1, (1 - dfrac) * 5.0) * Math.PI * 0.5) * Math.min(1, dfrac * 2.2);
      ctx.save();
      var domKey = (df.kind || 'def') + '_' + w + 'x' + h;
      if (!this._domGradCache) this._domGradCache = {};
      var domG = this._domGradCache[domKey];
      if (!domG) {
        domG = ctx.createRadialGradient(w * 0.52, h * 0.48, Math.min(w, h) * 0.18, w * 0.52, h * 0.48, Math.max(w, h) * 0.72);
        domG.addColorStop(0, 'rgba(0,0,0,0)');
        domG.addColorStop(0.70, df.kind === 'mythic_morra' ? 'rgba(130,12,38,0.28)' : (df.kind === 'mythic_hephaestion' ? 'rgba(168,54,8,0.28)' : 'rgba(18,52,118,0.28)'));
        domG.addColorStop(1, df.kind === 'mythic_morra' ? 'rgba(42,6,18,0.58)' : (df.kind === 'mythic_hephaestion' ? 'rgba(64,18,4,0.58)' : 'rgba(14,16,58,0.58)'));
        this._domGradCache[domKey] = domG;
      }
      ctx.globalAlpha = dA;
      ctx.fillStyle = domG;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = df.col1 || '#4cf4ff';
      ctx.globalAlpha = 0.24 * dA;
      ctx.lineWidth = 2.0;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.restore();
    }
    if (this.timeStopT > 0 && this.phase !== 'finisher' && this.phase !== 'ended' && !this.eyeClash && !this.duoCine) {
      var tsEnv = Math.min(1, this.timeStopT / 0.55);
      ctx.save();
      ctx.fillStyle = 'rgba(14, 34, 68, ' + (0.22 * tsEnv).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      // v18.5.1 Forged Combat Event Banner for Chronos-0 Time-Stop (zero neon CSS roundRect!)
      var tsTxt = 'СТОП-ВРЕМЯ • ' + this.timeStopT.toFixed(1) + 'с';
      ctx.font = '900 11px "FCSerif", Georgia, serif';
      var tw = ctx.measureText(tsTxt).width;
      var tsBanner = this.imgs && this.imgs.ui_combat_banner;
      var cxTs = Math.round(w * 0.5);
      var cyTs = 24;
      ctx.globalAlpha = 0.96 * tsEnv;
      if (tsBanner && tsBanner.complete && tsBanner.naturalWidth > 0) {
        var bwTs = Math.max(188, Math.round(tw + 74));
        var bhTs = Math.max(34, Math.min(44, Math.round(bwTs * (tsBanner.naturalHeight / tsBanner.naturalWidth))));
        ctx.drawImage(tsBanner, cxTs - bwTs * 0.5, cyTs - bhTs * 0.5, bwTs, bhTs);
      } else {
        var pw = Math.max(146, Math.round(tw + 36));
        this.roundRect(ctx, cxTs - pw * 0.5, cyTs - 11, pw, 22, 6);
        ctx.fillStyle = 'rgba(14, 18, 30, 0.94)'; ctx.fill();
        ctx.strokeStyle = '#9e7538'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.0; ctx.strokeStyle = '#070403';
      ctx.strokeText(tsTxt, cxTs, cyTs + 0.5);
      ctx.fillStyle = '#bff4ff';
      ctx.fillText(tsTxt, cxTs, cyTs + 0.5);
      ctx.restore();
    }
    // v18.5.6 Darkest Dungeon / Hades Low-Squad-HP & Death's Door Crimson Heartbeat Vignette!
    if (this.phase !== 'finisher' && this.phase !== 'ended' && this.phase !== 'duo_cinematic') {
      var lowHpK = 0;
      if (this.heroes && this.heroes.length) {
        var hpNow = 0, hpMax = 0, aliveN = 0;
        for (var hi0 = 0; hi0 < this.heroes.length; hi0++) {
          var hh0 = this.heroes[hi0];
          if (hh0 && hh0.alive) { hpNow += Math.max(0, hh0.hp || 0); hpMax += Math.max(1, hh0.maxHp || 1); aliveN++; }
        }
        var avgPct = (hpMax > 0 && aliveN > 0) ? (hpNow / hpMax) : 1;
        if (avgPct > 0 && avgPct < 0.28) {
          lowHpK = Math.min(1, (0.28 - avgPct) / 0.20);
          if (!this._lowHpBeatAt || (this.t - this._lowHpBeatAt) > 2.4) {
            this._lowHpBeatAt = this.t;
            if (FCL.AUDIO && FCL.AUDIO.subDrop && FCL.AUDIO.sfxOn) {
              FCL.AUDIO.subDrop(62, 32, 0.16, 0.18 * lowHpK, 0, 0);
              FCL.AUDIO.subDrop(54, 28, 0.19, 0.22 * lowHpK, 0.19, 0);
            }
          }
        }
      }
      var ddK = (this.deathDoorT > 0) ? Math.min(1, this.deathDoorT / 0.85) : 0;
      var vigK = Math.max(ddK, lowHpK * 0.72);
      if (vigK > 0.02) {
        if (!this._crimsonVigStamp) {
          var vc = document.createElement('canvas');
          vc.width = 128; vc.height = 128;
          var vctx = vc.getContext('2d');
          var vgr = vctx.createRadialGradient(64, 64, 34, 64, 64, 82);
          vgr.addColorStop(0, 'rgba(0,0,0,0)');
          vgr.addColorStop(0.62, 'rgba(148, 8, 24, 0.36)');
          vgr.addColorStop(1, 'rgba(204, 12, 38, 0.92)');
          vctx.fillStyle = vgr;
          vctx.fillRect(0, 0, 128, 128);
          this._crimsonVigStamp = vc;
        }
        var hb = 0.52 + 0.48 * Math.abs(Math.sin(this.t * (ddK > 0 ? 10.5 : 5.4)));
        ctx.save();
        ctx.globalAlpha = Math.min(0.62, 0.52 * vigK * hb);
        ctx.drawImage(this._crimsonVigStamp, 0, 0, w, h);
        ctx.restore();
      }
    }
    // v16.6: Boss Phase 2 Elemental Screen Rift Fracture Border (Astral / Magma / Frost)
    var enrBoss = this.enemies && this.enemies.find(function(e) { return e.alive && e.isBoss && e.enraged; });
    // v18: Smooth Phase-2 per-biome atmosphere & lighting shift (lava / cryo / void / storm)
    var _enrTarget = enrBoss ? 1 : 0;
    this._v18EnrMix = (this._v18EnrMix || 0) + (_enrTarget - (this._v18EnrMix || 0)) * (1 - Math.exp(-3.2 * 0.016));
    if (this._v18EnrMix > 0.02 && this.phase !== 'duo_cinematic' && this.phase !== 'duo_eye_clash' && this.phase !== 'finisher') {
      var _bk = this.bgKey || (this.cfg && this.cfg.bg) || 'bg_lava';
      var _p2Col = (_bk === 'bg_cryo') ? '24,132,226' : ((_bk === 'bg_void' || _bk === 'bg_astral') ? '138,34,212' : ((_bk === 'bg_storm') ? '34,174,218' : ((_bk === 'bg_dragon') ? '222,126,24' : '204,38,14')));
      var _pulse = 0.78 + Math.sin(this.t * 4.5) * 0.22;
      ctx.save();
      ctx.fillStyle = 'rgba(' + _p2Col + ',' + (this._v18EnrMix * 0.14 * _pulse).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (enrBoss && this.phase !== 'duo_cinematic' && this.phase !== 'duo_eye_clash' && this.phase !== 'finisher') {
      this.renderBossPhase2Fracture(ctx, w, h, enrBoss);
    }
    // v18: Crisp 1-2 frame white-gold impact flash on crits / heavy hits / BREAK (0 shadowBlur, 0 ctx.filter)
    if (this.impactFrameT > 0.032 && this.phase !== 'duo_cinematic' && this.phase !== 'duo_eye_clash') {
      var _ifA = Math.min(0.32, (this.impactFrameT - 0.032) * 5.2);
      ctx.save();
      ctx.fillStyle = (this.impactKind === 'gold') ? ('rgba(255,244,205,' + _ifA.toFixed(3) + ')') : ('rgba(255,252,240,' + (_ifA * 0.85).toFixed(3) + ')');
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    // Stage 3.2: Cached Focus Vignette during Overforge x3 or Boss Phase 2 Awakening
    if ((this.boostLv >= 3 && this.phase === 'player_input') || this.phase === 'boss_phase2' || (this.slowMo && this.slowMo.dur > 0)) {
      if (!this._focusVigStamp) {
        var fvc = document.createElement('canvas'); fvc.width = 160; fvc.height = 90;
        var fvx = fvc.getContext('2d');
        var fvg = fvx.createRadialGradient(80, 45, 32, 80, 45, 88);
        fvg.addColorStop(0, 'rgba(6, 3, 5, 0)');
        fvg.addColorStop(0.68, 'rgba(6, 3, 5, 0.24)');
        fvg.addColorStop(1, 'rgba(6, 3, 5, 0.72)');
        fvx.fillStyle = fvg; fvx.fillRect(0, 0, 160, 90);
        this._focusVigStamp = fvc;
      }
      ctx.save();
      ctx.globalAlpha = this.phase === 'boss_phase2' ? 0.85 : (0.58 + Math.sin(this.t * 4.2) * 0.12);
      ctx.drawImage(this._focusVigStamp, 0, 0, w, h);
      ctx.restore();
    }
    // Stage 3.2: Soft chamber-seam cinema dip during wave_transition (0.28s smoky peak around midpoint)
    if (this.phase === 'wave_transition' && this.waveTransDur > 0) {
      var wtP = Math.min(1, Math.max(0, this.waveTransT / this.waveTransDur));
      if (wtP > 0.34 && wtP < 0.66) {
        var dipA = Math.sin(((wtP - 0.34) / 0.32) * Math.PI) * 0.56;
        ctx.save();
        ctx.fillStyle = 'rgba(5, 3, 4, ' + dipA.toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
    // v16.6: Persona 5 / Anime Finisher Freeze-Frame Poster on Boss / Wave Kill!
    if (this.phase === 'finisher' && this.finisherT > 0) {
      this.renderFinisherPoster(ctx, w, h);
    }
    // Stage 6.3: Dark Souls / Forge of Colossi Chapter Location Title Card on first entry!
    if (this.chapterTitleCard && !this.cutIn && !this.duoCutIn && this.phase !== 'boss_intro' && this.phase !== 'boss_phase2' && this.phase !== 'duo_cinematic' && this.phase !== 'duo_eye_clash' && this.phase !== 'finisher') {
      this.renderChapterTitleCard(ctx, w, h);
    }
    // v18.5.1 Sekiro / Hades Dark-Fantasy Impact Frame (Razor Cross-Slash & Ink Contrast!)
    if (this.impactFrameT > 0) {
      ctx.save();
      var ik = this.impactKind || 'gold';
      var isParryImp = (ik === 'parry');
      var isUltSmall = (ik === 'ult' || ik === 'crit');
      var isCritInk = (ik === 'crit');
      var phase1 = this.impactFrameT > (isCritInk ? 0.027 : (isUltSmall ? 0.026 : 0.034));
      var icx = (this.impactX && isFinite(this.impactX)) ? this.impactX : (w * 0.68);
      var icy = (this.impactY && isFinite(this.impactY)) ? this.impactY : (h * 0.50);
      var colCore = isParryImp ? '#d6fbff' : '#fff8dc';
      var colGlow = isParryImp ? 'rgba(76, 232, 255, 0.56)' : (ik === 'mythic' ? 'rgba(196, 108, 255, 0.56)' : 'rgba(255, 198, 66, 0.54)');
      ctx.fillStyle = phase1
        ? (isCritInk ? 'rgba(4, 2, 7, 0.66)' : (isUltSmall ? 'rgba(6, 3, 10, 0.54)' : 'rgba(5, 3, 9, 0.76)'))
        : (isCritInk ? 'rgba(255, 248, 224, 0.34)' : (isParryImp ? 'rgba(190, 246, 255, 0.26)' : 'rgba(255, 238, 184, 0.28)'));
      ctx.fillRect(0, 0, w, h);
      var impSt = this.getGlowStamp(colCore, colGlow);
      var impR = Math.max(w, h) * (isUltSmall ? 0.34 : 0.44);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = phase1 ? 0.94 : 0.72;
      ctx.drawImage(impSt, icx - impR, icy - impR, impR * 2, impR * 2);
      // Razor-sharp crossed steel glint blades (Sekiro deflect / Hades strike!)
      ctx.fillStyle = phase1 ? colCore : '#0a050d';
      ctx.globalAlpha = phase1 ? 0.96 : 0.78;
      var slashes = isParryImp ? [-0.62, 0.74, -2.18, 2.30] : [-0.42, 0.35, -1.95, 1.88, 0.04, 3.10];
      for (var iri = 0; iri < slashes.length; iri++) {
        var ia = slashes[iri] + (phase1 ? 0 : 0.06);
        var sLen = (iri < 2 ? 0.78 : 0.42) * Math.max(w, h);
        var sHalf = (iri < 2 ? 5.2 : 2.6);
        var ca = Math.cos(ia), sa = Math.sin(ia);
        var pxN = -sa * sHalf, pyN = ca * sHalf;
        ctx.beginPath();
        ctx.moveTo(icx - ca * 18, icy - sa * 18);
        ctx.lineTo(icx + ca * 26 + pxN, icy + sa * 26 + pyN);
        ctx.lineTo(icx + ca * sLen, icy + sa * sLen);
        ctx.lineTo(icx + ca * 26 - pxN, icy + sa * 26 - pyN);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    if (this.chromaT > 0.005 && this.canvas && !(FCL.POSTFX && FCL.POSTFX.isActive && FCL.POSTFX.isActive())) {
      this.renderChromaSplit(ctx, w, h);
    }
    // Stage 3.2: Smooth 0.28s black arena entry fade from Squad Picker -> Battle
    if (this.battleEntryFadeT > 0) {
      var beA = Math.min(1, this.battleEntryFadeT / Math.max(0.01, this.battleEntryFadeMax || 0.28));
      ctx.save();
      ctx.fillStyle = 'rgba(5, 3, 4, ' + (beA * beA).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (FCL.POSTFX && FCL.POSTFX.present) {
      FCL.POSTFX.present(this.canvas, this);
    }
  },

  // v16.9: Clean Kinetic Shockwave Ring & Edge Tension Vignette (replaces blurry double-vision fake chroma!)
  renderChromaSplit(ctx, w, h) {
    try {
      var env = Math.min(1, this.chromaT / 0.16);
      var prog = 1 - env;
      var cx = (this.impactX && isFinite(this.impactX)) ? (this.impactX * this.dpr) : (this.canvas.width * 0.62);
      var cy = (this.impactY && isFinite(this.impactY)) ? (this.impactY * this.dpr) : (this.canvas.height * 0.48);
      var rad = (40 + prog * Math.max(w, h) * 0.55) * this.dpr;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255, 232, 148, ' + (0.58 * env).toFixed(3) + ')';
      ctx.lineWidth = (2.5 + env * 5.0) * this.dpr;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(196, 120, 255, ' + (0.34 * env).toFixed(3) + ')';
      ctx.lineWidth = (1.8 + env * 3.0) * this.dpr;
      ctx.beginPath(); ctx.arc(cx, cy, rad * 0.84, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } catch (e) {}
  },

  // v18.5.3 Hollow Knight / Darkest Dungeon 2 Foreground 1.35x Camera-Parallax Atmosphere (0 allocs, 60 FPS!)
  renderDepthBokeh(ctx, w, h) {
    if (this.phase === 'duo_cinematic' || this.phase === 'finisher') return;
    var bgKey = (this.cfg && this.cfg.bg) || 'bg_lava';
    var isCryo = (bgKey === 'bg_cryo');
    var isVoid = (bgKey === 'bg_astral' || bgKey === 'bg_void' || bgKey === 'ui_bg_rift');
    var colCore = isCryo ? 'rgba(210,252,255,0.42)' : (isVoid ? 'rgba(232,170,255,0.40)' : (bgKey === 'bg_prime' ? 'rgba(255,244,170,0.42)' : 'rgba(255,204,112,0.42)'));
    var colEdge = isCryo ? 'rgba(72,226,255,0.18)' : (isVoid ? 'rgba(176,82,255,0.18)' : (bgKey === 'bg_prime' ? 'rgba(255,184,54,0.18)' : 'rgba(255,92,24,0.18)'));
    var st = this.getGlowStamp(colCore, colEdge);
    var t = this.t || 0;
    var fgPanX = ((this.camFocusX || (w * 0.5)) - w * 0.5) * -0.35 + (this._shX || 0) * 1.35 - (this.runSpeed || 0) * 34;
    var fgPanY = (this._shY || 0) * 1.35;
    var fgZ = 1 + Math.max(0, (this.camZoom || 1) - 1) * 0.42;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 7; i++) {
      var depthK = 0.85 + (i % 3) * 0.25;
      var spd = (24 + (i % 3) * 16) * depthK;
      var driftX = isCryo ? (-spd * 1.15) : (spd * 0.48 + Math.sin(t * 0.9 + i * 1.4) * 14);
      var driftY = isCryo ? (spd * 0.92) : (-spd * 0.96);
      var bx = this.wrapPos(i * 197 + t * driftX + fgPanX * depthK, w + 140) - 70;
      var by = this.wrapPos(i * 131 + t * driftY + fgPanY * depthK, h + 120) - 60;
      var br = (14 + (i % 3) * 11) * fgZ;
      var edgeFade = 0.45 + 0.55 * Math.min(1, Math.abs(bx / Math.max(1, w) - 0.5) * 1.8);
      ctx.globalAlpha = (0.26 + 0.16 * Math.sin(t * 2.6 + i * 1.7)) * edgeFade;
      ctx.drawImage(st, bx - br, by - br, br * 2, br * 2);
      // Crisp bright ember/crystal nucleus on the 3 closest foreground motes
      if (i >= 4) {
        ctx.fillStyle = isCryo ? '#e6fcff' : (isVoid ? '#f2d2ff' : '#fff4c8');
        ctx.globalAlpha = 0.55 * edgeFade;
        ctx.fillRect(bx - 1.5, by - 1.5, 3, 3);
      }
    }
    ctx.restore();
  },

  renderSkillTag(ctx, w, h) {
    var st = this.skillTag;
    if (!st) return;
    var p = 1 - st.life / Math.max(0.01, st.max);
    var alpha = p < 0.14 ? (p / 0.14) : (p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1);
    var slideY = p < 0.14 ? ((1 - p / 0.14) * -10) : 0;
    var txt = (st.actor ? (st.actor.toUpperCase() + ' • ') : '') + st.text.toUpperCase();
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'italic 900 12px "FCSerif", Georgia, serif';
    var tw = ctx.measureText(txt).width;
    var pw = Math.min(w * 0.62, tw + 34);
    var ph = 24;
    var bossTopSk = (this.enemies && this.phase !== 'boss_intro') ? this.enemies.find(function(e) { return e && e.alive && e.isBoss; }) : null;
    var hasBossTop = Boolean(bossTopSk);
    var hasBossPartsSk = Boolean(bossTopSk && bossTopSk.parts && bossTopSk.parts.length);
    var cx = w * 0.50;
    var cy = (hasBossTop ? (hasBossPartsSk ? 132 : 112) : 68) + slideY;
    var bImg = this.imgs && this.imgs.ui_combat_banner;
    ctx.translate(cx, cy);
    if (bImg && bImg.complete && bImg.naturalWidth > 0) {
      var sDrawW = Math.min(w * 0.48, Math.max(206, tw + 88));
      var sDrawH = Math.max(36, Math.min(50, Math.round(sDrawW * (bImg.naturalHeight / bImg.naturalWidth))));
      ctx.drawImage(bImg, -sDrawW * 0.5, -sDrawH * 0.5, sDrawW, sDrawH);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.0; ctx.strokeStyle = '#070403';
      ctx.strokeText(txt, 0, 0.5, sDrawW * 0.66);
      ctx.fillStyle = '#fff3d2';
      ctx.fillText(txt, 0, 0.5, sDrawW * 0.66);
    } else {
      var hw = pw * 0.5, hh = ph * 0.5, cut = 8;
      ctx.beginPath();
      ctx.moveTo(-hw + cut, -hh); ctx.lineTo(hw - cut, -hh); ctx.lineTo(hw, 0);
      ctx.lineTo(hw - cut, hh); ctx.lineTo(-hw + cut, hh); ctx.lineTo(-hw, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(12, 7, 10, 0.88)'; ctx.fill();
      ctx.lineWidth = 2.0; ctx.strokeStyle = st.col || '#ffd84a'; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff5d6';
      ctx.fillText(txt, 0, 0.5, pw - 20);
    }
    ctx.restore();
  },

  // v16.14: 12-Strip Mesh Sprite Deformation (Gaussian torso impact buckle + planted-boots wind sway!)
  drawStripDeformedSprite(ctx, img, drawX, drawY, drawW, drawH, bendPx, waveAmp, wavePhase) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) {
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      return;
    }
    var strips = 8;
    for (var s = 0; s < strips; s++) {
      var frac = (s + 0.5) / strips;
      var plantK = Math.max(0, 1.0 - Math.pow(frac, 2.2));
      var impactBell = Math.exp(-Math.pow((frac - 0.46) / 0.24, 2));
      var dx = bendPx * impactBell * plantK + Math.sin(wavePhase + frac * 4.4) * waveAmp * plantK;
      var sy0 = Math.round((s * ih) / strips);
      var sy1 = Math.round(((s + 1) * ih) / strips);
      var dy0 = Math.round(drawY + (s * drawH) / strips);
      var dy1 = Math.round(drawY + ((s + 1) * drawH) / strips);
      if (sy1 > sy0 && dy1 > dy0) {
        ctx.drawImage(img, 0, sy0, iw, sy1 - sy0, drawX + dx, dy0, drawW, dy1 - dy0);
      }
    }
  },

  // Stage R2: True 2.5px Silhouette-Subtraction Directional Contour Rim-Light (ZERO cellophane film over faces/armor!)
  renderSpriteRimAndSheen(ctx, img, drawX, drawY, drawW, drawH, side, rimCol, rimAlpha, doSheen, sheenPhase) {
    if (!img || !img.complete || !(img.naturalWidth || img.width)) return;
    try {
      if (!this._sheenCvs) {
        this._sheenCvs = document.createElement('canvas');
        this._sheenCvs.width = 144;
        this._sheenCvs.height = 144;
        this._sheenCtx = this._sheenCvs.getContext('2d');
      }
      var sc = this._sheenCvs, sctx = this._sheenCtx;
      var cw = sc.width, ch = sc.height;
      var pad = 4;
      var rw = cw - pad * 2, rh = ch - pad * 2;
      // Offset direction toward the arena center/light (heroes lit on right facing center, enemies on left facing center)
      var dx = (side === 'hero') ? -3.0 : 3.0;
      var dy = 1.6;

      sctx.globalCompositeOperation = 'source-over';
      sctx.globalAlpha = 1;
      sctx.clearRect(0, 0, cw, ch);
      sctx.drawImage(img, pad, pad, rw, rh);
      sctx.globalCompositeOperation = 'source-in';
      sctx.fillStyle = rimCol || '#ffd285';
      sctx.fillRect(0, 0, cw, ch);
      sctx.globalCompositeOperation = 'destination-out';
      sctx.drawImage(img, pad + dx, pad + dy, rw, rh);
      sctx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.92, Math.max(0.18, rimAlpha * 1.95));
      var padX = drawW * (pad / rw);
      var padY = drawH * (pad / rh);
      ctx.drawImage(sc, drawX - padX, drawY - padY, drawW + padX * 2, drawH + padY * 2);

      if (doSheen) {
        if (!this._sheenBarStamp) {
          var sb = document.createElement('canvas'); sb.width = 48; sb.height = 148;
          var sbx = sb.getContext('2d');
          var sbg = sbx.createLinearGradient(0, 0, 48, 0);
          sbg.addColorStop(0, 'rgba(255,255,255,0)');
          sbg.addColorStop(0.38, 'rgba(255,232,168,0.44)');
          sbg.addColorStop(0.50, 'rgba(255,255,255,0.82)');
          sbg.addColorStop(0.62, 'rgba(255,232,168,0.44)');
          sbg.addColorStop(1, 'rgba(255,255,255,0)');
          sbx.fillStyle = sbg; sbx.fillRect(0, 0, 48, 148);
          this._sheenBarStamp = sb;
        }
        var sp = (sheenPhase % 1.0);
        var sx0 = -cw * 0.30 + sp * (cw * 1.6);
        sctx.clearRect(0, 0, cw, ch);
        sctx.save();
        sctx.globalAlpha = 0.34;
        sctx.translate(sx0, ch * 0.5);
        sctx.rotate(0.785);
        sctx.drawImage(this._sheenBarStamp, -24, -74, 48, 148);
        sctx.restore();
        sctx.globalCompositeOperation = 'destination-in';
        sctx.drawImage(img, pad, pad, rw, rh);
        sctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.85;
        ctx.drawImage(sc, drawX - padX, drawY - padY, drawW + padX * 2, drawH + padY * 2);
      }
      ctx.restore();
    } catch (e) {}
  },

  // v18.5.5 REAL Forged Obsidian-Magma Screen-Edge Art Overlay on Boss Phase 2 (Doom / Diablo IV Rage!)
  renderBossPhase2Fracture(ctx, w, h, boss) {
    var isAstral = (boss.id === 'boss_astral' || boss.id === 'boss_void');
    var isCryo = (boss.id === 'boss_cryo');
    var colMain = isAstral ? '#c45cff' : (isCryo ? '#48e8ff' : '#ff4b24');
    var pulse = 0.66 + 0.34 * Math.sin(this.t * 4.8);
    ctx.save();
    // Subtle elemental radial edge tension wash (cached, 0 allocs/frame)
    var egKey = (isAstral ? 'a' : (isCryo ? 'c' : 'f')) + '_' + w + 'x' + h;
    if (!this._p2EdgeCache) this._p2EdgeCache = {};
    var eg = this._p2EdgeCache[egKey];
    if (!eg) {
      eg = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.36, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
      eg.addColorStop(0, 'rgba(0,0,0,0)');
      eg.addColorStop(1, isAstral ? 'rgba(120,24,185,0.28)' : (isCryo ? 'rgba(24,160,210,0.26)' : 'rgba(190,28,16,0.26)'));
      this._p2EdgeCache[egKey] = eg;
    }
    ctx.globalAlpha = pulse;
    ctx.fillStyle = eg;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;

    var rageImg = this.imgs && this.imgs.ui_boss_rage_overlay;
    if (rageImg && rageImg.complete && rageImg.naturalWidth > 0) {
      // Gentle breathing pulse & corner anchor (center 75% stays 100% unobstructed!)
      var rSc = 1.0 + (1 - pulse) * 0.018;
      var rw = w * rSc, rh = h * rSc;
      ctx.globalAlpha = 0.72 + pulse * 0.22;
      ctx.drawImage(rageImg, (w - rw) * 0.5, (h - rh) * 0.5, rw, rh);
      // Elemental tint sheen over corners for Cryo / Void / Astral bosses
      if (isAstral || isCryo) {
        var cSt = this.getGlowStamp(colMain, null);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.34 * pulse;
        var crR = Math.min(w, h) * 0.34;
        ctx.drawImage(cSt, -crR * 0.5, -crR * 0.5, crR * 1.4, crR * 1.4);
        ctx.drawImage(cSt, w - crR * 0.9, -crR * 0.5, crR * 1.4, crR * 1.4);
        ctx.drawImage(cSt, -crR * 0.5, h - crR * 0.9, crR * 1.4, crR * 1.4);
        ctx.drawImage(cSt, w - crR * 0.9, h - crR * 0.9, crR * 1.4, crR * 1.4);
      }
    }
    ctx.restore();
  },

  // v16.17 Step 1.3: Unified Prestige-Skin-Aware Sprite Resolver (Arena, HD Duo Ult, Duo Banner & Finisher Poster!)
  getUnitSpriteImg(u, wantAtk) {
    if (!u || !this.imgs) return null;
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var self = this;
    function getOrWarm(k) {
      if (!k) return null;
      var im = self.imgs[k];
      if (!im && A[k]) {
        im = new Image();
        im.src = A[k];
        self.imgs[k] = im;
      }
      return (im && im.complete && im.naturalWidth > 0) ? im : null;
    }
    if (u.side === 'hero' && u.skin) {
      if (wantAtk) {
        var skAtk = getOrWarm(u.skin + '_atk');
        if (skAtk) return skAtk;
      }
      var skIdle = getOrWarm(u.skin);
      if (skIdle) return skIdle;
    }
    if (wantAtk) {
      var baseAtk = getOrWarm(u.asset + '_atk');
      if (baseAtk) return baseAtk;
    }
    return getOrWarm(u.asset);
  },

  // v16.6: Persona 5 / Anime Finisher Freeze-Frame Poster ('КОЛОСС ПОВЕРЖЕН!' + Killer HD Sprite + MVP)
  // Stage 6.3: Non-blocking Dark-Fantasy Chapter Entry Title Card (0 per-frame gradient allocs!)
  renderChapterTitleCard(ctx, w, h) {
    var ct = this.chapterTitleCard;
    if (!ct) return;
    var t = ct.t || 0;
    var dur = Math.max(0.5, ct.dur || 2.65);
    var inDur = 0.38;
    var outDur = 0.62;
    var inP = Math.min(1, t / inDur);
    var inEase = 1 - Math.pow(1 - inP, 3);
    var outA = t > (dur - outDur) ? Math.max(0, (dur - t) / outDur) : 1;
    var alpha = Math.min(inEase, outA);
    if (alpha <= 0.01) return;

    var cy = Math.round(h * 0.34);
    var col = ct.col || '#ffd84a';
    var bandH = Math.round(Math.max(62, Math.min(82, h * 0.20)));
    var railW = Math.round(Math.min(w * 0.66, 480) * (0.25 + 0.75 * inEase));

    ctx.save();
    ctx.globalAlpha = alpha;

    var bgG = this.getLinearGrad(ctx, 'chCardBg|' + w, w * 0.06, 0, w * 0.94, 0, [
      [0, 'rgba(6, 3, 4, 0)'],
      [0.20, 'rgba(8, 4, 6, 0.84)'],
      [0.80, 'rgba(8, 4, 6, 0.84)'],
      [1, 'rgba(6, 3, 4, 0)']
    ]);
    ctx.fillStyle = bgG;
    ctx.fillRect(0, cy - bandH * 0.5, w, bandH);

    var glowSt = this.getGlowStamp('#fff2c4', col);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.24;
    ctx.drawImage(glowSt, w * 0.5 - 150, cy - 34, 300, 68);
    ctx.restore();

    var railG = this.getLinearGrad(ctx, 'chCardRail|' + w + '|' + col, w * 0.5 - 240, 0, w * 0.5 + 240, 0, [
      [0, 'rgba(255, 224, 140, 0)'],
      [0.18, col],
      [0.50, '#fff4cc'],
      [0.82, col],
      [1, 'rgba(255, 224, 140, 0)']
    ]);
    ctx.fillStyle = railG;
    ctx.fillRect(w * 0.5 - railW * 0.5, cy - bandH * 0.5 + 1, railW, 1.8);
    ctx.fillRect(w * 0.5 - railW * 0.5, cy + bandH * 0.5 - 2.8, railW, 1.8);

    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.moveTo(w * 0.5, cy - bandH * 0.5 - 3.5);
    ctx.lineTo(w * 0.5 + 5, cy - bandH * 0.5 + 1.5);
    ctx.lineTo(w * 0.5, cy - bandH * 0.5 + 6.5);
    ctx.lineTo(w * 0.5 - 5, cy - bandH * 0.5 + 1.5);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var shiftY = (1 - inEase) * 6;

    ctx.font = '900 ' + Math.round(Math.max(10, Math.min(12.5, h * 0.031))) + 'px "FCNarrow", sans-serif';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#070304';
    ctx.strokeText(ct.kicker, w * 0.5, cy - bandH * 0.27 + shiftY);
    ctx.fillStyle = col;
    ctx.fillText(ct.kicker, w * 0.5, cy - bandH * 0.27 + shiftY);

    ctx.font = 'italic 900 ' + Math.round(Math.max(20, Math.min(30, h * 0.072))) + 'px "FCSerif", Georgia, serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#070303';
    ctx.strokeText(ct.title, w * 0.5, cy + 1 + shiftY, w * 0.82);
    ctx.fillStyle = '#fff5d4';
    ctx.fillText(ct.title, w * 0.5, cy + 1 + shiftY, w * 0.82);

    if (ct.sub) {
      ctx.font = '700 ' + Math.round(Math.max(9.5, Math.min(11.5, h * 0.028))) + 'px "FCNarrow", sans-serif';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#070304';
      ctx.strokeText(ct.sub, w * 0.5, cy + bandH * 0.30 + shiftY, w * 0.84);
      ctx.fillStyle = '#e8d2ab';
      ctx.fillText(ct.sub, w * 0.5, cy + bandH * 0.30 + shiftY, w * 0.84);
    }
    ctx.restore();
  },

  renderFinisherPoster(ctx, w, h) {
    var maxT = this.finisherMaxT || 2.60;
    var elapsed = Math.max(0, maxT - this.finisherT);
    var enter = Math.min(1, elapsed / 0.34);
    var ease = 1 - Math.pow(1 - enter, 3);
    var hadBoss = this.enemies && this.enemies.some(function(e) { return e.isBoss; });
    var killer = this.lastKiller || this.heroes.find(function(hh) { return hh.alive; }) || this.heroes[0];
    var mvp = killer, mvpDmg = 0;
    if (this.battleStats && this.battleStats.unitMetrics) {
      var um = this.battleStats.unitMetrics;
      this.heroes.forEach(function(hh) {
        var m = um[hh.id];
        if (m && m.dmgDealt > mvpDmg) { mvpDmg = m.dmgDealt; mvp = hh; }
      });
    }
    ctx.save();
    ctx.fillStyle = 'rgba(10, 4, 8, ' + (0.62 * ease).toFixed(3) + ')';
    ctx.fillRect(0, 0, w, h);
    var bandTop = h * 0.22, bandBot = h * 0.78;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, bandTop + 18);
    ctx.lineTo(w, bandTop - 18);
    ctx.lineTo(w, bandBot - 18);
    ctx.lineTo(0, bandBot + 18);
    ctx.closePath();
    ctx.clip();
    var finKey = w + '_' + Math.round(bandTop) + '_' + Math.round(bandBot);
    if (!this._finBgGrad || this._finBgKey !== finKey) {
      var bgG = ctx.createLinearGradient(0, bandTop, w, bandBot);
      bgG.addColorStop(0, '#1c0908');
      bgG.addColorStop(0.55, '#3b110d');
      bgG.addColorStop(1, '#120612');
      this._finBgGrad = bgG;
      this._finBgKey = finKey;
    }
    ctx.fillStyle = this._finBgGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 212, 72, 0.24)';
    ctx.lineWidth = 2;
    for (var li = 0; li < 12; li++) {
      var ly = bandTop - 10 + li * ((bandBot - bandTop) / 11);
      ctx.beginPath();
      ctx.moveTo(-20, ly + 18);
      ctx.lineTo(w + 20, ly - 18);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#ffd84a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, bandTop + 18); ctx.lineTo(w, bandTop - 18);
    ctx.moveTo(0, bandBot + 18); ctx.lineTo(w, bandBot - 18);
    ctx.stroke();
    if (killer) {
      var kImg = this.getUnitSpriteImg ? this.getUnitSpriteImg(killer, true) : (this.imgs[killer.asset + '_atk'] || this.imgs[killer.asset]);
      if (kImg && kImg.complete && kImg.naturalWidth > 0) {
        var kh = Math.round(h * 0.84);
        var kw = Math.round(kh * (kImg.naturalWidth / kImg.naturalHeight));
        var kx = -kw + (kw + w * 0.04) * ease;
        var ky = h * 0.50 - kh * 0.48;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var kGlow = this.getGlowStamp('#ffd84a', (killer.skinCol || '#ff5a1f'));
        ctx.globalAlpha = 0.65 * ease;
        ctx.drawImage(kGlow, kx - kw * 0.15, ky - kh * 0.1, kw * 1.3, kh * 1.2);
        ctx.restore();
        ctx.drawImage(kImg, kx, ky, kw, kh);
      }
    }
    var tx = w * 0.63 + (1 - ease) * 140;
    var ty = h * 0.43;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(-0.045);
    var titleTxt = hadBoss ? 'КОЛОСС ПОВЕРЖЕН!' : 'ПОБЕДА!';
    ctx.font = 'italic 900 ' + Math.round(Math.max(26, Math.min(44, h * 0.11))) + 'px "FCSerif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#090306';
    ctx.strokeText(titleTxt, 0, 0);
    if (!this._finisherTitleGrad) {
      var tg = ctx.createLinearGradient(0, -22, 0, 22);
      tg.addColorStop(0, '#fff7c2');
      tg.addColorStop(0.55, '#ffd84a');
      tg.addColorStop(1, '#ff7b1c');
      this._finisherTitleGrad = tg;
    }
    ctx.fillStyle = this._finisherTitleGrad;
    ctx.fillText(titleTxt, 0, 0);
    var dmgVal = this.lastKillDmg || (this.battleStats && this.battleStats.maxHit) || 0;
    var subTxt = 'ФИНАЛЬНЫЙ УДАР: -' + dmgVal.toLocaleString('ru-RU');
    ctx.font = '900 ' + Math.round(Math.max(14, h * 0.042)) + 'px "FCNarrow", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#090306';
    ctx.strokeText(subTxt, 0, 38);
    ctx.fillStyle = '#ff6b4a';
    ctx.fillText(subTxt, 0, 38);
    if (mvp) {
      var mvpTxt = 'MVP БОЯ: ' + mvp.name.toUpperCase() + (mvpDmg > 0 ? (' • ' + Math.round(mvpDmg).toLocaleString('ru-RU') + ' УРОНА') : '');
      ctx.font = '700 ' + Math.round(Math.max(12, h * 0.036)) + 'px "FCNarrow", sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeText(mvpTxt, 0, 64);
      ctx.fillStyle = '#7dffb2';
      ctx.fillText(mvpTxt, 0, 64);
    }
    ctx.restore();
    if (elapsed >= 0.70 && this.finisherT > 0.35) {
      ctx.fillStyle = 'rgba(8, 4, 6, 0.72)';
      ctx.fillRect(w - 134, 14, 120, 22);
      ctx.strokeStyle = 'rgba(255, 216, 120, 0.48)'; ctx.lineWidth = 1;
      ctx.strokeRect(w - 134, 14, 120, 22);
      ctx.font = '700 9.5px "FCNarrow", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f5e2ba';
      ctx.fillText('ТАП — К НАГРАДАМ ▸', w - 74, 25);
    }
    // Smooth 0.35s black crossfade before loot/victory modal opens!
    if (this.finisherT <= 0.35) {
      var finFadeA = Math.min(1, 1 - this.finisherT / 0.35);
      ctx.fillStyle = 'rgba(5, 3, 4, ' + (finFadeA * 0.96).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  },

  // v16.19 Step 11: DMC 5 / Ultrakill Forged Style Rank Medallion + 3-Line Trick Feed (Top-Left Open Sky, 0 allocs!)
  renderStyleHud(ctx, w, h) {
    if (!this.getStyleTier) return;
    var info = this.getStyleTier(this.stylePts || 0);
    var tr = info.tier;
    var idx = info.idx;
    var pop = Math.max(0, Math.min(1, (this.stylePopT || 0) / 0.50));
    var crk = Math.max(0, Math.min(1, (this.styleCrackT || 0) / 0.56));
    var sc = 1.0 + Math.sin(pop * Math.PI) * 0.24 - crk * 0.06;
    var jx = crk > 0 ? Math.sin(this.t * 88) * 4.5 * crk : 0;
    var jy = crk > 0 ? Math.cos(this.t * 96) * 2.5 * crk : 0;

    var mx = 34 + jx;
    var my = Math.max(108, Math.round(h * 0.27)) + jy;
    var rad = 19;

    ctx.save();
    // 1. Additive aura halo behind medallion on A / S / SS / SSS
    if (idx >= 3 || pop > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var stGlow = this.getGlowStamp(tr.col2, tr.col);
      var gr = rad * (1.75 + (idx >= 4 ? 0.35 : 0) + pop * 0.65);
      ctx.globalAlpha = Math.min(0.88, (idx >= 4 ? 0.56 : 0.30) + pop * 0.45);
      ctx.drawImage(stGlow, mx - gr, my - gr, gr * 2, gr * 2);
      ctx.restore();
    }

    // 2. Dark Forged Medallion Backing + Radial Progress Gauge
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(12, 6, 8, 0.90)';
    ctx.beginPath(); ctx.arc(0, 0, rad + 2, 0, Math.PI * 2); ctx.fill();

    // Dim track ring
    ctx.strokeStyle = 'rgba(255, 224, 160, 0.18)';
    ctx.lineWidth = 3.8;
    ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();

    // Glowing progress arc to next tier
    var startA = -Math.PI * 0.5;
    var endA = startA + Math.PI * 2 * Math.max(0.05, info.fill);
    ctx.strokeStyle = crk > 0.1 ? '#ff3b4a' : tr.col;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, rad, startA, endA); ctx.stroke();

    // Crisp Grade Letter (D / C / B / A / S / SS / SSS)
    var fSize = tr.id.length >= 3 ? 17 : (tr.id.length === 2 ? 21 : 25);
    ctx.font = 'italic 900 ' + fSize + 'px "FCSerif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#080304';
    ctx.strokeText(tr.id, 0, 1);
    var lgKey = 'stLtr|' + tr.id + '|' + (crk > 0.1 ? 'c' : 'n');
    var lg = this.getLinearGrad(ctx, lgKey, 0, -12, 0, 12, [
      [0, '#fffdf0'],
      [0.55, crk > 0.1 ? '#ff5c6a' : tr.col2],
      [1, crk > 0.1 ? '#c81428' : tr.col]
    ]);
    ctx.fillStyle = lg;
    ctx.fillText(tr.id, 0, 1);

    // Crimson crack slash across medallion on rank drop!
    if (crk > 0.05) {
      ctx.strokeStyle = '#ff3b4a';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = crk;
      ctx.beginPath();
      ctx.moveTo(-16, -12); ctx.lineTo(-3, 2); ctx.lineTo(5, -4); ctx.lineTo(17, 13);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Forged Rank Title & Loot Bonus Pill right next to Medallion
    var px0 = mx + rad + 6;
    var py0 = my - 15;
    var bonusTxt = tr.starEss > 0 ? ('+' + tr.lootPct + '% +1✦') : (tr.lootPct > 0 ? ('+' + tr.lootPct + '% ДОБЫЧА') : 'СТИЛЬ БОЯ');
    ctx.font = 'italic 900 10.5px "FCSerif", Georgia, serif';
    var wName = ctx.measureText(tr.name).width;
    var pillW = Math.max(66, Math.min(104, wName + 16));
    this.roundRect(ctx, px0, py0, pillW, 30, 7);
    ctx.fillStyle = 'rgba(14, 7, 10, 0.88)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = crk > 0.1 ? '#ff4d5e' : tr.col;
    ctx.stroke();

    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = tr.col2;
    ctx.fillText(tr.name, px0 + 7, py0 + 10, pillW - 12);
    ctx.font = '900 8.5px "FCNarrow", sans-serif';
    ctx.fillStyle = tr.lootPct > 0 ? '#7dff9e' : '#cbb290';
    ctx.fillText(bonusTxt, px0 + 7, py0 + 22, pillW - 12);

    // 4. Compact 3-Line Ultrakill Trick Feed directly beneath Medallion!
    if (this.styleFeed && this.styleFeed.length) {
      ctx.font = '900 8.5px "FCNarrow", sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      for (var fi = 0; fi < Math.min(2, this.styleFeed.length); fi++) {
        var fe = this.styleFeed[fi];
        var fa = Math.min(1, fe.life / 0.55);
        var fy = my + rad + 10 + fi * 10.5;
        ctx.globalAlpha = Math.max(0, Math.min(0.95, fa));
        ctx.lineWidth = 3.0; ctx.strokeStyle = '#080304';
        ctx.strokeText(fe.txt, 14, fy, 128);
        ctx.fillStyle = fe.col || '#ffe285';
        ctx.fillText(fe.txt, 14, fy, 128);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  },

  // v15.1 (Stage 9): Zero-KB Atmospheric Arena Cinema-Light (God-Rays, Astral Vortex, Ground Mist, Heat Glow)
  renderArenaCinemaLight(ctx, w, h, bgKey) {
    var t = this.t || 0;
    ctx.save();
    if (bgKey === 'bg_prime') {
      // Diagonal warm golden god-rays streaming through the Great Forge dome
      ctx.globalCompositeOperation = 'lighter';
      for (var ri = 0; ri < 4; ri++) {
        var rx = w * (0.14 + ri * 0.24) + Math.sin(t * 0.55 + ri * 1.4) * 16;
        var rw = w * (0.065 + (ri % 2) * 0.028);
        var ra = 0.055 + 0.028 * Math.sin(t * 1.1 + ri * 1.7);
        ctx.fillStyle = 'rgba(255, 224, 130, ' + ra.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + rw, 0);
        ctx.lineTo(rx + rw * 1.85 + w * 0.14, h * 0.88);
        ctx.lineTo(rx + w * 0.11, h * 0.88);
        ctx.closePath();
        ctx.fill();
      }
    } else if (bgKey === 'ui_bg_rift' || bgKey === 'bg_void' || bgKey === 'bg_astral') {
      // Rotating Astral Rift vortex rings + eerie floating mist
      ctx.globalCompositeOperation = 'lighter';
      var vx = w * 0.52, vy = h * 0.34;
      var maxR = Math.min(w, h) * (bgKey === 'ui_bg_rift' ? 0.44 : 0.32);
      for (var vi = 0; vi < 3; vi++) {
        var ang = t * (0.28 + vi * 0.12) * (vi % 2 === 0 ? 1 : -1);
        var rr = maxR * (0.52 + vi * 0.22);
        ctx.strokeStyle = vi === 1 ? 'rgba(92, 232, 255, 0.13)' : 'rgba(196, 92, 255, 0.14)';
        ctx.lineWidth = 3.5 - vi * 0.7;
        ctx.beginPath();
        ctx.arc(vx, vy, rr, ang, ang + Math.PI * 1.25);
        ctx.stroke();
      }
      // Low ground mist ribbon
      var mx = ((t * 22) % (w * 0.5)) - w * 0.25;
      ctx.fillStyle = 'rgba(130, 62, 210, 0.09)';
      ctx.beginPath();
      ctx.ellipse(w * 0.5 + mx * 0.25, h * 0.86, w * 0.62, h * 0.10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (bgKey === 'bg_cryo') {
      // Drifting low glacial ground mist
      ctx.globalCompositeOperation = 'lighter';
      for (var mi = 0; mi < 3; mi++) {
        var drift = Math.sin(t * 0.42 + mi * 2.1) * w * 0.09;
        ctx.fillStyle = 'rgba(130, 232, 255, ' + (0.055 + mi * 0.014).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(w * (0.25 + mi * 0.26) + drift, h * (0.82 + mi * 0.04), w * 0.32, h * 0.075, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (bgKey === 'bg_lava' || bgKey === 'bg_dragon') {
      // Pulsing molten under-glow from floor fissures
      ctx.globalCompositeOperation = 'lighter';
      var pulse = 0.075 + 0.035 * Math.sin(t * 2.3);
      ctx.fillStyle = 'rgba(255, 118, 28, ' + pulse.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(w * 0.52, h * 0.90, w * 0.56, h * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  renderArenaAndFloor(ctx, w, h) {
    // 1. REAL 2.5D Perspective Isometric Arena Floor (Stage 4 Molten Obsidian Arena)
    this.drawPerspectiveArena(ctx, w, h, (this.cfg && this.cfg.bg) || 'bg_lava');
    this.renderArenaCinemaLight(ctx, w, h, (this.cfg && this.cfg.bg) || 'bg_lava');
    if (this.arenaGlow && this.arenaGlow.life > 0) {
      var ga = Math.min(0.40, (this.arenaGlow.life / this.arenaGlow.max) * 0.40);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ga;
      var agS = this.getGlowStamp(this.arenaGlow.col, null);
      var agR = w * 0.44;
      ctx.drawImage(agS, w * 0.54 - agR, h * 0.68 - agR * 0.65, agR * 2, agR * 1.3);
      ctx.restore();
    }

    // v16.19 Step 11: Hi-Fi Rush Arena Floor Style Pulse on S / SS / SSS (0 allocs via cached glow stamp!)
    if ((this.styleRankIdx || 0) >= 4 && this.getStyleTier) {
      var stAr = this.getStyleTier(this.stylePts).tier;
      var sBeat = 0.5 + 0.5 * Math.sin(this.t * (this.styleRankIdx >= 6 ? 7.2 : 4.8));
      var rCx = w * 0.52, rCy = h * 0.77;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var arSt = this.getGlowStamp(stAr.col2, stAr.col);
      var arW = w * (0.28 + sBeat * 0.05);
      var arH = h * (0.14 + sBeat * 0.03);
      ctx.globalAlpha = (this.styleRankIdx >= 6 ? 0.34 : 0.22) + sBeat * 0.14;
      ctx.drawImage(arSt, rCx - arW, rCy - arH, arW * 2, arH * 2);

      // Rhythmic glowing forged arena rune ring
      ctx.strokeStyle = stAr.col2;
      ctx.lineWidth = this.styleRankIdx >= 6 ? 2.6 : 1.9;
      ctx.globalAlpha = (this.styleRankIdx >= 6 ? 0.52 : 0.34) + sBeat * 0.20;
      ctx.beginPath();
      ctx.ellipse(rCx, rCy, w * (0.18 + sBeat * 0.015), h * (0.062 + sBeat * 0.008), 0, 0, Math.PI * 2);
      ctx.stroke();
      if (this.styleRankIdx >= 6) {
        ctx.strokeStyle = '#e896ff';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.42 + (1 - sBeat) * 0.24;
        ctx.beginPath();
        ctx.ellipse(rCx, rCy, w * (0.23 - sBeat * 0.012), h * (0.082 - sBeat * 0.006), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Phase 2 (v11.2): Textured Arena Floor Scars (scar_lava / scar_ice / scar_void) + procedural fallback
    var selfSc = this;
    this.decals.forEach(function(dc) {
      var a = Math.max(0, Math.min(1, dc.life / dc.max));
      var fade = a < 0.25 ? (a / 0.25) : 1;
      var rx = dc.r, ry = dc.r * 0.30;
      var sd0 = dc.seed || 0;
      var scarKey = dc.kind === 'mythic_chronos' ? 'scar_mythic_chronos' : (dc.kind === 'mythic_morra' ? 'scar_mythic_morra' : (dc.kind === 'mythic_hephaestion' ? 'scar_mythic_hephaestion' : (dc.kind === 'astral' ? 'scar_astral' : (dc.kind === 'ice' ? 'scar_ice' : (dc.kind === 'void' ? 'scar_void' : (dc.kind === 'dragon' ? 'scar_dragon' : (dc.kind === 'prime' ? 'scar_prime' : 'scar_lava')))))));
      var scarImg = selfSc.imgs && selfSc.imgs[scarKey];
      ctx.save();
      ctx.translate(dc.x, dc.y);
      if (scarImg && scarImg.complete && scarImg.naturalWidth > 0) {
        var dw = rx * 2.55;
        var dh = dw * (scarImg.naturalHeight / Math.max(1, scarImg.naturalWidth));
        var age = Math.max(0, (dc.max || 7.5) - (dc.life || 0));
        // v18.5.2 Diablo IV Cooling Ember / Elemental Core Glow on fresh scars (0..4.0s) & breathing Mythic scars!
        var isLiveTacScar = Boolean(selfSc.activeArenaScar && selfSc.activeArenaScar.kind === dc.kind);
        var hotA = (dc.permanent || isLiveTacScar)
          ? (0.26 + 0.18 * Math.sin(selfSc.t * 3.4 + sd0))
          : (age < 4.0 ? (Math.pow(1 - age / 4.0, 1.55) * 0.58) : 0);
        if (hotA > 0.02) {
          var hotCol = dc.col || (dc.kind === 'ice' ? '#5ef2ff' : (dc.kind === 'void' ? '#c864ff' : '#ff7b1c'));
          var hSt = selfSc.getGlowStamp('#fff2c4', hotCol);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = fade * hotA;
          ctx.drawImage(hSt, -dw * 0.54, -dh * 0.54, dw * 1.08, dh * 1.08);
          ctx.restore();
        }
        ctx.globalAlpha = fade * 0.90;
        ctx.drawImage(scarImg, -dw * 0.5, -dh * 0.52, dw, dh);
        ctx.restore();
        return;
      }
      ctx.globalAlpha = fade * 0.74;
      if (dc.kind === 'ice') {
        ctx.fillStyle = 'rgba(76, 232, 255, 0.36)';
        ctx.beginPath();
        for (var ic = 0; ic < 10; ic++) {
          var ia = sd0 + (ic * Math.PI * 2) / 10;
          var ir = (ic % 2 === 0) ? 1.05 : 0.56;
          if (ic === 0) ctx.moveTo(Math.cos(ia) * rx * ir, Math.sin(ia) * ry * ir);
          else ctx.lineTo(Math.cos(ia) * rx * ir, Math.sin(ia) * ry * ir);
        }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#c8fbff'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1;
        for (var ir2 = 0; ir2 < 5; ir2++) {
          var ira = sd0 + ir2 * 1.25;
          ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ira) * rx * 0.92, Math.sin(ira) * ry * 0.92);
          ctx.stroke();
        }
      } else if (dc.kind === 'void') {
        ctx.fillStyle = '#090314';
        ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c864ff'; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#e8b4ff'; ctx.lineWidth = 1.3;
        for (var vr = 0; vr < 5; vr++) {
          var va = sd0 + vr * 1.26;
          ctx.beginPath();
          ctx.moveTo(Math.cos(va) * rx * 0.25, Math.sin(va) * ry * 0.25);
          ctx.lineTo(Math.cos(va + 0.16) * rx * 0.64, Math.sin(va + 0.16) * ry * 0.64);
          ctx.lineTo(Math.cos(va - 0.08) * rx * 1.05, Math.sin(va - 0.08) * ry * 1.05);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = 'rgba(10, 4, 6, 0.78)';
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#180906'; ctx.lineWidth = 3.2;
        for (var cr = 0; cr < 5; cr++) {
          var ca = sd0 + cr * 1.256;
          var mx = Math.cos(ca + 0.14) * rx * 0.56, my = Math.sin(ca + 0.14) * ry * 0.56;
          var ex = Math.cos(ca - 0.06) * rx * 1.08, ey = Math.sin(ca - 0.06) * ry * 1.08;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();
        }
        ctx.strokeStyle = dc.col || '#ff7b1c'; ctx.lineWidth = 1.6;
        for (var cr2 = 0; cr2 < 5; cr2++) {
          var ca2 = sd0 + cr2 * 1.256;
          var mx2 = Math.cos(ca2 + 0.14) * rx * 0.56, my2 = Math.sin(ca2 + 0.14) * ry * 0.56;
          var ex2 = Math.cos(ca2 - 0.06) * rx * 0.96, ey2 = Math.sin(ca2 - 0.06) * ry * 0.96;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(mx2, my2); ctx.lineTo(ex2, ey2); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 190, 72, 0.55)';
        ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.26, ry * 0.26, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });

    // v4.0 Billowing Ground-Dust Clouds on Dash, Jump & Heavy Impact
    var selfD = this;
    this.dust.forEach(function(ds) {
      var da = Math.max(0, ds.life / ds.max);
      var stD = selfD.getGlowStamp(ds.col, null);
      ctx.globalAlpha = da * 0.58;
      ctx.drawImage(stD, ds.x - ds.r, ds.y - ds.r, ds.r * 2, ds.r * 2);
    });
    ctx.globalAlpha = 1;

    // v9.1 Imminent Enemy Threat Arcs & AOE Warning Rings (under fighters for crystal readability)
    this.renderEnemyThreatArcs(ctx, w, h);

    // v9.1.1 Unified Capped Ink Veil + Darkest-Dungeon Spotlight (zero double-blackout stacking on Boss Break!)
    var sp = (this.ddSpot && this.ddSpot.life > 0) ? this.ddSpot : null;
    var spAl = 0;
    if (sp) {
      var spP = 1 - sp.life / sp.max;
      var spEnv = spP < 0.18 ? (spP / 0.18) : (1 - (spP - 0.18) / 0.82);
      spAl = Math.max(0, Math.min(1, spEnv));
    }
    var veilA = Math.min(0.56, Math.max(this.flashDim > 0.01 ? (this.flashDim * 0.66) : 0, spAl * 0.52));
    if (veilA > 0.01) {
      ctx.fillStyle = 'rgba(6, 3, 7, ' + veilA.toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }
    if (sp && spAl > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = spAl * 0.54;
      var spSt = this.getGlowStamp('#fff6d2', sp.col);
      var rT = Math.min(w, h) * 0.34;
      ctx.drawImage(spSt, sp.tx - rT, sp.ty - rT, rT * 2, rT * 2);
      if (Math.hypot(sp.ax - sp.tx, sp.ay - sp.ty) > 35) {
        var rA = Math.min(w, h) * 0.24;
        ctx.globalAlpha = spAl * 0.36;
        ctx.drawImage(spSt, sp.ax - rA, sp.ay - rA, rA * 2, rA * 2);
      }
      ctx.restore();
    }

    // v18.5.1 Epic Seven / Persona 5 2.5D Volumetric Ultimate Focus Spotlight + Strike Dim (60 FPS, 0 allocs!)
    if (this.phase === 'animating' && this.anim && (!this.anim.isSupport || this.anim.isUlt)) {
      var sap = this.anim.t / Math.max(0.01, this.anim.dur);
      var isUltSpot = Boolean(this.anim.isUlt);
      var s0 = isUltSpot ? 0.05 : 0.16;
      var s1 = isUltSpot ? 0.86 : 0.68;
      if (sap >= s0 && sap <= s1) {
        var sEnv = Math.sin(((sap - s0) / Math.max(0.01, s1 - s0)) * Math.PI);
        ctx.save();
        ctx.fillStyle = 'rgba(6, 3, 10, ' + ((isUltSpot ? 0.48 : 0.28) * sEnv).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
        if (isUltSpot && this.anim.actor) {
          var actU = this.anim.actor;
          var spotCol = this.getVfxColor(this.anim.vfx) || '#ffd84a';
          var beamG = this.getLinearGrad(ctx, 'ultSpot|' + spotCol + '|' + h, 0, 0, 0, h * 0.92, [
            [0, spotCol], [0.65, spotCol], [1, 'rgba(0,0,0,0)']
          ]);
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = beamG;
          ctx.globalAlpha = 0.22 * sEnv;
          var bxC = actU.x;
          var bTopW = 36;
          var bBotW = 104;
          var bLean = (actU.side === 'hero') ? -46 : 46;
          ctx.beginPath();
          ctx.moveTo(bxC + bLean - bTopW, 0);
          ctx.lineTo(bxC + bLean + bTopW, 0);
          ctx.lineTo(bxC + bBotW, Math.min(h, actU.y + 16));
          ctx.lineTo(bxC - bBotW, Math.min(h, actU.y + 16));
          ctx.closePath();
          ctx.fill();
          var flSt = this.getGlowStamp('#fff6d2', spotCol);
          ctx.globalAlpha = 0.44 * sEnv;
          ctx.drawImage(flSt, bxC - 94, actU.y - 26, 188, 52);
        }
        ctx.restore();
      }
    }
    if (this.projectiles && this.projectiles.length) {
      var selfPr = this;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      this.projectiles.forEach(function(pr) {
        var pCol = pr.col || '#ffaa36';
        var pSt = selfPr.getGlowStamp('#fff6d6', pCol);
        var fy = Math.min(h * 0.88, Math.max(h * 0.62, pr.y + 42));
        var hDist = Math.max(0, fy - pr.y);
        var prox = Math.max(0.42, 1.0 - hDist / (h * 0.55));
        ctx.globalAlpha = 0.52 * prox;
        var rw = 128 * (0.85 + 0.30 * prox);
        var rh = 40 * (0.85 + 0.30 * prox);
        ctx.drawImage(pSt, pr.x - rw * 0.5, fy - rh * 0.5, rw, rh);
      });
      ctx.restore();
    }

    // v5.4 Dynamic Elemental Impact Light Pool on Arena Floor
    if (this.impactLight && this.impactLight.life > 0) {
      var il = this.impactLight;
      var ila = Math.max(0, il.life / il.max);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ila * 0.52;
      var ilR = il.r * (1.15 - ila * 0.2);
      var ilSt = this.getGlowStamp('#fff7cc', il.col);
      ctx.drawImage(ilSt, il.x - ilR, il.y - ilR, ilR * 2, ilR * 2);
      ctx.restore();
    }

    // v5.4 Motion-Smear Dash Ghost Afterimages with Elemental Streak Trail!
    var selfG = this;
    this.ghosts.forEach(function(gh) {
      var gImg = selfG.imgs[gh.asset];
      if (!gImg || !gImg.complete) return;
      var frac = Math.max(0, gh.life / gh.max);
      var bS = gh.isBoss ? Math.min(208, h * 0.54) : Math.min(110, h * 0.31);
      var gs = Math.round(bS * gh.dScale);
      ctx.save();
      ctx.translate(gh.x, gh.y + 4);
      // Additive elemental streak halo behind ghost
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = frac * 0.36;
      var ggSt = selfG.getGlowStamp(gh.col || '#ffd826', null);
      var ggR = gs * 0.54;
      ctx.drawImage(ggSt, -ggR, -gs * 0.46 - ggR, ggR * 2, ggR * 2);
      ctx.restore();
      ctx.globalAlpha = frac * 0.46;
      if (gh.tilt) ctx.rotate(gh.tilt);
      var flipG = (gh.side === 'enemy' && !gh.isBoss && gh.asset.indexOf('enemy_') !== 0 && gh.asset.indexOf('minion_') !== 0) ? -1 : 1;
      ctx.scale(flipG * (gh.sx || 1), gh.sy || 1);
      var gAsp = (gImg.naturalWidth && gImg.naturalHeight) ? (gImg.naturalWidth / gImg.naturalHeight) : 1;
      var gw = Math.round(gs * gAsp);
      ctx.drawImage(gImg, -gw * 0.5, -gs * 0.92, gw, gs);
      ctx.restore();
    });

  },

  renderUnitsAndHud(ctx, w, h) {
    this._intentRects = [];
    // Sort units by Y depth (painter's algorithm)
    var all = this.heroes.concat(this.enemies).filter(function(u) { return u.alive || (u.koAnim && u.koAnim > 0); });
    all.sort(function(a, b) { return a.y - b.y; });

    var tgt = this.getValidTarget();
    var self = this;

    // Status short codes (clean Cyrillic text instead of flaky canvas emoji!)
    var stShort = {
      burn: 'ОЖГ', freeze: 'ЛЁД', break: 'ПРЛ', poison: 'ЯД',
      stun: 'СТН', mark: 'МТК', taunt: 'ПРВ', atkUp: 'АТК+', defUp: 'БРН+', weak: 'СЛБ'
    };

    var alliedBossCnt = this.heroes.filter(function(hh) {
      return hh.alive && (hh.id === 'ash_dragon' || hh.id === 'lord_lava' || hh.id === 'cryo_colossus' || hh.id === 'void_lord' || hh.id === 'prime_colossus' || hh.id === 'astral_architect');
    }).length;
    // v18.5.10 Octopath Traveler 2 / Darkest Dungeon 2 2.5D Mid-Row Atmospheric Depth Mist (0 allocs!)
    var midMistDone = false;
    var midMistSplitY = h * 0.705;
    all.forEach(function(u) {
      if (!midMistDone && u.y >= midMistSplitY && self.phase !== 'duo_cinematic' && self.phase !== 'finisher') {
        midMistDone = true;
        var bgM = (self.cfg && self.cfg.bg) || 'bg_lava';
        var mistCol = bgM === 'bg_cryo'
          ? 'rgba(130, 224, 255, 0.12)'
          : ((bgM === 'bg_void' || bgM === 'bg_astral' || bgM === 'ui_bg_rift')
            ? 'rgba(170, 96, 232, 0.12)'
            : (bgM === 'bg_prime' ? 'rgba(255, 214, 120, 0.11)' : 'rgba(255, 134, 62, 0.12)'));
        var mTop = Math.round(h * 0.44);
        var mBot = Math.round(h * 0.80);
        var mGrad = self.getLinearGrad(ctx, 'midRowMist|' + mistCol + '|' + mTop + '|' + mBot, 0, mTop, 0, mBot, [
          [0, 'rgba(0,0,0,0)'],
          [0.52, mistCol],
          [1, 'rgba(0,0,0,0)']
        ]);
        ctx.save();
        ctx.fillStyle = mGrad;
        ctx.fillRect(0, mTop, w, mBot - mTop);
        ctx.restore();
      }
      var isKo = (!u.alive && u.koAnim > 0);
      var koRaw = isKo ? (1 - u.koAnim) : 0; var koP = 1 - Math.pow(1 - koRaw, 3);
      var koDir = u.koDir || (u.side === 'enemy' ? 1 : -1);
      var isFlier = (u.id === 'valkyrie' || u.id === 'ash_dragon' || u.id === 'boss_dragon' || u.id === 'astral_weaver' || (u.hoverAmp && u.hoverAmp > 0));
      var hoverY = (!isKo && isFlier) ? (-(u.hoverAmp || 5) + Math.sin(self.t * 4.2 + u.slot) * (u.hoverAmp || 4.2)) : 0;
      var isBrokenBoss = (!isKo && u.isBoss && u.broken);
      var staggerX = isBrokenBoss ? Math.sin(self.t * 22) * 0.65 : 0;
      var staggerY = 0;
      var groundY = u.y + (u.oy || 0);
      var ux = u.x + (u.ox || 0) + (u.recoilX || 0) + staggerX + (isKo ? koDir * koP * (u.isBoss ? 34 : 52) : 0);
      var uy = groundY + (u.airY || 0) + hoverY + staggerY + (isKo ? koP * 9 : 0);
      var isAct = (self.activeUnit === u && self.phase === 'player_input');
      var isTgt = (tgt === u);
      var isAlliedBossUnit = (u.side === 'hero' && (u.id === 'ash_dragon' || u.id === 'lord_lava' || u.id === 'cryo_colossus' || u.id === 'void_lord' || u.id === 'goblin_pyro' || u.id === 'prime_colossus' || u.id === 'astral_architect'));
      var hephGrow = (u.id === 'hephaestion') ? Math.min(0.27, (u.alloyStacks || 0) * 0.027) : 0;
      var dScale = (u.depthScale || 1.0) * (u.isMythic ? ((u.spriteScale || 1.07) + hephGrow) : (isAlliedBossUnit ? (alliedBossCnt >= 3 ? 0.78 : 0.88) : 1.0));
      var uiSc = Math.max(1, Math.min(1.60, h / 460));
      var heroBaseK = (self.heroes && self.heroes.length >= 4 && u.side === 'hero') ? 0.31 : 0.34;
      var baseSpr = u.isBoss ? Math.min(280, h * 0.50) : Math.min(192, h * heroBaseK);
      var sprSize = Math.round(baseSpr * dScale);
      var isLowHpHero = (!isKo && u.side === 'hero' && u.maxHp > 0 && (u.hp / u.maxHp) < 0.30);
      var breathRate = isBrokenBoss ? 2.1 : (isLowHpHero ? 5.0 : (3.0 + ((u.slot || 0) % 4) * 0.34));
      var breath = Math.sin(self.t * breathRate + (u.slot || 0) * 2.15);
      var hs = u.hitSquash ? (Math.sin(u.hitSquash * Math.PI * 2.5) * u.hitSquash * 0.16) : 0;
      var bLift = (breath + 1) * 0.5;
      var sy = (1 + bLift * 0.018) * (u.atkSy || 1) * (1 - hs) * (isBrokenBoss ? 0.93 : (isLowHpHero ? 0.96 : 1)) * (isKo ? (1 - koP * 0.24) : 1);
      var sx = (1 - bLift * 0.008) * (u.atkSx || 1) * (1 + hs * 1.15) * (isBrokenBoss ? 1.05 : 1) * (isKo ? (1 + koP * 0.14) : 1);

      // v17.1 (1.3): Hades / Dead Cells Tapered Elemental Weapon Ribbon Trail during Hero Attack Lunge!
      if (!isKo && u.side === 'hero' && u.alive && Math.abs(u.ox || 0) > 16) {
        var uSkCfg = (u.skin && FCL.STATE && FCL.STATE.getSkinCfg) ? FCL.STATE.getSkinCfg(u.skin) : null;
        var ribCol = (uSkCfg && uSkCfg.col) || u.mythicCol || ((FCL.CONFIG.CLASSES[u.cls] && FCL.CONFIG.CLASSES[u.cls].col) || '#ffd84a');
        var tailX = u.x;
        var tailY = u.y - sprSize * 0.42;
        var headX = ux;
        var headY = uy - sprSize * 0.44;
        var ribA = Math.min(0.72, (Math.abs(u.ox) - 16) / 100);
        var rDx = headX - tailX, rDy = headY - tailY;
        var rLen = Math.hypot(rDx, rDy);
        if (rLen > 4) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = ribA;
          ctx.translate(tailX, tailY);
          ctx.rotate(Math.atan2(rDy, rDx));
          ctx.scale(rLen / 100, 1);
          var rGrad = self.getLinearGrad(ctx, 'wpnRib|' + ribCol, 0, 0, 100, 0, [
            [0, 'rgba(255,255,255,0)'], [0.55, ribCol], [1, '#fff8dc']
          ]);
          ctx.fillStyle = rGrad;
          var halfH = sprSize * 0.15;
          ctx.beginPath();
          ctx.moveTo(0, -2);
          ctx.lineTo(100, -halfH);
          ctx.lineTo(100, halfH);
          ctx.lineTo(0, 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.save();
      var airH = isKo ? 0 : Math.max(0, -(u.airY || 0) - hoverY);
      var shY = groundY;
      var shSc = Math.max(0.38, 1 - airH / 220);
      var koFade = isKo ? Math.pow(Math.max(0, u.koAnim), 1.35) : 1;
      // v18.1.2 Soft Ambient Occlusion Contact Shadow + Tight Boot Core (grounds fighter physically on stone!)
      if (!self._aoShadowStamp) {
        var aoC = document.createElement('canvas');
        aoC.width = 96; aoC.height = 40;
        var aoX = aoC.getContext('2d');
        var aoG = aoX.createRadialGradient(48, 20, 4, 48, 20, 46);
        aoG.addColorStop(0, 'rgba(4, 2, 2, 0.88)');
        aoG.addColorStop(0.42, 'rgba(6, 3, 3, 0.62)');
        aoG.addColorStop(0.76, 'rgba(8, 4, 4, 0.24)');
        aoG.addColorStop(1, 'rgba(8, 4, 4, 0)');
        aoX.fillStyle = aoG;
        aoX.fillRect(0, 0, 96, 40);
        self._aoShadowStamp = aoC;
      }
      var bgShK = (self.cfg && self.cfg.bg) || 'bg_lava';
      var castDir = (bgShK === 'bg_prime') ? -1.0 : ((bgShK === 'bg_cryo') ? 0.65 : (u.side === 'hero' ? -0.95 : 0.95));
      var castOffX = castDir * sprSize * 0.14 * shSc;
      var isBackMob = (u.id === 'ash_bomber' || u.id === 'imp' || u.id === 'enemy_ash_bomber' || u.id === 'enemy_imp' || u.asset === 'enemy_ash_bomber' || u.asset === 'minion_imp' || u.asset === 'enemy_imp');
      var aoW = sprSize * (u.isBoss ? 1.28 : (isBackMob ? 1.22 : 1.14)) * shSc;
      var aoH = Math.max(18, (u.isBoss ? 38 : (isBackMob ? 31 : 26)) * dScale * shSc);
      var aoY = isBackMob ? (u.y + 2) : (shY + 7);
      ctx.save();
      ctx.globalAlpha = Math.min(0.78, (isBackMob ? 0.42 : 0.72) * shSc * koFade);
      ctx.drawImage(self._aoShadowStamp, ux + castOffX - aoW * 0.5, aoY - aoH * 0.5, aoW, aoH);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(2, 1, 2, ' + ((isBackMob ? 0.72 : 0.84) * shSc * koFade).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(ux, isBackMob ? (u.y + 2) : (shY + 4.5), sprSize * (isBackMob ? 0.30 : 0.27) * shSc, (isBackMob ? 7.4 : 6.2) * dScale * shSc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Stage 3.2: Subtle Biome Ground-Bounce Rim Light beneath alive units (grounds sprites into arena lighting, 0 allocs!)
      if (!isKo && u.alive && shSc > 0.42) {
        var bgK = (self.cfg && self.cfg.bg) || 'bg_lava';
        var bRimCol = bgK === 'bg_cryo' ? '#3cd8ff'
          : ((bgK === 'bg_void' || bgK === 'bg_astral' || bgK === 'ui_bg_rift') ? '#b658ff'
          : (bgK === 'bg_prime' ? '#ffd65c' : '#ff6a22'));
        var rimSt = self.getGlowStamp(bRimCol, null);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (u.isBoss ? 0.24 : 0.18) * shSc;
        var rw = sprSize * (u.isBoss ? 0.92 : 0.76) * shSc;
        var rh = Math.max(16, sprSize * 0.26 * shSc);
        ctx.drawImage(rimSt, ux - rw * 0.5, shY - rh * 0.45, rw, rh);
        ctx.restore();
      }
      // v9.3.0 Diegetic Empire Order Ground Rune Aura beneath alive heroes
      if (u.side === 'hero' && u.alive && self.activeOrder) {
        var oCol = self.activeOrder.col || '#4ce8ff';
        var oPulse = 0.65 + 0.35 * Math.sin((self.time || 0) * 3.8 + (u.slot || 0));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.26 * oPulse * shSc;
        ctx.strokeStyle = oCol;
        ctx.lineWidth = 2.0 * dScale;
        ctx.beginPath();
        ctx.ellipse(ux, shY + 5, sprSize * 0.44 * shSc, 13.5 * dScale * shSc, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // v16.22 Step 15: Live 60 FPS Procedural Divine Mythic Auras (zero shadowBlur, cached stamps)
      if (!isKo && u.isMythic && u.alive) {
        self.drawAnimSheet4x2(ctx, 'anim_mythic_shimmer', ux, shY - 6, sprSize * 1.28, sprSize * 0.72, 10, self.t, 0.86, true, (u.slot || 0) * 1.9, 0);
        var mCol1 = u.mythicCol || '#4cf4ff';
        var mCol2 = u.mythicCol2 || '#c468ff';
        var mPulse = 0.55 + 0.45 * Math.sin(self.t * 3.4 + (u.slot || 0));
        var mStamp = self.getGlowStamp(mCol1, null);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.40 + mPulse * 0.16;
        ctx.drawImage(mStamp, ux - sprSize * 0.62, shY - sprSize * 0.18, sprSize * 1.24, sprSize * 0.44);
        ctx.save();
        ctx.translate(ux, shY + 4);
        ctx.scale(1, 0.28);
        if (u.id === 'chronos_zero') {
          ctx.rotate(self.t * 0.42);
          ctx.strokeStyle = '#ffd866';
          ctx.lineWidth = 2.6 * dScale;
          ctx.globalAlpha = 0.72;
          var crR = sprSize * 0.48 * shSc;
          ctx.beginPath(); ctx.arc(0, 0, crR, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = mCol1;
          ctx.lineWidth = 1.6 * dScale;
          for (var tk = 0; tk < 12; tk++) {
            var ta = (tk * Math.PI) / 6;
            var inR = (tk % 3 === 0) ? crR * 0.72 : crR * 0.84;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ta) * inR, Math.sin(ta) * inR);
            ctx.lineTo(Math.cos(ta) * crR, Math.sin(ta) * crR);
            ctx.stroke();
          }
          ctx.rotate(-self.t * 0.95);
          ctx.strokeStyle = mCol2;
          ctx.setLineDash([10, 8]);
          ctx.beginPath(); ctx.arc(0, 0, crR * 0.62, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        } else if (u.id === 'morra') {
          var mHpRatioG = (u.hp || 0) / Math.max(1, u.maxHp || 1);
          var mFuryK = Math.max(0, Math.min(1, (1.0 - mHpRatioG) / 0.75));
          ctx.rotate(-self.t * (0.55 + mFuryK * 1.85));
          var moR = sprSize * (0.46 + mFuryK * 0.08) * shSc;
          ctx.strokeStyle = mFuryK > 0.6 ? '#ff1c44' : mCol1;
          ctx.lineWidth = (2.6 + mFuryK * 1.6) * dScale;
          ctx.globalAlpha = 0.68 + mFuryK * 0.24;
          ctx.beginPath(); ctx.arc(0, 0, moR, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = mFuryK > 0.75 ? '#ff708c' : mCol2;
          ctx.lineWidth = 1.8 * dScale;
          ctx.setLineDash([8, 9]);
          ctx.beginPath(); ctx.arc(0, 0, moR * 0.72, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        } else {
          var heStK = Math.min(1, (u.alloyStacks || 0) / 10);
          ctx.rotate(self.t * (0.25 + heStK * 0.55));
          var heR = sprSize * (0.50 + heStK * 0.08) * shSc;
          ctx.strokeStyle = heStK >= 0.7 ? '#ffe878' : mCol1;
          ctx.lineWidth = (3.0 + heStK * 2.0) * dScale;
          ctx.globalAlpha = 0.70 + mPulse * 0.18 + heStK * 0.10;
          ctx.beginPath(); ctx.arc(0, 0, heR, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = heStK >= 0.7 ? '#ff6a18' : mCol2;
          ctx.lineWidth = (1.8 + heStK * 1.0) * dScale;
          ctx.setLineDash([14, 7]);
          ctx.beginPath(); ctx.arc(0, 0, heR * 0.74, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.restore();
        var mSt2 = self.getGlowStamp(mCol2, null);
        var moteCnt = (u.id === 'hephaestion') ? (3 + Math.min(3, Math.floor((u.alloyStacks || 0) / 3))) : 3;
        for (var mi = 0; mi < moteCnt; mi++) {
          if (u.id === 'morra') {
            var mHpR0 = (u.hp || 0) / Math.max(1, u.maxHp || 1);
            var mFury = Math.max(0, Math.min(1, (1.0 - mHpR0) / 0.75));
            var orbSpd = 2.1 + mFury * 4.1;
            var oa = self.t * orbSpd + mi * (Math.PI * 2 / 3);
            var orbRx = sprSize * (0.42 - mFury * 0.05);
            var orbRy = sprSize * (0.18 + mFury * 0.06);
            var oxM = ux + Math.cos(oa) * orbRx;
            var oyM = uy - sprSize * 0.48 + Math.sin(oa * 1.2) * orbRy;
            var soulStamp = mFury > 0.65 ? mStamp : mSt2;
            var orbSz = 20 + mFury * 10;
            if (mFury > 0.45) {
              var oaTail = oa - 0.36;
              var txM = ux + Math.cos(oaTail) * orbRx;
              var tyM = uy - sprSize * 0.48 + Math.sin(oaTail * 1.2) * orbRy;
              ctx.globalAlpha = 0.48 * mFury;
              ctx.strokeStyle = mFury > 0.75 ? '#ff284c' : '#46ffd2';
              ctx.lineWidth = (2.2 + mFury * 1.8) * dScale;
              ctx.beginPath(); ctx.moveTo(txM, tyM); ctx.lineTo(oxM, oyM); ctx.stroke();
            }
            ctx.globalAlpha = 0.86 + mFury * 0.14;
            ctx.drawImage(soulStamp, oxM - orbSz * 0.5, oyM - orbSz * 0.5, orbSz, orbSz);
            ctx.fillStyle = mFury > 0.75 ? '#ffe6ec' : '#ffffff';
            ctx.beginPath(); ctx.arc(oxM, oyM, (2.4 + mFury * 1.5) * dScale, 0, Math.PI * 2); ctx.fill();
          } else if (u.id === 'chronos_zero') {
            var ca = self.t * 1.4 + mi * 2.09;
            var cxM = ux + Math.cos(ca) * sprSize * 0.40;
            var cyM = uy - sprSize * (0.28 + ((self.t * 0.22 + mi * 0.33) % 0.62));
            ctx.globalAlpha = 0.78;
            ctx.drawImage(mStamp, cxM - 8, cyM - 8, 16, 16);
            ctx.fillStyle = '#d8fcff';
            ctx.fillRect(cxM - 1.8, cyM - 3.5, 3.6, 7);
          } else {
            var heHot = Math.min(1, (u.alloyStacks || 0) / 10);
            var rise = (self.t * (0.55 + heHot * 0.45) + mi * (1.0 / moteCnt)) % 1.0;
            var exM = ux + Math.sin(self.t * 3.1 + mi * 2.1) * sprSize * (0.34 + heHot * 0.08);
            var eyM = shY - rise * sprSize * 0.95;
            ctx.globalAlpha = (1 - rise) * (0.88 + heHot * 0.12);
            var eSz = 16 + heHot * 8;
            ctx.drawImage(mSt2, exM - eSz * 0.5, eyM - eSz * 0.5, eSz, eSz);
            ctx.fillStyle = heHot >= 0.7 ? '#ffffff' : '#fff5b8';
            ctx.beginPath(); ctx.arc(exM, eyM, (2.6 + heHot * 1.1 - rise * 1.4) * dScale, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }
      var bKey = (self.cfg && self.cfg.bg) || 'bg_lava';
      var isCosB = (bKey === 'bg_void' || bKey === 'ui_bg_rift' || bKey === 'bg_astral');
      var bCol = bKey === 'bg_cryo' ? 'rgba(68,232,255,0.34)' : (isCosB ? 'rgba(196,86,255,0.34)' : 'rgba(255,136,42,0.34)');
      var bStamp = self.getGlowStamp(bCol, null);
      var bRx = sprSize * 0.56 * shSc, bRy = sprSize * 0.32 * shSc;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(bStamp, ux - bRx, shY - sprSize * 0.08 - bRy, bRx * 2, bRy * 2);
      ctx.restore();
      if (!isKo && (u.isBoss || isAct || (u.side === 'hero' && self.fury >= 100))) {
        if (u.side === 'hero' && self.fury >= 100) {
          self.drawAnimSheet4x2(ctx, 'anim_ult_aura', ux, shY - 8, sprSize * 1.18, sprSize * 0.68, 11, self.t, isAct ? 0.88 : 0.62, true, u.slot * 1.8, 0);
        } else if (isAct) {
          self.drawAnimSheet4x2(ctx, 'anim_pedestal_rune', ux, shY - 4, sprSize * 1.24, sprSize * 0.72, 10, self.t, 0.84, true, 0, 0);
        } else {
          var auraCell = bKey === 'bg_cryo' ? 1 : (isCosB ? 3 : 0);
          var auraAl = 0.34 + Math.sin(self.t * 3.4) * 0.08;
          self.drawVfxCell(ctx, auraCell, ux, shY - 2, sprSize * 1.18, self.t * -0.9, auraAl, 0.36);
        }
      }

      // v18.5.8 Darkest Dungeon 2 / Epic Seven Volumetric Active-Turn Spotlight & Runic Cardinal Ground Rings (0 allocs!)
      if (isAct && !isKo) {
        var turnPulse = 0.72 + 0.28 * Math.sin(self.t * 4.2);
        var tBeam = self.getLinearGrad(ctx, 'actTurnBeam|' + h, 0, 0, 0, h * 0.88, [
          [0, 'rgba(255, 224, 128, 0.20)'],
          [0.62, 'rgba(255, 186, 68, 0.10)'],
          [1, 'rgba(255, 186, 68, 0)']
        ]);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.78 * turnPulse;
        ctx.fillStyle = tBeam;
        ctx.beginPath();
        ctx.moveTo(ux - 34, 0);
        ctx.lineTo(ux + 20, 0);
        ctx.lineTo(ux + sprSize * 0.56, groundY + 14);
        ctx.lineTo(ux - sprSize * 0.52, groundY + 14);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      if ((isAct || isTgt) && !isKo) {
        var rCol = isAct ? '#ffe078' : '#ff4658';
        var rGlowCol = isAct ? 'rgba(255,216,74,0.34)' : 'rgba(255,58,76,0.30)';
        var pulseR = 1 + Math.sin(self.t * (isAct ? 6.2 : 7.8)) * 0.05;
        var rx = sprSize * 0.45 * pulseR;
        var ry = 14.5 * dScale * pulseR;
        ctx.save();
        ctx.translate(ux, groundY + 5);
        // Soft ground halo pool
        var gPool = self.getGlowStamp('#fff6d2', rGlowCol);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = isAct ? 0.56 : 0.46;
        ctx.drawImage(gPool, -rx * 1.25, -ry * 1.35, rx * 2.5, ry * 2.7);
        ctx.restore();
        if (isTgt) {
          // v19.0.0: 8-Frame Perspective Crimson Target Lock Ring Art (zero procedural ellipses!)
          if (!self.drawAnimSheet4x2(ctx, 'anim_target_lock', 0, 2, rx * 2.65, rx * 1.50, 10, self.t, 0.96, true, 0, 0)) {
            ctx.strokeStyle = rCol; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          }
          var byTop = -sprSize * 0.90;
          var chY = byTop - 9 + Math.sin(self.t * 8.0) * 3;
          ctx.fillStyle = '#080406';
          ctx.beginPath(); ctx.moveTo(0, chY + 11); ctx.lineTo(-9, chY - 4); ctx.lineTo(0, chY - 1); ctx.lineTo(9, chY - 4); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ff5442';
          ctx.beginPath(); ctx.moveTo(0, chY + 8); ctx.lineTo(-6.5, chY - 2); ctx.lineTo(0, chY + 0.5); ctx.lineTo(6.5, chY - 2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffe596';
          ctx.beginPath(); ctx.arc(0, chY + 1.5, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Boss Phase 2 Enrage Crimson Aura + v19.5.0 Live 4x2 Flame Crown (anim_boss_rage_crown.webp)!
      if (u.isBoss && u.enraged) {
        ctx.save();
        var eRad = sprSize * (0.58 + Math.sin(self.t * 9) * 0.05);
        var eSt = self.getGlowStamp('rgba(255,34,68,0.44)', 'rgba(255,110,24,0.20)');
        ctx.drawImage(eSt, ux - eRad, uy - sprSize * 0.44 - eRad, eRad * 2, eRad * 2);
        ctx.restore();
        if (self.drawAnimSheet4x2) {
          self.drawAnimSheet4x2(ctx, 'anim_boss_rage_crown', ux, uy - sprSize * 0.90, sprSize * 0.66, sprSize * 0.40, 12, self.t, 0.94, true, 0, 0);
        }
      }
      if (isKo) ctx.globalAlpha = Math.pow(Math.max(0, u.koAnim), 1.35);
      // Elemental Casting Rune Circle beneath hero/enemy during ranged/sky/support cast!
      if (!isKo && self.anim && self.anim.actor === u && (self.anim.style === 'ranged' || self.anim.style === 'aoe_sky' || self.anim.style === 'support')) {
        var ccCol = self.getVfxColor(self.anim.vfx);
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = ccCol; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(ux, u.y + 4, 44, 13, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(ux, u.y + 4, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      // Allied Recruited Hero-Boss Visual Distinction (Golden-Cyan Imperial Forge Halo & Rim Glow!)
      var isAlliedBoss = (u.side === 'hero' && (u.id === 'ash_dragon' || u.id === 'lord_lava' || u.id === 'cryo_colossus' || u.id === 'void_lord' || u.id === 'goblin_pyro' || u.id === 'prime_colossus' || u.id === 'astral_architect'));
      if (isAlliedBoss) {
        ctx.save();
        // Forged Imperial Ground Rune Ring under allied Colossus (compact when 3+ Colossi stand together)
        var ringK = alliedBossCnt >= 3 ? 0.74 : 0.90;
        ctx.strokeStyle = '#ffd826'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(ux, groundY + 5, 38 * ringK, 10.5 * ringK, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#38e8ff'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(ux, groundY + 5, (43 + Math.sin(self.t * 5) * 1.6) * ringK, 12 * ringK, 0, 0, Math.PI * 2); ctx.stroke();
        // Royal-Gold Imperial Backlight Glow
        var ibRad = sprSize * 0.62;
        var ibSt = self.getGlowStamp('rgba(255,216,38,0.44)', 'rgba(56,232,255,0.22)');
        ctx.drawImage(ibSt, ux - ibRad, uy - sprSize * 0.46 - ibRad, ibRad * 2, ibRad * 2);
        ctx.restore();
      }
      // v16.7: Low-HP Danger Crimson Floor Pulse (<30% HP) + Attacker Anticipation Charge Aura!
      if (isLowHpHero) {
        ctx.save();
        var lp = 0.45 + 0.45 * Math.sin(self.t * 8.5);
        ctx.strokeStyle = 'rgba(255, 48, 66, ' + (0.65 * lp).toFixed(3) + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(ux, groundY + 5, 32 * dScale, 9 * dScale, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      var isAnimActor = (!isKo && self.phase === 'animating' && self.anim && self.anim.actor === u);
      if (isAnimActor) {
        var aap = self.anim.t / Math.max(0.01, self.anim.dur);
        if (aap < 0.34) {
          var chargeEnv = Math.sin((aap / 0.34) * Math.PI);
          var chCol = self.getVfxColor ? self.getVfxColor(self.anim.vfx) : '#ffd84a';
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          var chRad = sprSize * (0.58 + chargeEnv * 0.24);
          var chSt = self.getGlowStamp('#ffffff', chCol);
          ctx.globalAlpha = 0.62 * chargeEnv;
          ctx.drawImage(chSt, ux - chRad, uy - sprSize * 0.46 - chRad, chRad * 2, chRad * 2);
          ctx.restore();
        }
      }
      var dimBystander = false;
      if (!isKo && self.phase === 'animating' && self.anim && !self.anim.isSupport) {
        var bap = self.anim.t / Math.max(0.01, self.anim.dur);
        if (bap >= 0.14 && bap <= 0.70 && self.anim.actor !== u && self.anim.target !== u) {
          var isAoeTgt = (self.anim.sk && (self.anim.sk.target === 'all_enemies' || self.anim.sk.aoe) && u.side !== self.anim.actor.side);
          if (!isAoeTgt) dimBystander = true;
        }
      }
      // Rising Elemental Power Aura + v18.5.9 Duo-Fury Ready Golden Shoulder Halo (0 allocs!)
      if (u.side === 'hero' && !isKo && (self.fury >= 100 || (self.styleRankIdx || 0) >= 4 || u.shield > 0 || self.getUnitStatus(u, 'atkUp'))) {
        var aCol = (self.styleRankIdx || 0) >= 6 ? 'rgba(244,184,255,0.44)' : ((self.styleRankIdx || 0) >= 4 ? 'rgba(255,232,128,0.38)' : (self.fury >= 100 ? 'rgba(255,216,38,0.42)' : (u.shield > 0 ? 'rgba(76,232,255,0.28)' : 'rgba(255,96,38,0.28)')));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var agRad = sprSize * (self.fury >= 100 ? 0.62 : 0.56);
        var agSt = self.getGlowStamp(aCol, self.fury >= 100 ? 'rgba(255,146,32,0.26)' : null);
        ctx.globalAlpha = self.fury >= 100 ? (0.76 + 0.24 * Math.sin(self.t * 5.2 + (u.slot || 0))) : 0.90;
        ctx.drawImage(agSt, ux - agRad, uy - sprSize * 0.45 - agRad, agRad * 2, agRad * 2);
        ctx.restore();
      }

      // v20.0.10 Art-Polish: Permanent Glowing 4-Element Dragon Floor Seal under Awakened Golden Aurelion!
      if (!isKo && u.side === 'hero' && u.isApex && u.apexGold) {
        var fsImg = self.imgs && self.imgs.vfx_apex_floor_seal;
        var fsSz = sprSize * 1.18;
        ctx.save();
        ctx.translate(ux, groundY + 6);
        ctx.scale(1, 0.34);
        ctx.rotate(self.t * 0.42);
        if (fsImg && fsImg.complete && fsImg.naturalWidth > 0) {
          ctx.globalAlpha = 0.88 + 0.10 * Math.sin(self.t * 3.4);
          ctx.drawImage(fsImg, -fsSz * 0.5, -fsSz * 0.5, fsSz, fsSz);
        }
        ctx.restore();
      }

      // v6.3 Character Sprite: 2-Pose Switch, Single-Sprite Boss Attack Surge, KO Tumble & Pixel-Exact Silhouette Hit-Flash!
      var useAtkPose = false;
      var singleAtkSurge = 0;
      var isEnragedBoss = !!(u.isBoss && u.enraged);
      var enrAtkKey = u.asset + '_enrage_atk';
      var baseAtkKey = u.asset + '_atk';
      var atkKey = (isEnragedBoss && self.imgs[enrAtkKey] && self.imgs[enrAtkKey].complete) ? enrAtkKey : baseAtkKey;
      if (!isKo && self.anim && self.anim.actor === u) {
        var ap = self.anim.t / Math.max(0.01, self.anim.dur);
        if (ap >= 0.10 && ap <= 0.78 && self.imgs[atkKey] && self.imgs[atkKey].complete) {
          useAtkPose = true;
        } else if (ap >= 0.12 && ap <= 0.72) {
          singleAtkSurge = Math.sin(((ap - 0.12) / 0.60) * Math.PI);
        }
      } else if (!isKo && u.side === 'hero' && (self.phase === 'victory_salute' || (self.phase === 'ended' && self.pendingWin && self.pendingWin.win))) {
        useAtkPose = true;
        if (self.phase === 'victory_salute') {
          var vp = Math.min(1, 1 - (self.victorySaluteT || 0) / Math.max(0.01, self.victorySaluteMaxT || 0.78));
          singleAtkSurge = Math.sin(Math.min(1, vp * 1.4) * Math.PI) * 0.55;
        }
      }
      var breakKey = u.asset + '_break';
      var usingBreakSprite = !!(isBrokenBoss && !useAtkPose && self.imgs[breakKey] && self.imgs[breakKey].complete && self.imgs[breakKey].naturalWidth > 0);
      var enrKey = usingBreakSprite ? breakKey : ((isEnragedBoss && self.imgs[u.asset + '_enrage'] && self.imgs[u.asset + '_enrage'].complete) ? (u.asset + '_enrage') : u.asset);
      var imgKey = useAtkPose ? atkKey : enrKey;
      var img = self.imgs[imgKey];
      var usingSkinSprite = false;
      // Phase 6+ (v12.5): Use manifest skin sprite (idle AND skin_*_atk!) with fallback
      if (u.side === 'hero' && u.skin) {
        var skKey = useAtkPose ? (u.skin + '_atk') : u.skin;
        if (self.imgs[skKey] && self.imgs[skKey].complete && self.imgs[skKey].naturalWidth > 0) {
          img = self.imgs[skKey];
          usingSkinSprite = true;
        } else if (!useAtkPose && self.imgs[u.skin] && self.imgs[u.skin].complete && self.imgs[u.skin].naturalWidth > 0) {
          img = self.imgs[u.skin];
          usingSkinSprite = true;
        }
      }
      if (img && img.complete) {
        var hurtPow = (!isKo && u.flash > 0.06) ? u.flash : 0;
        var hurtDir = (u.side === 'enemy' ? 1 : -1);
        var hurtJitterX = hurtPow > 0.15 ? Math.sin(self.t * 85 + u.slot) * hurtPow * 4.5 : 0;
        var hurtTilt = hurtPow * hurtDir * 0.16;
        var hurtSkew = hurtPow * hurtDir * 0.12;
        var hurtSx = 1 - hurtPow * 0.08;
        var hurtSy = 1 + hurtPow * 0.06;
        ctx.save();
        var stanceShiftX = (!isKo && u.id === 'bastion' && (u.shield || 0) > 0 && Math.abs(u.ox || 0) < 4) ? 10 : 0;
        ctx.translate(ux + stanceShiftX + hurtJitterX, uy + 4 - hurtPow * 3.5);
        var koTilt = isKo ? (koDir * koP * 0.62) : (isBrokenBoss ? (usingBreakSprite ? -0.02 : -0.075) : 0);
        var totTilt = (u.tilt ? u.tilt * (useAtkPose ? 0.45 : 1.0) : 0) + koTilt + hurtTilt;
        if (totTilt) ctx.rotate(totTilt);
        var flip = (u.side === 'enemy' && !u.isBoss && u.asset.indexOf('enemy_') !== 0 && u.asset.indexOf('minion_') !== 0) ? -1 : 1;
        var dynSkew = singleAtkSurge * (u.side === 'hero' ? 0.11 : -0.11) + hurtSkew;
        if (Math.abs(dynSkew) > 0.002) ctx.transform(1, 0, dynSkew, 1, 0, 0);
        var surgeSc = 1 + singleAtkSurge * 0.11;
        ctx.scale(flip * sx * surgeSc * hurtSx, sy * surgeSc * hurtSy);
        // v14.0: ctx.filter removed for 60 FPS mobile WebView performance (all skins use native sprites)
        var drawH = useAtkPose ? Math.round(sprSize * 1.24) : sprSize;
        var aspect = (img.width && img.height) ? (img.width / img.height) : 1;
        var drawW = Math.round(drawH * aspect);
        var drawX = (u.side === 'hero' && (u.anchorX || u.anchorAtkX)) ? -drawW * (useAtkPose ? (u.anchorAtkX || 0.42) : (u.anchorX || 0.5)) : (useAtkPose ? ((u.side === 'enemy' && flip === 1) ? -drawW * 0.58 : -drawW * 0.42) : -drawW * 0.5);
        var drawY = useAtkPose ? -drawH * 0.88 : ((u.isDummy || u.asset === 'training_dummy_art') ? -drawH * 0.905 : -drawH * 0.92);
        var bendDir = (u.side === 'enemy' ? 1 : -1) * flip;
        var recBend = Math.min(1.0, Math.abs(u.recoilX || 0) / 18);
        var lungeBend = (!isKo && Math.abs(u.ox || 0) > 14) ? (Math.min(1.0, Math.abs(u.ox) / 95) * (u.side === 'hero' ? 6.5 : -6.5) * flip) : 0;
        var bendPx = (!isKo && (hurtPow > 0.08 || recBend > 0.14)) ? ((Math.max(hurtPow, recBend) * (u.isBoss ? 14.5 : 10.5)) * bendDir) : lungeBend;
        // Stage R2: Zero gelatinous strip-wobble on idle metal armor (strip deform strictly for hit recoil & Boss Phase 2 Rage tremors!)
        var waveAmp = (!isKo && !dimBystander && u.isBoss && u.enraged) ? 2.4 : 0;
        var wavePh = self.t * (u.enraged ? 6.4 : (isAnimActor ? 5.2 : 3.4)) + (u.slot || 0) * 1.9;
        var useStrip = (Math.abs(bendPx) > 0.45 || waveAmp > 0.2);
        if (u.flash > 0.35) {
          ctx.save();
          ctx.globalAlpha = u.flash * 0.26;
          var echoDx = (u.side === 'enemy' ? 5 : -5);
          if (useStrip) self.drawStripDeformedSprite(ctx, img, drawX + echoDx, drawY - 2, drawW, drawH, bendPx, waveAmp, wavePh);
          else ctx.drawImage(img, drawX + echoDx, drawY - 2, drawW, drawH);
          ctx.restore();
        }
        if (dimBystander) ctx.globalAlpha *= 0.72;
        else if (!isKo && self.phase === 'player_input' && self.activeUnit && u.side === 'hero' && self.activeUnit !== u) ctx.globalAlpha *= 0.87;
        var dashSpeed = Math.abs(u.ox || 0) + Math.abs(u.recoilX || 0) * 1.4 + Math.max(0, -(u.airY || 0)) * 0.65;
        if (!isKo && (dashSpeed > 14 || (isAnimActor && useAtkPose))) {
          var trailDir = ((u.ox || 0) !== 0 ? (u.ox > 0 ? -1 : 1) : (u.side === 'hero' ? -1 : 1)) * flip;
          var stepPx = Math.min(24, Math.max(11, dashSpeed * 0.18));
          var echoCnt = (u.isMythic || u.isBoss || (isAnimActor && useAtkPose)) ? 3 : 2;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (var ai = echoCnt; ai >= 1; ai--) {
            ctx.globalAlpha = (u.isMythic ? 0.28 : 0.21) / ai;
            ctx.drawImage(img, drawX + trailDir * stepPx * ai, drawY - ai * 1.8, drawW, drawH);
          }
          ctx.restore();
        }
        if (useStrip) {
          self.drawStripDeformedSprite(ctx, img, drawX, drawY, drawW, drawH, bendPx, waveAmp, wavePh);
        } else {
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
        }
        // v18.1.2 Universal Biome Environment Rim Light for ALL alive fighters (kills pasted-sticker look!)
        if (!isKo) {
          var hasImpLight = Boolean(self.impactLight && self.impactLight.life > 0);
          var doSheen = (!dimBystander && u.side === 'hero' && (self.fury >= 100 || isAnimActor));
          var rBg = (self.cfg && self.cfg.bg) || 'bg_lava';
          var rimCol = (hasImpLight && !dimBystander) ? self.impactLight.col
                     : (u.flash > 0.12 ? '#ffd285'
                     : (rBg === 'bg_cryo' ? '#66f2ff' : ((rBg === 'bg_astral' || rBg === 'bg_void' || rBg === 'ui_bg_rift') ? '#cf78ff' : (rBg === 'bg_prime' ? '#ffe478' : '#ff9438'))));
          var rimAl = (u.flash > 0.12) ? Math.min(0.65, 0.26 + u.flash * 0.42)
                    : (hasImpLight && !dimBystander ? 0.42 : (u.enraged ? 0.38 : (isAnimActor ? 0.32 : (isAct || u.isBoss ? 0.24 : 0.17))));
          var sheenPh = isAnimActor ? ((self.anim.t / Math.max(0.01, self.anim.dur)) * 1.4) : ((self.t * 0.48 + (u.slot || 0) * 0.27) % 1.0);
          self.renderSpriteRimAndSheen(ctx, img, drawX, drawY, drawW, drawH, u.side, rimCol, rimAl, doSheen, sheenPh);
        }
        // Stage 6.3: Subtle biome floor bounce-light on fighter boots/lower armor (0 allocs, grounds sprite in scene!)
        if (!isKo) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.36 * shSc;
          var grKissR = drawW * 0.42;
          ctx.drawImage(bStamp, -grKissR, -drawH * 0.36, grKissR * 2, drawH * 0.40);
          ctx.restore();
        }
        if (singleAtkSurge > 0.18 && self.anim) {
          var agCol = self.getVfxColor(self.anim.vfx);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = singleAtkSurge * 0.68;
          var glX = (u.side === 'hero' ? drawW * 0.16 : -drawW * 0.16);
          var glY = -drawH * 0.52;
          var grFSt = self.getGlowStamp('#ffffff', agCol);
          var grFR = drawH * 0.34;
          ctx.drawImage(grFSt, glX - grFR, glY - grFR, grFR * 2, grFR * 2);
          var glR = drawH * 0.22 * singleAtkSurge;
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(glX - glR, glY); ctx.lineTo(glX + glR, glY);
          ctx.moveTo(glX, glY - glR * 0.72); ctx.lineTo(glX, glY + glR * 0.72);
          ctx.stroke();
          ctx.restore();
        }
        // v18.1.2 Metallic Specular Hit-Flash (pure additive pop — 100% armor detail preserved, zero white cardboard!)
        if (u.flash > 0.06) {
          var fMask = self.getFlashMask(imgKey, img);
          if (fMask) {
            var flPow = u.flash * u.flash;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.min(0.38, flPow * 0.42);
            if (useStrip) self.drawStripDeformedSprite(ctx, fMask, drawX, drawY, drawW, drawH, bendPx, waveAmp, wavePh);
            else ctx.drawImage(fMask, drawX, drawY, drawW, drawH);
            if (u.flash > 0.68) {
              ctx.globalAlpha = Math.min(0.22, (u.flash - 0.68) * 0.65);
              if (useStrip) self.drawStripDeformedSprite(ctx, img, drawX, drawY, drawW, drawH, bendPx, waveAmp, wavePh);
              else ctx.drawImage(img, drawX, drawY, drawW, drawH);
            }
            ctx.restore();
          }
        }
        ctx.restore();
      }
      // v16.19 Step 10: Visible Monster-Hunter Molten Armor Fissure & Leaking Sparks on Cracked Boss!
      if (u.isBoss && u.armorCracked && !isKo) {
        var aPal = self.getBossArmorColors ? self.getBossArmorColors(u.id) : { col: '#ff7b1c', col2: '#ffe285' };
        var fxC = ux - sprSize * 0.04;
        var fyC = uy - sprSize * (isBrokenBoss ? 0.34 : 0.48);
        var fPulse = 0.65 + 0.35 * Math.sin(self.t * 8.2);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var fgSt = self.getGlowStamp(aPal.col2, aPal.col);
        ctx.globalAlpha = (isBrokenBoss ? 0.56 : 0.36) * fPulse;
        var fgR = sprSize * 0.24;
        ctx.drawImage(fgSt, fxC - fgR, fyC - fgR, fgR * 2, fgR * 2);

        ctx.globalAlpha = (isBrokenBoss ? 0.92 : 0.68) * fPulse;
        ctx.strokeStyle = aPal.col;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fxC - 18, fyC - 12);
        ctx.lineTo(fxC - 4, fyC - 2);
        ctx.lineTo(fxC + 6, fyC - 9);
        ctx.lineTo(fxC + 19, fyC + 8);
        ctx.moveTo(fxC - 4, fyC - 2);
        ctx.lineTo(fxC - 9, fyC + 15);
        ctx.stroke();

        ctx.strokeStyle = '#fffbe6';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        for (var lk = 0; lk < 4; lk++) {
          var lph = (self.t * 1.65 + lk * 0.25) % 1;
          var lx = fxC + Math.sin(self.t * 5 + lk * 2.1) * 10 + (lk - 1.5) * 6;
          var ly = fyC - lph * 36;
          ctx.globalAlpha = (1 - lph) * 0.85;
          ctx.fillStyle = (lk % 2 === 0) ? '#fffbe6' : aPal.col2;
          ctx.beginPath(); ctx.arc(lx, ly, 1.9 * (1 - lph * 0.45), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      // v3.0.0 VFX Art Pack: persistent cracked fracture overlay on bosses with broken armor parts
      if (!isKo && u.isBoss && u.parts && u.parts.some(function(p) { return p && p.broken; })) {
        var bIdO = String(u.id || '');
        var ovKey = (bIdO.indexOf('cryo') !== -1) ? 'vfx_crack_ice' : ((bIdO.indexOf('void') !== -1 || bIdO.indexOf('astral') !== -1) ? 'vfx_crack_obsidian' : 'vfx_crack_magma');
        var ovImg = (self.imgs && self.imgs[ovKey]) || (FCL.LOADER && FCL.LOADER.cache && FCL.LOADER.cache[ovKey]);
        if (ovImg && ovImg.complete && ovImg.naturalWidth > 0) {
          var ovW = sprSize * 0.78;
          var ovH = ovW * (ovImg.naturalHeight / ovImg.naturalWidth);
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.46 + Math.sin(self.t * 4.5) * 0.14;
          ctx.drawImage(ovImg, ux - ovW * 0.5, uy - sprSize * 0.48 - ovH * 0.5, ovW, ovH);
          ctx.restore();
        }
      }
      if (isBrokenBoss) {
        self.drawVfxCell(ctx, 2, ux, uy - sprSize * 0.56, sprSize * (0.92 + Math.sin(self.t * 9) * 0.08), self.t * 2.2, 0.48, 1);
        ctx.save();
        var stY = uy - sprSize * 0.88;
        for (var stI = 0; stI < 3; stI++) {
          var sAng = self.t * 4.8 + (stI * Math.PI * 2) / 3;
          var sxS = ux + Math.cos(sAng) * (sprSize * 0.26);
          var syS = stY + Math.sin(sAng) * 6;
          ctx.fillStyle = '#ffe658';
          ctx.strokeStyle = '#0c0504';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sxS, syS - 5.5); ctx.lineTo(sxS + 4.5, syS);
          ctx.lineTo(sxS, syS + 5.5); ctx.lineTo(sxS - 4.5, syS);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      // (v16.0a: duplicate flat shield ellipse removed — rendered once cleanly below!)

      // v13.2: Live Elemental Status Auras & Shield Dome rendered directly on fighters (60 FPS, 0 allocs)
      if (!isKo) {
        var tNow = self.t || 0;
        var stList = u.statuses || [];
        var hasBurn = false, hasFreeze = false, hasPoison = false, hasStun = false, hasBreak = false;
        for (var si = 0; si < stList.length; si++) {
          var sid = stList[si].id;
          if (sid === 'burn') hasBurn = true;
          else if (sid === 'freeze') hasFreeze = true;
          else if (sid === 'poison') hasPoison = true;
          else if (sid === 'stun') hasStun = true;
          else if (sid === 'break') hasBreak = true;
        }
        // 1. Runic Energy Shield Dome (true RGBA hollow-center barrier + impact ripple pulse!)
        if (u.shield > 0) {
          var shRip = u.shieldRipple || 0;
          var shA = 0.36 + Math.sin(tNow * 4.6 + u.slot) * 0.08 + shRip * 0.32; if (shA > 0.72) shA = 0.72;
          var shSc = 1.0 + shRip * 0.14;
          self.drawAnimSheet4x2(ctx, 'anim_shield_dome', ux, uy - sprSize * 0.44, sprSize * 1.08 * shSc, sprSize * 1.02 * shSc, 9, tNow, shA, true, u.slot * 1.7, 0);
          if (shRip > 0.05) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = shRip * 0.55;
            ctx.strokeStyle = '#9cf6ff';
            ctx.lineWidth = 2.4 * shRip + 0.8;
            ctx.beginPath();
            ctx.ellipse(ux, uy - sprSize * 0.44, sprSize * (0.46 + (1 - shRip) * 0.20), sprSize * (0.44 + (1 - shRip) * 0.18), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
        // 2. Burn Flame Swirl Aura (8-frame painted animation)
        if (hasBurn) {
          self.drawAnimSheet4x2(ctx, 'anim_aura_burn', ux, uy - sprSize * 0.36, sprSize * 0.96, sprSize * 0.96, 11, tNow, 0.82, true, u.slot * 2.1, 0);
        }
        // 3. Freeze Glacial Spikes & Frost Mist (8-frame painted animation)
        if (hasFreeze) {
          if (!self.drawAnimSheet4x2(ctx, 'anim_aura_freeze', ux, uy - sprSize * 0.28, sprSize * 0.96, sprSize * 0.84, 9, tNow, 0.84, true, u.slot * 1.9, 0)) {
            self.drawVfxCell16(ctx, 1, 2, ux, uy - sprSize * 0.26, sprSize * 0.68, tNow * 0.65, 0.52, 0.72);
          }
        }
        // 4. Poison Toxic Mist & Bubbles Aura (8-frame painted animation)
        if (hasPoison) {
          self.drawAnimSheet4x2(ctx, 'anim_aura_poison', ux, uy - sprSize * 0.38, sprSize * 0.92, sprSize * 0.96, 9, tNow, 0.80, true, u.slot * 1.5, 0);
        }
        // 5. Stun Spinning Golden Star Halo above head (8-frame painted animation)
        if (hasStun) {
          self.drawAnimSheet4x2(ctx, 'anim_aura_stun', ux, uy - sprSize * 0.88, sprSize * 0.76, sprSize * 0.42, 11, tNow, 0.92, true, u.slot * 2.0, 0);
        }
        var hasBuff = stList.some(function(s) { return s.id === 'atkUp' || s.id === 'spdUp' || s.id === 'critUp'; });
        if (hasBuff) self.drawAnimSheet4x2(ctx, 'anim_buff_aura', ux, uy - sprSize * 0.42, sprSize * 0.92, sprSize * 0.88, 10, tNow, 0.72, true, u.slot * 1.4, 0);
        // 6. Armor Break Painted Shattered Shield Emblem
        if (hasBreak) {
          var abImg = self.imgs && self.imgs.vfx_armor_break;
          if (abImg && abImg.complete && abImg.naturalWidth > 0) {
            var abSc = (0.92 + Math.sin(tNow * 7.5 + u.slot) * 0.12) * Math.max(20, sprSize * 0.24);
            ctx.save();
            ctx.globalAlpha = 0.88;
            ctx.drawImage(abImg, ux + sprSize * 0.24 - abSc * 0.5, uy - sprSize * 0.62 - abSc * 0.5, abSc, abSc);
            ctx.restore();
          }
        }
        // v2.0.1 Starter Hero Stance Visuals (0 per-frame allocs!)
        if (u.side === 'hero' && u.alive) {
          if (u.id === 'ragnar' && (u.hp / Math.max(1, u.maxHp)) < 0.65) {
            var ragSt = self.getGlowStamp('#ffaa42', '#ff2818');
            var ragPulse = 0.24 + 0.14 * Math.sin(tNow * 6.5);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = ragPulse;
            var ragR = sprSize * 0.56;
            ctx.drawImage(ragSt, ux - ragR, uy - sprSize * 0.48 - ragR, ragR * 2, ragR * 2);
            ctx.restore();
          } else if (u.id === 'iskra' && (u.iskraCharges || 0) > 0) {
            var icCnt = Math.min(3, u.iskraCharges || 0);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (var ici = 0; ici < icCnt; ici++) {
              var iAng = tNow * 2.8 + ici * (Math.PI * 2 / 3);
              var ixP = ux + Math.cos(iAng) * (sprSize * 0.34);
              var iyP = uy - sprSize * 0.62 + Math.sin(iAng) * 10;
              ctx.fillStyle = '#5ef2ff';
              ctx.globalAlpha = 0.88;
              ctx.beginPath();
              ctx.moveTo(ixP, iyP - 5); ctx.lineTo(ixP + 3.5, iyP); ctx.lineTo(ixP, iyP + 5); ctx.lineTo(ixP - 3.5, iyP);
              ctx.closePath(); ctx.fill();
            }
            ctx.restore();
          } else if (u.id === 'seraphima') {
            // Golden sunlit halo + 2 drifting radiant light motes
            var serSt = self.getGlowStamp('#fff8d6', '#ffd84a');
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.24 + 0.10 * Math.sin(tNow * 3.4);
            var serR = sprSize * 0.34;
            ctx.drawImage(serSt, ux - serR, uy - sprSize * 0.78 - serR, serR * 2, serR * 2);
            for (var sfi = 0; sfi < 2; sfi++) {
              var sfp = (tNow * 0.55 + sfi * 0.5) % 1.0;
              var sfx = ux + Math.sin(tNow * 2.2 + sfi * 3.1) * (sprSize * 0.24);
              var sfy = uy - sprSize * (0.28 + sfp * 0.62);
              ctx.globalAlpha = Math.sin(sfp * Math.PI) * 0.85;
              ctx.fillStyle = '#fff5be';
              ctx.beginPath();
              ctx.ellipse(sfx, sfy, 3.8, 1.6, Math.sin(tNow * 2 + sfi) * 0.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (u.id === 'alchemist') {
            // 3 rising toxic-emerald alchemy bubbles drifting above flask hand
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (var abi = 0; abi < 3; abi++) {
              var abp = (tNow * 0.72 + abi * 0.333) % 1.0;
              var abx = ux + sprSize * 0.12 + Math.sin(tNow * 3.5 + abi * 2.2) * 8;
              var aby = uy - sprSize * (0.34 + abp * 0.44);
              ctx.globalAlpha = (1 - abp) * 0.82;
              ctx.strokeStyle = (abi === 1) ? '#d8ff72' : '#5cff9d';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(abx, aby, 2.2 + abp * 2.4, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
          } else if (u.id === 'vulcan') {
            // Smoldering molten forge embers rising from Vulcan's heavy chains
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (var vci = 0; vci < 3; vci++) {
              var vcp = (tNow * 0.92 + vci * 0.33) % 1.0;
              var vcx = ux + (vci - 1) * (sprSize * 0.14) + Math.sin(tNow * 4 + vci) * 5;
              var vcy = uy - sprSize * (0.22 + vcp * 0.56);
              ctx.globalAlpha = (1 - vcp) * 0.88;
              ctx.fillStyle = (vci === 1) ? '#ffe066' : '#ff6818';
              ctx.beginPath(); ctx.arc(vcx, vcy, 2.4 - vcp * 1.1, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          } else if (u.id === 'vector') {
            // Rotating cyan holographic chrono-targeting arc behind Vector's shoulder
            var vcx0 = ux - sprSize * 0.08, vcy0 = uy - sprSize * 0.58, vRad = sprSize * 0.24;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#38e8ff';
            ctx.lineWidth = 1.6;
            ctx.globalAlpha = 0.62 + 0.20 * Math.sin(tNow * 4.5);
            ctx.beginPath(); ctx.arc(vcx0, vcy0, vRad, tNow * 1.8, tNow * 1.8 + 1.9); ctx.stroke();
            ctx.beginPath(); ctx.arc(vcx0, vcy0, vRad, tNow * 1.8 + Math.PI, tNow * 1.8 + Math.PI + 1.5); ctx.stroke();
            ctx.restore();
          } else if (u.id === 'selena') {
            // Luminous silver-violet crescent moon sigil pulsing softly behind Selena
            var smx = ux - sprSize * 0.16, smy = uy - sprSize * 0.74, smR = Math.max(7, sprSize * 0.085);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.68 + 0.24 * Math.sin(tNow * 3.8);
            ctx.strokeStyle = '#e0b8ff';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(smx, smy, smR, -Math.PI * 0.72, Math.PI * 0.62);
            ctx.stroke();
            ctx.restore();
          } else if (u.id === 'freya') {
            // 3 orbiting aurora-mint 4-point frost crystals around Freya
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (var fci = 0; fci < 3; fci++) {
              var fAng = tNow * 2.1 + fci * (Math.PI * 2 / 3);
              var fcx = ux + Math.cos(fAng) * (sprSize * 0.30);
              var fcy = uy - sprSize * 0.54 + Math.sin(fAng) * 9;
              ctx.globalAlpha = 0.78;
              ctx.fillStyle = (fci === 1) ? '#a8ffff' : '#46ffbe';
              ctx.beginPath();
              ctx.moveTo(fcx, fcy - 4.2); ctx.lineTo(fcx + 3.0, fcy);
              ctx.lineTo(fcx, fcy + 4.2); ctx.lineTo(fcx - 3.0, fcy);
              ctx.closePath(); ctx.fill();
            }
            ctx.restore();
          } else if (u.id === 'aurelion_apex') {
            // 4 orbiting elemental dragon motes (flame/frost/storm/earth — brighter & faster when Golden!)
            var apCols = ['#ff7a24', '#5ceeff', '#c45cff', '#52e86b'];
            var apSpd = u.apexGold ? 3.2 : 1.9;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (var api = 0; api < 4; api++) {
              var aAng = tNow * apSpd + api * (Math.PI * 0.5);
              var apx = ux + Math.cos(aAng) * (sprSize * 0.38);
              var apy = uy - sprSize * 0.52 + Math.sin(aAng) * 11;
              ctx.globalAlpha = u.apexGold ? 0.94 : 0.74;
              ctx.fillStyle = apCols[api];
              ctx.beginPath(); ctx.arc(apx, apy, u.apexGold ? 3.4 : 2.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
        }
        // v2.2.0 Stage 6.3: On-Body Boss Part Reticles + Persistent Localized Broken-Part Damage (0 allocs!)
        if (u.isBoss && u.alive && u.parts && u.parts.length && self.phase !== 'boss_intro' && self.phase !== 'boss_phase2' && self.phase !== 'duo_cinematic') {
          for (var pti = 0; pti < u.parts.length; pti++) {
            var pt = u.parts[pti];
            if (!pt) continue;
            var pxB = ux + sprSize * (pt.rx || 0);
            var pyB = uy + sprSize * (pt.ry || -0.5);
            if (pt.broken) {
              var bCol = pt.col || '#ff6a18';
              var bPulse = 0.62 + 0.30 * Math.sin(tNow * 5.4 + pti * 2.1);
              var scR = Math.max(9, 13 * dScale);
              ctx.save();
              ctx.fillStyle = 'rgba(7, 3, 6, 0.78)';
              ctx.beginPath();
              ctx.ellipse(pxB, pyB, scR * 0.92, scR * 0.62, pti ? -0.35 : 0.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.lineCap = 'round';
              ctx.strokeStyle = '#070308';
              ctx.lineWidth = 3.0 * dScale;
              ctx.beginPath();
              ctx.moveTo(pxB - scR * 1.15, pyB - scR * 0.45);
              ctx.lineTo(pxB - scR * 0.25, pyB - scR * 0.08);
              ctx.lineTo(pxB + scR * 0.35, pyB + scR * 0.22);
              ctx.lineTo(pxB + scR * 1.18, pyB - scR * 0.12);
              ctx.moveTo(pxB - scR * 0.15, pyB - scR * 0.05);
              ctx.lineTo(pxB + scR * 0.22, pyB - scR * 0.98);
              ctx.moveTo(pxB + scR * 0.10, pyB + scR * 0.14);
              ctx.lineTo(pxB - scR * 0.42, pyB + scR * 0.96);
              ctx.stroke();
              ctx.strokeStyle = bCol;
              ctx.lineWidth = 1.45 * dScale;
              ctx.globalAlpha = bPulse;
              ctx.stroke();
              var fGlow = self.getGlowStamp(bCol, null);
              ctx.globalCompositeOperation = 'lighter';
              ctx.globalAlpha = 0.38 * bPulse;
              var fgR = scR * 1.9;
              ctx.drawImage(fGlow, pxB - fgR, pyB - fgR, fgR * 2, fgR * 2);
              ctx.globalCompositeOperation = 'source-over';
              for (var bsi = 0; bsi < 2; bsi++) {
                var bp = (tNow * 0.85 + pti * 0.47 + bsi * 0.5) % 1.0;
                var smX = pxB + Math.sin(tNow * 3.1 + bsi * 2.4 + pti) * (6 * dScale);
                var smY = pyB - bp * (28 * dScale);
                ctx.globalAlpha = (1 - bp) * 0.46;
                ctx.fillStyle = '#120a0d';
                ctx.beginPath();
                ctx.arc(smX, smY, (4.2 + bp * 7.5) * dScale, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.globalCompositeOperation = 'lighter';
              for (var bki = 0; bki < 3; bki++) {
                var kp = (tNow * 1.45 + pti * 0.33 + bki * 0.333) % 1.0;
                var kAng = -1.9 + bki * 0.95 + Math.sin(tNow * 2.2 + bki) * 0.25;
                var kDist = kp * (22 * dScale);
                var spX = pxB + Math.cos(kAng) * kDist;
                var spY = pyB + Math.sin(kAng) * kDist + kp * kp * (10 * dScale);
                ctx.globalAlpha = (1 - kp) * 0.92;
                ctx.fillStyle = (bki === 1) ? '#fff6d0' : bCol;
                ctx.beginPath();
                ctx.arc(spX, spY, (2.1 - kp * 1.2) * dScale, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
              continue;
            }
            var isFocP = (u.targetPartIdx === pti);
            var pRad = isFocP ? (13 + Math.sin(tNow * 6.2) * 2.2) : 9;
            ctx.save();
            ctx.globalAlpha = isFocP ? 0.92 : 0.42;
            ctx.strokeStyle = pt.col || '#ffd84a';
            ctx.lineWidth = isFocP ? 2.2 : 1.4;
            ctx.beginPath();
            ctx.arc(pxB, pyB, pRad, 0, Math.PI * 2);
            ctx.stroke();
            if (isFocP) {
              // 4 crisp crosshair ticks
              var tk = pRad + 4;
              ctx.beginPath();
              ctx.moveTo(pxB - tk, pyB); ctx.lineTo(pxB - pRad + 3, pyB);
              ctx.moveTo(pxB + pRad - 3, pyB); ctx.lineTo(pxB + tk, pyB);
              ctx.moveTo(pxB, pyB - tk); ctx.lineTo(pxB, pyB - pRad + 3);
              ctx.moveTo(pxB, pyB + pRad - 3); ctx.lineTo(pxB, pyB + tk);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
        // v2.0.1 Monster Hunter Boss Visual Damage Wear (<40% HP OR ANY Broken Boss Part: rising smoke & fractured armor sparks!)
        var brokenPartsCnt = (u.isBoss && u.parts) ? u.parts.filter(function(p) { return p && p.broken; }).length : 0;
        if (u.isBoss && u.alive && ((u.hp / Math.max(1, u.maxHp)) < 0.40 || brokenPartsCnt > 0)) {
          var wearCol = (u.id === 'boss_cryo') ? '#5eeeff' : ((u.id === 'boss_void' || u.id === 'boss_astral') ? '#d678ff' : '#ff6a18');
          ctx.save();
          for (var wi = 0; wi < 4; wi++) {
            var wp = (tNow * 0.72 + wi * 0.25) % 1.0;
            var wx = ux + Math.sin(tNow * 2.4 + wi * 2.1) * (sprSize * 0.22);
            var wy = uy - sprSize * (0.28 + wp * 0.62);
            var wr = (6 + wp * 11) * dScale;
            ctx.globalAlpha = (1 - wp) * 0.34;
            ctx.fillStyle = '#140c10';
            ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.fill();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (1 - wp) * 0.82;
            ctx.fillStyle = wearCol;
            ctx.beginPath(); ctx.arc(wx + 5, wy + 6, (2.4 - wp * 1.4) * dScale, 0, Math.PI * 2); ctx.fill();
            ctx.globalCompositeOperation = 'source-over';
          }
          ctx.restore();
        }
        // 6. Armor Break subtle crimson rift pulse via vfx_atlas_4x4
        if (hasBreak) {
          self.drawVfxCell16(ctx, 0, 1, ux, uy - sprSize * 0.46, sprSize * 0.42, 0.78, 0.38 + Math.sin(tNow * 6) * 0.14, 1);
        }
      }

      // Allied Boss imperial diamond pin rendered cleanly on hex badge below (zero text clutter!)
      if (isKo) { ctx.restore(); return; }
            // ===== v18.1.1 CLEAN DIEGETIC OVERHEAD HUD (Zero Duplicate Boss Bar!) =====
      if (self.phase === 'boss_intro' || self.phase === 'boss_phase2') { ctx.restore(); return; }
      var bw = Math.round((u.isBoss ? 124 : 62) * uiSc);
      var hexR = Math.round((u.isBoss ? 12.0 : 11) * uiSc);
      var hx = Math.max(hexR + 10, Math.min(w - bw - hexR - 14, ux - bw * 0.5 - 3));
      var zoomPad = Math.max(0, (self.camZoom - 1) * 145);
      var minTopY = Math.round((u.isBoss ? 82 : 52) * uiSc) + zoomPad;
      var by = Math.max(minTopY, uy - sprSize * (u.isBoss ? 0.88 : 0.95));
      var bx = hx + hexR + Math.round(3 * uiSc);
      var clsCfg = FCL.CONFIG.CLASSES[u.cls] || FCL.CONFIG.CLASSES.might;

      // v18.1.1: Boss HP, Name, Break Pips, Statuses & Execute live ONLY in the top Forged Art #bat-boss-bar!
      // On canvas over the Boss sprite, render ONLY tactical Intent/Omen, Class Chevron & Player-Input Preview.
      if (u.isBoss) {
        var bossHasOmen = Boolean(u.side === 'enemy' && u.alive && u.omen);
        var bossHasIntent = Boolean(!bossHasOmen && u.side === 'enemy' && u.alive && u.intent);
        var bossIntentRect = bossHasIntent ? self.renderEnemyIntent(ctx, u, bx, by + Math.round(14 * uiSc), bw, w) : null;
        if (bossHasOmen) {
          var bom = u.omen;
          var bomPulse = 0.65 + 0.35 * Math.sin(self.t * 11);
          var bomTxt = 'ОМЕН: ' + bom.label + '  ' + (bom.prog || 0) + '/' + bom.need;
          ctx.save();
          ctx.font = '900 ' + Math.round(9.5 * uiSc) + 'px "FCNarrow", sans-serif';
          var bomW = Math.round(Math.max(122 * uiSc, ctx.measureText(bomTxt).width + 22 * uiSc));
          var bomH = Math.round(17 * uiSc);
          var bomX = Math.max(14, Math.min(w - bomW - 14, ux - bomW * 0.5));
          var bomY = Math.max(Math.round(62 * uiSc), by - Math.round(10 * uiSc));
          self.roundRect(ctx, bomX, bomY, bomW, bomH, 7);
          ctx.fillStyle = 'rgba(72, 8, 18, 0.94)';
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = bomPulse > 0.8 ? '#fff288' : '#ff3850';
          ctx.stroke();
          var bomFrac = Math.max(0, Math.min(1, (bom.prog || 0) / Math.max(1, bom.need)));
          if (bomFrac > 0) {
            ctx.fillStyle = '#ffd84a';
            ctx.fillRect(bomX + 4, bomY + bomH - 3.2, (bomW - 8) * bomFrac, 2.2);
          }
          ctx.fillStyle = '#fff5d8';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(bomTxt, bomX + bomW * 0.5, bomY + bomH * 0.48);
          ctx.restore();
          bossIntentRect = { cx: bomX + bomW * 0.5, top: bomY };
        }
        if (u.side === 'enemy' && self.activeUnit && self.activeUnit.side === 'hero' && self.phase === 'player_input') {
          var bAdv = self.getClassMult(self.activeUnit.cls, u.cls);
          if (bAdv !== 1.0) {
            ctx.save();
            var bcSc = uiSc;
            var bchX = Math.max(24, Math.min(w - 24, bossIntentRect ? bossIntentRect.cx : ux));
            var bchBob = Math.sin(self.t * 6.5) * (2.0 * bcSc);
            var bchY = Math.max(Math.round(54 * bcSc), (bossIntentRect ? (bossIntentRect.top - Math.round(10 * bcSc)) : (by - Math.round(12 * bcSc)))) + bchBob;
            var baw = 9.0 * bcSc, bah = 10.0 * bcSc;
            ctx.translate(bchX, bchY);
            ctx.beginPath();
            ctx.moveTo(-baw, -bah * 0.55); ctx.lineTo(baw, -bah * 0.55); ctx.lineTo(0, bah * 0.72); ctx.closePath();
            ctx.lineJoin = 'round';
            ctx.lineWidth = 3.0 * bcSc; ctx.strokeStyle = '#070404'; ctx.stroke();
            ctx.fillStyle = bAdv > 1 ? '#42f538' : '#ff3342'; ctx.fill();
            ctx.restore();
          }
          if (isTgt && self.getHeroSkillPreview) {
            var bpvIdx = self.previewSkillIdx;
            if (bpvIdx === null || bpvIdx === undefined) {
              var bauP = self.activeUnit;
              bpvIdx = 0;
              for (var bpi0 = 0; bpi0 < (bauP.skills || []).length; bpi0++) {
                var bpsk = bauP.skills[bpi0];
                if (bpsk && !bpsk.passive && bpsk.mult && !(bpsk.unlockStar && bauP.stars < bpsk.unlockStar) && (bauP.cds[bpi0] || 0) <= 0) {
                  bpvIdx = bpi0;
                  if (bpi0 >= 1) break;
                }
              }
            }
            var bpv = self.getHeroSkillPreview(self.activeUnit, bpvIdx, u);
            var bpvTag = (bpv && bpv.dmg > 0) ? (bpv.willKill ? 'УБЬЁТ!' : (bpv.hitsPhaseGate ? 'ФАЗА!' : (bpv.willBreak ? 'ПРОБОЙ!' : ''))) : '';
            if (bpvTag) {
              ctx.save();
              ctx.font = '900 ' + Math.round(8.8 * uiSc) + 'px "FCNarrow", sans-serif';
              var bptw = Math.round(ctx.measureText(bpvTag).width + 12 * uiSc);
              var bpth = Math.round(14 * uiSc);
              var bptx = Math.max(14, Math.min(w - bptw - 14, ux - bptw * 0.5));
              var bpty = (bossIntentRect ? (bossIntentRect.top + 22 * uiSc) : by + 6);
              self.roundRect(ctx, bptx, bpty, bptw, bpth, 5);
              ctx.fillStyle = bpv.willKill ? 'rgba(182, 16, 44, 0.94)' : 'rgba(168, 96, 8, 0.94)';
              ctx.fill();
              ctx.strokeStyle = '#fff5a8'; ctx.lineWidth = 1.2; ctx.stroke();
              ctx.fillStyle = '#fffbe6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText(bpvTag, bptx + bptw * 0.5, bpty + bpth * 0.54);
              ctx.restore();
            }
          }
        }
        ctx.restore();
        return;
      }

      // v16.24 Step 17: Diegetic Morra Blood Multiplier Pill above her HP bar when boosted!
      if (u.side === 'hero' && u.id === 'morra' && self.getMorraMult) {
        var mmVal = self.getMorraMult(u);
        if (mmVal >= 1.12) {
          var isPeak = mmVal >= 2.0;
          var mmTxt = '×' + mmVal.toFixed(2);
          ctx.save();
          ctx.font = '900 ' + Math.round(9.5 * uiSc) + 'px "FCNarrow", sans-serif';
          var mmW = Math.round(Math.max(36 * uiSc, ctx.measureText(mmTxt).width + 10 * uiSc));
          var mmH = Math.round(13.5 * uiSc);
          var mmX = bx + bw - mmW + 2;
          var mmY = by - mmH - 3;
          self.roundRect(ctx, mmX, mmY, mmW, mmH, 6);
          ctx.fillStyle = isPeak ? 'rgba(138, 12, 36, 0.94)' : 'rgba(54, 14, 28, 0.90)';
          ctx.fill();
          ctx.strokeStyle = isPeak ? '#46ffd2' : '#ff4668';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = isPeak ? '#fff2b8' : '#ffd8e0';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(mmTxt, mmX + mmW * 0.5, mmY + mmH * 0.52);
          ctx.restore();
        }
      }
      // v20.0.5 Stage 7: Live 4 Orbiting Elemental Spheres + Diegetic Pill for АУРЕЛИОН (0 shadowBlur, cached stamps!)
      if (!isKo && u.side === 'hero' && u.isApex && u.apexOrbs) {
        var orbKeys = ['flame', 'frost', 'storm', 'earth'];
        var orbCols = { flame: '#ff6e26', frost: '#4ce8ff', storm: '#c45cff', earth: '#ffd84a' };
        var litN = 0;
        var oCx = ux;
        var oCy = uy - sprSize * 0.56;
        var oRx = sprSize * 0.48;
        var oRy = sprSize * 0.19;
        var baseAng = self.t * (u.apexGold ? 2.5 : 1.55);
        ctx.save();
        for (var oi = 0; oi < 4; oi++) {
          var ok = orbKeys[oi];
          var isLit = Boolean(u.apexGold || u.apexOrbs[ok]);
          if (isLit) litN++;
          var ang = baseAng + oi * (Math.PI * 0.5);
          var oxP = oCx + Math.cos(ang) * oRx;
          var oyP = oCy + Math.sin(ang) * oRy;
          var oSz = Math.max(18, sprSize * (isLit ? 0.165 : 0.105));
          var orbImg = self.imgs && self.imgs['orb_apex_' + ok];
          if (isLit) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            var oSt = self.getGlowStamp('#fff8d6', orbCols[ok]);
            ctx.globalAlpha = u.apexGold ? 0.86 : 0.72;
            ctx.drawImage(oSt, oxP - oSz * 0.95, oyP - oSz * 0.95, oSz * 1.9, oSz * 1.9);
            ctx.restore();
            if (orbImg && orbImg.complete && orbImg.naturalWidth > 0) {
              ctx.save();
              ctx.translate(oxP, oyP);
              ctx.rotate(self.t * (oi % 2 === 0 ? 1.1 : -1.1));
              ctx.globalAlpha = 1.0;
              ctx.drawImage(orbImg, -oSz * 0.5, -oSz * 0.5, oSz, oSz);
              ctx.restore();
            } else {
              ctx.beginPath(); ctx.arc(oxP, oyP, oSz * 0.35, 0, Math.PI * 2); ctx.fillStyle = orbCols[ok]; ctx.fill();
            }
          } else {
            if (orbImg && orbImg.complete && orbImg.naturalWidth > 0) {
              ctx.save();
              ctx.globalAlpha = 0.30;
              ctx.drawImage(orbImg, oxP - oSz * 0.5, oyP - oSz * 0.5, oSz, oSz);
              ctx.restore();
            } else {
              ctx.beginPath(); ctx.arc(oxP, oyP, oSz * 0.30, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(18, 14, 22, 0.72)'; ctx.fill();
            }
          }
        }
        ctx.restore();
        var apTxt = u.apexGold ? '★ ЗОЛОТОЙ' : ('СТИХИИ ' + litN + '/4');
        ctx.save();
        ctx.font = '900 ' + Math.round(9.0 * uiSc) + 'px "FCNarrow", sans-serif';
        var apW = Math.round(Math.max(58 * uiSc, ctx.measureText(apTxt).width + 10 * uiSc));
        var apH = Math.round(13.5 * uiSc);
        var apX = bx + bw - apW + 2;
        var apY = by - apH - 3;
        self.roundRect(ctx, apX, apY, apW, apH, 6);
        ctx.fillStyle = u.apexGold ? 'rgba(168, 108, 10, 0.96)' : 'rgba(14, 48, 42, 0.92)';
        ctx.fill();
        ctx.strokeStyle = u.apexGold ? '#fff288' : '#46ffbe';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = u.apexGold ? '#fffbe0' : '#c8ffea';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(apTxt, apX + apW * 0.5, apY + apH * 0.52);
        ctx.restore();
      }
      // v16.25 Step 18: Diegetic Hephaestion 'СПЛАВ ×N' Pill above HP bar
      if (u.side === 'hero' && u.id === 'hephaestion' && (u.alloyStacks || 0) > 0) {
        var alN = Math.min(10, u.alloyStacks || 0);
        var isAlPeak = alN >= 7;
        var alTxt = 'СПЛАВ ×' + alN;
        ctx.save();
        ctx.font = '900 ' + Math.round(9.0 * uiSc) + 'px "FCNarrow", sans-serif';
        var alW = Math.round(Math.max(50 * uiSc, ctx.measureText(alTxt).width + 10 * uiSc));
        var alH = Math.round(13.5 * uiSc);
        var alX = bx + bw - alW + 2;
        var alY = by - alH - 3;
        self.roundRect(ctx, alX, alY, alW, alH, 6);
        ctx.fillStyle = isAlPeak ? 'rgba(176, 62, 6, 0.95)' : 'rgba(68, 28, 8, 0.90)';
        ctx.fill();
        ctx.strokeStyle = isAlPeak ? '#fff288' : '#ff8c2e';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = isAlPeak ? '#fffce0' : '#ffd898';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(alTxt, alX + alW * 0.5, alY + alH * 0.52);
        ctx.restore();
      }
      // v17.3 (2.3): Slice & Dice / Slay the Spire Hero Lethal Danger Badge (crisp vector skull, 0 emoji tofu!)
      if (u.side === 'hero' && u.alive && self.enemies && self.enemies.length) {
        var inLethal = false;
        for (var lei = 0; lei < self.enemies.length; lei++) {
          var leE = self.enemies[lei];
          if (leE && leE.alive && leE.intent && leE.intent.lethalUids && leE.intent.lethalUids.indexOf(u.uid) !== -1) {
            if (!self.getUnitStatus(leE, 'stun') && !self.getUnitStatus(leE, 'freeze')) { inLethal = true; break; }
          }
        }
        if (inLethal) {
          var skPulse = 0.72 + 0.28 * Math.sin(self.t * 14);
          var skW = Math.round(52 * uiSc), skH = Math.round(14 * uiSc);
          var skX = bx;
          var skY = by - skH - 4;
          ctx.save();
          self.roundRect(ctx, skX, skY, skW, skH, 6);
          ctx.fillStyle = 'rgba(156, 10, 28, ' + (0.94 * skPulse).toFixed(3) + ')';
          ctx.fill();
          ctx.strokeStyle = '#ffe878';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          var sxk = skX + 8 * uiSc, syk = skY + skH * 0.46;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(sxk, syk, 3.6 * uiSc, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(sxk - 2.1 * uiSc, syk + 1.8 * uiSc, 4.2 * uiSc, 2.2 * uiSc);
          ctx.fillStyle = '#680614';
          ctx.beginPath(); ctx.arc(sxk - 1.3 * uiSc, syk - 0.2 * uiSc, 0.9 * uiSc, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(sxk + 1.3 * uiSc, syk - 0.2 * uiSc, 0.9 * uiSc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff5d8';
          ctx.font = '900 ' + Math.round(8.2 * uiSc) + 'px "FCNarrow", sans-serif';
          ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.fillText('ОПАСНО!', skX + 14.5 * uiSc, skY + skH * 0.54);
          ctx.restore();
        }
      }
      var barH = Math.round((u.isBoss ? 10 : 7.5) * uiSc);
      var segs = u.isBoss ? 8 : 5;
      var hpFrac = Math.max(0, Math.min(1, u.hp / u.maxHp));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(bx - 1, by - 1);
      ctx.lineTo(bx + bw + 4, by - 1);
      ctx.lineTo(bx + bw + 1, by + barH + 1);
      ctx.lineTo(bx - 4, by + barH + 1);
      ctx.closePath();
      ctx.fillStyle = '#140b08';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = u.side === 'hero' ? '#c99032' : '#b83238';
      ctx.stroke();

      var ghostFrac = Math.max(hpFrac, Math.min(1, ((u.hpGhost !== undefined ? u.hpGhost : u.hp) / u.maxHp)));
      if (ghostFrac > hpFrac + 0.006) {
        var ghostW = bw * ghostFrac;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + ghostW + 2, by);
        ctx.lineTo(bx + ghostW, by + barH);
        ctx.lineTo(bx - 2, by + barH);
        ctx.closePath();
        var isHotGhost = (u.hpGhostHold || 0) > 0.12;
        ctx.fillStyle = isHotGhost ? '#fff8e6' : '#ffcf54';
        ctx.fill();
        ctx.fillStyle = isHotGhost ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.45)';
        ctx.fillRect(bx, by, ghostW, 2.2);
      }
      var fillW = bw * hpFrac;
      if (fillW > 0.5) {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + fillW + 2, by);
        ctx.lineTo(bx + fillW, by + barH);
        ctx.lineTo(bx - 2, by + barH);
        ctx.closePath();
        ctx.fillStyle = (u.isBoss || u.side === 'enemy') ? (hpFrac > 0.35 ? '#e8341c' : '#ff6b26') : (hpFrac > 0.30 ? '#44eb26' : '#ff4738');
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.32)';
        ctx.fillRect(bx, by, fillW, 2.5);
      }
      // Segment dividers
      ctx.strokeStyle = '#120806';
      ctx.lineWidth = 1.6;
      for (var sg = 1; sg < segs; sg++) {
        var sxDiv = bx + (bw / segs) * sg;
        ctx.beginPath();
        ctx.moveTo(sxDiv + 1, by - 1);
        ctx.lineTo(sxDiv - 1, by + barH + 1);
        ctx.stroke();
      }
      // v17.2 (2.1): FGO Phase Lock Gate Notches & Ruby-Gold Crystal Diamonds on Boss HP bar!
      if (u.isBoss && u.phaseGates && u.phaseGates.length) {
        for (var pg = u.phaseGateIdx || 0; pg < u.phaseGates.length; pg++) {
          var gxBar = bx + bw * u.phaseGates[pg];
          ctx.strokeStyle = '#fff5b8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(gxBar + 1, by - 2);
          ctx.lineTo(gxBar - 1, by + barH + 2);
          ctx.stroke();
        }
        var pRemC = u.phaseGates.length - (u.phaseGateIdx || 0);
        for (var pcI = 0; pcI < u.phaseGates.length; pcI++) {
          var dcx = bx + bw + 11 + pcI * 11;
          var dcy = by + barH * 0.5;
          var intact = pcI < pRemC;
          ctx.beginPath();
          ctx.moveTo(dcx, dcy - 5.2);
          ctx.lineTo(dcx + 4.4, dcy);
          ctx.lineTo(dcx, dcy + 5.2);
          ctx.lineTo(dcx - 4.4, dcy);
          ctx.closePath();
          ctx.fillStyle = intact ? '#ff3858' : '#261418';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = intact ? '#ffe878' : '#6c4a4e';
          ctx.stroke();
        }
      }
      // v17.3 (2.3): Honkai: Star Rail Skill Damage, Phase & Break Preview inside Targeted Enemy HP Bar!
      if (u.side === 'enemy' && isTgt && self.phase === 'player_input' && self.activeUnit && self.activeUnit.side === 'hero' && self.getHeroSkillPreview) {
        var pvIdx = self.previewSkillIdx;
        if (pvIdx === null || pvIdx === undefined) {
          var auP = self.activeUnit;
          pvIdx = 0;
          for (var pi0 = 0; pi0 < (auP.skills || []).length; pi0++) {
            var psk = auP.skills[pi0];
            if (psk && !psk.passive && psk.mult && !(psk.unlockStar && auP.stars < psk.unlockStar) && (auP.cds[pi0] || 0) <= 0) {
              pvIdx = pi0;
              if (pi0 >= 1) break;
            }
          }
        }
        var pv = self.getHeroSkillPreview(self.activeUnit, pvIdx, u);
        if (pv && pv.dmg > 0) {
          var pvFrac = Math.min(hpFrac, pv.dmg / Math.max(1, u.maxHp));
          var pvW = bw * pvFrac;
          var pvStartX = bx + Math.max(0, fillW - pvW);
          var pvPulse = 0.42 + 0.36 * Math.sin(self.t * 12);
          ctx.fillStyle = pv.willKill ? ('rgba(255, 58, 92, ' + (0.62 + pvPulse * 0.32).toFixed(3) + ')') : ('rgba(255, 248, 170, ' + pvPulse.toFixed(3) + ')');
          ctx.fillRect(pvStartX, by + 0.5, Math.max(2, pvW), barH - 1);
          var pvTag = pv.willKill ? 'УБЬЁТ!' : (pv.hitsPhaseGate ? 'ФАЗА!' : (pv.willBreak ? 'ПРОБОЙ!' : ''));
          if (pvTag) {
            ctx.save();
            ctx.font = '900 ' + Math.round(8.2 * uiSc) + 'px "FCNarrow", sans-serif';
            var ptw = Math.round(ctx.measureText(pvTag).width + 10 * uiSc);
            var pth = Math.round(12.5 * uiSc);
            var ptx = Math.min(w - ptw - 6, bx + bw + (u.isBoss && u.phaseGates && u.phaseGates.length ? 30 : 6));
            var pty = by - 2;
            self.roundRect(ctx, ptx, pty, ptw, pth, 5);
            ctx.fillStyle = pv.willKill ? 'rgba(182, 16, 44, 0.94)' : 'rgba(168, 96, 8, 0.94)';
            ctx.fill();
            ctx.strokeStyle = '#fff5a8';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = '#fffbe6';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(pvTag, ptx + ptw * 0.5, pty + pth * 0.54);
            ctx.restore();
          }
        }
      }
      // Shield cyan overlay strip
      if (u.shield > 0) {
        var shW = bw * Math.min(1, u.shield / u.maxHp);
        ctx.fillStyle = '#4ce8ff';
        ctx.fillRect(bx, by, shW, 3);
      }
      // Slim Turn Meter bar right under HP
      ctx.fillStyle = '#170d0a';
      ctx.fillRect(bx - 2, by + barH + 2, bw + 3, 3.5);
      ctx.fillStyle = '#ffd826';
      ctx.fillRect(bx - 1, by + barH + 2.5, bw * Math.min(1, u.tm / 100), 2.5);
      // Boss Break Bar (5 golden shield pips directly under Turn Meter!)
      if (u.isBoss && u.maxBreak > 0) {
        var brY = by + barH + 7;
        var pipGap = 2.5;
        var pipW = (bw - pipGap * (u.maxBreak - 1)) / u.maxBreak;
        if (u.broken) {
          ctx.fillStyle = '#ff364a';
          ctx.strokeStyle = '#080412';
          ctx.lineWidth = 1.5;
          ctx.fillRect(bx - 2, brY, bw + 3, 10);
          ctx.strokeRect(bx - 2, brY, bw + 3, 10);
          ctx.font = '900 7.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff5a8';
          ctx.fillText('ПРОБИТ +50%', bx + bw * 0.5, brY + 5.2);
        } else {
          var isPoiseImm = Boolean(u.poiseImmuneTurns > 0);
          for (var bp = 0; bp < u.maxBreak; bp++) {
            var pxB = bx + bp * (pipW + pipGap);
            ctx.fillStyle = isPoiseImm ? '#b8dcff' : (bp < u.breakPts ? '#ffb82e' : '#2a1b14');
            ctx.strokeStyle = isPoiseImm ? '#ffffff' : '#080412';
            ctx.lineWidth = isPoiseImm ? 1.6 : 1.4;
            ctx.fillRect(pxB, brY, pipW, 5.5);
            ctx.strokeRect(pxB, brY, pipW, 5.5);
          }
        }
      }
      ctx.restore();

      // 2. Hexagonal Level Badge (with thick class-colored rim & bold level number!)
      ctx.save();
      ctx.translate(hx, by + 3);
      ctx.beginPath();
      for (var hi = 0; hi < 6; hi++) {
        var ha = (Math.PI / 3) * hi - Math.PI / 6;
        var px = Math.cos(ha) * hexR;
        var py = Math.sin(ha) * hexR;
        if (hi === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#1e120d';
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#080412';
      ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = u.side === 'hero' ? '#e8b23c' : '#e03e48';
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.font = '900 ' + Math.round(10 * uiSc) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(u.lv || 1), 0, 0.5);
      // Sleek Imperial Forge Diamond Pin for recruited Allied Bosses
      if (isAlliedBoss) {
        ctx.beginPath();
        ctx.moveTo(0, -hexR - 5.5);
        ctx.lineTo(4.5, -hexR - 1);
        ctx.lineTo(0, -hexR + 3.5);
        ctx.lineTo(-4.5, -hexR - 1);
        ctx.closePath();
        ctx.fillStyle = '#38e8ff'; ctx.fill();
        ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffd826'; ctx.stroke();
      }
      ctx.restore();

      var hasOmen = Boolean(u.side === 'enemy' && u.alive && u.isBoss && u.omen);
      var hasIntent = Boolean(!hasOmen && u.side === 'enemy' && u.alive && u.intent);
      var intentRect = hasIntent ? self.renderEnemyIntent(ctx, u, bx, by, bw, w) : null;
      if (hasOmen) {
        var om = u.omen;
        var omPulse = 0.65 + 0.35 * Math.sin(self.t * 11);
        var omTxt = 'ОМЕН: ' + om.label + '  ' + (om.prog || 0) + '/' + om.need;
        ctx.save();
        ctx.font = '900 ' + Math.round(9.5 * uiSc) + 'px "FCNarrow", sans-serif';
        var omW = Math.round(Math.max(122 * uiSc, ctx.measureText(omTxt).width + 22 * uiSc));
        var omH = Math.round(17 * uiSc);
        var omX = Math.max(14, Math.min(w - omW - 14, bx + bw * 0.5 - omW * 0.5));
        var omY = Math.max(Math.round(30 * uiSc), by - Math.round(36 * uiSc));
        self.roundRect(ctx, omX, omY, omW, omH, 7);
        ctx.fillStyle = 'rgba(72, 8, 18, 0.94)';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = omPulse > 0.8 ? '#fff288' : '#ff3850';
        ctx.stroke();
        // Progress fill bar inside bottom of Omen pill
        var omFrac = Math.max(0, Math.min(1, (om.prog || 0) / Math.max(1, om.need)));
        if (omFrac > 0) {
          ctx.fillStyle = '#ffd84a';
          ctx.fillRect(omX + 4, omY + omH - 3.2, (omW - 8) * omFrac, 2.2);
        }
        ctx.fillStyle = '#fff5d8';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(omTxt, omX + omW * 0.5, omY + omH * 0.48);
        ctx.restore();
        intentRect = { cx: omX + omW * 0.5, top: omY };
      }

      // 3. RAID-Style Glowing Class Advantage Chevron (▼ Lime = Strong / ▼ Crimson = Weak) — anchored cleanly ABOVE intentRect!
      if (u.side === 'enemy' && self.activeUnit && self.activeUnit.side === 'hero') {
        var adv = self.getClassMult(self.activeUnit.cls, u.cls);
        if (adv !== 1.0) {
          ctx.save();
          var cSc = uiSc;
          var chX = Math.max(24, Math.min(w - 24, intentRect ? intentRect.cx : (bx + bw * 0.5)));
          var chBob = Math.sin(self.t * 6.5 + (u.uid ? u.uid.length : 0)) * (2.0 * cSc);
          var baseChY = intentRect
            ? (intentRect.top - Math.round(10 * cSc))
            : (u.isBoss ? (by - Math.round(30 * cSc)) : (by - Math.round(18 * cSc)));
          var chY = Math.max(Math.round(28 * cSc), baseChY) + chBob;
          var aw = 9.5 * cSc, ah = 10.5 * cSc;
          ctx.translate(chX, chY);
          ctx.beginPath();
          ctx.moveTo(-aw, -ah * 0.55);
          ctx.lineTo(aw, -ah * 0.55);
          ctx.lineTo(0, ah * 0.72);
          ctx.closePath();
          ctx.lineJoin = 'round';
          ctx.lineWidth = 3.2 * cSc;
          ctx.strokeStyle = '#070404';
          ctx.stroke();
          ctx.fillStyle = adv > 1 ? '#42f538' : '#ff3342';
          ctx.fill();
          // Inner bright highlight triangle
          ctx.beginPath();
          ctx.moveTo(-aw * 0.48, -ah * 0.30);
          ctx.lineTo(aw * 0.48, -ah * 0.30);
          ctx.lineTo(0, ah * 0.30);
          ctx.closePath();
          ctx.fillStyle = adv > 1 ? '#c8ff9c' : '#ff9ca6';
          ctx.fill();
          ctx.restore();
        }
      }

      // 4. Forged Status Atlas Pills cleanly BELOW HP/Break bar (NEVER overlapping ▲+25%/▼-20% above bar!)
      var statusBottomY = by + barH + (u.isBoss ? (u.broken ? 18 : 14) : 4);
      if (u.statuses.length) {
        var stAtlas = self.imgs && self.imgs.ui_status_icons_atlas;
        var hasStAtlas = Boolean(stAtlas && stAtlas.complete && (stAtlas.naturalWidth || stAtlas.width) > 0);
        var stCells = self._statusAtlasCells || (self._statusAtlasCells = {
          burn: [0, 0], freeze: [1, 0], poison: [2, 0], stun: [3, 0],
          break: [0, 1], mark: [1, 1], taunt: [2, 1], atkUp: [3, 1],
          defUp: [0, 2], weak: [1, 2], healCut: [2, 2]
        });
        var sx0 = bx;
        var stY = statusBottomY;
        u.statuses.slice(0, 4).forEach(function(st) {
          var sc = FCL.CONFIG.STATUSES[st.id];
          if (!sc) return;
          var pw = 25, ph = 15;
          self.roundRect(ctx, sx0, stY, pw, ph, 4);
          ctx.fillStyle = 'rgba(16, 8, 6, 0.94)';
          ctx.fill();
          ctx.strokeStyle = sc.col;
          ctx.lineWidth = 1.35;
          ctx.stroke();
          var cell = stCells[st.id];
          if (hasStAtlas && cell) {
            var cwA = (stAtlas.naturalWidth || stAtlas.width) / 4;
            var chA = (stAtlas.naturalHeight || stAtlas.height) / 3;
            ctx.drawImage(stAtlas, cell[0] * cwA, cell[1] * chA, cwA, chA, sx0 - 1, stY - 0.5, 16, 16);
          } else {
            // Crisp procedural fallback while atlas loads
            var gx = sx0 + 7.5, gy = stY + 7.5;
            ctx.fillStyle = sc.col;
            ctx.strokeStyle = sc.col;
            ctx.lineWidth = 1.3;
            if (st.id === 'burn') {
              ctx.beginPath(); ctx.moveTo(gx, gy - 4.2); ctx.quadraticCurveTo(gx + 3.4, gy, gx, gy + 4.0); ctx.quadraticCurveTo(gx - 3.4, gy, gx, gy - 4.2); ctx.fill();
            } else if (st.id === 'freeze') {
              ctx.beginPath(); ctx.moveTo(gx, gy - 4); ctx.lineTo(gx, gy + 4); ctx.moveTo(gx - 3.5, gy - 2); ctx.lineTo(gx + 3.5, gy + 2); ctx.moveTo(gx - 3.5, gy + 2); ctx.lineTo(gx + 3.5, gy - 2); ctx.stroke();
            } else if (st.id === 'break') {
              ctx.beginPath(); ctx.moveTo(gx - 3.2, gy - 3.5); ctx.lineTo(gx + 3.2, gy - 3.5); ctx.lineTo(gx + 2.4, gy + 1.2); ctx.lineTo(gx, gy + 4); ctx.lineTo(gx - 2.4, gy + 1.2); ctx.closePath(); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(gx - 1.6, gy - 2.6); ctx.lineTo(gx + 1.4, gy + 2.4); ctx.stroke();
            } else if (st.id === 'poison') {
              ctx.beginPath(); ctx.arc(gx, gy + 1.1, 2.7, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.moveTo(gx, gy - 4); ctx.lineTo(gx + 2.3, gy + 0.5); ctx.lineTo(gx - 2.3, gy + 0.5); ctx.closePath(); ctx.fill();
            } else if (st.id === 'mark') {
              ctx.beginPath(); ctx.arc(gx, gy, 3.0, 0, Math.PI * 2); ctx.stroke();
              ctx.beginPath(); ctx.arc(gx, gy, 1.1, 0, Math.PI * 2); ctx.fill();
            } else if (st.id === 'stun') {
              ctx.beginPath(); ctx.moveTo(gx, gy - 4); ctx.lineTo(gx + 1.4, gy - 1); ctx.lineTo(gx + 4, gy); ctx.lineTo(gx + 1.4, gy + 1); ctx.lineTo(gx, gy + 4); ctx.lineTo(gx - 1.4, gy + 1); ctx.lineTo(gx - 4, gy); ctx.lineTo(gx - 1.4, gy - 1); ctx.closePath(); ctx.fill();
            } else if (st.id === 'healCut') {
              ctx.beginPath();
              ctx.moveTo(gx, gy - 3.4); ctx.lineTo(gx, gy + 3.4);
              ctx.moveTo(gx - 3.4, gy); ctx.lineTo(gx + 3.4, gy);
              ctx.stroke();
              ctx.strokeStyle = '#fff0f4';
              ctx.lineWidth = 1.4;
              ctx.beginPath(); ctx.moveTo(gx - 3.6, gy + 3.6); ctx.lineTo(gx + 3.6, gy - 3.6); ctx.stroke();
            } else if (st.id === 'atkUp' || st.id === 'defUp') {
              ctx.beginPath(); ctx.moveTo(gx, gy - 3.8); ctx.lineTo(gx + 3.4, gy + 1.5); ctx.lineTo(gx - 3.4, gy + 1.5); ctx.closePath(); ctx.fill();
            } else {
              ctx.beginPath(); ctx.moveTo(gx, gy + 3.8); ctx.lineTo(gx + 3.4, gy - 1.5); ctx.lineTo(gx - 3.4, gy - 1.5); ctx.closePath(); ctx.fill();
            }
          }
          ctx.font = '900 8.5px "FCNarrow", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff5dc';
          ctx.fillText(String(st.dur || 1), sx0 + 19.2, stY + 7.8);
          sx0 += 27;
        });
        statusBottomY = stY + 17;
      }

      // 4b. Low-HP Execute Callout Pill (ALIVE enemies <= 28% HP only; zero overlap with name/AOE/statuses!)
      if (u.side === 'enemy' && u.alive && u.hp > 0 && (u.hp / u.maxHp) <= 0.28) {
        ctx.save();
        var exW = 62;
        var exX = Math.max(38, Math.min(w - 38, u.isBoss ? (bx + bw - exW * 0.5) : (bx + bw * 0.5)));
        var exY = (u.isBoss && u.statuses.length)
          ? (by + barH + (u.broken ? 23.5 : 19.5))
          : (statusBottomY + 8.5);
        exY += Math.sin(self.t * 8) * 1.4;
        self.roundRect(ctx, exX - exW * 0.5, exY - 7, exW, 14, 7);
        ctx.fillStyle = '#d91830'; ctx.fill();
        ctx.lineWidth = 1.8; ctx.strokeStyle = '#080412'; ctx.stroke();
        ctx.strokeStyle = '#ffe866'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(exX - 20, exY, 3.1, 0, Math.PI * 2); ctx.stroke();
        ctx.font = '900 8.5px "FCNarrow", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffe866';
        ctx.fillText('ДОБИТЬ!', exX + 5, exY + 0.3);
        ctx.restore();
      }

      // (Enemy Intent Pill rendered cleanly in step 3 above Chevron with zero overlap)
      ctx.restore();
    });

    // Stage 4 Interactive Boss Weak Zone Reticle
    if (this.bossTotem && this.bossTotem.hp > 0) {
      this.renderBossTotem(ctx, w, h);
    }
    if (this.weakZone && this.weakZone.life > 0) {
      this.renderWeakZone(ctx);
    }

  }
});
