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
      cancelAnimationFrame(this._twTimer);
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
    cancelAnimationFrame(this._twTimer);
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
    var lastTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var accMs = 0;
    function twTick(nowTs) {
      var dtMs = Math.min(50, Math.max(0, (nowTs - lastTs)));
      lastTs = nowTs;
      accMs += dtMs;
      var stepped = false;
      while (accMs >= 28) {
        accMs -= 28;
        idx += (idx + 2 < full.length && full.charAt(idx) === ' ') ? 2 : 1;
        stepped = true;
        if (idx >= full.length) {
          self.finishTypewriterNow();
          return;
        }
        var pCh = full.charAt(idx - 1);
        if (pCh && '.!?…'.indexOf(pCh) !== -1) accMs -= 160;
        else if (pCh && ',;:—–'.indexOf(pCh) !== -1) accMs -= 90;
      }
      if (stepped) {
        el.innerHTML = full.slice(0, idx) + '<span class="tw-cur"></span>';
        var ch = full.charAt(idx - 1);
        if (idx % 3 === 0 && ch && ' .,!?;:—–-«»"()'.indexOf(ch) === -1 && FCL.AUDIO && FCL.AUDIO.voiceBlip) {
          FCL.AUDIO.voiceBlip(spk, idx);
        }
      }
      self._twTimer = requestAnimationFrame(twTick);
    }
    this._twTimer = requestAnimationFrame(twTick);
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
    // Use 2x2 illustrated expression sheet for Mentor & heroes when bundled!
    var sheetMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTION_SHEETS) || { story_mentor: 'story_mentor_emotions' };
    var sheetKey = portraitKey ? sheetMap[portraitKey] : null;
    if (sheetKey && A[sheetKey]) {
      var q = emo.quad || [0, 0];
      var bx = q[0] ? '100%' : '0%';
      var by = q[1] ? '100%' : '0%';
      return '<div class="' + cls + ' is-sheet" style="border-color:' + emo.col + ';box-shadow:0 0 12px ' + emo.col + '55">' +
        '<div class="emo-sheet-img" style="background-image:url(' + A[sheetKey] + ');background-position:' + bx + ' ' + by + '"></div>' +
      '</div>';
    }
    var resolved = this.resolveStoryPortrait(portraitKey);
    var src = resolved.src || '';
    return '<div class="' + cls + (resolved.isBust ? ' is-vn-bust' : '') + '" style="border-color:' + emo.col + ';box-shadow:0 0 10px ' + emo.col + '44">' +
      (src ? '<img class="emo-port-img" src="' + src + '" alt="">' : '') +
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

    var visibleBook = book.filter(function(b) {
      var isOpen = self.isStoryEntryUnlocked(b);
      if (b.isMythicLore && !isOpen) return false;
      if ((b.unlock === 'end_forgive' || b.unlock === 'end_exile' || b.unlock === 'true_ending') && !isOpen) return false;
      return true;
    });
    if (!visibleBook.length) visibleBook = [book[0]];
    book = visibleBook;

    var mainOpen = 0, mainTotal = 0, mythOpen = 0;
    book.forEach(function(b) {
      var isOpen = self.isStoryEntryUnlocked(b);
      if (b.isMythicLore) { if (isOpen) mythOpen++; }
      else { mainTotal++; if (isOpen) mainOpen++; }
    });
    var progEl = document.getElementById('sb-progress');
    if (progEl) progEl.textContent = mainOpen + '/' + mainTotal + ' ГЛАВ' + (mythOpen > 0 ? (' • +' + mythOpen + ' МИФ.') : '');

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
              '<b>' + (open ? b.title : 'ЗАПЕЧАТАННАЯ ГЛАВА') + '</b>' +
              '<span>' + (open ? b.tag : 'Продолжай Сюжет, чтобы снять печать') + '</span>' +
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
                self.showToast(target.isMythicLore ? ('✦ ТАЙНАЯ СТРАНИЦА: ' + target.unlockHint + ' (Гарант: ' + pM + '/40)') : ('ЗАКРЫТО: ' + target.unlockHint), target.isMythicLore ? (target.accent || '#4cf4ff') : '#ff6b80');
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

      // Widescreen 21:9 HD Illustration Stage with Live Ken Burns + Embers/Ash Canvas!
      var stageEl = document.getElementById('sb-art-stage');
      var kenEl = document.getElementById('sb-ken-bg');
      var bgUrl = A[entry.art] || A[entry.fallbackBg] || A.story_anvil || '';
      if (stageEl) {
        stageEl.style.borderColor = entry.accent || '#e0a42b';
      }
      if (kenEl) {
        kenEl.style.backgroundImage = 'url(' + bgUrl + ')';
        kenEl.classList.remove('is-ken-alt');
        if (curEntryIdx % 2 === 1) kenEl.classList.add('is-ken-alt');
      } else if (stageEl) {
        stageEl.style.backgroundImage = 'linear-gradient(180deg, rgba(10,5,4,0.22) 0%, rgba(10,5,4,0.08) 52%, rgba(10,5,4,0.88) 100%), url(' + bgUrl + ')';
      }
      if (self.startStoryModalFx) {
        self.startStoryModalFx('sb-fx-canvas', 'story-book-modal', entry.accent || '#ffd84a', entry.art || '');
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
          if (self.stopStoryModalFx) self.stopStoryModalFx();
          modal.classList.remove('open');
        }
      };
    }
    var bClose = document.getElementById('btn-sb-close');
    if (bClose) {
      bClose.onclick = function() {
        FCL.AUDIO.click();
        self.stopTypewriter();
        if (self.stopStoryModalFx) self.stopStoryModalFx();
        modal.classList.remove('open');
      };
    }

    modal.classList.add('open');
    renderBook();
  },

  _storyFxRaf: null,
  _storyFxState: null,

  stopStoryModalFx() {
    if (this._storyFxRaf) {
      cancelAnimationFrame(this._storyFxRaf);
      this._storyFxRaf = null;
    }
    this._storyFxState = null;
  },

  // v19.4.0 Director Remaster S4: Living Embers, Ash & Elemental Motes for #story-book-modal & #cutscene-modal (0 per-frame gradients!)
  startStoryModalFx(canvasId, modalId, accentHex, artKey) {
    var cvs = document.getElementById(canvasId);
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    var self = this;

    var ak = String(artKey || '');
    var mood = 'ember';
    if (ak.indexOf('clue2') !== -1 || ak.indexOf('exile') !== -1 || ak.indexOf('cryo') !== -1 || accentHex === '#4ce8ff') mood = 'frost';
    else if (ak.indexOf('ch6') !== -1 || ak.indexOf('void') !== -1 || ak.indexOf('astral') !== -1 || accentHex === '#c45cff') mood = 'astral';
    else if (ak.indexOf('true_ending') !== -1 || ak.indexOf('epilogue') !== -1 || ak.indexOf('forgive') !== -1) mood = 'gold';

    if (this._storyFxState && this._storyFxState.canvasId === canvasId && this._storyFxState.modalId === modalId) {
      this._storyFxState.mood = mood;
      this._storyFxState.accent = accentHex || '#ffd84a';
      return;
    }
    this.stopStoryModalFx();

    var s = 6192347;
    function rnd() {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var parts = [];
    for (var i = 0; i < 28; i++) {
      parts.push({
        x: rnd(),
        y: rnd(),
        vx: (rnd() - 0.42) * 0.045,
        vy: -(0.045 + rnd() * 0.085),
        r: 1.4 + rnd() * 2.2,
        ph: rnd() * 6.28,
        isAsh: (i % 4 === 0)
      });
    }
    this._storyFxState = { canvasId: canvasId, modalId: modalId, mood: mood, accent: accentHex || '#ffd84a', parts: parts, t: 0 };
    var st = this._storyFxState;
    var last = performance.now();

    function getStamp(col) {
      if (!self._storyFxStamps) self._storyFxStamps = {};
      if (self._storyFxStamps[col]) return self._storyFxStamps[col];
      var sc = document.createElement('canvas'); sc.width = 32; sc.height = 32;
      var sx = sc.getContext('2d');
      var sg = sx.createRadialGradient(16, 16, 1, 16, 16, 16);
      sg.addColorStop(0, col);
      sg.addColorStop(0.45, col);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      sx.fillStyle = sg; sx.fillRect(0, 0, 32, 32);
      self._storyFxStamps[col] = sc;
      return sc;
    }

    function drawFrame(dt) {
      var host = cvs.parentElement;
      if (!host) return;
      var w = Math.max(160, host.clientWidth || 520);
      var h = Math.max(96, host.clientHeight || 220);
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      var tw = Math.round(w * dpr), th = Math.round(h * dpr);
      if (cvs.width !== tw || cvs.height !== th) { cvs.width = tw; cvs.height = th; }
      st.t += dt;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var m = st.mood;
      var colGlow = m === 'frost' ? 'rgba(92,232,255,0.85)' : (m === 'astral' ? 'rgba(198,108,255,0.85)' : (m === 'gold' ? 'rgba(255,222,96,0.88)' : 'rgba(255,134,42,0.88)'));
      var colCore = m === 'frost' ? '#e8fdff' : (m === 'astral' ? '#f6e4ff' : '#fffbe0');
      var glowImg = getStamp(colGlow);

      for (var i = 0; i < st.parts.length; i++) {
        var p = st.parts[i];
        var dvx = m === 'frost' ? (-Math.abs(p.vx) * 1.4 - 0.025) : (p.vx + Math.sin(st.t * 1.8 + p.ph) * 0.016);
        var dvy = m === 'frost' ? (Math.abs(p.vy) * 0.65) : p.vy;
        p.x += dvx * dt;
        p.y += dvy * dt;
        if (m === 'frost' && p.y > 1.04) { p.y = -0.04; p.x = (p.x + 0.37) % 1; }
        else if (m !== 'frost' && p.y < -0.04) { p.y = 1.04; p.x = (p.x + 0.31) % 1; }
        if (p.x < -0.03) p.x = 1.03; else if (p.x > 1.03) p.x = -0.03;

        var px = p.x * w, py = p.y * h;
        var fade = Math.min(1, Math.min((p.y + 0.02) * 5.5, (1.02 - p.y) * 5.5));
        var twk = 0.48 + 0.52 * Math.sin(st.t * 4.4 + p.ph);
        var al = Math.max(0, Math.min(0.92, fade * twk * 0.86));
        if (al <= 0.04) continue;

        if (p.isAsh && m !== 'gold') {
          ctx.save();
          ctx.globalAlpha = al * 0.62;
          ctx.translate(px, py);
          ctx.rotate(st.t * 1.6 + p.ph);
          ctx.fillStyle = m === 'frost' ? '#b8f0ff' : '#1b1110';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.65, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          var hr = p.r * 3.6;
          ctx.globalAlpha = al * 0.72;
          ctx.drawImage(glowImg, px - hr, py - hr, hr * 2, hr * 2);
          ctx.globalAlpha = al;
          ctx.fillStyle = colCore;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    this._stepStoryModalFx = drawFrame;
    drawFrame(0.016);

    function tick(now) {
      var mod = document.getElementById(st.modalId);
      if (!self._storyFxState || !mod || !mod.classList.contains('open') || document.hidden) {
        self._storyFxRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      drawFrame(dt);
      self._storyFxRaf = requestAnimationFrame(tick);
    }
    if (!this._storyFxVisBound && typeof document !== 'undefined') {
      this._storyFxVisBound = true;
      document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
          if (self._storyFxRaf) { cancelAnimationFrame(self._storyFxRaf); self._storyFxRaf = null; }
        } else if (self._storyFxState && !self._storyFxRaf) {
          var mEl = document.getElementById(self._storyFxState.modalId);
          if (mEl && mEl.classList.contains('open')) {
            self.startStoryModalFx(self._storyFxState.canvasId, self._storyFxState.modalId, self._storyFxState.accent, '');
          }
        }
      });
    }
    if (!document.hidden) {
      this._storyFxRaf = requestAnimationFrame(tick);
    }
  },

  stopPrologueFx() {
    if (this._prFxRaf) {
      cancelAnimationFrame(this._prFxRaf);
      this._prFxRaf = null;
    }
    this._prFxActive = false;
  },

  startPrologueFx(accentCol) {
    this.stopPrologueFx();
    var cvs = document.getElementById('pr-fx-canvas');
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    var self = this;
    this._prFxCol = accentCol || '#f0a838';
    this._prFxActive = true;

    var w = Math.max(320, cvs.clientWidth || window.innerWidth || 844);
    var h = Math.max(200, cvs.clientHeight || window.innerHeight || 390);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = Math.round(w * dpr);
    cvs.height = Math.round(h * dpr);

    // Pre-allocated zero-GC particle pool (26 embers + 14 dark ash flakes)
    var pts = [];
    for (var i = 0; i < 40; i++) {
      var isAsh = (i >= 26);
      pts.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (isAsh ? -14 : 6) + (Math.random() - 0.5) * 18,
        vy: isAsh ? (12 + Math.random() * 18) : -(18 + Math.random() * 34),
        r: isAsh ? (1.8 + Math.random() * 2.4) : (1.1 + Math.random() * 2.1),
        ph: Math.random() * 6.28,
        ash: isAsh
      });
    }
    var lastTs = performance.now();
    var elapsed = 0;

    function tick(ts) {
      if (!self._prFxActive) return;
      var modalEl = document.getElementById('prologue-modal');
      if (!modalEl || !modalEl.classList.contains('open')) {
        self.stopPrologueFx();
        return;
      }
      var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;

      var cw = Math.max(320, cvs.clientWidth || w);
      var ch = Math.max(200, cvs.clientHeight || h);
      if (Math.abs(cw - w) > 2 || Math.abs(ch - h) > 2) {
        w = cw; h = ch;
        cvs.width = Math.round(w * dpr);
        cvs.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var col = self._prFxCol || '#f0a838';
      for (var p = 0; p < pts.length; p++) {
        var pt = pts[p];
        pt.x += (pt.vx + Math.sin(elapsed * 1.4 + pt.ph) * 9) * dt;
        pt.y += pt.vy * dt;
        if (pt.y < -12) { pt.y = h + 10; pt.x = Math.random() * w; }
        if (pt.y > h + 12) { pt.y = -10; pt.x = Math.random() * w; }
        if (pt.x < -12) pt.x = w + 10;
        if (pt.x > w + 12) pt.x = -10;

        // Keep center face/dialogue zone softer so text stays razor-sharp
        var edgeK = 0.38 + 0.62 * Math.min(1, Math.abs(pt.x / w - 0.5) * 2.0);
        if (pt.ash) {
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 0.42 * edgeK;
          ctx.translate(pt.x, pt.y);
          ctx.rotate(elapsed * 1.3 + pt.ph);
          ctx.fillStyle = '#120806';
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.r * 1.3, pt.r * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          var tw = 0.45 + 0.55 * Math.sin(elapsed * 5.6 + pt.ph);
          var ang = Math.atan2(pt.vy, pt.vx);
          var sLen = 2.6 + pt.r * 2.2;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.78 * edgeK * tw;
          ctx.translate(pt.x, pt.y);
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(sLen, 0);
          ctx.lineTo(0, pt.r * 0.36);
          ctx.lineTo(-sLen * 0.8, 0);
          ctx.lineTo(0, -pt.r * 0.36);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fff6d6';
          ctx.fillRect(-0.5, -0.5, sLen * 0.45, 1.0);
          ctx.restore();
        }
      }
      ctx.restore();
      self._prFxRaf = requestAnimationFrame(tick);
    }
    this._prFxRaf = requestAnimationFrame(tick);
  },

  openPrologue(replay) {
    var slides = FCL.CONFIG.PROLOGUE_SLIDES || [];
    if (!slides.length) { FCL.UI.go('modes'); return; }
    var modal = document.getElementById('prologue-modal');
    var box = document.getElementById('pr-box');
    var idx = 0;
    var lastBgKey = '';
    var choicesBySlide = {};
    var chosenOath = null;
    var chosenTactic = null;
    var prAutoOn = false;
    var prAutoTimer = null;
    var prTransTimer = null;
    var prTransitioning = false;
    var self = this;
    var curtainEl = document.getElementById('pr-black-curtain');
    var autoBtn = document.getElementById('btn-pr-auto');
    function clearPrTimers() {
      if (prAutoTimer) { clearTimeout(prAutoTimer); prAutoTimer = null; }
      if (prTransTimer) { clearTimeout(prTransTimer); prTransTimer = null; }
      prTransitioning = false;
      if (curtainEl) curtainEl.classList.remove('is-black');
    }
    function syncAutoBtn() {
      if (!autoBtn) return;
      autoBtn.textContent = prAutoOn ? 'АВТО: КИНО' : 'АВТО: ВЫКЛ';
      autoBtn.classList.toggle('active', prAutoOn);
    }
    function cleanupPrologueAudio() {
      if (FCL.AUDIO && FCL.AUDIO.stopHistoryDrone) FCL.AUDIO.stopHistoryDrone(1.0);
    }

    // Preload all available Prologue backgrounds & emotion sheets immediately
    if (FCL.LOADER && FCL.LOADER.ensure) {
      var A0 = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
      var preK = ['story_anvil', 'prologue_gate_breach', 'prologue_hammer_oath', 'story_colossus', 'story_vanguard_arrive', 'story_mentor_emotions', 'story_mentor', 'port_bastion', 'port_ragnar', 'port_iskra', 'port_seraphima', 'port_lava', 'bg_lava'];
      ['intro_01', 'intro_02', 'prologue_cold_anvil', 'prologue_ash_bridge', 'prologue_colossus_rise', 'prologue_vanguard_charge', 'story_bastion_emotions', 'story_ragnar_emotions', 'story_iskra_emotions', 'story_boss_lava_emotions'].forEach(function(ok) {
        if (A0[ok]) preK.push(ok);
      });
      FCL.LOADER.ensure(preK);
    }

    function renderSlide() {
      var s = slides[idx];
      var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
      var picked = choicesBySlide[idx] || null;
      var activeSpeaker = (picked && picked.replySpeaker) ? picked.replySpeaker : s.speaker;
      var activePortrait = (picked && picked.replyPortrait) ? picked.replyPortrait : s.portrait;
      var activeEmo = (picked && picked.replyEmo) ? picked.replyEmo : s.emo;
      var activeAccent = (picked && picked.replyAccent) ? picked.replyAccent : s.accent;
      var activeText = (picked && picked.reply) ? picked.reply : s.text;

      var bgKey = A[s.bg] ? s.bg : (s.fallbackBg && A[s.fallbackBg] ? s.fallbackBg : 'story_anvil');
      var bgUrl = A[bgKey] || A.story_anvil || A.bg_lava || '';
      var bgLayer = document.getElementById('pr-bg-layer');
      self._prFxCol = activeAccent || '#f0a838';
      if (bgLayer && bgUrl) {
        bgLayer.style.backgroundImage = 'url(' + bgUrl + ')';
        if (bgKey !== lastBgKey) {
          lastBgKey = bgKey;
          bgLayer.classList.remove('is-drift', 'is-fade-in');
          void bgLayer.offsetWidth;
          bgLayer.classList.add('is-drift', 'is-fade-in');
        }
      } else if (bgUrl) {
        box.style.backgroundImage = 'linear-gradient(180deg, rgba(10,6,5,0.42), rgba(8,4,4,0.92)), url(' + bgUrl + ')';
      }

      // Dramatic camera shake / flash pulse on key narrative beats (Scene 2 gate breach, Scene 4 Colossus rise)
      if (!picked && s.fxBeat && box) {
        box.classList.remove('is-pr-shake', 'is-pr-flash');
        void box.offsetWidth;
        box.classList.add('is-pr-shake');
        if (s.fxBeat === 'flash_shake') box.classList.add('is-pr-flash');
        if (FCL.AUDIO && FCL.AUDIO.playBuf) {
          FCL.AUDIO.playBuf(s.fxBeat === 'flash_shake' ? 'horn' : 'crush', 0.34, s.fxBeat === 'flash_shake' ? 0.90 : 0.85);
        }
      }

      document.getElementById('pr-kicker').textContent = 'ПРОЛОГ ' + (idx + 1) + '/' + slides.length + ' • ' + s.title;
      document.getElementById('pr-kicker').style.color = activeAccent || '#f5d278';

      var emoMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTIONS) || {};
      var emoObj = activeEmo ? (emoMap[activeEmo] || emoMap.calm) : null;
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
        var sheetMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTION_SHEETS) || { story_mentor: 'story_mentor_emotions' };
        var sheetKey = activePortrait ? sheetMap[activePortrait] : null;
        if (sheetKey && A[sheetKey]) {
          var q = (emoObj && emoObj.quad) ? emoObj.quad : [0, 0];
          var bx = q[0] ? '100%' : '0%';
          var by = q[1] ? '100%' : '0%';
          portSlot.innerHTML =
            '<div class="pr-emo-sheet-wrap" style="--pr-acc:' + (activeAccent || '#e6b248') + '">' +
              '<div class="emo-sheet-img" style="background-image:url(' + A[sheetKey] + ');background-position:' + bx + ' ' + by + '"></div>' +
            '</div>';
        } else {
          var prRes = self.resolveStoryPortrait(activePortrait);
          var pSrc = prRes.src || '';
          portSlot.innerHTML = pSrc
            ? ('<div class="pr-bust-wrap' + (prRes.isBust ? ' is-vn-bust' : '') + '" style="--pr-acc:' + (activeAccent || '#e6b248') + '"><img id="pr-portrait" class="pr-portrait" src="' + pSrc + '" alt=""></div>')
            : '';
        }
        portSlot.classList.remove('is-pop');
        void portSlot.offsetWidth;
        portSlot.classList.add('is-pop');
      }

      document.getElementById('pr-speaker').textContent = activeSpeaker;
      document.getElementById('pr-speaker').style.color = activeAccent || '#f5d278';

      var chWrap = document.getElementById('pr-choices');
      var nextBtn = document.getElementById('btn-pr-next');
      var nextLbl = document.getElementById('pr-next-lbl');
      var hasChoices = Boolean(s.choices && s.choices.length);
      var readyTxt = (idx < slides.length - 1) ? 'ДАЛЕЕ ▸' : 'В БОЙ — К ПЕПЕЛЬНЫМ ВРАТАМ! ▸';
      var prReadyAt = 0;
      var syncPrNext = function(isTyping) {
        if (!nextBtn) return;
        nextBtn.classList.toggle('is-typing', Boolean(isTyping));
        var lblTxt = isTyping ? 'УСКОРИТЬ ТЕКСТ ▸' : readyTxt;
        if (nextLbl) nextLbl.textContent = lblTxt;
        else nextBtn.textContent = lblTxt;
      };
      syncPrNext(true);
      if (prAutoTimer) { clearTimeout(prAutoTimer); prAutoTimer = null; }
      if (FCL.AUDIO && FCL.AUDIO.startHistoryDrone) FCL.AUDIO.startHistoryDrone(s.droneMood || 'ember');
      self.startTypewriter(document.getElementById('pr-text'), activeText, function() {
        prReadyAt = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) + 340;
        syncPrNext(false);
        if (prAutoOn && !prLaunched && !(hasChoices && !picked) && idx < slides.length - 1) {
          prAutoTimer = setTimeout(function() {
            prAutoTimer = null;
            if (prAutoOn && !prLaunched && modal.classList.contains('open')) advanceSlide();
          }, 2600);
        }
      }, activeSpeaker);
      if (chWrap) {
        if (hasChoices && !picked) {
          chWrap.classList.remove('hidden');
          chWrap.innerHTML = s.choices.map(function(c) {
            return '<button type="button" class="pr-choice-btn is-oath-' + c.id + '" data-oath="' + c.id + '">' +
              '<b>' + c.label + '</b><span>' + c.sub + '</span>' +
            '</button>';
          }).join('');
          Array.prototype.slice.call(chWrap.querySelectorAll('.pr-choice-btn')).forEach(function(cb) {
            cb.onclick = function(ev) {
              if (ev) ev.stopPropagation();
              FCL.AUDIO.init();
              FCL.AUDIO.click();
              if (FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('anvil', 0.45, 1.08);
              var oid = this.getAttribute('data-oath');
              var hit = null;
              for (var ci = 0; ci < s.choices.length; ci++) {
                if (s.choices[ci].id === oid) { hit = s.choices[ci]; break; }
              }
              if (hit) {
                choicesBySlide[idx] = hit;
                if (s.choiceKey === 'tactic') {
                  chosenTactic = hit;
                  self._prologueTactic = hit.id;
                } else {
                  chosenOath = hit;
                  self._prologueOath = hit.id;
                }
              }
              renderSlide();
            };
          });
        } else {
          chWrap.classList.add('hidden');
          chWrap.innerHTML = '';
        }
      }

      var dotsH = '';
      for (var d = 0; d < slides.length; d++) {
        dotsH += '<span class="pr-dot' + (d === idx ? ' on' : '') + '"></span>';
      }
      document.getElementById('pr-dots').innerHTML = dotsH;

      var awaitChoice = Boolean(hasChoices && !picked);
      if (nextBtn) nextBtn.style.display = awaitChoice ? 'none' : '';
      self._prNextReadyAt = function() { return prReadyAt; };
    }

    var prLaunched = false;
    var prStage = document.getElementById('pr-stage');
    if (prStage) {
      prStage.onclick = function() {
        if (self.isTypewriting()) self.finishTypewriterNow();
      };
    }
    function advanceSlide() {
      if (prLaunched || prTransitioning) return;
      if (prAutoTimer) { clearTimeout(prAutoTimer); prAutoTimer = null; }
      if (idx < slides.length - 1) {
        prTransitioning = true;
        idx++;
        if (FCL.AUDIO && FCL.AUDIO.historyBell) FCL.AUDIO.historyBell(idx % 2 === 0 ? -0.20 : 0.20, 0.56);
        if (curtainEl) {
          curtainEl.classList.add('is-black');
          prTransTimer = setTimeout(function() {
            prTransTimer = null;
            renderSlide();
            curtainEl.classList.remove('is-black');
            prTransitioning = false;
          }, 260);
        } else {
          renderSlide();
          prTransitioning = false;
        }
      } else {
        prLaunched = true;
        self._prOnBack = null;
        clearPrTimers();
        self.stopTypewriter();
        self.stopPrologueFx();
        cleanupPrologueAudio();
        modal.classList.remove('open');
        self.startPrologueBattle(replay, chosenOath ? chosenOath.id : null, chosenTactic ? chosenTactic.id : null);
      }
    }
    if (autoBtn) {
      syncAutoBtn();
      autoBtn.onclick = function(ev) {
        if (ev) ev.stopPropagation();
        FCL.AUDIO.init();
        FCL.AUDIO.click();
        prAutoOn = !prAutoOn;
        syncAutoBtn();
        var sCur = slides[idx];
        var awaitingChoiceNow = Boolean(sCur && sCur.choices && sCur.choices.length && !choicesBySlide[idx]);
        if (prAutoOn && !self.isTypewriting() && !awaitingChoiceNow && idx < slides.length - 1) {
          if (prAutoTimer) clearTimeout(prAutoTimer);
          prAutoTimer = setTimeout(function() {
            prAutoTimer = null;
            if (prAutoOn && !prLaunched && modal.classList.contains('open')) advanceSlide();
          }, 1600);
        } else if (!prAutoOn && prAutoTimer) {
          clearTimeout(prAutoTimer); prAutoTimer = null;
        }
      };
    }
    document.getElementById('btn-pr-next').onclick = function(ev) {
      if (ev) ev.stopPropagation();
      if (prLaunched || prTransitioning) return;
      FCL.AUDIO.init();
      FCL.AUDIO.click();
      if (self.isTypewriting()) { self.finishTypewriterNow(); return; }
      var nowTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (self._prNextReadyAt && nowTs < self._prNextReadyAt()) return;
      advanceSlide();
    };
    self._prOnBack = function() {
      self._prOnBack = null;
      clearPrTimers();
      self.stopTypewriter();
      self.stopPrologueFx();
      cleanupPrologueAudio();
      modal.classList.remove('open');
      if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
      return true;
    };
    document.getElementById('btn-pr-skip').onclick = function(ev) {
      if (ev) ev.stopPropagation();
      FCL.AUDIO.init();
      FCL.AUDIO.click();
      self._prOnBack = null;
      clearPrTimers();
      self.stopTypewriter();
      self.stopPrologueFx();
      cleanupPrologueAudio();
      modal.classList.remove('open');
      if (!FCL.STATE.meta.prologueDone) {
        FCL.STATE.meta.prologueDone = true;
        FCL.STATE.save();
      }
      self.go('modes');
      self.showToast(' Выбери СЮЖЕТ, чтобы начать кампанию!', '#ffd826');
    };

    clearPrTimers();
    renderSlide();
    modal.classList.add('open');
    if (FCL.AUDIO && FCL.AUDIO.historyBell) FCL.AUDIO.historyBell(0, 0.72);
    self.startPrologueFx((slides[0] && slides[0].accent) || '#f0a838');
  },

  startPrologueBattle(replay, oathId, tacticId) {
    var self = this;
    if (!replay && !FCL.STATE.meta.prologueDone) {
      FCL.STATE.meta.prologueDone = true;
      FCL.STATE.save();
    }
    if (FCL.LOADER && FCL.LOADER.ensure) {
      FCL.LOADER.ensure(['boss_lava', 'boss_lava_atk', 'boss_lava_break', 'boss_lava_enrage', 'boss_lava_enrage_atk', 'port_lava', 'ult_duo_hammer', 'cutin_tank', 'cutin_berserk', 'cutin_boss_lava']);
    }
    var cfg = {
      mode: 'prologue',
      isPrologue: true,
      prologueBuff: oathId || this._prologueOath || 'shield',
      prologueTactic: tacticId || this._prologueTactic || 'hold',
      title: 'ОСАДА НАКОВАЛЬНИ',
      bg: 'bg_lava',
      scale: 0.58,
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
    var csKen = document.getElementById('cs-ken-bg');
    var curtainEl = document.getElementById('cs-black-curtain');
    var titleEl = document.getElementById('cs-title');
    var dotsEl = document.getElementById('cs-dots');
    var skipBtn = document.getElementById('btn-cs-skip');
    var bodyEl = document.getElementById('cs-body');
    var footEl = document.getElementById('cs-foot');
    if (!modal || !intro) { if (onDone) onDone(); return; }

    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var artKey = (intro.art && A[intro.art]) ? intro.art
      : ((intro.bg && A[intro.bg]) ? intro.bg : (intro.fallbackBg && A[intro.fallbackBg] ? intro.fallbackBg : 'bg_lava'));
    var csArtUrl = A[artKey] || A.bg_lava || '';
    if (csKen) {
      csKen.style.backgroundImage = 'url(' + csArtUrl + ')';
      box.style.backgroundImage = 'none';
    } else if (box) {
      box.style.backgroundImage = 'linear-gradient(180deg, rgba(16,9,6,0.40), rgba(12,7,5,0.90)), url(' + csArtUrl + ')';
    }
    var rawBossTitle = String(intro.bossName || '');
    var titlePrefix = opts.isOutro ? (rawBossTitle.indexOf('ЭПИЛОГ') === 0 ? '' : 'ЭПИЛОГ • ') : 'БОСС ГЛАВЫ • ';
    if (titleEl) {
      titleEl.textContent = titlePrefix + rawBossTitle;
      titleEl.style.color = intro.accent || '#ffd826';
    }

    var chChoice = (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.endingChoice) || 'forgive';
    var lines = (intro.linesByChoice && (intro.linesByChoice[chChoice] || intro.linesByChoice.forgive)) || intro.lines || [];
    if (!lines.length) { if (onDone) onDone(); return; }

    // Preload any referenced 2x2 emotion sheets & scene art silently
    if (FCL.LOADER && FCL.LOADER.ensure) {
      var preK = [artKey];
      var shMap0 = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTION_SHEETS) || {};
      if (intro.bossAsset && shMap0[intro.bossAsset] && A[shMap0[intro.bossAsset]]) {
        preK.push(shMap0[intro.bossAsset]);
      }
      lines.forEach(function(ln) {
        if (ln.heroAsset && shMap0[ln.heroAsset] && A[shMap0[ln.heroAsset]]) preK.push(shMap0[ln.heroAsset]);
      });
      FCL.LOADER.ensure(preK);
    }

    var firstAlly = lines.find(function(l) { return l.heroAsset; });
    var defaultLeftKey = firstAlly ? firstAlly.heroAsset : 'berserk';
    var curIdx = 0;
    var csTransitioning = false;
    var csTransTimer = null;
    var csReadyAt = 0;
    var csClosed = false;
    var mustChoose = Boolean(intro.moralChoice && opts.isOutro && !opts.isReplay);
    var clueArtSrc = (opts.isOutro && intro.art && A[intro.art]) ? A[intro.art] : null;
    var clueTag = (intro.bossName && intro.bossName.indexOf('УЛИКА') !== -1) ? 'УЛИКА ГЛАВЫ' : 'ХРОНИКА ГОРНА';
    var sheetMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTION_SHEETS) || { story_mentor: 'story_mentor_emotions' };
    var emoMap = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTIONS) || {};

    function cleanupCs(skipDroneFade) {
      if (csTransTimer) { clearTimeout(csTransTimer); csTransTimer = null; }
      csTransitioning = false;
      if (curtainEl) curtainEl.classList.remove('is-black');
      self.stopTypewriter();
      if (self.stopStoryModalFx) self.stopStoryModalFx();
      if (!skipDroneFade && FCL.AUDIO && FCL.AUDIO.stopHistoryDrone) {
        FCL.AUDIO.stopHistoryDrone(opts.isReplay ? 0.65 : 0.90);
      }
      self._csOnBack = null;
    }

    function finishAndClose(playHorn) {
      if (csClosed) return;
      csClosed = true;
      if (playHorn && !opts.isOutro && !opts.isReplay && FCL.AUDIO && FCL.AUDIO.playBuf) {
        FCL.AUDIO.playBuf('horn', 0.48, 1.0);
      } else if (FCL.AUDIO && FCL.AUDIO.click) {
        FCL.AUDIO.click();
      }
      cleanupCs(false);
      modal.classList.remove('open');
      if (onDone) onDone();
    }

    function renderPortSlot(pKey, emoId, isRight, isSpeaking, isDim, accentCol) {
      var emoObj = emoMap[emoId] || emoMap.calm || { label: '', col: '#e6b248', quad: [0, 0] };
      var cls = 'cs-p-frame ' + (isRight ? 'is-right' : 'is-left') + (isSpeaking ? ' is-speaking' : (isDim ? ' is-dim' : ''));
      var styleAttr = isSpeaking ? (' style="--cs-acc:' + (accentCol || emoObj.col || '#ffd84a') + '"') : '';
      var shKey = pKey ? sheetMap[pKey] : null;
      if (shKey && A[shKey]) {
        var q = emoObj.quad || [0, 0];
        var bx = q[0] ? '100%' : '0%';
        var by = q[1] ? '100%' : '0%';
        return '<div class="' + cls + '"' + styleAttr + '>' +
          '<div class="cs-emo-sheet-img" style="background-image:url(' + A[shKey] + ');background-position:' + bx + ' ' + by + '"></div>' +
        '</div>';
      }
      var res = self.resolveStoryPortrait(pKey);
      var src = res.src || '';
      return '<div class="' + cls + '"' + styleAttr + '>' +
        (src ? '<img class="cs-p ' + (isRight ? 'right' : 'left') + (res.isBust ? (' is-vn-bust' + (isRight ? ' is-flip-bust' : '')) : '') + '" src="' + src + '" alt="">' : '') +
      '</div>';
    }

    function renderSlide() {
      var ln = lines[curIdx];
      var isNarr = (ln.side === 'narrator');
      var isLeft = (ln.side === 'left');
      var isRight = (ln.side === 'right');
      var leftKey = (isLeft && ln.heroAsset) ? ln.heroAsset : defaultLeftKey;
      if (isLeft && ln.heroAsset) defaultLeftKey = ln.heroAsset;
      var emoObj = ln.emo ? (emoMap[ln.emo] || emoMap.calm) : null;
      var spkAccent = isRight ? (intro.accent || '#ff7b38') : (isLeft ? '#5cc4e8' : '#e8c47a');

      var centerSlotHtml = clueArtSrc
        ? ('<div class="cs-clue-frame" style="border-color:' + (intro.accent || '#ffd84a') + '"><img class="cs-clue-img" src="' + clueArtSrc + '" alt=""><span class="cs-clue-badge">' + clueTag + '</span></div>')
        : ('<span class="cs-vs">' + (opts.isOutro ? FCL.ICONS.get('anvil', 'ico-md') : 'VS') + '</span>');

      if (bodyEl) {
        bodyEl.innerHTML =
          '<div class="cs-portraits' + (clueArtSrc ? ' has-clue' : '') + '">' +
            renderPortSlot(leftKey, isLeft ? ln.emo : 'calm', false, isLeft, !isLeft, '#5cc4e8') +
            centerSlotHtml +
            renderPortSlot(intro.bossAsset, isRight ? ln.emo : 'grim', true, isRight, !isRight, intro.accent || '#ff4e38') +
          '</div>' +
          '<div class="cs-forged-dlg" id="cs-dlg-tap">' +
            '<img class="cs-dlg-art" src="assets/ui/dialogue_box_frame.webp" alt="" draggable="false">' +
            '<div class="cs-vn-dlg-inner">' +
              '<div class="cs-dlg-head">' +
                '<span class="cs-speaker" style="color:' + spkAccent + '">' + ln.speaker + '</span>' +
                ((emoObj && emoObj.label && !isNarr) ? ('<span class="cs-emo-tag" style="border-color:' + (emoObj.col || '#b5843c') + ';color:' + (emoObj.col || '#f5d278') + '">' + emoObj.label + '</span>') : '') +
              '</div>' +
              '<div class="cs-text' + (isNarr ? ' is-narrator' : '') + '" id="cs-text"></div>' +
            '</div>' +
          '</div>';
      }

      if (dotsEl) {
        var dHtml = '';
        for (var di = 0; di < lines.length; di++) {
          dHtml += '<span class="cs-dot' + (di === curIdx ? ' on' : '') + '"></span>';
        }
        dotsEl.innerHTML = dHtml;
      }

      var isLast = (curIdx === lines.length - 1);
      if (skipBtn) {
        if (mustChoose && isLast) {
          skipBtn.style.display = 'none';
        } else {
          skipBtn.style.display = '';
          skipBtn.textContent = mustChoose ? 'К ВЫБОРУ ▸' : 'ПРОПУСТИТЬ ▸';
        }
      }

      var readyLabel = isLast
        ? (opts.btnText || (opts.isOutro ? 'К НАГРАДАМ ▸' : 'В БОЙ! ▸'))
        : 'ДАЛЕЕ ▸';
      var syncNextBtn = function(isTyping) {
        var nb = document.getElementById('btn-cs-next');
        if (!nb) return;
        var span = nb.querySelector('.cta-art-inner');
        var txt = isTyping ? 'УСКОРИТЬ ▸' : readyLabel;
        if (span) span.textContent = txt; else nb.textContent = txt;
      };

      if (footEl) {
        if (mustChoose && isLast) {
          footEl.className = 'cs-foot';
          footEl.innerHTML =
            '<button type="button" class="cbtn cbtn-gold" id="btn-cs-forgive">ПРОСТИТЬ МАСТЕРА • ХРАНИТЕЛЬ</button>' +
            '<button type="button" class="cbtn cbtn-cyan" id="btn-cs-exile">ЗАБРАТЬ КЛЮЧ • ЖЕЛЕЗНЫЙ СУДЬЯ</button>';
          document.getElementById('btn-cs-forgive').onclick = function() {
            if (csClosed) return;
            csClosed = true;
            if (FCL.AUDIO && FCL.AUDIO.win) FCL.AUDIO.win();
            FCL.STATE.meta.endingChoice = 'forgive';
            FCL.STATE.save();
            self.syncTopBar();
            if (FCL.MENTOR) { FCL.MENTOR._reaction = null; FCL.MENTOR.sync(self.curScreen); }
            cleanupCs(false);
            modal.classList.remove('open');
            self.showToast('Титул: ХРАНИТЕЛЬ ПЛАМЕНИ — Бастион: «Старик выстоит. Вместе отстроим Верхнюю Кузню.»', '#ffd826');
            if (onDone) onDone();
          };
          document.getElementById('btn-cs-exile').onclick = function() {
            if (csClosed) return;
            csClosed = true;
            if (FCL.AUDIO && FCL.AUDIO.win) FCL.AUDIO.win();
            FCL.STATE.meta.endingChoice = 'exile';
            FCL.STATE.save();
            self.syncTopBar();
            if (FCL.MENTOR) { FCL.MENTOR._reaction = null; FCL.MENTOR.sync(self.curScreen); }
            cleanupCs(false);
            modal.classList.remove('open');
            self.showToast('Титул: ЖЕЛЕЗНЫЙ СУДЬЯ — Бастион: «Справедливо. Больше никто не будет врать у Горна.»', '#4ce8ff');
            if (onDone) onDone();
          };
        } else {
          footEl.className = 'cs-foot is-vn-foot';
          footEl.innerHTML =
            '<button type="button" class="cbtn cbtn-purple cs-nav-btn' + (curIdx === 0 ? ' is-hidden' : '') + '" id="btn-cs-prev">◀ НАЗАД</button>' +
            '<span class="cs-hint">Кадр ' + (curIdx + 1) + '/' + lines.length + ' • тапни для ускорения</span>' +
            '<button type="button" class="cbtn is-art-gold-cta cs-go-art cs-nav-btn" id="btn-cs-next"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">УСКОРИТЬ ▸</span></button>';
          var prevB = document.getElementById('btn-cs-prev');
          if (prevB) {
            prevB.onclick = function(ev) {
              if (ev) ev.stopPropagation();
              if (csTransitioning || curIdx <= 0) return;
              if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
              goSlide(curIdx - 1);
            };
          }
          var nextB = document.getElementById('btn-cs-next');
          if (nextB) {
            nextB.onclick = function(ev) {
              if (ev) ev.stopPropagation();
              if (csTransitioning || csClosed) return;
              if (self.isTypewriting()) {
                self.finishTypewriterNow();
                return;
              }
              var nowTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
              if (nowTs < csReadyAt) return;
              if (!isLast) {
                if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
                goSlide(curIdx + 1);
              } else {
                finishAndClose(true);
              }
            };
          }
        }
      }

      var dlgTap = document.getElementById('cs-dlg-tap');
      if (dlgTap) {
        dlgTap.onclick = function() {
          if (self.isTypewriting()) self.finishTypewriterNow();
        };
      }

      csReadyAt = 0;
      syncNextBtn(true);
      self.startTypewriter(document.getElementById('cs-text'), ln.text, function() {
        csReadyAt = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) + 320;
        syncNextBtn(false);
      }, ln.speaker);
    }

    function goSlide(targetIdx) {
      if (csTransitioning || csClosed) return;
      var nextI = Math.max(0, Math.min(lines.length - 1, targetIdx));
      if (nextI === curIdx) return;
      csTransitioning = true;
      self.stopTypewriter();
      if (FCL.AUDIO && FCL.AUDIO.historyBell) FCL.AUDIO.historyBell(nextI % 2 === 0 ? -0.22 : 0.22, 0.50);
      curIdx = nextI;
      if (curtainEl) {
        curtainEl.classList.add('is-black');
        csTransTimer = setTimeout(function() {
          csTransTimer = null;
          if (csClosed) return;
          renderSlide();
          curtainEl.classList.remove('is-black');
          csTransitioning = false;
        }, 240);
      } else {
        renderSlide();
        csTransitioning = false;
      }
    }

    if (skipBtn) {
      skipBtn.onclick = function(ev) {
        if (ev) ev.stopPropagation();
        if (csTransitioning || csClosed) return;
        if (mustChoose) {
          if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
          goSlide(lines.length - 1);
          return;
        }
        finishAndClose(true);
      };
    }

    self._csOnBack = function() {
      if (csClosed) return true;
      if (mustChoose && curIdx < lines.length - 1) {
        goSlide(lines.length - 1);
        return true;
      }
      if (mustChoose) return true;
      finishAndClose(false);
      return true;
    };

    if (curtainEl) curtainEl.classList.remove('is-black');
    renderSlide();
    modal.classList.add('open');
    if (FCL.AUDIO && FCL.AUDIO.startHistoryDrone) FCL.AUDIO.startHistoryDrone(intro.droneMood || 'ember');
    if (FCL.AUDIO && FCL.AUDIO.historyBell) FCL.AUDIO.historyBell(0, 0.62);
    if (this.startStoryModalFx) {
      this.startStoryModalFx('cs-fx-canvas', 'cutscene-modal', intro.accent || '#ffd84a', artKey);
    }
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
        var isSeenB = (FCL.STATE && FCL.STATE.isEnemySeen) ? FCL.STATE.isEnemySeen(b.id) : true;
        if (!isSeenB) {
          return '<div class="bst-card is-unseen"><div class="bst-port"><img class="cx-mob-img is-sil" src="' + (FCL.CONFIG.ASSETS[en.asset] || '') + '" alt=""></div><div class="bst-info"><div class="bst-top"><span class="bst-name">??? • ЗАПЕЧАТАННЫЙ КОЛОСС</span><span class="bst-chip">' + b.ch + '</span></div><div class="bst-tip">Встреть этого Колосса в бою, чтобы открыть его досье и тактику.</div></div></div>';
        }
        var cls = FCL.CONFIG.CLASSES[en.cls] || FCL.CONFIG.CLASSES.might;
        var cnt = FCL.CONFIG.CLASSES[b.counter] || FCL.CONFIG.CLASSES.steel;
        var skNames = (en.skills || []).map(function(s) { return s.name + (s.phase2Only ? ' (Ф2 • АОЕ)' : (s.aoe ? ' (АОЕ)' : '')); }).join(' • ');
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
      var stPosMap = {
        burn: '0% 0%', freeze: '33.33% 0%', poison: '66.67% 0%', stun: '100% 0%',
        break: '0% 50%', mark: '33.33% 50%', taunt: '66.67% 50%', atkUp: '100% 50%',
        defUp: '0% 100%', weak: '33.33% 100%', healCut: '66.67% 100%'
      };
      var stHtml = Object.keys(FCL.CONFIG.STATUSES).map(function(k) {
        var s = FCL.CONFIG.STATUSES[k];
        var icoSpan = stPosMap[k]
          ? ('<span class="st-atl-ico" style="background-position:' + stPosMap[k] + '" aria-hidden="true"></span>')
          : FCL.ICONS.get('spark_pendulum', 'ico-xs');
        return '<div class="hp-st-row"><span class="hp-tag" style="color:' + s.col + '">' + icoSpan + ' <b>' + s.name + '</b></span> — ' + s.desc + '</div>';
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
        '<div class="hp-st-row"><span class="hp-tag" style="color:#ffae36"><img class="ico-xs" src="assets/ui/ico_forge_ingot.webp" alt=""> <b>СЛИТКИ ГОРНА И ЗАКАЛКА ×1–×3</b></span> — Общий ресурс отряда (до 5). Базовая атака даёт <b>+1 Слиток</b>, навык тратит <b>1</b>, Ульта — <b>2</b> (<b>1</b> на ★3). Жми <b>ЗАКАЛИТЬ</b> перед ударом: ×1 (+35%), ×2 (+75%), <b>×3 ПЕРЕКОВКА</b> (+125%, 100% крит, +3 Пробоя)!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#ff7a38">' + FCL.ICONS.get('anvil', 'ico-xs') + ' <b>РАЗРУШАЕМЫЕ ЧАСТИ КОЛОССА</b></span> — У каждого босса 2 части (тапай по прицелу <b>◎</b> прямо на боссе или под его HP). Слом части отключает коронную угрозу босса (Ожог/Лёд кнопок, Порыв, Пелену, Сбой), даёт +1 Слиток и <b>Трофей Слома</b>!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#5ef2ff"><img class="ico-xs" src="assets/ui/ico_arena_scar.webp" alt=""> <b>ЖИВЫЕ ШРАМЫ АРЕНЫ И СТОЙКИ</b></span> — Шрамы на полу дают бафф на 3 хода (Ожог +20%, Враг −12% СКР, Реакции +25%, Пробой +15%). <b>Стойки:</b> Бастион со щитом прикрывает раненых (−25%), Рагнар при &lt;65% HP бьёт +20%, Искра на 3-м касте бьёт цепной молнией!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#ffd826">' + FCL.ICONS.get('titan_shield', 'ico-xs') + ' <b>ПРОБИТИЕ БОССА (ШТУРМ)</b></span> — Ломай золотые щиты → Оглушение, +50% урона, +2 Слитка и +25% хода всему отряду!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#ff9436">' + FCL.ICONS.get('duo_flame', 'ico-xs') + ' <b>ДУЭТ-УЛЬТА (100% Ярости)</b></span> — Совместная суператака двух героев! Пара Бастион+Рагнар запускает видео-ульту, а Бастион+Первоколосс — «Вечную Наковальню»!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#5ceeff">' + FCL.ICONS.get('bastion_mirror', 'ico-xs') + ' <b>ПАРИРОВАНИЕ БОССА</b></span> — Коснись арены в окне щита при ульте босса: −75% урона, контратака, +30% Дуэта и +15% хода. Пропуск спец-атаки босса бьёт ×1.78, пробивает 55% щита и вешает <b>Рану (−50% хила на 2 хода)</b>!</div>' +
        '<div class="hp-st-row"><span class="hp-tag" style="color:#c98aff">' + FCL.ICONS.get('core', 'ico-xs') + ' <b>СФЕРЫ НА АРЕНЕ (СБОР КАСАНИЕМ)</b></span> — Падают от критов, комбо и пробития! Тапни: Огонь (+Ярость/Горн), Лёд (Щит/КД-1), Молния (+Ход)!</div>' +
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
    var isApex = Boolean(cfg.isApex);
    var isMythic = Boolean(cfg.isMythic);
    var isBossHero = Boolean(cfg.isBossHero);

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
      kick.textContent = isApex && isNew
        ? '★ ПРОБУЖДЕНИЕ ВЫСШЕГО АПЕКСА ★'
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
      var rarLbl = isApex ? '★ ВЫСШИЙ АПЕКС • 4 СТИХИИ ★' : (isMythic ? '★ СЕКРЕТНЫЙ МИФИК ★' : (isBossHero ? 'КОЛОСС • ЛЕГЕНДА' : (cfg.unlockShards >= 45 ? 'ЭПИК ГОРНА' : 'ГЕРОЙ ГОРНА')));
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
    if (FCL.BATTLE && FCL.BATTLE.active) FCL.BATTLE.paused = true;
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
