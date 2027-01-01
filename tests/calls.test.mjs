// 送出去 (catalog/calls): every file says what it must, the days and hours come out right wherever one reads, and what has closed moves by itself.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { checkCall, loadCalls, isOpen, closesText, byDay, GROUPS } from '../site/src/calls.mjs';
import { checkAccounts, loadAccounts } from '../site/src/accounts.mjs';

const root = new URL('..', import.meta.url).pathname, dir = join(root, 'catalog/calls');
const files = readdirSync(dir).filter((f) => f.endsWith('.json')), read = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const calls = files.map(read), dated = calls.filter((c) => c.sort === 'dated'), always = calls.filter((c) => c.sort === 'always'), accounts = loadAccounts(root);
const plates = new Set(readdirSync(join(root, 'catalog/plates')).map((f) => f.slice(0, 8)));

for (const f of files) test(`calls: ${f} has everything a call must have`, () => {
  const c = read(f);
  assert.deepEqual(checkCall(c, f.slice(0, -5)), []);
  if (c.plate) assert.ok(plates.has(c.plate), `${c.plate} hangs in the museum`);
});

test('calls: none is left out of the build, and the one that closes first comes first', () => {
  const list = loadCalls(root), days = list.filter((c) => c.closes).map((c) => Date.parse(c.closes));
  assert.equal(list.length, files.length);
  assert.deepEqual(days, [...days].sort((a, b) => a - b));
  const rows = list.filter((c) => c.sort === 'always').map((c) => Object.keys(GROUPS).indexOf(c.group)); // then the rows, group by group
  assert.deepEqual(rows, [...rows].sort((a, b) => a - b));
  assert.deepEqual(list.map((c) => c.sort), [...dated.map(() => 'dated'), ...always.map(() => 'always')]);
});

test('calls: a row that is always open names its group; it has a wish only where there is something to wait for', () => {
  const row = read('save-page.json'), wth = (o) => ({ ...structuredClone(row), ...o });
  assert.ok(checkCall(wth({ group: 'shop' }), 'save-page').some((x) => x.startsWith('group')));
  assert.ok(checkCall(wth({ note: { zh: '大陆打不开。' } }), 'save-page').some((x) => x.startsWith('note')));
  assert.deepEqual(checkCall(wth({ url: { zh: 'https://example.org/zh', en: 'https://example.org/en' } }), 'save-page'), []);
  assert.ok(checkCall(wth({ url: { zh: 'https://example.org/zh', en: 'http://example.org/en' } }), 'save-page').some((x) => x.startsWith('url')));
  for (const c of always) { assert.ok(c.note, `${c.id}: what would cost a wasted trip is said`); if (['keep', 'will'].includes(c.group)) assert.equal(c.wish, undefined, `${c.id}: an errand at a counter`); }
  for (const c of dated) assert.ok(c.wish && c.wish_line && c.note, c.id);
});

test('calls: where the host gives a day and no hour, no hour is made up', () => {
  const c = read('lidice.json'), wth = (o) => ({ ...structuredClone(c), ...o });
  assert.equal(closesText(c, 'zh'), '2 月 12 日'); assert.equal(byDay(c, 'zh'), '2 月 12 日前寄到捷克'); assert.equal(byDay(c, 'en', true), 'In Czechia by 12 February 2027');
  assert.equal(byDay(read('library-stories.json'), 'zh', true), '2027 年 2 月 14 日截止'); assert.equal(byDay(read('star-haiku.json'), 'en'), 'Closes 31 May');
  assert.ok(checkCall(wth({ closes: '2027-02-12T17:00:00+01:00' }), 'lidice').some((x) => x.startsWith('closes')), 'the end of that day, nothing else');
  assert.ok(checkCall(wth({ until: { zh: '寄到捷克', en: 'In Czechia' } }), 'lidice').some((x) => x.startsWith('until')));
  const p = structuredClone(c.page); p.steps[3].zh[1] = '寄到 `Lidice Gallery, Tokajická 152, 273 54 Lidice, Czech Republic`。'; assert.ok(checkCall(wth({ page: p }), 'lidice').some((x) => x.startsWith('page')), 'a stop would stand on a line alone');
});

