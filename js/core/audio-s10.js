// === js/core/audio-s10.js (v20.0.15 Stage 10: Unique Procedural Web Audio SFX) ===
(function() {
  window.FCL = window.FCL || {};
  var A = FCL.AUDIO = FCL.AUDIO || {};

  var _s10 = {
    ctx: null,
    bus: null,
    comp: null,
    noiseBuf: null,
    cd: {}
  };

  function getNowMs() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }

  function isMuted() {
    return (A.sfxOn === false) || (A.muted === true);
  }

  function getVol() {
    var v = (typeof A.sfxVol === 'number' && !isNaN(A.sfxVol)) ? A.sfxVol : 0.78;
    return Math.max(0, Math.min(1, v));
  }

  function ensureCtx() {
    if (isMuted()) return null;
    if (typeof A.ensure === 'function') {
      try { A.ensure(); } catch (e) {}
    }
    var c = A.ctx || _s10.ctx;
    if (!c) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { c = new AC(); } catch (e) { return null; }
      if (!A.ctx) A.ctx = c;
    }
    if (c.state === 'suspended' && typeof c.resume === 'function') {
      try { c.resume(); } catch (e) {}
    }
    if (_s10.ctx !== c) {
      _s10.ctx = c;
      _s10.bus = c.createGain();
      _s10.bus.gain.value = 0.52 * getVol();
      _s10.comp = c.createDynamicsCompressor ? c.createDynamicsCompressor() : null;
      if (_s10.comp) {
        try {
          _s10.comp.threshold.value = -14;
          _s10.comp.knee.value = 12;
          _s10.comp.ratio.value = 8;
          _s10.comp.attack.value = 0.003;
          _s10.comp.release.value = 0.12;
        } catch (e) {}
        _s10.bus.connect(_s10.comp);
        _s10.comp.connect(c.destination);
      } else {
        _s10.bus.connect(c.destination);
      }
      // Pre-generate reusable 1.5s white noise AudioBuffer once per context (zero GC!)
      var sr = c.sampleRate || 44100;
      var len = Math.max(1024, Math.floor(sr * 1.5));
      var nb = c.createBuffer(1, len, sr);
      var ch = nb.getChannelData(0);
      var seed = 0x51A7BEEF;
      for (var i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) | 0;
        ch[i] = ((seed >>> 16) / 32768.0) - 1.0;
      }
      _s10.noiseBuf = nb;
    } else if (_s10.bus) {
      _s10.bus.gain.value = 0.52 * getVol();
    }
    return c;
  }

  function passCd(key, ms) {
    // Allow deterministic scheduling in OfflineAudioContext (no real-time wall-clock throttling)
    if (_s10.ctx && typeof _s10.ctx.startRendering === 'function') return true;
    var now = getNowMs();
    if (_s10.cd[key] && (now - _s10.cd[key]) < ms) return false;
    _s10.cd[key] = now;
    return true;
  }

  function makeOut(c, pan) {
    var p = Math.max(-0.85, Math.min(0.85, Number(pan || 0)));
    if (Math.abs(p) < 0.02) return _s10.bus;
    if (typeof c.createStereoPanner === 'function') {
      var sp = c.createStereoPanner();
      sp.pan.value = p;
      sp.connect(_s10.bus);
      return sp;
    }
    if (typeof c.createPanner === 'function') {
      var pn = c.createPanner();
      try { pn.panningModel = 'equalpower'; } catch (e) {}
      try { pn.setPosition(p, 0, Math.sqrt(Math.max(0.04, 1 - p * p))); } catch (e) {}
      pn.connect(_s10.bus);
      return pn;
    }
    return _s10.bus;
  }

  function tone(c, dest, type, f0, f1, t0, dur, peak, lpHz) {
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(Math.max(24, f0), t0);
    if (f1 && f1 !== f0) {
      o.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + Math.max(0.015, dur));
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.012, dur * 0.22));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (lpHz) {
      var flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(lpHz, t0);
      o.connect(flt);
      flt.connect(g);
    } else {
      o.connect(g);
    }
    g.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(c, dest, filterType, f0, f1, q, t0, dur, peak) {
    if (!_s10.noiseBuf) return;
    var s = c.createBufferSource();
    s.buffer = _s10.noiseBuf;
    var flt = c.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(Math.max(40, f0), t0);
    if (f1 && f1 !== f0) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + Math.max(0.02, dur));
    }
    flt.Q.value = q || 1.4;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(flt);
    flt.connect(g);
    g.connect(dest);
    s.start(t0);
    s.stop(t0 + dur + 0.02);
  }

  // Wrap FCL.AUDIO.init so offline test contexts (webkitOfflineAudioContext) automatically bind!
  var _origInit = typeof A.init === 'function' ? A.init : null;
  A.init = function(customCtx) {
    if (customCtx) {
      A.ctx = customCtx;
      _s10.ctx = null;
    }
    var r = _origInit ? _origInit.apply(A, arguments) : undefined;
    if (customCtx) ensureCtx();
    return r;
  };

  // Visibility lifecycle safety (suspend when backgrounded)
  if (typeof document !== 'undefined' && !A._s10VisBound) {
    A._s10VisBound = true;
    document.addEventListener('visibilitychange', function() {
      var c = A.ctx || _s10.ctx;
      if (!c) return;
      try {
        if (document.hidden && c.state === 'running' && typeof c.suspend === 'function') c.suspend();
        else if (!document.hidden && !isMuted() && c.state === 'suspended' && typeof c.resume === 'function') c.resume();
      } catch (e) {}
    });
  }

  // 1. AURELION GOLDEN AWAKENING: Deep anvil drop + rising brass chord + dragon bell shimmer
  A.apexAscend = function(pan, startOffset) {
    if (!passCd('apexAscend', 220)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, pan);
    // Low molten anvil body
    tone(c, out, 'sine', 120, 48, t, 0.42, 0.34);
    tone(c, out, 'triangle', 240, 96, t, 0.26, 0.16, 800);
    noise(c, out, 'bandpass', 520, 2600, 1.3, t, 0.38, 0.18);
    // Warm filtered brass fanfare swell (D4, A4, D5, F#5)
    var chord = [293.66, 440.00, 587.33, 739.99];
    for (var i = 0; i < chord.length; i++) {
      var o = c.createOscillator();
      var flt = c.createBiquadFilter();
      var g = c.createGain();
      var st = t + 0.06 + i * 0.035;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(chord[i], st);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(420, st);
      flt.frequency.exponentialRampToValueAtTime(2800, st + 0.28);
      flt.frequency.exponentialRampToValueAtTime(900, st + 0.68);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.095, st + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.72);
      o.connect(flt); flt.connect(g); g.connect(out);
      o.start(st); o.stop(st + 0.75);
    }
    // High golden dragon bell partials
    tone(c, out, 'sine', 1174.66, 1174.66, t + 0.18, 0.52, 0.12);
    tone(c, out, 'triangle', 1760.00, 1760.00, t + 0.24, 0.44, 0.08);
  };

  // 2. 4-ELEMENT ORB GAIN (Pitch-climbing pentatonic + elemental timbre!)
  A.elementOrbGain = function(litCount, elemKey, pan, startOffset) {
    if (!passCd('elementOrbGain', 60)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, pan);
    var scale = [523.25, 659.25, 783.99, 1046.50];
    var idx = Math.max(0, Math.min(3, (litCount || 1) - 1));
    var f = scale[idx];
    tone(c, out, 'sine', f, f * 1.01, t, 0.22, 0.22);
    tone(c, out, 'triangle', f * 2, f * 2, t + 0.01, 0.14, 0.075);
    if (elemKey === 'flame') {
      noise(c, out, 'bandpass', 900, 1800, 1.8, t, 0.14, 0.14);
      tone(c, out, 'triangle', 180, 95, t, 0.12, 0.14);
    } else if (elemKey === 'frost') {
      tone(c, out, 'sine', 2093.0, 2349.3, t + 0.02, 0.18, 0.09);
    } else if (elemKey === 'storm') {
      tone(c, out, 'sawtooth', f * 1.5, f * 0.75, t, 0.11, 0.09, 1800);
      noise(c, out, 'highpass', 2400, 1200, 1.2, t, 0.09, 0.10);
    } else {
      tone(c, out, 'sine', 165, 72, t, 0.18, 0.22);
      tone(c, out, 'triangle', 440, 430, t + 0.01, 0.18, 0.11);
    }
  };

  // 3. BACKSTAB BLINK: Shadow warp zip + twin razor X-slash rings
  A.blinkSlash = function(pan, startOffset) {
    if (!passCd('blinkSlash', 75)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, pan);
    noise(c, out, 'bandpass', 2200, 380, 2.2, t, 0.11, 0.18);
    tone(c, out, 'sine', 260, 82, t + 0.02, 0.12, 0.20);
    // Twin X-cross steel cuts
    noise(c, out, 'bandpass', 1400, 3800, 2.6, t + 0.08, 0.10, 0.20);
    tone(c, out, 'triangle', 1480, 740, t + 0.08, 0.13, 0.14);
    noise(c, out, 'bandpass', 1800, 4200, 2.8, t + 0.15, 0.11, 0.20);
    tone(c, out, 'triangle', 1860, 880, t + 0.15, 0.14, 0.14);
  };

  // 4. CHAIN PULL: Heavy forged iron chain rattle + molten shackle clamp + yank thump
  A.chainWhip = function(pan, startOffset) {
    if (!passCd('chainWhip', 80)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, pan);
    var links = [780, 960, 1180, 1420];
    for (var i = 0; i < links.length; i++) {
      var lt = t + i * 0.028;
      tone(c, out, 'triangle', links[i], links[i] * 0.92, lt, 0.085, 0.13);
      noise(c, out, 'bandpass', links[i] * 1.4, links[i] * 0.9, 3.2, lt, 0.05, 0.10);
    }
    // Heavy shackle slam + pull thump
    tone(c, out, 'sine', 165, 52, t + 0.11, 0.22, 0.30);
    tone(c, out, 'triangle', 620, 210, t + 0.12, 0.16, 0.16, 1600);
    noise(c, out, 'bandpass', 1200, 520, 1.8, t + 0.12, 0.16, 0.18);
  };

  // 5. ICE PILLARS: Sub-ground frost crack + cascading crystalline obelisk chimes
  A.iceShatterPillar = function(pan, startOffset) {
    if (!passCd('iceShatterPillar', 80)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, pan);
    tone(c, out, 'sine', 135, 44, t, 0.24, 0.28);
    noise(c, out, 'highpass', 2600, 1400, 1.4, t + 0.02, 0.18, 0.18);
    var crystals = [1567.98, 2093.00, 2489.02, 2793.83, 3135.96];
    for (var i = 0; i < crystals.length; i++) {
      var ct = t + 0.025 + i * 0.032;
      tone(c, out, 'sine', crystals[i], crystals[i] * 0.985, ct, 0.19, 0.10);
      tone(c, out, 'triangle', crystals[i] * 0.5, crystals[i] * 0.49, ct, 0.14, 0.06);
    }
  };

  // 6. BLADE RAIN: 5 staggered whistling spirit/gold blades + crisp impact rings
  A.bladeRain = function(pan, startOffset) {
    if (!passCd('bladeRain', 90)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, pan);
    for (var i = 0; i < 5; i++) {
      var bt = t + i * 0.044;
      var hi = 1750 + (i % 3) * 240;
      tone(c, out, 'triangle', hi, hi * 0.42, bt, 0.12, 0.21);
      noise(c, out, 'bandpass', hi * 1.1, 720, 2.1, bt, 0.09, 0.19);
      tone(c, out, 'sine', 880 + i * 95, 440, bt + 0.065, 0.10, 0.15);
    }
  };

  // 7. ORBITAL RIFT: Descending temporal beam + spinning astrolabe ring hum
  A.orbitalRift = function(pan, startOffset) {
    if (!passCd('orbitalRift', 95)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, pan);
    tone(c, out, 'sawtooth', 220, 56, t, 0.36, 0.16, 1100);
    tone(c, out, 'sine', 110, 44, t, 0.38, 0.28);
    // Detuned astrolabe ring chorus
    tone(c, out, 'triangle', 440, 660, t + 0.04, 0.34, 0.11);
    tone(c, out, 'triangle', 444, 666, t + 0.04, 0.34, 0.09);
    noise(c, out, 'bandpass', 620, 2200, 1.8, t + 0.03, 0.32, 0.14);
  };

  // 8. ELEMENTAL VORTEX: Swirling buildup + 4-element detonation
  A.elementalVortex = function(pan, startOffset) {
    if (!passCd('elementalVortex', 110)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, pan);
    noise(c, out, 'bandpass', 360, 2600, 1.5, t, 0.30, 0.18);
    tone(c, out, 'triangle', 220, 660, t, 0.26, 0.13);
    // Detonation at t + 0.26
    tone(c, out, 'sine', 145, 42, t + 0.25, 0.34, 0.34);
    noise(c, out, 'lowpass', 2400, 320, 1.0, t + 0.25, 0.28, 0.22);
    tone(c, out, 'sine', 880, 1318.5, t + 0.27, 0.28, 0.12);
    tone(c, out, 'triangle', 1760, 1760, t + 0.29, 0.26, 0.08);
  };

  // 9. ARENA HONOR WAGER ARM / DISARM: Steel draw + ruby horn tension chord
  A.wagerArm = function(isOn, startOffset) {
    if (!passCd('wagerArm', 90)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, 0);
    if (isOn) {
      noise(c, out, 'bandpass', 1400, 3600, 3.0, t, 0.12, 0.16);
      tone(c, out, 'triangle', 880, 1320, t, 0.14, 0.14);
      tone(c, out, 'sawtooth', 146.83, 146.83, t + 0.05, 0.32, 0.14, 950);
      tone(c, out, 'sawtooth', 220.00, 220.00, t + 0.07, 0.30, 0.12, 1100);
    } else {
      tone(c, out, 'triangle', 520, 310, t, 0.12, 0.14);
    }
  };

  // 10. ARENA HONOR WAGER ×2 VICTORY FANFARE: Brass triumph + ascending coin chimes
  A.wagerWin = function(startOffset) {
    if (!passCd('wagerWin', 240)) return;
    var c = ensureCtx(); if (!c) return;
    var t = c.currentTime + (startOffset || 0);
    var out = makeOut(c, 0);
    // Warm heroic arpeggio (C4, G4, C5, E5, G5)
    var notes = [261.63, 392.00, 523.25, 659.25, 783.99];
    for (var i = 0; i < notes.length; i++) {
      var nt = t + i * 0.068;
      var dur = (i === notes.length - 1) ? 0.46 : 0.18;
      tone(c, out, 'sawtooth', notes[i], notes[i], nt, dur, 0.11, 2100);
      tone(c, out, 'triangle', notes[i] * 2, notes[i] * 2, nt, dur * 0.85, 0.07);
    }
    // Crisp pitch-climbing coin chimes tail
    var coins = [1046.50, 1174.66, 1318.51, 1567.98];
    for (var ci = 0; ci < coins.length; ci++) {
      tone(c, out, 'sine', coins[ci], coins[ci], t + 0.32 + ci * 0.055, 0.15, 0.11);
    }
  };

  // Wrap FCL.AUDIO.vfxSfx so all 6 new combat attacks route cleanly to our bespoke Stage 10 synths!
  var _origVfxSfx = typeof A.vfxSfx === 'function' ? A.vfxSfx : null;
  A.vfxSfx = function(kind, pan) {
    if (kind === 'backstab_blink')   return A.blinkSlash(pan);
    if (kind === 'chain_pull')       return A.chainWhip(pan);
    if (kind === 'ice_pillars')      return A.iceShatterPillar(pan);
    if (kind === 'blade_rain')       return A.bladeRain(pan);
    if (kind === 'orbital_rift')     return A.orbitalRift(pan);
    if (kind === 'elemental_vortex') return A.elementalVortex(pan);
    if (_origVfxSfx) return _origVfxSfx.apply(A, arguments);
  };
})();
