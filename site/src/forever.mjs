// The rooms of 2026-12-28 (founder: "按照万年一亿年来设计 无限趋近于永恒"). The library does not only keep things, it gives:
// 显化 to the living, 永恒墓地 to those who have gone, 永恒奖 to works; judged by history, beauty and seeking.
// One picture runs through all of it: two dates and a line. A person's line stops, a thought's line is walked on by
// others, a work's line is still going. Pages here use their own frame (header, footer, type, colours): `.fv`.
// Data: catalog/forever/. Type: song.mjs (Cold Song). Script: assets/js/forever.js. Styles: css/70-forever.css.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc, t, href, REPO, htmlLang } from './lib.mjs';
import { D, S } from './song.mjs';
import { WORDMARK } from './wordmark.mjs';
import { workHref, plateHref, isChineseText } from './stacks.mjs';

const json = (root, f) => JSON.parse(readFileSync(join(root, 'catalog/forever', f), 'utf8'));
const FIRST = 2027;                                  // volume 1
const both = (en, zh) => ({ en, zh });

// ---------- marks ----------
const REN = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-3 0L7 0L4.6 10C-3 26-17 38-38 45L-40 41.5C-22 33-8.5 19-3 0Z"/><path d="M4 12.5C11 26 23 35 43 38.5L43 42.5C34 43 29.5 46 26 51C13.5 43 5.6 31 1.4 17.5Z"/></g>`;
const TWO = REN(49, 5, 0.86) + REN(48.5, 46, 1);
// 仌, the oldest way of writing ice; it also looks like one person after another. Drawn here, no font involved.
export const SEAL = `<svg class="fv-seal" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect width="100" height="100"/><g transform="translate(7.5 8.5) scale(.84)">${TWO}</g></svg>`;
const MARK = `<svg class="fv-mark" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="currentColor">${TWO}</g></svg>`;

// ---------- frame ----------
export const ROOMS = [
  ['make-it-real', 'Make It Real', '显化'], ['eternal-cemetery', 'Eternal Cemetery', '永恒墓地'],
  ['eternal-prize', 'Eternal Prize', '永恒奖'], ['hundred-million-years', 'A Hundred Million Years', '一亿年'],
];
const top = (lang, slug) => {
  const T = t(lang), other = lang === 'en' ? 'zh' : 'en';
  const at = (s) => (slug === s ? ' aria-current="page"' : '');
  return `<header class="fv-head"><div class="fv-wrap"><div class="fv-top">
  <a class="fv-brand" href="${href(lang, '')}" aria-label="${T('Cold Library, front page', '冷冻图书馆，首页')}">${SEAL}${WORDMARK}<span class="fv-lat">Cold Library</span></a>
  <nav class="fv-nav" aria-label="${T('Rooms', '各间')}">${ROOMS.map(([s, en, zh]) => `<a href="${href(lang, s)}"${at(s)}>${lang === 'zh' ? S(zh) : en}</a>`).join('')}</nav>
  <span class="fv-tools"><a href="${href(lang, 'contents')}"${at('contents')}>${lang === 'zh' ? S('目录') : 'Contents'}</a><a href="${href(other, slug)}" hreflang="${htmlLang(other)}" lang="${htmlLang(other)}" data-switch-lang="${other}">${lang === 'zh' ? 'EN' : S('中文')}</a></span>
</div><div class="fv-ww" aria-hidden="true"></div></div></header>`;
};
const foot = (lang) => {
  const T = (en, zh) => (lang === 'zh' ? S(zh) : esc(en));
  const a = (s, en, zh) => `<a href="${href(lang, s)}">${T(en, zh)}</a>`;
  return `<footer class="fv-foot"><div class="fv-wrap"><p class="fv-links">${a('contents', 'Contents', '目录')}${a('2026', 'The library of 2026', '2026 年的旧馆')}${a('rules', 'House rules', '馆规')}${a('about', 'About', '关于')}<a href="${REPO}">${T('Source', '源代码')}</a></p><p><a href="${href(lang, 'warm-room')}">${T('Not okay right now? The Warm Room', '如果你现在不太好：暖房')} →</a></p></div></footer>`;
};
export const foreverChrome = (lang, slug) => ({ header: top(lang, slug), footer: foot(lang) });

