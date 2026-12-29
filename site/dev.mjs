// Local preview: node site/dev.mjs  →  http://localhost:4178
// Serves site/dist with clean URLs. /api is mocked (no database, no email): the code is always 000000.
// Cores (docs/cores.md) are not: they run on the real handlers and stay in memory until this stops. The keeper's desk is at
// /api/keeper: /api/keeper/list, /api/keeper/open/<id>, … (tools/cores.mjs).
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { register } from 'node:module';

const dist = join(dirname(fileURLToPath(import.meta.url)), 'dist');
const port = Number(process.env.PORT || 4178);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
const mock = { librarians: [{ uid: 1, penName: 'Founding Librarian', since: '2026-10-04' }], lamps: {}, ratings: {}, tributes: {} };
const hashes = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../api/_lib/lamp-hashes.json'), 'utf8'));

function json(res, status, body) { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); }

process.env.CL_CORES_MEMORY = '1';
// The handlers import the database driver but never use it here; where it is not installed, an empty one stands in.
try { import.meta.resolve('@neondatabase/serverless'); } catch { register('data:text/javascript,' + encodeURIComponent("export const resolve = (s, c, next) => s === '@neondatabase/serverless' ? { url: 'data:text/javascript,export const neon = () => null', shortCircuit: true } : next(s, c);")); }
async function cores(req, res, url) { // true when it was one of theirs; the rewrites are those of vercel.json, and plain files win
  const p = url.pathname, plain = join(dist, p), git = /^\/c\/([^/]+)\.git(?:\/(.*))?$/.exec(p), page = /^\/(en\/)?c\/([^/]+)$/.exec(p);
  if (/^\/c\/.+\.(?:git\/.+|zip)$/.test(p) && plain.startsWith(dist) && existsSync(plain)) { res.writeHead(200); res.end(readFileSync(plain)); return true; }
  if (p === '/api/keeper' && req.method === 'POST') { await (await import('../api/keeper.js')).default(req, res); return true; } // the signed one, tools/keeper.mjs with CL_SITE
  if (p.startsWith('/api/keeper')) {
    const said = [], { desk } = await import('../tools/cores.mjs'), { coresStore } = await import('../api/_lib/cores-store.js');
    try { await desk(coresStore(), p.split('/').slice(3).filter(Boolean), (s) => said.push(s)); } catch (e) { said.push(e.message); }
    res.writeHead(200, { 'content-type': types['.txt'] + '; charset=utf-8' }); res.end(said.join('\n') + '\n'); return true;
  }
  const name = git ? 'core-git' : page && !existsSync(plain + '.html') ? 'c' : (/^\/api\/(cores|blob|core-git|core-zip|c)$/.exec(p) || [])[1], file = new URL(`../api/${name}.js`, import.meta.url);
  if (!name) return false;
  if (!existsSync(file)) { json(res, 404, { message: name + '.js is not here yet' }); return true; }
  req.query = { ...Object.fromEntries(url.searchParams), ...(git ? { id: git[1], path: git[2] || '' } : page ? { id: page[2], ...(page[1] ? { lang: 'en' } : {}) } : {}) };
  await (await import(file.href)).default(req, res);
  return true;
}

