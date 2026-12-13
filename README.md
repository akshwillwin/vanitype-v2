# VaniType: read aloud, learn out loud

A voice-first reading coach for Indian students, built like Monkeytype but for speaking.
Students read NCERT-aligned passages aloud. VaniType follows them word by word, gives a soft buzz
on a stumble, shows the syllables, a "sounds like" spelling and the meaning in their own language
(Hindi, Kannada, Tamil or Bengali), and speaks the word once. At the end it runs a spoken
comprehension check that can be answered in the student's own language, then shows WPM, accuracy,
a badge and a review list of tricky words.

No backend, no login, no API keys. One HTML file.

**Live:** https://akshwillwin.github.io/vanitype-v2/ (Chrome or Edge, allow the microphone)

## New in v3: built for a classroom

| | What it does |
|---|---|
| NIPUN Bharat fluency | Every reading gives **words correct per minute (WCPM)**, placed on India's own goals: NIPUN Bharat Class 2 (45-60 WCPM) and Class 3 (60+), and the FLS 2022 Grade 3 minimum (35). Self-corrections count as correct; words given by a hint do not. |
| Class mode | Student profiles on one shared phone. Each reading goes to the child who read it. |
| Teacher report | Per student: sessions, latest and average WCPM, NIPUN band, trend, accuracy, comprehension, words to practise. Download as CSV or send as a WhatsApp summary. |
| Questions from your chapter | For any NCERT chapter you import, VaniType writes spoken questions from the text: it blanks a key term in an important sentence (preferring terms being defined, such as "is called photosynthesis") and takes the wrong options from the same chapter. Then the spoken retell. No server, no key. |
| Works offline | Installable from the browser (web app manifest + service worker). The library, Demo Mode, hints, class records and progress open with no connection. Live listening still needs a connection on most phones. |
| 8 reading languages | Live reading in English, Hindi, Kannada, Tamil, Bengali and now **Marathi, Telugu and Gujarati**, each with a spoken quiz. |
| Sturdier live tracking | Chrome-shaped speech events (split results, early finals, sessions that end mid-phrase, re-reading) are handled as one utterance. |

**How it differs from Google's Read Along.** Read Along is a free Android app with levelled stories for
ages 5 to 11 that works offline. VaniType runs in any Chrome or Edge browser with no install, covers
Classes 2 to 10 including **any NCERT chapter the student brings**, explains hard words in the student's
own language, checks understanding with spoken questions answered in that language, and reports fluency
on the NIPUN Bharat scale that schools are measured against.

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
| Library (`src/data/`) | 15 original English passages (Class 2 to 10, NCERT topics), 8 mother-tongue passages (Hindi ×2, Kannada, Tamil, Bengali, Marathi, Telugu, Gujarati), 57-word dictionary, 46 quiz questions. |
| NCERT chapter mode | Student downloads any chapter PDF from ncert.nic.in, drops it in; pdf.js extracts text in the browser and cuts it into ~110-word passages. Unknown hard words get meanings from the free Dictionary API + MyMemory translation (when online). Comprehension = questions generated from the chapter (`src/lib/qgen.js`), then a spoken one-sentence retell scored on key ideas. |
| Results | WCPM on the NIPUN Bharat scale, WPM, first-try accuracy, comprehension score, badge, pace graph with stumble markers, tricky-words review with audio, passage heatmap, WhatsApp share, "practise tricky words" drill. |
| Progress | Sessions, averages, streak, word bank (per student in class mode). Stored in the browser only. |
| Class mode (`ClassPanel.jsx`, `src/lib/classroom.js`) | Profiles, teacher report, CSV, WhatsApp summary. |
| Demo Mode | A simulated student reads through the same engine, stumbles on two hard words, answers the quiz by "voice". Use it on stage if Wi-Fi or the mic fails. |

Keyboard: `space` start · `esc` stop · `tab`+`enter` restart · in a hint: `r` replay, `l` slow, `s` skip.


## Speed and noise

- **On-device recognition.** In Chrome 139+ VaniType checks whether the browser can recognise the reading
  language on the device (`processLocally`). If it can, there is no network round trip and listening works
  offline. If the language pack is only downloadable, Chrome fetches it once in the background on desktop, and
  the next reading runs on-device. Until then, and for languages without a pack, online recognition is used.
  The on-device engine is also told to expect the passage's names and ordinary words (`phrases`). The tricky
  words being taught are never boosted, so a misreading still comes through. Settings → Speech recognition →
  "Always online" turns this off.
- **One cleaned microphone.** The mic is opened once with the browser's noise suppression, echo cancellation
  and automatic gain, and that track goes to the recogniser (`start(track)`) as well as the level meter. While
  the coach speaks, the track is silenced, so the recogniser never hears the coach and never swallows the
  student's reply. Older browsers ignore the track and listen to the raw mic as before. On Android nothing
  changes unless `?mic=track` is added (needs a device test).
