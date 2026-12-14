"""Build a game pack's artifact page.   python3 build.py [--game <id>]   (default: $EK_GAME, else games/DEFAULT)
The default pack's page is index.html at the root; any other pack's is out/<id>/index.html.
The build itself (manifest + slots, banners, checks) is engine/build/ekbuild.py."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'engine', 'build'))
from ekbuild import *  # noqa: F401,F403  (build, shims, where, BuildError … for tools and tests)
from ekbuild import build, cli, BuildError, where  # noqa: F401

if __name__ == '__main__':
    cli(sys.argv[1:])
