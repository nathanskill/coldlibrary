// The exhibition of the month (catalog/forever/months.json): every work hangs in the museum, the poem is on the shelves, both languages are there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const months = JSON.parse(readFileSync(join(root, 'catalog/forever/months.json'), 'utf8')).months;
const plates = new Set(readdirSync(join(root, 'catalog/plates')).map((f) => f.slice(0, 8)));
const stacks = readdirSync(join(root, 'catalog/stacks'), { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(root, 'catalog/stacks', d.name)).map((w) => [w.slice(0, 8), join(root, 'catalog/stacks', d.name, w)]));
const works = new Map(stacks);

test('months: ids in order, one a month', () => {
  const ids = months.map((m) => m.id);
  assert.ok(ids.every((x) => /^\d{4}-(0[1-9]|1[0-2])$/.test(x)), 'id is YYYY-MM');
  assert.deepEqual([...ids].sort(), ids, 'oldest first');
  assert.equal(new Set(ids).size, ids.length, 'no month twice');
});

for (const m of months) {
  test(`months ${m.id}: works, cover and poem exist`, () => {
    assert.ok(m.works.length >= 6, 'at least six works');
    assert.equal(new Set(m.works).size, m.works.length, 'no work twice');
    for (const id of [...m.works, m.cover]) assert.ok(plates.has(id), `${id} is in catalog/plates`);
    if (m.poem) {
      const dir = works.get(m.poem.work);
      assert.ok(dir, `${m.poem.work} is in the Open Stacks`);
      assert.ok(existsSync(join(dir, 'text.zh-Hans.md')) && existsSync(join(dir, 'translation.en.md')), 'poem has zh and en text');
      assert.ok(m.poem.after >= 1 && m.poem.after < m.works.length, 'poem hangs between works');
    }
  });
  test(`months ${m.id}: both languages, short words`, () => {
    for (const k of ['title', 'line', 'go']) assert.ok(m[k].en && m[k].zh, `${k} has en and zh`);
    assert.equal(m.close.en.length, m.close.zh.length);
    assert.ok(m.line.zh.length <= 20, 'one short line');
    assert.ok(!/AI|生成|人工智能/.test(JSON.stringify(m)), 'nothing says a picture was generated');
  });
}

test('months: the built page and the front-page band exist', { skip: !existsSync(join(root, 'site/dist/index.html')) }, () => {
  const home = readFileSync(join(root, 'site/dist/index.html'), 'utf8');
  assert.match(home, /class="mo-band" href="\/exhibition\/\d{4}-\d{2}"/);
  for (const m of months) for (const p of [`site/dist/exhibition/${m.id}.html`, `site/dist/en/exhibition/${m.id}.html`]) {
    const h = readFileSync(join(root, p), 'utf8');
    assert.equal((h.match(/class="mo-w/g) || []).length, m.works.length, `${p} hangs every work`);
  }
});
