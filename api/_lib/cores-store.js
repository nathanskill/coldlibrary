// Where cores are kept (docs/cores.md). Two stores, one interface: Postgres, and memory for the tests and the preview server
// (CL_CORES_MEMORY=1). Both hand out the same plain rows; who may do what is decided in api/cores.js.
//
//   getCore(id)      for api/c.js: the object of docs/cores.md, { gone: true } when its owner took it away, or null (none, or hidden)
//   coresStore()     the store in use
//   house(slug)      { kind, name: { zh, en } } of one of the library's own cores, or null; only their lamps are kept here
//   keyHash(id, key), opens(row, key)
import { createRequire } from 'node:module';
import { db, ensureSchema, rateLimit, dailyLimit } from './db.js';
import { sha256, sameHash } from './util.js';
import { limits } from './config.js';
import { ID, KEY, publicCore } from './cores.js';

const require = createRequire(import.meta.url);
let own = {};
try { own = require('./core-ids.json'); } catch { own = {}; } // written by the site build; until then there are none
export const house = (id) => (typeof id === 'string' && Object.hasOwn(own, id) ? own[id] : null);

// All that is kept of a key. A key is 24 random bytes, which nobody can guess, so no secret is mixed in: a core still opens for its owner
// after the database has moved house or an environment value is lost. Never change this line; every key out there hangs on it.
export const keyHash = (id, key) => sha256('core-key:' + id + ':' + key);
export const opens = (row, key) => !!row && typeof key === 'string' && KEY.test(key) && sameHash(keyHash(row.id, key), row.keyHash);

const SEEN = ['link', 'asked', 'open']; // the other two are hidden and gone
export const visible = (row) => !!row && SEEN.includes(row.state);
const OFFER_DAYS = 14, LOOSE_DAYS = 1, DAY = 86400000;
const iso = (v) => (v ? new Date(v).toISOString().replace(/\.\d+Z$/, 'Z') : null);
const lampsOf = (days) => ({ total: days.reduce((sum, d) => sum + d.n, 0), days: Object.fromEntries(days.slice(0, 371).map((d) => [d.day, d.n])) }); // newest day first
// Where a wish was carried on from. A core that is not on the wall is not named: its address is its only lock.
const parent = (row, open) => { const h = house(row.from), p = h ? { name: h.name[row.locale] || h.name.en, kind: h.kind } : open; return p ? { id: row.from, name: p.name, kind: p.kind } : null; };

