// === js/battle/renderer-overlays.js (v24 — Extracted from js/battle/renderer.js) ===
window.FCL = window.FCL || {};
FCL.BATTLE = FCL.BATTLE || {};
Object.assign(FCL.BATTLE, {
  renderEnemyIntent(ctx, u, bx, by, bw, w) {
    var it = u.intent;
    if (!it) return null;
    var uiSc = Math.max(1, Math.min(1.55, (this.h || 360) / 460));
    var isLethal = Boolean(it.isLethal);
    var isUrgent = isLethal || ((it.kind === 'boss_ult' || it.kind === 'aoe') ? (u.tm >= 45) : (u.tm >= 72));
    var pulse = isUrgent ? (0.86 + Math.sin(this.t * (isLethal ? 13 : 10)) * 0.14) : 0.96;
    var valPart = it.estDmg > 0 ? (' ~' + it.estDmg + (isLethal ? '!' : '')) : (it.estShield > 0 ? (' +' + it.estShield) : '');
    // Compact target label on tight viewports or when threat arc already points directly at target
    var tName = it.targetShort || '';
    if (tName && this.enemies && this.enemies.length >= 3 && !u.isBoss) {
      tName = '';
    } else if (tName && (w < 680 || (this.enemies && this.enemies.length >= 3))) {
      tName = (w < 480 && u.tm >= 62) ? '' : (tName.length > 10 ? tName.slice(0, 10) : tName);
    }
    var txt = it.lbl + valPart + (tName ? (' • ' + tName) : '');
    var fSz = Math.round(9.0 * uiSc);
    var pH = Math.round(16 * uiSc);
    ctx.save();
    ctx.font = '900 ' + fSz + 'px "FCNarrow", sans-serif';
    var tw = ctx.measureText(txt).width;
    var icoPad = Math.round(16.5 * uiSc);
    var maxW = Math.round((w < 500 ? 128 : 168) * uiSc);
    var pw = Math.max(Math.round(62 * uiSc), Math.min(maxW, Math.ceil(tw + icoPad + 9 * uiSc)));
    var rightSafe = (w >= 640 && !this.isPrologue) ? Math.round(w * 0.095) : 10;
    var px = Math.max(10, Math.min(w - pw - rightSafe, Math.round(bx + bw * 0.5 - pw * 0.5)));
    var _bossBarEl = document.getElementById('bat-boss-bar');
    var _bossBarBot = (_bossBarEl && _bossBarEl.offsetHeight > 0) ? (_bossBarEl.getBoundingClientRect().bottom || 68) : 68;
    var minPy = Math.max(Math.round(_bossBarBot + 6 + pH * 0.5), Math.round(74 * uiSc));
    var py = u.isBoss ? Math.max(minPy, by - Math.round(30 * uiSc)) : Math.max(minPy, by - Math.round(18 * uiSc));

    // v9.1.2 Exhaustive Zero-Overlap Pill Resolver (guarantees 0 collisions on 800x360, 640x360 & 360x640!)
    if (!this._intentRects) this._intentRects = [];
    var padX = 6, padY = 5;
    var stepY = pH + padY + 2;
    var maxPy = Math.max(minPy + stepY, (this.h || 360) - 86);
    var overlapsAny = function(tx, ty) {
      for (var ri = 0; ri < this._intentRects.length; ri++) {
        var r0 = this._intentRects[ri];
        var ox = Math.min(tx + pw + padX, r0.right) - Math.max(tx - padX, r0.left);
        var oy = Math.min(ty + pH * 0.5 + padY, r0.bottom) - Math.max(ty - pH * 0.5 - padY, r0.top);
        if (ox > 0 && oy > 0) return true;
      }
      return false;
    }.bind(this);
    if (overlapsAny(px, py)) {
      var placed = false;
      var dyTry = [0, -stepY, stepY, -stepY * 2, stepY * 2, -stepY * 3, stepY * 3, -stepY * 4, stepY * 4];
      var dxTry = [0, -Math.round(pw * 0.45), Math.round(pw * 0.45), -Math.round(pw * 0.85), Math.round(pw * 0.85)];
      for (var dxi = 0; dxi < dxTry.length && !placed; dxi++) {
        var cxP = Math.max(10, Math.min(w - pw - rightSafe, px + dxTry[dxi]));
        for (var dyi = 0; dyi < dyTry.length; dyi++) {
          var cyP = py + dyTry[dyi];
          if (cyP < minPy || cyP > maxPy) continue;
          if (!overlapsAny(cxP, cyP)) {
            px = cxP;
            py = cyP;
            placed = true;
            break;
          }
        }
      }
    }
    var rect = { left: px, top: py - pH * 0.5, right: px + pw, bottom: py + pH * 0.5, cx: px + pw * 0.5 };
    this._intentRects.push(rect);

    ctx.globalAlpha = pulse;
    this.roundRect(ctx, px, py - pH * 0.5, pw, pH, pH * 0.5);
    ctx.fillStyle = isLethal ? 'rgba(148, 12, 22, 0.96)' : ((it.kind === 'boss_ult') ? 'rgba(110, 16, 22, 0.94)' : 'rgba(16, 10, 8, 0.92)');
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, (isLethal ? 2.0 : 1.5) * uiSc);
    ctx.strokeStyle = isLethal ? '#ff3348' : (it.col || '#ffb838');
    ctx.stroke();
    var ix = px + Math.round(9.0 * uiSc);
    var ir = 3.6 * uiSc;
    ctx.fillStyle = isLethal ? '#fff27a' : (it.col || '#ffb838');
    ctx.beginPath();
    if (isLethal) {
      // High-alert lethal danger diamond + exclamation spike
      ctx.moveTo(ix, py - ir * 1.25); ctx.lineTo(ix + ir * 1.1, py);
      ctx.lineTo(ix, py + ir * 1.25); ctx.lineTo(ix - ir * 1.1, py);
    } else if (it.kind === 'shield') {
      ctx.moveTo(ix, py - ir); ctx.lineTo(ix + ir, py - ir * 0.35);
      ctx.lineTo(ix + ir * 0.72, py + ir * 0.75); ctx.lineTo(ix, py + ir * 1.1);
      ctx.lineTo(ix - ir * 0.72, py + ir * 0.75); ctx.lineTo(ix - ir, py - ir * 0.35);
    } else if (it.kind === 'boss_ult' || it.kind === 'aoe') {
      for (var k = 0; k < 8; k++) {
        var ka = k * Math.PI * 0.25;
        var kr = (k % 2 === 0) ? ir * 1.25 : ir * 0.52;
        if (k === 0) ctx.moveTo(ix + Math.cos(ka) * kr, py + Math.sin(ka) * kr);
        else ctx.lineTo(ix + Math.cos(ka) * kr, py + Math.sin(ka) * kr);
      }
    } else if (it.kind === 'debuff') {
      ctx.arc(ix, py, ir * 0.92, 0, Math.PI * 2);
    } else {
      ctx.moveTo(ix + ir * 1.1, py); ctx.lineTo(ix - ir * 0.7, py - ir * 0.85);
      ctx.lineTo(ix - ir * 0.25, py); ctx.lineTo(ix - ir * 0.7, py + ir * 0.85);
    }
    ctx.closePath();
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isLethal ? '#fff28a' : ((it.kind === 'boss_ult') ? '#ffe878' : '#fff5e0');
    ctx.fillText(txt, px + icoPad, py + 0.5, pw - icoPad - 6);
    ctx.restore();
    return rect;
  },

  // v9.1 Imminent Enemy Threat Arcs (TM >= 62%: pulsing arc to targeted hero, or crimson AOE ring under squad)
  renderEnemyThreatArcs(ctx, w, h) {
    if (this.phase !== 'running' && this.phase !== 'player_input') return;
    if (this.bossIntro || this.duoCutIn || this.duoCine) return;
    var aoeWarn = false;
    var aoeCol = '#ff4830';
    var self = this;

    for (var i = 0; i < this.enemies.length; i++) {
      var en = this.enemies[i];
      if (!en || !en.alive || !en.intent) continue;
      var it = en.intent;
      var minTm = it.isLethal ? 45 : 62;
      if (en.tm < minTm) continue;
      if (this.getUnitStatus(en, 'stun') || this.getUnitStatus(en, 'freeze')) continue;
      if (it.isSupport) continue;
      var urg = Math.max(0, Math.min(1, (en.tm - minTm) / (100 - minTm)));
      var pulse = (it.isLethal ? 0.64 : 0.52) + Math.sin(this.t * (it.isLethal ? 12 : 9) + i) * 0.22;

      if (it.aoe || it.kind === 'boss_ult') {
        aoeWarn = true;
        if (it.kind === 'boss_ult') aoeCol = '#ff2e3b';
      }
      if (it.targetUid) {
        var tgt = this.heroes.find(function(hh) { return hh.alive && hh.uid === it.targetUid; });
        if (tgt) {
          var x0 = en.x - (en.isBoss ? 26 : 16);
          var y0 = en.y - (en.isBoss ? 54 : 38);
          var x1 = tgt.x + 12;
          var y1 = tgt.y - 34;
          var cx = (x0 + x1) * 0.5;
          var cy = Math.min(y0, y1) - Math.max(26, Math.abs(x0 - x1) * 0.16);
          ctx.save();
          // Dark ink backing curve for razor readability over bright floors
          ctx.globalAlpha = (0.28 + urg * 0.34) * pulse;
          ctx.strokeStyle = '#090406';
          ctx.lineWidth = 4.6;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = this.t * 42;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(cx, cy, x1, y1);
          ctx.stroke();
          // Colored threat curve (bright crimson on lethal incoming hit!)
          ctx.globalAlpha = (0.50 + urg * 0.44) * pulse;
          ctx.strokeStyle = it.isLethal ? '#ff263d' : (it.col || '#ff6830');
          ctx.lineWidth = it.isLethal ? 2.8 : 2.2;
          ctx.stroke();
          ctx.setLineDash([]);
          // Traveling threat chevron spark along the arc
          var tr = (this.t * 1.35 + i * 0.33) % 1;
          var inv = 1 - tr;
          var px = inv * inv * x0 + 2 * inv * tr * cx + tr * tr * x1;
          var py = inv * inv * y0 + 2 * inv * tr * cy + tr * tr * y1;
          var dx = 2 * inv * (cx - x0) + 2 * tr * (x1 - cx);
          var dy = 2 * inv * (cy - y0) + 2 * tr * (y1 - cy);
          ctx.translate(px, py);
          ctx.rotate(Math.atan2(dy, dx));
          ctx.fillStyle = '#fff5cc';
          ctx.strokeStyle = '#090406';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(6, 0); ctx.lineTo(-4, -3.6); ctx.lineTo(-2, 0); ctx.lineTo(-4, 3.6);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();

          // Subtle ground warning ring under targeted hero (double crimson ring on lethal danger!)
          ctx.save();
          ctx.globalAlpha = (0.36 + urg * 0.40) * pulse;
          ctx.strokeStyle = it.isLethal ? '#ff263d' : (it.col || '#ff6830');
          ctx.lineWidth = it.isLethal ? 2.6 : 2.0;
          ctx.beginPath();
          ctx.ellipse(tgt.x, tgt.y + 5, 34 + Math.sin(this.t * 8) * 2.5, 10.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (it.isLethal) {
            ctx.strokeStyle = '#fff27a';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(tgt.x, tgt.y + 5, 41 + Math.sin(this.t * 11) * 3.0, 12.8, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // v17.2 (2.2): Pulsing Crimson Cataclysm Floor Danger Arc when any alive Boss is charging an Omen!
    for (var oi = 0; oi < this.enemies.length; oi++) {
      var ob = this.enemies[oi];
      if (!ob || !ob.alive || !ob.isBoss || !ob.omen) continue;
      aoeWarn = true;
      aoeCol = '#ff223a';
      var oPulse = 0.55 + 0.45 * Math.sin(this.t * 10.0);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.24 + oPulse * 0.22;
      ctx.strokeStyle = '#ff223a';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(ob.x - w * 0.18, ob.y + 8, w * 0.34, h * 0.14, 0, Math.PI * 0.55, Math.PI * 1.48);
      ctx.stroke();
      ctx.globalAlpha = 0.32 + oPulse * 0.28;
      ctx.strokeStyle = ob.omen.col || '#ffd84a';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([12, 8]);
      ctx.lineDashOffset = -this.t * 54;
      ctx.beginPath();
      ctx.ellipse(ob.x - w * 0.18, ob.y + 8, w * 0.31, h * 0.125, 0, Math.PI * 0.58, Math.PI * 1.44);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Imminent AOE / Boss Ultimate Crimson Floor Warning Rings under alive squad
    if (aoeWarn) {
      var ap = 0.38 + Math.sin(this.t * 11) * 0.22;
      ctx.save();
      this.heroes.forEach(function(h) {
        if (!h.alive) return;
        ctx.globalAlpha = ap;
        ctx.strokeStyle = '#090406';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y + 5, 38 + Math.sin(self.t * 9) * 3, 11.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = aoeCol;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      });
      ctx.restore();
    }
  },

  // === v17.3 (Act 2: 2.4): Clickable Phase 2 Boss Elemental Totem Renderer (0 shadowBlur, 60 FPS!) ===
  renderBossTotem(ctx, w, h) {
    var bt = this.bossTotem;
    if (!bt || bt.hp <= 0 || this.phase === 'boss_intro' || this.phase === 'boss_phase2' || this.phase === 'finisher' || this.phase === 'ended' || this.duoCine || this.eyeClash) return;
    var t = bt.t || this.t || 0;
    var bob = Math.sin(t * 3.8) * 3.5;
    var tx = bt.x, ty = bt.y;
    var st = this.getGlowStamp(bt.col, null);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.beginPath(); ctx.ellipse(tx, ty + 4, 24, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.42 + 0.18 * Math.sin(t * 5.2);
    ctx.drawImage(st, tx - 38, ty - 54 + bob, 76, 76);
    ctx.strokeStyle = bt.col;
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.ellipse(tx, ty + 4, 28 + Math.sin(t * 6) * 2, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    if (!this.drawAnimSheet4x2(ctx, 'anim_boss_totem', tx, ty - 28 + bob, 72, 72, 9, t, 1.0, false, 0, 0)) {
      ctx.save();
      ctx.translate(tx, ty - 26 + bob);
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(13, -8); ctx.lineTo(10, 18); ctx.lineTo(0, 24); ctx.lineTo(-10, 18); ctx.lineTo(-13, -8); ctx.closePath();
      ctx.fillStyle = bt.hitFlash > 0 ? '#ffffff' : '#1b1122';
      ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = bt.col; ctx.stroke();
      ctx.restore();
    } else if (bt.hitFlash > 0) {
      this.drawAnimSheet4x2(ctx, 'anim_boss_totem', tx, ty - 28 + bob, 76, 76, 9, t, Math.min(0.85, bt.hitFlash * 2.2), true, 0, 0);
    }

    var pTxt = 'ТАП! ' + bt.shortLbl;
    ctx.font = '900 8.5px "FCNarrow", sans-serif';
    var pw = Math.max(72, Math.ceil(ctx.measureText(pTxt).width + 14));
    var px = Math.max(8, Math.min(w - pw - 8, Math.round(tx - pw * 0.5)));
    var py = Math.round(ty - 66 + bob);
    this.roundRect(ctx, px, py, pw, 15, 5);
    ctx.fillStyle = 'rgba(18, 9, 26, 0.92)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = bt.col2 || '#ffe878';
    ctx.stroke();
    ctx.fillStyle = '#fff8dc';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(pTxt, px + pw * 0.5, py + 7.8);

    for (var hi = 0; hi < bt.maxHp; hi++) {
      var hx = tx - 7 + hi * 14;
      var hy = py + 19;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 3.8); ctx.lineTo(hx + 3.8, hy); ctx.lineTo(hx, hy + 3.8); ctx.lineTo(hx - 3.8, hy);
      ctx.closePath();
      ctx.fillStyle = hi < bt.hp ? bt.col : '#2a1824';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    }
    ctx.restore();
  },

  renderWeakZone(ctx) {
    var wz = this.weakZone;
    var wp = this.getWeakZoneScreenPos(wz);
    if (!wp) return;
    var frac = Math.max(0, Math.min(1, wz.life / wz.max));
    var pulse = 1 + Math.sin(this.t * 12) * 0.12;
    var r = wp.r * pulse;
    ctx.save();
    ctx.translate(wp.x, wp.y);

    var stW = this.getGlowStamp('rgba(255,232,120,0.75)', 'rgba(255,64,36,0.42)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(stW, -r * 1.45, -r * 1.45, r * 2.9, r * 2.9);
    ctx.globalCompositeOperation = 'source-over';

    var drawnWz = this.drawAnimSheet4x2(ctx, 'anim_weak_zone', 0, 0, r * 2.95, r * 2.95, 11, this.t, 0.96, true, 0, this.t * 0.45);
    if (!drawnWz) {
      ctx.save();
      ctx.rotate(this.t * 2.2);
      ctx.strokeStyle = '#ff4c36';
      ctx.lineWidth = 2.2;
      for (var k = 0; k < 4; k++) {
        var a = k * Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r * 0.48), Math.sin(a) * (r * 0.48));
        ctx.lineTo(Math.cos(a) * (r * 1.24), Math.sin(a) * (r * 1.24));
        ctx.stroke();
      }
      ctx.restore();
    }
    // Crisp countdown progress arc so player reads exact tap window
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.06, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
    ctx.strokeStyle = '#ffd84a';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    var tagW = 68;
    this.roundRect(ctx, -tagW * 0.5, r + 4, tagW, 14, 7);
    ctx.fillStyle = 'rgba(20, 8, 6, 0.94)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#ffd84a';
    ctx.stroke();
    ctx.font = '900 8px "FCSerif", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe866';
    ctx.fillText('ТАП: ЯДРО!', 0, r + 11.2);
    ctx.restore();
  },

  // v18.1.2 Zone 3: Single-Slot Screen-Space REAL Forged Art Event Banner (combat_event_banner.webp!)
  renderCombatEventBanner(ctx, w, h) {
    var ev = this.eventBanner;
    if (!ev || ev.life <= 0) return;
    if (this.cutIn || this.duoCutIn || this.bossIntro || this.bannerT > 0.05 ||
        this.phase === 'boss_phase2' || this.phase === 'duo_eye_clash' ||
        this.phase === 'duo_cinematic' || this.phase === 'finisher') return;
    var p = 1 - ev.life / Math.max(0.01, ev.max);
    var pop = p < 0.14 ? (0.80 + (p / 0.14) * 0.24) : (p < 0.26 ? (1.04 - ((p - 0.14) / 0.12) * 0.04) : 1.0);
    var a = p < 0.10 ? (p / 0.10) : (p > 0.74 ? Math.max(0, (1 - p) / 0.26) : 1);
    var accent = ev.col || '#e6b24a';
    var bossTopObj = (this.enemies && this.phase !== 'boss_intro') ? this.enemies.find(function(e) { return e && e.alive && e.isBoss; }) : null;
    var hasBossTop = Boolean(bossTopObj);
    var hasBossParts = Boolean(bossTopObj && bossTopObj.parts && bossTopObj.parts.length);
    var hasSkillTop = Boolean(this.skillTag && this.skillTag.life > 0);
    var bossBaseY = hasBossParts ? 134 : 114;
    var cy = hasBossTop ? (hasSkillTop ? (bossBaseY + 32) : bossBaseY) : (hasSkillTop ? 104 : 68);
    cy = Math.min(Math.round(h * 0.44), cy);

    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '900 11.5px "FCSerif", Georgia, serif';
    var txt = String(ev.text || '').toUpperCase();
    var tw = ctx.measureText(txt).width;
    var bImg = this.imgs && this.imgs.ui_combat_banner;
    ctx.translate(w * 0.50, cy - p * 3);
    ctx.scale(pop, pop);

    if (bImg && bImg.complete && bImg.naturalWidth > 0) {
      var drawW = Math.min(w * 0.44, Math.max(198, tw + 86));
      var drawH = Math.max(38, Math.min(54, Math.round(drawW * (bImg.naturalHeight / bImg.naturalWidth))));
      var gSt = this.getGlowStamp(accent, null);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.26;
      ctx.drawImage(gSt, -drawW * 0.52, -drawH * 0.65, drawW * 1.04, drawH * 1.3);
      ctx.restore();
      ctx.drawImage(bImg, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#070403';
      ctx.strokeText(txt, 0, 0.5, drawW * 0.64);
      ctx.fillStyle = accent === '#ffffff' ? '#fff6dc' : accent;
      ctx.fillText(txt, 0, 0.5, drawW * 0.64);
    } else {
      var hw = Math.min(w * 0.34, Math.max(72, tw * 0.5 + 26));
      var hh = 13.5, cut = 9;
      ctx.beginPath();
      ctx.moveTo(-hw + cut, -hh); ctx.lineTo(hw - cut, -hh); ctx.lineTo(hw, 0);
      ctx.lineTo(hw - cut, hh); ctx.lineTo(-hw + cut, hh); ctx.lineTo(-hw, 0);
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 10, 8, 0.95)'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = accent; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.0; ctx.strokeStyle = '#080404';
      ctx.strokeText(txt, 0, 0.5, hw * 2 - 24);
      ctx.fillStyle = '#fff5dc';
      ctx.fillText(txt, 0, 0.5, hw * 2 - 24);
    }
    ctx.restore();
  },

  renderForgeCallouts(ctx) {
    // Legacy compatibility no-op: Zone 3 banners render in screen space via renderCombatEventBanner()
  },

});
