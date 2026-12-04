import asyncio
from playwright.async_api import async_playwright
MOCK = open(__import__('pathlib').Path(__file__).with_name('mocks.js')).read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width':1280,'height':860}); await ctx.add_init_script(MOCK)
        page = await ctx.new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.goto('http://localhost:4173/'); await page.wait_for_timeout(800)
        await page.click('button:has-text("Hear a one-minute demo")')
        await page.wait_for_selector('[role=dialog][aria-label="Pronunciation help for photosynthesis"]', timeout=40000)
        print('home -> demo: hint shown; first utterances:', [s['text'] for s in await page.evaluate('window.__spoken')][:3])
        await page.wait_for_timeout(1200)
        await page.screenshot(path=str(__import__('pathlib').Path(__file__).with_name('H-hint.png')))
        await page.click('header button:has-text("Home")'); await page.wait_for_timeout(600)
        await page.click('#library article:nth-of-type(6) button:has-text("Read aloud")'); await page.wait_for_timeout(600)
        print('library card -> reader title:', await page.inner_text('section[aria-label="Reading passage"] h1'))
        await page.click('header button:has-text("Home")'); await page.wait_for_timeout(500)
        await page.click('#ncert button:has-text("Add a chapter")'); await page.wait_for_timeout(500)
        print('ncert -> importer:', await page.is_visible('text=Read any NCERT chapter aloud'))
        print('errors', errs)
        await b.close()
asyncio.run(main())