/* ---------- Postgres ---------- */
let ready = null;
const housework = (sql) => sql`select pg_advisory_xact_lock(20261230, 1)`; // creating and sweeping lock the same tables, so they take turns
async function tables() {
  const sql = await ensureSchema();
  if (!sql) throw new Error('no database');
  if (!ready) {
    ready = (async () => {
      // Only where they are missing: even `if not exists` would lock the tables against everyone who is writing at that moment.
      const [{ made }] = await sql`select to_regclass('core_reports') is not null as made`;
      if (!made) await sql.transaction([
        housework(sql), // two cold starts at once must not both create
        sql`create table if not exists cores (
          id text primary key,
          key_hash text not null,
          kind text not null,
          sort text,
          name text not null,
          line text not null default '',
          born text,
          died text,
          by_name text,
          locale text not null default 'zh',
          state text not null default 'link',
          was text,
          adds boolean not null default true,
          done text,
          done_at timestamptz,
          from_id text,
          head text not null,
          count integer not null default 0,
          read_n integer not null default 0,
          wall jsonb,
          created_at timestamptz not null default now()
        )`,
        sql`create index if not exists cores_wall on cores (kind, created_at desc) where state = 'open'`,
        sql`create index if not exists cores_from on cores (from_id) where from_id is not null`,
        sql`create table if not exists core_layers (
          core text not null,
          n integer not null,
          sha text not null,
          at timestamptz not null,
          day text,
          words text not null default '',
          by_name text,
          guest boolean not null default false,
          readme boolean not null default false,
          about jsonb,
          files jsonb not null default '[]',
          primary key (core, n)
        )`,
        sql`create table if not exists core_blobs (
          core text not null,
          id text not null,
          type text not null,
          size integer not null,
          w integer,
          h integer,
          data bytea not null,
          guest boolean not null default false,
          kept boolean not null default false,
          created_at timestamptz not null default now(),
          primary key (core, id)
        )`,
        sql`create index if not exists core_blobs_loose on core_blobs (created_at) where not kept`,
        sql`create table if not exists core_offers (
          id text primary key,
          core text not null,
          words text not null default '',
          day text,
          by_name text,
          files jsonb not null default '[]',
          created_at timestamptz not null default now()
        )`,
        sql`create index if not exists core_offers_core on core_offers (core, created_at)`,
        sql`create table if not exists core_lamps (
          core text not null,
          device text not null,
          day date not null,
          primary key (core, device, day)
        )`,
        sql`create table if not exists core_reports (
          core text not null,
          ip_hash text not null,
          why text not null default '',
          created_at timestamptz not null default now(),
          read_at timestamptz,
          primary key (core, ip_hash)
        )`,
      ]);
      await postgres.sweep(sql);
    })().catch((e) => { ready = null; throw e; });
  }
  await ready;
  return sql;
}
// Reads ask at once: only a library that has never held a core is without the tables.
async function read(ask) {
  const sql = db();
  if (!sql) throw new Error('no database');
  try { return await ask(sql); } catch (e) { if (e.code !== '42P01') throw e; return ask(await tables()); }
}
const lock = (sql, id) => sql`select pg_advisory_xact_lock(hashtextextended(${'core:' + id}, 0))`; // one writer at a time for each core
const COMMITTED = /** @type {const} */ ({ isolationLevel: 'ReadCommitted' }), ONE_MOMENT = /** @type {const} */ ({ isolationLevel: 'RepeatableRead', readOnly: true });

const coreRow = (r) => ({ id: r.id, keyHash: r.key_hash, kind: r.kind, sort: r.sort, name: r.name, line: r.line, born: r.born, died: r.died, by: r.by_name, locale: r.locale,
  state: r.state, adds: r.adds, done: r.done, doneAt: iso(r.done_at), from: r.from_id, head: r.head, count: r.count, readN: r.read_n, wall: r.wall, created: iso(r.created_at) });
const layerRow = (r) => ({ n: r.n, sha: r.sha, at: iso(r.at), day: r.day, words: r.words, by: r.by_name, guest: r.guest, readme: r.readme, about: r.about, files: r.files });
const offerRow = (r) => ({ id: r.id, at: iso(r.created_at), day: r.day, words: r.words, by: r.by_name, guest: true, readme: false, files: r.files });

