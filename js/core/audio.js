// === js/audio.js ===
/* ============================================================================
   AUDIO ENGINE v3.0 — Studio Forge Reverb, Warm Saturation, Stereo Spatial Pan,
   4 Biome Battle OSTs + Hub + Boss Rage, & Filtered Elemental VFX SFX
   ============================================================================ */
window.FCL = window.FCL || {};

FCL.AUDIO = {
  ctx: null,
  master: null,
  shaper: null,
  comp: null,
  reverb: null,
  reverbSend: null,
  noiseBuf: null,
  sfxOn: true,
  bgmOn: true,
  buffers: {},
  bgmTimer: null,
  bgmStep: 0,
  bgmMode: 'hub',      // 'hub' | 'battle' | 'boss_rage'
  styleRankIdx: 0,     // v17.6 DMC5 dynamic style groove layer (0..6)
  bgmBiome: 'bg_lava', // 'bg_lava' | 'bg_cryo' | 'bg_dragon' | 'bg_void'
  _lastPlay: {},
  _coinStep: 0,
  _coinAt: 0,
  _visBound: false,

  init(customCtx) {
    if (customCtx) {
      this.ctx = customCtx;
      this.setupBus();
      this.preloadSfx();
      return;
    }
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(function() {});
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.setupBus();
      this.preloadSfx();
      this.startBgmLoop();
      if (this.bgmOn) this.syncExternalBgm(this.bgmMode || 'hub');
      if (!this._visBound && typeof document !== 'undefined') {
        this._visBound = true;
        var self = this;
        document.addEventListener('visibilitychange', function() {
          self.setAppPaused(Boolean(document.hidden));
        });
      }
    } catch (e) {}
  },

  // v16.4: Unified lifecycle pause/resume (browser tab hide + Android MainActivity onPause/onResume)
  setAppPaused(paused) {
    if (paused) {
      if (this.ctx && this.ctx.suspend) { try { this.ctx.suspend().catch(function() {}); } catch (e) {} }
      if (this._bgmActiveEl && !this._bgmActiveEl.paused) {
        this._bgmPausedByVis = true;
        try { this._bgmActiveEl.pause(); } catch (e) {}
      }
    } else {
      if (this.ctx && this.ctx.resume) { try { this.ctx.resume().catch(function() {}); } catch (e) {} }
      if (this._bgmPausedByVis && this.bgmOn && this._bgmActiveEl) {
        this._bgmPausedByVis = false;
        try { this._bgmActiveEl.play().catch(function() {}); } catch (e) {}
      }
    }
  },

  makeWarmCurve() {
    var n = 512;
    var curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      curve[i] = Math.tanh ? (Math.tanh(x * 1.45) / Math.tanh(1.45)) : ((1.45 * x) / (1 + 0.45 * Math.abs(x)));
    }
    return curve;
  },

  makeForgeImpulse(sr) {
    var dur = 0.95;
    var len = Math.floor(sr * dur);
    var ir = this.ctx.createBuffer(2, len, sr);
    var seeds = [1337, 7919];
    var taps = [[0.015, 0.037, 0.066], [0.023, 0.049, 0.083]];
    for (var ch = 0; ch < 2; ch++) {
      var seed = seeds[ch];
      var data = ir.getChannelData(ch);
      var lp = 0;
      var t0 = Math.floor(sr * taps[ch][0]);
      var t1 = Math.floor(sr * taps[ch][1]);
      var t2 = Math.floor(sr * taps[ch][2]);
      for (var i = 0; i < len; i++) {
        seed = (seed * 16807) % 2147483647;
        var r = (seed / 2147483647) * 2 - 1;
        var t = i / len;
        var env = Math.pow(1 - t, 2.55);
        var er = 0;
        if (i === t0) er = 0.62;
        else if (i === t1) er = 0.40;
        else if (i === t2) er = 0.24;
        var damp = 0.22 + (1 - t) * 0.34;
        lp += (r * env * 0.46 - lp) * damp;
        data[i] = lp + er;
      }
    }
    return ir;
  },

  setupBus() {
    if (!this.ctx) return;
    try {
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.96;

      var tail = this.master;

      if (this.ctx.createBiquadFilter) {
        var pres = this.ctx.createBiquadFilter();
        pres.type = 'peaking';
        pres.frequency.value = 2350;
        pres.Q.value = 0.85;
        pres.gain.value = 1.8;
        tail.connect(pres);
        var air = this.ctx.createBiquadFilter();
        air.type = 'highshelf';
        air.frequency.value = 4400;
        air.gain.value = 1.0;
        pres.connect(air);
        this.masterLp = this.ctx.createBiquadFilter();
        this.masterLp.type = 'lowpass';
        this.masterLp.frequency.value = 22000;
        this.masterLp.Q.value = 0.7;
        air.connect(this.masterLp);
        tail = this.masterLp;
      }

      if (this.ctx.createWaveShaper) {
        this.shaper = this.ctx.createWaveShaper();
        this.shaper.curve = this.makeWarmCurve();
        this.shaper.oversample = '2x';
        tail.connect(this.shaper);
        tail = this.shaper;
      }

      if (this.ctx.createDynamicsCompressor) {
        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.value = -10.5;
        this.comp.knee.value = 14;
        this.comp.ratio.value = 6.0;
        this.comp.attack.value = 0.002;
        this.comp.release.value = 0.11;
        tail.connect(this.comp);
        this.comp.connect(this.ctx.destination);
      } else {
        tail.connect(this.ctx.destination);
      }

      var sr = this.ctx.sampleRate || 44100;
      if (this.ctx.createConvolver) {
        try {
          this.reverbSend = this.ctx.createGain();
          this.reverbSend.gain.value = 0.34;
          this.reverb = this.ctx.createConvolver();
          this.reverb.buffer = this.makeForgeImpulse(sr);
          var revLp = this.ctx.createBiquadFilter();
          revLp.type = 'lowpass';
          revLp.frequency.value = 3900;
          this.reverbSend.connect(this.reverb);
          this.reverb.connect(revLp);
          revLp.connect(this.master);
        } catch (eR) {
          this.reverbSend = null;
        }
      }

      var len = Math.floor(sr * 1.2);
      var nb = this.ctx.createBuffer(1, len, sr);
      var ch = nb.getChannelData(0);
      for (var i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      this.noiseBuf = nb;
    } catch (e) {
      this.master = this.ctx.destination;
    }
  },

  out() { return this.master || (this.ctx && this.ctx.destination); },

  routeOut(node, pan, revAmt) {
    var dst = this.out();
    if (!dst || !this.ctx) return;
    var p = (typeof pan === 'number' && isFinite(pan)) ? Math.max(-0.85, Math.min(0.85, pan)) : 0;
    var outNode = node;
    if (Math.abs(p) > 0.03) {
      try {
        if (this.ctx.createStereoPanner) {
          var sp = this.ctx.createStereoPanner();
          sp.pan.value = p;
          node.connect(sp);
          outNode = sp;
        } else if (this.ctx.createPanner) {
          var pn = this.ctx.createPanner();
          pn.panningModel = 'equalpower';
          pn.setPosition(p, 0, Math.sqrt(Math.max(0.05, 1 - p * p)));
          node.connect(pn);
          outNode = pn;
        }
      } catch (eP) {}
    }
    outNode.connect(dst);
    if (revAmt && revAmt > 0.01 && this.reverbSend) {
      try {
        var rg = this.ctx.createGain();
        rg.gain.value = Math.min(0.85, revAmt);
        outNode.connect(rg);
        rg.connect(this.reverbSend);
      } catch (eRv) {}
    }
  },

  canPlay(tag, minMs) {
    if (!minMs) return true;
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var prev = this._lastPlay[tag];
    if (prev !== undefined && (now - prev) < minMs) return false;
    this._lastPlay[tag] = now;
    return true;
  },

  preloadSfx() {
    var self = this;
    var files = (FCL.CONFIG && FCL.CONFIG.SFX_FILES) || {};
    Object.keys(files).forEach(function(k) {
      var src = files[k];
      if (!src || !self.ctx) return;
      if (src.indexOf('data:') === 0) {
        try {
          var b64 = src.split(',')[1];
          var bin = atob(b64);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          self.ctx.decodeAudioData(arr.buffer, function(buf) { if (buf && buf.duration > 0.02 && buf.length > 0) self.buffers[k] = buf; }, function() {});
        } catch (e) {}
      } else {
        fetch(src).then(function(r) { return r.arrayBuffer(); })
          .then(function(ab) { self.ctx.decodeAudioData(ab, function(buf) { if (buf && buf.duration > 0.02 && buf.length > 0) self.buffers[k] = buf; }, function() {}); })
          .catch(function() {});
      }
    });
  },

  playBuf(name, vol, rate, delaySec, pan, revAmt) {
    if (!this.sfxOn || !this.ctx) return false;
    var buf = this.buffers[name];
    if (!buf) return false;
    try {
      var t0 = this.ctx.currentTime + (delaySec || 0);
      var src = this.ctx.createBufferSource();
      var g = this.ctx.createGain();
      src.buffer = buf;
      src.playbackRate.value = rate || 1.0;
      g.gain.value = vol || 0.48;
      src.connect(g);
      this.routeOut(g, pan || 0, (revAmt !== undefined) ? revAmt : 0.32);
      src.start(t0);
      return true;
    } catch (e) { return false; }
  },

  tone(freq, dur, type, vol, slide, delaySec, bypassSfx, opts) {
    if ((!bypassSfx && !this.sfxOn) || !this.ctx) return;
    try {
      var now = this.ctx.currentTime + (delaySec || 0);
      var o = opts || {};
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(Math.max(38, freq), now);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(38, slide), now + dur);

      var peak = Math.max(0.001, vol || 0.14);
      var atk = o.atk || 0.005;
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(peak, now + Math.min(atk, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      var head = osc;
      var cut = o.cutoff || ((type === 'sawtooth' || type === 'square') ? Math.min(2200, Math.max(420, freq * 3.8)) : 0);
      if (cut > 0 && this.ctx.createBiquadFilter) {
        var flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.Q.value = o.q || 1.1;
        flt.frequency.setValueAtTime(cut, now);
        if (o.cutEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(120, o.cutEnd), now + dur);
        head.connect(flt);
        head = flt;
      }
      head.connect(g);
      this.routeOut(g, o.pan || 0, o.rev || 0);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    } catch (e) {}
  },

  noise(dur, fStart, fEnd, vol, delaySec, bypassSfx, opts) {
    if ((!bypassSfx && !this.sfxOn) || !this.ctx || !this.noiseBuf) return;
    try {
      var now = this.ctx.currentTime + (delaySec || 0);
      var o = opts || {};
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      var flt = this.ctx.createBiquadFilter();
      flt.type = o.filterType || 'bandpass';
      flt.Q.value = o.q || 1.3;
      flt.frequency.setValueAtTime(fStart || 1400, now);
      if (fEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(120, fEnd), now + dur);
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.001, vol || 0.14), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      this.routeOut(g, o.pan || 0, o.rev || 0);
      src.start(now);
      src.stop(now + dur + 0.03);
    } catch (e) {}
  },

  vfxSfx(vfx, pan) {
    if (!this.canPlay('vfx_' + vfx, 50)) return;
    var p = pan || 0;
    if (vfx === 'frostbolt' || vfx === 'blizzard') {
      this.tone(1180, 0.14, 'sine', 0.11, 1760, 0, false, { pan: p, rev: 0.42 });
      this.tone(1568, 0.18, 'triangle', 0.09, 880, 0.04, false, { pan: p, rev: 0.45 });
      this.noise(0.20, 3200, 1100, 0.10, 0, false, { pan: p, rev: 0.30 });
    } else if (vfx === 'fireball' || vfx === 'meteor' || vfx === 'bomb') {
      this.tone(148, 0.28, 'sawtooth', 0.15, 52, 0, false, { pan: p, cutoff: 820, cutEnd: 240, rev: 0.35 });
      this.noise(0.30, 860, 210, 0.16, 0, false, { pan: p, rev: 0.32 });
    } else if (vfx === 'lightning' || vfx === 'storm') {
      this.zap(p);
      this.noise(0.16, 2900, 560, 0.12, 0.02, false, { pan: p, rev: 0.36 });
    } else if (vfx === 'voidorb' || vfx === 'voidwave') {
      this.tone(220, 0.32, 'sawtooth', 0.13, 74, 0, false, { pan: p, cutoff: 980, cutEnd: 260, rev: 0.52 });
      this.tone(311.13, 0.28, 'sine', 0.11, 110, 0.04, false, { pan: p, rev: 0.55 });
    } else if (vfx === 'spear') {
      this.tone(740, 0.15, 'triangle', 0.13, 280, 0, false, { pan: p, rev: 0.28 });
      this.noise(0.15, 2200, 620, 0.11, 0, false, { pan: p, rev: 0.22 });
    } else if (vfx === 'lightbeam' || vfx === 'support') {
      this.tone(587.33, 0.22, 'sine', 0.12, 880, 0, false, { pan: p, rev: 0.50 });
      this.tone(880, 0.26, 'triangle', 0.10, 1174.66, 0.05, false, { pan: p, rev: 0.54 });
    } else {
      this.whoosh(p);
    }
  },

  click() {
    if (FCL.MOBILE && FCL.MOBILE.tap) FCL.MOBILE.tap();
    if (!this.canPlay('click', 30)) return;
    var j = 0.95 + Math.random() * 0.10;
    this.noise(0.022, 2400 * j, 820, 0.14, 0, false, { q: 1.8, rev: 0.08 });
    this.tone(162 * j, 0.032, 'triangle', 0.15, 68, 0, false, { cutoff: 620, rev: 0.06 });
    this.tone(1640 * j, 0.018, 'triangle', 0.045, 1120, 0.002, false, { rev: 0.10 });
  },
  tab() {
    if (!this.canPlay('tab', 35)) return;
    var j = 0.96 + Math.random() * 0.08;
    this.noise(0.045, 1350 * j, 2100 * j, 0.10, 0, false, { q: 1.4, rev: 0.14 });
    this.tone(195 * j, 0.055, 'triangle', 0.12, 255 * j, 0, false, { cutoff: 760, rev: 0.14 });
    this.tone(1180 * j, 0.028, 'sine', 0.042, 1480 * j, 0.006, false, { rev: 0.16 });
  },
  coin() {
    if (!this.canPlay('coin', 45)) return;
    var now = Date.now();
    if (now - this._coinAt > 500) this._coinStep = 0;
    this._coinAt = now;
    var scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    var step = this._coinStep++;
    var f = scale[Math.min(scale.length - 1, step)];
    var cp = (step % 2 === 0) ? -0.32 : 0.32;
    this.tone(f, 0.14, 'sine', 0.20, 0, 0, false, { pan: cp, rev: 0.30 });
    this.tone(f * 2, 0.12, 'triangle', 0.12, 0, 0, false, { pan: -cp, rev: 0.28 });
    this.tone(f * 3, 0.08, 'sine', 0.08, 0, 0.015, false, { pan: cp, rev: 0.26 });
  },
  hit(heavy, pan, comboStep) {
    if (FCL.MOBILE) { if (heavy) FCL.MOBILE.crit(); else FCL.MOBILE.hit(); }
    if (!this.canPlay('hit', 52)) return;
    var p = (typeof pan === 'number' && Math.abs(pan) > 0.05) ? pan : 0.28;
    var cMul = (comboStep && comboStep > 1) ? Math.pow(2, Math.min(5, comboStep - 1) * 1.15 / 12) : 1.0;
    var j = (0.94 + Math.random() * 0.12) * cMul;
    if (!this.playBuf('crush', heavy ? 0.68 : 0.56, (heavy ? 0.90 : 1.06) * j, 0, p, 0.32)) {
      this.tone((heavy ? 185 : 220) * j, 0.18, 'sawtooth', heavy ? 0.34 : 0.28, 86, 0, false, { pan: p, cutoff: 1450, cutEnd: 280, rev: 0.28 });
    }
    this.tone((heavy ? 158 : 188) * j, 0.15, 'triangle', heavy ? 0.34 : 0.27, 74, 0, false, { pan: -p * 0.35, rev: 0.18 });
    this.tone((heavy ? 760 : 940) * j, 0.085, 'triangle', heavy ? 0.15 : 0.12, 340, 0, false, { pan: p, rev: 0.24 });
    this.noise(0.11, heavy ? 2200 : 1850, 420, heavy ? 0.24 : 0.19, 0, false, { pan: p, rev: 0.24 });
  },
  crit(pan, comboStep) {
    if (!this.canPlay('crit', 55)) return;
    var p = (typeof pan === 'number' && Math.abs(pan) > 0.05) ? pan : 0.35;
    var cMul = (comboStep && comboStep > 1) ? Math.pow(2, Math.min(5, comboStep - 1) * 1.15 / 12) : 1.0;
    var j = (0.95 + Math.random() * 0.10) * cMul;
    if (!this.playBuf('anvil', 0.72, 1.08 * j, 0, p, 0.46)) {
      // Warm forged steel body + controlled harmonic ring (phone-speaker balanced, zero harsh screech!)
      this.tone(293.66 * j, 0.22, 'sawtooth', 0.30, 146.83, 0, false, { pan: p, cutoff: 1650, cutEnd: 380, rev: 0.36 });
      this.tone(587.33 * j, 0.21, 'triangle', 0.22, 440, 0.008, false, { pan: -p * 0.65, rev: 0.42 });
      this.tone(1174.66 * j, 0.16, 'sine', 0.10, 880, 0.014, false, { pan: p * 0.8, rev: 0.46 });
    }
    this.tone(220 * j, 0.17, 'triangle', 0.32, 82, 0, false, { pan: 0, rev: 0.22 });
    this.tone(659.25 * j, 0.18, 'triangle', 0.19, 987.77, 0, false, { pan: p, rev: 0.38 });
    this.noise(0.13, 2400, 520, 0.20, 0, false, { pan: -p * 0.5, rev: 0.30 });
  },
  lethalWarn(pan) {
    if (!this.sfxOn || !this.canPlay('lethal', 1800)) return;
    var p = (typeof pan === 'number') ? pan : 0.3;
    // Ominous low forged heartbeat-chime alerting player to lethal incoming threat
    this.tone(196, 0.18, 'triangle', 0.22, 130.81, 0, false, { pan: p, cutoff: 780, rev: 0.34 });
    this.tone(311.13, 0.15, 'sine', 0.14, 293.66, 0.09, false, { pan: -p * 0.4, rev: 0.40 });
  },
  quenchBurst() {
    this.playBuf('anvil', 0.74, 1.06, 0, -0.25, 0.56);
    this.playBuf('parry', 0.62, 1.24, 0.06, 0.25, 0.54);
    this.noise(0.42, 4600, 920, 0.24, 0.02, false, { pan: 0, rev: 0.58 });
    this.tone(196, 0.34, 'sawtooth', 0.22, 98, 0, false, { pan: -0.3, cutoff: 1800, rev: 0.45 });
    this.tone(880, 0.26, 'triangle', 0.14, 1760, 0.06, false, { pan: 0.32, rev: 0.55 });
  },
  weakHit(pan) {
    var p = (typeof pan === 'number') ? pan : 0.28;
    this.playBuf('parry', 0.70, 1.32, 0, p, 0.50);
    this.playBuf('crush', 0.54, 1.05, 0.03, p, 0.40);
    this.tone(1174.66, 0.20, 'triangle', 0.16, 2349.32, 0, false, { pan: p, rev: 0.52 });
    this.noise(0.18, 4200, 1200, 0.22, 0, false, { pan: p, rev: 0.38 });
  },
  // v16.13: Dynamic Underwater Low-Pass Impact Sweep (Hades / Persona 5 impact punch!)
  pulseLowPass(cutoffHz, durSec) {
    if (!this.ctx || !this.masterLp) return;
    try {
      var now = this.ctx.currentTime;
      var f0 = Math.max(280, Math.min(4000, cutoffHz || 680));
      var d = Math.max(0.15, Math.min(1.4, durSec || 0.45));
      this.masterLp.frequency.cancelScheduledValues(now);
      this.masterLp.frequency.setValueAtTime(this.masterLp.frequency.value || 22000, now);
      this.masterLp.frequency.exponentialRampToValueAtTime(f0, now + 0.035);
      this.masterLp.frequency.exponentialRampToValueAtTime(22000, now + d);
    } catch (e) {}
  },

  // v16.23 Step 16: Ultrakill / DMC5 Audio Ducking + Sub-Bass Domain Drop for Mythic Ultimates
  mythicDomainDrop(heroId) {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx || !this.master) return;
    this.duckBgm(460, 0.22);
    this.pulseLowPass(560, 0.58);
    if (FCL.MOBILE && FCL.MOBILE.vibrate) { try { FCL.MOBILE.vibrate([38, 40, 68]); } catch (e) {} }
    try {
      var now = this.ctx.currentTime;
      var sub = this.ctx.createOscillator();
      var sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(118, now);
      sub.frequency.exponentialRampToValueAtTime(30, now + 0.38);
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.54, now + 0.018);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      sub.connect(sg); sg.connect(this.master);
      sub.start(now); sub.stop(now + 0.44);
    } catch (e) {}
    if (heroId === 'chronos_zero') {
      // Crystalline clock-gear halt chime
      this.tone(1318.5, 0.22, 'sine', 0.12, 987.7, 0.02, false, { rev: 0.48 });
      this.tone(659.25, 0.30, 'triangle', 0.14, 440.0, 0.06, false, { rev: 0.52 });
      this.tone(1760.0, 0.16, 'sine', 0.08, 1760.0, 0.11, false, { rev: 0.50 });
    } else if (heroId === 'morra') {
      this.tone(246.94, 0.34, 'sawtooth', 0.10, 185.0, 0.02, false, { cutoff: 920, rev: 0.48 });
      this.tone(739.99, 0.26, 'sine', 0.09, 554.37, 0.05, false, { rev: 0.50 });
    } else {
      this.playBuf('anvil', 0.62, 0.88, 0, 0, 0.48);
      this.tone(196.0, 0.32, 'sawtooth', 0.11, 98.0, 0.03, false, { cutoff: 760, rev: 0.42 });
    }
  },

  // v16.26 Step 19: Prismatic Secret Mythic Pull Fanfare (Genshin / Balatro Poly chime + sub-bass, 0 KB)
  mythicPullChime() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx || !this.master) return;
    this.duckBgm(920, 0.20);
    if (FCL.MOBILE && FCL.MOBILE.vibrate) { try { FCL.MOBILE.vibrate([45, 45, 70, 40, 110]); } catch (e) {} }
    this.playBuf('anvil', 0.60, 0.96, 0, 0, 0.50);
    try {
      var now = this.ctx.currentTime;
      var sub = this.ctx.createOscillator();
      var sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.48);
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.50, now + 0.02);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      sub.connect(sg); sg.connect(this.master);
      sub.start(now); sub.stop(now + 0.56);
    } catch (e) {}
    var arp = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0];
    for (var i = 0; i < arp.length; i++) {
      var d = 0.04 + i * 0.068;
      var pan = (i - 2.5) * 0.22;
      this.tone(arp[i], 0.34, 'triangle', 0.125, arp[i] * 1.015, d, false, { pan: pan, rev: 0.52 });
      this.tone(arp[i] * 2.0, 0.24, 'sine', 0.052, arp[i] * 2.02, d + 0.015, false, { pan: -pan * 0.7, rev: 0.56 });
    }
  },

  // v16.25 Step 18: Hephaestion Molten Alloy Smelt & Titan Growth SFX (0 KB, anti-spam)
  hephaestionSmelt(pan, big) {
    if (!this.sfxOn || !this.canPlay('heph_smelt', 85)) return;
    this.init();
    if (!this.ctx || !this.master) return;
    var p = pan || 0;
    this.playBuf('anvil', big ? 0.56 : 0.34, big ? 0.92 : 1.06, 0, p, 0.38);
    this.tone(880, 0.14, 'triangle', big ? 0.11 : 0.075, 1318.5, 0.04, false, { pan: p, rev: 0.38 });
    if (big) {
      this.tone(1318.5, 0.18, 'sine', 0.095, 1760.0, 0.10, false, { pan: -p * 0.4, rev: 0.44 });
    }
  },

  // v16.24 Step 17: Morra Spectral Shadow-Scythe Slash SFX (anti-spam, 0 KB)
  morraSoulSlash(pan) {
    if (!this.sfxOn || !this.canPlay('morra_slash', 70)) return;
    this.init();
    if (!this.ctx || !this.master) return;
    var p = pan || 0;
    this.noise(0.16, 2600, 620, 0.12, 0, false, { pan: p, rev: 0.36 });
    this.tone(740, 0.14, 'sawtooth', 0.085, 290, 0.01, false, { pan: p, cutoff: 1900, rev: 0.42 });
    this.tone(1108.7, 0.18, 'sine', 0.068, 554.37, 0.035, false, { pan: -p * 0.5, rev: 0.48 });
  },

  // v16.23 Step 16: Chronos-0 Temporal Rewind (reverse ascending crystal clock chimes)
  chronosRewind() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx || !this.master) return;
    this.duckBgm(540, 0.26);
    this.pulseLowPass(720, 0.52);
    if (FCL.MOBILE && FCL.MOBILE.vibrate) { try { FCL.MOBILE.vibrate([25, 55, 45, 55, 70]); } catch (e) {} }
    var notes = [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++) {
      var d = i * 0.048;
      this.tone(notes[i], 0.16, 'sine', 0.11, notes[i] * 1.04, d, false, { pan: (i - 2.5) * 0.18, rev: 0.46 });
      this.tone(notes[i] * 0.5, 0.12, 'triangle', 0.055, notes[i] * 0.52, d, false, { rev: 0.32 });
    }
  },

  // v16.13: Synthesized Sub-Bass Double Heartbeat for Death's Door (1 HP Last Breath!)
  heartbeat() {
    if (!this.sfxOn) return;
    this.init();
    if (!this.ctx || !this.master) return;
    this.pulseLowPass(620, 0.72);
    this.duckBgm(800, 0.40);
    if (FCL.MOBILE && FCL.MOBILE.vibrate) { try { FCL.MOBILE.vibrate([45, 95, 75]); } catch (e) {} }
    var self = this;
    [0, 0.19].forEach(function(off, idx) {
      try {
        var now = self.ctx.currentTime + off;
        var osc = self.ctx.createOscillator();
        var g = self.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 64 : 56, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.16);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.48 : 0.62, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(g); g.connect(self.master);
        osc.start(now); osc.stop(now + 0.20);
      } catch (e) {}
    });
  },

  breakShatter(pan) {
    this.pulseLowPass(780, 0.42);
    if (FCL.MOBILE && FCL.MOBILE.breakBoss) FCL.MOBILE.breakBoss();
    this.duckBgm(880, 0.50);
    var p = (typeof pan === 'number' && Math.abs(pan) > 0.05) ? pan : 0.30;
    this.playBuf('break_shatter', 0.86, 1.0, 0, p, 0.45);
    this.playBuf('anvil', 0.46, 0.84, 0.02, p, 0.52);
    // Heavy obsidian-armor shatter: rich 180-480 Hz crunch + 587-880 Hz golden bell + controlled shimmer
    this.tone(246.94, 0.32, 'sawtooth', 0.34, 98, 0, false, { pan: -0.30, cutoff: 1350, cutEnd: 260, rev: 0.46 });
    this.tone(369.99, 0.28, 'triangle', 0.26, 185, 0.015, false, { pan: 0.25, rev: 0.44 });
    this.tone(659.25, 0.26, 'triangle', 0.20, 880, 0.03, false, { pan: 0.42, rev: 0.52 });
    this.tone(987.77, 0.24, 'sine', 0.14, 739.99, 0.07, false, { pan: -0.42, rev: 0.54 });
    this.tone(1479.98, 0.18, 'sine', 0.09, 1174.66, 0.11, false, { pan: 0.28, rev: 0.50 });
    this.noise(0.28, 2200, 380, 0.24, 0, false, { pan: p, rev: 0.42 });
  },
  duoUlt() {
    if (FCL.MOBILE && FCL.MOBILE.duo) FCL.MOBILE.duo();
    this.duckBgm(1150, 0.48);
    this.playBuf('duo_ult', 0.86, 1.0, 0, 0, 0.52);
    this.playBuf('horn', 0.36, 0.92, 0.02, -0.45, 0.50);
    this.playBuf('anvil', 0.72, 0.86, 0.08, 0.45, 0.58);
    this.tone(220, 0.46, 'sawtooth', 0.26, 440, 0, false, { pan: -0.45, cutoff: 2400, rev: 0.52 });
    this.tone(329.63, 0.44, 'sawtooth', 0.22, 659.25, 0.03, false, { pan: 0.45, cutoff: 2600, rev: 0.52 });
    this.tone(659.25, 0.36, 'triangle', 0.15, 1318.5, 0.08, false, { pan: -0.38, rev: 0.56 });
    this.tone(987.77, 0.40, 'sine', 0.12, 1975.5, 0.12, false, { pan: 0.38, rev: 0.60 });
    this.tone(135, 0.34, 'sine', 0.32, 46, 0.06, false, { pan: 0 });
    this.noise(0.38, 3400, 480, 0.26, 0.04, false, { pan: 0.25, rev: 0.50 });
  },
  footstep(stepIdx, pan) {
    if (!this.sfxOn || !this.canPlay('step', 82)) return;
    var p = (stepIdx % 2 === 0) ? 1.0 : 1.13;
    var sp = (pan !== undefined) ? pan : ((stepIdx % 2 === 0) ? -0.28 : -0.14);
    this.tone(108 * p, 0.060, 'triangle', 0.10, 52 * p, 0, false, { pan: sp, rev: 0.18 });
    this.noise(0.038, 980 * p, 320, 0.048, 0.004, false, { pan: sp, rev: 0.14 });
  },
  orbPickup(pan) {
    var p = pan || 0;
    this.playBuf('orb_pickup', 0.72, 1.0, 0, p, 0.38);
    this.tone(587.33, 0.15, 'triangle', 0.15, 880, 0, false, { pan: p, rev: 0.36 });
    this.tone(880, 0.18, 'sine', 0.14, 1318.5, 0.05, false, { pan: p, rev: 0.42 });
    this.tone(1174.66, 0.24, 'triangle', 0.12, 1568, 0.10, false, { pan: p, rev: 0.48 });
  },
  bossEnrage(pan) {
    if (FCL.MOBILE && FCL.MOBILE.heavy) FCL.MOBILE.heavy();
    this.duckBgm(950, 0.50);
    var p = (pan !== undefined) ? pan : 0.42;
    this.playBuf('boss_enrage', 0.88, 1.0, 0, p, 0.50);
    this.playBuf('horn', 0.38, 0.70, 0.04, p, 0.52);
    this.playBuf('crush', 0.58, 0.76, 0.08, p, 0.45);
    this.tone(110, 0.48, 'sawtooth', 0.18, 65, 0, false, { pan: p, cutoff: 680, cutEnd: 200, rev: 0.52 });
    this.noise(0.38, 1050, 180, 0.18, 0.04, false, { pan: p, rev: 0.42 });
  },
  primeAnvil(pan) {
    var p = (pan !== undefined) ? pan : 0.35;
    this.playBuf('anvil', 0.68, 0.84, 0, p, 0.62);
    this.playBuf('horn', 0.52, 0.88, 0.06, p, 0.60);
    this.tone(293.66, 0.56, 'triangle', 0.16, 293.66, 0.02, false, { pan: p, rev: 0.58 });
    this.tone(587.33, 0.46, 'sine', 0.13, 587.33, 0.03, false, { pan: p, rev: 0.62 });
    this.tone(880.0, 0.36, 'sine', 0.09, 880.0, 0.05, false, { pan: -p * 0.4, rev: 0.65 });
    this.tone(98.0, 0.42, 'sine', 0.22, 55.0, 0, false, { pan: p, rev: 0.35 });
  },
  vsClash() {
    this.duckBgm(820, 0.52);
    this.playBuf('vs_clash', 0.84, 1.0, 0, 0, 0.44);
    this.tone(164.81, 0.28, 'sawtooth', 0.16, 82.41, 0.04, false, { pan: -0.25, cutoff: 1400, rev: 0.42 });
    this.tone(659.25, 0.32, 'triangle', 0.12, 987.77, 0.08, false, { pan: 0.25, rev: 0.48 });
  },
  astralPulse(pan) {
    this.duckBgm(980, 0.48);
    var p = (pan !== undefined) ? pan : 0.35;
    this.playBuf('astral_pulse', 0.88, 1.0, 0, p, 0.56);
    this.tone(293.66, 0.50, 'triangle', 0.14, 440.0, 0.02, false, { pan: p, rev: 0.62 });
    this.tone(659.25, 0.42, 'sine', 0.11, 880.0, 0.06, false, { pan: -p * 0.4, rev: 0.66 });
    this.tone(82.41, 0.44, 'sine', 0.20, 46.0, 0, false, { pan: 0, rev: 0.36 });
  },
  // v17.1 (1.4): Sekiro / Hi-Fi Rush 2-beat steel telegraph chime right before parry window!
  parryTelegraph(pan) {
    if (!this.sfxOn || !this.canPlay('parry_tel', 180)) return;
    this.init();
    if (!this.ctx || !this.master) return;
    var p = (typeof pan === 'number') ? pan : 0.30;
    this.tone(1760, 0.075, 'sine', 0.12, 2349.3, 0, false, { pan: p, rev: 0.36 });
    this.noise(0.045, 5200, 2600, 0.085, 0, false, { pan: p, rev: 0.22 });
    this.tone(2637, 0.14, 'triangle', 0.11, 3520, 0.16, false, { pan: p * 0.5, rev: 0.48 });
  },
  parryDeflect(pan) {
    if (FCL.MOBILE && FCL.MOBILE.parry) FCL.MOBILE.parry();
    var p = (pan !== undefined) ? pan : -0.35;
    this.playBuf('parry', 0.68, 1.22, 0, p, 0.48);
    this.tone(1320, 0.18, 'triangle', 0.15, 1980, 0, false, { pan: p, rev: 0.48 });
    this.tone(1980, 0.22, 'sine', 0.12, 2637, 0.035, false, { pan: -p * 0.8, rev: 0.52 });
    this.noise(0.13, 4200, 1250, 0.20, 0, false, { pan: p, rev: 0.36 });
  },
  perfect() {
    this.tone(659.25, 0.12, 'triangle', 0.16, 880, 0, false, { rev: 0.35 });
    this.tone(1046.5, 0.22, 'sine', 0.15, 1318.5, 0.055, false, { rev: 0.42 });
  },
  combo(pan) {
    var p = pan || 0.25;
    this.playBuf('parry', 0.56, 1.16, 0, p, 0.38);
    this.tone(523.25, 0.11, 'triangle', 0.15, 783.99, 0, false, { pan: p, rev: 0.32 });
    this.tone(1046.5, 0.24, 'triangle', 0.17, 1318.5, 0.07, false, { pan: p, rev: 0.40 });
  },
  reaction(kind, pan) {
    var p = pan || 0.2;
    this.playBuf('reaction_boom', 0.82, kind === 'superconductor' ? 1.14 : 1.0, 0, p, 0.44);
    this.playBuf('crush', 0.30, kind === 'superconductor' ? 1.28 : 0.96, 0, p, 0.42);
    var baseF = kind === 'thermal_shock' ? 392.0 : (kind === 'superconductor' ? 587.33 : (kind === 'void_eclipse' ? 277.18 : (kind === 'cryo_plague' ? 523.25 : (kind === 'execution_seal' ? 329.63 : 440.0))));
    this.tone(baseF, 0.16, 'sawtooth', 0.14, baseF * 1.5, 0, false, { pan: p, rev: 0.38, cut: 2400 });
    this.tone(baseF * 1.5, 0.22, 'triangle', 0.16, baseF * 2.0, 0.06, false, { pan: -p * 0.5, rev: 0.44 });
    this.noise(0.14, 2600, 720, 0.10, 0.02, false, { pan: p, rev: 0.36 });
  },
  heal(pan) {
    var p = (pan !== undefined) ? pan : -0.35;
    this.tone(523.25, 0.14, 'sine', 0.13, 783.99, 0, false, { pan: p, rev: 0.45 });
    this.tone(783.99, 0.22, 'sine', 0.13, 1046.5, 0.08, false, { pan: p, rev: 0.50 });
  },
  shield(pan) {
    var p = (pan !== undefined) ? pan : -0.35;
    if (!this.playBuf('parry', 0.46, 0.90, 0, p, 0.35)) this.tone(420, 0.18, 'triangle', 0.14, 620, 0, false, { pan: p, rev: 0.35 });
  },
  forge() {
    this.playBuf('anvil', 0.68, 0.94, 0, -0.30, 0.52);
    this.tone(980, 0.22, 'triangle', 0.14, 740, 0, false, { pan: -0.40, rev: 0.50 });
    this.tone(1480, 0.20, 'sine', 0.10, 1100, 0.015, false, { pan: 0.40, rev: 0.52 });
    this.tone(220, 0.30, 'sawtooth', 0.20, 440, 0, false, { pan: 0, cutoff: 1850, rev: 0.42 });
    this.noise(0.30, 2400, 620, 0.22, 0.03, false, { pan: 0.25, rev: 0.38 });
  },
  chestReveal(rarity) {
    if (rarity === 'legendary' || rarity >= 3) this.duckBgm(1000, 0.50);
    this.playBuf('chest_reveal', rarity === 'legendary' || rarity >= 3 ? 0.88 : 0.68, rarity === 'legendary' || rarity >= 3 ? 1.04 : 0.96, 0, 0, 0.46);
    if (rarity === 'legendary') {
      this.playBuf('horn', 0.52, 1.08, 0, 0, 0.52);
      var chord = [261.63, 392.0, 523.25, 659.25];
      var self = this;
      chord.forEach(function(f, idx) {
        self.tone(f, 0.42, 'sawtooth', 0.09, 0, idx * 0.045, false, { cutoff: 1850, cutEnd: 2800, rev: 0.50 });
      });
      this.tone(1568, 0.28, 'sine', 0.11, 2093, 0.22, false, { rev: 0.52 });
    } else {
      this.tone(523.25, 0.14, 'triangle', 0.14, 783.99, 0, false, { rev: 0.36 });
      this.tone(783.99, 0.20, 'sine', 0.13, 1046.5, 0.07, false, { rev: 0.42 });
    }
  },
  win() {
    this.playBuf('horn', 0.56, 1.0, 0, -0.15, 0.58);
    this.playBuf('anvil', 0.44, 1.06, 0.06, 0.20, 0.50);
    var chord = [196.0, 293.66, 392.0, 493.88, 587.33];
    var self = this;
    chord.forEach(function(f, i) {
      self.tone(f, 0.52, 'sawtooth', 0.085, 0, 0.05 + i * 0.065, false, {
        atk: 0.025, cutoff: 480, cutEnd: 2250, pan: (i - 2) * 0.18, rev: 0.54
      });
    });
    this.tone(146.83, 0.34, 'sine', 0.22, 73.4, 0, false, { rev: 0.28 });
  },
  lose() {
    var ns = [340, 290, 230, 175];
    var self = this;
    ns.forEach(function(f, i) { self.tone(f, 0.28, 'sawtooth', 0.11, 0, i * 0.12, false, { cutoff: 900, rev: 0.45 }); });
  },
  upgrade() {
    this.playBuf('anvil', 0.44, 1.22, 0, 0, 0.36);
    this.tone(523.25, 0.10, 'triangle', 0.14, 783.99, 0, false, { rev: 0.32 });
    this.tone(783.99, 0.18, 'triangle', 0.15, 1046.5, 0.08, false, { rev: 0.38 });
  },
  // v16.18 Step 7: Balatro-style pitch-climbing forged steel chime + crisp anvil impact (anti-clipping safe)
  forgeChime(steps) {
    if (!this.sfxOn || !this.ctx) return;
    var n = Math.max(1, Math.min(5, steps || 3));
    this.playBuf('anvil', 0.56, 1.06 + n * 0.04, 0, 0, 0.44);
    var scale = [587.33, 739.99, 880.0, 1108.73, 1174.66]; // D5 -> F#5 -> A5 -> C#6 -> D6
    for (var i = 0; i < n; i++) {
      var d = i * 0.055;
      var pan = (i - (n - 1) * 0.5) * 0.18;
      this.tone(scale[i], 0.16, 'triangle', 0.125, scale[i] * 1.03, d, false, { pan: pan, rev: 0.38 });
      this.tone(scale[i] * 2, 0.10, 'sine', 0.055, 0, d + 0.01, false, { pan: -pan, rev: 0.42 });
    }
  },
  // v16.18 Step 8: Undertale / Ace Attorney Procedural Character Voice Timbres (0 KB, anti-spam 56ms, zero clipping)
  resolveVoiceProfile(speaker) {
    var s = String(speaker || '').toLowerCase();
    if (!s || s === 'narrator' || s.indexOf('летопис') !== -1 || s.indexOf('пролог') !== -1 || s.indexOf('глава') !== -1) return 'narrator';
    if (s === 'mentor' || s.indexOf('наставник') !== -1 || s.indexOf('мастер') !== -1) return 'mentor';
    if (s === 'mythic' || s.indexOf('хронос') !== -1 || s.indexOf('морра') !== -1 || s.indexOf('гефестион') !== -1 || s.indexOf('chronos') !== -1 || s.indexOf('morra') !== -1 || s.indexOf('hephaestion') !== -1) return 'mythic';
    if (s === 'boss' || s.indexOf('лорд') !== -1 || s.indexOf('колосс') !== -1 || s.indexOf('дракон') !== -1 || s.indexOf('архитектор') !== -1 || s.indexOf('титан') !== -1 || s.indexOf('бездн') !== -1) return 'boss';
    if (s === 'hero_f' || s.indexOf('искра') !== -1 || s.indexOf('серафим') !== -1 || s.indexOf('валькир') !== -1 || s.indexOf('фрей') !== -1 || s.indexOf('селен') !== -1) return 'hero_f';
    if (s === 'quirky' || s.indexOf('алхим') !== -1 || s.indexOf('поджиг') !== -1 || s.indexOf('гоблин') !== -1) return 'quirky';
    if (s === 'hero_m' || s.indexOf('бастион') !== -1 || s.indexOf('рагнар') !== -1 || s.indexOf('вулкан') !== -1 || s.indexOf('вектор') !== -1) return 'hero_m';
    return 'narrator';
  },
  voiceBlip(speakerOrProfile, stepIdx) {
    if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return false;
    if (!this.canPlay('voice_blip', 56)) return false;
    var prof = this.resolveVoiceProfile(speakerOrProfile);
    var n = (stepIdx || 0) % 5;
    var wob = [0, 0.04, -0.03, 0.06, -0.02][n] + (Math.random() - 0.5) * 0.03;
    if (prof === 'mythic') {
      var fmy = 164 * (1 + wob * 0.8);
      this.tone(fmy, 0.056, 'triangle', 0.068, fmy * 0.96, 0, false, { cutoff: 760, rev: 0.44 });
      this.tone(fmy * 3.0, 0.044, 'sine', 0.032, fmy * 3.06, 0.006, false, { rev: 0.48 });
      this.tone(fmy * 0.5, 0.050, 'sine', 0.038, fmy * 0.49, 0, false, { rev: 0.34 });
    } else if (prof === 'boss') {
      var fb = 118 * (1 + wob);
      this.tone(fb, 0.052, 'sawtooth', 0.068, fb * 0.88, 0, false, { cutoff: 460, cutEnd: 260, rev: 0.34 });
      this.tone(fb * 2.48, 0.032, 'triangle', 0.024, fb * 2.1, 0.005, false, { rev: 0.36 });
    } else if (prof === 'mentor') {
      var fm = 212 * (1 + wob);
      this.tone(fm, 0.038, 'triangle', 0.058, fm * 0.94, 0, false, { cutoff: 820, rev: 0.22 });
      this.tone(fm * 0.5, 0.036, 'sine', 0.030, fm * 0.48, 0, false, { rev: 0.16 });
    } else if (prof === 'hero_f') {
      var ff = 448 * (1 + wob * 1.25);
      this.tone(ff, 0.030, 'triangle', 0.048, ff * 1.06, 0, false, { cutoff: 1850, rev: 0.22 });
      this.tone(ff * 1.5, 0.020, 'sine', 0.020, 0, 0.004, false, { rev: 0.26 });
    } else if (prof === 'hero_m') {
      var fh = 296 * (1 + wob);
      this.tone(fh, 0.032, 'triangle', 0.054, fh * 0.96, 0, false, { cutoff: 1220, rev: 0.20 });
    } else if (prof === 'quirky') {
      var fq = 365 * (1 + [0, 0.12, -0.08, 0.16, -0.05][n]);
      this.tone(fq, 0.026, 'square', 0.034, fq * 1.12, 0, false, { cutoff: 1120, rev: 0.18 });
    } else {
      var fn = 252 * (1 + wob * 0.7);
      this.tone(fn, 0.026, 'sine', 0.042, fn * 0.96, 0, false, { rev: 0.18 });
    }
    return prof;
  },
  whoosh(pan) {
    if (!this.canPlay('whoosh', 55)) return;
    var p = pan || 0;
    this.tone(390, 0.12, 'sine', 0.10, 135, 0, false, { pan: p, rev: 0.20 });
    this.noise(0.12, 1500, 440, 0.09, 0, false, { pan: p, rev: 0.18 });
  },
  zap(pan) {
    if (!this.canPlay('zap', 55)) return;
    var p = pan || 0;
    this.tone(860, 0.10, 'sawtooth', 0.10, 240, 0, false, { pan: p, cutoff: 1850, cutEnd: 520, rev: 0.28 });
    this.tone(580, 0.13, 'triangle', 0.09, 1180, 0, false, { pan: p, rev: 0.30 });
  },
  relic() {
    this.playBuf('anvil', 0.52, 1.10, 0, 0, 0.44);
    this.tone(587.33, 0.15, 'triangle', 0.14, 880, 0, false, { rev: 0.40 });
    this.tone(1174.66, 0.26, 'sine', 0.14, 1567.98, 0.085, false, { rev: 0.48 });
  },

  _bgmEls: {},

  _bgmMissing: {},

  _bgmActiveMode: null,

  _bgmActiveEl: null,

  setMode(m) {
    var next = m || 'hub';
    this.bgmMode = next;
    if (next === 'hub') this.styleRankIdx = 0;
    this.syncExternalBgm(next);
  },

  // Phase 6 (v12.0): Adaptive external MP3 BGM loader (assets/audio/bgm/{hub,battle,boss_rage,victory}.mp3)
  // Smoothly crossfades if files exist; seamlessly falls back to procedural WebAudio synth if absent.
  _bgmBaseVol: 0.24,
  _bgmDuckMult: 1.0,
  _bgmDuckTimer: null,

  // Stage 14 (v15.5): Smooth -6 dB BGM auto-ducking during high-impact SFX (Duo Ult, Break, Enrage, Legendary Chest)
  duckBgm(durMs, factor) {
    var ms = durMs || 900;
    var f = (typeof factor === 'number') ? factor : 0.50;
    this._bgmDuckMult = Math.max(0.25, Math.min(1.0, f));
    if (this._bgmActiveEl && this.bgmOn && !this._bgmFadeIv) {
      try { this._bgmActiveEl.volume = +(this._bgmBaseVol * this._bgmDuckMult).toFixed(3); } catch (e) {}
    }
    if (this._bgmDuckTimer) clearTimeout(this._bgmDuckTimer);
    var self = this;
    this._bgmDuckTimer = setTimeout(function() {
      self._bgmDuckTimer = null;
      self._bgmDuckMult = 1.0;
      if (self._bgmActiveEl && self.bgmOn && !self._bgmFadeIv) {
        try { self._bgmActiveEl.volume = self._bgmBaseVol; } catch (e) {}
      }
    }, ms);
  },

  syncExternalBgm(mode) {
    if (!this.bgmOn || typeof Audio === 'undefined') {
      if (this._bgmFadeIv) { clearInterval(this._bgmFadeIv); this._bgmFadeIv = null; }
      if (this._bgmActiveEl) { try { this._bgmActiveEl.pause(); } catch (e) {} this._bgmActiveEl = null; this._bgmActiveMode = null; }
      return;
    }
    var track = (mode === 'boss_rage' || mode === 'battle' || mode === 'victory') ? mode : 'hub';
    if (this._bgmMissing[track]) {
      if (this._bgmActiveEl) { try { this._bgmActiveEl.pause(); } catch (e) {} this._bgmActiveEl = null; this._bgmActiveMode = null; }
      return;
    }
    if (this._bgmActiveMode === track && this._bgmActiveEl) {
      if (this._bgmActiveEl.paused) this._bgmActiveEl.play().catch(function(){});
      return;
    }
    var self = this;
    var el = this._bgmEls[track];
    if (!el) {
      el = new Audio('assets/audio/bgm/' + track + '.mp3');
      el.loop = (track !== 'victory');
      el.volume = 0;
      el.preload = 'none';
      el.addEventListener('error', function() {
        self._bgmMissing[track] = true;
        if (self._bgmActiveEl === el) { self._bgmActiveEl = null; self._bgmActiveMode = null; }
      });
      this._bgmEls[track] = el;
    }
    var prev = this._bgmActiveEl;
    this._bgmActiveEl = el;
    this._bgmActiveMode = track;
    var p = el.play();
    if (p && p.catch) {
      p.catch(function() {
        if (self._bgmActiveEl === el) { self._bgmActiveEl = null; self._bgmActiveMode = null; }
      });
    }
    if (this._bgmFadeIv) {
      clearInterval(this._bgmFadeIv);
      this._bgmFadeIv = null;
      if (this._bgmPrevEl && this._bgmPrevEl !== el) {
        try { this._bgmPrevEl.pause(); this._bgmPrevEl.volume = 0; } catch (e) {}
      }
    }
    this._bgmPrevEl = prev;
    var step = 0;
    this._bgmFadeIv = setInterval(function() {
      step++;
      var k = Math.min(1, step / 12);
      var tgtVol = (self._bgmBaseVol || 0.24) * (self._bgmDuckMult || 1.0);
      if (prev && prev !== el) { try { prev.volume = Math.max(0, (1 - k) * tgtVol); } catch (e) {} }
      if (self._bgmActiveEl === el && self.bgmOn) { try { el.volume = Math.min(tgtVol, k * tgtVol); } catch (e) {} }
      if (k >= 1) {
        if (prev && prev !== el) { try { prev.pause(); } catch (e) {} }
        if (self._bgmFadeIv) { clearInterval(self._bgmFadeIv); self._bgmFadeIv = null; }
        self._bgmPrevEl = null;
      }
    }, 60);
  },
  setBiome(b) { this.bgmBiome = b || 'bg_lava'; },

  playBgmStep(stepIdx, mode, delaySec, biomeOverride) {
    if (!this.ctx) return;
    var s = stepIdx % 16;
    var d = delaySec || 0;
    var biome = biomeOverride || this.bgmBiome || 'bg_lava';

    if (mode === 'hub') {
      var arp = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 440.0,
                 261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23];
      var panH = (s % 2 === 0) ? -0.22 : 0.22;
      this.tone(arp[s], 0.62, 'triangle', 0.132, 0, d, true, { atk: 0.014, pan: panH, rev: 0.48 });
      this.tone(arp[s] * 2, 0.34, 'sine', 0.046, 0, d, true, { atk: 0.012, pan: -panH, rev: 0.52 });
      if (s % 4 === 0) {
        var drone = (s < 8) ? 146.83 : 130.81;
        this.tone(drone * 0.75, 1.65, 'sine', 0.125, 0, d, true, { atk: 0.05, rev: 0.34 });
        this.tone(drone, 1.60, 'sine', 0.145, 0, d, true, { atk: 0.04, rev: 0.38 });
        this.tone(drone * 1.5, 1.45, 'triangle', 0.078, 0, d, true, { atk: 0.04, rev: 0.42 });
      }
      if (s === 0 || s === 8) {
        this.tone(124, 0.14, 'sine', 0.115, 58, d, true, { rev: 0.22 });
      }
      return;
    }

    var rage = (mode === 'boss_rage');
    // v12.7: Crisp off-beat hi-hat & low sub-kick reinforcement for punchier battle groove
    if (s % 2 === 1) {
      this.noise(0.035, 6200, 2400, rage ? 0.042 : 0.028, d, true, { pan: (s % 4 === 1) ? -0.25 : 0.25 });
    }
    if (s === 0 || s === 8 || (rage && (s === 6 || s === 14))) {
      this.tone(rage ? 84 : 74, 0.13, 'sine', rage ? 0.15 : 0.11, 36, d, true, { rev: 0.14 });
    }
    var themes = {
      bg_lava: {
        bass: [146.83, 146.83, 155.56, 146.83, 130.81, 130.81, 155.56, 146.83,
               116.54, 116.54, 146.83, 130.81, 155.56, 146.83, 130.81, 116.54],
        lead: [293.66, 0, 311.13, 349.23, 293.66, 0, 261.63, 293.66,
               233.08, 0, 293.66, 311.13, 349.23, 392.0, 440.0, 0],
        pad:  [146.83, 116.54],
        leadType: 'sawtooth', leadCut: 2250, kickF: 126, snareF: 1950
      },
      bg_cryo: {
        bass: [110.0, 110.0, 130.81, 110.0, 98.0, 98.0, 130.81, 98.0,
               87.31, 87.31, 110.0, 130.81, 146.83, 130.81, 110.0, 98.0],
        lead: [440.0, 523.25, 659.25, 0, 587.33, 523.25, 440.0, 0,
               349.23, 440.0, 523.25, 0, 659.25, 587.33, 523.25, 0],
        pad:  [220.0, 174.61],
        leadType: 'triangle', leadCut: 2700, kickF: 114, snareF: 2650
      },
      bg_dragon: {
        bass: [164.81, 164.81, 196.0, 164.81, 146.83, 146.83, 164.81, 196.0,
               130.81, 130.81, 146.83, 164.81, 196.0, 220.0, 196.0, 146.83],
        lead: [329.63, 0, 392.0, 493.88, 440.0, 392.0, 329.63, 0,
               261.63, 293.63, 329.63, 392.0, 493.88, 587.33, 659.25, 0],
        pad:  [164.81, 130.81],
        leadType: 'sawtooth', leadCut: 2400, kickF: 132, snareF: 2100
      },
      bg_void: {
        bass: [123.47, 123.47, 146.83, 123.47, 116.54, 116.54, 164.81, 123.47,
               123.47, 146.83, 174.61, 146.83, 130.81, 123.47, 116.54, 123.47],
        lead: [369.99, 0, 440.0, 0, 523.25, 493.88, 369.99, 0,
               311.13, 0, 369.99, 440.0, 523.25, 0, 369.99, 0],
        pad:  [185.0, 130.81],
        leadType: 'sawtooth', leadCut: 2550, kickF: 118, snareF: 2050
      },
      bg_prime: {
        bass: [146.83, 146.83, 164.81, 146.83, 130.81, 130.81, 146.83, 164.81,
               110.0,  110.0,  130.81, 146.83, 164.81, 196.0,  164.81, 146.83],
        lead: [293.66, 0, 349.23, 440.0, 523.25, 440.0, 392.0, 0,
               329.63, 392.0, 440.0, 523.25, 587.33, 0, 523.25, 440.0],
        pad:  [146.83, 110.0],
        leadType: 'triangle', leadCut: 2600, kickF: 122, snareF: 1850
      }
    };
    var th = themes[biome] || themes.bg_lava;

    if (s === 0 || s === 8) {
      var pf = th.pad[s === 0 ? 0 : 1];
      this.tone(pf, 1.45, 'triangle', rage ? 0.12 : 0.10, 0, d, true, { atk: 0.05, cutoff: 1200, rev: 0.42 });
      this.tone(pf * 1.5, 1.35, 'sine', rage ? 0.075 : 0.064, 0, d, true, { atk: 0.06, rev: 0.46 });
    }

    var bf = th.bass[s];
    this.tone(bf, rage ? 0.21 : 0.25, 'sawtooth', rage ? 0.138 : 0.130, bf * 0.98, d, true, {
      cutoff: rage ? 1280 : 920, cutEnd: 380, rev: 0.16
    });
    if (rage) {
      // Mid-bass forged brass octave layer (220-340 Hz) so Boss Rage punches clearly on phone speakers!
      this.tone(bf * 2, 0.18, 'triangle', 0.105, bf * 1.98, d, true, {
        cutoff: 1320, cutEnd: 460, pan: (s % 2 === 0 ? -0.14 : 0.14), rev: 0.22
      });
    }

    if (th.lead[s] > 0) {
      var lf = th.lead[s] * (rage ? 1.5 : 1.0);
      var lPan = (s % 4 < 2) ? -0.22 : 0.22;
      this.tone(lf, rage ? 0.22 : 0.28, rage ? 'sawtooth' : th.leadType, rage ? 0.145 : 0.128, 0, d, true, {
        atk: 0.008, cutoff: rage ? th.leadCut * 1.15 : th.leadCut, cutEnd: 820, pan: lPan, rev: 0.44
      });
      this.tone(lf * 2, rage ? 0.15 : 0.19, 'sine', rage ? 0.052 : 0.042, 0, d, true, { atk: 0.008, pan: -lPan, rev: 0.48 });
    }

    if (s % 4 === 0 || (rage && (s === 6 || s === 10 || s === 14))) {
      this.tone(th.kickF + (rage ? 14 : 0), 0.11, 'sine', rage ? 0.20 : 0.19, 62, d, true, { rev: 0.14 });
    }

    if (s === 4 || s === 12) {
      this.noise(0.095, th.snareF, 640, rage ? 0.145 : 0.118, d, true, { pan: 0.14, rev: 0.28 });
      if (rage || biome === 'bg_lava') {
        this.tone(820, 0.09, 'triangle', 0.075, 520, d, true, { pan: -0.20, rev: 0.38 });
      }
    } else if (s % 2 === 1) {
      this.noise(0.034, 3800, 1900, rage ? 0.056 : 0.044, d, true, { pan: -0.18 });
    }
  },

  resonance(pan) {
    if (!this.sfxOn) return;
    this.init();
    var p = typeof pan === 'number' ? pan : 0;
    this.tone(220, 0.42, 'triangle', 0.16, 220, 0.00, false, { atk: 0.014, cutoff: 1450, pan: p * 0.4, rev: 0.46 });
    this.tone(330, 0.44, 'triangle', 0.14, 330, 0.04, false, { atk: 0.012, cutoff: 1850, pan: -p * 0.3, rev: 0.50 });
    this.tone(659.25, 0.34, 'sine',  0.12, 659.25, 0.08, false, { atk: 0.008, pan: p * 0.5, rev: 0.58 });
    this.tone(987.77, 0.30, 'sine',  0.09, 1046.5, 0.13, false, { atk: 0.006, pan: -p * 0.5, rev: 0.62 });
  },

  chestFanfare(tier) {
    if (!this.sfxOn) return;
    this.init();
    var lv = tier || 1;
    // Woody chest knock + bright rarity chord swell (anti-clipped through master bus)
    this.tone(175, 0.11, 'sine', 0.22, 82, 0.00, false, { rev: 0.18 });
    if (lv >= 3) {
      // Legendary brass-like sawtooth swell through opening lowpass + high bell sparkles
      var notes = [261.63, 392.00, 523.25, 659.25];
      for (var i = 0; i < notes.length; i++) {
        this.tone(notes[i], 0.62, 'sawtooth', 0.095, notes[i], 0.06 + i * 0.035, false, {
          atk: 0.035, cutoff: 420, cutEnd: 2900, pan: (i - 1.5) * 0.22, rev: 0.56
        });
      }
      this.tone(1046.5, 0.34, 'sine', 0.10, 1046.5, 0.24, false, { atk: 0.008, pan: -0.35, rev: 0.62 });
      this.tone(1318.5, 0.38, 'sine', 0.09, 1318.5, 0.32, false, { atk: 0.008, pan: 0.35, rev: 0.66 });
    } else if (lv === 2) {
      // Epic warm fifth chord with detuned triangles
      this.tone(293.66, 0.44, 'triangle', 0.14, 293.66, 0.06, false, { atk: 0.015, cutoff: 1700, pan: -0.25, rev: 0.48 });
      this.tone(440.00, 0.46, 'triangle', 0.13, 440.00, 0.10, false, { atk: 0.015, cutoff: 1950, pan: 0.25, rev: 0.52 });
      this.tone(587.33, 0.36, 'sine',     0.11, 587.33, 0.16, false, { atk: 0.010, pan: 0, rev: 0.56 });
    } else {
      // Standard crisp 3-note chime
      this.tone(523.25, 0.22, 'triangle', 0.13, 523.25, 0.06, false, { atk: 0.008, cutoff: 1800, pan: -0.18, rev: 0.36 });
      this.tone(659.25, 0.24, 'triangle', 0.12, 659.25, 0.13, false, { atk: 0.008, cutoff: 2000, pan: 0.18, rev: 0.40 });
      this.tone(783.99, 0.28, 'sine',     0.11, 783.99, 0.20, false, { atk: 0.008, pan: 0, rev: 0.44 });
    }
  },

  trophyFanfare(isEquip) {
    if (!this.sfxOn) return;
    this.init();
    if (isEquip) {
      // Crisp royal banner equip snap: warm horn fifth + high sparkle
      this.tone(220.00, 0.34, 'triangle', 0.14, 220.00, 0.00, false, { atk: 0.015, cutoff: 1500, pan: -0.22, rev: 0.44 });
      this.tone(329.63, 0.38, 'triangle', 0.13, 329.63, 0.04, false, { atk: 0.015, cutoff: 1850, pan: 0.22, rev: 0.48 });
      this.tone(659.25, 0.28, 'sine',     0.10, 659.25, 0.09, false, { atk: 0.008, pan: 0.0, rev: 0.52 });
      return;
    }
    // Hall of Fame Medal Claim: regal low drum + brass swell + 4-note gold arpeggio
    this.tone(130.81, 0.26, 'sine', 0.22, 65.4, 0.00, false, { rev: 0.30 });
    var horn = [196.00, 293.66, 392.00];
    for (var i = 0; i < horn.length; i++) {
      this.tone(horn[i], 0.72, 'sawtooth', 0.088, horn[i], 0.04 + i * 0.03, false, {
        atk: 0.04, cutoff: 380, cutEnd: 2450, pan: (i - 1) * 0.28, rev: 0.58
      });
    }
    var bells = [587.33, 739.99, 880.00, 1174.66];
    for (var j = 0; j < bells.length; j++) {
      this.tone(bells[j], 0.34, 'sine', 0.095, bells[j], 0.14 + j * 0.075, false, {
        atk: 0.008, pan: (j - 1.5) * 0.24, rev: 0.62
      });
    }
  },

  // v17.6 (3.4): DMC5 Dynamic Style-Reactive Percussion & Forge Anvil Drive Layer (0 KB!)
  setStyleRank(idx) {
    this.styleRankIdx = Math.max(0, Math.min(6, Math.round(Number(idx) || 0)));
  },

  playStyleDriveStep(stepIdx, styleIdx) {
    if (!this.ctx || !this.bgmOn || styleIdx < 4) return;
    var s = stepIdx % 16;
    var isSSS = (styleIdx >= 6);
    var isSS = (styleIdx >= 5);
    if (s % 2 === 1) {
      this.noise(0.028, 7200, 3200, isSSS ? 0.052 : (isSS ? 0.042 : 0.032), 0, true, { pan: (s % 4 === 1) ? -0.35 : 0.35 });
    }
    if (isSS && (s === 4 || s === 12)) {
      this.tone(880, 0.09, 'triangle', 0.068, 1320, 0, true, { pan: (s === 4) ? -0.28 : 0.28, rev: 0.32 });
    }
    if (isSSS) {
      if (s === 0 || s === 8) this.tone(92, 0.11, 'sine', 0.11, 42, 0, true, { rev: 0.12 });
      var sssNotes = [587.33, 0, 880, 0, 1174.66, 0, 880, 659.25];
      var sn = sssNotes[s % 8];
      if (sn > 0) this.tone(sn, 0.10, 'sine', 0.044, sn * 1.01, 0, true, { pan: (s % 2 === 0 ? -0.3 : 0.3), rev: 0.44 });
    }
  },

  startBgmLoop() {
    var self = this;
    function step() {
      var mp3Playing = Boolean(self._bgmActiveEl && !self._bgmActiveEl.paused && self._bgmActiveEl.readyState >= 2);
      if (self.bgmOn && self.ctx && self.ctx.state === 'running') {
        if (!mp3Playing) {
          self.playBgmStep(self.bgmStep, self.bgmMode, 0);
        }
        if ((self.bgmMode === 'battle' || self.bgmMode === 'boss_rage') && (self.styleRankIdx || 0) >= 4) {
          self.playStyleDriveStep(self.bgmStep, self.styleRankIdx);
        }
        self.bgmStep++;
      }
      var ms = self.bgmMode === 'boss_rage' ? 185 : (self.bgmMode === 'battle' ? ((self.styleRankIdx || 0) >= 6 ? 195 : 230) : 420);
      self.bgmTimer = setTimeout(step, ms);
    }
    if (this.bgmTimer) clearTimeout(this.bgmTimer);
    this.bgmTimer = setTimeout(step, 360);
  }
};
