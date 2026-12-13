// Recogniser wrapper with a fake Web Speech API: alternatives, interim on
// every event, instant restart in onend, and no words lost when a session ends.
let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };

const recs = [];
class FakeRec {
  constructor() { this.finals = []; recs.push(this); }
  start() { if (this.throwOnce) { this.throwOnce = false; const e = new Error('busy'); e.name = 'InvalidStateError'; throw e; } this.alive = true; this.onstart?.(); }
  abort() { this.alive = false; this.onend?.(); }
  stop() { this.abort(); }
  // alts: array of transcripts, best first
  emit(alts, isFinal) {
    const res = (a, f) => Object.assign(a.map((t) => ({ transcript: t, confidence: 0.8 })), { isFinal: f });
    const results = [...this.finals.map((a) => res(a, true)), res(alts, isFinal)];
    const resultIndex = this.finals.length;
    if (isFinal) this.finals.push(alts);
    this.onresult?.({ resultIndex, results });
  }
  endByItself() { this.alive = false; this.onend?.(); }
}
// on-device recognition offered, as Chrome does (only used where a test asks for it)
FakeRec.available = async () => 'available';
FakeRec.prototype.processLocally = false;
globalThis.window = { SpeechRecognition: FakeRec };
const { Recognizer, MAX_ALTERNATIVES } = await import('../src/lib/recognizer.js');

const finals = [], interims = [];
const r = new Recognizer({
  lang: 'en-IN',
  onFinal: (words, text, alts) => finals.push({ words, text, alts }),
  onInterim: (words, text, alts) => interims.push({ words, text, alts }),
});
r.start();
const rec0 = recs[0];
check('continuous + interim results on', rec0.continuous === true && rec0.interimResults === true);
check(`asks for ${MAX_ALTERNATIVES} alternatives`, rec0.maxAlternatives === MAX_ALTERNATIVES && MAX_ALTERNATIVES > 1, rec0.maxAlternatives);

rec0.emit(['the farmer'], false);
rec0.emit(['the farmer carried hairy', 'the farmer carried heavy'], false);
check('interim fires on every event', interims.length === 2, interims.length);
check('interim passes every alternative', interims[1].alts.length === 2 && interims[1].alts[1].words.join(' ') === 'the farmer carried heavy', JSON.stringify(interims[1].alts));

rec0.emit(['the farmer carried hairy baskets', 'the farmer carried heavy baskets', 'the farmer carried hairy baskets'], true);
check('final passes alternatives, de-duplicated', finals.length === 1 && finals[0].alts.length === 2 && finals[0].alts[1].text === 'the farmer carried heavy baskets', JSON.stringify(finals[0]));

// Android-style repeat of the previous final is stripped from every alternative
rec0.emit(['the farmer carried hairy baskets to the market', 'the farmer carried hairy baskets to the markets'], true);
check('android repeat stripped in all alternatives', finals[1].words.join(' ') === 'to the market' && finals[1].alts[1].words.join(' ') === 'to the markets', JSON.stringify(finals[1]));

// session ends on its own with words still live: they are passed on, and a new session starts at once
rec0.emit(['every morning'], false);
const before = finals.length;
rec0.endByItself();
check('unfinalised live words flushed as final on end', finals.length === before + 1 && finals[before].words.join(' ') === 'every morning', JSON.stringify(finals.slice(before)));
check('restarted immediately inside onend (no gap)', recs.length === 2 && recs[1].alive === true, recs.length);

// That session was short but heard speech: a working session (Android ends one
// after every phrase), so it restarted at once above. Sessions that end
// quickly having heard NOTHING mean a failing service: the second backs off.
recs[1].endByItself();
check('an empty quick end restarts once at once', recs.length === 3 && recs[2].alive, recs.length);
recs[2].endByItself();
check('repeated empty quick ends back off instead of spinning', recs.length === 3);
await new Promise((res) => setTimeout(res, 700));
check('...and then restart', recs.length === 4 && recs[3].alive, recs.length);

// stopping ourselves never flushes stray live words
recs[3].emit(['some stray words'], false);
const n = finals.length;
r.stop();
check('stop() does not flush or restart', finals.length === n && recs.length === 4);

// muted (the app is speaking): live words are not flushed on end
const r2 = new Recognizer({ onFinal: (w) => finals.push({ words: w }), onInterim: () => {} });
r2.start();
const m0 = recs[recs.length - 1];
r2.mute();
m0.emit(['photosynthesis'], false);
const n2 = finals.length;
m0.endByItself();
check('muted live words never flushed', finals.length === n2);
r2.stop();

// start() throwing InvalidStateError is retried, the mic does not go deaf
FakeRec.prototype.throwOnce = false;
const r3 = new Recognizer({ onFinal: () => {}, onInterim: () => {} });
const origStart = FakeRec.prototype.start;
let thrown = 0;
FakeRec.prototype.start = function () { if (thrown++ === 0) { const e = new Error('busy'); e.name = 'InvalidStateError'; throw e; } return origStart.call(this); };
r3.start();
await new Promise((res) => setTimeout(res, 120));
check('InvalidStateError on start is retried', r3.active === true, `active=${r3.active}`);
FakeRec.prototype.start = origStart;
r3.stop();

