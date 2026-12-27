// === js/core/mobile.js (v16.4 APK-Ready & Mobile Native Bridge) ===
window.FCL = window.FCL || {};

FCL.MOBILE = {
  hapticsOn: true,
  _lastVibAt: 0,
  _wakeLock: null,
  _wakeWanted: false,
  _offlineBusy: false,
  _backBound: false,

  isNative() {
    try {
      return Boolean(window.AndroidBridge && typeof window.AndroidBridge.isNativeApp === 'function' && window.AndroidBridge.isNativeApp());
    } catch (e) { return false; }
  },

  init() {
    if (FCL.STATE && FCL.STATE.meta && typeof FCL.STATE.meta.hapticsOn === 'boolean') {
      this.hapticsOn = FCL.STATE.meta.hapticsOn;
    }
    var sh = document.getElementById('app-shell');
    if (sh && this.isNative()) sh.classList.add('is-native-apk');

    // Re-acquire browser Wake Lock after tab return if battle is active
    var self = this;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function() {
        if (!document.hidden && self._wakeWanted) self._acquireBrowserWakeLock();
      });
    }
    this.bindBrowserBack();
  },

  vibrate(pattern) {
    if (!this.hapticsOn) return;
    var now = Date.now();
    if (now - this._lastVibAt < 28) return;
    this._lastVibAt = now;
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === 'function') {
        var ms = Array.isArray(pattern) ? pattern[pattern.length - 1] : Number(pattern || 14);
        window.AndroidBridge.vibrate(Math.max(8, Math.min(120, Math.round(ms))));
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern || 14);
      }
    } catch (e) {}
  },

  tap()       { this.vibrate(10); },
  hit()       { this.vibrate(15); },
  crit()      { this.vibrate(28); },
  heavy()     { this.vibrate(42); },
  breakBoss() { this.vibrate([24, 28, 52]); },
  parry()     { this.vibrate([16, 22, 32]); },
  duo()       { this.vibrate([28, 30, 58]); },

  _acquireBrowserWakeLock() {
    try {
      if (typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
        var self = this;
        navigator.wakeLock.request('screen').then(function(lock) {
          self._wakeLock = lock;
        }).catch(function() {});
      }
    } catch (e) {}
  },

  setKeepScreenOn(on) {
    var next = Boolean(on);
    if (this._wakeWanted === next) return;
    this._wakeWanted = next;
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.setKeepScreenOn === 'function') {
        window.AndroidBridge.setKeepScreenOn(this._wakeWanted);
        return;
      }
      if (this._wakeWanted) {
        this._acquireBrowserWakeLock();
      } else if (this._wakeLock && typeof this._wakeLock.release === 'function') {
        this._wakeLock.release().catch(function() {});
        this._wakeLock = null;
      }
    } catch (e) {}
  },

  toggleFullscreen() {
    if (this.isNative()) return;
    try {
      var doc = document;
      var el = doc.documentElement;
      var isFs = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
      if (!isFs) {
        var req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) {
          var p = req.call(el);
          if (p && p.then) {
            p.then(function() {
              try {
                if (screen && screen.orientation && screen.orientation.lock) {
                  screen.orientation.lock('landscape').catch(function() {});
                }
              } catch (e2) {}
            }).catch(function() {});
          }
        }
      } else {
        var ex = doc.exitFullscreen || doc.webkitExitFullscreen;
        if (ex) ex.call(doc);
      }
    } catch (e) {}
  },

  bindBrowserBack() {
    if (this._backBound || this.isNative() || typeof window === 'undefined' || !window.history || !window.history.pushState) return;
    this._backBound = true;
    try {
      window.history.replaceState({ fclRoot: true }, '');
      window.history.pushState({ fclGuard: true }, '');
      window.addEventListener('popstate', function() {
        var handled = (FCL.UI && FCL.UI.handleHardwareBack) ? FCL.UI.handleHardwareBack() : false;
        if (handled) {
          try { window.history.pushState({ fclGuard: true }, ''); } catch (e) {}
        }
      });
    } catch (e) {}
  },

  exportSaveFile() {
    var code = FCL.STATE && FCL.STATE.exportSaveCode ? FCL.STATE.exportSaveCode() : '';
    if (!code) return false;
    var payload = JSON.stringify({
      game: 'ForgeOfColossiLegends',
      version: (FCL.META && FCL.META.version) || '18.0.1-apk',
      exportedAt: new Date().toISOString(),
      code: code
    }, null, 2);
    // Inside Android APK: open native Share sheet (Telegram / Drive / Notes)
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.shareSave === 'function') {
        window.AndroidBridge.shareSave(code);
        if (FCL.UI && FCL.UI.showToast) FCL.UI.showToast('Открыто меню отправки сохранения!', '#5cff9d');
        return true;
      }
    } catch (e) {}
    try {
      var blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'ForgeOfColossi_Save_' + ((FCL.META && FCL.META.version) || 'v17.0') + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function() {
        try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e2) {}
      }, 180);
      if (FCL.UI && FCL.UI.showToast) FCL.UI.showToast('Файл сохранения .json скачан!', '#5cff9d');
      return true;
    } catch (e) {
      return false;
    }
  },

  importSaveText(rawText) {
    var txt = String(rawText || '').trim();
    if (!txt) return false;
    if (txt.charAt(0) === '{') {
      try {
        var parsed = JSON.parse(txt);
        if (parsed && typeof parsed.code === 'string') txt = parsed.code.trim();
        else if (parsed && parsed.heroes) {
          txt = btoa(unescape(encodeURIComponent(JSON.stringify(parsed))));
        }
      } catch (e) {}
    }
    return Boolean(FCL.STATE && FCL.STATE.importSaveCode && FCL.STATE.importSaveCode(txt));
  },

  collectAllOfflineUrls() {
    var urls = ['./', './index.html', './manifest.json'];
    var seen = { './': 1, './index.html': 1, './manifest.json': 1 };
    function add(u) {
      if (!u || typeof u !== 'string' || u.indexOf('data:') === 0) return;
      var norm = u.indexOf('./') === 0 ? u : ('./' + u.replace(/^\/+/, ''));
      if (!seen[norm]) { seen[norm] = 1; urls.push(norm); }
    }
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    Object.keys(A).forEach(function(k) { add(A[k]); });
    var S = (FCL.CONFIG && FCL.CONFIG.SFX_FILES) || {};
    Object.keys(S).forEach(function(k) { add(S[k]); });
    ['hub', 'battle', 'boss_rage', 'victory'].forEach(function(tr) {
      add('assets/audio/bgm/' + tr + '.mp3');
    });
    ["./assets/fonts/FCNarrow.woff2", "./assets/fonts/FCSerif.woff2", "./assets/icons/apple-touch-icon.png", "./assets/icons/icon-192.png", "./assets/icons/icon-512.png", "./assets/icons/icon-maskable-512.png", "./assets/ui/atlases/fcl_atl_art1.webp", "./assets/ui/atlases/fcl_atl_art2.webp", "./assets/ui/atlases/fcl_atl_nav.webp", "./assets/ui/atlases/fcl_atl_rel1.webp", "./assets/ui/atlases/fcl_atl_rel2.webp", "./assets/ui/atlases/fcl_atl_res1.webp", "./assets/ui/atlases/fcl_atl_res2.webp", "./assets/ui/atlases/fcl_atl_sk1.webp", "./assets/ui/atlases/fcl_atl_sk2.webp", "./assets/ui/atlases/fcl_atl_sk3.webp", "./assets/ui/atlases/fcl_atl_sk4.webp", "./assets/ui/atlases/fcl_atl_sk5.webp", "./assets/ui/atlases/fcl_atl_sk6.webp", "./assets/ui/atlases/fcl_atl_sk7.webp", "./assets/ui/atlases/fcl_atl_sk8.webp", "./assets/ui/css_bg_hall.webp", "./assets/ui/css_bg_main_stage.webp", "./assets/ui/css_bg_relic_workshop.webp", "./assets/ui/css_bg_roster.webp", "./assets/ui/css_bg_shop.webp", "./assets/ui/css_boot_splash.webp", "./assets/ui/css_btn_cyan.webp", "./assets/ui/css_btn_gold.webp", "./assets/ui/css_btn_lime.webp", "./assets/ui/css_btn_purple.webp", "./assets/ui/css_btn_red.webp", "./assets/ui/css_frame_bronze.webp", "./assets/ui/css_frame_gold.webp", "./assets/ui/css_frame_mythic.webp", "./assets/ui/css_frame_silver.webp", "./assets/ui/css_panel_obsidian.webp", "./css/atlases.css", "./css/core.css", "./css/fonts.css", "./css/ui-layout.css", "./css/ui-hub.css", "./css/ui-heroes.css", "./css/ui-base.css", "./css/ui-battle.css", "./css/ui-modals.css", "./js/battle/cinema.js", "./js/battle/combat.js", "./js/battle/engine.js", "./js/battle/mechanics.js", "./js/battle/renderer.js", "./js/battle/vfx.js", "./js/core/audio.js", "./js/core/loader.js", "./js/core/meta.js", "./js/core/mobile.js", "./js/core/state.js", "./js/data/assets-manifest.js", "./js/data/combat-data.js", "./js/data/heroes-enemies.js", "./js/data/modes-data.js", "./js/data/story-lore.js", "./js/main.js", "./js/ui/core.js", "./js/ui/heroes.js", "./js/ui/icons.js", "./js/ui/mentor.js", "./js/ui/modals.js", "./js/ui/modes.js", "./js/ui/story-qa.js", "./js/ui/intro.js"].forEach(add);
    return urls;
  },

  cacheAllOffline(onProgress, onDone) {
    if (this._offlineBusy) return;
    if (this.isNative()) {
      if (onDone) onDone({ ok: true, done: 1, total: 1, native: true });
      return;
    }
    if (typeof caches === 'undefined' || typeof fetch === 'undefined') {
      if (onDone) onDone({ ok: false, msg: 'Кэш недоступен в этом браузере' });
      return;
    }
    this._offlineBusy = true;
    var urls = this.collectAllOfflineUrls();
    var total = urls.length;
    var done = 0, failed = 0, idx = 0;
    var self = this;
    caches.open('fcl-v2-0-2').then(function(cache) {
      function nextBatch() {
        var batch = [];
        for (var b = 0; b < 6 && idx < total; b++, idx++) {
          (function(u) {
            batch.push(
              cache.match(u).then(function(hit) {
                if (hit) { done++; return; }
                return fetch(u).then(function(res) {
                  if (res && res.ok) return cache.put(u, res.clone()).then(function() { done++; });
                  failed++; done++;
                }).catch(function() { failed++; done++; });
              })
            );
          })(urls[idx]);
        }
        Promise.all(batch).then(function() {
          if (onProgress) onProgress(done, total);
          if (idx < total) nextBatch();
          else {
            self._offlineBusy = false;
            if (onDone) onDone({ ok: failed < total, done: done, failed: failed, total: total });
          }
        });
      }
      nextBatch();
    }).catch(function() {
      self._offlineBusy = false;
      if (onDone) onDone({ ok: false, msg: 'Ошибка доступа к Cache Storage' });
    });
  }
};
