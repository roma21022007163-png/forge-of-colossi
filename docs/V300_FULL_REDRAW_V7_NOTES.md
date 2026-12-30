# Forge of Colossi v3.0.0 — Full Redraw Edition v7 (Cumulative Patch)

## Applied on top of clean `Forge_of_Colossi_v3_0_0_FULL.zip`
- Includes all prior P0-P4, VFX Art v1-v2, UX/Art Pass v3, Visual Overhaul v4, Visual & Audio Polish v5, and MAX Edition v6 (including audio mastering 0 clips & CSS `!important`=38).
- **New in Full Redraw Edition v7**:
  1. `assets/sprites/heroes/mage.webp` (336×384, 61.2 KB, RGBA, clean warm-glow alpha, zero black disc) — Искра
  2. `assets/sprites/heroes/priestess.webp` (343×384, 53.0 KB, RGBA, cleared trapped black gap between staff and cloak) — Серафима
  3. `assets/sprites/bosses/boss_lava.webp` (383×448, 86.3 KB, RGBA, clean warm-glow alpha, tight crop) — Лорд Лавы (idle/main)
  4. `assets/sprites/portraits/port_bastion.webp` (128×128, 5.1 KB)
  5. `assets/sprites/portraits/port_ragnar.webp` (128×128, 5.7 KB)
  6. `assets/sprites/portraits/port_iskra.webp` (128×128, 5.9 KB)
  7. `assets/sprites/portraits/port_seraphima.webp` (128×128, 5.1 KB)

## Verification
- `python3 tools/verify_game.py`: ALL CHECKS PASSED (54/54, manifest paths=540 | broken=0, shadowBlur=0, ctx.filter=0, setInterval=0, `!important`=38)
- Chromium 844×390: `V7 ASSETS LOADED: 16/16`, `375/375` unique frames, `EXC=0`, `ERR=0`
