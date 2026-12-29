// GET /api/core-zip?id=<id>  → the whole core as one zip: README.md and every file under its git name, history.txt with one line a layer,
// and open-me.html, a page that shows it without the library. Always as it is now, never from a cache: people take it away before they
// take it out. With x-key also while it is hidden; what somebody made is theirs to take.
import { once } from 'node:events';
import { send, queryString, clientKey } from './_lib/util.js';
import { entryLimit } from './_lib/entry.js';
import { limits } from './_lib/config.js';
import { ID, refuse, publicCore, zipEntries, zipper } from './_lib/cores.js';
import { coresStore, house, visible, opens } from './_lib/cores-store.js';

// Up to 25 MB, and the host cuts whole answers off at 4.5 MB: so it goes out piece by piece.
export const config = { supportsResponseStreaming: true };
const FRESH = { 'cache-control': 'no-store' };

export default async function handler(req, res) {
  if (!['GET', 'HEAD'].includes(req.method)) return send(res, 405, { message: 'GET only' });
  if (!entryLimit(req, res, 'core-zip')) return undefined;
  res.setHeader('x-robots-tag', 'noindex');
  try {
    const id = queryString(req, 'id') || '', store = coresStore();
    if (house(id)) { res.statusCode = 302; res.setHeader('location', `/c/${id}.zip`); res.setHeader('cache-control', 'no-store'); return res.end(); } // one of the library's own: a plain file
    const w = ID.test(id) ? await store.whole(id) : null;
    if (w && w.row.state === 'gone') throw refuse(410, 'Whoever put it here has taken it out. 放它的人把它取走了。');
    if (!w || (!visible(w.row) && !opens(w.row, req.headers['x-key']))) throw refuse(404, 'There is nothing here. Check the link. 这里没有东西，看看链接是不是少了一段。');
    if (!(await store.allow('core-zip:' + clientKey(req), limits().coreZips))) throw refuse(429, 'Taken away many times at once. Wait ten minutes. 一下子带走了好多次，过十分钟再来。');
    const entries = zipEntries(publicCore(w.row, w.layers, w), async (blob) => {
      const f = await store.blob(id, blob, true);
      if (!f) throw new Error('missing file');
      return f.data;
    });
    res.statusCode = 200;
    for (const [k, v] of Object.entries({ 'content-type': 'application/zip', 'content-disposition': `attachment; filename="cold-library-${id}.zip"`, 'x-content-type-options': 'nosniff', ...FRESH })) res.setHeader(k, v);
    if (req.method === 'HEAD') return res.end();
    const z = zipper(), left = once(res, 'close').catch(() => {});
    const put = async (part) => { if (!res.write(part)) await Promise.race([once(res, 'drain'), left]); if (res.destroyed) throw new Error('left'); };
    for (const e of entries) await put(z.add(e.name, await e.bytes(), e.at));
    return res.end(z.end());
  } catch (e) {
    if (e && e.body) return send(res, e.status, e.body, FRESH);
    if (!res.destroyed) console.error('core-zip: ' + ((e && (e.code || e.name)) || 'failed')); // not when somebody just left
    if (res.headersSent) return res.destroy(); // half a zip must not look like a whole one
    return send(res, 503, { message: 'The library is closed for a moment. Please try again later. 馆里暂时关着，过一会儿再来。' }, FRESH);
  }
}
