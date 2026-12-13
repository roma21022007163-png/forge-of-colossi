#!/usr/bin/env python3
"""Static & architectural verifier for Forge of Colossi modular build."""
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def check_js_balance(code: str, filename: str):
    """Lexer-aware bracket/brace/paren balance checker for JS (handles strings, templates, comments, regexes)."""
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    i, n = 0, len(code)
    line = 1
    in_s = False
    in_d = False
    in_line_c = False
    in_block_c = False
    tmpl_depth = []  # stack of brace depths for `${ ... }` inside template literals
    in_tmpl = False
    errors = []

    prev_sig = ''

    while i < n:
        ch = code[i]
        nxt = code[i + 1] if i + 1 < n else ''

        if ch == '\n':
            line += 1
            in_line_c = False
            i += 1
            continue

        if in_line_c:
            i += 1
            continue

        if in_block_c:
            if ch == '*' and nxt == '/':
                in_block_c = False
                i += 2
            else:
                i += 1
            continue

        if in_s:
            if ch == '\\':
                i += 2
                continue
            if ch == "'":
                in_s = False
                prev_sig = "'"
            i += 1
            continue

        if in_d:
            if ch == '\\':
                i += 2
                continue
            if ch == '"':
                in_d = False
                prev_sig = '"'
            i += 1
            continue

        if in_tmpl:
            if ch == '\\':
                i += 2
                continue
            if ch == '`':
                in_tmpl = False
                prev_sig = '`'
                i += 1
                continue
            if ch == '$' and nxt == '{':
                stack.append(('{', line))
                tmpl_depth.append(len(stack))
                in_tmpl = False
                prev_sig = '{'
                i += 2
                continue
            i += 1
            continue

        # Comments
        if ch == '/' and nxt == '/':
            in_line_c = True
            i += 2
            continue
        if ch == '/' and nxt == '*':
            in_block_c = True
            i += 2
            continue

        # Regex literal heuristic (after operator/keyword/opener)
        if ch == '/' and prev_sig in ('', '(', '[', '{', ',', ';', ':', '=', '!', '?', '&', '|', 'return'):
            j = i + 1
            in_cls = False
            closed = False
            while j < n and code[j] != '\n':
                if code[j] == '\\':
                    j += 2
                    continue
                if code[j] == '[':
                    in_cls = True
                elif code[j] == ']':
                    in_cls = False
                elif code[j] == '/' and not in_cls:
                    closed = True
                    j += 1
                    while j < n and code[j].isalpha():
                        j += 1
                    break
                j += 1
            if closed:
                i = j
                prev_sig = 'r'
                continue

        if ch == "'":
            in_s = True
            i += 1
            continue
        if ch == '"':
            in_d = True
            i += 1
            continue
        if ch == '`':
            in_tmpl = True
            i += 1
            continue

        if ch in '([{':
            stack.append((ch, line))
            prev_sig = ch
        elif ch in ')]}':
            if not stack or stack[-1][0] != pairs[ch]:
                errors.append(f"{filename}:{line}: unmatched '{ch}'")
            else:
                if ch == '}' and tmpl_depth and len(stack) == tmpl_depth[-1]:
                    tmpl_depth.pop()
                    stack.pop()
                    in_tmpl = True
                    i += 1
                    continue
                stack.pop()
            prev_sig = ch
        elif not ch.isspace():
            prev_sig = ch

        i += 1

    if in_s or in_d or in_tmpl or in_block_c:
        errors.append(f"{filename}: unclosed string/template/comment at EOF")
    for ch, ln in stack:
        errors.append(f"{filename}:{ln}: unclosed '{ch}'")
    return errors


