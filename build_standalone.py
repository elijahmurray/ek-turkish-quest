"""Build a game pack's standalone folder.   python3 build_standalone.py [--game <id>]   (default: $EK_GAME, else games/DEFAULT)
The default pack goes to dist/ (GitHub Pages; Railway runs `node dist/server/server.js`), any other pack to out/<id>/dist/:
index.html (the page + shim.js, tts-shim.js, account-shim.js + share meta from game.json's branding), game.json (the server
reads its voices and model), server/ (a copy of engine/server) and public/ (the pack's share card and icons).
Also writes the artifact page (index.html), as build.py does. The work is engine/build/ekbuild.py build_standalone()."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'engine', 'build'))
from ekbuild import cli

if __name__ == '__main__':
    cli(sys.argv[1:], standalone=True)
