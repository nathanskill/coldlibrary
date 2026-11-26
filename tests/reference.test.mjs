import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { apply, checkNote, decide, fetchMeta, judge, refresh, score } from '../tools/reference/collect.mjs';
import { writeWeeklyReport } from '../tools/reference/weekly-report.mjs';

const rules = { block: { re: 'off-topic', repos: ['sample/blocked'] } };
const hint = { via: ['list:sample/index'], cats: { history: 1 } };
const note = { en: 'A catalogue of inscriptions.', zh: '一份铭文目录。' };
const sample = (repo, changes = {}) => ({
  repo, desc: 'An inscription index', pushed: new Date().toISOString().slice(0, 10),
  stars: 99, size_kb: 100, license: { spdx: 'MIT' }, homepage: '', ...changes,
});
function fixture() {
  const cat = mkdtempSync(join(tmpdir(), 'coldlib-reference-'));
  const cache = join(cat, 'cache');
  mkdirSync(cache);
  const put = (file, value) => writeFileSync(join(cat, file), JSON.stringify(value));
  const get = (file) => JSON.parse(readFileSync(join(cat, file), 'utf8'));
  put('sources.json', rules);
  put('repos.json', { entries: [] });
  put('_rejected.json', { entries: [] });
  return { cat, cache, put, get };
}

test('bilingual notes enforce 40 weighted characters and 20 words, including punctuation', () => {
  const words = Array(20).fill('one').join(' ');
  const zh = '文'.repeat(39);
  assert.deepEqual(checkNote({ en: words, zh: zh + 'Az' }), []);
  assert.deepEqual(checkNote({ en: words, zh: '文'.repeat(40) }), []);
  for (const over of [zh + 'Abc', zh + '1.', '文'.repeat(41)]) {
    assert.ok(checkNote({ en: words, zh: over }).includes('note.zh is over 40 characters'));
  }
  assert.ok(checkNote({ en: words + ' extra', zh }).includes('note.en is over 20 words'));
  for (const mark of ['!', '！']) {
    for (const lang of ['en', 'zh']) assert.ok(checkNote({ ...note, [lang]: 'A' + mark }).includes('no exclamation marks'));
  }
  for (const missing of [null, { ...note, en: [] }, { ...note, zh: '  ' }]) assert.ok(checkNote(missing).length);
});

test('preselection works without topics and honours both sides of the two-year and star thresholds', () => {
  const now = new Date('2026-11-26T00:00:00Z');
  const review = (changes) => judge(sample('sample/index', { pushed: '2026-11-01', ...changes }), hint, rules, now);
  assert.ok(review({ topics: null, stars: 15 }).in);
  assert.ok(review({ pushed: '2024-11-26' }).in);
  assert.equal(review({ pushed: '2026-11-25', committed: '2024-11-25' }).out, 'not maintained in two years');
  assert.equal(review({ stars: 14 }).out, 'fewer than 15 stars');
  assert.equal(review({ fork: true }).out, 'fork or mirror');
  assert.equal(review({ topics: ['off-topic'] }).out, 'blocked word: off-topic');
  assert.equal(review({ repo: 'Sample/Blocked' }).out, 'blocked by name');
});

test('only a repository-level NOT_FOUND marks a shelf entry missing', async () => {
  const repos = ['sample/gone'];
  const absent = { data: { r0: null }, errors: [{ type: 'NOT_FOUND', path: ['r0'] }] };
  assert.equal((await fetchMeta(repos, async () => absent))[repos[0]].missing, true);
  for (const reply of [{}, { data: {} }, { data: { r0: null } },
    { data: { r0: null }, errors: [{ type: 'FORBIDDEN', path: ['r0'] }] },
    { data: { r0: null }, errors: [{ type: 'NOT_FOUND', path: ['r0', 'owner'] }] }]) {
    await assert.rejects(fetchMeta(repos, async () => reply));
  }
  await assert.rejects(fetchMeta(repos, async () => { throw Error('offline'); }), /offline/);
});

test('refresh restores a returned repo and retains a previously unstated licence for review', () => {
  const { cat, cache, put, get } = fixture();
  const repo = 'sample/index';
  put('repos.json', { entries: [{ id: 'R-000007', repo, note, license: null }] });
  put('cache/meta.json', { [repo]: { missing: true } });
  refresh(cat, cache);
  assert.equal(get('repos.json').entries[0].status, 'gone');
  put('cache/meta.json', { [repo]: sample(repo) });
  refresh(cat, cache);
  refresh(cat, cache);
  const [entry] = get('repos.json').entries;
  assert.equal(entry.status, undefined);
  assert.equal(entry.license_was, null);
  assert.equal(entry.license, 'MIT');
  assert.deepEqual(entry.note, note);
});

