# Forge of Colossi v3.0.0 — UX/Art Pass v3 Patch

Cumulative patch directly over `Forge_of_Colossi_v3_0_0_FULL.zip` (includes ULTIMATE fixes + 22 VFX/Dummy WebP assets + 4 forged UI WebP assets = **26 new art assets total**).

## New Forged UI Assets (`assets/ui/*.webp`, 4 files, 41.8 KB)
- `assets/ui/panel_obsidian_brass.webp` (`479x640`, `12.9 KB`) — cracked basalt & riveted brass panel
- `assets/ui/pill_iron_brass.webp` (`512x88`, `8.1 KB`) — riveted iron/brass pill ribbon
- `assets/ui/btn_bronze_forge.webp` (`512x116`, `12.3 KB`) — hammered bronze CTA button
- `assets/ui/ribbon_obsidian_plate.webp` (`512x87`, `8.5 KB`) — obsidian brass banner plate

## Fixes Applied
- `js/ui/core.js`: hard guard blocking prologue modal during `dummy` training battles.
- `js/battle/renderer.js`: removed `БАСТИ.` truncation (shows full `БАСТИОН` / `РАГНАР`), tightened back-row shadows (`aoY = u.y + 2`, `+20%` `aoH`), raised warm lava `bottom-rim` alpha.
- `js/battle/engine.js`: added `boss._squashT = 0.18` impact pulse on `breakPart`.
- `js/battle/vfx.js`: switched lava arena foreground depth wings to smoky `vfx_atm_ash` (`source-over`, `alpha 0.30`), lifted break/event banner floor to `y >= 76`.
- `css/core.css`: applied `panel_obsidian_brass.webp` to panels (`#ep-detail-panel`, modals), circular `18×18px` forged brass `.res-plus` buttons, `pill_iron_brass.webp` building pins, flush `.base-bottom-dock` (`bottom: 2px`).
- `css/ui-hub.css`: unified Modes Hub purple/neon green into forged brass/amber (`#d99b2e` / `#ffcf72`), wired `ribbon_obsidian_plate.webp`, `pill_iron_brass.webp`, and `btn_bronze_forge.webp` (`В БОЙ!`).
- `js/data/assets-manifest.js` & `sw.js`: registered all 4 new UI WebPs (`manifest paths=535 | broken=0`).
