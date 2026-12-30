// === js/ui/modes.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
  // ===== 2. STORY CHAPTERS STRIP ("СЮЖЕТ") =====
  renderChapters() {
    var root = document.getElementById('chapters-strip');
    var prevScroll = root ? root.scrollLeft : 0;
    var frag = document.createDocumentFragment();
    var self = this;
    var burstCols = [
      ['#ff6e1c', '#2b0904', '#ffd826'],
      ['#1cc4ff', '#071b3d', '#8cf6ff'],
      ['#ff3b52', '#260612', '#ffae26'],
      ['#a832ff', '#16042e', '#e622b8'],
      ['#ffd84a', '#261408', '#ff8c1c'],
      ['#c45cff', '#14062b', '#38e8ff']
    ];
    FCL.CONFIG.CHAPTERS.forEach(function(ch, idx) {
      var unlocked = FCL.STATE.isChapterUnlocked(idx);
      var st = FCL.STATE.getChapterStars(idx);
      var bc = burstCols[idx % burstCols.length];
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'chapter-cover' + (unlocked ? '' : ' locked');
      card.innerHTML =
        '<div class="cc-head">' +
          (unlocked ? FCL.ICONS.dnaCorner() : '') +
          '<span class="cc-h-txt">ГЛАВА ' + ch.num + '</span>' +
        '</div>' +
        '<div class="cc-art" style="background-image:linear-gradient(180deg, rgba(10,6,4,0.12) 0%, rgba(10,6,4,0.22) 55%, rgba(10,6,4,0.78) 100%), url(' + (FCL.CONFIG.ASSETS[ch.map] || FCL.CONFIG.ASSETS[ch.bg]) + ')">' +
          '<img class="cc-boss-bleed" src="' + FCL.CONFIG.ASSETS[ch.cover] + '" alt="">' +
          (unlocked ? '' : ('<div class="cc-lock-crack">' + FCL.ICONS.lockCrack() + '</div>')) +
        '</div>' +
        '<div class="cc-foot">' +
          '<div class="cc-title">' + ch.title + '</div>' +
          '<div class="cc-f-row">' +
            '<div class="cc-stars">' + FCL.ICONS.diamondStar(unlocked && st.got > 0) + ' <span>' + st.got + '/' + st.max + '</span></div>' +
            '<i class="cc-i">›</i>' +
          '</div>' +
        '</div>';
      card.addEventListener('click', function() {
        if (!unlocked) {
          self.showToast('ЗАКРЫТО: пройди босса Главы ' + (ch.num - 1) + '!', '#ff4f62');
          return;
        }
        self.curChIdx = idx;
        self.curEpIdx = 0;
        self.curHard = false;
        self.go('episodes');
      });
      frag.appendChild(card);
    });
    if (root) {
      root.innerHTML = ''; root.appendChild(frag);
      root.scrollLeft = prevScroll;
    }
  },

  // ===== 3. ZIGZAG EPISODE MAP + RIGHT LOOT PANEL =====
  syncEpisodePath() {
    var wrap = document.getElementById('ep-nodes');
    var cvs = document.getElementById('ep-zigzag-canvas');
    if (!wrap || !cvs) return;
    var wr = wrap.getBoundingClientRect();
    if (!wr || wr.width < 20 || wr.height < 20) return;
    var meds = wrap.querySelectorAll('.ep-medallion');
    if (meds.length < 2) return;
    var pts = [];
    for (var i = 0; i < meds.length; i++) {
      var r = meds[i].getBoundingClientRect();
      pts.push({ x: (r.left - wr.left) + r.width * 0.5, y: (r.top - wr.top) + r.height * 0.5 });
    }
    var w = Math.max(20, Math.round(wr.width));
    var h = Math.max(20, Math.round(wr.height));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (cvs.width !== pw || cvs.height !== ph) {
      cvs.width = pw;
      cvs.height = ph;
    }
    this._epRouteState = {
      cvs: cvs, w: w, h: h, dpr: dpr, pts: pts,
      glow: cvs.getAttribute('data-glow') || (this.curHard ? '#e8382c' : '#e68c1c'),
      core: cvs.getAttribute('data-core') || (this.curHard ? '#ff946b' : '#ffe478')
    };
    this.drawEpisodePath(this._epRouteDash || 0);
  },

  drawEpisodePath(dashOff) {
    var st = this._epRouteState;
    if (!st || !st.cvs || !st.pts || st.pts.length < 2) return;
    var ctx = st.cvs.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    ctx.clearRect(0, 0, st.w, st.h);

    var pts = st.pts;
    function traceRoute() {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var j = 1; j < pts.length; j++) {
        var p0 = pts[j - 1], p1 = pts[j];
        var mx = (p0.x + p1.x) * 0.5;
        ctx.bezierCurveTo(mx, p0.y, mx, p1.y, p1.x, p1.y);
      }
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (ctx.setLineDash) ctx.setLineDash([]);

    // Layer 1: Obsidian outline
    ctx.strokeStyle = 'rgba(9, 5, 4, 0.84)';
    ctx.lineWidth = 8;
    traceRoute();
    ctx.stroke();

    // Layer 2: Forged ember/crimson glow
    ctx.strokeStyle = st.glow;
    ctx.globalAlpha = 0.74;
    ctx.lineWidth = 4.2;
    traceRoute();
    ctx.stroke();

    // Layer 3: Flowing dashed core
    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = st.core;
    ctx.lineWidth = 1.9;
    if (ctx.setLineDash) {
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -(dashOff || 0);
    }
    traceRoute();
    ctx.stroke();
    ctx.restore();
  },

  _epFxRaf: null,
  _epFxChIdx: -1,

  stopEpisodesFx() {
    if (this._epFxRaf) {
      cancelAnimationFrame(this._epFxRaf);
      this._epFxRaf = null;
    }
    this._epFxChIdx = -1;
    this._epRouteState = null;
  },

  // v18.5.21 Living Biome Weather Overlay on HD Campaign Maps (6 chapter biomes, 0 gradients/frame, 0 shadowBlur!)
  startEpisodesFx(chIdx) {
    var cvs = document.getElementById('ep-fx-canvas');
    if (!cvs) return;
    if (this._epFxRaf && this._epFxChIdx === chIdx) return;
    this.stopEpisodesFx();
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    var self = this;
    this._epFxChIdx = chIdx;

    // 0: Ash/Lava | 1: Blizzard Snow | 2: Dragon Fire | 3: Void Shards | 4: Golden Sparks | 5: Astral Stardust
    var biome = Math.max(0, Math.min(5, chIdx || 0));
    var pts = [];
    var cnt = biome === 1 ? 42 : 34;
    for (var i = 0; i < cnt; i++) {
      var isAsh = (biome === 0 || biome === 2) && (i % 3 === 0);
      pts.push({
        x: Math.random(),
        y: Math.random(),
        vx: biome === 1 ? -(0.045 + Math.random() * 0.055) : ((Math.random() - 0.45) * 0.024),
        vy: biome === 1 ? (0.055 + Math.random() * 0.075) : (isAsh ? (0.018 + Math.random() * 0.025) : -(0.028 + Math.random() * 0.055)),
        r: biome === 1 ? (1.3 + Math.random() * 2.2) : (1.2 + Math.random() * 2.2),
        ph: Math.random() * 6.28,
        ash: isAsh
      });
    }

    var last = performance.now();
    var tAcc = 0;
    function tick(now) {
      if (self.curScreen !== 'episodes' || !document.body.contains(cvs)) {
        self._epFxRaf = null;
        self._epFxChIdx = -1;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (!document.hidden && !document.querySelector('.comic-modal.open')) {
        tAcc += dt;
        var host = cvs.parentElement;
        var w = Math.max(320, (host && host.clientWidth) ? host.clientWidth : (window.innerWidth || 844));
        var h = Math.max(200, (host && host.clientHeight) ? host.clientHeight : 390);
        var dpr = Math.min(1.5, window.devicePixelRatio || 1);
        var tw = Math.round(w * dpr), th = Math.round(h * dpr);
        if (cvs.width !== tw || cvs.height !== th) {
          cvs.width = tw; cvs.height = th;
        }
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        var col1 = biome === 1 ? '#ccf6ff' : (biome === 3 ? '#c86eff' : (biome === 4 ? '#ffe268' : (biome === 5 ? '#7ef4ff' : '#ff8c28')));
        var col2 = biome === 5 ? '#d88aff' : (biome === 4 ? '#fff6cc' : '#ffd866');

        for (var p = 0; p < pts.length; p++) {
          var pt = pts[p];
          pt.x += (pt.vx + Math.sin(tAcc * 1.4 + pt.ph) * 0.010) * dt;
          pt.y += pt.vy * dt;
          if (pt.y < -0.04) { pt.y = 1.04; pt.x = Math.random(); }
          if (pt.y > 1.04)  { pt.y = -0.04; pt.x = Math.random(); }
          if (pt.x < -0.04) pt.x = 1.04;
          if (pt.x > 1.04)  pt.x = -0.04;

          var px = pt.x * w, py = pt.y * h;
          var twk = 0.45 + 0.55 * Math.sin(tAcc * 4.8 + pt.ph);
          if (pt.ash) {
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 0.38;
            ctx.translate(px, py);
            ctx.rotate(tAcc * 1.4 + pt.ph);
            ctx.fillStyle = '#140a08';
            ctx.beginPath(); ctx.ellipse(0, 0, pt.r * 1.3, pt.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if (biome === 1) {
            // Slanted blizzard snow needles
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.52 * twk;
            ctx.strokeStyle = col1;
            ctx.lineWidth = Math.max(0.9, pt.r * 0.46);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - pt.r * 2.4, py + pt.r * 2.2);
            ctx.stroke();
            ctx.restore();
          } else if (biome === 3 || biome === 5) {
            // Floating void diamonds / astral stardust
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.68 * twk;
            ctx.translate(px, py);
            ctx.rotate(tAcc * 1.2 + pt.ph);
            ctx.fillStyle = (p % 2 === 0) ? col1 : col2;
            ctx.beginPath();
            ctx.moveTo(0, -pt.r * 1.4); ctx.lineTo(pt.r * 0.9, 0); ctx.lineTo(0, pt.r * 1.4); ctx.lineTo(-pt.r * 0.9, 0);
            ctx.closePath(); ctx.fill();
            ctx.restore();
          } else {
            // Tapered forge ember / golden spark streak
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.72 * twk;
            ctx.translate(px, py);
            ctx.rotate(Math.atan2(pt.vy * h, pt.vx * w));
            var sl = 2.4 + pt.r * 2.0;
            ctx.fillStyle = (p % 3 === 0) ? col2 : col1;
            ctx.beginPath();
            ctx.moveTo(sl, 0); ctx.lineTo(0, pt.r * 0.34); ctx.lineTo(-sl * 0.75, 0); ctx.lineTo(0, -pt.r * 0.34);
            ctx.closePath(); ctx.fill();
            ctx.restore();
          }
        }
        ctx.restore();
        if (self._epRouteState && self._epRouteState.cvs && self._epRouteState.cvs.parentNode) {
          self._epRouteDash = ((self._epRouteDash || 0) + dt * 18) % 26;
          self.drawEpisodePath(self._epRouteDash);
        }
      }
      self._epFxRaf = requestAnimationFrame(tick);
    }
    this._epFxRaf = requestAnimationFrame(tick);
  },

  renderEpisodes() {
    var ch = FCL.CONFIG.CHAPTERS[this.curChIdx] || FCL.CONFIG.CHAPTERS[0];
    var ep = ch.episodes[this.curEpIdx] || ch.episodes[0];
    var self = this;
    if (FCL.LOADER && FCL.LOADER.ensure && ch && ch.bg) {
      var fgSuf = (ch.bg === 'ui_bg_rift') ? 'astral' : (ch.bg === 'bg_lair' ? 'lava' : ch.bg.replace(/^bg_/, ''));
      var chPre = [ch.bg, 'fg_' + fgSuf];
      if (ch.map) chPre.push(ch.map);
      var bossEpCh = ch.episodes && ch.episodes[ch.episodes.length - 1];
      if (bossEpCh && FCL.CONFIG && FCL.CONFIG.BOSS_INTROS && FCL.CONFIG.BOSS_INTROS[bossEpCh.id]) {
        var biPre = FCL.CONFIG.BOSS_INTROS[bossEpCh.id];
        if (biPre.bg) chPre.push(biPre.bg);
        if (biPre.fallbackBg) chPre.push(biPre.fallbackBg);
        var shMapM = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTION_SHEETS) || {};
        if (biPre.bossAsset && shMapM[biPre.bossAsset]) chPre.push(shMapM[biPre.bossAsset]);
      }
      if (bossEpCh && FCL.CONFIG && FCL.CONFIG.BOSS_OUTROS && FCL.CONFIG.BOSS_OUTROS[bossEpCh.id] && FCL.CONFIG.BOSS_OUTROS[bossEpCh.id].art) {
        chPre.push(FCL.CONFIG.BOSS_OUTROS[bossEpCh.id].art);
      }
      FCL.LOADER.ensure(chPre);
    }

    document.getElementById('ep-ch-title').textContent = 'ГЛАВА ' + ch.num + ' • ' + ch.title;
    document.getElementById('btn-diff-norm').classList.toggle('active', !this.curHard);
    document.getElementById('btn-diff-hard').classList.toggle('active', this.curHard);

    var viewEl = document.getElementById('view-episodes');
    var mapAsset = (ch.map && FCL.CONFIG.ASSETS[ch.map]) ? FCL.CONFIG.ASSETS[ch.map] : FCL.CONFIG.ASSETS[ch.bg];
    viewEl.style.backgroundImage = 'linear-gradient(90deg, rgba(10,6,4,0.10) 0%, rgba(10,6,4,0.18) 54%, rgba(10,6,4,0.82) 100%), url(' + mapAsset + ')';
    var mapPane = document.getElementById('ep-zigzag-pane');
    mapPane.style.backgroundImage = 'none';
    this.startEpisodesFx(this.curChIdx);

    var pathGlow = self.curHard ? '#e8382c' : '#e68c1c';
    var pathCore = self.curHard ? '#ff946b' : '#ffe478';
    var nodesWrap = document.getElementById('ep-nodes');
    nodesWrap.innerHTML =
      '<canvas class="ep-zigzag-svg" id="ep-zigzag-canvas" data-glow="' + pathGlow + '" data-core="' + pathCore + '" aria-hidden="true"></canvas>';

    ch.episodes.forEach(function(eItem, idx) {
      var open = FCL.STATE.isEpisodeUnlocked(self.curChIdx, idx, self.curHard);
      var starMap = self.curHard ? FCL.STATE.meta.starsHard : FCL.STATE.meta.starsNorm;
      var st = starMap[eItem.id] || 0;
      var starsHtml = '';
      for (var s = 1; s <= 3; s++) {
        starsHtml += '<span class="ep-star-slot">' + FCL.ICONS.diamondStar(s <= st) + '</span>';
      }
      var isSel = (idx === self.curEpIdx);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ep-node ' + (idx % 2 === 1 ? 'hi' : 'lo') +
        (isSel ? ' selected' : '') +
        (open ? '' : ' locked') +
        (eItem.isBossEp ? ' boss' : '') +
        (self.curHard ? ' is-hard' : '');
      btn.innerHTML =
        (isSel ? '<div class="ep-halo"></div>' : '') +
        '<div class="ep-n-stars">' + starsHtml + '</div>' +
        '<div class="ep-medallion' + (open ? '' : ' is-lk') + (eItem.isBossEp ? ' is-boss' : '') + '">' +
          (eItem.isBossEp ? '<img class="ep-boss-vortex" src="assets/sprites/vfx/prop_boss_vortex.webp" alt="" draggable="false">' : '') +
          '<img class="ep-med-img" src="' + FCL.CONFIG.ASSETS[eItem.icon] + '" alt="">' +
          '<span class="ep-num-pin' + (eItem.isBossEp ? ' is-boss' : '') + '">' + (eItem.isBossEp ? 'БОСС' : (ch.num + '-' + eItem.num)) + '</span>' +
          (self.curHard ? '<span class="ep-dna-tag">' + FCL.ICONS.get('dna', 'ico-xs') + '</span>' : '') +
          (open ? '' : '<span class="ep-lock-ov">' + FCL.ICONS.get('lock', 'ico-sm') + '</span>') +
        '</div>' +
        '<div class="ep-n-lbl">' + eItem.name + '</div>';
      btn.addEventListener('click', function() {
        FCL.AUDIO.click();
        self.curEpIdx = idx;
        self.renderEpisodes();
      });
      nodesWrap.appendChild(btn);
    });
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function() { self.syncEpisodePath(); });
    } else {
      setTimeout(function() { self.syncEpisodePath(); }, 16);
    }

    var epOpen = FCL.STATE.isEpisodeUnlocked(this.curChIdx, this.curEpIdx, this.curHard);
    var chHardOpen = !this.curHard || (FCL.STATE.isChapterHardUnlocked ? FCL.STATE.isChapterHardUnlocked(this.curChIdx) : epOpen);
    var starMapCur = this.curHard ? FCL.STATE.meta.starsHard : FCL.STATE.meta.starsNorm;
    var curStars = starMapCur[ep.id] || 0;
    var swInfo = FCL.STATE.getSweepCharges ? FCL.STATE.getSweepCharges() : { left: 12, max: 12 };
    var canSweep1 = epOpen && curStars >= 3 && swInfo.left >= 1;
    var canSweep3 = epOpen && curStars >= 3 && swInfo.left >= 3;
    var goldVal = Math.round(ep.gold * (this.curHard ? 1.45 : 1.0));
    var sparkVal = Math.round(ep.sparks * (this.curHard ? 1.45 : 1.0));
    var shardHeroCfg = ep.hardShard ? FCL.STATE.getHeroCfg(ep.hardShard) : null;
    var right = document.getElementById('ep-detail-panel');
    var waveWord = ep.waves.length === 1 ? 'ВОЛНА' : (ep.waves.length <= 4 ? 'ВОЛНЫ' : 'ВОЛН');
    var sweepActionsHtml =
      (epOpen
        ? ('<span class="epd-sweep-cap" title="Дневной лимит быстрых зачисток (+1 за ручную победу)"><img class="epd-sw-ico" src="assets/ui/ico_sweep_charge.webp" alt="">' + swInfo.left + '/' + swInfo.max + '</span>' +
           '<button type="button" class="cbtn cbtn-purple epd-sweep" id="btn-ep-sweep"' + (canSweep1 ? '' : ' disabled') + ' title="Зачистка ×1 (нужно 3★ и 1 заряд)">' + FCL.ICONS.get('cls_agility', 'ico-xs') + ' ×1</button>' +
           '<button type="button" class="cbtn cbtn-gold epd-sweep epd-sweep3" id="btn-ep-sweep3"' + (canSweep3 ? '' : ' disabled') + ' title="Зачистка ×3 (нужно 3★ и 3 заряда)">×3</button>')
        : '');

    if (this.curHard && shardHeroCfg) {
      var shSt = FCL.STATE.getHeroState(shardHeroCfg.id);
      var shCls = FCL.CONFIG.CLASSES[shardHeroCfg.cls];
      var shNeed = shSt.unlocked
        ? (shSt.stars < FCL.CONFIG.MAX_STARS ? FCL.CONFIG.STAR_SHARDS[shSt.stars + 1] : 0)
        : (shardHeroCfg.unlockShards || 30);
      var shPct = shNeed > 0 ? Math.min(100, Math.round((shSt.shards / shNeed) * 100)) : 100;
      var shStars = '';
      for (var k = 1; k <= 5; k++) shStars += '<span class="ephc-st' + (k <= (shSt.unlocked ? shSt.stars : shardHeroCfg.startStars) ? ' on' : '') + '">★</span>';
      var hardSum = FCL.STATE.calcMatchEnemySummary({ waves: ep.waves, scale: ep.scale * 1.48, hard: true });
      var myPowH = FCL.STATE.calcSquadPower();
      var hRatio = myPowH / Math.max(1, hardSum.enemyPower);
      var hPwrCls = hRatio >= 1.10 ? 'is-win' : (hRatio < 0.85 ? 'is-hard' : '');
      var hardFoesHtml = hardSum.units.slice(0, 4).map(function(eu) {
        return '<div class="epd-foe-chip' + (eu.isBoss ? ' is-boss' : '') + '" title="' + eu.name + ' (Ур.' + eu.lv + ')">' +
          '<img src="' + FCL.CONFIG.ASSETS[eu.asset] + '" alt="">' +
          (eu.isBoss ? '<span class="epd-foe-cnt">БОСС</span>' : (eu.count > 1 ? '<span class="epd-foe-cnt">×' + eu.count + '</span>' : '')) +
          '<span class="epd-foe-lv">Ур.' + eu.lv + '</span>' +
        '</div>';
      }).join('');

      var hardLoot = [];
      (ep.mats || []).slice(0, 2).forEach(function(mid) {
        var mc = FCL.CONFIG.MATERIALS[mid];
        if (mc) hardLoot.push({ svg: mid, lbl: mc.name.split(' ')[0] });
      });
      hardLoot.push({ svg: 'sparks', lbl: '+' + sparkVal });
      hardLoot.push({ svg: 'gold', lbl: '+' + goldVal });
      while (hardLoot.length < 4) hardLoot.push({ svg: 'seals', lbl: '+8' });

      var hHexHtml = hardLoot.slice(0, 4).map(function(lh) {
        return '<div class="ep-hex-item half">' +
          FCL.ICONS.hexSlot(FCL.ICONS.get(lh.svg, 'ico-hex'), '#94b8ff', '#1e120d', 'hx-ep') +
          '<span class="hex-lbl">' + lh.lbl + '</span>' +
        '</div>';
      }).join('');

      var hasBossIntroH = Boolean(ep.isBossEp && FCL.CONFIG.BOSS_INTROS && FCL.CONFIG.BOSS_INTROS[ep.id]);
      var hasBossOutroH = Boolean(ep.isBossEp && FCL.CONFIG.BOSS_OUTROS && FCL.CONFIG.BOSS_OUTROS[ep.id] && ((FCL.STATE.meta.starsNorm && FCL.STATE.meta.starsNorm[ep.id]) || 0) > 0);
      var sceneBtnsH = (hasBossIntroH || hasBossOutroH)
        ? ('<div class="epd-scene-btns">' +
            (hasBossIntroH ? '<button type="button" class="epd-scene-btn" id="btn-ep-scene">СЦЕНА</button>' : '') +
            (hasBossOutroH ? '<button type="button" class="epd-scene-btn is-outro" id="btn-ep-outro">ЭПИЛОГ</button>' : '') +
          '</div>')
        : '';
      right.innerHTML =
        FCL.ICONS.inkFrameOverlay() +
        '<div class="epd-banner hard" style="background-image:linear-gradient(90deg,rgba(26,6,40,0.92),rgba(26,6,40,0.38)),url(' + FCL.CONFIG.ASSETS[ch.bg] + ')">' +
          '<div class="epd-banner-row"><div class="epd-banner-meta"><div class="epd-name">' + ep.name + '</div>' +
          '<div class="epd-sub">' + ep.waves.length + ' ' + waveWord + ' • СЛОЖНЫЙ • ОСКОЛКИ ×3</div></div>' + sceneBtnsH + '</div>' +
        '</div>' +
        '<div class="epd-foes-box is-hard-compact">' +
          '<div class="epd-foes-head"><span>ПРОТИВНИКИ</span><span class="epd-pwr-tag ' + hPwrCls + '">СИЛА ' + myPowH + ' / ' + hardSum.enemyPower + '</span></div>' +
          '<div class="epd-foes-row">' + hardFoesHtml + '</div>' +
        '</div>' +
        '<div class="epd-hard-split">' +
          '<div class="ep-hero-card ' + (shSt.unlocked ? 'unlocked' : 'locked') + '">' +
            '<div class="ephc-top">' +
              '<span class="ephc-lv" style="background:' + shCls.col + '">' + (shSt.unlocked ? shSt.lv : '★') + '</span>' +
              '<span class="ephc-nm">' + shardHeroCfg.name + '</span>' +
            '</div>' +
            '<div class="ephc-art" style="background-image:' + FCL.ICONS.posterBgUri(shCls.col, '#180e0a', '#ffd826') + '">' +
              '<img src="' + FCL.CONFIG.ASSETS[shardHeroCfg.asset] + '" alt="">' +
              '<span class="ephc-drop">+3 ОСК.</span>' +
              '<div class="ephc-stars">' + shStars + '</div>' +
            '</div>' +
            '<div class="ephc-bar">' +
              '<span class="ephc-dna">' + FCL.ICONS.get('dna', 'ico-xs') + '</span>' +
              '<div class="ephc-track"><div class="ephc-fill" style="width:' + shPct + '%"></div><span>' + (shNeed > 0 ? (shSt.shards + '/' + shNeed) : 'MAX') + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="epd-hard-right">' +
            '<div class="epd-loot-title">ВОЗМОЖНАЯ ДОБЫЧА</div>' +
            '<div class="epd-hex-grid grid-2x2">' + hHexHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="epd-actions">' +
          sweepActionsHtml +
          (epOpen
            ? '<button type="button" class="cbtn is-art-gold-cta epd-fight epd-fight-art" id="btn-ep-fight"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">БОЙ • ×3 ОСК.</span></button>'
            : '<button type="button" class="cbtn cbtn-purple epd-fight" id="btn-ep-fight" disabled>' + (chHardOpen ? 'ПРОЙДИ ПРЕДЫДУЩИЙ' : 'ПОБЕДИ БОССА ГЛАВЫ') + '</button>') +
        '</div>';
    } else {
      var lootHexes = [];
      (ep.mats || []).forEach(function(mid) {
        var mc = FCL.CONFIG.MATERIALS[mid];
        if (mc) lootHexes.push({ svg: mid, lbl: mc.name.split(' ')[0] });
      });
      lootHexes.push({ svg: 'gold', lbl: '+' + goldVal });
      lootHexes.push({ svg: 'sparks', lbl: '+' + sparkVal });
      if (ep.seals) lootHexes.push({ svg: 'seals', lbl: '+' + ep.seals });
      if (ep.isBossEp && shardHeroCfg) {
        lootHexes.unshift({ svg: 'dna', lbl: shardHeroCfg.name + ' ×2', img: FCL.CONFIG.ASSETS[shardHeroCfg.asset], special: true });
      }
      var seraObj = FCL.STATE.getHeroState && FCL.STATE.getHeroState('seraphima');
      if (ep.id === 'ch1_e4' && seraObj && !seraObj.unlocked) {
        lootHexes.unshift({ svg: 'star', lbl: 'ГЕРОЙ: СЕРАФИМА', img: FCL.CONFIG.ASSETS.priestess, special: true });
      }
      var fillerPool = [{ svg: 'rune', lbl: 'Руна' }, { svg: 'core', lbl: 'Ядро' }, { svg: 'xp', lbl: '+Опыт' }];
      var fi = 0;
      while (lootHexes.length < 6) { lootHexes.push(fillerPool[fi % fillerPool.length]); fi++; }

      var hexHtml = lootHexes.slice(0, 6).map(function(lh) {
        var rim = lh.special ? '#ff3ce6' : '#8cb4ff';
        var bg = lh.special ? '#381a0e' : '#1e120d';
        var inner = lh.img ? '<img class="hex-img" src="' + lh.img + '" alt="">' : FCL.ICONS.get(lh.svg, 'ico-hex');
        return '<div class="ep-hex-item third">' +
          FCL.ICONS.hexSlot(inner, rim, bg, 'hx-ep') +
          '<span class="hex-lbl">' + lh.lbl + '</span>' +
        '</div>';
      }).join('');

      var epSum = FCL.STATE.calcMatchEnemySummary({ waves: ep.waves, scale: ep.scale });
      var myPowEp = FCL.STATE.calcSquadPower();
      var epRatio = myPowEp / Math.max(1, epSum.enemyPower);
      var epPwrCls = epRatio >= 1.10 ? 'is-win' : (epRatio < 0.85 ? 'is-hard' : '');
      var foesHtml = epSum.units.slice(0, 4).map(function(u) {
        return '<div class="epd-foe-chip' + (u.isBoss ? ' is-boss' : '') + '" title="' + u.name + ' (Ур.' + u.lv + ')">' +
          '<img src="' + FCL.CONFIG.ASSETS[u.asset] + '" alt="">' +
          (u.isBoss ? '<span class="epd-foe-cnt">БОСС</span>' : (u.count > 1 ? '<span class="epd-foe-cnt">×' + u.count + '</span>' : '')) +
          '<span class="epd-foe-lv">Ур.' + u.lv + '</span>' +
        '</div>';
      }).join('');

      var hasBossIntroN = Boolean(ep.isBossEp && FCL.CONFIG.BOSS_INTROS && FCL.CONFIG.BOSS_INTROS[ep.id]);
      var hasBossOutroN = Boolean(ep.isBossEp && FCL.CONFIG.BOSS_OUTROS && FCL.CONFIG.BOSS_OUTROS[ep.id] && ((FCL.STATE.meta.starsNorm && FCL.STATE.meta.starsNorm[ep.id]) || 0) > 0);
      var sceneBtnsN = (hasBossIntroN || hasBossOutroN)
        ? ('<div class="epd-scene-btns">' +
            (hasBossIntroN ? '<button type="button" class="epd-scene-btn" id="btn-ep-scene">СЦЕНА</button>' : '') +
            (hasBossOutroN ? '<button type="button" class="epd-scene-btn is-outro" id="btn-ep-outro">ЭПИЛОГ</button>' : '') +
          '</div>')
        : '';
      right.innerHTML =
        FCL.ICONS.inkFrameOverlay() +
        '<div class="epd-banner" style="background-image:linear-gradient(90deg,rgba(14,8,6,0.90),rgba(14,8,6,0.38)),url(' + FCL.CONFIG.ASSETS[ch.bg] + ')">' +
          '<div class="epd-banner-row"><div class="epd-banner-meta"><div class="epd-name">' + ep.name + '</div>' +
          '<div class="epd-sub">' + ep.waves.length + ' ВОЛНЫ • ' + epSum.totalEnemies + ' ВРАГОВ • НОРМАЛЬНЫЙ</div></div>' + sceneBtnsN + '</div>' +
        '</div>' +
        '<div class="epd-foes-box">' +
          '<div class="epd-foes-head"><span>ПРОТИВНИКИ ЭТАПА</span><span class="epd-pwr-tag ' + epPwrCls + '">СИЛА ' + myPowEp + ' / ' + epSum.enemyPower + '</span></div>' +
          '<div class="epd-foes-row">' + foesHtml + '</div>' +
        '</div>' +
        '<div class="epd-loot-title">ВОЗМОЖНАЯ ДОБЫЧА</div>' +
        '<div class="epd-hex-grid">' + hexHtml + '</div>' +
        '<div class="epd-actions">' +
          sweepActionsHtml +
          (epOpen
            ? '<button type="button" class="cbtn is-art-gold-cta epd-fight epd-fight-art" id="btn-ep-fight"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">В БОЙ!</span></button>'
            : '<button type="button" class="cbtn cbtn-purple epd-fight" id="btn-ep-fight" disabled>ЗАКРЫТО</button>') +
        '</div>';
    }

    var scBtn = document.getElementById('btn-ep-scene');
    if (scBtn) scBtn.addEventListener('click', function(ev) {
      if (ev) ev.stopPropagation();
      var biObj = FCL.CONFIG.BOSS_INTROS && FCL.CONFIG.BOSS_INTROS[ep.id];
      if (!biObj || !self.openBossCutscene) return;
      FCL.AUDIO.init();
      FCL.AUDIO.click();
      self.openBossCutscene(biObj, null, { isReplay: true, btnText: 'ЗАКРЫТЬ ▸' });
    });
    var eoBtn = document.getElementById('btn-ep-outro');
    if (eoBtn) eoBtn.addEventListener('click', function(ev) {
      if (ev) ev.stopPropagation();
      var boObj = FCL.CONFIG.BOSS_OUTROS && FCL.CONFIG.BOSS_OUTROS[ep.id];
      if (!boObj || !self.openBossCutscene) return;
      FCL.AUDIO.init();
      FCL.AUDIO.click();
      self.openBossCutscene(boObj, null, { isOutro: true, isReplay: true, btnText: 'ЗАКРЫТЬ ▸' });
    });
    document.getElementById('btn-ep-fight').addEventListener('click', function() {
      if (!epOpen) return;
      self.openSquadPicker({
        mode: 'story', title: ch.title + ' — ' + ep.name, bg: ch.bg, waves: ep.waves,
        scale: ep.scale * (self.curHard ? 1.48 : 1.0), chIdx: self.curChIdx, epIdx: self.curEpIdx,
        epId: ep.id, hard: self.curHard, rewardGold: goldVal, rewardSparks: sparkVal,
        rewardSeals: ep.seals || (self.curHard ? 8 : 0), rewardMats: ep.mats || ['ingot'],
        shardHero: self.curHard ? ep.hardShard : (ep.isBossEp ? ep.hardShard : null),
        shardQty: self.curHard ? 3 : (ep.isBossEp ? 2 : 0)
      });
    });

    var sw1Btn = document.getElementById('btn-ep-sweep');
    if (sw1Btn) sw1Btn.addEventListener('click', function() {
      var nowTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (!epOpen || curStars < 3 || (self._lastSweepAt && (nowTs - self._lastSweepAt) < 700)) return;
      if (!FCL.STATE.consumeSweepCharges(1)) {
        self.showToast('Заряды зачистки кончились! Обновятся завтра (+1 за ручную победу).', '#ff6b80');
        self.renderEpisodes();
        return;
      }
      self._lastSweepAt = nowTs;
      var loot = self.grantBattleRewards({
        mode: 'story', isSweep: true, epId: ep.id, hard: self.curHard, chIdx: self.curChIdx, epIdx: self.curEpIdx,
        rewardGold: goldVal, rewardSparks: sparkVal, rewardSeals: ep.seals ? Math.round(ep.seals * 0.5) : 0,
        rewardMats: ep.mats || ['ingot'], shardHero: self.curHard ? ep.hardShard : null, shardQty: self.curHard ? 3 : 0
      }, 3);
      if (FCL.AUDIO.coin) FCL.AUDIO.coin(); else FCL.AUDIO.click();
      self.showToast('ЗАЧИСТКА: +' + loot.gold + ' зол., +' + loot.sparks + ' искр' + (loot.shardTxt ? ' • ' + loot.shardTxt : ''), '#5cff9d');
      self.syncTopBar();
      self.renderEpisodes();
    });
    var sw3Btn = document.getElementById('btn-ep-sweep3');
    if (sw3Btn) sw3Btn.addEventListener('click', function() {
      var nowTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (!epOpen || curStars < 3 || (self._lastSweepAt && (nowTs - self._lastSweepAt) < 700)) return;
      if (!FCL.STATE.consumeSweepCharges(3)) {
        self.showToast('Нужно 3 заряда зачистки! (+1 заряд за ручную победу)', '#ff6b80');
        self.renderEpisodes();
        return;
      }
      self._lastSweepAt = nowTs;
      var totG = 0, totS = 0, totSeals = 0, lastShard = '';
      for (var run = 0; run < 3; run++) {
        var rCfg = {
          mode: 'story', isSweep: true, epId: ep.id, hard: self.curHard, chIdx: self.curChIdx, epIdx: self.curEpIdx,
          rewardGold: goldVal, rewardSparks: sparkVal, rewardSeals: ep.seals ? Math.round(ep.seals * 0.5) : 0,
          rewardMats: ep.mats || ['ingot'], shardHero: self.curHard ? ep.hardShard : null, shardQty: self.curHard ? 3 : 0
        };
        var lt = self.grantBattleRewards(rCfg, 3);
        totG += lt.gold || 0;
        totS += lt.sparks || 0;
        totSeals += lt.seals || 0;
        if (lt.shardTxt) lastShard = lt.shardTxt;
      }
      if (FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(3); else if (FCL.AUDIO.coin) FCL.AUDIO.coin();
      self.showToast('ЗАЧИСТКА ×3: +' + totG + ' зол., +' + totS + ' искр' + (totSeals ? ', +' + totSeals + ' печ.' : '') + (lastShard ? ' • ' + lastShard : ''), '#ffd84a');
      self.syncTopBar();
      self.renderEpisodes();
    });
  },

  renderDaily() {
    var root = document.getElementById('daily-list');
    var self = this;
    root.innerHTML = '';
    var dailyArts = ['ui_card_art_compass', 'ui_card_art_soul_chalice', 'ui_card_art_cryo_anvil', 'ui_card_art_void_crystal'];
    var vDl = document.getElementById('view-daily');
    if (vDl) {
      var dlBg = FCL.CONFIG.ASSETS.ui_bg_daily || FCL.CONFIG.ASSETS.ui_poster_daily || FCL.CONFIG.ASSETS.bg_lava;
      vDl.style.backgroundImage = 'linear-gradient(180deg, rgba(14,8,6,0.34) 0%, rgba(12,7,5,0.52) 55%, rgba(10,5,4,0.74) 100%), url("' + dlBg + '")';
      vDl.style.backgroundSize = 'cover'; vDl.style.backgroundPosition = 'center';
    }
    var todayOrd = (FCL.STATE && FCL.STATE.getTodayForgeOrder) ? FCL.STATE.getTodayForgeOrder() : null;
    var ordClaimed = (FCL.STATE && FCL.STATE.isTodayOrderClaimed) ? FCL.STATE.isTodayOrderClaimed() : false;
    if (todayOrd) {
      var ob = document.createElement('div');
      ob.className = 'daily-order-banner' + (ordClaimed ? ' is-claimed' : '');
      ob.style.setProperty('--do-col', todayOrd.col || '#ffd84a');
      ob.innerHTML =
        '<div class="dob-ico">' + FCL.ICONS.get(todayOrd.ico || 'ember', 'ico-md') + '</div>' +
        '<div class="dob-body">' +
          '<div class="dob-top"><span class="dob-tag">ЗАКАЗ ДНЯ</span><b>' + todayOrd.name + '</b><span class="dob-status">' + (ordClaimed ? 'ВЫПОЛНЕН ✓' : 'АКТИВЕН') + '</span></div>' +
          '<div class="dob-rules"><span class="dob-pos">▲ ' + todayOrd.bonusDesc + '</span> • <span class="dob-neg">▼ ' + todayOrd.enemyRule + '</span></div>' +
          '<div class="dob-rew">Награда за 1-ю победу дня: <b>+' + todayOrd.rewardStarEss + ' Зв. Эсс.</b> • <b>+' + todayOrd.rewardGold + ' Зол.</b> • <b>+' + todayOrd.rewardSeals + ' Печ.</b></div>' +
        '</div>';
      root.appendChild(ob);
    }
    var dailyBgs = ['ui_bg_daily', 'ui_cards_bg', 'bg_cryo', 'bg_void'];
    var accents = ['#ffd826', '#46ff7a', '#4ce8ff', '#c854ff'];
    FCL.CONFIG.DAILY_STAGES.forEach(function(st, idx) {
      var acc = accents[idx % accents.length];
      var artUrl = FCL.CONFIG.ASSETS[dailyArts[idx % dailyArts.length]] || '';
      var bgUrl = FCL.CONFIG.ASSETS[dailyBgs[idx % dailyBgs.length]] || '';
      var card = document.createElement('div');
      card.className = 'mode-row-card comic-row-v3 art-row-card';
      card.style.setProperty('--row-accent', acc);
      card.style.backgroundImage = 'linear-gradient(92deg, rgba(12,7,5,0.48) 0%, rgba(16,10,7,0.88) 46%, rgba(10,6,5,0.94) 100%), url(' + bgUrl + ')';
      card.innerHTML =
        '<div class="art-row-tile" style="--tile-glow:' + acc + '"><img src="' + artUrl + '" alt=""></div>' +
        '<div class="mrc-info">' +
          '<div class="mrc-title">' + st.name + '</div>' +
          '<div class="mrc-desc">' + st.desc + '</div>' +
          '<div class="mrc-rew">' +
            '<span class="rew-chip gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + st.rewardGold + '</span>' +
            '<span class="rew-chip green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' +' + st.rewardSparks + '</span>' +
            (function() {
              var mList = (st.mats && st.mats.length) ? st.mats : ['ingot'];
              var mCfgMap = (FCL.CONFIG && FCL.CONFIG.MATERIALS) || {};
              var showMats = mList.slice(0, 3);
              var html = showMats.map(function(mid) {
                var mc = mCfgMap[mid] || { name: mid };
                var shortNm = mc.name.split(' ')[0];
                return '<span class="rew-chip cyan" title="' + mc.name + '">' + FCL.ICONS.get(mid, 'ico-xs') + ' ' + shortNm + '</span>';
              }).join('');
              if (mList.length > 3) html += '<span class="rew-chip cyan">+' + (mList.length - 3) + ' редк.</span>';
              return html;
            })() +
          '</div>' +
        '</div>' +
        '<button type="button" class="cbtn is-art-gold-cta mrc-act-btn mode-go-art"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">В БОЙ</span></button>';
      card.querySelector('button').addEventListener('click', function() {
        self.openSquadPicker({
          mode: 'daily', title: st.name, bg: st.bg, waves: st.waves, scale: st.scale,
          dailyOrderId: todayOrd ? todayOrd.id : null,
          rewardGold: st.rewardGold, rewardSparks: st.rewardSparks, rewardSeals: 10, rewardMats: st.mats
        });
      });
      root.appendChild(card);
    });
  },

  renderArena() {
    var vAr = document.getElementById('view-arena');
    if (vAr) {
      var arBg = FCL.CONFIG.ASSETS.ui_bg_arena || FCL.CONFIG.ASSETS.ui_poster_arena || FCL.CONFIG.ASSETS.bg_lava;
      vAr.style.backgroundImage = 'linear-gradient(180deg, rgba(10,6,4,0.30) 0%, rgba(12,7,5,0.48) 55%, rgba(10,6,4,0.70) 100%), url(' + arBg + ')';
    }
    var lg = FCL.STATE.getArenaLeague();
    var m = FCL.STATE.meta;
    var self = this;
    var shHeroId = lg.shardHero || 'valkyrie';
    var shQty = lg.shardQty || 2;
    var shCfg = FCL.STATE.getHeroCfg(shHeroId);
    var shName = shCfg ? shCfg.name : 'ВАЛЬКИРИЯ';
    var streak = m.arenaStreak || 0;
    var streakMult = 1 + Math.min(4, streak) * 0.15;
    var bonusPct = Math.round((streakMult - 1) * 100);
    var mods = FCL.CONFIG.ARENA_MODS || ['tower_overheat', 'tower_aegis', 'tower_haste', 'tower_break'];
    var daySeed = (m.stats && m.stats.arenaWins) || 0;

    document.getElementById('arena-head-info').innerHTML =
      '<span class="ar-pill' + (lg.id === 'prime' ? ' prime' : '') + '">' + FCL.ICONS.get(lg.id === 'prime' ? 'anvil' : 'cls_agility', 'ico-xs') + ' ЛИГА: ' + lg.name.toUpperCase() + '</span>' +
      '<span class="ar-pill gold">' + FCL.ICONS.get('star', 'ico-xs') + ' ' + (m.arenaPts || 0) + ' ОЧКОВ</span>' +
      '<span class="ar-pill streak">' + FCL.ICONS.get('ember', 'ico-xs') + ' СЕРИЯ ×' + streak + (bonusPct > 0 ? (' (+' + bonusPct + '%)') : '') + '</span>' +
      '<span class="ar-pill pink">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + shName + ' ×' + shQty + '</span>';

    if (FCL.MENTOR && FCL.MENTOR.renderArenaHint) FCL.MENTOR.renderArenaHint();
    var canWager = Boolean(FCL.STATE && FCL.STATE.canUseArenaWager && FCL.STATE.canUseArenaWager());
    var wagerOn = Boolean(FCL.STATE && FCL.STATE.isArenaWagerOn && FCL.STATE.isArenaWagerOn());
    var apexWagerSh = (FCL.STATE && FCL.STATE.getArenaWagerApexShards) ? FCL.STATE.getArenaWagerApexShards(lg) : 0;

    var root = document.getElementById('arena-list');
    root.innerHTML = '';

    // v20.0.8 Stage 9: Forged Art «СТАВКА ЧЕСТИ ×2» Banner (arena_wager_banner.webp + arena_wager_crest.webp)
    var wBox = document.createElement('button');
    wBox.type = 'button';
    wBox.id = 'btn-arena-wager';
    wBox.className = 'ar-wager-banner' + (wagerOn ? ' is-on' : (canWager ? ' is-ready' : ' is-locked'));
    wBox.innerHTML =
      '<img class="arw-crest" src="assets/ui/arena_wager_crest.webp" alt="" draggable="false">' +
      '<div class="arw-mid">' +
        '<div class="arw-title">СТАВКА ЧЕСТИ ×2' + (wagerOn ? ' <span class="arw-live-tag">АКТИВНА!</span>' : '') + '</div>' +
        '<div class="arw-desc">' +
          (canWager
            ? ('Враги +16% сильнее • Награда: <b>×2 печатей, +40% золота</b>' + (apexWagerSh > 0 ? (', <b>+' + apexWagerSh + ' оск. АУРЕЛИОНА!</b>') : ', <b>+2 доп. оск.</b>') + ' • Поражение сжигает серию!')
            : ('Победи 2 раза подряд (сейчас ' + streak + '/2), чтобы ставить серию на кон ради ×2 печатей' + (apexWagerSh > 0 ? (' и +' + apexWagerSh + ' оск. Аурелиона!') : ' и осколков Аурелиона в Золоте+!'))) +
        '</div>' +
      '</div>' +
      '<div class="arw-right">' +
        '<span class="arw-pill">' + (wagerOn ? 'ВКЛ • ×2' : (canWager ? 'РИСКНУТЬ' : (streak + '/2 СЕРИЯ'))) + '</span>' +
      '</div>';
    wBox.addEventListener('click', function() {
      if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
      if (!canWager) {
        self.showToast('Нужна серия из 2 побед подряд на Арене (сейчас ' + streak + '/2)!', '#ff9b38');
        return;
      }
      var nowOn = FCL.STATE.toggleArenaWager();
      if (FCL.AUDIO && FCL.AUDIO.wagerArm) FCL.AUDIO.wagerArm(nowOn);
      self.showToast(nowOn ? 'СТАВКА ЧЕСТИ ×2 АКТИВИРОВАНА! Чемпион лиги стал сильнее — удачи!' : 'Ставка Чести снята — обычный бой Арены.', nowOn ? '#ff5268' : '#ffd84a');
      self.renderArena();
    });
    root.appendChild(wBox);

    lg.teams.forEach(function(team, idx) {
      var mutId = mods[(daySeed + idx) % mods.length];
      var mutObj = FCL.CONFIG.TOWER_MUTATORS ? FCL.CONFIG.TOWER_MUTATORS[mutId] : null;
      var effPts = Math.round(lg.winPts * streakMult * (wagerOn ? 1.35 : 1));
      var effSeals = Math.round(lg.winSeals * streakMult * (wagerOn ? 2.0 : 1));
      var effGold = Math.round(lg.winGold * (wagerOn ? 1.40 : 1));
      var effShQty = shQty + ((wagerOn && apexWagerSh === 0) ? 2 : 0);
      var effScale = Number((lg.scale * (wagerOn ? 1.16 : 1)).toFixed(2));
      var icons = team.map(function(eid) {
        var e = FCL.CONFIG.ENEMIES[eid] || FCL.CONFIG.ENEMIES.arena_bastion;
        var pSrc = (FCL.STATE && FCL.STATE.getPortraitSrc) ? FCL.STATE.getPortraitSrc(e.asset) : (FCL.CONFIG.ASSETS[e.asset] || '');
        var isPort = Boolean(pSrc && pSrc.indexOf('/portraits/') !== -1);
        return '<div class="ar-foe-slot' + (isPort ? ' is-hero-port' : '') + '" title="' + e.name + '"><img class="ar-foe-img" src="' + pSrc + '" alt=""></div>';
      }).join('');
      var rivalTitle = (lg.rivals && lg.rivals[idx]) ? lg.rivals[idx] : ('ОТРЯД СОПЕРНИКА #' + (idx + 1) + ' • ' + lg.name.toUpperCase());
      var card = document.createElement('div');
      card.className = 'mode-row-card comic-row-v3 arena-card' + (wagerOn ? ' is-wager-on' : '');
      card.innerHTML =
        '<div class="ar-foes">' + icons + '</div>' +
        '<div class="mrc-info">' +
          '<div class="mrc-title">' + rivalTitle +
            (wagerOn ? '<span class="ar-wager-chip">СТАВКА ×2</span>' : '') +
            (mutObj ? ('<span class="ar-mut-tag" style="border-color:' + mutObj.col + ';color:' + mutObj.col + '">' + mutObj.name + '</span>') : '') +
          '</div>' +
          (mutObj ? ('<div class="mrc-desc">' + mutObj.short + (wagerOn ? ' • Чемпион +16%!' : '') + '</div>') : '') +
          '<div class="mrc-rew">' +
            '<span class="rew-chip gold">' + FCL.ICONS.get('star', 'ico-xs') + ' +' + effPts + '</span>' +
            '<span class="rew-chip gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + effGold + '</span>' +
            '<span class="rew-chip cyan">' + FCL.ICONS.get('seals', 'ico-xs') + ' +' + effSeals + '</span>' +
            '<span class="rew-chip pink">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + shName + ' ×' + effShQty + '</span>' +
            ((wagerOn && apexWagerSh > 0) ? ('<span class="rew-chip is-apex-sh">' + FCL.ICONS.get('star', 'ico-xs') + ' АУРЕЛИОН ×' + apexWagerSh + '</span>') : '') +
          '</div>' +
        '</div>' +
        '<div class="ar-vs-act">' +
          '<img class="ar-vs-crest" src="' + (wagerOn ? 'assets/ui/arena_wager_crest.webp' : 'assets/ui/battle_vs_crest.webp') + '" alt="" draggable="false">' +
          '<button type="button" class="cbtn is-art-gold-cta mrc-act-btn ar-fight-art"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">' + (wagerOn ? 'НА КОН ×2' : 'ВЫЗОВ') + '</span></button>' +
        '</div>';
      card.querySelector('button').addEventListener('click', function() {
        self.openSquadPicker({
          mode: 'arena', title: (wagerOn ? 'СТАВКА ЧЕСТИ ×2 • ' : 'АРЕНА • ') + lg.name, bg: lg.bg || 'bg_cryo',
          waves: [team], scale: effScale, mutator: mutId,
          arenaWager: wagerOn, wagerApexShards: wagerOn ? apexWagerSh : 0, rivalName: rivalTitle,
          arenaPts: effPts, rewardGold: effGold, rewardSparks: Math.round(220 * (1 + lg.scale * 0.25)), rewardSeals: effSeals,
          rewardMats: lg.id === 'prime' ? ['core','essence'] : ['rune','ingot'], shardHero: shHeroId, shardQty: effShQty
        });
      });
      root.appendChild(card);
    });

    var leagues = FCL.CONFIG.ARENA_LEAGUES || [];
    var curIdx = leagues.indexOf(lg);
    var nextLg = (curIdx >= 0 && curIdx < leagues.length - 1) ? leagues[curIdx + 1] : null;
    var curPts = m.arenaPts || 0;
    var ladPct = nextLg
      ? Math.max(0, Math.min(100, Math.round(((curPts - lg.minPts) / Math.max(1, nextLg.minPts - lg.minPts)) * 100)))
      : 100;
    var ladItems = leagues.map(function(lItem, lIdx) {
      var hS = FCL.STATE.getHeroCfg(lItem.shardHero || 'valkyrie');
      var stCls = (lIdx === curIdx) ? ' is-cur' : (lIdx < curIdx ? ' is-done' : '');
      return '<div class="ar-lad-item' + stCls + '">' +
        '<div class="ar-lad-nm">' + lItem.name + '</div>' +
        '<div class="ar-lad-pts">' + lItem.minPts + '+ очк.</div>' +
        '<div class="ar-lad-rew">+' + lItem.winSeals + ' печ. • ' + (hS ? hS.name : '') + ' ×' + (lItem.shardQty || 2) + '</div>' +
      '</div>';
    }).join('');
    var ladBox = document.createElement('div');
    ladBox.className = 'ar-ladder';
    ladBox.innerHTML =
      '<div class="ar-lad-head"><span>ЛЕСТНИЦА ЛИГ И НАГРАДЫ</span><span class="ar-lad-sub">Рекорд серии: ×' + (m.arenaBestStreak || 0) + ' • ' + (nextLg ? ('До «' + nextLg.name + '»: ' + Math.max(0, nextLg.minPts - curPts) + ' очк.') : 'ВЫСШАЯ ЛИГА!') + '</span></div>' +
      '<div class="ar-lad-track"><div class="ar-lad-fill" style="width:' + ladPct + '%"></div><span>' + curPts + (nextLg ? (' / ' + nextLg.minPts + ' ОЧКОВ') : ' ОЧКОВ • MAX') + '</span></div>' +
      '<div class="ar-lad-grid">' + ladItems + '</div>';
    root.appendChild(ladBox);
  },

  renderRaid() {
    var vRd = document.getElementById('view-raid');
    if (vRd) {
      var rdBg = FCL.CONFIG.ASSETS.ui_bg_raid || FCL.CONFIG.ASSETS.ui_poster_raid || FCL.CONFIG.ASSETS.bg_prime;
      vRd.style.backgroundImage = 'linear-gradient(180deg, rgba(10,5,6,0.28) 0%, rgba(12,6,8,0.46) 55%, rgba(10,5,6,0.70) 100%), url(' + rdBg + ')';
    }
    var r = FCL.STATE.syncRaidDay();
    var boss = FCL.STATE.getRaidBoss();
    var eTpl = FCL.CONFIG.ENEMIES[boss.enemyId] || FCL.CONFIG.ENEMIES.boss_prime;
    var chests = FCL.STATE.getRaidChests();
    var cm = FCL.STATE.getCollectionMastery();
    var shCfg = FCL.STATE.getHeroCfg(boss.shardHero);
    var shName = shCfg ? shCfg.name : 'ПЕРВОКОЛОСС';
    var maxReq = chests.length ? chests[chests.length - 1].reqDmg : 10000;
    var pct = Math.min(100, Math.round(((r.todayDmg || 0) / Math.max(1, maxReq)) * 100));
    var readyChests = chests.filter(function(c) { return c.ready; });
    var fmt = function(n) { return n >= 1000000 ? (n / 1000000).toFixed(2) + 'M' : (n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(Math.round(n))); };
    var self = this;

    document.getElementById('raid-head-info').innerHTML =
      '<span class="ar-pill prime">' + FCL.ICONS.get('anvil', 'ico-xs') + ' ' + boss.name + '</span>' +
      '<span class="ar-pill gold">' + FCL.ICONS.get('crit_burst', 'ico-xs') + ' СЕГОДНЯ: ' + fmt(r.todayDmg || 0) + '</span>' +
      '<span class="ar-pill streak">' + FCL.ICONS.get('star', 'ico-xs') + ' РЕКОРД: ' + fmt(r.bestRun || 0) + '</span>' +
      '<span class="ar-pill pink">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + shName + (cm.has48 ? ' (+20%)' : '') + '</span>';

    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var chestCards = chests.map(function(c) {
      var tierCls = c.tier === 3 ? 'is-leg' : (c.tier === 2 ? 'is-epic' : '');
      var stCls = c.claimed ? 'is-done' : (c.ready ? 'is-ready' : '');
      var rewTxt = c.claimed ? 'ВЗЯТО ✓' : (c.ready ? 'ЗАБРАТЬ!' : ('×' + c.shards + ' Оск.'));
      var chArtKey = c.tier >= 3
        ? (c.claimed ? 'ui_chest_grand_open' : 'ui_chest_grand')
        : (c.claimed ? 'ui_chest_small_open' : 'ui_chest_small');
      var chSrc = A[chArtKey] || '';
      var chVisual = chSrc
        ? '<img class="rdc-art" src="' + chSrc + '" alt="">'
        : FCL.ICONS.get(c.tier === 3 ? 'relic' : (c.tier === 2 ? 'seals' : 'gold'), 'ico-xs');
      return '<button type="button" class="rd-chest is-forged-ch ' + tierCls + ' ' + stCls + '" data-cid="' + c.id + '">' +
        '<span class="rdc-num">#' + c.id + '</span>' +
        chVisual +
        '<span class="rdc-dmg">' + fmt(c.reqDmg) + '</span>' +
        '<span class="rdc-rew">' + rewTxt + '</span>' +
      '</button>';
    }).join('');

    var root = document.getElementById('raid-body');
    root.innerHTML =
      '<div class="rd-card" style="background-image:linear-gradient(95deg,rgba(14,8,6,0.88),rgba(24,12,8,0.72)),url(' + FCL.CONFIG.ASSETS[boss.bg] + ')">' +
        '<div class="rd-left">' +
          '<div class="rd-boss-top">' +
            '<div class="rd-port"><img class="rd-boss-vortex" src="assets/sprites/vfx/prop_boss_vortex.webp" alt="" draggable="false"><img class="rd-port-img" src="' + FCL.CONFIG.ASSETS[eTpl.asset] + '" alt=""></div>' +
            '<div class="rd-meta">' +
              '<div class="rd-title">' + boss.name + '</div>' +
              '<div class="rd-sub">15 ходов отряда • Бессмертные фазы (+18% урона за прорыв)</div>' +
            '</div>' +
          '</div>' +
          '<div class="rd-rule">' + boss.rule + '</div>' +
          '<div class="rd-prog-box">' +
            '<div class="rd-prog-top"><span>СУММА УРОНА ЗА ДЕНЬ</span><span>' + fmt(r.todayDmg || 0) + ' / ' + fmt(maxReq) + '</span></div>' +
            '<div class="rd-prog-track"><div class="rd-prog-fill" style="width:' + pct + '%"></div><span>' + pct + '% • ' + chests.filter(function(c){ return c.unlocked; }).length + '/10 СУНДУКОВ</span></div>' +
          '</div>' +
          '<button type="button" class="cbtn is-art-gold-cta rd-go-btn rd-go-art" id="btn-raid-go"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">В РЕЙД • 15 ХОДОВ</span></button>' +
        '</div>' +
        '<div class="rd-right">' +
          '<div class="rd-ch-head">' +
            '<span class="rd-ch-lbl">СУНДУКИ ДОБЫЧИ (10 УРОВНЕЙ)</span>' +
            '<button type="button" class="cbtn cbtn-lime rd-claim-all" id="btn-raid-claim-all"' + (readyChests.length ? '' : ' disabled') + '>ЗАБРАТЬ ВСЕ (' + readyChests.length + ')</button>' +
          '</div>' +
          '<div class="rd-chests-grid">' + chestCards + '</div>' +
          '<div class="rd-foot-hint">Порог подстраивается под силу отряда (' + fmt(r.dayScale) + ') • Сброс раз в день</div>' +
        '</div>' +
      '</div>';

    document.getElementById('btn-raid-go').addEventListener('click', function() {
      var sqPow = Math.max(3000, FCL.STATE.calcSquadPower(FCL.STATE.meta.squad));
      var raidScale = Math.max(1.15, Math.min(4.2, +(sqPow / 12000).toFixed(2)));
      var phaseHp = Math.max(5200, Math.round(r.dayScale * 0.65));
      self.openSquadPicker({
        mode: 'raid', title: 'МИРОВОЙ РЕЙД • ' + boss.name, bg: boss.bg,
        waves: [[boss.enemyId]], scale: raidScale, mutator: boss.mutator,
        raidTurns: FCL.CONFIG.WORLD_RAID_TURNS || 15, raidPhaseHp: phaseHp,
        rewardGold: 320, rewardSparks: 240, rewardSeals: 15,
        rewardMats: ['core', 'rune'], shardHero: boss.shardHero, shardQty: 2
      });
    });

    var claimOne = function(cid) {
      var got = FCL.STATE.claimRaidChest(cid);
      if (!got) return;
      if (FCL.AUDIO && FCL.AUDIO.chestFanfare) FCL.AUDIO.chestFanfare(got.chest.tier);
      if (self.triggerLootShower) self.triggerLootShower();
      self.showToast('Сундук #' + cid + ': +' + got.chest.gold + ' зол., +' + got.chest.seals + ' печ., +' + got.chest.shards + ' оск.!', '#ffd84a');
      self.syncTopBar();
      self.renderRaid();
    };
    var chBtns = root.querySelectorAll('.rd-chest.is-ready');
    for (var i = 0; i < chBtns.length; i++) {
      (function(btn) {
        btn.addEventListener('click', function() { claimOne(parseInt(btn.getAttribute('data-cid'), 10)); });
      })(chBtns[i]);
    }
    var btnAll = document.getElementById('btn-raid-claim-all');
    if (btnAll) {
      btnAll.addEventListener('click', function() {
        var maxTier = 1, cnt = 0, totG = 0, totS = 0, totSh = 0;
        FCL.STATE.getRaidChests().forEach(function(c) {
          if (!c.ready) return;
          var res = FCL.STATE.claimRaidChest(c.id);
          if (res) { cnt++; maxTier = Math.max(maxTier, res.chest.tier); totG += res.chest.gold; totS += res.chest.seals; totSh += res.chest.shards; }
        });
        if (cnt > 0) {
          if (FCL.AUDIO && FCL.AUDIO.chestFanfare) FCL.AUDIO.chestFanfare(maxTier);
          self.showToast('Открыто сундуков ×' + cnt + ': +' + totG + ' зол., +' + totS + ' печ., +' + totSh + ' оск.!', '#ffd84a');
          self.syncTopBar();
          self.renderRaid();
        }
      });
    }
  },

  renderChallenges() {
    var root = document.getElementById('challenges-list');
    var self = this;
    root.innerHTML = '';
    var chArts = ['ui_card_art_hammer', 'ui_card_art_aegis_shield', 'ui_card_art_ember_heart', 'ui_card_art_ether_blade', 'ui_card_art_eclipse_eye'];
    var chBgs = ['bg_lava', 'bg_lair', 'bg_cryo', 'bg_void', 'bg_dragon', 'bg_prime', 'ui_bg_rift'];
    FCL.CONFIG.CHALLENGES.forEach(function(ch, idx) {
      var shCfg = ch.shardHero ? FCL.STATE.getHeroCfg(ch.shardHero) : null;
      var artUrl = FCL.CONFIG.ASSETS[chArts[idx % chArts.length]] || '';
      var bgUrl = FCL.CONFIG.ASSETS[chBgs[idx % chBgs.length]] || '';
      var card = document.createElement('div');
      card.className = 'mode-row-card comic-row-v3 chal-row art-row-card';
      card.style.backgroundImage = 'linear-gradient(92deg, rgba(14,7,5,0.46) 0%, rgba(18,10,7,0.88) 46%, rgba(10,6,5,0.92) 100%), url(' + bgUrl + ')';
      card.innerHTML =
        '<div class="art-row-tile" style="border-color:#ff7a24"><img src="' + artUrl + '" alt=""></div>' +
        '<div class="mrc-info">' +
          '<div class="mrc-title">' + ch.name + '</div>' +
          '<div class="mrc-desc">' + ch.rule + '</div>' +
          '<div class="mrc-rew">' +
            '<span class="rew-chip gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + ch.rewardGold + '</span>' +
            '<span class="rew-chip cyan">' + FCL.ICONS.get('seals', 'ico-xs') + ' +' + ch.rewardSeals + '</span>' +
            (shCfg ? ('<span class="rew-chip pink">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + shCfg.name + ' ×' + ch.shardQty + '</span>') : '') +
          '</div>' +
        '</div>' +
        '<button type="button" class="cbtn is-art-gold-cta mrc-act-btn mode-go-art"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">НАЧАТЬ</span></button>';
      card.querySelector('button').addEventListener('click', function() {
        self.openSquadPicker({
          mode: 'challenge', title: ch.name, bg: ch.bg, waves: ch.waves, scale: ch.scale,
          allowedCls: ch.allowedCls || null, noHeal: Boolean(ch.noHeal), comboBoost: ch.comboBoost || null,
          rewardGold: ch.rewardGold, rewardSparks: ch.rewardSparks, rewardSeals: ch.rewardSeals,
          rewardMats: ['core','rune','essence'], shardHero: ch.shardHero, shardQty: ch.shardQty
        });
      });
      root.appendChild(card);
    });
  },

  renderTower() {
    var vTw = document.getElementById('view-tower');
    if (vTw) {
      var twBg = FCL.CONFIG.ASSETS.ui_bg_tower || FCL.CONFIG.ASSETS.ui_poster_tower || FCL.CONFIG.ASSETS.bg_void;
      vTw.style.backgroundImage = 'linear-gradient(180deg, rgba(9,7,12,0.28) 0%, rgba(10,6,8,0.46) 55%, rgba(9,6,10,0.70) 100%), url(' + twBg + ')';
    }
    var m = FCL.STATE.meta;
    var totalF = FCL.CONFIG.TOWER_FLOORS.length;
    var curF = Math.min(totalF, m.towerFloor || 1);
    var bestF = m.towerBest || 0;
    var fCfg = FCL.CONFIG.TOWER_FLOORS[curF - 1] || FCL.CONFIG.TOWER_FLOORS[0];
    var allCleared = bestF >= totalF;
    var isMythic = Boolean(fCfg.mythic || fCfg.floor > 15);
    var mutObj = (fCfg.mutator && FCL.CONFIG.TOWER_MUTATORS) ? FCL.CONFIG.TOWER_MUTATORS[fCfg.mutator] : null;
    var self = this;

    document.getElementById('tower-head-info').innerHTML =
      '<span class="ar-pill">' + FCL.ICONS.get('colossus_seal', 'ico-xs') + ' ЭТАЖ: ' + curF + ' / ' + totalF + '</span>' +
      '<span class="ar-pill gold">' + FCL.ICONS.get('star', 'ico-xs') + ' РЕКОРД: ' + bestF + '</span>' +
      '<span class="ar-pill ' + (isMythic ? 'mythic' : '') + '">' + FCL.ICONS.get(isMythic ? 'anvil' : 'shield', 'ico-xs') + (isMythic ? ' ЯРУС II • МИФИЧЕСКИЙ' : ' ЯРУС I • БАШНЯ') + '</span>';

    var root = document.getElementById('tower-body');
    var lastWave = fCfg.waves[fCfg.waves.length - 1] || ['goblin'];
    var foeImgs = lastWave.map(function(eid) {
      var e = FCL.CONFIG.ENEMIES[eid];
      return '<div class="tw-foe"><img src="' + FCL.CONFIG.ASSETS[e.asset] + '" alt=""><span>' + e.name + '</span></div>';
    }).join('');

    var shCfg = fCfg.shardHero ? FCL.STATE.getHeroCfg(fCfg.shardHero) : null;
    var mileList = isMythic ? [20, 25, 30] : [5, 10, 15];
    var milesHtml = mileList.map(function(mf) {
      var mc = FCL.CONFIG.TOWER_FLOORS[mf - 1];
      var mh = FCL.STATE.getHeroCfg(mc.shardHero);
      var done = bestF >= mf;
      var mhSrc = (FCL.STATE && FCL.STATE.getPortraitSrc) ? FCL.STATE.getPortraitSrc(mh.asset) : FCL.CONFIG.ASSETS[mh.asset];
      var isMhp = Boolean(mhSrc && mhSrc.indexOf('/portraits/') !== -1);
      return '<div class="tw-mile is-forged-mile' + (done ? ' done' : '') + '">' +
        '<span class="twm-fl">ЭТ.' + mf + '</span>' +
        '<div class="twm-ped"><img class="' + (isMhp ? 'is-port' : '') + '" src="' + mhSrc + '" alt=""></div>' +
        '<span class="twm-tx">' + (done ? '✓ ВЗЯТО' : ('×' + mc.shardQty)) + '</span>' +
      '</div>';
    }).join('');

    var sqIds = (m.squad && m.squad.length) ? m.squad : FCL.STATE.autoPickSquad();
    var myPwr = FCL.STATE.calcSquadPower ? FCL.STATE.calcSquadPower(sqIds) : 0;
    var foeSum = FCL.STATE.calcMatchEnemySummary ? FCL.STATE.calcMatchEnemySummary({ waves: fCfg.waves, scale: fCfg.scale, mutator: fCfg.mutator || null, towerFloor: fCfg.floor }) : null;
    var recPwr = (foeSum && foeSum.enemyPower) ? foeSum.enemyPower : Math.round(950 * (fCfg.scale || 1));
    var pwrRatio = recPwr > 0 ? (myPwr / recPwr) : 1.0;
    var pwrCls = pwrRatio >= 1.05 ? 'ok' : (pwrRatio >= 0.82 ? 'warn' : 'hard');
    var pwrLbl = pwrRatio >= 1.05 ? 'ВЫ СИЛЬНЕЕ' : (pwrRatio >= 0.82 ? 'РАВНЫЙ БОЙ' : 'ОПАСНО');
    var totalFoes = fCfg.waves.reduce(function(acc, w) { return acc + w.length; }, 0);
    var nextMile = mileList.find(function(mf) { return bestF < mf; }) || mileList[mileList.length - 1];
    var milePct = Math.min(100, Math.round((Math.min(curF - 1, nextMile) / nextMile) * 100));

    var mutHtml = mutObj
      ? ('<div class="tw-mut-pill" style="border-color:' + mutObj.col + '">' +
           FCL.ICONS.get(mutObj.ico, 'ico-sm') +
           '<div><b style="color:' + mutObj.col + '">' + mutObj.name + ':</b> ' + mutObj.short + '</div>' +
         '</div>')
      : ('<div class="tw-mut-pill tw-mut-std">' +
           FCL.ICONS.get('shield', 'ico-sm') +
           '<div><b>ОБЫЧНЫЙ ШТУРМ:</b> Без мутаторов — бейте Комбо и Горном на пути к вехе ЭТ.' + nextMile + '.</div>' +
         '</div>');

    var briefHtml =
      '<div class="tw-brief-grid">' +
        '<div class="tw-stat-box"><span>ВОЛНЫ / ВРАГИ</span><b>' + fCfg.waves.length + ' ' + (fCfg.waves.length === 1 ? 'волна' : (fCfg.waves.length < 5 ? 'волны' : 'волн')) + ' • ' + totalFoes + ' враг.</b></div>' +
        '<div class="tw-stat-box is-' + pwrCls + '"><span>СИЛА ОТРЯДА / ЭТАЖА</span><b>' + myPwr + ' / ' + recPwr + ' • ' + pwrLbl + '</b></div>' +
      '</div>' +
      '<div class="tw-prog-wrap">' +
        '<div class="tw-prog-head"><span>ПРОГРЕСС ДО ВЕХИ ЭТ.' + nextMile + '</span><b>' + Math.min(bestF, nextMile) + ' / ' + nextMile + '</b></div>' +
        '<div class="tw-prog-bar"><i style="width:' + milePct + '%"></i></div>' +
      '</div>';

    root.innerHTML =
      '<div class="tw-card comic-panel-v3' + (isMythic ? ' is-mythic' : '') + '" style="background-image:linear-gradient(90deg,rgba(18,10,6,0.94),rgba(18,10,6,0.62)),url(' + FCL.CONFIG.ASSETS[fCfg.bg] + ')">' +
        FCL.ICONS.inkFrameOverlay() +
        '<div class="tw-left">' +
          '<div class="tw-title">ЭТАЖ ' + fCfg.floor + ' • ' + fCfg.name + (fCfg.isBoss ? ' • БОСС' : '') + '</div>' +
          mutHtml +
          '<div class="mrc-rew">' +
            '<span class="rew-chip gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + fCfg.gold + '</span>' +
            '<span class="rew-chip green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' +' + fCfg.sparks + '</span>' +
            '<span class="rew-chip cyan">' + FCL.ICONS.get('seals', 'ico-xs') + ' +' + fCfg.seals + '</span>' +
            (shCfg ? ('<span class="rew-chip pink">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + shCfg.name + ' ×' + fCfg.shardQty + '</span>') : '') +
          '</div>' +
          briefHtml +
          '<div class="tw-foes-lbl">ФИНАЛЬНАЯ ВОЛНА ЭТАЖА</div>' +
          '<div class="tw-foes-row">' + foeImgs + '</div>' +
        '</div>' +
        '<div class="tw-right">' +
          '<div class="tw-miles-lbl">' + (isMythic ? 'ВЕХИ ПЕРВОГО ГОРНА II' : 'ВЕХИ КОЛОССОВ I') + '</div>' +
          '<div class="tw-miles">' + milesHtml + '</div>' +
          '<button type="button" class="cbtn is-art-gold-cta tw-go-btn tw-go-art' + (fCfg.isBoss ? ' is-boss-go' : '') + '" id="btn-tower-go"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">' +
            (allCleared ? ('ПЕРЕИГРАТЬ ЭТ.' + totalF) : ('ШТУРМ ЭТАЖА ' + fCfg.floor)) +
          '</span></button>' +
        '</div>' +
      '</div>';

    document.getElementById('btn-tower-go').addEventListener('click', function() {
      self.openSquadPicker({
        mode: 'tower', title: 'БАШНЯ • ЭТАЖ ' + fCfg.floor, bg: fCfg.bg, waves: fCfg.waves, scale: fCfg.scale,
        mutator: fCfg.mutator || null,
        towerFloor: fCfg.floor, rewardGold: fCfg.gold, rewardSparks: fCfg.sparks, rewardSeals: fCfg.seals,
        rewardMats: fCfg.isBoss ? ['core','rune','essence'] : ['ingot','ember','frost'],
        shardHero: (!allCleared && fCfg.shardHero) ? fCfg.shardHero : null,
        shardQty: (!allCleared && fCfg.shardQty) ? fCfg.shardQty : 0
      });
    });
  },

  renderAdventures() {
    var root = document.getElementById('adventures-list');
    root.innerHTML = '';
    var self = this;
    var cleared = FCL.STATE.meta.adventuresCleared || {};
    var bgMap = { adv_meteor: 'bg_lava', adv_frost: 'bg_cryo', adv_forge: 'ui_bg_daily', adv_bossrush: 'bg_dragon', adv_astral: 'ui_bg_rift' };
    var artMap = { adv_meteor: 'hero_goblin', adv_frost: 'boss_cryo', adv_forge: 'boss_prime', adv_bossrush: 'boss_dragon', adv_astral: 'hero_vector' };
    var colMap = { adv_meteor: '#ff6a1c', adv_frost: '#4ce8ff', adv_forge: '#ffd826', adv_bossrush: '#e040ff', adv_astral: '#38e8ff' };
    root.className = 'mode-list-wrap adv-art-grid';
    FCL.CONFIG.ADVENTURES.forEach(function(adv) {
      var hCfg = FCL.STATE.getHeroCfg(adv.shardHero);
      var isDone = Boolean(cleared[adv.id]);
      var acc = colMap[adv.id] || '#ffd826';
      var bgUrl = FCL.CONFIG.ASSETS[bgMap[adv.id] || adv.bg || 'bg_lava'] || '';
      var portUrl = FCL.CONFIG.ASSETS[artMap[adv.id] || 'boss_lava'] || '';
      var card = document.createElement('div');
      card.className = 'mode-row-card comic-row-v3 art-banner-card' + (isDone ? ' q-ready' : '');
      card.style.setProperty('--row-accent', acc);
      card.style.backgroundImage = 'linear-gradient(95deg, rgba(12,7,5,0.46) 0%, rgba(14,8,6,0.86) 48%, rgba(10,6,4,0.94) 100%), url(' + bgUrl + ')';
      card.innerHTML =
        '<div class="art-row-port" style="--tile-glow:' + acc + '"><img src="' + portUrl + '" alt=""></div>' +
        '<div class="mrc-info">' +
          '<div class="mrc-title">' + adv.name + (isDone ? ' <span class="adv-done-tag">✓ ПРОЙДЕНО</span>' : '') + '</div>' +
          '<div class="mrc-desc">' + adv.mutatorTxt + '</div>' +
          '<div class="mrc-rew">' +
            '<span class="rew-chip gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' ' + adv.gold + '</span>' +
            '<span class="rew-chip green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' ' + adv.sparks + '</span>' +
            '<span class="rew-chip cyan">' + FCL.ICONS.get('seals', 'ico-xs') + ' ' + adv.seals + '</span>' +
            '<span class="rew-chip pink">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + hCfg.name + ' ×' + adv.shardQty + '</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="cbtn is-art-gold-cta mrc-act-btn mode-go-art"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">В ПОХОД</span></button>';
      card.querySelector('button').addEventListener('click', function() {
        self.openSquadPicker({
          mode: 'adventure', advId: adv.id, title: adv.name, bg: adv.bg,
          waves: adv.waves, scale: adv.scale, mutator: adv.mutator,
          rewardGold: adv.gold, rewardSparks: adv.sparks, rewardSeals: adv.seals,
          rewardMats: adv.mats, shardHero: adv.shardHero, shardQty: adv.shardQty
        });
      });
      root.appendChild(card);
    });
  }
});