test('score preserves queued work, apply routes decisions once and can resume a partial write', () => {
  const { cat, cache, put, get } = fixture();
  const repos = ['sample/accept', 'sample/reject', 'sample/wait'];
  const harvest = (list) => put('cache/harvest.json', { repos: list.map((repo) => ({ repo, ...hint })) });
  put('cache/meta.json', Object.fromEntries(repos.map((repo) => [repo, sample(repo)])));
  harvest(repos);
  score(cat, cache);
  const file = 'review.json';
  put(file, [{ repo: repos[0].toUpperCase(), decision: 'accept', cat: 'literature', kind: 'text', note },
    { repo: repos[1], decision: 'reject', reason: 'outside the collection' }]);
  decide([join(cat, file)], cat);
  harvest([repos[0]]);
  score(cat, cache);
  const pending = get('_queue.json');
  assert.equal(pending.entries.length, 3);
  apply(cat, cache);
  const shelf = get('repos.json'), rejected = get('_rejected.json');
  assert.deepEqual(shelf.entries.map((e) => [e.id, e.repo, e.cat, e.kind, e.note]),
    [['R-000001', repos[0], 'literature', 'text', note]]);
  assert.deepEqual(rejected.entries.map((e) => [e.repo, e.reason]), [[repos[1], 'outside the collection']]);
  assert.deepEqual(get('_queue.json').entries.map((e) => e.repo), [repos[2]]);
  // The shelf reached disk before a previous apply was interrupted.
  put('_queue.json', pending);
  put('_rejected.json', { entries: [] });
  apply(cat, cache);
  assert.deepEqual(get('repos.json'), shelf);
  assert.deepEqual(get('_rejected.json'), rejected);
  put('_queue.json', pending);
  apply(cat, cache);
  assert.deepEqual(get('_rejected.json'), rejected);
  assert.deepEqual(get('_queue.json').entries.map((e) => e.repo), [repos[2]]);
});

test('invalid edits through decide or the hand-editable queue leave all decisions in place', () => {
  const { cat, cache, put, get } = fixture();
  const rows = ['sample/a', 'sample/b'].map((repo) => ({ repo, cat: 'music', kind: 'list', decision: null }));
  put('_queue.json', { entries: rows });
  put('review.json', [{ repo: rows[0].repo, decision: 'reject' }, { repo: rows[1].repo, decision: 'accept' }]);
  assert.throws(() => decide([join(cat, 'review.json')], cat), /both needed/);
  assert.deepEqual(get('_queue.json').entries, rows);
  const edited = rows.map((e) => ({ ...e, decision: 'accept', note: { ...note, en: 'Invalid!' } }));
  put('_queue.json', { entries: edited });
  assert.throws(() => apply(cat, cache), /exclamation/);
  assert.deepEqual(get('repos.json').entries, []);
  assert.deepEqual(get('_queue.json').entries, edited);
});

test('queue score combines capped logarithmic stars, recency, licence, independent sources and seed bonus', () => {
  const now = new Date('2026-11-26T00:00:00Z');
  const review = (changes = {}, h = hint) => judge(sample('sample/index', { pushed: '2026-11-20', ...changes }), h, rules, now);
  // 99 stars = 20, recent update = 20, MIT = 15, one source = 6.
  assert.equal(review().score, 61);
  assert.equal(review({ pushed: '2026-03-26' }).score, 56);
  assert.equal(review({ pushed: '2025-04-26' }).score, 51);
  assert.equal(review({ license: null }).score, 46);
  assert.equal(review({ license: { spdx: 'GPL-3.0' } }).score, 58);
  assert.equal(review({ license: { spdx: 'CC-BY-NC-4.0' } }).score, 52);
  assert.equal(review({ license: { spdx: 'OTHER' } }).score, 51);
  const h = { cats: { history: 1, faith: 3 }, via: ['seed', 'list:a', 'topic:b', 'search:c'] };
  const seeded = review({ stars: 999999, license: { spdx: 'CC0-1.0' } }, h);
  assert.deepEqual([seeded.score, seeded.cat, seeded.rights], [103, 'faith', 'public-domain']);
  const settled = review({ stars: 999, desc: 'Inscription dataset', committed: '2017-01-01' });
  assert.deepEqual([settled.score, settled.settled, settled.fresh, settled.kind], [57, true, false, 'dataset']);
});

test('queue is sorted by review score, existing catalogue numbers stay fixed, remaining order survives apply', () => {
  const { cat, cache, put, get } = fixture();
  const repos = ['sample/low', 'sample/high', 'sample/mid'];
  put('repos.json', { entries: [{ repo: 'sample/older', id: 'R-000042' }] });
  put('cache/harvest.json', { repos: repos.map((repo) => ({ repo, ...hint })) });
  put('cache/meta.json', Object.fromEntries(repos.map((repo, i) => [repo, sample(repo, { stars: [15, 8000, 100][i] })])));
  score(cat, cache);
  const queue = get('_queue.json');
  assert.deepEqual(queue.entries.map((e) => e.repo), [repos[1], repos[2], repos[0]]);
  Object.assign(queue.entries[1], { decision: 'accept', note });
  put('_queue.json', queue);
  apply(cat, cache);
  assert.deepEqual(get('repos.json').entries.map((e) => e.id), ['R-000042', 'R-000043']);
  assert.deepEqual(get('_queue.json').entries.map((e) => e.repo), [repos[1], repos[0]]);
});

