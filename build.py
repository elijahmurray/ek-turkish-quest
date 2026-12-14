import subprocess, datetime
def _git(*a):
    try: return subprocess.run(['git', *a], capture_output=True, text=True).stdout.strip()
    except Exception: return ''
# Build stamp shown in Ayarlar: UTC date + the commit this was built from (+ "*" if built with uncommitted changes).
BUILD = f"{datetime.datetime.now(datetime.timezone.utc):%Y-%m-%d %H:%M} · {_git('rev-parse', '--short', 'HEAD') or 'nogit'}{'*' if _git('status', '--porcelain', '--', '*.js', 'template.html') else ''}"
t=open('template.html').read(); core=open('core.js').read(); app=open('app.js').read().replace('/*__GAME__*/', open('game.js').read()+'\n'+open('game2.js').read()+'\n'+open('game3.js').read()+'\n'+open('game4.js').read()+'\n'+open('game5.js').read()+'\n'+open('game6.js').read()+'\n'+open('game7.js').read()+'\n'+open('game8.js').read()+'\n'+open('game9.js').read()+'\n'+open('game10.js').read()+'\n'+open('game12.js').read()+'\n'+open('game13.js').read()+'\n'+open('game14.js').read()+'\n'+open('game15.js').read()+'\n'+open('game16.js').read()+'\n'+open('game17.js').read()+'\n'+open('game18.js').read()+'\n'+open('loop.js').read()+'\n'+open('feedback.js').read()+'\n'+open('story.js').read()+'\n'+open('story_village.js').read()+'\n'+open('story_limanli.js').read()+'\n'+open('story_istanbul.js').read()+'\n'+open('story_pages.js').read()+'\n'+open('story_engine.js').read()+'\n'+open('book.js').read()+'\n'+open('gloss.js').read())
open('index.html','w').write(t.replace('/*__CORE__*/',core).replace('/*__APP__*/','const EK_BUILD = ' + repr(BUILD) + ';\n' + app))
