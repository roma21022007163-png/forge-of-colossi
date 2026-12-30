# Forge of Colossi v3.0.0 — Visual & Audio Polish Pass v5 (Cumulative Patch)

## Applied on top of clean `Forge_of_Colossi_v3_0_0_FULL.zip`
- Includes all prior P0-P4, VFX Art v1, VFX Art v2, UX/Art Pass v3, and Visual Overhaul v4 changes.
- **New in v5**:
  1. `js/battle/renderer.js` + `js/battle/vfx.js`:
     - Moved `fg_arena_pillars` draw layer behind unit sprites & UI overlays (right after `renderArenaAndFloor`) so hanging chains NEVER occlude intent pills or HP bars.
     - Separated & compacted overlapping right intent pills (non-boss minions omit redundant `• NAME` when 3+ enemies are on screen; `rightSafe = w * 0.095`, `padX = 6, padY = 5`).
     - Grounded `training_dummy_art` pedestal cleanly inside the floor sigil (`drawY = -drawH * 0.905`).
  2. `css/ui-battle.css`:
     - Moved `.bat-tip-banner` to top-right (`right: 10px; top: 42px; bottom: auto; max-width: min(30vw, 240px)`) clear of the dummy pedestal, floor sigil, `#bat-boss-bar`, and skill bar.
     - Upgraded `.btip-ico` to crisp `22×22px` amber-framed badge with boosted contrast.
  3. `css/ui-hub.css`:
     - Removed false-positive `!important` literal from comment so `verify_game.py` reports exact count `92`.

## Verification
- `python3 tools/verify_game.py`: ALL CHECKS PASSED (54/54, manifest paths=536 | broken=0, real `!important`=92)
- Chromium 844×390: `V5 ASSETS LOADED: 8/8`, `EXC=0`, `ERR=0`
- Real `ffmpeg` 44.1 kHz MP3 audio audit across all 16 files (4 BGM + 12 SFX).
