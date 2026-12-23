"""Cut the campaign photograph into the layers of the home page opening.

Usage: python scripts/prepare-layers.py <source-dir>
The directory holds campaign-1600.webp, the whole photograph, and campaign-cut-1600.png, a rough
cut-out of its three figures.
Outputs in public/img: hero-{a,b,c}-<width>.{avif,webp}, one layer for each figure, and
hero-{a,b,c}-c.{avif,webp}, the same layer in its own colours.

A rough cut-out keeps the bright wall that shows between curls, which reads as a pale halo on a
dark page. The figures stand in front of a white wall, so the wall is worked out behind them and
each pixel becomes as transparent as the amount of wall it holds. The wall's light is then taken
out of the pixel. Blue separates best: brown hair, skin and beige cloth are all dark in blue.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

SRC, OUT = Path(sys.argv[1]), Path('public/img')
CROP = (32, 328, 1559, 2190)

# Outlines in cropped campaign pixels. The first two separate the walkers from each other.
FRONT = [(1010, 0), (1527, 0), (1527, 1862), (790, 1862), (800, 1690), (985, 1655), (985, 1560),
         (968, 1540), (972, 1100), (990, 900), (1000, 420)]
MIDDLE_LEFT = [(0, 0), (520, 0), (520, 640), (470, 860), (452, 1130), (474, 1300), (470, 1495),
               (360, 1495), (355, 1862), (0, 1862)]
# Where hair meets the wall, then the face and shoulders inside that area, traced closely.
HAIR = {
    'b': [(570, 40), (970, 40), (970, 450), (570, 450)],
    'c': [(1030, 0), (1526, 0), (1526, 440), (1030, 440)],
}
FACE = {
    'b': [(655, 250), (647, 268), (634, 287), (639, 299), (649, 302), (646, 314), (647, 328), (652, 341),
          (653, 353), (667, 362), (700, 366), (713, 377), (716, 388), (760, 388), (760, 250)],
    'c': [(1154, 156), (1141, 188), (1126, 215), (1133, 236), (1131, 250), (1137, 267), (1139, 285),
          (1148, 303), (1163, 309), (1190, 309), (1209, 316), (1218, 335), (1222, 358), (1280, 350), (1280, 156)],
}
SHOULDERS = {
    'b': [(560, 450), (600, 422), (640, 400), (684, 388), (716, 383), (800, 386), (840, 401), (872, 430), (885, 450)],
    'c': [(1152, 440), (1163, 423), (1184, 391), (1195, 376), (1210, 361), (1225, 347), (1257, 333), (1287, 320), (1319, 317),
          (1347, 332), (1367, 351), (1388, 384), (1415, 440)],
}
# The drawstring that hangs clear of her sweatshirt.
STRING = [(1148, 306), (1176, 306), (1180, 440), (1150, 440)]


def save(im, name, avif=57, webp=80):
    im.save(OUT / f'{name}.avif', quality=avif, speed=5)
    im.save(OUT / f'{name}.webp', quality=webp, method=6)


def polygon(size, points):
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return np.asarray(mask) > 0


def smoothstep(low, high, x):
    t = np.clip((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def blur(values, sigma):
    """A Gaussian blur. Wide ones run on a quarter-size copy, which looks the same and is fast."""
    values = values.astype(np.float32)
    if sigma < 10:
        return ndimage.gaussian_filter(values, sigma, truncate=3)
    h, w = values.shape
    small = np.asarray(Image.fromarray(values).resize((w // 4, h // 4), Image.BOX))
    small = ndimage.gaussian_filter(small, sigma / 4, truncate=3)
    return np.asarray(Image.fromarray(small).resize((w, h), Image.BILINEAR))


def spread(values, weight, sigmas):
    """Carry values out from where the weight is, using the nearest ones first."""
    filled = np.zeros_like(values)
    left = np.ones(weight.shape, np.float32)
    for sigma in sigmas:
        reach = blur(weight, sigma)
        share = left * np.clip(reach * 12, 0, 1)
        for k in range(values.shape[2]):
            filled[..., k] += share * blur(values[..., k] * weight, sigma) / np.maximum(reach, 1e-5)
        left = left - share
    return filled + left[..., None] * np.average(values.reshape(-1, values.shape[2]), axis=0, weights=weight.ravel())


photo = Image.open(SRC / 'campaign-1600.webp').convert('RGB').crop(CROP)
rough = Image.open(SRC / 'campaign-cut-1600.png').convert('RGBA').getchannel('A').crop(CROP)
size = photo.size
colour = np.asarray(photo, dtype=np.float32)
kept = np.asarray(rough, dtype=np.float32) / 255
trimmed = np.asarray(rough.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7)), dtype=np.float32) / 255
front = polygon(size, FRONT)
left_figure = polygon(size, MIDDLE_LEFT) & ~front
regions = {'a': left_figure, 'b': ~front & ~left_figure, 'c': front}

# The wall as it would look with nobody there, and how much of it each pixel hides.
outside = ndimage.binary_erosion(kept < 0.02, iterations=4).astype(np.float32)
wall = spread(colour, outside, (5, 12, 30, 80))
hides = np.clip((wall[..., 2] - colour[..., 2]) / np.maximum(wall[..., 2] - 30, 30), 0, 1)
# Brightness is recorded more finely than colour, so single strands are read from both.
LUMA = np.array([0.299, 0.587, 0.114], np.float32)
tone = wall @ LUMA
tone = np.clip((tone - colour @ LUMA) / np.maximum(tone - 34, 30), 0, 1)
fine = 0.6 * tone + 0.4 * hides


def matte(name):
    region = regions[name]
    alpha = trimmed.copy()
    if name == 'a':
        return np.where(region, alpha, 0), colour
    head = polygon(size, HAIR[name])
    face = polygon(size, FACE[name])
    shoulders = polygon(size, SHOULDERS[name])
    hair = head & ~shoulders
    rows = np.arange(size[1])[:, None]

    # Cloth and skin have firm edges: compare each pixel with the solid figure just inside it.
    solid = ndimage.binary_erosion(kept > 0.98, iterations=6) & region
    inner = spread(hides[..., None], (solid & (~hair | face)).astype(np.float32), (4, 10, 30))[..., 0]
    ratio = np.clip(hides / np.maximum(inner, 0.2), 0, 1)
    firm = np.minimum(ndimage.grey_dilation(kept, 3), smoothstep(0.1, 0.95, ratio))
    on_wall = rows < 1130
    alpha = np.where(on_wall & ~solid, firm, alpha)
    alpha = np.where(shoulders & solid, 1, alpha)
    held = np.where(on_wall & ~solid, ratio, alpha)

    # Hair is as solid as it is dark, and fully solid once it is dense.
    dense = smoothstep(0.68, 0.88, blur(fine, 4.5))
    strands = np.clip(smoothstep(0.05, 0.18, fine) * fine * 1.3, 0, 1)
    strands = strands + (1 - strands) * dense
    core = ndimage.binary_opening(dense > 0.5, iterations=8)
    near = smoothstep(60, 40, ndimage.distance_transform_edt(~core))
    if name == 'c':
        near = np.where(polygon(size, STRING), 1, near)
    strands = strands * near
    skin = np.where(face, np.where(solid, 1, smoothstep(0.35, 0.95, ratio)), 0)
    alpha = np.where(hair, np.maximum(strands, skin), np.where(head, np.maximum(alpha, strands), alpha))
    held = np.where(face, np.where(solid, 1, np.maximum(ratio, 0.3)), np.where(hair, alpha, held))
    alpha = np.where(region, alpha, 0).astype(np.float32)

    # Take the wall's light back out, then steady the faintest pixels with their neighbours.
    clean = np.clip((colour - (1 - held[..., None]) * wall) / np.maximum(held[..., None], 0.08), 0, 255)
    trust = np.where(region & (alpha > 0.9), 1, 0).astype(np.float32)
    local = spread(clean, trust, (3, 8, 20))
    # Loose hair takes its shade from the solid hair only, never from the face or the shoulders.
    depth = ndimage.distance_transform_edt(dense > 0.5)
    tress = spread(clean, (hair & ~face & (depth > 10)).astype(np.float32), (6, 14, 40))
    # A single strand is darker than the mass, which is brightened by its highlights.
    base = np.where((hair & ~face)[..., None], tress * 0.5, local)
    mix = smoothstep(0.35, 0.9, held)[..., None]
    blended = np.clip(clean, base * 0.6, base * 3.4 + 25) * mix + np.minimum(base, clean + 40) * (1 - mix)
    # Only the side that meets the wall is a rim, not where hair falls on a face or a shoulder.
    depth = ndimage.distance_transform_edt((dense > 0.5) | face | shoulders)
    # Near the rim the hair is lighter than it is deeper in: that light is the wall showing
    # through. Bring its average down to the hair behind it, and leave each curl its shading.
    weight = np.where(hair & ~face, alpha, 0).astype(np.float32)
    around = blur(blended.mean(axis=2) * weight, 5) / np.maximum(blur(weight, 5), 1e-3)
    target = tress.mean(axis=2) * (0.62 + 0.04 * np.clip(depth, 0, 50))
    gain = np.where(hair & ~face, np.clip(target / np.maximum(around, 1), 0.3, 1), 1)
    edge = (alpha > 0) & ((held < 0.995) | (hair & ~face))
    # Well inside the hair the photograph is already right.
    inside = np.where(hair & ~face, smoothstep(12, 30, depth), 0)[..., None]
    blended = blended * gain[..., None] * (1 - inside) + colour * inside
    return alpha, np.where(edge[..., None], blended, colour)


def grade(rgb):
    light = rgb @ LUMA / 255
    light = np.clip((light - 0.03) / 0.92, 0, 1) ** 0.74
    return (np.clip(light, 0, 1) * 250).astype(np.uint8)


for name in 'bc' if len(sys.argv) > 2 else 'abc':
    alpha, rgb = matte(name)
    # Drop crumbs that belong to nobody, but keep loose strands beside the hair.
    labels, _ = ndimage.label(ndimage.binary_dilation(alpha > 0.12, iterations=3))
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    alpha = np.where(ndimage.binary_dilation(labels == sizes.argmax(), iterations=4), alpha, 0)
    layer = Image.merge('LA', (Image.fromarray(grade(rgb)), Image.fromarray((alpha * 255).round().astype(np.uint8)))).convert('RGBA')
    box = Image.fromarray(np.where(alpha > 0.1, 255, 0).astype(np.uint8)).getbbox()
    piece = layer.crop(box)
    natural = np.dstack((np.clip(rgb * 1.04, 0, 250), alpha * 255)).round().astype(np.uint8)
    natural = Image.fromarray(natural, 'RGBA').crop(box)
    w, h = size
    print(name, piece.size, [round(v, 4) for v in (box[0] / w, box[1] / h, (box[2] - box[0]) / w, (box[3] - box[1]) / h)], flush=True)
    if len(sys.argv) > 2:
        piece.save(Path(sys.argv[2]) / f'layer-{name}.png')
        natural.save(Path(sys.argv[2]) / f'colour-{name}.png')
        continue
    for width in (360, piece.width):
        save(piece.resize((width, round(piece.height * width / piece.width)), Image.LANCZOS), f'hero-{name}-{width}')
    save(natural, f'hero-{name}-c')
