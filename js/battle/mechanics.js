// === js/battle/mechanics.js (v11.0-arch) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  // === v16.19 Step 11: DMC 5 / Ultrakill Combat Style Rank (D -> C -> B -> A -> S -> SS -> SSS ПЕРВОГОРН!) ===
  STYLE_TIERS: [
    { id: 'D',   min: 0,   max: 30,  name: 'ИСКРА',      col: '#c2ad92', col2: '#fff0d4', lootPct: 0,  starEss: 0 },
    { id: 'C',   min: 30,  max: 65,  name: 'ЖАР',        col: '#5ee2ff', col2: '#d8fbff', lootPct: 0,  starEss: 0 },
    { id: 'B',   min: 65,  max: 105, name: 'НАКАЛ',      col: '#68ff96', col2: '#dcffe6', lootPct: 5,  starEss: 0 },
    { id: 'A',   min: 105, max: 150, name: 'ПЛАМЯ',      col: '#ff9e2c', col2: '#ffe69c', lootPct: 10, starEss: 0 },
    { id: 'S',   min: 150, max: 205, name: 'ГОРН',       col: '#ffd84a', col2: '#fff8c8', lootPct: 15, starEss: 0 },
    { id: 'SS',  min: 205, max: 270, name: 'ТИТАН',      col: '#ff5c4a', col2: '#ffe078', lootPct: 25, starEss: 0 },
    { id: 'SSS', min: 270, max: 320, name: 'ПЕРВОГОРН!', col: '#f4a8ff', col2: '#fffbe6', lootPct: 35, starEss: 1 }
  ],

  getStyleTier(pts) {
    var p = Math.max(0, Number(pts !== undefined ? pts : (this.stylePts || 0)) || 0);
    var tiers = this.STYLE_TIERS;
    var idx = 0;
    for (var i = tiers.length - 1; i >= 0; i--) {
      if (p >= tiers[i].min) { idx = i; break; }
    }
    var cur = tiers[idx];
    var span = Math.max(1, cur.max - cur.min);
    var fill = (idx >= tiers.length - 1) ? 1.0 : Math.max(0, Math.min(1, (p - cur.min) / span));
    return { idx: idx, tier: cur, fill: fill };
  },

  addStylePoints(pts, label, col) {
    var synBoost = (this.hasSynergy && this.hasSynergy('pantheon_forge')) ? 1.18 : 1.0;
    var add = Math.max(0, Math.round((Number(pts) || 0) * synBoost));
    if (add <= 0) return;
    var prevIdx = this.styleRankIdx || 0;
    this.stylePts = Math.min(320, (this.stylePts || 0) + add);
    var info = this.getStyleTier(this.stylePts);
    this.styleRankIdx = info.idx;
    if (FCL.AUDIO && FCL.AUDIO.setStyleRank) FCL.AUDIO.setStyleRank(info.idx);
    if (!this.styleFeed) this.styleFeed = [];
    if (label) {
      this.styleFeed.unshift({ txt: '+' + String(label).toUpperCase(), col: col || info.tier.col, life: 3.1, max: 3.1 });
      if (this.styleFeed.length > 3) this.styleFeed.length = 3;
    }
    if (info.idx > prevIdx) {
      this.stylePopT = 0.50;
      if (FCL.AUDIO && FCL.AUDIO.styleRankUp) {
        FCL.AUDIO.styleRankUp(info.idx);
      } else if (info.idx >= 4 && FCL.AUDIO && FCL.AUDIO.forgeChime) {
        FCL.AUDIO.forgeChime(Math.min(5, info.idx - 1));
      }
    } else {
      this.stylePopT = Math.max(this.stylePopT || 0, 0.16);
    }
    if (this.battleStats && info.idx >= (this.battleStats.peakStyleIdx || 0)) {
      this.battleStats.peakStyleIdx = info.idx;
      this.battleStats.peakStyleRank = info.tier.id;
      this.battleStats.styleLootPct = info.tier.lootPct;
      this.battleStats.styleStarEss = info.tier.starEss;
    }
  },

  dropStyleRank(label) {
    if ((this._styleDropCd || 0) > 0 || (this.stylePts || 0) <= 0) return;
    this._styleDropCd = 0.65;
    this.stylePts = Math.max(0, (this.stylePts || 0) - 42);
    var info = this.getStyleTier(this.stylePts);
    this.styleRankIdx = info.idx;
    if (FCL.AUDIO && FCL.AUDIO.setStyleRank) FCL.AUDIO.setStyleRank(info.idx);
    this.styleCrackT = 0.56;
    if (!this.styleFeed) this.styleFeed = [];
    this.styleFeed.unshift({ txt: '−' + String(label || 'УДАР ПО СТРОЮ').toUpperCase(), col: '#ff5464', life: 2.8, max: 2.8 });
    if (this.styleFeed.length > 3) this.styleFeed.length = 3;
  },
  spawnForgeOrb(kind, x, y) {
    if (this.orbs.length >= 2) return;
    var types = ['flame', 'cryo', 'storm', 'void', 'solar'];
    var k = kind || types[Math.floor(Math.random() * types.length)];
    var cfg = (FCL.CONFIG.FORGE_ORBS && FCL.CONFIG.FORGE_ORBS[k]) || { id: 'flame', ico: 'ОГОНЬ', col: '#ff7a1c', col2: '#ffd826', word: 'ЭНЕРГИЯ!' };
    var ox = (x && x > this.w * 0.36 && x < this.w * 0.56) ? x : (this.w * (0.38 + Math.random() * 0.16));
    var oy = (y && y > this.h * 0.27 && y < this.h * 0.43) ? y : (this.h * (0.29 + Math.random() * 0.12));
    if (this.orbs.length === 1 && Math.abs(this.orbs[0].x - ox) < 68 && Math.abs(this.orbs[0].y - oy) < 48) {
      ox = this.orbs[0].x > this.w * 0.47 ? Math.max(this.w * 0.34, this.orbs[0].x - 74) : Math.min(this.w * 0.57, this.orbs[0].x + 74);
    }
    this.orbs.push({
      uid: 'orb_' + Math.random().toString(36).slice(2, 7),
      kind: k, cfg: cfg,
      x: ox, y: oy,
      t: 0, life: 16.0, pulse: 0
    });
    this.spawnRing(ox, oy, cfg.col, 8, 46);
  },

  collectForgeOrb(orb) {
    var idx = this.orbs.indexOf(orb);
    if (idx >= 0) this.orbs.splice(idx, 1);
    var c = orb.cfg;
    var self = this;
    this.battleStats.orbsCollected++;
    if (this.addStylePoints) this.addStylePoints(12, 'СФЕРА ГОРНА', '#ffe066');
    if (this.bannerId === 'tr_relics') this.addFury(10);
    FCL.AUDIO.orbPickup(this.unitPan(orb));
    this.spawnRing(orb.x, orb.y, c.col, 10, 74);
    this.spawnBurst(orb.x, orb.y, c.col, 52);
    this.spawnParticles(orb.x, orb.y, c.col2, 18);
    this.spawnComicWord(orb.x, orb.y - 34, c.word, c.col);
    this.speedLinesT = Math.max(this.speedLinesT, 0.36);
    this.speedLinesCol = c.col;

    var aliveH = this.heroes.filter(function(h) { return h.alive; });
    if (this.hasRelicSet('set_void')) {
      this.addFury(Math.round(10 * this.setMult));
      var vBoss = this.enemies.find(function(e) { return e.alive && e.isBoss; });
      if (vBoss) this.hitBossBreak(vBoss, 1.0, false);
      this.spawnFloat(orb.x, orb.y - 54, 'РЕЗОНАНС БЕЗДНЫ!', '#d64cff', true);
      FCL.AUDIO.resonance(this.unitPan(orb));
    }
    if (orb.kind === 'flame') {
      this.addFury(35);
      this.forgeCharge = Math.min(this.forgeMax, this.forgeCharge + 1);
    } else if (orb.kind === 'cryo') {
      var shB = this.hasSynergy('iron_bastion') ? 1.15 : 1.0;
      aliveH.forEach(function(h) {
        self.addShield(h, Math.round(h.maxHp * 0.16 * shB));
        self.spawnRing(h.x, h.y - 16, '#24e2ff', 10, 50);
      });
      var act = (this.activeUnit && this.activeUnit.side === 'hero') ? this.activeUnit : aliveH[0];
      if (act) { for (var i = 0; i < act.cds.length; i++) if (act.cds[i] > 0) act.cds[i]--; }
    } else if (orb.kind === 'storm') {
      aliveH.forEach(function(h) { h.tm = Math.min(99, h.tm + 22); });
      this.enemies.forEach(function(e) {
        if (!e.alive) return;
        self.spawnBolt(orb.x, orb.y, e.x, e.y - 24, '#d64cff');
        self.applyDirectDmg(e, Math.round(e.maxHp * 0.08) + 55, '#e87cff', 'РАЗРЯД!');
      });
      this.checkWaveEnd();
    } else if (orb.kind === 'void') {
      this.enemies.forEach(function(e) {
        if (!e.alive) return;
        if (e.shield > 0) {
          e.shield = 0;
          self.spawnFloat(e.x, e.y - 60, 'ЩИТ СОРВАН!', '#ff4ce0', false);
        }
        self.addStatus(e, 'mark', 2);
        if (e.isBoss && !e.broken) self.hitBossBreak(e, 1.0, false);
        self.spawnRing(e.x, e.y - 24, '#b83cff', 10, 56);
      });
      this.checkWaveEnd();
    } else if (orb.kind === 'solar') {
      this.addFury(15);
      aliveH.forEach(function(h) {
        self.cleanseUnit(h, 1);
        if (!(self.cfg && self.cfg.noHeal)) {
          self.healUnit(h, Math.round(h.maxHp * 0.12));
        }
        h.tm = Math.min(99, h.tm + 18);
        self.spawnRing(h.x, h.y - 18, '#ffd84a', 10, 54);
      });
    }
    aliveH.forEach(function(h) {
      if (h.relic === 'prime_brand') {
        h.tm = Math.min(99, h.tm + 15);
        self.spawnRing(h.x, h.y - 20, '#ffd84a', 10, 54);
        self.spawnFloat(h.x, h.y - 54, 'КЛЕЙМО +15%', '#ffe866', true);
      }
      if (h.relic === 'ether_eye') {
        h.tm = Math.min(99, h.tm + 30);
        self.addShield(h, Math.round(h.maxHp * 0.14));
        self.spawnFloat(h.x, h.y - 54, '+30% ХОД', '#d64cff', false);
      }
    });
    this.syncHud();
  },

  getDuoMaxUses() {
    if (this.cfg && (this.cfg.isPrologue || this.isRaid || this.isRift)) return 3;
    var hasBoss = Boolean(this.enemies && this.enemies.some(function(e) { return e && e.isBoss; }));
    return hasBoss ? 2 : 1;
  },

  canUseDuoUltimate() {
    if (this.phase !== 'player_input' || (this.fury || 0) < 100 || !this.activeUnit) return false;
    if ((this._duoCdT || 0) > 0 || (this._duoCdTurns || 0) > 0) return false;
    if (this.duoCine || this.duoCutIn || this.eyeClash) return false;
    var usedTot = (this.battleStats && this.battleStats.duosUsed) || 0;
    if (!(this.cfg && this.cfg.isPrologue)) {
      if ((this._duoUsedThisWave || 0) >= 1) return false;
      if (usedTot >= this.getDuoMaxUses()) return false;
    }
    return true;
  },

  addFury(amt) {
    if (!amt || this._inDuo || this.duoCine || this.duoCutIn || this.eyeClash || this.phase === 'duo_cinematic' || this.phase === 'duo_eye_clash') return;
    var isPr = Boolean(this.cfg && this.cfg.isPrologue);
    var usedTot = (this.battleStats && this.battleStats.duosUsed) || 0;
    var hasHeart = this.heroes.some(function(h) { return h.alive && h.relic === 'storm_heart'; });
    var overMul = (this.cfg && this.cfg.dailyOrderId === 'day_overclock') ? 1.35 : 1.0;
    var paceMul = isPr ? 1.0 : (usedTot >= 1 ? 0.42 : 0.62);
    var add = Math.max(1, Math.round(amt * paceMul * (hasHeart ? 1.20 : 1.0) * overMul));
    this.fury = Math.max(0, Math.min(100, (this.fury || 0) + add));
  },

  // === STAGE 4: FORGE HEAT & QUENCH (НАКАЛ И ЗАКАЛКА) ===
  addHeat(amt) {
    if (!amt || amt <= 0) return;
    var prev = this.heat || 0;
    var effAmt = (this.orderId === 'ember') ? Math.round(amt * 1.5) : Math.round(amt);
    this.heat = Math.min(this.heatMax || 100, prev + effAmt);
    if (prev < (this.heatMax || 100) && this.heat >= (this.heatMax || 100)) {
      this.spawnComicWord(this.w * 0.34, this.h * 0.28, 'ЗАКАЛКА ГОТОВА!', '#38e2ff');
      if (FCL.AUDIO && FCL.AUDIO.perfect) FCL.AUDIO.perfect();
    }
  },

  triggerQuench() {
    if (!this.active || this.phase !== 'player_input') return;
    if ((this.heat || 0) < (this.heatMax || 100)) return;
    var aliveH = this.heroes.filter(function(h) { return h.alive; });
    var aliveE = this.enemies.filter(function(e) { return e.alive; });
    if (!aliveH.length || !aliveE.length) return;

    var wasPrimeOverload = Boolean(this.primeOverloadT > 0);
    this.primeOverloadT = 0;
    this.heat = 0;
    this.quenchFlash = 0.65;
    if (this.spawnAnimBurst) this.spawnAnimBurst('anim_forge_quench', this.w * 0.52, this.h * 0.50, Math.min(this.w, this.h) * 0.92, 0.84, 0, 1.0);
    this.impactFlash = 0.52;
    this.shake = 15;
    this.hitStop = 0.085;
    this.speedLinesT = 0.62;
    this.speedLinesCol = '#38e2ff';
    this.arenaGlow = { col: '#38e2ff', life: 0.72, max: 0.72 };
    this.battleStats.quenches = (this.battleStats.quenches || 0) + 1;
    if (this.addStylePoints) this.addStylePoints(18, 'ЗАКАЛКА СТАЛИ!', '#5ceeff');
    if (FCL.AUDIO && FCL.AUDIO.quenchBurst) FCL.AUDIO.quenchBurst();

    var avgAtk = Math.round(aliveH.reduce(function(s, h) { return s + h.atk; }, 0) / aliveH.length);
    var isEmberOrd = (this.orderId === 'ember');
    var charmMul = (this.cardsLv && this.cardsLv.card_order_charm) ? (1.22 + (this.cardsLv.card_order_charm - 1) * 0.04) : 1.0;
    var baseDmg = Math.max(45, Math.round(avgAtk * (isEmberOrd ? 1.73 : 1.28) * charmMul * (wasPrimeOverload ? 1.35 : 1.0)));
    if (charmMul > 1) this.battleStats.cardProcs = (this.battleStats.cardProcs || 0) + 1;
    if (isEmberOrd) this.battleStats.orderProcs = (this.battleStats.orderProcs || 0) + 1;
    var self = this;

    aliveH.forEach(function(h) {
      var shAmt = Math.round(h.maxHp * 0.16);
      self.addShield(h, shAmt);
      self.cleanseUnit(h, 1);
      self.spawnRing(h.x, h.y - 24, '#38e2ff', 10, 62);
      self.spawnFloat(h.x, h.y - 60, '+' + shAmt + ' ЗАКАЛКА', '#78f2ff', false);
    });

    var avgHeroLv = Math.round(aliveH.reduce(function(s, h) { return s + (h.lv || 1); }, 0) / aliveH.length);
    aliveE.forEach(function(foe) {
      var qLg = self.getLevelGapMod ? self.getLevelGapMod({ side: 'hero', lv: avgHeroLv }, foe).dmgMult : 1.0;
      var d = Math.max(12, Math.round(baseDmg * (100 / (100 + foe.def * 0.32)) * qLg));
      self.spawnRing(foe.x, foe.y - 24, '#38e2ff', 14, 96);
      self.spawnBurst(foe.x, foe.y - 28, '#ffd84a', 58);
      self.spawnShards(foe.x, foe.y - 30, '#78f2ff', 8, false, foe.y + 6);
      self.spawnDecal(foe.x, foe.y + 5, 36, 'ice', '#38e2ff');
      self.applyDirectDmg(foe, d, '#78f2ff', 'ЗАКАЛКА!');
      if (foe.alive) {
        self.addStatus(foe, 'break', 2);
        if (isEmberOrd) self.addStatus(foe, 'burn', 2);
        if (foe.isBoss) self.hitBossBreak(foe, wasPrimeOverload ? 1.25 : 1.0, wasPrimeOverload);
      }
    });

    this.spawnComicWord(this.w * 0.50, this.h * 0.30, wasPrimeOverload ? 'РЕЗОНАНС ПЕРВОКУЗНИ!' : 'ЗАКАЛКА СТАЛИ!', wasPrimeOverload ? '#ffd84a' : '#38e2ff');
    if (aliveH.length) this.triggerReactiveBanter(isEmberOrd ? 'order' : 'kill', this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive ? this.activeUnit : aliveH[0], aliveE[0]);
    this.refreshEnemyIntents();
    if (!this.enemies.some(function(e) { return e.alive; })) {
      this.checkWaveEnd();
    } else {
      this.getValidTarget();
      this.syncHud();
    }
  },

  // === STAGE 4: TACTICAL ENEMY INTENT SYSTEM ===
  // === v17.3 (Act 2: 2.3): Honkai: Star Rail / Into the Breach Skill Damage & Break Preview (Pure, 0 side-effects!) ===
  getHeroSkillPreview(actor, skillIdx, target) {
    if (!actor || actor.side !== 'hero' || !actor.alive || !target || !target.alive) return null;
    var sk = actor.skills && actor.skills[skillIdx];
    if (!sk || sk.passive || !sk.mult) return null;
    var skLv = (actor.skillLvs && actor.skillLvs[skillIdx]) || 1;
    var lvScale = 1 + (skLv - 1) * 0.14;
    var atk = actor.atk || 60;
    if (this.getUnitStatus(actor, 'atkUp')) atk *= 1.30;
    if (this.getUnitStatus(actor, 'poison')) atk *= 0.85;
    if (this.getUnitStatus(actor, 'weak')) atk *= 0.75;
    if (this.forgeFlameBuff) atk *= 1.40;
    if (this.comboChain >= 2) atk *= (1 + Math.min(4, this.comboChain - 1) * 0.06);
    if (actor.id === 'morra' && actor.stars >= 2 && this.getMorraMult) atk *= this.getMorraMult(actor);
    if (actor.id === 'hephaestion' && actor.stars >= 2 && this.getHephaestionAlloy) {
      var alP = this.getHephaestionAlloy(actor);
      if (alP > 0) atk *= (1 + alP * 0.08);
    }
    var def = sk.ignoreDef ? 0 : (target.def || 0);
    if (this.getUnitStatus(target, 'break')) def *= 0.50;
    if (this.getUnitStatus(target, 'defUp')) def *= 1.35;
    var mit = 140 / (140 + Math.max(0, def));
    var clsMult = this.getClassMult ? this.getClassMult(actor.cls, target.cls) : 1.0;
    var dmg = atk * sk.mult * lvScale * mit * clsMult;
    if (this.getUnitStatus(target, 'break')) dmg *= 1.28;
    if (target.isBoss && (target.omenBrokenBonusTurns || 0) > 0) dmg *= 1.60;
    if (target.broken) dmg *= 1.50;
    if (this.getUnitStatus(target, 'defUp')) dmg *= 0.78;
    if (sk.comboDetonate && this.getUnitStatus(target, sk.comboDetonate)) dmg *= (sk.comboMult || 1.55);
    if (this.getLevelGapMod) dmg *= this.getLevelGapMod(actor, target).dmgMult;
    dmg = Math.max(8, Math.round(dmg));
    var hitsPhaseGate = false;
    var effDmg = dmg;
    if (target.isBoss && !this.isRaid && !this.isDummy && target.phaseGates && target.phaseGateIdx < target.phaseGates.length) {
      var gHp = Math.max(1, Math.round(target.maxHp * target.phaseGates[target.phaseGateIdx]));
      if (target.hp > gHp && (target.hp - dmg) <= gHp) {
        effDmg = Math.max(1, target.hp - gHp);
        hitsPhaseGate = true;
      }
    }
    var brkPts = (clsMult > 1.0 || sk.timedRing) ? 2 : 1;
    var willBreak = Boolean(target.isBoss && !target.broken && (target.poiseImmuneTurns || 0) <= 0 && target.maxBreak > 0 && target.breakPts <= brkPts);
    var willKill = Boolean(!hitsPhaseGate && effDmg >= (target.hp + (target.shield || 0)));
    return { dmg: effDmg, rawDmg: dmg, willBreak: willBreak, willKill: willKill, hitsPhaseGate: hitsPhaseGate, skillIdx: skillIdx };
  },

  computeEnemyIntent(enemy) {
    if (!enemy || !enemy.alive || !enemy.skills || !enemy.skills.length) {
      if (enemy) enemy.intent = null;
      return null;
    }
    var aliveH = this.heroes.filter(function(h) { return h.alive; });
    if (!aliveH.length) { enemy.intent = null; return null; }

    var pickIdx = 0;
    for (var i = enemy.skills.length - 1; i >= 0; i--) {
      var candSk = enemy.skills[i];
      if (!candSk) continue;
      if (candSk.phase2Only && !enemy.enraged) continue;
      if ((enemy.cds[i] || 0) <= 0) { pickIdx = i; break; }
    }
    var sk = enemy.skills[pickIdx];
    var isSupport = Boolean(sk.shieldPct && !sk.mult);
    var isAoe = Boolean(sk.aoe);
    var hasDebuff = Boolean(sk.apply && sk.apply.id);

    var taunter = aliveH.find(function(h) { return h.statuses.some(function(s) { return s.id === 'taunt'; }); });
    var tgt = null;
    if (isSupport || isAoe) {
      tgt = null;
    } else if (taunter) {
      tgt = taunter;
    } else if (enemy.intent && enemy.intent.targetUid) {
      tgt = aliveH.find(function(h) { return h.uid === enemy.intent.targetUid; }) || null;
    }
    if (!isSupport && !isAoe && !tgt) {
      tgt = aliveH[Math.floor(Math.random() * aliveH.length)];
    }

    var kind = 'atk';
    var lbl = 'УДАР';
    var col = '#ffb838';
    if (isSupport) {
      kind = 'shield'; lbl = 'ЩИТ'; col = '#38e2ff';
    } else if (enemy.isBoss && sk.phase2Only) {
      kind = 'boss_ult'; lbl = 'ЯРОСТЬ АОЕ'; col = '#ff1f4a';
    } else if (enemy.isBoss && pickIdx > 0) {
      kind = 'boss_ult'; lbl = isAoe ? 'УЛЬТА АОЕ' : 'УЛЬТА'; col = '#ff3b30';
    } else if (isAoe) {
      kind = 'aoe'; lbl = 'ВСЕМ'; col = '#ff6e24';
    } else if (hasDebuff) {
      var stId = sk.apply && sk.apply.id;
      var stMap = {
        burn:   { l: 'ОЖОГ',     c: '#ff7b1c' },
        freeze: { l: 'МОРОЗ',    c: '#5ceeff' },
        break:  { l: 'ПРОЛОМ',   c: '#ff4f62' },
        poison: { l: 'ЯД',       c: '#5cff9d' },
        stun:   { l: 'СТАН',     c: '#ffe066' },
        mark:   { l: 'МЕТКА',    c: '#ffcf54' },
        weak:   { l: 'СЛАБОСТЬ', c: '#b88cff' }
      };
      var stInfo = stMap[stId] || { l: 'ПРОКЛЯТИЕ', c: '#d678ff' };
      kind = 'debuff'; lbl = stInfo.l; col = stInfo.c;
    }

    var estDmg = 0;
    var estShield = 0;
    if (isSupport && sk.shieldPct) {
      estShield = Math.max(20, Math.round((enemy.maxHp || 300) * sk.shieldPct));
    } else if (sk.mult) {
      var refDef = tgt || aliveH[0];
      estDmg = this.estimateEnemyIntentDmg(enemy, sk, refDef);
    }

    var isLethal = false;
    var lethalUids = [];
    if (!isSupport && estDmg > 0) {
      if (isAoe) {
        for (var li = 0; li < aliveH.length; li++) {
          var lh = aliveH[li];
          var lDmg = this.estimateEnemyIntentDmg(enemy, sk, lh);
          if (lDmg >= (lh.hp + (lh.shield || 0))) {
            isLethal = true;
            lethalUids.push(lh.uid);
          }
        }
      } else if (tgt) {
        if (estDmg >= (tgt.hp + (tgt.shield || 0))) {
          isLethal = true;
          lethalUids.push(tgt.uid);
        }
      }
    }

    var tgtShort = (tgt && tgt.name) ? (tgt.name.length > 9 ? (tgt.name.slice(0, 8) + '.') : tgt.name) : '';
    enemy.intent = {
      pickIdx: pickIdx,
      skName: sk.name || '',
      kind: kind,
      lbl: lbl,
      col: col,
      aoe: isAoe,
      isSupport: isSupport,
      estDmg: estDmg,
      estShield: estShield,
      isLethal: isLethal,
      lethalUids: lethalUids,
      targetUid: tgt ? tgt.uid : null,
      targetShort: tgtShort
    };
    return enemy.intent;
  },

  estimateEnemyIntentDmg(attacker, sk, defender) {
    if (!attacker || !sk || !sk.mult || !defender) return 0;
    var atk = attacker.atk || 60;
    if (this.getUnitStatus(attacker, 'atkUp')) atk *= 1.30;
    if (this.getUnitStatus(attacker, 'poison')) atk *= 0.85;
    var def = sk.ignoreDef ? 0 : (defender.def || 0);
    if (attacker.side === 'enemy' && defender.side === 'hero' && this.cfg && this.cfg.towerFloor >= 21) {
      def *= (this.cfg.towerFloor >= 26 ? 0.55 : 0.75);
    }
    if (this.getUnitStatus(defender, 'break')) def *= 0.50;
    if (this.getUnitStatus(defender, 'defUp')) def *= 1.35;
    if (defender.side === 'hero' && defender.id === 'bastion' && defender.stars >= 2) def *= 1.15;
    var mitigation = 140 / (140 + Math.max(0, def));
    var clsMult = this.getClassMult(attacker.cls, defender.cls);
    var dmg = atk * sk.mult * mitigation * clsMult;
    if (this.getUnitStatus(defender, 'break')) dmg *= 1.28;
    if (this.getUnitStatus(defender, 'defUp')) dmg *= 0.78;
    if (defender.side === 'hero' && defender.relic === 'titan_shield') dmg *= 0.88;
    if (this.getLevelGapMod) dmg *= this.getLevelGapMod(attacker, defender).dmgMult;
    return Math.max(12, Math.round(dmg));
  },

  refreshEnemyIntents() {
    var self = this;
    for (var i = 0; i < this.enemies.length; i++) {
      var en = this.enemies[i];
      if (en && en.alive) self.computeEnemyIntent(en);
      else if (en) en.intent = null;
    }
  },

  // === STAGE 4: INTERACTIVE BOSS WEAK ZONES ===
  maybeSpawnWeakZone() {
    if (this.weakZone && this.weakZone.life > 0) return;
    var boss = this.enemies.find(function(e) { return e.alive && e.isBoss && !e.broken; });
    if (!boss) return;
    if (this.weakZoneCd > 0) {
      this.weakZoneCd--;
      return;
    }
    this.spawnWeakZone(boss);
  },

  spawnWeakZone(boss) {
    if (!boss || !boss.alive || !boss.isBoss || boss.broken) return;
    var spots = [
      { rx: -0.04, ry: -0.46, label: 'ЯДРО БРОНИ' },
      { rx: -0.22, ry: -0.58, label: 'ТРЕЩИНА ЩИТА' },
      { rx: 0.14,  ry: -0.34, label: 'РУНА РАЗЛОМА' }
    ];
    var pick = spots[Math.floor(Math.random() * spots.length)];
    this.weakZone = {
      uid: boss.uid,
      rx: pick.rx,
      ry: pick.ry,
      label: pick.label,
      col: '#ff4738',
      life: 5.5,
      max: 5.5
    };
    this.weakZoneCd = (this.orderId === 'eclipse') ? 1 : 2;
  },

  getWeakZoneScreenPos(wz) {
    if (!wz) return null;
    var boss = this.enemies.find(function(e) { return e.alive && e.uid === wz.uid; });
    if (!boss || boss.broken) return null;
    var dScale = boss.depthScale || 1.0;
    var sprSize = Math.round(138 * dScale);
    var ux = boss.x + (boss.ox || 0);
    var uy = boss.y + (boss.oy || 0) + (boss.airY || 0);
    return {
      boss: boss,
      x: ux + sprSize * wz.rx,
      y: uy + sprSize * wz.ry,
      r: Math.max(22, Math.round(sprSize * 0.18))
    };
  },

  triggerWeakZoneHit(wz, boss, wx, wy) {
    this.weakZone = null;
    var isEclOrd = (this.orderId === 'eclipse');
    this.weakZoneCd = isEclOrd ? 1 : 2;
    var aliveH = this.heroes.filter(function(h) { return h.alive; });
    var avgAtk = aliveH.length ? Math.round(aliveH.reduce(function(s, h) { return s + h.atk; }, 0) / aliveH.length) : 180;
    var eyeMul = (this.cardsLv && this.cardsLv.card_eclipse_eye) ? (1.25 + (this.cardsLv.card_eclipse_eye - 1) * 0.05) : 1.0;
    var rawDmg = Math.min(Math.round(boss.maxHp * (isEclOrd ? 0.125 : 0.10) * eyeMul), Math.round(avgAtk * (isEclOrd ? 3.0 : 2.4) * eyeMul));
    var dmg = Math.max(85, rawDmg);
    if (eyeMul > 1) {
      var selfEye = this;
      aliveH.forEach(function(hh) { if (!selfEye.cfg || !selfEye.cfg.noHeal) selfEye.healUnit(hh, Math.round(hh.maxHp * 0.07)); });
      this.battleStats.cardProcs = (this.battleStats.cardProcs || 0) + 1;
      this.spawnFloat(wx, wy - 62, 'ОКО ЗАТМЕНИЯ: +ХИЛ!', '#d978ff', false);
    }

    this.battleStats.weakHits = (this.battleStats.weakHits || 0) + 1;
    if (this.addStylePoints) this.addStylePoints(15, 'ПРОБОЙ ЯДРА!', '#ffd84a');
    this.impactFlash = 0.44;
    this.shake = 12;
    this.hitStop = 0.065;
    this.speedLinesT = 0.42;
    this.speedLinesCol = '#ffd84a';
    if (FCL.AUDIO && FCL.AUDIO.weakHit) FCL.AUDIO.weakHit(this.unitPan(boss));

    this.spawnRing(wx, wy, '#ffd84a', 12, 86);
    this.spawnBurst(wx, wy, '#ff5424', 56);
    this.spawnImpactNeedle(wx, wy, '#ffd84a', 1.35, -0.35);
    this.triggerDarkestSpot(this.activeUnit ? this.activeUnit.x : this.w * 0.28, this.activeUnit ? this.activeUnit.y - 38 : this.h * 0.62, wx, wy, '#ffd84a', 0.26);
    this.spawnShards(wx, wy, '#ffd84a', 10, true, boss.y + 6);
    this.applyDirectDmg(boss, dmg, '#ffd84a', 'УЯЗВИМОСТЬ!');
    if (boss.alive && boss.omen && this.advanceBossOmen) {
      this.advanceBossOmen(boss, 'hits', 1);
      if (boss.omen) this.advanceBossOmen(boss, 'crit', 1);
    }
    this.hitBossBreak(boss, 1.25, true);
    if (isEclOrd) {
      if (boss.alive && !boss.broken) this.hitBossBreak(boss, 1.0, false);
      this.battleStats.orderProcs = (this.battleStats.orderProcs || 0) + 1;
      this.spawnFloat(wx, wy - 44, 'ЗАТМЕНИЕ: +18 ЯРОСТЬ!', '#d978ff', false);
    }
    this.addHeat(22);
    this.addFury(isEclOrd ? 34 : 16);
    this.forgeCharge = Math.min(this.forgeMax, this.forgeCharge + 1);
    this.spawnComicWord(wx, wy - 28, 'ПРОБОЙ ЯДРА!', '#ffd84a');
    if (aliveH.length) this.triggerReactiveBanter(isEclOrd ? 'order' : 'crit', this.activeUnit && this.activeUnit.side === 'hero' && this.activeUnit.alive ? this.activeUnit : aliveH[0], boss);
    this.refreshEnemyIntents();
    if (!this.enemies.some(function(e) { return e.alive; })) {
      this.checkWaveEnd();
    } else {
      this.getValidTarget();
      this.syncHud();
    }
  },

  useForgeBlessing(blessingId) {
    if (this.phase !== 'player_input' || this.forgeCharge < this.forgeMax || !this.activeUnit) return;
    this.forgeCharge = this.hasRelicSet('set_prime') ? 1 : 0;
    if (this.hasRelicSet('set_prime')) {
      if (this.spireLv >= 3) this.addFury(10);
      this.spawnFloat(this.w * 0.28, this.h * 0.36, 'ПЕРВЫЙ ГОРН! +1 ЗАРЯД', '#ffd84a', true);
      if (FCL.AUDIO && FCL.AUDIO.resonance) FCL.AUDIO.resonance(-0.15);
    }
    FCL.STATE.meta.stats.forgeUses = (FCL.STATE.meta.stats.forgeUses || 0) + 1;
    FCL.STATE.save();
    FCL.AUDIO.forge();
    if (this.spawnAnimBurst) this.spawnAnimBurst('anim_forge_quench', this.w * 0.42, this.h * 0.52, Math.min(this.w, this.h) * 0.72, 0.72, 0, 0.92);
    var self = this;
    var blCfg = FCL.CONFIG.FORGE_BLESSINGS.find(function(b) { return b.id === blessingId; });
    if (blCfg) {
      if (!this._forgeCutInShown) {
        this._forgeCutInShown = true;
        this.triggerCutIn(this.activeUnit.asset, blCfg.name, blCfg.col);
      } else {
        this.skillTag = { actor: 'ГОРН', text: blCfg.name, col: blCfg.col || '#ffd84a', side: 'hero', life: 0.90, max: 0.90 };
      }
      this.setCamFocus(this.activeUnit.x, this.activeUnit.y - 20, 1.08);
      setTimeout(function() { FCL.BATTLE.camZoomTarget = 1; }, 450);
    }
    if (blessingId === 'flame') {
      this.forgeFlameBuff = true;
      this.spawnRing(this.activeUnit.x, this.activeUnit.y, '#ff7b1c', 16, 76);
      this.spawnComicWord(this.activeUnit.x, this.activeUnit.y - 58, 'ЗАКАЛКА!', '#ff9436');
    } else if (blessingId === 'aegis') {
      this.heroes.forEach(function(h) {
        if (!h.alive) return;
        self.addShield(h, Math.round(h.maxHp * 0.24));
        self.cleanseUnit(h, 1);
        self.spawnRing(h.x, h.y, '#5ceeff', 14, 62);
      });
      this.spawnComicWord(this.w * 0.24, this.h * 0.44, 'ЭГИДА ГОРНА!', '#5ceeff');
    } else if (blessingId === 'anvil') {
      this.heroes.forEach(function(h) {
        if (!h.alive) return;
        h.tm = Math.min(99, h.tm + 40);
        self.addStatus(h, 'atkUp', 2);
        self.spawnRing(h.x, h.y, '#ffe066', 14, 64);
      });
      this.spawnComicWord(this.w * 0.24, this.h * 0.44, 'НАКОВАЛЬНЯ!', '#ffe066');
    } else if (blessingId === 'rift') {
      this.heroes.forEach(function(h) {
        if (!h.alive) return;
        for (var c = 0; c < h.cds.length; c++) if (h.cds[c] > 0) h.cds[c]--;
        self.spawnRing(h.x, h.y - 14, '#d63bff', 12, 58);
      });
      this.enemies.forEach(function(e) {
        if (!e.alive) return;
        e.statuses = e.statuses.filter(function(s) { return s.id !== 'atkUp' && s.id !== 'defUp' && s.id !== 'taunt'; });
        e.shield = 0;
        self.spawnBolt(self.w * 0.5, 24, e.x, e.y - 24, '#d63bff');
        self.applyDirectDmg(e, Math.round(e.maxHp * 0.14) + 65, '#e87cff', 'РАЗЛОМ!');
      });
      this.spawnComicWord(this.w * 0.62, this.h * 0.36, 'РАЗЛОМ!', '#d63bff');
      this.checkWaveEnd();
    }
    FCL.UI.closeForgeModal();
    this.syncHud();
  }
});
