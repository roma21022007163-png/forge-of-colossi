# Forge of Colossi v3.0.0 — MEGA Edition v15 Notes

База патча: чистый `Forge_of_Colossi_v3_0_0_FULL.zip` (оригинал не изменён).

## 1. Финальные 3 атласа (12 новых RGBA WebP, 0 чёрных полостей)
- Валюты (`64×64` WebP): `cur_gold_forged.webp`, `cur_sparks_forged.webp`, `cur_ingot_forged.webp`, `cur_stamina_forged.webp`.
- Нижняя навигация (`64×64` WebP): `nav_fight_forged.webp`, `nav_forge_forged.webp`, `nav_heroes_forged.webp`, `nav_shop_forged.webp`.
- Сундуки редкостей (`192×192` WebP): `chest_common_v15.webp`, `chest_rare_v15.webp`, `chest_epic_v15.webp`, `chest_mythic_v15.webp`.
- Все 12 ключей зарегистрированы в `js/data/assets-manifest.js` (`critical`) и `sw.js`.

## 2. Глубокий рефакторинг анимаций и отклика (11 JS + 2 CSS)
- `js/battle/engine.js:2188` — `duoExitFlash`: линейное затухание заменено на экспоненциальное `Math.exp(-6.5 * rawDt)`.
- `js/battle/engine.js:2198` — `uu.flash`: `Math.exp(-8.5 * rawDt)` вместо линейного вычитания.
- `js/battle/engine.js:2201` — `uu.shieldRipple`: `Math.exp(-6.8 * rawDt)`.
- `js/battle/engine.js:2218` — `bgScroll`: `1 - Math.exp(-5.0 * rawDt)` для независимости от FPS.
- `js/battle/engine.js:2239` — `pull`: `1 - Math.exp(-(9.5 + vp * 12) * rawDt)`.
- `js/battle/engine.js:2258` — `pullV`: `1 - Math.exp(-(10 + vp * 12) * rawDt)`.
- `js/battle/vfx.js:1182` — подъём цифр урона с замедлением `_fEase`.
- `js/battle/vfx.js:1204` — `bossTotem.hitFlash`: `Math.exp(-7.5 * dt)`.
- `js/battle/vfx.js:2223` — усиленный пик поп-масштаба крита (`1.74` вместо `1.67`).
- `js/battle/vfx.js:2226` — плавный упругий возврат крита (`1.74 - spT * 0.62`).
- `js/battle/vfx.js:2238` — нелинейное угасание текста урона (`pow(..., 1.35)`).
- `css/ui-hub.css` — тактильный отклик `:active { transform: scale(0.95); }` + `@keyframes v15MythicPulse` на мифическом сундуке.
- `css/ui-modals.css` — `@keyframes v15ModalIn` на открытии модалок (`.comic-modal.open .cm-card`).

## 3. Проверки
- `tools/verify_game.py`: `ALL CHECKS PASSED`, `54/54`, `manifest paths=561 | broken=0`, `!important: 38`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`.
- `capture_v15.py`: `V15 ASSETS LOADED: 23/23`, `300/300` уникальных кадров, `v15_deep_anim_showcase_20s.mp4` (`3.10 MB`), `EXC=0 ERR=0`.
