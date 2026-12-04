import { useMemo } from 'react';

// Deterministic randomness so every render (and every card) is stable.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const seedOf = (s) => Array.from(String(s)).reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) | 0, 7);

// A mountain ridge drawn as voice-waveform bars standing on solid ground.
function ridge({ W, H, base, amp, bar, gap, color, seed, peaks = 3 }) {
  const r = rng(seed);
  const phase = Array.from({ length: peaks }, () => [r() * Math.PI * 2, 0.6 + r() * 1.6, 0.4 + r() * 0.6]);
  const bars = [];
  for (let x = -bar; x < W + bar; x += bar + gap) {
    const u = x / W;
    let env = 0;
    phase.forEach(([p, f, a]) => { env += a * (0.5 + 0.5 * Math.sin(u * Math.PI * 2 * f + p)); });
    env = Math.pow(env / peaks, 1.6);
    const h = Math.max(bar, amp * env * (0.55 + 0.45 * r()));
    bars.push(<rect key={x} x={x.toFixed(1)} y={(base - h).toFixed(1)} width={bar} height={(h + bar).toFixed(1)} rx={bar / 2} fill={color} />);
  }
  return (
    <g>
      {bars}
      <rect x="0" y={base} width={W} height={H - base} fill={color} />
    </g>
  );
}

const RIVER_WORDS = 'photosynthesis · प्रकाश संश्लेषण · monsoon · ಮುಂಗಾರು · constitution · அரசியலமைப்பு · refraction · প্রতিসরণ · chlorophyll · पर्णहरित · democracy · ಪ್ರಜಾಪ್ರಭುತ್ವ · satyagraha · சத்தியாகிரகம் · civilisation · সভ্যতা · ';

