// Thin, defensive wrapper around the browser's Web Speech API.
// Every start() of a recognition session can make Chrome ask for the
// microphone again (always, for pages opened from a file), so while the app
// itself is talking we MUTE (keep the session running, ignore what it hears)
// rather than stopping and restarting.
// Chrome stops continuous recognition every ~60 s or after silence, so we
// restart it ourselves, straight away inside onend so there is no dead gap,
// and anything Chrome heard but never finalised is passed on as final.
// Android Chrome repeats earlier text inside new final results, so we strip
// what we have already seen.
//
// Callbacks get every alternative the recogniser offers, best first:
//   onFinal(words, text, alternatives)    alternatives = [{ words, text }, …]
//   onInterim(words, text, alternatives)  fired on every result event
import { spokenWords } from './text.js';

export const SpeechRec = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const speechSupported = !!SpeechRec;
export const MAX_ALTERNATIVES = 5;
const MAX_INTERIM_VARIANTS = 8;

// Every alternative transcript of one recognition result, best first.
function altsOf(result) {
  const out = [];
  const n = Math.max(1, result?.length || 0);
  for (let k = 0; k < n; k++) {
    const t = result?.[k]?.transcript;
    if (typeof t === 'string' && !out.some((x) => x.trim().toLowerCase() === t.trim().toLowerCase())) out.push(t);
  }
  return out.length ? out : [''];
}

// Live text spans several results. The top hypothesis joins the best
// alternative of each; the variants swap in one other alternative at a time.
function combine(parts) {
  if (!parts.length) return [''];
  const base = parts.map((p) => p[0]);
  const out = [base.join(' ')];
  for (let p = parts.length - 1; p >= 0 && out.length < MAX_INTERIM_VARIANTS; p--) {
    for (let k = 1; k < parts[p].length && out.length < MAX_INTERIM_VARIANTS; k++) {
      const t = [...base.slice(0, p), parts[p][k], ...base.slice(p + 1)].join(' ');
      if (!out.includes(t)) out.push(t);
    }
  }
  return out;
}

// Android repeats earlier text inside a longer result. Only strip when the new
// text is strictly longer: saying the same word again is a real repeat.
function stripRepeat(text, prev) {
  const t = String(text || '').trim();
  const lf = String(prev || '').trim().toLowerCase();
  return lf && t.length > lf.length && t.toLowerCase().startsWith(`${lf} `) ? t.slice(lf.length).trim() : t;
}

const asAlternatives = (texts) => texts.map((text) => ({ text, words: spokenWords(text) }));

export class Recognizer {
  constructor({ lang = 'en-IN', continuous = true, maxAlternatives = MAX_ALTERNATIVES, onFinal, onInterim, onError, onState } = {}) {
    Object.assign(this, { lang, continuous, maxAlternatives, onFinal, onInterim, onError, onState });
    this.want = false;
    this.paused = false;
    this.active = false;
    this.rec = null;
    this.quickEnds = 0;
    this.startRetries = 0;
    this.muted = false;
    this.boundary = 0;   // results before this index belong to speech heard while muted
    this.resultCount = 0;
  }

  start() {
    if (!SpeechRec) { this.onError?.('unsupported'); return; }
    this.want = true;
    this.paused = false;
    this._spawn();
  }

