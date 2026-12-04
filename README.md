# VaniType: read aloud, learn out loud

A voice-first reading coach for Indian students, built like Monkeytype but for speaking.
Students read NCERT-aligned passages aloud. VaniType follows them word by word, gives a soft buzz
on a stumble, shows the syllables, a "sounds like" spelling and the meaning in their own language
(Hindi, Kannada, Tamil or Bengali), and speaks the word once. At the end it runs a spoken
comprehension check that can be answered in the student's own language, then shows WPM, accuracy,
a badge and a review list of tricky words.

No backend, no login, no API keys. One HTML file.

## Run it (one command)

```bash
docker compose up --build
```

Then open **http://localhost:8080** in Chrome or Edge and allow the microphone.
`localhost` counts as a secure origin, so live voice works without https.

The image runs the engine tests, builds the app into a single `index.html`, and serves it with nginx.
Without Compose: `docker build -t vanitype . && docker run -p 8080:80 vanitype`.

**Without Docker:** `npm install` then `npm run dev` (or open `docs/index.html`, the prebuilt
single-file app; opened from disk, Chrome may ask for mic permission more than once).

**Hosting:** `docs/index.html` is the whole app in one file, so any static host works. On GitHub Pages,
`.github/workflows/pages.yml` tests, builds and publishes the app on every push to `main` (one-time setup:
Settings → Pages → Source: GitHub Actions) and keeps `docs/index.html` in step. The mic needs an https address
(or localhost) and does not work inside embedded previews; Demo Mode works everywhere.

## Try it in 60 seconds

1. Open the app and press **Hear a one-minute demo**: a simulated student reads, stumbles on two hard
   words, gets corrected, and answers the spoken quiz.
2. Pick any passage, press the mic and read aloud. Misread a word on purpose and watch it turn red.

## What is in the box

| Area | What it does |
|---|---|
| Reading engine (`src/lib/aligner.js`) | Lines up recognised words with the passage in order. Tolerates split words ("photo synthesis"), digits ("2" for "two"), dropped articles, re-reading, homophones and common Indian-English sound swaps (v/w, th/t, z/j). Detects wrong attempts, pauses after a wrong word, skips and stalls. A moving pointer tracks the reader with fuzzy matching (the better of Levenshtein and Jaro-Winkler, threshold 0.7), a 5-word look-ahead window for skipped words and a 6-word look-behind window for re-reading, so one odd word never blocks progress. |
| Recogniser (`src/lib/recognizer.js`) | Web Speech API (`en-IN`, `hi-IN`, `kn-IN`, `ta-IN`, `bn-IN`), continuous with interim results, up to 5 alternatives per result (the reader and the quiz pick the one that fits), instant restart inside `onend` with no dead gap, words Chrome never finalised are kept when a session ends, Android duplicate-result fix, pauses while the app is speaking so it never hears itself. |
| Hints (`HintCard.jsx`) | Syllables, stressed part, "sounds like" in the student's script, meaning in 4 Indian languages, Replay / Slow / Skip, voice commands "skip" and "repeat". |
| Library (`src/data/`) | 15 original English passages (Class 2 to 10, NCERT topics), 5 mother-tongue passages (Hindi ×2, Kannada, Tamil, Bengali), 57-word dictionary, 40 quiz questions in 5 languages. |
| NCERT chapter mode | Student downloads any chapter PDF from ncert.nic.in, drops it in; pdf.js extracts text in the browser and cuts it into ~110-word passages. Unknown hard words get meanings from the free Dictionary API + MyMemory translation (when online). Comprehension = spoken one-sentence retell scored on key ideas. |
| Results | WPM, first-try accuracy, comprehension score, badge, pace graph with stumble markers, tricky-words review with audio, passage heatmap, WhatsApp share, "practise tricky words" drill. |
| Progress | Sessions, averages, streak, word bank. Stored in the browser only. |
| Demo Mode | A simulated student reads through the same engine, stumbles on two hard words, answers the quiz by "voice". Use it on stage if Wi-Fi or the mic fails. |

Keyboard: `space` start · `esc` stop · `tab`+`enter` restart · in a hint: `r` replay, `l` slow, `s` skip.


## Live feedback while you read

- Matching runs on every recogniser event, interim or final. A word that matches exactly turns solid the
  moment it is heard; a near match is outlined until confirmed; a wrong word turns **red** the moment you move
  past it, and the correction card opens (after two more words, or 0.45 s).
- Skipping a few ordinary words or going back to re-read a sentence moves the pointer instead of opening a
  correction. Skipped tricky vocabulary words still open the card.
- Two layers of matching: the pointer uses a forgiving 0.7 fuzzy score to know *where* you are; marking a word
  right or wrong keeps the stricter graded rules, so "glue" never passes for "glucose".
- Names of people and places are never marked wrong for accent. Ordinary words get an accent tier
  ("cold" for "called"). Strict matching is kept only for the tricky vocabulary words being taught.
- The microphone session stays open through corrections (the app mutes itself while it speaks), so
  Chrome does not ask for permission again. **Open it from an https address or localhost** (e.g. via Docker). Opened
  straight from a file, Chrome cannot remember mic permission and may still ask.
- `node tests/live-sweep.test.mjs` streams every passage through the live path, clean and with accent
  variants, and fails on any false red word.

## Tests

`npm test` runs all four suites below and exits non-zero on any failure (the Docker build runs them too).
`node tests/recognizer.test.mjs` drives the recogniser with a fake Web Speech API: alternatives, interim on
every event, instant restart, no lost words at session end, back-off when the service keeps failing.


`node tests/aligner.test.mjs` (engine edge cases) and `node tests/allpassages.test.mjs`
(every passage reads through, both demo stumbles fire, every quiz option in every language maps
back to itself).

## Known limits

- Browser speech recognition is word-level, not phoneme-level. A recognisable but imperfect
  pronunciation will pass, and it sometimes mishears a correct word. Accent tolerance is adjustable.
- Chrome/Edge send audio to their speech service, so live voice needs internet. VaniType itself
  stores no audio.
- Kannada/Tamil/Bengali recognition and TTS voices vary by device; Android Chrome is best.
- The Indian-language strings were written for this build and have not yet been reviewed by native speakers.

## Design and image credits

The look (paper and ink, framed plates, tracked-caps labels, heavy expanded headlines) is inspired by
the general style of an editorial travel template. Layout, artwork, copy and code here are original.
Photos are used under the Unsplash License, converted to a warm duotone and embedded in the file:
"Two boys reading books outdoors under a tree" by Sudhakar Chandra, and "woman standing writing on black
chalkboard" (Bengaluru) by Nikhita S. The waveform landscapes and the badge logo are drawn in code.
