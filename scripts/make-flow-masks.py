#!/usr/bin/env python3
"""Draw the soft diagonal streak masks used by /landing-v3/gradient.

Only needed to change the streak SHAPES; colours, speed and grain are CSS variables.
    python3 scripts/make-flow-masks.py     (needs numpy + pillow)
"""
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets/brand/flow"
W, H = 900, 740
ANGLE = np.radians(57)          # streaks climb from bottom-left to top-right


def noise(x, y, rng):
    g = rng.random((64, 64))
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - xi, y - yi
    fx, fy = (f * f * f * (f * (f * 6 - 15) + 10) for f in (fx, fy))
    at = lambda i, j: g[(yi + j) % 64, (xi + i) % 64]
    return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy


def streaks(seed, lo, hi):
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:H, 0:W] / H
    u = x * np.cos(ANGLE) - y * np.sin(ANGLE) + 9     # along the streak
    v = x * np.sin(ANGLE) + y * np.cos(ANGLE) + 9     # across it
    warp = (noise(u * 1.6, v * 1.6, rng) - .5) * .42  # bends the streaks
    v = v + warp
    f = .56 * noise(u * 2.0, v * 4.2, rng) + .30 * noise(u * 2.8, v * 9, rng) + .14 * noise(u * 3.2, v * 20, rng)
    f = (f - f.min()) / (f.max() - f.min())
    a = np.clip((f - lo) / (hi - lo), 0, 1)
    return a * a * (3 - 2 * a)


OUT.mkdir(parents=True, exist_ok=True)
for name, seed, lo, hi in (("streaks-a", 11, .08, .84), ("streaks-b", 29, .34, 1.0)):
    a = (streaks(seed, lo, hi) * 255).round().astype("uint8")
    im = Image.merge("RGBA", [Image.new("L", (W, H), 255)] * 3 + [Image.fromarray(a)])
    im.save(OUT / f"{name}.webp", quality=60, alpha_quality=80, method=6)
    print("wrote", name, (OUT / f"{name}.webp").stat().st_size, "bytes")
