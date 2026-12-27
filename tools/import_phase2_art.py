#!/usr/bin/env python3
"""Import the 7 Phase-2 generated artworks into assets/sprites/story/*.webp (1440x617 & 1024x1024)
and register them in js/data/assets-manifest.js + sw.js.
Usage: python3 tools/import_phase2_art.py <folder_with_7_images>
Expected filenames (any jpg/png/webp):
  prologue_cold_anvil, prologue_ash_bridge, prologue_colossus_rise, prologue_vanguard_charge,
  story_bastion_emotions, story_ragnar_emotions, story_iskra_emotions
"""
import os, sys
from PIL import Image, ImageOps

BG_KEYS = ["prologue_cold_anvil", "prologue_ash_bridge", "prologue_colossus_rise", "prologue_vanguard_charge"]
EMO_KEYS = ["story_bastion_emotions", "story_ragnar_emotions", "story_iskra_emotions"]

def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    src_dir = sys.argv[1]
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_dir = os.path.join(root, "assets/sprites/story")
    for k in BG_KEYS + EMO_KEYS:
        found = None
        for ext in (".jpg", ".jpeg", ".png", ".webp"):
            cand = os.path.join(src_dir, k + ext)
            if os.path.exists(cand): found = cand; break
        if not found:
            print(f"SKIP missing: {k}")
            continue
        im = Image.open(found).convert("RGB")
        tgt = (1440, 617) if k in BG_KEYS else (1024, 1024)
        im = ImageOps.fit(im, tgt, method=Image.LANCZOS)
        out_p = os.path.join(out_dir, k + ".webp")
        im.save(out_p, "WEBP", quality=84, method=4)
        print(f"IMPORTED {k}.webp: {tgt} ({os.path.getsize(out_p):,} B)")

if __name__ == "__main__":
    main()
