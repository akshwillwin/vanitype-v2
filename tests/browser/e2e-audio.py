import asyncio, json
from playwright.async_api import async_playwright
URL = 'http://localhost:4173/#read'
MOCK = open(__import__('pathlib').Path(__file__).with_name('mocks.js')).read()
def cls(i): return f"document.querySelectorAll('section[aria-label=\"Reading passage\"] .w')[{i}].className"

async def demo_run(b, boundary):
    ctx = await b.new_context(viewport={'width':1280,'height':860})
    await ctx.add_init_script(f"window.__boundary = {str(boundary).lower()};\n" + MOCK)
    page = await ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.goto(URL); await page.wait_for_timeout(700)
    await page.click('footer label'); await page.click('button[aria-label="Start demo reading"]')
    # sample highlighting while the first phrase is being spoken
    samples = []
    for _ in range(30):
        await page.wait_for_timeout(300)
        samples.append(await page.evaluate("[...document.querySelectorAll('section[aria-label=\"Reading passage\"] .w')].filter(e=>/w-correct|w-preview/.test(e.className)).length"))
    await page.wait_for_selector('[role=dialog][aria-label="Pronunciation help for photosynthesis"]', timeout=40000)
    await page.wait_for_selector('#quiz-title', timeout=120000)
    await page.wait_for_selector('section[aria-label=Results]', timeout=90000)
    spoken = await page.evaluate('window.__spoken')
    await ctx.close()
    return samples, spoken, errs

async def live_run(b):
    ctx = await b.new_context(viewport={'width':1280,'height':860})
    await ctx.add_init_script(MOCK)
    page = await ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    await page.goto(URL); await page.wait_for_timeout(700)
    await page.click('button[aria-label="Start reading aloud"]'); await page.wait_for_timeout(300)
    words = 'green plants are the only living things that can make their own food'.split()
    progress = []
    for k in range(1, len(words)+1):
        await page.evaluate(f"window.__emit({json.dumps(' '.join(words[:k]))}, false)")
        await page.wait_for_timeout(120)
        progress.append(await page.evaluate("[...document.querySelectorAll('section[aria-label=\"Reading passage\"] .w')].filter(e=>/w-correct/.test(e.className)).length"))
    await page.evaluate(f"window.__emit({json.dumps(' '.join(words))}, true)"); await page.wait_for_timeout(150)
    after_final = await page.evaluate("[...document.querySelectorAll('section[aria-label=\"Reading passage\"] .w')].filter(e=>/w-correct/.test(e.className)).length")
    # mispronounce a dictionary word
    await page.evaluate("window.__emit('this process is called photo', false)"); await page.wait_for_timeout(120)
    await page.evaluate("window.__emit('this process is called photo sin', true)"); await page.wait_for_timeout(400)
    hint = await page.evaluate("!!document.querySelector('[role=dialog][aria-label=\"Pronunciation help for photosynthesis\"]')")
    # coach speaks, recogniser paused then resumed (new instance)
    await page.wait_for_function("window.__spoken.some(s => s.text === 'photosynthesis')", timeout=5000)
    await page.wait_for_function("window.__rec.alive && !window.speechSynthesis.speaking", timeout=8000)
    await page.wait_for_timeout(600)
    await page.evaluate("window.__emit('photosynthesis', true)"); await page.wait_for_timeout(300)
    recovered = await page.evaluate(cls(17))
    hint_after = await page.evaluate("!!document.querySelector('[role=dialog]')")
    spoken = await page.evaluate('window.__spoken')
    await ctx.close()
    return progress, after_final, hint, recovered, hint_after, spoken, errs

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        for bnd in (True, False):
            samples, spoken, errs = await demo_run(b, bnd)
            texts = [s['text'] for s in spoken if not s.get('dropped')]
            print(f'\nDEMO boundary={bnd}: words lit, sampled every 300ms:', samples)
            print('  utterances:', len(texts), '| dropped:', sum(1 for s in spoken if s.get('dropped')))
            for t in texts[:6]: print('   ·', t)
            print('   …')
            key = [t for t in texts if t.lower().startswith('photo') or 'पत्त' in t or t.startswith('प्रकाश') or t.startswith('Let')]
            print('  key utterances:', key[:8])
            voices = {s.get('voice') for s in spoken if s.get('voice')}
            print('  voices used:', voices, '| errors:', errs)
        progress, after_final, hint, recovered, hint_after, spoken, errs = await live_run(b)
        print('\nLIVE MIC (simulated): committed words after each live update:', progress)
        print('  after final:', after_final, '| hint on "photo sin":', hint, '| after repeating:', recovered, '| hint closed:', not hint_after)
        print('  coach said:', [s['text'] for s in spoken], '| errors:', errs)
        await b.close()
asyncio.run(main())
