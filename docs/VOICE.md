# Cosmo's recorded voice

Everything Cosmo says is a recorded MP3 inside the game (`voice/clips/`), one per sentence. The game never contacts a speech
service, so it works offline and suits a children's app. A line without a clip is read by the device voice instead.

## The voice in use: Kokoro "Puck" (since version 2.5, December 2026)
- **Why:** Hai chose it by ear from five samples: a cheerful young man, warm and unhurried. The speaker itself reads slowly
  (speed 0.81). Clips are never stretched, slowed or pitch-shifted afterwards: version 2.3 did that and sounded like a robot.
- **Model:** Kokoro 82M (Apache 2.0, free, also for commercial use), run on a computer with `scripts/make-voice-kokoro.py`.
- **How:**
  1. `node scripts/voice-dates.mjs` (sentences built from the date and names, once every few years) and
     `node scripts/voice-lines.mjs` (collects every sentence into `voice/lines.json`).
  2. Download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases on GitHub.
  3. `python scripts/make-voice-kokoro.py` records what is missing and rewrites `voice/index.json`.

## Earlier: Azure (`scripts/make-voice.mjs`)
Versions 1.9 to 2.2 used Azure `en-US-GuyNeural`, cheerful, about 225 words a minute: too fast for children learning English.
Do not mix the two: every clip must come from the same voice.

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
