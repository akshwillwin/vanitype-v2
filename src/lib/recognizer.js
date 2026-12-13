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
// One utterance, one text. Chrome splits live
// speech into several results (a stable one and an unstable tail) and often
// finalises the stable part while the tail is still changing. If each piece
// went to the reading engine on its own, the tail would be lined up against
// the wrong words. So the engine gets everything not yet handed over as ONE
// growing interim text, and a final only once no result is still live.
//
// Callbacks get every alternative the recogniser offers, best first:
//   onFinal(words, text, alternatives)    alternatives = [{ words, text }, …]
//   onInterim(words, text, alternatives)  fired on every result event
//
// Engine (where the words are recognised), fastest first:
//   on-device   processLocally: no network round trip, works offline (Chrome
//               139+, per language, after a one-time language-pack download)
//   cloud       the default server recogniser
// Input: start(track) feeds the recogniser our own microphone track, cleaned
// by the browser (noise suppression, echo cancellation, auto gain), and lets
// mute() silence it while the app talks. Older browsers ignore the track and
// use the raw microphone, exactly as before.
import { spokenWords } from './text.js';

export const SpeechRec = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const speechSupported = !!SpeechRec;
export const MAX_ALTERNATIVES = 5;
const MAX_INTERIM_VARIANTS = 8;

// ── on-device engine ─────────────────────────────────────────────────────
// 'available' | 'downloadable' | 'downloading' | 'unavailable', per language
const localState = new Map();
const pref = { local: true };
export const localSupported = !!SpeechRec && typeof SpeechRec.available === 'function' && 'processLocally' in SpeechRec.prototype;
export const phrasesSupported = typeof window !== 'undefined' && typeof window.SpeechRecognitionPhrase === 'function';

// The user can turn the on-device engine off (Settings).
export function preferLocal(on) { pref.local = !!on; }
export const localReady = (lang) => pref.local && localSupported && localState.get(lang) === 'available';
export const localStatusNow = (lang) => (!localSupported ? 'unavailable' : localState.get(lang) || 'unknown');

export async function localStatus(lang) {
  if (!localSupported) return 'unavailable';
  const known = localState.get(lang);
  if (known === 'available' || known === 'downloading') return known;
  try {
    const st = await SpeechRec.available({ langs: [lang], processLocally: true });
    localState.set(lang, st);
    return st;
  } catch { localState.set(lang, 'unavailable'); return 'unavailable'; }
}

// One-time language-pack download, in the background. Resolves true once the
// pack is installed; the next session then runs on-device.
export function installLocal(lang) {
  if (!localSupported || typeof SpeechRec.install !== 'function') return Promise.resolve(false);
  if (localState.get(lang) === 'available') return Promise.resolve(true);
  localState.set(lang, 'downloading');
  return SpeechRec.install({ langs: [lang], processLocally: true })
    .then((ok) => { localState.set(lang, ok ? 'available' : 'downloadable'); return !!ok; })
    .catch(() => { localState.set(lang, 'downloadable'); return false; });
}

const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return Math.round(s[s.length >> 1]); };
const push = (a, v, max = 40) => { a.push(v); if (a.length > max) a.shift(); };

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

const wordsIn = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
const dropWords = (t, n) => String(t || '').trim().split(/\s+/).filter(Boolean).slice(n).join(' ');

const asAlternatives = (texts) => texts.map((text) => ({ text, words: spokenWords(text) }));

