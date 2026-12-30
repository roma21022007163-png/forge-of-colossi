# Forge of Colossi v3.1.0 — MERGED v23 Notes

## 1. +10 новых стихийных и оружейных SFX MP3 (`assets/audio/sfx/`)
Синтезированы процедурно (NumPy/SciPy + FFmpeg 44.1 kHz, `128 kbps`), зарегистрированы в `js/data/assets-manifest.js` (`SFX_FILES`: 12 → 22), `sw.js` (`S7_sw_100pct_coverage: PASS`) и подключены в `js/core/audio.js` (`quenchBurst`, `bossEnrage`, `reaction`, `elementSfx`, `weaponSfx`, `bossRoarP2`) с сохранением `_maxVoices`, `canPlay` cooldown и `DynamicsCompressorNode`:
- `sfx_dragon_breath.mp3` (1.70s, mean -15.0 dB, peak -2.0 dB, clip=NO)
- `sfx_ice_shatter.mp3` (1.10s, mean -19.3 dB, peak -1.0 dB, clip=NO)
- `sfx_thunder_crack.mp3` (1.49s, mean -19.2 dB, peak -2.2 dB, clip=NO)
- `sfx_void_pulse.mp3` (1.44s, mean -14.7 dB, peak -2.8 dB, clip=NO)
- `sfx_hammer_slam.mp3` (0.89s, mean -15.3 dB, peak -2.3 dB, clip=NO)
- `sfx_axe_cleave.mp3` (0.76s, mean -15.0 dB, peak -2.7 dB, clip=NO)
- `sfx_shield_gong.mp3` (1.15s, mean -14.9 dB, peak -2.1 dB, clip=NO)
- `sfx_boss_roar_p2.mp3` (1.78s, mean -14.6 dB, peak -5.1 dB, clip=NO)
- `sfx_molten_sizzle.mp3` (1.20s, mean -16.2 dB, peak -2.1 dB, clip=NO)
- `sfx_arcane_chime.mp3` (1.28s, mean -15.0 dB, peak -1.6 dB, clip=NO)

## 2. Первый безопасный разрез God-файла `js/ui/heroes.js`
- Вынесен блок `HERO_TAP_QUOTES` (21 герой) в отдельный файл `js/data/hero-quotes.js` (25 строк, 6,498 байт), загружается строго **до** `js/ui/heroes.js` в `index.html`, добавлен в `sw.js`.
- `js/ui/heroes.js`: **3,398 → 3,376 строк** (-22), **181,056 → 174,700 байт** (-6,356 байт).
- Проверено в живом headless Chromium: `FCL.HERO_TAP_QUOTES` (21) и `FCL.UI.HERO_TAP_QUOTES` (21) работают; тап по `#hero-fx-canvas` у Бастиона показывает цитату в `#hd-quote-bubble.show`.

## 3. Верификация
- `node --check` (5 файлов): OK
- `python3 tools/verify_game.py`: ALL CHECKS PASSED (54/54), `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `manifest paths=581 | broken=0`, `S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`, `S7_version_sync_5of5: PASS`.
- `CONSOLE SEVERE (filtered): 0`.
- BGM-петли не менялись: `battle.mp3` 16.1s, `boss_rage.mp3` 14.1s, `hub.mp3` 24.1s, `victory.mp3` 5.4s — всё ещё нужен реальный саундтрек и тест на динамиках телефона.
