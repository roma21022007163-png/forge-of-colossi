/* ============================================================================
   AUDIO — Procedural WebAudio Forge & Combat Foley
   ============================================================================ */
window.FC = window.FC || {};

FC.AUDIO = {
  ctx: null, master: null, noiseBuf: null, muted: false, last: {},

  init(muted = false) {
    this.muted = Boolean(muted);
    const unlock = () => {
      this.ensure();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
  },

  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.48;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) {}
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.48, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  },

  ok(k, cd) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return false;
    const n = performance.now();
    if (n - (this.last[k] || 0) < cd) return false;
    this.last[k] = n;
    return true;
  },

  osc(f0, f1, dur, type = 'triangle', vol = 0.18, delay = 0) {
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(30, f0), t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },

  noise(dur, freq, q = 1.5, vol = 0.16, delay = 0) {
    if (!this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq, t); flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(flt); flt.connect(g); g.connect(this.master);
    src.start(t, 0, dur + 0.02);
  },

  clang(pitch = 1.0) {
    if (!this.ok('cl', 50)) return;
    this.osc(520 * pitch, 240 * pitch, 0.14, 'triangle', 0.22);
    this.osc(1180 * pitch, 1140 * pitch, 0.22, 'sine', 0.10, 0.01);
    this.noise(0.06, 2000 * pitch, 2.2, 0.14);
  },
  fire() {
    if (!this.ok('fi', 90)) return;
    this.noise(0.24, 650, 0.9, 0.20);
    this.osc(140, 320, 0.18, 'sawtooth', 0.10);
  },
  ice() {
    if (!this.ok('ic', 90)) return;
    this.osc(920, 1760, 0.18, 'sine', 0.16);
    this.noise(0.14, 3000, 3.0, 0.16);
  },
  parry() {
    if (!this.ok('pr', 120)) return;
    this.osc(780, 1480, 0.12, 'triangle', 0.24);
    this.osc(1620, 1580, 0.36, 'sine', 0.18, 0.015);
    this.osc(160, 48, 0.25, 'sine', 0.28);
    this.noise(0.14, 2400, 2.0, 0.22);
  },
  slice() {
    if (!this.ok('sl', 60)) return;
    this.osc(980, 320, 0.11, 'sawtooth', 0.14);
    this.noise(0.09, 2600, 2.0, 0.18);
  },
  boss() {
    if (!this.ok('bs', 220)) return;
    this.osc(115, 44, 0.38, 'sawtooth', 0.22);
    this.noise(0.26, 360, 1.1, 0.20);
  },
  win() {
    if (!this.ok('wn', 250)) return;
    [440, 554, 659, 880].forEach((f, i) => this.osc(f, f, 0.28, 'triangle', 0.16, i * 0.07));
  },
  ult() {
    if (!this.ok('ul', 140)) return;
    [330, 495, 660, 990].forEach((f, i) => this.osc(f, f * 1.15, 0.22, 'sawtooth', 0.14, i * 0.04));
    this.noise(0.18, 1800, 1.4, 0.20);
  },
  fever() {
    if (!this.ok('fv', 300)) return;
    [440, 554, 659, 880, 1108].forEach((f, i) => this.osc(f, f * 1.08, 0.24, 'sawtooth', 0.14, i * 0.045));
    this.noise(0.25, 1400, 1.0, 0.20);
  },
  crack() {
    if (!this.ok('cr', 60)) return;
    this.osc(1400, 420, 0.09, 'triangle', 0.18);
    this.noise(0.08, 3400, 2.4, 0.18);
  },
  poiseBreak() {
    if (!this.ok('pb', 200)) return;
    this.osc(180, 42, 0.42, 'sawtooth', 0.28);
    this.osc(640, 1280, 0.16, 'triangle', 0.22, 0.02);
    this.osc(960, 1920, 0.28, 'sine', 0.18, 0.06);
    this.noise(0.24, 2200, 1.4, 0.26);
  },
  phaseRoar() {
    if (!this.ok('ph', 300)) return;
    this.osc(95, 36, 0.55, 'sawtooth', 0.26);
    this.osc(190, 72, 0.48, 'square', 0.14, 0.04);
    this.noise(0.36, 480, 0.9, 0.24);
  },
  upgrade() {
    if (!this.ok('up', 90)) return;
    [523, 659, 784].forEach((f, i) => this.osc(f, f * 1.05, 0.16, 'triangle', 0.16, i * 0.045));
  },
  loot() {
    if (!this.ok('lt', 120)) return;
    [587, 740, 880, 1175].forEach((f, i) => this.osc(f, f, 0.22, 'sine', 0.15, i * 0.055));
  },
  ricochet() {
    if (!this.ok('rc', 70)) return;
    this.osc(1850, 920, 0.09, 'sine', 0.14);
    this.noise(0.05, 3800, 3.5, 0.12);
  },
  shatter() {
    if (!this.ok('sh', 90)) return;
    this.osc(420, 140, 0.14, 'sawtooth', 0.14);
    this.noise(0.11, 2200, 2.0, 0.16);
  },
  curse() {
    if (!this.ok('cu', 180)) return;
    this.osc(240, 480, 0.24, 'sawtooth', 0.14);
    this.osc(360, 180, 0.28, 'sine', 0.12, 0.04);
    this.noise(0.14, 900, 2.2, 0.12);
  },
  pierce() {
    if (!this.ok('pi', 110)) return;
    this.osc(540, 110, 0.20, 'sawtooth', 0.20);
    this.noise(0.14, 1600, 1.2, 0.22);
  },
  fail() {
    if (!this.ok('fl', 250)) return;
    [220, 180, 120].forEach((f, i) => this.osc(f, f * 0.85, 0.25, 'sawtooth', 0.14, i * 0.09));
  }
};
