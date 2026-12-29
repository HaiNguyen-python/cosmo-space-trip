# Cosmo's recorded voice (Microsoft Azure Speech; ElevenLabs also supported)

The game can play recorded, human-sounding clips for everything Cosmo says. Lines without a recording
are still read by the device voice, so the game works at every step of the way, and a single line
never mixes the two voices.

The clips are ordinary MP3 files inside the game (`voice/clips/`). The game never contacts a speech
service, so the iOS app stays fine for the Kids Category and the website keeps working offline.

## How it works
- `scripts/voice-lines.mjs` reads every text string in `src/` and splits it into sentences, using the
  same code the game uses. It writes `voice/lines.json`: about 2,460 sentences and 94,000 characters.
- `scripts/make-voice.mjs` sends the sentences that have no clip yet to the speech service chosen by
  `"provider"` in `voice/config.json` (`"azure"` or `"elevenlabs"`) and saves the MP3s.
  It keeps `voice/index.json` (sentence → file) up to date.
- In the game (`src/audio.js`), each spoken line is split into sentences. If every sentence has a clip,
  the clips play back to back, with music lowered as before. Otherwise the device voice reads the line.

## The voice in use: Azure (free tier)
Cosmo is recorded with **Microsoft Azure Speech**, chosen by ear from five samples in December 2026:
- **Voice:** `en-US-GuyNeural`. The first recording (`cheerful`, pitch `+25%`, speed `+6%`) measured about 225 words a
  minute, too fast for children who are learning English. In version 2.3 every clip was slowed down to about 140 words
  a minute with longer breaths and a slightly lower pitch.
- **Next recording (optional):** `voice/config.json` now asks for the `friendly` style, pitch `+14%`, speed `-26%` and a
  200 ms breath at every comma. Run `record-cosmo-voice.bat` one folder up to record it. It takes some hours on the free
  tier, can be stopped and started again, and the slowed clips stay in use until each line has been recorded again.
- **Sound file:** `audio-24khz-48kbitrate-mono-mp3`.
- **Cost:** none. The Azure resource `cosmo-voice` (resource group `haiedutech`, region France Central) is on
  the **Free (F0)** tier: about 500,000 neural-voice characters a month, and the whole game is about 94,000.
- **Key:** stored only as Windows user settings, never in this folder:
  ```powershell
  setx AZURE_SPEECH_KEY "KEY 1 from the Azure portal: cosmo-voice > Keys and Endpoint"
  setx AZURE_SPEECH_REGION "francecentral"
  ```
  (Open a new PowerShell window afterwards.) Or with the Azure CLI after `az login`:
  `az cognitiveservices account keys list --name cosmo-voice --resource-group haiedutech`.
- **Record:** `node scripts/voice-lines.mjs`, then `node scripts/make-voice.mjs --dry` (count only), then
  `node scripts/make-voice.mjs`. The free tier allows only a few requests a minute; the script waits and
  retries by itself, and can be stopped and run again at any time.

Changing the provider, voice, style, pitch, speed or sound format makes every line count as missing again,
so the game never ends up with two voices.

## Alternative: ElevenLabs (paid)
The top-level settings in `voice/config.json` are for ElevenLabs. To use them, set `"provider": "elevenlabs"`.
- **Voice:** "Teddy Twinkle – Cute Cartoon Boy" from the ElevenLabs voice library (`XjGYkUkzth8BPs29fmcV`):
  a sweet, cheerful little cartoon boy, which suits Cosmo.
- **Model:** `eleven_multilingual_v2`, which gives the most consistent sound across thousands of
  separate clips. `eleven_v3` is more expressive and also works if you prefer it after a test.
- **Sound file:** `mp3_22050_32`, small files that are plenty for speech (about 25 MB for the whole game).
- `stability`, `style`, `speed` and `seed` keep the delivery steady from clip to clip.

Changing `voice_id` or `model_id` makes every line count as missing again, so the game never ends up
with two voices.

### ElevenLabs cost
About 1 credit per character, so **about 94,000 credits** for the whole game, plus a little for re-takes.
- The free plan (10,000 credits a month) is too small, and library voices may not be usable through the
  API on it.
- A monthly plan with about 100,000 credits covers everything in one month. Check the current plans at
  elevenlabs.io/pricing. You can cancel after the recording month: the clips stay yours in the game.
  On paid plans the audio can be used commercially (it's still worth reading ElevenLabs' terms).

### Recording with ElevenLabs, step by step (Windows PowerShell)
1. Choose a plan on ElevenLabs, then create an API key: elevenlabs.io → **Developers → API Keys**.
   Give it "Text to Speech" access only. Keep the key private: don't put it in any file in this folder.
2. In PowerShell, in the `space-adventure` folder:
   ```powershell
   $env:ELEVENLABS_API_KEY = "paste-your-key-here"
   node scripts/voice-lines.mjs
   node scripts/make-voice.mjs --dry
   ```
   `--dry` shows how many lines and credits are left, and sends nothing.
3. Record a small test batch first and listen to it in the game:
   ```powershell
   node scripts/make-voice.mjs --only "earth"
   ```
   (`--only` records lines containing that word; `--max 5000` records up to 5,000 characters.)
   Start the game, play the Earth mission, and listen. If you'd like a different voice or more
   energy, change `voice/config.json` and run it again.
4. Record everything:
   ```powershell
   node scripts/make-voice.mjs
   ```
   It takes about an hour. You can stop it (Ctrl+C) and run it again: finished clips are kept.
   If the credits run out it stops cleanly, and the next run continues where it stopped.
5. Rebuild and publish as usual (`npm run build` for iOS, push for the website). The clips are part of
   the game files.

## Lines built from pieces
Some lines are made while playing, such as "Mars Expert! You have 3 of 8 Expert badges." These are read
by the device voice unless the full sentence is recorded. To find them, play with the browser console
open and type:
```js
[...SA.voice.missing].join('\n')
```
Copy the lines you want into `voice/extra-lines.txt`, then run steps 2 and 4 again (only the new lines
are recorded).

In December 2026 every such sentence was collected at once (about 1,600: fact-card stats like
"Width: 109 Earths.", quiz answer choices read aloud, scores and counts, sky names, mission results) and
added to `voice/extra-lines.txt`. They were found by opening every panel in the browser with
`SA.voice.say` replaced by a function that only records the text, and by building each scene line from
its code with every realistic number. If you add a new line that contains a name or number, add its
variants to `voice/extra-lines.txt` the same way.

## When the game's text changes
Run `node scripts/voice-lines.mjs` and `node scripts/make-voice.mjs` again. New and changed sentences are
recorded; unchanged ones keep their clips; clips for removed sentences drop out of the index.

## Notes
- On the website, clips are saved for offline play the first time each one is heard.
- iPhone silent switch: recorded clips play through the same sound system as the music and effects, so
  with the silent switch on, the recorded voice is silent too (the device voice used to keep talking).
  iPads have no switch. Turning the switch off, or Read aloud in Settings, behaves as expected.
