import { similarity } from './text.js';

// Demo Mode: a simulated student reads the passage ALOUD (text-to-speech),
// phrase by phrase, through the SAME engine as the microphone. Words light up
// as they are spoken. The student deliberately stumbles on two hard words, so
// the buzz, the hint card and the coach's pronunciation can be shown on stage.

const sleep = (ms, signal) => new Promise((res) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); res(); }, { once: true });
});

async function waitFor(fn, timeout, signal) {
  const t0 = Date.now();
  while (!signal?.aborted && Date.now() - t0 < timeout) {
    if (fn()) return true;
    await sleep(80, signal);
  }
  return false;
}

export function pickDemoStumbles(passage, tokens) {
  const wanted = passage?.demoStumbles || [];
  const idx = [];
  wanted.forEach((w) => { const i = tokens.findIndex((t) => t.norm === w); if (i >= 0) idx.push(i); });
  if (idx.length >= 2) return idx.slice(0, 2);
  // first two hard words, spaced apart, early enough for a short stage demo
  const gap = Math.min(12, Math.floor(tokens.length / 4));
  const cp = (t) => Array.from(t.norm).length;
  const take = (pred) => tokens.forEach((t, i) => {
    if (idx.length >= 2 || i <= 6 || idx.includes(i) || !pred(t)) return;
    if (idx.some((j) => Math.abs(j - i) < gap || tokens[j].norm === t.norm)) return;
    idx.push(i);
  });
  take((t) => t.isDict && cp(t) >= 5);
  take((t) => t.isDict && cp(t) >= 4);
  take((t) => t.tricky && cp(t) >= 5);
  take((t) => !t.isStop && t.norm.length >= 7);
  if (idx.length < 2) {
    const longest = tokens.map((t, i) => [i, t.norm.length]).filter(([i]) => i > 2 && !idx.includes(i)).sort((a, b) => b[1] - a[1]);
    while (idx.length < 2 && longest.length) idx.push(longest.shift()[0]);
  }
  return idx.sort((a, b) => a - b);
}

// voice: { available, speak(text, { rate, onWord, onStart }) → Promise<boolean> }
export async function runDemo({ tokens, stumbles, emitInterim, emitFinal, getMode, getCursor, isHintReady, onLevel, signal, voice, introDone, wpm = 138 }) {
  const n = tokens.length;
  const slipped = new Set();
  const perWord = 60000 / wpm;

  // Speak `words` (shown as `text`) and stream them to the engine as live
  // results while the audio plays, then send them as a final result.
  const say = async (words, text, starts, rate = 0.95) => {
    let shown = 0;
    const show = (k) => {
      k = Math.min(words.length, k);
      if (k <= shown || signal.aborted) return;
      shown = k;
      emitInterim(words.slice(0, k));
      onLevel?.(0.5 + Math.random() * 0.45);
    };
    let spoke = false;
    if (voice?.available) {
      // estimated start time of each word, used when the voice gives no word events
      const durs = words.map((w) => (140 + Array.from(w).length * 58) / rate);
      const cum = durs.reduce((a, d, i) => { a.push((a[i - 1] ?? 0) + (i ? durs[i - 1] : 0)); return a; }, []);
      let boundary = false, timer = null, began = 0;
      const startClock = () => {
        if (timer) return;
        began = Date.now();
        timer = setInterval(() => {
          if (boundary) return;
          const el = Date.now() - began;
          let k = 0;
          while (k < cum.length && cum[k] <= el) k++;
          show(k);
        }, 50);
      };
      const fallbackStart = setTimeout(startClock, 450);
      spoke = await voice.speak(text, {
        rate,
        onStart: startClock,
        onWord: (ci) => {
          boundary = true;
          let k = 0;
          while (k + 1 < starts.length && starts[k + 1] <= ci) k++;
          show(k + 1);
        },
      });
      clearTimeout(fallbackStart);
      clearInterval(timer);
    }
    if (!spoke) { // no voice: keep the same rhythm silently
      for (let k = shown + 1; k <= words.length && !signal.aborted; k++) { show(k); await sleep(perWord * (0.75 + Math.random() * 0.5) / rate * 0.95, signal); }
    }
    if (signal.aborted) return;
    emitInterim(words);
    emitFinal(words);
    emitInterim([]);
    onLevel?.(0.08);
  };

  const sayTokens = (from, to) => {
    const words = [], starts = [];
    let text = '';
    for (let k = from; k < to; k++) {
      words.push(tokens[k].norm);
      starts.push(text.length);
      text += tokens[k].display + (tokens[k].joinNext ? '' : ' ');
    }
    return say(words, text.trim(), starts);
  };

  await introDone;
  await sleep(450, signal);
  let i = 0;
  while (i < n && !signal.aborted) {
    if (getMode() === 'done') return;
    if (getMode() === 'read') i = Math.max(i, getCursor());
    if (i >= n) break;

    if (stumbles.includes(i) && !slipped.has(i)) {
      slipped.add(i);
      const w = tokens[i].norm;
      const chars = Array.from(w);
      let cut = Math.max(/[a-z]/.test(w) ? 3 : 2, Math.ceil(chars.length * 0.45));
      let slip = chars.slice(0, cut).join('');
      while (cut > 2 && similarity(w, slip) >= 0.6) slip = chars.slice(0, --cut).join(''); // clearly wrong
      await sleep(420, signal);                          // a hesitation…
      await say([slip], `${slip}…`, [0], 0.72);          // …a wrong, partial attempt
      const hinted = await waitFor(() => getMode() === 'hint', 4000, signal);
      if (hinted) {
        await sleep(300, signal);
        await waitFor(() => isHintReady(), 12000, signal); // the coach says the word
        await sleep(700, signal);
        const word = tokens[i].display.replace(/[^\p{L}\p{M}\p{N}'’]/gu, '');
        await say([w], word, [0], 0.82);                   // the student repeats it
        await waitFor(() => getMode() !== 'hint', 3000, signal);
        await sleep(300, signal);
      }
      i = getCursor();
      continue;
    }

    // a natural phrase: up to punctuation, a planned stumble, or ~10 words
    const from = i;
    while (i < n) {
      if (stumbles.includes(i) && !slipped.has(i) && i > from) break;
      if (stumbles.includes(i) && !slipped.has(i)) break;
      i++;
      if (/[.,;:!?।"”]$/.test(tokens[i - 1].display) || i - from >= 10) break;
    }
    if (i === from) continue;
    await sayTokens(from, i);
    if (!voice?.available) {
      const last = tokens[i - 1]?.display || '';
      await sleep(/[.!?।]["”]?$/.test(last) ? 480 : /[,;:]$/.test(last) ? 240 : 80, signal);
    } else await sleep(90, signal);
  }
}
