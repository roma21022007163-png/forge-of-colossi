# Forge of Colossi v3.0.0 — MEGA Edition v14 (Void/Storm Poses + Great Forge + Animation Overhaul)

Кумулятивный патч поверх чистого `Forge_of_Colossi_v3_0_0_FULL.zip` (включает все правки v4–v14).

## Новые арты (v14)
- `assets/sprites/bosses/boss_void_atk.webp` (`459×448`, 89.6 KB)
- `assets/sprites/bosses/boss_void_break.webp` (`433×448`, 105.7 KB)
- `assets/sprites/bosses/boss_storm_atk.webp` (`472×448`, 99.0 KB)
- `assets/sprites/bosses/boss_storm_break.webp` (`458×448`, 118.4 KB)
- `assets/sprites/arenas/citadel_int_forge.webp` (`1280×720`, 119.6 KB) — новый фон Великой Кузницы (без дубля `bg_forge.webp`, чтобы `S6#22_no_md5_dups_assets` оставался PASS).
- `boss_storm_atk` и `boss_storm_break` зарегистрированы в `js/data/assets-manifest.js` (`onDemand`) и `sw.js`.

## Реальный аудит и фиксы анимаций (файл + строка)
1. `js/battle/engine.js:2095` — линейное затухание тряски (`this.shake - rawDt * 38`) → экспоненциальное затухание (`this.shake *= Math.exp(-9.2 * rawDt); if (this.shake < 0.15) this.shake = 0;`).
2. `js/battle/engine.js:2200` — линейный спад `hitSquash` (`uu.hitSquash - rawDt * 4.8`) → затухающая экспоненциальная пружина (`uu.hitSquash *= Math.exp(-7.2 * rawDt)`).
3. `js/battle/engine.js:2202` — частотно-зависимый lerp `atkSx`/`atkSy` (`rawDt * 14`) → частотно-независимое сглаживание (`1 - Math.exp(-14 * rawDt)`).
4. `js/battle/renderer.js:876-877` — чистый `Math.random()` в тряске камеры → взвешенная гармоническая тряска (`sin/cos` + мягкий шум).
5. `js/battle/renderer.js:2286-2287` — проваливание сломленного босса на колене на `7 px` ниже пола (`staggerY = 7`) и резкая дрожь `1.8 px` → `staggerY = 0` (колени и молот ровно в контактной тени) и мягкая дрожь `0.65 px`.
6. `js/battle/renderer.js:2306` — якорное дыхание от ступней (`sy: 1 + 0.018*s`, `sx: 1 - 0.008*s` вокруг `groundY=0`).
7. `css/ui-battle.css` — плашки `.bb-parts-row` подняты на `2 px` для зазора над бейджем уровня `19`.
