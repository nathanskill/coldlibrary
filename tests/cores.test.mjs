// Cores (docs/cores.md): the real handlers over real HTTP, on the memory store. Nothing here reaches a database or another host.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request as ask } from 'node:http';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import * as zlib from 'node:zlib';
import { harness } from './offline.mjs';
import * as engine from '../api/_lib/cores.js';

const run = promisify(execFile);
const HOME = '198.51.100.1';
const DAY = 86400000;
const crc32 = zlib.crc32 || (() => 0); // Node 20.15 and later

async function library(t, settings = {}, house = {}) {
  const h = await harness({ CL_CORES_MEMORY: '1', DATABASE_URL: '', ...settings }, { './core-ids.json': house });
  const api = {};
  for (const name of ['cores', 'blob', 'core-git', 'core-zip']) api[name] = (await h.load(`api/${name}.js`)).default;
  const server = createServer((req, res) => { // the rewrite of vercel.json, and nothing else between the wire and the handler
    const url = new URL(req.url, 'http://x'), git = /^\/c\/([^/]+)\.git(?:\/(.*))?$/.exec(url.pathname);
    req.query = { ...Object.fromEntries(url.searchParams), ...(git ? { id: git[1], path: git[2] || '' } : {}) };
    api[git ? 'core-git' : url.pathname.replace('/api/', '')](req, res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, { method = 'GET', body, key, from = HOME, headers = {} } = {}) => {
    const res = await fetch(base + path, { method, body, redirect: 'manual', headers: { 'x-forwarded-for': from, ...(key ? { 'x-key': key } : {}), ...headers } });
    const data = Buffer.from(await res.arrayBuffer());
    return { status: res.status, headers: res.headers, data, body: /json/.test(res.headers.get('content-type') || '') ? JSON.parse(data.toString()) : null };
  };
  const post = (body, from) => call('/api/cores', { method: 'POST', from, body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
  const put = (id, body, { key, from, type = 'application/octet-stream' } = {}) => call('/api/blob?c=' + id, { method: 'POST', body, key, from, headers: { 'content-type': type } });
  // One core per address, so that the daily limit stays out of the way of tests about something else.
  let n = 0;
  const make = async (o = {}, from = `203.0.113.${++n}`) => { const r = await post({ op: 'new', kind: 'wish', name: 'A wish', ...o }, from); assert.equal(r.status, 200, r.data.toString()); return r.body; };
  const get = async (id) => { const r = await call('/api/cores?id=' + id); assert.equal(r.status, 200); return r.body; };
  const store = (await h.load('api/_lib/cores-store.js')).coresStore();
  const desk = async (...args) => { const said = []; await (await h.load('tools/cores.mjs')).desk(store, args, (s) => said.push(s)); return said.join('\n'); };
  return { h, base, call, post, put, make, get, store, desk };
}

/* ---------- the smallest files that are what they say ---------- */
const u16 = (n) => Buffer.from([n >> 8, n & 255]), u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const segment = (mark, body) => Buffer.concat([Buffer.from([0xff, mark]), u16(body.length + 2), body]);
const jpeg = ({ w = 640, h = 480, salt = '', app = [] } = {}) => Buffer.concat([Buffer.from([0xff, 0xd8]), segment(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1')), ...app,
  segment(0xc0, Buffer.concat([Buffer.from([8]), u16(h), u16(w), Buffer.from([1, 1, 0x11, 0])])), segment(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from(salt), Buffer.from([0xff, 0xd9])]);
function exif(tags, little) { // an Exif block whose first directory holds these tags
  const n = Buffer.alloc(8 + 2 + 12 * tags.length + 4), w16 = (v, o) => (little ? n.writeUInt16LE(v, o) : n.writeUInt16BE(v, o)), w32 = (v, o) => (little ? n.writeUInt32LE(v, o) : n.writeUInt32BE(v, o));
  n.write(little ? 'II' : 'MM', 0, 'latin1'); w16(42, 2); w32(8, 4); w16(tags.length, 8);
  tags.forEach((tag, i) => { w16(tag, 10 + 12 * i); w16(4, 12 + 12 * i); w32(1, 14 + 12 * i); w32(26, 18 + 12 * i); });
  return n;
}
const chunk = (type, body) => Buffer.concat([u32(body.length), Buffer.from(type), body, u32(crc32(Buffer.concat([Buffer.from(type), body])))]);
const png = (w = 3, h = 2, more = []) => Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', Buffer.concat([u32(w), u32(h), Buffer.from([8, 2, 0, 0, 0])])), ...more, chunk('IEND', Buffer.alloc(0))]);
const gif = Buffer.concat([Buffer.from('GIF89a'), Buffer.from([4, 0, 5, 0, 0, 0, 0, 0x3b, 0])]);
const riff = (kind, body) => { const b = Buffer.concat([Buffer.from('RIFF\0\0\0\0' + kind, 'latin1'), body]); b.writeUInt32LE(b.length - 8, 4); return b; };
const webp = riff('WEBP', Buffer.concat([Buffer.from('VP8X\x0a\0\0\0\0\0\0\0', 'latin1'), Buffer.from([99, 0, 0, 49, 0, 0]), Buffer.alloc(8)]));
const wav = riff('WAVE', Buffer.concat([Buffer.from('fmt \x10\0\0\0\x01\0\x01\0', 'latin1'), Buffer.alloc(12), Buffer.from('data\x04\0\0\0\0\0\0\0', 'latin1')]));
const mp3 = (tag = '') => Buffer.concat([Buffer.from(tag, 'latin1'), ...[0, 1, 2].map(() => Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0]), Buffer.alloc(413)]))]);
const box = (type, ...body) => { const b = Buffer.concat(body); return Buffer.concat([u32(b.length + 8), Buffer.from(type, 'latin1'), b]); };
const mp4 = (kinds, ...more) => Buffer.concat([box('ftyp', Buffer.from('M4A \0\0\0\0', 'latin1')), box('moov', box('mvhd', Buffer.alloc(20)), ...kinds.map((k) => box('trak', box('mdia', box('hdlr', Buffer.alloc(8), Buffer.from(k), Buffer.alloc(13))))), ...more), box('mdat', Buffer.alloc(40))]);
const webm = (codec) => Buffer.concat([Buffer.from('\x1aE\xdf\xa3\x9fB\x82\x84webm', 'latin1'), Buffer.from(`\x86\x86${codec}`, 'latin1'), Buffer.from('\x1f\x43\xb6\x75', 'latin1'), Buffer.alloc(30)]);
const ogg = (first) => { const b = Buffer.from(first, 'latin1'); return Buffer.concat([Buffer.from('OggS\0\x02', 'latin1'), Buffer.alloc(20), Buffer.from([1, b.length]), b, Buffer.from('OggS\0\0', 'latin1'), Buffer.alloc(21)]); };

test('a core and its layers, through the real handlers', async (t) => {
  const { post, put, get, call } = await library(t);
  const made = await post({ op: 'new', locale: 'zh', kind: 'stone', sort: 'person', kin: true, name: ' 外婆 ', line: '她总说，\u202e人走了，灯别关。', born: '1931', died: '2019-03-02', by: '小<明>', from: null, first: { words: '一九九八年夏天。', day: '1998-07' } });
  assert.equal(made.status, 200);
  assert.equal(made.headers.get('cache-control'), 'no-store');
  const { core, key } = made.body;
  assert.deepEqual(Object.keys(made.body), ['core', 'key']);
  assert.match(core.id, /^[23456789abcdefghjkmnpqrstuvwxyz]{7}$/);
  assert.match(key, /^[\w-]{32}$/);
  assert.equal(Buffer.from(key, 'base64url').length, 24);
  assert.equal(core.name, '外婆'); assert.equal(core.line, '她总说，人走了，灯别关。'); assert.equal(core.by, '小明');
  assert.equal(core.state, 'link'); assert.equal(core.adds, true); assert.equal(core.created, '2026-10-26T12:00:00Z');

  const a = await put(core.id, jpeg({ w: 1200, h: 900 }), { key, type: 'image/jpeg' }), b = await put(core.id, mp4(['soun']), { key, type: 'audio/mp4' }), c = await put(core.id, Buffer.from('配方：\n面粉一斤\n'), { key, type: 'text/plain' });
  assert.deepEqual(a.body, { blob: engine.blobId(jpeg({ w: 1200, h: 900 })), type: 'image/jpeg', size: jpeg().length, w: 1200, h: 900 });
  const two = await post({ op: 'layer', id: core.id, key, words: '  第一行\r\n\n第二段', day: '1998-07-02', files: [{ blob: a.body.blob, name: 'C:\\照片\\灶台.jpg', w: 1, h: 1 }, { blob: b.body.blob, name: '录音.m4a', secs: 12.4 }, { blob: c.body.blob, name: '配方.txt', secs: 3 }] });
  assert.equal(two.status, 200);
  const three = (await post({ op: 'line', id: core.id, key, name: '外婆', line: '灯还亮着。', born: '1931-05-06', died: '2019-03-02' })).body;
  const four = (await post({ op: 'layer', id: core.id, key, files: [{ blob: a.body.blob, name: '' }] })).body;

  assert.deepEqual(Object.keys(four), ['id', 'kind', 'sort', 'name', 'line', 'born', 'died', 'by', 'locale', 'state', 'adds', 'done', 'doneAt', 'from', 'carried', 'created', 'head', 'count', 'bytes', 'layers', 'lamps']);
  assert.deepEqual(four.layers.map((l) => [l.n, l.readme, l.guest, l.words, l.day]), [[4, false, false, '', null], [3, true, false, '', null], [2, false, false, '  第一行\n\n第二段', '1998-07-02'], [1, false, false, '一九九八年夏天。', '1998-07']]);
  assert.deepEqual(four.layers[2].files, [
    { name: '灶台.jpg', blob: a.body.blob, type: 'image/jpeg', size: a.body.size, w: 1200, h: 900, secs: null }, // the size the library measured, not the one it was told
    { name: '录音.m4a', blob: b.body.blob, type: 'audio/mp4', size: b.body.size, w: null, h: null, secs: 12 },
    { name: '配方.txt', blob: c.body.blob, type: 'text/plain', size: c.body.size, w: null, h: null, secs: null }]);
  assert.equal(four.line, '灯还亮着。'); assert.equal(four.born, '1931-05-06');
  assert.equal(four.layers[3].about.line, '她总说，人走了，灯别关。', 'the old inscription stays below');
  assert.equal(four.count, 4); assert.equal(four.head, four.layers[0].sha); assert.equal(four.layers[0].by, '小明');
  assert.equal(four.bytes, a.body.size + b.body.size + c.body.size + Buffer.byteLength('一九九八年夏天。  第一行\n\n第二段'), 'a picture used twice is there once');
  assert.deepEqual(four.lamps, { total: 0, days: {} });
  assert.deepEqual(await get(core.id), four, 'what a write answers is what everyone reads');
  assert.ok([1, 2].every((i) => three.layers[i].sha === four.layers[i + 1].sha), 'old layers keep their ids');
  assert.equal((await call('/api/cores?id=' + core.id)).headers.get('cache-control'), 'private, no-store');
});

test('the key: needed for every change, compared, and never shown again', async (t) => {
  const { h, post, put, call, make, store } = await library(t);
  const { core: { id }, key } = await make(), other = (await make()).key;
  const about = { name: 'Another', line: '' };
  for (const op of [{ op: 'layer', words: 'x' }, { op: 'line', ...about }, { op: 'take', offer: 'x', yes: true }, { op: 'set', state: 'asked' }, { op: 'drop' }]) {
    for (const bad of [undefined, null, '', 'short', other, key.slice(0, -1) + (key.endsWith('A') ? 'B' : 'A'), 7, [key], { toString: null }]) {
      const r = await post({ ...op, id, key: bad }); assert.equal(r.status, 403, `${op.op} with ${JSON.stringify(bad)}`); assert.ok(r.body.message);
    }
  }
  assert.equal((await put(id, jpeg(), { key: other })).status, 403);
  const answers = [await post({ op: 'layer', id, key, words: 'one' }), await call('/api/cores?id=' + id), await call('/api/cores?key-check=' + id, { key }), await post({ op: 'set', id, key, adds: false })];
  for (const r of answers) { assert.equal(r.status, 200); assert.ok(!r.data.includes(key) && !/key/i.test(Object.keys(r.body).join())); }
  assert.deepEqual(answers[2].body, { mine: true, waiting: [] });
  assert.deepEqual((await call('/api/cores?key-check=' + id, { key: other })).body, { mine: false, waiting: [] });
  assert.equal(answers[2].headers.get('cache-control'), 'no-store');
  const row = await store.core(id);
  assert.match(row.keyHash, /^[0-9a-f]{64}$/); assert.ok(!JSON.stringify(row).includes(key));
  assert.equal((await call('/api/cores?key-check=2222222', { key })).status, 404);
  assert.ok(h.state.queries.length === 0, 'no database');
});

test('a key still opens its core with another database address and another pepper', async (t) => {
  const { make, store } = await library(t, { DATABASE_URL: 'postgres://one.invalid/x', CL_PEPPER: 'one' }), { core: { id }, key } = await make(), row = await store.core(id);
  assert.equal(row.keyHash, createHash('sha256').update(`core-key:${id}:${key}`).digest('hex'));
  for (const settings of [{ DATABASE_URL: 'postgres://two.invalid/x', CL_PEPPER: 'two' }, { DATABASE_URL: '', CL_PEPPER: '' }]) {
    const { opens } = await (await harness({ CL_CORES_MEMORY: '1', ...settings })).load('api/_lib/cores-store.js');
    assert.equal(opens(row, key), true); assert.equal(opens(row, engine.newKey()), false); assert.equal(opens({ ...row, id: '2222222' }, key), false);
  }
});

test('limits of a text, a layer and an inscription', async (t) => {
  const { post, make } = await library(t), ok = async (o, from) => (await post({ op: 'new', kind: 'wish', name: '愿', ...o }, from)).status;
  let i = 0; const next = () => `192.0.2.${++i}`;
  assert.equal(await ok({ name: '😀'.repeat(60), line: '句'.repeat(140), by: '名'.repeat(24), first: { words: '字'.repeat(4000) } }, next()), 200);
  for (const o of [{ name: '名'.repeat(61) }, { name: '' }, { name: ' \u0000 ' }, { line: '句'.repeat(141) }, { by: '名'.repeat(25) }, { first: { words: '字'.repeat(4001) } }]) assert.equal(await ok(o, next()), 400, JSON.stringify(o).slice(0, 40));
  for (const day of ['1998', '1998-07', '1998-02-28', '2000-02-29', '618', '2027-06-07']) assert.equal(await ok({ first: { words: 'x', day } }, next()), 200, day);
  for (const day of ['98', '1998-7', '1998-13', '1998-02-29', '1900-02-29', '1998-00', '1998/07/02', 'July', '0000', '1998-07-02T00:00:00Z']) assert.equal(await ok({ first: { words: 'x', day } }, next()), 400, day);
  const stone = { kind: 'stone', sort: 'thing', name: 'A chair' };
  assert.equal(await ok({ ...stone, born: '1950', died: '1950-01-01' }, next()), 200);
  assert.equal(await ok({ ...stone, born: '1950-02', died: '1950-01-01' }, next()), 400);
  assert.equal(await ok({ ...stone, died: '2026-10-29' }, next()), 400, 'a stone is for what is over');
  assert.equal(await ok({ ...stone, died: '2026-10-27' }, next()), 200, 'it is tomorrow already in Auckland');
  assert.equal(await ok({ ...stone, sort: 'planet' }, next()), 400); assert.equal(await ok({ ...stone, sort: undefined }, next()), 400);
  for (const kin of [undefined, false, 'true', 1]) assert.equal(await ok({ ...stone, sort: 'person', kin }, next()), 400);
  assert.equal(await ok({ first: { files: [{ blob: 'a'.repeat(40) }] } }, next()), 400, 'no id yet that a file could have been sent to');
  const { core, key } = await make();
  assert.equal(core.sort, null, 'only stones have a sort');
  assert.equal((await post({ op: 'layer', id: core.id, key, words: ' \n ' })).status, 400, 'an empty layer');
  assert.equal((await post({ op: 'layer', id: core.id, key, files: Array(10).fill({ blob: 'a'.repeat(40) }) })).status, 400);
  assert.equal((await post({ op: 'layer', id: core.id, key, files: [{ blob: 'a'.repeat(40) }] })).status, 409, 'a file that never came');
  assert.equal((await post({ op: 'nothing' })).status, 400); assert.equal((await post({ op: 'toString' })).status, 400);
  assert.equal((await post({ op: 'layer', words: 'x'.repeat(70000) })).status, 413);
});

test('wrong types in a form are refused before anything is read or kept', async (t) => {
  const { post, make } = await library(t), { core: { id }, key } = await make(), wrong = [true, 42, [], {}, { toString: null }];
  for (const bad of wrong) {
    for (const o of [{ op: 'new', kind: 'wish', name: bad }, { op: 'new', kind: bad, name: 'x' }, { op: 'new', kind: 'wish', name: 'x', line: bad }, { op: 'new', kind: 'wish', name: 'x', by: bad }, { op: 'new', kind: 'wish', name: 'x', born: bad }, { op: 'new', kind: 'wish', name: 'x', from: bad },
      { op: 'new', kind: 'wish', name: 'x', first: { words: bad } }, { op: 'layer', id, key, words: bad }, { op: 'layer', id, key, words: 'x', day: bad }, { op: 'set', id, key, state: bad }, { op: 'set', id, key, done: bad }, { op: 'lamp', id, device: bad }, { op: 'lamp', id: bad, device: 'a'.repeat(32) }, { op: 'report', id, why: bad }, { op: bad }]) {
      const r = await post(o); assert.equal(r.status, 400, JSON.stringify(o)); assert.ok(r.body.message);
    }
  }
  for (const files of [true, {}, 'x', [1], [null], [{ blob: 1 }], [{ blob: 'A'.repeat(40) }], [{ blob: '../../etc' }]]) assert.equal((await post({ op: 'layer', id, key, words: 'x', files })).status, 400);
  for (const o of [{ op: 'set', state: 'open' }, { op: 'set', state: 'hidden' }, { op: 'set', adds: 'no' }, { op: 'set', done: 'false' }, { op: 'take', offer: 'x' }]) assert.equal((await post({ ...o, id, key })).status, 400);
  for (const idBad of ['', 'abc', 'k7m2q9', 'K7M2Q9X', 'k7m2q9l', '../../x']) assert.equal((await post({ op: 'report', id: idBad })).status, 404);
});

test('files: what they are is read from their bytes, not from their name', async (t) => {
  const { put, make } = await library(t, { CL_CORES_FILES_PER_DAY: '10000' }), { core: { id }, key } = await make();
  const good = { 'image/jpeg': [jpeg(), jpeg({ app: [segment(0xe1, Buffer.concat([Buffer.from('Exif\0\0'), exif([0x0112, 0x8769], false)]))] })], 'image/png': [png()], 'image/gif': [gif], 'image/webp': [webp], 'audio/wav': [wav], 'audio/mpeg': [mp3(), mp3('ID3\x04\0\0\0\0\0\x0a' + '\0'.repeat(10))], 'audio/mp4': [mp4(['soun'])],
    'audio/webm': [webm('A_OPUS')], 'audio/ogg': [ogg('OpusHead\x01'), ogg('\x01vorbis')], 'text/plain': [Buffer.from('<3 你好\n'), Buffer.from('\ufeff# README\n<p align="center">fine further down</p>'), Buffer.from('int main() { return 0; }')] };
  for (const [type, list] of Object.entries(good)) for (const b of list) {
    const r = await put(id, b, { key, type: 'application/x-whatever' }); assert.equal(r.status, 200, `${type}: ${r.data}`); assert.equal(r.body.type, type); assert.equal(r.body.blob, engine.blobId(b));
  }
  const html = '<!doctype html><script>alert(1)</script>', svg = '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>';
  const refused = { svg, 'svg after a heading': `<?xml version="1.0"?>\n${svg}`, 'svg after a comment': `<!-- -->${svg}`, 'svg after spaces': `\ufeff \n ${svg}`, html, 'html in capitals': '\n<HTML><body>', 'a page with a script': '<script>1</script>',
    pdf: '%PDF-1.7\n1 0 obj\n', postscript: '%!PS-Adobe-3.0', rtf: '{\\rtf1 hello}', zip: 'PK\x03\x04\x14\0\0\0', exe: 'MZ\x90\0\x03\0\0\0', gzip: '\x1f\x8b\x08\0\0\0\0\0', elf: '\x7fELF\x02\x01\x01\0', 'heic picture': box('ftyp', Buffer.from('heic\0\0\0\0', 'latin1')), 'a picture cut off': jpeg().subarray(0, 12),
    video: mp4(['vide', 'soun']), 'webm video': webm('V_VP8\x86\x86A_OPUS'), 'ogg video': ogg('\x80theora'), 'only a name': mp4([]), 'utf-16': Buffer.from('\ufeff你好', 'utf16le'), gbk: Buffer.from([0xc4, 0xe3, 0xba, 0xc3]), 'text with nul': 'a\0b', blank: ' \n' };
  for (const [name, b] of Object.entries(refused)) for (const type of ['image/jpeg', 'text/plain', 'application/octet-stream']) { // the content-type is a claim, like a name that ends in .jpg
    const r = await put(id, typeof b === 'string' ? Buffer.from(b, /[\x80-\xff]/.test(b) && !/[^\0-\xff]/.test(b) ? 'latin1' : 'utf8') : b, { key, type }); assert.equal(r.status, 415, `${name} as ${type}: ${r.data}`); assert.ok(r.body.message);
  }
  const zh = await (async () => { const { call } = await library(t), c = await call('/api/blob?c=' + id, { method: 'POST', body: 'x', headers: { referer: 'https://coldlibrary.com/c/' + id } }); return c.body.message; })();
  assert.match(zh, /[一-鿿]/, 'the page says which language to answer in');
  assert.equal((await put(id, Buffer.alloc(0), { key })).status, 400);
  assert.equal((await put(id, png(5000, 5), { key })).status, 413, 'a small file that unfolds into a huge picture');
});

test('a picture that says where it was taken has to be made again', async (t) => {
  const { put, make, store } = await library(t), { core: { id }, key } = await make();
  const block = (little) => Buffer.concat([Buffer.from('Exif\0\0'), exif([0x010f, 0x8825], little)]);
  for (const [name, b] of Object.entries({
    'little-endian': jpeg({ app: [segment(0xe1, block(true))] }), 'big-endian': jpeg({ app: [segment(0xe1, block(false))] }),
    'in a second picture behind the first': Buffer.concat([jpeg(), jpeg({ app: [segment(0xe1, block(true))] })]),
    xmp: jpeg({ app: [segment(0xe1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<x exif:GPSLatitude="37,48N"/>'))] }),
    png: png(3, 2, [chunk('eXIf', exif([0x8825], false))]), webp: riff('WEBP', Buffer.concat([webp.subarray(12), Buffer.from('EXIF\x1a\0\0\0', 'latin1'), exif([0x8825], true)])),
    'a recording': mp4(['soun'], box('udta', box('\xa9xyz', Buffer.from('+37.8+144.9/')))),
    'a recording with a box for the place': mp4(['soun'], box('udta', box('loci', Buffer.alloc(20)))),
    'a recording with bare numbers': mp4(['soun'], box('udta', box('data', Buffer.from('+37.8136+144.9631/')))),
  })) {
    const r = await put(id, b, { key, type: 'image/jpeg' });
    assert.equal(r.status, 415, name); assert.match(r.body.message, /made again/, name);
    assert.equal((await store.files(id, [engine.blobId(b)])).length, 0, 'and it is not kept');
  }
});

test('sizes are watched while the bytes arrive', async (t) => {
  const { base, put, post, make, get } = await library(t, { CL_CORES_FILE_BYTES: '20000', CL_CORES_TEXT_BYTES: '3000', CL_CORES_CORE_BYTES: '50000', CL_CORES_MAX_BYTES: '90000', CL_CORES_NEW_PER_DAY: '50' }), one = await make(), two = await make();
  const picture = (size, salt) => jpeg({ salt: salt.repeat(size - jpeg().length) });
  assert.equal(picture(20000, 'a').length, 20000);
  assert.equal((await put(one.core.id, picture(20000, 'a'), { key: one.key })).status, 200);
  assert.equal((await put(one.core.id, picture(20001, 'a'), { key: one.key })).status, 413, 'with its length on it');
  // Without a length on it, and never ending: the answer comes while it is still being sent.
  const endless = ask(base + '/api/blob?c=' + one.core.id, { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-key': one.key } }); endless.write(picture(20000, 'z')); endless.write('z'); t.after(() => endless.destroy());
  const [early] = await once(endless, 'response', { signal: AbortSignal.timeout(5000) }); assert.equal(early.statusCode, 413);
  assert.equal((await put(one.core.id, 'x'.repeat(3000), { key: one.key })).status, 200); assert.equal((await put(one.core.id, 'x'.repeat(3001), { key: one.key })).status, 413);
  assert.equal((await put(one.core.id, picture(20000, 'b'), { key: one.key })).status, 200);
  const full = await put(one.core.id, picture(20000, 'c'), { key: one.key }); assert.equal(full.status, 413); assert.match(full.body.message, /Words still fit/);
  assert.equal((await put(one.core.id, picture(20000, 'b'), { key: one.key })).status, 200, 'the same file again takes no room');
  assert.equal((await put(two.core.id, picture(20000, 'a'), { key: two.key })).status, 200);
  assert.equal((await put(two.core.id, picture(20000, 'd'), { key: two.key })).status, 200);
  const library300 = await put(two.core.id, picture(10000, 'e'), { key: two.key }); assert.equal(library300.status, 507);
  assert.equal((await post({ op: 'layer', id: two.core.id, key: two.key, words: 'words are still welcome' })).status, 200);
  assert.equal((await get(two.core.id)).count, 2);
});

test('a day holds only so much; what was there before is not counted again', async (t) => {
  const { h, put, post, make } = await library(t, { CL_CORES_DAY_BYTES: '50000' }), one = await make(), two = await make(), five = ['a', 'b', 'c', 'd', 'e'];
  const picture = (salt) => jpeg({ salt: salt.padEnd(10000 - jpeg().length, '.') }), send = async (x, salt) => (await put(x.core.id, picture(salt), x)).status;
  for (const s of five) assert.equal(await send(one, s), 200);
  assert.equal(await send(two, 'f'), 507); assert.equal(await send(one, 'a'), 200, 'it is here already');
  assert.equal((await post({ op: 'layer', id: one.core.id, key: one.key, words: 'kept', files: five.map((s) => ({ blob: engine.blobId(picture(s)), name: s })) })).status, 200);
  h.state.now += DAY - 60000; assert.equal(await send(two, 'f'), 507);
  h.state.now += 120000; for (const s of five) assert.equal(await send(one, s), 200); // sent again, and yet nothing new
  assert.equal(await send(two, 'f'), 200);
});

test('a core that is full says so before anything is frozen', async (t) => {
  const { post, make, get } = await library(t, { CL_CORES_LAYERS_PER_CORE: '3' }), { core: { id }, key } = await make();
  assert.deepEqual([(await post({ op: 'layer', id, key, words: '2' })).status, (await post({ op: 'layer', id, key, words: '3' })).status, (await post({ op: 'layer', id, key, words: '4' })).status], [200, 200, 413]);
  assert.equal((await get(id)).count, 3);
  const small = await library(t, { CL_CORES_OBJECT_BYTES: '3000' }), m = await small.make();
  assert.equal((await small.post({ op: 'layer', id: m.core.id, key: m.key, words: 'x'.repeat(3000) })).status, 413, 'the whole of it has to fit into one answer');
});

test('how often: cores, files, layers and offers', async (t) => {
  const { h, post, put, make } = await library(t, { CL_CORES_FILES_PER_DAY: '4', CL_CORES_OFFERS_WAITING: '7' });
  const wish = (i) => post({ op: 'new', kind: 'wish', name: 'w' + i }, '192.0.2.77');
  for (let i = 0; i < 6; i++) assert.equal((await wish(i)).status, 200);
  assert.equal((await wish(7)).status, 429); h.state.now += DAY; assert.equal((await wish(8)).status, 200);

  const { core: { id }, key } = await make();
  for (let i = 0; i < 20; i++) assert.equal((await post({ op: 'layer', id, key, words: 'layer ' + i })).status, 200);
  assert.equal((await post({ op: 'layer', id, key, words: 'one more' })).status, 429);
  h.state.now += 600000; assert.equal((await post({ op: 'layer', id, key, words: 'one more' })).status, 200);

  for (let i = 0; i < 4; i++) assert.equal((await put(id, 'text ' + i, { key })).status, 200);
  assert.equal((await put(id, 'text 5', { key })).status, 429); assert.equal((await put(id, 'text 5', { key, from: '192.0.2.8' })).status, 200);

  for (let i = 0; i < 5; i++) assert.equal((await post({ op: 'offer', id, words: 'offer ' + i }, '192.0.2.9')).status, 200);
  assert.equal((await post({ op: 'offer', id, words: 'sixth' }, '192.0.2.9')).status, 429);
  for (let i = 0; i < 2; i++) assert.equal((await post({ op: 'offer', id, words: 'from elsewhere ' + i }, '192.0.2.10')).status, 200);
  assert.equal((await post({ op: 'offer', id, words: 'too many wait' }, '192.0.2.11')).status, 409);
  const { limits } = await h.load('api/_lib/config.js'); h.env.CL_CORES_FILES_PER_DAY = h.env.CL_CORES_OFFERS_WAITING = '';
  const l = limits();
  assert.deepEqual([l.coreName, l.coreLine, l.coreBy, l.coreWords, l.coreFiles, l.coreFileBytes, l.coreTextBytes, l.coreBytes, l.coreNewDay, l.coreFilesDay, l.coreLayersBurst, l.coreOffersDay, l.coreOffersWaiting, l.coreMaxBytes, l.coreDayBytes, l.coreReportsHide],
    [60, 140, 24, 4000, 9, 1400000, 200000, 25000000, 6, 80, 20, 5, 30, 300000000, 120000000, 3], 'as in docs/cores.md');
  assert.ok(l.coreObjectBytes < 4500000);
});

test('the same layer sent twice is frozen once', async (t) => {
  const { h, post, make } = await library(t), { core: { id }, key } = await make();
  const a = (await post({ op: 'layer', id, key, words: 'again' })).body, b = await post({ op: 'layer', id, key, words: 'again' });
  assert.equal(b.status, 200); assert.equal(b.body.count, 2); assert.equal(b.body.head, a.head);
  h.state.now += 31000; assert.equal((await post({ op: 'layer', id, key, words: 'again' })).body.count, 3);
  assert.equal((await post({ op: 'line', id, key, name: 'A wish' })).body.count, 3, 'an inscription that did not change is no layer');
});

test('people who freeze at the same moment all get a layer, in one unbroken line', async (t) => {
  const { post, make, get, store } = await library(t), { core: { id }, key } = await make(), { whole, append } = store; let met = 0;
  store.whole = async (x) => { const w = await whole.call(store, x); await new Promise((ok) => { setTimeout(ok, 5); }); return w; }; // so that all of them start from the same head
  store.append = async (...a) => { const r = await append.apply(store, a); if (r === 'again') met++; return r; };
  const all = await Promise.all(Array.from({ length: 8 }, (_, i) => post({ op: 'layer', id, key, words: 'at once ' + i }, '192.0.2.' + i)));
  assert.deepEqual(all.map((r) => r.status), Array(8).fill(200)); assert.ok(met > 0, 'they did meet');
  const core = await get(id);
  assert.deepEqual(core.layers.map((l) => l.n), [9, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.equal(new Set(core.layers.map((l) => l.words)).size, 9);
  assert.deepEqual(engine.gitLayers(core).map((l) => l.sha).reverse(), core.layers.map((l) => l.sha));
});

test('offers wait, only the owner sees them, and he says yes or no', async (t) => {
  const { h, post, put, call, make, get, store } = await library(t), { core: { id }, key } = await make({ by: 'Owner' }), guest = '192.0.2.50';
  const file = async (salt) => (await put(id, jpeg({ salt }), { from: guest, type: 'image/jpeg' })).body.blob;
  const yes = await file('yes'), no = await file('no');
  assert.deepEqual((await post({ op: 'offer', id, words: 'I was there too', by: 'A friend', day: '2001', files: [{ blob: yes, name: 'us.jpg' }] }, guest)).body, { ok: true });
  h.state.now += 1000;
  assert.equal((await post({ op: 'offer', id, words: 'Not this', files: [{ blob: no, name: 'x.jpg' }, { blob: yes, name: 'us.jpg' }] }, guest)).status, 200);
  assert.equal((await get(id)).count, 1, 'nothing is added by itself'); assert.equal((await post({ op: 'offer', id }, guest)).status, 400);
  const see = (b, k) => call(`/api/blob?c=${id}&b=${b}`, { key: k });
  assert.equal((await see(yes)).status, 404, 'not for everyone yet'); assert.equal((await see(yes, 'x'.repeat(32))).status, 404);
  const mine = await see(yes, key); assert.equal(mine.status, 200); assert.equal(mine.headers.get('cache-control'), 'private, no-store');
  const { waiting } = (await call('/api/cores?key-check=' + id, { key })).body;
  assert.deepEqual(waiting.map((o) => [o.words, o.by, o.day, o.guest, o.files.length]), [['I was there too', 'A friend', '2001', true, 1], ['Not this', null, null, true, 2]]);
  assert.ok(waiting.every((o) => typeof o.id === 'string' && !('core' in o) && !/ip|hash/.test(Object.keys(o).join())));

  assert.equal((await post({ op: 'take', id, key, offer: waiting[1].id, yes: false })).body.count, 1);
  assert.equal((await store.files(id, [no, yes])).length, 1, 'the refused picture is gone, the one that still waits is not');
  const taken = (await post({ op: 'take', id, key, offer: waiting[0].id, yes: true })).body;
  assert.equal(taken.count, 2); assert.deepEqual([taken.layers[0].guest, taken.layers[0].by, taken.layers[0].day], [true, 'A friend', '2001']);
  assert.equal((await see(yes)).status, 200);
  assert.equal((await post({ op: 'take', id, key, offer: waiting[0].id, yes: true })).status, 409, 'once');
  assert.deepEqual((await call('/api/cores?key-check=' + id, { key })).body.waiting, []);

  const anonymous = await post({ op: 'offer', id, words: 'no name' }, guest); assert.equal(anonymous.status, 200);
  const [o] = (await call('/api/cores?key-check=' + id, { key })).body.waiting;
  assert.equal((await post({ op: 'take', id, key, offer: o.id, yes: true })).body.layers[0].by, null, 'a visitor without a name does not get the owner’s');
  await post({ op: 'set', id, key, adds: false });
  assert.equal((await post({ op: 'offer', id, words: 'closed' }, guest)).status, 403); assert.equal((await put(id, jpeg({ salt: 'z' }), { from: guest })).status, 403);
  // Fourteen days for an offer and its files, one for a file that never got into a layer.
  await post({ op: 'set', id, key, adds: true }); const late = await file('late'), loose = await file('loose');
  await post({ op: 'offer', id, words: 'late', files: [{ blob: late, name: 'l.jpg' }] }, guest);
  h.state.now += 2 * DAY; await store.sweep(); assert.deepEqual((await store.files(id, [late, loose, yes])).map((f) => f.id), [late, yes]);
  h.state.now += 13 * DAY; await store.sweep(); assert.equal((await store.waiting(id)).length, 0); await store.sweep(); assert.deepEqual((await store.files(id, [late, yes])).map((f) => f.id), [yes]);
});

test('an offer is answered once, however many hands are on it', async (t) => {
  const { post, make, get, store } = await library(t), { core: { id }, key } = await make(), take = (offer, yes) => post({ op: 'take', id, key, offer, yes });
  const hand = async (words, from) => { assert.equal((await post({ op: 'offer', id, words }, from)).status, 200); return (await store.waiting(id)).find((o) => o.words === words).id; };
  const one = await hand('one', '192.0.2.61');
  assert.deepEqual((await Promise.all([1, 2, 3].map(() => take(one, true)))).map((r) => r.status).sort(), [200, 409, 409]); assert.equal((await get(id)).count, 2);
  // Turned down on one page while it is being frozen on another: then it is not frozen.
  const two = await hand('two', '192.0.2.62'), { append } = store;
  store.append = async (...a) => { store.append = append; await store.turnDown(id, two); return append.apply(store, a); };
  assert.equal((await take(two, true)).status, 409); assert.equal((await get(id)).count, 2);
});

test('a file that is still on its way when its core is taken out or taken down is not kept', async (t) => {
  const { put, post, make, store, desk } = await library(t), { save } = store;
  for (const [turn, status] of [[(id, key) => post({ op: 'drop', id, key }), 410], [(id) => desk('hide', id), 409]]) {
    const { core: { id }, key } = await make();
    store.save = async (...a) => { store.save = save; await turn(id, key); return save.apply(store, a); };
    assert.equal((await put(id, jpeg(), { key })).status, status); assert.deepEqual(await store.files(id, [engine.blobId(jpeg())]), []);
  }
});

test('lamps: one per device per day, counted by day, also for the library’s own', async (t) => {
  const house = { 'old-library': { kind: 'stone', name: { zh: '老图书馆', en: 'The old library' } } };
  const { h, post, call, make, get, desk } = await library(t, { CL_CORES_LAMPS_PER_10_MINUTES: '8' }, house), { core: { id }, key } = await make(), light = (d, to = id) => post({ op: 'lamp', id: to, device: d.repeat(32) });
  assert.deepEqual((await light('a')).body, { ok: true, total: 1, today: 1 }); assert.deepEqual((await light('a')).body, { ok: true, total: 1, today: 1 }); assert.deepEqual((await light('b')).body, { ok: true, total: 2, today: 2 });
  h.state.now += DAY; assert.deepEqual((await light('a')).body, { ok: true, total: 3, today: 1 });
  assert.deepEqual((await get(id)).lamps, { total: 3, days: { '2026-10-27': 1, '2026-10-26': 2 } });
  const seen = await call('/api/cores?lamps=' + id); assert.deepEqual(seen.body, { total: 3, days: { '2026-10-27': 1, '2026-10-26': 2 }, carried: [] });
  assert.equal(seen.headers.get('cache-control'), 'public, max-age=0, s-maxage=60, stale-while-revalidate=600');
  assert.equal((await light('A')).status, 400); assert.equal((await light('a', '2222222')).status, 404); assert.equal((await light('a', 'no-such-place')).status, 400);
  assert.equal((await call('/api/cores?lamps=no-such-place')).status, 404); assert.equal((await call('/api/cores?lamps=2222222')).status, 404);
  assert.deepEqual((await light('a', 'old-library')).body, { ok: true, total: 1, today: 1 });

  // A wish carried on from one of ours names it, in the language of the wish; ours names it back once it is on the wall.
  const on = await make({ name: 'Open it again', locale: 'en', from: 'old-library' });
  assert.deepEqual(on.core.from, { id: 'old-library', name: 'The old library', kind: 'stone' });
  assert.equal((await make({ locale: 'zh', from: 'old-library' })).core.from.name, '老图书馆');
  assert.deepEqual((await call('/api/cores?lamps=old-library')).body, { total: 1, days: { '2026-10-27': 1 }, carried: [] });
  await post({ op: 'set', id: on.core.id, key: on.key, state: 'asked' }); await desk('open', on.core.id);
  assert.deepEqual((await call('/api/cores?lamps=old-library')).body.carried, [{ id: on.core.id, name: 'Open it again' }]);
  // The address of a core is its only lock: what is not on the wall is not named by another page.
  const child = await make({ from: id }); assert.equal(child.core.from, null); assert.deepEqual((await get(id)).carried, []);
  for (const o of [child, { core: { id }, key }]) { await post({ op: 'set', id: o.core.id, key: o.key, state: 'asked' }); await desk('open', o.core.id); }
  assert.deepEqual((await get(child.core.id)).from, { id, name: 'A wish', kind: 'wish' }); assert.deepEqual((await get(id)).carried, [{ id: child.core.id, name: 'A wish' }]);
  assert.equal((await make({ from: 'gone-or-never-there' })).core.from, null, 'a wish is made all the same');
  let last; for (let i = 0; i < 9; i++) last = await light('c'); assert.equal(last.status, 429);
});

test('a wish comes true, or is laid down; a stone does not', async (t) => {
  const { h, post, make } = await library(t), { core: { id }, key } = await make(), set = async (o) => (await post({ op: 'set', id, key, ...o })).body;
  const done = await set({ done: 'true' }); assert.deepEqual([done.done, done.doneAt], ['true', '2026-10-26T12:00:00Z']);
  h.state.now += DAY; assert.equal((await set({ done: 'true' })).doneAt, '2026-10-26T12:00:00Z', 'the day does not move');
  const undone = await set({ done: null }); assert.deepEqual([undone.done, undone.doneAt], [null, null]); assert.equal((await set({ done: 'rest' })).done, 'rest');
  const stone = await make({ kind: 'stone', sort: 'time', name: 'School days' }); assert.equal((await post({ op: 'set', id: stone.core.id, key: stone.key, done: 'true' })).status, 400);
});

test('three reports from three addresses hide a core until a person has read it', async (t) => {
  const { post, put, call, make, desk } = await library(t), { core: { id }, key } = await make({ name: 'Reported' }), blob = (await put(id, jpeg(), { key })).body.blob;
  await post({ op: 'layer', id, key, words: 'with a picture', files: [{ blob, name: 'p.jpg' }] });
  const report = (n, why = 'because') => post({ op: 'report', id, why }, '192.0.2.' + n), status = async (path, k) => (await call(path, { key: k })).status;
  for (const n of [1, 1, 1, 2, 2]) assert.deepEqual((await report(n)).body, { ok: true });
  assert.equal(await status('/api/cores?id=' + id), 200, 'one address is one voice');
  assert.equal((await report(3)).status, 200);
  const doors = [`/api/cores?id=${id}`, `/api/cores?lamps=${id}`, `/api/cores?key-check=${id}`, `/api/blob?c=${id}&b=${blob}`, `/api/core-zip?id=${id}`, `/c/${id}.git/info/refs`];
  for (const d of doors) { const r = await call(d); assert.equal(r.status, 404, d); assert.equal(r.headers.get('cache-control'), 'no-store', d); }
  assert.equal((await post({ op: 'lamp', id, device: 'a'.repeat(32) })).status, 404); assert.equal((await post({ op: 'offer', id, words: 'x' })).status, 404); assert.equal((await post({ op: 'layer', id, key: 'x'.repeat(32), words: 'x' })).status, 404);
  // Its owner still sees it and can take it away, but not change it.
  const own = await call('/api/cores?id=' + id, { key }); assert.deepEqual([own.status, own.body.state, own.headers.get('cache-control')], [200, 'hidden', 'private, no-store']);
  assert.equal(await status(`/api/blob?c=${id}&b=${blob}`, key), 200); assert.equal(await status(`/api/core-zip?id=${id}`, key), 200);
  assert.equal((await post({ op: 'layer', id, key, words: 'more' })).status, 409); assert.equal((await post({ op: 'set', id, key, state: 'link' })).status, 409);
  assert.match(await desk('list'), new RegExp(`REPORTED ×3, hidden +${id}`)); assert.match(await desk('show', id), /report 2026-10-26: because/);
  assert.match(await desk('unhide', id), /is now link/);
  assert.equal(await status('/api/cores?id=' + id), 200);
  await report(1); await report(4); await report(5); assert.equal(await status('/api/cores?id=' + id), 200, 'what has been read counts no longer');
  await report(6); assert.equal(await status('/api/cores?id=' + id), 404);
  await desk('unhide', id); await desk('hide', id); assert.equal(await status('/api/cores?id=' + id), 404); assert.equal((await post({ op: 'drop', id, key })).status, 200, 'the owner may always take it out');
});

test('taken out: 410 from then on, its files freed, those of others untouched', async (t) => {
  const { post, put, call, make, store } = await library(t), a = await make({ name: 'To be taken out' }), b = await make(), shared = jpeg({ salt: 'shared' }), alone = jpeg({ salt: 'alone' });
  for (const [c, list] of [[a, [shared, alone]], [b, [shared]]]) {
    const files = []; for (const f of list) files.push({ blob: (await put(c.core.id, f, { key: c.key })).body.blob, name: 'p.jpg' });
    assert.equal((await post({ op: 'layer', id: c.core.id, key: c.key, words: 'two pictures', files })).status, 200);
  }
  await post({ op: 'offer', id: a.core.id, words: 'waits' }); await post({ op: 'lamp', id: a.core.id, device: 'a'.repeat(32) });
  const before = await store.stats(), id = a.core.id;
  assert.deepEqual((await post({ op: 'drop', id, key: a.key })).body, { ok: true });
  const after = await store.stats(); assert.equal(before.bytes - after.bytes, shared.length + alone.length); assert.equal(after.bytes, shared.length); assert.equal(after.offers, 0); assert.equal(after.lamps, 0);
  assert.equal((await call(`/api/blob?c=${b.core.id}&b=${engine.blobId(shared)}`)).status, 200); assert.equal((await call(`/api/blob?c=${id}&b=${engine.blobId(alone)}`)).status, 404);
  for (const path of [`/api/cores?id=${id}`, `/api/cores?lamps=${id}`, `/api/cores?key-check=${id}`, `/api/core-zip?id=${id}`]) assert.equal((await call(path, { key: a.key })).status, 410, path);
  for (const o of [{ op: 'layer', words: 'x' }, { op: 'drop' }, { op: 'offer', words: 'x' }, { op: 'report' }, { op: 'lamp', device: 'a'.repeat(32) }]) assert.equal((await post({ ...o, id, key: a.key })).status, 410, o.op);
  assert.equal((await put(id, jpeg(), { key: a.key })).status, 410); assert.equal((await call(`/c/${id}.git/HEAD`)).status, 404);
  assert.ok(!JSON.stringify(await store.whole(id)).includes('To be taken out'), 'no word of it is left');
});

test('walls show only what a person has read', async (t) => {
  const { h, post, put, call, make, desk } = await library(t, { CL_CORES_NEW_PER_DAY: '100' }), wall = async (q) => (await call('/api/cores?wall=' + q)).body;
  const s = await make({ kind: 'stone', sort: 'work', name: 'Unfinished', line: 'Half a bridge' }), id = s.core.id, blob = (await put(id, jpeg({ w: 800, h: 600 }), { key: s.key })).body.blob;
  await post({ op: 'layer', id, key: s.key, words: 'a plan', files: [{ blob, name: 'plan.jpg' }] });
  await assert.rejects(desk('open', id), /has not asked/, 'nobody hangs up what its owner keeps to a link');
  await post({ op: 'set', id, key: s.key, state: 'asked' }); assert.deepEqual(await wall('stone'), { cores: [], next: null });
  assert.match(await desk(), new RegExp(`ASKED +${id}  stone/work`));
  const shown = await desk('show', id); assert.match(shown, /Half a bridge/); assert.match(shown, /800×600/);
  await assert.rejects(desk('open', id, '1234567'), /added since/); assert.match(await desk('open', ...shown.match(/open (\w+) (\w+)$/).slice(1)), /now open/);
  const [card] = (await wall('stone&sort=work')).cores;
  assert.deepEqual(card, { id, kind: 'stone', sort: 'work', name: 'Unfinished', line: 'Half a bridge', born: null, died: null, done: null, doneAt: null, created: '2026-10-26T12:00:00Z', count: 2, lamps: 0, cover: { blob, type: 'image/jpeg', w: 800, h: 600 } });
  assert.deepEqual((await wall('stone&sort=person')).cores, []); assert.deepEqual((await wall('wish')).cores, []);
  // New words on a core that hangs already are on its own page at once, on the wall only when they have been read.
  await post({ op: 'line', id, key: s.key, name: 'Something else', line: '' });
  assert.equal((await wall('stone')).cores[0].name, 'Unfinished'); assert.match(await desk('list'), new RegExp(`CHANGED \\+1 +${id}`));
  await desk('open', id); assert.equal((await wall('stone')).cores[0].name, 'Something else');
  assert.equal((await post({ op: 'set', id, key: s.key, state: 'asked' })).body.state, 'open', 'asking twice does not take it down');
  await desk('back', id); assert.deepEqual((await wall('stone')).cores, []); await post({ op: 'set', id, key: s.key, state: 'asked' }); await desk('open', id);
  assert.equal((await post({ op: 'set', id, key: s.key, state: 'link' })).body.state, 'link'); assert.deepEqual((await wall('stone')).cores, []);

  const ids = []; for (let i = 0; i < 30; i++) { h.state.now += 1000; const c = await make({ name: 'w' + i }, '203.0.113.200'); ids.unshift(c.core.id); await post({ op: 'set', id: c.core.id, key: c.key, state: 'asked' }); await desk('open', c.core.id); }
  const first = await wall('wish'), second = await wall('wish&page=2');
  assert.deepEqual([first.cores.length, first.next, second.cores.length, second.next], [24, 2, 6, null]); assert.deepEqual([...first.cores, ...second.cores].map((c) => c.id), ids, 'newest first');
  for (const bad of ['stones', 'wish&sort=person', 'stone&sort=x', 'wish&page=0', 'wish&page=x', 'wish&page=1&page=2']) assert.equal((await call('/api/cores?wall=' + bad)).status, 400, bad);
  assert.match((await call('/api/cores?wall=wish')).headers.get('cache-control'), /s-maxage=300$/); assert.equal((await call('/api/cores?wall=wish')).headers.get('x-robots-tag'), 'noindex');
});

test('the keeper’s desk prints no hashes and counts only what is there', async (t) => {
  const { post, put, make, desk, store } = await library(t), { core: { id }, key } = await make({ by: 'Me' }), blob = (await put(id, jpeg(), { key })).body.blob;
  await post({ op: 'layer', id, key, words: 'line one\nline two', files: [{ blob, name: 'p.jpg' }] }); await post({ op: 'offer', id, words: 'an offer', by: 'You' }, '192.0.2.4'); await post({ op: 'report', id, why: 'why not' }, '192.0.2.5');
  const dir = mkdtempSync(join(tmpdir(), 'coldlib-desk-'));
  const all = [await desk('list'), await desk('show', id, dir), await desk('offers'), await desk('stats'), await desk('hide', id), await desk('list'), await desk('unhide', id)].join('\n'), row = await store.core(id);
  assert.ok(!all.includes(row.keyHash) && !all.includes(key) && !/\b[0-9a-f]{32,}\b/.test(all), all);
  assert.match(all, /line two/); assert.match(all, /an offer/); assert.match(all, /report 2026-10-26: why not/); assert.match(all, /1 files, \d+ B \(0 B not in a layer yet\)/); assert.match(all, /1 offers waiting, 0 lamps, 1 reports not read/);
  assert.deepEqual(readdirSync(join(dir, `cold-library-${id}`)).sort(), ['0002-1.jpg', '0002.md', 'README.md', 'history.txt', 'open-me.html']);
  for (const args of [['show'], ['show', 'nope'], ['wipe', id], ['open', id], ['unhide', id], ['show', '2222222']]) await assert.rejects(desk(...args), args.join(' '));
});

test('words that sound like trouble are met with help, and nothing is kept', async (t) => {
  const { post, put, make, get, store } = await library(t), { core: { id }, key } = await make();
  for (const words of ['我不想活了', '想 死', 'i want to die', 'KMS']) {
    for (const o of [{ op: 'layer', id, key, words }, { op: 'offer', id, words }, { op: 'line', id, key, name: 'x', line: words }, { op: 'new', kind: 'wish', name: words }, { op: 'new', kind: 'wish', name: 'x', first: { words } }]) {
      const r = await post(o, '192.0.2.99'); assert.deepEqual([r.status, r.body.care], [422, true], `${o.op}: ${words}`); assert.ok(r.body.message);
    }
    assert.deepEqual([(await put(id, words + '\n', { key })).status], [422], 'a note in a file is still a note');
  }
  assert.equal((await put(id, '自杀'.padEnd(5000, '书'), { key })).status, 200, 'a book may speak of anything');
  assert.equal((await get(id)).count, 1); assert.equal((await store.waiting(id)).length, 0); assert.equal((await store.stats()).states.reduce((n, s) => n + s.cores, 0), 1);
  assert.equal((await post({ op: 'layer', id, key, words: '想死你了，累死了' })).status, 200);
  // One set of words in three places: the two scripts in the browser, and this.
  const source = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), pattern = (s, name) => s.match(new RegExp(`${name} = (/.+/);`))[1];
  for (const name of ['HARM_ZH', 'HARM_EN']) assert.equal(new Set(['api/_lib/cores.js', 'site/public/assets/js/forever.js', 'site/public/assets/js/eternal-room.js'].map((f) => pattern(source(f), name))).size, 1, name);
});

test('the bytes come back as they were, inert, and in pieces for players', async (t) => {
  const { post, put, call, make } = await library(t), { core: { id }, key } = await make(), page = 'just text <script>alert(1)</script>';
  const files = []; for (const b of [mp3(), page]) files.push({ blob: (await put(id, b, { key })).body.blob, name: 'x.html' });
  assert.equal((await call(`/api/blob?c=${id}&b=${files[0].blob}`)).status, 404, 'not before it is in a layer');
  await post({ op: 'layer', id, key, files });
  const [sound, text] = files.map((f) => `/api/blob?c=${id}&b=${f.blob}`), whole = await call(sound), said = await call(text);
  assert.deepEqual(whole.data, mp3()); assert.equal(said.data.toString(), page);
  for (const [r, type] of [[whole, 'audio/mpeg'], [said, 'text/plain; charset=utf-8']]) assert.deepEqual(['content-type', 'x-content-type-options', 'content-security-policy', 'cache-control'].map((k) => r.headers.get(k)), [type, 'nosniff', "default-src 'none'; sandbox", 'private, max-age=86400']);
  const piece = async (range) => { const r = await call(sound, { headers: { range } }); return [r.status, r.headers.get('content-range'), r.data.length]; }, size = mp3().length;
  assert.deepEqual(await piece('bytes=0-1'), [206, `bytes 0-1/${size}`, 2]); assert.deepEqual(await piece('bytes=100-'), [206, `bytes 100-${size - 1}/${size}`, size - 100]); assert.deepEqual(await piece('bytes=-10'), [206, `bytes ${size - 10}-${size - 1}/${size}`, 10]);
  assert.equal((await call(sound, { headers: { range: 'bytes=9999-' } })).status, 416); assert.equal((await piece('lines=1-2'))[0], 200); assert.equal(whole.headers.get('vary'), 'range', 'a shared cache must not answer a piece with the whole');
  const head = await call(sound, { method: 'HEAD' }); assert.deepEqual([head.status, head.headers.get('content-length'), head.data.length], [200, String(size), 0]);
  for (const bad of ['', '?c=' + id, `?c=${id}&b=x`, `?c=2222222&b=${files[0].blob}`, `?c=${id}&b=${'a'.repeat(40)}`]) assert.equal((await call('/api/blob' + bad)).status, 404, bad);
  assert.equal((await call('/api/blob?c=' + id, { method: 'PUT' })).status, 405); assert.equal((await call('/api/cores', { method: 'DELETE' })).status, 405); assert.equal((await call('/api/cores')).status, 404);
  const elsewhere = await call('/api/cores', { method: 'POST', body: JSON.stringify({ op: 'report', id }), headers: { 'content-type': 'text/plain', 'sec-fetch-site': 'cross-site' } }); assert.equal(elsewhere.status, 403, 'another site cannot report through its visitors');
});

/* ---------- git and zip ---------- */
const quiet = (home) => ({ PATH: process.env.PATH, HOME: home, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_TERMINAL_PROMPT: '0', no_proxy: '*' });
async function clone(url) {
  const home = mkdtempSync(join(tmpdir(), 'coldlib-clone-')), dir = join(home, 'core'), git = async (...args) => (await run('git', args, { env: quiet(home) })).stdout;
  await git('clone', '-q', url, dir);
  assert.equal(await git('-C', dir, 'fsck', '--strict', '--full'), '');
  return { dir, git: (...args) => git('-C', dir, ...args), log: async (format) => (await git('-C', dir, 'log', '--format=' + format)).trimEnd().split('\n') };
}

test('git clone gives the real history, with the ids the page shows', async (t) => {
  const { h, base, post, put, call, make } = await library(t);
  const { core: { id }, key } = await make({ locale: 'zh', kind: 'stone', sort: 'animal', name: '豆包', line: '一只猫', born: '2009', died: '2024-11-03', by: '阿 "明"' }), sound = mp3(), picture = jpeg({ salt: 'cat' });
  const files = [{ blob: (await put(id, picture, { key })).body.blob, name: 'a.jpg' }, { blob: (await put(id, sound, { key })).body.blob, name: 'b.mp3' }];
  h.state.now += 61500; await post({ op: 'layer', id, key, words: '\n第一次见它\n\n下着雨。', day: '1969-07-20', files }); h.state.now += 61000; await post({ op: 'layer', id, key, files: files.slice(0, 1) });
  await post({ op: 'offer', id, words: 'Day: is a word too\n<b>&', by: null }, '192.0.2.4'); const [o] = (await call('/api/cores?key-check=' + id, { key })).body.waiting;
  await post({ op: 'take', id, key, offer: o.id, yes: true }); await post({ op: 'line', id, key, name: '豆包', line: '两只猫', born: '2009', died: '2024-11-03' });
  const core = (await call('/api/cores?id=' + id)).body, c = await clone(`${base}/c/${id}.git`);
  assert.equal(core.count, 5);
  assert.deepEqual(await c.log('%H'), core.layers.map((l) => l.sha)); assert.equal((await c.git('rev-parse', 'main')).trim(), core.head);
  assert.deepEqual(await c.log('%an|%ae|%at|%cn|%s|%(trailers:key=Day,valueonly,separator=%x2C)'), [
    `阿 "明"|core@coldlibrary.com|${Date.parse(core.layers[0].at) / 1000}|阿 "明"|豆包|`, `无名|core@coldlibrary.com|${Date.parse(core.layers[1].at) / 1000}|无名|Day: is a word too|`, `阿 "明"|core@coldlibrary.com|${Date.parse(core.layers[2].at) / 1000}|阿 "明"|+1 file|`,
    `阿 "明"|core@coldlibrary.com|${Date.parse(core.layers[3].at) / 1000}|阿 "明"|第一次见它|1969-07-20`, `阿 "明"|core@coldlibrary.com|${Date.parse(core.created) / 1000}|阿 "明"|豆包|`]);
  assert.deepEqual(readdirSync(c.dir).filter((f) => f !== '.git').sort(), ['0002-1.jpg', '0002-2.mp3', '0002.md', '0003-1.jpg', '0004.md', 'README.md']);
  assert.deepEqual(readFileSync(join(c.dir, '0002-1.jpg')), picture); assert.deepEqual(readFileSync(join(c.dir, '0002-2.mp3')), sound);
  assert.equal(readFileSync(join(c.dir, 'README.md'), 'utf8'), '# 豆包\n\n两只猫\n\n2009 – 2024-11-03\n'); assert.equal(await c.git('show', 'main~4:README.md'), '# 豆包\n\n一只猫\n\n2009 – 2024-11-03\n');
  assert.equal(readFileSync(join(c.dir, '0002.md'), 'utf8'), 'Day: 1969-07-20\nBy: 阿 "明"\n\n第一次见它\n\n下着雨。\n');
  assert.equal((await run('git', ['hash-object', join(c.dir, '0002-1.jpg')])).stdout.trim(), files[0].blob, 'the name of a file is git’s own');
  // One letter below changes every id above it.
  const other = structuredClone(core); other.layers.find((l) => l.n === 2).words += '.';
  const ids = engine.gitLayers(core).map((l) => l.sha), changed = engine.gitLayers(other).map((l) => l.sha);
  assert.deepEqual(ids, core.layers.map((l) => l.sha).reverse()); assert.deepEqual(ids.map((x, i) => x === changed[i]), [true, false, false, false, false]);
  // A pull brings the next layer, and what git asks for on the way is answered plainly.
  h.state.now += 61000; await post({ op: 'layer', id, key, words: '又一层' }); await c.git('pull', '-q'); assert.equal((await c.log('%s'))[0], '又一层');
  assert.equal((await call(`/c/${id}.git/objects/info/packs`)).status, 404); assert.equal((await call(`/c/${id}.git/objects/aa/${'b'.repeat(38)}`)).status, 404); assert.equal((await call('/c/2222222.git/HEAD')).status, 404); assert.equal((await call('/c/%2e%2e.git/HEAD')).status, 404);
  assert.deepEqual([(await call(`/c/${id}.git`)).status, (await call(`/c/${id}.git`)).headers.get('location')], [302, '/c/' + id]);
  assert.equal((await call(`/c/${id}.git/objects/${core.head.slice(0, 2)}/${core.head.slice(2)}`)).headers.get('cache-control'), 'no-store'); assert.equal((await call(`/c/${id}.git/info/refs`)).headers.get('cache-control'), 'no-store');
});

function unzip(b) { // name → bytes, by the directory at the end, every checksum compared
  const end = b.lastIndexOf('PK\x05\x06', undefined, 'latin1'), out = {};
  for (let i = b.readUInt32LE(end + 16), n = b.readUInt16LE(end + 10); n--;) {
    const len = b.readUInt16LE(i + 28), at = b.readUInt32LE(i + 42), start = at + 30 + b.readUInt16LE(at + 26), raw = b.subarray(start, start + b.readUInt32LE(i + 20)), data = b.readUInt16LE(i + 10) === 8 ? zlib.inflateRawSync(raw) : raw;
    assert.equal(b.readUInt32LE(at), 0x04034b50); assert.equal(data.length, b.readUInt32LE(i + 24)); if (zlib.crc32) assert.equal(crc32(data), b.readUInt32LE(i + 16));
    out[b.toString('utf8', i + 46, i + 46 + len)] = data; i += 46 + len;
  }
  return out;
}

test('the whole core as a zip, with a page that needs no library', async (t) => {
  const { post, put, call, make } = await library(t, { CL_CORES_ZIPS_PER_10_MINUTES: '2' }), evil = '</p><script>alert(1)</script>"&\'';
  const { core: { id }, key } = await make({ locale: 'zh', name: evil.slice(0, 40), line: evil, by: evil.slice(0, 24) }), big = jpeg({ salt: 'x'.repeat(300000) }), files = [];
  for (const b of [big, mp3(), '配方']) files.push({ blob: (await put(id, b, { key })).body.blob, name: '"><img src=x onerror=alert(1)>' });
  await post({ op: 'layer', id, key, words: evil + '\n第二行', day: '2001-02', files }); const core = (await post({ op: 'line', id, key, name: '新名字', line: '' })).body;
  const r = await call('/api/core-zip?id=' + id); assert.equal(r.status, 200);
  assert.deepEqual(['content-type', 'content-disposition', 'cache-control'].map((k) => r.headers.get(k)), ['application/zip', `attachment; filename="cold-library-${id}.zip"`, 'no-store']);
  const z = unzip(r.data), at = (name) => z[`cold-library-${id}/${name}`];
  assert.deepEqual(Object.keys(z).map((n) => n.split('/')[1]), ['README.md', '0002.md', '0002-1.jpg', '0002-2.mp3', '0002-3.txt', 'history.txt', 'open-me.html']);
  assert.deepEqual(at('0002-1.jpg'), big); assert.equal(at('README.md').toString(), '# 新名字\n');
  const history = at('history.txt').toString().replace('\ufeff', '').trimEnd().split('\n').map((l) => l.split('\t'));
  assert.deepEqual(history.map((l) => [l[0], l[1], l[2], l[3]]), core.layers.slice().reverse().map((l) => [String(l.n).padStart(4, '0'), l.sha, l.day || '-', l.at]));
  const page = at('open-me.html').toString(); assert.doesNotMatch(page, /<script|onerror=alert\(1\)>|<img src=x|https?:\/\/(?!coldlibrary\.com)/); assert.match(page, /<img src="0002-1\.jpg"/); assert.match(page, /<audio controls src="0002-2\.mp3">/); assert.match(page, /第 2 层/); assert.match(page, /&lt;script&gt;/);
  assert.equal((await call('/api/core-zip?id=2222222')).status, 404); assert.equal((await call('/api/core-zip?id=' + id, { method: 'HEAD' })).status, 200); assert.equal((await call('/api/core-zip?id=' + id)).status, 429);
});

test('the library’s own cores: real ids at build time, and a repository made of plain files', async (t) => {
  const own = { id: 'alexandria', kind: 'stone', sort: 'thing', name: { zh: '亚历山大图书馆', en: 'The Library of Alexandria' }, line: { zh: '没有人知道是哪一天没的。', en: 'Nobody knows the day it ended.' }, born: '-0283', died: null, circa: { born: true }, created: '2026-12-30T00:00:00Z',
    layers: [{ n: 1, at: '2026-12-30T00:00:00Z', day: '-0283', words: { zh: '建起来了。\n第二行', en: 'It was built.' }, sources: [{ title: 'A source', url: 'https://example.org/a?b=1&c=2' }], files: [], readme: true, by: null },
      { n: 2, at: '2026-12-30T00:00:00Z', day: null, words: { zh: '没有了。', en: 'It was gone.' }, sources: [], files: [{ name: 'p.jpg', type: 'image/jpeg', w: 640, h: 480, bytes: jpeg() }] }] };
  const a = engine.houseLayers(own);
  assert.deepEqual(engine.houseLayers(own).layers, a.layers); assert.ok(a.layers.every((l) => /^[0-9a-f]{40}$/.test(l.sha)));
  assert.throws(() => engine.houseLayers({ ...own, layers: [{ ...own.layers[0], files: [{ name: 'x.jpg', type: 'image/jpeg' }] }] }), /without its bytes/);
  assert.ok(Object.keys(a.files).every((k) => /^alexandria(?:\.zip|\.git\/(?:HEAD|info\/refs|objects\/[0-9a-f]{2}\/[0-9a-f]{38}))$/.test(k))); assert.ok(Object.values(a.files).every(Buffer.isBuffer));
  const server = createServer((req, res) => { const f = a.files[req.url.replace(/^\/c\//, '').replace(/\?.*/, '')]; res.writeHead(f ? 200 : 404); res.end(f); }); server.listen(0, '127.0.0.1'); await once(server, 'listening'); t.after(() => { server.close(); server.closeAllConnections(); });
  const c = await clone(`http://127.0.0.1:${server.address().port}/c/alexandria.git`);
  assert.deepEqual(await c.log('%H|%an <%ae>|%s'), [`${a.layers[1].sha}|Cold Library <core@coldlibrary.com>|没有了。 / It was gone.`, `${a.layers[0].sha}|Cold Library <core@coldlibrary.com>|建起来了。 / It was built.`]);
  assert.equal(readFileSync(join(c.dir, 'README.md'), 'utf8'), '# 亚历山大图书馆 / The Library of Alexandria\n\n没有人知道是哪一天没的。\n\nNobody knows the day it ended.\n\nc. 283 BCE –\n');
  assert.equal(readFileSync(join(c.dir, '0001.md'), 'utf8'), 'Day: -0283\n\n建起来了。\n第二行\n\nIt was built.\n\nSources:\n- A source https://example.org/a?b=1&c=2\n');
  const z = unzip(a.files['alexandria.zip']); assert.deepEqual(Object.keys(z).map((n) => n.split('/')[1]), ['README.md', '0001.md', '0002.md', '0002-1.jpg', 'history.txt', 'open-me.html']); assert.match(z['cold-library-alexandria/open-me.html'].toString(), /第 2 层 · Layer 2/);
});

test('the names of the library’s own cores never look like a random id', () => {
  let house = {}; try { house = JSON.parse(readFileSync(new URL('../api/_lib/core-ids.json', import.meta.url), 'utf8')); } catch { /* not built yet */ }
  for (const [slug, c] of Object.entries(house)) { assert.match(slug, /^[a-z0-9-]{3,32}$/); assert.doesNotMatch(slug, engine.ID, slug); assert.ok(['wish', 'stone'].includes(c.kind) && c.name.zh && c.name.en, slug); }
  for (let i = 0; i < 200; i++) assert.match(engine.newId(), engine.ID);
});

test('getCore, for the page on the server', async (t) => {
  const { h, make, post, desk, get } = await library(t), { getCore } = await h.load('api/_lib/cores-store.js'), { core: { id }, key } = await make();
  assert.deepEqual(JSON.parse(JSON.stringify(await getCore(id))), await get(id));
  for (const none of ['2222222', '', 'x', undefined, null, 7, ['k7m2q9x']]) assert.equal(await getCore(none), null);
  await desk('hide', id); assert.equal(await getCore(id), null); await desk('unhide', id); await post({ op: 'drop', id, key }); assert.deepEqual({ ...(await getCore(id)) }, { gone: true });
});

test('without a database everything says so, and the memory store never runs on the real site', async () => {
  const h = await harness({ DATABASE_URL: '', CL_CORES_MEMORY: '1', VERCEL: '1' }), store = (await h.load('api/_lib/cores-store.js')).coresStore();
  await assert.rejects(store.core('k7m2q9x'), /no database/); await assert.rejects(store.allow('x', 1), /no database/);
});

test('the tables, the rewrites and the microphone', () => {
  const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), tidy = (s) => s.toLowerCase().replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim();
  const made = [...read('api/_lib/cores-store.js').matchAll(/sql`(create (?:table|index)[^`]+)`/g)].map((m) => tidy(m[1])), written = tidy(read('migrations/20261230_cores.sql')).split(';').map((s) => s.trim()).filter((s) => s.startsWith('create'));
  assert.equal(made.length, 10); assert.deepEqual(made, written, 'migrations/20261230_cores.sql is the same as the code');
  assert.doesNotMatch(tidy(read('migrations/20261230_cores.sql')), /\b(drop|delete|truncate|alter)\b/);
  const v = JSON.parse(read('vercel.json'));
  assert.deepEqual(v.rewrites.map((r) => [r.source, r.destination]), [['/c/:id.git/:path*', '/api/core-git?id=:id&path=:path*'], ['/c/:id', '/api/c?id=:id'], ['/en/c/:id', '/api/c?id=:id&lang=en']]);
  const policy = (source) => v.headers.find((r) => r.source === source).headers.find((x) => x.key === 'Permissions-Policy').value;
  assert.equal(v.headers[0].source, '/(.*)'); assert.match(policy('/(.*)'), /microphone=\(\)/); for (const s of ['/new', '/en/new', '/c/(.*)', '/en/c/(.*)']) assert.equal(policy(s), policy('/(.*)').replace('microphone=()', 'microphone=(self)'), s);
});

test('taken away means gone: a shared cache keeps nothing that only has a link, and what is on the wall for minutes', async (t) => {
  const { post, put, make, call, desk } = await library(t), { core: { id }, key } = await make(), pic = (await put(id, jpeg({ w: 40, h: 30 }), { key })).body.blob;
  const { head } = (await post({ op: 'layer', id, key, files: [{ blob: pic }] })).body, doors = [`/api/cores?id=${id}`, `/api/blob?c=${id}&b=${pic}`, `/c/${id}.git/HEAD`, `/c/${id}.git/info/refs`, `/c/${id}.git/objects/${head.slice(0, 2)}/${head.slice(2)}`];
  for (const d of doors) { const r = await call(d); assert.equal(r.status, 200, d); assert.match(r.headers.get('cache-control'), /no-store|^private/, d); }
  await post({ op: 'set', id, key, state: 'asked' }); await desk('open', id);
  for (const d of doors) { const c = (await call(d)).headers.get('cache-control'), s = /s-maxage=(\d+)$/.exec(c); assert.ok(/no-store/.test(c) || (s && +s[1] <= 600), `${d}: ${c}`); }
});

test('the host packs a data file only where it sees a plain require() of it', () => {
  const api = new URL('../api/', import.meta.url);
  for (const f of readdirSync(api, { recursive: true })) if (String(f).endsWith('.js')) assert.doesNotMatch(readFileSync(new URL(String(f), api), 'utf8'), /createRequire\(import\.meta\.url\)\(/, String(f));
});

test('the keeper can delete for good, but only what is hidden already', async (t) => {
  const { post, make, call, desk } = await library(t), { core: { id }, key } = await make();
  await post({ op: 'layer', id, key, words: 'x' });
  await assert.rejects(desk('drop', id), /hide it first/); await desk('hide', id);
  assert.match(await desk('drop', id), /is deleted/); assert.equal((await call('/api/cores?id=' + id)).status, 410);
  await assert.rejects(desk('show', id), /nothing is left/);
});

test('the box that opens inside a wish colours itself, not the shelves, whose rows carry data-form as well', () => {
  const css = readFileSync(new URL('../site/src/css/76-core.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const named = [...css.matchAll(/[^{}]*\[data-form\][^{}]*(?=\{)/g)].flatMap((m) => m[0].split(',')).filter((x) => x.includes('[data-form]'));
  assert.ok(named.length); for (const x of named) assert.match(x.trim(), /^\.co-ice\b/);
});
