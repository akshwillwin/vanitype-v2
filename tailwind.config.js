/** @type {import('tailwindcss').Config} */
// Paper-and-ink editorial palette. Token names are kept from the first build
// so components did not need renaming: `ink` is the page (paper) colour and
// `amber` is the primary ink used for buttons and key numbers.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#ECE7DF',      // paper (page background)
        panel: '#E3DDD2',    // raised paper
        panel2: '#D7D0C3',
        line: '#B3AB9D',     // hairlines
        sub: '#857E73',      // unread words / muted text
        dim: '#5F584F',
        text: '#2E2822',     // body text
        bright: '#1A1511',   // correctly spoken words, headings
        amber: '#1A1511',    // primary ink: buttons, key numbers
        night: '#1E1915',    // dark ink panels
        ochre: '#B0601A',    // the one warm accent: cursor, hints
        emerald: '#2F6B4F',  // learned with a hint
        coral: '#A8432E',    // missed
      },
      fontFamily: {
        read: ['Archivo', 'Noto Sans Devanagari', 'Noto Sans Kannada', 'Noto Sans Tamil', 'Noto Sans Bengali', 'Noto Sans Gujarati', 'Noto Sans Telugu', 'system-ui', 'sans-serif'],
        mono: ['Archivo', 'Noto Sans Devanagari', 'Noto Sans Kannada', 'Noto Sans Tamil', 'Noto Sans Bengali', 'Noto Sans Gujarati', 'Noto Sans Telugu', 'system-ui', 'sans-serif'],
        display: ['Archivo', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        caret: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.35 } },
        rise: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        pulseRing: { '0%': { transform: 'scale(1)', opacity: 0.55 }, '100%': { transform: 'scale(1.9)', opacity: 0 } },
        drift: { '0%,100%': { transform: 'translateX(0)' }, '50%': { transform: 'translateX(-2.5%)' } },
      },
      animation: {
        caret: 'caret 1.1s ease-in-out infinite',
        rise: 'rise .22s ease-out both',
        pulseRing: 'pulseRing 1.6s ease-out infinite',
        drift: 'drift 18s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
