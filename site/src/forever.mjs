// The rooms of 2026-12-28 (founder: "按照万年一亿年来设计 无限趋近于永恒"). The library does not only keep things, it gives:
// 显化 to the living, 永恒墓地 to those who have gone, 永恒奖 to works; judged by history, beauty and seeking.
// Nothing on these pages may need a legend: pictures from the library's own set, plain sentences, no diagrams.
// Pages here use their own frame (header, footer, type, colours): `.fv`.
// Data: catalog/forever/. Type: song.mjs (Cold Song). Script: assets/js/forever.js. Styles: css/70-forever.css.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { stoneWalls } from './cores.mjs';
import { esc, t, href, REPO, htmlLang, picture } from './lib.mjs';
import { D, S } from './song.mjs';
import { WORDMARK } from './wordmark.mjs';
import { workHref, plateHref, isChineseText } from './stacks.mjs';
import { matchaPage } from './matcha.mjs';
import { lampPage } from './lamp.mjs';
import { callPages, callStrip, closesText, byDay } from './calls.mjs';
import { accountsPage } from './accounts.mjs';

const json = (root, f) => JSON.parse(readFileSync(join(root, 'catalog/forever', f), 'utf8'));
const FIRST = 2027;                                  // volume 1
const both = (en, zh) => ({ en, zh });

// ---------- pictures ----------
// Every picture has two versions (founder, 2026-12-28: "不一定要ai作画 当然也可以 可以共存切换"): a real one from the museum, shown first, and a scene of
// this library, generated. A switch on the picture changes all of them; the choice stays on the visitor's device (cl-art, like cl-theme).
// Nothing on the picture says it is generated ("ai画的上面不要写ai画的"); the House Rules say it once, for all of them.
const PICS = {
  near: { id: 'G-009023', ai: 'ice-corridor', aiTall: 'ice-corridor-portrait', alt: both('A corridor cut into blue ice, frosted card-catalogue cabinets on both sides, running on until it is out of sight', '冰里凿出的长廊，两边是结了霜的卡片柜，一直排到看不见的地方') },
  reader: { id: 'G-009039', ai: 'snow-desk', aiTall: 'desk-portrait', alt: both('An empty desk on a snowfield at night, the lamp still on over an open notebook, northern lights above', '夜里的雪原上一张空着的书桌，灯还亮着，照着摊开的本子，天上是极光') },
  sea: { id: 'G-009214', tall: 'monk-tall', ai: 'hero-glacier', alt: both('A very large library built into a glacier, its windows lit, northern lights above; one small person with a lantern stands on the ice in front of it', '一座嵌在冰川里的巨大图书馆，窗子都亮着，天上是极光；冰面上站着一个提灯的小人') },
  homer: { id: 'G-009210', tall: 'homer-tall', ai: 'maintainer-desk', alt: both('A desk by a tall window at dusk, the lamp on over an open notebook, a frozen lake outside', '黄昏时高窗边的一张书桌，灯亮着，照着摊开的本子，窗外是结冰的湖') },
  angler: { id: 'G-009217', tall: 'angler-tall', ai: 'plaque-hall', alt: both('A stone wall of brass plaques under small lamps, a tall window onto a snowy lake at sunset', '石墙上一排铜牌，每块上方一盏小灯，高窗外是日落时的雪湖') },
  thought: { id: 'G-009029', ai: 'ice-letter', alt: both('A letter with a red wax seal, frozen in a block of clear ice', '一封盖着红色火漆的信，冻在一整块透明的冰里') },
  graves: { id: 'G-009047', ai: 'forest-rows', alt: both('Rows of young firs under snow, a low sun behind them', '一排排落满雪的小杉树，后面是贴着地平线的太阳') },
  boat: { id: 'G-009032', ai: 'plaque-hall', alt: both('A stone wall of brass plaques under small lamps, a tall window onto a snowy lake at sunset', '石墙上一排铜牌，每块上方一盏小灯，高窗外是日落时的雪湖') },
  earth: { id: 'G-008001', ai: 'mountain-station', alt: both('A small lit hut on a snow ridge at night, moonlight on the sea, northern lights above', '夜里的雪山脊上一间亮着灯的小屋，海面上有月光，天上是极光') },
  shelf: { id: 'G-009033', ai: 'lake-reading', alt: both('A reading hall with lamps on long tables, a window wall onto a frozen lake and snow mountains', '阅览厅里长桌上亮着台灯，整面窗外是冰湖和雪山') },
  moon: { id: 'G-009022' },
};
// `tall` is a cut of the same work for phones, made from the museum's own file.
// The museum's rooms. Every plate in catalog/plates hangs in exactly one; a new one that is not listed goes to the last room.
const MUSEUM = [
  ['Old friends', '老朋友', '09201 09202 09221 09203 09205 09206 09218 09208 09204 09207 09210 09212 09211 09209'],
  ['Moonlight', '月光', '09023 09022 09024 09038 09049 09045 09034 09025 09015 09017 09019 09042'],
  ['Snow', '雪', '09047 09215 09001 09002 09006 09046 09003 09004 09005 09009 09011 09010 09012 09013 09014 09016 09036 09043 09044 09048 09050 09051'],
  ['Light indoors', '屋里的光', '09027 09026 09029 09041 09030 09028 09037 09039 09040 09031 09020 09033'],
  ['Mountains and water', '山水', '09216 09220 09217 09214 09219 09213 09032 09007 09008 09021 09052 09018 09053 09054 09035'],
  ['People who made things', '做东西的人', '09105 09104 09101 09102 09103 09106 08007'],
  ['Things that left the Earth', '离开地球的东西', '08001 08002 08009 08005 08008 08006'],
  ['Tea', '茶', '09223 09222 09224 09225 09226 09227 09228 09229', 'tea'],
].map(([en, zh, ids, at]) => ({ en, zh, at, ids: ids.split(' ').map((x) => 'G-0' + x) }));
const STRIP = ['G-009201', 'G-009202', 'G-009220', 'G-009221', 'G-009218', 'G-009203', 'G-009022', 'G-009205', 'G-009208', 'G-009001', 'G-009213', 'G-009015'];

// ---------- marks ----------
const REN = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-3 0L7 0L4.6 10C-3 26-17 38-38 45L-40 41.5C-22 33-8.5 19-3 0Z"/><path d="M4 12.5C11 26 23 35 43 38.5L43 42.5C34 43 29.5 46 26 51C13.5 43 5.6 31 1.4 17.5Z"/></g>`;
const TWO = REN(49, 5, 0.86) + REN(48.5, 46, 1);
// 仌, the oldest way of writing ice; it also looks like one person after another. Drawn here, no font involved.
export const SEAL = `<svg class="fv-seal" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect width="100" height="100"/><g transform="translate(7.5 8.5) scale(.84)">${TWO}</g></svg>`;
const MARK = `<svg class="fv-mark" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="currentColor">${TWO}</g></svg>`;

// ---------- frame ----------
export const ROOMS = [
  ['make-it-real', 'Make It Real', '显化'], ['eternal-cemetery', 'Eternal Cemetery', '永恒墓地'],
  ['eternal-prize', 'Eternal Prize', '永恒奖'], ['hundred-million-years', 'A Hundred Million Years', '一亿年'], ['museum', 'Museum', '博物馆'],
];
const top = (lang, slug) => {
  const T = t(lang), other = lang === 'en' ? 'zh' : 'en';
  const at = (s) => (slug === s ? ' aria-current="page"' : '');
  return `<header class="fv-head"><div class="fv-wrap"><div class="fv-top">
  <a class="fv-brand" href="${href(lang, '')}" aria-label="${T('Cold Library, front page', '冷冻图书馆，首页')}">${SEAL}${WORDMARK}<span class="fv-lat">Cold Library</span></a>
  <nav class="fv-nav" aria-label="${T('Rooms', '各间')}">${ROOMS.map(([s, en, zh]) => `<a href="${href(lang, s)}"${at(s)}>${lang === 'zh' ? S(zh) : en.replace('A Hundred Million', '100 Million').replace('Eternal ', '')}</a>`).join('')}</nav>
  <span class="fv-tools"><a href="${href(lang, 'contents')}"${at('contents')}>${lang === 'zh' ? S('目录') : 'Contents'}</a><a href="${href(other, slug)}" hreflang="${htmlLang(other)}" lang="${htmlLang(other)}" data-switch-lang="${other}">${lang === 'zh' ? 'EN' : S('中文')}</a></span>
</div></div></header>`;
};
const foot = (lang) => {
  const T = (en, zh) => (lang === 'zh' ? S(zh) : esc(en));
  const a = (s, en, zh) => `<a href="${href(lang, s)}">${T(en, zh)}</a>`;
  return `<footer class="fv-foot"><div class="fv-wrap"><p class="fv-links">${a('contents', 'Contents', '目录')}${a('2026', 'The library of 2026', '2026 年的旧馆')}${a('rules', 'House rules', '馆规')}${a('about', 'About', '关于')}<a href="${REPO}">${T('Source', '源代码')}</a></p><p><a href="${href(lang, 'warm-room')}">${T('Not okay right now? The Warm Room', '如果你现在不太好：暖房')} →</a></p></div></footer>`;
};
export const foreverChrome = (lang, slug) => ({ header: top(lang, slug), footer: foot(lang) });

