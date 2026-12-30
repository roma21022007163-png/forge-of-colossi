#!/usr/bin/env python3
import os, re, sys, zipfile
from collections import Counter, defaultdict
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

def run_verify(zip_paths=None):
    print("=" * 72)
    print(f"FCL VERIFY_GAME.PY | ROOT={ROOT}")
    print("=" * 72)
    errors = 0

    js_files = []
    for dp, _, fns in sorted(os.walk(os.path.join(ROOT, "js"))):
        for fn in sorted(fns):
            if fn.endswith(".js"):
                js_files.append(os.path.relpath(os.path.join(dp, fn), ROOT).replace("\\", "/"))

    ns_methods = defaultdict(lambda: defaultdict(list))
    bad_patterns = defaultdict(list)
    for rel in js_files:
        txt = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        for idx, ln in enumerate(txt.splitlines(), 1):
            s = ln.strip()
            if s.startswith("//") or s.startswith("*"): continue
            for tag, pat in [
                ("shadowBlur", r'\bshadowBlur\b'),
                ("ctx.filter", r'\bctx\.filter\b'),
                ("setInterval", r'\bsetInterval\s*\('),
                ("clearInterval_on_rAF", r'\bclearInterval\s*\(\s*this\._twTimer'),
            ]:
                if re.search(pat, s):
                    bad_patterns[tag].append(f"{rel}:{idx}")
        cur_ns, brace_depth, ns_depth = None, 0, None
        for idx, ln in enumerate(txt.splitlines(), 1):
            m_oa = re.search(r'Object\.assign\(\s*(FCL\.[A-Z0-9_]+)\s*,\s*\{', ln)
            m_eq = re.search(r'^(?:window\.)?(FCL\.[A-Z0-9_]+)\s*=\s*\{', ln.strip())
            if m_oa:
                cur_ns = m_oa.group(1); ns_depth = brace_depth + ln.count('{') - ln.count('}')
            elif m_eq:
                cur_ns = m_eq.group(1); ns_depth = brace_depth + ln.count('{') - ln.count('}')
            elif cur_ns and brace_depth == ns_depth:
                m_m = re.match(r'^\s{2}([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?:\([^)]*\)\s*\{|:\s*function\s*\()', ln)
                if m_m and m_m.group(1) not in ('if','for','while','switch','catch','else','return','function'):
                    ns_methods[cur_ns][m_m.group(1)].append((rel, idx))
            m_d = re.match(r'^\s*(FCL\.[A-Z0-9_]+)\.([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*function', ln)
            if m_d: ns_methods[m_d.group(1)][m_d.group(2)].append((rel, idx))
            if rel == "js/core/audio-s10.js":
                m_a = re.match(r'^\s*A\.([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*function', ln)
                if m_a: ns_methods["FCL.AUDIO"][m_a.group(1)].append((rel, idx))
            clean_ln = re.sub(r"'[^']*'|\"[^\"]*\"|//.*$", "", ln)
            brace_depth += clean_ln.count('{') - clean_ln.count('}')
            if cur_ns and brace_depth < ns_depth:
                cur_ns, ns_depth = None, None

    print(f"[JS] {len(js_files)} files checked")
    for tag in ["shadowBlur", "ctx.filter", "setInterval", "clearInterval_on_rAF"]:
        cnt = len(bad_patterns[tag])
        if cnt > 0: errors += 1
        print(f"  {tag:22s}: {cnt} {bad_patterns[tag][:5]}")

    overwrites = []
    for ns, md in sorted(ns_methods.items()):
        for mn, locs in sorted(md.items()):
            if len(locs) > 1:
                overwrites.append(f"{ns}.{mn} ({', '.join(f'{r}:{l}' for r,l in locs)})")
    print(f"  Method overwrites     : {len(overwrites)}")
    for ow in overwrites:
        print(f"    - {ow}")

    css_files = sorted(f"css/{fn}" for fn in os.listdir(os.path.join(ROOT, "css")) if fn.endswith(".css"))
    print(f"[CSS] {len(css_files)} files")
    for rel in css_files:
        txt = open(os.path.join(ROOT, rel), encoding="utf-8").read()
        imp = len(re.findall(r'!important', txt))
        no_c = re.sub(r'/\*.*?\*/', '', txt, flags=re.S)
        sels = [re.sub(r'\s+', ' ', s).strip() for s in re.findall(r'(?:^|\})\s*([^{}@]+?)\s*\{', no_c) if s.strip() and not re.match(r'^(\d+%|from|to)$', s.strip())]
        dups = {k: v for k, v in Counter(sels).items() if v > 1}
        print(f"  {rel:18s}: {len(txt):7,d} B | !important={imp:4d} | dup_selectors={len(dups):3d}")

    m_txt = open(os.path.join(ROOT, "js/data/assets-manifest.js"), encoding="utf-8").read()
    m_paths = sorted(set(a or b for a, b in re.findall(r"'(assets/[^']+)'|\"(assets/[^\"]+)\"", m_txt)))
    broken = [p for p in m_paths if not os.path.exists(os.path.join(ROOT, p))]
    if broken: errors += 1
    print(f"[ASSETS] manifest paths={len(m_paths)} | broken={len(broken)}")

    vfx_dir = os.path.join(ROOT, "assets/sprites/vfx")
    if os.path.isdir(vfx_dir):
        vfx_rgb, vfx_tot = 0, 0
        for fn in sorted(os.listdir(vfx_dir)):
            if not fn.endswith(".webp"): continue
            vfx_tot += 1
            im = Image.open(os.path.join(vfx_dir, fn))
            a = np.array(im.convert("RGBA"))[:, :, 3]
            if ('A' not in im.mode) or (a < 250).mean() < 0.01:
                vfx_rgb += 1
        if vfx_rgb > 0: errors += 1
        print(f"[ALPHA] VFX webp: {vfx_tot} total | RGB/0%-alpha remaining: {vfx_rgb}")

    s_txt = open(os.path.join(ROOT, "js/core/state.js"), encoding="utf-8").read()
    e_txt = open(os.path.join(ROOT, "js/battle/engine.js"), encoding="utf-8").read()
    m2_txt = open(os.path.join(ROOT, "js/ui/modes.js"), encoding="utf-8").read()
    md_txt = open(os.path.join(ROOT, "js/ui/modals.js"), encoding="utf-8").read()
    sq_txt = open(os.path.join(ROOT, "js/ui/story-qa.js"), encoding="utf-8").read()
    invariants = {
        "P0#8_sweep_limit": "consumeSweepCharges(" in m2_txt and "getSweepCharges(" in s_txt,
        "P0#8_playerLv_cap": "this.meta.playerLv < maxLv" in s_txt,
        "P0#9_hard_boss_gate": "isChapterHardUnlocked(" in s_txt and "isChapterHardUnlocked(" in m2_txt,
        "P0#10_crucible_ssot": "getSmeltRecipeCost(" in s_txt,
        "P0#11_reset_activeUnit": "this.activeUnit = null;" in e_txt and "this._lastActiveHero = null;" in e_txt,
        "P0#11_sanitize_squad": "sanitizeSquadState(" in s_txt,
        "P0#15_gacha_lock": "isPackOkLocked(" in md_txt,
        "P0#15_no_velikiy_gorn": "Великий Горн" not in open(os.path.join(ROOT, "js/data/modes-data.js"), encoding="utf-8").read(),
        "P0#15_no_malyy_sunduk": "МАЛЫЙ СУНДУК" not in md_txt,
        "P0#16_cancelRAF_tw": "cancelAnimationFrame(this._twTimer)" in sq_txt and "clearInterval" not in sq_txt,
        "S3#12_shield_cap_32": "u.maxHp * 0.32" in open(os.path.join(ROOT, "js/battle/combat.js"), encoding="utf-8").read(),
        "S3#13_duo_cap": "canUseDuoUltimate(" in open(os.path.join(ROOT, "js/battle/mechanics.js"), encoding="utf-8").read(),
        "S3#17_aurelion_ch3": "cleared('ch3_e4', 'ch3Clear')" in s_txt,
        "S3#17_pact_checkbox": "spb-chk" in open(os.path.join(ROOT, "js/ui/heroes.js"), encoding="utf-8").read(),
        "S3#18_no_intro_spoiler": "казнить предателя" not in open(os.path.join(ROOT, "js/ui/intro.js"), encoding="utf-8").read(),
        "S3#18_bestiary_seen": "isEnemySeen(" in md_txt and "boss_lock_chains.webp" in md_txt,
        "S3#18_chronicles_filter": "visibleBook" in sq_txt,
        "S4#20_shield_dome_alpha": "var shA = 0.36 +" in open(os.path.join(ROOT, "js/battle/renderer.js"), encoding="utf-8").read(),
        "S5#3_no_audio_s10": not os.path.exists(os.path.join(ROOT, "js/core/audio-s10.js")),
        "S5#3_no_wav_sfx": not any(fn.endswith(".wav") for fn in os.listdir(os.path.join(ROOT, "assets/audio/sfx"))),
        "S5#3_voice_limiter": "_acquireVoice(" in open(os.path.join(ROOT, "js/core/audio.js"), encoding="utf-8").read(),
        "S5#1_art_loot_fly": "fcl_atl_res1.webp" in open(os.path.join(ROOT, "js/ui/core.js"), encoding="utf-8").read(),
        "S5#2_pedestal_cd": "_lastHeroTapAt" in (open(os.path.join(ROOT, "js/ui/heroes.js"), encoding="utf-8").read() + open(os.path.join(ROOT, "js/ui/hero-fx.js"), encoding="utf-8").read()),
        "S5#6_auto_no_flicker": "this.phase !== 'player_input' || this.autoMode" in e_txt,
        "S6#7_no_polish_css": not os.path.exists(os.path.join(ROOT, "css/polish.css")),
        "S6#7_zero_js_overwrites": len(overwrites) == 0,
        "S6#7_css_imp_under_150": sum(len(re.findall(r'!important', open(os.path.join(ROOT, f), encoding='utf-8').read())) for f in css_files) < 150,
        "S6#22_no_md5_dups_assets": not os.path.exists(os.path.join(ROOT, "assets/sprites/ui/ui_base_citadel.webp")) and not os.path.exists(os.path.join(ROOT, "assets/ui/forged_modal_panel.webp")),
        "S7_version_sync_5of5": (
            "version: '3.1.0'" in open(os.path.join(ROOT, "js/core/meta.js"), encoding="utf-8").read()
            and '"version": "3.1.0"' in open(os.path.join(ROOT, "manifest.json"), encoding="utf-8").read()
            and 'versionName "3.1.0"' in open(os.path.join(ROOT, "android/app/build.gradle"), encoding="utf-8").read()
            and 'versionCode 272' in open(os.path.join(ROOT, "android/app/build.gradle"), encoding="utf-8").read()
            and "CACHE_NAME = 'fcl-v3-1-0'" in open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
            and "v3.1.0" in open(os.path.join(ROOT, "README.md"), encoding="utf-8").read()
        ),
        "S7_mobile_offline_clean": (
            "polish.css" not in open(os.path.join(ROOT, "js/core/mobile.js"), encoding="utf-8").read()
            and "fcl-v3-1-0" in open(os.path.join(ROOT, "js/core/mobile.js"), encoding="utf-8").read()
            and "mentor.js" in open(os.path.join(ROOT, "js/core/mobile.js"), encoding="utf-8").read()
        ),
        "S7_hard_mode_real_classes": "ep-foe-chip" not in m2_txt and "epd-foes-box is-hard-compact" in m2_txt,
        "P4_arena_scars_live": "activateArenaScar" in e_txt and "bat-scar-pill" in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read(),
        "P4_shield_ripple": "shieldRipple" in e_txt and "shieldRipple" in open(os.path.join(ROOT, "js/battle/combat.js"), encoding="utf-8").read(),
        "V2_forge_ingots_boost": "cycleForgeBoost" in e_txt and "bat-ingot-bar" in open(os.path.join(ROOT, "index.html"), encoding="utf-8").read(),
        "V2_honest_auto_boss": "var isTacticalBoss = hasLiveBoss;" in open(os.path.join(ROOT, "js/battle/combat.js"), encoding="utf-8").read(),
        "V2_no_scar_spam": "Boolean(opts && opts.tactical)" in open(os.path.join(ROOT, "js/battle/vfx.js"), encoding="utf-8").read(),
        "V2_star1_ult_unlocked": "isHeroSkillUnlocked" in e_txt,
        "V2_boss_cinema_director": "BOSS_CINEMA_META" in e_txt and "splash_boss_lava" in e_txt and all(os.path.exists(os.path.join(ROOT, "assets/sprites/bosses/splash_boss_" + b + ".webp")) for b in ["lava","cryo","dragon","void","prime","astral"]),
        "V2_boss_parts_live": "BOSS_PARTS_DEFS" in e_txt and "damageBossPart" in e_txt and "bb-parts-row" in e_txt,
        "V2_seraphima_star1_ult": "sk.unlockStar === 3" in e_txt,
        "V2_parts_trophy_loot": "partsTrophyMat" in open(os.path.join(ROOT, "js/ui/modals.js"), encoding="utf-8").read(),
        "V2_rift_rule_breakers_6": all(k in open(os.path.join(ROOT, "js/data/modes-data.js"), encoding="utf-8").read() for k in ["rift_greedy_furnace","rift_parry_echo","rift_chain_shatter","rift_overforge_nova","rift_ingot_engine","rift_blood_boost"]),
        "V201_splash_early_preload": "splash_" in open(os.path.join(ROOT, "js/ui/modals.js"), encoding="utf-8").read() and "bSpIm.src" in e_txt,
        "V201_overforge_scar_cd": "_overforgeScarCd" in e_txt and "_overforgeScarCd" in open(os.path.join(ROOT, "js/battle/combat.js"), encoding="utf-8").read(),
        "V201_hero_stances_3": "iskraCharges" in open(os.path.join(ROOT, "js/battle/combat.js"), encoding="utf-8").read() and "ragnarBloodHeat" in open(os.path.join(ROOT, "js/battle/combat.js"), encoding="utf-8").read() and "bastWall" in open(os.path.join(ROOT, "js/battle/combat.js"), encoding="utf-8").read(),
        "V201_broken_part_visuals": "brokenPartsCnt" in open(os.path.join(ROOT, "js/battle/renderer.js"), encoding="utf-8").read(),
        "V202_raid_parts_reset": "if (this.initBossParts) this.initBossParts(u);" in open(os.path.join(ROOT, "js/battle/combat.js"), encoding="utf-8").read(),
        "V202_help_modal_v2": "СЛИТКИ ГОРНА И ЗАКАЛКА" in open(os.path.join(ROOT, "js/ui/story-qa.js"), encoding="utf-8").read(),
        "V202_onbody_part_reticles": "getBossPartScreenPos" in e_txt and "targetPartIdx === pti" in open(os.path.join(ROOT, "js/battle/renderer.js"), encoding="utf-8").read(),
        "V202_phase2_splash_flash": "p2SpImg" in open(os.path.join(ROOT, "js/battle/cinema.js"), encoding="utf-8").read(),
        "P4_intro08_2k": Image.open(os.path.join(ROOT, "assets/sprites/story/intro_08.webp")).size == (1440, 617),
        "S7_webkit_flex_preserved": "-webkit-flex" in open(os.path.join(ROOT, "css/ui-modals.css"), encoding="utf-8").read(),
        "S7_zero_broken_css_urls": all(
            os.path.exists(os.path.normpath(os.path.join(ROOT, "css", m.group(1).strip().split("?")[0].split("#")[0])))
            for cf in css_files
            for m in re.finditer(r"url\(\s*['\"]?([^)'\"]+)['\"]?\s*\)", open(os.path.join(ROOT, cf), encoding="utf-8").read())
            if not m.group(1).strip().startswith(("data:", "http:", "https:"))
        ),
        "S7_sw_100pct_coverage": (
            (lambda sw_u, dw: len(sw_u) == len(set(sw_u)) and len(dw - set(sw_u)) == 0 and len({u for u in sw_u if u != "./"} - dw) == 0)(
                re.findall(r'"(\./[^"]+)"', open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()),
                {
                    "./" + os.path.relpath(os.path.join(dp, fn), ROOT).replace("\\", "/")
                    for dp, _, fns in os.walk(ROOT)
                    if not any(os.path.relpath(dp, ROOT).replace("\\", "/") == p or os.path.relpath(dp, ROOT).replace("\\", "/").startswith(p + "/") for p in ["android", "docs", "tools"])
                    for fn in fns
                    if fn not in (".gitignore", ".nojekyll", "README.md", "GITHUB_UPLOAD_GUIDE.txt", "sw.js")
                }
            )
        ),
    }
    print("[P0 INVARIANTS]")
    for k, ok in invariants.items():
        if not ok: errors += 1
        print(f"  {k:24s}: {'PASS' if ok else 'FAIL'}")

    for zp in (zip_paths or []):
        if os.path.exists(zp):
            with zipfile.ZipFile(zp, "r") as zf:
                bad = zf.testzip()
                if bad is not None: errors += 1
                print(f"[ZIP] {os.path.basename(zp)}: {len(zf.infolist())} entries | CRC={'OK' if bad is None else 'FAIL:'+bad}")

    print(f"\nRESULT: {'ALL CHECKS PASSED' if errors == 0 else f'{errors} ERROR(S) FOUND'}")
    return errors

if __name__ == "__main__":
    sys.exit(run_verify(sys.argv[1:]))
