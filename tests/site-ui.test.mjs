import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';
import { directoryBoard, header } from '../site/src/lib.mjs';

// Only the selectors and browser events used by these widgets; fetch never leaves the fixture.
class Element extends EventTarget {
  constructor(matches = {}, attrs = {}) { super(); this.matches = matches; this.attrs = attrs; }
  querySelectorAll(selector) { return this.matches[selector] || []; }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  getAttribute(name) { return this.attrs[name] ?? null; }
  setAttribute(name, value) { this.attrs[name] = value; }
  removeAttribute(name) { delete this.attrs[name]; }
  fire(event) { this.dispatchEvent(new Event(event)); }
}
function run(script, document, globals = {}) {
  const path = new URL('../site/public/assets/js/' + script + '.js', import.meta.url);
  runInNewContext(readFileSync(path, 'utf8'), { window: {}, document, ...globals });
}
function browserDoc(lang, matches) {
  return Object.assign(new Element(matches), { body: new Element({}, { 'data-lang': lang }) });
}

test('ratings serialize rapid choices, ignore a late initial read and restore the last saved choice on error', async () => {
  const avg = new Element(), n = new Element(), msg = new Element();
  const radios = ['1', '2', '3', '4', '5'].map((value) => Object.assign(new Element(), { value }));
  const stars = new Element({ input: radios });
  const strip = new Element({ '[data-rate-mine]': [new Element()], '[data-rate-msg]': [msg], '.stars': [stars],
    '[data-rate-avg]': [avg], '[data-rate-n]': [n] }, { 'data-rate': 'B-000001' });
  const document = browserDoc('en', { '[data-rate]': [strip] });
  const storage = new Map([['cl-device', 'a'.repeat(32)], ['cl-r:B-000001', 'outdated']]);
  const pending = [];
  run('rate', document, { localStorage: { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) },
    fetch: (url, options) => new Promise((finish) => pending.push({ options, finish })) });
  const finish = async (i, ok, body) => { pending[i].finish({ ok, json: async () => body }); await setImmediate(); };
  radios[1].fire('change'); radios[2].fire('change'); radios[4].fire('change');
  assert.equal(pending.length, 2); // one initial GET and the first POST
  assert.equal(JSON.parse(pending[1].options.body).stars, 2);
  await finish(1, true, { n: 5, sum: 10 });
  assert.equal(JSON.parse(pending[2].options.body).stars, 5);
  await finish(2, true, { n: 5, sum: 20 });
  await finish(0, true, { stats: { 'B-000001': [5, 15] } });
  assert.equal(avg.textContent, '8.0');
  assert.equal(storage.get('cl-r:B-000001'), '5');
  radios[0].fire('change');
  await finish(3, false, {});
  assert.deepEqual(radios.map((r) => r.checked), [false, false, false, false, true]);
  assert.equal(stars.getAttribute('aria-busy'), null);
  assert.match(msg.textContent, /Could not save/);
});

test('reference search retries a failed download on the next query and renders in either language', async () => {
  for (const lang of ['zh', 'en']) {
    const input = Object.assign(new Element(), { value: 'index' });
    const form = new Element({ input: [input] });
    const list = new Element(), status = new Element();
    const box = new Element({ '[data-ref-list]': [list], '[data-ref-count]': [status] });
    const document = browserDoc(lang, { '[data-ref-search]': [form], '[data-ref-results]': [box] });
    const local = { r: 'sample/index', i: 'R-000001', c: 'history', k: 'tool', s: 30, n: { en: 'A map.', zh: '地图。' }, t: [] };
    const entries = Array.from({ length: 88 }, (_, i) => ({ ...local, r: local.r + i }));
    let calls = 0;
    run('reference', document, { fetch: async () => { if (++calls === 1) throw Error('offline'); return { ok: true, json: async () => ({ entries }) }; } });
    input.fire('input');
    await setImmediate();
    assert.match(status.textContent, lang === 'zh' ? /没加载/ : /could not load/);
    form.fire('submit');
    await setImmediate();
    assert.equal(calls, 2);
    assert.equal(box.hidden, false);
    assert.equal(status.textContent, lang === 'zh' ? '共 88 条' : 'Matches: 88');
    assert.equal((list.innerHTML.match(/<li /g) || []).length, 88);
    assert.ok(list.innerHTML.includes(local.n[lang]));
    assert.ok(list.innerHTML.includes((lang === 'zh' ? 'href="/' : 'href="/en/') + 'reference/history#R-000001'));
    input.value = ''; input.fire('input');
    assert.equal(box.hidden, true);
  }
});