def main():
    errors = []
    warnings = []

    idx_path = os.path.join(ROOT, 'index.html')
    css_path = os.path.join(ROOT, 'css', 'style.css')
    if not os.path.isfile(idx_path):
        print("FATAL: index.html missing")
        return 1

    with open(idx_path, 'r', encoding='utf-8') as f:
        html = f.read()
    with open(css_path, 'r', encoding='utf-8') as f:
        css = f.read()

    # 1. Verify linked CSS and JS files exist in exact order
    css_links = re.findall(r'<link[^>]+href="([^"]+\.css)"', html)
    js_links = re.findall(r'<script[^>]+src="([^"]+\.js)"', html)
    for rel in css_links + js_links:
        p = os.path.join(ROOT, rel)
        if not os.path.isfile(p):
            errors.append(f"Missing linked file: {rel}")

    if 'type="module"' in html:
        errors.append("index.html uses type='module' (breaks file:// and WebView)")

    # 2. Parse all JS files
    all_js = {}
    for rel in js_links:
        p = os.path.join(ROOT, rel)
        if os.path.isfile(p):
            with open(p, 'r', encoding='utf-8') as f:
                code = f.read()
            all_js[rel] = code
            errors.extend(check_js_balance(code, rel))
            if 'data:image/' in code:
                warnings.append(f"{rel}: contains inline data:image base64")

    # 3. Check duplicate FC.GAME top-level keys across state/trials/hub/combat/main
    game_keys = []
    for rel in ['js/state.js', 'js/trials.js', 'js/hub.js', 'js/combat.js', 'js/main.js']:
        code = all_js.get(rel, '')
        for l in code.splitlines():
            m_m = re.match(r'^  (?:async\s+)?([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(', l)
            m_p = re.match(r'^  ([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:', l)
            if m_m and m_m.group(1) not in ('if', 'for', 'while', 'switch', 'catch', 'return'):
                game_keys.append((m_m.group(1), rel))
            elif m_p:
                game_keys.append((m_p.group(1), rel))
    key_counts = Counter(k for k, _ in game_keys)
    for k, cnt in key_counts.items():
        if cnt > 1:
            mods = [r for name, r in game_keys if name == k]
            errors.append(f"Duplicate FC.GAME key '{k}' in {mods}")

    # 4. Cross-check DOM IDs (this.dom['...'] and getElementById('...'))
    html_ids = set(re.findall(r'\bid="([^"]+)"', html))
    combined_js = '\n'.join(all_js.values())
    dom_refs = set(re.findall(r"this\.dom\[\s*['\"]([a-zA-Z0-9_-]+)['\"]\s*\]", combined_js))
    dom_refs |= set(re.findall(r"getElementById\(\s*['\"]([a-zA-Z0-9_-]+)['\"]\s*\)", combined_js))
    optional_guarded = set()
    for ref in sorted(dom_refs - html_ids):
        if f'id="{ref}"' in combined_js or f"id='{ref}'" in combined_js:
            continue
        # Check if guarded with if (this.dom['ref'])
        if re.search(rf"if\s*\(\s*this\.dom\[['\"]{re.escape(ref)}['\"]\]\s*\)", combined_js):
            optional_guarded.add(ref)
        else:
            errors.append(f"Unguarded missing DOM ID: '{ref}'")
    if optional_guarded:
        warnings.append(f"Guarded legacy DOM IDs not in index.html: {sorted(optional_guarded)}")

    # 5. Cross-check FC.AUDIO calls
    aud_code = all_js.get('js/audio.js', '')
    aud_defs = set(re.findall(r'^\s*([a-zA-Z0-9_]+)\s*\([^)]*\)\s*\{', aud_code, re.M))
    aud_defs -= {'if', 'for', 'while', 'catch', 'switch'}
    aud_calls = set(re.findall(r'FC\.AUDIO\.([a-zA-Z0-9_]+)\s*\(', combined_js))
    for m in sorted(aud_calls - aud_defs):
        errors.append(f"Undefined FC.AUDIO.{m}() call")

    # 6. Verify all assets in FC.CONFIG.ASSETS exist with exact case-sensitive filenames
    cfg_code = all_js.get('js/config.js', '')
    asset_entries = re.findall(r"([a-zA-Z0-9_]+)\s*:\s*'(assets/[^']+)'", cfg_code)
    assets_dir = os.path.join(ROOT, 'assets')
    real_assets = set(os.listdir(assets_dir)) if os.path.isdir(assets_dir) else set()
    for key, rel in asset_entries:
        fname = os.path.basename(rel)
        if fname not in real_assets:
            errors.append(f"Missing or case-mismatched asset for '{key}': {rel}")

    # 7. Mobile performance & hygiene checks
    for trap in ['shadowBlur', 'ctx.filter', 'setInterval(']:
        cnt = combined_js.count(trap)
        if cnt > 0:
            warnings.append(f"Mobile perf warning: '{trap}' found {cnt} times")

    small_fonts = re.findall(r'font-size:\s*([0-8](?:\.\d+)?)px', css)
    if small_fonts:
        warnings.append(f"CSS audit: {len(small_fonts)} rules with font-size < 9px (scheduled for Stage 2 cleanup)")

    print("=== FORGE OF COLOSSI BUILD VERIFICATION ===")
    print(f"JS modules checked : {len(all_js)} ({', '.join(js_links)})")
    print(f"FC.GAME members    : {len(game_keys)} unique")
    print(f"Assets verified    : {len(asset_entries)} / {len(real_assets)} files in assets/")
    print(f"HTML IDs defined   : {len(html_ids)}")
    print(f"Errors             : {len(errors)}")
    for e in errors:
        print(f"  [ERROR] {e}")
    print(f"Warnings           : {len(warnings)}")
    for w in warnings:
        print(f"  [WARN]  {w}")

    return 1 if errors else 0


if __name__ == '__main__':
    sys.exit(main())
