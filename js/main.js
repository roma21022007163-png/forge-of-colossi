// === js/main.js ===
/* ============================================================================
   MAIN BOOTSTRAP — Event Bindings & Lifecycle
   ============================================================================ */
window.addEventListener('DOMContentLoaded', function() {
  FCL.STATE.load();
  if (FCL.MOBILE && FCL.MOBILE.init) FCL.MOBILE.init();
  // Hydrate static comic SVG icons in top-bar & bottom-nav
  var svgHolders = document.querySelectorAll('[data-svg]');
  for (var si = 0; si < svgHolders.length; si++) {
    svgHolders[si].innerHTML = FCL.ICONS.get(svgHolders[si].dataset.svg, '');
  }

  FCL.BATTLE.initCanvas();

  var bm = document.getElementById('bnav-mascot-ico');
  if (bm && FCL.ICONS.mascot) bm.innerHTML = FCL.ICONS.mascot();
  var bmb = document.getElementById('btn-bnav-mascot');
  if (bmb) bmb.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.openSettingsModal(); });
  var pg = document.getElementById('btn-plus-gold');
  if (pg) pg.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('daily'); });
  var ps = document.getElementById('btn-plus-sparks');
  if (ps) ps.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('daily'); });
  var pl = document.getElementById('btn-plus-seals');
  if (pl) pl.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('arena'); });

  // Bind Bottom Nav
  var navBtns = document.querySelectorAll('.bnav-btn');
  for (var i = 0; i < navBtns.length; i++) {
    navBtns[i].addEventListener('click', function() {
      FCL.AUDIO.init();
      FCL.UI.go(this.dataset.nav);
    });
  }

  // Top Bar & Settings Audio Controls (unified BGM/SFX toggles)
  function toggleSfxSetting() {
    FCL.AUDIO.init();
    FCL.AUDIO.sfxOn = !FCL.AUDIO.sfxOn;
    FCL.STATE.meta.sfxOn = FCL.AUDIO.sfxOn;
    if (FCL.AUDIO.setSfxVol) FCL.AUDIO.setSfxVol(FCL.AUDIO.sfxVol);
    FCL.STATE.save();
    if (FCL.AUDIO.sfxOn) FCL.AUDIO.click();
    FCL.UI.syncTopBar();
  }
  function toggleBgmSetting() {
    FCL.AUDIO.init();
    FCL.AUDIO.bgmOn = !FCL.AUDIO.bgmOn;
    FCL.STATE.meta.bgmOn = FCL.AUDIO.bgmOn;
    if (FCL.AUDIO.setBgmVol) FCL.AUDIO.setBgmVol(FCL.AUDIO.bgmVol);
    if (FCL.AUDIO.syncExternalBgm) FCL.AUDIO.syncExternalBgm(FCL.AUDIO.bgmMode || 'hub');
    FCL.STATE.save();
    FCL.AUDIO.click();
    FCL.UI.syncTopBar();
  }
  document.getElementById('btn-top-sfx').addEventListener('click', toggleSfxSetting);
  document.getElementById('btn-top-bgm').addEventListener('click', toggleBgmSetting);
  var _sbBgm = document.getElementById('btn-set-bgm');
  if (_sbBgm) _sbBgm.addEventListener('click', toggleBgmSetting);
  var _sbSfx = document.getElementById('btn-set-sfx');
  if (_sbSfx) _sbSfx.addEventListener('click', toggleSfxSetting);
  var _sbCin = document.getElementById('btn-set-cinema');
  if (_sbCin) {
    _sbCin.addEventListener('click', function() {
      FCL.AUDIO.init();
      var nextMode = (FCL.STATE.meta.cinemaMode === 'fast') ? 'full' : 'fast';
      FCL.STATE.meta.cinemaMode = nextMode;
      FCL.STATE.save();
      FCL.AUDIO.click();
      if (FCL.UI && FCL.UI.syncSettingsAudio) FCL.UI.syncSettingsAudio();
      if (FCL.UI && FCL.UI.showToast) {
        FCL.UI.showToast(
          nextMode === 'full'
            ? 'Кино: ПОЛНОЕ — ульты и дуэты в полном ритме'
            : 'Кино: БЫСТРОЕ — ускоренные ульты для фарма',
          nextMode === 'full' ? '#ffd84a' : '#8ec8ff'
        );
      }
    });
  }
  var _sbPfx = document.getElementById('btn-set-postfx');
  if (_sbPfx) {
    _sbPfx.addEventListener('click', function() {
      FCL.AUDIO.init();
      var nextPfx = !(FCL.STATE.meta.postFx !== false);
      FCL.STATE.meta.postFx = nextPfx;
      FCL.STATE.save();
      FCL.AUDIO.click();
      if (!nextPfx && FCL.POSTFX && FCL.POSTFX.hide) FCL.POSTFX.hide();
      if (FCL.UI && FCL.UI.syncSettingsAudio) FCL.UI.syncSettingsAudio();
      if (FCL.UI && FCL.UI.showToast) {
        FCL.UI.showToast(
          nextPfx ? 'WebGL-шейдеры ВКЛ (Bloom, марево, кино-цвет)' : 'WebGL-шейдеры ВЫКЛ (классический 2D Canvas)',
          nextPfx ? '#ffd84a' : '#9ab4cc'
        );
      }
    });
  }

  var _rngBgm = document.getElementById('rng-set-bgm');
  if (_rngBgm) {
    _rngBgm.addEventListener('input', function() {
      FCL.AUDIO.init();
      var val = Math.max(0, Math.min(100, parseInt(this.value, 10) || 0)) / 100;
      FCL.AUDIO.bgmOn = val > 0;
      FCL.STATE.meta.bgmOn = FCL.AUDIO.bgmOn;
      FCL.STATE.meta.bgmVol = val;
      if (FCL.AUDIO.setBgmVol) FCL.AUDIO.setBgmVol(val);
      if (FCL.AUDIO.syncExternalBgm) FCL.AUDIO.syncExternalBgm(FCL.AUDIO.bgmMode || 'hub');
      FCL.STATE.save();
      FCL.UI.syncTopBar();
    });
  }
  var _rngSfx = document.getElementById('rng-set-sfx');
  if (_rngSfx) {
    _rngSfx.addEventListener('input', function() {
      FCL.AUDIO.init();
      var val = Math.max(0, Math.min(100, parseInt(this.value, 10) || 0)) / 100;
      FCL.AUDIO.sfxOn = val > 0;
      FCL.STATE.meta.sfxOn = FCL.AUDIO.sfxOn;
      FCL.STATE.meta.sfxVol = val;
      if (FCL.AUDIO.setSfxVol) FCL.AUDIO.setSfxVol(val);
      FCL.STATE.save();
      FCL.UI.syncTopBar();
    });
    _rngSfx.addEventListener('change', function() {
      if (FCL.AUDIO.sfxOn) FCL.AUDIO.click();
    });
  }
  var _btnSaveTog = document.getElementById('btn-set-save-toggle');
  if (_btnSaveTog) {
    _btnSaveTog.addEventListener('click', function() {
      FCL.AUDIO.click();
      var dr = document.getElementById('set-save-drawer');
      if (!dr) return;
      var openNow = dr.classList.toggle('hidden') === false;
      _btnSaveTog.textContent = openNow ? 'ЭКСПОРТ / ИМПОРТ ▴' : 'ЭКСПОРТ / ИМПОРТ ▾';
      if (openNow) {
        var ta = document.getElementById('set-save-code');
        if (ta) ta.value = FCL.STATE.exportSaveCode();
      }
    });
  }
  var _btnVer = document.getElementById('btn-set-version');
  if (_btnVer) {
    var _verTaps = 0, _verTapTs = 0;
    _btnVer.addEventListener('click', function() {
      var now = Date.now();
      if (now - _verTapTs > 1800) _verTaps = 0;
      _verTapTs = now;
      _verTaps++;
      if (_verTaps >= 7) {
        _verTaps = 0;
        var qaB = document.getElementById('btn-set-qa');
        if (qaB) qaB.classList.remove('hidden');
        FCL.AUDIO.click();
        if (FCL.UI && FCL.UI.showToast) FCL.UI.showToast('Режим разработчика открыт (QA-ТЕСТ)', '#ffd84a');
      }
    });
  }

  // Back buttons
    var _tabA1 = document.getElementById('btn-adv-tab-tow');
  if (_tabA1) _tabA1.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('tower'); });
  var _tabT1 = document.getElementById('btn-tow-tab-adv');
  if (_tabT1) _tabT1.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('adventures'); });
  document.getElementById('btn-ch-back').addEventListener('click', function() { FCL.UI.go('modes'); });
  document.getElementById('btn-ep-back').addEventListener('click', function() { FCL.UI.go('chapters'); });
  document.getElementById('btn-daily-back').addEventListener('click', function() { FCL.UI.go('modes'); });
  document.getElementById('btn-arena-back').addEventListener('click', function() { FCL.UI.go('modes'); });
  document.getElementById('btn-chal-back').addEventListener('click', function() { FCL.UI.go('modes'); });
  document.getElementById('btn-raid-back').addEventListener('click', function() { FCL.UI.go('modes'); });
  var _tabCR = document.getElementById('btn-chal-tab-raid');
  if (_tabCR) _tabCR.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('raid'); });
  var _tabRC = document.getElementById('btn-raid-tab-chal');
  if (_tabRC) _tabRC.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('challenges'); });
  var _topHall = document.getElementById('btn-top-hall');
  if (_topHall) _topHall.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('hall'); });
  var _tabQH = document.getElementById('btn-q-tab-hall');
  if (_tabQH) _tabQH.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('hall'); });
  var _tabHQ = document.getElementById('btn-hall-tab-q');
  if (_tabHQ) _tabHQ.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.go('quests'); });
  document.getElementById('btn-hd-back').addEventListener('click', function() { FCL.UI.go('roster'); });

  // Normal / Hard Episode Toggle
  document.getElementById('btn-diff-norm').addEventListener('click', function() {
    FCL.AUDIO.click(); FCL.UI.curHard = false; FCL.UI.renderEpisodes();
  });
  document.getElementById('btn-diff-hard').addEventListener('click', function() {
    FCL.AUDIO.click(); FCL.UI.curHard = true; FCL.UI.renderEpisodes();
  });

  // Hero Detail Prev / Next Arrows
  document.getElementById('btn-hd-prev').addEventListener('click', function() { FCL.UI.flipHero(-1); });
  document.getElementById('btn-hd-next').addEventListener('click', function() { FCL.UI.flipHero(1); });

  // Modals Close & Confirm
  document.getElementById('btn-fm-close').addEventListener('click', function() {
    document.getElementById('find-modal').classList.remove('open');
  });
  document.getElementById('btn-sqm-close').addEventListener('click', function() {
    document.getElementById('squad-modal').classList.remove('open');
  });
  document.getElementById('btn-sqm-auto').addEventListener('click', function() {
    FCL.AUDIO.click();
    if (!FCL.UI.pendingMatch) return;
    FCL.UI.pendingMatch.squad = FCL.STATE.autoPickSquad(FCL.UI.pendingMatch);
    FCL.UI.renderSquadPickerBody();
  });
  document.getElementById('btn-sqm-go').addEventListener('click', function() {
    FCL.AUDIO.init(); FCL.UI.launchPendingMatch();
  });
  document.getElementById('btn-fgm-close').addEventListener('click', function() {
    FCL.UI.closeForgeModal();
  });

  // Battle HUD Controls
  document.getElementById('btn-bat-speed').addEventListener('click', function() {
    FCL.AUDIO.click();
    FCL.BATTLE.speedMult = FCL.BATTLE.speedMult === 1 ? 2 : (FCL.BATTLE.speedMult === 2 ? 3 : 1);
    FCL.BATTLE.syncHud();
  });
  document.getElementById('btn-bat-auto').addEventListener('click', function() {
    FCL.AUDIO.click();
    FCL.BATTLE.autoMode = !FCL.BATTLE.autoMode;
    FCL.BATTLE.syncHud();
    if (FCL.BATTLE.autoMode && FCL.BATTLE.phase === 'player_input' && FCL.BATTLE.activeUnit) {
      FCL.BATTLE.runAutoHeroTurn(FCL.BATTLE.activeUnit);
    }
  });
  var btnQ = document.getElementById('btn-bat-quench');
  if (btnQ) btnQ.addEventListener('click', function() {
    FCL.BATTLE.triggerQuench();
  });
  document.getElementById('btn-bat-duo').addEventListener('click', function() {
    FCL.BATTLE.triggerDuoUltimate();
  });
  document.getElementById('btn-bat-forge').addEventListener('click', function() {
    FCL.AUDIO.click();
    FCL.UI.openForgeModal();
  });
  document.getElementById('btn-bat-exit').addEventListener('click', function() {
    FCL.AUDIO.click();
    if (!FCL.STATE.meta.prologueDone) {
      FCL.STATE.meta.prologueDone = true;
      FCL.STATE.save();
    }
    FCL.BATTLE.stop();
    FCL.UI.go('modes');
  });


  document.getElementById('btn-tower-back').addEventListener('click', function() { FCL.UI.go('modes'); });
  document.getElementById('btn-adv-back').addEventListener('click', function() { FCL.UI.go('modes'); });
  document.getElementById('btn-rm-close').addEventListener('click', function() { document.getElementById('relic-modal').classList.remove('open'); });
  var btnCdmClose = document.getElementById('btn-cdm-close');
  if (btnCdmClose) {
    btnCdmClose.addEventListener('click', function() {
      FCL.AUDIO.click();
      document.getElementById('cards-modal').classList.remove('open');
      if (FCL.UI && FCL.UI._cardsCloseCb) { var cb = FCL.UI._cardsCloseCb; FCL.UI._cardsCloseCb = null; cb(); }
    });
  }
  var btnPkmClose = document.getElementById('btn-pkm-close');
  if (btnPkmClose) {
    btnPkmClose.addEventListener('click', function() {
      FCL.AUDIO.click();
      document.getElementById('pack-modal').classList.remove('open');
      if (FCL.UI && FCL.UI._clearPackTimers) FCL.UI._clearPackTimers();
      if (FCL.UI && FCL.UI._packCloseCb) { var pcb = FCL.UI._packCloseCb; FCL.UI._packCloseCb = null; pcb(); }
    });
  }
  var btnPkmOk = document.getElementById('btn-pkm-ok');
  if (btnPkmOk) {
    btnPkmOk.addEventListener('click', function() {
      if (FCL.UI && FCL.UI.isPackOkLocked && FCL.UI.isPackOkLocked()) return;
      FCL.AUDIO.click();
      if (FCL.UI && FCL.UI.revealAllPackCards && FCL.UI.revealAllPackCards()) return;
      document.getElementById('pack-modal').classList.remove('open');
      if (FCL.UI && FCL.UI._clearPackTimers) FCL.UI._clearPackTimers();
      if (FCL.UI && FCL.UI._packCloseCb) { var pcb2 = FCL.UI._packCloseCb; FCL.UI._packCloseCb = null; pcb2(); }
    });
  }
  ['btn-ch-chronicles', 'btn-set-chronicles'].forEach(function(cid) {
    var cel = document.getElementById(cid);
    if (!cel) return;
    cel.addEventListener('click', function() {
      FCL.AUDIO.init(); FCL.AUDIO.click();
      var sm = document.getElementById('settings-modal');
      if (sm) sm.classList.remove('open');
      if (FCL.UI && FCL.UI.openStoryBook) FCL.UI.openStoryBook();
    });
  });
  ['cards-modal', 'pack-modal', 'relic-modal', 'find-modal', 'settings-modal', 'story-book-modal', 'login-modal', 'codex-modal', 'inspect-modal'].forEach(function(mid) {
    var mel = document.getElementById(mid);
    if (!mel) return;
    mel.addEventListener('click', function(e) {
      if (e.target === mel) {
        FCL.AUDIO.click();
        mel.classList.remove('open');
        if (mid === 'cards-modal' && FCL.UI && FCL.UI._cardsCloseCb) { var cb2 = FCL.UI._cardsCloseCb; FCL.UI._cardsCloseCb = null; cb2(); }
        if (mid === 'pack-modal') { if (FCL.UI && FCL.UI._clearPackTimers) FCL.UI._clearPackTimers(); if (FCL.UI && FCL.UI._packCloseCb) { var pcb3 = FCL.UI._packCloseCb; FCL.UI._packCloseCb = null; pcb3(); } }
        if ((mid === 'settings-modal' || mid === 'inspect-modal') && FCL.BATTLE && FCL.BATTLE.active) { FCL.BATTLE.paused = false; FCL.BATTLE.lastTs = performance.now(); }
        if (mid === 'story-book-modal' && FCL.UI && FCL.UI.stopStoryModalFx) { FCL.UI.stopStoryModalFx(); FCL.UI.stopTypewriter(); }
      }
    });
  });
  function syncViewportClasses() {
    var sh = document.getElementById('app-shell');
    if (!sh) return;
    var vw = sh.clientWidth || window.innerWidth || 844;
    var vh = sh.clientHeight || window.innerHeight || 390;
    sh.classList.toggle('is-portrait', vw > 0 && vw <= 560 && vh > vw);
    sh.classList.toggle('is-compact-h', vh > 0 && vh <= 400);
  }
  syncViewportClasses();
  window.addEventListener('resize', function() {
    syncViewportClasses();
    if (FCL.UI && FCL.UI.curScreen === 'episodes' && FCL.UI.syncEpisodePath) FCL.UI.syncEpisodePath();
  });
  window.addEventListener('orientationchange', function() { setTimeout(syncViewportClasses, 80); });
  document.getElementById('btn-set-close').addEventListener('click', function() { document.getElementById('settings-modal').classList.remove('open'); if (FCL.BATTLE && FCL.BATTLE.active) { FCL.BATTLE.paused = false; FCL.BATTLE.lastTs = performance.now(); } });
  document.getElementById('btn-set-copy').addEventListener('click', function() {
    var ta = document.getElementById('set-save-code');
    if (ta) {
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      FCL.UI.showToast('Код сохранения скопирован!', '#5cff9d');
    }
  });
  document.getElementById('btn-set-import').addEventListener('click', function() {
    var ta = document.getElementById('set-save-code');
    if (ta && FCL.STATE.importSaveCode(ta.value)) {
      FCL.AUDIO.win();
      document.getElementById('settings-modal').classList.remove('open');
      FCL.UI.go('modes');
      FCL.UI.showToast('Прогресс успешно восстановлен!', '#5cff9d');
    } else {
      FCL.UI.showToast('Неверный код сохранения', '#ff4f62');
    }
  });

  // v16.4 Mobile Native Controls (Haptics, Fullscreen, JSON File Save, Offline Precache)
  var btnSetVib = document.getElementById('btn-set-vib');
  if (btnSetVib) {
    btnSetVib.addEventListener('click', function() {
      if (!FCL.MOBILE) return;
      FCL.MOBILE.hapticsOn = !FCL.MOBILE.hapticsOn;
      FCL.STATE.meta.hapticsOn = FCL.MOBILE.hapticsOn;
      FCL.STATE.save();
      if (FCL.MOBILE.hapticsOn) FCL.MOBILE.crit();
      FCL.AUDIO.click();
      FCL.UI.syncSettingsAudio();
    });
  }
  var btnSetFs = document.getElementById('btn-set-fs');
  if (btnSetFs) {
    btnSetFs.addEventListener('click', function() {
      FCL.AUDIO.click();
      if (FCL.MOBILE && FCL.MOBILE.toggleFullscreen) FCL.MOBILE.toggleFullscreen();
    });
  }
  var btnFileExp = document.getElementById('btn-set-file-exp');
  if (btnFileExp) {
    btnFileExp.addEventListener('click', function() {
      FCL.AUDIO.click();
      if (FCL.MOBILE && FCL.MOBILE.exportSaveFile) FCL.MOBILE.exportSaveFile();
    });
  }
  var btnFileImp = document.getElementById('btn-set-file-imp');
  var inpFile = document.getElementById('set-file-input');
  if (btnFileImp && inpFile) {
    btnFileImp.addEventListener('click', function() { FCL.AUDIO.click(); inpFile.value = ''; inpFile.click(); });
    inpFile.addEventListener('change', function() {
      var f = inpFile.files && inpFile.files[0];
      if (!f || typeof FileReader === 'undefined') return;
      var rd = new FileReader();
      rd.onload = function() {
        if (FCL.MOBILE && FCL.MOBILE.importSaveText(rd.result)) {
          FCL.AUDIO.win();
          document.getElementById('settings-modal').classList.remove('open');
          FCL.UI.go('modes');
          FCL.UI.showToast('Сохранение загружено из файла!', '#5cff9d');
        } else {
          FCL.UI.showToast('Неверный файл сохранения', '#ff4f62');
        }
      };
      rd.readAsText(f);
    });
  }
  var btnOffline = document.getElementById('btn-set-offline');
  if (btnOffline) {
    btnOffline.addEventListener('click', function() {
      FCL.AUDIO.click();
      if (!FCL.MOBILE || !FCL.MOBILE.cacheAllOffline) return;
      btnOffline.disabled = true;
      btnOffline.textContent = 'КЭШ 0%...';
      FCL.MOBILE.cacheAllOffline(
        function(done, total) {
          btnOffline.textContent = 'КЭШ ' + Math.round((done / Math.max(1, total)) * 100) + '%';
        },
        function(res) {
          btnOffline.disabled = false;
          if (res && res.ok) {
            btnOffline.textContent = 'ОФФЛАЙН ✓';
            FCL.AUDIO.win();
            FCL.UI.showToast('Готово! Все ' + res.done + ' файлов сохранены для игры без сети.', '#5cff9d');
          } else {
            btnOffline.textContent = 'ОФФЛАЙН-КЭШ';
            FCL.UI.showToast((res && res.msg) || 'Не удалось скачать кэш', '#ff4f62');
          }
        }
      );
    });
  }

    // v4.0 Chrome QA Bot Trigger
  var btnSetQa = document.getElementById('btn-set-qa');
  if (btnSetQa) {
    btnSetQa.addEventListener('click', function() {
      FCL.AUDIO.init(); FCL.AUDIO.click();
      FCL.UI.runChromeQA();
    });
  }

  // v4.0 Global Tactile Tap Ripple + Micro-Spark Burst on every touch/click!
  (function initTapJuice() {
    var shell = document.getElementById('app-shell');
    if (!shell) return;
    var pool = [];
    for (var pi = 0; pi < 6; pi++) {
      var ring = document.createElement('div');
      ring.className = 'tap-fx-ring';
      for (var si = 0; si < 4; si++) {
        var sp = document.createElement('i');
        sp.className = 'tap-fx-sp sp-' + si;
        ring.appendChild(sp);
      }
      shell.appendChild(ring);
      pool.push(ring);
    }
    var pIdx = 0;
    shell.addEventListener('pointerdown', function(ev) {
      var r = shell.getBoundingClientRect();
      var x = ev.clientX - r.left;
      var y = ev.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      var node = pool[pIdx % pool.length]; pIdx++;
      node.style.left = Math.round(x) + 'px';
      node.style.top  = Math.round(y) + 'px';
      node.classList.remove('go');
      void node.offsetWidth;
      node.classList.add('go');
    }, { passive: true });
  })();

  // v16.15: 8-Scene 32s 2.5D Canvas Cinematic Intro (60 FPS HD + Synced Web Audio!)
  FCL.UI.openIntroVideo = function(onDone) {
    if (FCL.INTRO && FCL.INTRO.open) {
      FCL.INTRO.open(onDone);
    } else if (onDone) {
      onDone();
    }
  };

  var btnSetIntro = document.getElementById('btn-set-intro');
  if (btnSetIntro) {
    btnSetIntro.addEventListener('click', function() {
      FCL.AUDIO.init(); FCL.AUDIO.click();
      document.getElementById('settings-modal').classList.remove('open');
      FCL.UI.openIntroVideo(null);
    });
  }

  var btnSetPr = document.getElementById('btn-set-prologue');
  if (btnSetPr) {
    btnSetPr.addEventListener('click', function() {
      FCL.AUDIO.init(); FCL.AUDIO.click();
      document.getElementById('settings-modal').classList.remove('open');
      FCL.UI.openPrologue(true);
    });
  }
  var setConfirmBox = document.getElementById('set-reset-confirm');
  var btnSetClose = document.getElementById('btn-set-close');
  if (btnSetClose && setConfirmBox) {
    btnSetClose.addEventListener('click', function() { setConfirmBox.classList.remove('open'); });
  }
  document.getElementById('btn-set-reset').addEventListener('click', function() {
    FCL.AUDIO.click();
    if (setConfirmBox) setConfirmBox.classList.toggle('open');
  });
  var btnResetNo = document.getElementById('btn-set-reset-no');
  if (btnResetNo && setConfirmBox) {
    btnResetNo.addEventListener('click', function() {
      FCL.AUDIO.click();
      setConfirmBox.classList.remove('open');
    });
  }
  var btnResetYes = document.getElementById('btn-set-reset-yes');
  if (btnResetYes) {
    btnResetYes.addEventListener('click', function() {
      FCL.AUDIO.click();
      if (setConfirmBox) setConfirmBox.classList.remove('open');
      FCL.STATE.resetSave();
      document.getElementById('settings-modal').classList.remove('open');
      FCL.UI.go('modes');
      FCL.UI.showToast('Прогресс сброшен', '#ffd826');
    });
  }
  var btnBatIns = document.getElementById('btn-bat-inspect');
  if (btnBatIns) {
    btnBatIns.addEventListener('click', function() {
      FCL.AUDIO.click();
      if (FCL.UI && FCL.UI.openInspectModal) FCL.UI.openInspectModal();
    });
  }
  var bossBarTap = document.getElementById('bat-boss-bar');
  if (bossBarTap) {
    bossBarTap.addEventListener('click', function(ev) {
      if (ev && ev.target && ev.target.closest && ev.target.closest('.bb-part-btn')) return;
      if (!FCL.BATTLE || !FCL.BATTLE.active || FCL.BATTLE.phase === 'boss_intro' || FCL.BATTLE.phase === 'duo_cinematic') return;
      var aliveB = (FCL.BATTLE.enemies || []).find(function(e) { return e && e.alive && e.isBoss; });
      if (aliveB && FCL.UI && FCL.UI.openInspectModal) {
        FCL.AUDIO.click();
        FCL.UI.openInspectModal(aliveB.uid);
      }
    });
  }
  var btnInsClose = document.getElementById('btn-ins-close');
  if (btnInsClose) {
    btnInsClose.addEventListener('click', function() {
      FCL.AUDIO.click();
      if (FCL.UI && FCL.UI.closeInspectModal) FCL.UI.closeInspectModal();
    });
  }
  document.getElementById('btn-bat-help').addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.openHelpModal(); });
  document.getElementById('btn-hm-close').addEventListener('click', function() { document.getElementById('help-modal').classList.remove('open'); if (FCL.BATTLE && FCL.BATTLE.active) { FCL.BATTLE.paused = false; FCL.BATTLE.lastTs = performance.now(); } });
  var _hmR = document.getElementById('btn-hm-tab-rules');
  if (_hmR) _hmR.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.openHelpModal('rules'); });
  var _hmB = document.getElementById('btn-hm-tab-boss');
  if (_hmB) _hmB.addEventListener('click', function() { FCL.AUDIO.click(); FCL.UI.openHelpModal('boss'); });
  var orientClose = document.getElementById('btn-orient-close');
  if (orientClose) {
    orientClose.addEventListener('click', function() {
      var bar = document.getElementById('orient-hint');
      if (bar) bar.classList.add('dismissed');
    });
  }


  function syncShellHeight() {
    var sh = document.getElementById('app-shell');
    var h = window.innerHeight || document.documentElement.clientHeight || 360;
    if (sh && h >= 280) {
      sh.style.height = h + 'px';
      sh.style.minHeight = h + 'px';
    }
    FCL.BATTLE.resize();
  }
  syncShellHeight();
  window.addEventListener('resize', syncShellHeight);


  // Preload assets & launch Mode Hub!
  FCL.BATTLE.preloadAssets(function() {
    var boot = document.getElementById('boot-screen');
    if (boot) boot.classList.add('hidden');
    FCL.UI.go('modes');
    if (FCL.UI.syncLoginBadge) FCL.UI.syncLoginBadge();
    var btnLogin = document.getElementById('btn-top-login');
    if (btnLogin) btnLogin.addEventListener('click', function() { FCL.AUDIO.init(); FCL.AUDIO.click(); if (FCL.UI.openLoginModal) FCL.UI.openLoginModal(); });
    var btnCodex = document.getElementById('btn-top-codex');
    if (btnCodex) btnCodex.addEventListener('click', function() { FCL.AUDIO.init(); FCL.AUDIO.click(); if (FCL.UI.openCodexModal) FCL.UI.openCodexModal('bestiary'); });
    if (!FCL.STATE.meta.prologueDone && (FCL.STATE.meta.stats.wins || 0) === 0) {
      if (!FCL.STATE.meta.introSeen && FCL.UI.openIntroVideo) {
        FCL.UI.openIntroVideo(function() { FCL.UI.openPrologue(false); });
      } else {
        FCL.UI.openPrologue(false);
      }
    } else if (FCL.STATE.getLoginState && FCL.STATE.getLoginState().canClaim && FCL.UI.openLoginModal) {
      setTimeout(function() { FCL.UI.openLoginModal(); }, 450);
    }
  });

  
  // v13.3: Desktop Keyboard Controls in Battle (1-5 Skills, Q Quench, E Duo, F Forge, Space Auto, Tab Target, S Speed)
  document.addEventListener('keydown', function(ev) {
    if (!FCL.UI || FCL.UI.curScreen !== 'battle') return;
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    if (document.querySelector('.comic-modal.open')) return;
    var b = FCL.BATTLE;
    if (!b || !b.active) return;

    if (ev.key >= '1' && ev.key <= '5') {
      var idx = parseInt(ev.key, 10) - 1;
      if (b.phase === 'player_input' && b.playerSelectSkill) {
        ev.preventDefault();
        b.playerSelectSkill(idx);
      }
    } else if (ev.code === 'KeyQ') {
      var qBtn = document.getElementById('btn-bat-quench');
      if (qBtn && !qBtn.disabled) { ev.preventDefault(); qBtn.click(); }
    } else if (ev.code === 'KeyE') {
      var dBtn = document.getElementById('btn-bat-duo');
      if (dBtn && !dBtn.disabled) { ev.preventDefault(); dBtn.click(); }
    } else if (ev.code === 'KeyF') {
      var fBtn = document.getElementById('btn-bat-forge');
      if (fBtn && !fBtn.disabled) { ev.preventDefault(); fBtn.click(); }
    } else if (ev.code === 'Space') {
      var aBtn = document.getElementById('btn-bat-auto');
      if (aBtn) { ev.preventDefault(); aBtn.click(); }
    } else if (ev.code === 'KeyS') {
      var sBtn = document.getElementById('btn-bat-speed');
      if (sBtn) { ev.preventDefault(); sBtn.click(); }
    } else if (ev.code === 'Tab') {
      ev.preventDefault();
      var aliveE = (b.enemies || []).filter(function(e) { return e.alive; });
      if (aliveE.length > 1) {
        var curI = aliveE.findIndex(function(e) { return e.uid === b.targetId; });
        var nextE = aliveE[(curI + 1) % aliveE.length];
        if (nextE) { b.targetId = nextE.uid; FCL.AUDIO.click(); b.syncHud(); }
      }
    }
  });

  // Register Service Worker for offline caching on GitHub Pages / localhost
  if (!(FCL.MOBILE && FCL.MOBILE.isNative()) && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(function() {});
  }
});