test('calls: a missing field, a date that is no moment and an address that is not https are all refused', () => {
  const good = read('titan.json'), without = (k) => { const c = structuredClone(good); delete c[k]; return c; }, wth = (o) => ({ ...structuredClone(good), ...o });
  for (const k of ['title', 'line', 'host', 'url', 'sources', 'closes', 'zone', 'arrives', 'wish', 'sort', 'checked', 'plate', 'page']) assert.ok(checkCall(without(k), 'titan').some((x) => x.startsWith(k)), `${k} is missed`);
  for (const closes of ['2027-01-15', '2027-01-15 23:59', '2027-01-15T23:59:00', '15 January 2027', '2027-02-30T23:59:00-05:00', '2027-01-15T24:30:00-05:00', '2027-01-15T23:59 EST', '']) assert.ok(checkCall(wth({ closes }), 'titan').some((x) => x.startsWith('closes')), closes);
  for (const closes of ['2027-01-15T23:59:00-05:00', '2027-01-16T04:59:00Z', '2027-01-16T12:59+08:00']) assert.deepEqual(checkCall(wth({ closes }), 'titan'), []);
  for (const url of ['http://go.nasa.gov/dragonfly-names', 'go.nasa.gov/dragonfly-names', 'javascript:alert(1)', '']) {
    assert.ok(checkCall(wth({ url }), 'titan').some((x) => x.startsWith('url')), url);
    assert.ok(checkCall(wth({ sources: [{ url, zh: '官网', en: 'site' }] }), 'titan').some((x) => x.startsWith('sources')), url);
  }
  assert.ok(checkCall(wth({ title: { zh: '把名字送去土卫六！', en: 'Send it' } }), 'titan').some((x) => x.startsWith('words')), 'no exclamation marks');
  assert.ok(checkCall(good, 'another').some((x) => x.startsWith('id')), 'the file name is the id');
  assert.ok(checkCall(wth({ sort: 'always' }), 'titan').some((x) => x.startsWith('closes')), 'what is always open has no last day');
});

test('calls: without a script the page says Beijing time in Chinese and the host’s own time in English', () => {
  const c = { closes: '2027-01-15T23:59:00-05:00', zone: { zh: '美东时间', en: 'US Eastern' }, sort: 'dated' };
  assert.equal(closesText(c, 'zh'), '北京时间 1 月 16 日 12:59');
  assert.equal(closesText(c, 'en', true), '23:59 US Eastern, 15 January 2027');
  assert.equal(isOpen(c, Date.parse('2027-01-16T04:58:59Z')), true);
  assert.equal(isOpen(c, Date.parse('2027-01-16T04:59:00Z')), false);
});

