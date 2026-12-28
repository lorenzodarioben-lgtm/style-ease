"""Bake the shop's photographs into one matching black-and-white grade.

Usage:
  python scripts/prepare-images.py <source-dir>
  python scripts/prepare-images.py --manifest <manifest.json>

Manifest mode accepts a JSON object with:
  {
    "products": { "p21": "path/to/raw.jpg", ... },   # 4:5 portrait -> 480, 960 (B&W) + c (720x900 colour)
    "campaigns": { "col-monolith": "path/to/raw.jpg" } # 4:3 landscape -> 640, 1200 (B&W) + c (1200x900 colour)
  }

Grading once here replaces live CSS filters in the browser and ensures every new photograph matches
the exact silver-ceiling monochrome curve of the original catalogue.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path('public/img')
OUT.mkdir(parents=True, exist_ok=True)


def grade(im):
    a = np.asarray(im.convert('L'), dtype=np.float32) / 255
    lo, hi = np.percentile(a, (1, 99.5))
    a = np.clip((a - lo) / max(hi - lo, 1e-5), 0, 1)
    mean = max(float(a.mean()), 1e-4)
    # Bright photographs come down gently, and keep the detail in dark cloth.
    a = a ** float(np.clip(np.log(0.46) / np.log(mean), 1, 1.35))
    a = a + 0.045 * np.sin(2 * np.pi * (a - 0.5))
    # Studio-white backgrounds settle to silver, so no tile glares on a black page.
    ceiling = 0.80 if mean > 0.62 else 0.94
    return Image.fromarray((np.clip(a, 0, 1) * ceiling * 255).astype(np.uint8), 'L')


def save(im, name, avif=52, webp=74):
    im.save(OUT / f'{name}.avif', quality=avif, speed=6)
    im.save(OUT / f'{name}.webp', quality=webp, method=6)


def frame(im, aspect=1.25, vertical_bias=0.42):
    """Crop to a target height/width aspect ratio (1.25 = 4:5 portrait, 0.75 = 4:3 landscape)."""
    w, h = im.size
    if h > w * aspect:
        nh = round(w * aspect)
        top = round((h - nh) * vertical_bias)
        return im.crop((0, top, w, top + nh))
    nw = round(h / aspect)
    left = (w - nw) // 2
    return im.crop((left, 0, left + nw, h))


def process_product(name, src_path):
    im = frame(Image.open(src_path).convert('RGB'), aspect=1.25, vertical_bias=0.35)
    g = grade(im)
    save(g.resize((960, 1200), Image.LANCZOS), f'{name}-960')
    save(g.resize((480, 600), Image.LANCZOS), f'{name}-480')
    save(im.resize((720, 900), Image.LANCZOS), f'{name}-c')
    return name


def process_campaign(name, src_path):
    im = Image.open(src_path).convert('RGB')
    bias = 0.14 if im.height > im.width else 0.45
    im = frame(im, aspect=0.75, vertical_bias=bias)
    g = grade(im)
    save(g.resize((1200, 900), Image.LANCZOS), f'{name}-1200')
    save(g.resize((640, 480), Image.LANCZOS), f'{name}-640')
    save(im.resize((1200, 900), Image.LANCZOS), f'{name}-c')
    return name


if len(sys.argv) >= 3 and sys.argv[1] == '--manifest':
    manifest = json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
    jobs = []
    for name, src_path in manifest.get('products', {}).items():
        jobs.append((process_product, name, src_path))
    for name, src_path in manifest.get('campaigns', {}).items():
        jobs.append((process_campaign, name, src_path))
    with ThreadPoolExecutor(4) as pool:
        done = list(pool.map(lambda job: job[0](job[1], job[2]), jobs))
    print(f'Processed {len(done)} image sets from manifest.')
else:
    src_dir = Path(sys.argv[1])
    with ThreadPoolExecutor(4) as pool:
        list(
            pool.map(
                lambda i: process_product(f'p{i}', src_dir / f'p{i}-960.webp'),
                range(1, 21),
            )
        )

total = sum(p.stat().st_size for p in OUT.iterdir())
print(f'{len(list(OUT.iterdir()))} files, {total / 1e6:.2f} MB')
