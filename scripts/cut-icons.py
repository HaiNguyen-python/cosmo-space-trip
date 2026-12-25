"""Cuts the two icon sheets (4 x 4 icons each, 1024 x 1024) into art/ic-<name>.webp.

  python scripts/cut-icons.py <folder with magenta.png and green.png>

The sheets were made with Google Flow (Nano Banana 2.1) in the same glossy toy style as Cosmo:
one sheet on magenta (things that are green or blue), one on green (things that are pink or purple)."""
import pathlib, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / 'art'
SHEETS = {
    'magenta': ['star', 'dash', 'globe', 'album', 'base', 'orbits', 'journal', 'mic', 'gear', 'map', 'hear', 'telescope', 'wrench', 'sprout', 'paw', 'palette'],
    'green': ['hat', 'galaxy', 'stickers', 'music', 'moon', 'sun', 'rocket', 'zoom', 'pin', 'trophy', 'camera', 'letter', 'lock', 'bulb', 'grad', 'quiz'],
}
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
    a = key(im, sheet == 'magenta')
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
        if name == 'bulb': b[..., 3] = np.clip((b[..., 3] - 0.8) / 0.2, 0, 1)   # its glow would leave a green fringe
        p = Image.fromarray((b * 255).round().astype(np.uint8), 'RGBA')
        p = p.crop(Image.fromarray((np.asarray(p)[..., 3] > 20).astype(np.uint8) * 255).getbbox())
        side = max(p.size) + 8
        sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(p, ((side - p.width) // 2, (side - p.height) // 2))
        sq = sq.resize((SIZE, SIZE), Image.LANCZOS)
        sq.save(out / ('ic-' + name + '.webp'), quality=90, method=6, alpha_quality=95)
        print(name, p.size, (out / ('ic-' + name + '.webp')).stat().st_size // 1024, 'KB')
