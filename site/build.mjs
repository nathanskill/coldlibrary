// Build the static site: node site/build.mjs  →  site/dist/
// Zero dependencies. Chinese at / (the default since 2026-10-15), English at /en/.
//
// Page contract (every module that adds pages exports objects like this):
//   { slug, title: {en, zh} | (lang) => string, description: {en, zh} | (lang) => string,
//     render(lang, ctx) => html, bodyClass?: string | (lang) => string, fontKey?: string,
//     noindex?, image?, scripts?: ['reading', …] (files in /assets/js/), alternates?: true }
// Text set in the Chinese serif must go through serif()/addGlyphs() (lib.mjs) so its glyphs reach the font slicer.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, SITE, REPO, href, resetGlyphs, takeGlyphs } from './src/lib.mjs';
import { loadStacks } from './src/stacks.mjs';
import { PAGES, itemPage } from './src/pages.mjs';
import { workPages } from './src/stacks/work.mjs';
import { stackPages } from './src/stacks/lists.mjs';
import { fontHead, writeManifest } from './src/fonts.mjs';
import { emitOutputs } from './src/outputs.mjs';
import { checkStacks } from '../tools/stacks-check.mjs';
import { loadCatalog, rateIds, entryData } from './src/catalog.mjs';
import { ratePages } from './src/rate/pages.mjs';
import { loadReference, referencePages, referenceIndex } from './src/reference.mjs';
import { eternalRoomPage } from './src/eternal-room.mjs';
import { foreverPages, foreverChrome } from './src/forever.mjs';
import { songPage, songHead, writeSongManifest } from './src/song.mjs';
import { loadCores, corePages, writeShell } from './src/cores.mjs';
import { loadCalls, closesText, byDay } from './src/calls.mjs';
import { loadAccounts } from './src/accounts.mjs';
import { makeSeed } from './src/seed.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
// CL_DIST lets parallel builds write to their own folder; CL_NO_MANIFEST=1 skips writing site/cjk-manifest.json.
const dist = process.env.CL_DIST || join(here, 'dist');

function copyDir(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const s = join(src, name), d = join(dst, name);
    if (statSync(s).isDirectory()) copyDir(s, d); else copyFileSync(s, d);
  }
}

// ---- catalog ----
const projects = readdirSync(join(root, 'catalog/projects')).filter((f) => f.endsWith('.json')).sort()
  .map((f) => JSON.parse(readFileSync(join(root, 'catalog/projects', f), 'utf8')));

const items = readdirSync(join(root, 'catalog/items')).filter((f) => f.endsWith('.json')).sort()
  .map((f) => JSON.parse(readFileSync(join(root, 'catalog/items', f), 'utf8')));
for (const i of items) if (JSON.stringify(i).includes('"answer"')) throw new Error(`${i.id}: answers must never be published`);

const log = JSON.parse(readFileSync(join(root, 'catalog/log.json'), 'utf8'));
// Contract test count, counted from source so the homepage never claims a number by hand.
const testDir = join(root, 'contracts/test');
const tests = existsSync(testDir) ? readdirSync(testDir).filter((f) => f.endsWith('.sol')).map((f) => (readFileSync(join(testDir, f), 'utf8').match(/function test/g) || []).length).reduce((a, b) => a + b, 0) : 0;

// The Open Stacks: works, plates, shelves, trails, Claude's shelf, tags, house papers.
const open = loadStacks(root);
// The catalogue checker runs on every build, as a warning: content edits never block a deploy.
try { const r = checkStacks(root); const n = (r && (r.errors || r.problems) || []).length; const wn = (r && r.warnings || []).length; console.log(`stacks-check: ${n} problem(s), ${wn} warning(s)`); } catch (e) { console.warn('stacks-check could not run: ' + e.message); }
// The rated catalogue (2026-10-15): scores on works, book entries and albums.
const cat = loadCatalog(root, open);
// The Reference Room (2026-11-01): open resources on GitHub, written by tools/reference/collect.mjs.
const ref = loadReference(root);
// The whole library as one file (/cold-library.zip): every word, and the means to open it again.
const seed = makeSeed(root);
// What visitors put in, and the library's own first ones (2026-12-30, docs/cores.md).
const cores = await loadCores(root);
// What others are collecting, and what is always open (2027-01-01, catalog/calls).
const calls = loadCalls(root), accounts = loadAccounts(root);
const ctx = { root, projects, items, log, tests, open, cat, ref, seed, cores, calls, accounts };
// The API only accepts ids and people listed in api/_lib/rate-ids.json (tools/rate-ids.mjs writes it).
try {
  const want = JSON.stringify(rateIds(cat, open));
  const have = existsSync(join(root, 'api/_lib/rate-ids.json')) ? JSON.stringify(JSON.parse(readFileSync(join(root, 'api/_lib/rate-ids.json'), 'utf8'))) : '';
  if (want !== have) console.warn('rate-ids: api/_lib/rate-ids.json is out of date; run node tools/rate-ids.mjs');
} catch (e) { console.warn('rate-ids could not be checked: ' + e.message); }

