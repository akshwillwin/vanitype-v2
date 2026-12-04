import { useEffect, useRef } from 'react';

// Live mic pulse. Reads a 0..1 level from a ref every frame (no re-renders).
export default function Waveform({ levelRef, active, bars = 7, className = '' }) {
  const refs = useRef([]);
  useEffect(() => {
    let raf, smooth = 0, phase = 0;
    const loop = () => {
      const target = active ? Math.min(1, levelRef?.current ?? 0) : 0;
      smooth += (target - smooth) * 0.25;
      phase += 0.22;
      refs.current.forEach((el, i) => {
        if (!el) return;
        const wobble = active ? 0.35 + 0.65 * Math.abs(Math.sin(phase + i * 0.9)) : 0;
        const h = active ? 0.18 + smooth * wobble * (1 - Math.abs(i - (bars - 1) / 2) / bars) * 1.6 : 0.14;
        el.style.transform = `scaleY(${Math.max(0.12, Math.min(1, h)).toFixed(3)})`;
      });
      if (levelRef && active) levelRef.current *= 0.93; // decay pulses fed by events
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, bars, levelRef]);

  return (
    <div className={`flex h-6 items-center gap-[3px] ${className}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span key={i} ref={(el) => (refs.current[i] = el)}
          className={`block h-full w-[3px] origin-center rounded-full transition-colors ${active ? 'bg-amber' : 'bg-sub/60'}`}
          style={{ transform: 'scaleY(.14)' }} />
      ))}
    </div>
  );
}

// Real microphone level via getUserMedia + AnalyserNode (desktop only:
// on Android a second mic stream can block speech recognition).
export function useMicLevel(levelRef, enabled) {
  useEffect(() => {
    if (!enabled || /Android/i.test(navigator.userAgent) || !navigator.mediaDevices?.getUserMedia) return undefined;
    let stream, ctx, raf, cancelled = false;
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then((s) => {
      if (cancelled) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const src = ctx.createMediaStreamSource(s);
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      const loop = () => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / buf.length);
        levelRef.current = Math.max(levelRef.current * 0.9, Math.min(1, rms * 5));
        raf = requestAnimationFrame(loop);
      };
      loop();
    }).catch(() => { /* fine: waveform falls back to speech-event pulses */ });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      try { ctx?.close(); } catch { /* ignore */ }
    };
  }, [enabled, levelRef]);
}
