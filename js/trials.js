/* ============================================================================
   TRIALS — Forge of Colossi v5.2 (Expeditions, Endless Tower, Tutorial)
   ============================================================================ */
window.FC = window.FC || {};
FC.GAME = FC.GAME || {};

Object.assign(FC.GAME, {


  // ===== INTERACTIVE 15-SECOND 3-STEP TUTORIAL =====
  startTutorial() {
    this.tut.active = true;
    this.tut.step = 1;
    this.grid = Array(12).fill(null);
    this.cellHazards = Array(12).fill(null);
    this.grid[5] = { type: 'hammer', level: 1, tempered: false };
    this.grid[6] = { type: 'hammer', level: 1, tempered: false };
    this.tut.targetCell = 6;
    if (this.boss) { this.boss.state = 'idle'; this.boss.timer = 0; }
    this.setTutUI(true);
    this.updateTutorialPrompt();
    this.renderGrid();
    this.syncCrucibleUI();
    this.syncHUD();
  },


  setTutUI(active) {
    if (this.dom['tut-bar']) this.dom['tut-bar'].classList.toggle('show', active);
    if (this.dom['btn-forge']) this.dom['btn-forge'].classList.toggle('tut-dim', active);
    if (this.dom['crucible-slot']) this.dom['crucible-slot'].classList.toggle('tut-dim', active);
    if (this.dom['ult-dock']) this.dom['ult-dock'].classList.toggle('tut-dim', active);
  },


  updateTutorialPrompt() {
    if (!this.tut.active) return;
    const lbl = this.dom['tut-step-lbl'];
    const msg = this.dom['tut-msg'];
    if (this.tut.step === 1) {
      lbl.textContent = 'ШАГ 1/3';
      msg.textContent = 'Перетащи один Молот на другой → выкуешь ★2!';
    } else if (this.tut.step === 2) {
      lbl.textContent = 'ШАГ 2/3';
      msg.textContent = 'Теперь перетащи Молот ★2 на Берсерка (центр)!';
    } else if (this.tut.step === 3) {
      lbl.textContent = 'ШАГ 3/3';
      msg.textContent = 'Босс замахнулся! Брось Щит в Босса — ПАРИРУЙ!';
    }
  },


  advanceTutorial(toStep, mergedCellIdx = -1) {
    if (!this.tut.active) return;
    if (toStep === 2 && this.tut.step === 1) {
      this.tut.step = 2;
      this.tut.targetCell = mergedCellIdx >= 0 ? mergedCellIdx : this.grid.findIndex((x) => x && x.level >= 2);
      this.updateTutorialPrompt();
      this.renderGrid();
    } else if (toStep === 3 && this.tut.step === 2) {
      this.tut.step = 3;
      this.grid[5] = { type: 'shield', level: 1, tempered: false };
      this.tut.targetCell = 5;
      if (this.boss) {
        this.boss.state = 'winding';
        this.boss.timer = 0;
        this.dom['boss-warning'].textContent = '🟥 ЗАМАХ! Брось Щит в Босса!';
        this.dom['boss-warning'].classList.add('show');
        FC.AUDIO.boss();
      }
      this.updateTutorialPrompt();
      this.renderGrid();
    } else if (toStep === 4) {
      this.finishTutorial(false);
    }
  },


  finishTutorial(skipped = false) {
    this.tut.active = false;
    this.tut.step = 0;
    this.tut.targetCell = -1;
    this.meta.tutDone = true;
    this.saveMeta();
    this.setTutUI(false);
    const fillTypes = ['hammer', 'shield', 'spear', 'bomb'];
    let added = 0;
    for (let i = 0; i < 12 && added < 4; i++) {
      if (!this.grid[i]) {
        this.grid[i] = { type: fillTypes[added % 4], level: 1, tempered: false };
        added++;
      }
    }
    if (this.boss && this.boss.state === 'winding') {
      this.boss.state = 'idle';
      this.boss.timer = 0;
      this.dom['boss-warning'].classList.remove('show');
    }
    this.renderGrid();
    this.syncHUD();
    this.announce(skipped ? '⚔️ В БОЙ! Мерджи ★2+ и вооружай Героев!' : '🎉 ОТЛИЧНО! ТЫ ОСВОИЛ КУЗНЮ — ДОБЕЙ ВРАГА!', '#6dff9e');
  },


  pickTowerMutator(floor) {
    if (floor < 2) return null;
    const pool = FC.CONFIG.TOWER_MUTATORS || [];
    if (!pool.length) return null;
    if (!Array.isArray(this.run.mutatorOrder) || this.run.mutatorOrder.length !== pool.length) {
      this.run.mutatorOrder = pool.map((m) => m.id).sort(() => Math.random() - 0.5);
    }
    const id = this.run.mutatorOrder[(floor - 2) % this.run.mutatorOrder.length];
    return pool.find((m) => m.id === id) || pool[0];
  },


  startNewRun(actIdx) {
    this.run = {
      active: true,
      mode: 'act',
      floor: 1,
      actIdx: actIdx,
      step: 0,
      relics: [],
      mutator: null,
      mutatorOrder: [],
      towerStartBest: this.meta.towerBest || 0,
      heroHpRatios: null,
      bonusDmgMult: 1.0,
      enemyHpMult: 1.0,
      startTwoStar: false,
      magnetAcc: 0,
      pendingElite: false,
      curEvent: null
    };
    this.renderRelicStrip();
    this.prepareWave(true);
  },


  startTowerRun() {
    this.run = {
      active: true,
      mode: 'tower',
      floor: 1,
      actIdx: 0,
      step: 0,
      relics: [],
      mutator: null,
      mutatorOrder: (FC.CONFIG.TOWER_MUTATORS || []).map((m) => m.id).sort(() => Math.random() - 0.5),
      towerStartBest: this.meta.towerBest || 0,
      heroHpRatios: null,
      bonusDmgMult: 1.0,
      enemyHpMult: 1.0,
      startTwoStar: false,
      magnetAcc: 0,
      pendingElite: false,
      curEvent: null
    };
    this.renderRelicStrip();
    this.prepareWave(true);
    this.announce('🗼 БЕСКОНЕЧНАЯ БАШНЯ! ЭТАЖ 1 — КАЖДЫЙ 5-Й ЭТАЖ БОСС!', '#df85ff');
  },


  saveRunHeroHp() {
    const map = {};
    this.heroes.forEach((h) => { map[h.id] = h.alive ? Math.max(0.05, h.hp / h.maxHp) : 0; });
    this.run.heroHpRatios = map;
  },


  renderRelicStrip() {
    const el = this.dom['relic-strip'];
    if (!el) return;
    el.innerHTML = '';
    for (const dec of (FC.CONFIG.EMPIRE_DECREES || [])) {
      if (!this.hasDecree(dec.id)) continue;
      const dc = document.createElement('button');
      dc.type = 'button';
      dc.className = 'relic-chip decree-chip';
      dc.textContent = `👑 ${dec.ico}`;
      dc.title = `Имперский Указ «${dec.name}»: ${dec.desc}`;
      dc.addEventListener('click', () => this.announce(`👑 ${dec.name}: ${dec.desc}`, '#ffe066'));
      el.appendChild(dc);
    }
    if (this.run && this.run.active && this.run.mode === 'tower' && this.run.mutator) {
      const m = this.run.mutator;
      const mc = document.createElement('button');
      mc.type = 'button';
      mc.className = 'relic-chip mut-chip';
      mc.textContent = `${m.ico} ${m.name}`;
      mc.title = `Модификатор этажа: ${m.desc}`;
      mc.addEventListener('click', () => this.announce(`${m.ico} ЭТАЖ ${this.run.floor}: ${m.desc}`, '#df85ff'));
      el.appendChild(mc);
    }
    for (const rid of this.run.relics) {
      const r = FC.CONFIG.RUN_RELICS.find((x) => x.id === rid);
      if (!r) continue;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'relic-chip';
      chip.textContent = r.ico;
      chip.title = `${r.name}: ${r.desc}`;
      chip.addEventListener('click', () => this.announce(`${r.ico} ${r.name}: ${r.desc}`, '#ffe066'));
      el.appendChild(chip);
    }
  },


  renderRunMap() {
    const bar = this.dom['run-map-bar'];
    if (!bar) return;
    if (!this.run.active) { bar.style.display = 'none'; return; }
    bar.style.display = 'flex';
    bar.innerHTML = '';
    if (this.run.mode === 'tower') {
      const blockStart = Math.floor((this.run.floor - 1) / 5) * 5 + 1;
      for (let i = 0; i < 5; i++) {
        const fl = blockStart + i;
        const ico = fl % 5 === 0 ? '👹' : fl % 3 === 0 ? '🏕️' : '⚔️';
        const nd = document.createElement('div');
        nd.className = 'rm-node' + (fl < this.run.floor ? ' done' : fl === this.run.floor ? ' cur' : '');
        nd.innerHTML = `<span>${fl < this.run.floor ? '✓' : ico}</span><span>Эт.${fl}</span>`;
        bar.appendChild(nd);
      }
      return;
    }
    FC.CONFIG.RUN_STEPS.forEach((st, idx) => {
      const nd = document.createElement('div');
      nd.className = 'rm-node' + (idx < this.run.step ? ' done' : idx === this.run.step ? ' cur' : '');
      nd.innerHTML = `<span>${idx < this.run.step ? '✓' : st.ico}</span><span>${st.lbl}</span>`;
      bar.appendChild(nd);
    });
  },


  endWave(victory) {
    if (this.ended) return;
    this.ended = true;
    this.running = false;
    this.dom['boss-warning'].classList.remove('show');
    this.dom['fever-vignette'].classList.remove('active', 'enraged');
    if (victory) {
      this.hitStop = 0.09; this.shake = 14;
      this.flashScreen();
      FC.AUDIO.win();
      const isBigBoss = (this.run.active && this.run.mode === 'tower') ? (this.run.floor % 5 === 0) : (!this.run.active || this.run.step >= 4);
      const bloodBonus = this.hasDecree('blood_tax') && isBigBoss;
      const goldMult = (this.hasRelic('gold_greed') ? 1.40 : 1.0) * (bloodBonus ? 1.50 : 1.0);
      const rewardGold = Math.round(this.boss.gold * goldMult);
      const mineAdd = this.depositMineTribute(true, isBigBoss);
      const rewardShards = this.boss.shards;
      this.meta.gold += rewardGold;
      this.meta.shards += rewardShards;
      if (this.ensureEmpire().activeDecrees.some((id) => this.hasDecree(id))) {
        this.recordStat('decreeWins', 1);
      }
      if (this.boss && this.boss.id) this.recordEnemyKill(this.boss.id);

      const diff = this.getDiff();
      const baseW = this.boss.lootWeights || [40, 38, 16, 6];
      const shiftedW = diff.lootShift === 2 ? [0, 25, 45, 30] : diff.lootShift === 1 ? [15, 40, 32, 13] : baseW;

      if (this.run.active && this.run.mode === 'tower') {
        this.saveRunHeroHp();
        if (this.run.floor > (this.meta.towerBest || 0)) {
          this.meta.towerBest = this.run.floor;
          this.checkQuestToasts();
        }
        const isBossFloor = this.run.floor % 5 === 0;
        const rewardSeals = isBossFloor ? (1 + (bloodBonus ? 1 : 0)) : 0;
        if (rewardSeals > 0) this.awardSeals(rewardSeals);
        const droppedArt = isBossFloor ? this.rollArtifact(this.run.floor >= 10 ? [0, 15, 48, 37] : [0, 30, 48, 22]) : null;
        this.lastLoot = { gold: rewardGold, shards: rewardShards, seals: rewardSeals, art: droppedArt, isBossFloor };
        this.saveMeta();
        this.showRelicDraft(() => this.advanceRunStep());
      } else if (this.run.active && this.run.step < 4) {
        this.saveRunHeroHp();
        const droppedArt = (this.run.step === 3 || this.run.pendingElite) ? this.rollArtifact(shiftedW) : null;
        this.lastLoot = { gold: rewardGold, shards: rewardShards, art: droppedArt };
        this.saveMeta();
        this.showRelicDraft(() => this.advanceRunStep());
      } else {
        const droppedArt = this.rollArtifact(shiftedW);
        const actId = this.run.active ? this.run.actIdx : this.meta.bossIdx;
        if (!this.meta.firstClears) this.meta.firstClears = {};
        const fcKey = `${actId}_${this.meta.diffIdx}`;
        const isFirstClear = !this.meta.firstClears[fcKey];
        if (isFirstClear) this.meta.firstClears[fcKey] = true;
        const rewardSeals = (this.boss.seals || 1) + (diff.lootShift > 0 ? 1 : 0) + (bloodBonus ? 1 : 0) + (isFirstClear ? 1 : 0);
        this.awardSeals(rewardSeals);
        this.meta.defeated[actId] = true;
        this.run.active = false;
        this.renderRelicStrip();
        this.lastLoot = {
          gold: rewardGold, shards: rewardShards, seals: rewardSeals, firstClearBonus: isFirstClear, art: droppedArt, mineAdd,
          stats: this.battleStats ? { ...this.battleStats, heroDmg: { ...this.battleStats.heroDmg } } : null,
          bossHpPctLeft: 0,
          squadPower: this.calcSquadPower(),
          recPower: this.getRecommendedPower(this.run.active ? this.run.actIdx : this.meta.bossIdx)
        };
        this.saveMeta();
        this.showOverlay('win');
      }
    } else {
      FC.AUDIO.fail();
      const consGold = Math.round(this.boss.gold * 0.35);
      const consShards = (this.boss && this.boss.hp / this.boss.maxHp < 0.60) ? 1 : 0;
      this.meta.gold += consGold;
      this.meta.shards += consShards;
      const mineAdd = this.depositMineTribute(false);
      this.lastLoot = {
        mineAdd,
        gold: consGold, shards: consShards, art: null,
        wasTower: this.run.active && this.run.mode === 'tower',
        towerFloor: this.run.floor || 1,
        towerNewRecord: Boolean(this.run.active && this.run.mode === 'tower' && (this.meta.towerBest || 0) > (this.run.towerStartBest || 0)),
        towerMutator: this.run.mutator ? `${this.run.mutator.ico} ${this.run.mutator.name}` : '',
        enemyName: this.boss ? this.boss.name : '',
        enemyAsset: this.boss ? this.boss.asset : 'boss_lava',
        enemyWeak: this.boss ? this.boss.weakLbl : '',
        enemyHint: this.boss ? this.boss.hint : '',
        stats: this.battleStats ? { ...this.battleStats, heroDmg: { ...this.battleStats.heroDmg } } : null,
        bossHpPctLeft: this.boss ? Math.round((this.boss.hp / Math.max(1, this.boss.maxHp)) * 100) : 0,
        squadPower: this.calcSquadPower(),
        recPower: this.getRecommendedPower(this.run.active ? this.run.actIdx : this.meta.bossIdx)
      };
      this.run.active = false;
      this.renderRelicStrip();
      this.saveMeta();
      this.showOverlay('lose');
    }
    this.syncHUD();
  },


  advanceRunStep() {
    if (this.run.mode === 'tower') {
      this.run.floor++;
      if (this.run.floor % 3 === 0) {
        this.showCampEventOverlay();
      } else {
        this.dom['stage-overlay'].classList.remove('open');
        this.prepareWave(true);
      }
      return;
    }
    this.run.step++;
    this.run.pendingElite = false;
    if (this.run.step === 1) {
      this.showForkOverlay();
    } else if (this.run.step === 2) {
      this.showCampEventOverlay();
    } else {
      this.dom['stage-overlay'].classList.remove('open');
      this.prepareWave(true);
    }
  },


  showRelicDraft(onPicked) {
    const ov = this.dom['stage-overlay'];
    ov.classList.add('open');
    if (this.dom['ov-power-bar']) this.dom['ov-power-bar'].style.display = 'none';
    if (this.dom['ov-breakdown']) this.dom['ov-breakdown'].style.display = 'none';
    if (this.dom['ov-advisor']) this.dom['ov-advisor'].style.display = 'none';
    this.dom['ov-showcase'].style.display = 'none';
    this.dom['btn-ov-tut'].style.display = 'none';
    if (this.dom['btn-ov-bestiary']) this.dom['btn-ov-bestiary'].style.display = 'none';
    this.dom['boss-picker'].style.display = 'none';
    this.dom['diff-picker'].style.display = 'none';
    this.dom['ov-acts-wrap'].style.display = 'none';
    this.dom['ov-loot'].style.display = 'none';
    this.renderRunMap();

    this.dom['ov-badge'].textContent = this.run.mode === 'tower' ? `🗼 ЭТАЖ ${this.run.floor} ПРОЙДЕН! +${this.lastLoot ? this.lastLoot.gold : 0} 🪙` : `КОМНАТА ПРОЙДЕНА! +${this.lastLoot ? this.lastLoot.gold : 0} 🪙`;
    this.dom['ov-title'].textContent = 'ВЫБЕРИ 1 ИЗ 3 РЕЛИКВИЙ';
    if (this.run.mode === 'tower') {
      const nxtFl = this.run.floor + 1;
      const nxtMut = this.pickTowerMutator(nxtFl);
      const sealNote = (this.lastLoot && this.lastLoot.seals) ? `<div>🏅 <b>+${this.lastLoot.seals} Печать Провинций</b> за Босса Башни!</div>` : '';
      const artNote = sealNote + ((this.lastLoot && this.lastLoot.art) ? `<div>🎁 <b>Сундук Босса Башни:</b> ${this.getArtStats(this.lastLoot.art).name} (${this.getArtStats(this.lastLoot.art).rar.name})!</div>` : '');
      const mutNote = nxtMut ? `<div class="tower-mut-box" style="margin-top:5px;"><b>Этаж ${nxtFl} • ${nxtMut.ico} ${nxtMut.name}:</b> ${nxtMut.desc}</div>` : '';
      this.dom['ov-desc'].innerHTML = `${artNote}Выбери Реликвию на следующий этаж!${mutNote}`;
    } else {
      this.dom['ov-desc'].innerHTML = 'Реликвия действует <b>до конца Похода</b> и складывается в комбо!';
    }

    const avail = FC.CONFIG.RUN_RELICS.filter((r) => !this.run.relics.includes(r.id)).sort(() => Math.random() - 0.5).slice(0, 3);
    const ch = this.dom['run-choices'];
    ch.innerHTML = '';
    ch.style.display = 'flex';
    avail.forEach((rel) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-card ch-relic';
      btn.innerHTML = `<div class="ch-ico">${rel.ico}</div><div class="ch-body"><div class="ch-title">${rel.name}</div><div class="ch-desc">${rel.desc}</div></div>`;
      btn.addEventListener('click', () => {
        FC.AUDIO.loot();
        this.run.relics.push(rel.id);
        this.renderRelicStrip();
        onPicked();
      });
      ch.appendChild(btn);
    });
  },


  showForkOverlay() {
    const ov = this.dom['stage-overlay'];
    ov.classList.add('open');
    if (this.dom['ov-power-bar']) this.dom['ov-power-bar'].style.display = 'none';
    if (this.dom['ov-breakdown']) this.dom['ov-breakdown'].style.display = 'none';
    if (this.dom['ov-advisor']) this.dom['ov-advisor'].style.display = 'none';
    this.dom['ov-showcase'].style.display = 'none';
    this.dom['btn-ov-tut'].style.display = 'none';
    if (this.dom['btn-ov-bestiary']) this.dom['btn-ov-bestiary'].style.display = 'none';
    this.dom['boss-picker'].style.display = 'none';
    this.dom['diff-picker'].style.display = 'none';
    this.dom['ov-acts-wrap'].style.display = 'none';
    this.dom['ov-loot'].style.display = 'none';
    this.renderRunMap();

    this.dom['ov-badge'].textContent = `ПОХОД • РАЗВИЛКА (2/5)`;
    this.dom['ov-title'].textContent = 'ВЫБЕРИ ПУТЬ';
    this.dom['ov-desc'].innerHTML = 'Рискнуть ради <b>Реликвии + Артефакта</b> или перевести дух в <b>Лагере</b>?';

    const ch = this.dom['run-choices'];
    ch.innerHTML = '';
    ch.style.display = 'flex';
    [
      { cls: 'ch-elite', ico: '⚔️', title: 'Элитный Страж (+Реликвия и Артефакт)', desc: 'Бой сложнее, но даёт доп. Реликвию, Артефакт и +1 💠 Осколок.', act: () => { this.run.pendingElite = true; ov.classList.remove('open'); this.prepareWave(true); } },
      { cls: 'ch-camp',  ico: '🏕️', title: 'Полевой Лагерь (+45% HP отряду)', desc: 'Безопасный привал: восстанавливает 45% HP и поднимает павших.', act: () => {
        if (this.run.heroHpRatios) Object.keys(this.run.heroHpRatios).forEach((k) => { this.run.heroHpRatios[k] = Math.min(1, (this.run.heroHpRatios[k] || 0.3) + 0.45); });
        FC.AUDIO.upgrade();
        this.advanceRunStep();
      }}
    ].forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `choice-card ${opt.cls}`;
      btn.innerHTML = `<div class="ch-ico">${opt.ico}</div><div class="ch-body"><div class="ch-title">${opt.title}</div><div class="ch-desc">${opt.desc}</div></div>`;
      btn.addEventListener('click', opt.act);
      ch.appendChild(btn);
    });
  },


  showCampEventOverlay() {
    const ov = this.dom['stage-overlay'];
    ov.classList.add('open');
    if (this.dom['ov-power-bar']) this.dom['ov-power-bar'].style.display = 'none';
    if (this.dom['ov-breakdown']) this.dom['ov-breakdown'].style.display = 'none';
    if (this.dom['ov-advisor']) this.dom['ov-advisor'].style.display = 'none';
    this.dom['ov-showcase'].style.display = 'none';
    this.dom['btn-ov-tut'].style.display = 'none';
    if (this.dom['btn-ov-bestiary']) this.dom['btn-ov-bestiary'].style.display = 'none';
    this.dom['boss-picker'].style.display = 'none';
    this.dom['diff-picker'].style.display = 'none';
    this.dom['ov-acts-wrap'].style.display = 'none';
    this.dom['ov-loot'].style.display = 'none';
    this.renderRunMap();

    const ev = FC.CONFIG.CAMP_EVENTS[Math.floor(Math.random() * FC.CONFIG.CAMP_EVENTS.length)];
    this.dom['ov-badge'].textContent = this.run.mode === 'tower' ? `🗼 БАШНЯ • ПРИВАЛ (ЭТАЖ ${this.run.floor})` : `ПОХОД • СОБЫТИЕ (3/5)`;
    this.dom['ov-title'].textContent = ev.title;
    this.dom['ov-desc'].innerHTML = ev.desc;

    const ch = this.dom['run-choices'];
    ch.innerHTML = '';
    ch.style.display = 'flex';
    ev.choices.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `choice-card ${opt.cls}`;
      btn.innerHTML = `<div class="ch-ico">${opt.ico}</div><div class="ch-body"><div class="ch-title">${opt.title}</div><div class="ch-desc">${opt.desc}</div></div>`;
      btn.addEventListener('click', () => {
        FC.AUDIO.clang(1.2);
        if (opt.id === 'heal' || opt.id === 'refuse') {
          const add = opt.id === 'heal' ? 0.50 : 0.30;
          if (this.run.heroHpRatios) Object.keys(this.run.heroHpRatios).forEach((k) => { this.run.heroHpRatios[k] = Math.min(1, (this.run.heroHpRatios[k] || 0.3) + add); });
          this.advanceRunStep();
        } else if (opt.id === 'sharpen') {
          this.run.bonusDmgMult *= 1.20;
          this.advanceRunStep();
        } else if (opt.id === 'pact') {
          this.meta.gold += 180;
          this.run.enemyHpMult *= 1.22;
          const avail = FC.CONFIG.RUN_RELICS.filter((r) => !this.run.relics.includes(r.id));
          if (avail.length) this.run.relics.push(avail[Math.floor(Math.random() * avail.length)].id);
          this.saveMeta();
          this.renderRelicStrip();
          this.advanceRunStep();
        } else if (opt.id === 'twostar') {
          this.run.startTwoStar = true;
          this.advanceRunStep();
        } else if (opt.id === 'buyrelic') {
          if (this.meta.gold >= 120) {
            this.meta.gold -= 120;
            this.saveMeta();
            this.showRelicDraft(() => this.advanceRunStep());
          } else {
            this.announce('НЕ ХВАТАЕТ 120 🪙!', '#ff6677');
          }
        }
      });
      ch.appendChild(btn);
    });
  }
});