- **Android restarts lose no credit.** Android Chrome ends the recognition session after almost every
  phrase, and the mic is deaf until the next one starts (~0.3-1.5 s), so the next word or two are never heard.
  The recogniser measures each deaf gap (audio end → audio start) and the reading engine accepts that many
  unheard words at that spot instead of marking them skipped or opening a correction. Right after a gap a word
  must be confirmed by the next one before it places the reader, and the allowance is used up as soon as the
  reader is placed, so real skips and misreadings later in the phrase are still caught. A gap that swallows the
  passage's last words still finishes the reading. Short sessions that heard speech restart at once (before, a
  run of short phrases backed off and could stop listening). `tests/android-restart.test.mjs` (all 8 languages)
  and `tests/browser/android-restart.mjs` (Pixel 7 emulation) cover it.
- **Fallbacks, never errors.** Pack missing → online. Phrases refused → without them. Track refused → raw mic.
- **Measure it on your device.** Open the app with `?debug` for a live overlay with the engine, mic cleanup,
  voice→words latency, update rate, restart gaps and the app's own time per update. "copy" puts it all on the
  clipboard for a bug report. Measured in Chromium, the app's own work per update is about 2 ms (about 12 ms with the CPU slowed 6×),
  so any lag you see comes from the recogniser.
- **Low-latency mode (`?fast`).** With the mic already allowed, the Read screen opens the mic and starts the
  recogniser (muted) before Start, so the first word is heard with no set-up wait; words light up with no colour
  fade; listening resumes when the tab comes back into view or the network returns. Combine with `?debug`
  (`?fast&debug#read`) to see the numbers.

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
- An ordinary word that comes back as something that sounds like it ("plans" for "plants", "hairy" for
  "heavy") is taken as the browser mishearing it. A clearly different word ("banana" for "water") is a
  misreading: it turns **red** and is listed in the report, but no card stops the reader. Set strictness to
  *strict* in Settings to have every wrong word open the card.
- Reading on through a correction card is followed: the mic is muted while the coach speaks, so words
  read then are never heard. The card closes when the reader is heard further on, and after "skip" the
  pointer finds the reader up to 16 words ahead, instead of opening card after card on the words in between.
- The microphone session stays open through corrections (the app mutes itself while it speaks), so
  Chrome does not ask for permission again. **Open it from an https address or localhost** (e.g. via Docker). Opened
  straight from a file, Chrome cannot remember mic permission and may still ask.
- `node tests/live-sweep.test.mjs` streams every passage through the live path, clean and with accent
  variants, and fails on any false red word.

## Tests

`npm test` runs all six suites and exits non-zero on any failure (the Docker build and the Pages workflow run them too).
`node tests/classroom.test.mjs` covers NIPUN bands, class records, the CSV and summary, and questions made from a chapter
(every passage in the library must produce questions its own voice matcher understands).
`node tests/chrome-events.test.mjs` drives the recogniser and engine with Chrome-shaped events (from PR 1).
`tests/browser/classroom.py` (Playwright, against `vite preview`) clicks through class mode, the report and
CSV download, a pasted chapter's questions, and opening the installed app offline.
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
- Kannada/Tamil/Bengali/Marathi/Telugu/Gujarati recognition and TTS voices vary by device; Android Chrome is best.
  Where the browser has no voice for the language (Chrome on Windows has English and Hindi only), the demo,
  the coach and the quiz speak through Google Translate's speech link instead. That link is unofficial and
  undocumented: it needs internet, sends the text being spoken to Google, and may be rate-limited or changed.
  After a few failures in a row the app stops using it and reads on in silence.
- Noisy rooms (a bus, a busy classroom) can leave the recogniser returning almost no words. When the
  laptop mic hears a voice for a while and no words come back, VaniType switches that reading from
  on-device to cloud recognition (when online), and if that does not help, says it cannot make out the
  words instead of opening a "stalled" card on word after word. The laptop's built-in mic, close to the
  reader, works best.
- The fluency bands are indicative: NIPUN goals are set for grade-level text in the child's own language.
- Class records live on one device; there is no sync between a school's phones yet.
- Generated chapter questions are fill-the-gap only, and their quality depends on the chapter text.
- The Indian-language strings were written for this build and have not yet been reviewed by native speakers.

## Design and image credits

The look (paper and ink, framed plates, tracked-caps labels, heavy expanded headlines) is inspired by
the general style of an editorial travel template. Layout, artwork, copy and code here are original.
Photos are used under the Unsplash License, converted to a warm duotone and embedded in the file:
"Two boys reading books outdoors under a tree" by Sudhakar Chandra, and "woman standing writing on black
chalkboard" (Bengaluru) by Nikhita S. The waveform landscapes and the badge logo are drawn in code.
