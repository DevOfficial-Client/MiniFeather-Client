'use strict';
// cap-bundle.js: capa el bundle original de PixelVortex para que SOLO
// renderice la GUI (React/Chakra). Sin engine (WebGL, loop, mundo) y sin red.
// Uso: node pv-menu-clone/cap-bundle.js  (idempotente; deja backup .orig.js)
const fs = require('fs');
const path = require('path');

const BUNDLE = path.join(__dirname, 'site', 'assets', 'index-CANiDFbI.js');
const ORIG = path.join(__dirname, 'site', 'assets', 'index-CANiDFbI.orig.js');

let src = fs.readFileSync(BUNDLE, 'utf8');

if (src.includes('[gui-cap]')) {
  console.log('[cap] el bundle ya está capado; restaurando desde .orig.js antes de reaplicar');
  if (!fs.existsSync(ORIG)) { console.error('[cap] no hay backup .orig.js'); process.exit(1); }
  src = fs.readFileSync(ORIG, 'utf8');
}

if (!fs.existsSync(ORIG)) fs.writeFileSync(ORIG, src);

const REPLACEMENTS = [
  {
    name: 'loop: gameLoopStarted devuelve false (el motor nunca renderiza ni simula)',
    from: 'return this.state >= 5',
    to: 'return !1'
  },
  {
    name: 'update: sin MasterRenderer.render()',
    from: 'MasterRenderer.render()',
    to: 'void 0'
  },
  {
    name: 'monitor: getContext guardado (por si el renderer no existe)',
    from: 'glContext: MasterRenderer.renderer.getContext()',
    to: 'glContext: MasterRenderer.renderer&&MasterRenderer.renderer.getContext?MasterRenderer.renderer.getContext():void 0'
  }
];

const PRELUDE =
  '/* [gui-cap] red de juego apagada: WebSocket stub que nunca abre */\n' +
  '(function(){\n' +
  '  try {\n' +
  '    var Cap = function(){ this.readyState = 0; this.binaryType = "blob"; this.bufferedAmount = 0; this.extensions = ""; };\n' +
  '    Cap.prototype.open = function(){}; Cap.prototype.close = function(){}; Cap.prototype.send = function(){};\n' +
  '    Cap.prototype.addEventListener = function(){}; Cap.prototype.removeEventListener = function(){};\n' +
  '    window.WebSocket = Cap;\n' +
  '  } catch (e) {}\n' +
  '})();\n';

let applied = 0;
for (const r of REPLACEMENTS) {
  const count = src.split(r.from).length - 1;
  if (count !== 1) {
    console.error(`[cap] "${r.name}": se esperaba 1 ocurrencia y hay ${count}. ABORTADO (backup intacto).`);
    process.exit(1);
  }
  src = src.replace(r.from, r.to);
  applied++;
}

fs.writeFileSync(BUNDLE, PRELUDE + src);
console.log(`[cap] ${applied} parches aplicados + prelude de red. Backup: ${path.basename(ORIG)}`);
