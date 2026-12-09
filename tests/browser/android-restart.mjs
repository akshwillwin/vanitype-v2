// In a real browser emulating an Android phone (Pixel 7): Chrome ends the
// recognition session after every phrase and the next words fall into the
// deaf gap before the new session hears again. The reader must show no red
// "skipped" words and no correction cards for words lost that way, and the
// reading must finish and move on to the quiz.
// Run: npm run build && npx vite preview --port 4173 & node tests/browser/android-restart.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const MOCK = readFileSync(new URL('./mocks.js', import.meta.url), 'utf8');
const URL_ = process.env.APP_URL || 'http://localhost:4173/?debug#read';
const LOST = Number(process.env.LOST || 2);

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ ...devices['Pixel 7'] });
await ctx.addInitScript(MOCK);
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(URL_);
await page.waitForTimeout(800);
await page.click('button[aria-label="Start reading aloud"]');
await page.waitForFunction(() => window.__rec?.alive, null, { timeout: 5000 });

await page.evaluate(() => {
  window.__trace = [];
  const al = window.__vani?.current?.al;
  if (!al) return;
  for (const m of ['interim', 'final', 'noteGap']) {
    const f = al[m].bind(al);
    al[m] = (...a) => { const c0 = al.cursor; const r = f(...a); window.__trace.push(`${m}(${Array.isArray(a[0]) ? a[0].join(' ') : a[0]}) ${c0}->${al.cursor}`); return r; };
  }
});
const W = 'section[aria-label="Reading passage"] .w';
const words = await page.$$eval(W, (els) => els.map((e) => e.textContent.toLowerCase().replace(/[^\p{L}\p{M}\p{N}']/gu, '')));
let i = 0, phrase = 0, sessions = 1, lost = 0;
while (i < words.length) {
  const len = 4 + (phrase++ % 4);
  const said = words.slice(i, i + len);
  i += said.length;
  for (let k = 1; k <= said.length; k++) { await page.evaluate((t) => window.__emit(t, false), said.slice(0, k).join(' ')); await page.waitForTimeout(60); }
  await page.evaluate((t) => window.__emit(t, true), said.join(' '));
  await page.waitForTimeout(60);
  if (i >= words.length) break;
  // Android ends the session; the child reads on into the gap
  const n = await page.evaluate(() => { const before = window.__recs.length; const r = window.__rec; r.onaudioend?.(); r.alive = false; r.onend?.(); return before; });
  const restarted = await page.waitForFunction((m) => window.__recs.length > m && window.__rec.alive, n, { timeout: 3000 }).then(() => true, () => false);
  if (!restarted) { console.log('FAIL the app did not restart listening'); break; }
  sessions++;
  // the child reads on while Chrome is deaf; then audio starts again
  const gap = Math.min(LOST, words.length - i);
  i += gap; lost += gap;
  await page.waitForTimeout(gap * 350);
  await page.evaluate(() => window.__rec.onaudiostart?.());
}
await page.waitForTimeout(2200); // a gap at the very end: the reading still finishes
const marks = await page.evaluate((sel) => ({
  skipped: [...document.querySelectorAll(sel)].filter((e) => /w-skipped|w-wrong|w-missed/.test(e.className)).map((e) => e.textContent),
  hint: !!document.querySelector('[role=dialog]'),
  quiz: !!document.querySelector('#quiz-title'),
  progress: document.querySelector('[aria-live=off]')?.textContent || '',
  pending: [...document.querySelectorAll(sel)].map((e, k) => (/w-pending|w-current|w-preview/.test(e.className) ? `${k}:${e.textContent}` : null)).filter(Boolean).slice(0, 8),
}), W);
if (!marks.quiz) {
  console.log('  stuck at:', marks.progress, '| not yet read:', marks.pending.join(' '));
  console.log((await page.evaluate(() => window.__trace.slice(-12))).join('\n'));
  console.log(await page.evaluate(() => { const s = window.__vani?.current, al = s?.al; return JSON.stringify({ mode: al?.mode, cursor: al?.cursor, pending: al?.pending, gap: al?.gap, utt: al?.utt, liveErr: al?.liveErr, ended: s?.ended, hintMuted: s?.hintMuted, interimActive: s?.interimActive, lastLog: al?.log.slice(-3) }); }));
  console.log(await page.evaluate(() => { const al = window.__vani?.current?.al; if (!al) return 'no session'; return al.tokens.map((t, k) => `${k}:${t.norm}${al.inGap[k] ? '(gap)' : ''}=${al.heard[k] ?? '-'}`).join(' '); }));
}

let ok = true;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${extra ? ` (${extra})` : ''}`); if (!cond) ok = false; };
console.log(`read ${words.length} words in ${sessions} Android sessions, ${lost} words lost in restart gaps (${LOST} per restart)`);
check('listening restarted after every session', sessions > 10);
check('no word marked skipped or wrong for words lost in gaps', marks.skipped.length === 0, marks.skipped.join(', '));
check('no correction card for lost words', !marks.hint);
check('the reading finished and went on to the quiz', marks.quiz);
check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(ok ? '\nANDROID RESTARTS IN THE BROWSER PASS' : '\nANDROID BROWSER TEST FAILED');
process.exit(ok ? 0 : 1);
