// Writer: Claude · model claude-opus-5-5 · 2026-12-14 05:49 Asia/Dhaka
// Reason: serve _site/ the way GitHub Pages does: under a sub-folder (/Econ-edu-lkp/), no special headers,
// unknown address → 404.html. Used only by the Pages demo test.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const root = join(process.cwd(), '_site');
const prefix = '/Econ-edu-lkp';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml' };
const notFound = (res) => { res.writeHead(404, { 'Content-Type': types['.html'] }); res.end(readFileSync(join(root, '404.html'))); };

http.createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith(`${prefix}/`)) return notFound(res);
  let p = normalize(path.slice(prefix.length)).replace(/^(\.\.[/\\])+/, '');
  if (p.endsWith('/')) p += 'index.html';
  const file = join(root, p);
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) return notFound(res);
  res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
}).listen(5056, '127.0.0.1', () => console.log('pages demo server on http://127.0.0.1:5056/Econ-edu-lkp/'));
