# Forge of Colossi v3.0.0 — VFX Art Edition v2 Patch

Cumulative patch directly over `Forge_of_Colossi_v3_0_0_FULL.zip` (includes all `v3.0.0 ULTIMATE` fixes + 15 VFX v1 WebP sprites + 7 new VFX v2 / Dummy WebP sprites = **22 new art assets total**).

## New in v2 (7 RGBA WebP assets, 255.1 KB)
- `assets/sprites/enemies/training_dummy_art.webp` (`288x384`, `30.5 KB`) — native-alpha armored molten-iron Манекен Горна
- `assets/vfx/vfx_hammer_slam.webp` (`320x297`, `47.6 KB`)
- `assets/vfx/vfx_shield_block.webp` (`320x263`, `32.1 KB`)
- `assets/vfx/vfx_lava_crater.webp` (`320x299`, `62.1 KB`)
- `assets/vfx/vfx_atm_embers.webp` (`178x320`, `30.5 KB`)
- `assets/vfx/vfx_atm_frost_mist.webp` (`177x320`, `29.5 KB`)
- `assets/vfx/vfx_atm_ash.webp` (`173x320`, `32.8 KB`)

## Exact Fixes & Wiring
- `js/battle/vfx.js`: capped concurrent `vfxSprites` to `6`, clamped alpha to `0.68–0.78` (kills stacked white-out!), added `opts.scaleY` perspective ground flattening, added `renderAtmosphereDepth(ctx, w, h)` foreground parallax wings (`alpha 0.19–0.21`).
- `js/battle/engine.js`: grounded `vfx_sigil_temper` oval under hero's feet (`y + 4, scaleY: 0.34`), added `vfx_lava_crater` + softened `vfx_sigil_anvil`/crack alpha in `breakPart`, added `vfx_shield_block` on parry, shortened wait banner to `ОЧЕРЁДНОСТЬ ХОДА...`.
- `js/battle/combat.js`: wired `vfx_hammer_slam` on heavy/dive strikes (`mult >= 1.6`).
- `js/data/heroes-enemies.js`: switched `dummy.asset` to `'training_dummy_art'`.
- `js/data/assets-manifest.js` & `sw.js`: registered all 22 new WebPs (`manifest paths=531 | broken=0`).

## Verification
- `node --check` passed on all 6 modified JS files.
- `python3 tools/verify_game.py` -> `RESULT: ALL CHECKS PASSED` (`EXIT_CODE=0`, `54/54` invariants, `manifest paths=531 | broken=0`, `shadowBlur=0`, `ctx.filter=0`, `setInterval=0`, `!important=92`).
- Headless Chromium (`844×390`): `22/22` new art assets preloaded, `EXC=0 ERR=0`.
