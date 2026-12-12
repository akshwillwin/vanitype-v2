// The Bluetooth mic tip: shown when the mic in use is a Bluetooth headset
// (AirPods...), not for a built-in mic, again when a headset is connected
// mid-reading, and gone for the rest of the visit once dismissed.
// Run with `npx vite preview --port 4173` serving the build.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../../package.json', import.meta.url));
const { chromium } = require('playwright');
const MOCK = readFileSync(new URL('./mocks.js', import.meta.url), 'utf8');

let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };
const TIP = '[role=status][aria-label="Microphone tip"]';

async function open(browser, label) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.addInitScript(MOCK);
  await ctx.addInitScript((l) => {
    window.__micLabel = l;
    const md = navigator.mediaDevices;
    md.getUserMedia = () => Promise.reject(new Error('no device in the test'));
    md.enumerateDevices = async () => [{ kind: 'audioinput', deviceId: 'default', label: window.__micLabel }, { kind: 'audiooutput', deviceId: 'default', label: 'Speakers' }];
  }, label);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('http://localhost:4173/#read');
  await page.waitForTimeout(700);
  await page.click('button[aria-label="Start reading aloud"]');
  await page.waitForTimeout(800);
  return { ctx, page, errors };
}

const browser = await chromium.launch({ args: ['--no-sandbox'] });

let { ctx, page, errors } = await open(browser, 'Default - Headset (AirPods Pro) (Bluetooth)');
check('AirPods: tip shown', await page.locator(TIP).count() === 1);
await page.click('button[aria-label="Dismiss microphone tip"]');
await page.waitForTimeout(200);
check('dismissed: tip gone', await page.locator(TIP).count() === 0);
await page.reload();
await page.waitForTimeout(700);
await page.click('button[aria-label="Start reading aloud"]');
await page.waitForTimeout(800);
check('dismissed: stays gone for the visit', await page.locator(TIP).count() === 0);
check('no page errors', !errors.length, errors.join(' | '));
await ctx.close();

({ ctx, page, errors } = await open(browser, 'Default - Microphone Array (Realtek(R) Audio)'));
check('built-in mic: no tip', await page.locator(TIP).count() === 0);
// AirPods connected mid-reading
await page.evaluate(() => { window.__micLabel = 'Headset Microphone (AirPods Pro Hands-Free AG Audio)'; navigator.mediaDevices.dispatchEvent(new Event('devicechange')); });
await page.waitForTimeout(400);
check('headset connected mid-reading: tip shown', await page.locator(TIP).count() === 1);
// and taken off again
await page.evaluate(() => { window.__micLabel = 'Default - Microphone Array (Realtek(R) Audio)'; navigator.mediaDevices.dispatchEvent(new Event('devicechange')); });
await page.waitForTimeout(400);
check('headset taken off: tip gone', await page.locator(TIP).count() === 0);
check('no page errors', !errors.length, errors.join(' | '));
await ctx.close();

await browser.close();
console.log(fails ? `\n${fails} FAILED (bluetooth tip)` : '\nBLUETOOTH TIP PASSES');
process.exit(fails ? 1 : 0);
