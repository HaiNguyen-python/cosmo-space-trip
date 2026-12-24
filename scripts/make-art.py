"""Draws the pictures in art/ (planet maps, space backdrops) from tools/planets.html.

  python scripts/make-art.py polys.json [name ...]

polys.json: a list of polygons (rings of [lon, lat]) of the world's land, from the public-domain
Natural Earth data (npm package world-atlas, land-50m). Needs Playwright with Chromium."""
import base64, json, pathlib, sys
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page()
    pg.set_default_timeout(600000)
    pg.goto((root / 'tools/planets.html').as_uri())
    pg.evaluate('p => setLand(p)', json.load(open(sys.argv[1])))
    for n in sys.argv[2:] or pg.evaluate('names'):
        sky = n.startswith('sky-')
        w, h = (1600, 900) if sky else (2048, 1024) if n in ('earth', 'earth-fx', 'mars', 'jupiter', 'moon') else (1024, 512)
        d = pg.evaluate('a => make(...a)', [n, w, h, 0.8 if sky else 0.84])
        out = root / 'art' / (n + '.webp')
        out.write_bytes(base64.b64decode(d.split(',')[1]))
        print(n, out.stat().st_size // 1024, 'KB', flush=True)
    b.close()
