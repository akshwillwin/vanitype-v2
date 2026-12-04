// Progress kept in this browser only (no account, no server).
const KEY = 'vanitype.v1';

const blank = () => ({ settings: {}, history: [], words: {}, days: [] });

export function load() {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank(); }
}

export function save(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage blocked: keep working in memory */ }
}

const today = () => new Date().toISOString().slice(0, 10);

export function recordSession(data, session) {
  const next = { ...data, history: [...data.history, session].slice(-200), words: { ...data.words } };
  session.tricky.forEach((t) => {
    const k = t.norm;
    const prev = next.words[k] || { word: t.word, lang: session.lang, seen: 0, mastered: 0, last: 0 };
    next.words[k] = { ...prev, seen: prev.seen + 1, mastered: prev.mastered + (t.outcome === 'recovered' ? 1 : 0), last: Date.now() };
  });
  const d = today();
  next.days = data.days.includes(d) ? data.days : [...data.days, d].slice(-400);
  return next;
}

export function streak(days) {
  const set = new Set(days);
  let s = 0;
  const d = new Date();
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) { s++; d.setDate(d.getDate() - 1); }
  return s;
}
