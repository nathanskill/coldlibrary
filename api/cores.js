// GET  /api/cores?id=<id>                      → the whole core (docs/cores.md)
// GET  /api/cores?wall=wish|stone&sort=&page=  → what hangs on a wall, 24 a page
// GET  /api/cores?lamps=<id or slug>           → { total, days, carried }
// GET  /api/cores?key-check=<id>, x-key        → { mine, waiting }
// POST /api/cores { op, … }                    → new, layer, line, offer, take, lamp, set, drop, report
// A core is a wish or a stone, frozen one layer at a time; every layer is a real git commit (api/_lib/cores.js). No accounts: whoever
// has the key may change it. Kept: what was written, a hash of the key, for a lamp a hash of the device, for a report one of the address.
import { setTimeout as pause } from 'node:timers/promises';
import { send, readJson, queryString, lang, L, sha256, clientKey } from './_lib/util.js';
import { entryLimit } from './_lib/entry.js';
import { limits } from './_lib/config.js';
import { ID, BLOB, KINDS, SORTS, refuse, cleanLine, cleanBy, cleanWords, cleanDay, after, length, harm, newId, newKey, freeze, publicCore, wallEntry } from './_lib/cores.js';
import { coresStore, house, visible, keyHash, opens } from './_lib/cores-store.js';

const DEVICE = /^[0-9a-f]{32}$/;
const FRESH = { 'cache-control': 'no-store' };
const stamp = (ms) => new Date(Math.floor(ms / 1000) * 1000).toISOString().replace('.000Z', 'Z'); // git counts whole seconds

export default async function handler(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return send(res, 405, { message: 'GET or POST' });
  if (!entryLimit(req, res, 'cores')) return;
  res.setHeader('x-robots-tag', 'noindex');
  try { return await (req.method === 'GET' ? look(req, res) : change(req, res)); } catch (e) {
    if (e && e.body) return send(res, e.status, e.body, FRESH);
    console.error('cores: ' + ((e && (e.code || e.name)) || 'failed')); // never what somebody wrote
    return send(res, 503, { message: 'The library is closed for a moment. Please try again later. 馆里暂时关着，过一会儿再来。' }, FRESH);
  }
}

const none = () => refuse(404, 'There is nothing here. Check the link. 这里没有东西，看看链接是不是少了一段。');
const gone = () => refuse(410, 'Whoever put it here has taken it out. 放它的人把它取走了。');