export function Landscape({ seed = 11, height = 520, river = true, moon = true, className = '', label }) {
  const W = 1200, H = height;
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const id = `ls${seed}`;
  const layers = useMemo(() => [
    ridge({ W, H, base: H * 0.5, amp: H * 0.26, bar: 7, gap: 5, color: '#A69D8F', seed: seed + 1, peaks: 4 }),
    ridge({ W, H, base: H * 0.6, amp: H * 0.3, bar: 9, gap: 6, color: '#7E7568', seed: seed + 2, peaks: 3 }),
    ridge({ W, H, base: H * 0.72, amp: H * 0.24, bar: 11, gap: 7, color: '#544C42', seed: seed + 3, peaks: 3 }),
  ], [H, seed]);
  const front = useMemo(() => ridge({ W, H, base: H * 0.88, amp: H * 0.12, bar: 13, gap: 8, color: '#2A241E', seed: seed + 4, peaks: 5 }), [H, seed]);
  const r = rng(seed + 9);
  const stars = useMemo(() => Array.from({ length: 34 }, () => [r() * W, r() * H * 0.36, 0.6 + r() * 1.1]), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const riverPath = `M ${W * 0.18} ${H + 10} C ${W * 0.42} ${H * 0.9}, ${W * 0.2} ${H * 0.8}, ${W * 0.46} ${H * 0.76} S ${W * 0.7} ${H * 0.68}, ${W * 0.55} ${H * 0.63} S ${W * 0.5} ${H * 0.6}, ${W * 0.64} ${H * 0.58}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={`block h-full w-full ${className}`} role="img" aria-label={label || 'An ink landscape whose mountains are drawn as voice waveforms'}>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CFC7B9" />
          <stop offset=".55" stopColor="#DCD5C8" />
          <stop offset="1" stopColor="#C4BBAC" />
        </linearGradient>
        <filter id={`${id}blur`} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="18" /></filter>
        <filter id={`${id}grain`}>
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.06  0 0 0 .22 0" />
        </filter>
        <mask id={`${id}moon`}><rect width={W} height={H} fill="#fff" /><circle cx={W * 0.8 + 14} cy={H * 0.2 - 8} r={H * 0.07} fill="#000" /></mask>
        <path id={`${id}river`} d={riverPath} />
      </defs>
      <rect width={W} height={H} fill={`url(#${id}sky)`} />
      {stars.map(([x, y, s], i) => <circle key={i} cx={x} cy={y} r={s} fill="#F4EFE6" opacity=".7" />)}
      {moon && <circle cx={W * 0.8} cy={H * 0.2} r={H * 0.07} fill="#F3EEE5" mask={`url(#${id}moon)`} />}
      {layers[0]}
      <ellipse cx={W * 0.45} cy={H * 0.55} rx={W * 0.55} ry={H * 0.06} fill="#ECE7DF" opacity=".55" filter={`url(#${id}blur)`} />
      {layers[1]}
      <ellipse cx={W * 0.62} cy={H * 0.66} rx={W * 0.45} ry={H * 0.05} fill="#ECE7DF" opacity=".35" filter={`url(#${id}blur)`} />
      {layers[2]}
      {river && (
        <g>
          <use href={`#${id}river`} fill="none" stroke="#D9D2C6" strokeWidth={H * 0.05} strokeLinecap="round" opacity=".95" />
          <use href={`#${id}river`} fill="none" stroke="#F1ECE3" strokeWidth={H * 0.012} strokeLinecap="round" opacity=".8" />
          <text fontFamily="Archivo, 'Noto Sans Devanagari', 'Noto Sans Kannada', 'Noto Sans Tamil', 'Noto Sans Bengali', sans-serif" fontSize={H * 0.026} fill="#4A433B" letterSpacing="1.5" dy={H * 0.009}>
            <textPath href={`#${id}river`} startOffset="0%">
              {RIVER_WORDS.repeat(3)}
              {!reduce && <animate attributeName="startOffset" from="0%" to="-60%" dur="90s" repeatCount="indefinite" />}
            </textPath>
          </text>
        </g>
      )}
      {front}
      <rect width={W} height={H} filter={`url(#${id}grain)`} opacity=".9" style={{ mixBlendMode: 'multiply' }} />
    </svg>
  );
}

// Circular badge logo: "India runs on voice" ring around वा (from वाणी, "voice")
// sitting on a small waveform.
export function BadgeLogo({ size = 56, ring = 'INDIA RUNS ON VOICE · VANITYPE · ', invert = false }) {
  const ink = invert ? '#ECE7DF' : '#1A1511';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs><path id="ringpath" d="M50,50 m-38.5,0 a38.5,38.5 0 1,1 77,0 a38.5,38.5 0 1,1 -77,0" /></defs>
      <circle cx="50" cy="50" r="48" fill="none" stroke={ink} strokeWidth="2" />
      <circle cx="50" cy="50" r="29.5" fill="none" stroke={ink} strokeWidth="1.3" />
      <text fontFamily="Archivo, sans-serif" fontSize="8.6" fontWeight="700" letterSpacing="2.35" fill={ink}><textPath href="#ringpath" startOffset="1">{ring}</textPath></text>
      <text x="50" y="57" textAnchor="middle" fontFamily="'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', sans-serif" fontWeight="700" fontSize="25" fill={ink}>वा</text>
      {[[40, 3], [45, 6], [50, 9], [55, 6], [60, 3]].map(([x, h], i) => (
        <rect key={x} x={x - 1.3} y={66 - h / 2} width="2.6" height={h} rx="1.3" fill={i === 2 ? '#B0601A' : ink} />
      ))}
    </svg>
  );
}

// Barcode-like strip made of waveform bars.
export function WaveStrip({ seed = 5, bars = 64, height = 34, light = false }) {
  const r = rng(seed);
  return (
    <svg viewBox={`0 0 ${bars * 4} ${height}`} preserveAspectRatio="none" className={`block w-full ${light ? 'h-full' : 'h-[34px]'}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => {
        const h = height * (0.25 + 0.75 * Math.abs(Math.sin(i * 0.45 + r() * 0.8)) * (0.6 + 0.4 * r()));
        return <rect key={i} x={i * 4} y={light ? height - h : (height - h) / 2} width={r() > 0.7 ? 2.4 : 1.4} height={h} fill={light ? '#ECE7DF' : '#1A1511'} />;
      })}
    </svg>
  );
}

export function PassCard({ rows, seed, title = 'VaniType reading pass', icon }) {
  return (
    <div className="w-full border border-bright bg-[#F1ECE4] p-5 shadow-[0_18px_40px_-24px_rgba(26,21,17,.45)]">
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-bright pb-3">
        <span className="caps text-bright">{title}</span>
        {icon}
      </div>
      <dl>
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 border-b border-line/70 py-2.5">
            <dt className="caps shrink-0 text-[10px]">{k}</dt>
            <dd className="text-right text-[13px] font-bold uppercase tracking-[0.06em] text-bright">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4"><WaveStrip seed={seed} /></div>
    </div>
  );
}