/* ---------- the script, at a given moment in a given place ---------- */
class El {
  constructor(attrs = {}, kids = []) { this.attrs = attrs; this.kids = kids; this.textContent = ''; this.hidden = !!attrs.hidden; this.on = {}; this.classes = new Set((attrs.class || '').split(' ')); this.classList = { toggle: (c, v) => { if (v) this.classes.add(c); else this.classes.delete(c); } }; for (const k of kids) k.parent = this; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  hasAttribute(k) { return k in this.attrs; }
  addEventListener(t, f) { this.on[t] = f; }
  is(s) { const m = /^(\w+)?(?:\[([\w-]+)\])?$/.exec(s); return !!m && (!m[1] || this.attrs.tag === m[1]) && (!m[2] || m[2] in this.attrs); }
  querySelectorAll(s) { return this.kids.flatMap((k) => [...(k.is(s) ? [k] : []), ...k.querySelectorAll(s)]); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  contains(e) { return e === this || this.kids.some((k) => k.contains(e)); }
  insertBefore(e, at) { const from = e.parent; from.kids.splice(from.kids.indexOf(e), 1); const i = at ? this.kids.indexOf(at) : -1; this.kids.splice(i < 0 ? this.kids.length : i, 0, e); e.parent = this; }
}
const SAY = (lang) => readFileSync(join(root, 'site/src/calls.mjs'), 'utf8').match(/const SAY = \{[\s\S]*?\n\};/)[0].replace('const SAY =', 'SAY =') + `;JSON.stringify(Object.fromEntries(Object.entries(SAY).map(([k, v]) => [k, v[${lang === 'zh' ? 1 : 0}]])))`;
function open({ now, tz, lang = 'zh', closes = ['2027-01-16T04:59:00Z'], day = null, theirs = -300 }) {
  const was = process.env.TZ; process.env.TZ = tz;
  try {
    const only = day ? { 'data-day': day } : {}, item = (iso, id) => new El({ tag: 'article', 'data-closes': iso, id, ...only }, [new El({ 'data-left': '' }), new El({ 'data-when': '' }), new El({ 'data-theirs': theirs, hidden: true })]);
    const strip = new El({ 'data-so-strip': '' }, [...closes.map((iso) => new El({ tag: 'a', 'data-closes': iso }, [new El({ 'data-left': '' })])), new El({ tag: 'a', 'data-plain': '', hidden: true })]);
    const live = new El({ 'data-so-live': '' }, closes.map((iso, i) => item(iso, 'c' + i))), past = new El({ 'data-so-past': '', hidden: true });
    const wish = new El({ tag: 'a', 'data-wish': '我的名字 2034 年到土卫六', 'data-wish-line': 'NASA Dragonfly，2028 年出发，2034 年到' });
    const say = Object.assign(new El({ 'data-so': '' }), { textContent: runInNewContext(SAY(lang), {}) }), page = new El({}, [say, strip, live, past, wish]), kept = new Map();
    page.body = new El({ 'data-lang': lang });
    class At extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } }
    runInNewContext(readFileSync(join(root, 'site/public/assets/js/calls.js'), 'utf8'), { document: page, Date: At, sessionStorage: { setItem: (k, v) => kept.set(k, v) }, fetch: () => { throw new Error('this page asks for nothing'); } });
    wish.on.click();
    const clean = (s) => s.replace(/\u00a0/g, ' ');
    return { theirs: ![...live.kids, ...past.kids][0].kids[2].hidden, left: [...live.kids, ...past.kids].map((a) => clean(a.kids[0].textContent)), when: clean([...live.kids, ...past.kids][0].kids[1].textContent), live, past, shown: strip.kids.filter((a) => !a.hidden).map((a) => ('data-plain' in a.attrs ? 'plain' : a.attrs['data-closes'])), kept };
  } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
}

test('calls: days are counted on the reader’s calendar and the hour is the reader’s own', () => {
  const at = '2027-01-01T04:00:00Z';
  for (const [tz, when] of [['Asia/Shanghai', '北京时间 1 月 16 日 12:59'], ['Asia/Hong_Kong', '北京时间 1 月 16 日 12:59'], ['Australia/Sydney', '你那里 1 月 16 日 15:59'], ['Europe/London', '你那里 1 月 16 日 04:59']]) {
    const p = open({ now: at, tz }); assert.equal(p.when, when); assert.equal(p.left[0], '还剩 15 天', tz);
  }
  assert.equal(open({ now: '2027-01-02T12:00:00Z', tz: 'America/New_York' }).when, '你那里 1 月 15 日 23:59');
  assert.equal(open({ now: '2027-01-02T12:00:00Z', tz: 'America/New_York', lang: 'en' }).when, '23:59 your time, 15 January');
  assert.equal(open({ now: at, tz: 'America/New_York', lang: 'en' }).when, '23:59 your time, 15 January 2027'); // it is still 2026 there, so the year is said
});

