# Forge of Colossi v3.0.0 — MEGA Edition v12 (Part A)

Кумулятивный патч поверх чистого `Forge_of_Colossi_v3_0_0_FULL.zip` (включает все правки v4–v12).

## Что нового в v12
- `assets/sprites/bosses/boss_cryo_enrage.webp` (68.6 KB) — фаза ярости Крио-Колосса.
- `assets/sprites/bosses/boss_cryo_enrage_atk.webp` (69.9 KB, вычищена внутренняя чёрная полость между дугой молнии и корпусом) — атака в ярости Крио-Колосса.
- `assets/sprites/arenas/citadel_bg_ruin.webp`, `citadel_bg_mid.webp`, `citadel_bg_peak.webp` (`1280×720`, 120.4 KB) — новая панорама вулканической Цитадели.
- `assets/ui/btn_auto_gear.webp` (8.1 KB), `btn_speed_2x.webp` (6.8 KB), `btn_pause_iron.webp` (5.9 KB) — кованые кнопки верхне-бокового дока боя с живой CSS-анимацией (`rotate` на активном `AUTO`, `scale + glow` пульсация на `×2`).
- `assets/ui/crest_victory.webp` (48.4 KB) — золотой крылатый герб Победы с наковальней и плавной анимацией `v12CrestPop` (`scale + opacity`).
- Все 4 новых UI-ключа зарегистрированы в `js/data/assets-manifest.js` (`critical`) и `sw.js`.

## Исправлено из аудита v11
- В левом медальоне карточки активного героя отключён старый 2×2 emotion-sheet для 4 перерисованных героев (`tank`, `berserk`, `mage`, `priestess`), чтобы всегда отображались новые `port_*.webp`.
- Разведены `#bat-queue` (очередь ходов) и кнопка `AUTO`, при этом все 3 правые кнопки (`НАКАЛ 0%`, `ДУЭТ 10%`, `ГОРН 1/3`) полностью помещаются в `844px`.
- Увеличен вертикальный зазор у `.bb-parts-row` (`КРИСТАЛЛ 100%` / `ПАНЦИРЬ 100%`).

## Честные заметки
- Показатели `verify_game.py`: `ALL CHECKS PASSED`, `54/54`, `manifest paths=544 | broken=0`, `shadowBlur: 0`, `ctx.filter: 0`, `setInterval: 0`, `!important: 38`.
- В нижнем баннере автобоя осталась старая текстовая подсказка `Нажми «АВТО ✓» сверху`.
