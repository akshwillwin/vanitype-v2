// A noisy room (a bus, a classroom): the mic hears a voice but the recogniser
// returns no words. Before, a "stalled" card opened on word after word. Now:
// the on-device engine is swapped for the cloud one once, then a notice says
// the words cannot be made out, and no stall card marches over the passage.
// A quiet reader who stops still gets one stall card, then the notice.
// Chromium's fake microphone plays a speech-like sound (voiced, pitch moving,
// pulsing at syllable rate) on a loop: to the app, someone talking nonstop. Run with `npx vite preview --port 4173` serving the build.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../package.json', import.meta.url));
const { chromium } = require('playwright');
const MOCK = readFileSync(new URL('./mocks.js', import.meta.url), 'utf8');

let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };
const NOTICE = '[role=status][aria-label="Cannot hear the words"]';
const CARD = '[role=dialog][aria-label^="Pronunciation help"]';

async function open(browser, { voice }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: voice ? ['microphone'] : [] });
  await ctx.addInitScript(MOCK);
  // on-device recognition is on offer, as in Chrome on Windows
  await ctx.addInitScript(() => { const R = window.SpeechRecognition; R.available = async () => 'available'; R.prototype.processLocally = false; });
  if (!voice) await ctx.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('no mic in this test')); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://localhost:4173/#read');
  await page.waitForTimeout(700);
  await page.click('button[aria-label="Start reading aloud"]');
  await page.waitForFunction(() => window.__rec?.alive);
  return { ctx, page, errors };
}
const engines = (page) => page.evaluate(() => window.__recs.map((r) => (r.processLocally ? 'on-device' : 'cloud')));
const say = async (page, text) => {
  const ws = text.split(' ');
  for (let k = 1; k <= ws.length; k++) { await page.evaluate((t) => window.__emit(t, false), ws.slice(0, k).join(' ')); await page.waitForTimeout(220); }
  await page.evaluate((t) => window.__emit(t, true), text);
  await page.waitForTimeout(150);
};

// 6 s of a voice-like sound, 16 kHz mono 16-bit
const talk = (() => {
  const rate = 16000, n = rate * 6, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const f0 = 150 + 50 * Math.sin(2 * Math.PI * 0.7 * t) + 20 * Math.sin(2 * Math.PI * 3.1 * t);
    ph += (2 * Math.PI * f0) / rate;
    let v = 0;
    for (let h = 1; h <= 12; h++) v += Math.sin(h * ph) / h;
    const env = 0.55 + 0.45 * Math.sin(2 * Math.PI * 4 * t); // syllables
    b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v * env * 0.35)) * 32767), 44 + i * 2);
  }
  const file = join(mkdtempSync(join(tmpdir(), 'vanitype-')), 'talk.wav');
  writeFileSync(file, b);
  return file;
})();
const browser = await chromium.launch({ args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${talk}`] });

// 1. talking into noise: a voice, no words
let { ctx, page, errors } = await open(browser, { voice: true });
await say(page, 'green plants are the only living things');
await page.waitForFunction(() => window.__recs.some((r) => !r.processLocally), null, { timeout: 15000 }).catch(() => {});
let eng = await engines(page);
check('voice but no words: on-device swapped for cloud, once', eng[0] === 'on-device' && eng.at(-1) === 'cloud' && eng.filter((e) => e === 'cloud').length >= 1, eng.join(','));
let cards = 0;
for (let t = 0; t < 26; t++) { await page.waitForTimeout(1000); cards = Math.max(cards, await page.locator(CARD).count()); }
check('voice but no words: no stall card over 30 s', cards === 0);
check('voice but no words: the notice says so', await page.locator(NOTICE).count() === 1);
eng = await engines(page);
check('voice but no words: no second engine swap', eng.filter((e) => e === 'on-device').length === 1 && new Set(eng.slice(1)).size <= 1, eng.join(','));
await say(page, 'that can make their own food');
check('words again: the notice goes', await page.locator(NOTICE).count() === 0);
check('no page errors', !errors.length, errors.join(' | '));
await ctx.close();

// 2. a quiet room, the reader stops: one stall card, then the notice
({ ctx, page, errors } = await open(browser, { voice: false }));
await say(page, 'green plants are the only living things');
await page.waitForSelector(CARD, { timeout: 15000 });
check('quiet, stopped: one stall card', await page.locator(CARD).count() === 1);
await page.keyboard.press('Tab'); // skip
await page.waitForTimeout(300);
if (await page.locator(CARD).count()) await page.click('button:has-text("Skip"), button[aria-label*="kip"]').catch(() => {});
await page.waitForTimeout(300);
check('quiet, stopped: card skipped', await page.locator(CARD).count() === 0);
cards = 0;
for (let t = 0; t < 20; t++) { await page.waitForTimeout(1000); cards = Math.max(cards, await page.locator(CARD).count()); }
check('quiet, still nothing heard: no second stall card', cards === 0);
check('quiet, still nothing heard: the notice shows', await page.locator(NOTICE).count() === 1);
check('quiet: engine left alone (no voice heard)', (await engines(page)).every((e) => e === 'on-device'), (await engines(page)).join(','));
check('no page errors', !errors.length, errors.join(' | '));
await ctx.close();

// 3. reading normally over the tone: words keep coming, nothing changes
({ ctx, page, errors } = await open(browser, { voice: true }));
for (const ph of ['green plants are the only living things', 'that can make their own food', 'this process is called photosynthesis', 'the leaves contain a green pigment']) await say(page, ph);
check('reading normally: no notice', await page.locator(NOTICE).count() === 0);
check('reading normally: engine kept on-device', (await engines(page)).every((e) => e === 'on-device'), (await engines(page)).join(','));
check('no page errors', !errors.length, errors.join(' | '));
await ctx.close();

await browser.close();
console.log(fails ? `\n${fails} FAILED (cannot hear)` : '\nCANNOT HEAR PASSES');
process.exit(fails ? 1 : 0);
