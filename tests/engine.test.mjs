// The recogniser's engine and input choices, with a mock shaped like Chrome
// 139+ (processLocally, phrases, start(track)):
//   on-device when the language pack is ready, cloud otherwise
//   a pack that turns out missing falls back to cloud without an error shown
//   phrases only go to the on-device engine; if refused, it retries without
//   the cleaned mic track is used, silenced while the app talks, restored after
//   an older browser that rejects start(track) gets the raw microphone
let ok = true;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`); if (!cond) ok = false; };

const packs = { 'en-IN': 'available', 'hi-IN': 'downloadable' };
class MockRec {
  static all = [];
  static rejectTrack = false;
  static available({ langs }) { return Promise.resolve(packs[langs[0]] || 'unavailable'); }
  static install({ langs }) { packs[langs[0]] = 'available'; return Promise.resolve(true); }
  constructor() { MockRec.all.push(this); this.processLocally = false; this.phrases = []; }
  start(track) {
    if (track !== undefined && MockRec.rejectTrack) throw new TypeError("parameter 1 is not of type 'MediaStreamTrack'");
    this.startedWith = track ?? 'mic';
    this.onstart?.();
  }
  abort() { this.onend?.(); }
  stop() { this.onend?.(); }
}
MockRec.prototype.processLocally = false;
class Phrase { constructor(phrase, boost) { this.phrase = phrase; this.boost = boost; } }
globalThis.window = { SpeechRecognition: MockRec, SpeechRecognitionPhrase: Phrase };

const R = await import('../src/lib/recognizer.js');
const { Recognizer, localStatus, installLocal, localReady, preferLocal } = R;
const last = () => MockRec.all[MockRec.all.length - 1];
const fail = (rec, error) => { rec.onerror({ error }); rec.onend(); };

check('feature detection sees on-device support', R.localSupported && R.phrasesSupported);

// 1. on-device when the pack is ready, with phrases
check('en-IN pack reported ready', (await localStatus('en-IN')) === 'available' && localReady('en-IN'));
let errors = [];
let r = new Recognizer({ lang: 'en-IN', local: 'auto', phrases: [{ phrase: 'Champaran', boost: 2.5 }], onError: (c) => errors.push(c) });
r.start();
check('auto picks on-device for a ready pack', last().processLocally === true && r.summary().engine === 'on-device');
check('phrases go to the on-device engine', last().phrases.length === 1 && last().phrases[0].phrase === 'Champaran');

// 2. phrases refused → same engine again, no phrases, no error shown
fail(last(), 'phrases-not-supported');
check('phrases refused: restarted without them', last().processLocally === true && last().phrases.length === 0 && errors.length === 0, JSON.stringify(errors));

// 3. pack missing after all → cloud, no error shown
fail(last(), 'language-not-supported');
check('pack missing: falls back to cloud', last().processLocally === false && r.summary().engine === 'cloud' && errors.length === 0);
r.stop();

// 4. cloud never gets phrases (Chrome refuses them there)
r = new Recognizer({ lang: 'hi-IN', local: 'auto', phrases: [{ phrase: 'x' }] });
r.start();
check('downloadable pack: cloud, no phrases', last().processLocally === false && last().phrases.length === 0);
r.stop();
check('install makes the pack ready for next time', (await installLocal('hi-IN')) === true && localReady('hi-IN'));
preferLocal(false);
check('Settings "always online" turns on-device off', !localReady('hi-IN'));
preferLocal(true);

// 5. cleaned track: used, muted while the app talks, restored
const track = { readyState: 'live', enabled: true };
r = new Recognizer({ lang: 'en-IN', local: false, track: () => track });
r.start();
check('cleaned track handed to start()', last().startedWith === track && r.summary().input === 'cleaned track');
r.mute();
check('mute silences the track', track.enabled === false);
r.unmute();
check('unmute restores it', track.enabled === true);
last().onend(); // Chrome ends the session (~60 s): restart on the same track
check('restart keeps the track', last().startedWith === track);
r.mute(); r.stop();
check('stop never leaves the track silenced', track.enabled === true);

// 6. ended track (mic unplugged) → raw microphone
const dead = { readyState: 'ended', enabled: true };
r = new Recognizer({ lang: 'en-IN', local: false, track: () => dead });
r.start();
check('ended track: raw microphone', last().startedWith === 'mic');
r.stop();

// 7. a browser without start(track)
MockRec.rejectTrack = true;
errors = [];
r = new Recognizer({ lang: 'en-IN', local: false, track: () => track, onError: (c) => errors.push(c) });
r.start();
check('start(track) rejected: raw microphone, no error', last().startedWith === 'mic' && r.active && errors.length === 0);
r.stop();
MockRec.rejectTrack = false;

// 8. words still arrive and timing is recorded
let got = null;
r = new Recognizer({ lang: 'en-IN', local: true, onFinal: (w) => { got = w; } });
r.start();
const res = Object.assign([{ transcript: 'green plants' }], { isFinal: true });
last().onspeechstart();
last().onresult({ resultIndex: 0, results: [res] });
check('on-device results reach the reader', got?.join(' ') === 'green plants');
check('speech → words latency recorded', r.summary().speechToWordsMs != null && r.summary().sessions === 1);
r.stop();

console.log(ok ? '\nENGINE CHOICES PASS' : '\nENGINE TESTS FAILED');
if (!ok) process.exit(1);
