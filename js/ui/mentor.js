// === js/ui/mentor.js (v20.0.2 — Living Sensei-Mentor Hub Guide, 0 4th-wall breaks) ===
window.FCL = window.FCL || {};

FCL.MENTOR = {
  _reaction: null,
  _reactionTimer: null,
  _lastTargetEl: null,
  _idleIdx: 0,

  getMeta() {
    return (FCL.STATE && FCL.STATE.meta) ? FCL.STATE.meta : null;
  },

  isExileMode() {
    var m = this.getMeta();
    return Boolean(m && m.endingChoice === 'exile');
  },

  isForgiveMode() {
    var m = this.getMeta();
    return Boolean(m && m.endingChoice === 'forgive');
  },

  getGuideProfile() {
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    if (this.isExileMode()) {
      return {
        isBastion: true,
        shortTag: 'БАСТИОН',
        reopenTitle: 'Позвать Бастиона',
        hideTitle: 'Свернуть Бастиона',
        sheetSrc: A.story_bastion_emotions || 'assets/sprites/story/story_bastion_emotions.webp'
      };
    }
    var isForg = this.isForgiveMode();
    return {
      isBastion: false,
      shortTag: isForg ? 'МАСТЕР' : 'СЕНСЕЙ',
      reopenTitle: 'Позвать Наставника',
      hideTitle: 'Свернуть Наставника',
      sheetSrc: A.story_mentor_emotions || 'assets/sprites/story/story_mentor_emotions.webp'
    };
  },

  computeStep() {
    var m = this.getMeta();
    if (!m) return 0;
    var st = m.stats || {};
    var wins = st.wins || 0;
    var upg = st.upgrades || 0;
    var ch1 = st.ch1Clear || 0;
    var step = m.mentorStep || 0;
    if (ch1 > 0 || wins >= 4) {
      m.mentorStep = 5;
      return 5;
    }
    if (step < 1 && m.prologueDone) step = 1;
    if (step < 2 && wins >= 1) step = 2;
    if (step < 3 && upg >= 1) step = 3;
    if (step < 4 && ((st.smelts || 0) >= 1 || (st.packsOpened || 0) >= 1)) step = 4;
    m.mentorStep = step;
    return step;
  },

  clearHighlight() {
    if (this._lastTargetEl) {
      this._lastTargetEl.classList.remove('is-mentor-target');
      this._lastTargetEl = null;
    }
    var prev = document.querySelectorAll('.is-mentor-target');
    for (var i = 0; i < prev.length; i++) prev[i].classList.remove('is-mentor-target');
  },

  applyHighlight(targetKey) {
    this.clearHighlight();
    if (!targetKey) return;
    var el = null;
    if (targetKey === 'go-story') el = document.getElementById('go-story');
    else if (targetKey === 'bnav-roster') el = document.querySelector('#bottom-nav .bnav-btn[data-nav="roster"]');
    else if (targetKey === 'bnav-shop') el = document.querySelector('#bottom-nav .bnav-btn[data-nav="shop"]');
    if (el) {
      el.classList.add('is-mentor-target');
      this._lastTargetEl = el;
    }
  },

  react(eventKey, payload) {
    var cfg = (FCL.CONFIG && FCL.CONFIG.MENTOR_HUB_DIALOGUES) || null;
    if (!cfg) return;
    var srcMap = (this.isExileMode() && cfg.bastionExile) ? cfg.bastionExile : cfg.reactions;
    if (!srcMap) return;
    var pool = srcMap[eventKey] || (cfg.reactions && cfg.reactions[eventKey]);
    if (!pool || !pool.length) return;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    this._reaction = {
      emo: (payload && payload.emo) || pick.emo || 'calm',
      tag: (payload && payload.tag) || pick.tag || 'СЕНСЕЙ',
      text: (payload && payload.text) || pick.text || ''
    };
    if (this._reactionTimer) { clearTimeout(this._reactionTimer); this._reactionTimer = null; }
    var self = this;
    this._reactionTimer = setTimeout(function() {
      self._reaction = null;
      self.sync(FCL.UI && FCL.UI.curScreen);
    }, 10000);
    var m = this.getMeta();
    if (m && m.mentorMuted) m.mentorMuted = false;
    this.sync(FCL.UI && FCL.UI.curScreen);
  },

  toggleCollapse() {
    var m = this.getMeta();
    if (!m) return;
    m.mentorMuted = !m.mentorMuted;
    if (FCL.STATE && FCL.STATE.save) FCL.STATE.save();
    this.sync(FCL.UI && FCL.UI.curScreen);
  },

  cycleIdle() {
    this._idleIdx = (this._idleIdx + 1) % 3;
    this._reaction = null;
    this.sync(FCL.UI && FCL.UI.curScreen);
  },

  renderArenaHint() {
    var host = document.getElementById('arena-mentor-strip');
    if (!host) return;
    var m = this.getMeta() || {};
    var streak = m.arenaStreak || 0;
    var wagerOn = Boolean(FCL.STATE && FCL.STATE.isArenaWagerOn && FCL.STATE.isArenaWagerOn());
    var lg = (FCL.STATE && FCL.STATE.getArenaLeague) ? FCL.STATE.getArenaLeague() : null;
    var apexSh = (FCL.STATE && FCL.STATE.getArenaWagerApexShards) ? FCL.STATE.getArenaWagerApexShards(lg) : 0;
    var emoKey = 'calm';
    var prof = this.getGuideProfile();
    var tag = prof.shortTag;
    var text = prof.isBastion
      ? 'Две победы подряд откроют Ставку Чести ×2. Держи строй.'
      : 'Собери серию ×2 — откроется Ставка Чести.';
    if (wagerOn) {
      emoKey = 'rage';
      tag = 'СТАВКА ×2';
      text = apexSh > 0
        ? ('На кону серия и +' + apexSh + ' оск. Аурелиона. Не дрогни!')
        : 'На кону вся серия. Бей первым и не отдавай темп!';
    } else if (streak >= 2) {
      emoKey = 'fierce';
      tag = 'ВЫЗОВ';
      text = apexSh > 0
        ? ('Серия ×' + streak + '! Включи Ставку Чести — возьмёшь ×2 печатей и Аурелиона.')
        : ('Серия ×' + streak + '! Рискни в Ставке Чести ради ×2 печатей.');
    } else if (streak === 1) {
      emoKey = 'proud';
      tag = 'СЕРИЯ ×1';
      text = 'Ещё одна победа — и сможешь поднять Ставку Чести ×2.';
    }
    var emoMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTIONS) || {};
    var emoObj = emoMap[emoKey] || { col: '#ffd84a', quad: [0, 0] };
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var sheetSrc = prof.sheetSrc;
    var bx = (emoObj.quad && emoObj.quad[0]) ? '100%' : '0%';
    var by = (emoObj.quad && emoObj.quad[1]) ? '100%' : '0%';
    host.innerHTML =
      '<span class="arm-av" style="border-color:' + (emoObj.col || '#c9943e') + '"><span class="arm-av-img" style="background-image:url(' + sheetSrc + ');background-position:' + bx + ' ' + by + '"></span></span>' +
      '<span class="arm-tag" style="color:' + (emoObj.col || '#ffd84a') + '">' + tag + '</span>' +
      '<span class="arm-txt">' + text + '</span>';
  },

  sync(screen) {
    var host = document.getElementById('hub-mentor-widget');
    if (!host) return;
    if (screen && screen !== 'modes') {
      this.clearHighlight();
      return;
    }
    var m = this.getMeta();
    var muted = Boolean(m && m.mentorMuted);
    var cfg = (FCL.CONFIG && FCL.CONFIG.MENTOR_HUB_DIALOGUES) || { steps: [], reactions: {} };
    var emoMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTIONS) || {};
    var stepIdx = this.computeStep();

    var item = null;
    var targetKey = '';
    if (this._reaction) {
      item = this._reaction;
    } else if (stepIdx < cfg.steps.length) {
      item = cfg.steps[stepIdx];
      targetKey = item.target || '';
    } else {
      var idlePool = (this.isExileMode() && cfg.bastionExile && cfg.bastionExile.idle)
        ? cfg.bastionExile.idle
        : ((this.isForgiveMode() && cfg.reactions && cfg.reactions.forgiveIdle)
          ? cfg.reactions.forgiveIdle
          : ((cfg.reactions && cfg.reactions.idle) || []));
      item = idlePool[this._idleIdx % Math.max(1, idlePool.length)] || { emo: 'calm', tag: this.getGuideProfile().shortTag, text: 'Сталь готова к следующему удару.' };
    }

    if (!muted) this.applyHighlight(targetKey);
    else this.clearHighlight();

    var prof = this.getGuideProfile();
    var emoObj = emoMap[item.emo] || { label: 'СПОКОЙНО', col: '#e8c47a', quad: [0, 0] };
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var sheetSrc = prof.sheetSrc;
    var frameSrc = A.ui_mentor_hub_frame || 'assets/ui/mentor_hub_frame.webp';
    var bx = (emoObj.quad && emoObj.quad[0]) ? '100%' : '0%';
    var by = (emoObj.quad && emoObj.quad[1]) ? '100%' : '0%';

    host.classList.remove('hidden');
    host.classList.toggle('is-collapsed', muted);

    if (muted) {
      host.innerHTML =
        '<button type="button" class="mentor-reopen-btn" id="btn-mentor-toggle" title="' + prof.reopenTitle + '">' +
          '<span class="mentor-av-frame"><span class="mentor-av-img" style="background-image:url(' + sheetSrc + ');background-position:' + bx + ' ' + by + '"></span></span>' +
          '<span class="mentor-reopen-tag">' + prof.shortTag + '</span>' +
        '</button>';
    } else {
      host.innerHTML =
        '<div class="mentor-card">' +
          '<button type="button" class="mentor-av-btn" id="btn-mentor-toggle" title="Сменить реплику / свернуть">' +
            '<span class="mentor-av-frame" style="border-color:' + (emoObj.col || '#c9943e') + '"><span class="mentor-av-img" style="background-image:url(' + sheetSrc + ');background-position:' + bx + ' ' + by + '"></span></span>' +
          '</button>' +
          '<div class="mentor-bubble" id="btn-mentor-bubble">' +
            '<img class="mentor-frame-img" src="' + frameSrc + '" alt="" draggable="false">' +
            '<span class="mentor-emo-tag" style="color:' + (emoObj.col || '#ffd866') + '">' + (item.tag || emoObj.label) + '</span>' +
            '<span class="mentor-bubble-txt">' + item.text + '</span>' +
          '</div>' +
          '<button type="button" class="mentor-hide-x" id="btn-mentor-hide" title="' + prof.hideTitle + '">✕</button>' +
        '</div>';
    }

    var tBtn = document.getElementById('btn-mentor-toggle');
    if (tBtn) tBtn.onclick = function(ev) {
      if (ev) ev.stopPropagation();
      if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
      FCL.MENTOR.toggleCollapse();
    };
    var hBtn = document.getElementById('btn-mentor-hide');
    if (hBtn) hBtn.onclick = function(ev) {
      if (ev) ev.stopPropagation();
      if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
      FCL.MENTOR.toggleCollapse();
    };
    var bBtn = document.getElementById('btn-mentor-bubble');
    if (bBtn && stepIdx >= cfg.steps.length) {
      bBtn.onclick = function(ev) {
        if (ev) ev.stopPropagation();
        if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
        FCL.MENTOR.cycleIdle();
      };
    }
  }
};
