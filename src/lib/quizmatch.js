// Match a spoken answer (in English or an Indian language) to one of the options.
import { STOPWORDS, isLatin, norm, phoneticKey, similarity, skeleton, spokenWords } from './text.js';

const ORDINALS = [
  ['first', 'one', '1', 'a', 'option a', 'पहला', 'पहले', 'पहली', 'एक', 'ए', 'ಮೊದಲ', 'ಮೊದಲನೆಯದು', 'ಒಂದು', 'ಎ', 'முதல்', 'முதலாவது', 'ஒன்று', 'ஏ', 'প্রথম', 'প্রথমটা', 'এক', 'এ'],
  ['second', 'two', '2', 'b', 'bee', 'दूसरा', 'दूसरे', 'दूसरी', 'दो', 'बी', 'ಎರಡನೆಯದು', 'ಎರಡನೇ', 'ಎರಡು', 'ಬಿ', 'இரண்டாவது', 'இரண்டு', 'பி', 'দ্বিতীয়', 'দ্বিতীয়টা', 'দুই', 'বি'],
  ['third', 'three', '3', 'c', 'see', 'तीसरा', 'तीसरे', 'तीसरी', 'तीन', 'सी', 'ಮೂರನೆಯದು', 'ಮೂರನೇ', 'ಮೂರು', 'ಸಿ', 'மூன்றாவது', 'மூன்று', 'சி', 'তৃতীয়', 'তৃতীয়টা', 'তিন', 'সি'],
];

// function words that appear in many options and carry no meaning on their own
const EXTRA_STOP = new Set(['मैं', 'यह', 'वह', 'वे', 'उत्तर', 'है', 'हैं', 'होता', 'answer', 'option', 'think', 'its', 'the', 'is', 'they', 'it',
  'ವಿಕಲ್ಪ', 'ಉತ್ತರ', 'ಅದು', 'ಇದು', 'ಅವು', 'ಮತ್ತು', 'பதில்', 'அது', 'இது', 'அவை', 'மற்றும்',
  'উত্তর', 'ঠিক', 'এটি', 'এটা', 'যায়', 'করে', 'হয়', 'ও', 'এবং', 'তারা', 'এগুলো']);

// Shared endings ("-ಗಳಲ್ಲಿ", "-ination") make different words look alike, so
// compare what is left once the common ending is removed.
function stemSim(a, b) {
  const A = Array.from(a), B = Array.from(b);
  let k = 0;
  while (k < A.length && k < B.length && A[A.length - 1 - k] === B[B.length - 1 - k]) k++;
  const s = similarity(a, b);
  if (k < 2 || k >= A.length || k >= B.length) return s;
  return Math.min(s, similarity(A.slice(0, A.length - k).join(''), B.slice(0, B.length - k).join('')));
}

function termHit(term, words) {
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const cands = words[i + 1] ? [w, w + words[i + 1]] : [w];
    for (const cand of cands) {
      if (cand === term) return 1;
      let s = stemSim(term, cand);
      if (isLatin(term) && phoneticKey(term) === phoneticKey(cand) && similarity(term, cand) >= 0.6) s = Math.max(s, 0.9);
      else if (!isLatin(term) && skeleton(term) === skeleton(cand)) s = Math.max(s, 0.92);
      const shorter = Array.from(term.length < cand.length ? term : cand).length, longer = Math.max(Array.from(term).length, Array.from(cand).length);
      if (shorter >= 3 && shorter / longer >= 0.55 && (term.startsWith(cand) || cand.startsWith(term))) s = Math.max(s, 0.82);
      best = Math.max(best, s);
    }
  }
  return best;
}

const NEGATIONS = new Set(['not', 'no', 'never', 'नहीं', 'न', 'ಇಲ್ಲ', 'ಇಲ್ಲದೆ', 'இல்லை', 'না', 'নয়']);
const termsOf = (phrase) => [...new Set(String(phrase).replace(/\(.*?\)/g, ' ').split(/\s+/).map(norm))]
  .filter((t) => t && (NEGATIONS.has(t) || (!STOPWORDS.has(t) && !EXTRA_STOP.has(t) && Array.from(t).length >= 2)));

export function matchAnswer(transcript, question, lang) {
  const words = spokenWords(transcript);
  if (!words.length) return null;

  // Score each phrasing of an option on its own (its text in the quiz
  // language, its English text, a bracketed alternative, or a keyword) and
  // keep the best, so synonyms never dilute a correct answer.
  const scores = question.options.map((opt, i) => {
    const kw = question.kw?.[i] || {};
    const bracket = String(opt[lang] || '').match(/\((.*?)\)/)?.[1];
    const phrases = [opt[lang], opt.en, bracket].filter(Boolean).map(termsOf).filter((t) => t.length);
    let best = 0;
    phrases.forEach((terms) => {
      const hit = terms.reduce((a, t) => a + (termHit(t, words) >= 0.74 ? 1 : 0), 0);
      best = Math.max(best, hit / terms.length);
    });
    [...(kw[lang] || []), ...(kw.en || [])].map(norm).forEach((k) => { if (k && termHit(k, words) >= 0.8) best = Math.max(best, 1); });
    return best;
  });

  let best = 0;
  scores.forEach((s, i) => { if (s > scores[best]) best = i; });
  const sorted = [...scores].sort((a, b) => b - a);
  const confident = sorted[0] >= 0.5 && sorted[0] - (sorted[1] || 0) >= 0.25;
  if (confident) return { index: best, score: sorted[0], confident, via: 'content', scores };

  // "B", "option two", "the second one", "दूसरा", "ಎರಡನೆಯದು"…
  const bare = words.filter((w) => !['option', 'answer', 'the', 'one', 'is', 'it', 'its', 'ऑप्शन', 'विकल्प', 'उत्तर', 'वाला', 'ವಿಕಲ್ಪ', 'ಆಯ್ಕೆ', 'விடை', 'বিকল্প'].includes(w));
  const pickWord = bare.length === 1 ? bare[0] : words.length === 1 ? words[0] : null;
  if (pickWord) {
    for (let i = 0; i < question.options.length; i++) if (ORDINALS[i]?.includes(pickWord)) return { index: i, score: 1, confident: true, via: 'ordinal', scores };
  }
  return { index: best, score: sorted[0], confident: false, via: 'content', scores };
}
