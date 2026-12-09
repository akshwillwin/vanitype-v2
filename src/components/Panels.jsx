import { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileUp, Loader2, Trash2, X } from 'lucide-react';
import { BANDS, NCERT_LINKS, PASSAGES } from '../data/passages.js';
import { chunkPassages, pdfToText } from '../lib/pdf.js';
import { streak } from '../lib/store.js';
import { wordCount } from '../lib/text.js';


export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1a1511]/45 p-3 pt-[6vh] backdrop-blur-[2px] sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} animate-rise border border-bright bg-ink p-5 outline-none sm:p-7`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="display text-[24px]">{title}</h2>
          <button onClick={onClose} className="btn-icon" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function LibraryPanel({ current, onPick, onClose }) {
  return (
    <Modal title="Reading library" onClose={onClose} wide>
      <p className="mb-5 text-[13px] text-dim">Original passages written for NCERT topics, Class 2 to 10, plus passages in Hindi, Kannada, Tamil and Bengali. For the exact text of a textbook chapter, use <b className="text-text">NCERT chapter</b> mode.</p>
      {BANDS.filter((b) => b.id !== 'ncert').map((b) => (
        <div key={b.id} className="mb-5">
          <h3 className="label mb-2">{b.label}</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {PASSAGES.filter((p) => p.band === b.id).map((p) => (
              <button key={p.id} onClick={() => { onPick(p.id); onClose(); }}
                className={`flex flex-col items-start border px-4 py-3 text-left transition-colors ${p.id === current ? 'border-bright bg-[#F1ECE4]' : 'border-line bg-panel hover:border-bright'}`}>
                <span className="font-read text-[16px] text-bright" lang={p.lang}>{p.title}</span>
                <span className="mt-1 text-[12px] text-sub">{p.grade} · {p.subject} · {p.topic} · {wordCount(p.text)} words</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </Modal>
  );
}

export function NcertImporter({ customs, onAdd, onPick, onRemove, current }) {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState('');
  const fileRef = useRef(null);

  const makeParts = (raw, base) => {
    const parts = chunkPassages(raw);
    if (!parts.length) { setErr('I could not find readable paragraphs in that. Try pasting the text instead.'); return; }
    setErr('');
    onAdd(parts.map((p, i) => ({ title: `${base || 'NCERT chapter'} · part ${i + 1}`, text: p })));
    setText('');
  };

  const onFile = async (file) => {
    if (!file) return;
    setErr('');
    const base = title || file.name.replace(/\.(pdf|txt)$/i, '');
    try {
      if (/\.txt$/i.test(file.name) || file.type === 'text/plain') { makeParts(await file.text(), base); return; }
      setBusy(0);
      const raw = await pdfToText(file, (p) => setBusy(p));
      setBusy(null);
      makeParts(raw, base);
    } catch (e) {
      setBusy(null);
      setErr(String(e?.message).includes('pdf-unavailable')
        ? 'The PDF reader could not load (no internet, or this preview blocks it). Copy the text from the PDF and paste it below instead.'
        : 'That PDF could not be read. Some scanned or Hindi-font PDFs do not contain selectable text. Paste the text instead.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl animate-rise">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <h2 className="font-read text-[clamp(24px,3vw,34px)] leading-tight text-bright">Read any NCERT chapter aloud</h2>
          <p className="mt-3 font-read text-[15px] leading-relaxed text-dim">NCERT textbooks are free to read online. Download a chapter PDF, drop it here, and VaniType cuts it into short passages you can read aloud, with hints and a spoken retell check. Everything stays in your browser.</p>
          <ol className="mt-5 space-y-3 text-[14px] text-text">
            <li className="flex gap-3"><span className="kbd h-6">1</span><span>Open the official e-textbooks and download a chapter (English or your language).
              <span className="mt-1 flex flex-wrap gap-3">{NCERT_LINKS.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-amber hover:underline">{l.label}<ExternalLink size={12} /></a>)}</span>
              <span className="mt-1 block font-mono text-[11px] text-sub">ncert.nic.in/textbook.php</span></span></li>
            <li className="flex gap-3"><span className="kbd h-6">2</span><span>Drop the PDF below, or paste a paragraph.</span></li>
            <li className="flex gap-3"><span className="kbd h-6">3</span><span>Pick a part and press the mic.</span></li>
          </ol>
        </div>
        <div className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name it, e.g. Class 8 Science · Chapter 2" className="h-11 w-full rounded-lg border border-line bg-panel px-3 text-[16px] text-text placeholder:text-sub focus:border-bright focus:outline-none" />
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }}
            className="flex min-h-[110px] cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line bg-panel px-4 text-center hover:border-bright">
            {busy !== null ? <><Loader2 className="animate-spin text-amber" size={22} /><span className="text-[13px] text-dim">Reading PDF… {Math.round(busy * 100)}%</span></>
              : <><FileUp className="text-amber" size={22} /><span className="text-[14px] text-text">Drop a chapter PDF or tap to choose</span><span className="text-[12px] text-sub">.pdf or .txt · first 40 pages</span></>}
            <input ref={fileRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="…or paste text from your textbook here"
            className="w-full border border-line bg-panel p-3 font-read text-[16px] text-text placeholder:text-sub focus:border-bright focus:outline-none" />
          <button disabled={wordCount(text) < 8} onClick={() => makeParts(text, title || 'My passage')} className="btn btn-main w-full disabled:opacity-40">Make reading passages</button>
          {err && <p className="text-[13px] text-coral">{err}</p>}
        </div>
      </div>

      {customs.length > 0 && (
        <div className="mt-8">
          <h3 className="label mb-2">Your passages</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {customs.map((p) => (
              <div key={p.id} className={`group flex items-start gap-2 border px-4 py-3 ${p.id === current ? 'border-bright bg-[#F1ECE4]' : 'border-line bg-panel'}`}>
                <button onClick={() => onPick(p.id)} className="min-w-0 flex-1 text-left">
                  <span className="block font-read text-[15px] text-bright">{p.title}</span>
                  <span className="mt-1 line-clamp-2 block font-read text-[13px] text-sub">{p.text.slice(0, 140)}…</span>
                </button>
                <button onClick={() => onRemove(p.id)} className="btn-icon h-8 w-8 opacity-60 group-hover:opacity-100" aria-label={`Remove ${p.title}`}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Seg({ value, options, onChange, label }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-3">
      <span className="text-[14px] text-text">{label}</span>
      <div className="flex flex-wrap gap-1 rounded-lg bg-panel p-1">
        {options.map(([v, l]) => (
          <button key={String(v)} aria-pressed={value === v} onClick={() => onChange(v)} className={`px-3 py-1.5 text-[13px] ${value === v ? 'bg-panel2 text-amber' : 'text-sub hover:text-text'}`}>{l}</button>
        ))}
      </div>
    </div>
  );
}

export function SettingsPanel({ settings, set, onClose, onReset, voicesInfo }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <Modal title="Settings" onClose={onClose}>
      <Seg label="Pronunciation voice" value={settings.accent} onChange={(v) => set({ accent: v })} options={[['indian', 'Indian English'], ['neutral', 'US / UK English']]} />
      <Seg label="Accent tolerance" value={settings.strictness} onChange={(v) => set({ strictness: v })} options={[['lenient', 'Lenient'], ['standard', 'Standard'], ['strict', 'Strict']]} />
      <Seg label="Comprehension check language" value={settings.quizOwn} onChange={(v) => set({ quizOwn: v })} options={[[true, 'My language'], [false, 'English']]} />
      <Seg label="Help after a pause of" value={settings.stallSec} onChange={(v) => set({ stallSec: v })} options={[[4, '4s'], [6.5, '6s'], [9, '9s'], [0, 'never']]} />
      <Seg label="Demo Mode student reads aloud" value={settings.demoVoice} onChange={(v) => set({ demoVoice: v })} options={[[true, 'On'], [false, 'Silent']]} />
      <Seg label="Soft buzz and chime" value={settings.sound} onChange={(v) => set({ sound: v })} options={[[true, 'On'], [false, 'Off']]} />
      <Seg label="Show what the mic heard" value={settings.showHeard} onChange={(v) => set({ showHeard: v })} options={[[true, 'On'], [false, 'Off']]} />
      <Seg label="Speech recognition" value={settings.engine} onChange={(v) => set({ engine: v })} options={[['auto', 'On this device when ready (faster)'], ['cloud', 'Always online']]} />
      <p className="mt-1 text-[12px] text-sub">On this device: no network delay and works offline, after a one-time language download in Chrome (English and Hindi today). Until it is ready, VaniType uses online recognition.</p>
      <p className="mt-4 text-[12px] text-sub">Voices on this device: {voicesInfo}</p>
      <div className="mt-5 flex items-center gap-3">
        {!confirm ? <button onClick={() => setConfirm(true)} className="btn btn-ghost text-coral">Reset my progress</button>
          : <><span className="text-[13px] text-text">Delete all sessions and the word bank?</span><button onClick={() => { onReset(); setConfirm(false); }} className="btn btn-ghost text-coral">Yes, reset</button><button onClick={() => setConfirm(false)} className="btn btn-ghost">Cancel</button></>}
      </div>
    </Modal>
  );
}

function Spark({ values }) {
  if (values.length < 2) return <span className="text-[12px] text-sub">read a few passages to see your trend</span>;
  const W = 260, H = 48, max = Math.max(...values) * 1.1, min = Math.min(...values) * 0.9;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - ((v - min) / (max - min || 1)) * H}`).join(' ');
  return <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-12"><polyline points={pts} fill="none" stroke="#1A1511" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
}

