// ?fast on a demo laptop: the online recogniser sometimes returns nothing for a
// few seconds while the reader carries on, and hears some words as others
// ("on" for "earn", "calves" for "crops"). Replays the words one real session
// heard, with the gaps it had, through the engine the way ?fast drives it:
// no "stalled" card while the mic hears a voice, and a catch-up allowance over
// the unheard words. Requires zero cards and no unheard word marked skipped.
import { Aligner } from '../src/lib/aligner.js';
import { tokenize, STOPWORDS, isLatin } from '../src/lib/text.js';
import { DICT, GLOBAL_ALTS } from '../src/data/dictionary.js';
import { PASSAGES } from '../src/data/passages.js';

let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };
const build = (p) => { const tk = tokenize(p.text); return tk.map((t, i) => { const e = DICT[t.norm]; const word = t.display.replace(/^[^\p{L}]+/u, ''); const ss = i === 0 || /[.!?।:"“”]$/.test(tk[i - 1].display);
  return { ...t, isStop: STOPWORDS.has(t.norm), isDict: !!e, tricky: !!e, alts: [...(e?.alt || []), ...(GLOBAL_ALTS[t.norm] || [])].map((a) => a.replace(/[\s-]/g, '')), isName: !e && isLatin(t.norm) && !ss && /^[A-Z]/.test(word) && !STOPWORDS.has(t.norm) }; }); };

const p = PASSAGES.find((x) => /earn their living/.test(x.text));
const toks = build(p);
// what the recogniser returned, phrase by phrase; null = the reader read
// these words aloud and nothing came back
const session = [
  'in a typical indian village most families',
  null, // "earn"
  'on their living', 'through farming', 'to grow calves', 'crops',
  null, // "a farmer needs four things"
  'the first is land which is limited',
];
const unheard = ['earn', 'a farmer needs four things'];

function run(fast) {
  const a = new Aligner(toks, { strictness: 'standard' });
  let t = 1000, wordsAt = t, cards = [], u = 0;
  const tick = (talking) => {
    let stallMs = 6500;
    if (fast) { stallMs = talking ? 0 : 9000; if (talking && !a.gap && t - wordsAt > 1500) a.noteGap(1, t, { max: 12, end: false, since: wordsAt }); }
    const ev = a.tick(t, { stallMs });
    if (ev?.type === 'stumble') { cards.push(toks[ev.index].norm); a.skip(t); }
  };
  for (const ph of session) {
    if (ph === null) { // reading aloud, nothing recognised: ~400 ms a word
      const n = unheard[u++].split(' ').length;
      for (let k = 0; k < n * 4; k++) { t += 100; tick(true); }
      t += 5000; tick(true); // and the recogniser stays silent a while longer
      continue;
    }
    const ws = ph.split(' ');
    for (let k = 1; k <= ws.length; k++) {
      t += 300; wordsAt = t;
      const r = a.interim(ws.slice(0, k), t);
      r.events.filter((e) => e.type === 'stumble').forEach((e) => { cards.push(toks[e.index].norm); a.skip(t); });
      tick(true);
    }
    t += 400; wordsAt = t;
    a.final(ws, t).filter((e) => e.type === 'stumble').forEach((e) => { cards.push(toks[e.index].norm); a.skip(t); });
  }
  return { a, cards };
}

const before = run(false);
check('replay without ?fast: the recogniser gaps open cards (the bug)', before.cards.length > 0, JSON.stringify(before.cards));
const { a, cards } = run(true);
check('replay with ?fast: no card', cards.length === 0, JSON.stringify(cards));
const at = (w) => toks.findIndex((x) => x.norm === w);
check('pointer caught up to the last word heard', a.cursor === at('limited') + 1, `${a.cursor} ${toks[a.cursor]?.norm}`);
const bad = ['earn', 'farmer', 'needs', 'four', 'things'].filter((w) => a.status[at(w)] !== 'correct');
check('unheard words counted as read, not skipped', bad.length === 0, JSON.stringify(bad.map((w) => `${w}:${a.status[at(w)]}`)));

// Second session: the online recogniser drifted badly ("most families on the
// living room", "my medicines are over"). With ?fast's steady mode an ordinary
// word that never lines up opens no card, and the pointer lines up again as
// soon as a later phrase matches.
function drift(steady, phrases) {
  const a = new Aligner(toks, { strictness: 'standard', quietMisreads: steady, steady });
  let t = 1000; const cards = [];
  const take = (evs) => evs.filter((e) => e.type === 'stumble').forEach((e) => { cards.push(toks[e.index].norm); a.skip(t); });
  for (const ph of phrases) {
    const ws = ph.split(' ');
    for (let k = 1; k <= ws.length; k++) { t += 300; take(a.interim(ws.slice(0, k), t).events); for (let z = 0; z < 3; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev) take([ev]); } }
    t += 400; take(a.final(ws, t));
    for (let z = 0; z < 15; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev) take([ev]); }
  }
  return { a, cards };
}
const heard2 = ['in a typical indian village', 'most families on the living room', 'my medicine', 'my medicines are over', 'the blue club', 'new school tents'];
check('drift without steady mode: a card opens on an ordinary word', drift(false, heard2).cards.length > 0);
const d = drift(true, heard2);
check('drift with ?fast: no card', d.cards.length === 0, JSON.stringify(d.cards));
const d2 = drift(true, [...heard2.slice(0, 3), 'to grow crops a farmer needs four things', 'the first is land']);
check('drift with ?fast: pointer lines up again on a later phrase', d2.cards.length === 0 && d2.a.cursor === at('land') + 1, `${JSON.stringify(d2.cards)} ${toks[d2.a.cursor]?.norm}`);

