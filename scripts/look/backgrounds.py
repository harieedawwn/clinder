#!/usr/bin/env python3
"""Pre-rendered silk page backgrounds, light and dark → public/bg (docs/DESIGN.md).
Light pictures sit on pure white and are laid over --bg with `multiply`; dark ones sit on pure black with `screen`.
So one picture takes the tint of every palette, and its left and bottom edges vanish into the page.
Run: python3 scripts/look/backgrounds.py [outdir]   (needs numpy, pillow)"""
import pathlib
import sys
import numpy as np
from PIL import Image

W, H = 1600, 1200
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parents[2] / 'public/bg')
y, x = np.mgrid[0:H, 0:W] / H
right = W / H - x  # distance from the right edge
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def noise(seed, cells):
    """Smooth value noise in 0..1 with `cells` cells down the picture."""
    grid = np.random.default_rng(seed).random((cells + 4, int(cells * W / H) + 5))
    gy, gx = y * cells, x * cells
    iy, ix = gy.astype(int), gx.astype(int)
    fy, fx = (t * t * t * (t * (6 * t - 15) + 10) for t in (gy - iy, gx - ix))
    top = grid[iy, ix] * (1 - fx) + grid[iy, ix + 1] * fx
    low = grid[iy + 1, ix] * (1 - fx) + grid[iy + 1, ix + 1] * fx
    return top * (1 - fy) + low * fy


def fbm(seed, cells, octaves):
    return sum(noise(seed + i, cells * 2 ** i) / 2 ** i for i in range(octaves)) / sum(1 / 2 ** i for i in range(octaves))


def ramp(v, stops):
    at = [s for s, _ in stops]
    cols = np.array([rgb(c) for _, c in stops])
    return np.stack([np.interp(v, at, cols[:, i]) for i in range(3)], -1)


def silk():
    """Folds gathered beyond the top-right corner and falling open to the lower left. Returns shade 0..1 and gloss 0..1."""
    along = (right + y) / 1.414
    across = (y - right) / 1.414 + .16 * np.sin(along * 3.1 + .5) + .20 * (noise(3, 2) - .5) + .05 * (noise(8, 4) - .5)
    fan = across / (.42 + .55 * along)
    fold = lambda freq, phase, sharp: (.5 + .5 * np.cos(2 * np.pi * (fan * freq + phase))) ** sharp
    h = .100 * fold(1.7, .10, 1.5) + .050 * fold(3.6, .35 + .35 * noise(5, 2), 2.2) + .012 * fold(8.3, .6 * noise(6, 3), 1.6)
    h *= .45 + .75 * along
    gy, gx = np.gradient(h, 1 / H)
    n = np.stack([-gx, -gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    light = np.array([.62, -.58, .53])
    half = light + np.array([0, 0, 1])
    half /= np.linalg.norm(half)
    facing = n @ light
    gloss = np.clip(n @ half, 0, 1)
    return np.clip(.5 + .62 * (facing - .53), 0, 1), .55 * gloss ** 14 + .45 * gloss ** 60


def reach(edge):
    """1 at the top-right corner, 0 over the reading area (left and bottom)."""
    d = np.hypot(right / 1.22, y / .92)
    return 1 - step(.30, edge, d)


def save(name, img, quality):
    # Sub-level dither keeps the long soft ramps free of bands.
    img = np.clip(img, 0, 1) * 255 + np.random.default_rng(1).random((H, W, 1)) - .5
    p = OUT / f'{name}.webp'
    Image.fromarray(np.clip(img + .5, 0, 255).astype('uint8')).save(p, quality=quality, method=6)
    print(p.name, p.stat().st_size)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    shade, gloss = silk()
    m = reach(1.02)[..., None]
    cloth = ramp(shade, [(0, '#9C8F86'), (.28, '#CDBFB1'), (.5, '#EFE6D9'), (.72, '#FBF6EE'), (1, '#FFFFFF')])
    cloth = cloth + (1 - cloth) * gloss[..., None] * .8
    save('light', 1 - (1 - cloth) * m * .85, 93)
    night = ramp(shade, [(0, '#000000'), (.4, '#0B0D13'), (.6, '#1B1F2B'), (1, '#39415A')]) + rgb('#7C8CB8') * gloss[..., None] * .55
    save('dark', night * m, 93)


main()