// The headers of vercel.json, so that what the live site forbids is forbidden here too. Two parts would only get in the way over plain http.
const rules = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.map((r) => ({ at: new RegExp('^' + r.source.replace(/:\w+\*/g, '.*') + '$'), set: r.headers.filter((h) => h.key !== 'Strict-Transport-Security').map((h) => [h.key, h.value.replace(/;? ?upgrade-insecure-requests/, '')]) }));

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  for (const r of rules) if (r.at.test(url.pathname)) for (const [k, v] of r.set) res.setHeader(k, v);
  try { if (await cores(req, res, url)) return; } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { message: String(e.message) }); return; }
  if (url.pathname.startsWith('/api/')) {
    let raw = ''; req.on('data', (c) => (raw += c)); req.on('end', () => {
      const body = raw ? JSON.parse(raw) : {};
      if (url.pathname === '/api/librarians/list') return json(res, 200, { librarians: mock.librarians.map((l) => ({ ...l, penName: l.uid === 1 && url.searchParams.get('lang') === 'zh' ? '创始馆员' : l.penName })), total: mock.librarians.length });
      if (url.pathname === '/api/librarians/register') return json(res, 200, { ok: true, mock: true });
      if (url.pathname === '/api/librarians/confirm') {
        if (body.code !== '000000') return json(res, 400, { message: 'That code did not match. (mock: use 000000)' });
        const uid = 100000 + Math.floor(Math.random() * 899999);
        mock.librarians.push({ uid, penName: 'mock', since: new Date().toISOString().slice(0, 10) });
        return json(res, 200, { uid, penName: body.penName || 'Test Librarian', since: new Date().toISOString().slice(0, 10) });
      }
      if (url.pathname === '/api/lamps' && req.method === 'GET') { const l = mock.lamps[url.searchParams.get('item')] || []; return json(res, 200, { count: l.length, notes: l.filter((x) => x.text) }); }
      if (url.pathname === '/api/lamps') {
        const h = hashes[body.item];
        if (!h || createHash('sha256').update(String(body.token)).digest('hex') !== h.hash) return json(res, 403, { message: 'Only recognised visitors can light a lamp. (mock)' });
        (mock.lamps[body.item] ||= []).unshift({ text: body.note || null, at: new Date().toISOString() });
        return json(res, 200, { ok: true });
      }
      // Readers' scores and tribute lamps, in memory (one rating per device per entry; one lamp per device per day).
      if (url.pathname === '/api/ratings' && req.method === 'GET') {
        const stats = {};
        for (const id of String(url.searchParams.get('ids') || '').split(',')) { const r = Object.values(mock.ratings[id] || {}); if (r.length) stats[id] = [r.length, r.reduce((a, b) => a + b, 0)]; }
        return json(res, 200, { stats });
      }
      if (url.pathname === '/api/ratings') {
        if (!/^[0-9a-f]{32}$/.test(body.device || '') || !(body.stars >= 1 && body.stars <= 5)) return json(res, 400, { message: 'bad rating (mock)' });
        (mock.ratings[body.id] ||= {})[body.device] = body.stars;
        const r = Object.values(mock.ratings[body.id]);
        return json(res, 200, { ok: true, n: r.length, sum: r.reduce((a, b) => a + b, 0) });
      }
      if (url.pathname === '/api/tributes' && req.method === 'GET') {
        const counts = {};
        for (const k of String(url.searchParams.get('keys') || '').split(',')) if (mock.tributes[k]) counts[k] = mock.tributes[k].size;
        return json(res, 200, { counts });
      }
      if (url.pathname === '/api/tributes') {
        const day = new Date().toISOString().slice(0, 10);
        (mock.tributes[body.key] ||= new Set()).add(body.device + ':' + day);
        return json(res, 200, { ok: true, count: mock.tributes[body.key].size });
      }
      if (url.pathname === '/api/items/submit') return json(res, 200, { ok: true, id: 'S-mock', mock: true, bytes: JSON.stringify(body.item || {}).length });
      if (url.pathname === '/api/items/confirm') return body.code === '000000' ? json(res, 200, { ok: true }) : json(res, 400, { message: 'mock: use 000000' });
      return json(res, 200, { ok: true, db: false, mail: false, mock: true });
    });
    return;
  }
  let p = decodeURIComponent(url.pathname);
  let file = join(dist, p);
  if (p === '/') file = join(dist, 'index.html');
  else if (!extname(p)) file = join(dist, p.replace(/\/$/, '') + '.html');
  if (!file.startsWith(dist) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404, { 'content-type': types['.html'] });
    return res.end(readFileSync(join(dist, p.startsWith('/en') ? 'en/404.html' : '404.html')));
  }
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
}).listen(port, () => console.log(`Cold Library preview on http://localhost:${port}`));