export function ProgressPanel({ data, onClose, onPracticeWords }) {
  const h = data.history.filter((s) => !s.demo);
  const all = data.history;
  const src = h.length ? h : all;
  const avg = (k) => (src.length ? Math.round(src.slice(-10).reduce((a, s) => a + (s[k] || 0), 0) / Math.min(10, src.length)) : 0);
  const words = Object.entries(data.words).map(([k, v]) => ({ k, ...v })).sort((a, b) => b.seen - a.seen);
  const toReview = words.filter((w) => w.mastered < w.seen);
  return (
    <Modal title="Your progress" onClose={onClose} wide>
      {!h.length && all.length > 0 && <p className="mb-3 text-[12px] text-sub">Showing Demo Mode sessions. Real readings replace these.</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[['sessions', src.length], ['avg wpm', avg('wpm')], ['avg acc', `${avg('accuracy')}%`], ['best wpm', Math.max(0, ...src.map((s) => s.wpm))], ['day streak', streak(data.days)]].map(([k, v]) => (
          <div key={k} className="card p-3"><div className="label">{k}</div><div className="font-mono text-[26px] text-amber">{v}</div></div>
        ))}
      </div>
      <div className="card mt-4 p-4"><div className="label mb-2">wpm, last 20 sessions</div><Spark values={src.slice(-20).map((s) => s.wpm)} /></div>
      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="label">word bank · {words.filter((w) => w.mastered).length} learned · {toReview.length} to review</h3>
          {toReview.length > 0 && <button onClick={() => onPracticeWords(toReview.slice(0, 12).map((w) => w.word))} className="pill text-amber">practise these</button>}
        </div>
        {words.length === 0 ? <p className="text-[13px] text-sub">Words you stumble on are collected here for review.</p> : (
          <div className="flex flex-wrap gap-2">
            {words.slice(0, 60).map((w) => (
              <span key={w.k} className={`px-2 py-1 font-read text-[14px] ${w.mastered >= w.seen ? 'bg-emerald/10 text-emerald' : 'bg-ochre/10 text-ochre'}`} lang={w.lang}>{w.word}<span className="ml-1 font-mono text-[10px] opacity-70">{w.mastered}/{w.seen}</span></span>
            ))}
          </div>
        )}
      </div>
      <p className="mt-5 text-[12px] text-sub">Progress is saved only in this browser. No account, no server.</p>
    </Modal>
  );
}

