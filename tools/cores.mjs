#!/usr/bin/env node
// The keeper's desk for cores (docs/cores.md): a person reads what visitors made before it hangs on a wall.
//
//   node tools/cores.mjs                       what waits: asked for the wall, reported or hidden, changed since it was read, new in the last 7 days
//   node tools/cores.mjs show <id> [folder]    all of it; with a folder also as files, and open-me.html there shows the pictures
//   node tools/cores.mjs open <id> [head]      hang it on the wall as it is now; only when its owner has asked. With the head that `show`
//                                              printed, only if nothing was added since. Again after new layers: the wall shows what was read
//   node tools/cores.mjs back <id>             not on the wall; those who have the link still see it
//   node tools/cores.mjs hide <id>             out of sight for everyone but its owner
//   node tools/cores.mjs unhide <id>           back to what it was; the reports count as read
//   node tools/cores.mjs drop <id>             deleted for good, as if its owner had taken it out. Only what is hidden already; there is no way back
//   node tools/cores.mjs offers                layers that visitors offered and an owner has not answered
//   node tools/cores.mjs stats                 counts and bytes only
//
// It needs DATABASE_URL and `npm install`. Never put the address into a file or a command line. Paste it into the shell instead; it is
// not shown, not written to disk and not kept in the history (copy it from the Neon console, or from Storage in the Vercel project):
//
//   read -rs DATABASE_URL && export DATABASE_URL
//   node tools/cores.mjs
//   unset DATABASE_URL
//
// `vercel env run -e production -p coldlibrary -- node tools/cores.mjs` would do it in one line, but in this project every variable is
// marked sensitive (30 December 2026), and those reach the command empty.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ID, publicCore, wallWords, zipEntries } from '../api/_lib/cores.js';

const SITE = 'https://coldlibrary.com/c/', DAYS = 7;
const size = (n) => (n < 1000 ? `${n} B` : n < 1000000 ? `${Math.round(n / 1000)} KB` : `${(n / 1000000).toFixed(1)} MB`);
const short = (s, n = 40) => { const c = [...String(s || '').replace(/\s+/g, ' ')]; return c.length > n ? c.slice(0, n).join('') + '…' : c.join(''); };
const sort = (r) => (r.sort ? `${r.kind}/${r.sort}` : r.kind);
const files = (l) => l.files.map((f, i) => `    ${String(l.n || 0).padStart(4, '0')}-${i + 1}  ${f.type}  ${size(f.size)}${f.w ? `  ${f.w}×${f.h}` : ''}${f.secs ? `  ${f.secs} s` : ''}  ${f.name}`);
const layer = (l, title) => [`  ${title}  ${l.at}${l.day ? `  about ${l.day}` : ''}${l.by ? `  by ${l.by}` : ''}${l.guest ? '  (a visitor’s)' : ''}`,
  ...(l.readme ? [`    the inscription: ${[l.about.name, l.about.line, l.about.born, l.about.died].filter(Boolean).join(' | ')}`] : []), ...(l.words ? l.words.split('\n').map((s) => '    ' + s) : []), ...files(l)];

/** `store` is coresStore() of api/_lib/cores-store.js. Prints through `say`, never a hash of a key or of an address. Only `show` with a
 * folder writes anything to this disk; api/keeper.js cuts the folder off.
 * @param {any} store @param {string[]} [cmd] @param {(line: string) => unknown} [say] */