// Third session: the reader said "grey bar" on purpose for "the Great Bath".
// ?fast checks "Great Bath" as everyday words, not as a hard-to-hear name; two
// words in a row heard as other words, right after a word heard exactly, in a
// final the recogniser was sure of, are a real misread and turn red. One stray
// word ("teeth" for "streets") stays green, and so does an unsure final.
const harappan = PASSAGES.find((x) => /Harappan cities planned/.test(x.text));
const htoks = build(harappan).map((t) => (['great', 'bath'].includes(t.norm) ? { ...t, isName: false } : t));
const hat = (w, from = 0) => htoks.findIndex((x, i) => i >= from && x.norm === w);
function bath(finals, conf) {
  const a = new Aligner(htoks, { strictness: 'standard', quietMisreads: true, steady: true });
  let t = 1000; const cards = [];
  const take = (evs) => evs.filter((e) => e.type === 'stumble').forEach((e) => { cards.push(htoks[e.index].norm); a.skip(t); });
  for (const f of finals) {
    const ws = f.split(' ');
    for (let k = 1; k <= ws.length; k++) { t += 300; take(a.interim(ws.slice(0, k), t).events); }
    const alts = [{ words: ws, text: f }]; if (conf != null) alts.confidence = conf;
    t += 400; take(a.final(ws, t, alts));
    for (let z = 0; z < 15; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev) take([ev]); }
  }
  return { a, cards };
}
const lead = 'more than four thousand years ago people in the harappan cities planned their towns with great care streets were laid out in a grid and many houses were built with baked bricks of the same size covered drains ran along the streets which shows how much these people valued cleanliness in mohenjodaro archaeologists found a large tank';
const gb = hat('great', hat('tank'));
const r1 = bath([lead, 'now call the gray bar'], 0.9);
check('"grey bar" for "Great Bath" is flagged red', r1.a.status[gb] === 'skipped' && r1.a.status[gb + 1] === 'skipped', `${r1.a.status[gb]} ${r1.a.status[gb + 1]}`);
check('"grey bar" opens no card', r1.cards.length === 0, JSON.stringify(r1.cards));
const r2 = bath([lead, 'now called the great bath'], 0.9);
check('"great bath" read right stays green', r2.a.status[gb] === 'correct' && r2.a.status[gb + 1] === 'correct');
const r3 = bath([lead, 'now call the gray bar'], 0.4);
check('an unsure final flags nothing', r3.a.status[gb] === 'correct' && r3.a.status[gb + 1] === 'correct');
const r4 = bath(['more than 4000 years ago people in the harappan cities planned the towns with great care teeth were laid out in a grid'], 0.9);
const red4 = htoks.map((x, i) => (r4.a.status[i] === 'skipped' ? x.norm : null)).filter(Boolean);
check('one stray word ("teeth" for "streets") stays green', red4.length === 0 && r4.cards.length === 0, JSON.stringify(red4) + JSON.stringify(r4.cards));
const d3 = drift(true, heard2);
const red3 = toks.map((x, i) => (d3.a.status[i] === 'skipped' ? x.norm : null)).filter(Boolean);
check('drifting session: nothing turns red', red3.length === 0, JSON.stringify(red3));

const d1 = drift(true, ['in a typical indian village most families', 'on their living', 'through farming', 'to grow calves', 'crops', 'a farmer needs four things']);
const red1 = toks.map((x, i) => (d1.a.status[i] === 'skipped' ? x.norm : null)).filter(Boolean);
check('first session with ?fast: no card, nothing red but the word heard as another ("crops")', d1.cards.length === 0 && red1.every((w) => w === 'crops'), JSON.stringify(red1) + JSON.stringify(d1.cards));

