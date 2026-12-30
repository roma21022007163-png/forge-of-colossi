# Forge of Colossi v3.1.0 + MEGA Edition v20 (Patch Notes)

База: чистый `Forge_of_Colossi_v3_0_0_FULL.zip` + объединённый `v3.1.0_UPDATE_GITHUB.zip` + MEGA Edition v19 → **v20**.

## Что добавлено и исправлено в v20

1. **Новый Пепельный Дракон (Глава 3 «Хребет Дракона»)**
   - `assets/sprites/bosses/boss_dragon.webp` (`600×559`, `73.7 KB`, RGBA WebP): idle-поза лицом влево.
   - `assets/sprites/bosses/boss_dragon_atk.webp` (`637×560`, `93.7 KB`, RGBA WebP): поза дыхания пламенем.
   - `assets/sprites/bosses/boss_dragon_break.webp` (`660×560`, `122.1 KB`, RGBA WebP): оглушённая поза слома стойки.
   - Все три ключа уже присутствуют в `js/data/assets-manifest.js` (`onDemand`) и `sw.js`, заменены на месте без MD5-дублей (`manifest paths=571 | broken=0`, `S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`).
   - В фазе 2 `boss_dragon` использует существующие позы `boss_dragon_enrage` и `boss_dragon_enrage_atk` (без заглушек на `goblin`).

2. **Закрыты оба визуальных нюанса v19**
   - **`#bat-story-tip` перекрытие (`css/ui-battle.css`)**: привязан к `left:308px; right:12px; transform:none; bottom:84px; max-width:none; border-radius:6px` (включая `#app-shell.is-compact-h` и компактный `@media`). Подтверждено в headless Chromium (`844×390`): `dockRight: 300`, `tipLeft: 308`, `gapPx: 8`, `overlapsX: false`.
   - **Ореол сажи на `enemy_dragonkin.webp` (`65.3 KB`) и `minion_cinder_wyrm.webp` (`41.3 KB`)**: выполнен мягкий дополнительный проход по полупрозрачным низконасыщенным тёмным пикселям на краях (`dist <= 5.5`, `sat < 0.36`, `lum < 74`), не задевая огненный клинок и крылья.

## Верификация
- `python3 tools/verify_game.py`: `ALL CHECKS PASSED` (`54/54`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `manifest paths=571 | broken=0`, `S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`, `S7_version_sync_5of5: PASS`).
- Headless Chromium (`file://`, `844×390`, `CONSOLE SEVERE (filtered): 0`):
  - `v20_dragon_boss_poses_sheet.png`
  - `after_v20_dragon_boss_battle.png`
  - `after_v20_hud_clean.png`
  - `v20_showcase_20s.mp4` (`300` кадров @ `15 fps`, H.264 `yuv420p`)

## Честные замечания
- На левом краю пламени `boss_dragon_atk.webp` остался небольшой вертикальный срез на границе разреза листа `split_x=653` (пламя подходило почти вплотную к левой фигуре).
- В `after_v20_dragon_boss_battle.png` и `after_v20_hud_clean.png` строка `#bat-story-tip` штатно скрыта классом `#view-battle.in-cine` во время кат-сцены/атаки «Дыхание Пепла»; геометрия без перекрытия подтверждена прямыми измерениями DOM (`dockRight: 300`, `tipLeft: 308`, `gapPx: 8`, `overlapsX: false`).
