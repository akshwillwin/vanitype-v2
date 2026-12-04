// Stream every passage through the LIVE path the way Chrome does (growing
// interim results, then a final) and require zero false red words or hints,
// both for clean reading and with Indian-English accent variants mixed in.
import { Aligner } from '../src/lib/aligner.js';
import { tokenize, STOPWORDS, isLatin } from '../src/lib/text.js';
import { DICT, GLOBAL_ALTS } from '../src/data/dictionary.js';
import { PASSAGES, NATIVE_DICT } from '../src/data/passages.js';

const KNOWN = new Set(['meena','arjun','priya','ambedkar','robert','hooke','mahatma','gandhi','champaran','kheda','ahmedabad','kerala','india','indian','mohenjodaro','harappan','earth','south','africa','ocean','great','bath']);
const build = (p) => { const tk = tokenize(p.text); return tk.map((t, i) => { const e = p.lang==='en'?DICT[t.norm]:NATIVE_DICT[t.norm]; const word = t.display.replace(/^[^\p{L}]+/u,''); const ss = i===0 || /[.!?।:"“”]$/.test(tk[i-1].display);
  return { ...t, isStop: STOPWORDS.has(t.norm), isDict: !!e, tricky: !!e, alts: [...(e?.alt||[]), ...(GLOBAL_ALTS[t.norm]||[])].map(a=>a.replace(/[\s-]/g,'')), isName: !e && isLatin(t.norm) && (KNOWN.has(t.norm) || (!ss && /^[A-Z]/.test(word) && !STOPWORDS.has(t.norm))) }; }); };

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// accent-style recogniser variants for ordinary words
function accent(w, tok) {
  if (!isLatin(w) || tok.isDict || w.length < 4 || rnd() > 0.14) return w;
  if (tok.isName) return w.slice(0, -1) + 'a';                    // garbled name
  const opts = [w.replace(/v/, 'w'), w.replace(/w/, 'v'), w.replace(/th/, 't'), w.replace(/s$/, ''), w.replace(/ed$/, 'd'), w.replace(/ee/, 'i')];
  const o = opts.filter((x) => x !== w);
  return o.length ? o[Math.floor(rnd() * o.length)] : w;
}

let bad = 0;
for (const mode of ['clean', 'accent']) {
  for (const p of PASSAGES) {
    const toks = build(p);
    const a = new Aligner(toks);
    let t = 1000, falseRed = 0, falseHint = [];
    let i = 0;
    while (i < toks.length) {
      const phrase = [];
      while (i < toks.length && phrase.length < 7) { phrase.push(mode === 'accent' ? accent(toks[i].norm, toks[i]) : toks[i].norm); i++; if (/[.,;!?।]$/.test(toks[i-1].display)) break; }
      for (let k = 1; k <= phrase.length; k++) {
        const r = a.interim(phrase.slice(0, k), t += 280);
        if (r.error !== null) falseRed++;
        r.events.filter(e => e.type === 'stumble').forEach(e => falseHint.push(`${toks[e.index].norm}←"${e.heard}"`));
        if (a.mode === 'hint') { a.skip(t); }
        const tk = a.tick(t, {}); if (tk) { falseHint.push(`tick:${toks[tk.index].norm}`); a.skip(t); }
      }
      const ev = a.final(phrase, t += 300);
      ev.filter(e => e.type === 'stumble').forEach(e => falseHint.push(`${toks[e.index].norm}←"${e.heard}" (final)`));
      if (a.mode === 'hint') a.skip(t);
    }
    const s = a.stats();
    const ok = a.done && falseRed === 0 && falseHint.length === 0;
    if (!ok) bad++;
    if (!ok || mode === 'accent') console.log(`${ok ? 'OK ' : 'BAD'} [${mode}] ${p.id.padEnd(16)} acc=${s.accuracy}% red=${falseRed} hints=${falseHint.length} ${falseHint.slice(0,4).join(' | ')}`);
  }
}
console.log(bad ? `\n${bad} PROBLEMS` : '\nNO FALSE CORRECTIONS IN ANY PASSAGE (clean + accent)');
process.exitCode = bad ? 1 : 0;
