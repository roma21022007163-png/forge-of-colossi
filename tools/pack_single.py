#!/usr/bin/env python3
"""Packs modular Forge of Colossi repo into a single standalone offline HTML file."""
import base64
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    out_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'forge_of_colossi_playable.html')
    with open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8') as f:
        html = f.read()

    # Inline CSS
    def inline_css(m):
        rel = m.group(1)
        with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as cf:
            return '<style>\n' + cf.read().strip() + '\n</style>'

    html = re.sub(r'<link[^>]+href="([^"]+\.css)"[^>]*>', inline_css, html)

    # Collect and inline JS scripts in exact order
    scripts = re.findall(r'<script[^>]+src="([^"]+\.js)"[^>]*></script>', html)
    bundled = []
    for rel in scripts:
        with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as jf:
            code = jf.read().strip()
        if rel == 'js/config.js':
            def embed_asset(am):
                key, sep, asset_rel = am.group(1), am.group(2), am.group(3)
                ext = os.path.splitext(asset_rel)[1].lstrip('.').lower()
                mime = 'jpeg' if ext == 'jpg' else ext
                with open(os.path.join(ROOT, asset_rel), 'rb') as af:
                    b64 = base64.b64encode(af.read()).decode('ascii')
                return f"{key}{sep}'data:image/{mime};base64,{b64}'"
            code = re.sub(r"([a-zA-Z0-9_]+)(\s*:\s*)'(assets/[^']+)'", embed_asset, code)
        bundled.append(f"// === {rel} ===\n{code}")

    full_script = '<script>\n' + '\n\n'.join(bundled) + '\n</script>'

    # Replace consecutive script tags with one bundle
    script_block_re = re.compile(r'(?:<script[^>]+src="[^"]+\.js"[^>]*></script>\s*)+', re.S)
    html = script_block_re.sub(lambda _: full_script + '\n', html, count=1)

    with open(out_path, 'w', encoding='utf-8') as out:
        out.write(html)
    print(f"Packed {len(scripts)} JS modules into {out_path} ({os.path.getsize(out_path)/1024:.1f} KB)")


if __name__ == '__main__':
    main()