export function AboutPanel({ onClose }) {
  const Item = ({ h, children }) => (<div className="border-t border-line py-4"><h3 className="font-read text-[16px] text-bright">{h}</h3><div className="mt-1.5 space-y-2 font-read text-[14px] leading-relaxed text-dim">{children}</div></div>);
  return (
    <Modal title="How VaniType works" onClose={onClose} wide>
      <p className="font-read text-[15px] leading-relaxed text-text">Many Indian students can read English silently well enough to pass written exams but freeze when they read aloud. A teacher with fifty students has no time to hear each one read. VaniType is a private reading coach that listens, gently helps with each word in the student’s own language, and checks understanding by voice.</p>
      <Item h="1 · It listens">
        <p>The browser’s speech recogniser (Web Speech API, Indian English <code className="text-text">en-IN</code>, or <code className="text-text">hi-IN</code>, <code className="text-text">kn-IN</code>, <code className="text-text">ta-IN</code>, <code className="text-text">bn-IN</code> for mother-tongue passages) streams words as you read. No app to install, and it works on an ordinary Android phone in Chrome.</p>
      </Item>
      <Item h="2 · It lines up every word">
        <p>An alignment engine matches what it hears to the passage in order. It tolerates the recogniser splitting long words (“photo synthesis”), digits (“2” for “two”), dropped articles, re-reading and common Indian-English sound swaps (v/w, th/t, z/j). It judges whether a word was <i>understood as that word</i>, not whether it sounded foreign. VaniType is not here to erase accents.</p>
      </Item>
      <Item h="3 · It helps at the right moment">
        <p>A stumble is a wrong attempt at a hard word, a pause after a wrong word, or a long stall. Then a soft 180 Hz pulse (and a light vibration on phones) plays, a card shows the syllables, the stressed part, a “sounds like” spelling in your script and the meaning in Hindi, Kannada, Tamil or Bengali, and the word is spoken once. Say it back, or say “skip” or “repeat”.</p>
      </Item>
      <Item h="4 · It checks understanding by voice">
        <p>Two questions after each passage, asked aloud and answered aloud in your own language (or tap). Your own NCERT chapters get questions made from their text (fill the gap, with wrong options taken from the same chapter), then a spoken one-sentence retell scored on key ideas.</p>
      </Item>
      <Item h="5 · It measures what India measures">
        <p>Every reading gives words correct per minute (WCPM), placed on the NIPUN Bharat goals (Class 2: 45-60, Class 3: 60+) and the FLS 2022 Grade 3 minimum (35). In class mode, students share one phone and the teacher gets a report with trends and words to practise, as a CSV file or a WhatsApp message. Installed from the browser, VaniType opens offline.</p>
      </Item>
      <Item h="Privacy and honest limits">
        <p>No login. Progress stays in this browser. VaniType never records or stores audio, but Chrome and Edge send speech to their own recognition service, so voice reading needs internet. Browser recognition is word-level: it can miss a subtle mispronunciation if the word is still recognisable, and it sometimes mishears a correct word. Accent tolerance is adjustable in Settings. Phoneme-level scoring is the next step on the roadmap.</p>
      </Item>
      <Item h="Roadmap">
        <p>Phoneme-level pronunciation scoring · all 22 scheduled languages · syncing class reports across a school’s devices · offline on-device speech · state-board textbook packs.</p>
      </Item>
    </Modal>
  );
}


