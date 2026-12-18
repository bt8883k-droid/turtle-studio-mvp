#!/usr/bin/env python3
"""Synthetic photo fixtures for TURTLE STUDIO MVP acceptance testing.

Generates six camera-like images that stress the photo pipeline:
  01 landscape 4000x3000   (bright, wide)
  02 portrait  3000x4000   (tall, warm)
  03 backlit   3000x4000   (very dark subject, blown highlights -> high contrast)
  04 tilted    4000x3000   (rotated horizon -> auto-crop must cope)
  05 hires     4000x3000   (dense detail -> downscale / memory test)
  06 market    3000x4000   (saturated red/orange/yellow/green/blue/purple -> COLOR HUNT)

Plus six small (max 900 px) demo copies used by the landing page.

Memory strategy: draw with PIL at full size (8-bit), build gradients/masks at low
resolution and upscale, blend grain from a small tile.  Keeps RAM under ~150 MB.

Usage:  python3 test/make_fixtures.py
"""
import os
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FIX = os.path.join(HERE, "fixtures")
DEMO = os.path.join(ROOT, "assets", "demo")
os.makedirs(FIX, exist_ok=True)
os.makedirs(DEMO, exist_ok=True)

RNG = random.Random(7)
NRNG = np.random.default_rng(7)


def grad_v(w, h, top, bottom):
    """Vertical gradient at low res, upscaled: cheap and smooth."""
    im = Image.new("RGB", (8, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (8, y)], fill=tuple(int(top[i] * (1 - t) + bottom[i] * t) for i in range(3)))
    return im.resize((w, h), Image.BILINEAR)


