"""Cuts Cosmo, his family and his hats out of their flat colour backgrounds into art/*.webp.

  python scripts/cut-cosmo.py <folder with idle/blink/talk/wave/joy/wow/family/hats .png, 900 x 900>

The pictures were made with Google Flow (Nano Banana 2.1): Cosmo the astronaut on magenta, his family
and the hats on green."""
import pathlib, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

src, out = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent / 'art'

def key(im, magenta, glass=False, cut=0.42):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = np.median(np.concatenate([a[:12].reshape(-1, 3), a[-12:].reshape(-1, 3)]), axis=0)
    raw = (np.minimum(r, b) - g) if magenta else (g - np.maximum(r, b))
    m = np.clip(raw / (min(bg[0], bg[2]) - bg[1] if magenta else bg[1] - max(bg[0], bg[2])), 0, 1)
    if glass:
        near = np.ones_like(m, bool)
    else:
        # Only the background that is joined to the picture's edge is removed (gaps between arm and
        # body count too when they are pure background), so greens and pinks inside stay solid.
        lab, n = nd.label(m > cut)
        keep = [i for i in range(1, n + 1) if (lab == i).any() and ((lab == i)[[0, -1]].any() or (lab == i)[:, [0, -1]].any() or (np.median(m[lab == i]) > 0.7 and (lab == i).sum() > 12))]
        near = nd.binary_dilation(np.isin(lab, keep), iterations=4)
    al = np.where(near, 1 - m, 1.0)
    al = np.clip((al - 0.06) / 0.88, 0, 1)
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
    return Image.fromarray((np.dstack([col, al]) * 255).round().astype(np.uint8), 'RGBA')

def clean(im, box=None):
    """Drops specks (the little sparkles round the star)."""
    a = np.asarray(im).copy()
    lab, n = nd.label(a[..., 3] > 40)
    size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
    big = np.isin(lab, [i + 1 for i, s in enumerate(size) if s > 700])
    a[..., 3] = np.where(nd.binary_dilation(big, iterations=3), a[..., 3], 0)
    return Image.fromarray(a, 'RGBA')

def save(im, name, k, q=88):
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(out / (name + '.webp'), quality=q, method=6, alpha_quality=95)
    print(name, im.size, (out / (name + '.webp')).stat().st_size // 1024, 'KB')

for n in ('idle', 'blink', 'talk', 'wave', 'joy', 'wow'):
    save(clean(key(Image.open(src / (n + '.png')), True)).crop((150, 30, 800, 880)), 'cosmo-' + n, 0.8)
fam = clean(key(Image.open(src / 'family.png'), False))
# The three people are the three biggest separate shapes, from left to right.
lab, n = nd.label(np.asarray(fam)[..., 3] > 40)
big = sorted(sorted(range(1, n + 1), key=lambda i: -(lab == i).sum())[:3], key=lambda i: nd.center_of_mass(lab == i)[1])
for name, i in zip(('dot', 'grandma', 'papa'), big):
    a = np.asarray(fam).copy()
    a[..., 3] = np.where(nd.binary_dilation(lab == i, iterations=3), a[..., 3], 0)
    p = Image.fromarray(a, 'RGBA'); p = p.crop(p.getbbox()); save(p, 'cosmo-' + name, 0.7)
H = Image.open(src / 'hats.png')
for i, n in enumerate(('party', 'helmet', 'cap', 'crown', 'wizard', None, 'trophy', 'beanie', 'grad')):
    if not n: continue   # (the helmet picture is a spare: the game draws the helmet's glass itself)
    x, y = i % 3 * 300, i // 3 * 300 + (0 if i < 3 else 15)
    p = key(H, False, glass=n == 'helmet', cut=0.85 if n == 'cap' else 0.42).crop((x, y, x + 300, min(900, y + 290)))
    if n != 'helmet': p = clean(p)
    p = p.crop(Image.fromarray((np.asarray(p)[..., 3] > 25).astype(np.uint8) * 255).getbbox())
    save(p, 'hat-' + n, 1)
