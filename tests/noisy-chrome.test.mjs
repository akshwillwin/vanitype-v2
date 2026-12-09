// Real browser recognition mishears 10-20% of a child's words: "pose" for
// "pores", "the matter" for "stomata", "withdraps" for "which traps", and it
// keeps revising earlier words in the live text. This streams every English
// passage through the live path with that kind of noise (fixed seed) and
// checks both directions:
//   - a student reading every word right is rarely marked wrong and rarely
//     stopped by a hint card (each one mutes the mic while the coach talks);
//   - a real misreading of a tricky word is still caught, noise or not;
//   - an ordinary word read as a clearly different word is marked wrong (red,
//     no card), so only sound-alikes pass as "misheard".
import { Aligner } from '../src/lib/aligner.js';
import { tokenize, STOPWORDS, isLatin } from '../src/lib/text.js';
import { DICT, GLOBAL_ALTS } from '../src/data/dictionary.js';
import { PASSAGES } from '../src/data/passages.js';

const NOISE = 0.15;
const MAX_WRONG_PCT = 2;          // correct words marked wrong
const MAX_HINTS_PER_PASSAGE = 1.5; // hint cards on a correct reading
const MIN_CAUGHT_PCT = 95;        // real tricky-word misreads that open a hint
const MIN_ORDINARY_PCT = 85;      // ordinary words read as a different word, marked wrong

const KNOWN = new Set(['meena', 'arjun', 'priya', 'ambedkar', 'robert', 'hooke', 'mahatma', 'gandhi', 'champaran', 'kheda', 'ahmedabad', 'kerala', 'india', 'indian', 'mohenjodaro', 'harappan', 'earth', 'south', 'africa', 'ocean', 'great', 'bath']);
const build = (p) => {
  const tk = tokenize(p.text);
  return tk.map((t, i) => {
    const e = DICT[t.norm];
    const word = t.display.replace(/^[^\p{L}]+/u, '');
    const ss = i === 0 || /[.!?।:"“”]$/.test(tk[i - 1].display);
    return { ...t, isStop: STOPWORDS.has(t.norm), isDict: !!e, alts: [...(e?.alt || []), ...(GLOBAL_ALTS[t.norm] || [])].map((a) => a.replace(/[\s-]/g, '')), isName: !e && isLatin(t.norm) && (KNOWN.has(t.norm) || (!ss && /^[A-Z]/.test(word) && !STOPWORDS.has(t.norm))) };
  });
};

let seed = 12345;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];

// how the recogniser mishears one word: one word back, or two
function mishear(w) {
  if (w.length <= 3) return [pick([`${w}e`, `${w.slice(0, -1)}a`, `a${w}`])];
  const r = rnd();
  if (r < 0.2 && w.length >= 6) { const c = Math.floor(w.length / 2); return [w.slice(0, c), w.slice(c)]; }
  if (r < 0.3 && w.length >= 5) return ['the', w.slice(2)];
  return [pick([w.slice(0, -1), `${w}s`, w.replace(/[aeiou]/, 'e'), w.replace(/[aeiou](?=[^aeiou]*$)/, 'o'), `${w.slice(0, -2)}se`])];
}

// what the recogniser finally hears for one phrase; `wrong` = a real misread
function hypothesis(idx, toks, wrong) {
  const out = [];
  for (let k = 0; k < idx.length; k++) {
    const j = idx[k], w = toks[j].norm;
    if (j === wrong) { out.push({ words: ['banana'], src: [j], misread: true }); continue; }
    const r = rnd();
    if (r < NOISE * 0.25 && k + 1 < idx.length && idx[k + 1] !== wrong) { out.push({ words: [w + toks[idx[k + 1]].norm.slice(1)], src: [j, idx[k + 1]] }); k++; continue; }
    if (r < NOISE) { out.push({ words: mishear(w), src: [j], noisy: true }); continue; }
    out.push({ words: [w], src: [j] });
  }
  return out;
}