test('calls: the host’s own hour stands under the reader’s where the two clocks differ', () => {
  const at = '2027-01-02T12:00:00Z';
  assert.equal(open({ now: at, tz: 'Asia/Shanghai' }).theirs, true); assert.equal(open({ now: at, tz: 'America/New_York' }).theirs, false);
  assert.equal(open({ now: at, tz: 'Asia/Shanghai', theirs: 480 }).theirs, false); assert.equal(open({ now: at, tz: 'Australia/Sydney', theirs: 480 }).theirs, true);
});

test('calls: a day without an hour is the host’s day for everybody, until it is over there', () => {
  const say = (now, tz) => open({ now, tz, closes: ['2027-02-12T22:59:59Z'], day: '2027-02-12' }).left[0];
  assert.equal(say('2027-01-01T04:00:00Z', 'Asia/Shanghai'), '还剩 42 天'); assert.equal(say('2027-02-11T02:00:00Z', 'Asia/Shanghai'), '明天截止');
  assert.equal(say('2027-02-12T22:00:00Z', 'Asia/Shanghai'), '今天截止'); // already the 13th in Shanghai, still the 12th in Lidice
  assert.equal(say('2027-02-12T23:00:00Z', 'Asia/Shanghai'), '2 月 12 日截止了'); assert.equal(say('2027-02-12T23:00:00Z', 'America/New_York'), '2 月 12 日截止了');
});

test('calls: tomorrow, today, and the minute it closes', () => {
  const say = (now) => open({ now, tz: 'Asia/Shanghai' }).left[0];
  assert.equal(say('2027-01-14T01:00:00Z'), '还剩 2 天');
  assert.equal(say('2027-01-15T01:00:00Z'), '明天截止');
  assert.equal(say('2027-01-15T16:01:00Z'), '今天截止');
  assert.equal(say('2027-01-16T04:58:00Z'), '今天截止');
  assert.equal(say('2027-01-16T04:59:00Z'), '1 月 16 日截止了');
});

test('calls: what has closed goes down to the closed ones; the front page moves on to the next, and then to the plain way in', () => {
  const closes = ['2027-01-16T04:59:00Z', '2027-03-01T08:00:00Z'], tz = 'Asia/Shanghai';
  const a = open({ now: '2027-01-10T00:00:00Z', tz, closes });
  assert.deepEqual([a.live.kids.length, a.past.hidden, a.shown], [2, true, [closes[0]]]);
  const b = open({ now: '2027-02-01T00:00:00Z', tz, closes });
  assert.deepEqual([b.live.kids.length, b.past.kids.length, b.past.hidden, b.live.hidden, b.shown], [1, 1, false, false, [closes[1]]]);
  const c = open({ now: '2027-04-01T00:00:00Z', tz, closes });
  assert.deepEqual([c.live.hidden, c.past.kids.map((x) => x.attrs.id), c.shown], [true, ['c1', 'c0'], ['plain']]); // the latest first
});

test('calls: the wish and the line under it are carried to /new, which reads both and fits them', () => {
  const { kept } = open({ now: '2027-01-02T00:00:00Z', tz: 'Asia/Shanghai' });
  assert.deepEqual([...kept], [['cl-wish', '我的名字 2034 年到土卫六'], ['cl-wish-line', '我的名字 2034 年到土卫六\nNASA Dragonfly，2028 年出发，2034 年到']]); // together with its wish
  const js = readFileSync(join(root, 'site/public/assets/js/core.js'), 'utf8');
  for (const k of kept.keys()) assert.ok(js.includes(`getItem('${k}')`) && js.includes(`removeItem('${k}')`), `${k} is read once and put away`);
});

