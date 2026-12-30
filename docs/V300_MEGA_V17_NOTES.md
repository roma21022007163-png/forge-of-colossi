# Forge of Colossi v3.0.0 — MEGA Edition v17 Notes

База патча: чистый `Forge_of_Colossi_v3_0_0_FULL.zip` (оригинал не изменён).

## 1. Новые арты фазы 2 и миньоны главы 2 (6 RGBA WebP, очистка внутренних чёрных полостей)
- `assets/sprites/bosses/boss_void_enrage.webp` (`697×640`, `187.4 KB`) — обновлён существующий ключ (фаза 2 Бездны).
- `assets/sprites/bosses/boss_void_enrage_atk.webp` (`628×640`, `182.7 KB`) — обновлён существующий ключ (яростная атака Бездны).
- `assets/sprites/bosses/boss_storm_enrage.webp` (`647×640`, `162.8 KB`) — новый ключ (фаза 2 Шторма).
- `assets/sprites/bosses/boss_storm_enrage_atk.webp` (`650×640`, `177.6 KB`) — новый ключ (яростная атака Шторма).
- `assets/sprites/enemies/enemy_frost_sapper.webp` (`415×512`, `84.8 KB`) — новый ключ (`frost_sapper`, «Сапёр Мороза»).
- `assets/sprites/enemies/minion_frost_imp.webp` (`420×512`, `70.8 KB`) — новый ключ (`frost_imp`, «Ледяной Бес»).

## 2. Регистрация и подключение
- Все 4 новых ключа (`boss_storm_enrage`, `boss_storm_enrage_atk`, `enemy_frost_sapper`, `minion_frost_imp`) зарегистрированы в `js/data/assets-manifest.js` (`onDemand`) и `sw.js`.
- В `js/data/heroes-enemies.js` добавлены враги `frost_sapper` и `frost_imp`.
- В `js/data/modes-data.js` волны главы 2 (`ch2_e1`, `ch2_e4`) обновлены с участием `frost_sapper` и `frost_imp` рядом с `boss_cryo`.

## 3. Проверки
- `node --check`: OK (`assets-manifest.js`, `heroes-enemies.js`, `modes-data.js`, `sw.js`).
- `tools/verify_game.py`: `ALL CHECKS PASSED`, `54/54`, `manifest paths=565 | broken=0`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`.
- `after_v17_frost_minions_battle.png` (`564.7 KB`) — живой бой главы 2 с Крио-Колоссом и новыми миньонами.
- `v17_void_storm_5poses_sheet.png` (`334.9 KB`) — сводный лист всех 5 поз Колоссов Бездны и Шторма.
- `v17_phase2_showcase_20s.mp4` (`2.44 MB`, `300/300` уникальных кадров, `EXC=0 ERR=0`).
