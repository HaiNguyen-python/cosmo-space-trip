# Cosmo's Space Trip

**A hands-on Solar System game for kids aged 6–9.** Fly with Cosmo, a young astronaut, to all eight planets. Every planet is a short mission that *is* its main science fact: you learn that Earth's spin makes day and night by spinning Earth yourself, and that Mars has weak gravity by floating a rover over boulders.

Built for iPad first (it works on iPhone too), in landscape, English only. No ads, no accounts, no data collection, and it works fully offline, so it fits Apple's Kids Category.

| | |
|---|---|
| ![The Solar System map](screenshots/ipad-01-map.png) | ![Mission Control, Cosmo's quiz show](screenshots/ipad-02-show.png) |
| ![Flying a drone on Titan](screenshots/ipad-03-titan.png) | ![Building a base on Mars](screenshots/ipad-06-marsbase.png) |

## What's inside
- **8 planet missions**, each with a picture quiz and a fact card, plus a harder **Expert** version of each for older kids.
- **Bonus missions:** Moon phases, why we have seasons (Earth's tilt), the asteroid belt, the life of a star, a comet ride, the Space Station, Europa's ocean, a drone flight on Titan, Pluto and a trip to the black hole in the middle of the Milky Way.
- **Cosmo's Stage:** the *Mission Control* quiz show (alone, or as a family in two teams), **Space Camp** (a 3-minute daily astronaut routine), and two sing-alongs, the *Planet Song* and the *Moon Song*.
- **Star Dash:** steer the rocket, scoop up stars and catch letters to spell 18 space words (a bump only ends the combo).
- **Planet Explorer 3D:** turn 12 worlds with a finger, see their night side and tap 40 pins to learn what is there.
- **Universe Trip:** zoom out from Earth in seven steps (Solar System, star neighbours, Milky Way, Local Group, Laniakea, the whole Universe). Every step shows "You are here", has pins with one fact each and a line about how long light needs. Then a sorting game (smallest to biggest) and a short quiz.
- **Explorer ranks:** everything a child does fills one bar, from Space Cadet to Cosmic Legend.
- **Toys:** a Mars Base builder, a Rocket Workshop, a gravity Playground, the Night Sky telescope (11 real constellations), a Space Journal with a real "Tonight's Moon" page, a greenhouse, and a **Moon Diary** that collects the 8 Moon shapes as the child sees them on real nights (no streaks: every shape comes back next month).
- **Cosmo's world:** a Space Base to decorate with stickers, 16 shy critters to find, a wardrobe of hats and rocket paints, and postcards from Cosmo's family.
- **For grown-ups** (behind a parental gate): sound, music and read-aloud switches, *Little Explorer* mode (gentler missions), *Calm effects* (less flashing and shaking; on by default when the device's Reduce Motion setting is on), Northern or Southern Hemisphere sky tips, and a "What your child learned" page.

### Design rules
- **No failure.** No lives, timers or game over. A wrong answer just says "try another one!"
- **Read-aloud everywhere.** Every line Cosmo says is spoken, with a 🔊 button to hear it again. Panels a child opens (planet cards, fact cards with their stats, the album, the wardrobe) read themselves too, so a child who can't read yet can play alone.
- **Accurate facts,** one short sentence each, checked against NASA's pages (last full check: October 2026; see the log in `docs/DESIGN.md`).
- **Safe for kids.** No network calls, no external fonts or scripts, no ads, no analytics. Progress is saved only on the device.

## Play it in a browser
The game is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static web server, for example from this folder:

```bash
python -m http.server 8124
```

On Windows you can use `py -m http.server 8124` instead. Then open <http://localhost:8124> and turn the window sideways (landscape). On a computer, Space jumps or continues and F toggles full screen.

## The web version
The game is also published as a website at **<https://space.haiedutech.com>**: offline play, add to home screen, full screen and a progress backup file. On the website only, a grown-up can also sign in (Settings, behind the parental gate) with the student's **HaiEduTech account**, the same account as on haiedutech.com, to save progress online in the `space_progress` table of HaiEduTech's database (`src/account.js`). The iOS app build leaves that file out, so the app stays offline with no accounts. `npm run build:site` builds it into `site/`, and GitHub Actions publishes it to GitHub Pages on every push to `main`. Setup and DNS: **[docs/WEB_RELEASE.md](docs/WEB_RELEASE.md)**.

## Project layout
| Path | Contents |
|---|---|
| `index.html`, `style.css` | The page, the HUD and the panels |
| `src/` | The game: one classic script per scene or system, all on the `window.SA` namespace (`main.js` boots it) |
| `art/`, `tools/planets.html`, `scripts/make-art.py` | Planet surface maps and space backdrops, and how they are drawn (coastlines: Natural Earth, public domain) |
| `art/cosmo-*`, `art/hat-*`, `scripts/cut-cosmo.py`, `scripts/make-icons.py` | Cosmo, his family and hats (made with Google Flow), how they are cut out, and the icons made from them |
| `docs/DESIGN.md` | The design brief and a log of every development round. **Start here.** |
| `docs/IOS_RELEASE.md` | Step-by-step guide to building and publishing the iOS app |
| `docs/APP_STORE_LISTING.md` | App Store text, ready to paste |
| `docs/WEB_RELEASE.md` | Publishing the web version at space.haiedutech.com |
| `docs/VOICE.md`, `voice/` | Cosmo's recorded voice (Azure Speech free tier; ElevenLabs also supported): how to record it, the settings and the clips |
| `docs/index.html`, `docs/privacy-policy.html` | Support page and privacy policy (published as `support.html` and `privacy-policy.html` on the website) |
| `manifest.webmanifest`, `web/` | Web app manifest, web icons and the social preview picture |
| `.github/workflows/pages.yml` | Builds and publishes the website on every push to `main` |
| `resources/` | App icon and launch screen for the iOS build; `resources/ios/PrivacyInfo.xcprivacy` is the app's privacy manifest |
| `tools/screenshots.html` | Renders the App Store screenshots (iPhone 6.9" and iPad 13"); `?all=1` adds the extra shots, including Space Camp |
| `tools/art.html` | Regenerates the icon and launch screen from the game's artwork |
| `screenshots/` | The current App Store screenshots |
| `scripts/` | Packaging helpers: build `www/` (iOS) or `site/` (website), configure the iOS project, add the privacy manifest |
| `capacitor.config.json`, `codemagic.yaml` | iOS wrapper (Capacitor 7) and the cloud build that sends it to TestFlight |

## Building the iOS app
The app is wrapped with [Capacitor](https://capacitorjs.com/) and built on a cloud Mac by [Codemagic](https://codemagic.io/), so no Mac is needed. Follow **[docs/IOS_RELEASE.md](docs/IOS_RELEASE.md)**.

```bash
npm install        # Capacitor and its plugins
npm run build      # copies index.html, style.css and src/ into www/
```

`node_modules/`, `www/` and the generated `ios/` project are not stored in the repository.

## Privacy
The game makes no network requests and collects nothing. Saves live in the browser's local storage (or the app's own storage on iOS). On the website, the only requests are for the game's own files, which the service worker keeps for offline play. See [docs/privacy-policy.html](docs/privacy-policy.html).

The iOS app ships Apple's privacy manifest (`resources/ios/PrivacyInfo.xcprivacy`: no tracking, no data collected, and the UserDefaults reason for the save backup). The build adds it to the Xcode project automatically; see [docs/IOS_RELEASE.md](docs/IOS_RELEASE.md).
