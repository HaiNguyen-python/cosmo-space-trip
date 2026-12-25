"""Cuts the icon sheets (4 x 4 icons each, 1024 x 1024) into art/ic-<name>.webp, and builds the
eight explorer-rank badges (art/rank-0.webp to rank-7.webp) from the blank shield.

  python scripts/cut-icons.py <folder with magenta.png, magenta2.png, magenta3.png, green.png, green2.png>

The sheets were made with Google Flow (Nano Banana 2.1) in the same glossy toy style as Cosmo:
on magenta the things that are green or blue, on green the things that are pink or purple."""
import pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / 'art'
SHEETS = {
    'magenta': ['star', 'dash', 'globe', 'album', 'base', 'orbits', 'journal', 'mic', 'gear', 'map', 'hear', 'telescope', 'wrench', 'sprout', 'paw', 'palette'],
    'green': ['hat', 'galaxy', 'stickers', 'music', 'moon', 'sun', 'rocket', 'zoom', 'pin', 'trophy', 'camera', 'letter', 'lock', 'bulb', 'grad', 'quiz'],
    'magenta2': ['medal', 'card', 'abc', 'rock', 'comet', 'leaf', 'satellite', 'drone', 'tv', 'tent', 'laugh', 'teddy', 'key', 'dish', 'crane', 'wave'],
    'magenta3': ['ice', 'calm', 'save', 'folder', 'trash', 'check', 'sunrise', 'rover', 'target', 'wind', 'gem', 'plate', 'newmoon', 'sponge', 'microscope', 'tornado'],
    'green2': ['pencil', 'refresh', 'fullmoon', 'starface', 'compass', 'bear', 'bow', 'crown', 'swan', 'lion', 'scorpion', 'bull', 'pegasus', 'boat', 'shield', 'flame'],
}
# The explorer ranks (rank.js): light colour, dark colour, chevrons, star.
RANKS = [('#8fd3ff', '#2f7fd6', 1, 0), ('#8ff0c0', '#1f9d6b', 2, 0), ('#ffd76a', '#d98a12', 3, 0), ('#dfe4ff', '#7c86c9', 4, 0),
         ('#ffab7a', '#d4512a', 5, 0), ('#ff9fd0', '#c93a86', 0, 1), ('#c9a6ff', '#6f3fd8', 1, 1), ('#fff1a6', '#e0711a', 2, 1)]
SIZE = 192

def key(im, magenta, cut=0.42):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), axis=0)
    raw = (np.minimum(r, b) - g) if magenta else (g - np.maximum(r, b))
    m = np.clip(raw / (min(bg[0], bg[2]) - bg[1] if magenta else bg[1] - max(bg[0], bg[2])), 0, 1)
    # Background joined to the sheet's edge goes, and so do holes that are pure background (the
    # middle of the gear, the pin, the palette); greens and pinks inside an icon stay solid.
    lab, n = nd.label(m > cut)
    keep = [i for i in range(1, n + 1) if (lab == i)[[0, -1]].any() or (lab == i)[:, [0, -1]].any() or (np.median(m[lab == i]) > 0.7 and (lab == i).sum() > 12)]
    near = nd.binary_dilation(np.isin(lab, keep), iterations=3)
    al = np.clip((np.where(near, 1 - m, 1.0) - 0.08) / 0.84, 0, 1)
    # Take the background colour back out of half-see-through edge pixels.
    col = np.clip((a - (1 - al)[..., None] * bg) / np.maximum(al, 0.05)[..., None], 0, 1)
    edge = nd.binary_dilation(near, iterations=1)
    if magenta:
        lim = np.maximum(col[..., 1] + 0.12, 0)
        for c in (0, 2):
            other = col[..., 2 - c]
            spill = edge & (np.minimum(col[..., 0], col[..., 2]) > lim)
            col[..., c] = np.where(spill, np.minimum(col[..., c], np.maximum(lim, col[..., c] - (np.minimum(col[..., c], other) - lim))), col[..., c])
    else:
        lim = np.maximum(col[..., 0], col[..., 2])
        col[..., 1] = np.where(edge, np.minimum(col[..., 1], lim), col[..., 1])
    return np.dstack([col, al])