// Fourth session: "yellow" said on purpose for "green". One word that sounds
// nothing like the word, right after a word heard exactly, with the next word
// lining up, turns red. "room" for "through" in the drifting session, with
// nothing after it that fits, stays green (checked above).
const plants = PASSAGES.find((x) => /Green plants are the only living/.test(x.text));
const ptoks = build(plants);
function plant(finals) {
  const a = new Aligner(ptoks, { strictness: 'standard', quietMisreads: true, steady: true });
  let t = 1000;
  for (const f of finals) {
    const ws = f.split(' ');
    for (let k = 1; k <= ws.length; k++) { t += 300; const r = a.interim(ws.slice(0, k), t); r.events.filter((e) => e.type === 'stumble').forEach(() => a.skip(t)); for (let z = 0; z < 3; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev?.type === 'stumble') a.skip(t); } }
    t += 400; a.final(ws, t).filter((e) => e.type === 'stumble').forEach(() => a.skip(t));
    for (let z = 0; z < 15; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev?.type === 'stumble') a.skip(t); }
  }
  return a;
}
const gi = ptoks.findIndex((x, i) => x.norm === 'green' && i > 0);
const leadP = 'green plants are the only living things that can make their own food this process is called photosynthesis the leaves contain';
const p1 = plant([leadP, 'a yellow pigment called chlorophyll which traps energy']);
check('"yellow" for "green" is flagged red', p1.status[gi] === 'skipped', p1.status[gi]);
const p2 = plant([leadP, 'a green pigment called chlorophyll which traps energy']);
check('"green" read right stays green', p2.status[gi] === 'correct');
const p3 = plant(['the only 11 things that can make their own food', 'this process is called photosynthesis', 'the sleeves contain', 'a yellow pikmin called', 'the shaft energy from sunshine']);
const red5 = [...new Set(p3.log.filter((e) => e.type === 'unclear').map((e) => ptoks[e.index].norm))];
check('his session: "green" is the only word flagged as misread', p3.status[gi] === 'skipped' && red5.join() === 'green', JSON.stringify(red5));

// Fifth session (Meena's kite): Google heard "breeze" as "beast", then
// "freeze". ?fast lets a tricky word heard as a near-sounding word pass and
// waits for the final before opening a card; a clearly different word ("tree"
// for "terrace") still opens the correction.
const kite = PASSAGES.find((x) => x.id === 'c2-kite');
const ktoks = build(kite);
function kiteRun(steps) {
  const a = new Aligner(ktoks, { strictness: 'standard', quietMisreads: true, steady: true });
  let t = 1000; const cards = [];
  const take = (evs) => evs.filter((e) => e.type === 'stumble').forEach((e) => { cards.push(ktoks[e.index].norm); a.skip(t); });
  for (const [interims, fin] of steps) {
    for (const iw of interims) { t += 300; take(a.interim(iw.split(' '), t).events); for (let z = 0; z < 3; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev) take([ev]); } }
    t += 400; take(a.final(fin.split(' '), t));
    for (let z = 0; z < 15; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev) take([ev]); }
  }
  return { a, cards };
}
const kat = (w) => ktoks.findIndex((x) => x.norm === w);
const k1 = kiteRun([
  [[], 'meena had a small red kite'],
  [[], 'every evening she ran up to the terrace with her brother arjun'],
  [[], 'the wind was gentle so the kite flew slowly at first'],
  [['then a strong beast'], 'then a strong freeze came and the kite climbed high above the coconut trees'],
]);
check('kite: "beast" then "freeze" for "breeze" opens no card', k1.cards.length === 0 && k1.a.status[kat('breeze')] === 'correct', JSON.stringify(k1.cards) + k1.a.status[kat('breeze')]);
check('kite: "terrace" heard right stays green', k1.a.status[kat('terrace')] === 'correct');
const k3 = kiteRun([[[], 'meena had a small red kite'], [[], 'every evening she ran up to the terrace with her brother arjun'], [[], 'the wind was gentle so the kite flows at first']]);
check('kite: "flows at first" (Google dropped "slowly") turns nothing red', !k3.a.log.some((e) => e.type === 'unclear'), JSON.stringify(k3.a.log.filter((e) => e.type === 'unclear').map((e) => ktoks[e.index].norm)));
const k2 = kiteRun([[[], 'meena had a small red kite'], [[], 'every evening she ran up to the tree with her brother arjun']]);
check('kite: "tree" for "terrace" still opens the correction', k2.cards.includes('terrace'), JSON.stringify(k2.cards));