  _spawn() {
    if (this.rec || this.active || !this.want || this.paused) return;
    const rec = new SpeechRec();
    rec.lang = this.lang;
    rec.continuous = this.continuous;
    rec.interimResults = true;
    rec.maxAlternatives = this.maxAlternatives;
    const seen = new Set();
    let lastFinal = '';
    let pendingLive = null; // live text Chrome has not finalised yet
    const startedAt = Date.now();
    this.resultCount = 0;
    this.boundary = this.muted ? Infinity : 0;

    const emitFinal = (texts) => {
      const alts = asAlternatives(texts).filter((a) => a.words.length);
      if (alts.length) this.onFinal?.(alts[0].words, alts[0].text, alts);
    };

    rec.onstart = () => { this.active = true; this.startRetries = 0; this.onState?.('listening'); };
    rec.onspeechstart = () => this.onState?.('speech');
    rec.onresult = (e) => {
      if (this.rec !== rec || this.paused) return;
      this.resultCount = e.results.length;
      const live = []; // alternatives of each result that is still changing
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const alts = altsOf(r);
        const ignore = this.muted || i < this.boundary; // our own voice, or speech from before unmute
        if (r.isFinal) {
          if (seen.has(i)) continue;
          seen.add(i);
          if (ignore) continue; // never let our own voice shape the de-duplication below
          const prev = lastFinal;
          lastFinal = alts[0];
          emitFinal(alts.map((t) => stripRepeat(t, prev)));
        } else if (!ignore) {
          live.push(alts);
        }
      }
      if (this.muted) { pendingLive = null; return; }
      // Android repeats finals in interim text too
      const texts = combine(live).map((t) => stripRepeat(t, lastFinal));
      pendingLive = texts[0] ? texts : null;
      const alts = asAlternatives(texts);
      this.onInterim?.(alts[0].words, alts[0].text, alts);
    };
    rec.onerror = (e) => {
      const code = e.error || 'unknown';
      if (code === 'no-speech' || code === 'aborted') return;
      if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') this.want = false;
      this.onError?.(code);
    };
    rec.onend = () => {
      const own = this.rec === rec; // false when we stopped it ourselves
      if (own) { this.active = false; this.rec = null; }
      // The session ended on its own with words still live: Chrome will never
      // finalise them, so pass them on rather than lose them.
      if (own && pendingLive && !this.muted && this.want && !this.paused) emitFinal(pendingLive);
      pendingLive = null;
      this.onInterim?.([], '', []);
      if (!this.want || this.paused) { this.onState?.('idle'); return; }
      // Restart at once so no speech falls into a gap; back off only if the
      // service keeps ending immediately (offline, service busy).
      this.quickEnds = Date.now() - startedAt < 1500 ? this.quickEnds + 1 : 0;
      if (this.quickEnds > 6) { this.want = false; this.onError?.('network'); this.onState?.('idle'); return; }
      if (this.quickEnds <= 1) this._spawn();
      else setTimeout(() => this._spawn(), this.quickEnds * 250);
    };

    this.rec = rec;
    try { rec.start(); } catch (err) {
      this.rec = null;
      // The previous session has not let go of the mic yet: try again shortly
      // instead of silently going deaf.
      if (String(err?.name) === 'InvalidStateError' && this.startRetries < 20) {
        this.startRetries++;
        setTimeout(() => this._spawn(), 50);
        return;
      }
      this.onError?.('start-failed');
    }
  }

  // Keep listening but ignore everything until unmute(); speech that began
  // while muted (the app's own voice) is dropped even if it finalises later.
  mute() {
    this.muted = true;
    this.onInterim?.([], '', []);
  }

  unmute() {
    if (!this.muted) return;
    this.muted = false;
    this.boundary = this.resultCount;
    if (!this.active && this.want && !this.paused) this._spawn();
  }

  // stop the session entirely (only when the mic must really be released)
  pause() {
    this.paused = true;
    const r = this.rec;
    this.rec = null;
    this.active = false;
    try { r?.abort(); } catch { /* ignore */ }
    this.onInterim?.([], '', []);
  }

  resume() {
    if (!this.want) return;
    this.paused = false;
    this._spawn();
  }

  stop() {
    this.want = false;
    this.paused = false;
    this.muted = false;
    const r = this.rec;
    this.rec = null;
    this.active = false;
    try { r?.abort(); } catch { /* ignore */ }
    this.onState?.('idle');
  }
}

export function micErrorMessage(code) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access is blocked here. Allow the mic from the address bar (or open the deployed site, since embedded previews block it). Demo Mode still works.';
    case 'audio-capture': return 'No microphone was found. Plug one in or use Demo Mode.';
    case 'network': return "The browser's speech service could not be reached. Voice reading needs an internet connection in Chrome or Edge.";
    case 'language-not-supported': return 'This browser cannot recognise that language yet. Try Chrome on Android or desktop.';
    case 'unsupported': return 'Voice reading needs Chrome or Edge (desktop or Android). Demo Mode works in any browser.';
    default: return `Speech recognition stopped (${code}). Tap the mic to try again.`;
  }
}