// ---------- years ----------
// A person's years from the catalogue's own date string, or null when they are not known well enough to draw.
export function life(dates) {
  const s = String(dates || '').trim();
  if (/reigned|published|founded|fl\.|compiled|tradition|b\. |century|created|model|named|assembled|dates from|Warring|;/.test(s)) return null;
  const m = s.match(/^(?:[A-Za-z]+ )?(c\. )?(\d+)( BCE)?\s*[–-]\s*(c\. |after )?(\d+)( BCE| CE)?$/);
  if (!m) return null;
  const bc2 = (m[6] || '').trim() === 'BCE', bc1 = bc2 || !!m[3];
  return { b: bc1 ? -m[2] : +m[2], d: bc2 ? -m[5] : +m[5], circa: !!(m[1] || m[4]), after: /after/.test(m[4] || '') };
}
const span = (a, b) => b - a - (a < 0 && b > 0 ? 1 : 0);
// A person's years and the work's, in one sentence. The script adds a year to the work every year.
function lived(lang, { who, life: l, thing, year, circa }) {
  const zh = lang === 'zh', age = span(year, FIRST), k = (n, c, since) => (zh ? `${c ? S('约') : ''} <b${since ? ` data-since="${since}"` : ''}>${n}</b> ${S('年')}` : `${c ? 'about ' : ''}<b${since ? ` data-since="${since}"` : ''}>${n.toLocaleString('en')}</b>`);
  if (zh) return `${l ? `${who}${S('活了')}${k(span(l.b, l.d), l.circa)}${S('，')}` : ''}${S(thing[1])}${S('活了')}${k(age, circa, year)}${S('。')}`;
  return `${l ? `${who} lived ${k(span(l.b, l.d), l.circa)} years. ` : ''}${thing[0]} has lived ${k(age, circa, year)}${l ? '' : ' years'}.`;
}

// Nine places only where a hundred million years is the subject; anywhere else the zeros look like a mistake.
const y9 = (y = FIRST, nine = false) => { const s = String(y).padStart(9, '0'), n = s.search(/[1-9]/); return `<span class="y9" data-y9>${nine ? `<u>${s.slice(0, n)}</u>` : ''}${s.slice(n)}</span>`; };
const arrowR = '<span aria-hidden="true"> →</span>';