/* ---------- the pages as built ---------- */
const dist = join(root, 'site/dist'), built = { skip: !existsSync(join(dist, 'send-out.html')) }, page = (p) => readFileSync(join(dist, p), 'utf8');
test('calls: both languages, two doors on every call, and nothing that claims to be the host', built, () => {
  for (const [lang, pre] of [['zh', ''], ['en', 'en/']]) {
    const list = page(pre + 'send-out.html'), base = lang === 'zh' ? '' : '/en';
    for (const c of calls) { const own = c.sort === 'dated' ? page(`${pre}send-out/${c.id}.html`) : list, url = typeof c.url === 'string' ? c.url : c.url[lang];
      for (const h of new Set([list, own])) {
        assert.ok(h.includes(`href="${url}" target="_blank" rel="noopener"`), `${c.id}: the official page opens beside this one`);
        if (c.wish) assert.ok(h.includes(`href="${base}/new?kind=wish" data-wish="${c.wish[lang]}"`), `${c.id}: back to a wish`);
      }
      if (c.sort === 'dated') { const img = /og:image" content="https:\/\/coldlibrary\.com([^"]+)"/.exec(own)[1]; assert.ok(existsSync(join(dist, img)), img); }
    }
    assert.ok(list.includes(`href="${base}/new"`) && page(pre + 'new.html').includes(`href="${base}/send-out"`), 'the two rooms lead to each other');
    assert.ok(page(pre + 'contents.html').includes(`href="${base}/send-out"`));
    assert.ok(list.includes(lang === 'zh' ? '馆里的文件不是法律遗嘱' : 'not a legal will')); assert.ok(list.includes(`href="${base}/send-out/accounts"`));
    for (const h of [list, page(pre + 'send-out/accounts.html'), ...dated.map((c) => page(`${pre}send-out/${c.id}.html`))]) assert.doesNotMatch(h.replace(/<script[\s\S]*?<\/script>|<!doctype[^>]*>/gi, ''), /[!！]|官方合作|授权|合作伙伴|in partnership|endorsed/i);
  }
  const home = page('index.html'), map = page('sitemap.xml'), llms = page('llms.txt');
  assert.match(home, /data-so-strip/);
  for (const s of ['send-out', 'send-out/accounts', ...dated.map((c) => 'send-out/' + c.id)]) { assert.ok(map.includes(`/${s}</loc>`) && map.includes(`/en/${s}</loc>`), s); assert.ok(llms.includes(`coldlibrary.com/${s})`), s); }
});

/* ---------- accounts, afterwards ---------- */
test('accounts: everything stands on the companies’ own pages, and a page that is silent is said to be', () => {
  const d = JSON.parse(readFileSync(join(root, 'catalog/accounts.json'), 'utf8'));
  assert.deepEqual(checkAccounts(d), []); assert.ok(accounts); assert.ok(plates.has(d.plate));
  assert.deepEqual(d.china.map((p) => p.name), ['微信', 'QQ', '支付宝', '微博', 'B 站']); assert.deepEqual(d.abroad.map((p) => p.id), ['apple', 'google', 'facebook']);
  for (const p of d.china) assert.deepEqual(p.facts.map((x) => x[0]), ['账号', '钱', '现在', '去哪办'], p.name); // the same four questions for each
  const bad = structuredClone(d); bad.china[0].links = []; bad.abroad[0].facts.en = []; assert.equal(checkAccounts(bad).length, 2);
  const away = structuredClone(d); away.abroad[1].links[0].url = 'http://myaccount.google.com/inactive'; assert.equal(checkAccounts(away).length, 1);
});
test('accounts: the Chinese page has all eight, the English one three and a word on the five', built, () => {
  const d = accounts, zh = page('send-out/accounts.html'), en = page('en/send-out/accounts.html');
  for (const p of [...d.china, ...d.abroad]) { assert.ok(zh.includes(`<section id="${p.id}">`) && zh.includes(`href="#${p.id}"`), p.id); for (const l of p.links) assert.ok(zh.includes(`href="${(typeof l.url === 'string' ? l.url : l.url.zh).replace(/&/g, '&amp;')}" target="_blank" rel="noopener"`), l.zh); }
  for (const p of d.abroad) assert.ok(en.includes(`<section id="${p.id}">`), p.id);
  for (const p of d.china) assert.ok(!en.includes(`<section id="${p.id}">`), p.id);
  assert.match(en, /id="china"/); assert.match(en, /href="\/send-out\/accounts" hreflang="zh-CN"/);
});
