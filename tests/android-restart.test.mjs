// Android Chrome ends a recognition session after almost every phrase, and the
// microphone is deaf until the next session's audio starts (the "beep" gap,
// ~0.3-1.5 s). Words the child reads in that gap are never heard. Drives the
// REAL Recognizer + Aligner with sessions shaped that way:
//   per phrase: audiostart → growing interim → final → audioend → end → restart
//   the first `lost` words after each restart are spoken into the gap
// Words lost to a restart gap are the browser's fault, not the child's: no
// correction card, no "skipped" mark. A genuine skip mid-session, and a real
// misreading of a tricky word, must still be caught. Short sessions that heard
// speech must restart at once (no back-off delay).
class MockRec {
  static last = null;
  static count = 0;
  constructor() { MockRec.last = this; MockRec.count++; this.results = []; }
  start() { this.onstart?.(); }
  abort() { this.onend?.(); }
  stop() { this.onend?.(); }
}
globalThis.window = { SpeechRecognition: MockRec };
let CLOCK = 1e12;
Date.now = () => CLOCK;
const pending = [];
globalThis.setTimeout = (fn, ms) => { pending.push({ fn, ms }); return pending.length; }; // a back-off would show up here

const { Recognizer } = await import('../src/lib/recognizer.js');
const { Aligner } = await import('../src/lib/aligner.js');
const { tokenize, STOPWORDS, isLatin } = await import('../src/lib/text.js');
const { DICT, GLOBAL_ALTS } = await import('../src/data/dictionary.js');
const { PASSAGES } = await import('../src/data/passages.js');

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
const R = (text, isFinal) => { const r = [{ transcript: text }]; r.isFinal = isFinal; return r; };
const PER_WORD = 400; // ms, a child reading ~150 wpm

// lost: words read into each restart gap; skipAt: a genuine skip mid-session
// (index of a word the child really leaves out); wrong: a real misreading
function run(p, { lost = 2, skipAt = -1, wrong = null, phraseLen = null } = {}) {
  const toks = build(p);
  const al = new Aligner(toks);
  let now = 1000;
  const hints = [];
  const handle = (evs) => evs.forEach((e) => { if (e.type === 'stumble') { hints.push({ index: e.index, heard: e.heard, reason: e.reason }); al.skip(now); } });
  const errors = [];
  const rec = new Recognizer({
    onError: (c) => errors.push(c),
    onInterim: (w) => handle(al.interim(w, now).events),
    onFinal: (w) => handle(al.final(w, now)),
    onRestart: (gapMs) => al.noteGap?.(gapMs, now),
  });
  pending.length = 0;
  rec.start();
  let mr = MockRec.last;
  const sync = () => { CLOCK = 1e12 + now; };
  sync(); mr.onaudiostart?.();
  const words = toks.map((t, i) => (wrong && i === wrong.index ? wrong.word : t.norm));
  let i = 0, phrase = 0, gapLost = 0;
  while (i < words.length) {
    // one Android session: a phrase of 4-7 words, then Chrome ends it
    const len = phraseLen || 4 + (phrase++ % 4);
    const said = [];
    for (let k = 0; k < len && i < words.length; k++, i++) {
      now += PER_WORD;
      if (i === skipAt) continue; // the child really skips this word
      said.push(words[i]);
      mr.results = [R(said.join(' '), false)];
      sync(); mr.onresult({ resultIndex: 0, results: mr.results });
      handle([al.tick(now, { interimActive: true })].filter(Boolean));
    }
    if (said.length) { mr.results = [R(said.join(' '), true)]; sync(); mr.onresult({ resultIndex: 0, results: mr.results }); }
    // the session ends; the child keeps reading into the deaf gap
    now += 150; sync(); mr.onaudioend?.(); mr.onend();
    const next = MockRec.last;
    if (next === mr) break; // did not restart at once
    mr = next;
    const gapWords = Math.min(lost, words.length - i);
    i += gapWords; gapLost += gapWords;
    now += gapWords * PER_WORD + 100; sync();
    if (process.env.TRACE === p.id) console.log(`  restart: gap ${gapWords} word(s) up to #${i - 1}; cursor ${al.cursor}`);
    mr.onaudiostart?.(); // audio flows again
    handle([al.tick(now, {})].filter(Boolean));
  }
  now += 1500; handle([al.tick(now, {})].filter(Boolean));
  const gaveUp = !rec.want;
  rec.stop();
  if (process.env.TRACE === p.id) { // TRACE=<passage id> prints where it went wrong
    console.log(toks.map((t, k) => (al.status[k] === 'correct' ? t.norm : `[${t.norm}:${al.status[k]}${al.heard[k] ? `←${al.heard[k]}` : ''}]`)).join(' '));
    console.log('hints', JSON.stringify(hints), 'lost', lost, wrong ? `wrong ${JSON.stringify(wrong)}` : '', skipAt >= 0 ? `skipAt ${skipAt}` : '');
  }
  return { al, hints, gapLost, backoffs: pending.length, gaveUp, errors };
}