// Water session (13 Dec): Google heard much of the passage wrong, then
// "just didnt guess" for "waste water" and "okay". While the mic still heard a
// voice a catch-up allowance opened, and once it went quiet the allowance
// carried the pointer over the unread last sentence and opened the quiz.
// With hearEnd the quiz waits until the last sentence is really heard.
const water = PASSAGES.find((x) => x.id === 'c3-water');
const wtoks = build(water);
function waterRun(hearEnd, extra = []) {
  const a = new Aligner(wtoks, { strictness: 'standard', quietMisreads: true, steady: true, hearEnd });
  let t = 1000, wordsAt = t, done = false, reopened = 0;
  const end = () => { if (!a.done) return; if (a.reopenEnd(t)) reopened++; else done = true; };
  const take = (evs) => { evs.filter((e) => e.type === 'stumble').forEach(() => a.skip(t)); end(); };
  const tick = (talking, stallMs) => {
    if (talking && !a.gap && t - wordsAt > 1500) a.noteGap(1, t, { max: 12, end: false, since: wordsAt });
    const ev = a.tick(t, { stallMs }); if (ev) take([ev]); end();
  };
  const phrases = ['water reaches our homes from many places in', 'villages families often collect water', 'from wells ponds and hand pumps', 'in cities water travels through long pipes from rivers and', 'reservoirs before we drink it water must be clean', 'dirty water can carry germs that make us sick', 'so many homes boil water or use a filter to make it safe', 'rainwater is precious too', 'some schools collect rainwater from their roofs and store it in tanks', 'we should never just didnt guess', 'okay', ...extra];
  for (const ph of phrases) {
    if (done) break;
    const ws = ph.split(' ');
    for (let k = 1; k <= ws.length; k++) { t += 300; wordsAt = t; take(a.interim(ws.slice(0, k), t).events); tick(true, 0); }
    t += 400; wordsAt = t; take(a.final(ws, t));
    for (let z = 0; z < 25; z++) { t += 100; tick(true, 0); }   // still talking, nothing recognised
    for (let z = 0; z < 120; z++) { t += 100; tick(false, 9000); } // then quiet
  }
  return { a, done, reopened };
}
const w0 = waterRun(false);
check('water replay without hearEnd: quiz opens before the last sentence (the bug)', w0.done, `cursor ${w0.a.cursor}/${w0.a.n}`);
const w1 = waterRun(true);
check('water replay with hearEnd: no quiz before the last sentence is read', !w1.done && w1.a.cursor < w1.a.n, `done ${w1.done} cursor ${w1.a.cursor} ${wtoks[w1.a.cursor]?.norm}`);
const w4 = waterRun(true, ['okay so what is this thing now i think we are done here right']);
check('water replay: chatter after the passage never opens the quiz', !w4.done, `cursor ${w4.a.cursor}/${w4.a.n} reopened ${w4.reopened}`);
const w2 = waterRun(true, ['we should never waste water because every drop we save today helps someone tomorrow']);
check('water replay: reading the last sentence then opens the quiz', w2.done, `cursor ${w2.a.cursor}/${w2.a.n}`);
const w3 = waterRun(true, ['because every drop we save', 'today helps someone tomorrow']);
check('water replay: last sentence heard in two parts still opens the quiz', w3.done, `cursor ${w3.a.cursor}/${w3.a.n}`);

// Water test (13 Dec): "chocolates" said on purpose for "hand", "pumps" and
// "cities". The same clearly different word again and again is a misread:
// red, and a correction card.
function chocRun(phrases) {
  const a = new Aligner(wtoks, { strictness: 'standard', quietMisreads: true, steady: true, hearEnd: true });
  let t = 1000; const cards = [];
  const take = (evs) => (evs || []).filter((e) => e.type === 'stumble').forEach((e) => { cards.push(wtoks[e.index].norm); a.skip(t); });
  for (const ph of phrases) {
    const ws = ph.split(' ');
    for (let k = 1; k <= ws.length; k++) { t += 300; take(a.interim(ws.slice(0, k), t).events); for (let z = 0; z < 3; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev) take([ev]); } }
    t += 400; take(a.final(ws, t));
    for (let z = 0; z < 20; z++) { t += 100; const ev = a.tick(t, { stallMs: 0 }); if (ev) take([ev]); }
  }
  return { a, cards };
}
const ch = chocRun(['water reaches our home for many places in villages', 'and chocolates', 'families often collect water from wells prawns and chocolates', 'and chocolate', 'and chocolates']);
check('water: "chocolates" said again and again opens a correction card', ch.cards.length >= 1, JSON.stringify(ch.cards));
check('water: "hand" read as "chocolates" turns red', ch.a.status[wtoks.findIndex((x) => x.norm === 'hand')] !== 'correct');
const clean = chocRun(['water reaches our homes from many places', 'in villages families often collect water from wells ponds and hand pumps', 'in cities water travels through long pipes from rivers and reservoirs']);
check('water: read right, no card and nothing red', clean.cards.length === 0 && !clean.a.log.some((e) => e.type === 'unclear'), JSON.stringify(clean.cards));

console.log(fails ? `\n${fails} FAILED (fast gap)` : '\nALL FAST GAP PASS');
process.exitCode = fails ? 1 : 0;
