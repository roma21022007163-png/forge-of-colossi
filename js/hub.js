/* ============================================================================
   HUB — Forge of Colossi v5.2 (Citadel, Map, Squad, Loot, Bestiary, Advisor)
   ============================================================================ */
window.FC = window.FC || {};
FC.GAME = FC.GAME || {};

Object.assign(FC.GAME, {

  // ===== BARRACKS / HEROES / ARTIFACTS / ANVIL MODAL =====
  openBarracks(tab = 'heroes') {
    this.bTab = tab;
    if (!this.meta.unlocked[this.bEquipTarget]) this.bEquipTarget = this.meta.squad[0] || 'tank';
    this.dom['barracks-modal'].classList.add('open');
    this.renderBarracks();
  },


  closeBarracks() {
    this.dom['barracks-modal'].classList.remove('open');
    this.forgeMaxEnergy = this.maxForgeEnergy();
    if (!this.running) {
      this.prepareWave(false);
      if (this.hubOpen) this.renderHub();
      if (this.dom['stage-overlay'].classList.contains('open')) {
        if (this.ovMode === 'start') this.renderPowerBar();
        const btnBar = this.dom['btn-ov-barracks'];
        if (btnBar) {
          const canUpg = this.canAffordBarracks();
          const qReady = this.countClaimableQuests();
          btnBar.className = qReady > 0 ? 'gbtn gbtn-gold' : (this.ovMode === 'lose' && canUpg ? 'gbtn gbtn-green' : 'gbtn gbtn-cyan');
          btnBar.textContent = qReady > 0 ? `🏆 ЗАДАНИЯ (${qReady})` : (this.ovMode === 'lose' && canUpg ? '🏰 УСИЛИТЬСЯ!' : (canUpg ? '🏰 КАЗАРМА (⚡)' : '🏰 КАЗАРМА'));
        }
      }
    } else {
      const oldMap = {};
      this.heroes.forEach((h) => {
        oldMap[h.id] = { ratio: h.hp / h.maxHp, shield: h.shield, rage: h.rage, cd: h.ultCdLeft, alive: h.alive, wpn: h.equippedWpn };
      });
      this.heroes = this.buildHeroesFromSquad();
      this.heroes.forEach((h) => {
        const prev = oldMap[h.id];
        if (prev) {
          h.alive = prev.alive;
          h.hp = prev.alive ? Math.max(1, Math.round(h.maxHp * prev.ratio)) : 0;
          h.shield = Math.max(h.shield, prev.shield);
          h.rage = prev.rage;
          h.ultCdLeft = prev.cd;
          h.equippedWpn = prev.wpn;
        }
      });
      this.syncUltDock();
    }
    this.syncHUD();
  },


  openRecipesModal(tab = 'tactics') {
    if (!this.dom['recipes-modal']) return;
    this.recTab = tab;
    if (this.dom['rec-pause-pill']) this.dom['rec-pause-pill'].textContent = this.running ? '⏸ БОЙ НА ПАУЗЕ' : '📚 СПРАВОЧНИК';
    this.renderRecipesModal();
    this.dom['recipes-modal'].classList.add('open');
  },


  closeRecipesModal() {
    if (!this.dom['recipes-modal']) return;
    this.dom['recipes-modal'].classList.remove('open');
  },


  getActiveBossPattern(b) {
    if (!b) return ['winding', 'armor', 'casting'];
    if (b.phase2Done && Array.isArray(b.phase2Pattern) && b.phase2Pattern.length) return b.phase2Pattern;
    if (Array.isArray(b.pattern) && b.pattern.length) return b.pattern;
    return ['winding', 'armor', 'casting'];
  },


  getNextBossAction(b) {
    const pat = this.getActiveBossPattern(b);
    return pat[(b.cycleCount || 0) % pat.length];
  },


  renderRecipesModal() {
    const body = this.dom['recipes-body'];
    if (!body) return;
    if (this.dom['rec-tab-tactics']) this.dom['rec-tab-tactics'].classList.toggle('active', this.recTab === 'tactics');
    if (this.dom['rec-tab-bestiary']) this.dom['rec-tab-bestiary'].classList.toggle('active', this.recTab === 'bestiary');
    body.innerHTML = '';
    if (this.recTab === 'bestiary') { this.renderBestiary(body); return; }

    const b = this.boss || FC.CONFIG.BOSS_TIERS[this.meta.bossIdx];
    const metaMap = FC.CONFIG.BOSS_ACTION_META || {};
    if (b) {
      const s1 = document.createElement('div');
      s1.className = 'rec-section-title';
      s1.textContent = '👹 ТЕКУЩИЙ ВРАГ И ЕГО РИТМ';
      body.appendChild(s1);

      const pat = this.getActiveBossPattern(b);
      const nextIdx = (b.cycleCount || 0) % pat.length;
      const stepsHtml = pat.map((act, i) => {
        const m = metaMap[act] || { ico: '⚔️', short: act };
        const arrow = i < pat.length - 1 ? '<span class="rec-arrow">→</span>' : '';
        return `<span class="rec-step-chip${i === nextIdx ? ' cur' : ''}">${m.ico} ${m.short}</span>${arrow}`;
      }).join('');

      let p2Html = '';
      if (!b.phase2Done && Array.isArray(b.phase2Pattern) && b.phase2Pattern.length) {
        const p2Steps = b.phase2Pattern.map((act, i) => {
          const m = metaMap[act] || { ico: '⚔️', short: act };
          return `<span class="rec-step-chip">${m.ico} ${m.short}</span>${i < b.phase2Pattern.length - 1 ? '<span class="rec-arrow">→</span>' : ''}`;
        }).join('');
        p2Html = `<div class="rec-pat-lbl">Фаза 2 (≤55% HP):</div><div class="rec-pattern-row">${p2Steps}</div>`;
      }

      const bCard = document.createElement('div');
      bCard.className = 'rec-boss-card';
      bCard.innerHTML = `
        <div class="rec-boss-top">
          <img class="rec-boss-img" src="${FC.CONFIG.ASSETS[b.asset] || ''}" alt="${b.name}">
          <div class="rec-boss-meta">
            <div class="rec-boss-name">${b.name}</div>
            <div class="rec-boss-arch">${b.archetype || 'Колосс Арены'}</div>
            <div class="rec-boss-weak">🎯 Уязвимость: ${b.weakLbl || 'Любое ★2+'}</div>
          </div>
        </div>
        <div class="rec-pat-lbl">${b.phase2Done ? 'Ритм Фазы 2 (подсвечен следующий ход):' : 'Боевой ритм (подсвечен следующий ход):'}</div>
        <div class="rec-pattern-row">${stepsHtml}</div>
        ${p2Html}
      `;
      body.appendChild(bCard);
    }

    const s2 = document.createElement('div');
    s2.className = 'rec-section-title';
    s2.textContent = '✨ 4 РЕЦЕПТА АЛХИМИИ (ОДИНАКОВЫЕ ★)';
    body.appendChild(s2);

    const rList = document.createElement('div');
    rList.className = 'rec-list';
    for (const rec of FC.CONFIG.ALCHEMY) {
      const wa = FC.CONFIG.WEAPONS[rec.a], wb = FC.CONFIG.WEAPONS[rec.b], wo = FC.CONFIG.WEAPONS[rec.out];
      const card = document.createElement('div');
      card.className = 'rec-card';
      card.innerHTML = `
        <div class="rec-eq">
          <img class="rec-wpn-ico" src="${FC.CONFIG.ASSETS[wa.asset]}" alt="${wa.name}">
          <span class="rec-op">+</span>
          <img class="rec-wpn-ico" src="${FC.CONFIG.ASSETS[wb.asset]}" alt="${wb.name}">
          <span class="rec-op">=</span>
          <div class="rec-out-wrap">
            <img class="rec-wpn-ico" src="${FC.CONFIG.ASSETS[wo.asset]}" alt="${wo.name}">
            <span class="rec-out-tag">${rec.badge || (rec.tempered ? '🔥' : '+1★')}</span>
          </div>
        </div>
        <div class="rec-info">
          <div class="rec-name">${rec.name || rec.label}</div>
          <div class="rec-desc">${rec.desc || ''}</div>
        </div>
      `;
      rList.appendChild(card);
    }
    body.appendChild(rList);

    const s3 = document.createElement('div');
    s3.className = 'rec-section-title';
    s3.textContent = '🛡️ КОНТРЫ СТОЕК И УГРОЗ НАКОВАЛЬНИ';
    body.appendChild(s3);

    const cGrid = document.createElement('div');
    cGrid.className = 'rec-ctr-grid';
    [
      ['🟥', '<b>Замах / 🌋 Лава-Удар:</b> брось любой Щит в Босса → <b>Парирование (+2⚡ и 🔥Сталь)</b>. Лава-Удар при парировании тушит клетку Лавы!'],
      ['🟦', '<b>Панцирь (-75% урона):</b> расколи закалённым <b>Молотом 🔥</b>, Молотом ★3+ или Алхимиком → <b>+1⚡ и -35 Стойкости</b>.'],
      ['🟨', '<b>Каст / 🪽 Полёт:</b> сбей <b>Копьём/Бомбой ★2+</b>, Магом или Валькирией → <b>+2⚡ и 🔥Сталь</b>. Несбитый удар пробивает 60% щитов!'],
      ['🔥', '<b>Лава / ❄️ Лёд / 🟣 Проклятие:</b> вытаскивай сталь из Лавы пока >1с (бесплатно), разбивай Лёд и снимай 🟣 тапом за <b>+1⚡ Ковки</b>!']
    ].forEach(([ico, txt]) => {
      const r = document.createElement('div');
      r.className = 'rec-ctr-row';
      r.innerHTML = `<span class="rec-ctr-ico">${ico}</span><div>${txt}</div>`;
      cGrid.appendChild(r);
    });
    body.appendChild(cGrid);
  },


  renderBestiary(body) {
    const metaMap = FC.CONFIG.BOSS_ACTION_META || {};
    const kills = (this.meta.stats && this.meta.stats.kills) || {};

    const mkPattern = (arr) => (arr || []).map((act, i) => {
      const m = metaMap[act] || { ico: '⚔️', short: act };
      return `<span class="rec-step-chip">${m.ico} ${m.short}</span>${i < arr.length - 1 ? '<span class="rec-arrow">→</span>' : ''}`;
    }).join('');

    const s1 = document.createElement('div');
    s1.className = 'rec-section-title';
    s1.textContent = '👹 ВЕЛИКИЕ КОЛОССЫ (4 АКТА)';
    body.appendChild(s1);

    FC.CONFIG.BOSS_TIERS.forEach((b, idx) => {
      const kCnt = kills[b.id] || (this.meta.defeated[idx] ? 1 : 0);
      const card = document.createElement('div');
      card.className = `best-card${kCnt > 0 ? ' best-defeated' : ''}`;
      card.innerHTML = `
        <div class="best-top">
          <img class="best-img" src="${FC.CONFIG.ASSETS[b.asset]}" alt="${b.name}">
          <div class="best-meta">
            <div class="best-head">
              <span class="best-name">${idx + 1}. ${b.name}</span>
              <span class="best-kills">${kCnt > 0 ? `✓ Побед: ${kCnt}` : 'Не побеждён'}</span>
            </div>
            <div class="best-arch">${b.archetype || 'Колосс Арены'}</div>
            <div class="best-stats">
              <span class="best-pill">❤️ ${this.fmtNum(b.hp)}</span>
              <span class="best-pill">⚔️ ${b.atk}</span>
              <span class="best-pill">💠 ${b.poise}</span>
              <span class="best-pill wk">${b.weakLbl}</span>
            </div>
          </div>
        </div>
        <div class="rec-pat-lbl">Фаза 1:</div>
        <div class="rec-pattern-row">${mkPattern(b.pattern)}</div>
        <div class="rec-pat-lbl">Фаза 2 (≤55% HP — ${b.phaseName}):</div>
        <div class="rec-pattern-row">${mkPattern(b.phase2Pattern)}</div>
        <div class="best-hint">💡 ${b.hint}</div>
      `;
      body.appendChild(card);
    });

    const s2 = document.createElement('div');
    s2.className = 'rec-section-title';
    s2.textContent = '⚔️ СТРАЖИ ЗАСТАВЫ И БАШНИ (3)';
    body.appendChild(s2);

    Object.values(FC.CONFIG.ENEMY_TEMPLATES).forEach((et) => {
      const kCnt = kills[et.id] || 0;
      const card = document.createElement('div');
      card.className = `best-card${kCnt > 0 ? ' best-defeated' : ''}`;
      card.innerHTML = `
        <div class="best-top">
          <img class="best-img" src="${FC.CONFIG.ASSETS[et.asset]}" alt="${et.name}">
          <div class="best-meta">
            <div class="best-head">
              <span class="best-name">${et.name}</span>
              <span class="best-kills">${kCnt > 0 ? `✓ Побед: ${kCnt}` : 'Встречается в Походе'}</span>
            </div>
            <div class="best-arch">${et.archetype}</div>
            <div class="best-stats">
              <span class="best-pill">❤️ ×${et.hpMult}</span>
              <span class="best-pill">💠 ×${et.poiseMult}</span>
              <span class="best-pill wk">${et.weakLbl}</span>
            </div>
          </div>
        </div>
        <div class="rec-pat-lbl">Боевой ритм:</div>
        <div class="rec-pattern-row">${mkPattern(et.pattern)}</div>
        <div class="best-hint">💡 ${et.hint}</div>
      `;
      body.appendChild(card);
    });
  },


  renderBarracks() {
    this.dom['b-gold-val'].textContent = String(this.meta.gold);
    this.dom['b-shard-val'].textContent = String(this.meta.shards);
    if (this.dom['b-seal-val']) this.dom['b-seal-val'].textContent = String(this.ensureEmpire().seals || 0);
    ['heroes', 'artifacts', 'anvil', 'quests'].forEach((t) => {
      if (this.dom[`tab-${t}`]) this.dom[`tab-${t}`].classList.toggle('active', this.bTab === t);
    });
    if (this.dom['quests-dot']) this.dom['quests-dot'].classList.toggle('on', this.countClaimableQuests() > 0);
    const sticky = this.dom['barracks-sticky'];
    if (sticky) sticky.innerHTML = '';
    const body = this.dom['barracks-body'];
    body.innerHTML = '';

    if (this.bTab === 'heroes') this.renderBarracksHeroes(body);
    else if (this.bTab === 'artifacts') this.renderBarracksArtifacts(body);
    else if (this.bTab === 'anvil') this.renderBarracksAnvil(body);
    else this.renderBarracksQuests(body);
  },


  renderBarracksHeroes(body, stickyEl = this.dom['barracks-sticky']) {
    // Sticky Active Squad Bar + Total Squad Power
    const sqBar = document.createElement('div');
    sqBar.className = 'squad-bar';
    const sqSlots = document.createElement('div');
    sqSlots.className = 'sq-slots';
    this.meta.squad.forEach((hid, idx) => {
      const hc = FC.CONFIG.HERO_ROSTER.find((x) => x.id === hid);
      if (!hc) return;
      const sb = document.createElement('button');
      sb.type = 'button';
      sb.className = `sq-slot-btn${this.bHeroId === hid ? ' cur' : ''}`;
      sb.innerHTML = `<img src="${FC.CONFIG.ASSETS[hc.asset]}" alt="${hc.name}"><span>${idx + 1}.${hc.shortName || hc.name}</span>`;
      sb.addEventListener('click', () => { FC.AUDIO.clang(1.1); this.bHeroId = hid; this.refreshMetaViews(); });
      sqSlots.appendChild(sb);
    });
    const sqPwr = document.createElement('div');
    sqPwr.className = 'sq-power-pill';
    sqPwr.textContent = `⚡ ${this.calcSquadPower()}`;
    sqBar.append(sqSlots, sqPwr);
    if (stickyEl) stickyEl.appendChild(sqBar);
    else body.appendChild(sqBar);

    const strip = document.createElement('div');
    strip.className = 'hero-strip';
    for (const cfg of FC.CONFIG.HERO_ROSTER) {
      const unlocked = Boolean(this.meta.unlocked[cfg.id]);
      const inSq = this.meta.squad.includes(cfg.id);
      const lv = this.meta.heroLevels[cfg.id] || 1;
      const cell = document.createElement('div');
      cell.className = `hs-cell${inSq ? ' in-squad' : ''}${this.bHeroId === cfg.id ? ' selected' : ''}${!unlocked ? ' locked' : ''}`;
      cell.innerHTML = `
        <span class="hs-tag">${!unlocked ? '🔒' : inSq ? '✓' : ''}</span>
        <img src="${FC.CONFIG.ASSETS[cfg.asset]}" alt="${cfg.name}">
        <span class="hs-lv">${unlocked ? 'Ур.' + lv : 'Закр.'}</span>
      `;
      cell.addEventListener('click', () => {
        FC.AUDIO.clang(1.1);
        this.bHeroId = cfg.id;
        this.refreshMetaViews();
      });
      strip.appendChild(cell);
    }
    body.appendChild(strip);

    const comp = this.getHeroComputed(this.bHeroId);
    const cfg = comp.cfg;
    const unlocked = Boolean(this.meta.unlocked[cfg.id]);
    const inSq = this.meta.squad.includes(cfg.id);
    const hallLv = this.getBuildingLv('hall');
    const hallCap = this.getHallLevelCap();
    const isMax = comp.lv >= FC.CONFIG.MAX_HERO_LV;
    const cappedByHall = !isMax && comp.lv >= hallCap;
    const reqHall = cfg.reqHallLv || 0;
    const hallLocked = !unlocked && hallLv < reqHall;
    const nextComp = !isMax ? this.getHeroComputed(this.bHeroId, comp.lv + 1) : null;
    const curPower = this.calcHeroPower(comp);

    const card = document.createElement('div');
    card.className = 'hero-detail';

    const statHtml = `
      <div class="hd-stats">
        <span class="hd-stat-pill">❤️ ${comp.hp}</span>
        <span class="hd-stat-pill">⚔️ ${comp.atk}</span>
        <span class="hd-stat-pill" style="color:#7cffad;">⚡ ${curPower}</span>
        ${comp.poisePct > 0 ? `<span class="hd-stat-pill" style="color:#7ce2ff;">💠+${comp.poisePct}%</span>` : ''}
        ${comp.critPct > 0 ? `<span class="hd-stat-pill" style="color:#ffd84d;">🎯${comp.critPct}%</span>` : ''}
        ${comp.startShield > 0 ? `<span class="hd-stat-pill" style="color:#5cf2ff;">🛡️+${comp.startShield}</span>` : ''}
        ${comp.ragePct > 0 ? `<span class="hd-stat-pill" style="color:#ffbe3b;">⚡+${comp.ragePct}%</span>` : ''}
      </div>
    `;

    card.innerHTML = `
      <div class="hd-top">
        <img class="hd-img" src="${FC.CONFIG.ASSETS[cfg.asset]}" alt="${cfg.name}">
        <div class="hd-info">
          <div class="hd-name-row">
            <span class="hd-name">${cfg.name}</span>
            <span class="hd-lv-pill">${unlocked ? `Ур. ${comp.lv} / ${FC.CONFIG.MAX_HERO_LV}` : '🔒 ЗАКРЫТ'}</span>
          </div>
          <div class="hd-role">${cfg.role}</div>
          ${statHtml}
        </div>
      </div>
    `;

    // Clear Next-Level Stat Preview Banner
    if (unlocked && nextComp) {
      const dHp = nextComp.hp - comp.hp;
      const dAtk = nextComp.atk - comp.atk;
      const dPwr = this.calcHeroPower(nextComp) - curPower;
      const nextPerk = cfg.perks.find((p) => p.lv === comp.lv + 1);
      const prevEl = document.createElement('div');
      prevEl.className = 'hd-preview';
      prevEl.innerHTML = `
        <span class="hd-preview-lbl">Ур.${comp.lv + 1}:</span>
        <span>❤️ ${nextComp.hp} <span class="hd-delta">(+${dHp})</span></span>
        <span>⚔️ ${nextComp.atk} <span class="hd-delta">(+${dAtk})</span></span>
        <span>⚡ <span class="hd-delta">+${dPwr}</span></span>
        ${nextPerk ? `<div class="hd-perk-next">✨ ОТКРОЕТ ПЕРК: «${nextPerk.name}»!</div>` : ''}
      `;
      card.appendChild(prevEl);
    }

    const acts = document.createElement('div');
    acts.className = 'hd-actions';

    if (!unlocked) {
      if (hallLocked) {
        const btnNeed = document.createElement('button');
        btnNeed.type = 'button';
        btnNeed.className = 'gbtn gbtn-cyan';
        btnNeed.textContent = `🏰 НУЖЕН ЗАЛ ГЕРОЕВ УР.${reqHall} →`;
        btnNeed.addEventListener('click', () => { FC.AUDIO.clang(1.1); this.jumpToCitadelBuilding('hall'); });
        acts.appendChild(btnNeed);
      } else {
        const canBuy = this.meta.gold >= cfg.unlockGold && this.meta.shards >= cfg.unlockShards;
        const btnRec = document.createElement('button');
        btnRec.type = 'button';
        btnRec.className = 'gbtn gbtn-gold';
        btnRec.disabled = !canBuy;
        const noG = this.meta.gold < cfg.unlockGold, noS = this.meta.shards < cfg.unlockShards;
        btnRec.innerHTML = `🔓 НАНЯТЬ: <span class="${noG ? 'cost-bad' : ''}">🪙${cfg.unlockGold}</span> + <span class="${noS ? 'cost-bad' : ''}">💠${cfg.unlockShards}</span>`;
        btnRec.addEventListener('click', () => {
          if (this.meta.gold < cfg.unlockGold || this.meta.shards < cfg.unlockShards) return;
          this.meta.gold -= cfg.unlockGold;
          this.meta.shards -= cfg.unlockShards;
          this.meta.unlocked[cfg.id] = true;
          this.saveMeta();
          FC.AUDIO.win();
          this.announce(`🎉 НАНЯТ ГЕРОЙ: ${cfg.name.toUpperCase()}!`, '#5cff9d');
          this.refreshMetaViews();
        });
        acts.appendChild(btnRec);
      }
    } else if (cappedByHall) {
      const btnCap = document.createElement('button');
      btnCap.type = 'button';
      btnCap.className = 'gbtn gbtn-cyan';
      btnCap.textContent = `🏰 ЛИМИТ УР.${hallCap} — УЛУЧШИ ЗАЛ ГЕРОЕВ →`;
      btnCap.addEventListener('click', () => { FC.AUDIO.clang(1.1); this.jumpToCitadelBuilding('hall'); });
      acts.appendChild(btnCap);
    } else {
      const cost = this.heroLevelCost(comp.lv);
      const btnUp = document.createElement('button');
      btnUp.type = 'button';
      btnUp.className = 'gbtn gbtn-gold';
      btnUp.disabled = isMax || this.meta.gold < cost;
      btnUp.innerHTML = isMax ? '⭐ МАКС УР.' : `⬆️ ПОДНЯТЬ УР.${comp.lv + 1} (<span class="${this.meta.gold < cost ? 'cost-bad' : ''}">🪙${cost}</span>)`;
      btnUp.addEventListener('click', () => {
        if (isMax || this.meta.gold < cost) return;
        this.meta.gold -= cost;
        this.meta.heroLevels[cfg.id] = comp.lv + 1;
        this.saveMeta();
        this.checkQuestToasts();
        FC.AUDIO.upgrade();
        if ([3, 6, 10].includes(comp.lv + 1)) {
          FC.AUDIO.loot();
          this.announce(`✨ ОТКРЫТ НОВЫЙ ПЕРК ${cfg.name.toUpperCase()}!`, '#ffe066');
        }
        this.refreshMetaViews();
      });
      acts.appendChild(btnUp);
    }
    card.appendChild(acts);

    // Explicit Slot Swap Row when viewing an unlocked hero who is currently benched
    if (unlocked && !inSq) {
      const swapRow = document.createElement('div');
      swapRow.className = 'hd-swap-row';
      this.meta.squad.forEach((sqId, slotIdx) => {
        const sqHero = FC.CONFIG.HERO_ROSTER.find((x) => x.id === sqId);
        const sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = 'gbtn gbtn-cyan';
        sBtn.textContent = `⇄ Вместо ${sqHero ? (sqHero.shortName || sqHero.name) : '#' + (slotIdx + 1)}`;
        sBtn.addEventListener('click', () => {
          FC.AUDIO.clang(1.25);
          this.meta.squad[slotIdx] = cfg.id;
          this.saveMeta();
          this.announce(`✅ ${cfg.name.toUpperCase()} В ОТРЯДЕ (СЛОТ ${slotIdx + 1})!`, '#5cff9d');
          this.refreshMetaViews();
        });
        swapRow.appendChild(sBtn);
      });
      card.appendChild(swapRow);
    }

    if (unlocked) {
      const eqRow = document.createElement('div');
      eqRow.className = 'equip-row';
      [
        { slot: 'weapon', label: '⚔️ Оружие', art: comp.wArt, st: comp.ws },
        { slot: 'talisman', label: '📿 Талисман', art: comp.tArt, st: comp.ts }
      ].forEach(({ slot, label, art, st }) => {
        const sl = document.createElement('button');
        sl.type = 'button';
        sl.className = `eq-slot${art ? ' filled ' + st.rar.cls : ''}`;
        if (art && st) {
          const bonusTxt = slot === 'weapon' ? `⚔️+${st.atk} 💠+${st.poisePct}%` : `❤️+${st.hp} 🛡️+${st.startShield}`;
          sl.innerHTML = `
            <span class="eq-ico">${st.icon}</span>
            <div class="eq-meta">
              <div class="eq-title ${st.rar.col}">${st.name}${art.enh > 0 ? ' +' + art.enh : ''}</div>
              <div class="eq-sub">${bonusTxt}</div>
            </div>
          `;
        } else {
          sl.innerHTML = `
            <span class="eq-ico">${slot === 'weapon' ? '⚔️' : '📿'}</span>
            <div class="eq-meta">
              <div class="eq-title" style="color:#a896bf;">${label}: Пусто</div>
              <div class="eq-sub">Нажми, чтобы надеть</div>
            </div>
          `;
        }
        sl.addEventListener('click', () => {
          FC.AUDIO.clang(1.1);
          this.bEquipTarget = cfg.id;
          this.bArtFilter = slot;
          if (this.hubOpen && !(this.dom['barracks-modal'] && this.dom['barracks-modal'].classList.contains('open'))) {
            this.openHub('loot');
          } else {
            this.bTab = 'artifacts';
            this.refreshMetaViews();
          }
        });
        eqRow.appendChild(sl);
      });
      card.appendChild(eqRow);
    }

    const pList = document.createElement('div');
    pList.className = 'perk-list';
    for (const pk of cfg.perks) {
      const isOpen = unlocked && comp.lv >= pk.lv;
      const row = document.createElement('div');
      row.className = `perk-row${isOpen ? ' unlocked' : ''}`;
      row.innerHTML = `
        <div class="perk-lv">${isOpen ? '✓' : '🔒'} Ур.${pk.lv}</div>
        <div class="perk-txt"><b>${pk.name}:</b> ${pk.desc}</div>
      `;
      pList.appendChild(row);
    }
    card.appendChild(pList);

    body.appendChild(card);
  },


  renderBarracksArtifacts(body, stickyEl = this.dom['barracks-sticky']) {
    const tb = document.createElement('div');
    tb.className = 'art-toolbar';

    const wsLv = this.getBuildingLv('workshop');
    const wsEnhCap = this.getWorkshopEnhCap();
    if (wsLv < 1) this.wsCraftSlot = 'any';

    const topRow = document.createElement('div');
    topRow.className = 'art-top-row';
    const lbl = document.createElement('div');
    lbl.style.cssText = 'font-size:9.6px;font-weight:900;color:#c7b8d9;';
    lbl.textContent = `Сумка: ${this.meta.inventory.length} • 🔮 Маст. Ур.${wsLv} (зат. +${wsEnhCap})`;
    const wsJump = document.createElement('button');
    wsJump.type = 'button';
    wsJump.className = 'ws-cap-link';
    wsJump.textContent = wsLv >= 5 ? '🔮 МАКС' : '🔮 Мастерская ↑';
    wsJump.addEventListener('click', () => { FC.AUDIO.clang(1.1); this.jumpToCitadelBuilding('workshop'); });
    topRow.append(lbl, wsJump);
    tb.appendChild(topRow);

    // Workshop Craft & Reforge Panel
    const wsPanel = document.createElement('div');
    wsPanel.className = 'ws-panel';

    // Lv 1+: Slot selector for targeted crafting
    if (wsLv >= 1) {
      const sRow = document.createElement('div');
      sRow.className = 'ws-slot-row';
      const sLbl = document.createElement('span');
      sLbl.className = 'ws-slot-lbl';
      sLbl.textContent = 'Слот ковки:';
      sRow.appendChild(sLbl);
      [
        { id: 'any', lbl: '🎲 Любой' },
        { id: 'weapon', lbl: '⚔️ Оружие' },
        { id: 'talisman', lbl: '📿 Талисман' }
      ].forEach((opt) => {
        const ch = document.createElement('button');
        ch.type = 'button';
        ch.className = `at-chip${this.wsCraftSlot === opt.id ? ' active' : ''}`;
        ch.textContent = opt.lbl;
        ch.addEventListener('click', () => { FC.AUDIO.clang(1.05); this.wsCraftSlot = opt.id; this.refreshMetaViews(); });
        sRow.appendChild(ch);
      });
      wsPanel.appendChild(sRow);
    }

    const cGrid = document.createElement('div');
    cGrid.className = 'ws-craft-grid';
    const craftTiers = [
      { req: 0, cls: 'gbtn-purple', lbl: '📦 Обычн.+', gold: FC.CONFIG.CRAFT_ART_COST, shards: 0, weights: [34, 42, 18, 6], forcedRar: null },
      { req: 2, cls: 'gbtn-cyan',   lbl: '🔵 Редкий+', gold: 320, shards: 0, weights: [0, 68, 26, 6], forcedRar: null },
      { req: 3, cls: 'gbtn-purple', lbl: '🟣 Эпик+',   gold: 480, shards: 2, weights: [0, 0, 78, 22], forcedRar: null },
      { req: 5, cls: 'gbtn-gold',   lbl: '🟡 Легенд.', gold: 900, shards: 4, weights: [0, 0, 0, 100], forcedRar: 'legendary' }
    ];
    for (const ct of craftTiers) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gbtn ${ct.cls} ws-craft-btn`;
      if (wsLv < ct.req) {
        btn.disabled = true;
        btn.textContent = `🔒 ${ct.lbl} (Маст. Ур.${ct.req})`;
      } else {
        const noG = this.meta.gold < ct.gold, noS = this.meta.shards < ct.shards;
        btn.disabled = noG || noS;
        btn.innerHTML = `${ct.lbl} (<span class="${noG ? 'cost-bad' : ''}">${ct.gold}🪙</span>${ct.shards ? `+<span class="${noS ? 'cost-bad' : ''}">${ct.shards}💠</span>` : ''})`;
        btn.addEventListener('click', () => {
          if (this.meta.gold < ct.gold || this.meta.shards < ct.shards) return;
          this.meta.gold -= ct.gold;
          this.meta.shards -= ct.shards;
          const slotArg = this.wsCraftSlot === 'any' ? null : this.wsCraftSlot;
          const art = this.rollArtifact(ct.weights, slotArg, ct.forcedRar);
          const st = this.getArtStats(art);
          this.saveMeta();
          FC.AUDIO.loot();
          this.announce(`📦 ВЫКОВАНО: ${st.name} (${st.rar.name})!`, '#ffcf54');
          this.refreshMetaViews();
        });
      }
      cGrid.appendChild(btn);
    }
    wsPanel.appendChild(cGrid);

    // Lv 4+: Reforge 3 unequipped items of same rarity -> 1 next rarity!
    if (wsLv >= 4) {
      const refRow = document.createElement('div');
      refRow.className = 'ws-reforge-row';
      [
        { from: 'common', to: 'rare',      lbl: '♻️ 3 Обычн.→🔵' },
        { from: 'rare',   to: 'epic',      lbl: '♻️ 3 Редк.→🟣' },
        { from: 'epic',   to: 'legendary', lbl: '♻️ 3 Эпик→🟡' }
      ].forEach((rf) => {
        const cands = this.meta.inventory
          .filter((a) => a.rarity === rf.from && !this.findArtOwner(a.uid))
          .sort((a, b) => (a.enh || 0) - (b.enh || 0));
        const bRef = document.createElement('button');
        bRef.type = 'button';
        bRef.className = `gbtn ${cands.length >= 3 ? 'gbtn-green' : 'gbtn-dark'} ws-reforge-btn`;
        bRef.disabled = cands.length < 3;
        bRef.textContent = `${rf.lbl} (${cands.length}/3)`;
        bRef.addEventListener('click', () => {
          if (cands.length < 3) return;
          const burnIds = new Set(cands.slice(0, 3).map((x) => x.uid));
          this.meta.inventory = this.meta.inventory.filter((x) => !burnIds.has(x.uid));
          const slotArg = this.wsCraftSlot === 'any' ? null : this.wsCraftSlot;
          const art = this.rollArtifact([0, 0, 0, 100], slotArg, rf.to);
          const st = this.getArtStats(art);
          this.saveMeta();
          FC.AUDIO.win();
          this.announce(`♻️ ПЕРЕКОВКА: ${st.name} (${st.rar.name})!`, '#ffe066');
          this.refreshMetaViews();
        });
        refRow.appendChild(bRef);
      });
      wsPanel.appendChild(refRow);
    }
    tb.appendChild(wsPanel);

    // Bulk Dismantle unequipped & unenhanced Common items if any exist
    const freeCommons = this.meta.inventory.filter((a) => a.rarity === 'common' && !(a.enh > 0) && !this.findArtOwner(a.uid));
    if (freeCommons.length >= 1) {
      const bulkGold = freeCommons.reduce((s, a) => s + this.artDismantleValue(a).gold, 0);
      const bRow = document.createElement('div');
      bRow.className = 'art-bulk-row';
      const bBulk = document.createElement('button');
      bBulk.type = 'button';
      bBulk.className = 'gbtn gbtn-dark';
      bBulk.style.cssText = 'width:100%;padding:4.5px 8px;font-size:9px;';
      bBulk.textContent = `♻️ Распылить Обычные +0 (${freeCommons.length} шт. → +${bulkGold} 🪙)`;
      bBulk.addEventListener('click', () => {
        const ids = new Set(freeCommons.map((x) => x.uid));
        this.meta.inventory = this.meta.inventory.filter((x) => !ids.has(x.uid));
        this.meta.gold += bulkGold;
        this.saveMeta();
        FC.AUDIO.crack();
        this.announce(`♻️ РАСПЫЛЕНО ${freeCommons.length} ШТ. → +${bulkGold} 🪙!`, '#ffe066');
        this.refreshMetaViews();
      });
      bRow.appendChild(bBulk);
      tb.appendChild(bRow);
    }

    const tgtRow = document.createElement('div');
    tgtRow.className = 'art-target-row';
    const tLbl = document.createElement('span');
    tLbl.style.cssText = 'font-size:9px;font-weight:900;color:#7ce2ff;margin-right:2px;';
    tLbl.textContent = 'Надеть на:';
    tgtRow.appendChild(tLbl);
    for (const h of FC.CONFIG.HERO_ROSTER) {
      if (!this.meta.unlocked[h.id]) continue;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `at-chip${this.bEquipTarget === h.id ? ' active' : ''}`;
      chip.textContent = h.name;
      chip.addEventListener('click', () => { this.bEquipTarget = h.id; this.refreshMetaViews(); });
      tgtRow.appendChild(chip);
    }
    tb.appendChild(tgtRow);

    const fRow = document.createElement('div');
    fRow.className = 'art-filter-row';
    [
      { id: 'all', lbl: 'Все' },
      { id: 'weapon', lbl: '⚔️ Оружие' },
      { id: 'talisman', lbl: '📿 Талисманы' }
    ].forEach((f) => {
      const fb = document.createElement('button');
      fb.type = 'button';
      fb.className = `af-btn${this.bArtFilter === f.id ? ' active' : ''}`;
      fb.textContent = f.lbl;
      fb.addEventListener('click', () => { this.bArtFilter = f.id; this.refreshMetaViews(); });
      fRow.appendChild(fb);
    });
    tb.appendChild(fRow);
    if (stickyEl) stickyEl.appendChild(tb); else body.appendChild(tb);

    const tgtComp = this.getHeroComputed(this.bEquipTarget);
    const list = document.createElement('div');
    list.className = 'art-grid';
    const items = this.meta.inventory
      .filter((a) => {
        const tpl = this.getArtTemplate(a.tid);
        return this.bArtFilter === 'all' || tpl.slot === this.bArtFilter;
      })
      .slice()
      .sort((a, b) => {
        const oa = this.findArtOwner(a.uid), ob = this.findArtOwner(b.uid);
        const ta = oa && oa.id === this.bEquipTarget ? 1 : 0;
        const tb2 = ob && ob.id === this.bEquipTarget ? 1 : 0;
        if (ta !== tb2) return tb2 - ta;
        return this.calcArtPower(this.getArtStats(b)) - this.calcArtPower(this.getArtStats(a));
      });

    if (!items.length) {
      list.innerHTML = '<div style="text-align:center;color:#9b8aad;font-size:11px;padding:18px;">Пусто! Победи Босса или выкуй Артефакт за золото выше.</div>';
    }

    for (const art of items) {
      const st = this.getArtStats(art);
      const owner = this.findArtOwner(art.uid);
      const isOnTarget = owner && owner.id === this.bEquipTarget;
      const eCost = this.artEnhanceCost(art);
      const dVal = this.artDismantleValue(art);
      const isMaxE = (art.enh || 0) >= FC.CONFIG.MAX_ART_ENH;
      const cappedByWs = !isMaxE && (art.enh || 0) >= wsEnhCap;

      // Compare against what target hero currently wears in this slot
      let deltaHtml = '';
      if (!isOnTarget) {
        const curEquippedSt = st.slot === 'weapon' ? tgtComp.ws : tgtComp.ts;
        const curPwr = this.calcArtPower(curEquippedSt);
        const thisPwr = this.calcArtPower(st);
        const diffPwr = thisPwr - curPwr;
        if (!curEquippedSt) {
          deltaHtml = `<span class="art-delta up">▲ +${thisPwr}⚡</span>`;
        } else if (diffPwr > 0) {
          deltaHtml = `<span class="art-delta up">▲ +${diffPwr}⚡</span>`;
        } else if (diffPwr < 0) {
          deltaHtml = `<span class="art-delta down">▼ ${diffPwr}⚡</span>`;
        } else {
          deltaHtml = `<span class="art-delta eq">=0⚡</span>`;
        }
      }

      // Next +1 enhance preview
      let enhPrevHtml = '';
      if (!isMaxE) {
        const nxtSt = this.getArtStats({ ...art, enh: (art.enh || 0) + 1 });
        if (st.slot === 'weapon') {
          enhPrevHtml = `<div class="art-enh-prev">Заточка +${(art.enh || 0) + 1}: ⚔️+${nxtSt.atk - st.atk}, 💠+${nxtSt.poisePct - st.poisePct}%, 🎯+${nxtSt.critPct - st.critPct}%</div>`;
        } else {
          enhPrevHtml = `<div class="art-enh-prev">Заточка +${(art.enh || 0) + 1}: ❤️+${nxtSt.hp - st.hp}, 🛡️+${nxtSt.startShield - st.startShield}, ⚡+${nxtSt.ragePct - st.ragePct}%</div>`;
        }
      }

      const statLine = st.slot === 'weapon'
        ? `⚔️+${st.atk} Атк • 💠+${st.poisePct}% Стойк. • 🎯+${st.critPct}% Крит`
        : `❤️+${st.hp} HP • 🛡️+${st.startShield} Щит • ⚡+${st.ragePct}% Яр. • 💚+${st.regen}/с`;

      const c = document.createElement('div');
      c.className = `art-card ${st.rar.cls}`;
      c.innerHTML = `
        <div class="art-ico">${st.icon}</div>
        <div class="art-info">
          <div class="art-name ${st.rar.col}">${st.name}${art.enh > 0 ? ' +' + art.enh : ''} ${deltaHtml}</div>
          <div class="art-stats">${statLine}</div>
          ${enhPrevHtml}
          ${dVal.refunded ? `<div class="art-dism-hint">♻️ При распылении вернёт 60%: +${dVal.gold}🪙${dVal.shards ? ` +${dVal.shards}💠` : ''}</div>` : ''}
          ${owner ? `<div class="art-eq-tag">✓ Надето: ${owner.name}</div>` : ''}
        </div>
      `;

      const btns = document.createElement('div');
      btns.className = 'art-btns';

      const tgtHero = FC.CONFIG.HERO_ROSTER.find((h) => h.id === this.bEquipTarget);
      const tgtShort = tgtHero ? (tgtHero.shortName || tgtHero.name) : '';
      const bEq = document.createElement('button');
      bEq.type = 'button';
      bEq.className = `gbtn ${isOnTarget ? 'gbtn-dark' : owner ? 'gbtn-cyan' : 'gbtn-green'}`;
      bEq.textContent = isOnTarget ? 'СНЯТЬ' : owner ? `→ ${tgtShort}` : `НАДЕТЬ (${tgtShort})`;
      bEq.addEventListener('click', () => {
        FC.AUDIO.clang(1.2);
        if (owner) this.meta.equip[owner.id][st.slot] = null;
        if (!isOnTarget) this.meta.equip[this.bEquipTarget][st.slot] = art.uid;
        this.saveMeta();
        this.refreshMetaViews();
      });
      btns.appendChild(bEq);

      const sub = document.createElement('div');
      sub.className = 'art-btns-sub';

      const bEnh = document.createElement('button');
      bEnh.type = 'button';
      bEnh.className = `gbtn ${cappedByWs ? 'gbtn-dark' : 'gbtn-gold'}`;
      bEnh.disabled = isMaxE || cappedByWs || this.meta.gold < eCost.gold || this.meta.shards < eCost.shards;
      const noG = this.meta.gold < eCost.gold, noS = this.meta.shards < eCost.shards;
      bEnh.innerHTML = isMaxE ? 'MAX' : cappedByWs ? `🔮 +${wsEnhCap} (Маст.↑)` : `+1 (<span class="${noG ? 'cost-bad' : ''}">${eCost.gold}🪙</span>${eCost.shards ? `+<span class="${noS ? 'cost-bad' : ''}">${eCost.shards}💠</span>` : ''})`;
      bEnh.addEventListener('click', () => {
        if (isMaxE || cappedByWs || this.meta.gold < eCost.gold || this.meta.shards < eCost.shards) return;
        this.meta.gold -= eCost.gold;
        this.meta.shards -= eCost.shards;
        art.enh = (art.enh || 0) + 1;
        this.saveMeta();
        FC.AUDIO.upgrade();
        this.refreshMetaViews();
      });

      const bDis = document.createElement('button');
      bDis.type = 'button';
      bDis.className = 'gbtn gbtn-dark';
      bDis.disabled = Boolean(owner);
      bDis.title = owner ? 'Сначала сними с героя' : `Распылить: +${dVal.gold}🪙 ${dVal.shards ? '+' + dVal.shards + '💠' : ''}`;
      bDis.textContent = `♻️`;
      bDis.style.flex = '0 0 28px';
      bDis.addEventListener('click', () => {
        if (owner) return;
        this.meta.inventory = this.meta.inventory.filter((x) => x.uid !== art.uid);
        this.meta.gold += dVal.gold;
        this.meta.shards += dVal.shards;
        this.saveMeta();
        FC.AUDIO.crack();
        this.announce(`♻️ Распылено: +${dVal.gold} 🪙${dVal.shards ? ` +${dVal.shards} 💠` : ''}`, '#7ce2ff');
        this.refreshMetaViews();
      });

      sub.append(bEnh, bDis);
      btns.appendChild(sub);
      c.appendChild(btns);
      list.appendChild(c);
    }
    body.appendChild(list);
  },


  renderBarracksAnvil(body) {
    const info = document.createElement('div');
    info.style.cssText = 'font-size:10px;color:#c7b8d9;text-align:center;padding:2px 4px;';
    info.textContent = 'Постоянные честные улучшения твоей Наковальни и Тигля.';
    body.appendChild(info);

    for (const u of FC.CONFIG.ANVIL_UPGRADES) {
      const cur = this.meta.anvil[u.id] || 0;
      const isMax = cur >= u.costs.length;
      const cost = isMax ? 0 : u.costs[cur];
      const row = document.createElement('div');
      row.className = 'upg-card';
      row.innerHTML = `
        <div class="upg-info">
          <div class="upg-name">${u.name} <span style="color:#7ce2ff;">(${cur}/${u.costs.length})</span></div>
          <div class="upg-desc">${u.desc}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gbtn gbtn-gold upg-btn';
      btn.disabled = isMax || this.meta.gold < cost;
      btn.textContent = isMax ? '✅ МАКС' : `🪙 ${cost}`;
      btn.addEventListener('click', () => {
        if (isMax || this.meta.gold < cost) return;
        this.meta.gold -= cost;
        this.meta.anvil[u.id] = cur + 1;
        this.saveMeta();
        FC.AUDIO.upgrade();
        this.refreshMetaViews();
      });
      row.appendChild(btn);
      body.appendChild(row);
    }
  },


  renderBarracksQuests(body, stickyEl = this.dom['barracks-sticky']) {
    const quests = (FC.CONFIG.QUESTS || []).slice();
    const totalQ = quests.length;
    const claimedCnt = quests.filter((q) => this.meta.claimedQuests[q.id]).length;
    const readyList = quests.filter((q) => !this.meta.claimedQuests[q.id] && this.getQuestProgress(q) >= q.target);

    const sum = document.createElement('div');
    sum.className = 'quest-summary';
    const sumTxt = document.createElement('span');
    sumTxt.textContent = `🏆 Выполнено: ${claimedCnt} / ${totalQ}${readyList.length ? ` • Готово: ${readyList.length}` : ''}`;
    sum.appendChild(sumTxt);

    if (readyList.length >= 2) {
      const bAll = document.createElement('button');
      bAll.type = 'button';
      bAll.className = 'gbtn gbtn-gold';
      bAll.style.cssText = 'padding:4.5px 8px;font-size:9px;';
      bAll.textContent = `🎁 ЗАБРАТЬ ВСЕ (${readyList.length})`;
      bAll.addEventListener('click', () => {
        let gTot = 0, sTot = 0, seTot = 0;
        readyList.forEach((q) => {
          this.meta.claimedQuests[q.id] = true;
          gTot += q.gold; sTot += q.shards; seTot += (q.seals || 0);
        });
        this.meta.gold += gTot;
        this.meta.shards += sTot;
        if (seTot > 0) this.awardSeals(seTot);
        this.saveMeta();
        FC.AUDIO.win();
        this.announce(`🏆 СОБРАНО ВСЕХ НАГРАД: +${gTot} 🪙${sTot ? ` +${sTot} 💠` : ''}${seTot ? ` +${seTot} 🏅` : ''}!`, '#ffe066');
        this.refreshMetaViews();
      });
      sum.appendChild(bAll);
    }
    if (stickyEl) stickyEl.appendChild(sum);
    else body.appendChild(sum);

    // Sort: Ready to Claim -> In Progress (highest %) -> Claimed
    quests.sort((a, b) => {
      const aCl = this.meta.claimedQuests[a.id] ? 1 : 0;
      const bCl = this.meta.claimedQuests[b.id] ? 1 : 0;
      const aRd = !aCl && this.getQuestProgress(a) >= a.target ? 1 : 0;
      const bRd = !bCl && this.getQuestProgress(b) >= b.target ? 1 : 0;
      if (aRd !== bRd) return bRd - aRd;
      if (aCl !== bCl) return aCl - bCl;
      return (this.getQuestProgress(b) / b.target) - (this.getQuestProgress(a) / a.target);
    });

    for (const q of quests) {
      const cur = Math.min(q.target, this.getQuestProgress(q));
      const pct = Math.round((cur / Math.max(1, q.target)) * 100);
      const isClaimed = Boolean(this.meta.claimedQuests[q.id]);
      const isReady = !isClaimed && cur >= q.target;

      const card = document.createElement('div');
      card.className = `quest-card${isReady ? ' q-ready' : isClaimed ? ' q-claimed' : ''}`;
      card.innerHTML = `
        <div class="q-ico">${q.ico}</div>
        <div class="q-body">
          <div class="q-name">${q.name}</div>
          <div class="q-desc">${q.desc}</div>
          <div class="q-prog-row">
            <div class="q-track"><div class="q-fill" style="width:${pct}%;"></div></div>
            <span class="q-cnt">${cur}/${q.target}</span>
          </div>
        </div>
      `;

      const act = document.createElement('div');
      act.className = 'q-act';
      const rew = document.createElement('div');
      rew.className = 'q-rew';
      rew.textContent = `🪙${q.gold}${q.shards ? ` 💠${q.shards}` : ''}${q.seals ? ` 🏅${q.seals}` : ''}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `gbtn ${isReady ? 'gbtn-gold' : 'gbtn-dark'}`;
      btn.disabled = !isReady;
      btn.textContent = isClaimed ? '✓ ЗАБРАНО' : isReady ? 'ЗАБРАТЬ!' : `${pct}%`;
      if (isReady) {
        btn.addEventListener('click', () => {
          this.claimQuest(q);
          this.refreshMetaViews();
        });
      }
      act.append(rew, btn);
      card.appendChild(act);
      body.appendChild(card);
    }
  },


  renderDiffPicker() {
    const el = this.dom['diff-picker'];
    if (!el) return;
    el.innerHTML = '';
    FC.CONFIG.DIFFICULTIES.forEach((d, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dp-btn ${d.cls}` + (idx === this.meta.diffIdx ? ' active' : '');
      btn.innerHTML = `<span>${d.name}</span><span class="dp-sub">${d.sub}</span>`;
      btn.addEventListener('click', () => {
        FC.AUDIO.clang(1.1);
        this.meta.diffIdx = idx;
        this.saveMeta();
        this.prepareWave(false);
        this.showOverlay('start');
      });
      el.appendChild(btn);
    });
  },


  renderBossPicker() {
    const el = this.dom['boss-picker'];
    if (!el) return;
    el.innerHTML = '';
    FC.CONFIG.BOSS_TIERS.forEach((b, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bp-tab' + (idx === this.meta.bossIdx ? ' active' : '');
      btn.innerHTML = `
        ${this.meta.defeated[idx] ? '<span class="bp-done">✓</span>' : ''}
        <img src="${FC.CONFIG.ASSETS[b.asset]}" alt="${b.shortName}">
        <span>${b.shortName}</span>
        <span class="bp-rec">${b.recLv}</span>
      `;
      btn.addEventListener('click', () => {
        FC.AUDIO.clang(1.1);
        this.meta.bossIdx = idx;
        this.lastLoot = null;
        this.saveMeta();
        this.prepareWave(false);
        this.showOverlay('start');
      });
      el.appendChild(btn);
    });
  },


  renderPowerBar() {
    const bar = this.dom['ov-power-bar'];
    if (!bar) return;
    const sqP = this.calcSquadPower();
    const recP = this.getRecommendedPower(this.meta.bossIdx);
    const ratio = sqP / Math.max(1, recP);
    let cls = 'ok', lbl = '✅ ОТРЯД ГОТОВ';
    if (ratio < 0.78) { cls = 'bad'; lbl = '🔥 НУЖНА КАЗАРМА'; }
    else if (ratio < 0.96) { cls = 'warn'; lbl = '⚠️ ВПРИТЫК'; }
    bar.style.display = 'flex';
    bar.innerHTML = `
      <span>⚡ Сила отряда: <span class="ov-pwr-val">${sqP}</span> / Рек: ${recP}</span>
      <span class="ov-pwr-badge ${cls}">${lbl}</span>
    `;
  },


  renderCombatBreakdown(lt, isWin) {
    const el = this.dom['ov-breakdown'];
    if (!el) return;
    if (!lt || !lt.stats) { el.style.display = 'none'; return; }
    const st = lt.stats;
    const sec = Math.max(1, Math.round(st.dur || 1));
    const mm = Math.floor(sec / 60), ss = String(sec % 60).padStart(2, '0');
    const dps = Math.round((st.totalDmg || 0) / sec);

    const rows = [];
    for (const hid of this.meta.squad) {
      const cfg = FC.CONFIG.HERO_ROSTER.find((x) => x.id === hid);
      if (!cfg) continue;
      rows.push({
        name: cfg.name,
        img: FC.CONFIG.ASSETS[cfg.asset],
        ico: null,
        dmg: st.heroDmg[hid] || 0,
        col: cfg.ultCol || '#ffe066'
      });
    }
    rows.push({ name: 'Кузня (броски/парир.)', img: null, ico: '⚒', dmg: st.forgeDmg || 0, col: '#6ef1ff' });
    rows.sort((a, b) => b.dmg - a.dmg);
    const tot = Math.max(1, st.totalDmg || rows.reduce((s, r) => s + r.dmg, 0));

    const barsHtml = rows.map((r, idx) => {
      const pct = Math.round((r.dmg / tot) * 100);
      const icoHtml = r.img ? `<img class="bd-ico" src="${r.img}" alt="${r.name}">` : `<span class="bd-ico">${r.ico}</span>`;
      const mvp = idx === 0 && r.dmg > 0 ? '<span class="bd-mvp">👑 MVP</span>' : '';
      return `
        <div class="bd-row">
          ${icoHtml}
          <div class="bd-bar-col">
            <div class="bd-row-top">
              <span class="bd-name">${r.name}${mvp}</span>
              <span class="bd-num">${this.fmtNum(r.dmg)} (${pct}%)</span>
            </div>
            <div class="bd-track"><div class="bd-fill" style="width:${Math.max(2, pct)}%;background:${r.col};"></div></div>
          </div>
        </div>
      `;
    }).join('');

    const pills = [
      { txt: `🛡️ Парир: ${st.parries}`, cls: st.parries > 0 ? 'good' : '' },
      { txt: `⚡ Сбит: ${st.interrupts}`, cls: st.interrupts > 0 ? 'good' : '' },
      { txt: `💥 Слом: ${st.breaks}`, cls: st.breaks > 0 ? 'good' : '' },
      { txt: `✨ Алхим: ${st.alchemyCrafts}`, cls: st.alchemyCrafts > 0 ? 'good' : '' }
    ];
    if (st.meteorsSliced > 0) pills.push({ txt: `✂️ Срез: ${st.meteorsSliced}`, cls: 'good' });
    if (st.ricochets >= 2) pills.push({ txt: `🔒 Рикошет ★1: ${st.ricochets}`, cls: 'bad' });
    if (st.bossHealed > 0) pills.push({ txt: `🟣 Хил босса: +${this.fmtNum(st.bossHealed)}`, cls: 'bad' });
    if (st.lavaBurned > 0) pills.push({ txt: `🔥 Ожогов Лавы: ${st.lavaBurned}`, cls: 'bad' });

    // Actionable dynamic diagnosis based on actual telemetry
    let diag = '';
    if (!isWin) {
      if (st.bossHealed > 0) {
        diag = `🟣 Проклятия вылечили врага на +${this.fmtNum(st.bossHealed)} HP! Снимай 🟣 клетки тапом сразу — это ещё и даёт +1⚡ Ковки.`;
      } else if (st.ricochets >= 3) {
        diag = `🔒 Было ${st.ricochets} рикошетов ★1! Сначала соединяй сталь в ★2+ перед броском в босса или отдавай её в руки героям.`;
      } else if (st.enragedHit) {
        diag = `⏱ Враг вошёл в Ярость (осталось ${lt.bossHpPctLeft}% HP). Закаляй ★2+ в Тигле и усиль ATK героев в Казарме!`;
      } else if (st.unblockedSpecials >= 2) {
        diag = `⚡ Пропущено ${st.unblockedSpecials} особых атак (${st.lastHitCause || 'Каст/Метеоры'}) — они пробивают 60% щита! Сбивай Копьём ★2+ и свайпай метеоры.`;
      } else if (lt.squadPower < lt.recPower * 0.85) {
        diag = `📈 Сила отряда (${lt.squadPower}) ниже рекомендуемой (${lt.recPower}) — подними уровни или заточи артефакты в Казарме.`;
      } else if (st.parries === 0) {
        diag = `🛡️ Не было ни одного Парирования! Держи Щит под 🟥 Замах — получишь +2⚡ Ковки, 🔥Сталь и щит отряду.`;
      } else {
        diag = `💀 Добило: ${st.lastHitCause || 'Натиск врага'} (у врага осталось ${lt.bossHpPctLeft}% HP). Подкачай отряд в Казарме и жми реванш!`;
      }
    } else {
      if (st.parries >= 2 || st.interrupts >= 2 || st.alchemyCrafts >= 2) {
        diag = `🏆 Чистая работа кузнеца! Отличные контры и высокий темп (${dps} DPS).`;
      } else {
        diag = `✅ Победа за ${mm}:${ss} (${dps} DPS)! Попробуй чаще парировать 🟥 Замахи и варить Алхимию для ускорения боя.`;
      }
    }

    el.innerHTML = `
      <div class="bd-head">
        <span>📊 РАЗБОР БОЯ${!isWin ? ` • У ВРАГА ${lt.bossHpPctLeft}% HP` : ''}</span>
        <span class="bd-meta">⏱ ${mm}:${ss} • ${dps} DPS</span>
      </div>
      <div class="bd-bars">${barsHtml}</div>
      <div class="bd-pills">${pills.map((p) => `<span class="bd-pill ${p.cls}">${p.txt}</span>`).join('')}</div>
      <div class="bd-diag${!isWin ? ' loss' : ''}">${diag}</div>
    `;
    el.style.display = 'flex';
  },



  // =========================================================================
  // STAGE 2.1 (v5.0): EMPIRE HUB — CITADEL, MAP, SQUAD, LOOT & LIVE CANVAS
  // =========================================================================
  openHub(tab = 'citadel') {
    this.hubOpen = true;
    this.hubTab = tab || 'citadel';
    this.running = false;
    if (this.dom['stage-overlay']) this.dom['stage-overlay'].classList.remove('open');
    if (this.dom['empire-hub']) this.dom['empire-hub'].classList.add('open');
    if (this.hubTab !== 'citadel') this.selectedBuilding = null;
    this.renderHub();
    requestAnimationFrame(() => {
      this.resize();
      if (this.hubTab === 'citadel') this.renderCitadelCanvas(0);
    });
  },


  closeHub() {
    this.hubOpen = false;
    if (this.dom['empire-hub']) this.dom['empire-hub'].classList.remove('open');
    this.resize();
  },


  renderHub() {
    if (!this.dom['empire-hub']) return;
    const emp = this.getEmpireProgress();

    // Header resources & Ruler Title
    if (this.dom['hub-gold-val']) this.dom['hub-gold-val'].textContent = String(this.meta.gold);
    if (this.dom['hub-shard-val']) this.dom['hub-shard-val'].textContent = String(this.meta.shards);
    if (this.dom['hub-seal-val']) this.dom['hub-seal-val'].textContent = String(emp.seals);
    if (this.dom['hub-ruler-title']) {
      this.dom['hub-ruler-title'].textContent = emp.cur.title;
      this.dom['hub-ruler-title'].style.color = emp.cur.accent || '#ffe066';
    }
    if (this.dom['hub-stage-pill']) this.dom['hub-stage-pill'].textContent = `Ур.${emp.cur.lv}/5`;
    if (this.dom['hub-citadel-sub']) this.dom['hub-citadel-sub'].textContent = emp.cur.citadelName;
    if (this.dom['hub-crest']) this.dom['hub-crest'].textContent = emp.cur.lv >= 5 ? '👑' : emp.cur.lv >= 3 ? '🔥' : '⚒';

    // Bottom Navigation active state & notification dots
    const qReady = this.countClaimableQuests();
    const citAlert = qReady > 0 || this.canAffordAnyBuilding() || this.hasMineTributeReady();
    ['citadel', 'map', 'squad', 'loot'].forEach((t) => {
      if (this.dom[`nav-${t}`]) this.dom[`nav-${t}`].classList.toggle('active', this.hubTab === t);
      if (this.dom[`hub-view-${t}`]) this.dom[`hub-view-${t}`].classList.toggle('active', this.hubTab === t);
    });
    if (this.dom['nav-dot-citadel']) this.dom['nav-dot-citadel'].classList.toggle('on', citAlert);
    if (this.dom['nav-dot-squad']) this.dom['nav-dot-squad'].classList.toggle('on', this.canAffordSquadTab());
    if (this.dom['nav-dot-loot']) this.dom['nav-dot-loot'].classList.toggle('on', this.canAffordLootTab());

    if (this.hubTab === 'citadel') this.renderHubCitadel(emp);
    else if (this.hubTab === 'map') this.renderHubMap();
    else if (this.hubTab === 'squad') this.renderHubSquad();
    else if (this.hubTab === 'loot') this.renderHubLoot();
  },


  renderHubCitadel(emp = this.getEmpireProgress()) {
    if (this.dom['cp-lbl']) this.dom['cp-lbl'].textContent = `🏰 ${emp.cur.citadelName} • Ур. ${emp.cur.lv}/5`;
    if (this.dom['cp-next']) {
      if (emp.next) {
        const need = Math.max(1, emp.next.minScore - emp.score);
        this.dom['cp-next'].textContent = `До «${emp.next.title}»: ещё ${need} очк.`;
      } else {
        this.dom['cp-next'].textContent = '👑 МАКС. РАНГ ИМПЕРИИ!';
      }
    }
    if (this.dom['cp-fill']) this.dom['cp-fill'].style.width = `${emp.pct}%`;

    // Quests quick button
    const quests = FC.CONFIG.QUESTS || [];
    const claimed = quests.filter((q) => this.meta.claimedQuests[q.id]).length;
    const ready = this.countClaimableQuests();
    if (this.dom['hub-quest-cnt']) this.dom['hub-quest-cnt'].textContent = ready > 0 ? `(+${ready}!)` : `${claimed}/${quests.length}`;
    if (this.dom['hub-quests-dot']) this.dom['hub-quests-dot'].classList.toggle('on', ready > 0);
    if (this.dom['btn-hub-quests']) {
      this.dom['btn-hub-quests'].className = `gbtn ${ready > 0 ? 'gbtn-gold' : 'gbtn-dark'} cb-quest-btn`;
    }

    this.renderCitadelPins();
    this.syncCitadelDrawer();
    this.syncMineBanner();
  },


  syncMineBanner() {
    const el = this.dom['citadel-mine-banner'];
    if (!el) return;
    const tier = this.getMineTier();
    const st = this.ensureEmpire().mineStash;
    const show = Boolean(tier && (st.gold > 0 || st.shards > 0) && !this.selectedBuilding);
    el.style.display = show ? 'flex' : 'none';
    if (!show) return;
    const isFull = st.battles >= tier.maxBattles;
    el.classList.toggle('full', isFull);
    if (this.dom['cmb-title']) this.dom['cmb-title'].textContent = isFull ? 'ШАХТЫ ПОЛНЫ!' : 'ДАНЬ ШАХТ';
    if (this.dom['cmb-cap']) this.dom['cmb-cap'].textContent = `(${st.battles}/${tier.maxBattles})`;
    if (this.dom['cmb-loot']) {
      const bonus = (tier.fullArt && isFull) ? ' +🎁' : '';
      this.dom['cmb-loot'].textContent = `+${st.gold}🪙${st.shards ? ` +${st.shards}💠` : ''}${bonus} • СОБРАТЬ`;
    }
  },


  renderCitadelPins() {
    const wrap = this.dom['citadel-pins'];
    if (!wrap) return;
    wrap.innerHTML = '';
    const bState = this.ensureEmpire().buildings || {};
    const mineSt = this.ensureEmpire().mineStash;
    for (const bld of (FC.CONFIG.EMPIRE_BUILDINGS || [])) {
      const lv = bState[bld.id] || 0;
      const canUp = this.canUpgradeBuilding(bld.id);
      const hasMineLoot = bld.id === 'mines' && lv >= 1 && (mineSt.gold > 0 || mineSt.shards > 0);
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = `c-pin${lv > 0 ? ' built' : ''}${lv >= bld.maxLv ? ' maxed' : ''}${this.selectedBuilding === bld.id ? ' selected' : ''}`;
      pin.style.left = `${bld.x}%`;
      pin.style.top = `${bld.y}%`;
      pin.innerHTML = `
        <div class="c-pin-orb">
          ${bld.ico}
          ${canUp ? '<span class="c-pin-up-dot"></span>' : ''}
          ${hasMineLoot ? `<span class="c-pin-mine-dot">🪙</span>` : ''}
          <span class="c-pin-lv">${lv >= bld.maxLv ? 'MAX' : `Ур.${lv}`}</span>
        </div>
        <div class="c-pin-tag">${bld.short}</div>
      `;
      pin.addEventListener('click', () => {
        FC.AUDIO.clang(1.15);
        this.selectedBuilding = (this.selectedBuilding === bld.id) ? null : bld.id;
        this.renderCitadelPins();
        this.syncCitadelDrawer();
        this.syncMineBanner();
      });
      wrap.appendChild(pin);
    }
  },


  syncCitadelDrawer() {
    const dr = this.dom['citadel-drawer'];
    if (!dr) return;
    const bld = (FC.CONFIG.EMPIRE_BUILDINGS || []).find((x) => x.id === this.selectedBuilding);
    if (!bld) { dr.classList.remove('open'); return; }
    const lv = this.getBuildingLv(bld.id);
    const isMax = lv >= bld.maxLv;
    const levels = bld.levels || [];

    if (this.dom['cd-ico']) this.dom['cd-ico'].textContent = bld.ico;
    if (this.dom['cd-name']) this.dom['cd-name'].textContent = bld.name;
    if (this.dom['cd-lv']) this.dom['cd-lv'].textContent = lv === 0 ? `Ур. 0/${bld.maxLv} • Руины` : (isMax ? `Ур. ${lv}/${bld.maxLv} • МАКС` : `Ур. ${lv}/${bld.maxLv}`);
    if (this.dom['cd-summary']) this.dom['cd-summary'].textContent = bld.summary;

    // Unlocked mechanics list
    const ulEl = this.dom['cd-unlocked-list'];
    if (ulEl) {
      if (lv === 0) {
        ulEl.innerHTML = `<div class="cd-ul-empty">🧱 Фундамент в руинах. Построй Ур. 1, чтобы открыть первую механику!</div>`;
      } else {
        ulEl.innerHTML = levels.slice(0, lv).map((st, idx) =>
          `<div class="cd-ul-row"><b>✓ Ур.${idx + 1} «${st.name}»:</b> ${st.desc}</div>`
        ).join('');
      }
    }

    // Next level preview box
    const nxtEl = this.dom['cd-next-box'];
    const nxt = !isMax ? levels[lv] : null;
    if (nxtEl) {
      if (nxt) {
        nxtEl.className = 'cd-next-box';
        nxtEl.innerHTML = `<b>⬆ Ур.${lv + 1} «${nxt.name}»:</b> ${nxt.desc}`;
      } else {
        nxtEl.className = 'cd-next-box maxed';
        nxtEl.innerHTML = `<b>👑 Здание полностью восстановлено!</b> Все 5 уникальных механик активны.`;
      }
    }

    // Mines stash row inside Mines drawer
    const mineRow = this.dom['cd-mine-row'];
    if (mineRow) {
      if (bld.id === 'mines' && lv >= 1) {
        const tier = this.getMineTier();
        const st = this.ensureEmpire().mineStash;
        const hasLoot = st.gold > 0 || st.shards > 0;
        mineRow.style.display = 'flex';
        if (this.dom['cd-mine-info']) {
          this.dom['cd-mine-info'].textContent = `Копилка (${st.battles}/${tier.maxBattles} боёв): ${st.gold}🪙${st.shards ? ` + ${st.shards}💠` : ''}${tier.fullArt && st.battles >= tier.maxBattles ? ' + 🎁Артефакт!' : ''}`;
        }
        if (this.dom['btn-cd-mine-collect']) {
          this.dom['btn-cd-mine-collect'].disabled = !hasLoot;
          this.dom['btn-cd-mine-collect'].textContent = hasLoot ? '⛏️ СОБРАТЬ!' : 'ПУСТО';
        }
      } else {
        mineRow.style.display = 'none';
      }
    }

    // Build / Upgrade button
    const btnB = this.dom['btn-cd-build'];
    if (btnB) {
      if (isMax) {
        btnB.disabled = true;
        btnB.textContent = '✅ МАКС. УРОВЕНЬ';
      } else if (nxt && nxt.cost) {
        const em = this.ensureEmpire();
        const noG = this.meta.gold < nxt.cost.gold;
        const noS = this.meta.shards < nxt.cost.shards;
        const noSe = (em.seals || 0) < nxt.cost.seals;
        btnB.disabled = noG || noS || noSe;
        const verb = lv === 0 ? '🏗️ ПОСТРОИТЬ' : `⬆️ УР.${lv + 1}`;
        const parts = [`<span class="${noG ? 'cost-bad' : ''}">${nxt.cost.gold}🪙</span>`];
        if (nxt.cost.shards > 0) parts.push(`<span class="${noS ? 'cost-bad' : ''}">${nxt.cost.shards}💠</span>`);
        if (nxt.cost.seals > 0) parts.push(`<span class="${noSe ? 'cost-bad' : ''}">${nxt.cost.seals}🏅</span>`);
        btnB.innerHTML = `${verb}: ${parts.join(' ')}`;
      }
    }

    if (this.dom['btn-cd-jump']) this.dom['btn-cd-jump'].textContent = bld.jumpLbl || 'Открыть';
    dr.classList.add('open');
  },


  renderHubMap() {
    const curBoss = FC.CONFIG.BOSS_TIERS[this.meta.bossIdx] || FC.CONFIG.BOSS_TIERS[0];
    const diff = this.getDiff();
    const bloodExtra = this.hasDecree('blood_tax') ? 1 : 0;
    const isFirstClear = !(this.meta.firstClears && this.meta.firstClears[`${this.meta.bossIdx}_${this.meta.diffIdx}`]);
    const sealsReward = (curBoss.seals || 1) + (diff.lootShift > 0 ? 1 : 0) + bloodExtra + (isFirstClear ? 1 : 0);

    if (this.dom['map-badge']) this.dom['map-badge'].textContent = `АКТ ${this.meta.bossIdx + 1}/4 • ${(curBoss.provinceName || 'ПРОВИНЦИЯ').toUpperCase()}`;
    if (this.dom['map-boss-title']) this.dom['map-boss-title'].textContent = curBoss.name;
    if (this.dom['map-boss-img']) this.dom['map-boss-img'].src = FC.CONFIG.ASSETS[curBoss.asset] || FC.CONFIG.ASSETS.boss_lava;
    if (this.dom['map-showcase-glow']) this.dom['map-showcase-glow'].style.background = `radial-gradient(circle, ${curBoss.elemCol}77 0%, transparent 70%)`;
    if (this.dom['map-weak-tag']) this.dom['map-weak-tag'].textContent = `Уязв: ${curBoss.weakLbl}`;
    if (this.dom['map-seal-tag']) this.dom['map-seal-tag'].textContent = `🏅 +${sealsReward} ${isFirstClear ? '(+1 1-й захват!)' : (sealsReward === 1 ? 'Печать' : 'Печати')}`;
    if (this.dom['map-rec-tag']) this.dom['map-rec-tag'].textContent = `Рек. ${curBoss.recLv}`;
    if (this.dom['map-boss-hint']) this.dom['map-boss-hint'].innerHTML = curBoss.hint;
    if (this.dom['btn-map-tower']) {
      this.dom['btn-map-tower'].textContent = this.meta.towerBest > 0
        ? `🗼 БЕСКОНЕЧНАЯ БАШНЯ (Рекорд: Этаж ${this.meta.towerBest})`
        : '🗼 БЕСКОНЕЧНАЯ БАШНЯ (Каждые 5 эт. — 🏅 Печать)';
    }

    // 4-Act Boss Picker
    const bp = this.dom['map-boss-picker'];
    if (bp) {
      bp.innerHTML = '';
      FC.CONFIG.BOSS_TIERS.forEach((b, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bp-tab' + (idx === this.meta.bossIdx ? ' active' : '');
        btn.innerHTML = `
          ${this.meta.defeated[idx] ? '<span class="bp-done">✓</span>' : ''}
          <img src="${FC.CONFIG.ASSETS[b.asset]}" alt="${b.shortName}">
          <span>${b.shortName}</span>
          <span class="bp-rec">${b.recLv} • 🏅${b.seals || 1}</span>
        `;
        btn.addEventListener('click', () => {
          FC.AUDIO.clang(1.1);
          this.meta.bossIdx = idx;
          this.lastLoot = null;
          this.saveMeta();
          this.prepareWave(false);
          this.renderHubMap();
        });
        bp.appendChild(btn);
      });
    }

    // 3-Tier Difficulty Picker
    const dp = this.dom['map-diff-picker'];
    if (dp) {
      dp.innerHTML = '';
      FC.CONFIG.DIFFICULTIES.forEach((d, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `dp-btn ${d.cls}` + (idx === this.meta.diffIdx ? ' active' : '');
        btn.innerHTML = `<span>${d.name}</span><span class="dp-sub">${d.sub}${d.lootShift > 0 ? ' +1🏅' : ''}</span>`;
        btn.addEventListener('click', () => {
          FC.AUDIO.clang(1.1);
          this.meta.diffIdx = idx;
          this.saveMeta();
          this.prepareWave(false);
          this.renderHubMap();
        });
        dp.appendChild(btn);
      });
    }

    // Squad Power vs Recommended Power Bar
    const bar = this.dom['map-power-bar'];
    if (bar) {
      const sqP = this.calcSquadPower();
      const recP = this.getRecommendedPower(this.meta.bossIdx);
      const ratio = sqP / Math.max(1, recP);
      let cls = 'ok', lbl = '✅ ОТРЯД ГОТОВ';
      if (ratio < 0.78) { cls = 'bad'; lbl = '🔥 УСИЛЬ ОТРЯД'; }
      else if (ratio < 0.96) { cls = 'warn'; lbl = '⚠️ ВПРИТЫК'; }
      bar.style.display = 'flex';
      bar.innerHTML = `
        <span>⚡ Сила отряда: <span class="ov-pwr-val">${sqP}</span> / Рек: ${recP}</span>
        <span class="ov-pwr-badge ${cls}">${lbl}</span>
      `;
    }

    // Imperial Decrees Tactical Selector (Throne Spire Lv 1..5)
    const decBox = this.dom['map-decrees-box'];
    if (decBox) {
      const spLv = this.getBuildingLv('spire');
      const maxD = this.getMaxActiveDecrees();
      const activeD = this.ensureEmpire().activeDecrees.filter((id) => this.hasDecree(id));
      decBox.innerHTML = '';
      const head = document.createElement('div');
      head.className = 'md-head';
      head.innerHTML = `<span>👑 ИМПЕРСКИЕ УКАЗЫ (Шпиль Ур.${spLv})</span><span class="md-cap">${spLv > 0 ? `Активно: ${activeD.length}/${maxD}` : 'Закрыто'}</span>`;
      decBox.appendChild(head);

      if (spLv <= 0) {
        const er = document.createElement('div');
        er.className = 'md-empty-row';
        er.innerHTML = '<span>Построй <b>👑 Тронный Шпиль</b> в Цитадели, чтобы издавать тактические Указы перед походом!</span>';
        const jBtn = document.createElement('button');
        jBtn.type = 'button';
        jBtn.className = 'ws-cap-link';
        jBtn.textContent = '🏰 Шпиль →';
        jBtn.addEventListener('click', () => { FC.AUDIO.clang(1.1); this.jumpToCitadelBuilding('spire'); });
        er.appendChild(jBtn);
        decBox.appendChild(er);
      } else {
        const grid = document.createElement('div');
        grid.className = 'md-grid';
        for (const dec of (FC.CONFIG.EMPIRE_DECREES || [])) {
          const unlocked = spLv >= dec.reqLv;
          const isOn = unlocked && activeD.includes(dec.id);
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = `md-chip${isOn ? ' active' : ''}${!unlocked ? ' locked' : ''}`;
          chip.title = dec.desc;
          chip.innerHTML = `
            <span class="md-chip-top">${unlocked ? dec.ico : '🔒'} ${dec.name}${isOn ? ' ✓' : ''}</span>
            <span class="md-chip-sub">${unlocked ? dec.short : `Нужен Шпиль Ур.${dec.reqLv}`}</span>
          `;
          chip.addEventListener('click', () => this.toggleDecree(dec.id));
          grid.appendChild(chip);
        }
        decBox.appendChild(grid);
      }
    }
  },


  renderHubSquad() {
    if (this.dom['sq-sub-heroes']) this.dom['sq-sub-heroes'].classList.toggle('active', this.hubSquadSub === 'heroes');
    if (this.dom['sq-sub-anvil']) this.dom['sq-sub-anvil'].classList.toggle('active', this.hubSquadSub === 'anvil');
    const sticky = this.dom['hub-squad-sticky'];
    const body = this.dom['hub-squad-body'];
    if (!body) return;
    if (sticky) sticky.innerHTML = '';
    body.innerHTML = '';
    if (this.hubSquadSub === 'anvil') this.renderBarracksAnvil(body);
    else this.renderBarracksHeroes(body, sticky);
  },


  renderHubLoot() {
    if (!this.meta.unlocked[this.bEquipTarget]) this.bEquipTarget = this.meta.squad[0] || 'tank';
    const sticky = this.dom['hub-loot-sticky'];
    const body = this.dom['hub-loot-body'];
    if (!body) return;
    if (sticky) sticky.innerHTML = '';
    body.innerHTML = '';
    this.renderBarracksArtifacts(body, sticky);
  },


  renderCitadelCanvas(dt) {
    const ctx = this.citCtx;
    if (!ctx) return;
    const w = this.citW || 360, h = this.citH || 520;
    const emp = this.getEmpireProgress();
    const lv = emp.cur.lv || 0;
    const bState = this.ensureEmpire().buildings || {};

    // Update embers gently
    for (const em of this.citEmbers) {
      em.x += (em.vx + Math.sin(this.t * 1.6 + em.ph) * 8) * dt;
      em.y += em.vy * (0.7 + lv * 0.12) * dt;
      if (em.y < -12) { em.y = h + 10; em.x = Math.random() * w; }
      if (em.x < -10) em.x = w + 10;
      if (em.x > w + 10) em.x = -10;
    }

    // Update upgrade/collect bursts
    for (let i = this.citBursts.length - 1; i >= 0; i--) {
      this.citBursts[i].life += dt;
      if (this.citBursts[i].life >= this.citBursts[i].maxLife) this.citBursts.splice(i, 1);
    }

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const img = this.imgs[emp.cur.asset] || this.imgs.citadel_ruin;
    if (img) {
      const sc = Math.max(w / img.width, h / img.height);
      const dw = img.width * sc, dh = img.height * sc;
      ctx.drawImage(img, (w - dw) * 0.5, (h - dh) * 0.55, dw, dh);
    } else {
      ctx.fillStyle = '#160d22';
      ctx.fillRect(0, 0, w, h);
    }

    if (lv === 0) {
      ctx.fillStyle = 'rgba(18, 12, 32, 0.24)';
      ctx.fillRect(0, 0, w, h);
    }

    // PER-BUILDING LIVE VISUAL UPGRADES ON CITADEL CANVAS!
    // 1. Great Forge (56%, 74%): molten anvil aura + golden rune ring at Lv 3..5
    const fLv = bState.forge || 0;
    if (fLv > 0 || lv > 0) {
      const ax = w * 0.56, ay = h * 0.74;
      const pulse = 0.85 + Math.sin(this.t * 3.6) * 0.15;
      const rad = (54 + (fLv * 18) + lv * 8) * pulse;
      const ag = ctx.createRadialGradient(ax, ay, 6, ax, ay, rad);
      ag.addColorStop(0, fLv >= 4 ? 'rgba(255, 224, 90, 0.55)' : 'rgba(255, 120, 25, 0.38)');
      ag.addColorStop(1, 'rgba(255, 90, 0, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(ax, ay, rad, 0, Math.PI * 2); ctx.fill();
      if (fLv >= 3) {
        ctx.strokeStyle = fLv >= 5 ? 'rgba(255, 236, 130, 0.72)' : 'rgba(255, 160, 48, 0.52)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.ellipse(ax, ay + 12, 36 + fLv * 5, 12 + fLv * 1.5, 0, this.t * 1.2, this.t * 1.2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 2. Hall of Heroes (24%, 42%): warm garrison torchlight + cyan banner aura
    const hLv = bState.hall || 0;
    if (hLv > 0) {
      const hx = w * 0.24, hy = h * 0.42;
      const pulse = 0.85 + Math.sin(this.t * 4.2 + 1) * 0.15;
      const hr = (34 + hLv * 10) * pulse;
      const hg = ctx.createRadialGradient(hx, hy, 4, hx, hy, hr);
      hg.addColorStop(0, hLv >= 4 ? 'rgba(92, 242, 255, 0.45)' : 'rgba(255, 175, 65, 0.35)');
      hg.addColorStop(1, 'rgba(92, 242, 255, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
    }

    // 3. Ore Mines (24%, 66%): golden magma ore vein pulse + extra shimmer when tribute ready!
    const mLv = bState.mines || 0;
    if (mLv > 0) {
      const mx = w * 0.24, my = h * 0.66;
      const hasSt = this.hasMineTributeReady();
      const pulse = 0.82 + Math.sin(this.t * (hasSt ? 6.5 : 3.2)) * 0.18;
      const mr = (34 + mLv * 9 + (hasSt ? 14 : 0)) * pulse;
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, mr);
      mg.addColorStop(0, mLv >= 3 ? 'rgba(110, 241, 255, 0.45)' : 'rgba(255, 210, 65, 0.42)');
      mg.addColorStop(1, 'rgba(255, 180, 30, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    }

    // 4. Artifact Workshop (78%, 55%): orbiting arcane purple/cyan rune shards
    const wLv = bState.workshop || 0;
    if (wLv > 0) {
      const wx = w * 0.78, wy = h * 0.55;
      const wg = ctx.createRadialGradient(wx, wy, 4, wx, wy, 36 + wLv * 9);
      wg.addColorStop(0, 'rgba(217, 77, 255, 0.42)');
      wg.addColorStop(1, 'rgba(160, 40, 255, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(wx, wy, 36 + wLv * 9, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < wLv; k++) {
        const ang = this.t * 2.2 + (k / wLv) * Math.PI * 2;
        const ox = wx + Math.cos(ang) * 26, oy = wy + Math.sin(ang) * 14;
        ctx.fillStyle = k % 2 ? '#7ce2ff' : '#e88cff';
        ctx.beginPath(); ctx.arc(ox, oy, 2.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 5. Throne Spire (42%, 24%): vertical imperial golden sunbeam & crown halo
    const sLv = bState.spire || 0;
    if (sLv > 0 || lv >= 4) {
      const sx = w * 0.42, sy = h * 0.24;
      const pulse = 0.8 + Math.sin(this.t * 4.5) * 0.2;
      const sRad = (48 + sLv * 14) * pulse;
      const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, sRad);
      sg.addColorStop(0, (sLv >= 4 || lv >= 5) ? 'rgba(255, 232, 120, 0.58)' : 'rgba(255, 175, 60, 0.36)');
      sg.addColorStop(1, 'rgba(255, 160, 50, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, sRad, 0, Math.PI * 2); ctx.fill();
      if (sLv >= 2) {
        const bw = 12 + sLv * 4;
        const bg2 = ctx.createLinearGradient(sx, sy, sx, 0);
        bg2.addColorStop(0, `rgba(255, 224, 102, ${0.14 + sLv * 0.05})`);
        bg2.addColorStop(1, 'rgba(255, 224, 102, 0)');
        ctx.fillStyle = bg2;
        ctx.fillRect(sx - bw, 0, bw * 2, sy);
      }
    }

    // Construction / Collection Shockwave Rings
    for (const br of this.citBursts) {
      const u = Math.min(1, br.life / br.maxLife);
      const fade = Math.max(0, 1 - u);
      const bx = w * (br.xPct / 100), by = h * (br.yPct / 100);
      const rad = 16 + u * 96;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = br.col || '#ffe066';
      ctx.lineWidth = Math.max(1.5, 6 * fade);
      ctx.beginPath(); ctx.arc(bx, by, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, 3 * fade);
      ctx.beginPath(); ctx.arc(bx, by, rad * 0.65, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Floating ash (Lv 0) or glowing forge sparks (Lv 1..5)
    for (let i = 0; i < this.citEmbers.length; i++) {
      const em = this.citEmbers[i];
      ctx.globalAlpha = em.a * (0.65 + 0.35 * Math.sin(this.t * 4 + em.ph));
      if (lv === 0 && fLv === 0) {
        ctx.fillStyle = i % 3 === 0 ? '#ff944d' : '#b7a4c9';
      } else if (lv >= 4 || fLv >= 4) {
        ctx.fillStyle = i % 2 === 0 ? '#ffe066' : '#ff7b1c';
      } else {
        ctx.fillStyle = i % 2 === 0 ? '#ffae3b' : '#ff6a14';
      }
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.s * (lv >= 3 ? 0.9 : 0.72), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  },


  renderPostBattleAdvisor() {
    const el = this.dom['ov-advisor'];
    if (!el) return;
    const opts = [];

    // 1. Claimable Quests (free instant resources!)
    const qReady = this.countClaimableQuests();
    if (qReady > 0) {
      opts.push({
        prio: 100, cls: 'adv-gold', ico: '🏆',
        title: `Забрать награды Заданий (${qReady} шт.)`,
        desc: 'Бесплатное золото, осколки и Печати Провинций',
        cost: 'ЗАБРАТЬ',
        action: () => this.openBarracks('quests')
      });
    }

    // 2. Mines Tribute Ready
    if (this.hasMineTributeReady()) {
      const st = this.ensureEmpire().mineStash;
      const tier = this.getMineTier();
      const isFull = tier && st.battles >= tier.maxBattles;
      opts.push({
        prio: isFull ? 96 : 75, cls: isFull ? 'adv-gold' : 'adv-hot', ico: '⛏️',
        title: isFull ? 'Шахты полны! Собери дань' : 'Собрать добычу из Рудных Шахт',
        desc: `Накоплено ${st.battles}/${tier ? tier.maxBattles : 4} боёв${tier && tier.fullArt && isFull ? ' + 🎁Артефакт!' : ''}`,
        cost: `+${st.gold}🪙${st.shards ? `+${st.shards}💠` : ''}`,
        action: () => {
          this.dom['stage-overlay'].classList.remove('open');
          this.openHub('citadel');
          this.collectMineTribute();
        }
      });
    }

    // 3. Best Affordable Empire Building (Lv 0->1 prioritized so player builds early!)
    const blds = (FC.CONFIG.EMPIRE_BUILDINGS || [])
      .filter((b) => this.canUpgradeBuilding(b.id))
      .sort((a, b) => this.getBuildingLv(a.id) - this.getBuildingLv(b.id));
    if (blds.length > 0) {
      const b = blds[0];
      const lv = this.getBuildingLv(b.id);
      const nxt = b.levels[lv];
      const costStr = `${nxt.cost.gold}🪙${nxt.cost.shards ? `+${nxt.cost.shards}💠` : ''}${nxt.cost.seals ? `+${nxt.cost.seals}🏅` : ''}`;
      opts.push({
        prio: lv === 0 ? 92 : 84, cls: 'adv-hot', ico: b.ico,
        title: `${lv === 0 ? 'Построить' : 'Улучшить'}: ${b.name} Ур.${lv + 1}`,
        desc: nxt.name,
        cost: costStr,
        action: () => {
          this.dom['stage-overlay'].classList.remove('open');
          this.jumpToCitadelBuilding(b.id);
        }
      });
    }

    // 4. Best Squad Hero Upgrade (Perk milestones Lv 3/6/10 first, else cheapest)
    const hallCap = this.getHallLevelCap();
    const heroUpCands = [];
    for (const hid of this.meta.squad) {
      const lv = this.meta.heroLevels[hid] || 1;
      if (lv >= hallCap || lv >= FC.CONFIG.MAX_HERO_LV) continue;
      const c = this.heroLevelCost(lv);
      if (this.meta.gold >= c) {
        const cfg = FC.CONFIG.HERO_ROSTER.find((x) => x.id === hid);
        const isPerk = [3, 6, 10].includes(lv + 1);
        heroUpCands.push({ hid, cfg, lv, c, isPerk });
      }
    }
    heroUpCands.sort((a, b) => (b.isPerk - a.isPerk) || (a.c - b.c));
    if (heroUpCands.length > 0) {
      const hu = heroUpCands[0];
      opts.push({
        prio: hu.isPerk ? 90 : 78, cls: hu.isPerk ? 'adv-gold' : '', ico: '⬆️',
        title: `${hu.cfg.name} → Ур.${hu.lv + 1}${hu.isPerk ? ' (✨ ПЕРК!)' : ''}`,
        desc: hu.isPerk ? 'Откроет новый боевой перк героя' : 'Усилит HP, ATK и Силу Отряда',
        cost: `${hu.c}🪙`,
        action: () => {
          this.bHeroId = hu.hid;
          this.hubSquadSub = 'heroes';
          this.dom['stage-overlay'].classList.remove('open');
          this.openHub('squad');
        }
      });
    } else {
      // Check if an unlocked hero is recruitable now
      const hallLv = this.getBuildingLv('hall');
      const recH = FC.CONFIG.HERO_ROSTER.find((h) => !this.meta.unlocked[h.id] && hallLv >= (h.reqHallLv || 0) && this.meta.gold >= h.unlockGold && this.meta.shards >= h.unlockShards);
      if (recH) {
        opts.push({
          prio: 88, cls: 'adv-gold', ico: '🔓',
          title: `Нанять героя: ${recH.name}`,
          desc: recH.role,
          cost: `${recH.unlockGold}🪙+${recH.unlockShards}💠`,
          action: () => {
            this.bHeroId = recH.id;
            this.hubSquadSub = 'heroes';
            this.dom['stage-overlay'].classList.remove('open');
            this.openHub('squad');
          }
        });
      }
    }

    // 5. Enhance Equipped Artifact OR Reforge / Craft in Workshop
    const wsCap = this.getWorkshopEnhCap();
    const enhCands = [];
    for (const hid of this.meta.squad) {
      const eq = this.meta.equip[hid] || {};
      for (const uid of [eq.weapon, eq.talisman]) {
        if (!uid) continue;
        const art = this.meta.inventory.find((a) => a.uid === uid);
        if (!art || (art.enh || 0) >= wsCap || (art.enh || 0) >= FC.CONFIG.MAX_ART_ENH) continue;
        const ec = this.artEnhanceCost(art);
        if (this.meta.gold >= ec.gold && this.meta.shards >= ec.shards) {
          enhCands.push({ hid, art, ec, st: this.getArtStats(art) });
        }
      }
    }
    enhCands.sort((a, b) => a.ec.gold - b.ec.gold);
    if (enhCands.length > 0) {
      const ea = enhCands[0];
      opts.push({
        prio: 76, cls: '', ico: '🔮',
        title: `Заточить ${ea.st.name} → +${(ea.art.enh || 0) + 1}`,
        desc: '60% вложений вернутся при распылении',
        cost: `${ea.ec.gold}🪙${ea.ec.shards ? `+${ea.ec.shards}💠` : ''}`,
        action: () => {
          this.bEquipTarget = ea.hid;
          this.bArtFilter = 'all';
          this.dom['stage-overlay'].classList.remove('open');
          this.openHub('loot');
        }
      });
    } else if (this.meta.gold >= FC.CONFIG.CRAFT_ART_COST) {
      opts.push({
        prio: 68, cls: '', ico: '📦',
        title: 'Выковать Артефакт в Мастерской',
        desc: this.getBuildingLv('workshop') >= 1 ? 'Доступен выбор слота ковки' : 'Усилит слот оружия или талисмана',
        cost: `${FC.CONFIG.CRAFT_ART_COST}🪙`,
        action: () => {
          this.dom['stage-overlay'].classList.remove('open');
          this.openHub('loot');
        }
      });
    }

    opts.sort((a, b) => b.prio - a.prio);
    const top = opts.slice(0, 3);
    if (!top.length) { el.style.display = 'none'; return; }

    el.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'adv-head';
    head.innerHTML = `<span>🧭 КУДА ВЛОЖИТЬСЯ (${this.meta.gold}🪙 • ${this.meta.shards}💠 • ${this.ensureEmpire().seals}🏅)</span><span class="adv-sub">1 тап →</span>`;
    el.appendChild(head);

    const list = document.createElement('div');
    list.className = 'adv-list';
    for (const op of top) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `adv-btn ${op.cls}`;
      btn.innerHTML = `
        <div class="adv-left">
          <span class="adv-ico">${op.ico}</span>
          <div class="adv-txt">
            <div class="adv-title">${op.title}</div>
            <div class="adv-desc">${op.desc}</div>
          </div>
        </div>
        <span class="adv-cost">${op.cost}</span>
      `;
      btn.addEventListener('click', () => { FC.AUDIO.clang(1.15); op.action(); });
      list.appendChild(btn);
    }
    el.appendChild(list);
    el.style.display = 'flex';
  },


  showOverlay(mode) {
    this.ovMode = mode;
    if (mode === 'start') {
      this.openHub('citadel');
      return;
    }
    const ov = this.dom['stage-overlay'];
    ov.classList.add('open');
    this.dom['ov-showcase'].style.display = 'none';
    if (this.dom['btn-ov-tut']) this.dom['btn-ov-tut'].style.display = 'none';
    if (this.dom['btn-ov-bestiary']) this.dom['btn-ov-bestiary'].style.display = 'none';
    this.dom['boss-picker'].style.display = 'none';
    this.dom['diff-picker'].style.display = 'none';
    this.dom['ov-acts-wrap'].style.display = 'flex';
    this.dom['run-map-bar'].style.display = 'none';
    this.dom['run-choices'].style.display = 'none';

    const curBoss = FC.CONFIG.BOSS_TIERS[this.meta.bossIdx];
    const lt = this.lastLoot;
    const lootEl = this.dom['ov-loot'];
    lootEl.style.display = 'none';
    const showTowerLoss = mode === 'lose' && lt && lt.wasTower;

    const btnBar = this.dom['btn-ov-barracks'];
    const canUpg = this.canAffordSquadTab() || this.canAffordLootTab();
    const qReady = this.countClaimableQuests();
    btnBar.className = qReady > 0 ? 'gbtn gbtn-gold' : 'gbtn gbtn-purple';
    btnBar.textContent = qReady > 0 ? `🏆 ЗАДАНИЯ (${qReady})` : (canUpg ? '⚔️ ОТРЯД (⚡)' : '⚔️ ОТРЯД');

    if (mode === 'win' && lt) {
      if (this.dom['ov-power-bar']) this.dom['ov-power-bar'].style.display = 'none';
      this.renderCombatBreakdown(lt, true);
      this.renderPostBattleAdvisor();
      const sealStr = lt.seals ? ` • +${lt.seals} 🏅${lt.firstClearBonus ? ' (1-й захват!)' : ''}` : '';
      this.dom['ov-badge'].textContent = `ПОБЕДА! +${lt.gold} 🪙 • +${lt.shards} 💠${sealStr}`;
      this.dom['ov-title'].textContent = `${curBoss.name} ПОВЕРЖЕН!`;
      if (lt.art) {
        const st = this.getArtStats(lt.art);
        const sLine = st.slot === 'weapon' ? `⚔️+${st.atk} • 💠+${st.poisePct}% • 🎯+${st.critPct}%` : `❤️+${st.hp} • 🛡️+${st.startShield} • ⚡+${st.ragePct}%`;
        lootEl.className = `ov-loot ${st.rar.cls}`;
        lootEl.innerHTML = `
          <div class="ov-loot-ico">${st.icon}</div>
          <div class="ov-loot-info">
            <div class="ov-loot-name ${st.rar.col}">🎁 ${st.name} (${st.rar.name})</div>
            <div class="ov-loot-stat">${sLine}</div>
          </div>
        `;
        lootEl.style.display = 'flex';
      }
      const hasNext = this.meta.bossIdx < FC.CONFIG.BOSS_TIERS.length - 1;
      const emp = this.getEmpireProgress();
      const mineNote = (lt.mineAdd && lt.mineAdd.gold > 0)
        ? `<br><span style="color:#7cffad;">⛏️ В копилку Шахт: +${lt.mineAdd.gold}🪙${lt.mineAdd.shards ? ` +${lt.mineAdd.shards}💠` : ''} (${lt.mineAdd.battles}/${lt.mineAdd.maxBattles})</span>`
        : '';
      this.dom['ov-desc'].innerHTML = `Твой ранг: <b>${emp.cur.title}</b> (🏅 ${emp.seals}). Вернись в <b>🏰 Цитадель</b> или иди дальше!${mineNote}`;
      this.dom['btn-ov-go'].textContent = hasNext ? '⚔ СЛЕДУЮЩИЙ АКТ →' : '⚔ НОВЫЙ ПОХОД';
    } else {
      if (this.dom['ov-power-bar']) this.dom['ov-power-bar'].style.display = 'none';
      this.renderCombatBreakdown(lt, false);
      this.renderPostBattleAdvisor();
      const gl = lt ? lt.gold : 0, sh = lt ? lt.shards : 0;
      this.dom['ov-badge'].textContent = showTowerLoss
        ? `🗼 БАШНЯ • ЭТАЖ ${lt.towerFloor} • +${gl} 🪙${sh ? ' +' + sh + ' 💠' : ''}`
        : `ОТРЯД ПАЛ • +${gl} 🪙${sh ? ' • +' + sh + ' 💠' : ''}`;
      this.dom['ov-title'].textContent = showTowerLoss ? `${lt.enemyName} ОСТАНОВИЛ ВАС` : `${curBoss.name} СИЛЬНЕЕ!`;
      const mLoss = (lt && lt.mineAdd && lt.mineAdd.gold > 0)
        ? `<div style="color:#7cffad;font-size:9.2px;margin-top:2px;">⛏️ В копилку Шахт: +${lt.mineAdd.gold}🪙 (${lt.mineAdd.battles}/${lt.mineAdd.maxBattles})</div>`
        : '';
      this.dom['ov-desc'].innerHTML = ((showTowerLoss && lt.towerNewRecord) ? `<span class="tower-rec-badge">🏆 НОВЫЙ РЕКОРД БАШНИ: ЭТАЖ ${this.meta.towerBest}!</span>${lt.towerMutator ? ` <span style="font-size:9px;color:#df85ff;">(${lt.towerMutator})</span>` : ''}` : (showTowerLoss && lt.towerMutator ? `<span style="font-size:9px;color:#df85ff;">Модификатор этажа: ${lt.towerMutator}</span>` : '')) + mLoss;
      if (canUpg && qReady === 0) {
        btnBar.className = 'gbtn gbtn-green';
        btnBar.textContent = '⚔️ УСИЛИТЬСЯ!';
      }
      this.dom['btn-ov-go'].textContent = '↻ РЕВАНШ';
    }
  }
});
