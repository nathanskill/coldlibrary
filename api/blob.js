// POST /api/blob?c=<id>, the raw bytes, x-key (none when a visitor offers a layer)  → { blob, type, size, w, h }
// GET  /api/blob?c=<id>&b=<blob>                                                   → the bytes
// `blob` is git's own id of the file. What a file is, is read from its bytes (sniff in api/_lib/cores.js): the name and the content-type it
// comes with count for nothing. Pictures, sound and plain text only; never SVG, web pages, printed pages, archives, programs or video.
import { send, queryString, L, clientKey } from './_lib/util.js';
import { entryLimit } from './_lib/entry.js';
import { limits } from './_lib/config.js';
import { ID, BLOB, refuse, sniff, harm, length, blobId } from './_lib/cores.js';
import { coresStore, visible, opens } from './_lib/cores-store.js';

const FRESH = { 'cache-control': 'no-store' };

export default async function handler(req, res) {
  if (!['GET', 'HEAD', 'POST'].includes(req.method)) return send(res, 405, { message: 'GET or POST' });
  if (!entryLimit(req, res, 'blob')) return;
  res.setHeader('x-robots-tag', 'noindex');
  // The page it comes from says which language to answer in: /en/… is the English one.
  const T = (en, zh) => L(/^https?:\/\/[^/]+\/(?!en(?:[/?#]|$))/.test(String(req.headers.referer || '')) ? 'zh' : 'en', en, zh);
  try { return await (req.method === 'POST' ? put(req, res, T) : get(req, res, T)); } catch (e) {
    if (e && e.body) return send(res, e.status, e.body, FRESH);
    console.error('blob: ' + ((e && (e.code || e.name)) || 'failed'));
    return send(res, 503, { message: T('The library is closed for a moment. Please try again later.', '馆里暂时关着，过一会儿再来。') }, FRESH);
  }
}

const nothing = (T) => refuse(404, T('There is nothing here. Check the link.', '这里没有东西，看看链接是不是少了一段。'));
const WHY = {
  type: (T) => T('Only pictures, sound and plain text fit in here.', '放不进来，只收照片、录音和纯文字。'),
  markup: (T) => T('This opens like a web page. If it is only text, put a plain line at the top and send it again.', '这个文件开头像网页。如果只是文字，在最前面加一行字再传。'),
  encoding: (T) => T('This text is not in UTF-8. Save it again as UTF-8 and send it.', '这份文字不是 UTF-8 的，另存成 UTF-8 再传。'),
  video: (T) => T('Moving pictures do not fit in here. Take out the sound, or a still picture, and send that.', '放不了视频，可以只取声音，或者截一张图再传。'),
  place: (T) => T('It still says where it was made. The picture has to be made again on the page before it is sent; please choose it there once more.', '里面还带着拍摄的地点。照片要在页面上重新做一张才能放，请重新选一次。'),
  broken: (T) => T('This picture or sound cannot be opened. Please try another copy.', '这张照片或这段录音打不开，换一份再传。'),
};

// The size is watched while the bytes arrive, not afterwards. A host may have read them already; then it plays them again, or hands
// them over as req.body (always for application/octet-stream).
function bytes(req, max, tooBig) {
  return new Promise((resolve, reject) => {
    if (Number(req.headers['content-length']) > max) { reject(tooBig()); return; }
    if (req.readableEnded && !Object.hasOwn(req, 'on')) {
      let b; try { b = req.body; } catch { b = null; }
      b = Buffer.isBuffer(b) ? b : Buffer.from(typeof b === 'string' ? b : '');
      if (b.length > max) reject(tooBig()); else resolve(b);
      return;
    }
    const parts = []; let size = 0, over = false;
    req.on('data', (part) => { // what comes after the limit is let through and forgotten, so that the answer still arrives
      if (over) return;
      size += part.length;
      if (size > max) { over = true; parts.length = 0; reject(tooBig()); } else parts.push(part);
    });
    req.on('end', () => resolve(Buffer.concat(parts)));
    for (const stop of ['error', 'aborted']) req.on(stop, () => reject(refuse(400, 'interrupted')));
  });
}

async function put(req, res, T) {
  const max = limits(), id = queryString(req, 'c') || '', mb = (n) => n / 1000000;
  if (!ID.test(id)) throw nothing(T);
  const data = await bytes(req, max.coreFileBytes, () => refuse(413, T(`Too large: ${mb(max.coreFileBytes)} MB at most.`, `太大了，一样最多 ${mb(max.coreFileBytes)} MB。`)));
  if (!data.length) throw refuse(400, T('Nothing arrived. Please send it again.', '什么都没传到，再传一次。'));
  const kind = sniff(data); let said = null;
  if (kind.refuse === 'wide') throw refuse(413, T('This picture has too many pixels: 4,096 on a side at most.', '这张图太大了，每边最多 4096 像素。'));
  if (kind.refuse) throw refuse(415, WHY[kind.refuse](T));
  if (kind.type === 'text/plain') {
    if (data.length > max.coreTextBytes) throw refuse(413, T(`A text can be ${max.coreTextBytes / 1000} KB at most.`, `文字文件最多 ${max.coreTextBytes / 1000} KB。`));
    // A note as short as a layer is judged like one. A long text may be a book or a diary, and books speak of everything.
    if (data.length <= max.coreWords * 4) said = data.toString('utf8');
  }
  const store = coresStore(), key = req.headers['x-key'], guest = !key;
  const allowed = async () => {
    const row = await store.core(id);
    if (row && row.state === 'gone') throw refuse(410, T('Whoever put it here has taken it out.', '放它的人把它取走了。'));
    if (!visible(row) && !opens(row, key)) throw nothing(T);
    if (!guest && !opens(row, key)) throw refuse(403, T('This key does not fit. Check that the link was copied whole.', '钥匙对不上，看看链接是不是复制全了。'));
    if (row.state === 'hidden') throw refuse(409, T('Someone here is reading it first; until then it cannot be changed. You can still take the whole of it away.', '馆里先收起来看一看，看完之前改不了，可以整份带走。'));
    if (guest && !row.adds) throw refuse(403, T('Its owner is not taking layers from others.', '主人没有开放给别人添。'));
    return row;
  };
  const { kind: what } = await allowed();
  if (said !== null && length(said) <= max.coreWords && harm(said, what === 'stone')) throw refuse(422, T('Nothing was saved. If things are hard right now, please talk to someone.', '这些字没有存下来。如果你现在很难熬，找个人说说话。'), { care: true });
  if (!(await store.allowDay('core-file:' + clientKey(req), max.coreFilesDay))) throw refuse(429, T('That is a lot of files for one day. Come back tomorrow.', '今天传的东西够多了，明天再传。'));
  const f = { id: blobId(data), type: kind.type, size: data.length, w: kind.w || null, h: kind.h || null, data }, done = await store.save(id, f, guest);
  if (done === 'no') { await allowed(); throw nothing(T); } // hidden or taken out in this very moment
  if (done === 'core') throw refuse(413, T(`This one is full: ${mb(max.coreBytes)} MB at most. Words still fit.`, `这一个放满了，最多 ${mb(max.coreBytes)} MB，字还放得下。`));
  if (done === 'library') throw refuse(507, T('The library has no room for files right now. Words are still welcome.', '馆里现在放不下文件了，字还可以写。'));
  return send(res, 200, { blob: f.id, type: f.type, size: f.size, w: f.w, h: f.h }, FRESH);
}

// Players ask for a sound in many small pieces; one read from the database serves a minute of them.
const lately = new Map();
async function file(store, c, b) {
  const hit = lately.get(c + b), now = Date.now();
  if (hit && hit.until > now) return hit.f;
  const f = await store.blob(c, b);
  if (f && /^audio/.test(f.type)) { lately.delete(c + b); if (lately.size >= 8) lately.delete(lately.keys().next().value); lately.set(c + b, { f, until: now + 60000 }); }
  return f;
}

async function get(req, res, T) {
  const c = queryString(req, 'c') || '', b = queryString(req, 'b') || '', key = req.headers['x-key'], store = coresStore();
  if (!ID.test(c) || !BLOB.test(b)) throw nothing(T);
  // The key also opens what still waits for a nod, and what is hidden.
  const mine = !!key && opens(await store.core(c), key), f = mine ? await store.blob(c, b, true) : await file(store, c, b);
  if (!f) throw nothing(T);
  const size = f.data.length, sound = /^audio/.test(f.type), r = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
  const head = { 'content-type': f.type === 'text/plain' ? 'text/plain; charset=utf-8' : f.type, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'accept-ranges': 'bytes', 'cache-control': key ? 'private, no-store' : f.open ? 'public, max-age=86400, s-maxage=600' : 'private, max-age=86400' };
  for (const [k, v] of Object.entries(head)) res.setHeader(k, v);
  let body = f.data;
  if (r && (r[1] || r[2])) { // an iPhone plays nothing it cannot have in pieces
    const from = r[1] ? Number(r[1]) : Math.max(0, size - Number(r[2])), to = r[1] && r[2] ? Math.min(Number(r[2]), size - 1) : size - 1;
    if (from > to) { res.setHeader('content-range', `bytes */${size}`); throw refuse(416, 'bad range'); }
    res.statusCode = 206; res.setHeader('content-range', `bytes ${from}-${to}/${size}`);
    body = f.data.subarray(from, to + 1);
  } else { res.statusCode = 200; if (sound) res.setHeader('vary', 'range'); } // a shared cache must not answer a piece with the whole
  res.setHeader('content-length', String(body.length));
  res.end(body);
}
