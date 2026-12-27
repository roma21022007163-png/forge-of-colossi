# ARCHITECTURE_MAP — Кузница Колоссов (Forge of Colossi)

- **Формат:** Landscape HTML5 / Android WebView + PWA (`index.html`, `manifest.json`, `sw.js`). Классические `<script src>` (без `type="module"`).
- **Пространство имён:** `window.FCL` (`META`, `CONFIG`, `STATE`, `AUDIO`, `LOADER`, `MOBILE`, `BATTLE`, `UI`, `ICONS`, `INTRO`, `MENTOR`).

## Модули
- `js/data/`: `assets-manifest.js` (467 путей), `heroes-enemies.js` (21 герой, 33 врага), `combat-data.js` (коалиции, реликвии, дуэты, реакции), `modes-data.js` (главы, `SMELT_RECIPES`, `BASE_BUILDINGS`, Арена/Башня/Рейд/Пакт), `story-lore.js` (пролог, 13 хроник, диалоги).
- `js/core/`: `state.js` (сейв, `sweepState`, `sanitizeSquadState`, `getSmeltRecipeCost`, гача), `audio.js` + `audio-s10.js` (слияние на Этапе 5), `loader.js`, `mobile.js`, `meta.js`.
- `js/battle/`: `engine.js` (цикл rAF, волны, `activeUnit`, HUD), `combat.js` (урон/щиты/хил, автобой), `mechanics.js` (стиль, сферы, Закалка, намерения), `cinema.js` (дуэт-ульты, Фаза 2, кат-ины), `vfx.js`, `renderer.js`.
- `js/ui/`: `core.js` (`UI.go`, топбар, летящие ресурсы), `modes.js` (кампания, зачистки, режимы), `heroes.js` (ростер, карточка героя, Цитадель, Лавка/Паки/Тигель, Зал Славы), `modals.js` (отряд, гача-модалка, итоги боя, Кодекс, календарь), `story-qa.js` (пролог, тайпрайтер, Хроники, QA), `intro.js`, `mentor.js`, `icons.js`.
- `css/`: `fonts.css`, `core.css`, `atlases.css`, `ui-layout.css`, `ui-hub.css`, `ui-heroes.css`, `ui-base.css`, `ui-battle.css`, `ui-modals.css` (рефакторинг `polish.css` выполнен через `tinycss2`, 85 `!important` вместо 2654).
- `tools/verify_game.py`: автоматический верификатор кода, CSS, ассетов, альфа-каналов и ZIP CRC.
