# Forge of Colossi v3.1.0 — MERGED v25 Notes

## 1. Углубление модульного рефакторинга God-файлов
- **`js/ui/heroes.js` → `js/ui/hero-roster.js`** (`Object.assign(FCL.UI, ...)`):
  - `heroes.js`: **2,707 → 2,362 строк (-345)**, **146,133 → 126,225 байт (-19,908 B)**
  - `hero-roster.js`: **351 строка**, **20,128 байт** (`renderRoster`)
- **`js/battle/renderer.js` → `js/battle/renderer-arena.js`** (`Object.assign(FCL.BATTLE, ...)`):
  - `renderer.js`: **3,464 → 3,023 строки (-441)**, **172,411 → 150,735 байт (-21,676 B)**
  - `renderer-arena.js`: **447 строк**, **21,947 байт** (`getParallaxLayers`..`renderArenaForeground`)
- Суммарно с v23: `heroes.js` `3,398 → 2,362` строк (`181.1 → 126.2 KB`, **-30.3%**), `renderer.js` `3,885 → 3,023` строк (`191.1 → 150.7 KB`, **-21.1%**).
- Подключены в `index.html` строго после базовых модулей, добавлены в `sw.js` (`S7_sw_100pct_coverage: PASS`, `Method overwrites: 0`).

## 2. 4-секционные бесшовные BGM-петли (`assets/audio/bgm/`, `44.1 kHz`, stereo, `96 kbps`)
Собраны на основе **реальных оригинальных** `battle.mp3` и `boss_rage.mp3` (схема **A – B(lowpass+drone) – A'(anvil+lift) – C(wrap)** с равноэнергетическим кроссфейдом и круговым швом):
- `battle.mp3`: **16.09s → 60.42s** | **189 KB → 708 KB** (+519 KB) | `mean -16.0 dB` | `peak -3.9 dB` | `clip=NO` | `edge_jump=0.0112`
- `boss_rage.mp3`: **14.00s → 52.66s** | **165 KB → 617 KB** (+452 KB) | `mean -15.8 dB` | `peak -4.8 dB` | `clip=NO` | `edge_jump=0.0115`
- Общий прирост веса BGM: **+971 KB (~0.95 MB)**.
- Честно: для финального коммерческого релиза живой композитор всё равно лучше ре-аранжировки оригинального мотива.

## 3. Верификация
- `node --check` (5 файлов): OK
- `python3 tools/verify_game.py`: ALL CHECKS PASSED (54/54, 31 JS-файл, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `Method overwrites: 0`, `!important: 38`, `broken=0`, `sw_100pct_coverage: PASS`, `S7_version_sync_5of5: PASS`).