// A correction card mutes the mic; Chrome's result that is live when the mic
// comes back carries on with what the reader says next. Those words are kept;
// only what it held before (said during the card) is dropped.
{
  const fin = [], live = [];
  const r4 = new Recognizer({ onFinal: (w) => fin.push(w.join(' ')), onInterim: (w) => live.push(w.join(' ')) });
  r4.start();
  const rc = recs[recs.length - 1];
  rc.emit(['a friendly parrot'], false);
  r4.mute();
  rc.emit(['a friendly parrot flew'], false);       // said while the coach talked
  r4.unmute();
  rc.emit(['a friendly parrot flew beside the'], false);
  check('after the card: words said in the live result are kept', live.at(-1) === 'beside the', live.at(-1));
  rc.emit(['a friendly parrot flew beside the kite'], true);
  check('after the card: its final keeps only the new words', fin.at(-1) === 'beside the kite', fin.at(-1));
  rc.emit(['as if it'], false);
  check('after the card: the next result is whole', live.at(-1) === 'as if it', live.at(-1));
  r4.stop();
}

// A noisy room: on-device recognition hears a voice but returns no words, and
// the app swaps to the cloud engine. Words live at that moment are kept; a
// network failure on the cloud goes back to on-device; offline, no swap.
{
  const fin = [];
  const n = new Recognizer({ lang: 'en-IN', local: true, onFinal: (w) => fin.push(w.join(' ')), onInterim: () => {} });
  n.start();
  const first = recs.at(-1);
  check('noise swap: starts on-device', first.processLocally === true);
  first.emit(['green plants are'], false);
  check('noise swap: done when asked', n.useCloud() === true);
  const cloud = recs.at(-1);
  check('noise swap: a new cloud session', cloud !== first && !cloud.processLocally && n.summary().engine === 'cloud', n.summary().engine);
  check('noise swap: live words kept', fin.includes('green plants are'), JSON.stringify(fin));
  check('noise swap: only once', n.useCloud() === false);
  cloud.onerror?.({ error: 'network' });
  cloud.endByItself();
  check('noise swap: cloud network failure goes back to on-device', recs.at(-1).processLocally === true && n.summary().fallbacks.includes('on-device'), JSON.stringify(n.summary().fallbacks));
  n.stop();
  const off = new Recognizer({ lang: 'en-IN', local: true, onFinal: () => {}, onInterim: () => {} });
  const nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true });
  off.start();
  check('noise swap: not when offline', off.useCloud() === false && recs.at(-1).processLocally === true);
  off.stop();
  if (nav) Object.defineProperty(globalThis, 'navigator', nav);
}

// ?fast warm-up: started muted before the reader presses Start. What it hears
// before Start (room talk, the teacher) never reaches the reading; what the
// reader says after Start does, with no new session to wait for.
{
  const fin = [], live = [];
  const w = new Recognizer({ lang: 'en-IN', onFinal: (x) => fin.push(x.join(' ')), onInterim: (x) => { if (x.length) live.push(x.join(' ')); } });
  w.mute();
  w.start();
  const warm = recs.at(-1);
  check('warm-up: listening before Start', warm.alive === true && w.active === true);
  warm.emit(['ok children'], false);
  warm.emit(['ok children open the book'], true);
  check('warm-up: nothing heard before Start is passed on', fin.length === 0 && live.length === 0, JSON.stringify({ fin, live }));
  const sessions = recs.length;
  w.unmute();
  check('warm-up: Start reuses the running session', recs.length === sessions && recs.at(-1) === warm);
  warm.emit(['the farmer'], false);
  check('warm-up: first word after Start arrives at once', live.at(-1) === 'the farmer', JSON.stringify(live));
  warm.emit(['the farmer carried'], true);
  check('warm-up: final after Start', fin.join('|') === 'the farmer carried', JSON.stringify(fin));
  w.stop();
}

// revive(): listening again after the tab comes back or the network returns
{
  const v = new Recognizer({ lang: 'en-IN', onFinal: () => {}, onInterim: () => {} });
  v.start();
  // gave up after repeated network failures (as onend does)
  v.want = false; v.netDown = true; const dead = recs.at(-1); v.rec = null; v.active = false; dead.alive = false;
  const n0 = recs.length;
  check('revive: after a network give-up it listens again', v.revive() === true && recs.length === n0 + 1 && recs.at(-1).alive && v.want === true);
  check('revive: a running session is left alone', v.revive() === false && recs.length === n0 + 1);
  v.stop();
  check('revive: not after the reader stopped', v.revive() === false && recs.length === n0 + 1);
}

console.log(fails ? `\n${fails} FAILED (recognizer)` : '\nALL RECOGNIZER PASS');
process.exitCode = fails ? 1 : 0;
