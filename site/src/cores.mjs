// Cores at build time (docs/cores.md): the library's own (catalog/cores), the page where one is made (/new), and the empty page the
// server fills for a visitor's core (api/_lib/core-shell.json, read by api/c.js). What a core looks like is in core-view.mjs.
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { layout, esc, href, jpegSize } from './lib.mjs';
import { D, S, songHead } from './song.mjs';
import { UI, SORTS, ui, coreView, coreCard, coreMeta, shareImage } from './core-view.mjs';

const both = (en, zh) => ({ en, zh });
export const CARE_KEY = 'core';
const FACE = '<link rel="stylesheet" href="/assets/fonts/wish/wish.css">\n';

// The library's own cores in the shape of docs/cores.md, newest layer first. `git` is api/_lib/cores.js, which gives every layer its commit id.
export async function loadCores(root) {
  const dir = join(root, 'catalog/cores');
  if (!existsSync(dir)) return [];
  // A picture in a layer: { plate: 'G-008001' }, one the library already hangs, or { src, name, alt, credit } with the file under site/public.
  const plates = join(root, 'catalog/plates'), named = existsSync(plates) ? readdirSync(plates) : [];
  const picture = (f) => {
    let o = f;
    if (f.plate) {
      const card = named.find((n) => n.startsWith(f.plate + '-')); if (!card) throw new Error('cores: no plate ' + f.plate);
      const { title, artist } = JSON.parse(readFileSync(join(plates, card), 'utf8'));
      o = { src: `/assets/plates/${f.plate}-sm.jpg`, name: card.slice(f.plate.length + 1).replace(/json$/, 'jpg'), alt: { zh: title.zh, en: title.en }, credit: { zh: `${artist.zh}《${title.zh}》`, en: `${artist.en}, ${title.en}` } };
    }
    const file = join(root, 'site/public', o.src), wh = jpegSize(file) || {};
    // The library's own zip comes without pictures and still has to open (seed.mjs). Here in the library houseLayers() stops at one that is missing.
    return { ...o, type: 'image/jpeg', bytes: existsSync(file) ? readFileSync(file) : null, w: wh.width, h: wh.height };
  };
  let git = null; try { git = await import(join(root, 'api/_lib/cores.js')); } catch { git = null; }
  const order = existsSync(join(dir, '_order.json')) ? JSON.parse(readFileSync(join(dir, '_order.json'), 'utf8')) : [];
  const list = readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
  const at = (c) => { const i = order.indexOf(c.slug); return i < 0 ? 999 : i; };
  return list.sort((a, b) => at(a) - at(b) || String(a.slug).localeCompare(b.slug)).map((c) => {
    const frozen = c.frozen || '2026-12-30T00:00:00Z';
    const core = { id: c.slug, kind: c.kind, sort: c.sort || null, name: c.name, line: c.line, born: c.born || null, died: c.died || null, circa: c.circa || null, done: c.done || null, doneAt: c.doneAt || null, state: 'open', adds: false, from: null, carried: [], created: frozen,
      layers: c.layers.map((l, i) => ({ n: i + 1, at: frozen, day: l.day || null, words: l.words, by: null, guest: false, readme: i === 0, files: (l.files || []).map(picture), sources: l.sources || [] })), lamps: { total: 0, days: {} } };
    const g = git && git.houseLayers ? git.houseLayers(core) : null;
    if (g) core.layers.forEach((l, i) => { l.sha = g.layers[i].sha; });
    core.count = core.layers.length; core.head = core.layers.length ? core.layers[core.layers.length - 1].sha || '' : ''; core.git = g;
    core.layers.reverse();
    return core;
  });
}

const words = (lang) => `<script type="application/json" data-t>${JSON.stringify(Object.fromEntries(Object.keys(UI).map((k) => [k, ui(k, lang).trim()]))).replace(/</g, '\\u003c')}</script>`;
const register = (lang) => { if (lang === 'zh') Object.keys(UI).forEach((k) => S(ui(k, 'zh'))); };
// Shown when a line sounds like somebody is in trouble (forever.js judges, in the browser).
const care = (lang) => { const T = (en, zh) => (lang === 'zh' ? S(zh) : esc(en)); return `<div class="fv-wrap"><div class="fv-care" data-care hidden role="alert"><p><b>${T('Let’s not write this one down.', '这一句先不写。')}</b> ${T('If things are hard right now, please talk to someone.', '如果你现在很难熬，找个人说说话。')}</p><p><a href="tel:12356">12356</a> ${T('Mainland China', '中国大陆')} · <a href="tel:988">988</a> ${T('United States, Canada', '美国、加拿大')} · <a href="${href(lang, 'warm-room')}">${T('The Warm Room', '暖房')} →</a></p></div></div>`; };

