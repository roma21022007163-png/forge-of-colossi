// === js/battle/combat.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  playerSelectSkill(slotIdx) {
    if (this.phase !== 'player_input' || !this.activeUnit) return;
    var u = this.activeUnit;
    var sk = u.skills[slotIdx];
    if (!sk || sk.passive) return;
    if (this.isHeroSkillUnlocked ? !this.isHeroSkillUnlocked(u, sk) : (sk.unlockStar && !sk.timedRing && u.stars < sk.unlockStar)) return;
    if ((u.cds[slotIdx] || 0) > 0) return;
    var baseCost = this.getSkillIngotCost ? this.getSkillIngotCost(u, slotIdx) : 0;
    var curIng = (typeof this.forgeIngots === 'number') ? this.forgeIngots : 3;
    if (curIng < baseCost && !(this.frozenSkillSlot && this.frozenSkillSlot.idx === slotIdx && this.frozenSkillSlot.taps > 0)) {
      if (FCL.AUDIO) FCL.AUDIO.click();
      this.spawnFloat(u.x, u.y - 60, 'НУЖНО ' + baseCost + ' СЛИТ.', '#ff7a48', false);
      return;
    }
    // v16.10 Undertale/Inscryption Boss HUD Attack: Tap Frozen Skill twice to shatter Cryo Colossus ice!
    if (this.frozenSkillSlot && this.frozenSkillSlot.idx === slotIdx && this.frozenSkillSlot.taps > 0) {
      this.frozenSkillSlot.taps--;
      this.shake = Math.max(this.shake || 0, this.frozenSkillSlot.taps <= 0 ? 10 : 6);
      this.spawnParticles(u.x, u.y - 36, '#7ef3ff', this.frozenSkillSlot.taps <= 0 ? 18 : 10);
      if (this.frozenSkillSlot.taps <= 0) {
        this.frozenSkillSlot = null;
        this.spawnRing(u.x, u.y - 30, '#7ef3ff', 12, 68);
        this.spawnFloat(u.x, u.y - 60, 'ЛЁД РАЗБИТ!', '#7ef3ff', true);
        if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('break_shatter', 0.62, 1.15);
      } else {
        this.spawnFloat(u.x, u.y - 60, 'ТРЕЩИНА! ЕЩЁ ТАП!', '#7ef3ff', false);
        if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('parry', 0.55, 1.25);
      }
      this.syncHud();
      return;
    }
    var tgt = this.getValidTarget();
    FCL.AUDIO.click();
    if (sk.timedRing && !this.autoMode && tgt && (sk.target === 'enemy' || sk.target === 'all_enemies')) {
      this.phase = 'timed_ring';
      this.timedRing = {
        actor: u, skillIdx: slotIdx, target: tgt,
        t: 0, dur: 0.78, x: tgt.x, y: tgt.y - 24
      };
      this.syncHud();
      return;
    }
    this.launchSkillAnim(u, slotIdx, tgt, false);
  },

  runAutoHeroTurn(u) {
    if (this.battleStats) this.battleStats.usedAuto = true;
    var hasLiveBoss = Boolean(this.enemies && this.enemies.some(function(e) { return e && e.alive && e.isBoss; }));
    var isTacticalBoss = hasLiveBoss;
    if (!isTacticalBoss && this.armorSplinters && this.armorSplinters.length) {
      var readySpl = this.armorSplinters.find(function(sp) { return sp.state === 'ground' && sp.t >= 1.1; });
      if (readySpl) { this.collectArmorSplinter(readySpl); if (!this.active || this.phase === 'ended') return; }
    }
    if (!isTacticalBoss && this.orbs.length) { this.collectForgeOrb(this.orbs[0]); if (!this.active || this.phase === 'ended') return; }
    if (!isTacticalBoss && (this.heat || 0) >= (this.heatMax || 100)) { this.triggerQuench(); if (!this.active || this.phase !== 'player_input') return; }
    if (!isTacticalBoss && (this.canUseDuoUltimate ? this.canUseDuoUltimate() : (this.fury >= 100 && !(this._duoCdT > 0) && !this.duoCine && !this.duoCutIn && !this.eyeClash))) {
      this.triggerDuoUltimate(); return;
    }
    if (!isTacticalBoss && this.forgeCharge >= this.forgeMax) {
      var lowHp = this.heroes.some(function(h) { return h.alive && h.hp / h.maxHp < 0.60; });
      this.useForgeBlessing(lowHp ? 'aegis' : 'anvil');
    }
    var tgt = this.getValidTarget();
    var curIng = (typeof this.forgeIngots === 'number') ? this.forgeIngots : 3;
    var bestIdx = 0;
    for (var i = u.skills.length - 1; i >= 0; i--) {
      var sk = u.skills[i];
      if (!sk || sk.passive) continue;
      if (this.isHeroSkillUnlocked ? !this.isHeroSkillUnlocked(u, sk) : (sk.unlockStar && !sk.timedRing && u.stars < sk.unlockStar)) continue;
      if ((u.cds[i] || 0) > 0) continue;
      if (this.frozenSkillSlot && this.frozenSkillSlot.idx === i && this.frozenSkillSlot.taps > 0) continue;
      var costI = this.getSkillIngotCost ? this.getSkillIngotCost(u, i) : 0;
      if (curIng < costI) continue;
      if (sk.healPct && !this.heroes.some(function(h) { return h.alive && h.hp / h.maxHp < 0.65; })) continue;
      if (!isTacticalBoss && sk.comboDetonate && this.skillWillCombo(sk, tgt)) { bestIdx = i; break; }
      if (i > bestIdx) bestIdx = i;
    }
    this.boostLv = (!isTacticalBoss && curIng >= 5 && bestIdx > 0) ? 1 : 0;
    this.launchSkillAnim(u, bestIdx, tgt, false);
  },

  skillWillCombo(sk, tgt) {
    if (!sk || !sk.comboDetonate) return false;
    if (sk.target === 'all_enemies') {
      return this.enemies.some(function(e) { return e.alive && e.statuses.some(function(s) { return s.id === sk.comboDetonate; }); });
    }
    return Boolean(tgt && tgt.alive && tgt.statuses.some(function(s) { return s.id === sk.comboDetonate; }));
  },

  hasRelicSet(id) {
    return Boolean(this.relicSets && this.relicSets.some(function(s) { return s.id === id; }));
  },

  hasSynergy(id) {
    return this.activeSynergies && this.activeSynergies.some(function(s) { return s.id === id; });
  },

  inferVfx(actor, sk) {
    if (sk && sk.vfx) return sk.vfx;
    if (!sk) return 'melee';
    if (sk.target === 'self' || sk.target === 'all_allies' || sk.target === 'allies' || (sk.shieldPct && !sk.mult)) return 'support';
    if (actor.side === 'enemy') {
      if (actor.id === 'boss_astral' || actor.id === 'astral_weaver') return sk.aoe ? 'voidwave' : 'crescent';
      if (actor.id === 'astral_golem') return 'quake';
      if (actor.id === 'boss_prime') return sk.aoe ? 'meteor' : 'quake';
      if (actor.id === 'boss_lava' || actor.id === 'boss_dragon') return sk.aoe ? 'meteor' : 'fireball';
      if (actor.id === 'boss_cryo' || actor.id === 'lich') return sk.aoe ? 'blizzard' : 'frostbolt';
      if (actor.id === 'boss_void' || actor.id === 'imp') return sk.aoe ? 'voidwave' : 'voidorb';
      if (actor.id === 'golem') return 'quake';
      return 'melee';
    }
    return 'melee';
  },

  getVfxStyle(vfx) {
    if (vfx === 'support') return 'support';
    if (vfx === 'spear') return 'dive';
    if (vfx === 'melee') return 'melee';
    if (vfx === 'quake') return 'quake';
    if (vfx === 'backstab_blink') return 'blink';
    if (vfx === 'ice_pillars') return 'erupt';
    if (vfx === 'chain_pull') return 'chain_pull';
    if (vfx === 'meteor' || vfx === 'blizzard' || vfx === 'storm' || vfx === 'voidwave' || vfx === 'blade_rain' || vfx === 'orbital_rift' || vfx === 'elemental_vortex') return 'aoe_sky';
    return 'ranged';
  },

  getVfxColor(vfx) {
    var map = {
      melee: '#ffd826', quake: '#ff9436', spear: '#5ceeff', bomb: '#ff6e26',
      fireball: '#ff6e26', meteor: '#ff4226', frostbolt: '#5ceeff', blizzard: '#7ef3ff',
      chain: '#ff7b1c', drone: '#38e8ff', crescent: '#d878ff', aurora_arrow: '#46ffbe',
      lightning: '#ffe84d', storm: '#b68cff', flask: '#6bff85', voidorb: '#c06bff',
      voidwave: '#a94cff', lightbeam: '#fff3a1',
      backstab_blink: '#ff385c', ice_pillars: '#5ceeff', chain_pull: '#ff7b1c',
      blade_rain: '#d878ff', orbital_rift: '#4cf4ff', elemental_vortex: '#ffd84a'
    };
    return map[vfx] || '#ffd826';
  },

  launchSkillAnim(actor, skillIdx, target, perfectTiming) {
    var sk = actor.skills[skillIdx];
    if (sk.cd) actor.cds[skillIdx] = sk.cd + 1; // +1 because beginTurn decrements
    var usedBoost = 0;
    if (actor.side === 'hero') {
      var baseCost = this.getSkillIngotCost ? this.getSkillIngotCost(actor, skillIdx) : 0;
      var curIng = (typeof this.forgeIngots === 'number') ? this.forgeIngots : 3;
      usedBoost = Math.max(0, Math.min(3, this.boostLv || 0, Math.max(0, curIng - baseCost)));
      this.boostLv = 0;
      var totalSpend = baseCost + usedBoost;
      if (totalSpend > 0) {
        this.forgeIngots = Math.max(0, curIng - totalSpend);
        if (this.riftBloodBoost && usedBoost > 0 && actor.hp > 1) {
          var bbCost = Math.min(actor.hp - 1, Math.max(1, Math.round(actor.maxHp * 0.10)));
          actor.hp = Math.max(1, actor.hp - bbCost);
          this.addForgeIngots(1, actor);
          this.spawnFloat(actor.x, actor.y - 62, 'КРОВ. ЗАКАЛКА -' + bbCost + ' HP', '#ff385c', false);
        }
        if (this.riftGreedyFurnace && totalSpend >= 3) {
          var selfGf = this;
          this.enemies.forEach(function(oe) {
            if (!oe.alive) return;
            var gfDmg = Math.max(55, Math.round(oe.maxHp * 0.14));
            selfGf.applyDirectDmg(oe, gfDmg, '#ffae24', 'НАКОВАЛЬНЯ ПЕЧИ!');
            selfGf.addStatus(oe, 'burn', 2);
            selfGf.spawnRing(oe.x, oe.y - 24, '#ffae24', 12, 68);
          });
          if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('anvil', 0.62, 0.85);
        }
      } else if (skillIdx === 0) {
        this.addForgeIngots(this.riftIngotEngine ? 2 : 1, actor);
      }
      if (usedBoost > 0) {
        var bTxt = usedBoost === 3 ? 'ПЕРЕКОВКА ×3!' : ('ЗАКАЛКА ×' + usedBoost + '!');
        var bCol = usedBoost === 3 ? '#fff2a8' : (usedBoost === 2 ? '#ff6e28' : '#ffd84a');
        this.spawnComicWord(actor.x, actor.y - 76, bTxt, bCol);
        if (this.addStylePoints) this.addStylePoints(usedBoost * 10, bTxt, bCol);
        if (usedBoost === 3 && FCL.AUDIO && FCL.AUDIO.playBuf) {
          FCL.AUDIO.playBuf('anvil', 0.65, 0.88);
        }
      }
    }
    var isUltLaunch = (skillIdx === 4 || usedBoost >= 3 || Boolean(sk && (sk.timedRing || sk.isUlt || sk.unlockStar >= 3)));
    if (actor.side === 'hero' && this.bannerId === 'tr_coll' && isUltLaunch) {
      this.heroes.forEach(function(hh) { if (hh.alive && hh !== actor) hh.tm = Math.min(99, hh.tm + 6); });
    }
    this.phase = 'animating';
    var isSupport = (sk.target === 'self' || sk.target === 'all_allies' || sk.target === 'allies');
    var vfx = isSupport ? 'support' : this.inferVfx(actor, sk);
    var style = this.getVfxStyle(vfx);
    this.arenaGlow = { col: this.getVfxColor(vfx), life: 0.72, max: 0.72 };
    var cutCol = this.getVfxColor(vfx) || '#ffd826';
    var actSkinCfg = (actor.side === 'hero' && actor.skin && FCL.STATE && FCL.STATE.getSkinCfg) ? FCL.STATE.getSkinCfg(actor.skin) : null;
    if (actSkinCfg && actSkinCfg.col) cutCol = actSkinCfg.col;
    // v16.7: Diagonal anime Cut-In ONLY on true Ultimates (zero banner spam on normal skills!)
    if (sk.timedRing || sk.isUlt || skillIdx >= 3) {
      this.triggerCutIn(actor.asset, sk.name + (perfectTiming ? ' — ИДЕАЛЬНО!' : ''), (actSkinCfg && actSkinCfg.glow) || cutCol, 'hero');
      this.setCamFocus(target ? target.x : this.w * 0.66, target ? target.y - 24 : this.h * 0.54, 1.13);
    } else if (skillIdx >= 1 || style === 'aoe_sky') {
      if (style === 'aoe_sky' && this.spawnAnimBurst) this.spawnAnimBurst('anim_sky_thunder', target ? target.x : this.w * 0.70, target ? (target.y - 86) : (this.h * 0.36), 270, 0.62, 0, 0.96);
      this.setCamFocus(target ? (actor.x + target.x) * 0.52 : this.w * 0.58, target ? target.y - 22 : this.h * 0.54, 1.06);
    } else if (!isSupport && target) {
      this.setCamFocus((actor.x + target.x) * 0.52, target.y - 24, 1.03);
    }
    var usedBurnRisk = Boolean(actor.side === 'hero' && this.burningSkillSlot && this.burningSkillSlot.idx === skillIdx);
    if (actor.side === 'hero' && this.burningSkillSlot) {
      this.burningSkillSlot = null;
      if (usedBurnRisk) {
        var scDmg = Math.max(1, Math.min(actor.hp - 1, Math.round(actor.maxHp * 0.08)));
        if (scDmg > 0) {
          actor.hp = Math.max(1, actor.hp - scDmg);
          this.spawnFloat(actor.x, actor.y - 54, 'ОЖОГ -' + scDmg + ' / +35% УР!', '#ff7b1c', false);
        }
      }
    }
    var usedDragonCtr = Boolean(actor.side === 'hero' && this.dragonCounterSlot && this.dragonCounterSlot.idx === skillIdx);
    if (actor.side === 'hero' && this.dragonCounterSlot) {
      this.dragonCounterSlot = null;
      if (usedDragonCtr) {
        this.spawnFloat(actor.x, actor.y - 58, 'КОНТР ПОРЫВА! +30%', '#ffd84a', true);
      }
    }
    this.anim = {
      actor: actor,
      skillIdx: skillIdx,
      isUlt: Boolean(isUltLaunch),
      boostLv: usedBoost,
      burnRiskBoost: usedBurnRisk,
      dragonCounterBoost: usedDragonCtr,
      sk: sk,
      target: target,
      perfect: Boolean(perfectTiming),
      isSupport: isSupport,
      vfx: vfx,
      style: style,
      t: 0,
      dur: isSupport ? 0.54 : (style === 'ranged' || style === 'aoe_sky' ? 0.78 : 0.76),
      castDone: false,
      hitDone: false
    };
    this.syncHud();
  },

  // === v17.3 (Act 2: 2.4): Summoners War / Limbus Clickable Phase 2 Boss Elemental Totems ===
  spawnBossTotem(boss) {
    if (!boss || !boss.alive || !boss.isBoss || this.bossTotem || this.isDummy || (this.cfg && this.cfg.isPrologue)) return false;
    var kind = 'prism', name = 'ПРИЗМА РАЗЛОМА', shortLbl = 'ПРИЗМА +ХОД', col = '#d678ff', col2 = '#fff0b8';
    if (boss.id === 'boss_cryo') {
      kind = 'heal'; name = 'ЛЕДЯНОЙ ОБЕЛИСК'; shortLbl = 'ОБЕЛИСК +ХИЛ'; col = '#4ce8ff'; col2 = '#d8fbff';
    } else if (boss.id === 'boss_lava' || boss.id === 'boss_dragon') {
      kind = 'atk'; name = 'ЯДРО МАГМЫ'; shortLbl = 'ЯДРО +АТК'; col = '#ff6e24'; col2 = '#ffe278';
    } else if (boss.id === 'boss_prime') {
      kind = 'prism'; name = 'ПРИЗМА ГОРНА'; shortLbl = 'ПРИЗМА +ХОД'; col = '#ffd84a'; col2 = '#fffbe0';
    }
    var tx = Math.max(this.w * 0.48, boss.x - 102);
    var ty = Math.min(this.h - 46, boss.y + 18);
    this.bossTotem = {
      bossUid: boss.uid, kind: kind, name: name, shortLbl: shortLbl,
      col: col, col2: col2, x: tx, y: ty, hp: 2, maxHp: 2, t: 0, hitFlash: 0
    };
    this.spawnRing(tx, ty - 22, col, 14, 78);
    this.spawnParticles(tx, ty - 24, col, 18);
    this.spawnFloat(tx, ty - 62, 'ТОТЕМ: ' + shortLbl + '!', col, true);
    if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('anvil', 0.45, 1.24, 0, this.unitPan(boss), 0.36);
    return true;
  },

  hitBossTotem(dmgPts, fromTap) {
    var bt = this.bossTotem;
    if (!bt || bt.hp <= 0) return false;
    bt.hp = Math.max(0, bt.hp - (dmgPts || 1));
    bt.hitFlash = 0.28;
    this.shake = Math.max(this.shake || 0, bt.hp <= 0 ? 12 : 6);
    this.spawnRing(bt.x, bt.y - 24, bt.col, 10, bt.hp <= 0 ? 96 : 56);
    this.spawnParticles(bt.x, bt.y - 24, bt.col, bt.hp <= 0 ? 24 : 12);
    if (bt.hp > 0) {
      this.spawnFloat(bt.x, bt.y - 62, 'ТРЕЩИНА! ' + bt.hp + '/' + bt.maxHp, bt.col2, false);
      if (FCL.AUDIO && FCL.AUDIO.hit) FCL.AUDIO.hit(false, 0.22);
      return false;
    }
    var boss = this.enemies.find(function(e) { return e.alive && (e.uid === bt.bossUid || e.isBoss); });
    this.bossTotem = null;
    this.hitStop = Math.max(this.hitStop || 0, 0.068);
    this.impactFlash = Math.max(this.impactFlash || 0, 0.34);
    this.spawnShards(bt.x, bt.y - 24, bt.col, 18, true, bt.y + 4);
    this.spawnComicWord(bt.x, bt.y - 66, 'ТОТЕМ РАЗБИТ!', bt.col2);
    this.addFury(16);
    if (this.addStylePoints) this.addStylePoints(18, 'ТОТЕМ РАЗБИТ!', bt.col);
    if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('break_shatter', 0.80, 1.15, 0, 0.25, 0.42);
    if (this.battleStats) this.battleStats.totemsBroken = (this.battleStats.totemsBroken || 0) + 1;
    if (boss && boss.alive) {
      var leadAtk = this.heroes.reduce(function(mx, h) { return (h.alive && h.atk > mx) ? h.atk : mx; }, 160);
      var backDmg = Math.min(Math.round(leadAtk * 1.8), Math.max(75, Math.round(boss.maxHp * 0.05)));
      this.applyDirectDmg(boss, backDmg, bt.col, 'ОТДАЧА!');
      if (boss.omen && this.advanceBossOmen) {
        this.advanceBossOmen(boss, boss.omen.kind, 1);
      }
    }
    this.syncHud();
    return true;
  },

  // === v17.2 (Act 2: 2.1 + 2.2): Boss Cataclysm Omens (Sea of Stars / Granblue Fantasy) ===
  startBossOmen(boss) {
    if (!boss || !boss.alive || !boss.isBoss || boss.omen || this.isDummy || (this.cfg && this.cfg.isPrologue)) return false;
    var cfgOmen;
    if (boss.id === 'boss_prime' || boss.id === 'boss_astral') {
      cfgOmen = { kind: 'break', need: 2, prog: 0, label: '2 ПРОБОЯ', title: 'СУД ПЕРВОГОРНА', col: '#ffd84a' };
    } else if (boss.id === 'boss_cryo' || boss.id === 'boss_void') {
      cfgOmen = { kind: 'crit', need: 2, prog: 0, label: '2 КРИТА', title: 'КАТАКЛИЗМ ПУСТОТЫ', col: '#4ce8ff' };
    } else {
      cfgOmen = { kind: 'hits', need: 3, prog: 0, label: '3 УДАРА', title: 'КАТАКЛИЗМ ПЛАМЕНИ', col: '#ff521c' };
    }
    boss.omen = cfgOmen;
    this.spawnRing(boss.x, boss.y - 32, '#ff2640', 18, 118);
    this.spawnParticles(boss.x, boss.y - 38, cfgOmen.col, 20);
    this.spawnComicWord(boss.x, boss.y - 86, 'ОМЕН: ' + cfgOmen.label + '!', '#ff3850');
    if (FCL.AUDIO && FCL.AUDIO.lethalWarn) FCL.AUDIO.lethalWarn(this.unitPan(boss));
    if (!this.weakZone) {
      this.weakZone = { uid: boss.uid, rx: -0.04, ry: -0.52, label: 'ЯДРО', col: '#ff4738', life: 6.5, max: 6.5 };
    }
    return true;
  },

  advanceBossOmen(boss, kind, amt) {
    if (!boss || !boss.alive || !boss.omen) return false;
    var om = boss.omen;
    if (om.kind !== kind && kind !== 'force') return false;
    om.prog = Math.min(om.need, (om.prog || 0) + (amt || 1));
    this.spawnRing(boss.x, boss.y - 44, '#ffd84a', 10, 58);
    if (om.prog >= om.need) {
      return this.breakBossOmen(boss);
    }
    this.spawnFloat(boss.x - 18, boss.y - 52, 'ЗАМОК ' + om.prog + '/' + om.need, '#ffe278', false);
    return false;
  },

  breakBossOmen(boss) {
    if (!boss || !boss.omen) return false;
    boss.omen = null;
    boss.omenBrokenBonusTurns = 2;
    boss.tm = Math.max(0, (boss.tm || 0) - 35);
    this.addStatus(boss, 'stun', 1);
    this.hitStop = Math.max(this.hitStop || 0, 0.088);
    this.shake = Math.max(this.shake || 0, 14);
    this.impactFlash = Math.max(this.impactFlash || 0, 0.44);
    this.speedLinesT = Math.max(this.speedLinesT || 0, 0.62);
    this.speedLinesCol = '#ffd84a';
    this.counterBanner = { text: 'ОМЕН СОРВАН!', col: '#ffd84a', life: 0.56, max: 0.56 };
    this.spawnShards(boss.x, boss.y - 44, '#ffd84a', 24, true, boss.y + 6);
    this.spawnRing(boss.x, boss.y - 34, '#4ce8ff', 18, 128);
    this.spawnComicWord(boss.x, boss.y - 86, 'ОМЕН СОРВАН! ×1.6', '#ffd84a');
    if (this.addStylePoints) this.addStylePoints(35, 'ОМЕН СОРВАН!', '#ffd84a');
    if (this.spawnForgeOrb) this.spawnForgeOrb('solar');
    if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('break_shatter', 0.90, 1.08, 0, this.unitPan(boss), 0.46);
    if (this.battleStats) this.battleStats.omensBroken = (this.battleStats.omensBroken || 0) + 1;
    return true;
  },

  runEnemyTurn(enemy) {
    if ((this._synIronCd || 0) > 0) this._synIronCd--;
    var aliveH = this.heroes.filter(function(h) { return h.alive; });
    if (!aliveH.length) { this.checkWaveEnd(); return; }
    var intent = enemy.intent || this.computeEnemyIntent(enemy);
    var taunter = aliveH.find(function(h) { return h.statuses.some(function(s) { return s.id === 'taunt'; }); });
    var lockedTgt = (intent && intent.targetUid) ? aliveH.find(function(h) { return h.uid === intent.targetUid; }) : null;
    var target = taunter || lockedTgt || aliveH[Math.floor(Math.random() * aliveH.length)];

    // Execute pre-telegraphed skill honestly (respecting phase2Only lock!)
    var intentSk = (intent && typeof intent.pickIdx === 'number') ? enemy.skills[intent.pickIdx] : null;
    var canUseIntent = Boolean(intentSk && (enemy.cds[intent.pickIdx] || 0) <= 0 && (!intentSk.phase2Only || enemy.enraged));
    var pickIdx = canUseIntent ? intent.pickIdx : 0;
    if (pickIdx === 0) {
      for (var i = enemy.skills.length - 1; i >= 0; i--) {
        var rSk = enemy.skills[i];
        if (!rSk || (rSk.phase2Only && !enemy.enraged)) continue;
        if ((enemy.cds[i] || 0) <= 0) { pickIdx = i; break; }
      }
    }
    var sk = enemy.skills[pickIdx];
    var isOmenCataclysm = false;
    if (enemy.isBoss) {
      enemy.bossTurns = (enemy.bossTurns || 0) + 1;
      if (this.bossTotem && this.bossTotem.hp > 0 && this.bossTotem.bossUid === enemy.uid) {
        if (this.bossTotem.kind === 'heal') {
          var th = Math.max(120, Math.round(enemy.maxHp * 0.08));
          enemy.hp = Math.min(enemy.maxHp, enemy.hp + th);
          this.spawnFloat(enemy.x, enemy.y - 68, 'ОБЕЛИСК +' + th + ' HP', '#4ce8ff', false);
        } else if (this.bossTotem.kind === 'prism') {
          enemy.tm = Math.min(94, (enemy.tm || 0) + 30);
          this.spawnFloat(enemy.x, enemy.y - 68, 'ПРИЗМА +30% ХОД', '#d678ff', false);
        }
      }
      if (enemy.omen) {
        isOmenCataclysm = true;
        var omTitle = enemy.omen.title || 'КАТАКЛИЗМ';
        enemy.omen = null;
        // v18.1.4 True Threat Cataclysm release (1.85x + 45% shield pierce if unparried!)
        var bestCat = enemy.skills.find(function(s) { return s && s.aoe && s.mult; }) || enemy.skills[enemy.skills.length - 1] || sk;
        sk = Object.assign({}, bestCat, {
          name: omTitle,
          aoe: true,
          isLethal: true,
          isCataclysm: true,
          shieldPierce: Math.max(0.45, bestCat.shieldPierce || 0),
          mult: Math.max(1.85, (bestCat.mult || 1.2) * 1.85)
        });
        this.spawnComicWord(enemy.x, enemy.y - 84, omTitle + '!', '#ff2640');
      } else if (!enemy.broken && enemy.bossTurns % 3 === 0 && !this.isDummy && !(this.cfg && this.cfg.isPrologue)) {
        this.startBossOmen(enemy);
      }
    }
    var isPrologueFirstBossStrike = Boolean(this.cfg && this.cfg.isPrologue && enemy.isBoss && !this._prologueParryDone);
    if (isPrologueFirstBossStrike && enemy.skills.length > 1) {
      pickIdx = 1;
      sk = enemy.skills[1];
      target = this.heroes.find(function(hh) { return hh.alive && hh.id === 'bastion'; }) || target;
    }
    if (sk.cd && !isOmenCataclysm) enemy.cds[pickIdx] = sk.cd + 1;
    enemy.intent = null;
    var isSupport = Boolean(sk.shieldPct && !sk.mult);
    if (isPrologueFirstBossStrike && this.autoMode && target) {
      // Auto-battle safety: execute spectacular Auto-Block + Counter + Fury 100% so AUTO never stalls or misses the climax!
      this._prologueParryDone = true;
      this.fury = 100;
      this._duoCdT = 0;
      if (this.spawnAnimBurst) this.spawnAnimBurst('anim_parry_clash', target.x + 18, target.y - 40, 235, 0.46, 0, 1.0);
      if (FCL.AUDIO && FCL.AUDIO.parryDeflect) FCL.AUDIO.parryDeflect(this.unitPan(target));
      this.spawnComicWord(this.w * 0.36, this.h * 0.32, 'АВТО-БЛОК! +100% ДУЭТ', '#4ce8ff');
      this.showBanner('АВТО-ПАРИРОВАНИЕ! ЯРОСТЬ 100% — ГОТОВ ДУЭТ!', '#4ce8ff', 2.0);
      this.hitBossBreak(enemy, 1.0, false);
      this.launchEnemyAnim(enemy, pickIdx, sk, target, true);
      return;
    }
    if (enemy.isBoss && (pickIdx > 0 || isOmenCataclysm) && !isSupport && !this.autoMode && target) {
      var hasMir = this.heroes.some(function(h) { return h.alive && h.relic === 'bastion_mirror'; });
      this.phase = 'parry_ring';
      this.parryRing = {
        enemy: enemy, pickIdx: pickIdx, sk: sk, target: target,
        t: 0,
        dur: isPrologueFirstBossStrike ? 1.05 : ((this.activePactSeals && this.activePactSeals.indexOf('pact_parry') !== -1) ? (hasMir ? 0.74 : 0.62) : (hasMir ? 0.90 : 0.76)),
        x: target.x, y: target.y - 26,
        wide: hasMir || isPrologueFirstBossStrike,
        isPrologueParry: isPrologueFirstBossStrike
      };
      if (!this.duoCutIn && !this.queuedCutIn && !this.cutIn) this.triggerCutIn(enemy.asset, enemy.name + ': ' + sk.name, '#ff364a', 'enemy');
      if (FCL.AUDIO && FCL.AUDIO.parryTelegraph) FCL.AUDIO.parryTelegraph(this.unitPan(enemy));
      this.setCamFocus(target.x, target.y - 26, 1.09);
      this.syncHud();
      return;
    }
    this.launchEnemyAnim(enemy, pickIdx, sk, target, false);
  },

  launchEnemyAnim(enemy, pickIdx, sk, target, parried) {
    var isSupport = Boolean(sk.shieldPct && !sk.mult);
    if (this.cfg && this.cfg.mode === 'arena' && !this._arenaMidTauntDone && !isSupport && pickIdx > 0 && FCL.CONFIG.ARENA_TAUNTS && FCL.CONFIG.ARENA_TAUNTS.midStrike && !this.speech) {
      this._arenaMidTauntDone = true;
      var mPool = FCL.CONFIG.ARENA_TAUNTS.midStrike;
      this.spawnSpeech(enemy, mPool[Math.floor(Math.random() * mPool.length)], this.cfg.arenaWager ? '#ff475e' : '#ffae36', 2.0);
    }
    var vfx = isSupport ? 'support' : this.inferVfx(enemy, sk);
    var style = this.getVfxStyle(vfx);
    if (enemy.isBoss && (sk.aoe || sk.isLethal || pickIdx >= 2) && !parried && !this.cutIn && !this.duoCutIn && !this.queuedCutIn) {
      this.triggerCutIn(enemy.asset, enemy.name + ': ' + sk.name, '#ff364a', 'enemy');
      this.setCamFocus(enemy.x, enemy.y - 28, 1.10);
    }
    this.phase = 'animating';
    this.anim = {
      actor: enemy,
      skillIdx: pickIdx,
      sk: sk,
      target: target,
      perfect: false,
      parried: Boolean(parried),
      isSupport: isSupport,
      vfx: vfx,
      style: style,
      t: 0,
      dur: isSupport ? 0.50 : (style === 'ranged' || style === 'aoe_sky' ? 0.74 : 0.72),
      castDone: false,
      hitDone: false
    };
    this.syncHud();
  },

  updateAnim(dt) {
    var a = this.anim;
    a.t += dt;
    var p = Math.min(1, a.t / a.dur);
    var u = a.actor;
    var tx = a.target ? a.target.x : (u.side === 'hero' ? this.w * 0.68 : this.w * 0.32);
    var ty = a.target ? a.target.y : u.y;
    var dir = u.side === 'hero' ? 1 : -1;
    var vfxCol = this.getVfxColor(a.vfx);

    if (a.style === 'support') {
      if (p < 0.24 && !a.windupRingDone) {
        a.windupRingDone = true;
        this.spawnRing(u.x, u.y - 26, vfxCol, 38, 12);
      }
      var spS = Math.sin(p * Math.PI);
      u.ox = 0;
      u.oy = 0;
      u.airY = -spS * 24;
      u.tilt = 0;
      u.atkSx = 1 - 0.06 * spS;
      u.atkSy = 1 + 0.09 * spS;
    } else if (a.style === 'melee' || a.style === 'quake') {
      var reach = a.style === 'quake' ? 0.62 : 0.76;
      if (p < 0.24) {
        if (!a.windupRingDone) {
          a.windupRingDone = true;
          this.spawnRing(u.x, u.y - 34, vfxCol, 34, 8);
          if (this.setCamFocus && (u.isBoss || (a.boostLv || 0) >= 2 || (a.sk && (a.sk.timedRing || a.sk.ult)))) {
            this.setCamFocus(u.x - dir * 65, u.y - 28, 1.02);
          }
        }
        var c = p / 0.24;
        var ec = c * c;
        u.ox = -dir * 26 * ec;
        u.oy = 0;
        u.airY = 0;
        u.tilt = -dir * 0.26 * ec;
        u.atkSx = 1 + 0.16 * ec;
        u.atkSy = 1 - 0.15 * ec;
      } else if (p < 0.50) {
        if (!a.dashDustDone) {
          a.dashDustDone = true;
          this.spawnDust(u.x, u.y + 4, 'rgba(255,214,158,0.85)', 10);
          if (this.spawnShards) this.spawnShards(u.x - dir * 8, u.y + 3, '#c8a67c', a.style === 'quake' ? 7 : 5, false, u.y + 6);
          this.setCamFocus((u.x + tx) * 0.52, (u.y + ty) * 0.5 - 24, a.sk && a.sk.timedRing ? 1.13 : 1.07);
          if (!this.weaponTrails) this.weaponTrails = [];
          a.trailRef = { pts: [], col: vfxCol, life: 0.34, max: 0.34 };
          this.weaponTrails.push(a.trailRef);
          if (this.weaponTrails.length > 4) this.weaponTrails.shift();
        }
        var f = (p - 0.24) / 0.26;
        var easeF = 1 - Math.pow(1 - f, 2.6);
        u.ox = -dir * 26 * (1 - f) + (tx - u.x) * reach * easeF;
        u.oy = (ty - u.y) * reach * easeF;
        u.airY = -Math.sin(f * Math.PI) * (a.style === 'quake' ? 54 : 34);
        u.tilt = dir * 0.32 * Math.sin(f * Math.PI);
        var str = Math.sin(f * Math.PI);
        u.atkSx = 1 + 0.17 * str;
        u.atkSy = 1 - 0.10 * str;
        if (a.trailRef) {
          a.trailRef.pts.push({ x: u.x + u.ox + dir * 24, y: u.y + u.oy + u.airY - 42 });
          if (a.trailRef.pts.length > 12) a.trailRef.pts.shift();
          a.trailRef.life = a.trailRef.max;
        }
        var ghStep = Math.floor(f * 4);
        if (ghStep !== a.lastGhStep && this.ghosts.length < 12) {
          a.lastGhStep = ghStep;
          this.ghosts.push({
            asset: u.asset, x: u.x + u.ox, y: u.y + u.oy + u.airY, dScale: u.depthScale || 1,
            isBoss: u.isBoss, side: u.side, tilt: u.tilt, sx: u.atkSx, sy: u.atkSy,
            col: vfxCol, life: 0.24, max: 0.24
          });
        }
      } else if (p < 0.62) {
        u.ox = (tx - u.x) * reach;
        u.oy = (ty - u.y) * reach;
        u.airY = 0;
        u.tilt = dir * 0.16;
        u.atkSx = 1.06;
        u.atkSy = 0.96;
      } else {
        var b = (p - 0.62) / 0.38;
        var eb = 1 - Math.pow(1 - b, 2.2);
        u.ox = (tx - u.x) * reach * (1 - eb);
        u.oy = (ty - u.y) * reach * (1 - eb);
        u.airY = -Math.sin(b * Math.PI) * 18;
        u.tilt = dir * -0.10 * (1 - b);
        u.atkSx = 1;
        u.atkSy = 1;
      }
    } else if (a.style === 'dive') {
      if (p < 0.24) {
        var up = p / 0.24;
        u.ox = -dir * 12 * up;
        u.oy = 0;
        u.airY = -84 * Math.sin(up * Math.PI * 0.5);
        u.tilt = -dir * 0.26 * up;
      } else if (p < 0.48) {
        var dv = (p - 0.24) / 0.24;
        var ed = dv * dv;
        u.ox = -dir * 12 * (1 - dv) + (tx - u.x) * 0.78 * ed;
        u.oy = (ty - u.y) * 0.78 * ed;
        u.airY = -84 * (1 - ed);
        u.tilt = dir * 0.44;
        if (this.ghosts.length < 10) {
          this.ghosts.push({
            asset: u.asset, x: u.x + u.ox, y: u.y + u.oy + u.airY, dScale: u.depthScale || 1,
            isBoss: u.isBoss, side: u.side, tilt: u.tilt, col: vfxCol, life: 0.22, max: 0.22
          });
        }
      } else {
        var rt = (p - 0.48) / 0.52;
        u.ox = (tx - u.x) * 0.78 * (1 - rt);
        u.oy = (ty - u.y) * 0.78 * (1 - rt);
        u.airY = -Math.sin(rt * Math.PI) * 28;
        u.tilt = -dir * 0.14 * (1 - rt);
      }
    } else if (a.style === 'ranged') {
      if (p < 0.24) {
        if (!a.windupRingDone) {
          a.windupRingDone = true;
          this.spawnRing(u.x + dir * 16, u.y - 36, vfxCol, 30, 6);
        }
        var rc = p / 0.24;
        u.ox = -dir * 14 * rc * rc;
        u.oy = 0;
        u.airY = -4 * rc;
        u.tilt = -dir * 0.16 * rc;
        u.atkSx = 1 + 0.08 * rc;
        u.atkSy = 1 - 0.07 * rc;
      } else {
        var r2 = (p - 0.24) / 0.76;
        var kick = Math.sin(r2 * Math.PI);
        u.ox = dir * 10 * Math.sin(Math.min(1, r2 * 2.4) * Math.PI) - dir * 10 * kick;
        u.oy = 0;
        u.airY = -12 * kick;
        u.tilt = dir * 0.12 * Math.sin(Math.min(1, r2 * 2.2) * Math.PI) - dir * 0.12 * kick;
        u.atkSx = 1 - 0.05 * kick;
        u.atkSy = 1 + 0.06 * kick;
      }
    } else if (a.style === 'blink') {
      // Shadow-Blink behind enemy -> X-Cross Backstab -> Blink back home!
      var behindX = (tx - u.x) + dir * 48;
      var behindY = (ty - u.y);
      if (p < 0.22) {
        var bFade = p / 0.22;
        if (!a.blinkVanishDone) {
          a.blinkVanishDone = true;
          this.spawnRing(u.x, u.y - 34, vfxCol, 10, 56);
          if (this.ghosts.length < 12) {
            this.ghosts.push({ asset: u.asset, x: u.x, y: u.y, dScale: u.depthScale || 1, isBoss: u.isBoss, side: u.side, tilt: 0, sx: 1, sy: 1, col: vfxCol, life: 0.28, max: 0.28 });
          }
        }
        u.ox = -dir * 14 * bFade;
        u.oy = 0;
        u.airY = -12 * bFade;
        u.atkSx = Math.max(0.12, 1 - bFade * 0.88);
        u.atkSy = 1 + bFade * 0.28;
      } else if (p < 0.68) {
        if (!a.blinkAppearDone) {
          a.blinkAppearDone = true;
          this.spawnRing(tx + dir * 48, ty - 34, vfxCol, 12, 62);
          this.setCamFocus(tx, ty - 26, 1.11);
        }
        var sp = (p - 0.22) / 0.46;
        u.ox = behindX - dir * 18 * Math.sin(sp * Math.PI);
        u.oy = behindY;
        u.airY = -18 * Math.sin(sp * Math.PI);
        u.atkSx = -1.06; // Face inward toward target from behind!
        u.atkSy = 1.02;
        u.tilt = -dir * 0.24 * Math.sin(sp * Math.PI);
      } else {
        var bRet = (p - 0.68) / 0.32;
        if (!a.blinkBackGhost && this.ghosts.length < 12) {
          a.blinkBackGhost = true;
          this.ghosts.push({ asset: u.asset, x: u.x + behindX, y: u.y + behindY, dScale: u.depthScale || 1, isBoss: u.isBoss, side: u.side, tilt: 0, sx: -1, sy: 1, col: vfxCol, life: 0.22, max: 0.22 });
        }
        u.ox = 0; u.oy = 0; u.airY = 0; u.tilt = 0;
        u.atkSx = 0.25 + bRet * 0.75;
        u.atkSy = 1;
      }
    } else if (a.style === 'erupt') {
      // Ground Channel Hop -> Staggered Ice Obelisks erupt from floor!
      if (p < 0.28) {
        var ep1 = p / 0.28;
        u.ox = dir * 14 * ep1;
        u.airY = -36 * Math.sin(ep1 * Math.PI);
        u.tilt = dir * 0.16 * Math.sin(ep1 * Math.PI);
      } else {
        var ep2 = (p - 0.28) / 0.72;
        u.ox = dir * 14 * (1 - ep2);
        u.airY = 0;
        u.tilt = 0;
      }
    } else if (a.style === 'chain_pull') {
      // Molten Chain Throw -> Physically Yank Enemy Forward -> Snap Release!
      if (p < 0.24) {
        var cp1 = p / 0.24;
        u.ox = dir * 22 * cp1;
        u.tilt = dir * 0.22 * cp1;
      } else if (p < 0.68) {
        var cp2 = (p - 0.24) / 0.44;
        var yank = Math.sin(cp2 * Math.PI);
        u.ox = dir * 22 - dir * 38 * yank;
        u.tilt = -dir * 0.24 * yank;
        if (a.target && a.target.alive) {
          a.target.ox = -dir * 38 * yank;
          a._pulledTarget = a.target;
        }
      } else {
        var cp3 = (p - 0.68) / 0.32;
        u.ox = dir * 22 * (1 - cp3);
        u.tilt = 0;
        if (a._pulledTarget) a._pulledTarget.ox = 0;
      }
    } else if (a.style === 'aoe_sky') {
      var lift = Math.sin(p * Math.PI);
      u.ox = dir * 8 * lift;
      u.oy = 0;
      u.airY = -24 * lift;
      u.tilt = -dir * 0.08 * lift;
    }

    // Launch projectiles / bolts on cast frame
    if (!a.windupCastDone && (a.style === 'ranged' || a.style === 'aoe_sky')) {
      a.windupCastDone = true;
      this.spawnRing(u.x + dir * 18, u.y - 44, vfxCol, 32, 6);
    }
    if (!a.castDone && p >= 0.22 && (a.style === 'ranged' || a.style === 'aoe_sky' || a.style === 'erupt' || a.style === 'chain_pull')) {
      a.castDone = true;
      var targets = this.getAnimTargets(a);
      var self = this;
      if (a.vfx === 'chain_pull') {
        FCL.AUDIO.vfxSfx('chain_pull', this.unitPan(u));
        targets.forEach(function(t) {
          self.spawnFxShape('chain_pull', t.x, t.y - 30, '#ff7b1c', 0.56, { x0: u.x + dir * 28, y0: u.y - 36, dir: dir });
        });
      } else if (a.vfx === 'ice_pillars') {
        FCL.AUDIO.vfxSfx('ice_pillars', this.unitPan(a.target || u));
        targets.forEach(function(t) {
          self.spawnFxShape('ice_pillars', t.x, t.y + 4, '#5ceeff', 0.62, { dir: dir });
        });
      } else if (a.vfx === 'blade_rain') {
        FCL.AUDIO.vfxSfx('blade_rain', this.unitPan(a.target || u));
        var brCx = targets.length ? (targets.reduce(function(acc, tt) { return acc + tt.x; }, 0) / targets.length) : tx;
        var brCy = targets.length ? (targets.reduce(function(acc, tt) { return acc + tt.y; }, 0) / targets.length) : ty;
        var brCol = (u.id === 'freya') ? '#46ffbe' : (u.id === 'astral_architect' ? '#ffd84a' : '#d878ff');
        this.spawnFxShape('blade_rain', brCx, brCy, brCol, 0.66, { dir: dir, col2: (u.id === 'freya') ? '#7ef3ff' : '#38e8ff', bladeKey: (u.id === 'astral_architect') ? 'vfx_gold_blade' : 'vfx_spirit_blade' });
      } else if (a.vfx === 'orbital_rift') {
        FCL.AUDIO.vfxSfx('orbital_rift', this.unitPan(a.target || u));
        var orCol1 = (u.id === 'void_lord') ? '#c45cff' : (u.id === 'astral_architect' ? '#ffd84a' : '#4cf4ff');
        var orCol2 = (u.id === 'chronos_zero' || u.id === 'vector') ? '#3878ff' : '#9638ff';
        targets.forEach(function(t) {
          self.spawnFxShape('orbital_rift', t.x, t.y + 4, orCol1, 0.62, { col2: orCol2, dir: dir });
        });
      } else if (a.vfx === 'elemental_vortex') {
        FCL.AUDIO.vfxSfx('elemental_vortex', this.unitPan(a.target || u));
        var evCx = targets.length ? (targets.reduce(function(acc, tt) { return acc + tt.x; }, 0) / targets.length) : tx;
        var evCy = targets.length ? (targets.reduce(function(acc, tt) { return acc + tt.y; }, 0) / targets.length) - 24 : (ty - 24);
        this.spawnFxShape('elemental_vortex', evCx, evCy, '#ffd84a', 0.68, { dir: dir });
      } else if (a.vfx === 'lightning' || a.vfx === 'storm' || a.vfx === 'lightbeam') {
        FCL.AUDIO.zap();
        targets.forEach(function(t) {
          var sx = (a.vfx === 'storm') ? t.x + (Math.random() - 0.5) * 40 : (u.x + dir * 24);
          var sy = (a.vfx === 'storm') ? 10 : (u.y - 34);
          self.spawnBolt(sx, sy, t.x, t.y - 26, vfxCol, a.vfx === 'lightbeam' ? 7 : 4);
        });
      } else if (a.style === 'aoe_sky') {
        FCL.AUDIO.whoosh();
        targets.forEach(function(t, idx) {
          var sx = t.x - dir * (70 + idx * 18);
          var sy = 12;
          self.spawnProjectile(sx, sy, t.x, t.y - 24, a.vfx, vfxCol, 0.28 + idx * 0.03);
        });
      } else {
        FCL.AUDIO.vfxSfx(a.vfx);
      this.arenaGlow = { col: vfxCol, life: 0.65, max: 0.65 };
        targets.forEach(function(t) {
          self.spawnProjectile(u.x + dir * 26, u.y - 34, t.x, t.y - 26, a.vfx, vfxCol, 0.32);
        });
      }
    }

    if (!a.hitDone && p >= 0.49) {
      a.hitDone = true;
      var impTargets = this.getAnimTargets(a);
      var selfImp = this;
      // v4.0 True Impact Weight: micro hit-stop freeze + ground dust clouds + elastic knockback!
      var isUltImp = Boolean(a.isUlt || (a.sk && (a.sk.ult || a.sk.timedRing)));
      if (a.style === 'melee' || a.style === 'dive' || a.style === 'quake') {
        this.hitStop = Math.max(this.hitStop, isUltImp ? 0.098 : 0.062);
      } else {
        this.hitStop = Math.max(this.hitStop, isUltImp ? 0.072 : 0.036);
      }
      if (isUltImp || (a.boostLv || 0) >= 3) {
        var isOverforge = (a.boostLv || 0) >= 3;
        this.impactFlash = Math.max(this.impactFlash || 0, isOverforge ? 0.44 : 0.34);
        if (isOverforge && this.triggerSlowMo) {
          this.triggerSlowMo(0.30, 0.30, 0.40);
          if (a.target) this.spawnSlash(a.target.x, a.target.y - 30, '#ffd84a', dir, 72, true);
        }
        if (u.side === 'hero' && !(u.isMythic && a.sk && a.sk.mythicScar)) {
          this.impactFrameT = Math.max(this.impactFrameT || 0, isOverforge ? 0.070 : 0.056);
          this.impactKind = isOverforge ? 'gold' : 'ult';
          this.impactX = a.target ? a.target.x : this.w * 0.68;
          this.impactY = a.target ? (a.target.y - 28) : this.h * 0.52;
          if (isOverforge && a.target && a.target.alive && (this._overforgeScarCd || 0) <= 0) {
            this._overforgeScarCd = 8;
            var scK = (u.coalition === 'frost') ? 'ice' : ((u.coalition === 'storm') ? 'void' : ((u.coalition === 'earth') ? 'prime' : 'lava'));
            this.spawnDecal(a.target.x, a.target.y + 5, 54, scK, vfxCol, { tactical: true });
          }
        }
      }
      var ltx = a.target ? a.target.x : (u.side === 'hero' ? this.w * 0.70 : this.w * 0.30);
      var lty = a.target ? a.target.y - 26 : this.h * 0.56;
      // v16.23 Step 16: Mythic Ultimate Domain Expansion + Permanent Territory Floor Scar + Hit-Stop/Impact Frame + Audio Duck!
      if (u.side === 'hero' && u.isMythic && a.sk && a.sk.mythicScar) {
        this.hitStop = Math.max(this.hitStop, 0.108);
        this.impactFrameT = Math.max(this.impactFrameT || 0, 0.088);
        this.impactKind = 'mythic';
        this.impactX = ltx;
        this.impactY = lty;
        this.chromaT = Math.max(this.chromaT || 0, 0.17);
        this.shake = Math.max(this.shake || 0, 14);
        if (this.setCamFocus) this.setCamFocus(ltx, lty, 1.09);
        var scX = this.w * 0.69;
        var scY = this.h * 0.69;
        if (impTargets.length) {
          var sxSum = 0, sySum = 0;
          for (var si0 = 0; si0 < impTargets.length; si0++) { sxSum += impTargets[si0].x; sySum += impTargets[si0].y; }
          scX = sxSum / impTargets.length;
          scY = (sySum / impTargets.length) + 8;
        }
        this.spawnDecal(scX, scY, 82, a.sk.mythicScar, u.mythicCol || vfxCol, { permanent: true });
        this.domainFx = { kind: a.sk.mythicScar, col1: u.mythicCol || '#4cf4ff', col2: u.mythicCol2 || '#c468ff', t: 2.35, max: 2.35 };
        if (FCL.AUDIO && FCL.AUDIO.mythicDomainDrop) FCL.AUDIO.mythicDomainDrop(u.id);
        if (u.id === 'chronos_zero') {
          this.timeStopT = Math.max(this.timeStopT || 0, 2.8);
          this.timeStopMax = Math.max(this.timeStopMax || 2.8, this.timeStopT);
          this.spawnComicWord(scX, scY - 82, 'СТОП-ВРЕМЯ!', '#4cf4ff');
          impTargets.forEach(function(et) {
            selfImp.spawnRing(et.x, et.y - 24, '#4cf4ff', 14, 88);
            selfImp.spawnRing(et.x, et.y - 24, '#ffd866', 22, 64);
          });
        }
      }
      this.impactLight = { x: ltx, y: lty, col: vfxCol, r: (a.style === 'aoe_sky' || a.style === 'quake') ? this.w * 0.42 : 165, life: 0.34, max: 0.34 };
      // v18.1.2 Darkest Dungeon / Hades Micro-Zoom & Backdrop Dim on Heavy Strikes!
      if (this.setCamFocus && (isUltImp || a.style === 'dive' || a.style === 'quake' || a.style === 'melee')) {
        var impZoom = isUltImp ? 1.075 : ((a.style === 'dive' || a.style === 'quake') ? 1.055 : 1.032);
        this.setCamFocus(ltx, lty, impZoom);
        if (isUltImp || a.style === 'dive') {
          this.flashDim = Math.max(this.flashDim || 0, isUltImp ? 0.30 : 0.18);
        }
      }
      impTargets.forEach(function(t) {
        selfImp.spawnDust(t.x, t.y + 5, 'rgba(235,215,195,0.75)', 6);
        t.recoilX = (t.side === 'enemy' ? 1 : -1) * (a.sk && a.sk.ult ? 22 : 14);
      });
      FCL.AUDIO.vfxSfx(a.vfx, this.unitPan(a.target || u));
      if (a.style === 'blink') {
        impTargets.forEach(function(t) {
          selfImp.spawnFxShape('blink_cross', t.x, t.y - 30, u.id === 'valkyrie' ? '#ffd84a' : '#ff385c', 0.44, { col2: '#fff2b8', dir: dir });
          selfImp.spawnBurst(t.x, t.y - 28, vfxCol, 48);
          selfImp.spawnDecal(t.x, t.y + 4, 42, 'void', vfxCol);
        });
        this.flashDim = Math.max(this.flashDim || 0, 0.24);
      } else if (a.style === 'erupt') {
        impTargets.forEach(function(t) {
          selfImp.spawnRing(t.x, t.y + 4, '#5ceeff', 14, 78);
          selfImp.spawnShards(t.x, t.y - 24, '#7ef3ff', 10, false, t.y + 8);
          selfImp.spawnDecal(t.x, t.y + 4, 48, 'ice', '#5ceeff');
        });
        this.shake = Math.max(this.shake || 0, 10);
      } else if (a.style === 'chain_pull') {
        impTargets.forEach(function(t) {
          selfImp.spawnSlash(t.x, t.y - 28, '#ff7b1c', dir, 62);
          selfImp.spawnBurst(t.x, t.y - 26, '#ffd84a', 46);
          selfImp.spawnDecal(t.x, t.y + 4, 44, 'scorch', '#ff7b1c');
        });
        this.shake = Math.max(this.shake || 0, 11);
      } else if ((a.style === 'melee' || a.style === 'dive') && a.target) {
        this.spawnSlash(a.target.x, a.target.y - 28, vfxCol, dir, a.style === 'dive' ? 68 : 56);
        this.spawnBurst(a.target.x, a.target.y - 26, vfxCol, a.style === 'dive' ? 54 : 42);
        if ((a.style === 'dive' || (a.sk && a.sk.mult >= 1.6)) && this.spawnVfxSprite) {
          this.spawnVfxSprite('vfx_hammer_slam', a.target.x, a.target.y - 10, 178, 0.42, 0, 0.76, 'screen', { scaleFrom: 0.65, scaleTo: 1.12 });
        }
        this.spawnDecal(a.target.x, a.target.y + 4, a.style === 'dive' ? 48 : 38, 'crack', vfxCol);
        if (a.style === 'dive') {
          this.spawnFxShape('holy_pillar', a.target.x, a.target.y + 4, vfxCol, 0.40);
          if (this.spawnShards) this.spawnShards(a.target.x, a.target.y + 4, vfxCol, 8, false, a.target.y + 8);
        }
      } else if (a.style === 'quake' || a.style === 'aoe_sky') {
        impTargets.forEach(function(t) {
          selfImp.spawnRing(t.x, t.y + 4, vfxCol, 14, 76);
          selfImp.spawnSlash(t.x, t.y - 18, vfxCol, dir, 46);
          var dk = (u.id === 'boss_astral' || u.id === 'astral_architect' || u.id === 'astral_weaver') ? 'astral' : ((a.vfx === 'blizzard' || a.vfx === 'frostbolt') ? 'ice' : ((a.vfx === 'voidwave' || a.vfx === 'voidorb') ? 'void' : ((u.id === 'boss_prime' || u.id === 'prime_colossus' || a.vfx === 'lightbeam') ? 'prime' : ((u.id === 'boss_dragon' || u.id === 'ash_dragon' || u.id === 'ash_drake') ? 'dragon' : 'scorch'))));
          selfImp.spawnDecal(t.x, t.y + 4, 48, dk, vfxCol);
          if (a.vfx === 'blizzard') selfImp.spawnFxShape('ice_spikes', t.x, t.y + 6, '#7ef3ff', 0.48);
          else if (a.vfx === 'voidwave') selfImp.spawnFxShape('void_vortex', t.x, t.y - 24, '#c06bff', 0.46);
          else if (a.vfx === 'meteor') selfImp.spawnFxShape('meteor_impact', t.x, t.y + 6, '#ff6e26', 0.56);
          else if (a.style === 'quake') selfImp.spawnFxShape('quake_shatter', t.x, t.y + 6, '#ff9436', 0.56);
        });
        this.flashDim = 0.28;
      } else if (a.style === 'ranged' && a.target) {
        if (a.vfx === 'frostbolt') this.spawnFxShape('ice_spikes', a.target.x, a.target.y + 6, '#5ceeff', 0.42);
        else if (a.vfx === 'voidorb') this.spawnFxShape('void_vortex', a.target.x, a.target.y - 22, '#c06bff', 0.42);
        else if (a.vfx === 'lightbeam') this.spawnFxShape('holy_pillar', a.target.x, a.target.y + 4, '#fff3a1', 0.42);
        else if (a.vfx === 'fireball') this.spawnFxShape('flame_cone', a.target.x, a.target.y + 4, '#ff7b1c', 0.40);
      }
      this.resolveSkillImpact(a);
    }

    if (p >= 1) {
      u.ox = 0; u.oy = 0; u.airY = 0; u.tilt = 0; u.atkSx = 1; u.atkSy = 1;
      if (a._pulledTarget) { a._pulledTarget.ox = 0; a._pulledTarget = null; }
      this.camZoomTarget = 1;
      this.tickStatuses(u);
      this.forgeFlameBuff = false;
      var wasHero = (u.side === 'hero');
      this.anim = null;
      if (!wasHero && u && u.isBoss && u.poiseImmuneTurns > 0) {
        u.poiseImmuneTurns--;
        u._poiseMsgShown = false;
      }
      if (wasHero) {
        this.heroTurnCount = (this.heroTurnCount || 0) + 1;
        if (this.isRaid && this.heroTurnCount >= this.raidTurnsMax) {
          this.phase = 'finisher';
          this.finisherT = 0.55;
          this.pendingWin = {
            win: this.raidDmg > 0,
            stars: this.raidPhase >= 3 ? 3 : (this.raidPhase >= 2 ? 2 : 1),
            stats: this.battleStats,
            raidDmg: this.raidDmg,
            raidPhase: this.raidPhase,
            squadIds: this.heroes.map(function(h){ return h.id; })
          };
          this.syncHud();
          return;
        }
        if (u) u._vulcanChainTick = false;
        if (u && u.alive && u.relic === 'vector_core') {
          u._vcTurns = (u._vcTurns || 0) + 1;
          if (u._vcTurns % 2 === 0) {
            var lowE = this.enemies.filter(function(ee) { return ee.alive; }).sort(function(a, b) { return a.hp - b.hp; })[0];
            if (lowE) {
              var vDmg = Math.round(lowE.maxHp * 0.12);
              if (lowE.isBoss) vDmg = Math.min(280, vDmg);
              this.spawnBolt(u.x + 18, u.y - 44, lowE.x, lowE.y - 26, '#38e8ff');
              this.applyDirectDmg(lowE, Math.max(40, vDmg), '#38e8ff', 'ДРОН!');
              if (lowE.alive) this.addStatus(lowE, 'mark', 2);
              this.spawnFloat(u.x, u.y - 72, 'ЯДРО ВЕКТОРА!', '#38e8ff', false);
            }
          }
        }
                if (this.heroTurnCount % 3 === 0 && this.hasRelicSet('set_chrono')) {
          var tmB = Math.round(15 * this.setMult);
          var tmD = Math.round(10 * this.setMult);
          this.heroes.forEach(function(hh) { if (hh.alive) hh.tm = Math.min(99, hh.tm + tmB); });
          this.enemies.forEach(function(ee) { if (ee.alive) ee.tm = Math.max(0, ee.tm - tmD); });
          this.spawnFloat(this.w * 0.30, this.h * 0.38, 'РЕЗОНАНС ХРОНОСА! +' + tmB + '% ХОД', '#44ffba', true);
          FCL.AUDIO.resonance(-0.2);
        }
      }
      if (wasHero && this.cfg && this.cfg.mutator === 'meteor_rain') {
        if (this.heroTurnCount % 3 === 0) {
          var aliveE = this.enemies.filter(function(e) { return e.alive; });
          if (aliveE.length) {
            var mt = aliveE[Math.floor(Math.random() * aliveE.length)];
            this.spawnProjectile(mt.x - 85, 8, mt.x, mt.y - 24, 'meteor', '#ff4226', 0.25);
            var mdmg = Math.max(45, Math.round(mt.maxHp * 0.14));
            this.applyDirectDmg(mt, mdmg, '#ff7b1c', 'МЕТЕОР!');
            this.addStatus(mt, 'burn', 2);
            this.spawnComicWord(mt.x, mt.y - 68, 'МЕТЕОР!', '#ff7b1c');
            this.shake = 10;
            FCL.AUDIO.hit(true, this.unitPan(mt));
          }
        }
      }
      // v16.6: Trigger queued Follow-Up Synergy Strike immediately after Boss Break!
      if (this.pendingFollowUp && !a.isFollowUp) {
        var fu = this.pendingFollowUp;
        this.pendingFollowUp = null;
        if (fu.hero && fu.hero.alive && fu.target && fu.target.alive) {
          var fuSk = { name: 'ПОДДЕРЖКА!', mult: 0.90, vfx: fu.hero.elem === 'storm' ? 'lightning' : (fu.hero.elem === 'cryo' ? 'ice' : 'flame'), target: 'enemy', guaranteedCrit: true, isFollowUp: true };
          this.phase = 'animating';
          this.anim = {
            actor: fu.hero, target: fu.target, sk: fuSk, skillIdx: 0,
            vfx: fuSk.vfx, style: 'melee', t: 0, dur: 0.44,
            castDone: false, hitDone: false, isFollowUp: true, perfect: true
          };
          this.addFury(10);
          if (this.addForgeIngots && (this.forgeIngots || 0) < 4) this.addForgeIngots(1, fu.hero);
          this.spawnComicWord(fu.hero.x + 28, fu.hero.y - 72, fu.fromReaction ? 'РЕАКЦИЯ • СОВМЕСТКА!' : 'ПРОРЫВ • ПОДДЕРЖКА!', '#38e8ff');
          if (FCL.AUDIO && FCL.AUDIO.combo) FCL.AUDIO.combo(this.unitPan(fu.hero));
          this.syncHud();
          return;
        }
      }
      this.checkWaveEnd();
    }
  },

  getAnimTargets(a) {
    var sk = a.sk;
    if (a.actor.side === 'hero') {
      if (sk.target === 'all_enemies') return this.enemies.filter(function(e) { return e.alive; });
      return (a.target && a.target.alive) ? [a.target] : [];
    }
    if (sk.aoe) return this.heroes.filter(function(h) { return h.alive; });
    return (a.target && a.target.alive) ? [a.target] : [];
  },

  resolveSkillImpact(a) {
    var actor = a.actor;
    var sk = a.sk;
    var self = this;

    // v16.8: Clean upper-sky forged Skill Pill (zero collision with Hero HP bars or buff icons!)
    if (!this.cutIn && !this.duoCutIn && sk && sk.name) {
      var skCol = actor.side === 'hero' ? (this.getVfxColor ? this.getVfxColor(a.vfx) : '#ffd84a') : '#ff4d66';
      this.skillTag = { actor: actor.name || '', text: sk.name, col: skCol || '#ffd84a', side: actor.side, life: 0.78, max: 0.78 };
    }

    if (actor.side === 'hero') {
      var skLv = (actor.skillLvs && actor.skillLvs[a.skillIdx]) || 1;
      var lvScale = 1 + (skLv - 1) * 0.14;
      var bLv = a.boostLv || 0;
      var boostScale = bLv === 3 ? 2.25 : (bLv === 2 ? 1.75 : (bLv === 1 ? 1.35 : 1.0));
      if (this.riftBloodBoost && bLv > 0) boostScale += 0.40;
      var star3UltBonus = (sk && (sk.timedRing || sk.unlockStar === 3) && actor.stars >= 3) ? 1.20 : 1.0;
      var supMult = (this.hasSynergy('iron_bastion') ? 1.15 : 1.0) * boostScale * ((sk && !sk.mult) ? star3UltBonus : 1.0);

      // v16.24 Step 17: Morra 'HP as Resource' Blood Cost — triggers BEFORE damage calc so this cast gets the boosted ×mult!
      if (sk.hpCostPct && actor.alive && actor.hp > 1) {
        var hpSac = Math.min(actor.hp - 1, Math.max(1, Math.round(actor.maxHp * sk.hpCostPct)));
        if (hpSac > 0) {
          actor.hp = Math.max(1, actor.hp - hpSac);
          actor.hpGhostHold = 0.28;
          var mNow = (this.getMorraMult) ? this.getMorraMult(actor) : 1.0;
          this.spawnRing(actor.x, actor.y - 26, '#ff284c', 12, 68);
          this.spawnParticles(actor.x, actor.y - 28, '#ff385c', 14);
          this.spawnFloat(actor.x, actor.y - 74, '-' + hpSac + ' HP • ×' + mNow.toFixed(2), '#ff4668', true);
          if (this.addStylePoints) this.addStylePoints(8, 'КРОВАВЫЙ ОБЕТ!', '#ff385c');
        }
      }

      // Support / Buff / Heal effects
      if (sk.shieldPct) {
        self.addShield(actor, Math.round(actor.maxHp * sk.shieldPct * lvScale * supMult));
        this.spawnRing(actor.x, actor.y, '#5ceeff', 14, 62);
        FCL.AUDIO.shield();
      }
      if (sk.teamShieldPct) {
        this.heroes.forEach(function(h) {
          if (!h.alive) return;
          self.addShield(h, Math.round(h.maxHp * sk.teamShieldPct * lvScale * supMult));
          self.spawnRing(h.x, h.y, '#5ceeff', 12, 54);
        });
        FCL.AUDIO.shield();
      }
      if (sk.applySelf) this.addStatus(actor, sk.applySelf.id, sk.applySelf.dur);
      if (sk.applySelf2) this.addStatus(actor, sk.applySelf2.id, sk.applySelf2.dur);
      if (sk.id === 'he2' && actor.id === 'hephaestion' && actor.stars >= 2 && this.addAlloyStacks) {
        this.addAlloyStacks(actor, 2, false);
      }
      if (sk.applyAllies) {
        this.heroes.forEach(function(h) { if (h.alive) self.addStatus(h, sk.applyAllies.id, sk.applyAllies.dur); });
      }
      if (sk.cleanseAll) {
        this.heroes.forEach(function(h) { if (h.alive) self.cleanseUnit(h, sk.cleanseAll); });
        if (actor.id === 'astral_architect' && FCL.AUDIO.astralPulse) FCL.AUDIO.astralPulse(this.unitPan(actor));
        else if (actor.id === 'prime_colossus') FCL.AUDIO.primeAnvil(this.unitPan(actor));
      }
      if (sk.tmBoostSelf && actor.alive) { actor.tm = Math.min(99, actor.tm + Math.round(sk.tmBoostSelf * 100)); }
      if (sk.tmBoost) {
        this.heroes.forEach(function(h) {
          if (!h.alive) return;
          h.tm = Math.min(99, h.tm + Math.round(sk.tmBoost * 100));
          self.spawnFloat(h.x, h.y - 42, '+' + Math.round(sk.tmBoost * 100) + '% ХОД', '#ffe066', false);
        });
        FCL.AUDIO.heal();
      }
      if (sk.revive && !this.cfg.noHeal) {
        var fallen = this.heroes.find(function(h) { return !h.alive; });
        if (fallen) {
          fallen.alive = true;
          fallen.hp = Math.round(fallen.maxHp * 0.50);
          fallen.tm = 35;
          this.spawnRing(fallen.x, fallen.y, '#ffe066', 18, 76);
          this.spawnComicWord(fallen.x, fallen.y - 54, 'ВОСКРЕШЕНИЕ!', '#ffe066');
          if (this.spawnAnimBurst) this.spawnAnimBurst('anim_resurrect_wings', fallen.x, fallen.y - 54, 240, 0.78, 0, 1.0);
        }
      }
      if (sk.healPct && !this.cfg.noHeal) {
        this.heroes.forEach(function(h) {
          if (!h.alive) return;
          self.healUnit(h, Math.round(h.maxHp * sk.healPct * lvScale * supMult), actor);
          if (sk.cleanse) self.cleanseUnit(h, sk.cleanse);
        });
      }
      // Module: Selena 'Лунное Эхо' — shield/heal cuts -1 CD on an ally with active cooldown (once per 2 turns)
      if (actor.id === 'selena' && (sk.shieldPct || sk.teamShieldPct || sk.healPct) && (actor._modSelenaCd || 0) <= 0) {
        var cdAlly = this.heroes.find(function(hh) { return hh.alive && hh.cds && hh.cds.some(function(c) { return c > 0; }); });
        if (cdAlly) {
          var maxCi = -1, maxCv = 0;
          for (var ciS = 0; ciS < cdAlly.cds.length; ciS++) {
            if (cdAlly.cds[ciS] > maxCv) { maxCv = cdAlly.cds[ciS]; maxCi = ciS; }
          }
          if (maxCi >= 0) {
            cdAlly.cds[maxCi] = Math.max(0, cdAlly.cds[maxCi] - 1);
            actor._modSelenaCd = 2;
            if (this.battleStats) this.battleStats.moduleProcs = (this.battleStats.moduleProcs || 0) + 1;
            this.spawnFloat(cdAlly.x, cdAlly.y - 62, 'ЛУННОЕ ЭХО: -1 КД!', '#c45cff', false);
          }
        }
      }
      // v16.2: Support Ultimate 5★ Awakening (Seraphima 'Обет Феникса' on s5!)
      var isUltCast = (a.skillIdx === 4 || Boolean(sk && (sk.timedRing || sk.isUlt || sk.unlockStar >= 3)));
      if (isUltCast && !sk.mult && actor.alive && actor.stars >= 5 && actor.id === 'seraphima') {
        this.heroes.forEach(function(hh) { if (hh.alive) self.addShield(hh, Math.round(hh.maxHp * 0.14)); });
        this.addFury(18);
        this.spawnFloat(actor.x, actor.y - 84, '★5 ОБЕТ ФЕНИКСА!', '#ffe866', true);
        this.battleStats.starEvos = (this.battleStats.starEvos || 0) + 1;
      }
      if (sk.healLowestPct && !this.cfg.noHeal) {
        var low = this.getLowestAlly();
        if (low) this.healUnit(low, Math.round(low.maxHp * sk.healLowestPct * lvScale * supMult));
      }

      if (actor && actor.side === 'hero' && actor.coalition && this.addCoalitionCharge) {
        if (actor.isApex && sk && sk.apexOrbGain && this.lightApexOrb) {
          for (var aog = 0; aog < sk.apexOrbGain; aog++) this.lightApexOrb(actor, null);
        } else {
          this.addCoalitionCharge(actor.coalition, 1);
        }
      }
      // Offensive Hits
      if (sk.mult) {
        var targets = (sk.target === 'all_enemies')
          ? this.enemies.filter(function(e) { return e.alive; })
          : (a.target && a.target.alive ? [a.target] : []);
        var anyCombo = false;
        var chronoFired = false;
        var orderKillFired = false;
        var starEvoFired = false;
        targets.forEach(function(t) {
          var wasAlivePreHit = t.alive;
          var preDebuffs = (t.statuses || []).filter(function(s) {
            var sc = FCL.CONFIG.STATUSES[s.id];
            return sc && sc.isDebuff && s.id !== 'stun';
          }).map(function(s) { return s.id; });
          var apexGoldMult = (actor && actor.isApex && actor.apexGold && sk && sk.id === 'ap5') ? 1.25 : 1.0;
          var ragnarBloodHeat = Boolean(actor.id === 'ragnar' && (actor.hp / Math.max(1, actor.maxHp)) < 0.65);
          var stanceDmgMul = ragnarBloodHeat ? 1.20 : 1.0;
          var dmgInfo = self.calcDamage(actor, t, sk.mult * lvScale * apexGoldMult * boostScale * star3UltBonus * stanceDmgMul, sk, a.perfect);
          if (dmgInfo.combo) anyCombo = true;
          var hitTag = bLv === 3 ? 'ПЕРЕКОВКА!' : (ragnarBloodHeat ? 'КРОВ. ЖАР!' : (dmgInfo.combo ? 'КОМБО!' : (dmgInfo.crit ? 'КРИТ!' : '')));
          self.applyDirectDmg(t, dmgInfo.dmg, bLv === 3 ? '#fff098' : (ragnarBloodHeat ? '#ff5832' : (dmgInfo.combo ? '#4ce8ff' : (dmgInfo.crit ? '#ffe066' : '#ffffff'))), hitTag);
          if (t.isBoss && t.alive && t.omen && self.advanceBossOmen) {
            self.advanceBossOmen(t, 'hits', 1);
            if (dmgInfo.crit && t.omen) self.advanceBossOmen(t, 'crit', 1);
          }
          self.hitBossBreak(t, dmgInfo.clsMult + bLv + (ragnarBloodHeat ? 0.5 : 0), a.perfect || bLv >= 3);
          if (t.isBoss && t.alive && self.damageBossPart) {
            self.damageBossPart(t, dmgInfo.dmg, sk.target === 'all_enemies', bLv, actor);
          }
          if (self.riftOverforgeNova && bLv >= 2 && sk.target !== 'all_enemies' && !a.isFollowUp) {
            var novaDmg = Math.max(30, Math.round(dmgInfo.dmg * 0.45));
            self.enemies.forEach(function(oe) {
              if (!oe.alive || oe.uid === t.uid) return;
              self.applyDirectDmg(oe, novaDmg, '#ff7a28', 'СВЕРХНОВА!');
              self.addStatus(oe, 'mark', 2);
              self.spawnRing(oe.x, oe.y - 24, '#ff7a28', 10, 58);
            });
          }
          self.addFury(dmgInfo.combo ? 22 : (dmgInfo.crit ? 16 : 12));
          self.addHeat(dmgInfo.combo ? 22 : (dmgInfo.crit ? 18 : 10));
          self.comboChain = Math.min(5, self.comboChain + 1);
          if (dmgInfo.combo && t.alive) {
            self.spawnComicWord(t.x, t.y - 86, (sk.comboWord || 'КОМБО!'), '#ffd826');
          }
          if (dmgInfo.combo) {
            FCL.STATE.meta.stats.combos = (FCL.STATE.meta.stats.combos || 0) + 1;
            if (self.addStylePoints) self.addStylePoints(14, (sk.comboWord || 'КОМБО!'), '#ffae36');
            if (sk.id === 'b3' || sk.id === 'c2') self.addStatus(t, 'stun', 1);
            if (sk.id === 'i2') t.tm = Math.max(0, t.tm - 30);
            if (sk.id === 'v2' && dmgInfo.crit) actor.tm = Math.min(99, actor.tm + 50);
            if (sk.id === 's3' && !self.cfg.noHeal) {
              self.heroes.forEach(function(al) { if (al.alive) self.healUnit(al, Math.round(al.maxHp * 0.12)); });
            }
            // v20.0.4 Stage 5: Storm Coalition (2+ Storm) -> Combo chains lightning (42% ATK) + -1 CD to actor!
            if (!self._inCoalitionProc && self.hasCoalition && self.hasCoalition('storm')) {
              self._inCoalitionProc = true;
              try {
                var liveSt = self.enemies.filter(function(ee) { return ee && ee.alive; });
                var stTgt = liveSt.find(function(ee) { return ee.uid !== t.uid; }) || liveSt[0];
                if (stTgt) {
                  var stDmg = Math.max(28, Math.round((actor.atk || 150) * 0.42));
                  if (stTgt.isBoss) stDmg = Math.min(stDmg, Math.max(95, Math.round(stTgt.maxHp * 0.10)));
                  if (self.spawnBolt) self.spawnBolt(t.x, t.y - 30, stTgt.x, stTgt.y - 28, '#c45cff', 3);
                  if (self.applyDirectDmg) self.applyDirectDmg(stTgt, stDmg, '#c45cff', 'ЦЕПНОЙ РАЗРЯД!');
                }
                if (actor.cds) {
                  for (var scd = 0; scd < actor.cds.length; scd++) {
                    if (actor.cds[scd] > 0) actor.cds[scd]--;
                  }
                }
                if (self.battleStats) self.battleStats.coalitionProcs = (self.battleStats.coalitionProcs || 0) + 1;
                if (self.spawnFloat) self.spawnFloat(actor.x, actor.y - 74, 'МОЛНИЯ: -1 КД!', '#c45cff', false);
              } finally { self._inCoalitionProc = false; }
            }
          }
          // v20.0.4 Stage 5: Frost Coalition (2+ Frost) -> Crit vs Frozen drains -20% TM, applies Break (1t) & +8 Fury!
          if (!self._inCoalitionProc && dmgInfo.crit && t.alive && self.getUnitStatus(t, 'freeze') && self.hasCoalition && self.hasCoalition('frost')) {
            self._inCoalitionProc = true;
            try {
              t.tm = Math.max(0, (t.tm || 0) - 20);
              if (!self.getUnitStatus(t, 'break')) self.addStatus(t, 'break', 1);
              if (self.addFury) self.addFury(8);
              if (self.battleStats) self.battleStats.coalitionProcs = (self.battleStats.coalitionProcs || 0) + 1;
              if (self.spawnRing) self.spawnRing(t.x, t.y - 28, '#4ce8ff', 10, 60);
              if (self.spawnFloat) self.spawnFloat(t.x, t.y - 68, 'ЛЕДЯНОЙ СРЕЗ -20%!', '#4ce8ff', true);
            } finally { self._inCoalitionProc = false; }
          }
          if (sk.stripShield && t.alive && t.shield > 0) {
            t.shield = 0;
            self.spawnFloat(t.x, t.y - 62, 'ЩИТ СОРВАН!', '#ffae24', false);
          }
          var elemSyn = self.hasSynergy('elemental_lords');
          var stBonusC = elemSyn ? 0.15 : 0;
          var stBonusD = elemSyn ? 1 : 0;
          var prGuaranteeBreak = Boolean(self.cfg && self.cfg.isPrologue && actor.id === 'bastion' && sk.apply && sk.apply.id === 'break');
          if (sk.apply && t.alive && (prGuaranteeBreak || Math.random() < ((sk.apply.chance || 1) + stBonusC))) {
            self.addStatus(t, sk.apply.id, (sk.apply.dur || 2) + stBonusD);
          }
          if (sk.apply2 && t.alive && Math.random() < ((sk.apply2.chance || 1) + stBonusC)) {
            self.addStatus(t, sk.apply2.id, (sk.apply2.dur || 2) + stBonusD);
          }
          if (self.forgeFlameBuff) {
            self.addStatus(t, 'burn', 2);
          }
          // v18.5.17 Daily Forge Order: Day of Inferno (hero crits ignite target)
          if (dmgInfo.crit && t.alive && self.cfg && self.cfg.dailyOrderId === 'day_inferno') {
            self.addStatus(t, 'burn', 2);
          }
          // v18.5.17 Daily Forge Order: Day of Overclock (hero kill -> -1 CD all skills)
          if (wasAlivePreHit && !t.alive && actor.alive && self.cfg && self.cfg.dailyOrderId === 'day_overclock' && actor.cds) {
            for (var oci = 0; oci < actor.cds.length; oci++) {
              if (actor.cds[oci] > 0) actor.cds[oci] = Math.max(0, actor.cds[oci] - 1);
            }
            self.spawnFloat(actor.x, actor.y - 74, 'ЗАКАЗ ДНЯ: -1 КД!', '#38e8ff', false);
          }
          // v18.5.17 Rule-Breaker Synergies (Monte Carlo balanced: +12.5%..+15.9%, zero recursion!)
          if (!a.isFollowUp && !self._inSynProc) {
            self._inSynProc = true;
            try {
              // 1) Fire Front: every 3rd hit on a Burning foe -> AoE SLAG EXPLOSION!
              if (self.hasSynergy('fire_front') && (self.getUnitStatus(t, 'burn') || preDebuffs.indexOf('burn') !== -1)) {
                self._synBurnHits = (self._synBurnHits || 0) + 1;
                if (self._synBurnHits >= 3) {
                  self._synBurnHits = 0;
                  var slagAlive = self.enemies.filter(function(ee) { return ee.alive; });
                  slagAlive.forEach(function(ee) {
                    var sdmg = Math.max(28, Math.round((actor.atk || 150) * 0.28));
                    if (ee.isBoss) sdmg = Math.min(sdmg, Math.max(95, Math.round(ee.maxHp * 0.14)));
                    self.applyDirectDmg(ee, sdmg, '#ff6824', 'ВЗРЫВ ШЛАКА!');
                    self.spawnRing(ee.x, ee.y - 24, '#ff6824', 12, 66);
                  });
                  if (self.addStylePoints) self.addStylePoints(10, 'ВЗРЫВ ШЛАКА!', '#ff7828');
                  self.spawnComicWord(t.x, t.y - 92, 'ВЗРЫВ ШЛАКА!', '#ff7024');
                  if (self.battleStats) self.battleStats.synProcs = (self.battleStats.synProcs || 0) + 1;
                }
              }
              // 2) Combo Storm: Combo Detonation -> -1 CD actor, +18% TM slowest ally, 26% ATK chain splash!
              if (dmgInfo.combo && self.hasSynergy('combo_storm')) {
                if (actor.cds) {
                  for (var csi = 0; csi < actor.cds.length; csi++) {
                    if (actor.cds[csi] > 0) actor.cds[csi] = Math.max(0, actor.cds[csi] - 1);
                  }
                }
                var slowA = self.heroes.filter(function(hh) { return hh.alive; }).sort(function(x, y) { return (x.tm || 0) - (y.tm || 0); })[0];
                if (slowA) slowA.tm = Math.min(99, (slowA.tm || 0) + 18);
                self.enemies.forEach(function(ee) {
                  if (!ee.alive || ee === t) return;
                  var csDmg = Math.max(24, Math.round((actor.atk || 150) * 0.26));
                  if (ee.isBoss) csDmg = Math.min(csDmg, Math.max(75, Math.round(ee.maxHp * 0.08)));
                  self.spawnBolt(t.x, t.y - 28, ee.x, ee.y - 26, '#ffd84a', 3);
                  self.applyDirectDmg(ee, csDmg, '#ffd84a', 'ШТОРМ КОМБО!');
                });
                self.spawnFloat(actor.x, actor.y - 78, 'ШТОРМ КОМБО: -1 КД!', '#ffd84a', false);
                if (self.battleStats) self.battleStats.synProcs = (self.battleStats.synProcs || 0) + 1;
              }
              // 3) Frost Eclipse: Crit vs Frozen/Marked -> Splash 32% ATK + Mark (1t) to neighbor!
              if (dmgInfo.crit && self.hasSynergy('frost_eclipse') && (self.getUnitStatus(t, 'freeze') || self.getUnitStatus(t, 'mark') || preDebuffs.indexOf('freeze') !== -1 || preDebuffs.indexOf('mark') !== -1)) {
                var feOthers = self.enemies.filter(function(ee) { return ee.alive && ee !== t; });
                if (feOthers.length) {
                  var feTgt = feOthers[Math.floor(Math.random() * feOthers.length)];
                  var feDmg = Math.max(28, Math.round((actor.atk || 150) * 0.32));
                  if (feTgt.isBoss) feDmg = Math.min(feDmg, Math.max(85, Math.round(feTgt.maxHp * 0.10)));
                  self.spawnBolt(t.x, t.y - 26, feTgt.x, feTgt.y - 26, '#62f0ff', 3);
                  self.applyDirectDmg(feTgt, feDmg, '#62f0ff', 'ЛЕДЯНОЙ РАСКОЛ!');
                  if (feTgt.alive) self.addStatus(feTgt, 'mark', 1);
                  if (self.battleStats) self.battleStats.synProcs = (self.battleStats.synProcs || 0) + 1;
                }
              }
              // 4) Time Lords: Crit vs enemy >=45% TM -> Steal 22% TM, +14% actor TM, -1 CD, +10 Fury!
              if (dmgInfo.crit && !self._synTimeUsed && t.alive && (t.tm || 0) >= 45 && self.hasSynergy('time_lords')) {
                self._synTimeUsed = true;
                t.tm = Math.max(0, (t.tm || 0) - 22);
                actor.tm = Math.min(99, (actor.tm || 0) + 14);
                if (actor.cds) {
                  for (var tli = 0; tli < actor.cds.length; tli++) {
                    if (actor.cds[tli] > 0) actor.cds[tli] = Math.max(0, actor.cds[tli] - 1);
                  }
                }
                self.addFury(10);
                self.spawnRing(t.x, t.y - 26, '#44ffba', 12, 64);
                self.spawnFloat(actor.x, actor.y - 82, 'СДВИГ ЧАСОВ: -1 КД!', '#44ffba', false);
                if (self.battleStats) self.battleStats.synProcs = (self.battleStats.synProcs || 0) + 1;
              }
            } finally {
              self._inSynProc = false;
            }
          }
          if (sk.tmDrain) {
            t.tm = Math.max(0, t.tm - Math.round(sk.tmDrain * 100));
          }
          if (sk.healSelfPct && !self.cfg.noHeal) {
            self.healUnit(actor, Math.round(actor.maxHp * sk.healSelfPct));
          }
          if (self.riftVampPct > 0 && actor.alive && dmgInfo.dmg > 0 && !self.cfg.noHeal) {
            var rvHeal = Math.min(Math.round(actor.maxHp * 0.14), Math.max(15, Math.round(dmgInfo.dmg * self.riftVampPct)));
            self.healUnit(actor, rvHeal);
          }
          if (dmgInfo.crit && self.addStylePoints && (self._styleCritCd || 0) <= 0) {
            self._styleCritCd = 0.45;
            self.addStylePoints(10, 'КРИТ!', '#ffe066');
          }
          if (dmgInfo.crit && actor.id === 'ragnar' && actor.stars >= 2 && !self.cfg.noHeal) {
            self.healUnit(actor, Math.round(actor.maxHp * 0.12));
            actor.tm = Math.min(99, actor.tm + 20);
          }
          // === v17.6 (3.3 + 3.4): Awakening Modules on Hero Hit ===
          if (actor.id === 'ragnar' && actor.alive && (actor.hp / Math.max(1, actor.maxHp)) < 0.50) {
            if (!self.cfg.noHeal) {
              var ragLs = Math.min(Math.round(actor.maxHp * 0.12), Math.max(18, Math.round(dmgInfo.dmg * 0.12)));
              self.healUnit(actor, ragLs);
            }
            self.addFury(10);
            if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
            self.spawnFloat(actor.x, actor.y - 68, 'ЯРОСТЬ +10 ЯР.!', '#ff521c', false);
          }
          if (actor.id === 'iskra' && dmgInfo.crit && !a.isFollowUp) {
            actor._iskraCritCnt = (actor._iskraCritCnt || 0) + 1;
            if (actor._iskraCritCnt >= 3) {
              actor._iskraCritCnt = 0;
              var clDmg = Math.max(35, Math.round(actor.atk * 0.45));
              self.enemies.forEach(function(ee) {
                if (!ee.alive) return;
                self.spawnBolt(actor.x, actor.y - 34, ee.x, ee.y - 28, '#5ee2ff');
                self.applyDirectDmg(ee, clDmg, '#5ee2ff', 'ГРОЗА!');
                if (ee.alive) ee.tm = Math.max(0, (ee.tm || 0) - 10);
              });
              if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
              self.spawnComicWord(actor.x + 24, actor.y - 76, 'ГРОЗОВАЯ ЦЕПЬ!', '#5ee2ff');
            }
          }
          if (actor.relic === 'morra_lantern' && wasAlivePreHit && !t.alive && actor.alive) {
            self.addShield(actor, Math.round(actor.maxHp * 0.18));
            self.spawnRing(actor.x, actor.y - 26, '#ff385c', 12, 68);
            self.spawnFloat(actor.x, actor.y - 68, 'ФОНАРЬ +18% ЩИТ!', '#ff5c78', false);
          }
          if (actor.id === 'valkyrie' && wasAlivePreHit && !t.alive) {
            actor.tm = Math.min(99, (actor.tm || 0) + 40);
            if (self.addStylePoints) self.addStylePoints(12, 'КРЫЛЬЯ ПЕРЕХВАТА!', '#ffae36');
            if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
            self.spawnFloat(actor.x, actor.y - 68, 'ПЕРЕХВАТ +40% ХОД!', '#ffae36', true);
          }
          if (actor.id === 'alchemist' && t.alive && (sk.timedRing || a.skillIdx >= 3)) {
            var pSt = self.getUnitStatus(t, 'poison');
            if (pSt && pSt.dur > 0) {
              var catDmg = Math.min(Math.round(actor.atk * 2.4), Math.max(65, Math.round(t.maxHp * 0.06 * pSt.dur)));
              t.statuses = t.statuses.filter(function(s) { return s.id !== 'poison'; });
              self.applyDirectDmg(t, catDmg, '#5cff9d', 'КАТАЛИЗ!');
              if (self.addStylePoints) self.addStylePoints(14, 'КАТАЛИЗ ЯДА!', '#5cff9d');
              if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
              self.spawnComicWord(t.x, t.y - 74, 'КАТАЛИЗ ЯДА!', '#5cff9d');
            }
          }
          if (actor.id === 'goblin_pyro' && !actor._modGobOrbUsed && self.getUnitStatus(t, 'burn')) {
            var burnFoes = self.enemies.filter(function(ee) { return ee.alive && self.getUnitStatus(ee, 'burn'); }).length;
            var tBurn = self.getUnitStatus(t, 'burn');
            if (burnFoes >= 2 || (t.isBoss && tBurn && tBurn.dur >= 2)) {
              actor._modGobOrbUsed = true;
              var unb = self.enemies.find(function(ee) { return ee.alive && ee !== t && !self.getUnitStatus(ee, 'burn'); });
              if (unb) self.addStatus(unb, 'burn', 2);
              if (self.spawnForgeOrb) self.spawnForgeOrb('flame');
              if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
              self.spawnFloat(actor.x, actor.y - 64, 'ДЕТОНАТОР +СФЕРА!', '#ff7b1c', false);
            }
          }
          if (actor.id === 'vulcan' && (self.heat || 0) >= 60) {
            self.addShield(actor, Math.round(actor.maxHp * 0.06));
            if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
          }
          if (actor.id === 'vector' && ((sk.apply && sk.apply.id === 'mark') || sk.tmDrain)) {
            var fastAl = self.heroes.filter(function(hh) { return hh.alive && hh !== actor; }).sort(function(a1, b1) { return (b1.spd || 0) - (a1.spd || 0); })[0];
            if (fastAl) {
              fastAl.tm = Math.min(99, (fastAl.tm || 0) + 14);
              if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
              self.spawnFloat(fastAl.x, fastAl.y - 62, 'РАЗГОН +14% ХОД!', '#38e8ff', false);
            }
          }
          if (actor.id === 'freya' && dmgInfo.crit && t.alive && t.isBoss && self.getUnitStatus(t, 'freeze')) {
            self.hitBossBreak(t, 1.0, false);
            if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
            self.spawnFloat(t.x, t.y - 68, 'ХРУСТ. РАСКОЛ!', '#6ef6ff', false);
          }
          if (actor.id === 'cryo_colossus' && t.alive && self.getUnitStatus(t, 'freeze')) {
            self.addShield(actor, Math.round(actor.maxHp * 0.08));
            t.tm = Math.max(0, (t.tm || 0) - 12);
            if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
            self.spawnFloat(actor.x, actor.y - 64, 'АБС. НОЛЬ +ЩИТ!', '#4ce8ff', false);
          }
          if (actor.id === 'ash_dragon' && t.alive) {
            var adB = self.getUnitStatus(t, 'burn');
            if (adB) {
              adB.dur = Math.min(4, (adB.dur || 1) + 1);
              if (self.addStylePoints) self.addStylePoints(10, 'ПЕПЕЛЬНЫЙ НАТИСК!', '#ff962e');
              if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
            }
          }
          if (actor.id === 'void_lord' && t.alive && preDebuffs.length >= 2) {
            t.tm = Math.max(0, (t.tm || 0) - 10);
            actor.tm = Math.min(99, (actor.tm || 0) + 10);
            if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
            self.spawnFloat(actor.x, actor.y - 64, 'ЭНТРОПИЯ +10% ХОД!', '#c45cff', false);
          }
          if (actor.id === 'prime_colossus' && (actor.shield || 0) > 0) {
            if ((actor._modPrimeCd || 0) <= 0) {
              actor._modPrimeCd = 2;
              self.forgeCharge = Math.min(self.forgeMax, (self.forgeCharge || 0) + 1);
              self.spawnFloat(actor.x, actor.y - 64, 'МОЛОТ СУДЬИ +ГОРН!', '#ffd84a', false);
              if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
            }
            if (t.isBoss && t.alive && t.omen && self.advanceBossOmen) {
              self.advanceBossOmen(t, t.omen.kind, 1);
            }
          }
          // Relics on-hit hooks
          if (actor.relic === 'phoenix_ember' && dmgInfo.crit) {
            self.addStatus(t, 'burn', 2);
          }
          if (actor.relic === 'berserk_fang' && !self.cfg.noHeal && dmgInfo.dmg > 0) {
            self.healUnit(actor, Math.max(10, Math.round(dmgInfo.dmg * 0.18)));
          }
          if (actor.side === 'hero' && self.riftVampPct > 0 && !self.cfg.noHeal && dmgInfo.dmg > 0) {
            self.healUnit(actor, Math.max(8, Math.round(dmgInfo.dmg * self.riftVampPct)));
          }
          if (actor.relic === 'winter_shard' && self.getUnitStatus(t, 'freeze')) {
            t.tm = Math.max(0, t.tm - 12);
          }
          if (actor.relic === 'vulcan_chain' && t.alive && (self.getUnitStatus(t, 'break') || (sk && sk.stripShield))) {
            self.addStatus(t, 'burn', 2);
            if (!actor._vulcanChainTick) {
              actor._vulcanChainTick = true;
              actor.tm = Math.min(99, actor.tm + 25);
              self.addFury(12);
              self.spawnFloat(actor.x, actor.y - 68, 'ЦЕПЬ ВУЛКАНА +25%!', '#ff7b1c', false);
            }
          }
          if (actor.relic === 'freya_arrow' && dmgInfo.crit && t.alive && (self.getUnitStatus(t, 'freeze') || self.getUnitStatus(t, 'mark'))) {
            if (t.isBoss && !t.broken) self.hitBossBreak(t, 1.0, false);
            self.spawnFloat(t.x, t.y - 66, 'ПРОБОЙ ФРЕЙИ!', '#46ffbe', false);
          }
          // v9.2.0 Order of the Ember: Kill -> +35% TM & -1 CD all skills (max 1x per cast!)
          if (!orderKillFired && self.orderId === 'ember' && wasAlivePreHit && !t.alive && actor.alive) {
            orderKillFired = true;
            actor.tm = Math.min(99, actor.tm + 35);
            for (var oci = 0; oci < actor.cds.length; oci++) {
              if (actor.cds[oci] > 0) actor.cds[oci] = Math.max(0, actor.cds[oci] - 1);
            }
            self.battleStats.orderProcs = (self.battleStats.orderProcs || 0) + 1;
            self.spawnFloat(actor.x, actor.y - 78, 'ЖАР ОРДЕНА: +35% ХОД!', '#ff9c2a', true);
          }
          // v9.4.0 Star Attack Evolutions (4★ Basic Attack Evolution & 5★ Ultimate Awakening!)
          if (actor.alive && actor.side === 'hero' && !starEvoFired) {
            var isBasicEvo = (a.skillIdx === 0);
            var isUltEvo = (a.skillIdx === 4 || Boolean(sk && (sk.timedRing || sk.isUlt || sk.unlockStar >= 3)));
            var otherFoes = self.enemies.filter(function(ee) { return ee.alive && ee !== t; });
            var rndOther = otherFoes.length ? otherFoes[Math.floor(Math.random() * otherFoes.length)] : null;
            if (isBasicEvo && actor.stars >= 4) {
              starEvoFired = true;
              if (actor.id === 'bastion' && rndOther) {
                self.applyDirectDmg(rndOther, Math.max(24, Math.round(actor.atk * 0.55)), '#4ce8ff', '★4 РАСКОЛ!');
                if (rndOther.alive) self.addStatus(rndOther, 'break', 1);
              } else if (actor.id === 'ragnar' && (actor.hp / Math.max(1, actor.maxHp)) < 0.75 && t.alive) {
                var r2d = Math.max(28, Math.round(actor.atk * 0.65));
                self.applyDirectDmg(t, r2d, '#ff5c38', '★4 ВИХРЬ!');
                if (!self.cfg || !self.cfg.noHeal) self.healUnit(actor, Math.max(12, Math.round(r2d * 0.25)));
              } else if (actor.id === 'iskra' && rndOther) {
                self.applyDirectDmg(rndOther, Math.max(26, Math.round(actor.atk * 0.65)), '#6ef6ff', '★4 ЦЕПЬ!');
              } else if (actor.id === 'valkyrie' && t.alive) {
                if (t.shield > 0) t.shield = 0;
                if (t.isBoss) self.applyDirectDmg(t, Math.max(24, Math.round(actor.atk * 0.30)), '#ffe866', '★4 ПРОБОЙ!');
              } else if (actor.id === 'seraphima' && (!self.cfg || !self.cfg.noHeal)) {
                var sLow = self.getLowestAlly();
                if (sLow) self.healUnit(sLow, Math.round(sLow.maxHp * 0.08));
                self.spawnFloat(actor.x, actor.y - 72, '★4 ЛУЧ +ХИЛ', '#7dff8a', false);
              } else if (actor.id === 'alchemist' && rndOther) {
                self.addStatus(rndOther, 'poison', 2);
                self.spawnFloat(rndOther.x, rndOther.y - 62, '★4 ЯД!', '#5cff9d', false);
              } else if (actor.id === 'goblin_pyro') {
                if (rndOther) self.addStatus(rndOther, 'burn', 2);
                self.heat = Math.min(self.heatMax || 100, (self.heat || 0) + 10);
                self.spawnFloat(actor.x, actor.y - 72, '★4 +10 НАКАЛ', '#ff8c24', false);
              } else if (actor.id === 'lord_lava' && t.alive) {
                if (t.shield > 0) t.shield = 0;
                self.addStatus(t, 'burn', 2);
              } else if (actor.id === 'cryo_colossus' && t.alive) {
                t.tm = Math.max(0, (t.tm || 0) - 15);
                self.spawnFloat(t.x, t.y - 62, '★4 -15% ХОД', '#4ce8ff', false);
              } else if (actor.id === 'void_lord' && t.alive) {
                self.addStatus(t, 'mark', 2);
                actor.tm = Math.min(99, (actor.tm || 0) + 12);
                self.spawnFloat(actor.x, actor.y - 72, '★4 +12% ХОД', '#d978ff', false);
              } else if (actor.id === 'ash_dragon') {
                if (rndOther) self.applyDirectDmg(rndOther, Math.max(26, Math.round(actor.atk * 0.60)), '#ff7038', '★4 ПЛАМЯ!');
                self.addFury(8);
              } else if (actor.id === 'prime_colossus' && t.alive) {
                var pcTrue = Math.min(Math.round(actor.atk * 1.4), Math.max(26, Math.round(t.maxHp * 0.06)));
                self.applyDirectDmg(t, pcTrue, '#ffd84a', '★4 ПЕРВОКУЗНЯ!');
              } else if (actor.id === 'vulcan' && rndOther) {
                self.applyDirectDmg(rndOther, Math.max(26, Math.round(actor.atk * 0.60)), '#ff7028', '★4 ЦЕПЬ МАГМЫ!');
                if (rndOther.alive) self.addStatus(rndOther, 'burn', 2);
              } else if (actor.id === 'vector') {
                var lowFoe = self.enemies.filter(function(ee) { return ee.alive; }).sort(function(x, y) { return x.hp - y.hp; })[0];
                if (lowFoe) self.applyDirectDmg(lowFoe, Math.max(26, Math.round(actor.atk * 0.60)), '#b87dff', '★4 ДРОН!');
              } else if (actor.id === 'selena' && t.alive) {
                t.tm = Math.max(0, (t.tm || 0) - 15);
                var slowAlly = self.heroes.filter(function(hh) { return hh.alive; }).sort(function(x, y) { return (x.tm || 0) - (y.tm || 0); })[0];
                if (slowAlly) slowAlly.tm = Math.min(99, (slowAlly.tm || 0) + 15);
                self.spawnFloat(actor.x, actor.y - 72, '★4 ОТЛИВ ХОДА!', '#d682ff', false);
              } else if (actor.id === 'freya' && t.alive) {
                self.applyDirectDmg(t, Math.max(28, Math.round(actor.atk * 0.65)), '#6ef6ff', '★4 2-Я СТРЕЛА!');
                if (t.alive && Math.random() < 0.50) self.addStatus(t, 'freeze', 1);
              } else if (actor.id === 'astral_architect' && t.alive) {
                var aaTrue = Math.min(Math.round(actor.atk * 1.5), Math.max(30, Math.round(t.maxHp * 0.07)));
                self.applyDirectDmg(t, aaTrue, '#c45cff', '★4 ОРБИТ. СРЕЗ!');
                self.addFury(10);
              } else if (actor.id === 'chronos_zero' && t.alive) {
                t.tm = Math.max(0, (t.tm || 0) - 7);
                for (var chk = 0; chk < actor.cds.length; chk++) if (actor.cds[chk] > 0) actor.cds[chk] = Math.max(0, actor.cds[chk] - 1);
                self.spawnFloat(actor.x, actor.y - 76, '★4 СДВИГ СЕКУНД! -1 КД', '#4cf4ff', false);
              } else if (actor.id === 'morra') {
                actor._morraStar4Boost = true;
              } else if (actor.id === 'hephaestion' && t.alive) {
                var heTrue = Math.min(Math.round(actor.atk * 1.6), Math.max(34, Math.round(t.maxHp * 0.08)));
                self.applyDirectDmg(t, heTrue, '#ffae36', '★4 МОЛОТ СПЛАВА!');
                actor._hephStar4Bonus = true;
              }
              self.battleStats.starEvos = (self.battleStats.starEvos || 0) + 1;
            }
            if (isUltEvo && actor.stars >= 5) {
              starEvoFired = true;
              if (actor.id === 'bastion') {
                self.heroes.forEach(function(hh) { if (hh.alive) self.addShield(hh, Math.round(hh.maxHp * 0.12)); });
                self.addFury(15);
                self.spawnFloat(actor.x, actor.y - 84, '★5 ЩИТ ОТРЯДА!', '#4ce8ff', true);
              } else if (actor.id === 'ragnar') {
                if (t.alive && !t.isBoss && (t.hp / Math.max(1, t.maxHp)) < 0.22) self.applyDirectDmg(t, t.hp + 99, '#ff3850', '★5 КАЗНЬ!');
                actor.tm = Math.min(99, (actor.tm || 0) + 40);
                self.spawnFloat(actor.x, actor.y - 84, '★5 +40% ХОД!', '#ff7038', true);
              } else if (actor.id === 'iskra') {
                for (var ik = 0; ik < actor.cds.length; ik++) if (actor.cds[ik] > 0) actor.cds[ik] = Math.max(0, actor.cds[ik] - 1);
                if (t.isBoss && t.alive) self.hitBossBreak(t, 1.0, false);
                self.spawnFloat(actor.x, actor.y - 84, '★5 СВЕРХНОВАЯ!', '#6ef6ff', true);
              } else if (actor.id === 'valkyrie') {
                self.heroes.forEach(function(hh) { if (hh.alive) { hh.tm = Math.min(99, (hh.tm || 0) + 22); self.addStatus(hh, 'atkUp', 1); } });
                self.spawnFloat(actor.x, actor.y - 84, '★5 РАССВЕТ +ХОД!', '#ffe866', true);
              } else if (actor.id === 'seraphima') {
                self.heroes.forEach(function(hh) { if (hh.alive) self.addShield(hh, Math.round(hh.maxHp * 0.14)); });
                self.addFury(18);
                self.spawnFloat(actor.x, actor.y - 84, '★5 ОБЕТ ФЕНИКСА!', '#ffe866', true);
              } else if (actor.id === 'alchemist' && t.alive) {
                var dCnt = (t.statuses || []).filter(function(ss) { return FCL.CONFIG.STATUSES[ss.id] && FCL.CONFIG.STATUSES[ss.id].isDebuff; }).length;
                if (dCnt > 0) self.applyDirectDmg(t, Math.max(32, Math.round(actor.atk * 0.22 * dCnt)), '#5cff9d', '★5 ДЕТОНАЦИЯ!');
              } else if (actor.id === 'goblin_pyro') {
                self.enemies.forEach(function(ee) { if (ee.alive && self.getUnitStatus(ee, 'burn')) self.applyDirectDmg(ee, Math.max(28, Math.round(actor.atk * 0.70)), '#ff8c24', '★5 ПИРО!'); });
              } else if (actor.id === 'lord_lava') {
                if (t.isBoss && t.alive) self.hitBossBreak(t, 1.0, false);
                self.heat = Math.min(self.heatMax || 100, (self.heat || 0) + 25);
                self.spawnFloat(actor.x, actor.y - 84, '★5 ИЗВЕРЖЕНИЕ!', '#ff7038', true);
              } else if (actor.id === 'cryo_colossus') {
                self.addShield(actor, Math.round(actor.maxHp * 0.18));
                if (rndOther) self.addStatus(rndOther, 'freeze', 1);
                self.spawnFloat(actor.x, actor.y - 84, '★5 ВЕЧНАЯ ЗИМА!', '#4ce8ff', true);
              } else if (actor.id === 'void_lord' && t.alive) {
                self.applyDirectDmg(t, Math.max(36, Math.round(actor.atk * 0.60)), '#d978ff', '★5 СИНГУЛЯРНОСТЬ!');
                if (t.isBoss && t.alive) self.hitBossBreak(t, 1.0, false);
              } else if (actor.id === 'ash_dragon') {
                self.enemies.forEach(function(ee) { if (ee.alive) self.addStatus(ee, 'burn', 2); });
                actor.orderCritNext = true;
                self.spawnFloat(actor.x, actor.y - 84, '★5 КАТАКЛИЗМ!', '#ff7038', true);
              } else if (actor.id === 'prime_colossus') {
                if (t.isBoss && t.alive) self.hitBossBreak(t, 1.0, false);
                self.heroes.forEach(function(hh) { if (hh.alive) { self.addShield(hh, Math.round(hh.maxHp * 0.15)); self.addStatus(hh, 'atkUp', 1); } });
                self.spawnFloat(actor.x, actor.y - 84, '★5 СУД ТИТАНОВ!', '#ffd84a', true);
              } else if (actor.id === 'vulcan') {
                self.enemies.forEach(function(ee) { if (ee.alive && self.getUnitStatus(ee, 'burn')) self.applyDirectDmg(ee, Math.max(30, Math.round(actor.atk * 0.65)), '#ff7028', '★5 ВУЛКАН!'); });
                if (t.alive && !t.isBoss) self.addStatus(t, 'stun', 1);
                self.spawnFloat(actor.x, actor.y - 84, '★5 КЛЕЙМО ВУЛКАНА!', '#ff7028', true);
              } else if (actor.id === 'vector') {
                for (var vk = 0; vk < actor.cds.length; vk++) if (actor.cds[vk] > 0) actor.cds[vk] = Math.max(0, actor.cds[vk] - 1);
                self.heroes.forEach(function(hh) { if (hh.alive) hh.tm = Math.min(99, (hh.tm || 0) + 20); });
                self.spawnFloat(actor.x, actor.y - 84, '★5 РЕАКТОР ХРОНО!', '#b87dff', true);
              } else if (actor.id === 'selena') {
                self.heroes.forEach(function(hh) { if (hh.alive) hh.orderCritNext = true; });
                self.addFury(18);
                self.spawnFloat(actor.x, actor.y - 84, '★5 ЗВЁЗДНЫЙ ЗЕНИТ!', '#e08cff', true);
              } else if (actor.id === 'freya') {
                self.enemies.forEach(function(ee) { if (ee.alive && self.getUnitStatus(ee, 'freeze')) self.applyDirectDmg(ee, Math.max(30, Math.round(actor.atk * 0.60)), '#6ef6ff', '★5 ШКВАЛ!'); });
                actor.tm = Math.min(99, (actor.tm || 0) + 50);
                self.spawnFloat(actor.x, actor.y - 84, '★5 +50% ХОД!', '#6ef6ff', true);
              } else if (actor.id === 'astral_architect') {
                if (t.isBoss && t.alive) self.hitBossBreak(t, 1.0, false);
                self.heroes.forEach(function(hh) { if (hh.alive) { hh.tm = Math.min(99, (hh.tm || 0) + 20); self.addStatus(hh, 'atkUp', 1); } });
                self.spawnFloat(actor.x, actor.y - 84, '★5 ПЕРЕКОВКА ЭПОХ!', '#c45cff', true);
              } else if (actor.id === 'chronos_zero') {
                self.enemies.forEach(function(ee) { if (ee.alive) ee.tm = 0; });
                self.timeStopT = Math.max(self.timeStopT || 0, 3.4);
                self.timeStopMax = Math.max(self.timeStopMax || 3.4, self.timeStopT);
                self.heroes.forEach(function(hh) { if (hh.alive) hh.tm = Math.min(99, (hh.tm || 0) + 25); });
                self.addFury(20);
                self.spawnFloat(actor.x, actor.y - 86, '★5 НУЛЕВОЙ ЧАС! +25% ХОД', '#4cf4ff', true);
              } else if (actor.id === 'morra') {
                self.enemies.forEach(function(ee) {
                  if (!ee.alive) return;
                  var eFrac = ee.hp / Math.max(1, ee.maxHp);
                  if (eFrac < 0.28) {
                    if (!ee.isBoss) {
                      self.applyDirectDmg(ee, ee.hp + 99, '#ff284c', '★5 ЖАТВА!');
                    } else {
                      var bExec = Math.min(Math.round(actor.atk * 2.0), Math.max(48, Math.round(ee.maxHp * 0.10)));
                      self.applyDirectDmg(ee, bExec, '#ff284c', '★5 КАЗНЬ БОССА!');
                    }
                  }
                });
                if (!self.cfg || !self.cfg.noHeal) {
                  self.healUnit(actor, Math.round(actor.maxHp * 0.20));
                }
                self.spawnFloat(actor.x, actor.y - 86, '★5 БЕССМЕРТНЫЙ ЖНЕЦ!', '#46ffd2', true);
              } else if (actor.id === 'hephaestion') {
                self.enemies.forEach(function(ee) {
                  if (!ee.alive) return;
                  self.addStatus(ee, 'burn', 2);
                  if (ee.isBoss) self.hitBossBreak(ee, 2.0, false);
                });
                actor._hephStar5Ult = true;
                self.spawnFloat(actor.x, actor.y - 86, '★5 ТИТАН ПЕРВОГОРНА! ×2 ВЫПЛАВКА', '#ffe252', true);
              }
              self.battleStats.starEvos = (self.battleStats.starEvos || 0) + 1;
            }
          }
          // v9.3.0 Forge Cards Combat Procs (Ember Heart / Colossus Hammer / Soul Chalice)
          if (dmgInfo.crit && actor.alive && self.cardsLv && self.cardsLv.card_ember_heart && !actor._cardEmberCritUsed) {
            actor._cardEmberCritUsed = true;
            if (t.alive) self.addStatus(t, 'burn', 2);
            self.addFury(10 + (self.cardsLv.card_ember_heart - 1) * 2);
            self.battleStats.cardProcs = (self.battleStats.cardProcs || 0) + 1;
            self.spawnFloat(actor.x, actor.y - 86, 'СЕРДЦЕ ЖАРА: ОЖОГ!', '#ff7038', false);
          }
          if (t.isBoss && t.alive && (a.skillIdx === 4 || Boolean(sk && (sk.timedRing || sk.isUlt || sk.unlockStar >= 3))) && self.cardsLv && self.cardsLv.card_colossus_hammer) {
            self.hitBossBreak(t, 1.0, false);
            self.battleStats.cardProcs = (self.battleStats.cardProcs || 0) + 1;
          }
          if (wasAlivePreHit && !t.alive && actor.alive && self.cardsLv && self.cardsLv.card_soul_chalice) {
            var lowAlly = self.getLowestAlly();
            if (lowAlly && (!self.cfg || !self.cfg.noHeal)) {
              self.healUnit(lowAlly, Math.round(lowAlly.maxHp * (0.10 + (self.cardsLv.card_soul_chalice - 1) * 0.02)));
            }
            self.addFury(14);
            self.battleStats.cardProcs = (self.battleStats.cardProcs || 0) + 1;
            self.spawnFloat(actor.x, actor.y - 90, 'ГОРНИЛО ДУШ: +ХИЛ!', '#ffd84a', false);
          }
          // v9.2.0 Live Reactive Squad Banter on Kill or Crit
          if (wasAlivePreHit && !t.alive && actor.alive) {
            self.triggerReactiveBanter('kill', actor, t);
          } else if (dmgInfo.crit && actor.alive) {
            self.triggerReactiveBanter('crit', actor, t);
          }
          // Rule-Breaker Relic: Chrono-Gear (Kill -> -2 CD all skills + 65% TM, max 1x per cast!)
          if (!chronoFired && actor.relic === 'chrono_gear' && wasAlivePreHit && !t.alive && actor.alive) {
            chronoFired = true;
            for (var ci = 0; ci < actor.cds.length; ci++) {
              if (actor.cds[ci] > 0) actor.cds[ci] = Math.max(0, actor.cds[ci] - 2);
            }
            actor.tm = Math.min(99, actor.tm + 65);
            self.spawnRing(actor.x, actor.y - 24, '#44ffba', 14, 72);
            self.spawnFloat(actor.x, actor.y - 62, 'ПЕРЕЗАРЯДКА -2 КД!', '#44ffba', true);
          }
          // Rule-Breaker Relic: Plague Prism (Combo or 2+ non-stun debuffs -> Contagion spread + Boss Break!)
          if (actor.relic === 'plague_prism') {
            var postDebuffs = (t.statuses || []).filter(function(s) {
              var sc = FCL.CONFIG.STATUSES[s.id];
              return sc && sc.isDebuff && s.id !== 'stun';
            }).map(function(s) { return s.id; });
            var spreadIds = preDebuffs.slice();
            postDebuffs.forEach(function(id0) { if (spreadIds.indexOf(id0) === -1) spreadIds.push(id0); });
            if ((dmgInfo.combo || spreadIds.length >= 2) && spreadIds.length > 0) {
              var others = self.enemies.filter(function(e) { return e.alive && e !== t; });
              if (others.length) {
                var nb = others[Math.floor(Math.random() * others.length)];
                spreadIds.forEach(function(sid) { self.addStatus(nb, sid, 2); });
                self.spawnBolt(t.x, t.y - 26, nb.x, nb.y - 26, '#c75cff', 4);
                self.spawnRing(nb.x, nb.y - 24, '#c75cff', 12, 58);
                self.spawnFloat(nb.x, nb.y - 62, 'ЗАРАЖЕНИЕ!', '#e699ff', true);
                if (nb.isBoss) self.hitBossBreak(nb, 1.0, false);
                else if (t.isBoss && t.alive) self.hitBossBreak(t, 1.0, false);
              } else if (t.isBoss && t.alive) {
                self.hitBossBreak(t, 1.0, false);
                self.spawnRing(t.x, t.y - 34, '#c75cff', 14, 68);
                self.spawnFloat(t.x, t.y - 72, 'РАЗЛОМ ПРОБОЯ!', '#e699ff', true);
              }
            }
          }
        });
        // v2.0.1 Hero Stance: Iskra 'Грозовой Заряд' (0..3 charges -> 3rd cast fires free Chain Frost-Lightning!)
        if (actor.alive && actor.id === 'iskra' && !a.isFollowUp) {
          actor.iskraCharges = (actor.iskraCharges || 0) + 1;
          if (actor.iskraCharges >= 3) {
            actor.iskraCharges = 0;
            var liveFoI = self.enemies.filter(function(ee) { return ee && ee.alive; });
            var iTgt = liveFoI.find(function(ee) { return !a.target || ee.uid !== a.target.uid; }) || liveFoI[0];
            if (iTgt) {
              var iDmg = Math.max(36, Math.round((actor.atk || 150) * 0.48));
              if (self.spawnBolt) self.spawnBolt(actor.x + 16, actor.y - 40, iTgt.x, iTgt.y - 28, '#5ef2ff', 4);
              self.spawnRing(iTgt.x, iTgt.y - 26, '#5ef2ff', 10, 62);
              self.applyDirectDmg(iTgt, iDmg, '#5ef2ff', 'РАЗРЯД ×3!');
              if (iTgt.alive) self.addStatus(iTgt, 'freeze', 1);
              self.spawnFloat(actor.x, actor.y - 78, 'ГРОЗОВОЙ ЗАРЯД ×3!', '#5ef2ff', true);
            }
          }
        }
        // v16.24 Step 17: Morra Spectral Shadow-Scythe Follow-Up Strike (triggers at HP <= 55% OR on ★4 Basic Attack!)
        if (actor.alive && actor.id === 'morra' && actor.stars >= 2) {
          var mHpR = actor.hp / Math.max(1, actor.maxHp);
          var isStar4Basic = Boolean(actor._morraStar4Boost);
          actor._morraStar4Boost = false;
          if (mHpR <= 0.55 || isStar4Basic) {
            var shTgt = (a.target && a.target.alive)
              ? a.target
              : self.enemies.filter(function(ee) { return ee.alive; }).sort(function(x, y) { return x.hp - y.hp; })[0];
            if (shTgt) {
              var mMult = self.getMorraMult ? self.getMorraMult(actor) : 1.0;
              var shCoef = (isStar4Basic && mHpR <= 0.55) ? 0.85 : 0.75;
              var shDmg = Math.max(36, Math.round(actor.atk * shCoef * mMult));
              if (!self.shadowScytheFx) self.shadowScytheFx = [];
              self.shadowScytheFx.push({ x: shTgt.x, y: shTgt.y - 34, life: 0.44, max: 0.44, rage: mHpR <= 0.35 });
              self.spawnSlash(shTgt.x, shTgt.y - 32, '#46ffd2', 1, 72);
              self.spawnSlash(shTgt.x, shTgt.y - 26, '#ff284c', -1, 68);
              self.spawnRing(shTgt.x, shTgt.y - 26, '#ff284c', 12, 74);
              self.applyDirectDmg(shTgt, shDmg, '#46ffd2', isStar4Basic ? '★4 ТЕНЬ КОСЫ!' : 'ПРИЗРАЧНЫЙ УДАР!');
              if (FCL.AUDIO && FCL.AUDIO.morraSoulSlash) FCL.AUDIO.morraSoulSlash(self.unitPan(shTgt));
              if (self.addStylePoints) self.addStylePoints(9, 'ТЕНЬ КОСЫ!', '#46ffd2');
            }
          }
        }
        // v16.25 Step 18: Hephaestion Living Alloy Stack Gain + In-Battle Resource Smelting!
        if (actor.alive && actor.id === 'hephaestion' && actor.stars >= 2) {
          var isHephUlt = (a.skillIdx === 4 || Boolean(sk && (sk.id === 'he5' || sk.timedRing)));
          var addSt = actor._hephStar4Bonus ? 2 : (isHephUlt ? 2 : 1);
          var isH5 = Boolean(actor._hephStar5Ult || (isHephUlt && actor.stars >= 5));
          actor._hephStar4Bonus = false;
          actor._hephStar5Ult = false;
          if (self.addAlloyStacks) self.addAlloyStacks(actor, addSt, false);
          if (self.smeltHephaestionLoot) self.smeltHephaestionLoot(actor, isHephUlt, isH5);
        }
        if (sk && sk.target === 'all_enemies' && self.bossTotem && self.bossTotem.hp > 0 && self.hitBossTotem) {
          self.hitBossTotem(1, false);
        }
        // Adventure Mutator: Relic Forge 2x charge
        if (sk.spawnOrb && this.orbs.length < 2) {
          this.spawnForgeOrb(Math.random() < 0.5 ? 'flame' : 'storm');
        }
        if (actor.relic === 'eternal_crucible' && !actor.crucibleUsed && (anyCombo || sk.timedRing)) {
          actor.crucibleUsed = true;
          this.heroes.forEach(function(h) { if (h.alive) self.cleanseUnit(h, 1); });
          this.addFury(12);
          var lowH = this.getLowestAlly();
          if (lowH) {
            this.addShield(lowH, Math.round(lowH.maxHp * 0.15 * supMult));
            this.spawnRing(lowH.x, lowH.y - 18, '#ffae36', 12, 62);
          }
          this.spawnFloat(actor.x, actor.y - 58, 'ТИГЕЛЬ! +12% ЯР.', '#ffd84a', true);
          FCL.AUDIO.primeAnvil(this.unitPan(actor));
        }
        if (this.cfg && this.cfg.mutator === 'relic_forge') {
          this.forgeCharge = Math.min(this.forgeMax, this.forgeCharge + 1);
        }
        if (sk.timedRing && actor.side === 'hero' && this.hasRelicSet('set_flame') && !actor._flameSetUltUsed) {
          actor._flameSetUltUsed = true;
          targets.forEach(function(t) { if (t.alive) self.addStatus(t, 'burn', 2); });
          this.spawnFloat(actor.x, actor.y - 74, 'РЕЗОНАНС ПЛАМЕНИ!', '#ff7b24', true);
          FCL.AUDIO.resonance(this.unitPan(actor));
        }
        if (anyCombo) {
          if (this.hasRelicSet('set_void')) {
            this.addFury(Math.round(10 * this.setMult));
            var vb2 = this.enemies.find(function(e) { return e.alive && e.isBoss; });
            if (vb2) this.hitBossBreak(vb2, 1.0, false);
          }
          FCL.AUDIO.combo(this.unitPan(a.target || actor));
          this.hitStop = 0.085;
          this.shake = 15;
          this.flashDim = 0.42;
          this.setCamFocus(a.target ? a.target.x : this.w * 0.65, a.target ? a.target.y - 20 : this.h * 0.5, 1.10);
          this.heroes.forEach(function(h) {
            if (h.alive && h.relic === 'spark_pendulum') {
              h.tm = Math.min(99, h.tm + 15);
            }
          });
        } else if (a.perfect) {
          FCL.AUDIO.crit(this.unitPan(a.target || actor), this.comboChain || 1);
          this.hitStop = 0.065;
          this.shake = 12;
        } else {
          FCL.AUDIO.hit(false, this.unitPan(a.target || actor), this.comboChain || 1);
          this.shake = 7;
        }
      }
    } else {
      // Enemy Turn Resolution
      if (sk.shieldPct) {
        self.addShield(actor, Math.round(actor.maxHp * sk.shieldPct));
        if (sk.selfBuff) this.addStatus(actor, sk.selfBuff, 2);
        this.spawnRing(actor.x, actor.y, '#ff6b80', 14, 62);
        FCL.AUDIO.shield();
      }
      if (sk.mult) {
        var eTargets = sk.aoe
          ? this.heroes.filter(function(h) { return h.alive; })
          : (a.target && a.target.alive ? [a.target] : []);
        var isMultiParry = Boolean(a.parried && eTargets.length > 1);
        eTargets.forEach(function(h, tIdx) {
          var dInfo = self.calcDamage(actor, h, sk.mult, sk, false);
          var isBossSpec = Boolean(actor.isBoss && !actor.isDummy && !self.isDummy && (a.skillIdx > 0 || sk.isCataclysm) && !(self.cfg && self.cfg.isPrologue));
          var hasPactParryDmg = Boolean(self.activePactSeals && self.activePactSeals.indexOf('pact_parry') !== -1);
          var rawEnemyDmg = dInfo.dmg;
          if (!a.parried && isBossSpec) {
            // Stage 5.2: Unparried Boss Ultimate / Cataclysm punishes careless AUTO with heavy damage!
            rawEnemyDmg = Math.round(rawEnemyDmg * (hasPactParryDmg ? 2.10 : 1.78));
          }
          var finalDmg = a.parried ? Math.max(8, Math.round(dInfo.dmg * 0.25)) : rawEnemyDmg;
          if (self.cfg && self.cfg.isPrologue && !a.parried) {
            finalDmg = Math.min(finalDmg, Math.round(h.maxHp * 0.28));
          }
          // v2.0.1 Hero Stance: Bastion 'Железная Стена' intercepts 25% of single-target damage to wounded allies while shielded!
          if (!sk.aoe && h.id !== 'bastion' && (h.hp / Math.max(1, h.maxHp)) < 0.78 && finalDmg > 20) {
            var bastWall = self.heroes.find(function(bh) { return bh.alive && bh.id === 'bastion' && (bh.shield || 0) > 0; });
            if (bastWall) {
              var interAmt = Math.min(bastWall.shield, Math.max(12, Math.round(finalDmg * 0.25)));
              if (interAmt > 0) {
                bastWall.shield -= interAmt;
                bastWall.shieldRipple = 0.85;
                finalDmg = Math.max(1, finalDmg - interAmt);
                self.spawnRing(bastWall.x + 12, bastWall.y - 34, '#6cf2ff', 10, 52);
                self.spawnFloat(bastWall.x + 8, bastWall.y - 72, 'ЖЕЛЕЗНАЯ СТЕНА -' + interAmt, '#6cf2ff', false);
              }
            }
          }
          if (!a.parried && sk.stripHeroShield && (h.shield || 0) > 0) {
            var stripAmt = Math.max(1, Math.round(h.shield * sk.stripHeroShield));
            h.shield = Math.max(0, h.shield - stripAmt);
            self.spawnFloat(h.x, h.y - 68, 'СРЫВ ЩИТА -' + stripAmt, '#c45cff', false);
          }
          var preShield = h.shield || 0;
          var preHeroHp = h.hp;
          var isHighMyth = Boolean(self.cfg && self.cfg.towerFloor >= 21);
          var hasPactPierce = Boolean(self.activePactSeals && self.activePactSeals.indexOf('pact_pierce') !== -1);
          var primeNoP = Boolean(actor.isBoss && self.isBossPartBroken && self.isBossPartBroken(actor, 'no_pierce'));
          var basePierce = (!primeNoP && actor.isBoss && !actor.isDummy && !self.isDummy && (a.skillIdx > 0 || sk.isCataclysm) && !a.parried) ? (isHighMyth ? 0.65 : 0.55) : (isHighMyth ? 0.25 : 0);
          if (hasPactPierce && !a.parried) basePierce = Math.min(0.75, basePierce + 0.35);
          var lvPierce = (!a.parried && dInfo && dInfo.lvPierce) ? dInfo.lvPierce : 0;
          var piercePct = a.parried ? 0 : Math.max(lvPierce, (sk.shieldPierce) ? Math.max(basePierce, sk.shieldPierce) : basePierce);
          var dmgTag = a.parried ? (isMultiParry ? '' : 'БЛОК!') : ((!a.parried && isBossSpec && hasPactParryDmg) ? 'ПРОБИТ!' : (dInfo.crit ? 'КРИТ!' : ''));
          self._floatStaggerY = isMultiParry ? (tIdx * 16 - 24) : (eTargets.length > 1 ? (tIdx * 14 - 18) : 0);
          self.applyDirectDmg(h, finalDmg, a.parried ? '#24d8ff' : '#ff4f62', dmgTag, piercePct);
          self._floatStaggerY = 0;
          if (!a.parried && (preHeroHp - h.hp) >= Math.round(h.maxHp * 0.12) && self.dropStyleRank) {
            self.dropStyleRank('УДАР ПО СТРОЮ');
          }
          self.addFury(8);
          if (h.alive && actor.alive && self.cardsLv && self.cardsLv.card_cryo_anvil && (h.cls === 'steel' || h.cls === 'might')) {
            var caLv = self.cardsLv.card_cryo_anvil;
            var caDmg = Math.max(24, Math.round(h.atk * (0.40 + (caLv - 1) * 0.08)));
            self.applyDirectDmg(actor, caDmg, '#4ce8ff', 'ЛЕДЯНАЯ НАКОВАЛЬНЯ!');
            self.battleStats.cardProcs = (self.battleStats.cardProcs || 0) + 1;
          }
          if (h.relic === 'bastion_mirror' && preShield > 0 && actor.alive) {
            var refl = Math.max(18, Math.round(Math.min(preShield, finalDmg) * 0.25));
            self.applyDirectDmg(actor, refl, '#24d8ff', 'ОТРАЖЕНИЕ!');
          }
          if (h.id === 'bastion' && preShield > 0 && h.alive && actor.alive) {
            if (self.addStylePoints) self.addStylePoints(12, 'РЕЗОНАНС ОПЛОТА!', '#4ce8ff');
            if (actor.isBoss && !actor.broken && !actor._bastResBrokenThisTurn) { actor._bastResBrokenThisTurn = true; self.hitBossBreak(actor, 1.0, false); }
            if (self.battleStats) self.battleStats.moduleProcs = (self.battleStats.moduleProcs || 0) + 1;
            self.spawnRing(h.x, h.y - 24, '#4ce8ff', 10, 62);
            self.spawnFloat(h.x, h.y - 62, 'РЕЗОНАНС +12!', '#4ce8ff', false);
          }
          if (a.parried && h === a.target && h.alive && actor.alive) {
            var isPrCtr = Boolean(self.cfg && self.cfg.isPrologue);
            var cntDmg = Math.max(isPrCtr ? 140 : 65, Math.round(h.atk * (isPrCtr ? 2.10 : 1.55)));
            self.spawnSlash(actor.x, actor.y - 28, '#4ce8ff', 1, isPrCtr ? 78 : 64, true);
            self.applyDirectDmg(actor, cntDmg, '#4ce8ff', isPrCtr ? 'КОНТРУДАР ГОРНА!' : 'КОНТРУДАР!');
            self.hitBossBreak(actor, isPrCtr ? 1.5 : 1.0, actor.id === 'boss_prime' || actor.id === 'boss_astral');
          }
          if (!a.parried && isBossSpec && h.alive) {
            self.addStatus(h, 'healCut', 2);
          }
          if (!a.parried && sk.apply && Math.random() < sk.apply.chance) {
            self.addStatus(h, sk.apply.id, sk.apply.dur);
          }
          if (!a.parried && sk.apply2 && h.alive && Math.random() < sk.apply2.chance) {
            self.addStatus(h, sk.apply2.id, sk.apply2.dur);
          }
          if (!a.parried && sk.tmDrain && h.alive) {
            h.tm = Math.max(0, (h.tm || 0) - Math.round(sk.tmDrain * 100));
            self.spawnFloat(h.x, h.y - 58, '-' + Math.round(sk.tmDrain * 100) + '% ХОД', '#5ceeff', false);
          }
          // Lord Lava counter-burn passive
          if (h.id === 'lord_lava' && h.stars >= 2 && Math.random() < 0.50) {
            self.addStatus(actor, 'burn', 2);
          }
        });
        if (sk.spawnOrb && this.orbs.length < 2) {
          var orbKind = (actor.id === 'boss_prime') ? 'solar' : ((actor.id === 'boss_astral') ? 'void' : (actor.id === 'boss_lava' ? 'flame' : (Math.random() < 0.5 ? 'flame' : 'storm')));
          this.spawnForgeOrb(orbKind);
        }
        // Stage 6.4: Phase 2 Boss Signature VFX & Post-Impact Self Effects (cancelled if player parried!)
        if (sk.p2Fx && actor.alive) {
          if (!a.parried && sk.selfHealPct) {
            var sHeal = Math.max(120, Math.round(actor.maxHp * sk.selfHealPct));
            actor.hp = Math.min(actor.maxHp, actor.hp + sHeal);
            if (actor.hpGhost !== undefined && actor.hpGhost < actor.hp) actor.hpGhost = actor.hp;
            this.spawnFloat(actor.x, actor.y - 78, 'ПОГЛОЩЕНИЕ +' + sHeal, '#c45cff', true);
          }
          if (!a.parried && sk.selfTmBoost) {
            actor.tm = Math.min(92, (actor.tm || 0) + Math.round(sk.selfTmBoost * 100));
            this.spawnFloat(actor.x, actor.y - 78, '+' + Math.round(sk.selfTmBoost * 100) + '% ХОД', '#d678ff', false);
          }
          var fxX = this.w * 0.34, fxY = this.h * 0.62;
          if (this.spawnAnimBurst) {
            var p2BurstMap = {
              lava_eruption:   'anim_forge_fire',
              cryo_shatter:    'anim_aura_freeze',
              dragon_dive:     'anim_boss_rage_burst',
              void_siphon:     'anim_void_portal',
              prime_edict:     'anim_shockwave_ring',
              astral_collapse: 'anim_sky_thunder'
            };
            var bAsset = p2BurstMap[sk.p2Fx];
            if (bAsset) this.spawnAnimBurst(bAsset, fxX, fxY - 24, 260, 0.72, 0, 0.96);
          }
          if (sk.p2Fx === 'astral_collapse' && FCL.AUDIO && FCL.AUDIO.astralPulse) FCL.AUDIO.astralPulse(this.unitPan(actor));
          else if (sk.p2Fx === 'cryo_shatter' && FCL.AUDIO && FCL.AUDIO.iceShatterPillar) FCL.AUDIO.iceShatterPillar(this.unitPan(actor));
          else if (sk.p2Fx === 'void_siphon' && FCL.AUDIO && FCL.AUDIO.orbitalRift) FCL.AUDIO.orbitalRift(this.unitPan(actor));
          this.spawnComicWord(actor.x, actor.y - 84, sk.name.toUpperCase() + '!', '#ff364a');
          this.shake = Math.max(this.shake || 0, a.parried ? 8 : 14);
        }
        // v16.10 Signature Boss HUD Attacks: Cryo Colossus freezes a skill button; Astral Architect glitches Turn Queue!
        if (actor.id === 'boss_cryo' && (a.skillIdx > 0 || sk.aoe) && !a.parried && !(this.isBossPartBroken && this.isBossPartBroken(actor, 'no_freeze_slot'))) {
          var frzSlot = 2;
          var liveH = this.heroes.find(function(hh) { return hh.alive; });
          if (liveH && liveH.skills) {
            var pref = [3, 2, 1];
            for (var pi = 0; pi < pref.length; pi++) {
              var psk = liveH.skills[pref[pi]];
              if (psk && !psk.passive && !(psk.unlockStar && liveH.stars < psk.unlockStar)) { frzSlot = pref[pi]; break; }
            }
          }
          this.frozenSkillSlot = { idx: frzSlot, taps: 2 };
          this.spawnComicWord(this.w * 0.48, this.h * 0.34, 'ЛЕДЯНОЙ ЗАМОК • ТАП ×2!', '#66f2ff');
          if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('parry', 0.58, 0.72);
        }
        if (actor.id === 'boss_lava' && (a.skillIdx > 0 || sk.aoe) && !a.parried && !(this.isBossPartBroken && this.isBossPartBroken(actor, 'no_burn_slot'))) {
          this.burningSkillSlot = { idx: 1 };
          this.spawnComicWord(this.w * 0.48, this.h * 0.34, 'ОЖОГ КНОПКИ • +35% / -8% HP!', '#ff7b1c');
        }
        if (actor.id === 'boss_dragon' && (a.skillIdx > 0 || sk.aoe) && !a.parried && !(this.isBossPartBroken && this.isBossPartBroken(actor, 'no_dragon_gust'))) {
          this.dragonGustT = 4.2;
          this.dragonCounterSlot = { idx: Math.random() < 0.5 ? 0 : 2 };
          this.spawnComicWord(this.w * 0.50, this.h * 0.32, 'ПОРЫВ ПЕПЛА • ОКНО КОНТРА!', '#ffae24');
          if (FCL.AUDIO && FCL.AUDIO.whoosh) FCL.AUDIO.whoosh();
        }
        if (actor.id === 'boss_void' && (a.skillIdx > 0 || sk.aoe) && !(this.isBossPartBroken && this.isBossPartBroken(actor, 'no_void_shroud'))) {
          this.voidShroudT = 6.0;
          this.spawnComicWord(this.w * 0.54, this.h * 0.30, 'ПЕЛЕНА ПУСТОТЫ!', '#b84dff');
        }
        if (actor.id === 'boss_prime' && (a.skillIdx > 0 || sk.aoe)) {
          this.primeOverloadT = 8.0;
          this.heat = this.heatMax || 100;
          this.spawnComicWord(this.w * 0.52, this.h * 0.30, 'ПЕРЕГРУЗКА ГОРНА • ЖМИ ЗАКАЛКУ!', '#ffe466');
          if (FCL.AUDIO && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0);
        }
        if (actor.id === 'boss_astral' && (a.skillIdx > 0 || sk.aoe) && !(this.isBossPartBroken && this.isBossPartBroken(actor, 'no_glitch'))) {
          this.astralGlitchT = 2.6;
          this.spawnComicWord(this.w * 0.52, this.h * 0.30, 'СБОЙ ХРОНОЛОГИИ!', '#d678ff');
        }
        if (actor.id === 'boss_prime' || actor.id === 'boss_astral') FCL.AUDIO.primeAnvil(this.unitPan(actor));
        else FCL.AUDIO.hit();
        this.shake = actor.id === 'boss_prime' ? 11 : 8;
      }
    }
    this.syncHud();
  },

  // v16.25 Step 18: Hephaestion 'Живой Сплав' — Stack Growth (0..10 -> +80% ATK, +60% DEF, Physical Scale 1.09x->1.36x) & In-Battle Smelting!
  getHephaestionAlloy(u) {
    if (!u || u.id !== 'hephaestion' || (u.stars || 0) < 2) return 0;
    return Math.max(0, Math.min(10, u.alloyStacks || 0));
  },

  addAlloyStacks(u, delta, silent) {
    if (!u || u.id !== 'hephaestion' || !u.alive || (u.stars || 0) < 2) return 0;
    var prev = u.alloyStacks || 0;
    var next = Math.max(0, Math.min(10, prev + (delta || 1)));
    u.alloyStacks = next;
    if (next > prev && !silent) {
      this.spawnRing(u.x, u.y - 24, next >= 7 ? '#ffe252' : '#ff7b1c', 14, 72 + next * 3);
      this.spawnParticles(u.x, u.y - 28, '#ffae36', 10);
      this.spawnFloat(u.x, u.y - 76, 'СПЛАВ ×' + next + '!', next >= 7 ? '#fff08a' : '#ff9836', next >= 7);
    }
    return next;
  },

  smeltHephaestionLoot(actor, isUlt, isStar5) {
    if (!actor || actor.id !== 'hephaestion' || !actor.alive || (actor.stars || 0) < 2) return 0;
    if (this.isDummy || (this.cfg && this.cfg.mode === 'dummy')) return 0;
    if (!this.battleStats) return 0;
    var stacks = this.getHephaestionAlloy(actor);
    var curGold = this.battleStats.smeltedGold || 0;
    var hasCoreSig = (actor.relic === 'hephaestion_core');
    var capGold = hasCoreSig ? 820 : 650;
    var rawGold = isUlt ? (65 + stacks * 12) : (12 + stacks * 3);
    if (isUlt && isStar5) rawGold *= 2;
    if (hasCoreSig) rawGold *= 1.30;
    var addG = Math.max(0, Math.min(capGold - curGold, Math.round(rawGold)));
    if (addG > 0) {
      this.battleStats.smeltedGold = curGold + addG;
      this.spawnParticles(actor.x, actor.y - 36, '#ffe252', isUlt ? 22 : 10);
      this.spawnFloat(actor.x + 12, actor.y - 92, 'ВЫПЛАВКА +' + addG + ' ЗОЛ.', '#ffe468', isUlt);
      if (FCL.AUDIO && FCL.AUDIO.hephaestionSmelt) FCL.AUDIO.hephaestionSmelt(this.unitPan(actor), isUlt);
      if (isUlt && this.addStylePoints) this.addStylePoints(10, 'ВЫПЛАВКА ГОРНА!', '#ffe252');
    }
    if (isUlt) {
      if (!this.battleStats.smeltedMats || typeof this.battleStats.smeltedMats !== 'object') this.battleStats.smeltedMats = {};
      var totM = 0;
      Object.keys(this.battleStats.smeltedMats).forEach(function(mk) { totM += (this.battleStats.smeltedMats[mk] || 0); }.bind(this));
      var matAmt = isStar5 ? 2 : 1;
      var allowM = Math.max(0, Math.min(3 - totM, matAmt));
      if (allowM > 0) {
        var matKey = (stacks >= 8) ? 'core' : (Math.random() < 0.55 ? 'ingot' : 'ember');
        this.battleStats.smeltedMats[matKey] = (this.battleStats.smeltedMats[matKey] || 0) + allowM;
        var mLbl = matKey === 'core' ? 'ЯДРО' : (matKey === 'ember' ? 'УГОЛЬ' : 'СЛИТОК');
        this.spawnFloat(actor.x - 10, actor.y - 108, '+' + allowM + ' ' + mLbl + '!', '#ffae36', true);
      }
    }
    return addG;
  },

  // v16.24 Step 17: Morra Passive 'Цена Бессмертия' — smooth 1.00x (100% HP) -> 2.40x (<=25% HP) damage multiplier!
  getMorraMult(u) {
    if (!u || u.id !== 'morra' || (u.stars || 0) < 2) return 1.0;
    var hpR = Math.max(0.25, Math.min(1.0, (u.hp || 0) / Math.max(1, u.maxHp || 1)));
    var maxAdd = (u.relic === 'morra_lantern') ? 1.75 : 1.40;
    return Math.round((1.0 + ((1.0 - hpR) / 0.75) * maxAdd) * 100) / 100;
  },

  // v19.5.1 Balance: True RPG Level-Gap Pressure (Lv.2-3 heroes cannot brute-force Lv.8+ foes; exempts Prologue/Dummy/Raid!)
  getLevelGapMod(attacker, defender) {
    if (!attacker || !defender) return { dmgMult: 1.0, pierce: 0, gap: 0 };
    if (this.isDummy || this.isRaid || (this.cfg && this.cfg.isPrologue)) return { dmgMult: 1.0, pierce: 0, gap: 0 };
    var aLv = Math.max(1, attacker.lv || 1);
    var dLv = Math.max(1, defender.lv || 1);
    if (attacker.side === 'hero' && defender.side === 'enemy') {
      var gapH = dLv - aLv;
      if (gapH <= 1) return { dmgMult: 1.0, pierce: 0, gap: gapH };
      if (gapH === 2) return { dmgMult: 0.86, pierce: 0, gap: gapH };
      if (gapH === 3) return { dmgMult: 0.72, pierce: 0, gap: gapH };
      if (gapH === 4) return { dmgMult: 0.56, pierce: 0, gap: gapH };
      return { dmgMult: Math.max(0.22, 0.38 - (gapH - 5) * 0.06), pierce: 0, gap: gapH };
    }
    if (attacker.side === 'enemy' && defender.side === 'hero') {
      var gapE = aLv - dLv;
      if (gapE <= 1) return { dmgMult: 1.0, pierce: 0, gap: gapE };
      if (gapE === 2) return { dmgMult: 1.16, pierce: 0, gap: gapE };
      if (gapE === 3) return { dmgMult: 1.36, pierce: 0.10, gap: gapE };
      if (gapE === 4) return { dmgMult: 1.60, pierce: 0.22, gap: gapE };
      return {
        dmgMult: Math.min(2.60, 1.95 + (gapE - 5) * 0.22),
        pierce: Math.min(0.50, 0.35 + (gapE - 5) * 0.05),
        gap: gapE
      };
    }
    return { dmgMult: 1.0, pierce: 0, gap: 0 };
  },

  calcDamage(attacker, defender, mult, sk, perfect) {
    var atk = attacker.atk;
    if (this.getUnitStatus(attacker, 'atkUp')) atk *= 1.30;
    if (this.getUnitStatus(attacker, 'poison')) atk *= 0.85;
    if (this.getUnitStatus(attacker, 'weak')) atk *= 0.75;
    if (attacker.side === 'hero' && this.forgeFlameBuff) atk *= 1.40;
    if (attacker.id === 'vulcan' && (this.heat || 0) >= 60) atk *= 1.16;
    if (attacker.isBoss && this.bossTotem && this.bossTotem.hp > 0 && this.bossTotem.kind === 'atk') atk *= 1.35;
    if (attacker.side === 'hero' && this.comboChain >= 2) atk *= (1 + Math.min(4, this.comboChain - 1) * 0.06);
    if (attacker.side === 'hero' && attacker.id === 'alchemist' && attacker.stars >= 2) {
      var debCnt = defender.statuses.filter(function(s) { return FCL.CONFIG.STATUSES[s.id] && FCL.CONFIG.STATUSES[s.id].isDebuff; }).length;
      atk *= (1 + debCnt * 0.12);
    }
    if (attacker.side === 'hero' && attacker.id === 'goblin_pyro' && attacker.stars >= 2) {
      var burnCnt = this.enemies.filter(function(e) { return e.alive && e.statuses.some(function(s) { return s.id === 'burn'; }); }).length;
      atk *= (1 + burnCnt * 0.10);
    }
    if (attacker.side === 'hero' && defender.isBoss && this.heroes.some(function(h) { return h.alive && h.id === 'void_lord' && h.stars >= 2; })) {
      atk *= 1.15;
    }
    if (attacker.side === 'hero' && attacker.id === 'vulcan' && attacker.stars >= 2 && (this.getUnitStatus(defender, 'break') || (defender.shield || 0) > 0)) {
      atk *= 1.14;
    }
    if (attacker.side === 'hero' && attacker.relic === 'berserk_fang' && (attacker.hp / attacker.maxHp) < 0.55) {
      atk *= 1.18;
    }
    if (attacker.side === 'hero' && attacker.relic === 'hephaestion_core') {
      atk *= 1.14;
    }
    if (attacker.side === 'hero' && attacker.id === 'morra' && attacker.stars >= 2) {
      atk *= this.getMorraMult(attacker);
    }
    if (attacker.side === 'hero' && attacker.id === 'hephaestion' && attacker.stars >= 2) {
      var hStAtk = this.getHephaestionAlloy(attacker);
      if (hStAtk > 0) atk *= (1 + hStAtk * 0.08);
    }
    if (attacker.side === 'hero' && this.cardsLv && this.cardsLv.card_void_crystal && (attacker.cls === 'spirit' || attacker.cls === 'agility')) {
      var hasDeb = (defender.statuses || []).some(function(s) { return FCL.CONFIG.STATUSES[s.id] && FCL.CONFIG.STATUSES[s.id].isDebuff; });
      if (hasDeb) atk *= (1.14 + (this.cardsLv.card_void_crystal - 1) * 0.03);
      if ((defender.shield || 0) > 0) atk *= 1.20;
    }

    var def = sk.ignoreDef ? 0 : defender.def;
    if (attacker.id === 'freya' && this.getUnitStatus(defender, 'freeze')) def = Math.round(def * 0.55);
    if (attacker.side === 'hero' && this.cardsLv && this.cardsLv.card_ether_blade) {
      var ign = Math.min(0.40, 0.18 + (this.cardsLv.card_ether_blade - 1) * 0.03);
      def *= (1 - ign);
    }
    if (attacker.side === 'enemy' && defender.side === 'hero' && this.cfg && this.cfg.towerFloor >= 21) {
      def *= (this.cfg.towerFloor >= 26 ? 0.55 : 0.75);
    }
    if (this.getUnitStatus(defender, 'break')) def *= 0.50;
    var stPerkD = (attacker.side === 'hero' && FCL.STATE && FCL.STATE.getStoryChoicePerk) ? FCL.STATE.getStoryChoicePerk() : null;
    if (stPerkD && stPerkD.defIgn > 0) def *= (1 - stPerkD.defIgn);
    if (attacker.side === 'hero' && this.bannerId === 'tr_nuke' && this.comboChain >= 3) def *= 0.88;
    if (defender.side === 'enemy' && this.hasRelicSet('set_flame') && this.getUnitStatus(defender, 'burn')) def *= 0.85;
    if (this.getUnitStatus(defender, 'defUp')) def *= 1.35;
    if (defender.side === 'hero' && defender.id === 'bastion' && defender.stars >= 2) def *= 1.15;
    if (defender.side === 'hero' && defender.id === 'hephaestion' && defender.stars >= 2) { var hStDef = this.getHephaestionAlloy(defender); if (hStDef > 0) def *= (1 + hStDef * 0.06); }
    if (defender.side === 'hero' && this.cardsLv && this.cardsLv.card_cryo_anvil && (defender.cls === 'steel' || defender.cls === 'might')) {
      def *= (1.10 + (this.cardsLv.card_cryo_anvil - 1) * 0.02);
    }

    var mitigation = 140 / (140 + Math.max(0, def));
    var clsMult = this.getClassMult(attacker.cls, defender.cls);
    var dmg = atk * mult * mitigation * clsMult;
    var rawBaseDmg = dmg;
    if (attacker.side === 'hero' && defender.isBoss && this.cardsLv && this.cardsLv.card_colossus_hammer) {
      dmg *= (1.12 + (this.cardsLv.card_colossus_hammer - 1) * 0.03);
    }
    if (attacker.side === 'enemy' && defender.side === 'hero' && this.cardsLv && this.cardsLv.card_aegis_shield && (this.waveHeroTurns || 0) <= 2) {
      var dr = Math.min(0.28, 0.16 + (this.cardsLv.card_aegis_shield - 1) * 0.02);
      dmg *= (1 - dr);
    }

    if (this.getUnitStatus(defender, 'break')) dmg *= 1.28;
    if (defender.isBoss && (defender.omenBrokenBonusTurns || 0) > 0) {
      dmg *= 1.60;
    }
    if (defender.broken) {
      dmg *= (this.cfg && this.cfg.mutator === 'tower_break' ? 1.85 : 1.50);
      if (attacker.side === 'hero' && defender.isBoss && this.bannerId === 'tr_raid') dmg *= 1.12;
      if (stPerkD && stPerkD.brokenDmgMult > 1) dmg *= stPerkD.brokenDmgMult;
    }
    else if (this.cfg && this.cfg.mutator === 'tower_break' && this.getUnitStatus(defender, 'stun')) dmg *= 1.35;
    if (this.getUnitStatus(defender, 'defUp')) dmg *= 0.78;
    if (defender && defender.isBoss && defender.partVuln > 0) dmg *= (1 + defender.partVuln);
    if (attacker && attacker.isBoss && sk && sk.aoe && this.isBossPartBroken) {
      if (this.isBossPartBroken(attacker, 'no_burn_slot')) dmg *= 0.78;
      if (this.isBossPartBroken(attacker, 'weak_breath')) dmg *= 0.75;
    }

    // Synergy: Fire Front (+15% vs Burning)
    if (attacker.side === 'hero' && this.riftBreakBonus > 0 && defender && defender.isBoss && defender.broken) {
      dmg *= 1.25;
    }
    if (attacker.side === 'hero' && this.cfg && this.cfg.dailyOrderId === 'day_titan_hunt' && defender && defender.isBoss && defender.broken) {
      dmg *= 1.25;
    }
    if (this.cfg && this.cfg.dailyOrderId === 'day_glass_forge') {
      dmg *= 1.30;
    }
        if (attacker.side === 'hero' && this.hasSynergy('fire_front') && this.getUnitStatus(defender, 'burn')) {
      dmg *= 1.15;
    }
    if (attacker.side === 'hero' && this.hasSynergy('blood_ash') && (attacker.hp / Math.max(1, attacker.maxHp)) < 0.65 && this.getUnitStatus(defender, 'burn')) {
      dmg *= 1.20;
    }
    if (attacker.id === 'void_lord' && defender && defender.statuses && defender.statuses.filter(function(s){ var sc=FCL.CONFIG.STATUSES[s.id]; return sc && sc.isDebuff; }).length >= 2) {
      dmg *= 1.14;
    }
    if (attacker.side === 'hero' && this.riftBurnWorld && this.getUnitStatus(defender, 'burn')) {
      dmg *= 1.70;
    }
    if (attacker.side === 'hero' && this.anim && this.anim.burnRiskBoost) {
      dmg *= 1.35;
    }
    if (attacker.side === 'hero' && this.anim && this.anim.dragonCounterBoost) {
      dmg *= 1.30;
    }
    if (attacker.side === 'hero' && this.hasSynergy('frost_eclipse') && (this.getUnitStatus(defender, 'freeze') || this.getUnitStatus(defender, 'mark'))) {
      dmg *= 1.16;
    }
    // Relic: Colossus Seal (+20% Ultimate dmg)
    if (attacker.side === 'hero' && attacker.relic === 'colossus_seal' && sk.timedRing) {
      dmg *= 1.20;
    }
    if (attacker.side === 'hero' && sk.timedRing && this.hasRelicSet('set_flame') && !attacker._flameSetUltUsed) {
      dmg *= (1 + 0.25 * this.setMult);
    }
    // Relic: Titan Shield (-12% incoming dmg)
    if (defender.side === 'hero' && defender.relic === 'titan_shield') {
      dmg *= 0.88;
    }

    // Combo Detonation!
    var combo = false;
    if (sk.comboDetonate && this.getUnitStatus(defender, sk.comboDetonate)) {
      combo = true;
      var cMult = (this.cfg.comboBoost || sk.comboMult || 1.55);
      if (attacker.side === 'hero' && this.hasSynergy('combo_storm')) cMult += 0.12;
      dmg *= cMult;
    }

    if (attacker.side === 'hero' && defender && (defender.hp / Math.max(1, defender.maxHp)) <= 0.45) {
      if (sk && sk.executeBonus) dmg *= 1.25;
      if (attacker.relic === 'dragon_heart') dmg *= 1.22;
    }

    // Crit roll (boosted by Squad Luck!)
    var luckCrit = (attacker.side === 'hero' && this.luckRates) ? (this.luckRates.critBonus || 0) : 0;
    var critChance = (attacker.crit || 12) + luckCrit + (attacker.relic === 'dragon_heart' ? 14 : 0) + ((this.cfg && this.cfg.dailyOrderId === 'day_glass_forge') ? 20 : 0);
    if (this.getUnitStatus(defender, 'mark')) critChance += 25;
    if (attacker.side === 'hero' && attacker.id === 'freya' && attacker.stars >= 2 && this.getUnitStatus(defender, 'freeze')) critChance += 18;
    if (attacker.side === 'hero' && attacker.id === 'valkyrie' && attacker.stars >= 2 && (this.waveHeroTurns || 0) <= 4) critChance += 12;
    if (attacker.side === 'hero' && defender && defender.isBoss && this.heroes.some(function(h) { return h.alive && h.id === 'void_lord' && h.stars >= 2; })) critChance += 15;
    if (attacker.side === 'hero' && this.hasSynergy('blood_ash') && (attacker.hp / Math.max(1, attacker.maxHp)) < 0.65) critChance += 18;
    if (perfect) critChance += 50;
    if (attacker.side === 'hero' && this.anim && this.anim.actor === attacker) {
      if (this.anim.boostLv === 2) critChance += 20;
      else if (this.anim.boostLv >= 3) critChance = 100;
    }
    if (combo && sk.id === 'r2') critChance = 100;
    if (attacker.side === 'hero' && this.bannerId === 'tr_arena' && !this.bannerFirstHitUsed) { critChance = 100; this.bannerFirstHitUsed = true; }
    if (attacker.side === 'hero' && attacker.orderCritNext) { critChance = 100; attacker.orderCritNext = false; }
    if (attacker.side === 'hero' && attacker.id === 'morra' && attacker.stars >= 5 && sk && (sk.id === 'mo5' || sk.timedRing)) { critChance = 100; }
    var isCrit = (Math.random() * 100) < critChance;
    if (isCrit) {
      var cm = attacker.relic === 'phoenix_ember' ? 1.63 : (attacker.relic === 'prime_brand' ? 1.68 : 1.48);
      if (attacker.side === 'hero' && this.cardsLv && this.cardsLv.card_ether_blade) {
        cm += 0.10 + (this.cardsLv.card_ether_blade - 1) * 0.02;
      }
      if (attacker.side === 'hero' && this.collMastery && this.collMastery.has12) cm += 0.10;
      if (attacker.side === 'hero' && attacker.id === 'ash_dragon' && attacker.stars >= 2) cm += 0.20;
      if (attacker.side === 'hero' && this.hasSynergy('ash_wings')) cm += 0.18;
      if (attacker.side === 'hero' && this.hasSynergy('vanguard_forge')) cm += 0.15;
      if (attacker.side === 'hero' && this.hasSynergy('pantheon_forge')) cm += 0.12;
      if (attacker.side === 'hero' && attacker.relic === 'freya_arrow' && (this.getUnitStatus(defender, 'freeze') || this.getUnitStatus(defender, 'mark'))) cm += 0.28;
      if (attacker.side === 'hero' && this.cfg && this.cfg.mutator === 'tower_overheat') cm += 0.20;
      if (attacker.side === 'hero' && this.riftCritDmgBonus) cm += this.riftCritDmgBonus;
      if (attacker.side === 'hero' && attacker.relic === 'morra_lantern') cm += 0.15;
      dmg *= cm;
      if (attacker.side === 'hero' && this.collMastery && this.collMastery.has36) this.addFury(4);
      if (attacker.side === 'hero' && this.hasSynergy('frost_eclipse')) this.addFury(8);
    }
    if (this.isRaid && attacker.side === 'hero' && this.raidPhase > 1) {
      dmg *= (1 + Math.min(8, this.raidPhase - 1) * 0.18);
    }
    if (perfect) dmg *= 1.25;

    if (attacker.side === 'hero' && rawBaseDmg > 0 && dmg > rawBaseDmg * 4.2) dmg = rawBaseDmg * 4.2;
    var lvGap = this.getLevelGapMod(attacker, defender);
    if (lvGap.dmgMult !== 1.0) dmg *= lvGap.dmgMult;
    dmg = Math.max(8, Math.round(dmg * (0.94 + Math.random() * 0.12)));
    return { dmg: dmg, crit: isCrit, combo: combo, clsMult: clsMult, lvPierce: lvGap.pierce, lvGap: lvGap.gap };
  },

  hitBossBreak(target, clsMult, perfect) {
    if (!target || !target.alive || !target.isBoss || target.broken || target.maxBreak <= 0) return;
    if (target.poiseImmuneTurns > 0) {
      if (!target._poiseMsgShown) {
        target._poiseMsgShown = true;
        this.spawnFloat(target.x, target.y - 60, 'ЗАКАЛКА!', '#cfe8ff', false);
      }
      return;
    }
    var pts = ((clsMult > 1.0 || perfect) ? 2 : 1) + ((this.anim && this.anim.dragonCounterBoost) ? 1 : 0);
    target.breakPts = Math.max(0, target.breakPts - pts);
    var isSh = target.breakPts <= 0;
    if (target.omen && this.advanceBossOmen) {
      this.advanceBossOmen(target, isSh ? 'force' : 'break', isSh ? 99 : pts);
    }
    this.spawnShards(target.x, target.y - 42, '#ffd826', isSh ? 22 : 8, isSh, target.y + 6);
    if (!isSh) {
      // v18.5.10 Sekiro / Monster Hunter Armor-Chip Feedback: escalating metallic clang, white-hot sparks & shudder!
      var maxB = Math.max(1, target.maxBreak || 5);
      var crackRatio = Math.max(0, Math.min(1, 1 - target.breakPts / maxB));
      target.hitSquash = Math.max(target.hitSquash || 0, 0.44);
      target.recoilX = (target.recoilX || 0) + 6.5;
      this.spawnShards(target.x - 10, target.y - 48, '#fff7d6', 5, false, target.y + 4);
      this.spawnImpactNeedle(target.x - 6, target.y - 44, target.breakPts === 1 ? '#ffe878' : '#ffd294', target.breakPts === 1 ? 1.15 : 0.82, -0.35 + (Math.random() - 0.5) * 0.45);
      if (FCL.AUDIO && FCL.AUDIO.playBuf) {
        var clangRate = +(0.94 + crackRatio * 0.34).toFixed(2);
        FCL.AUDIO.playBuf('parry', 0.36 + crackRatio * 0.14, clangRate, 0, this.unitPan(target), 0.28);
        if (target.breakPts === 1) {
          FCL.AUDIO.playBuf('anvil', 0.34, 1.24, 0.03, this.unitPan(target), 0.34);
          this.spawnRing(target.x, target.y - 40, '#ffe478', 12, 74);
          this.spawnFloat(target.x, target.y - 76, '1 ДО ПРОБОЯ!', '#ffe878', false);
        }
      }
    }
    if (isSh) {
      target.broken = true;
      target.armorCracked = true;
      target.hitSquash = 1.0;
      if (this.triggerSlowMo) this.triggerSlowMo(0.24, 0.38, 0.45);
      this.camRoll = -0.036;
      if (FCL.AUDIO && FCL.AUDIO.impactMicroSilence) FCL.AUDIO.impactMicroSilence(44);
      if (this.spawnArmorSplinter) this.spawnArmorSplinter(target);
      var valkU = this.heroes && this.heroes.find(function(hh) { return hh.alive && hh.id === 'valkyrie'; });
      if (valkU) {
        valkU.tm = Math.min(99, (valkU.tm || 0) + 40);
        if (this.addStylePoints) this.addStylePoints(12, 'КРЫЛЬЯ ПЕРЕХВАТА!', '#ffae36');
        if (this.battleStats) this.battleStats.moduleProcs = (this.battleStats.moduleProcs || 0) + 1;
        this.spawnFloat(valkU.x, valkU.y - 66, 'ПЕРЕХВАТ +40% ХОД!', '#ffae36', false);
      }
      this.addStatus(target, 'stun', 1);
      this.impactFlash = 0.52;
      this.impactFrameT = 0.078;
      this.impactKind = 'gold';
      this.chromaT = 0.16;
      this.impactX = target.x;
      this.impactY = target.y - 36;
      // v16.6: Queue Honkai-style Follow-Up Synergy Strike from highest-ATK ally!
      var breaker = (this.anim && this.anim.actor) || this.activeUnit;
      if (!this.pendingFollowUp && !(this.anim && this.anim.isFollowUp)) {
        var fuPool = this.heroes.filter(function(hh) { return hh.alive && hh !== breaker; });
        if (fuPool.length) {
          fuPool.sort(function(a, b) { return (b.atk || 0) - (a.atk || 0); });
          this.pendingFollowUp = { hero: fuPool[0], target: target };
        }
      }
      this.speedLinesT = 0.72; this.speedLinesCol = '#ffd826';
      if (target.enraged) {
        this.addFury(50);
        this.spawnForgeOrb(target.id === 'boss_astral' ? 'void' : (target.id === 'boss_prime' ? 'solar' : (target.id === 'boss_void' ? 'void' : 'flame')));
        this.spawnForgeOrb(target.id === 'boss_cryo' ? 'cryo' : 'storm');
      } else {
        this.addFury(25);
        this.addHeat(24);
        this.spawnForgeOrb();
      }
      this.hitStop = 0.105;
      this.shake = 17;
      this.flashDim = 0.48;
      this.setCamFocus(target.x, target.y - 34, 1.16);
      if (this.addForgeIngots) this.addForgeIngots(2, breaker || this.heroes[0]);
      this.heroes.forEach(function(hh) {
        if (hh && hh.alive) hh.tm = Math.min(99, (hh.tm || 0) + 25);
      });
      if (this.enqueueCombatEvent) this.enqueueCombatEvent('ШТУРМ ПРОЛОМА! +2 СЛИТКА • +25% ХОД', '#ffd84a');
      var brkKind = target.id === 'boss_astral' ? 'astral' : (target.id === 'boss_void' ? 'void' : (target.id === 'boss_prime' ? 'prime' : (target.id === 'boss_dragon' ? 'dragon' : (target.id === 'boss_cryo' ? 'ice' : 'magma'))));
      this.spawnDecal(target.x, target.y + 6, 58, brkKind, '#ffd826', { tactical: true });
      if (this.bannerId === 'tr_astral') {
        this.forgeCharge = Math.min(this.forgeMax || 3, (this.forgeCharge || 0) + 1);
        this.spawnFloat(this.w * 0.28, this.h * 0.30, 'ЗНАМЯ СПЛАВА: +1 ГОРН!', '#c45cff', false);
      }
      if (this.cfg && this.cfg.dailyOrderId === 'day_titan_hunt' && !this._dailyTitanEssGiven) {
        this._dailyTitanEssGiven = true;
        if (this.battleStats) this.battleStats.starEssenceEarned = (this.battleStats.starEssenceEarned || 0) + 1;
        this.spawnFloat(target.x, target.y - 84, 'ОХОТА ДНЯ: +1 ЗВ. ЭСС.!', '#ffd84a', true);
      }
            if (this.orderId === 'anvil') {
        var selfAnv = this;
        this.heroes.forEach(function(hh) {
          if (!hh.alive) return;
          selfAnv.addShield(hh, Math.round(hh.maxHp * 0.10));
          hh.tm = Math.min(99, hh.tm + 15);
        });
        this.battleStats.orderProcs = (this.battleStats.orderProcs || 0) + 1;
        this.spawnFloat(this.w * 0.28, this.h * 0.36, 'ЩИТ +15% ХОД', '#4ce8ff', false);
      }
      var brkSpk = (this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive) ? this.activeUnit : this.heroes.find(function(h){ return h.alive; });
      if (brkSpk) this.triggerReactiveBanter(this.orderId === 'anvil' ? 'order' : 'kill', brkSpk, target);
      this.spawnRing(target.x, target.y - 28, '#ffd826', 18, 128);
      this.spawnRing(target.x, target.y - 28, '#ff7b1c', 12, 86);
      this.spawnBurst(target.x, target.y - 32, '#ffd826', 72);
      this.spawnImpactNeedle(target.x, target.y - 36, '#ffd826', 1.55, -0.42);
      this.triggerDarkestSpot(this.activeUnit ? this.activeUnit.x : this.w * 0.26, this.activeUnit ? this.activeUnit.y - 38 : this.h * 0.62, target.x, target.y - 42, '#ffd826', 0.34);
      this.comicWords = [];
      this.speech = null;
      this.cutIn = null;
      this.spawnComicWord(target.x, target.y - 76, 'ПРОБИТИЕ!', '#ffd826');
      this.battleStats.breaks = (this.battleStats.breaks || 0) + 1;
      if (this.triggerEarthCoalitionShield) this.triggerEarthCoalitionShield('ЗЕМЛЯ: БАСТИОН ПРОБИТИЯ!');
      if (this.addStylePoints) this.addStylePoints(30, 'ПРОБИТИЕ БОССА!', '#ffd84a');
      if (!target._breakSpoken && FCL.CONFIG.BATTLE_BANTER && FCL.CONFIG.BATTLE_BANTER.bossBreak && FCL.CONFIG.BATTLE_BANTER.bossBreak[target.id]) {
        target._breakSpoken = true;
        this.spawnSpeech(target, FCL.CONFIG.BATTLE_BANTER.bossBreak[target.id], '#ffe878');
      }
      if (this.cfg && this.cfg.mutator === 'tower_aegis') {
        this.heroes.forEach(function(h) { if (h.alive) h.tm = Math.min(99, h.tm + 20); });
        this.spawnFloat(this.w * 0.28, this.h * 0.44, 'РУНЫ ПРОБИТЫ! +20% ХОД', '#38d8ff', true);
      }
      FCL.AUDIO.breakShatter(this.unitPan(target));
      if (this.spawnAnimBurst) this.spawnAnimBurst('anim_armor_shatter', target.x, target.y - 36, target.isBoss ? 250 : 190, 0.60, 0, 1.0);
      var selfB = this;
      this.heroes.forEach(function(h) {
        if (h.alive && h.relic === 'prime_brand') {
          h.tm = Math.min(99, h.tm + 15);
          selfB.spawnRing(h.x, h.y - 20, '#ffd84a', 10, 52);
          selfB.spawnFloat(h.x, h.y - 54, 'КЛЕЙМО +15%', '#ffe866', true);
        }
      });
    }
  },

  // v16.19 Step 10: Monster Hunter Breakable Boss Armor Splinter ('Раскол Брони Колосса')
  getBossArmorColors(bossId) {
    if (bossId === 'boss_cryo')   return { col: '#4ce8ff', col2: '#d8fbff', core: '#103448' };
    if (bossId === 'boss_void')   return { col: '#c45cff', col2: '#f2c8ff', core: '#260b3d' };
    if (bossId === 'boss_dragon') return { col: '#ff8c24', col2: '#ffe478', core: '#3b1508' };
    if (bossId === 'boss_prime')  return { col: '#ffd84a', col2: '#fff7c2', core: '#3d2208' };
    if (bossId === 'boss_astral') return { col: '#d678ff', col2: '#ffe285', core: '#20103a' };
    return { col: '#ff6e1c', col2: '#ffe066', core: '#3d1008' };
  },

  spawnArmorSplinter(boss) {
    if (!boss || !this.armorSplinters) return null;
    if (this.armorSplinters.filter(function(s) { return s.state !== 'flying'; }).length >= 2) return null;
    var pal = this.getBossArmorColors(boss.id);
    var slotOff = this.armorSplinters.length * 42;
    var landX = Math.max(this.w * 0.56, Math.min(this.w * 0.65, this.w * 0.60 + (Math.random() - 0.5) * 24 - slotOff * 0.40));
    var landY = Math.max(this.h * 0.72, Math.min(this.h * 0.84, this.h * 0.78 + (Math.random() - 0.5) * 16));
    var startX = boss.x - 16;
    var startY = boss.y - 68;
    var vy0 = -205;
    var gAcc = 740;
    var dy0 = Math.max(10, landY - startY);
    var t1 = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * gAcc * dy0)) / gAcc;
    var tEff = t1 + 0.32 * ((2 * 125) / gAcc);
    var spl = {
      id: 'spl_' + Math.round(Math.random() * 999999),
      bossId: boss.id,
      x: startX,
      y: startY,
      vx: (landX - startX) / Math.max(0.35, tEff),
      vy: vy0,
      groundY: landY,
      bounces: 0,
      rot: -0.4,
      vr: -9.5,
      state: 'falling',
      t: 0,
      life: 16.0,
      col: pal.col,
      col2: pal.col2,
      core: pal.core
    };
    this.armorSplinters.push(spl);
    this.spawnFloat(boss.x - 24, boss.y - 76, 'ОСКОЛОК БРОНИ!', pal.col2, true);
    return spl;
  },

  collectArmorSplinter(spl) {
    if (!spl || spl.state !== 'ground') return false;
    var tgt = this.enemies.find(function(e) { return e.alive && e.isBoss; })
           || this.enemies.find(function(e) { return e.alive; });
    spl.state = 'flying';
    spl.startX = spl.x;
    spl.startY = spl.y;
    spl.target = tgt || null;
    spl.tx = tgt ? tgt.x : (this.w * 0.78);
    spl.ty = tgt ? (tgt.y - 54) : (this.h * 0.52);
    spl.flyT = 0;
    spl.flyDur = 0.26;
    this.battleStats.armorSplinters = (this.battleStats.armorSplinters || 0) + 1;
    this.battleStats.starEssenceEarned = (this.battleStats.starEssenceEarned || 0) + 1;
    if (FCL.STATE && FCL.STATE.meta && FCL.STATE.meta.stats) {
      FCL.STATE.meta.stats.armorSplinters = (FCL.STATE.meta.stats.armorSplinters || 0) + 1;
    }
    this.addFury(16);
    this.addHeat(14);
    this.spawnRing(spl.x, spl.y, spl.col, 10, 56);
    this.spawnParticles(spl.x, spl.y, spl.col2, 16);
    if (FCL.AUDIO) {
      if (FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('anvil', 0.62, 1.18);
      if (FCL.AUDIO.whoosh) FCL.AUDIO.whoosh(0);
    }
    return true;
  },

  resolveArmorSplinterImpact(spl) {
    var tgt = (spl.target && spl.target.alive) ? spl.target : (this.enemies.find(function(e) { return e.alive && e.isBoss; }) || this.enemies.find(function(e) { return e.alive; }));
    var ix = tgt ? tgt.x : spl.tx;
    var iy = tgt ? (tgt.y - 52) : spl.ty;
    this.hitStop = Math.max(this.hitStop || 0, 0.082);
    this.shake = Math.max(this.shake || 0, 15);
    this.impactFlash = Math.max(this.impactFlash || 0, 0.44);
    this.chromaT = Math.max(this.chromaT || 0, 0.12);
    this.speedLinesT = Math.max(this.speedLinesT || 0, 0.46);
    this.speedLinesCol = spl.col2 || '#ffd84a';
    this.spawnRing(ix, iy, spl.col, 14, 108);
    this.spawnBurst(ix, iy, spl.col2, 62);
    this.spawnShards(ix, iy, spl.col, 12, true, iy + 52);
    if (FCL.AUDIO) {
      if (FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('break_shatter', 0.72, 0.96);
      else FCL.AUDIO.hit(true);
    }
    if (tgt && tgt.alive) {
      var aliveH = this.heroes.filter(function(hh) { return hh.alive; });
      var avgAtk = aliveH.length ? (aliveH.reduce(function(s, h) { return s + h.atk; }, 0) / aliveH.length) : 180;
      var rawDmg = Math.round(avgAtk * 2.15 + tgt.maxHp * 0.045);
      var capDmg = tgt.isBoss ? Math.round(tgt.maxHp * 0.14) : Math.round(tgt.maxHp * 0.35);
      var finalDmg = Math.max(110, Math.min(capDmg, rawDmg));
      var thrower = (this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive) ? this.activeUnit : aliveH[0];
      var thMet = (thrower && this.ensureUnitMetric) ? this.ensureUnitMetric(thrower) : null; if (thMet) thMet.dmgDealt += finalDmg;
      this.applyDirectDmg(tgt, finalDmg, spl.col2 || '#ffe285', 'ОСКОЛОК!');
      if (tgt.alive) {
        this.addStatus(tgt, 'break', 2);
      }
    }
    if (this.addStylePoints) this.addStylePoints(25, 'РАСКОЛ БРОНИ!', '#f4b8ff');
    this.spawnComicWord(Math.min(this.w - 140, ix - 24), Math.max(72, iy - 80), 'РАСКОЛ БРОНИ! +1 ✦', '#f4b8ff');
    if (this.refreshEnemyIntents) this.refreshEnemyIntents();
    if (!this.enemies.some(function(e) { return e.alive; })) {
      this.checkWaveEnd();
    } else {
      this.getValidTarget();
      this.syncHud();
    }
  },

  applyDirectDmg(u, dmg, col, tag, piercePct) {
    if (!u.alive) return;
    var rem = dmg;
    if (u.shield > 0) {
      var hadSh = u.shield;
      var directPart = piercePct ? Math.round(rem * piercePct) : 0;
      var blockable = rem - directPart;
      var shEffBlock = (u.side === 'enemy' && this.activeArenaScar && this.activeArenaScar.stat === 'shred')
        ? Math.round(blockable * 1.15)
        : blockable;
      var abs = Math.min(u.shield, shEffBlock);
      u.shield -= abs;
      rem = Math.max(0, blockable - abs) + directPart;
      if (abs > 0) {
        u.shieldRipple = 1.0;
        this.spawnRing(u.x, u.y - 34, '#6cf2ff', 14, u.isBoss ? 82 : 58);
        this.spawnDust(u.x, u.y + 4, 'rgba(130,235,255,0.65)', 4);
      }
      if (hadSh > 0 && u.shield <= 0 && u.side === 'enemy' && this.cfg && this.cfg.mutator === 'tower_aegis') {
        this.heroes.forEach(function(h) { if (h.alive) h.tm = Math.min(99, h.tm + 20); });
        this.spawnFloat(u.x, u.y - 68, 'ЩИТ СЛОМАН! +20% ХОД', '#38d8ff', true);
      }
      // v18.5.17 Rule-Breaker Synergy: Iron Bastion -> Shield absorb fires COUNTER-HAMMER (1 per 2 enemy turns)!
      if (abs > 0 && u.side === 'hero' && !this._inSynProc && (this._synIronCd || 0) <= 0 && this.hasSynergy && this.hasSynergy('iron_bastion')) {
        var enemyAtk = (this.anim && this.anim.actor && this.anim.actor.side === 'enemy' && this.anim.actor.alive) ? this.anim.actor : null;
        if (enemyAtk) {
          var bastH = this.heroes.find(function(hh) { return hh.alive && hh.id === 'bastion'; }) || this.heroes.filter(function(hh) { return hh.alive; }).sort(function(x, y) { return (y.def || 0) - (x.def || 0); })[0];
          if (bastH) {
            this._synIronCd = 2;
            this._inSynProc = true;
            try {
              var ibDmg = Math.max(30, Math.round((bastH.def || 100) * 0.35 + (bastH.atk || 140) * 0.24));
              if (enemyAtk.isBoss) ibDmg = Math.min(ibDmg, Math.max(80, Math.round(enemyAtk.maxHp * 0.08)));
              this.spawnBolt(bastH.x + 14, bastH.y - 36, enemyAtk.x, enemyAtk.y - 26, '#62d4ff', 3);
              this.applyDirectDmg(enemyAtk, ibDmg, '#62d4ff', 'КОНТР-МОЛОТ!');
              this.addFury(8);
              if (this.battleStats) this.battleStats.synProcs = (this.battleStats.synProcs || 0) + 1;
              this.spawnFloat(bastH.x, bastH.y - 74, 'КОНТР-МОЛОТ +8 ЯР.!', '#62d4ff', false);
            } finally {
              this._inSynProc = false;
            }
          }
        }
      }
    }
    if (this.isRaid && u.side === 'enemy' && rem > 0) {
      this.raidDmg += rem;
    }
    if (this.isDummy && u.side === 'enemy' && rem > 0) {
      this.dummyDmg += rem;
      if (u.hp - rem < 20000) u.hp = u.maxHp;
    }
    var phaseGateBrokenNow = false;
    var dispDmg = dmg;
    if (u.isBoss && u.side === 'enemy' && !this.isRaid && !this.isDummy && u.phaseGates && u.phaseGateIdx < u.phaseGates.length) {
      var gateHp = Math.max(1, Math.round(u.maxHp * u.phaseGates[u.phaseGateIdx]));
      if (u.hp > gateHp && (u.hp - rem) <= gateHp) {
        dispDmg = Math.max(1, u.hp - gateHp);
        u.hp = gateHp;
        u.phaseGateIdx++;
        phaseGateBrokenNow = true;
      } else {
        u.hp = Math.max(0, u.hp - rem);
      }
    } else {
      if (this.cfg && this.cfg.isPrologue && u.side === 'hero' && (u.hp - rem) <= Math.round(u.maxHp * 0.15)) {
        var floorHp = Math.max(1, Math.round(u.maxHp * 0.15));
        u.hp = Math.max(floorHp, u.hp - Math.min(rem, Math.max(0, u.hp - floorHp)));
        if (!u._prSavedOnce) {
          u._prSavedOnce = true;
          this.spawnFloat(u.x, u.y - 62, 'НАКОВАЛЬНЯ ДЕРЖИТ!', '#ffd84a', true);
        }
      } else {
        u.hp = Math.max(0, u.hp - rem);
      }
    }
    u.flash = 1.0;
    u.hitSquash = 1.0;
    var heavyHit = Boolean(tag && (tag.indexOf('КРИТ') !== -1 || tag.indexOf('ДУЭТ') !== -1 || tag.indexOf('КОМБО') !== -1));
    if (heavyHit && rem > 0) {
      this.spawnDust(u.x + (u.side === 'enemy' ? 12 : -12), u.y + 5, 'rgba(255,220,175,0.75)', 6);
    }
    u.hpGhostHold = heavyHit ? 0.30 : 0.20;
    u.recoilX = (u.side === 'enemy' ? 1 : -1) * (heavyHit ? 24 : 16);
    this.spawnParticles(u.x, u.y - 26, col || '#ffd826', heavyHit ? 22 : 14);
    if (heavyHit) {
      this.hitStop = Math.max(this.hitStop, 0.076);
      this.shake = Math.max(this.shake, 11);
      this.camRoll = (u.side === 'enemy' ? -0.028 : 0.028);
      this.flashDim = Math.max(this.flashDim || 0, 0.42);
      if ((this.impactFrameT || 0) <= 0 && rem > 0) {
        this.impactFrameT = 0.054;
        this.impactKind = 'crit';
        this.impactX = u.x;
        this.impactY = u.y - 32;
      }
      if (FCL.AUDIO && FCL.AUDIO.impactMicroSilence) FCL.AUDIO.impactMicroSilence(38);
      this.impactLight = { x: u.x, y: u.y - 24, col: col || '#ffd826', r: 195, life: 0.36, max: 0.36 };
      this.spawnSlash(u.x, u.y - 24, col || '#ffd826', u.side === 'enemy' ? 1 : -1, 62, true);
      this.spawnImpactNeedle(u.x, u.y - 28, col || '#ffd826', 1.24, (u.side === 'enemy' ? -0.38 : 0.38));
      var spActor = (this.anim && this.anim.actor) || this.activeUnit;
      this.triggerDarkestSpot(spActor ? spActor.x : u.x, spActor ? spActor.y - 38 : u.y - 38, u.x, u.y - 34, col || '#ffd826', 0.30);
    } else {
      this.spawnImpactNeedle(u.x, u.y - 26, col || '#ffe89e', 0.72, (u.side === 'enemy' ? -0.32 : 0.32));
    }
    this.spawnRing(u.x, u.y - 22, col || '#ffd826', 12, 54);
    if (tag) this.spawnBurst(u.x, u.y - 26, col || '#ffd826', 44);
    var shortTag = '';
    if (tag) {
      if (tag.indexOf('ДУЭТ') !== -1) shortTag = ' ДУЭТ';
      else if (tag.indexOf('КРИТ') !== -1) shortTag = ' КРИТ!';
      else if (tag.indexOf('КОМБО') !== -1) shortTag = ' КОМБО';
      else if (tag.length <= 10) shortTag = ' ' + tag;
    }
    this.spawnFloat(u.x, u.y - 46, '-' + dispDmg + (phaseGateBrokenNow ? ' ФАЗА!' : shortTag), phaseGateBrokenNow ? '#ff5c78' : (col || '#fff'), Boolean(tag || phaseGateBrokenNow));
    if (phaseGateBrokenNow) {
      // v18.5.12 FGO / Monster Hunter Ruby-Gold Phase Lock Crystal Shatter!
      this.hitStop = Math.max(this.hitStop || 0, 0.088);
      this.shake = Math.max(this.shake || 0, 14);
      this.impactFlash = Math.max(this.impactFlash || 0, 0.42);
      this.spawnShards(u.x, u.y - 38, '#ff3858', 18, true, u.y + 6);
      this.spawnShards(u.x, u.y - 42, '#ffe878', 10, false, u.y + 6);
      this.spawnRing(u.x, u.y - 36, '#ff3858', 16, 118);
      this.spawnRing(u.x, u.y - 36, '#ffe878', 10, 82);
      this.spawnImpactNeedle(u.x, u.y - 38, '#ff3858', 1.45, -0.35);
      if (this.enqueueCombatEvent) this.enqueueCombatEvent('ЗАМОК ФАЗЫ СОРВАН!', '#ff5c78');
      if (FCL.AUDIO && FCL.AUDIO.playBuf) {
        FCL.AUDIO.playBuf('break_shatter', 0.76, 1.12, 0, this.unitPan(u), 0.42);
      }
    }
    if (u.side === 'enemy' && dmg > this.battleStats.maxHit) this.battleStats.maxHit = dmg;
    if (this.ensureUnitMetric) {
      var att = (this.anim && this.anim.actor) || this.activeUnit;
      if (att && att.side === 'hero' && u.side === 'enemy') {
        var am = this.ensureUnitMetric(att); if (am) am.dmgDealt += Math.max(0, dmg);
      }
      if (u.side === 'hero') {
        var dm = this.ensureUnitMetric(u); if (dm) dm.dmgTaken += Math.max(0, rem);
      }
    }
    if (this.comboChain > this.battleStats.maxCombo) this.battleStats.maxCombo = this.comboChain;
    if (tag && (tag.indexOf('КРИТ') !== -1 || tag.indexOf('ДУЭТ') !== -1 || tag.indexOf('КОМБО') !== -1)) {
      this.impactFlash = Math.max(this.impactFlash, 0.28);
      this.hitStop = Math.max(this.hitStop, 0.052);
      this.shake = Math.max(this.shake, 10);
      this.spawnImpactNeedle(u.x, u.y - 34, col || '#ffd826', 1.05, (Math.random() - 0.5) * 0.9);
      if (this.setCamFocus && u.side === 'enemy') this.setCamFocus(u.x, u.y - 28, 1.08);
      if (u.side === 'enemy' && Math.random() < Math.min(0.85, (this.cfg && this.cfg.orbBonus ? 0.65 : 0.35) + (this.spireLv || 0) * 0.04)) this.spawnForgeOrb();
    }
    if (u.hp <= 0) {
      if (this.isRaid && u.side === 'enemy' && u.isBoss) {
        this.raidPhase++;
        var nextHp = Math.round(u.maxHp * 1.18);
        u.maxHp = nextHp;
        u.hp = nextHp;
        u.hpGhost = nextHp;
        u.maxBreak = Math.min(6, (u.maxBreak || 5) + 1);
        u.breakPts = u.maxBreak;
        u.broken = false;
        if (this.initBossParts) this.initBossParts(u);
        if (this.syncHud) this.syncHud();
        this.hitStop = Math.max(this.hitStop, 0.09);
        this.shake = Math.max(this.shake, 14);
        this.spawnRing(u.x, u.y - 30, '#ffd84a', 18, 125);
        this.spawnParticles(u.x, u.y - 30, '#ffae24', 28);
        this.spawnComicWord(u.x, u.y - 78, 'ПРОРЫВ ФАЗЫ ' + this.raidPhase + '!', '#ffd84a');
        this.spawnForgeOrb('flame');
        if (FCL.AUDIO && FCL.AUDIO.resonance) FCL.AUDIO.resonance(0.2);
        return;
      }
      if (u.side === 'hero' && u.relic === 'undying_anvil' && !u.undyingUsed) {
        u.undyingUsed = true;
        u.hp = 1;
        this.cleanseUnit(u, 99);
        this.addShield(u, Math.round(u.maxHp * 0.35));
        if (this.activeUnit !== u) u.tm = 100;
        this.hitStop = Math.max(this.hitStop, 0.085);
        this.shake = Math.max(this.shake, 11);
        this.spawnRing(u.x, u.y - 26, '#ff8826', 18, 96);
        this.spawnParticles(u.x, u.y - 26, '#ffd826', 24);
        this.spawnComicWord(u.x, u.y - 68, 'НЕ СЛОМЛЕН!', '#ff8826');
        FCL.AUDIO.shield();
        return;
      }
      // v16.23 Step 16: Chronos-0 Passive 'Хранитель Циферблата' — 1x per battle Temporal Rewind cancels lethal hit!
      var hasSphereRewind = Boolean(u.side === 'hero' && (this.sphereExtraRewinds || 0) > 0 && !(this.cfg && this.cfg.mode === 'dummy'));
      var hasAltarRewind = Boolean(u.side === 'hero' && (this.riftExtraRewinds || 0) > 0 && !(this.cfg && this.cfg.mode === 'dummy'));
      if (u.side === 'hero' && (!this.chronosRewindUsed || hasSphereRewind || hasAltarRewind) && !(this.cfg && this.cfg.mode === 'dummy')) {
        var chronosSaver = !this.chronosRewindUsed ? this.heroes.find(function(hh) {
          return hh.id === 'chronos_zero' && hh.stars >= 2 && (hh.alive || hh === u);
        }) : null;
        var rewindKind = chronosSaver ? 'passive' : (hasSphereRewind ? 'sphere' : (hasAltarRewind ? 'altar' : null));
        if (rewindKind) {
          if (rewindKind === 'passive') this.chronosRewindUsed = true;
          else if (rewindKind === 'sphere') this.sphereExtraRewinds = Math.max(0, (this.sphereExtraRewinds || 1) - 1);
          else this.riftExtraRewinds = Math.max(0, (this.riftExtraRewinds || 1) - 1);
          u.hp = Math.max(1, Math.round(u.maxHp * 0.45));
          u.hpGhost = u.hp;
          this.cleanseUnit(u, 99);
          this.addShield(u, Math.round(u.maxHp * 0.15));
          u.tm = Math.min(99, Math.max(u.tm || 0, 35) + 35);
          this.hitStop = Math.max(this.hitStop, 0.108);
          this.shake = Math.max(this.shake, 12);
          this.impactFlash = Math.max(this.impactFlash || 0, 0.38);
          this.impactFrameT = Math.max(this.impactFrameT || 0, 0.088);
          this.impactKind = 'mythic';
          this.impactX = u.x;
          this.impactY = u.y - 32;
          this.chromaT = Math.max(this.chromaT || 0, 0.16);
          this.timeRewindFx = { x: u.x, y: u.y - 34, t: 1.15, max: 1.15 };
          this.spawnRing(u.x, u.y - 28, '#4cf4ff', 16, 118);
          this.spawnRing(u.x, u.y - 28, '#ffd866', 26, 86);
          this.spawnParticles(u.x, u.y - 28, '#4cf4ff', 28);
          if (chronosSaver && chronosSaver !== u) {
            this.spawnRing(chronosSaver.x, chronosSaver.y - 32, '#c468ff', 14, 88);
          }
          var rwWord = rewindKind === 'passive' ? 'ОТКАТ ВРЕМЕНИ!' : (rewindKind === 'sphere' ? 'СФЕРА: ОТКАТ!' : 'АЛТАРЬ: ОТКАТ!');
          var rwLine = rewindKind === 'passive' ? 'Стрелки пошли вспять. Смерть отменена.' : (rewindKind === 'sphere' ? 'Хроно-Сфера Вечности отмотала гибель!' : 'Алтарь Хроноса-0: смерть отменена!');
          var rwSpeaker = chronosSaver || this.heroes.find(function(hh){ return hh.id === 'chronos_zero' && hh.alive; }) || u;
          this.spawnComicWord(u.x + 8, u.y - 76, rwWord, '#4cf4ff');
          if (FCL.AUDIO && FCL.AUDIO.chronosRewind) FCL.AUDIO.chronosRewind();
          if (this.spawnSpeech) this.spawnSpeech(rwSpeaker, rwLine, '#4cf4ff', 2.4);
          return;
        }
      }
      // v16.13 Darkest Dungeon 'Death's Door' (ПОСЛЕДНИЙ ВЗДОХ ГОРНА): 1x per battle, hero clings to 1 HP + ATK+ + Heartbeat!
      if (u.side === 'hero' && !this.deathDoorUsed && !(this.cfg && this.cfg.mode === 'dummy')) {
        this.deathDoorUsed = true;
        this.deathDoorT = 1.65;
        u.hp = 1;
        u.hpGhost = 1;
        this.addStatus(u, 'atkUp', 2);
        u.tm = Math.min(99, Math.max(u.tm || 0, 82));
        this.hitStop = Math.max(this.hitStop, 0.115);
        this.shake = Math.max(this.shake, 13);
        this.impactFlash = Math.max(this.impactFlash, 0.42);
        this.spawnRing(u.x, u.y - 28, '#ff2644', 14, 110);
        this.spawnParticles(u.x, u.y - 28, '#ff4d66', 26);
        this.spawnComicWord(u.x + 12, u.y - 72, 'ПОСЛЕДНИЙ ВЗДОХ! 1 HP', '#ff3b5c');
        if (this.spawnAnimBurst) this.spawnAnimBurst('anim_resurrect_wings', u.x, u.y - 48, 220, 0.72, 0, 0.96);
        if (FCL.AUDIO && FCL.AUDIO.heartbeat) FCL.AUDIO.heartbeat();
        return;
      }
      u.alive = false;
      u.koAnim = 1.0;
      u.koDir = (u.side === 'enemy' ? 1 : -1);
      if (u.side === 'enemy') {
        var remFoes = this.enemies.filter(function(e) { return e.alive; }).length;
        var killerHero = (this.anim && this.anim.actor && this.anim.actor.side === 'hero') ? this.anim.actor : ((this.activeUnit && this.activeUnit.side === 'hero') ? this.activeUnit : this.heroes.find(function(hh){ return hh.alive; }));
        if (killerHero) this.lastKiller = killerHero;
        this.lastKillDmg = Math.max(1, Math.round(dmg || 0));
        if (u.isBoss || remFoes === 0) {
          this.impactFrameT = 0.095;
          this.impactKind = 'gold';
          this.chromaT = 0.18;
          if (FCL.AUDIO && FCL.AUDIO.pulseLowPass) FCL.AUDIO.pulseLowPass(640, 0.65);
          this.impactX = u.x;
          this.impactY = u.y - 38;
          this._bossKillSlow = Boolean(u.isBoss);
          this.killCamT = 0;
          if (this.triggerSlowMo) this.triggerSlowMo(u.isBoss ? 0.18 : 0.28, u.isBoss ? 0.56 : 0.34, 0.48);
          this.camRoll = u.isBoss ? -0.040 : -0.024;
          if (FCL.AUDIO && FCL.AUDIO.impactMicroSilence) FCL.AUDIO.impactMicroSilence(u.isBoss ? 52 : 36);
          this.shake = Math.max(this.shake, u.isBoss ? 21 : 14);
          if (this.setCamFocus) this.setCamFocus(u.x, u.y - 34, u.isBoss ? 1.26 : 1.18);
          if (u.isBoss) {
            if (this.spawnBossShatter) this.spawnBossShatter(u);
            if (this.spawnAnimBurst) this.spawnAnimBurst('anim_boss_death_nova', u.x, u.y - 48, 340, 0.95, 0, 1.0);
          }
        }
      }
      this.spawnDust(u.x + u.koDir * 14, u.y + 6, 'rgba(225,190,155,0.85)', 8);
      if (u.side === 'hero') this.comboChain = 0;
      u.statuses = [];
      this.impactFlash = Math.max(this.impactFlash, u.isBoss ? 0.68 : 0.48);
      this.spawnImpactNeedle(u.x, u.y - (u.isBoss ? 46 : 28), u.isBoss ? '#ffd826' : '#ff4b5e', u.isBoss ? 1.68 : 1.22, -0.45);
      var koAct = (this.anim && this.anim.actor) || this.activeUnit;
      this.triggerDarkestSpot(koAct ? koAct.x : u.x, koAct ? koAct.y - 38 : u.y - 38, u.x, u.y - 36, u.isBoss ? '#ffd826' : '#ff4b5e', u.isBoss ? 0.36 : 0.24);
      if (u.isBoss) {
        this.hitStop = Math.max(this.hitStop, 0.11);
        this.shake = Math.max(this.shake, 16);
        this.spawnRing(u.x, u.y - 44, '#ffd826', 22, 160);
        this.spawnRing(u.x, u.y - 44, '#ff3b26', 14, 118);
        this.spawnParticles(u.x, u.y - 44, '#ff7a24', 36);
        this.spawnShards(u.x, u.y - 44, '#ffd826', 22);
        this.comicWords = [];
        this.speech = null;
        this.bossTotem = null;
        this.spawnComicWord(u.x, u.y - 78, 'КОЛОСС ПОВЕРЖЕН!', '#ffd826');
      } else {
        this.spawnParticles(u.x, u.y - 24, '#ff3b52', 28);
        this.spawnShards(u.x, u.y - 28, u.side === 'enemy' ? '#ffd826' : '#5ceeff', 10);
        this.spawnComicWord(u.x, u.y - 54, 'ПОВЕРЖЕН!', '#ff3b52');
      }
    } else if (phaseGateBrokenNow) {
      // v17.2 (2.1): FGO-style Boss Phase Crystal Shattered! Clamp excess one-shot, cleanse & respond!
      this.hitStop = Math.max(this.hitStop || 0, 0.09);
      this.shake = Math.max(this.shake || 0, 15);
      this.impactFlash = Math.max(this.impactFlash || 0, 0.48);
      this.spawnShards(u.x, u.y - 38, '#ff4268', 22, true, u.y + 6);
      this.spawnRing(u.x, u.y - 34, '#ffd84a', 18, 126);
      this.spawnComicWord(u.x, u.y - 78, 'ФАЗОВЫЙ ЩИТ РАСКОЛОТ!', '#ff4668');
      this.cleanseUnit(u, (u.id === 'boss_prime' || u.id === 'boss_astral') ? 2 : 1);
      u.tm = Math.min(96, (u.tm || 0) + 30);
      if (FCL.AUDIO && FCL.AUDIO.playBuf) FCL.AUDIO.playBuf('break_shatter', 0.85, 0.90, 0, this.unitPan(u), 0.45);
      if (this.addStylePoints) this.addStylePoints(20, 'ПРОРЫВ ФАЗЫ!', '#ff5c4a');
      if (this.battleStats) this.battleStats.phaseLocksBroken = (this.battleStats.phaseLocksBroken || 0) + 1;
      if (!u.omen && this.startBossOmen) this.startBossOmen(u);
      if (!this.bossTotem && this.spawnBossTotem) this.spawnBossTotem(u);
      if (!u.enraged && !u._enrageTriggered) {
        u._enrageTriggered = true;
        u.atk = Math.round(u.atk * 1.22);
        u.breakPts = u.maxBreak || 5;
        u.broken = false;
        this.addStatus(u, 'atkUp', 2);
        if (this.startBossPhase2 && !this.duoCine && !this.duoCutIn && !this.eyeClash) {
          this.startBossPhase2(u);
        } else {
          u.enraged = true;
          this.speedLinesT = 0.85;
          this.speedLinesCol = u.id === 'boss_astral' ? '#c45cff' : (u.id === 'boss_prime' ? '#ffd84a' : '#ff2244');
          if (FCL.AUDIO.setMode) FCL.AUDIO.setMode('boss_rage');
        }
      }
    } else if (u.isBoss && !u.enraged && !u._enrageTriggered && (u.hp / u.maxHp) <= 0.50) {
      // Phase 3 (v11.3): BOSS PHASE 2 CINEMATIC ENRAGE TRANSITION!
      u._enrageTriggered = true;
      u.atk = Math.round(u.atk * 1.22);
      u.breakPts = u.maxBreak || 5;
      u.broken = false;
      this.cleanseUnit(u, (u.id === 'boss_prime' || u.id === 'boss_astral') ? 2 : 1);
      this.addStatus(u, 'atkUp', 2);
      if (this.startBossPhase2 && !this.duoCine && !this.duoCutIn) {
        this.startBossPhase2(u);
      } else {
        u.enraged = true;
        this.shake = 16;
        this.impactFlash = 0.55;
        this.speedLinesT = 0.85;
        this.speedLinesCol = u.id === 'boss_astral' ? '#c45cff' : (u.id === 'boss_prime' ? '#ffd84a' : '#ff2244');
        if (u.id === 'boss_astral' && FCL.AUDIO.astralPulse) FCL.AUDIO.astralPulse(this.unitPan(u));
        else if (u.id === 'boss_prime') FCL.AUDIO.primeAnvil(this.unitPan(u));
        else FCL.AUDIO.bossEnrage(this.unitPan(u));
        if (FCL.AUDIO.setMode) FCL.AUDIO.setMode('boss_rage');
        var enrTxt = (u.id === 'boss_astral' ? 'ФАЗА 2 • АСТРАЛЬНЫЙ ПРЕДЕЛ: ' : (u.id === 'boss_prime' ? 'ФАЗА 2 • ВЕЧНОЕ ПЛАМЯ: ' : 'ФАЗА 2 • ЯРОСТЬ: ')) + u.name + '!';
        this.queuedCutIn = { asset: u.asset, text: enrTxt, col: '#ff1e3c', side: 'enemy' };
      }
    } else if (u.side === 'hero' && !this.lowHpSpoken && u.alive && (u.hp / u.maxHp) <= 0.30) {
      this.lowHpSpoken = true;
      var lLines = (FCL.CONFIG.BATTLE_BANTER && FCL.CONFIG.BATTLE_BANTER.lowHp) || [];
      if (lLines.length) this.spawnSpeech(u, lLines[Math.floor(Math.random() * lLines.length)], '#ffd826');
      this.spawnRing(u.x, u.y - 28, '#ff2244', 18, 92);
      this.spawnComicWord(u.x, u.y - 68, 'ФАЗА 2!', '#ff2244');
    } else if (tag && tag.indexOf('КРИТ') !== -1) {
      this.spawnComicWord(u.x, u.y - 62, 'КРИТ!', '#ffd826');
    }
  },

  addShield(u, amt) {
    if (!u || !u.alive || amt <= 0) return;
    var eff = amt;
    if (u.side === 'hero' && FCL.STATE && FCL.STATE.getStoryChoicePerk) {
      var stPerkS = FCL.STATE.getStoryChoicePerk();
      if (stPerkS && stPerkS.shieldMult > 1) eff = Math.round(eff * stPerkS.shieldMult);
    }
    if (u.side === 'hero' && this.cardsLv && this.cardsLv.card_aegis_shield) {
      eff = Math.round(amt * (1.20 + (this.cardsLv.card_aegis_shield - 1) * 0.04));
    }
    var cap = Math.round(u.maxHp * 0.32);
    var addedSh = Math.min(cap - (u.shield || 0), Math.round(eff));
    u.shield = Math.min(cap, (u.shield || 0) + Math.round(eff));
    if (addedSh > 0 && u.side === 'hero' && this.ensureUnitMetric) {
      var candSh = (this.anim && this.anim.actor) || (this.phase === 'player_input' || this.phase === 'animating' ? this.activeUnit : null) || u;
      var shAct = (candSh && candSh.side === 'hero' && this.heroes && this.heroes.indexOf(candSh) !== -1) ? candSh : u;
      var sm = this.ensureUnitMetric(shAct);
      if (sm) sm.shieldDone += addedSh;
    }
  },

  healUnit(u, amt, sourceUnit) {
    if (!u || !u.alive || amt <= 0) return;
    if (u.side === 'hero' && this.cfg && this.cfg.noHeal) return;
    if (u.side === 'hero' && this.getUnitStatus && this.getUnitStatus(u, 'healCut')) amt = Math.round(amt * 0.50);
    if (u.side === 'hero' && this.cfg && this.cfg.towerFloor >= 26) amt = Math.round(amt * 0.65);
    if (u.side === 'hero' && FCL.STATE && FCL.STATE.getStoryChoicePerk) {
      var stPerkH = FCL.STATE.getStoryChoicePerk();
      if (stPerkH && stPerkH.healMult > 1) amt = Math.round(amt * stPerkH.healMult);
    }
    var wasLowSave = (u.side === 'hero' && (u.hp / Math.max(1, u.maxHp)) < 0.48);
    var prevHpM = u.hp;
    u.hp = Math.min(u.maxHp, u.hp + amt);
    var healedReal = u.hp - prevHpM;
    if (healedReal > 0 && this.spawnAnimBurst) this.spawnAnimBurst('anim_heal_pillar', u.x, u.y - 44, u.isBoss ? 220 : 168, 0.62, 0, 0.94);
    var overheal = Math.max(0, amt - healedReal);
    var hlSrc = sourceUnit || (this.anim && this.anim.actor) || this.activeUnit;
    if (overheal > 15 && u.side === 'hero' && hlSrc && hlSrc.id === 'seraphima') {
      var ovSh = Math.round(overheal * 0.30);
      if (ovSh > 0 && this.addShield) {
        this.addShield(u, ovSh);
        if (this.battleStats) this.battleStats.moduleProcs = (this.battleStats.moduleProcs || 0) + 1;
        this.spawnFloat(u.x, u.y - 62, 'СВЕТ ОПЛОТА +' + ovSh + ' ЩИТ!', '#ffd84a', false);
      }
    }
    if (healedReal > 0 && u.side === 'hero' && this.ensureUnitMetric) {
      var candHl = sourceUnit || (this.anim && this.anim.actor) || (this.phase === 'player_input' || this.phase === 'animating' ? this.activeUnit : null) || u;
      var hlAct = (candHl && candHl.side === 'hero' && this.heroes && this.heroes.indexOf(candHl) !== -1) ? candHl : u;
      var hm = this.ensureUnitMetric(hlAct);
      if (hm) hm.healDone += healedReal;
    }
    if (wasLowSave && this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive) {
      this.triggerReactiveBanter('save', this.activeUnit, u);
    }
    if (u.hpGhost !== undefined && u.hpGhost < u.hp) u.hpGhost = u.hp;
    this.spawnFloat(u.x, u.y - 46, '+' + amt + ' HP', '#5cff9d', false);
    this.spawnRing(u.x, u.y - 20, '#5cff9d', 10, 46);
    FCL.AUDIO.heal(this.unitPan(u));
  }
});