// ---------- the two lines ----------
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
const pct = (x) => `${Math.max(0, Math.min(100, x)).toFixed(1)}%`;
const bar = (inner, cls = '') => `<svg class="fv-l${cls}" width="100%" height="14" aria-hidden="true" focusable="false">${inner}</svg>`;
const ink = (x, w) => `<rect class="k" x="${pct(x)}" y="5.5" width="${pct(w)}" height="3"/>`;
const ice = (x, w) => `<rect class="c" x="${pct(x)}" y="5" width="${pct(w)}" height="4"/>`;
const tick = (x, cls = 'k', dx = 0) => `<rect class="${cls}" x="${pct(x)}" y="1" width="2" height="12"${dx ? ` transform="translate(${dx})"` : ''}/>`;
const ring = (x, dx = 0) => `<circle class="o" cx="${pct(x)}" cy="7" r="4.8"${dx ? ` transform="translate(${dx})"` : ''}/>`;
const arrow = `<svg x="100%" y="0" width="13" height="14" overflow="visible"><path class="c" d="M-1 0L12 7L-1 14Z"/></svg>`;
// A line on which the work or thought is still going: a person's line above, the work's below, on one scale.
function twoLines(lang, { who, wl, born, died, circa, what, year, circaWork }) {
  const T = t(lang), Y = FIRST, from = born ?? year, all = span(from, Y);
  const n = born != null ? span(born, died) : 0, age = span(year, Y);
  const yrs = (c, k, cls = '') => (lang === 'zh' ? `${c ? S('约') + ' ' : ''}<span${cls}>${k}</span> ${S('年')}` : `${c ? 'about ' : ''}<span${cls}>${k.toLocaleString('en')}</span> years`);
  return `<div class="fv-two">
${born != null ? `<div class="fv-k"><b>${who}</b><i>${yrs(circa, n)}</i></div>${bar(ink(0, Math.max(1.4, (n / all) * 100)) + ring(Math.max(1.4, (n / all) * 100), 2))}` : ''}
<div class="fv-k"><b>${what}</b><i>${yrs(circaWork, age, ` data-since="${year}"`)}${lang === 'zh' ? S('，还在走') : ', still going'}</i></div>${bar(`<rect class="c" x="${pct((span(from, year) / all) * 100)}" y="5" width="${pct(100 - (span(from, year) / all) * 100)}" height="4"/>${arrow}`, ' fv-go')}</div>`;
}

// ---------- the curve on the front page ----------
// The thick line is forever; the curve gets closer and never touches. Each step along the bottom is a hundred times the last.
function curve(lang, w, o) {
  const { top: y0, h, th, fs, lw, r, bleed, cls } = o;
  const T = (en, zh) => (lang === 'zh' ? S(zh) : esc(en)), TD = (en, zh) => (lang === 'zh' ? D(zh) : esc(en));
  const X = (k) => (w * k) / 8.62, Yf = (x) => y0 + th + 4.5 + h * Math.exp(-x / (w * 0.272));
  const path = (a, b) => { let s = ''; for (let i = 0; i <= 60; i++) { const x = a + ((b - a) * i) / 60; s += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + Yf(x).toFixed(1); } return s; };
  const base = y0 + th + 4.5 + h + fs * 0.9, H = base + fs * 3.1, a = X(2), b = X(3.32), f = (n) => +n.toFixed(1);
  const ticks = [[0, ['Today', '今天'], ['page 1', '第 1 页']], [2, ['100 years', '一百年'], ['100 vols', '一百册']], [4, ['10,000 years', '一万年'], ['1 page', '一页']],
    [6, ['1 million', '一百万年'], ['1 picture', '一幅画']], [8, ['100 million', '一亿年'], ['1 mark', '一个记号']]];
  return `<svg class="fv-curve ${cls}" viewBox="0 0 ${w} ${f(H)}" aria-hidden="true" focusable="false">
<rect class="k" x="0" y="${y0}" width="${w + bleed}" height="${th}"/><text class="d" x="${w}" y="${f(y0 - fs * 0.55)}" text-anchor="end" font-size="${f(fs * 1.12)}">${TD('Forever', '永恒')}</text>
<path class="h" d="M0 ${f(base)}H${w + bleed}"/>${ticks.slice(1).map(([k]) => `<path class="m" d="M${f(X(k))} ${f(base - fs * 0.5)}V${f(base)}"/>`).join('')}
<path class="ice" d="${path(r, b)}" stroke-width="${lw}"/><path class="ice" d="${path(b, w + bleed)}" stroke-width="${f(lw * 0.72)}" stroke-dasharray="${f(lw * 1.9)} ${f(lw * 1.5)}"/>
<circle class="o" cx="${f(a)}" cy="${f(Yf(a))}" r="${r}" stroke-width="${f(lw * 0.9)}"/><text x="${f(a + r * 1.9)}" y="${f(Yf(a) + fs * 1.3)}" font-size="${fs}">${T('A person goes a hundred years', '一个人，走一百年')}</text>
<circle class="c" cx="${f(b)}" cy="${f(Yf(b))}" r="${f(r * 0.92)}"/><text x="${f(b + r * 1.9)}" y="${f(Yf(b) + fs * 1.35)}" font-size="${fs}">${T('The Shiji: 2,100 years so far', '《史记》，走了两千一百年')}</text>
<rect class="s" x="0" y="${f(Yf(r) - r)}" width="${r * 2}" height="${r * 2}"/>
${ticks.map(([k, p, q]) => { const an = k ? 'middle' : 'start'; return `<text class="mu" x="${f(X(k))}" y="${f(base + fs * 1.35)}" text-anchor="${an}" font-size="${f(fs * 0.93)}">${T(...p)}</text><text class="st" x="${f(X(k))}" y="${f(base + fs * 2.75)}" text-anchor="${an}" font-size="${f(fs * 1.02)}">${T(...q)}</text>`; }).join('')}</svg>`;
}

