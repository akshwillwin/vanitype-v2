// The online voice, in a browser whose voices are English and Hindi only (as
// Chrome on Windows): a demo of a Kannada, Tamil, Telugu, Bengali, Marathi or
// Gujarati passage must be read aloud through the online voice (Google
// Translate's speech link, answered here by a stand-in), with no referrer;
// English and Hindi keep the browser's own voices; when the link fails, the
// demo still runs to the end in silence.
// Run with `npx vite preview --port 4173` serving the build.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../package.json', import.meta.url));
const { chromium } = require('playwright');
const MOCK = readFileSync(new URL('./mocks.js', import.meta.url), 'utf8');
const URL_ = 'http://localhost:4173/#read';

// 0.3 s of silence, 8 kHz mono 8-bit
const wav = (() => {
  const n = 2400, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
})();

let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };

async function demo(browser, id, { broken = false, ms = 9000 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(MOCK);
  await ctx.addInitScript((pid) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('vanitype.v1', JSON.stringify({ settings: { passageId: pid } })); } }, id);
  const cloud = [];
  await ctx.route('https://translate.google.com/**', (route) => {
    const u = new URL(route.request().url());
    cloud.push({ tl: u.searchParams.get('tl'), q: u.searchParams.get('q'), referer: route.request().headers().referer || null });
    return broken ? route.abort() : route.fulfill({ status: 200, contentType: 'audio/wav', body: wav });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL_);
  await page.waitForTimeout(700);
  await page.click('footer label');
  await page.click('button[aria-label="Start demo reading"]');
  const lit = [];
  for (let t = 0; t < ms; t += 1500) {
    await page.waitForTimeout(1500);
    lit.push(await page.evaluate(() => [...document.querySelectorAll('section[aria-label="Reading passage"] .w')].filter((e) => /w-correct|w-recovered|w-preview/.test(e.className)).length));
  }
  const local = await page.evaluate(() => window.__spoken.filter((s) => !s.dropped && s.text.trim()).length);
  await ctx.close();
  return { cloud, lit, local, errors };
}

const browser = await chromium.launch({ args: ['--no-sandbox'] });
for (const [id, lang] of [['kn-neeru', 'kn'], ['ta-thenee', 'ta'], ['te-adavi', 'te'], ['bn-nodi', 'bn'], ['mr-paus', 'mr'], ['gu-surya', 'gu']]) {
  const r = await demo(browser, id);
  const mine = r.cloud.filter((c) => c.tl === lang);
  check(`${lang}: demo read aloud by the online voice`, mine.length >= 3 && mine.every((c) => c.q && c.q.length <= 180), `requests ${JSON.stringify(r.cloud.slice(0, 3))}`);
  check(`${lang}: no referrer sent`, r.cloud.every((c) => !c.referer), JSON.stringify(r.cloud.map((c) => c.referer)));
  check(`${lang}: words light up as it reads`, r.lit.at(-1) > 5 && r.lit.at(-1) > r.lit[0], r.lit.join(','));
  check(`${lang}: no page errors`, !r.errors.length, r.errors.join(' | '));
}
for (const [id, lang] of [['c7-photo', 'en'], ['hi-ped', 'hi']]) {
  const r = await demo(browser, id, { ms: 6000 });
  check(`${lang}: the browser's own voice, never the online one`, !r.cloud.length && r.local >= 2, `cloud ${r.cloud.length}, local ${r.local}`);
}
const r = await demo(browser, 'kn-neeru', { broken: true, ms: 15000 });
check('online voice unreachable: demo still reads on in silence', r.lit.at(-1) > 10, r.lit.join(','));
check('online voice unreachable: given up after a few tries', r.cloud.length <= 4, `${r.cloud.length} requests`);
check('online voice unreachable: no page errors', !r.errors.length, r.errors.join(' | '));
await browser.close();
console.log(fails ? `\n${fails} FAILED (online voice)` : '\nONLINE VOICE PASSES');
process.exit(fails ? 1 : 0);