export function foreverPages(ctx) {
  const root = ctx.root, open = ctx.open, calls = ctx.calls || [];
  const months = json(root, 'months.json').months, days = json(root, 'days.json'), layers = json(root, 'layers.json').layers, prizes = json(root, 'prizes.json').prizes, fly = json(root, 'flyleaf-1.json');
  const lines = fly.lines.filter((x) => !fly.off.includes(x.no));
  const mb = (ctx.seed.length / 1e6).toFixed(1) + ' MB';
  const recOf = (id) => open.byId.get(id) || open.plateById.get(id);
  const out = [];
  const page = (p) => out.push({ frame: 'forever', scripts: ['forever'], image: both('/assets/img/forever-en.jpg', '/assets/img/forever-zh.jpg'), ...p, songKey: p.songKey || p.slug || 'front' });
  const P = (lang) => ({ T: (en, zh) => (lang === 'zh' ? S(zh) : esc(en)), H: (en, zh) => (lang === 'zh' ? D(zh) : esc(en)), to: (s) => href(lang, s), other: (en, zh) => (lang === 'zh' ? `<span lang="en">${esc(en)}</span>` : `<span lang="zh-CN">${S(zh)}</span>`) });
  // title with its counterpart in the other language underneath
  const h1 = (lang, en, zh, tag = 'h1') => { const { H, other } = P(lang); return `<${tag} class="fv-h">${H(en, zh)}</${tag}><p class="fv-sub">${other(en, zh)}</p>`; };

  // A picture with the title on it. `go`: the one line that opens a door; `tx`: other words in place of the title.
  const plateImg = (lang, r, sizes, attrs = '') => { const w = r.image.width, h = r.image.height, m = Math.max(w, h), k = (n) => Math.round((n * w) / m); return `<img src="/assets/plates/${r.id}-sm.jpg" srcset="/assets/plates/${r.id}-480.jpg ${k(480)}w, /assets/plates/${r.id}-sm.jpg ${k(800)}w, /assets/plates/${r.id}.jpg ${w}w" sizes="${sizes}" width="${w}" height="${h}" alt="${esc((r.alt && (r.alt[lang] || r.alt.en)) || r.title.en)}"${attrs}>`; };
  const yearOf = (r, lang) => { const y = (r.year_display && r.year_display[lang]) || String(r.year); return lang === 'zh' ? y : esc(y); };
  const nameOf = (r, lang) => { const zh = r.title.zh.replace(/[《》]/g, '').replace(/[（(].*$/, '').replace(/ .*$/, (m) => (/^ [\u4e00-\u9fff]/.test(m) ? m : '')); return lang === 'zh' ? S(`《${zh}》`) : `<em>${esc(r.title.en)}</em>`; };
  const byOf = (r, lang) => (lang === 'zh' ? S(String(r.artist.zh || r.artist.en).replace(/（.*?）/g, '')) : esc(String(r.artist.en).replace(/\s*\([^)]*\)/g, '')));
  const surname = (n) => { if (/^Rembrandt/.test(n)) return 'Rembrandt'; if (/\d/.test(n)) return n; /* Voyager 1 is nobody's surname */ const w = n.split(' '); let i = w.length - 1; while (i > 1 && /^(van|der|den|de|von|la)$/i.test(w[i - 1])) i--; const s = w.slice(i).join(' '); return s[0].toUpperCase() + s.slice(1); };
  // On a picture: surname, title, year. The full label is one tap away, on the work's own page.
  const brief = (r, lang) => {
    const c = /约|c\./.test(`${(r.year_display && (r.year_display.zh || '') + (r.year_display.en || '')) || ''}`);
    if (lang === 'zh') return S(`${String(r.artist.zh || r.artist.en).replace(/（.*?）/g, '').split('，')[0].split('·').pop()}《${r.title.zh.replace(/[《》]/g, '').replace(/[（(：].*$/, '')}》，`) + `<span class="nw">${S(/^(约 ?)?\d{3,4}(?!\d)/.test((r.year_display && r.year_display.zh) || `${r.year}`) ? `${c ? '约 ' : ''}${r.year} 年` : r.year_display.zh)}</span>`;
    return `${esc((/^(zh|ja|ko)/.test(r.artist.lang || '') ? String : surname)(String(r.artist.en).replace(/\s*\([^)]*\)/g, '').split(',')[0]))}, <em>${esc(r.title.en.replace(/[:(].*$/, '').trim())}</em>, ${/\d{4}/.test((r.year_display && r.year_display.en) || `${r.year}`) ? `${c ? 'c. ' : ''}${r.year}` : esc(r.year_display.en)}`;
  };
  const hero = (lang, key, o) => {
    const { T, to } = P(lang), p = PICS[key], r = open.plateById.get(p.id), eager = o.eager !== false, photo = r.kind === 'photograph';
    return `<section class="fv-hero${o.cls ? ' ' + o.cls : ''}" data-pic="${key}"${o.day === undefined ? '' : ` data-day="${o.day}"`}><picture class="old">${p.tall ? `<source media="(max-width: 599px)" srcset="/assets/img/${p.tall}.jpg">` : ''}${plateImg(lang, r, '(max-width: 599px) 230vw, 100vw', eager ? ' fetchpriority="high" decoding="async"' : ' loading="lazy" decoding="async"')}</picture>${p.ai ? picture({ name: p.ai, portrait: p.aiTall || null, alt: p.alt[lang], cls: 'ai' }) : ''}
<div class="fv-hero-tx">${o.tx || h1(lang, o.en, o.zh, o.tag || 'h1')}${o.go ? `<p class="fv-hero-go">${o.go[0] ? `<a href="${to(o.go[0])}">${o.go[3] ? `<span class="old">${T(o.go[1], o.go[2])}</span><span class="ai">${T(o.go[3], o.go[4])}</span>` : T(o.go[1], o.go[2])}${arrowR}</a>` : T(o.go[1], o.go[2])}</p>` : ''}</div>
<div class="fv-hero-bar"><span class="old"><a href="${plateHref(lang, r)}">${brief(r, lang)}</a></span>${p.ai ? `<button class="fv-art" type="button" data-art-switch aria-label="${lang === 'zh' ? '换一种画面：名画或馆景' : 'Switch between paintings and scenes of the library'}"><i class="o">${photo ? T('Photograph', '照片') : T('Painting', '名画')}</i><i class="a">${T('The library', '馆景')}</i></button>` : ''}</div></section>`;
  };
  const label = (lang, id) => { const r = open.plateById.get(id); return `<a class="fv-w" href="${plateHref(lang, r)}"><span><b>${nameOf(r, lang)}</b><small>${byOf(r, lang)}${lang === 'zh' ? S('，' + yearOf(r, lang)) : ', ' + yearOf(r, lang)}</small></span></a>`; };
  // One work on the museum's wall.
  const hung = (lang, id, h) => { const r = open.plateById.get(id); return `<a class="fv-w" href="${plateHref(lang, r)}">${plateImg(lang, r, h ? `${Math.round((h * r.image.width) / r.image.height)}px` : '(min-width: 900px) 1024px, 100vw', ' loading="lazy" decoding="async"')}<span><b>${nameOf(r, lang)}</b><small>${byOf(r, lang)}${lang === 'zh' ? S('，' + yearOf(r, lang)) : ', ' + yearOf(r, lang)}</small></span></a>`; };

  // Streams and Mountains without End, whole: it starts at its right end and unrolls to the left, the way a handscroll is read.
  const longScroll = (lang) => { const { T } = P(lang), r = open.plateById.get('G-009216'); return `<div class="fv-long" tabindex="0" role="region" aria-label="${T('Streams and Mountains without End: scroll to the left', '溪山无尽图，往左看')}"><img src="/assets/img/streams-scroll.jpg" width="3086" height="496" alt="${esc(r.alt[lang])}" loading="lazy" decoding="async"></div>`; };

  /* ------------------------------------------------------------------ 当月展 */
  // One exhibition a month from the library's own museum (catalog/forever/months.json). The works hang in the order of a day, and the page
  // itself goes from snow light to night as it is read; nothing says so. The front page shows the newest month that has begun.
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ZHM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  const ym = new Date().toISOString().slice(0, 7), monthNow = [...months].reverse().find((m) => m.id <= ym) || months[0];
  const monthName = (m, lang) => { const [y, k] = m.id.split('-').map(Number); return lang === 'zh' ? `${y} 年 ${k} 月` : `${MON[k - 1]} ${y}`; };
  const monthKick = (m, lang) => { const k = +m.id.split('-')[1]; return lang === 'zh' ? D(`${ZHM[k - 1]}月展`) : esc(MON[k - 1]); };
  const monthBand = (lang) => {
    if (!monthNow) return '';
    const { T, H, to } = P(lang), m = monthNow, r = open.plateById.get(m.cover);
    return `<a class="mo-band" href="${to('exhibition/' + m.id)}"><span class="fv-wrap"><span class="mo-pic">${plateImg(lang, r, '(min-width: 900px) 640px, 100vw', ' loading="lazy" decoding="async"')}</span><span class="mo-tx"><small>${monthKick(m, lang)}</small><b>${H(m.title.en, m.title.zh)}</b><span>${T(m.line.en, m.line.zh)}</span><i>${T('Go in', '进去看')}${arrowR}</i></span></span></a>`;
  };
  // A short poem is hung whole, from its own files in the Open Stacks.
  const poemText = (w) => { const d = join(root, 'catalog/stacks', w.shelf, `${w.id}-${w.slug}`), rd = (f) => readFileSync(join(d, f), 'utf8').trim(); return { zh: rd('text.zh-Hans.md'), en: rd('translation.en.md') }; };
  months.forEach((m) => {
    m.works.forEach((id) => { if (!open.plateById.get(id)) throw new Error(`months.json ${m.id}: ${id} is not in the museum`); });
    if (!open.plateById.get(m.cover)) throw new Error(`months.json ${m.id}: cover ${m.cover} is not in the museum`);
    const poem = m.poem && open.byId.get(m.poem.work);
    if (m.poem && !poem) throw new Error(`months.json ${m.id}: ${m.poem.work} is not on the shelves`);
    page({
      slug: 'exhibition/' + m.id, bodyClass: 'fv-month',
      title: (lang) => (lang === 'zh' ? `${ZHM[+m.id.split('-')[1] - 1]}月展：${m.title.zh}` : `${MON[+m.id.split('-')[1] - 1]}: ${m.title.en}`),
      description: both(`${m.line.en} ${m.works.length} works from the library's museum, ${monthName(m, 'en')}.`, `${m.line.zh}冷冻图书馆${monthName(m, 'zh')}的展，${m.works.length} 件都来自馆里的博物馆。`),
      image: both(`/assets/plates/${m.cover}.jpg`, `/assets/plates/${m.cover}.jpg`),
      render: (lang) => {
        const { T, H, to } = P(lang), n = m.works.length;
        // Where the page turns to night, the words turn light.
        const one = (id, i) => { const r = open.plateById.get(id), tall = r.image.height > r.image.width * 1.1;
          return `<figure class="mo-w${tall ? ' t' : ''}${i >= n * 0.55 ? ' nt' : ''}"><a href="${plateHref(lang, r)}">${plateImg(lang, r, tall ? '(min-width: 600px) 46vh, 72vw' : '(min-width: 1100px) 1040px, 92vw', i ? ' loading="lazy" decoding="async"' : ' fetchpriority="high" decoding="async"')}</a><figcaption><a href="${plateHref(lang, r)}">${nameOf(r, lang)}</a><small>${byOf(r, lang)}${lang === 'zh' ? S('，' + yearOf(r, lang)) : ', ' + yearOf(r, lang)}</small></figcaption></figure>`; };
        const verse = poem ? (() => { const ex = poemText(poem), zh = String(ex.zh || '').split(/(?<=[。！？])\s*|\n/).map((x) => x.trim()).filter(Boolean), en = String(ex.en || '').split(/\n| \/ /).map((x) => x.trim()).filter(Boolean);
          return `<blockquote class="mo-poem"><a href="${workHref(lang, poem)}">${lang === 'zh' ? `<span class="z">${zh.map((x) => `<span>${x.split(/(?<=，)/).map((h) => `<span>${D(h)}</span>`).join('')}</span>`).join('')}</span><span class="e" lang="en">${en.map((x) => `<span>${esc(x)}</span>`).join('')}</span>` : `<span class="e">${en.map((x) => `<span>${esc(x)}</span>`).join('')}</span><span class="z" lang="zh-CN">${zh.map((x) => `<span>${S(x)}</span>`).join('')}</span>`}</a><footer>${lang === 'zh' ? S(`${poem.author.zh}《${poem.title.zh}》`) : `${esc(poem.author.en)}, <em>${esc(poem.title.en)}</em>`}</footer></blockquote>`; })() : '';
        const hung2 = m.works.map((id, i) => one(id, i) + (poem && i + 1 === m.poem.after ? verse : '')).join('');
        const other = months.filter((x) => x !== m);
        return `<div class="mo-page"><header class="mo-head fv-wrap"><p class="mo-k">${monthKick(m, lang)}<span>${lang === 'zh' ? S(monthName(m, 'zh')) : esc(m.id.slice(0, 4))}</span></p><h1>${H(m.title.en, m.title.zh)}</h1><p class="mo-line">${T(m.line.en, m.line.zh)}</p></header>
<div class="mo-hang">${hung2}</div>
<section class="mo-close fv-wrap">${m.close.en.map((x, i) => `<p${i ? '' : ' class="a"'}>${(i ? T : H)(x, m.close.zh[i])}</p>`).join('')}<p class="mo-go"><a href="${to(m.go.to)}">${T(m.go.en, m.go.zh)}${arrowR}</a></p>${other.length ? `<p class="mo-more">${other.map((x) => `<a href="${to('exhibition/' + x.id)}">${monthKick(x, lang)} ${H(x.title.en, x.title.zh)}</a>`).join('')}</p>` : ''}<p class="mo-more"><a href="${to('museum')}">${T(`All ${open.plates.length} works in the museum`, `博物馆里的 ${open.plates.length} 件`)}${arrowR}</a></p></section></div>`;
      },
    });
  });

  /* ------------------------------------------------------------------ front page */
  page({
    slug: '', bodyClass: 'fv-home fv-over', scripts: ['forever', 'calls'],
    title: both('Cold Library', '冷冻图书馆'),
    description: both('A library that means to stay open for a hundred million years. Make a wish to the universe, leave a name for someone who has gone, accept a prize for a poet who cannot come. ' + open.works.length + ' works to read in full.',
      '一座打算开一亿年的图书馆。向宇宙许个愿，给走了的人留一个名字，替古人领一个奖。还有 ' + open.works.length + ' 部书可以读全文。'),
    render: (lang) => {
      const { T, H, to } = P(lang);
      const gift = (s, en, zh, fen, fzh, pen, pzh, gen, gzh) => `<a class="fv-gift" href="${to(s)}">${s === 'make-it-real' ? '<img class="fv-rise" src="/assets/img/lamp-paper.webp" width="760" height="982" alt="" loading="lazy" decoding="async">' : ''}<span class="g1"><b>${H(en, zh)}</b><small>${T(fen, fzh)}</small></span><span class="g2">${T(pen, pzh)}</span><span class="g3">${T(gen, gzh)}${arrowR}</span></a>`;
      // A picture, a title and one line that opens the door. Nothing here has to be worked out (founder, 2026-12-28).
      // Four pictures take turns at the door, a day each (prefs.js counts from 1 January 2027); the other one of the pair closes the page.
      const door = (key, day) => (day % 2 === 0 ? hero(lang, key, { cls: 'fv-face', day, tag: 'h2', eager: false, en: 'Ever closer to forever', zh: '无限趋近于永恒', go: ['hundred-million-years', 'A library that means to stay open for a hundred million years', '一座打算开一亿年的图书馆'] })
        : hero(lang, key, { cls: 'fv-face', day, tag: 'h2', eager: false, en: 'Some thoughts take more than one life', zh: '念头比人活得久', go: ['make-it-real', 'Let a lamp go', '放一盏灯', 'The lamp is still on. Let one go', '灯还亮着，放一盏'] }));
      // The second picture on the wall opens the matcha page.
      const bowl = open.plateById.get('G-009223'), tea = `<a class="fv-w" href="${to('matcha')}">${plateImg(lang, bowl, `${Math.round((230 * bowl.image.width) / bowl.image.height)}px`, ' loading="lazy" decoding="async"')}<span><b>${T('Matcha', '抹茶')}</b><small>${T('how to whisk a bowl', '怎么打一碗')}</small></span></a>`;
      const wall = `<section class="fv-mus"><div class="fv-wrap"><a class="fv-mus-h" href="${to('museum')}"><b>${H('Museum', '博物馆')}</b><span>${T(`${open.plates.length} works`, `${open.plates.length} 件，进去看`)}${arrowR}</span></a></div><div class="fv-strip">${STRIP.map((id, i) => (i === 1 ? tea : '') + hung(lang, id, 230)).join('')}</div></section>`;
      const first = open.byId.get(days.days[0]);
      const today = `<section class="fv-today"><div class="fv-wrap"><a href="${to('first-hundred')}" data-today><span class="d1">${y9()}<span data-date>${T(' 1 January', ' 年 1 月 1 日')}</span></span><span class="d2" data-today-go>${T('Page 1 opens on 1 January', '1 月 1 日翻开第 1 页')}${arrowR}</span></a></div></section>`;
      return `<div class="fv-front"><h1 class="fv-gh">${T('Cold Library', '冷冻图书馆')}</h1>${['sea', 'reader', 'near', 'homer'].map(door).join('')}${callStrip(calls, lang, P)}<section class="fv-gifts"><div class="fv-wrap"><h2 class="fv-gh">${T('Three things to give', '往外给三样东西')}</h2><div class="gs">
${gift('make-it-real', 'Make It Real', '显化', 'what has not happened yet', '还没发生的', 'Make a wish to the universe and let a lamp go.', '向宇宙许个愿，放一盏灯。', 'Let one go', '放一盏')}
${gift('eternal-cemetery', 'Eternal Cemetery', '永恒墓地', 'what is over', '已经过去的', 'A person, a cat, a website that closed: each can have a stone.', '一个人，一只猫，一个关掉的网站，都能有块碑。', 'Go in', '进去看看')}
${gift('eternal-prize', 'Eternal Prize', '永恒奖', 'for the works', '给作品', 'Most of the authors can no longer come. Accept it for them.', '作者多半领不到了，你替他领。', 'Accept it', '去领')}</div></div></section>${monthBand(lang)}<a class="co-front" href="${to('new')}"><span class="fv-wrap"><b>${H('Put yours in', '把你的放进来')}</b><span>${T('Pictures, a voice, words. Each time freezes one layer; old layers cannot be changed, new ones go on top.', '照片、录音、文字。放一次，冻一层；以前的改不了，只能往上加。')}</span><i>${T('Make a wish, or raise a stone', '许个愿，或者立块碑')}${arrowR}</i></span></a>${today}${wall}</div>`;
    },
  });

  /* ------------------------------------------------------------------ 显化 */
  const THOUGHTS = [
    { en: 'Fermat’s Last Theorem', zh: '费马大定理', n: 358, circa: 1, s: ['Fermat wrote it in the margin of a book. It was proved three and a half centuries later.', '费马写在书页边上，三百多年后才有人证出来。'] },
    { en: 'Gravitational waves', zh: '引力波', n: 99, s: ['Einstein worked them out on paper. A century later they were measured.', '爱因斯坦在纸上算出来，将近一百年后测到了。'] },
    { en: 'Halley’s Comet', zh: '哈雷彗星', n: 53, s: ['Halley said when it would come back, and did not live to see it. Others looked up for him.', '哈雷算准它会回来，没能等到。后来的人替他抬头看见了。'] },
    { en: 'Compendium of Materia Medica', zh: '本草纲目', n: 44, s: ['Li Shizhen wrote for more than twenty years. It was printed after his death.', '李时珍写了二十多年，身后才印成书。'] },
    { en: 'Records of the Grand Historian', zh: '史记', n: 19, circa: 1, s: ['A father’s last wish. His son wrote for nearly twenty years.', '父亲临终托付，儿子又写了将近二十年。'] },
  ];
  const CARE = (lang) => { const { T, to } = P(lang); return `<div class="fv-care" data-care hidden role="alert"><p><b>${T('Let’s not write this one down.', '这一句先不写。')}</b> ${T('If things are hard right now, please talk to someone.', '如果你现在很难熬，找个人说说话。')}</p><p><a href="tel:12356">12356</a> ${T('Mainland China', '中国大陆')} · <a href="tel:988">988</a> ${T('United States', '美国')} · <a href="https://findahelpline.com" rel="noopener">findahelpline.com</a> · <a href="${to('warm-room')}">${T('The Warm Room', '暖房')}</a></p></div>`; };
  const OUTCARD = (lang, keep) => { const { T } = P(lang); return `<div class="fv-out" data-out hidden><img data-img alt="" width="1080" height="1632"><p class="fv-acts"><button class="fv-btn" type="button" data-save>${T('Save the picture', '存图')}</button>${keep}</p><p class="fv-tiny" data-said role="status"></p></div>`; };
  page(lampPage(open, P, { thoughts: THOUGHTS, care: CARE, plateImg, brief, cores: ctx.cores || [] }));

  /* ------------------------------------------------------------------ 永恒墓地 */
  const names = open.authors.map((a) => ({ a, l: life(a.author.dates) })).filter((x) => x.l && x.l.d <= 1965 && !/及其|及众|（传）|（编）|、|等$/.test(x.a.author.zh || ''))
    .sort((x, y) => x.l.d - y.l.d);
  page({
    slug: 'eternal-cemetery',
    title: both('Eternal Cemetery', '永恒墓地'),
    description: both(`Stones for a person, an animal, a thing, a website that closed, a stretch of time. Freeze pictures, voices and words one layer at a time; light a lamp for the ones already here. And ${names.length} authors of the books in this library.`, `给一个人、一只猫、一样东西、一个关掉的网站，或者一段日子立块碑。照片、录音、文字一层一层冻进去，来的人点一盏灯。还有馆里这些书的 ${names.length} 位作者。`),
    bodyClass: 'fv-dark fv-over', scripts: ['forever', 'wall'],
    render: (lang) => {
      const { T, H, to } = P(lang);
      const wish = lines.find((x) => x.no === 37);
      const yr = (y, c) => { const n = Math.abs(y); return lang === 'zh' ? `${c ? S('约') : ''}${y < 0 ? S('前') : ''}${n}` : `${c ? 'c. ' : ''}${n}${y < 0 ? ' BCE' : ''}`; };
      const dates = (l) => { const c1 = l.circa; return lang === 'zh' ? `${yr(l.b, c1)}–${yr(l.d, l.circa)}` : `${c1 ? 'c. ' : ''}${Math.abs(l.b)}${l.b < 0 && l.d > 0 ? ' BCE' : ''}–${Math.abs(l.d)}${l.d < 0 ? ' BCE' : ''}`; };
      const who = (x) => `<li><a href="${x.a.works.length > 1 ? to('open-stacks/authors/' + x.a.slug) : workHref(lang, x.a.works[0])}">${T((x.a.author.en || '').replace(/\s*\([^)]*\)/g, ''), (x.a.author.zh || x.a.author.en || '').replace(/（.*?）/g, ''))}</a> <span>${dates(x.l)}</span></li>`;
      return `${hero(lang, 'graves', { cls: 'low', en: 'Eternal Cemetery', zh: '永恒墓地' })}<div class="fv-wrap">
${wish ? `<blockquote class="fv-wish"><p>${T(wish.en, wish.zh)}</p><footer><a href="${to('flyleaf/1')}">${T(fly.role.en, fly.role.zh)}</a>${T(', the night the library began', '，起念那晚')}</footer></blockquote>` : ''}
<a class="co-raise" href="${to('new')}?kind=stone"><b>${H('Raise a stone', '立块碑')}</b><span>${T('For a person, a cat, a website that closed, or a stretch of time.', '给一个人，一只猫，一个关掉的网站，或者一段日子。')}</span><i>${T('Begin', '立一块')}${arrowR}</i></a>
${stoneWalls(ctx.cores || [], lang)}
<section class="co-sec"><h2>${H('Authors of the books here', '馆里这些书的作者')}</h2></section>
<a class="fv-stone" href="${workHref(lang, open.byId.get('S-008201'))}"><b>${H('Sima Qian', '司马迁')}</b><i>${lang === 'zh' ? `${S('约前')} 145 — ${S('约前')} 86` : 'c. 145 — c. 86 BCE'}</i><span>${T('Recount what has been. Think of those to come.', '述往事，思来者。')}</span></a>
<ul class="fv-names">${names.filter((x) => x.a.author.en !== 'Sima Qian').map(who).join('')}</ul>
<p class="fv-tiny co-foot">${T('A stone is only for those who have its link, until its owner asks for the wall and someone here has read it. It can be taken out again at any time. No fees.', '立好以后只有拿到链接的人看得见；想放到墙上，馆里看过才上。随时能取走，不收钱。')}</p></div>`;
    },
  });

  /* ------------------------------------------------------------------ 永恒奖 */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const now = prizes[prizes.length - 1], won = open.byId.get(now.work);
  page({
    slug: 'eternal-prize', bodyClass: 'fv-over',
    title: both('Eternal Prize', '永恒奖'),
    description: both('Twelve a year, no money, never taken back. Most of the authors can no longer come, so whoever reads the work accepts it for them.', '一年十二个，没有奖金，给了不收回。作者多半领不到了，由读到的人替他领。'),
    render: (lang) => {
      const { T, H, to } = P(lang);
      const cells = Array.from({ length: 12 }, (_, i) => { const p = prizes.find((x) => x.year === now.year && x.month === i + 1); return p ? `<li class="on" title="${lang === 'zh' ? open.byId.get(p.work).title.zh : esc(open.byId.get(p.work).title.en)}">${SEAL}</li>` : `<li${i === 11 ? ' class="last"' : ''}>${i + 1}</li>`; }).join('');
      const why = (k, en, zh) => `<div><dt>${H(en, zh)}</dt><dd>${T(now.why[k].en, now.why[k].zh)}${now.why[k].source ? ` <a href="${esc(now.why[k].source)}" rel="noopener">${T('source', '出处')}</a>` : ''}</dd></div>`;
      return `${hero(lang, now.pic || 'boat', { cls: 'low', tx: `<p class="fv-hero-k">${H('Eternal Prize', '永恒奖')} <span>${y9(now.year)}${T(' ' + MONTHS[now.month - 1], ' 年 ' + now.month + ' 月')}</span></p><h1 class="fv-work">${D(won.title.zh)}</h1><p class="fv-sub">${lang === 'zh' ? `${S(won.author.zh)}　<span lang="en">${esc(won.title.en)}</span>` : `${esc(won.author.en)}, <em>${esc(won.title.en)}</em>`}</p>` })}<div class="fv-wrap fv-prize"><div class="fv-pz"><p class="fv-poem">${lang === 'zh' ? now.lines.zh.map((x) => S(x)).join('<br>') : now.lines.en.map(esc).join('<br>')}</p>
<p class="fv-when">${T(now.written.en, now.written.zh)}${T('. Twelve hundred years now', '，一千两百年了')}</p></div>
<div class="fv-pw"><dl class="fv-why">${why('history', 'History', '历史')}${why('beauty', 'Beauty', '审美')}${why('seeking', 'Seeking', '慕道')}</dl>
<form class="fv-form" data-accept data-work="${esc(won.title.zh)}" data-work-en="${esc(won.title.en)}" data-by="${esc(won.author.zh)}" data-by-en="${esc(won.author.en)}" data-life="${esc(won.author.dates)}" data-month="${now.month}" data-year="${now.year}" novalidate>
<label for="fv-n">${T('Your name', '你的名字')}</label><input id="fv-n" name="who" maxlength="${lang === 'zh' ? 12 : 30}" autocomplete="off"><label for="fv-w">${T('One line, after reading it', '读完写一句')}</label><textarea id="fv-w" name="text" rows="2" maxlength="${lang === 'zh' ? 40 : 90}" autocomplete="off"></textarea>
<p class="fv-acts"><button class="fv-btn solid" type="submit">${T(`Accept it for ${won.author.en}`, `替${won.author.zh}领奖`)}</button></p></form>${CARE(lang)}${OUTCARD(lang, '')}
<p class="fv-tiny">${T('He can no longer come. Your line is printed on the certificate; the library keeps no copy.', '他领不到了。你那一句印在代领书上，馆里不留底。')}</p></div>
<div class="fv-year"><ol class="fv-months" aria-label="${lang === 'zh' ? '一年十二个' : 'Twelve a year'}">${cells}</ol><p class="fv-c"><span>${T('Twelve a year. No money, never taken back.', '一年十二个。没有奖金，给了不收回。')}</span><span class="se">${T('December: an ordinary person, asked first', '十二月给一个平凡的人，先问过他')}</span></p></div></div>`;
    },
  });

  /* ------------------------------------------------------------------ 一亿年 */
  const foot1 = (x, y, k, r, cls, m) => `<g class="${cls}" transform="translate(${x} ${y}) rotate(${r}) scale(${m * k} ${k}) translate(-30 -66)"><path d="M29 128C17 128 12 117 14 104C15.500 92 12 82 8 68C4 52 9 37 27 35C46 33 54 47 52 62C50.500 75 44 84 44 98C45 114 42 128 29 128Z"/><ellipse cx="42" cy="19" rx="9" ry="12"/><ellipse cx="26.500" cy="16" rx="5.600" ry="8.200"/><ellipse cx="15.800" cy="20" rx="4.900" ry="7"/><ellipse cx="7.600" cy="26.500" rx="4.200" ry="6"/><ellipse cx="1.600" cy="34.500" rx="3.600" ry="5"/></g>`;
  const toe = (L, w) => `M${-w * 0.62} 0C${-w} ${-0.35 * L} ${-w * 0.92} ${-0.7 * L} ${-w * 0.26} ${-0.89 * L}L0 ${-L}L${w * 0.26} ${-0.89 * L}C${w * 0.92} ${-0.7 * L} ${w} ${-0.35 * L} ${w * 0.62} 0Z`;
  const ICON = {
    // Marks in stone, rendered from a height map and one low light: drawings, not photographs of the real sites.
    dino: '<img class="i-tr" src="/assets/img/trace-dino.jpg" width="840" height="840" alt="" loading="lazy">',
    feet: '<img class="i-tr" src="/assets/img/trace-feet.jpg" width="840" height="840" alt="" loading="lazy">',
    hand: '<img class="i-tr" src="/assets/img/trace-hand.jpg" width="840" height="840" alt="" loading="lazy">',
    book: `<svg viewBox="0 0 74 100" class="i-book"><rect class="cv" x="1" y="1" width="72" height="98"/><rect class="pp" x="9" y="9" width="17" height="56"/><path class="st" d="M62 1V99M62 14H73M62 38H73M62 62H73M62 86H73"/></svg>`,
    100: `<svg viewBox="0 0 118 65" class="i-100">${[0, 1].map((r) => Array.from({ length: 50 }, (_, i) => `<rect class="${!r && !i ? 's' : 'cv'}" x="${(i * 2.36).toFixed(2)}" y="${r * 35}" width="1.450" height="28"/>`).join('') + `<rect class="k" x="0" y="${r * 35 + 28}" width="118" height="1.600"/>`).join('')}</svg>`,
    1000: `<svg viewBox="0 0 50 70" class="i-one"><rect class="cv" width="50" height="70"/><rect class="pp" x="7" y="7" width="13" height="40"/></svg>`,
    10000: `<svg viewBox="0 0 50 70" class="i-one"><rect class="pp" width="50" height="70"/><path class="tx" d="M34 12V58M25 12V58M16 12V40"/></svg>`,
    1000000: '<span class="i-tile"><img src="/assets/img/hand-stencil.png" width="150" height="168" alt="" loading="lazy"></span>', // a hand on a white tile
    100000000: MARK,
  };
  page({
    slug: 'hundred-million-years', bodyClass: 'fv-over',
    title: both('A hundred million years', '一亿年'),
    description: both('What has lasted from a hundred million years ago, and what this library sends a hundred million years ahead: volumes, a page, a hand, one mark. And one file you can take with you.', '往回看一亿年，留到今天的是什么；往前走一亿年，带得走的又是什么。一百册，一页，一幅画，一个记号。还有一个文件，你可以整座带走。'),
    render: (lang) => {
      const { T, H, to } = P(lang);
      const band = (cls, h, p, s, icon) => `<section class="fv-band ${cls}${/i-tr/.test(icon) ? ' rel' : ''}"><div class="fv-wrap"><div><h3>${h}</h3><p>${p}</p><small>${s}</small></div><span class="ic" aria-hidden="true">${icon}</span></div></section>`;
      const ref = (u, en, zh) => `<a href="${u}" rel="noopener">${T(en, zh)}</a>`;
      const tone = ['f1', 'f2', 'f3', 'p2', 'p3'];
      const ahead = layers.map((l, i) => {
        const where = l.url ? ref(l.url, l.where_en, l.where_zh) : T(l.where_en, l.where_zh);
        const st = l.state ? `<time datetime="${l.state}">${l.state}</time>` : `<em>${T(l.todo_en, l.todo_zh)}</em>`;
        const extra = l.key === '100000000' ? T('. No one need understand it, only see that someone was here', '。看不懂也行，看得出有人来过') : '';
        return (i === 3 ? `<p class="fv-cut"><span>${T('Writing is little more than five thousand years old. From here on, no one will know our letters.', '写字才五千多年。再往后，没人认得我们的字了。')}</span></p>` : '') + band(tone[i], H(l.en, l.zh), T(l.what_en, l.what_zh), `${where}${extra} ${st}`, ICON[l.key]);
      }).join('');
      return `${hero(lang, 'earth', { cls: 'low', en: 'A hundred million years', zh: '一亿年', go: ['', 'Looking back: the further away, the plainer what is left.', '往回看：越往远，留下来的越简单。'] })}<div class="fv-deep">${band('p4', H('130 million years ago', '一亿三千万年前'), T('Dinosaurs walked by', '恐龙走过去'), `${T('The footprints are still there. ', '脚印还在。')}${ref('https://museum.wa.gov.au/explore/articles/wa-s-extraordinary-dinosaur-coast', 'Broome, Western Australia', '西澳，布鲁姆')}`, ICON.dino)}
${band('p3', H('3.66 million years ago', '三百六十六万年前'), T('One walked in another’s footprints', '一个踩着另一个的脚印走'), `${T('The footprints are still there. ', '脚印还在。')}${ref('https://elifesciences.org/articles/19568', 'Australopithecus, Laetoli, Tanzania', '南方古猿，坦桑尼亚，莱托里')}`, ICON.feet)}
${band('p2', H('67,800 years ago', '六万七千八百年前'), T('A hand was held against a rock wall', '一只手按在岩壁上'), `${T('At least that long ago. ', '至少这么久了。')}${ref('https://www.nature.com/articles/s41586-025-09968-y', 'Muna Island, Indonesia', '印尼，穆纳岛')}`, ICON.hand)}
${band('p1', H('2,100 years ago', '两千一百年前'), T('One book, the Records of the Grand Historian', '一部《史记》'), T('The first copy is long gone. People kept copying it.', '原稿早没了，靠人一代代抄下来。'), ICON.book)}
<section class="fv-nine"><div class="fv-wrap"><h3>${H('900 years ago', '九百年前')}</h3><p>${T('One long painting. Whoever made it left no name.', '一卷山水，画的人没留名字')}</p></div>${longScroll(lang)}<div class="fv-wrap"><blockquote>${lang === 'zh' ? `${S('物经累变而尚存，')}<br>${S('是物之有寿者也。')}` : 'It has been through change after change, and it is still here. This is a thing with a long life.'}</blockquote><small>${T('Yang Mao, aged eighty, written after the painting in 1380. ', '杨懋，八十岁，1380 年写在画后。')}<a href="${plateHref(lang, open.plateById.get('G-009216'))}">${T('Streams and Mountains without End', '《溪山无尽图》')}</a></small></div></section>
<section class="fv-now"><div class="fv-wrap">${SEAL}<div><b>${H('Today', '今天')}</b><span>${y9(FIRST, true)}<span data-date>${T(' 1 January', ' 年 1 月 1 日')}</span></span><small>${T('The year has nine places, enough for a hundred million years.', '年份留了九位，够写到一亿年以后。')}</small></div><p>${T('Looking ahead: the further on, the fewer can read it, so the less we send.', '往前走：越往后，看得懂的越少，带的就越少。')}</p></div></section>
${ahead}
<section class="fv-inf"><div class="fv-wrap"><div><h2>${H('Carving is one way. Copying is the other.', '刻是一条路，抄是另一条')}</h2><p>${T('Every word in this library fits in one file, about the size of a photo on your phone. Take a copy, and it has one more life. Inside it says how to open the library again.', '整座馆的字压成一个文件，跟一张手机照片差不多大。你带走一份，它就多活一份。里面写了怎么重新开馆。')}</p><p class="fv-acts"><a class="fv-btn" href="/cold-library.zip" download>${T('Take the whole library', '带走整座馆')}　${mb}</a></p></div><svg class="i-inf" viewBox="0 0 96 50" aria-hidden="true"><path d="M48 25C39 11 29 4 19 4C9 4 3 13 3 25C3 37 9 46 19 46C29 46 39 39 48 25C57 11 67 4 77 4C87 4 93 13 93 25C93 37 87 46 77 46C67 46 57 39 48 25Z"/></svg></div></section></div>`;
    },
  });

  /* ------------------------------------------------------------------ 头一百年 */
  const monthLen = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  page({
    slug: 'first-hundred', bodyClass: 'fv-over',
    title: both('The first hundred years', '头一百年'),
    description: both('A page a day, a volume a year. The first hundred volumes, from 2027 to 2126.', '一天一页，一年一册。头一百册，从 2027 年到 2126 年。'),
    render: (lang) => {
      const { T, H, to } = P(lang);
      let n = 0;
      const cal = monthLen.map((len, m) => `<li><span>${m + 1}</span>${Array.from({ length: len }, (_, i) => { n++; return `<a href="${to('page/' + n)}" data-n="${n}" aria-label="${lang === 'zh' ? `${m + 1} 月 ${i + 1} 日，第 ${n} 页` : `${i + 1} ${MONTHS[m]}, page ${n}`}"></a>`; }).join('')}</li>`).join('');
      return `${hero(lang, 'shelf', { cls: 'low', en: 'The first hundred years', zh: '头一百年' })}<div class="fv-wrap"><p class="fv-lead">${T('A page a day, a volume a year.', '一天一页，一年一册。')}</p>
<div class="fv-shelf" role="img" aria-label="${lang === 'zh' ? '一百册，头一册是 2027 年' : 'A hundred volumes; the first is 2027'}">${Array.from({ length: 5 }, (_, r) => `<div class="row">${Array.from({ length: 20 }, (_, i) => (r || i ? '<i></i>' : `<i class="on">${SEAL}</i>`)).join('')}</div><div class="yr"><span>${2027 + r * 20}</span><span>${2046 + r * 20}</span></div>`).join('')}</div>
<section class="fv-vol"><h2>${H('Volume 1', '第一册')} <span>${y9()}</span></h2><p class="fv-more-row"><a class="fv-more" href="${to('flyleaf/1')}">${T(`Flyleaf: ${lines.length} lines by ${fly.by.en}`, `扉页：${fly.by.zh} 写的 ${lines.length} 句`)}${arrowR}</a></p><ol class="fv-cal">${cal}</ol><p class="fv-tiny" data-cal-note>${T('Page 1 opens on 1 January 2027.', '第 1 页，2027 年 1 月 1 日翻开。')}</p></section></div>`;
    },
  });

  /* ------------------------------------------------------------------ 扉页 */
  page({
    slug: 'flyleaf/1',
    title: both('Flyleaf of volume 1', '第一册扉页'),
    description: both('Each volume keeps its flyleaf for the librarian of that year. Volume 1, by ' + fly.by.en + '.', '每册的扉页留给当年的守馆人。第一册，' + fly.by.zh + ' 写。'),
    render: (lang) => {
      const { T, H, other } = P(lang);
      const themes = [...new Map(lines.map((x) => [x.theme, x.theme_en]))];
      const dt = (s) => { const [y, m, d] = s.split('-').map(Number); return `${y}.${m}.${d}`; };
      const li = (x) => `<li id="n${x.no}"><p class="a">${lang === 'zh' ? S(x.zh) : esc(x.en)}</p><p class="b">${other(x.en, x.zh)}</p>${x.later ? `<p class="l">${T('Later: ', '后来：')}${T(x.later.en, x.later.zh)}</p>` : ''}<p class="m"><span class="y9">${dt(x.date)}</span></p></li>`;
      return `<div class="fv-wrap fv-fly"><p class="fv-pt"><b>${H('Volume 1', '第一册')}</b><span>${y9()}</span></p><h1 class="fv-h">${H('Flyleaf', '扉页')}</h1><p class="fv-sign">${T(fly.by.en, fly.by.zh)}</p><p class="fv-sub">${T(fly.role.en, fly.role.zh)}</p>${themes.map(([zh, en]) => `<section><h2>${H(en, zh)}</h2><ol>${lines.filter((x) => x.theme === zh).map(li).join('')}</ol></section>`).join('')}</div>`;
    },
  });

  /* ------------------------------------------------------------------ 一天一页 */
  const strip = (s) => s.replace(/[，。、；：？！「」『』《》〈〉“”‘’（）…—·\s/]/g, '');
  const dateOf = (n) => { let m = 0; while (n > monthLen[m]) n -= monthLen[m++]; return [m + 1, n]; };
  days.days.forEach((id, i) => {
    const n = i + 1, r = recOf(id);
    if (!r) throw new Error(`days.json: ${id} is not on the shelves`);
    const plate = id[0] === 'G', who = plate ? r.artist : r.author, [m, dd] = dateOf(n);
    const line = days.lines[id] || (plate ? null : r.excerpt);
    page({
      slug: 'page/' + n, songKey: 'page/' + n, noindex: true,
      title: (lang) => t(lang)(`Page ${n}`, `第 ${n} 页`),
      description: (lang) => (plate ? r.title[lang] || r.title.en : (lang === 'zh' ? line.zh : line.en).replace(/\n| \/ /g, ' ')),
      render: (lang) => {
        const { T, H, to } = P(lang);
        const by = who[lang] || who.en, ti = r.title[lang] || r.title.en;
        let art;
        if (plate) {
          const w = r.image.width, h = r.image.height;
          art = `<figure class="fv-art"><img src="/assets/plates/${r.id}-sm.jpg" srcset="/assets/plates/${r.id}-480.jpg 480w, /assets/plates/${r.id}-sm.jpg 820w, /assets/plates/${r.id}.jpg 1600w" sizes="(min-width: 900px) 640px, 100vw" width="${w}" height="${h}" alt="${esc((r.alt && (r.alt[lang] || r.alt.en)) || ti)}"></figure>`;
        } else if (isChineseText(r)) {
          const cs = line.zh.split(/[，。；：？！、\n]+|——|…+/).map(strip).filter(Boolean), max = Math.max(...cs.map((x) => x.length)), all = cs.join('').length;
          const tall = max <= 9 && cs.length <= 4, size = tall ? Math.floor(Math.min(400 / (max * 1.12), 326 / (cs.length * 1.36), 80) / 4) * 4 : all <= 24 ? 36 : all <= 34 ? 32 : 28;
          art = `<div class="fv-big ${tall ? 'v' : 'hz'} z${size}">${tall ? cs.map((x) => `<p>${D(x)}</p>`).join('') : `<p>${D(line.zh)}</p>`}</div><div class="fv-tr"><p lang="en">${esc(line.en).replace(/\n| \/ /g, '<br>')}</p></div>`;
        } else {
          const orig = line.orig || line.en, len = orig.length, lg = /^en/.test(String(r.lang)) ? 'en' : String(r.lang).slice(0, 2);
          art = `<div class="fv-big la ${len <= 70 ? 'l1' : len <= 150 ? 'l2' : 'l3'}" lang="${lg}"><p>${esc(orig).replace(/\n| \/ /g, '<br>')}</p></div><div class="fv-tr"><p lang="zh-CN" class="cn">${S(line.zh).replace(/\n| \/ /g, '<br>')}</p>${lg !== 'en' ? `<p lang="en">${esc(line.en).replace(/\n| \/ /g, '<br>')}</p>` : ''}</div>`;
        }
        const l = life(who.dates), cw = /约|c\.|traditional|相传/.test(`${(r.year_display && (r.year_display.zh || '') + (r.year_display.en || '')) || ''}`);
        const okLife = l && !/及其|、|等$|（编）/.test(who.zh || '') && r.year >= l.b && r.year <= l.d + 60;
        const nm = lang === 'zh' ? S(String(by).replace(/（.*?）/g, '')) : esc(String(by).replace(/\s*\([^)]*\)/g, '')), tt = lang === 'zh' ? S(`《${String(ti).replace(/[《》]/g, '')}》`) : `<em>${esc(r.title.en || ti)}</em>`;
        return `<article class="fv-wrap fv-day${plate ? ' pl' : ''}" data-page="${n}"><h1 class="vh">${lang === 'zh' ? `第 ${n} 页` : `Page ${n}`}</h1><div class="fv-early" data-early hidden><p>${T('This page opens on', '这一页翻开的日子')}</p><b>${lang === 'zh' ? `${m} ${S('月')} ${dd} ${S('日')}` : `${dd} ${MONTHS[m - 1]}`}</b></div>
<div class="fv-sheet" data-sheet>${art}<div class="fv-src"><p>${nm}${lang === 'zh' ? '' : ', '}${tt} <a href="${plate ? plateHref(lang, r) : workHref(lang, r)}">${plate ? T('The picture', '看原图') : T('Read it all', '读全文')}${arrowR}</a></p><p class="fv-lived">${lived(lang, { who: nm, life: okLife ? l : null, thing: plate ? { photograph: ['This photograph', '这张照片'], object: ['This piece', '这件东西'] }[r.kind] || ['This picture', '这幅画'] : ['This line', '这一句'], year: r.year, circa: cw })}</p></div></div>
<nav class="fv-turn" aria-label="${lang === 'zh' ? '翻页' : 'Turn the page'}"><span>${n > 1 ? `<a href="${to('page/' + (n - 1))}" rel="prev">← ${T('before', '前一天')}</a>` : `<a href="${to('flyleaf/1')}">← ${T('flyleaf', '扉页')}</a>`}</span><b>${y9()}<span>${lang === 'zh' ? ` ${S('年')} ${m} ${S('月')} ${dd} ${S('日')}` : `, ${dd} ${MONTHS[m - 1]}`}</span></b><span data-next>${n < 365 ? `<a href="${to('page/' + (n + 1))}" rel="next">${T('after', '后一天')} →</a>` : `<a href="${to('first-hundred')}">${T('the shelf', '回书架')} →</a>`}</span></nav>
<p class="fv-tiny fv-pn">${lang === 'zh' ? `${S('第')} ${n} ${S('页，后面还有三百六十五亿多页。')}` : `Page ${n}, and more than 36.5 billion to go.`}</p></article>`;
      },
    });
  });

  /* ------------------------------------------------------------------ 博物馆 */
  const listed = new Set(MUSEUM.flatMap((m) => m.ids));
  MUSEUM[MUSEUM.length - 1].ids.push(...open.plates.map((p) => p.id).filter((x) => !listed.has(x)));
  page({
    slug: 'museum', bodyClass: 'fv-dark fv-over fv-museum',
    title: both('Museum', '博物馆'),
    description: both(`${open.plates.length} paintings, prints, photographs and objects, all free to use: moonlight, snow, light indoors, mountains and water, tea. Each says who made it, when, and where it is kept.`, `${open.plates.length} 件能自由使用的画、版画、照片和器物：月光、雪、屋里的光、山水、茶。每件都写着是谁、哪年、现在收在哪。`),
    render: (lang) => {
      const { T, H, to } = P(lang);
      return `${hero(lang, 'moon', { cls: 'low', en: 'Museum', zh: '博物馆', go: ['', `${open.plates.length} works, all free to use. Each says where it comes from.`, `${open.plates.length} 件，都能拿去用，每件写着出处。`] })}${MUSEUM.map((m) => `<section class="fv-room"${m.at ? ` id="${m.at}"` : ''}><div class="fv-wrap"><h2>${H(m.en, m.zh)} <small>${lang === 'zh' ? `<span lang="en">${esc(m.en)}</span>` : ''}</small></h2>${m.at === 'tea' ? `<p class="fv-room-go"><a href="${to('matcha')}">${T('How to whisk a bowl of matcha', '抹茶怎么打')}${arrowR}</a></p>` : ''}${m.ids[0] === 'G-009216' ? '' : `<div class="fv-lead1">${hung(lang, m.ids[0], 0)}</div>`}</div>${m.ids[0] === 'G-009216' ? `${longScroll(lang)}<div class="fv-wrap fv-lead1">${label(lang, m.ids[0])}</div>` : ''}<div class="fv-strip hang">${m.ids.slice(1).map((id) => hung(lang, id, 230)).join('')}</div></section>`).join('')}`;
    },
  });

  /* ------------------------------------------------------------------ 抹茶 */
  page(matchaPage(open, P));

  /* ------------------------------------------------------------------ 送出去 */
  callPages(calls, open, P, { plateImg, brief, accounts: !!ctx.accounts }).forEach(page);
  if (ctx.accounts) page(accountsPage(ctx.accounts, open, P, { plateImg, brief }));

  /* ------------------------------------------------------------------ 目录 */
  page({
    slug: 'contents',
    title: both('Contents', '目录'),
    description: both('Every room in the library, old and new.', '馆里所有的房间，新的和旧的。'),
    render: (lang) => {
      const { T, H, to } = P(lang), num = (k) => k.toLocaleString('en');
      const li = (s, en, zh, note = '') => `<li><a href="${s.startsWith('/') ? s : to(s)}"${s.startsWith('/') ? ' download' : ''}><b>${T(en, zh)}</b><span>${note}</span></a></li>`;
      const w = (k, en, zh) => `${num(k)} ${T(en, zh)}`;
      const block = (en, zh, items) => `<section><h2>${H(en, zh)}</h2><ul>${items.join('')}</ul></section>`;
      return `<div class="fv-wrap fv-toc"><h1 class="fv-h">${H('Contents', '目录')}</h1><div class="cols">
${block('To put in', '放进来的', [li('new', 'Make a wish or raise a stone', '许个愿，立块碑', T('pictures, a voice, words', '照片、录音、文字'))])}
${block('To send out', '送出去的', [li('send-out', 'Send Something Out', '送出去', T('a name, a letter, a voice', '名字、信、声音')), ...calls.filter((c) => c.sort === 'dated').map((c) => li('send-out/' + c.id, c.title.en, c.title.zh, c.day_only ? T(byDay(c, 'en').replace(/^Closes /, 'until '), byDay(c, 'zh')) : T(closesText(c, 'en').replace(/^.*, /, 'until '), closesText(c, 'zh').replace(/^北京时间 (.*) [\d:]+$/, '$1截止')))), ...(ctx.accounts ? [li('send-out/accounts', 'Your accounts, afterwards', '账号以后怎么办', T('Apple, Google, Facebook', '微信、QQ、支付宝'))] : [])])}
${block('To give', '往外给的', [li('make-it-real', 'Make It Real', '显化', T('what has not happened yet', '还没发生的')), li('eternal-cemetery', 'Eternal Cemetery', '永恒墓地', T('what is over', '已经过去的')), li('eternal-prize', 'Eternal Prize', '永恒奖', T('for the works', '给作品')), li('eternal-room', 'The Eternal Room', '永恒屋', T('seal a wish until a day', '封一句话，到日子再拆')), li('/cold-library.zip', 'The whole library', '整座馆', mb)])}
${block('To go by', '往前走的', [li('hundred-million-years', 'A Hundred Million Years', '一亿年'), li('first-hundred', 'The First Hundred Years', '头一百年', T('a page a day', '一天一页')), li('flyleaf/1', 'Flyleaf of volume 1', '第一册扉页', T(fly.by.en, fly.by.zh))])}
${block('To read', '收着的', [li('open-stacks', 'Open Stacks', '开架书库', w(open.works.length, 'works in full', '部全文')), li('books', 'Catalogue', '书目', w(ctx.cat.books.length, 'books', '本')), li('music', 'Record Room', '唱片室', w(ctx.cat.albums.length, 'albums', '张')), li('museum', 'Museum', '博物馆', w(open.plates.length, 'works', '件')), ...months.slice().reverse().map((m) => li('exhibition/' + m.id, `${MON[+m.id.split('-')[1] - 1]}: ${m.title.en}`, `${ZHM[+m.id.split('-')[1] - 1]}月展：${m.title.zh}`, T(monthName(m, 'en'), monthName(m, 'zh')))), li('matcha', 'Matcha', '抹茶', T('how to whisk a bowl', '怎么打一碗')), li('charts', 'Charts', '榜单'), li('reference', 'Reference Room', '资料室', w(ctx.ref.entries.length, 'open resources', '个')), li('open-stacks/claude', 'Claude’s shelf', 'Claude 的书架')])}
${block('To keep', '留人留事的', [li('exhibits', 'Exhibits', '展位'), li('plaques', 'Plaques', '铭牌'), li('memorial', 'Memorial', '纪念'), li('wardens', 'Wardens', '守馆人'), li('accession', 'Front Desk', '前台'), li('collect', 'Collection Desk', '领取处'), li('sealed', 'Sealed layer', '封存层'), li('vault', 'Cold Vault', '冷库')])}
${block('The house', '这座馆', [li('2026', 'The library of 2026', '2026 年的旧馆', T('as it was', '原样留着')), li('about', 'About', '关于'), li('rules', 'House rules', '馆规'), li('librarians', 'Librarians', '馆员'), li('warm-room', 'The Warm Room', '暖房')])}</div></div>`;
    },
  });
  return out;
}