const housePages = new Set([...PAGES, ...items.map(itemPage)]);
const all = [...housePages, ...stackPages(ctx), ...workPages(ctx), ...ratePages(ctx), ...referencePages(ctx), eternalRoomPage, ...foreverPages(ctx), ...corePages(ctx)];
const seen = new Set();
for (const p of all) { if (seen.has(p.slug)) throw new Error(`two pages claim the slug "${p.slug}"`); seen.add(p.slug); }

// ---- render ----
// Offline reviews may forbid deleting any files. Require a fresh output folder
// in that mode; never merge into stale output or remove a previous build.
if (process.env.CL_NO_CLEAN === '1') {
  if (existsSync(dist)) throw new Error('CL_NO_CLEAN needs a new CL_DIST directory');
} else rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
copyDir(join(here, 'public'), dist);

// One stylesheet, assembled from site/src/css/NN-*.css in name order (files starting with "_" are not shipped).
const cssDir = join(here, 'src/css');
const cssParts = readdirSync(cssDir).filter((f) => /^\d.*\.css$/.test(f)).sort();
// A conservative minifier: comments and layout whitespace only (spaces inside calc() and selectors are kept).
const minCss = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').replace(/\n+/g, '\n')
  .replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}').replace(/,\n/g, ',').replace(/\n/g, ' ').replace(/\s{2,}/g, ' ').trim() + '\n';
const cssAll = cssParts.map((f) => readFileSync(join(cssDir, f), 'utf8')).join('\n');
writeFileSync(join(dist, 'assets/site.css'), process.env.CL_CSS_PRETTY ? cssParts.map((f) => `/* ---- ${f} ---- */\n` + readFileSync(join(cssDir, f), 'utf8')).join('\n') : minCss(cssAll));

const pick = (v, lang) => (typeof v === 'function' ? v(lang) : typeof v === 'string' ? v : v && (v[lang] ?? v.en));
const urls = [];
const manifest = {};
let pages = 0;
for (const p of all) {
  for (const lang of p.langs || ['en', 'zh']) {
    resetGlyphs();
    if (p.frame) songPage(p.songKey);
    const body = p.render(lang, ctx);
    const chrome = p.frame ? foreverChrome(lang, p.slug) : null;
    const glyphs = takeGlyphs();
    const fontKey = p.fontKey || 'page:' + (p.slug || 'lobby');
    const merge = (key, g) => {
      const m = manifest[key] || (manifest[key] = { base: '', hant: '', hans: '', w600: '' });
      for (const k of Object.keys(m)) m[k] = [...new Set(m[k] + (g[k] || ''))].join('');
    };
    if (!p.frame) { merge(fontKey, glyphs); for (const [k, g] of Object.entries(glyphs.extra || {})) merge(k, g); }
    const html = layout({
      lang,
      slug: p.slug === '404' ? '' : p.slug,
      notFound: p.slug === '404',
      title: pick(p.title, lang),
      description: pick(p.description, lang),
      entity: p.entry && entryData(lang, p.entry),
      houseScripts: housePages.has(p),
      image: p.image && pick(p.image, lang),
      noindex: !!p.noindex,
      bodyClass: [p.frame ? 'fv' : '', pick(p.bodyClass, lang) || ''].filter(Boolean).join(' '),
      head: p.frame ? songHead(root, p.songKey) + (p.head || '') : fontHead(fontKey, glyphs, lang),
      chrome,
      scripts: p.scripts || [],
      alternates: p.alternates !== false,
      body,
    });
    let file;
    if (p.slug === '404') file = lang === 'zh' ? '404.html' : 'en/404.html';
    else if (p.slug === '') file = lang === 'zh' ? 'index.html' : 'en.html';
    else file = (lang === 'zh' ? '' : 'en/') + p.slug + '.html';
    const out = join(dist, file);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html);
    pages++;
    if (p.slug !== '404' && !p.noindex) urls.push(SITE + href(lang, p.slug));
  }
}
if (!process.env.CL_NO_MANIFEST) { writeManifest(manifest, root); writeSongManifest(root); writeShell(root, foreverChrome, cores); }
// The library's own cores as real git repositories and as zips, plain files: git clone https://coldlibrary.com/c/<slug>.git
for (const c of cores) if (c.git && c.git.files) for (const [name, data] of Object.entries(c.git.files)) { const f = join(dist, 'c', name); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, data); }
writeFileSync(join(dist, 'cold-library.zip'), seed);

