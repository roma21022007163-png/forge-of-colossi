/* ============================================================================
   COMBAT — Forge of Colossi v5.2 (Arena, Anvil 4x3, Boss AI, 60 FPS Renderer)
   ============================================================================ */
window.FC = window.FC || {};
FC.GAME = FC.GAME || {};

Object.assign(FC.GAME, {

  buildHeroesFromSquad() {
    const built = this.meta.squad.map((hid, slotIdx) => {
      const comp = this.getHeroComputed(hid);
      const pos = FC.CONFIG.SLOTS[slotIdx];
      let hpVal = comp.hp;
      if (this.run.active && this.run.heroHpRatios && typeof this.run.heroHpRatios[hid] === 'number') {
        const r = this.run.heroHpRatios[hid];
        hpVal = r <= 0 ? Math.max(1, Math.round(comp.hp * 0.30)) : Math.max(1, Math.round(comp.hp * r));
      }
      if (this.hasRelic('phoenix_ember')) hpVal = Math.min(comp.hp, hpVal + Math.round(comp.hp * 0.18));
      const shCap = Math.round(comp.hp * (FC.CONFIG.SHIELD_CAP_RATIO || 0.45));
      let shVal = this.hasDecree('iron_guard')
        ? shCap
        : Math.min(shCap, comp.startShield + (this.hasRelic('iron_vanguard') ? 180 : 0) + (this.hasMutator('iron_floor') ? 200 : 0));
      const uCd = Math.max(5, (comp.cfg.ultCd || 12) - (this.hasRelic('fury_drum') ? 2.5 : 0));
      const baseCh = this.calcWpnCharges(1, false);
      const startCh = Math.min(baseCh, 3 + slotIdx);
      return {
        ...comp.cfg,
        ultCd: uCd,
        slotIdx,
        lv: comp.lv,
        rx: pos.rx, ry: pos.ry, scale: pos.scale,
        hp: hpVal,
        maxHp: comp.hp,
        shield: shVal,
        rage: this.getBuildingLv('hall') >= 4 ? 35 : 0,
        ultCdLeft: 0,
        atk: comp.atk,
        ultScale: comp.ultScale,
        poisePct: comp.poisePct,
        critPct: comp.critPct + (this.hasRelic('crit_edge') ? 18 : 0),
        ragePct: comp.ragePct,
        regen: comp.regen,
        regenAcc: 0,
        atkCount: 0,
        angelUsed: false,
        oathUsed: false,
        ironSaveUsed: false,
        cdLeft: 0.65 + slotIdx * 0.25,
        equippedWpn: { type: comp.cfg.matchWpn, level: 1, tempered: false, charges: startCh, maxCharges: baseCh },
        thornT: 0,
        lunge: 0, dashT: 0, swingT: 0, hitFlash: 0, alive: true
      };
    });

    const tank = built.find((h) => h.id === 'tank');
    if (tank && tank.lv >= 6) {
      built.forEach((h) => this.addHeroShield(h, 180));
    }
    return built;
  },


  prepareWave(startImmediately = true) {
    this.resize();
    this.heroes = this.buildHeroesFromSquad();

    const diff = this.getDiff();
    const isTower = this.run.active && this.run.mode === 'tower';
    const actIdx = isTower ? ((Math.floor((this.run.floor - 1) / 5)) % 4) : (this.run.active ? this.run.actIdx : this.meta.bossIdx);
    const actBoss = FC.CONFIG.BOSS_TIERS[actIdx] || FC.CONFIG.BOSS_TIERS[0];
    if (isTower) {
      this.run.mutator = this.pickTowerMutator(this.run.floor);
      this.renderRelicStrip();
    } else {
      this.run.mutator = null;
    }
    const towerScale = isTower ? (0.85 + (this.run.floor - 1) * 0.18) : 1.0;
    const mutHpM = this.hasMutator('gold_vein') ? 1.18 : 1.0;
    const mutAtkM = this.hasMutator('hot_crucible') ? 1.15 : 1.0;
    const mutPoiseM = this.hasMutator('iron_floor') ? 1.20 : 1.0;
    const mutGoldM = this.hasMutator('gold_vein') ? 1.50 : 1.0;
    const mutShardAdd = this.hasMutator('gold_vein') ? 1 : 0;
    const dHpM = (isTower ? towerScale : diff.hpMult) * (this.run.enemyHpMult || 1.0) * mutHpM;
    const decAtkM = this.hasDecree('blood_tax') ? 1.20 : 1.0;
    const dAtkM = (isTower ? (0.85 + (this.run.floor - 1) * 0.10) : diff.atkMult) * mutAtkM * decAtkM;
    const dGoldM = (isTower ? (0.9 + (this.run.floor - 1) * 0.14) : diff.goldMult) * mutGoldM;

    const dPoiseM = (isTower ? (0.95 + (this.run.floor - 1) * 0.08) : (diff.poiseMult || 1.0)) * mutPoiseM;
    let bc = {
      ...actBoss,
      hp: Math.round(actBoss.hp * dHpM),
      poise: Math.round(actBoss.poise * dPoiseM),
      atk: Math.round(actBoss.atk * dAtkM),
      specialDmg: Math.round(actBoss.specialDmg * dAtkM),
      gold: Math.round(actBoss.gold * dGoldM),
      shards: actBoss.shards + (isTower ? (1 + (this.run.floor % 5 === 0 ? Math.min(4, Math.floor(this.run.floor / 5)) : 0) + mutShardAdd) : diff.shardBonus)
    };
    let isBossNode = isTower ? (this.run.floor % 5 === 0) : (!this.run.active || this.run.step >= 4);
    if (!isBossNode) {
      const pool = isTower ? ['golem', 'goblin', 'lich'] : (this.run.step === 0 ? ['golem', 'goblin'] : this.run.step === 1 ? ['golem', 'lich'] : ['lich', 'golem', 'goblin']);
      const eKey = pool[(isTower ? this.run.floor : (actIdx + this.run.step)) % pool.length];
      const et = FC.CONFIG.ENEMY_TEMPLATES[eKey];
      const eliteMult = (!isTower && this.run.step === 3) ? 1.25 : this.run.pendingElite ? 1.15 : 1.0;
      const eHp = Math.round(actBoss.hp * et.hpMult * eliteMult * dHpM);
      const ePoise = Math.round(actBoss.poise * et.poiseMult);
      bc = {
        ...actBoss,
        id: et.id,
        weakWpn: et.weakWpn,
        weakLbl: et.weakLbl,
        name: ((this.run.step === 3 || this.run.pendingElite) ? '💀 ' : '') + et.name,
        asset: et.asset,
        bg: et.bg || actBoss.bg,
        arenaFx: et.arenaFx || actBoss.arenaFx || 'lava',
        hp: eHp,
        poise: ePoise,
        atk: Math.round(actBoss.atk * et.atkMult * eliteMult * dAtkM),
        specialDmg: Math.round(actBoss.specialDmg * et.specialDmgMult * dAtkM),
        windup: et.windup,
        idle: et.idle,
        autoCd: et.autoCd || 2.6,
        enrageSec: et.enrageSec,
        gold: Math.round(actBoss.gold * (this.run.step === 3 || this.run.pendingElite ? 0.55 : 0.38) * dGoldM),
        shards: ((this.run.step === 3 || this.run.pendingElite || isTower) ? 1 : 0) + mutShardAdd,
        archetype: et.archetype,
        pattern: et.pattern,
        phase2Pattern: null,
        elemCol: et.elemCol,
        elemGlow: et.elemGlow,
        nodes: et.nodes,
        hint: et.hint,
        isMiniboss: true
      };
    }
    this.boss = {
      ...bc,
      maxHp: bc.hp,
      poise: bc.poise,
      maxPoise: bc.poise,
      basePoise: bc.poise,
      flightPoise: 0,
      maxFlightPoise: Math.round(bc.poise * 0.48),
      parts: { shield: true, horn: true, core: true },
      phase2Done: false,
      state: 'idle',
      windupKind: 'normal',
      timer: 0.4,
      autoAtkTimer: 1.6,
      breakCount: 0,
      poiseImmuneT: 0,
      armorHitsLeft: 0,
      castDur: 4.3,
      breakDur: FC.CONFIG.BREAK_DURS[0],
      breakExtended: false,
      chillT: 0,
      heroChillT: 0,
      acidT: 0,
      bleedStacks: 0,
      bleedT: 0,
      bleedAcc: 0,
      bleedBase: 95,
      enrageLeft: Math.max(35, bc.enrageSec - (this.hasMutator('blood_arena') ? 10 : 0)),
      enraged: false,
      cycleCount: 0,
      cryoBarrier: 0,
      markT: 0,
      markMult: 2.0,
      flyY: 0,
      kneel: 0,
      hitFlash: 0, recoil: 0, lunge: 0, smokeAcc: 0
    };

    this.minions = []; this.projs = []; this.boulders = [];
    this.waves = []; this.debris = []; this.slashes = [];
    this.bolts = []; this.rings = []; this.beams = []; this.particles = []; this.floats = [];
    this.crucible = null;
    this.forgeMaxEnergy = this.maxForgeEnergy();
    this.forgeEnergy = this.forgeMaxEnergy + (this.hasDecree('mobilize') ? 2 : 0);
    this.forgeRegenAcc = 0; this.autoDropAcc = 0; this.voidCurseAcc = 0;
    this.hitStop = 0; this.shake = 0;

    this.fever = 0; this.feverActiveT = 0;
    this.combo = 0; this.comboDecayT = 0;
    this.giveCount = 0;
    this.dom['fever-vignette'].classList.remove('active', 'enraged');
    this.dom['boss-hud'].classList.remove('broken-hud');

    this.grid = Array(12).fill(null);
    this.cellHazards = Array(12).fill(null);
    const starter = ['hammer', 'shield', 'hammer', 'shield', 'spear', 'bomb'];
    const forgeLv4 = this.getBuildingLv('forge') >= 4;
    starter.forEach((tp, i) => {
      const isForgeStart = forgeLv4 && i < 2;
      const isEventTwo = this.run.startTwoStar && (forgeLv4 ? i === 2 : i < 2);
      this.grid[i] = { type: tp, level: (isForgeStart || isEventTwo) ? 2 : 1, tempered: isForgeStart };
    });
    if (startImmediately && this.hasMutator('frost_heal')) this.cellHazards[7] = { kind: 'ice', hp: 2 };

    this.resetBattleStats();
    this.running = startImmediately;
    this.ended = false;
    this.dom['boss-warning'].classList.remove('show');

    ['shield', 'horn', 'core'].forEach((k, i) => {
      const el = this.dom[`node-${k}`];
      if (el) el.textContent = bc.nodes[i];
    });
    this.syncArmorNodes();
    this.syncUltDock();
    if (startImmediately && (!this.meta.tutDone || this.tut.forcedReplay) && this.run.mode === 'act' && this.run.step === 0) {
      this.tut.forcedReplay = false;
      this.startTutorial();
    } else {
      this.setTutUI(false);
      this.renderGrid();
      this.syncCrucibleUI();
      this.syncHUD();
      if (startImmediately) this.announce(`⚔️ ${bc.name} — ${bc.weakLbl || 'В БОЙ!'}`, bc.elemGlow);
    }
  },


  findFreeAnvilCell() {
    for (let i = 0; i < 12; i++) {
      if (!this.grid[i] && (!this.cellHazards[i] || this.cellHazards[i].kind === 'lava')) return i;
    }
    return -1;
  },


  clientToArena(cx, cy) {
    const r = this.canvas.getBoundingClientRect();
    return { x: cx - r.left, y: cy - r.top };
  },


  // ===== BOSS POISE, STANCES & ANTI-STUNLOCK BREAK =====
  damagePoise(amt, isRanged = false, sourceHero = null) {
    const b = this.boss;
    if (!b || b.hp <= 0 || this.ended) return;
    if (b.state === 'broken') return;
    if (b.poiseImmuneT > 0 && b.state !== 'flying') return;
    const pMult = sourceHero ? (1 + (sourceHero.poisePct || 0) / 100) : 1.0;
    const finalP = Math.round(amt * pMult * (this.hasRelic('titan_poise') ? 1.25 : 1.0));

    if (b.state === 'flying') {
      if (!isRanged) return;
      b.flightPoise = Math.max(0, b.flightPoise - finalP);
      if (b.flightPoise <= 0) this.triggerBossBreak('💥 ДРАКОН СБИТ В СЛОМ!');
      return;
    }
    b.poise = Math.max(0, b.poise - finalP);
    if (b.poise <= 0) this.triggerBossBreak('💥 СЛОМ БОССА!');
  },


  breakBossArmor(msg = '💥 ПАНЦИРЬ РАСКОЛОТ! +1⚡ И -35 СТОЙК.!') {
    const b = this.boss;
    if (!b || b.state !== 'armor') return;
    b.state = 'idle';
    b.timer = 0;
    b.armorHitsLeft = 0;
    this.dom['boss-warning'].classList.remove('show');
    FC.AUDIO.parry();
    this.hitStop = 0.055;
    this.shake = 12;
    const bp = this.bossPos();
    this.spawnArmorDebris(bp.x - 24, bp.y, 'shield');
    this.spawnRing(bp.x - 10, bp.y, '#7ce2ff', 20, 108, 0.40, 'break');
    this.spawnParticles(bp.x, bp.y, '#7ce2ff', 28);
    if (this.battleStats) this.battleStats.armorBreaks++;
    this.recordStat('armorBreaks', 1);
    this.addForgeEnergy(1);
    this.heroes.forEach((hr) => this.addHeroRage(hr, 12));
    this.damageBoss(850, '#7ce2ff', 'ПАНЦИРЬ СЛОМАН!', true, true);
    this.damagePoise(35, true);
    this.announce(msg, '#7ce2ff');
  },


  interruptBossCast(msg = '⚡ КАСТ СБИТ! +2⚡ И 🔥СТАЛЬ!') {
    const b = this.boss;
    if (!b || b.state !== 'casting') return;
    b.state = 'idle';
    b.timer = 0;
    this.dom['boss-warning'].classList.remove('show');
    FC.AUDIO.parry();
    this.hitStop = 0.055;
    this.shake = 11;
    const bp = this.bossPos();
    this.spawnRing(bp.x, bp.y, '#ffe066', 18, 96, 0.36, 'nova');
    this.spawnParticles(bp.x, bp.y, '#ffe066', 24);
    if (this.battleStats) this.battleStats.interrupts++;
    this.recordStat('interrupts', 1);
    this.addForgeEnergy(this.hasMutator('storm_tower') ? 3 : 2);
    const punish = this.hasDecree('punish');
    this.dropSkillSteel(punish ? 2 : 1, true);
    this.damageBoss(560, '#ffe066', 'СБИТИЕ!', true, true);
    const pChunk = Math.round(b.maxPoise * (punish ? 0.90 : 0.45));
    this.announce(punish ? '👑 КАРА: СБИТИЕ ×2 СТОЙК. И ★2🔥!' : msg, '#ffe066');
    this.damagePoise(pChunk, true);
  },


  triggerBossBreak(msg) {
    const b = this.boss;
    if (!b || b.hp <= 0) return;
    b.breakCount = (b.breakCount || 0) + 1;
    if (this.battleStats) this.battleStats.breaks++;
    this.recordStat('breaks', 1);
    const durs = FC.CONFIG.BREAK_DURS || [3.6, 2.5, 1.8, 1.4];
    const baseDur = durs[Math.min(b.breakCount - 1, durs.length - 1)];
    b.state = 'broken';
    b.windupKind = 'normal';
    b.timer = 0;
    b.breakDur = baseDur + (this.hasRelic('frost_break') ? 0.8 : 0);
    b.breakExtended = false;
    b.poise = 0;
    b.poiseImmuneT = 0;
    b.flightPoise = 0;
    b.armorHitsLeft = 0;
    b.cryoBarrier = 0;
    b.heroChillT = 0;
    this.dom['boss-warning'].classList.remove('show');
    this.dom['boss-hud'].classList.add('broken-hud');

    this.hitStop = 0.070;
    this.shake = 13;
    this.flashScreen();
    FC.AUDIO.poiseBreak();
    const bp = this.bossPos();
    this.spawnRing(bp.x, bp.y, '#ffe066', 24, 132, 0.46, 'break');
    this.spawnRing(bp.x, bp.y, '#6ef1ff', 14, 96, 0.38, 'ring');
    this.spawnParticles(bp.x, bp.y, '#ffe066', 30);
    this.spawnParticles(bp.x, bp.y, '#40b8ff', 20);
    this.slashes.push({ x: bp.x - 10, y: bp.y, a: -0.35, r: 90, col: '#ffe066', life: 0.38, maxLife: 0.38 });

    this.addFever(16, true);
    this.heroes.forEach((hr) => this.addHeroRage(hr, 15));
    const brMult = this.hasRelic('frost_break') ? FC.CONFIG.BREAK_DMG_MULT_FROST : FC.CONFIG.BREAK_DMG_MULT;
    this.announce(`${msg} #${b.breakCount} (×${brMult} • ${b.breakDur.toFixed(1)}с)`, '#ffe066');
  },


  // ===== FEVER & COMBO =====
  addFever(amt, bumpCombo = true) {
    if (bumpCombo) {
      this.combo = Math.min(20, this.combo + 1);
      this.comboDecayT = 4.2;
    }
    if (this.feverActiveT > 0) return;
    const comboMult = 1 + Math.min(0.6, this.combo * 0.05);
    this.fever = Math.min(100, this.fever + amt * comboMult);
    if (this.fever >= 100) {
      this.fever = 100;
      this.feverActiveT = 5.5;
      if (!this.boss.enraged) this.dom['fever-vignette'].classList.add('active');
      this.hitStop = 0.045; this.shake = 9;
      this.flashScreen();
      FC.AUDIO.fever();
      const fLv5 = this.getBuildingLv('forge') >= 5;
      this.announce(fLv5 ? '🔥🔥 ВЕЧНОЕ ПЛАМЯ! ЖАР ГОРНА + ★3🔥 СТАЛЬ!' : '🔥🔥 ЖАР ГОРНА! ×1.3 КРИТ И ★2🔥 РУДА (5.5с)!', '#ffe066');
      const em = this.findFreeAnvilCell();
      if (em !== -1) {
        const pool = ['hammer', 'shield', 'spear', 'bomb'];
        this.grid[em] = { type: pool[Math.floor(Math.random() * pool.length)], level: fLv5 ? 3 : 2, tempered: true };
        this.renderGrid();
      }
    }
  },


  // ===== ACTIVE HERO ULTIMATES =====
  triggerHeroUltimate(hr) {
    hr.rage = 0;
    hr.ultCdLeft = hr.ultCd || 12;
    const bp = this.bossPos();
    const hx = hr.rx * this.w, hy = hr.ry * this.h;
    const uSc = hr.ultScale || 1.0;

    FC.AUDIO.ult();
    this.showUltCutin(hr);
    this.hitStop = 0.055;
    this.shake = 12;
    this.flashScreen();
    this.spawnRing(hx, hy, hr.ultCol, 16, 86, 0.40, 'nova');
    this.spawnParticles(hx, hy, hr.ultCol, 24);
    this.addFever(12, true);

    if (hr.id === 'tank') {
      const shAmt = Math.round(320 * (1 + (hr.lv - 1) * 0.09));
      for (const al of this.heroes) {
        if (!al.alive) continue;
        this.addHeroShield(al, al === hr ? shAmt : Math.round(shAmt * 0.70));
        al.hp = Math.min(al.maxHp, al.hp + Math.round(al.maxHp * 0.12));
      }
      hr.thornT = 6.0;
      hr.lunge = 1.0;
      const p10 = this.hasPerk(hr, 10);
      this.damageBoss(Math.round(520 * uSc * (p10 ? 1.30 : 1)), '#ffe066', 'ЭГИДА!', true, false, hr);
      this.damagePoise(Math.round(32 * (p10 ? 1.35 : 1)), false, hr);
      this.spawnBeam({ kind: 'aegis_dome', x: this.w * 0.24, y: this.h * 0.72, r: 92, col: '#ffe066', dur: 0.75 });
      this.spawnRing(bp.x - 16, bp.y, '#ffe066', 20, 108, 0.42, 'parry');
      this.slashes.push({ x: bp.x - 16, y: bp.y, a: -0.3, r: 74, col: '#ffe066', life: 0.34, maxLife: 0.34 });
      this.announce(`🛡️ ${hr.ultName}! +${shAmt} ЩИТ И ШИПЫ!`, '#ffe066');
    } else if (hr.id === 'berserk') {
      hr.dashT = 0.48;
      const lowM = (this.hasPerk(hr, 6) && hr.hp / hr.maxHp < 0.55) ? 1.30 : 1.0;
      const dmg = Math.round(1150 * uSc * lowM);
      this.damageBoss(dmg, '#ff7b1c', 'ВИХРЬ!', true, false, hr);
      this.damagePoise(36, false, hr);
      if (this.hasPerk(hr, 3)) {
        this.boss.bleedStacks = Math.min(3, this.boss.bleedStacks + 2);
        this.boss.bleedT = 4.0;
        this.boss.bleedBase = Math.round(85 * uSc);
      }
      if (this.hasPerk(hr, 6)) {
        const heal = Math.round(dmg * 0.14);
        hr.hp = Math.min(hr.maxHp, hr.hp + heal);
        this.spawnFloat(hx, hy - 34, `+${heal}`, '#5cff9d', false);
      }
      for (let k = 0; k < 5; k++) {
        this.slashes.push({
          x: bp.x - 20 + (k - 2) * 14, y: bp.y - 14 + (k % 2) * 24,
          a: -1.0 + k * 0.65, r: 62, col: k % 2 ? '#ffe066' : '#ff4d1c',
          life: 0.28 + k * 0.04, maxLife: 0.34
        });
      }
      this.spawnBeam({ kind: 'vortex', x: bp.x - 14, y: bp.y, r: 74, col: '#ff551c', glow: '#ffe066', dur: 0.62 });
      this.spawnRing(bp.x - 14, bp.y, '#ff7b1c', 22, 116, 0.42, 'nova');
      this.announce(`🔥 ${hr.ultName}! ЯРОСТНАЯ СЕРИЯ ТОПОРОВ!`, '#ff9436');
    } else if (hr.id === 'mage') {
      if (this.boss.cryoBarrier > 0) this.shatterCryoBarrier(2);
      if (this.boss.state === 'casting') this.interruptBossCast();
      const p10 = this.hasPerk(hr, 10);
      this.damageBoss(Math.round(880 * uSc * (p10 ? 1.22 : 1)), '#5cf2ff', 'ШТОРМ!', true, true, hr);
      this.damagePoise(Math.round(42 * (p10 ? 1.40 : 1)), true, hr);
      if (p10) this.heroes.forEach((al) => { if (al !== hr) this.addHeroRage(al, 10); });
      this.spawnBeam({ kind: 'pillar', x: bp.x, y: bp.y, w: 52, col: '#5cf2ff', glow: '#ffffff', dur: 0.56 });
      this.spawnRing(bp.x, bp.y + 18, '#5cf2ff', 18, 122, 0.44, 'ring');
      for (let k = 0; k < 5; k++) {
        this.bolts.push({ kind: 'sky', x: bp.x + (k - 2) * 24, life: 0.36, maxLife: 0.36, col: '#5cf2ff' });
      }
      this.clearAllThreats('#5cf2ff');
      this.announce(`⚡ ${hr.ultName}! СБИТИЕ КАСТА И УГРОЗ!`, '#5cf2ff');
    } else if (hr.id === 'valkyrie') {
      hr.dashT = 0.38;
      if (this.boss.cryoBarrier > 0) this.shatterCryoBarrier(2);
      if (this.boss.state === 'casting') this.interruptBossCast();
      this.boss.markT = this.hasPerk(hr, 3) ? 6.0 : 4.5;
      this.boss.markMult = this.hasPerk(hr, 3) ? 1.95 : 1.75;
      const brkBonus = (this.hasPerk(hr, 10) && this.boss.state === 'broken') ? 1.40 : 1.0;
      if (this.hasPerk(hr, 10) && this.boss.state === 'broken') hr.ultCdLeft = Math.max(2, hr.ultCdLeft - 3);
      this.damageBoss(Math.round(980 * uSc * brkBonus), '#ffd84d', 'ВАЛЬГАЛЛА!', true, true, hr);
      this.damagePoise(46, true, hr);
      this.spawnBeam({ kind: 'spear_beam', sx: hx, sy: hy - 24, tx: bp.x + 28, ty: bp.y + 12, col: '#ffd84d', glow: '#ffffff', dur: 0.54 });
      this.spawnRing(bp.x, bp.y, '#ffd84d', 18, 114, 0.42, 'nova');
      this.slashes.push({ x: bp.x - 14, y: bp.y - 8, a: -0.25, r: 84, col: '#ffd84d', life: 0.36, maxLife: 0.36 });
      this.announce(`🪽 ${hr.ultName}! МЕТКА ×${this.boss.markMult} + СНОС СТОЙКОСТИ!`, '#ffd84d');
    } else if (hr.id === 'alchemist') {
      if (this.boss.cryoBarrier > 0) this.shatterCryoBarrier(2);
      if (this.boss.state === 'armor') this.breakBossArmor('💣 АЛХИМИК РАСПЛАВИЛ ПАНЦИРЬ!');
      if (this.hasPerk(hr, 3)) this.boss.acidT = 5.0;
      this.damageBoss(Math.round(920 * uSc), '#ff6b2b', 'КАТАКЛИЗМ!', true, true, hr);
      this.damagePoise(46, true, hr);
      this.clearAllThreats('#ff8833');
      const p10 = this.hasPerk(hr, 10);
      this.cellHazards = this.cellHazards.map((hz) => (hz && (hz.kind === 'ice' || p10) ? null : hz));
      if (p10) this.addFever(22, false);
      this.renderGrid();
      this.spawnBeam({ kind: 'fireball', x: bp.x - 10, y: bp.y, r: 96, col: '#ff551c', glow: '#ffe066', dur: 0.58 });
      this.spawnRing(bp.x - 10, bp.y, '#7cff66', 24, 128, 0.46, 'ring');
      this.spawnParticles(bp.x, bp.y, '#ff7b1c', 30);
      this.announce(`💣 ${hr.ultName}! ВЗРЫВ БРОНИ И ЧИСТКА НАКОВАЛЬНИ!`, '#ff944d');
    } else if (hr.id === 'priestess') {
      let revived = 0;
      for (const al of this.heroes) {
        if (!al.alive) {
          al.alive = true;
          al.hp = Math.round(al.maxHp * 0.55);
          al.shield = Math.round(al.maxHp * 0.22);
          revived++;
        } else {
          al.hp = Math.min(al.maxHp, al.hp + Math.round(al.maxHp * 0.40));
          this.addHeroShield(al, Math.round(170 * (1 + (hr.lv - 1) * 0.08)));
        }
        this.spawnParticles(al.rx * this.w, al.ry * this.h, '#5cff9d', 16);
      }
      this.boss.heroChillT = 0;
      this.cellHazards = this.cellHazards.map((hz) => (hz && hz.kind === 'void' ? null : hz));
      this.renderGrid();
      this.damageBoss(Math.round(620 * uSc), '#5cff9d', 'СВЕТ!', true, true, hr);
      this.damagePoise(34, true, hr);
      for (const al of this.heroes) {
        if (al.alive) {
          this.spawnBeam({ kind: 'sanctuary', x: al.rx * this.w, y: al.ry * this.h, w: 34, col: '#5cff9d', glow: '#fff6b8', dur: 0.68 });
          this.spawnRing(al.rx * this.w, al.ry * this.h + 18, '#5cff9d', 12, 58, 0.44, 'heal');
        }
      }
      this.bolts.push({ kind: 'sky', x: bp.x, life: 0.38, maxLife: 0.38, col: '#5cff9d' });
      this.announce(revived > 0 ? `✨ ВОСКРЕШЕНИЕ (${revived}) И СНЯТИЕ ПРОКЛЯТИЙ!` : '✨ СВЯТОЕ ПЛАМЯ! +45% HP ОТРЯДУ!', '#5cff9d');
    }
    this.syncUltDock();
  },


  clearAllThreats(col) {
    this.boulders.forEach((bd) => this.spawnParticles(bd.x, bd.y, col, 12));
    this.boulders = [];
    this.minions.forEach((mn) => this.spawnParticles(mn.x, mn.y, col, 16));
    this.minions = [];
  },


  addHeroRage(hr, amt) {
    if (!hr || !hr.alive || hr.ultCdLeft > 0) return;
    const mult = 1 + (hr.ragePct || 0) / 100;
    hr.rage = Math.min(100, hr.rage + amt * mult);
  },


  // ===== SWIPE TO SLICE METEORS & VOID IMPS =====
  checkSwipeHit(x, y) {
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const mn = this.minions[i];
      if (mn.t < 0) continue;
      if (Math.hypot(mn.x - x, mn.y - y) <= mn.r + 28) this.popMinion(i);
    }

    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const b = this.boulders[i];
      if (b.t < 0) continue;
      if (Math.hypot(b.x - x, b.y - y) <= b.r + 30) {
        this.boulders.splice(i, 1);
        FC.AUDIO.slice();
        this.hitStop = 0.036; this.shake = Math.max(this.shake, 6);
        this.spawnParticles(b.x, b.y, '#ffe066', 18);
        this.slashes.push({ x: b.x, y: b.y, a: -0.6 + Math.random() * 1.2, r: 48, col: '#6ef1ff', life: 0.28, maxLife: 0.28 });

        const bp = this.bossPos();
        this.projs.push({
          kind: 'deflect', sx: b.x, sy: b.y, tx: bp.x - 10, ty: bp.y - 12,
          t: 0, dur: 0.20, dmg: 380, poise: 24, col: '#6ef1ff', r: 12
        });
        if (this.battleStats) this.battleStats.meteorsSliced++;
        this.recordStat('meteorsSliced', 1);
        this.addForgeEnergy(this.hasMutator('storm_tower') ? 2 : 1);
        this.addFever(12, true);
        this.heroes.forEach((hr) => this.addHeroRage(hr, 10));
        this.dropFreeWeapon(2, '✂️ МЕТЕОР СРЕЗАН! +1⚡');
      }
    }
  },


  popMinion(idx) {
    const mn = this.minions[idx];
    if (!mn) return;
    this.minions.splice(idx, 1);
    FC.AUDIO.slice();
    this.hitStop = 0.038; this.shake = Math.max(this.shake, 7);
    this.spawnParticles(mn.x, mn.y, '#d94dff', 22);
    this.slashes.push({ x: mn.x, y: mn.y, a: -0.5 + Math.random(), r: 52, col: '#ff9ce6', life: 0.28, maxLife: 0.28 });

    const bp = this.bossPos();
    this.projs.push({
      kind: 'deflect', sx: mn.x, sy: mn.y, tx: bp.x - 10, ty: bp.y - 12,
      t: 0, dur: 0.20, dmg: 440, poise: 26, col: '#e27dff', r: 13
    });
    if (this.battleStats) this.battleStats.meteorsSliced++;
    this.recordStat('meteorsSliced', 1);
    this.addForgeEnergy(this.hasMutator('storm_tower') ? 2 : 1);
    this.addFever(14, true);
    this.heroes.forEach((hr) => this.addHeroRage(hr, 10));
    this.dropFreeWeapon(2, '✂️ БЕС СБИТ! +1⚡');
  },


  dropFreeWeapon(lv, prefixMsg) {
    const empty = this.findFreeAnvilCell();
    if (empty !== -1) {
      const pool = ['hammer', 'shield', 'spear', 'bomb'];
      const tp = pool[Math.floor(Math.random() * pool.length)];
      this.grid[empty] = { type: tp, level: lv, tempered: false };
      this.renderGrid();
      this.announce(`${prefixMsg} +${FC.CONFIG.WEAPONS[tp].name} ★${lv}!`, '#6ef1ff');
    } else {
      this.announce(prefixMsg, '#6ef1ff');
    }
  },


  // ===== ANVIL GRID, HAZARDS & DRAG =====
  findAlchemyRecipe(t1, t2) {
    for (const r of FC.CONFIG.ALCHEMY) {
      if ((r.a === t1 && r.b === t2) || (r.a === t2 && r.b === t1)) return r;
    }
    return null;
  },


  renderGrid() {
    const cells = this.dom['anvil-grid'].querySelectorAll('.grid-cell');
    cells.forEach((cell, idx) => {
      cell.innerHTML = '';
      cell.classList.remove('can-merge', 'can-alchemy', 'haz-lava', 'haz-ice', 'haz-void', 'tut-glow', 'merge-pop', 'alchemy-pop');
      if (this.cellPop && this.cellPop.idx === idx && (performance.now() - this.cellPop.ts) < 420) cell.classList.add(this.cellPop.cls);
      const hz = this.cellHazards[idx];
      if (hz) cell.classList.add(`haz-${hz.kind}`);

      const item = this.grid[idx];
      if (this.tut.active && item && ((this.tut.step === 1 && item.type === 'hammer') || (this.tut.step === 2 && item.level >= 2) || (this.tut.step === 3 && item.type === 'shield'))) cell.classList.add('tut-glow');
      if (item) {
        const wCfg = FC.CONFIG.WEAPONS[item.type];
        const el = document.createElement('div');
        el.className = `forge-item lv-${Math.min(4, item.level)}${item.tempered ? ' item-tempered' : ''}`;
        el.dataset.idx = String(idx);
        el.innerHTML = `
          <div class="item-stars">${'★'.repeat(item.level)}</div>
          ${item.tempered ? '<div class="item-temp-tag">🔥</div>' : ''}
          <img class="item-icon" src="${FC.CONFIG.ASSETS[wCfg.asset]}" alt="${wCfg.name}">
          <div class="item-badge">${wCfg.name}</div>
        `;
        if (!hz || hz.kind === 'lava') {
          el.addEventListener('pointerdown', (e) => {
            if (!this.running || this.ended) return;
            e.preventDefault();
            this.startDrag(idx, e.clientX, e.clientY, el);
          });
        }
        cell.appendChild(el);
      }

      if (hz) {
        if (hz.kind === 'lava') {
          const bdg = document.createElement('div');
          bdg.className = 'hazard-badge';
          bdg.textContent = `🔥${Math.max(0, hz.time).toFixed(1)}с`;
          cell.appendChild(bdg);
        } else if (hz.kind === 'ice') {
          const ov = document.createElement('div');
          ov.className = 'hazard-overlay ice-lock';
          ov.innerHTML = `<span>❄️</span><span class="haz-sub-tag">-15% СКР</span><span style="font-size:8px;">ТАП ×${hz.hp}</span>`;
          ov.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!this.running || this.ended) return;
            hz.hp--;
            FC.AUDIO.crack();
            if (hz.hp <= 0) {
              this.cellHazards[idx] = null;
              if (this.battleStats) this.battleStats.hazardsCleared++;
              this.recordStat('hazardsCleared', 1);
              this.addForgeEnergy(1);
              this.addFever(8, true);
              if (this.hasMutator('frost_heal')) {
                for (const al of this.heroes) {
                  if (!al.alive) continue;
                  const hl = Math.round(al.maxHp * 0.12);
                  al.hp = Math.min(al.maxHp, al.hp + hl);
                  this.spawnFloat(al.rx * this.w, al.ry * this.h - 30, `+${hl}`, '#5cff9d', false);
                }
                this.announce('❄️ ЛЁД РАЗБИТ! +1⚡ И +12% HP ОТРЯДУ!', '#5cff9d');
              } else {
                this.announce('❄️ ЛЁД РАЗБИТ! +1⚡ КОВКИ!', '#70f2ff');
              }
            }
            this.renderGrid();
          });
          cell.appendChild(ov);
        } else if (hz.kind === 'void') {
          const ov = document.createElement('div');
          ov.className = 'hazard-overlay void-lock';
          const remV = Math.max(0, (FC.CONFIG.VOID_CURSE_INTERVAL || 2.5) - this.voidCurseAcc);
          ov.innerHTML = `<span>🟣</span><span class="haz-sub-tag void-cd">ХИЛ ${remV.toFixed(1)}с</span><span style="font-size:8px;">СНЯТЬ</span>`;
          ov.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!this.running || this.ended) return;
            this.cellHazards[idx] = null;
            if (this.battleStats) this.battleStats.hazardsCleared++;
            this.recordStat('hazardsCleared', 1);
            this.addForgeEnergy(1);
            FC.AUDIO.crack();
            this.addFever(8, true);
            this.announce('🟣 ПРОКЛЯТИЕ СНЯТО! +1⚡ КОВКИ!', '#e27dff');
            this.renderGrid();
          });
          cell.appendChild(ov);
        }
      }
    });
    this.syncHazardAlertBar();
  },


  highlightCompatibleCells(item, skipIdx) {
    const cells = this.dom['anvil-grid'].querySelectorAll('.grid-cell');
    cells.forEach((cell, i) => {
      cell.classList.remove('can-merge', 'can-alchemy');
      if (i === skipIdx) return;
      const hz = this.cellHazards[i];
      if (hz && hz.kind !== 'lava') return;
      const o = this.grid[i];
      if (!o) return;
      if (o.type === item.type && o.level === item.level && item.level < 4) cell.classList.add('can-merge');
      else if (o.level === item.level && this.findAlchemyRecipe(item.type, o.type)) cell.classList.add('can-alchemy');
    });
  },


  startDrag(idx, cx, cy, el) {
    const item = this.grid[idx];
    if (!item) return;
    // Stage 1.2 Lava Skill Check: fast rescue (>1.0s) is FREE; late rescue scorches -1⚡!
    if (this.cellHazards[idx] && this.cellHazards[idx].kind === 'lava') {
      const remLava = this.cellHazards[idx].time;
      this.cellHazards[idx] = null;
      if (remLava > (FC.CONFIG.LAVA_SAFE_RESCUE_SEC || 1.0)) {
        FC.AUDIO.clang(1.25);
        if (this.battleStats) this.battleStats.hazardsCleared++;
        this.recordStat('hazardsCleared', 1);
        this.addFever(6, false);
        this.announce('✅ СПАСЕНО ОТ ЛАВЫ! БЕЗ ОЖОГА!', '#6dff9e');
      } else {
        if (this.forgeEnergy > 0) this.forgeEnergy--;
        FC.AUDIO.fire();
        this.announce('🔥 ПОЗДНО! ОЖОГ ЛАВОЙ -1⚡!', '#ff5533');
      }
      this.syncHazardAlertBar();
    }
    const wCfg = FC.CONFIG.WEAPONS[item.type];
    this.drag = { originIdx: idx, fromCrucible: false, item, sx: cx, sy: cy, x: cx, y: cy, moved: 0, overArena: false, snapTarget: null };
    el.classList.add('is-hidden');
    this.showDragGhost(item, wCfg, cx, cy);
    this.highlightCompatibleCells(item, idx);
    this.updateDrag(cx, cy);
  },


  startCrucibleDrag(cx, cy) {
    const c = this.crucible;
    if (!c) return;
    const item = { type: c.type, level: c.level, tempered: c.tempered };
    const wCfg = FC.CONFIG.WEAPONS[item.type];
    this.drag = { originIdx: -1, fromCrucible: true, item, sx: cx, sy: cy, x: cx, y: cy, moved: 0, overArena: false, snapTarget: null };
    this.dom['crucible-slot'].classList.add('is-dragging');
    this.showDragGhost(item, wCfg, cx, cy);
    this.highlightCompatibleCells(item, -1);
    this.updateDrag(cx, cy);
  },


  showDragGhost(item, wCfg, cx, cy) {
    const g = this.dom['drag-ghost'];
    this.dom['dg-stars'].textContent = '★'.repeat(item.level) + (item.tempered ? '🔥' : '');
    this.dom['dg-img'].src = FC.CONFIG.ASSETS[wCfg.asset];
    this.dom['dg-badge'].textContent = wCfg.name;
    g.style.left = `${cx}px`; g.style.top = `${cy}px`;
    g.classList.add('show');
  },


  updateDrag(cx, cy) {
    if (!this.drag) return;
    this.drag.x = cx; this.drag.y = cy;
    this.drag.moved = Math.max(this.drag.moved, Math.hypot(cx - this.drag.sx, cy - this.drag.sy));
    const g = this.dom['drag-ghost'];
    g.style.left = `${cx}px`; g.style.top = `${cy}px`;

    const cr = this.dom['crucible-slot'].getBoundingClientRect();
    const overCruc = !this.drag.fromCrucible && !this.crucible &&
      cx >= cr.left - 8 && cx <= cr.right + 8 && cy >= cr.top - 8 && cy <= cr.bottom + 8;
    this.dom['crucible-slot'].classList.toggle('drag-over', overCruc);

    const ar = this.dom['arena-section'].getBoundingClientRect();
    if (cy <= ar.bottom + 8 && cx >= ar.left && cx <= ar.right) {
      this.drag.overArena = true;
      const pt = { x: cx - ar.left, y: Math.max(40, Math.min(this.h - 20, cy - ar.top)) };
      this.drag.snapTarget = this.findArenaSnapTarget(pt.x, pt.y);
    } else {
      this.drag.overArena = false;
      this.drag.snapTarget = null;
    }
  },


  findArenaSnapTarget(ax, ay) {
    let bestM = null, bestMD = 48;
    for (const mn of this.minions) {
      if (mn.t < 0) continue;
      const d = Math.hypot(ax - mn.x, ay - mn.y);
      if (d < bestMD) { bestMD = d; bestM = mn; }
    }
    if (bestM) return { kind: 'minion', minion: bestM, x: bestM.x, y: bestM.y };

    const isLowNonParry = this.drag && this.drag.item && this.drag.item.level <= 1 &&
      !(this.drag.item.type === 'shield' && this.boss && this.boss.state === 'winding');
    let bestH = null, bestD = isLowNonParry ? 86 : 68;
    for (const h of this.heroes) {
      if (!h.alive) continue;
      const hx = h.rx * this.w, hy = h.ry * this.h;
      const d = Math.hypot(ax - hx, ay - hy);
      if (d < bestD) { bestD = d; bestH = h; }
    }
    if (bestH) return { kind: 'hero', hero: bestH, x: bestH.rx * this.w, y: bestH.ry * this.h };

    const bp = this.bossPos();
    return { kind: 'boss', x: bp.x, y: bp.y };
  },


  endDrag(cx, cy) {
    const dr = this.drag;
    this.drag = null;
    this.dom['drag-ghost'].classList.remove('show');
    this.dom['crucible-slot'].classList.remove('drag-over', 'is-dragging');
    this.dom['anvil-grid'].querySelectorAll('.grid-cell').forEach((c) => c.classList.remove('can-merge', 'can-alchemy'));

    const { originIdx, fromCrucible, item, moved } = dr;

    if (fromCrucible && moved < 12) {
      if (!this.crucible) return;
      let idx = this.crucible.originIdx;
      if (idx < 0 || idx >= 12 || this.grid[idx] !== null || (this.cellHazards[idx] && this.cellHazards[idx].kind !== 'lava')) {
        idx = this.findFreeAnvilCell();
      }
      if (idx === -1) { this.announce('ОСВОБОДИ КЛЕТКУ НА НАКОВАЛЬНЕ!', '#ffaa44'); return; }
      this.grid[idx] = { type: this.crucible.type, level: this.crucible.level, tempered: this.crucible.tempered };
      this.crucible = null;
      FC.AUDIO.clang(1.25);
      this.syncCrucibleUI();
      this.renderGrid();
      return;
    }

    if (fromCrucible) {
      if (!this.crucible) return;
      item.tempered = this.crucible.tempered;
    } else if (!item || this.grid[originIdx] !== item) {
      this.renderGrid();
      return;
    }

    // 1. Arena
    const ar = this.dom['arena-section'].getBoundingClientRect();
    if (cy <= ar.bottom + 8 && cx >= ar.left && cx <= ar.right) {
      if (this.tut.active) {
        if (this.tut.step === 1) { this.announce('Сначала соедини два Молота на Наковальне!', '#ffe066'); this.renderGrid(); return; }
        if (this.tut.step === 2 && (!dr.snapTarget || dr.snapTarget.kind !== 'hero')) { this.announce('Перетащи Молот ★2 прямо на Героя!', '#6dff9e'); this.renderGrid(); return; }
        if (this.tut.step === 3 && (!dr.snapTarget || dr.snapTarget.kind !== 'boss')) { this.announce('Брось Щит в Босса, чтобы парировать!', '#6ef1ff'); this.renderGrid(); return; }
      }
      const target = dr.snapTarget || { kind: 'boss', x: this.bossPos().x, y: this.bossPos().y };
      if (fromCrucible) { this.crucible = null; this.syncCrucibleUI(); }
      else { this.grid[originIdx] = null; }
      this.launchWeapon(item, fromCrucible ? 1 : originIdx, target);
      this.renderGrid();
      return;
    }

    // 2. Crucible
    if (!fromCrucible) {
      const cr = this.dom['crucible-slot'].getBoundingClientRect();
      if (cx >= cr.left - 10 && cx <= cr.right + 10 && cy >= cr.top - 10 && cy <= cr.bottom + 10) {
        if (!this.crucible) {
          this.crucible = { type: item.type, level: item.level, tempered: item.tempered, time: item.tempered ? this.temperNeed() : 0, originIdx };
          this.grid[originIdx] = null;
          FC.AUDIO.fire();
          this.syncCrucibleUI();
          this.renderGrid();
          return;
        }
      }
    }

    // 3. Anvil Grid
    const elUnder = document.elementFromPoint(cx, cy);
    const cell = elUnder ? elUnder.closest('.grid-cell') : null;
    if (cell) {
      const tIdx = parseInt(cell.dataset.idx, 10);
      const tHz = !isNaN(tIdx) ? this.cellHazards[tIdx] : null;
      if (!isNaN(tIdx) && (!tHz || tHz.kind === 'lava') && (fromCrucible || tIdx !== originIdx)) {
        const other = this.grid[tIdx];
        if (!other) {
          this.grid[tIdx] = item;
          if (fromCrucible) { this.crucible = null; this.syncCrucibleUI(); }
          else { this.grid[originIdx] = null; }
        } else if (other.type === item.type && other.level === item.level && item.level < 4) {
          const bothTempered = Boolean(other.tempered && item.tempered);
          other.level += 1;
          other.tempered = other.tempered || item.tempered;
          if (fromCrucible) { this.crucible = null; this.syncCrucibleUI(); }
          else { this.grid[originIdx] = null; }
          FC.AUDIO.clang(1.0 + other.level * 0.14);
          this.addFever(10 + other.level * 3, true);
          this.heroes.forEach((hr) => this.addHeroRage(hr, 8));
          if (bothTempered && this.getBuildingLv('forge') >= 3 && this.boss && this.boss.hp > 0) {
            const bpF = this.bossPos();
            FC.AUDIO.fire();
            this.spawnRing(bpF.x - 10, bpF.y, '#ff7b1c', 18, 105, 0.40, 'nova');
            this.spawnParticles(bpF.x - 10, bpF.y, '#ffe066', 22);
            this.damageBoss(320 * other.level, '#ff9436', '🔥 ОГНЕННЫЙ СПЛАВ!', true, true);
            this.damagePoise(18, true);
          }
          this.onAnvilMerge(tIdx, other, false);
          if (this.tut.active && this.tut.step === 1) this.advanceTutorial(2, tIdx);
        } else if (other.level === item.level && this.findAlchemyRecipe(item.type, other.type)) {
          const rec = this.findAlchemyRecipe(item.type, other.type);
          const newLv = Math.min(4, item.level + rec.bonusLv);
          const crafted = { type: rec.out, level: newLv, tempered: rec.tempered || item.tempered || other.tempered };
          this.grid[tIdx] = crafted;
          if (fromCrucible) { this.crucible = null; this.syncCrucibleUI(); }
          else { this.grid[originIdx] = null; }
          FC.AUDIO.ice(); FC.AUDIO.clang(1.3);
          this.addFever(16, true);
          this.heroes.forEach((hr) => this.addHeroRage(hr, 10));
          if (rec.bonusEnergy) this.addForgeEnergy(rec.bonusEnergy);
          if (this.getBuildingLv('forge') >= 2) {
            this.addForgeEnergy(1);
            const r0 = Math.floor(tIdx / 4), c0 = tIdx % 4;
            const adj = [];
            if (r0 > 0) adj.push((r0 - 1) * 4 + c0);
            if (r0 < 2) adj.push((r0 + 1) * 4 + c0);
            if (c0 > 0) adj.push(r0 * 4 + c0 - 1);
            if (c0 < 3) adj.push(r0 * 4 + c0 + 1);
            let cleaned = adj.find((ni) => this.cellHazards[ni] && (this.cellHazards[ni].kind === 'lava' || this.cellHazards[ni].kind === 'ice'));
            if (cleaned === undefined) cleaned = this.cellHazards.findIndex((hz) => hz && (hz.kind === 'lava' || hz.kind === 'ice'));
            if (cleaned !== undefined && cleaned !== -1) this.cellHazards[cleaned] = null;
          }
          if (rec.squadShield) {
            const shGain = Math.round(rec.squadShield * (1 + (item.level - 1) * 0.35));
            for (const hr of this.heroes) {
              if (!hr.alive) continue;
              this.addHeroShield(hr, shGain);
              this.spawnParticles(hr.rx * this.w, hr.ry * this.h, '#4ce8ff', 10);
            }
          }
          if (this.battleStats) this.battleStats.alchemyCrafts++;
          this.recordStat('alchemyCrafts', 1);
          this.announce(`✨ АЛХИМИЯ: ${rec.label}`, '#6ef1ff');
          this.onAnvilMerge(tIdx, crafted, true);
        } else if (!fromCrucible) {
          this.grid[tIdx] = item;
          this.grid[originIdx] = other;
        }
      }
    }
    this.renderGrid();
  },


  // ===== HERO ANVIL PASSIVES =====
  onAnvilMerge(cellIdx, resultItem, isAlchemy) {
    this.cellPop = { idx: cellIdx, cls: isAlchemy ? 'alchemy-pop' : 'merge-pop', ts: performance.now() };
    const bp = this.bossPos();
    if (!isAlchemy) {
      this.announce(`⚒ КОВКА: ${FC.CONFIG.WEAPONS[resultItem.type].name} ★${resultItem.level}!`, FC.CONFIG.WEAPONS[resultItem.type].color);
    }
    if (this.hasRelic('storm_anvil') && resultItem.level >= 2 && this.boss && this.boss.hp > 0) {
      this.bolts.push({ kind: 'sky', x: bp.x + (Math.random() - 0.5) * 24, life: 0.28, maxLife: 0.28, col: '#5cf2ff' });
      this.damageBoss(220, '#5cf2ff', 'ГРОЗА!', true, true);
      this.damagePoise(8, true);
    }
    if (isAlchemy && this.hasRelic('chain_alchemy')) {
      this.cellHazards = Array(12).fill(null);
      this.addFever(20, false);
      this.renderGrid();
    }

    if (resultItem.type === 'hammer') {
      const br = this.heroes.find((h) => h.id === 'berserk' && h.alive);
      if (br) {
        br.dashT = 0.28;
        this.addHeroRage(br, 10);
        const p10 = this.hasPerk(br, 10);
        const dmg = Math.round(br.atk * (0.45 + resultItem.level * 0.22) * (p10 ? 1.45 : 1.0));
        this.damageBoss(dmg, '#ff7b1c', p10 ? 'ЯРОСТЬ КУЗНЕЦА!' : 'ИСКРА!', true, false, br);
        this.damagePoise(Math.round((6 + resultItem.level * 3) * (p10 ? 1.35 : 1)), false, br);
        this.slashes.push({ x: bp.x - 18, y: bp.y, a: -0.6, r: 48, col: '#ff7b1c', life: 0.24, maxLife: 0.24 });
      }
    }

    const alch = this.heroes.find((h) => h.id === 'alchemist' && h.alive);
    if (alch) {
      const r = Math.floor(cellIdx / 4), c = cellIdx % 4;
      const neigh = [];
      if (r > 0) neigh.push((r - 1) * 4 + c);
      if (r < 2) neigh.push((r + 1) * 4 + c);
      if (c > 0) neigh.push(r * 4 + c - 1);
      if (c < 3) neigh.push(r * 4 + c + 1);

      const hasAdjBomb = resultItem.type === 'bomb' || neigh.some((ni) => this.grid[ni] && this.grid[ni].type === 'bomb');
      if (hasAdjBomb || (isAlchemy && this.hasPerk(alch, 6))) {
        neigh.forEach((ni) => { if (this.cellHazards[ni] && this.cellHazards[ni].kind === 'ice') this.cellHazards[ni] = null; });
        alch.lunge = 1.0;
        this.addHeroRage(alch, 14);
        const flasks = (isAlchemy && this.hasPerk(alch, 6)) ? 2 : 1;
        if (isAlchemy && this.hasPerk(alch, 6)) this.forgeEnergy = Math.min(this.forgeMaxEnergy, this.forgeEnergy + 1);
        for (let f = 0; f < flasks; f++) {
          this.projs.push({
            kind: 'alchBomb', sx: alch.rx * this.w + 20, sy: alch.ry * this.h - 14,
            tx: bp.x - 10, ty: bp.y - 8 + f * 12, t: -f * 0.12, dur: 0.25,
            dmg: Math.round((260 + resultItem.level * 120) * alch.ultScale), poise: 18 + resultItem.level * 5,
            col: '#ff7b1c', r: 11, sourceHero: alch
          });
        }
      }
    }

    if (resultItem.level >= 3) {
      const pr = this.heroes.find((h) => h.id === 'priestess' && h.alive);
      if (pr) {
        this.addHeroRage(pr, 16);
        for (const al of this.heroes) {
          if (!al.alive) continue;
          const heal = Math.round(al.maxHp * 0.14);
          al.hp = Math.min(al.maxHp, al.hp + heal);
          this.spawnFloat(al.rx * this.w, al.ry * this.h - 32, `+${heal}`, '#5cff9d', false);
        }
      }
    }
  },


  bossPos() {
    const flyOff = this.boss ? (this.boss.flyY || 0) : 0;
    const kneelOff = this.boss ? (this.boss.kneel || 0) * 18 : 0;
    return { x: this.w * 0.76, y: this.h * 0.62 - flyOff + kneelOff };
  },


  launchWeapon(item, originIdx, target) {
    const wCfg = FC.CONFIG.WEAPONS[item.type];
    const startX = this.w * (0.20 + (originIdx % 4) * 0.20);
    const startY = this.h - 6;
    FC.AUDIO.clang(0.95);
    this.projs.push({
      kind: 'weapon', item, wCfg, target,
      sx: startX, sy: startY, tx: target.x, ty: target.y,
      t: 0, dur: 0.22, spin: 0, trail: []
    });
  },


  shatterCryoBarrier(hits = 1) {
    if (!this.boss || this.boss.cryoBarrier <= 0) return;
    this.boss.cryoBarrier = Math.max(0, this.boss.cryoBarrier - hits);
    FC.AUDIO.crack();
    const bp = this.bossPos();
    this.spawnParticles(bp.x - 20, bp.y, '#70f2ff', 22);
    if (this.boss.cryoBarrier <= 0) {
      this.boss.heroChillT = 0;
      this.addFever(16, true);
      this.damageBoss(520, '#70f2ff', 'БАРЬЕР ПРОБИТ!', true, true);
      this.damagePoise(34, true);
      this.announce('⚡ КРИО-БАРЬЕР ПРОБИТ! -34 СТОЙКОСТИ!', '#70f2ff');
    } else {
      this.announce(`❄️ ТРЕЩИНА В БАРЬЕРЕ (ОСТАЛОСЬ ${this.boss.cryoBarrier})!`, '#70f2ff');
    }
  },


  // ===== EQUIP WEAPON TO HERO (4/4 or 6/6 DURABILITY!) + SIGNATURE TECHNIQUE =====
  executeHeroTechnique(h, item, wCfg, rawDmg, poiseBase) {
    const bp = this.bossPos();
    const rMult = FC.CONFIG.HERO_WPN_MULTS[item.level] || 1.0;
    const isMatch = h.matchWpn === item.type;
    const synMult = isMatch ? 1.35 : 1.0;

    // Equip steel into Hero's hands with Durability!
    const maxCh = this.calcWpnCharges(item.level, item.tempered);
    if (this.tut.active && this.tut.step === 2) this.advanceTutorial(3);
    h.equippedWpn = {
      type: item.type,
      level: item.level,
      tempered: item.tempered,
      charges: maxCh,
      maxCharges: maxCh
    };

    // Mage Passive: every 3rd (or 2nd with Lv6 Perk) equipped weapon triggers Sky Arc!
    this.giveCount++;
    const mg = this.heroes.find((x) => x.id === 'mage' && x.alive);
    const freq = (mg && this.hasPerk(mg, 6)) ? 2 : 3;
    if (mg && this.giveCount % freq === 0 && this.boss && this.boss.hp > 0) {
      this.addHeroRage(mg, 10);
      this.bolts.push({ kind: 'sky', x: bp.x + (Math.random() - 0.5) * 30, life: 0.28, maxLife: 0.28, col: '#5cf2ff' });
      this.damageBoss(Math.round(mg.atk * 1.8), '#5cf2ff', 'ДУГА ИСКРЫ!', true, true, mg);
      this.damagePoise(20, true, mg);
    }

    this.addHeroRage(h, isMatch ? 34 : 24);
    this.addFever(12, true);
    this.spawnRing(h.rx * this.w, h.ry * this.h, isMatch ? '#ffe066' : wCfg.color, 12, 54, 0.30, 'ring');
    this.spawnParticles(h.rx * this.w, h.ry * this.h, wCfg.color, 18);
    FC.AUDIO.clang(1.35);

    const tM = item.tempered ? (FC.CONFIG.TEMPER_DMG_MULT || 1.55) : 1.0;
    const techDmg = Math.round((rawDmg * 0.45 + h.atk * 1.15 * rMult * tM) * synMult);
    const techPoise = Math.round((poiseBase + 9) * (isMatch ? 1.25 : 1.0));

    if (h.id === 'tank') {
      const lvScale = 1 + (h.lv - 1) * 0.08;
      const shGain = Math.round((item.type === 'shield' ? 145 : 75) * (1 + (item.level - 1) * 0.45) * lvScale * (item.tempered ? 1.25 : 1));
      for (const al of this.heroes) {
        if (al.alive) this.addHeroShield(al, al === h ? shGain : Math.round(shGain * 0.55));
      }
      h.thornT = 5.5;
      h.lunge = 1.0;
      const p10 = this.hasPerk(h, 10);
      this.damageBoss(Math.round(techDmg * (p10 ? 1.15 : 0.85)), '#ffe066', isMatch ? 'СТЕНА КУЗНИ!' : 'БАСТИОН!', true, false, h);
      this.damagePoise(Math.round(techPoise * (p10 ? 1.35 : 1.0)), false, h);
      this.slashes.push({ x: bp.x - 16, y: bp.y, a: -0.3, r: 58, col: '#ffe066', life: 0.28, maxLife: 0.28 });
      this.announce(`🛡️ ${h.name} ВООРУЖЁН (${maxCh}/${maxCh})! +${shGain} ЩИТ!`, '#4ce8ff');
    } else if (h.id === 'berserk') {
      h.dashT = 0.36;
      const lowM = (this.hasPerk(h, 6) && h.hp / h.maxHp < 0.55) ? 1.35 : 1.0;
      const hit1 = Math.round(techDmg * 0.60 * lowM), hit2 = Math.round(techDmg * 0.55 * lowM);
      this.damageBoss(hit1, '#ff7b1c', isMatch ? 'КРОВАВЫЙ РЫВОК!' : 'РЫВОК!', true, false, h);
      this.damageBoss(hit2, '#ffe066', '', true, false, h);
      this.damagePoise(Math.round(techPoise * 1.2), false, h);
      if (this.hasPerk(h, 3)) {
        this.boss.bleedStacks = Math.min(3, this.boss.bleedStacks + 1);
        this.boss.bleedT = 4.0;
        this.boss.bleedBase = Math.round(95 * h.ultScale);
      }
      if (this.hasPerk(h, 6)) {
        const heal = Math.round((hit1 + hit2) * 0.16);
        h.hp = Math.min(h.maxHp, h.hp + heal);
        this.spawnFloat(h.rx * this.w, h.ry * this.h - 34, `+${heal}`, '#5cff9d', false);
      }
      this.slashes.push({ x: bp.x - 20, y: bp.y - 8, a: -0.6, r: 60, col: '#ff551c', life: 0.26, maxLife: 0.26 });
      this.slashes.push({ x: bp.x - 10, y: bp.y + 8, a: 0.65, r: 56, col: '#ffe066', life: 0.28, maxLife: 0.28 });
      this.announce(`🔥 ${h.name} ВООРУЖЁН (${maxCh}/${maxCh})! КРОВАВЫЙ РЫВОК!`, '#ff9436');
    } else if (h.id === 'mage') {
      h.lunge = 1.0;
      if (this.boss.cryoBarrier > 0) this.shatterCryoBarrier(1);
      if (this.boss.state === 'casting' && item.level >= 2) this.interruptBossCast();
      const p10 = this.hasPerk(h, 10);
      for (let k = 0; k < 3; k++) {
        this.bolts.push({ kind: 'sky', x: bp.x + (k - 1) * 24, life: 0.30, maxLife: 0.30, col: '#5cf2ff' });
      }
      this.damageBoss(techDmg, '#5cf2ff', isMatch ? 'ГРОЗОВАЯ ДУГА!' : 'РАЗРЯД!', true, true, h);
      this.damagePoise(Math.round(techPoise * (p10 ? 1.60 : 1.15)), true, h);
      if (p10) this.heroes.forEach((al) => this.addHeroRage(al, 12));
      this.announce(`⚡ ${h.name} ВООРУЖЁН (${maxCh}/${maxCh})! 3 МОЛНИИ!`, '#5cf2ff');
    } else if (h.id === 'valkyrie') {
      h.dashT = 0.34;
      if (this.boss.cryoBarrier > 0) this.shatterCryoBarrier(1);
      if (this.boss.state === 'casting' && item.level >= 2) this.interruptBossCast();
      const p3 = this.hasPerk(h, 3);
      this.boss.markT = p3 ? 6.0 : 4.0;
      this.boss.markMult = p3 ? 1.95 : 1.75;
      const brkBonus = (this.hasPerk(h, 10) && this.boss.state === 'broken') ? 1.40 : 1.0;
      if (this.hasPerk(h, 10) && this.boss.state === 'broken') h.ultCdLeft = Math.max(0, h.ultCdLeft - 3);
      this.damageBoss(Math.round(techDmg * brkBonus), '#ffd84d', isMatch ? `МЕТКА ×${this.boss.markMult}!` : 'ПРОНЗАНИЕ!', true, true, h);
      this.damagePoise(Math.round(techPoise * 1.25), true, h);
      this.slashes.push({ x: bp.x - 14, y: bp.y - 6, a: -0.2, r: 66, col: '#ffd84d', life: 0.30, maxLife: 0.30 });
      this.announce(`🪽 ${h.name} ВООРУЖЕНА (${maxCh}/${maxCh})! МЕТКА ×${this.boss.markMult}!`, '#ffd84d');
    } else if (h.id === 'alchemist') {
      h.lunge = 1.0;
      if (this.boss.cryoBarrier > 0) this.shatterCryoBarrier(1);
      if (this.boss.state === 'armor') this.breakBossArmor('💣 АЛХИМИК РАСПЛАВИЛ ПАНЦИРЬ!');
      if (this.hasPerk(h, 3)) this.boss.acidT = 5.0;
      const p10 = this.hasPerk(h, 10);
      let cleared = 0;
      this.cellHazards = this.cellHazards.map((hz) => {
        if (hz && (hz.kind === 'ice' || p10)) { cleared++; return null; }
        return hz;
      });
      if (cleared > 0) this.renderGrid();
      if (p10) this.addFever(22, false);
      this.damageBoss(techDmg, '#ff6b2b', isMatch ? 'ТЕРМО-ЗАЛП!' : 'ВЗРЫВ!', true, true, h);
      this.damagePoise(Math.round(techPoise * 1.25), true, h);
      this.spawnParticles(bp.x - 12, bp.y, '#ff7b1c', 26);
      this.announce(`💣 ${h.name} ВООРУЖЁН (${maxCh}/${maxCh})! ТЕРМО-ЗАЛП!`, '#ff944d');
    } else if (h.id === 'priestess') {
      h.lunge = 1.0;
      let cleansed = 0;
      this.cellHazards = this.cellHazards.map((hz) => {
        if (hz && hz.kind === 'void') { cleansed++; return null; }
        return hz;
      });
      if (cleansed > 0) this.renderGrid();
      if (this.hasPerk(h, 6)) {
        this.boss.heroChillT = 0;
        this.heroes.forEach((al) => this.addHeroRage(al, 16));
      }
      if (item.type === 'shield') {
        const healAmt = Math.round(150 * rMult * (1 + (h.lv - 1) * 0.10));
        for (const al of this.heroes) {
          if (!al.alive) continue;
          al.hp = Math.min(al.maxHp, al.hp + healAmt);
          this.addHeroShield(al, Math.round(70 * rMult * (1 + (h.lv - 1) * 0.08)));
          this.spawnFloat(al.rx * this.w, al.ry * this.h - 30, `+${healAmt}`, '#5cff9d', false);
        }
        this.announce(`✨ ${h.name} ВООРУЖЕНА (${maxCh}/${maxCh})! +${healAmt} HP ОТРЯДУ!`, '#5cff9d');
      } else {
        this.healLowestHero(Math.round(260 * rMult * h.ultScale));
        this.announce(`✨ ${h.name} ВООРУЖЕНА (${maxCh}/${maxCh})! ЛУЧ ИСЦЕЛЕНИЯ!`, '#5cff9d');
      }
      this.bolts.push({ kind: 'staff', sx: h.rx * this.w + 20, sy: h.ry * this.h - 14, tx: bp.x - 14, ty: bp.y - 8, life: 0.26, maxLife: 0.26, col: '#5cff9d' });
      this.damageBoss(Math.round(techDmg * 0.8), '#5cff9d', 'СВЕТ!', true, true, h);
      this.damagePoise(Math.round(techPoise * 0.9), true, h);
    }
  },


  resolveWeaponImpact(p) {
    const { item, wCfg, target } = p;
    const lvs = this.heroes.map((h) => h.lv);
    const avgLv = lvs.reduce((s, v) => s + v, 0) / Math.max(1, lvs.length);
    const minLv = Math.min(...lvs);
    const effLv = minLv * 0.40 + avgLv * 0.60;
    const squadScale = 1 + (effLv - 1) * 0.11;
    const rankMult = FC.CONFIG.RANK_MULTS[item.level] || 1.0;
    const tempMult = item.tempered ? (FC.CONFIG.TEMPER_DMG_MULT || 1.55) : 1.0;
    const rawDmg = Math.round(wCfg.baseDmg * rankMult * tempMult * squadScale);
    const poiseDmg = Math.round(wCfg.poiseDmg * (1 + (item.level - 1) * 0.85) * (item.tempered ? 1.35 : 1.0));
    const bp = this.bossPos();

    if (target.kind === 'minion') {
      const mIdx = this.minions.indexOf(target.minion);
      if (mIdx !== -1) { this.popMinion(mIdx); return; }
    }

    // Equip to Hero (Always works even with ★1!)
    if (target.kind === 'hero' && target.hero && target.hero.alive) {
      this.executeHeroTechnique(target.hero, item, wCfg, rawDmg, poiseDmg);
      return;
    }

    // PERFECT PARRY with ANY Shield during Winding (Normal or Lava Slam)!
    if (item.type === 'shield' && this.boss.state === 'winding') {
      if (this.battleStats) this.battleStats.parries++;
      this.recordStat('parries', 1);
      const wasLavaSlam = this.boss.windupKind === 'lava_slam';
      this.boss.state = 'idle';
      this.boss.windupKind = 'normal';
      this.boss.timer = 0;
      if (wasLavaSlam) {
        const lIdx = this.cellHazards.findIndex((hz) => hz && hz.kind === 'lava');
        if (lIdx !== -1) { this.cellHazards[lIdx] = null; this.renderGrid(); }
      }
      this.dom['boss-warning'].classList.remove('show');
      this.hitStop = 0.068; this.shake = 13;
      this.flashScreen();
      FC.AUDIO.parry();
      this.addFever(22, true);

      const parryDmg = Math.round((340 + item.level * 165 * tempMult) * squadScale);
      this.damageBoss(parryDmg, '#6ef1ff', 'ПАРИРОВАНИЕ!', true, true);
      this.spawnRing(bp.x - 24, bp.y, '#6ef1ff', 18, 118, 0.38, 'parry');
      this.spawnRing(bp.x - 24, bp.y, '#ffffff', 10, 74, 0.24, 'ring');
      this.slashes.push({ x: bp.x - 24, y: bp.y, a: -0.4, r: 84, col: '#6ef1ff', life: 0.34, maxLife: 0.34 });
      this.spawnParticles(bp.x - 20, bp.y, '#6ef1ff', 30);

      const tank = this.heroes.find((h) => h.id === 'tank' && h.alive);
      const parryShMult = (tank && this.hasPerk(tank, 6)) ? 1.25 : 1.0;
      const shAmt = Math.round(130 * (1 + (item.level - 1) * 0.45) * Math.min(1.8, squadScale) * parryShMult);
      for (const h of this.heroes) {
        if (!h.alive) continue;
        this.addHeroShield(h, shAmt);
        this.addHeroRage(h, 18);
      }
      this.addForgeEnergy(2);
      const punish = this.hasDecree('punish');
      const pChunk = Math.round(this.boss.maxPoise * (punish ? 0.64 : 0.32));
      if (this.tut.active && this.tut.step === 3) {
        this.announce(`🛡️ ПАРИРОВАНИЕ! +2⚡ И +${shAmt} ЩИТ!`, '#6ef1ff');
        this.damagePoise(pChunk, true);
        this.advanceTutorial(4);
      } else if (this.hasRelic('parry_mirror')) {
        this.dropSkillSteel(2, true, 'hammer');
        this.announce(`🪞 ПАРИРОВАНИЕ! +2⚡ И МОЛОТ ★2🔥!`, '#ffe066');
        this.damagePoise(pChunk, true);
      } else {
        this.dropSkillSteel(punish ? 2 : 1, true);
        const steelTag = punish ? '★2🔥 СТАЛЬ' : '🔥СТАЛЬ';
        this.announce(this.boss.poiseImmuneT > 0 ? `🛡️ ПАРИРОВАНИЕ! +2⚡ И ${steelTag}!` : `🛡️ ПАРИРОВАНИЕ! +2⚡, ${steelTag} И -${pChunk} СТОЙК.!`, punish ? '#ffe066' : '#6ef1ff');
        this.damagePoise(pChunk, true);
      }
      return;
    }

    // ===== ANTI-SPAM RULE: ★1 THROWN AT BOSS RICOCHETS! =====
    if (item.level <= 1) {
      if (this.battleStats) this.battleStats.ricochets++;
      FC.AUDIO.ricochet();
      this.spawnParticles(bp.x - 24, bp.y - 10, '#cfd8e8', 10);
      this.damageBoss(Math.max(10, Math.round(rawDmg * 0.10)), '#b0b8c8', 'РИКОШЕТ!', false, false);
      this.announce('🔒 ★1 рикошетит! Мерджи в ★2+ или дай Герою', '#ff9db0');
      return;
    }

    if (this.boss.state === 'flying' && item.type === 'hammer') {
      FC.AUDIO.crack();
      this.spawnFloat(bp.x, bp.y - 30, 'МИМО! В НЕБЕ!', '#ff7788', true);
      this.announce('🪽 ДРАКОН В НЕБЕ! БИТЬ КОПЬЁМ ★2+, БОМБОЙ ИЛИ МАГОМ!', '#ff944d');
      return;
    }

    // STANCE COUNTERS FOR ★2+ THROWS:
    // 1. Armor Stance broken by Tempered Hammer ★2+ OR Hammer ★3/★4
    if (this.boss.state === 'armor') {
      if (item.type === 'hammer' && (item.tempered || item.level >= 3)) {
        this.breakBossArmor('🔨 МОЛОТ РАСКОЛОЛ ПАНЦИРЬ! -35 СТОЙКОСТИ!');
      } else {
        this.boss.armorHitsLeft--;
        if (this.boss.armorHitsLeft <= 0) this.breakBossArmor();
      }
    }

    // 2. Casting Stance interrupted by Spear ★2+ or Bomb ★2+!
    if (this.boss.state === 'casting' && (item.type === 'spear' || item.type === 'bomb')) {
      this.interruptBossCast('⚡ КАСТ СБИТ! +2⚡, 🔥СТАЛЬ И -45% СТОЙК.!');
    }

    let barrierRed = 1.0;
    if (this.boss.cryoBarrier > 0) {
      if (item.type === 'spear' || item.type === 'bomb') this.shatterCryoBarrier(1);
      else barrierRed = 0.35;
    }

    const isRanged = item.type === 'spear' || item.type === 'bomb';
    const armorRed = (this.boss.parts.shield && item.type !== 'spear') ? 0.78 : 1.0;
    const finalDmg = Math.round(rawDmg * armorRed * barrierRed * (this.boss.parts.shield ? wCfg.armorMult : 1.0));

    this.hitStop = item.level >= 3 || item.tempered ? 0.045 : 0.02;
    this.shake = Math.min(13, 4 + item.level * 2.2);
    const isWeak = this.boss && this.boss.weakWpn === item.type;
    const wM = FC.CONFIG.WEAK_DMG_MULT || 1.35;
    const hitTag = isWeak ? `УЯЗВ.×${wM}!` : item.level >= 4 ? 'МИФИК!' : item.tempered ? 'ЗАКАЛ!' : '';
    this.damageBoss(Math.round(finalDmg * (isWeak ? wM : 1.0)), isWeak ? '#6dff9e' : wCfg.color, hitTag, true, isRanged);
    this.spawnRing(bp.x - 10, bp.y - 6, item.tempered ? '#ffae26' : wCfg.color, 14, 46 + item.level * 16, 0.28, item.level >= 3 ? 'nova' : 'ring');
    this.slashes.push({ x: bp.x - 10, y: bp.y - 8, a: Math.random() * Math.PI, r: 44 + item.level * 10, col: wCfg.color, life: 0.26, maxLife: 0.26 });
    this.addFever(10, true);
    this.heroes.forEach((hr) => this.addHeroRage(hr, 6));

    if (item.type === 'bomb') {
      this.clearAllThreats('#7cf4ff');
      FC.AUDIO.ice();
      if (this.boss.state === 'broken') {
        if (!this.boss.breakExtended) {
          this.boss.breakExtended = true;
          this.boss.breakDur += 0.85;
          this.damageBoss(Math.round(finalDmg * 0.35), '#7cf4ff', 'РАСКОЛ!', true, true);
          this.announce('❄️ РАСКОЛ В СЛОМЕ! +0.85с И ДОП. КРИТ!', '#7cf4ff');
        }
      } else {
        this.boss.chillT = 2.4;
        this.damagePoise(poiseDmg, true);
      }
    } else if (item.type === 'spear') {
      this.bolts.push({ kind: 'sky', x: bp.x, life: 0.28, maxLife: 0.28, col: '#ffe066' });
      FC.AUDIO.clang(1.4);
      this.damagePoise(poiseDmg, true);
    } else if (item.type === 'shield') {
      const lowH = this.heroes.filter((h) => h.alive).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
      if (lowH) this.addHeroShield(lowH, Math.round(55 * rankMult));
      FC.AUDIO.clang(0.9);
      this.damagePoise(poiseDmg, false);
    } else {
      FC.AUDIO.clang(0.8);
      this.damagePoise(poiseDmg, false);
    }
  },


  healLowestHero(amt) {
    const low = this.heroes.filter((h) => h.alive && h.hp < h.maxHp).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
    if (!low) return;
    low.hp = Math.min(low.maxHp, low.hp + amt);
    this.spawnFloat(low.rx * this.w, low.ry * this.h - 34, `+${amt}`, '#5cff9d', false);
    this.spawnParticles(low.rx * this.w, low.ry * this.h, '#5cff9d', 8);
  },


  spawnArmorDebris(x, y, kind) {
    const col = this.boss ? this.boss.elemCol : '#ff7b1c';
    const count = kind === 'shield' ? 5 : 4;
    for (let i = 0; i < count; i++) {
      this.debris.push({
        kind, x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 22,
        vx: -110 - Math.random() * 110, vy: -130 - Math.random() * 110,
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 14,
        size: kind === 'shield' ? (12 + Math.random() * 8) : (10 + Math.random() * 7),
        col, life: 0, maxLife: 1.15 + Math.random() * 0.35
      });
    }
  },


  triggerBossPhase2() {
    const b = this.boss;
    if (!b || b.phase2Done) return;
    b.phase2Done = true;
    b.parts.horn = false;
    this.syncArmorNodes();

    b.state = 'idle';
    b.windupKind = 'normal';
    b.cycleCount = 0;
    b.timer = 0;
    b.poise = Math.max(b.poise, Math.round(b.maxPoise * 0.85));
    b.poiseImmuneT = FC.CONFIG.POISE_IMMUNE_SEC || 4.0;
    this.dom['boss-hud'].classList.remove('broken-hud');
    this.dom['boss-warning'].classList.remove('show');

    this.hitStop = 0.08;
    this.shake = 14;
    this.flashScreen();
    FC.AUDIO.phaseRoar();
    const bp = this.bossPos();
    this.spawnRing(bp.x, bp.y, b.elemCol || '#ff6a14', 28, 168, 0.56, 'break');
    this.spawnRing(bp.x, bp.y, b.elemGlow || '#ffe066', 16, 124, 0.44, 'nova');
    this.spawnArmorDebris(bp.x - 6, bp.y - 54, 'horn');
    this.spawnParticles(bp.x, bp.y, b.elemGlow, 34);
    this.announce(`🔥 ФАЗА 2: ${b.phaseName}`, '#ffcf54');

    if (b.id === 'lava') {
      this.igniteAnvilCells(3);
      this.spawnBossBoulders(2);
      b.state = 'winding'; b.timer = 0.3;
      this.dom['boss-warning'].textContent = '🌋 ИЗВЕРЖЕНИЕ! ПАРИРУЙ ЩИТОМ!';
      this.dom['boss-warning'].classList.add('show');
    } else if (b.id === 'dragon') {
      this.triggerDragonFlight(true);
    } else if (b.id === 'cryo') {
      this.freezeAnvilCells(3);
      b.cryoBarrier = 2;
      b.heroChillT = 5.0;
      this.spawnBossBoulders(2);
      this.dom['boss-warning'].textContent = '❄️ БАРЬЕР! Пробей Копьём или Алхимиком';
      this.dom['boss-warning'].classList.add('show');
      setTimeout(() => { if (this.boss && this.boss.state !== 'winding' && this.boss.state !== 'casting') this.dom['boss-warning'].classList.remove('show'); }, 2800);
    } else if (b.id === 'void') {
      for (const h of this.heroes) { if (h.alive && h.shield > 0) h.shield = Math.floor(h.shield * 0.5); }
      this.curseAnvilCells(2);
      this.spawnVoidImps(3);
    }
  },


  damageBoss(dmg, col = '#ffe066', tag = '', isPlayerHit = false, isRanged = false, sourceHero = null) {
    if (!this.boss || this.boss.hp <= 0 || this.ended) return;
    let mult = 1.0;
    let extraTag = tag;
    const brkMult = (this.hasRelic('frost_break') ? (FC.CONFIG.BREAK_DMG_MULT_FROST || 2.15) : (FC.CONFIG.BREAK_DMG_MULT || 1.85)) * (this.hasMutator('blood_arena') ? 1.30 : 1.0);
    if (this.boss.state === 'broken') { mult *= brkMult; if (!extraTag && isPlayerHit) extraTag = 'СЛОМ!'; }
    if (this.run.active && this.run.bonusDmgMult > 1.0) mult *= this.run.bonusDmgMult;
    if (this.feverActiveT > 0) { mult *= (FC.CONFIG.FEVER_DMG_MULT || 1.30); if (!extraTag && isPlayerHit) extraTag = 'ЖАР!'; }
    if (this.boss.markT > 0) { mult *= (this.boss.markMult || 1.75); if (isPlayerHit && !extraTag) extraTag = 'МЕТКА!'; }
    if (this.boss.acidT > 0) mult *= 1.22;

    if (sourceHero && sourceHero.critPct > 0 && Math.random() * 100 < sourceHero.critPct) {
      mult *= 1.55;
      if (!extraTag) extraTag = 'КРИТ!';
    }
    // Soft-cap stacked positive multipliers before defensive reductions
    mult = Math.min(FC.CONFIG.MAX_DMG_MULT || 4.0, mult);

    if (this.boss.state === 'armor')  { mult *= 0.25; if (!extraTag && isPlayerHit) extraTag = 'ПАНЦИРЬ!'; }
    if (this.boss.state === 'flying' && !isRanged) mult *= 0.25;
    if (this.boss.cryoBarrier > 0 && !isRanged) mult *= 0.45;

    const finalAmt = Math.max(1, Math.round(dmg * mult));
    if (this.battleStats) {
      this.battleStats.totalDmg += finalAmt;
      if (sourceHero && sourceHero.id) {
        this.battleStats.heroDmg[sourceHero.id] = (this.battleStats.heroDmg[sourceHero.id] || 0) + finalAmt;
      } else {
        this.battleStats.forgeDmg += finalAmt;
      }
    }
    this.boss.hp = Math.max(0, this.boss.hp - finalAmt);
    this.boss.recoil = Math.max(this.boss.recoil, isPlayerHit ? 8 : 3);
    if (isPlayerHit) this.boss.hitFlash = 0.085;

    const bp = this.bossPos();
    this.spawnFloat(bp.x - 14 + (Math.random() - 0.5) * 44, bp.y - 42 + (Math.random() - 0.5) * 22, `-${finalAmt}${extraTag ? ' ' + extraTag : ''}`, col, isPlayerHit && (finalAmt >= 380 || Boolean(extraTag)));
    this.spawnParticles(bp.x - 14, bp.y - 6, col, isPlayerHit ? 11 : 4);

    const frac = this.boss.hp / this.boss.maxHp;
    if (frac <= 0.72 && this.boss.parts.shield) {
      this.boss.parts.shield = false;
      this.syncArmorNodes();
      this.shake = 10; this.hitStop = 0.045;
      FC.AUDIO.parry();
      this.spawnArmorDebris(bp.x - 42, bp.y + 4, 'shield');
      this.announce(`💥 ${this.boss.nodes[0]} ПРОБИТ! УРОН +28%!`, '#ffe066');
    }
    if (frac <= 0.55 && !this.boss.phase2Done && !this.boss.isMiniboss && this.boss.hp > 0) {
      this.triggerBossPhase2();
    }
    if (this.boss.hp <= 0) {
      this.boss.parts.core = false;
      this.syncArmorNodes();
      this.spawnArmorDebris(bp.x, bp.y, 'shield');
      this.endWave(true);
    }
    return finalAmt;
  },


  damageHero(h, rawAmt, piercePct = 0, cause = '') {
    if (!h || !h.alive || this.ended) return;
    const enrageMult = this.boss && this.boss.enraged ? 2.1 : 1.0;
    const totalAmt = Math.max(1, Math.round(rawAmt * enrageMult));
    const hadShield = h.shield > 0;
    const pierceDmg = piercePct > 0 ? Math.round(totalAmt * piercePct) : 0;
    let normalDmg = totalAmt - pierceDmg;
    if (h.shield > 0 && normalDmg > 0) {
      const abs = Math.min(h.shield, normalDmg);
      h.shield -= abs;
      normalDmg -= abs;
    }
    const hpDmg = pierceDmg + normalDmg;
    if (hpDmg > 0) h.hp = Math.max(0, h.hp - hpDmg);
    h.hitFlash = 0.14;
    this.addHeroRage(h, 8);
    const hx = h.rx * this.w, hy = h.ry * this.h;
    const didPierce = pierceDmg > 0 && hadShield;
    if (didPierce) FC.AUDIO.pierce();
    const fTxt = hpDmg > 0 ? (didPierce ? `-${hpDmg} ПРОБИТ!` : `-${hpDmg}`) : 'БЛОК!';
    const fCol = didPierce ? '#ff2e88' : (hpDmg > 0 ? '#ff4f62' : '#6ef1ff');
    this.spawnFloat(hx, hy - 34, fTxt, fCol, didPierce || hpDmg >= 350);
    this.spawnParticles(hx, hy, fCol, didPierce ? 14 : 10);

    if (h.id === 'tank' && (hadShield || h.thornT > 0) && this.boss && this.boss.hp > 0) {
      const p3 = this.hasPerk(h, 3);
      const thornDmg = Math.min(Math.round(this.boss.atk * 0.60), Math.round(rawAmt * (p3 ? 0.50 : 0.30)));
      this.damageBoss(thornDmg, '#4ce8ff', 'ШИПЫ!', false, true, h);
      if (p3) this.damagePoise(8, true, h);
    }

    if (h.hp <= 0) {
      if (this.getBuildingLv('hall') >= 5 && !h.oathUsed) {
        h.oathUsed = true;
        h.hp = 1;
        this.addHeroShield(h, Math.round(h.maxHp * 0.25));
        FC.AUDIO.parry();
        this.spawnRing(hx, hy, '#ffe066', 12, 64, 0.36, 'parry');
        this.spawnParticles(hx, hy, '#ffe066', 20);
        this.spawnFloat(hx, hy - 44, '⚔️ КЛЯТВА!', '#ffe066', true);
        this.announce(`⚔️ КЛЯТВА ОТРЯДА СПАСЛА ${h.name.toUpperCase()} (1 HP + ЩИТ)!`, '#ffe066');
        return;
      }
      const pr = this.heroes.find((x) => x.id === 'priestess' && x.alive && this.hasPerk(x, 10) && !x.angelUsed);
      if (pr) {
        pr.angelUsed = true;
        h.hp = Math.round(h.maxHp * 0.45);
        this.addHeroShield(h, 220);
        FC.AUDIO.loot();
        this.bolts.push({ kind: 'sky', x: hx, life: 0.40, maxLife: 0.40, col: '#5cff9d' });
        this.spawnParticles(hx, hy, '#5cff9d', 26);
        this.announce(`✨ АНГЕЛ КУЗНИ СПАС ${h.name.toUpperCase()}!`, '#5cff9d');
        return;
      }

      h.alive = false;
      if (this.battleStats) this.battleStats.lastHitCause = cause || (this.boss && this.boss.enraged ? 'Ярость босса' : 'Натиск босса');
      this.spawnParticles(hx, hy, '#ffaa44', 24);
      this.announce(`💀 ${h.name.toUpperCase()} ПАЛ!`, '#ff4f62');
      this.syncUltDock();
      if (this.heroes.every((x) => !x.alive)) this.endWave(false);
    }
  },


  flashScreen() {
    const fl = this.dom['flash-overlay'];
    fl.style.opacity = '0.50';
    setTimeout(() => { fl.style.opacity = '0'; }, 60);
  },


  announce(text, col = '#ffe066') {
    if (this.hubOpen) {
      this.showHubToast(text, col);
      return;
    }
    const el = this.dom['combat-announcer'];
    el.textContent = text;
    el.style.color = col;
    el.style.borderColor = col;
    el.classList.add('show');
    clearTimeout(this.announcerTimer);
    this.announcerTimer = setTimeout(() => el.classList.remove('show'), 1850);
  },


  spawnRing(x, y, col = '#ffe066', r0 = 14, r1 = 82, dur = 0.34, kind = 'ring') {
    if (this.rings.length > 20) this.rings.shift();
    this.rings.push({ x, y, col, r0, r1, life: 0, maxLife: dur, kind });
  },


  spawnBeam(cfg) {
    if (this.beams.length > 14) this.beams.shift();
    this.beams.push({ life: 0, maxLife: cfg.dur || 0.48, ...cfg });
  },


  showUltCutin(hr) {
    const el = this.dom['ult-cutin'];
    if (!el || !hr) return;
    if (this.dom['ult-cutin-img']) this.dom['ult-cutin-img'].src = FC.CONFIG.ASSETS[hr.asset] || '';
    if (this.dom['ult-cutin-hero']) this.dom['ult-cutin-hero'].textContent = `${hr.name.toUpperCase()} • УЛЬТИМЕЙТ`;
    if (this.dom['ult-cutin-name']) {
      this.dom['ult-cutin-name'].textContent = `${hr.ultName}!`;
      this.dom['ult-cutin-name'].style.color = hr.ultCol || '#ffe066';
    }
    el.style.borderColor = hr.ultCol || '#ffe066';
    el.classList.add('show');
    clearTimeout(this.ultCutinTimer);
    this.ultCutinTimer = setTimeout(() => el.classList.remove('show'), 780);
  },


  spawnParticles(x, y, col, n = 10) {
    for (let i = 0; i < n; i++) {
      if (this.particles.length > 96) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 140;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 45,
        life: 0, maxLife: 0.28 + Math.random() * 0.24,
        s: 2.4 + Math.random() * 3.4, col
      });
    }
  },


  spawnFloat(x, y, txt, col = '#fff', big = false) {
    if (this.floats.length > 14) this.floats.shift();
    const vx = big ? (Math.random() - 0.5) * 18 : ((Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 26));
    this.floats.push({ x, y, vx, vy: big ? -46 : -34, life: 0, maxLife: big ? 0.92 : 0.60, txt, col, big });
  },


  syncArmorNodes() {
    ['shield', 'horn', 'core'].forEach((k) => {
      const el = this.dom[`node-${k}`];
      if (el && this.boss) el.classList.toggle('broken', !this.boss.parts[k]);
    });
  },


  syncUltDock() {
    for (let i = 0; i < 3; i++) {
      const hr = this.heroes[i];
      const btn = this.dom[`ult-btn-${i}`];
      const img = this.dom[`ult-img-${i}`];
      const fill = this.dom[`ult-fill-${i}`];
      const cdEl = this.dom[`ult-cd-${i}`];
      const lvEl = this.dom[`ult-lv-${i}`];
      const pct = this.dom[`ult-pct-${i}`];
      if (!hr || !btn) continue;
      if (img.dataset.asset !== hr.asset) {
        img.src = FC.CONFIG.ASSETS[hr.asset];
        img.dataset.asset = hr.asset;
      }
      const onCd = hr.alive && hr.ultCdLeft > 0;
      const r = Math.min(100, Math.floor(hr.rage));
      fill.style.height = onCd ? '0%' : `${r}%`;
      cdEl.textContent = onCd ? `${Math.ceil(hr.ultCdLeft)}с` : '';
      if (lvEl) lvEl.textContent = `Ур.${hr.lv}`;
      pct.textContent = !hr.alive ? '💀' : onCd ? 'КД' : r >= 100 ? 'УЛЬТА!' : `${r}%`;
      btn.classList.toggle('ready', hr.alive && !onCd && r >= 100);
      btn.classList.toggle('on-cd', onCd);
      btn.classList.toggle('dead', !hr.alive);
    }
  },


  syncCrucibleUI() {
    const slot = this.dom['crucible-slot'];
    const img = this.dom['crucible-img'];
    const bar = this.dom['crucible-bar'];
    const fill = this.dom['crucible-bar-fill'];
    const tm = this.dom['crucible-timer'];
    const st = this.dom['crucible-stars'];
    const tag = this.dom['crucible-tag'];

    if (!this.crucible) {
      slot.classList.remove('ready', 'danger');
      img.style.display = 'none'; bar.style.display = 'none'; tm.style.display = 'none';
      st.textContent = ''; tag.style.display = 'block';
      return;
    }
    const c = this.crucible;
    const need = this.temperNeed();
    const burn = this.burnAt();
    img.src = FC.CONFIG.ASSETS[FC.CONFIG.WEAPONS[c.type].asset];
    img.style.display = 'block'; bar.style.display = 'block'; tm.style.display = 'block';
    tag.style.display = 'none';
    st.textContent = '★'.repeat(c.level);

    if (!c.tempered) {
      slot.classList.remove('ready', 'danger');
      fill.style.width = `${Math.min(100, (c.time / need) * 100)}%`;
      fill.style.background = '#ff9d1c';
      tm.textContent = `${Math.max(0, need - c.time).toFixed(1)}с`;
    } else if (!Number.isFinite(burn)) {
      slot.classList.add('ready');
      slot.classList.remove('danger');
      fill.style.width = '100%';
      fill.style.background = '#ffe066';
      tm.textContent = '∞';
    } else {
      const rem = Math.max(0, burn - c.time);
      slot.classList.add('ready');
      slot.classList.toggle('danger', rem < 1.3);
      fill.style.width = `${Math.min(100, (rem / (burn - need)) * 100)}%`;
      fill.style.background = rem < 1.3 ? '#ff2e4c' : '#6dff9e';
      tm.textContent = `${rem.toFixed(1)}с`;
    }
  },


  syncHUD() {
    this.dom['hud-boss-num'].textContent = this.run.active ? (this.run.mode === 'tower' ? `🗼 ЭТАЖ ${this.run.floor}` : `АКТ ${this.run.actIdx + 1} • ${this.run.step + 1}/5`) : `АКТ ${this.meta.bossIdx + 1}/4`;
    this.dom['gold-val'].textContent = String(this.meta.gold);
    this.dom['shard-val'].textContent = String(this.meta.shards);
    this.dom['barracks-dot'].classList.toggle('on', this.canAffordBarracks());

    const b = this.boss;
    if (b) {
      const pct = Math.max(0, (b.hp / b.maxHp) * 100);
      const stEl = this.dom['stance-pill'];
      const wkEl = this.dom['weak-pill'];
      let stTxt = '', stCls = '';
      const brkM = this.hasRelic('frost_break') ? (FC.CONFIG.BREAK_DMG_MULT_FROST || 2.15) : (FC.CONFIG.BREAK_DMG_MULT || 1.85);
      if (b.state === 'broken') { stTxt = `💥 СЛОМ #${b.breakCount || 1} ×${brkM}`; stCls = 'st-broken'; }
      else if (b.state === 'armor') { stTxt = '🟦 ПАНЦИРЬ -75%'; stCls = 'st-armor'; }
      else if (b.state === 'winding') { stTxt = b.windupKind === 'lava_slam' ? '🌋 ЛАВА-УДАР!' : '🟥 ЗАМАХ!'; stCls = 'st-winding'; }
      else if (b.state === 'casting') { stTxt = '🟨 КАСТ!'; stCls = 'st-casting'; }
      else if (b.state === 'flying') { stTxt = '🪽 В НЕБЕ!'; stCls = 'st-casting'; }
      else if (b.enraged) { stTxt = '🔥 ЯРОСТЬ!'; stCls = 'st-winding'; }
      else if (this.running && !this.tut.active) {
        const nxt = this.getNextBossAction(b);
        const nm = (FC.CONFIG.BOSS_ACTION_META || {})[nxt];
        if (nm) { stTxt = nm.intent; stCls = 'st-intent'; }
      }

      const aSec = this.dom['arena-section'];
      if (aSec) {
        aSec.classList.remove('stance-rim-winding', 'stance-rim-lava', 'stance-rim-casting', 'stance-rim-broken');
        if (this.running && !this.ended) {
          if (b.state === 'broken') aSec.classList.add('stance-rim-broken');
          else if (b.state === 'winding') aSec.classList.add(b.windupKind === 'lava_slam' ? 'stance-rim-lava' : 'stance-rim-winding');
          else if (b.state === 'casting' || b.state === 'flying') aSec.classList.add('stance-rim-casting');
        }
      }
      if (stEl) {
        if (stTxt) { stEl.style.display = 'inline-block'; stEl.textContent = stTxt; stEl.className = `stance-pill ${stCls}`; }
        else { stEl.style.display = 'none'; }
      }
      if (wkEl) {
        if (b.weakLbl) { wkEl.style.display = 'inline-block'; wkEl.textContent = b.weakLbl; }
        else { wkEl.style.display = 'none'; }
      }
      this.dom['boss-name-lbl'].textContent = `👹 ${b.name}`;
      this.dom['boss-hp-text'].textContent = `${this.fmtNum(b.hp)} / ${this.fmtNum(b.maxHp)}`;
      this.dom['boss-hp-fill'].style.width = `${pct.toFixed(1)}%`;
      this.dom['boss-hp-trail'].style.width = `${pct.toFixed(1)}%`;

      const pFill = this.dom['poise-fill'];
      const pLbl = this.dom['poise-lbl'];
      const pSt = this.dom['poise-state'];
      pFill.classList.remove('shattered', 'immune');
      pSt.classList.remove('break-now', 'immune-now');
      if (b.state === 'broken') {
        const rem = Math.max(0, b.breakDur - b.timer);
        pFill.style.width = `${(rem / Math.max(0.1, b.breakDur)) * 100}%`;
        pFill.classList.add('shattered');
        pLbl.textContent = `💥 СЛОМ #${b.breakCount || 1} (${rem.toFixed(1)}с)`;
        pSt.textContent = `×${brkM} УРОН!`;
        pSt.classList.add('break-now');
      } else if (b.state === 'flying') {
        pFill.style.width = `${Math.max(0, (b.flightPoise / Math.max(1, b.maxFlightPoise)) * 100)}%`;
        pLbl.textContent = `🪽 ЩИТ ПОЛЁТА ${Math.ceil(b.flightPoise)}`;
        pSt.textContent = 'СБЕЙ!';
        pSt.classList.add('break-now');
      } else if (b.poiseImmuneT > 0) {
        const maxIm = FC.CONFIG.POISE_IMMUNE_SEC || 4.0;
        pFill.style.width = `${Math.min(100, (b.poiseImmuneT / maxIm) * 100)}%`;
        pFill.classList.add('immune');
        pLbl.textContent = `🛡️ НЕПОКОЛЕБИМ`;
        pSt.textContent = `ИММУН ${b.poiseImmuneT.toFixed(1)}с`;
        pSt.classList.add('immune-now');
      } else {
        pFill.style.width = `${Math.max(0, (b.poise / Math.max(1, b.maxPoise)) * 100)}%`;
        pLbl.textContent = `💠 СТОЙКОСТЬ ${Math.ceil(b.poise)}`;
        pSt.textContent = b.acidT > 0 ? 'КИСЛОТА' : b.chillT > 0 ? 'ЗАМЕДЛЕН' : 'ГОТОВ';
      }

      const sec = Math.max(0, Math.ceil(b.enrageLeft));
      const mm = Math.floor(sec / 60), ss = String(sec % 60).padStart(2, '0');
      this.dom['enrage-lbl'].textContent = b.enraged ? 'ЯРОСТЬ!' : `${mm}:${ss}`;
      this.dom['hud-timer-btn'].classList.toggle('urgent', b.enraged || sec <= 15);
    }

    const fvPct = this.feverActiveT > 0 ? (this.feverActiveT / 5.5) * 100 : this.fever;
    this.dom['fever-fill'].style.width = `${Math.min(100, fvPct).toFixed(1)}%`;
    this.dom['fever-fill'].classList.toggle('hot', this.feverActiveT > 0);
    this.dom['fever-lbl'].textContent = this.feverActiveT > 0 ? `🔥 ${this.feverActiveT.toFixed(1)}с` : `🔥 ${Math.floor(this.fever)}%`;
    this.dom['combo-lbl'].textContent = this.combo > 1 ? `×${this.combo}` : '';

    const itemCount = this.grid.filter(Boolean).length;
    this.dom['btn-forge'].disabled = !this.running || this.forgeEnergy <= 0;
    this.dom['btn-forge'].classList.toggle('pulse-hint', this.running && this.forgeEnergy > 0 && itemCount <= 2);
    this.dom['forge-charge-lbl'].textContent = `⚡ ${this.forgeEnergy} / ${this.forgeMaxEnergy}`;
    if (this.crucible) this.syncCrucibleUI();
    this.syncUltDock();
  },


  // ===== BOSS STANCES & UNIQUE BOSS RHYTHM ACTIONS =====
  executeBossPatternAction(action) {
    const b = this.boss;
    if (!b || b.hp <= 0) return;
    if (action === 'winding') {
      b.state = 'winding';
      b.windupKind = 'normal';
      b.timer = 0;
      this.dom['boss-warning'].textContent = '🟥 ЗАМАХ! Брось Щит в Босса — ПАРИРУЙ!';
      this.dom['boss-warning'].classList.add('show');
      FC.AUDIO.boss();
    } else if (action === 'lava_slam') {
      b.state = 'winding';
      b.windupKind = 'lava_slam';
      b.timer = 0.20;
      this.dom['boss-warning'].textContent = '🌋 ЛАВА-УДАР! Парируй Щитом — иначе зальёт Лавой!';
      this.dom['boss-warning'].classList.add('show');
      FC.AUDIO.fire();
      FC.AUDIO.boss();
    } else if (action === 'armor') {
      this.enterBossArmorStance();
    } else if (action === 'casting') {
      this.enterBossCastStance();
    } else if (action === 'flying') {
      this.triggerDragonFlight(false);
    } else if (action === 'meteor_barrage') {
      b.state = 'idle';
      b.timer = 0.25;
      const cnt = b.isMiniboss ? 2 : (b.phase2Done ? 3 : 2);
      const bpM = this.bossPos();
      this.spawnRing(bpM.x - 12, bpM.y - 32, '#ff6a14', 20, 118, 0.44, 'nova');
      this.spawnBossBoulders(cnt);
      this.igniteAnvilCells(1);
      this.announce(`☄️ ОГНЕННЫЙ ДОЖДЬ (${cnt})! СВАЙПАЙ МЕТЕОРЫ ЗА ★2 И +1⚡!`, '#ff944d');
    } else if (action === 'cryo_lock') {
      b.state = 'idle';
      b.timer = 0.20;
      b.lunge = 0.85;
      b.cryoBarrier = Math.max(b.cryoBarrier, b.phase2Done ? 2 : 1);
      b.heroChillT = Math.max(b.heroChillT, 3.5);
      this.freezeAnvilCells(b.phase2Done ? 3 : 2);
      const bpC = this.bossPos();
      this.spawnRing(bpC.x - 16, bpC.y, '#70f2ff', 22, 165, 0.56, 'break');
      this.spawnBeam({ kind: 'frost_wave', x: bpC.x - 16, y: bpC.y, r: 135, col: '#70f2ff', dur: 0.62 });
      this.spawnParticles(bpC.x - 16, bpC.y, '#bdfaff', 26);
      FC.AUDIO.ice();
      this.shake = 9;
      this.announce('❄️ КРИО-ЗАЛП! БАРЬЕР И ЛЁД (-15%/кл.) НА НАКОВАЛЬНЕ!', '#70f2ff');
    } else if (action === 'void_swarm') {
      b.state = 'idle';
      b.timer = 0.20;
      b.lunge = 0.85;
      const bpV2 = this.bossPos();
      this.spawnBeam({ kind: 'void_rift', x: bpV2.x - 42, y: bpV2.y - 10, r: 58, col: '#d94dff', glow: '#ff9ce6', dur: 1.05 });
      this.spawnRing(bpV2.x - 42, bpV2.y - 10, '#e27dff', 18, 128, 0.48, 'ring');
      this.curseAnvilCells(b.phase2Done ? 3 : 2);
      this.spawnVoidImps(b.phase2Done ? 3 : 2);
      this.announce('👾 РАЗЛОМ БЕЗДНЫ! СНИМАЙ 🟣 ТАПОМ И СВАЙПАЙ БЕСОВ!', '#e87dff');
    } else {
      b.state = 'winding';
      b.windupKind = 'normal';
      b.timer = 0;
      this.dom['boss-warning'].textContent = '🟥 ЗАМАХ! Брось Щит в Босса — ПАРИРУЙ!';
      this.dom['boss-warning'].classList.add('show');
      FC.AUDIO.boss();
    }
  },


  enterBossArmorStance() {
    const b = this.boss;
    if (!b) return;
    b.state = 'armor';
    b.timer = 0;
    b.armorHitsLeft = 3;
    FC.AUDIO.clang(0.75);
    this.dom['boss-warning'].textContent = '🟦 ПАНЦИРЬ! Ломай Молотом 🔥 или Алхимиком';
    this.dom['boss-warning'].classList.add('show');
    this.announce('🟦 БОСС ПОДНЯЛ ПАНЦИРЬ (-75% УРОНА)!', '#7ce2ff');
  },


  enterBossCastStance() {
    const b = this.boss;
    if (!b) return;
    if (b.id === 'dragon') {
      this.triggerDragonFlight(false);
      return;
    }
    b.state = 'casting';
    b.timer = 0;
    b.castDur = 4.4;
    FC.AUDIO.boss();
    this.dom['boss-warning'].textContent = '🟨 КАСТ! Сбей Копьём/Бомбой ★2+ или Магом';
    this.dom['boss-warning'].classList.add('show');
    this.announce('🟨 КАСТ ПРОБЬЁТ 60% ЩИТОВ! СБЕЙ ЗА +2⚡ И 🔥СТАЛЬ!', '#ffe066');
  },


  executeBossCastFinish() {
    const b = this.boss;
    if (!b) return;
    b.state = 'idle';
    b.timer = 0;
    b.lunge = 1.0;
    this.dom['boss-warning'].classList.remove('show');
    this.shake = 15;
    FC.AUDIO.phaseRoar();
    if (b.id === 'lava' || b.id === 'goblin') {
      this.igniteAnvilCells(b.phase2Done ? 3 : 2);
      if (b.id === 'goblin') this.forgeEnergy = Math.max(0, this.forgeEnergy - 1);
      this.spawnBossBoulders(b.id === 'goblin' ? 1 : 2);
    } else if (b.id === 'cryo' || b.id === 'lich') {
      this.freezeAnvilCells(b.phase2Done ? 3 : 2);
      b.cryoBarrier = Math.max(b.cryoBarrier, 1);
      this.spawnBossBoulders(2);
    } else if (b.id === 'void') {
      this.spawnVoidImps(b.phase2Done ? 3 : 2);
      this.curseAnvilCells(2);
    }
    // Also deal AoE shockwave!
    const bp = this.bossPos();
    this.waves.push({
      x: bp.x - 36, y: bp.y + 24, targetX: this.w * 0.10,
      t: 0, dur: 0.36, col: b.elemCol, glow: b.elemGlow, hitDone: false, isBreath: true
    });
  },


  igniteAnvilCells(cnt) {
    let placed = 0;
    const indices = [0,1,2,3,4,5,6,7,8,9,10,11].sort(() => Math.random() - 0.5);
    for (const i of indices) {
      if (placed >= cnt) break;
      if (this.cellHazards[i]) continue;
      // v4.0: Lava is a REAL hazard (burns item in 2.6s, NO free x2 temper!)
      this.cellHazards[i] = { kind: 'lava', time: 2.6 };
      placed++;
    }
    if (placed > 0) {
      FC.AUDIO.fire();
      this.announce('🔥 ЛАВА! СПАСИ СТАЛЬ ЗА >1с — ИНАЧЕ ВСПЫХНЕТ!', '#ff5533');
      this.renderGrid();
    }
  },


  freezeAnvilCells(cnt) {
    let placed = 0;
    const indices = [0,1,2,3,4,5,6,7,8,9,10,11].sort(() => Math.random() - 0.5);
    for (const i of indices) {
      if (placed >= cnt) break;
      if (this.cellHazards[i]) continue;
      this.cellHazards[i] = { kind: 'ice', hp: 2 };
      placed++;
    }
    if (placed > 0) this.renderGrid();
  },


  curseAnvilCells(cnt) {
    let placed = 0;
    const indices = [0,1,2,3,4,5,6,7,8,9,10,11].sort(() => Math.random() - 0.5);
    for (const i of indices) {
      if (placed >= cnt) break;
      if (this.cellHazards[i]) continue;
      this.cellHazards[i] = { kind: 'void', hp: 1 };
      placed++;
    }
    if (placed > 0) this.renderGrid();
  },


  triggerDragonFlight(forced = false) {
    const b = this.boss;
    if (!b || (!forced && (b.state === 'flying' || b.state === 'broken'))) return;
    b.state = 'flying';
    b.timer = 0;
    b.flightPoise = b.maxFlightPoise;
    FC.AUDIO.boss();
    this.dom['boss-warning'].textContent = '🪽 ДРАКОН В НЕБЕ! Сбей Копьём ★2+ или Магом';
    this.dom['boss-warning'].classList.add('show');
    if (!forced) this.announce('🪽 ДРАКОН ВЗЛЕТЕЛ! 5.0с ДО ОГНЕННОГО ДЫХАНИЯ!', '#ff8833');
  },


  spawnVoidImps(cnt) {
    const alive = this.heroes.filter((h) => h.alive);
    if (!alive.length) return;
    const bp = this.bossPos();
    this.forgeEnergy = Math.max(0, this.forgeEnergy - 1);
    FC.AUDIO.boss();
    this.announce(`👾 РОЙ БЕСОВ (${cnt})! СВАЙПАЙ ИЛИ СБИВАЙ!`, '#e27dff');
    for (let i = 0; i < cnt; i++) {
      const hero = alive[Math.floor(Math.random() * alive.length)];
      this.minions.push({
        sx: bp.x - 30, sy: bp.y - 50 + i * 32,
        x: bp.x - 30, y: bp.y - 50 + i * 32,
        tx: hero.rx * this.w, ty: hero.ry * this.h - 10,
        t: -i * 0.42, dur: 2.85, r: 24, hero
      });
    }
  },


  spawnBossBoulders(cnt = 1) {
    const alive = this.heroes.filter((h) => h.alive);
    if (!alive.length) return;
    const bp = this.bossPos();
    this.boss.lunge = 0.75;
    FC.AUDIO.fire();
    for (let i = 0; i < cnt; i++) {
      const hero = alive[Math.floor(Math.random() * alive.length)];
      this.boulders.push({
        sx: bp.x - 24, sy: bp.y - 38,
        tx: hero.rx * this.w, ty: hero.ry * this.h - 10,
        x: bp.x - 24, y: bp.y - 38,
        t: -i * 0.45, dur: 2.15, r: 20, rot: 0, hero,
        col: this.boss.elemCol, glow: this.boss.elemGlow
      });
    }
  },


  // ===== MAIN TICK (60 FPS) =====
  tick(dt) {
    this.t += dt;
    const modalOpen = this.dom['barracks-modal'].classList.contains('open') || (this.dom['recipes-modal'] && this.dom['recipes-modal'].classList.contains('open'));
    if (this.hubOpen) {
      if (this.hubTab === 'citadel' && !modalOpen) this.renderCitadelCanvas(dt);
      return;
    }

    for (const em of this.embers) {
      em.x += em.vx * dt; em.y += em.vy * dt;
      if (em.y < -10) { em.y = this.h + 5; em.x = Math.random() * this.w; }
    }

    if (!this.running || modalOpen) {
      this.renderArena(); return;
    }
    if (this.battleStats && !this.tut.active && !this.ended) this.battleStats.dur += dt;
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      this.renderArena(); return;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

    if (this.feverActiveT > 0) {
      this.feverActiveT = Math.max(0, this.feverActiveT - dt);
      if (this.feverActiveT <= 0) {
        this.fever = 0;
        this.dom['fever-vignette'].classList.remove('active');
      }
    } else if (this.fever > 0) {
      this.fever = Math.max(0, this.fever - dt * 2.5);
    }
    if (this.combo > 0) {
      this.comboDecayT -= dt;
      if (this.comboDecayT <= 0) this.combo = 0;
    }

    // 1. Anti-Spam Forge Charge Regen + Auto-Drop (paused during 15s tutorial)
    if (!this.tut.active) {
    const regenSec = FC.CONFIG.FORGE_REGEN_SEC || 2.35;
    if (this.forgeEnergy < this.forgeMaxEnergy) {
      this.forgeRegenAcc += dt;
      if (this.forgeRegenAcc >= regenSec) { this.forgeRegenAcc -= regenSec; this.forgeEnergy++; }
    }
    const itemCount = this.grid.filter(Boolean).length;
    const baseDrop = this.feverActiveT > 0
      ? (FC.CONFIG.AUTODROP_FEVER || 1.95)
      : itemCount <= 1
        ? (FC.CONFIG.AUTODROP_LOW || 2.60)
        : (FC.CONFIG.AUTODROP_NORMAL || 4.40);
    const dropInterval = this.hasDecree('mobilize') ? (baseDrop * 0.75) : baseDrop;
    this.autoDropAcc += dt;
    if (this.autoDropAcc >= dropInterval) {
      this.autoDropAcc = 0;
      const empty = this.findFreeAnvilCell();
      if (empty !== -1) {
        const pool = ['hammer', 'shield', 'spear', 'bomb'];
        const isCrit = this.feverActiveT > 0 || Math.random() < this.masterCritChance();
        this.grid[empty] = { type: pool[Math.floor(Math.random() * pool.length)], level: isCrit ? 2 : 1, tempered: false };
        this.renderGrid();
      }
    }

    if (this.hasRelic('forge_magnet')) {
      this.run.magnetAcc = (this.run.magnetAcc || 0) + dt;
      if (this.run.magnetAcc >= 7.0) {
        this.run.magnetAcc = 0;
        const em = this.findFreeAnvilCell();
        if (em !== -1) {
          const pool = ['hammer', 'shield', 'spear', 'bomb'];
          this.grid[em] = { type: pool[Math.floor(Math.random() * pool.length)], level: 2, tempered: false };
          this.renderGrid();
        }
      }
    }

    }
    // 2. Anvil Hazards: Lava Burnout + Void Curse Siphon (Heals Boss + Drains Rage!)
    let hazDirty = false;
    let voidCount = 0;
    for (let i = 0; i < 12; i++) {
      const hz = this.cellHazards[i];
      if (!hz) continue;
      if (hz.kind === 'void') { voidCount++; continue; }
      if (hz.kind !== 'lava') continue;
      hz.time -= dt;
      if (hz.time <= 0) {
        this.cellHazards[i] = null;
        const hadItem = Boolean(this.grid[i]);
        if (hadItem) this.grid[i] = null;
        if (this.forgeEnergy > 0) this.forgeEnergy--;
        FC.AUDIO.fire();
        if (this.battleStats) this.battleStats.lavaBurned++;
        const frontH = this.heroes.find((x) => x.id === 'tank' && x.alive) || this.heroes.find((x) => x.alive);
        if (frontH) this.damageHero(frontH, Math.round(frontH.maxHp * (FC.CONFIG.LAVA_BURN_HP_PCT || 0.08)), 1.0, 'Ожог от Лавы');
        this.announce(hadItem ? '🔥 ЛАВА СОЖГЛА СТАЛЬ! -1⚡ И ОЖОГ!' : '🔥 ЛАВА ВСПЫХНУЛА! -1⚡ И ОЖОГ!', '#ff5566');
        hazDirty = true;
      }
    }

    if (voidCount > 0 && !this.tut.active && this.boss && this.boss.hp > 0) {
      const iv = FC.CONFIG.VOID_CURSE_INTERVAL || 2.5;
      this.voidCurseAcc += dt;
      if (this.voidCurseAcc >= iv) {
        this.voidCurseAcc -= iv;
        const healPct = Math.min(FC.CONFIG.VOID_CURSE_MAX_HEAL || 0.09, voidCount * (FC.CONFIG.VOID_CURSE_HEAL_PCT || 0.03));
        const healAmt = Math.max(100, Math.round(this.boss.maxHp * healPct));
        if (this.battleStats) this.battleStats.bossHealed += healAmt;
        this.boss.hp = Math.min(this.boss.maxHp, this.boss.hp + healAmt);
        const bpV = this.bossPos();
        this.bolts.push({ kind: 'siphon', sx: this.w * 0.50, sy: this.h - 4, tx: bpV.x, ty: bpV.y, life: 0.42, maxLife: 0.42, col: '#e463ff' });
        this.spawnParticles(bpV.x, bpV.y, '#e463ff', 18);
        this.spawnFloat(bpV.x, bpV.y - 54, `+${healAmt} 🟣 ХИЛ!`, '#f08cff', true);
        const drain = FC.CONFIG.VOID_CURSE_RAGE_DRAIN || 10;
        for (const hr of this.heroes) {
          if (hr.alive && hr.rage > 0) {
            hr.rage = Math.max(0, hr.rage - drain);
            this.spawnParticles(hr.rx * this.w, hr.ry * this.h - 10, '#d94dff', 6);
          }
        }
        FC.AUDIO.curse();
        this.announce(`🟣 ПРОКЛЯТИЕ ХИЛИТ БОССА (+${Math.round(healPct * 100)}%) И КРАДЁТ -${drain}% ЯРОСТИ!`, '#e87dff');
      }
    } else {
      this.voidCurseAcc = 0;
    }

    if (hazDirty) this.renderGrid();
    else {
      const cells = this.dom['anvil-grid'].querySelectorAll('.grid-cell');
      const remV = Math.max(0, (FC.CONFIG.VOID_CURSE_INTERVAL || 2.5) - this.voidCurseAcc);
      for (let i = 0; i < 12; i++) {
        const hz = this.cellHazards[i];
        if (!hz) continue;
        if (hz.kind === 'lava') {
          const bdg = cells[i]?.querySelector('.hazard-badge');
          if (bdg) bdg.textContent = `🔥${Math.max(0, hz.time).toFixed(1)}с`;
        } else if (hz.kind === 'void') {
          const vEl = cells[i]?.querySelector('.void-cd');
          if (vEl) vEl.textContent = `ХИЛ ${remV.toFixed(1)}с`;
        }
      }
      if (voidCount > 0) this.syncHazardAlertBar();
    }

    // 3. Crucible (Tempers to x1.85 dmg & 6/6 durability!)
    if (this.crucible) {
      const c = this.crucible;
      c.time += dt;
      if (!c.tempered && c.time >= this.temperNeed()) {
        c.tempered = true;
        FC.AUDIO.fire();
        if (this.hasRelic('blood_crucible')) {
          const fh = this.heroes.find((x) => x.alive);
          if (fh) fh.hp = Math.max(1, fh.hp - Math.round(fh.maxHp * 0.06));
        }
        this.announce('🔥 ЗАКАЛЕНО (×1.55 И +3 УДАРА)! ДАЙ ГЕРОЮ!', '#ffe066');
      }
      if (Number.isFinite(this.burnAt()) && c.time >= this.burnAt()) {
        this.crucible = null;
        FC.AUDIO.boss();
        this.announce('💨 ПЕРЕГОРЕЛО В ТИГЛЕ!', '#ff4f62');
        this.syncCrucibleUI();
      }
    }

    // 4. Heroes Auto-Attack with REAL WEAPON DURABILITY!
    const bp = this.bossPos();
    const anvilIceSlow = this.getAnvilIceSlow();
    const chillFactor = Math.max(0.40, ((this.boss && this.boss.heroChillT > 0) ? 0.68 : 1.0) - anvilIceSlow);
    for (const h of this.heroes) {
      if (!h.alive) continue;
      if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - dt);
      if (h.lunge > 0) h.lunge = Math.max(0, h.lunge - dt * 4.5);
      if (h.swingT > 0) h.swingT = Math.max(0, h.swingT - dt * 4.2);
      if (h.dashT > 0) h.dashT = Math.max(0, h.dashT - dt);
      if (h.thornT > 0) h.thornT = Math.max(0, h.thornT - dt);
      if (h.ultCdLeft > 0) h.ultCdLeft = Math.max(0, h.ultCdLeft - dt);

      if (h.regen > 0 && h.hp < h.maxHp) {
        h.regenAcc += dt;
        if (h.regenAcc >= 1.0) {
          h.regenAcc -= 1.0;
          h.hp = Math.min(h.maxHp, h.hp + h.regen);
        }
      }

      const wpn = h.equippedWpn;
      const bersLow = (h.id === 'berserk' && this.hasPerk(h, 6) && h.hp / h.maxHp < 0.55);
      const allArmed = this.hasRelic('colossus_banner') && this.heroes.filter((x) => x.alive).every((x) => x.equippedWpn);
      const spdM = (wpn ? 1.20 : 0.78) * (allArmed ? 1.28 : 1.0) * (this.feverActiveT > 0 ? 1.18 : 1.0) * (bersLow ? 1.30 : 1.0) * chillFactor;
      if (!this.tut.active) h.cdLeft -= dt * spdM;

      if (h.cdLeft <= 0 && this.boss && this.boss.hp > 0) {
        h.cdLeft = h.cd;
        h.atkCount++;

        if (!wpn) {
          // Bare fists — weak! Player needs to forge and equip them!
          h.lunge = 0.55;
          this.addHeroRage(h, 1);
          const fistDmg = Math.max(12, Math.round(h.atk * 0.28));
          this.damageBoss(fistDmg, '#a59cb5', '', false, h.id === 'mage' || h.id === 'priestess', h);
        } else {
          // ARMED STRIKE! Scaled by Hero ATK * Weapon Rank * Temper * Synergy!
          const rMult = FC.CONFIG.HERO_WPN_MULTS[wpn.level] || 1.0;
          const tMult = wpn.tempered ? (FC.CONFIG.TEMPER_DMG_MULT || 1.55) : 1.0;
          const synM = (wpn.type === h.matchWpn) ? 1.25 : 1.0;
          const isWeakH = this.boss && this.boss.weakWpn === wpn.type;
          const wM = FC.CONFIG.WEAK_DMG_MULT || 1.35;
          const dmg = Math.round(h.atk * rMult * tMult * synM * (isWeakH ? wM : 1.0) * (bersLow ? 1.30 : 1.0) * (this.hasRelic('brittle_damascus') ? 1.60 : 1.0));
          if (wpn.tempered && this.hasRelic('vamp_temper')) this.healLowestHero(Math.max(15, Math.round(dmg * 0.12)));
          const poiseHit = Math.round((6 + wpn.level * 4) * (wpn.tempered ? 1.25 : 1.0));

          this.addHeroRage(h, wpn.type === h.matchWpn ? 8 : 5);
          if (this.boss.state === 'armor') {
            this.boss.armorHitsLeft--;
            if (this.boss.armorHitsLeft <= 0) this.breakBossArmor();
          }

          h.swingT = 1.0;
          if (h.id === 'berserk') {
            h.dashT = 0.26;
            this.slashes.push({ x: bp.x - 24, y: bp.y - 4 + (Math.random() - 0.5) * 24, a: -0.7 + Math.random() * 1.4, r: 42, col: h.ultCol, life: 0.22, maxLife: 0.22 });
            this.damageBoss(dmg, h.ultCol, '', true, false, h);
            this.damagePoise(poiseHit, false, h);
            if (this.hasPerk(h, 3) && Math.random() < 0.55) {
              this.boss.bleedStacks = Math.min(3, this.boss.bleedStacks + 1);
              this.boss.bleedT = 4.0;
              this.boss.bleedBase = Math.round(95 * h.ultScale);
            }
          } else if (h.id === 'valkyrie') {
            h.dashT = 0.26;
            const isStorm = this.hasPerk(h, 6) && h.atkCount % 3 === 0;
            const brkM = (this.hasPerk(h, 10) && this.boss.state === 'broken') ? 1.5 : 1.0;
            if (isStorm && this.boss.cryoBarrier > 0) this.shatterCryoBarrier(1);
            if (isStorm && this.boss.state === 'armor') this.breakBossArmor();
            this.slashes.push({ x: bp.x - 24, y: bp.y - 4, a: -0.35, r: isStorm ? 56 : 42, col: '#ffd84d', life: 0.22, maxLife: 0.22 });
            this.damageBoss(Math.round(dmg * (isStorm ? 1.6 : 1.0) * brkM), '#ffd84d', isStorm ? 'БУРЯ!' : '', true, true, h);
            this.damagePoise(isStorm ? 26 : poiseHit, true, h);
          } else if (h.id === 'mage') {
            h.lunge = 0.85;
            this.bolts.push({ kind: 'staff', sx: h.rx * this.w + 22, sy: h.ry * this.h - 14, tx: bp.x - 16, ty: bp.y - 14, life: 0.20, maxLife: 0.20, col: h.ultCol });
            this.damageBoss(dmg, h.ultCol, '', true, true, h);
            const p3 = this.hasPerk(h, 3);
            if (p3) {
              this.bolts.push({ kind: 'staff', sx: h.rx * this.w + 22, sy: h.ry * this.h - 6, tx: bp.x - 8, ty: bp.y + 8, life: 0.22, maxLife: 0.22, col: '#b5fcff' });
              this.damageBoss(Math.round(dmg * 0.55), '#b5fcff', '', false, true, h);
            }
            this.damagePoise(poiseHit + (p3 ? 5 : 0), true, h);
          } else if (h.id === 'priestess') {
            h.lunge = 0.85;
            this.bolts.push({ kind: 'staff', sx: h.rx * this.w + 22, sy: h.ry * this.h - 14, tx: bp.x - 16, ty: bp.y - 14, life: 0.20, maxLife: 0.20, col: h.ultCol });
            const dealt = this.damageBoss(dmg, h.ultCol, '', true, true, h) || dmg;
            this.damagePoise(poiseHit, true, h);
            if (this.hasPerk(h, 3)) this.healLowestHero(Math.round(dealt * 0.40));
          } else {
            h.lunge = 1.0;
            const isR = h.id === 'alchemist';
            this.projs.push({
              kind: 'heroBolt', sx: h.rx * this.w + 26, sy: h.ry * this.h - 8,
              tx: bp.x - 20, ty: bp.y + 2,
              t: 0, dur: 0.20, dmg, poise: poiseHit, col: h.ultCol, r: 7.5,
              isRanged: isR, sourceHero: h
            });
          }

          // Consume 1 Weapon Durability!
          wpn.charges--;
          if (wpn.charges <= 0 && this.hasDecree('iron_guard') && !h.ironSaveUsed) {
            h.ironSaveUsed = true;
            wpn.charges = 2;
            FC.AUDIO.clang(1.3);
            this.spawnRing(h.rx * this.w, h.ry * this.h, '#6ef1ff', 10, 44, 0.28, 'ring');
            this.spawnFloat(h.rx * this.w, h.ry * this.h - 44, '🏰 АВАНГАРД +2', '#6ef1ff', false);
          } else if (wpn.charges <= 0) {
            h.equippedWpn = null;
            FC.AUDIO.shatter();
            this.spawnParticles(h.rx * this.w + 10, h.ry * this.h - 12, '#ffbe3b', 14);
            this.spawnFloat(h.rx * this.w, h.ry * this.h - 44, '💥 СЛОМАНО!', '#ff8c9e', false);
            if (this.hasRelic('reaper_blades') && this.boss && this.boss.hp > 0) {
              this.damageBoss(Math.round(h.atk * 1.75), '#ff4f62', 'ЖНЕЦ!', true, true, h);
              this.damagePoise(10, true, h);
            }
            if (this.hasRelic('forge_echo')) {
              this.addHeroRage(h, 20);
              this.forgeEnergy = Math.min(this.forgeMaxEnergy, this.forgeEnergy + 1);
            }
          }
        }
      }
    }

    // 5. Boss State Machine (3 Active Stances + Enrage!)
    const b = this.boss;
    if (b && b.hp > 0) {
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      if (b.recoil > 0) b.recoil = Math.max(0, b.recoil - dt * 32);
      if (b.lunge > 0) b.lunge = Math.max(0, b.lunge - dt * 3.8);
      if (b.markT > 0) b.markT = Math.max(0, b.markT - dt);
      if (b.chillT > 0) b.chillT = Math.max(0, b.chillT - dt);
      if (b.heroChillT > 0) b.heroChillT = Math.max(0, b.heroChillT - dt);
      if (b.acidT > 0) b.acidT = Math.max(0, b.acidT - dt);
      if (b.poiseImmuneT > 0) b.poiseImmuneT = Math.max(0, b.poiseImmuneT - dt);

      if (b.bleedT > 0 && b.bleedStacks > 0) {
        b.bleedT -= dt;
        b.bleedAcc += dt;
        if (b.bleedAcc >= 1.0) {
          b.bleedAcc -= 1.0;
          this.damageBoss(b.bleedBase * b.bleedStacks, '#ff4560', '🩸', false, true);
        }
        if (b.bleedT <= 0) b.bleedStacks = 0;
      }

      if (!b.enraged && !this.tut.active) {
        b.enrageLeft = Math.max(0, b.enrageLeft - dt);
        if (b.enrageLeft <= 0) {
          b.enraged = true;
          if (this.battleStats) this.battleStats.enragedHit = true;
          this.dom['fever-vignette'].classList.remove('active');
          this.dom['fever-vignette'].classList.add('enraged');
          FC.AUDIO.phaseRoar();
          this.shake = 14;
          this.announce('🔥 ЯРОСТЬ БОССА! УРОН ×2.1 И УСКОРЕНИЕ!', '#ff2e4c');
        }
      }

      const targetFly = b.state === 'flying' ? Math.min(72, this.h * 0.21) : 0;
      b.flyY += (targetFly - b.flyY) * Math.min(1, dt * 8);
      const targetKneel = b.state === 'broken' ? 1 : 0;
      b.kneel += (targetKneel - b.kneel) * Math.min(1, dt * 10);

      if (!b.parts.shield || b.phase2Done) {
        b.smokeAcc += dt;
        if (b.smokeAcc >= 0.18) {
          b.smokeAcc = 0;
          this.particles.push({
            x: bp.x + (Math.random() - 0.5) * 44, y: bp.y - 24 + (Math.random() - 0.5) * 32,
            vx: (Math.random() - 0.5) * 18, vy: -45 - Math.random() * 25,
            life: 0, maxLife: 0.65, s: 5.5, col: 'rgba(30,22,38,0.75)'
          });
        }
      }

      const bossRate = this.tut.active ? 0 : ((b.enraged ? 1.45 : 1.0) * (b.chillT > 0 ? 0.70 : 1.0) * (this.hasMutator('storm_tower') ? 1.15 : 1.0));
      // Regular Boss Cleave Pressure during Idle / Armor (Ends zero-damage fights!)
      if ((b.state === 'idle' || b.state === 'armor') && bossRate > 0) {
        b.autoAtkTimer -= dt * bossRate * (b.phase2Done ? 1.22 : 1.0);
        if (b.autoAtkTimer <= 0) {
          b.autoAtkTimer = b.autoCd || 2.55;
          b.lunge = 0.65;
          const front = this.heroes.find((h) => h.id === 'tank' && h.alive) || this.heroes.find((h) => h.alive);
          if (front) {
            FC.AUDIO.boss();
            const fx = front.rx * this.w, fy = front.ry * this.h;
            this.slashes.push({ x: fx + 8, y: fy - 6, a: 2.6, r: 44, col: b.elemCol || '#ff4f62', life: 0.24, maxLife: 0.24 });
            this.damageHero(front, Math.round(b.atk * 0.55));
            this.heroes.forEach((al) => {
              if (al.alive && al !== front) this.damageHero(al, Math.round(b.atk * 0.28));
            });
          }
        }
      }
      if (b.state === 'idle') {
        b.timer += dt * bossRate;
        if (b.timer >= b.idle) {
          b.timer = 0;
          const nextAct = this.getNextBossAction(b);
          b.cycleCount++;
          this.executeBossPatternAction(nextAct);
        }
      } else if (b.state === 'winding') {
        b.timer += dt * bossRate;
        if (b.timer >= b.windup) {
          const isLavaSlam = b.windupKind === 'lava_slam';
          b.state = 'idle'; b.windupKind = 'normal'; b.timer = 0; b.lunge = 1.0;
          this.dom['boss-warning'].classList.remove('show');
          this.shake = isLavaSlam ? 15 : 13;
          FC.AUDIO.boss();
          if (isLavaSlam) this.igniteAnvilCells(b.phase2Done ? 3 : 2);
          this.waves.push({
            x: bp.x - 36, y: bp.y + 34, targetX: this.w * 0.12,
            t: 0, dur: 0.34, col: b.elemCol, glow: b.elemGlow, hitDone: false, isBreath: false
          });
        }
      } else if (b.state === 'armor') {
        b.timer += dt * bossRate;
        if (b.timer >= 5.2) {
          b.state = 'idle'; b.timer = 0; b.armorHitsLeft = 0;
          this.dom['boss-warning'].classList.remove('show');
        }
      } else if (b.state === 'casting') {
        b.timer += dt * bossRate;
        if (b.timer >= b.castDur) {
          this.executeBossCastFinish();
        }
      } else if (b.state === 'flying') {
        b.timer += dt;
        if (b.timer >= 5.0) {
          b.state = 'idle'; b.timer = 0; b.lunge = 1.0; b.flightPoise = 0;
          this.dom['boss-warning'].classList.remove('show');
          this.shake = 16;
          FC.AUDIO.fire(); FC.AUDIO.phaseRoar();
          this.waves.push({
            x: bp.x - 40, y: bp.y + 10, targetX: this.w * 0.08,
            t: 0, dur: 0.38, col: '#ff3b1f', glow: '#ffe066', hitDone: false, isBreath: true
          });
          this.announce('🔥 ОГНЕННОЕ ДЫХАНИЕ! ПОЛ-ОТРЯДА ВЫЖЖЕНО!', '#ff4f62');
        }
      } else if (b.state === 'broken') {
        b.timer += dt;
        if (b.timer >= b.breakDur) {
          b.state = 'idle'; b.timer = 0;
          const maxCap = Math.round((b.basePoise || b.maxPoise) * (FC.CONFIG.POISE_MAX_CAP_MULT || 4.2));
          b.maxPoise = Math.min(maxCap, Math.round(b.maxPoise * (FC.CONFIG.POISE_ESCALATE || 1.45)));
          b.poise = b.maxPoise;
          b.poiseImmuneT = FC.CONFIG.POISE_IMMUNE_SEC || 4.0;
          b.autoAtkTimer = 1.1;
          this.dom['boss-hud'].classList.remove('broken-hud');
          this.announce(`🛡️ НЕПОКОЛЕБИМ (${b.poiseImmuneT.toFixed(0)}с)! Стойкость ↑ ${b.maxPoise}`, '#e2c2ff');
        }
      }
    }

    // 6. Boss Shockwaves
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wv = this.waves[i];
      wv.t += dt;
      const u = Math.min(1, wv.t / wv.dur);
      wv.cx = wv.x + (wv.targetX - wv.x) * u;
      if (u >= 0.62 && !wv.hitDone) {
        wv.hitDone = true;
        if (wv.isBreath) {
          if (this.battleStats) this.battleStats.unblockedSpecials++;
          const spP = FC.CONFIG.PIERCE_SPECIAL_PCT || 0.60;
          this.heroes.forEach((h) => { if (h.alive) this.damageHero(h, this.boss.specialDmg, spP, 'Несбитый Каст / Дыхание'); });
        } else {
          const wP = FC.CONFIG.PIERCE_WINDUP_PCT || 0.35;
          const tank = this.heroes.find((h) => h.id === 'tank' && h.alive) || this.heroes.find((h) => h.alive);
          if (tank) {
            this.damageHero(tank, this.boss.atk, wP, 'Незапарированный Замах');
            this.heroes.forEach((h) => {
              if (h.alive && h !== tank) this.damageHero(h, Math.round(this.boss.atk * 0.44), 0.20, 'Незапарированный Замах');
            });
          }
        }
      }
      if (u >= 1) this.waves.splice(i, 1);
    }

    // 7. Projectiles
    for (let i = this.projs.length - 1; i >= 0; i--) {
      const p = this.projs[i];
      p.t += dt;
      if (p.t < 0) continue;
      p.spin = (p.spin || 0) + dt * 16;
      if (p.kind === 'weapon' && p.trail) {
        const uu = Math.min(1, p.t / p.dur);
        const curX = p.sx + (p.tx - p.sx) * uu;
        const curY = p.sy + (p.ty - p.sy) * uu - Math.sin(uu * Math.PI) * 62;
        p.trail.push({ x: curX, y: curY });
        if (p.trail.length > 7) p.trail.shift();
        if (p.item.tempered && Math.random() < 0.65) {
          this.particles.push({ x: curX, y: curY, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 25, life: 0, maxLife: 0.24, s: 3.4, col: '#ffbe3b' });
        }
      }
      if (p.t >= p.dur) {
        this.projs.splice(i, 1);
        if (p.kind === 'weapon') this.resolveWeaponImpact(p);
        else if (p.kind === 'deflect') {
          this.damageBoss(p.dmg, p.col, 'ОТРАЖЕНО!', true, true);
          this.damagePoise(p.poise || 22, true);
        } else if (p.kind === 'alchBomb') {
          FC.AUDIO.fire();
          if (p.sourceHero && this.hasPerk(p.sourceHero, 3)) this.boss.acidT = 5.0;
          if (this.boss.state === 'armor') this.breakBossArmor();
          this.damageBoss(p.dmg, '#ff7b1c', 'ЦЕПЬ!', true, true, p.sourceHero);
          this.damagePoise(p.poise || 20, true, p.sourceHero);
        } else {
          this.damageBoss(p.dmg, p.col, '', true, Boolean(p.isRanged), p.sourceHero);
          if (p.poise) this.damagePoise(p.poise, Boolean(p.isRanged), p.sourceHero);
        }
      }
    }

    // 8. Void Imps
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const mn = this.minions[i];
      mn.t += dt;
      if (mn.t < 0) continue;
      const u = Math.min(1, mn.t / mn.dur);
      mn.x = mn.sx + (mn.tx - mn.sx) * u;
      mn.y = mn.sy + (mn.ty - mn.sy) * u + Math.sin(u * Math.PI * 3) * 18;
      if (u >= 1) {
        this.minions.splice(i, 1);
        FC.AUDIO.boss();
        this.spawnParticles(mn.x, mn.y, '#d94dff', 22);
        const tgt = (mn.hero && mn.hero.alive) ? mn.hero : this.heroes.find((h) => h.alive);
        if (this.battleStats) this.battleStats.unblockedSpecials++;
        if (tgt) this.damageHero(tgt, this.boss.specialDmg, FC.CONFIG.PIERCE_SPECIAL_PCT || 0.60, 'Пропущенный Бес Бездны');
      }
    }

    // 9. Meteors
    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const bd = this.boulders[i];
      bd.t += dt;
      if (bd.t < 0) continue;
      const u = Math.min(1, bd.t / bd.dur);
      bd.x = bd.sx + (bd.tx - bd.sx) * u;
      bd.y = bd.sy + (bd.ty - bd.sy) * u - Math.sin(u * Math.PI) * 92;
      bd.rot += dt * 6;
      if (Math.random() < 0.45) {
        this.particles.push({ x: bd.x, y: bd.y, vx: 25, vy: -10, life: 0, maxLife: 0.22, s: 4, col: bd.col });
      }
      if (u >= 1) {
        this.boulders.splice(i, 1);
        if (this.battleStats) this.battleStats.unblockedSpecials++;
        if (bd.hero && bd.hero.alive) this.damageHero(bd.hero, this.boss.specialDmg, FC.CONFIG.PIERCE_SPECIAL_PCT || 0.60, 'Пропущенный Метеор');
      }
    }

    // 10. Debris & FX
    const floorY = this.h * 0.88;
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const db = this.debris[i];
      db.life += dt; db.vy += 460 * dt; db.x += db.vx * dt; db.y += db.vy * dt; db.rot += db.vrot * dt;
      if (db.y > floorY) { db.y = floorY; db.vy = -db.vy * 0.42; db.vx *= 0.68; }
      if (db.life >= db.maxLife) this.debris.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) { this.slashes[i].life -= dt; if (this.slashes[i].life <= 0) this.slashes.splice(i, 1); }
    for (let i = this.bolts.length - 1; i >= 0; i--) { this.bolts[i].life -= dt; if (this.bolts[i].life <= 0) this.bolts.splice(i, 1); }
    for (let i = this.rings.length - 1; i >= 0; i--) { this.rings[i].life += dt; if (this.rings[i].life >= this.rings[i].maxLife) this.rings.splice(i, 1); }
    for (let i = this.beams.length - 1; i >= 0; i--) { this.beams[i].life += dt; if (this.beams[i].life >= this.beams[i].maxLife) this.beams.splice(i, 1); }
    if (this.swipe && this.swipe.points.length) {
      for (let i = this.swipe.points.length - 1; i >= 0; i--) { this.swipe.points[i].life -= dt; if (this.swipe.points[i].life <= 0) this.swipe.points.splice(i, 1); }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt; pt.vy += 280 * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.life >= pt.maxLife) this.particles.splice(i, 1);
    }
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const fl = this.floats[i];
      fl.life += dt; fl.x += (fl.vx || 0) * dt; fl.vx = (fl.vx || 0) * 0.94; fl.y += fl.vy * dt;
      if (fl.life >= fl.maxLife) this.floats.splice(i, 1);
    }

    this.renderArena();
  },


  // ===== HIGH-DPI 60 FPS ARENA RENDERER =====
  renderArena() {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.w, h = this.h;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

    const bgKey = this.boss ? this.boss.bg : 'bg_lava';
    const bg = this.imgs[bgKey] || this.imgs.bg_lava;
    if (bg) {
      const sc = Math.max(w / bg.width, h / bg.height);
      const dw = bg.width * sc, dh = bg.height * sc;
      ctx.drawImage(bg, (w - dw) * 0.5, h - dh, dw, dh);
    } else {
      ctx.fillStyle = '#1d1224'; ctx.fillRect(0, 0, w, h);
    }

    if (this.boss && this.boss.arenaFx === 'void') {
      const vg = ctx.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(68, 12, 110, 0.42)');
      vg.addColorStop(0.6, 'rgba(98, 18, 145, 0.22)');
      vg.addColorStop(1, 'rgba(38, 6, 62, 0.48)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    }
    if (this.feverActiveT > 0) {
      ctx.fillStyle = 'rgba(255, 110, 0, 0.14)'; ctx.fillRect(0, 0, w, h);
    } else if (this.boss && this.boss.enraged) {
      ctx.fillStyle = 'rgba(220, 18, 45, 0.16)'; ctx.fillRect(0, 0, w, h);
    }

    const vig = ctx.createLinearGradient(0, 0, 0, h * 0.36);
    vig.addColorStop(0, 'rgba(10, 5, 16, 0.72)');
    vig.addColorStop(1, 'rgba(10, 5, 16, 0)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h * 0.36);

    const fxBiome = this.boss ? (this.boss.arenaFx || 'lava') : 'lava';
    const embCol = this.feverActiveT > 0 ? '#ffe066' : (this.boss && this.boss.enraged ? '#ff2e4c' : (this.boss ? this.boss.elemCol : '#ff9a26'));
    for (const em of this.embers) {
      ctx.globalAlpha = em.a;
      ctx.fillStyle = embCol;
      if (fxBiome === 'cryo') {
        // Crisp drifting frost diamonds
        const cy = h - em.y;
        const r = em.s * 0.95;
        ctx.beginPath();
        ctx.moveTo(em.x, cy - r); ctx.lineTo(em.x + r, cy); ctx.lineTo(em.x, cy + r); ctx.lineTo(em.x - r, cy);
        ctx.closePath(); ctx.fill();
      } else if (fxBiome === 'void') {
        // Pulsing arcane void orbs
        const r = em.s * (0.7 + 0.35 * Math.sin(this.t * 5 + em.x));
        ctx.beginPath(); ctx.arc(em.x, em.y, r, 0, Math.PI * 2); ctx.fill();
      } else {
        // Rising fiery sparks
        ctx.fillRect(em.x, em.y, em.s, em.s * 1.45);
      }
    }
    ctx.globalAlpha = 1;

    // Draw Boss
    const b = this.boss;
    const bp = this.bossPos();
    if (b && b.hp > 0) {
      const bImg = this.imgs[b.asset] || this.imgs.boss_lava;
      const bH = Math.min(194, h * 0.52);
      const bW = bImg ? bH * (bImg.width / bImg.height) : 170;
      const flyFlap = b.state === 'flying' ? Math.sin(this.t * 14) * 0.045 : 0;
      const breath = (b.state === 'broken' ? 0.90 : 1 + Math.sin(this.t * 3.1) * 0.022) + flyFlap;
      const windShake = (b.state === 'winding' || b.state === 'casting') ? Math.sin(this.t * 46) * 3.2 : 0;
      const jabX = -b.lunge * 28 + b.recoil;
      const groundY = this.h * 0.62 + bH * 0.44;

      const shScale = Math.max(0.45, 1 - (b.flyY || 0) / 140);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
      ctx.beginPath(); ctx.ellipse(bp.x, groundY, bW * 0.38 * shScale, 12 * shScale, 0, 0, Math.PI * 2); ctx.fill();

      if (b.state === 'broken') {
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(bp.x, groundY, bW * 0.46, 15, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (b.poiseImmuneT > 0) {
        ctx.strokeStyle = '#d9a8ff'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.ellipse(bp.x, groundY, bW * 0.46, 15, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (b.enraged) {
        ctx.strokeStyle = '#ff2e4c'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.ellipse(bp.x, groundY, bW * 0.46, 15, 0, 0, Math.PI * 2); ctx.stroke();
      }

      // Boss Phase 2 Elemental Aura
      if (b.phase2Done && b.state !== 'broken') {
        const pRad = 78 + Math.sin(this.t * 7) * 8;
        const ag = ctx.createRadialGradient(bp.x, bp.y, 18, bp.x, bp.y, pRad);
        ag.addColorStop(0, 'rgba(255,255,255,0)');
        ag.addColorStop(0.7, (b.elemCol || '#ff6a14') + '26');
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(bp.x, bp.y, pRad, 0, Math.PI * 2); ctx.fill();
      }

      // Diegetic Ground & Core Telegraphs per Boss Stance
      if (b.state === 'winding') {
        const frac = Math.min(1, b.timer / b.windup);
        const isLava = b.windupKind === 'lava_slam';
        // Floor danger lane from Boss toward Squad (or down toward Anvil for Lava Slam!)
        ctx.save();
        if (isLava) {
          const lg = ctx.createLinearGradient(bp.x, groundY, w * 0.45, h);
          lg.addColorStop(0, `rgba(255, 110, 0, ${0.18 + frac * 0.36})`);
          lg.addColorStop(1, `rgba(255, 45, 0, ${0.28 + frac * 0.42})`);
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.moveTo(bp.x - 24, groundY - 6);
          ctx.lineTo(bp.x + 24, groundY - 6);
          ctx.lineTo(w * 0.78, h);
          ctx.lineTo(w * 0.22, h);
          ctx.closePath();
          ctx.fill();
          // Glowing magma crack lines reaching toward Anvil
          ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2.2;
          ctx.globalAlpha = 0.45 + frac * 0.55;
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.moveTo(bp.x + k * 14, groundY);
            ctx.lineTo(bp.x + k * 24 - 18, groundY + (h - groundY) * 0.45);
            ctx.lineTo(w * (0.50 + k * 0.16), h);
            ctx.stroke();
          }
        } else {
          const dg = ctx.createLinearGradient(bp.x - 10, groundY, w * 0.12, groundY);
          dg.addColorStop(0, `rgba(255, 36, 68, ${0.14 + frac * 0.34})`);
          dg.addColorStop(1, `rgba(255, 36, 68, ${0.04 + frac * 0.18})`);
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.moveTo(bp.x - 10, groundY - 20);
          ctx.lineTo(w * 0.10, groundY - 34);
          ctx.lineTo(w * 0.10, groundY + 18);
          ctx.lineTo(bp.x - 10, groundY + 12);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        const rad = 92 - frac * 46;
        ctx.strokeStyle = isLava ? '#ff8814' : '#ff3b57'; ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.arc(bp.x, bp.y, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#6ef1ff'; ctx.lineWidth = 2.4; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.arc(bp.x, bp.y, 46, this.t * 3, this.t * 3 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      } else if (b.state === 'casting') {
        const frac = Math.min(1, b.timer / Math.max(0.1, b.castDur));
        // Rotating summoning glyph on floor + converging energy rays
        ctx.save();
        ctx.strokeStyle = b.elemGlow || '#ffe066'; ctx.lineWidth = 2.4;
        ctx.globalAlpha = 0.55 + frac * 0.40;
        ctx.beginPath(); ctx.ellipse(bp.x, groundY, 64, 18, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.ellipse(bp.x, groundY, 46, 13, 0, -this.t * 2.6, -this.t * 2.6 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        // Converging orb sparks pulling inward toward boss core
        for (let k = 0; k < 6; k++) {
          const ang = this.t * 2.8 + k * (Math.PI / 3);
          const dist = 76 * (1 - ((this.t * 1.4 + k * 0.17) % 1));
          ctx.fillStyle = k % 2 ? '#ffe066' : (b.elemCol || '#ff9436');
          ctx.beginPath(); ctx.arc(bp.x + Math.cos(ang) * dist, bp.y + Math.sin(ang) * dist, 3.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else if (b.state === 'flying') {
        const frac = Math.min(1, b.timer / 5.0);
        // Sweeping heat-cone floor danger shadow beneath the Dragon
        ctx.save();
        const fg = ctx.createLinearGradient(bp.x, groundY, w * 0.08, groundY);
        fg.addColorStop(0, `rgba(255, 72, 18, ${0.16 + frac * 0.36})`);
        fg.addColorStop(1, `rgba(255, 196, 48, ${0.06 + frac * 0.24})`);
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(bp.x, groundY - 8);
        ctx.lineTo(w * 0.06, groundY - 42);
        ctx.lineTo(w * 0.06, groundY + 26);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      if (bImg) {
        ctx.save();
        ctx.translate(bp.x + windShake + jabX, bp.y + bH * 0.44);
        if (b.kneel > 0.02) ctx.rotate(-b.kneel * 0.14);
        ctx.scale(1, breath);
        ctx.drawImage(bImg, -bW * 0.5, -bH, bW, bH);

        if (b.hitFlash > 0 && this.warmImgs[b.asset]) {
          ctx.globalAlpha = Math.min(0.45, (b.hitFlash / 0.085) * 0.45);
          ctx.drawImage(this.warmImgs[b.asset], -bW * 0.5, -bH, bW, bH);
          ctx.globalAlpha = 1;
        }
        if (b.chillT > 0 && this.frostImgs[b.asset]) {
          ctx.globalAlpha = 0.28;
          ctx.drawImage(this.frostImgs[b.asset], -bW * 0.5, -bH, bW, bH);
          ctx.globalAlpha = 1;
        }
        if (!b.parts.shield) {
          ctx.strokeStyle = b.elemGlow; ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-bW * 0.30, -bH * 0.46); ctx.lineTo(-bW * 0.18, -bH * 0.34); ctx.lineTo(-bW * 0.26, -bH * 0.22);
          ctx.stroke();
        }
        ctx.restore();
      }

      // v4.1 Spherical Runic Energy Dome (replaces flat hexagon!)
      if (b.state === 'armor') {
        ctx.save();
        const cx = bp.x - 10, cy = bp.y, rad = 70;
        const dg = ctx.createRadialGradient(cx - 18, cy - 22, 10, cx, cy, rad);
        dg.addColorStop(0, 'rgba(180, 248, 255, 0.06)');
        dg.addColorStop(0.65, 'rgba(40, 185, 255, 0.18)');
        dg.addColorStop(1, 'rgba(56, 226, 255, 0.46)');
        ctx.fillStyle = dg;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();

        ctx.strokeStyle = 'rgba(130, 242, 255, 0.85)'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();

        // Rotating inner runic arcs
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
        ctx.setLineDash([12, 10]);
        ctx.beginPath(); ctx.arc(cx, cy, rad - 7, this.t * 1.4, this.t * 1.4 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Visible fracture cracks based on hits taken!
        const dmgCracks = Math.max(0, 3 - (b.armorHitsLeft || 3));
        if (dmgCracks > 0) {
          ctx.strokeStyle = '#e8feff'; ctx.lineWidth = 2.2;
          for (let c = 0; c < dmgCracks; c++) {
            const ang = -0.7 + c * 1.4;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14);
            ctx.lineTo(cx + Math.cos(ang + 0.18) * 38, cy + Math.sin(ang + 0.18) * 38);
            ctx.lineTo(cx + Math.cos(ang - 0.12) * 62, cy + Math.sin(ang - 0.12) * 62);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Cast or Flight Countdown Bar
      if (b.state === 'casting' || b.state === 'flying') {
        const dur = b.state === 'flying' ? 5.0 : b.castDur;
        const rem = Math.max(0, dur - b.timer);
        const bw = 104, bx = bp.x - bw * 0.5, by = bp.y + bH * 0.46;
        ctx.fillStyle = '#0d0714'; ctx.fillRect(bx - 2, by - 2, bw + 4, 14);
        ctx.fillStyle = b.state === 'flying' ? '#ff2e4c' : '#ffae26';
        ctx.fillRect(bx, by, bw * (rem / dur), 10);
        ctx.font = '900 8.5px -apple-system, sans-serif';
        ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        ctx.fillText(b.state === 'flying' ? `🔥 ДЫХАНИЕ ${rem.toFixed(1)}с` : `🟨 КАСТ ${rem.toFixed(1)}с`, bp.x, by + 8.5);
      }

      if (b.cryoBarrier > 0) {
        ctx.save();
        const cx = bp.x - 12, cy = bp.y, rad = 66;
        const cg = ctx.createRadialGradient(cx, cy - 16, 12, cx, cy, rad);
        cg.addColorStop(0, 'rgba(220, 252, 255, 0.05)');
        cg.addColorStop(0.7, 'rgba(110, 242, 255, 0.20)');
        cg.addColorStop(1, 'rgba(180, 252, 255, 0.50)');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#bdfaff'; ctx.lineWidth = 2.6;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(cx, cy, rad, -this.t * 1.1, -this.t * 1.1 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (b.markT > 0) {
        ctx.save();
        ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(bp.x - 8, bp.y - 6, 26 + Math.sin(this.t * 14) * 3, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bp.x - 42, bp.y - 6); ctx.lineTo(bp.x + 26, bp.y - 6);
        ctx.moveTo(bp.x - 8, bp.y - 40); ctx.lineTo(bp.x - 8, bp.y + 28);
        ctx.stroke();
        ctx.restore();
      }

      if (b.state === 'broken') {
        for (let i = 0; i < 3; i++) {
          const a = this.t * 6.5 + i * (Math.PI * 2 / 3);
          ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#0d0714'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(bp.x + Math.cos(a) * 34, bp.y - bH * 0.42 + Math.sin(a) * 9, 6, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
      }
    }

    // Shockwaves
    for (const wv of this.waves) {
      const u = Math.min(1, wv.t / wv.dur);
      ctx.save();
      ctx.globalAlpha = 1 - u * 0.28;
      ctx.fillStyle = wv.col; ctx.strokeStyle = '#0d0714'; ctx.lineWidth = 2.5;
      const tall = wv.isBreath ? 88 : 54;
      ctx.beginPath();
      ctx.moveTo(wv.cx - 26, wv.y + 18);
      ctx.quadraticCurveTo(wv.cx - 42, wv.y - tall * 0.65, wv.cx - 8, wv.y - tall);
      ctx.lineTo(wv.cx + 22, wv.y - 18); ctx.lineTo(wv.cx + 28, wv.y + 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = wv.glow;
      ctx.beginPath(); ctx.ellipse(wv.cx - 8, wv.y - tall * 0.3, 11, tall * 0.42, -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 3 Squad Heroes + WEAPON DURABILITY BADGE!
    const sortedH = this.heroes.slice().sort((a, c) => a.ry - c.ry);
    for (const hr of sortedH) {
      if (!hr.alive) continue;
      let hx = hr.rx * this.w, hy = hr.ry * this.h;
      if (hr.dashT > 0) {
        const dp = Math.sin(Math.min(1, hr.dashT / 0.36) * Math.PI);
        hx += (bp.x - 68 - hx) * dp;
        hy += (bp.y - hy) * dp * 0.6;
      }

      const hImg = this.imgs[hr.asset];
      const hSize = Math.min(94, h * 0.255) * hr.scale;
      const hW = hImg ? hSize * (hImg.width / hImg.height) : hSize;
      const breath = 1 + Math.sin(this.t * 4.2 + hr.rx * 10) * 0.025;
      const lungeX = hr.lunge * 16;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.50)';
      ctx.beginPath(); ctx.ellipse(hx, hy + hSize * 0.40, hW * 0.36, 7.5, 0, 0, Math.PI * 2); ctx.fill();

      if (hr.rage >= 100 && hr.ultCdLeft <= 0) {
        const pulse = 1 + Math.sin(this.t * 10) * 0.08;
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(hx, hy + hSize * 0.39, hW * 0.50 * pulse, 11 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (hr.equippedWpn) {
        const col = FC.CONFIG.WEAPONS[hr.equippedWpn.type].color;
        ctx.strokeStyle = col; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(hx, hy + hSize * 0.39, hW * 0.42, 9.5, 0, 0, Math.PI * 2); ctx.stroke();
      }

      if (hr.shield > 0) {
        ctx.strokeStyle = '#4ce8ff'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(hx + 8, hy + 2, hSize * 0.42, -0.75, 0.75); ctx.stroke();
      }
      const isSquadChilled = this.getAnvilIceSlow() > 0 || (this.boss && this.boss.heroChillT > 0);
      if (isSquadChilled) {
        ctx.save();
        ctx.strokeStyle = '#7cf4ff'; ctx.lineWidth = 2.2; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.ellipse(hx, hy + hSize * 0.40, hW * 0.46, 10.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (hImg) {
        // Motion afterimage trail during dash or heavy strike
        if (hr.dashT > 0.04) {
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.translate(hx - 18, hy + hSize * 0.40);
          ctx.rotate(0.10);
          ctx.drawImage(hImg, -hW * 0.5, -hSize, hW, hSize);
          ctx.restore();
        }
        ctx.save();
        ctx.translate(hx + lungeX, hy + hSize * 0.40);
        const tilt = hr.dashT > 0 ? 0.14 : (hr.swingT > 0 ? Math.sin(hr.swingT * Math.PI) * 0.12 : 0);
        if (tilt) ctx.rotate(tilt);
        ctx.scale(1, breath);
        ctx.drawImage(hImg, -hW * 0.5, -hSize, hW, hSize);
        if (hr.hitFlash > 0 && this.redImgs[hr.asset]) {
          ctx.globalAlpha = Math.min(0.45, (hr.hitFlash / 0.14) * 0.45);
          ctx.drawImage(this.redImgs[hr.asset], -hW * 0.5, -hSize, hW, hSize);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      // v4.0: Weapon-in-Hands Mini-Badge (Top-Right of Hero)
      const baseX = hr.rx * this.w, baseY = hr.ry * this.h;
      const wx = baseX + hW * 0.34, wy = baseY - hSize * 0.24;
      if (hr.equippedWpn) {
        const ew = hr.equippedWpn;
        const wImg = this.imgs[FC.CONFIG.WEAPONS[ew.type].asset];
        ctx.fillStyle = ew.tempered ? 'rgba(130, 42, 0, 0.92)' : 'rgba(16, 10, 26, 0.90)';
        ctx.strokeStyle = ew.tempered ? '#ffbe3b' : FC.CONFIG.WEAPONS[ew.type].color;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(wx - 14, wy - 14, 28, 28, 6); ctx.fill(); ctx.stroke();
        if (wImg) ctx.drawImage(wImg, wx - 11, wy - 12, 22, 22);
        // Durability Pips
        const pw = 24 / ew.maxCharges;
        for (let c = 0; c < ew.maxCharges; c++) {
          ctx.fillStyle = c < ew.charges ? (ew.tempered ? '#ffe066' : '#5cff9d') : '#382745';
          ctx.fillRect(wx - 12 + c * pw, wy + 10, Math.max(2, pw - 1.2), 3);
        }
        ctx.font = '900 7.5px -apple-system, sans-serif';
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffe066';
        ctx.fillText('★'.repeat(ew.level), wx, wy - 16);
      } else {
        // Clean compact pulsing empty steel slot (ZERO overlap with HP bars!)
        const pulseA = 0.52 + Math.sin(this.t * 6.5) * 0.30;
        ctx.save();
        ctx.globalAlpha = pulseA;
        ctx.fillStyle = 'rgba(24, 12, 32, 0.80)';
        ctx.strokeStyle = '#ff7b89'; ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.roundRect(wx - 12, wy - 12, 24, 24, 6); ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '900 11px -apple-system, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ff9aa8';
        ctx.fillText('⚔', wx, wy + 1);
        ctx.restore();
      }

      // Hero HP & Rage Bar
      const bw = 56, bx = baseX - bw * 0.5, by = baseY + hSize * 0.43;
      ctx.fillStyle = '#0d0714'; ctx.fillRect(bx - 1, by - 1, bw + 2, 10);
      const hpRatio = Math.max(0, hr.hp / hr.maxHp);
      ctx.fillStyle = hpRatio <= 0.30 ? '#ff3b57' : '#24d164';
      ctx.fillRect(bx, by, bw * hpRatio, 5);
      if (hr.shield > 0) {
        ctx.fillStyle = '#4ce8ff';
        ctx.fillRect(bx, by, bw * Math.min(1, hr.shield / hr.maxHp), 2.5);
      }
      ctx.fillStyle = hr.ultCdLeft > 0 ? '#5b4a70' : (hr.rage >= 100 ? '#ffe066' : '#d98a18');
      ctx.fillRect(bx, by + 6, bw * Math.min(1, hr.rage / 100), 2.5);

      ctx.font = '900 8px -apple-system, sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 2.8; ctx.strokeStyle = '#0d0714';
      const lbl = `${hr.name} Ур.${hr.lv}`;
      ctx.strokeText(lbl, baseX, by + 17);
      ctx.fillStyle = hr.equippedWpn ? '#ffe066' : '#c3b4d4';
      ctx.fillText(lbl, baseX, by + 17);
    }

    // Void Imps
    const impImg = this.imgs.minion_imp;
    for (const mn of this.minions) {
      if (mn.t < 0) continue;
      ctx.save();
      ctx.strokeStyle = '#ff9ce6'; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(mn.x, mn.y, mn.r + 6, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      if (impImg) { const s = 54; ctx.drawImage(impImg, mn.x - s * 0.5, mn.y - s * 0.5, s, s); }
      ctx.font = '900 9.5px -apple-system, sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#0d0714';
      ctx.strokeText('✂ БЕС', mn.x, mn.y - mn.r - 10);
      ctx.fillStyle = '#ff9ce6'; ctx.fillText('✂ БЕС', mn.x, mn.y - mn.r - 10);
      ctx.restore();
    }

    // Debris
    for (const db of this.debris) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - db.life / db.maxLife);
      ctx.translate(db.x, db.y); ctx.rotate(db.rot);
      ctx.fillStyle = '#33283c'; ctx.strokeStyle = '#0d0714'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-db.size * 0.6, -db.size * 0.5); ctx.lineTo(db.size * 0.5, -db.size * 0.35);
      ctx.lineTo(db.size * 0.6, db.size * 0.4); ctx.lineTo(-db.size * 0.3, db.size * 0.6);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Interactive Tutorial Guide Ring on Arena
    if (this.tut.active && !this.drag) {
      if (this.tut.step === 2 && this.heroes[1]) {
        const th = this.heroes[1];
        const tx = th.rx * this.w, ty = th.ry * this.h;
        ctx.save();
        ctx.strokeStyle = '#5cff9d'; ctx.lineWidth = 3.2; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.arc(tx, ty, 38 + Math.sin(this.t * 9) * 4, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '900 10px -apple-system, sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 3.5; ctx.strokeStyle = '#0d0714';
        ctx.strokeText('⬇ ДАЙ ★2 СЮДА!', tx, ty - 48);
        ctx.fillStyle = '#6dff9e'; ctx.fillText('⬇ ДАЙ ★2 СЮДА!', tx, ty - 48);
        ctx.restore();
      } else if (this.tut.step === 3 && b) {
        ctx.save();
        ctx.strokeStyle = '#6ef1ff'; ctx.lineWidth = 3.4; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.arc(bp.x, bp.y, 56 + Math.sin(this.t * 10) * 4, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '900 10.5px -apple-system, sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 3.5; ctx.strokeStyle = '#0d0714';
        ctx.strokeText('🛡️ БРОСЬ ЩИТ СЮДА!', bp.x, bp.y - 66);
        ctx.fillStyle = '#6ef1ff'; ctx.fillText('🛡️ БРОСЬ ЩИТ СЮДА!', bp.x, bp.y - 66);
        ctx.restore();
      }
    }

    // Live Drag Target Ring
    if (this.drag && this.drag.overArena && this.drag.snapTarget) {
      const st = this.drag.snapTarget;
      const isParry = st.kind === 'boss' && this.drag.item.type === 'shield' && this.boss && this.boss.state === 'winding';
      const isRico  = st.kind === 'boss' && this.drag.item.level <= 1 && !isParry;
      const isSyn   = st.kind === 'hero' && st.hero.matchWpn === this.drag.item.type;
      const col = isParry ? '#6ef1ff' : isRico ? '#ff4f62' : st.kind === 'minion' ? '#ff9ce6' : st.kind === 'hero' ? (isSyn ? '#ffe066' : '#3df27e') : '#ffae26';
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.arc(st.x, st.y, st.kind === 'boss' ? 54 : 38, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      const chCnt = this.calcWpnCharges(this.drag.item.level, this.drag.item.tempered);
      const tagTxt = isParry ? '🛡️ ПАРИРОВАТЬ (+2⚡ И 🔥СТАЛЬ)!'
        : isRico ? '🔒 НУЖЕН ★2+ (ОТДАЙ ГЕРОЮ!)'
        : st.kind === 'minion' ? '💥 СБИТЬ БЕСА!'
        : st.kind === 'hero' ? `${isSyn ? '🔥 СИНЕРГИЯ: ' : '⚔️ '}ВООРУЖИТЬ (${chCnt} уд.)!`
        : '⚔️ УДАР ★' + this.drag.item.level + ' В БОССА!';
      ctx.save();
      ctx.font = '900 9.8px -apple-system, sans-serif';
      const tw = ctx.measureText(tagTxt).width + 14;
      const ty = Math.max(92, st.y - (st.kind === 'boss' ? 72 : 52));
      const tx = Math.max(tw * 0.5 + 6, Math.min(this.w - tw * 0.5 - 6, st.x));
      ctx.fillStyle = 'rgba(12, 7, 20, 0.88)';
      ctx.strokeStyle = col; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(tx - tw * 0.5, ty - 11, tw, 18, 6); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = col; ctx.fillText(tagTxt, tx, ty - 2);
      ctx.restore();
    }

    // Projectiles + Ribbon Trails
    for (const p of this.projs) {
      if (p.t < 0) continue;
      const u = Math.min(1, p.t / p.dur);
      const px = p.sx + (p.tx - p.sx) * u;
      const py = p.sy + (p.ty - p.sy) * u - Math.sin(u * Math.PI) * (p.kind === 'weapon' ? 62 : 22);
      if (p.kind === 'weapon') {
        if (p.trail && p.trail.length >= 2) {
          const tCol = p.item.tempered ? '#ffae26' : (p.item.level >= 3 ? '#ffe066' : p.wCfg.color);
          ctx.save();
          ctx.lineCap = 'round';
          for (let ti = 1; ti < p.trail.length; ti++) {
            const fracT = ti / p.trail.length;
            ctx.globalAlpha = fracT * (p.item.level >= 2 ? 0.65 : 0.35);
            ctx.strokeStyle = tCol;
            ctx.lineWidth = (3 + p.item.level * 2.2) * fracT;
            ctx.beginPath();
            ctx.moveTo(p.trail[ti - 1].x, p.trail[ti - 1].y);
            ctx.lineTo(p.trail[ti].x, p.trail[ti].y);
            ctx.stroke();
          }
          ctx.restore();
        }
        const wImg = this.imgs[p.wCfg.asset];
        ctx.save(); ctx.translate(px, py);
        if (p.item.tempered || p.item.level >= 3) {
          const gr = 24 + p.item.level * 3;
          const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, gr);
          pg.addColorStop(0, p.item.tempered ? 'rgba(255, 190, 40, 0.55)' : 'rgba(255, 230, 120, 0.45)');
          pg.addColorStop(1, 'rgba(255, 120, 0, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath(); ctx.arc(0, 0, gr, 0, Math.PI * 2); ctx.fill();
        }
        ctx.rotate(p.spin);
        if (wImg) ctx.drawImage(wImg, -26, -26, 52, 52);
        ctx.restore();
      } else {
        ctx.fillStyle = p.col; ctx.strokeStyle = '#0d0714'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    // Meteors
    for (const bd of this.boulders) {
      if (bd.t < 0) continue;
      ctx.save();
      ctx.strokeStyle = '#6ef1ff'; ctx.lineWidth = 2.2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(bd.x, bd.y, bd.r + 7 + Math.sin(this.t * 14) * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(bd.x, bd.y); ctx.rotate(bd.rot);
      ctx.fillStyle = bd.col; ctx.strokeStyle = '#0d0714'; ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = bd.r * (i % 2 === 0 ? 1.0 : 0.72);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = bd.glow; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.font = '900 9.5px -apple-system, sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#0d0714';
      ctx.strokeText('✂', bd.x, bd.y - bd.r - 12);
      ctx.fillStyle = '#6ef1ff'; ctx.fillText('✂', bd.x, bd.y - bd.r - 12);
    }

    // Signature Ult Beams, Vortices, Aegis Dome, Sanctuary Pillars & Boss Rifts
    for (const bm of this.beams) {
      const u = Math.min(1, bm.life / bm.maxLife);
      const fade = Math.max(0, 1 - u);
      ctx.save();
      if (bm.kind === 'aegis_dome') {
        const rad = bm.r * (0.88 + u * 0.16);
        const dg = ctx.createRadialGradient(bm.x, bm.y - 16, 12, bm.x, bm.y, rad);
        dg.addColorStop(0, 'rgba(255, 240, 150, 0.04)');
        dg.addColorStop(0.75, 'rgba(255, 212, 72, 0.24)');
        dg.addColorStop(1, 'rgba(255, 224, 102, 0.62)');
        ctx.globalAlpha = fade;
        ctx.fillStyle = dg;
        ctx.beginPath(); ctx.arc(bm.x, bm.y + 18, rad, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(bm.x, bm.y + 18, rad, Math.PI, 0); ctx.stroke();
      } else if (bm.kind === 'vortex') {
        ctx.globalAlpha = fade;
        ctx.translate(bm.x, bm.y);
        for (let k = 0; k < 4; k++) {
          const rot = this.t * 14 + k * (Math.PI * 0.5);
          const rr = bm.r * (0.45 + u * 0.72) * (0.75 + k * 0.10);
          ctx.strokeStyle = k % 2 ? bm.glow : bm.col;
          ctx.lineWidth = 5.5 - k * 0.8;
          ctx.beginPath(); ctx.arc(0, 0, rr, rot, rot + 2.2); ctx.stroke();
        }
      } else if (bm.kind === 'pillar' || bm.kind === 'sanctuary') {
        const bw = bm.w * (1 - u * 0.35);
        const topY = bm.kind === 'sanctuary' ? bm.y - 140 : 0;
        const botY = bm.y + 24;
        const lg = ctx.createLinearGradient(bm.x - bw, 0, bm.x + bw, 0);
        lg.addColorStop(0, 'rgba(0,0,0,0)');
        lg.addColorStop(0.28, bm.col);
        lg.addColorStop(0.5, bm.glow || '#ffffff');
        lg.addColorStop(0.72, bm.col);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = lg;
        ctx.fillRect(bm.x - bw, topY, bw * 2, botY - topY);
      } else if (bm.kind === 'spear_beam') {
        ctx.globalAlpha = fade;
        ctx.lineCap = 'round';
        ctx.strokeStyle = bm.col; ctx.lineWidth = 18 * (1 - u * 0.45);
        ctx.beginPath(); ctx.moveTo(bm.sx, bm.sy); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
        ctx.strokeStyle = bm.glow || '#ffffff'; ctx.lineWidth = 7 * (1 - u * 0.45);
        ctx.beginPath(); ctx.moveTo(bm.sx, bm.sy); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      } else if (bm.kind === 'fireball' || bm.kind === 'frost_wave') {
        const rad = bm.r * (0.35 + u * 0.85);
        const fg = ctx.createRadialGradient(bm.x, bm.y, 6, bm.x, bm.y, rad);
        fg.addColorStop(0, bm.glow || '#ffffff');
        fg.addColorStop(0.55, bm.col);
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = fade * 0.78;
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(bm.x, bm.y, rad, 0, Math.PI * 2); ctx.fill();
      } else if (bm.kind === 'void_rift') {
        const sc = Math.sin(Math.min(1, u) * Math.PI);
        const ry = bm.r * (0.55 + sc * 0.55);
        const rx = ry * 0.42;
        ctx.globalAlpha = Math.min(1, sc * 1.4);
        ctx.fillStyle = '#180528';
        ctx.strokeStyle = bm.col; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.ellipse(bm.x, bm.y, rx, ry, 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = bm.glow || '#ff9ce6'; ctx.lineWidth = 1.8;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.ellipse(bm.x, bm.y, rx + 7, ry + 7, 0.14, this.t * 4, this.t * 4 + Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // Expanding Shockwave Rings & Impact Novas
    for (const rg of this.rings) {
      const u = Math.min(1, rg.life / rg.maxLife);
      const ease = 1 - Math.pow(1 - u, 2.4);
      const rad = rg.r0 + (rg.r1 - rg.r0) * ease;
      const fade = Math.max(0, 1 - u);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = rg.col;
      ctx.lineWidth = Math.max(1.2, (rg.kind === 'break' || rg.kind === 'parry' ? 6.5 : 4.2) * fade);
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rad, 0, Math.PI * 2); ctx.stroke();

      if (rg.kind === 'parry') {
        // Crisp 4-point diamond star flash on Perfect Parry
        const sr = rad * 0.65;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4 * fade;
        ctx.beginPath();
        ctx.moveTo(rg.x - sr, rg.y); ctx.lineTo(rg.x + sr, rg.y);
        ctx.moveTo(rg.x, rg.y - sr); ctx.lineTo(rg.x, rg.y + sr);
        ctx.stroke();
      } else if (rg.kind === 'nova' || rg.kind === 'break') {
        // Radial impact burst spikes
        const rays = rg.kind === 'break' ? 10 : 8;
        ctx.lineWidth = 2.5 * fade;
        for (let k = 0; k < rays; k++) {
          const a = (k / rays) * Math.PI * 2 + u * 0.4;
          ctx.beginPath();
          ctx.moveTo(rg.x + Math.cos(a) * rad * 0.58, rg.y + Math.sin(a) * rad * 0.58);
          ctx.lineTo(rg.x + Math.cos(a) * rad * 1.12, rg.y + Math.sin(a) * rad * 1.12);
          ctx.stroke();
        }
      } else if (rg.kind === 'heal') {
        ctx.strokeStyle = '#fff5b8'; ctx.lineWidth = 2 * fade;
        ctx.beginPath(); ctx.ellipse(rg.x, rg.y - u * 26, rad * 0.72, rad * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    // Bolts, Slashes, Swipe, Particles, Floats
    for (const bl of this.bolts) {
      ctx.globalAlpha = bl.life / bl.maxLife;
      ctx.strokeStyle = bl.col || '#ffe066'; ctx.lineWidth = bl.kind === 'siphon' ? 5.5 : bl.kind === 'staff' ? 3 : 4;
      ctx.beginPath();
      if (bl.kind === 'siphon') {
        const mx = (bl.sx + bl.tx) * 0.5, my = (bl.sy + bl.ty) * 0.5;
        ctx.moveTo(bl.sx, bl.sy);
        ctx.quadraticCurveTo(mx - 28, my + 14, mx + 12, my - 10);
        ctx.quadraticCurveTo(mx + 26, my - 26, bl.tx, bl.ty);
      } else if (bl.kind === 'staff') {
        const mx = (bl.sx + bl.tx) * 0.5, my = (bl.sy + bl.ty) * 0.5;
        ctx.moveTo(bl.sx, bl.sy); ctx.lineTo(mx - 18, my - 12); ctx.lineTo(mx + 14, my + 10); ctx.lineTo(bl.tx, bl.ty);
      } else {
        ctx.moveTo(bl.x, 16); ctx.lineTo(bl.x - 12, h * 0.28); ctx.lineTo(bl.x + 14, h * 0.45); ctx.lineTo(bl.x - 4, bp.y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const sl of this.slashes) {
      ctx.save(); ctx.translate(sl.x, sl.y); ctx.rotate(sl.a);
      ctx.globalAlpha = sl.life / sl.maxLife;
      ctx.strokeStyle = sl.col; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, sl.r, -0.95, 0.95); ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    if (this.swipe && this.swipe.points.length >= 2) {
      ctx.strokeStyle = '#b5fcff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      this.swipe.points.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
      ctx.stroke();
    }

    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.fillStyle = pt.col;
      ctx.fillRect(pt.x - pt.s * 0.5, pt.y - pt.s * 0.5, pt.s, pt.s);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const fl of this.floats) {
      ctx.globalAlpha = Math.min(1, (1 - fl.life / fl.maxLife) * 1.4);
      ctx.font = `900 ${fl.big ? 16.5 : 12.5}px -apple-system, sans-serif`;
      ctx.lineWidth = 3.8; ctx.strokeStyle = '#0d0714';
      ctx.strokeText(fl.txt, fl.x, fl.y);
      ctx.fillStyle = fl.col; ctx.fillText(fl.txt, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
});