test('floor directory uses native modal controls and theme buttons expose their state in both languages', () => {
  for (const lang of ['en', 'zh']) {
    assert.match(directoryBoard(lang, 'books'), /<dialog[^>]+aria-labelledby="directory-h"/);
    assert.ok(header(lang, 'books').includes(lang === 'zh' ? 'aria-label="深色主题"' : 'aria-label="Dark theme"'));
    const root = new Element(), desktop = new Element(), mobile = new Element(), open = new Element(), close = new Element();
    const floor = new Element();
    let focused = false;
    floor.focus = () => { focused = true; };
    const dialog = Object.assign(new Element({ 'a[aria-current="page"]': [floor] }), {
      showModal() { this.open = true; }, close() { this.open = false; },
    });
    const document = browserDoc(lang, { '[data-toggle-theme]': [desktop, mobile], '[data-open-directory]': [open], '[data-close-directory]': [close] });
    document.documentElement = root; document.getElementById = () => dialog;
    class Noon extends Date { constructor() { super(2026, 10, 26, 12); } }
    run('chrome', document, { Date: Noon, window: { matchMedia: () => ({ matches: true }) }, navigator: { language: lang } });
    assert.equal(desktop.getAttribute('aria-pressed'), 'true');
    mobile.fire('click');
    assert.equal(root.getAttribute('data-theme'), 'light');
    assert.equal(desktop.getAttribute('aria-pressed'), 'false');
    open.fire('click'); assert.ok(dialog.open && focused);
    close.fire('click'); assert.equal(dialog.open, false);
  }
});

test('language links keep the current Open Stacks search and House Rules anchor', () => {
  for (const lang of ['zh', 'en']) {
    const prefix = lang === 'en' ? '/en' : '';
    const otherPrefix = lang === 'en' ? '' : '/en';
    const opener = (path, suffix) => {
      const location = new URL('https://example.test' + prefix + path + suffix);
      const link = Object.assign(new Element({}, { 'data-switch-lang': lang === 'zh' ? 'en' : 'zh' }), {
        href: location.origin + otherPrefix + path,
      });
      const document = browserDoc(lang, { '[data-switch-lang]': [link] });
      document.documentElement = new Element();
      document.getElementById = () => null;
      class Noon extends Date { constructor() { super(2026, 11, 14, 12); } }
      run('chrome', document, { Date: Noon, location, navigator: { language: lang }, URL, URLSearchParams });
      return { location, link };
    };

    const search = opener('/open-stacks/search', '?q=moon&shelf=poetry&extra=ignored');
    assert.equal(new URL(search.link.href).search, '?q=moon&shelf=poetry');
    search.location.search = '?q=%E6%B1%9F%E9%9B%AA&sort=title';
    search.link.fire('click');
    assert.equal(search.link.href, 'https://example.test' + otherPrefix + '/open-stacks/search?q=%E6%B1%9F%E9%9B%AA&sort=title');
    search.location.search = '';
    search.link.fire('pointerdown');
    assert.equal(new URL(search.link.href).search, '');

    const rules = opener('/rules', '#ledger');
    assert.equal(new URL(rules.link.href).hash, '#ledger');
    rules.location.hash = '#holds';
    rules.link.fire('contextmenu');
    assert.equal(rules.link.href, 'https://example.test' + otherPrefix + '/rules#holds');
  }
});

test('Open Stacks search keeps excerpt ranking for either arrival order and can retry a failed file', async () => {
  for (const catalogFirst of [true, false]) {
    const input = Object.assign(new Element(), { form: new Element(), value: '' });
    const document = browserDoc('en', { '[data-search-form] input[type="search"]': [input],
      '[data-search-page]': [new Element()], '.os-clearq': [new Element()] });
    const files = new Map(), scores = [];
    const filters = { q: 'inscription', setQuery: (q, values) => scores.push(values) };
    run('search', document, { window: { CLF: filters }, clearTimeout, fetch: (url) =>
      new Promise((finish) => { assert.ok(!files.has(url)); files.set(url, finish); }) });
    async function deliver(name, body) {
      const path = '/open-stacks/' + name + '.json';
      const finish = files.get(path); files.delete(path);
      finish({ ok: !!body, json: async () => body }); await setImmediate();
    }
    const core = { works: [{ i: 'work', t: 'Atlas', a: 'Cartographer', e: '', ez: '', g: [] }], plates: [] };
    const catalog = { entries: [], excerpts: { work: ['An inscription', '铭文'] } };
    if (catalogFirst) {
      await deliver('catalog', catalog); await deliver('index', core);
    } else {
      await deliver('index', null); input.form.fire('submit');
      await deliver('index', core); await deliver('catalog', null);
      input.form.fire('submit'); await deliver('catalog', catalog);
    }
    assert.equal(scores.at(-1).work, 5);
    await deliver('lines', null);
    input.form.fire('submit'); await deliver('lines', { work: 'An inscription in the first line' });
    assert.equal(scores.at(-1).work, 10);
    assert.equal(files.size, 0);
  }
});
