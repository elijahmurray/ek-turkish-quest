import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT); os.makedirs('shots', exist_ok=True)
CHROME = os.environ.get('CHROME') or None  # None = Playwright's bundled Chromium
import asyncio, json
from playwright.async_api import async_playwright
MOCK = open('tests/shoot3.py').read().split('MOCK = r"""')[1].split('"""')[0]
MOCK = MOCK.replace("if (prompt.includes('role-playing'))", """if (prompt.includes('role-playing game')) { window.__P = (window.__P||[]); window.__P.push(prompt); const last = prompt.split('Learner: ').pop().split('\\n')[0]; const met = /kalacağım|levrek|anlatayım|dün/i.test(last);
      text = JSON.stringify({goal_met: met, reply:{tr:'Tamam canım, anlaştık!', en:'Okay dear, deal!'}, fix:null, options:[{tr:'Teşekkürler!',en:'Thanks!'},{tr:'Görüşürüz!',en:'See you!'},{tr:'Çok güzel.',en:'Very nice.'}], mood: 2, remember: met ? '' : 'He said he runs an AI company in Miami', outcome: met ? 'He talked me down to 350 lira' : '', grade: met ? 'great' : ''}); }
    else if (prompt.includes('role-playing'))""")
h=open('index.html').read(); i=h.rindex('initCloud();'); open('index_t.html','w').write(h[:i]+'window.__ek=s=>eval(s);'+h[i:])
def E(s): return "__ek(%s)" % json.dumps(s)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.add_init_script(MOCK)
        await pg.goto('file://'+ROOT+'/index_t.html'); await pg.wait_for_timeout(900)
        await pg.evaluate(E("closeDlg(); const g=game(); g.intro=1; g.gender='m'; g.start='lots'; g.career='ent'; g.seen={pouch:1,tame:1,selim:1,necati:1}; g.pouch=8; ['q1','q2','q2b','q3','q4','q5','qc_ent','q6','q7','q8'].forEach(k=>g.q[k]='done'); g.xp=2400; g.arrived2=1; persistGame(); travel('liman')"))
        await pg.wait_for_timeout(800)
        await pg.evaluate(E("openNpc(NPC.zeynep)")); await pg.wait_for_timeout(300)
        await pg.fill('#gIn', 'ben Elijah, Miamide bir yapay zeka şirketim var'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(800)
        await pg.fill('#gIn', 'üç gece kalacağım, kahvaltı dahil mi'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/n1-reward.png')
        await pg.click('[data-act=g-close]'); await pg.wait_for_timeout(300)
        await pg.evaluate(E("rel('fatma').p = 11; game().given.l2 = 1; openNpc(NPC.fatma)")); await pg.wait_for_timeout(300)
        await pg.fill('#gIn', 'merhaba, nasılsınız'); await pg.click('[data-act=g-send]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/n2-idiom.png')
        print(await pg.evaluate("window.__P[window.__P.length-1].split('\\n').filter(l=>/relationship|remember|heard|gossip|Things other/.test(l)).join('\\n')"))
        await pg.evaluate(E("closeDlg(); openBag()")); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/n3-bag.png', full_page=True)
        print(await pg.evaluate(E("JSON.stringify(game().rel)")))
        print('ERRORS', errs)
        await b.close()
asyncio.run(main())
