// 送出去 / Send Something Out (/send-out), since 1 January 2027: the other half of 放进来 (/new). No occasions of our own; the ones others hold,
// gathered, with a link straight to them and a simple record here.
// Three parts: what others collect until a day, what they always collect, and errands that are better done elsewhere. Each says what gets done,
// then who does it, and leads straight there.
//
// Data: catalog/calls/<id>.json, one a file. checkCall() below says what a file must have; a file that fails is left out of the
// build with a warning, and tests/calls.test.mjs fails.
//   sort      "dated" (closes on a day, has its own page /send-out/<id>) or "always" (one row in the list, under its `group`)
//   group     for "always": one of GROUPS below
//   title, line, host   { zh, en }
//   note      { zh, en }, one sentence: what would cost somebody a wasted trip (it is not sent back, cannot be taken back, does not open there)
//   wish      { zh, en }, written into the form for the visitor; `wish_line` stands under it. Every dated call has one, and what takes long; an
//             errand at a counter has none
//   url       the official page, one address or { zh, en }; `after` { url, zh, en } takes its place once the call has closed
//   sources   where the facts were read, [{ url, zh, en }]; `checked` is the day they were last compared with them
//   closes    the moment it closes, with its own offset (2027-01-15T23:59:00-05:00); `zone` names that offset. `day_only`: the host gives a day
//             and no hour. The time is then 23:59:59 and no hour is shown anywhere; `until` { zh, en } says what has to happen by {day}
//   arrives   the year it gets there, or null where nothing travels
//   front     the line on the front page; only calls that have one appear there
//   plate     a work from the museum (catalog/plates)
//   page      the words of its own page; `go` is the button to theirs, `say` stands on the picture while it is open, `said` once it has closed. `…` in backticks are
//             words on their screen
//   place     order inside its group
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { esc } from './lib.mjs';
import { D, S as set } from './song.mjs';
import { plateHref } from './stacks.mjs';

const both = (en, zh) => ({ en, zh });
// The rows that are always open, in the order of the page: "collect" is a part of its own, the others are the errands, each with a small heading.
export const GROUPS = { collect: both('Always collecting', '一直在收的'), keep: both('Keep something', '存下来'), tell: both('For those who come later', '说给以后的人'), accounts: both('Accounts, afterwards', '账号以后怎么办'), will: both('Make a will', '立遗嘱') };
// A number stays with the word it counts: 2034 年, 1 月 16 日 and 15 天 never break inside a line.
const whole = (s) => String(s).replace(/(\d) (?=[年月日天])/g, '$1\u00a0').replace(/([年月]) (?=\d)/g, '$1\u00a0');
const S = (s) => set(whole(s));
const MOMENT = /^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?(Z|[+-]\d\d:\d\d)$/;
const realDay = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '') && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const https = (s) => { try { return new URL(s).protocol === 'https:'; } catch { return false; } };
// Words on somebody else's screen stand in backticks. One that is wider than a line of a phone, an address to write on a parcel, gets a line of its own.
const long = (s) => [...s].reduce((n, x) => n + (/[\u3000-\u9fff\uff00-\uffef]/.test(x) ? 2 : 1), 0) > 38;
export const BANNED = /[!！]|永生|数字分身|AI ?复活|永远陪伴|来得及|immortal|digital twin|resurrect|forever with you/i;

