import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, BarChart3, BookOpen, FilePlus2, Headphones, Info, Mic, RotateCcw, Settings2, Sparkles, Square, Users, Wand2, X } from 'lucide-react';
import { BANDS, NATIVE_DICT, PASSAGES } from './data/passages.js';
import { DICT, GLOBAL_ALTS } from './data/dictionary.js';
import { STOPWORDS, isLatin, syllabify, tokenize, wordCount } from './lib/text.js';
import { Aligner } from './lib/aligner.js';
import { Recognizer, installLocal, localStatus, micErrorMessage, preferLocal, speechSupported } from './lib/recognizer.js';
import { ANDROID, IOS, bluetoothMicInUse, closeMic, micTrack, openMic, sinceVoice, takeVoiceOnset, voiceMs, wantMic, wantTrackInput } from './lib/mic.js';
import { pickDemoStumbles, runDemo } from './lib/demo.js';
import { canSpeak, cloudVoiceFor, getVoices, hasVoiceFor, isSpeaking, pickStudentVoice, primeCloud, primeSpeech, softBuzz, softChime, speak, stopSpeaking, unlockAudio } from './lib/audio.js';
import { LANGS, SR_LANG, langName } from './lib/i18n.js';
import * as store from './lib/store.js';
import { addStudent, removeStudent } from './lib/classroom.js';
import { wcpm as calcWcpm } from './lib/fluency.js';
import { lookupEnglish, translateWord } from './lib/online.js';
import HintCard from './components/HintCard.jsx';
import Waveform, { useMicLevel } from './components/Waveform.jsx';
import Quiz from './components/Quiz.jsx';
import Results from './components/Results.jsx';
import { AboutPanel, LibraryPanel, NcertImporter, ProgressPanel, SettingsPanel } from './components/Panels.jsx';
import Landing from './components/Landing.jsx';
import ClassPanel from './components/ClassPanel.jsx';
import { BadgeLogo } from './components/Brand.jsx';
import DebugHud, { DEBUG, sample } from './components/DebugHud.jsx';

