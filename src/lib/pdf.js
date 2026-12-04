// Turn an NCERT chapter PDF (downloaded by the student from ncert.nic.in)
// into reading-sized passages, entirely in the browser. pdf.js is loaded on
// demand from a public CDN and runs on the main thread (no worker file needed).

const VERSION = '3.11.174';
const SOURCES = [
  `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${VERSION}`,
  `https://cdn.jsdelivr.net/npm/pdfjs-dist@${VERSION}/build`,
];

const loadScript = (src) => new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = src; s.async = true; s.crossOrigin = 'anonymous';
  s.onload = res; s.onerror = () => rej(new Error(`failed ${src}`));
  document.head.appendChild(s);
});

let ready = null;
export function loadPdfJs(base) {
  if (window.pdfjsLib && window.pdfjsWorker) return Promise.resolve(window.pdfjsLib);
  if (ready) return ready;
  const bases = base ? [base] : SOURCES;
  ready = (async () => {
    for (const b of bases) {
      try {
        if (!window.pdfjsWorker) await loadScript(`${b}/pdf.worker.min.js`);
        if (!window.pdfjsLib) await loadScript(`${b}/pdf.min.js`);
        if (window.pdfjsLib) return window.pdfjsLib;
      } catch { /* try next CDN */ }
    }
    ready = null;
    throw new Error('pdf-unavailable');
  })();
  return ready;
}

export async function pdfToText(file, onProgress) {
  const lib = await loadPdfJs(window.__VANI_PDF_BASE);
  const buf = await file.arrayBuffer();
  const doc = await lib.getDocument({ data: buf, isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise;
  const pages = [];
  const max = Math.min(doc.numPages, 40);
  for (let p = 1; p <= max; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    let text = '', lastY = null;
    // Lines join with "\n"; a vertical gap clearly larger than normal line
    // spacing starts a new paragraph ("\n\n").
    const ys = [];
    tc.items.forEach((it) => { const y = it.transform?.[5]; if (y !== undefined && it.str.trim()) ys.push(y); });
    const gaps = ys.slice(1).map((y, i) => Math.abs(ys[i] - y)).filter((g) => g > 1).sort((a, b) => a - b);
    const lineGap = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 14;
    tc.items.forEach((it) => {
      const y = it.transform?.[5];
      if (!it.str && !it.hasEOL) return;
      if (lastY !== null && y !== undefined && it.str.trim() && Math.abs(y - lastY) > 1) {
        const para = Math.abs(y - lastY) > lineGap * 1.45;
        text = text.replace(/[ \n]+$/, '') + (para ? '\n\n' : '\n');
      } else if (it.hasEOL && !it.str) {
        if (!text.endsWith('\n')) text += '\n';
      }
      text += it.str;
      if (it.str.trim() && y !== undefined) lastY = y;
    });
    pages.push(text);
    onProgress?.(p / max);
  }
  return pages.join('\n\n');
}

// Clean extracted text and cut it into ~90–130 word passages at sentence ends.
export function chunkPassages(raw, target = 110) {
  const cleaned = String(raw)
    .replace(/\r/g, '')
    .replace(/(\w)-\n(\w)/g, '$1$2')       // re-join hyphenated line breaks
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((p) => p.split(' ').length >= 8 && /[a-zA-Zऀ-෿]/.test(p))
    .filter((p) => !/^(fig(ure)?\.?|table|activity|exercises?|keywords|what you have learnt|reprint|©)/i.test(p))
    .join(' ');
  const sentences = cleaned.match(/[^.!?।]+[.!?।]+["”’)]?\s*/g) || (cleaned ? [cleaned] : []);
  const out = [];
  let cur = '';
  sentences.forEach((s) => {
    const next = `${cur}${s}`;
    const wc = next.trim().split(/\s+/).length;
    if (wc > target + 25 && cur) { out.push(cur.trim()); cur = s; } else cur = next;
    if (cur.trim().split(/\s+/).length >= target) { out.push(cur.trim()); cur = ''; }
  });
  if (cur.trim().split(/\s+/).length >= 25) out.push(cur.trim());
  return out.slice(0, 60);
}