for sheet, names in SHEETS.items():
    im = Image.open(src / (sheet + '.png'))
    a = key(im, sheet.startswith('magenta'))
    n = im.width // 4
    # Every solid piece belongs to the cell its middle lies in (a rocket's stars, the Moon's star).
    lab, cnt = nd.label(a[..., 3] > 0.3)
    sizes = nd.sum(np.ones_like(lab), lab, range(1, cnt + 1))
    cells = {}
    for i, c in enumerate(nd.center_of_mass(np.ones_like(lab), lab, range(1, cnt + 1))):
        if sizes[i] >= 30: cells.setdefault((int(c[0] // n), int(c[1] // n)), []).append(i + 1)
    for k, name in enumerate(names):
        mask = nd.binary_dilation(np.isin(lab, cells[(k // 4, k % 4)]), iterations=4)
        b = a.copy(); b[..., 3] = np.where(mask, b[..., 3], 0)
        if name in ('bulb', 'comet'): b[..., 3] = np.clip((b[..., 3] - (0.8 if name == 'bulb' else 0.9)) / (0.2 if name == 'bulb' else 0.1), 0, 1)   # their glow would leave a coloured fringe
        p = Image.fromarray((b * 255).round().astype(np.uint8), 'RGBA')
        p = p.crop(Image.fromarray((np.asarray(p)[..., 3] > 20).astype(np.uint8) * 255).getbbox())
        side = max(p.size) + 8
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(p, ((side - p.width) // 2, (side - p.height) // 2))
        if name == 'shield': shield = sq.copy()
        sq = sq.resize((SIZE, SIZE), Image.LANCZOS)
        sq.save(out / ('ic-' + name + '.webp'), quality=90, method=6, alpha_quality=95)
        print(name, p.size, (out / ('ic-' + name + '.webp')).stat().st_size // 1024, 'KB')

# ---------- Explorer-rank badges ----------
# The blank shield's white face is tinted in the rank's colour (its silver rim stays), then the
# rank's marks are embossed on it: one to five chevrons, then a star with none, one or two bars.
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255

def star(cx, cy, R, r=0.47):
    return [(cx + (R if k % 2 == 0 else R * r) * np.sin(k * np.pi / 5), cy - (R if k % 2 == 0 else R * r) * np.cos(k * np.pi / 5)) for k in range(10)]

S = 512
base = np.asarray(shield.resize((S, S), Image.LANCZOS)).astype(np.float32) / 255
alpha = base[..., 3]
ys, xs = np.nonzero(alpha > 0.5)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
W, Hh, cx = x1 - x0, y1 - y0, (x0 + x1) / 2
# The face is what lies well inside the outline (the rim is about a ninth of the width).
dist = nd.distance_transform_edt(alpha > 0.5)
face = np.clip((dist - W * 0.105) / 5, 0, 1)
lum = base[..., :3].mean(axis=2)
for i, (light, dark, chev, has_star) in enumerate(RANKS):
    c, d = hexc(light), hexc(dark)
    # Darker towards the bottom, with the picture's own soft shading and gloss kept.
    v = np.clip((np.arange(S)[:, None] - y0) / Hh, 0, 1) * np.ones((1, S))
    shade = np.clip((lum - 0.62) / 0.36, 0, 1)
    tint = d + (c - d) * np.clip(1.05 - v * 0.95, 0, 1)[..., None]
    tint = tint * (0.72 + 0.28 * shade)[..., None] + np.clip((lum - 0.93) / 0.07, 0, 1)[..., None] * 0.25
    rgb = base[..., :3] * (1 - face[..., None]) + np.clip(tint, 0, 1) * face[..., None]
    if i == 7: rgb = np.where((face < 0.5)[..., None], np.clip(rgb * np.array([1.08, 0.93, 0.6]), 0, 1), rgb)   # the top rank: a golden rim
    badge = Image.fromarray((np.dstack([rgb, alpha]) * 255).round().astype(np.uint8), 'RGBA')
    # Marks, drawn four times bigger and scaled down for smooth edges.
    K = 4
    m = Image.new('L', (S * K, S * K), 0)
    g = ImageDraw.Draw(m)
    mid = y0 + Hh * 0.47
    def chevron(y, w, th):
        pts = [(cx - w, y + w * 0.52), (cx, y), (cx + w, y + w * 0.52)]
        g.line([(x * K, yy * K) for x, yy in pts], fill=255, width=round(th * K), joint='curve')
        for x, yy in (pts[0], pts[2]): g.ellipse([(x - th / 2) * K, (yy - th / 2) * K, (x + th / 2) * K, (yy + th / 2) * K], fill=255)
    if has_star:
        sy = mid - Hh * (0.02 + 0.07 * chev)
        g.polygon([(x * K, y * K) for x, y in star(cx, sy, W * 0.25)], fill=255)
        for k in range(chev): chevron(sy + W * 0.3 + k * W * 0.125, W * 0.19, W * 0.062)
    else:
        gap = W * (0.15 if chev < 5 else 0.127)
        top = mid - (chev - 1) * gap / 2 - W * 0.1
        for k in range(chev): chevron(top + k * gap, W * 0.24, W * (0.082 if chev < 5 else 0.07))
    m = m.resize((S, S), Image.LANCZOS)
    sh = m.filter(ImageFilter.GaussianBlur(5))
    dk = Image.new('RGBA', (S, S), tuple((d * 255 * 0.55).astype(int)) + (0,)); dk.putalpha(sh.point(lambda p: int(p * 0.75)))
    lay = Image.new('RGBA', (S, S), (0, 0, 0, 0)); lay.paste(dk, (0, 7), dk)
    white = Image.new('RGBA', (S, S), (255, 255, 255, 0)); white.putalpha(m)
    lay = Image.alpha_composite(lay, white)
    badge = Image.alpha_composite(badge, lay)
    badge = badge.resize((256, 256), Image.LANCZOS)
    badge.save(out / ('rank-%d.webp' % i), quality=92, method=6, alpha_quality=95)
    print('rank', i, (out / ('rank-%d.webp' % i)).stat().st_size // 1024, 'KB')
