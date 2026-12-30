# Forge of Colossi v3.1.0 + MEGA Edition v21 (Level 1 Mandatory Fixes)

База: чистый `Forge_of_Colossi_v3_0_0_FULL.zip` + объединённый `v3.1.0_UPDATE_GITHUB.zip` + MEGA Edition v20 → **v21**.

## Что сделано (Уровень 1 «ОБЯЗАТЕЛЬНО» по аудиту 6.4/10)

1. **Единый высокий стандарт всех 5 поз Пепельного Дракона (`~600–677×560`)**
   - `assets/sprites/bosses/boss_dragon_atk.webp`: **`677×560`**, `101.7 KB` — полная замена, срез пламени слева полностью устранён.
   - `assets/sprites/bosses/boss_dragon_enrage.webp`: **`607×560`**, `99.6 KB` (было `460×460` / `46.3 KB`).
   - `assets/sprites/bosses/boss_dragon_enrage_atk.webp`: **`661×560`**, `96.6 KB` (было `460×460` / `65.3 KB`).
   - В паре с v20 `boss_dragon.webp` (`600×559`, `73.7 KB`) и `boss_dragon_break.webp` (`660×560`, `122.1 KB`) скачок разрешения в фазе 2 полностью устранён.

2. **Открыт мир Шторма в реальной игре (`js/data/modes-data.js`)**
   - В `CHALLENGES` (раздел **ИСПЫТАНИЯ И РЕЙД → ИСПЫТАНИЯ**) добавлен режим **`ГРОЗОВОЙ ПИК`** (`id: 'c_storm_peak'`, арена `bg_storm`, волны `['storm_herald','storm_imp','storm_imp']` и `['boss_storm','storm_herald','storm_imp']`, правило «Реакции ×1.5», награды `1380` золота, `920` искр, `54` печатей, `6` осколков Искры).
   - Подтверждено в headless Chromium: карточка реально отображается и доступна игроку после Главы 1 (`after_v21_storm_peak_entry.png`).

3. **Разгружен центр экрана в пиковых кадрах боя**
   - `js/battle/cinema.js`: баннер навыка сдвинут ниже (`y = 148` при частях босса / `122` без частей, вместо `132`/`112`) и приглушается до `30%` на `impactFrameT > 0` или `_bannerDimT > 0` (`0.35s`).
   - `js/battle/engine.js`: штамп `БЛОК ПРОПУЩЕН!` перенесён из `this.h * 0.30` (прямо на баннере) в **`this.h * 0.56`** (`218px`), включает `_bannerDimT = 0.35` и штатно затухает рядом с `bannerT`.
   - `css/ui-battle.css`: `#bat-boss-bar .bb-parts-row` прижат ближе к бару босса (`margin-top:3px; transform:translateY(-4px)`).

4. **Нормализация всех 12 SFX MP3 (разброс mean уменьшен с `8.6 dB` до `2.3 dB` до доработки `vs_clash`, после — `3.5 dB`, 0 клиппинга)**
   - Все 12 SFX пропущены через `ffmpeg` (`volume` + `alimiter=limit=-1.1dB`), итоговые пики всех 12 файлов строго `<= -1.1 dB`.
   - Музыка (`battle.mp3` `16.1s`, `boss_rage.mp3` `14.1s`, `hub.mp3` `24.1s`) **намеренно не перегенерировалась** и не раздувалась процедурными дублями: реальные бесшовные 60–90-секундные треки честно вынесены в отдельный саундтрек-этап.

## Верификация
- `node --check`: OK (`js/data/modes-data.js`, `js/battle/cinema.js`, `js/battle/engine.js`).
- `python3 tools/verify_game.py`: `ALL CHECKS PASSED` (`54/54`, `manifest paths=571 | broken=0`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`, `S7_version_sync_5of5: PASS`).
- Headless Chromium (`file://`, `844×390`, `CONSOLE SEVERE (filtered): 0`):
  - `v21_dragon_5poses_sheet.png`
  - `after_v21_storm_peak_entry.png`
  - `after_v21_peak_frame_clean.png`
  - `v21_showcase_20s.mp4` (`300` кадров @ `15 fps`, H.264 `yuv420p`)
