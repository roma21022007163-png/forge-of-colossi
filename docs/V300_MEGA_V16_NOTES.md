# Forge of Colossi v3.0.0 — MEGA Edition v16 Notes

База патча: чистый `Forge_of_Colossi_v3_0_0_FULL.zip` (оригинал не изменён).

## 1. Исправление иконок нижней навигации
- `index.html:331` (`data-nav="base"`, **БАЗА**): возвращена оригинальная иконка Цитадели (`data-svg="nav_base"`).
- `index.html:334` (`data-nav="shop"`, **КУЗНЯ**): установлена наковальня `nav_forge_forged.webp`.
- `js/ui/heroes.js:1714` (**ЛАВКА • ПАКИ • КОЛОДА ›**): установлен сундук `nav_shop_forged.webp`.
- `СПИСОК` (`nav_heroes_forged.webp`) и `БОЙ` (`nav_fight_forged.webp`) оставлены на своих местах.

## 2. Глубокий аудит анимаций и easing (14 JS + 8 CSS)
- `js/battle/vfx.js:660` — `wt.flashT`: `Math.exp(-5.4 * dt)`
- `js/battle/vfx.js:672` — `wt.plumeT`: `Math.exp(-2.2 * dt)`
- `js/battle/vfx.js:1005` — `camEase`: `1 - Math.exp(-7.5 * dt)`
- `js/battle/vfx.js:1009` — `this.flashDim`: `Math.exp(-3.8 * dt)`
- `js/battle/vfx.js:1010` — `this.quenchFlash`: `Math.exp(-4.6 * dt)`
- `js/battle/vfx.js:1097` — `u.recoilX`: `Math.exp(-12 * dt)`
- `js/battle/vfx.js:1105` — `pr.x` (снаряды): smoothstep `pf * pf * (3 - 2 * pf)`
- `js/battle/vfx.js:1210` — `comicWords` подъём: `28 * Math.max(0.25, cw.life / Math.max(0.01, cw.max || 1.0)) * dt`
- `js/battle/vfx.js:1232` — `this.impactFlash`: `Math.exp(-7.2 * dt)`
- `js/battle/renderer.js:877-878` — `_shX`/`_shY`: убран `Math.random()`, оставлены детерминированные гармоники
- `js/battle/renderer.js:2282` — `koP` (смерть врага): cubic ease-out `1 - Math.pow(1 - koRaw, 3)`
- `js/battle/renderer.js:2346` & `2606` — `koFade` / `globalAlpha`: `Math.pow(Math.max(0, u.koAnim), 1.35)`
- `css/ui-battle.css` (8 правил) — `cubic-bezier(0.22, 1, 0.36, 1)` на шкалах HP/ghost/shield/forge/duo/quench и callout.

## 3. Оставлено намеренно без изменений
- Таймеры/кулдауны (`koAnim`, `wt.nextFlash`, `wt.nextPlume`, `cutIn.life`, `duoCutIn.life`, `speedLinesT`, `timeStopT`, `_banterCd`, `parryRing`) — линейны по дизайну, чтобы не менять длительность механик.
- `css/ui-modals.css:187-188` — `visibility 0s linear` (дискретное переключение стороны карты при флипе).
- Бесконечные вращения фоновых ореолов/вихрей (`revealSpin`, `fclVortexSpin`, `fclRelicRingSpin`, `fclChestRaysSpin`, `v12GearSpin`).
- `Math.random()` в одноразовом спавне частиц/искр (при рождении, не каждый кадр смещения).

## 4. Проверки
- `node --check`: OK (`vfx.js`, `renderer.js`, `heroes.js`).
- `tools/verify_game.py`: `ALL CHECKS PASSED`, `54/54`, `manifest paths=561 | broken=0`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `dt <= 0.05` (`engine.js:694`).
- `capture_v16.py`: `23/23`, `300/300` уникальных кадров, `v16_deep_anim_audit_20s.mp4` (`3.10 MB`), `EXC=0 ERR=0`.
