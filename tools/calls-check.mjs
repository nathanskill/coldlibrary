// Once a week: node tools/calls-check.mjs
// What can go stale on /send-out and /send-out/accounts while nobody touches this repository: an outside address that no longer opens, a
// call that closes soon or has closed, a file last compared with the official pages more than thirty days ago.
// It only reads. Every address is asked under a plain name, a second time if nobody answers. Leaves with 1 when there is something to do.
import { execFile } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCalls, closesText, isOpen } from '../site/src/calls.mjs';
import { loadAccounts } from '../site/src/accounts.mjs';

const DAY = 864e5, SOON = 14, OLD = 30;
const both = (u) => (typeof u === 'string' ? [u] : [u.zh, u.en]);

/** Every outside address a visitor can press, with the places it stands in: Map { url → ["titan", "titan, source"] }. A closed call no longer
 *  shows the way to the form, so nobody minds when the host has taken that down. */
export function addresses(calls, accounts, now = Date.now()) {
  const all = new Map(), add = (u, where) => both(u).forEach((x) => all.set(x, [...new Set([...(all.get(x) || []), where])]));
  for (const c of calls) { if (c.sort === 'always' || isOpen(c, now)) add(c.url, c.id); if (c.after) add(c.after.url, `${c.id}, after it closes`); c.sources.forEach((s) => add(s.url, `${c.id}, source`)); }
  for (const p of accounts ? [...accounts.china, ...accounts.abroad] : []) p.links.forEach((l) => add(l.url, `accounts, ${p.id}`));
  return all;
}

const midnight = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
/** The dated calls with the days that are left, counted as the page counts them (assets/js/calls.js), and what has to be read again. A closed call
 *  has nothing left that could mislead anybody, so it is not read every month for ever. */
export function days(calls, accounts, now = Date.now()) {
  const last = (c) => (c.day_only ? new Date(+c.closes.slice(0, 4), c.closes.slice(5, 7) - 1, +c.closes.slice(8, 10)) : new Date(c.closes));
  const dated = calls.filter((c) => c.sort === 'dated').map((c) => ({ id: c.id, open: isOpen(c, now), left: Math.max(0, Math.round((midnight(last(c)) - midnight(new Date(now))) / DAY)), when: closesText(c, 'en', true), checked: c.checked }));
  const old = [...calls.filter((c) => c.sort === 'always' || isOpen(c, now)), ...(accounts ? [{ id: 'accounts', checked: accounts.checked }] : [])].map((c) => ({ id: c.id, checked: c.checked, age: Math.floor((now - Date.parse(c.checked + 'T00:00:00Z')) / DAY) })).filter((c) => c.age > OLD);
  return { dated, old };
}

// Some hosts set a cookie and send you round once more; without it they do so for ever.
const GONE = /(^|\D)404(\D|$)|not found|页面不存在|頁面不存在|找不到|已失效|已删除|見つかりません/i;
async function once(first, wait) {
  const jar = new Map(); let url = first;
  for (let hop = 0; hop < 12; hop++) {
    const at = new URL(url), cookie = [...jar].filter(([k]) => k.startsWith(at.hostname + ' ')).map(([k, v]) => `${k.split(' ')[1]}=${v}`).join('; ');
    const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(wait), headers: { 'user-agent': 'link-check/1.0', accept: 'text/html,*/*;q=0.8', 'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8', ...(cookie ? { cookie } : {}) } });
    for (const c of r.headers.getSetCookie()) { const [, k, v] = /^\s*([^=;\s]+)=([^;]*)/.exec(c) || []; if (k) jar.set(`${at.hostname} ${k}`, v); }
    const to = r.status >= 300 && r.status < 400 && r.headers.get('location');
    if (to) { await r.body?.cancel(); url = new URL(to, url).href; continue; }
    if (!r.ok) { await r.body?.cancel(); return { bad: String(r.status), again: r.status === 429 || r.status >= 500 }; }
    const title = ((/<title[^>]*>([^<]*)/i.exec((await r.text()).slice(0, 3e5)) || [])[1] || '').trim(), was = new URL(first), is = new URL(url);
    if (GONE.test(title)) return { bad: `opens, but its title is "${title.slice(0, 60)}"` };
    if (is.pathname === '/' && !is.hash && was.pathname !== '/') return { bad: `only leads to ${url}` };
    return {};
  }
  return { bad: 'goes round in circles' };
}
/** Whether an address still opens: {} when it does, { bad: why } when it does not. */
export async function ask(url, { wait = 30000, pause = 4000 } = {}) {
  const go = () => once(url, wait).catch((e) => ({ bad: e.name === 'TimeoutError' ? 'no answer' : (e.cause && (e.cause.code || e.cause.message)) || e.message, again: true }));
  const first = await go(); if (first.bad === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE') return curl(url, wait); if (!first.again) return first;
  await new Promise((f) => setTimeout(f, pause)); return go();
}
// go.nasa.gov sends only half of its certificate chain. A browser fetches the rest by itself, so does the system's curl; Node does not.
const curl = (url, wait) => new Promise((done) => { execFile('curl', ['-sL', '-b', '', '-m', String(wait / 1000), '-A', 'link-check/1.0', '-o', '/dev/null', '-w', '%{http_code}', url], (e, out) => done(/^2\d\d$/.test(out) ? {} : { bad: /^[1-9]/.test(out) ? out : 'its certificate cannot be checked from here, open it by hand' })); });

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), '../..'), calls = loadCalls(root), accounts = loadAccounts(root), all = addresses(calls, accounts), { dated, old } = days(calls, accounts);
  // one host after another beside each other, the addresses of one host in a row
  const hosts = new Map(); for (const u of all.keys()) { const h = new URL(u).hostname; hosts.set(h, [...(hosts.get(h) || []), u]); }
  const queue = [...hosts.values()], dead = [];
  await Promise.all(Array.from({ length: 8 }, async () => { for (let list; (list = queue.shift());) for (const u of list) { const r = await ask(u); if (r.bad) dead.push([u, r.bad]); } }));
  const todo = [], left = readdirSync(join(root, 'catalog/calls')).filter((f) => f.endsWith('.json')).length - calls.length;
  if (left || !accounts) todo.push(`left out  ${left ? left + ' of the calls' : 'the accounts page'}, see the warning above`);
  for (const [u, why] of dead.sort()) todo.push(`link      ${u}\n            ${why} (${all.get(u).join('; ')})`);
  for (const day of [...new Set(old.map((c) => c.checked))].sort()) { const then = old.filter((c) => c.checked === day); todo.push(`read      last compared with the official pages on ${day}, ${then[0].age} days ago:\n            ${then.map((c) => c.id).join(', ')}`); }
  console.log(todo.length ? 'To do\n' + todo.map((x) => '  ' + x).join('\n') : 'Nothing to do.');
  console.log('\nCalls with a day');
  for (const c of dated) console.log(`  ${c.id.padEnd(18)}${(!c.open ? 'closed' : ['closes today', 'closes tomorrow'][c.left] || `${c.left} days left`).padEnd(18)}${c.when.padEnd(38)}compared ${c.checked}${c.open && c.left <= SOON ? '   soon' : ''}`);
  console.log(`\n${all.size} addresses asked, ${all.size - dead.length} open. ${calls.length} calls and the accounts page, ${old.length || 'none'} to be read again after ${OLD} days.`);
  process.exitCode = todo.length ? 1 : 0;
}
