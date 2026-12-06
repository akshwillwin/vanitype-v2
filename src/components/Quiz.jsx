import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Mic, MicOff, Volume2, X } from 'lucide-react';
import { Recognizer, speechSupported } from '../lib/recognizer.js';
import { hasVoiceFor, pickStudentVoice, softBuzz, softChime, speak, stopSpeaking } from '../lib/audio.js';
import { matchAnswer } from '../lib/quizmatch.js';
import { SR_LANG, langName, t } from '../lib/i18n.js';
import { similarity, spokenWords } from '../lib/text.js';
import { generateQuiz, keyTerms } from '../lib/qgen.js';
import Waveform from './Waveform.jsx';

const LETTERS = ['A', 'B', 'C', 'D'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Demo Mode: the simulated student says the answer aloud while the words
// appear, like a live transcript.
async function studentSays(text, lang, onWords, isCancelled, audible) {
  const words = text.split(/\s+/);
  let shown = 0;
  const show = (k) => { if (k > shown && !isCancelled()) { shown = k; onWords(words.slice(0, k).join(' ')); } };
  if (audible && hasVoiceFor(lang)) {
    const sv = pickStudentVoice(lang);
    const t0 = Date.now();
    const per = Math.max(260, (text.length * 70) / words.length);
    const timer = setInterval(() => show(1 + Math.floor((Date.now() - t0) / per)), 60);
    await speak(text, { lang, voice: sv.voice, pitch: sv.pitch, rate: 0.95 });
    clearInterval(timer);
  } else {
    for (let k = 1; k <= words.length && !isCancelled(); k++) { show(k); await sleep(260); }
  }
  show(words.length);
}

function useListener({ lang, enabled, onFinal, levelRef }) {
  const [state, setState] = useState('idle');
  const [interim, setInterim] = useState('');
  const recRef = useRef(null);
  const cb = useRef(onFinal);
  cb.current = onFinal;
  // One session for the whole check: muted while a question is read out, so
  // Chrome does not ask for the microphone again for every question.
  const start = () => {
    if (!speechSupported || !enabled) return;
    if (recRef.current?.want) { recRef.current.unmute(); setState('listening'); return; }
    const r = new Recognizer({
      lang, continuous: true,
      onFinal: (_w, text, alts) => cb.current(text, (alts || []).map((a) => a.text)),
      onInterim: (_w, text) => { setInterim(text); if (text) levelRef.current = 0.8; },
      onState: (s) => setState(s === 'idle' || recRef.current?.muted ? 'idle' : 'listening'),
      onError: (code) => setState(code === 'language-not-supported' ? 'unsupported' : 'error'),
    });
    recRef.current = r;
    r.start();
  };
  const stop = () => { recRef.current?.mute(); setInterim(''); setState('idle'); };
  useEffect(() => () => recRef.current?.stop(), []);
  return { state, interim, start, stop };
}

export default function Quiz({ passage, quizLang, demo, sound, demoVoice = true, onDone }) {
  // Your own chapter: questions made from its text first, then the retell.
  const made = useMemo(() => (passage.quiz?.length ? null : generateQuiz(passage.text, passage.lang)), [passage]);
  const [stage, setStage] = useState(made?.length ? 'made' : 'retell');
  const first = useRef(null);
  if (passage.quiz?.length) return <Questions passage={passage} lang={quizLang} demo={demo} sound={sound} demoVoice={demoVoice} onDone={onDone} />;
  if (stage === 'made') {
    return <Questions passage={{ ...passage, quiz: made }} lang={passage.lang} demo={demo} sound={sound} demoVoice={demoVoice}
      onDone={(c) => { first.current = c; setStage('retell'); }} />;
  }
  const both = (c) => {
    const a = first.current;
    if (!a && !c) return onDone(null);
    onDone({ correct: (a?.correct || 0) + (c?.correct || 0), total: (a?.total || 0) + (c?.total || 0), retell: !!c, made: a?.total || 0, hits: c?.hits || [] });
  };
  return <Retell key="retell" passage={passage} lang={passage.lang === 'en' ? 'en' : passage.lang} demo={demo} sound={sound} demoVoice={demoVoice} onDone={both} />;
}

function Questions({ passage, lang, demo, sound, demoVoice, onDone }) {
  const quiz = passage.quiz;
  const [qi, setQi] = useState(0);
  const [picked, setPicked] = useState(null);
  const [heard, setHeard] = useState('');
  const [note, setNote] = useState('');
  const answers = useRef([]);
  const levelRef = useRef(0);
  const q = quiz[qi];
  const qLang = q.q[lang] ? lang : 'en';
  const lockRef = useRef(false);

  const choose = (i, via) => {
    if (lockRef.current) return;
    lockRef.current = true;
    listener.stop();
    stopSpeaking();
    setPicked(i);
    const ok = i === q.answer;
    answers.current[qi] = { picked: i, ok, via };
    if (ok) softChime(sound); else softBuzz(sound);
    setTimeout(() => {
      if (qi + 1 < quiz.length) setQi(qi + 1);
      else onDone({ correct: answers.current.filter((a) => a?.ok).length, total: quiz.length, answers: answers.current, lang: qLang });
    }, ok ? 1900 : 3200);
  };

  const onFinal = (text, altTexts = []) => {
    if (lockRef.current) return;
    setHeard((h) => `${h} ${text}`.trim());
    // try every alternative the recogniser offered, best first
    let m = null;
    for (const t of altTexts.length ? altTexts : [text]) {
      const x = matchAnswer(t, q, qLang);
      if (x?.confident) { m = x; break; }
      m = m || x;
    }
    if (m?.confident) choose(m.index, 'voice');
    else setNote('I didn’t catch an option. Say it again, or tap one.');
  };
  const listener = useListener({ lang: SR_LANG[qLang], enabled: !demo, onFinal, levelRef });

  useEffect(() => {
    let cancelled = false;
    lockRef.current = false;
    setPicked(null); setHeard(''); setNote('');
    (async () => {
      await sleep(350);
      if (hasVoiceFor(qLang)) await speak(q.q[qLang], { lang: qLang, rate: 0.95 });
      if (cancelled) return;
      if (demo) {
        await sleep(600);
        const ans = q.options[q.answer][qLang] || q.options[q.answer].en;
        await studentSays(ans, qLang, (txt) => { setHeard(txt); levelRef.current = 0.85; }, () => cancelled, demoVoice);
        if (cancelled) return;
        await sleep(350);
        const m = matchAnswer(ans, q, qLang);
        choose(m?.confident ? m.index : q.answer, 'voice');
      } else listener.start();
    })();
    return () => { cancelled = true; listener.stop(); stopSpeaking(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qi]);

  const listening = demo ? picked === null : listener.state === 'listening';
  const live = demo ? heard : `${heard} ${listener.interim}`.trim();

  return (
    <section className="mx-auto w-full max-w-3xl animate-rise" aria-labelledby="quiz-title">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h2 id="quiz-title" className="tag" lang={qLang}>{t(qLang, 'quiz')}</h2>
          <p className="label mt-3">question {qi + 1} of {quiz.length} · answer in {langName(qLang)}{qLang !== 'en' ? ' or English' : ''}{q.gen ? ' · made from your text' : ''}</p>
        </div>
        <button onClick={() => { listener.stop(); stopSpeaking(); onDone(null); }} className="pill">skip check</button>
      </div>

      <div className="flex items-start gap-3">
        <p className="font-read text-[clamp(24px,3.2vw,36px)] font-medium leading-snug text-bright" lang={qLang}>{q.q[qLang]}</p>
        {hasVoiceFor(qLang) && <button onClick={() => speak(q.q[qLang], { lang: qLang, rate: 0.95 })} className="btn-icon shrink-0" aria-label="Read the question aloud"><Volume2 size={18} /></button>}
      </div>
      {qLang !== 'en' && q.q.en && <p className="mt-2 font-read text-[15px] text-sub">{q.q.en}</p>}

      <div className="mt-6 grid gap-2.5">
        {q.options.map((o, i) => {
          const state = picked === null ? 'idle' : i === q.answer ? 'right' : i === picked ? 'wrong' : 'dim';
          return (
            <button key={i} disabled={picked !== null} onClick={() => choose(i, 'tap')}
              className={`flex min-h-[56px] items-center gap-4 border px-4 py-3 text-left transition-colors ${
                state === 'right' ? 'border-emerald/60 bg-emerald/10' : state === 'wrong' ? 'border-coral/60 bg-coral/10' : state === 'dim' ? 'border-line opacity-50' : 'border-line bg-[#F1ECE4]/70 hover:border-bright'}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center border font-mono text-sm font-bold ${state === 'right' ? 'border-emerald bg-emerald text-ink' : state === 'wrong' ? 'border-coral bg-coral text-ink' : 'border-bright text-bright'}`}>
                {state === 'right' ? <Check size={16} /> : state === 'wrong' ? <X size={16} /> : LETTERS[i]}
              </span>
              <span className="flex flex-col">
                <span className="font-read text-[17px] text-text" lang={qLang}>{o[qLang] || o.en}</span>
                {qLang !== 'en' && o.en && <span className="font-read text-[13px] text-sub">{o.en}</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex min-h-[48px] flex-wrap items-center gap-3 border-y border-line px-1 py-3">
        {picked !== null ? (
          <p className="font-read text-[15px]" lang={qLang}>
            <span className={answers.current[qi]?.ok ? 'text-emerald' : 'text-coral'}>{answers.current[qi]?.ok ? t(qLang, 'correct') : t(qLang, 'wrong')}</span>
            <span className="ml-2 text-dim">{q.why}</span>
          </p>
        ) : (
          <>
            <Waveform levelRef={levelRef} active={listening} />
            <span className="text-[13px] text-dim" lang={qLang}>{listening ? t(qLang, 'speak') : speechSupported || demo ? t(qLang, 'listening') : 'Voice answers need Chrome or Edge.'}</span>
            <span className="text-[13px] text-sub" lang={qLang}>· {t(qLang, 'orTap')}</span>
            {live && <span className="w-full font-read text-[15px] text-text" lang={qLang}>“{live}”</span>}
            {note && !live.endsWith('…') && <span className="w-full text-[13px] text-ochre">{note}</span>}
            {!demo && speechSupported && listener.state !== 'listening' && (
              <button onClick={listener.start} className="btn btn-ghost ml-auto h-10 min-h-0"><Mic size={16} />listen again</button>
            )}
            {!demo && listener.state === 'unsupported' && <span className="flex items-center gap-1 text-[12px] text-sub"><MicOff size={14} />This browser can’t hear {langName(qLang)} yet; answer in English or tap.</span>}
          </>
        )}
      </div>
    </section>
  );
}

// For your own chapters: an oral retell, scored by how many of the passage's
// key ideas the student mentions.

function Retell({ passage, lang, demo, sound, demoVoice, onDone }) {
  const terms = useMemo(() => keyTerms(passage.text), [passage.text]);
  const [said, setSaid] = useState('');
  const [result, setResult] = useState(null);
  const levelRef = useRef(0);
  const finish = (text) => {
    const words = spokenWords(text);
    const hits = terms.filter((tm) => words.some((w) => w === tm || similarity(tm, w) >= 0.8 || (w.length >= 5 && tm.startsWith(w))));
    const points = hits.length >= 3 ? 2 : hits.length >= 1 ? 1 : 0;
    setResult({ hits, points });
    if (points) softChime(sound); else softBuzz(sound);
    setTimeout(() => onDone({ correct: points, total: 2, retell: true, hits }), 2600);
  };
  const listener = useListener({ lang: SR_LANG[lang] || 'en-IN', enabled: !demo, levelRef, onFinal: (text) => { const all = `${said} ${text}`.trim(); setSaid(all); if (spokenWords(all).length >= 5) { listener.stop(); finish(all); } } });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await sleep(400);
      if (demo) {
        const txt = `This passage was about ${terms.slice(0, 3).join(' and ')}`;
        await studentSays(txt, lang, (t2) => { setSaid(t2); levelRef.current = 0.8; }, () => cancelled, demoVoice);
        if (!cancelled) finish(txt);
      } else listener.start();
    })();
    return () => { cancelled = true; listener.stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const live = `${said} ${listener.interim}`.trim();
  return (
    <section className="mx-auto w-full max-w-3xl animate-rise">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="tag">{t(lang, 'quiz')} · retell</h2>
        <button onClick={() => { listener.stop(); onDone(null); }} className="pill">skip check</button>
      </div>
      <p className="font-read text-[clamp(22px,3vw,30px)] leading-snug text-bright" lang={lang}>{t(lang, 'retell')}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {terms.map((tm) => (
          <span key={tm} className={`border px-2.5 py-1 font-read text-[14px] ${result?.hits.includes(tm) ? 'border-emerald bg-emerald/10 text-emerald' : 'border-line text-sub'}`}>{result ? tm : '•••'}</span>
        ))}
      </div>
      <div className="mt-5 flex min-h-[56px] flex-wrap items-center gap-3 border-y border-line px-1 py-3">
        <Waveform levelRef={levelRef} active={!result && (demo || listener.state === 'listening')} />
        {result
          ? <span className="font-read text-[15px] text-text">You mentioned {result.hits.length} of {terms.length} key ideas.</span>
          : <span className="font-read text-[15px] text-text">{live ? `“${live}”` : t(lang, 'speak')}</span>}
        {!demo && !result && speechSupported && listener.state !== 'listening' && (
          <button onClick={listener.start} className="btn btn-ghost ml-auto h-10 min-h-0"><Mic size={16} />listen</button>
        )}
        {!demo && !result && live && <button onClick={() => { listener.stop(); finish(live); }} className="btn btn-main ml-auto h-10 min-h-0">done</button>}
      </div>
    </section>
  );
}


