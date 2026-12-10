// Sound: a soft low buzz for stumbles, a gentle chime for recoveries, and
// text-to-speech for pronunciations and for the Demo Mode "student".
// Everything fails quietly.

let ctx = null;
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
  try { window.speechSynthesis?.getVoices(); } catch { /* ignore */ }
}

function tone(freq, start, dur, peak, type = 'sine') {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
}

// A soft ~180 Hz pulse. Laptop and phone speakers barely play 180 Hz on its
// own, so a triangle wave plus a quiet overtone keeps it audible yet gentle.
export function softBuzz(enabled = true) {
  if (enabled) {
    unlockAudio();
    if (ctx) {
      const t = ctx.currentTime;
      tone(180, t, 0.14, 0.32, 'triangle');
      tone(360, t, 0.11, 0.07);
      tone(540, t, 0.08, 0.035);
    }
  }
  try { navigator.vibrate?.(40); } catch { /* not allowed here */ }
}

export function softChime(enabled = true) {
  if (!enabled) return;
  unlockAudio();
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(660, t, 0.18, 0.09);
  tone(990, t + 0.09, 0.24, 0.07);
}

// ── text-to-speech ─────────────────────────────────────────────────────────
export const TTS_LANG = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', ta: 'ta-IN', bn: 'bn-IN', mr: 'mr-IN', te: 'te-IN', gu: 'gu-IN' };

export function getVoices() {
  try { return window.speechSynthesis?.getVoices() || []; } catch { return []; }
}

// Apple's novelty and robotic voices (iPhone, iPad, Mac): never a reader
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|ralph|fred|junior|kathy|princess|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const byLang = (voices, re) => {
  const all = voices.filter((v) => re.test(String(v.lang).replace('_', '-')));
  const real = all.filter((v) => !NOVELTY.test(v.name));
  return real.length ? real : all;
};

// The coach: a clear voice, Indian English when available.
export function pickVoice(lang = 'en', accent = 'indian') {
  const voices = getVoices();
  if (!voices.length) return null;
  if (lang === 'en') {
    const indian = byLang(voices, /^en-IN/i);
    const neutral = [...byLang(voices, /^en-GB/i), ...byLang(voices, /^en-US/i)];
    const pool = accent === 'indian' ? [...indian, ...neutral] : [...neutral, ...indian];
    const pref = pool.find((v) => /natural|neural|google|heera|neerja|prabhat|ravi/i.test(v.name));
    return pref || pool[0] || byLang(voices, /^en/i)[0] || null;
  }
  const pool = byLang(voices, new RegExp(`^${lang}`, 'i'));
  return pool.find((v) => /natural|neural|google/i.test(v.name)) || pool[0] || null;
}

// The Demo Mode student: a different voice from the coach when one exists,
// otherwise the same voice at a younger pitch.
export function pickStudentVoice(lang = 'en', accent = 'indian') {
  const coach = pickVoice(lang, accent);
  if (!coach) return { voice: null, pitch: 1.25 };
  const voices = getVoices();
  const pool = lang === 'en' ? byLang(voices, /^en/i) : byLang(voices, new RegExp(`^${lang}`, 'i'));
  const other = pool.filter((v) => v.name !== coach.name);
  const pick = other.find((v) => /en-IN|india|female|heera|neerja|swara|veena|isha|lekha|samantha|karen|moira|tessa/i.test(`${v.lang} ${v.name}`)) || other[0];
  return pick ? { voice: pick, pitch: 1.1 } : { voice: coach, pitch: 1.3 };
}

export const hasVoiceFor = (lang) => localVoiceFits(pickVoice(lang), lang);
// a voice to read this language aloud: the browser's own, or the online one
export const canSpeak = (lang) => hasVoiceFor(lang) || cloudVoiceFor(lang);

let speakingUntil = 0;
export const isSpeaking = () => Date.now() < speakingUntil;

// ── online voice ───────────────────────────────────────────────────────────
// Chrome on Windows (and many Macs) has voices for English and Hindi only, so
// a Kannada, Tamil, Telugu, Bengali, Marathi or Gujarati passage would be read
// in silence. For those, the audio comes from Google Translate's speech link,
// played in an <audio> element. It is unofficial: it needs the internet, and
// after a few failures in a row it is left alone (the browser's own voices,
// where they exist, are always used first). index.html sends no referrer.
const CLOUD_LANGS = new Set(['hi', 'bn', 'gu', 'kn', 'ml', 'mr', 'pa', 'ta', 'te', 'ur']);
const CLOUD_MAX = 180; // characters per request; the link refuses long text
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let player = null; // one element, started inside a tap and reused: iOS plays only that
let cloudFails = 0;
let cloudSeq = 0;
let cloudEnd = null; // ends the online speech in progress
export const cloudUrl = (lang, q) => `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${lang}&q=${encodeURIComponent(q)}`;
export const cloudVoiceFor = (lang) => CLOUD_LANGS.has(lang) && typeof Audio !== 'undefined' && cloudFails < 3
  && (typeof navigator === 'undefined' || navigator.onLine !== false);
const localVoiceFits = (v, lang) => !!v && (lang === 'en' || String(v.lang).toLowerCase().startsWith(lang));
// an empty voice list is one not loaded yet (iPhone): the browser then picks by
// language itself, and iPhones, Android and Macs all have Hindi
const useCloud = (v, lang) => lang !== 'en' && !localVoiceFits(v, lang) && cloudVoiceFor(lang) && getVoices().length > 0;

// what spoke recently, for the debug overlay
const spoken = [];
export const speechLog = () => spoken.slice();
const logSpeech = (text, engine, v, lang) => {
  spoken.push({ text: text.slice(0, 32), engine, voice: v ? `${v.name} (${v.lang})` : engine === 'online' ? `google ${lang}` : `browser default ${TTS_LANG[lang] || lang}` });
  if (spoken.length > 12) spoken.shift();
};

