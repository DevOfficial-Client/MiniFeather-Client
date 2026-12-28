'use strict';
// sirve el mirror del sitio original (site/): el bundle real del juego con
// su UI 100% intacta. Cualquier archivo que falte se descarga DEL SITIO REAL
// bajo demanda y se cachea en el mirror (lazy proxy). node pv-menu-clone/serve.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'site');
const UPSTREAM = 'https://pixelvortex3241.netlify.app/';
const PORT = 3081;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream'
};

function serveFile(res, filePath, status = 200) {
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(500); res.end(); return; }
    res.writeHead(status, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(data);
  });
}

// baja del sitio real y cachea en el mirror (deduplicando peticiones en vuelo)
const inflight = new Map();
function fetchUpstream(relPath, res) {
  const dst = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  const url = UPSTREAM + relPath.slice(1);
  const cached = inflight.get(relPath);
  if (cached) {
    cached.then(buf => {
      if (buf) { res.writeHead(200, { 'Content-Type': MIME[path.extname(dst).toLowerCase()] || 'application/octet-stream' }); res.end(buf); }
      else { res.writeHead(404); res.end(); }
    });
    return;
  }
  const job = fetch(url).then(async up => {
    const ctype = up.headers.get('content-type') || '';
    if (!up.ok || ctype.includes('text/html')) {
      // el upstream contesta 200+HTML con su fallback SPA para assets que no
      // existen: eso es un 404 de verdad, no se cachea basura
      console.log('[proxy] no existe upstream (html fallback):', relPath);
      inflight.set(relPath, Promise.resolve(null));
      return null;
    }
    const buf = Buffer.from(await up.arrayBuffer());
    fs.writeFileSync(dst + '.part', buf);
    fs.renameSync(dst + '.part', dst);
    console.log('[proxy] cacheado:', relPath, buf.length + 'B');
    inflight.set(relPath, Promise.resolve(buf));
    return buf;
  }).catch(err => {
    console.log('[proxy] error upstream:', relPath, err.message);
    inflight.set(relPath, Promise.resolve(null));
    return null;
  });
  inflight.set(relPath, job);
  job.then(buf => {
    if (buf) { res.writeHead(200, { 'Content-Type': MIME[path.extname(dst).toLowerCase()] || 'application/octet-stream' }); res.end(buf); }
    else { res.writeHead(404); res.end(); }
  });
}

http.createServer((req, res) => {
  const relPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const filePath = path.join(ROOT, relPath === '/' ? 'index.html' : relPath);
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }

  fs.stat(filePath, (err, st) => {
    if (!err && st.isFile()) { serveFile(res, filePath); return; }
    // con extensión => asset real: proxy perezoso al sitio original
    if (/\.[a-z0-9]+$/i.test(relPath)) { fetchUpstream(relPath, res); return; }
    // sin extensión => ruta de la SPA
    serveFile(res, path.join(ROOT, 'index.html'));
  });
}).listen(PORT, () => {
  console.log(`[pv-menu-clone] GUI del juego en http://localhost:${PORT} (mirror + proxy perezoso)`);
});