/** What is wrong with a call, in plain words; an empty list when nothing is. `name` is the file's name without .json. */
export function checkCall(c, name = c && c.id) {
  const bad = [], two = (v) => !!v && ['zh', 'en'].every((l) => typeof v[l] === 'string' && v[l].trim());
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(c.id || '') || c.id !== name) bad.push('id: small letters, digits and hyphens, the same as the file name');
  if (!['dated', 'always'].includes(c.sort)) bad.push('sort: "dated" or "always"');
  for (const k of ['title', 'line', 'host', ...(c.sort === 'dated' ? ['wish'] : [])]) if (!two(c[k])) bad.push(`${k}: needs zh and en`);
  for (const k of ['wish', 'wish_line', 'note', 'front', 'zone', 'until']) if (c[k] && !two(c[k]) && !bad.some((x) => x.startsWith(k + ':'))) bad.push(`${k}: needs zh and en`);
  if (!https(c.url) && !(two(c.url) && https(c.url.zh) && https(c.url.en))) bad.push('url: must be an https address, or one for zh and one for en');
  if (!Array.isArray(c.sources) || !c.sources.length) bad.push('sources: at least one address where this was read');
  else c.sources.forEach((s, i) => { if (!https(s.url) || !two(s)) bad.push(`sources ${i + 1}: an https address with a name in zh and en`); });
  if (c.after && (!https(c.after.url) || !two(c.after))) bad.push('after: an https address with words in zh and en');
  if (!('arrives' in c) || (c.arrives !== null && !/^\d{4}$/.test(c.arrives))) bad.push('arrives: a year in quotes, or null');
  if (!realDay(c.checked)) bad.push('checked: YYYY-MM-DD');
  if (two(c.wish) && ([...c.wish.zh].length > 40 || [...c.wish.en].length > 60)) bad.push('wish: at most 40 characters in zh, 60 in en');
  if (two(c.wish_line) && ['zh', 'en'].some((l) => [...c.wish_line[l]].length > 80)) bad.push('wish_line: at most 80 characters');
  if (c.sort === 'dated') {
    const m = MOMENT.exec(c.closes || '');
    if (!m || !realDay(m[1]) || Number.isNaN(Date.parse(c.closes))) bad.push('closes: a moment with its offset, like 2027-01-15T23:59:00-05:00');
    else if (c.day_only && !/T23:59:59[Z+-]/.test(c.closes)) bad.push('closes: with day_only the time is the end of that day, 23:59:59');
    if (c.until && !(c.day_only && ['zh', 'en'].every((l) => String(c.until[l]).includes('{day}')))) bad.push('until: goes with day_only and says {day}');
    if (!two(c.zone)) bad.push('zone: what that offset is called, in zh and en');
    if (!/^G-\d{6}$/.test(c.plate || '')) bad.push('plate: a work from the museum, G-000000');
    const p = c.page || {}, pair = (v) => !!v && ['zh', 'en'].every((l) => Array.isArray(v[l]) && v[l].length && v[l].every((s) => typeof s === 'string' && s.trim()));
    for (const k of ['title', 'description', 'say', 'said', 'how', 'back']) if (!two(p[k])) bad.push(`page.${k}: needs zh and en`);
    for (const k of ['h1', 'lamp']) if (!pair(p[k])) bad.push(`page.${k}: lines in zh and en`);
    if (!Array.isArray(p.steps) || p.steps.length < 2 || !p.steps.every(pair)) bad.push('page.steps: at least two, each [heading, words] in zh and en');
    if (!Array.isArray(p.qa) || !p.qa.every(pair)) bad.push('page.qa: each [question, answer] in zh and en');
    if (p.more && !pair(p.more)) bad.push('page.more: [heading, words] in zh and en');
    if (p.go && !two(p.go)) bad.push('page.go: needs zh and en');
    if ([...JSON.stringify(p).matchAll(/`([^`]+)`[，。、；,.;]/g)].some((m2) => long(m2[1]))) bad.push('page: a long word of theirs stands on a line of its own, no stop after it');
  } else {
    if (c.closes) bad.push('closes: only for "dated"');
    if (!GROUPS[c.group]) bad.push(`group: one of ${Object.keys(GROUPS).join(', ')}`);
  }
  const words = JSON.stringify(c, (k, v) => (k === 'url' || k === 'closes' ? undefined : v)), hit = BANNED.exec(words);
  if (hit) bad.push(`words: "${hit[0]}" is not said here`);
  return bad;
}

/** Every call that passes, the dated ones by their day, the others in their own order. */
export function loadCalls(root) {
  const dir = join(root, 'catalog/calls');
  if (!existsSync(dir)) return [];
  const list = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
    const name = f.slice(0, -5);
    let c = null, bad;
    try { c = JSON.parse(readFileSync(join(dir, f), 'utf8')); bad = checkCall(c, name); } catch (e) { bad = [e.message]; }
    if (bad.length) console.warn(`calls: ${f} is left out. ${bad.join('; ')}`); else list.push(c);
  }
  const at = (c) => (c.closes ? Date.parse(c.closes) : Object.keys(GROUPS).indexOf(c.group));
  return list.sort((a, b) => (a.sort === b.sort ? at(a) - at(b) || (a.place || 99) - (b.place || 99) || a.id.localeCompare(b.id) : a.sort === 'dated' ? -1 : 1));
}

/* ---------- days and hours ---------- */
// Everything the script may say, once, in both languages; it reads them from data-so on the page, so their characters are in the cut font.
const SAY = {
  left: ['{n} days left', '还剩 {n} 天'], tomorrow: ['Closes tomorrow', '明天截止'], today: ['Closes today', '今天截止'], shut: ['Closed {w}', '{w}截止了'],
  here: ['your time', '你那里'], beijing: ['Beijing', '北京时间'],
  day: ['{d} {m}', '{m} 月 {d} 日'], year: ['{d} {m} {y}', '{y} 年 {m} 月 {d} 日'],
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const two = (n) => String(n).padStart(2, '0');
// A moment as the clock on the wall shows it `min` minutes ahead of Greenwich.
const clock = (iso, min) => { const t = new Date(Date.parse(iso) + min * 6e4); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), t: `${two(t.getUTCHours())}:${two(t.getUTCMinutes())}` }; };
const offset = (iso) => { const m = /([+-])(\d\d):(\d\d)$/.exec(iso); return m ? (m[1] === '-' ? -1 : 1) * (m[2] * 60 + +m[3]) : 0; };
const dayIn = (c, lang, year) => (lang === 'zh' ? `${year ? c.y + ' 年 ' : ''}${c.m} 月 ${c.d} 日` : `${c.d} ${MONTHS[c.m - 1]}${year ? ' ' + c.y : ''}`);
const last = (c, lang) => clock(c.closes, lang === 'zh' && !c.day_only ? 480 : offset(c.closes)); // where the host gives a day, it is the host's day for everybody
/** Without a script: Beijing time in Chinese, the host's own time in English; the day alone where the host gives no hour. */
export const closesText = (c, lang, year = false) => { const k = last(c, lang), d = dayIn(k, lang, year); return c.day_only ? d : lang === 'zh' ? `北京时间 ${d} ${k.t}` : `${k.t} ${c.zone.en}, ${d}`; };
const closesDay = (c, lang) => dayIn(last(c, lang), lang);
/** "2 月 14 日截止", or what has to happen by then: "2 月 12 日前寄到捷克". Only where the host gives no hour. */
export const byDay = (c, lang, year = false) => (c.until ? c.until[lang] : lang === 'zh' ? '{day}截止' : 'Closes {day}').replace('{day}', closesText(c, lang, year));
const utc = (c) => new Date(Date.parse(c.closes)).toISOString().replace('.000Z', 'Z');
const when = (c) => `data-closes="${utc(c)}"${c.day_only ? ` data-day="${c.closes.slice(0, 10)}"` : ''}`; // for the script
// Without a script: the day, not how many are left.
const due = (lang, c, shut = false) => (lang === 'zh' ? S(`${closesDay(c, 'zh')}${shut ? '截止了' : '截止'}`) : esc(`${shut ? 'Closed' : 'until'} ${closesDay(c, 'en')}`));
export const words = (lang) => { if (lang === 'zh') Object.values(SAY).forEach((v) => S(v[1])); return `<script type="application/json" data-so>${JSON.stringify(Object.fromEntries(Object.entries(SAY).map(([k, v]) => [k, v[lang === 'zh' ? 1 : 0]])))}</script>`; };
export const isOpen = (c, now = Date.now()) => c.sort === 'dated' && Date.parse(c.closes) > now;

// Chinese breaks after a comma or a full stop, not in the middle of a word: every phrase is a box of its own (.so-p). A long list breaks
// after 、 as well.
const phrases = (s, set1) => String(s).split(/(?<=[，。；：？])/).flatMap((x) => (x.length > 13 && !x.includes('`') ? x.split(/(?<=、)/) : [x])).map((x) => `<span class="so-p">${set1(x)}</span>`).join('');
// The page's own helpers, with both rules in them: T for a word or two, Z for a sentence.
export const says = (P, lang) => ({ ...P(lang), T: (en, zh) => (lang === 'zh' ? S(zh) : esc(en)), Z: (en, zh) => (lang === 'zh' ? phrases(zh, S) : esc(en)) });
// `First Name` in the data is a word on their screen; it is set apart so that it can be found there. A long one, an address to write on a
// parcel, is a label of its own.
const keys = (lang) => (s) => s.split(/(`[^`]+`)/).map((x) => (x[0] === '`' ? `<kbd${/[\u4e00-\u9fff]/.test(x) && !/[\u3040-\u30ff]/.test(x) ? '' : ` lang="${/[\u3040-\u30ff]/.test(x) ? 'ja' : 'en'}"`}${long(x.slice(1, -1)) ? ' class="so-long"' : ''}>${/[\u4e00-\u9fff\u3040-\u30ff]/.test(x) ? S(x.slice(1, -1)) : esc(x.slice(1, -1))}</kbd>` : lang === 'zh' ? S(x) : esc(x))).join('');
export const marked = (lang, s) => (lang === 'zh' ? phrases(s, keys(lang)) : keys(lang)(s));

/* ---------- the slim line on the front page ---------- */
// The one that closes first and is still open; when none is, the plain way in. Printed for the day of the build, the script keeps it right.
export function callStrip(calls, lang, P, now = Date.now()) {
  const { T, to } = says(P, lang), list = calls.filter((c) => c.front && isOpen(c, now));
  const row = (c, i) => `<a href="${to('send-out/' + c.id)}" ${when(c)}${i ? ' hidden' : ''}><span class="fv-wrap"><span class="so-s">${T(c.front.en, c.front.zh)}</span><b data-left>${due(lang, c)}</b><i aria-hidden="true">→</i></span></a>`;
  return `<div class="so-strip" data-so-strip>${list.map(row).join('')}<a href="${to('send-out')}" data-plain${list.length ? ' hidden' : ''}><span class="fv-wrap"><span class="so-s">${T('A name, a letter, a voice', '名字、信和声音，能去很远的地方')}</span><b>${T('Send something out', '送出去')}</b><i aria-hidden="true">→</i></span></a></div>${words(lang)}`;
}

/* ---------- the pages ---------- */
// What a link looks like in a chat: the page's own picture with its title, 1200 × 630, cut from the page itself (assets/img/call-<id>-zh.jpg and
// -en.jpg). Until one has been made, the picture alone.
export const share = (name, id) => { const at = (l) => `/assets/img/${name}-${l}.jpg`, have = (l) => existsSync(new URL('../public' + at(l), import.meta.url)); return Object.fromEntries(['en', 'zh'].map((l) => [l, have(l) ? at(l) : `/assets/plates/${id}.jpg`])); };
export function callPages(calls, open, P, { plateImg, brief, accounts = false }, now = Date.now()) {
  const plate = (id) => { const r = open.plateById.get(id); if (!r) throw new Error(`calls: ${id} is not in the museum`); return r; };
  const dated = calls.filter((c) => c.sort === 'dated'), live = dated.filter((c) => isOpen(c, now)), past = dated.filter((c) => !isOpen(c, now)).reverse(), always = calls.filter((c) => c.sort === 'always');
  const ext = ' target="_blank" rel="noopener"', up = '<span aria-hidden="true"> ↗</span>', on = '<span aria-hidden="true"> →</span>';
  const note = (lang, c, cls, label) => `<a class="${cls}" href="${P(lang).to('new')}?kind=wish" data-wish="${esc(c.wish[lang])}"${c.wish_line ? ` data-wish-line="${esc(c.wish_line[lang])}"` : ''}>${label}</a>`;
  const bar = (lang, r) => `<div class="fv-hero-bar"><span><a href="${plateHref(lang, r)}">${brief(r, lang)}</a></span></div>`;

  const hour = (lang, c) => { const { T } = says(P, lang); return c.day_only ? T(byDay(c, 'en'), byDay(c, 'zh')) : `${T('Closes ', '')}<span data-when>${T(closesText(c, 'en'), closesText(c, 'zh'))}</span>${T('', ' 截止')}`; };
  const item = (lang, c) => {
    const { T, Z, H, to } = says(P, lang), r = plate(c.plate), shut = !isOpen(c, now);
    return `<article class="so-item${shut ? ' shut' : ''}" ${when(c)} data-call="${c.id}">
<a class="so-work" data-pic="${c.plate}" href="${to('send-out/' + c.id)}" tabindex="-1" aria-hidden="true">${plateImg(lang, r, '(min-width: 900px) 600px, 100vw', ' loading="lazy" decoding="async"')}</a>
<div class="so-label"><p class="so-k"><span>${T(c.host.en, c.host.zh)}</span><b data-left>${due(lang, c, shut)}</b></p>
<h3><a href="${to('send-out/' + c.id)}">${H(c.title.en, c.title.zh)}</a></h3><p class="so-say">${Z(c.line.en, c.line.zh)}</p>${c.note ? `<p class="so-mind so-on">${Z(c.note.en, c.note.zh)}</p>` : ''}
<p class="so-when so-on">${hour(lang, c)}</p>
<p class="so-acts"><a class="so-btn so-on" href="${esc(c.url)}"${ext}>${T('Official page', '去官网')}${up}</a>${c.after ? `<a class="so-btn so-off" href="${esc(c.after.url)}"${ext}>${T(c.after.en, c.after.zh)}${up}</a>` : ''}${note(lang, c, 'so-note', T('Write it down here', '回来记一笔'))}</p></div></article>`;
  };
  const row = (lang, c) => { const { T, Z } = says(P, lang); return `<li><a class="so-row" href="${esc(typeof c.url === 'string' ? c.url : c.url[lang])}"${ext}><b>${Z(c.title.en, c.title.zh)}</b><span><span>${Z(c.line.en, c.line.zh)}</span>${c.note ? `<em>${Z(c.note.en, c.note.zh)}</em>` : ''}</span><i>${T(c.host.en, c.host.zh)}<span aria-hidden="true">\u00a0↗</span></i></a>${c.wish ? note(lang, c, 'so-note', T('Write it down', '记一笔')) : ''}</li>`; };
  // the two rows that stay in the house: /send-out/accounts (accounts.mjs)
  const own = (lang) => { const { T, Z, to } = says(P, lang), li = (at, b, s, i) => `<li><a class="so-row" href="${to('send-out/accounts')}${at}"><b>${b}</b><span><span>${s}</span></span><i>${i}${on}</i></a></li>`;
    const cn = (at) => li(at, Z('WeChat, QQ, Alipay, Weibo, Bilibili', '微信、QQ、支付宝、微博、B 站'), Z('Whether family can have the account, and the money in it.', '能不能留给家人，钱怎么取。'), T('In short', '一家一家说')), us = (at) => li(at, T('Apple, Google, Facebook', '苹果、谷歌、脸书'), Z('Choose now who looks after yours.', '现在就能选好交给谁。'), T('How to choose', '怎么选'));
    return `<ul>${lang === 'zh' ? cn('') + us('#apple') : us('') + cn('#china')}</ul>`; };

  const pages = [{
    slug: 'send-out', bodyClass: 'fv-dark fv-over fv-send', scripts: ['forever', 'calls'],
    title: both('Send something out: where a name, a letter or a voice can go', '送出去：名字、信和声音能去的地方'),
    description: both('A name, a letter or a voice can go where we cannot. Who is collecting and until when; and where to save a web page, write to the future, or make a will.',
      '名字、信和声音，能去我们去不了的地方。谁在收，几号截止，怎么投。想存一个网页、给未来写信、立遗嘱，也写着去哪里办。'),
    image: share('send-out', 'G-009022'),
    render: (lang) => {
      const { T, Z, H, to } = says(P, lang), r = plate('G-009022'), first = live.filter((c) => c.front);
      const next = (c, i) => `<a class="so-btn so-light" href="${to('send-out/' + c.id)}" ${when(c)}${i ? ' hidden' : ''}>${T(c.title.en, c.title.zh)}${on}</a>`;
      const rows = (g) => always.filter((c) => c.group === g), list = (g) => `<ul>${rows(g).map((c) => row(lang, c)).join('')}</ul>`;
      // a part of the wall: one work beside the rows
      const part = (id, pic, h, inner) => { const w = plate(pic); return `<section class="so-part" id="${id}"><p class="so-side"><a href="${plateHref(lang, w)}">${plateImg(lang, w, '(min-width: 900px) 400px, 100vw', ' loading="lazy" decoding="async"')}<span>${brief(w, lang)}</span></a></p><div><h2>${h}</h2>${inner}</div></section>`; };
      const errands = Object.keys(GROUPS).filter((g) => g !== 'collect' && (rows(g).length || (g === 'accounts' && accounts)));
      return `<section class="fv-hero so-hero" data-pic="two"><picture>${plateImg(lang, r, '(max-width: 599px) 230vw, 100vw', ' fetchpriority="high" decoding="async"')}</picture>
<div class="fv-hero-tx"><h1 class="fv-h">${H('Send Something Out', '送出去')}</h1><p class="fv-sub">${lang === 'zh' ? '<span lang="en">Send Something Out</span>' : `<span lang="zh-CN">${S('送出去')}</span>`}</p><p class="so-lead">${Z('A name, a letter or a voice can go where we cannot.', '名字、信和声音，能去我们去不了的地方。')}</p><p class="so-go" data-so-strip>${first.map(next).join('')}${always.length ? `<a class="so-btn so-light" href="#always" data-plain${first.length ? ' hidden' : ''}>${T('Always collecting', '一直在收的')}</a>` : ''}</p></div>
${bar(lang, r)}</section>
<div class="so-wall fv-wrap">${always.length ? `<p class="so-jump"><a href="#always">${T('Always collecting', '一直在收的')}</a><a href="#errands">${T('Better done elsewhere', '这些事，去那里办')}</a></p>` : ''}<section data-so-live${live.length ? '' : ' hidden'}><h2 class="fv-gh">${T('Collecting now', '现在在收的')}</h2>${live.map((c) => item(lang, c)).join('\n')}</section>
${always.length ? part('always', 'G-009034', H(GROUPS.collect.en, GROUPS.collect.zh), list('collect')) + '\n' + part('errands', 'G-008009', H('Better done elsewhere', '这些事，去那里办'), errands.map((g) => `<h3>${H(GROUPS[g].en, GROUPS[g].zh)}</h3>${g === 'accounts' ? own(lang) : list(g)}${g === 'will' ? `<p class="so-aside">${T('What is kept in this library is not a legal will.', '馆里的文件不是法律遗嘱。')}</p>` : ''}`).join('')) : ''}
<section class="so-past" data-so-past${past.length ? '' : ' hidden'}><h2>${H('Closed', '已经截止')}</h2>${past.map((c) => item(lang, c)).join('\n')}</section>
<p class="so-foot">${T('All of these are run by others. We only point the way.', '都是别人办的，我们只指路。')}</p></div>
<a class="co-front so-in" href="${to('new')}"><span class="fv-wrap"><b>${H('Put something in', '放进来')}</b><span>${Z('What should stay goes into the ice here: pictures, a voice, words.', '想留下的，冻在馆里：照片、录音、文字。')}</span><i>${T('Make a wish, or raise a stone', '许个愿，或者立块碑')}${on}</i></span></a>${words(lang)}`;
    },
  }];

  for (const c of dated) {
    const p = c.page, r = plate(c.plate), shut = !isOpen(c, now);
    pages.push({
      slug: 'send-out/' + c.id, bodyClass: 'fv-over fv-call', scripts: ['forever', 'calls'],
      title: p.title, description: p.description,
      image: share('call-' + c.id, c.plate),
      render: (lang) => {
        const { T, Z, H, to } = says(P, lang), zh = lang === 'zh', widest = Math.max(...p.h1[lang].map((s) => [...s].length)), L = (v) => v[lang];
        const host = clock(c.closes, offset(c.closes)), theirs = zh ? `${c.zone.zh} ${dayIn(host, 'zh')} ${host.t}` : `${host.t} ${c.zone.en}, ${dayIn(host, 'en', true)}`;
        const who = c.host.zh.split('，')[0], by = who + (/[a-z\d]$/i.test(who) ? ' ' : ''); // 利迪策纪念馆，捷克 → 利迪策纪念馆办的
        const qa = (q, a) => `<div><dt>${zh ? D(q) : esc(q)}</dt><dd>${a}</dd></div>`;
        // The reader's own clock first, the host's under it when the two differ (the script sees to that; what stands here is right without one).
        const closing = c.day_only ? qa(zh ? '几号截止' : 'When does it close?', Z(`${byDay(c, 'en', true)}. The host gives no hour.`, `${byDay(c, 'zh', true)}。官网没写几点。`))
          : qa(zh ? '几点截止' : 'When does it close?', `<span data-when data-year>${T(closesText(c, 'en', true), closesText(c, 'zh', true))}</span><span data-theirs="${offset(c.closes)}"${!zh || offset(c.closes) === 480 ? ' hidden' : ''}><br>${T(theirs, theirs)}</span>`);
        return `<article ${when(c)} data-call="${c.id}" class="so-page${shut ? ' shut' : ''}"><section class="fv-hero so-hero so-sky" data-pic="${c.plate}"><picture>${plateImg(lang, r, '(max-width: 599px) 230vw, 100vw', ' fetchpriority="high" decoding="async"')}</picture>${p.here ? `<span class="so-here"><i></i>${T(p.here.en, p.here.zh)}</span>` : ''}
<div class="fv-hero-tx"><h1 class="fv-h l${zh ? widest : 'x'}">${L(p.h1).map((s) => `<span>${zh ? D(s) : esc(s)}</span>`).join(' ')}</h1><p class="so-lead so-on">${Z(p.say.en, p.say.zh)}</p><p class="so-lead so-off">${Z(p.said.en, p.said.zh)}</p></div>
<div class="so-do"><p class="so-go"><a class="so-btn so-on" href="${esc(c.url)}"${ext}>${T(p.go ? p.go.en : 'Go to the official page', p.go ? p.go.zh : '去官网')}${up}</a>${c.after ? `<a class="so-btn so-off" href="${esc(c.after.url)}"${ext}>${T(c.after.en, c.after.zh)}${up}</a>` : ''}</p>
<p class="so-until"><b data-left>${due(lang, c, shut)}</b><span class="so-on">${hour(lang, c)}</span></p></div>
${bar(lang, r)}</section>
<div class="fv-wrap"><section class="so-how so-on"><h2>${H(p.how.en, p.how.zh)}</h2><ol>${p.steps.map((s, i) => `<li><b aria-hidden="true">${i + 1}</b><div><h3>${zh ? s.zh[0].split(/(`[^`]+`)/).map((x) => (x[0] === '`' ? `<span lang="en">${esc(x.slice(1, -1))}</span>` : D(x))).join('') : esc(s.en[0].replace(/`/g, ''))}</h3><p>${marked(lang, L(s)[1])}</p></div></li>`).join('')}</ol>
${p.more ? `<div class="so-more"><h3>${zh ? D(p.more.zh[0]) : esc(p.more.en[0])}</h3><p>${marked(lang, L(p.more)[1])}</p></div>` : ''}</section>
<dl class="so-qa">${closing}${p.qa.map((x) => qa(L(x)[0], Z(x.en[1], x.zh[1]))).join('')}</dl></div>
<section class="so-back"><div class="fv-wrap">${note(lang, c, 'so-lamp', `<img src="/assets/img/lamp-paper.webp" width="760" height="982" alt="" loading="lazy" decoding="async"><b>${L(p.lamp).map((s) => `<span>${zh ? D(s) : esc(s)}</span>`).join(' ')}</b>`)}<div><h2>${H('Write it down here', '回来记一笔')}</h2><p>${Z(p.back.en, p.back.zh)}</p><p class="so-go">${note(lang, c, 'so-btn so-light', T('Write it on a lamp', '写在灯上') + on)}</p></div></div></section>
<div class="fv-wrap so-src"><p>${Z(`Run by ${/\s/.test(c.host.en) ? 'the ' : ''}${c.host.en}. We only point the way. Compared with the official pages on ${dayIn(clock(c.checked + 'T00:00:00Z', 0), 'en', true)}:`, `${by}办的，我们只指路。${dayIn(clock(c.checked + 'T00:00:00Z', 0), 'zh', true)}对过官网：`)} ${c.sources.map((s) => `<a href="${esc(s.url)}"${ext}>${T(s.en, s.zh)}</a>`).join(' ')}</p><p><a href="${to('send-out')}">${T('What else is being collected', '还有哪些地方在收')}${on}</a></p></div></article>${words(lang)}`;
      },
    });
  }
  return pages;
}