export function corePages(ctx) {
  const out = [], cores = ctx.cores || [];
  const page = (p) => out.push({ frame: 'forever', songKey: 'core', scripts: ['forever', 'core'], head: FACE, image: both('/assets/img/core-share-stone.jpg', '/assets/img/core-share-stone.jpg'), ...p });
  for (const c of cores) {
    const m = (lang) => coreMeta(c, lang);
    page({ slug: 'c/' + c.id, bodyClass: 'fv-dark fv-over', image: both(shareImage(c), shareImage(c)), title: (lang) => m(lang).title, description: (lang) => m(lang).description,
      render: (lang) => { register(lang); return coreView(c, lang, { S, D, house: true }) + words(lang); } });
  }
  /* ------------------------------------------------------------------ /new */
  page({
    slug: 'new', bodyClass: 'fv-dark fv-over',
    title: both('Put something in: a wish or a stone', '放进来：许个愿，或者立块碑'),
    description: both('Make a wish, or raise a stone for someone, something or a time that is over. Put in pictures, words and sound; each time freezes one layer, and old layers cannot be changed. No account, no fee.',
      '许个愿，或者给一个人、一样东西、一段日子立块碑。照片、文字、录音都能放，放一次冻一层，以前的改不了，只能往上加。不用注册，不收钱。'),
    render: (lang) => {
      register(lang);
      const zh = lang === 'zh', T = (en, z) => (zh ? S(z) : esc(en)), H = (en, z) => (zh ? D(z) : esc(en));
      const inp = (n, en, z, attrs, cls = '') => `<label class="co-in${cls}"><span class="co-vh">${T(en, z)}</span><input name="${n}" type="text" autocomplete="off" placeholder="${T(en, z)}" ${attrs}></label>`;
      const day = (n, en, z) => inp(n, en, z, 'inputmode="decimal" maxlength="12"', ' day');
      // Two doors, then one thing to write, on the stone itself or under the lamp. Pictures and sound go in on the page that opens next.
      return `<section class="co-new" data-new><header class="co-new-h"><h1>${H('Put something in', '放进来')}</h1><p>${T('Each time you add to it, one more layer freezes. Old layers cannot be changed; new ones go on top.', '放一次，冻一层。以前的改不了，只能往上加。')}</p></header>
<nav class="co-mine" data-mine hidden><span>${T('Yours', '你放过的')}</span></nav>
<div class="co-two"><button type="button" class="co-door w" data-choose="wish" aria-pressed="false"><img src="/assets/img/lamp-paper.webp" width="760" height="982" alt="" decoding="async"><b>${H('Make a wish', '许个愿')}</b><small>${T('It has not happened yet', '还没发生的')}</small></button>
<button type="button" class="co-door s" data-choose="stone" aria-pressed="false"><i aria-hidden="true"></i><b>${H('Raise a stone', '立块碑')}</b><small>${T('It is already over', '已经过去的')}</small></button></div>
<form class="co-rest" data-rest novalidate hidden><p class="co-from" data-from-t hidden>${T('Carried on from an unfinished one. Say what you will do next.', '从一个没做完的接着往下。写你打算做什么。')}</p>
<fieldset class="co-sorts only-s"><legend>${T('For whom, or what?', '给谁，给什么')}</legend>${SORTS.map(([k, en, z]) => `<label><input type="radio" name="sort" value="${k}"><span>${T(en, z)}</span></label>`).join('')}</fieldset>
<div class="co co-stone lit only-s"><div class="co-top"><div class="co-sc" aria-hidden="true"></div><div class="co-face"><label class="co-in"><span class="co-vh">${T('Name', '名字')}</span><textarea name="name" class="cw nm" rows="1" maxlength="40" enterkeyhint="next" placeholder="${T('Name', '名字')}"></textarea></label><div class="co-days2">${day('born', 'From', '从哪年')}<i aria-hidden="true">—</i>${day('died', 'To', '到哪年')}</div><label class="co-in ln"><span class="co-vh">${T('One line for the stone', '碑上写一句')}</span><textarea name="line" class="cw" rows="1" maxlength="60" placeholder="${T('One line', '碑上写一句')}"></textarea></label></div></div></div>
<div class="co co-wish only-w"><div class="co-top"><div class="co-sc" aria-hidden="true"><i class="co-glow"></i></div><div class="co-face"><label class="co-in"><span class="co-vh">${T('What do you wish for?', '想要什么')}</span><textarea name="wish" class="cw nm" rows="1" maxlength="${zh ? 40 : 60}" placeholder="${T('What do you wish for?', '想要什么')}"></textarea></label><label class="co-in ln" data-wline hidden><span class="co-vh">${T('One line', '一句话')}</span><textarea name="wline" class="cw" rows="1" maxlength="80" placeholder="${T('One line', '一句话')}"></textarea></label></div></div></div>
<label class="co-kin" data-kin hidden><input type="checkbox" name="kin"><span>${T('They have died, and I am family or a friend.', '他（她）已经走了，我是家人或朋友。')}</span></label>
<p class="co-err" data-err role="alert"></p><button class="co-btn solid" type="submit" data-go></button>
<p class="co-small">${T('At first only people with the link can see it. To have it on the wall, ask on its page; someone here reads it first. Leave out addresses, phone numbers and other people’s papers.', '先只有拿到链接的人看得见。想放到墙上，进去以后点一下，馆里看过就上。别放地址、电话和别人的证件。')}</p></form>
<a class="co-away" href="${href(lang, 'send-out')}"><b>${H('Send something out', '送出去')}</b><span>${T('What should travel far leaves from here', '想去远处的，从这里送')}<i aria-hidden="true"> →</i></span></a></section>${care(lang)}${words(lang)}`;
    },
  });
  return out;
}

