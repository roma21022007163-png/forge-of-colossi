// === js/ui/heroes.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
  // ===== 5. HERO ROSTER GRID =====
  renderRoster() {
    if (this.startAmbientScreenFx) this.startAmbientScreenFx('roster');
    var mastEl = document.getElementById('roster-mastery');
    if (mastEl && FCL.STATE.getCollectionMastery) {
      var cm = FCL.STATE.getCollectionMastery();
      var msHtml = (FCL.CONFIG.COLLECTION_MILESTONES || []).map(function(ms) {
        var on = cm.totalStars >= ms.stars;
        return '<span class="rmas-m' + (on ? ' on' : '') + '" title="' + ms.desc + '">' + ms.stars + '★ ' + ms.short + '</span>';
      }).join('');
      mastEl.innerHTML =
        '<div class="rmas-left">' +
          FCL.ICONS.get('star', 'ico-xs') +
          '<span class="rmas-title">КОЛЛЕКЦИЯ ' + cm.totalStars + '/' + cm.maxStars + '★</span>' +
          '<span class="rmas-crit">КРИТ +' + cm.critBonus + '%</span>' +
        '</div>' +
        '<div class="rmas-miles">' + msHtml + '</div>';
    }
    var preEl = document.getElementById('roster-presets');
    if (preEl && FCL.STATE.ensureSquadPresets) {
      FCL.STATE.ensureSquadPresets();
      var actPre = FCL.STATE.meta.activePreset || 0;
      var selfPre = this;
      preEl.innerHTML =
        '<span class="pre-lbl">ПРЕСЕТЫ ОТРЯДА:</span>' +
        [0, 1, 2].map(function(pi) {
          var pIds = FCL.STATE.meta.squadPresets[pi] || [];
          return '<button type="button" class="pre-pill' + (pi === actPre ? ' active' : '') + '" data-rpre="' + pi + '">#' + (pi + 1) + ' <em>(' + pIds.length + ')</em></button>';
        }).join('') +
        '<button type="button" class="pre-pill is-save" id="btn-roster-savepre">СОХР. В #' + (actPre + 1) + '</button>';
      var rpreBtns = preEl.querySelectorAll('[data-rpre]');
      for (var rpi = 0; rpi < rpreBtns.length; rpi++) {
        (function(btn) {
          btn.addEventListener('click', function() {
            var pi = parseInt(btn.getAttribute('data-rpre'), 10);
            FCL.STATE.loadSquadPreset(pi);
            FCL.AUDIO.click();
            selfPre.showToast('Активирован Пресет #' + (pi + 1), '#ffd84a');
            selfPre.renderRoster();
          });
        })(rpreBtns[rpi]);
      }
      var rsBtn = document.getElementById('btn-roster-savepre');
      if (rsBtn) rsBtn.addEventListener('click', function() {
        FCL.STATE.saveSquadPreset(actPre, FCL.STATE.meta.squad);
        FCL.AUDIO.coin();
        selfPre.showToast('Текущий отряд записан в Пресет #' + (actPre + 1), '#5cff9d');
        selfPre.renderRoster();
      });
    }
    var root = document.getElementById('roster-grid');
    var self = this;
    root.innerHTML = '';
    var regularList = FCL.CONFIG.HEROES.filter(function(h) { return !h.isMythic; }).sort(function(a, b) {
      var sa = FCL.STATE.getHeroState(a.id), sb = FCL.STATE.getHeroState(b.id);
      if (sa.unlocked !== sb.unlocked) return sa.unlocked ? -1 : 1;
      return sb.shards - sa.shards;
    });
    var mythicList = FCL.CONFIG.HEROES.filter(function(h) { return Boolean(h.isMythic && !h.isApex); });
    var apexList = FCL.CONFIG.HEROES.filter(function(h) { return Boolean(h.isApex); });
    var burstPal = {
      steel:   ['#29a0ff', '#07224d', '#8cf6ff'],
      might:   ['#ff4026', '#3d080c', '#ffd826'],
      spirit:  ['#248cff', '#0b144a', '#7cf0ff'],
      agility: ['#ffaa1c', '#401805', '#fff27a'],
      tech:    ['#b83dff', '#1e063d', '#ff54d9']
    };

    function renderRosterCard(cfg) {
      var st = FCL.STATE.getHeroState(cfg.id);
      var clsCfg = FCL.CONFIG.CLASSES[cfg.cls];
      var need = st.unlocked
        ? (st.stars < FCL.CONFIG.MAX_STARS ? FCL.CONFIG.STAR_SHARDS[st.stars + 1] : 0)
        : (cfg.unlockShards || 30);
      var storyOpen = FCL.STATE.isHeroStoryUnlocked ? FCL.STATE.isHeroStoryUnlocked(cfg.id) : true;
      var ready = need > 0 && st.shards >= need && (st.unlocked || storyOpen);
      var pct = need > 0 ? Math.min(100, Math.round((st.shards / need) * 100)) : 100;
      var inSq = FCL.STATE.meta.squad.indexOf(cfg.id) !== -1;
      var isSel = (self.rosterSelId === cfg.id);
      var pal = burstPal[cfg.cls] || burstPal.might;

      var rarityCls = 'rarity-steel';
      if (st.unlocked) {
        if (st.stars >= 3) rarityCls = 'rarity-gold';
        else if (st.stars === 2) rarityCls = 'rarity-silver';
        else rarityCls = 'rarity-bronze';
      }

      var lvCost = FCL.STATE.getLevelUpCost(st.lv);
      var canLvQuick = st.unlocked && st.lv < FCL.CONFIG.MAX_LEVEL && FCL.STATE.meta.sparks >= lvCost;
      var upgSkList = (st.unlocked && FCL.STATE.getUpgradeableSkillIndices) ? FCL.STATE.getUpgradeableSkillIndices(cfg.id) : [];
      var badgeCnt = upgSkList.length;

      var starsStr = '';
      for (var s = 1; s <= 5; s++) {
        starsStr += '<span class="rc-st' + (s <= (st.unlocked ? st.stars : 0) ? ' on' : '') + '">' + (st.unlocked ? '★' : '☆') + '</span>';
      }

      var hStats = st.unlocked ? FCL.STATE.calcHeroStats(cfg.id) : null;
      var showLv = hStats ? hStats.effLv : st.lv;
      var isRes = Boolean(hStats && hStats.isResonated);
      var starTierCls = (st.unlocked && st.stars >= 5) ? ' is-star5' : ((st.unlocked && st.stars === 4) ? ' is-star4' : '');
      var card = document.createElement('div');
      card.className = 'roster-card ' + rarityCls + starTierCls + (st.unlocked ? ' unlocked' : ' locked') + (ready ? ' ready-up' : '') + (isSel ? ' sel-card' : '');
      var bgAttr = st.unlocked ? FCL.ICONS.posterBgUri(pal[0], pal[1], pal[2]) : FCL.ICONS.posterBgUri('#5e5870', '#181422', '#352f45');
      card.innerHTML =
        (ready ? '<span class="rc-evo-pip" title="Доступна эволюция ★">★</span>' : '') +
        '<div class="rc-inner">' +
          '<div class="rc-top">' +
            '<span class="rc-cls' + (isRes ? ' is-res' : '') + '" style="background:' + (st.unlocked ? (isRes ? '#1289b8' : clsCfg.col) : '#524b66') + '" title="' + (isRes ? ('Уровень Резонанса Шпиля (свой Ур.' + st.lv + ')') : '') + '"><b>' + (st.unlocked ? showLv : FCL.ICONS.get('cls_' + cfg.cls, 'ico-xs')) + '</b></span>' +
            '<span class="rc-name">' + cfg.name + '</span>' +
            (inSq ? '<span class="rc-sq-dot">✓</span>' : '') +
          '</div>' +
          '<div class="rc-art-box" style="background-image:' + bgAttr + '">' +
            (function() {
              var dispK = (FCL.STATE.getHeroDisplayAsset ? FCL.STATE.getHeroDisplayAsset(cfg.id) : cfg.asset);
              var isSk = (dispK !== cfg.asset);
              var skObjR = isSk && FCL.STATE.getActiveSkin ? FCL.STATE.getActiveSkin(cfg.id) : null;
              return '<img class="rc-img-bleed' + (isSk ? ' is-skin-art' : '') + '" src="' + (FCL.CONFIG.ASSETS[dispK] || FCL.CONFIG.ASSETS[cfg.asset]) + '" alt=""' + (skObjR ? (' style="filter:drop-shadow(0 0 8px ' + skObjR.col + '88)"') : '') + '>';
            })() +
            (cfg.coalition && FCL.CONFIG.COALITIONS && FCL.CONFIG.COALITIONS[cfg.coalition] ? ('<span class="rc-coal-pip" style="border-color:' + FCL.CONFIG.COALITIONS[cfg.coalition].col + '" title="' + FCL.CONFIG.COALITIONS[cfg.coalition].name + ': ' + FCL.CONFIG.COALITIONS[cfg.coalition].desc + '"><img class="rc-seal-img" src="' + FCL.CONFIG.COALITIONS[cfg.coalition].sealImg + '" alt=""></span>') : '') +
            ((!st.unlocked && !storyOpen) ? '<img class="rc-lock-chains" src="assets/ui/boss_lock_chains.webp" alt="" draggable="false">' : '') +
            (cfg.isBossHero ? '<span class="rc-boss-tag">КОЛОСС</span>' : '') +
            '<div class="rc-stars-ov">' + starsStr + '</div>' +
            (isSel ? (
              '<div class="rc-quick-ov">' +
                (st.unlocked
                  ? '<button type="button" class="cbtn cbtn-lime rc-q-btn" data-act="skills">НАВЫКИ' + (badgeCnt > 0 ? ('<i class="rc-q-dot">' + badgeCnt + '</i>') : '') + '</button>' +
                    (canLvQuick
                      ? '<button type="button" class="cbtn cbtn-gold rc-q-btn" data-act="lvup">+1 УР • ' + FCL.ICONS.get('sparks', 'ico-xs') + ' ' + lvCost + '</button>'
                      : '<button type="button" class="cbtn cbtn-purple rc-q-btn" data-act="find">' + (ready ? '★ ПОВЫСИТЬ' : (FCL.ICONS.get('dna', 'ico-xs') + ' ОСКОЛКИ')) + '</button>')
                  : '<button type="button" class="cbtn ' + (ready ? 'cbtn-lime' : 'cbtn-purple') + ' rc-q-btn" data-act="find">' + (ready ? '★ ПРИЗВАТЬ' : (!storyOpen ? 'ЗАМОК ГЛАВЫ' : 'ГДЕ НАЙТИ')) + '</button>' +
                    '<button type="button" class="cbtn cbtn-purple rc-q-btn" data-act="skills">О ГЕРОЕ</button>'
                ) +
              '</div>'
            ) : '') +
          '</div>' +
          '<div class="rc-shard-bar">' +
            '<span class="rc-dna">' + FCL.ICONS.get((!st.unlocked && !storyOpen) ? 'lock' : 'dna', 'ico-sm') + '</span>' +
            '<div class="rc-s-track"><div class="rc-s-fill' + (ready ? ' ready' : '') + '" style="width:' + pct + '%"></div><span class="rc-s-txt">' + (need > 0 ? (st.shards + '/' + need) : 'MAX') + '</span></div>' +
          '</div>' +
        '</div>';

      if (isSel) {
        var bs = card.querySelector('[data-act="skills"]');
        var bf = card.querySelector('[data-act="find"]');
        var blv = card.querySelector('[data-act="lvup"]');
        if (blv) blv.addEventListener('click', function(ev) {
          ev.stopPropagation();
          if (FCL.STATE.levelUpHero(cfg.id)) {
            var upSt = FCL.STATE.getHeroState(cfg.id);
            if (FCL.AUDIO.upgradePop) FCL.AUDIO.upgradePop(Boolean(upSt && upSt.lv % 5 === 0)); else FCL.AUDIO.upgrade();
            self.showToast('▲ ' + cfg.name + ' → УР. ' + FCL.STATE.getHeroState(cfg.id).lv + '!', '#8affb8');
            self.syncTopBar(); self.renderRoster();
          }
        });
        if (bs) bs.addEventListener('click', function(ev) {
          ev.stopPropagation(); FCL.AUDIO.click();
          self.curHeroId = cfg.id; self.curSkillIdx = 0; self.go('hero');
        });
        if (bf) bf.addEventListener('click', function(ev) {
          ev.stopPropagation(); FCL.AUDIO.click();
          if (!st.unlocked && !storyOpen) {
            self.showToast('ЗАМОК: ' + (cfg.storyLockLabel || 'Победи этого босса в Сюжете!'), '#ffd84a');
            return;
          }
          if (ready) {
            var prevS = st.unlocked ? FCL.STATE.calcHeroStats(cfg.id) : null;
            var res = FCL.STATE.unlockOrStarUpHero(cfg.id);
            if (res) {
              self.syncTopBar(); self.renderRoster();
              self.openHeroReveal(cfg.id, res === 'unlocked' ? 'unlock' : 'star', prevS);
            }
          } else if (!st.unlocked) {
            self.curHeroId = cfg.id; self.curSkillIdx = 0; self.go('hero');
          } else {
            self.openFindModal('shard', cfg.id, 'Осколки: ' + cfg.name);
          }
        });
      }
      card.addEventListener('click', function() {
        FCL.AUDIO.click();
        if (self.rosterSelId === cfg.id) {
          self.curHeroId = cfg.id; self.curSkillIdx = 0; self.go('hero');
        } else {
          self.rosterSelId = cfg.id;
          self.renderRoster();
        }
      });
      root.appendChild(card);
    }

    regularList.forEach(renderRosterCard);

    // === v16.22 Step 15: Secret Mythics Vault Block (СЕКРЕТНЫЕ МИФИКИ • ??? (X/3)) ===
    if (mythicList.length) {
      var mUnl = mythicList.filter(function(m) {
        var ms = FCL.STATE.getHeroState(m.id);
        return ms && ms.unlocked;
      }).length;
      var pityVal = (FCL.STATE.meta && FCL.STATE.meta.mythicPity) || 0;
      var mHead = document.createElement('div');
      mHead.className = 'roster-mythic-head' + (mUnl > 0 ? ' has-unlocked' : '');
      mHead.innerHTML =
        '<div class="rmh-left">' +
          FCL.ICONS.get('star_essence', 'ico-xs') +
          '<span class="rmh-title">' + (mUnl < mythicList.length ? ('СЕКРЕТНЫЕ МИФИКИ • ??? (' + mUnl + '/' + mythicList.length + ')') : ('СЕКРЕТНЫЕ МИФИКИ • ПАНТЕОН (' + mUnl + '/' + mythicList.length + ')')) + '</span>' +
        '</div>' +
        '<span class="rmh-pity" title="Счётчик Призматического Гаранта Мифика">ПРИЗМА-ГАРАНТ: ' + pityVal + '/40</span>';
      root.appendChild(mHead);

      mythicList.forEach(function(cfg) {
        var st = FCL.STATE.getHeroState(cfg.id);
        var need = cfg.unlockShards || 100;
        var ready = st && !st.unlocked && (st.shards || 0) >= need;
        if (st && st.unlocked) {
          renderRosterCard(cfg);
          var lastCard = root.lastElementChild;
          if (lastCard) {
            lastCard.classList.add('is-mythic');
            var bTag = lastCard.querySelector('.rc-boss-tag');
            if (bTag) {
              bTag.className = 'rc-mythic-tag';
              bTag.textContent = '★ МИФИК';
            }
          }
          return;
        }
        var mCard = document.createElement('div');
        var mCol = cfg.mythicCol || '#c468ff';
        var mCol2 = cfg.mythicCol2 || '#4cf4ff';
        var pctM = Math.min(100, Math.round(((st ? (st.shards || 0) : 0) / need) * 100));
        mCard.className = 'roster-card is-mythic is-mythic-locked locked' + (ready ? ' ready-up' : '');
        mCard.innerHTML =
          (ready ? '<span class="rc-evo-pip" title="Готов к призыву!">★</span>' : '') +
          '<div class="rc-inner">' +
            '<div class="rc-top">' +
              '<span class="rc-cls rc-cls-mythic" style="background:linear-gradient(135deg,' + mCol + ',' + mCol2 + ')"><b>?</b></span>' +
              '<span class="rc-name">???</span>' +
            '</div>' +
            '<div class="rc-art-box" style="background-image:' + FCL.ICONS.posterBgUri(mCol, '#0a0612', mCol2) + '">' +
              '<img class="rc-img-bleed rc-mythic-sil" src="' + FCL.CONFIG.ASSETS[cfg.asset] + '" alt="" style="filter:brightness(0.05) contrast(1.6) drop-shadow(0 0 8px ' + mCol + ')">' +
              '<span class="rc-mythic-tag">★ МИФИК</span>' +
              '<div class="rc-mythic-qmark" style="color:' + mCol + '">?</div>' +
              '<div class="rc-stars-ov"><span class="rc-st">☆</span><span class="rc-st">☆</span><span class="rc-st">☆</span><span class="rc-st">☆</span><span class="rc-st">☆</span></div>' +
              (ready ? '<div class="rc-quick-ov"><button type="button" class="cbtn cbtn-lime rc-q-btn" data-act="summon-mythic">★ ПРИЗВАТЬ МИФИКА</button></div>' : '') +
            '</div>' +
            '<div class="rc-shard-bar">' +
              '<span class="rc-dna">' + FCL.ICONS.get('star_essence', 'ico-sm') + '</span>' +
              '<div class="rc-s-track"><div class="rc-s-fill' + (ready ? ' ready' : '') + '" style="width:' + pctM + '%"></div><span class="rc-s-txt">' + (ready ? 'ГОТОВ!' : 'ПРИЗМА • МИФИК') + '</span></div>' +
            '</div>' +
          '</div>';
        var sumBtn = mCard.querySelector('[data-act="summon-mythic"]');
        if (sumBtn) {
          sumBtn.addEventListener('click', function(ev) {
            ev.stopPropagation();
            var resM = FCL.STATE.unlockOrStarUpHero(cfg.id);
            if (resM) {
              self.syncTopBar();
              self.renderRoster();
              self.openHeroReveal(cfg.id, 'unlock', null);
            }
          });
        }
        mCard.addEventListener('click', function() {
          FCL.AUDIO.click();
          if (ready) {
            var resM2 = FCL.STATE.unlockOrStarUpHero(cfg.id);
            if (resM2) {
              self.syncTopBar();
              self.renderRoster();
              self.openHeroReveal(cfg.id, 'unlock', null);
            }
          } else {
            self.showToast('✦ Секретный Мифик скрыт за Гранью Горна! Ищи в Призматических сундуках (Гарант: ' + pityVal + '/40).', mCol);
          }
        });
        root.appendChild(mCard);
      });
    }
    if (apexList.length) {
      apexList.forEach(function(aCfg) {
        var aSt = FCL.STATE.getHeroState(aCfg.id);
        var seals = FCL.STATE.getApexSealsStatus ? FCL.STATE.getApexSealsStatus() : { flame:false, frost:false, storm:false, earth:false, count:0, allReady:false };
        var aNeed = aCfg.unlockShards || 120;
        var aReady = FCL.STATE.canUnlockHero ? FCL.STATE.canUnlockHero(aCfg.id) : false;
        var aPct = Math.min(100, Math.round(((aSt ? (aSt.shards || 0) : 0) / aNeed) * 100));
        var sealDefs = [
          { k: 'flame', lbl: 'ПЛАМЯ', img: 'assets/ui/seal_flame.webp', ch: 'Гл.1' },
          { k: 'frost', lbl: 'МОРОЗ', img: 'assets/ui/seal_frost.webp', ch: 'Гл.2' },
          { k: 'storm', lbl: 'БУРЯ',  img: 'assets/ui/seal_storm.webp', ch: 'Гл.3' },
          { k: 'earth', lbl: 'ТВЕРДЬ', img: 'assets/ui/seal_earth.webp', ch: 'Гл.4' }
        ];
        var box = document.createElement('div');
        box.className = 'roster-apex-banner' + (aSt && aSt.unlocked ? ' is-unlocked' : '') + (aReady ? ' is-ready' : '');
        box.innerHTML =
          '<div class="rab-art"><img src="' + (FCL.CONFIG.ASSETS[aSt && aSt.unlocked ? 'hero_apex_gold' : 'hero_apex'] || '') + '" alt=""></div>' +
          '<div class="rab-body">' +
            '<div class="rab-top">' +
              '<span class="rab-tier">★ ВЫСШИЙ АПЕКС • 4 СТИХИИ</span>' +
              '<b class="rab-name">' + aCfg.name + ' — ' + aCfg.title + '</b>' +
            '</div>' +
            '<div class="rab-seals">' +
              sealDefs.map(function(sd) {
                var lit = Boolean(seals[sd.k]);
                return '<div class="rab-seal' + (lit ? ' is-lit' : '') + '" title="' + sd.lbl + ' (' + sd.ch + ')">' +
                  '<img src="' + sd.img + '" alt="">' +
                  '<span>' + (lit ? sd.lbl : sd.ch) + '</span>' +
                '</div>';
              }).join('') +
            '</div>' +
            '<div class="rab-foot">' +
              '<div class="rab-bar"><div class="rab-fill" style="width:' + (aSt && aSt.unlocked ? 100 : aPct) + '%"></div><span>' + (aSt && aSt.unlocked ? ('УР.' + aSt.lv + ' • ★' + aSt.stars + ' • ПРОБУЖДЁН') : ('Осколки: ' + (aSt ? (aSt.shards || 0) : 0) + '/' + aNeed + ' • Печати: ' + seals.count + '/4')) + '</span></div>' +
              '<button type="button" class="cbtn ' + (aReady ? 'cbtn-lime' : 'cbtn-gold') + ' rab-btn" id="btn-roster-apex">' + (aSt && aSt.unlocked ? 'ОТКРЫТЬ' : (aReady ? '★ ПРИЗВАТЬ' : 'ПОДРОБНЕЕ')) + '</button>' +
            '</div>' +
          '</div>';
        root.appendChild(box);
        var aBtn = box.querySelector('#btn-roster-apex');
        if (aBtn) {
          aBtn.addEventListener('click', function(ev) {
            ev.stopPropagation();
            FCL.AUDIO.click();
            if (aReady && !(aSt && aSt.unlocked)) {
              if (FCL.STATE.unlockOrStarUpHero(aCfg.id)) {
                self.syncTopBar();
                self.renderRoster();
                self.openHeroReveal(aCfg.id, 'unlock', null);
                return;
              }
            }
            self.curHeroId = aCfg.id;
            self.curSkillIdx = 0;
            self.go('hero');
          });
        }
        box.addEventListener('click', function() {
          FCL.AUDIO.click();
          self.curHeroId = aCfg.id;
          self.curSkillIdx = 0;
          self.go('hero');
        });
      });
    }
  },

  // ===== 6. HERO DETAIL & 5-SKILL PANEL =====
  renderHeroDetail() {
    var vHr = document.getElementById('view-hero');
    if (vHr) {
      var hrBg = FCL.CONFIG.ASSETS.ui_bg_hero || FCL.CONFIG.ASSETS.bg_lair || FCL.CONFIG.ASSETS.bg_lava;
      vHr.style.backgroundImage = 'linear-gradient(180deg, rgba(10,6,5,0.28) 0%, rgba(10,6,4,0.44) 52%, rgba(10,6,4,0.68) 100%), url(' + hrBg + ')';
    }
    var cfg = FCL.STATE.getHeroCfg(this.curHeroId);
    var st = FCL.STATE.getHeroState(this.curHeroId);
    var clsCfg = FCL.CONFIG.CLASSES[cfg.cls];
    var stats = FCL.STATE.calcHeroStats(this.curHeroId);
    var self = this;

    var hdCoal = (cfg.coalition && FCL.CONFIG.COALITIONS) ? FCL.CONFIG.COALITIONS[cfg.coalition] : null;
    document.getElementById('hd-hero-name').innerHTML = FCL.ICONS.get('cls_' + cfg.cls, 'ico-sm') + ' ' + cfg.name + (cfg.isApex ? ' <span class="hd-apex-pill">★ АПЕКС • 4 СТИХИИ</span>' : ((hdCoal ? (' <span class="hd-coal-pill" style="border-color:' + hdCoal.col + ';color:' + hdCoal.col + '" title="' + hdCoal.desc + '"><img class="hd-seal-ico" src="' + hdCoal.sealImg + '" alt="">' + hdCoal.short + '</span>') : '') + (cfg.isMythic ? ' <span class="hd-mythic-pill">★ МИФИК</span>' : '')));

    var need = st.unlocked
      ? (st.stars < FCL.CONFIG.MAX_STARS ? FCL.CONFIG.STAR_SHARDS[st.stars + 1] : 0)
      : (cfg.unlockShards || 30);
    var storyOpenHd = FCL.STATE.isHeroStoryUnlocked ? FCL.STATE.isHeroStoryUnlocked(cfg.id) : true;
    var canStar = need > 0 && st.shards >= need && (st.unlocked || storyOpenHd);
    var lvCost = FCL.STATE.getLevelUpCost(st.lv);
    var canLv = st.unlocked && st.lv < FCL.CONFIG.MAX_LEVEL && FCL.STATE.meta.sparks >= lvCost;

    var starsHtml = '';
    for (var s = 1; s <= 5; s++) {
      starsHtml += '<span class="hd-star' + (s <= (st.unlocked ? st.stars : 0) ? ' on' : '') + '">' + (st.unlocked ? '★' : '☆') + '</span>';
    }

    var rel = st.unlocked ? FCL.STATE.getHeroRelic(cfg.id) : null;
    var lairUrl = FCL.CONFIG.ASSETS.bg_lair || FCL.CONFIG.ASSETS.bg_lava;
    var left = document.getElementById('hd-left');
    left.innerHTML =
      '<div class="hd-stage' + (cfg.isMythic ? ' is-mythic' : '') + '" id="hd-stage-tap" style="background-image:url(' + lairUrl + ')" title="Нажми на героя!">' +
        '<div class="hd-comic-burst" style="background-image:' + FCL.ICONS.posterBgUri(clsCfg.col, '#1a0f0b', '#ffd826') + '"></div>' +
        '<div class="hd-holo-beam"></div>' +
        '<div class="hd-stage-glow" style="background:radial-gradient(ellipse at 50% 88%, ' + clsCfg.col + '55 0%, rgba(16,8,38,0) 68%)"></div>' +
        '<img class="hd-pedestal-art" src="assets/ui/hero_pedestal.webp" alt="" draggable="false">' +
        '<div class="hd-foot-shadow"></div>' +
        '<canvas id="hero-fx-canvas" class="hd-fx-canvas" aria-hidden="true"></canvas>' +
        (function() {
          var aSk = (st.unlocked && FCL.STATE.getActiveSkin) ? FCL.STATE.getActiveSkin(cfg.id) : null;
          var hasRealSkin = Boolean(aSk && FCL.CONFIG.ASSETS[aSk.asset]);
          var imgSrc = hasRealSkin ? FCL.CONFIG.ASSETS[aSk.asset] : FCL.CONFIG.ASSETS[cfg.asset];
          var skStyle = (aSk && !hasRealSkin) ? (' style="filter:' + aSk.filterFallback + ' drop-shadow(0 0 18px ' + aSk.col + ')"') : (aSk ? (' style="filter:drop-shadow(0 0 18px ' + aSk.col + ')"') : '');
          return '<img class="hd-big-img' + (st.unlocked ? '' : ' locked') + '" id="hd-big-hero" src="' + imgSrc + '" alt=""' + skStyle + '>';
        })() +
        '<div class="hd-quote-bubble" id="hd-quote-bubble" aria-hidden="true"></div>' +
        '<div class="hd-stars-stage">' + starsHtml + '</div>' +
        (st.unlocked
          ? (need > 0
              ? '<button type="button" class="cbtn ' + (canStar ? 'cbtn-lime' : 'cbtn-purple') + ' hd-star-pill" id="btn-hd-star">' +
                  FCL.ICONS.get('dna', 'ico-xs') + ' ' + (canStar ? 'ПОВЫСИТЬ' : (st.shards + '/' + need)) +
                '</button>'
              : '<span class="hd-max-pill">★ MAX</span>')
          : '') +
        (this.showHdStats ? (
          '<div class="hd-stats-pop">' +
            '<div><span>HP</span><b>' + stats.hp + '</b></div>' +
            '<div><span>АТК</span><b>' + stats.atk + '</b></div>' +
            '<div><span>ЗАЩ</span><b>' + stats.def + '</b></div>' +
            '<div><span>СКР</span><b>' + stats.spd + '</b></div>' +
            '<div class="hsp-role">' + cfg.role + '</div>' +
          '</div>'
        ) : '') +
      '</div>' +
      (function() {
        var skins = (FCL.STATE.getHeroSkins ? FCL.STATE.getHeroSkins(cfg.id) : []);
        if (!skins.length || !st.unlocked) return '';
        var actSk = FCL.STATE.getActiveSkin(cfg.id);
        return '<div class="hd-skins-bar">' +
          '<button type="button" class="hd-sk-chip' + (!actSk ? ' active' : '') + '" data-skin="">БАЗА</button>' +
          skins.map(function(sk) {
            var own = FCL.STATE.isSkinOwned(sk.id);
            var on = actSk && actSk.id === sk.id;
            return '<button type="button" class="hd-sk-chip' + (on ? ' active' : (own ? '' : ' locked')) + '" data-skin="' + sk.id + '" style="border-color:' + sk.col + '" title="' + sk.bonusDesc + '">' +
              sk.name + (own ? (on ? ' ✓' : '') : (sk.costEssence ? (' • ' + sk.costEssence + '★') : (' ' + FCL.ICONS.get('seals', 'ico-xs') + ' ' + sk.costSeals))) +
            '</button>';
          }).join('') +
        '</div>';
      })() +
      '<div class="hd-lv-row">' +
        '<div class="hd-lv-hex' + (stats.isResonated ? ' is-res' : '') + '" id="hd-lv-hex" title="' + (stats.isResonated ? ('Синхронизация Шпиля: Ур.' + stats.effLv + ' (свой Ур.' + st.lv + ')') : '') + '"><span id="hd-lv-num">' + (st.unlocked ? stats.effLv : FCL.ICONS.get('lock', 'ico-xs')) + '</span></div>' +
        '<div class="hd-xp-bar">' +
          '<div class="hd-xp-fill" style="width:' + (st.unlocked ? Math.min(100, Math.round(((st.xp || 0) / FCL.STATE.getHeroXpNeed(st.lv)) * 100)) : Math.min(100, Math.round(((st.shards || 0) / Math.max(1, need)) * 100))) + '%"></div>' +
          '<span>' + (st.unlocked ? ((stats.isResonated ? ('<b>УР.' + st.lv + ' → ' + stats.effLv + '</b><em id="hd-atk-val">' + stats.atk + ' АТК</em>') : ('<b>УР.' + st.lv + ' • ' + (st.xp || 0) + '/' + FCL.STATE.getHeroXpNeed(st.lv) + ' XP</b><em id="hd-atk-val">' + stats.atk + ' АТК</em>'))) : ('<b>' + (st.shards || 0) + '/' + need + ' оск.</b>' + (!storyOpenHd ? '<em>' + FCL.ICONS.get('lock', 'ico-xs') + ' СЮЖЕТ</em>' : ''))) + '</span>' +
        '</div>' +
        (st.unlocked
          ? '<button type="button" class="cbtn cbtn-lime hd-lv-btn' + (canLv ? ' ready' : ' need') + '" id="btn-hd-lv">' +
              '<span class="hdlv-top">+1 УР</span>' +
              '<span class="hdlv-cost">' + FCL.ICONS.get('sparks', 'ico-xs') + ' ' + lvCost + '</span>' +
            '</button>' +
            '<button type="button" class="cbtn cbtn-gold hd-lv5-btn" id="btn-hd-lv5"' + (canLv ? '' : ' disabled') + '>+5</button>'
          : (cfg.isApex
              ? (function() {
                  var apS = FCL.STATE.getApexSealsStatus ? FCL.STATE.getApexSealsStatus() : { count: 0, allReady: false };
                  var apOk = FCL.STATE.canUnlockHero && FCL.STATE.canUnlockHero(cfg.id);
                  return '<button type="button" class="cbtn ' + (apOk ? 'cbtn-lime ready' : 'cbtn-gold') + ' hd-lv-btn" id="btn-hd-recruit"><span class="hdlv-top">' + (apOk ? 'ПРИЗВАТЬ' : ('ПЕЧАТИ ' + apS.count + '/4')) + '</span><span class="hdlv-cost">' + FCL.ICONS.get('dna', 'ico-xs') + ' ДОБЫЧА</span></button>';
                })()
              : (cfg.isMythic
              ? '<button type="button" class="cbtn cbtn-purple hd-lv-btn" id="btn-hd-recruit"><span class="hdlv-top">' + (canStar ? 'ПРИЗВАТЬ' : 'МИФИК') + '</span><span class="hdlv-cost">' + (st.shards || 0) + '/' + need + '</span></button>'
              : '<button type="button" class="cbtn ' + (FCL.STATE.canUnlockHero(cfg.id) ? 'cbtn-lime ready' : 'cbtn-purple') + ' hd-lv-btn" id="btn-hd-recruit">' +
                  '<span class="hdlv-top">' + (FCL.STATE.canUnlockHero(cfg.id) ? 'ПРИЗВАТЬ' : 'ГДЕ НАЙТИ') + '</span>' +
                  '<span class="hdlv-cost">' + FCL.ICONS.get(storyOpenHd ? 'dna' : 'lock', 'ico-xs') + ' ' + (storyOpenHd ? 'ДОБЫЧА' : 'СЮЖЕТ') + '</span>' +
                '</button>'))) +
        (st.unlocked
          ? '<button type="button" class="hd-ico-sq' + (rel ? ' eq' : '') + (rel && FCL.STATE.isRelicMasterwork && FCL.STATE.isRelicMasterwork(rel.id) ? ' is-mw' : '') + '" id="btn-hd-relic" title="' + (rel && FCL.STATE.isRelicMasterwork && FCL.STATE.isRelicMasterwork(rel.id) ? 'Реликвия Горна (★ ШЕДЕВР +15%)' : 'Реликвия Горна') + '">' + FCL.ICONS.get(rel ? rel.id : 'relic', 'ico-sm') + '</button>'
          : '') +
        '<button type="button" class="hd-ico-sq" id="btn-hd-showcase" title="Витрина героя (полный экран)">' + FCL.ICONS.get('eye_ico', 'ico-sm') + '</button>' +
        '<button type="button" class="hd-ico-sq" id="btn-hd-stats" title="Характеристики">' + FCL.ICONS.get('stats_ico', 'ico-sm') + '</button>' +
      '</div>';

    var btnStar = document.getElementById('btn-hd-star');
    if (btnStar) {
      btnStar.addEventListener('click', function(ev) {
        ev.stopPropagation();
        if (!st.unlocked && !storyOpenHd) {
          FCL.AUDIO.click();
          self.showToast('ЗАМОК: ' + (cfg.storyLockLabel || 'Победи этого босса в Сюжете!'), '#ffd84a');
          return;
        }
        if (canStar) {
          var prevS2 = st.unlocked ? FCL.STATE.calcHeroStats(cfg.id) : null;
          var res = FCL.STATE.unlockOrStarUpHero(cfg.id);
          if (res) {
            if (self.triggerAnvilUpgradeBurst) self.triggerAnvilUpgradeBurst();
            self.syncTopBar();
            self.renderHeroDetail();
            self.openHeroReveal(cfg.id, res === 'unlocked' ? 'unlock' : 'star', prevS2);
          }
        } else {
          self.openFindModal('shard', cfg.id, 'Осколки: ' + cfg.name);
        }
      });
    }
    var btnRec = document.getElementById('btn-hd-recruit');
    if (btnRec) {
      btnRec.addEventListener('click', function() {
        if (FCL.STATE.isHeroStoryUnlocked && !FCL.STATE.isHeroStoryUnlocked(cfg.id)) {
          FCL.AUDIO.click();
          self.showToast('ЗАМОК: ' + (cfg.storyLockLabel || 'Победи этого босса в Сюжете!'), '#ffd84a');
          return;
        }
        if (FCL.STATE.canUnlockHero && FCL.STATE.canUnlockHero(cfg.id)) {
          var resU = FCL.STATE.unlockOrStarUpHero(cfg.id);
          if (resU) {
            if (self.triggerAnvilUpgradeBurst) self.triggerAnvilUpgradeBurst();
            self.syncTopBar();
            self.renderHeroDetail();
            self.openHeroReveal(cfg.id, 'unlock', null);
            return;
          }
        }
        FCL.AUDIO.click();
        self.openFindModal('shard', cfg.id, 'Осколки: ' + cfg.name);
      });
    }
    var btnLv5 = document.getElementById('btn-hd-lv5');
    if (btnLv5) {
      btnLv5.addEventListener('click', function() {
        var prevSt = FCL.STATE.calcHeroStats(cfg.id);
        var prevLv = prevSt.effLv || st.lv;
        var got = FCL.STATE.levelUpHeroMulti(cfg.id, 5);
        if (got > 0) {
          if (self.triggerAnvilUpgradeBurst) self.triggerAnvilUpgradeBurst();
          var newSt = FCL.STATE.calcHeroStats(cfg.id);
          var dHp = Math.max(0, newSt.hp - prevSt.hp);
          var dAtk = Math.max(0, newSt.atk - prevSt.atk);
          var flList = [{ txt: '▲ +' + got + ' УР!', col: '#ffe266', big: true }];
          if (dHp > 0) flList.push({ txt: '+' + dHp + ' HP', col: '#6effa4' });
          if (dAtk > 0) flList.push({ txt: '+' + dAtk + ' АТК', col: '#ffae42' });
          self._pendingHeroForgeFx = {
            heroId: cfg.id, col: '#ffd84a', beam: true, shake: true,
            floats: flList, prevAtk: prevSt.atk, newAtk: newSt.atk,
            prevLv: prevLv, newLv: newSt.effLv || FCL.STATE.getHeroState(cfg.id).lv
          };
          if (FCL.AUDIO && FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(Math.min(5, got)); else FCL.AUDIO.win();
          self.syncTopBar();
          self.renderHeroDetail();
        }
      });
    }
    var btnLv = document.getElementById('btn-hd-lv');
    if (btnLv) {
      btnLv.addEventListener('click', function() {
        var prevSt = FCL.STATE.calcHeroStats(cfg.id);
        var prevLv = prevSt.effLv || st.lv;
        if (FCL.STATE.levelUpHero(cfg.id)) {
          if (self.triggerAnvilUpgradeBurst) self.triggerAnvilUpgradeBurst();
          var newSt = FCL.STATE.calcHeroStats(cfg.id);
          var dHp = Math.max(0, newSt.hp - prevSt.hp);
          var dAtk = Math.max(0, newSt.atk - prevSt.atk);
          var flList = [{ txt: '▲ УР. ' + (newSt.effLv || st.lv) + '!', col: '#ffe266', big: true }];
          if (dHp > 0) flList.push({ txt: '+' + dHp + ' HP', col: '#6effa4' });
          if (dAtk > 0) flList.push({ txt: '+' + dAtk + ' АТК', col: '#ffae42' });
          self._pendingHeroForgeFx = {
            heroId: cfg.id, col: '#6effa4', beam: true, shake: true,
            floats: flList, prevAtk: prevSt.atk, newAtk: newSt.atk,
            prevLv: prevLv, newLv: newSt.effLv || st.lv
          };
          if (FCL.AUDIO && FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(2); else FCL.AUDIO.upgrade();
          self.syncTopBar();
          self.renderHeroDetail();
        } else {
          FCL.AUDIO.click();
          self.showToast('Не хватает Искр! Добудь их в «Ежедневных» или Сюжете.', '#ff6b7a');
        }
      });
    }
    var btnRel = document.getElementById('btn-hd-relic');
    if (btnRel) btnRel.addEventListener('click', function() { FCL.AUDIO.click(); self.openRelicModal(cfg.id); });
    var actSkLive = (st.unlocked && FCL.STATE.getActiveSkin) ? FCL.STATE.getActiveSkin(cfg.id) : null;
    if (this.startHeroFx) this.startHeroFx(cfg, st, clsCfg, actSkLive);
    var stageTap = document.getElementById('hd-stage-tap');
    if (stageTap) {
      stageTap.addEventListener('click', function(ev) {
        if (ev && ev.target && ev.target.closest && ev.target.closest('button')) return;
        if (self.triggerHeroTapStrike) self.triggerHeroTapStrike(cfg, st, clsCfg, actSkLive);
      });
    }
    var skChips = document.querySelectorAll('.hd-sk-chip[data-skin]');
    for (var sci = 0; sci < skChips.length; sci++) {
      (function(sc) {
      sc.addEventListener('click', function(ev) {
        ev.stopPropagation();
        var sid = sc.getAttribute('data-skin') || null;
        if (!sid) {
          FCL.STATE.equipSkin(cfg.id, null);
          FCL.AUDIO.click();
          self.renderHeroDetail();
          return;
        }
        if (FCL.STATE.isSkinOwned(sid)) {
          FCL.STATE.equipSkin(cfg.id, sid);
          FCL.AUDIO.relic();
          self.showToast('Облик активирован!', '#ffd84a');
          self.renderHeroDetail();
        } else {
          var ur = FCL.STATE.unlockSkin(sid);
          if (!ur.ok) { self.showToast(ur.msg, '#ff6b80'); return; }
          if (FCL.AUDIO.chestReveal) FCL.AUDIO.chestReveal('legendary'); else FCL.AUDIO.win();
          self.showToast('ОТКРЫТ ПРЕСТИЖ-ОБЛИК: ' + ur.skin.name + '!', ur.skin.col);
          self.syncTopBar();
          self.renderHeroDetail();
        }
      });
      })(skChips[sci]);
    }
    var btnShow = document.getElementById('btn-hd-showcase');
    if (btnShow) {
      btnShow.addEventListener('click', function() {
        FCL.AUDIO.click();
        var oldOv = document.getElementById('hd-showcase-overlay');
        if (oldOv) oldOv.remove();
        var actSk = (st.unlocked && FCL.STATE.getActiveSkin) ? FCL.STATE.getActiveSkin(cfg.id) : null;
        var idleKey = (actSk && FCL.CONFIG.ASSETS[actSk.asset]) ? actSk.asset : cfg.asset;
        var atkKey = (actSk && FCL.CONFIG.ASSETS[actSk.asset + '_atk']) ? (actSk.asset + '_atk') : (FCL.CONFIG.ASSETS[cfg.asset + '_atk'] ? (cfg.asset + '_atk') : idleKey);
        var isAtk = false;
        var ov = document.createElement('div');
        ov.id = 'hd-showcase-overlay';
        ov.className = 'hd-showcase-ov';
        ov.innerHTML =
          '<div class="hds-top">' +
            '<div class="hds-name">' + cfg.name + (actSk ? (' • ' + actSk.name) : '') + '</div>' +
            '<div class="hds-btns">' +
              '<button type="button" class="cbtn cbtn-gold hds-pose-btn" id="btn-hds-pose">ПОЗА: ПОКОЙ</button>' +
              '<button type="button" class="cm-close" id="btn-hds-close">✕</button>' +
            '</div>' +
          '</div>' +
          '<img class="hds-img" id="hds-img" src="' + FCL.CONFIG.ASSETS[idleKey] + '" alt="">' +
          '<div class="hds-hint">Нажми на героя, чтобы переключить позу Покой / Атака</div>';
        document.body.appendChild(ov);
        function togglePose() {
          isAtk = !isAtk;
          FCL.AUDIO.hit(isAtk);
          var im = document.getElementById('hds-img');
          var pb = document.getElementById('btn-hds-pose');
          if (im) im.src = FCL.CONFIG.ASSETS[isAtk ? atkKey : idleKey];
          if (pb) pb.textContent = isAtk ? 'ПОЗА: АТАКА' : 'ПОЗА: ПОКОЙ';
        }
        document.getElementById('hds-img').addEventListener('click', togglePose);
        document.getElementById('btn-hds-pose').addEventListener('click', togglePose);
        document.getElementById('btn-hds-close').addEventListener('click', function() { FCL.AUDIO.click(); ov.remove(); });
      });
    }
    var btnStats = document.getElementById('btn-hd-stats');
    if (btnStats) btnStats.addEventListener('click', function() { FCL.AUDIO.click(); self.showHdStats = !self.showHdStats; self.renderHeroDetail(); });

    var sk = cfg.skills[this.curSkillIdx] || cfg.skills[0];
    var skLv = (st.skills && st.skills[this.curSkillIdx]) || 1;
    var skLocked = !st.unlocked || Boolean(sk.unlockStar && !sk.timedRing && sk.unlockStar !== 3 && st.stars < sk.unlockStar);
    var skCost = FCL.STATE.getSkillUpCost(skLv);
    var mats = sk.mats || ['ingot'];
    var hasMats = true;
    var firstMissMat = mats[0];
    var matsHtml = mats.map(function(mid) {
      var have = FCL.STATE.meta.mats[mid] || 0;
      if (have < skCost.matQty) { hasMats = false; firstMissMat = mid; }
      var okM = have >= skCost.matQty;
      return '<button type="button" class="mat-hex-btn' + (okM ? ' ok' : ' miss') + '" data-mid="' + mid + '" title="Нажми, чтобы найти источник">' +
        FCL.ICONS.hexSlot(FCL.ICONS.get(mid, 'ico-md'), okM ? '#58f22e' : '#ff4764', '#1e120d', 'hx-mat') +
        '<span class="mh-cnt">' + have + '/' + skCost.matQty + '</span>' +
      '</button>';
    }).join('');

    var canUpgSk = !skLocked && skLv < FCL.CONFIG.MAX_SKILL_LV && hasMats && FCL.STATE.meta.gold >= skCost.gold;

    var upgSkIndices = (st.unlocked && FCL.STATE.getUpgradeableSkillIndices) ? FCL.STATE.getUpgradeableSkillIndices(cfg.id) : [];
    var slotsHtml = cfg.skills.map(function(sObj, idx) {
      var isLk = Boolean(sObj.unlockStar && !sObj.timedRing && sObj.unlockStar !== 3 && (!st.unlocked || st.stars < sObj.unlockStar));
      var lvVal = (st.skills && st.skills[idx]) || 1;
      var canUpThis = upgSkIndices.indexOf(idx) !== -1;
      return '<button type="button" class="sk-slot-btn is-forged-slot' + (idx === self.curSkillIdx ? ' active' : '') + (isLk ? ' locked' : '') + (canUpThis ? ' can-upg' : '') + '" data-sidx="' + idx + '">' +
        '<span class="sks-tile-in">' + FCL.ICONS.skillTile(sObj) + '</span>' +
        '<img class="sks-art-frame" src="assets/ui/skill_slot_frame.webp" alt="" draggable="false">' +
        (canUpThis ? '<i class="sks-upg-pip" title="Доступно усиление навыка">▲</i>' : '') +
        (isLk ? '<span class="sks-lk">' + FCL.ICONS.get('lock', 'ico-xs') + '★' + sObj.unlockStar + '</span>' : '<span class="sks-lv">' + lvVal + '</span>') +
      '</button>';
    }).join('');

    var nextBonusTxt = skLv >= FCL.CONFIG.MAX_SKILL_LV
      ? 'Максимальная ступень мастерства достигнута!'
      : ('Ступень ' + (skLv + 1) + ': +14% силы умения • усиление эффекта');

    var beatsCfg = clsCfg.beats ? FCL.CONFIG.CLASSES[clsCfg.beats] : null;
    var tierPillsHtml = '';
    for (var ti = 1; ti <= FCL.CONFIG.MAX_SKILL_LV; ti++) {
      var tBonus = ti === 1 ? 'База' : ('+' + ((ti - 1) * 14) + '%');
      var tCls = 'sk-t-pill' + (ti === skLv ? ' is-cur' : (ti < skLv ? ' is-done' : ''));
      tierPillsHtml += '<div class="' + tCls + '"><b>Ст.' + ti + '</b><span>' + tBonus + '</span></div>';
    }
    var relArtSrc = (rel && rel.art && FCL.CONFIG.ASSETS[rel.art]) ? FCL.CONFIG.ASSETS[rel.art] : '';
    var relBoxHtml = st.unlocked
      ? ('<button type="button" class="hd-rel-inline' + (rel ? ' is-eq' : '') + '" id="btn-hd-rel-inline">' +
          (relArtSrc ? ('<img class="hd-rel-thumb" src="' + relArtSrc + '" alt="">') : FCL.ICONS.get(rel ? rel.id : 'relic', 'ico-xs')) +
          '<span>' + (rel ? rel.name : 'Реликвия: не надета') + '</span>' +
        '</button>')
      : ('<div class="hd-rel-inline is-locked-rel">' + FCL.ICONS.get('lock', 'ico-xs') + '<span>Реликвия после призыва</span></div>');

    var modCfg = (FCL.CONFIG.HERO_MODULES && FCL.CONFIG.HERO_MODULES[cfg.id]) || null;
    var modHtml = modCfg
      ? ('<div class="hd-mod-strip" style="border-color:' + modCfg.col + '"><b style="color:' + modCfg.col + '">МОДУЛЬ • ' + modCfg.name + ':</b> ' + modCfg.desc + '</div>')
      : '';
    var right = document.getElementById('hd-right');
    right.innerHTML =
      FCL.ICONS.inkFrameOverlay() +
      '<div class="hd-stat-strip is-always-vis">' +
        '<div class="hds-grid">' +
          '<div class="hds-cell"><span>HP</span><b id="hd-stat-hp" style="color:#78ff98">' + stats.hp + '</b></div>' +
          '<div class="hds-cell"><span>АТК</span><b id="hd-stat-atk" style="color:#ffe466">' + stats.atk + '</b></div>' +
          '<div class="hds-cell"><span>ЗАЩ</span><b id="hd-stat-def" style="color:#6ce2ff">' + stats.def + '</b></div>' +
          '<div class="hds-cell"><span>СКР</span><b id="hd-stat-spd" style="color:#ffae54">' + stats.spd + '</b></div>' +
        '</div>' +
        '<div class="hds-meta-row">' +
          '<span class="hds-role">' + cfg.role + (beatsCfg ? (' • <i style="color:#7dff8a">▲ +25% vs ' + beatsCfg.name + '</i>') : '') + '</span>' +
          relBoxHtml +
        '</div>' +
      '</div>' +
      '<div class="sk-slots-row">' + slotsHtml + '</div>' +
      '<div class="sk-info-box">' +
        '<div class="sk-head-line">' +
          '<span class="sk-title">' + sk.name + '</span>' +
          '<span class="sk-tier">Ступень ' + skLv + '/' + FCL.CONFIG.MAX_SKILL_LV + '</span>' +
        '</div>' +
        '<div class="sk-desc">' + sk.desc + '</div>' +
        '<div class="sk-tiers-row">' + tierPillsHtml + '</div>' +
        '<div class="sk-next-strip">' +
          '<span class="sk-cd-pill">' + (sk.passive ? 'ПАССИВНОЕ' : (sk.cd ? ('КД: ' + sk.cd + ' Х.') : 'КАЖДЫЙ ХОД')) + '</span>' +
          '<span class="sk-next-txt">' + nextBonusTxt + '</span>' +
        '</div>' +
        modHtml +
      '</div>' +
      '<div class="hd-star-road">' +
        '<div class="hdsr-lbl">ПРОГРЕСС ЗВЁЗД ГЕРОЯ</div>' +
        '<div class="hdsr-row">' +
          [2, 3, 4, 5].map(function(starN) {
            var uSk = cfg.skills.find(function(sx) { return sx.unlockStar === starN; });
            var evo = FCL.CONFIG.STAR_EVOLUTIONS && FCL.CONFIG.STAR_EVOLUTIONS[cfg.id];
            var descS = (starN === 3 && uSk && (uSk.timedRing || uSk.unlockStar === 3)) ? ('Ульта: +20% сила, −1 Слиток') : (uSk ? ('Навык: ' + uSk.name) : (starN === 4 && evo ? ('Атака: ' + evo.s4Name) : (starN === 5 && evo ? ('Ульта: ' + evo.s5Name) : '+статы')));
            var tipS = uSk ? uSk.desc : (starN === 4 && evo ? evo.s4Desc : (starN === 5 && evo ? evo.s5Desc : ''));
            var reached = st.unlocked && st.stars >= starN;
            return '<div class="hdsr-item' + (reached ? ' is-on' : '') + '" title="' + tipS + '"><b>★' + starN + '</b><span>' + descS + '</span></div>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="sk-find-box">' +
        '<div class="sk-find-head">' +
          '<span class="sk-find-lbl">МАТЕРИАЛЫ</span>' +
          '<button type="button" class="cbtn cbtn-gold sk-find-pill" id="btn-sk-find-quick" title="Где добыть материалы">ГДЕ ДОБЫТЬ ▸</button>' +
        '</div>' +
        '<div class="sk-mats-wrap">' + matsHtml + '</div>' +
      '</div>' +
      '<button type="button" class="cbtn ' + (canUpgSk ? 'cbtn-gold is-ready-sk' : 'cbtn-purple') + ' sk-upg-btn" id="btn-sk-upg"' + (canUpgSk ? '' : ' disabled') + '>' +
        (skLv >= FCL.CONFIG.MAX_SKILL_LV ? 'МАКСИМАЛЬНАЯ СТУПЕНЬ' : (skLocked ? ('ОТКРОЕТСЯ НА ★' + (sk.unlockStar || 2)) : ('УСИЛИТЬ НАВЫК • ' + FCL.ICONS.get('gold', 'ico-xs') + ' ' + skCost.gold))) +
      '</button>' +
      (modCfg ? '<div class="hd-scroll-cue hidden" id="hd-scroll-cue">▼ МОДУЛЬ ПРОБУЖДЕНИЯ И ЗВЁЗДЫ</div>' : '');

    var relInBtn = document.getElementById('btn-hd-rel-inline');
    if (relInBtn) relInBtn.addEventListener('click', function() { FCL.AUDIO.click(); self.openRelicModal(cfg.id); });
    var scCue = document.getElementById('hd-scroll-cue');
    if (scCue && right) {
      var syncScrollCue = function() {
        var hasMore = (right.scrollHeight - right.clientHeight - right.scrollTop) > 16;
        scCue.classList.toggle('hidden', !hasMore);
      };
      right.onscroll = syncScrollCue;
      scCue.onclick = function() { right.scrollTo({ top: right.scrollHeight, behavior: 'smooth' }); };
      requestAnimationFrame(syncScrollCue);
    }
    var sBtns = right.querySelectorAll('.sk-slot-btn');
    for (var i = 0; i < sBtns.length; i++) {
      sBtns[i].addEventListener('click', function() {
        FCL.AUDIO.click();
        self.curSkillIdx = Number(this.dataset.sidx);
        self.renderHeroDetail();
      });
    }
    var mBtns = right.querySelectorAll('.mat-hex-btn');
    for (var j = 0; j < mBtns.length; j++) {
      mBtns[j].addEventListener('click', function() {
        var mid = this.dataset.mid;
        var mc = FCL.CONFIG.MATERIALS[mid];
        self.openFindModal('mat', mid, mc.name);
      });
    }
    var quickFind = document.getElementById('btn-sk-find-quick');
    if (quickFind) {
      quickFind.addEventListener('click', function() {
        var mc = FCL.CONFIG.MATERIALS[firstMissMat] || { name: 'Материал' };
        self.openFindModal('mat', firstMissMat, mc.name);
      });
    }
    document.getElementById('btn-sk-upg').addEventListener('click', function() {
      if (FCL.STATE.upgradeSkill(cfg.id, self.curSkillIdx)) {
        var nextSkLv = (FCL.STATE.getHeroState(cfg.id).skills && FCL.STATE.getHeroState(cfg.id).skills[self.curSkillIdx]) || (skLv + 1);
        self._pendingHeroForgeFx = {
          heroId: cfg.id, col: '#ffe066', beam: true, shake: true,
          floats: [
            { txt: 'НАВЫК • СТУП. ' + nextSkLv + '!', col: '#ffe266', big: true },
            { txt: '+14% СИЛЫ УМЕНИЯ', col: '#78f2ff' }
          ]
        };
        if (FCL.AUDIO && FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(3); else FCL.AUDIO.upgrade();
        self.syncTopBar();
        self.renderHeroDetail();
      }
    });
  },

  flipHero(dir) {
    var ids = FCL.CONFIG.HEROES.filter(function(h) {
      if (!h.isMythic) return true;
      var hs = FCL.STATE.getHeroState(h.id);
      return Boolean(hs && hs.unlocked);
    }).map(function(h) { return h.id; });
    if (!ids.length) return;
    var idx = ids.indexOf(this.curHeroId);
    if (idx === -1) idx = 0;
    this.curHeroId = ids[(idx + dir + ids.length) % ids.length];
    this.curSkillIdx = 0;
    FCL.AUDIO.click();
    this.renderHeroDetail();
  },

  // === v16.18 Step 6: Living Hero Stage Canvas (Strip-Mesh Breathing + Elemental Pedestal + Tap-to-Strike & Quotes) ===
  HERO_TAP_QUOTES: {
    bastion:          ['«Щит держит строй — пока я стою, Горн не падёт!»', '«Бейте сильнее. Мой щит закалён в Первом Пламени.»'],
    ragnar:           ['«Нагрей топоры добела — я соскучился по Колоссам!»', '«Одно слово, кузнец — и от их брони останется зола!»'],
    iskra:            ['«Гроза уже в ладонях. Куда направить разряд?»', '«Молния не просит разрешения — она просто бьёт!»'],
    valkyrie:         ['«Небесное копьё готово. Укажи мне цель!»', '«С высоты видно, где треснет любая броня.»'],
    seraphima:        ['«Свет Первого Горна исцелит всех, кто держит строй.»', '«Не бойся пепла — рассвет сильнее любой тьмы.»'],
    alchemist:        ['«Свежая колба! Главное — не трясти перед боем... ой.»', '«Яд и кислота? Нет, это... передовая алхимия!»'],
    goblin_pyro:      ['«Фитиль горит! Кто заказывал фейерверк покрупнее?!»', '«Бомбы готовы! Отойдите шага на три... лучше на пять!»'],
    lord_lava:        ['«Оковы пали. Моё пламя теперь служит Наковальне!»', '«Чувствуешь жар? Это сердце вулкана бьётся в такт.»'],
    cryo_colossus:    ['«Холод вечен. Враги замёрзнут раньше, чем взмахнут.»', '«Лёд и сталь — идеальная закалка для боя.»'],
    void_lord:        ['«Бездна смотрит на тебя... и сегодня она на твоей стороне.»', '«Тень не знает пощады. Укажи, кого стереть.»'],
    ash_dragon:       ['«Пепел вздымается с каждым взмахом моих крыльев!»', '«Небо над Горном принадлежит огню.»'],
    prime_colossus:   ['«Я ковал эпохи. Мой молот сокрушит любой Разлом.»', '«Встань за мной, наследник. Первый Горн не угаснет.»'],
    astral_architect: ['«Линии времени сходятся. Этот чертёж безупречен.»', '«Реальность хрупка — но твоя воля меняет уравнение.»'],
    vulcan:           ['«Цепь раскалена! Сейчас вырвем броню с корнем!»', '«Дай мне наковальню побольше — и я сломаю титана.»'],
    vector:           ['«Дроны на орбите. Слабая точка цели уже вычислена.»', '«Точность бьёт грубую силу. Проверим на практике?»'],
    selena:           ['«Лунный серп не оставляет следов... только тишину.»', '«В свете затмения их щиты — всего лишь стекло.»'],
    freya:            ['«Тетива натянута. Стрела найдёт цель сквозь метель.»', '«Северный ветер шепчет, что охота будет славной.»'],
    chronos_zero:     ['«Стрелки замерли на Нулевом Часе. Я перепишу исход этой битвы.»', '«Архитектор строил миры — я храню их время. Укажи, кого стереть.»'],
    morra:            ['«Три фонаря горят жаждой. Моя кровь — это приговор титанам.»', '«Пепел и души всегда возвращаются ко мне. Не моргай.»'],
    hephaestion:      ['«Доменное сердце пылает! Дай мне Колосса — я переплавлю его в слиток!»', '«Каждый удар делает меня больше и тяжелее. Горн проснулся!»'],
    aurelion_apex:    ['«Четыре стихии — не четыре врага, а один удар. Дай мне круг — и увидишь Золотого Дракона.»', '«Когда сойдутся Пламя, Лёд, Молния и Земля, ни один Колосс не устоит.»']
  },

  _heroFxRaf: null,
  _heroFxState: null,
  _heroFxStamps: null,
  _heroImgCache: null,
  _heroQuoteTimer: null,
  _heroQuoteIdx: {},
  _heroCountRaf: null,
  _pendingHeroForgeFx: null,

  _getUiGlowStamp(hexCol) {
    if (!this._heroFxStamps) this._heroFxStamps = {};
    var key = String(hexCol || '#ffd84a');
    if (this._heroFxStamps[key]) return this._heroFxStamps[key];
    var sc = document.createElement('canvas');
    sc.width = 48; sc.height = 48;
    var sctx = sc.getContext('2d');
    var g = sctx.createRadialGradient(24, 24, 2, 24, 24, 24);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, key);
    g.addColorStop(0.68, key + '55');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 48, 48);
    this._heroFxStamps[key] = sc;
    return sc;
  },

  _resolveHeroFxColors(cfg, clsCfg, actSk) {
    if (cfg && cfg.isMythic && !actSk) {
      return { col: cfg.mythicCol || '#4cf4ff', col2: cfg.mythicCol2 || '#c468ff' };
    }
    var col = (actSk && actSk.col) ? actSk.col : ((clsCfg && clsCfg.col) || '#ffd84a');
    var id = cfg ? cfg.id : '';
    var col2 = '#ffd84a';
    if (actSk && actSk.id && actSk.id.indexOf('abyss') !== -1) col2 = '#ff54d9';
    else if (actSk && actSk.id && (actSk.id.indexOf('solar') !== -1 || actSk.id.indexOf('phoenix') !== -1 || actSk.id.indexOf('celestial') !== -1)) col2 = '#fff29c';
    else if (id === 'iskra' || id === 'cryo_colossus' || id === 'freya' || id === 'vector') col2 = '#66f2ff';
    else if (id === 'void_lord' || id === 'astral_architect' || id === 'selena') col2 = '#d478ff';
    else if (id === 'alchemist') col2 = '#7dff88';
    else if (id === 'ragnar' || id === 'lord_lava' || id === 'vulcan' || id === 'ash_dragon' || id === 'goblin_pyro') col2 = '#ff8c2e';
    return { col: col, col2: col2 };
  },

  _loadHeroFxImg(assetKey) {
    if (!assetKey || !FCL.CONFIG || !FCL.CONFIG.ASSETS || !FCL.CONFIG.ASSETS[assetKey]) return null;
    if (!this._heroImgCache) this._heroImgCache = {};
    if (!this._heroImgCache[assetKey]) {
      var im = new Image();
      im.src = FCL.CONFIG.ASSETS[assetKey];
      this._heroImgCache[assetKey] = im;
    }
    return this._heroImgCache[assetKey];
  },

  _drawHeroStrips(ctx, img, drawX, drawY, drawW, drawH, bendPx, waveAmp, wavePhase) {
    var iw = img.naturalWidth || img.width;
    var ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    var strips = 12;
    for (var s = 0; s < strips; s++) {
      var frac = (s + 0.5) / strips;
      var plantK = Math.max(0, 1.0 - Math.pow(frac, 2.2));
      var bell = Math.exp(-Math.pow((frac - 0.44) / 0.26, 2));
      var dx = bendPx * bell * plantK + Math.sin(wavePhase + frac * 4.2) * waveAmp * plantK;
      var sy0 = Math.round((s * ih) / strips);
      var sy1 = Math.round(((s + 1) * ih) / strips);
      var dy0 = Math.round(drawY + (s * drawH) / strips);
      var dy1 = Math.round(drawY + ((s + 1) * drawH) / strips);
      if (sy1 > sy0 && dy1 > dy0) {
        ctx.drawImage(img, 0, sy0, iw, sy1 - sy0, drawX + dx, dy0, drawW, dy1 - dy0);
      }
    }
  },

  stopHeroFx() {
    if (this._heroFxRaf) {
      cancelAnimationFrame(this._heroFxRaf);
      this._heroFxRaf = null;
    }
    if (this._heroCountRaf) {
      cancelAnimationFrame(this._heroCountRaf);
      this._heroCountRaf = null;
    }
    if (this._heroQuoteTimer) {
      clearTimeout(this._heroQuoteTimer);
      this._heroQuoteTimer = null;
    }
  },

  _animateHeroCounters(prevLv, newLv, prevAtk, newAtk) {
    if (this._heroCountRaf) { cancelAnimationFrame(this._heroCountRaf); this._heroCountRaf = null; }
    var atkEl = document.getElementById('hd-atk-val');
    var lvNum = document.getElementById('hd-lv-num');
    var lvHex = document.getElementById('hd-lv-hex');
    if (lvHex) {
      lvHex.classList.remove('is-counter-pop');
      void lvHex.offsetWidth;
      lvHex.classList.add('is-counter-pop');
    }
    if (atkEl) {
      atkEl.classList.remove('is-counter-pop');
      void atkEl.offsetWidth;
      atkEl.classList.add('is-counter-pop');
    }
    if ((prevAtk === undefined || prevAtk === newAtk) && (prevLv === undefined || prevLv === newLv)) return;
    var self = this;
    if (lvNum && newLv !== undefined) lvNum.textContent = String(newLv);
    var t0 = performance.now();
    var dur = 180;
    function stepC(now) {
      var p = Math.min(1, (now - t0) / dur);
      var ease = 1 - Math.pow(1 - p, 3);
      if (atkEl && prevAtk !== undefined && newAtk !== undefined) {
        atkEl.textContent = Math.round(prevAtk + (newAtk - prevAtk) * ease) + ' АТК';
      }
      if (p < 1 && self.curScreen === 'hero') {
        self._heroCountRaf = requestAnimationFrame(stepC);
      } else {
        if (atkEl && newAtk !== undefined) atkEl.textContent = newAtk + ' АТК';
        self._heroCountRaf = null;
      }
    }
    this._heroCountRaf = requestAnimationFrame(stepC);
  },

  triggerHeroForgeBurst(burstCol) {
    var hs = this._heroFxState;
    if (!hs) return;
    var col = burstCol || hs.col || '#ffd84a';
    hs.rings.push({ r: 10, maxR: 118, life: 0.44, max: 0.44, col: col });
    hs.flash = Math.max(hs.flash, 0.72);
    for (var i = 0; i < 22; i++) {
      var ang = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.25;
      var spd = 75 + Math.random() * 145;
      hs.bursts.push({
        x: 0.50, y: 0.54,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        r: 2.0 + Math.random() * 2.8,
        life: 0.40 + Math.random() * 0.34,
        max: 0.74,
        col: (i % 3 === 0) ? '#fff7d6' : col
      });
    }
  },

  triggerHeroTapStrike(cfg, st, clsCfg, actSk) {
    var nowTap = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    if (this._lastHeroTapAt && (nowTap - this._lastHeroTapAt) < 420) return;
    this._lastHeroTapAt = nowTap;
    if (this._heroTapTimers && this._heroTapTimers.length) {
      this._heroTapTimers.forEach(function(tid) { clearTimeout(tid); });
    }
    this._heroTapTimers = [];
    var hs = this._heroFxState;
    if (FCL.AUDIO) {
      if (!FCL.AUDIO.playBuf || !FCL.AUDIO.playBuf('parry', 0.34, 1.06, 0, 0, 0.28)) {
        FCL.AUDIO.click();
      }
      if (FCL.AUDIO.voiceBlip && cfg) {
        this._heroTapTimers.push(setTimeout(function() { if (FCL.AUDIO && FCL.AUDIO.voiceBlip) FCL.AUDIO.voiceBlip(cfg.name || cfg.id, 1); }, 95));
      }
    }
    if (hs) {
      hs.strikeT = 0.56;
      hs.strikeMax = 0.56;
      hs.slashDir = (hs.slashDir === 1) ? -1 : 1;
      this.triggerHeroForgeBurst(hs.col);
    }
    // Show cycling character quote in #hd-quote-bubble (does not block any buttons!)
    var qEl = document.getElementById('hd-quote-bubble');
    if (qEl && cfg) {
      var pool = (this.HERO_TAP_QUOTES && this.HERO_TAP_QUOTES[cfg.id]) || ['«Готов к бою за Первый Горн!»'];
      var qi = (this._heroQuoteIdx[cfg.id] || 0) % pool.length;
      this._heroQuoteIdx[cfg.id] = qi + 1;
      var qCol = (actSk && actSk.col) || (clsCfg && clsCfg.col) || '#ffd84a';
      qEl.textContent = pool[qi];
      qEl.style.borderColor = qCol;
      qEl.classList.remove('show');
      void qEl.offsetWidth;
      qEl.classList.add('show');
      if (this._heroQuoteTimer) clearTimeout(this._heroQuoteTimer);
      this._heroQuoteTimer = setTimeout(function() {
        var el = document.getElementById('hd-quote-bubble');
        if (el) el.classList.remove('show');
      }, 2400);
    }
  },

  startHeroFx(cfg, st, clsCfg, actSk) {
    this.stopHeroFx();
    var cvs = document.getElementById('hero-fx-canvas');
    if (!cvs || !cfg) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    var self = this;

    var cols = this._resolveHeroFxColors(cfg, clsCfg, actSk);
    var idleKey = (actSk && FCL.CONFIG.ASSETS[actSk.asset]) ? actSk.asset : cfg.asset;
    var atkKey = (actSk && FCL.CONFIG.ASSETS[actSk.asset + '_atk'])
      ? (actSk.asset + '_atk')
      : (FCL.CONFIG.ASSETS[cfg.asset + '_atk'] ? (cfg.asset + '_atk') : idleKey);
    var idleImg = this._loadHeroFxImg(idleKey);
    var atkImg = this._loadHeroFxImg(atkKey);
    var pedRuneImg = this._loadHeroFxImg('anim_pedestal_rune');
    var coalKey = cfg.coalition || 'earth';
    var tapVfxKey = cfg.isApex
      ? 'anim_rx_execution_seal'
      : (coalKey === 'flame' ? 'anim_rx_thermal_shock'
        : (coalKey === 'frost' ? 'anim_rx_cryo_plague'
          : (coalKey === 'storm' ? 'anim_rx_superconductor' : 'anim_shockwave_ring')));
    var tapSlashImg = this._loadHeroFxImg(tapVfxKey);
    var apexSealImg = cfg.isApex ? this._loadHeroFxImg('vfx_apex_floor_seal') : null;
    var mythicShimImg = cfg.isMythic ? this._loadHeroFxImg('anim_mythic_shimmer') : null;
    var elemAuraKey = (cfg.id === 'iskra' || cfg.id === 'cryo_colossus' || cfg.id === 'freya')
      ? 'anim_aura_freeze'
      : ((cfg.id === 'void_lord' || cfg.id === 'astral_architect' || cfg.id === 'selena' || cfg.id === 'morra')
        ? 'anim_void_portal'
        : ((cfg.id === 'alchemist') ? 'anim_aura_poison' : (cfg.isMythic ? 'anim_ult_aura' : 'anim_forge_fire')));
    var elemAuraImg = this._loadHeroFxImg(elemAuraKey);
    var unlocked = Boolean(st && st.unlocked);

    // Build deterministic 18-spark ambient elemental mote pool
    var s = 8812345;
    function rnd() {
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var motes = [];
    for (var i = 0; i < 18; i++) {
      motes.push({
        x: 0.14 + rnd() * 0.72,
        y: 0.12 + rnd() * 0.80,
        vx: (rnd() - 0.5) * 0.04,
        vy: -(0.06 + rnd() * 0.11),
        r: 1.5 + rnd() * 2.2,
        ph: rnd() * 6.28,
        alt: (i % 3 === 0)
      });
    }

    this._heroFxState = {
      heroId: cfg.id,
      coalition: coalKey,
      isApex: Boolean(cfg.isApex),
      isMythic: Boolean(cfg.isMythic),
      anchorX: (actSk && actSk.anchorX) || cfg.anchorX || 0.5,
      anchorAtkX: (actSk && actSk.anchorAtkX) || (actSk && actSk.anchorX) || cfg.anchorAtkX || 0.5,
      hoverAmp: cfg.hoverAmp || 0,
      unlocked: unlocked,
      idleImg: idleImg,
      atkImg: atkImg,
      col: cols.col,
      col2: cols.col2,
      t: 0,
      strikeT: 0,
      strikeMax: 0.56,
      slashDir: 1,
      flash: 0,
      beamT: 0,
      beamMax: 0.44,
      beamCol: cols.col,
      motes: motes,
      bursts: [],
      rings: [],
      floats: []
    };
    var hs = this._heroFxState;

    // Consume pending Anvil Strike upgrade celebration right on mount!
    if (this._pendingHeroForgeFx && this._pendingHeroForgeFx.heroId === cfg.id) {
      var pfx = this._pendingHeroForgeFx;
      this._pendingHeroForgeFx = null;
      hs.strikeT = 0.62;
      hs.strikeMax = 0.62;
      hs.beamT = pfx.beam ? 0.44 : 0;
      hs.beamMax = 0.44;
      hs.beamCol = pfx.col || cols.col;
      this.triggerHeroForgeBurst(pfx.col || cols.col);
      if (Array.isArray(pfx.floats)) {
        var flLen = pfx.floats.length;
        pfx.floats.forEach(function(fl, fi) {
          var offX = (flLen >= 3) ? (fi === 1 ? -0.18 : (fi === 2 ? 0.18 : 0)) : 0;
          hs.floats.push({
            txt: fl.txt, col: fl.col || '#ffe266', big: Boolean(fl.big),
            x: 0.50 + offX,
            y: 0.42 + fi * 0.10,
            vy: -(36 + fi * 4),
            life: 1.30 + fi * 0.12,
            max: 1.30 + fi * 0.12
          });
        });
      }
      if (pfx.shake) {
        var stEl = document.getElementById('hd-stage-tap');
        if (stEl) {
          stEl.classList.remove('hd-anvil-shake');
          void stEl.offsetWidth;
          stEl.classList.add('hd-anvil-shake');
        }
      }
      if (pfx.prevAtk !== undefined || pfx.prevLv !== undefined) {
        this._animateHeroCounters(pfx.prevLv, pfx.newLv, pfx.prevAtk, pfx.newAtk);
      }
    }
    var last = performance.now();

    function drawFrame(dt) {
      var host = cvs.parentElement;
      if (!host) return;
      var w = Math.max(180, host.clientWidth || 320);
      var h = Math.max(140, host.clientHeight || 220);
      var dpr = Math.min(1.5, window.devicePixelRatio || 1);
      var tw = Math.round(w * dpr), th = Math.round(h * dpr);
      if (cvs.width !== tw || cvs.height !== th) {
        cvs.width = tw;
        cvs.height = th;
      }
      hs.t += dt;
      if (hs.strikeT > 0) hs.strikeT = Math.max(0, hs.strikeT - dt);
      if (hs.beamT > 0) hs.beamT = Math.max(0, hs.beamT - dt);
      if (hs.flash > 0) hs.flash = Math.max(0, hs.flash - dt * 3.4);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var cx = w * 0.50;
      // Plant hero boots squarely on the flat stone top surface (measured 64% from bottom of hero_pedestal.webp)!
      var footY = h - Math.max(36, Math.round(h * 0.175));
      var stMain = self._getUiGlowStamp(hs.col);
      var stAlt = self._getUiGlowStamp(hs.col2);

      // 0. Overhead Atmospheric Forge Spotlight Cone (0 per-frame allocations!)
      var pedPulse = 0.5 + 0.5 * Math.sin(hs.t * 2.6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.16 + pedPulse * 0.06 + hs.flash * 0.14;
      ctx.drawImage(stMain, cx - w * 0.34, -h * 0.18, w * 0.68, h * 0.72);
      ctx.restore();

      // 1. Subtle Elemental Floor Bounce Glow + Soft Ground Contact Shadow + Apex Rotating Seal
      ctx.save();
      ctx.fillStyle = 'rgba(5, 3, 4, 0.58)';
      ctx.beginPath();
      ctx.ellipse(cx, footY + 1, Math.min(w * 0.24, 62), 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.34 + pedPulse * 0.14 + hs.flash * 0.32;
      ctx.drawImage(stMain, cx - w * 0.32, footY - 26, w * 0.64, 42);

      if (hs.isApex && apexSealImg && apexSealImg.complete && apexSealImg.naturalWidth > 0) {
        ctx.save();
        ctx.translate(cx, footY - 4);
        ctx.scale(1.0, 0.34);
        ctx.rotate(hs.t * 0.42);
        ctx.globalAlpha = 0.58 + pedPulse * 0.18;
        var asSz = Math.min(w * 0.64, 210);
        ctx.drawImage(apexSealImg, -asSz * 0.5, -asSz * 0.5, asSz, asSz);
        ctx.restore();
      }
      var activePedSheet = (hs.isMythic && mythicShimImg && mythicShimImg.complete && mythicShimImg.naturalWidth > 0) ? mythicShimImg : pedRuneImg;
      if (activePedSheet && activePedSheet.complete && activePedSheet.naturalWidth > 0) {
        var prW = Math.min(w * 0.68, 220);
        var prH = prW * 0.66;
        var pcw = activePedSheet.naturalWidth * 0.25, pch = activePedSheet.naturalHeight * 0.5;
        var pRaw = (hs.t * 10) % 8;
        var pf0 = Math.floor(pRaw) & 7, pf1 = (pf0 + 1) & 7, pFr = pRaw - Math.floor(pRaw);
        var pAl = 0.72 + pedPulse * 0.20 + hs.flash * 0.25;
        ctx.globalAlpha = Math.min(1, pAl * (1 - pFr * 0.42));
        ctx.drawImage(activePedSheet, (pf0 & 3) * pcw, (pf0 >> 2) * pch, pcw, pch, cx - prW * 0.5, footY - prH * 0.56, prW, prH);
        if (pFr > 0.06) {
          ctx.globalAlpha = Math.min(1, pAl * pFr * 0.62);
          ctx.drawImage(activePedSheet, (pf1 & 3) * pcw, (pf1 >> 2) * pch, pcw, pch, cx - prW * 0.5, footY - prH * 0.56, prW, prH);
        }
      } else {
        ctx.translate(cx, footY - 2);
        ctx.scale(1, 0.28);
        ctx.rotate(hs.t * 0.45);
        ctx.strokeStyle = hs.col;
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.52 + pedPulse * 0.22;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(w * 0.27, 86), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Hero Sprite with 12-Strip Breathing + Instant Tap-to-Strike _atk Pose!
      var useAtk = Boolean(hs.strikeT > 0.06 && hs.atkImg && hs.atkImg.complete && hs.atkImg.naturalWidth > 0);
      var curImg = useAtk ? hs.atkImg : hs.idleImg;
      var fallbackEl = document.getElementById('hd-big-hero');
      if (hs.unlocked && curImg && curImg.complete && curImg.naturalWidth > 0) {
        if (fallbackEl && !fallbackEl.classList.contains('is-canvas-driven')) {
          fallbackEl.classList.add('is-canvas-driven');
        }
        var spProg = hs.strikeT > 0 ? (1 - hs.strikeT / Math.max(0.01, hs.strikeMax)) : 0;
        var strikeEase = hs.strikeT > 0 ? Math.sin(Math.min(1, spProg * 1.15) * Math.PI) : 0;
        var breath = Math.sin(hs.t * 2.5);
        var maxH = h * (useAtk ? 0.82 : 0.78);
        var asp = curImg.naturalWidth / Math.max(1, curImg.naturalHeight);
        var drawH = Math.round(maxH);
        var drawW = Math.round(drawH * asp);
        if (drawW > w * 0.90) {
          drawW = Math.round(w * 0.90);
          drawH = Math.round(drawW / Math.max(0.2, asp));
        }

        // v19.4.0 Director Remaster S4: Layered Elemental Showcase Aura (Dual Glow + Animated 4x2 Elemental Sheet!)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var auraY = footY - drawH * 0.48;
        var auraR = Math.max(drawW, drawH) * 0.62;
        ctx.globalAlpha = 0.36 + pedPulse * 0.16 + strikeEase * 0.32;
        ctx.drawImage(stMain, cx - auraR, auraY - auraR, auraR * 2, auraR * 2);
        var altR = auraR * (0.72 + pedPulse * 0.10);
        ctx.globalAlpha = 0.24 + (1 - pedPulse) * 0.14 + strikeEase * 0.24;
        ctx.drawImage(stAlt, cx - altR, auraY - altR * 0.92, altR * 2, altR * 1.84);
        if (elemAuraImg && elemAuraImg.complete && elemAuraImg.naturalWidth > 0) {
          var eaW = Math.min(w * 0.86, drawW * 1.48);
          var eaH = Math.min(h * 0.92, drawH * 1.18);
          var ecw = elemAuraImg.naturalWidth * 0.25, ech = elemAuraImg.naturalHeight * 0.5;
          var eRaw = (hs.t * 9.5) % 8;
          var ef0 = Math.floor(eRaw) & 7, ef1 = (ef0 + 1) & 7, eFr = eRaw - Math.floor(eRaw);
          var eAl = (hs.isMythic ? 0.44 : 0.34) + pedPulse * 0.10 + strikeEase * 0.22;
          ctx.globalAlpha = Math.min(0.66, eAl * (1 - eFr * 0.40));
          ctx.drawImage(elemAuraImg, (ef0 & 3) * ecw, (ef0 >> 2) * ech, ecw, ech, cx - eaW * 0.5, auraY - eaH * 0.50, eaW, eaH);
          if (eFr > 0.08) {
            ctx.globalAlpha = Math.min(0.66, eAl * eFr * 0.58);
            ctx.drawImage(elemAuraImg, (ef1 & 3) * ecw, (ef1 >> 2) * ech, ecw, ech, cx - eaW * 0.5, auraY - eaH * 0.50, eaW, eaH);
          }
        }
        ctx.restore();

        // Elastic breathing + tap strike transform (boots stay planted!)
        ctx.save();
        var sx = 1.0 + breath * 0.012 + strikeEase * 0.085;
        var sy = 1.0 - breath * 0.014 + strikeEase * 0.055;
        var lungeX = strikeEase * 12 * hs.slashDir;
        var levY = hs.hoverAmp ? (-4 + Math.sin(hs.t * 3.6) * hs.hoverAmp) : 0;
        var hopY = -strikeEase * 8 + levY;
        var ancX = useAtk ? (hs.anchorAtkX || 0.5) : (hs.anchorX || 0.5);
        ctx.translate(cx + lungeX, footY + hopY);
        ctx.scale(sx, sy);
        var bendPx = strikeEase * 11 * hs.slashDir;
        var waveAmp = useAtk ? 2.4 : (hs.isMythic ? 2.0 : 1.5);
        self._drawHeroStrips(ctx, curImg, -drawW * ancX, -drawH, drawW, drawH, bendPx, waveAmp, hs.t * (useAtk ? 6.5 : 3.0));
        ctx.restore();

        // Orbiting 4-Element Art Orbs around Aurelion on Pedestal!
        if (hs.isApex) {
          var orbKeys = ['orb_apex_flame', 'orb_apex_frost', 'orb_apex_storm', 'orb_apex_earth'];
          for (var oi = 0; oi < 4; oi++) {
            var oImg = self._loadHeroFxImg(orbKeys[oi]);
            if (!oImg || !oImg.complete || !oImg.naturalWidth) continue;
            var ang = hs.t * 1.15 + oi * (Math.PI * 0.5);
            var ox = cx + Math.cos(ang) * Math.min(w * 0.31, 92);
            var oy = footY - drawH * 0.52 + Math.sin(ang) * 24;
            var oz = 0.78 + 0.24 * Math.sin(ang);
            var osz = Math.round(24 * oz);
            ctx.save();
            ctx.globalAlpha = 0.72 + 0.26 * Math.sin(ang);
            ctx.drawImage(oImg, ox - osz * 0.5, oy - osz * 0.5, osz, osz);
            ctx.restore();
          }
        }
      }

      // 3.5. Vertical Molten Anvil Strike Beam on Upgrade!
      if (hs.strikeT > 0.02 && tapSlashImg && tapSlashImg.complete && tapSlashImg.naturalWidth > 0) {
        var spT = 1 - hs.strikeT / Math.max(0.01, hs.strikeMax);
        var sfi = Math.min(7, Math.floor(spT * 8));
        var tcw = tapSlashImg.naturalWidth * 0.25, tch = tapSlashImg.naturalHeight * 0.5;
        var tsSz = Math.min(w, h) * 0.72;
        ctx.save();
        ctx.translate(cx + 18, footY - h * 0.40);
        ctx.scale(hs.slashDir || 1, 1);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - spT * 0.65);
        ctx.drawImage(tapSlashImg, (sfi & 3) * tcw, (sfi >> 2) * tch, tcw, tch, -tsSz * 0.5, -tsSz * 0.5, tsSz, tsSz);
        ctx.restore();
      }
      if (hs.beamT > 0) {
        var bp = hs.beamT / Math.max(0.01, hs.beamMax || 0.44);
        var bCol = hs.beamCol || '#ffd84a';
        var bW = (24 + bp * 58);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (!self._heroBeamStamps) self._heroBeamStamps = {};
        var bSt = self._heroBeamStamps[bCol];
        if (!bSt) {
          var bc = document.createElement('canvas'); bc.width = 64; bc.height = 8;
          var bx = bc.getContext('2d');
          var bg = bx.createLinearGradient(0, 0, 64, 0);
          bg.addColorStop(0, 'rgba(255,216,74,0)');
          bg.addColorStop(0.32, bCol + '99');
          bg.addColorStop(0.5, '#fffbe6');
          bg.addColorStop(0.68, bCol + '99');
          bg.addColorStop(1, 'rgba(255,216,74,0)');
          bx.fillStyle = bg; bx.fillRect(0, 0, 64, 8);
          bSt = self._heroBeamStamps[bCol] = bc;
        }
        ctx.globalAlpha = Math.min(0.92, bp * 1.15);
        ctx.drawImage(bSt, cx - bW, 0, bW * 2, footY + 6);
        // Anvil floor flare burst
        ctx.globalAlpha = bp * 0.85;
        var stBeam = self._getUiGlowStamp(bCol);
        ctx.drawImage(stBeam, cx - w * 0.42, footY - 38, w * 0.84, 64);
        ctx.restore();
      }

      // 4. Shockwave Rings (Tap / Forge Upgrade)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var ri = hs.rings.length - 1; ri >= 0; ri--) {
        var rg = hs.rings[ri];
        rg.life -= dt;
        if (rg.life <= 0) { hs.rings.splice(ri, 1); continue; }
        var rp = 1 - rg.life / rg.max;
        ctx.globalAlpha = (1 - rp) * 0.82;
        ctx.strokeStyle = rg.col;
        ctx.lineWidth = 4.5 * (1 - rp) + 1.2;
        ctx.beginPath();
        ctx.arc(cx, footY - h * 0.42, rg.r + (rg.maxR - rg.r) * rp, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 5. v18.5.6 Element-Specific Hero Diorama Particles (Reverse:1999 / AFK Journey — zero soap bubbles!)
      var hId = hs.heroId || '';
      var isCryoH = (hId === 'iskra' || hId === 'cryo_colossus' || hId === 'freya');
      var isVoidH = (hId === 'void_lord' || hId === 'astral_architect' || hId === 'selena' || hId === 'morra');
      var isChronoH = (hId === 'chronos_zero' || hId === 'vector' || hId === 'prime_colossus' || hId === 'seraphima');
      for (var mi = 0; mi < hs.motes.length; mi++) {
        var m = hs.motes[mi];
        var dvx = isCryoH ? (-Math.abs(m.vx) * 1.4 - 0.04) : (m.vx + Math.sin(hs.t * 2.1 + m.ph) * 0.024);
        var dvy = isCryoH ? (Math.abs(m.vy) * 0.75) : m.vy;
        m.x += dvx * dt;
        m.y += dvy * dt;
        if (isCryoH && m.y > 0.94) { m.y = 0.04; m.x = 0.14 + ((m.x + 0.37) % 0.78); }
        else if (!isCryoH && m.y < 0.04) { m.y = 0.92; m.x = 0.14 + ((m.x + 0.31) % 0.72); }
        if (m.x < 0.04) m.x = 0.96; else if (m.x > 0.96) m.x = 0.04;
        var mx = m.x * w, my = m.y * h;
        var mFade = Math.min(1, Math.min(m.y * 5, (0.98 - m.y) * 5));
        var mTw = 0.45 + 0.55 * Math.sin(hs.t * 4.8 + m.ph);
        var mA = Math.max(0, Math.min(0.86, mFade * mTw * 0.80));
        if (isVoidH && mi % 3 === 0) {
          // Dark drifting spectral ash flake for Morra / Void / Selena
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = mA * 0.65;
          ctx.translate(mx, my);
          ctx.rotate(hs.t * 1.8 + m.ph);
          ctx.fillStyle = '#120814';
          ctx.beginPath(); ctx.ellipse(0, 0, m.r * 1.6, m.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (isCryoH) {
          // Crisp angled frost crystal needle
          ctx.globalAlpha = mA * 0.72;
          ctx.strokeStyle = '#d4fbff';
          ctx.lineWidth = Math.max(1.0, m.r * 0.45);
          ctx.beginPath();
          ctx.moveTo(mx, my); ctx.lineTo(mx - m.r * 2.4, my + m.r * 1.9);
          ctx.stroke();
        } else if (isChronoH) {
          // Diamond star/clock spark glint
          var mrC = m.r * 2.5;
          ctx.globalAlpha = mA * 0.65;
          ctx.drawImage(m.alt ? stAlt : stMain, mx - mrC, my - mrC, mrC * 2, mrC * 2);
          ctx.globalAlpha = mA * 0.92;
          ctx.fillStyle = '#fff9de';
          var dR = m.r * 1.35;
          ctx.beginPath();
          ctx.moveTo(mx, my - dR); ctx.lineTo(mx + dR * 0.55, my); ctx.lineTo(mx, my + dR); ctx.lineTo(mx - dR * 0.55, my);
          ctx.closePath(); ctx.fill();
        } else {
          // Tapered molten forge ember streak
          var mrF = m.r * 2.4;
          ctx.globalAlpha = mA * 0.62;
          ctx.drawImage(m.alt ? stAlt : stMain, mx - mrF, my - mrF, mrF * 2, mrF * 2);
          ctx.save();
          ctx.globalAlpha = mA * 0.90;
          ctx.translate(mx, my);
          ctx.rotate(Math.atan2(dvy, dvx));
          var eL = 2.5 + m.r * 2.0;
          ctx.fillStyle = '#fff5cc';
          ctx.beginPath();
          ctx.moveTo(eL, 0); ctx.lineTo(0, m.r * 0.34); ctx.lineTo(-eL * 0.75, 0); ctx.lineTo(0, -m.r * 0.34);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }

      // 6. Burst Sparks from Tap-Strike / Forge Upgrade
      for (var bi = hs.bursts.length - 1; bi >= 0; bi--) {
        var bp = hs.bursts[bi];
        bp.life -= dt;
        if (bp.life <= 0) { hs.bursts.splice(bi, 1); continue; }
        bp.x += (bp.vx * dt) / w;
        bp.y += (bp.vy * dt) / h;
        bp.vy += 240 * dt;
        var ba = Math.max(0, bp.life / bp.max);
        var bx = bp.x * w, by = bp.y * h;
        var br = bp.r * 2.8;
        ctx.globalAlpha = ba * 0.82;
        ctx.drawImage(stMain, bx - br, by - br, br * 2, br * 2);
        ctx.globalAlpha = ba;
        ctx.fillStyle = bp.col;
        ctx.beginPath(); ctx.arc(bx, by, bp.r * 0.75, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 7. Crisp Floating Stat-Gain Popups (+5 УР!, +660 HP, +167 ATK) right off the hero!
      if (hs.floats && hs.floats.length) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var fi = hs.floats.length - 1; fi >= 0; fi--) {
          var fl = hs.floats[fi];
          fl.life -= dt;
          if (fl.life <= 0) { hs.floats.splice(fi, 1); continue; }
          fl.y += (fl.vy * dt) / h;
          fl.vy *= Math.pow(0.28, dt);
          var fp = 1 - fl.life / fl.max;
          var fa = fp < 0.14 ? (fp / 0.14) : (fl.life < 0.28 ? (fl.life / 0.28) : 1);
          var fSc = fp < 0.14 ? (0.72 + (fp / 0.14) * 0.36) : 1.0;
          var fx = fl.x * w;
          var fy = Math.max(22, fl.y * h);
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, fa));
          ctx.translate(fx, fy);
          ctx.scale(fSc, fSc);
          ctx.font = (fl.big ? 'italic 900 15px "FCSerif", Georgia, serif' : '900 13px "FCNarrow", sans-serif');
          ctx.lineWidth = fl.big ? 4.5 : 3.8;
          ctx.strokeStyle = '#090403';
          ctx.strokeText(fl.txt, 0, 0);
          ctx.fillStyle = fl.col;
          ctx.fillText(fl.txt, 0, 0);
          ctx.restore();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    this._stepHeroFx = drawFrame;
    drawFrame(0.016);

    function tick(now) {
      if (self.curScreen !== 'hero' || !document.body.contains(cvs) || document.hidden) {
        self._heroFxRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (!document.hidden && !document.querySelector('.comic-modal.open')) {
        drawFrame(dt);
      }
      self._heroFxRaf = requestAnimationFrame(tick);
    }
    this._heroFxRaf = requestAnimationFrame(tick);
  },

  // ===== 7. LIVING CITADEL BASE ("БАЗА" — Interactive 2.5D Diorama + GPU Zoom into 4 Interior Rooms!) =====
  _baseZoomTimer: null,
  _baseZooming: false,
  _baseRoomFxRaf: null,
  _baseReturnZoom: false,

  _getCitadelBuildingMeta() {
    return {
      bastion: {
        id: 'bastion', short: 'БАСТИОН', full: 'БАСТИОН СТРАЖЕЙ',
        ico: 'cls_steel', col: '#4ce8ff', zoomX: 16, zoomY: 42,
        intKey: 'citadel_int_bastion', intPath: 'assets/sprites/arenas/citadel_int_bastion.webp',
        fxTheme: 'bastion'
      },
      spire: {
        id: 'spire', short: 'ШПИЛЬ', full: 'ШПИЛЬ РЕЗОНАНСА',
        ico: 'ether_eye', col: '#70e8ff', zoomX: 39, zoomY: 28,
        intKey: 'citadel_int_spire', intPath: 'assets/sprites/arenas/citadel_int_spire.webp',
        fxTheme: 'spire'
      },
      forge: {
        id: 'forge', short: 'КУЗНИЦА', full: 'ВЕЛИКАЯ КУЗНИЦА',
        ico: 'anvil', col: '#ff942e', zoomX: 62, zoomY: 48,
        intKey: 'citadel_int_forge', intPath: 'assets/sprites/arenas/citadel_int_forge.webp',
        fxTheme: 'forge'
      },
      mine: {
        id: 'mine', short: 'ШАХТА', full: 'ШАХТА И КАЗНА',
        ico: 'gold', col: '#ffd84a', zoomX: 86, zoomY: 52,
        intKey: 'citadel_int_mine', intPath: 'assets/sprites/arenas/citadel_int_mine.webp',
        fxTheme: 'mine'
      }
    };
  },

  enterBaseRoom(bid, skipZoom) {
    if (!bid || this._baseZooming) return;
    var bMeta = this._getCitadelBuildingMeta()[bid];
    if (!bMeta) return;
    var self = this;

    // Tactile building-specific audio
    if (FCL.AUDIO) {
      if (bid === 'forge' && FCL.AUDIO.forge) FCL.AUDIO.forge();
      else if (bid === 'spire' && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);
      else if (bid === 'mine' && FCL.AUDIO.coin) FCL.AUDIO.coin();
      else if (FCL.AUDIO.click) FCL.AUDIO.click();
    }

    if (skipZoom || this.baseSelBld) {
      this.baseSelBld = bid;
      this.baseSmeltOpen = false;
      this.baseOrderOpen = false;
      this.renderBase();
      return;
    }

    var stage = document.getElementById('base-map-stage');
    if (this._triggerCitadelTapSpark) {
      this._triggerCitadelTapSpark(bMeta.zoomX / 100, bMeta.zoomY / 100, bMeta.col);
    }
    if (!stage) {
      this.baseSelBld = bid;
      this.renderBase();
      return;
    }

    if (document.activeElement && document.activeElement.blur) {
      try { document.activeElement.blur(); } catch (e) {}
    }
    this._baseZooming = true;
    var zoneEl = stage.querySelector('.base-bzone[data-bid="' + bid + '"]');
    if (zoneEl) zoneEl.classList.add('is-tapped');
    stage.style.webkitTransformOrigin = bMeta.zoomX + '% ' + bMeta.zoomY + '%';
    stage.style.transformOrigin = bMeta.zoomX + '% ' + bMeta.zoomY + '%';
    stage.classList.remove('is-zooming-out');
    stage.classList.add('is-zooming-in');

    if (this._baseZoomTimer) clearTimeout(this._baseZoomTimer);
    this._baseZoomTimer = setTimeout(function() {
      self._baseZoomTimer = null;
      self._baseZooming = false;
      self.baseSelBld = bid;
      self.baseSmeltOpen = false;
      self.baseOrderOpen = false;
      self.renderBase();
    }, 220);
  },

  exitBaseRoom() {
    if (this._baseZoomTimer) { clearTimeout(this._baseZoomTimer); this._baseZoomTimer = null; }
    this._baseZooming = false;
    if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
    this.baseSelBld = null;
    this.baseSmeltOpen = false;
    this.baseOrderOpen = false;
    this._baseReturnZoom = true;
    this.renderBase();
  },

  renderBase() {
    var m = FCL.STATE.meta;
    var totalLv = (m.base.forge || 0) + (m.base.bastion || 0) + (m.base.mine || 0) + (m.base.spire || 0);
    var maxTotalLv = FCL.CONFIG.BASE_BUILDINGS.reduce(function(acc, b) { return acc + b.maxLv; }, 0);
    var crestKey = totalLv >= 12 ? 'citadel_peak' : (totalLv >= 5 ? 'citadel_mid' : 'citadel_ruin');
    var stageName = totalLv >= 12 ? 'ВЕЛИКАЯ ЦИТАДЕЛЬ' : (totalLv >= 5 ? 'КРЕПОСТЬ ГОРНА' : 'ВОЗРОЖДЁННЫЕ РУИНЫ');
    var resLv = FCL.STATE.getResonanceLevel ? FCL.STATE.getResonanceLevel() : 0;
    var choicePerk = FCL.STATE.getStoryChoicePerk ? FCL.STATE.getStoryChoicePerk() : null;
    var self = this;

    var stage = document.getElementById('base-map-stage');
    if (!stage) return;

    this._ensureBaseProps();

    var bgKey = totalLv >= 12 ? 'citadel_bg_peak' : (totalLv >= 5 ? 'citadel_bg_mid' : 'citadel_bg_ruin');
    var bgUrl = (FCL.CONFIG.ASSETS[bgKey] || FCL.CONFIG.ASSETS.ui_base_citadel || FCL.CONFIG.ASSETS[crestKey]);
    stage.setAttribute('data-citadel-epoch', bgKey);
    stage.setAttribute('data-choice-perk', choicePerk ? choicePerk.id : 'none');

    if (this._lastCitadelEpoch && this._lastCitadelEpoch !== bgKey) {
      stage.classList.remove('epoch-flash');
      void stage.offsetWidth;
      stage.classList.add('epoch-flash');
      if (this.showToast) this.showToast('ЭПОХА ЦИТАДЕЛИ: ' + stageName + '!', '#ffd84a');
      if (FCL.AUDIO && FCL.AUDIO.win) FCL.AUDIO.win();
    }
    this._lastCitadelEpoch = bgKey;

    var bMetaMap = this._getCitadelBuildingMeta();
    var anySmelt = (FCL.CONFIG.SMELT_RECIPES || []).some(function(rec) {
      var gCost = FCL.STATE.getSmeltRecipeCost ? FCL.STATE.getSmeltRecipeCost(rec) : rec.gold;
      return (m.mats[rec.from] || 0) >= rec.fromQty && m.gold >= gCost;
    });
    var tribWins = (m.tribute && m.tribute.wins) || 0;
    var tribGold = (m.tribute && m.tribute.gold) || 0;
    var tribSparks = (m.tribute && m.tribute.sparks) || 0;
    var trophyBon = FCL.STATE.getCitadelTrophyBonuses ? FCL.STATE.getCitadelTrophyBonuses() : { count: 0, unlocked: {} };
    var trophyList = (FCL.CONFIG && FCL.CONFIG.CITADEL_BOSS_TROPHIES) || [];

    // ===== MODE B: DEDICATED INTERACTIVE BUILDING INTERIOR ROOM =====
    if (this.baseSelBld && bMetaMap[this.baseSelBld]) {
      this.stopBaseFx();
      stage.classList.remove('is-zooming-in', 'is-zooming-out');
      stage.classList.add('is-room-open');
      stage.style.webkitTransformOrigin = '50% 50%';
      stage.style.transformOrigin = '50% 50%';
      this.renderBaseRoom(stage, this.baseSelBld, m, bMetaMap, {
        totalLv: totalLv, maxTotalLv: maxTotalLv, resLv: resLv, choicePerk: choicePerk,
        anySmelt: anySmelt, tribWins: tribWins, tribGold: tribGold, tribSparks: tribSparks,
        trophyBon: trophyBon, trophyList: trophyList
      });
      return;
    }

    // ===== MODE A: CLEAN LIVING CITADEL DIORAMA OVERVIEW =====
    this.stopBaseRoomFx();
    stage.classList.remove('is-room-open', 'is-zooming-in', 'has-drawer');
    stage.style.backgroundImage = 'linear-gradient(180deg, rgba(10,6,4,0.22) 0%, rgba(10,6,4,0.03) 44%, rgba(8,5,4,0.62) 100%), url(' + bgUrl + ')';

    if (this._baseReturnZoom) {
      this._baseReturnZoom = false;
      stage.classList.remove('is-zooming-out');
      void stage.offsetWidth;
      stage.classList.add('is-zooming-out');
    }

    var zonesHtml = FCL.CONFIG.BASE_BUILDINGS.map(function(b) {
      var bm = bMetaMap[b.id] || { short: b.name, ico: 'anvil', col: '#ffd84a' };
      var lv = m.base[b.id] || 0;
      var bpCnt = (m.baseBlueprints && m.baseBlueprints[b.id]) || 0;
      var cost = Math.round(b.baseCost * Math.pow(1.65, lv));
      var maxed = lv >= b.maxLv;
      var canUp = !maxed && (bpCnt > 0 || m.gold >= cost);
      var subBadge = '';
      var hasAlert = canUp;
      if (b.id === 'mine' && tribGold > 0) {
        subBadge = 'ДАНЬ!';
        hasAlert = true;
      } else if (b.id === 'forge' && anySmelt) {
        subBadge = 'ТИГЕЛЬ';
        hasAlert = true;
      } else if (b.id === 'spire' && resLv > 0) {
        subBadge = 'СИНХР.' + resLv;
      } else if (b.id === 'bastion' && trophyBon.count > 0) {
        subBadge = 'ТРОФ.' + trophyBon.count + '/' + trophyList.length;
      } else if (!maxed && bpCnt > 0) {
        subBadge = 'ЧЕРТ.×' + bpCnt;
      } else {
        subBadge = lv > 0 ? ('+' + (lv * b.bonusPerLv) + '%') : 'ПОСТРОИТЬ';
      }
      return '<button type="button" class="base-bzone bzone-' + b.id + (canUp ? ' can-up' : '') + (maxed ? ' is-max' : '') + (hasAlert ? ' has-alert' : '') + '" data-bid="' + b.id + '" title="Войти в ' + bm.full + '">' +
        '<span class="bzone-hit-glow" style="border-color:' + bm.col + '"></span>' +
        '<span class="bzone-token">' +
          '<img class="bzt-bg" src="assets/ui/citadel_plaque.webp" alt="" draggable="false">' +
          '<span class="bzt-inner">' +
            '<span class="bzt-ico">' + FCL.ICONS.get(bm.ico, 'ico-xs') + '</span>' +
            '<span class="bzt-txt"><b>' + bm.short + ' ' + lv + '/' + b.maxLv + '</b><em>' + subBadge + '</em></span>' +
          '</span>' +
          (canUp ? '<i class="bzt-up-badge">' + (bpCnt > 0 ? '★' : '▲') + '</i>' : (b.id === 'mine' && tribGold > 0 ? '<i class="bzt-up-badge is-gold">!</i>' : '')) +
        '</span>' +
      '</button>';
    }).join('');

    var tribStatus = tribWins >= 8 ? 'ПОЛОН!' : (tribGold > 0 ? ('+' + tribGold + ' Зол.') : (tribWins + '/8 боёв'));
    var bottomHtml =
      '<div class="base-bottom-dock is-clean-citadel">' +
        '<div class="base-dock-left">' +
          '<button type="button" class="cbtn base-art-dark-btn base-forge-jump-btn" id="btn-base-to-forge" title="Перейти в Лавку, Паки и Колоду">' +
            FCL.ICONS.get('anvil', 'ico-xs') + ' <span>ЛАВКА • ПАКИ • КОЛОДА ›</span>' +
          '</button>' +
        '</div>' +
        '<div class="base-dock-right">' +
          (tribGold > 0
            ? ('<button type="button" class="cbtn is-art-gold-cta base-claim-btn" id="btn-base-claim">' +
                 '<img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false">' +
                 '<span class="cta-art-inner">' + FCL.ICONS.get('gold', 'ico-xs') + ' <b>ЗАБРАТЬ ДАНЬ +' + tribGold + '</b></span>' +
               '</button>')
            : ('<button type="button" class="cbtn base-art-dark-btn base-trib-peek" id="btn-base-mine-jump">' +
                 FCL.ICONS.get('gold', 'ico-xs') + ' <span>КАЗНА • ' + tribStatus + '</span>' +
               '</button>')) +
        '</div>' +
      '</div>';

    stage.innerHTML =
      '<canvas class="base-fx-canvas" id="base-fx-canvas"></canvas>' +
      '<div class="base-top-hud is-minimal-hud">' +
        '<div class="base-title-badge">' +
          '<img class="base-crest-thumb" src="' + FCL.CONFIG.ASSETS[crestKey] + '" alt="">' +
          '<span>' + stageName + ' • УР. ' + totalLv + '/' + maxTotalLv + '</span>' +
        '</div>' +
        (resLv > 0 ? ('<div class="base-res-pill is-forged-top">' + FCL.ICONS.get('ether_eye', 'ico-xs') + ' <span>СИНХР. УР.' + resLv + '</span></div>') : '') +
        (choicePerk ? ('<button type="button" class="base-choice-pill is-' + choicePerk.id + '" id="btn-base-choice-perk" title="' + choicePerk.short + '">' + FCL.ICONS.get(choicePerk.id === 'forgive' ? 'ember' : 'anvil', 'ico-xs') + ' <span>' + choicePerk.name.toUpperCase() + '</span></button>') : '') +
        '<div class="base-tap-hint">Нажми на здание, чтобы войти</div>' +
      '</div>' +
      zonesHtml +
      bottomHtml;

    var cpBtn = document.getElementById('btn-base-choice-perk');
    if (cpBtn && choicePerk) {
      cpBtn.addEventListener('click', function() {
        FCL.AUDIO.click();
        if (self.showToast) self.showToast(choicePerk.name + ': ' + choicePerk.short, choicePerk.col);
      });
    }

    var zoneBtns = stage.querySelectorAll('.base-bzone');
    for (var zi = 0; zi < zoneBtns.length; zi++) {
      (function(zbtn) {
        zbtn.addEventListener('click', function(ev) {
          if (ev) ev.stopPropagation();
          var bid = zbtn.getAttribute('data-bid');
          self.enterBaseRoom(bid, false);
        });
      })(zoneBtns[zi]);
    }

    var btnToForge = document.getElementById('btn-base-to-forge');
    if (btnToForge) {
      btnToForge.addEventListener('click', function() {
        FCL.AUDIO.click();
        self._shopHubTab = 'packs';
        self.go('shop');
      });
    }

    var btnMineJump = document.getElementById('btn-base-mine-jump');
    if (btnMineJump) {
      btnMineJump.addEventListener('click', function() {
        self.enterBaseRoom('mine', false);
      });
    }

    var btnClaim = document.getElementById('btn-base-claim');
    if (btnClaim) {
      btnClaim.addEventListener('click', function() {
        var res = FCL.STATE.collectTribute();
        if (res) {
          FCL.AUDIO.coin();
          setTimeout(function() { FCL.AUDIO.coin(); }, 90);
          setTimeout(function() { FCL.AUDIO.coin(); }, 180);
          self.showToast('Собрана дань: +' + res.gold + ' золота, +' + res.sparks + ' искр!', '#5cff9d');
          self.syncTopBar();
          self.renderBase();
        }
      });
    }

    this.startBaseFx(m);
  },

  renderBaseRoom(stage, bid, m, bMetaMap, ctxInfo) {
    var self = this;
    var bm = bMetaMap[bid];
    var bCfg = (FCL.CONFIG.BASE_BUILDINGS || []).find(function(b) { return b.id === bid; });
    if (!bCfg || !bm) return;

    var lv = m.base[bid] || 0;
    var bpCnt = (m.baseBlueprints && m.baseBlueprints[bid]) || 0;
    var cost = Math.round(bCfg.baseCost * Math.pow(1.65, lv));
    var maxed = lv >= bCfg.maxLv;
    var canUp = !maxed && (bpCnt > 0 || m.gold >= cost);

    var intUrl = (FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[bm.intKey]) || bm.intPath;
    stage.style.backgroundImage = 'linear-gradient(180deg, rgba(10,6,5,0.42) 0%, rgba(10,6,5,0.22) 38%, rgba(8,5,4,0.78) 100%), url(' + intUrl + ')';

    // Upgrade description text
    var curDesc = '';
    var nextDesc = '';
    if (bid === 'spire') {
      var spireCap = Math.min(FCL.CONFIG.MAX_LEVEL || 30, lv * 6);
      curDesc = lv > 0
        ? ('Старт. Ярость <b>+' + (lv * 4) + '%</b> • Сферы <b>+' + (lv * 4) + '%</b> • Потолок Резонанса: <b>Ур.' + spireCap + '</b> (якорь = 3-й герой)' + (lv >= 3 ? ' • Сеты ×1.25' : '') + (lv >= 5 ? ' • Старт-Сфера ✓' : ''))
        : 'Улучши до Ур.1, чтобы открыть Синхронизацию уровней по 3-му сильнейшему герою.';
      if (!maxed) {
        var nLv = lv + 1;
        nextDesc = 'Ур.' + nLv + ': Ярость +' + (nLv * 4) + '%, Сферы +' + (nLv * 4) + '%, потолок Ур.' + (nLv * 6) + (nLv === 3 ? ' + Сеты ×1.25!' : (nLv === 5 ? ' + Сфера Бури!' : ''));
      }
    } else {
      var perLv = Number(bCfg.bonusPerLv) || 0;
      var unitLabel = bid === 'forge' ? 'к Атаке всех героев' : (bid === 'bastion' ? 'к HP всех героев' : 'к золоту и искрам дани');
      curDesc = '<b>+' + perLv + '%</b> ' + unitLabel + ' за уровень • Сейчас: <b>+' + (lv * perLv) + '%</b>';
      if (!maxed) nextDesc = 'След. ур. (' + (lv + 1) + '/' + bCfg.maxLv + '): суммарно <b>+' + ((lv + 1) * perLv) + '%</b>';
    }

    // Room-switcher tabs
    var tabsHtml = ['forge', 'spire', 'bastion', 'mine'].map(function(tid) {
      var tm = bMetaMap[tid];
      var tCfg = (FCL.CONFIG.BASE_BUILDINGS || []).find(function(x) { return x.id === tid; });
      var tLv = m.base[tid] || 0;
      var tBp = (m.baseBlueprints && m.baseBlueprints[tid]) || 0;
      var tCost = tCfg ? Math.round(tCfg.baseCost * Math.pow(1.65, tLv)) : 999999;
      var tReady = Boolean(tCfg && tLv < tCfg.maxLv && (tBp > 0 || m.gold >= tCost)) || (tid === 'mine' && ctxInfo.tribGold > 0) || (tid === 'forge' && ctxInfo.anySmelt);
      return '<button type="button" class="br-tab-btn' + (tid === bid ? ' active' : '') + (tReady ? ' has-dot' : '') + '" data-rtab="' + tid + '">' +
        FCL.ICONS.get(tm.ico, 'ico-xs') + '<span>' + tm.short + '</span>' +
      '</button>';
    }).join('');

    // Build dedicated room body per building!
    var bodyHtml = '';
    if (bid === 'forge') {
      var matsCfg = (FCL.CONFIG && FCL.CONFIG.MATERIALS) || {};
      var smCards = (FCL.CONFIG.SMELT_RECIPES || []).map(function(rec) {
        var gCost = FCL.STATE.getSmeltRecipeCost ? FCL.STATE.getSmeltRecipeCost(rec) : rec.gold;
        var have = (m.mats && m.mats[rec.from]) || 0;
        var canS = have >= rec.fromQty && m.gold >= gCost;
        var fromM = matsCfg[rec.from] || { name: rec.from, col: '#d8c4a8' };
        var toM = matsCfg[rec.to] || { name: rec.to, col: '#ffe08a' };
        var isJust = (self._lastSmeltId === rec.id);
        return '<button type="button" class="smelt-btn is-forged-crucible' + (canS ? ' ok' : '') + (isJust ? ' is-smelt-flash' : '') + '" data-smid="' + rec.id + '"' + (canS ? '' : ' disabled') + '>' +
          '<img class="smb-art-bg" src="assets/ui/crucible_slot_frame.webp" alt="" draggable="false">' +
          '<div class="smb-inner">' +
            '<div class="smb-title" style="color:' + (toM.col || '#ffe08a') + '">' + (rec.name || toM.name) + '</div>' +
            '<div class="smb-recipe-row">' +
              '<div class="smb-mat">' + FCL.ICONS.get(rec.from, 'ico-sm') + '<span class="smb-mat-nm">' + fromM.name + '</span><b class="smb-qty' + (have >= rec.fromQty ? ' is-ok' : ' is-low') + '">' + have + '/' + rec.fromQty + '</b></div>' +
              '<span class="smb-arrow">▸</span>' +
              '<div class="smb-mat is-out">' + FCL.ICONS.get(rec.to, 'ico-sm') + '<span class="smb-mat-nm" style="color:' + (toM.col || '#ffe294') + '">' + toM.name + '</span><b class="smb-qty is-out-qty">×' + rec.toQty + '</b></div>' +
            '</div>' +
            '<div class="smb-cost-bar">' +
              '<span class="smb-cost-tag">' + FCL.ICONS.get('gold', 'ico-xs') + '<b>' + gCost + '</b></span>' +
              '<span class="smb-act-lbl">' + (canS ? 'ПЕРЕПЛАВИТЬ' : 'МАЛО РЕСУРСОВ') + '</span>' +
            '</div>' +
          '</div>' +
        '</button>';
      }).join('');
      self._lastSmeltId = null;
      bodyHtml =
        '<div class="br-section-head">' + FCL.ICONS.get('ember', 'ico-xs') + ' <span>ТИГЕЛЬ ПЕРЕПЛАВКИ • КОВКА РЕДКИХ МАТЕРИАЛОВ</span></div>' +
        '<div class="br-smelt-grid">' + smCards + '</div>';
    } else if (bid === 'spire') {
      // Top: Resonance heroes live showcase
      var unlockedH = (FCL.CONFIG.HEROES || []).filter(function(h) {
        var hs = m.heroes && m.heroes[h.id];
        return hs && hs.unlocked;
      }).map(function(h) {
        var hs = m.heroes[h.id];
        var effLv = FCL.STATE.getEffectiveHeroLevel ? FCL.STATE.getEffectiveHeroLevel(h.id) : (hs.lv || 1);
        return { cfg: h, lv: hs.lv || 1, effLv: effLv, boosted: effLv > (hs.lv || 1) };
      }).sort(function(a, b) { return b.lv - a.lv; });
      var boostedH = unlockedH.filter(function(x) { return x.boosted; });
      var resChips = unlockedH.slice(0, 6).map(function(x) {
        var pSrc = FCL.STATE.getPortraitSrc ? FCL.STATE.getPortraitSrc(x.cfg.asset) : (FCL.CONFIG.ASSETS[x.cfg.asset] || '');
        return '<div class="br-res-chip' + (x.boosted ? ' is-boosted' : ' is-anchor') + '">' +
          '<img src="' + pSrc + '" alt="">' +
          '<span><b>' + x.cfg.name + '</b><em>' + (x.boosted ? ('Ур.' + x.lv + ' → ' + x.effLv) : ('Опора Ур.' + x.lv)) + '</em></span>' +
        '</div>';
      }).join('');
      var curOrd = FCL.STATE.getActiveOrder ? FCL.STATE.getActiveOrder() : null;
      var ordCards = (FCL.CONFIG.EMPIRE_ORDERS || []).map(function(ord) {
        var isOn = curOrd && curOrd.id === ord.id;
        var embSrc = (ord.emblem && FCL.CONFIG.ASSETS[ord.emblem]) ? FCL.CONFIG.ASSETS[ord.emblem] : '';
        return '<button type="button" class="ord-card br-ord-card' + (isOn ? ' is-on' : '') + '" data-ordid="' + ord.id + '" style="border-color:' + (isOn ? ord.col : '#7d5d32') + '">' +
          '<div class="ord-top">' +
            '<span class="ord-ico" style="border-color:' + ord.col + '">' + (embSrc ? '<img class="ord-emblem-img" src="' + embSrc + '" alt="">' : FCL.ICONS.get(ord.ico, 'ico-xs')) + '</span>' +
            '<div class="ord-name-col"><b style="color:' + ord.col + '">' + ord.name + '</b><em>Удача +' + (ord.luckBonus || 4) + '</em></div>' +
            (isOn ? '<em class="ord-on-tag">АКТИВЕН</em>' : '') +
          '</div>' +
          '<div class="ord-rule">• ' + ord.rule1 + '</div>' +
          '<div class="ord-rule">• ' + ord.rule2 + '</div>' +
        '</button>';
      }).join('');
      var spCapNow = Math.min(FCL.CONFIG.MAX_LEVEL || 30, lv * 6);
      var spHeadTxt = ctxInfo.resLv > 0
        ? ('СИНХРОНИЗАЦИЯ: УР.' + ctxInfo.resLv + ' (ПОТОЛОК УР.' + spCapNow + ') • ' + (boostedH.length > 0 ? ('УСИЛЕНО: ' + boostedH.length) : 'НОВЫЕ ГЕРОИ СРАЗУ ПОЛУЧАТ УР.' + ctxInfo.resLv))
        : 'ОТКРОЙ ШПИЛЬ УР.1 ДЛЯ СИНХРОНИЗАЦИИ УРОВНЕЙ';
      bodyHtml =
        '<div class="br-section-head">' + FCL.ICONS.get('ether_eye', 'ico-xs') + ' <span>' + spHeadTxt + '</span></div>' +
        '<div class="br-res-row">' + (resChips || '<div class="br-empty">Открывай героев, чтобы Шпиль синхронизировал их уровень!</div>') + '</div>' +
        '<div class="br-section-head">' + FCL.ICONS.get('crown', 'ico-xs') + ' <span>ОРДЕНА ИМПЕРИИ • ДОКТРИНА БОЯ (СМЕНА БЕСПЛАТНА)</span></div>' +
        '<div class="br-ord-grid">' + ordCards + '</div>';
    } else if (bid === 'bastion') {
      var trCards = ctxInfo.trophyList.map(function(tr) {
        var isOn = Boolean(ctxInfo.trophyBon.unlocked[tr.id]);
        var imgSrc = (FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[tr.id]) || '';
        return '<button type="button" class="br-trophy-card' + (isOn ? ' is-on' : ' is-lock') + '" data-trid="' + tr.id + '" style="border-color:' + (isOn ? tr.col : 'rgba(130,104,72,0.42)') + '">' +
          '<div class="brt-img">' + (imgSrc ? '<img src="' + imgSrc + '" alt="">' : '') + '</div>' +
          '<div class="brt-info">' +
            '<b style="color:' + (isOn ? tr.col : '#a89680') + '">' + tr.name + '</b>' +
            '<span>' + (isOn ? tr.bonusTxt : tr.hint) + '</span>' +
          '</div>' +
        '</button>';
      }).join('');
      var recDmg = (m.bestDummyDmg || 0) > 0 ? (m.bestDummyDmg >= 1000 ? (m.bestDummyDmg / 1000).toFixed(1) + 'K' : String(m.bestDummyDmg)) : 'Нет рекорда';
      bodyHtml =
        '<div class="br-section-head">' + FCL.ICONS.get('star', 'ico-xs') + ' <span>ЗАЛ ТРОФЕЕВ КОЛОССОВ (' + ctxInfo.trophyBon.count + '/' + ctxInfo.trophyList.length + ')</span></div>' +
        '<div class="br-trophy-grid">' + trCards + '</div>' +
        '<div class="br-dps-strip">' +
          '<div class="br-dps-info">' +
            '<b>' + FCL.ICONS.get('swords', 'ico-xs') + ' ПОЛИГОН ГОРНА • ТЕСТ DPS (10 ХОДОВ)</b>' +
            '<span>Проверь синергию Коалиций, Аурелиона и Реликвий • Рекорд: <em>' + recDmg + '</em>' + (ctxInfo.choicePerk ? (' • ' + ctxInfo.choicePerk.name + ': ' + ctxInfo.choicePerk.short) : '') + '</span>' +
          '</div>' +
          '<button type="button" class="cbtn is-art-gold-cta br-dps-go" id="btn-base-dummy">' +
            '<img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false">' +
            '<span class="cta-art-inner"><b>В ПОЛИГОН</b></span>' +
          '</button>' +
        '</div>';
    } else if (bid === 'mine') {
      var tribPct = Math.min(100, Math.round((ctxInfo.tribWins / 8) * 100));
      var mineBonPct = lv * (bCfg.bonusPerLv || 10);
      bodyHtml =
        '<div class="br-section-head">' + FCL.ICONS.get('gold', 'ico-xs') + ' <span>КАЗНА ЦИТАДЕЛИ • НАКОПЛЕНИЕ ДАНИ ЗА ПОБЕДЫ</span></div>' +
        '<div class="br-vault-grid">' +
          '<div class="br-vault-card">' +
            '<div class="brv-top"><b>СУНДУК ДАНИ (' + ctxInfo.tribWins + '/8 ПОБЕД)</b><span>Бонус Шахты: <em>+' + mineBonPct + '% золота</em></span></div>' +
            '<div class="brv-bar"><div class="brv-fill" style="width:' + tribPct + '%"></div><span>' + (ctxInfo.tribWins >= 8 ? 'СУНДУК ПОЛОН — ЗАБЕРИ НАГРАДУ!' : ('Накоплено: ' + ctxInfo.tribWins + ' из 8 побед')) + '</span></div>' +
            '<div class="brv-loot">' +
              '<span class="rew-chip gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + ctxInfo.tribGold + ' ЗОЛОТА</span>' +
              '<span class="rew-chip green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' +' + ctxInfo.tribSparks + ' ИСКР</span>' +
            '</div>' +
            '<div class="brv-acts">' +
              '<button type="button" class="cbtn is-art-gold-cta brv-claim-btn" id="btn-base-claim"' + (ctxInfo.tribGold > 0 ? '' : ' disabled') + '>' +
                '<img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false">' +
                '<span class="cta-art-inner"><b>' + (ctxInfo.tribGold > 0 ? 'ЗАБРАТЬ ДАНЬ' : 'ПУСТО — В БОЙ!') + '</b></span>' +
              '</button>' +
              '<button type="button" class="cbtn base-art-dark-btn brv-shop-btn" id="btn-base-to-forge">' +
                FCL.ICONS.get('anvil', 'ico-xs') + ' <span>В ЛАВКУ И ПАКИ ›</span>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    stage.innerHTML =
      '<canvas class="base-room-fx" id="base-room-fx"></canvas>' +
      '<div class="base-room-shell" id="base-room-screen" data-room="' + bid + '">' +
        '<div class="br-topbar">' +
          '<div class="br-top-left">' +
            '<button type="button" class="btn-comic-back br-back-btn" id="btn-base-room-back"><span>↩</span></button>' +
            '<div class="br-title">' + FCL.ICONS.get(bm.ico, 'ico-sm') + ' <b>' + bm.full + '</b><span class="br-lv-tag">УР. ' + lv + '/' + bCfg.maxLv + '</span></div>' +
          '</div>' +
          '<div class="br-tabs">' + tabsHtml + '</div>' +
        '</div>' +
        '<div class="br-upgrade-bar" id="base-bld-drawer">' +
          '<div class="bru-ico" style="border-color:' + bm.col + '">' + FCL.ICONS.get(bm.ico, 'ico-md') + '</div>' +
          '<div class="bru-info">' +
            '<div class="bru-cur">' + curDesc + '</div>' +
            '<div class="bru-next">' + (nextDesc || 'Максимальный уровень здания достигнут!') + '</div>' +
          '</div>' +
          '<button type="button" class="cbtn ' + (maxed ? 'cbtn-purple' : (bpCnt > 0 ? 'cbtn-lime' : 'is-art-gold-cta')) + ' bru-up-btn" id="btn-base-upg-sel"' + (canUp ? '' : ' disabled') + '>' +
            (!maxed && bpCnt === 0 ? '<img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner"><b>УЛУЧШИТЬ • ' + FCL.ICONS.get('gold', 'ico-xs') + ' ' + cost + '</b></span>' : ('<span>' + (maxed ? 'MAX УР.' : ('ЧЕРТЁЖ ×' + bpCnt + ' • БЕСПЛАТНО!')) + '</span>')) +
          '</button>' +
        '</div>' +
        '<div class="br-body">' + bodyHtml + '</div>' +
      '</div>';

    // Bind Room Events
    var btnBack = document.getElementById('btn-base-room-back');
    if (btnBack) btnBack.addEventListener('click', function() { self.exitBaseRoom(); });

    var rTabs = stage.querySelectorAll('.br-tab-btn');
    for (var rti = 0; rti < rTabs.length; rti++) {
      (function(tb) {
        tb.addEventListener('click', function() {
          var nextId = tb.getAttribute('data-rtab');
          if (nextId && nextId !== bid) self.enterBaseRoom(nextId, true);
        });
      })(rTabs[rti]);
    }

    var btnUpg = document.getElementById('btn-base-upg-sel');
    if (btnUpg) {
      btnUpg.addEventListener('click', function() {
        var prevLv = m.base[bid] || 0;
        if (FCL.STATE.upgradeBaseBuilding(bid)) {
          if (self.triggerAnvilUpgradeBurst) self.triggerAnvilUpgradeBurst();
          var newLv = prevLv + 1;
          var statLine = bid === 'spire' ? 'СИНХРОНИЗАЦИЯ УСИЛЕНА!' : ('+' + (newLv * (bCfg.bonusPerLv || 8)) + '% БОНУС ОТРЯДУ');
          self._pendingRoomBlast = { col: bm.col, txt: bm.short + ' УР.' + newLv + ' • ' + statLine };
          if (bid === 'spire' && FCL.AUDIO && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);
          else if (FCL.AUDIO && FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(4);
          else if (FCL.AUDIO && FCL.AUDIO.upgrade) FCL.AUDIO.upgrade();
          self.syncTopBar();
          self.renderBase();
        }
      });
    }

    var smBtns = stage.querySelectorAll('[data-smid]');
    for (var smi = 0; smi < smBtns.length; smi++) {
      (function(sb) {
        sb.addEventListener('click', function() {
          var rid = sb.getAttribute('data-smid');
          var rec = FCL.STATE.smeltMaterial(rid);
          if (rec) {
            var mTo = FCL.CONFIG.MATERIALS && FCL.CONFIG.MATERIALS[rec.to];
            self._lastSmeltId = rid;
            self._pendingRoomBlast = { col: '#ffd84a', txt: 'ВЫКОВАНО: ' + (mTo ? mTo.name.toUpperCase() : rec.to) + '!' };
            if (FCL.AUDIO && FCL.AUDIO.forge) FCL.AUDIO.forge();
            if (self.showToast) self.showToast('Выковано: ' + (mTo ? mTo.name : rec.to) + '!', '#ffe066');
            self.syncTopBar();
            self.renderBase();
          }
        });
      })(smBtns[smi]);
    }

    var ordBtns = stage.querySelectorAll('[data-ordid]');
    for (var oi = 0; oi < ordBtns.length; oi++) {
      (function(ob) {
        ob.addEventListener('click', function() {
          var oid = ob.getAttribute('data-ordid');
          var picked = FCL.STATE.setActiveOrder ? FCL.STATE.setActiveOrder(oid) : null;
          if (picked) {
            if (FCL.AUDIO && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);
            self._pendingRoomBlast = { col: picked.col || '#70e8ff', txt: 'ДОКТРИНА: ' + picked.name.toUpperCase() };
            if (self.showToast) self.showToast('Принята доктрина: ' + picked.name + '!', picked.col);
            self.renderBase();
          }
        });
      })(ordBtns[oi]);
    }

    var trBtns = stage.querySelectorAll('[data-trid]');
    for (var ti = 0; ti < trBtns.length; ti++) {
      (function(tbtn) {
        tbtn.addEventListener('click', function() {
          var tid = tbtn.getAttribute('data-trid');
          var trObj = (FCL.CONFIG.CITADEL_BOSS_TROPHIES || []).find(function(x) { return x.id === tid; });
          if (!trObj) return;
          if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
          var isOn = Boolean(ctxInfo.trophyBon.unlocked[trObj.id]);
          if (self.showToast) {
            self.showToast(isOn ? ('ТРОФЕЙ • ' + trObj.name + ' (' + trObj.bossName + '): ' + trObj.bonusTxt) : ('ЗАКРЫТО: ' + trObj.hint + ' → ' + trObj.bonusTxt), isOn ? trObj.col : '#d8c4a8');
          }
        });
      })(trBtns[ti]);
    }

    var dpsBtn = document.getElementById('btn-base-dummy');
    if (dpsBtn) {
      dpsBtn.addEventListener('click', function() {
        if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
        self.openSquadPicker({
          mode: 'dummy', title: 'ПОЛИГОН ГОРНА • ТЕСТ DPS (10 ХОДОВ)', bg: 'bg_prime', scale: 1.0,
          raidTurns: 10, waves: [['dummy']], rewardGold: 0, rewardSparks: 50, rewardSeals: 0, rewardMats: []
        });
      });
    }

    var btnClaimR = document.getElementById('btn-base-claim');
    if (btnClaimR) {
      btnClaimR.addEventListener('click', function() {
        var res = FCL.STATE.collectTribute();
        if (res) {
          if (FCL.AUDIO && FCL.AUDIO.coin) {
            FCL.AUDIO.coin();
            setTimeout(function() { FCL.AUDIO.coin(); }, 90);
            setTimeout(function() { FCL.AUDIO.coin(); }, 180);
          }
          self._pendingRoomBlast = { col: '#ffd84a', txt: '+' + res.gold + ' ЗОЛОТА • +' + res.sparks + ' ИСКР!' };
          if (self.showToast) self.showToast('Собрана дань: +' + res.gold + ' золота, +' + res.sparks + ' искр!', '#5cff9d');
          self.syncTopBar();
          self.renderBase();
        }
      });
    }

    var btnShopR = document.getElementById('btn-base-to-forge');
    if (btnShopR) {
      btnShopR.addEventListener('click', function() {
        if (FCL.AUDIO && FCL.AUDIO.click) FCL.AUDIO.click();
        self._shopHubTab = 'packs';
        self.go('shop');
      });
    }

    this.startBaseRoomFx(bm.fxTheme);
  },

  _baseFxRaf: null,
  _basePropImgs: null,
  _baseGlowStamps: null,
  _baseTapHandler: null,

  stopBaseRoomFx() {
    if (this._baseRoomFxRaf) {
      cancelAnimationFrame(this._baseRoomFxRaf);
      this._baseRoomFxRaf = null;
    }
  },

  stopBaseFx() {
    if (this._baseZoomTimer) {
      clearTimeout(this._baseZoomTimer);
      this._baseZoomTimer = null;
    }
    this._baseZooming = false;
    this.stopBaseRoomFx();
    if (this._baseFxRaf) {
      cancelAnimationFrame(this._baseFxRaf);
      this._baseFxRaf = null;
    }
    this._stepBaseFx = null;
    if (this._baseTapHandler) {
      var stg = document.getElementById('base-map-stage');
      if (stg) stg.removeEventListener('pointerdown', this._baseTapHandler);
      this._baseTapHandler = null;
    }
  },

  _ensureBaseProps() {
    if (!this._basePropImgs) {
      this._basePropImgs = {};
      var keys = [
        'prop_hanging_brazier', 'prop_forge_flame', 'prop_forge_gear',
        'prop_spire_crystal', 'prop_spire_ring',
        'prop_bastion_beacon', 'prop_mine_bucket',
        'anim_forge_fire', 'anim_void_portal', 'anim_citadel_crystal',
        'anim_citadel_gear', 'anim_lava_fall', 'anim_hanging_brazier',
        'citadel_int_forge', 'citadel_int_spire', 'citadel_int_bastion', 'citadel_int_mine'
      ];
      var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var im = new Image();
        im.src = A[k] || ((k.indexOf('citadel_int_') === 0 ? 'assets/sprites/arenas/' : 'assets/sprites/vfx/') + k + '.webp');
        this._basePropImgs[k] = im;
      }
    }
    if (!this._baseGlowStamps) {
      this._baseGlowStamps = {};
      var defs = {
        cyan:   ['rgba(128, 246, 255, 0.88)', 'rgba(56, 200, 255, 0.34)'],
        orange: ['rgba(255, 192, 74, 0.90)',  'rgba(255, 86, 22, 0.36)'],
        blue:   ['rgba(96, 228, 255, 0.86)',  'rgba(32, 136, 255, 0.30)'],
        gold:   ['rgba(255, 232, 118, 0.88)', 'rgba(224, 148, 24, 0.30)'],
        smoke:  ['rgba(28, 20, 18, 0.56)',    'rgba(36, 24, 20, 0.22)']
      };
      var dKeys = Object.keys(defs);
      for (var di = 0; di < dKeys.length; di++) {
        var dk = dKeys[di];
        var c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        var gctx = c.getContext('2d');
        if (gctx) {
          var gr = gctx.createRadialGradient(32, 32, 2, 32, 32, 31);
          gr.addColorStop(0, defs[dk][0]);
          gr.addColorStop(0.50, defs[dk][1]);
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          gctx.fillStyle = gr;
          gctx.fillRect(0, 0, 64, 64);
        }
        this._baseGlowStamps[dk] = c;
      }
    }
  },

  startBaseRoomFx(theme) {
    this.stopBaseRoomFx();
    var cvs = document.getElementById('base-room-fx');
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    this._ensureBaseProps();
    var self = this;
    var glows = this._baseGlowStamps;
    var colMap = { forge: '#ff962e', spire: '#68eeff', bastion: '#4ce8ff', mine: '#ffd84a' };
    var stampMap = { forge: 'orange', spire: 'cyan', bastion: 'blue', mine: 'gold' };
    var pCol = colMap[theme] || '#ffd84a';
    var stKey = stampMap[theme] || 'gold';

    var motes = [];
    for (var i = 0; i < 28; i++) {
      motes.push({
        x: Math.random(), y: Math.random(),
        vx: (Math.random() - 0.5) * 0.018,
        vy: -(0.024 + Math.random() * 0.044),
        r: 1.5 + Math.random() * 2.4,
        a: 0.35 + Math.random() * 0.55,
        ph: Math.random() * 6.28
      });
    }
    var bursts = [];
    var floats = [];
    if (this._pendingRoomBlast) {
      var pb = this._pendingRoomBlast;
      this._pendingRoomBlast = null;
      floats.push({ txt: pb.txt, col: pb.col || pCol, y: 0.42, life: 1.45, max: 1.45 });
      for (var bi = 0; bi < 24; bi++) {
        var ang = (Math.PI * 2 * bi) / 24 + (Math.random() - 0.5) * 0.25;
        var sp = 65 + Math.random() * 120;
        bursts.push({ x: 0.5, y: 0.45, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 30, r: 2 + Math.random() * 2.2, life: 0.65, max: 0.65, col: bi % 2 === 0 ? '#fff6cc' : (pb.col || pCol) });
      }
    }

    var t = 0, last = performance.now ? performance.now() : Date.now();
    function drawRoom(dt) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var rect = cvs.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
      if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
        cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      t += dt;

      // Ambient breathing light pool matching interior landmark
      var st = glows[stKey];
      if (st) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var pulse = 0.55 + Math.sin(t * 2.6) * 0.22;
        if (theme === 'forge') {
          ctx.globalAlpha = 0.42 * pulse;
          ctx.drawImage(st, w * 0.20, h * 0.24, w * 0.26, h * 0.52);
          ctx.drawImage(st, w * 0.62, h * 0.22, w * 0.22, h * 0.48);
        } else if (theme === 'spire') {
          ctx.globalAlpha = 0.46 * pulse;
          ctx.drawImage(st, w * 0.36, h * 0.08, w * 0.28, h * 0.62);
        } else if (theme === 'bastion') {
          ctx.globalAlpha = 0.38 * pulse;
          ctx.drawImage(st, w * 0.22, h * 0.26, w * 0.16, h * 0.42);
          ctx.drawImage(st, w * 0.62, h * 0.26, w * 0.16, h * 0.42);
        } else {
          ctx.globalAlpha = 0.40 * pulse;
          ctx.drawImage(st, w * 0.16, h * 0.20, w * 0.24, h * 0.52);
          ctx.drawImage(st, w * 0.52, h * 0.32, w * 0.28, h * 0.46);
        }
        ctx.restore();
      }

      // Drifting ambient embers / arcane motes / gold dust
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var mi = 0; mi < motes.length; mi++) {
        var mt = motes[mi];
        mt.ph += dt * 2.8;
        mt.x += (mt.vx + Math.sin(mt.ph) * 0.008) * dt;
        mt.y += mt.vy * dt;
        if (mt.y < -0.05) { mt.y = 1.04; mt.x = Math.random(); }
        if (mt.x < -0.05) mt.x = 1.04;
        if (mt.x > 1.05) mt.x = -0.04;
        ctx.globalAlpha = mt.a * (0.55 + Math.sin(mt.ph * 1.4) * 0.45);
        ctx.fillStyle = (mi % 4 === 0) ? '#fff6d6' : pCol;
        ctx.beginPath();
        ctx.arc(mt.x * w, mt.y * h, mt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (var bi2 = bursts.length - 1; bi2 >= 0; bi2--) {
        var b = bursts[bi2];
        b.life -= dt;
        if (b.life <= 0) { bursts.splice(bi2, 1); continue; }
        b.x += (b.vx * dt) / w; b.y += (b.vy * dt) / h; b.vy += 220 * dt;
        ctx.globalAlpha = Math.max(0, b.life / b.max);
        ctx.fillStyle = b.col;
        ctx.beginPath(); ctx.arc(b.x * w, b.y * h, b.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      for (var fi = floats.length - 1; fi >= 0; fi--) {
        var fl = floats[fi];
        fl.life -= dt;
        if (fl.life <= 0) { floats.splice(fi, 1); continue; }
        fl.y -= 0.09 * dt;
        var fa = fl.life < 0.35 ? (fl.life / 0.35) : 1;
        ctx.save();
        ctx.globalAlpha = fa;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = 'italic 900 16px "FCSerif", Georgia, serif';
        ctx.lineWidth = 4.6; ctx.strokeStyle = '#090403';
        ctx.strokeText(fl.txt, w * 0.5, fl.y * h);
        ctx.fillStyle = fl.col;
        ctx.fillText(fl.txt, w * 0.5, fl.y * h);
        ctx.restore();
      }
      ctx.restore();
    }
    drawRoom(0.016);
    function tickR(now) {
      if (self.curScreen !== 'base' || !self.baseSelBld || !document.body.contains(cvs)) {
        self._baseRoomFxRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (!document.hidden && !document.querySelector('.comic-modal.open')) drawRoom(dt);
      self._baseRoomFxRaf = requestAnimationFrame(tickR);
    }
    if (typeof document === 'undefined' || !document.hidden) {
      this._baseRoomFxRaf = requestAnimationFrame(tickR);
    }
  },

  // Living Citadel Diorama Canvas (v20.0.11): ALL 4 landmarks alive from Lv.0, 0 per-frame gradients, 0 flat fillRects!
  startBaseFx(meta) {
    this.stopBaseFx();
    var cvs = document.getElementById('base-fx-canvas');
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    this._ensureBaseProps();
    var self = this;
    var props = this._basePropImgs;
    var glows = this._baseGlowStamps;

    var spireLv   = (meta && meta.base && meta.base.spire) || 0;
    var forgeLv   = (meta && meta.base && meta.base.forge) || 0;
    var mineLv    = (meta && meta.base && meta.base.mine) || 0;
    var bastionLv = (meta && meta.base && meta.base.bastion) || 0;
    var tribGold  = (meta && meta.tribute && meta.tribute.gold) || 0;
    var totalLv   = spireLv + forgeLv + mineLv + bastionLv;
    var epochIdx  = totalLv >= 12 ? 2 : (totalLv >= 5 ? 1 : 0);

    // Zero-GC particle pools: 40 themed sparks (Forge, Spire, Bastion, Mine) + 12 radial smoke wisps
    var sparks = [];
    for (var i = 0; i < 40; i++) {
      var knd = i < 14 ? 'forge' : (i < 24 ? 'spire' : (i < 32 ? 'bastion' : 'gold'));
      sparks.push({
        x: knd === 'forge' ? (0.58 + Math.random() * 0.10) : (knd === 'spire' ? (0.35 + Math.random() * 0.08) : (knd === 'bastion' ? (0.12 + Math.random() * 0.15) : (0.78 + Math.random() * 0.16))),
        y: Math.random() * 0.72,
        vx: (Math.random() - 0.5) * 0.016,
        vy: -(0.030 + Math.random() * 0.052),
        sz: 1.4 + Math.random() * 2.2,
        a: 0.42 + Math.random() * 0.50,
        kind: knd,
        ph: Math.random() * 6.28
      });
    }
    var smokes = [];
    for (var sm = 0; sm < 12; sm++) {
      smokes.push({
        x: 0.626 + (Math.random() - 0.5) * 0.018,
        y: 0.135 - Math.random() * 0.18,
        vx: 0.012 + Math.random() * 0.016,
        vy: -(0.032 + Math.random() * 0.026),
        r: 14 + Math.random() * 18,
        life: Math.random()
      });
    }

    var blasts = [];
    var bSparks = [];
    var tapRings = [];

    var spawnTapBurst = function(nx, ny, burstCol) {
      var bc = burstCol || '#ffd866';
      if (tapRings.length >= 6) tapRings.shift();
      tapRings.push({ x: nx, y: ny, life: 0.46, max: 0.46, col: bc });
      for (var ti = 0; ti < 16; ti++) {
        if (bSparks.length >= 72) bSparks.shift();
        var ang = (Math.PI * 2 * ti) / 16 + (Math.random() - 0.5) * 0.30;
        var sp = 55 + Math.random() * 115;
        bSparks.push({
          x: nx, y: ny,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 44,
          r: 1.7 + Math.random() * 2.1,
          life: 0.40 + Math.random() * 0.24, max: 0.64,
          col: (ti % 3 === 0) ? '#fff8dc' : bc
        });
      }
      if (FCL.AUDIO && FCL.AUDIO.tab) FCL.AUDIO.tab();
    };
    this._triggerCitadelTapSpark = spawnTapBurst;

    var mapStage = document.getElementById('base-map-stage');
    if (mapStage) {
      this._baseTapHandler = function(ev) {
        if (!ev || !ev.target) return;
        if (ev.target.closest && ev.target.closest('button, .base-top-hud, .base-bottom-dock')) return;
        var r = cvs.getBoundingClientRect();
        if (!r || r.width < 20 || r.height < 20) return;
        var nx = Math.max(0.04, Math.min(0.96, (ev.clientX - r.left) / r.width));
        var ny = Math.max(0.06, Math.min(0.94, (ev.clientY - r.top) / r.height));
        spawnTapBurst(nx, ny, '#ffd866');
      };
      mapStage.addEventListener('pointerdown', this._baseTapHandler);
    }

    var t = 0;
    var last = performance.now ? performance.now() : Date.now();

    function drawGlow(key, gx, gy, rad, alpha) {
      var st = glows[key];
      if (!st || alpha <= 0.01) return;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.drawImage(st, gx - rad, gy - rad, rad * 2, rad * 2);
    }

    function drawAnim4x2(im, ax, ay, aw, ah, fps, tS, alp, ph, additive) {
      if (!im || !im.complete || !im.naturalWidth) return false;
      var cw = im.naturalWidth * 0.25, ch = im.naturalHeight * 0.5;
      var raw = (tS * fps + (ph || 0)) % 8;
      var f0 = Math.floor(raw) & 7, f1 = (f0 + 1) & 7, fr = raw - Math.floor(raw);
      ctx.save();
      if (additive) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alp * (1 - fr * 0.42);
      ctx.drawImage(im, (f0 & 3) * cw, (f0 >> 2) * ch, cw, ch, ax - aw * 0.5, ay - ah * 0.5, aw, ah);
      if (fr > 0.08) {
        ctx.globalAlpha = alp * fr * 0.62;
        ctx.drawImage(im, (f1 & 3) * cw, (f1 >> 2) * ch, cw, ch, ax - aw * 0.5, ay - ah * 0.5, aw, ah);
      }
      ctx.restore();
      return true;
    }

    function drawBaseFrame(dt) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var rect = cvs.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
      if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
        cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      t += dt;

      var fFlick = 0.72 + Math.sin(t * 6.8) * 0.16 + Math.sin(t * 11.3) * 0.12;
      var spPulse = 0.66 + Math.sin(t * 2.8) * 0.26;
      var bFlick = 0.68 + Math.sin(t * 5.2 + 1.1) * 0.22;

      // LAYER 1: Soft Radial Chimney Smoke Wisps (NO flat grey ctx.arc circles!)
      ctx.save();
      for (var si = 0; si < smokes.length; si++) {
        var smk = smokes[si];
        smk.life += dt * 0.30;
        smk.x += smk.vx * dt;
        smk.y += smk.vy * dt;
        if (smk.life >= 1 || smk.y < -0.10) {
          smk.life = 0;
          smk.x = 0.626 + (Math.random() - 0.5) * 0.016;
          smk.y = 0.135;
        }
        var sa = Math.sin(smk.life * Math.PI) * (0.48 + epochIdx * 0.08);
        var sr = smk.r * (0.70 + smk.life * 1.25);
        drawGlow('smoke', smk.x * w, smk.y * h, sr, sa);
      }
      ctx.restore();

      // LAYER 2 (BASTION — LEFT): Twin Azure Tower Flames + Painted Winged War-Beacon!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawGlow('blue', w * 0.140, h * 0.191, 28 + bastionLv * 4 + epochIdx * 6, (0.52 + epochIdx * 0.12) * bFlick);
      drawGlow('blue', w * 0.259, h * 0.434, 24 + bastionLv * 3 + epochIdx * 5, (0.48 + epochIdx * 0.12) * bFlick);
      ctx.restore();
      var bcnImg = props.prop_bastion_beacon;
      if (bcnImg && bcnImg.complete && bcnImg.naturalWidth > 0) {
        var bcSz = Math.max(36, Math.min(62, h * (0.145 + epochIdx * 0.012)));
        var bcBob = Math.sin(t * 2.4) * 1.8;
        ctx.save();
        ctx.globalAlpha = 0.96;
        ctx.drawImage(bcnImg, w * 0.200 - bcSz * 0.5, h * 0.475 - bcSz * 0.5 + bcBob, bcSz, bcSz);
        ctx.globalCompositeOperation = 'lighter';
        drawGlow('cyan', w * 0.200, h * 0.440 + bcBob, bcSz * 0.52, (0.34 + bastionLv * 0.05) * bFlick);
        ctx.restore();
      }

      // LAYER 3 (RESONANCE SPIRE — CENTER-LEFT): Always-On Rotating Rune Ring + Portal + Levitating Crystal!
      var sx = w * 0.392, sy = h * 0.161;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawGlow('cyan', sx, sy, 38 + spireLv * 5 + epochIdx * 8, (0.46 + epochIdx * 0.12) * spPulse);
      ctx.restore();
      var vpSz = Math.max(46, Math.min(88, h * (0.16 + epochIdx * 0.02)));
      drawAnim4x2(props.anim_void_portal, sx, sy, vpSz, vpSz, 9, t, (0.42 + epochIdx * 0.14) * spPulse, 0, true);
      var ringImg = props.prop_spire_ring;
      if (ringImg && ringImg.complete && ringImg.naturalWidth > 0) {
        var rSz = Math.max(54, Math.min(104, h * (0.19 + epochIdx * 0.025)));
        ctx.save();
        ctx.translate(sx, sy + 6);
        ctx.scale(1.0, 0.34);
        ctx.rotate(t * (0.68 + spireLv * 0.12));
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (spireLv > 0 || epochIdx > 0 ? 0.78 : 0.48) + spPulse * 0.20;
        ctx.drawImage(ringImg, -rSz * 0.5, -rSz * 0.5, rSz, rSz);
        ctx.restore();
      }
      var cSz = Math.max(30, Math.min(54, h * (0.11 + epochIdx * 0.012)));
      var cBob = Math.sin(t * 2.2) * 3.2;
      drawAnim4x2(props.anim_citadel_crystal, sx, sy + cBob, cSz, cSz, 8.5, t, 0.88, 0, false);

      // LAYER 4 (GREAT FORGE — RIGHT-CENTER): Roaring 8-Frame Furnace Fire + Turning Gear + ALWAYS-ON Lava Pour!
      var gx = w * 0.668, gy = h * 0.585;
      var gSz = Math.max(30, Math.min(54, h * 0.125));
      if (!drawAnim4x2(props.anim_citadel_gear, gx, gy, gSz, gSz, 4.5 + forgeLv * 1.0 + epochIdx * 1.4, t, 0.92, 0, false)) {
        if (props.prop_forge_gear && props.prop_forge_gear.complete && props.prop_forge_gear.naturalWidth > 0) {
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(t * (0.45 + forgeLv * 0.15));
          ctx.drawImage(props.prop_forge_gear, -gSz * 0.5, -gSz * 0.5, gSz, gSz);
          ctx.restore();
        }
      }
      var fx = w * 0.591, fy = h * 0.585;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawGlow('orange', fx, fy, 42 + forgeLv * 5 + epochIdx * 8, (0.38 + epochIdx * 0.12) * fFlick);
      drawGlow('orange', w * 0.626, h * 0.135, 24 + forgeLv * 3, 0.44 * fFlick);
      ctx.restore();
      var flSz = Math.max(38, Math.min(72, h * (0.135 + epochIdx * 0.018)));
      drawAnim4x2(props.anim_forge_fire, fx, fy - flSz * 0.14, flSz, flSz * 1.04, 11, t, (0.76 + epochIdx * 0.10) * fFlick, 1.2, true);
      // Always-on molten lava spout pouring from the foundry (grows brighter with epoch!)
      var lfH = Math.max(36, h * (0.16 + epochIdx * 0.025));
      drawAnim4x2(props.anim_lava_fall, w * 0.703, h * 0.670, lfH * 0.65, lfH, 11, t, 0.78 + epochIdx * 0.10, 0.4, true);

      // LAYER 5 (OBSIDIAN MINE — FAR RIGHT): Swinging Painted Gold Ore Hoist Bucket on the Crane Hook!
      var hookX = w * 0.786, hookY = h * 0.376;
      var hoistDy = Math.sin(t * 0.72) * Math.max(4, h * 0.024);
      var swayAng = Math.sin(t * 1.48) * 0.085;
      var bktImg = props.prop_mine_bucket;
      if (bktImg && bktImg.complete && bktImg.naturalWidth > 0) {
        var bkSz = Math.max(34, Math.min(58, h * (0.138 + epochIdx * 0.012)));
        ctx.save();
        // Rope extension line when bucket lowers
        if (hoistDy > 0.5) {
          ctx.strokeStyle = '#18100c'; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(hookX, hookY - 2); ctx.lineTo(hookX, hookY + hoistDy + 4); ctx.stroke();
          ctx.strokeStyle = '#8a6842'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(hookX, hookY - 2); ctx.lineTo(hookX, hookY + hoistDy + 4); ctx.stroke();
        }
        ctx.translate(hookX, hookY + hoistDy);
        ctx.rotate(swayAng);
        ctx.drawImage(bktImg, -bkSz * 0.5, -bkSz * 0.08, bkSz, bkSz);
        ctx.globalCompositeOperation = 'lighter';
        var gPulse = 0.52 + Math.sin(t * 3.6 + 1.2) * 0.32;
        drawGlow('gold', 0, bkSz * 0.42, bkSz * 0.48, (tribGold > 0 ? 0.56 : 0.28) * gPulse);
        ctx.restore();
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var mPulse = 0.58 + Math.sin(t * 3.4 + 2.0) * 0.28;
      drawGlow('gold', w * 0.90, h * 0.62, 30 + mineLv * 4 + (tribGold > 0 ? 12 : 0), (tribGold > 0 ? 0.46 : 0.26) * mPulse);
      drawGlow('gold', w * 0.89, h * 0.79, 24 + mineLv * 3, (0.28 + epochIdx * 0.10) * mPulse);

      // Ambient rising sparks from all 4 landmarks!
      for (var k = 0; k < sparks.length; k++) {
        var sp = sparks[k];
        sp.ph += dt * 3.0;
        sp.x += (sp.vx + Math.sin(sp.ph) * 0.008) * dt;
        sp.y += sp.vy * dt;
        if (sp.y < -0.04 || sp.x < -0.04 || sp.x > 1.04) {
          if (sp.kind === 'forge') { sp.x = 0.57 + Math.random() * 0.12; sp.y = 0.62 + Math.random() * 0.10; }
          else if (sp.kind === 'spire') { sp.x = 0.35 + Math.random() * 0.08; sp.y = 0.26 + Math.random() * 0.12; }
          else if (sp.kind === 'bastion') { sp.x = 0.12 + Math.random() * 0.15; sp.y = 0.38 + Math.random() * 0.14; }
          else { sp.x = 0.78 + Math.random() * 0.16; sp.y = 0.68 + Math.random() * 0.14; }
        }
        ctx.globalAlpha = sp.a * (0.58 + Math.sin(sp.ph * 1.4) * 0.42);
        ctx.fillStyle = sp.kind === 'spire' ? '#88f4ff' : (sp.kind === 'bastion' ? '#58c8ff' : (sp.kind === 'gold' ? '#ffe878' : '#ff942e'));
        ctx.beginPath(); ctx.arc(sp.x * w, sp.y * h, sp.sz, 0, Math.PI * 2); ctx.fill();
      }

      // Interactive tap rings & sparks
      for (var tri = tapRings.length - 1; tri >= 0; tri--) {
        var tr = tapRings[tri];
        tr.life -= dt;
        if (tr.life <= 0) { tapRings.splice(tri, 1); continue; }
        var tp = 1 - tr.life / tr.max;
        ctx.globalAlpha = (1 - tp) * 0.88;
        ctx.strokeStyle = tr.col; ctx.lineWidth = 3.0 * (1 - tp) + 1.0;
        ctx.beginPath(); ctx.arc(tr.x * w, tr.y * h, 10 + tp * 58, 0, Math.PI * 2); ctx.stroke();
      }
      for (var bsI = bSparks.length - 1; bsI >= 0; bsI--) {
        var bs = bSparks[bsI];
        bs.life -= dt;
        if (bs.life <= 0) { bSparks.splice(bsI, 1); continue; }
        bs.x += (bs.vx * dt) / w; bs.y += (bs.vy * dt) / h; bs.vy += 260 * dt;
        ctx.globalAlpha = Math.max(0, bs.life / bs.max);
        ctx.fillStyle = bs.col;
        ctx.beginPath(); ctx.arc(bs.x * w, bs.y * h, bs.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }

    this._stepBaseFx = drawBaseFrame;
    drawBaseFrame(0.016);

    function tick(now) {
      if (self.curScreen !== 'base' || self.baseSelBld || !document.body.contains(cvs)) {
        self._baseFxRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (document.hidden) { self._baseFxRaf = null; return; }
      if (!document.querySelector('.comic-modal.open')) drawBaseFrame(dt);
      self._baseFxRaf = requestAnimationFrame(tick);
    }
    if (!this._baseFxVisBound && typeof document !== 'undefined') {
      this._baseFxVisBound = true;
      document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
          if (self.stopBaseFx) self.stopBaseFx();
        } else if (self.curScreen === 'base') {
          if (self.baseSelBld && !self._baseRoomFxRaf) {
            var bmV = self._getCitadelBuildingMeta()[self.baseSelBld];
            if (bmV) self.startBaseRoomFx(bmV.fxTheme);
          } else if (!self.baseSelBld && !self._baseFxRaf && self.startBaseFx) {
            self.startBaseFx(FCL.STATE && FCL.STATE.meta);
          }
        }
      });
    }
    if (typeof document === 'undefined' || !document.hidden) {
      this._baseFxRaf = requestAnimationFrame(tick);
    }
  },

  // ===== 8. FORGE HUB ("КУЗНЯ" — 4 Clean Tabs: Лавка | Паки | Колода и Орден | Тигель) =====
  _shopHubTab: 'market',

  openShopHub(tab) {
    if (tab) this._shopHubTab = tab;
    this.go('shop');
  },

  renderShop() {
    if (this.startAmbientScreenFx) this.startAmbientScreenFx('shop');
    var root = document.getElementById('shop-grid');
    if (!root) return;
    var tab = this._shopHubTab || 'market';
    var m = FCL.STATE.meta;
    var self = this;
    var A = FCL.CONFIG.ASSETS || {};

    // Bind & sync top 4-tab bar
    var tabBar = document.getElementById('shop-hub-tabs');
    if (tabBar) {
      var btns = tabBar.querySelectorAll('[data-shtab]');
      for (var ti = 0; ti < btns.length; ti++) {
        (function(tb) {
          var tId = tb.getAttribute('data-shtab');
          tb.classList.toggle('active', tId === tab);
          tb.onclick = function() {
            if (self._shopHubTab === tId) return;
            FCL.AUDIO.click();
            self._shopHubTab = tId;
            self.renderShop();
          };
        })(btns[ti]);
      }
    }
    var titleEl = document.getElementById('shop-hub-title');
    if (titleEl) {
      titleEl.textContent = tab === 'packs' ? 'ХРАНИЛИЩЕ ПАКОВ' : (tab === 'loadout' ? 'КОЛОДА, ОРДЕН И ПАКТ' : (tab === 'crucible' ? 'ТИГЕЛЬ ПЕРЕПЛАВКИ' : 'ЛАВКА КУЗНИ'));
    }

    root.className = 'shop-hub-body is-tab-' + tab;
    root.innerHTML = '';

    // TAB 2: PACKS (Direct Imperial Vault Chests inside Кузня — ZERO layout-shift in-place updates!)
    if (tab === 'packs') {
      var lr = FCL.STATE.getLuckRates ? FCL.STATE.getLuckRates() : { luck: 10, legPct: 10 };
      var syncVaultInPlace = function() {
        var mm = FCL.STATE.meta;
        var lNow = FCL.STATE.getLuckRates ? FCL.STATE.getLuckRates() : { luck: 10, legPct: 10 };
        var eL = document.getElementById('shv-luck'), eP = document.getElementById('shv-pity'), eM = document.getElementById('shv-myth'), eE = document.getElementById('shv-ess');
        if (eL) eL.textContent = String(lNow.luck);
        if (eP) eP.textContent = (mm.packPity || 0) + '/10';
        if (eM) eM.textContent = (mm.mythicPity || 0) + '/40';
        if (eE) eE.textContent = String(mm.starEssence || 0);
        var bS = document.getElementById('btn-sh-pack-small'), bG = document.getElementById('btn-sh-pack-grand');
        if (bS) bS.disabled = (mm.gold || 0) < 500;
        if (bG) bG.disabled = (mm.gold || 0) < 1200;
      };
      var smArt = A.ui_chest_small || A.ui_card_art_hammer;
      var grArt = A.ui_chest_grand || A.ui_card_art_soul_chalice;
      var wrap = document.createElement('div');
      wrap.className = 'sh-vault-pane';
      wrap.style.backgroundImage = 'linear-gradient(180deg, rgba(12,6,4,0.22) 0%, rgba(12,6,4,0.44) 50%, rgba(10,5,4,0.86) 100%), url(' + (A.ui_pack_vault || '') + ')';
      wrap.innerHTML =
        '<div class="sh-vault-top">' +
          '<span class="sh-v-pill">' + FCL.ICONS.get('star', 'ico-xs') + ' УДАЧА&nbsp;<b id="shv-luck">' + lr.luck + '</b></span>' +
          '<span class="sh-v-pill">ГАРАНТ&nbsp;<b id="shv-pity">' + (m.packPity || 0) + '/10</b></span>' +
          '<span class="sh-v-pill is-myth">ПРИЗМА&nbsp;<b id="shv-myth">' + (m.mythicPity || 0) + '/40</b></span>' +
          '<span class="sh-v-pill">' + FCL.ICONS.get('star_essence', 'ico-xs') + '&nbsp;<b id="shv-ess">' + (m.starEssence || 0) + '</b></span>' +
        '</div>' +
        '<div class="pkm-chests sh-vault-chests">' +
          '<button type="button" class="pkm-chest-card is-small" id="btn-sh-pack-small"' + ((m.gold || 0) < 500 ? ' disabled' : '') + '>' +
            '<div class="pkm-ch-glow"></div><div class="pkm-ch-rays" aria-hidden="true"></div>' +
            '<img class="pkm-ch-img" src="' + smArt + '" alt="">' +
            '<div class="pkm-ch-meta">' +
              '<span class="pkm-ch-tag">СУНДУК ×3</span>' +
              '<b>Кованый Сундук</b>' +
              '<span>Герой + Карта Колоды + Ресурсы Кузни</span>' +
              '<span class="pkm-ch-cta">' + FCL.ICONS.get('gold', 'ico-xs') + ' ОТКРЫТЬ • 500</span>' +
            '</div>' +
          '</button>' +
          '<button type="button" class="pkm-chest-card is-grand" id="btn-sh-pack-grand"' + ((m.gold || 0) < 1200 ? ' disabled' : '') + '>' +
            '<div class="pkm-ch-glow"></div><div class="pkm-ch-rays is-grand-rays" aria-hidden="true"></div>' +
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
      root.appendChild(wrap);
      var bSm = document.getElementById('btn-sh-pack-small');
      var bGr = document.getElementById('btn-sh-pack-grand');
      if (bSm) bSm.onclick = function() { FCL.AUDIO.click(); self.openPackModal('small', syncVaultInPlace); };
      if (bGr) bGr.onclick = function() { FCL.AUDIO.click(); self.openPackModal('grand', syncVaultInPlace); };
      return;
    }

    // TAB 3: LOADOUT (Орден Империи + Колода 4/4 + Пакт Горна in ONE clean screen!)
    if (tab === 'loadout') {
      var curOrd = FCL.STATE.getActiveOrder ? FCL.STATE.getActiveOrder() : null;
      var eqCards = FCL.STATE.getEquippedCardsList ? FCL.STATE.getEquippedCardsList() : [];
      var lrL = FCL.STATE.getLuckRates ? FCL.STATE.getLuckRates() : { luck: 10, legPct: 10 };
      var savedPact = Array.isArray(m.pactSeals) ? m.pactSeals : [];
      var ordHtml = (FCL.CONFIG.EMPIRE_ORDERS || []).map(function(ord) {
        var isOn = curOrd && curOrd.id === ord.id;
        var embSrc = (ord.emblem && A[ord.emblem]) ? A[ord.emblem] : '';
        return '<button type="button" class="ord-card' + (isOn ? ' is-on' : '') + '" data-shord="' + ord.id + '" style="border-color:' + (isOn ? ord.col : '#7d5d32') + '">' +
          '<div class="ord-top">' +
            '<span class="ord-ico" style="border-color:' + ord.col + '">' + (embSrc ? '<img class="ord-emblem-img" src="' + embSrc + '" alt="">' : FCL.ICONS.get(ord.ico, 'ico-xs')) + '</span>' +
            '<div class="ord-name-col"><b style="color:' + ord.col + '">' + ord.name + '</b><em>Удача +' + (ord.luckBonus || 4) + '</em></div>' +
            (isOn ? '<em class="ord-on-tag">АКТИВЕН</em>' : '') +
          '</div>' +
          '<div class="ord-rule">• ' + ord.rule1 + '</div>' +
          '<div class="ord-rule">• ' + ord.rule2 + '</div>' +
        '</button>';
      }).join('');

      var deckSlotsHtml = [0, 1, 2, 3].map(function(si) {
        var entry = eqCards[si];
        var c = (entry && entry.cfg) ? entry.cfg : entry;
        if (!c || !c.name) return '<div class="sh-deck-slot is-empty"><span>Слот ' + (si + 1) + '</span></div>';
        var rc = (FCL.CONFIG.CARD_RARITIES && FCL.CONFIG.CARD_RARITIES[c.rar]) || { col: '#d9a446' };
        var cArt = (c.art && A[c.art]) || '';
        return '<div class="sh-deck-slot is-filled" style="border-color:' + rc.col + '">' +
          (cArt ? '<img src="' + cArt + '" alt="">' : FCL.ICONS.get(c.ico || 'star', 'ico-sm')) +
          '<b>' + c.name + '</b>' +
        '</div>';
      }).join('');

      var pactIcoMap = { pact_haste: 'cls_agility', pact_pierce: 'ember', pact_omen: 'essence', pact_parry: 'shield' };
      var pactHtml = (FCL.CONFIG.PACT_SEALS || []).map(function(ps) {
        var isOn = savedPact.indexOf(ps.id) !== -1;
        return '<button type="button" class="spb-seal is-pact-chk' + (isOn ? ' on' : '') + '" data-shpact="' + ps.id + '" style="--pcol:' + ps.col + '" title="' + ps.name + ': ' + ps.desc + '">' +
          '<span class="spb-chk" aria-hidden="true">' + (isOn ? '✓' : '') + '</span>' +
          FCL.ICONS.get(pactIcoMap[ps.id] || 'ember', 'ico-xs') +
          '<span class="spb-txt">' + ps.short + '</span>' +
        '</button>';
      }).join('');

      var wrapL = document.createElement('div');
      wrapL.className = 'sh-loadout-pane';
      wrapL.style.backgroundImage = 'linear-gradient(180deg, rgba(14,8,6,0.34), rgba(10,5,4,0.82)), url(' + (A.ui_cards_bg || '') + ')';
      wrapL.innerHTML =
        '<div class="sh-lo-sec">' +
          '<div class="sh-lo-head"><span>' + FCL.ICONS.get('crown', 'ico-xs') + ' ОРДЕН ИМПЕРИИ (БЕСПЛАТНАЯ СМЕНА ДОКТРИНЫ)</span></div>' +
          '<div class="ord-grid">' + ordHtml + '</div>' +
        '</div>' +
        '<div class="sh-lo-row2">' +
          '<div class="sh-lo-sec sh-lo-deck">' +
            '<div class="sh-lo-head"><span>' + FCL.ICONS.get('art_compass', 'ico-xs') + ' КОЛОДА ГОРНА (' + eqCards.length + '/4) • УДАЧА ' + lrL.luck + '</span>' +
            '<button type="button" class="cbtn is-art-gold-cta sh-deck-open-btn" id="btn-sh-open-deck"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">НАСТРОИТЬ КОЛОДУ</span></button></div>' +
            '<div class="sh-deck-strip">' + deckSlotsHtml + '</div>' +
          '</div>' +
          '<div class="sh-lo-sec sh-lo-pact">' +
            '<div class="sh-lo-head"><span>' + FCL.ICONS.get('ember', 'ico-xs') + ' ПАКТ ГОРНА • ' + (savedPact.length > 0 ? ('АКТИВНО ' + savedPact.length + '/4 → +' + (savedPact.length * 25) + '% ЗОЛОТА') : 'ВЫБЕРИ ПЕЧАТИ (ДО +100% ЗОЛОТА)') + '</span></div>' +
            '<div class="sh-pact-wrap">' + pactHtml + '</div>' +
          '</div>' +
        '</div>';
      root.appendChild(wrapL);

      var oBtns = wrapL.querySelectorAll('[data-shord]');
      for (var oi = 0; oi < oBtns.length; oi++) {
        (function(ob) {
          ob.onclick = function() {
            var oid = ob.getAttribute('data-shord');
            var picked = FCL.STATE.setActiveOrder ? FCL.STATE.setActiveOrder(oid) : null;
            if (picked) {
              if (FCL.AUDIO.resonance) FCL.AUDIO.resonance(0); else FCL.AUDIO.upgrade();
              self.showToast('Принята доктрина: ' + picked.name + '!', picked.col);
              self.renderShop();
            }
          };
        })(oBtns[oi]);
      }
      var dBtn = document.getElementById('btn-sh-open-deck');
      if (dBtn) dBtn.onclick = function() { FCL.AUDIO.click(); self.openCardsModal(function() { self.renderShop(); }); };
      var pBtns = wrapL.querySelectorAll('[data-shpact]');
      for (var pi = 0; pi < pBtns.length; pi++) {
        (function(pb) {
          pb.onclick = function() {
            var pid = pb.getAttribute('data-shpact');
            var arr = Array.isArray(FCL.STATE.meta.pactSeals) ? FCL.STATE.meta.pactSeals.slice() : [];
            var pos = arr.indexOf(pid);
            if (pos >= 0) arr.splice(pos, 1); else arr.push(pid);
            FCL.STATE.meta.pactSeals = arr;
            FCL.STATE.save();
            FCL.AUDIO.click();
            self.renderShop();
          };
        })(pBtns[pi]);
      }
      return;
    }

    // TAB 4: CRUCIBLE (Тигель переплавки материалов inside Кузня!)
    if (tab === 'crucible') {
      var matsCfg = (FCL.CONFIG && FCL.CONFIG.MATERIALS) || {};
      var smBtns = (FCL.CONFIG.SMELT_RECIPES || []).map(function(rec) {
        var gCost = FCL.STATE.getSmeltRecipeCost ? FCL.STATE.getSmeltRecipeCost(rec) : rec.gold;
        var have = (m.mats && m.mats[rec.from]) || 0;
        var canS = have >= rec.fromQty && (m.gold || 0) >= gCost;
        var fromM = matsCfg[rec.from] || { name: rec.from, col: '#d8c4a8' };
        var toM = matsCfg[rec.to] || { name: rec.to, col: '#ffe08a' };
        var isJust = (self._lastSmeltId === rec.id);
        return '<button type="button" class="smelt-btn is-forged-crucible' + (canS ? ' ok' : '') + (isJust ? ' is-smelt-flash' : '') + '" data-shsmid="' + rec.id + '"' + (canS ? '' : ' disabled') + '>' +
          '<img class="smb-art-bg" src="assets/ui/crucible_slot_frame.webp" alt="" draggable="false">' +
          '<div class="smb-inner">' +
            '<div class="smb-title" style="color:' + (toM.col || '#ffe08a') + '">' + (rec.name || toM.name) + '</div>' +
            '<div class="smb-recipe-row">' +
              '<div class="smb-mat">' + FCL.ICONS.get(rec.from, 'ico-sm') + '<span class="smb-mat-nm">' + fromM.name + '</span><b class="smb-qty' + (have >= rec.fromQty ? ' is-ok' : ' is-low') + '">' + have + '/' + rec.fromQty + '</b></div>' +
              '<span class="smb-arrow">▸</span>' +
              '<div class="smb-mat is-out">' + FCL.ICONS.get(rec.to, 'ico-sm') + '<span class="smb-mat-nm" style="color:' + (toM.col || '#ffe294') + '">' + toM.name + '</span><b class="smb-qty is-out-qty">×' + rec.toQty + '</b></div>' +
            '</div>' +
            '<div class="smb-cost-bar"><span class="smb-cost-tag">' + FCL.ICONS.get('gold', 'ico-xs') + '<b>' + gCost + '</b></span><span class="smb-act-lbl">' + (canS ? 'ПЕРЕПЛАВИТЬ' : 'МАЛО РЕСУРСОВ') + '</span></div>' +
          '</div>' +
        '</button>';
      }).join('');
      self._lastSmeltId = null;
      var wrapC = document.createElement('div');
      wrapC.className = 'sh-crucible-pane';
      wrapC.innerHTML = '<div class="smelt-head">' + FCL.ICONS.get('ember', 'ico-xs') + ' ТИГЕЛЬ ПЕРЕПЛАВКИ • КОВКА РЕДКИХ МАТЕРИАЛОВ</div><div class="smelt-grid sh-smelt-grid">' + smBtns + '</div>';
      root.appendChild(wrapC);
      var sbs = wrapC.querySelectorAll('[data-shsmid]');
      for (var si = 0; si < sbs.length; si++) {
        (function(sb) {
          sb.onclick = function() {
            var rid = sb.getAttribute('data-shsmid');
            var rec = FCL.STATE.smeltMaterial(rid);
            if (rec) {
              var mTo = FCL.CONFIG.MATERIALS[rec.to];
              self._lastSmeltId = rid;
              FCL.AUDIO.forge();
              self.showToast('Выковано: ' + (mTo ? mTo.name : rec.to) + '!', '#ffe066');
              self.syncTopBar();
              self.renderShop();
            }
          };
        })(sbs[si]);
      }
      return;
    }

    // TAB 1: MARKET (Clean Daily Shop Offers without duplicate Pack/Deck banners!)
    var prevScroll = root.scrollTop || 0;
    var offers = FCL.STATE.getShopOffers();
    var frag = document.createDocumentFragment();
    var syncShopOfferStates = function() {
      var offerCards = root.querySelectorAll('[data-shop-oid]');
      for (var ci = 0; ci < offerCards.length; ci++) {
        var elC = offerCards[ci];
        var oid = elC.getAttribute('data-shop-oid');
        var oObj = offers.find(function(x) { return x.id === oid; });
        if (!oObj) continue;
        var isB = Boolean(m.shopBought[oid]);
        var have = oObj.cur === 'gold' ? m.gold : m.seals;
        var okB = !isB && have >= oObj.cost;
        elC.classList.toggle('bought', isB);
        var bBtn = elC.querySelector('button');
        if (bBtn) {
          bBtn.disabled = !okB;
          bBtn.innerHTML = isB ? 'КУПЛЕНО ✓' : (FCL.ICONS.get(oObj.cur === 'gold' ? 'gold' : 'seals', 'ico-xs') + ' ' + oObj.cost);
        }
      }
    };

    var matArtMap = {
      ingot: 'ui_card_art_cryo_anvil', coal: 'ui_card_art_ember_heart', ember: 'ui_card_art_ember_heart',
      rune: 'ui_card_art_eclipse_eye', core: 'ui_card_art_hammer', frost: 'ui_card_art_aegis_shield',
      cryo: 'ui_card_art_aegis_shield', essence: 'ui_card_art_void_crystal', void: 'ui_card_art_void_crystal',
      sparks: 'ui_card_art_soul_chalice'
    };

    offers.forEach(function(of, idx) {
      var bought = Boolean(m.shopBought[of.id]);
      var curHave = of.cur === 'gold' ? m.gold : m.seals;
      var can = !bought && curHave >= of.cost;
      var hCfg = of.heroId ? FCL.STATE.getHeroCfg(of.heroId) : null;
      var svgKey = of.sparks ? 'sparks' : (of.mats ? Object.keys(of.mats)[0] : 'ingot');
      var tierCls = hCfg ? 'shop-gold' : (of.cur === 'seals' ? 'shop-cyan' : 'shop-steel');
      var ribbonTxt = hCfg ? ('ОСКОЛКИ ×' + of.qty) : (idx === 0 ? 'ХИТ ДНЯ' : (of.cur === 'seals' ? 'РЕДКОЕ' : 'СКИДКА'));
      var bgRes = of.sparks ? (A.ui_cards_bg || 'assets/ui/css_bg_shop.webp') : 'assets/ui/css_bg_relic_workshop.webp';
      var artBg = hCfg
        ? FCL.ICONS.posterBgUri(of.cur === 'seals' ? '#4ce8ff' : '#ff9824', '#1d100a', '#ffd84a')
        : ('linear-gradient(180deg, rgba(16,9,6,0.22), rgba(12,7,5,0.88)), url(' + bgRes + ')');
      var matArtSrc = A[matArtMap[svgKey] || 'ui_card_art_hammer'];
      var card = document.createElement('div');
      card.className = 'shop-card comic-shop-v3 shop-art-v4 ' + tierCls + (bought ? ' bought' : '');
      card.setAttribute('data-shop-oid', of.id);
      card.innerHTML =
        '<span class="sh-ribbon">' + ribbonTxt + '</span>' +
        '<div class="sh-inner">' +
          '<div class="sh-art-stage" style="background-image:' + artBg + '">' +
            (hCfg
              ? ('<img class="sh-art-hero" src="' + (FCL.STATE.getPortraitSrc ? FCL.STATE.getPortraitSrc(hCfg.asset) : A[hCfg.asset]) + '" alt="">' +
                 '<span class="sh-art-cls">' + FCL.ICONS.get('cls_' + hCfg.cls, 'ico-xs') + '</span>')
              : ('<img class="sh-art-item" src="' + matArtSrc + '" alt="">')) +
            '<span class="sh-art-tag">' + (hCfg ? ('×' + of.qty + ' ОСК.') : (of.sparks ? ('+' + of.sparks) : ('×' + ((of.mats && of.mats[svgKey]) || 1)))) + '</span>' +
          '</div>' +
          '<div class="sh-v4-meta">' +
            '<div class="sh-title">' + (of.title || '') + '</div>' +
            '<div class="sh-sub">' + (of.desc || (hCfg ? 'Для призыва и эволюции звёзд' : 'Ресурсы Кузницы')) + '</div>' +
          '</div>' +
          '<button type="button" class="cbtn ' + (of.cur === 'gold' ? 'cbtn-gold' : 'cbtn-cyan') + ' sh-buy-btn"' + (can ? '' : ' disabled') + '>' +
            (bought ? 'КУПЛЕНО ✓' : (FCL.ICONS.get(of.cur === 'gold' ? 'gold' : 'seals', 'ico-xs') + ' ' + of.cost)) +
          '</button>' +
        '</div>';
      card.querySelector('button').addEventListener('click', function() {
        var nowHave = of.cur === 'gold' ? m.gold : m.seals;
        if (m.shopBought[of.id] || nowHave < of.cost) return;
        if (of.cur === 'gold') m.gold -= of.cost; else m.seals -= of.cost;
        if (of.heroId && m.heroes && m.heroes[of.heroId]) m.heroes[of.heroId].shards = (m.heroes[of.heroId].shards || 0) + (of.qty || 1);
        if (of.sparks) m.sparks = (m.sparks || 0) + of.sparks;
        if (of.mats) {
          Object.keys(of.mats).forEach(function(mk) { m.mats[mk] = (m.mats[mk] || 0) + of.mats[mk]; });
        }
        m.shopBought[of.id] = true;
        FCL.STATE.save();
        FCL.AUDIO.coin();
        if (self.spawnHudFly) self.spawnHudFly(card, of.sparks ? 'sparks' : (of.cur === 'gold' ? 'gold' : 'seals'), 4);
        self.showToast('Куплено: ' + of.title + '!', '#5cff9d');
        self.syncTopBar();
        syncShopOfferStates();
      });
      frag.appendChild(card);
    });
    root.appendChild(frag);
    root.scrollTop = prevScroll;
  },
  // ===== 9. QUESTS ("ЗАДАНИЯ" — Comic Progress Bars + SVG Rewards!) =====
  renderHall() {
    var m = FCL.STATE.meta;
    var rec = m.records || {};
    var st = m.stats || {};
    var cm = FCL.STATE.getCollectionMastery();
    var ss = FCL.STATE.getStoryStars();
    var trophies = FCL.CONFIG.HALL_TROPHIES || [];
    var claimedMap = m.trophiesClaimed || {};
    var activeB = FCL.STATE.getActiveBanner();
    var claimedCnt = Object.keys(claimedMap).length;
    var readyCnt = FCL.STATE.getReadyTrophyCount();
    var fmt = function(n) { return n >= 1000000 ? (n / 1000000).toFixed(2) + 'M' : (n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(Math.round(n || 0))); };
    var self = this;

    document.getElementById('hall-head-info').innerHTML =
      '<span class="ar-pill is-forged-hl">' + FCL.ICONS.get('colossus_seal', 'ico-xs') + ' ПЕЧАТИ:&nbsp;<b>' + claimedCnt + '/' + trophies.length + '</b></span>' +
      '<span class="ar-pill is-forged-hl">' + FCL.ICONS.get('star', 'ico-xs') + ' СЮЖЕТ:&nbsp;<b>' + ss.got + '/' + ss.max + '</b></span>' +
      '<span class="ar-pill is-forged-hl">' + FCL.ICONS.get('nav_roster', 'ico-xs') + ' ГЕРОИ:&nbsp;<b>' + cm.unlockedCnt + '/' + FCL.CONFIG.HEROES.length + '</b>&nbsp;<em>(' + cm.totalStars + '★)</em></span>' +
      '<span class="ar-pill is-forged-hl">' + FCL.ICONS.get('relic', 'ico-xs') + ' РЕЛИКВИИ:&nbsp;<b>' + Object.keys(m.relicsOwned || {}).length + '/' + FCL.CONFIG.RELICS.length + '</b></span>' +
      '<button type="button" class="cbtn hl-bst-btn is-forged-bst" id="btn-hall-bestiary">' + FCL.ICONS.get('book', 'ico-xs') + ' БЕСТИАРИЙ</button>';
    var hb = document.getElementById('btn-hall-bestiary');
    if (hb) hb.addEventListener('click', function() { FCL.AUDIO.click(); self.openHelpModal('boss'); });

    var bannerHtml =
      '<div class="hl-banner-box is-crown-plaque' + (activeB ? ' has-active' : '') + '">' +
        '<img class="hl-plaque-art" src="assets/ui/hall_plaque_frame.webp" alt="" draggable="false">' +
        '<div class="hl-plaque-inner">' +
          '<div class="hl-b-top">' +
            '<div class="hl-b-ico">' + FCL.ICONS.get(activeB ? activeB.ico : 'colossus_seal', 'ico-sm') + '</div>' +
            '<div class="hl-b-meta">' +
              '<div class="hl-b-kicker">' + (activeB ? 'АКТИВНОЕ ЗНАМЯ В БОЮ' : 'ЗНАМЯ СЛАВЫ НЕ ВЫБРАНО') + '</div>' +
              '<div class="hl-b-name">' + (activeB ? activeB.bannerName : 'Заслужи Печать Славы') + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="hl-b-desc">' + (activeB ? activeB.bannerDesc : 'Выбранное Знамя даёт постоянный тактический бонус всему отряду и украшает твой профиль.') + '</div>' +
        '</div>' +
      '</div>';

    var statsList = [
      ['swords',      'Победы',       fmt(st.wins || 0)],
      ['crit_burst',  'Макс. удар',   fmt(rec.maxHit || 0)],
      ['anvil',       'Рекорд Рейда', fmt((m.raid && m.raid.bestRun) || 0)],
      ['nav_base',    'Башня',        (m.towerBest || 0) + '/' + FCL.CONFIG.TOWER_FLOORS.length],
      ['shield',      'Парирования',  fmt(rec.totalParries || 0)],
      ['duo_flame',   'Дуэт-Ульты',   fmt(rec.totalDuos || 0)],
      ['star',        'Макс. комбо',  '×' + (rec.maxCombo || 0)],
      ['cls_agility', 'Серия Арены',  String(m.arenaBestStreak || 0)]
    ];
    var recHtml = statsList.map(function(row) {
      return '<div class="hl-stat is-chronicle">' +
        '<span class="hl-st-ico">' + FCL.ICONS.get(row[0], 'ico-xs') + '</span>' +
        '<div class="hl-st-txt"><span>' + row[1] + '</span><b>' + row[2] + '</b></div>' +
      '</div>';
    }).join('');

    // Sort Seals of Glory: READY -> EQUIPPED -> UNLOCKED -> HIGHEST PROGRESS
    var sortedTr = trophies.map(function(tr) {
      var prog = Math.min(tr.goal, FCL.STATE.getTrophyProgress(tr));
      var pct = Math.min(100, Math.round((prog / Math.max(1, tr.goal)) * 100));
      var done = Boolean(claimedMap[tr.id]);
      var ready = !done && prog >= tr.goal;
      var eq = Boolean(activeB && activeB.id === tr.id);
      var rank = ready ? 0 : (eq ? 1 : (done ? 2 : 3));
      return { tr: tr, prog: prog, pct: pct, done: done, ready: ready, eq: eq, rank: rank };
    });
    sortedTr.sort(function(a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return b.pct - a.pct;
    });

    var trHtml = sortedTr.map(function(item) {
      var tr = item.tr, prog = item.prog, pct = item.pct, done = item.done, ready = item.ready, eq = item.eq;
      var cls = eq ? 'is-eq' : (ready ? 'is-ready' : (done ? 'is-done' : ''));
      var shCfg = (tr.shardHero && FCL.STATE.getHeroCfg) ? FCL.STATE.getHeroCfg(tr.shardHero) : null;
      var rewLine =
        '<div class="hlt-rews">' +
          (tr.gold ? ('<span class="hlt-rchip">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + tr.gold + '</span>') : '') +
          (tr.seals ? ('<span class="hlt-rchip">' + FCL.ICONS.get('seals', 'ico-xs') + ' +' + tr.seals + '</span>') : '') +
          (shCfg && tr.shardQty ? ('<span class="hlt-rchip is-sh">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + shCfg.name + ' ×' + tr.shardQty + '</span>') : '') +
        '</div>';
      var btnHtml = ready
        ? '<button type="button" class="cbtn is-art-gold-cta hlt-btn is-gold-claim" data-tr-act="claim" data-tr-id="' + tr.id + '"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">ЗАБРАТЬ</span></button>'
        : (done
          ? ('<button type="button" class="cbtn hlt-btn ' + (eq ? 'is-eq-btn' : 'is-equip-btn') + '" data-tr-act="equip" data-tr-id="' + tr.id + '">' + (eq ? 'АКТИВНО ✓' : 'ПОДНЯТЬ ЗНАМЯ') + '</button>')
          : '<span class="hlt-pct-pill">' + pct + '%</span>');
      return '<div class="hl-tr-card is-heraldic ' + cls + '">' +
        '<div class="hlt-top">' +
          '<div class="hlt-ico">' + FCL.ICONS.get(tr.ico, 'ico-sm') + '</div>' +
          '<div class="hlt-titles">' +
            '<div class="hlt-name">' + tr.name + (eq ? ' <em class="hlt-eq-tag">АКТИВНО</em>' : '') + '</div>' +
            '<div class="hlt-cond">' + tr.condTxt + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="hlt-ban"><b>' + tr.bannerName + ':</b> ' + tr.bannerDesc + '</div>' +
        rewLine +
        '<div class="hlt-foot">' +
          '<div class="hlt-prog"><div class="hlt-pfill" style="width:' + pct + '%"></div><span>' + fmt(prog) + ' / ' + fmt(tr.goal) + '</span></div>' +
          btnHtml +
        '</div>' +
      '</div>';
    }).join('');

    var root = document.getElementById('hall-body');
    root.innerHTML =
      '<div class="hl-left">' +
        bannerHtml +
        '<div class="hl-rec-box">' +
          '<div class="hl-rec-head">КНИГА РЕКОРДОВ КУЗНЕЦА</div>' +
          '<div class="hl-rec-grid">' + recHtml + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="hl-right">' +
        '<div class="hl-tr-head">' +
          '<span class="hl-tr-lbl">ПЕЧАТИ СЛАВЫ И ЗНАМЕНА (' + claimedCnt + '/' + trophies.length + ')</span>' +
          '<span class="hl-tr-sub">' + (readyCnt > 0 ? ('Готово к получению: ' + readyCnt + '!') : 'Выбери Знамя для отряда') + '</span>' +
        '</div>' +
        '<div class="hl-tr-list">' + trHtml + '</div>' +
      '</div>';

    var btns = root.querySelectorAll('[data-tr-act]');
    for (var i = 0; i < btns.length; i++) {
      (function(b) {
        b.addEventListener('click', function() {
          var act = b.getAttribute('data-tr-act');
          var tid = b.getAttribute('data-tr-id');
          if (act === 'claim') {
            var got = FCL.STATE.claimTrophy(tid);
            if (got) {
              if (FCL.AUDIO && FCL.AUDIO.trophyFanfare) FCL.AUDIO.trophyFanfare(false);
              self.showToast('Печать «' + got.name + '»! +' + got.gold + ' зол., +' + got.seals + ' печ., +' + got.shardQty + ' оск.!', '#ffd84a');
              self.syncTopBar();
              self.renderHall();
            }
          } else if (act === 'equip') {
            var cur = FCL.STATE.equipTitle(tid);
            if (FCL.AUDIO && FCL.AUDIO.trophyFanfare) FCL.AUDIO.trophyFanfare(true);
            self.showToast(cur ? ('Знамя «' + cur.bannerName + '» активно!') : 'Знамя снято', '#ffd84a');
            self.syncTopBar();
            self.renderHall();
          }
        });
      })(btns[i]);
    }
  },

  renderQuests() {
    var root = document.getElementById('quests-list');
    if (!root) return;
    var prevScroll = root.scrollTop || 0;
    var m = FCL.STATE.meta;
    var self = this;
    var frag = document.createDocumentFragment();
    var qIcos = ['nav_fight', 'star', 'anvil', 'dna', 'colossus_seal', 'gold'];
    var list = FCL.CONFIG.QUESTS.slice().sort(function(a, b) {
      var pa = Math.min(a.goal, FCL.STATE.getQuestProgress(a));
      var pb = Math.min(b.goal, FCL.STATE.getQuestProgress(b));
      var ca = m.questsClaimed[a.id] ? 2 : (pa >= a.goal ? 0 : 1);
      var cb = m.questsClaimed[b.id] ? 2 : (pb >= b.goal ? 0 : 1);
      if (ca !== cb) return ca - cb;
      return (pb / Math.max(1, b.goal)) - (pa / Math.max(1, a.goal));
    });
    list.forEach(function(q, idx) {
      var prog = Math.min(q.goal, FCL.STATE.getQuestProgress(q));
      var pct = Math.min(100, Math.round((prog / Math.max(1, q.goal)) * 100));
      var claimed = Boolean(m.questsClaimed[q.id]);
      var ready = !claimed && prog >= q.goal;
      var shCfg = q.shardHero ? FCL.STATE.getHeroCfg(q.shardHero) : null;
      var card = document.createElement('div');
      card.className = 'mode-row-card comic-row-v3' + (ready ? ' q-ready' : '') + (claimed ? ' q-done' : '');
      var actBtnHtml = ready
        ? '<button type="button" class="cbtn is-art-gold-cta mrc-act-btn q-claim-art"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">ЗАБРАТЬ!</span></button>'
        : '<button type="button" class="cbtn cbtn-purple mrc-act-btn" disabled>' + (claimed ? 'ПОЛУЧЕНО ✓' : 'В ПУТИ') + '</button>';
      card.innerHTML =
        '<div class="mrc-ico-hex">' + FCL.ICONS.hexSlot(FCL.ICONS.get(qIcos[idx % qIcos.length], 'ico-md'), ready ? '#ffe478' : '#b5843c', '#1c110c', 'hx-row') + '</div>' +
        '<div class="mrc-info">' +
          '<div class="mrc-title">' + q.name + '</div>' +
          (q.desc ? ('<div class="mrc-desc">' + q.desc + '</div>') : '') +
          '<div class="q-prog-wrap">' +
            '<div class="q-prog-track"><div class="q-prog-fill' + (ready ? ' ready' : '') + '" style="width:' + pct + '%"></div><span>' + prog + ' / ' + q.goal + '</span></div>' +
          '</div>' +
          '<div class="mrc-rew">' +
            '<span class="rew-chip gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' +' + q.gold + '</span>' +
            '<span class="rew-chip green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' +' + q.sparks + '</span>' +
            '<span class="rew-chip cyan">' + FCL.ICONS.get('seals', 'ico-xs') + ' +' + q.seals + '</span>' +
            (shCfg ? ('<span class="rew-chip pink">' + FCL.ICONS.get('dna', 'ico-xs') + ' ' + shCfg.name + ' ×' + q.shardQty + '</span>') : '') +
          '</div>' +
        '</div>' +
        actBtnHtml;
      card.querySelector('button').addEventListener('click', function() {
        if (!ready) return;
        m.questsClaimed[q.id] = true;
        m.gold += q.gold; m.sparks += q.sparks; m.seals += q.seals;
        if (q.shardHero) m.heroes[q.shardHero].shards += q.shardQty;
        FCL.STATE.save();
        FCL.AUDIO.coin();
        setTimeout(function() { FCL.AUDIO.coin(); }, 85);
        self.showToast('Награда получена!', '#ffe066');
        self.syncTopBar();
        self.renderQuests();
      });
      frag.appendChild(card);
    });
    root.innerHTML = ''; root.appendChild(frag);
    root.scrollTop = prevScroll;
  },

  // ===== v20.0.12 UPGRADE B: 60 FPS LIVING AMBIENT LAYERS (#view-modes Braziers 8-Frame Fire, #view-roster, #view-shop) =====
  _ambFxRaf: null,
  _ambFxScreen: null,
  _ambFxStep: null,
  _ambFireImg: null,
  _ambStamps: null,

  _ensureAmbientAssets() {
    if (!this._ambFireImg) {
      var im = new Image();
      var A = (FCL.CONFIG && FCL.CONFIG.ASSETS) || {};
      im.src = A.anim_forge_fire || 'assets/sprites/vfx/anim_forge_fire.webp';
      this._ambFireImg = im;
    }
    if (!this._ambStamps) {
      this._ambStamps = {};
      var defs = {
        flame: ['rgba(255, 184, 66, 0.90)', 'rgba(255, 78, 20, 0.34)'],
        frost: ['rgba(122, 242, 255, 0.85)', 'rgba(42, 176, 255, 0.28)'],
        storm: ['rgba(214, 128, 255, 0.85)', 'rgba(136, 56, 232, 0.28)'],
        gold:  ['rgba(255, 230, 112, 0.88)', 'rgba(220, 146, 24, 0.30)']
      };
      var ks = Object.keys(defs);
      for (var i = 0; i < ks.length; i++) {
        var k = ks[i];
        var c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        var g = c.getContext('2d');
        if (g) {
          var gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
          gr.addColorStop(0, defs[k][0]);
          gr.addColorStop(0.5, defs[k][1]);
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr;
          g.fillRect(0, 0, 64, 64);
        }
        this._ambStamps[k] = c;
      }
    }
  },

  stopAmbientScreenFx() {
    if (this._ambFxRaf) {
      cancelAnimationFrame(this._ambFxRaf);
      this._ambFxRaf = null;
    }
    this._ambFxScreen = null;
    this._ambFxStep = null;
  },

  startAmbientScreenFx(screen) {
    if (screen !== 'modes' && screen !== 'roster' && screen !== 'shop') {
      this.stopAmbientScreenFx();
      return;
    }
    var cvsId = screen === 'modes' ? 'hub-braziers-fx' : (screen === 'roster' ? 'roster-fx-canvas' : 'shop-fx-canvas');
    var cvs = document.getElementById(cvsId);
    if (!cvs) return;
    if (this._ambFxScreen === screen && this._ambFxRaf) return;
    this.stopAmbientScreenFx();
    var ctx = cvs.getContext('2d');
    if (!ctx) return;

    this._ensureAmbientAssets();
    this._ambFxScreen = screen;
    var self = this;
    var stamps = this._ambStamps;
    var fireImg = this._ambFireImg;

    // Pre-allocated zero-GC particle pool (22 motes)
    var motes = [];
    var rosterCols = ['#ff7c28', '#52e8ff', '#c868ff', '#ffd84a'];
    for (var i = 0; i < 22; i++) {
      var sideEdge = (i % 2 === 0) ? (0.02 + Math.random() * 0.16) : (0.82 + Math.random() * 0.16);
      motes.push({
        x: screen === 'modes' ? (i < 12 ? sideEdge : (0.30 + Math.random() * 0.40)) : (screen === 'shop' ? (i < 12 ? (0.32 + Math.random() * 0.36) : sideEdge) : Math.random()),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.014,
        vy: -(0.022 + Math.random() * 0.042),
        r: 1.4 + Math.random() * 2.1,
        a: 0.38 + Math.random() * 0.48,
        col: screen === 'roster' ? rosterCols[i & 3] : (i % 3 === 0 ? '#fff5c8' : (screen === 'shop' ? '#ffd84a' : '#ff942e')),
        ph: Math.random() * 6.28
      });
    }

    var t = 0;
    var last = performance.now ? performance.now() : Date.now();

    function drawFire4x2(cx, cy, fw, fh, fps, phase, alpha) {
      if (!fireImg || !fireImg.complete || !fireImg.naturalWidth) return false;
      var cw = fireImg.naturalWidth * 0.25, ch = fireImg.naturalHeight * 0.5;
      var raw = (t * fps + phase) % 8;
      var f0 = Math.floor(raw) & 7, f1 = (f0 + 1) & 7, fr = raw - Math.floor(raw);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * (1 - fr * 0.40);
      ctx.drawImage(fireImg, (f0 & 3) * cw, (f0 >> 2) * ch, cw, ch, cx - fw * 0.5, cy - fh * 0.5, fw, fh);
      if (fr > 0.08) {
        ctx.globalAlpha = alpha * fr * 0.60;
        ctx.drawImage(fireImg, (f1 & 3) * cw, (f1 >> 2) * ch, cw, ch, cx - fw * 0.5, cy - fh * 0.5, fw, fh);
      }
      ctx.restore();
      return true;
    }

    function drawStamp(key, gx, gy, rad, alpha) {
      var st = stamps[key];
      if (!st || alpha <= 0.01) return;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.drawImage(st, gx - rad, gy - rad, rad * 2, rad * 2);
    }

    function drawFrame(dt) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var rect = cvs.getBoundingClientRect();
      var w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
      if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
        cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      t += dt;

      var flick = 0.72 + Math.sin(t * 7.2) * 0.16 + Math.sin(t * 11.7) * 0.12;

      if (screen === 'modes') {
        var brSz = w <= 640 ? 28 : 36;
        var swL = Math.sin(t * 1.21) * 2.0;
        var swR = Math.sin(t * 1.08 + 1.4) * 2.0;
        var lx = 10 + brSz * 0.35 + swL;
        var rx = w - 10 - brSz * 0.35 + swR;
        var by = Math.max(54, h * 0.22);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawStamp('flame', lx, by, brSz * 0.72, 0.34 * flick);
        drawStamp('flame', rx, by, brSz * 0.72, 0.34 * flick);
        drawStamp('flame', w * 0.50, h * 0.44, Math.min(w * 0.22, 160), 0.14 * (0.72 + Math.sin(t * 2.1) * 0.22));
        ctx.restore();

        drawFire4x2(lx, by, brSz * 0.74, brSz * 0.82, 11.5, 0.0, 0.62 * flick);
        drawFire4x2(rx, by, brSz * 0.74, brSz * 0.82, 11.5, 3.6, 0.62 * flick);
      } else if (screen === 'roster') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawStamp('flame', w * 0.12, h * 0.44, Math.min(w * 0.14, 110), 0.24 * flick);
        drawStamp('frost', w * 0.30, h * 0.46, Math.min(w * 0.10, 76),  0.16 * (0.7 + Math.sin(t * 2.6) * 0.25));
        drawStamp('storm', w * 0.70, h * 0.46, Math.min(w * 0.10, 76),  0.16 * (0.7 + Math.sin(t * 2.8 + 1) * 0.25));
        drawStamp('gold',  w * 0.88, h * 0.44, Math.min(w * 0.14, 110), 0.24 * flick);
        ctx.restore();
      } else if (screen === 'shop') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        drawStamp('flame', w * 0.50, h * 0.50, Math.min(w * 0.18, 130), 0.28 * flick);
        drawStamp('gold',  w * 0.12, h * 0.62, Math.min(w * 0.12, 92),  0.22 * (0.65 + Math.sin(t * 3.1) * 0.28));
        drawStamp('gold',  w * 0.88, h * 0.62, Math.min(w * 0.12, 92),  0.22 * (0.65 + Math.sin(t * 3.3 + 1.5) * 0.28));
        ctx.restore();
      }

      // Drifting ambient embers / coalition motes / gold dust
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var m = 0; m < motes.length; m++) {
        var mt = motes[m];
        mt.ph += dt * 2.8;
        mt.x += (mt.vx + Math.sin(mt.ph) * 0.006) * dt;
        mt.y += mt.vy * dt;
        if (mt.y < -0.05) { mt.y = 1.04; mt.x = Math.random(); }
        if (mt.x < -0.05) mt.x = 1.04;
        if (mt.x > 1.05) mt.x = -0.04;
        ctx.globalAlpha = mt.a * (0.55 + Math.sin(mt.ph * 1.4) * 0.45);
        ctx.fillStyle = mt.col;
        ctx.beginPath();
        ctx.arc(mt.x * w, mt.y * h, mt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }

    this._ambFxStep = drawFrame;
    drawFrame(0.016);

    function tick(now) {
      if (self._ambFxScreen !== screen || self.curScreen !== screen || !document.body.contains(cvs)) {
        if (self._ambFxScreen === screen) { self._ambFxRaf = null; self._ambFxScreen = null; }
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (document.hidden) { self._ambFxRaf = null; return; }
      if (!document.querySelector('.comic-modal.open')) drawFrame(dt);
      self._ambFxRaf = requestAnimationFrame(tick);
    }

    if (!this._ambFxVisBound && typeof document !== 'undefined') {
      this._ambFxVisBound = true;
      document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
          if (self.stopAmbientScreenFx) self.stopAmbientScreenFx();
        } else if (self.curScreen === 'modes' || self.curScreen === 'roster' || self.curScreen === 'shop') {
          self.startAmbientScreenFx(self.curScreen);
        }
      });
    }
    if (typeof document === 'undefined' || !document.hidden) {
      this._ambFxRaf = requestAnimationFrame(tick);
    }
  }
});


