#!/usr/bin/env python3
"""Cleanup pass: re-process unit sheets, combined sheet and terrain tiles
with connected-component filtering (removes neighbour-frame bleed at cell
edges) and stronger despill for the combined sheet's saturated magenta."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = 'public/sprites-gen'
OUT = 'public/sprites'

def key_color(arr):
    h, w, _ = arr.shape
    patches = np.concatenate([
        arr[:5, :5].reshape(-1, 3), arr[:5, -5:].reshape(-1, 3),
        arr[-5:, :5].reshape(-1, 3), arr[-5:, -5:].reshape(-1, 3)])
    return np.median(patches, axis=0)

def chroma_key(arr, tol_lo=32, tol_hi=95, despill=0.95):
    key = key_color(arr)
    a = arr.astype(np.float32)
    dist = np.sqrt(((a - key) ** 2).sum(axis=2))
    alpha = np.clip((dist - tol_lo) / max(1, tol_hi - tol_lo), 0, 1)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = np.maximum(0, np.minimum(r, b) - g)
    factor = (1 - alpha) * despill
    rgb = np.stack([r - spill * factor, g, b - spill * factor], axis=2)
    return np.dstack([np.clip(rgb, 0, 255).astype(np.uint8),
                      (alpha * 255).astype(np.uint8)]), key

def filter_components(rgba, max_gap=170, min_area=250):
    """Keep the largest alpha component plus nearby components (legit debris
    like wood chips / slash sparks); drop far-away neighbour-frame bleed."""
    alpha = rgba[..., 3] > 40
    lab, n = ndimage.label(alpha)
    if n <= 1:
        return rgba
    sizes = ndimage.sum_labels(alpha, lab, range(1, n + 1))
    main = int(np.argmax(sizes)) + 1
    cy, cx = ndimage.center_of_mass(alpha, lab, main)
    keep = np.zeros_like(alpha)
    for i in range(1, n + 1):
        if sizes[i - 1] < min_area:
            continue
        y2, x2 = ndimage.center_of_mass(alpha, lab, i)
        d = ((y2 - cy) ** 2 + (x2 - cx) ** 2) ** 0.5
        if i == main or d < max_gap:
            keep |= (lab == i)
    out = rgba.copy()
    out[..., 3] = np.where(keep, out[..., 3], 0)
    return out

def bbox_of_alpha(alpha, pad=1):
    ys, xs = np.where(alpha > 12)
    if len(xs) == 0:
        return None
    return (max(0, xs.min() - pad), max(0, ys.min() - pad),
            min(alpha.shape[1], xs.max() + 1 + pad),
            min(alpha.shape[0], ys.max() + 1 + pad))

def save(rgba, path):
    Image.fromarray(rgba, 'RGBA').save(path)

def process_unit_sheet(name):
    arr = np.array(Image.open(os.path.join(SRC, f'unit-{name}-sheet.png')).convert('RGB'))
    frames, union = [], None
    for i in range(8):
        cell = arr[:, i * 400:(i + 1) * 400]
        rgba, _ = chroma_key(cell)
        rgba = filter_components(rgba)
        frames.append(rgba)
        bb = bbox_of_alpha(rgba[..., 3])
        if bb:
            union = bb if union is None else (
                min(union[0], bb[0]), min(union[1], bb[1]),
                max(union[2], bb[2]), max(union[3], bb[3]))
    print(f'unit-{name}: union={union}')
    for i, rgba in enumerate(frames):
        save(rgba[union[1]:union[3], union[0]:union[2]],
             os.path.join(OUT, f'unit-{name}-{i}.png'))

for u in ['worker', 'archer', 'knight', 'hero']:
    process_unit_sheet(u)

# ---- combined sheet ----
arr = np.array(Image.open(os.path.join(SRC, 'combined-spritesheet.png')).convert('RGB'))
H, W, _ = arr.shape
rows, cols = 4, 8
row_names = ['worker', 'swordsman', 'archer', 'knight']
ch, cw = H // rows, W // cols
cells, union_by_row = {}, {}
for r in range(rows):
    for c in range(cols):
        cell = arr[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
        rgba, _ = chroma_key(cell, tol_lo=28, tol_hi=115, despill=1.0)
        rgba = filter_components(rgba, max_gap=110)
        cells[(r, c)] = rgba
        bb = bbox_of_alpha(rgba[..., 3])
        if bb:
            u = union_by_row.get(r)
            union_by_row[r] = bb if u is None else (
                min(u[0], bb[0]), min(u[1], bb[1]),
                max(u[2], bb[2]), max(u[3], bb[3]))
for r in range(rows):
    u = union_by_row[r]
    print(f'combined {row_names[r]}: union={u}')
    for c in range(cols):
        save(cells[(r, c)][u[1]:u[3], u[0]:u[2]],
             os.path.join(OUT, f'combined-{row_names[r]}-{c}.png'))

# ---- terrain tiles ----
arr = np.array(Image.open(os.path.join(SRC, 'terrain-tiles.png')).convert('RGB'))
rgba, key = chroma_key(arr, tol_lo=38, tol_hi=95)
mask = rgba[..., 3] > 40
lab, n = ndimage.label(mask)
comps = []
for i in range(1, n + 1):
    ys, xs = np.where(lab == i)
    if len(xs) < 2000:
        continue
    comps.append((xs.mean(), ys.mean(), xs.min(), ys.min(), xs.max(), ys.max()))
comps.sort(key=lambda t: (t[1], t[0]))
print('terrain comps:', [(round(c[0]), round(c[1])) for c in comps])
top = [c for c in comps if c[1] < 600]
bottom = [c for c in comps if c[1] >= 600]
assert len(top) == 1 and len(bottom) == 3, f'top={len(top)} bottom={len(bottom)}'
_, _, x0, y0, x1, y1 = top[0]
slice_w = (x1 - x0 + 1) / 4
for i, name in enumerate(['grass-flower', 'grass-dirt', 'dirt', 'cobble']):
    sx0 = int(x0 + i * slice_w)
    sx1 = int(x0 + (i + 1) * slice_w)
    crop = rgba[y0:y1 + 1, sx0:sx1]
    bb = bbox_of_alpha(crop[..., 3], pad=3)
    if bb:
        crop = crop[bb[1]:bb[3], bb[0]:bb[2]]
    im = Image.fromarray(crop, 'RGBA')
    im.thumbnail((420, 420), Image.LANCZOS)
    im.save(os.path.join(OUT, f'terrain-{name}.png'))
    print(f'terrain-{name}: {im.size}')
for c, name in zip(sorted(bottom, key=lambda t: t[0]), ['road', 'farm', 'shore']):
    _, _, x0, y0, x1, y1 = c
    crop = rgba[y0 - 3:y1 + 4, x0 - 3:x1 + 4]
    im = Image.fromarray(crop, 'RGBA')
    im.thumbnail((420, 420), Image.LANCZOS)
    im.save(os.path.join(OUT, f'terrain-{name}.png'))
    print(f'terrain-{name}: {im.size}')
print('DONE')
