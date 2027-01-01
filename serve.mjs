import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT || 4174);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon' };

http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let fp = path.join(DIST, path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.(\/|\\|$))+/, ''));
  if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
  if (!fs.existsSync(fp)) fp = /\.[a-zA-Z0-9]+$/.test(urlPath) ? '' : path.join(DIST, 'index.html');
  if (!fp) { res.writeHead(404); res.end('Not found'); return; }
  const ext = path.extname(fp).toLowerCase();
  const data = fs.readFileSync(fp);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': data.length, 'Access-Control-Allow-Origin': '*', 'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=300' });
  res.end(req.method === 'HEAD' ? undefined : data);
}).listen({ port: PORT, host: '::', ipv6Only: false }, () => console.log(`MediLink v4 listening on *:${PORT}`));
