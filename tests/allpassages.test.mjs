import { Aligner } from '../src/lib/aligner.js';
import { tokenize, STOPWORDS, similarity, isLatin } from '../src/lib/text.js';
import { DICT, GLOBAL_ALTS } from '../src/data/dictionary.js';
import { PASSAGES, NATIVE_DICT } from '../src/data/passages.js';
import { pickDemoStumbles } from '../src/lib/demo.js';
import { matchAnswer } from '../src/lib/quizmatch.js';
let bad = 0;
for (const p of PASSAGES) {
  const toks = tokenize(p.text).map(t => { const e = p.lang==='en'?DICT[t.norm]:NATIVE_DICT[t.norm]; return { ...t, isStop: STOPWORDS.has(t.norm), isDict: !!e, tricky: !!e, alts: [...(e?.alt||[]), ...(GLOBAL_ALTS[t.norm]||[])].map(a=>a.replace(/[\s-]/g,'')) }; });
  const st = pickDemoStumbles(p, toks);
  const a = new Aligner(toks); let t = 0; const stumbles = [];
  let i = 0;
  while (i < toks.length) {
    if (st.includes(i) && a.mode === 'read' && !stumbles.includes(i)) {
      const w = toks[i].norm, ch = Array.from(w), lat = /[a-z]/.test(w);
      let cut = Math.max(lat?3:2, Math.ceil(ch.length*0.45)); let slip = ch.slice(0,cut).join('');
      while (cut > 2 && similarity(w, slip) >= 0.6) slip = ch.slice(0, --cut).join('');
      a.feed([slip], t += 300); const ev = a.tick(t += 2000, {});
      if (a.mode === 'hint') { stumbles.push(i); a.feed([w], t += 500); } else { console.log(`  ${p.id}: slip "${slip}" for "${w}" did NOT open a hint`); }
      i = a.cursor; continue;
    }
    const chunk = []; while (i < toks.length && chunk.length < 5 && !(st.includes(i) && !stumbles.includes(i))) chunk.push(toks[i++].norm);
    if (chunk.length) a.feed(chunk, t += 900);
    if (a.mode === 'hint') { console.log(`  ${p.id}: unexpected hint at "${toks[a.hint.index].norm}"`); bad++; a.skip(t); i = a.cursor; }
  }
  const s = a.stats();
  // quiz: correct answer text in each available language should match the right option
  let qok = 0, qn = 0;
  for (const q of p.quiz) for (const lang of Object.keys(q.q)) q.options.forEach((o, oi) => { if (!o[lang]) return; qn++; const m = matchAnswer(o[lang], q, lang); if (m?.confident && m.index === oi) qok++; else console.log(`  quiz miss ${p.id} [${lang}] opt${oi} "${o[lang]}" ->`, m?.index, m?.confident, m?.scores?.map(x=>x.toFixed(2)).join(',')); });
  const ok = a.done && stumbles.length === 2 && s.correct >= toks.length - 2 && qok === qn && new Set(stumbles.map(j=>toks[j].norm)).size === 2;
  if (!ok) bad++;
  console.log(`${ok?'OK  ':'BAD '} ${p.id.padEnd(16)} words=${String(toks.length).padStart(3)} stumbles=[${stumbles.map(j=>toks[j].norm).join(', ')}] acc=${s.accuracy}% quiz=${qok}/${qn}`);
}
console.log(bad ? `\n${bad} problems` : '\nALL PASSAGES OK');
process.exitCode = bad ? 1 : 0;
