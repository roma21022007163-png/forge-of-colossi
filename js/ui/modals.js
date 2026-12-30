// === js/ui/modals.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
  // ===== MODALS: FIND MATERIAL/SHARD, SQUAD PICKER, FORGE BLESSING, RESULTS =====
  openFindModal(kind, id, title) {
    var sources = kind === 'mat' ? FCL.STATE.findSourcesForMaterial(id) : FCL.STATE.findSourcesForShard(id);
    var modal = document.getElementById('find-modal');
    document.getElementById('fm-title').textContent = 'ГДЕ НАЙТИ: ' + title;
    var body = document.getElementById('fm-list');
    var self = this;
    body.innerHTML = '';
    if (!sources.length) {
      body.innerHTML = '<div class="fm-empty">Добывается в Арене, Испытаниях и Кузне (Магазин)!</div>';
    } else {
      sources.forEach(function(s) {
        var row = document.createElement('div');
        row.className = 'fm-row';
        if (s.isArenaWager) {
          row.innerHTML =
            '<div class="fm-info"><b>' + s.title + '</b><br>' + s.sub + '</div>' +
            '<button type="button" class="cbtn cbtn-gold">НА АРЕНУ →</button>';
          row.querySelector('button').addEventListener('click', function() {
            modal.classList.remove('open');
            self.go('arena');
          });
        } else {
          row.innerHTML =
            '<div class="fm-info"><b>Глава ' + (s.chIdx + 1) + ' • Эпизод ' + s.epNum + '</b> (' + (s.hard ? 'СЛОЖНЫЙ' : 'НОРМАЛЬНЫЙ') + ')<br>' + s.epName + '</div>' +
            '<button type="button" class="cbtn ' + (s.unlocked ? 'cbtn-lime' : 'cbtn-purple') + '"' + (s.unlocked ? '' : ' disabled') + '>' + (s.unlocked ? 'ПЕРЕЙТИ →' : (FCL.ICONS.get('lock', 'ico-xs') + ' ЗАКРЫТО')) + '</button>';
          row.querySelector('button').addEventListener('click', function() {
            if (!s.unlocked) return;
            modal.classList.remove('open');
            self.curChIdx = s.chIdx;
            self.curEpIdx = s.epIdx;
            self.curHard = s.hard;
            self.go('episodes');
          });
        }
        body.appendChild(row);
      });
    }
    modal.classList.add('open');
  },

  cardsFilterCat: 'all',

  _cardsCloseCb: null,

  _clearPackTimers() {
    if (this._packBurstTimers && this._packBurstTimers.length) {
      this._packBurstTimers.forEach(function(tid) { clearTimeout(tid); });
    }
    this._packBurstTimers = [];
    if (this._packFlipTimers && this._packFlipTimers.length) {
      this._packFlipTimers.forEach(function(tid) { clearTimeout(tid); });
    }
    this._packFlipTimers = [];
    if (this._packUnlockTimer) { clearTimeout(this._packUnlockTimer); this._packUnlockTimer = null; }
    if (this.stopPackFx) this.stopPackFx();
  },

  // Stage 7.4: 60 FPS Zero-Leak Gacha Pack Canvas Show (light pillars, rarity bursts, 0 shadowBlur, 0 ctx.filter!)
  startPackFx() {
    var cvs = document.getElementById('pack-fx-canvas');
    var modal = document.getElementById('pack-modal');
    if (!cvs || !modal) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    if (!this._packFxParts) this._packFxParts = [];
    if (!this._packFxBeams) this._packFxBeams = [];
    if (!this._packFxRings) this._packFxRings = [];
    if (this._packFxRaf) return;
    var self = this;
    var lastTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var step = function(nowTs) {
      if (!modal.classList.contains('open')) {
        self.stopPackFx();
        return;
      }
      if (typeof document !== 'undefined' && document.hidden) {
        lastTs = nowTs;
        self._packFxRaf = requestAnimationFrame(step);
        return;
      }
      var dt = Math.min(0.05, Math.max(0.004, (nowTs - lastTs) / 1000));
      lastTs = nowTs;
      var card = cvs.parentNode;
      var cw = (card && card.clientWidth) ? card.clientWidth : 640;
      var ch = (card && card.clientHeight) ? card.clientHeight : 340;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var tw = Math.round(cw * dpr), th = Math.round(ch * dpr);
      if (cvs.width !== tw || cvs.height !== th) {
        cvs.width = tw;
        cvs.height = th;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      var beams = self._packFxBeams || [];
      var rings = self._packFxRings || [];
      var parts = self._packFxParts || [];

      // 1. Vertical rarity light pillars (additive radial/linear sweeps, 0 shadowBlur!)
      for (var bi = beams.length - 1; bi >= 0; bi--) {
        var bm = beams[bi];
        bm.life -= dt;
        if (bm.life <= 0) { beams.splice(bi, 1); continue; }
        var bp = 1 - bm.life / Math.max(0.01, bm.max);
        var bAlpha = (bp < 0.14 ? (bp / 0.14) : (1 - (bp - 0.14) / 0.86)) * bm.alpha;
        var bw = bm.w * (0.72 + bp * 0.65);
        var bx = bm.x * cw;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, bAlpha);
        var gB = ctx.createLinearGradient(bx - bw * 0.5, 0, bx + bw * 0.5, 0);
        gB.addColorStop(0, 'rgba(0,0,0,0)');
        gB.addColorStop(0.30, bm.col);
        gB.addColorStop(0.50, '#fffbe8');
        gB.addColorStop(0.70, bm.col2 || bm.col);
        gB.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gB;
        ctx.fillRect(bx - bw * 0.5, 0, bw, ch);
        ctx.restore();
      }

      // 2. Expanding shockwave rings
      for (var ri = rings.length - 1; ri >= 0; ri--) {
        var rg = rings[ri];
        rg.life -= dt;
        if (rg.life <= 0) { rings.splice(ri, 1); continue; }
        var rp = 1 - rg.life / Math.max(0.01, rg.max);
        var rad = rg.r0 + (rg.r1 - rg.r0) * (1 - Math.pow(1 - rp, 2.2));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, (1 - rp) * 0.88);
        ctx.strokeStyle = rg.col;
        ctx.lineWidth = Math.max(1.2, (1 - rp) * rg.lw);
        ctx.beginPath();
        ctx.arc(rg.x * cw, rg.y * ch, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Spark / shard particle burst pool (capped <= 72)
      for (var pi = parts.length - 1; pi >= 0; pi--) {
        var pt = parts[pi];
        pt.life -= dt;
        if (pt.life <= 0) { parts.splice(pi, 1); continue; }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += pt.grav * dt;
        pt.vx *= Math.pow(0.45, dt);
        var pf = Math.max(0, pt.life / Math.max(0.01, pt.max));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = pf * 0.95;
        ctx.fillStyle = pt.col;
        if (pt.diamond) {
          var s = pt.r * (0.65 + pf * 0.55);
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot + (1 - pf) * 4.5);
          ctx.beginPath();
          ctx.moveTo(0, -s * 1.4); ctx.lineTo(s * 0.8, 0);
          ctx.lineTo(0, s * 1.4); ctx.lineTo(-s * 0.8, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(1, pt.r * pf), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      self._packFxRaf = requestAnimationFrame(step);
    };
    this._packFxRaf = requestAnimationFrame(step);
  },

  stopPackFx() {
    if (this._packFxRaf) {
      cancelAnimationFrame(this._packFxRaf);
      this._packFxRaf = null;
    }
    this._packFxParts = [];
    this._packFxBeams = [];
    this._packFxRings = [];
    var cvs = document.getElementById('pack-fx-canvas');
    if (cvs && cvs.getContext) {
      try { cvs.getContext('2d').clearRect(0, 0, cvs.width, cvs.height); } catch (e) {}
    }
  },

  spawnPackFxBurst(xNorm, yNorm, rar, isChestBurst) {
    this.startPackFx();
    var cvs = document.getElementById('pack-fx-canvas');
    var card = cvs && cvs.parentNode;
    var cw = (card && card.clientWidth) ? card.clientWidth : 640;
    var ch = (card && card.clientHeight) ? card.clientHeight : 340;
    var xn = (typeof xNorm === 'number' && isFinite(xNorm)) ? Math.max(0.06, Math.min(0.94, xNorm)) : 0.5;
    var yn = (typeof yNorm === 'number' && isFinite(yNorm)) ? Math.max(0.10, Math.min(0.90, yNorm)) : 0.5;
    var px = xn * cw, py = yn * ch;
    var isMythic = (rar === 'mythic');
    var isLeg = (rar === 'legendary');
    var isEpic = (rar === 'epic');
    var colA = isMythic ? '#4cf4ff' : (isLeg ? '#ffd84a' : (isEpic ? '#c45cff' : '#5eeeff'));
    var colB = isMythic ? '#ff385c' : (isLeg ? '#ff9436' : (isEpic ? '#e89cff' : '#ffe08a'));

    if (!this._packFxBeams) this._packFxBeams = [];
    if (!this._packFxRings) this._packFxRings = [];
    if (!this._packFxParts) this._packFxParts = [];

    if (isChestBurst || isLeg || isMythic) {
      if (this._packFxBeams.length >= 6) this._packFxBeams.shift();
      this._packFxBeams.push({
        x: xn,
        w: isChestBurst ? (isMythic ? 170 : 128) : (isMythic ? 115 : 82),
        col: colA, col2: colB,
        alpha: isMythic ? 0.68 : (isLeg || isChestBurst ? 0.54 : 0.36),
        life: isMythic ? 1.18 : (isChestBurst ? 0.85 : 0.78),
        max: isMythic ? 1.18 : (isChestBurst ? 0.85 : 0.78)
      });
    }

    var ringCnt = isMythic ? 3 : ((isLeg || isChestBurst) ? 2 : (isEpic ? 1 : 0));
    for (var ri = 0; ri < ringCnt; ri++) {
      if (this._packFxRings.length >= 6) this._packFxRings.shift();
      this._packFxRings.push({
        x: xn, y: yn,
        r0: 10 + ri * 14,
        r1: (isChestBurst ? 165 : 95) + ri * 38,
        lw: isMythic ? 4.2 : 3.2,
        col: (ri % 2 === 0) ? colA : colB,
        life: 0.42 + ri * 0.14,
        max: 0.42 + ri * 0.14
      });
    }

    var cnt = isChestBurst ? (isMythic ? 42 : 30) : (isMythic ? 34 : (isLeg ? 24 : (isEpic ? 16 : 10)));
    for (var i = 0; i < cnt; i++) {
      if (this._packFxParts.length >= 72) this._packFxParts.shift();
      var ang = Math.random() * Math.PI * 2;
      var spd = (isChestBurst ? 130 : 85) + Math.random() * (isMythic || isLeg ? 190 : 120);
      var lf = 0.45 + Math.random() * 0.45;
      this._packFxParts.push({
        x: px + (Math.random() - 0.5) * 18,
        y: py + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (isLeg || isMythic ? 65 : 35),
        grav: isMythic ? 140 : 240,
        r: (isMythic || isLeg ? 3.2 : 2.3) + Math.random() * 2.4,
        rot: Math.random() * Math.PI,
        diamond: (isMythic || isLeg || i % 3 === 0),
        col: (i % 3 === 0) ? '#fff6d8' : ((i % 2 === 0) ? colA : colB),
        life: lf,
        max: lf
      });
    }
  },

  openPackModal(autoPackType, onCloseCb) {
    this._clearPackTimers();
    this._packFlipLockUntil = 0;
    this._packCloseCb = onCloseCb || null;
    this._lastPackResult = null;
    this._packRevealed = [];
    this._packOpening = false;
    var modal = document.getElementById('pack-modal');
    if (modal) {
      var pc = modal.querySelector('.pack-modal-card');
      if (pc) {
        pc.classList.remove('is-vault-rumble', 'is-vault-burst', 'is-vault-open');
        if (FCL.CONFIG.ASSETS.ui_pack_vault) {
          pc.style.backgroundImage = 'linear-gradient(180deg, rgba(12,6,4,0.12) 0%, rgba(12,6,4,0.28) 48%, rgba(10,5,4,0.76) 100%), url(' + FCL.CONFIG.ASSETS.ui_pack_vault + ')';
        }
      }
      if (FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS.ui_pack_vault_open && !this._packVaultPreloaded) {
        this._packVaultPreloaded = true;
        var pvImg = new Image();
        pvImg.src = FCL.CONFIG.ASSETS.ui_pack_vault_open;
      }
      modal.classList.add('open');
    }
    if (autoPackType) {
      this._triggerPackChestOpen(autoPackType);
    } else {
      this.renderPackModal();
    }
  },

  _triggerPackChestOpen(packType, skipStrike) {
    if (this._packOpening) return;
    var isGrandReq = (packType === 'grand' || packType === 5);
    var costNeed = isGrandReq ? 1200 : 500;
    if ((FCL.STATE.meta.gold || 0) < costNeed) {
      this.showToast('Нужно ' + costNeed + ' золота!', '#ff6b80');
      this.renderPackModal();
      return;
    }
    var self = this;
    if (isGrandReq && !skipStrike && this.openForgeStrikeModal) {
      var A0 = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
      this.openForgeStrikeModal({
        kind: 'chest',
        kicker: 'ВСКРЫТИЕ СУНДУКА • ТАЙМИНГ',
        title: 'КОРОЛЕВСКИЙ СУНДУК ×5',
        art: A0.ui_chest_grand || A0.ui_card_art_soul_chalice || '',
        col: '#ffd84a',
        bonusTxt: 'ИДЕАЛЬНЫЙ УДАР → ВОЗВРАТ ДАНИ +250 ЗОЛОТА!',
        perfectSub: 'ВОЗВРАТ ДАНИ +250 ЗОЛОТА!',
        onDone: function(isPerfect) {
          self._executePackChestOpen('grand', isPerfect);
        }
      });
      return;
    }
    this._executePackChestOpen(packType, false);
  },

  _executePackChestOpen(packType, isMasterStrike) {
    if (this._packOpening) return;
    var res = FCL.STATE.drawImperialPack(packType);
    if (!res || !res.ok) {
      if (res && res.msg) this.showToast(res.msg, '#ff6b80');
      this.renderPackModal();
      return;
    }
    var self = this;
    var isGrand = (res.packType === 'grand');
    res.masterStrike = Boolean(isMasterStrike && isGrand);
    if (res.masterStrike) {
      FCL.STATE.meta.gold = (FCL.STATE.meta.gold || 0) + 250;
      res.cashbackGold = 250;
      FCL.STATE.save();
    }
    this._packOpening = true;
    this._lastPackResult = res;
    this._packRevealed = res.items.map(function() { return false; });
    this.syncTopBar();
    if (FCL.AUDIO && FCL.AUDIO.chestFanfare) FCL.AUDIO.chestFanfare(isGrand ? 3 : 2);
    else if (FCL.AUDIO && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);

    // Phase 5 (v11.5): Animated Chest Shake & Burst Theater before dealing face-down cards
    var stageEl = document.getElementById('pkm-cards');
    var subEl = document.getElementById('pkm-sub');
    if (subEl) subEl.textContent = res.mythicTriggered ? '✦ ПРИЗМАТИЧЕСКИЙ ЗОВ! ПРОБУЖДЕНИЕ МИФИКА... ✦' : (isGrand ? 'ВСКРЫВАЕМ КОРОЛЕВСКИЙ СУНДУК...' : 'ВСКРЫВАЕМ КОВАНЫЙ СУНДУК...');
    var A = FCL.CONFIG.ASSETS || {};
    var chestSrc = isGrand ? (A.ui_chest_grand || A.ui_card_art_soul_chalice) : (A.ui_chest_small || A.ui_card_art_hammer);
    var chestOpenSrc = isGrand ? (A.ui_chest_grand_open || chestSrc) : (A.ui_chest_small_open || chestSrc);
    var modalEl = document.getElementById('pack-modal');
    var packCardEl = modalEl ? modalEl.querySelector('.pack-modal-card') : null;
    if (packCardEl) {
      packCardEl.classList.remove('is-vault-open', 'is-vault-burst');
      packCardEl.classList.add('is-vault-rumble');
      if (A.ui_pack_vault) {
        packCardEl.style.backgroundImage = 'linear-gradient(180deg, rgba(12,6,4,0.12) 0%, rgba(12,6,4,0.28) 48%, rgba(10,5,4,0.76) 100%), url(' + A.ui_pack_vault + ')';
      }
    }
    if (stageEl) {
      stageEl.innerHTML =
        '<div class="pkm-chest-burst is-pre-open ' + (isGrand ? 'is-grand' : 'is-small') + (res.mythicTriggered ? ' is-mythic-burst' : '') + '" id="pkm-burst-box">' +
          '<div class="pkm-burst-beams" aria-hidden="true"></div>' +
          '<div class="pkm-burst-rays"></div>' +
          '<div class="pkm-burst-sheet" aria-hidden="true"></div>' +
          '<img class="pkm-burst-img" id="pkm-burst-img" src="' + chestSrc + '" alt="">' +
        '</div>';
    }
    this._clearPackTimers();
    this._packBurstTimers.push(setTimeout(function() {
      var bImg = document.getElementById('pkm-burst-img');
      var bBox = document.getElementById('pkm-burst-box');
      if (bImg) bImg.src = chestOpenSrc;
      if (bBox) {
        bBox.classList.remove('is-pre-open');
        bBox.classList.add('is-burst-open');
      }
      if (packCardEl) {
        packCardEl.classList.remove('is-vault-rumble');
        packCardEl.classList.add('is-vault-open', 'is-vault-burst');
        if (A.ui_pack_vault_open) {
          packCardEl.style.backgroundImage = 'linear-gradient(180deg, rgba(18,9,4,0.06) 0%, rgba(14,7,4,0.22) 48%, rgba(10,5,4,0.74) 100%), url(' + A.ui_pack_vault_open + ')';
        }
      }
      if (self.spawnPackFxBurst) self.spawnPackFxBurst(0.5, 0.48, res.mythicTriggered ? 'mythic' : (isGrand ? 'legendary' : 'epic'), true);
      if (res.mythicTriggered && FCL.AUDIO && FCL.AUDIO.mythicPullChime) FCL.AUDIO.mythicPullChime();
      if (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.stats) FCL.STATE.meta.stats.packsOpened = (FCL.STATE.meta.stats.packsOpened || 0) + 1;
      if (FCL.MENTOR && FCL.MENTOR.react) FCL.MENTOR.react('pack');
      else if (FCL.AUDIO && FCL.AUDIO.chestReveal) FCL.AUDIO.chestReveal(isGrand ? 3 : 2);
    }, 360));
    this._packBurstTimers.push(setTimeout(function() {
      if (packCardEl) packCardEl.classList.remove('is-vault-burst');
      self._packOpening = false;
      self.renderPackModal();
      if (self._packCloseCb) self._packCloseCb();
    }, 820));
  },

  isPackOkLocked() {
    var nowTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    return Boolean(this._packOpening || (this._packFlipLockUntil && nowTs < this._packFlipLockUntil));
  },

  _syncPackOkLabel() {
    var bOk = document.getElementById('btn-pkm-ok');
    var foot = document.querySelector('#pack-modal .pkm-foot');
    var hasResult = Boolean(this._lastPackResult && this._lastPackResult.items && this._lastPackResult.items.length);
    if (foot) foot.classList.toggle('is-chest-select', !hasResult);
    if (!bOk) return;
    bOk.classList.toggle('hidden', !hasResult);
    var hasHidden = Boolean(hasResult && this._packRevealed && this._packRevealed.some(function(v) { return !v; }));
    var locked = this.isPackOkLocked();
    bOk.disabled = locked;
    bOk.textContent = hasHidden ? 'ОТКРЫТЬ ВСЕ' : (locked ? 'ОТКРЫВАЕМ...' : 'ЗАБРАТЬ');
  },

  revealAllPackCards() {
    if (!this._lastPackResult || !this._packRevealed) return false;
    var pending = [];
    for (var i = 0; i < this._packRevealed.length; i++) {
      if (!this._packRevealed[i]) pending.push(i);
    }
    if (!pending.length) return false;
    var self = this;
    var lockMs = Math.max(680, (pending.length - 1) * 120 + 520);
    var nowTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    this._packFlipLockUntil = nowTs + lockMs;
    this._syncPackOkLabel();
    if (!this._packFlipTimers) this._packFlipTimers = [];
    pending.forEach(function(idx, order) {
      self._packFlipTimers.push(setTimeout(function() {
        self.flipPackCard(idx);
      }, order * 120));
    });
    if (this._packUnlockTimer) clearTimeout(this._packUnlockTimer);
    this._packUnlockTimer = setTimeout(function() {
      self._packUnlockTimer = null;
      self._packFlipLockUntil = 0;
      self._syncPackOkLabel();
    }, lockMs + 20);
    return true;
  },

  flipPackCard(idx) {
    if (!this._lastPackResult || !this._lastPackResult.items || !this._lastPackResult.items[idx]) return;
    if (this._packRevealed && this._packRevealed[idx]) return;
    if (!this._packRevealed) this._packRevealed = [];
    this._packRevealed[idx] = true;
    var it = this._lastPackResult.items[idx];
    var node = document.querySelector('#pkm-cards .pkm-flip-wrap[data-pkidx="' + idx + '"]');
    if (node) {
      node.classList.add('is-flipped');
      if (this.spawnPackFxBurst) {
        var fxXn = 0.5, fxYn = 0.52;
        try {
          var pCard = document.querySelector('#pack-modal .pack-modal-card');
          if (pCard && node.getBoundingClientRect) {
            var pr = pCard.getBoundingClientRect();
            var nr = node.getBoundingClientRect();
            if (pr.width > 10 && pr.height > 10) {
              fxXn = (nr.left + nr.width * 0.5 - pr.left) / pr.width;
              fxYn = (nr.top + nr.height * 0.5 - pr.top) / pr.height;
            }
          }
        } catch (eR) {}
        this.spawnPackFxBurst(fxXn, fxYn, it.rar || 'rare', false);
      }
    }
    if (FCL.AUDIO) {
      if (it.rar === 'mythic' && FCL.AUDIO.mythicPullChime) FCL.AUDIO.mythicPullChime();
      else if (it.rar === 'legendary' && FCL.AUDIO.chestReveal) FCL.AUDIO.chestReveal('legendary');
      else if (FCL.AUDIO.coin) FCL.AUDIO.coin();
      else FCL.AUDIO.click();
    }
    if (it.rar === 'mythic' && it.heroId && it.unlockedNow && !it._revealShown) {
      it._revealShown = true;
      var selfRev = this;
      var mHeroId = it.heroId;
      if (!this._packFlipTimers) this._packFlipTimers = [];
      this._packFlipTimers.push(setTimeout(function() {
        if (selfRev.openHeroReveal) selfRev.openHeroReveal(mHeroId, 'unlock', null);
      }, 620));
    }
    var allNowShown = Boolean(this._packRevealed.length && this._packRevealed.every(function(v) { return Boolean(v); }));
    if (allNowShown) {
      var nowF = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (!this._packFlipLockUntil || nowF + 680 > this._packFlipLockUntil) {
        this._packFlipLockUntil = nowF + 680;
        var selfLk = this;
        if (this._packUnlockTimer) clearTimeout(this._packUnlockTimer);
        this._packUnlockTimer = setTimeout(function() {
          selfLk._packUnlockTimer = null;
          selfLk._packFlipLockUntil = 0;
          selfLk._syncPackOkLabel();
        }, 700);
      }
    }
    this._syncPackOkLabel();
  },

  renderPackModal() {
    var self = this;
    var m = FCL.STATE.meta;
    var lr = FCL.STATE.getLuckRates();
    var A = FCL.CONFIG.ASSETS || {};
    var luckEl = document.getElementById('pkm-luck-pill');
    if (luckEl) {
      luckEl.innerHTML = FCL.ICONS.get('star', 'ico-xs') + ' УДАЧА <b>' + lr.luck + '</b> • ГАРАНТ <b>' + (m.packPity || 0) + '/10</b> • <span class="pkm-pity-myth">ПРИЗМА <b>' + (m.mythicPity || 0) + '/40</b></span> • ' + FCL.ICONS.get('star_essence', 'ico-xs') + ' <b>' + (m.starEssence || 0) + '</b>';
    }
    var subEl = document.getElementById('pkm-sub');
    var stageEl = document.getElementById('pkm-cards');
    var res = this._lastPackResult;
    if (stageEl) {
      if (!res || !res.items || !res.items.length) {
        if (subEl) subEl.textContent = 'Выбери сундук хранилища: Герои, Чертежи Цитадели, Колода и Ядра.';
        var smArt = A.ui_chest_small || A.ui_card_art_hammer;
        var grArt = A.ui_chest_grand || A.ui_card_art_soul_chalice;
        stageEl.innerHTML =
          '<div class="pkm-chests">' +
            '<button type="button" class="pkm-chest-card is-small" id="btn-pkm-chest-small"' + (m.gold < 500 ? ' disabled' : '') + '>' +
              '<div class="pkm-ch-glow"></div>' +
              '<div class="pkm-ch-rays" aria-hidden="true"></div>' +
              '<img class="pkm-ch-img" src="' + smArt + '" alt="">' +
              '<div class="pkm-ch-meta">' +
                '<span class="pkm-ch-tag">СУНДУК ×3</span>' +
                '<b>Кованый Сундук</b>' +
                '<span>Герой + Карта Колоды + Ресурсы Кузни</span>' +
                '<span class="pkm-ch-cta">' + FCL.ICONS.get('gold', 'ico-xs') + ' ОТКРЫТЬ • 500</span>' +
              '</div>' +
            '</button>' +
            '<button type="button" class="pkm-chest-card is-grand" id="btn-pkm-chest-grand"' + (m.gold < 1200 ? ' disabled' : '') + '>' +
              '<div class="pkm-ch-glow"></div>' +
              '<div class="pkm-ch-rays is-grand-rays" aria-hidden="true"></div>' +
              '<span class="pkm-ch-hot">ЛЕГЕНДА +' + (lr.legPct + 10) + '%</span>' +
              '<img class="pkm-ch-img" src="' + grArt + '" alt="">' +
              '<div class="pkm-ch-meta">' +
                '<span class="pkm-ch-tag is-gold">ВЕЛИКИЙ ×5</span>' +
                '<b>Королевский Сундук</b>' +
                '<span>Колоссы, <b>ПРИЗМА-МИФИК</b> и +1 ★ Эсс.</span>' +
                '<span class="pkm-ch-cta is-gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' ОТКРЫТЬ • 1200</span>' +
              '</div>' +
            '</button>' +
          '</div>';
        var chS = document.getElementById('btn-pkm-chest-small');
        var chG = document.getElementById('btn-pkm-chest-grand');
        if (chS) chS.onclick = function() { self._triggerPackChestOpen('small'); };
        if (chG) chG.onclick = function() { self._triggerPackChestOpen('grand'); };
      } else {
        if (subEl) subEl.textContent = (res.mythicTriggered ? '✦ ПРИЗМАТИЧЕСКИЙ ДРОП! ВНУТРИ СКРЫТ СЕКРЕТНЫЙ МИФИК! ✦' : (res.packType === 'grand' ? (res.masterStrike ? '★ ШЕДЕВР ВСКРЫТИЯ! +250 ЗОЛОТА • +1 ★ ЗВ. ЭССЕНЦИЯ!' : 'КОРОЛЕВСКИЙ СУНДУК (×5) • +1 ★ ЗВ. ЭССЕНЦИЯ!') : 'КОВАНЫЙ СУНДУК (×3)')) + ' — тапни по рубашке карты!';
        var backImg = A.ui_card_back || '';
        stageEl.innerHTML = res.items.map(function(it, idx) {
          var rc = FCL.CONFIG.CARD_RARITIES[it.rar] || FCL.CONFIG.CARD_RARITIES.rare;
          var isFlip = Boolean(self._packRevealed && self._packRevealed[idx]);
          var backStyle = backImg
            ? ('background-image:url(' + backImg + ');border-color:' + rc.col)
            : ('background-image:' + FCL.ICONS.posterBgUri(rc.col, '#140b08', '#ffd84a') + ';border-color:' + rc.col);
          return '<div class="pkm-flip-wrap rar-' + it.rar + (isFlip ? ' is-flipped' : '') + '" data-pkidx="' + idx + '" style="animation-delay:' + (idx * 65) + 'ms">' +
            '<div class="pkm-flip-inner">' +
              '<div class="pkm-face pkm-face-back" style="' + backStyle + '">' +
                (!backImg ? '<div class="pkm-back-emblem">' + FCL.ICONS.get('anvil', 'ico-md') + '</div>' : '') +
                '<span class="pkm-back-rar" style="background:' + rc.col + '">' + rc.name + '</span>' +
                '<span class="pkm-back-tap">ТАП!</span>' +
              '</div>' +
              '<div class="pkm-face pkm-face-front pkm-card rar-' + it.rar + ((it.rar === 'legendary' || it.rar === 'mythic') ? ' has-5star-fx' : '') + '" style="border-color:' + rc.col + '">' +
                ((it.rar === 'legendary' || it.rar === 'mythic') ? '<div class="card-5star-sheet" aria-hidden="true"></div>' : '') +
                '<div class="pkm-art-box" style="background-image:' + FCL.ICONS.posterBgUri(rc.col, '#140b08', '#ffd84a') + '">' +
                  '<img class="' + (it.isHeroSprite ? 'pkm-hero-img' : 'pkm-item-img') + '" src="' + it.art + '" alt="">' +
                  '<span class="pkm-badge" style="background:' + rc.col + '">' + it.badge + '</span>' +
                  (it.isDouble ? '<span class="pkm-dbl">УДАЧА ×2!</span>' : '') +
                '</div>' +
                '<div class="pkm-body"><b>' + it.title + '</b><span>' + it.sub + '</span></div>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('');

        var flips = stageEl.querySelectorAll('.pkm-flip-wrap');
        for (var fi = 0; fi < flips.length; fi++) {
          (function(node) {
            node.addEventListener('click', function() {
              var idx = parseInt(node.getAttribute('data-pkidx'), 10);
              self.flipPackCard(idx);
            });
          })(flips[fi]);
        }
      }
    }

    this._syncPackOkLabel();
    var b3 = document.getElementById('btn-pkm-open3');
    var b5 = document.getElementById('btn-pkm-open5');
    if (b3) {
      b3.innerHTML = FCL.ICONS.get('gold', 'ico-xs') + ' 500 • ПАК ×3';
      b3.disabled = (m.gold < 500);
      b3.onclick = function() { self._triggerPackChestOpen('small'); };
    }
    if (b5) {
      b5.innerHTML = FCL.ICONS.get('gold', 'ico-xs') + ' 1200 • ВЕЛИКИЙ ×5';
      b5.disabled = (m.gold < 1200);
      b5.onclick = function() { self._triggerPackChestOpen('grand'); };
    }
  },

  openCardsModal(onCloseCb) {
    this._cardsCloseCb = onCloseCb || null;
    this.renderCardsModal();
    var modal = document.getElementById('cards-modal');
    if (modal) {
      var cc = modal.querySelector('.cards-modal-card');
      if (cc && FCL.CONFIG.ASSETS.ui_cards_bg) cc.style.backgroundImage = 'linear-gradient(180deg, rgba(14, 8, 6, 0.26) 0%, rgba(12, 7, 5, 0.56) 100%), url(' + FCL.CONFIG.ASSETS.ui_cards_bg + ')';
      modal.classList.add('open');
    }
  },

  renderCardsModal() {
    var self = this;
    var m = FCL.STATE.meta;
    var lr = FCL.STATE.getLuckRates();
    var owned = m.cardsOwned || {};
    var eq = m.cardsEquipped || {};
    var all = FCL.CONFIG.FORGE_CARDS || [];
    var ownedCnt = Object.keys(owned).length;

    var titleEl = document.getElementById('cdm-title');
    if (titleEl) {
      titleEl.innerHTML = FCL.ICONS.get('art_compass', 'ico-sm') + ' КОЛОДА ГОРНА <span class="rm-cnt-pill">' + ownedCnt + '/' + all.length + '</span>';
    }
    var luckEl = document.getElementById('cdm-luck-pill');
    if (luckEl) {
      luckEl.innerHTML = FCL.ICONS.get('star', 'ico-xs') + ' УДАЧА <b>' + lr.luck + '</b> • КРИТ +' + lr.critBonus + '% • ДОБЫЧА +' + lr.lootBonusPct + '%';
    }
    var ratesEl = document.getElementById('cdm-rates');
    if (ratesEl) {
      ratesEl.innerHTML =
        '<span>Шансы от Удачи:</span> ' +
        '<b style="color:#4ce8ff">Редк ' + lr.rarePct + '%</b> • ' +
        '<b style="color:#d978ff">Эпик ' + lr.epicPct + '%</b> • ' +
        '<b style="color:#ffd84a">Легенда ' + lr.legPct + '%</b> • ' +
        '<b style="color:#7dff8a">Шанс ×2: ' + lr.dblPct + '%</b>';
    }

    var slotsEl = document.getElementById('cdm-slots');
    if (slotsEl) {
      slotsEl.innerHTML = (FCL.CONFIG.CARD_CATS || []).map(function(cat) {
        var cid = eq[cat.id];
        var cfg = cid ? FCL.STATE.getCardCfg(cid) : null;
        var st = cid ? owned[cid] : null;
        var rar = cfg ? (FCL.CONFIG.CARD_RARITIES[cfg.rar] || FCL.CONFIG.CARD_RARITIES.rare) : null;
        var sArt = (cfg && cfg.art && FCL.CONFIG.ASSETS[cfg.art]) ? FCL.CONFIG.ASSETS[cfg.art] : '';
        return '<button type="button" class="cdm-slot' + (cfg ? ' is-filled' : '') + '" data-cdcat="' + cat.id + '" style="border-color:' + (rar ? rar.col : cat.col) + '">' +
          '<div class="cdms-ico" style="border-color:' + (rar ? rar.col : cat.col) + '">' +
            (sArt ? '<img class="cdms-art-img" src="' + sArt + '" alt="">' : FCL.ICONS.get(cfg ? cfg.ico : cat.ico, 'ico-sm')) +
          '</div>' +
          '<div class="cdms-txt">' +
            '<span style="color:' + cat.col + '">' + cat.name + '</span>' +
            '<b>' + (cfg ? (cfg.name + ' Ур.' + (st ? st.lv : 1)) : 'Пусто') + '</b>' +
          '</div>' +
        '</button>';
      }).join('');
      var slBtns = slotsEl.querySelectorAll('[data-cdcat]');
      for (var si = 0; si < slBtns.length; si++) {
        (function(sb) {
          sb.addEventListener('click', function() {
            FCL.AUDIO.click();
            self.cardsFilterCat = sb.getAttribute('data-cdcat');
            self.renderCardsModal();
          });
        })(slBtns[si]);
      }
    }

    var tabsEl = document.getElementById('cdm-tabs');
    if (tabsEl) {
      var cats = [{ id: 'all', name: 'ВСЕ' }].concat(FCL.CONFIG.CARD_CATS || []);
      tabsEl.innerHTML = cats.map(function(c) {
        return '<button type="button" class="diff-btn' + (self.cardsFilterCat === c.id ? ' active' : '') + '" data-cdtab="' + c.id + '"><span>' + c.name + '</span></button>';
      }).join('');
      var tBtns = tabsEl.querySelectorAll('[data-cdtab]');
      for (var ti = 0; ti < tBtns.length; ti++) {
        (function(tb) {
          tb.addEventListener('click', function() {
            FCL.AUDIO.click();
            self.cardsFilterCat = tb.getAttribute('data-cdtab');
            self.renderCardsModal();
          });
        })(tBtns[ti]);
      }
    }

    var b1 = document.getElementById('btn-cdm-draw1');
    var b3 = document.getElementById('btn-cdm-draw3');
    if (b1) {
      b1.innerHTML = FCL.ICONS.get('gold', 'ico-xs') + ' 250 • КОВАТЬ ×1';
      b1.disabled = (m.gold < 250);
      b1.onclick = function() {
        var r = FCL.STATE.drawForgeCards(1);
        if (!r.ok) { self.showToast(r.msg, '#ff6b80'); return; }
        if (FCL.AUDIO.resonance) FCL.AUDIO.resonance(0); else FCL.AUDIO.upgrade();
        var d0 = r.drops[0];
        var rc0 = FCL.CONFIG.CARD_RARITIES[d0.cfg.rar] || FCL.CONFIG.CARD_RARITIES.rare;
        self.showToast((d0.isNew ? 'НОВАЯ КАРТА: ' : 'КАРТА: ') + d0.cfg.name + (d0.isDouble ? ' (УДАЧА ×2!)' : ''), rc0.col);
        self.syncTopBar();
        self.renderCardsModal();
        if (self._cardsCloseCb) self._cardsCloseCb();
      };
    }
    if (b3) {
      b3.innerHTML = FCL.ICONS.get('gold', 'ico-xs') + ' 650 • ПАК ×3';
      b3.disabled = (m.gold < 650);
      b3.onclick = function() {
        var r = FCL.STATE.drawForgeCards(3);
        if (!r.ok) { self.showToast(r.msg, '#ff6b80'); return; }
        if (FCL.AUDIO.resonance) FCL.AUDIO.resonance(0); else FCL.AUDIO.upgrade();
        var names = r.drops.map(function(d) { return d.cfg.name + (d.isDouble ? ' ×2' : ''); }).join(', ');
        self.showToast('ПАК ×3: ' + names, '#ffd84a');
        self.syncTopBar();
        self.renderCardsModal();
        if (self._cardsCloseCb) self._cardsCloseCb();
      };
    }

    var gridEl = document.getElementById('cdm-grid');
    if (gridEl) {
      var list = all.filter(function(c) { return self.cardsFilterCat === 'all' || c.cat === self.cardsFilterCat; });
      gridEl.innerHTML = list.map(function(c) {
        var st = owned[c.id];
        var isOw = Boolean(st);
        var isEq = (eq[c.cat] === c.id);
        var rar = FCL.CONFIG.CARD_RARITIES[c.rar] || FCL.CONFIG.CARD_RARITIES.rare;
        var catCfg = (FCL.CONFIG.CARD_CATS || []).find(function(cc) { return cc.id === c.cat; }) || { name: c.cat, col: '#ffd84a' };
        var lv = st ? (st.lv || 1) : 0;
        var qty = st ? (st.qty || 0) : 0;
        var needD = (lv > 0 && lv < 5) ? (rar.dupes[lv] || 2) : 0;
        var gCost = (lv * 160) + (c.rar === 'legendary' ? 200 : (c.rar === 'epic' ? 100 : 0));
        var canUp = isOw && lv < 5 && qty >= needD && m.gold >= gCost;
        var artSrc = (c.art && FCL.CONFIG.ASSETS[c.art]) ? FCL.CONFIG.ASSETS[c.art] : '';
        var starsPips = '';
        if (isOw) {
          for (var sp = 1; sp <= 5; sp++) starsPips += (sp <= lv ? '★' : '☆');
        }
        return '<div class="cdm-card cdm-tcg-v4' + (isOw ? '' : ' is-locked') + (isEq ? ' is-eq' : '') + '" style="border-color:' + (isEq ? '#7dff54' : (isOw ? rar.col : '#524034')) + '">' +
          '<div class="cdmc-art-stage" style="background-image:' + FCL.ICONS.posterBgUri(rar.col, '#140b08', catCfg.col) + '">' +
            (artSrc ? '<img class="cdmc-art-img" src="' + artSrc + '" alt="">' : FCL.ICONS.get(c.ico, 'ico-lg')) +
            '<span class="cdmc-cat-badge" style="border-color:' + catCfg.col + ';color:' + catCfg.col + '">' + catCfg.name + '</span>' +
            '<span class="cdmc-rar-badge" style="background:' + rar.col + '">' + rar.name + '</span>' +
            (isOw ? '<span class="cdmc-lv-stars">' + starsPips + '</span>' : '<span class="cdmc-lock-badge">ЗАКРЫТА</span>') +
          '</div>' +
          '<div class="cdmc-body">' +
            '<div class="cdmc-name">' + c.name + (isOw ? ' <b>Ур.' + lv + '</b>' : '') + '</div>' +
            '<div class="cdmc-desc">' + c.desc + '</div>' +
            '<div class="cdmc-foot">' +
              (isOw
                ? ('<span class="cdmc-dup">' + (lv >= 5 ? 'МАКС' : ('Дубли ' + qty + '/' + needD)) + '</span>' +
                   '<div class="cdmc-acts">' +
                     (lv < 5 ? '<button type="button" class="cbtn cbtn-gold cdmc-btn" data-cdup="' + c.id + '"' + (canUp ? '' : ' disabled') + '>▲' + gCost + '</button>' : '') +
                     '<button type="button" class="cbtn ' + (isEq ? 'cbtn-lime' : 'cbtn-cyan') + ' cdmc-btn" data-cdeq="' + c.id + '"' + (isEq ? ' disabled' : '') + '>' + (isEq ? '✓' : 'НАДЕТЬ') + '</button>' +
                   '</div>')
                : '<span class="cdmc-lock-txt">Бой / Ковка карт</span>') +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      var eqBtns = gridEl.querySelectorAll('[data-cdeq]');
      for (var ei = 0; ei < eqBtns.length; ei++) {
        (function(eb) {
          eb.addEventListener('click', function() {
            var cid = eb.getAttribute('data-cdeq');
            if (FCL.STATE.equipCard(cid)) {
              FCL.AUDIO.click();
              var cc = FCL.STATE.getCardCfg(cid);
              self.showToast('В колоде: ' + (cc ? cc.name : cid), '#7dff54');
              self.renderCardsModal();
              if (self._cardsCloseCb) self._cardsCloseCb();
            }
          });
        })(eqBtns[ei]);
      }
      var upBtns = gridEl.querySelectorAll('[data-cdup]');
      for (var ui = 0; ui < upBtns.length; ui++) {
        (function(ub) {
          ub.addEventListener('click', function() {
            var cid = ub.getAttribute('data-cdup');
            var res = FCL.STATE.upgradeCard(cid);
            if (!res.ok) { self.showToast(res.msg, '#ff6b80'); return; }
            FCL.AUDIO.upgrade();
            self.showToast(res.cfg.name + ' улучшена до Ур.' + res.lv + '!', '#ffd84a');
            self.syncTopBar();
            self.renderCardsModal();
            if (self._cardsCloseCb) self._cardsCloseCb();
          });
        })(upBtns[ui]);
      }
    }
  },

  openRelicModal(heroId) {
    heroId = heroId || (FCL.STATE.meta && FCL.STATE.meta.squad && FCL.STATE.meta.squad[0]) || 'bastion';
    var modal = document.getElementById('relic-modal');
    var hCfg = FCL.STATE.getHeroCfg(heroId);
    var curRel = FCL.STATE.meta.heroRelics ? FCL.STATE.meta.heroRelics[heroId] : null;
    var owned = FCL.STATE.meta.relicsOwned || {};
    var ownedCnt = Object.keys(owned).filter(function(k) { return owned[k]; }).length;
    var starEss = (FCL.STATE.meta && FCL.STATE.meta.starEssence) || 0;
    document.getElementById('rm-title').innerHTML =
      FCL.ICONS.get('relic', 'ico-sm') + ' РЕЛИКВИИ ГОРНА • ' + hCfg.name +
      ' <span class="rm-cnt-pill">' + ownedCnt + '/' + FCL.CONFIG.RELICS.length + '</span>' +
      ' <span class="rm-ess-pill" title="Звёздная Эссенция: добывается с Осколков брони боссов, за Ранг S+ и в Великом Сундуке">' +
        FCL.ICONS.get('star_essence', 'ico-xs') + ' <b>' + starEss + '</b> <em>ЗВ. ЭССЕНЦИЯ</em>' +
      '</span>';
    var list = document.getElementById('rm-list');
    list.innerHTML = '';
    var self = this;
    var activeSets = FCL.STATE.getActiveRelicSets(FCL.STATE.meta.squad);
    var activeSetIds = {};
    activeSets.forEach(function(s) { activeSetIds[s.id] = s.count; });
    var setsBar = document.createElement('div');
    setsBar.className = 'rm-sets-bar';
    setsBar.innerHTML = (FCL.CONFIG.RELIC_SETS || []).map(function(s) {
      var on = Boolean(activeSetIds[s.id]);
      return '<span class="rm-set-chip' + (on ? ' is-on' : '') + '" title="' + s.desc + '" style="border-color:' + (on ? '#ffd84a' : s.col) + '">' +
        FCL.ICONS.get(s.ico, 'ico-xs') + '<span>' + s.name + (on ? (' (' + activeSetIds[s.id] + '/2 ✓)') : ' (2+)') + '</span></span>';
    }).join('');
    list.appendChild(setsBar);

    var setArtMap = {
      set_flame: 'ui_card_art_ember_heart',
      set_frost: 'ui_card_art_cryo_anvil',
      set_steel: 'ui_card_art_aegis_shield',
      set_void:  'ui_card_art_void_crystal',
      set_solar: 'ui_card_art_titan_horn'
    };
    list.className = 'rm-art-grid';
    FCL.CONFIG.RELICS.forEach(function(r, rIdx) {
      var rSet = (FCL.CONFIG.RELIC_SETS || []).find(function(s) { return s.id === r.set; });
      var isOwned = Boolean(owned[r.id]);
      var isEqHere = (curRel === r.id);
      var holderId = FCL.STATE.getRelicHolder(r.id);
      var holderName = holderId ? FCL.STATE.getHeroCfg(holderId).name : '';
      var canForge = !isOwned && FCL.STATE.canForgeRelic(r.id);
      var hasGold = FCL.STATE.meta.gold >= r.gold;
      var matStr = Object.keys(r.mats).map(function(mk) {
        var mc = FCL.CONFIG.MATERIALS[mk];
        var have = FCL.STATE.meta.mats[mk] || 0;
        var need = r.mats[mk];
        var lbl = mc ? mc.name.split(' ')[0] : mk;
        return '<span class="rm-cost-chip ' + (have >= need ? 'rm-ok' : 'rm-miss') + '">' +
          FCL.ICONS.get(mk, 'ico-xs') + ' <b>' + have + '/' + need + '</b> <em>' + lbl + '</em></span>';
      }).join('');
      var relArt = (r.art && FCL.CONFIG.ASSETS[r.art]) ? FCL.CONFIG.ASSETS[r.art] : (FCL.CONFIG.ASSETS[setArtMap[r.set] || 'ui_card_art_hammer'] || '');

      var isMw = Boolean(isOwned && FCL.STATE.isRelicMasterwork && FCL.STATE.isRelicMasterwork(r.id));
      var canMw = Boolean(isOwned && !isMw && starEss >= 3);
      var row = document.createElement('div');
      var isSigMatch = Boolean(r.signatureHero && r.signatureHero === heroId);
      row.className = 'rm-row rm-art-card' + (isEqHere ? ' eq' : (canForge ? ' can-forge' : '')) + (isMw ? ' is-masterwork' : '') + (r.isMythicRelic ? ' is-mythic-rel' : '');
      if (!isEqHere && !isMw) row.style.borderColor = r.col || '#e0a42b';
      row.innerHTML =
        '<div class="rm-ico rm-art-thumb" style="border-color:' + (isMw ? '#f4b8ff' : r.col) + ';box-shadow:0 0 12px ' + (isMw ? '#d478ff88' : (r.col + '55')) + '">' +
          '<img class="rm-art-img" src="' + relArt + '" alt="">' +
        '</div>' +
        '<div class="rm-info">' +
          '<div class="rm-name" style="color:' + r.col + '">' + r.name +
            (isOwned && FCL.STATE.getRelicLevel(r.id) > 0 ? (' <span class="rm-lv-pill">+' + FCL.STATE.getRelicLevel(r.id) + '</span>') : '') +
            (isMw ? ' <span class="rm-mw-tag">★ ШЕДЕВР +15%</span>' : '') +
            (r.isMythicRelic ? ('<span class="rm-sig-tag' + (isSigMatch ? ' is-match' : '') + '">' + (isSigMatch ? '★ КЛЕЙМО МАСТЕРА' : '★ ИМЕННАЯ МИФИКА') + '</span>') : '') +
            (rSet ? ('<span class="rm-set-tag" style="border-color:' + rSet.col + ';color:' + rSet.col + '">' + rSet.name + '</span>') : '') +
            (isEqHere ? ' <span class="rm-eq-tag">НАДЕТО</span>' : (holderId ? (' <span class="rm-holder">(' + holderName + ')</span>') : '')) +
          '</div>' +
          '<div class="rm-desc">' + r.desc + (isMw ? ' <b class="rm-mw-bonus">(Звёздная закалка: +15% HP/АТК/ЗАЩ, +3% КРИТ)</b>' : '') + '</div>' +
          (!isOwned ? '<div class="rm-cost"><span class="rm-cost-chip ' + (hasGold ? 'rm-gold' : 'rm-miss') + '">' + FCL.ICONS.get('gold', 'ico-xs') + ' <b>' + r.gold + '</b></span>' + matStr + '</div>' : '') +
        '</div>' +
        '<div class="rm-act-col">' +
        (isEqHere
          ? '<button type="button" class="cbtn cbtn-purple rm-btn rm-main-btn">СНЯТЬ</button>'
          : (isOwned
              ? '<button type="button" class="cbtn cbtn-lime rm-btn rm-main-btn">НАДЕТЬ</button>'
              : '<button type="button" class="cbtn cbtn-gold rm-btn rm-main-btn"' + (canForge ? '' : ' disabled') + '>КОВАТЬ</button>')) +
        (isOwned ? (function() {
          var uc = FCL.STATE.getRelicUpgradeCost(r.id);
          if (!uc) return '<span class="rm-max-lbl">★ +10 MAX</span>';
          var okU = (FCL.STATE.meta.gold >= uc.gold && FCL.STATE.meta.sparks >= uc.sparks && ((FCL.STATE.meta.mats && FCL.STATE.meta.mats.ingot) || 0) >= uc.ingot);
          return '<button type="button" class="cbtn cbtn-cyan rm-btn rm-enh-btn"' + (okU ? '' : ' disabled') + ' title="' + uc.gold + ' зол. • ' + uc.sparks + ' искр • ' + uc.ingot + ' сл.">+' + uc.lv + ' (' + uc.gold + 'з)</button>';
        })() : '') +
        (isOwned && !isMw
          ? '<button type="button" class="cbtn cbtn-gold rm-btn rm-mw-btn"' + (canMw ? '' : ' disabled') + ' title="Звёздная закалка за 3 Зв. Эссенции: +15% HP/АТК/ЗАЩ и +3% КРИТ навсегда!">' + FCL.ICONS.get('star_essence', 'ico-xs') + ' 3 • ШЕДЕВР</button>'
          : '') +
        '</div>';

      var mwBtn = row.querySelector('.rm-mw-btn');
      if (mwBtn) {
        mwBtn.addEventListener('click', function() {
          var mr = FCL.STATE.temperRelicMasterwork(r.id, false);
          if (!mr.ok) { self.showToast(mr.msg, '#ff6b80'); return; }
          if (FCL.AUDIO && FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(5); else if (FCL.AUDIO) FCL.AUDIO.relic();
          self.showToast('★ ШЕДЕВР ГОРНА: ' + r.name + ' (+15% статов, +3% крит)!', '#f4b8ff');
          self.syncTopBar();
          self.renderHeroDetail();
          self.openRelicModal(heroId);
        });
      }
      var enhBtn = row.querySelector('.rm-enh-btn');
      if (enhBtn) {
        enhBtn.addEventListener('click', function() {
          var ur = FCL.STATE.upgradeRelic(r.id);
          if (!ur.ok) { self.showToast(ur.msg, '#ff6b80'); return; }
          if (FCL.AUDIO.forge) FCL.AUDIO.forge(); else FCL.AUDIO.upgrade();
          if (self.triggerAnvilUpgradeBurst) self.triggerAnvilUpgradeBurst();
          self.showToast(r.name + ' → +' + ur.lv + '! (+' + (ur.lv * 5) + '% статов)', '#5cff9d');
          self.syncTopBar();
          self.renderHeroDetail();
          self.openRelicModal(heroId);
        });
      }
      row.querySelector('.rm-main-btn').addEventListener('click', function() {
        if (isEqHere) {
          FCL.STATE.equipRelic(heroId, null);
          FCL.AUDIO.click();
          self.showToast('Реликвия снята', '#d4c2ff');
        } else if (isOwned) {
          FCL.STATE.equipRelic(heroId, r.id);
          FCL.AUDIO.relic();
          self.showToast('РЕЛИКВИЯ: ' + r.name + ' → ' + hCfg.name + '!', r.col);
        } else {
          if (!FCL.STATE.canForgeRelic(r.id)) {
            FCL.AUDIO.click();
            self.showToast('Не хватает золота или материалов для ковки!', '#ff6b80');
            return;
          }
          if (self.openForgeStrikeModal) {
            self.openForgeStrikeModal({
              kind: 'relic',
              kicker: 'КОВКА РЕЛИКВИИ • УДАР МОЛОТОМ',
              title: r.name,
              art: relArt,
              col: r.col || '#ffd84a',
              bonusTxt: 'ИДЕАЛЬНЫЙ УДАР → БЕСПЛАТНЫЙ ★ ШЕДЕВР (+15% СТАТОВ)!',
              perfectSub: '★ ШЕДЕВР ГОРНА! (+15% СТАТОВ, +3% КРИТ)',
              onDone: function(isPerfect) {
                if (FCL.STATE.forgeRelic(r.id)) {
                  if (self.triggerAnvilUpgradeBurst) self.triggerAnvilUpgradeBurst();
                  if (isPerfect && FCL.STATE.temperRelicMasterwork) {
                    FCL.STATE.temperRelicMasterwork(r.id, true);
                  }
                  FCL.STATE.equipRelic(heroId, r.id);
                  if (isPerfect && FCL.AUDIO && FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(5);
                  else if (FCL.AUDIO) FCL.AUDIO.relic();
                  self.showToast(isPerfect ? ('★ ШЕДЕВР ГОРНА: ' + r.name + ' (+15% статов, +3% крит)!') : ('Выковано и надето: ' + r.name + '!'), isPerfect ? '#f4b8ff' : '#ffe066');
                }
                self.syncTopBar();
                self.renderHeroDetail();
                self.openRelicModal(heroId);
              }
            });
            return;
          }
          if (FCL.STATE.forgeRelic(r.id)) {
            FCL.STATE.equipRelic(heroId, r.id);
            FCL.AUDIO.relic();
            self.showToast('Выковано и надето: ' + r.name + '!', '#ffe066');
          }
        }
        self.syncTopBar();
        self.renderHeroDetail();
        self.openRelicModal(heroId);
      });
      list.appendChild(row);
    });
    modal.classList.add('open');
  },

  // === v16.19 Step 12: Interactive Mini-Forging 'УДАР МОЛОТОМ' (Jacksmith / Paper Mario / Hades) ===
  _fsRaf: null,
  _fsState: null,
  _fsGlowCache: null,

  _getFsGlow(hexCol) {
    if (!this._fsGlowCache) this._fsGlowCache = {};
    var k = String(hexCol || '#ffd84a');
    if (this._fsGlowCache[k]) return this._fsGlowCache[k];
    var sc = document.createElement('canvas'); sc.width = 64; sc.height = 64;
    var sctx = sc.getContext('2d');
    var g = sctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, k);
    g.addColorStop(0.68, k + '55');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = g; sctx.fillRect(0, 0, 64, 64);
    this._fsGlowCache[k] = sc;
    return sc;
  },

  stopForgeStrike() {
    if (this._fsRaf) {
      cancelAnimationFrame(this._fsRaf);
      this._fsRaf = null;
    }
    this._fsState = null;
    this._stepForgeStrike = null;
    this._tapForgeStrike = null;
  },

  openForgeStrikeModal(opts) {
    this.stopForgeStrike();
    var modal = document.getElementById('forge-strike-modal');
    var cvs = document.getElementById('forge-strike-canvas');
    var card = document.getElementById('fsm-card');
    if (!modal || !cvs) {
      if (opts && opts.onDone) opts.onDone(false);
      return;
    }
    var ctx = cvs.getContext('2d');
    var self = this;
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};

    var kickEl = document.getElementById('fsm-kicker');
    var titEl = document.getElementById('fsm-title');
    var bonEl = document.getElementById('fsm-bonus');
    var hitBtn = document.getElementById('btn-fsm-hit');
    var hitLbl = document.getElementById('fsm-hit-lbl');
    var setHitLabel = function(txt) {
      if (hitLbl) hitLbl.textContent = txt;
      else if (hitBtn) hitBtn.textContent = txt;
    };
    if (kickEl) kickEl.textContent = (opts && opts.kicker) || 'КОВКА ГОРНА • УДАР МОЛОТОМ';
    if (titEl) {
      titEl.textContent = (opts && opts.title) || 'ЗАГОТОВКА';
      titEl.style.color = (opts && opts.col) || '#ffd84a';
    }
    if (bonEl) bonEl.textContent = (opts && opts.bonusTxt) || 'ЗОЛОТОЕ КОЛЬЦО → ШЕДЕВР ГОРНА!';
    if (hitBtn) {
      hitBtn.disabled = false;
      hitBtn.className = 'cbtn is-art-gold-cta fsm-hit-btn';
      setHitLabel('УДАРИТЬ МОЛОТОМ');
    }
    if (card) card.classList.remove('is-strike-shake', 'is-perfect-glow');

    function loadImg(url) {
      if (!url) return null;
      var im = new Image();
      im.src = url;
      return im;
    }
    var bgImg = loadImg(A.story_anvil || A.bg_lava);
    var itemImg = loadImg((opts && opts.art) || A.ui_card_art_hammer);
    var hamImg = loadImg(A.hammer || A.ui_card_art_hammer);
    var ribbonImg = loadImg('assets/ui/chest_scroll_ribbon.webp');

    var st = {
      phase: 'aim',
      t: 0,
      dur: 1.25,
      resultT: 0,
      resultDur: 0.68,
      isPerfect: false,
      sweetLo: 0.50,
      sweetHi: 0.84,
      col: (opts && opts.col) || '#ffd84a',
      perfectSub: (opts && opts.perfectSub) || '★ ШЕДЕВР ГОРНА! ★',
      kind: (opts && opts.kind) || 'relic',
      onDone: (opts && opts.onDone) || null,
      doneCalled: false,
      flash: 0,
      sparks: [],
      rings: [],
      shake: 0
    };
    this._fsState = st;

    function resolveStrike(fromTap) {
      if (!st || st.phase !== 'aim') return;
      var frac = st.t / st.dur;
      var okPerf = Boolean(fromTap && frac >= st.sweetLo && frac <= st.sweetHi);
      st.phase = 'result';
      st.isPerfect = okPerf;
      st.resultT = 0;
      st.flash = okPerf ? 1.0 : 0.45;
      st.shake = okPerf ? 12 : 5;
      var spCnt = okPerf ? 36 : 14;
      for (var i = 0; i < spCnt; i++) {
        var ang = (Math.PI * 2 * i) / spCnt + (Math.random() - 0.5) * 0.25;
        var spd = (okPerf ? 110 : 65) + Math.random() * (okPerf ? 175 : 95);
        st.sparks.push({
          x: 0.50, y: 0.54,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (okPerf ? 70 : 35),
          r: (okPerf ? 2.2 : 1.6) + Math.random() * 2.4,
          life: 0.36 + Math.random() * 0.36,
          max: 0.72,
          col: okPerf ? (i % 3 === 0 ? '#fffbe6' : (i % 2 === 0 ? '#ffd84a' : '#f4a8ff')) : '#ffae42'
        });
      }
      st.rings.push({ r: 16, maxR: okPerf ? 155 : 92, life: 0.48, max: 0.48, col: okPerf ? '#ffe266' : '#ff942e' });
      if (okPerf) st.rings.push({ r: 8, maxR: 112, life: 0.38, max: 0.38, col: '#f4a8ff' });

      if (card) {
        card.classList.remove('is-strike-shake');
        void card.offsetWidth;
        card.classList.add('is-strike-shake');
        if (okPerf) card.classList.add('is-perfect-glow');
      }
      if (hitBtn) {
        hitBtn.disabled = true;
        hitBtn.className = 'cbtn is-art-gold-cta fsm-hit-btn ' + (okPerf ? 'is-res-perfect' : 'is-res-done');
        setHitLabel(okPerf ? '★ НАГРАДА МАСТЕРА ★' : (st.kind === 'chest' ? 'ОТКРЫВАЕМ КАРТЫ...' : 'ЗАВЕРШАЕМ КОВКУ...'));
      }
      if (bonEl) {
        bonEl.textContent = okPerf ? st.perfectSub : (st.kind === 'chest' ? 'Замок сбит — раскрываем добычу!' : 'Заготовка закалена — реликвия готова!');
      }
      if (FCL.AUDIO) {
        if (okPerf) {
          if (FCL.AUDIO.playBuf) { FCL.AUDIO.playBuf('anvil', 0.78, 1.06); FCL.AUDIO.playBuf('crush', 0.56, 1.12); }
          if (FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(5);
        } else {
          if (FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('anvil', 0.52, 0.94);
          else FCL.AUDIO.upgrade();
        }
      }
    }

    function finishModal() {
      if (st.doneCalled) return;
      st.doneCalled = true;
      var perf = st.isPerfect;
      var cb = st.onDone;
      self.stopForgeStrike();
      modal.classList.remove('open');
      if (cb) cb(perf);
    }

    function drawFrame(dt) {
      if (!st || !ctx) return;
      var host = cvs.parentElement;
      var w = Math.max(280, (host && host.clientWidth) ? host.clientWidth : 410);
      var h = Math.max(150, (host && host.clientHeight) ? host.clientHeight : 186);
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var tw = Math.round(w * dpr), th = Math.round(h * dpr);
      if (cvs.width !== tw || cvs.height !== th) { cvs.width = tw; cvs.height = th; }

      if (st.phase === 'aim') {
        st.t += dt;
        if (st.t >= st.dur) resolveStrike(false);
      } else {
        st.resultT += dt;
        if (st.resultT >= st.resultDur) { finishModal(); return; }
      }
      if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 2.8);
      if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 36);

      var frac = Math.min(1, st.t / st.dur);
      var inSweet = (st.phase === 'aim' && frac >= st.sweetLo && frac <= st.sweetHi);
      if (hitBtn && st.phase === 'aim') {
        hitBtn.classList.toggle('is-sweet', inSweet);
        setHitLabel(inSweet ? '★ БЕЙ СЕЙЧАС! ★' : 'УДАРИТЬ МОЛОТОМ');
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (st.shake > 0.3) {
        ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
      }

      // 1. Forge Anvil Backdrop
      ctx.fillStyle = '#120806';
      ctx.fillRect(0, 0, w, h);
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        var bSc = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
        var bw = bgImg.naturalWidth * bSc, bh = bgImg.naturalHeight * bSc;
        ctx.globalAlpha = 0.42;
        ctx.drawImage(bgImg, (w - bw) * 0.5, (h - bh) * 0.5, bw, bh);
        ctx.globalAlpha = 1;
      }

      var cx = w * 0.50;
      var cy = h * 0.35;
      var glSt = self._getFsGlow(inSweet || st.isPerfect ? '#ffd84a' : st.col);

      // 2. Grounded Warm Ember Aura + Soft Contact Shadow beneath Chest/Relic (Zero empty vector ribbon!)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = inSweet ? 0.64 : (0.34 + st.flash * 0.46);
      ctx.drawImage(glSt, cx - 106, cy - 64, 212, 130);
      ctx.restore();

      if (!self._fsShadowSprite) {
        var shCv = document.createElement('canvas');
        shCv.width = 132; shCv.height = 32;
        var shCtx = shCv.getContext('2d');
        shCtx.save();
        shCtx.translate(66, 16);
        shCtx.scale(1, 15 / 66);
        var shG = shCtx.createRadialGradient(0, 0, 6, 0, 0, 64);
        shG.addColorStop(0, 'rgba(6, 3, 2, 0.88)');
        shG.addColorStop(0.65, 'rgba(10, 5, 3, 0.46)');
        shG.addColorStop(1, 'rgba(10, 5, 3, 0)');
        shCtx.fillStyle = shG;
        shCtx.beginPath();
        shCtx.arc(0, 0, 66, 0, Math.PI * 2);
        shCtx.fill();
        shCtx.restore();
        self._fsShadowSprite = shCv;
      }
      ctx.drawImage(self._fsShadowSprite, cx - 66, cy + 16, 132, 32);

      // 3. Target Relic / Grand Chest cleanly centered above Forged Scroll Ribbon
      if (itemImg && itemImg.complete && itemImg.naturalWidth > 0) {
        var iSc = st.phase === 'result' ? (st.isPerfect ? (1.13 + Math.sin(Math.min(1, st.resultT / 0.25) * Math.PI) * 0.12) : 1.05) : (inSweet ? 1.07 : 1.0);
        var iH = Math.round(68 * iSc);
        var iW = Math.round(iH * (itemImg.naturalWidth / Math.max(1, itemImg.naturalHeight)));
        ctx.drawImage(itemImg, cx - iW * 0.5, cy - iH * 0.54, iW, iH);
      }

      // 4. Sweet-Spot Golden Target Band + Converging Outer Ring (cleanly framing chest!)
      var sweetR = 42;
      if (st.phase === 'aim') {
        var curR = Math.max(16, 102 * (1 - frac * 0.84));
        ctx.save();
        ctx.strokeStyle = inSweet ? 'rgba(255, 224, 104, 0.34)' : 'rgba(218, 164, 58, 0.16)';
        ctx.lineWidth = 14;
        ctx.beginPath(); ctx.arc(cx, cy, sweetR, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#090403';
        ctx.lineWidth = 5.5;
        ctx.beginPath(); ctx.arc(cx, cy, sweetR, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = inSweet ? '#fff4a8' : '#d69c3c';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(cx, cy, sweetR, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#090403';
        ctx.lineWidth = 6.0;
        ctx.beginPath(); ctx.arc(cx, cy, curR, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = inSweet ? '#ffe878' : '#e8882e';
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(cx, cy, curR, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // 5. Swinging Forged Hammer cleanly offset to upper-right (never buries chest!)
      if (hamImg && hamImg.complete && hamImg.naturalWidth > 0) {
        var hAng = -0.78 - Math.sin(frac * Math.PI * 0.5) * 0.24;
        var hx = cx + 84, hy = cy - 26;
        if (st.phase === 'result') {
          var hp = Math.min(1, st.resultT / 0.11);
          hAng = -0.86 + hp * 1.24;
          hx = cx + 74 - hp * 30;
          hy = cy - 24 + hp * 18;
        }
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(hAng);
        var hSz = 68;
        var hW = Math.round(hSz * (hamImg.naturalWidth / Math.max(1, hamImg.naturalHeight)));
        ctx.drawImage(hamImg, -hW * 0.5, -hSz * 0.62, hW, hSz);
        ctx.restore();
      }

      // 6. Shockwave Rings & Molten Sparks on Strike!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var ri = st.rings.length - 1; ri >= 0; ri--) {
        var rg = st.rings[ri];
        rg.life -= dt;
        if (rg.life <= 0) { st.rings.splice(ri, 1); continue; }
        var rp = 1 - rg.life / rg.max;
        ctx.globalAlpha = (1 - rp) * 0.92;
        ctx.strokeStyle = rg.col;
        ctx.lineWidth = 5.5 * (1 - rp) + 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, rg.r + (rg.maxR - rg.r) * rp, 0, Math.PI * 2); ctx.stroke();
      }
      for (var si = st.sparks.length - 1; si >= 0; si--) {
        var sp = st.sparks[si];
        sp.life -= dt;
        if (sp.life <= 0) { st.sparks.splice(si, 1); continue; }
        sp.x += (sp.vx * dt) / w;
        sp.y += (sp.vy * dt) / h;
        sp.vy += 320 * dt;
        var sa = Math.max(0, sp.life / sp.max);
        var sx = sp.x * w, sy = sp.y * h;
        ctx.globalAlpha = sa * 0.95;
        ctx.fillStyle = sp.col;
        ctx.beginPath(); ctx.arc(sx, sy, sp.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 7. Impact Flash & Forged Callout Banner!
      if (st.flash > 0.04) {
        ctx.fillStyle = 'rgba(255, 246, 200, ' + Math.min(0.65, st.flash * 0.65).toFixed(3) + ')';
        ctx.fillRect(0, 0, w, h);
      }
      // 7b. REAL Forged Scroll Ribbon Banner at bottom of stage (assets/ui/chest_scroll_ribbon.webp — NEVER empty!)
      var ribW = Math.min(w * 0.80, 304);
      var ribH = Math.round(ribW * (174 / 720));
      var ribY = Math.round(h - ribH * 0.50 - 3);
      var ribTxt = (st.phase === 'result')
        ? (st.isPerfect ? '★ ШЕДЕВР ГОРНА! ★' : (st.kind === 'chest' ? 'СУНДУК ВСКРЫТ!' : 'РЕЛИКВИЯ ВЫКОВАНА!'))
        : (inSweet ? '★ БЕЙ СЕЙЧАС — ШЕДЕВР! ★' : 'ПОЙМАЙ ЗОЛОТОЕ КОЛЬЦО');
      var ribCol = (st.phase === 'result')
        ? (st.isPerfect ? '#fff29c' : '#f7d898')
        : (inSweet ? '#ffe878' : '#dfc8a0');
      var ribPop = (st.phase === 'result') ? (0.86 + Math.sin(Math.min(1, st.resultT / 0.14) * Math.PI * 0.5) * 0.18) : (inSweet ? 1.04 : 1.0);
      ctx.save();
      ctx.translate(cx, ribY);
      ctx.scale(ribPop, ribPop);
      if (ribbonImg && ribbonImg.complete && ribbonImg.naturalWidth > 0) {
        ctx.drawImage(ribbonImg, -ribW * 0.5, -ribH * 0.5, ribW, ribH);
      } else {
        ctx.fillStyle = 'rgba(18, 11, 8, 0.94)';
        ctx.fillRect(-ribW * 0.42, -16, ribW * 0.84, 32);
        ctx.strokeStyle = '#c9943e'; ctx.lineWidth = 1.6;
        ctx.strokeRect(-ribW * 0.42, -16, ribW * 0.84, 32);
      }
      ctx.font = 'italic 900 ' + (st.phase === 'result' ? 14 : 11.5) + 'px "FCSerif", Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.4; ctx.strokeStyle = '#080403';
      ctx.strokeText(ribTxt, 0, 0.5, ribW * 0.62);
      ctx.fillStyle = ribCol;
      ctx.fillText(ribTxt, 0, 0.5, ribW * 0.62);
      ctx.restore();
      ctx.restore();
    }

    var onStrikeTap = function(ev) {
      if (ev) { ev.preventDefault && ev.preventDefault(); ev.stopPropagation && ev.stopPropagation(); }
      resolveStrike(true);
    };
    var stgEl = document.getElementById('fsm-stage');
    if (stgEl) stgEl.onclick = onStrikeTap;
    if (hitBtn) hitBtn.onclick = onStrikeTap;

    this._stepForgeStrike = drawFrame;
    this._tapForgeStrike = function() { resolveStrike(true); };

    modal.classList.add('open');
    drawFrame(0.016);

    var last = performance.now();
    function tick(now) {
      if (!self._fsState || !modal.classList.contains('open')) {
        self._fsRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      drawFrame(dt);
      if (self._fsState) self._fsRaf = requestAnimationFrame(tick);
    }
    this._fsRaf = requestAnimationFrame(tick);
  },

  openSquadPicker(matchCfg) {
    this.pendingMatch = matchCfg;
    if (matchCfg && matchCfg.bg && FCL.LOADER && FCL.LOADER.ensure) {
      var mBg = matchCfg.bg;
      var mSuf = (mBg === 'ui_bg_rift') ? 'astral' : (mBg === 'bg_lair' ? 'lava' : mBg.replace(/^bg_/, ''));
      var sqPre = [mBg, 'fg_' + mSuf];
      if (matchCfg.mode === 'story' && matchCfg.epId && FCL.CONFIG && FCL.CONFIG.BOSS_INTROS && FCL.CONFIG.BOSS_INTROS[matchCfg.epId]) {
        var bInSq = FCL.CONFIG.BOSS_INTROS[matchCfg.epId];
        if (bInSq.bg) sqPre.push(bInSq.bg);
        if (bInSq.fallbackBg) sqPre.push(bInSq.fallbackBg);
        var shMapSq = (FCL.CONFIG && FCL.CONFIG.STORY_EMOTION_SHEETS) || {};
        if (bInSq.bossAsset && shMapSq[bInSq.bossAsset]) sqPre.push(shMapSq[bInSq.bossAsset]);
      }
      FCL.LOADER.ensure(sqPre);
    }
    var modal = document.getElementById('squad-modal');
    var sqCard = modal ? modal.querySelector('.sqm-card') : null;
    if (sqCard && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS.ui_bg_squad) {
      sqCard.style.backgroundImage = 'linear-gradient(180deg, rgba(12,7,5,0.68) 0%, rgba(10,6,5,0.82) 55%, rgba(8,5,4,0.92) 100%), url(' + FCL.CONFIG.ASSETS.ui_bg_squad + ')';
    }
    this._sqmPactExpanded = false;
    document.getElementById('sqm-title').textContent = matchCfg.title || 'ПОДБОР ОТРЯДА';
    var allowed = matchCfg.allowedCls || null;
    var picked = FCL.STATE.meta.squad.filter(function(hid) {
      var st = FCL.STATE.getHeroState(hid);
      var cfg = FCL.STATE.getHeroCfg(hid);
      return st && st.unlocked && (!allowed || allowed.indexOf(cfg.cls) !== -1);
    });
    if (!picked.length) {
      FCL.CONFIG.HEROES.forEach(function(h) {
        var st = FCL.STATE.getHeroState(h.id);
        if (st.unlocked && (!allowed || allowed.indexOf(h.cls) !== -1) && picked.length < 4) picked.push(h.id);
      });
    }
    this.pendingMatch.squad = picked.slice(0, 4);
    // v2.0.1: Preload 2K Boss Cinema Splash early while player is in Squad Picker (0ms black frame on Act 1!)
    if (matchCfg && matchCfg.waves && FCL.LOADER && FCL.LOADER.ensure) {
      var spKeys = [];
      matchCfg.waves.forEach(function(wv) {
        (wv || []).forEach(function(eid) {
          if (typeof eid === 'string' && eid.indexOf('boss_') === 0) {
            var spK = 'splash_' + eid;
            if (FCL.CONFIG && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[spK] && spKeys.indexOf(spK) === -1) spKeys.push(spK);
          }
        });
      });
      if (spKeys.length) FCL.LOADER.ensure(spKeys);
    }
    this.renderSquadPickerBody();
    modal.classList.add('open');
  },

  renderSquadPickerBody() {
    var cfg = this.pendingMatch;
    if (!cfg) return;
    var allowed = cfg.allowedCls || null;
    var isDummyEarly = Boolean(cfg.mode === 'dummy' || cfg.isDummy);
    var allowPactEarly = !isDummyEarly && (cfg.mode === 'tower' || cfg.mode === 'raid' || cfg.mode === 'rift' || cfg.mode === 'adv' || cfg.mode === 'story' || cfg.mode === 'daily' || cfg.mode === 'challenge');
    cfg.pactSeals = (allowPactEarly && Array.isArray(FCL.STATE.meta.pactSeals)) ? FCL.STATE.meta.pactSeals.slice() : [];
    var summary = FCL.STATE.calcMatchEnemySummary(cfg);
    var self = this;

    // 1. Header tags
    var tagsEl = document.getElementById('sqm-tags');
    if (tagsEl) {
      var tags = [];
      if (cfg.hard) tags.push('<span class="sqm-tag is-red">СЛОЖНЫЙ</span>');
      if (cfg.noHeal) tags.push('<span class="sqm-tag is-red">БЕЗ ХИЛА</span>');
      if (cfg.mutator === 'boss_rush') tags.push('<span class="sqm-tag is-orange">НАТИСК +15%</span>');
      if (cfg.mutator === 'frozen_ambush') tags.push('<span class="sqm-tag is-cyan">ЗАСАДА ЛЬДА</span>');
      if (cfg.mutator && FCL.CONFIG.TOWER_MUTATORS && FCL.CONFIG.TOWER_MUTATORS[cfg.mutator]) {
        var tm = FCL.CONFIG.TOWER_MUTATORS[cfg.mutator];
        tags.push('<span class="sqm-tag ' + tm.tagCls + '">' + tm.name + '</span>');
      }
      if (allowed && allowed.length) {
        var aNames = allowed.map(function(cid) { return (FCL.CONFIG.CLASSES[cid] && FCL.CONFIG.CLASSES[cid].name) || cid; }).join('/');
        tags.push('<span class="sqm-tag is-gold">ТОЛЬКО: ' + aNames + '</span>');
      }
      tagsEl.innerHTML = tags.join('');
    }

    // 2. Left VS Pane: 4 Active Squad Slots
    var slotsEl = document.getElementById('sqm-slots');
    var slotCntEl = document.getElementById('sqm-slot-cnt');
    if (slotCntEl) slotCntEl.textContent = cfg.squad.length + '/4';
    var sqPre = document.getElementById('sqm-presets');
    if (sqPre && FCL.STATE.ensureSquadPresets) {
      FCL.STATE.ensureSquadPresets();
      var actP = FCL.STATE.meta.activePreset || 0;
      sqPre.innerHTML = [0, 1, 2].map(function(pi) {
        return '<button type="button" class="pre-chip' + (pi === actP ? ' active' : '') + '" data-sqp="' + pi + '" title="Загрузить пресет ' + (pi + 1) + '">' + (pi + 1) + '</button>';
      }).join('') + '<button type="button" class="pre-chip pre-save" id="btn-sqm-savepre" title="Сохранить текущий отряд в активный пресет">' + FCL.ICONS.get('save_ico', 'ico-xs') + '</button><button type="button" class="pre-chip pre-rel" id="btn-sqm-autorel" title="Авто-надеть лучшие реликвии на отряд">' + FCL.ICONS.get('bolt_ico', 'ico-xs') + '</button>';
      var sqPreBtns = sqPre.querySelectorAll('[data-sqp]');
      for (var sqi = 0; sqi < sqPreBtns.length; sqi++) {
        (function(pb) {
          pb.addEventListener('click', function() {
            var pi = parseInt(pb.getAttribute('data-sqp'), 10);
            var loaded = FCL.STATE.loadSquadPreset(pi, allowed);
            if (loaded.length) { cfg.squad = loaded.slice(0, 4); FCL.AUDIO.click(); self.renderSquadPickerBody(); }
          });
        })(sqPreBtns[sqi]);
      }
      var svB = document.getElementById('btn-sqm-savepre');
      if (svB) svB.addEventListener('click', function() {
        FCL.STATE.saveSquadPreset(FCL.STATE.meta.activePreset || 0, cfg.squad);
        FCL.AUDIO.coin();
        self.showToast('Отряд сохранён в Пресет ' + ((FCL.STATE.meta.activePreset || 0) + 1), '#ffe066');
      });
      var arB = document.getElementById('btn-sqm-autorel');
      if (arB) arB.addEventListener('click', function() {
        var n = FCL.STATE.autoEquipSquadRelics ? FCL.STATE.autoEquipSquadRelics(cfg.squad) : 0;
        if (n > 0) {
          if (FCL.AUDIO.relic) FCL.AUDIO.relic(); else FCL.AUDIO.click();
          self.showToast('Надеты лучшие реликвии (' + n + ' шт.)!', '#38e8ff');
          self.renderSquadPickerBody();
        } else {
          FCL.AUDIO.click();
          self.showToast('Нет выкованных реликвий', '#ff6b80');
        }
      });
    }
    if (slotsEl) {
      slotsEl.innerHTML = '';
      for (var sIdx = 0; sIdx < 4; sIdx++) {
        var hid = cfg.squad[sIdx];
        var slotEl = document.createElement('button');
        slotEl.type = 'button';
        if (hid) {
          var hCfg = FCL.STATE.getHeroCfg(hid);
          var hSt = FCL.STATE.getHeroState(hid);
          var cCfg = FCL.CONFIG.CLASSES[hCfg.cls];
          var mu = FCL.STATE.getHeroMatchup(hCfg.cls, summary);
          var justAdded = (self._lastPickedSquadHero === hid);
          slotEl.className = 'sqm-slot is-filled is-pedestal' + (mu > 0 ? ' is-adv' : (mu < 0 ? ' is-dis' : '')) + (justAdded ? ' is-snap-in' : '');
          slotEl.title = hCfg.name + ' (' + cCfg.name + ') — нажми, чтобы убрать';
          slotEl.innerHTML =
            '<img class="sqms-img is-port-av" src="' + (FCL.STATE.getPortraitSrc ? FCL.STATE.getPortraitSrc(hCfg.asset) : FCL.CONFIG.ASSETS[hCfg.asset]) + '" alt="">' +
            '<span class="sqms-num">' + (sIdx + 1) + '</span>' +
            '<span class="sqms-cls" style="border-color:' + cCfg.col + '">' + FCL.ICONS.get('cls_' + hCfg.cls, 'ico-xs') + '</span>' +
            (mu !== 0 ? '<span class="sqms-mu ' + (mu > 0 ? 'up' : 'dn') + '">' + (mu > 0 ? '▲' : '▼') + '</span>' : '') +
            '<span class="sqms-lv">Ур.' + FCL.STATE.getEffectiveHeroLevel(hid) + '</span>';
          (function(removeId) {
            slotEl.addEventListener('click', function() {
              if (cfg.squad.length <= 1) return;
              FCL.AUDIO.click();
              var idx = cfg.squad.indexOf(removeId);
              if (idx !== -1) cfg.squad.splice(idx, 1);
              self.renderSquadPickerBody();
            });
          })(hid);
        } else {
          slotEl.className = 'sqm-slot is-empty is-pedestal';
          slotEl.disabled = true;
          slotEl.innerHTML = '<span class="sqms-plus">+</span>';
        }
        slotsEl.appendChild(slotEl);
      }
    }

    // 3. Center VS Wheel: 5-Class Advantage Cycle
    var wheelEl = document.getElementById('sqm-wheel');
    if (wheelEl) {
      var order = ['might', 'tech', 'spirit', 'agility', 'steel'];
      var wHtml = order.map(function(cid, idx) {
        var cc = FCL.CONFIG.CLASSES[cid];
        var isFoeCls = (summary.classWeights[cid] || 0) > 0;
        var beatsFoe = (summary.classWeights[cc.beats] || 0) > 0;
        var clsState = beatsFoe ? ' is-counter' : (isFoeCls ? ' is-enemy' : '');
        return '<span class="sqmw-node' + clsState + '" title="' + cc.name + ' бьёт ' + FCL.CONFIG.CLASSES[cc.beats].name + ' (+25%)">' +
          FCL.ICONS.get('cls_' + cid, 'ico-xs') + '</span>' +
          (idx < order.length - 1 ? '<i class="sqmw-arr">›</i>' : '');
      }).join('');
      wheelEl.innerHTML = '<div class="sqmw-row">' + wHtml + '</div><div class="sqmw-cap">+25% / -15%</div>';
    }

    // 4. Right VS Pane: Enemy Waves & Boss Preview
    var wavesLbl = document.getElementById('sqm-waves-lbl');
    var foeCntEl = document.getElementById('sqm-foe-cnt');
    if (wavesLbl) wavesLbl.textContent = 'ВОЛН: ' + summary.waveCount;
    if (foeCntEl) foeCntEl.textContent = summary.totalEnemies + ' враг.';
    var foesEl = document.getElementById('sqm-foes');
    if (foesEl) {
      foesEl.innerHTML = summary.units.slice(0, 4).map(function(u) {
        var uCls = FCL.CONFIG.CLASSES[u.cls] || FCL.CONFIG.CLASSES.might;
        return '<div class="sqm-foe' + (u.isBoss ? ' is-boss' : '') + '" title="' + u.name + ' (' + uCls.name + ', Ур.' + u.lv + ')">' +
          '<img class="sqmf-img' + ((FCL.STATE.getPortraitSrc && FCL.STATE.getPortraitSrc(u.asset).indexOf('/portraits/') !== -1) ? ' is-port-av' : '') + '" src="' + (FCL.STATE.getPortraitSrc ? FCL.STATE.getPortraitSrc(u.asset) : FCL.CONFIG.ASSETS[u.asset]) + '" alt="">' +
          (u.isBoss ? '<span class="sqmf-boss">БОСС</span>' : (u.count > 1 ? '<span class="sqmf-cnt">×' + u.count + '</span>' : '')) +
          '<span class="sqmf-cls" style="border-color:' + uCls.col + '">' + FCL.ICONS.get('cls_' + u.cls, 'ico-xs') + '</span>' +
          '<span class="sqmf-lv">Ур.' + u.lv + '</span>' +
        '</div>';
      }).join('');
    }

    // 5. Hero Roster Grid (6-col fits all 11 heroes in 2 neat rows!)
    var body = document.getElementById('sqm-grid');
    body.innerHTML = '';
    FCL.CONFIG.HEROES.forEach(function(h) {
      var st = FCL.STATE.getHeroState(h.id);
      if (!st.unlocked) return;
      var clsOk = !allowed || allowed.indexOf(h.cls) !== -1;
      var pickIdx = cfg.squad.indexOf(h.id);
      var isPicked = pickIdx !== -1;
      var clsCfg = FCL.CONFIG.CLASSES[h.cls];
      var mu = FCL.STATE.getHeroMatchup(h.cls, summary);
      var relic = FCL.STATE.getHeroRelic(h.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sqm-hero' + (h.isMythic ? ' is-mythic' : '') + (isPicked ? ' picked' : '') + (clsOk ? '' : ' banned') + (mu > 0 ? ' is-adv' : (mu < 0 ? ' is-dis' : ''));
      btn.disabled = !clsOk;
      btn.innerHTML =
        '<div class="sqmh-art">' +
          '<img class="sqmh-port" src="' + (FCL.STATE.getPortraitSrc ? FCL.STATE.getPortraitSrc(h.asset) : (FCL.CONFIG.ASSETS[h.asset] || '')) + '" alt="">' +
          (mu !== 0 && clsOk ? '<span class="sqmh-mu ' + (mu > 0 ? 'up' : 'dn') + '" title="' + (mu > 0 ? 'Преимущество класса (+25%)' : 'Слабость класса (-15%)') + '">' + (mu > 0 ? '▲' : '▼') + '</span>' : '') +
          (h.isMythic ? '<span class="sqmh-mythic-tag">★</span>' : '') +
          (isPicked ? '<span class="sqmh-ok">' + (pickIdx + 1) + '</span>' : '') +
          (!clsOk ? '<span class="sqmh-ban">' + FCL.ICONS.get('lock', 'ico-xs') + '</span>' : '') +
        '</div>' +
        '<div class="sqmh-name">' + h.name + '</div>' +
        '<div class="sqmh-sub" style="color:' + clsCfg.col + '">' +
          FCL.ICONS.get('cls_' + h.cls, 'ico-xs') +
          '<span>Ур.' + FCL.STATE.getEffectiveHeroLevel(h.id) + ' ★' + st.stars + '</span>' +
          (relic ? FCL.ICONS.get(relic.id, 'ico-xs') : '') +
        '</div>';
      btn.addEventListener('click', function() {
        var i = cfg.squad.indexOf(h.id);
        if (i !== -1) {
          FCL.AUDIO.click();
          self._lastPickedSquadHero = null;
          if (cfg.squad.length > 1) cfg.squad.splice(i, 1);
        } else if (cfg.squad.length < 4) {
          cfg.squad.push(h.id);
          self._lastPickedSquadHero = h.id;
          if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('anvil', 0.30, 1.18, 0, 0, 0.24);
          else if (FCL.AUDIO) FCL.AUDIO.click();
        } else {
          FCL.AUDIO.click();
          self._lastPickedSquadHero = null;
        }
        self.renderSquadPickerBody();
      });
      body.appendChild(btn);
    });

    // 6. Active Synergies Strip (compact vector pills — zero scrollbar, zero raw emojis)
    var synMeta = {
      fire_front:       { ico: 'ember',        lbl: 'Огненный Фронт: Взрыв Шлака (3 уд.)' },
      iron_bastion:     { ico: 'cls_steel',    lbl: 'Стальной Бастион: Контр-Молот щитом' },
      combo_storm:      { ico: 'duo_flame',    lbl: 'Шторм Комбо: Цепь + -1 КД + 18% ход' },
      colossus_council: { ico: 'boss_crown',   lbl: 'Совет Колоссов: +12% АТК / +10 СКР' },
      ash_wings:        { ico: 'dragon_heart', lbl: 'Крылья Пепла: +18% крит + Сфера' },
      elemental_lords:  { ico: 'cls_spirit',   lbl: 'Повелители Стихий: статусы +1 ход' },
      vanguard_forge:   { ico: 'cls_tech',     lbl: 'Авангард Горна: Залп Дрона по Метке' },
      frost_eclipse:    { ico: 'frost',        lbl: 'Ледяное Затмение: Ледяной Раскол' },
      astral_axis:      { ico: 'rune',         lbl: 'Ось Разлома: +15% Реакций / +10 СКР' },
      pantheon_forge:   { ico: 'star',         lbl: 'Пантеон Первогорна: +18% Стиль' },
      time_lords:       { ico: 'art_compass',  lbl: 'Владыки Времени: Сдвиг Часов (-1 КД)' },
      blood_ash:        { ico: 'crit_burst',   lbl: 'Кровь и Пепел: +18% крит при HP <65%' }
    };
    var syns = FCL.STATE.getActiveSynergies(cfg.squad);
    var rSets = FCL.STATE.getActiveRelicSets(cfg.squad);
    var coalInfo = FCL.STATE.getActiveCoalitions ? FCL.STATE.getActiveCoalitions(cfg.squad) : { activeList: [], harmony4: false };
    var actBan = FCL.STATE.getActiveBanner ? FCL.STATE.getActiveBanner() : null;
    var synEl = document.getElementById('sqm-synergies');
    if (synEl) {
      var pills = syns.map(function(s) {
        var sm = synMeta[s.id] || { ico: 'star', lbl: s.name.replace(/[^А-Яа-яA-Za-z0-9 %+\-/:]/g, '').trim() };
        return '<span class="syn-pill" title="' + s.desc + '">' + FCL.ICONS.get(sm.ico, 'ico-xs') + '<span>' + sm.lbl + '</span></span>';
      }).concat(rSets.map(function(rs) {
        return '<span class="syn-pill is-set" title="' + rs.desc + '">' + FCL.ICONS.get(rs.ico, 'ico-xs') + '<span>' + rs.name + ': ' + rs.short + '</span></span>';
      }));
      var actOrd = FCL.STATE.getActiveOrder ? FCL.STATE.getActiveOrder() : null;
      var luckR = FCL.STATE.getLuckRates ? FCL.STATE.getLuckRates(FCL.STATE.getLuck(cfg.squad)) : null;
      var eqCards = FCL.STATE.getEquippedCardsList ? FCL.STATE.getEquippedCardsList() : [];
      if (luckR) {
        pills.unshift('<button type="button" class="syn-pill is-luck" id="btn-sqm-cards" title="Нажми, чтобы настроить Колоду Горна">' + FCL.ICONS.get('art_compass', 'ico-xs') + '<span>КОЛОДА ' + eqCards.length + '/4</span></button>');
      }
      var isDummyTmp = (cfg.mode === 'dummy');
      var allowPactTmp = !isDummyTmp && (cfg.mode === 'tower' || cfg.mode === 'raid' || cfg.mode === 'rift' || cfg.mode === 'adventure' || Boolean(summary.bossCls));
      if (allowPactTmp && FCL.CONFIG.PACT_SEALS && FCL.CONFIG.PACT_SEALS.length) {
        var curPCnt = Array.isArray(FCL.STATE.meta.pactSeals) ? FCL.STATE.meta.pactSeals.length : 0;
        pills.push('<button type="button" class="syn-pill is-pact-toggle' + (curPCnt > 0 ? ' has-seals' : '') + (self._sqmPactExpanded ? ' is-open' : '') + '" id="btn-sqm-pact-toggle">' + FCL.ICONS.get('ember', 'ico-xs') + '<span>ПАКТ: ' + curPCnt + (self._sqmPactExpanded ? ' ▴' : ' ▾') + '</span></button>');
      }
      var shMeta = (FCL.STATE.meta && FCL.STATE.meta.styleHunt) || { streak: 0 };
      pills.push('<span class="syn-pill is-style-hunt" title="Побеждай вручную на ранг S/SS/SSS (без Автобоя): +15% лута и Сундук Мастера Стиля за 3 победы!">' + FCL.ICONS.get('star', 'ico-xs') + '<span>ОХОТА S+: ' + (shMeta.streak || 0) + '/3</span></span>');
      if (cfg && cfg.dailyOrderId && FCL.STATE.getTodayForgeOrder) {
        var dOrdP = FCL.STATE.getTodayForgeOrder();
        if (dOrdP) pills.unshift('<span class="syn-pill is-order" style="border-color:' + dOrdP.col + ';color:' + dOrdP.col + '" title="' + dOrdP.bonusDesc + ' • ' + dOrdP.enemyRule + '">' + FCL.ICONS.get(dOrdP.ico || 'ember', 'ico-xs') + '<span>' + dOrdP.name + '</span></span>');
      }
      if (coalInfo && coalInfo.harmony4 && FCL.CONFIG.COALITION_HARMONY) {
        var ch4 = FCL.CONFIG.COALITION_HARMONY;
        pills.unshift('<span class="syn-pill is-coalition is-harmony4" style="border-color:' + ch4.col + ';color:' + ch4.col + '" title="' + ch4.desc + '">' + FCL.ICONS.get(ch4.ico, 'ico-xs') + '<span>' + ch4.short + '</span></span>');
      }
      if (coalInfo && coalInfo.activeList && coalInfo.activeList.length) {
        coalInfo.activeList.forEach(function(co) {
          pills.unshift('<span class="syn-pill is-coalition" style="border-color:' + co.col + ';color:' + co.col + '" title="' + co.desc + '"><img class="hd-seal-ico" src="' + (co.sealImg || '') + '" alt=""><span>' + co.short + ' • ' + co.ruleTitle + '</span></span>');
        });
      }
      if (actOrd) {
        pills.unshift('<span class="syn-pill is-order" style="border-color:' + actOrd.col + ';color:' + actOrd.col + '" title="' + actOrd.rule1 + ' ' + actOrd.rule2 + '">' + FCL.ICONS.get(actOrd.ico, 'ico-xs') + '<span>' + actOrd.name + '</span></span>');
      }
      if (actBan) {
        pills.push('<span class="syn-pill is-ban" title="' + actBan.bannerDesc + '">' + FCL.ICONS.get(actBan.ico, 'ico-xs') + '<span>' + actBan.bannerName + '</span></span>');
      }
      synEl.innerHTML = pills.length
        ? pills.join('')
        : '<span class="syn-hint">Подбери контр-классы (▲ +25%), 3 стихии или 2 реликвии одной Школы для Синергии</span>';
      // v18.3.4: Never show Pact of the Forge risk seals on Training Dummy DPS test!
      var isDummyMode = (cfg.mode === 'dummy');
      var allowPact = !isDummyMode && (cfg.mode === 'tower' || cfg.mode === 'raid' || cfg.mode === 'rift' || cfg.mode === 'adventure' || Boolean(summary.bossCls));
      var pactBox = document.getElementById('sqm-pact-bar');
      if (!pactBox && synEl.parentNode) {
        pactBox = document.createElement('div');
        pactBox.id = 'sqm-pact-bar';
        pactBox.className = 'sqm-pact-bar';
        synEl.parentNode.insertBefore(pactBox, synEl.nextSibling);
      }
      if (pactBox) {
        if (allowPact && FCL.CONFIG.PACT_SEALS && FCL.CONFIG.PACT_SEALS.length) {
          var savedPact = Array.isArray(FCL.STATE.meta.pactSeals) ? FCL.STATE.meta.pactSeals : [];
          cfg.pactSeals = savedPact.slice();
          var pCnt = savedPact.length;
          var pGoldPct = pCnt * 25;
          var pEss = pCnt >= 4 ? 2 : (pCnt >= 2 ? 1 : 0);
          var pPity = Math.floor(pCnt / 2);
          pactBox.style.display = self._sqmPactExpanded ? 'flex' : 'none';
          pactBox.innerHTML =
            '<span class="spb-lbl" title="Пакт Горна: добровольные клейма риска ради щедрой добычи и Призма-Гаранта">ПАКТ ГОРНА:</span>' +
            FCL.CONFIG.PACT_SEALS.map(function(ps) {
              var pIcoMap = { pact_haste: 'cls_agility', pact_pierce: 'ember', pact_omen: 'essence', pact_parry: 'shield' };
              var isOn = savedPact.indexOf(ps.id) !== -1;
              return '<button type="button" class="spb-seal is-pact-chk' + (isOn ? ' on' : '') + '" data-pact="' + ps.id + '" style="--pcol:' + ps.col + '" title="' + ps.name + ': ' + ps.desc + '">' +
                '<span class="spb-chk" aria-hidden="true">' + (isOn ? '✓' : '') + '</span>' +
                FCL.ICONS.get(pIcoMap[ps.id] || 'ember', 'ico-xs') +
                '<span class="spb-txt">' + ps.short + '</span>' +
              '</button>';
            }).join('') +
            '<span class="spb-rew' + (pCnt > 0 ? ' on' : '') + '">' +
              (pCnt > 0 ? ('+' + pGoldPct + '% ЗОЛ' + (pEss ? (' • +' + pEss + '★') : '') + (pPity ? (' • +' + pPity + ' ПРИЗМА') : '')) : 'ВЫБЕРИ ПЕЧАТИ') +
            '</span>';
          var pBtns = pactBox.querySelectorAll('.spb-seal[data-pact]');
          for (var pbi = 0; pbi < pBtns.length; pbi++) {
            (function(pb) {
              pb.addEventListener('click', function() {
                var pid = pb.getAttribute('data-pact');
                var arr = Array.isArray(FCL.STATE.meta.pactSeals) ? FCL.STATE.meta.pactSeals.slice() : [];
                var pos = arr.indexOf(pid);
                if (pos >= 0) arr.splice(pos, 1); else arr.push(pid);
                FCL.STATE.meta.pactSeals = arr;
                FCL.STATE.save();
                FCL.AUDIO.click();
                self.renderSquadPickerBody();
              });
            })(pBtns[pbi]);
          }
        } else {
          cfg.pactSeals = [];
          pactBox.style.display = 'none';
          pactBox.innerHTML = '';
        }
      }
      var sqmCardsBtn = document.getElementById('btn-sqm-cards');
      if (sqmCardsBtn) {
        sqmCardsBtn.addEventListener('click', function() {
          FCL.AUDIO.click();
          self.openCardsModal(function() { self.renderSquadPickerBody(); });
        });
      }
      var sqmPactToggle = document.getElementById('btn-sqm-pact-toggle');
      if (sqmPactToggle) {
        sqmPactToggle.addEventListener('click', function() {
          FCL.AUDIO.click();
          self._sqmPactExpanded = !self._sqmPactExpanded;
          self.renderSquadPickerBody();
        });
      }
    }

    // 7. Power Duel Comparison Bar & Verdict (Training Dummy shows Record instead of fake ОПАСНО!)
    var isDummyP = (cfg.mode === 'dummy');
    var myPow = FCL.STATE.calcSquadPower(cfg.squad);
    var foePow = Math.max(1, summary.enemyPower);
    var ratio = myPow / foePow;
    var pct = Math.max(14, Math.min(86, Math.round((myPow / (myPow + foePow)) * 100)));
    var avgSqLv = cfg.squad.length
      ? Math.round(cfg.squad.reduce(function(s, hid) { return s + (FCL.STATE.getEffectiveHeroLevel ? FCL.STATE.getEffectiveHeroLevel(hid) : 1); }, 0) / cfg.squad.length)
      : 1;
    var maxFoeLv = summary.maxEnemyLv || 1;
    var lvGapUi = (!isDummyP && cfg.mode !== 'raid') ? (maxFoeLv - avgSqLv) : 0;
    var vTxt = 'РАВНЫЙ БОЙ', vCls = 'is-even';
    if (lvGapUi >= 3) {
      vTxt = 'ОПАСНО! (+' + lvGapUi + ' УР.)';
      vCls = 'is-hard';
      pct = Math.min(pct, Math.max(14, 34 - lvGapUi * 3));
    } else if (lvGapUi === 2) {
      vTxt = (ratio < 0.78) ? 'ОПАСНО! (+2 УР.)' : 'СЛОЖНО (+2 УР.)';
      vCls = (ratio < 0.78) ? 'is-hard' : 'is-warn';
    } else if (ratio >= 1.15) { vTxt = 'ПРЕВОСХОДСТВО'; vCls = 'is-win'; }
    else if (ratio < 0.72) { vTxt = 'ОПАСНО!'; vCls = 'is-hard'; }
    else if (ratio < 0.90) { vTxt = 'СЛОЖНО'; vCls = 'is-warn'; }

    var powEl = document.getElementById('sqm-power');
    if (powEl) {
      if (isDummyP) {
        var bestD = (FCL.STATE.meta && FCL.STATE.meta.bestDummyDmg) || 0;
        var bestTxt = bestD >= 1000 ? ((bestD / 1000).toFixed(1) + 'K') : String(bestD);
        powEl.innerHTML =
          '<div class="sqmp-nums">' +
            '<span class="sqmp-ally">МОЩЬ ОТРЯДА <b>' + myPow + '</b></span>' +
            '<span class="sqmp-verdict is-win">ТРЕНИРОВКА • 10 ХОДОВ</span>' +
            '<span class="sqmp-foe">РЕКОРД <b>' + bestTxt + '</b></span>' +
          '</div>' +
          '<div class="sqmp-bar"><i class="sqmp-fill is-win" style="width:100%"></i></div>';
      } else {
        powEl.innerHTML =
          '<div class="sqmp-nums">' +
            '<span class="sqmp-ally">МОЩЬ <b>' + myPow + '</b></span>' +
            '<span class="sqmp-verdict ' + vCls + '">' + vTxt + '</span>' +
            '<span class="sqmp-foe">ВРАГИ <b>' + foePow + '</b></span>' +
          '</div>' +
          '<div class="sqmp-bar"><i class="sqmp-fill ' + vCls + '" style="width:' + pct + '%"></i></div>';
      }
    }

    self._lastPickedSquadHero = null;
    var goBtn = document.getElementById('btn-sqm-go');
    if (goBtn) {
      goBtn.disabled = cfg.squad.length === 0;
      goBtn.classList.toggle('is-boss-go', !isDummyP && Boolean(summary.bossCls));
    }
  },

  launchPendingMatch() {
    var cfg = this.pendingMatch;
    if (!cfg || !cfg.squad || !cfg.squad.length) return;
    if (cfg.mode !== 'challenge') {
      FCL.STATE.meta.squad = cfg.squad.slice();
      FCL.STATE.save();
    }
    document.getElementById('squad-modal').classList.remove('open');
    var self = this;
    cfg.onFinish = function(res) { self.onBattleFinish(cfg, res); };
    var intro = (cfg.mode === 'story' && cfg.epId) ? FCL.CONFIG.BOSS_INTROS[cfg.epId] : null;
    if (intro && !FCL.STATE.meta.seenIntros[cfg.epId]) {
      FCL.STATE.meta.seenIntros[cfg.epId] = true;
      FCL.STATE.save();
      this.openBossCutscene(intro, function() {
        self.go('battle');
        FCL.BATTLE.start(cfg);
      });
      return;
    }
    this.go('battle');
    FCL.BATTLE.start(cfg);
  },

  openForgeModal() {
    if (FCL.BATTLE.phase !== 'player_input' || FCL.BATTLE.forgeCharge < FCL.BATTLE.forgeMax) return;
    var modal = document.getElementById('forge-modal');
    var body = document.getElementById('fgm-list');
    body.innerHTML = '';
    FCL.CONFIG.FORGE_BLESSINGS.forEach(function(bl) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fgm-card';
      btn.style.borderColor = bl.col;
      btn.innerHTML =
        '<div class="fgm-ico">' + FCL.ICONS.get(({ flame:'ember', aegis:'frost', anvil:'anvil', rift:'essence' })[bl.id] || 'anvil', 'ico-lg') + '</div>' +
        '<div class="fgm-name" style="color:' + bl.col + '">' + bl.name + '</div>' +
        '<div class="fgm-desc">' + bl.desc + '</div>';
      btn.addEventListener('click', function() { FCL.BATTLE.useForgeBlessing(bl.id); });
      body.appendChild(btn);
    });
    if (FCL.BATTLE && FCL.BATTLE.active) FCL.BATTLE.paused = true;
    modal.classList.add('open');
  },

  closeForgeModal() {
    document.getElementById('forge-modal').classList.remove('open');
    if (FCL.BATTLE && FCL.BATTLE.active) {
      FCL.BATTLE.paused = false;
      FCL.BATTLE.lastTs = performance.now();
    }
  },

  grantBattleRewards(cfg, stars, battleRes) {
    var m = FCL.STATE.meta;
    var lr = FCL.STATE.getLuckRates ? FCL.STATE.getLuckRates(FCL.STATE.getLuck(cfg.squadIds || m.squad)) : { lootBonusPct: 0, luck: 10 };
    var bSt = (battleRes && battleRes.stats) || {};
    var stylePct = Math.max(0, Math.round(bSt.styleLootPct || 0));
    var styleRank = bSt.peakStyleRank || 'D';
    var styleIdx = bSt.peakStyleIdx || 0;
    var styleStarEss = Math.max(0, Math.round(bSt.styleStarEss || 0));
    var pactCnt = (cfg && Array.isArray(cfg.pactSeals)) ? cfg.pactSeals.length : 0;
    var pactGoldPct = pactCnt * 25;
    var pactStarEss = pactCnt >= 4 ? 2 : (pactCnt >= 2 ? 1 : 0);
    var pactPityBonus = Math.floor(pactCnt / 2);
    var totLootPct = (lr.lootBonusPct || 0) + stylePct + pactGoldPct;
    var luckMul = 1 + totLootPct / 100;
    var smeltedGold = Math.max(0, Math.min(850, Math.round(bSt.smeltedGold || 0)));
    var gold = Math.round((cfg.rewardGold || 150) * luckMul) + smeltedGold;
    var sparks = Math.round((cfg.rewardSparks || 120) * luckMul);
    if (styleIdx >= 4 && m.stats) m.stats.sRanks = (m.stats.sRanks || 0) + 1;
    var seals = cfg.rewardSeals || 0;
    m.gold += gold;
    m.sparks += sparks;
    m.seals += seals;
    m.stats.wins = (m.stats.wins || 0) + 1;
    FCL.STATE.addPlayerXp(60 + stars * 15);
    FCL.STATE.addTributeFromWin();

    var matsGot = [];
    (cfg.rewardMats || ['ingot']).forEach(function(mid) {
      var q = 1 + (stars >= 3 ? 1 : 0);
      m.mats[mid] = (m.mats[mid] || 0) + q;
      var mc = FCL.CONFIG.MATERIALS[mid];
      if (mc) matsGot.push(FCL.ICONS.get(mid, 'ico-xs') + ' ×' + q);
    });
    var smMats = bSt.smeltedMats || {};
    Object.keys(smMats).forEach(function(smId) {
      var sq = Math.max(0, Math.min(3, Math.round(smMats[smId] || 0)));
      if (sq > 0 && FCL.CONFIG.MATERIALS[smId]) {
        m.mats[smId] = (m.mats[smId] || 0) + sq;
        matsGot.push(FCL.ICONS.get(smId, 'ico-xs') + ' ×' + sq);
      }
    });

    // v2.0.0 Monster Hunter Boss Part Break Trophy Bonus (+1 rare material per broken part, max 2)
    var partsBrokenCnt = Math.min(2, Math.max(0, Math.round(bSt.partsBroken || 0)));
    var partsTrophyMat = null;
    if (partsBrokenCnt > 0 && !cfg.isSweep && cfg.mode !== 'dummy') {
      var bgKeyT = (cfg && cfg.bg) || 'bg_lava';
      partsTrophyMat = bgKeyT === 'bg_cryo' ? 'frost'
        : ((bgKeyT === 'bg_void' || bgKeyT === 'bg_astral') ? 'essence'
          : (bgKeyT === 'bg_prime' ? 'rune' : 'core'));
      if (FCL.CONFIG.MATERIALS && FCL.CONFIG.MATERIALS[partsTrophyMat]) {
        m.mats[partsTrophyMat] = (m.mats[partsTrophyMat] || 0) + partsBrokenCnt;
      }
    }

    var shardTxt = '';
    var grantedHeroName = '';
    if (cfg.shardHero && cfg.shardQty) {
      m.heroes[cfg.shardHero].shards += cfg.shardQty;
      var hCfg = FCL.STATE.getHeroCfg(cfg.shardHero);
      shardTxt = hCfg.name + ' ×' + cfg.shardQty;
    }

    if (cfg.mode === 'story' && cfg.epId) {
      if (!cfg.isSweep && FCL.STATE.addBonusSweepCharge) FCL.STATE.addBonusSweepCharge(1);
      var smap = cfg.hard ? m.starsHard : m.starsNorm;
      smap[cfg.epId] = Math.max(smap[cfg.epId] || 0, stars);
      if (cfg.epId === 'ch1_e4') {
        m.stats.ch1Clear = 1;
        var seraSt = m.heroes && m.heroes.seraphima;
        if (seraSt && !seraSt.unlocked) {
          seraSt.unlocked = true;
          seraSt.stars = Math.max(2, seraSt.stars || 2);
          seraSt.lv = Math.max(seraSt.lv || 1, Math.min(FCL.CONFIG.MAX_LEVEL, Math.max(3, m.playerLv || 1)));
          if (m.squad && m.squad.length < 4 && m.squad.indexOf('seraphima') === -1) m.squad.push('seraphima');
          grantedHeroName = 'СЕРАФИМА';
        }
      }
      if (cfg.epId === 'ch2_e4') m.stats.ch2Clear = 1;
      if (cfg.epId === 'ch3_e4') m.stats.ch3Clear = 1;
      if (cfg.epId === 'ch4_e4') m.stats.ch4Clear = 1;
      if (cfg.epId === 'ch5_e4') m.stats.ch5Clear = 1;
      if (cfg.epId === 'ch6_e4') m.stats.ch6Clear = 1;
    }
    var wagerWon = false;
    var wagerApexGot = 0;
    if (cfg.mode === 'arena') {
      m.arenaPts = (m.arenaPts || 0) + (cfg.arenaPts || 35);
      m.arenaStreak = (m.arenaStreak || 0) + 1;
      m.arenaBestStreak = Math.max(m.arenaBestStreak || 0, m.arenaStreak);
      m.stats.arenaWins = (m.stats.arenaWins || 0) + 1;
      if (cfg.arenaWager) {
        wagerWon = true;
        m.stats.wagerWins = (m.stats.wagerWins || 0) + 1;
        if (cfg.wagerApexShards && cfg.wagerApexShards > 0 && m.heroes && m.heroes.aurelion_apex) {
          m.heroes.aurelion_apex.shards = (m.heroes.aurelion_apex.shards || 0) + cfg.wagerApexShards;
          wagerApexGot = cfg.wagerApexShards;
        }
      }
    }
    if (cfg.mode === 'tower' && cfg.towerFloor) {
      m.towerBest = Math.max(m.towerBest || 0, cfg.towerFloor);
      m.towerFloor = Math.min(FCL.CONFIG.TOWER_FLOORS.length, Math.max(m.towerFloor || 1, cfg.towerFloor + 1));
    }
    if (cfg.mode === 'adventure' && cfg.advId) {
      if (!m.adventuresCleared) m.adventuresCleared = {};
      m.adventuresCleared[cfg.advId] = true;
      m.stats.advWins = (m.stats.advWins || 0) + 1;
    }

    var xpAmt = Math.round(75 + (cfg.scale || 1) * 58 + stars * 18);
    var heroXp = FCL.STATE.grantHeroBattleXp(cfg.squadIds || m.squad, xpAmt);
    var cardDrops = FCL.STATE.rollCardDrop ? FCL.STATE.rollCardDrop(1, true) : [];
    var cardDrop = cardDrops.length ? cardDrops[0] : null;
    // v18.5.17 Daily Forge Order First-Win Bounty
    var dailyOrderReward = null;
    if (cfg && cfg.mode === 'daily' && cfg.dailyOrderId && FCL.STATE.getTodayForgeOrder && !FCL.STATE.isTodayOrderClaimed()) {
      var dOrdR = FCL.STATE.getTodayForgeOrder();
      if (dOrdR) {
        m.dailyOrder = { day: FCL.STATE.todayKey(), claimed: true };
        var dGold = dOrdR.rewardGold || 400;
        var dSeals = dOrdR.rewardSeals || 20;
        var dEss = dOrdR.rewardStarEss || 2;
        m.gold += dGold; gold += dGold;
        m.seals += dSeals; seals += dSeals;
        dailyOrderReward = { name: dOrdR.name, gold: dGold, seals: dSeals, starEss: dEss };
      }
    }

    // v18.5.17 Manual Style S+ Hunt (+15% bonus & Master Style Chest every 3 manual S+ wins!)
    var manualStyleBonus = false;
    var styleChestOpened = false;
    if (!m.styleHunt || typeof m.styleHunt !== 'object') m.styleHunt = { streak: 0, chestsOpened: 0 };
    var styleHuntStreak = m.styleHunt.streak || 0;
    var styleChestEss = 0;
    if (styleIdx >= 4 && !bSt.usedAuto && !(cfg && cfg.isPrologue) && !(cfg && cfg.mode === 'dummy')) {
      manualStyleBonus = true;
      var mBonusG = Math.round((cfg.rewardGold || 150) * 0.15);
      var mBonusS = Math.round((cfg.rewardSparks || 120) * 0.15);
      m.gold += mBonusG; gold += mBonusG;
      m.sparks += mBonusS; sparks += mBonusS;
      m.styleHunt.streak = (m.styleHunt.streak || 0) + 1;
      if (m.styleHunt.streak >= 3) {
        m.styleHunt.streak = 0;
        m.styleHunt.chestsOpened = (m.styleHunt.chestsOpened || 0) + 1;
        styleChestOpened = true;
        m.gold += 500; gold += 500;
        m.sparks += 150; sparks += 150;
        m.seals += 25; seals += 25;
        styleChestEss = 2;
      }
      styleHuntStreak = m.styleHunt.streak;
    }

    var starEss = Math.max(0, Math.round((bSt.starEssenceEarned || 0) + styleStarEss + pactStarEss + (dailyOrderReward ? dailyOrderReward.starEss : 0) + styleChestEss));
    if (starEss > 0) m.starEssence = (m.starEssence || 0) + starEss;
    if (pactPityBonus > 0) m.mythicPity = Math.min(29, (m.mythicPity || 0) + pactPityBonus);
    FCL.STATE.save();
    return { gold: gold, grantedHeroName: grantedHeroName, wagerWon: wagerWon, wagerApexGot: wagerApexGot, smeltedGold: smeltedGold, sparks: sparks, seals: seals, starEssence: starEss, pactCnt: pactCnt, pactGoldPct: pactGoldPct, pactPityBonus: pactPityBonus, styleRank: styleRank, styleIdx: styleIdx, styleLootPct: stylePct, manualStyleBonus: manualStyleBonus, styleHuntStreak: styleHuntStreak, styleChestOpened: styleChestOpened, dailyOrderReward: dailyOrderReward, partsBroken: partsBrokenCnt, partsTrophyMat: partsTrophyMat, matsGot: matsGot, shardTxt: shardTxt, heroXp: heroXp, cardDrop: cardDrop, luckBonusPct: totLootPct };
  },

  buildDefeatDiagnosis(cfg, res) {
    var st = (res && res.stats) || {};
    var um = st.unitMetrics || {};
    var rows = Object.keys(um).map(function(k) { return um[k]; });
    var totDmg = 0, totSurv = 0, totTaken = 0;
    rows.forEach(function(r) {
      totDmg += (r.dmgDealt || 0);
      totSurv += (r.healDone || 0) + (r.shieldDone || 0);
      totTaken += (r.dmgTaken || 0);
    });
    var hasBoss = false, bossId = null;
    if (cfg && cfg.waves) {
      cfg.waves.forEach(function(w) {
        (w || []).forEach(function(e) {
          var eid = typeof e === 'string' ? e : (e && e.id);
          if (eid && eid.indexOf('boss_') === 0) { hasBoss = true; bossId = eid; }
        });
      });
    }
    if (hasBoss && (st.breaks || 0) === 0 && (st.parries || 0) === 0) {
      var bTip = (FCL.CONFIG.BESTIARY || []).find(function(b) { return b.id === bossId; });
      return {
        text: 'Стойкость босса ни разу не пробита и нет парирований. ' + (bTip ? bTip.tip : 'Бей контр-классом и лови кольцо парирования!'),
        btnLabel: 'СМЕНИТЬ ОТРЯД',
        targetScreen: 'roster'
      };
    }
    if (totTaken > 0 && totSurv < Math.round(totTaken * 0.22)) {
      return {
        text: 'Отряду не хватило выживаемости (щит/хил закрыл менее 22% урона). Поставь Бастиона/Серафиму или улучши реликвии защиты.',
        btnLabel: 'К РЕЛИКВИЯМ',
        targetScreen: 'roster', openRelics: true
      };
    }
    if ((st.reactions || 0) === 0 && (st.duosUsed || 0) === 0) {
      return {
        text: 'В бою не сработала ни одна стихийная реакция или дуэт-ульта. Собери отряд под комбо (Огонь+Лёд / Яд+Пролом) для ×2 урона.',
        btnLabel: 'СОБРАТЬ КОМБО',
        targetScreen: 'roster'
      };
    }
    return {
      text: 'Не хватило урона (нанесено ' + totDmg + '). Подними уровень героев, заточи реликвии или забери бонус Цитадели.',
      btnLabel: 'УСИЛИТЬ ГЕРОЕВ',
      targetScreen: 'roster'
    };
  },

  renderBattleAnalytics(stats) {
    var box = document.getElementById('res-analytics');
    if (!box) return;
    var um = (stats && stats.unitMetrics) || {};
    var rows = Object.keys(um).map(function(k) { return um[k]; });
    if (!rows.length) {
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }
    var maxScore = 1;
    var mvpId = null, bestScore = -1;
    rows.forEach(function(r) {
      var sc = (r.dmgDealt || 0) + Math.round(((r.healDone || 0) + (r.shieldDone || 0)) * 0.9) + (r.reactions || 0) * 120;
      if (sc > bestScore) { bestScore = sc; mvpId = r.id; }
      if (r.dmgDealt > maxScore) maxScore = r.dmgDealt;
    });
    var rxTotal = (stats && stats.reactions) || 0;
    box.style.display = 'block';
    box.innerHTML =
      '<div class="ra-head"><span>АНАЛИТИКА ОТРЯДА</span>' +
        (rxTotal > 0 ? '<em>РЕАКЦИЙ: ' + rxTotal + '</em>' : '') +
      '</div>' +
      '<div class="ra-list">' + rows.map(function(r) {
        var pct = Math.max(4, Math.min(100, Math.round(((r.dmgDealt || 0) / maxScore) * 100)));
        var isMvp = (r.id === mvpId);
        var src = (FCL.STATE && FCL.STATE.getPortraitSrc) ? FCL.STATE.getPortraitSrc(r.asset) : ((FCL.CONFIG && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[r.asset]) || '');
        return '<div class="ra-row' + (isMvp ? ' is-mvp' : '') + '">' +
          '<div class="ra-av">' + (src ? '<img src="' + src + '" alt="">' : '') + (isMvp ? '<span class="ra-crown">MVP</span>' : '') + '</div>' +
          '<div class="ra-mid">' +
            '<div class="ra-top"><b>' + r.name + '</b><span>УРОН ' + (r.dmgDealt || 0) + ' • ХИЛ/ЩИТ ' + ((r.healDone || 0) + (r.shieldDone || 0)) + ' • ПОЛУЧ. ' + (r.dmgTaken || 0) + '</span></div>' +
            '<div class="ra-bar"><div class="ra-fill" style="width:' + pct + '%"></div></div>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
  },

  onBattleFinish(cfg, res) {
    var modal = document.getElementById('result-modal');
    var resCardEl = modal ? modal.querySelector('.res-card') : null;
    if (resCardEl && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS.ui_bg_victory) {
      var resTint = (res && res.win)
        ? 'linear-gradient(180deg, rgba(16,10,6,0.52) 0%, rgba(12,7,5,0.78) 52%, rgba(9,5,4,0.92) 100%)'
        : 'linear-gradient(180deg, rgba(24,7,8,0.68) 0%, rgba(14,6,6,0.86) 55%, rgba(8,4,4,0.95) 100%)';
      resCardEl.style.backgroundImage = resTint + ', url(' + FCL.CONFIG.ASSETS.ui_bg_victory + ')';
    }
    var starsEl = document.getElementById('res-stars');
    var titleEl = document.getElementById('res-title');
    var lootEl = document.getElementById('res-loot');
    var btnNext = document.getElementById('btn-res-next');
    var self = this;
    var crestEl = document.getElementById('res-crest');
    if (!crestEl && titleEl && titleEl.parentNode) {
      crestEl = document.createElement('img'); crestEl.id = 'res-crest'; crestEl.className = 'res-crest';
      titleEl.parentNode.insertBefore(crestEl, titleEl);
    }
    var radEl = document.getElementById('res-victory-radiance');
    if (!radEl && titleEl && titleEl.parentNode) {
      radEl = document.createElement('div');
      radEl.id = 'res-victory-radiance';
      radEl.className = 'res-victory-radiance';
      radEl.setAttribute('aria-hidden', 'true');
      titleEl.parentNode.insertBefore(radEl, titleEl.parentNode.firstChild);
    }
    var isWinNow = Boolean(res && res.win);
    if (radEl) radEl.classList.toggle('active', isWinNow);
    var embEl = document.getElementById('res-defeat-embers');
    if (!embEl && titleEl && titleEl.parentNode) {
      embEl = document.createElement('div'); embEl.id = 'res-defeat-embers'; embEl.className = 'res-defeat-embers'; embEl.setAttribute('aria-hidden', 'true');
      titleEl.parentNode.insertBefore(embEl, titleEl.parentNode.firstChild);
    }
    if (embEl) embEl.classList.toggle('active', !isWinNow);
    if (crestEl) {
      var isWinCrest = Boolean(res && res.win);
      var cKey = isWinCrest
        ? (FCL.CONFIG.ASSETS.ui_victory_crest ? 'ui_victory_crest' : 'ui_banner_victory')
        : (FCL.CONFIG.ASSETS.ui_defeat_crest ? 'ui_defeat_crest' : 'ui_banner_defeat');
      crestEl.classList.toggle('is-forged-win-crest', isWinCrest && cKey === 'ui_victory_crest');
      crestEl.classList.toggle('is-forged-lose-crest', !isWinCrest && cKey === 'ui_defeat_crest');
      if (FCL.CONFIG.ASSETS[cKey]) { crestEl.src = FCL.CONFIG.ASSETS[cKey]; crestEl.style.display = 'block'; }
    }
    if (FCL.AUDIO && FCL.AUDIO.setMode) FCL.AUDIO.setMode((res && res.win) ? 'victory' : 'hub');
    if (res && res.win && cfg && cfg.mode === 'arena' && cfg.arenaWager && FCL.AUDIO && FCL.AUDIO.wagerWin) FCL.AUDIO.wagerWin();
    if (FCL.MENTOR && FCL.MENTOR.react) {
      if (res && res.win) {
        if (cfg && cfg.mode === 'arena' && cfg.arenaWager) FCL.MENTOR.react('wagerWin');
        else if (cfg && cfg.mode === 'arena' && (FCL.STATE.meta.arenaStreak || 0) >= 2) FCL.MENTOR.react('arenaStreak');
        else FCL.MENTOR.react('victory');
      } else if (cfg && cfg.mode === 'arena') {
        FCL.MENTOR.react(cfg.arenaWager ? 'wagerLoss' : 'arenaLoss');
      } else {
        FCL.MENTOR.react('defeat');
      }
    }

    if (FCL.STATE.recordBattleMetrics) FCL.STATE.recordBattleMetrics(res);
    this.renderBattleAnalytics(res && res.stats);
    titleEl.classList.remove('is-raid');
    if (res.win) {
      if (res.squadIds) cfg.squadIds = res.squadIds;
      var raidRec = (cfg.mode === 'raid') ? FCL.STATE.recordRaidRun(res.raidDmg || 0, res.raidPhase || 1) : null;
      var dummyRec = (cfg.mode === 'dummy' && FCL.STATE.recordDummyDmg) ? FCL.STATE.recordDummyDmg(res.dummyDmg || 0) : null;
      var riftRec = (cfg.mode === 'rift' && FCL.STATE.recordRiftRun) ? FCL.STATE.recordRiftRun(res.riftWaves || 0) : null;
      var loot = this.grantBattleRewards(cfg, res.stars, res);
      if (loot && loot.grantedHeroName && FCL.MENTOR && FCL.MENTOR.react) {
        FCL.MENTOR.react('victory', { tag: 'НОВЫЙ БОЕЦ', text: 'Серафима встала в строй. Её свет удержит отряд в Ледяной Цитадели.' });
      }
      var xpWrap = document.getElementById('res-xp-wrap');
      if (xpWrap && loot.heroXp && loot.heroXp.length) {
        xpWrap.style.display = 'flex';
        xpWrap.innerHTML = loot.heroXp.map(function(hx) {
          var pct = Math.min(100, Math.round((hx.xp / Math.max(1, hx.need)) * 100));
          return '<div class="rxp-card' + (hx.leveledUp ? ' lvup' : '') + '">' +
            '<img class="rxp-img is-port-av" src="' + (FCL.STATE.getPortraitSrc ? FCL.STATE.getPortraitSrc(hx.asset) : FCL.CONFIG.ASSETS[hx.asset]) + '" alt="">' +
            '<div class="rxp-meta">' +
              '<div class="rxp-top"><b>' + hx.name + '</b>' + (hx.leveledUp ? ('<span class="rxp-up-inline">▲ УР.' + hx.newLv + '!</span>') : ('<span>Ур.' + hx.newLv + '</span>')) + '</div>' +
              '<div class="rxp-bar"><div class="rxp-fill" style="width:' + pct + '%"></div><em>+' + hx.gained + ' XP</em></div>' +
            '</div>' +
          '</div>';
        }).join('');
      }
      modal.classList.add('is-win');
      titleEl.textContent = 'ПОБЕДА!';
      titleEl.style.color = '#ffd826';
      var stH = '';
      for (var s = 1; s <= 3; s++) stH += '<span class="res-star' + (s <= res.stars ? ' on' : '') + '">★</span>';
      starsEl.innerHTML = stH;
      var stEl = document.getElementById('res-stats');
      if (stEl) {
        var bs = (res && res.stats) || {};
        stEl.innerHTML =
          '<div class="rs-chip">' + FCL.ICONS.get('crit_burst', 'ico-xs') + '<span>МАКС. УДАР: <b>' + (bs.maxHit || 0) + '</b></span></div>' +
          '<div class="rs-chip">' + FCL.ICONS.get('duo_flame', 'ico-xs') + '<span>КОМБО: <b>×' + Math.max(1, bs.maxCombo || 1) + '</b></span></div>' +
          '<div class="rs-chip">' + FCL.ICONS.get('orb_icon', 'ico-xs') + '<span>СФЕР: <b>' + (bs.orbsCollected || 0) + '</b></span></div>' +
          '<div class="rs-chip">' + FCL.ICONS.get('cls_steel', 'ico-xs') + '<span>БЛОКОВ: <b>' + (bs.parries || 0) + '</b></span></div>' +
          ((bs.partsBroken > 0) ? ('<div class="rs-chip">' + FCL.ICONS.get('anvil', 'ico-xs') + '<span>ЧАСТЕЙ: <b>' + bs.partsBroken + '</b></span></div>') : '') +
          ((bs.synProcs > 0) ? ('<div class="rs-chip">' + FCL.ICONS.get('ember', 'ico-xs') + '<span>СИНЕРГИЙ: <b>' + bs.synProcs + '</b></span></div>') : '') +
          ((loot && loot.styleIdx > 0) ? ('<div class="rs-chip is-style-chip' + (loot.styleIdx >= 4 ? ' is-s-plus' : '') + '">' + FCL.ICONS.get('star', 'ico-xs') + '<span>СТИЛЬ: <b>' + loot.styleRank + '</b>' + (loot.styleLootPct > 0 ? (' <em>+' + loot.styleLootPct + '%</em>') : '') + (loot.manualStyleBonus ? ' <em>РУЧН.+15%</em>' : '') + '</span></div>') : '');
        stEl.style.display = 'flex';
      }
      var cdHtml = '';
      if (loot.cardDrop && loot.cardDrop.cfg) {
        var cd = loot.cardDrop;
        var rc = FCL.CONFIG.CARD_RARITIES[cd.cfg.rar] || FCL.CONFIG.CARD_RARITIES.rare;
        cdHtml = '<div class="rl-pill card-drop" style="border-color:' + rc.col + ';color:' + rc.col + '">' +
          FCL.ICONS.get(cd.cfg.ico, 'ico-xs') + '<span class="rl-cd-name">' + cd.cfg.name + '</span>' +
          (cd.isNew ? '<b class="rl-new-badge">НОВАЯ!</b>' : ('<span class="rl-cd-qty">×' + cd.qty + '</span>' + (cd.isDouble ? '<b class="rl-new-badge">УДАЧА ×2!</b>' : ''))) +
        '</div>';
      }
      if (riftRec) {
        lootEl.innerHTML =
          '<div class="rl-pill">' + FCL.ICONS.get('essence', 'ico-xs') + ' ВОЛН: <b>' + riftRec.waves + '</b> (РЕК. ' + riftRec.best + ')</div>' +
          '<div class="rl-pill gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + riftRec.gold + '</div>' +
          '<div class="rl-pill green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' +' + riftRec.sparks + '</div>' +
          (riftRec.seals ? '<div class="rl-pill cyan">' + FCL.ICONS.get('seals', 'ico-xs') + ' +' + riftRec.seals + '</div>' : '');
        this.syncTopBar();
      } else {
        lootEl.innerHTML =
          '<div class="rl-pill gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + loot.gold + (loot.luckBonusPct ? ' <em class="rl-lk">(+' + loot.luckBonusPct + '%)</em>' : '') + '</div>' +
          '<div class="rl-pill green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' +' + loot.sparks + '</div>' +
          (loot.seals ? '<div class="rl-pill cyan">' + FCL.ICONS.get('seals', 'ico-xs') + ' +' + loot.seals + '</div>' : '') +
          (loot.matsGot.length ? '<div class="rl-pill">' + loot.matsGot.join(' ') + '</div>' : '') +
          (loot.partsBroken && loot.partsTrophyMat ? '<div class="rl-pill gold is-smelt-pill">' + FCL.ICONS.get(loot.partsTrophyMat, 'ico-xs') + ' ТРОФЕЙ СЛОМА ×' + loot.partsBroken + '</div>' : '') +
          (loot.grantedHeroName ? '<div class="rl-pill gold is-smelt-pill">' + FCL.ICONS.get('star', 'ico-xs') + ' НОВЫЙ ГЕРОЙ: ' + loot.grantedHeroName + '!</div>' : '') +
          (loot.smeltedGold ? '<div class="rl-pill gold is-smelt-pill">' + FCL.ICONS.get('anvil', 'ico-xs') + ' ВЫПЛАВКА +' + loot.smeltedGold + '</div>' : '') +
          (loot.starEssence ? '<div class="rl-pill star-ess">' + FCL.ICONS.get('star_essence', 'ico-xs') + ' +' + loot.starEssence + ' Зв. Эсс.</div>' : '') +
          (loot.dailyOrderReward ? '<div class="rl-pill is-daily-order">' + FCL.ICONS.get('ember', 'ico-xs') + ' ЗАКАЗ ДНЯ ВЫПОЛНЕН! +' + loot.dailyOrderReward.starEss + ' Зв. Эсс.</div>' : '') +
          (loot.styleChestOpened ? '<div class="rl-pill is-style-chest">' + FCL.ICONS.get('star', 'ico-xs') + ' СУНДУК МАСТЕРА СТИЛЯ! +2 Зв. Эсс. • +500 Зол.</div>' : (loot.manualStyleBonus ? '<div class="rl-pill is-style-chest">' + FCL.ICONS.get('star', 'ico-xs') + ' ОХОТА S+: ' + loot.styleHuntStreak + '/3</div>' : '')) +
          (loot.pactCnt ? '<div class="rl-pill is-pact-pill">ПАКТ ×' + loot.pactCnt + ' +' + loot.pactGoldPct + '%' + (loot.pactPityBonus ? (' • +' + loot.pactPityBonus + ' ПРИЗМА') : '') + '</div>' : '') +
          (loot.wagerWon ? '<div class="rl-pill is-wager-win">' + FCL.ICONS.get('ember', 'ico-xs') + ' СТАВКА ЧЕСТИ ×2 ВЗЯТА!</div>' : '') +
          (loot.wagerApexGot ? '<div class="rl-pill is-apex-sh">' + FCL.ICONS.get('star', 'ico-xs') + ' АУРЕЛИОН ×' + loot.wagerApexGot + '</div>' : '') +
          (loot.shardTxt ? '<div class="rl-pill pink">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + loot.shardTxt + '</div>' : '') +
          cdHtml;
      }

      // Next episode OR next Chapter button if Story!
      var chCfg = (cfg.mode === 'story' && cfg.chIdx !== undefined && FCL.CONFIG.CHAPTERS[cfg.chIdx]) ? FCL.CONFIG.CHAPTERS[cfg.chIdx] : null;
      var hasNext = Boolean(chCfg && chCfg.episodes && cfg.epIdx < chCfg.episodes.length - 1);
      var nextChIdx = (chCfg && !hasNext) ? (cfg.chIdx + 1) : -1;
      var hasNextCh = Boolean(
        nextChIdx >= 0 &&
        FCL.CONFIG.CHAPTERS[nextChIdx] &&
        FCL.STATE && FCL.STATE.isEpisodeUnlocked &&
        FCL.STATE.isEpisodeUnlocked(nextChIdx, 0, Boolean(cfg.hard))
      );
      if (raidRec) {
        titleEl.classList.add('is-raid');
        titleEl.innerHTML = FCL.ICONS.get('anvil', 'ico-md') + '<span>РЕЙД: ' + raidRec.dealt.toLocaleString('ru-RU') + ' УРОНА</span>' + (raidRec.isRecord ? '<em class="res-rec-tag">★ РЕКОРД</em>' : '');
        titleEl.style.color = '#ffd84a';
        lootEl.innerHTML =
          '<div class="rl-pill gold">' + FCL.ICONS.get('crit_burst', 'ico-xs') + ' Фаза ' + raidRec.phases + '</div>' +
          '<div class="rl-pill cyan">' + FCL.ICONS.get('star', 'ico-xs') + ' За день: ' + raidRec.todayDmg.toLocaleString('ru-RU') + '</div>' +
          (raidRec.readyChests > 0 ? ('<div class="rl-pill green">' + FCL.ICONS.get('relic', 'ico-xs') + ' Сундуков готово: ' + raidRec.readyChests + '!</div>') : '') +
          lootEl.innerHTML;
      }
      btnNext.style.display = (hasNext || hasNextCh || raidRec) ? 'inline-flex' : 'none';
      var nextLblEl = btnNext.querySelector('.cta-art-inner') || btnNext;
      if (raidRec) {
        nextLblEl.textContent = raidRec.readyChests > 0 ? ('К СУНДУКАМ (' + raidRec.readyChests + ') →') : 'К РЕЙДУ →';
      } else if (hasNextCh) {
        nextLblEl.textContent = 'ГЛАВА ' + (nextChIdx + 1) + ' →';
      } else {
        nextLblEl.textContent = 'ДАЛЬШЕ →';
      }
      btnNext.onclick = function() {
        modal.classList.remove('open');
        if (cfg.mode === 'raid') { self.go('raid'); return; }
        if (hasNextCh) {
          self.curChIdx = nextChIdx;
          self.curEpIdx = 0;
          self.curHard = cfg.hard;
        } else {
          self.curChIdx = cfg.chIdx;
          self.curEpIdx = cfg.epIdx + 1;
          self.curHard = cfg.hard;
        }
        self.go('episodes');
      };
    } else {
      // Consolation sparks on defeat so player can immediately level up
      FCL.STATE.meta.sparks += 60;
      FCL.STATE.meta.gold += 50;
      FCL.STATE.save();
      if (cfg.mode === 'arena') { FCL.STATE.meta.arenaStreak = 0; FCL.STATE.meta.arenaWager = false; FCL.STATE.save(); }
      modal.classList.remove('is-win');
      var xpW2 = document.getElementById('res-xp-wrap'); if (xpW2) xpW2.style.display = 'none';
      var stEl2 = document.getElementById('res-stats');
      var diag = this.buildDefeatDiagnosis(cfg, res);
      if (stEl2 && diag) {
        stEl2.style.display = 'flex';
        stEl2.innerHTML =
          '<div class="res-diag">' +
            '<div class="rd-tag">' + ((cfg && cfg.arenaWager) ? 'СТАВКА ЧЕСТИ СГОРЕЛА • СЕРИЯ 0' : 'ДИАГНОЗ БОЯ') + '</div>' +
            '<div class="rd-text">' + diag.text + '</div>' +
            '<button type="button" class="cbtn cbtn-gold rd-btn" id="btn-res-diag-go">' + diag.btnLabel + '</button>' +
          '</div>';
        var dBtn = document.getElementById('btn-res-diag-go');
        if (dBtn) {
          dBtn.onclick = function() {
            modal.classList.remove('open');
            if (diag.openRelics && self.openRelicModal) {
              var leadId = (cfg && cfg.squad && cfg.squad[0]) || (FCL.STATE.meta && FCL.STATE.meta.squad && FCL.STATE.meta.squad[0]) || 'bastion';
              self.openRelicModal(leadId);
            } else {
              self.go(diag.targetScreen || 'roster');
            }
          };
        }
      } else if (stEl2) {
        stEl2.style.display = 'none';
      }
      titleEl.innerHTML = FCL.ICONS.get('skull', 'ico-md') + '<span>ПОРАЖЕНИЕ</span>';
      titleEl.style.color = '#ff4f62';
      starsEl.innerHTML = '<span class="res-star">★</span><span class="res-star">★</span><span class="res-star">★</span>';
      lootEl.innerHTML = '<div class="rl-pill gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +50</div><div class="rl-pill green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' +60</div>';
      btnNext.style.display = 'none';
    }

    document.getElementById('btn-res-retry').onclick = function() {
      modal.classList.remove('open');
      FCL.BATTLE.start(cfg);
    };
    document.getElementById('btn-res-exit').onclick = function() {
      modal.classList.remove('open');
      self.go(cfg.mode === 'rift' ? 'modes' : cfg.mode === 'dummy' ? 'base' : cfg.mode === 'story' ? 'episodes' : (cfg.mode === 'arena' ? 'arena' : (cfg.mode === 'daily' ? 'daily' : (cfg.mode === 'tower' ? 'tower' : (cfg.mode === 'adventure' ? 'adventures' : (cfg.mode === 'raid' ? 'raid' : (cfg.mode === 'prologue' ? 'modes' : 'challenges')))))));
    };

    var outro = (res && res.win && cfg.mode === 'story' && cfg.epId && FCL.CONFIG.BOSS_OUTROS) ? FCL.CONFIG.BOSS_OUTROS[cfg.epId] : null;
    if (outro && !FCL.STATE.meta.seenOutros[cfg.epId]) {
      FCL.STATE.meta.seenOutros[cfg.epId] = true;
      FCL.STATE.save();
      this.openBossCutscene(outro, function() { modal.classList.add('open'); }, { isOutro: true, btnText: 'К НАГРАДАМ ▸' });
    } else {
      modal.classList.add('open');
    }
  },

  syncLoginBadge() {
    var dot = document.getElementById('dot-top-login');
    if (!dot || !FCL.STATE || !FCL.STATE.getLoginState) return;
    var st = FCL.STATE.getLoginState();
    dot.classList.toggle('hidden', !st.canClaim);
  },

  openLoginModal() {
    var modal = document.getElementById('login-modal');
    if (!modal || !FCL.STATE || !FCL.STATE.getLoginState) return;
    var self = this;
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};

    function doClaim() {
      var res = FCL.STATE.claimLoginReward();
      if (!res.ok) { self.showToast(res.msg, '#ff6b80'); return; }
      if (FCL.AUDIO.trophyFanfare) FCL.AUDIO.trophyFanfare(); else FCL.AUDIO.win();
      if (self.triggerLootShower) self.triggerLootShower();
      self.showToast('ДЕНЬ ' + res.day + ': ' + res.reward.title, res.reward.col || '#ffd84a');
      self.syncTopBar();
      self.syncLoginBadge();
      renderLogin();
      if (res.reward.freeGrandPack) {
        setTimeout(function() {
          modal.classList.remove('open');
          self.openPackModal('grand');
        }, 420);
      }
    }

    function buildRewardChips(r) {
      var chips = [];
      if (r.gold > 0) chips.push('<span class="lg-chip">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + r.gold + '</span>');
      if (r.sparks > 0) chips.push('<span class="lg-chip">' + FCL.ICONS.get('sparks', 'ico-xs') + ' +' + r.sparks + '</span>');
      if (r.seals > 0) chips.push('<span class="lg-chip">' + FCL.ICONS.get('seals', 'ico-xs') + ' +' + r.seals + '</span>');
      if (r.mat && r.matQty) {
        var mForms = {
          ingot: ['Слиток', 'Слитка', 'Слитков'],
          core: ['Ядро', 'Ядра', 'Ядер'],
          rune: ['Руна', 'Руны', 'Рун'],
          ember: ['Уголь', 'Угля', 'Углей'],
          frost: ['Кристалл', 'Кристалла', 'Кристаллов'],
          essence: ['Эссенция', 'Эссенции', 'Эссенций']
        };
        var nM = Math.abs(r.matQty) % 100;
        var n1 = nM % 10;
        var fIdx = (nM > 10 && nM < 20) ? 2 : (n1 === 1 ? 0 : (n1 >= 2 && n1 <= 4 ? 1 : 2));
        var mCfg = (FCL.CONFIG.MATERIALS && FCL.CONFIG.MATERIALS[r.mat]) || null;
        var mLbl = mForms[r.mat] ? mForms[r.mat][fIdx] : (mCfg ? mCfg.name.split(' ')[0] : '');
        chips.push('<span class="lg-chip">' + FCL.ICONS.get(r.mat, 'ico-xs') + ' +' + r.matQty + (mLbl ? (' ' + mLbl) : '') + '</span>');
      }
      if (r.blueprint) chips.push('<span class="lg-chip is-gold">' + FCL.ICONS.get('anvil', 'ico-xs') + ' Чертёж</span>');
      if (r.shardHero && r.shardQty) {
        var hCfg = FCL.STATE.getHeroCfg ? FCL.STATE.getHeroCfg(r.shardHero) : null;
        chips.push('<span class="lg-chip is-gold">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + (hCfg ? hCfg.name : 'Осколки') + ' ×' + r.shardQty + '</span>');
      }
      return chips.join('');
    }

    function buildDayVisual(r) {
      if (r.day === 4 && A.port_valkyrie) {
        return '<div class="lg-art-box is-port"><img src="' + A.port_valkyrie + '" alt=""><em class="lg-qty-tag">×' + (r.shardQty || 5) + '</em></div>';
      }
      if (r.blueprint && A.ui_card_art_hammer) {
        return '<div class="lg-art-box"><img src="' + A.ui_card_art_hammer + '" alt=""><em class="lg-qty-tag">ЧЕРТ.</em></div>';
      }
      if (r.mat === 'core' && A.ui_card_art_colossus_heart) {
        return '<div class="lg-art-box"><img src="' + A.ui_card_art_colossus_heart + '" alt=""><em class="lg-qty-tag">×' + (r.matQty || 4) + '</em></div>';
      }
      var mainQty = r.gold > 0 ? ('+' + r.gold) : (r.seals > 0 ? ('+' + r.seals) : '');
      return '<div class="lg-ico-medal">' + FCL.ICONS.get(r.ico || 'gold', 'ico-md') + (mainQty ? ('<em class="lg-qty-tag">' + mainQty + '</em>') : '') + '</div>';
    }

    function renderLogin() {
      var st = FCL.STATE.getLoginState();
      var list = (FCL.CONFIG && FCL.CONFIG.LOGIN_REWARDS) || [];
      var pill = document.getElementById('lg-streak-pill');
      if (pill) pill.textContent = 'ДЕНЬ ' + (st.canClaim ? st.nextDay : st.day) + '/7';
      var grid = document.getElementById('lg-grid');
      if (grid) {
        var firstSix = list.filter(function(r) { return r.day < 7; });
        var daySeven = list.find(function(r) { return r.day === 7; });

        var sixHtml = firstSix.map(function(r) {
          var isDone = st.canClaim ? (r.day < st.nextDay && st.day > 0 && st.day < 7) : (r.day <= st.day);
          var isNow = st.canClaim && (r.day === st.nextDay);
          return '<div class="lg-day is-forged-day' + (isDone ? ' is-done' : '') + (isNow ? ' is-now' : '') + '" data-lg-day="' + r.day + '">' +
            '<div class="lg-day-top">' +
              '<span class="lg-badge">' + r.badge + '</span>' +
              '<span class="lg-st-dot">' + (isDone ? '✓' : (isNow ? '★' : '')) + '</span>' +
            '</div>' +
            buildDayVisual(r) +
            '<div class="lg-chips-row">' + buildRewardChips(r) + '</div>' +
            '<span class="lg-st">' + (isDone ? 'ПОЛУЧЕНО' : (isNow ? 'ЗАБРАТЬ!' : 'ДЕНЬ ' + r.day)) + '</span>' +
          '</div>';
        }).join('');

        var sevenHtml = '';
        if (daySeven) {
          var isDone7 = st.canClaim ? false : (st.day >= 7);
          var isNow7 = st.canClaim && (st.nextDay === 7);
          var chArt = A.ui_chest_grand || A.ui_card_art_soul_chalice || '';
          var drPort = A.port_dragon || '';
          sevenHtml =
            '<div class="lg-day is-day7 is-forged-day7' + (isDone7 ? ' is-done' : '') + (isNow7 ? ' is-now' : '') + '" data-lg-day="7">' +
              '<img class="lg-d7-frame" src="assets/ui/hall_plaque_frame.webp" alt="" draggable="false">' +
              '<div class="lg-d7-inner">' +
                '<span class="lg-d7-kicker">ДЕНЬ 7 • ГЛАВНАЯ НАГРАДА</span>' +
                '<div class="lg-d7-showcase">' +
                  (chArt ? '<img class="lg-d7-chest" src="' + chArt + '" alt="">' : '') +
                  (drPort ? '<div class="lg-d7-hero"><img src="' + drPort + '" alt=""><em>×' + (daySeven.shardQty || 6) + '</em></div>' : '') +
                '</div>' +
                '<div class="lg-d7-title">КОРОЛЕВСКИЙ СУНДУК ×5</div>' +
                '<div class="lg-chips-row is-d7">' + buildRewardChips(daySeven) + '</div>' +
                '<span class="lg-st">' + (isDone7 ? '✓ ПОЛУЧЕНО' : (isNow7 ? '★ ЗАБРАТЬ НАГРАДУ!' : 'НАГРАДА 7-ГО ДНЯ')) + '</span>' +
              '</div>' +
            '</div>';
        }

        grid.innerHTML =
          '<div class="lg-six-col">' + sixHtml + '</div>' +
          '<div class="lg-seven-col">' + sevenHtml + '</div>';

        var activeCard = grid.querySelector('.lg-day.is-now');
        if (activeCard) {
          activeCard.style.cursor = 'pointer';
          activeCard.onclick = doClaim;
        }
      }

      var btn = document.getElementById('btn-lg-claim');
      var lbl = document.getElementById('lg-claim-lbl');
      if (btn) {
        btn.disabled = !st.canClaim;
        var btnTxt = st.canClaim ? ('ЗАБРАТЬ НАГРАДУ • ДЕНЬ ' + st.nextDay) : 'ПОЛУЧЕНО СЕГОДНЯ ✓';
        if (lbl) lbl.textContent = btnTxt;
        else btn.textContent = btnTxt;
        btn.onclick = doClaim;
      }
    }
    var closeBtn = document.getElementById('btn-lg-close');
    if (closeBtn) closeBtn.onclick = function() { FCL.AUDIO.click(); modal.classList.remove('open'); };
    renderLogin();
    modal.classList.add('open');
  },

  _codexTab: 'bestiary',

  openCodexModal(tab) {
    if (tab) this._codexTab = tab;
    var modal = document.getElementById('codex-modal');
    if (!modal) return;
    var self = this;
    var tBest = document.getElementById('cx-tab-bestiary');
    var tReac = document.getElementById('cx-tab-reactions');

    function renderCodex() {
      var body = document.getElementById('cx-body');
      if (!body) return;
      if (tBest) tBest.classList.toggle('active', self._codexTab === 'bestiary');
      if (tReac) tReac.classList.toggle('active', self._codexTab === 'reactions');

      if (self._codexTab === 'reactions') {
        var rxs = (FCL.CONFIG && FCL.CONFIG.ELEMENTAL_REACTIONS) || [];
        var sts = (FCL.CONFIG && FCL.CONFIG.STATUSES) || {};
        body.innerHTML =
          '<div class="cx-note">Накладывай на врага два противоположных статуса подряд — они мгновенно взрываются Стихийной Реакцией!</div>' +
          '<div class="cx-rx-grid">' + rxs.map(function(rx) {
            var sA = sts[rx.statuses[0]] || { name: rx.statuses[0], col: '#ffd84a' };
            var sB = sts[rx.statuses[1]] || { name: rx.statuses[1], col: '#38e8ff' };
            return '<div class="cx-rx-card" style="border-color:' + rx.col + '">' +
              '<div class="cx-rx-top">' +
                '<span class="cx-st-pill" style="border-color:' + sA.col + ';color:' + sA.col + '">' + sA.name + '</span>' +
                '<span class="cx-plus">+</span>' +
                '<span class="cx-st-pill" style="border-color:' + sB.col + ';color:' + sB.col + '">' + sB.name + '</span>' +
                '<span class="cx-eq">⇒</span>' +
                '<b class="cx-rx-name" style="color:' + rx.col + '">' + rx.word + '</b>' +
              '</div>' +
              '<div class="cx-rx-desc">' + rx.desc + '</div>' +
            '</div>';
          }).join('') + '</div>';
      } else {
        var enemies = (FCL.CONFIG && FCL.CONFIG.ENEMIES) || {};
        var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
        var keys = Object.keys(enemies).filter(function(k) { return k !== 'dummy' && !(enemies[k] && enemies[k].isArenaHero); });
        var seenCnt = 0;
        var cardsHtml = keys.map(function(k) {
          var e = enemies[k];
          var isSeen = FCL.STATE && FCL.STATE.isEnemySeen ? FCL.STATE.isEnemySeen(k) : true;
          if (isSeen) seenCnt++;
          var cls = (FCL.CONFIG.CLASSES && FCL.CONFIG.CLASSES[e.cls]) || { name: e.cls, col: '#ffd84a' };
          var hasEnr = Boolean(isSeen && e.isBoss && A[e.asset + '_enrage']);
          var imgUrl = A[e.asset] || '';
          var chNum = FCL.STATE && FCL.STATE.getEnemyFirstChapter ? FCL.STATE.getEnemyFirstChapter(k) : 1;
          if (!isSeen) {
            return '<div class="cx-mob-card is-unseen' + (e.isBoss ? ' is-boss' : '') + '" data-cxmob="' + k + '">' +
              '<div class="cx-mob-art">' +
                (imgUrl ? '<img class="cx-mob-img is-sil" src="' + imgUrl + '" alt="">' : '') +
                '<img class="cx-lock-chains" src="assets/ui/boss_lock_chains.webp" alt="" draggable="false">' +
                (e.isBoss ? '<span class="cx-boss-tag">БОСС</span>' : '') +
              '</div>' +
              '<div class="cx-mob-info">' +
                '<div class="cx-mob-name">??? <span style="color:#8f7c68">• НЕИЗВЕСТНО</span></div>' +
                '<div class="cx-mob-stats">HP ??? • АТК ??? • ЗАЩ ??? • СКР ???</div>' +
                '<div class="cx-mob-skills"><span>Встретится в Главе ' + chNum + '</span></div>' +
              '</div>' +
            '</div>';
          }
          return '<div class="cx-mob-card' + (e.isBoss ? ' is-boss' : '') + '" data-cxmob="' + k + '">' +
            '<div class="cx-mob-art">' +
              (imgUrl ? '<img class="cx-mob-img" src="' + imgUrl + '" data-base="' + imgUrl + '"' + (hasEnr ? (' data-enr="' + A[e.asset + '_enrage'] + '"') : '') + ' alt="">' : '') +
              (e.isBoss ? '<span class="cx-boss-tag">БОСС</span>' : '') +
              (hasEnr ? '<button type="button" class="cx-enr-btn" data-toggle-enr="1">ЯРОСТЬ</button>' : '') +
            '</div>' +
            '<div class="cx-mob-info">' +
              '<div class="cx-mob-name">' + e.name + ' <span style="color:' + cls.col + '">• ' + cls.name + '</span></div>' +
              '<div class="cx-mob-stats">HP ' + e.hp + ' • АТК ' + e.atk + ' • ЗАЩ ' + e.def + ' • СКР ' + e.spd + '</div>' +
              '<div class="cx-mob-skills">' + (e.skills || []).map(function(sk) { return '<span>' + sk.name + '</span>'; }).join('') + '</div>' +
            '</div>' +
          '</div>';
        }).join('');
        body.innerHTML = '<div class="cx-note">Изучено противников: <b>' + seenCnt + '/' + keys.length + '</b> — новые записи открываются при встрече в бою.</div><div class="cx-best-grid">' + cardsHtml + '</div>';

        var enrBtns = body.querySelectorAll('[data-toggle-enr]');
        for (var ebi = 0; ebi < enrBtns.length; ebi++) {
          (function(btn) {
            btn.addEventListener('click', function() {
              FCL.AUDIO.click();
              var card = btn.parentNode;
              while (card && (!card.classList || !card.classList.contains('cx-mob-card'))) card = card.parentNode;
              var img = card && card.querySelector('.cx-mob-img');
              if (!img) return;
              var on = btn.classList.toggle('on');
              img.src = on ? img.getAttribute('data-enr') : img.getAttribute('data-base');
              btn.textContent = on ? 'ФАЗА 2' : 'ЯРОСТЬ';
            });
          })(enrBtns[ebi]);
        }
      }
    }

    if (tBest) tBest.onclick = function() { FCL.AUDIO.click(); self._codexTab = 'bestiary'; renderCodex(); };
    if (tReac) tReac.onclick = function() { FCL.AUDIO.click(); self._codexTab = 'reactions'; renderCodex(); };
    var closeBtn = document.getElementById('btn-cx-close');
    if (closeBtn) closeBtn.onclick = function() { FCL.AUDIO.click(); modal.classList.remove('open'); };
    renderCodex();
    modal.classList.add('open');
  },

  // Stage 7.4: Tactical Battle Target & Boss Inspect Modal (live stats, forged status atlas icons, boss parts & Phase 2 threats!)
  closeInspectModal() {
    var modal = document.getElementById('inspect-modal');
    if (modal) modal.classList.remove('open');
    if (FCL.BATTLE && FCL.BATTLE.active) {
      FCL.BATTLE.paused = false;
      FCL.BATTLE.lastTs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    }
  },

  openInspectModal(unitUid) {
    var modal = document.getElementById('inspect-modal');
    if (!modal || !FCL.BATTLE || !FCL.BATTLE.active) return;
    var self = this;
    var enemies = (FCL.BATTLE.enemies || []).filter(function(u) { return u && u.alive; });
    var heroes = (FCL.BATTLE.heroes || []).filter(function(u) { return u && u.alive; });
    var allUnits = enemies.concat(heroes);
    if (!allUnits.length) return;

    var curUnit = null;
    if (unitUid) {
      curUnit = allUnits.find(function(u) { return u.uid === unitUid; }) || null;
    }
    if (!curUnit && FCL.BATTLE.selectedEnemy && FCL.BATTLE.selectedEnemy.alive) {
      curUnit = FCL.BATTLE.selectedEnemy;
    }
    if (!curUnit) {
      curUnit = enemies.find(function(u) { return u.isBoss; }) || enemies[0] || heroes[0];
    }

    var titleEl = document.getElementById('ins-title');
    var tabsEl = document.getElementById('ins-tabs');
    var bodyEl = document.getElementById('ins-body');
    var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
    var stPosMap = {
      burn: '0% 0%', freeze: '33.33% 0%', poison: '66.67% 0%', stun: '100% 0%',
      break: '0% 50%', mark: '33.33% 50%', taunt: '66.67% 50%', atkUp: '100% 50%',
      defUp: '0% 100%', weak: '33.33% 100%', healCut: '66.67% 100%'
    };
    var clsCounterMap = { might: 'steel', tech: 'might', spirit: 'tech', agility: 'spirit', steel: 'agility' };

    if (titleEl) {
      titleEl.textContent = curUnit.isBoss ? 'ДОСЬЕ КОЛОССА В БОЮ' : (curUnit.side === 'enemy' ? 'ОСМОТР ВРАГА' : 'ОСМОТР ГЕРОЯ');
    }

    if (tabsEl) {
      tabsEl.innerHTML = allUnits.map(function(u) {
        var isAct = (u.uid === curUnit.uid);
        var clsT = u.isBoss ? ' is-boss' : (u.side === 'hero' ? ' is-hero' : '');
        var tag = u.isBoss ? 'БОСС: ' : (u.side === 'hero' ? '' : '');
        return '<button type="button" class="ins-tab' + clsT + (isAct ? ' active' : '') + '" data-uid="' + u.uid + '">' +
          tag + u.name + '</button>';
      }).join('');
      Array.prototype.slice.call(tabsEl.querySelectorAll('.ins-tab')).forEach(function(tb) {
        tb.onclick = function() {
          if (FCL.AUDIO) FCL.AUDIO.click();
          self.openInspectModal(tb.getAttribute('data-uid'));
        };
      });
    }

    if (bodyEl) {
      var clsCfg = (FCL.CONFIG.CLASSES && FCL.CONFIG.CLASSES[curUnit.cls]) || { name: 'Боец', col: '#ffd84a' };
      var cntClsId = clsCounterMap[curUnit.cls] || 'might';
      var cntCls = (FCL.CONFIG.CLASSES && FCL.CONFIG.CLASSES[cntClsId]) || { name: 'Мощь' };
      var sprUrl = A[curUnit.asset] || A.tank || '';
      var hpPct = Math.max(0, Math.min(100, Math.round((curUnit.hp / Math.max(1, curUnit.maxHp)) * 100)));
      var isVoidShr = Boolean(curUnit.isBoss && curUnit.id === 'boss_void' && (FCL.BATTLE.voidShroudT || 0) > 0);
      var hpStr = isVoidShr ? '??? / ??? (ПЕЛЕНА)' : (curUnit.hp + ' / ' + curUnit.maxHp + (curUnit.shield > 0 ? (' (+' + curUnit.shield + ' ЩИТ)') : ''));

      var extraChips = '';
      if (curUnit.isBoss) {
        extraChips += '<span class="ins-chip">' + FCL.ICONS.get('titan_shield', 'ico-xs') + ' Стойкость ' + (curUnit.broken ? 'ПРОБИТ!' : (curUnit.breakPts + '/' + curUnit.maxBreak)) + '</span>';
        if (curUnit.enraged) extraChips += '<span class="ins-chip is-rage">ФАЗА 2 • ЯРОСТЬ</span>';
        if ((curUnit.bossEscalation || 0) > 0) extraChips += '<span class="ins-chip is-rage">ЭСКАЛАЦИЯ ×' + curUnit.bossEscalation + '</span>';
      }

      // Active statuses with exact forged status_icons_atlas sprites!
      var stList = curUnit.statuses || [];
      var stHtml = stList.length
        ? stList.map(function(st) {
            var sc = (FCL.CONFIG.STATUSES && FCL.CONFIG.STATUSES[st.id]) || { name: st.id, col: '#ffd84a', desc: '' };
            var icoHtml = stPosMap[st.id]
              ? ('<span class="st-atl-ico" style="background-position:' + stPosMap[st.id] + '" aria-hidden="true"></span>')
              : '';
            return '<div class="ins-st-item">' + icoHtml +
              '<b style="color:' + sc.col + '">' + sc.name + '</b>' +
              '<span>— ' + sc.desc + '</span>' +
              '<span class="ins-st-dur">' + (st.dur || 1) + ' х.</span>' +
            '</div>';
          }).join('')
        : '<div class="ins-empty">Активных эффектов и дебаффов нет.</div>';

      // Boss destructible parts with 1-tap target focus!
      var partsSecHtml = '';
      if (curUnit.isBoss && curUnit.parts && curUnit.parts.length) {
        var pRows = curUnit.parts.map(function(pt, pi) {
          var isFoc = (curUnit.targetPartIdx === pi && !pt.broken);
          var pHpTxt = pt.broken ? 'СЛОМАНО ✓' : (pt.hp + ' / ' + pt.maxHp + ' HP');
          var btnH = pt.broken
            ? '<span class="ins-chip is-cnt">СЛОМАНО</span>'
            : '<button type="button" class="ins-part-foc' + (isFoc ? ' is-active' : '') + '" data-pidx="' + pi + '">' + (isFoc ? '◎ В ПРИЦЕЛЕ' : 'ПРИЦЕЛ ◎') + '</button>';
          return '<div class="ins-part-row' + (pt.broken ? ' is-broken' : '') + '">' +
            '<div class="ins-part-info"><b>' + pt.name + '</b> • ' + pHpTxt + '<small>' + (pt.breakDesc || '') + '</small></div>' +
            btnH +
          '</div>';
        }).join('');
        partsSecHtml = '<div class="ins-sec"><div class="ins-sec-hdr">РАЗРУШАЕМЫЕ ЧАСТИ КОЛОССА</div><div class="ins-part-list">' + pRows + '</div></div>';
      }

      // Skills list (clearly flagging Phase 2 signature attacks & cooldowns!)
      var skRows = (curUnit.skills || []).map(function(sk, si) {
        var cd = (curUnit.cds && curUnit.cds[si]) || 0;
        var isP2 = Boolean(sk.phase2Only);
        var p2Locked = Boolean(isP2 && !curUnit.enraged);
        var tags = [];
        if (isP2) tags.push('<span class="ins-sk-tag is-p2">' + (p2Locked ? 'ФАЗА 2 (ЗАКРЫТО)' : 'ФАЗА 2 • АКТИВНО') + '</span>');
        if (sk.aoe || sk.target === 'all_enemies') tags.push('<span class="ins-sk-tag">АОЕ</span>');
        if (sk.shieldPierce) tags.push('<span class="ins-sk-tag">ПРОБОЙ ЩИТА ' + Math.round(sk.shieldPierce * 100) + '%</span>');
        if (curUnit.side === 'enemy' && curUnit.isBoss && !curUnit.isDummy && si > 0) tags.push('<span class="ins-sk-tag">ПАРИРОВАТЬ!</span>');
        var cdTxt = p2Locked ? '≤50% HP' : (cd > 0 ? ('КД: ' + cd + ' х.') : 'ГОТОВО');
        var descParts = [];
        if (sk.desc) {
          descParts.push(sk.desc);
        } else {
          if (sk.mult) descParts.push('Урон ×' + Number(sk.mult).toFixed(2));
          if (sk.shieldPct) descParts.push('Щит +' + Math.round(sk.shieldPct * 100) + '% HP');
          if (sk.apply && FCL.CONFIG.STATUSES[sk.apply.id]) descParts.push('Статус: ' + FCL.CONFIG.STATUSES[sk.apply.id].name + ' (' + Math.round((sk.apply.chance || 1) * 100) + '%)');
          if (sk.apply2 && FCL.CONFIG.STATUSES[sk.apply2.id]) descParts.push('+' + FCL.CONFIG.STATUSES[sk.apply2.id].name);
          if (sk.tmDrain) descParts.push('Срез хода −' + Math.round(sk.tmDrain * 100) + '%');
          if (sk.stripHeroShield) descParts.push('Срыв щитов −' + Math.round(sk.stripHeroShield * 100) + '%');
          if (sk.selfHealPct) descParts.push('Отхил +' + Math.round(sk.selfHealPct * 100) + '% HP');
          if (sk.selfTmBoost) descParts.push('Ускорение +' + Math.round(sk.selfTmBoost * 100) + '% хода');
          if (curUnit.side === 'enemy' && curUnit.isBoss && !curUnit.isDummy && si > 0) descParts.push('Без парирования: ×1.78, 55% пробоя щита и Рана (−50% хила)');
        }
        return '<div class="ins-sk-row' + (isP2 ? ' is-p2' : '') + '">' +
          '<div class="ins-sk-top"><b>' + sk.name + '</b>' + tags.join('') + '<span class="ins-sk-tag is-cd">' + cdTxt + '</span></div>' +
          '<div>' + descParts.join(' • ') + '</div>' +
        '</div>';
      }).join('');

      bodyEl.innerHTML =
        '<div class="ins-top">' +
          '<div class="ins-port"><img src="' + sprUrl + '" alt=""></div>' +
          '<div class="ins-meta">' +
            '<div class="ins-name-row">' +
              '<span class="ins-name">' + curUnit.name + '</span>' +
              '<span class="ins-chip">УР.' + (curUnit.lv || 1) + '</span>' +
              '<span class="ins-chip">' + FCL.ICONS.get('cls_' + curUnit.cls, 'ico-xs') + ' ' + clsCfg.name + '</span>' +
              (curUnit.side === 'enemy' ? ('<span class="ins-chip is-cnt">Контр: ' + cntCls.name + ' ▲</span>') : '') +
              extraChips +
            '</div>' +
            '<div class="ins-hp-bar"><div class="ins-hp-fill' + (curUnit.side === 'hero' ? ' is-hero' : '') + '" style="width:' + hpPct + '%"></div><span class="ins-hp-txt">' + hpStr + '</span></div>' +
            '<div class="ins-stats">' +
              '<span>АТК <b>' + (curUnit.atk || 0) + '</b></span>' +
              '<span>ЗАЩ <b>' + (curUnit.def || 0) + '</b></span>' +
              '<span>СКР <b>' + (curUnit.spd || 0) + '</b></span>' +
              '<span>ХОД <b>' + Math.round(curUnit.tm || 0) + '%</b></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ins-sec"><div class="ins-sec-hdr">АКТИВНЫЕ СТАТУСЫ (' + stList.length + ')</div><div class="ins-st-list">' + stHtml + '</div></div>' +
        partsSecHtml +
        '<div class="ins-sec"><div class="ins-sec-hdr">УМЕНИЯ И УГРОЗЫ</div><div class="ins-sk-list">' + skRows + '</div></div>';

      Array.prototype.slice.call(bodyEl.querySelectorAll('.ins-part-foc')).forEach(function(btnP) {
        btnP.onclick = function() {
          var pIdx = parseInt(btnP.getAttribute('data-pidx'), 10);
          if (!isNaN(pIdx) && FCL.BATTLE.selectBossPart) {
            FCL.BATTLE.selectBossPart(pIdx, false);
            if (FCL.AUDIO) FCL.AUDIO.click();
            self.openInspectModal(curUnit.uid);
          }
        };
      });
    }

    FCL.BATTLE.paused = true;
    modal.classList.add('open');
  },

  openRiftBlessingModal(nextWave, onPick) {
    var modal = document.getElementById('rift-blessing-modal');
    var grid = document.getElementById('rb-grid');
    var title = document.getElementById('rb-title');
    var subEl = modal ? modal.querySelector('.rb-sub') : null;
    if (!modal || !grid) { if (onPick) onPick('rift_atk'); return; }
    var isMythicAltarWave = Boolean(nextWave >= 3 && (nextWave % 3 === 0) && FCL.CONFIG && FCL.CONFIG.RIFT_MYTHIC_ALTARS && FCL.CONFIG.RIFT_MYTHIC_ALTARS.length);
    if (title) title.textContent = isMythicAltarWave ? ('ПРОКЛЯТЫЙ АЛТАРЬ МИФИКОВ • ВОЛНА ' + nextWave) : ('БЛАГОСЛОВЕНИЕ РАЗЛОМА • ВОЛНА ' + nextWave);
    if (subEl) subEl.textContent = isMythicAltarWave ? 'Выбери сделку одного из 3 Богов Первогорна — огромный риск ради сломанной силы до конца забега:' : 'Выбери 1 из 3 усилений Горна для следующего боя:';
    var rbCard = modal.querySelector('.rb-card');
    if (rbCard && FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS.ui_bg_rift) {
      rbCard.style.backgroundImage = 'linear-gradient(180deg, rgba(16,6,28,0.42) 0%, rgba(10,4,18,0.76) 100%), url(' + FCL.CONFIG.ASSETS.ui_bg_rift + ')';
      rbCard.style.backgroundSize = 'cover';
      rbCard.style.backgroundPosition = 'center';
    }
    if (isMythicAltarWave) {
      grid.innerHTML = '';
      FCL.CONFIG.RIFT_MYTHIC_ALTARS.forEach(function(al) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rb-opt is-mythic-altar';
        btn.style.borderColor = al.col;
        var pSrc = (FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[al.port]) || '';
        btn.innerHTML =
          '<span class="rb-altar-tag" style="border-color:' + al.col + ';color:' + al.col + '">✦ СДЕЛКА МИФИКА</span>' +
          (pSrc ? ('<img class="rb-altar-port" src="' + pSrc + '" alt="" style="border-color:' + al.col + '">') : '') +
          '<div class="rb-name" style="color:' + al.col + '">' + al.name + '</div>' +
          '<div class="rb-altar-sub">' + al.title + '</div>' +
          '<div class="rb-altar-gain">' + al.gain + '</div>' +
          '<div class="rb-altar-cost">' + al.cost + '</div>';
        btn.addEventListener('click', function() {
          FCL.AUDIO.click();
          modal.classList.remove('open');
          if (onPick) onPick(al.id);
        });
        grid.appendChild(btn);
      });
      modal.classList.add('open');
      return;
    }
    var allPool = ((FCL.CONFIG && FCL.CONFIG.RIFT_BLESSINGS) || []).slice();
    var normPool = allPool.filter(function(x) { return !x.cursed; });
    var cursPool = allPool.filter(function(x) { return Boolean(x.cursed); });
    function shuf(arr) { for (var k = arr.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)); var t = arr[k]; arr[k] = arr[r]; arr[r] = t; } return arr; }
    shuf(normPool); shuf(cursPool);
    var picks = normPool.slice(0, 2);
    if (cursPool.length) picks.push(cursPool[0]);
    else if (normPool.length > 2) picks.push(normPool[2]);
    grid.innerHTML = '';
    picks.forEach(function(bl) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rb-opt' + (bl.cursed ? ' is-cursed' : '');
      btn.style.borderColor = bl.col;
      btn.innerHTML =
        (bl.cursed ? '<span class="rb-cursed-tag">' + FCL.ICONS.get('skull', 'ico-xs') + ' ПРОКЛЯТЫЙ ДАР</span>' : '') +
        '<div class="rb-ico">' + FCL.ICONS.get(bl.ico || 'anvil', 'ico-lg') + '</div>' +
        '<div class="rb-name" style="color:' + bl.col + '">' + bl.name + '</div>' +
        '<div class="rb-desc">' + bl.desc + '</div>';
      btn.addEventListener('click', function() {
        FCL.AUDIO.click();
        modal.classList.remove('open');
        if (onPick) onPick(bl.id);
      });
      grid.appendChild(btn);
    });
    modal.classList.add('open');
  },

  triggerLootShower() {
    var old = document.getElementById('fcl-loot-shower-ov');
    if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'fcl-loot-shower-ov'; ov.className = 'fcl-loot-shower-ov'; ov.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ov);
    setTimeout(function() { if (ov && ov.parentNode) ov.remove(); }, 920);
  },

  triggerAnvilUpgradeBurst() {
    var old = document.getElementById('fcl-anvil-burst-ov');
    if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'fcl-anvil-burst-ov'; ov.className = 'fcl-anvil-burst-ov'; ov.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ov);
    setTimeout(function() { if (ov && ov.parentNode) ov.remove(); }, 920);
  }
});
