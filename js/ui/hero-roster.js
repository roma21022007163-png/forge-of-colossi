// === js/ui/hero-roster.js (v25 — Extracted from js/ui/heroes.js) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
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
      var isHiddenBoss = Boolean(cfg.isBossHero && !st.unlocked && !storyOpen);
      card.className = 'roster-card ' + rarityCls + starTierCls + (st.unlocked ? ' unlocked' : ' locked') + (isHiddenBoss ? ' is-boss-hidden' : '') + (ready ? ' ready-up' : '') + (isSel ? ' sel-card' : '');
      var bgAttr = st.unlocked ? FCL.ICONS.posterBgUri(pal[0], pal[1], pal[2]) : FCL.ICONS.posterBgUri('#5e5870', '#181422', '#352f45');
      card.innerHTML =
        (ready ? '<span class="rc-evo-pip" title="Доступна эволюция ★">★</span>' : '') +
        '<div class="rc-inner">' +
          '<div class="rc-top">' +
            '<span class="rc-cls' + (isRes ? ' is-res' : '') + '" style="background:' + (st.unlocked ? (isRes ? '#1289b8' : clsCfg.col) : '#524b66') + '" title="' + (isRes ? ('Уровень Резонанса Шпиля (свой Ур.' + st.lv + ')') : '') + '"><b>' + (st.unlocked ? showLv : FCL.ICONS.get('cls_' + cfg.cls, 'ico-xs')) + '</b></span>' +
            '<span class="rc-name">' + (isHiddenBoss ? '???' : cfg.name) + '</span>' +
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
            (cfg.isBossHero ? ('<span class="rc-boss-tag">' + (isHiddenBoss ? 'СКРЫТО' : 'КОЛОСС') + '</span>') : '') +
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
            '<div class="rc-s-track"><div class="rc-s-fill' + (ready ? ' ready' : '') + '" style="width:' + pct + '%"></div><span class="rc-s-txt">' + (isHiddenBoss ? 'ТАЙНА' : (need > 0 ? (st.shards + '/' + need) : 'MAX')) + '</span></div>' +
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
});
