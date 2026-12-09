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
export const TTS_LANG = { en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', ta: 'ta-IN', bn: 'bn-IN' };

export function getVoices() {
  try { return window.speechSynthesis?.getVoices() || []; } catch { return []; }
}

const byLang = (voices, re) => voices.filter((v) => re.test(String(v.lang).replace('_', '-')));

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
  const pick = other.find((v) => /en-IN|india|female|heera|neerja|swara/i.test(`${v.lang} ${v.name}`)) || other[0];
  return pick ? { voice: pick, pitch: 1.1 } : { voice: coach, pitch: 1.3 };
}

export const hasVoiceFor = (lang) => {
  const v = pickVoice(lang);
  return !!v && (lang === 'en' || String(v.lang).toLowerCase().startsWith(lang));
};

let speakingUntil = 0;
export const isSpeaking = () => Date.now() < speakingUntil;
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
    if (!str || !synth || typeof SpeechSynthesisUtterance === 'undefined') { setTimeout(() => finish(false), 300); return; }
    const go = () => {
      try {
        u = new SpeechSynthesisUtterance(str);
        const v = voice !== undefined ? voice : pickVoice(lang, accent);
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
  try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  speakingUntil = 0;
}
