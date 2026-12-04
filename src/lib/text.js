// Text utilities: tokenising passages, normalising recogniser output, and
// accent-tolerant fuzzy matching (Latin and Indic scripts).

const PUNCT = /[।॥.,!?;:"“”‘’'()[\]{}«»…/\\*_~`|<>@#$%^&+=]/g;
const ZW = /[​-‍﻿]/g;

export const isLatin = (s) => /[a-z]/i.test(s);

export function norm(word) {
  return String(word || '')
    .normalize('NFC')
    .replace(ZW, '')
    .toLowerCase()
    .replace(PUNCT, '')
    .replace(/[‐-―-]/g, '')
    .trim();
}

// Split a passage into display tokens. Hyphenated words become separate
// tokens (recognisers return "by product" for "by-product").
export function tokenize(text) {
  const out = [];
  String(text).split(/\s+/).filter(Boolean).forEach((chunk) => {
    const parts = chunk.split(/[‐-―-]+/).filter((p) => p.length);
    if (!parts.some((p) => norm(p))) { // stray punctuation such as an em dash
      if (out.length) out[out.length - 1].display += ` ${chunk}`;
      return;
    }
    const real = parts.filter((p) => norm(p));
    real.forEach((p, i) => {
      const last = i === real.length - 1;
      out.push({ display: last ? p : `${p}-`, norm: norm(p), joinNext: !last });
    });
  });
  return out;
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function numberToWords(n) {
  n = Number(n);
  if (!Number.isFinite(n) || n < 0 || n > 999999) return [String(n)];
  if (n < 20) return [ONES[n]];
  if (n < 100) return [TENS[Math.floor(n / 10)], ...(n % 10 ? [ONES[n % 10]] : [])];
  if (n < 1000) return [ONES[Math.floor(n / 100)], 'hundred', ...(n % 100 ? numberToWords(n % 100) : [])];
  return [...numberToWords(Math.floor(n / 1000)), 'thousand', ...(n % 1000 ? numberToWords(n % 1000) : [])];
}

// Recogniser transcript → array of normalised words.
export function spokenWords(transcript) {
  const words = [];
  String(transcript || '').split(/\s+/).forEach((raw) => {
    raw.split(/[-‐-―]/).forEach((piece) => {
      const w = norm(piece);
      if (!w) return;
      if (/^\d+$/.test(w)) words.push(w); // digits kept; aligner expands when needed
      else if (/^\d+(st|nd|rd|th)$/.test(w)) words.push(w.replace(/\D/g, ''));
      else words.push(w);
    });
  });
  return words;
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  const A = Array.from(a), B = Array.from(b);
  if (!A.length) return B.length;
  if (!B.length) return A.length;
  let prev = Array.from({ length: B.length + 1 }, (_, i) => i);
  for (let i = 1; i <= A.length; i++) {
    const cur = [i];
    for (let j = 1; j <= B.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[B.length];
}

export const similarity = (a, b) => {
  const len = Math.max(Array.from(a).length, Array.from(b).length);
  return len ? 1 - levenshtein(a, b) / len : 1;
};

// Jaro-Winkler similarity (0..1). Kinder than Levenshtein to recogniser
// spellings that keep the start of a word ("sunlit" for "sunlight").
export function jaroWinkler(a, b) {
  const A = Array.from(a || ''), B = Array.from(b || '');
  if (!A.length && !B.length) return 1;
  if (!A.length || !B.length) return 0;
  const win = Math.max(0, Math.floor(Math.max(A.length, B.length) / 2) - 1);
  const aHit = new Array(A.length).fill(false), bHit = new Array(B.length).fill(false);
  let m = 0;
  for (let i = 0; i < A.length; i++) {
    for (let j = Math.max(0, i - win); j < Math.min(B.length, i + win + 1); j++) {
      if (bHit[j] || A[i] !== B[j]) continue;
      aHit[i] = bHit[j] = true; m++; break;
    }
  }
  if (!m) return 0;
  let half = 0, k = 0;
  for (let i = 0; i < A.length; i++) {
    if (!aHit[i]) continue;
    while (!bHit[k]) k++;
    if (A[i] !== B[k]) half++;
    k++;
  }
  const jaro = (m / A.length + m / B.length + (m - half / 2) / m) / 3;
  let prefix = 0;
  while (prefix < 4 && prefix < A.length && prefix < B.length && A[prefix] === B[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

// The fuzzy score the reading pointer uses to keep track of where the student
// is: the better of Levenshtein similarity and Jaro-Winkler.
export const FUZZY_THRESHOLD = 0.7;
export const fuzzy = (a, b) => (a === b ? 1 : Math.max(similarity(a, b), jaroWinkler(a, b)));

// Accent-tolerant phonetic key for English: merges sounds that Indian English
// speakers and recognisers commonly swap (v/w, th/t/d, z/j, ph/f, sh/s…).
export function phoneticKey(w) {
  if (!isLatin(w)) return skeleton(w);
  return w
    .replace(/^kn/, 'n').replace(/^wr/, 'r').replace(/^ps/, 's')
    .replace(/ph/g, 'f').replace(/gh/g, '').replace(/ck/g, 'k').replace(/sch/g, 'sk')
    .replace(/ch/g, 'k').replace(/sh/g, 's').replace(/th/g, 't').replace(/dh/g, 'd')
    .replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/x/g, 'ks')
    .replace(/g(?=[eiy])/g, 'j').replace(/w/g, 'v').replace(/z/g, 'j').replace(/y/g, 'i')
    .replace(/d$/, 't').replace(/(.)\1+/g, '$1')
    .replace(/[aeiou]+/g, 'a').replace(/a$/, '');
}

// For Indic scripts: strip vowel signs, nasal marks and viramas, leaving the
// consonant skeleton. Tolerates matra/anusvara variations in recogniser output.
export function skeleton(w) {
  return w.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
}

export const STOPWORDS = new Set(('a an the of to in on at is are was were am be been and or but for it its as by with this that these those from has have had they them their we our us he she his her him i you your my me so do does did not no can will would could should shall may might must if then than there here who whom which what when where why how all any each also very just into onto over under up out off about only such too').split(' '));
STOPWORDS.add('है'); STOPWORDS.add('हैं'); STOPWORDS.add('का'); STOPWORDS.add('की'); STOPWORDS.add('के'); STOPWORDS.add('में'); STOPWORDS.add('और'); STOPWORDS.add('से'); STOPWORDS.add('को'); STOPWORDS.add('पर'); STOPWORDS.add('ने'); STOPWORDS.add('भी');

export const FILLERS = new Set(['um', 'umm', 'uh', 'uhh', 'hmm', 'hm', 'ah', 'er', 'erm', 'mm', 'mmm', 'huh', 'अं', 'हम्म', 'उम']);

const HOMOPHONE_GROUPS = [
  ['to', 'two', 'too', '2'], ['their', 'there', 'theyre'], ['right', 'write'], ['sea', 'see'],
  ['new', 'knew'], ['know', 'no'], ['hear', 'here'], ['whole', 'hole'], ['son', 'sun'], ['weather', 'whether'],
  ['where', 'wear'], ['by', 'buy', 'bye'], ['for', 'four', '4', 'fore'], ['one', 'won', '1'], ['eight', 'ate', '8'],
  ['our', 'hour'], ['flour', 'flower'], ['peace', 'piece'], ['plain', 'plane'], ['rain', 'reign'], ['road', 'rode'],
  ['tail', 'tale'], ['week', 'weak'], ['wood', 'would'], ['made', 'maid'], ['meet', 'meat'], ['pair', 'pear'],
  ['cell', 'sell'], ['sail', 'sale'], ['principal', 'principle'], ['steel', 'steal'], ['blew', 'blue'], ['red', 'read'],
  ['seen', 'scene'], ['tide', 'tied'], ['grown', 'groan'], ['hare', 'hair'], ['bare', 'bear'], ['through', 'threw'],
  ['allowed', 'aloud'], ['minor', 'miner'], ['sow', 'so', 'sew'], ['poles', 'polls'], ['root', 'route'], ['roots', 'routes'],
  ['three', '3'], ['five', '5'], ['six', '6'], ['seven', '7'], ['nine', '9'], ['ten', '10'], ['tonne', 'ton'],
  ['hooke', 'hook'], ['curd', 'card'], ['kheda', 'khera', 'kaira'],
];
const HOMO = new Map();
HOMOPHONE_GROUPS.forEach((g) => g.forEach((w) => HOMO.set(w, g)));
export const homophone = (a, b) => HOMO.has(a) && HOMO.get(a).includes(b);

// Rough written-syllable split for words not in the dictionary (custom text).
export function syllabify(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!isLatin(w) || w.length <= 4) return word;
  const parts = w.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?![aeiouy]))?/g) || [w];
  const joined = parts.join('');
  if (joined.length < w.length) parts[parts.length - 1] += w.slice(joined.length);
  // merge a trailing silent "e" chunk
  if (parts.length > 1 && /^[^aeiouy]*e$/.test(parts[parts.length - 1])) parts[parts.length - 2] += parts.pop();
  return parts.join('·');
}

export const wordCount = (text) => String(text).trim().split(/\s+/).filter(Boolean).length;
