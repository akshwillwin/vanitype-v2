# v3 in a real browser: class mode, NIPUN fluency on results, the teacher
# report and CSV download, questions made from a pasted chapter, and the app
# opening offline once installed. Needs `npm run build && npx vite preview --port 4173`.
import asyncio, pathlib
from playwright.async_api import async_playwright
MOCK = open(pathlib.Path(__file__).with_name('mocks.js')).read()
URL = 'http://localhost:4173/'
CHAPTER = ('All living organisms require food. Plants can make their food themselves but animals including humans cannot. '
           'The process by which plants make food is called photosynthesis. Leaves are the food factories of plants. '
           'The green pigment in leaves is called chlorophyll, and it helps leaves to capture the energy of sunlight. '
           'Small pores called stomata on the surface of leaves let carbon dioxide in. Oxygen is released as a by-product.')

async def demo_to_results(page, timeout=180000):
    await page.click('button[aria-label="Start demo reading"]')
    await page.wait_for_selector('section[aria-label="Results"]', timeout=timeout)

async def main():
    ok = True
    def check(name, cond, extra=''):
        nonlocal ok
        print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f'  {extra}'))
        ok = ok and bool(cond)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        await ctx.add_init_script(MOCK)
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto(URL); await page.wait_for_timeout(800)

        # home page → class mode
        check('home shows the classroom section', await page.is_visible('#classroom >> text=One phone. Fifty readers.'))
        await page.click('#classroom button:has-text("Set up my class")')
        await page.wait_for_selector('[role=dialog][aria-label="Class mode"]')
        for name, grade in (('Priya', '3'), ('Rahul', '2')):
            await page.fill('[role=dialog] input[placeholder="e.g. Priya"]', name)
            await page.select_option('[role=dialog] select', grade)
            await page.click('[role=dialog] button:has-text("Add")')
        check('header shows the newest student', 'Rahul' in await page.inner_text('header'))
        await page.click('[role=dialog] button:has-text("Priya")')
        check('picking a student switches the header', 'Priya' in await page.inner_text('header'))
        await page.click('[role=dialog] button[aria-label="Close"]')

        # a demo reading for Priya → NIPUN fluency on the results
        await page.click('header button[aria-label="Reading library"]')
        await page.click('[role=dialog] >> text=Meena')
        await page.wait_for_timeout(300)
        await page.check('footer input[type=checkbox]', force=True)
        await demo_to_results(page)
        res = await page.inner_text('section[aria-label="Results"]')
        check('results show words correct per minute on the NIPUN scale', 'words correct per minute' in res.lower() and 'nipun' in res.lower(), res[:200])
        await page.locator('text=Reading fluency').scroll_into_view_if_needed()
        await page.screenshot(path=str(pathlib.Path(__file__).with_name('V3-results.png')))
        check('results say it was saved to Priya', 'Saved to Priya' in res)

        # teacher report and CSV
        await page.click('header button[aria-label^="Class mode"]')
        await page.click('[role=dialog] button:has-text("teacher report")')
        rows = await page.eval_on_selector_all('[role=dialog] tbody tr', 'rs => rs.map(r => r.innerText.replace(/\\s+/g, " "))')
        await page.screenshot(path=str(pathlib.Path(__file__).with_name('V3-report.png')))
        check('report has a row per student', len(rows) == 2 and rows[0].startswith('Priya') and ' 1 ' in rows[0] and rows[1].startswith('Rahul'), rows)
        async with page.expect_download() as dl:
            await page.click('[role=dialog] button:has-text("Download CSV")')
        csv = pathlib.Path(await (await dl.value).path()).read_text(encoding='utf-8-sig')
        check('CSV downloads with Priya\'s session', csv.startswith('Student,Class,Sessions,Latest WCPM') and '\nPriya,3,1,' in csv, csv[:200])
        await page.click('[role=dialog] button[aria-label="Close"]')

        # questions made from a pasted chapter, answered by the demo student, then the retell
        await page.click('header button:has-text("Home")'); await page.wait_for_timeout(400)
        await page.click('#ncert button:has-text("Add a chapter")'); await page.wait_for_timeout(400)
        await page.fill('textarea', CHAPTER)
        await page.click('button:has-text("Make reading passages")'); await page.wait_for_timeout(500)
        await page.click('button[aria-label="Start demo reading"]')
        await page.wait_for_selector('text=made from your text', timeout=180000)
        q = await page.inner_text('section[aria-labelledby="quiz-title"]')
        await page.screenshot(path=str(pathlib.Path(__file__).with_name('V3-chapter-quiz.png')))
        check('chapter quiz: question made from the text', 'Fill the gap' in q and '_____' in q, q[:200])
        await page.wait_for_selector('text=retell', timeout=60000)
        await page.wait_for_selector('section[aria-label="Results"]', timeout=60000)
        comp = await page.inner_text('section[aria-label="Results"]')
        check('chapter quiz: questions + retell counted together (x/4)', '/4' in comp, comp[:160])

        # installable and offline
        reg = await page.evaluate("navigator.serviceWorker.getRegistration().then(r => !!r)")
        man = await page.evaluate("fetch('./manifest.webmanifest').then(r => r.json()).then(j => j.short_name)")
        check('service worker registered and manifest served', reg and man == 'VaniType', f'{reg} {man}')
        await page.reload(); await page.wait_for_timeout(1500)  # now controlled by the worker
        await ctx.set_offline(True)
        await page.reload(); await page.wait_for_timeout(1500)
        check('opens with no connection', 'VaniType' in await page.title() and await page.is_visible('header'))
        await page.goto(URL + '#read'); await page.wait_for_timeout(1200)
        check('offline notice in the reader', await page.is_visible('text=You are offline'))
        await ctx.set_offline(False)

        check('no page errors', not errs, errs)
        await b.close()
    print('\nALL CLASSROOM BROWSER CHECKS PASS' if ok else '\nCLASSROOM BROWSER CHECKS FAILED')

asyncio.run(main())
