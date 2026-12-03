#!/usr/bin/env python3
"""Chroma-key the generated Aetherfall sprites (RGB on solid magenta) into
transparent RGBA PNGs for the PixiJS renderer.

- Key colour is sampled per file from its own corner pixels (magenta varies
  per file: e.g. (254,4,252) vs (178,43,127)).
- Distance-based alpha with a soft falloff + despill for anti-aliased edges.
- Buildings: trimmed to content bbox, downscaled to max 560px.
- Unit sheets (3200x800): split into 8 frames of 400x100, keyed, then all
  frames cropped to the UNION bbox so walk-cycle alignment is preserved.
- Combined sheet (2240x1120, 4 rows x 8 cols, ~280px cells): per-cell bbox
  detection (not a blind grid), rows = worker/swordsman/archer/knight.
- Terrain tiles (1920x1280): connected-component detection, 7 diamonds,
  named by centroid position.

Output: public/sprites/*.png
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = 'public/sprites-gen'
OUT = 'public/sprites'
os.makedirs(OUT, exist_ok=True)

def key_color(arr):
    """Sample the background colour from the four corners (5x5 patches)."""
    h, w, _ = arr.shape
    patches = np.concatenate([
        arr[:5, :5].reshape(-1, 3), arr[:5, -5:].reshape(-1, 3),
        arr[-5:, :5].reshape(-1, 3), arr[-5:, -5:].reshape(-1, 3)])
    return np.median(patches, axis=0)

def chroma_key(arr, tol_lo=38, tol_hi=90):
    """Return RGBA array: alpha 0 near key colour, 255 far, smooth between.
    Despill: pull edge pixels away from the key colour."""
    key = key_color(arr)
    a = arr.astype(np.float32)
    dist = np.sqrt(((a - key) ** 2).sum(axis=2))
    alpha = np.clip((dist - tol_lo) / max(1, tol_hi - tol_lo), 0, 1)
    # despill: for partially transparent pixels, remove key-colour component
    # (magenta = high R+B, low G): reduce R and B toward G where alpha < 1
    edge = alpha < 0.999
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = np.maximum(0, np.minimum(r, b) - g)  # magenta excess
    factor = (1 - alpha) * 0.9
    r2 = r - spill * factor
    b2 = b - spill * factor
    rgb = np.stack([r2, g, b2], axis=2)
    rgba = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8),
                      (alpha * 255).astype(np.uint8)])
    return rgba, key

def bbox_of_alpha(alpha, pad=2):
    ys, xs = np.where(alpha > 12)
    if len(xs) == 0:
        return None
    return (max(0, xs.min() - pad), max(0, ys.min() - pad),
            min(alpha.shape[1], xs.max() + 1 + pad),
            min(alpha.shape[0], ys.max() + 1 + pad))

def save_rgba(rgba, path, max_dim=None):
    im = Image.fromarray(rgba, 'RGBA')
    if max_dim and max(im.size) > max_dim:
        im.thumbnail((max_dim, max_dim), Image.LANCZOS)
    im.save(path)
    return im.size

def process_building(name, max_dim=560):
    p = os.path.join(SRC, f'building-{name}.png')
    arr = np.array(Image.open(p).convert('RGB'))
    rgba, key = chroma_key(arr)
    bb = bbox_of_alpha(rgba[..., 3], pad=3)
    if bb:
        rgba = rgba[bb[1]:bb[3], bb[0]:bb[2]]
    size = save_rgba(rgba, os.path.join(OUT, f'building-{name}.png'), max_dim)
    print(f'building-{name}: key={key.astype(int)} size={size}')

BUILDINGS = ['house-timber', 'citadel', 'barracks', 'farmhouse',
             'watchtower', 'wall', 'church', 'market']
for b in BUILDINGS:
    process_building(b)

def process_unit_sheet(name):
    p = os.path.join(SRC, f'unit-{name}-sheet.png')
    arr = np.array(Image.open(p).convert('RGB'))
    h, w, _ = arr.shape
    assert (w, h) == (3200, 800), f'{name} sheet is {w}x{h}'
    frames = []
    union = None
    for i in range(8):
        cell = arr[:, i * 400:(i + 1) * 400]
        rgba, _ = chroma_key(cell, tol_lo=30, tol_hi=80)
        frames.append(rgba)
        bb = bbox_of_alpha(rgba[..., 3], pad=1)
        if bb:
            union = bb if union is None else (
                min(union[0], bb[0]), min(union[1], bb[1]),
                max(union[2], bb[2]), max(union[3], bb[3]))
    print(f'unit-{name}: union bbox={union}')
    for i, rgba in enumerate(frames):
        crop = rgba[union[1]:union[3], union[0]:union[2]]
        size = save_rgba(crop, os.path.join(OUT, f'unit-{name}-{i}.png'))
        print(f'  frame {i}: {size}')

for u in ['worker', 'archer', 'knight', 'hero']:
    process_unit_sheet(u)

# ---- combined sheet: 4 rows x 8 cols, ~280x280 cells, per-cell bbox ----
arr = np.array(Image.open(os.path.join(SRC, 'combined-spritesheet.png')).convert('RGB'))
H, W, _ = arr.shape
rows, cols = 4, 8
row_names = ['worker', 'swordsman', 'archer', 'knight']
ch, cw = H // rows, W // cols
union_by_row = {}
cells = {}
for r in range(rows):
    for c in range(cols):
        cell = arr[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
        rgba, _ = chroma_key(cell, tol_lo=30, tol_hi=80)
        cells[(r, c)] = rgba
        bb = bbox_of_alpha(rgba[..., 3], pad=1)
        if bb:
            u = union_by_row.get(r)
            union_by_row[r] = bb if u is None else (
                min(u[0], bb[0]), min(u[1], bb[1]),
                max(u[2], bb[2]), max(u[3], bb[3]))
for r in range(rows):
    u = union_by_row[r]
    print(f'combined row {row_names[r]}: union bbox={u} cell={cw}x{ch}')
    for c in range(cols):
        rgba = cells[(r, c)]
        crop = rgba[u[1]:u[3], u[0]:u[2]]
        size = save_rgba(crop, os.path.join(OUT, f'combined-{row_names[r]}-{c}.png'))
        print(f'  frame {c}: {size}')

# ---- terrain tiles: connected components ----
arr = np.array(Image.open(os.path.join(SRC, 'terrain-tiles.png')).convert('RGB'))
rgba, key = chroma_key(arr, tol_lo=38, tol_hi=90)
mask = rgba[..., 3] > 40
lab, n = ndimage.label(mask)
print(f'terrain: {n} components, key={key.astype(int)}')
comps = []
for i in range(1, n + 1):
    ys, xs = np.where(lab == i)
    if len(xs) < 2000:
        print(f'  skip tiny component {i}: {len(xs)} px')
        continue
    comps.append((xs.mean(), ys.mean(), xs.min(), ys.min(), xs.max(), ys.max(), len(xs)))
comps.sort(key=lambda t: (t[1] // 400, t[0]))  # top row first, then left->right
names = ['grass-flower', 'grass-dirt', 'dirt', 'cobble',
         'road', 'farm', 'shore']
print(f'terrain: {len(comps)} usable components')
for (cx, cy, x0, y0, x1, y1, npx), name in zip(comps, names):
    pad = 4
    crop = rgba[max(0, y0 - pad):y1 + 1 + pad, max(0, x0 - pad):x1 + 1 + pad]
    size = save_rgba(crop, os.path.join(OUT, f'terrain-{name}.png'), max_dim=420)
    print(f'  terrain-{name}: centroid=({cx:.0f},{cy:.0f}) px={npx} size={size}')
print('DONE')
