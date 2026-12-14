import os, shutil, sys
from build import build, shims, BuildError
os.chdir(os.path.dirname(os.path.abspath(__file__)))
try:
    h = build()  # also writes index.html, as before
    shim = shims()  # shim.js + tts-shim.js + account-shim.js (manifest order); the last two wrap the shim's window.claude
except BuildError as e:
    print('build failed:', e, file=sys.stderr); sys.exit(1)
i = h.index('<script>')
h = h[:i] + '<script>\n' + shim + '\n</script>\n' + h[i:]
# share card + app icons (files in dist/public, served by dist/server/server.js); __ORIGIN__ is filled per request by the server
SHARE = ('<meta name="description" content="A cozy pixel-art village where you learn Turkish by talking to the people who live there. Free to play.">'
  '<meta property="og:type" content="website"><meta property="og:site_name" content="Nazar">'
  '<meta property="og:title" content="Nazar · Learn Turkish by talking">'
  '<meta property="og:description" content="A cozy pixel-art village where you learn Turkish by talking to the people who live there. Free to play.">'
  '<meta property="og:url" content="__ORIGIN__/"><meta property="og:image" content="__ORIGIN__/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
  '<meta property="og:image:alt" content="Nazar: a pixel-art Turkish village with the evil-eye bead logo">'
  '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="Nazar · Learn Turkish by talking">'
  '<meta name="twitter:description" content="A cozy pixel-art village where you learn Turkish by talking. Free to play."><meta name="twitter:image" content="__ORIGIN__/og.png">'
  '<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">'
  '<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#0b1222"><meta name="apple-mobile-web-app-title" content="Nazar">')
h = h.replace('<title>', SHARE + '<title>', 1)
h = h.replace('<title>', '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><title>', 1)
os.makedirs('dist', exist_ok=True)
open('dist/index.html', 'w').write(h)
# the server (engine/server) and the share card + icons (the pack's public/) go next to the page; Railway runs dist/server/server.js
for src, dst in (('engine/server', 'dist/server'), ('games/nazar-tr/public', 'dist/public')):
    if os.path.isdir(dst): shutil.rmtree(dst)
    shutil.copytree(src, dst)
print('dist/index.html', len(h))
