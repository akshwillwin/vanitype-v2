import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Brain, Check, Copy, Dumbbell, MessageCircle, Mic, RotateCcw, Target, TrendingUp, Volume2, Zap, BookOpenCheck } from 'lucide-react';
import { t } from '../lib/i18n.js';
import { BANDS as FLUENCY, band as fluencyBand } from '../lib/fluency.js';
import { Say } from './HintCard.jsx';

export const BADGES = {
  fluent: { name: 'Fluent Speaker', icon: Mic, color: '#B0601A', line: 'Fast, accurate and you understood it. That is fluency.' },
  precision: { name: 'Precision Reader', icon: Target, color: '#2F6B4F', line: '95%+ of words right on the first try.' },
  vocab: { name: 'Vocab Explorer', icon: BookOpenCheck, color: '#2F5C8A', line: 'You fought through tricky words and learned them.' },
  mind: { name: 'Sharp Mind', icon: Brain, color: '#6B4C8A', line: 'Full marks on the comprehension check.' },
  swift: { name: 'Swift Voice', icon: Zap, color: '#9A4F16', line: 'A brisk, confident reading pace.' },
  steady: { name: 'Steady Climber', icon: TrendingUp, color: '#5F584F', line: 'Every session makes the next one easier. Keep going.' },
};

export function earnedBadges({ wpm, accuracy, comp, tricky }) {
  const full = comp && comp.total && comp.correct === comp.total;
  const recovered = tricky.filter((x) => x.outcome === 'recovered').length;
  const list = [];
  if (accuracy >= 95 && wpm >= 100 && (full || !comp)) list.push('fluent');
  if (accuracy >= 95) list.push('precision');
  if (recovered >= 2) list.push('vocab');
  if (full) list.push('mind');
  if (wpm >= 120) list.push('swift');
  if (!list.length) list.push('steady');
  return list;
}

function Badge({ id, size = 92 }) {
  const b = BADGES[id];
  const Icon = b.icon;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`g-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={b.color} stopOpacity=".95" />
            <stop offset="1" stopColor={b.color} stopOpacity=".35" />
          </linearGradient>
        </defs>
        <polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="#F1ECE4" stroke={`url(#g-${id})`} strokeWidth="4" />
        <polygon points="50,15 80,32 80,68 50,85 20,68 20,32" fill={b.color} opacity=".12" />
      </svg>
      <Icon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" size={size * 0.36} color={b.color} strokeWidth={1.8} />
    </div>
  );
}

