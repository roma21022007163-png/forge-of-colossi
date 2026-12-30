// === js/core/loader.js (v15.0 LRU On-Demand Memory Manager) ===
window.FCL = window.FCL || {};
FCL.LOADER = {
  cache: {},
  pending: {},
  lazyStarted: false,
  _criticalSet: null,

  _isCritical(key) {
    if (!this._criticalSet) {
      var map = {};
      var crit = (FCL.CONFIG && FCL.CONFIG.ASSET_TIERS && FCL.CONFIG.ASSET_TIERS.critical) || [];
      for (var i = 0; i < crit.length; i++) map[crit[i]] = true;
      this._criticalSet = map;
    }
    return Boolean(this._criticalSet[key]);
  },

  _isHeavyKey(key) {
    if (!key || this._isCritical(key)) return false;
    return /^(ult_duo_|boss_|skin_|cutin_|fg_|bg_|story_|ui_map_|ui_bg_|citadel_|ui_pack_vault|enemy_|hero_|valkyrie|alchemist)/.test(key);
  },

  _setProgress(done, total, label) {
    var pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 100;
    var bar = document.getElementById('boot-progress-fill');
    if (bar) {
      bar.classList.add('is-real');
      bar.style.width = pct + '%';
    }
    var st = document.getElementById('boot-status');
    if (st) {
      st.textContent = (label || 'Загрузка Горна') + ' • ' + pct + '%';
    }
  },

  loadOne(key, onDone) {
    var map = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var src = map[key];
    if (!src) {
      if (onDone) onDone(null);
      return;
    }
    if (this.cache[key] && this.cache[key].complete && this.cache[key].naturalWidth > 0) {
      this.cache[key]._fclKey = key;
      if (FCL.BATTLE && FCL.BATTLE.imgs) FCL.BATTLE.imgs[key] = this.cache[key];
      if (onDone) onDone(this.cache[key]);
      return;
    }
    if (this.pending[key]) {
      if (onDone) this.pending[key].push(onDone);
      return;
    }
    var self = this;
    this.pending[key] = onDone ? [onDone] : [];
    var img = new Image();
    img.decoding = 'async';
    function finish(ok) {
      if (ok) {
        img._fclKey = key;
        self.cache[key] = img;
        if (FCL.BATTLE && FCL.BATTLE.imgs) {
          FCL.BATTLE.imgs[key] = img;
          if (/^(bg_|ui_bg_)/.test(key) && FCL.BATTLE.parallaxCache) {
            var pKeys = Object.keys(FCL.BATTLE.parallaxCache);
            for (var pi = 0; pi < pKeys.length; pi++) {
              if (pKeys[pi].indexOf(key + '|') === 0) delete FCL.BATTLE.parallaxCache[pKeys[pi]];
            }
          }
          if (FCL.BATTLE.active && FCL.BATTLE.render) FCL.BATTLE.render();
        }
      }
      var cbs = self.pending[key] || [];
      delete self.pending[key];
      for (var i = 0; i < cbs.length; i++) {
        try { cbs[i](ok ? img : null); } catch (e) {}
      }
    }
    img.onload = function() { finish(true); };
    img.onerror = function() { finish(false); };
    img.src = src;
  },

  ensure(keys, cb) {
    if (!keys || !keys.length) { if (cb) cb(); return; }
    var map = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var unique = [];
    var seen = {};
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (k && map[k] && !seen[k]) {
        seen[k] = true;
        unique.push(k);
      }
    }
    if (!unique.length) { if (cb) cb(); return; }
    var left = unique.length;
    var done = false;
    var self = this;
    function tick() {
      left--;
      if (left <= 0 && !done) {
        done = true;
        if (cb) cb();
      }
    }
    for (var j = 0; j < unique.length; j++) {
      self.loadOne(unique[j], tick);
    }
  },

  _resolveSquadFlipbookKeys(squadIds) {
    var out = [];
    if (!squadIds || !squadIds.length || !FCL.CONFIG || !FCL.CONFIG.DUO_ULTIMATES) return out;
    var seen = {};
    var addFb = function(key) {
      if (key && !seen[key]) { seen[key] = true; out.push(key); }
    };
    var list = FCL.CONFIG.DUO_ULTIMATES;
    var bossIds = { lord_lava: 1, cryo_colossus: 1, void_lord: 1, ash_dragon: 1, prime_colossus: 1, astral_architect: 1 };
    var hasBoss = squadIds.some(function(id) { return bossIds[id]; });
    // v18.1.3: Preload ALL squad-compatible 16:9 flipbooks so every active hero pair plays true fullscreen cinema!
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (!d || d.mode === 'eye_clash' || !d.flipbook) continue;
      if (d.pair && squadIds.indexOf(d.pair[0]) !== -1 && squadIds.indexOf(d.pair[1]) !== -1) {
        addFb(d.flipbook);
      } else if (d.any && squadIds.indexOf(d.any) !== -1) {
        addFb(d.flipbook);
      } else if (d.anyBoss && hasBoss) {
        addFb(d.flipbook);
      }
    }
    if (!out.length) {
      var fbLast = list[list.length - 1];
      if (fbLast && fbLast.flipbook) addFb(fbLast.flipbook);
    }
    return out;
  },

  ensureBattleAssets(matchCfg) {
    if (!matchCfg) return;
    var keys = [];
    var map = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    if (matchCfg.bg) {
      keys.push(matchCfg.bg);
      var bSuffix = (matchCfg.bg === 'ui_bg_rift') ? 'astral' : (matchCfg.bg === 'bg_lair' ? 'lava' : matchCfg.bg.replace(/^bg_/, ''));
      if (map[matchCfg.bg + '_bg']) keys.push(matchCfg.bg + '_bg');
      if (map[matchCfg.bg + '_mid']) keys.push(matchCfg.bg + '_mid');
      if (map[matchCfg.bg + '_floor']) keys.push(matchCfg.bg + '_floor');
      if (map['fg_' + bSuffix]) keys.push('fg_' + bSuffix);
    }
    function pushUnit(asset) {
      if (!asset) return;
      keys.push(asset);
      if (map[asset + '_atk']) keys.push(asset + '_atk');
      if (map[asset + '_enrage']) keys.push(asset + '_enrage');
      if (map[asset + '_enrage_atk']) keys.push(asset + '_enrage_atk');
      if (map[asset + '_break']) keys.push(asset + '_break');
      if (map['cutin_' + asset]) keys.push('cutin_' + asset);
      var bossAlias = asset.replace(/^hero_/, 'boss_');
      if (bossAlias !== asset && map['cutin_' + bossAlias]) keys.push('cutin_' + bossAlias);
    }
    var sq = (matchCfg.squad && matchCfg.squad.length) ? matchCfg.squad : ((FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.squad) || []);
    if (sq.length && FCL.CONFIG && FCL.CONFIG.HEROES) {
      for (var i = 0; i < sq.length; i++) {
        var hid = sq[i];
        var hc = FCL.CONFIG.HEROES.find(function(h) { return h.id === hid; });
        if (hc) pushUnit(hc.asset);
        var actSk = (FCL.STATE && FCL.STATE.getActiveSkin) ? FCL.STATE.getActiveSkin(hid) : null;
        if (actSk && actSk.asset && map[actSk.asset]) {
          keys.push(actSk.asset);
          if (map[actSk.asset + '_atk']) keys.push(actSk.asset + '_atk');
        }
      }
      var fbKeys = this._resolveSquadFlipbookKeys(sq);
      for (var fi = 0; fi < fbKeys.length; fi++) {
        if (map[fbKeys[fi]]) keys.push(fbKeys[fi]);
      }
    }
    if (matchCfg.waves && FCL.CONFIG && FCL.CONFIG.ENEMIES) {
      for (var w = 0; w < matchCfg.waves.length; w++) {
        var wave = matchCfg.waves[w] || [];
        for (var e = 0; e < wave.length; e++) {
          var eid = typeof wave[e] === 'string' ? wave[e] : (wave[e] && wave[e].id);
          var ec = FCL.CONFIG.ENEMIES[eid];
          if (ec) pushUnit(ec.asset);
        }
      }
    }
    ['proj_voidorb', 'proj_flask', 'proj_spear', 'proj_bomb', 'proj_meteor', 'proj_fireball', 'proj_frostbolt', 'proj_chain', 'proj_drone', 'proj_crescent', 'proj_aurora_arrow',
     'orb_flame', 'orb_cryo', 'orb_storm', 'orb_void', 'orb_solar', 'scar_lava', 'scar_ice', 'scar_void', 'scar_dragon', 'scar_prime', 'scar_astral', 'scar_mythic_chronos', 'scar_mythic_morra', 'scar_mythic_hephaestion', 'vfx_atlas_4x4'].forEach(function(vk) {
      if (map[vk]) keys.push(vk);
    });
    this.ensure(keys);
  },

  releaseBattleTextures(keepList) {
    var keep = {};
    if (Array.isArray(keepList)) {
      for (var i = 0; i < keepList.length; i++) keep[keepList[i]] = true;
    }
    var evicted = 0;
    var keys = Object.keys(this.cache);
    for (var j = 0; j < keys.length; j++) {
      var k = keys[j];
      if (!keep[k] && this._isHeavyKey(k)) {
        var img = this.cache[k];
        try { if (img) img.src = ''; } catch (e) {}
        delete this.cache[k];
        if (FCL.BATTLE && FCL.BATTLE.imgs && FCL.BATTLE.imgs[k]) delete FCL.BATTLE.imgs[k];
        evicted++;
      }
    }
    if (FCL.BATTLE) {
      FCL.BATTLE.flashMaskCache = {};
      FCL.BATTLE.parallaxCache = {};
    }
    return evicted;
  },

  preloadCritical(cb) {
    var map = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var tiers = (FCL.CONFIG && FCL.CONFIG.ASSET_TIERS) || {};
    var list = (tiers.critical && tiers.critical.length) ? tiers.critical.slice() : Object.keys(map);
    var total = list.length;
    var loaded = 0;
    var done = false;
    var self = this;

    if (!total) {
      this._setProgress(1, 1, 'Готово');
      if (cb) cb();
      return;
    }
    this._setProgress(0, total, 'Пробуждение Горна');

    function finishBoot() {
      if (done) return;
      done = true;
      self._setProgress(total, total, 'Горн пробуждён');
      if (cb) cb();
      setTimeout(function() { self.preloadLazy(); }, 250);
    }

    for (var i = 0; i < list.length; i++) {
      this.loadOne(list[i], function() {
        loaded++;
        self._setProgress(loaded, total, 'Пробуждение Горна');
        if (loaded >= total) finishBoot();
      });
    }
    setTimeout(finishBoot, 4500);
  },

  preloadLazy() {
    if (this.lazyStarted) return;
    this.lazyStarted = true;
    var tiers = (FCL.CONFIG && FCL.CONFIG.ASSET_TIERS) || {};
    var list = (tiers.lazy && tiers.lazy.length) ? tiers.lazy.slice() : [];
    var idx = 0;
    var batchSize = 4;
    var self = this;

    function nextBatch() {
      if (idx >= list.length) return;
      var slice = list.slice(idx, idx + batchSize);
      idx += batchSize;
      self.ensure(slice, function() {
        if (typeof window.requestIdleCallback === 'function') {
          window.requestIdleCallback(nextBatch, { timeout: 500 });
        } else {
          setTimeout(nextBatch, 80);
        }
      });
    }
    nextBatch();
  }
};
