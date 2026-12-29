// GET /c/:id — a page of a wish or a stone made by a visitor (docs/cores.md). The library's own are plain files (site/src/cores.mjs);
// this fills the same page (site/src/core-view.mjs) with what is in the store. A page that is only for people with its link carries
// noindex and is never kept by a shared cache, so that what is taken away is gone at once; what is on the wall may stay there for a minute.
import { createRequire } from 'node:module';
import { getCore } from './_lib/cores-store.js';
import { coreView, coreMeta, shareImage, esc } from '../site/src/core-view.mjs';

const require = createRequire(import.meta.url); // in two steps: the host only packs files it sees a plain require() of
const shell = require('./_lib/core-shell.json');
const ID = /^[a-z0-9]{6,40}$/;
const fill = (page, o) => page.replace(/%%(\w+)%%/g, (m, k) => (o[k] === undefined ? m : o[k]));

function blank(lang, gone) { // no such page, or taken away by its owner
  const zh = lang === 'zh', title = gone ? (zh ? '已经取走了' : 'It has been taken out') : (zh ? '这里没有东西' : 'Nothing is here');
  const line = gone ? (zh ? '放它的人把它从馆里取走了，这里什么都没有留下。' : 'Whoever put it here has taken it out. Nothing was left behind.') : (zh ? '链接可能少了一段。' : 'Part of the link may be missing.');
  return { title, line, body: `<article class="co"><p class="co-lead co-bye">${esc(title)}<br>${esc(line)}</p></article>` };
}

export default async function handler(req, res) {
  const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams), id = String(q.id || '').toLowerCase(), lang = q.lang === 'en' ? 'en' : 'zh', base = lang === 'zh' ? '' : '/en';
  const send = (status, html, cache) => { res.statusCode = status; res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', cache); res.end(html); };
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.setHeader('allow', 'GET, HEAD'); return send(405, '', 'no-store'); }
  let core = null, down = false;
  if (ID.test(id)) { try { core = await getCore(id); } catch (e) { console.error('c: ' + (e && e.message)); down = true; } }
  if (down) {
    const t = lang === 'zh' ? '馆里的灯闪了一下，过一会儿再来。' : 'The lights flickered. Please come back in a moment.';
    return send(503, fill(shell[lang], { TITLE: esc(t), DESC: esc(t), IMAGE: shareImage(core), ID: esc(id), BODY: `<article class="co"><p class="co-lead co-bye">${esc(t)}</p></article>` }), 'no-store');
  }
  if (!core || core.gone) {
    const b = blank(lang, !!core);
    return send(core ? 410 : 404, fill(shell[lang], { TITLE: esc(b.title), DESC: esc(b.line), IMAGE: shareImage(core), ID: esc(id), BODY: b.body }), 'public, max-age=0, s-maxage=30');
  }
  const m = coreMeta(core, lang), open = core.state === 'open';
  let html = fill(shell[lang], { TITLE: esc(m.title), DESC: esc(m.description), IMAGE: shareImage(core), ID: esc(id), BODY: coreView(core, lang) });
  if (!open) html = html.replace('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"');
  html = html.replace(`href="${lang === 'zh' ? '/en' : ''}/c/%%ID%%"`, `href="${lang === 'zh' ? '/en' : ''}/c/${esc(id)}"`);
  if (!open) res.setHeader('x-robots-tag', 'noindex');
  // ?v=<head> gives every state its own address, so after a change its owner is never shown yesterday's copy.
  return send(200, html, open ? 'public, max-age=0, s-maxage=60' : 'private, max-age=0, must-revalidate');
}