// Every item as a file its owner can keep: public fields and ciphertext only, never answers.
mkdirSync(join(dist, 'items'), { recursive: true });
for (const i of items) writeFileSync(join(dist, 'items', i.id + '.json'), JSON.stringify(i, null, 2) + '\n');
writeFileSync(join(dist, 'items', 'index.json'), JSON.stringify(Object.fromEntries(items.map((i) => [i.id, (i.kind === 'exhibit' ? 'exhibits/' : 'plaques/') + i.slug]))) + '\n');

// Short catalogue URLs for citing and printing: /e/000001, /m/000001. Plain files, so every new item gets one.
for (const i of items) {
  const to = '/' + (i.kind === 'exhibit' ? 'exhibits/' : 'plaques/') + i.slug;
  const dir = join(dist, i.id[0].toLowerCase());
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, i.id.slice(2) + '.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${i.id} · Cold Library</title><link rel="canonical" href="${SITE}${to}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><p><a href="${to}">${i.id} →</a></p></body></html>\n`);
}

// Open Stacks outputs: .txt copies, search data, feeds, /s/ and /g/ short URLs, extra sitemap entries.
const extraUrls = emitOutputs(ctx, dist) || [];

// Search data for the Reference Room, read by reference.js on /reference.
if (ref.entries.length) { mkdirSync(join(dist, 'reference'), { recursive: true }); writeFileSync(join(dist, 'reference/index.json'), JSON.stringify(referenceIndex(ref)) + '\n'); }

writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls, ...extraUrls].map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
// llms.txt: what this site is, for language models (llmstxt.org). Counts come from the catalogue, so they never go stale.
writeFileSync(join(dist, 'llms.txt'), `# 冷冻图书馆 Cold Library

> A non-profit library at ${SITE} that means to stay open for a hundred million years. Anyone can put something in, without an account or a fee: make a wish (what has not happened yet) or raise a stone (what is over), then freeze pictures, voices and words into it one layer at a time. Each is a real git repository: old layers never change, and its owner can take all of it away. 一座打算开一亿年的非营利图书馆。谁都能放东西进来，不用注册，不收钱：许个愿，或者给走了的人、动物、关掉的网站立块碑，照片、录音、文字一层一层冻进去。每一份都是真的 git 仓库，旧的一层改不了，主人随时能整份取走。It never holds keys or money, and executes nothing. Chinese at /, English at /en/.

## What it gives 往外给的

- [Put something in 放进来](${SITE}/new): make a wish or raise a stone; the page it makes is at /c/<id>, and \`git clone ${SITE}/c/<id>.git\` gives all of it.
- [Send something out 送出去](${SITE}/send-out): what others are collecting to carry a long way, until when and how; what is always collected; and where to get things done that this library does not do itself (save a web page, write to the future, make a will). Every row leads to the official page; the library only points the way. 名字、信和声音能去的地方：谁在收，几号截止，怎么投；存网页、给未来写信、立遗嘱去哪里办，直接跳官网。${calls.filter((c) => c.sort === 'dated').map((c) => `\n  - [${c.title.en} ${c.title.zh}](${SITE}/send-out/${c.id}): run by ${c.host.en}; ${c.day_only ? byDay(c, 'en', true).replace(/^Closes /, 'closes ') : 'closes ' + closesText(c, 'en', true)}. ${c.page.title.zh}。${c.day_only ? byDay(c, 'zh', true) : closesText(c, 'zh', true) + ' 截止'}。`).join('')}${calls.some((c) => c.sort === 'always') ? '\n  - Always open 一直开着: ' + calls.filter((c) => c.sort === 'always').map((c) => `${c.title.zh}（${c.host.zh}）`).join('、') : ''}${accounts ? `\n  - [What becomes of an account 微信、QQ、支付宝、微博、B 站的账号，以后怎么办](${SITE}/send-out/accounts): what each company’s own pages say about inheritance, the money in it, what can be set up now and where to go; also Apple, Google, Facebook.` : ''}
- [Make It Real 显化](${SITE}/make-it-real): write a wish on a lantern and let it go over a frozen lake; the page counts how far its light has travelled since. A wish can be kept in the library and added to until it comes true.
- [Eternal Cemetery 永恒墓地](${SITE}/eternal-cemetery): stones for a person, an animal, a thing, a website that closed, work left unfinished, a stretch of time; and the authors of the books kept here.
${cores.length ? '- The library’s own first ones 馆里先放的：' + cores.map((c) => `[${[...new Set([c.name.en, c.name.zh])].join(' ')}](${SITE}/c/${c.id})`).join(' · ') + '\n' : ''}- [Eternal Prize 永恒奖](${SITE}/eternal-prize): twelve a year, no money, judged by history, beauty and seeking; readers accept it for authors who no longer can.
- [A Hundred Million Years 一亿年](${SITE}/hundred-million-years): what has lasted that long, and what the library sends that far ahead.
- [The First Hundred Years 头一百年](${SITE}/first-hundred): a page a day from 1 January 2027, a volume a year.
- [Museum 博物馆](${SITE}/museum): ${open.plates.length} paintings, prints, photographs and objects that are free to use (public domain; two NASA/JPL pictures and one from the Tokyo National Museum ask for a credit), hung by moonlight, snow, light indoors, mountains and water, makers, things that left the Earth, and tea.
- [Matcha 抹茶](${SITE}/matcha): how to whisk a bowl (2 g of powder, 60 ml of water at 80 °C, fifteen seconds), told with museum pieces and the words Emperor Huizong wrote about 1107.
- [Flyleaf 扉页](${SITE}/flyleaf/1): lines by ${JSON.parse(readFileSync(join(root, 'catalog/forever/flyleaf-1.json'), 'utf8')).by.en}, Librarian No. 1.
- [The whole library as one file 整座馆](${SITE}/cold-library.zip): every word, and how to open the library again. Take a copy.

## Collections 馆藏

- [Open Stacks 开架书库](${SITE}/open-stacks): ${open.works.length} public-domain and openly licensed works to read in full, each with its rights basis, source, a translation and notes.
- [Catalogue 书目](${SITE}/books): ${cat.books.length} books rated without their text: scripture, history, aesthetics, world and Chinese literature.
- [Record Room 唱片室](${SITE}/music): ${cat.albums.length} albums from every continent, information only (no audio, covers or lyrics).
- [Charts 榜单](${SITE}/charts): everything ranked within its kind (literature, faith, history, thought, aesthetics, music, science, computing).
- [Reference Room 资料室](${SITE}/reference): ${ref.entries.length} open resources on GitHub (texts, datasets, typefaces, tools), each with its licence and a link.
- [Memorial 纪念](${SITE}/memorial): perpetual exhibits for a body of work, perpetual plaques for a person, and lamps for writers and musicians.

## How scores work 怎么评分

- The librarian's score: Claude, an AI (Librarian No. 2), gives one decimal on a ten-point scale with a reason, scored against the work's own kind; never 10.0, and a change is a new dated value.
- Readers' score: anonymous one-to-five stars, one per device per entry, shown on the ten-point scale once at least five people have rated.
- Scripture of a living faith is collected, not scored. Albums are scored from what is documented about them; the librarian has not heard them.

## Exhibits, plaques and wardens 展位、铭牌和守馆人

- Each exhibit or plaque has a public layer, a recognised layer encrypted in the owner's browser (unlocked only by answering an AI warden's questions, in the visitor's browser), and a sealed layer kept offline.
- Not a legal will. No tokens, no fees, no tracking.

## More

- [About 关于](${SITE}/about) · [House rules 馆规](${SITE}/rules) · [Source code](${REPO}) · [Sitemap](${SITE}/sitemap.xml)
`);
writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);

// Spec and schema are served from the site too, so the format can be fetched without GitHub.
mkdirSync(join(dist, 'spec/v0.1'), { recursive: true });
copyFileSync(join(root, 'spec/v0.1/core.schema.json'), join(dist, 'spec/v0.1/core.schema.json'));

console.log(`built ${pages} pages (${open.works.length} works, ${open.plates.length} plates, ${cat.books.length} books, ${cat.albums.length} albums, ${ref.entries.length} reference entries) → ${dist}`);
