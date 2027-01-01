// The seed: the whole library's words and the code that opens it, as one zip. Anyone holding a copy can open the
// library again (README inside). Zero dependencies: a plain zip writer over zlib. Pictures and fonts are left out to
// keep it small; the site builds without them.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import * as zlib from 'node:zlib';

const TABLE = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = zlib.crc32 || ((b) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; });
const TAKE = ['catalog', 'site/src', 'site/public/assets/js', 'site/public/assets/site.js', 'site/public/assets/vault.js', 'site/public/favicon.svg', 'site/build.mjs', 'site/dev.mjs', 'tools', 'spec', 'docs', 'skills', 'cli', 'api/_lib/rate-ids.json', 'AGENTS.md', 'README.md', 'README.zh.md', 'LICENSE', 'package.json', 'vercel.json'];
const TEXT = /\.(json|md|txt|mjs|js|css|py|html|svg|toml|sol|yml|yaml|cfg)$|(^|\/)LICENSE$/;

const README = `冷冻图书馆 Cold Library
https://coldlibrary.com

你手里的这个文件，是整座馆的字。只要还有人留着一份，馆就没有关门。
This file holds every word in the library. As long as someone keeps a copy, the library has not closed.

怎么重新开馆
1. 解开这个文件。
2. 装好 Node.js（20 或更新），在这个文件夹里运行：node site/build.mjs
3. site/dist 里就是整个网站，放到任何地方都能开。
4. 图和字体没有放进来，没有它们也能开。
不会用电脑也没关系：catalog 文件夹里是书的原文和译文，用什么打开都能读，抄下来也算。

How to open the library again
1. Unpack this file.
2. With Node.js 20 or later, run in this folder: node site/build.mjs
3. site/dist is the whole website. Put it anywhere.
4. Pictures and fonts are not included. The library opens without them.
No computer? The folder "catalog" holds the texts and translations as plain text. Copying them by hand counts.

往后传的规矩
每二十年从头抄一遍，写在当时的人读得懂的东西上。抄错了不要紧，断了才要紧。
Every twenty years, copy it all again onto whatever people of that time can read. A mistake is not serious. A gap is.
`;

export function makeSeed(root) {
  const files = [];
  const walk = (rel) => {
    const abs = join(root, rel);
    if (!existsSync(abs)) return;
    if (statSync(abs).isDirectory()) { for (const n of readdirSync(abs).sort()) if (!n.startsWith('.') && n !== '__pycache__' && n !== 'node_modules') walk(rel + '/' + n); return; }
    if (TEXT.test(rel) && !/reference\/_/.test(rel)) files.push([rel, readFileSync(abs)]);
  };
  TAKE.forEach(walk);
  files.unshift(['00-读我-READ-ME-FIRST.txt', Buffer.from('\ufeff' + README, 'utf8')]);
  const parts = [], dir = [];
  let at = 0;
  for (const [name, data] of files) {
    const n = Buffer.from('cold-library/' + name, 'utf8'), z = zlib.deflateRawSync(data, { level: 9 }), crc = crc32(data) >>> 0;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(0x5c21, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46);
    // "Made on Unix", with the rights of a plain file: otherwise `unzip` on a Mac spoils the Chinese names and leaves those files out.
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x0314, 4); c.writeUInt32LE((0o100644 << 16) >>> 0, 38); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10); c.writeUInt16LE(0, 12); c.writeUInt16LE(0x5c21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, z); dir.push(c, n); at += 30 + n.length + z.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, d, e]);
}
