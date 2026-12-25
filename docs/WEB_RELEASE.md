# Web release: space.haiedutech.com

The same game files run as a website. GitHub builds and publishes it automatically every time
the `main` branch is pushed. Cost: free (GitHub Pages).

```
game files ──push──▶ GitHub (HaiNguyen-python/cosmo-space-trip)
                       └─ Actions: node scripts/build-web.mjs --site ─▶ GitHub Pages
                                                                         ▲
space.haiedutech.com ──DNS CNAME (IONOS)─────────────────────────────────┘
```

## What the website build adds
`npm run build:site` (or `node scripts/build-web.mjs --site`) makes `site/` with:
- the game (`index.html`, `style.css`, `src/`), the web app manifest and icons (`web/`)
- `sw.js`: an offline copy of the game. Its cache name contains a fingerprint of every file, so
  each upload replaces the old copy the next time a player opens the game.
- `support.html` and `privacy-policy.html` (copied from `docs/`), `404.html`, `robots.txt`,
  `sitemap.xml` and `CNAME`

The iOS build (`npm run build`, folder `www/`) is unchanged. The web extras in `src/web.js` switch
themselves off inside the app.

## One-time setup (about 15 minutes)

### 1. Push the code to GitHub
The repository already exists: github.com/HaiNguyen-python/cosmo-space-trip. Commit and push
`main` (Claude can do this when you ask).

### 2. Turn on GitHub Pages
GitHub → the repository → **Settings → Pages**:
- **Source:** GitHub Actions
- **Custom domain:** `space.haiedutech.com` → Save
- Once the certificate is ready (a few minutes after DNS works), tick **Enforce HTTPS**.

The same with the GitHub CLI:
```
gh api -X POST repos/HaiNguyen-python/cosmo-space-trip/pages -f build_type=workflow
gh api -X PUT repos/HaiNguyen-python/cosmo-space-trip/pages -f cname=space.haiedutech.com
```

### 3. Point the subdomain at GitHub (IONOS)
haiedutech.com's DNS is at IONOS (name servers `ns10xx.ui-dns.*`). The main site stays where it is;
only a new `space` record is added.

IONOS → **Domains & SSL** → haiedutech.com → **DNS** → **Add record** → **CNAME**:

| Field | Value |
|---|---|
| Host name | `space` |
| Points to | `hainguyen-python.github.io` |
| TTL | 1 hour (default) |

DNS usually works within an hour. Check with `nslookup space.haiedutech.com`: it should list
`hainguyen-python.github.io`.

Optional, recommended by GitHub: verify the domain under your GitHub profile → **Settings → Pages →
Add a domain** (`haiedutech.com`), which adds one TXT record at IONOS. It stops anyone else from
claiming the subdomain on GitHub.

### 4. Link it from HaiEduTech
Add a button or card on haiedutech.com pointing to `https://space.haiedutech.com/`. Suggested text:
> 🚀 **Cosmo's Space Trip**: a free space game for kids aged 6 to 9. Fly to all 8 planets with Cosmo
> the astronaut, earn stars and collect fact cards. No ads, no sign-up.

Links shared on social media show `web/og.jpg` (1200×630) as the preview picture.

## Every later update
Change the game, then push `main`. The **Publish web version** action (repository → Actions) builds
and deploys in about a minute. Players get the new version the next time they open the game.

## Before going live
- Replace `[YOUR SUPPORT EMAIL]` in `docs/index.html` and `docs/privacy-policy.html`.
- The privacy policy has a "web version" section (browser storage, offline copy, backup files,
  GitHub Pages hosting, read-aloud voices). Have a look that it says what you want.

## Web-only features
- **Full screen:** ⛶ on the title screen, the F key, or Settings. Hidden where browsers can't do it
  (iPhone Safari).
- **Add to device:** Settings → "Add the game to this device" (Chrome, Edge, Android). On iPhone and
  iPad it explains Safari's Share → Add to Home Screen. Once added it opens full screen and offline.
- **Backup file:** Settings → Save / Load a backup file. Browsers (Safari especially) may clear a
  website's storage, so grown-ups can keep progress and journal drawings in a file, or move them to
  another device. The file never leaves the device unless they move it.
- **Storage:** the game asks the browser to keep its storage (`navigator.storage.persist`).
- **Big screens:** above about an iPad Pro's pixel count the canvas resolution is eased down so a
  4K monitor stays smooth.
- **Read-aloud:** voices built into the device are chosen first; an online browser voice is used
  only if there is no other English voice.

## Testing locally
- Game while editing: launch config `space-adventure` (port 8124). No service worker runs on plain
  http, so changes show up straight away.
- The real website: `npm run build:site`, serve `site/` on localhost and open `/?sw=1` to switch the
  service worker on for testing.
