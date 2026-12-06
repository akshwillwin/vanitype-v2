import { useMemo, useState } from 'react';
import { Check, ClipboardCopy, Download, MessageCircle, Trash2, UserPlus } from 'lucide-react';
import { Modal } from './Panels.jsx';
import { classReport, summaryText, toCSV } from '../lib/classroom.js';

const GRADES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// WCPM over the last sessions, with the NIPUN Class 2 goal (45) as a line.
function Trend({ values }) {
  if (values.length < 2) return <span className="text-[11px] text-sub">{values.length ? 'one session' : '–'}</span>;
  const W = 72, H = 22, max = Math.max(70, ...values);
  const x = (i) => (i / (values.length - 1)) * (W - 4) + 2;
  const y = (v) => H - 2 - (v / max) * (H - 4);
  return (
    <svg width={W} height={H} role="img" aria-label={`WCPM trend: ${values.join(', ')}`}>
      <line x1="0" x2={W} y1={y(45)} y2={y(45)} stroke="#2F6B4F" strokeOpacity=".5" strokeDasharray="2 3" />
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="#1A1511" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="2.4" fill="#B0601A" />
    </svg>
  );
}

export default function ClassPanel({ data, onAdd, onRemove, onSelect, onClose }) {
  const students = data.students || [];
  const [tab, setTab] = useState('students');
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('3');
  const [removing, setRemoving] = useState(null);
  const [copied, setCopied] = useState(false);
  const report = useMemo(() => classReport(data), [data]);
  const rowFor = (id) => report.rows.find((r) => r.id === id);
  const t = report.totals;

  const add = (e) => { e.preventDefault(); if (!name.trim()) return; onAdd(name, grade); setName(''); };
  const download = () => {
    try {
      const url = URL.createObjectURL(new Blob([`﻿${toCSV(report)}`], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url; a.download = `vanitype-class-report-${today()}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch { /* downloads blocked in this frame */ }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(summaryText(report)); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* blocked */ } };

  return (
    <Modal title="Class mode" onClose={onClose} wide>
      <div className="mb-5 flex flex-wrap items-center gap-1 border-b border-line pb-3">
        <button className="pill" aria-pressed={tab === 'students'} onClick={() => setTab('students')}>who is reading</button>
        <button className="pill" aria-pressed={tab === 'report'} onClick={() => setTab('report')}>teacher report</button>
        <span className="ml-auto text-[12px] text-sub">one phone, a whole class · saved only on this device</span>
      </div>

      {tab === 'students' && (
        <div>
          <p className="font-read text-[14px] leading-relaxed text-dim">Pick the student before they read. Each session, with its words-correct-per-minute score and tricky words, goes to that student’s record.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button onClick={() => onSelect(null)} aria-pressed={!data.activeStudent} className={`flex min-h-[52px] items-center justify-between border px-4 py-2 text-left ${!data.activeStudent ? 'border-bright bg-[#F1ECE4]' : 'border-line hover:border-bright'}`}>
              <span className="font-read text-[15px] text-text">No profile (practice)</span>
              {!data.activeStudent && <Check size={16} />}
            </button>
            {students.map((s) => {
              const r = rowFor(s.id);
              const on = data.activeStudent === s.id;
              return (
                <div key={s.id} className={`flex min-h-[52px] items-center border ${on ? 'border-bright bg-[#F1ECE4]' : 'border-line'}`}>
                  <button onClick={() => onSelect(s.id)} aria-pressed={on} className="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-2 text-left">
                    <span className="min-w-0">
                      <span className="block truncate font-read text-[15px] text-bright">{s.name}</span>
                      <span className="block text-[12px] text-sub">{s.grade ? `Class ${s.grade} · ` : ''}{r?.sessions ? `${r.sessions} session${r.sessions > 1 ? 's' : ''} · ${r.latest} WCPM` : 'not read yet'}</span>
                    </span>
                    {on && <Check size={16} className="shrink-0" />}
                  </button>
                  {removing === s.id ? (
                    <button onClick={() => { onRemove(s.id); setRemoving(null); }} className="mr-2 shrink-0 border border-coral px-2 py-1 text-[12px] text-coral">remove?</button>
                  ) : (
                    <button onClick={() => setRemoving(s.id)} className="btn-icon mr-1 shrink-0" aria-label={`Remove ${s.name}`}><Trash2 size={15} /></button>
                  )}
                </div>
              );
            })}
          </div>
          <form onSubmit={add} className="mt-5 flex flex-wrap items-end gap-2 border-t border-line pt-4">
            <label className="flex min-w-[180px] flex-1 flex-col gap-1">
              <span className="label">student name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="e.g. Priya" className="h-11 border border-line bg-[#F1ECE4] px-3 text-[16px] text-text outline-none focus:border-bright" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="label">class</span>
              <select value={grade} onChange={(e) => setGrade(e.target.value)} className="h-11 border border-line bg-[#F1ECE4] px-3 text-[16px] text-text outline-none focus:border-bright">
                {GRADES.map((g) => <option key={g} value={g}>Class {g}</option>)}
              </select>
            </label>
            <button type="submit" className="btn btn-main h-11 min-h-0" disabled={!name.trim()}><UserPlus size={16} />Add</button>
          </form>
        </div>
      )}

      {tab === 'report' && (
        <div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[['students', t.students], ['have read', t.readers], ['at NIPUN Class 2 goal+', t.atGoal], ['class avg WCPM', t.avgWcpm ?? '–']].map(([k, v]) => (
              <div key={k} className="card p-3"><div className="label">{k}</div><div className="font-mono text-[26px] text-amber">{v}</div></div>
            ))}
          </div>
          {!students.length ? (
            <p className="mt-5 font-read text-[14px] text-dim">Add students under “who is reading”. Every session is then saved to the student who read it, and this report fills in.</p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-bright text-[11px] uppercase tracking-[0.14em] text-sub">
                    <th className="py-2 pr-3 font-semibold">Student</th><th className="py-2 pr-3 text-right font-semibold">Sessions</th><th className="py-2 pr-3 text-right font-semibold">Latest WCPM</th><th className="py-2 pr-3 font-semibold">NIPUN band</th><th className="py-2 pr-3 font-semibold">Trend</th><th className="py-2 pr-3 text-right font-semibold">Accuracy</th><th className="py-2 pr-3 text-right font-semibold">Comprehension</th><th className="py-2 font-semibold">Practise</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((r) => (
                    <tr key={r.id || 'none'} className="border-b border-line align-top">
                      <td className="py-2.5 pr-3"><span className="font-read text-[15px] text-bright">{r.name}</span>{r.grade && <span className="ml-1.5 text-[11px] text-sub">Class {r.grade}</span>}{r.demoOnly && <span className="ml-1.5 border border-line px-1 text-[10px] text-sub">demo</span>}</td>
                      <td className="py-2.5 pr-3 text-right font-mono">{r.sessions}</td>
                      <td className="py-2.5 pr-3 text-right font-mono text-[15px] text-bright">{r.latest ?? '–'}</td>
                      <td className="py-2.5 pr-3">{r.band ? <span className={r.latest >= 45 ? 'text-emerald' : 'text-ochre'}>{r.band.label}</span> : <span className="text-sub">–</span>}</td>
                      <td className="py-2.5 pr-3"><Trend values={r.trend} /></td>
                      <td className="py-2.5 pr-3 text-right font-mono">{r.accuracy !== null ? `${r.accuracy}%` : '–'}</td>
                      <td className="py-2.5 pr-3 text-right font-mono">{r.comprehension !== null ? `${r.comprehension}%` : '–'}</td>
                      <td className="py-2.5 font-read text-[13px] text-dim">{r.practise.join(', ') || '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button onClick={download} className="btn btn-ghost" disabled={!t.sessions}><Download size={16} />Download CSV</button>
            <button onClick={copy} className="btn btn-ghost" disabled={!t.sessions}>{copied ? <Check size={16} /> : <ClipboardCopy size={16} />}{copied ? 'Copied' : 'Copy summary'}</button>
            {t.sessions > 0 && <a href={`https://wa.me/?text=${encodeURIComponent(summaryText(report))}`} target="_blank" rel="noreferrer" className="btn btn-ghost"><MessageCircle size={16} />Send on WhatsApp</a>}
          </div>
          <p className="mt-4 text-[12px] text-sub">WCPM = words read correctly per minute. Bands follow NIPUN Bharat goals (Class 2: 45-60, Class 3: 60+) and the FLS 2022 Grade 3 minimum (35). {t.demo ? 'Rows marked “demo” come from Demo Mode, not a real reader.' : ''}</p>
        </div>
      )}
    </Modal>
  );
}
