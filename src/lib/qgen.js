// Spoken comprehension questions for any text the student brings (an NCERT
// chapter PDF or pasted text), made in the browser with no server and no key.
// Each question blanks out a key term in an important sentence; the wrong
// options are other key terms from the same text, so they are on topic and
// plausible. Answered by voice like the built-in questions.
import { STOPWORDS, isLatin, similarity, spokenWords, tokenize } from './text.js';
import { t } from './i18n.js';

const COMMON = new Set('every which their there these those about other would could should while where after before being through during many some such things always often people using makes great small large first second three another again still because'.split(' '));

// The passage's main ideas, most frequent first (used by the spoken retell).
export function keyTerms(text) {
  const freq = new Map();
  spokenWords(text).forEach((w) => { if (w.length >= 5 && !STOPWORDS.has(w) && !COMMON.has(w)) freq.set(w, (freq.get(w) || 0) + 1); });
  return [...freq.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 6).map(([w]) => w);
}

const len = (w) => Array.from(w).length;
// Words that make poor blanks: helpers, prepositions, adverbs and common verbs.
const NOT_KEY = new Set(('called named known termed means along beside below above around across inside outside without within between towards toward bring carry close could would never always really almost become became begin began bring brought came comes going goes make made gives given taken takes helps helped tells told keeps kept shows showed found finds whole every '
  + 'हमें हम अपने अपनी अपना नहीं उसका उसकी उसके उनका उनकी उनके इसका इसकी इसके जैसे बल्कि दिखाई देता देते देती करता करते करती होता होते होती लिए साथ बहुत सबसे हमारे हमारी हमारा चाहिए ज़रूर कहते कहा').split(' '));
const isContent = (w) => !!w && !STOPWORDS.has(w) && !COMMON.has(w) && !NOT_KEY.has(w) && !/^\d+$/.test(w) && (isLatin(w) ? len(w) >= 5 && !/ly$/.test(w) : len(w) >= 3);
const STRONG_CUE = /(called|known as|named|termed)$/;
const WEAK_CUE = /(is|are|means|of)$/;
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return h; };
const LETTERS = /[\p{L}\p{M}\p{N}'’]+/u;
// verb-like endings: fine as wrong options, weaker as the thing being asked
const verbish = (w) => isLatin(w) && /(ed|ing|es)$/.test(w) && !/(ness|ies)$/.test(w);
const shape = (w) => (isLatin(w) ? `${/s$/.test(w) ? 'pl' : 'sg'}-${verbish(w) ? 'v' : 'n'}` : '');

// "plants" is not a fair wrong option for "plant"
const related = (a, b) => {
  const p = Math.min(len(a), len(b), 5);
  return a.slice(0, p) === b.slice(0, p) || similarity(a, b) >= 0.75;
};

function blank(sentence, term) {
  return tokenize(sentence).map((tk) => (tk.norm === term ? tk.display.replace(LETTERS, '_____') : tk.display) + (tk.joinNext ? '' : ' ')).join('').trim();
}

export function generateQuiz(text, lang = 'en', max = 2) {
  const sentences = (String(text).match(/[^.!?।]+[.!?।]+["”’)]?/g) || [])
    .map((s) => s.trim())
    .filter((s) => { const n = s.split(/\s+/).length; return n >= 6 && n <= 32; });
  if (sentences.length < 2) return [];
  const all = tokenize(text);
  const freq = new Map(), shown = new Map(), mid = new Set();
  all.forEach((tk, i) => {
    if (!isContent(tk.norm)) return;
    // words met only at the start of a sentence are often not key terms
    if (i > 0 && !/[.!?।:"“”]$/.test(all[i - 1].display)) mid.add(tk.norm);
    freq.set(tk.norm, (freq.get(tk.norm) || 0) + 1);
    const form = tk.display.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '');
    // keep a capital only for names, which are capitalised everywhere
    const prev = shown.get(tk.norm);
    if (!prev || (prev !== prev.toLowerCase() && form === form.toLowerCase())) shown.set(tk.norm, form);
  });
  const pool = [...freq.keys()].filter((w) => mid.has(w));
  if (pool.length < 4) return [];

  // Score every key term in every sentence: frequent, longer terms make the
  // best questions, and a term right after "is called", "means" etc. is
  // usually being defined.
  const cands = [];
  const latin = isLatin(text);
  sentences.forEach((s, si) => {
    const toks = tokenize(s);
    toks.forEach((tk, ti) => {
      // skip the capitalised first word, and in Indian languages the last
      // word, which is usually the verb
      if (ti === 0 || (!latin && ti === toks.length - 1) || !isContent(tk.norm)) return;
      const before = toks.slice(Math.max(0, ti - 2), ti).map((x) => x.norm).join(' ');
      const cue = STRONG_CUE.test(before) ? 2.5 : WEAK_CUE.test(before) ? 0.6 : 0;
      const score = freq.get(tk.norm) * 1.3 + Math.min(len(tk.norm), 12) / 6 + cue - (verbish(tk.norm) ? 1.2 : 0);
      cands.push({ si, term: tk.norm, score });
    });
  });
  cands.sort((a, b) => b.score - a.score || a.si - b.si);

  const out = [], usedS = new Set(), usedT = new Set();
  let seed = hash(text);
  for (const c of cands) {
    if (out.length >= max) break;
    if (usedS.has(c.si) || usedT.has(c.term)) continue;
    const inSentence = new Set(tokenize(sentences[c.si]).map((x) => x.norm));
    const L = len(c.term);
    const wrong = pool
      .filter((w) => w !== c.term && !inSentence.has(w) && !related(w, c.term))
      // same form as the answer first (plural/singular, noun/verb), then similar length
      .sort((a, b) => (shape(a) !== shape(c.term)) - (shape(b) !== shape(c.term)) || Math.abs(len(a) - L) - Math.abs(len(b) - L) || freq.get(b) - freq.get(a) || (a < b ? -1 : 1));
    // two wrong options that are not variants of each other
    const picked = [];
    for (const w of wrong) { if (picked.length < 2 && !picked.some((p) => related(p, w))) picked.push(w); }
    if (picked.length < 2) continue;
    const pos = seed % 3;
    seed = (Math.imul(seed, 31) + 7) >>> 0;
    const options = [...picked];
    options.splice(pos, 0, c.term);
    out.push({
      q: { [lang]: `${t(lang, 'fill')} “${blank(sentences[c.si], c.term)}”` },
      options: options.map((o) => ({ [lang]: shown.get(o) || o })),
      answer: pos,
      why: sentences[c.si],
      gen: true,
    });
    usedS.add(c.si);
    usedT.add(c.term);
  }
  return out;
}
