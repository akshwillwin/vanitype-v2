// Desktop Chrome (cloud or on-device) shapes seen in real laptop tests, driven
// through the REAL Recognizer + Aligner. Each case is a transcript Chrome
// produced (or its shape) and the cards / marks the reader must (not) get.
//   - first word misheard while "cannot" comes back split: "class can not walk"
//   - a final shorter than the live text, the rest re-sent in the next result
//     ("…our clothes" | "both eat juicy fruits and drop…"): the reading must
//     not lose its place
//   - after skipping a card, another try at its word ("this possible" for
//     "dispersal") is not a wrong reading of the next word
//   - after a card, words lost and one misheard ("plants go away")
//   - the first word read before the recogniser woke (iPhone) is not a skip
//   - "a new shore" heard as "newshore": no card on "a"
//   - strict mode: "are" heard as "a" is no card (small words never get one)
// Replay heard phrases through the REAL Recognizer + Aligner like desktop
// Chrome: each phrase grows word by word as a live result, then finalises.
class MockRec { static last = null; constructor() { MockRec.last = this; } start() { this.onstart?.(); } abort() { this.onend?.(); } stop() { this.onend?.(); } }
globalThis.window = { SpeechRecognition: MockRec };
let CLOCK = 1e12; Date.now = () => CLOCK; globalThis.setTimeout = () => 0;
const { Recognizer } = await import('../src/lib/recognizer.js');
const { Aligner } = await import('../src/lib/aligner.js');
const { tokenize, STOPWORDS, isLatin } = await import('../src/lib/text.js');
const { DICT, GLOBAL_ALTS } = await import('../src/data/dictionary.js');
const { PASSAGES } = await import('../src/data/passages.js');
const KNOWN = new Set(['meena', 'arjun', 'ambedkar', 'india']);
function build(p) { const tk = tokenize(p.text); return tk.map((t, i) => { const e = DICT[t.norm]; const word = t.display.replace(/^[^\p{L}]+/u, ''); const ss = i === 0 || /[.!?"“”]$/.test(tk[i - 1].display);
  return { ...t, isStop: STOPWORDS.has(t.norm), isDict: !!e, alts: [...(e?.alt || []), ...(GLOBAL_ALTS[t.norm] || [])].map((a) => a.replace(/[\s-]/g, '')), isName: !e && isLatin(t.norm) && (KNOWN.has(t.norm) || (!ss && /^[A-Z]/.test(word) && !STOPWORDS.has(t.norm))) }; }); }
// script: list of steps: 'live:text' | 'final:text' | 'phrase:text' (grows then finalises) | 'wait:ms' | 'skip'
function replay(id, script, { muteMs = 1500, strictness = 'standard', quietMisreads = false } = {}) {
  const p = PASSAGES.find((x) => x.id === id); const toks = build(p); const al = new Aligner(toks, { strictness, quietMisreads });
  let now = 1000; const log = []; let rec; let mutedUntil = 0;
  const handle = (evs) => evs.forEach((e) => { if (e.type === 'stumble') { log.push(`CARD ${toks[e.index].norm} (${e.reason}${e.heard ? ', heard ' + e.heard : ''})`); rec.mute(); mutedUntil = now + muteMs; } else if (e.type !== 'done') log.push(`[${e.type} ${toks[e.index]?.norm ?? ''}]`); if (e.type === 'moved-on' || e.type === 'recovered') rec.unmute(); });
  const T = (k, w) => { if (process.env.TRACE) log.push(`  ${k} "${w.join(' ')}" -> cursor ${al.cursor} (${toks[al.cursor]?.norm}) mode ${al.mode} utt ${JSON.stringify(al.utt)} carry ${al.carry}`); };
  rec = new Recognizer({ onInterim: (w, t, alts) => { if (al.mode === 'read') { handle(al.interim(w, now, alts).events); T('live', w); } }, onFinal: (w, t, alts) => { handle(al.final(w, now, alts)); T('final', w); } });
  rec.start(); const mr = MockRec.last; mr.onaudiostart?.();
  const finals = [];
  const R = (t, f) => Object.assign([{ transcript: t }], { isFinal: f });
  const emit = (text, fin) => { CLOCK = 1e12 + now; mr.onresult({ resultIndex: finals.length, results: [...finals.map((x) => R(x, true)), R(text, fin)] }); if (fin) finals.push(text); };
  const step = (ms) => { now += ms; if (mutedUntil && now >= mutedUntil && al.mode === 'hint') { mutedUntil = 0; rec.unmute(); } handle([al.tick(now, { interimActive: true })].filter(Boolean)); };
  for (const s of script) {
    const [kind, ...rest] = s.split(':'); const text = rest.join(':');
    if (kind === 'phrase' || kind === 'growfinal') { const ws = text.split(' '); for (let k = 1; k <= ws.length; k++) { step(350); emit(ws.slice(0, k).join(' '), false); } step(250); emit(text, true); }
    else if (kind === 'live') { step(350); emit(text, false); }
    else if (kind === 'final') { step(250); emit(text, true); }
    else if (kind === 'wait') { for (let t = 0; t < Number(text); t += 500) { now += 500; if (mutedUntil && now >= mutedUntil && al.mode === 'hint') { mutedUntil = 0; rec.unmute(); } handle([al.tick(now, {})].filter(Boolean)); } }
    else if (kind === 'skip') { if (al.mode === 'hint') { al.skip(now); log.push('[tap skip]'); rec.unmute(); } }
  }
  const marks = toks.map((t, j) => (al.status[j] === 'correct' ? null : `${t.norm}=${al.status[j]}`)).filter(Boolean);
  return { log, marks, done: al.done };
}

let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };
const SEEDS = ['plants cannot walk yet their seeds travel to faraway places', 'some seeds like those of the cotton plant are light and fluffy', 'so the wind carries them across fields', 'coconuts can float so they drift along rivers and seas', 'until they reach a new shore'];
const P = SEEDS.map((x) => 'phrase:' + x);
const L = 'many seeds have tiny hooks that stick to the fur of animals or to our clothes';
const REST = ['phrase:this spreading of seeds is called dispersal', 'phrase:it helps young plants grow away from their parents', 'phrase:where they get enough sunlight water and space', 'wait:3000'];
const cards = (r) => r.log.filter((l) => l.startsWith('CARD'));

