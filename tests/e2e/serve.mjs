// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:36 Asia/Dhaka (corrected clock)
// Reason: static server for e2e. Sends the SAME headers as firebase.json, except the CSP also allows the
// local emulators (http://127.0.0.1:9099, :8080) and drops upgrade-insecure-requests (emulators are plain http).
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const root = join(process.cwd(), 'public');
const cfg = JSON.parse(readFileSync('firebase.json', 'utf8'));
const base = Object.fromEntries(cfg.hosting.headers.find((h) => h.source === '**').headers.map((h) => [h.key, h.value]));
base['Content-Security-Policy'] = base['Content-Security-Policy']
  .replace('connect-src ', 'connect-src http://127.0.0.1:9099 http://127.0.0.1:8080 ')
  .replace('frame-src ', 'frame-src http://127.0.0.1:9099 ')
  .replace('; upgrade-insecure-requests', '');
delete base['Strict-Transport-Security'];
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.map': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.svg': 'image/svg+xml' }; // .svg: group খ C10 underline, 2026-12-14 04:21 Asia/Dhaka (Claude · claude-opus-5-5)

http.createServer((req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  if (p.endsWith('/')) p += 'index.html';
  let file = join(root, p);
  if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) {
    // Like Firebase Hosting: unknown address → /404.html with status 404 (map C12).
    res.writeHead(404, { ...base, 'Content-Type': types['.html'] }); res.end(readFileSync(join(root, '404.html'))); return;
  }
  res.writeHead(200, { ...base, 'Content-Type': types[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
}).listen(5055, '127.0.0.1', () => console.log('e2e server on http://127.0.0.1:5055'));
