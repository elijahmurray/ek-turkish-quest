import os
exec(open('build.py').read())
h = open('index.html').read()
shim = open('shim.js').read() + '\n' + open('tts-shim.js').read() + '\n' + open('account-shim.js').read()  # tts-shim and account-shim wrap the shim's window.claude
h = h.replace('<script>\n/*', '<script>\n' + shim + '\n</script>\n<script>\n/*', 1) if False else h
i = h.index('<script>')
h = h[:i] + '<script>\n' + shim + '\n</script>\n' + h[i:]
h = h.replace('<title>', '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><title>', 1)
os.makedirs('dist', exist_ok=True)
open('dist/index.html', 'w').write(h)
print('dist/index.html', len(h))