let r = replay('c5-seeds', ['live:class', 'live:class can', 'live:class can not', 'final:class can not', 'phrase:walk yet their seeds travel to faraway places', ...P.slice(1), 'phrase:' + L, 'phrase:birds eat juicy fruits and drop the seeds in new places', ...REST]);
check('first word misheard, "can not" split: no card', !cards(r).length && r.done && r.marks.every((m) => m.startsWith('plants=')), cards(r).join(' ') + ' ' + r.marks.join(' '));

r = replay('c5-seeds', [...P, 'live:' + L, `live:${L} both eat juicy fruits and drop`, 'final:' + L, 'live:both eat juicy fruits and drop the seeds', 'final:both eat juicy fruits and drop the seeds in new places', ...REST]);
check('live text re-sent in the next result: place kept, reading finishes', !cards(r).length && r.done && r.marks.every((m) => m.startsWith('birds=')), cards(r).join(' ') + ' ' + r.marks.join(' '));

r = replay('c5-seeds', [...P, 'phrase:' + L, 'phrase:birds eat juicy fruits and drop the seeds in new places', 'phrase:this spreading of sweets is called as possible', 'wait:2400', 'skip', 'live:this', 'live:this possible', 'live:this possible it', 'live:this possible it helps', 'live:this possible it helps young', 'final:this possible it helps young plants grow away from their parents', 'phrase:where they get enough sunlight water and space', 'wait:8000']);
check('another try at a skipped card word: no new card', cards(r).length === 1 && r.done, cards(r).join(' ') + ' ' + r.marks.join(' '));

r = replay('c5-seeds', [...P, 'phrase:' + L, 'phrase:birds eat juicy fruits and drop the seeds in new places', 'phrase:this spreading of sweets is called as possible', 'wait:2400', 'skip', 'phrase:plants go away from there parents', 'phrase:where they get enough sunlight water and space', 'wait:8000']);
check('after a card: words lost, then one misheard: no new card', cards(r).length === 1 && r.done, cards(r).join(' ') + ' ' + r.marks.join(' '));

// iPhone (Apple's recogniser) woke 1.5 s late and never heard "Every"
r = replay('c9-cell', ['phrase:living organism from a tiny amoeba to a giant banyan tree is made of cells']);
check('first word read before the recogniser woke: not marked skipped', r.marks.every((m) => !m.startsWith('every=')), r.marks.slice(0, 3).join(' '));
r = replay('c9-cell', ['phrase:every living organism from a', 'phrase:amoeba to a giant banyan tree is made of cells']);
check('a real skip later on is still marked', r.marks.some((m) => m === 'tiny=skipped'), r.marks.slice(0, 3).join(' '));

