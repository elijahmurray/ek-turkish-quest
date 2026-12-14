// The game pack this server hosts: game.json next to the page (build_standalone.py writes it to dist/game.json).
// Read once at startup; {} when it's missing, so the server still runs with its built-in defaults.
const fs = require('fs'), path = require('path');
let pack = {};
try { pack = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'game.json'), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') console.error('game.json is not valid JSON; using the defaults'); }
module.exports = pack;
