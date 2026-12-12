// A correction card mutes the mic while the coach says the word, then listens
// only for that word. A reader who carries on reading through the card used
// to be lost: tapping "skip" left the pointer at the next word while the
// reader was several words on, so card followed card ("the Constitution",
// "reminds", "even" ...) and the reading never finished. The time a card is
// open now counts as a deaf gap, and reading on is followed from where the
// reader really is. One real misreading per reading, every English passage.
// Words read while the coach speaks are never heard; the recogniser keeps what
// is said after the mic comes back (tests/recognizer.test.mjs, "after the card").
import { Aligner } from '../src/lib/aligner.js';
import { tokenize, STOPWORDS, isLatin } from '../src/lib/text.js';
import { DICT, GLOBAL_ALTS } from '../src/data/dictionary.js';
import { PASSAGES } from '../src/data/passages.js';
const KNOWN = new Set(['ambedkar', 'india', 'indian', 'gandhi', 'earth']);
const build = (p) => { const tk = tokenize(p.text); return tk.map((t, i) => { const e = DICT[t.norm]; const word = t.display.replace(/^[^\p{L}]+/u, ''); const ss = i === 0 || /[.!?]$/.test(tk[i - 1].display);
  return { ...t, isStop: STOPWORDS.has(t.norm), isDict: !!e, alts: [...(e?.alt || []), ...(GLOBAL_ALTS[t.norm] || [])].map((a) => a.replace(/[\s-]/g, '')), isName: !e && isLatin(t.norm) && (KNOWN.has(t.norm) || (!ss && /^[A-Z]/.test(word) && !STOPWORDS.has(t.norm))) }; }); };
const MUTE = 1500;
function run(p, wrongAt, SKIP) {
  const toks = build(p); const al = new Aligner(toks);
  const said = toks.map((t, i) => (i === wrongAt ? 'banana' : t.norm));
  let now = 1000; const cards = []; let mutedUntil = 0, skipAt = 0; let utt = [];
  const handle = (evs) => evs.forEach((e) => { if (e.type === 'stumble') { cards.push(`${e.index}:${toks[e.index].norm}(${e.reason})`); mutedUntil = now + MUTE; skipAt = now + SKIP; utt = []; } });
  for (let i = 0; i < said.length; i++) {
    now += 400;
    if (al.mode === 'hint' && now >= skipAt) { al.skip(now); utt = []; mutedUntil = 0; } // skip unmutes at once
    if (now < mutedUntil) { utt = []; continue; } // heard nothing while the coach talks
    utt.push(said[i]);
    if (al.mode === 'hint') { if (utt.length >= 3 || /[.,;]$/.test(toks[i].display)) { const evs = al.final(utt, now); utt = []; handle(evs); } continue; }
    handle(al.interim(utt, now).events);
    handle([al.tick(now, { interimActive: true, stallMs: 6500 })].filter(Boolean));
    if (/[.,;]$/.test(toks[i].display) && al.mode === 'read') { handle(al.final(utt, now += 200)); utt = []; }
  }
  if (utt.length && al.mode === 'read') handle(al.final(utt, now += 300));
  // the reader has finished and waits; cards that open now get skipped too
  for (let k = 0; k < 30 && !al.done; k++) { now += 1000; if (al.mode === 'hint' && now >= skipAt) al.skip(now); else if (al.mode === 'read') handle([al.tick(now, { stallMs: 6500 })].filter(Boolean)); }
  return { cards, done: al.done, red: toks.map((t, j) => (/missed|skipped/.test(al.status[j]) ? t.norm : null)).filter(Boolean) };
}

let fails = 0;
for (const SKIP of [800, 2500, 5000, 60000]) { // tap skip at once, soon, later, or never (read on)
  let n = 0, cards = 0, chains = 0, unfinished = 0; const bad = [];
  for (const q of PASSAGES.filter((x) => x.lang === 'en')) {
    build(q).forEach((t, j) => {
      if (j < 3 || t.isStop || t.isName || t.norm.length < 4 || j % 3) return;
      const r = run(q, j, SKIP); n++; cards += r.cards.length;
      if (r.cards.length > 1) chains++;
      if (!r.done) unfinished++;
      if (r.cards.length > 1 || !r.done) bad.push(`${q.id} "${t.norm}": ${r.cards.join(' ')}${r.done ? '' : ' (unfinished)'}`);
    });
  }
  const ok = !chains && !unfinished;
  if (!ok) fails++;
  console.log(`${ok ? 'OK ' : 'BAD'} skip after ${SKIP / 1000}s: ${n} readings, cards ${(cards / n).toFixed(2)} each, card chains ${chains}, unfinished ${unfinished}`);
  bad.slice(0, 5).forEach((b) => console.log('   ' + b));
}
// After saying the card's word, the reader carries on from where they had got
// to before the card opened (iPhone: "material" card raised on "a attracts
// objects made of"; then "material", then "made of iron"): the words in
// between were read, not skipped, and must not open another card.
{
  const toks = build(PASSAGES.find((x) => x.id === 'c6-magnets'));
  const mat = toks.findIndex((t) => t.norm === 'material');
  const go = (after) => {
    const al = new Aligner(toks); let now = 1000; const evs = [];
    al.final('a magnet is a'.split(' '), now += 1500);
    al.stumble(mat, 'struggling', 'attracts', now, []);
    al.final(['material'], now += 4000);
    evs.push(...al.final(after.split(' '), now += 1500));
    return { cards: evs.filter((e) => e.type === 'stumble').map((e) => toks[e.index].norm), red: toks.slice(0, 16).map((t, j) => (/missed|skipped/.test(al.status[j]) ? t.norm : null)).filter(Boolean), rec: al.status[mat] };
  };
  for (const [after, wantRed] of [['made of iron nickel and cobalt', []], ['nickel and cobalt every magnet', []], ['that attracts objects made of iron', []], ['made of iron cobalt every magnet', ['nickel']]]) {
    const r = go(after);
    const ok = r.rec === 'recovered' && !r.cards.length && JSON.stringify(r.red) === JSON.stringify(wantRed);
    if (!ok) fails++;
    console.log(`${ok ? 'OK ' : 'BAD'} recovered card, then "${after}": cards [${r.cards}] red [${r.red}] (want [${wantRed}])`);
  }
}

console.log(fails ? '\nREADING ON THROUGH A CARD FAILED' : '\nREADING ON THROUGH A CARD PASSES');
process.exit(fails ? 1 : 0);
