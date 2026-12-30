# Forge of Colossi v3.1.0 + MEGA Edition v19 (Patch Notes)

База: чистый `Forge_of_Colossi_v3_0_0_FULL.zip` + объединённый `v3.1.0_UPDATE_GITHUB.zip` + MEGA Edition v18 → **v19**.

## Что добавлено и исправлено в v19

1. **Глава 3 «Хребет Дракона» — новые арты и враги**
   - `assets/sprites/arenas/bg_dragon.webp` (`1280×720`, `104.4 KB`, WebP): новая панорама моста из рёбер дракона над лавой с обрезкой вотермарки в правом нижнем углу (заменена по фактическому ключу `bg_dragon` в `assets-manifest.js` и `sw.js`, без дублирования пути `assets/backgrounds/bg_dragon.webp`).
   - `assets/sprites/enemies/enemy_dragonkin.webp` (`493×512`, `73.1 KB`, RGBA WebP): «Драконорождённый» (чистая альфа, tight bottom crop, без вотермарки).
   - `assets/sprites/enemies/minion_cinder_wyrm.webp` (`535×494`, `39.8 KB`, RGBA WebP): «Пепельный Змей» (чистая альфа, tight bottom crop, без вотермарки).
   - Зарегистрированы в `js/data/assets-manifest.js` (`onDemand`, `manifest paths=571 | broken=0`) и `sw.js` (`S7_sw_100pct_coverage: PASS`).
   - Добавлены определения `dragonkin` и `cinder_wyrm` в `js/data/heroes-enemies.js`.
   - Подключены в волны Главы 3 (`ch3_e1` и `ch3_e4` в `js/data/modes-data.js`).
   - `bg_dragon` добавлен в `_v18EnrMix` (`js/battle/renderer.js`) для плавного сдвига атмосферы фазы 2 в расплавленно-янтарный оттенок (`222,126,24`).

2. **Закрыты оба нюанса v18**
   - Добавлено полноценное определение босса `boss_storm` («КОЛОСС ШТОРМА», `maxBreak: 6`, `hp: 9100`, 3 навыка включая `Гнев Грозового Ядра` для фазы 2) в `js/data/heroes-enemies.js` с привязкой к 5 существующим позам (`boss_storm`, `_atk`, `_break`, `_enrage`, `_enrage_atk`).
   - Исправлено наложение имени `ГЕФЕСТИОН` на бейджи `Мощь` и `СПЛАВ х1` в нижней левой панели (`css/ui-battle.css`):
     - `#battle-dock #bat-actor-info`: `min-width:228px; max-width:292px;`
     - `#battle-dock .ba-name`: `font-size:11.2px; letter-spacing:0.08px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;`
     - Подтверждено в headless Chromium: `nameScrollW: 97`, `nameClientW: 97`, `dockW: 292`.

## Верификация
- `node --check`: OK на всех изменённых JS-файлах.
- `python3 tools/verify_game.py`: `ALL CHECKS PASSED` (`54/54`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `manifest paths=571 | broken=0`, `S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`, `S7_version_sync_5of5: PASS`).
- Headless Chromium (`file://`, `844×390`, `CONSOLE SEVERE (filtered): 0`):
  - `after_v19_dragon_battle.png`
  - `after_v19_storm_boss_battle.png`
  - `after_v19_hephaestion_dock.png`
  - `v19_showcase_20s.mp4` (`300` кадров @ `15 fps`, H.264 `yuv420p`)

## Честные замечания
- В `after_v19_dragon_battle.png` / `after_v19_hephaestion_dock.png` левый край строки реплики `#bat-story-tip` (пришедшей из `v3.1.0_UPDATE_GITHUB.zip`) частично заходит под правый край расширенной карточки `#bat-actor-info` (`292px`).
- На краях огненного дыма вокруг клинка `enemy_dragonkin.webp` и спины `minion_cinder_wyrm.webp` остаётся тонкий тёмный ореол сажи (естественный для дыма от огня на тёмной арене, заметнее на светлой шашке).
