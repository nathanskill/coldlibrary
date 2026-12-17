import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { eternalRoomPage } from '../site/src/eternal-room.mjs';

const source = readFileSync(new URL('../site/public/assets/js/eternal-room.js', import.meta.url), 'utf8');

class El {
  constructor(name) { this.name = name; this.on = {}; this.attrs = {}; this.hidden = true; this.textContent = ''; }
  addEventListener(t, f) { this.on[t] = f; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  setAttribute(k, v) { this.attrs[k] = v; }
  focus() {} select() {} reportValidity() {} reset() {} remove() {}
  click() { if (this.on.click) this.on.click({ preventDefault() {} }); }
}
// The page at a given moment and address. Any attempt to reach the network is a test failure.
function open({ now, hash = '', lang = 'zh' }) {
  const els = new Map(), el = (s) => { if (!els.has(s)) els.set(s, new El(s)); return els.get(s); };
  const panels = ['write', 'ice', 'due', 'open', 'bad', 'care'].map((n) => { const p = el(`panel:${n}`); p.attrs['data-cr'] = n; return p; });
  const form = panels[0]; form.elements = { wish: new El('wish'), snag: new El('snag'), months: { value: '3' } };
  const body = new El('body'); body.attrs['data-lang'] = lang; body.appendChild = () => {};
  const location = { origin: 'https://coldlibrary.com', pathname: '/eternal-room', hash };
  const blobs = [];
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } }
  const never = () => { throw new Error('the eternal room must not use the network'); };
  runInNewContext(source, {
    document: { body, querySelector: (s) => (s === 'form[data-cr]' ? form : el(s)), querySelectorAll: (s) => (s === '[data-cr]' ? panels : s === '[data-cr-copy]' ? [el(s)] : []), createElement: (n) => new El(n) },
    window: { addEventListener() {}, scrollTo() {} }, location, history: { replaceState: (a, b, u) => { location.hash = u.slice(u.indexOf('#')); } },
    navigator: {}, Date: FakeDate, TextEncoder, TextDecoder, btoa, atob, crypto: webcrypto, setTimeout: () => 0,
    Blob: class { constructor(parts) { blobs.push(parts.join('')); } }, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    fetch: never, XMLHttpRequest: never, WebSocket: never, localStorage: new Proxy({}, { get: never, set: never }),
  });
  const write = (wish, snag = '懒', months = '3') => { Object.assign(form.elements.wish, { value: wish }); form.elements.snag.value = snag; form.elements.months.value = months; form.on.submit({ preventDefault() {} }); };
  return { el, write, location, blobs, at: () => body.attrs['data-cr-at'] };
}
const day = (y, m, d, h = 12) => new Date(y, m - 1, d, h).getTime();

