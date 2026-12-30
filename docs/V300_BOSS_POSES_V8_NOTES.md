# Forge of Colossi v3.0.0 — Boss Pose Pack & Animation Showcase v8 (Cumulative Patch)

## Applied on top of clean `Forge_of_Colossi_v3_0_0_FULL.zip`
- Includes all prior P0-P4, VFX Art v1-v2, UX/Art Pass v3, Visual Overhaul v4, Visual & Audio Polish v5, MAX Edition v6 (audio mastering 0 clips, CSS `!important`=38), and Full Redraw Edition v7.
- **New in Boss Pose Pack v8**:
  1. `assets/sprites/bosses/boss_lava_atk.webp` (458×448, 118.2 KB, RGBA, clean warm-glow alpha)
  2. `assets/sprites/bosses/boss_lava_break.webp` (429×448, 111.0 KB, RGBA, kneeling armor-break pose)
  3. `assets/sprites/bosses/boss_lava_enrage.webp` (452×448, 98.5 KB, RGBA, Phase 2 roaring enrage)
  4. `assets/sprites/bosses/boss_lava_enrage_atk.webp` — synced from new `boss_lava_atk.webp` so Phase 2 attacks never flash the old inconsistent model.

## Verification
- `python3 tools/verify_game.py`: ALL CHECKS PASSED (54/54, manifest paths=540 | broken=0, shadowBlur=0, ctx.filter=0, setInterval=0, `!important`=38)
- Chromium 844×390: `V8 ASSETS LOADED: 26/26`, 4/4 clips recorded at 100% unique frames (180+225+225+225=855), `EXC=0`, `ERR=0`
