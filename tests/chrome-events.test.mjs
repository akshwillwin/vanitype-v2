// Drives the REAL Recognizer + Aligner with SpeechRecognition events shaped the
// way Chrome actually sends them, not an idealised single growing result:
//   split        live text arrives as a stable result plus an unstable tail
//   early-final  Chrome finalises the stable part while the tail is still live
//   session-end  Chrome ends the session mid-phrase and never finalises it
//   reread       the student goes back and re-reads two words
// A perfect reading must give zero hints and zero skipped words in every style,
// and a real misreading of a tricky word must still open a hint.

class MockRec {
  static last = null;
  constructor() { MockRec.last = this; this.results = []; }
  start() { this.onstart?.(); }
  abort() { this.onend?.(); }
  stop() { this.onend?.(); }
}
globalThis.window = { SpeechRecognition: MockRec };
let CLOCK = 1e12;
Date.now = () => CLOCK; // virtual time, so sessions last as long as the reading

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

function run(p, style, wrong = null) {
  const toks = build(p);
  const al = new Aligner(toks);
  let now = 1000;
  const hints = [];
  const handle = (evs) => evs.forEach((e) => { if (e.type === 'stumble') { hints.push({ index: e.index, heard: e.heard }); al.skip(now); } });
  const rec = new Recognizer({
    onInterim: (w) => handle(al.interim(w, now).events),
    onFinal: (w) => handle(al.final(w, now)),
  });
  rec.start();
  let mr = MockRec.last;
  const send = () => { CLOCK = 1e12 + now; mr.onresult({ resultIndex: 0, results: mr.results }); };

  const words = toks.map((t, i) => (wrong && i === wrong.index ? wrong.word : t.norm));
  const phrases = [];
  let cur = [];
  toks.forEach((t, i) => { cur.push(words[i]); if (cur.length >= 8 || /[.,;!?।]$/.test(t.display)) { phrases.push(cur); cur = []; } });
  if (cur.length) phrases.push(cur);

  phrases.forEach((orig, pi) => {
    let ph = orig;
    if (style === 'reread' && ph.length >= 5 && pi % 2 === 0) ph = [...ph.slice(0, 4), ...ph.slice(2, 4), ...ph.slice(4)];
    const base = mr.results.length;
    const lead = base ? ' ' : '';
    const splitAt = (k) => Math.max(1, k - 2);
    for (let k = 1; k <= ph.length; k++) {
      now += 300;
      mr.results.length = base;
      if (style === 'reread' || k < 3) mr.results.push(R(lead + ph.slice(0, k).join(' '), false));
      else mr.results.push(R(lead + ph.slice(0, splitAt(k)).join(' '), false), R(` ${ph.slice(splitAt(k), k).join(' ')}`, false));
      send();
      handle([al.tick(now, { interimActive: true })].filter(Boolean));
      if (style === 'early-final' && k === ph.length - 1 && k >= 4) {
        mr.results.length = base;
        mr.results.push(R(lead + ph.slice(0, splitAt(k)).join(' '), true), R(` ${ph.slice(splitAt(k), k).join(' ')}`, false));
        send();
      }
    }
    now += 400;
    if (style === 'session-end' && pi % 3 === 2) {
      CLOCK = 1e12 + now;
      mr.onend(); // Chrome stops with the phrase still live
      mr = MockRec.last;
    } else {
      const firstLive = mr.results.findIndex((r) => !r.isFinal);
      if (firstLive >= 0) {
        const already = mr.results.slice(base, firstLive).map((r) => r[0].transcript.trim()).join(' ');
        const rest = ph.slice(already ? already.split(' ').length : 0);
        mr.results = [...mr.results.slice(0, firstLive), R((firstLive ? ' ' : '') + rest.join(' '), true)];
        send();
      }
    }
    handle([al.tick(now += 1500, {})].filter(Boolean));
  });
  rec.stop();
  return { al, hints };
}

const STYLES = ['split', 'early-final', 'session-end', 'reread'];
const english = PASSAGES.filter((p) => p.lang === 'en');
let bad = 0;

for (const style of STYLES) {
  let falseHints = 0, skipped = 0, unfinished = 0, missedMistakes = 0;
  for (const p of english) {
    const { al, hints } = run(p, style);
    const s = al.stats();
    falseHints += hints.length; skipped += s.skipped; if (!al.done) unfinished++;
    if (hints.length || s.skipped || !al.done) console.log(`  BAD ${style} ${p.id}: hints=${hints.map((h) => `${al.tokens[h.index].norm}←"${h.heard ?? ''}"`).join(', ')} skipped=${s.skipped} done=${al.done}`);

    // a real misreading of the first tricky word must still be caught
    const di = al.tokens.findIndex((t, i) => t.isDict && i > 2);
    if (di >= 0) {
      const m = run(p, style, { index: di, word: 'banana' });
      if (!m.hints.some((h) => h.index === di)) { missedMistakes++; console.log(`  BAD ${style} ${p.id}: misread "${al.tokens[di].norm}" was not caught`); }
    }
  }
  const ok = !falseHints && !skipped && !unfinished && !missedMistakes;
  if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} ${style.padEnd(12)} false hints=${falseHints} skipped=${skipped} unfinished=${unfinished} missed mistakes=${missedMistakes}`);
}

console.log(bad ? `\n${bad} STYLE(S) FAILED` : '\nALL CHROME EVENT SHAPES PASS');
process.exit(bad ? 1 : 0);
