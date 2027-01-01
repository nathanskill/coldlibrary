// The whole library as one zip (/cold-library.zip, site/src/seed.mjs). The words inside promise that it opens again without pictures and fonts.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { makeSeed } from '../site/src/seed.mjs';
import { loadCores } from '../site/src/cores.mjs';

const root = new URL('..', import.meta.url).pathname;
// Just enough of a zip reader: the list at the end of the file, then each file by its place.
function unpack(z) {
  const out = []; let at = z.readUInt32LE(z.length - 6);
  for (let n = z.readUInt16LE(z.length - 12); n; n--) {
    const len = z.readUInt16LE(at + 28), from = z.readUInt32LE(at + 42), body = from + 30 + z.readUInt16LE(from + 26) + z.readUInt16LE(from + 28);
    out.push({ name: z.toString('utf8', at + 46, at + 46 + len), host: z[at + 5], flags: z.readUInt16LE(at + 8), mode: z.readUInt32LE(at + 38) >>> 16, data: inflateRawSync(z.subarray(body, body + z.readUInt32LE(at + 20))) });
    at += 46 + len + z.readUInt16LE(at + 30) + z.readUInt16LE(at + 32);
  }
  return out;
}
const folder = (t) => { const dir = mkdtempSync(join(tmpdir(), 'cold-library-test-')); t.after(() => rmSync(dir, { recursive: true, force: true })); return dir; };
const files = unpack(makeSeed(root));

test('seed: unpacked, without one picture or font in it, the library opens again', (t) => {
  assert.deepEqual(files.filter((f) => /\.(jpe?g|png|webp|avif|woff2?|ttf|otf)$/i.test(f.name)).map((f) => f.name), []);
  const dir = folder(t), home = join(dir, 'cold-library'), env = { ...process.env }; delete env.CL_DIST;
  for (const f of files) { assert.ok(f.name.startsWith('cold-library/') && !f.name.includes('..'), f.name); mkdirSync(dirname(join(dir, f.name)), { recursive: true }); writeFileSync(join(dir, f.name), f.data); }
  const r = spawnSync(process.execPath, ['site/build.mjs'], { cwd: home, env, encoding: 'utf8' }); // the one command the words inside give
  assert.equal(r.status, 0, r.stderr.slice(-600));
  for (const p of ['index', 'en', 'new', 'c/martha', 'send-out/titan', 'open-stacks', 'exhibition/2027-01']) assert.ok(existsSync(join(home, 'site/dist', p + '.html')), p);
});

test('seed: every name is marked as Unix and UTF-8 with the rights of a plain file, so that `unzip` keeps the Chinese ones', () => {
  assert.ok(files.some((f) => f.name === 'cold-library/00-读我-READ-ME-FIRST.txt'));
  for (const f of files) assert.deepEqual([f.host, f.flags & 0x800, f.mode], [3, 0x800, 0o100644], f.name);
});

test('cores: in the library itself a picture that is missing still stops the build', async (t) => {
  const dir = folder(t);
  for (const d of ['catalog', 'api']) symlinkSync(join(root, d), join(dir, d)); // everything but the pictures
  await assert.rejects(loadCores(dir), /came without its bytes/);
});