const y9 = (y = FIRST) => { const s = String(y).padStart(9, '0'), n = s.search(/[1-9]/); return `<span class="y9" data-y9><u>${s.slice(0, n)}</u>${s.slice(n)}</span>`; };
const arrowR = '<span aria-hidden="true"> →</span>';

export function foreverPages(ctx) {
  const root = ctx.root, open = ctx.open;
  const days = json(root, 'days.json'), layers = json(root, 'layers.json').layers, prizes = json(root, 'prizes.json').prizes, fly = json(root, 'flyleaf-1.json');
  const lines = fly.lines.filter((x) => !fly.off.includes(x.no));
  const mb = (ctx.seed.length / 1e6).toFixed(1) + ' MB';
  const recOf = (id) => open.byId.get(id) || open.plateById.get(id);
  const out = [];
  const page = (p) => out.push({ frame: 'forever', scripts: ['forever'], image: both('/assets/img/forever-en.png', '/assets/img/forever-zh.png'), ...p, songKey: p.songKey || p.slug || 'front' });
  const P = (lang) => ({ T: (en, zh) => (lang === 'zh' ? S(zh) : esc(en)), H: (en, zh) => (lang === 'zh' ? D(zh) : esc(en)), to: (s) => href(lang, s), other: (en, zh) => (lang === 'zh' ? `<span lang="en">${esc(en)}</span>` : `<span lang="zh-CN">${S(zh)}</span>`) });
  // title with its counterpart in the other language underneath
  const h1 = (lang, en, zh, tag = 'h1') => { const { H, other } = P(lang); return `<${tag} class="fv-h">${H(en, zh)}</${tag}><p class="fv-sub">${other(en, zh)}</p>`; };

  /* ------------------------------------------------------------------ front page */
  page({
    slug: '',
    title: both('Cold Library', '冷冻图书馆'),
    description: both('A library that means to stay open for a hundred million years. Write down one thought, leave a name for someone who has gone, accept a prize for a poet who cannot come. ' + open.works.length + ' works to read in full.',
      '一座打算开一亿年的图书馆。写下一个念头，给走了的人留一个名字，替古人领一个奖。还有 ' + open.works.length + ' 部书可以读全文。'),
    render: (lang) => {
      const { T, H, to } = P(lang);
      const gift = (s, en, zh, fen, fzh, pen, pzh, gen, gzh) => `<a class="fv-gift" href="${to(s)}"><span class="g1"><b>${H(en, zh)}</b><small>${T(fen, fzh)}</small></span><span class="g2">${T(pen, pzh)}</span><span class="g3">${T(gen, gzh)}${arrowR}</span></a>`;
      const faceA = `<section class="fv-face" data-face="1"><div class="fv-wrap">${h1(lang, 'Ever closer to forever', '无限趋近于永恒')}<p class="fv-say">${T('A library that means to stay open for a hundred million years.', '一座打算开一亿年的图书馆。')}</p>
<a class="fv-fig" href="${to('hundred-million-years')}" aria-label="${lang === 'zh' ? '看看一亿年：今天第 1 页，一百年一百册，一万年一页，一百万年一幅画，一亿年一个记号' : 'A hundred million years: page 1 today, a hundred volumes in 100 years, one page in 10,000, one picture in a million, one mark in 100 million'}">${curve(lang, 338, { top: 22, h: 112, th: 5, fs: lang === 'zh' ? 14 : 12.5, lw: 3, r: 6, bleed: 60, cls: 'small' })}${curve(lang, 1080, { top: 30, h: 150, th: 8, fs: 18, lw: 4.6, r: 9, bleed: 900, cls: 'wide' })}</a>
<p class="fv-cap">${T('A person stops. The thought goes on, closer and closer, and never quite there.', '人会停，念头接着走。越走越近，永远差一点。')} <a class="fv-more" href="${to('hundred-million-years')}">${T('See the hundred million years', '看看一亿年')}${arrowR}</a></p></div></section>`;
      const faceB = `<section class="fv-face" data-face="2"><div class="fv-wrap">${h1(lang, 'Some thoughts take more than one life', '念头比人活得久', 'h2')}
${twoLines(lang, { who: `${H('Sima Qian', '司马迁')}`, born: -145, died: -86, circa: true, what: H('His Records of the Grand Historian', '他写的《史记》'), year: -91, circaWork: true })}
<p class="fv-more-row"><a class="fv-more" href="${to('make-it-real')}">${T('Other thoughts that others finished', '还有哪些念头，是别人替他走完的')}${arrowR}</a></p></div></section>`;
      const first = open.byId.get(days.days[0]);
      const today = `<section class="fv-today"><div class="fv-wrap"><a href="${to('first-hundred')}" data-today><span class="d1">${y9()}<span data-date>${T(' 1 January', ' 年 1 月 1 日')}</span></span><span class="d2" data-today-go>${T('Page 1 opens on 1 January', '1 月 1 日翻开第 1 页')}${arrowR}</span></a><p class="fv-tiny">${T('The year has nine places, enough for a hundred million years.', '年份留了九位，够写到一亿年以后。')}</p></div></section>`;
      return `<div class="fv-front">${faceA}<section class="fv-gifts"><div class="fv-wrap"><h2 class="fv-gh">${T('Three things to give', '往外给三样东西')}</h2><div class="gs">
${gift('make-it-real', 'Make It Real', '显化', 'for the living', '给活着的人', 'Write down one thought. Take a slip with today’s date on it.', '写下一个念头，领一张标着今天的纸。', 'Write it down', '写下来')}
${gift('eternal-cemetery', 'Eternal Cemetery', '永恒墓地', 'for those who have gone', '给走了的人', 'A name, two dates, one line.', '一个名字，两个日子，一句话。', 'Go in', '进去看看')}
${gift('eternal-prize', 'Eternal Prize', '永恒奖', 'for the works', '给作品', 'Most of the authors can no longer come. Accept it for them.', '作者多半领不到了，你替他领。', 'Accept it', '去领')}</div></div></section>${today}${faceB}</div>`;
    },
  });

  /* ------------------------------------------------------------------ 显化 */
  const THOUGHTS = [
    { en: 'Fermat’s Last Theorem', zh: '费马大定理', n: 358, circa: 1, at: 28 / 358, a: ['c. 1637, written in a margin', '约 1637 写在书边上'], b: ['1995, proved by others', '1995 别人证出来，发表'] },
    { en: 'Gravitational waves', zh: '引力波', n: 99, at: 39 / 99, a: ['1916, worked out on paper', '1916 算出来'], b: ['2015, measured', '2015 真的测到了'] },
    { en: 'Halley’s Comet', zh: '哈雷彗星', n: 53, at: 37 / 53, a: ['1705, he said it would return', '1705 算出它会回来'], b: ['1758, others saw it return', '1758 别人看见它回来'] },
    { en: 'Records of the Grand Historian', zh: '史记', n: 19, circa: 1, at: 0, a: ['110 BCE, a father’s dying charge', '前 110 父亲临终托付'], b: ['c. 91 BCE, his son finished it', '约前 91 儿子写成'] },
    { en: 'Compendium of Materia Medica', zh: '本草纲目', n: 44, at: 41 / 44, a: ['1552, begun', '1552 动笔'], b: ['1596, printed by others', '1596 别人替他印出来'] },
  ];
  const CARE = (lang) => { const { T, to } = P(lang); return `<div class="fv-care" data-care hidden role="alert"><p><b>${T('Let’s not write this one down.', '这一句先不写。')}</b> ${T('If things are hard right now, please talk to someone.', '如果你现在很难熬，找个人说说话。')}</p><p><a href="tel:12356">12356</a> ${T('Mainland China', '中国大陆')} · <a href="tel:988">988</a> ${T('United States', '美国')} · <a href="https://findahelpline.com" rel="noopener">findahelpline.com</a> · <a href="${to('warm-room')}">${T('The Warm Room', '暖房')}</a></p></div>`; };
  const OUTCARD = (lang, keep) => { const { T } = P(lang); return `<div class="fv-out" data-out hidden><img data-img alt="" width="1080" height="1632"><p class="fv-acts"><button class="fv-btn" type="button" data-save>${T('Save the picture', '存图')}</button>${keep}</p><p class="fv-tiny" data-said role="status"></p></div>`; };
  page({
    slug: 'make-it-real',
    title: both('Make it real', '显化你的世界'),
    description: both('Every real thing was once a thought, and many took more than one life. Write yours down and take away a slip with today’s date. Nothing is kept here.', '每样成真的东西，起先都只是一个念头，有的一辈子走不完。写下你的，领一张标着今天的纸。馆里不留底。'),
    render: (lang) => {
      const { T, H, other } = P(lang);
      const row = (x) => `<li class="fv-r"><div class="fv-k"><b>${H(x.en, x.zh)} <em>${other(x.en, x.zh)}</em></b><i>${x.circa ? T('about ', '约 ') : ''}<span class="big">${x.n}</span> ${T('years', '年')}</i></div>${bar(tick(0) + ink(0, x.at * 100) + ice(x.at * 100, 100 - x.at * 100) + tick(100, 'k', -2) + ring(x.at * 100, x.at ? 0 : 6))}<div class="fv-c"><span>${T(...x.a)}</span><span>${T(...x.b)}</span></div></li>`;
      return `<div class="fv-wrap fv-split"><div class="fv-left"><h1 class="fv-h fv-hs">${lang === 'zh' ? `<span>${D('显化')}</span><span>${D('你的世界')}</span>` : 'Make it real'}</h1><p class="fv-sub">${other('Make it real', '显化你的世界')}</p><p class="fv-p">${T('From a thought to the thing itself. The ring is the day the person who thought of it died. Others walked the rest.', '从起念到成真。圆圈是起念的人走的那天，后面那段，是别人替他走完的。')}</p></div>
<div class="fv-right"><ol class="fv-rows">${THOUGHTS.map(row).join('')}</ol>
<form class="fv-form" data-slip novalidate><label for="fv-t">${H('Yours', '你的')}</label>${bar('<line class="dash" x1="0" y1="7" x2="100%" y2="7"/>' + tick(0, 'c'))}<div class="fv-c"><span>${T('today', '今天')} <span data-today-short></span></span><span>${T('one day', '哪天，成了真')}</span></div>
<textarea id="fv-t" name="text" rows="2" maxlength="${lang === 'zh' ? 40 : 90}" autocomplete="off" placeholder="${T('Keep this library open for a hundred million years', '让这座馆开到一亿年以后')}"></textarea>
<p class="fv-acts"><button class="fv-btn" type="submit">${T('Take a slip', '领一张纸')}</button></p></form>${CARE(lang)}
<div class="fv-back" data-back hidden><p class="fv-p"><b data-back-text></b></p><p class="fv-tiny" data-back-since></p><p class="fv-acts"><button class="fv-btn" type="button" data-done>${T('It happened today', '今天，成了')}</button><button class="fv-btn quiet" type="button" data-again>${T('Write another', '另写一个')}</button></p></div>
${OUTCARD(lang, `<button class="fv-btn quiet" type="button" data-copy>${T('Copy the link', '复制链接')}</button>`)}
<p class="fv-tiny">${T('The library keeps no copy. The words are in the picture and in the link. When it comes true, open the link again.', '馆里不留底，字只在图里和链接里。哪天成了，带着链接回来。')}</p></div></div>`;
    },
  });

  /* ------------------------------------------------------------------ 永恒墓地 */
  const names = open.authors.map((a) => ({ a, l: life(a.author.dates) })).filter((x) => x.l && x.l.d <= 1965 && !/及其|及众|（传）|（编）|、|等$/.test(x.a.author.zh || ''))
    .sort((x, y) => x.l.d - y.l.d);
  page({
    slug: 'eternal-cemetery',
    title: both('Eternal Cemetery', '永恒墓地'),
    description: both(`A name, two dates, one line. It opened with ${names.length} people: the authors of the books kept here.`, `一个名字，两个日子，一句话。开门时先放了 ${names.length} 位，都是馆里这些书的作者。`),
    bodyClass: 'fv-dark',
    render: (lang) => {
      const { T, H, to } = P(lang);
      const wish = lines.find((x) => x.no === 37);
      const yr = (y, c) => { const n = Math.abs(y); return lang === 'zh' ? `${c ? S('约') : ''}${y < 0 ? S('前') : ''}${n}` : `${c ? 'c. ' : ''}${n}${y < 0 ? ' BCE' : ''}`; };
      const dates = (l) => { const c1 = l.circa; return lang === 'zh' ? `${yr(l.b, c1)}–${yr(l.d, l.circa)}` : `${c1 ? 'c. ' : ''}${Math.abs(l.b)}${l.b < 0 && l.d > 0 ? ' BCE' : ''}–${Math.abs(l.d)}${l.d < 0 ? ' BCE' : ''}`; };
      const who = (x) => `<li><a href="${x.a.works.length > 1 ? to('open-stacks/authors/' + x.a.slug) : workHref(lang, x.a.works[0])}">${T((x.a.author.en || '').replace(/\s*\([^)]*\)/g, ''), (x.a.author.zh || x.a.author.en || '').replace(/（.*?）/g, ''))}</a> <span>${dates(x.l)}</span></li>`;
      return `<div class="fv-wrap">${h1(lang, 'Eternal Cemetery', '永恒墓地')}
${wish ? `<blockquote class="fv-wish"><p>${T(wish.en, wish.zh)}</p><footer><a href="${to('flyleaf/1')}">${T(fly.role.en, fly.role.zh)}</a>${T(', the night the library began', '，起念那晚')}</footer></blockquote>` : ''}
<a class="fv-stone" href="${workHref(lang, open.byId.get('S-008201'))}"><b>${H('Sima Qian', '司马迁')}</b><svg class="fv-lifeline" viewBox="0 0 150 12" aria-hidden="true"><rect x="0" y="0" width="2" height="12"/><rect x="0" y="5" width="138" height="2"/><circle cx="144" cy="6" r="4.7"/></svg><i>${lang === 'zh' ? `${S('约前')} 145 — ${S('约前')} 86` : 'c. 145 — c. 86 BCE'}</i><span>${T('Recount what has been. Think of those to come.', '述往事，思来者。')}</span></a>
<ul class="fv-names">${names.filter((x) => x.a.author.en !== 'Sima Qian').map(who).join('')}</ul>
<p class="fv-raise"><a href="${to('accession')}"><span>${T('For someone you want to keep', '给你想留的那个人')}</span><span>${T('Raise a stone', '立一块')}${arrowR}</span></a></p><p class="fv-tiny">${T('Family raise it. We check before it goes up, and it can come down whenever you ask. No fees, no comments.', '家里人来立，核过才上，随时能撤。不收钱，不留言。')}</p></div>`;
    },
  });

  /* ------------------------------------------------------------------ 永恒奖 */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const now = prizes[prizes.length - 1], won = open.byId.get(now.work);
  page({
    slug: 'eternal-prize',
    title: both('Eternal Prize', '永恒奖'),
    description: both('Twelve a year, no money, never taken back. Most of the authors can no longer come, so whoever reads the work accepts it for them.', '一年十二个，没有奖金，给了不收回。作者多半领不到了，由读到的人替他领。'),
    render: (lang) => {
      const { T, H, to } = P(lang);
      const cells = Array.from({ length: 12 }, (_, i) => { const p = prizes.find((x) => x.year === now.year && x.month === i + 1); return p ? `<li class="on" title="${lang === 'zh' ? open.byId.get(p.work).title.zh : esc(open.byId.get(p.work).title.en)}">${SEAL}</li>` : `<li${i === 11 ? ' class="last"' : ''}>${i + 1}</li>`; }).join('');
      const why = (k, en, zh) => `<div><dt>${H(en, zh)}</dt><dd>${T(now.why[k].en, now.why[k].zh)}${now.why[k].source ? ` <a href="${esc(now.why[k].source)}" rel="noopener">${T('source', '出处')}</a>` : ''}</dd></div>`;
      return `<div class="fv-wrap fv-prize"><div class="fv-pz"><p class="fv-pt"><b>${H('Eternal Prize', '永恒奖')}</b><span>${y9(now.year)}${T(' ' + MONTHS[now.month - 1], ' 年 ' + now.month + ' 月')}</span></p>
<h1 class="fv-work">${D(won.title.zh)}</h1><p class="fv-by">${lang === 'zh' ? `${S(won.author.zh)}　<span lang="en">${esc(won.title.en)}</span>` : `${esc(won.author.en)}, <em>${esc(won.title.en)}</em>`}</p>
<p class="fv-poem">${lang === 'zh' ? now.lines.zh.map((x) => S(x)).join('<br>') : now.lines.en.map(esc).join('<br>')}</p>
${bar(tick(0, 'c') + `<rect class="c" x="0" y="5" width="100%" height="4"/>${arrow}`, ' fv-go')}<div class="fv-c"><span>${T(now.written.en, now.written.zh)}</span><span>${T('Twelve hundred years, still going', '一千两百年，还在走')}</span></div></div>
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
    dino: `<svg viewBox="0 0 100 118" class="i-dino"><g fill="currentColor"><path transform="translate(50 100)" d="${toe(97, 9.5)}"/><path transform="translate(47 96) rotate(-34)" d="${toe(76, 9)}"/><path transform="translate(53 96) rotate(34)" d="${toe(76, 9)}"/><ellipse cx="50" cy="98" rx="9.500" ry="9.500"/></g></svg>`,
    feet: `<svg viewBox="8 -4 86 142" class="i-feet">${[[36, 108, 1], [72, 70, -1], [62, 24, 1]].map(([x, y, m]) => foot1(x, y, 0.46, 22, 'pale', m) + foot1(x + 1.5, y + 1, 0.345, 24, 'full', m)).join('')}</svg>`,
    hand: `<img class="i-hand" src="/assets/img/hand-stencil.png" width="150" height="168" alt="">`, // sprayed around a hand; a picture, because browsers disagree on SVG filters
    book: `<svg viewBox="0 0 74 100" class="i-book"><rect class="cv" x="1" y="1" width="72" height="98"/><rect class="pp" x="9" y="9" width="17" height="56"/><path class="st" d="M62 1V99M62 14H73M62 38H73M62 62H73M62 86H73"/></svg>`,
    100: `<svg viewBox="0 0 118 65" class="i-100">${[0, 1].map((r) => Array.from({ length: 50 }, (_, i) => `<rect class="${!r && !i ? 's' : 'cv'}" x="${(i * 2.36).toFixed(2)}" y="${r * 35}" width="1.450" height="28"/>`).join('') + `<rect class="k" x="0" y="${r * 35 + 28}" width="118" height="1.600"/>`).join('')}</svg>`,
    1000: `<svg viewBox="0 0 50 70" class="i-one"><rect class="cv" width="50" height="70"/><rect class="pp" x="7" y="7" width="13" height="40"/></svg>`,
    10000: `<svg viewBox="0 0 50 70" class="i-one"><rect class="pp" width="50" height="70"/><path class="tx" d="M34 12V58M25 12V58M16 12V40"/></svg>`,
    1000000: `<svg viewBox="0 0 112 50" class="i-pic"><path d="M0 12H20" stroke="currentColor" stroke-width="4"/><circle cx="26" cy="12" r="6.500" fill="none" stroke="currentColor" stroke-width="3"/><path class="ice" d="M33 38H100" stroke-width="4"/><path class="c" d="M99 29.500L112 38L99 46.500Z"/></svg>`,
    100000000: MARK,
  };
  page({
    slug: 'hundred-million-years',
    title: both('A hundred million years', '一亿年'),
    description: both('What has lasted from a hundred million years ago, and what this library sends a hundred million years ahead: volumes, a page, a picture, one mark. And one file you can take with you.', '往回看一亿年，留到今天的是什么；往前走一亿年，带得走的又是什么。一百册，一页，一幅画，一个记号。还有一个文件，你可以整座带走。'),
    render: (lang) => {
      const { T, H, to } = P(lang);
      const band = (cls, h, p, s, icon) => `<section class="fv-band ${cls}"><div class="fv-wrap"><div><h3>${h}</h3><p>${p}</p><small>${s}</small></div><span class="ic" aria-hidden="true">${icon}</span></div></section>`;
      const ref = (u, en, zh) => `<a href="${u}" rel="noopener">${T(en, zh)}</a>`;
      const tone = ['f1', 'f2', 'f3', 'p2', 'p3'];
      const ahead = layers.map((l, i) => {
        const where = l.url ? ref(l.url, l.where_en, l.where_zh) : T(l.where_en, l.where_zh);
        const st = l.state ? `<time datetime="${l.state}">${l.state}</time>` : `<em>${T(l.todo_en, l.todo_zh)}</em>`;
        const extra = l.key === '100000000' ? T('. No one need understand it, only see that someone was here', '。看不懂也行，看得出有人来过') : '';
        return (i === 3 ? `<p class="fv-cut"><span>${T('Writing is little more than five thousand years old. From here on, no one will know our letters.', '写字才五千多年。再往后，没人认得我们的字了。')}</span></p>` : '') + band(tone[i], H(l.en, l.zh), T(l.what_en, l.what_zh), `${where}${extra} ${st}`, ICON[l.key]);
      }).join('');
      return `<div class="fv-deep"><section class="fv-band p4 hd"><div class="fv-wrap"><div>${h1(lang, 'A hundred million years', '一亿年')}<p class="fv-say">${T('Looking back: the further away, the plainer what is left.', '往回看：越往远，留下来的越简单。')}</p></div></div></section>
${band('p4', H('130 million years ago', '一亿三千万年前'), T('Dinosaurs walked by', '恐龙走过去'), `${T('The footprints are still there. ', '脚印还在。')}${ref('https://museum.wa.gov.au/explore/articles/wa-s-extraordinary-dinosaur-coast', 'Broome, Western Australia', '西澳，布鲁姆')}`, ICON.dino)}
${band('p3', H('3.66 million years ago', '三百六十六万年前'), T('One walked in another’s footprints', '一个踩着另一个的脚印走'), `${T('The footprints are still there. ', '脚印还在。')}${ref('https://elifesciences.org/articles/19568', 'Australopithecus, Laetoli, Tanzania', '南方古猿，坦桑尼亚，莱托里')}`, ICON.feet)}
${band('p2', H('67,800 years ago', '六万七千八百年前'), T('A hand was held against a rock wall', '一只手按在岩壁上'), `${T('At least that long ago. ', '至少这么久了。')}${ref('https://www.nature.com/articles/s41586-025-09968-y', 'Muna Island, Indonesia', '印尼，穆纳岛')}`, ICON.hand)}
${band('p1', H('2,100 years ago', '两千一百年前'), T('One book, the Records of the Grand Historian', '一部《史记》'), T('The first copy is long gone. People kept copying it.', '原稿早没了，靠人一代代抄下来。'), ICON.book)}
<section class="fv-now"><div class="fv-wrap">${SEAL}<div><b>${H('Today', '今天')}</b><span>${y9()}<span data-date>${T(' 1 January', ' 年 1 月 1 日')}</span></span></div><p>${T('Looking ahead: the further on, the fewer can read it, so the less we send.', '往前走：越往后，看得懂的越少，带的就越少。')}</p></div></section>
${ahead}
<section class="fv-inf"><div class="fv-wrap"><div><h2>${H('Carving is one way. Copying is the other.', '刻是一条路，抄是另一条')}</h2><p>${T('Every word in this library fits in one file, about the size of a photo on your phone. Take a copy, and it has one more life. Inside it says how to open the library again.', '整座馆的字压成一个文件，跟一张手机照片差不多大。你带走一份，它就多活一份。里面写了怎么重新开馆。')}</p><p class="fv-acts"><a class="fv-btn" href="/cold-library.zip" download>${T('Take the whole library', '带走整座馆')}　${mb}</a></p></div><svg class="i-inf" viewBox="0 0 96 50" aria-hidden="true"><path d="M48 25C39 11 29 4 19 4C9 4 3 13 3 25C3 37 9 46 19 46C29 46 39 39 48 25C57 11 67 4 77 4C87 4 93 13 93 25C93 37 87 46 77 46C67 46 57 39 48 25Z"/></svg></div></section></div>`;
    },
  });

  /* ------------------------------------------------------------------ 头一百年 */
  const monthLen = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  page({
    slug: 'first-hundred',
    title: both('The first hundred years', '头一百年'),
    description: both('A page a day, a volume a year. The first hundred volumes, from 2027 to 2126.', '一天一页，一年一册。头一百册，从 2027 年到 2126 年。'),
    render: (lang) => {
      const { T, H, to } = P(lang);
      let n = 0;
      const cal = monthLen.map((len, m) => `<li><span>${m + 1}</span>${Array.from({ length: len }, (_, i) => { n++; return `<a href="${to('page/' + n)}" data-n="${n}" aria-label="${lang === 'zh' ? `${m + 1} 月 ${i + 1} 日，第 ${n} 页` : `${i + 1} ${MONTHS[m]}, page ${n}`}"></a>`; }).join('')}</li>`).join('');
      return `<div class="fv-wrap"><h1 class="fv-h fv-h3">${lang === 'zh' ? ['一天一页，', '一年一册，', '头一百年'].map((x) => `<span>${D(x)}</span>`).join('') : ['A page a day, ', 'a volume a year, ', 'the first hundred years'].map((x) => `<span>${x}</span>`).join('')}</h1><p class="fv-sub">${P(lang).other('A page a day, a volume a year, the first hundred years', '一天一页，一年一册，头一百年')}</p>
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
      const dt = (s) => { const [y, m, d] = s.split('-').map(Number); return `${String(y).padStart(9, '0').replace(/^(0+)/, '<u>$1</u>')}.${m}.${d}`; };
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
<div class="fv-sheet" data-sheet>${art}<div class="fv-src"><p>${nm}${lang === 'zh' ? '' : ', '}${tt} <a href="${plate ? plateHref(lang, r) : workHref(lang, r)}">${plate ? T('The picture', '看原图') : T('Read it all', '读全文')}${arrowR}</a></p>${twoLines(lang, { who: nm, born: okLife ? l.b : null, died: okLife ? l.d : null, circa: okLife && l.circa, what: tt, year: r.year, circaWork: cw })}</div></div>
<nav class="fv-turn" aria-label="${lang === 'zh' ? '翻页' : 'Turn the page'}"><span>${n > 1 ? `<a href="${to('page/' + (n - 1))}" rel="prev">← ${T('before', '前一天')}</a>` : `<a href="${to('flyleaf/1')}">← ${T('flyleaf', '扉页')}</a>`}</span><b>${y9()}<span>${lang === 'zh' ? ` ${S('年')} ${m} ${S('月')} ${dd} ${S('日')}` : `, ${dd} ${MONTHS[m - 1]}`}</span></b><span data-next>${n < 365 ? `<a href="${to('page/' + (n + 1))}" rel="next">${T('after', '后一天')} →</a>` : `<a href="${to('first-hundred')}">${T('the shelf', '回书架')} →</a>`}</span></nav>
<p class="fv-tiny fv-pn">${lang === 'zh' ? `${S('第')} ${n} ${S('页，后面还有三百六十五亿多页。')}` : `Page ${n}, and more than 36.5 billion to go.`}</p></article>`;
      },
    });
  });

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
${block('To give', '往外给的', [li('make-it-real', 'Make It Real', '显化', T('for the living', '给活着的人')), li('eternal-cemetery', 'Eternal Cemetery', '永恒墓地', T('for those who have gone', '给走了的人')), li('eternal-prize', 'Eternal Prize', '永恒奖', T('for the works', '给作品')), li('eternal-room', 'The Eternal Room', '永恒屋', T('seal a wish until a day', '封一句话，到日子再拆')), li('/cold-library.zip', 'The whole library', '整座馆', mb)])}
${block('To go by', '往前走的', [li('hundred-million-years', 'A Hundred Million Years', '一亿年'), li('first-hundred', 'The First Hundred Years', '头一百年', T('a page a day', '一天一页')), li('flyleaf/1', 'Flyleaf of volume 1', '第一册扉页', T(fly.by.en, fly.by.zh))])}
${block('To read', '收着的', [li('open-stacks', 'Open Stacks', '开架书库', w(open.works.length, 'works in full', '部全文')), li('books', 'Catalogue', '书目', w(ctx.cat.books.length, 'books', '本')), li('music', 'Record Room', '唱片室', w(ctx.cat.albums.length, 'albums', '张')), li('open-stacks/plates', 'Plates', '图版', w(open.plates.length, 'pictures', '张')), li('charts', 'Charts', '榜单'), li('reference', 'Reference Room', '资料室', w(ctx.ref.entries.length, 'open resources', '个')), li('open-stacks/claude', 'Claude’s shelf', 'Claude 的书架')])}
${block('To keep', '留人留事的', [li('exhibits', 'Exhibits', '展位'), li('plaques', 'Plaques', '铭牌'), li('memorial', 'Memorial', '纪念'), li('wardens', 'Wardens', '守馆人'), li('accession', 'Front Desk', '前台'), li('collect', 'Collection Desk', '领取处'), li('sealed', 'Sealed layer', '封存层'), li('vault', 'Cold Vault', '冷库')])}
${block('The house', '这座馆', [li('2026', 'The library of 2026', '2026 年的旧馆', T('as it was', '原样留着')), li('about', 'About', '关于'), li('rules', 'House rules', '馆规'), li('librarians', 'Librarians', '馆员'), li('warm-room', 'The Warm Room', '暖房')])}</div></div>`;
    },
  });
  return out;
}