const postgres = {
  allow: async (key, max) => rateLimit(await tables(), key, max),
  allowDay: async (key, max) => dailyLimit(await tables(), key, max),

  async core(id) {
    const [c] = await read((sql) => sql`select * from cores where id = ${id}`);
    return c ? coreRow(c) : null;
  },
  async whole(id) {
    const [[c], layers, days, [from], carried] = await read((sql) => sql.transaction([
      sql`select * from cores where id = ${id}`,
      sql`select * from core_layers where core = ${id} order by n`,
      sql`select day::text as day, count(*)::int as n from core_lamps where core = ${id} group by core_lamps.day order by core_lamps.day desc`,
      sql`select p.name, p.kind from cores c join cores p on p.id = c.from_id and p.state = 'open' where c.id = ${id}`,
      sql`select id, name from cores where from_id = ${id} and state = 'open' order by created_at, id limit 50`,
    ], ONE_MOMENT));
    if (!c) return null;
    const row = coreRow(c);
    return { row, layers: layers.map(layerRow), lamps: lampsOf(days), from: parent(row, from), carried };
  },
  async lamps(id) {
    const [[c], days, carried] = await read((sql) => sql.transaction([
      sql`select state from cores where id = ${id}`,
      sql`select day::text as day, count(*)::int as n from core_lamps where core = ${id} group by core_lamps.day order by core_lamps.day desc`,
      sql`select id, name from cores where from_id = ${id} and state = 'open' order by created_at, id limit 50`,
    ], ONE_MOMENT));
    return house(id) || c ? { state: house(id) ? 'open' : c.state, ...lampsOf(days), carried } : null;
  },

  async create(row, l) {
    const sql = await tables();
    const made = await sql`with c as (
        insert into cores (id, key_hash, kind, sort, name, line, born, died, by_name, locale, state, adds, from_id, head, count, created_at)
        values (${row.id}, ${row.keyHash}, ${row.kind}, ${row.sort}, ${row.name}, ${row.line}, ${row.born}, ${row.died}, ${row.by}, ${row.locale}, ${row.state}, ${row.adds}, ${row.from}, ${l.sha}, 1, ${row.created}::timestamptz)
        on conflict (id) do nothing returning id)
      insert into core_layers (core, n, sha, at, day, words, by_name, about)
      select id, 1, ${l.sha}::text, ${l.at}::timestamptz, ${l.day}::text, ${l.words}::text, ${l.by}::text, ${JSON.stringify(l.about)}::jsonb from c
      returning n`;
    return made.length === 1;
  },
  // Freezes layer n on top of layer n - 1, whose id has to be `below`; 'again' when somebody was faster, and nothing was written.
  async append(id, below, l, offer = null) {
    const sql = await tables(), blobs = [...new Set(l.files.map((f) => f.blob))], a = l.readme ? l.about : null;
    const [, , [has], done] = await sql.transaction([
      lock(sql, id),
      sql`select id from core_blobs where core = ${id} and id = any(${blobs}::text[]) for update`, // the sweep must not take them now
      sql`select count(*)::int as n from core_blobs where core = ${id} and id = any(${blobs}::text[])`,
      sql`with c as (
          update cores set head = ${l.sha}, count = ${l.n}::int,
            name = case when ${!!a}::boolean then ${a && a.name}::text else name end, line = case when ${!!a}::boolean then ${a && a.line}::text else line end,
            born = case when ${!!a}::boolean then ${a && a.born}::text else born end, died = case when ${!!a}::boolean then ${a && a.died}::text else died end
          where id = ${id} and count = ${l.n - 1}::int and head = ${below} and state in ('link', 'asked', 'open')
            and (select count(*) from core_blobs where core = ${id} and id = any(${blobs}::text[])) = ${blobs.length}::int
            and (${offer}::text is null or exists (select 1 from core_offers where core = ${id} and id = ${offer}::text))
          returning id)
        insert into core_layers (core, n, sha, at, day, words, by_name, guest, readme, about, files)
        select id, ${l.n}::int, ${l.sha}::text, ${l.at}::timestamptz, ${l.day}::text, ${l.words}::text, ${l.by}::text, ${l.guest}::boolean, ${l.readme}::boolean, ${l.about ? JSON.stringify(l.about) : null}::jsonb, ${JSON.stringify(l.files)}::jsonb from c
        returning n`,
      sql`update core_blobs set kept = true, guest = false where core = ${id} and id = any(${blobs}::text[]) and exists (select 1 from core_layers where core = ${id} and n = ${l.n}::int and sha = ${l.sha})`,
      sql`delete from core_offers where core = ${id} and id = ${offer}::text and exists (select 1 from core_layers where core = ${id} and n = ${l.n}::int and sha = ${l.sha})`,
    ], COMMITTED);
    return done.length ? 'ok' : has.n < blobs.length ? 'files' : 'again';
  },
  // `state`, `adds` and `done` as far as they are given. Asking for the wall changes nothing for a core that hangs there already.
  async set(id, { state = null, adds = null, done }) {
    const sql = await tables(), touch = done !== undefined, value = done ?? null;
    const rows = await sql`update cores set
        state = case when ${state}::text is null or (${state}::text = 'asked' and state = 'open') then state else ${state}::text end,
        adds = coalesce(${adds}::boolean, adds),
        done_at = case when not ${touch}::boolean or done is not distinct from ${value}::text then done_at when ${value}::text is null then null else now() end,
        done = case when ${touch}::boolean then ${value}::text else done end
      where id = ${id} and state in ('link', 'asked', 'open') returning id`;
    return rows.length === 1;
  },
  async drop(id, hash) {
    const sql = await tables();
    const [, rows] = await sql.transaction([
      lock(sql, id),
      sql`update cores set state = 'gone', was = null, key_hash = '', name = '', line = '', sort = null, born = null, died = null, by_name = null, done = null, done_at = null, from_id = null, head = '', count = 0, read_n = 0, wall = null
        where id = ${id} and key_hash = ${hash} and state <> 'gone' returning id`,
      sql`delete from core_layers where core = ${id} and exists (select 1 from cores where id = ${id} and state = 'gone')`,
      sql`delete from core_blobs where core = ${id} and exists (select 1 from cores where id = ${id} and state = 'gone')`,
      sql`delete from core_offers where core = ${id} and exists (select 1 from cores where id = ${id} and state = 'gone')`,
      sql`delete from core_lamps where core = ${id} and exists (select 1 from cores where id = ${id} and state = 'gone')`,
      sql`delete from core_reports where core = ${id} and exists (select 1 from cores where id = ${id} and state = 'gone')`,
    ], COMMITTED);
    return rows.length === 1;
  },

  // 'ok', or 'core' / 'library' when that is full, or 'no' when the core was hidden or taken out while the file was on its way. What the
  // owner sends and what guests offer are counted apart, so that offers never take the owner's room. A frozen file sent again keeps its
  // date: nothing new is stored, so it takes nothing of today's room.
  async save(core, f, guest) {
    const sql = await tables(), max = limits(), data = f.data.toString('base64');
    const put = async () => (await sql.transaction([
      lock(sql, core),
      sql`select pg_advisory_xact_lock(20261230, 2)`, // one file at a time in the whole library, or many at once would all fit into the last gap
      sql`insert into core_blobs (core, id, type, size, w, h, data, guest)
        select c.id, ${f.id}::text, ${f.type}::text, ${f.size}::int, ${f.w}::int, ${f.h}::int, decode(${data}, 'base64'), ${guest}::boolean from cores c
        where c.id = ${core} and c.state in ('link', 'asked', 'open') and (exists (select 1 from core_blobs where core = ${core} and id = ${f.id})
          or ((select coalesce(sum(size), 0) from core_blobs) + ${f.size}::int <= ${max.coreMaxBytes}::bigint
            and (select coalesce(sum(size), 0) from core_blobs where created_at > now() - interval '1 day') + ${f.size}::int <= ${max.coreDayBytes}::bigint
            and (select coalesce(sum(size), 0) from core_blobs where core = ${core} and guest = ${guest}::boolean) + ${f.size}::int <= ${max.coreBytes}::bigint))
        on conflict (core, id) do update set guest = core_blobs.guest and excluded.guest,
          created_at = case when core_blobs.kept then core_blobs.created_at else now() end
        returning id`,
    ], COMMITTED))[2].length === 1;
    if (await put()) return 'ok';
    const [r] = await sql`select (select state from cores where id = ${core}) as state, coalesce(sum(size), 0)::float8 as bytes from core_blobs where core = ${core} and guest = ${guest}::boolean`;
    if (!visible(r)) return 'no';
    if (r.bytes + f.size > max.coreBytes) return 'core';
    await postgres.sweep(sql);
    return (await put()) ? 'ok' : 'library';
  },
  async files(core, ids) {
    return ids.length ? read((sql) => sql`select id, type, size, w, h from core_blobs where core = ${core} and id = any(${ids}::text[])`) : [];
  },
  // `all` also gives what only waits, and what is hidden: for whoever holds the key.
  async blob(core, id, all = false) {
    const [r] = await read((sql) => sql`select b.type, encode(b.data, 'base64') as data, c.state = 'open' as open from core_blobs b join cores c on c.id = b.core
      where b.core = ${core} and b.id = ${id} and (${all}::boolean or (b.kept and c.state in ('link', 'asked', 'open')))`);
    return r ? { type: r.type, data: Buffer.from(r.data, 'base64'), open: r.open } : null;
  },

  waiting: async (id) => (await read((sql) => sql`select * from core_offers where core = ${id} order by created_at, id`)).map(offerRow),
  async offer(id, o) {
    const sql = await tables(), blobs = [...new Set(o.files.map((f) => f.blob))];
    const [, rows, [n]] = await sql.transaction([
      lock(sql, id),
      sql`insert into core_offers (id, core, words, day, by_name, files, created_at)
        select ${o.id}::text, c.id, ${o.words}::text, ${o.day}::text, ${o.by}::text, ${JSON.stringify(o.files)}::jsonb, ${o.at}::timestamptz from cores c
        where c.id = ${id} and c.adds and c.state in ('link', 'asked', 'open')
          and (select count(*) from core_offers where core = ${id}) < ${limits().coreOffersWaiting}::int
          and (select count(*) from core_blobs where core = ${id} and id = any(${blobs}::text[])) = ${blobs.length}::int
        returning id`,
      sql`select count(*)::int as waiting from core_offers where core = ${id}`,
    ], COMMITTED);
    return rows.length ? 'ok' : n.waiting >= limits().coreOffersWaiting ? 'full' : 'no';
  },
  async turnDown(id, offer) { // with the files that nobody else is waiting with
    const sql = await tables();
    await sql.transaction([
      lock(sql, id),
      sql`with o as (delete from core_offers where core = ${id} and id = ${offer} returning files)
        delete from core_blobs b using o, jsonb_array_elements(o.files) f where b.core = ${id} and b.id = f->>'blob' and b.guest and not b.kept
          and not exists (select 1 from core_offers x where x.core = b.core and x.id <> ${offer} and x.files @> jsonb_build_array(jsonb_build_object('blob', b.id)))`,
    ], COMMITTED);
  },

  async light(id, device, day) {
    const sql = await tables(), ours = !!house(id);
    const [[c], , [n]] = await sql.transaction([
      sql`select state from cores where id = ${id} for share`, // whoever takes the core out waits for this lamp, and takes it along
      sql`insert into core_lamps (core, device, day) select ${id}::text, ${device}::text, ${day}::date
        where ${ours}::boolean or exists (select 1 from cores where id = ${id} and state in ('link', 'asked', 'open')) on conflict do nothing`,
      sql`select count(*)::int as total, (count(*) filter (where day = ${day}::date))::int as today from core_lamps where core = ${id}`,
    ], COMMITTED);
    return ours || c ? { state: ours ? 'open' : c.state, total: n.total, today: n.today } : null;
  },
  // One report from each address for good; those a person here has read no longer count towards hiding.
  async report(id, ip, why) {
    const sql = await tables();
    await sql.transaction([
      lock(sql, id),
      sql`insert into core_reports (core, ip_hash, why) select id, ${ip}::text, ${why}::text from cores where id = ${id} and state in ('link', 'asked', 'open') on conflict do nothing`,
      sql`update cores set was = state, state = 'hidden' where id = ${id} and state in ('link', 'asked', 'open')
        and (select count(*) from core_reports where core = ${id} and read_at is null) >= ${limits().coreReportsHide}::int`,
    ], COMMITTED);
  },
  async wall(kind, sort, page) {
    const rows = await read((sql) => sql`select c.*, (select count(*)::int from core_lamps l where l.core = c.id) as lamps from cores c
      where c.state = 'open' and c.kind = ${kind} and (${sort}::text is null or c.sort = ${sort}::text)
      order by c.created_at desc, c.id limit 25 offset ${(page - 1) * 24}::int`);
    return rows.map((r) => ({ row: coreRow(r), lamps: r.lamps }));
  },

  async sweep(given = null) {
    const sql = given || await tables();
    await sql.transaction([
      housework(sql),
      sql`delete from core_offers where created_at < now() - ${OFFER_DAYS}::int * interval '1 day'`,
      sql`delete from core_blobs b where not b.kept and b.created_at < now() - ${LOOSE_DAYS}::int * interval '1 day'
        and not exists (select 1 from core_offers o where o.core = b.core and o.files @> jsonb_build_array(jsonb_build_object('blob', b.id)))`,
    ], COMMITTED);
  },

  /* the keeper's desk (tools/cores.mjs) */
  async desk(days) {
    const rows = await read((sql) => sql`select * from (
        select c.*, (select count(*)::int from core_reports r where r.core = c.id and r.read_at is null) as reports, (select count(*)::int from core_offers o where o.core = c.id) as offers,
          (select count(*)::int from core_blobs b where b.core = c.id and b.kept) as files from cores c) d
      where state <> 'gone' and (state in ('asked', 'hidden') or reports > 0 or (state = 'open' and read_n < count) or created_at > now() - ${days}::int * interval '1 day')
      order by created_at desc, id limit 500`);
    return rows.map((r) => ({ row: coreRow(r), reports: r.reports, offers: r.offers, files: r.files }));
  },
  async move(id, from, to, wall = null) { // to: open, link, hidden, or null for what it was before it was hidden
    const sql = await tables();
    const [, rows] = await sql.transaction([
      lock(sql, id),
      sql`update cores set was = case when ${to}::text = 'hidden' then state else null end, state = coalesce(${to}::text, was, 'link'),
          read_n = case when ${wall}::jsonb is null then read_n else count end, wall = coalesce(${wall}::jsonb, wall)
        where id = ${id} and state = any(${from}::text[]) returning state`,
      sql`update core_reports set read_at = now() where core = ${id} and read_at is null and ${to}::text is distinct from 'hidden' and exists (select 1 from cores where id = ${id} and state in ('link', 'asked', 'open'))`,
    ], COMMITTED);
    return rows.length ? rows[0].state : null;
  },
  reports: async (id) => (await read((sql) => sql`select why, created_at, read_at from core_reports where core = ${id} order by created_at`)).map((r) => ({ why: r.why, at: iso(r.created_at), read: iso(r.read_at) })),
  offers: async () => (await read((sql) => sql`select o.*, c.name from core_offers o join cores c on c.id = o.core order by o.created_at, o.id limit 500`)).map((r) => ({ core: r.core, name: r.name, ...offerRow(r) })),
  async stats() {
    const [states, [n]] = await read((sql) => sql.transaction([
      sql`select kind, state, count(*)::int as cores, sum(count)::int as layers from cores group by kind, state order by kind, state`,
      sql`select (select count(*)::int from core_blobs) as files, (select coalesce(sum(size), 0)::float8 from core_blobs) as bytes, (select coalesce(sum(size), 0)::float8 from core_blobs where not kept) as loose,
        (select count(*)::int from core_offers) as offers, (select count(*)::int from core_lamps) as lamps, (select count(*)::int from core_reports where read_at is null) as reports`,
    ], ONE_MOMENT));
    return { states, ...n };
  },
};