async function look(req, res) {
  const q = Object.fromEntries(['id', 'wall', 'sort', 'page', 'lamps', 'key-check'].map((k) => [k, queryString(req, k)]));
  if (Object.values(q).includes(null)) throw refuse(400, 'bad query');
  const store = coresStore(), key = req.headers['x-key'];
  if (q['key-check']) {
    const row = ID.test(q['key-check']) ? await store.core(q['key-check']) : null, mine = opens(row, key);
    if (row && row.state === 'gone') throw gone();
    if (!mine && !visible(row)) throw none();
    return send(res, 200, { mine, waiting: mine ? await store.waiting(row.id) : [] }, FRESH);
  }
  if (q.lamps) {
    const l = ID.test(q.lamps) || house(q.lamps) ? await store.lamps(q.lamps) : null;
    if (l && l.state === 'gone') throw gone();
    if (!visible(l)) throw none();
    return send(res, 200, { total: l.total, days: l.days, carried: l.carried }, { 'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' });
  }
  if (q.wall) {
    if (!KINDS.includes(q.wall) || (q.sort && (q.wall !== 'stone' || !SORTS.includes(q.sort))) || !/^[1-9]\d{0,2}$/.test(q.page || '1')) throw refuse(400, 'bad wall');
    const page = Number(q.page || 1), rows = await store.wall(q.wall, q.sort || null, page);
    return send(res, 200, { cores: rows.slice(0, 24).map((r) => wallEntry(r.row, r.lamps)), next: rows.length > 24 ? page + 1 : null },
      { 'cache-control': 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600' });
  }
  const w = ID.test(q.id) ? await store.whole(q.id) : null;
  if (w && w.row.state === 'gone') throw gone();
  if (!w || (!visible(w.row) && !opens(w.row, key))) throw none(); // a hidden one is there for its owner only
  res.setHeader('vary', 'x-key');
  // Like its page (api/c.js): what is on the wall may stay in a shared cache for a while, what only has a link hardly at all.
  return send(res, 200, publicCore(w.row, w.layers, w), { 'cache-control': key ? 'private, no-store' : w.row.state === 'open' ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' : 'public, max-age=0, s-maxage=20' });
}

async function change(req, res) {
  // Another site must not light lamps or send reports through the people who visit it.
  if (req.headers['sec-fetch-site'] === 'cross-site') throw refuse(403, 'Please do this on coldlibrary.com. 请到 coldlibrary.com 上来做。');
  const body = await readJson(req, res);
  if (!body) return undefined;
  const T = (en, zh) => L(lang(body.locale), en, zh);
  if (typeof body.op !== 'string' || !Object.hasOwn(OPS, body.op)) throw refuse(400, T('That cannot be done here.', '这里做不了这个。'));
  return send(res, 200, await OPS[body.op]({ body, T, max: limits(), store: coresStore(), ip: clientKey(req) }), FRESH);
}

/* ---------- what is written in the form ---------- */
const odd = (T) => refuse(400, T('Something in the form does not fit. Please look at it and send it again.', '有一格不对，看一下再发。'));
// Nothing and null are the same as empty. Nothing is cut short in silence: what is frozen cannot be mended.
function field({ T }, v, clean, max, en, zh) {
  if (v == null) return '';
  if (typeof v !== 'string') throw odd(T);
  const s = clean(v);
  if (length(s) > max) throw refuse(400, T(`${en} is too long: ${max} characters at most.`, `${zh}太长了，最多 ${max} 个字。`));
  return s;
}
const wordsOf = (c, v) => field(c, v, cleanWords, c.max.coreWords, 'This layer', '这一层');
const byOf = (c) => field(c, c.body.by, cleanBy, c.max.coreBy, 'The signature', '署名') || null;
function dayOf({ T }, v) {
  const d = cleanDay(v);
  if (d === undefined) throw refuse(400, T('Write the day as 1998, 1998-07 or 1998-07-02.', '日子写成 1998、1998-07 或者 1998-07-02。'));
  return d;
}
function aboutOf(c) {
  const { body, T, max } = c, name = field(c, body.name, cleanLine, max.coreName, 'The name', '名字'), line = field(c, body.line, cleanLine, max.coreLine, 'That line', '这一句'), born = dayOf(c, body.born), died = dayOf(c, body.died);
  if (!name) throw refuse(400, T('Give it a name first.', '先起个名字。'));
  if (born && died && after(born, died)) throw refuse(400, T('The two days are the wrong way round.', '两个日子写反了。'));
  return { name, line, born, died };
}
// A stone is for what is over. Fourteen hours ahead of Greenwich the day is already tomorrow's.
function over({ T }, kind, about) {
  if (kind === 'stone' && about.died && after(about.died, stamp(Date.now() + 14 * 3600000).slice(0, 10))) throw refuse(400, T('The second day has not come yet. Leave it empty if you are not sure.', '第二个日子还没到，不确定就先空着。'));
}
function calm({ T }, kind, ...said) {
  if (said.some((s) => s && harm(s, kind === 'stone'))) throw refuse(422, T('Nothing was saved. If things are hard right now, please talk to someone.', '这些字没有存下来。如果你现在很难熬，找个人说说话。'), { care: true });
}
function filesAsked({ T, max }, v) {
  if (v == null) return [];
  if (!Array.isArray(v) || !v.every((f) => f && typeof f === 'object' && typeof f.blob === 'string' && BLOB.test(f.blob))) throw odd(T);
  if (v.length > max.coreFiles) throw refuse(400, T(`At most ${max.coreFiles} at a time. Put the rest in the next layer.`, `一层最多放 ${max.coreFiles} 样，剩下的放下一层。`));
  return v;
}
// What a file is and how large, the library has seen for itself; only its name and the length of a sound are taken from the form.
async function filesFound({ T, store }, id, asked) {
  const have = new Map((await store.files(id, [...new Set(asked.map((f) => f.blob))])).map((f) => [f.id, f]));
  if (!asked.every((f) => have.has(f.blob))) throw refuse(409, T('One of the files is not here. Please send it again.', '有一样东西没传到，再传一次。'));
  return asked.map((f) => {
    const { type, size, w, h } = have.get(f.blob), name = typeof f.name === 'string' ? [...cleanLine(f.name.replace(/^.*[\\/]/, ''))].slice(0, 80).join('') : '';
    return { name: name || f.blob.slice(0, 7), blob: f.blob, type, size, w, h, secs: /^audio/.test(type) && Number.isFinite(f.secs) && f.secs > 0 && f.secs < 86400 ? Math.round(f.secs) : null };
  });
}
const empty = (T) => refuse(400, T('Write a line, or put something in.', '写一句，或者放一样东西。'));

/* ---------- which core, and whose ---------- */
async function seen({ body, T, store }) {
  const row = typeof body.id === 'string' && ID.test(body.id) ? await store.core(body.id) : null;
  if (row && row.state === 'gone') throw refuse(410, T('Whoever put it here has taken it out.', '放它的人把它取走了。'));
  if (!visible(row)) throw refuse(404, T('There is nothing here. Check the link.', '这里没有东西，看看链接是不是少了一段。'));
  return row;
}
async function owned({ body, T, store }, hidden = false) {
  const w = typeof body.id === 'string' && ID.test(body.id) ? await store.whole(body.id) : null, mine = w && opens(w.row, body.key);
  if (w && w.row.state === 'gone') throw refuse(410, T('It has been taken out already.', '已经取走了。'));
  if (!w || (!mine && w.row.state === 'hidden')) throw refuse(404, T('There is nothing here. Check the link.', '这里没有东西，看看链接是不是少了一段。'));
  if (!mine) throw refuse(403, T('This key does not fit. Check that the link was copied whole.', '钥匙对不上，看看链接是不是复制全了。'));
  if (w.row.state === 'hidden' && !hidden) throw refuse(409, T('Someone here is reading it first; until then it cannot be changed. You can still take the whole of it away.', '馆里先收起来看一看，看完之前改不了，可以整份带走。'));
  return w;
}

// Freezes one more layer on top. `draft` makes it from the core as it is now, or gives null when there is nothing to do. Two people may
// freeze at once: the store takes only the one that fits on the head, and the other is made again on the new head.
async function freezeOn(c, draft, offer = null) {
  const { T, max, store, ip } = c; let counted = false;
  for (let i = 1; i <= 12; i++) {
    const w = await owned(c), top = w.layers[w.layers.length - 1], l = await draft(w);
    if (!l || again(top, l)) return publicCore(w.row, w.layers, w);
    const full = refuse(413, T('This one is full. Start another and carry on there.', '这一个放满了，另起一个接着放。'));
    if (w.row.count >= max.coreLayers) throw full;
    if (!counted && !(await store.allow('core-layer:' + ip, max.coreLayersBurst))) throw refuse(429, T('Many layers at once. Wait ten minutes and go on.', '一下子冻了好多层，过十分钟再接着来。'));
    counted = true;
    l.n = w.row.count + 1; l.at = stamp(Math.max(Date.now(), Date.parse(top.at)));
    l.sha = freeze(publicCore(w.row, w.layers), l);
    const core = publicCore({ ...w.row, ...(l.readme ? l.about : {}), head: l.sha, count: l.n }, [...w.layers, l], w);
    if ((l.files.length && core.bytes > max.coreBytes) || Buffer.byteLength(JSON.stringify(core)) > max.coreObjectBytes) throw full;
    const done = await store.append(w.row.id, w.row.head, l, offer);
    if (done === 'ok') return core;
    if (done === 'files') throw refuse(409, T('One of the files is not here. Please send it again.', '有一样东西没传到，再传一次。'));
    await pause(Math.random() * 30 * i);
  }
  throw refuse(409, T('Others are freezing layers at this moment. Please send it again.', '正好有人也在冻，再按一次。'));
}
// The same thing within half a minute is a second tap or a lost answer. A layer cannot be taken back, so it is frozen once.
const again = (a, b) => !a.readme && !b.readme && !a.guest && !b.guest && Date.now() - Date.parse(a.at) < 30000 && a.words === b.words && a.day === b.day && a.by === b.by && a.files.map((f) => f.blob).join() === b.files.map((f) => f.blob).join();

const OPS = {
  async new(c) {
    const { body, T, max, store, ip } = c, kind = body.kind, sort = kind === 'stone' ? body.sort : null, first = body.first ?? {};
    if (!KINDS.includes(kind) || typeof first !== 'object' || Array.isArray(first) || (body.from != null && typeof body.from !== 'string')) throw odd(T);
    if (kind === 'stone' && !SORTS.includes(sort)) throw refuse(400, T('Choose whom or what the stone is for.', '选一下这块碑是给谁、给什么的。'));
    if (sort === 'person' && body.kin !== true) throw refuse(400, T('Please confirm that they have died and that you are family or a friend.', '请先确认：他（她）已经走了，你是家人或朋友。'));
    const about = aboutOf(c), by = byOf(c), words = wordsOf(c, first.words), day = dayOf(c, first.day);
    over(c, kind, about);
    // A file needs an id to be sent to, and there is none before this. So files go into the next layer.
    if (filesAsked(c, first.files).length) throw refuse(400, T('Make it first, then put files into the next layer.', '先立起来，东西放进下一层。'));
    calm(c, kind, about.name, about.line, by, words);
    let from = kind === 'wish' && body.from ? body.from : null;
    if (from && !house(from)) from = ID.test(from) && visible(await store.core(from)) ? from : null;
    if (!(await store.allowDay('core-new:' + ip, max.coreNewDay))) throw refuse(429, T(`${max.coreNewDay} a day from one place is the most. Come back tomorrow.`, `一个地方一天最多放 ${max.coreNewDay} 个，明天再来。`));
    const at = stamp(Date.now()), key = newKey();
    for (let i = 0; i < 5; i++) {
      const id = newId(), row = { id, kind, sort, ...about, by, locale: lang(body.locale), state: 'link', adds: true, done: null, doneAt: null, from, created: at, head: null, count: 0 };
      const l = { n: 1, sha: '', at, day, words, by, guest: false, readme: false, about, files: [] };
      l.sha = freeze(publicCore(row, []), l);
      if (!(await store.create({ ...row, keyHash: keyHash(id, key) }, l))) continue; // that id is taken
      const w = await store.whole(id);
      return { core: publicCore(w.row, w.layers, w), key };
    }
    throw new Error('no free id');
  },

  async layer(c) {
    const words = wordsOf(c, c.body.words), day = dayOf(c, c.body.day), by = byOf(c), asked = filesAsked(c, c.body.files);
    if (!words && !asked.length) throw empty(c.T);
    return freezeOn(c, async (w) => {
      calm(c, w.row.kind, words, by);
      return { day, words, by: by || w.row.by, guest: false, readme: false, about: null, files: asked.length ? await filesFound(c, w.row.id, asked) : [] };
    });
  },

  async line(c) {
    const about = aboutOf(c);
    return freezeOn(c, async ({ row }) => {
      calm(c, row.kind, about.name, about.line);
      over(c, row.kind, about);
      return ['name', 'line', 'born', 'died'].every((k) => about[k] === row[k]) ? null : { day: null, words: '', by: row.by, guest: false, readme: true, about, files: [] };
    });
  },

  async offer(c) {
    const { T, max, store, ip } = c, words = wordsOf(c, c.body.words), day = dayOf(c, c.body.day), by = byOf(c), asked = filesAsked(c, c.body.files);
    if (!words && !asked.length) throw empty(T);
    const row = await seen(c);
    calm(c, row.kind, words, by);
    if (!row.adds) throw refuse(403, T('Its owner is not taking layers from others.', '主人没有开放给别人添。'));
    const files = await filesFound(c, row.id, asked);
    if (!(await store.allowDay(`core-offer:${row.id}:${ip}`, max.coreOffersDay))) throw refuse(429, T('You have brought enough here for today. Come back tomorrow.', '今天在这里添得够多了，明天再来。'));
    const done = await store.offer(row.id, { id: newKey().slice(0, 16), at: stamp(Date.now()), day, words, by, files });
    if (done === 'full') throw refuse(409, T('Many layers are already waiting for the owner here. Come back in a few days.', '已经有很多份在等主人看，过几天再来。'));
    if (done !== 'ok') throw refuse(409, T('It could not be handed over. Please send it again.', '没递上去，再发一次。'));
    return { ok: true };
  },

  async take(c) {
    const { body, T, store } = c;
    if (typeof body.offer !== 'string' || typeof body.yes !== 'boolean') throw odd(T);
    if (!body.yes) { const w = await owned(c); await store.turnDown(w.row.id, body.offer); return publicCore(w.row, w.layers, w); }
    return freezeOn(c, async (w) => {
      const o = (await store.waiting(w.row.id)).find((x) => x.id === body.offer);
      if (!o) throw refuse(409, T('This one has been dealt with already.', '这一份已经处理过了。'));
      return { day: o.day, words: o.words, by: o.by, guest: true, readme: false, about: null, files: o.files };
    }, body.offer);
  },

  async lamp(c) {
    const { body, T, max, store, ip } = c;
    if (typeof body.id !== 'string' || !(ID.test(body.id) || house(body.id)) || typeof body.device !== 'string' || !DEVICE.test(body.device)) throw refuse(400, T('This lamp cannot be lit.', '这盏灯点不了。'));
    if (!(await store.allow('core-lamp:' + ip, max.coreLamps))) throw refuse(429, T('Many lamps at once. Come back in a little while.', '一下子点了太多盏灯，过一会儿再来。'));
    // One lamp per device, day and core; the hash holds the core too, so nobody's lamps can be followed from page to page.
    const l = await store.light(body.id, sha256(`lamp:${body.id}:${body.device}`).slice(0, 32), stamp(Date.now()).slice(0, 10));
    if (!visible(l)) { await seen(c); throw odd(T); }
    return { ok: true, total: l.total, today: l.today };
  },

  async set(c) {
    const { body, T, store } = c, { state = null, adds = null, done } = body;
    if (![null, 'asked', 'link'].includes(state) || ![null, true, false].includes(adds) || ![undefined, null, 'true', 'rest'].includes(done)) throw odd(T);
    const { row } = await owned(c);
    if (done && row.kind !== 'wish') throw refuse(400, T('Only a wish can come true or be laid down.', '只有愿望能成真，或者放下。'));
    if (!(await store.set(row.id, { state, adds, done }))) await owned(c); // hidden or taken out in this very moment
    const w = await owned(c);
    return publicCore(w.row, w.layers, w);
  },

  async drop(c) {
    const { row } = await owned(c, true);
    await c.store.drop(row.id, row.keyHash);
    return { ok: true };
  },

  async report(c) {
    const { body, T, max, store, ip } = c, why = field(c, body.why, cleanWords, max.coreWhy, 'This', '这段话'), row = await seen(c);
    if (!(await store.allowDay('core-report:' + ip, max.coreReportsDay))) throw refuse(429, T('We have enough from you for today, and we will read it.', '今天收到你好几条了，馆里会看。'));
    await store.report(row.id, ip, why);
    return { ok: true };
  },
};
