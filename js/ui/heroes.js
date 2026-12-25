// === js/ui/heroes.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.UI = FCL.UI || {};
Object.assign(FCL.UI, {
  // ===== 5. HERO ROSTER GRID =====
  renderRoster() {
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
    var mythicList = FCL.CONFIG.HEROES.filter(function(h) { return Boolean(h.isMythic); });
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
        : (cfg.unlockShards || 10);
      var ready = need > 0 && st.shards >= need;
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
      var unlockPts = cfg.unlockPoints || 40;
      var canRecruitPts = !st.unlocked && (FCL.STATE.meta.seals || 0) >= unlockPts;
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
            (cfg.isBossHero ? '<span class="rc-boss-tag">КОЛОСС</span>' : '') +
            '<div class="rc-stars-ov">' + starsStr + '</div>' +
            (isSel ? (
              '<div class="rc-quick-ov">' +
                (st.unlocked
                  ? '<button type="button" class="cbtn cbtn-lime rc-q-btn" data-act="skills">НАВЫКИ' + (badgeCnt > 0 ? ('<i class="rc-q-dot">' + badgeCnt + '</i>') : '') + '</button>' +
                    (canLvQuick
                      ? '<button type="button" class="cbtn cbtn-gold rc-q-btn" data-act="lvup">+1 УР • ' + FCL.ICONS.get('sparks', 'ico-xs') + ' ' + lvCost + '</button>'
                      : '<button type="button" class="cbtn cbtn-purple rc-q-btn" data-act="find">' + (ready ? '★ ПОВЫСИТЬ' : (FCL.ICONS.get('dna', 'ico-xs') + ' ОСКОЛКИ')) + '</button>')
                  : '<button type="button" class="cbtn ' + (canRecruitPts ? 'cbtn-cyan' : 'cbtn-purple') + ' rc-q-btn" data-act="recruit">' + FCL.ICONS.get('seals', 'ico-xs') + ' ОТКРЫТЬ ' + unlockPts + '</button>' +
                    '<button type="button" class="cbtn ' + (ready ? 'cbtn-lime' : 'cbtn-purple') + ' rc-q-btn" data-act="find">' + (ready ? 'ПРИЗВАТЬ (ОСК.)' : 'ПОДРОБНЕЕ') + '</button>'
                ) +
              '</div>'
            ) : '') +
          '</div>' +
          '<div class="rc-shard-bar">' +
            '<span class="rc-dna">' + FCL.ICONS.get(st.unlocked ? 'dna' : 'seals', 'ico-sm') + '</span>' +
            '<div class="rc-s-track"><div class="rc-s-fill' + ((ready || canRecruitPts) ? ' ready' : '') + '" style="width:' + (st.unlocked ? pct : Math.min(100, Math.round(((FCL.STATE.meta.seals || 0) / unlockPts) * 100))) + '%"></div><span class="rc-s-txt">' + (st.unlocked ? (need > 0 ? (st.shards + '/' + need) : 'MAX') : ((FCL.STATE.meta.seals || 0) + '/' + unlockPts )) + '</span></div>' +
          '</div>' +
        '</div>';

      if (isSel) {
        var bs = card.querySelector('[data-act="skills"]');
        var bf = card.querySelector('[data-act="find"]');
        var blv = card.querySelector('[data-act="lvup"]');
        var brec = card.querySelector('[data-act="recruit"]');
        if (blv) blv.addEventListener('click', function(ev) {
          ev.stopPropagation();
          if (FCL.STATE.levelUpHero(cfg.id)) {
            FCL.AUDIO.upgrade();
            self.showToast('▲ ' + cfg.name + ' → УР. ' + FCL.STATE.getHeroState(cfg.id).lv + '!', '#8affb8');
            self.syncTopBar(); self.renderRoster();
          }
        });
        if (brec) brec.addEventListener('click', function(ev) {
          ev.stopPropagation();
          if (FCL.STATE.recruitHeroByPoints(cfg.id)) {
            self.syncTopBar(); self.renderRoster();
            self.openHeroReveal(cfg.id, 'recruit', null);
          } else {
            FCL.AUDIO.click();
            self.showToast('Нужно ' + unlockPts + ' Очков Призыва (у вас ' + (FCL.STATE.meta.seals || 0) + ') — пройди бои!', '#ff8c9e');
          }
        });
        if (bs) bs.addEventListener('click', function(ev) {
          ev.stopPropagation(); FCL.AUDIO.click();
          self.curHeroId = cfg.id; self.curSkillIdx = 0; self.go('hero');
        });
        if (bf) bf.addEventListener('click', function(ev) {
          ev.stopPropagation(); FCL.AUDIO.click();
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
        '<span class="rmh-pity" title="Счётчик Призматического Гаранта Мифика">ПРИЗМА-ГАРАНТ: ' + pityVal + '/30</span>';
      root.appendChild(mHead);

      mythicList.forEach(function(cfg) {
        var st = FCL.STATE.getHeroState(cfg.id);
        var need = cfg.unlockShards || 60;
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
              '<div class="rc-s-track"><div class="rc-s-fill' + (ready ? ' ready' : '') + '" style="width:' + pctM + '%"></div><span class="rc-s-txt">' + (ready ? 'ГОТОВ!' : 'СЕКРЕТНЫЙ ДРОП') + '</span></div>' +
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
            self.showToast('✦ Секретный Мифик скрыт за Гранью Горна! Ищи в Призматических сундуках (Гарант: ' + pityVal + '/30).', mCol);
          }
        });
        root.appendChild(mCard);
      });
    }
  },

  // ===== 6. HERO DETAIL & 5-SKILL PANEL =====
  renderHeroDetail() {
    var vHr = document.getElementById('view-hero');
    if (vHr) {
      var hrBg = FCL.CONFIG.ASSETS.ui_bg_hero || FCL.CONFIG.ASSETS.bg_lair || FCL.CONFIG.ASSETS.bg_lava;
      vHr.style.backgroundImage = 'linear-gradient(180deg, rgba(10,6,5,0.68) 0%, rgba(10,6,4,0.86) 100%), url(' + hrBg + ')';
    }
    var cfg = FCL.STATE.getHeroCfg(this.curHeroId);
    var st = FCL.STATE.getHeroState(this.curHeroId);
    var clsCfg = FCL.CONFIG.CLASSES[cfg.cls];
    var stats = FCL.STATE.calcHeroStats(this.curHeroId);
    var self = this;

    document.getElementById('hd-hero-name').innerHTML = FCL.ICONS.get('cls_' + cfg.cls, 'ico-sm') + ' ' + cfg.name + (cfg.isMythic ? ' <span class="hd-mythic-pill">★ МИФИК</span>' : '');

    var need = st.unlocked
      ? (st.stars < FCL.CONFIG.MAX_STARS ? FCL.CONFIG.STAR_SHARDS[st.stars + 1] : 0)
      : (cfg.unlockShards || 10);
    var canStar = need > 0 && st.shards >= need;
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
        (need > 0
          ? '<button type="button" class="cbtn ' + (canStar ? 'cbtn-lime' : 'cbtn-purple') + ' hd-star-pill" id="btn-hd-star">' +
              FCL.ICONS.get('dna', 'ico-xs') + ' ' +
              (canStar ? (st.unlocked ? 'ПОВЫСИТЬ' : 'ПРИЗВАТЬ') : (st.shards + '/' + need)) +
            '</button>'
          : '<span class="hd-max-pill">★ MAX</span>') +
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
        '<div class="hd-lv-hex' + (stats.isResonated ? ' is-res' : '') + '" id="hd-lv-hex" title="' + (stats.isResonated ? ('Резонанс Шпиля: Ур.' + stats.effLv + ' (свой Ур.' + st.lv + ')') : '') + '"><span id="hd-lv-num">' + (st.unlocked ? stats.effLv : FCL.ICONS.get('lock', 'ico-xs')) + '</span></div>' +
        '<div class="hd-xp-bar">' +
          '<div class="hd-xp-fill" style="width:' + (st.unlocked ? Math.min(100, Math.round(((st.xp || 0) / FCL.STATE.getHeroXpNeed(st.lv)) * 100)) : Math.min(100, Math.round(((FCL.STATE.meta.seals || 0) / (cfg.unlockPoints || 40)) * 100))) + '%"></div>' +
          '<span>' + (st.unlocked ? ((stats.isResonated ? ('<b>УР.' + st.lv + ' • СИНХР.' + stats.effLv + '</b><em id="hd-atk-val">' + stats.atk + ' АТК</em>') : ('<b>УР.' + st.lv + ' • ' + (st.xp || 0) + '/' + FCL.STATE.getHeroXpNeed(st.lv) + ' XP</b><em id="hd-atk-val">' + stats.atk + ' АТК</em>'))) : ('Очки: ' + (FCL.STATE.meta.seals || 0) + '/' + (cfg.unlockPoints || 40))) + '</span>' +
        '</div>' +
        (st.unlocked
          ? '<button type="button" class="cbtn cbtn-lime hd-lv-btn' + (canLv ? ' ready' : ' need') + '" id="btn-hd-lv">' +
              '<span class="hdlv-top">+1 УР</span>' +
              '<span class="hdlv-cost">' + FCL.ICONS.get('sparks', 'ico-xs') + ' ' + lvCost + '</span>' +
            '</button>' +
            '<button type="button" class="cbtn cbtn-gold hd-lv5-btn" id="btn-hd-lv5"' + (canLv ? '' : ' disabled') + '>+5</button>'
          : (cfg.isMythic
              ? '<button type="button" class="cbtn cbtn-purple hd-lv-btn" id="btn-hd-mythic-lock" disabled><span class="hdlv-top">МИФИК</span><span class="hdlv-cost">СУНДУКИ</span></button>'
              : '<button type="button" class="cbtn ' + ((FCL.STATE.meta.seals || 0) >= (cfg.unlockPoints || 40) ? 'cbtn-cyan ready' : 'cbtn-purple') + ' hd-lv-btn" id="btn-hd-recruit">' +
                  '<span class="hdlv-top">ОТКРЫТЬ</span>' +
                  '<span class="hdlv-cost">' + FCL.ICONS.get('seals', 'ico-xs') + ' ' + (cfg.unlockPoints || 40) + '</span>' +
                '</button>')) +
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
        if (canStar) {
          var prevS2 = st.unlocked ? FCL.STATE.calcHeroStats(cfg.id) : null;
          var res = FCL.STATE.unlockOrStarUpHero(cfg.id);
          if (res) {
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
        if (FCL.STATE.recruitHeroByPoints(cfg.id)) {
          self.syncTopBar();
          self.renderHeroDetail();
          self.openHeroReveal(cfg.id, 'recruit', null);
        } else {
          FCL.AUDIO.click();
          self.showToast('Нужно ' + (cfg.unlockPoints || 40) + ' Очков Призыва — пройди бои Сюжета или Арены!', '#ff8c9e');
        }
      });
    }
    var btnLv5 = document.getElementById('btn-hd-lv5');
    if (btnLv5) {
      btnLv5.addEventListener('click', function() {
        var prevSt = FCL.STATE.calcHeroStats(cfg.id);
        var prevLv = prevSt.effLv || st.lv;
        var got = FCL.STATE.levelUpHeroMulti(cfg.id, 5);
        if (got > 0) {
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
    var skLocked = !st.unlocked || Boolean(sk.unlockStar && st.stars < sk.unlockStar);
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
      var isLk = Boolean(sObj.unlockStar && (!st.unlocked || st.stars < sObj.unlockStar));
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
      : ('<div class="hd-rel-inline"><span>' + cfg.role + '</span></div>');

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
            var descS = uSk ? ('Навык: ' + uSk.name) : (starN === 4 && evo ? ('Атака: ' + evo.s4Name) : (starN === 5 && evo ? ('Ульта: ' + evo.s5Name) : '+статы'));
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
    hephaestion:      ['«Доменное сердце пылает! Дай мне Колосса — я переплавлю его в слиток!»', '«Каждый удар делает меня больше и тяжелее. Горн проснулся!»']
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
    var hs = this._heroFxState;
    if (FCL.AUDIO) {
      FCL.AUDIO.hit(true);
      if (FCL.AUDIO.voiceBlip && cfg) {
        setTimeout(function() { if (FCL.AUDIO && FCL.AUDIO.voiceBlip) FCL.AUDIO.voiceBlip(cfg.name || cfg.id, 1); }, 85);
        setTimeout(function() { if (FCL.AUDIO && FCL.AUDIO.voiceBlip) FCL.AUDIO.voiceBlip(cfg.name || cfg.id, 3); }, 165);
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

      // 1. Subtle Elemental Floor Bounce Glow + Soft Ground Contact Shadow over the Carved Stone Dais
      var pedPulse = 0.5 + 0.5 * Math.sin(hs.t * 2.6);
      ctx.save();
      ctx.fillStyle = 'rgba(5, 3, 4, 0.54)';
      ctx.beginPath();
      ctx.ellipse(cx, footY + 1, Math.min(w * 0.24, 62), 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.34 + pedPulse * 0.14 + hs.flash * 0.32;
      ctx.drawImage(stMain, cx - w * 0.32, footY - 26, w * 0.64, 42);

      ctx.translate(cx, footY - 2);
      ctx.scale(1, 0.28);
      ctx.rotate(hs.t * 0.45);
      ctx.strokeStyle = hs.col;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.52 + pedPulse * 0.22;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w * 0.27, 86), 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(-hs.t * 0.9);
      ctx.strokeStyle = hs.col2;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([12, 10]);
      ctx.globalAlpha = 0.45 + pedPulse * 0.18;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w * 0.21, 66), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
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

        // Subtle colored rim glow behind hero
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.26 + pedPulse * 0.10 + strikeEase * 0.34;
        var auraR = Math.max(drawW, drawH) * 0.54;
        ctx.drawImage(stMain, cx - auraR, (footY - drawH * 0.50) - auraR, auraR * 2, auraR * 2);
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

        // 3. Diagonal Elemental Weapon Slash Arc + Impact Cross-Flare during Tap-Strike!
        if (hs.strikeT > 0.14) {
          var slP = Math.min(1, (hs.strikeMax - hs.strikeT) / 0.36);
          var slA = Math.sin(slP * Math.PI);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(cx + 8 * hs.slashDir, footY - drawH * 0.54);
          ctx.rotate((-0.42 + slP * 0.35) * hs.slashDir);
          ctx.scale(hs.slashDir, 1);
          ctx.globalAlpha = slA * 0.86;
          ctx.strokeStyle = hs.col;
          ctx.lineWidth = 8 * slA + 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(-14, 16, Math.min(w * 0.28, 74), -1.15, 0.58);
          ctx.stroke();
          ctx.strokeStyle = '#fff9e6';
          ctx.lineWidth = 3.2 * slA + 1;
          ctx.beginPath();
          ctx.arc(-14, 16, Math.min(w * 0.28, 74), -1.02, 0.45);
          ctx.stroke();

          // Sharp anime impact cross-star at strike apex
          var starR = 26 * slA;
          ctx.fillStyle = '#fffbe6';
          ctx.beginPath();
          ctx.moveTo(46 - starR, -12); ctx.lineTo(46 + starR, -12);
          ctx.moveTo(46, -12 - starR * 0.72); ctx.lineTo(46, -12 + starR * 0.72);
          ctx.lineWidth = 2.4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
          ctx.restore();
        }
      }

      // 3.5. Vertical Molten Anvil Strike Beam on Upgrade!
      if (hs.beamT > 0) {
        var bp = hs.beamT / Math.max(0.01, hs.beamMax || 0.44);
        var bCol = hs.beamCol || '#ffd84a';
        var bW = (24 + bp * 58);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var bg = ctx.createLinearGradient(cx - bW, 0, cx + bW, 0);
        bg.addColorStop(0, 'rgba(255,216,74,0)');
        bg.addColorStop(0.32, bCol + '99');
        bg.addColorStop(0.5, '#fffbe6');
        bg.addColorStop(0.68, bCol + '99');
        bg.addColorStop(1, 'rgba(255,216,74,0)');
        ctx.globalAlpha = Math.min(0.92, bp * 1.15);
        ctx.fillStyle = bg;
        ctx.fillRect(cx - bW, 0, bW * 2, footY + 6);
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
      if (self.curScreen !== 'hero' || !document.body.contains(cvs)) {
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

  // ===== 7. LIVING CITADEL BASE ("БАЗА" — Interactive Volcanic Citadel!) =====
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
    var bgKey = totalLv >= 12 ? 'citadel_bg_peak' : (totalLv >= 5 ? 'citadel_bg_mid' : 'citadel_bg_ruin');
    var bgUrl = (FCL.CONFIG.ASSETS[bgKey] || FCL.CONFIG.ASSETS.ui_base_citadel || FCL.CONFIG.ASSETS[crestKey]);
    stage.style.backgroundImage = 'linear-gradient(180deg, rgba(10,6,4,0.26) 0%, rgba(10,6,4,0.05) 44%, rgba(10,6,4,0.70) 100%), url(' + bgUrl + ')';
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
    stage.classList.toggle('has-drawer', Boolean(this.baseSelBld || this.baseSmeltOpen || this.baseOrderOpen));

    var pinMeta = {
      bastion: { x: 16, y: 58, ico: 'cls_steel', col: '#4ce8ff' },
      spire:   { x: 36, y: 35, ico: 'ether_eye', col: '#70e8ff' },
      forge:   { x: 62, y: 38, ico: 'anvil',     col: '#ff942e' },
      mine:    { x: 84, y: 58, ico: 'gold',      col: '#ffd84a' }
    };

    var pinsHtml = FCL.CONFIG.BASE_BUILDINGS.map(function(b) {
      var pm = pinMeta[b.id] || { x: 50, y: 45, ico: 'anvil', col: '#d9a44b' };
      var lv = m.base[b.id] || 0;
      var bpCnt = (m.baseBlueprints && m.baseBlueprints[b.id]) || 0;
      var cost = Math.round(b.baseCost * Math.pow(1.65, lv));
      var maxed = lv >= b.maxLv;
      var can = !maxed && (bpCnt > 0 || m.gold >= cost);
      var isSel = (self.baseSelBld === b.id);
      var statTxt = b.id === 'spire'
        ? ('УР. ' + lv + '/' + b.maxLv + (lv > 0 && resLv > 0 ? (' • СИНХР.' + resLv) : ''))
        : ('УР. ' + lv + '/' + b.maxLv + (lv > 0 ? (' • +' + (lv * b.bonusPerLv) + '%') : ''));
      if (!maxed && bpCnt > 0) statTxt += ' • ЧЕРТ.×' + bpCnt;
      return '<button type="button" class="base-pin is-forged-plaque pin-' + b.id + (isSel ? ' is-sel' : '') + (can ? ' can-up' : '') + (maxed ? ' is-max' : '') + ((!maxed && bpCnt > 0) ? ' has-bp' : '') + '" data-bid="' + b.id + '">' +
        '<img class="bpin-art-bg" src="assets/ui/citadel_plaque.webp" alt="" draggable="false">' +
        '<span class="bpin-inner">' +
          '<span class="bpin-ico">' + FCL.ICONS.get(pm.ico, 'ico-xs') + '</span>' +
          '<span class="bpin-txt"><b>' + b.name + '</b><em>' + statTxt + '</em></span>' +
        '</span>' +
        ((!maxed && bpCnt > 0) ? '<i class="bpin-dot is-bp-dot">★</i>' : '') +
      '</button>';
    }).join('');

    var anySmelt = FCL.CONFIG.SMELT_RECIPES.some(function(rec) {
      return (m.mats[rec.from] || 0) >= rec.fromQty && m.gold >= rec.gold;
    });

    var bottomHtml = '';
    if (this.baseSelBld) {
      var selB = FCL.CONFIG.BASE_BUILDINGS.find(function(b) { return b.id === self.baseSelBld; });
      if (selB) {
        var sLv = m.base[selB.id] || 0;
        var sBp = (m.baseBlueprints && m.baseBlueprints[selB.id]) || 0;
        var sCost = Math.round(selB.baseCost * Math.pow(1.65, sLv));
        var sMax = sLv >= selB.maxLv;
        var sCan = !sMax && (sBp > 0 || m.gold >= sCost);
        var sPm = pinMeta[selB.id] || { ico: 'anvil', col: '#ffd84a' };
        var curDesc = '';
        var nextDesc = '';
        if (selB.id === 'spire') {
          curDesc = sLv > 0
            ? ('Сейчас: Ярость <b>+' + (sLv * 6) + '%</b> • Сферы <b>+' + (sLv * 4) + '%</b> • Резонанс героев до <b>Ур.' + (sLv * 6) + '</b>' + (sLv >= 3 ? ' • Резонанс сетов ×1.25' : '') + (sLv >= 5 ? ' • Старт-Сфера ✓' : ''))
            : 'Не построено: улучши до Ур.1, чтобы открыть Резонанс уровней героев и бонус к Ярости Дуэта!';
          if (!sMax) {
            var nLv = sLv + 1;
            nextDesc = 'Ур.' + nLv + ' даст: Ярость +' + (nLv * 6) + '%, Сферы +' + (nLv * 4) + '%, Резонанс героев до Ур.' + (nLv * 6) + (nLv === 3 ? ' + Резонанс сетов ×1.25!' : (nLv === 5 ? ' + Сфера Бури на старте боя!' : ''));
          }
        } else {
          curDesc = selB.desc + ' • Сейчас: <b>+' + (sLv * selB.bonusPerLv) + '%</b>';
          if (!sMax) nextDesc = 'Следующий уровень (' + (sLv + 1) + '/' + selB.maxLv + '): суммарно <b>+' + ((sLv + 1) * selB.bonusPerLv) + '%</b>';
        }
        bottomHtml =
          '<div class="base-drawer" id="base-bld-drawer">' +
            '<div class="bdr-ico" style="border-color:' + sPm.col + '">' + FCL.ICONS.get(sPm.ico, 'ico-md') + '</div>' +
            '<div class="bdr-info">' +
              '<div class="bdr-head"><b>' + selB.name + '</b><span class="bb-lv">УР. ' + sLv + '/' + selB.maxLv + '</span></div>' +
              '<div class="bdr-desc">' + curDesc + '</div>' +
              (nextDesc ? ('<div class="bdr-next">' + nextDesc + '</div>') : '<div class="bdr-next">Максимальный уровень здания достигнут!</div>') +
            '</div>' +
            '<div class="bdr-acts">' +
              '<button type="button" class="cbtn ' + (sBp > 0 && !sMax ? 'cbtn-lime' : 'cbtn-gold') + ' bdr-up-btn" id="btn-base-upg-sel"' + (sCan ? '' : ' disabled') + '>' + (sMax ? 'MAX' : (sBp > 0 ? ('ЧЕРТЁЖ ×' + sBp + ' • БЕСПЛАТНО!') : ('УЛУЧШИТЬ • ' + FCL.ICONS.get('gold', 'ico-xs') + ' ' + sCost))) + '</button>' +
              '<button type="button" class="cm-close bdr-close" id="btn-base-drawer-x">✕</button>' +
            '</div>' +
          '</div>';
      }
    } else if (this.baseSmeltOpen) {
      var matsCfg = (FCL.CONFIG && FCL.CONFIG.MATERIALS) || {};
      var smBtns = FCL.CONFIG.SMELT_RECIPES.map(function(rec) {
        var have = m.mats[rec.from] || 0;
        var canS = have >= rec.fromQty && m.gold >= rec.gold;
        var fromM = matsCfg[rec.from] || { name: rec.from, col: '#d8c4a8' };
        var toM = matsCfg[rec.to] || { name: rec.to, col: '#ffe08a' };
        var isJustSmelted = (self._lastSmeltId === rec.id);
        return '<button type="button" class="smelt-btn is-forged-crucible' + (canS ? ' ok' : '') + (isJustSmelted ? ' is-smelt-flash' : '') + '" data-smid="' + rec.id + '"' + (canS ? '' : ' disabled') + '>' +
          '<img class="smb-art-bg" src="assets/ui/crucible_slot_frame.webp" alt="" draggable="false">' +
          '<div class="smb-inner">' +
            '<div class="smb-title" style="color:' + (toM.col || '#ffe08a') + '">' + (rec.name || toM.name) + '</div>' +
            '<div class="smb-recipe-row">' +
              '<div class="smb-mat">' +
                FCL.ICONS.get(rec.from, 'ico-sm') +
                '<span class="smb-mat-nm">' + fromM.name + '</span>' +
                '<b class="smb-qty' + (have >= rec.fromQty ? ' is-ok' : ' is-low') + '">' + have + '/' + rec.fromQty + '</b>' +
              '</div>' +
              '<span class="smb-arrow">➔</span>' +
              '<div class="smb-mat is-out">' +
                FCL.ICONS.get(rec.to, 'ico-sm') +
                '<span class="smb-mat-nm" style="color:' + (toM.col || '#ffe294') + '">' + toM.name + '</span>' +
                '<b class="smb-qty is-out-qty">×' + rec.toQty + '</b>' +
              '</div>' +
            '</div>' +
            '<div class="smb-cost-bar">' +
              '<span class="smb-cost-tag">' + FCL.ICONS.get('gold', 'ico-xs') + ' ' + rec.gold + '</span>' +
              '<span class="smb-act-lbl">' + (canS ? 'ПЕРЕПЛАВИТЬ' : 'МАЛО РЕСУРСОВ') + '</span>' +
            '</div>' +
          '</div>' +
        '</button>';
      }).join('');
      self._lastSmeltId = null;
      bottomHtml =
        '<div class="base-drawer is-smelt is-forged-smelt" id="base-smelt-drawer">' +
          '<div class="bdr-smelt-body">' +
            '<div class="smelt-head">' + FCL.ICONS.get('ember', 'ico-xs') + ' ТИГЕЛЬ ПЕРЕПЛАВКИ • КОВКА РЕДКИХ МАТЕРИАЛОВ</div>' +
            '<div class="smelt-grid" id="smelt-grid">' + smBtns + '</div>' +
          '</div>' +
          '<button type="button" class="cm-close bdr-close" id="btn-base-drawer-x">✕</button>' +
        '</div>';
    } else if (this.baseOrderOpen) {
      var curOrd = FCL.STATE.getActiveOrder ? FCL.STATE.getActiveOrder() : null;
      var ordCards = (FCL.CONFIG.EMPIRE_ORDERS || []).map(function(ord) {
        var isOn = curOrd && curOrd.id === ord.id;
        var embSrc = (ord.emblem && FCL.CONFIG.ASSETS[ord.emblem]) ? FCL.CONFIG.ASSETS[ord.emblem] : '';
        return '<button type="button" class="ord-card' + (isOn ? ' is-on' : '') + '" data-ordid="' + ord.id + '" style="border-color:' + (isOn ? ord.col : '#7d5d32') + '">' +
          '<div class="ord-top">' +
            '<span class="ord-ico" style="border-color:' + ord.col + '">' +
              (embSrc ? '<img class="ord-emblem-img" src="' + embSrc + '" alt="">' : FCL.ICONS.get(ord.ico, 'ico-xs')) +
            '</span>' +
            '<div class="ord-name-col"><b style="color:' + ord.col + '">' + ord.name + '</b><em>Удача +' + (ord.luckBonus || 4) + '</em></div>' +
            (isOn ? '<em class="ord-on-tag">АКТИВЕН</em>' : '') +
          '</div>' +
          '<div class="ord-rule">• ' + ord.rule1 + '</div>' +
          '<div class="ord-rule">• ' + ord.rule2 + '</div>' +
        '</button>';
      }).join('');
      bottomHtml =
        '<div class="base-drawer is-order" id="base-order-drawer">' +
          '<div class="bdr-smelt-body">' +
            '<div class="smelt-head">' + FCL.ICONS.get('crown', 'ico-xs') + ' ОРДЕНА ИМПЕРИИ (ВЫБЕРИ ДОКТРИНУ БОЯ — СМЕНА БЕСПЛАТНА)</div>' +
            '<div class="ord-grid">' + ordCards + '</div>' +
          '</div>' +
          '<button type="button" class="cm-close bdr-close" id="btn-base-drawer-x">✕</button>' +
        '</div>';
    } else {
      var tribWins = m.tribute.wins || 0;
      var tribGold = m.tribute.gold || 0;
      var tribSparks = m.tribute.sparks || 0;
      var tribStatus = tribWins >= 8 ? 'ПОЛОН — ЗАБЕРИ!' : (tribGold > 0 ? 'Можно забрать сейчас' : 'Побеждай в боях');
      var curOrd0 = FCL.STATE.getActiveOrder ? FCL.STATE.getActiveOrder() : null;
      var ordLbl = curOrd0 ? ('ОРДЕН: ' + curOrd0.short) : 'ОРДЕН ИМПЕРИИ';
      var ordIco = curOrd0 ? curOrd0.ico : 'crown';
      var ordCol = curOrd0 ? curOrd0.col : '#ffd84a';
      bottomHtml =
        '<div class="base-bottom-dock">' +
          '<div class="base-dock-left">' +
            '<button type="button" class="cbtn base-forged-btn base-order-btn" id="btn-base-order-open">' +
              '<i class="bf-gem" style="background:' + ordCol + '"></i>' + FCL.ICONS.get(ordIco, 'ico-xs') + ' <span>' + ordLbl + '</span>' +
            '</button>' +
            '<button type="button" class="cbtn base-packs-btn is-art-gold-cta" id="btn-base-packs-open">' +
              '<img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false">' +
              '<span class="cta-art-inner">' + FCL.ICONS.get('star', 'ico-xs') + ' <b>ПАКИ</b></span>' +
            '</button>' +
            '<button type="button" class="cbtn base-forged-btn base-cards-btn" id="btn-base-cards-open">' +
              FCL.ICONS.get('art_compass', 'ico-xs') + ' <span>КОЛОДА</span>' +
            '</button>' +
            '<button type="button" class="cbtn base-forged-btn base-smelt-open-btn' + (anySmelt ? ' has-ready' : '') + '" id="btn-base-smelt-open">' +
              FCL.ICONS.get('ember', 'ico-xs') + ' <span>ТИГЕЛЬ</span>' + (anySmelt ? '<i class="bpin-dot">!</i>' : '') +
            '</button>' +
          '</div>' +
          '<div class="base-tribute-box is-forged-tribute' + (tribGold > 0 ? ' is-ready' : ' is-empty') + '">' +
            '<div class="bt-info">' +
              '<div class="bt-t">СУНДУК ДАНИ (' + tribWins + '/8) • <span>' + tribStatus + '</span></div>' +
              '<div class="bt-v">' +
                '<span class="rew-chip gold">' + FCL.ICONS.get('gold', 'ico-xs') + ' ' + tribGold + '</span>' +
                '<span class="rew-chip green">' + FCL.ICONS.get('sparks', 'ico-xs') + ' ' + tribSparks + '</span>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="cbtn is-art-gold-cta base-claim-btn" id="btn-base-claim"' + (tribGold > 0 ? '' : ' disabled') + '>' +
              '<img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false">' +
              '<span class="cta-art-inner"><b>ЗАБРАТЬ</b></span>' +
            '</button>' +
          '</div>' +
        '</div>';
    }

    var trophyBon = FCL.STATE.getCitadelTrophyBonuses ? FCL.STATE.getCitadelTrophyBonuses() : { count: 0, unlocked: {} };
    var trophyList = (FCL.CONFIG && FCL.CONFIG.CITADEL_BOSS_TROPHIES) || [];
    var trophyRackHtml = trophyList.length ? (
      '<div class="base-trophy-rack is-gothic-rack" id="base-trophy-rack">' +
        '<div class="btr-head-tag">ТРОФЕИ КОЛОССОВ <b>' + trophyBon.count + '/' + trophyList.length + '</b></div>' +
        '<div class="btr-arch-stage">' +
          '<img class="btr-rack-art" src="assets/ui/trophy_rack_frame.webp" alt="" draggable="false">' +
          '<div class="btr-niches-grid">' +
            trophyList.map(function(tr) {
              var isOn = Boolean(trophyBon.unlocked[tr.id]);
              var imgSrc = (FCL.CONFIG.ASSETS && FCL.CONFIG.ASSETS[tr.id]) || '';
              return '<button type="button" class="btr-slot' + (isOn ? ' is-on' : ' is-lock') + '" data-trid="' + tr.id + '" title="' + (isOn ? (tr.name + ' • ' + tr.bonusTxt) : tr.hint) + '">' +
                (imgSrc ? '<img src="' + imgSrc + '" alt="">' : '') +
                (isOn ? '<i class="btr-dot" style="background:' + tr.col + '"></i>' : '') +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>'
    ) : '';

    stage.innerHTML =
      '<canvas class="base-fx-canvas" id="base-fx-canvas"></canvas>' +
      '<div class="base-top-hud">' +
        '<div class="base-title-badge">' +
          '<img class="base-crest-thumb" src="' + FCL.CONFIG.ASSETS[crestKey] + '" alt="">' +
          '<span>' + stageName + ' • УР. ' + totalLv + '/' + maxTotalLv + '</span>' +
        '</div>' +
        (resLv > 0 ? ('<div class="base-res-pill is-forged-top" title="Резонанс Шпиля поднимает слабых героев до Ур.' + resLv + ' (предел: Ур.' + ((m.base.spire || 1) * 6) + ')">' + FCL.ICONS.get('ether_eye', 'ico-xs') + ' <span>СИНХР. УР.' + resLv + ' <em>(до ' + ((m.base.spire || 1) * 6) + ')</em></span></div>') : '<div class="base-hint-pill is-forged-top">Выбери здание Цитадели для возведения</div>') +
        (choicePerk ? ('<button type="button" class="base-choice-pill is-' + choicePerk.id + '" id="btn-base-choice-perk" title="' + choicePerk.short + '">' + FCL.ICONS.get(choicePerk.id === 'forgive' ? 'ember' : 'anvil', 'ico-xs') + ' <span>' + choicePerk.name.toUpperCase() + '</span></button>') : '') +
        '<button type="button" class="cbtn cbtn-gold base-dps-btn" id="btn-base-dummy" title="Тест отряда, пресетов и стихийных реакций на 10 ходов">' + FCL.ICONS.get('swords', 'ico-xs') + ' ПОЛИГОН DPS' + ((m.bestDummyDmg || 0) > 0 ? (' • ' + (m.bestDummyDmg >= 1000 ? (m.bestDummyDmg / 1000).toFixed(1) + 'K' : m.bestDummyDmg)) : '') + '</button>' +
      '</div>' +
      trophyRackHtml +
      pinsHtml +
      bottomHtml;

    var cpBtn = document.getElementById('btn-base-choice-perk');
    if (cpBtn && choicePerk) {
      cpBtn.addEventListener('click', function() {
        FCL.AUDIO.click();
        if (self.showToast) self.showToast(choicePerk.name + ': ' + choicePerk.short, choicePerk.col);
      });
    }
        var dpsBtn = document.getElementById('btn-base-dummy');
    if (dpsBtn) {
      dpsBtn.addEventListener('click', function() {
        FCL.AUDIO.click();
        self.openSquadPicker({
          mode: 'dummy',
          title: 'ПОЛИГОН ГОРНА • ТЕСТ DPS (10 ХОДОВ)',
          bg: 'bg_prime',
          scale: 1.0,
          raidTurns: 10,
          waves: [['dummy']],
          rewardGold: 0,
          rewardSparks: 50,
          rewardSeals: 0,
          rewardMats: []
        });
      });
    }
    var trBtns = stage.querySelectorAll('.btr-slot');
    for (var ti = 0; ti < trBtns.length; ti++) {
      (function(tbtn) {
        tbtn.addEventListener('click', function() {
          var tid = tbtn.getAttribute('data-trid');
          var trObj = (FCL.CONFIG.CITADEL_BOSS_TROPHIES || []).find(function(x) { return x.id === tid; });
          if (!trObj) return;
          FCL.AUDIO.click();
          var isOn = Boolean(trophyBon.unlocked[trObj.id]);
          if (self.showToast) {
            self.showToast(isOn ? ('ТРОФЕЙ • ' + trObj.name + ' (' + trObj.bossName + '): ' + trObj.bonusTxt) : ('ЗАКРЫТО: ' + trObj.hint + ' → ' + trObj.bonusTxt), isOn ? trObj.col : '#d8c4a8');
          }
        });
      })(trBtns[ti]);
    }

        var pinBtns = stage.querySelectorAll('.base-pin');
    for (var pi = 0; pi < pinBtns.length; pi++) {
      (function(btn) {
        btn.addEventListener('click', function() {
          var bid = btn.getAttribute('data-bid');
          FCL.AUDIO.click();
          self.baseSmeltOpen = false;
          self.baseOrderOpen = false;
          self.baseSelBld = (self.baseSelBld === bid) ? null : bid;
          self.renderBase();
        });
      })(pinBtns[pi]);
    }

    var btnX = document.getElementById('btn-base-drawer-x');
    if (btnX) {
      btnX.addEventListener('click', function() {
        FCL.AUDIO.click();
        self.baseSelBld = null;
        self.baseSmeltOpen = false;
        self.baseOrderOpen = false;
        self.renderBase();
      });
    }

    var btnOrdOpen = document.getElementById('btn-base-order-open');
    if (btnOrdOpen) {
      btnOrdOpen.addEventListener('click', function() {
        FCL.AUDIO.click();
        self.baseSelBld = null;
        self.baseSmeltOpen = false;
        self.baseOrderOpen = true;
        self.renderBase();
      });
    }

    var btnCardsOpen = document.getElementById('btn-base-cards-open');
    if (btnCardsOpen) {
      btnCardsOpen.addEventListener('click', function() {
        FCL.AUDIO.click();
        self.openCardsModal();
      });
    }

    var ordBtnEls = stage.querySelectorAll('[data-ordid]');
    for (var oi = 0; oi < ordBtnEls.length; oi++) {
      (function(ob) {
        ob.addEventListener('click', function() {
          var oid = ob.getAttribute('data-ordid');
          var picked = FCL.STATE.setActiveOrder ? FCL.STATE.setActiveOrder(oid) : null;
          if (picked) {
            if (FCL.AUDIO.resonance) FCL.AUDIO.resonance(0); else FCL.AUDIO.upgrade();
            self.showToast('Принята доктрина: ' + picked.name + '!', picked.col);
            self.renderBase();
          }
        });
      })(ordBtnEls[oi]);
    }

    var btnUpgSel = document.getElementById('btn-base-upg-sel');
    if (btnUpgSel && this.baseSelBld) {
      btnUpgSel.addEventListener('click', function() {
        var bid = self.baseSelBld;
        var bCfg = FCL.CONFIG.BASE_BUILDINGS.find(function(x) { return x.id === bid; });
        var prevLv = m.base[bid] || 0;
        if (FCL.STATE.upgradeBaseBuilding(bid)) {
          var newLv = prevLv + 1;
          var posMap = { bastion: { x: 0.18, y: 0.55, col: '#4ce8ff' }, spire: { x: 0.36, y: 0.30, col: '#70e8ff' }, forge: { x: 0.66, y: 0.45, col: '#ff942e' }, mine: { x: 0.83, y: 0.53, col: '#ffd84a' } };
          var bpPos = posMap[bid] || { x: 0.50, y: 0.45, col: '#ffd84a' };
          var statLine = bid === 'spire' ? ('РЕЗОНАНС УСИЛЕН!') : ('+' + (newLv * (bCfg ? bCfg.bonusPerLv : 8)) + '% БОНУС ОТРЯДУ');
          self._pendingBaseBlast = {
            bid: bid, lv: newLv, name: (bCfg ? bCfg.name.toUpperCase() : 'ЗДАНИЕ'),
            statLine: statLine, x: bpPos.x, y: bpPos.y, col: bpPos.col
          };
          if (bid === 'spire' && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);
          if (FCL.AUDIO && FCL.AUDIO.forgeChime) FCL.AUDIO.forgeChime(4); else FCL.AUDIO.upgrade();
          self.syncTopBar();
          self.renderBase();
        }
      });
    }

    var btnPkOpen = document.getElementById('btn-base-packs-open');
    if (btnPkOpen) {
      btnPkOpen.addEventListener('click', function() {
        FCL.AUDIO.click();
        self.openPackModal(null, function() { self.renderBase(); });
      });
    }

    var btnSmOpen = document.getElementById('btn-base-smelt-open');
    if (btnSmOpen) {
      btnSmOpen.addEventListener('click', function() {
        FCL.AUDIO.click();
        self.baseSelBld = null;
        self.baseSmeltOpen = true;
        self.renderBase();
      });
    }

    var smBtnEls = stage.querySelectorAll('[data-smid]');
    for (var si = 0; si < smBtnEls.length; si++) {
      (function(sb) {
        sb.addEventListener('click', function() {
          var rid = sb.getAttribute('data-smid');
          var rec = FCL.STATE.smeltMaterial(rid);
          if (rec) {
            var mTo = FCL.CONFIG.MATERIALS[rec.to];
            self._lastSmeltId = rid;
            FCL.AUDIO.forge();
            self.showToast('Выковано: ' + (mTo ? mTo.name : rec.to) + '!', '#ffe066');
            self.syncTopBar();
            self.renderBase();
          }
        });
      })(smBtnEls[si]);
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

  _baseFxRaf: null,

  stopBaseFx() {
    if (this._baseFxRaf) {
      cancelAnimationFrame(this._baseFxRaf);
      this._baseFxRaf = null;
    }
  },

  // Phase 4 (v11.4): Living Citadel Ambient Canvas (Lava Sparks, Spire Resonance Rings, Bastion Torches, Treasury Glints)
  startBaseFx(meta) {
    this.stopBaseFx();
    var cvs = document.getElementById('base-fx-canvas');
    if (!cvs) return;
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    var self = this;
    var spireLv = (meta && meta.base && meta.base.spire) || 0;
    var forgeLv = (meta && meta.base && meta.base.forge) || 0;
    var mineLv  = (meta && meta.base && meta.base.mine) || 0;

    var sparks = [];
    for (var i = 0; i < 32; i++) {
      var fromForge = i < 16;
      sparks.push({
        x: fromForge ? (0.56 + Math.random() * 0.14) : Math.random(),
        y: fromForge ? (0.30 + Math.random() * 0.25) : Math.random(),
        vx: (Math.random() - 0.5) * 0.014,
        vy: -(0.025 + Math.random() * 0.048),
        sz: 1.4 + Math.random() * 2.4,
        a: 0.35 + Math.random() * 0.55,
        kind: fromForge ? 'forge' : (i < 24 ? 'spire' : 'gold'),
        ph: Math.random() * 6.28
      });
    }

    var blasts = [];
    var bSparks = [];
    var bFloats = [];
    if (this._pendingBaseBlast) {
      var pb = this._pendingBaseBlast;
      this._pendingBaseBlast = null;
      blasts.push({ x: pb.x, y: pb.y, col: pb.col || '#ffd84a', life: 0.72, max: 0.72 });
      for (var bi = 0; bi < 30; bi++) {
        var bang = (Math.PI * 2 * bi) / 30 + (Math.random() - 0.5) * 0.25;
        var bspd = 65 + Math.random() * 145;
        bSparks.push({
          x: pb.x, y: pb.y,
          vx: Math.cos(bang) * bspd,
          vy: Math.sin(bang) * bspd - 75,
          r: 2.0 + Math.random() * 2.8,
          life: 0.55 + Math.random() * 0.42,
          max: 0.97,
          col: (bi % 3 === 0) ? '#fff7d6' : (pb.col || '#ffd84a')
        });
      }
      bFloats.push({ txt: '▲ ' + pb.name + ' • УР. ' + pb.lv + '!', col: '#ffe266', big: true, x: pb.x, y: Math.max(0.24, pb.y - 0.08), vy: -30, life: 1.55, max: 1.55 });
      bFloats.push({ txt: pb.statLine, col: '#6effa4', big: false, x: pb.x, y: Math.max(0.31, pb.y - 0.01), vy: -26, life: 1.65, max: 1.65 });
      var mapStage = document.getElementById('base-map-stage');
      if (mapStage) {
        mapStage.classList.remove('citadel-forge-shake');
        void mapStage.offsetWidth;
        mapStage.classList.add('citadel-forge-shake');
      }
    }

    var tAcc = 0;
    var last = performance.now();
    function drawBaseFrame(dt) {
      tAcc += dt;
      var t = tAcc;
      var rect = cvs.getBoundingClientRect();
      var w = Math.max(240, Math.round(rect.width));
      var h = Math.max(160, Math.round(rect.height));
      if (cvs.width !== w || cvs.height !== h) {
        cvs.width = w;
        cvs.height = h;
      }
      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 1. Resonance Spire pulsing cyan rings
      var sx = w * 0.385, sy = h * 0.25;
      var spPulse = 0.55 + Math.sin(t * 2.8) * 0.30;
      var spR = (18 + spireLv * 4) + Math.sin(t * 2.2) * 5;
      var gSp = ctx.createRadialGradient(sx, sy, 2, sx, sy, spR * 2.2);
      gSp.addColorStop(0, 'rgba(120, 245, 255, ' + (0.42 * spPulse).toFixed(3) + ')');
      gSp.addColorStop(0.5, 'rgba(56, 200, 255, ' + (0.18 * spPulse).toFixed(3) + ')');
      gSp.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gSp;
      ctx.beginPath(); ctx.arc(sx, sy, spR * 2.2, 0, Math.PI * 2); ctx.fill();
      var ringP = (t * 0.65) % 1;
      ctx.strokeStyle = 'rgba(116, 244, 255, ' + ((1 - ringP) * (0.35 + spireLv * 0.08)).toFixed(3) + ')';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(sx, sy + 6, 14 + ringP * 44, 6 + ringP * 16, 0, 0, Math.PI * 2); ctx.stroke();

      // 2. Great Forge flickering lava-foundry heat halo
      var fx = w * 0.64, fy = h * 0.33;
      var fFlick = 0.65 + Math.sin(t * 6.8) * 0.20 + Math.sin(t * 11.3) * 0.12;
      var fRad = 48 + forgeLv * 6;
      var gFg = ctx.createRadialGradient(fx, fy, 4, fx, fy, fRad);
      gFg.addColorStop(0, 'rgba(255, 178, 56, ' + (0.36 * fFlick).toFixed(3) + ')');
      gFg.addColorStop(0.55, 'rgba(255, 88, 22, ' + (0.18 * fFlick).toFixed(3) + ')');
      gFg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gFg;
      ctx.beginPath(); ctx.arc(fx, fy, fRad, 0, Math.PI * 2); ctx.fill();

      // 3. Bastion blue-flame torch aura
      var bx = w * 0.15, by = h * 0.56;
      var bFlick = 0.65 + Math.sin(t * 5.2 + 1.1) * 0.25;
      var gBs = ctx.createRadialGradient(bx, by, 2, bx, by, 42);
      gBs.addColorStop(0, 'rgba(92, 224, 255, ' + (0.28 * bFlick).toFixed(3) + ')');
      gBs.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gBs;
      ctx.beginPath(); ctx.arc(bx, by, 42, 0, Math.PI * 2); ctx.fill();

      // 4. Treasury royal-gold vault shimmer
      var mx = w * 0.85, my = h * 0.52;
      var mPulse = 0.55 + Math.sin(t * 3.4 + 2.0) * 0.30;
      var gMn = ctx.createRadialGradient(mx, my, 2, mx, my, 40 + mineLv * 4);
      gMn.addColorStop(0, 'rgba(255, 224, 96, ' + (0.30 * mPulse).toFixed(3) + ')');
      gMn.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gMn;
      ctx.beginPath(); ctx.arc(mx, my, 40 + mineLv * 4, 0, Math.PI * 2); ctx.fill();

      // 5. Floating live citadel embers, spire motes & treasury sparkles
      for (var k = 0; k < sparks.length; k++) {
        var sp = sparks[k];
        sp.ph += dt * 3.0;
        sp.x += (sp.vx + Math.sin(sp.ph) * 0.008) * dt;
        sp.y += sp.vy * dt;
        if (sp.y < -0.04 || sp.x < -0.04 || sp.x > 1.04) {
          if (sp.kind === 'forge') {
            sp.x = 0.56 + Math.random() * 0.16; sp.y = 0.42 + Math.random() * 0.14;
          } else if (sp.kind === 'spire') {
            sp.x = 0.30 + Math.random() * 0.11; sp.y = 0.34 + Math.random() * 0.10;
          } else {
            sp.x = Math.random(); sp.y = 0.96;
          }
        }
        ctx.globalAlpha = sp.a * (0.60 + Math.sin(sp.ph * 1.4) * 0.40);
        ctx.fillStyle = sp.kind === 'spire' ? '#88f4ff' : (sp.kind === 'gold' ? '#ffe878' : '#ff8c26');
        ctx.beginPath();
        ctx.arc(sp.x * w, sp.y * h, sp.sz, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. v16.18 Step 7: Blazing Building Upgrade Fire Pillar, Shockwave Rings & Sparks!
      for (var blI = blasts.length - 1; blI >= 0; blI--) {
        var bl = blasts[blI];
        bl.life -= dt;
        if (bl.life <= 0) { blasts.splice(blI, 1); continue; }
        var bp = 1 - bl.life / bl.max;
        var bFade = bl.life / bl.max;
        var bx0 = bl.x * w, by0 = bl.y * h;
        var pilW = (18 + bFade * 46);
        var pg = ctx.createLinearGradient(bx0 - pilW, 0, bx0 + pilW, 0);
        pg.addColorStop(0, 'rgba(255,180,48,0)');
        pg.addColorStop(0.32, bl.col + 'aa');
        pg.addColorStop(0.5, '#fffbe6');
        pg.addColorStop(0.68, bl.col + 'aa');
        pg.addColorStop(1, 'rgba(255,180,48,0)');
        ctx.globalAlpha = Math.min(0.95, bFade * 1.25);
        ctx.fillStyle = pg;
        ctx.fillRect(bx0 - pilW, 0, pilW * 2, by0 + 18);

        // Two expanding shockwave rings
        ctx.strokeStyle = bl.col;
        ctx.lineWidth = 4.2 * bFade + 1.2;
        ctx.globalAlpha = bFade * 0.90;
        ctx.beginPath(); ctx.arc(bx0, by0, 14 + bp * 118, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fff9d6';
        ctx.lineWidth = 2.2 * bFade + 0.8;
        ctx.globalAlpha = bFade * 0.72;
        ctx.beginPath(); ctx.arc(bx0, by0, 8 + bp * 76, 0, Math.PI * 2); ctx.stroke();
      }
      for (var bsI = bSparks.length - 1; bsI >= 0; bsI--) {
        var bs = bSparks[bsI];
        bs.life -= dt;
        if (bs.life <= 0) { bSparks.splice(bsI, 1); continue; }
        bs.x += (bs.vx * dt) / w;
        bs.y += (bs.vy * dt) / h;
        bs.vy += 260 * dt;
        var bsa = Math.max(0, bs.life / bs.max);
        ctx.globalAlpha = bsa * 0.95;
        ctx.fillStyle = bs.col;
        ctx.beginPath(); ctx.arc(bs.x * w, bs.y * h, bs.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 7. Crisp Floating Citadel Building Upgrade Text!
      if (bFloats.length) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var bfI = bFloats.length - 1; bfI >= 0; bfI--) {
          var bf = bFloats[bfI];
          bf.life -= dt;
          if (bf.life <= 0) { bFloats.splice(bfI, 1); continue; }
          bf.y += (bf.vy * dt) / h;
          bf.vy *= Math.pow(0.32, dt);
          var bfp = 1 - bf.life / bf.max;
          var bfa = bfp < 0.12 ? (bfp / 0.12) : (bf.life < 0.30 ? (bf.life / 0.30) : 1);
          var fxP = Math.max(115, Math.min(w - 115, bf.x * w));
          var fyP = Math.max(54, bf.y * h);
          ctx.globalAlpha = Math.max(0, Math.min(1, bfa));
          ctx.font = bf.big ? 'italic 900 15px "FCSerif", Georgia, serif' : '900 12.5px "FCNarrow", sans-serif';
          ctx.lineWidth = bf.big ? 4.8 : 3.8;
          ctx.strokeStyle = '#090403';
          ctx.strokeText(bf.txt, fxP, fyP);
          ctx.fillStyle = bf.col;
          ctx.fillText(bf.txt, fxP, fyP);
        }
        ctx.restore();
      }
    }

    this._stepBaseFx = drawBaseFrame;
    drawBaseFrame(0.016);

    function tick(now) {
      if (self.curScreen !== 'base' || !document.body.contains(cvs)) {
        self._baseFxRaf = null;
        return;
      }
      var dt = Math.min(0.05, Math.max(0.005, (now - last) / 1000));
      last = now;
      if (!document.hidden && !document.querySelector('.comic-modal.open')) {
        drawBaseFrame(dt);
      }
      self._baseFxRaf = requestAnimationFrame(tick);
    }
    this._baseFxRaf = requestAnimationFrame(tick);
  },

  // ===== 8. FORGE SHOP ("КУЗНЯ" — Metallic Comic Cards + Hit/Sale Ribbons!) =====
  renderShop() {
    var root = document.getElementById('shop-grid');
    if (!root) return;
    var prevScroll = root.scrollTop || 0;
    var offers = FCL.STATE.getShopOffers();
    var m = FCL.STATE.meta;
    var self = this;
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

    var lrShop = FCL.STATE.getLuckRates ? FCL.STATE.getLuckRates() : { luck: 10, legPct: 10 };
    var deckCard = document.createElement('div');
    deckCard.className = 'shop-card comic-shop-v3 shop-gold shop-art-v4 is-shop-flagship';
    deckCard.innerHTML =
      '<span class="sh-ribbon">УДАЧА ' + lrShop.luck + '</span>' +
      '<div class="sh-inner">' +
        '<div class="sh-art-stage" style="background-image:linear-gradient(180deg, rgba(16,9,6,0.18), rgba(14,8,6,0.88)), url(' + FCL.CONFIG.ASSETS.ui_cards_bg + ')">' +
          '<img class="sh-art-item" src="' + FCL.CONFIG.ASSETS.ui_card_art_compass + '" alt="">' +
          '<span class="sh-art-tag" style="color:#ffd84a">ЛЕГЕНДА ' + lrShop.legPct + '%</span>' +
        '</div>' +
        '<div class="sh-v4-meta">' +
          '<div class="sh-title">Колода Карт Горна</div>' +
          '<div class="sh-sub">Ковка карт Героев, Усилений, Снаряжения и Клейм</div>' +
        '</div>' +
        '<button type="button" class="cbtn is-art-gold-cta sh-buy-btn sh-art-cta"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">ОТКРЫТЬ КОЛОДУ</span></button>' +
      '</div>';
    deckCard.querySelector('button').addEventListener('click', function() {
      FCL.AUDIO.click();
      self.openCardsModal(function() { self.renderShop(); });
    });
    frag.appendChild(deckCard);

    var impPackCard = document.createElement('div');
    impPackCard.className = 'shop-card comic-shop-v3 shop-gold shop-art-v4 is-shop-flagship';
    impPackCard.innerHTML =
      '<span class="sh-ribbon">ХИТ ИМПЕРИИ</span>' +
      '<div class="sh-inner">' +
        '<div class="sh-art-stage" style="background-image:linear-gradient(180deg, rgba(14,8,5,0.12), rgba(14,8,5,0.72)), url(' + FCL.CONFIG.ASSETS.ui_pack_vault + ')">' +
          '<span class="sh-art-tag" style="color:#f4b8ff">' + FCL.ICONS.get('star_essence', 'ico-xs') + ' ' + (m.starEssence || 0) + ' • ×5 ДАЁТ +1</span>' +
        '</div>' +
        '<div class="sh-v4-meta">' +
          '<div class="sh-title">Имперский Пак Горна</div>' +
          '<div class="sh-sub">Герои, Чертежи, Колода и ★ Звёздная Эссенция</div>' +
        '</div>' +
        '<button type="button" class="cbtn is-art-gold-cta sh-buy-btn sh-art-cta"><img class="cta-art-bg" src="assets/ui/forged_btn_gold.webp" alt="" draggable="false"><span class="cta-art-inner">ОТКРЫТЬ ПАКИ</span></button>' +
      '</div>';
    impPackCard.querySelector('button').addEventListener('click', function() {
      FCL.AUDIO.click();
      self.openPackModal(null, function() { self.renderShop(); });
    });
    frag.appendChild(impPackCard);

    var matArtMap = {
      ingot: 'ui_card_art_cryo_anvil',
      coal: 'ui_card_art_ember_heart',
      ember: 'ui_card_art_ember_heart',
      rune: 'ui_card_art_eclipse_eye',
      core: 'ui_card_art_hammer',
      frost: 'ui_card_art_aegis_shield',
      cryo: 'ui_card_art_aegis_shield',
      essence: 'ui_card_art_void_crystal',
      void: 'ui_card_art_void_crystal',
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
      var bgRes = of.sparks ? (FCL.CONFIG.ASSETS.ui_cards_bg || 'assets/ui/css_bg_shop.webp') : 'assets/ui/css_bg_relic_workshop.webp';
      var artBg = hCfg
        ? FCL.ICONS.posterBgUri(of.cur === 'seals' ? '#4ce8ff' : '#ff9824', '#1d100a', '#ffd84a')
        : ('linear-gradient(180deg, rgba(16,9,6,0.22), rgba(12,7,5,0.88)), url(' + bgRes + ')');
      var matArtSrc = FCL.CONFIG.ASSETS[matArtMap[svgKey] || 'ui_card_art_hammer'];
      var card = document.createElement('div');
      card.className = 'shop-card comic-shop-v3 shop-art-v4 ' + tierCls + (bought ? ' bought' : '');
      card.setAttribute('data-shop-oid', of.id);
      card.innerHTML =
        '<span class="sh-ribbon">' + ribbonTxt + '</span>' +
        '<div class="sh-inner">' +
          '<div class="sh-art-stage" style="background-image:' + artBg + '">' +
            (hCfg
              ? ('<img class="sh-art-hero" src="' + FCL.CONFIG.ASSETS[hCfg.asset] + '" alt="">' +
                 '<span class="sh-art-cls">' + FCL.ICONS.get('cls_' + hCfg.cls, 'ico-xs') + '</span>')
              : ('<img class="sh-art-item" src="' + matArtSrc + '" alt="">')) +
          '</div>' +
          '<div class="sh-v4-meta">' +
            '<div class="sh-title">' + of.title + '</div>' +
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
        if (of.heroId) m.heroes[of.heroId].shards += of.qty;
        if (of.sparks) m.sparks += of.sparks;
        if (of.mats) {
          Object.keys(of.mats).forEach(function(mk) { m.mats[mk] = (m.mats[mk] || 0) + of.mats[mk]; });
        }
        m.shopBought[of.id] = true;
        FCL.STATE.save();
        FCL.AUDIO.coin();
        self.showToast('Куплено: ' + of.title, '#5cff9d');
        self.syncTopBar();
        syncShopOfferStates();
      });
      frag.appendChild(card);
    });
    root.replaceChildren(frag);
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
      '<span class="ar-pill is-forged-hl">' + FCL.ICONS.get('colossus_seal', 'ico-xs') + ' ПЕЧАТИ: <b>' + claimedCnt + '/' + trophies.length + '</b></span>' +
      '<span class="ar-pill is-forged-hl">' + FCL.ICONS.get('star', 'ico-xs') + ' СЮЖЕТ: <b>' + ss.got + '/' + ss.max + '</b></span>' +
      '<span class="ar-pill is-forged-hl">' + FCL.ICONS.get('nav_roster', 'ico-xs') + ' ГЕРОИ: <b>' + cm.unlockedCnt + '/' + FCL.CONFIG.HEROES.length + '</b> <em>(' + cm.totalStars + '★)</em></span>' +
      '<span class="ar-pill is-forged-hl">' + FCL.ICONS.get('relic', 'ico-xs') + ' РЕЛИКВИИ: <b>' + Object.keys(m.relicsOwned || {}).length + '/' + FCL.CONFIG.RELICS.length + '</b></span>' +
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
    root.replaceChildren(frag);
    root.scrollTop = prevScroll;
  }
});
