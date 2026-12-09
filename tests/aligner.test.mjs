import { Aligner } from '../src/lib/aligner.js';
import { tokenize, spokenWords, STOPWORDS, syllabify, jaroWinkler, fuzzy, FUZZY_THRESHOLD } from '../src/lib/text.js';
import { DICT } from '../src/data/dictionary.js';
import { PASSAGES } from '../src/data/passages.js';

const NAMES = new Set(['meena','arjun','priya','ambedkar','champaran','kheda','ahmedabad','kerala','india','mohenjodaro']);
const mk = (text) => { const tk = tokenize(text); return tk.map((t, i) => ({ ...t, isStop: STOPWORDS.has(t.norm), isDict: !!DICT[t.norm], alts: DICT[t.norm]?.alt, isName: NAMES.has(t.norm) || (i > 0 && !/[.!?"”]$/.test(tk[i-1].display) && /^[A-Z]/.test(t.display.replace(/^[^A-Za-z]+/, '')) && !DICT[t.norm]) })); };
let fails = 0;
const check = (name, cond, extra='') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };

// 1. clean read with recogniser quirks
const P7 = PASSAGES.find(p => p.id === 'c7-photo').text;
let a = new Aligner(mk(P7));
const read = (s) => a.feed(spokenWords(s), Date.now());
read('green plants are the only living things that can make their own food');
read('this process is called photo synthesis');
read('the leaves contain a green pigment called chlorophyl which traps energy from sunlight');
check('split word + spelling variant pass', a.status.slice(0, a.cursor).every(s => s === 'correct'), a.status.slice(0,a.cursor).join(','));
read('tiny pores on leaves known as stomata take in carbon dioxide from the air'); // dropped "the"
check('dropped article tolerated', a.mode === 'read' && a.tokens[a.cursor-1].norm === 'air', a.tokens[a.cursor-1]?.norm);
// 2. mispronounced dictionary word triggers hint
read('at the same time the roots absorb water from the soil and send it up to the leaves using sunlight the plant combines water and carbon dioxide to make');
let ev = read('glue');
check('dict word mispronunciation -> stumble', ev.some(e => e.type === 'stumble') && a.mode === 'hint', JSON.stringify(ev));
ev = read('glucose');
check('repeat after hint -> recovered', ev.some(e => e.type === 'recovered') && a.status[a.cursor-1] === 'recovered', JSON.stringify(ev));
// 3. skipping words
ev = read('a simple sugar oxygen is released into the air as a by product');
check('by-product split ok', a.tokens[a.cursor-1].norm === 'product', a.tokens[a.cursor-1]?.norm);
ev = read('which is why plants matter so much to every breathing creature on earth');
check('finish -> done', ev.some(e => e.type === 'done') && a.done, JSON.stringify(ev));
console.log('  stats', JSON.stringify(a.stats()));

// 4. skipped content words / jump ahead
a = new Aligner(mk(P7));
read('green plants are the only living things that can make');
read('food this process is called photosynthesis'); // skipped "their own"
check('jump ahead: stopword passes, content word skipped', a.status[10] === 'correct' && a.status[11] === 'skipped' && a.status[12] === 'correct', a.status.slice(8,14).join(','));

// 5. indian-english accent variants on ordinary words
a = new Aligner(mk('The wind was very gentle so the kite flew slowly over the village.'));
read('the vind was wery gentle so the kite flew slowly over the willage');
check('v/w accent variants pass', a.done && a.stats().accuracy === 100, JSON.stringify(a.stats()) + ' ' + a.status.join(','));

// 6. digits
a = new Aligner(mk('Every magnet has two poles called the north pole and the south pole.'));
read('every magnet has 2 poles called the north pole and the south pole');
check('digit 2 == two', a.done && a.stats().accuracy === 100, a.status.join(','));

// 7. ordinary-word ASR noise followed by fluent reading does not interrupt
a = new Aligner(mk('Tiny pores on the leaves take in air from outside.'));
ev = read('tiny pours on the leaves take in air from outside');
check('homophone pores/pours ok', a.done, a.status.join(',') + JSON.stringify(ev));
a = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'), { strictness: 'strict' });
ev = read('the farmer carried hairy baskets to the market every morning');
check('strict: real misread mid-sentence -> stops at it', a.mode === 'hint' && a.hint.index === 3, a.status.join(',') + JSON.stringify(ev));
a = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'), { strictness: 'strict' });
ev = read('the farmer carried zebra baskets to the market every morning');
check('strict: unrelated word + fluent reading -> red mark, no stop', a.done && a.status[3] === 'skipped', a.status.join(',') + JSON.stringify(ev));

// 8. pause after a wrong ordinary word -> stumble via tick
a = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'), { strictness: 'strict' });
const t0 = Date.now();
a.feed(spokenWords('the farmer carried hello'), t0);
let e2 = a.tick(t0 + 2000, {});
check('strict: pause after wrong word -> stumble on tick', e2 && e2.type === 'stumble' && e2.index === 3, JSON.stringify(e2));

// 8b. default (forgiving): browser mishearings of ORDINARY words never stop a fluent reader
a = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'));
ev = read('the farmer carried hairy baskets to the market every morning');
check('default: misheard ordinary word + fluent reading -> no stop, no red', a.done && a.status[3] === 'correct' && !ev.some(e => e.type === 'stumble'), a.status.join(',') + JSON.stringify(ev));
a = new Aligner(mk('Tiny pores on the leaves are known as stomata.'));
ev = read('tiny pose on the leaves are known as the matter');
check('default: tricky word heard as two words -> still a correction', a.mode === 'hint' && a.tokens[a.hint.index].norm === 'stomata', a.status.join(',') + JSON.stringify(ev));
a = new Aligner(mk('The leaves contain a green pigment called chlorophyll which traps energy from sunlight.'));
ev = read('the leaves contain a green pigment called chlorophyll withdraps energy from sunlight');
check('default: two words heard as one ("withdraps") -> no stop', a.done && !ev.some(e => e.type === 'stumble'), a.status.join(',') + JSON.stringify(ev));
a = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'));
a.feed(spokenWords('the farmer carried hairy'), t0);
e2 = a.tick(t0 + 2000, {});
check('default: pause after a near-miss ordinary word -> taken as said', !e2 && a.status[3] === 'correct' && a.cursor === 4, JSON.stringify(e2) + ' ' + a.cursor);
a = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'));
a.feed(spokenWords('the farmer carried hairy'), t0);
ev = a.feed(spokenWords('baskets to the market'), t0 + 500);
check('default: next batch carries on -> misheard last word accepted, not red', a.status[3] === 'correct' && !ev.some(e => e.type === 'stumble'), a.status.join(',') + JSON.stringify(ev));

// 9. stall
a = new Aligner(mk('Plants need sunlight to make glucose in their leaves.'));
a.feed(spokenWords('plants need sunlight to make'), t0);
e2 = a.tick(t0 + 8000, { stallMs: 6500 });
check('stall -> hint on next word', e2 && e2.type === 'stumble' && e2.reason === 'stalled' && a.tokens[e2.index].norm === 'glucose', JSON.stringify(e2));
ev = a.feed(spokenWords('skip'), t0 + 9000);
check('voice "skip" -> missed', a.status[e2.index] === 'missed' && a.mode === 'read', a.status.join(','));

// 10. Hindi passage
const H = PASSAGES.find(p => p.id === 'hi-ped').text;
a = new Aligner(mk(H));
read('पेड़ हमारे सबसे अच्छे दोस्त है वे हमें छाया फल और लकड़ी देते हैं');
check('Hindi read with है/हैं variance', a.mode === 'read' && a.tokens[a.cursor-1].norm === 'हैं' && a.stats().accuracy === 100, a.status.slice(0,a.cursor).join(','));

// 11. partial attempt at long dict word triggers stumble (demo path)
a = new Aligner(mk(P7));
read('green plants are the only living things that can make their own food this process is called');
ev = read('photo');
const ev2 = a.tick(Date.now() + 2500, {});
check('partial "photo" -> stumble', ev.some(e=>e.type==='stumble') || (ev2 && ev2.type==='stumble'), JSON.stringify(ev) + JSON.stringify(ev2));

// 12. preview
a = new Aligner(mk(P7));
check('preview counts interim matches', a.preview(spokenWords('green plants are the only')) === 5);

// 13. tricky words
a = new Aligner(mk(P7));
read('green plants are the only living things that can make their own food this process is called');
read('photosyn'); a.tick(Date.now()+3000); read('photosynthesis');
console.log('  tricky', JSON.stringify(a.trickyWords()));
check('tricky list has photosynthesis', a.trickyWords().some(x => x.norm === 'photosynthesis' && x.outcome === 'recovered'));

console.log('syllabify:', ['curriculum','organisation','beautiful','comprehension','wonderful'].map(syllabify).join(' | '));
// token sanity across library
for (const p of PASSAGES) { const toks = mk(p.text); const bad = toks.filter(t=>!t.norm); if (bad.length) { console.log('bad tokens in', p.id); fails++; } }
console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');

// ── live (interim) commits ────────────────────────────────────────────────
{
  const a2 = new Aligner(mk(P7));
  const r1 = a2.interim(spokenWords('green'));
  const r2 = a2.interim(spokenWords('green plants are'));
  const r3 = a2.interim(spokenWords('green plants are the only living'));
  check('interim commits as it hears, newest word too when exact', a2.cursor === 6 && r3.preview === 0 && r1.committed === 1, `cursor=${a2.cursor} preview=${r3.preview} ${JSON.stringify([r1,r2])}`);
  const ev = a2.final(spokenWords('green plants are the only living'));
  check('final reconciles without double counting', a2.cursor === 6 && ev.length === 0 && a2.status.slice(0,6).every(x=>x==='correct'), `cursor=${a2.cursor} ${a2.status.slice(0,8).join(',')}`);
  // recogniser revises "photo synthesis" (interim) -> "photosynthesis" (final)
  a2.interim(spokenWords('things that can make their own food this process is called photo'));
  a2.interim(spokenWords('things that can make their own food this process is called photo synthesis the'));
  const ev2 = a2.final(spokenWords('things that can make their own food this process is called photosynthesis the'));
  check('revision between interim and final handled', a2.tokens[a2.cursor-1].norm === 'the' && a2.mode === 'read' && !ev2.length, `${a2.tokens[a2.cursor-1]?.norm} ${a2.mode} ${JSON.stringify(ev2)}`);
  // a wrong attempt at a dictionary word never commits from interim; final raises the hint
  a2.interim(spokenWords('leaves contain a green'));
  a2.interim(spokenWords('leaves contain a green pigment called chloro'));
  a2.interim(spokenWords('leaves contain a green pigment called chloro fun'));
  check('interim never commits a wrong word', a2.tokens[a2.cursor].norm === 'chlorophyll', a2.tokens[a2.cursor]?.norm);
  const ev3 = a2.final(spokenWords('leaves contain a green pigment called chloro fun'));
  check('final raises the stumble', ev3.some(e => e.type === 'stumble') && a2.mode === 'hint', JSON.stringify(ev3));
  console.log(fails ? `\n${fails} FAILED (with live tests)` : '\nALL LIVE PASS');
}

// ── names, accent tier, live red errors ───────────────────────────────────
{
  let b = new Aligner(mk('Every evening she ran up to the terrace with her brother Arjun. The wind was gentle.'));
  b.feed(spokenWords('every evening she ran up to the terrace with her brother origin the wind was gentle'));
  check('name garbled by recogniser passes', b.done && b.status.every(x => x === 'correct'), b.status.join(','));
  b = new Aligner(mk('He first tested this idea in Champaran, where indigo farmers worked.'));
  b.feed(spokenWords('he first tested this idea in champion where indigo farmers worked'));
  check('place name accent passes', b.done && b.stats().accuracy === 100, b.status.join(','));
  b = new Aligner(mk('This process is called photosynthesis.'));
  b.feed(spokenWords('this process is cold'));
  check('accent tier: "cold" for "called"', b.status[3] === 'correct', b.status.join(','));
  // live: red as soon as the student moves past a wrong word
  b = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'), { strictness: 'strict' });
  let r = b.interim(spokenWords('the farmer carried hello baskets'), 1000);
  check('strict live: wrong word turns red immediately', r.error === 3 && !r.events.length && b.cursor === 3, JSON.stringify(r));
  r = b.interim(spokenWords('the farmer carried heavy baskets'), 1100);
  check('live: red clears if the recogniser revises', r.error === null && b.cursor === 5, JSON.stringify(r) + ' ' + b.cursor);
  b = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'), { strictness: 'strict' });
  b.interim(spokenWords('the farmer carried hello baskets'), 1000);
  r = b.interim(spokenWords('the farmer carried hello baskets to the'), 1200);
  check('strict live: correction opens after two more words', r.events.some(e => e.type === 'stumble' && e.index === 3) && b.mode === 'hint', JSON.stringify(r));
  b = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'), { strictness: 'strict' });
  b.interim(spokenWords('the farmer carried hello baskets'), 1000);
  const e2 = b.tick(1800, {});
  check('strict live: correction opens if the red word stays 0.7s', e2 && e2.type === 'stumble' && e2.index === 3, JSON.stringify(e2));
  b = new Aligner(mk(P7));
  r = b.interim(spokenWords('green plants are the only living things that can make their own food this process is called the leaves contain'), 1000);
  check('live: skipped hard word -> correction', r.events.some(e => e.type === 'stumble' && e.reason === 'skipped') && b.tokens[b.hint.index].norm === 'photosynthesis', JSON.stringify(r.events));
  b = new Aligner(mk(P7));
  r = b.interim(spokenWords('green plants are the only living things that can'), 1000);
  check('live: correct reading commits with no red', r.error === null && b.cursor === 9 && r.preview === 0, JSON.stringify(r) + b.cursor);
  // live: re-reading a word or two is never an error (PR #1; v2 commits the
  // exact newest word at once, so the cursor is one further than in v1)
  b = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'));
  r = b.interim(spokenWords('the farmer carried heavy carried heavy baskets to the market'), 1000);
  check('live: re-read words are not red', r.error === null && !r.events.length && b.cursor === 8 && r.preview === 0, JSON.stringify(r) + ' ' + b.cursor);
  // live: an utterance dropped with no final (mic muted) does not poison the next one (PR #1)
  b = new Aligner(mk('The farmer carried heavy baskets to the market every morning.'));
  b.interim(spokenWords('the farmer carried heavy'), 1000);
  b.interim([], 1100);
  let evs = [];
  ['heavy', 'heavy baskets', 'heavy baskets to', 'heavy baskets to the', 'heavy baskets to the market'].forEach((s, k) => { evs.push(...b.interim(spokenWords(s), 1200 + k * 300).events); });
  check('live: dropped utterance is forgotten', !evs.length && b.cursor === 8, JSON.stringify(evs) + ' ' + b.cursor);
  console.log(fails ? `\n${fails} FAILED (names/accent/live)` : '\nALL NAME/ACCENT/LIVE PASS');
}

// ── fuzzy tracking, moving pointer, alternatives ──────────────────────────
{
  const near = (x, y) => Math.abs(x - y) < 0.005;
  check('jaro-winkler: martha/marhta 0.961', near(jaroWinkler('martha', 'marhta'), 0.961), jaroWinkler('martha', 'marhta'));
  check('jaro-winkler: dixon/dicksonx 0.813', near(jaroWinkler('dixon', 'dicksonx'), 0.813), jaroWinkler('dixon', 'dicksonx'));
  check('fuzzy blend takes the better score', fuzzy('carried', 'carry') >= FUZZY_THRESHOLD && fuzzy('heavy', 'zebra') < FUZZY_THRESHOLD);

  const FARM = 'The farmer carried heavy baskets to the market every morning.';
  // tracking is fuzzy, grading of tricky words is not
  let b = new Aligner(mk(P7));
  const glucose = b.tokens.findIndex((t) => t.norm === 'glucose');
  check('tracking never lets "glue" pass for a tricky word', !b.track(b.tokens[glucose], 'glue') && !b.strong(b.tokens[glucose], 'glue'));

  // live: skipping two words does not block the pointer or raise a false hint
  b = new Aligner(mk(FARM));
  let r = b.interim(spokenWords('the farmer carried to the market'), 1000);
  check('live: two skipped words -> pointer moves on, no hint', b.mode === 'read' && !r.events.length && r.error === null && b.status[3] === 'skipped' && b.status[4] === 'skipped' && b.tokens[b.cursor].norm === 'every', JSON.stringify(r) + ' ' + b.status.join(','));
  r = b.interim(spokenWords('the farmer carried to the market every morning'), 1300);
  check('live: then reads to the end', b.done || b.cursor === b.n - 1, b.cursor);

  // live: going back to re-read a sentence is not an error
  b = new Aligner(mk(FARM));
  b.interim(spokenWords('the farmer carried'), 1000);
  r = b.interim(spokenWords('the farmer carried the farmer carried heavy baskets'), 1400);
  check('live: re-reading three words back -> no red, no hint', r.error === null && !r.events.length && b.mode === 'read' && b.tokens[b.cursor - 1].norm === 'baskets', JSON.stringify(r) + ' ' + b.cursor);
  const ev = b.final(spokenWords('the farmer carried the farmer carried heavy baskets to the market'), 1800);
  check('final: re-read utterance reconciles cleanly', !ev.length && b.mode === 'read' && b.status.slice(0, b.cursor).every((x) => x === 'correct'), JSON.stringify(ev) + ' ' + b.status.join(','));

  // feed: a re-read further back than two words no longer counts as a stray
  b = new Aligner(mk(FARM));
  b.feed(spokenWords('the farmer carried heavy baskets to'));
  const ev2 = b.feed(spokenWords('carried heavy baskets to the market'));
  check('feed: re-reading four words back is free', !ev2.length && b.stray === 0 && b.tokens[b.cursor - 1].norm === 'market', JSON.stringify(ev2) + ' stray=' + b.stray);

  // alternatives: the one that lines up with the passage wins over a misheard top guess
  b = new Aligner(mk(FARM));
  const picked = b.choose([spokenWords('the farmer carried hairy baskets'), spokenWords('the farmer carried heavy baskets')]);
  check('alternatives: better-fitting one chosen', picked.join(' ') === 'the farmer carried heavy baskets', picked.join(' '));
  const ev3 = b.final(spokenWords('the farmer carried hairy baskets to the market'), 1000, [
    { words: spokenWords('the farmer carried hairy baskets to the market') },
    { words: spokenWords('the farmer carried heavy baskets to the market') },
  ]);
  check('alternatives: final reads through with no stumble', !ev3.length && b.mode === 'read' && b.status[3] === 'correct', JSON.stringify(ev3) + ' ' + b.status.join(','));
  const top = b.choose([spokenWords('every morning'), spokenWords('every mourning')]);
  check('alternatives: top guess kept when nothing fits clearly better', top.join(' ') === 'every morning', top.join(' '));

  // alternatives in the hint card: any alternative that says the word recovers it
  b = new Aligner(mk(P7));
  b.feed(spokenWords('green plants are the only living things that can make their own food this process is called'));
  b.feed(spokenWords('photo')); b.tick(Date.now() + 3000);
  check('setup: hint open on photosynthesis', b.mode === 'hint' && b.tokens[b.hint.index].norm === 'photosynthesis');
  const ev4 = b.final(spokenWords('photo cynthia'), Date.now(), [spokenWords('photo cynthia'), spokenWords('photosynthesis')]);
  check('alternatives: hint recovered from second alternative', ev4.some((e) => e.type === 'recovered'), JSON.stringify(ev4));

  // misreadings of ordinary words (standard strictness): a different word is
  // marked wrong (no card); a sound-alike passes as misheard
  const live = (al, s) => { const ws = spokenWords(s); let t = Date.now(); let evs = []; for (let k = 1; k <= ws.length; k++) evs = evs.concat(al.interim(ws.slice(0, k), t += 300).events); return evs.concat(al.final(ws, t + 300)); };
  b = new Aligner(mk(P7));
  let ev5 = live(b, 'green plants are the only living banana that can make their own food');
  check('ordinary misread: different word marked wrong, no card', b.status[6] === 'skipped' && b.mode === 'read' && !ev5.some((e) => e.type === 'stumble'), b.status.slice(4, 9).join(','));
  check('ordinary misread: listed for the report', b.trickyWords().some((w) => w.norm === 'things'), JSON.stringify(b.trickyWords()));
  b = new Aligner(mk(P7));
  live(b, 'green plans are the only living things that can make their own food');
  check('ordinary sound-alike ("plans" for "plants") passes', b.status[1] === 'correct', b.status.slice(0, 4).join(','));
  b = new Aligner(mk(P7));
  b.feed(spokenWords('green plants are the only living things that can make their own food'));
  ev5 = b.feed(spokenWords('this banana is called photosynthesis'));
  check('ordinary misread in a final batch: marked wrong, reading goes on', b.status[14] === 'skipped' && b.mode === 'read' && b.tokens[b.cursor - 1].norm === 'photosynthesis', b.status.slice(12, 17).join(','));

  // two words heard as one at the very end ("ownatural lons"): the reading still finishes
  b = new Aligner(mk('The eye has its own natural lens'));
  b.feed(spokenWords('the eye has'));
  const ev6 = live(b, 'its ownatural lons');
  check('end: two words heard as one, reading finishes', b.done && ev6.some((e) => e.type === 'done'), `${b.cursor}/${b.n} ${b.status.join(',')}`);

  console.log(fails ? `\n${fails} FAILED (fuzzy/pointer/alternatives)` : '\nALL FUZZY/POINTER/ALTERNATIVES PASS');
}
process.exitCode = fails ? 1 : 0;
