"""Draws the app icons, the launch screen and the social preview from the game's own art.
Serve the project folder first (python -m http.server 8160), then: python scripts/make-icons.py"""
import base64, io, pathlib, sys
from PIL import Image
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
JS = """async kind => {
  const og = kind === 'og', splash = kind === 'splash', W = og ? 1200 : splash ? 2732 : 1024, H = og ? 630 : W;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const load = n => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'art/' + n + '.webp'; });
  const sky = await load('sky-violet'), k = Math.max(W / sky.width, H / sky.height) * (og ? 1 : 1.25);
  g.fillStyle = '#0d0a34'; g.fillRect(0, 0, W, H);
  g.drawImage(sky, og ? 0 : -sky.width * k * 0.2, (H - sky.height * k) / 2, sky.width * k, sky.height * k);
  const u = W / 1024;
  const glow = (x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  if (og) {
    SA.drawBody(g, 'earth', 720, 1010, 560, { t: 1, lx: -0.3, ly: -1 });
    SA.drawBody(g, 'saturn', 1030, 130, 74, { t: 2, lx: -0.7, ly: -0.2 });
    SA.drawBody(g, 'mars', 560, 96, 34, { t: 2, lx: -0.7, ly: -0.2 });
    glow(270, 340, 330, 'rgba(90,230,255,0.35)');
    SA.drawCosmo(g, 262, 440, 3.3, { t: 0.55, noBob: true, wave: true, hat: 'none' });
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const line = (s, x, y, size, a, b, edge) => { g.font = '900 ' + size + 'px ' + SA.FONT; g.lineWidth = size * 0.16; g.strokeStyle = edge; g.strokeText(s, x, y + size * 0.05); const q = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillText(s, x, y); };
    line("Cosmo's", 800, 232, 74, '#fff3a6', '#ff9f2e', '#4a1d86'); line('Space Trip', 800, 330, 118, '#ffffff', '#b9a2ff', '#3b2394');
    line('A free space game for kids', 800, 425, 38, '#ffffff', '#e6ebff', '#241a66');
  } else {
    const m = splash ? 0.42 : 1, cx = W / 2, cy = H / 2;
    SA.drawBody(g, 'saturn', cx + W * 0.33 * m, cy - W * 0.33 * m, W * 0.1 * m, { t: 2, lx: -0.7, ly: -0.2 });
    glow(cx, cy, W * 0.5 * m, 'rgba(80,220,255,0.5)');
    if (splash) SA.drawCosmo(g, cx, cy + W * 0.09, W / 560, { t: 0.55, noBob: true, wave: true, hat: 'none' });
    else SA.drawCosmo(g, cx - W * 0.02, W * (kind === 'mask' ? 0.6 : 0.6), W / (kind === 'mask' ? 215 : 186), { t: 0.5, bust: true, noBob: true, hat: 'none' });
  }
  return c.toDataURL('image/png');
}"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto(sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8160/'); pg.wait_for_timeout(5000)
    get = lambda k: Image.open(io.BytesIO(base64.b64decode(pg.evaluate(JS, k).split(',')[1]))).convert('RGB')
    icon, mask, og, splash = get('icon'), get('mask'), get('og'), get('splash')
    b.close()
icon.save(root / 'resources/icon-only.png')
splash.save(root / 'resources/splash.png'); splash.save(root / 'resources/splash-dark.png')
for n, s in (('icon-512', 512), ('icon-192', 192), ('apple-touch-icon', 180), ('icon-32', 32)): icon.resize((s, s), Image.LANCZOS).save(root / f'web/{n}.png', optimize=True)
mask.resize((512, 512), Image.LANCZOS).save(root / 'web/icon-512-maskable.png', optimize=True)
og.save(root / 'web/og.jpg', quality=88, optimize=True)