export async function desk(store, [cmd = 'list', id = '', more = ''] = [], say = console.log) {
  if (cmd === 'list') {
    const rows = await store.desk(DAYS), why = (r) => [r.row.state === 'asked' && 'ASKED', r.reports && `REPORTED ×${r.reports}`, r.row.state === 'hidden' && 'hidden', r.row.state === 'open' && r.row.readN < r.row.count && `CHANGED +${r.row.count - r.row.readN}`].filter(Boolean).join(', ') || 'new';
    const rank = (r) => (r.row.state === 'asked' ? 0 : r.reports ? 1 : r.row.state === 'open' && r.row.readN < r.row.count ? 2 : 3);
    for (const r of rows.sort((a, b) => rank(a) - rank(b))) say(`${why(r).padEnd(16)} ${r.row.id}  ${sort(r.row).padEnd(13)} ${r.row.created.slice(0, 10)}  ${r.row.count} layers, ${r.files} files${r.offers ? `, ${r.offers} offered` : ''}  ${short(r.row.name)}${r.row.line ? ` | ${short(r.row.line, 60)}` : ''}`);
    return say(rows.length ? `${rows.length} in all. Read one with: show <id>` : 'Nothing waits.');
  }
  if (cmd === 'offers') {
    const rows = await store.offers();
    for (const o of rows) { say(`${o.core}  ${short(o.name)}`); layer(o, 'offered').forEach((s) => say(s)); }
    return say(`${rows.length} waiting for their owners. They answer themselves, or the library forgets them after fourteen days.`);
  }
  if (cmd === 'stats') {
    const s = await store.stats();
    for (const x of s.states) say(`${x.kind.padEnd(6)} ${x.state.padEnd(7)} ${x.cores} cores, ${x.layers} layers`);
    return say(`${s.files} files, ${size(s.bytes)} (${size(s.loose)} not in a layer yet)\n${s.offers} offers waiting, ${s.lamps} lamps, ${s.reports} reports not read`);
  }
  if (!['show', 'open', 'back', 'hide', 'unhide', 'drop'].includes(cmd) || !ID.test(id)) throw new Error('usage: cores.mjs [list] | show <id> [folder] | open <id> [head] | back <id> | hide <id> | unhide <id> | drop <id> | offers | stats');

  const w = await store.whole(id);
  if (!w) throw new Error('there is no core with that id');
  if (w.row.state === 'gone') throw new Error('its owner has taken it out; nothing is left');
  const core = publicCore(w.row, w.layers, w);
  if (cmd === 'show') {
    say(`${id}  ${sort(core)}  ${core.state}  made ${core.created}  ${core.count} layers, ${size(core.bytes)}  ${core.lamps.total} lamps${core.done ? `  ${core.done === 'true' ? 'came true' : 'laid down'} ${core.doneAt}` : ''}${core.adds ? '' : '  takes no layers from others'}`);
    say(`  ${core.name}`); if (core.line) say(`  ${core.line}`);
    if (core.born || core.died) say(`  ${core.born || ''} – ${core.died || ''}`);
    if (core.by) say(`  by ${core.by}`); if (w.row.from) say(`  carried on from ${w.row.from}`);
    for (const l of core.layers) layer(l, `layer ${l.n}${w.row.readN && l.n > w.row.readN ? ' (not read yet)' : ''}`).forEach((s) => say(s));
    for (const r of await store.reports(id)) say(`  report ${r.at.slice(0, 10)}${r.read ? ' (read)' : ''}: ${r.why || 'no reason given'}`);
    for (const o of await store.waiting(id)) layer(o, 'offered').forEach((s) => say(s));
    if (more) {
      for (const e of zipEntries(core, async (blob) => (await store.blob(id, blob, true)).data)) { const f = join(more, e.name); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, await e.bytes(), { flag: 'wx' }); }
      say(`  files: ${join(more, `cold-library-${id}`, 'open-me.html')}`);
    }
    return say(core.state === 'hidden' ? `  hidden: only its owner sees it. Nothing wrong with it? unhide ${id}` : `  ${SITE}${id}${['asked', 'open'].includes(core.state) ? `   good for the wall? open ${id} ${core.head.slice(0, 7)}` : ''}`);
  }
  if (cmd === 'drop') {
    if (core.state !== 'hidden') throw new Error(`it is ${core.state}: hide it first, read it once more, then drop it`);
    await store.drop(id, w.row.keyHash);
    return say(`${id} is deleted. Nothing is left of it.`);
  }
  if (cmd === 'open') {
    if (core.state === 'link') throw new Error('its owner has not asked for the wall; it is only for those who have the link');
    if (more && !core.head.startsWith(more)) throw new Error('something was added since you read it; show it again');
  }
  const [from, to] = { open: [['asked', 'open'], 'open'], back: [['asked', 'open'], 'link'], hide: [['link', 'asked', 'open'], 'hidden'], unhide: [['hidden'], null] }[cmd];
  const now = await store.move(id, from, to, cmd === 'open' ? JSON.stringify(wallWords(core)) : null);
  if (!now) throw new Error(`it is ${core.state}; nothing was changed`);
  return say(`${id} is now ${now}. A page that was seen lately may stay in shared caches for a minute, the wall for five, a picture for ten.`);
}

if (process.argv?.[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.DATABASE_URL) { console.error('DATABASE_URL is empty. How to give it to this shell without writing it down: see the top of tools/cores.mjs.'); process.exit(1); }
  try {
    const { coresStore } = await import('../api/_lib/cores-store.js');
    await desk(coresStore(), process.argv.slice(2));
  } catch (e) { console.error(e.code === 'ERR_MODULE_NOT_FOUND' ? 'Run npm install first.' : e.message); process.exitCode = 1; }
}
