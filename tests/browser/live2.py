import asyncio, json
from playwright.async_api import async_playwright
MOCK = open(__import__('pathlib').Path(__file__).with_name('mocks.js')).read()
W = "document.querySelectorAll('section[aria-label=\"Reading passage\"] .w')"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':1280,'height':860}); await ctx.add_init_script(MOCK)
        page = await ctx.new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: print('CONSOLE', m.text) if '[dbg]' in m.text else None)
        await page.goto('http://localhost:4173/#read'); await page.wait_for_timeout(700)
        await page.click('button[aria-label="Start reading aloud"]'); await page.wait_for_timeout(300)
        emit = lambda t, f: page.evaluate(f"window.__emit({json.dumps(t)}, {str(f).lower()})")
        said = 'green plants are the only living things that can make their own food this process is called'
        ws = said.split()
        for k in range(1, len(ws)+1):
            await emit(' '.join(ws[:k]), False); await page.wait_for_timeout(90)
        outlined = await page.evaluate(f"[...{W}].filter(e=>e.classList.contains('w-preview')).map(e=>e.textContent)")
        await emit(said, True); await page.wait_for_timeout(150)
        # misread "photosynthesis" as "photocopy" and keep going
        await emit('photocopy', False); await page.wait_for_timeout(80)
        await emit('photocopy the', False); await page.wait_for_timeout(120)
        red = await page.evaluate(f"[...{W}].filter(e=>e.classList.contains('w-wrong')).map(e=>e.textContent)")
        await emit('photocopy the leaves', False); await page.wait_for_timeout(250)
        hint = await page.evaluate("document.querySelector('[role=dialog]')?.getAttribute('aria-label')")
        hint_red = await page.evaluate(f"[...{W}].filter(e=>e.classList.contains('w-hint')).map(e=>e.className)")
        # the mic hears the coach say the word: must be ignored
        await page.wait_for_function("window.__spoken.some(s => s.text === 'photosynthesis')", timeout=5000)
        await emit('photosynthesis', False); await emit('photosynthesis', True)
        still_hint = await page.evaluate("!!document.querySelector('[role=dialog]')")
        await page.wait_for_timeout(1300)  # coach finishes
        await emit('photosynthesis', False); await page.wait_for_timeout(60); await emit('photosynthesis', True); await page.wait_for_timeout(300)
        after = await page.evaluate(f"{W}[17].className")
        closed = not await page.evaluate("!!document.querySelector('[role=dialog]')")
        recs_reading = await page.evaluate("window.__recs.length")
        # continue reading to the end, then the quiz
        rest = 'the leaves contain a green pigment called chlorophyll which traps energy from sunlight tiny pores on the leaves known as stomata take in carbon dioxide from the air at the same time the roots absorb water from the soil and send it up to the leaves using sunlight the plant combines water and carbon dioxide to make glucose a simple sugar oxygen is released into the air as a by product which is why plants matter so much to every breathing creature on earth'.split()
        for i in range(0, len(rest), 8):
            chunk = ' '.join(rest[i:i+8]); await emit(chunk, False); await page.wait_for_timeout(40); await emit(chunk, True); await page.wait_for_timeout(60)
        await page.wait_for_selector('#quiz-title', timeout=8000)
        before_quiz = await page.evaluate("window.__recs.length")
        await page.wait_for_function("window.__rec && window.__rec.alive && window.__recs.length > %d" % before_quiz, timeout=8000)
        await page.wait_for_function("window.__spoken.some(s => s.text.startsWith('प्रकाश संश्लेषण मुख्य'))", timeout=8000)
        await page.wait_for_function("!window.speechSynthesis.speaking", timeout=10000); await page.wait_for_timeout(400)
        await emit('पत्तियों में', True)
        await page.wait_for_function("document.querySelector('#quiz-title')?.parentElement?.parentElement?.textContent.includes('question 2 of 2')", timeout=8000)
        await page.wait_for_function("window.__spoken.some(s => s.text.startsWith('उप-उत्पाद'))", timeout=8000)
        await page.wait_for_function("!window.speechSynthesis.speaking", timeout=10000); await page.wait_for_timeout(400)
        r2 = await emit('ऑक्सीजन', True); await page.wait_for_timeout(600)
        print('emit2:', r2, await page.evaluate("JSON.stringify({n: window.__recs.length, alive: window.__rec.alive, finals: window.__rec.finals})"))
        print('quiz text:', (await page.evaluate("document.querySelector('main').textContent"))[:400])
        print('spoken tail:', [x['text'] for x in (await page.evaluate('window.__spoken'))][-4:])
        await page.wait_for_selector('section[aria-label=Results]', timeout=10000)
        quiz_recs = await page.evaluate("window.__recs.length") - before_quiz
        comp = await page.inner_text('section[aria-label=Results]')
        print('outlined while speaking (live box):', outlined)
        print('turned red before the hint:', red)
        print('hint opened:', hint, '| hint word classes:', hint_red)
        print('coach echo ignored (hint still open):', still_hint)
        print('after repeating:', after, '| hint closed:', closed)
        print('mic sessions during reading (incl. correction):', recs_reading)
        print('mic sessions for the 2-question quiz:', quiz_recs)
        print('results comp:', 'COMP' in comp and comp.split('COMP')[1].split('\n')[1])
        print('errors:', errs)
        await b.close()
asyncio.run(main())
