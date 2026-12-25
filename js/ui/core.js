// === js/ui/core.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
  curScreen: 'modes',

  // modes | chapters | episodes | daily | arena | challenges | roster | hero | base | shop | quests | battle
  curChIdx: 0,

  curEpIdx: 0,

  curHard: false,

  curHeroId: 'bastion',

  rosterSelId: null,

  showHdStats: false,

  curSkillIdx: 0,

  baseSelBld: null,

  baseSmeltOpen: false,

  baseOrderOpen: false,

  pendingMatch: null,

  toastTimer: null,

  showToast(msg, col) {
    var el = document.getElementById('comic-toast');
    if (!el) return;
    el.textContent = msg;
    el.style.borderColor = col || '#ffd826';
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(function() { el.classList.remove('show'); }, 2200);
  },

  syncTopBar() {
    var m = FCL.STATE.meta;
    document.getElementById('top-lv').textContent = m.playerLv;
    document.getElementById('top-name').textContent = m.playerName;
    var tEl = document.getElementById('top-title');
    if (tEl) {
      var actB = FCL.STATE.getActiveBanner ? FCL.STATE.getActiveBanner() : null;
      if (actB) {
        tEl.textContent = actB.title; tEl.className = 'tb-title-tag gold';
      } else if (m.stats && m.stats.ch5Clear) {
        if (m.endingChoice === 'exile') { tEl.textContent = 'ВЛАДЫКА НАКОВАЛЬНИ'; tEl.className = 'tb-title-tag cyan'; }
        else { tEl.textContent = 'ХРАНИТЕЛЬ ПЕРВОГО ГОРНА'; tEl.className = 'tb-title-tag gold'; }
      } else if (m.endingChoice === 'forgive') { tEl.textContent = 'ХРАНИТЕЛЬ ПЛАМЕНИ'; tEl.className = 'tb-title-tag gold'; }
      else if (m.endingChoice === 'exile') { tEl.textContent = 'ЖЕЛЕЗНЫЙ СУДЬЯ'; tEl.className = 'tb-title-tag cyan'; }
      else { tEl.textContent = 'ЗАЛ СЛАВЫ ▸'; tEl.className = 'tb-title-tag cyan'; }
    }
    document.getElementById('top-gold').textContent = m.gold;
    document.getElementById('top-sparks').textContent = m.sparks;
    document.getElementById('top-seals').textContent = m.seals;

    // v18.3.3 Honest Quest & Hall of Fame Sub-Tab Badges (zero phantom 'ЗАДАНИЯ 1'!)
    var readyQ = FCL.STATE.getReadyQuestCount();
    var readyT = FCL.STATE.getReadyTrophyCount ? FCL.STATE.getReadyTrophyCount() : 0;
    var qCnt = readyQ + readyT;
    var qDot = document.getElementById('nav-badge-quests');
    if (qDot) {
      qDot.textContent = qCnt > 9 ? '9+' : String(qCnt);
      qDot.className = 'bnav-badge is-gold-pill';
      qDot.style.display = qCnt > 0 ? 'flex' : 'none';
    }
    var setSubTabBadge = function(btnId, cnt) {
      var btn = document.getElementById(btnId);
      if (!btn) return;
      var bd = btn.querySelector('.subtab-dot');
      if (cnt > 0) {
        if (!bd) {
          bd = document.createElement('i');
          bd.className = 'subtab-dot';
          btn.appendChild(bd);
        }
        bd.textContent = cnt > 9 ? '9+' : String(cnt);
      } else if (bd) {
        bd.remove();
      }
    };
    setSubTabBadge('btn-q-tab-q', readyQ);
    setSubTabBadge('btn-q-tab-hall', readyT);
    setSubTabBadge('btn-hall-tab-q', readyQ);
    setSubTabBadge('btn-hall-tab-hall', readyT);

    var rCnt = FCL.STATE.getReadyRosterCount();
    var rDot = document.getElementById('nav-badge-roster');
    if (rDot) {
      rDot.textContent = '';
      rDot.className = 'bnav-badge is-gold-dot';
      rDot.style.display = rCnt > 0 ? 'block' : 'none';
    }

    var bDot = document.getElementById('nav-badge-base');
    if (bDot) {
      var hasTrib = (m.tribute && m.tribute.gold > 0);
      var hasBp = Boolean(m.baseBlueprints && Object.keys(m.baseBlueprints).some(function(k) { return (m.baseBlueprints[k] || 0) > 0; }));
      bDot.textContent = '';
      bDot.className = 'bnav-badge is-gold-dot';
      bDot.style.display = (hasTrib || hasBp) ? 'block' : 'none';
    }

    var btnSfx = document.getElementById('btn-top-sfx');
    if (btnSfx) { btnSfx.innerHTML = FCL.ICONS.get(FCL.AUDIO.sfxOn ? 'sfx_on' : 'sfx_off', 'ico-xs'); btnSfx.classList.toggle('off', !FCL.AUDIO.sfxOn); }
    var btnBgm = document.getElementById('btn-top-bgm');
    if (btnBgm) { btnBgm.innerHTML = FCL.ICONS.get(FCL.AUDIO.bgmOn ? 'bgm_on' : 'bgm_off', 'ico-xs'); btnBgm.classList.toggle('off', !FCL.AUDIO.bgmOn); }
    this.syncSettingsAudio();
  },

  syncSettingsAudio() {
    var bBgm = document.getElementById('btn-set-bgm');
    if (bBgm) {
      bBgm.innerHTML = FCL.ICONS.get(FCL.AUDIO.bgmOn ? 'bgm_on' : 'bgm_off', 'ico-xs') + '<span>МУЗЫКА: ' + (FCL.AUDIO.bgmOn ? 'ВКЛ' : 'ВЫКЛ') + '</span>';
      bBgm.classList.toggle('off', !FCL.AUDIO.bgmOn);
    }
    var bSfx = document.getElementById('btn-set-sfx');
    if (bSfx) {
      bSfx.innerHTML = FCL.ICONS.get(FCL.AUDIO.sfxOn ? 'sfx_on' : 'sfx_off', 'ico-xs') + '<span>ЗВУКИ: ' + (FCL.AUDIO.sfxOn ? 'ВКЛ' : 'ВЫКЛ') + '</span>';
      bSfx.classList.toggle('off', !FCL.AUDIO.sfxOn);
    }
    var bVib = document.getElementById('btn-set-vib');
    if (bVib && FCL.MOBILE) {
      bVib.textContent = 'ВИБРО: ' + (FCL.MOBILE.hapticsOn ? 'ВКЛ' : 'ВЫКЛ');
      bVib.classList.toggle('off', !FCL.MOBILE.hapticsOn);
    }
    var rBgm = document.getElementById('rng-set-bgm');
    var vBgm = document.getElementById('val-set-bgm');
    var pctBgm = Math.round((typeof FCL.AUDIO.bgmVol === 'number' ? FCL.AUDIO.bgmVol : 0.75) * 100);
    if (rBgm) rBgm.value = String(pctBgm);
    if (vBgm) vBgm.textContent = FCL.AUDIO.bgmOn ? (pctBgm + '%') : '0%';
    var rSfx = document.getElementById('rng-set-sfx');
    var vSfx = document.getElementById('val-set-sfx');
    var pctSfx = Math.round((typeof FCL.AUDIO.sfxVol === 'number' ? FCL.AUDIO.sfxVol : 0.85) * 100);
    if (rSfx) rSfx.value = String(pctSfx);
    if (vSfx) vSfx.textContent = FCL.AUDIO.sfxOn ? (pctSfx + '%') : '0%';
  },

  // v16.4: Hardware Back / Android Gesture Handler (returns true if consumed, false on Modes hub to allow exit)
  handleHardwareBack() {
    var showOv = document.getElementById('hd-showcase-overlay');
    if (showOv) { showOv.remove(); if (FCL.AUDIO) FCL.AUDIO.click(); return true; }

    var openMods = document.querySelectorAll('.comic-modal.open');
    if (openMods && openMods.length) {
      var topMod = openMods[openMods.length - 1];
      if (topMod.id === 'prologue-modal' && FCL.STATE && FCL.STATE.meta && !FCL.STATE.meta.prologueDone) {
        return true;
      }
      if (topMod.id === 'forge-strike-modal' && this._tapForgeStrike) {
        this._tapForgeStrike();
        return true;
      }
      topMod.classList.remove('open');
      if (topMod.id === 'cards-modal' && this._cardsCloseCb) {
        var cb = this._cardsCloseCb; this._cardsCloseCb = null; cb();
      }
      if (FCL.AUDIO) FCL.AUDIO.click();
      return true;
    }

    if (this.curScreen === 'battle') {
      if (FCL.BATTLE && FCL.BATTLE.stop) FCL.BATTLE.stop();
      this.go('modes');
      return true;
    }
    if (this.curScreen === 'hero') { this.go('roster'); return true; }
    if (this.curScreen === 'episodes') { this.go('chapters'); return true; }
    if (this.curScreen && this.curScreen !== 'modes') { this.go('modes'); return true; }
    return false;
  },

  go(screen) {
    FCL.AUDIO.tab();
    var openMods = document.querySelectorAll('.comic-modal.open');
    for (var mi = 0; mi < openMods.length; mi++) {
      if (openMods[mi].id !== 'prologue-modal' || screen !== 'modes' || FCL.STATE.meta.prologueDone) {
        openMods[mi].classList.remove('open');
      }
    }
    if (this.curScreen === 'battle' && screen !== 'battle') {
      FCL.BATTLE.stop();
    }
    if (this.curScreen === 'base' && screen !== 'base' && this.stopBaseFx) {
      this.stopBaseFx();
    }
    if (this.curScreen === 'modes' && screen !== 'modes' && this.stopModesFx) {
      this.stopModesFx();
    }
    if (this.curScreen === 'hero' && screen !== 'hero' && this.stopHeroFx) {
      this.stopHeroFx();
    }
    if (FCL.STATE && FCL.STATE.getUnlockedModes) {
      var ulG = FCL.STATE.getUnlockedModes();
      var lockMsg = {
        daily: 'Откроется после победы в 1-2 (Рудные штольни)!',
        adventures: 'Откроется после победы над Лордом Лавы (Глава 1)!',
        tower: 'Откроется после победы над Лордом Лавы (Глава 1)!',
        arena: 'Откроется после победы над Лордом Лавы (Глава 1)!',
        challenges: 'Откроется после победы над Лордом Лавы (Глава 1)!',
        raid: 'Откроется после победы над Лордом Лавы (Глава 1)!'
      };
      if (lockMsg[screen] && !ulG[screen]) {
        if (this.showToast) this.showToast('ЗАКРЫТО: ' + lockMsg[screen], '#ffd84a');
        return;
      }
    }
    var prevScreen = this.curScreen;
    if (prevScreen && prevScreen !== screen && (screen === 'battle' || prevScreen === 'battle')) {
      var curt = document.getElementById('fcl-slash-curtain');
      if (curt) {
        curt.classList.remove('go');
        void curt.offsetWidth;
        curt.classList.add('go');
      }
    }
    this.curScreen = screen;
    var inBattle = (screen === 'battle');
    var sh = document.getElementById('app-shell');
    if (sh) { sh.classList.toggle('in-battle', inBattle); sh.setAttribute('data-screen', screen); }
    document.getElementById('top-bar').style.display = inBattle ? 'none' : 'flex';
    document.getElementById('bottom-nav').style.display = inBattle ? 'none' : 'flex';
    var ms = document.getElementById('main-stage');
    if (ms) ms.classList.toggle('in-battle', inBattle);

    // Highlight bottom nav immediately
    var navMap = {
      base: 'base', roster: 'roster', hero: 'roster',
      modes: 'modes', chapters: 'modes', episodes: 'modes', daily: 'modes', arena: 'modes', challenges: 'modes', raid: 'modes', tower: 'modes', adventures: 'modes',
      shop: 'shop', quests: 'quests', hall: 'quests'
    };
    var activeNav = navMap[screen] || 'modes';
    var navBtns = document.querySelectorAll('.bnav-btn');
    for (var j = 0; j < navBtns.length; j++) {
      navBtns[j].classList.toggle('active', navBtns[j].dataset.nav === activeNav);
    }

    // v18.3.3 Zero-Blank Navigation: populate screen DOM FIRST, then reveal atomically!
    this.syncTopBar();
    if (screen === 'modes') this.renderModes();
    else if (screen === 'chapters') this.renderChapters();
    else if (screen === 'episodes') this.renderEpisodes();
    else if (screen === 'daily') this.renderDaily();
    else if (screen === 'arena') this.renderArena();
    else if (screen === 'challenges') this.renderChallenges();
    else if (screen === 'raid') this.renderRaid();
    else if (screen === 'tower') this.renderTower();
    else if (screen === 'adventures') this.renderAdventures();
    else if (screen === 'roster') this.renderRoster();
    else if (screen === 'hero') this.renderHeroDetail();
    else if (screen === 'base') { this.baseSelBld = null; this.baseSmeltOpen = false; this.baseOrderOpen = false; this.renderBase(); }
    else if (screen === 'shop') this.renderShop();
    else if (screen === 'quests') this.renderQuests();
    else if (screen === 'hall') this.renderHall();

    var views = document.querySelectorAll('.screen-view');
    var targetView = null;
    for (var i = 0; i < views.length; i++) {
      var isTarget = (views[i].id === 'view-' + screen);
      views[i].classList.toggle('active', isTarget);
      views[i].classList.remove('view-enter');
      if (isTarget) targetView = views[i];
    }
    if (this._viewEnterTimer) { clearTimeout(this._viewEnterTimer); this._viewEnterTimer = null; }
    if (targetView && screen !== 'battle') {
      void targetView.offsetWidth;
      targetView.classList.add('view-enter');
      this._viewEnterTimer = setTimeout(function() {
        if (targetView) targetView.classList.remove('view-enter');
      }, 210);
    }
  },

  // ===== 1. MODE HUB ("ВЫБЕРИТЕ БОЙ" — Full-Bleed Comic Poster Wall!) =====
  renderModes() {
    var pct = FCL.STATE.getStoryPct();
    var lg = FCL.STATE.getArenaLeague();
    var m = FCL.STATE.meta;
    var tFloor = Math.min(FCL.CONFIG.TOWER_FLOORS.length, m.towerFloor || 1);
    var advCleared = Object.keys(m.adventuresCleared || {}).length;
    var raidReady = (FCL.STATE.getRaidChests ? FCL.STATE.getRaidChests().filter(function(c) { return c.ready; }).length : 0);
    var ulM = (FCL.STATE && FCL.STATE.getUnlockedModes) ? FCL.STATE.getUnlockedModes() : { daily:true, adventures:true, arena:true, challenges:true, rift:true };
    var A = FCL.CONFIG.ASSETS;
    var root = document.getElementById('modes-grid');
    root.innerHTML =
      FCL.ICONS.inkFrameOverlay() +
      '<button type="button" class="poster-card poster-tall poster-story-hero" id="go-story">' +
        '<div class="poster-banner yellow"><span>СЮЖЕТ • КАМПАНИЯ</span></div>' +
        '<div class="poster-art-wrap poster-art-full" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.06) 0%, rgba(10,6,4,0.10) 56%, rgba(10,6,4,0.88) 100%), url(' + (A.ui_poster_story || A.bg_lava) + ')">' +
          '<em class="poster-timer-bar gold">ГЛАВНАЯ КАМПАНИЯ • 6 ГЛАВ</em>' +
        '</div>' +
        '<div class="poster-foot">' +
          '<div class="pf-txt">6 Глав, Астральный Разлом и Архитектор!</div>' +
          '<div class="poster-foot-row"><span class="poster-stat">' + FCL.ICONS.diamondStar(true) + ' <b>ПРОЙДЕНО ' + pct + '%</b></span><i class="pf-i">›</i></div>' +
        '</div>' +
      '</button>' +
      '<button type="button" class="poster-card poster-tall poster-adv' + (ulM.adventures ? '' : ' is-mode-locked') + '" id="go-adventures">' +
        '<div class="poster-banner red"><span>ПОХОДЫ И БАШНЯ</span></div>' +
        '<div class="poster-art-wrap poster-art-full" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.08) 0%, rgba(10,6,4,0.04) 56%, rgba(10,6,4,0.82) 100%), url(' + (A.ui_poster_tower || A.bg_void) + ')">' +
          '<em class="poster-timer-bar">ПОХОДЫ • БАШНЯ ' + tFloor + '/' + FCL.CONFIG.TOWER_FLOORS.length + '</em>' +
        '</div>' +
        '<div class="poster-foot">' +
          '<div class="pf-txt">Особые походы с мутаторами и Башня Колоссов!</div>' +
          '<div class="poster-foot-row"><span class="poster-stat">' + FCL.ICONS.diamondStar(true) + ' <b>' + advCleared + '/' + FCL.CONFIG.ADVENTURES.length + ' • ЭТ.' + tFloor + '</b></span><i class="pf-i">›</i></div>' +
        '</div>' +
      '</button>' +
      '<button type="button" class="poster-card poster-tall poster-arena' + (ulM.arena ? '' : ' is-mode-locked') + '" id="go-arena">' +
        '<div class="poster-banner cyan"><span>ТУРНИРНАЯ АРЕНА</span></div>' +
        '<div class="poster-art-wrap poster-art-full" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.08) 0%, rgba(10,6,4,0.04) 56%, rgba(10,6,4,0.82) 100%), url(' + (A.ui_poster_arena || A.bg_dragon) + ')">' +
          '<em class="poster-timer-bar cyan">ЛИГА: ' + lg.name.toUpperCase() + '</em>' +
        '</div>' +
        '<div class="poster-foot">' +
          '<div class="pf-txt">Сражайся за высшую лигу и осколки Валькирии!</div>' +
          '<div class="poster-foot-row"><span class="poster-stat">' + FCL.ICONS.diamondStar(true) + ' <b>' + (m.arenaPts || 0) + '</b></span><i class="pf-i">›</i></div>' +
        '</div>' +
      '</button>' +
      '<button type="button" class="poster-card poster-tall poster-chal' + (ulM.challenges ? '' : ' is-mode-locked') + '" id="go-challenges">' +
        '<div class="poster-banner orange"><span>ИСПЫТАНИЯ И РЕЙД</span></div>' +
        '<div class="poster-art-wrap poster-art-full" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.08) 0%, rgba(10,6,4,0.04) 56%, rgba(10,6,4,0.82) 100%), url(' + (A.ui_poster_raid || A.bg_lava) + ')">' +
          ('<em class="poster-timer-bar red">' + (raidReady > 0 ? ('СУНДУКИ РЕЙДА: ' + raidReady + '!') : 'РЕЙД ТИТАНА • 10 СУНДУКОВ') + '</em>') +
        '</div>' +
        '<div class="poster-foot">' +
          '<div class="pf-txt">Тактические правила и Мировой Рейд Титана!</div>' +
          '<div class="poster-foot-row"><span class="poster-stat">' + FCL.ICONS.diamondStar(true) + ' <b>5 РЕЖ.</b></span><i class="pf-i">›</i></div>' +
        '</div>' +
      '</button>';

    var rhbBest = document.getElementById('rhb-best');
    if (rhbBest) rhbBest.textContent = 'РЕКОРД: ' + (FCL.STATE.meta.bestRiftWave || 0) + ' ВОЛН';
    var btnRift = document.getElementById('btn-mode-rift');
    if (btnRift) {
      if (FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS.ui_bg_rift) {
        btnRift.style.backgroundImage = 'linear-gradient(90deg, rgba(16,6,28,0.86) 0%, rgba(28,10,48,0.58) 58%, rgba(16,6,28,0.88) 100%), url(' + FCL.CONFIG.ASSETS.ui_bg_rift + ')';
        btnRift.style.backgroundSize = 'cover';
        btnRift.style.backgroundPosition = 'center';
      }
      btnRift.classList.toggle('is-mode-locked', !ulM.rift);
      if (rhbBest && !ulM.rift) rhbBest.innerHTML = FCL.ICONS.get('lock', 'ico-xs') + ' ПОСЛЕ ГЛАВЫ 1';
      btnRift.onclick = function() {
        FCL.AUDIO.click();
        if (!ulM.rift) {
          if (self.showToast) self.showToast('ЗАКРЫТО: Бесконечный Разлом откроется после победы над Лордом Лавы (Глава 1)!', '#c45cff');
          return;
        }
        self.openSquadPicker({
          mode: 'rift',
          title: 'БЕСКОНЕЧНЫЙ РАЗЛОМ • РОГАЛИК',
          bg: 'bg_astral',
          scale: 1.0,
          waves: [['imp', 'goblin', 'imp']],
          rewardGold: 0, rewardSparks: 0, rewardSeals: 0, rewardMats: []
        });
      };
    }
    var btnDaily = document.getElementById('go-daily');
    if (btnDaily) {
      if (A && (A.ui_poster_daily || A.ui_bg_daily)) {
        btnDaily.style.backgroundImage = 'linear-gradient(90deg, rgba(16,12,7,0.88) 0%, rgba(20,16,9,0.62) 55%, rgba(14,10,6,0.90) 100%), url(' + (A.ui_poster_daily || A.ui_bg_daily) + ')';
        btnDaily.style.backgroundSize = 'cover';
        btnDaily.style.backgroundPosition = 'center';
      }
      btnDaily.classList.toggle('is-mode-locked', !ulM.daily);
      var dStat = document.getElementById('dhb-stat');
      if (dStat) dStat.innerHTML = ulM.daily ? 'БЕЗ ЛИМИТОВ' : (FCL.ICONS.get('lock', 'ico-xs') + ' ПОСЛЕ 1-2');
      btnDaily.onclick = function() {
        FCL.AUDIO.click();
        if (!ulM.daily) {
          if (self.showToast) self.showToast('ЗАКРЫТО: Ежедневные Добычи откроются после Эпизода 1-2!', '#e0a42b');
          return;
        }
        FCL.UI.go('daily');
      };
    }
    document.getElementById('go-story').addEventListener('click', function() { FCL.UI.go('chapters'); });
    document.getElementById('go-adventures').addEventListener('click', function() { FCL.UI.go('adventures'); });
    document.getElementById('go-arena').addEventListener('click', function() { FCL.UI.go('arena'); });
    document.getElementById('go-challenges').addEventListener('click', function() { FCL.UI.go('challenges'); });
    if (this.startModesFx) this.startModesFx();
  },

  _modesFxRaf: null,
  _modesFxState: null,

  stopModesFx() {
    if (this._modesFxRaf) {
      cancelAnimationFrame(this._modesFxRaf);
      this._modesFxRaf = null;
    }
  },

  // v16.18 Step 5: Living Forge Hub Ambient Canvas (Hades/Diablo-grade rising molten embers, drifting heat rays & Endless Rift sparks — zero shadowBlur, stops on tab exit!)
  startModesFx() {
    this.stopModesFx();
    var cvs = document.getElementById('modes-fx-canvas');
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    var self = this;

    if (!this._modesFxState) {
      var s = 42421337;
      function rnd() {
        s = (s + 0x6D2B79F5) | 0;
        var t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      }
      var embers = [];
      for (var i = 0; i < 42; i++) {
        var isRift = (i >= 30);
        embers.push({
          x: isRift ? (0.04 + rnd() * 0.92) : rnd(),
          y: isRift ? (0.72 + rnd() * 0.26) : (0.04 + rnd() * 0.94),
          vx: (rnd() - 0.36) * (isRift ? 0.028 : 0.024),
          vy: -(0.042 + rnd() * (isRift ? 0.045 : 0.075)),
          r: isRift ? (1.7 + rnd() * 2.1) : (1.6 + rnd() * 2.6),
          ph: rnd() * 6.28,
          kind: isRift ? 'rift' : (i < 14 ? 'gold' : 'ember')
        });
      }
      this._modesFxState = { embers: embers, t: 0 };
    }
    var st = this._modesFxState;
    var last = performance.now();

    function drawFrame(dt) {
      var host = cvs.parentElement;
      var w = Math.max(320, (host && host.clientWidth) ? host.clientWidth : (window.innerWidth || 844));
      var h = Math.max(200, (host && host.clientHeight) ? host.clientHeight : 300);
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      var tw = Math.round(w * dpr), th = Math.round(h * dpr);
      if (cvs.width !== tw || cvs.height !== th) {
        cvs.width = tw;
        cvs.height = th;
      }
      st.t += dt;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. Subtle drifting diagonal furnace sunbeams + warm hearth breath at edges
      var breath = 0.5 + 0.5 * Math.sin(st.t * 1.45);
      for (var r = 0; r < 3; r++) {
        var rx = w * (0.14 + r * 0.34) + Math.sin(st.t * 0.42 + r * 2.1) * 26;
        var rw = w * (0.075 + (r % 2) * 0.03);
        var beamG = ctx.createLinearGradient(rx, 0, rx - 60, h);
        beamG.addColorStop(0, 'rgba(255, 206, 98, ' + (0.055 + breath * 0.028).toFixed(3) + ')');
        beamG.addColorStop(0.55, 'rgba(255, 138, 42, ' + (0.022 + breath * 0.012).toFixed(3) + ')');
        beamG.addColorStop(1, 'rgba(255, 110, 24, 0)');
        ctx.fillStyle = beamG;
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + rw, 0);
        ctx.lineTo(rx + rw - 74, h);
        ctx.lineTo(rx - 74, h);
        ctx.closePath();
        ctx.fill();
      }

      // Warm Forge hearth rim along bottom-left & Arcane Rift pulse along bottom-right
      var fg = ctx.createRadialGradient(w * 0.22, h * 1.05, 8, w * 0.22, h * 1.05, w * 0.40);
      fg.addColorStop(0, 'rgba(255, 132, 32, ' + (0.14 + breath * 0.07).toFixed(3) + ')');
      fg.addColorStop(0.55, 'rgba(255, 76, 16, ' + (0.045 + breath * 0.025).toFixed(3) + ')');
      fg.addColorStop(1, 'rgba(255, 76, 16, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, w, h);

      var rg = ctx.createRadialGradient(w * 0.78, h * 0.94, 8, w * 0.78, h * 0.94, w * 0.36);
      rg.addColorStop(0, 'rgba(196, 86, 255, ' + (0.12 + (1 - breath) * 0.06).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(196, 86, 255, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);

      // 2. Crisp rising molten embers, glowing spark streaks & violet rift wisps!
      for (var i = 0; i < st.embers.length; i++) {
        var e = st.embers[i];
        var swx = e.vx + Math.sin(st.t * 1.9 + e.ph) * 0.014;
        e.x += swx * dt;
        e.y += e.vy * dt;
        if (e.kind === 'rift') {
          if (e.y < 0.66) { e.y = 0.99; e.x = 0.04 + ((e.x + 0.37) % 0.92); }
        } else {
          if (e.y < -0.04) { e.y = 1.03; e.x = ((e.x + 0.29) % 1 + 1) % 1; }
        }
        if (e.x < -0.02) e.x = 1.02;
        if (e.x > 1.02) e.x = -0.02;

        var px = e.x * w;
        var py = e.y * h;
        var edgeFade = Math.min(1, Math.min((e.y + 0.03) * 6.0, (1.03 - e.y) * 6.0));
        var twk = 0.52 + 0.48 * Math.sin(st.t * 4.8 + e.ph);
        var al = Math.max(0, Math.min(0.95, edgeFade * twk * (e.kind === 'rift' ? 0.88 : 0.92)));
        if (al <= 0.04) continue;

        var colRgb = e.kind === 'rift' ? '210,108,255' : (e.kind === 'gold' ? '255,212,68' : '255,112,28');
        var colCore = e.kind === 'rift' ? '#fae6ff' : '#fffbe6';

        // v16.18 Step 6: Cached 32x32 offscreen glow stamp (ZERO gradient allocations per frame!)
        if (!self._modesFxStamps) {
          self._modesFxStamps = {};
          var defs = { rift: '210,108,255', gold: '255,212,68', ember: '255,112,28' };
          Object.keys(defs).forEach(function(dk) {
            var sc = document.createElement('canvas'); sc.width = 32; sc.height = 32;
            var sctx = sc.getContext('2d');
            var sg = sctx.createRadialGradient(16, 16, 1, 16, 16, 16);
            sg.addColorStop(0, 'rgba(' + defs[dk] + ',0.78)');
            sg.addColorStop(0.45, 'rgba(' + defs[dk] + ',0.28)');
            sg.addColorStop(1, 'rgba(' + defs[dk] + ',0)');
            sctx.fillStyle = sg; sctx.fillRect(0, 0, 32, 32);
            self._modesFxStamps[dk] = sc;
          });
        }
        var hr = e.r * 3.8;
        var stImg = self._modesFxStamps[e.kind] || self._modesFxStamps.ember;
        if (stImg) {
          ctx.globalAlpha = al * 0.85;
          ctx.drawImage(stImg, px - hr, py - hr, hr * 2, hr * 2);
          ctx.globalAlpha = 1;
        }

        // Visible rising spark trail
        var tailX = px - swx * w * 0.28;
        var tailY = py - e.vy * h * 0.34;
        ctx.strokeStyle = 'rgba(' + colRgb + ',' + (al * 0.72).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.1, e.r * 0.78);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Razor-sharp incandescent core
        ctx.fillStyle = colCore;
        ctx.globalAlpha = al;
        ctx.beginPath();
        ctx.arc(px, py, e.r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    this._stepModesFx = drawFrame;
    drawFrame(0.016);

    function tick(now) {
      if (self.curScreen !== 'modes' || !document.body.contains(cvs)) {
        self._modesFxRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (!document.hidden && !document.querySelector('.comic-modal.open')) {
        drawFrame(dt);
      }
      self._modesFxRaf = requestAnimationFrame(tick);
    }
    this._modesFxRaf = requestAnimationFrame(tick);
  }
});
