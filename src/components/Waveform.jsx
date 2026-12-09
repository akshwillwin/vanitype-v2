import { useEffect, useRef } from 'react';
import { micLevel } from '../lib/mic.js';

// Live mic pulse. Reads a 0..1 level from a ref every frame (no re-renders).
export default function Waveform({ levelRef, active, bars = 7, className = '' }) {
  const refs = useRef([]);
  useEffect(() => {
    // idle: draw the flat bars once instead of animating nothing every frame
    if (!active) { refs.current.forEach((el) => { if (el) el.style.transform = 'scaleY(.14)'; }); return undefined; }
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

// Real microphone level from the shared, cleaned mic stream (src/lib/mic.js),
// the same one the recogniser listens to. No stream (Android, mic blocked):
// the waveform falls back to pulses fed by speech events.
export function useMicLevel(levelRef, enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    let raf;
    const loop = () => {
      const v = micLevel();
      if (v != null) levelRef.current = Math.max(levelRef.current * 0.9, v);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled, levelRef]);
}
