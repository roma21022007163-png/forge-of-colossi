# Forge of Colossi v3.0.0 — MAX Edition v6 (Cumulative Patch)

## Applied on top of clean `Forge_of_Colossi_v3_0_0_FULL.zip`
- Includes all prior P0-P4, VFX Art v1-v2, UX/Art Pass v3, Visual Overhaul v4, and Visual & Audio Polish v5 changes.
- **New in MAX Edition v6**:
  1. **Heroes (Darkest Dungeon / Diablo style, RGBA WebP, strict black→alpha, tight boot crop)**:
     - `assets/sprites/heroes/tank.webp` (386×384, 48.8 KB) — Бастион
     - `assets/sprites/heroes/berserk.webp` (377×384, 41.5 KB) — Рагнар
  2. **4 Forged Skill Icons (128×128 WebP, wired in `js/battle/engine.js`, registered in `assets-manifest.js` & `sw.js`)**:
     - `assets/ui/sk_forged_dmg.webp` (6.6 KB)
     - `assets/ui/sk_forged_shield.webp` (6.1 KB)
     - `assets/ui/sk_forged_aoe.webp` (6.3 KB)
     - `assets/ui/sk_forged_stun.webp` (6.7 KB)
  3. **Real Audio Mastering (`ffmpeg` 44.1 kHz, 16/16 files 0 clipped samples)**:
     - `bgm/boss_rage.mp3` (+0.76 → -1.80 dBFS, 42 → 0 clips)
     - `bgm/battle.mp3` (+0.63 → -2.11 dBFS, 16 → 0 clips)
     - `bgm/victory.mp3` (+0.40 → -2.23 dBFS, 25 → 0 clips)
     - Phone-speaker presence EQ (+4.5 dB @ 2.4 kHz, highpass 45 Hz) on `sfx/crush.mp3`, `sfx/break_shatter.mp3`, `sfx/astral_pulse.mp3`.
  4. **CSS `!important` cleanup (`css/ui-modals.css`)**:
     - Dropped `css/ui-modals.css` from `67` → `13` (`-54`), total across all 9 CSS files `92` → `38`.

## Verification
- `python3 tools/verify_game.py`: ALL CHECKS PASSED (54/54, manifest paths=540 | broken=0, shadowBlur=0, ctx.filter=0, setInterval=0, `!important`=38)
- Chromium 844×390: `V6 ASSETS LOADED: 12/12`, `375/375` unique frames, `EXC=0`, `ERR=0`
