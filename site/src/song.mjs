// Cold Song 冷宋 and Cold Song Text (tools/cold-song.py): what each page sets in them, and the links to the cut files.
// D() is display type, S() is reading type. Both escape their text and register its characters.
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc } from './lib.mjs';

const HAN = /[　-〿㐀-䶿一-鿿豈-﫿＀-￯]/gu;
const pages = new Map();
let cur = null;
export const songPage = (key) => { cur = pages.get(key) || { d: new Set(), t: new Set() }; pages.set(key, cur); };
const add = (k, s) => { if (cur) for (const c of String(s ?? '').match(HAN) || []) cur[k].add(c); };
export const D = (s) => { add('d', s); return esc(s); };
export const S = (s) => { add('t', s); return esc(s); };

let cov = null;
function coverage(root) {
  if (cov) return cov;
  const f = join(root, 'site/public/assets/fonts/song/coverage.json');
  cov = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { css: {}, ui: { d: '', t: '' }, pages: {} };
  return cov;
}
// Pages share one file (ui) for the words every page needs; the rest is per page.
export function songHead(root, key) {
  const c = coverage(root), dir = join(root, 'site/public/assets/fonts/song');
  const link = (k) => { const f = (c.css || {})[k]; return f && existsSync(join(dir, f)) ? `<link rel="stylesheet" href="/assets/fonts/song/${f}">\n` : ''; };
  const p = pages.get(key), have = c.pages[key] || { d: '', t: '' };
  for (const k of ['d', 't']) {
    const miss = [...(p ? p[k] : [])].filter((x) => !have[k].includes(x) && !c.ui[k].includes(x));
    if (miss.length) console.warn(`[song] ${key}: ${miss.slice(0, 12).join('')}${miss.length > 12 ? '…' : ''} not cut yet (${k}); run python3 tools/cold-song.py and build again`);
  }
  return link('ui') + link(key);
}
// Characters on five or more pages belong to the shared file, except those only the daily pages use.
export function writeSongManifest(root) {
  const n = { d: new Map(), t: new Map() }, fixed = [...pages].filter(([k]) => !k.startsWith('page/'));
  for (const [, v] of fixed) for (const k of ['d', 't']) for (const c of v[k]) n[k].set(c, (n[k].get(c) || 0) + 1);
  const ui = { d: '', t: '' };
  for (const k of ['d', 't']) ui[k] = [...n[k]].filter(([, x]) => x >= 3).map(([c]) => c).sort().join('');
  const out = { ui, pages: Object.fromEntries([...pages].map(([k, v]) => [k, { d: [...v.d].sort().join(''), t: [...v.t].sort().join('') }])) };
  writeFileSync(join(root, 'site/song-manifest.json'), JSON.stringify(out) + '\n');
}