// The page api/c.js fills: the frame, the fonts and the words, with marks where a visitor's core goes.
export function writeShell(root, chromeOf, cores = []) {
  const make = (lang) => layout({ lang, slug: 'c/%%ID%%', title: '%%TITLE%%', description: '%%DESC%%', image: '%%IMAGE%%', body: `%%BODY%%${care(lang)}${words(lang)}`, bodyClass: 'fv fv-dark fv-over', head: songHead(root, 'core') + FACE, scripts: ['forever', 'core'], houseScripts: false, chrome: chromeOf(lang, 'c/%%ID%%'), noindex: false, alternates: false });
  const file = join(root, 'api/_lib/core-shell.json'), next = JSON.stringify({ zh: make('zh'), en: make('en') }) + '\n';
  const have = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const ids = join(root, 'api/_lib/core-ids.json'), list = JSON.stringify(Object.fromEntries(cores.map((c) => [c.id, { kind: c.kind, name: c.name }])), null, 1) + '\n';
  if (cores.length && (!existsSync(ids) || readFileSync(ids, 'utf8') !== list)) { writeFileSync(ids, list); console.warn('cores: api/_lib/core-ids.json was out of date and has been written again; commit it'); }
  if (have !== next) { writeFileSync(file, next); console.warn('cores: api/_lib/core-shell.json was out of date and has been written again; commit it'); }
}
// A wall: the library's own first, then what visitors asked to hang (assets/js/wall.js reads /api/cores?wall=). A sort with nothing yet stays hidden.
export const wall = (cores, lang, kind, sort = '') => `<div class="co-wall" data-wall="${kind}"${sort ? ` data-sort="${sort}"` : ''}>${cores.filter((c) => c.kind === kind && (!sort || c.sort === sort)).map((c) => coreCard(c, lang, { S, D, house: true })).join('')}</div>`;
export const WALLS = ['net', 'animal', 'thing', 'work', 'time', 'person']; // the order on the cemetery's page
export const stoneWalls = (cores, lang) => WALLS.map((s) => { const x = SORTS.find((q) => q[0] === s), n = cores.filter((c) => c.kind === 'stone' && c.sort === s).length, name = x[lang === 'zh' ? 2 : 1]; return `<section class="co-sec" data-sec="${s}"${n ? '' : ' hidden'}><h2>${lang === 'zh' ? D(name) : esc(name)}</h2>${wall(cores, lang, 'stone', s)}</section>`; }).join('');