function PaceChart({ samples, marks }) {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 600));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 150, P = { l: 34, r: 8, t: 10, b: 22 };
  const pts = samples.filter((s) => s.t >= 3);
  if (pts.length < 2) return <div ref={ref} className="flex h-[150px] items-center justify-center text-[12px] text-sub">reading too short for a pace graph</div>;
  const maxT = pts[pts.length - 1].t;
  const maxW = Math.max(60, ...pts.map((p) => p.wpm)) * 1.15;
  const x = (tt) => P.l + (tt / maxT) * (w - P.l - P.r);
  const y = (v) => P.t + (1 - v / maxW) * (H - P.t - P.b);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.wpm).toFixed(1)}`).join('');
  const area = `${d}L${x(maxT).toFixed(1)},${y(0)}L${x(pts[0].t).toFixed(1)},${y(0)}Z`;
  const step = maxW > 160 ? 50 : maxW > 80 ? 40 : 20;
  const ticks = Array.from({ length: Math.floor(maxW / step) + 1 }, (_, i) => i * step).filter((v) => v < maxW);
  return (
    <div ref={ref} className="w-full">
      <svg width={w} height={H} role="img" aria-label="Words per minute over time">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={P.l} x2={w - P.r} y1={y(v)} y2={y(v)} stroke="#C9C1B4" strokeDasharray="2 4" />
            <text x={P.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#857E73" fontFamily="Archivo">{v}</text>
          </g>
        ))}
        <path d={area} fill="#1A1511" opacity=".06" />
        <path d={d} fill="none" stroke="#1A1511" strokeWidth="2" strokeLinejoin="round" />
        {marks.filter((m) => m <= maxT).map((m, i) => (
          <g key={i}>
            <line x1={x(m)} x2={x(m)} y1={P.t} y2={H - P.b} stroke="#B0601A" strokeOpacity=".55" />
            <circle cx={x(m)} cy={H - P.b} r="3" fill="#B0601A" />
          </g>
        ))}
        <text x={P.l} y={H - 5} fontSize="10" fill="#857E73" fontFamily="Archivo">0s</text>
        <text x={w - P.r} y={H - 5} fontSize="10" fill="#857E73" textAnchor="end" fontFamily="Archivo">{Math.round(maxT)}s</text>
      </svg>
    </div>
  );
}

// Words correct per minute on India's NIPUN Bharat scale.
function FluencyMeter({ wcpm, student }) {
  const max = 90;
  const b = fluencyBand(wcpm);
  const pos = (v) => `${(Math.min(v, max) / max) * 100}%`;
  const zones = FLUENCY.map((z, i) => ({ ...z, to: FLUENCY[i + 1]?.min ?? max }));
  return (
    <div className="relative mt-12 border border-bright bg-[#F1ECE4] p-6 pt-8"><span className="tag absolute -top-[17px] left-6">Reading fluency · NIPUN Bharat</span>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="display text-[clamp(40px,6vw,60px)] normal-case leading-none">{wcpm}</span>
        <span className="caps text-[11px]">words correct per minute</span>
        <span className="ml-auto border border-bright px-2.5 py-1 text-[13px] font-semibold text-bright">{b.label}</span>
      </div>
      <div className="relative mt-6 h-3 w-full">
        {zones.map((z, i) => (
          <div key={z.id} className="absolute top-0 h-3" style={{ left: pos(z.min), width: `calc(${pos(z.to)} - ${pos(z.min)})`, background: ['#D7D0C3', '#C9B79C', '#B98B57', '#2F6B4F'][i] }} />
        ))}
        <div className="absolute -top-2 h-7 w-[3px] bg-bright" style={{ left: `calc(${pos(wcpm)} - 1px)` }} aria-hidden="true" />
      </div>
      <div className="relative mt-2 h-4 text-[11px] text-sub">
        {[35, 45, 60].map((v) => <span key={v} className="absolute -translate-x-1/2 font-mono" style={{ left: pos(v) }}>{v}</span>)}
      </div>
      <p className="mt-3 text-[13px] text-dim">{b.note}{student ? ` Saved to ${student.name}’s record.` : ''} Indicative: the goals are set for grade-level text in the child’s own language. Help pauses are not counted.</p>
    </div>
  );
}

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const OUTCOME = { recovered: ['learned', 'text-emerald bg-emerald/10'], skipped: ['skipped', 'text-coral bg-coral/10'], missed: ['skipped via button', 'text-coral bg-coral/10'], correct: ['self-corrected', 'text-dim bg-panel2'], pending: ['not reached', 'text-sub bg-panel2'] };

export default function Results({ result, passage, tokens, status, hintLang, lookup, onSpeak, onRetry, onNext, onPractice, student }) {
  const [copied, setCopied] = useState(false);
  const badges = earnedBadges(result);
  const main = badges[0];
  const uiLang = passage.lang === 'en' ? hintLang : passage.lang;
  const share = `${student ? `${student.name} read` : 'I just read'} "${passage.title}" aloud on VaniType: ${result.wcpm} words correct per minute (${fluencyBand(result.wcpm).label}), ${result.accuracy}% accuracy${result.comp ? `, comprehension ${result.comp.correct}/${result.comp.total}` : ''}. Badge: ${BADGES[main].name}.`;
  const copy = async () => { try { await navigator.clipboard.writeText(share); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* blocked */ } };

  return (
    <section className="mx-auto w-full max-w-5xl animate-rise" aria-label="Results">
      <div className="grid gap-6 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)] md:items-start">
        <div className="grid grid-cols-3 gap-4 md:grid-cols-1">
          <div><div className="label text-[16px]">wpm</div><div className="display text-[clamp(44px,7vw,72px)] normal-case">{result.wpm}</div></div>
          <div><div className="label text-[16px]">acc</div><div className="display text-[clamp(44px,7vw,72px)] normal-case">{result.accuracy}%</div></div>
          <div><div className="label text-[16px]">comp</div><div className="display text-[clamp(44px,7vw,72px)] normal-case">{result.comp ? `${result.comp.correct}/${result.comp.total}` : '–'}</div></div>
        </div>
        <div className="min-w-0">
          <PaceChart samples={result.samples} marks={result.marks} />
          <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
            {[
              ['passage', `${passage.grade} · ${passage.subject}`],
              ['time', fmtTime(result.timeSec)],
              ['words', `${result.stats.passed}/${result.stats.total}`],
              ['tricky words', `${result.tricky.filter((x) => x.outcome === 'recovered').length} learned · ${result.tricky.filter((x) => x.outcome !== 'recovered').length} left`],
            ].map(([k, v]) => (
              <div key={k}><div className="label">{k}</div><div className="font-mono text-[15px] text-text">{v}</div></div>
            ))}
          </div>
          {result.demo && <p className="mt-3 text-[12px] text-sub">Demo Mode: a simulated student read this passage.</p>}
        </div>
      </div>

      <FluencyMeter wcpm={result.wcpm} student={student} />

      <div className="relative mt-12 flex flex-col gap-5 border border-bright bg-[#F1ECE4] p-6 pt-8 sm:flex-row sm:items-center"><span className="tag absolute -top-[17px] left-6">Badge earned</span>
        <Badge id={main} />
        <div className="min-w-0 flex-1">
          <div className="display mt-1 text-[clamp(24px,3vw,34px)]">{BADGES[main].name}</div>
          <p className="text-[14px] text-dim">{BADGES[main].line}</p>
          {badges.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {badges.slice(1).map((b) => <span key={b} className="flex items-center gap-1.5 bg-panel2 px-2 py-1 text-[12px] text-dim"><Badge id={b} size={20} />{BADGES[b].name}</span>)}
            </div>
          )}
        </div>
      </div>

      <div className="mt-8">
        <h3 className="display mb-4 text-[24px]">Tricky words review</h3>
        {result.tricky.length === 0 ? (
          <p className="text-[14px] text-dim">No stumbles this time. Try a harder class level or the Vocab set.</p>
        ) : (
          <ul className="divide-y divide-line border border-line bg-[#F1ECE4]/70">
            {result.tricky.map((x) => {
              const e = lookup(x.norm);
              const meaning = passage.lang === 'en' ? (e?.m?.[hintLang] || e?.online?.native || e?.m?.en || e?.online?.meaning) : e?.m?.native;
              const sounds = passage.lang === 'en' && hintLang !== 'en' ? e?.s?.[hintLang] : null;
              const [label, cls] = OUTCOME[x.outcome] || OUTCOME.skipped;
              return (
                <li key={x.index} className="flex items-start gap-3 px-4 py-3 sm:items-center">
                  <button onClick={() => onSpeak(x.word)} className="btn-icon h-9 w-9 shrink-0 bg-panel2" aria-label={`Hear ${x.word}`}><Volume2 size={16} /></button>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-5">
                    <div className="sm:w-[190px] sm:shrink-0">
                      <div className="font-read text-[18px] text-bright" lang={passage.lang}>{e?.syll || x.word}</div>
                      {e?.say && <div className="text-[12px]"><Say text={e.say} /></div>}
                    </div>
                    <div className="min-w-0 flex-1 font-read text-[14px] text-text" lang={uiLang}>
                      {meaning || (passage.custom ? <span className="text-sub">meaning needs internet</span> : null)}
                      {sounds && <span className="ml-2 text-dim" lang={hintLang}>· {t(hintLang, 'sounds')}: {sounds}</span>}
                      {x.heard && <div className="font-mono text-[12px] text-sub">heard “{x.heard}”</div>}
                    </div>
                  </div>
                  <span className={`shrink-0 px-2 py-1 font-mono text-[11px] ${cls}`}>{label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <details className="mt-6 border border-line px-4 py-3">
        <summary className="cursor-pointer text-[13px] text-dim">Show the passage as you read it</summary>
        <p className="mt-3 font-read text-[17px] leading-[1.9]" lang={passage.lang}>
          {tokens.map((tk, i) => (
            <span key={i}><span className={`w w-${status[i] === 'pending' ? 'pending' : status[i]}`}>{tk.display}</span>{tk.joinNext ? '' : ' '}</span>
          ))}
        </p>
        <p className="mt-2 flex flex-wrap gap-4 text-[11px] text-sub"><span className="text-bright">first try</span><span className="text-emerald">learned with a hint</span><span className="text-coral">skipped or unclear</span><span className="text-coral">skipped via button</span></p>
      </details>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button onClick={onNext} className="btn btn-main">Next chapter <ArrowRight size={16} /></button>
        <button onClick={onRetry} className="btn btn-ghost"><RotateCcw size={16} />Retry passage</button>
        {result.tricky.length > 0 && <button onClick={onPractice} className="btn btn-ghost"><Dumbbell size={16} />Practise tricky words</button>}
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
        <button onClick={copy} className="btn btn-ghost">{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Copied' : 'Copy result'}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noreferrer" className="btn btn-ghost"><MessageCircle size={16} />WhatsApp</a>
        <span className="ml-auto hidden text-[12px] text-sub md:inline"><span className="kbd">tab</span> + <span className="kbd">enter</span> retry</span>
      </div>
    </section>
  );
}