// split at sentence and clause ends, then at spaces, into pieces the link takes
export function cloudChunks(text, max = CLOUD_MAX) {
  const out = [];
  for (const part of String(text).split(/(?<=[.!?।॥;,:])\s+/)) {
    let rest = part.trim();
    while (rest.length > max) {
      let cut = rest.lastIndexOf(' ', max);
      if (cut < max / 3) cut = max;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (!rest) continue;
    if (out.length && out[out.length - 1].length + 1 + rest.length <= max) out[out.length - 1] += ` ${rest}`;
    else out.push(rest);
  }
  return out;
}

// Inside a tap: lets the online voice play later on iPhone and iPad.
export function primeCloud(lang) {
  if (hasVoiceFor(lang) || !cloudVoiceFor(lang)) return;
  try {
    player ??= new Audio();
    player.src = SILENT;
    player.play()?.catch?.(() => {});
  } catch { /* ignore */ }
}

function stopCloud() {
  cloudSeq++;
  try { if (player && !player.paused) player.pause(); } catch { /* ignore */ }
  const e = cloudEnd;
  cloudEnd = null;
  e?.(false);
}

function speakCloud(str, lang, { rate, volume, onStart, finish }) {
  const seq = ++cloudSeq;
  const parts = cloudChunks(str);
  const a = (player ??= new Audio());
  let k = 0, started = false, watchdog = null;
  let over = false;
  const end = (ok) => {
    if (over) return;
    over = true;
    if (cloudEnd === end) cloudEnd = null;
    clearTimeout(watchdog);
    a.onended = a.onerror = a.onplaying = null;
    if (seq !== cloudSeq) return finish(false); // stopped, or newer speech took over
    if (ok) cloudFails = 0; else cloudFails++;
    a.onended = a.onerror = a.onplaying = null;
    finish(ok);
  };
  const next = () => {
    if (seq !== cloudSeq) return end(false);
    if (k >= parts.length) return end(true);
    const q = parts[k++];
    clearTimeout(watchdog);
    watchdog = setTimeout(() => { try { a.pause(); } catch { /* ignore */ } end(false); }, 8000 + q.length * 150 / rate);
    speakingUntil = Date.now() + 8000; // keep the mic deaf while it loads and plays
    try {
      a.src = cloudUrl(lang, q);
      a.playbackRate = Math.min(2, Math.max(0.5, rate));
      a.volume = volume;
      a.play()?.catch?.(() => end(false));
    } catch { end(false); }
  };
  a.onplaying = () => {
    if (!started) { started = true; onStart?.(); }
    const left = Number.isFinite(a.duration) ? (a.duration - a.currentTime) * 1000 / a.playbackRate : 3000;
    speakingUntil = Date.now() + left + 600;
  };
  a.onended = next;
  a.onerror = () => end(false);
  cloudEnd = end;
  next();
}
const alive = new Set(); // Chrome can garbage-collect an utterance mid-speech and never fire onend

// Speak text. Resolves when speech ends, or after a safety timeout (some
// browsers never fire onend; sandboxed or headless pages may have no voices).
// onWord(charIndex) fires on word boundaries where the voice supports them.
export function speak(text, { lang = 'en', accent = 'indian', rate = 0.9, pitch = 1, voice, volume = 1, onWord, onStart } = {}) {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    let str = String(text || '').trim();
    // a lone "a" is read as the letter ("ay"); as a word it is the weak "uh"
    if (/^en/.test(lang) && /^a[.,;:!?'"”’)]*$/i.test(str)) str = 'uh';
    const est = Math.min(15000, 600 + str.length * 70 / rate);
    let done = false;
    let u = null;
    const finish = (ok) => {
      if (done) return;
      done = true;
      if (u) alive.delete(u);
      speakingUntil = Date.now() + 300;
      resolve(ok);
    };
    if (!str) { setTimeout(() => finish(false), 300); return; }
    stopCloud();
    const local = voice !== undefined ? voice : pickVoice(lang, accent);
    if (useCloud(local, lang)) {
      logSpeech(str, 'online', null, lang);
      if (synth?.speaking || synth?.pending) synth.cancel();
      speakCloud(str, lang, { rate, volume, onStart, finish });
      return;
    }
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') { setTimeout(() => finish(false), 300); return; }
    logSpeech(str, 'browser', local, lang);
    const go = () => {
      try {
        u = new SpeechSynthesisUtterance(str);
        const v = local;
        if (v) u.voice = v;
        u.lang = v?.lang || TTS_LANG[lang] || 'en-IN';
        u.rate = rate; u.pitch = pitch; u.volume = volume;
        u.onstart = () => onStart?.();
        u.onboundary = (e) => { if (!e.name || e.name === 'word') onWord?.(e.charIndex); };
        u.onend = () => finish(true);
        u.onerror = () => finish(false);
        alive.add(u);
        speakingUntil = Date.now() + est + 600;
        synth.speak(u);
        if (synth.paused) synth.resume();
        setTimeout(() => finish(false), est + 2500);
      } catch { finish(false); }
    };
    // Chrome drops an utterance queued in the same tick as cancel()
    if (synth.speaking || synth.pending) { synth.cancel(); setTimeout(go, 80); } else go();
  });
}

// Call inside a click handler so later, non-click speech is allowed everywhere.
export function primeSpeech() {
  try {
    const synth = window.speechSynthesis;
    if (!synth || synth.speaking) return;
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    alive.add(u);
    u.onend = () => alive.delete(u);
    synth.speak(u);
  } catch { /* ignore */ }
}

export function stopSpeaking() {
  stopCloud();
  try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  speakingUntil = 0;
}
