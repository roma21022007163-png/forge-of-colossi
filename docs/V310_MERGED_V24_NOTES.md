# Forge of Colossi v3.1.0 — MERGED v24 Notes

## 1. Модульный рефакторинг God-файлов
- **`js/ui/heroes.js` → `js/ui/hero-fx.js`** (`Object.assign(FCL.UI, ...)`):
  - `heroes.js`: **3,376 → 2,706 строк (-670)**, **174,700 → 146,133 байт (-28,567 B)**
  - `hero-fx.js`: **676 строк**, **28,786 байт** (`_heroFxRaf`..`startHeroFx`)
- **`js/battle/renderer.js` → `js/battle/renderer-overlays.js`** (`Object.assign(FCL.BATTLE, ...)`):
  - `renderer.js`: **3,885 → 3,463 строки (-422)**, **191,063 → 172,411 байт (-18,652 B)**
  - `renderer-overlays.js`: **428 строк**, **18,913 байт** (`renderEnemyIntent`, `renderEnemyThreatArcs`, `renderBossTotem`, `renderWeakZone`, `renderCombatEventBanner`, `renderForgeCallouts`)
- Подключены в `index.html` строго после базовых модулей, добавлены в `sw.js` (`S7_sw_100pct_coverage: PASS`).
- `tools/verify_game.py`: `S5#2_pedestal_cd` обновлён, чтобы проверять `_lastHeroTapAt` в `heroes.js + hero-fx.js`.

## 2. Доводка 3 тихих импульсных SFX (`assets/audio/sfx/`)
Мягкое насыщение (`tanh` NumPy/SciPy) + `ffmpeg alimiter`:
- `sfx_ice_shatter.mp3`: `-19.3 dB → -16.2 dB`, пик `-2.6 dB`, `clip=NO`
- `sfx_thunder_crack.mp3`: `-19.2 dB → -13.6 dB`, пик `-2.1 dB`, `clip=NO`
- `sfx_molten_sizzle.mp3`: `-16.2 dB → -15.2 dB`, пик `-2.4 dB`, `clip=NO`
- Итог по всем 22 SFX: диапазон `-17.4..-13.6 dB`, общий разброс **3.8 dB**, **0 клиппинга** (21 из 22 в диапазоне `-16.2..-13.6 dB`, ниже только старый `vs_clash.mp3` `-17.4 dB`).

## 3. Верификация
- `node --check` (5 файлов): OK
- `python3 tools/verify_game.py`: ALL CHECKS PASSED (54/54, 29 JS files, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `broken=0`, `sw_100pct_coverage: PASS`, `S7_version_sync_5of5: PASS`).
- Headless Chromium (`844×390`, `file://`, `CONSOLE SEVERE (filtered): 0`): проверены живая карточка Бастиона (`hero-fx.js` + `#hd-quote-bubble.show`) и живой бой с `boss_dragon` (`renderer-overlays.js`).
