import { useEffect, useReducer } from 'react';
import { localStatusNow } from '../lib/recognizer.js';
import { micTrack, ANDROID, IOS, TRACK_INPUT, wantMic, wantTrackInput, lastMicBluetooth } from '../lib/mic.js';
import { getVoices, pickVoice, speechLog } from '../lib/audio.js';

// Open the app with ?debug to see where the time goes on THIS device:
//   voice → words   the student starts speaking (mic level) → first words back
//   speech → words  the browser's own speech-start → first words, per session
//   result every    how often the recogniser sends live updates
//   restart gap     dead time when the browser ends a session and we restart
//   app             time VaniType itself spends on each update
// "Copy" puts it all on the clipboard for a bug report.
export const DEBUG = (() => { try { return /[?&#]debug\b/.test(location.search + location.hash); } catch { return false; } })();

const median = (a) => { if (!a?.length) return null; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

// record one timing (ms) on the session, ignoring a missing start
export function sample(s, key, from, to) {
  if (!s || !from) return;
  const list = (s.debug ??= {})[key] ??= [];
  list.push(to - from);
  if (list.length > 60) list.shift();
}

// The recogniser and the mic are let go the moment a reading ends, so keep the
// last figures seen: "copy" after the reading still reports what happened.
const last = { rec: null, mic: null };

function device() {
  const n = navigator;
  return {
    touchPoints: n.maxTouchPoints ?? null,
    mobile: n.userAgentData?.mobile ?? null,
    platform: n.userAgentData?.platform ?? null,
    screen: `${screen.width}x${screen.height}@${devicePixelRatio}`,
    androidDetected: ANDROID, iosDetected: IOS, trackInputSupported: TRACK_INPUT, micStream: wantMic(), trackToRecognizer: wantTrackInput(), bluetoothMic: lastMicBluetooth,
  };
}

export default function DebugHud({ recRef, sessionRef, lang }) {
  const [, tick] = useReducer((x) => x + 1, 0);
  useEffect(() => { const id = setInterval(tick, 500); return () => clearInterval(id); }, []);
  const live = recRef.current?.summary?.();
  if (live) last.rec = live;
  const r = live || last.rec;
  const d = sessionRef.current?.debug || {};
  const lt = micTrack()?.getSettings?.();
  if (lt) last.mic = { noiseSuppression: lt.noiseSuppression, echoCancellation: lt.echoCancellation, autoGainControl: lt.autoGainControl, sampleRate: lt.sampleRate };
  const t = lt || last.mic || {};
  const ms = (v) => (v == null ? '–' : `${Math.round(v)} ms`);
  const rows = [
    ['engine', r ? `${r.engine} · ${r.input}${live ? '' : ' (last)'}` : 'not listening'],
    ['on-device pack', `${lang}: ${localStatusNow(lang)}`],
    ['mic cleanup', lt || last.mic ? `noise ${t.noiseSuppression ? 'on' : 'off'} · echo ${t.echoCancellation ? 'on' : 'off'} · gain ${t.autoGainControl ? 'on' : 'off'}` : 'raw microphone'],
    ['voice → words', `${ms(median(d.voiceToWords))} (n=${d.voiceToWords?.length || 0})`],
    ['speech → words', ms(r?.speechToWordsMs)],
    ['result every', ms(r?.resultEveryMs)],
    ['restart gap', `${ms(r?.restartGapMs)} · sessions ${r?.sessions ?? 0}`],
    ['app per update', `${(median(d.appMs) ?? 0).toFixed(1)} ms`],
    ['last voice', (() => { const l = speechLog().at(-1); return l ? `${l.engine} · ${l.voice}` : '–'; })()],
    ['errors', [...(r?.errors || []), ...(r?.fallbacks || []).map((f) => `→${f}`)].join(' ') || 'none'],
  ];
  const copy = () => {
    // every card and red word: which word, why, what was heard, how it ended
    const al = sessionRef.current?.al;
    const t0 = al?.log?.[0]?.t || 0;
    const events = al ? al.log.map((e) => `${((e.t - t0) / 1000).toFixed(1)}s ${e.type}${e.reason ? '/' + e.reason : ''} "${al.tokens[e.index]?.norm ?? ''}"${e.heard ? ' heard "' + e.heard + '"' : ''}`) : [];
    try { navigator.clipboard.writeText(JSON.stringify({ ua: navigator.userAgent, device: device(), voices: { count: getVoices().length, english: pickVoice('en')?.name ?? null, hindi: pickVoice('hi')?.name ?? null, spoken: speechLog() }, lang, strictness: al?.strictness, quietMisreads: al?.quietMisreads, onDevicePack: localStatusNow(lang), rec: r ?? 'never started', events, heardFinals: d.finals, voiceToWords: d.voiceToWords, appMsMedian: median(d.appMs), mic: last.mic ?? 'no cleaned stream' }, null, 1)); } catch { /* ignore */ }
  };
  return (
    <div className="fixed bottom-3 left-3 z-50 w-[300px] border border-bright bg-ink/95 p-3 font-mono text-[11px] leading-[1.6] text-text shadow-lg" aria-hidden="true">
      <div className="mb-1 flex items-center justify-between"><span className="caps text-[10px]">speech debug</span><button onClick={copy} className="underline">copy</button></div>
      {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-2"><span className="text-sub">{k}</span><span className="text-right text-bright">{v}</span></div>)}
    </div>
  );
}