test('weekly report counts unique new arrivals even after review, on rerun and across a UTC week boundary', () => {
  const { cat, cache, put, get } = fixture();
  const [old, a, b] = ['sample/old', 'sample/a', 'sample/b'];
  put('_queue.json', { made: '2026-11-20', entries: [{ repo: old }] });
  put('repos.json', { checked: '2026-11-20', entries: [
    { id: 'R-000008', repo: 'sample/gone', status: 'gone', license: 'MIT' },
    { id: 'R-000009', repo: 'sample/new-licence', license_was: null, license: 'MIT' },
    { id: 'R-000010', repo: 'sample/no-licence', license_was: 'ISC', license: null },
  ] });
  const report = (day) => { writeWeeklyReport(cat, day); return readFileSync(join(cat, '_weekly.md'), 'utf8'); };
  assert.match(report('2026-11-26'), /尚无本周采集记录/);
  put('cache/meta.json', Object.fromEntries([old, a, b].map((repo) => [repo, sample(repo)])));
  const harvest = (list) => put('cache/harvest.json', { repos: list.map((repo) => ({ repo, ...hint })) });
  harvest([old, a]);
  score(cat, cache, '2026-11-26');
  const q = get('_queue.json');
  Object.assign(q.entries.find((e) => e.repo === a), { decision: 'reject', reason: 'already reviewed' });
  put('_queue.json', q);
  apply(cat, cache);
  harvest([old, a, b]);
  score(cat, cache, '2026-11-29');
  score(cat, cache, '2026-11-29');
  const sunday = report('2026-11-29');
  assert.match(sunday, /2026-11-23.*新进队列：2 个仓库/);
  assert.match(sunday, /找不到的仓库（1）[\s\S]*sample\/gone/);
  assert.match(sunday, /许可证变更（2）[\s\S]*未声明 → `MIT`[\s\S]*`ISC` → 未声明/);
  score(cat, cache, '2026-11-30');
  assert.match(report('2026-11-30'), /2026-11-30.*新进队列：0 个仓库/);
});

test('online command without credentials stops before collection with an actionable message', () => {
  const path = fileURLToPath(new URL('../tools/reference/collect.mjs', import.meta.url));
  // The process receives neither inherited credentials nor a gh executable.
  const { status, stdout, stderr } = spawnSync(process.execPath, [path, 'weekly'], {
    env: { PATH: '', TMPDIR: tmpdir() }, encoding: 'utf8',
  });
  assert.equal(status, 1);
  assert.equal(stdout, '');
  assert.match(stderr, /GITHUB_TOKEN.*gh auth token/);
  assert.doesNotMatch(stderr, /\n\s+at /);
});

test('weekly CLI runs from harvest to Markdown with a local GitHub response and an isolated catalogue', () => {
  const root = mkdtempSync(join(tmpdir(), 'coldlib-weekly-'));
  const tools = join(root, 'tools/reference'), cat = join(root, 'catalog/reference');
  mkdirSync(tools, { recursive: true });
  mkdirSync(cat, { recursive: true });
  for (const name of ['collect.mjs', 'weekly-report.mjs']) {
    copyFileSync(new URL('../tools/reference/' + name, import.meta.url), join(tools, name));
  }
  const source = { ...rules, lists: [], seeds: [{ repo: 'sample/inscriptions', cat: 'history' }], topics: [], queries: [] };
  writeFileSync(join(cat, 'sources.json'), JSON.stringify(source));
  writeFileSync(join(cat, 'repos.json'), JSON.stringify({ entries: [] }));
  const repository = { nameWithOwner: 'sample/inscriptions', description: 'An index', owner: {},
    stargazerCount: 30, pushedAt: '2026-11-01', diskUsage: 100, licenseInfo: { spdxId: 'MIT' } };
  const stub = join(root, 'local-fetch.mjs');
  writeFileSync(stub, `globalThis.fetch = async (url, options) => {
    if (new URL(url).pathname !== '/graphql' || options.method !== 'POST') throw Error('Unexpected collection request');
    return Response.json({ data: { r0: ${JSON.stringify(repository)} } });
  };`);
  const run = spawnSync(process.execPath, ['--import', stub, join(tools, 'collect.mjs'), 'weekly'], {
    env: { PATH: '', GITHUB_TOKEN: 'offline-fixture' }, encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  const queue = JSON.parse(readFileSync(join(cat, '_queue.json'), 'utf8'));
  assert.equal(queue.entries[0].repo, repository.nameWithOwner);
  assert.deepEqual(queue.entries[0].topics, []);
  assert.match(readFileSync(join(cat, '_weekly.md'), 'utf8'), /本周新进队列：1 个仓库/);
});