/* ---------- memory: the same, for as long as the process runs ---------- */
export function memoryStore() {
  const cores = new Map(), layers = new Map(), blobs = new Map(), lamps = new Map(), reports = new Map(), hits = new Map();
  let offers = [];
  const copy = (x) => JSON.parse(JSON.stringify(x)), now = () => iso(Date.now()), size = (keep) => [...blobs.values()].filter(keep).reduce((sum, b) => sum + b.size, 0);
  const allow = (key, max, ms) => { const k = `${key}:${ms}:${Math.floor(Date.now() / ms)}`, n = hits.get(k) || 0; if (n >= max) return false; hits.set(k, n + 1); return true; };
  const list = (id) => (reports.has(id) ? reports.get(id) : reports.set(id, new Map()).get(id)), unread = (id) => [...list(id).values()].filter((r) => !r.read).length;
  const used = (core, id, except) => offers.some((o) => o.core === core && o.id !== except && o.files.some((f) => f.blob === id));
  const days = (id) => { const by = new Map(); for (const key of lamps.get(id) || []) { const d = key.slice(-10); by.set(d, (by.get(d) || 0) + 1); } return lampsOf([...by].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([day, n]) => ({ day, n }))); };
  const carried = (id) => [...cores.values()].filter((c) => c.from === id && c.state === 'open').sort((a, b) => (a.created + a.id < b.created + b.id ? -1 : 1)).slice(0, 50).map((c) => ({ id: c.id, name: c.name }));
  const all = (id, ids) => ids.every((b) => blobs.has(id + '/' + b));
  return {
    allow: async (key, max) => allow(key, max, 600000),
    allowDay: async (key, max) => allow(key, max, DAY),
    core: async (id) => (cores.has(id) ? copy(cores.get(id)) : null),
    async whole(id) {
      const row = cores.get(id); if (!row) return null;
      const p = row.from ? cores.get(row.from) : null;
      return { row: copy(row), layers: copy(layers.get(id) || []), lamps: days(id), from: parent(row, p && p.state === 'open' ? p : null), carried: carried(id) };
    },
    async lamps(id) { const c = cores.get(id); return house(id) || c ? { state: house(id) ? 'open' : c.state, ...days(id), carried: carried(id) } : null; },
    async create(row, l) {
      if (cores.has(row.id)) return false;
      cores.set(row.id, { done: null, doneAt: null, was: null, readN: 0, wall: null, ...copy(row), head: l.sha, count: 1 }); layers.set(row.id, [copy(l)]);
      return true;
    },
    async append(id, below, l, offer = null) {
      const row = cores.get(id), ids = l.files.map((f) => f.blob);
      if (!all(id, ids)) return 'files';
      if (!visible(row) || row.count !== l.n - 1 || row.head !== below || (offer && !offers.some((o) => o.core === id && o.id === offer))) return 'again';
      layers.get(id).push(copy(l)); Object.assign(row, { head: l.sha, count: l.n }, l.readme ? copy(l.about) : {});
      ids.forEach((b) => Object.assign(blobs.get(id + '/' + b), { kept: true, guest: false }));
      offers = offers.filter((o) => o.core !== id || o.id !== offer);
      return 'ok';
    },
    async set(id, { state = null, adds = null, done }) {
      const row = cores.get(id); if (!visible(row)) return false;
      if (state && !(state === 'asked' && row.state === 'open')) row.state = state;
      if (adds !== null) row.adds = adds;
      if (done !== undefined && done !== row.done) Object.assign(row, { done, doneAt: done ? now() : null });
      return true;
    },
    async drop(id, hash) {
      const row = cores.get(id); if (!row || row.state === 'gone' || row.keyHash !== hash) return false;
      cores.set(id, { id, keyHash: '', kind: row.kind, sort: null, name: '', line: '', born: null, died: null, by: null, locale: row.locale, state: 'gone', was: null, adds: row.adds, done: null, doneAt: null, from: null, head: '', count: 0, readN: 0, wall: null, created: row.created });
      layers.delete(id); lamps.delete(id); reports.delete(id); offers = offers.filter((o) => o.core !== id);
      for (const k of [...blobs.keys()]) if (k.startsWith(id + '/')) blobs.delete(k);
      return true;
    },
    async save(core, f, guest) {
      const max = limits(), key = core + '/' + f.id, old = blobs.get(key);
      if (!visible(cores.get(core))) return 'no';
      if (old) { Object.assign(old, { guest: old.guest && guest, at: old.kept ? old.at : Date.now() }); return 'ok'; }
      if (size((b) => b.core === core && b.guest === guest) + f.size > max.coreBytes) return 'core';
      const full = () => size(() => true) + f.size > max.coreMaxBytes || size((b) => b.at > Date.now() - 86400000) + f.size > max.coreDayBytes;
      if (full()) { await this.sweep(); if (full()) return 'library'; }
      blobs.set(key, { ...f, core, guest, kept: false, at: Date.now() });
      return 'ok';
    },
    files: async (core, ids) => ids.map((id) => blobs.get(core + '/' + id)).filter(Boolean).map(({ id, type, size: bytes, w, h }) => ({ id, type, size: bytes, w, h })),
    async blob(core, id, every = false) { const b = blobs.get(core + '/' + id); return b && (every || (b.kept && visible(cores.get(core)))) ? { type: b.type, data: b.data, open: cores.get(core)?.state === 'open' } : null; },
    waiting: async (id) => copy(offers.filter((o) => o.core === id).map(({ core, ...o }) => o)),
    async offer(id, o) {
      const row = cores.get(id);
      if (offers.filter((x) => x.core === id).length >= limits().coreOffersWaiting) return 'full';
      if (!visible(row) || !row.adds || !all(id, o.files.map((f) => f.blob))) return 'no';
      offers.push({ core: id, ...copy(o), guest: true, readme: false });
      return 'ok';
    },
    async turnDown(id, offer) {
      const o = offers.find((x) => x.core === id && x.id === offer); if (!o) return;
      offers = offers.filter((x) => x !== o);
      for (const f of o.files) { const b = blobs.get(id + '/' + f.blob); if (b && b.guest && !b.kept && !used(id, f.blob)) blobs.delete(id + '/' + f.blob); }
    },
    async light(id, device, day) {
      const row = cores.get(id), ours = !!house(id); if (!ours && !row) return null;
      const lit = lamps.get(id) || new Set();
      if (ours || visible(row)) { lit.add(device + ':' + day); lamps.set(id, lit); }
      return { state: ours ? 'open' : row.state, total: lit.size, today: [...lit].filter((k) => k.endsWith(day)).length };
    },
    async report(id, ip, why) {
      const row = cores.get(id); if (!visible(row)) return;
      if (!list(id).has(ip)) list(id).set(ip, { why, at: now(), read: null });
      if (unread(id) >= limits().coreReportsHide) Object.assign(row, { was: row.state, state: 'hidden' });
    },
    wall: async (kind, sort, page) => [...cores.values()].filter((c) => c.state === 'open' && c.kind === kind && (!sort || c.sort === sort))
      .sort((a, b) => (a.created === b.created ? (a.id < b.id ? -1 : 1) : a.created < b.created ? 1 : -1)).slice((page - 1) * 24, (page - 1) * 24 + 25).map((c) => ({ row: copy(c), lamps: days(c.id).total })),
    async sweep() {
      offers = offers.filter((o) => Date.parse(o.at) >= Date.now() - OFFER_DAYS * DAY);
      for (const [k, b] of [...blobs]) if (!b.kept && b.at < Date.now() - LOOSE_DAYS * DAY && !used(b.core, b.id)) blobs.delete(k);
    },
    desk: async (n) => [...cores.values()].filter((c) => c.state !== 'gone' && (['asked', 'hidden'].includes(c.state) || unread(c.id) || (c.state === 'open' && c.readN < c.count) || Date.parse(c.created) > Date.now() - n * DAY))
      .map((c) => ({ row: copy(c), reports: unread(c.id), offers: offers.filter((o) => o.core === c.id).length, files: [...blobs.values()].filter((b) => b.core === c.id && b.kept).length })),
    async move(id, from, to, wall = null) {
      const row = cores.get(id); if (!row || !from.includes(row.state)) return null;
      const next = to || row.was || 'link';
      Object.assign(row, { was: to === 'hidden' ? row.state : null, state: next }, wall ? { wall: JSON.parse(wall), readN: row.count } : {});
      if (next !== 'hidden') for (const r of list(id).values()) r.read ||= now();
      return next;
    },
    reports: async (id) => copy([...list(id).values()]),
    offers: async () => copy(offers.map((o) => ({ name: cores.get(o.core)?.name, ...o }))),
    async stats() {
      const by = new Map();
      for (const c of cores.values()) { const k = c.kind + ' ' + c.state, s = by.get(k) || { kind: c.kind, state: c.state, cores: 0, layers: 0 }; s.cores++; s.layers += c.count; by.set(k, s); }
      return { states: [...by.values()], files: blobs.size, bytes: size(() => true), loose: size((b) => !b.kept), offers: offers.length, lamps: [...lamps.values()].reduce((sum, s) => sum + s.size, 0), reports: [...cores.keys()].reduce((sum, id) => sum + unread(id), 0) };
    },
  };
}

let memory = null;
/** @returns {typeof postgres} */
export function coresStore() {
  if (process.env.CL_CORES_MEMORY !== '1' || process.env.VERCEL) return postgres; // never memory on the real site
  return /** @type {any} */ (memory ||= memoryStore());
}

export async function getCore(id) {
  const w = typeof id === 'string' && ID.test(id) ? await coresStore().whole(id) : null;
  if (!w || w.row.state === 'hidden') return null;
  return w.row.state === 'gone' ? { gone: true } : publicCore(w.row, w.layers, w);
}
