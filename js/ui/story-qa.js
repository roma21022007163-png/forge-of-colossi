// === js/ui/story-qa.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
  _twTimer: null,

  _twDoneCb: null,

  _twFullText: '',

  _twEl: null,

  stopTypewriter() {
    if (this._twTimer) {
      clearInterval(this._twTimer);
      this._twTimer = null;
    }
    this._twDoneCb = null;
    this._twEl = null;
    this._twFullText = '';
  },

  isTypewriting() {
    return Boolean(this._twTimer);
  },

  finishTypewriterNow() {
    if (!this._twTimer) return false;
    clearInterval(this._twTimer);
    this._twTimer = null;
    if (this._twEl) this._twEl.textContent = this._twFullText;
    var cb = this._twDoneCb;
    this._twDoneCb = null;
    if (cb) cb();
    return true;
  },

  startTypewriter(el, text, onDone, speaker) {
    this.stopTypewriter();
    if (!el) { if (onDone) onDone(); return; }
    var full = String(text || '');
    this._twEl = el;
    this._twFullText = full;
    this._twDoneCb = onDone || null;
    el.innerHTML = '<span class="tw-cur"></span>';
    var idx = 0;
    var spk = speaker || 'narrator';
    var self = this;
    this._twTimer = setInterval(function() {
      idx += (idx + 2 < full.length && full.charAt(idx) === ' ') ? 2 : 1;
      if (idx >= full.length) {
        self.finishTypewriterNow();
        return;
      }
      el.innerHTML = full.slice(0, idx) + '<span class="tw-cur"></span>';
      var ch = full.charAt(idx - 1);
      if (idx % 3 === 0 && ch && ' .,!?;:—–-«»"()'.indexOf(ch) === -1 && FCL.AUDIO && FCL.AUDIO.voiceBlip) {
        FCL.AUDIO.voiceBlip(spk, idx);
      }
    }, 20);
  },

  resolveStoryPortrait(portraitKey) {
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var pm = (FCL.CONFIG && FCL.CONFIG.STORY_PORTRAIT_MAP) || {};
    if (portraitKey && pm[portraitKey] && A[pm[portraitKey]]) {
      return { key: pm[portraitKey], src: A[pm[portraitKey]], isBust: true };
    }
    return { key: portraitKey || '', src: (portraitKey && A[portraitKey]) || '', isBust: !!(portraitKey && portraitKey.indexOf('port_') === 0) };
  },

  renderEmotionPortrait(portraitKey, emoId, extraCls) {
    var emos = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTIONS) || {};
    var emo = emos[emoId] || emos.calm || { label: '', col: '#e0a42b', quad: [0, 0] };
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var cls = 'emo-port-wrap ' + (extraCls || '');
    // Use 2x2 illustrated expression sheet for Forge Master when bundled!
    if (portraitKey === 'story_mentor' && A.story_mentor_emotions) {
      var q = emo.quad || [0, 0];
      var bx = q[0] ? '100%' : '0%';
      var by = q[1] ? '100%' : '0%';
      return '<div class="' + cls + ' is-sheet" style="border-color:' + emo.col + ';box-shadow:0 0 12px ' + emo.col + '55">' +
        '<div class="emo-sheet-img" style="background-image:url(' + A.story_mentor_emotions + ');background-position:' + bx + ' ' + by + '"></div>' +
        (emo.label ? '<span class="emo-badge" style="background:' + emo.col + '">' + emo.label + '</span>' : '') +
      '</div>';
    }
    var resolved = this.resolveStoryPortrait(portraitKey);
    var src = resolved.src || '';
    return '<div class="' + cls + (resolved.isBust ? ' is-vn-bust' : '') + '" style="border-color:' + emo.col + ';box-shadow:0 0 10px ' + emo.col + '44">' +
      (src ? '<img class="emo-port-img" src="' + src + '" alt="">' : '') +
      (emo.label ? '<span class="emo-badge" style="background:' + emo.col + '">' + emo.label + '</span>' : '') +
    '</div>';
  },

  isStoryEntryUnlocked(entry) {
    if (!entry || entry.unlock === 'always') return true;
    var m = FCL.STATE && FCL.STATE.meta;
    if (!m) return false;
    var sn = m.starsNorm || {};
    var sh = m.starsHard || {};
    if (entry.unlock === 'end_forgive') return m.endingChoice === 'forgive';
    if (entry.unlock === 'end_exile') return m.endingChoice === 'exile';
    if (entry.unlock === 'true_ending') {
      var hasC = function(id) { return Boolean((sn[id] || 0) > 0 || (sh[id] || 0) > 0 || ((m.epStars || {})[id] || 0) > 0); };
      return hasC('ch6_e4') && hasC('ch1_e4') && hasC('ch2_e4') && hasC('ch3_e4');
    }
    var es = m.epStars || {};
    if (typeof entry.unlock === 'string' && entry.unlock.indexOf('hero:') === 0) {
      var reqHid = entry.unlock.slice(5);
      var hMap = m.heroes || {};
      return Boolean(hMap[reqHid] && hMap[reqHid].unlocked);
    }
    if (entry.unlock === 'vanguard_any') {
      var hs = m.heroes || {};
      var hasVan = ['vulcan', 'vector', 'selena', 'freya'].some(function(id) { return hs[id] && hs[id].unlocked; });
      return hasVan || Boolean((sn.ch2_e4 || 0) > 0 || (sh.ch2_e4 || 0) > 0 || (es.ch2_e4 || 0) > 0);
    }
    return Boolean((sn[entry.unlock] || 0) > 0 || (sh[entry.unlock] || 0) > 0 || (es[entry.unlock] || 0) > 0);
  },

  openStoryBook(initialId) {
    var book = (FCL.CONFIG && FCL.CONFIG.STORY_BOOK) || [];
    if (!book.length) return;
    var modal = document.getElementById('story-book-modal');
    if (!modal) return;
    var self = this;

    var unlockedCount = 0;
    book.forEach(function(b) { if (self.isStoryEntryUnlocked(b)) unlockedCount++; });
    var progEl = document.getElementById('sb-progress');
    if (progEl) progEl.textContent = unlockedCount + '/' + book.length + ' ГЛАВ';

    var curEntryIdx = 0;
    if (initialId) {
      var fi = book.findIndex(function(b) { return b.id === initialId; });
      if (fi >= 0 && this.isStoryEntryUnlocked(book[fi])) curEntryIdx = fi;
    }
    var curSceneIdx = 0;

    function getEntryScenes(entry) {
      if (!entry) return [];
      if (entry.scenesByChoice) {
        var chC = (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.endingChoice) || 'forgive';
        return entry.scenesByChoice[chC] || entry.scenesByChoice.forgive || [];
      }
      return entry.scenes || [];
    }

    var activeReply = null;
    function renderBook() {
      var entry = book[curEntryIdx] || book[0];
      var scenes = getEntryScenes(entry);
      if (curSceneIdx >= scenes.length) curSceneIdx = scenes.length - 1;
      if (curSceneIdx < 0) curSceneIdx = 0;
      var sc = scenes[curSceneIdx] || { speaker: '', text: '', emo: 'calm' };
      var A = FCL.CONFIG.ASSETS || {};
      var emos = FCL.CONFIG.STORY_EMOTIONS || {};
      var emoObj = emos[sc.emo] || emos.calm || { label: '', col: entry.accent || '#ffd84a' };

      // Left Table of Contents
      var tocEl = document.getElementById('sb-toc');
      if (tocEl) {
        tocEl.innerHTML = book.map(function(b, idx) {
          var open = self.isStoryEntryUnlocked(b);
          var act = idx === curEntryIdx;
          return '<button type="button" class="sb-toc-item' + (b.isMythicLore ? ' is-mythic' : '') + (act ? ' active' : '') + (open ? '' : ' locked') + '" data-sbidx="' + idx + '">' +
            '<span class="sbt-num" style="border-color:' + (open ? b.accent : '#5c4b3a') + ';color:' + (open ? b.accent : '#8c7a66') + '">' + b.num + '</span>' +
            '<div class="sbt-meta">' +
              '<b>' + (open ? b.title : '??? • ' + b.tag) + '</b>' +
              '<span>' + (open ? b.tag : b.unlockHint) + '</span>' +
            '</div>' +
            '<span class="sbt-st">' + (open ? '✓' : FCL.ICONS.get('lock', 'ico-xs')) + '</span>' +
          '</button>';
        }).join('');
        var tBtns = tocEl.querySelectorAll('[data-sbidx]');
        for (var i = 0; i < tBtns.length; i++) {
          (function(btn) {
            btn.addEventListener('click', function() {
              var idx = parseInt(btn.getAttribute('data-sbidx'), 10);
              var target = book[idx];
              if (!self.isStoryEntryUnlocked(target)) {
                FCL.AUDIO.click();
                var pM = (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.mythicPity) || 0;
                self.showToast(target.isMythicLore ? ('✦ ТАЙНАЯ СТРАНИЦА: ' + target.unlockHint + ' (Гарант: ' + pM + '/30)') : ('ЗАКРЫТО: ' + target.unlockHint), target.isMythicLore ? (target.accent || '#4cf4ff') : '#ff6b80');
                return;
              }
              FCL.AUDIO.click();
              curEntryIdx = idx;
              curSceneIdx = 0;
              activeReply = null;
              renderBook();
            });
          })(tBtns[i]);
        }
      }

      // Widescreen 16:9 Illustration Stage
      var stageEl = document.getElementById('sb-art-stage');
      var bgUrl = A[entry.art] || A[entry.fallbackBg] || A.story_anvil || '';
      if (stageEl) {
        stageEl.style.backgroundImage = 'linear-gradient(180deg, rgba(10,5,4,0.22) 0%, rgba(10,5,4,0.08) 52%, rgba(10,5,4,0.88) 100%), url(' + bgUrl + ')';
        stageEl.style.borderColor = entry.accent || '#e0a42b';
      }
      var tagEl = document.getElementById('sb-chapter-tag');
      if (tagEl) {
        tagEl.textContent = entry.tag + ' • ' + entry.title.toUpperCase();
        tagEl.style.borderColor = entry.accent || '#ffd84a';
        tagEl.style.color = entry.accent || '#ffd84a';
      }
      var dotsEl = document.getElementById('sb-scene-dots');
      if (dotsEl) {
        dotsEl.innerHTML = scenes.map(function(_, di) {
          return '<span class="pr-dot' + (di === curSceneIdx ? ' on' : '') + '"></span>';
        }).join('');
      }

      var showPort = (activeReply && activeReply.portrait) ? activeReply.portrait : sc.portrait;
      var showEmo  = (activeReply && activeReply.emo) ? activeReply.emo : sc.emo;
      var showSpk  = (activeReply && activeReply.speaker) ? activeReply.speaker : sc.speaker;
      var showTxt  = (activeReply && activeReply.text) ? activeReply.text : sc.text;
      var showEmoObj = emos[showEmo] || emoObj;

      // Portrait with Emotion + Speaker + Typewriter Text
      var portEl = document.getElementById('sb-port-slot');
      if (portEl) portEl.innerHTML = self.renderEmotionPortrait(showPort, showEmo, 'sb-port');
      var spkEl = document.getElementById('sb-speaker');
      if (spkEl) {
        spkEl.textContent = showSpk;
        spkEl.style.color = showEmoObj.col || entry.accent || '#ffd84a';
      }
      var emoTagEl = document.getElementById('sb-emo-tag');
      if (emoTagEl) {
        emoTagEl.textContent = showEmoObj.label || '';
        emoTagEl.style.borderColor = showEmoObj.col || '#e0a42b';
        emoTagEl.style.color = showEmoObj.col || '#ffd84a';
        emoTagEl.style.display = showEmoObj.label ? 'inline-block' : 'none';
      }

      self.startTypewriter(document.getElementById('sb-text'), showTxt, null, showSpk);

      // Stage 11: Interactive Dialogue Choices inside Chronicles
      var chBox = document.getElementById('sb-choices');
      if (chBox) {
        if (sc.choices && sc.choices.length && !activeReply) {
          var doneMap = (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.storyChoicesDone) || {};
          var alreadyClaimed = Boolean(sc.choiceKey && doneMap[sc.choiceKey]);
          chBox.style.display = 'flex';
          var sbRd = document.querySelector('#story-book-modal .sb-reader');
          if (sbRd) sbRd.classList.add('has-choices');
          chBox.innerHTML = sc.choices.map(function(opt, oi) {
            return '<button type="button" class="sb-choice-btn" data-choi="' + oi + '">' +
              '<span>▸ ' + opt.label + '</span>' +
              (!alreadyClaimed && opt.rewardTxt ? ('<em>' + opt.rewardTxt + '</em>') : '') +
            '</button>';
          }).join('');
          var cBtns = chBox.querySelectorAll('[data-choi]');
          for (var ci = 0; ci < cBtns.length; ci++) {
            (function(btn) {
              btn.addEventListener('click', function(ev) {
                ev.stopPropagation();
                var oi = parseInt(btn.getAttribute('data-choi'), 10);
                var opt = sc.choices[oi];
                if (!opt) return;
                FCL.AUDIO.click();
                if (sc.choiceKey && FCL.STATE && FCL.STATE.claimStoryChoice) {
                  var cr = FCL.STATE.claimStoryChoice(sc.choiceKey, opt);
                  if (cr.claimed) {
                    if (FCL.AUDIO.coin) FCL.AUDIO.coin();
                    if (self.syncTopBar) self.syncTopBar();
                    if (self.showToast && opt.rewardTxt) self.showToast((opt.rewardStarEssence ? '★ ТАЙНА: ' : 'УЛИКА: ') + opt.rewardTxt, opt.rewardStarEssence ? '#4cf4ff' : '#ffd84a');
                  }
                }
                activeReply = {
                  speaker: opt.replySpeaker || sc.speaker,
                  portrait: opt.replyPortrait || sc.portrait,
                  emo: opt.replyEmo || 'calm',
                  text: opt.replyText || ''
                };
                renderBook();
              });
            })(cBtns[ci]);
          }
        } else {
          chBox.style.display = 'none';
          chBox.innerHTML = '';
          var sbRd2 = document.querySelector('#story-book-modal .sb-reader');
          if (sbRd2) sbRd2.classList.remove('has-choices');
        }
      }

      var bPrev = document.getElementById('btn-sb-prev');
      var bNext = document.getElementById('btn-sb-next');
      if (bPrev) bPrev.disabled = (curSceneIdx <= 0);
      if (bNext) { var bnIn = bNext.querySelector('.cta-art-inner') || bNext; bnIn.textContent = (curSceneIdx < scenes.length - 1) ? 'ДАЛЕЕ ▸' : 'ЗАКРЫТЬ ГЛАВУ ✓'; }
    }

    var dlgRow = document.getElementById('sb-dialog-row');
    if (dlgRow) {
      dlgRow.onclick = function() {
        if (self.isTypewriting()) self.finishTypewriterNow();
      };
    }
    var bPrev = document.getElementById('btn-sb-prev');
    if (bPrev) {
      bPrev.onclick = function() {
        FCL.AUDIO.click();
        activeReply = null;
        if (curSceneIdx > 0) { curSceneIdx--; renderBook(); }
      };
    }
    var bNext = document.getElementById('btn-sb-next');
    if (bNext) {
      bNext.onclick = function() {
        FCL.AUDIO.click();
        if (self.isTypewriting()) { self.finishTypewriterNow(); return; }
        var entry = book[curEntryIdx] || book[0];
        var scList = getEntryScenes(entry);
        activeReply = null;
        if (curSceneIdx < scList.length - 1) {
          curSceneIdx++;
          renderBook();
        } else {
          self.stopTypewriter();
          modal.classList.remove('open');
        }
      };
    }
    var bClose = document.getElementById('btn-sb-close');
    if (bClose) {
      bClose.onclick = function() {
        FCL.AUDIO.click();
        self.stopTypewriter();
        modal.classList.remove('open');
      };
    }

    renderBook();
    modal.classList.add('open');
  },

  openPrologue(replay) {
    var slides = FCL.CONFIG.PROLOGUE_SLIDES || [];
    if (!slides.length) { FCL.UI.go('modes'); return; }
    var modal = document.getElementById('prologue-modal');
    var box = document.getElementById('pr-box');
    var idx = 0;
    var self = this;

    // Preload all Prologue backgrounds & Mentor emotion sheet immediately so zero black screen!
    if (FCL.LOADER && FCL.LOADER.ensure) {
      var preK = ['story_anvil', 'story_colossus', 'story_bastion_hall', 'story_mentor_emotions', 'story_mentor', 'port_bastion', 'port_lava', 'bg_lava'];
      FCL.LOADER.ensure(preK);
    }

    function renderSlide() {
      var s = slides[idx];
      var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
      var bgUrl = A[s.bg] || A.story_anvil || A.bg_lava || '';
      var bgLayer = document.getElementById('pr-bg-layer');
      if (bgLayer && bgUrl) {
        bgLayer.style.backgroundImage = 'url(' + bgUrl + ')';
        bgLayer.classList.remove('is-drift');
        void bgLayer.offsetWidth;
        bgLayer.classList.add('is-drift');
      } else if (bgUrl) {
        box.style.backgroundImage = 'linear-gradient(180deg, rgba(10,6,5,0.34), rgba(8,4,4,0.88)), url(' + bgUrl + ')';
      }

      document.getElementById('pr-kicker').textContent = 'ПРОЛОГ • ' + s.title;
      document.getElementById('pr-kicker').style.color = s.accent || '#f5d278';

      var emoMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTIONS) || {};
      var emoObj = s.emo ? emoMap[s.emo] : null;
      var emoTag = document.getElementById('pr-emo-tag');
      if (emoTag) {
        if (emoObj && emoObj.label) {
          emoTag.textContent = emoObj.label;
          emoTag.style.borderColor = emoObj.col || '#b5843c';
          emoTag.style.color = emoObj.col || '#f5d278';
          emoTag.style.display = 'inline-block';
        } else {
          emoTag.style.display = 'none';
        }
      }

      var portSlot = document.getElementById('pr-port-slot');
      if (portSlot) {
        if (s.portrait === 'story_mentor' && A.story_mentor_emotions) {
          var q = (emoObj && emoObj.quad) ? emoObj.quad : [0, 0];
          var bx = q[0] ? '100%' : '0%';
          var by = q[1] ? '100%' : '0%';
          portSlot.innerHTML =
            '<div class="pr-emo-sheet-wrap" style="--pr-acc:' + (s.accent || '#e6b248') + '">' +
              '<div class="emo-sheet-img" style="background-image:url(' + A.story_mentor_emotions + ');background-position:' + bx + ' ' + by + '"></div>' +
            '</div>';
        } else {
          var prRes = self.resolveStoryPortrait(s.portrait);
          var pSrc = prRes.src || '';
          portSlot.innerHTML = pSrc
            ? ('<div class="pr-bust-wrap' + (prRes.isBust ? ' is-vn-bust' : '') + '" style="--pr-acc:' + (s.accent || '#e6b248') + '"><img id="pr-portrait" class="pr-portrait" src="' + pSrc + '" alt=""></div>')
            : '';
        }
        portSlot.classList.remove('is-pop');
        void portSlot.offsetWidth;
        portSlot.classList.add('is-pop');
      }

      document.getElementById('pr-speaker').textContent = s.speaker;
      document.getElementById('pr-speaker').style.color = s.accent || '#f5d278';
      self.startTypewriter(document.getElementById('pr-text'), s.text, null, s.speaker);

      var dotsH = '';
      for (var d = 0; d < slides.length; d++) {
        dotsH += '<span class="pr-dot' + (d === idx ? ' on' : '') + '"></span>';
      }
      document.getElementById('pr-dots').innerHTML = dotsH;

      var nextTxt = (idx < slides.length - 1) ? 'ДАЛЕЕ ▸' : 'В БОЙ — ЗАЩИТИТЬ ГОРН! ▸';
      var nextLbl = document.getElementById('pr-next-lbl');
      if (nextLbl) nextLbl.textContent = nextTxt;
      else document.getElementById('btn-pr-next').textContent = nextTxt;
    }

    var prStage = document.getElementById('pr-stage');
    if (prStage) {
      prStage.onclick = function() {
        if (self.isTypewriting()) self.finishTypewriterNow();
      };
    }
    document.getElementById('btn-pr-next').onclick = function() {
      FCL.AUDIO.init();
      FCL.AUDIO.click();
      if (self.isTypewriting()) { self.finishTypewriterNow(); return; }
      if (idx < slides.length - 1) {
        idx++;
        renderSlide();
      } else {
        self.stopTypewriter();
        modal.classList.remove('open');
        self.startPrologueBattle(replay);
      }
    };
    document.getElementById('btn-pr-skip').onclick = function() {
      FCL.AUDIO.init();
      FCL.AUDIO.click();
      self.stopTypewriter();
      modal.classList.remove('open');
      if (!FCL.STATE.meta.prologueDone) {
        FCL.STATE.meta.prologueDone = true;
        FCL.STATE.save();
      }
      self.go('modes');
      self.showToast(' Выбери СЮЖЕТ, чтобы начать кампанию!', '#ffd826');
    };

    renderSlide();
    modal.classList.add('open');
  },

  startPrologueBattle(replay) {
    var self = this;
    if (!replay && !FCL.STATE.meta.prologueDone) {
      FCL.STATE.meta.prologueDone = true;
      FCL.STATE.save();
    }
    var cfg = {
      mode: 'prologue',
      isPrologue: true,
      title: 'ОСАДА НАКОВАЛЬНИ',
      bg: 'bg_lava',
      scale: 0.60,
      orbBonus: true,
      waves: [['goblin', 'imp'], ['boss_lava']],
      squad: ['bastion', 'ragnar', 'iskra', 'seraphima'],
      rewardGold: replay ? 120 : 250,
      rewardSparks: replay ? 100 : 200,
      rewardSeals: replay ? 5 : 15,
      rewardMats: ['ingot', 'ember'],
      shardHero: 'valkyrie',
      shardQty: replay ? 1 : 3,
      onFinish: function(res) {
        if (!FCL.STATE.meta.prologueDone) {
          FCL.STATE.meta.prologueDone = true;
          FCL.STATE.save();
        }
        self.onBattleFinish(cfg, res);
      }
    };
    this.go('battle');
    FCL.BATTLE.start(cfg);
  },

  openBossCutscene(intro, onDone, opts) {
    opts = opts || {};
    var self = this;
    var modal = document.getElementById('cutscene-modal');
    var box = document.getElementById('cs-box');
    var csArtUrl = (intro.art && FCL.CONFIG.ASSETS[intro.art]) ? FCL.CONFIG.ASSETS[intro.art] : FCL.CONFIG.ASSETS[intro.bg];
    box.style.backgroundImage = 'linear-gradient(180deg, rgba(16,9,6,0.40), rgba(12,7,5,0.90)), url(' + csArtUrl + ')';
    var rawBossTitle = String(intro.bossName || '');
    var titlePrefix = opts.isOutro ? (rawBossTitle.indexOf('ЭПИЛОГ') === 0 ? '' : 'ЭПИЛОГ • ') : 'БОСС ГЛАВЫ • ';
    document.getElementById('cs-title').textContent = titlePrefix + rawBossTitle;
    document.getElementById('cs-title').style.color = intro.accent || '#ffd826';
    var chChoice = (FCL.STATE.meta && FCL.STATE.meta.endingChoice) || 'forgive';
    var lines = (intro.linesByChoice && (intro.linesByChoice[chChoice] || intro.linesByChoice.forgive)) || intro.lines || [];
    var allyLine = lines.find(function(l) { return l.heroAsset; });
    var leftKey = allyLine ? allyLine.heroAsset : 'berserk';
    var leftRes = self.resolveStoryPortrait(leftKey);
    var leftAsset = leftRes.src || FCL.CONFIG.ASSETS.berserk;
    var rightRes = self.resolveStoryPortrait(intro.bossAsset);
    var rightAsset = rightRes.src || FCL.CONFIG.ASSETS[intro.bossAsset];
    var bubs = lines.map(function(ln) {
      return '<div class="cs-bub ' + (ln.side === 'left' ? 'ally' : 'foe') + '"><b>' + ln.speaker + ':</b> ' + ln.text + '</div>';
    }).join('');
    var clueArtSrc = (opts.isOutro && intro.art && FCL.CONFIG.ASSETS[intro.art]) ? FCL.CONFIG.ASSETS[intro.art] : null;
    var clueTag = (intro.bossName && intro.bossName.indexOf('УЛИКА') !== -1) ? 'УЛИКА ГЛАВЫ' : 'ХРОНИКА ГОРНА';
    var centerSlotHtml = clueArtSrc
      ? ('<div class="cs-clue-frame" style="border-color:' + (intro.accent || '#ffd84a') + '"><img class="cs-clue-img" src="' + clueArtSrc + '" alt=""><span class="cs-clue-badge">' + clueTag + '</span></div>')
      : ('<span class="cs-vs">' + (opts.isOutro ? FCL.ICONS.get('anvil', 'ico-md') : 'VS') + '</span>');
    document.getElementById('cs-body').innerHTML =
      '<div class="cs-portraits' + (clueArtSrc ? ' has-clue' : '') + '">' +
        '<div class="cs-p-frame is-left"><img class="cs-p left' + (leftRes.isBust ? ' is-vn-bust' : '') + '" src="' + leftAsset + '" alt=""></div>' +
        centerSlotHtml +
        '<div class="cs-p-frame is-right"><img class="cs-p right' + (rightRes.isBust ? ' is-vn-bust is-flip-bust' : '') + '" src="' + rightAsset + '" alt=""></div>' +
      '</div>' +
      '<div class="cs-forged-dlg">' +
        '<img class="cs-dlg-art" src="assets/ui/dialogue_box_frame.webp" alt="" draggable="false">' +
        '<div class="cs-bubbles">' + bubs + '</div>' +
      '</div>';

    var foot = document.getElementById('cs-foot');
    if (intro.moralChoice && opts.isOutro) {
      foot.innerHTML =
        '<button type="button" class="cbtn cbtn-gold" id="btn-cs-forgive">ПРОСТИТЬ МАСТЕРА • ХРАНИТЕЛЬ</button>' +
        '<button type="button" class="cbtn cbtn-cyan" id="btn-cs-exile">ЗАБРАТЬ КЛЮЧ • ЖЕЛЕЗНЫЙ СУДЬЯ</button>';
      document.getElementById('btn-cs-forgive').onclick = function() {
        FCL.AUDIO.win();
        FCL.STATE.meta.endingChoice = 'forgive';
        FCL.STATE.save();
        self.syncTopBar();
        modal.classList.remove('open');
        self.showToast('Титул: ХРАНИТЕЛЬ ПЛАМЕНИ — Бастион: «Старик выстоит. Вместе отстроим Верхнюю Кузню.»', '#ffd826');
        if (onDone) onDone();
      };
      document.getElementById('btn-cs-exile').onclick = function() {
        FCL.AUDIO.win();
        FCL.STATE.meta.endingChoice = 'exile';
        FCL.STATE.save();
        self.syncTopBar();
        modal.classList.remove('open');
        self.showToast('Титул: ЖЕЛЕЗНЫЙ СУДЬЯ — Бастион: «Справедливо. Больше никто не будет врать у Горна.»', '#4ce8ff');
        if (onDone) onDone();
      };
    } else {
      foot.innerHTML = '<button type="button" class="cbtn is-art-gold-cta cs-go-art" id="btn-cs-go"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">' + (opts.btnText || (opts.isOutro ? 'ПРОДОЛЖИТЬ ▸' : 'В БОЙ!')) + '</span></button>';
      document.getElementById('btn-cs-go').onclick = function() {
        if (!opts.isOutro) FCL.AUDIO.playBuf('horn', 0.45, 1.0);
        else FCL.AUDIO.click();
        modal.classList.remove('open');
        if (onDone) onDone();
      };
    }
    var csBubs = document.querySelectorAll('#cs-body .cs-bub');
    if (csBubs.length) {
      var lastB = csBubs[csBubs.length - 1];
      var lastLine = lines[lines.length - 1];
      if (lastLine) {
        lastB.innerHTML = '<b>' + lastLine.speaker + ':</b> <span class="cs-tw-target"></span>';
        var twSp = lastB.querySelector('.cs-tw-target');
        this.startTypewriter(twSp, lastLine.text, null, lastLine.speaker);
        lastB.onclick = function() { if (self.isTypewriting()) self.finishTypewriterNow(); };
      }
    }
    modal.classList.add('open');
  },

  openHelpModal(tab) {
    var modal = document.getElementById('help-modal');
    this.helpTab = (tab === 'boss') ? 'boss' : 'rules';
    var bR = document.getElementById('btn-hm-tab-rules');
    var bB = document.getElementById('btn-hm-tab-boss');
    if (bR) bR.classList.toggle('active', this.helpTab === 'rules');
    if (bB) bB.classList.toggle('active', this.helpTab === 'boss');
    var tEl = document.getElementById('hm-title');
    if (tEl) tEl.textContent = this.helpTab === 'boss' ? 'БЕСТИАРИЙ БОССОВ-КОЛОССОВ' : 'КЛАССЫ И СТАТУСЫ БОЯ';

    if (this.helpTab === 'boss') {
      var list = FCL.CONFIG.BESTIARY || [];
      var cards = list.map(function(b) {
        var en = FCL.CONFIG.ENEMIES[b.id];
        if (!en) return '';
        var cls = FCL.CONFIG.CLASSES[en.cls] || FCL.CONFIG.CLASSES.might;
        var cnt = FCL.CONFIG.CLASSES[b.counter] || FCL.CONFIG.CLASSES.steel;
        var skNames = (en.skills || []).map(function(s) { return s.name + (s.aoe ? ' (АОЕ)' : ''); }).join(' • ');
        return '<div class="bst-card' + ((b.id === 'boss_prime' || b.id === 'boss_astral') ? ' is-prime' : '') + '">' +
          '<div class="bst-port"><img src="' + (FCL.CONFIG.ASSETS[en.asset] || '') + '" alt=""></div>' +
          '<div class="bst-info">' +
            '<div class="bst-top">' +
              '<span class="bst-name">' + en.name + '</span>' +
              '<span class="bst-chip">' + FCL.ICONS.get('cls_' + en.cls, 'ico-xs') + ' ' + cls.name + '</span>' +
              '<span class="bst-chip is-cnt">' + FCL.ICONS.get('cls_' + b.counter, 'ico-xs') + ' Контр: ' + cnt.name + ' ▲</span>' +
              '<span class="bst-chip is-brk">' + FCL.ICONS.get('titan_shield', 'ico-xs') + ' ' + b.breakPts + ' щит.</span>' +
              '<span class="bst-chip">' + b.ch + '</span>' +
            '</div>' +
            '<div class="bst-skills">Умения: ' + skNames + ' | ' + b.enrage + '</div>' +
            '<div class="bst-tip">Тактика: ' + b.tip + '</div>' +
          '</div>' +
        '</div>';
      }).join('');
      var biomeMobs = [
        { id: 'ash_bomber', ch: 'Гл. 1 / 3', tip: 'Подрывает отряд и вешает Пролом брони — снимай его первым!' },
        { id: 'cryo_guard', ch: 'Гл. 2 / Башня', tip: 'Танк с Провокацией и Заморозкой. Срывай щит Валькирией или Алхимиком.' },
        { id: 'ash_drake', ch: 'Гл. 3 / Рейд', tip: 'Навешивает массовое Горение — держи очищение или контратаку Льдом.' },
        { id: 'void_cultist', ch: 'Гл. 4 / Разлом', tip: 'Комбинирует Яд и Пролом брони (АОЕ). Контрится классом Мощь (+25%).' },
        { id: 'prime_sentinel', ch: 'Гл. 5 / Башня', tip: 'Элитный страж с золотым щитом и Провокацией. Пробивай комбо-детонацией.' },
        { id: 'astral_golem', ch: 'Гл. 6 / Разлом', tip: 'Часовой танк Разлома с Грави-Щитом и Проломом. Срывай щит Валькирией или Вулканом.' },
        { id: 'astral_weaver', ch: 'Гл. 6 / Разлом', tip: 'Парящий маг-ткач: вешает Метку и Слабость (АОЕ). Устраняй первым!' }
      ];
      var mobCards = biomeMobs.map(function(bm) {
        var en = FCL.CONFIG.ENEMIES && FCL.CONFIG.ENEMIES[bm.id];
        if (!en) return '';
        var cls = FCL.CONFIG.CLASSES[en.cls] || FCL.CONFIG.CLASSES.might;
        var skNames = (en.skills || []).map(function(s) { return s.name + (s.aoe ? ' (АОЕ)' : ''); }).join(' • ');
        return '<div class="bst-card">' +
          '<div class="bst-port"><img src="' + (FCL.CONFIG.ASSETS[en.asset] || '') + '" alt=""></div>' +
          '<div class="bst-info">' +
            '<div class="bst-top">' +
              '<span class="bst-name">' + en.name + '</span>' +
              '<span class="bst-chip">' + FCL.ICONS.get('cls_' + en.cls, 'ico-xs') + ' ' + cls.name + '</span>' +
              '<span class="bst-chip">' + bm.ch + '</span>' +
            '</div>' +
            '<div class="bst-skills">Умения: ' + skNames + '</div>' +
            '<div class="bst-tip">Тактика: ' + bm.tip + '</div>' +
          '</div>' +
        '</div>';
      }).join('');
      document.getElementById('hm-body').innerHTML = '<div class="bst-list">' + cards + mobCards + '</div>';
    } else {
      var stIcoMap = {
        burn: 'ember', freeze: 'frost', break: 'anvil', poison: 'sparks',
        stun: 'storm_heart', mark: 'ether_eye', taunt: 'titan_shield', atkUp: 'berserk_fang', defUp: 'cls_steel'
      };
      var stHtml = Object.keys(FCL.CONFIG.STATUSES).map(function(k) {
        var s = FCL.CONFIG.STATUSES[k];
        var svgIco = FCL.ICONS.get(stIcoMap[k] || 'spark_pendulum', 'ico-xs');
        return '<div class="hp-st-row"><span class="hp-tag" style="color:' + s.col + '">' + svgIco + ' <b>' + s.name + '</b></span> — ' + s.desc + '</div>';
      }).join('');
      document.getElementById('hm-body').innerHTML =
        '<div class="hp-matrix">' +
          FCL.ICONS.get('cls_might', 'ico-xs') + ' Мощь <b>&gt;</b> ' +
          FCL.ICONS.get('cls_tech', 'ico-xs') + ' Техника <b>&gt;</b> ' +
          FCL.ICONS.get('cls_spirit', 'ico-xs') + ' Дух <b>&gt;</b> ' +
          FCL.ICONS.get('cls_agility', 'ico-xs') + ' Ловкость <b>&gt;</b> ' +
          FCL.ICONS.get('cls_steel', 'ico-xs') + ' Сталь <b>&gt;</b> ' +
          FCL.ICONS.get('cls_might', 'ico-xs') + ' Мощь <span>(▲ +25% урона)</span>' +
        '</div>' +
        '<div class="hp-st-list">' + stHtml +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#ffd826">' + FCL.ICONS.get('titan_shield', 'ico-xs') + ' <b>ПРОБИТИЕ БОССА</b></span> — Ломай золотые щиты (▲ и мощные навыки бьют ×2) → Оглушение +50% урона!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#ff9436">' + FCL.ICONS.get('duo_flame', 'ico-xs') + ' <b>ДУЭТ-УЛЬТА (100% Ярости)</b></span> — Совместная суператака двух героев! Пара Бастион+Рагнар запускает видео-ульту, а Бастион+Первоколосс — «Вечную Наковальню»!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#5ceeff">' + FCL.ICONS.get('bastion_mirror', 'ico-xs') + ' <b>ПАРИРОВАНИЕ БОССА</b></span> — Коснись арены в окне щита при ульте босса: -75% урона, контратака, +30% Дуэта и +15% хода!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#c98aff">' + FCL.ICONS.get('core', 'ico-xs') + ' <b>СФЕРЫ ГОРНА (ТАП НА АРЕНЕ)</b></span> — Падают от критов, комбо и пробития! Тапни: Огонь (+Ярость/Горн), Лёд (Щит/КД-1), Молния (+Ход)!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#ff5436">' + FCL.ICONS.get('boss_crown', 'ico-xs') + ' <b>ФАЗА 2 БОССА (≤50% HP)</b></span> — Босс впадает в Ярость и обновляет броню, но пробитие в Фазе 2 даёт +50% Дуэта и ×2 Сферы!</div></div>';
    }
    if (FCL.BATTLE && FCL.BATTLE.active) FCL.BATTLE.paused = true;
    modal.classList.add('open');
  },

  openHeroReveal(heroId, kind, prevStats) {
    var cfg = FCL.STATE.getHeroCfg(heroId);
    var st = FCL.STATE.getHeroState(heroId);
    if (!cfg || !st) return;
    var modal = document.getElementById('hero-reveal-modal');
    if (!modal) return;
    var cls = FCL.CONFIG.CLASSES[cfg.cls] || { name: 'Боец', col: '#ffd826' };
    var nowS = FCL.STATE.calcHeroStats(heroId);
    var isNew = (kind === 'unlock' || kind === 'recruit');
    var isMythic = Boolean(cfg.isMythic);
    var isBossHero = Boolean(cfg.isBossHero || (cfg.unlockPoints && cfg.unlockPoints >= 50));

    if (FCL.AUDIO) FCL.AUDIO.chestReveal('legendary');

    var box = document.getElementById('hrev-box');
    if (box) {
      box.classList.toggle('is-star', !isNew);
      box.classList.toggle('is-boss', isBossHero);
      box.classList.toggle('is-mythic', isMythic);
      box.style.borderColor = isMythic ? (cfg.mythicCol || '#4cf4ff') : (isNew ? '#ffd84a' : cls.col);
    }
    var glow = document.getElementById('hrev-glow');
    if (glow) {
      glow.style.background = 'radial-gradient(circle at 28% 52%, ' + cls.col + ' 0%, rgba(255, 168, 36, 0.28) 38%, rgba(12, 7, 5, 0) 70%)';
    }

    var kick = document.getElementById('hrev-kicker');
    if (kick) {
      kick.textContent = kind === 'recruit'
        ? 'ПРИЗЫВ ЗА ОЧКИ • НОВЫЙ БОЕЦ!'
        : (isNew ? 'НОВЫЙ БОЕЦ В ОТРЯДЕ!' : ('ПОВЫШЕНИЕ ЗВЁЗД • ★' + st.stars + '!'));
    }

    var starsHtml = '';
    for (var s = 1; s <= FCL.CONFIG.MAX_STARS; s++) {
      var isLit = s <= st.stars;
      var isFresh = (!isNew && s === st.stars) || (isNew && isLit);
      starsHtml += '<span class="hrev-st' + (isLit ? ' on' : '') + (isFresh ? ' fresh' : '') + '">★</span>';
    }

    var leftEl = document.getElementById('hrev-left');
    if (leftEl) {
      var rarLbl = isMythic ? '★ СЕКРЕТНЫЙ МИФИК ★' : (isBossHero ? 'КОЛОСС • ЛЕГЕНДА' : (cfg.unlockShards >= 15 ? 'ЭПИК ГОРНА' : 'ГЕРОЙ ГОРНА'));
      leftEl.innerHTML =
        '<div class="hrev-rar-pill' + (isMythic ? ' is-mythic' : (isBossHero ? ' is-boss' : '')) + '">' + rarLbl + '</div>' +
        '<div class="hrev-port-frame" style="border-color:' + cls.col + '">' +
          '<img class="hrev-hero-img" src="' + FCL.CONFIG.ASSETS[cfg.asset] + '" alt="">' +
        '</div>' +
        '<div class="hrev-stars">' + starsHtml + '</div>' +
        '<div class="hrev-lv-tag">УР. ' + st.lv + ' • СИЛА ' + nowS.power + '</div>';
    }

    var nameRow = document.getElementById('hrev-name-row');
    if (nameRow) {
      nameRow.innerHTML =
        '<span class="hrev-cls-pill" style="background:' + cls.bg + '">' +
          FCL.ICONS.get('cls_' + cfg.cls, 'ico-xs') +
          '<span>' + cls.name.toUpperCase() + '</span>' +
        '</span>' +
        '<span class="hrev-hero-name">' + cfg.name.toUpperCase() + '</span>';
    }

    var roleEl = document.getElementById('hrev-role');
    if (roleEl) roleEl.textContent = cfg.role || 'Мастер Кузницы Колоссов';

    function statChip(lbl, val, prevVal, col) {
      var delta = (prevStats && prevVal !== undefined) ? (val - prevVal) : 0;
      return '<div class="hrev-st-chip">' +
        '<span>' + lbl + '</span>' +
        '<b style="color:' + col + '">' + val + '</b>' +
        (delta > 0 ? '<em>+' + delta + '</em>' : '') +
      '</div>';
    }
    var statsEl = document.getElementById('hrev-stats');
    if (statsEl) {
      statsEl.innerHTML =
        statChip('HP', nowS.hp, prevStats && prevStats.hp, '#7dff8a') +
        statChip('АТК', nowS.atk, prevStats && prevStats.atk, '#ffaa4a') +
        statChip('ЗАЩ', nowS.def, prevStats && prevStats.def, '#78d8ff') +
        statChip('СКР', nowS.spd, prevStats && prevStats.spd, '#ffe866');
    }

    // Highlight newly unlocked skill (at ★2 passive / ★3 ultimate) or signature skill on unlock
    var showSk = null;
    var skBadge = 'ОСОБЫЙ НАВЫК';
    if (!isNew) {
      for (var si = 0; si < cfg.skills.length; si++) {
        if (cfg.skills[si].unlockStar === st.stars) {
          showSk = cfg.skills[si];
          skBadge = 'ОТКРЫТ НА ★' + st.stars + '!';
          break;
        }
      }
    }
    var evoObj = (!isNew && FCL.CONFIG && FCL.CONFIG.STAR_EVOLUTIONS) ? FCL.CONFIG.STAR_EVOLUTIONS[cfg.id] : null;
    if (!showSk && evoObj && st.stars === 4 && evoObj.s4Name) {
      var baseIconSk = cfg.skills[0] || {};
      showSk = Object.assign({}, baseIconSk, { name: evoObj.s4Name, desc: evoObj.s4Desc });
      skBadge = 'ЭВОЛЮЦИЯ ★4!';
    } else if (!showSk && evoObj && st.stars >= 5 && evoObj.s5Name) {
      var ultIconSk = cfg.skills[cfg.skills.length - 1] || cfg.skills[0] || {};
      showSk = Object.assign({}, ultIconSk, { name: evoObj.s5Name, desc: evoObj.s5Desc });
      skBadge = 'ЭВОЛЮЦИЯ ★5!';
    } else if (!showSk) {
      showSk = cfg.skills[cfg.skills.length - 1] || cfg.skills[0];
      skBadge = isNew ? 'СИГНАТУРНАЯ УЛЬТА' : 'МАСТЕРСТВО ★' + st.stars;
    }
    var skEl = document.getElementById('hrev-skill');
    if (skEl && showSk) {
      skEl.innerHTML =
        '<div class="hrev-sk-ico">' + FCL.ICONS.skillTile(showSk) + '</div>' +
        '<div class="hrev-sk-meta">' +
          '<div class="hrev-sk-top"><span class="hrev-sk-tag">' + skBadge + '</span><b>' + showSk.name + '</b></div>' +
          '<div class="hrev-sk-desc">' + showSk.desc + '</div>' +
        '</div>';
    }

    var self = this;
    var closeReveal = function() {
      if (FCL.AUDIO) FCL.AUDIO.click();
      modal.classList.remove('open');
    };
    var btnClose = document.getElementById('btn-hrev-close');
    var btnOk = document.getElementById('btn-hrev-ok');
    var btnHero = document.getElementById('btn-hrev-hero');
    if (btnClose) btnClose.onclick = closeReveal;
    if (btnOk) btnOk.onclick = closeReveal;
    if (btnHero) {
      var vHeroEl = document.getElementById('view-hero');
      btnHero.style.display = (vHeroEl && vHeroEl.classList.contains('active') && this.curHeroId === heroId) ? 'none' : '';
      btnHero.onclick = function() {
        if (FCL.AUDIO) FCL.AUDIO.click();
        modal.classList.remove('open');
        self.curHeroId = heroId;
        self.curSkillIdx = 0;
        self.go('hero');
      };
    }
    modal.classList.add('open');
  },

  openSettingsModal() {
    var modal = document.getElementById('settings-modal');
    var dr = document.getElementById('set-save-drawer');
    if (dr) dr.classList.add('hidden');
    var tog = document.getElementById('btn-set-save-toggle');
    if (tog) tog.textContent = 'ЭКСПОРТ / ИМПОРТ ▾';
    var verEl = document.getElementById('btn-set-version');
    if (verEl && FCL.META && FCL.META.version) {
      verEl.textContent = 'Версия ' + FCL.META.version.replace(/-apk$/, '') + ' • Кузница Колоссов';
    }
    var ta = document.getElementById('set-save-code');
    if (ta) ta.value = FCL.STATE.exportSaveCode();
    this.syncSettingsAudio();
    modal.classList.add('open');
  },

  runChromeQA() {
    var modal = document.getElementById('settings-modal');
    var ta = document.getElementById('set-save-code');
    if (modal) modal.classList.remove('open');
    var self = this;
    var report = {
      version: (FCL.META && FCL.META.version) || '15.8.0-final',
      ua: navigator.userAgent,
      viewport: { w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio || 1 },
      screens: [],
      fps: { samples: 0, avg: 0, min: 999 },
      errors: []
    };
    var prevErr = window.onerror;
    window.onerror = function(m, u, l) {
      report.errors.push(String(m) + ' @L' + l);
      if (prevErr) return prevErr.apply(this, arguments);
    };
    function auditScreen(name) {
      var vw = window.innerWidth, vh = window.innerHeight;
      var issues = [];
      var els = document.querySelectorAll('button, .cbtn, .bnav-btn, .poster-card, .roster-card, .comic-shop-v3');
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        var r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        if (r.right > vw + 2) issues.push('CLIP_R:' + (el.id || el.className.split(' ')[0]) + '(' + Math.round(r.right) + '>' + vw + ')');
        if (r.left < -2) issues.push('CLIP_L:' + (el.id || el.className.split(' ')[0]));
        var cs = window.getComputedStyle(el);
        var fs = parseFloat(cs.fontSize || '12');
        if (fs < 9.5) issues.push('TINY_TXT:' + fs.toFixed(1) + 'px');
      }
      report.screens.push({ name: name, issues: issues.slice(0, 6) });
    }
    var steps = ['modes', 'chapters', 'episodes', 'roster', 'hero', 'base', 'shop', 'quests'];
    var si = 0;
    self.showToast('QA-ТЕСТ CHROME: проверка экранов и FPS...', '#4ce8ff');
    function nextStep() {
      if (si < steps.length) {
        var sc = steps[si++];
        if (sc === 'episodes') { self.curChIdx = 0; self.curEpIdx = 0; }
        if (sc === 'hero') { self.curHeroId = 'bastion'; self.curSkillIdx = 1; }
        self.go(sc);
        setTimeout(function() { auditScreen(sc); nextStep(); }, 220);
      } else {
        // Run live 2.2s battle FPS check!
        self.go('battle');
        FCL.BATTLE.start({ mode: 'story', title: 'QA FPS TEST', bg: 'bg_lava', waves: [['goblin', 'golem', 'imp']], scale: 1.0, squad: ['bastion', 'ragnar', 'iskra'] });
        var fTimes = [], last = performance.now(), startT = last;
        function measureFrame(now) {
          var dt = now - last; last = now;
          if (dt > 1 && dt < 500) {
            var fps = 1000 / dt;
            fTimes.push(fps);
            if (fps < report.fps.min) report.fps.min = Math.round(fps);
          }
          if (now - startT < 2200) {
            requestAnimationFrame(measureFrame);
          } else {
            var sum = 0; for (var k = 0; k < fTimes.length; k++) sum += fTimes[k];
            report.fps.samples = fTimes.length;
            report.fps.avg = fTimes.length ? Math.round(sum / fTimes.length) : 0;
            if (report.fps.min === 999) report.fps.min = 0;
            auditScreen('battle');
            FCL.BATTLE.stop();
            self.go('modes');
            window.onerror = prevErr;
            if (modal) modal.classList.add('open');
            if (ta) ta.value = JSON.stringify(report, null, 2);
            var totIss = 0; report.screens.forEach(function(s) { totIss += s.issues.length; });
            self.showToast('QA ГОТОВ! FPS: ' + report.fps.avg + ' (мин ' + report.fps.min + ') • Замечаний: ' + totIss, totIss === 0 ? '#5cff9d' : '#ffd826');
          }
        }
        requestAnimationFrame(measureFrame);
      }
    }
    nextStep();
  }
});
