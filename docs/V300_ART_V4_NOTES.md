# Forge of Colossi v3.0.0 — Visual Overhaul v4 (Cumulative Patch)

## Applied on top of clean `Forge_of_Colossi_v3_0_0_FULL.zip`
- Includes all prior P0-P4, VFX Art v1, VFX Art v2, and UX/Art Pass v3 changes.
- **New in v4**:
  1. `assets/sprites/enemies/enemy_ash_bomber.webp` (267×320, 37.2 KB, RGBA, tight bottom crop at boots)
  2. `assets/sprites/enemies/minion_imp.webp` (293×320, 38.7 KB, RGBA, tight bottom crop at claws)
  3. `assets/vfx/fg_arena_pillars.webp` (1024×576, 39.4 KB, RGBA, 100.0% transparent center, subtle parallax alpha 0.88 in `js/battle/vfx.js`)
  4. Registered `fg_arena_pillars` in `js/data/assets-manifest.js` and `sw.js`.
  5. Updated `isBackMob` matching in `js/battle/renderer.js` for new enemy asset keys.
  6. Moved `.bat-tip-banner` in `css/ui-battle.css` to bottom-right (`right: 12px; bottom: 86px`) clear of `#bat-boss-bar` and dummy HP bar.

## Verification
- `python3 tools/verify_game.py`: PASS (54/54, manifest paths=536 | broken=0, shadowBlur=0, ctx.filter=0, setInterval=0)
- Chromium 844×390 live capture: V4 ASSETS LOADED 11/11, 300/300 unique frames, EXC=0, ERR=0