// on-device Chrome ran "new shore" together and dropped "a": the card on "a"
// then could never be passed (the coach said "ay", the reader "a", heard "on")
const UNTIL = SEEDS.slice(0, 4).map((x) => 'phrase:' + x);
r = replay('c5-seeds', [...UNTIL, 'phrase:until they reach newshore', 'phrase:' + L, 'wait:3000']);
check('"a new shore" heard as "newshore": no card, nothing marked', !cards(r).length && !r.marks.some((m) => /^(a|new|shore)=(skipped|missed|recovered)/.test(m)), cards(r).join(' ') + ' ' + r.marks.filter((m) => /^(a|new|shore)=(skipped|missed|recovered)/.test(m)).join(' '));
r = replay('c5-seeds', [...UNTIL, 'phrase:until they reach', 'phrase:newshore', 'phrase:' + L, 'wait:3000']);
check('"newshore" as a phrase of its own: no card', !cards(r).length && !r.marks.some((m) => /^(a|new|shore)=(skipped|missed|recovered)/.test(m)), cards(r).join(' ') + ' ' + r.marks.filter((m) => /^(a|new|shore)=(skipped|missed|recovered)/.test(m)).join(' '));
for (const strictness of ['standard', 'strict']) {
  r = replay('c5-seeds', [P[0], 'phrase:some seeds like those of the cotton plant a light and fluffy', 'phrase:so the wind carries them across fields'], { strictness });
  check(`${strictness}: "are" heard as "a": no card`, !cards(r).length, cards(r).join(' '));
  r = replay('c5-seeds', [...P, 'phrase:many seeds have tiny hooks lets stick to the fur of animals or to our clothes'], { strictness });
  check(`${strictness}: "that" heard as "lets": no card`, !cards(r).length, cards(r).join(' '));
}
r = replay('c5-seeds', [P[0], 'phrase:some seeds like those of the cotton plant are lies and fluffy', 'wait:3000'], { strictness: 'strict' });
check('strict: an ordinary word misread still gets its card', cards(r).some((c) => c.startsWith('CARD light')), cards(r).join(' '));

// two words run together with the second misheard: "north pole" as "northport"
// (iPhone). A card on "north" then, or "pole" skipped, was wrong; a real
// misreading next to it is still marked.
const MAG = ['phrase:a magnet is a material that attracts objects made of iron nickel and cobalt', 'phrase:every magnet has two poles called the'];
const REST_MAG = 'phrase:and the south pole if you bring two like poles close together';
r = replay('c6-magnets', [...MAG, 'phrase:northport and the south pole if you bring two like poles close together', 'wait:3000']);
check('"northport" for "north pole": no card, nothing marked', !cards(r).length && !r.marks.some((m) => /^(north|pole)=(skipped|missed)/.test(m)), cards(r).join(' ') + ' ' + r.marks.join(' '));
r = replay('c6-magnets', [...MAG, 'live:north', 'live:northport', 'final:northport', REST_MAG, 'wait:3000']);
check('"north" revised to "northport": "pole" not skipped', !cards(r).length && !r.marks.some((m) => /^(north|pole)=(skipped|missed)/.test(m)), cards(r).join(' ') + ' ' + r.marks.join(' '));
r = replay('c6-magnets', [...MAG, 'phrase:north bowl and the south pole if you bring two like poles close together', 'wait:3000']);
check('"north bowl": the misread "pole" is still marked', r.marks.includes('pole=skipped'), r.marks.join(' '));

// iPhone (Apple's recogniser, too unreliable to tell a misread from a
// mishearing): an ordinary word heard as another word is not marked red;
// a skipped word still is, a tricky word still gets its card, Strict is unchanged
const IPH = ['phrase:a magnet is a material that attracts objects made of iron decline and cobalt', 'phrase:every magnet has two poles called the north pole and the south pole'];
r = replay('c6-magnets', IPH);
check('laptop: "decline" for "nickel" is marked', r.marks.includes('nickel=skipped'), r.marks.slice(0, 3).join(' '));
r = replay('c6-magnets', IPH, { quietMisreads: true });
check('iPhone: "decline" for "nickel" is not marked', !r.marks.some((m) => /=(skipped|missed)$/.test(m)), r.marks.slice(0, 3).join(' '));
r = replay('c6-magnets', ['phrase:a magnet is a material that attracts objects made of iron nickel and cobalt', 'phrase:every magnet has two called the north pole and the south pole'], { quietMisreads: true });
check('iPhone: a skipped word is still marked', r.marks.includes('poles=skipped'), r.marks.slice(0, 3).join(' '));
r = replay('c6-magnets', ['phrase:a magnet is a material that attracts objects made of iron nickel and', 'phrase:cobra every magnet has two poles', 'wait:3000'], { quietMisreads: true });
check('iPhone: a tricky word misread still gets its card', cards(r).some((c) => c.startsWith('CARD cobalt')), cards(r).join(' ') + ' ' + r.marks.slice(0, 3).join(' '));
r = replay('c6-magnets', ['phrase:a magnet is a material that attracts objects made of iron decline and cobalt', 'wait:3000'], { quietMisreads: true, strictness: 'strict' });
check('iPhone in Strict: unchanged (a card)', cards(r).some((c) => c.startsWith('CARD nickel')), cards(r).join(' '));

console.log(fails ? `\n${fails} FAILED (desktop chrome)` : '\nALL DESKTOP CHROME PASS');
process.exit(fails ? 1 : 0);
