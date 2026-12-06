// Class mode: many students share one phone. Profiles and sessions stay in
// this browser; the teacher report is computed from the session history.
import { atGoal, band } from './fluency.js';

const day = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const mean = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

export function addStudent(data, name, grade) {
  const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!clean) return data;
  const s = { id: `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, name: clean, grade: String(grade || ''), added: Date.now() };
  return { ...data, students: [...(data.students || []), s], activeStudent: s.id };
}

export function removeStudent(data, id) {
  return { ...data, students: (data.students || []).filter((s) => s.id !== id), activeStudent: data.activeStudent === id ? null : data.activeStudent };
}

// Sessions saved before WCPM existed: estimate from speed and accuracy.
export const sessionWcpm = (s) => (typeof s.wcpm === 'number' ? s.wcpm : Math.round(((s.wpm || 0) * (s.accuracy || 0)) / 100));

export function studentRow(history, student) {
  const mine = history.filter((s) => (s.studentId || null) === (student.id || null));
  const last = mine[mine.length - 1];
  const recent = mine.slice(-5);
  const latest = last ? sessionWcpm(last) : null;
  const words = new Map();
  mine.forEach((s) => (s.tricky || []).forEach((t) => {
    if (t.outcome === 'correct') return;
    const w = words.get(t.norm) || { word: t.word, n: 0 };
    w.n += 1;
    words.set(t.norm, w);
  }));
  const comps = mine.map((s) => s.comp).filter((c) => typeof c === 'number');
  return {
    id: student.id, name: student.name, grade: student.grade || '',
    sessions: mine.length,
    latest, band: latest === null ? null : band(latest),
    avgWcpm: mean(recent.map(sessionWcpm)),
    accuracy: mean(recent.map((s) => s.accuracy || 0)),
    comprehension: comps.length ? mean(comps.map((c) => c * 100)) : null,
    trend: mine.slice(-10).map(sessionWcpm),
    practise: [...words.values()].sort((a, b) => b.n - a.n).slice(0, 4).map((w) => w.word),
    lastAt: last?.at || null,
    demoOnly: mine.length > 0 && mine.every((s) => s.demo),
  };
}

export function classReport(data) {
  const history = data.history || [];
  const students = data.students || [];
  const rows = students.map((s) => studentRow(history, s));
  if (students.length && history.some((s) => !s.studentId)) rows.push({ ...studentRow(history, { id: null, name: 'Not assigned' }), unassigned: true });
  const read = rows.filter((r) => r.sessions && !r.unassigned);
  return {
    rows,
    totals: {
      students: students.length,
      readers: read.length,
      sessions: read.reduce((a, r) => a + r.sessions, 0),
      avgWcpm: mean(read.map((r) => r.latest)),
      atGoal: read.filter((r) => atGoal(r.latest)).length,
      demo: rows.some((r) => r.demoOnly),
    },
  };
}

const cell = (v) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCSV(report) {
  const head = ['Student', 'Class', 'Sessions', 'Latest WCPM', 'Fluency band', 'Avg WCPM (last 5)', 'Avg accuracy %', 'Comprehension %', 'Words to practise', 'Last read', 'Demo only'];
  const lines = report.rows.map((r) => [r.name, r.grade, r.sessions, r.latest, r.band?.label, r.avgWcpm, r.accuracy, r.comprehension, r.practise.join('; '), r.lastAt ? day(r.lastAt) : '', r.demoOnly ? 'yes' : ''].map(cell).join(','));
  return [head.join(','), ...lines].join('\n');
}

export function summaryText(report, now = Date.now()) {
  const t = report.totals;
  const lines = [`VaniType class report, ${day(now)}`, `${t.readers} of ${t.students} students have read. ${t.atGoal} at or above the NIPUN Class 2 goal (45 WCPM).${t.avgWcpm !== null ? ` Class average: ${t.avgWcpm} WCPM.` : ''}`];
  report.rows.filter((r) => r.sessions && !r.unassigned).forEach((r) => {
    lines.push(`${r.name}${r.grade ? ` (Class ${r.grade})` : ''}: ${r.latest} WCPM, ${r.band.label}${r.practise.length ? `. Practise: ${r.practise.join(', ')}` : ''}`);
  });
  return lines.join('\n');
}
