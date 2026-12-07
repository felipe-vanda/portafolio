#!/usr/bin/env node
// Servidor local con recarga automática.
// Uso: node scripts/dev.mjs   y abre http://localhost:4321
// Cada vez que guardas un archivo de content/, src/ o scripts/, el sitio se vuelve a generar
// y el navegador se recarga solo.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 4321;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const RELOAD_SNIPPET =
  "<script>(function(){var s=new EventSource('/__reload');s.onmessage=function(){location.reload()};})();</script>";
const clients = new Set();

function runBuild() {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs')], { stdio: 'inherit' });
    child.on('exit', (code) => resolve(code === 0));
  });
}

let building = false;
let pending = false;
let timer = null;
async function rebuild() {
  if (building) {
    pending = true;
    return;
  }
  building = true;
  const ok = await runBuild();
  building = false;
  if (ok) for (const client of clients) client.write('data: reload\n\n');
  if (pending) {
    pending = false;
    rebuild();
  }
}
const schedule = () => {
  clearTimeout(timer);
  timer = setTimeout(rebuild, 150);
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': conectado\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  let file = path.join(DIST, pathname);
  if (file !== DIST && !file.startsWith(DIST + path.sep)) {
    res.writeHead(403);
    res.end();
    return;
  }
  try {
    if (fs.statSync(file).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { Location: `${url.pathname}/${url.search}` });
        res.end();
        return;
      }
      file = path.join(file, 'index.html');
    }
  } catch {
    /* no existe: se resuelve abajo con la página 404 */
  }
  let status = 200;
  let data;
  try {
    data = fs.readFileSync(file);
  } catch {
    status = 404;
    file = path.join(DIST, '404.html');
    try {
      data = fs.readFileSync(file);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404');
      return;
    }
  }
  const ext = path.extname(file).toLowerCase();
  if (ext === '.html') data = Buffer.from(data.toString('utf8').replace('</body>', `${RELOAD_SNIPPET}</body>`));
  res.writeHead(status, { 'Content-Type': MIME[ext] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(data);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`\nEl puerto ${PORT} está ocupado. Prueba con otro, por ejemplo:\n  PORT=4322 node scripts/dev.mjs\n`);
    process.exit(1);
  }
  throw error;
});

const ok = await runBuild();
if (!ok) console.error('Corrige el error de arriba; el servidor seguirá esperando cambios.');

for (const target of ['content', 'src', 'scripts']) {
  try {
    fs.watch(path.join(ROOT, target), { recursive: true }, schedule);
  } catch {
    fs.watch(path.join(ROOT, target), schedule);
  }
}
fs.watch(path.join(ROOT, 'site.config.json'), schedule);

server.listen(PORT, () => {
  console.log(`Vista previa: http://localhost:${PORT}/  (Ctrl+C para detener)`);
});
