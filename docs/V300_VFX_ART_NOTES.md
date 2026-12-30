# Forge of Colossi v3.0.0 — VFX Art Pack Patch

Cumulative patch directly over `Forge_of_Colossi_v3_0_0_FULL.zip` (includes all `v3.0.0 ULTIMATE` fixes + 15 new painterly RGBA WebP VFX sprites).

## Added Assets (`assets/vfx/*.webp`, 15 files, 634.6 KB total)
- Slash arcs: `vfx_slash_fire.webp`, `vfx_slash_lightning.webp`, `vfx_slash_ice.webp`
- Part-break cracks/shatter: `vfx_crack_magma.webp`, `vfx_crack_obsidian.webp`, `vfx_crack_metal.webp`, `vfx_crack_ice.webp`
- Combat reaction & temper sigils: `vfx_sigil_thermoshock.webp`, `vfx_sigil_anvil.webp`, `vfx_sigil_vortex.webp`, `vfx_sigil_temper.webp`
- Radial impact bursts: `vfx_burst_fire.webp`, `vfx_burst_lightning.webp`, `vfx_burst_ice.webp`, `vfx_burst_void.webp`

## Code Changes
- `js/data/assets-manifest.js` — registered all 15 VFX keys in `ASSETS` and `ASSET_TIERS.critical` (`524` total paths, `0` broken).
- `sw.js` — added all 15 `assets/vfx/*.webp` files to `CORE_SHELL`.
- `js/battle/vfx.js` — fixed `drawVfxSprites(ctx)` image lookup (`this.imgs` + `FCL.LOADER.cache` + lazy `loadOne`), added `pickVfxElem(col, kind)`, wired slash/burst sprites into `spawnSlash`/`spawnBurst`, called `drawVfxSprites(ctx)` inside `renderCombatVfx`.
- `js/battle/engine.js` — wired `vfx_sigil_temper` on forge boost, `vfx_sigil_anvil` + boss-specific fracture/metal shatter on `breakPart`, and `vfx_sigil_thermoshock` / `vfx_sigil_vortex` on elemental reactions.
- `js/battle/renderer.js` — added persistent pulsing cracked fracture overlay (`vfx_crack_magma`/`ice`/`obsidian`) on bosses with any broken part (`screen` blend, zero `shadowBlur`, zero `ctx.filter`).

## Verification
- `node --check` passed on `js/battle/vfx.js`, `js/battle/engine.js`, `js/battle/renderer.js`, `js/data/assets-manifest.js`, `sw.js`.
- `python3 tools/verify_game.py` -> `RESULT: ALL CHECKS PASSED` (`EXIT_CODE=0`, `54/54` invariants, `manifest paths=524 | broken=0`, `shadowBlur=0`, `ctx.filter=0`, `!important=92`).
- Headless Chromium (`844×390`): `15/15` VFX preloaded, `EXC=0 ERR=0`, `450` frames recorded (`v300_vfx_art_live_30s.mp4`).