def glow_layer(w, h, cx, cy, r, color, power=2.2, steps=48):
    """Radial glow built from concentric ellipses at 1/4 resolution."""
    sw, sh = max(8, w // 4), max(8, h // 4)
    im = Image.new("L", (sw, sh), 0)
    d = ImageDraw.Draw(im)
    for i in range(steps, 0, -1):
        t = i / steps
        a = int(255 * (1 - t) ** power)
        rr = t * r
        d.ellipse([cx * sw - rr * sw, cy * sh - rr * sw, cx * sw + rr * sw, cy * sh + rr * sw], fill=a)
    im = im.filter(ImageFilter.GaussianBlur(sw * 0.02)).resize((w, h), Image.BILINEAR)
    col = Image.new("RGB", (w, h), color)
    return col, im


def grain(im, amount=7.0):
    w, h = im.size
    tw, th = max(32, w // 3), max(32, h // 3)
    n = NRNG.normal(128, 26, (th, tw, 1)).repeat(3, axis=2)
    tim = Image.fromarray(np.clip(n, 0, 255).astype(np.uint8), "RGB").resize((w, h), Image.BILINEAR)
    return Image.blend(im, tim, amount / 100.0 * 1.4)


def vignette(im, strength=0.35):
    w, h = im.size
    sw, sh = max(16, w // 8), max(16, h // 8)
    m = Image.new("L", (sw, sh), 255)
    d = ImageDraw.Draw(m)
    for i in range(28):
        t = i / 27
        a = int(255 * (1 - strength * (t ** 2.2)))
        d.ellipse([sw * (0.5 - 0.75 * (1 - t)), sh * (0.5 - 0.75 * (1 - t)),
                   sw * (0.5 + 0.75 * (1 - t)), sh * (0.5 + 0.75 * (1 - t))], fill=a)
    m = m.filter(ImageFilter.GaussianBlur(sw * 0.06)).resize((w, h), Image.BILINEAR)
    dark = Image.new("RGB", (w, h), (0, 0, 0))
    return Image.composite(im, dark, m)


def finish(im, name, vig=0.3, gr=6.0):
    im = grain(im, gr)
    im = vignette(im, vig)
    p = os.path.join(FIX, name)
    im.save(p, quality=92, optimize=True)
    return p


# ----------------------------------------------------------------- image 01
def make_landscape(w=4000, h=3000):
    im = grad_v(w, h, (176, 199, 222), (247, 238, 220))
    horizon = int(h * 0.55)
    sea = grad_v(w, h - horizon, (120, 148, 160), (26, 58, 78))
    im.paste(sea, (0, horizon))
    col, mask = glow_layer(w, h, 0.68, 0.55, 0.55, (255, 246, 222), 2.4)
    im = Image.composite(col, im, mask)
    d = ImageDraw.Draw(im, "RGBA")
    for i in range(220):
        y = horizon + int((i / 220) ** 1.5 * (h - horizon) * 0.9) + RNG.randint(0, 8)
        half = int(w * (0.02 + 0.045 * (i / 220)))
        x0 = int(w * 0.68) - half + RNG.randint(-14, 14)
        d.line([(x0, y), (x0 + 2 * half, y)], fill=(255, 238, 206, int(70 * (1 - i / 260))),
               width=int(2 + 6 * (i / 220)))
    pts = [(0, horizon)]
    for x in range(0, w + 1, 60):
        pts.append((x, horizon - int(28 + 26 * math.sin(x / 520.0) + 12 * math.sin(x / 180.0))))
    pts += [(w, horizon), (w, horizon + 40), (0, horizon + 40)]
    d.polygon(pts, fill=(96, 116, 128, 235))
    rock = [(0, h)]
    for x in range(0, w + 1, 40):
        rock.append((x, int(h * 0.90 - 90 * abs(math.sin(x / 240.0) * math.cos(x / 97.0)))))
    rock += [(w, h)]
    d.polygon(rock, fill=(22, 30, 38, 255))
    im = im.filter(ImageFilter.GaussianBlur(0.8))
    return finish(im, "01_landscape.jpg", 0.28, 4.0)


# ----------------------------------------------------------------- image 02
def make_portrait(w=3000, h=4000):
    im = grad_v(w, h, (243, 231, 214), (198, 170, 142))
    d = ImageDraw.Draw(im, "RGBA")
    d.polygon([(0, 0), (int(w * 0.22), int(h * 0.30)), (int(w * 0.22), h), (0, h)], fill=(196, 150, 108, 255))
    d.polygon([(w, 0), (int(w * 0.80), int(h * 0.30)), (int(w * 0.80), h), (w, h)], fill=(168, 122, 86, 255))
    d.polygon([(0, 0), (w, 0), (int(w * 0.80), int(h * 0.30)), (int(w * 0.22), int(h * 0.30))],
              fill=(178, 194, 208, 255))
    d.rectangle([int(w * 0.22), int(h * 0.30), int(w * 0.80), h], fill=(226, 205, 176, 255))
    d.rectangle([int(w * 0.22), int(h * 0.30), int(w * 0.80), int(h * 0.34)], fill=(236, 222, 198, 255))
    for i in range(9):
        x = int(w * 0.24 + i * w * 0.062)
        y = int(h * 0.36 + (i % 3) * h * 0.11)
        d.rectangle([x, y, x + int(w * 0.035), y + int(h * 0.055)], fill=(84, 96, 108, 255))
    for k in range(5):
        y = int(h * (0.50 + k * 0.085))
        d.line([(int(w * 0.22), y), (int(w * 0.80), y - 20)], fill=(120, 110, 100, 180), width=5)
        for j in range(6):
            x = int(w * 0.24 + j * w * 0.09)
            c = [(214, 92, 82), (58, 92, 150), (238, 206, 120), (110, 156, 120), (232, 232, 226)][j % 5]
            d.rectangle([x, y, x + int(w * 0.055), y + int(h * 0.045)], fill=c + (255,))
    d.rectangle([int(w * 0.22), int(h * 0.86), int(w * 0.80), h], fill=(150, 130, 110, 255))
    im = im.filter(ImageFilter.GaussianBlur(0.7))
    return finish(im, "02_portrait.jpg", 0.30, 5.0)


# ----------------------------------------------------------------- image 03
def make_backlit(w=3000, h=4000):
    im = grad_v(w, h, (255, 252, 244), (236, 226, 206))
    col, mask = glow_layer(w, h, 0.5, 0.30, 0.44, (255, 247, 226), 1.3)
    im = Image.composite(col, im, mask)
    d = ImageDraw.Draw(im, "RGBA")
    x = 0
    while x < w:
        bw = RNG.randint(120, 330)
        bh = int(h * RNG.uniform(0.26, 0.46))
        top = int(h * 0.72) - bh
        d.rectangle([x, top, x + bw, int(h * 0.78)], fill=(12, 12, 14, 255))
        for wy in range(top + 40, int(h * 0.78) - 40, 90):
            for wx in range(x + 26, x + bw - 30, 74):
                if RNG.random() < 0.22:
                    d.rectangle([wx, wy, wx + 30, wy + 44], fill=(250, 232, 170, 190))
        x += bw + RNG.randint(6, 26)
    d.rectangle([0, int(h * 0.72), w, h], fill=(6, 6, 8, 255))
    d.ellipse([int(w * 0.12), int(h * 0.84), int(w * 0.88), int(h * 0.99)], fill=(18, 20, 26, 255))
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    # hard contrast curve (backlit look)
    lut = [min(255, int(((i / 255.0) ** 1.35) * 255 * 1.06)) for i in range(256)]
    im = im.point(lut * 3)
    return finish(im, "03_backlit.jpg", 0.42, 6.0)


# ----------------------------------------------------------------- image 04
def make_tilted(w=4000, h=3000, angle=13):
    horizon = int(h * 0.52)
    im = grad_v(w, h, (196, 214, 232), (250, 236, 214))
    sea = grad_v(w, h - horizon, (110, 160, 176), (36, 96, 118))
    im.paste(sea, (0, horizon))
    d = ImageDraw.Draw(im, "RGBA")
    d.polygon([(0, horizon + 40), (int(w * 0.55), horizon + 10), (int(w * 0.55), horizon + 210),
               (0, horizon + 300)], fill=(196, 178, 150, 255))
    for i in range(90):
        cx = RNG.randint(0, w)
        cy = horizon + RNG.randint(-40, 80)
        r = RNG.randint(3, 11)
        d.ellipse([cx, cy, cx + r, cy + r], fill=(240, 244, 246, 160))
    im = im.rotate(angle, resample=Image.BICUBIC, expand=False, fillcolor=(210, 200, 186))
    im = im.filter(ImageFilter.GaussianBlur(0.5))
    return finish(im, "04_tilted.jpg", 0.25, 4.5)


# ----------------------------------------------------------------- image 05
def make_hires(w=4000, h=3000):
    im = grad_v(w, h, (150, 172, 190), (206, 200, 188))
    d = ImageDraw.Draw(im, "RGBA")
    y = int(h * 0.16)
    row = 0
    while y < h:
        x = -RNG.randint(0, 200)
        bh = int(h * RNG.uniform(0.16, 0.34))
        while x < w:
            bw = int(w * RNG.uniform(0.07, 0.16))
            base = [(224, 218, 204), (198, 190, 176), (176, 178, 178), (232, 226, 214)][row % 4]
            d.rectangle([x, y, x + bw, y + bh], fill=base + (255,))
            for wy in range(y + 24, y + bh - 24, 46):
                for wx in range(x + 20, x + bw - 24, 40):
                    if RNG.random() < 0.82:
                        c = (60 + RNG.randint(0, 40), 76, 96, 255) if RNG.random() < 0.7 \
                            else (250, 226, 160, 255)
                        d.rectangle([wx, wy, wx + 20, wy + 26], fill=c)
            x += bw + RNG.randint(0, 18)
        y += bh + RNG.randint(0, 10)
        row += 1
    for k in range(6):
        yy = int(h * (0.1 + k * 0.14))
        d.line([(x, yy + int(20 * math.sin(x / 260.0 + k))) for x in range(0, w, 80)],
               fill=(40, 44, 52, 210), width=4)
    for k in range(14):
        sx, sy = RNG.randint(0, w - 260), RNG.randint(0, h - 120)
        col = [(200, 70, 60), (30, 84, 150), (218, 170, 60), (60, 130, 90)][k % 4]
        d.rectangle([sx, sy, sx + RNG.randint(140, 250), sy + RNG.randint(50, 96)], fill=col + (235,))
    return finish(im, "05_hires.jpg", 0.22, 3.0)


# ----------------------------------------------------------------- image 06
def make_market(w=3000, h=4000):
    im = grad_v(w, h, (246, 240, 228), (232, 220, 200))
    d = ImageDraw.Draw(im, "RGBA")
    hues = [(200, 46, 40), (226, 122, 40), (232, 196, 60), (52, 140, 84), (40, 92, 168), (108, 62, 140)]
    for i in range(12):
        x0 = int(i * w / 12)
        d.rectangle([x0, int(h * 0.10), x0 + int(w / 12), int(h * 0.24)], fill=hues[i % 6] + (255,))
    for k in range(170):
        cx = RNG.randint(int(w * 0.04), int(w * 0.96))
        cy = RNG.randint(int(h * 0.26), int(h * 0.92))
        r = RNG.randint(22, 62)
        col = hues[RNG.randint(0, 5)]
        shade = RNG.randint(-26, 26)
        c = tuple(int(max(0, min(255, v + shade))) for v in col)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c + (255,))
    for k in range(6):
        y = int(h * (0.55 + (k % 3) * 0.12))
        x = int(w * (0.05 + k * 0.16))
        d.rectangle([x, y, x + int(w * 0.22), y + int(h * 0.10)], fill=(178, 140, 96, 255))
        d.rectangle([x, y, x + int(w * 0.22), y + 14], fill=(200, 168, 124, 255))
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    return finish(im, "06_market.jpg", 0.26, 4.0)


DEMO_NAMES = {
    "01_landscape.jpg": "demo-01.jpg",
    "02_portrait.jpg": "demo-02.jpg",
    "03_backlit.jpg": "demo-03.jpg",
    "04_tilted.jpg": "demo-04.jpg",
    "05_hires.jpg": "demo-05.jpg",
    "06_market.jpg": "demo-06.jpg",
}


def make_demo():
    for src, dst in DEMO_NAMES.items():
        im = Image.open(os.path.join(FIX, src))
        im.thumbnail((900, 900), Image.LANCZOS)
        im.save(os.path.join(DEMO, dst), quality=82, optimize=True)


if __name__ == "__main__":
    for fn in (make_landscape, make_portrait, make_backlit, make_tilted, make_hires, make_market):
        print(fn())
    make_demo()
    for f in sorted(os.listdir(FIX)):
        p = os.path.join(FIX, f)
        print(f, Image.open(p).size, round(os.path.getsize(p) / 1024), "KB")
    for f in sorted(os.listdir(DEMO)):
        p = os.path.join(DEMO, f)
        print(f, round(os.path.getsize(p) / 1024), "KB")