const VOICE_LANGS = [['hi', 'Hindi'], ['kn', 'Kannada'], ['ta', 'Tamil'], ['te', 'Telugu'], ['bn', 'Bengali'], ['mr', 'Marathi'], ['gu', 'Gujarati']];
const DEFAULTS = { hintLang: 'hi', mode: 'full', accent: 'indian', strictness: 'standard', quizOwn: true, stallSec: 6.5, engine: 'auto', sound: true, showHeard: true, demoVoice: true, band: '6-8', passageId: 'c7-photo' };
const EMBEDDED = (() => { try { return window.self !== window.top; } catch { return true; } })();
// Opened straight from a file (or plain http): Chrome cannot remember mic permission.
const NO_PERSIST_MIC = (() => { try { return location.protocol === 'file:' || (!window.isSecureContext && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)); } catch { return false; } })();
// ?fast: the low-latency reading mode. With the mic already allowed, the Read
// screen opens the microphone and starts the recogniser (muted) before Start
// is pressed, so the first word is heard at once; words light up with no
// colour fade; listening picks up again when the tab comes back into view or
// the network returns. Without ?fast everything works exactly as before.
const FAST = (() => { try { return /[?&#]fast\b/.test(location.search + location.hash); } catch { return false; } })();
if (FAST) { try { document.documentElement.classList.add('fast'); } catch { /* ignore */ } }
const clean = (s) => s.replace(/[^\p{L}\p{M}\p{N}'’]/gu, '');
const activeSec = (s, now) => (s?.first ? Math.max(0, (now - s.first - s.hintMs - (s.hintAt ? now - s.hintAt : 0)) / 1000) : 0);
const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

// Names of people and places: capitalised mid-sentence, or known from the library.
const KNOWN_NAMES = new Set(['meena', 'arjun', 'priya', 'ambedkar', 'robert', 'hooke', 'mahatma', 'gandhi', 'champaran', 'kheda', 'ahmedabad', 'kerala', 'india', 'indian', 'indians', 'mohenjodaro', 'harappan', 'earth', 'south', 'africa', 'ocean', 'great', 'bath', 'jawaharlal', 'nehru', 'isaac', 'newton', 'charles', 'darwin', 'rajasthan', 'punjab', 'gujarat']);

// ?fast: a capitalised everyday word ("the Great Bath") is checked like any other
// word, so "grey bar" is not waved through as a hard-to-hear name.
const PLAIN_WORDS = (() => {
  const set = new Set(['great', 'bath', 'south', 'ocean', 'earth']);
  if (FAST) PASSAGES.forEach((p) => tokenize(p.text).forEach((t) => { if (/^[a-z]/.test(t.display.replace(/^[^\p{L}]+/u, ''))) set.add(t.norm); }));
  return set;
})();

function buildTokens(p) {
  const toks = tokenize(p.text);
  return toks.map((tk, i) => {
    const n = tk.norm;
    const entry = p.lang === 'en' ? DICT[n] : NATIVE_DICT[n];
    const auto = !entry && p.custom && isLatin(n) && n.length >= 9 && !STOPWORDS.has(n);
    const alts = [...(entry?.alt || []), ...(GLOBAL_ALTS[n] || [])].map((a) => a.replace(/[\s-]/g, ''));
    const word = tk.display.replace(/^[^\p{L}]+/u, '');
    const sentenceStart = i === 0 || /[.!?।:"“”]$/.test(toks[i - 1].display);
    const isName = !entry && isLatin(n) && n !== 'i' && !(FAST && PLAIN_WORDS.has(n)) && (KNOWN_NAMES.has(n) || (!sentenceStart && /^[A-Z]/.test(word) && !STOPWORDS.has(n)));
    return { ...tk, isStop: STOPWORDS.has(n), isDict: !!entry, isName, tricky: !!entry || auto, alts };
  });
}

// Words the on-device recogniser should expect, to bias it towards this
// passage. Names are boosted most (recognisers mangle Indian names). The tricky
// words being taught are never boosted: a misreading must still come through
// as heard. Strict mode biases names only.
function biasPhrases(tokens, strict) {
  const out = new Map();
  tokens.forEach((t) => {
    const w = t.display.replace(/[^\p{L}\p{M}\p{N}'’-]/gu, '');
    const key = w.toLowerCase();
    if (!w || t.isStop || t.tricky || out.has(key)) return;
    if (t.isName) out.set(key, { phrase: w, boost: 2.5 });
    else if (!strict && Array.from(t.norm).length >= 5) out.set(key, { phrase: w, boost: 1 });
  });
  return [...out.values()].slice(0, 80);
}

// The passage text. Memoised: it redraws only when reading progress changes,
// not on every live-transcript update.
const Passage = memo(function Passage({ tokens, lang, classes, wordRefs, onTap }) {
  return (
    <p className={`select-none font-read leading-[1.85] tracking-[0.005em] ${lang === 'en' ? 'text-[clamp(21px,1.4vw+14px,31px)]' : 'text-[clamp(22px,1.5vw+15px,33px)]'}`} lang={lang}>
      {tokens.map((tk, i) => (
        <span key={i}>
          <span ref={(el) => (wordRefs.current[i] = el)} onClick={() => onTap(i)} className={`w cursor-pointer ${classes[i]}`}>{tk.display}</span>
          {tk.joinNext ? '' : ' '}
        </span>
      ))}
    </p>
  );
}, (a, b) => a.tokens === b.tokens && a.lang === b.lang && a.classes.join('|') === b.classes.join('|'));

function LiveStats({ sessionRef, phase, mode }) {
  const [, tick] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    if (phase !== 'reading') return undefined;
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [phase]);
  const s = sessionRef.current;
  if (!s || phase !== 'reading') return null;
  const a = activeSec(s, Date.now());
  const st = s.al.stats();
  const wpm = a >= 4 ? Math.round((st.passed / a) * 60) : '–';
  return (
    <div className="flex items-baseline gap-6 text-[26px] font-extrabold leading-none text-bright [font-stretch:115%]" aria-live="off">
      <span>{mode === 'timed' ? Math.max(0, 60 - Math.floor(a)) : fmt(a)}</span>
      <span>{st.reached}<span className="text-sub">/{st.total}</span></span>
      <span>{wpm}<span className="caps ml-1.5 text-[10px]">wpm</span></span>
      {s.demo && <span className="caps border border-bright px-1.5 py-1 text-[9px] text-bright">demo</span>}
    </div>
  );
}

export default function App() {
  const [data, setData] = useState(() => store.load());
  const stored = { ...DEFAULTS, ...data.settings };
  // ?fast is tuned for a live demo on a laptop: Standard matching (a misheard
  // ordinary word never opens a card), the Indian English coach voice, and the
  // online recogniser, which hears Indian-accented English far better than the
  // on-device one (on-device stays as the fallback when the network fails).
  const settings = FAST ? { ...stored, strictness: stored.strictness === 'strict' ? 'standard' : stored.strictness, accent: 'indian', engine: 'cloud' } : stored;
  preferLocal(settings.engine !== 'cloud'); // the quiz's recogniser follows it too
  const setSettings = useCallback((patch) => setData((d) => { const n = { ...d, settings: { ...DEFAULTS, ...d.settings, ...patch } }; store.save(n); return n; }), []);
  const customs = data.customs || [];
  const students = data.students || [];
  const student = students.find((x) => x.id === data.activeStudent) || null;
  const updateData = useCallback((fn) => setData((d) => { const n = fn(d); store.save(n); return n; }), []);
  const allPassages = useMemo(() => [...PASSAGES, ...customs], [customs]);
  const passage = allPassages.find((p) => p.id === settings.passageId) || PASSAGES.find((p) => p.id === 'c7-photo');
  const band = settings.band;
  const tokens = useMemo(() => buildTokens(passage), [passage]);
  const hintLang = passage.lang === 'en' ? settings.hintLang : passage.lang;
  const quizLang = passage.lang !== 'en' ? passage.lang : (settings.quizOwn && settings.hintLang !== 'en' ? settings.hintLang : 'en');

  const [phase, setPhase] = useState('ready');
  const [view, setView] = useState(() => { try { return location.hash === '#read' ? 'read' : 'home'; } catch { return 'home'; } });
  const [autoStart, setAutoStart] = useState(null);
  const [, force] = useReducer((x) => x + 1, 0);
  const S = useRef(null);
  const [hint, setHint] = useState(null);
  const hintRef = useRef(null);
  hintRef.current = hint;
  const [preview, setPreview] = useState(0);
  const [liveErr, setLiveErr] = useState(null);
  const [heard, setHeard] = useState({ final: '', interim: '' });
  const [micState, setMicState] = useState('idle');
  const [micError, setMicError] = useState('');
  // a Bluetooth headset mic is in use (AirPods...): suggest the built-in one
  const [btMic, setBtMic] = useState(false);
  const [btTipHidden, setBtTipHidden] = useState(() => { try { return sessionStorage.getItem('vanitype.btTipHidden') === '1'; } catch { return false; } });
  const checkMic = () => bluetoothMicInUse().then((bt) => { if (bt !== null) setBtMic(bt); });
  // talking (or waiting) but no words come back: too noisy to make them out
  const [cantHear, setCantHear] = useState(false);
  const heardWords = (s) => { s.wordsAt = Date.now(); s.voiceAt = voiceMs(); s.unheardStalls = 0; setCantHear(false); };
  const [result, setResult] = useState(null);
  const [panel, setPanel] = useState(null);
  const [importer, setImporter] = useState(false);
  const [online, setOnline] = useState({});
  const [demoOn, setDemoOn] = useState(!speechSupported || EMBEDDED);
  const [hintPos, setHintPos] = useState(null);
  const [narrow, setNarrow] = useState(() => window.innerWidth < 640);
  const [offline, setOffline] = useState(() => { try { return navigator.onLine === false; } catch { return false; } });
  const levelRef = useRef(0);
  const recRef = useRef(null);
  const demoRef = useRef(null);
  const timerRef = useRef(null);
  const wordRefs = useRef([]);
  const textRef = useRef(null);
  const tabAt = useRef(0);
  const H = useRef({}); // latest handlers, so long-lived callbacks never go stale
  const warmRef = useRef(null); // ?fast: { rec, key, local } a recogniser already listening (muted) before Start

  useMicLevel(levelRef, phase === 'reading' && !S.current?.demo && micState !== 'idle');
  // ?debug: the live reading session, for bug reports and browser tests
  if (DEBUG) window.__vani = S;

  useEffect(() => {
    const v = () => force();
    try { window.speechSynthesis?.addEventListener('voiceschanged', v); } catch { /* ignore */ }
    const r = () => setNarrow(window.innerWidth < 640);
    window.addEventListener('resize', r);
    const net = () => setOffline(navigator.onLine === false);
    window.addEventListener('online', net); window.addEventListener('offline', net);
    return () => { try { window.speechSynthesis?.removeEventListener('voiceschanged', v); } catch { /* ignore */ } window.removeEventListener('resize', r); window.removeEventListener('online', net); window.removeEventListener('offline', net); };
  }, []);

  const lookup = useCallback((n) => {
    const e = passage.lang === 'en' ? DICT[n] : NATIVE_DICT[n];
    if (e) return e;
    const tk = tokens.find((x) => x.norm === n);
    return { syll: tk ? syllabify(clean(tk.display)) : n, online: online[n] };
  }, [passage.lang, tokens, online]);

  // ── session control ────────────────────────────────────────────────────
  const stopWarm = () => { const w = warmRef.current; warmRef.current = null; w?.rec.stop(); };
  const stopAll = (keepMic = false) => {
    recRef.current?.stop(); recRef.current = null;
    stopWarm();
    demoRef.current?.abort(); demoRef.current = null;
    clearInterval(timerRef.current);
    stopSpeaking();
    if (!keepMic) closeMic();
    setMicState('idle');
  };

  // ?fast: one recogniser setup shared by the warm-up and Start. Its callbacks
  // look up the live session, so a recogniser started before Start serves it.
  const warmKey = (lang) => `${lang}|${passage.id}|${settings.strictness}|${settings.engine}`;
  const makeRec = (lang, local) => {
    const rec = new Recognizer({
    lang,
    local: settings.engine !== 'cloud' && local === 'available',
    phrases: biasPhrases(tokens, settings.strictness === 'strict'),
    track: wantTrackInput() ? micTrack : null,
    onFinal: (w, _text, alts) => H.current.onFinal(w, alts),
    onInterim: (w, _text, alts) => H.current.onInterim(w, alts),
    onState: (st) => { const s = S.current; if (!s || s.demo || s.ended) return; setMicState(st === 'idle' ? 'idle' : 'listening'); if (st !== 'idle' && !s.micChecked) { s.micChecked = true; checkMic(); } },
    onError: (code) => { const s = S.current; if (s && !s.demo && !s.ended) setMicError(micErrorMessage(code)); },
    onRestart: (gapMs) => { const s = S.current; if (s && !s.demo && !s.ended && !s.hintMuted) s.al.noteGap(gapMs, Date.now()); },
    });
    // online first, but if the network fails, carry on with the on-device engine
    if (!rec.local && local === 'available') rec.noiseCloud = true;
    return rec;
  };

  const reset = () => {
    stopAll();
    S.current = null;
    setHint(null); setPreview(0); setLiveErr(null); setHeard({ final: '', interim: '' }); setResult(null); setPhase('ready');
  };

  H.current.start = (demo = demoOn) => {
    unlockAudio();
    if (!demo) primeSpeech(); // lets later coach speech play even though it is not triggered by a click
    primeCloud(passage.lang); // the same for the online voice (no voice in this browser for the language)
    setMicError('');
    if (!demo && !speechSupported) { setMicError(micErrorMessage('unsupported')); return; }
    // ?fast: take over the recogniser that is already listening for this passage
    const liveLang = SR_LANG[passage.lang] || 'en-IN';
    let warm = null;
    if (FAST && !demo && warmRef.current?.key === warmKey(liveLang) && warmRef.current.rec.want) { warm = warmRef.current; warmRef.current = null; }
    stopAll(FAST && !demo);
    const now = Date.now();
    const s = { al: new Aligner(tokens, { strictness: settings.strictness, now, quietMisreads: (IOS || FAST) && !demo, steady: FAST && !demo, hearEnd: FAST && !demo }), demo, t0: now, first: null, hintMs: 0, hintAt: null, samples: [], marks: [], lastSample: 0, ended: false, voiceAt: voiceMs(), unheardStalls: 0, cloudTried: false };
    setCantHear(false);
    S.current = s;
    setHint(null); setPreview(0); setHeard({ final: '', interim: '' }); setResult(null);
    setPhase('reading');
    if (demo) {
      const ctrl = new AbortController();
      demoRef.current = ctrl;
      setMicState('listening');
      const audible = settings.demoVoice && canSpeak(passage.lang);
      const student = pickStudentVoice(passage.lang, settings.accent);
      // spoken inside the click, so the browser allows all the demo audio that follows
      const introDone = audible
        ? speak(passage.lang === 'en' ? `Let's read: ${passage.title}.` : passage.title, { lang: passage.lang, accent: settings.accent, rate: 0.95 })
        : Promise.resolve();
      runDemo({
        tokens, stumbles: pickDemoStumbles(passage, tokens), signal: ctrl.signal, introDone,
        voice: { available: audible, speak: (text, o) => speak(text, { lang: passage.lang, voice: student.voice, pitch: student.pitch, rate: o.rate, onWord: o.onWord, onStart: o.onStart }) },
        emitInterim: (w) => H.current.onInterim(w), emitFinal: (w) => H.current.onFinal(w),
        getMode: () => (S.current !== s || s.ended ? 'done' : s.al.mode), getCursor: () => s.al.cursor,
        isHintReady: () => !!hintRef.current?.ready, onLevel: (v) => { levelRef.current = v; },
      });
    } else if (warm) {
      // ?fast: already listening (muted): just start hearing, no set-up wait
      recRef.current = warm.rec;
      s.micChecked = true; checkMic();
      setMicState('listening');
      warm.rec.unmute();
      if (warm.local === 'downloadable' && !ANDROID && !navigator.connection?.saveData) installLocal(liveLang);
    } else {
      // Before listening: is the on-device engine ready for this language (no
      // network round trip), and open the cleaned mic stream the recogniser
      // will listen to. Both are quick once permission is given; either one
      // failing just means cloud recognition / the raw microphone, as before.
      const lang = SR_LANG[passage.lang] || 'en-IN';
      setMicState('starting');
      Promise.all([
        settings.engine !== 'cloud' || FAST ? localStatus(lang) : 'off',
        // a mic prompt left unanswered must not hold up listening forever
        wantMic() ? Promise.race([openMic(), new Promise((res) => setTimeout(() => res(null), 10000))]) : null,
      ]).then(([local]) => {
        if (S.current !== s || s.ended) {
          // stopped while getting ready: release the mic unless a new live session took it
          if (!S.current || S.current.ended || S.current.demo) closeMic();
          return;
        }
        // one-time language-pack download in the background: on-device from the next reading
        if (local === 'downloadable' && !ANDROID && !navigator.connection?.saveData) installLocal(lang);
        const rec = FAST ? makeRec(lang, local) : new Recognizer({
          lang,
          local: local === 'available',
          phrases: biasPhrases(tokens, settings.strictness === 'strict'),
          track: wantTrackInput() ? micTrack : null,
          onFinal: (w, _text, alts) => H.current.onFinal(w, alts),
          onInterim: (w, _text, alts) => H.current.onInterim(w, alts),
          onState: (st) => { setMicState(st === 'idle' ? 'idle' : 'listening'); if (st !== 'idle' && !s.micChecked) { s.micChecked = true; checkMic(); } },
          onError: (code) => setMicError(micErrorMessage(code)),
          // the mic was deaf between sessions (Android: after almost every phrase)
          onRestart: (gapMs) => { if (S.current === s && !s.ended && !s.hintMuted) s.al.noteGap(gapMs, Date.now()); },
        });
        recRef.current = rec;
        rec.start();
      });
    }
    timerRef.current = setInterval(() => H.current.tick(), 250);
  };

  // Match on every result event, interim or final, so the pointer keeps up
  // with the voice. The aligner is cheap and React batches the state updates.
  H.current.onInterim = (words, alts) => {
    const s = S.current;
    if (!s || s.ended) return;
    if (s.hintMuted || (!s.demo && isSpeaking())) {
      // nothing to hear while we talk, but an empty result still means the
      // utterance in progress was dropped: let the engine forget it (PR #1)
      if (!words.length) { s.interimActive = false; s.al.interim([], Date.now()); }
      return;
    }
    const now = Date.now();
    const t0 = performance.now();
    if (words.length) { if (!s.first) s.first = now; s.interimAt = now; heardWords(s); levelRef.current = Math.max(levelRef.current, 0.75); if (DEBUG) sample(s, 'voiceToWords', takeVoiceOnset(), t0); }
    s.interimActive = words.length > 0;
    const r = s.al.interim(words, now, alts);
    setPreview(r.preview);
    setLiveErr(r.error);
    if (settings.showHeard) { const shown = words.join(' '); setHeard((h) => (h.interim === shown ? h : { ...h, interim: shown })); }
    if (r.events.length) { H.current.handle(r.events); force(); } else if (r.committed) force();
    if (DEBUG) sample(s, 'appMs', t0, performance.now());
  };

  H.current.onFinal = (words, alts) => {
    const s = S.current;
    if (!s || s.ended || s.hintMuted || (!s.demo && isSpeaking())) return;
    const now = Date.now();
    const t0 = performance.now();
    if (DEBUG) sample(s, 'voiceToWords', takeVoiceOnset(), t0);
    if (!s.first) s.first = now - words.length * 380;
    if (words.length) heardWords(s);
    s.interimActive = false;
    levelRef.current = 0.9;
    const evs = s.al.final(words, now, alts);
    setPreview(0);
    setLiveErr(null);
    if (settings.showHeard) setHeard((h) => ({ final: `${h.final} ${words.join(' ')}`.trim().split(' ').slice(-12).join(' '), interim: '' }));
    if (DEBUG) { const f = (s.debug ??= {}).finals ??= []; f.push(words.join(' ')); if (f.length > 40) f.shift(); }
    H.current.handle(evs);
    force();
    if (DEBUG) sample(s, 'appMs', t0, performance.now());
  };

  H.current.handle = (evs) => {
    evs.forEach((ev) => {
      if (ev.type === 'stumble') H.current.openHint(ev);
      else if (ev.type === 'recovered') { softChime(settings.sound); H.current.closeHint(); }
      else if (ev.type === 'moved-on' || ev.type === 'skipped') H.current.closeHint();
      else if (ev.type === 'retry') {
        setHint((h) => h && { ...h, attempts: ev.attempts, heard: ev.heard || h.heard });
        if (ev.attempts <= 2) softBuzz(settings.sound);
        if (ev.attempts === 2) H.current.playWord(0.55);
      } else if (ev.type === 'replay') H.current.playWord(0.85);
      else if (ev.type === 'done') H.current.finish('done');
    });
  };

  H.current.openHint = (ev) => {
    const s = S.current;
    const now = Date.now();
    s.hintMuted = true; // ignore leftover words until the coach has said the word
    setLiveErr(null); setPreview(0);
    s.hintAt = now;
    if (ev.reason === 'stalled') s.unheardStalls = (s.unheardStalls || 0) + 1;
    s.marks.push(activeSec(s, now));
    const tok = tokens[ev.index];
    setHint({ ...ev, attempts: 0, ready: false, word: clean(tok.display) });
    softBuzz(settings.sound);
    if (!lookup(tok.norm)?.m && isLatin(tok.norm) && !online[tok.norm]) {
      const w = clean(tok.display).toLowerCase();
      // ?fast: translate the English meaning, not the bare word, which the free
      // translator can get badly wrong ("held" as "sub-branch manager")
      const both = FAST
        ? lookupEnglish(w).then(async (en) => [en, en?.meaning ? await translateWord(en.meaning, hintLang) : null])
        : Promise.all([lookupEnglish(w), translateWord(w, hintLang)]);
      both.then(([en, native]) => {
        if (en || native) setOnline((o) => ({ ...o, [tok.norm]: { meaning: en?.meaning, ipa: en?.ipa, native, auto: true } }));
      });
    }
    H.current.playWord(0.85);
  };

  H.current.playWord = async (rate) => {
    const s = S.current;
    const idx = s?.al.hint?.index;
    if (idx == null) return;
    recRef.current?.mute(); // keep the session alive: restarting makes Chrome ask for the mic again
    s.hintMuted = true;
    setHint((h) => h && { ...h, ready: false });
    await new Promise((r) => setTimeout(r, 160));
    await speak(clean(tokens[idx].display), { lang: passage.lang, accent: settings.accent, rate });
    if (S.current !== s || s.al.mode !== 'hint') { s.hintMuted = false; return; }
    s.hintMuted = false;
    setHint((h) => h && { ...h, ready: true });
    recRef.current?.unmute();
  };

  H.current.speakMeaning = async (text) => {
    recRef.current?.mute();
    await speak(text, { lang: hintLang, rate: 0.95 });
    recRef.current?.unmute();
  };

  H.current.closeHint = () => {
    const s = S.current;
    if (s) s.hintMuted = false;
    if (s?.hintAt) { s.hintMs += Date.now() - s.hintAt; s.hintAt = null; }
    setHint(null);
    stopSpeaking();
    recRef.current?.unmute();
  };

  H.current.skip = () => {
    const s = S.current;
    if (!s || s.al.mode !== 'hint') return;
    s.al.skip(Date.now());
    H.current.closeHint();
    force();
    if (s.al.done) H.current.finish('done');
  };

  H.current.tick = () => {
    const s = S.current;
    if (!s || s.ended) return;
    const now = Date.now();
    // ?fast: the on-device engine keeps hearing words that are clearly not
    // what was read ("religious" for "villages"): switch to the cloud engine,
    // which hears Indian-accented English better, for the rest of the reading.
    if (FAST && !s.demo && !s.cloudTried && recRef.current?.local) {
      const misheard = s.al.log.filter((e) => e.type === 'unclear' || (e.type === 'stumble' && e.heard)).length;
      if (misheard >= 2 && recRef.current.useCloud('cloud-accuracy')) { s.cloudTried = true; s.cloudFrom = voiceMs(); }
    }
    if (s.al.mode === 'read') {
      // ?fast: words still waiting for the online recogniser's final count as live a little longer
      const interimActive = s.interimActive && now - (s.interimAt || 0) < (FAST ? 4000 : 1500);
      let stallMs = settings.stallSec * 1000;
      if (FAST && !s.demo) {
        // The online recogniser sometimes returns nothing for a few seconds while
        // the reader carries on. While the mic hears a voice, never open a
        // "stalled" card, and let the pointer catch up over the unheard words
        // (read, not skipped) as soon as words come back.
        // no "stalled" card at all: on a demo laptop a pause is a pause, and the
        // online recogniser's silences looked like stalls on words read aloud
        stallMs = 0;
        const talking = sinceVoice() < 2000;
        const lastWords = s.wordsAt || s.t0;
        if (talking && s.first && !s.al.gap && now - lastWords > 1500) s.al.noteGap(1, now, { max: 12, end: false, since: lastWords });
      }
      if (!s.demo) {
        // The mic hears a voice, the recogniser returns no words (a noisy bus
        // or classroom): try the cloud engine once, then say so. Never march a
        // "stalled" card over word after word that is being read unheard.
        const unheardVoice = voiceMs() - s.voiceAt;
        if (unheardVoice >= 4000) {
          if (!s.cloudTried) {
            s.cloudTried = true;
            s.cloudFrom = recRef.current?.useCloud() ? voiceMs() : -Infinity; // already on cloud: say so now
          } else if (voiceMs() - Math.max(s.voiceAt, s.cloudFrom) >= 4000 && !cantHear) setCantHear(true);
        }
        if (unheardVoice >= 1500 || s.unheardStalls >= 1) {
          if (s.unheardStalls >= 1 && now - s.al.lastProgress >= stallMs && !cantHear) setCantHear(true);
          stallMs = 0;
        }
      }
      const ev = s.al.tick(now, { stallMs, interimActive });
      if (ev) { H.current.handle([ev]); force(); }
    }
    const a = activeSec(s, now);
    if (s.first && s.al.mode === 'read' && a - s.lastSample >= 1) {
      s.lastSample = a;
      s.samples.push({ t: a, wpm: a > 0 ? (s.al.stats().passed / a) * 60 : 0 });
    }
    if (settings.mode === 'timed' && s.first && a >= 60) H.current.finish('time');
  };

  H.current.finish = (reason) => {
    const s = S.current;
    if (!s || s.ended) return;
    const now = Date.now();
    // ?fast: the pointer reached the end without the last sentence being heard
    // (missed or misheard words carried it there): keep reading, no quiz yet.
    // The finish button still ends the reading on purpose.
    if (reason === 'done' && s.al.reopenEnd(now)) { H.current.closeHint(); force(); return; }
    if (s.hintAt) { s.hintMs += now - s.hintAt; s.hintAt = null; }
    s.ended = true;
    stopAll();
    setHint(null); setPreview(0);
    const st = s.al.stats();
    const secs = Math.max(1, (now - (s.first || s.t0) - s.hintMs) / 1000);
    s.base = { wpm: Math.round((st.passed / secs) * 60), wcpm: calcWcpm(st.correct, secs), accuracy: st.accuracy, stats: st, timeSec: secs, tricky: s.al.trickyWords(), samples: s.samples, marks: s.marks, demo: s.demo, reason };
    const enough = st.reached >= Math.min(st.total, Math.max(8, st.total * 0.7));
    if (enough && !passage.noCheck) setPhase('quiz'); else H.current.complete(null);
    force();
  };

  H.current.complete = (comp) => {
    const s = S.current;
    if (!s?.base) return;
    const r = { ...s.base, comp };
    setResult(r);
    setPhase('results');
    setData((d) => {
      const n = store.recordSession(d, { at: Date.now(), studentId: d.activeStudent || null, passageId: passage.id, lang: passage.lang, hintLang, wpm: r.wpm, wcpm: r.wcpm, accuracy: r.accuracy, comp: comp ? comp.correct / comp.total : null, demo: s.demo, tricky: r.tricky.map((x) => ({ norm: x.norm, word: x.word, outcome: x.outcome })) });
      store.save(n);
      return n;
    });
  };

  // ── navigation ─────────────────────────────────────────────────────────
  const pick = (id, newBand) => { reset(); setImporter(false); setSettings({ passageId: id, ...(newBand ? { band: newBand } : {}) }); };
  const chooseBand = (b) => {
    reset();
    if (b === 'ncert') { setSettings({ band: b, ...(customs[0] ? { passageId: customs[0].id } : {}) }); setImporter(!customs.length); return; }
    const first = PASSAGES.find((p) => p.band === b);
    setImporter(false);
    setSettings({ band: b, passageId: first.id });
  };
  const nextChapter = () => {
    const list = band === 'ncert' ? customs : PASSAGES.filter((p) => p.band === band);
    const i = list.findIndex((p) => p.id === passage.id);
    if (i >= 0 && i + 1 < list.length) return pick(list[i + 1].id);
    const order = BANDS.filter((b) => b.id !== 'ncert').map((b) => b.id);
    const nb = order[(order.indexOf(band) + 1) % order.length] || order[0];
    pick(PASSAGES.find((p) => p.band === nb).id, nb);
  };
  const addCustoms = (parts) => {
    const stamp = Date.now().toString(36);
    const made = parts.map((p, i) => ({ id: `u-${stamp}-${i}`, lang: /[ऀ-ॿ]/.test(p.text) ? 'hi' : 'en', band: 'ncert', grade: 'NCERT', subject: 'Your chapter', topic: 'Imported', custom: true, ...p }));
    setData((d) => { const n = { ...d, customs: [...made, ...(d.customs || [])].slice(0, 80), settings: { ...DEFAULTS, ...d.settings, band: 'ncert', passageId: made[0].id } }; store.save(n); return n; });
    reset(); setImporter(false);
  };
  const removeCustom = (id) => setData((d) => { const n = { ...d, customs: (d.customs || []).filter((p) => p.id !== id) }; store.save(n); return n; });
  const practise = (words) => {
    const uniq = [...new Set(words.map((w) => clean(w)).filter(Boolean))];
    if (!uniq.length) return;
    const lang = passage.lang === 'en' && uniq.every((w) => isLatin(w)) ? 'en' : passage.lang;
    const p = { id: `drill-${Date.now().toString(36)}`, lang, band: 'ncert', grade: 'Drill', subject: 'Tricky words', topic: 'Review', title: 'Tricky words drill', text: `${uniq.join(', ')}.`, custom: true, noCheck: true };
    setData((d) => { const n = { ...d, customs: [p, ...(d.customs || []).filter((c) => !c.id.startsWith('drill-'))], settings: { ...DEFAULTS, ...d.settings, band: 'ncert', passageId: p.id } }; store.save(n); return n; });
    reset(); setImporter(false); setPanel(null);
  };
  const tapIndex = (i) => H.current.tapWord(tokens[i]);
  const tapWord = (tk) => { if (hint) return; recRef.current?.mute(); speak(clean(tk.display), { lang: passage.lang, accent: settings.accent }).then(() => recRef.current?.unmute()); };

  H.current.tapWord = tapWord;
  const goRead = (id, opts = {}) => {
    reset(); setImporter(false);
    const p = id ? allPassages.find((x) => x.id === id) : null;
    if (p) setSettings({ passageId: p.id, band: p.band });
    if (opts.demo) { unlockAudio(); setDemoOn(true); setAutoStart('demo'); }
    setView('read');
  };
  const goImport = () => { reset(); setSettings({ band: 'ncert' }); setImporter(true); setView('read'); };

  // ── keyboard ───────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (view !== 'read' || panel || tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'Tab') { tabAt.current = Date.now(); if (phase !== 'ready') e.preventDefault(); return; }
      if (e.key === 'Enter' && Date.now() - tabAt.current < 1500) { e.preventDefault(); H.current.start(S.current?.demo ?? demoOn); return; }
      if (phase === 'ready' && e.key === ' ' && tag !== 'button' && !(band === 'ncert' && importer)) { e.preventDefault(); H.current.start(); return; }
      if (phase === 'reading') {
        if (e.key === 'Escape') { reset(); return; }
        if (hintRef.current) {
          if (e.key === 'r') H.current.playWord(0.85);
          if (e.key === 'l') H.current.playWord(0.55);
          if (e.key === 's') H.current.skip();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // keep the current word on screen and place the hint card under it
  const cursor = S.current?.al.cursor ?? 0;
  const lineRef = useRef(-1);
  useEffect(() => {
    if (phase !== 'reading') { lineRef.current = -1; return; }
    const el = wordRefs.current[cursor];
    if (!el || el.offsetTop === lineRef.current) return;
    lineRef.current = el.offsetTop;
    const r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > window.innerHeight - 160) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [cursor, phase]);
  useLayoutEffect(() => {
    if (!hint || narrow) { setHintPos(null); return; }
    const place = () => {
      const el = wordRefs.current[hint.index], box = textRef.current;
      if (!el || !box) return;
      const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      const w = Math.min(400, window.innerWidth - 32);
      const left = Math.max(-8, Math.min(r.left - b.left + r.width / 2 - w / 2, b.width - w + 8));
      setHintPos({ left, top: r.bottom - b.top + 14 });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [hint?.index, narrow]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopAll(), []); // eslint-disable-line react-hooks/exhaustive-deps
  // headset connected or taken off mid-reading: check the mic again
  useEffect(() => {
    const md = navigator.mediaDevices;
    if (!md?.addEventListener) return undefined;
    const onChange = () => { const s = S.current; if (s && !s.ended && !s.demo) checkMic(); };
    md.addEventListener('devicechange', onChange);
    return () => md.removeEventListener('devicechange', onChange);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    try { if ((location.hash === '#read') !== (view === 'read')) history.replaceState(null, '', view === 'read' ? '#read' : location.pathname + location.search); } catch { /* sandboxed */ }
    window.scrollTo({ top: 0 });
  }, [view]);
  useEffect(() => {
    const onHash = () => { try { setView(location.hash === '#read' ? 'read' : (location.hash ? view : 'home')); } catch { /* ignore */ } };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [view]);
  // a homepage button asked to start reading (or the demo) once the reader is showing
  useEffect(() => {
    if (!autoStart || view !== 'read' || phase !== 'ready') return;
    const demo = autoStart === 'demo';
    setAutoStart(null);
    H.current.start(demo);
  }, [autoStart, view, phase]);
  // ?fast: warm up while the reader looks at the passage. Only once the mic is
  // already allowed (no prompt appears before Start). Start takes this
  // recogniser over; anything else (another passage, leaving, demo) stops it.
  useEffect(() => {
    if (!FAST || view !== 'read' || phase !== 'ready' || demoOn || !speechSupported || EMBEDDED || autoStart) return undefined;
    let off = false;
    const lang = SR_LANG[passage.lang] || 'en-IN';
    const key = warmKey(lang);
    (async () => {
      let granted = false;
      try { granted = (await navigator.permissions.query({ name: 'microphone' })).state === 'granted'; } catch { /* unknown: wait for Start */ }
      if (!granted || off) return;
      const [local] = await Promise.all([
        settings.engine !== 'cloud' || FAST ? localStatus(lang) : 'off',
        wantMic() ? Promise.race([openMic(), new Promise((res) => setTimeout(() => res(null), 5000))]) : null,
      ]);
      if (off || warmRef.current || recRef.current || S.current) return;
      const rec = makeRec(lang, local);
      rec.mute(); // hears nothing until Start
      rec.start();
      warmRef.current = { rec, key, local };
    })();
    return () => { off = true; if (warmRef.current) { stopWarm(); if (!recRef.current && !S.current) closeMic(); } };
  }, [view, phase, demoOn, autoStart, passage.id, settings.engine, settings.strictness]); // eslint-disable-line react-hooks/exhaustive-deps
  // ?fast: listen again when the tab is back in view or the network returns
  useEffect(() => {
    if (!FAST) return undefined;
    const back = () => {
      const s = S.current;
      if (document.visibilityState !== 'visible' || !s || s.ended || s.demo) return;
      if (recRef.current?.revive()) setMicError('');
    };
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', back);
    return () => { document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back); };
  }, []);
  useEffect(() => () => stopWarm(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = document.querySelector('[data-active-chip]');
    const row = el?.parentElement;
    if (el && row) row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [passage.id, band]);

  // ── render ─────────────────────────────────────────────────────────────
  const al = S.current?.al;
  const reading = phase === 'reading';
  const bandList = band === 'ncert' ? customs : PASSAGES.filter((p) => p.band === band);
  const showImporter = band === 'ncert' && (importer || !customs.length) && phase === 'ready';
  const trickyCount = tokens.filter((t) => t.tricky).length;
  const hintTok = hint ? tokens[hint.index] : null;
  const hintEntry = hintTok ? lookup(hintTok.norm) : null;
  const meaningForVoice = hintEntry ? (passage.lang === 'en' ? (hintEntry.m?.[hintLang] || hintEntry.online?.native) : hintEntry.m?.native) : null;
  const voiceCount = getVoices().length;

  const wordClass = (i, tk) => {
    if (!al || phase === 'ready') return `w-pending${tk.tricky ? ' w-dict' : ''}`;
    if (hint && i === hint.index) return hint.reason === 'stalled' ? 'w-hint w-hint-stall' : 'w-hint';
    if (reading && liveErr === i) return 'w-wrong';
    const st = al.status[i];
    if (st !== 'pending') return `w-${st}`;
    if (reading && i >= al.cursor && i < al.cursor + preview) return 'w-preview';
    if (reading && i === al.cursor + preview) return 'w-current';
    return `w-pending${tk.tricky ? ' w-dict' : ''}`;
  };

  return (
    <div className={`flex min-h-screen flex-col ${reading ? 'focus-mode' : ''}`}>
      {/* header */}
      <header className={`fade-ui sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur-sm ${view === 'home' ? '' : ''}`}>
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-8">
          <button onClick={() => { reset(); setView('home'); }} className="flex items-center gap-3" aria-label="VaniType home">
            <BadgeLogo size={50} />
            <span className="hidden text-[13px] font-extrabold uppercase tracking-[0.28em] text-bright sm:inline">VaniType</span>
          </button>
          {view === 'home' ? (
            <nav className="ml-auto flex items-center gap-1 sm:gap-5">
              <a href="#how" className="hidden px-2 py-2 text-[14px] font-medium text-bright hover:underline sm:inline">How it works</a>
              <a href="#library" className="hidden px-2 py-2 text-[14px] font-medium text-bright hover:underline sm:inline">Library</a>
              <a href="#ncert" className="hidden px-2 py-2 text-[14px] font-medium text-bright hover:underline md:inline">NCERT chapters</a>
              <button onClick={() => goRead()} className="btn btn-main ml-2 min-h-[42px] px-4"><Mic size={15} />Start reading</button>
            </nav>
          ) : (
            <nav className="ml-auto flex items-center gap-1">
              <button className="btn-icon w-auto gap-2 px-3 text-[13px] font-medium" onClick={() => { reset(); setView('home'); }}><ArrowLeft size={17} /><span className="hidden sm:inline">Home</span></button>
              <button className="btn-icon w-auto gap-2 px-3 text-[13px] font-medium" onClick={() => setPanel('class')} aria-label="Class mode: choose who is reading" title="Class mode"><Users size={18} /><span className="max-w-[8rem] truncate">{student ? student.name : 'Class'}</span></button>
              <button className="btn-icon" onClick={() => setPanel('library')} aria-label="Reading library" title="Library"><BookOpen size={19} /></button>
              <button className="btn-icon" onClick={() => setPanel('progress')} aria-label="Your progress" title="Progress"><BarChart3 size={19} /></button>
              <button className="btn-icon" onClick={() => setPanel('settings')} aria-label="Settings" title="Settings"><Settings2 size={19} /></button>
              <button className="btn-icon" onClick={() => setPanel('about')} aria-label="How it works" title="How it works"><Info size={19} /></button>
            </nav>
          )}
        </div>
      </header>

      {view === 'home' && (
        <main className="flex-1">
          <Landing onStart={(id) => goRead(typeof id === 'string' ? id : null)} onDemo={() => goRead('c7-photo', { demo: true })} onImport={goImport} onClass={() => { goRead(); setPanel('class'); }}
            lastSession={[...data.history].reverse().find((h) => !h.demo) || data.history[data.history.length - 1]} />
        </main>
      )}

      {view === 'read' && <>
      {/* config bar */}
      <div className="fade-ui mx-auto mt-4 w-full max-w-6xl px-4 sm:px-8">
        <div className="scroll-x flex items-center gap-1 border-b border-line px-1 py-1">
          {BANDS.map((b) => (
            <button key={b.id} className="pill" aria-pressed={band === b.id} onClick={() => chooseBand(b.id)}>
              {b.id === 'ncert' && <FilePlus2 size={14} />}{b.label}
            </button>
          ))}
          <span className="mx-2 h-5 w-px shrink-0 bg-line" />
          <span className="label shrink-0 pr-1">Hints</span>
          {LANGS.map((l) => (
            <button key={l.id} className="pill font-read" lang={l.id} aria-pressed={hintLang === l.id} disabled={passage.lang !== 'en'}
              title={passage.lang !== 'en' ? 'Hints follow the passage language' : `Hints in ${l.name}`}
              onClick={() => setSettings({ hintLang: l.id })} style={passage.lang !== 'en' && hintLang !== l.id ? { opacity: 0.35 } : undefined}>{l.label}</button>
          ))}
          <span className="mx-2 h-5 w-px shrink-0 bg-line" />
          <button className="pill" aria-pressed={settings.mode === 'full'} onClick={() => setSettings({ mode: 'full' })}>full passage</button>
          <button className="pill" aria-pressed={settings.mode === 'timed'} onClick={() => setSettings({ mode: 'timed' })}>60s</button>
        </div>
        {!showImporter && (
          <div className="scroll-x mt-2 flex items-center gap-1 px-1">
            {bandList.map((p) => (
              <button key={p.id} onClick={() => pick(p.id)} aria-pressed={p.id === passage.id} data-active-chip={p.id === passage.id ? '' : undefined} className="pill font-read" lang={p.lang}>{p.title}</button>
            ))}
            {band === 'ncert' && <button onClick={() => { reset(); setImporter(true); }} className="pill text-ochre"><FilePlus2 size={14} />add chapter</button>}
          </div>
        )}
      </div>

      {(!speechSupported || EMBEDDED || micError || offline || (NO_PERSIST_MIC && !demoOn)) && phase !== 'results' && (
        <div className="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-3 border border-ochre/50 bg-ochre/5 px-4 py-2.5 text-[13px] text-text">
            <AlertTriangle size={16} className="shrink-0 text-ochre" />
            <span className="min-w-0 flex-1">
              {micError || (!speechSupported ? micErrorMessage('unsupported') : EMBEDDED ? 'You are viewing an embedded preview, which blocks the microphone. Demo Mode is on. Open the deployed site for live voice reading.' : offline ? 'You are offline. The library, Demo Mode, hints, class records and progress all still work. Live listening needs a connection on most phones, so turn on Demo Mode or reconnect.' : 'You opened VaniType straight from a file, so Chrome cannot remember the microphone permission and may ask again during a session. For smooth reading, put it online: drag the file onto app.netlify.com/drop (about a minute) and open that https link.')}
            </span>
            {!demoOn && <button onClick={() => setDemoOn(true)} className="pill text-amber"><Wand2 size={14} />turn on demo mode</button>}
          </div>
        </div>
      )}

      {cantHear && phase === 'reading' && !demoOn && (
        <div className="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-8" role="status" aria-label="Cannot hear the words">
          <div className="flex items-start gap-3 border border-ochre/50 bg-ochre/5 px-4 py-2.5 text-[13px] text-text">
            <Mic size={16} className="mt-0.5 shrink-0 text-ochre" />
            <span className="min-w-0 flex-1">
              I can't make out the words right now. If it is noisy here, sit closer to the microphone or move somewhere quieter. Your place is kept: carry on reading.
            </span>
          </div>
        </div>
      )}

      {btMic && !btTipHidden && !demoOn && phase !== 'results' && (
        <div className="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-8" role="status" aria-label="Microphone tip">
          <div className="flex items-start gap-3 border border-line bg-panel px-4 py-2.5 text-[13px] text-text">
            <Headphones size={16} className="mt-0.5 shrink-0 text-ochre" />
            <span className="min-w-0 flex-1">
              You are using a Bluetooth headset microphone (like AirPods). Headsets send your voice at phone-call quality, so words get misheard.
              For better results, use the built-in microphone: on a laptop, choose it under Sound settings, Input; on a phone, read without the headset.
            </span>
            <button onClick={() => { setBtTipHidden(true); try { sessionStorage.setItem('vanitype.btTipHidden', '1'); } catch { /* ignore */ } }} className="btn-icon shrink-0" aria-label="Dismiss microphone tip"><X size={16} /></button>
          </div>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-10 pt-8 sm:px-8 sm:pt-12">
        {showImporter && <NcertImporter customs={customs} current={passage.id} onAdd={addCustoms} onPick={(id) => pick(id)} onRemove={removeCustom} />}

        {!showImporter && (phase === 'ready' || phase === 'reading') && (
          <section className="relative mx-auto mt-4 w-full max-w-5xl border border-bright bg-[#F1ECE4]/60 px-5 pb-8 pt-12 sm:px-10" aria-label="Reading passage">
            <span className="tag absolute -top-[17px] left-5 max-w-[calc(100%-40px)] truncate sm:left-10" lang={passage.lang}>{passage.grade} — {passage.subject}{passage.custom ? '' : ` — ${passage.topic}`}</span>
            <div className="mb-6 flex min-h-[30px] flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
              {reading ? <LiveStats sessionRef={S} phase={phase} mode={settings.mode} /> : (
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h1 className="display text-[clamp(22px,2.6vw,32px)] leading-[1]" lang={passage.lang}>{passage.title}</h1>
                  <span className="caps text-[10px]">{wordCount(passage.text)} words · {trickyCount} tricky{passage.custom ? ' · your text' : ''}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Waveform levelRef={levelRef} active={reading && micState !== 'idle'} />
                <span className="caps text-[10px]">{reading ? (S.current?.demo ? 'simulated student' : micState === 'idle' ? 'mic off' : `listening · ${passage.lang === 'en' ? 'Indian English' : langName(passage.lang)}`) : passage.lang === 'en' ? `hints in ${langName(hintLang)}` : `reading in ${langName(passage.lang)}`}</span>
              </div>
            </div>

            <div ref={textRef} className="relative">
              <Passage tokens={tokens} lang={passage.lang} classes={tokens.map((tk, i) => wordClass(i, tk))} wordRefs={wordRefs} onTap={tapIndex} />
              {hint && hintTok && (
                <HintCard word={hint.word} entry={hintEntry} online={hintEntry?.online} passageLang={passage.lang} hintLang={hintLang} hint={hint}
                  onReplay={() => H.current.playWord(0.85)} onSlow={() => H.current.playWord(0.55)} onSkip={() => H.current.skip()}
                  canSpeakMeaning={!!meaningForVoice && hintLang !== 'en' && canSpeak(hintLang)} onSpeakMeaning={() => H.current.speakMeaning(meaningForVoice)}
                  sheet={narrow} style={!narrow && hintPos ? { left: hintPos.left, top: hintPos.top } : undefined} />
              )}
            </div>

            {settings.showHeard && reading && (
              <p className="mt-6 min-h-[22px] truncate border-t border-line pt-3 text-[13px] text-sub" aria-live="off">
                <span className="text-dim">heard ›</span> {heard.final} <span className="text-dim">{heard.interim}</span>
              </p>
            )}

            <div className="fade-ui mt-8 flex flex-wrap items-center justify-center gap-3">
              {!reading ? (
                <>
                  <button onClick={() => H.current.start()} className="group relative flex h-16 w-16 items-center justify-center rounded-full bg-bright text-ink shadow-[0_0_0_8px_rgba(26,21,17,.07)] transition-transform hover:scale-105" aria-label={demoOn ? 'Start demo reading' : 'Start reading aloud'}>
                    {demoOn ? <Wand2 size={26} /> : <Mic size={26} />}
                  </button>
                  <div className="text-left">
                    <div className="text-[16px] font-semibold text-bright">{demoOn ? 'Hear a simulated student read' : 'Tap the mic and read aloud'}</div>
                    <div className="text-[12px] text-sub">or press <span className="kbd">space</span> · tap any word to hear it</div>
                  </div>
                </>
              ) : (
                <>
                  <button onClick={() => H.current.finish('stopped')} className="btn btn-ghost"><Square size={15} />finish</button>
                  <button onClick={() => H.current.start(S.current?.demo)} className="btn btn-ghost"><RotateCcw size={15} />restart</button>
                  <span className="flex items-center gap-3 text-[12px] text-dim"><span className="w-live-key">hearing</span><span className="text-bright">read</span><span className="w-wrong-key">check this</span><span className="text-emerald">learned</span></span>
                  <span className="hidden text-[12px] text-sub sm:inline"><span className="kbd">esc</span> stop · <span className="kbd">tab</span>+<span className="kbd">enter</span> restart{hint ? <> · <span className="kbd">r</span> replay · <span className="kbd">l</span> slow · <span className="kbd">s</span> skip</> : null}</span>
                </>
              )}
            </div>
          </section>
        )}

        {phase === 'quiz' && (
          <Quiz key={`${passage.id}-${S.current?.t0}`} passage={passage} quizLang={quizLang} demo={!!S.current?.demo} sound={settings.sound} demoVoice={settings.demoVoice} onDone={(c) => H.current.complete(c)} />
        )}

        {phase === 'results' && result && (
          <Results result={result} passage={passage} tokens={tokens} status={S.current?.al.status || []} hintLang={hintLang} lookup={lookup}
            onSpeak={(w) => speak(w, { lang: passage.lang, accent: settings.accent })}
            onRetry={() => H.current.start(S.current?.demo ?? demoOn)} onNext={nextChapter} onPractice={() => practise(result.tricky.map((x) => x.word))} student={student} />
        )}
      </main>

      </>}

      <footer className="fade-ui mx-auto mt-10 flex w-full max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-4 py-6 text-[12px] text-dim sm:px-8">
        <label className="flex cursor-pointer items-center gap-2 hover:text-text">
          <input type="checkbox" className="peer sr-only" checked={demoOn} onChange={(e) => { setDemoOn(e.target.checked); if (reading) reset(); }} />
          <span className="relative h-4 w-7 rounded-full border border-bright bg-transparent transition-colors peer-checked:bg-bright after:absolute after:left-[2px] after:top-[2px] after:h-2.5 after:w-2.5 after:rounded-full after:bg-bright after:transition-transform peer-checked:after:translate-x-3 peer-checked:after:bg-ink" />
          <span className="flex items-center gap-1"><Sparkles size={13} />demo mode (auto-read)</span>
        </label>
        <button className="hover:text-bright" onClick={() => setPanel('about')}>how it works</button>
        <a className="hover:text-text" href="https://ncert.nic.in/textbook.php" target="_blank" rel="noreferrer">NCERT e-textbooks</a>
        <span className="ml-auto">{speechSupported ? 'voice: web speech api' : 'voice: not supported in this browser'} · {voiceCount} tts voices · no login, no tracking · progress stays on this device</span>
      </footer>

      {panel === 'library' && <LibraryPanel current={passage.id} onPick={(id) => { const p = PASSAGES.find((x) => x.id === id); pick(id, p?.band); }} onClose={() => setPanel(null)} />}
      {panel === 'settings' && <SettingsPanel settings={settings} set={setSettings} onClose={() => setPanel(null)} voicesInfo={`${voiceCount} total · Indian English ${getVoices().some((v) => /en[-_]IN/i.test(v.lang)) ? 'yes' : 'no'} · ${VOICE_LANGS.map(([l, name]) => `${name} ${hasVoiceFor(l) ? 'yes' : cloudVoiceFor(l) ? 'online' : 'no'}`).join(' · ')}`}
        onReset={() => setData((d) => { const n = { ...d, history: [], words: {}, days: [] }; store.save(n); return n; })} />}
      {panel === 'progress' && <ProgressPanel data={student ? { ...data, history: data.history.filter((h) => h.studentId === student.id) } : data} onClose={() => setPanel(null)} onPracticeWords={practise} />}
      {panel === 'class' && <ClassPanel data={data} onClose={() => setPanel(null)}
        onAdd={(name, grade) => updateData((d) => addStudent(d, name, grade))}
        onRemove={(id) => updateData((d) => removeStudent(d, id))}
        onSelect={(id) => updateData((d) => ({ ...d, activeStudent: id }))} />}
      {panel === 'about' && <AboutPanel onClose={() => setPanel(null)} />}
      {DEBUG && view === 'read' && <DebugHud recRef={recRef} sessionRef={S} lang={SR_LANG[passage.lang] || 'en-IN'} />}
    </div>
  );
}
