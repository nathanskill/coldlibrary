// Read-only checks of a completed static build. No browser or network required.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(process.argv[2] || 'site/dist');
const files = new Set(), pageIds = new Map();
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, e.name);
    if (e.isDirectory()) walk(path);
    else if (e.isFile()) files.add(path);
  }
}
walk(root);
const redirects = new Set((JSON.parse(readFileSync('vercel.json', 'utf8')).redirects || []).map((r) => r.source));
const anchors = [], failures = [];
let references = 0;
for (const path of files) {
  if (!path.endsWith('.html')) continue;
  const html = readFileSync(path, 'utf8');
  const local = '/' + relative(root, path).replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
  pageIds.set(path, new Set([...html.matchAll(/\sid="([^"]*)"/g)].map((m) => decode(m[1]))));
  for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const value = decode(m[1]);
    if (!value || /^(?:mailto:|tel:|data:|javascript:)/i.test(value)) continue;
    const url = new URL(value, 'https://coldlibrary.com' + local);
    if (url.origin !== 'https://coldlibrary.com') continue;
    references++;
    const plain = join(root, decodeURIComponent(url.pathname));
    const target = [plain, plain + '.html', join(plain, 'index.html')].find((f) => files.has(f));
    if (!target && !redirects.has(url.pathname)) failures.push(`${local}: missing ${url.pathname}`);
    if (target?.endsWith('.html') && url.hash) {
      anchors.push({ target, id: decodeURIComponent(url.hash.slice(1)), from: local, link: url.pathname + url.hash });
    }
  }
}
for (const a of anchors) if (!pageIds.get(a.target).has(a.id)) failures.push(`${a.from}: missing anchor ${a.link}`);
for (const problem of failures.slice(0, 30)) console.error(problem);
assert.equal(failures.length, 0, 'broken internal references');
console.log(`${pageIds.size} HTML files, ${references} internal references: all targets and anchors resolve`);
