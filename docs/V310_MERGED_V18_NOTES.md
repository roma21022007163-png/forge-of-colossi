# Forge of Colossi v3.1.0 — MERGED v18 Notes

База патча: чистый `Forge_of_Colossi_v3_0_0_FULL.zip` (оригиналы `v3_0_0_FULL.zip`, `v3_1_0_UPDATE_GITHUB.zip` и прошлые патчи не тронуты).

## 1. Объединение `v3_1_0_UPDATE_GITHUB.zip` + MEGA Edition v4–v18
- **Взято напрямую из `v3.1.0` (11 неконфликтующих файлов):** `docs/TRACKER.md`, `js/battle/cinema.js`, `js/core/meta.js` (`3.1.0`, `phase: 50`), `js/core/mobile.js`, `js/data/story-lore.js` (`+14,959 B` лора/ветвлений), `js/ui/intro.js`, `js/ui/mentor.js`, `js/ui/story-qa.js`, `manifest.json` (`3.1.0`), `tools/verify_game.py`, `android/app/build.gradle` (`versionCode 272`, `versionName "3.1.0"`).
- **3-сторонне объединено (8 файлов):**
  - `README.md` — заголовки и сводка `v3.1.0`.
  - `sw.js` — `CACHE_NAME = 'fcl-v3-1-0'` + 100% покрытие всех ассетов v4–v18.
  - `index.html` — версии `3.1.0` + все наши иконки валют и навигации.
  - `css/ui-battle.css` — компактная полоса босса 640px из `v3.1.0` + `cubic-bezier(0.22, 1, 0.36, 1)` переходы v16.
  - `css/ui-modals.css` — фикс `.pr-emo-tag` из `v3.1.0` + анимация открытия модалок `v15ModalIn`.
  - `js/data/modes-data.js` — все 6 описаний глав из `v3.1.0` + обновлённые волны главы 2 (`frost_sapper`, `frost_imp`) и главы 4 (`void_acolyte`, `rift_imp`).
  - `js/ui/heroes.js` — 21 очеловеченная реплика `HERO_TAP_QUOTES` из `v3.1.0` + полоса сундуков редкостей v15 и сундук на кнопке «ЛАВКА» v16.
  - `js/battle/engine.js` — база `v3.1.0` (дорожные микро-бантеры `_roadTipT`/`syncStoryTip`) + все 6/6 наших экспоненциальных фиксов плавности v14/v15.

## 2. Новые арты v18 (7 RGBA/RGB WebP)
- Обновлены на месте: `hero_hephaestion.webp` (`395×560`, `52.7 KB`), `hero_hephaestion_atk.webp` (`407×560`, `62.9 KB`), `port_hephaestion.webp` (`256×256`, `13.5 KB`).
- Добавлены (`onDemand` + `sw.js` + `heroes-enemies.js`): `enemy_void_acolyte.webp` (`442×512`, `63.9 KB`), `minion_rift_imp.webp` (`517×512`, `71.0 KB`), `enemy_storm_herald.webp` (`378×512`, `57.2 KB`), `minion_storm_imp.webp` (`574×512`, `77.6 KB`).

## 3. Геймфил v18
- Существующий таймер `this.hitStop` дополнен короткой бело-золотой 1–2-кадровой вспышкой (`impactFrameT > 0.032`) в `js/battle/renderer.js` (`0` `shadowBlur`, `0` `ctx.filter`, `0` `setInterval`).
- Плавный переход атмосферы и освещения фазы 2 (`_v18EnrMix`, `1 - Math.exp(-3.2 * 0.016)`) под каждый биом (`bg_lava`, `bg_cryo`, `bg_void`, `bg_storm`) + усиление погоды (`stormK = enrBoss ? 1.85 : 1.0` в `js/battle/vfx.js:646`).

## 4. Проверки
- `node --check`: OK (`15/15` изменённых JS-файлов).
- `tools/verify_game.py`: `ALL CHECKS PASSED`, `54/54`, `manifest paths=569 | broken=0`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `S7_version_sync_5of5: PASS`, `S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`.
