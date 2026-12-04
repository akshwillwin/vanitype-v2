window.__spoken = [];
window.__boundary = window.__boundary ?? true;
const VOICES = [
  { name: 'Google UK English Female', lang: 'en-GB', voiceURI: 'g1', localService: false },
  { name: 'Microsoft Heera - English (India)', lang: 'en-IN', voiceURI: 'm1', localService: true },
  { name: 'Microsoft Ravi - English (India)', lang: 'en-IN', voiceURI: 'm2', localService: true },
  { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'g2', localService: false },
];
const synth = {
  speaking: false, pending: false, paused: false, _cur: null,
  getVoices: () => VOICES, addEventListener() {}, removeEventListener() {},
  cancel() { if (this._cur) { clearTimeout(this._cur.t); this._cur.bt.forEach(clearTimeout); const u = this._cur.u; this._cur = null; this.speaking = false; u.onerror?.({ error: 'interrupted' }); } },
  resume() {},
  speak(u) {
    if (this._cur) { window.__spoken.push({ text: u.text, dropped: true }); return; } // queueing not needed for the app
    window.__spoken.push({ text: u.text, voice: u.voice?.name, pitch: u.pitch, rate: u.rate, at: Date.now() });
    this.speaking = true;
    const words = [...u.text.matchAll(/\S+/g)];
    const per = 60000 / 165 / (u.rate || 1);
    const bt = [];
    setTimeout(() => u.onstart?.({}), 20);
    if (window.__boundary) words.forEach((m, i) => bt.push(setTimeout(() => u.onboundary?.({ name: 'word', charIndex: m.index }), 25 + i * per)));
    const t = setTimeout(() => { this.speaking = false; this._cur = null; u.onend?.({}); }, 60 + Math.max(1, words.length) * per);
    this._cur = { t, u, bt };
  },
};
Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.rate = 1; this.pitch = 1; this.volume = 1; } };

// fake microphone recogniser driven from the test
window.__recs = [];
class FakeRec {
  constructor() { this.finals = []; window.__rec = this; window.__recs.push(this); }
  start() { this.alive = true; setTimeout(() => this.onstart?.(), 30); }
  abort() { this.alive = false; setTimeout(() => this.onend?.(), 10); }
  stop() { this.abort(); }
}
window.webkitSpeechRecognition = FakeRec; window.SpeechRecognition = FakeRec;
window.__emit = (text, isFinal) => {
  const r = window.__rec; if (!r || !r.alive) return 'no-rec';
  const res = (t, f) => Object.assign([{ transcript: t, confidence: 0.9 }], { isFinal: f });
  const results = [...r.finals.map((t) => res(t, true)), res(text, isFinal)];
  const resultIndex = r.finals.length;
  if (isFinal) r.finals.push(text);
  r.onresult?.({ resultIndex, results });
  return 'ok';
};
