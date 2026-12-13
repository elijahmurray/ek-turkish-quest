import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio
from playwright.async_api import async_playwright
MOCK = r"""
window.claude = { use: async (n) => {
  if (n === 'tts') return { speak: (t, o) => new Promise(r => setTimeout(r, 60)), stop(){}, onState(){} };
  if (n !== 'sample') return null;
  let turn = 0;
  const f = async (prompt, opts) => {
    let text;
    if (prompt.includes('role-playing')) { turn++; text = JSON.stringify({
      fix: turn > 1 ? {better:'Bir latte istiyorum, lütfen.', en:'I’d like a latte, please.', note:'istiyorum on its own is fine; “alabilir miyim” sounds even politer.'} : null,
      reply: turn === 1 ? {tr:'Merhaba, hoş geldiniz! Ne içmek istersiniz?', en:'Hi, welcome! What would you like to drink?'} : {tr:'Tabii! Büyük mü, küçük mü olsun?', en:'Sure! Large or small?'},
      options: [{tr:'Bir latte alabilir miyim?', en:'Can I get a latte?'},{tr:'Ne önerirsiniz?', en:'What do you recommend?'},{tr:'Türk kahvesi var mı?', en:'Do you have Turkish coffee?'}],
      words: [{tr:'hoş geldiniz', en:'welcome'},{tr:'içmek', en:'to drink'}]}); }
    else if (prompt.includes('keyword mnemonic')) text = JSON.stringify({sounds_like:'itch neck', image:'You drink so fast your neck itches.'});
    else text = 'Plain explanation.';
    if (opts && opts.onText) opts.onText({text, delta:text});
    return {text, truncated:false};
  };
  f.json = async (p, o) => JSON.parse((await f(p, o)).text);
  return f;
}};
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2)
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+ROOT+'/index.html#today'); await pg.wait_for_timeout(1000)
        await pg.screenshot(path='shots/v2-1-today.png')
        await pg.click('[data-act=step-warm]'); await pg.wait_for_timeout(300)
        modes=set(); shot=set()
        for i in range(24):
            html = await pg.inner_html('#main')
            if 'Round done' in html: break
            lead = await pg.eval_on_selector('.wrap p.lead', 'e=>e.textContent')
            key = lead.split(' ')[0]
            if key not in shot:
                await pg.screenshot(path=f'shots/v2-m-{key}.png'); shot.add(key)
            if await pg.query_selector('[data-act=pick]:not([disabled])'):
                await pg.click('[data-act=pick] >> nth=0')
            elif await pg.query_selector('[data-act=place]'):
                while await pg.query_selector('[data-act=place]'):
                    await pg.click('[data-act=place] >> nth=0')
            elif await pg.query_selector('[data-act=reveal]'):
                await pg.click('[data-act=reveal]'); await pg.wait_for_timeout(100)
                if 'say-rev' not in shot: await pg.screenshot(path='shots/v2-say-reveal.png'); shot.add('say-rev')
                await pg.click('[data-act=sg][data-g=good]')
            await pg.wait_for_timeout(250)
            if 'fb-'+key not in shot and await pg.query_selector('.fb'):
                await pg.screenshot(path=f'shots/v2-fb-{key}.png'); shot.add('fb-'+key)
            if await pg.query_selector('#cont'):
                await pg.click('#cont')
            await pg.wait_for_timeout(150)
        await pg.screenshot(path='shots/v2-2-summary.png')
        await pg.click('[data-act=home]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-3-today-after.png')
        await pg.click('[data-tab=talk]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-4-talk.png')
        await pg.click('[data-act=scene][data-id=cafe]'); await pg.wait_for_timeout(500)
        await pg.click('[data-act=sugg] >> nth=0'); await pg.wait_for_timeout(200)
        await pg.click('[data-act=conv-send]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/v2-5-conv.png')
        await pg.click('[data-act=word] >> nth=0'); await pg.wait_for_timeout(200)
        await pg.click('[data-act=mnemonic]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-6-word.png')
        await pg.click('.sh [data-act=save-word]'); await pg.click('.sh button.line[data-act=peek-close]')
        await pg.click('[data-act=conv-end]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-7-convsum.png')
        await pg.click('[data-act=conv-drill]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/v2-8-convdrill.png')
        await pg.click('[data-act=end]'); await pg.wait_for_timeout(200)
        await pg.goto('file://'+ROOT+'/index.html?x=1#drill'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/v2-9-drill.png')
        await pg.click('[data-act=hands]'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/v2-10-hands.png')
        await pg.click('[data-act=hands-stop]'); await pg.wait_for_timeout(200)
        await pg.goto('file://'+ROOT+'/index.html?x=2#me'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/v2-11-me.png')
        await pg.goto('file://'+ROOT+'/index.html?x=3#rules'); await pg.wait_for_timeout(600)
        await pg.click('[data-act=rule][data-id=glue]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/v2-12-glue.png')
        await pg.emulate_media(color_scheme='dark')
        await pg.goto('file://'+ROOT+'/index.html?x=4#today'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/v2-13-today-dark.png')
        print('modes shot', sorted(shot)); print('ERRORS', errs)
        await b.close()
asyncio.run(main())