const english = PASSAGES; // every reading language
let bad = 0;
for (const lost of [1, 2, 3]) {
  let falseHints = 0, skipped = 0, unfinished = 0, backoffs = 0, lostWords = 0;
  for (const p of english) {
    const r = run(p, { lost });
    const s = r.al.stats();
    falseHints += r.hints.length; skipped += s.skipped; lostWords += r.gapLost; backoffs += r.backoffs;
    if (!r.al.done) unfinished++;
    if (r.hints.length || s.skipped || !r.al.done) console.log(`  BAD lost=${lost} ${p.id}: hints=${r.hints.map((h) => `${r.al.tokens[h.index].norm}(${h.reason})`).join(', ')} skipped=${s.skipped} done=${r.al.done} cursor=${r.al.cursor}/${r.al.n}`);
  }
  const ok = !falseHints && !skipped && !unfinished && !backoffs;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} ${lost} word(s) lost per restart (${lostWords} in all): false hints=${falseHints} marked skipped=${skipped} unfinished=${unfinished} restart delays=${backoffs}`);
}

// Young readers often say 2 words and pause: Android sessions under 1.5 s.
// They heard speech, so they must restart at once, never back off or give up.
{
  let delays = 0, gaveUp = 0, unfinished = 0, falseHints = 0;
  for (const p of english) {
    const r = run(p, { lost: 1, phraseLen: 2 });
    delays += r.backoffs; if (r.gaveUp || r.errors.length) gaveUp++; if (!r.al.done) unfinished++; falseHints += r.hints.length;
  }
  const ok = !delays && !gaveUp && !unfinished;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} short 2-word sessions: restart delays=${delays} gave up listening=${gaveUp} unfinished=${unfinished} (false hints=${falseHints})`);
}

// real mistakes are still caught on Android
let missedMisreads = 0, missedSkips = 0, tried = 0;
for (const p of english) {
  const toks = build(p);
  // where mistakes can be heard: 3+ words after a restart, 2+ before the next
  const midOf = (lost) => { const m = new Set(); for (let i = 0, ph = 0; i < toks.length; ph++) { const len = 4 + (ph % 4); for (let k = 3; k < len - 2; k++) m.add(i + k); i += len + lost; } return m; };
  // a misreading the mic can hear: not inside (or at the edge of) a deaf gap
  const mid2 = midOf(2);
  const di = toks.findIndex((t, i) => t.isDict && i > 2 && mid2.has(i));
  if (di >= 0) {
    const r = run(p, { lost: 2, wrong: { index: di, word: 'banana' } });
    if (!r.hints.some((h) => h.index === di) && r.al.status[di] !== 'skipped') { missedMisreads++; console.log(`  BAD ${p.id}: misread "${toks[di].norm}" not caught`); }
  }
  // a genuine skip of a tricky word in the MIDDLE of a session: at least 3
  // words after a restart and 2 before the next. (Right after a restart a lost
  // word and a skip cannot be told apart, and the student gets the benefit.)
  const mid = midOf(1);
  const si = toks.findIndex((t, i) => t.isDict && i > 8 && mid.has(i));
  if (si >= 0) {
    tried++;
    const r = run(p, { lost: 1, skipAt: si });
    if (!r.hints.some((h) => h.index === si) && r.al.status[si] !== 'skipped') { missedSkips++; console.log(`  BAD ${p.id}: real skip of "${toks[si].norm}" went unnoticed (${r.al.status[si]})`); }
  }
}
console.log(`${missedMisreads ? 'BAD' : 'OK '} misread tricky words still caught (missed ${missedMisreads})`);
console.log(`${missedSkips ? 'BAD' : 'OK '} real mid-phrase skips of tricky words still caught (missed ${missedSkips} of ${tried})`);
if (missedMisreads || missedSkips) bad++;

console.log(bad ? `\n${bad} ANDROID CHECK(S) FAILED` : '\nANDROID RESTART GAPS PASS');
process.exit(bad ? 1 : 0);
