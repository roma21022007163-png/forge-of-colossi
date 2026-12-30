# Forge of Colossi v3.1.0 + MEGA Edition v22 (Legacy Sprite Upgrade + Story Polish)

База: чистый `Forge_of_Colossi_v3_0_0_FULL.zip` + объединённый `v3.1.0_UPDATE_GITHUB.zip` + MEGA Edition v21 → **v22**.

## Что сделано

1. **Замена 4 старых мелких спрайтов на единый стандарт `560 px` по высоте (чистая RGBA-альфа, tight bottom crop, без вотермарок)**
   - `assets/sprites/enemies/enemy_goblin.webp`: **`563×560`**, `85.7 KB` (было `380×390`, `50.6 KB`).
   - `assets/sprites/bosses/boss_lava.webp`: **`493×560`**, `87.5 KB` (было `383×448`, `86.3 KB`).
   - `assets/sprites/bosses/boss_prime.webp`: **`455×560`**, `80.0 KB` (было `421×458`, `53.2 KB`).
   - `assets/sprites/heroes/tank.webp`: **`527×560`**, `83.7 KB` (было `386×384`, `48.8 KB`).
   - Все 4 ключа совпадают 1-в-1 в `js/data/assets-manifest.js` и `sw.js`, MD5-дублей нет (`S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`).

2. **Живая редактура `js/data/story-lore.js`**
   - Переписаны все 5 сухих обучающих шагов Наставника (`story-lore.js:530-534`) в живом голосе старого кузнеца с сохранением понятного указателя, куда нажать.
   - Убран перегруз заглавными эпическими штампами в главах 5–6 (`story-lore.js:844-847`), сохранены масштаб, астролябия и интрига.

## Верификация
- `node --check`: OK (`js/data/story-lore.js`).
- `python3 tools/verify_game.py`: `ALL CHECKS PASSED` (`54/54`, `manifest paths=571 | broken=0`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`, `S6#22_no_md5_dups_assets: PASS`, `S7_sw_100pct_coverage: PASS`, `S7_version_sync_5of5: PASS`).
- Headless Chromium (`file://`, `844×390`, `CONSOLE SEVERE (filtered): 0`):
  - `v22_legacy_upgrade_sheet.png`
  - `after_v22_lava_battle.png`
  - `after_v22_prime_boss.png`
  - `v22_showcase_20s.mp4` (`300` кадров @ `15 fps`, H.264 `yuv420p`)