function read(p, wrong = -1) {
  const toks = build(p);
  const al = new Aligner(toks);
  let now = 1000;
  const hinted = new Set();
  const handle = (evs) => evs.forEach((e) => { if (e.type === 'stumble') { hinted.add(e.index); al.skip(now); } });
  const phrases = [];
  let cur = [];
  toks.forEach((t, i) => { cur.push(i); if (cur.length >= 8 || /[.,;!?।]$/.test(t.display)) { phrases.push(cur); cur = []; } });
  if (cur.length) phrases.push(cur);
  const heardAs = new Map();
  let lastWords = [];
  for (const ph of phrases) {
    const fin = hypothesis(ph, toks, wrong);
    fin.forEach((h) => h.src.forEach((j) => heardAs.set(j, h)));
    const early = fin.map((h) => (h.misread || rnd() >= 0.3 ? h.words : mishear(h.words[0])));
    for (let k = 1; k <= fin.length; k++) {
      now += 300;
      const top = fin.slice(0, k).flatMap((h, u) => (u >= k - 2 ? early[u] : h.words)); // newest two still unsettled
      const alts = [{ words: top }];
      for (let s = 0; s < 4; s++) { const u = Math.floor(rnd() * k); alts.push({ words: fin.slice(0, k).flatMap((h, x) => (x === u && !h.misread ? mishear(h.words[0]) : (x >= k - 2 ? early[x] : h.words))) }); }
      handle(al.interim(top, now, alts).events);
      handle([al.tick(now, { interimActive: true })].filter(Boolean));
    }
    now += 500;
    const words = fin.flatMap((h) => h.words);
    handle(al.final(words, now, [{ words }, { words: fin.flatMap((h, x) => (x === 1 && !h.misread ? mishear(h.words[0]) : h.words)) }]));
    handle([al.tick(now += 1200, {})].filter(Boolean));
    lastWords = words;
  }
  return { al, toks, hinted, heardAs, lastWords };
}

const english = PASSAGES.filter((p) => p.lang === 'en');
const RUNS = 4;
let words = 0, wrong = 0, hints = 0, readings = 0, unfinished = 0, misreads = 0, caught = 0, ordinary = 0, ordCaught = 0;
for (let run = 0; run < RUNS; run++) {
  for (const p of english) {
    const { al, toks, hinted, lastWords } = read(p);
    readings++; hints += hinted.size; if (!al.done) { unfinished++; console.log(`  unfinished ${p.id} at ${al.cursor}/${al.n}: last heard "${lastWords.join(' ')}"`); }
    toks.forEach((t, j) => { words++; if (al.status[j] === 'skipped' || al.status[j] === 'missed' || hinted.has(j)) wrong++; });
    // the same passage with one real misreading of a tricky word
    const tricky = toks.map((t, j) => (t.isDict && j > 2 ? j : -1)).filter((j) => j >= 0);
    if (tricky.length) {
      const target = tricky[run % tricky.length];
      misreads++;
      if (read(p, target).hinted.has(target)) caught++; else console.log(`  missed: "banana" read for "${toks[target].norm}" in ${p.id}`);
    }
    // ... and with an ordinary content word read as a different word
    const plain = toks.map((t, j) => (!t.isDict && !t.isStop && !t.isName && t.norm.length >= 4 && j > 2 ? j : -1)).filter((j) => j >= 0);
    for (let q = 0; q < 3 && plain.length; q++) {
      const target = plain[(run * 3 + q) * 7 % plain.length];
      ordinary++;
      const r = read(p, target);
      if (r.al.status[target] !== 'correct' || r.hinted.has(target)) ordCaught++; else console.log(`  passed: "banana" read for "${toks[target].norm}" in ${p.id}`);
    }
  }
}
const wrongPct = (100 * wrong) / words, hintsPer = hints / readings, caughtPct = (100 * caught) / misreads, ordPct = (100 * ordCaught) / ordinary;
const ok = wrongPct <= MAX_WRONG_PCT && hintsPer <= MAX_HINTS_PER_PASSAGE && caughtPct >= MIN_CAUGHT_PCT && ordPct >= MIN_ORDINARY_PCT && !unfinished;
console.log(`${ok ? 'OK ' : 'BAD'} noise=${NOISE}: correct words marked wrong ${wrongPct.toFixed(1)}% (max ${MAX_WRONG_PCT}%), hints per passage ${hintsPer.toFixed(2)} (max ${MAX_HINTS_PER_PASSAGE}), tricky misreads caught ${caught}/${misreads} = ${caughtPct.toFixed(0)}% (min ${MIN_CAUGHT_PCT}%), ordinary misreads marked ${ordCaught}/${ordinary} = ${ordPct.toFixed(0)}% (min ${MIN_ORDINARY_PCT}%), unfinished ${unfinished}`);
console.log(ok ? '\nNOISY RECOGNITION PASSES' : '\nNOISY RECOGNITION FAILED');
process.exit(ok ? 0 : 1);
