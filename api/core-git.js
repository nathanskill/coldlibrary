// GET /c/<id>.git/HEAD, /c/<id>.git/info/refs, /c/<id>.git/objects/xx/yyyy…   (sent here by vercel.json as ?id=&path=)
// git's plain HTTP protocol, so that  git clone https://coldlibrary.com/c/<id>.git  gives the whole core with its history.
// Nothing is kept for it: commits, folders and texts are made again from the layers (api/_lib/cores.js), and come out the same every
// time. The library's own cores are plain files (houseLayers) and never get here, except for what git asks and nobody has.
import { queryString } from './_lib/util.js';
import { entryLimit } from './_lib/entry.js';
import { ID, publicCore, gitIndex, gitObject, gitHead, gitRefs } from './_lib/cores.js';
import { coresStore, visible } from './_lib/cores-store.js';

// A clone asks for one object after another; for half a minute it is served from one reading of the core.
const lately = new Map();
async function repo(id, wanted) {
  const now = Date.now(), hit = lately.get(id);
  if (hit && hit.until > now) { const r = await hit.r; if (!r || !wanted || r.index.ids.has(wanted) || hit.at > now - 1000) return r; } // a newer layer than ours may be asked for
  const r = coresStore().whole(id).then((w) => {
    if (!w || !visible(w.row)) return null;
    const core = publicCore(w.row, w.layers);
    return { core, index: gitIndex(core) };
  });
  lately.delete(id); if (lately.size >= 20) lately.delete(lately.keys().next().value);
  lately.set(id, { r, at: now, until: now + 30000 });
  r.catch(() => lately.delete(id));
  return r;
}

export default async function handler(req, res) {
  const answer = (status, body, cache = 'no-store', type = 'text/plain; charset=utf-8') => {
    res.statusCode = status;
    for (const [k, v] of Object.entries({ 'content-type': type, 'cache-control': cache, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'x-robots-tag': 'noindex' })) res.setHeader(k, v);
    res.end(body);
  };
  if (!['GET', 'HEAD'].includes(req.method)) return answer(405, 'GET only\n');
  const m = /^\/c\/([^/?]+)\.git(?:\/([^?]*))?(?:\?|$)/.exec(req.url || ''), id = queryString(req, 'id') || (m && m[1]) || '', path = queryString(req, 'path') || (m && m[2]) || '';
  const o = /^objects\/([0-9a-f]{2})\/([0-9a-f]{38})$/.exec(path);
  // A core with a thousand layers is thousands of objects. Their ids are spread evenly, so sixteen counters let a clone through.
  if (!entryLimit(req, res, 'core-git' + (o ? o[1][0] : ''))) return undefined;
  if (!ID.test(id)) return answer(404, 'not found\n');
  if (!path) { res.setHeader('location', '/c/' + id); return answer(302, ''); }
  try {
    if (!o && path !== 'HEAD' && path !== 'info/refs') return answer(404, 'not found\n');
    const r = await repo(id, o ? o[1] + o[2] : '');
    if (!r) return answer(404, 'not found\n');
    const open = r.core.state === 'open'; // what only has a link is never in a shared cache: taken away means gone
    // As long as the objects below a name are there, an older name is still a whole history.
    if (!o) return answer(200, path === 'HEAD' ? gitHead : gitRefs(r.index.head), open ? 'public, max-age=0, s-maxage=60' : 'no-store');
    const sha = o[1] + o[2], x = r.index.ids.get(sha), f = x && x.file ? await coresStore().blob(id, sha) : null, body = gitObject(r.core, r.index, sha, f ? f.data : undefined);
    return body ? answer(200, body, open ? 'public, max-age=600, s-maxage=600' : 'no-store', 'application/x-git-loose-object') : answer(404, 'not found\n');
  } catch (e) {
    console.error('core-git: ' + ((e && (e.code || e.name)) || 'failed'));
    return answer(503, 'closed for a moment, please try again later\n');
  }
}
