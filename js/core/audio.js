// === js/core/audio.js ===
/* ============================================================================
   AUDIO ENGINE v4.0 (v18.4.1 — Dark-Fantasy Forged Acoustics)
   - Separate sfxBus & bgmBus feeding a Brickwall Master Limiter (zero clipping!)
   - Zero 8-bit square/sawtooth chiptune, zero toy xylophones, zero harsh buzz
   - Inharmonic forged-steel modal rings, deep sub-bass drops, warm hall reverb
   - Per-sound cooldowns & voice discipline for clean 3x battle speed on Android
   ============================================================================ */
window.FCL = window.FCL || {};

FCL.AUDIO = {
  ctx: null,
  master: null,
  sfxBus: null,
  bgmBus: null,
  masterLp: null,
  comp: null,
  reverb: null,
  reverbSend: null,
  noiseBuf: null,
  sfxOn: true,
  bgmOn: true,
  sfxVol: 0.85,
  bgmVol: 0.75,
  buffers: {},
  bgmTimer: null,
  bgmStep: 0,
  bgmMode: 'hub',      // 'hub' | 'battle' | 'boss_rage' | 'victory'
  styleRankIdx: 0,     // 0..6
  bgmBiome: 'bg_lava', // 'bg_lava' | 'bg_cryo' | 'bg_dragon' | 'bg_void' | 'bg_prime'
  _lastPlay: {},
  _coinStep: 0,
  _coinAt: 0,
  _visBound: false,
  _bgmEls: {},
  _bgmMissing: {},
  _bgmActiveMode: null,
  _bgmActiveEl: null,
  _bgmPrevEl: null,
  _bgmFadeIv: null,
  _bgmPausedByVis: false,
  _bgmBaseVol: 0.36,
  _bgmDuckMult: 1.0,
  _bgmDuckTimer: null,
  _bgmWantMode: null,
  _voiceEnds: [],
  _maxVoices: 14,

  _acquireVoice(delaySec, durSec, isCritical) {
    if (!this.ctx) return false;
    var cur = this.ctx.currentTime || 0;
    var s0 = cur + Math.max(0, delaySec || 0);
    var e0 = s0 + Math.max(0.04, durSec || 0.18);
    var spans = this._voiceEnds;
    var keep = [];
    var overlap = 0;
    for (var i = 0; i < spans.length; i++) {
      var sp = spans[i];
      if (sp[1] > cur) {
        keep.push(sp);
        if (sp[0] <= s0 && sp[1] > s0) overlap++;
      }
    }
    this._voiceEnds = keep;
    var cap = isCritical ? (this._maxVoices + 4) : this._maxVoices;
    if (overlap >= cap) return false;
    keep.push([s0, e0]);
    return true;
  },

  init(customCtx) {
    if (customCtx) {
      this.ctx = customCtx;
      this._voiceEnds = [];
      this.setupBus();
      this.preloadSfx();
      return;
    }
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        var selfR = this;
        this.ctx.resume().then(function() { if (selfR.shouldRunBgmLoop()) selfR.startBgmLoop(); }).catch(function() {});
      }
      if (this.bgmOn && this._bgmWantMode && (!this._bgmActiveEl || this._bgmActiveEl.paused)) {
        this.syncExternalBgm(this._bgmWantMode);
      }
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

  setAppPaused(paused) {
    this._appPaused = Boolean(paused);
    if (paused) {
      this.stopBgmLoop();
      if (this.stopHistoryDrone) this.stopHistoryDrone(0.25);
      if (this.stopBiomeAmbience) this.stopBiomeAmbience(0.22);
      if (this.ctx && this.ctx.suspend) { try { this.ctx.suspend().catch(function() {}); } catch (e) {} }
      if (this._bgmActiveEl && !this._bgmActiveEl.paused) {
        this._bgmPausedByVis = true;
        try { this._bgmActiveEl.pause(); } catch (e) {}
      }
    } else {
      var self = this;
      if (this.ctx && this.ctx.resume) {
        try {
          var rp = this.ctx.resume();
          if (rp && rp.then) rp.then(function() { if (self.shouldRunBgmLoop()) self.startBgmLoop(); }).catch(function() {});
        } catch (e) {}
      }
      if (this._bgmPausedByVis && this.bgmOn && this._bgmActiveEl) {
        this._bgmPausedByVis = false;
        try { this._bgmActiveEl.play().catch(function() {}); } catch (e) {}
      }
      if (this.shouldRunBgmLoop()) this.startBgmLoop();
    }
  },

  // Warm stone-cathedral / forge-hall impulse response (darkened tail, zero metallic ring)
  makeForgeImpulse(sr) {
    var dur = 1.15;
    var len = Math.floor(sr * dur);
    var ir = this.ctx.createBuffer(2, len, sr);
    var seeds = [2029, 8861];
    var taps = [[0.018, 0.044, 0.079], [0.026, 0.056, 0.094]];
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
        var env = Math.pow(1 - t, 2.85);
        var er = 0;
        if (i === t0) er = 0.50;
        else if (i === t1) er = 0.30;
        else if (i === t2) er = 0.18;
        var damp = 0.16 + (1 - t) * 0.24;
        lp += (r * env * 0.42 - lp) * damp;
        data[i] = lp + er;
      }
    }
    return ir;
  },

  setupBus() {
    if (!this.ctx) return;
    try {
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.92;

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.sfxOn ? +(0.90 * (typeof this.sfxVol === 'number' ? this.sfxVol : 0.85)).toFixed(3) : 0;
      this.sfxBus.connect(this.master);

      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.value = this.bgmOn ? +(0.52 * (typeof this.bgmVol === 'number' ? this.bgmVol : 0.75)).toFixed(3) : 0;
      this.bgmBus.connect(this.master);

      var tail = this.master;

      // Dark-fantasy EQ: warm iron body (+1.6 dB @ 125 Hz), tame harsh phone-speaker 2.8 kHz (-2.4 dB)
      if (this.ctx.createBiquadFilter) {
        var body = this.ctx.createBiquadFilter();
        body.type = 'lowshelf';
        body.frequency.value = 125;
        body.gain.value = 1.6;
        tail.connect(body);

        var tame = this.ctx.createBiquadFilter();
        tame.type = 'peaking';
        tame.frequency.value = 2800;
        tame.Q.value = 1.1;
        tame.gain.value = -2.4;
        body.connect(tame);

        this.masterLp = this.ctx.createBiquadFilter();
        this.masterLp.type = 'lowpass';
        this.masterLp.frequency.value = 16000;
        this.masterLp.Q.value = 0.65;
        tame.connect(this.masterLp);
        tail = this.masterLp;
      }

      // Hard Brickwall Limiter — zero digital clipping even on rapid taps or 3x AoE combos!
      if (this.ctx.createDynamicsCompressor) {
        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.value = -3.0;
        this.comp.knee.value = 3.0;
        this.comp.ratio.value = 20.0;
        this.comp.attack.value = 0.001;
        this.comp.release.value = 0.085;
        tail.connect(this.comp);
        this.comp.connect(this.ctx.destination);
      } else {
        tail.connect(this.ctx.destination);
      }

      var sr = this.ctx.sampleRate || 44100;
      if (this.ctx.createConvolver) {
        try {
          this.reverbSend = this.ctx.createGain();
          this.reverbSend.gain.value = 0.30;
          this.reverb = this.ctx.createConvolver();
          this.reverb.buffer = this.makeForgeImpulse(sr);
          var revLp = this.ctx.createBiquadFilter();
          revLp.type = 'lowpass';
          revLp.frequency.value = 2400;
          this.reverbSend.connect(this.reverb);
          this.reverb.connect(revLp);
          revLp.connect(this.master);
        } catch (eR) {
          this.reverbSend = null;
        }
      }

      // Warm pink-tilted noise buffer (less hiss, heavier rock/fire/steel texture!)
      var len = Math.floor(sr * 1.4);
      var nb = this.ctx.createBuffer(1, len, sr);
      var ch = nb.getChannelData(0);
      var b0 = 0, b1 = 0, b2 = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        ch[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.45));
      }
      this.noiseBuf = nb;
    } catch (e) {
      this.master = this.ctx.destination;
      this.sfxBus = this.master;
      this.bgmBus = this.master;
    }
  },

  out(isBgm) {
    if (isBgm) return this.bgmBus || this.master || (this.ctx && this.ctx.destination);
    return this.sfxBus || this.master || (this.ctx && this.ctx.destination);
  },

  routeOut(node, pan, revAmt, isBgm) {
    var dst = this.out(isBgm);
    if (!dst || !this.ctx) return;
    var p = (typeof pan === 'number' && isFinite(pan)) ? Math.max(-0.82, Math.min(0.82, pan)) : 0;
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
        var busScale = isBgm
          ? (this.bgmOn ? (typeof this.bgmVol === 'number' ? this.bgmVol : 0.75) * 0.45 : 0)
          : (this.sfxOn ? (typeof this.sfxVol === 'number' ? this.sfxVol : 0.85) * 0.82 : 0);
        rg.gain.value = Math.min(0.65, revAmt * busScale);
        outNode.connect(rg);
        rg.connect(this.reverbSend);
      } catch (eRv) {}
    }
  },

  canPlay(tag, minMs) {
    if (!minMs) return true;
    if (this.ctx && typeof this.ctx.startRendering === 'function') return true;
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var prev = this._lastPlay[tag];
    if (prev !== undefined && (now - prev) < minMs) return false;
    this._lastPlay[tag] = now;
    return true;
  },

  preloadSfx() {
    if (typeof fetch !== 'function') return;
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

  // Anti-clipping buffer playback with per-sample cooldown & dark-fantasy tone conditioning!
  playBuf(name, vol, rate, delaySec, pan, revAmt) {
    if (!this.sfxOn || !this.ctx) return false;
    var minGap = (name === 'crush' || name === 'anvil' || name === 'parry') ? 65 : 95;
    if (!delaySec && !this.canPlay('buf_' + name, minGap)) return true;
    var buf = this.buffers[name];
    if (!buf) {
      if (name === 'horn') { this.warHorn(vol || 0.48, rate || 1.0, delaySec || 0, pan || 0); return true; }
      return false;
    }
    if (!this._acquireVoice(delaySec || 0, (buf.duration || 0.4) / Math.max(0.5, rate || 1.0), true)) return true;
    try {
      var t0 = this.ctx.currentTime + (delaySec || 0);
      var src = this.ctx.createBufferSource();
      var g = this.ctx.createGain();
      src.buffer = buf;

      // v18.4.2: horn.wav is natively mastered dark-fantasy multi-brass — play clean with gentle pitch clamp
      if (name === 'horn') {
        src.playbackRate.value = Math.max(0.75, Math.min(1.12, rate || 1.0));
        g.gain.value = Math.min(0.66, (vol || 0.50) * 0.92);
        src.connect(g);
        this.routeOut(g, pan || 0, (revAmt !== undefined) ? revAmt : 0.34, false);
        src.start(t0);
        return true;
      }

      src.playbackRate.value = rate || 1.0;
      g.gain.value = Math.min(0.76, (vol || 0.48) * 0.88);
      src.connect(g);
      this.routeOut(g, pan || 0, (revAmt !== undefined) ? revAmt : 0.30, false);
      src.start(t0);
      return true;
    } catch (e) { return false; }
  },

  // Strict zero-chiptune tone generator: forces sine/triangle only (NEVER square/sawtooth!)
  tone(freq, dur, type, vol, slide, delaySec, isBgm, opts) {
    if ((!isBgm && !this.sfxOn) || (isBgm && !this.bgmOn) || !this.ctx) return;
    if (!this._acquireVoice(delaySec || 0, dur || 0.15, false)) return;
    try {
      var now = this.ctx.currentTime + (delaySec || 0);
      var o = opts || {};
      var osc = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      var safeType = (type === 'sine' || type === 'triangle') ? type : 'triangle';
      osc.type = safeType;
      osc.frequency.setValueAtTime(Math.max(32, freq), now);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(32, slide), now + dur);

      var peak = Math.min(0.48, Math.max(0.001, vol || 0.12));
      var atk = o.atk || 0.006;
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(peak, now + Math.min(atk, dur * 0.28));
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      var head = osc;
      var cut = o.cutoff || (safeType === 'triangle' ? Math.min(2600, Math.max(420, freq * 3.2)) : 0);
      if (cut > 0 && this.ctx.createBiquadFilter) {
        var flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.Q.value = o.q || 0.9;
        flt.frequency.setValueAtTime(cut, now);
        if (o.cutEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(120, o.cutEnd), now + dur);
        head.connect(flt);
        head = flt;
      }
      head.connect(g);
      this.routeOut(g, o.pan || 0, o.rev || 0, Boolean(isBgm));
      osc.start(now);
      osc.stop(now + dur + 0.04);
    } catch (e) {}
  },

  noise(dur, fStart, fEnd, vol, delaySec, isBgm, opts) {
    if ((!isBgm && !this.sfxOn) || (isBgm && !this.bgmOn) || !this.ctx || !this.noiseBuf) return;
    if (!this._acquireVoice(delaySec || 0, dur || 0.12, false)) return;
    try {
      var now = this.ctx.currentTime + (delaySec || 0);
      var o = opts || {};
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      var flt = this.ctx.createBiquadFilter();
      flt.type = o.filterType || 'bandpass';
      flt.Q.value = o.q || 1.1;
      flt.frequency.setValueAtTime(fStart || 1200, now);
      if (fEnd) flt.frequency.exponentialRampToValueAtTime(Math.max(90, fEnd), now + dur);
      var g = this.ctx.createGain();
      var peak = Math.min(0.42, Math.max(0.001, vol || 0.12));
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + Math.min(0.006, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      this.routeOut(g, o.pan || 0, o.rev || 0, Boolean(isBgm));
      src.start(now);
      src.stop(now + dur + 0.04);
    } catch (e) {}
  },

  // Deep sub-bass punch helper (gives real physical weight on Android speakers without clipping)
  subDrop(f0, f1, dur, vol, delaySec, pan) {
    this.tone(f0 || 110, dur || 0.26, 'sine', Math.min(0.40, vol || 0.26), f1 || 38, delaySec || 0, false, {
      atk: 0.008, pan: pan || 0, rev: 0.12
    });
  },

  // Inharmonic forged-steel modal ring (real iron acoustics 1.0 : 2.71 : 4.18 — NEVER a toy xylophone!)
  ironRing(baseHz, dur, vol, delaySec, pan, rev) {
    var f = baseHz || 310;
    var d = dur || 0.34;
    var v = vol || 0.11;
    var dl = delaySec || 0;
    var p = pan || 0;
    var rv = (rev !== undefined) ? rev : 0.44;
    this.tone(f, d, 'triangle', v, f * 0.992, dl, false, { atk: 0.003, cutoff: f * 2.8, pan: p, rev: rv });
    this.tone(f * 2.71, d * 0.62, 'sine', v * 0.46, f * 2.69, dl + 0.002, false, { atk: 0.002, pan: -p * 0.5, rev: rv });
    this.tone(f * 4.18, d * 0.36, 'sine', v * 0.22, f * 4.15, dl + 0.003, false, { atk: 0.002, pan: p * 0.6, rev: rv });
  },

  // Warm dark-fantasy war horn (deep cello/brass resonance — zero buzzy sawtooth fart!)
  warHorn(vol, rate, delaySec, pan) {
    var f = 110.0 * (rate || 1.0); // A2 / deep forged horn
    var v = Math.min(0.28, (vol || 0.45) * 0.42);
    var dl = delaySec || 0;
    var p = pan || 0;
    this.tone(f, 0.88, 'triangle', v, f * 0.985, dl, false, { atk: 0.065, cutoff: 420, cutEnd: 240, pan: p, rev: 0.55 });
    this.tone(f * 1.5, 0.78, 'sine', v * 0.68, f * 1.49, dl + 0.025, false, { atk: 0.075, pan: -p * 0.3, rev: 0.58 });
    this.tone(f * 0.5, 0.95, 'sine', v * 0.85, f * 0.49, dl, false, { atk: 0.055, pan: 0, rev: 0.30 });
    this.noise(0.45, 520, 220, v * 0.32, dl + 0.03, false, { filterType: 'bandpass', q: 2.2, pan: p, rev: 0.42 });
  },

  vfxSfx(vfx, pan) {
    if (vfx === 'backstab_blink')   return this.blinkSlash(pan);
    if (vfx === 'chain_pull')       return this.chainWhip(pan);
    if (vfx === 'ice_pillars')      return this.iceShatterPillar(pan);
    if (vfx === 'blade_rain')       return this.bladeRain(pan);
    if (vfx === 'orbital_rift')     return this.orbitalRift(pan);
    if (vfx === 'elemental_vortex') return this.elementalVortex(pan);
    if (!this.canPlay('vfx_' + vfx, 75)) return;
    var p = pan || 0;
    if (vfx === 'frostbolt' || vfx === 'blizzard') {
      this.ironRing(780, 0.24, 0.075, 0, p, 0.46);
      this.noise(0.22, 2600, 900, 0.10, 0, false, { pan: p, rev: 0.34 });
    } else if (vfx === 'fireball' || vfx === 'meteor' || vfx === 'bomb') {
      this.subDrop(118, 42, 0.30, 0.24, 0, p);
      this.noise(0.32, 680, 160, 0.16, 0, false, { filterType: 'lowpass', pan: p, rev: 0.34 });
    } else if (vfx === 'lightning' || vfx === 'storm') {
      this.zap(p);
      this.noise(0.18, 2200, 480, 0.11, 0.02, false, { pan: p, rev: 0.34 });
    } else if (vfx === 'voidorb' || vfx === 'voidwave') {
      this.subDrop(136, 46, 0.36, 0.22, 0, p);
      this.tone(207.65, 0.34, 'sine', 0.10, 92.5, 0.03, false, { pan: p, rev: 0.56 });
    } else if (vfx === 'spear') {
      this.ironRing(460, 0.18, 0.085, 0, p, 0.28);
      this.noise(0.14, 1900, 520, 0.10, 0, false, { pan: p, rev: 0.22 });
    } else if (vfx === 'lightbeam' || vfx === 'support') {
      this.tone(392.0, 0.28, 'sine', 0.10, 587.33, 0, false, { atk: 0.02, pan: p, rev: 0.52 });
      this.tone(587.33, 0.30, 'sine', 0.075, 783.99, 0.04, false, { atk: 0.02, pan: -p * 0.4, rev: 0.54 });
    } else {
      this.whoosh(p);
    }
  },

  // Crisp stone-and-iron UI tactile click (Darkest Dungeon / Diablo IV weight, zero harsh ping!)
  click() {
    if (FCL.MOBILE && FCL.MOBILE.tap) FCL.MOBILE.tap();
    if (!this.canPlay('click', 45)) return;
    var j = 0.94 + Math.random() * 0.12;
    this.noise(0.024, 1650 * j, 580, 0.12, 0, false, { q: 1.5, rev: 0.08 });
    this.tone(142 * j, 0.036, 'triangle', 0.14, 58, 0, false, { cutoff: 480, rev: 0.06 });
  },

  tab(delaySec) {
    if (!delaySec && FCL.MOBILE && FCL.MOBILE.tap) FCL.MOBILE.tap();
    if (!delaySec && !this.canPlay('tab', 45)) return;
    var dl = delaySec || 0;
    var j = 0.96 + Math.random() * 0.08;
    // Ultra-crisp 18ms tactile forged click + subtle brushed steel slide (non-fatiguing on phone speakers)
    this.tone(780 * j, 0.022, 'sine', 0.11, 310 * j, dl, false, { atk: 0.002, cutoff: 1400, rev: 0.08 });
    this.noise(0.036, 1200 * j, 1620 * j, 0.065, dl, false, { q: 1.4, rev: 0.10 });
    this.tone(174 * j, 0.048, 'triangle', 0.095, 224 * j, dl, false, { cutoff: 580, rev: 0.12 });
  },

  coin(delaySec) {
    if (!delaySec && !this.canPlay('coin', 45)) return;
    var dl = delaySec || 0;
    var now = Date.now();
    if (!delaySec && (now - this._coinAt > 520)) this._coinStep = 0;
    if (!delaySec) this._coinAt = now;
    // Bright pentatonic pitch-climbing cascade (C5 -> D5 -> E5 -> G5 -> A5 -> C6)
    var scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    var step = this._coinStep++;
    var f = scale[Math.min(scale.length - 1, step)];
    var cp = (step % 2 === 0) ? -0.26 : 0.26;
    this.tone(f, 0.13, 'sine', 0.175, f * 1.006, dl, false, { atk: 0.003, pan: cp, rev: 0.26 });
    this.tone(f * 2.0, 0.095, 'triangle', 0.058, f * 2.01, dl + 0.004, false, { atk: 0.002, cutoff: 2200, pan: -cp * 0.5, rev: 0.30 });
  },

  upgradePop(isMilestone, delaySec) {
    if (!delaySec && !this.canPlay('upg_pop', 75)) return;
    if (!delaySec && FCL.MOBILE) { if (isMilestone) FCL.MOBILE.crit(); else FCL.MOBILE.tap(); }
    var dl = delaySec || 0;
    if (isMilestone) {
      var arp = [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < arp.length; i++) {
        var pan = -0.24 + (i / 3) * 0.48;
        this.tone(arp[i], 0.16, 'triangle', 0.11, arp[i] * 1.005, dl + i * 0.055, false, { atk: 0.004, cutoff: 2100, pan: pan, rev: 0.38 });
      }
      this.subDrop(130, 62, 0.18, 0.18, dl, 0);
    } else {
      this.tone(523.25, 0.09, 'triangle', 0.165, 528, dl, false, { atk: 0.003, cutoff: 1800, pan: -0.14, rev: 0.22 });
      this.tone(783.99, 0.12, 'triangle', 0.175, 790, dl + 0.075, false, { atk: 0.003, cutoff: 2100, pan: 0.14, rev: 0.28 });
    }
  },

  hit(heavy, pan, comboStep) {
    if (FCL.MOBILE) { if (heavy) FCL.MOBILE.crit(); else FCL.MOBILE.hit(); }
    if (!this.canPlay('hit', 70)) return;
    var p = (typeof pan === 'number' && Math.abs(pan) > 0.05) ? pan : 0.28;
    var cMul = (comboStep && comboStep > 1) ? Math.pow(2, Math.min(4, comboStep - 1) * 0.65 / 12) : 1.0;
    var j = (0.94 + Math.random() * 0.12) * cMul;
    var played = this.playBuf('crush', heavy ? 0.64 : 0.50, (heavy ? 0.88 : 1.02) * j, 0, p, 0.28);
    // Single clean sub-thump + iron impact grit (zero toy high triangle ping!)
    this.subDrop(heavy ? 128 : 148, 42, heavy ? 0.18 : 0.14, heavy ? 0.28 : 0.20, 0, -p * 0.25);
    if (!played) {
      this.noise(0.12, heavy ? 1500 : 1250, 320, heavy ? 0.22 : 0.17, 0, false, { pan: p, rev: 0.24 });
    }
  },

  crit(pan, comboStep) {
    if (!this.canPlay('crit', 75)) return;
    var p = (typeof pan === 'number' && Math.abs(pan) > 0.05) ? pan : 0.35;
    var cMul = (comboStep && comboStep > 1) ? Math.pow(2, Math.min(4, comboStep - 1) * 0.65 / 12) : 1.0;
    var j = (0.95 + Math.random() * 0.10) * cMul;
    var played = this.playBuf('anvil', 0.68, 1.02 * j, 0, p, 0.42);
    this.subDrop(142 * j, 40, 0.22, 0.32, 0, 0);
    if (!played) {
      this.ironRing(360 * j, 0.28, 0.13, 0, p, 0.40);
      this.noise(0.14, 1800, 420, 0.18, 0, false, { pan: -p * 0.4, rev: 0.28 });
    }
  },

  lethalWarn(pan) {
    if (!this.sfxOn || !this.canPlay('lethal', 1800)) return;
    var p = (typeof pan === 'number') ? pan : 0.3;
    this.subDrop(110, 58, 0.24, 0.24, 0, p);
    this.ironRing(233.08, 0.34, 0.095, 0.06, -p * 0.3, 0.46);
  },

  quenchBurst() {
    if (!this.canPlay('quench', 140)) return;
    this.playBuf('anvil', 0.68, 0.96, 0, -0.25, 0.50);
    this.playBuf('parry', 0.52, 1.12, 0.06, 0.25, 0.46);
    this.playBuf('sfx_molten_sizzle', 0.46, 1.0, 0.03, 0, 0.44);
    this.subDrop(120, 38, 0.32, 0.28, 0, 0);
    this.noise(0.42, 3200, 680, 0.20, 0.02, false, { filterType: 'bandpass', q: 0.9, pan: 0, rev: 0.52 });
  },

  weakHit(pan) {
    if (!this.canPlay('weak', 75)) return;
    var p = (typeof pan === 'number') ? pan : 0.28;
    this.playBuf('parry', 0.62, 1.18, 0, p, 0.44);
    this.subDrop(134, 44, 0.18, 0.22, 0, p);
  },

  // Stage R2: Click-free 36-52ms BGM micro-silence on heavy crits / part breaks / parries (Hades impact punch!)
  impactMicroSilence(durMs) {
    if (!this.bgmOn || !this.canPlay('imp_msil', 130)) return false;
    var ms = Math.max(26, Math.min(68, Number(durMs) || 38));
    var self = this;
    try {
      if (this.ctx && this.bgmBus && this.bgmBus.gain && this.ctx.state === 'running') {
        var now = this.ctx.currentTime;
        var baseG = +(0.52 * (typeof this.bgmVol === 'number' ? this.bgmVol : 0.75)).toFixed(3);
        this.bgmBus.gain.cancelScheduledValues(now);
        this.bgmBus.gain.setValueAtTime(Math.max(0.01, this.bgmBus.gain.value || baseG), now);
        this.bgmBus.gain.linearRampToValueAtTime(Math.max(0.008, baseG * 0.14), now + 0.008);
        this.bgmBus.gain.setValueAtTime(Math.max(0.008, baseG * 0.14), now + ms / 1000);
        this.bgmBus.gain.linearRampToValueAtTime(baseG, now + ms / 1000 + 0.055);
      }
      if (this._bgmActiveEl && !this._bgmFadeIv) {
        var el = this._bgmActiveEl;
        el.volume = +(this._getEffectiveBgmVol() * 0.18).toFixed(3);
        if (this._impSilTimer) clearTimeout(this._impSilTimer);
        this._impSilTimer = setTimeout(function() {
          self._impSilTimer = null;
          if (self._bgmActiveEl && self.bgmOn && !self._bgmFadeIv) {
            try { self._bgmActiveEl.volume = self._getEffectiveBgmVol(); } catch (e) {}
          }
        }, ms + 24);
      }
      return true;
    } catch (e) { return false; }
  },

  pulseLowPass(cutoffHz, durSec) {
    if (!this.ctx || !this.masterLp) return;
    try {
      var now = this.ctx.currentTime;
      var f0 = Math.max(260, Math.min(3600, cutoffHz || 640));
      var d = Math.max(0.15, Math.min(1.4, durSec || 0.45));
      this.masterLp.frequency.cancelScheduledValues(now);
      this.masterLp.frequency.setValueAtTime(this.masterLp.frequency.value || 16000, now);
      this.masterLp.frequency.exponentialRampToValueAtTime(f0, now + 0.035);
      this.masterLp.frequency.exponentialRampToValueAtTime(16000, now + d);
    } catch (e) {}
  },

  mythicDomainDrop(heroId) {
    if (!this.sfxOn || !this.canPlay('mythic_drop', 220)) return;
    this.init();
    if (!this.ctx || !this.sfxBus) return;
    this.duckBgm(520, 0.22);
    this.pulseLowPass(520, 0.58);
    if (FCL.MOBILE && FCL.MOBILE.vibrate) { try { FCL.MOBILE.vibrate([38, 40, 68]); } catch (e) {} }
    this.subDrop(112, 30, 0.46, 0.38, 0, 0);
    if (heroId === 'chronos_zero') {
      this.ironRing(587.33, 0.42, 0.10, 0.02, -0.25, 0.54);
      this.ironRing(440.0, 0.48, 0.09, 0.09, 0.25, 0.56);
    } else if (heroId === 'morra') {
      this.noise(0.32, 1400, 260, 0.15, 0.02, false, { pan: 0, rev: 0.48 });
      this.tone(185.0, 0.40, 'triangle', 0.11, 138.59, 0.03, false, { cutoff: 640, rev: 0.52 });
    } else {
      this.playBuf('anvil', 0.62, 0.84, 0, 0, 0.48);
      this.warHorn(0.36, 0.82, 0.04, 0);
    }
  },

  mythicPullChime() {
    if (!this.sfxOn || !this.canPlay('mythic_pull', 250)) return;
    this.init();
    if (!this.ctx || !this.sfxBus) return;
    this.duckBgm(960, 0.20);
    if (FCL.MOBILE && FCL.MOBILE.vibrate) { try { FCL.MOBILE.vibrate([45, 45, 70, 40, 110]); } catch (e) {} }
    this.playBuf('anvil', 0.58, 0.90, 0, 0, 0.50);
    this.subDrop(108, 34, 0.54, 0.36, 0, 0);
    // Deep majestic D-minor/fifth cathedral swell (zero toy arpeggio!)
    var chord = [146.83, 220.0, 293.66, 440.0];
    for (var i = 0; i < chord.length; i++) {
      var d = 0.06 + i * 0.075;
      var pan = (i - 1.5) * 0.24;
      this.tone(chord[i], 0.72, 'triangle', 0.095, chord[i], d, false, { atk: 0.04, cutoff: 1250, pan: pan, rev: 0.58 });
      this.tone(chord[i] * 2.0, 0.52, 'sine', 0.042, chord[i] * 2.0, d + 0.02, false, { atk: 0.03, pan: -pan, rev: 0.60 });
    }
  },

  hephaestionSmelt(pan, big) {
    if (!this.sfxOn || !this.canPlay('heph_smelt', 95)) return;
    this.init();
    if (!this.ctx || !this.sfxBus) return;
    var p = pan || 0;
    this.playBuf('anvil', big ? 0.56 : 0.36, big ? 0.88 : 1.00, 0, p, 0.40);
    if (big) this.subDrop(110, 44, 0.26, 0.24, 0.02, p);
  },

  morraSoulSlash(pan) {
    if (!this.sfxOn || !this.canPlay('morra_slash', 85)) return;
    this.init();
    if (!this.ctx || !this.sfxBus) return;
    var p = pan || 0;
    this.noise(0.18, 2200, 480, 0.13, 0, false, { pan: p, rev: 0.38 });
    this.ironRing(420, 0.20, 0.085, 0.01, p, 0.44);
  },

  chronosRewind() {
    if (!this.sfxOn || !this.canPlay('chronos_rw', 250)) return;
    this.init();
    if (!this.ctx || !this.sfxBus) return;
    this.duckBgm(560, 0.26);
    this.pulseLowPass(680, 0.54);
    if (FCL.MOBILE && FCL.MOBILE.vibrate) { try { FCL.MOBILE.vibrate([25, 55, 45, 55, 70]); } catch (e) {} }
    this.subDrop(90, 48, 0.40, 0.26, 0, 0);
    var ticks = [293.66, 392.0, 440.0, 587.33];
    for (var i = 0; i < ticks.length; i++) {
      this.ironRing(ticks[i], 0.24, 0.072, i * 0.065, (i - 1.5) * 0.22, 0.50);
    }
  },

  heartbeat() {
    if (!this.sfxOn || !this.canPlay('heartbeat', 350)) return;
    this.init();
    if (!this.ctx || !this.sfxBus) return;
    this.pulseLowPass(580, 0.72);
    this.duckBgm(800, 0.40);
    if (FCL.MOBILE && FCL.MOBILE.vibrate) { try { FCL.MOBILE.vibrate([45, 95, 75]); } catch (e) {} }
    this.subDrop(64, 30, 0.19, 0.36, 0, 0);
    this.subDrop(56, 28, 0.22, 0.42, 0.20, 0);
  },

  // Heavy obsidian-armor shatter: rock crack + deep sub-drop + single iron ring (ZERO toy xylophone!)
  breakShatter(pan) {
    if (!this.canPlay('break_shat', 160)) return;
    this.pulseLowPass(720, 0.42);
    if (FCL.MOBILE && FCL.MOBILE.breakBoss) FCL.MOBILE.breakBoss();
    this.duckBgm(880, 0.48);
    var p = (typeof pan === 'number' && Math.abs(pan) > 0.05) ? pan : 0.30;
    this.playBuf('break_shatter', 0.78, 0.94, 0, p, 0.42);
    this.playBuf('anvil', 0.44, 0.80, 0.03, -p * 0.4, 0.48);
    this.subDrop(126, 34, 0.38, 0.36, 0, 0);
    this.noise(0.28, 1650, 260, 0.20, 0, false, { filterType: 'bandpass', q: 0.85, pan: p, rev: 0.42 });
  },

  // v19.5.0 Mastered Duo Ultimate: balanced headroom (0 clipping), wide stereo anvil + fifth brass + deep sub
  duoUlt() {
    if (!this.canPlay('duo_ult', 300)) return;
    if (FCL.MOBILE && FCL.MOBILE.duo) FCL.MOBILE.duo();
    this.duckBgm(1350, 0.38);
    this.playBuf('duo_ult', 0.68, 0.96, 0, 0, 0.44);
    this.playBuf('anvil', 0.50, 0.82, 0.08, 0.36, 0.48);
    this.warHorn(0.36, 0.88, 0.03, -0.32);
    this.ironRing(523.25, 0.42, 0.09, 0.14, 0.24, 0.48);
    this.subDrop(114, 34, 0.46, 0.28, 0.04, 0);
  },

  footstep(stepIdx, pan) {
    if (!this.sfxOn || !this.canPlay('step', 95)) return;
    var p = (stepIdx % 2 === 0) ? 1.0 : 1.10;
    var sp = (pan !== undefined) ? pan : ((stepIdx % 2 === 0) ? -0.28 : -0.14);
    this.tone(96 * p, 0.058, 'sine', 0.11, 46 * p, 0, false, { pan: sp, rev: 0.16 });
    this.noise(0.036, 780 * p, 240, 0.048, 0.004, false, { pan: sp, rev: 0.12 });
  },

  orbPickup(pan) {
    if (!this.canPlay('orb', 80)) return;
    var p = pan || 0;
    if (!this.playBuf('orb_pickup', 0.64, 0.98, 0, p, 0.36)) {
      this.ironRing(440, 0.24, 0.09, 0, p, 0.42);
    }
    this.subDrop(140, 72, 0.14, 0.14, 0, p);
  },

  // v19.5.0 Mastered Boss Entrance / Enrage: weighted bass horn + metallic roar, 0 clipping
  bossEnrage(pan) {
    if (!this.canPlay('boss_enr', 260)) return;
    if (FCL.MOBILE && FCL.MOBILE.heavy) FCL.MOBILE.heavy();
    this.duckBgm(1050, 0.40);
    var p = (pan !== undefined) ? pan : 0.38;
    this.playBuf('boss_enrage', 0.62, 0.94, 0, p, 0.44);
    this.playBuf('sfx_boss_roar_p2', 0.58, 0.98, 0.04, p, 0.48);
    this.warHorn(0.36, 0.72, 0.04, p);
    this.subDrop(94, 32, 0.50, 0.28, 0, p);
  },

  primeAnvil(pan) {
    if (!this.canPlay('prime_anv', 200)) return;
    var p = (pan !== undefined) ? pan : 0.35;
    this.playBuf('anvil', 0.68, 0.80, 0, p, 0.58);
    this.warHorn(0.42, 0.86, 0.06, p);
    this.subDrop(98, 36, 0.46, 0.32, 0, p);
  },

  vsClash() {
    if (!this.canPlay('vs_clash', 200)) return;
    this.duckBgm(820, 0.48);
    this.playBuf('vs_clash', 0.78, 0.96, 0, 0, 0.44);
    this.subDrop(130, 42, 0.30, 0.30, 0.03, 0);
  },

  astralPulse(pan) {
    if (!this.canPlay('astral_p', 220)) return;
    this.duckBgm(960, 0.46);
    var p = (pan !== undefined) ? pan : 0.35;
    this.playBuf('astral_pulse', 0.80, 0.96, 0, p, 0.54);
    this.subDrop(88, 36, 0.46, 0.28, 0, 0);
  },

  // Crisp Sekiro-grade steel blade glint before boss parry window (clean, non-piercing!)
  parryTelegraph(pan) {
    if (!this.sfxOn || !this.canPlay('parry_tel', 220)) return;
    this.init();
    if (!this.ctx || !this.sfxBus) return;
    var p = (typeof pan === 'number') ? pan : 0.30;
    this.ironRing(660, 0.14, 0.095, 0, p, 0.36);
    this.ironRing(880, 0.18, 0.088, 0.15, p * 0.5, 0.44);
  },

  parryDeflect(pan) {
    if (!this.canPlay('parry_def', 120)) return;
    if (FCL.MOBILE && FCL.MOBILE.parry) FCL.MOBILE.parry();
    var p = (pan !== undefined) ? pan : -0.35;
    var played = this.playBuf('parry', 0.72, 1.08, 0, p, 0.46);
    this.subDrop(156, 52, 0.18, 0.26, 0, p);
    if (!played) {
      this.ironRing(520, 0.30, 0.14, 0, p, 0.48);
      this.noise(0.12, 3200, 960, 0.16, 0, false, { pan: p, rev: 0.34 });
    }
  },

  perfect() {
    if (!this.canPlay('perfect', 120)) return;
    this.playBuf('anvil', 0.54, 1.08, 0, 0, 0.44);
    this.ironRing(440, 0.28, 0.09, 0.03, 0, 0.42);
  },

  combo(pan) {
    if (!this.canPlay('combo', 95)) return;
    var p = pan || 0.25;
    this.playBuf('parry', 0.52, 1.06, 0, p, 0.36);
    this.subDrop(138, 54, 0.16, 0.18, 0, p);
  },

  reaction(kind, pan) {
    if (!this.canPlay('reaction', 120)) return;
    var p = pan || 0.2;
    var elMap = {
      superconductor: 'sfx_thunder_crack',
      overload: 'sfx_dragon_breath',
      melt: 'sfx_molten_sizzle',
      shatter: 'sfx_ice_shatter',
      void_rift: 'sfx_void_pulse',
      astral: 'sfx_arcane_chime'
    };
    var extra = elMap[kind];
    if (extra && this.buffers[extra]) {
      this.playBuf(extra, 0.62, 1.0, 0, p, 0.46);
    } else {
      this.playBuf('reaction_boom', 0.76, kind === 'superconductor' ? 1.08 : 0.96, 0, p, 0.44);
    }
    this.subDrop(116, 36, 0.32, 0.30, 0, p);
  },

  // v23 elemental & weapon SFX dispatcher (cooldown + _maxVoices + compressor safe)
  elementSfx(element, pan) {
    if (!this.sfxOn || !this.canPlay('el_sfx_' + element, 140)) return;
    var p = (typeof pan === 'number') ? pan : 0.25;
    var map = {
      fire: 'sfx_dragon_breath',
      dragon: 'sfx_dragon_breath',
      lava: 'sfx_molten_sizzle',
      molten: 'sfx_molten_sizzle',
      ice: 'sfx_ice_shatter',
      cryo: 'sfx_ice_shatter',
      frost: 'sfx_ice_shatter',
      storm: 'sfx_thunder_crack',
      lightning: 'sfx_thunder_crack',
      thunder: 'sfx_thunder_crack',
      void: 'sfx_void_pulse',
      shadow: 'sfx_void_pulse',
      astral: 'sfx_arcane_chime',
      arcane: 'sfx_arcane_chime',
      holy: 'sfx_arcane_chime'
    };
    var key = map[String(element || '').toLowerCase()];
    if (key && this.buffers[key]) this.playBuf(key, 0.56, 0.95 + Math.random() * 0.1, 0, p, 0.42);
  },

  weaponSfx(kind, pan) {
    if (!this.sfxOn || !this.canPlay('wpn_sfx_' + kind, 110)) return;
    var p = (typeof pan === 'number') ? pan : 0.22;
    var map = {
      hammer: 'sfx_hammer_slam',
      mace: 'sfx_hammer_slam',
      axe: 'sfx_axe_cleave',
      blade: 'sfx_axe_cleave',
      shield: 'sfx_shield_gong',
      guard: 'sfx_shield_gong',
      block: 'sfx_shield_gong'
    };
    var key = map[String(kind || '').toLowerCase()];
    if (key && this.buffers[key]) this.playBuf(key, 0.58, 0.94 + Math.random() * 0.12, 0, p, 0.36);
  },

  bossRoarP2(pan) {
    if (!this.sfxOn || !this.canPlay('boss_roar_p2', 400)) return;
    var p = (typeof pan === 'number') ? pan : 0.35;
    this.playBuf('sfx_boss_roar_p2', 0.68, 0.96, 0, p, 0.52);
  },

  heal(pan) {
    if (!this.canPlay('heal', 110)) return;
    var p = (pan !== undefined) ? pan : -0.35;
    this.tone(329.63, 0.24, 'sine', 0.10, 440.0, 0, false, { atk: 0.025, pan: p, rev: 0.48 });
    this.tone(493.88, 0.28, 'sine', 0.085, 659.25, 0.07, false, { atk: 0.025, pan: p, rev: 0.52 });
  },

  shield(pan) {
    if (!this.canPlay('shield', 110)) return;
    var p = (pan !== undefined) ? pan : -0.35;
    if (!this.playBuf('parry', 0.42, 0.86, 0, p, 0.34)) {
      this.ironRing(290, 0.24, 0.095, 0, p, 0.36);
    }
  },

  forge() {
    if (!this.canPlay('forge', 120)) return;
    this.playBuf('anvil', 0.68, 0.90, 0, -0.25, 0.50);
    this.subDrop(124, 42, 0.28, 0.28, 0, 0);
    this.noise(0.28, 1900, 480, 0.16, 0.03, false, { pan: 0.22, rev: 0.36 });
  },

  // v19.5.0 Mastered Chest & Pack Vault Reveal: crystalline harmonic chime + clean horn swell
  chestReveal(rarity) {
    if (!this.canPlay('chest_rev', 110)) return;
    var isLeg = (rarity === 'legendary' || rarity === 'mythic' || rarity >= 3);
    if (isLeg) this.duckBgm(980, 0.44);
    this.playBuf('chest_reveal', isLeg ? 0.68 : 0.56, isLeg ? 0.98 : 0.94, 0, 0, 0.42);
    this.ironRing(isLeg ? 783.99 : 659.25, 0.34, isLeg ? 0.095 : 0.075, 0.06, -0.20, 0.46);
    if (isLeg) {
      this.ironRing(1046.5, 0.44, 0.085, 0.14, 0.22, 0.50);
      this.warHorn(0.34, 1.0, 0.04, 0);
      this.subDrop(110, 42, 0.36, 0.22, 0, 0);
    }
  },

  // Regal dark-fantasy victory: mastered anvil + horn MP3 samples (zero 8-bit synth whistle!)
  win() {
    if (!this.canPlay('win', 420)) return;
    this.playBuf('anvil', 0.50, 0.96, 0.02, 0.18, 0.48);
    if (!this.playBuf('horn', 0.56, 1.0, 0.04, -0.12, 0.46)) {
      this.warHorn(0.42, 1.0, 0.04, -0.12);
    }
    this.subDrop(108, 52, 0.54, 0.24, 0, 0);
  },

  // Somber low bronze toll on defeat (ZERO cartoon descending sawtooth!)
  lose() {
    if (!this.canPlay('lose', 350)) return;
    this.subDrop(88, 36, 0.70, 0.30, 0, 0);
    this.ironRing(174.61, 0.78, 0.10, 0.02, -0.18, 0.58);
    this.ironRing(130.81, 0.88, 0.095, 0.24, 0.18, 0.62);
  },

  upgrade() {
    if (!this.canPlay('upgrade', 95)) return;
    this.playBuf('anvil', 0.48, 1.08, 0, 0, 0.38);
    this.subDrop(142, 62, 0.18, 0.18, 0, 0);
  },

  // Heavy forged steel reinforcement chime (anvil + clean fifth, zero xylophone run!)
  forgeChime(steps) {
    if (!this.sfxOn || !this.ctx || !this.canPlay('forge_chime', 110)) return;
    var n = Math.max(1, Math.min(5, steps || 3));
    this.playBuf('anvil', 0.54, 0.96 + n * 0.03, 0, 0, 0.44);
    this.subDrop(130, 48, 0.24, 0.22, 0, 0);
    this.ironRing(392.0 + n * 28, 0.32, 0.085, 0.04, 0.14, 0.44);
  },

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

  // Atmospheric dark-fantasy dialogue cadence (88ms cooldown, ZERO square/sawtooth Game Boy buzz!)
  voiceBlip(speakerOrProfile, stepIdx) {
    if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return false;
    if (!this.canPlay('voice_blip', 88)) return false;
    var prof = this.resolveVoiceProfile(speakerOrProfile);
    var n = (stepIdx || 0) % 5;
    var wob = [0, 0.03, -0.025, 0.04, -0.02][n] + (Math.random() - 0.5) * 0.02;
    if (prof === 'mythic') {
      var fmy = 148 * (1 + wob);
      this.tone(fmy, 0.060, 'sine', 0.052, fmy * 0.96, 0, false, { rev: 0.42 });
      this.tone(fmy * 2.0, 0.044, 'sine', 0.022, fmy * 2.02, 0.006, false, { rev: 0.46 });
    } else if (prof === 'boss') {
      var fb = 96 * (1 + wob);
      this.tone(fb, 0.062, 'triangle', 0.064, fb * 0.88, 0, false, { cutoff: 340, rev: 0.34 });
    } else if (prof === 'mentor') {
      var fm = 176 * (1 + wob);
      this.tone(fm, 0.042, 'triangle', 0.048, fm * 0.94, 0, false, { cutoff: 580, rev: 0.22 });
    } else if (prof === 'hero_f') {
      var ff = 330 * (1 + wob);
      this.tone(ff, 0.032, 'sine', 0.038, ff * 1.03, 0, false, { rev: 0.22 });
    } else if (prof === 'hero_m') {
      var fh = 228 * (1 + wob);
      this.tone(fh, 0.036, 'triangle', 0.046, fh * 0.95, 0, false, { cutoff: 760, rev: 0.20 });
    } else if (prof === 'quirky') {
      var fq = 286 * (1 + [0, 0.08, -0.06, 0.10, -0.04][n]);
      this.tone(fq, 0.030, 'triangle', 0.038, fq * 1.06, 0, false, { cutoff: 820, rev: 0.18 });
    } else {
      // Subtle parchment quill / stone-tap cadence for narration
      this.noise(0.020, 1450, 620, 0.032, 0, false, { q: 1.6, rev: 0.14 });
      this.tone(206 * (1 + wob * 0.6), 0.028, 'sine', 0.030, 194, 0, false, { rev: 0.18 });
    }
    return prof;
  },

  whoosh(pan) {
    if (!this.canPlay('whoosh', 70)) return;
    var p = pan || 0;
    this.tone(280, 0.13, 'sine', 0.085, 110, 0, false, { pan: p, rev: 0.20 });
    this.noise(0.13, 1250, 340, 0.09, 0, false, { pan: p, rev: 0.18 });
  },

  zap(pan) {
    if (!this.canPlay('zap', 70)) return;
    var p = pan || 0;
    this.noise(0.11, 2400, 640, 0.11, 0, false, { q: 1.8, pan: p, rev: 0.28 });
    this.tone(480, 0.12, 'triangle', 0.085, 180, 0, false, { cutoff: 1450, pan: p, rev: 0.28 });
  },

  relic() {
    if (!this.canPlay('relic', 120)) return;
    this.playBuf('anvil', 0.50, 1.04, 0, 0, 0.44);
    this.ironRing(440, 0.34, 0.095, 0.04, 0, 0.46);
  },

  setMode(m) {
    var next = m || 'hub';
    this.bgmMode = next;
    if (next === 'hub') this.styleRankIdx = 0;
    if ((next === 'battle' || next === 'boss_rage') && this._histDrone && this.stopHistoryDrone) {
      this.stopHistoryDrone(0.45);
    }
    this.syncExternalBgm(next);
    if ((next === 'battle' || next === 'boss_rage') && this.bgmOn && !this._appPaused) {
      if (this.startBiomeAmbience) this.startBiomeAmbience(this.bgmBiome, next === 'boss_rage');
    } else if (this.stopBiomeAmbience) {
      this.stopBiomeAmbience(0.45);
    }
    if (this.shouldRunBgmLoop && this.shouldRunBgmLoop()) this.startBgmLoop();
    else if (this.stopBgmLoop) this.stopBgmLoop();
  },

  _getEffectiveBgmVol() {
    var nv = (typeof this.bgmVol === 'number' && !isNaN(this.bgmVol)) ? this.bgmVol : 0.75;
    var base = (typeof this._bgmBaseVol === 'number' && !isNaN(this._bgmBaseVol)) ? this._bgmBaseVol : +(0.38 * nv).toFixed(3);
    var sfxDuck = (typeof this._bgmDuckMult === 'number' && !isNaN(this._bgmDuckMult)) ? this._bgmDuckMult : 1.0;
    var storyDuck = (typeof this._storyDuckMult === 'number' && !isNaN(this._storyDuckMult)) ? this._storyDuckMult : 1.0;
    return +Math.max(0, Math.min(1, base * sfxDuck * storyDuck)).toFixed(3);
  },

  setStoryDuck(active, fadeMs) {
    var target = active ? 0.30 : 1.0;
    var start = (typeof this._storyDuckMult === 'number' && !isNaN(this._storyDuckMult)) ? this._storyDuckMult : 1.0;
    if (this._storyDuckRaf) {
      cancelAnimationFrame(this._storyDuckRaf);
      this._storyDuckRaf = null;
    }
    var dur = Math.max(0, typeof fadeMs === 'number' ? fadeMs : (active ? 320 : 480));
    if (dur <= 16 || Math.abs(target - start) < 0.005 || typeof requestAnimationFrame !== 'function') {
      this._storyDuckMult = target;
      if (this._bgmActiveEl && this.bgmOn && !this._bgmFadeIv) {
        try { this._bgmActiveEl.volume = this._getEffectiveBgmVol(); } catch (e) {}
      }
      return;
    }
    var self = this;
    var t0 = null;
    function stepDuck(nowTs) {
      if (t0 === null) t0 = nowTs;
      var k = Math.min(1, Math.max(0, (nowTs - t0) / dur));
      var ease = 1 - Math.pow(1 - k, 2);
      self._storyDuckMult = +(start + (target - start) * ease).toFixed(3);
      if (self._bgmActiveEl && self.bgmOn && !self._bgmFadeIv) {
        try { self._bgmActiveEl.volume = self._getEffectiveBgmVol(); } catch (e) {}
      }
      if (k >= 1) {
        self._storyDuckMult = target;
        self._storyDuckRaf = null;
        return;
      }
      self._storyDuckRaf = requestAnimationFrame(stepDuck);
    }
    this._storyDuckRaf = requestAnimationFrame(stepDuck);
  },

  setBgmVol(v) {
    var nv = Math.max(0, Math.min(1, Number(v)));
    if (isNaN(nv)) nv = 0.75;
    this.bgmVol = nv;
    this._bgmBaseVol = +(0.38 * nv).toFixed(3);
    if (this.bgmBus && this.bgmBus.gain) {
      try { this.bgmBus.gain.value = this.bgmOn ? +(0.52 * nv).toFixed(3) : 0; } catch (e) {}
    }
    if (this._bgmActiveEl && this.bgmOn && !this._bgmFadeIv) {
      try { this._bgmActiveEl.volume = this._getEffectiveBgmVol(); } catch (e) {}
    }
  },

  setSfxVol(v) {
    var nv = Math.max(0, Math.min(1, Number(v)));
    if (isNaN(nv)) nv = 0.85;
    this.sfxVol = nv;
    if (this.sfxBus && this.sfxBus.gain) {
      try { this.sfxBus.gain.value = this.sfxOn ? +(0.90 * nv).toFixed(3) : 0; } catch (e) {}
    }
  },

  ingotChime(lv) {
    if (!this.sfxOn || !this.playTone) return;
    var p = 520 + (lv || 0) * 110;
    this.playTone(p, 0.14, 'triangle', 0.10);
  },
  partBreakShatter(pan) {
    if (!this.sfxOn) return;
    if (this.playBuf) { try { this.playBuf('anvil', 0.65, 0.82); } catch (e) {} }
  },
  bossTensionPulse() {
    if (!this.sfxOn || !this.playTone) return;
    this.playTone(96, 0.22, 'sine', 0.09);
  },
  duckBgm(durMs, factor) {
    var ms = Math.max(120, Math.min(1600, durMs || 650));
    var f = (typeof factor === 'number') ? factor : 0.62;
    this._bgmDuckMult = Math.max(0.28, Math.min(1.0, f));
    if (this._bgmActiveEl && this.bgmOn && !this._bgmFadeIv) {
      try { this._bgmActiveEl.volume = this._getEffectiveBgmVol(); } catch (e) {}
    }
    if (this._bgmDuckTimer) clearTimeout(this._bgmDuckTimer);
    var self = this;
    this._bgmDuckTimer = setTimeout(function() {
      self._bgmDuckTimer = null;
      self._bgmDuckMult = 1.0;
      if (self._bgmActiveEl && self.bgmOn && !self._bgmFadeIv) {
        try { self._bgmActiveEl.volume = self._getEffectiveBgmVol(); } catch (e) {}
      }
    }, ms);
  },

  syncExternalBgm(mode) {
    if (this.bgmBus && this.bgmBus.gain) {
      try { this.bgmBus.gain.value = this.bgmOn ? +(0.52 * (typeof this.bgmVol === 'number' ? this.bgmVol : 0.75)).toFixed(3) : 0; } catch (e) {}
    }
    var track = (mode === 'boss_rage' || mode === 'battle' || mode === 'victory') ? mode : 'hub';
    this._bgmWantMode = track;
    if (!this.bgmOn || typeof Audio === 'undefined') {
      if (this.stopBgmLoop) this.stopBgmLoop();
      if (this.stopHistoryDrone) this.stopHistoryDrone(0.45);
      if (this.stopBiomeAmbience) this.stopBiomeAmbience(0.35);
      if (this._bgmFadeIv) { cancelAnimationFrame(this._bgmFadeIv); this._bgmFadeIv = null; }
      if (this._bgmActiveEl) { try { this._bgmActiveEl.pause(); } catch (e) {} this._bgmActiveEl = null; this._bgmActiveMode = null; }
      return;
    }
    if (this._bgmMissing[track]) {
      if (this._bgmActiveEl) { try { this._bgmActiveEl.pause(); } catch (e) {} this._bgmActiveEl = null; this._bgmActiveMode = null; }
      return;
    }
    if (this.shouldRunBgmLoop && this.shouldRunBgmLoop() && !this.bgmTimer) {
      this.startBgmLoop();
    }
    if (this._bgmActiveMode === track && this._bgmActiveEl) {
      if (track === 'victory' && this._bgmActiveEl.ended) {
        try { this._bgmActiveEl.currentTime = 0; } catch (e) {}
      }
      var curTgt = this._getEffectiveBgmVol();
      if (!this._bgmFadeIv) { try { this._bgmActiveEl.volume = curTgt; } catch (e) {} }
      if (this._bgmActiveEl.paused) {
        var rp = this._bgmActiveEl.play();
        if (rp && rp.catch) rp.catch(function() {});
      }
      return;
    }
    var self = this;
    var el = this._bgmEls[track];
    if (!el) {
      el = new Audio('assets/audio/bgm/' + track + '.mp3');
      el.loop = (track !== 'victory');
      el.volume = 0;
      el.preload = 'auto';
      el.addEventListener('error', function() {
        self._bgmMissing[track] = true;
        if (self._bgmActiveEl === el) { self._bgmActiveEl = null; self._bgmActiveMode = null; }
        if (self.shouldRunBgmLoop && self.shouldRunBgmLoop()) self.startBgmLoop();
      });
      this._bgmEls[track] = el;
    } else {
      el.loop = (track !== 'victory');
      try { el.currentTime = 0; } catch (e) {}
    }
    var prev = this._bgmActiveEl;
    var startTgt = this._getEffectiveBgmVol();
    el.volume = (prev && prev !== el) ? 0.02 : startTgt;
    this._bgmActiveEl = el;
    this._bgmActiveMode = track;
    if (this.shouldRunBgmLoop && this.shouldRunBgmLoop() && !this.bgmTimer) {
      this.startBgmLoop();
    }
    var p = el.play();
    if (p && p.catch) {
      p.catch(function() {});
    }
    if (this._bgmFadeIv) {
      cancelAnimationFrame(this._bgmFadeIv);
      this._bgmFadeIv = null;
      if (this._bgmPrevEl && this._bgmPrevEl !== el) {
        try { this._bgmPrevEl.pause(); this._bgmPrevEl.volume = 0; } catch (e) {}
      }
    }
    this._bgmPrevEl = (prev && prev !== el) ? prev : null;
    var fadeT0 = null;
    function stepFade(nowTs) {
      if (fadeT0 === null) fadeT0 = nowTs;
      var k = Math.min(1, Math.max(0, (nowTs - fadeT0) / 480));
      var tgtVol = self._getEffectiveBgmVol();
      if (self._bgmPrevEl && self._bgmPrevEl !== el) {
        try { self._bgmPrevEl.volume = Math.max(0, (1 - k) * tgtVol); } catch (e) {}
      }
      if (self._bgmActiveEl === el && self.bgmOn) {
        try { el.volume = Math.min(tgtVol, Math.max(0.02, k * tgtVol)); } catch (e) {}
      }
      if (k >= 1) {
        if (self._bgmPrevEl && self._bgmPrevEl !== el) {
          try { self._bgmPrevEl.pause(); self._bgmPrevEl.volume = 0; } catch (e) {}
        }
        self._bgmFadeIv = null;
        self._bgmPrevEl = null;
        return;
      }
      self._bgmFadeIv = requestAnimationFrame(stepFade);
    }
    this._bgmFadeIv = requestAnimationFrame(stepFade);
  },

  setBiome(b) {
    this.bgmBiome = b || 'bg_lava';
    if ((this.bgmMode === 'battle' || this.bgmMode === 'boss_rage') && this.bgmOn && !this._appPaused && this.startBiomeAmbience) {
      this.startBiomeAmbience(this.bgmBiome, this.bgmMode === 'boss_rage');
    }
  },

  // Emergency Dark-Fantasy Ambient Drone + War-Drum fallback ONLY if MP3 is genuinely missing!
  // Zero 8-bit melodies, zero square/sawtooth waves, routed cleanly through bgmBus!
  playBgmStep(stepIdx, mode, delaySec, biomeOverride) {
    if (!this.ctx || !this.bgmOn) return;
    var s = stepIdx % 16;
    var d = delaySec || 0;
    var biome = biomeOverride || this.bgmBiome || 'bg_lava';
    var rootHz = (biome === 'bg_cryo') ? 65.41 : (biome === 'bg_void' ? 61.74 : 73.42); // C2 / B1 / D2

    if (mode === 'hub') {
      if (s === 0 || s === 8) {
        var dr = (s === 0) ? rootHz : rootHz * 0.891;
        this.tone(dr, 3.2, 'sine', 0.16, dr, d, true, { atk: 0.35, rev: 0.45 });
        this.tone(dr * 1.5, 2.9, 'triangle', 0.065, dr * 1.5, d + 0.08, true, { atk: 0.30, cutoff: 420, rev: 0.52 });
      }
      if (s === 4 || s === 12) {
        this.noise(0.55, 360, 180, 0.035, d, true, { filterType: 'lowpass', pan: (s === 4 ? -0.3 : 0.3), rev: 0.40 });
      }
      return;
    }

    var rage = (mode === 'boss_rage');
    if (s === 0 || s === 8) {
      this.tone(rootHz, 1.8, 'sine', rage ? 0.18 : 0.14, rootHz, d, true, { atk: 0.08, rev: 0.38 });
      this.tone(rootHz * 1.5, 1.5, 'triangle', rage ? 0.085 : 0.06, rootHz * 1.5, d, true, { atk: 0.08, cutoff: 460, rev: 0.44 });
    }
    if (s % 4 === 0 || (rage && (s === 6 || s === 14))) {
      this.tone(rage ? 88 : 76, 0.16, 'sine', rage ? 0.22 : 0.17, 36, d, true, { rev: 0.18 });
    }
    if (s === 4 || s === 12) {
      this.noise(0.11, 920, 280, rage ? 0.12 : 0.085, d, true, { pan: 0.15, rev: 0.30 });
    }
  },

  resonance(pan) {
    if (!this.sfxOn || !this.canPlay('res', 140)) return;
    this.init();
    var p = typeof pan === 'number' ? pan : 0;
    this.subDrop(110, 55, 0.34, 0.20, 0, p * 0.2);
    this.ironRing(293.66, 0.44, 0.095, 0.02, p * 0.3, 0.52);
    this.ironRing(440.0, 0.38, 0.075, 0.09, -p * 0.3, 0.56);
  },

  chestFanfare(tier) {
    if (!this.sfxOn || !this.canPlay('chest_fan', 220)) return;
    this.init();
    var lv = tier || 1;
    this.subDrop(130, 44, 0.22, 0.24, 0, 0);
    if (lv >= 3) {
      this.playBuf('anvil', 0.54, 0.90, 0.02, 0, 0.48);
      this.warHorn(0.42, 1.0, 0.05, -0.2);
      this.warHorn(0.32, 1.498, 0.14, 0.2);
    } else if (lv === 2) {
      this.playBuf('anvil', 0.46, 0.98, 0.02, 0, 0.44);
      this.ironRing(329.63, 0.42, 0.095, 0.06, 0, 0.48);
    } else {
      this.ironRing(293.66, 0.28, 0.085, 0.04, 0, 0.38);
    }
  },

  trophyFanfare(isEquip) {
    if (!this.sfxOn || !this.canPlay('trophy_fan', 220)) return;
    this.init();
    if (isEquip) {
      this.playBuf('anvil', 0.44, 1.04, 0, 0, 0.42);
      this.ironRing(392.0, 0.32, 0.085, 0.04, 0, 0.46);
      return;
    }
    this.subDrop(110, 46, 0.38, 0.28, 0, 0);
    this.playBuf('anvil', 0.54, 0.92, 0.03, 0.15, 0.50);
    this.warHorn(0.44, 1.0, 0.05, -0.18);
    this.warHorn(0.34, 1.498, 0.15, 0.18);
  },

  setStyleRank(idx) {
    this.styleRankIdx = Math.max(0, Math.min(6, Math.round(Number(idx) || 0)));
    if (this.styleRankIdx >= 4 && this.shouldRunBgmLoop && this.shouldRunBgmLoop() && !this.bgmTimer) {
      this.startBgmLoop();
    } else if (this.styleRankIdx < 4 && this.shouldRunBgmLoop && !this.shouldRunBgmLoop()) {
      this.stopBgmLoop();
    }
  },

  // Subtle low war-drum drive layer on S/SS/SSS (ZERO high-pitched 8-bit sine arpeggios!)
  playStyleDriveStep(stepIdx, styleIdx) {
    if (!this.ctx || !this.bgmOn || styleIdx < 4) return;
    var s = stepIdx % 16;
    var isSSS = (styleIdx >= 6);
    var isSS = (styleIdx >= 5);
    if (s === 0 || s === 8 || (isSSS && s === 12)) {
      this.tone(isSSS ? 84 : 74, 0.12, 'sine', isSSS ? 0.13 : 0.09, 36, 0, true, { rev: 0.14 });
    }
    if (isSS && (s === 4 || s === 12)) {
      this.noise(0.065, 1100, 340, isSSS ? 0.065 : 0.048, 0, true, { pan: (s === 4 ? -0.25 : 0.25), rev: 0.24 });
    }
  },

  // v18.4.2: Living Forge Hearth Ambience (Diablo IV / Hades subtle furnace breath & ember crackles in Hub/Citadel)
  playHearthStep(stepIdx) {
    if (!this.ctx || !this.bgmOn || !this.noiseBuf) return;
    var s = stepIdx % 16;
    // Soft deep furnace draught breath every ~3.6 seconds
    if (s === 0 || s === 8) {
      var panB = (s === 0) ? -0.32 : 0.32;
      this.noise(1.65, 220, 125, 0.042, 0, true, { filterType: 'lowpass', q: 0.7, pan: panB, rev: 0.28 });
    }
    // Sparse organic glowing ember crackle pops (never repetitive!)
    if (Math.random() < 0.28) {
      var cPan = (Math.random() - 0.5) * 1.1;
      var cf = 1800 + Math.random() * 2400;
      this.noise(0.022 + Math.random() * 0.018, cf, cf * 0.45, 0.032 + Math.random() * 0.020, Math.random() * 0.18, true, {
        filterType: 'bandpass', q: 2.4, pan: cPan, rev: 0.16
      });
    }
  },


  // === MERGED BESPOKE COMBAT & APEX SFX (Unified on Master Limiter, ZERO Sawtooth!) ===
  apexAscend(pan, startOffset) {
    if (!this.canPlay('apexAscend', 220)) return;
    var dl = startOffset || 0;
    var p = pan || 0;
    this.subDrop(120, 48, 0.42, 0.30, dl, p);
    this.playBuf('anvil', 0.48, 0.94, dl, p, 0.46);
    this.noise(0.36, 520, 2200, 0.14, dl, false, { pan: p, rev: 0.42 });
    var chord = [293.66, 440.00, 587.33];
    for (var i = 0; i < chord.length; i++) {
      this.tone(chord[i], 0.56, 'triangle', 0.085, chord[i] * 1.004, dl + 0.05 + i * 0.04, false, { atk: 0.05, cutoff: 1450, pan: p, rev: 0.50 });
    }
    this.ironRing(587.33, 0.48, 0.08, dl + 0.16, p, 0.52);
  },

  elementOrbGain(litCount, elemKey, pan, startOffset) {
    if (!this.canPlay('elementOrbGain', 75)) return;
    var dl = startOffset || 0;
    var p = pan || 0;
    var scale = [440.0, 523.25, 659.25, 783.99];
    var f = scale[Math.max(0, Math.min(3, (litCount || 1) - 1))];
    this.tone(f, 0.20, 'sine', 0.16, f * 1.008, dl, false, { pan: p, rev: 0.36 });
    if (elemKey === 'flame') {
      this.noise(0.14, 900, 1650, 0.11, dl, false, { pan: p, rev: 0.28 });
    } else if (elemKey === 'frost') {
      this.ironRing(f * 1.5, 0.20, 0.07, dl + 0.02, p, 0.44);
    } else if (elemKey === 'storm') {
      this.tone(f * 1.5, 0.12, 'triangle', 0.08, f * 0.75, dl, false, { cutoff: 1400, pan: p, rev: 0.32 });
    } else {
      this.subDrop(160, 72, 0.18, 0.18, dl, p);
    }
  },

  blinkSlash(pan, startOffset) {
    if (!this.canPlay('blinkSlash', 80)) return;
    var dl = startOffset || 0;
    var p = pan || 0;
    this.noise(0.11, 2100, 420, 0.14, dl, false, { q: 2.0, pan: p, rev: 0.26 });
    this.subDrop(220, 78, 0.12, 0.16, dl + 0.02, p);
    this.ironRing(680, 0.15, 0.085, dl + 0.07, p, 0.32);
    this.ironRing(860, 0.16, 0.080, dl + 0.13, -p * 0.4, 0.34);
  },

  chainWhip(pan, startOffset) {
    if (!this.canPlay('chainWhip', 85)) return;
    var dl = startOffset || 0;
    var p = pan || 0;
    this.ironRing(420, 0.16, 0.085, dl, p, 0.30);
    this.ironRing(590, 0.14, 0.075, dl + 0.045, p, 0.28);
    this.subDrop(155, 52, 0.22, 0.24, dl + 0.10, p);
    this.noise(0.14, 1200, 480, 0.14, dl + 0.10, false, { q: 1.8, pan: p, rev: 0.30 });
  },

  iceShatterPillar(pan, startOffset) {
    if (!this.canPlay('iceShatterPillar', 85)) return;
    var dl = startOffset || 0;
    var p = pan || 0;
    this.subDrop(135, 44, 0.24, 0.24, dl, p);
    this.noise(0.18, 2400, 1200, 0.14, dl + 0.02, false, { filterType: 'highpass', q: 1.2, pan: p, rev: 0.38 });
    this.ironRing(784.0, 0.22, 0.08, dl + 0.03, p, 0.46);
    this.ironRing(1046.5, 0.20, 0.065, dl + 0.08, -p * 0.4, 0.48);
  },

  bladeRain(pan, startOffset) {
    if (!this.canPlay('bladeRain', 95)) return;
    var dl = startOffset || 0;
    var p = pan || 0;
    for (var i = 0; i < 4; i++) {
      var bt = dl + i * 0.048;
      this.ironRing(620 + i * 95, 0.12, 0.075, bt, p, 0.28);
      this.noise(0.08, 1800 + i * 160, 680, 0.11, bt, false, { q: 2.0, pan: p, rev: 0.24 });
    }
  },

  orbitalRift(pan, startOffset) {
    if (!this.canPlay('orbitalRift', 100)) return;
    var dl = startOffset || 0;
    var p = pan || 0;
    this.subDrop(142, 40, 0.38, 0.26, dl, p);
    this.tone(220, 0.34, 'triangle', 0.11, 68, dl, false, { cutoff: 980, pan: p, rev: 0.46 });
    this.tone(440, 0.32, 'sine', 0.085, 620, dl + 0.04, false, { pan: p, rev: 0.48 });
    this.noise(0.28, 640, 1900, 0.12, dl + 0.03, false, { q: 1.6, pan: p, rev: 0.42 });
  },

  elementalVortex(pan, startOffset) {
    if (!this.canPlay('elementalVortex', 110)) return;
    var dl = startOffset || 0;
    var p = pan || 0;
    this.noise(0.28, 380, 2100, 0.14, dl, false, { q: 1.5, pan: p, rev: 0.38 });
    this.tone(220, 0.24, 'triangle', 0.10, 560, dl, false, { cutoff: 1400, pan: p, rev: 0.38 });
    this.subDrop(145, 42, 0.34, 0.28, dl + 0.22, p);
    this.ironRing(660, 0.28, 0.085, dl + 0.24, p, 0.48);
  },

  wagerArm(isOn, startOffset) {
    if (!this.canPlay('wagerArm', 95)) return;
    var dl = startOffset || 0;
    if (isOn) {
      this.playBuf('parry', 0.42, 1.06, dl, 0, 0.32);
      this.tone(146.83, 0.30, 'triangle', 0.12, 146.83, dl + 0.04, false, { cutoff: 760, rev: 0.36 });
      this.tone(220.0, 0.28, 'sine', 0.095, 220.0, dl + 0.06, false, { rev: 0.38 });
    } else {
      this.tone(420, 0.12, 'triangle', 0.10, 240, dl, false, { cutoff: 900, rev: 0.18 });
    }
  },

  wagerWin(startOffset) {
    if (!this.canPlay('wagerWin', 260)) return;
    var dl = startOffset || 0;
    this.playBuf('anvil', 0.50, 1.0, dl, 0, 0.46);
    if (!this.playBuf('horn', 0.52, 1.04, dl + 0.05, 0, 0.46)) {
      this.warHorn(0.40, 1.04, dl + 0.05, 0);
    }
    this.ironRing(523.25, 0.34, 0.085, dl + 0.14, -0.18, 0.44);
    this.ironRing(783.99, 0.38, 0.085, dl + 0.24, 0.18, 0.48);
  },

  stopBgmLoop() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  },

  shouldRunBgmLoop() {
    if (!this.bgmOn || this._appPaused) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (!this.ctx || this.ctx.state !== 'running') return false;
    var track = (this.bgmMode === 'boss_rage' || this.bgmMode === 'battle' || this.bgmMode === 'victory') ? this.bgmMode : 'hub';
    if (this._bgmMissing && this._bgmMissing[track]) return true;
    if (this.bgmMode === 'hub') return true;
    if ((this.bgmMode === 'battle' || this.bgmMode === 'boss_rage') && (this.styleRankIdx || 0) >= 4) return true;
    return false;
  },

  startBgmLoop() {
    if (!this.shouldRunBgmLoop()) {
      this.stopBgmLoop();
      return;
    }
    var self = this;
    function step() {
      self.bgmTimer = null;
      if (!self.shouldRunBgmLoop()) return;
      var track = (self.bgmMode === 'boss_rage' || self.bgmMode === 'battle' || self.bgmMode === 'victory') ? self.bgmMode : 'hub';
      var mp3Missing = Boolean(self._bgmMissing && self._bgmMissing[track]);
      if (mp3Missing) {
        self.playBgmStep(self.bgmStep, self.bgmMode, 0);
      }
      if (self.bgmMode === 'hub') {
        self.playHearthStep(self.bgmStep);
      }
      if ((self.bgmMode === 'battle' || self.bgmMode === 'boss_rage') && (self.styleRankIdx || 0) >= 4) {
        self.playStyleDriveStep(self.bgmStep, self.styleRankIdx);
      }
      self.bgmStep++;
      if (!self.shouldRunBgmLoop()) return;
      var ms = self.bgmMode === 'boss_rage' ? 195 : (self.bgmMode === 'battle' ? 235 : 460);
      self.bgmTimer = setTimeout(step, ms);
    }
    if (this.bgmTimer) clearTimeout(this.bgmTimer);
    this.bgmTimer = setTimeout(step, 400);
  },

  // Stage 6.2: Dark-fantasy forged bronze cathedral bell (minor-third modal partials, phone-speaker clarity, 0 clipping!)
  historyBell(pan, intensity) {
    if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return false;
    if (!this.canPlay('hist_bell', 550)) return false;
    var k = Math.max(0.35, Math.min(1.0, typeof intensity === 'number' ? intensity : 0.80));
    var baseHz = 110.0; // A2 hum, A3 strike, C4 dark minor-third bronze partial
    var dl = 0.02;
    var p = (typeof pan === 'number') ? pan : 0;
    this.tone(baseHz, 2.05, 'triangle', 0.14 * k, baseHz * 0.995, dl, false, { atk: 0.008, cutoff: 720, cutEnd: 290, pan: p, rev: 0.78 });
    this.tone(baseHz * 2.0, 1.80, 'triangle', 0.18 * k, baseHz * 1.992, dl + 0.003, false, { atk: 0.005, cutoff: 1280, cutEnd: 480, pan: -p * 0.35, rev: 0.80 });
    this.tone(261.63, 1.45, 'sine', 0.11 * k, 260.4, dl + 0.004, false, { atk: 0.004, pan: p * 0.40, rev: 0.76 });
    this.tone(baseHz * 3.0, 1.20, 'sine', 0.095 * k, baseHz * 2.988, dl + 0.005, false, { atk: 0.004, pan: -p * 0.45, rev: 0.74 });
    this.tone(baseHz * 5.512, 0.78, 'sine', 0.055 * k, baseHz * 5.48, dl + 0.006, false, { atk: 0.003, pan: p * 0.50, rev: 0.68 });
    this.noise(0.16, 1180, 360, 0.068 * k, dl, false, { filterType: 'bandpass', q: 2.0, pan: p, rev: 0.56 });
    return true;
  },

  // Stage 6.2: Warm cello/choral historical drone + automatic 30% BGM ducking for Prologue, Trailer & Pre-Boss VN!
  startHistoryDrone(mood) {
    if (!this.bgmOn || this._appPaused || !this.ctx || this.ctx.state !== 'running') return false;
    var moodKey = (mood === 'frost' || mood === 'abyss') ? mood : 'ember';
    var fifthHz = moodKey === 'frost' ? 103.83 : (moodKey === 'abyss' ? 92.50 : 110.0); // Ab2 / Gb2 / A2
    var upperHz = moodKey === 'frost' ? 155.56 : (moodKey === 'abyss' ? 138.59 : 146.83); // Eb3 / Db3 / D3
    var cutHz = moodKey === 'frost' ? 780 : (moodKey === 'abyss' ? 540 : 660);
    var targetGain = 0.34;
    var now = this.ctx.currentTime;
    if (this.stopBiomeAmbience) this.stopBiomeAmbience(0.30);
    this.setStoryDuck(true, 320);
    if (this._histDrone && this._histDrone.gain) {
      if (this._histDroneStopTimer) { clearTimeout(this._histDroneStopTimer); this._histDroneStopTimer = null; }
      try {
        if (this._histDrone.oscB) this._histDrone.oscB.frequency.setTargetAtTime(fifthHz * 2, now, 0.65);
        if (this._histDrone.oscC) this._histDrone.oscC.frequency.setTargetAtTime(upperHz * 2, now, 0.65);
        if (this._histDrone.oscD) this._histDrone.oscD.frequency.setTargetAtTime(fifthHz * 4, now, 0.65);
        if (this._histDrone.filter) this._histDrone.filter.frequency.setTargetAtTime(cutHz, now, 0.65);
        this._histDrone.gain.gain.cancelScheduledValues(now);
        this._histDrone.gain.gain.setTargetAtTime(targetGain, now, 0.55);
        this._histDrone.mood = moodKey;
      } catch (eU) {}
      return true;
    }
    try {
      var lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(cutHz, now);
      lp.Q.value = 1.05;

      var mg = this.ctx.createGain();
      mg.gain.setValueAtTime(0.0001, now);
      mg.gain.exponentialRampToValueAtTime(targetGain, now + 1.25);

      var mkOsc = function(ctxA, type, freq, detune, gainVal) {
        var o = ctxA.createOscillator();
        var g = ctxA.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, now);
        o.detune.setValueAtTime(detune, now);
        g.gain.value = gainVal;
        o.connect(g);
        g.connect(lp);
        o.start(now);
        return o;
      };
      var oscA = mkOsc(this.ctx, 'triangle', 146.83, -6, 0.36);    // D3 warm cello core
      var oscA2 = mkOsc(this.ctx, 'sine', 73.42, 0, 0.20);         // D2 sub foundation
      var oscB = mkOsc(this.ctx, 'triangle', fifthHz * 2, 6, 0.28);  // A3 / Ab3 / Gb3 choral fifth
      var oscC = mkOsc(this.ctx, 'triangle', upperHz * 2, -5, 0.20); // D4 / Eb4 / Db4 phone-speaker vocal mid
      var oscD = mkOsc(this.ctx, 'sine', fifthHz * 4, 4, 0.11);      // A4 / Ab4 soft cathedral shimmer

      // Slow organic bow-breath LFO modulating filter warmth
      var lfo = this.ctx.createOscillator();
      var lfoG = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.12, now);
      lfoG.gain.value = 68;
      lfo.connect(lfoG);
      lfoG.connect(lp.frequency);
      lfo.start(now);

      lp.connect(mg);
      this.routeOut(mg, 0, 0.65, true);
      this._histDrone = {
        mood: moodKey, gain: mg, filter: lp,
        oscA: oscA, oscA2: oscA2, oscB: oscB, oscC: oscC, oscD: oscD, lfo: lfo
      };
      return true;
    } catch (eD) {
      this._histDrone = null;
      this.setStoryDuck(false, 200);
      return false;
    }
  },

  stopHistoryDrone(fadeSec) {
    if (this._histDroneStopTimer) { clearTimeout(this._histDroneStopTimer); this._histDroneStopTimer = null; }
    // Always restore BGM duck unconditionally so hub.mp3 can NEVER stay stuck at 30%!
    var restoreMs = Math.round(Math.max(0.12, typeof fadeSec === 'number' ? fadeSec : 0.65) * 600);
    if (this.setStoryDuck) this.setStoryDuck(false, restoreMs);
    var d = this._histDrone;
    if (!d) return false;
    this._histDrone = null;
    var fd = Math.max(0.12, typeof fadeSec === 'number' ? fadeSec : 0.85);
    try {
      var now = this.ctx ? this.ctx.currentTime : 0;
      if (d.gain && d.gain.gain && this.ctx) {
        d.gain.gain.cancelScheduledValues(now);
        d.gain.gain.setValueAtTime(Math.max(0.0001, d.gain.gain.value || 0.16), now);
        d.gain.gain.exponentialRampToValueAtTime(0.0001, now + fd);
      }
      var stopAll = function() {
        ['oscA', 'oscA2', 'oscB', 'oscC', 'oscD', 'lfo'].forEach(function(k) {
          if (d[k]) {
            try { d[k].stop(); } catch (e1) {}
            try { d[k].disconnect(); } catch (e2) {}
          }
        });
        try { if (d.filter) d.filter.disconnect(); } catch (e3) {}
        try { if (d.gain) d.gain.disconnect(); } catch (e4) {}
      };
      this._histDroneStopTimer = setTimeout(stopAll, Math.round(fd * 1000) + 60);
    } catch (eS) {}
    return true;
  },

  // Stage 7.2: Dopamine Pentatonic Style Rank Escalation (D -> C -> B -> A -> S -> SS -> SSS ПЕРВОГОРН!)
  styleRankUp(rankIdx) {
    if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return false;
    if (!this.canPlay('style_rank', 140)) return false;
    var idx = Math.max(1, Math.min(6, Math.round(Number(rankIdx) || 1)));
    var scaleHz = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66]; // C5..D6 bright pentatonic
    var f0 = scaleHz[idx - 1] || 523.25;
    var f1 = scaleHz[Math.min(scaleHz.length - 1, idx)] || 659.25;
    if (idx < 4) {
      // Crisp 2-note tactile chime for C / B / A
      this.tone(f0, 0.14, 'triangle', 0.085, f0, 0, false, { atk: 0.004, cutoff: 1800, pan: -0.15, rev: 0.36 });
      this.tone(f1, 0.22, 'sine', 0.095, f1, 0.055, false, { atk: 0.004, pan: 0.18, rev: 0.44 });
    } else if (idx < 6) {
      // S / SS: forged anvil chime + ascending triad shimmer
      this.playBuf('anvil', 0.36, 1.04 + (idx - 4) * 0.08, 0, 0, 0.38);
      this.tone(f0, 0.20, 'triangle', 0.095, f0, 0, false, { atk: 0.005, cutoff: 2100, pan: -0.22, rev: 0.48 });
      this.tone(f1, 0.28, 'triangle', 0.11, f1, 0.055, false, { atk: 0.005, cutoff: 2400, pan: 0.22, rev: 0.56 });
      this.tone(f1 * 1.5, 0.34, 'sine', 0.070, f1 * 1.5, 0.11, false, { atk: 0.006, pan: 0, rev: 0.62 });
    } else {
      // SSS ПЕРВОГОРН!: triumphant warm brass/bell chord swell (0 harsh square waves, 0 clipping!)
      this.duckBgm(520, 0.72);
      this.playBuf('anvil', 0.44, 1.18, 0, 0, 0.48);
      this.subDrop(146.83, 73.42, 0.28, 0.16, 0, 0);
      var chord = [293.66, 440.0, 587.33, 739.99]; // D4 + A4 + D5 + F#5
      for (var ci = 0; ci < chord.length; ci++) {
        var cPan = (ci - 1.5) * 0.22;
        this.tone(chord[ci], 0.52, ci < 2 ? 'triangle' : 'sine', 0.082, chord[ci], ci * 0.035, false, { atk: 0.015, cutoff: 2200, pan: cPan, rev: 0.68 });
      }
      this.tone(1174.66, 0.58, 'sine', 0.068, 1174.66, 0.13, false, { atk: 0.008, pan: 0.25, rev: 0.72 });
      this.tone(1760.0, 0.46, 'sine', 0.044, 1760.0, 0.17, false, { atk: 0.008, pan: -0.25, rev: 0.72 });
    }
    return true;
  },

  // Stage 7.2: Boss Phase 2 Iron Fracture & Elemental Roar (layered with existing MP3 buffers, phone-speaker safe!)
  bossPhase2(bossId, pan) {
    if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return false;
    if (!this.canPlay('boss_p2_fx', 320)) return false;
    var p = (typeof pan === 'number' && isFinite(pan)) ? pan : 0.35;
    this.duckBgm(980, 0.42);
    this.subDrop(112, 34, 0.62, 0.24, 0, p * 0.5);
    // Forged dark-minor iron fracture partials
    var fBase = (bossId === 'boss_cryo') ? 261.63 : ((bossId === 'boss_void' || bossId === 'boss_astral') ? 196.0 : 220.0);
    this.tone(fBase, 0.95, 'triangle', 0.13, fBase * 0.97, 0.02, false, { atk: 0.008, cutoff: 1400, cutEnd: 420, pan: p, rev: 0.74 });
    this.tone(fBase * 1.498, 0.80, 'sine', 0.095, fBase * 1.48, 0.05, false, { atk: 0.006, pan: -p * 0.4, rev: 0.72 });
    this.tone(fBase * 2.38, 0.55, 'sine', 0.060, fBase * 2.32, 0.08, false, { atk: 0.004, pan: p * 0.6, rev: 0.68 });
    this.noise(0.42, (bossId === 'boss_cryo') ? 1950 : 980, 260, 0.11, 0.01, false, { filterType: 'bandpass', q: 1.6, pan: p, rev: 0.58 });
    return true;
  },

  // Stage 7.2: Living 6-Biome Battle Soundscape layered gently under battle.mp3 (reuses shared noiseBuf, 0 alloc leaks!)
  startBiomeAmbience(biome, isRage) {
    if (!this.bgmOn || this._appPaused || !this.ctx || this.ctx.state !== 'running' || !this.noiseBuf) return false;
    var key = biome || this.bgmBiome || 'bg_lava';
    var rage = Boolean(isRage);
    var profiles = {
      bg_lava:   { filt: 220,  q: 1.25, hpHz: 45,  lfoHz: 0.18, lfoDepth: 65,  toneA: 73.42,  toneB: 110.0,  tType: 'triangle', nGain: 0.58, tGain: 0.22, cut: 380 },
      bg_lair:   { filt: 200,  q: 1.25, hpHz: 45,  lfoHz: 0.16, lfoDepth: 60,  toneA: 73.42,  toneB: 110.0,  tType: 'triangle', nGain: 0.58, tGain: 0.22, cut: 360 },
      bg_cryo:   { filt: 1150, q: 3.40, hpHz: 420, lfoHz: 0.26, lfoDepth: 340, toneA: 523.25, toneB: 783.99, tType: 'sine',     nGain: 0.85, tGain: 0.13, cut: 1850 },
      bg_dragon: { filt: 520,  q: 2.00, hpHz: 140, lfoHz: 0.21, lfoDepth: 180, toneA: 110.0,  toneB: 164.81, tType: 'triangle', nGain: 0.68, tGain: 0.18, cut: 820 },
      bg_void:   { filt: 360,  q: 2.60, hpHz: 80,  lfoHz: 0.13, lfoDepth: 95,  toneA: 123.47, toneB: 130.81, tType: 'sine',     nGain: 0.62, tGain: 0.18, cut: 580 },
      ui_bg_rift:{ filt: 380,  q: 2.60, hpHz: 90,  lfoHz: 0.14, lfoDepth: 105, toneA: 123.47, toneB: 185.00, tType: 'sine',     nGain: 0.62, tGain: 0.17, cut: 620 },
      bg_prime:  { filt: 560,  q: 1.60, hpHz: 110, lfoHz: 0.15, lfoDepth: 125, toneA: 146.83, toneB: 220.0,  tType: 'triangle', nGain: 0.54, tGain: 0.19, cut: 840 },
      bg_astral: { filt: 1320, q: 3.60, hpHz: 480, lfoHz: 0.22, lfoDepth: 280, toneA: 587.33, toneB: 880.0,  tType: 'sine',     nGain: 0.78, tGain: 0.12, cut: 2100 }
    };
    var pr = profiles[key] || profiles.bg_lava;
    var targetFilt = pr.filt * (rage ? 1.28 : 1.0);
    var targetMaster = rage ? 0.54 : 0.40;
    var now = this.ctx.currentTime;

    if (this._biomeAmb && this._biomeAmb.gain) {
      if (this._biomeAmbStopTimer) { clearTimeout(this._biomeAmbStopTimer); this._biomeAmbStopTimer = null; }
      try {
        if (this._biomeAmb.hp) this._biomeAmb.hp.frequency.setTargetAtTime(pr.hpHz || 60, now, 0.45);
        this._biomeAmb.bp.frequency.setTargetAtTime(targetFilt, now, 0.45);
        this._biomeAmb.bp.Q.setTargetAtTime(pr.q, now, 0.45);
        this._biomeAmb.lfo.frequency.setTargetAtTime(pr.lfoHz * (rage ? 1.45 : 1.0), now, 0.45);
        this._biomeAmb.lfoG.gain.setTargetAtTime(pr.lfoDepth * (rage ? 1.30 : 1.0), now, 0.45);
        this._biomeAmb.oscA.frequency.setTargetAtTime(pr.toneA, now, 0.55);
        this._biomeAmb.oscB.frequency.setTargetAtTime(pr.toneB, now, 0.55);
        this._biomeAmb.gain.gain.cancelScheduledValues(now);
        this._biomeAmb.gain.gain.setTargetAtTime(targetMaster, now, 0.45);
        this._biomeAmb.biome = key;
        this._biomeAmb.rage = rage;
      } catch (eU) {}
      return true;
    }

    try {
      var mg = this.ctx.createGain();
      mg.gain.setValueAtTime(0.0001, now);
      mg.gain.exponentialRampToValueAtTime(targetMaster, now + 0.85);

      // Layer 1: Shared looping noise buffer through breathing bandpass filter
      var nSrc = this.ctx.createBufferSource();
      nSrc.buffer = this.noiseBuf;
      nSrc.loop = true;
      var hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(pr.hpHz || 60, now);
      hp.Q.value = 0.70;
      var bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(targetFilt, now);
      bp.Q.value = pr.q;
      var nGain = this.ctx.createGain();
      nGain.gain.value = pr.nGain;

      var lfo = this.ctx.createOscillator();
      var lfoG = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(pr.lfoHz * (rage ? 1.45 : 1.0), now);
      lfoG.gain.value = pr.lfoDepth * (rage ? 1.30 : 1.0);
      lfo.connect(lfoG);
      lfoG.connect(bp.frequency);

      nSrc.connect(hp);
      hp.connect(bp);
      bp.connect(nGain);
      nGain.connect(mg);

      // Layer 2: Soft lowpass harmonic room resonance
      var tLp = this.ctx.createBiquadFilter();
      tLp.type = 'lowpass';
      tLp.frequency.setValueAtTime(pr.cut, now);
      var tGain = this.ctx.createGain();
      tGain.gain.value = pr.tGain;

      var oscA = this.ctx.createOscillator();
      var oscB = this.ctx.createOscillator();
      oscA.type = pr.tType;
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(pr.toneA, now);
      oscB.frequency.setValueAtTime(pr.toneB, now);
      oscA.connect(tLp);
      oscB.connect(tLp);
      tLp.connect(tGain);
      tGain.connect(mg);

      nSrc.start(now);
      lfo.start(now);
      oscA.start(now);
      oscB.start(now);

      this.routeOut(mg, 0, 0.42, true);
      this._biomeAmb = {
        biome: key, rage: rage, gain: mg, hp: hp, bp: bp, lfo: lfo, lfoG: lfoG,
        nSrc: nSrc, nGain: nGain, tLp: tLp, tGain: tGain, oscA: oscA, oscB: oscB
      };
      return true;
    } catch (eB) {
      this._biomeAmb = null;
      return false;
    }
  },

  stopBiomeAmbience(fadeSec) {
    if (this._biomeAmbStopTimer) { clearTimeout(this._biomeAmbStopTimer); this._biomeAmbStopTimer = null; }
    var ba = this._biomeAmb;
    if (!ba) return false;
    this._biomeAmb = null;
    var fd = Math.max(0.10, typeof fadeSec === 'number' ? fadeSec : 0.45);
    try {
      var now = this.ctx ? this.ctx.currentTime : 0;
      if (ba.gain && ba.gain.gain && this.ctx) {
        ba.gain.gain.cancelScheduledValues(now);
        ba.gain.gain.setValueAtTime(Math.max(0.0001, ba.gain.gain.value || 0.12), now);
        ba.gain.gain.exponentialRampToValueAtTime(0.0001, now + fd);
      }
      var tearDown = function() {
        ['nSrc', 'lfo', 'oscA', 'oscB'].forEach(function(k) {
          if (ba[k]) {
            try { ba[k].stop(); } catch (e1) {}
            try { ba[k].disconnect(); } catch (e2) {}
          }
        });
        ['hp', 'bp', 'lfoG', 'nGain', 'tLp', 'tGain', 'gain'].forEach(function(k) {
          if (ba[k]) { try { ba[k].disconnect(); } catch (e3) {} }
        });
      };
      this._biomeAmbStopTimer = setTimeout(tearDown, Math.round(fd * 1000) + 50);
    } catch (eS) {}
    return true;
  }
};
