// === js/battle/renderer-arena.js (v25 — Extracted from js/battle/renderer.js) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  getParallaxLayers(key, bgImg) {
    var imgW = bgImg ? (bgImg.naturalWidth || bgImg.width || 0) : 0;
    var imgH = bgImg ? (bgImg.naturalHeight || bgImg.height || 0) : 0;
    if (!bgImg || !bgImg.complete || !imgW || !imgH) return null;
    // Stage 5.1: Guard against cross-biome cache poisoning (e.g. bg_lava baked under bg_cryo key!)
    if (bgImg._fclKey && bgImg._fclKey !== key) return null;
    var imgBg = this.imgs[key + '_bg'];
    var imgMid = this.imgs[key + '_mid'];
    var imgFlr = this.imgs[key + '_floor'];
    var srcSig = bgImg._fclKey || ((bgImg.src ? String(bgImg.src).split('/').pop().slice(0, 32) : 'mem') + '_' + imgW + 'x' + imgH);
    var cacheTag = key + '|' + srcSig + '|' +
      ((imgBg && imgBg.complete && imgBg.naturalWidth) ? 1 : 0) +
      ((imgMid && imgMid.complete && imgMid.naturalWidth) ? 1 : 0) +
      ((imgFlr && imgFlr.complete && imgFlr.naturalWidth) ? 1 : 0);
    if (this.parallaxCache[cacheTag]) return this.parallaxCache[cacheTag];

    var splits = {
      bg_lava:   { skyEnd: 0.50, midStart: 0.39, midEnd: 0.62, flrStart: 0.54 },
      bg_cryo:   { skyEnd: 0.50, midStart: 0.39, midEnd: 0.62, flrStart: 0.54 },
      bg_dragon: { skyEnd: 0.53, midStart: 0.41, midEnd: 0.64, flrStart: 0.56 },
      bg_void:   { skyEnd: 0.49, midStart: 0.38, midEnd: 0.61, flrStart: 0.53 },
      ui_bg_rift:{ skyEnd: 0.48, midStart: 0.38, midEnd: 0.62, flrStart: 0.54 },
      bg_astral: { skyEnd: 0.48, midStart: 0.38, midEnd: 0.62, flrStart: 0.54 },
      bg_prime:  { skyEnd: 0.50, midStart: 0.38, midEnd: 0.62, flrStart: 0.54 }
    };
    var sp = splits[key] || splits.bg_lava;
    var sw = bgImg.width, sh = bgImg.height;

    function bakeStrip(y0Frac, y1Frac, featherTopFrac) {
      var sy = Math.floor(sh * y0Frac);
      var ey = Math.ceil(sh * y1Frac);
      var shSlice = Math.max(8, ey - sy);
      var c = document.createElement('canvas');
      c.width = sw * 2;
      c.height = shSlice;
      var cx = c.getContext('2d');
      // Copy A (normal 0..sw)
      cx.drawImage(bgImg, 0, sy, sw, shSlice, 0, 0, sw, shSlice);
      // Copy B (horizontally mirrored sw..2*sw -> mathematically 100% seamless loop!)
      cx.save();
      cx.translate(sw * 2, 0);
      cx.scale(-1, 1);
      cx.drawImage(bgImg, 0, sy, sw, shSlice, 0, 0, sw, shSlice);
      cx.restore();
      // Smooth top-edge vertical alpha feather so depth planes blend with zero cut line!
      if (featherTopFrac > 0) {
        cx.save();
        cx.globalCompositeOperation = 'destination-in';
        var fg = cx.createLinearGradient(0, 0, 0, shSlice);
        fg.addColorStop(0, 'rgba(0,0,0,0)');
        fg.addColorStop(Math.min(0.45, featherTopFrac), 'rgba(0,0,0,1)');
        fg.addColorStop(1, 'rgba(0,0,0,1)');
        cx.fillStyle = fg;
        cx.fillRect(0, 0, sw * 2, shSlice);
        cx.restore();
      }
      return { cvs: c, y0: y0Frac, y1: y1Frac };
    }

    function bakeDedicated(dedImg, y0Frac, y1Frac) {
      if (!dedImg || !dedImg.complete || !dedImg.naturalWidth) return null;
      var dw0 = dedImg.naturalWidth, dh0 = dedImg.naturalHeight;
      var c = document.createElement('canvas');
      c.width = dw0 * 2;
      c.height = dh0;
      var cx = c.getContext('2d');
      cx.drawImage(dedImg, 0, 0, dw0, dh0);
      cx.save();
      cx.translate(dw0 * 2, 0);
      cx.scale(-1, 1);
      cx.drawImage(dedImg, 0, 0, dw0, dh0);
      cx.restore();
      return { cvs: c, y0: y0Frac, y1: y1Frac };
    }

    var built = {
      far:   bakeDedicated(imgBg, 0, sp.skyEnd) || bakeStrip(0, sp.skyEnd, 0),
      mid:   bakeDedicated(imgMid, sp.midStart, sp.midEnd) || bakeStrip(sp.midStart, sp.midEnd, 0.32),
      floor: bakeDedicated(imgFlr, sp.flrStart, 1.0) || bakeStrip(sp.flrStart, 1.0, 0.17),
      sp: sp, sw: sw, sh: sh
    };
    this.parallaxCache[cacheTag] = built;
    return built;
  },

  wrapPos(val, period) {
    if (!(period > 0) || !isFinite(val)) return 0;
    var r = val % period;
    return r < 0 ? (r + period) : r;
  },

  drawParallaxStrip(ctx, strip, w, baseX, dy, dw, dh, scrollTiles) {
    if (!strip || !strip.cvs || !(dw > 0) || !(dh > 0)) return;
    var pairW = dw * 2;
    var offPx = this.wrapPos(scrollTiles * dw - baseX, pairW);
    var x0 = -offPx;
    var dstY = Math.floor(dy + dh * strip.y0);
    var dstH = Math.ceil(dh * (strip.y1 - strip.y0)) + 1;
    ctx.drawImage(strip.cvs, x0, dstY, pairW, dstH);
    if (x0 + pairW < w + 2) {
      ctx.drawImage(strip.cvs, x0 + pairW, dstY, pairW, dstH);
    }
  },

  drawParallaxPanorama(ctx, w, h, layers, g, gm, bgKey) {
    if (!layers) {
      var k = bgKey || 'bg_lava';
      var topC = k === 'bg_cryo' ? '#061524'
        : ((k === 'bg_void' || k === 'bg_astral' || k === 'ui_bg_rift') ? '#0c051a'
        : (k === 'bg_prime' ? '#191108' : '#140806'));
      var botC = k === 'bg_cryo' ? '#123854'
        : ((k === 'bg_void' || k === 'bg_astral' || k === 'ui_bg_rift') ? '#200f3b'
        : (k === 'bg_prime' ? '#36230d' : '#2b120b'));
      ctx.fillStyle = this.getLinearGrad(ctx, 'fbBg|' + k + '|' + h, 0, 0, 0, h, [[0, topC], [1, botC]]);
      ctx.fillRect(0, 0, w, h);
      return;
    }
    // LAYER 1: Distant Sky, Mountains, Castles & Nebula (0.24x speed)
    this.drawParallaxStrip(ctx, layers.far, w, g.baseX, g.dy, g.dw, g.dh, g.farTiles);

    // Aerial Perspective Horizon Mist between Layer 1 & Layer 2 (Cached Gradient!)
    var mistY = Math.round(g.dy + g.dh * (layers.sp.midStart - 0.04));
    var mistH = Math.max(8, Math.round(g.dh * 0.16));
    var mg = this.getLinearGrad(ctx, 'mist|' + gm.mist + '|' + mistY + '|' + mistH, 0, mistY, 0, mistY + mistH, [
      [0, 'rgba(0,0,0,0)'], [0.55, gm.mist], [1, 'rgba(0,0,0,0)']
    ]);
    ctx.fillStyle = mg;
    ctx.fillRect(0, mistY, w, mistH);

    // LAYER 2: Midground Parapet, Arches, Ribcage & Braziers (0.58x speed)
    this.drawParallaxStrip(ctx, layers.mid, w, g.baseX, g.dy, g.dw, g.dh, g.midTiles);

    // Soft Depth Contact Shadow separating Midground Wall from Arena Floor (Cached Gradient!)
    var seamY = Math.round(g.dy + g.dh * layers.sp.flrStart);
    var shg = this.getLinearGrad(ctx, 'seam|' + seamY, 0, seamY - 8, 0, seamY + 26, [
      [0, 'rgba(8,4,4,0)'], [0.42, 'rgba(8,4,4,0.28)'], [1, 'rgba(8,4,4,0)']
    ]);
    ctx.fillStyle = shg;
    ctx.fillRect(0, seamY - 8, w, 34);

    // LAYER 3: Foreground Carved Runic Battle Floor (1.00x speed -> exact chamber landing!)
    this.drawParallaxStrip(ctx, layers.floor, w, g.baseX, g.dy, g.dw, g.dh, g.flrTiles);
  },

  drawArenaLights(ctx, w, h, g, gm) {
    var dw = g.dw, dh = g.dh, dy = g.dy, baseX = g.baseX;
    var pairW = dw * 2;
    if (!(pairW > 0) || !isFinite(baseX) || !isFinite(dy)) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Breathing Rune Glow LOCKED to Layer 3's Runic Floor Seal (Offscreen Stamp -> 0 allocs!)
    var cyA = dy + dh * 0.71;
    var flrOffPx = this.wrapPos(g.flrTiles * dw, pairW);
    var rPulse = 0.55 + Math.sin(this.t * 2.4) * 0.25;
    ctx.globalAlpha = rPulse;
    var runeSt = this.getGlowStamp(gm.rune, null);
    var runeRx = w * 0.24, runeRy = h * 0.16;
    var sealU = [0.5, 1.5];
    for (var sIdx = 0; sIdx < 2; sIdx++) {
      var sx = this.wrapPos(baseX + sealU[sIdx] * dw - flrOffPx + dw * 0.4, pairW) - dw * 0.4;
      if (isFinite(sx) && isFinite(cyA) && sx > -dw * 0.35 && sx < w + dw * 0.35) {
        ctx.drawImage(runeSt, sx - runeRx, cyA - runeRy, runeRx * 2, runeRy * 2);
      }
    }

    // 2. Flickering Live Fire / Crystal Halos LOCKED to Layer 2's Braziers (Offscreen Stamp -> 0 allocs!)
    ctx.globalAlpha = 1;
    var coreSt = this.getGlowStamp(gm.core, null);
    var midOffPx = this.wrapPos(g.midTiles * dw, pairW);
    for (var bi = 0; bi < gm.braziers.length; bi++) {
      var bu = gm.braziers[bi][0];
      var by = dy + dh * gm.braziers[bi][1];
      if (!isFinite(by)) continue;
      for (var ciB = 0; ciB < 2; ciB++) {
        var copyPx = (ciB === 0 ? bu : (2 - bu)) * dw;
        var bx = this.wrapPos(baseX + copyPx - midOffPx + 60, pairW) - 60;
        if (!isFinite(bx) || bx < -50 || bx > w + 50) continue;
        var fRad = 32 + Math.sin(this.t * 7.2 + bi * 2.1 + ciB) * 5.2;
        ctx.drawImage(coreSt, bx - fRad, by - fRad, fRad * 2, fRad * 2);
        var bgKeyA = (this.cfg && this.cfg.bg) || 'bg_lava';
        if (bgKeyA === 'bg_lava' || bgKeyA === 'bg_dragon' || bgKeyA === 'bg_prime') {
          this.drawAnimSheet4x2(ctx, 'anim_forge_fire', bx, by - 14, 54, 62, 11, this.t, 0.78, true, bi * 2.3 + ciB * 3.1, 0);
        } else if (bgKeyA === 'bg_void' || bgKeyA === 'bg_astral' || bgKeyA === 'ui_bg_rift') {
          this.drawAnimSheet4x2(ctx, 'anim_void_portal', bx, by - 6, 62, 62, 10, this.t, 0.64, true, bi * 1.9 + ciB * 2.7, 0);
        } else if (bgKeyA === 'bg_cryo') {
          this.drawAnimSheet4x2(ctx, 'anim_aura_freeze', bx, by - 8, 56, 56, 9, this.t, 0.72, true, bi * 1.7 + ciB * 2.3, 0);
        }
      }
    }

    // 3. Soft Sky Shimmer + 3 Parallax Volumetric Light Shafts (Cached Gradients -> 0 allocs!)
    var sg = this.getLinearGrad(ctx, 'sky|' + gm.sky + '|' + h, 0, 0, 0, h * 0.38, [
      [0, gm.sky], [1, 'rgba(0,0,0,0)']
    ]);
    ctx.globalAlpha = 0.55 + Math.sin(this.t * 1.5) * 0.20;
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h * 0.38);

    var lsg = this.getLinearGrad(ctx, 'shaft|' + gm.sky + '|' + gm.core + '|' + h, 0, 0, 0, h * 0.85, [
      [0, gm.sky], [0.55, gm.core], [1, 'rgba(0,0,0,0)']
    ]);
    var shaftShift = this.wrapPos(g.wd * 0.36, 1);
    var shafts = [[0.14, 0.08, 72], [0.46, 0.11, 96], [0.76, 0.07, 80]];
    ctx.fillStyle = lsg;
    for (var si = 0; si < shafts.length; si++) {
      var uS = this.wrapPos(shafts[si][0] - shaftShift, 1);
      var sx0 = w * uS + Math.sin(this.t * 0.55 + si * 2.1) * 14;
      var sw0 = shafts[si][2];
      ctx.globalAlpha = shafts[si][1] * (0.78 + Math.sin(this.t * 1.3 + si * 1.7) * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx0 - sw0 * 0.35, 0);
      ctx.lineTo(sx0 + sw0 * 0.45, 0);
      ctx.lineTo(sx0 + sw0 * 1.25, h * 0.85);
      ctx.lineTo(sx0 + sw0 * 0.15, h * 0.85);
      ctx.closePath();
      ctx.fill();
    }

    // 3b. Warm Molten / Arcane Under-Glow rising from floor rim (Cached Gradient!)
    var ug = this.getLinearGrad(ctx, 'und|' + gm.core + '|' + h, 0, h, 0, h * 0.52, [
      [0, gm.core], [1, 'rgba(0,0,0,0)']
    ]);
    ctx.globalAlpha = 0.38 + Math.sin(this.t * 2.8) * 0.08;
    ctx.fillStyle = ug;
    ctx.fillRect(0, h * 0.52, w, h * 0.48);

    // 3c. Enraged / Broken Boss Magma Core Surge on the Center Rune Circle (Offscreen Stamp!)
    // v8.5.8 Drifting Atmospheric Biome Horizon Mist (foreground readability & depth!)
    var mistSt = this.getGlowStamp(gm.mist || 'rgba(255,128,44,0.16)', null);
    var mY = h * 0.54;
    for (var mi = 0; mi < 3; mi++) {
      var mx = this.wrapPos(w * (0.20 + mi * 0.36) - this.t * (10 + mi * 4), w + 260) - 130;
      ctx.globalAlpha = 0.20 + Math.sin(this.t * 1.1 + mi * 2.1) * 0.06;
      ctx.drawImage(mistSt, mx - 130, mY - 38, 260, 76);
    }
    var hotBoss = this.enemies.find(function(e) { return e.alive && e.isBoss && (e.enraged || e.broken); });
    if (hotBoss && isFinite(cyA)) {
      ctx.globalAlpha = 0.32 + Math.sin(this.t * 6.5) * 0.16;
      var hSt = this.getGlowStamp(hotBoss.broken ? 'rgba(255,224,72,0.58)' : 'rgba(255,68,24,0.55)', 'rgba(255,112,24,0.22)');
      ctx.drawImage(hSt, w * 0.50 - w * 0.34, cyA - h * 0.22, w * 0.68, h * 0.44);
    }
    ctx.restore();
  },

  drawArenaFloorGrid(ctx, w, h, key, flrTiles) {
    ctx.save();
    var rSpd = this.runSpeed || 0;
    var floorTop = h * 0.56;
    // Kinetic floor wind-streaks sweeping right-to-left during high-speed Wave Sprint!
    if (rSpd > 0.16) {
      var stCol = key === 'bg_cryo' ? '#a6f6ff' : ((key === 'bg_void' || key === 'ui_bg_rift' || key === 'bg_astral') ? '#d89eff' : '#ffd98a');
      ctx.strokeStyle = stCol;
      ctx.lineWidth = 1.6;
      for (var ws = 0; ws < 6; ws++) {
        var wy = floorTop + 16 + ws * ((h - floorTop - 26) / 6);
        var wLen = 46 + rSpd * 88 + (ws % 3) * 18;
        var wx = this.wrapPos((ws * 173) - flrTiles * w * 1.35, w + 140) - 70;
        ctx.globalAlpha = rSpd * (0.20 + (ws % 2) * 0.10);
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + wLen, wy);
        ctx.stroke();
      }
    }
    // v16.6: Boss AoE / Lethal Telegraph Danger Lock-On Floor Runes under targeted heroes!
    var dangerBoss = this.enemies && this.enemies.find(function(e) {
      return e.alive && e.isBoss && !e.broken && e.intent && (e.intent.aoe || e.intent.isLethal) && (e.tm || 0) >= 50;
    });
    if (dangerBoss && this.phase !== 'finisher' && this.phase !== 'ended') {
      var pulse = 0.5 + 0.5 * Math.sin(this.t * 11);
      var lockTargets = dangerBoss.intent.aoe
        ? this.heroes.filter(function(hh) { return hh.alive; })
        : this.heroes.filter(function(hh) { return hh.alive && hh.uid === dangerBoss.intent.targetUid; });
      lockTargets.forEach(function(hh) {
        ctx.save();
        ctx.translate(hh.x, hh.y + 4);
        ctx.scale(1, 0.34);
        ctx.strokeStyle = 'rgba(255, 42, 68, ' + (0.48 + pulse * 0.42).toFixed(3) + ')';
        ctx.lineWidth = 3.2;
        var lr = 34 + pulse * 6;
        ctx.beginPath(); ctx.arc(0, 0, lr, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 210, 72, ' + (0.38 + pulse * 0.35).toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, lr * 0.68, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      });
    }
    ctx.restore();
  },

  drawPerspectiveArena(ctx, w, h, bgKey) {
    // v6.2 STAGE 2 — TRUE 3-LAYER SEAMLESS 2.5D PARALLAX PANORAMA (Far 0.24x / Mid 0.58x / Floor 1.00x!)
    var key = bgKey || 'bg_lava';
    var candImg = this.imgs && this.imgs[key];
    var bgImg = (candImg && candImg.complete && (candImg.naturalWidth || candImg.width) > 0) ? candImg : null;
    if (!bgImg && FCL.LOADER && FCL.LOADER.loadOne && !(FCL.LOADER.pending && FCL.LOADER.pending[key])) {
      FCL.LOADER.loadOne(key);
    }
    var layers = this.getParallaxLayers(key, bgImg);
    var sw = (bgImg && (bgImg.naturalWidth || bgImg.width)) ? (bgImg.naturalWidth || bgImg.width) : 960;
    var sh = (bgImg && (bgImg.naturalHeight || bgImg.height)) ? (bgImg.naturalHeight || bgImg.height) : 540;
    var sc = Math.max((w + 28) / sw, h / sh);
    var dw = sw * sc;
    var dh = sh * sc;
    var baseX = Math.round((w - dw) * 0.5);
    var dy = Math.round((h - dh) * 0.5);

    var camPanTiles = (((this.camFocusX || (w * 0.5)) - w * 0.5) / Math.max(1, dw)) * 0.18;
    var idleBreathTiles = (Math.sin(this.t * 0.42) * 5.5) / Math.max(1, dw);
    var wd = this.worldDist || 0;
    // v16.25 Step 18: True 2.5D Parallax Impact Shake (Far=0.42x, Mid=0.74x, Floor=1.00x, Foreground=1.42x!)
    var shTile = (this._shX || 0) / Math.max(1, dw);
    var geom = {
      dw: dw, dh: dh, baseX: baseX, dy: dy, wd: wd,
      farTiles: wd * 0.24 + (idleBreathTiles + camPanTiles) * 0.24 - shTile * 0.58,
      midTiles: wd * 0.58 + (idleBreathTiles + camPanTiles) * 0.58 - shTile * 0.26,
      flrTiles: wd * 1.00 + (idleBreathTiles + camPanTiles) * 1.00
    };

    var glowMap = {
      bg_lava:   { core: 'rgba(255,148,42,0.28)', rune: 'rgba(255,176,56,0.24)', sky: 'rgba(255,112,32,0.14)', mist: 'rgba(255,128,44,0.16)', braziers: [[0.03,0.48],[0.18,0.44],[0.38,0.43],[0.62,0.43],[0.82,0.44],[0.97,0.48]] },
      bg_cryo:   { core: 'rgba(72,232,255,0.28)', rune: 'rgba(92,244,255,0.26)', sky: 'rgba(84,255,204,0.14)', mist: 'rgba(104,232,255,0.18)', braziers: [[0.07,0.44],[0.20,0.40],[0.37,0.41],[0.63,0.41],[0.80,0.40],[0.93,0.44]] },
      bg_dragon: { core: 'rgba(255,126,38,0.26)', rune: 'rgba(255,168,52,0.22)', sky: 'rgba(255,96,36,0.12)', mist: 'rgba(255,110,36,0.15)', braziers: [[0.10,0.52],[0.90,0.52]] },
      bg_void:   { core: 'rgba(208,76,255,0.30)', rune: 'rgba(130,220,255,0.24)', sky: 'rgba(176,68,255,0.16)', mist: 'rgba(176,88,255,0.18)', braziers: [[0.09,0.38],[0.35,0.38],[0.65,0.38],[0.91,0.38]] },
      bg_prime:  { core: 'rgba(255,212,72,0.24)', rune: 'rgba(255,232,126,0.22)', sky: 'rgba(255,186,48,0.15)', mist: 'rgba(255,196,64,0.14)', braziers: [[0.10,0.42],[0.32,0.39],[0.68,0.39],[0.90,0.42]] },
      ui_bg_rift:{ core: 'rgba(186,86,255,0.28)', rune: 'rgba(84,232,255,0.26)', sky: 'rgba(142,68,255,0.18)', mist: 'rgba(146,72,240,0.18)', braziers: [[0.10,0.36],[0.36,0.35],[0.64,0.35],[0.90,0.36]] },
      bg_astral: { core: 'rgba(186,86,255,0.28)', rune: 'rgba(84,232,255,0.26)', sky: 'rgba(142,68,255,0.18)', mist: 'rgba(146,72,240,0.18)', braziers: [[0.10,0.36],[0.36,0.35],[0.64,0.35],[0.90,0.36]] }
    };
    var gm = glowMap[key] || glowMap.bg_lava;

    this.drawParallaxPanorama(ctx, w, h, layers, geom, gm, key);
    this.drawArenaLights(ctx, w, h, geom, gm);
    this.drawArenaFloorGrid(ctx, w, h, key, geom.flrTiles);

    // v16.0a: Depth-Scrim Band on bright/high-noise arenas (bg_cryo & bg_prime) for crisp figure-ground contrast!
    if (key === 'bg_cryo' || key === 'bg_prime') {
      var scTop = Math.round(h * 0.34), scH = Math.round(h * 0.58);
      var scCol = key === 'bg_cryo' ? 'rgba(8, 18, 34, 0.30)' : 'rgba(18, 9, 4, 0.28)';
      var scGrad = this.getLinearGrad(ctx, 'scrim|' + key + '|' + h, 0, scTop, 0, scTop + scH, [
        [0, 'rgba(0,0,0,0)'], [0.28, scCol], [0.76, scCol], [1, 'rgba(0,0,0,0)']
      ]);
      ctx.fillStyle = scGrad;
      ctx.fillRect(0, scTop, w, scH);
    }

    // 4. Subtle Cinematic Depth Vignette (Cached Gradients -> 0 allocs!)
    ctx.fillStyle = this.getLinearGrad(ctx, 'vTop', 0, 0, 0, 48, [[0, 'rgba(8,4,18,0.54)'], [1, 'rgba(8,4,18,0)']]);
    ctx.fillRect(0, 0, w, 48);
    ctx.fillStyle = this.getLinearGrad(ctx, 'vBot|' + h, 0, h - 42, 0, h, [[0, 'rgba(8,4,18,0)'], [1, 'rgba(8,4,18,0.46)']]);
    ctx.fillRect(0, h - 42, w, 42);
  },

  // === Overlay renderers moved to js/battle/renderer-overlays.js (v24) ===

  // Phase 4 (v19.2.0 Director Remaster S2): 4th Parallax Layer (HD 1440x617 Side-Framed fg_* with Live Depth Response)
  renderArenaForeground(ctx, w, h) {
    if (this.phase === 'duo_cinematic') return;
    var bgKey = (this.cfg && this.cfg.bg) || 'bg_lava';
    var suffix = (bgKey === 'ui_bg_rift') ? 'astral' : (bgKey === 'bg_lair' ? 'lava' : bgKey.replace(/^bg_/, ''));
    var fgImg = this.imgs && this.imgs['fg_' + suffix];
    var camDx = ((this.camFocusX || (w * 0.5)) - w * 0.5) * -0.26;
    var sway = Math.sin(this.t * 0.68) * 5.2 + Math.cos(this.t * 0.31) * 1.8;
    var swayY = Math.sin(this.t * 0.52) * 2.4;
    var sprintOff = (this.runSpeed || 0) * -28;
    var shFgX = (this._shX || 0) * 0.48;
    var shFgY = (this._shY || 0) * 0.38;
    var breathZ = 1 + Math.sin(this.t * 0.85) * 0.007;
    var fgZ = (1 + Math.max(0, (this.camZoom || 1) - 1) * 0.44) * breathZ;
    var padX = Math.max(28, Math.round(w * 0.044));
    var padY = Math.max(12, Math.round(h * 0.032));
    var rawOx = camDx + sway + sprintOff + shFgX;
    var ox = Math.max(-padX * 0.92, Math.min(padX * 0.92, rawOx));
    var oy = Math.max(-padY * 0.88, Math.min(padY * 0.88, shFgY + swayY));

    ctx.save();
    if (Math.abs(fgZ - 1) > 0.0015) {
      ctx.translate(w * 0.5, h * 0.54);
      ctx.scale(fgZ, fgZ);
      ctx.translate(-w * 0.5, -h * 0.54);
    }
    if (fgImg && fgImg.complete && fgImg.naturalWidth > 0) {
      ctx.globalAlpha = 0.86;
      ctx.drawImage(fgImg, ox - padX, oy - padY, w + padX * 2, h + padY * 2);
      var fgPropKey = (bgKey === 'bg_cryo')
        ? 'anim_ice_lantern'
        : ((bgKey === 'bg_void' || bgKey === 'bg_astral' || bgKey === 'ui_bg_rift') ? 'anim_void_lantern' : 'anim_hanging_brazier');
      var brSz0 = Math.max(54, Math.min(94, h * 0.205));
      var brY0 = (fgPropKey === 'anim_void_lantern') ? (brSz0 * 0.62) : (brSz0 * 0.44);
      this.drawAnimSheet4x2(ctx, fgPropKey, w * 0.072 + ox * 0.62, brY0 + oy * 0.45, brSz0, brSz0, 8, this.t, 0.92, false, 0.0, 0);
      this.drawAnimSheet4x2(ctx, fgPropKey, w * 0.928 + ox * 0.62, brY0 + oy * 0.45, brSz0, brSz0, 8, this.t, 0.92, false, 3.7, 0);
      ctx.restore();
      return;
    }

    var isCosmic = (bgKey === 'bg_void' || bgKey === 'ui_bg_rift' || bgKey === 'bg_astral');
    var colDark = bgKey === 'bg_cryo' ? '#07131e' : (isCosmic ? '#0d0618' : '#0b0605');
    var colRim  = bgKey === 'bg_cryo' ? 'rgba(116,238,255,0.34)'
                : (isCosmic ? 'rgba(196,102,255,0.36)'
                : (bgKey === 'bg_prime' ? 'rgba(255,216,84,0.36)' : 'rgba(255,126,38,0.34)'));
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = colDark;
    ctx.strokeStyle = colRim;
    ctx.lineWidth = 1.6;

    var lx = ox * 0.45;
    ctx.beginPath();
    ctx.moveTo(-24 + lx, h + 10);
    ctx.lineTo(-24 + lx, h * 0.58);
    ctx.lineTo(w * 0.045 + lx, h * 0.68);
    ctx.lineTo(w * 0.085 + lx, h * 0.86);
    ctx.lineTo(w * 0.125 + lx, h + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w + 24 + lx, h + 10);
    ctx.lineTo(w + 24 + lx, h * 0.56);
    ctx.lineTo(w * 0.955 + lx, h * 0.67);
    ctx.lineTo(w * 0.915 + lx, h * 0.85);
    ctx.lineTo(w * 0.875 + lx, h + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = colRim;
    ctx.lineWidth = bgKey === 'bg_cryo' ? 2.4 : 2.0;
    var chPts = [w * 0.035, w * 0.068, w * 0.932, w * 0.965];
    for (var ci = 0; ci < chPts.length; ci++) {
      var cx0 = chPts[ci] + lx * 0.7;
      var len = (ci === 0 || ci === 3) ? (h * 0.16) : (h * 0.10);
      var swing = Math.sin(this.t * 1.4 + ci * 1.7) * 3.5;
      ctx.beginPath();
      ctx.moveTo(cx0, -4);
      ctx.quadraticCurveTo(cx0 + swing * 0.5, len * 0.5, cx0 + swing, len);
      ctx.stroke();
    }
    ctx.restore();
  },

});
