// The weekly look at the outside addresses and the days (tools/calls-check.mjs), against a host of our own. Nothing here leaves this machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { loadCalls } from '../site/src/calls.mjs';
import { loadAccounts } from '../site/src/accounts.mjs';
import { addresses, ask, days } from '../tools/calls-check.mjs';

process.env.TZ = 'UTC'; // the days are counted by the calendar of whoever runs it
const root = fileURLToPath(new URL('..', import.meta.url)), calls = loadCalls(root), accounts = loadAccounts(root), at = (s) => Date.parse(s);

test('weekly look: an address that opens is left in peace, one that does not is named with its reason', async (t) => {
  let tries = 0;
  const host = createServer((q, r) => {
    const p = q.url.split('?')[0], page = (title, code = 200) => { r.writeHead(code, { 'content-type': 'text/html' }); r.end(`<title>${title}</title>`); }, send = (to, more = {}) => { r.writeHead(302, { location: to, ...more }); r.end(); };
    if (p === '/' || p === '/call' || p === '/login') return page('A call');
    if (p === '/gone') return page('x', 404);
    if (p === '/polite') return page('页面不存在'); // says 200 and means 404
    if (p === '/taken-down') return send('/');
    if (p === '/upload') return send('/login?next=upload');
    if (p === '/cookie') return /seen=1/.test(q.headers.cookie || '') ? page('A call') : send('/cookie', { 'set-cookie': ['seen=1; Path=/', 'other=2'] });
    if (p === '/circle') return send('/circle');
    if (p === '/busy') return ++tries === 1 ? page('x', 503) : page('A call');
    if (p === '/silent') return; // never answers
    return page('x', 500);
  }).listen(0, '127.0.0.1');
  await once(host, 'listening'); t.after(() => { host.closeAllConnections(); host.close(); });
  const base = `http://127.0.0.1:${host.address().port}`, look = (p) => ask(base + p, { wait: 400, pause: 5 });
  for (const p of ['/', '/call', '/cookie', '/upload', '/busy']) assert.deepEqual(await look(p), {}, p);
  assert.equal(tries, 2, 'asked once more before it is called dead');
  for (const [p, why] of [['/gone', /^404$/], ['/polite', /its title is "页面不存在"/], ['/taken-down', /only leads to/], ['/circle', /circles/], ['/silent', /no answer/], ['/broken', /^500$/]]) assert.match((await look(p)).bad || '', why, p);
  const shut = createServer().listen(0, '127.0.0.1'); await once(shut, 'listening'); const port = shut.address().port; shut.close(); await once(shut, 'close');
  assert.match((await ask(`http://127.0.0.1:${port}/`, { wait: 400, pause: 5 })).bad, /ECONNREFUSED/);
});

test('weekly look: days as the page counts them, and what has to be read again', () => {
  const now = days(calls, accounts, at('2027-01-10T12:00:00Z')), find = (d, id) => d.dated.find((c) => c.id === id);
  assert.deepEqual([find(now, 'titan').open, find(now, 'titan').left], [true, 6]); assert.equal(find(now, 'lidice').left, 33); assert.deepEqual(now.old, []);
  const later = days(calls, accounts, at('2027-02-12T12:00:00Z'));
  assert.equal(find(later, 'titan').open, false); assert.deepEqual([find(later, 'lidice').open, find(later, 'lidice').left], [true, 0]); // its last day
  const stale = { ...structuredClone(calls.find((c) => c.sort === 'always')), checked: '2027-01-01' }, shut = { ...structuredClone(calls.find((c) => c.id === 'titan')), checked: '2027-01-01' };
  assert.deepEqual(days([stale], null, at('2027-01-31T12:00:00Z')).old, []); assert.deepEqual(days([shut, stale], null, at('2027-02-01T12:00:00Z')).old.map((c) => [c.id, c.age]), [[stale.id, 31]], 'a closed call is left in peace');
  assert.deepEqual(days([], { checked: '2026-11-01' }, at('2027-01-01T12:00:00Z')).old.map((c) => c.id), ['accounts']);
});

test('weekly look: every address a visitor can press is asked, and nothing else', () => {
  const open = addresses(calls, accounts, at('2027-01-10T12:00:00Z')), titan = calls.find((c) => c.id === 'titan');
  assert.ok(open.has(titan.url) && open.has(titan.after.url) && open.has(accounts.china[0].links[0].url)); for (const u of open.keys()) assert.match(u, /^https:/);
  for (const l of accounts.abroad.flatMap((p) => p.links)) for (const u of typeof l.url === 'string' ? [l.url] : [l.url.zh, l.url.en]) assert.ok(open.has(u), u);
  assert.ok(!addresses(calls, accounts, at('2027-01-20T12:00:00Z')).has(titan.url), 'the form of a closed call may go');
});
