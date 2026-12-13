// One shared microphone stream, cleaned by the browser's own audio processing
// (noise suppression, echo cancellation, automatic gain), used for BOTH:
//   - the recogniser, through SpeechRecognition.start(track), so it hears the
//     cleaned voice instead of the raw room, and
//   - the level meter (and voice-onset timing for the ?debug overlay).
// Before this, the meter opened a second capture of its own next to the
// recogniser's, so the mic was captured twice.
//
// Android: a second capture next to the recogniser's can block recognition, so
// no stream is opened there unless ?mic=track asks for it (to test a device
// whose Chrome takes a track). iPhone / iPad: one audio session is shared by
// every capture and playback, and a getUserMedia stream there degrades what
// Apple's recogniser hears; it cannot take the cleaned track either, so the
// stream would only feed the level meter. None is opened. Everything fails quietly: no stream means the
// recogniser uses the microphone directly, as before.
import { SpeechRec } from './recognizer.js';

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
export const ANDROID = /Android/i.test(ua);
// iPhone / iPad, whatever the browser (all use WebKit and Apple's recogniser);
// an iPad asking for desktop pages says "Macintosh" but has a touch screen
export const IOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
// start(track) shipped in Chrome alongside processLocally; older browsers would
// ignore the track, which is harmless but leaves the noise filter unused.
export const TRACK_INPUT = !!SpeechRec && 'processLocally' in SpeechRec.prototype;
const override = (() => { try { return new URLSearchParams(location.search).get('mic'); } catch { return null; } })();

// open a stream at all? (desktop: yes, for the meter even on older browsers)
export const wantMic = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
  && override !== 'off' && ((!ANDROID && !IOS) || override === 'track');
// hand its track to the recogniser?
export const wantTrackInput = () => wantMic() && (TRACK_INPUT || override === 'track');

let mic = null;     // { stream, track, ctx, an, buf }
let opening = null;
const VOICE = 0.06; // RMS above this is voice, not room noise (after noise suppression)
const vad = { loud: false, quietSince: 0, onsetAt: 0, voiceMs: 0, lastAt: 0 };

export function openMic() {
  if (mic?.track.readyState === 'live') return Promise.resolve(mic);
  if (opening) return opening;
  opening = navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
  }).then((stream) => {
    const track = stream.getAudioTracks()[0];
    let ctx = null, an = null;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { an = null; }
    mic = { stream, track, ctx, an, buf: an ? new Uint8Array(an.fftSize) : null };
    return mic;
  }).catch(() => null).finally(() => { opening = null; });
  return opening;
}

export function closeMic() {
  const m = mic;
  mic = null;
  if (!m) return;
  m.stream.getTracks().forEach((t) => t.stop());
  try { m.ctx?.close(); } catch { /* ignore */ }
}

export const micTrack = () => (mic?.track.readyState === 'live' ? mic.track : null);

// A Bluetooth headset's microphone (AirPods and the like) works in hands-free
// mode: the voice arrives at telephone quality and the recogniser mishears far
// more. Plain "headset" is not enough: wired USB headsets are fine.
const BLUETOOTH = /bluetooth|airpods|hands-?free|\bbuds?\d*\b|\bbeats\b|\bbose\b|jabra|wh-1000|wf-1000|\bjbl\b|soundcore|\bboat\b|nothing ear|\bbt\b/i;
export const isBluetoothMic = (label) => BLUETOOTH.test(label || '');
export let lastMicBluetooth = null; // for the debug overlay

// The microphone the recogniser hears: the cleaned stream's, else the
// browser's default input (names are only given once the mic is allowed).
export async function micLabel() {
  const t = micTrack();
  if (t?.label) return t.label;
  try {
    const ins = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.label);
    return (ins.find((d) => d.deviceId === 'default') || ins[0])?.label || '';
  } catch { return ''; }
}

export async function bluetoothMicInUse() {
  const label = await micLabel();
  if (!label) return null; // unknown: not allowed yet, or no names given
  lastMicBluetooth = isBluetoothMic(label);
  return lastMicBluetooth;
}

// 0..1 level of the cleaned signal (null with no stream). Also notes when the
// student starts to speak after a pause, for latency measurement.
export function micLevel(now = performance.now()) {
  if (!mic?.an || !mic.track.enabled) return null;
  mic.an.getByteTimeDomainData(mic.buf);
  let sum = 0;
  for (let i = 0; i < mic.buf.length; i++) { const v = (mic.buf[i] - 128) / 128; sum += v * v; }
  const rms = Math.sqrt(sum / mic.buf.length);
  const dt = vad.lastAt ? Math.min(100, now - vad.lastAt) : 0;
  vad.lastAt = now;
  if (rms >= VOICE) vad.voiceMs += dt;
  if (rms >= VOICE) {
    if (!vad.loud && now - vad.quietSince > 500) vad.onsetAt = now;
    vad.loud = true;
  } else if (vad.loud) { vad.loud = false; vad.quietSince = now; }
  return Math.min(1, rms * 5);
}

// How long the cleaned mic has heard a voice, in all (ms). Compared with what
// the recogniser returns, it tells "talking but not understood" (noise) from
// silence. Stays 0 with no cleaned stream (phones).
export const voiceMs = () => vad.voiceMs;

// How long since the cleaned mic last heard a voice (ms); Infinity if it never
// has, or there is no stream (phones).
export const sinceVoice = (now = performance.now()) => (vad.loud ? 0 : vad.quietSince ? now - vad.quietSince : Infinity);

// When did the current stretch of speech begin? Read once, by the first result.
export function takeVoiceOnset() {
  const t = vad.onsetAt;
  vad.onsetAt = 0;
  return t;
}
