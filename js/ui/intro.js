// === js/ui/intro.js (v16.15 — 8-Scene 32s 2.5D Canvas Cinematic Intro + Synced Web Audio) ===
window.FCL = window.FCL || {};

FCL.INTRO = {
  active: false,
  rafId: null,
  lastTs: 0,
  elapsed: 0,
  sceneIdx: -1,
  onDone: null,
  imgs: {},
  particles: [],
  w: 844,
  h: 390,
  dpr: 2,
  canvas: null,
  ctx: null,
  _impactTriggered: {},
  _lastVoiceChars: 0,

  SCENES: [
    {
      id: 's1', img: 'assets/sprites/story/intro_01.webp', dur: 4.2,
      kicker: 'ГЛАВА I • ПЕРВЫЙ ГОРН',
      title: 'Десять лет назад Верхняя Кузня ковала мир и покой.',
      sub: 'Древние Колоссы стояли на страже, храня пламя Первого Горна.',
      accent: '#ffd84a', mood: 'forge',
      zoom0: 1.03, zoom1: 1.13, panX0: -0.25, panX1: 0.25, panY0: 0.0, panY1: -0.08,
      bgm: 'hub', sfx: 'anvil'
    },
    {
      id: 's2', img: 'assets/sprites/story/intro_02.webp', dur: 4.2,
      kicker: 'ГЛАВА II • КАТАСТРОФА',
      title: 'Но пришёл Разлом. Тень и пламя поглотили крепость.',
      sub: 'Мастер вынес тебя из пепла младенцем — ценой своей Кузни.',
      accent: '#ff6424', mood: 'cataclysm',
      zoom0: 1.05, zoom1: 1.15, panX0: 0.22, panX1: -0.22, panY0: -0.05, panY1: 0.06,
      sfx: 'crush', impactAt: 0.35
    },
    {
      id: 's3', img: 'assets/sprites/story/intro_03.webp', dur: 4.2,
      kicker: 'ГЛАВА III • ДЕСЯТЬ ЛЕТ МОЛЧАНИЯ',
      title: 'Десять зим Горн спал в цепях и пепле.',
      sub: 'Мастер старел в изгнании, пока ты рос, сжимая рукоять молота.',
      accent: '#78e8ff', mood: 'blizzard',
      zoom0: 1.02, zoom1: 1.12, panX0: -0.28, panX1: 0.20, panY0: 0.04, panY1: -0.04,
      sfx: 'parry'
    },
    {
      id: 's4', img: 'assets/sprites/story/intro_04.webp', dur: 4.2,
      kicker: 'ГЛАВА IV • ПРОБУЖДЕНИЕ',
      title: 'Древние оковы пали. Земля содрогнулась.',
      sub: 'У Пепельных Врат поднялся Лорд Лавы — первый из Колоссов.',
      accent: '#ff521c', mood: 'lava',
      zoom0: 1.04, zoom1: 1.16, panX0: 0.0, panX1: 0.0, panY0: 0.14, panY1: -0.10,
      bgm: 'boss_rage', sfx: 'boss_enrage', impactAt: 0.25
    },
    {
      id: 's5', img: 'assets/sprites/story/intro_05.webp', dur: 4.2,
      kicker: 'ГЛАВА V • ПАДЕНИЕ РУБЕЖЕЙ',
      title: 'Лёд сковал Цитадель. Дракон зажёг пики.',
      sub: 'Разлом открыл пасть, и скверна Бездны хлынула в мир.',
      accent: '#c864ff', mood: 'rift',
      zoom0: 1.03, zoom1: 1.14, panX0: -0.26, panX1: 0.26, panY0: 0.0, panY1: 0.0,
      sfx: 'astral_pulse', impactAt: 1.35
    },
    {
      id: 's6', img: 'assets/sprites/story/intro_06.webp', dur: 4.2,
      kicker: 'ГЛАВА VI • АВАНГАРД СОБРАН',
      title: 'Ты не один против тьмы. Герои встали в строй.',
      sub: 'Бастион, Рагнар, Искра, Серафима — и ты, наследник Горна.',
      accent: '#ffe278', mood: 'heroic',
      zoom0: 1.12, zoom1: 1.03, panX0: 0.0, panX1: 0.0, panY0: -0.06, panY1: 0.04,
      sfx: 'horn'
    },
    {
      id: 's7', img: 'assets/sprites/story/intro_07.webp', dur: 4.0,
      kicker: 'ГЛАВА VII • ПЕРЕКОВКА СУДЬБЫ',
      title: 'Подними молот предков. Раздуй остывшие угли.',
      sub: 'Один удар по Наковальне — чтобы вернуть свет или сгореть в золе.',
      accent: '#ffb82e', mood: 'reforge',
      zoom0: 1.03, zoom1: 1.16, panX0: -0.12, panX1: 0.10, panY0: 0.04, panY1: -0.06,
      sfx: 'anvil', impactAt: 1.15, impactSfx: 'vs_clash'
    },
    {
      id: 's8', img: 'assets/sprites/story/intro_08.webp', dur: 4.8,
      isTitle: true,
      kicker: '',
      title: '',
      sub: '▸ НАЖМИ НА ЭКРАН, ЧТОБЫ НАЧАТЬ ПРИКЛЮЧЕНИЕ ◂',
      accent: '#ffd84a', mood: 'finale',
      zoom0: 1.04, zoom1: 1.00, panX0: 0.0, panX1: 0.0, panY0: 0.0, panY1: 0.0,
      sfx: 'duo_ult', impactAt: 0.18
    }
  ],

  getTotalDuration() {
    var tot = 0;
    for (var i = 0; i < this.SCENES.length; i++) tot += this.SCENES[i].dur;
    return tot;
  },

  preload(cb) {
    var self = this;
    var left = this.SCENES.length;
    var done = false;
    function tick() {
      left--;
      if (left <= 0 && !done) { done = true; if (cb) cb(); }
    }
    this.SCENES.forEach(function(sc) {
      if (self.imgs[sc.id] && self.imgs[sc.id].complete && self.imgs[sc.id].naturalWidth > 0) {
        tick(); return;
      }
      var im = new Image();
      im.onload = tick;
      im.onerror = tick;
      im.src = sc.img;
      self.imgs[sc.id] = im;
    });
    setTimeout(function() { if (!done) { done = true; if (cb) cb(); } }, 1800);
  },

  initParticles() {
    this.particles = [];
    var s = 918273645;
    function rnd() {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    for (var i = 0; i < 46; i++) {
      this.particles.push({
        x: rnd(), y: rnd(),
        vx: (rnd() - 0.42) * 0.055,
        vy: -(0.06 + rnd() * 0.14),
        r: 1.4 + rnd() * 2.8,
        ph: rnd() * Math.PI * 2
      });
    }
  },

  resize() {
    if (!this.canvas) return;
    var stage = this.canvas.parentElement;
    var cw = (stage && stage.clientWidth) ? stage.clientWidth : (window.innerWidth || 844);
    var ch = (stage && stage.clientHeight) ? stage.clientHeight : (window.innerHeight || 390);
    this.w = Math.max(320, cw);
    this.h = Math.max(240, ch);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
  },

  open(onDone) {
    var modal = document.getElementById('intro-video-modal');
    this.canvas = document.getElementById('intro-cinema-canvas');
    if (!modal || !this.canvas) { if (onDone) onDone(); return; }
    this.ctx = this.canvas.getContext('2d');
    this.onDone = onDone || null;
    this.active = true;
    this.elapsed = 0;
    this.sceneIdx = -1;
    this._impactTriggered = {};
    this.initParticles();

    var self = this;
    modal.classList.add('open');
    this.resize();

    var skipBtn = document.getElementById('btn-intro-skip');
    if (skipBtn) skipBtn.onclick = function(ev) {
      if (ev) ev.stopPropagation();
      if (FCL.AUDIO) { FCL.AUDIO.init(); FCL.AUDIO.click(); }
      self.close();
    };

    var sndBtn = document.getElementById('btn-intro-sound');
    function syncSndBtn() {
      if (!sndBtn) return;
      var unlocked = Boolean(FCL.AUDIO && FCL.AUDIO.ctx && FCL.AUDIO.ctx.state === 'running');
      sndBtn.classList.toggle('hidden', unlocked);
    }
    if (sndBtn) {
      sndBtn.onclick = function(ev) {
        if (ev) ev.stopPropagation();
        if (FCL.AUDIO) {
          FCL.AUDIO.init();
          if (FCL.AUDIO.setMode) FCL.AUDIO.setMode(self.sceneIdx >= 3 ? 'boss_rage' : 'hub');
          if (FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('anvil', 0.45, 1.0);
        }
        syncSndBtn();
      };
    }

    this.canvas.onclick = function() {
      if (!self.active) return;
      if (FCL.AUDIO && (!FCL.AUDIO.ctx || FCL.AUDIO.ctx.state !== 'running')) {
        FCL.AUDIO.init();
        if (FCL.AUDIO.setMode) FCL.AUDIO.setMode(self.sceneIdx >= 3 ? 'boss_rage' : 'hub');
        syncSndBtn();
      }
      var cur = self.getSceneAt(self.elapsed);
      if (cur.idx >= self.SCENES.length - 1 && cur.localT > 0.65) {
        if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
        self.close();
        return;
      }
      // Advance smoothly to start of next scene
      var nextStart = 0;
      for (var i = 0; i <= cur.idx; i++) nextStart += self.SCENES[i].dur;
      self.elapsed = Math.min(self.getTotalDuration() - 0.05, nextStart + 0.02);
      if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
    };

    this._onResize = function() { if (self.active) self.resize(); };
    window.addEventListener('resize', this._onResize);

    this.preload(function() {
      if (!self.active) return;
      syncSndBtn();
      self.lastTs = performance.now();
      function loop(now) {
        if (!self.active) return;
        var dt = Math.min(0.05, Math.max(0.001, (now - self.lastTs) / 1000));
        self.lastTs = now;
        self.elapsed += dt;
        var total = self.getTotalDuration();
        if (self.elapsed >= total) {
          self.close();
          return;
        }
        self.stepAudio(self.elapsed);
        self.renderAt(self.elapsed);
        syncSndBtn();
        self.rafId = requestAnimationFrame(loop);
      }
      self.stepAudio(0);
      self.renderAt(0);
      self.rafId = requestAnimationFrame(loop);
    });
  },

  close() {
    if (!this.active) return;
    this.active = false;
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    if (this._onResize) { window.removeEventListener('resize', this._onResize); this._onResize = null; }
    var modal = document.getElementById('intro-video-modal');
    if (modal) modal.classList.remove('open');
    if (FCL.AUDIO && FCL.AUDIO.setMode) FCL.AUDIO.setMode('hub');
    if (FCL.STATE && FCL.STATE.meta && !FCL.STATE.meta.introSeen) {
      FCL.STATE.meta.introSeen = true;
      FCL.STATE.save();
    }
    var cb = this.onDone;
    this.onDone = null;
    if (cb) cb();
  },

  getSceneAt(t) {
    var acc = 0;
    for (var i = 0; i < this.SCENES.length; i++) {
      var sc = this.SCENES[i];
      if (t < acc + sc.dur || i === this.SCENES.length - 1) {
        return { idx: i, sc: sc, localT: Math.max(0, Math.min(sc.dur, t - acc)), prog: Math.max(0, Math.min(1, (t - acc) / sc.dur)) };
      }
      acc += sc.dur;
    }
    return { idx: 0, sc: this.SCENES[0], localT: 0, prog: 0 };
  },

  stepAudio(t) {
    var cur = this.getSceneAt(t);
    var sc = cur.sc;
    if (cur.idx !== this.sceneIdx) {
      this.sceneIdx = cur.idx;
      this._lastVoiceChars = 0;
      if (FCL.AUDIO) {
        if (sc.bgm && FCL.AUDIO.setMode) FCL.AUDIO.setMode(sc.bgm);
        if (sc.sfx && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf(sc.sfx, 0.56, 1.0);
        if (sc.isTitle && FCL.AUDIO.win) FCL.AUDIO.win();
      }
    }
    if (sc.impactAt && sc.impactSfx && !this._impactTriggered[sc.id] && cur.localT >= sc.impactAt) {
      this._impactTriggered[sc.id] = true;
      if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf(sc.impactSfx, 0.65, 0.96);
    }
    if (!sc.isTitle && sc.title && FCL.AUDIO && FCL.AUDIO.voiceBlip) {
      var visC = Math.min(sc.title.length, Math.max(0, Math.floor((cur.localT / 1.25) * sc.title.length)));
      if (visC >= (this._lastVoiceChars || 0) + 3 && visC <= sc.title.length) {
        var ch = sc.title.charAt(visC - 1);
        if (ch && ' .,!?;:—–-«»"()'.indexOf(ch) === -1) {
          this._lastVoiceChars = visC;
          var vProf = (sc.mood === 'lava' || sc.mood === 'rift') ? 'boss' : 'mentor';
          FCL.AUDIO.voiceBlip(vProf, visC);
        }
      }
    }
  },

  drawSceneLayer(ctx, w, h, sc, prog, localT, alpha) {
    if (alpha <= 0.005) return;
    var img = this.imgs[sc.id];
    var barH = Math.round(Math.max(22, h * 0.068));
    var viewH = h - barH * 2;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Camera impact shake on dramatic beats
    var shX = 0, shY = 0;
    if (sc.impactAt && localT >= sc.impactAt && localT < sc.impactAt + 0.36) {
      var shEnv = 1 - (localT - sc.impactAt) / 0.36;
      shX = Math.sin(localT * 95) * 7.5 * shEnv;
      shY = Math.cos(localT * 112) * 5.0 * shEnv;
    }

    // Clip to cinema frame between gold bars
    ctx.beginPath();
    ctx.rect(0, barH, w, viewH);
    ctx.clip();

    if (img && img.complete && img.naturalWidth > 0) {
      var z = sc.zoom0 + (sc.zoom1 - sc.zoom0) * prog;
      var baseSc = sc.isTitle ? (viewH / img.naturalHeight) : Math.max(w / img.naturalWidth, viewH / img.naturalHeight);
      var dw = img.naturalWidth * baseSc * z;
      var dh = img.naturalHeight * baseSc * z;
      var px = sc.panX0 + (sc.panX1 - sc.panX0) * prog;
      var py = sc.panY0 + (sc.panY1 - sc.panY0) * prog;
      var ox = (w - dw) * 0.5 + px * Math.max(18, (dw - w) * 0.42) + shX;
      var oy = sc.isTitle ? (barH + (viewH - dh) * 0.15 + shY) : (barH + (viewH - dh) * 0.5 + py * Math.max(12, (dh - viewH) * 0.42) + shY);
      if (sc.isTitle && dw < w) {
        // Subtle blurred dark warm fill on side edges if viewport is ultra-wide (>2.1:1)
        var swSc = w / img.naturalWidth;
        var swH = img.naturalHeight * swSc;
        ctx.save(); ctx.globalAlpha = alpha * 0.32;
        ctx.drawImage(img, 0, barH + (viewH - swH) * 0.5, w, swH);
        ctx.restore();
      }
      ctx.drawImage(img, ox, oy, dw, dh);
    } else {
      ctx.fillStyle = '#0e0706';
      ctx.fillRect(0, barH, w, viewH);
    }

    // Per-scene atmospheric lighting & live VFX!
    if (sc.mood === 'heroic') {
      // Diagonal warm golden god-rays
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var r = 0; r < 4; r++) {
        var rx = w * (0.16 + r * 0.22) + Math.sin(localT * 0.9 + r) * 18;
        ctx.fillStyle = 'rgba(255, 224, 128, 0.07)';
        ctx.beginPath();
        ctx.moveTo(rx, barH); ctx.lineTo(rx + 64, barH);
        ctx.lineTo(rx - 44, h - barH); ctx.lineTo(rx - 108, h - barH);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (sc.mood === 'rift' && localT > 1.25 && localT < 1.65) {
      // Electric astral rift lightning bolts on right side
      var lEnv = 1 - Math.abs(localT - 1.45) / 0.20;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(220, 140, 255, ' + (0.85 * lEnv).toFixed(2) + ')';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.80, barH);
      ctx.lineTo(w * 0.74, h * 0.36);
      ctx.lineTo(w * 0.78, h * 0.52);
      ctx.lineTo(w * 0.70, h - barH);
      ctx.stroke();
      ctx.restore();
    } else if (sc.mood === 'reforge' && localT >= 1.15 && localT < 1.95) {
      // Expanding golden anvil shockwave ring!
      var rp = (localT - 1.15) / 0.80;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255, 232, 138, ' + ((1 - rp) * 0.85).toFixed(2) + ')';
      ctx.lineWidth = 5 * (1 - rp) + 1.5;
      ctx.beginPath();
      ctx.arc(w * 0.44, h * 0.64, 24 + rp * w * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (sc.isTitle) {
      // v16.16: Smooth radial-softened golden sheen gliding over title logo (ZERO hard horizontal cut!)
      var sweep = ((localT * 0.42) % 1.4) - 0.2;
      if (sweep >= 0 && sweep <= 1) {
        var sx = w * (0.14 + sweep * 0.72);
        var sy = barH + viewH * 0.22;
        var rad = Math.max(w * 0.16, viewH * 0.34);
        var sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, rad);
        sg.addColorStop(0, 'rgba(255, 248, 200, 0.28)');
        sg.addColorStop(0.45, 'rgba(255, 218, 112, 0.12)');
        sg.addColorStop(1, 'rgba(255, 218, 112, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = sg;
        ctx.fillRect(0, barH, w, viewH);
        ctx.restore();
      }
    }

    // Impact white-gold flash
    if (sc.impactAt && localT >= sc.impactAt && localT < sc.impactAt + 0.28) {
      var flA = (1 - (localT - sc.impactAt) / 0.28) * 0.52;
      ctx.fillStyle = 'rgba(255, 236, 180, ' + flA.toFixed(3) + ')';
      ctx.fillRect(0, barH, w, viewH);
    }

    // Live drifting particles matching scene mood (snow, embers, astral sparks)
    var isSnow = (sc.mood === 'blizzard');
    var pCol = isSnow ? '#d8f6ff' : (sc.mood === 'rift' ? '#d478ff' : (sc.mood === 'forge' || sc.mood === 'heroic' || sc.mood === 'finale' ? '#ffd664' : '#ff8c2e'));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var pi = 0; pi < this.particles.length; pi++) {
      var pt = this.particles[pi];
      var vy = isSnow ? Math.abs(pt.vy) * 0.55 : pt.vy;
      var vx = isSnow ? -Math.abs(pt.vx) * 1.4 - 0.03 : pt.vx;
      var pxP = (((pt.x + vx * (this.elapsed + pi * 0.17)) % 1) + 1) % 1;
      var pyP = (((pt.y + vy * (this.elapsed + pi * 0.13)) % 1) + 1) % 1;
      var tw = 0.45 + 0.55 * Math.sin(this.elapsed * 5.2 + pt.ph);
      var rxP = pxP * w;
      var ryP = barH + pyP * viewH;
      ctx.globalAlpha = alpha * tw * (isSnow ? 0.55 : 0.72);
      ctx.fillStyle = pCol;
      ctx.beginPath(); ctx.arc(rxP, ryP, pt.r * 1.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath(); ctx.arc(rxP, ryP, pt.r * 0.65, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Soft cinema vignette + bottom legibility scrim
    var vg = ctx.createRadialGradient(w * 0.5, h * 0.48, viewH * 0.30, w * 0.5, h * 0.5, w * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(6,3,4,0.58)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, barH, w, viewH);

    if (!sc.isTitle) {
      var scrim = ctx.createLinearGradient(0, h - barH - 96, 0, h - barH);
      scrim.addColorStop(0, 'rgba(8,4,4,0)');
      scrim.addColorStop(0.42, 'rgba(8,4,4,0.72)');
      scrim.addColorStop(1, 'rgba(6,3,4,0.94)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, h - barH - 96, w, 96);
    }

    ctx.restore();
  },

  renderAt(t) {
    var ctx = this.ctx;
    if (!ctx) return;
    var w = this.w, h = this.h;
    var barH = Math.round(Math.max(22, h * 0.068));

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = '#060304';
    ctx.fillRect(0, 0, w, h);

    var cur = this.getSceneAt(t);
    var sc = cur.sc;
    var fadeDur = 0.52;

    // Crossfade dissolve from previous scene on entry!
    if (cur.idx > 0 && cur.localT < fadeDur) {
      var prevSc = this.SCENES[cur.idx - 1];
      var mix = cur.localT / fadeDur;
      this.drawSceneLayer(ctx, w, h, prevSc, 1.0, prevSc.dur, 1.0 - mix);
      this.drawSceneLayer(ctx, w, h, sc, cur.prog, cur.localT, mix);
    } else {
      var entryA = (cur.idx === 0 && cur.localT < 0.45) ? (cur.localT / 0.45) : 1.0;
      var exitA = (cur.idx === this.SCENES.length - 1 && cur.localT > sc.dur - 0.45) ? Math.max(0, (sc.dur - cur.localT) / 0.45) : 1.0;
      this.drawSceneLayer(ctx, w, h, sc, cur.prog, cur.localT, Math.min(entryA, exitA));
    }

    // Crisp Cinema Letterbox Bars + Molten Gold Hairlines
    ctx.fillStyle = '#070405';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
    ctx.fillStyle = sc.accent || '#e8ae38';
    ctx.fillRect(0, barH - 1.5, w, 1.6);
    ctx.fillRect(0, h - barH, w, 1.6);

    // Top 8-segment Story Progress Bar (Instagram / Arknights style!)
    var segCnt = this.SCENES.length;
    var segGap = 6;
    var totalBarW = Math.min(w * 0.56, 440);
    var segW = (totalBarW - segGap * (segCnt - 1)) / segCnt;
    var bx0 = (w - totalBarW) * 0.5;
    var by0 = Math.round(barH * 0.5 - 2);
    for (var si = 0; si < segCnt; si++) {
      var sx = bx0 + si * (segW + segGap);
      ctx.fillStyle = 'rgba(255, 224, 150, 0.22)';
      ctx.fillRect(sx, by0, segW, 4);
      var fillK = (si < cur.idx) ? 1.0 : (si === cur.idx ? cur.prog : 0.0);
      if (fillK > 0) {
        ctx.fillStyle = sc.accent || '#ffd84a';
        ctx.fillRect(sx, by0, segW * fillK, 4);
      }
    }

    // Story Narrative Captions with Smooth Typewriter Reveal
    var txtAlpha = Math.min(1, cur.localT / 0.32) * (cur.localT > sc.dur - 0.35 ? Math.max(0, (sc.dur - cur.localT) / 0.35) : 1);
    ctx.save();
    ctx.globalAlpha = txtAlpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (!sc.isTitle) {
      // Chapter Kicker
      ctx.font = 'italic 900 ' + Math.round(Math.max(10, h * 0.028)) + 'px "FCSerif", Georgia, serif';
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#090403';
      ctx.strokeText(sc.kicker, w * 0.5, h - barH - 54);
      ctx.fillStyle = sc.accent || '#ffd84a';
      ctx.fillText(sc.kicker, w * 0.5, h - barH - 54);

      // Main Story Headline (Typewriter reveals cleanly in first 1.25s)
      var visChars = Math.min(sc.title.length, Math.max(1, Math.floor((cur.localT / 1.25) * sc.title.length)));
      var visTitle = sc.title.slice(0, visChars);
      ctx.font = '900 ' + Math.round(Math.max(15, Math.min(22, h * 0.048))) + 'px "FCSerif", Georgia, serif';
      ctx.lineWidth = 5; ctx.strokeStyle = '#090403';
      ctx.strokeText(visTitle, w * 0.5, h - barH - 31, w - 44);
      ctx.fillStyle = '#fff5dc';
      ctx.fillText(visTitle, w * 0.5, h - barH - 31, w - 44);

      // Subtitle (fades in smoothly after 0.55s)
      var subA = Math.max(0, Math.min(1, (cur.localT - 0.55) / 0.45));
      if (subA > 0.02) {
        ctx.globalAlpha = txtAlpha * subA;
        ctx.font = '700 ' + Math.round(Math.max(11, h * 0.030)) + 'px "FCNarrow", sans-serif';
        ctx.lineWidth = 3.5; ctx.strokeStyle = '#090403';
        ctx.strokeText(sc.sub, w * 0.5, h - barH - 11, w - 56);
        ctx.fillStyle = '#e8cfa6';
        ctx.fillText(sc.sub, w * 0.5, h - barH - 11, w - 56);
      }
    } else {
      // Finale Title Prompt pulsing in bottom gold bar
      var pulse = 0.65 + 0.35 * Math.sin(t * 5.2);
      ctx.globalAlpha = txtAlpha * pulse;
      ctx.font = '900 ' + Math.round(Math.max(11, h * 0.031)) + 'px "FCSerif", Georgia, serif';
      ctx.fillStyle = '#ffd84a';
      ctx.fillText(sc.sub, w * 0.5, h - barH * 0.5);
    }
    ctx.restore();

    // Subtle tap-to-continue hint in bottom-left letterbox during scenes 1..7
    if (!sc.isTitle) {
      ctx.font = '700 9.5px "FCNarrow", sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(240, 214, 168, 0.72)';
      ctx.fillText('СЦЕНА ' + (cur.idx + 1) + '/' + segCnt + ' • ТАП ПО ЭКРАНУ — ДАЛЬШЕ', 14, h - barH * 0.5);
    }

    ctx.restore();
  }
};