test('a note is sealed into the address, waits for its day and comes back whole', () => {
  const wish = '搬进有窗的房间 🪟\nby March', snag = '看了两家就懒得看了';
  const a = open({ now: day(2026, 11, 30) });
  assert.equal(a.at(), 'write');
  a.write(wish, snag);
  assert.equal(a.at(), 'ice');
  assert.match(a.location.hash, /^#1\.[\w-]+$/);
  assert.match(a.el('[data-cr-ice-sub]').textContent, /2027 年 2 月 28 日/); // 30 November + 3 months: the month's last day
  const hash = a.location.hash;
  assert.equal(open({ now: day(2027, 2, 27, 23), hash }).at(), 'ice');
  assert.equal(open({ now: day(2027, 2, 27, 23), hash: hash + '.y' }).at(), 'ice');
  const b = open({ now: day(2027, 2, 28, 0), hash });
  assert.equal(b.at(), 'due');
  b.el('[data-cr-open]').click();
  assert.equal(b.at(), 'open');
  assert.equal(b.el('[data-cr-wish]').textContent, wish);
  assert.equal(b.el('[data-cr-snag]').textContent, snag);
});

test('what may get in the way can be left empty', () => {
  const a = open({ now: day(2026, 12, 18) }); a.write('想要的', '');
  const b = open({ now: day(2027, 3, 18), hash: a.location.hash }); b.el('[data-cr-open]').click();
  assert.equal(b.at(), 'open'); assert.equal(b.el('[data-cr-snag-row]').hidden, true);
});

test('a note can be left with no date, and an opened one can stay, outcome and all', () => {
  const a = open({ now: day(2026, 12, 18) }); a.write('学会游泳', '怕水', '0');
  assert.equal(a.at(), 'ice'); assert.equal(a.el('[data-cr-ics]').hidden, true);
  const b = open({ now: day(2041, 1, 1), hash: a.location.hash });
  assert.equal(b.at(), 'open'); assert.equal(b.el('[data-cr-wish]').textContent, '学会游泳'); assert.equal(b.el('[data-cr-stay]').hidden, true);
  const c = open({ now: day(2026, 12, 18) }); c.write('写完那本书', '');
  const d = open({ now: day(2027, 3, 18), hash: c.location.hash }); d.el('[data-cr-open]').click(); d.el('[data-cr-stay]').click();
  assert.equal(d.at(), 'ice'); assert.notEqual(d.location.hash, c.location.hash);
  const e = open({ now: day(2027, 3, 19), hash: d.location.hash });
  assert.equal(e.at(), 'open'); assert.equal(e.el('[data-cr-wish]').textContent, '写完那本书');
});

test('month lengths and leap years', () => {
  for (const [now, months, want] of [[day(2027, 1, 31), '1', '2027 年 2 月 28 日'], [day(2028, 1, 31), '1', '2028 年 2 月 29 日'], [day(2028, 2, 29), '12', '2029 年 2 月 28 日'], [day(2026, 12, 18), '3', '2027 年 3 月 18 日']]) {
    const a = open({ now }); a.write('x', 'y', months);
    assert.match(a.el('[data-cr-ice-sub]').textContent, new RegExp(want));
  }
});

test('a link that was cut short or tampered with is refused, not guessed at', () => {
  const a = open({ now: day(2026, 12, 18) }); a.write('想要的一句话', '卡在这里');
  const h = a.location.hash, make = (x) => '#1.' + Buffer.from(JSON.stringify(x)).toString('base64url');
  for (const hash of [h.slice(0, -3), h.slice(0, 12), '#1.', '#1.%%', make(['20261218', '20261331', 'a', 'b']), make(['20261218', '20270318', 'a']), make(['20261218', '20270318', 'a'.repeat(141), 'b'])]) {
    assert.equal(open({ now: day(2027, 6, 1), hash }).at(), 'bad', hash);
  }
  assert.equal(open({ now: day(2027, 6, 1), hash: '#main' }).at(), 'write');
});

test('signs of self-harm stop the sealing; ordinary wishes do not', () => {
  for (const s of ['我不 想，活了', '想死', '自殺', '结束生命', '离开这个世界', 'I want to die', 'I don’t want to live', 'kill myself', 'end it all', 'self-harm']) {
    const a = open({ now: day(2026, 12, 18) }); a.write(s);
    assert.equal(a.at(), 'care', s); assert.equal(a.location.hash, '');
    const b = open({ now: day(2026, 12, 18) }); b.write('早睡', s); assert.equal(b.at(), 'care', s);
  }
  for (const s of ['想死你了，早点见面', '学会游泳', '不想上班', '把这家店活下来', 'live in Lisbon', 'finish the suite', 'kill the side project', 'don’t want to live in this flat', 'I want to dye my hair']) {
    const a = open({ now: day(2026, 12, 18) }); a.write(s); assert.equal(a.at(), 'ice', s);
  }
});

test('the calendar file carries the link, not the wish, in lines of at most 75 octets', () => {
  const a = open({ now: day(2026, 12, 18) }); a.write('想'.repeat(140), '卡'.repeat(140)); a.el('[data-cr-ics]').click();
  const ics = a.blobs[0], flat = ics.replace(/\r\n /g, '');
  assert.ok(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
  assert.ok(flat.includes('\r\nURL:https://coldlibrary.com/eternal-room' + a.location.hash + '\r\n'));
  assert.ok(flat.includes('\r\nDTSTART:20270318T090000\r\n'));
  assert.ok(!flat.includes('想'.repeat(3)));
});

test('the page is whole in both languages and never claims a lock or a result', () => {
  for (const lang of ['zh', 'en']) {
    const html = eternalRoomPage.render(lang);
    for (const k of ['write', 'ice', 'due', 'open', 'bad', 'care']) assert.ok(html.includes(`data-cr="${k}"`));
    assert.doesNotMatch(html, /冷藏|永久|永不|打不开|宇宙|灵验|一定会|permanent|cannot be opened|universe|guarantee/i);
  }
});
