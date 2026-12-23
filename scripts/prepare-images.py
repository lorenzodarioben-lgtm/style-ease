"""Bake the shop's photographs into one matching black-and-white grade.

Usage: python scripts/prepare-images.py <source-dir>
The source directory holds pN-960.webp, the locally saved catalogue photographs. Grading once
here replaces the live CSS filters that used to run on every photograph in the browser.
Outputs in public/img: pN-{480,960}.{avif,webp} (graded) and pN-c.{avif,webp} (original colour).
Run prepare-layers.py next for the parts that move on their own.
"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path('public/img')
OUT.mkdir(parents=True, exist_ok=True)


def grade(im):
    a = np.asarray(im.convert('L'), dtype=np.float32) / 255
    lo, hi = np.percentile(a, (1, 99.5))
    a = np.clip((a - lo) / (hi - lo), 0, 1)
    mean = a.mean()
    # Bright photographs come down gently, and keep the detail in dark cloth.
    a = a ** float(np.clip(np.log(0.46) / np.log(mean), 1, 1.35))
    a = a + 0.045 * np.sin(2 * np.pi * (a - 0.5))
    # Studio-white backgrounds settle to silver, so no tile glares on a black page.
    ceiling = 0.80 if mean > 0.62 else 0.94
    return Image.fromarray((np.clip(a, 0, 1) * ceiling * 255).astype(np.uint8), 'L')


def save(im, name, avif=52, webp=74):
    im.save(OUT / f'{name}.avif', quality=avif, speed=6)
    im.save(OUT / f'{name}.webp', quality=webp, method=6)


def frame(im):
    """Crop to the shop's 4:5 frame, keeping the upper part where heads and objects sit."""
    w, h = im.size
    if h > w * 1.25:
        nh = round(w * 1.25)
        top = round((h - nh) * 0.42)
        return im.crop((0, top, w, top + nh))
    nw = round(h / 1.25)
    left = (w - nw) // 2
    return im.crop((left, 0, left + nw, h))


def product(i):
    im = frame(Image.open(SRC / f'p{i}-960.webp').convert('RGB'))
    g = grade(im)
    save(g.resize((960, 1200), Image.LANCZOS), f'p{i}-960')
    save(g.resize((480, 600), Image.LANCZOS), f'p{i}-480')
    save(im.resize((720, 900), Image.LANCZOS), f'p{i}-c')


with ThreadPoolExecutor(4) as pool:
    list(pool.map(product, range(1, 21)))

total = sum(p.stat().st_size for p in OUT.iterdir())
print(f'{len(list(OUT.iterdir()))} files, {total / 1e6:.2f} MB')
