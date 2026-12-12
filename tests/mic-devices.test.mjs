// Which devices open VaniType's own microphone stream next to the recogniser.
// Android: a second capture can block recognition. iPhone / iPad: one audio
// session is shared, a second capture degrades what Apple's recogniser hears,
// and it cannot take the cleaned track anyway. Desktop: yes (noise cleanup).
let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };
const UA = {
  windows: ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 0],
  mac: ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 0],
  android: ['Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36', 5],
  iphoneChrome: ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_7_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158.0.8127.86 Mobile/15E148 Safari/604.1', 5],
  iphoneSafari: ['Mozilla/5.0 (iPhone; CPU iPhone OS 26_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', 5],
  ipadDesktop: ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', 5],
};
globalThis.window = {};
let n = 0;
async function load(kind, search = '') {
  const [ua, touch] = UA[kind];
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: ua, maxTouchPoints: touch, mediaDevices: { getUserMedia: () => {} } }, configurable: true });
  globalThis.location = { search };
  return import(`../src/lib/mic.js?v=${n++}`);
}
for (const k of ['windows', 'mac']) check(`${k}: own cleaned stream`, (await load(k)).wantMic() === true);
for (const k of ['android', 'iphoneChrome', 'iphoneSafari', 'ipadDesktop']) check(`${k}: recogniser keeps the mic to itself`, (await load(k)).wantMic() === false);
check('iPhone detected (Chrome and Safari)', (await load('iphoneChrome')).IOS && (await load('iphoneSafari')).IOS);
check('iPad asking for desktop pages detected', (await load('ipadDesktop')).IOS === true);
check('a Mac is not an iPad', (await load('mac')).IOS === false);
check('?mic=off: never', (await load('windows', '?mic=off')).wantMic() === false);

// Bluetooth headset mics (phone-call quality) vs built-in and wired ones
const m = await load('windows');
const BT = ['Default - Headset (AirPods Pro) (Bluetooth)', 'Headset Microphone (AirPods Pro Hands-Free AG Audio)', 'AirPods Pro', 'Headset (WH-1000XM4 Hands-Free AG Audio)',
  'Galaxy Buds2 Pro', 'boAt Rockerz 450', 'JBL Tune 510BT', 'Bluetooth headset', 'Jabra Elite 75t', 'Bose QC45', 'Soundcore Life Q30', 'Nothing Ear (2)', 'Buds3 Pro', 'OnePlus Buds 3'];
const WIRED = ['Microphone Array (Realtek(R) Audio)', 'Default - Microphone (Realtek(R) Audio)', 'MacBook Pro Microphone', 'Headset Microphone (USB Audio Device)',
  'Microphone (HyperX Cloud II Wireless)', 'Built-in Microphone', 'Speakerphone', 'Headset earpiece', 'Logitech USB Headset', 'Blue Yeti', ''];
for (const l of BT) check(`bluetooth: "${l}"`, m.isBluetoothMic(l) === true);
for (const l of WIRED) check(`not bluetooth: "${l}"`, m.isBluetoothMic(l) === false);

console.log(fails ? `\n${fails} FAILED (mic devices)` : '\nALL MIC DEVICES PASS');
process.exit(fails ? 1 : 0);
