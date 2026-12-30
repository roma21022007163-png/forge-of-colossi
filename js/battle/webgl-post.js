// js/battle/webgl-post.js — Stage R3: Single-Pass Mobile WebGL1 (GLSL ES 1.00) Post-Processing Compositor
// Selective Thresholded Bloom + ACES Filmic Tone Mapping + Biome Heat/Rift Distortion + Radial Chromatic Aberration + Film Grain
// Zero multi-pass FBO overhead, zero pointer-event interference, 100% silent fallback to 2D Canvas on unsupported/lost WebGL!
(function() {
  'use strict';
  window.FCL = window.FCL || {};

  var VERT_SRC = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = aPos * 0.5 + vec2(0.5, 0.5);',
    '  vUv.y = 1.0 - vUv.y;',
    '  gl_Position = vec4(aPos, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FRAG_SRC = [
    'precision mediump float;',
    'uniform sampler2D uTex;',
    'uniform vec2 uTexel;',
    'uniform float uTime;',
    'uniform float uBiomeMode;',
    'uniform float uDistort;',
    'uniform float uChroma;',
    'uniform float uBloom;',
    'uniform float uRage;',
    'uniform vec3 uTint;',
    'varying vec2 vUv;',
    '',
    'float lumaOf(vec3 c) {',
    '  return dot(c, vec3(0.299, 0.587, 0.114));',
    '}',
    '',
    'vec3 bloomSample(vec2 uv) {',
    '  vec3 c = texture2D(uTex, clamp(uv, vec2(0.002, 0.002), vec2(0.998, 0.998))).rgb;',
    '  float l = lumaOf(c);',
    '  float w = smoothstep(0.68, 0.96, l);',
    '  return c * w;',
    '}',
    '',
    'vec3 acesFilm(vec3 x) {',
    '  float a = 2.51;',
    '  float b = 0.03;',
    '  float c = 2.43;',
    '  float d = 0.59;',
    '  float e = 0.14;',
    '  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);',
    '}',
    '',
    'void main() {',
    '  vec2 uv = vUv;',
    '',
    '  // 1. Subtle biome atmospheric heat shimmer (Lava/Dragon) or edge rift ripple (Void/Astral)',
    '  if (uDistort > 0.01) {',
    '    if (uBiomeMode < 0.5) {',
    '      float band = smoothstep(0.36, 0.56, uv.y) * smoothstep(0.96, 0.78, uv.y);',
    '      float waveX = sin(uv.y * 34.0 - uTime * 3.8 + uv.x * 7.0) * 0.00145;',
    '      float waveY = cos(uv.x * 24.0 + uTime * 2.6) * 0.00070;',
    '      uv += vec2(waveX, waveY) * band * uDistort;',
    '    } else if (uBiomeMode > 1.5 && uBiomeMode < 2.5) {',
    '      vec2 dEdge = uv - vec2(0.5, 0.5);',
    '      float dist = length(dEdge);',
    '      float edgeW = smoothstep(0.26, 0.68, dist);',
    '      float rip = sin(dist * 26.0 - uTime * 3.6) * 0.00140 * edgeW * uDistort;',
    '      uv += normalize(dEdge + vec2(0.0001, 0.0001)) * rip;',
    '    }',
    '  }',
    '',
    '  uv = clamp(uv, vec2(0.001, 0.001), vec2(0.999, 0.999));',
    '',
    '  // 2. True GPU Radial Chromatic Aberration (razor-sharp center, cinema lens split at edges on impacts!)',
    '  vec2 dir = uv - vec2(0.5, 0.5);',
    '  float rDist = length(dir);',
    '  vec2 caOff = dir * (uChroma * 0.0072 * smoothstep(0.10, 0.75, rDist));',
    '  vec3 baseCol;',
    '  if (uChroma > 0.02) {',
    '    baseCol.r = texture2D(uTex, clamp(uv + caOff, vec2(0.001, 0.001), vec2(0.999, 0.999))).r;',
    '    baseCol.g = texture2D(uTex, uv).g;',
    '    baseCol.b = texture2D(uTex, clamp(uv - caOff, vec2(0.001, 0.001), vec2(0.999, 0.999))).b;',
    '  } else {',
    '    baseCol = texture2D(uTex, uv).rgb;',
    '  }',
    '',
    '  // 3. Selective 8-Tap Emissive Threshold Bloom (ONLY incandescent fire/runes/eyes/sparks glow!)',
    '  vec3 bloom = vec3(0.0, 0.0, 0.0);',
    '  if (uBloom > 0.01) {',
    '    vec2 t1 = uTexel * 2.4;',
    '    vec2 t2 = uTexel * 4.8;',
    '    bloom += bloomSample(uv + vec2( t1.x,  0.0));',
    '    bloom += bloomSample(uv + vec2(-t1.x,  0.0));',
    '    bloom += bloomSample(uv + vec2( 0.0,  t1.y));',
    '    bloom += bloomSample(uv + vec2( 0.0, -t1.y));',
    '    bloom += bloomSample(uv + vec2( t2.x,  t2.y)) * 0.72;',
    '    bloom += bloomSample(uv + vec2(-t2.x,  t2.y)) * 0.72;',
    '    bloom += bloomSample(uv + vec2( t2.x, -t2.y)) * 0.72;',
    '    bloom += bloomSample(uv + vec2(-t2.x, -t2.y)) * 0.72;',
    '    bloom *= (0.145 * uBloom);',
    '  }',
    '',
    '  vec3 col = baseCol + bloom;',
    '',
    '  // 4. Subtle Biome Color Grade + ACES Filmic Tone Mapping blend (rich blacks, crisp metallic contrast)',
    '  col *= uTint;',
    '  vec3 film = acesFilm(col * 1.12);',
    '  col = mix(col, film, 0.36);',
    '',
    '  // 5. Gentle cinematic edge vignette + micro-dithered film grain (kills flat digital look)',
    '  float vig = 1.0 - (0.11 + uRage * 0.08) * smoothstep(0.42, 0.88, rDist);',
    '  col *= vig;',
    '  float n = fract(sin(dot(vUv * vec2(127.1, 311.7) + vec2(uTime * 0.13, uTime * 0.07), vec2(12.9898, 78.233))) * 43758.5453);',
    '  col += (n - 0.5) * 0.014;',
    '',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  FCL.POSTFX = {
    VERT_SRC: VERT_SRC,
    FRAG_SRC: FRAG_SRC,
    canvas: null,
    gl: null,
    prog: null,
    tex: null,
    vbo: null,
    uLoc: null,
    ready: false,
    failed: false,
    visible: false,
    _boundCtxEvents: false,

    isEnabled: function() {
      if (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.postFx === false) return false;
      return true;
    },

    isActive: function() {
      return Boolean(this.ready && !this.failed && this.visible && this.isEnabled());
    },

    _compile: function(gl, type, src) {
      var sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        try { gl.deleteShader(sh); } catch (e) {}
        return null;
      }
      return sh;
    },

    init: function() {
      if (this.ready) return true;
      if (this.failed) return false;
      var cvs = (typeof document !== 'undefined') ? document.getElementById('battle-gl-canvas') : null;
      if (!cvs) { this.failed = true; return false; }
      this.canvas = cvs;

      if (!this._boundCtxEvents) {
        this._boundCtxEvents = true;
        var self = this;
        cvs.addEventListener('webglcontextlost', function(ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          self.ready = false;
          self.hide();
        }, false);
        cvs.addEventListener('webglcontextrestored', function() {
          self.failed = false;
          self.ready = false;
        }, false);
      }

      var opts = {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance'
      };
      var gl = null;
      try {
        gl = cvs.getContext('webgl', opts) || cvs.getContext('experimental-webgl', opts);
      } catch (eG) { gl = null; }
      if (!gl) {
        this.failed = true;
        this.hide();
        return false;
      }

      var vs = this._compile(gl, gl.VERTEX_SHADER, VERT_SRC);
      var fs = this._compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) {
        this.failed = true;
        this.hide();
        return false;
      }

      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        try { gl.deleteProgram(prog); } catch (eP) {}
        this.failed = true;
        this.hide();
        return false;
      }

      var vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      var aPos = gl.getAttribLocation(prog, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      gl.useProgram(prog);
      this.gl = gl;
      this.prog = prog;
      this.vbo = vbo;
      this.tex = tex;
      this.uLoc = {
        uTex:       gl.getUniformLocation(prog, 'uTex'),
        uTexel:     gl.getUniformLocation(prog, 'uTexel'),
        uTime:      gl.getUniformLocation(prog, 'uTime'),
        uBiomeMode: gl.getUniformLocation(prog, 'uBiomeMode'),
        uDistort:   gl.getUniformLocation(prog, 'uDistort'),
        uChroma:    gl.getUniformLocation(prog, 'uChroma'),
        uBloom:     gl.getUniformLocation(prog, 'uBloom'),
        uRage:      gl.getUniformLocation(prog, 'uRage'),
        uTint:      gl.getUniformLocation(prog, 'uTint')
      };
      gl.uniform1i(this.uLoc.uTex, 0);
      this.ready = true;
      return true;
    },

    hide: function() {
      this.visible = false;
      if (this.canvas) this.canvas.classList.add('hidden');
    },

    present: function(srcCanvas, battle) {
      if (!this.isEnabled() || this.failed || !srcCanvas || !srcCanvas.width || !srcCanvas.height) {
        this.hide();
        return false;
      }
      if (!this.ready && !this.init()) return false;
      var gl = this.gl;
      if (!gl || (gl.isContextLost && gl.isContextLost())) {
        this.ready = false;
        this.hide();
        return false;
      }

      try {
        var sw = srcCanvas.width, sh = srcCanvas.height;
        if (this.canvas.width !== sw || this.canvas.height !== sh) {
          this.canvas.width = sw;
          this.canvas.height = sh;
          gl.viewport(0, 0, sw, sh);
        }

        var bg = (battle && battle.cfg && battle.cfg.bg) || 'bg_lava';
        var phase = (battle && battle.phase) || '';
        var inCine = (phase === 'duo_cinematic' || phase === 'duo_eye_clash' || phase === 'boss_intro' || phase === 'finisher');
        var enrBoss = Boolean(battle && battle.enemies && battle.enemies.some(function(e) { return e && e.alive && e.isBoss && e.enraged; }));

        var biomeMode = 0.0;
        var tR = 1.035, tG = 0.992, tB = 0.945;
        if (bg === 'bg_cryo') {
          biomeMode = 1.0; tR = 0.955; tG = 1.010; tB = 1.055;
        } else if (bg === 'bg_void' || bg === 'bg_astral' || bg === 'ui_bg_rift') {
          biomeMode = 2.0; tR = 1.020; tG = 0.962; tB = 1.065;
        } else if (bg === 'bg_prime') {
          biomeMode = 3.0; tR = 1.045; tG = 1.018; tB = 0.942;
        }

        var distort = inCine ? 0.0 : (enrBoss ? 1.45 : 1.0);
        var cT = (battle && battle.chromaT > 0) ? Math.min(1.0, battle.chromaT / 0.16) : 0.0;
        var shK = (battle && battle.shake > 6) ? Math.min(0.42, (battle.shake - 6) * 0.028) : 0.0;
        var chroma = Math.min(1.0, cT + shK + (enrBoss && !inCine ? 0.14 : 0.0));
        var impF = (battle && battle.impactFlash > 0) ? Math.min(0.24, battle.impactFlash * 0.34) : 0.0;
        var bloom = (inCine ? 0.34 : 0.44) + (enrBoss ? 0.12 : 0.0) + impF;

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, srcCanvas);

        gl.useProgram(this.prog);
        var u = this.uLoc;
        gl.uniform2f(u.uTexel, 1.0 / sw, 1.0 / sh);
        gl.uniform1f(u.uTime, (battle && battle.t) || 0.0);
        gl.uniform1f(u.uBiomeMode, biomeMode);
        gl.uniform1f(u.uDistort, distort);
        gl.uniform1f(u.uChroma, chroma);
        gl.uniform1f(u.uBloom, bloom);
        gl.uniform1f(u.uRage, enrBoss ? 1.0 : 0.0);
        gl.uniform3f(u.uTint, tR, tG, tB);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (!this.visible) {
          this.visible = true;
          this.canvas.classList.remove('hidden');
        }
        return true;
      } catch (eDraw) {
        this.failed = true;
        this.hide();
        return false;
      }
    }
  };
})();
