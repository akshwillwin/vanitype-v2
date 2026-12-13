// Optional, key-free web services used only for "NCERT chapter" mode, where
// the words are not in our built-in dictionary. Everything degrades
// gracefully offline or inside sandboxed previews.
//   • Free Dictionary API (dictionaryapi.dev): English meaning + phonetics
//   • MyMemory (mymemory.translated.net): short meaning in Hindi/Kannada/Tamil/Bengali

const cache = new Map();

async function getJSON(url, ms = 4500) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; } finally { clearTimeout(t); }
}

export async function lookupEnglish(word) {
  const k = `en:${word}`;
  if (cache.has(k)) return cache.get(k);
  const data = await getJSON(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
  let out = null;
  if (Array.isArray(data) && data[0]) {
    const e = data[0];
    const def = e.meanings?.[0]?.definitions?.[0]?.definition;
    const ipa = e.phonetic || e.phonetics?.find((p) => p.text)?.text;
    if (def) out = { meaning: def.length > 110 ? `${def.slice(0, 107)}…` : def, ipa: ipa || null };
  }
  cache.set(k, out);
  return out;
}

export async function translateWord(word, lang) {
  if (!lang || lang === 'en') return null;
  const k = `${lang}:${word}`;
  if (cache.has(k)) return cache.get(k);
  const data = await getJSON(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|${lang}`);
  const txt = data?.responseData?.translatedText;
  const match = Number(data?.responseData?.match);
  // a weak match is a guess from someone else's translation memory: show none
  const out = txt && txt.toLowerCase() !== word.toLowerCase() && !/MYMEMORY|INVALID|QUERY LENGTH/i.test(txt) && !(match >= 0 && match < 0.5) ? txt : null;
  cache.set(k, out);
  return out;
}
