// === js/battle/vfx.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  // === STAGE 4: 60 FPS OFFSCREEN RADIAL GLOW STAMP CACHE ===
  getGlowStamp(c0, c1) {
    var key = c0 + '|' + (c1 || '');
    if (this._glowCache && this._glowCache[key]) return this._glowCache[key];
    if (!this._glowCache) this._glowCache = {};
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    var g = c.getContext('2d');
    if (g) {
      var gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
      gr.addColorStop(0, c0);
      if (c1) gr.addColorStop(0.45, c1);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
    }
    this._glowCache[key] = c;
    return c;
  },

  getLinearGrad(ctx, key, x0, y0, x1, y1, stops) {
    if (!this._arenaGradCache) this._arenaGradCache = {};
    if (this._arenaGradCache[key]) return this._arenaGradCache[key];
    var gr = ctx.createLinearGradient(x0, y0, x1, y1);
    for (var i = 0; i < stops.length; i++) {
      gr.addColorStop(stops[i][0], stops[i][1]);
    }
    this._arenaGradCache[key] = gr;
    return gr;
  },

  unitPan(u) {
    if (!u || !this.w) return 0;
    return Math.max(-0.75, Math.min(0.75, (((u.x + (u.ox || 0)) / this.w) * 2 - 1) * 0.72));
  },

  spawnDecal(x, y, r, kind, col, opts) {
    var bg = (this.cfg && this.cfg.bg) || 'bg_lava';
    var k = kind;
    if (!k || k === 'crack' || k === 'scorch') {
      if (bg === 'bg_cryo') k = 'ice';
      else if (bg === 'bg_void') k = 'void';
      else k = (kind === 'scorch') ? 'scorch' : 'magma';
    }
    var isPerm = Boolean(opts && opts.permanent);
    var c = col || (k === 'ice' ? '#6cf2ff' : (k === 'void' ? '#c864ff' : '#ff7b1c'));
    var maxLife = isPerm ? 9999 : 7.5;
    if (isPerm) {
      // Keep max 1 permanent scar per mythic kind so repeated ults refresh cleanly without clutter
      for (var ep = this.decals.length - 1; ep >= 0; ep--) {
        if (this.decals[ep].permanent && this.decals[ep].kind === k) this.decals.splice(ep, 1);
      }
    }
    this.decals.push({
      x: x, y: y, r: r || 42, kind: k, col: c,
      seed: Math.random() * 6.28,
      life: maxLife, max: maxLife,
      permanent: isPerm
    });
    if (this.decals.length > 14) {
      var dropIdx = -1;
      for (var di0 = 0; di0 < this.decals.length; di0++) {
        if (!this.decals[di0].permanent) { dropIdx = di0; break; }
      }
      this.decals.splice(dropIdx !== -1 ? dropIdx : 0, 1);
    }
    if ((isPerm || Boolean(opts && opts.tactical)) && this.activateArenaScar) {
      this.activateArenaScar(k, c, isPerm);
    }
  },

  getFlashMask(key, img) {
    if (!key || !img || !img.complete || !img.width || !img.height) return null;
    if (this.flashMaskCache[key]) return this.flashMaskCache[key];
    try {
      var maxDim = 220;
      var sc = Math.min(1, maxDim / Math.max(img.width, img.height));
      var cw = Math.max(8, Math.round(img.width * sc));
      var ch = Math.max(8, Math.round(img.height * sc));
      var c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      var cx = c.getContext('2d');
      cx.drawImage(img, 0, 0, cw, ch);
      // Use source-in to create an exact white silhouette from sprite alpha channel
      cx.globalCompositeOperation = 'source-in';
      cx.fillStyle = '#ffffff';
      cx.fillRect(0, 0, cw, ch);
      this.flashMaskCache[key] = c;
      return c;
    } catch (e) {
      return null;
    }
  },

  spawnShards(x, y, col, n, isPlate, groundY) {
    for (var i = 0; i < (n || 8); i++) {
      if (this.shards.length >= 48) break;
      var ang = isPlate ? (Math.random() * Math.PI * 2) : (-Math.PI * 0.85 + Math.random() * Math.PI * 0.7);
      var sp = isPlate ? (115 + Math.random() * 190) : (95 + Math.random() * 140);
      var lf = isPlate ? (0.78 + Math.random() * 0.34) : (0.52 + Math.random() * 0.22);
      this.shards.push({
        x: x + (Math.random() - 0.5) * (isPlate ? 34 : 18),
        y: y + (Math.random() - 0.5) * (isPlate ? 28 : 14),
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - (isPlate ? 85 : 45),
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * (isPlate ? 18 : 14),
        sz: isPlate ? (6.5 + Math.random() * 6.5) : (4.5 + Math.random() * 4.5),
        col: col || '#ffd826',
        plate: Boolean(isPlate),
        groundY: groundY || 0,
        life: lf,
        max: lf
      });
    }
  },

  // Stage 7.1: Physical Boss Sprite Shatter on Death (12 cropped 3x4 sprite chunks, gravity + ground bounce, 0 canvas allocs!)
  spawnBossShatter(u) {
    if (!u || !u.isBoss) return;
    u._shattered = true;
    if (!this.shatterPieces) this.shatterPieces = [];
    var col = (u.id === 'boss_cryo') ? '#5eeeff'
      : ((u.id === 'boss_void' || u.id === 'boss_astral') ? '#c85cff'
      : (u.id === 'boss_prime' ? '#ffd84a' : '#ff6e1c'));
    var baseSpr = Math.min(280, (this.h || 390) * 0.50);
    var sprSize = Math.round(baseSpr * (u.depthScale || 1.0));
    var imgKey = (u.enraged && this.imgs && this.imgs[u.asset + '_enrage'] && this.imgs[u.asset + '_enrage'].complete)
      ? (u.asset + '_enrage') : u.asset;
    var img = this.imgs && this.imgs[imgKey];
    var hasImg = Boolean(img && img.complete && (img.naturalWidth || img.width) > 0);
    var aspect = hasImg ? ((img.naturalWidth || img.width) / Math.max(1, img.naturalHeight || img.height)) : 1.0;
    var drawW = Math.round(sprSize * aspect);
    var drawH = sprSize;
    var cols = 3, rows = 4;
    var cellW = drawW / cols, cellH = drawH / rows;
    var srcW = hasImg ? (img.naturalWidth || img.width) / cols : 0;
    var srcH = hasImg ? (img.naturalHeight || img.height) / rows : 0;
    var baseX = u.x + (u.ox || 0) - drawW * 0.5;
    var baseY = u.y + (u.oy || 0) + (u.airY || 0) - drawH * 0.92;
    var cx = u.x + (u.ox || 0);
    var cy = u.y + (u.oy || 0) - drawH * 0.48;
    var groundY = u.y + 8;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (this.shatterPieces.length >= 24) this.shatterPieces.shift();
        var px = baseX + (c + 0.5) * cellW;
        var py = baseY + (r + 0.5) * cellH;
        var dx = px - cx;
        var dy = py - cy;
        var dist = Math.max(8, Math.sqrt(dx * dx + dy * dy));
        var spd = 135 + (dist / Math.max(1, drawH * 0.5)) * 185 + Math.random() * 85;
        var life = 0.95 + Math.random() * 0.35;
        this.shatterPieces.push({
          img: hasImg ? img : null,
          sx: c * srcW, sy: r * srcH, sw: srcW, sh: srcH,
          dw: cellW, dh: cellH,
          x: px, y: py,
          vx: (dx / dist) * spd + (Math.random() - 0.5) * 65 + 45,
          vy: (dy / dist) * spd - (110 + (rows - r) * 38) - Math.random() * 60,
          rot: (Math.random() - 0.5) * 0.25,
          vr: (dx >= 0 ? 1 : -1) * (3.2 + Math.random() * 5.8),
          col: col,
          groundY: groundY,
          bounced: false,
          life: life,
          max: life
        });
      }
    }
  },

  renderBossShatter(ctx) {
    if (!this.shatterPieces || !this.shatterPieces.length) return;
    for (var i = 0; i < this.shatterPieces.length; i++) {
      var sp = this.shatterPieces[i];
      var frac = Math.max(0, sp.life / Math.max(0.01, sp.max));
      var alpha = frac < 0.35 ? (frac / 0.35) : 1.0;
      var hot = Math.max(0, (frac - 0.72) / 0.28);
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      ctx.globalAlpha = alpha;
      if (sp.img && sp.sw > 0 && sp.sh > 0) {
        ctx.drawImage(sp.img, sp.sx, sp.sy, sp.sw, sp.sh, -sp.dw * 0.5, -sp.dh * 0.5, sp.dw, sp.dh);
        ctx.strokeStyle = hot > 0.25 ? '#fff6d0' : sp.col;
        ctx.lineWidth = 1.6 + hot * 1.4;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * (0.42 + hot * 0.52);
        ctx.strokeRect(-sp.dw * 0.46, -sp.dh * 0.46, sp.dw * 0.92, sp.dh * 0.92);
      } else {
        var hw = sp.dw * 0.42, hh = sp.dh * 0.42;
        ctx.fillStyle = '#1b1218';
        ctx.beginPath();
        ctx.moveTo(-hw, -hh * 0.7); ctx.lineTo(hw * 0.8, -hh); ctx.lineTo(hw, hh * 0.65); ctx.lineTo(-hw * 0.75, hh);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = hot > 0.25 ? '#fff6d0' : sp.col;
        ctx.lineWidth = 2.0;
        ctx.stroke();
      }
      ctx.restore();
    }
  },

  spawnParticles(x, y, col, n) {
    for (var i = 0; i < n; i++) {
      if (this.particles.length > 75) break;
      var a = Math.random() * Math.PI * 2;
      var sp = 55 + Math.random() * 145;
      this.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, r: 2.5 + Math.random() * 3.5, col: col, life: 0.35 + Math.random() * 0.25, max: 0.55 });
    }
  },

  // v18.8.0: One-Shot 8-Frame Animated Art Burst (60 FPS sub-frame cross-dissolve, 0 allocs!)

  // v3.0.0 VFX Art Pack: painterly slash arcs, radial bursts, reaction sigils, part-break cracks
  spawnVfxSprite(key, x, y, size, dur, rot, alpha, blend, opts) {
    if (!key) return;
    if (!this.vfxSprites) this.vfxSprites = [];
    if (this.vfxSprites.length >= 6) this.vfxSprites.shift();
    opts = opts || {};
    var safeAl = (typeof alpha === 'number') ? Math.min(0.78, alpha) : 0.72;
    this.vfxSprites.push({
      key: key,
      x: x, y: y,
      size: size || 160,
      dur: dur || 0.28,
      life: dur || 0.28,
      rot: rot || 0,
      spin: opts.spin || 0,
      alpha: safeAl,
      blend: blend || 'screen',
      scaleFrom: opts.scaleFrom || 0.58,
      scaleTo: opts.scaleTo || 1.18,
      scaleY: (typeof opts.scaleY === 'number') ? opts.scaleY : 1.0
    });
  },
  pickVfxElem(col, kind) {
    var c = String(col || '').toLowerCase();
    var isIce = c.indexOf('4ce8ff') !== -1 || c.indexOf('38e8ff') !== -1 || c.indexOf('6ef6ff') !== -1 || c.indexOf('a8fbff') !== -1 || c.indexOf('6cd4ff') !== -1 || c.indexOf('7ae8ff') !== -1 || c.indexOf('00e5ff') !== -1 || c.indexOf('46ffd2') !== -1 || c.indexOf('b8f2ff') !== -1;
    var isLight = c.indexOf('e6f0ff') !== -1 || c.indexOf('ffe658') !== -1 || c.indexOf('78c8ff') !== -1 || c.indexOf('5cb8ff') !== -1 || c.indexOf('3aa6ff') !== -1;
    var isVoid = c.indexOf('9c4cff') !== -1 || c.indexOf('d678ff') !== -1 || c.indexOf('b87dff') !== -1 || c.indexOf('c45cff') !== -1 || c.indexOf('a24cff') !== -1 || c.indexOf('e699ff') !== -1;
    if (kind === 'slash') {
      if (isIce) return 'vfx_slash_ice';
      if (isLight || isVoid) return 'vfx_slash_lightning';
      return 'vfx_slash_fire';
    }
    if (isVoid) return 'vfx_burst_void';
    if (isIce) return 'vfx_burst_ice';
    if (isLight) return 'vfx_burst_lightning';
    return 'vfx_burst_fire';
  },
  drawVfxSprites(ctx) {
    if (!this.vfxSprites || !this.vfxSprites.length) return;
    var bImgs = this.imgs || {};
    var lCache = (FCL.LOADER && FCL.LOADER.cache) ? FCL.LOADER.cache : {};
    ctx.save();
    for (var i = 0; i < this.vfxSprites.length; i++) {
      var s = this.vfxSprites[i];
      var im = bImgs[s.key] || lCache[s.key];
      if (!im || !im.complete || !im.naturalWidth) {
        if (FCL.LOADER && FCL.LOADER.loadOne && !(FCL.LOADER.pending && FCL.LOADER.pending[s.key])) {
          FCL.LOADER.loadOne(s.key);
        }
        continue;
      }
      var p = 1 - Math.max(0, s.life / s.dur);
      var env = p < 0.16 ? (p / 0.16) : Math.max(0, 1 - (p - 0.16) / 0.84);
      var sc = s.scaleFrom + (s.scaleTo - s.scaleFrom) * (1 - Math.pow(1 - p, 2.2));
      var w = s.size * sc;
      var h = w * (im.naturalHeight / im.naturalWidth);
      ctx.globalCompositeOperation = s.blend || 'screen';
      ctx.globalAlpha = Math.max(0, Math.min(1, s.alpha * env));
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.scaleY && s.scaleY !== 1.0) ctx.scale(1, s.scaleY);
      ctx.rotate(s.rot + s.spin * p);
      ctx.drawImage(im, -w * 0.5, -h * 0.5, w, h);
      ctx.restore();
    }
    ctx.restore();
  },
  renderAtmosphereDepth(ctx, w, h) {
    var bImgs = this.imgs || {};
    var lCache = (FCL.LOADER && FCL.LOADER.cache) ? FCL.LOADER.cache : {};
    var bgK = String((this.cfg && this.cfg.ep && this.cfg.ep.bg) || this.bgKey || '').toLowerCase();
    var isLavaLike = (bgK.indexOf('cryo') === -1 && bgK.indexOf('astral') === -1 && bgK.indexOf('void') === -1 && bgK.indexOf('prime') === -1);
    var atmKey = (bgK.indexOf('cryo') !== -1 || bgK.indexOf('astral') !== -1) ? 'vfx_atm_frost_mist' : 'vfx_atm_ash';
    var im = bImgs[atmKey] || lCache[atmKey];
    if (!im || !im.complete || !im.naturalWidth) return;
    var t = this.t || 0;
    var dx = Math.sin(t * 0.45) * 18;
    var dy = Math.cos(t * 0.35) * 10;
    ctx.save();
    ctx.globalCompositeOperation = isLavaLike ? 'source-over' : 'screen';
    ctx.globalAlpha = isLavaLike ? 0.30 : ((atmKey === 'vfx_atm_frost_mist') ? 0.21 : 0.24);
    // Left and right foreground parallax wings (keeps center fighter zone crisp!)
    var pw = Math.round(w * 0.28);
    var ph = Math.round(h * 1.18);
    ctx.drawImage(im, -22 + dx * 0.6, dy - 14, pw, ph);
    ctx.drawImage(im, w - pw + 22 - dx * 0.6, -dy * 0.5 - 14, pw, ph);
    ctx.restore();
    // v5: fg_arena_pillars moved behind unit HUD/intent pills in renderer.js so chains never occlude labels
  },
  spawnAnimBurst(sheetKey, x, y, size, dur, rot, alpha) {
    if (!sheetKey) return;
    if (!this.animBursts) this.animBursts = [];
    if (this.animBursts.length >= 12) this.animBursts.shift();
    var d = dur || 0.56;
    this.animBursts.push({
      key: sheetKey,
      x: x,
      y: y,
      size: size || 210,
      rot: rot || 0,
      alpha: (alpha !== undefined) ? alpha : 1.0,
      life: d,
      max: d
    });
  },

  spawnBurst(x, y, col, r) {
    if (this.bursts.length >= 10) this.bursts.shift();
    var br = r || 42;
    this.bursts.push({ x: x, y: y, col: col, r: br, life: 0.28, max: 0.28, rot: Math.random() * 0.6 });
    if (br >= 40 && this.spawnVfxSprite && this.pickVfxElem) {
      var bk = this.pickVfxElem(col, 'burst');
      this.spawnVfxSprite(bk, x, y, br * 2.85, 0.38, Math.random() * Math.PI * 2, 0.70, 'screen', { scaleFrom: 0.50, scaleTo: 1.16, spin: 0.22 });
    }
  },

  spawnRing(x, y, col, r0, r1) {
    if (this.rings.length >= 14) this.rings.shift();
    this.rings.push({ x: x, y: y, r0: r0, r1: r1, col: col, life: 0.34, max: 0.34 });
  },

  setCamFocus(x, y, zoom) {
    var safeZ = Math.max(1.0, Math.min(1.12, zoom || 1.0));
    this.camFocusTargetX = Math.max(this.w * 0.38, Math.min(this.w * 0.62, x));
    this.camFocusTargetY = Math.max(this.h * 0.42, Math.min(this.h * 0.62, y));
    this.camZoomTarget = safeZ;
  },

  roundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  },

  spawnDust(x, y, col, cnt) {
    var c = col || 'rgba(215, 200, 185, 0.75)';
    for (var i = 0; i < (cnt || 6); i++) {
      if (this.dust.length >= 26) break;
      var ang = Math.PI + (Math.random() - 0.5) * Math.PI * 1.1;
      var spd = 28 + Math.random() * 68;
      this.dust.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 6,
        vx: Math.cos(ang) * spd,
        vy: -14 - Math.random() * 34,
        r: 6 + Math.random() * 9,
        col: c,
        life: 0.36 + Math.random() * 0.22,
        max: 0.58
      });
    }
  },

  spawnProjectile(x0, y0, x1, y1, kind, col, dur) {
    if (this.projectiles.length >= 12) this.projectiles.shift();
    this.projectiles.push({
      x0: x0, y0: y0, x1: x1, y1: y1, x: x0, y: y0,
      kind: kind, col: col, t: 0, dur: dur || 0.28,
      arc: (kind === 'bomb' || kind === 'flask') ? 46 : (kind === 'meteor' ? 0 : 12),
      trail: []
    });
  },

  spawnSlash(x, y, col, dir, r, isCross) {
    if (this.slashes.length >= 10) this.slashes.shift();
    var rr = r || 52;
    this.slashes.push({ x: x, y: y, col: col, dir: dir || 1, r: rr, rot: (Math.random() - 0.5) * 0.32, cross: Boolean(isCross), life: 0.28, max: 0.28 });
    if (this.spawnVfxSprite && this.pickVfxElem) {
      var sk = this.pickVfxElem(col, 'slash');
      this.spawnVfxSprite(sk, x, y, rr * (isCross ? 2.55 : 2.15), 0.30, ((dir || 1) < 0 ? Math.PI : 0) + (Math.random() - 0.5) * 0.48, 0.74, 'screen', { scaleFrom: 0.62, scaleTo: 1.14 });
      if (isCross) {
        this.spawnVfxSprite(sk, x, y, rr * 2.25, 0.34, ((dir || 1) < 0 ? 0.55 : -0.55) + Math.PI * 0.5, 0.62, 'screen', { scaleFrom: 0.55, scaleTo: 1.10 });
      }
    }
  },

  // v9.1 Silksong-Style Razor Impact Needle Flash (high-contrast white-core strike point)
  spawnImpactNeedle(x, y, col, scale, angle) {
    if (!this.needles) this.needles = [];
    if (this.needles.length >= 10) this.needles.shift();
    this.needles.push({
      x: x, y: y,
      col: col || '#ffe478',
      sc: scale || 1.0,
      ang: (typeof angle === 'number' ? angle : -0.36) + (Math.random() - 0.5) * 0.26,
      life: 0.20, max: 0.20
    });
  },

  spawnBolt(x0, y0, x1, y1, col, width) {
    if (this.bolts.length >= 8) this.bolts.shift();
    var pts = [];
    var segs = 6;
    for (var i = 0; i <= segs; i++) {
      var f = i / segs;
      var jit = (i === 0 || i === segs) ? 0 : (Math.random() - 0.5) * 26;
      pts.push({ x: x0 + (x1 - x0) * f + jit, y: y0 + (y1 - y0) * f + jit * 0.5 });
    }
    this.bolts.push({ pts: pts, col: col, w: width || 4, life: 0.28, max: 0.28 });
  },

  // v18.1.1 Zone 3 Single-Slot Combat Event Queue (Max 1 plaque on screen, max 2 queued, deduplicated)
  enqueueCombatEvent(text, col) {
    if (!text) return;
    var clean = String(text).trim();
    if (!clean) return;
    if (!this.eventQueue) this.eventQueue = [];
    if (this.eventBanner && this.eventBanner.text === clean) return;
    for (var qi = 0; qi < this.eventQueue.length; qi++) {
      if (this.eventQueue[qi].text === clean) return;
    }
    var dur = 0.64;
    if (!this.eventBanner) {
      this.eventBanner = { text: clean, col: col || '#e6b24a', life: dur, max: dur };
    } else {
      if (this.eventQueue.length >= 2) this.eventQueue.shift();
      this.eventQueue.push({ text: clean, col: col || '#e6b24a' });
      if (this.eventBanner.life > 0.24) this.eventBanner.life = 0.24;
    }
  },

  // v18.1.1 Strict 3-Zone Floating Text Router
  spawnFloat(x, y, text, col, big) {
    if (!text) return;
    if (this.duoCutIn && !big) return;
    var str = String(text).trim();
    var isNum = /^[+-]?\d[\d\s,.]*!?$/.test(str);
    var isEvent = !isNum && (
      str.length > 13 ||
      str.indexOf(':') !== -1 ||
      /(БОССА|ОРДЕН|ГОРН|РЕЗОНАНС|ПРОБОЙ|ПЕРЕХВАТ|ОСКОЛОК|СЕРП|ЗАТМЕНИЕ|ЧАСЫ|ЗАКАЛКА|КЛЕЙМО|ПРОБИТИЕ|РАЗЛОМ|ЩИТ СОРВАН|УЯЗВИМ)/i.test(str)
    );
    if (isEvent) {
      this.enqueueCombatEvent(str, col);
      return;
    }

    var zone = isNum ? 'num' : 'status';
    var fSc = Math.max(1, Math.min(1.48, (this.h || 360) / 460));

    // Stage 1.4: Strict global cap <= 6 (priority: big dmg > normal dmg > status) + deduplicate identical nearby status
    if (!isNum) {
      for (var di = 0; di < this.floats.length; di++) {
        var df = this.floats[di];
        if (df.text === str && Math.abs(df.x - x) < 90 && df.life > df.max * 0.45) return;
      }
    }
    var maxZone = isNum ? 4 : 2;
    var zCount = 0, firstIdx = -1;
    for (var ci = 0; ci < this.floats.length; ci++) {
      if (this.floats[ci].zone === zone) {
        if (firstIdx === -1) firstIdx = ci;
        zCount++;
      }
    }
    if (zCount >= maxZone && firstIdx !== -1) this.floats.splice(firstIdx, 1);
    while (this.floats.length >= 6) {
      var evictIdx = -1;
      for (var ei = 0; ei < this.floats.length; ei++) {
        if (this.floats[ei].zone === 'status') { evictIdx = ei; break; }
      }
      if (evictIdx === -1) {
        for (var ei2 = 0; ei2 < this.floats.length; ei2++) {
          if (!this.floats[ei2].big) { evictIdx = ei2; break; }
        }
      }
      this.floats.splice(evictIdx !== -1 ? evictIdx : 0, 1);
    }

    var hasBossCeil = Boolean(this.enemies && this.enemies.some(function(e) { return e && e.alive && e.isBoss; }));
    var minTopY = Math.round((hasBossCeil ? 128 : 84) * fSc);
    var maxBotY = Math.max(minTopY + 32, this.h - Math.round((isNum ? 76 : 88) * fSc));
    var padX = isNum ? Math.round(46 * fSc) : Math.round(68 * fSc);
    var baseX = Math.max(padX, Math.min(this.w - padX, x));
    var baseY = isNum
      ? Math.max(minTopY, Math.min(maxBotY, y - Math.round(14 * fSc) + (this._floatStaggerY || 0)))
      : Math.max(minTopY, Math.min(maxBotY, y - Math.round(52 * fSc)));
    // Deterministic 2D slot-grid search across BOTH zones -> guarantees 0 overlapping pairs even on 14-hit spam
    var minDx = Math.round((isNum ? 74 : 156) * fSc);
    var minDy = Math.round(30 * fSc);
    var nx = baseX, ny = baseY, placed = false;
    var rowOrder = [0, -1, 1, -2, 2, -3, 3];
    var colOrder = [0, 1, -1, 2, -2, 3, -3];
    for (var ri = 0; ri < rowOrder.length && !placed; ri++) {
      var candY = baseY + rowOrder[ri] * minDy;
      if (candY < minTopY || candY > maxBotY) continue;
      for (var ci2 = 0; ci2 < colOrder.length && !placed; ci2++) {
        var candX = Math.max(padX, Math.min(this.w - padX, baseX + colOrder[ci2] * minDx));
        var clash = false;
        for (var fi = 0; fi < this.floats.length; fi++) {
          var ef = this.floats[fi];
          if (Math.abs(ef.x - candX) < minDx && Math.abs(ef.y - candY) < minDy) {
            clash = true;
            break;
          }
        }
        if (!clash) {
          nx = candX;
          ny = candY;
          placed = true;
        }
      }
    }

    var isNegHit = (str.charAt(0) === '-');
    var dirSide = (nx > this.w * 0.5) ? 1 : -1;
    var vx = isNum ? (dirSide * (18 + Math.random() * 24)) : 0;
    var vy = isNum ? -(big ? 112 : 82) : -26;
    var grav = isNum ? 220 : 6;
    var rot = (big && isNegHit) ? ((Math.random() < 0.5 ? -1 : 1) * (0.055 + Math.random() * 0.045)) : 0;
    var isMega = isNegHit && big && str.length >= 5;
    var life = isNum ? (big ? 0.84 : 0.72) : 0.72;
    this.floats.push({
      zone: zone, x: nx, y: ny, vx: vx, vy: vy, grav: grav,
      rot: rot, isMega: isMega, text: str, col: col, big: Boolean(big && isNum),
      life: life, max: life
    });
  },

  spawnFxShape(kind, x, y, col, dur, extra) {
    if (this.fxShapes.length >= 10) this.fxShapes.shift();
    var obj = { kind: kind, x: x, y: y, col: col || '#ffd826', life: dur || 0.48, max: dur || 0.48 };
    if (extra) {
      obj.x0 = extra.x0;
      obj.y0 = extra.y0;
      obj.dir = extra.dir || 1;
      obj.col2 = extra.col2 || null;
      obj.bladeKey = extra.bladeKey || null;
    }
    this.fxShapes.push(obj);
  },

  initMotes(bgKey) {
    this.motes = [];
    var n = 22;
    for (var i = 0; i < n; i++) {
      this.motes.push({
        x: Math.random() * (this.w || 800),
        y: Math.random() * (this.h || 300),
        vx: bgKey === 'bg_cryo' ? (-14 - Math.random() * 18) : (6 - Math.random() * 12),
        vy: bgKey === 'bg_cryo' ? (24 + Math.random() * 28) : (-18 - Math.random() * 26),
        r: 1.5 + Math.random() * 2.5,
        col: bgKey === 'bg_cryo' ? '#c8fbff' : ((bgKey === 'bg_void' || bgKey === 'ui_bg_rift' || bgKey === 'bg_astral') ? '#d878ff' : (bgKey === 'bg_prime' ? '#ffe878' : '#ffae36')),
        a: 0.35 + Math.random() * 0.5
      });
    }
    this.initWeather(bgKey);
  },

  // Phase 4 (v11.4): Living Biome Weather System (60 FPS lightweight particle + sky flash)
  initWeather(bgKey) {
    var key = bgKey || 'bg_lava';
    var w = this.w || 800, h = this.h || 360;
    var items = [];
    var cnt = key === 'bg_cryo' ? 30 : 24;
    for (var i = 0; i < cnt; i++) {
      if (key === 'bg_cryo') {
        items.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: -65 - Math.random() * 75, vy: 42 + Math.random() * 58,
          sz: 1.6 + Math.random() * 2.6, a: 0.35 + Math.random() * 0.45,
          ph: Math.random() * 6.28, streak: i % 3 === 0
        });
      } else if (key === 'bg_void' || key === 'ui_bg_rift' || key === 'bg_astral') {
        items.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 20, vy: -14 - Math.random() * 26,
          sz: 2.0 + Math.random() * 3.0, a: 0.30 + Math.random() * 0.45,
          ph: Math.random() * 6.28, streak: false
        });
      } else if (key === 'bg_dragon') {
        items.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: -38 - Math.random() * 44, vy: 18 + Math.random() * 32,
          sz: 1.8 + Math.random() * 2.8, a: 0.32 + Math.random() * 0.48,
          ph: Math.random() * 6.28, ember: i % 2 === 0
        });
      } else if (key === 'bg_prime') {
        items.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 14, vy: -22 - Math.random() * 28,
          sz: 1.6 + Math.random() * 2.6, a: 0.34 + Math.random() * 0.48,
          ph: Math.random() * 6.28, ember: true
        });
      } else {
        items.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: 10 + Math.random() * 24, vy: -28 - Math.random() * 42,
          sz: 1.5 + Math.random() * 2.5, a: 0.32 + Math.random() * 0.48,
          ph: Math.random() * 6.28, ember: i % 3 !== 0
        });
      }
    }
    this.weather = {
      biome: key,
      items: items,
      flashT: 0,
      nextFlash: 3.2 + Math.random() * 4.5,
      flashX: w * 0.5,
      plumeT: 0,
      nextPlume: 2.2 + Math.random() * 3.0,
      plumeX: w * 0.58,
      shadowP: -0.40,
      nextShadow: 3.4 + Math.random() * 4.0
    };
  },

  updateWeather(dt) {
    var wt = this.weather;
    if (!wt || !wt.items) return;
    var w = this.w || 800, h = this.h || 360;
    var key = wt.biome;
    var rSpd = this.runSpeed || 0;
    var enrBoss = Boolean(this.enemies && this.enemies.some(function(e) { return e && e.alive && e.isBoss && e.enraged; }));
    var stormK = enrBoss ? 1.85 : 1.0;
    for (var i = 0; i < wt.items.length; i++) {
      var p = wt.items[i];
      p.ph += dt * (3.2 * stormK);
      p.x += (p.vx * stormK - rSpd * 130 + Math.sin(p.ph) * (12 * stormK)) * dt;
      p.y += p.vy * stormK * dt;
      if (p.x < -20) p.x = w + 16;
      if (p.x > w + 20) p.x = -16;
      if (p.y < -20) { p.y = h + 14; p.x = Math.random() * w; }
      if (p.y > h + 20) { p.y = -14; p.x = Math.random() * w; }
    }
    var canFlash = (key === 'bg_void' || key === 'ui_bg_rift' || key === 'bg_astral' || key === 'bg_dragon' || enrBoss);
    if (canFlash) {
      if (wt.flashT > 0) {
        wt.flashT *= Math.exp(-5.4 * dt); if (wt.flashT < 0.01) wt.flashT = 0;
      } else {
        wt.nextFlash -= dt * (enrBoss ? 1.65 : 1.0);
        if (wt.nextFlash <= 0) {
          wt.flashT = 1.0;
          wt.flashX = w * (0.18 + Math.random() * 0.64);
          wt.nextFlash = (enrBoss ? 2.6 : 4.4) + Math.random() * (enrBoss ? 3.2 : 5.2);
        }
      }
    }
    if (key === 'bg_lava' || key === 'bg_lair') {
      if (wt.plumeT > 0) {
        wt.plumeT *= Math.exp(-2.2 * dt); if (wt.plumeT < 0.01) wt.plumeT = 0;
      } else {
        wt.nextPlume -= dt * (enrBoss ? 1.65 : 1.0);
        if (wt.nextPlume <= 0) {
          wt.plumeT = 1.0;
          wt.plumeX = w * (0.28 + Math.random() * 0.44);
          wt.nextPlume = (enrBoss ? 1.8 : 3.2) + Math.random() * 3.0;
        }
      }
    }
    if (key === 'bg_dragon') {
      if (wt.shadowP > -0.35 && wt.shadowP < 1.45) {
        wt.shadowP += dt * (enrBoss ? 0.68 : 0.46);
        if (wt.shadowP >= 1.45) {
          wt.shadowP = -0.40;
          wt.nextShadow = (enrBoss ? 2.8 : 5.0) + Math.random() * 4.2;
        }
      } else {
        wt.nextShadow -= dt;
        if (wt.nextShadow <= 0) wt.shadowP = -0.34;
      }
    }
  },

  // Stage 7.3: Living 6-Biome Backdrop Phenomena & Phase 2 Arena Storm (drawn BEHIND fighters, 0 per-frame allocs!)
  renderBiomeBackdropFx(ctx, w, h) {
    var wt = this.weather;
    var key = (wt && wt.biome) || (this.cfg && this.cfg.bg) || 'bg_lava';
    var enrBoss = Boolean(this.enemies && this.enemies.some(function(e) { return e && e.alive && e.isBoss && e.enraged; }));
    var t = this.t || 0;
    ctx.save();

    // 1. Phase 2 Arena Storm Sky Mood Darkening (makes sprites, rim lights & sparks pop dramatically!)
    if (enrBoss) {
      var stWash = (key === 'bg_cryo') ? 'rgba(6, 18, 32, 0.24)'
                 : ((key === 'bg_void' || key === 'bg_astral' || key === 'ui_bg_rift') ? 'rgba(14, 4, 24, 0.26)'
                 : 'rgba(16, 4, 4, 0.24)');
      var stG = this.getLinearGrad(ctx, 'p2StormSky|' + key + '|' + h, 0, 0, 0, h * 0.66, [
        [0, stWash],
        [1, 'rgba(0,0,0,0)']
      ]);
      ctx.fillStyle = stG;
      ctx.fillRect(0, 0, w, h * 0.66);
    }

    // 2. Biome-Specific Living Atmospheric Phenomena
    if (key === 'bg_cryo') {
      // Undulating Northern Aurora Borealis curtains high in the glacial sky
      var auG = this.getLinearGrad(ctx, 'cryoAurora|' + h + '|' + (enrBoss ? 'r' : 'n'), 0, 0, 0, h * 0.36, [
        [0, enrBoss ? 'rgba(92, 232, 255, 0.30)' : 'rgba(72, 245, 212, 0.20)'],
        [0.52, enrBoss ? 'rgba(128, 130, 255, 0.20)' : 'rgba(76, 200, 255, 0.14)'],
        [1, 'rgba(0,0,0,0)']
      ]);
      ctx.globalCompositeOperation = 'lighter';
      for (var ai = 0; ai < 2; ai++) {
        var baseY = h * (0.11 + ai * 0.08);
        var phA = t * (enrBoss ? 0.95 : 0.52) + ai * 2.1;
        ctx.globalAlpha = (enrBoss ? 0.85 : 0.62) * (0.78 + 0.22 * Math.sin(phA));
        ctx.fillStyle = auG;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (var ax = 0; ax <= w; ax += Math.max(48, Math.round(w / 10))) {
          var ay = baseY + Math.sin(ax * 0.009 + phA) * (18 + ai * 7) + Math.cos(ax * 0.004 - phA * 0.7) * 9;
          ctx.lineTo(ax, ay);
        }
        ctx.lineTo(w, 0);
        ctx.closePath();
        ctx.fill();
      }
    } else if ((key === 'bg_lava' || key === 'bg_lair') && wt && wt.plumeT > 0.02) {
      // Horizon Magma Geyser Plume Flare
      var pEnv = Math.sin(wt.plumeT * Math.PI);
      var plSt = this.getGlowStamp('#fff2a8', '#ff4c14');
      var px0 = wt.plumeX || w * 0.55;
      var plW = (110 + (1 - wt.plumeT) * 75) * (enrBoss ? 1.25 : 1.0);
      var plH = (120 + pEnv * 95) * (enrBoss ? 1.25 : 1.0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = pEnv * (enrBoss ? 0.54 : 0.36);
      ctx.drawImage(plSt, px0 - plW * 0.5, h * 0.58 - plH * 0.85, plW, plH);
      // 4 rising magma sparks inside geyser column
      for (var mi = 0; mi < 4; mi++) {
        var mp = (1 - wt.plumeT + mi * 0.22) % 1.0;
        var mx = px0 + Math.sin(t * 5 + mi * 2.3) * 18;
        var my = h * 0.56 - mp * plH * 0.78;
        ctx.globalAlpha = (1 - mp) * pEnv * 0.85;
        ctx.fillStyle = (mi % 2 === 0) ? '#ffe878' : '#ff7b1c';
        ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (key === 'bg_dragon' && wt && wt.shadowP > -0.35 && wt.shadowP < 1.45) {
      // Sweeping Giant Dragon Wing Shadow across the canyon floor!
      var sxD = wt.shadowP * w;
      var syD = h * 0.72;
      var wingW = w * 0.34;
      ctx.globalAlpha = enrBoss ? 0.28 : 0.20;
      ctx.fillStyle = '#090406';
      ctx.beginPath();
      ctx.moveTo(sxD - wingW, syD - 18);
      ctx.quadraticCurveTo(sxD - wingW * 0.3, syD - 56, sxD + wingW * 0.15, syD - 22);
      ctx.quadraticCurveTo(sxD + wingW * 0.55, syD - 48, sxD + wingW, syD + 8);
      ctx.quadraticCurveTo(sxD + wingW * 0.35, syD + 38, sxD - wingW * 0.1, syD + 16);
      ctx.quadraticCurveTo(sxD - wingW * 0.55, syD + 42, sxD - wingW, syD - 18);
      ctx.closePath();
      ctx.fill();
    } else if (key === 'bg_prime') {
      // Cathedral Golden God-Rays slanting softly through upper vault
      var rayG = this.getLinearGrad(ctx, 'primeRays|' + h + '|' + (enrBoss ? 'r' : 'n'), 0, 0, 0, h * 0.84, [
        [0, enrBoss ? 'rgba(255, 224, 108, 0.24)' : 'rgba(255, 232, 148, 0.16)'],
        [0.65, enrBoss ? 'rgba(255, 168, 48, 0.12)' : 'rgba(255, 206, 92, 0.08)'],
        [1, 'rgba(0,0,0,0)']
      ]);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rayG;
      for (var ri = 0; ri < 3; ri++) {
        var rTop = w * (0.20 + ri * 0.28) + Math.sin(t * 0.35 + ri * 1.4) * 14;
        var rBot = rTop + w * 0.09;
        ctx.globalAlpha = (0.65 + 0.35 * Math.sin(t * 0.8 + ri * 1.7)) * (enrBoss ? 1.15 : 0.90);
        ctx.beginPath();
        ctx.moveTo(rTop - 16, 0);
        ctx.lineTo(rTop + 22, 0);
        ctx.lineTo(rBot + 52, h * 0.84);
        ctx.lineTo(rBot - 36, h * 0.84);
        ctx.closePath();
        ctx.fill();
      }
    } else if (key === 'bg_void' || key === 'ui_bg_rift' || key === 'bg_astral') {
      // Slow-Rotating Celestial Astrolabe / Void Rift Filaments in the upper sky
      var cxA = w * 0.52, cyA = h * 0.24;
      var radA = Math.min(w, h) * 0.26;
      var aCol = (key === 'bg_astral') ? '#b678ff' : '#9c4dff';
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = aCol;
      ctx.lineWidth = enrBoss ? 1.8 : 1.2;
      ctx.globalAlpha = (enrBoss ? 0.34 : 0.20) * (0.78 + 0.22 * Math.sin(t * 1.6));
      ctx.beginPath();
      ctx.arc(cxA, cyA, radA, t * 0.25, t * 0.25 + Math.PI * 1.35);
      ctx.stroke();
      ctx.strokeStyle = '#5eeeff';
      ctx.beginPath();
      ctx.arc(cxA, cyA, radA * 0.72, -t * 0.38, -t * 0.38 + Math.PI * 1.15);
      ctx.stroke();
      // 3 drifting starlight nodes on the orbital track
      for (var ni = 0; ni < 3; ni++) {
        var nAng = t * (enrBoss ? 0.55 : 0.32) + ni * (Math.PI * 2 / 3);
        ctx.fillStyle = (ni === 0) ? '#fff4d4' : '#78e8ff';
        ctx.globalAlpha = enrBoss ? 0.52 : 0.34;
        ctx.beginPath();
        ctx.arc(cxA + Math.cos(nAng) * radA, cyA + Math.sin(nAng) * radA, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  },

  renderWeather(ctx, w, h) {
    var wt = this.weather;
    if (!wt || !wt.items || !wt.items.length) return;
    var key = wt.biome;
    ctx.save();
    var enrW = Boolean(this.enemies && this.enemies.some(function(e) { return e && e.alive && e.isBoss && e.enraged; }));
    if (wt.flashT > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = wt.flashT * (enrW ? 0.34 : 0.24);
      var lCol = (key === 'bg_cryo') ? '#7ef3ff'
               : ((key === 'bg_void' || key === 'ui_bg_rift' || key === 'bg_astral') ? '#c864ff'
               : (key === 'bg_prime' ? '#ffe878' : '#ff9838'));
      var lSt = this.getGlowStamp('#ffffff', lCol);
      ctx.drawImage(lSt, wt.flashX - 140, -30, 280, h * 0.52);
      if (!this.drawAnimSheet4x2(ctx, 'anim_sky_thunder', wt.flashX, h * 0.24, 150, h * 0.52, 14, this.t, Math.min(0.85, wt.flashT * 1.15), true, 0, 0)) {
        ctx.strokeStyle = '#e8b4ff'; ctx.lineWidth = 1.8; ctx.globalAlpha = wt.flashT * 0.55;
        ctx.beginPath(); ctx.moveTo(wt.flashX, 0); ctx.lineTo(wt.flashX - 8, h * 0.36); ctx.stroke();
      }
      ctx.restore();
    }

    for (var i = 0; i < wt.items.length; i++) {
      var p = wt.items[i];
      if (key === 'bg_cryo') {
        ctx.globalAlpha = p.a;
        if (p.streak || enrW) {
          ctx.strokeStyle = enrW ? '#9ef4ff' : '#d4f8ff';
          ctx.lineWidth = enrW ? 1.6 : 1.3;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + (enrW ? 19 : 12), p.y - (enrW ? 10 : 7));
          ctx.stroke();
        } else {
          ctx.fillStyle = '#e8fbff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.sz * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (key === 'bg_void' || key === 'ui_bg_rift' || key === 'bg_astral') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = p.a * (0.65 + Math.sin(p.ph) * 0.35);
        ctx.fillStyle = (i % 2 === 0) ? '#cf70ff' : '#78d8ff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.sz * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } else if (key === 'bg_prime') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = p.a * (0.62 + Math.sin(p.ph) * 0.38);
        ctx.fillStyle = (i % 3 === 0) ? '#fff6cc' : '#ffd84a';
        var pr = p.sz;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - pr * 1.4); ctx.lineTo(p.x + pr, p.y);
        ctx.lineTo(p.x, p.y + pr * 1.4); ctx.lineTo(p.x - pr, p.y);
        ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } else {
        if (p.ember) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = p.a * (0.65 + Math.sin(p.ph) * 0.35);
          ctx.fillStyle = (i % 2 === 0) ? '#ff8826' : '#ffe066';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.sz * 0.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
        } else {
          ctx.globalAlpha = p.a * 0.55;
          ctx.fillStyle = '#18100d';
          ctx.fillRect(p.x, p.y, p.sz * 1.5, p.sz * 0.8);
        }
      }
    }
    // Stage 7.3: Style Rank S / SS / SSS Perimeter Energy Arcs on far outer edges (0 playfield clutter!)
    if ((this.styleRankIdx || 0) >= 4 && this.phase !== 'duo_cinematic' && this.phase !== 'boss_intro') {
      var stIsSSS = (this.styleRankIdx >= 6);
      var stCol = stIsSSS ? '#f4a8ff' : '#ffe266';
      var sT = this.t || 0;
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = stCol;
      ctx.lineWidth = stIsSSS ? 1.8 : 1.3;
      for (var side = 0; side < 2; side++) {
        var bxE = side === 0 ? 5 : (w - 5);
        var inward = side === 0 ? 1 : -1;
        var baseY = h * (0.28 + ((sT * 0.45 + side * 0.5) % 0.44));
        ctx.globalAlpha = (stIsSSS ? 0.58 : 0.38) * (0.55 + 0.45 * Math.sin(sT * 11 + side * 3));
        ctx.beginPath();
        ctx.moveTo(bxE, baseY - 22);
        ctx.lineTo(bxE + inward * 7, baseY - 6);
        ctx.lineTo(bxE + inward * 2, baseY + 6);
        ctx.lineTo(bxE + inward * 9, baseY + 22);
        ctx.stroke();
      }
    }
    ctx.restore();
  },

  vfxCellForColor(col) {
    var s = String(col || '').toLowerCase();
    if (s.indexOf('4c') >= 0 || s.indexOf('6e') >= 0 || s.indexOf('70e') >= 0 || s.indexOf('00d') >= 0 || s.indexOf('52b') >= 0 || s.indexOf('8be') >= 0 || s.indexOf('cyan') >= 0 || s.indexOf('ice') >= 0) return 1;
    if (s.indexOf('b8') >= 0 || s.indexOf('c8') >= 0 || s.indexOf('9c') >= 0 || s.indexOf('a85') >= 0 || s.indexOf('d9') >= 0 || s.indexOf('f04') >= 0 || s.indexOf('821') >= 0 || s.indexOf('void') >= 0) return 3;
    if (s.indexOf('ffd') >= 0 || s.indexOf('ffe') >= 0 || s.indexOf('fff') >= 0 || s.indexOf('gold') >= 0 || s.indexOf('f5c') >= 0) return 2;
    return 0;
  },

  // Phase 2 (v11.2): 16-cell 4x4 VFX Atlas (Row 0=Fire, 1=Ice/Bolt, 2=Light/Runes, 3=Void/Acid; Col 0=Burst, 1=Slash, 2=Ring/Vortex, 3=Pillar/Bolt)
  // Automatically falls back to legacy 2x2 vfx_atlas if vfx_atlas_4x4 is not yet bundled
  // v18.6.0: Buttery 60 FPS 4x2 Animated Art Sheet Renderer (sub-frame cross-dissolve, 0 allocs!)
  drawAnimSheet4x2(ctx, imgKey, x, y, drawW, drawH, fps, tSec, alpha, additive, phaseOff, rot) {
    if (alpha <= 0.01) return false;
    var im = this.imgs && this.imgs[imgKey];
    if (!im || !im.complete || !im.naturalWidth) return false;
    var cw = im.naturalWidth * 0.25;
    var ch = im.naturalHeight * 0.5;
    var totalF = 8;
    var raw = ((tSec || this.t || 0) * (fps || 10) + (phaseOff || 0)) % totalF;
    if (raw < 0) raw += totalF;
    var f0 = Math.floor(raw) % totalF;
    var f1 = (f0 + 1) % totalF;
    var frac = raw - Math.floor(raw);
    var c0 = f0 & 3, r0 = f0 >> 2;
    var c1 = f1 & 3, r1 = f1 >> 2;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (additive) ctx.globalCompositeOperation = 'lighter';
    var aBase = Math.max(0, Math.min(1, alpha));
    // Smooth sub-frame blend (zero choppy 8fps stepping!)
    if (additive) {
      ctx.globalAlpha = aBase * (1 - frac * 0.45);
      ctx.drawImage(im, c0 * cw, r0 * ch, cw, ch, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      if (frac > 0.05) {
        ctx.globalAlpha = aBase * (frac * 0.65);
        ctx.drawImage(im, c1 * cw, r1 * ch, cw, ch, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      }
    } else {
      ctx.globalAlpha = aBase;
      ctx.drawImage(im, c0 * cw, r0 * ch, cw, ch, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      if (frac > 0.12) {
        ctx.globalAlpha = aBase * frac * 0.72;
        ctx.drawImage(im, c1 * cw, r1 * ch, cw, ch, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      }
    }
    ctx.restore();
    return true;
  },

  drawVfxCell16(ctx, row, col, x, y, size, rot, alpha, sy) {
    if (alpha <= 0.01) return false;
    var vat4 = this.imgs && this.imgs.vfx_atlas_4x4;
    if (vat4 && vat4.complete && vat4.naturalWidth > 0) {
      var cw = vat4.naturalWidth / 4;
      var ch = vat4.naturalHeight / 4;
      var sx = (col & 3) * cw;
      var sy0 = (row & 3) * ch;
      ctx.save();
      ctx.translate(x, y);
      if (sy && sy !== 1) ctx.scale(1, sy);
      if (rot) ctx.rotate(rot);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.drawImage(vat4, sx, sy0, cw, ch, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
      return true;
    }
    return this.drawVfxCell(ctx, row & 3, x, y, size, rot, alpha, sy);
  },

  drawVfxCell(ctx, cellIdx, x, y, size, rot, alpha, sy) {
    if (alpha <= 0.01) return false;
    var vat4 = this.imgs && this.imgs.vfx_atlas_4x4;
    if (vat4 && vat4.complete && vat4.naturalWidth > 0) {
      // Map legacy 0..3 (Fire, Ice, Gold, Void) -> 4x4 row with Col 0 burst
      var rowMap = [0, 1, 2, 3];
      return this.drawVfxCell16(ctx, rowMap[cellIdx & 3], 0, x, y, size, rot, alpha, sy);
    }
    return false;
  },

  updateFx(dt) {
    var camEase = 1 - Math.exp(-7.5 * dt);
    this.camZoom += (this.camZoomTarget - this.camZoom) * camEase;
    this.camFocusX += (this.camFocusTargetX - this.camFocusX) * camEase;
    this.camFocusY += (this.camFocusTargetY - this.camFocusY) * camEase;
    if (this.flashDim > 0) { this.flashDim *= Math.exp(-3.8 * dt); if (this.flashDim < 0.01) this.flashDim = 0; }
    if (this.quenchFlash > 0) { this.quenchFlash *= Math.exp(-4.6 * dt); if (this.quenchFlash < 0.01) this.quenchFlash = 0; }
    if (this.weakZone) {
      this.weakZone.life -= dt;
      var wzUid = this.weakZone.uid;
      var wzBoss = this.enemies.find(function(e) { return e.alive && e.uid === wzUid && !e.broken; });
      if (this.weakZone.life <= 0 || !wzBoss) this.weakZone = null;
    }
    if (this.vfxSprites && this.vfxSprites.length) {
      for (var vsi = this.vfxSprites.length - 1; vsi >= 0; vsi--) {
        this.vfxSprites[vsi].life -= dt;
        if (this.vfxSprites[vsi].life <= 0) this.vfxSprites.splice(vsi, 1);
      }
    }
    if (this.animBursts && this.animBursts.length) {
      for (var abi = this.animBursts.length - 1; abi >= 0; abi--) {
        this.animBursts[abi].life -= dt;
        if (this.animBursts[abi].life <= 0) this.animBursts.splice(abi, 1);
      }
    }
    for (var dti = this.dust.length - 1; dti >= 0; dti--) {
      var ds = this.dust[dti];
      ds.life -= dt;
      ds.x += ds.vx * dt; ds.y += ds.vy * dt;
      ds.vx *= 0.92; ds.r += dt * 16;
      if (ds.life <= 0) this.dust.splice(dti, 1);
    }
    for (var gi = this.ghosts.length - 1; gi >= 0; gi--) {
      this.ghosts[gi].life -= dt;
      if (this.ghosts[gi].life <= 0) this.ghosts.splice(gi, 1);
    }
    if (this.arenaGlow) { this.arenaGlow.life -= dt; if (this.arenaGlow.life <= 0) this.arenaGlow = null; }
    if (this.impactLight) { this.impactLight.life -= dt; if (this.impactLight.life <= 0) this.impactLight = null; }
    if (this._banterCd > 0) this._banterCd = Math.max(0, this._banterCd - dt);
    if (this.timeStopT > 0) this.timeStopT = Math.max(0, this.timeStopT - dt);
    if (this.domainFx) {
      this.domainFx.t -= dt;
      if (this.domainFx.t <= 0) this.domainFx = null;
    }
    if (this.timeRewindFx) {
      this.timeRewindFx.t -= dt;
      if (this.timeRewindFx.t <= 0) this.timeRewindFx = null;
    }
    if (this.shadowScytheFx && this.shadowScytheFx.length) {
      for (var ssi = this.shadowScytheFx.length - 1; ssi >= 0; ssi--) {
        this.shadowScytheFx[ssi].life -= dt;
        if (this.shadowScytheFx[ssi].life <= 0) this.shadowScytheFx.splice(ssi, 1);
      }
    }
    if (this.speech) {
      var spBlocked = (this.bannerT > 0.05) || this.duoCutIn || this.cutIn || this.bossIntro || this.parryRing || this.timedRing || this.comicWords.length > 0;
      if (!spBlocked) {
        this.speech.life -= dt;
        if (this.speech.life <= 0) {
          this.speech = null;
          if (this.queuedSpeech) {
            var qsp = this.queuedSpeech;
            this.queuedSpeech = null;
            if (qsp.unit && qsp.unit.alive) this.spawnSpeech(qsp.unit, qsp.text, qsp.col, qsp.dur);
          }
        }
      }
    }
    for (var fi = this.fxShapes.length - 1; fi >= 0; fi--) {
      this.fxShapes[fi].life -= dt;
      if (this.fxShapes[fi].life <= 0) this.fxShapes.splice(fi, 1);
    }
    var allU = this.heroes.concat(this.enemies);
    for (var ui = 0; ui < allU.length; ui++) {
      if (allU[ui].koAnim > 0) allU[ui].koAnim = Math.max(0, allU[ui].koAnim - dt * 2.1);
    }
        for (var di = this.decals.length - 1; di >= 0; di--) {
      if (this.decals[di].permanent) continue;
      this.decals[di].life -= dt;
      if (this.decals[di].life <= 0) this.decals.splice(di, 1);
    }
    var timeFreezeK = (this.timeStopT > 0) ? 0.06 : 1.0;
    var enrSpd = ((this.enemies && this.enemies.some(function(e){ return e.alive && e.isBoss && e.enraged; })) ? 1.85 : 1.0) * timeFreezeK;
    for (var mi = 0; mi < this.motes.length; mi++) {
      var mt = this.motes[mi];
      mt.x += mt.vx * dt * enrSpd; mt.y += mt.vy * dt * enrSpd;
      if (mt.y < -8) { mt.y = this.h + 8; mt.x = Math.random() * this.w; }
      if (mt.y > this.h + 8) { mt.y = -8; mt.x = Math.random() * this.w; }
      if (mt.x < -8) mt.x = this.w + 8;
      if (mt.x > this.w + 8) mt.x = -8;
    }
    if (this.updateWeather) this.updateWeather(dt * enrSpd);
    this.heroes.concat(this.enemies).forEach(function(u) {
      if (u.recoilX) u.recoilX *= Math.exp(-12 * dt);
      if (Math.abs(u.recoilX) < 0.2) u.recoilX = 0;
    });
    for (var pi = this.projectiles.length - 1; pi >= 0; pi--) {
      var pr = this.projectiles[pi];
      pr.t += dt;
      var pf = Math.min(1, pr.t / pr.dur);
      if (pr.trail) { pr.trail.push({ x: pr.x, y: pr.y }); if (pr.trail.length > 6) pr.trail.shift(); }
      var pfe = pf * pf * (3 - 2 * pf); pr.x = pr.x0 + (pr.x1 - pr.x0) * pfe;
      pr.y = pr.y0 + (pr.y1 - pr.y0) * pf - Math.sin(pf * Math.PI) * pr.arc;
      if (Math.random() < 0.7 && this.particles.length < 75) {
        this.particles.push({ x: pr.x, y: pr.y, vx: (Math.random()-0.5)*35, vy: (Math.random()-0.5)*35, r: 3.2, col: pr.col, life: 0.18, max: 0.18 });
      }
      if (pf >= 1) this.projectiles.splice(pi, 1);
    }
    if (this.weaponTrails && this.weaponTrails.length) {
      for (var wti = this.weaponTrails.length - 1; wti >= 0; wti--) {
        this.weaponTrails[wti].life -= dt;
        if (this.weaponTrails[wti].life <= 0) this.weaponTrails.splice(wti, 1);
      }
    }
    for (var si = this.slashes.length - 1; si >= 0; si--) {
      this.slashes[si].life -= dt;
      if (this.slashes[si].life <= 0) this.slashes.splice(si, 1);
    }
    if (this.needles) {
      for (var ni = this.needles.length - 1; ni >= 0; ni--) {
        this.needles[ni].life -= dt;
        if (this.needles[ni].life <= 0) this.needles.splice(ni, 1);
      }
    }
    if (this.ddSpot) {
      this.ddSpot.life -= dt;
      if (this.ddSpot.life <= 0) this.ddSpot = null;
    }
    for (var bi = this.bolts.length - 1; bi >= 0; bi--) {
      this.bolts[bi].life -= dt;
      if (this.bolts[bi].life <= 0) this.bolts.splice(bi, 1);
    }
    if (this.shatterPieces && this.shatterPieces.length) {
      for (var spi = this.shatterPieces.length - 1; spi >= 0; spi--) {
        var sp = this.shatterPieces[spi];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 540 * dt;
        sp.rot += sp.vr * dt;
        if (sp.y >= sp.groundY) {
          sp.y = sp.groundY;
          if (!sp.bounced && Math.abs(sp.vy) > 70) {
            sp.bounced = true;
            sp.vy = -Math.abs(sp.vy) * 0.42;
            sp.vx *= 0.68;
            sp.vr *= 0.65;
            if (this.particles.length < 70) {
              this.particles.push({ x: sp.x, y: sp.groundY, vx: (Math.random() - 0.5) * 90, vy: -50 - Math.random() * 50, r: 2.6, col: sp.col, life: 0.26, max: 0.26 });
            }
          } else {
            sp.vy = 0;
            sp.vx *= Math.pow(0.08, dt);
            sp.vr *= Math.pow(0.08, dt);
          }
        }
        if (sp.life <= 0) this.shatterPieces.splice(spi, 1);
      }
    }
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (var j = this.rings.length - 1; j >= 0; j--) {
      this.rings[j].life -= dt;
      if (this.rings[j].life <= 0) this.rings.splice(j, 1);
    }
    for (var k = this.floats.length - 1; k >= 0; k--) {
      var f = this.floats[k];
      f.life -= dt;
      if (f.vy !== undefined) {
        f.x += (f.vx || 0) * dt;
        f.y += f.vy * dt;
        f.vy += (f.grav || 180) * dt;
        f.vx = (f.vx || 0) * Math.pow(0.28, dt);
      } else {
        var _fEase = Math.max(0.22, f.life / Math.max(0.01, f.max));
        f.y -= 48 * _fEase * dt;
      }
      if (f.life <= 0) this.floats.splice(k, 1);
    }
    if (this.eventBanner) {
      this.eventBanner.life -= dt;
      if (this.eventBanner.life <= 0) {
        if (this.eventQueue && this.eventQueue.length) {
          var nxtEv = this.eventQueue.shift();
          var qDur = this.eventQueue.length ? 0.44 : 0.58;
          this.eventBanner = { text: nxtEv.text, col: nxtEv.col, life: qDur, max: qDur };
        } else {
          this.eventBanner = null;
        }
      }
    }
    if (this.counterBanner) {
      this.counterBanner.life -= dt;
      if (this.counterBanner.life <= 0) this.counterBanner = null;
    }
    if (this.bossTotem) {
      this.bossTotem.t += dt;
      if (this.bossTotem.hitFlash > 0) { this.bossTotem.hitFlash *= Math.exp(-7.5 * dt); if (this.bossTotem.hitFlash < 0.01) this.bossTotem.hitFlash = 0; }
    }
    for (var m = this.comicWords.length - 1; m >= 0; m--) {
      var cw = this.comicWords[m];
      cw.life -= dt; cw.y -= 28 * Math.max(0.25, cw.life / Math.max(0.01, cw.max || 1.0)) * dt;
      if (cw.life <= 0) this.comicWords.splice(m, 1);
    }
    for (var b = this.bursts.length - 1; b >= 0; b--) {
      this.bursts[b].life -= dt;
      if (this.bursts[b].life <= 0) this.bursts.splice(b, 1);
    }
    // Cut-in Ultimate/Forge Banner
    if (this.cutIn) {
      this.cutIn.life -= dt;
      if (this.cutIn.life <= 0) this.cutIn = null;
    }
    if (this.duoCutIn) {
      this.duoCutIn.life -= dt;
      if (this.duoCutIn.life <= 0) {
        this.duoCutIn = null;
        if (this.queuedCutIn) {
          var qc = this.queuedCutIn; this.queuedCutIn = null;
          this.triggerCutIn(qc.asset, qc.text, qc.col, qc.side);
        }
      }
    }
    if (this.speedLinesT > 0) this.speedLinesT = Math.max(0, this.speedLinesT - dt);
    if (this.impactFlash > 0) { this.impactFlash *= Math.exp(-7.2 * dt); if (this.impactFlash < 0.01) this.impactFlash = 0; }
    for (var obI = this.orbs.length - 1; obI >= 0; obI--) {
      var oItem = this.orbs[obI];
      oItem.t += dt;
      oItem.life -= dt;
      if (oItem.life <= 0) this.orbs.splice(obI, 1);
    }
    if (this.armorSplinters && this.armorSplinters.length) {
      for (var spI = this.armorSplinters.length - 1; spI >= 0; spI--) {
        var sp = this.armorSplinters[spI];
        sp.t += dt;
        if (sp.state === 'falling') {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vy += 740 * dt;
          sp.rot += sp.vr * dt;
          if (sp.y >= sp.groundY) {
            sp.y = sp.groundY;
            sp.bounces++;
            if (sp.bounces === 1) {
              sp.vy = -125;
              sp.vx *= 0.32;
              sp.vr *= 0.45;
              this.spawnParticles(sp.x, sp.y + 6, sp.col, 8);
            } else {
              sp.vy = 0; sp.vx = 0; sp.vr = 0;
              sp.rot = -0.18;
              sp.state = 'ground';
              sp.t = 0;
              this.spawnRing(sp.x, sp.y + 4, sp.col, 8, 38);
            }
          }
        } else if (sp.state === 'ground') {
          sp.life -= dt;
          if (sp.life <= 0) this.armorSplinters.splice(spI, 1);
        } else if (sp.state === 'flying') {
          sp.flyT += dt;
          var fp = Math.min(1, sp.flyT / Math.max(0.05, sp.flyDur || 0.26));
          var fe = 1 - Math.pow(1 - fp, 2);
          var txF = (sp.target && sp.target.alive) ? sp.target.x : sp.tx;
          var tyF = (sp.target && sp.target.alive) ? (sp.target.y - 52) : sp.ty;
          sp.x = sp.startX + (txF - sp.startX) * fe;
          sp.y = sp.startY + (tyF - sp.startY) * fe - Math.sin(fp * Math.PI) * 58;
          sp.rot += 24 * dt;
          if (Math.random() < 0.72) this.spawnParticles(sp.x, sp.y, sp.col2, 2);
          if (fp >= 1) {
            this.armorSplinters.splice(spI, 1);
            if (this.resolveArmorSplinterImpact) this.resolveArmorSplinterImpact(sp);
          }
        }
      }
    }
    for (var sh = this.shards.length - 1; sh >= 0; sh--) {
      var sd = this.shards[sh];
      sd.life -= dt;
      sd.x += sd.vx * dt;
      sd.y += sd.vy * dt;
      sd.vy += 460 * dt;
      if (sd.groundY && sd.y > sd.groundY) {
        sd.y = sd.groundY;
        sd.vy = -Math.abs(sd.vy) * 0.42;
        sd.vx *= 0.72;
        sd.vr *= 0.65;
      }
      sd.rot += sd.vr * dt;
      if (sd.life <= 0) this.shards.splice(sh, 1);
    }
  },

  renderCombatVfx(ctx, w, h) {
    var self = this;
    // v5.0 Volumetric Additive Shockwave Rings
    this.rings.forEach(function(r) {
      var p = 1 - r.life / Math.max(0.01, r.max);
      var rad = r.r0 + (r.r1 - r.r0) * p;
      var swSheet = self.imgs && self.imgs.anim_shockwave_ring;
      if (swSheet && swSheet.complete && swSheet.naturalWidth > 0) {
        var fi = Math.min(7, Math.floor(p * 7.8));
        var scw = swSheet.naturalWidth * 0.25, sch = swSheet.naturalHeight * 0.5;
        var sz = Math.max(48, rad * 2.35);
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(p * 0.85);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, (1 - p * 0.72) * 0.96);
        ctx.drawImage(swSheet, (fi & 3) * scw, (fi >> 2) * sch, scw, sch, -sz * 0.5, -sz * 0.5, sz, sz);
        ctx.restore();
        return;
      }
      var vat4 = self.imgs && self.imgs.vfx_atlas_4x4;
      if (vat4 && vat4.complete && vat4.naturalWidth > 0) {
        var rRow = self.vfxCellForColor(r.col);
        self.drawVfxCell16(ctx, rRow, 2, r.x, r.y, rad * 2.45, p * 1.15, (1 - p) * 0.92, 1);
      }
    });

    // v16.7: Painted Luminous Weapon-Ribbon Dash Trails!
    if (this.weaponTrails && this.weaponTrails.length) {
      this.weaponTrails.forEach(function(tr) {
        if (!tr.pts || tr.pts.length < 2) return;
        var tf = Math.max(0, tr.life / Math.max(0.01, tr.max));
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.globalCompositeOperation = 'lighter';
        for (var pi = 1; pi < tr.pts.length; pi++) {
          var segK = pi / tr.pts.length;
          ctx.strokeStyle = tr.col || '#ffd84a';
          ctx.globalAlpha = tf * segK * 0.72;
          ctx.lineWidth = 3 + segK * 15;
          ctx.beginPath();
          ctx.moveTo(tr.pts[pi - 1].x, tr.pts[pi - 1].y);
          ctx.lineTo(tr.pts[pi].x, tr.pts[pi].y);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = tf * segK * 0.85;
          ctx.lineWidth = 1.2 + segK * 4.5;
          ctx.beginPath();
          ctx.moveTo(tr.pts[pi - 1].x, tr.pts[pi - 1].y);
          ctx.lineTo(tr.pts[pi].x, tr.pts[pi].y);
          ctx.stroke();
        }
        ctx.restore();
      });
    }

    // v18.1.2 Hades-Style 100% Painted .webp Smear-Arc Slashes (Zero flat vector crescents!)
    this.slashes.forEach(function(sl) {
      var p = 1 - sl.life / sl.max;
      var snap = p < 0.16 ? (0.72 + (p / 0.16) * 0.34) : (1.06 + (p - 0.16) * 0.24);
      var al = Math.max(0, p < 0.22 ? 1.0 : (1 - (p - 0.22) / 0.78));
      var slCell = self.vfxCellForColor(sl.col);
      var sz = sl.r * 2.75 * snap;
      var vat4 = self.imgs && self.imgs.vfx_atlas_4x4;
      if (vat4 && vat4.complete && vat4.naturalWidth > 0) {
        var cw = vat4.naturalWidth / 4, ch = vat4.naturalHeight / 4;
        ctx.save();
        ctx.translate(sl.x, sl.y);
        ctx.scale(sl.dir || 1, 1);
        ctx.rotate((sl.rot || 0) + p * 0.34);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = al * 0.96;
        ctx.drawImage(vat4, cw, (slCell & 3) * ch, cw, ch, -sz * 0.5, -sz * 0.5, sz, sz);
        // Tight razor-thin white-hot core highlight on leading edge (first 55% of swing)
        if (p < 0.55) {
          var wAl = (1 - p / 0.55) * 0.85;
          ctx.globalAlpha = wAl;
          ctx.strokeStyle = '#fff9e6';
          ctx.lineWidth = Math.max(1.2, 2.8 * (1 - p));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-sz * 0.08, 0, sz * 0.34, -1.05 + p * 0.4, 0.85 + p * 0.2);
          ctx.stroke();
        }
        if (sl.cross) {
          ctx.rotate(-1.35);
          ctx.globalAlpha = al * 0.92;
          var sz2 = sz * 0.92;
          ctx.drawImage(vat4, cw, 2 * ch, cw, ch, -sz2 * 0.5, -sz2 * 0.5, sz2, sz2);
          ctx.drawImage(vat4, 0, 2 * ch, cw, ch, -sz2 * 0.44, -sz2 * 0.44, sz2 * 0.88, sz2 * 0.88);
        }
        ctx.restore();
      } else {
        self.drawVfxCell16(ctx, slCell, 1, sl.x, sl.y, sz, (sl.rot || 0) + p * 0.34, al * 0.95, 1);
      }
    });

    // v18.1.2 Painted .webp Elemental Impact Flare (replaces flat geometric white diamond/square!)
    if (this.needles && this.needles.length) {
      this.needles.forEach(function(nd) {
        var np = 1 - nd.life / nd.max;
        var env = np < 0.18 ? (np / 0.18) : Math.max(0, 1 - (np - 0.18) / 0.82);
        var nRow = self.vfxCellForColor(nd.col);
        var nSz = (72 + np * 48) * (nd.sc || 1);
        self.drawVfxCell16(ctx, nRow, 0, nd.x, nd.y, nSz, (nd.ang || 0) + np * 0.65, env * 0.92, 1);
        if (np < 0.48) {
          self.drawVfxCell16(ctx, 2, 0, nd.x, nd.y, nSz * 0.66, -(nd.ang || 0), (1 - np / 0.48) * 0.78, 1);
        }
      });
    }

    // v18.1.2 100% Painted .webp Elemental VFX (Zero primitive triangles, circles or fillRects!)
    this.fxShapes.forEach(function(fx) {
      var p = 1 - fx.life / fx.max;
      var env = p < 0.14 ? (p / 0.14) : (p < 0.68 ? 1.0 : Math.max(0, (1 - p) / 0.32));
      if (fx.kind === 'ice_spikes') {
        self.drawVfxCell16(ctx, 1, 2, fx.x, fx.y + 2, 108 + p * 46, p * 0.85, env * 0.88, 0.42);
        self.drawVfxCell16(ctx, 1, 0, fx.x, fx.y - 24, 96 + p * 44, p * 0.42, env * 0.96, 1.0);
      } else if (fx.kind === 'void_vortex') {
        self.drawVfxCell16(ctx, 3, 2, fx.x, fx.y, 126 * (0.82 + p * 0.36), p * 5.4, env * 0.96, 1.0);
        self.drawVfxCell16(ctx, 3, 0, fx.x, fx.y, 88 + p * 40, -p * 2.6, env * 0.78, 1.0);
      } else if (fx.kind === 'holy_pillar') {
        self.drawVfxCell16(ctx, 2, 2, fx.x, fx.y + 4, 118 + p * 36, p * 1.1, env * 0.92, 0.38);
        self.drawVfxCell16(ctx, 2, 3, fx.x, fx.y - 52, 142 + p * 34, 0, env * 0.98, 1.28);
      } else if (fx.kind === 'blink_cross') {
        // 1. v20.0.7 Painted WebP Backstab Blink X-Cross Slash (vfx_blink_cross.webp, normal alpha to preserve obsidian shadow wisps!)
        var bcImg = self.imgs && self.imgs.vfx_blink_cross;
        var bCol = fx.col || '#ff385c';
        var popSc = p < 0.16 ? (0.45 + (p / 0.16) * 0.72) : (1.17 - (p - 0.16) * 0.16);
        var bSz = 168 * popSc;
        ctx.save();
        ctx.translate(fx.x, fx.y);
        var bSt = self.getGlowStamp('#fff6d6', bCol);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = env * 0.72;
        ctx.drawImage(bSt, -bSz * 0.52, -bSz * 0.52, bSz * 1.04, bSz * 1.04);
        ctx.restore();
        if (bcImg && bcImg.complete && bcImg.naturalWidth > 0) {
          ctx.globalAlpha = env;
          ctx.rotate((fx.dir || 1) * (p * 0.12 - 0.06));
          ctx.drawImage(bcImg, -bSz * 0.5, -bSz * 0.5, bSz, bSz);
        } else {
          ctx.strokeStyle = bCol; ctx.lineWidth = 6; ctx.globalAlpha = env;
          ctx.beginPath(); ctx.moveTo(-54, -54); ctx.lineTo(54, 54); ctx.moveTo(54, -54); ctx.lineTo(-54, 54); ctx.stroke();
        }
        ctx.restore();
        self.drawVfxCell16(ctx, 3, 0, fx.x, fx.y, 92 + p * 36, p * 2.1, env * 0.84, 1.0);
      } else if (fx.kind === 'ice_pillars') {
        // 2. v20.0.7 Painted WebP Glacial Ice Pillars Eruption (vfx_ice_pillars.webp, ground-anchored spring pop!)
        var ipImg = self.imgs && self.imgs.vfx_ice_pillars;
        var spPop = p < 0.22 ? (0.18 + (1 - Math.pow(1 - p / 0.22, 2.6)) * 0.92) : (p < 0.36 ? (1.10 - ((p - 0.22) / 0.14) * 0.10) : 1.0);
        self.drawVfxCell16(ctx, 1, 2, fx.x, fx.y + 4, 126 + p * 44, p * 0.7, env * 0.82, 0.36);
        if (ipImg && ipImg.complete && ipImg.naturalWidth > 0) {
          var ipW = 158;
          var ipH = 158 * spPop;
          ctx.save();
          ctx.translate(fx.x, fx.y + 14);
          ctx.globalAlpha = env;
          ctx.drawImage(ipImg, -ipW * 0.5, -ipH, ipW, ipH);
          ctx.restore();
        } else {
          self.drawVfxCell16(ctx, 1, 0, fx.x, fx.y - 36, 110, 0, env, 1.0);
        }
        if (p > 0.30) {
          self.drawVfxCell16(ctx, 1, 0, fx.x, fx.y - 48, 86 + p * 42, p * 1.4, env * 0.88, 1.0);
        }
      } else if (fx.kind === 'chain_pull') {
        // 3. v20.0.7 100% Painted WebP Molten Chain Strip + Shackle Lock (vfx_chain_strip.webp + vfx_chain_shackle.webp!)
        var csImg = self.imgs && self.imgs.vfx_chain_strip;
        var shImg = self.imgs && self.imgs.vfx_chain_shackle;
        var cx0 = (fx.x0 !== undefined) ? fx.x0 : (fx.x - 180);
        var cy0 = (fx.y0 !== undefined) ? fx.y0 : fx.y;
        var ext = p < 0.34 ? Math.min(1, p / 0.34) : 1.0;
        var curX = cx0 + (fx.x - cx0) * ext;
        var curY = cy0 + (fx.y - cy0) * ext;
        var dxC = curX - cx0, dyC = curY - cy0;
        var distC = Math.max(16, Math.sqrt(dxC * dxC + dyC * dyC));
        var angC = Math.atan2(dyC, dxC);
        ctx.save();
        ctx.globalAlpha = env;
        if (csImg && csImg.complete && csImg.naturalWidth > 0) {
          var chH = 30;
          var segW = Math.max(88, Math.round(chH * (csImg.naturalWidth / Math.max(1, csImg.naturalHeight))));
          ctx.save();
          ctx.translate(cx0, cy0);
          ctx.rotate(angC);
          // Tile cleanly along exact taut length from Vulcan's hand to enemy!
          var drawn = 0;
          while (drawn < distC - 2) {
            var rem = distC - drawn;
            var drawW = Math.min(segW, rem);
            var srcW = csImg.naturalWidth * (drawW / segW);
            var whipY = (p < 0.42) ? Math.sin((drawn / Math.max(1, distC)) * Math.PI) * Math.sin(p * 18) * 8 * (1 - p) : 0;
            ctx.drawImage(csImg, 0, 0, srcW, csImg.naturalHeight, drawn, -chH * 0.5 + whipY, drawW, chH);
            drawn += segW - 4;
          }
          ctx.restore();
        } else {
          ctx.strokeStyle = '#ff7b1c'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(curX, curY); ctx.stroke();
        }
        if (ext >= 0.85 && shImg && shImg.complete && shImg.naturalWidth > 0) {
          var shP = Math.min(1, (p - 0.28) / 0.16);
          var shSc = 0.72 + (1 - Math.pow(1 - Math.max(0, shP), 2.4)) * 0.34;
          var shSz = 138 * shSc;
          ctx.save();
          ctx.translate(fx.x, fx.y);
          ctx.rotate((fx.dir || 1) * (0.28 * (1 - Math.max(0, shP))));
          ctx.drawImage(shImg, -shSz * 0.5, -shSz * 0.5, shSz, shSz);
          ctx.restore();
        }
        ctx.restore();
        var chSt = self.getGlowStamp('#fff2b8', '#ff6e1c');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = env * 0.62;
        ctx.drawImage(chSt, curX - 40, curY - 40, 80, 80);
        ctx.restore();
      } else if (fx.kind === 'blade_rain') {
        // 4. v20.0.7 7 Staggered Plunging Painted Spirit Blades (vfx_spirit_blade.webp!)
        var sbImg = self.imgs && (self.imgs[fx.bladeKey || 'vfx_spirit_blade'] || self.imgs.vfx_spirit_blade);
        var brCol = fx.col || '#d878ff';
        var bDir = fx.dir || 1;
        ctx.save();
        for (var bi = 0; bi < 7; bi++) {
          var bDelay = bi * 0.058;
          var bp = (p - bDelay) / 0.44;
          if (bp < 0 || bp > 1.18) continue;
          var bCl = Math.min(1, bp);
          var spreadX = (bi - 3) * 28;
          var spreadY = ((bi % 3) - 1) * 15;
          var endX = fx.x + spreadX;
          var endY = fx.y + spreadY + 8;
          var stX = endX - bDir * 135;
          var stY = endY - 210;
          var bx = stX + (endX - stX) * bCl;
          var by = stY + (endY - stY) * bCl;
          var bAng = Math.atan2(endY - stY, endX - stX);
          var bAlpha = bp <= 1 ? Math.min(1, bp * 4.5) : Math.max(0, 1 - (bp - 1) / 0.18);
          ctx.save();
          ctx.globalAlpha = bAlpha * env;
          ctx.translate(bx, by);
          ctx.rotate(bAng);
          if (sbImg && sbImg.complete && sbImg.naturalWidth > 0) {
            var bwS = 104 + (bi % 2) * 14;
            var bhS = Math.round(bwS * (sbImg.naturalHeight / Math.max(1, sbImg.naturalWidth)));
            ctx.drawImage(sbImg, -bwS * 0.72, -bhS * 0.5, bwS, bhS);
          } else {
            ctx.fillStyle = brCol;
            ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-14, -5); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fill();
          }
          ctx.restore();
          if (bp >= 0.86 && bp <= 1.16) {
            self.drawVfxCell16(ctx, 3, 0, endX, endY, 62, bAng, (1.16 - bp) * 3.2, 1.0);
          }
        }
        ctx.restore();
      } else if (fx.kind === 'orbital_rift') {
        // 5. v20.0.7 Painted Vertical Beam + 3 Real 3D-Perspective Counter-Spinning Astrolabe Rings (vfx_orbital_beam + vfx_astrolabe_ring!)
        var obImg = self.imgs && self.imgs.vfx_orbital_beam;
        var arImg = self.imgs && self.imgs.vfx_astrolabe_ring;
        var orCol = fx.col || '#4cf4ff';
        var slamY = p < 0.22 ? Math.min(1, p / 0.22) : 1.0;
        var pulseW = p < 0.72 ? (1.0 + Math.sin(p * 34) * 0.05) : Math.max(0.18, 1.0 - (p - 0.72) / 0.28);
        ctx.save();
        var orSt = self.getGlowStamp('#ffffff', orCol);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = env * 0.82;
        ctx.drawImage(orSt, fx.x - 102, fx.y - 38, 204, 88);
        ctx.restore();
        if (obImg && obImg.complete && obImg.naturalWidth > 0) {
          var obW = 192 * pulseW;
          var obH = Math.max(210, fx.y + 32) * slamY;
          ctx.save();
          ctx.globalAlpha = env;
          ctx.drawImage(obImg, fx.x - obW * 0.5, fx.y + 24 - obH, obW, obH);
          ctx.restore();
        }
        if (arImg && arImg.complete && arImg.naturalWidth > 0) {
          // 3 real 3D-foreshortened spinning forged-gold astrolabe rings descending down the beam!
          for (var ri = 0; ri < 3; ri++) {
            var ry = fx.y - (ri * 56 + (1 - p) * 68);
            if (ry < 14) continue;
            var rSz = (116 + ri * 26) * (0.92 + pulseW * 0.10);
            var spinDir = (ri % 2 === 0) ? 1 : -1;
            ctx.save();
            ctx.translate(fx.x, ry);
            ctx.scale(1, 0.28);
            ctx.rotate(spinDir * (p * 5.6 + ri * 1.1));
            ctx.globalAlpha = env * 0.96;
            ctx.drawImage(arImg, -rSz * 0.5, -rSz * 0.5, rSz, rSz);
            ctx.restore();
          }
        }
        ctx.restore();
        self.drawVfxCell16(ctx, 3, 2, fx.x, fx.y + 4, 132 + p * 44, p * 4.2, env * 0.88, 0.36);
      } else if (fx.kind === 'elemental_vortex') {
        // 6. v20.0.7 Aurelion Apex Painted 4-Element Supernova Vortex (vfx_elemental_vortex.webp — spins, contracts & detonates!)
        var evImg = self.imgs && self.imgs.vfx_elemental_vortex;
        var vSc = p < 0.58 ? (1.28 - (p / 0.58) * 0.52) : (0.76 + ((p - 0.58) / 0.42) * 0.78);
        var vSz = 194 * vSc;
        ctx.save();
        ctx.translate(fx.x, fx.y);
        if (evImg && evImg.complete && evImg.naturalWidth > 0) {
          ctx.save();
          ctx.rotate(p * 6.8);
          ctx.globalAlpha = env;
          ctx.drawImage(evImg, -vSz * 0.5, -vSz * 0.5, vSz, vSz);
          ctx.restore();
        }
        var vSt = self.getGlowStamp('#fffbe0', p >= 0.54 ? '#ffd84a' : '#46ffbe');
        var vGlowR = p >= 0.54 ? (82 + (p - 0.54) * 168) : (52 + p * 36);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = env * (p >= 0.54 ? 0.95 : 0.58);
        ctx.drawImage(vSt, -vGlowR, -vGlowR, vGlowR * 2, vGlowR * 2);
        ctx.restore();
        self.drawVfxCell16(ctx, 2, 0, fx.x, fx.y, 118 + p * 64, -p * 3.8, env * 0.86, 1.0);
      } else if (fx.kind === 'quake_shatter') {
        // 7. v20.0.10 Painted WebP Tectonic Quake Shatter (vfx_quake_shatter.webp!)
        var qsImg = self.imgs && self.imgs.vfx_quake_shatter;
        var qPop = p < 0.20 ? (0.22 + (1 - Math.pow(1 - p / 0.20, 2.5)) * 0.90) : (p < 0.34 ? (1.12 - ((p - 0.20) / 0.14) * 0.12) : 1.0);
        self.drawVfxCell16(ctx, 0, 2, fx.x, fx.y + 4, 128 + p * 46, p * 0.65, env * 0.80, 0.36);
        if (qsImg && qsImg.complete && qsImg.naturalWidth > 0) {
          var qsW = 164;
          var qsH = 164 * qPop;
          ctx.save();
          ctx.translate(fx.x, fx.y + 14);
          ctx.globalAlpha = env;
          ctx.drawImage(qsImg, -qsW * 0.5, -qsH, qsW, qsH);
          ctx.restore();
        }
      } else if (fx.kind === 'meteor_impact') {
        // 8. v20.0.10 Painted WebP Volcanic Meteor Impact Detonation (vfx_meteor_impact.webp!)
        var miImg = self.imgs && self.imgs.vfx_meteor_impact;
        var mPop = p < 0.18 ? (0.35 + (1 - Math.pow(1 - p / 0.18, 2.4)) * 0.85) : (1.20 - (p - 0.18) * 0.18);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var mSt = self.getGlowStamp('#fff6cc', '#ff5c1c');
        ctx.globalAlpha = env * 0.78;
        ctx.drawImage(mSt, fx.x - 102, fx.y - 102, 204, 204);
        ctx.restore();
        if (miImg && miImg.complete && miImg.naturalWidth > 0) {
          var miW = 176 * mPop;
          var miH = 176 * mPop;
          ctx.save();
          ctx.translate(fx.x, fx.y + 16);
          ctx.globalAlpha = env;
          ctx.drawImage(miImg, -miW * 0.5, -miH * 0.92, miW, miH);
          ctx.restore();
        }
      } else {
        // flame_cone / molten eruption
        self.drawVfxCell16(ctx, 0, 2, fx.x, fx.y + 4, 114 + p * 52, p * 0.9, env * 0.90, 0.40);
        self.drawVfxCell16(ctx, 0, 3, fx.x, fx.y - 38, 124 + p * 44, 0, env * 0.98, 1.12);
      }
    });

        // Ranged Projectiles & Sky Meteors
    this.projectiles.forEach(function(pr) {
      if (pr.trail && pr.trail.length >= 2) {
        ctx.save();
        for (var ti = 1; ti < pr.trail.length; ti++) {
          var tf = ti / pr.trail.length;
          ctx.strokeStyle = pr.col;
          ctx.globalAlpha = tf * 0.55;
          ctx.lineWidth = 2 + tf * 8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pr.trail[ti - 1].x, pr.trail[ti - 1].y);
          ctx.lineTo(pr.trail[ti].x, pr.trail[ti].y);
          ctx.stroke();
        }
        ctx.restore();
      }
      var pvx = pr.x1 - pr.x0;
      var pvy = (pr.y1 - pr.y0) - Math.cos(Math.min(1, pr.t / Math.max(0.01, pr.dur)) * Math.PI) * (pr.arc || 0) * Math.PI;
      var ang = Math.atan2(pvy, pvx);
      var projKeyMap = {
        meteor: 'proj_meteor', fireball: 'proj_fireball', frostbolt: 'proj_frostbolt',
        blizzard: 'proj_frostbolt', voidorb: 'proj_voidorb', voidwave: 'proj_voidorb',
        flask: 'proj_flask', spear: 'proj_spear', bomb: 'proj_bomb',
        chain: 'proj_chain', drone: 'proj_drone', crescent: 'proj_crescent', aurora_arrow: 'proj_aurora_arrow'
      };
      var pImgKey = projKeyMap[pr.kind] || null;
      var pImg = pImgKey && self.imgs ? self.imgs[pImgKey] : null;
      var ptSheet = self.imgs && self.imgs.anim_proj_trail;
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      if (ptSheet && ptSheet.complete && ptSheet.naturalWidth > 0) {
        var ptF = 2 + (Math.floor(self.t * 18) % 5); // frames 2..6: steady full comet wake!
        var ptCw = ptSheet.naturalWidth * 0.25, ptCh = ptSheet.naturalHeight * 0.5;
        var ptW = (pr.kind === 'meteor') ? 116 : 86;
        var ptH = (pr.kind === 'meteor') ? 64 : 46;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.86;
        ctx.drawImage(ptSheet, (ptF & 3) * ptCw, (ptF >> 2) * ptCh, ptCw, ptCh, -ptW * 0.72, -ptH * 0.5, ptW, ptH);
        ctx.restore();
      }
      if (pImg && pImg.complete && pImg.naturalWidth > 0) {
        var pH = (pr.kind === 'meteor') ? 68 : (pr.kind === 'spear' ? 46 : 54);
        var pW = Math.round(pH * (pImg.naturalWidth / Math.max(1, pImg.naturalHeight)));
        ctx.drawImage(pImg, -pW * 0.62, -pH * 0.5, pW, pH);
      } else if (pr.kind === 'spear') {
        ctx.fillStyle = '#080412';
        ctx.fillRect(-22, -4, 42, 8);
        ctx.fillStyle = pr.col;
        ctx.fillRect(-20, -2.5, 36, 5);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(10, -6); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill();
      } else if (pr.kind === 'meteor') {
        ctx.fillStyle = 'rgba(255,110,38,0.45)';
        ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(0, -14); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#080412';
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pr.col;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe84d';
        ctx.beginPath(); ctx.arc(3, -2, 6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#080412';
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pr.col;
        ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(2, -2, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      var prCell = pr.kind === 'meteor' ? 0 : self.vfxCellForColor(pr.col);
      self.drawVfxCell(ctx, prCell, pr.x, pr.y, pr.kind === 'meteor' ? 76 : (pr.kind === 'spear' ? 54 : 58), self.t * 9 + ang, 0.92, 1);
    });

    // v18.1.2 High-Voltage Painted Lightning Strike & Arc (uses painted .webp Lightning Pillar col=3!)
    this.bolts.forEach(function(bt) {
      var a0 = Math.max(0, bt.life / Math.max(0.01, bt.max));
      var pts = bt.pts || [];
      if (pts.length >= 2) {
        var p0 = pts[0], p1 = pts[pts.length - 1];
        var dx = p1.x - p0.x, dy = p1.y - p0.y;
        var len = Math.max(36, Math.hypot(dx, dy));
        var ang = Math.atan2(dy, dx);
        var bSheet = self.imgs && self.imgs.anim_lightning_beam;
        if (bSheet && bSheet.complete && bSheet.naturalWidth > 0) {
          var fi = Math.min(7, Math.floor((1 - a0) * 7.8));
          var bcw = bSheet.naturalWidth * 0.25, bch = bSheet.naturalHeight * 0.5;
          ctx.save();
          ctx.translate((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5);
          ctx.rotate(ang);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(1, a0 * 1.05);
          ctx.drawImage(bSheet, (fi & 3) * bcw, (fi >> 2) * bch, bcw, bch, -len * 0.55, -36, len * 1.10, 72);
          ctx.restore();
          return;
        }
      }
      var bCell = self.vfxCellForColor(bt.col);
      if (pts.length >= 2) {
        var mid = pts[Math.floor(pts.length * 0.5)];
        self.drawVfxCell16(ctx, bCell, 3, mid.x, mid.y - 24, 96, 0, a0 * 0.9, 1.35);
      }
    });

    // v3.2 Comic Spark Streaks & Glowing Ember Diamonds
    this.particles.forEach(function(p) {
      var a = Math.max(0, p.life / p.max);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      var ang = Math.atan2(p.vy || 0, p.vx || 1);
      ctx.rotate(ang);
      var len = p.r * 2.2;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.moveTo(len, 0); ctx.lineTo(0, p.r * 0.65); ctx.lineTo(-len * 0.8, 0); ctx.lineTo(0, -p.r * 0.65);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = a * 0.72;
      ctx.beginPath(); ctx.arc(len * 0.25, 0, p.r * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Neon Comic QTE Critical Bullseye Ring!
    if (this.phase === 'timed_ring' && this.timedRing) {
      var tr = this.timedRing;
      var pr = tr.t / tr.dur;
      var curR = Math.max(14, 74 * (1 - pr * 0.80));
      var inSweet = (pr >= 0.45 && pr <= 0.88);
      ctx.save();
      // Dim arena slightly for dramatic focus
      ctx.fillStyle = 'rgba(8, 3, 20, 0.36)';
      ctx.fillRect(0, 0, w, h);
      // Target golden sweet-spot band
      ctx.fillStyle = inSweet ? 'rgba(68, 235, 38, 0.24)' : 'rgba(255, 216, 38, 0.16)';
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#080412'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 28, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = inSweet ? '#44eb26' : '#ffd826'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 28, 0, Math.PI * 2); ctx.stroke();
      // Rotating crosshair ticks
      for (var qt = 0; qt < 4; qt++) {
        var qa = this.t * 4.5 + qt * Math.PI * 0.5;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tr.x + Math.cos(qa) * 20, tr.y + Math.sin(qa) * 20);
        ctx.lineTo(tr.x + Math.cos(qa) * 36, tr.y + Math.sin(qa) * 36);
        ctx.stroke();
      }
      // Contracting neon strike ring
      ctx.strokeStyle = '#080412'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, curR, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = inSweet ? '#6dff9e' : '#24d8ff'; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.arc(tr.x, tr.y, curR, 0, Math.PI * 2); ctx.stroke();
      // Forged Obsidian-Gold QTE Callout Pill
      self.roundRect(ctx, tr.x - 66, tr.y - 64, 132, 22, 6);
      ctx.fillStyle = inSweet ? 'rgba(18, 54, 24, 0.94)' : 'rgba(18, 11, 8, 0.94)';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = inSweet ? '#6dff9e' : '#e0a944';
      ctx.stroke();
      ctx.font = '900 10.5px "FCSerif", Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = inSweet ? '#d8ffe2' : '#ffedc2';
      ctx.fillText(inSweet ? 'УДАР СЕЙЧАС! +25%' : 'ТАПНИ В КРУГ!', tr.x, tr.y - 53);
      ctx.restore();
    }

    // v18.8.0: 8-Frame One-Shot Animated Art Bursts (Reactions, Parry Clash, Boss Enrage Eruption!)
    if (this.animBursts && this.animBursts.length) {
      for (var abj = 0; abj < this.animBursts.length; abj++) {
        var ab = this.animBursts[abj];
        var abIm = self.imgs && self.imgs[ab.key];
        if (!abIm || !abIm.complete || !abIm.naturalWidth) continue;
        var p = Math.max(0, Math.min(0.999, 1 - ab.life / Math.max(0.01, ab.max)));
        var rawF = p * 7.6;
        var f0 = Math.min(7, Math.floor(rawF));
        var f1 = Math.min(7, f0 + 1);
        var frac = rawF - f0;
        var cwA = abIm.naturalWidth * 0.25, chA = abIm.naturalHeight * 0.5;
        var scA = 0.88 + p * 0.22;
        var dwA = ab.size * scA, dhA = ab.size * scA;
        var fadeOut = p > 0.80 ? Math.max(0, (1 - p) / 0.20) : 1.0;
        var aBase = Math.max(0, Math.min(1, (ab.alpha || 1) * fadeOut));
        ctx.save();
        ctx.translate(ab.x, ab.y);
        if (ab.rot) ctx.rotate(ab.rot);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = aBase * (1 - frac * 0.42);
        ctx.drawImage(abIm, (f0 & 3) * cwA, (f0 >> 2) * chA, cwA, chA, -dwA * 0.5, -dhA * 0.5, dwA, dhA);
        if (f1 !== f0 && frac > 0.06) {
          ctx.globalAlpha = aBase * frac * 0.65;
          ctx.drawImage(abIm, (f1 & 3) * cwA, (f1 >> 2) * chA, cwA, chA, -dwA * 0.5, -dhA * 0.5, dwA, dhA);
        }
        ctx.restore();
      }
    }

    // Comic Impact Starbursts
    this.bursts.forEach(function(b) {
      var p = 1 - b.life / b.max;
      var sc = 0.65 + p * 0.72;
      var bAl = Math.max(0, 1 - p);
      var bCell = self.vfxCellForColor(b.col);
      if (!self.drawVfxCell(ctx, bCell, b.x, b.y, b.r * 3.1 * sc, b.rot + p * 1.1, bAl * 0.96, 1)) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.globalAlpha = bAl;
        ctx.fillStyle = b.col;
        ctx.beginPath(); ctx.arc(0, 0, b.r * sc, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // v19.5.0: Removed flat vector black shock-circle (4x2 anim_shockwave_ring handles impact shockwaves cleanly!)
    });

    // v3.0.0 VFX Art Pack: painterly slash arcs, radial bursts, reaction sigils & part-break cracks
    if (this.drawVfxSprites) this.drawVfxSprites(ctx);
    if (this.renderAtmosphereDepth) this.renderAtmosphereDepth(ctx, w, h);

    // v18.5.13 Forged Metallic Splinters & Velocity-Aligned Molten Sparks (replaces cartoonish blocks)
    this.shards.forEach(function(sd) {
      var aSh = Math.max(0, Math.min(1, (sd.life / sd.max) * 1.2));
      ctx.save();
      ctx.translate(sd.x, sd.y);
      if (sd.plate) {
        ctx.globalAlpha = aSh;
        ctx.rotate(sd.rot);
        ctx.fillStyle = '#241815';
        ctx.strokeStyle = '#d99a3c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-sd.sz * 0.9, -sd.sz * 0.25);
        ctx.lineTo(sd.sz * 0.75, -sd.sz * 0.45);
        ctx.lineTo(sd.sz * 0.95, sd.sz * 0.30);
        ctx.lineTo(-sd.sz * 0.45, sd.sz * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 228, 162, 0.55)';
        ctx.fillRect(-sd.sz * 0.5, -sd.sz * 0.28, sd.sz * 0.95, 1.4);
      } else {
        var spAng = Math.atan2(sd.vy || 0, sd.vx || 1);
        var slLen = Math.max(5.5, sd.sz * 2.1);
        ctx.rotate(spAng);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = aSh * 0.92;
        ctx.fillStyle = sd.col || '#ffaa38';
        ctx.beginPath();
        ctx.moveTo(slLen, 0);
        ctx.lineTo(0, sd.sz * 0.28);
        ctx.lineTo(-slLen * 0.75, 0);
        ctx.lineTo(0, -sd.sz * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff9df';
        ctx.globalAlpha = aSh;
        ctx.beginPath();
        ctx.ellipse(slLen * 0.18, 0, slLen * 0.36, sd.sz * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // Ambient Biome Motes (embers / snow / arcane wisps)
    this.motes.forEach(function(mt) {
      ctx.save();
      ctx.translate(mt.x, mt.y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = mt.a * 0.85;
      ctx.fillStyle = mt.col;
      var mr = mt.r * 1.45;
      ctx.beginPath();
      ctx.moveTo(0, -mr * 1.35); ctx.lineTo(mr, 0); ctx.lineTo(0, mr * 1.35); ctx.lineTo(-mr, 0);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = mt.a;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, Math.max(0.8, mt.r * 0.48), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // INTERACTIVE FORGE ORBS ON ARENA FLOOR (hidden during cinema/duo/phase2/finisher so zero photobombing!)
    var orbsHidden = Boolean(this.duoCutIn || this.bossIntro || this.phase === 'duo_cinematic' || this.phase === 'duo_eye_clash' || this.phase === 'boss_phase2' || this.phase === 'finisher' || this.phase === 'ended');
    if (!orbsHidden) this.orbs.forEach(function(ob) {
      var bob = Math.sin(ob.t * 5.2) * 5;
      var ox = ob.x, oy = ob.y + bob;
      var c = ob.cfg;
      ctx.save();
      ctx.fillStyle = 'rgba(8,4,18,0.52)';
      ctx.beginPath(); ctx.ellipse(ox, ob.y + 18, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
      if (!self.drawAnimSheet4x2(ctx, 'anim_orb_halo', ox, ob.y + 16, 68, 38, 10, ob.t, 0.90, true, ox * 0.04, 0)) {
        ctx.strokeStyle = c.col; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(ox, ob.y + 18, 24 + Math.sin(ob.t * 6) * 3, 8, 0, 0, Math.PI * 2); ctx.stroke();
      }

      var ogSt = self.getGlowStamp(c.col2, c.col);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.72;
      ctx.drawImage(ogSt, ox - 28, oy - 28, 56, 56);
      ctx.restore();
      if (self.drawAnimSheet4x2) {
        self.drawAnimSheet4x2(ctx, 'anim_orb_spin', ox, oy, 64, 64, 11, ob.t, 0.82, true, ox * 0.05, 0);
      }

      var orbImg = self.imgs && self.imgs['orb_' + ob.kind];
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(Math.sin(ob.t * 3) * 0.10);
      if (orbImg && orbImg.complete && orbImg.naturalWidth > 0) {
        var oSz = 46 + Math.sin(ob.t * 6) * 2.5;
        var oW = Math.round(oSz * (orbImg.naturalWidth / Math.max(1, orbImg.naturalHeight)));
        ctx.drawImage(orbImg, -oW * 0.5, -oSz * 0.5, oW, oSz);
      } else {
        ctx.fillStyle = c.col;
        ctx.strokeStyle = '#080412'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -17); ctx.lineTo(14, 0); ctx.lineTo(0, 17); ctx.lineTo(-14, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -9); ctx.lineTo(6, -1); ctx.lineTo(0, 4); ctx.lineTo(-5, -1);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      if (!ob.magnetizing) {
        self.roundRect(ctx, ox - 25, oy - 33, 50, 15, 7.5);
        ctx.fillStyle = c.col2; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#080412'; ctx.stroke();
        ctx.font = '900 9px "FCNarrow", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#080412';
        ctx.fillText('★ ТАП!', ox, oy - 25.2);
      }
      ctx.restore();
    });

    // v16.19 Step 10: Monster Hunter Breakable Boss Armor Splinters (Jagged Forged Shard + Tap Pill + Flying Counter-Throw!)
    if (!orbsHidden && this.armorSplinters && this.armorSplinters.length) {
      this.armorSplinters.forEach(function(sp) {
        var isFly = (sp.state === 'flying');
        var bob = (sp.state === 'ground') ? Math.sin(sp.t * 5.8) * 3.8 : 0;
        var sx = sp.x, sy = sp.y + bob;
        ctx.save();
        if (!isFly) {
          var grY = sp.groundY + 12;
          ctx.fillStyle = 'rgba(8,4,14,0.62)';
          ctx.beginPath(); ctx.ellipse(sx, grY, 24, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = sp.col;
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.ellipse(sx, grY, 26 + Math.sin(sp.t * 7) * 3.5, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = sp.col;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - (sx - sp.startX) * 0.28, sy + 18);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var sg = self.getGlowStamp(sp.col2, sp.col);
        ctx.globalAlpha = isFly ? 0.95 : (0.68 + Math.sin(sp.t * 6.5) * 0.18);
        var gr = isFly ? 38 : 31;
        ctx.drawImage(sg, sx - gr, sy - gr, gr * 2, gr * 2);
        ctx.restore();

        ctx.save();
        ctx.translate(sx, sy - (isFly ? 0 : 8));
        ctx.rotate(sp.rot);
        var scS = isFly ? 1.26 : 1.06;
        ctx.scale(scS, scS);
        var spArt = self.imgs && self.imgs.armor_splinter_art;
        if (spArt && spArt.complete && spArt.naturalWidth > 0) {
          var spSz = 54;
          ctx.drawImage(spArt, -spSz * 0.5, -spSz * 0.5, spSz, spSz);
        } else {
          ctx.beginPath();
          ctx.moveTo(-17, -4); ctx.lineTo(-8, -16); ctx.lineTo(12, -13);
          ctx.lineTo(19, 2); ctx.lineTo(7, 15); ctx.lineTo(-13, 12); ctx.closePath();
          ctx.fillStyle = sp.core || '#2b120c'; ctx.fill();
          ctx.lineWidth = 2.4; ctx.strokeStyle = sp.col2 || '#ffe066'; ctx.stroke();
        }
        ctx.restore();

        if (sp.state === 'ground' && !sp.magnetizing) {
          var bwS = 84, bhS = 16;
          self.roundRect(ctx, sx - bwS * 0.5, sy - 33, bwS, bhS, 8);
          ctx.fillStyle = '#190b08'; ctx.fill();
          ctx.lineWidth = 1.8; ctx.strokeStyle = sp.col2 || '#ffd84a'; ctx.stroke();
          ctx.font = '900 8.5px "FCNarrow", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = sp.col2 || '#ffe285';
          ctx.fillText('ОСКОЛОК • ТАП!', sx, sy - 24.8);
        }
        ctx.restore();
      });
    }

    // v9.1 Foreground Depth Framing (1.55x) — Edge-Biased Warm Embers + Silksong Dark Ash Flakes (zero center clutter!)
    var fgBg = (this.cfg && this.cfg.bg) || 'bg_lava';
    var rSpd = this.runSpeed || 0;
    var fgShift = (this.worldDist || 0) * w * 1.55;
    ctx.save();
    for (var fm = 0; fm < 10; fm++) {
      var spd = (fgBg === 'bg_cryo' ? 38 : 52) + (fm % 4) * 14;
      var rawX = fm * 137 + this.t * spd - fgShift + Math.sin(this.t * 1.9 + fm) * 18;
      var fx = ((rawX % (w + 60)) + (w + 60)) % (w + 60) - 30;
      var fy = ((fm * 79 + (fgBg === 'bg_cryo' ? this.t * (30 + (fm % 3) * 11) : -this.t * (42 + (fm % 3) * 15)) + 1600) % (h + 30)) - 15;
      // Softly attenuate particles crossing the dead center of combat so silhouettes stay crystal-clear
      var edgeDist = Math.abs((fx / Math.max(1, w)) - 0.5) * 2;
      var edgeK = (fy > h * 0.72) ? 1.0 : (0.34 + Math.min(1, edgeDist) * 0.66);
      var fRad = 3.0 + (fm % 4) * 1.6;
      var fCol = fgBg === 'bg_cryo' ? '#8ef6ff' : (fgBg === 'bg_void' ? '#df6bff' : (fm % 2 === 0 ? '#ff9824' : '#ffe066'));
      var fAl = (0.36 + (fm % 3) * 0.14) * edgeK * (0.74 + Math.sin(this.t * 4.8 + fm * 1.9) * 0.26);
      if (rSpd > 0.18) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fAl;
        var stLen = 14 + rSpd * 34 + (fm % 3) * 8;
        ctx.strokeStyle = fCol;
        ctx.lineWidth = 2.2 + (fm % 2);
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + stLen, fy); ctx.stroke();
      } else if (fm % 4 === 3 && fgBg !== 'bg_cryo') {
        // Silksong-style drifting dark charred ash flake framing the foreground depth
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = fAl * 0.78;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(this.t * 1.8 + fm);
        ctx.fillStyle = '#120806';
        ctx.beginPath();
        ctx.ellipse(0, 0, fRad * 1.35, fRad * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fAl;
        var fSt = this.getGlowStamp('#fffce0', fCol);
        var fR = fRad * 2.8;
        ctx.drawImage(fSt, fx - fR, fy - fR, fR * 2, fR * 2);
      }
    }
    ctx.restore();

    // Subtle Foreground Framing Silhouettes (1.55x) gliding cleanly along bottom rim during sprint!
    if (rSpd > 0.04) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.68, rSpd * 0.72);
      ctx.fillStyle = fgBg === 'bg_cryo' ? '#071422' : (fgBg === 'bg_void' ? '#0c0519' : '#100705');
      var rimCol = fgBg === 'bg_cryo' ? 'rgba(96,238,255,0.45)' : (fgBg === 'bg_void' ? 'rgba(204,112,255,0.45)' : 'rgba(255,148,54,0.42)');
      var fgSpan = w + 260;
      for (var fs = 0; fs < 5; fs++) {
        var sxFg = (((fs * (fgSpan / 5) - fgShift * 1.12) % fgSpan) + fgSpan) % fgSpan - 130;
        var swFg = 58 + (fs % 3) * 26;
        var shFg = 16 + (fs % 3) * 9;
        ctx.beginPath();
        ctx.moveTo(sxFg, h + 4);
        ctx.lineTo(sxFg + swFg * 0.22, h - shFg);
        ctx.lineTo(sxFg + swFg * 0.62, h - shFg * 0.78);
        ctx.lineTo(sxFg + swFg, h + 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sxFg + swFg * 0.22, h - shFg);
        ctx.lineTo(sxFg + swFg * 0.62, h - shFg * 0.78);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Cached Warm-Obsidian Cinema Corner Vignette (0 gradient allocs per frame!)
    var vKey = w + 'x' + h;
    if (!this._vignetteGrad || this._vignetteKey !== vKey) {
      var cvg = ctx.createRadialGradient(w * 0.5, h * 0.52, w * 0.34, w * 0.5, h * 0.52, w * 0.68);
      cvg.addColorStop(0, 'rgba(0,0,0,0)');
      cvg.addColorStop(1, 'rgba(10,5,4,0.44)');
      this._vignetteGrad = cvg;
      this._vignetteKey = vKey;
    }
    ctx.fillStyle = this._vignetteGrad;
    ctx.fillRect(0, 0, w, h);

    // v17.1 (1.3): Persona 5 / Ultrakill Subtle Prismatic Edge Speedlines on Style Rank SSS ПЕРВОГОРН! (0 shadowBlur)
    if ((this.styleRankIdx || 0) >= 6 && this.phase !== 'finisher' && this.phase !== 'ended' && !this.duoCine && !this.eyeClash) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var sssCols = ['#4cf4ff', '#f4a8ff', '#ffe266'];
      var cxSss = w * 0.5, cySss = h * 0.5;
      var sssBaseR = Math.max(w, h) * 0.43;
      for (var sl3 = 0; sl3 < 16; sl3++) {
        var ang3 = (sl3 / 16) * Math.PI * 2 + (Math.floor(this.t * 18) % 4) * 0.055;
        var rIn3 = sssBaseR + (sl3 % 3) * 16;
        var rOut3 = sssBaseR + 150;
        ctx.strokeStyle = sssCols[sl3 % 3];
        ctx.globalAlpha = 0.24 + 0.14 * Math.sin(this.t * 9.0 + sl3);
        ctx.lineWidth = (sl3 % 2 === 0) ? 2.6 : 1.5;
        ctx.beginPath();
        ctx.moveTo(cxSss + Math.cos(ang3) * rIn3, cySss + Math.sin(ang3) * rIn3);
        ctx.lineTo(cxSss + Math.cos(ang3) * rOut3, cySss + Math.sin(ang3) * rOut3);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Anime Comic Action Speed-Lines around viewport edges during Ultimates / Phase 2 / Orbs!
    if (this.speedLinesT > 0) {
      ctx.save();
      var slA = Math.min(0.65, this.speedLinesT * 0.9);
      ctx.globalAlpha = slA;
      var cxS = w * 0.5, cyS = h * 0.5;
      for (var sl = 0; sl < 28; sl++) {
        var angS = (sl / 28) * Math.PI * 2 + (Math.floor(this.t * 24) % 3) * 0.04;
        var rIn = 185 + (sl % 4) * 28;
        var rOut = 480;
        ctx.strokeStyle = sl % 3 === 0 ? this.speedLinesCol : '#ffffff';
        ctx.lineWidth = sl % 2 === 0 ? 3.2 : 1.8;
        ctx.beginPath();
        ctx.moveTo(cxS + Math.cos(angS) * rIn, cyS + Math.sin(angS) * rIn);
        ctx.lineTo(cxS + Math.cos(angS) * rOut, cyS + Math.sin(angS) * rOut);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Stage 4 Thermal Quench Shockwave Edge Glow (cyan-gold forged flash!)
    if (this.quenchFlash > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.48, this.quenchFlash * 0.62);
      var qSt = this.getGlowStamp('rgba(160,248,255,0.65)', 'rgba(56,226,255,0.28)');
      ctx.drawImage(qSt, 0, 0, w, h);
      ctx.restore();
    }

    // Crisp White Impact Flash Frame on Crits / Kills / Boss Break
    if (this.impactFlash > 0.02) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.11, this.impactFlash * 0.15);
      ctx.fillStyle = '#fff5dc';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // v3.2 Juicy Comic-Book Damage Numbers with Pop Scale & Crit Flash!
    var flSelf = this;
    var flZ = this.camZoom || 1;
    var flVisL = flZ > 1.003 ? (this.camFocusX + (0 - this.camFocusX) / flZ) : 0;
    var flVisR = flZ > 1.003 ? (this.camFocusX + (w - this.camFocusX) / flZ) : w;
    var flUiSc = Math.max(1, Math.min(1.52, h / 460));
    this.floats.forEach(function(f) {
      var fp = 1 - f.life / f.max;
      // v17.1 (1.3): Balatro spring overshoot (0.55 -> 1.67 -> elastic settle 1.04) + dynamic crit tilt + mega micro-shake!
      var sc;
      if (fp < 0.11) {
        sc = 0.55 + (fp / 0.11) * (f.big ? 1.19 : 0.80);
      } else if (fp < 0.26) {
        var spT = (fp - 0.11) / 0.15;
        sc = (f.big ? 1.74 : 1.35) - spT * (f.big ? 0.62 : 0.32);
      } else {
        sc = (f.big ? 1.12 : 1.03) - (fp - 0.26) * 0.14;
      }
      ctx.save();
      var isZ2 = (f.zone === 'status');
      var fPx = Math.round((f.big ? 18.0 : (isZ2 ? 10.8 : 13.0)) * flUiSc);
      ctx.font = f.big ? ('italic 900 ' + fPx + 'px "FCSerif", Georgia, serif') : ('900 ' + fPx + 'px "FCNarrow", sans-serif');
      var tw = ctx.measureText(f.text).width;
      var halfW = tw * sc * 0.5 + 18;
      var jitX = (f.isMega && fp < 0.30) ? Math.sin(fp * 140) * 2.4 : 0;
      var fx = Math.max(flVisL + halfW, Math.min(flVisR - halfW, f.x)) + jitX;
      ctx.globalAlpha = Math.pow(Math.min(1, (f.life / Math.max(0.01, f.max)) * 1.65), 1.35);
      ctx.translate(fx, f.y);
      if (f.rot) ctx.rotate(f.rot * Math.max(0.25, 1 - fp * 0.8));
      ctx.scale(sc, sc);
      // v18.5.2 Hades / Persona 5 Crit Spark Glint + Molten Metallic Gradient Fill (0 allocs via cached grads!)
      if (f.big && fp < 0.22) {
        var glEnv = Math.sin((fp / 0.22) * Math.PI);
        var glCol = f.col || '#ffd84a';
        var glSt = flSelf.getGlowStamp('#fff8dc', glCol);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = glEnv * 0.62;
        var gw = Math.max(46, tw * 0.72);
        var gh = fPx * 1.45;
        ctx.drawImage(glSt, -gw * 0.5, -gh * 0.5, gw, gh);
        ctx.fillStyle = '#fff9e0';
        ctx.globalAlpha = glEnv * 0.85;
        var spR = Math.max(22, tw * 0.44) * (0.75 + glEnv * 0.35);
        ctx.beginPath();
        ctx.moveTo(-spR, 0); ctx.lineTo(0, -2.4); ctx.lineTo(spR, 0); ctx.lineTo(0, 2.4);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      // Offset ink drop-shadow for crisp 3D depth over bright fire/ice VFX
      ctx.fillStyle = 'rgba(6, 2, 8, 0.78)';
      ctx.fillText(f.text, 1.8 * flUiSc, 2.4 * flUiSc);
      ctx.lineWidth = (f.big ? 6.2 : 4.8) * flUiSc;
      ctx.strokeStyle = '#07030a';
      ctx.strokeText(f.text, 0, 0);
      var baseC = f.col || '#ffffff';
      var isHealTxt = (f.text.charAt(0) === '+');
      var topC = '#fffdf2';
      var midC = baseC;
      var botC = isHealTxt ? '#24c868' : (f.big ? '#ff741c' : baseC);
      if (baseC === '#4ce8ff' || baseC === '#6cf2ff' || baseC === '#78e8ff') botC = '#1ca0e8';
      else if (baseC === '#c864ff' || baseC === '#d978ff' || baseC === '#c45cff') botC = '#8426d8';
      var gKey = 'flGrad|' + topC + '|' + midC + '|' + botC + '|' + fPx;
      var flGrad = flSelf.getLinearGrad(ctx, gKey, 0, -fPx * 0.52, 0, fPx * 0.52, [
        [0, topC], [0.42, midC], [1, botC]
      ]);
      ctx.fillStyle = flGrad;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    });

    // Stage 4 Forged Obsidian & Molten Gold Combat Callout Plaques (replaces spiky comic bubbles!)
    var calloutBlocked = this.cutIn || this.duoCutIn || this.phase === 'boss_phase2' || this.phase === 'duo_eye_clash' || this.phase === 'duo_cinematic' || this.phase === 'finisher';
    if (this.comicWords.length && !calloutBlocked) {
      this.renderForgeCallouts(ctx);
    }

    // v18.1.4 Forged Art Sekiro Parry Crest + Cataclysm Crimson Danger Vignette (0 flat fillRect!)
    if (this.phase === 'parry_ring' && this.parryRing) {
      var pr = this.parryRing;
      var pf = pr.t / pr.dur;
      var isCat = Boolean(pr.sk && pr.sk.isCataclysm);
      var curR = Math.max(22, 90 * (1 - pf * 0.76));
      var hasPactParryV = Boolean(this.activePactSeals && this.activePactSeals.indexOf('pact_parry') !== -1);
      var loP = pr.isPrologueParry ? 0.28 : (hasPactParryV ? (pr.wide ? 0.44 : 0.50) : (pr.wide ? 0.34 : 0.42));
      var hiP = pr.isPrologueParry ? 0.92 : (hasPactParryV ? (pr.wide ? 0.86 : 0.80) : (pr.wide ? 0.92 : 0.88));
      var inSweet = (pf >= loP && pf <= hiP);
      ctx.save();
      // Dramatic radial danger vignette framing the arena (cached — 0 per-frame gradient allocs!)
      if (!this._parryVigCache) this._parryVigCache = {};
      var pvKey = Math.round(pr.x / 8) + '|' + Math.round(pr.y / 8) + '|' + (isCat ? 'c' : 'n') + '|' + w + 'x' + h;
      var pVig = this._parryVigCache[pvKey];
      if (!pVig) {
        pVig = ctx.createRadialGradient(pr.x, pr.y, 44, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
        pVig.addColorStop(0, 'rgba(10, 4, 8, 0.16)');
        pVig.addColorStop(0.62, isCat ? 'rgba(64, 6, 14, 0.46)' : 'rgba(26, 6, 14, 0.36)');
        pVig.addColorStop(1, isCat ? 'rgba(116, 8, 22, 0.74)' : 'rgba(14, 4, 10, 0.62)');
        this._parryVigCache[pvKey] = pVig;
      }
      ctx.fillStyle = pVig;
      ctx.fillRect(0, 0, w, h);

      // Sekiro Painted Star-Glint Telegraph on Boss Weapon/Eye!
      if (pr.enemy && pr.enemy.alive) {
        var gx = pr.enemy.x - 16, gy = pr.enemy.y - 98;
        var gPulse = inSweet ? (1.18 + 0.34 * Math.sin(this.t * 44)) : (0.78 + 0.24 * Math.sin(this.t * 24));
        var gSz = (inSweet ? 116 : 74) * gPulse;
        this.drawVfxCell16(ctx, inSweet ? 1 : 2, 0, gx, gy, gSz, this.t * (inSweet ? 6 : 2.5), inSweet ? 0.98 : 0.78, 1);
      }

      // Luminous rune aura behind the Forged Parry Crest
      var crestR = inSweet ? 38 : 31;
      var pAura = this.getGlowStamp(inSweet ? '#8af6ff' : '#ff5a36', inSweet ? '#24d8ff' : '#d61c32');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = inSweet ? 0.92 : 0.58;
      var aSz = crestR * (inSweet ? 3.2 : 2.4);
      ctx.drawImage(pAura, pr.x - aSz * 0.5, pr.y - aSz * 0.5, aSz, aSz);
      ctx.restore();

      // v19.0.0: 8-Frame Painted Parry Convergence Rune Ring synced to exact QTE timing!
      var prSheet = this.imgs && this.imgs.anim_parry_ring;
      if (prSheet && prSheet.complete && prSheet.naturalWidth > 0) {
        var pfi = inSweet ? (3 + (Math.floor(this.t * 16) & 1)) : Math.min(7, Math.floor(Math.max(0, Math.min(0.99, pf)) * 7.2));
        var pcwP = prSheet.naturalWidth * 0.25, pchP = prSheet.naturalHeight * 0.5;
        var prSz = Math.max(94, curR * 2.65);
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(this.t * (inSweet ? 2.4 : 0.9));
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = inSweet ? 1.0 : 0.88;
        ctx.drawImage(prSheet, (pfi & 3) * pcwP, (pfi >> 2) * pchP, pcwP, pchP, -prSz * 0.5, -prSz * 0.5, prSz, prSz);
        ctx.restore();
      } else {
        ctx.strokeStyle = inSweet ? '#5ef2ff' : '#c98834'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, curR, 0, Math.PI * 2); ctx.stroke();
      }

      // REAL Forged Steel & Bronze Parry Shield Crest in center (assets/ui/parry_crest.webp)!
      var pCrest = this.imgs && this.imgs.ui_parry_crest;
      if (pCrest && pCrest.complete && pCrest.naturalWidth > 0) {
        var cScale = inSweet ? (1.16 + Math.sin(this.t * 40) * 0.06) : (0.94 + pf * 0.10);
        var cSz = Math.round(58 * cScale);
        ctx.drawImage(pCrest, pr.x - cSz * 0.5, pr.y - cSz * 0.5, cSz, cSz);
      }

      // Forged Obsidian Banner Callout above crest (assets/ui/combat_event_banner.webp!)
      var pTxt = inSweet ? 'БЛОК СЕЙЧАС! -75%' : (isCat ? 'КАТАКЛИЗМ! ПАРИРУЙ!' : 'ТАПНИ ДЛЯ БЛОКА!');
      var pBan = this.imgs && this.imgs.ui_combat_banner;
      var byP = Math.max(36, pr.y - 68);
      if (pBan && pBan.complete && pBan.naturalWidth > 0) {
        var pbW = 216, pbH = Math.round(pbW * (pBan.naturalHeight / pBan.naturalWidth));
        ctx.drawImage(pBan, pr.x - pbW * 0.5, byP - pbH * 0.5, pbW, pbH);
      } else {
        this.roundRect(ctx, pr.x - 82, byP - 12, 164, 24, 6);
        ctx.fillStyle = inSweet ? 'rgba(10, 40, 52, 0.94)' : 'rgba(56, 10, 16, 0.94)'; ctx.fill();
        ctx.strokeStyle = inSweet ? '#4ce8ff' : '#ff4054'; ctx.lineWidth = 1.8; ctx.stroke();
      }
      ctx.font = '900 10.5px "FCSerif", Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2; ctx.strokeStyle = '#070304';
      ctx.strokeText(pTxt, pr.x, byP + 0.5, 148);
      ctx.fillStyle = inSweet ? '#a8fbff' : '#ffe8c2';
      ctx.fillText(pTxt, pr.x, byP + 0.5, 148);
      ctx.restore();
    }

  }
});