export class Recognizer {
  // local: true / false / 'auto' (on-device when its language pack is ready)
  // phrases: [{ phrase, boost }] to bias the on-device engine (cloud refuses them)
  // track: () => MediaStreamTrack | null, the cleaned microphone to listen to
  // onRestart(gapMs): a session ended and a new one is hearing again; the mic
  // was deaf for gapMs (Android does this after almost every phrase), so the
  // reader should not blame the child for words said in that gap
  constructor({ lang = 'en-IN', continuous = true, maxAlternatives = MAX_ALTERNATIVES, local = 'auto', phrases = null, track = null, onFinal, onInterim, onError, onState, onRestart } = {}) {
    Object.assign(this, { lang, continuous, maxAlternatives, onFinal, onInterim, onError, onState, onRestart });
    this.local = local === 'auto' ? localReady(lang) : !!local && localSupported;
    this.phrases = phrasesSupported && phrases?.length ? phrases : null;
    this.track = typeof track === 'function' ? track : null;
    // what actually happened, for the ?debug overlay and bug reports
    this.diag = { engine: this.local ? 'on-device' : 'cloud', input: 'mic', sessions: 0, gaps: [], latency: [], cadence: [], errors: [], fallbacks: [] };
    this.want = false;
    this.paused = false;
    this.active = false;
    this.rec = null;
    this.quickEnds = 0;
    this.startRetries = 0;
    this.muted = false;
    this.from = 0;        // first result not yet handed to onFinal (or heard while muted)
    this.resultCount = 0;
    this.live = null;     // alternatives of the text still waiting for a final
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
    if (this.local) {
      try { rec.processLocally = true; } catch { this.local = false; }
      if (this.local && this.phrases) {
        try { rec.phrases = this.phrases.map((p) => new window.SpeechRecognitionPhrase(p.phrase, p.boost ?? 1)); } catch { this.phrases = null; }
      }
    }
    this.diag.engine = this.local ? 'on-device' : 'cloud';
    let lastFinal = ''; // raw text of the last result handed over (Android de-duplication)
    const startedAt = Date.now();
    let speechAt = 0, lastResultAt = 0, heard = false;
    // deaf from the end of the last session's audio until this one's starts
    const deafSince = this.audioEndAt || this.endedAt || 0;
    let gapTold = !deafSince;
    const hearing = () => {
      if (gapTold) return;
      gapTold = true;
      const gap = Date.now() - deafSince;
      push(this.diag.gaps, gap);
      if (!this.muted) this.onRestart?.(gap);
    };
    this.resultCount = 0;
    this.from = 0;
    this.tail = null; // the newest result seen: { index, words, final }
    this.cut = null;  // { index, words }: leading words of a result to drop (said before the mic came back)
    this.live = null;

    const emitFinal = (texts, confidence = null) => {
      const alts = asAlternatives(texts).filter((a) => a.words.length);
      if (confidence != null) alts.confidence = confidence; // how sure the recogniser was of the top text (0-1)
      if (alts.length) this.onFinal?.(alts[0].words, alts[0].text, alts);
    };

    rec.onstart = () => {
      this.active = true; this.startRetries = 0;
      const d = this.diag;
      d.sessions++;
      this.audioEndAt = 0;
      this.onState?.('listening');
    };
    rec.onaudiostart = hearing;
    rec.onaudioend = () => { if (this.rec === rec) this.audioEndAt = Date.now(); };
    rec.onspeechstart = () => { hearing(); heard = true; speechAt = Date.now(); this.onState?.('speech'); };
    rec.onresult = (e) => {
      if (this.rec !== rec || this.paused) return;
      hearing(); // (a browser that never sent audiostart)
      heard = true;
      const t = Date.now();
      if (speechAt) { push(this.diag.latency, t - speechAt); speechAt = 0; } // speech heard → first words back
      else if (lastResultAt && t - lastResultAt < 2000) push(this.diag.cadence, t - lastResultAt);
      lastResultAt = t;
      const res = e.results;
      this.resultCount = res.length;
      if (this.from > res.length) { this.from = 0; this.cut = null; } // the browser started a fresh result list
      const last = res[res.length - 1];
      this.tail = { index: res.length - 1, words: wordsIn(last?.[0]?.transcript), final: !!last?.isFinal };
      // Our own voice: everything heard so far is dropped, even if it finalises later.
      if (this.muted) { this.from = res.length; this.live = null; return; }
      // Read from the first result not yet handed over, NOT from e.resultIndex:
      // an earlier result that is still live but unchanged must stay in the text.
      const parts = []; // alternatives of each piece, best first
      let prev = lastFinal, live = false, conf = null;
      for (let i = this.from; i < res.length; i++) {
        const c = res[i]?.[0]?.confidence;
        if (typeof c === 'number' && c > 0) conf = conf == null ? c : Math.min(conf, c);
        let alts = altsOf(res[i]);
        // the result that was live when the mic came back: only what was said after
        if (this.cut?.index === i) alts = alts.map((t) => dropWords(t, this.cut.words));
        const piece = alts.map((t) => stripRepeat(t, prev)).filter(Boolean);
        if (piece.length) parts.push(piece);
        prev = alts[0];
        if (!res[i].isFinal) live = true;
      }
      const texts = combine(parts).map((t) => t.replace(/\s+/g, ' ').trim());
      if (live) {
        this.live = texts[0] ? texts : null;
        const alts = asAlternatives(texts);
        this.onInterim?.(alts[0].words, alts[0].text, alts);
        return;
      }
      // every result is final: hand the whole utterance over at once
      this.from = res.length;
      this.cut = null;
      this.live = null;
      if (parts.length) lastFinal = prev;
      emitFinal(texts, conf);
    };
    rec.onerror = (e) => {
      const code = e.error || 'unknown';
      if (code === 'no-speech' || code === 'aborted') return;
      push(this.diag.errors, code, 10);
      // Fall back instead of failing; onend restarts the session at once.
      const fallback = (what) => { push(this.diag.fallbacks, what, 10); this.retryNow = true; };
      if (code === 'network' && this.noiseCloud && !this.local) { this.local = true; this.noiseCloud = false; fallback('on-device'); return; }
      if (code === 'language-not-supported' && this.local) { this.local = false; localState.set(this.lang, 'downloadable'); fallback('cloud'); return; }
      if (code === 'phrases-not-supported' && this.phrases) { this.phrases = null; fallback('no-phrases'); return; }
      if (code === 'audio-capture' && this.track && this.usedTrack) { this.track = null; fallback('raw-mic'); return; }
      if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') this.want = false;
      this.onError?.(code);
    };
    rec.onend = () => {
      this.endedAt = Date.now();
      const own = this.rec === rec; // false when we stopped it ourselves
      if (own) { this.active = false; this.rec = null; }
      // The session ended on its own with words still live: Chrome will never
      // finalise them, so pass them on rather than lose them.
      const left = own && !this.muted && this.want && !this.paused ? this.live : null;
      this.live = null;
      if (left) emitFinal(left);
      this.onInterim?.([], '', []);
      if (!this.want || this.paused) { this.onState?.('idle'); return; }
      // Restart at once so no speech falls into a gap; back off only if the
      // service keeps ending immediately (offline, service busy).
      // a fallback (see onerror) restarts at once and is not a failing service
      if (this.retryNow) { this.retryNow = false; this._spawn(); return; }
      // A session that heard speech is working, however short (Android ends
      // one after every phrase); only empty quick ends mean a failing service.
      this.quickEnds = Date.now() - startedAt < 1500 && !heard ? this.quickEnds + 1 : 0;
      if (this.quickEnds > 6) { this.want = false; this.netDown = true; this.onError?.('network'); this.onState?.('idle'); return; }
      if (this.quickEnds <= 1) this._spawn();
      else setTimeout(() => this._spawn(), this.quickEnds * 250);
    };

    this.rec = rec;
    const track = this.track?.();
    this.usedTrack = !!track && track.readyState === 'live';
    this.diag.input = this.usedTrack ? 'cleaned track' : 'mic';
    try { if (this.usedTrack) rec.start(track); else rec.start(); } catch (err) {
      // a browser that knows start() but not start(track): use the microphone
      if (this.usedTrack && err?.name === 'TypeError') { this.rec = null; this.track = null; push(this.diag.fallbacks, 'raw-mic', 10); this._spawn(); return; }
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
  // With a cleaned track, the recogniser hears silence while the app talks, so
  // no result starts during the coach's voice and swallows the student's reply.
  mute() {
    this.muted = true;
    this._feed(false);
    this.live = null;
    this.onInterim?.([], '', []);
  }

  unmute() {
    if (!this.muted) return;
    this.muted = false;
    this._feed(true);
    // A result still live now began while we were talking: its words so far
    // are dropped, but what the reader says next in it is kept (Chrome may
    // carry on in that result for a whole phrase).
    const t = this.tail;
    if (t && !t.final && t.index === this.resultCount - 1) { this.from = t.index; this.cut = { index: t.index, words: t.words }; }
    else { this.from = this.resultCount; this.cut = null; }
    if (!this.active && this.want && !this.paused) this._spawn();
  }

  // Listen again after the tab comes back into view or the network returns
  // (Chrome can end recognition in a hidden tab and gives up after repeated
  // network failures). True when it was down for want of a network.
  revive() {
    if (!SpeechRec || this.paused) return false;
    const wasDown = !!this.netDown;
    if (wasDown) { this.netDown = false; this.want = true; }
    if (!this.want) return false;
    this.quickEnds = 0;
    if (!this.rec && !this.active) this._spawn();
    return wasDown;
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

  // On-device recognition that hears a voice but returns no words (a noisy
  // room): switch this session to the cloud engine, which copes far better.
  useCloud(reason = 'cloud-noise') {
    if (!this.local || (typeof navigator !== 'undefined' && navigator.onLine === false)) return false;
    this.local = false;
    this.noiseCloud = true; // a network failure goes back to on-device (see onerror)
    push(this.diag.fallbacks, reason, 10);
    const r = this.rec;
    if (r && this.active) { this.retryNow = true; try { r.abort(); } catch { /* ignore */ } }
    return true;
  }

  _feed(on) {
    const t = this.track?.();
    if (t && t.readyState === 'live') t.enabled = on;
  }

  // median timings in ms, for the ?debug overlay
  summary() {
    const d = this.diag;
    return { engine: d.engine, input: d.input, sessions: d.sessions, restartGapMs: median(d.gaps), speechToWordsMs: median(d.latency), resultEveryMs: median(d.cadence), errors: d.errors.slice(-3), fallbacks: d.fallbacks.slice(-3), gaps: d.gaps.slice(-20), allErrors: d.errors.slice(), allFallbacks: d.fallbacks.slice() };
  }

  stop() {
    this.want = false;
    this.paused = false;
    if (this.muted) this._feed(true);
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
