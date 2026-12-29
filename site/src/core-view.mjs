// One core on one page: a wish or a stone, and under it the ice, newest layer on top (docs/cores.md).
// Pure: no files, no imports, so the build (site/src/cores.mjs) and the server (api/c.js) print the same page.
// h.S / h.D set the library's own Chinese in Cold Song and register it for the cut (song.mjs); on the server they only escape.
// What visitors wrote is never set in the cut face: class "cw" is Cold Song Wish, which has all of GB 2312.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const say = (v, lang) => (v == null ? '' : typeof v === 'string' ? v : v[lang] ?? v.en ?? '');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const SORTS = [
  ['person', 'A person', '人'], ['animal', 'An animal', '动物'], ['thing', 'A thing', '一样东西'],
  ['net', 'Gone from the internet', '网上没了的'], ['work', 'Left unfinished', '没做完的'], ['time', 'A stretch of time', '一段日子'],
];
export const sortName = (s, lang) => { const x = SORTS.find((q) => q[0] === s); return x ? x[lang === 'zh' ? 2 : 1] : ''; };

// Every sentence the pages and their script can show, once, in both languages. The script reads them from data-t on the page.
export const UI = {
  light: ['Light a lamp', '点一盏灯'], lit: ['Your lamp is on', '你的灯亮着'], one: ['1 lamp', '1 盏灯'], many: ['{n} lamps', '{n} 盏灯'], none: ['No lamp yet', '还没有人点灯'],
  more: ['Freeze another layer', '再冻一层'], offer: ['Add a layer', '添一层'], take: ['Take the whole of it away', '整份带走'], share: ['Send it on', '发给一个人'], copied: ['Copied.', '复制好了。'],
  days: ['Days somebody came', '有人来过的日子'], carry: ['Carry it on', '接着做'], carryLead: ['It was left unfinished. Someone may take it from here.', '它没做完，谁都可以从这里接着往下做。'], carried: ['Someone carried it on:', '有人接着做：'], from: ['Carried on from', '接着做的是'],
  layer: ['Layer {n}', '第 {n} 层'], frozen: ['frozen {d}', '{d}冻上'], by: ['by {w}', '{w} 放的'], readme: ['A line was changed', '改了一句'], guest: ['brought by {w}', '{w} 添的'],
  waiting: ['Waiting for you', '等你点头'], yes: ['Freeze it in', '冻进去'], no: ['Not this one', '这个不要'],
  linkOnly: ['Only people with this link can see it.', '现在只有拿到链接的人看得见。'], ask: ['Hang it on the wall', '放到墙上'], asked: ['Someone here will read it first, usually within a day.', '馆里先看一眼，一般一天之内。'], open: ['On the wall for everyone.', '在墙上，谁都看得见。'], back: ['Take it off the wall', '从墙上拿下来'],
  manage: ['Manage', '管理'], key: ['This link is the key', '这条链接就是钥匙'], keyLead: ['Only you have it. The library cannot make a second one. Keep it somewhere you will find it.', '只有你有，馆里配不出第二把。存到你找得到的地方。'], keyCopy: ['Copy the key', '复制钥匙'],
  later: ['How did it go?', '后来呢？'], settled: ['It says how it ended.', '后来怎样，已经写上了。'], came: ['It came true', '成真了'], rest: ['Lay it down', '放下了'], undo: ['Take that back', '改回还在等'], cameOn: ['Came true {d}, after {n}', '{d}，成真了，等了 {n}'], cameSame: ['Came true {d}, the same day', '{d}，当天就成真了'], restOn: ['Laid down {d}', '{d}放下了'], wished: ['Wished {d}', '{d}许下的'],
  addsOn: ['Others may offer a layer; you decide.', '别人可以添一层，你点头才冻进去。'], addsOff: ['Nobody else can add to it.', '现在只有你能往上加。'], turnOff: ['Turn it off', '不让添了'], turnOn: ['Let them', '让别人添'],
  edit: ['Change the name, the dates or the line', '改名字、日子和那一句'], editLead: ['The old one stays below. This becomes a new layer.', '旧的留在下面，改过的算新的一层。'], save: ['Freeze the change', '冻上改动'], nameIs: ['Name', '名字'], fromDay: ['From', '从哪天'], toDay: ['To', '到哪天'], lineIs: ['One line', '一句话'],
  drop: ['Take it out of the library', '从馆里取走'], dropSure: ['It will be gone from here for good. Take the whole of it away first if you want to keep it.', '取走以后这里就没有了。想留着，先点「整份带走」。'], dropYes: ['Take it out', '取走'], cancel: ['Keep it', '不取了'], gone: ['It has been taken out. Nothing is left here.', '取走了，这里什么都没有留下。'],
  report: ['Something is wrong here', '这里有问题'], reportWhy: ['What is wrong?', '哪里不对？'], reportSent: ['Thank you. Someone will look at it.', '收到了，馆里会来看。'], send: ['Send', '发出去'],
  first: ['Put the first thing in', '放第一样东西进去'], raise: ['Raise it', '立起来'], wishIt: ['Make the wish', '许下'], freeze: ['Freeze this layer', '冻上这一层'], freezing: ['Freezing…', '正在冻上……'], drag: ['Drag pictures, sound or text files here', '把照片、录音、文本文件拖到这里'], pick: ['or tap to choose', '或者点一下选'], rec: ['Record a voice', '录一段声音'], recStop: ['Stop', '停'],
  words: ['What does this layer say?', '这一层说什么'], about: ['Which day is it about? (may be left empty)', '说的是哪天（可以不填）'], who: ['Your name (may be left empty)', '你的名字（可以不填）'], offerLead: ['It goes to whoever keeps this page. They decide.', '先给守着这一页的人看，由他点头。'], offerSent: ['Sent. It waits for a nod.', '递上去了，等他点头。'],
  tooBig: ['{f} is too large.', '{f} 太大了。'], badType: ['{f}: only pictures, sound and plain text.', '{f} 放不进来，只收照片、录音和文字。'], full: ['Nine at a time.', '一次最多九样。'], empty: ['Write a line, or put something in.', '写一句，或者放一样东西。'], fail: ['It did not go through. Your words are still here; try again.', '没冻上，字还在，再试一次。'], noMic: ['The microphone is not available.', '用不了麦克风。'],
  pickTouch: ['Choose pictures or sound', '选照片或录音'], kinds: ['up to nine at a time', '一次最多九样'], badDay: ['Write the day as 1998.7.2, or only the year.', '日子写成 1998.7.2，只写年也行。'], needName: ['It needs a name first.', '先写上名字。'], needSort: ['Which kind is it?', '先选一样：它是哪一种。'], needKin: ['A stone for a person needs that line ticked.', '给人立碑，要先勾上那一句。'],
  raised: ['The stone went up', '立了这块碑'], begun: ['The wish was made', '许下这个愿'],
  git: ['The letters at the corner of each layer are its fingerprint: change one word and every one above it changes. If you know git, take all of it with', '每一层右下角那串字是它的指纹：改一个字，它上面的就全变了。会用 git 的，这样整份取走：'],
  play: ['Play', '听'], pause: ['Pause', '停'], sources: ['Sources', '出处'], close: ['Close', '关上'], today: ['today', '今天'],
};
export const ui = (k, lang, o = {}) => (UI[k] ? UI[k][lang === 'zh' ? 1 : 0] : k).replace(/\{(\w)\}/g, (m, x) => (o[x] === undefined ? m : o[x]));

export function dayText(day, lang, circa) {
  const m = /^(-?\d{1,4})(?:-(\d\d))?(?:-(\d\d))?/.exec(String(day || ''));
  if (!m) return '';
  const y = +m[1], mo = +m[2], d = +m[3], zh = lang === 'zh', yr = y < 0 ? (zh ? `前 ${-y}` : `${-y} BCE`) : String(y);
  return (circa ? (zh ? '约 ' : 'c. ') : '') + (zh ? `${yr} 年${mo ? ` ${mo} 月` : ''}${d ? ` ${d} 日` : ''}` : `${d ? d + ' ' : ''}${mo ? MONTHS[mo - 1] + ' ' : ''}${yr}`);
}
const yearsOf = (c, lang) => { // the two dates on a stone, as short as they can be
  const y = (s) => { const m = /^(-?\d+)/.exec(String(s || '')); return m ? +m[1] : null; }, a = y(c.born), b = y(c.died), q = (v, ci) => (v < 0 ? (lang === 'zh' ? '前 ' + -v : -v + ' BCE') : String(v)).replace(/^/, ci ? (lang === 'zh' ? '约 ' : 'c. ') : '');
  if (a === null && b === null) return '';
  return `${a === null ? '' : q(a, c.circa && c.circa.born)} — ${b === null ? '' : q(b, c.circa && c.circa.died)}`.trim();
};
export function spanText(a, b, lang) { // from one day to another, in the largest unit that says it
  const p = (s) => { const m = /^(-?\d+)(?:-(\d\d))?(?:-(\d\d))?/.exec(String(s || '')); return m ? { y: +m[1], full: !!m[3], t: Date.UTC(+m[1], m[2] ? +m[2] - 1 : 0, +(m[3] || 1)) } : null; }, x = p(a), z = p(b);
  if (!x || !z || z.y < x.y) return '';
  const zh = lang === 'zh', days = Math.round((z.t - x.t) / 864e5), yrs = z.y - x.y;
  if (x.full && z.full && days < 366) return days < 1 ? '' : zh ? `${days} 天` : `${days} day${days === 1 ? '' : 's'}`;
  return zh ? `${yrs} 年` : `${yrs} year${yrs === 1 ? '' : 's'}`;
}

const big = (s) => { const n = [...String(s)].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0); return n <= 8 ? ' n1' : n <= 16 ? ' n2' : n <= 32 ? ' n3' : ' n4'; };
const paras = (s) => String(s || '').trim().split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

function file(core, f, lang) {
  const url = f.src || `/api/blob?c=${core.id}&amp;b=${f.blob}`;
  if (/^image\//.test(f.type)) return `<button class="co-pic" type="button" data-pic><img src="${url}"${f.w ? ` width="${f.w}" height="${f.h}"` : ''} alt="${esc(say(f.alt, lang))}" loading="lazy" decoding="async"><i aria-hidden="true"></i></button>${f.credit ? `<small class="co-credit">${esc(say(f.credit, lang))}</small>` : ''}`;
  if (/^audio\//.test(f.type)) return `<div class="co-snd"><audio controls preload="none" src="${url}"${f.secs ? ` data-secs="${+f.secs}"` : ''}></audio></div>`;
  return `<a class="co-txt" href="${url}" target="_blank" rel="noopener"><b>${esc(f.name)}</b><small>${Math.max(1, Math.round((f.size || 0) / 1024))} KB</small></a>`;
}

// When something was frozen is a moment; which day that was depends on where one stands. The page says it for Beijing (Chinese) or London
// (English), and core.js says it again for the place it is read in.
export const dayOf = (iso, lang) => { const t = Date.parse(iso); return /T/.test(String(iso)) && t ? new Date(t + (lang === 'zh' ? 288e5 : 0)).toISOString().slice(0, 10) : String(iso || '').slice(0, 10); };
const onDay = (day, lang) => (lang === 'zh' ? '' : /-\d\d-\d\d$/.test(day) ? 'on ' : 'in ') + dayText(day, lang); // on 14 September 2015, in May 1995
export function wishDates(core, lang, day = dayOf) { // [key, words] for the line under a wish
  const from = core.born || day(core.created, lang), to = core.doneAt ? day(core.doneAt, lang) : ''; if (!core.done) return ['wished', { d: onDay(from, lang) }]; if (core.done === 'rest') return ['restOn', { d: onDay(to, lang) }];
  const n = spanText(from, to, lang); return n ? ['cameOn', { d: onDay(to, lang), n }] : ['cameSame', { d: onDay(to, lang) }];
}

// ctx: { S, D, house } — house: one of the library's own cores (no key, no offers, sources shown).
export function coreView(core, lang, ctx = {}) {
  const S = ctx.S || esc, D = ctx.D || esc, zh = lang === 'zh', U = (k, o) => (zh ? S(ui(k, lang, o)) : esc(ui(k, lang, o))), house = !!ctx.house;
  const name = say(core.name, lang), line = say(core.line, lang), wish = core.kind === 'wish', cw = (s) => (house && zh ? D(s) : esc(s)), n = core.layers.length, unfinished = core.sort === 'work' || core.done === 'rest';
  const dates = wish ? U(...wishDates(house && !core.born ? { ...core, born: core.layers[n - 1]?.day } : core, lang)) : esc(yearsOf(core, lang));
  const lamps = core.lamps || { total: 0, days: {} }, count = lamps.total ? U(lamps.total === 1 ? 'one' : 'many', { n: lamps.total }) : U('none');
  const source = (s) => { const own = /^https:\/\/coldlibrary\.com(\/.*)$/.exec(s.url); return `<a href="${own ? (zh ? '' : '/en') + esc(own[1]) : esc(s.url)}"${own ? '' : ' rel="noopener" target="_blank"'}>${esc(say(s.title, lang))}</a>`; };
  const layer = (l, i) => {
    const words = say(l.words, lang), who = l.by ? U(l.guest ? 'guest' : 'by', { w: '\u0001' }).replace('\u0001', `<span class="cw">${esc(l.by)}</span>`) : '';
    return `<li class="co-l d${Math.min(9, Math.round((i / Math.max(1, n - 1)) * 9))}" id="l${l.n}"><div class="co-no"><b>${l.n}</b></div><div class="co-in">
${l.day ? `<h3>${house && zh ? S(dayText(l.day, lang)) : esc(dayText(l.day, lang))}</h3>` : ''}${(l.readme || l.n === 1) && !words && !(l.files || []).length ? `<p class="co-note">${U(l.n === 1 ? (wish ? 'begun' : 'raised') : 'readme')}</p>` : ''}${words ? `<div class="co-w${house ? '' : ' cw'}">${house && zh ? words.split(/\n{2,}/).map((p) => `<p>${S(p)}</p>`).join('') : paras(words)}</div>` : ''}${(l.files || []).map((f) => file(core, f, lang)).join('')}
<p class="co-m">${who ? `<span>${who}</span>` : ''}${l.sources ? `<span class="co-src">${l.sources.map(source).join('')}</span>` : ''}${l.at && (!house || l.n === n) ? `<time data-at="${esc(l.at)}">${U('frozen', { d: dayText(dayOf(l.at, lang), lang) })}</time>` : ''}<code title="${esc(l.sha)}">${esc(String(l.sha || '').slice(0, 7))}</code></p></div></li>`;
  };
  const other = (x) => `<a href="${zh ? '' : '/en'}/c/${esc(x.id)}">${house && zh ? S(say(x.name, lang)) : `<span class="cw">${esc(say(x.name, lang))}</span>`}</a>`;
  return `<article class="co ${wish ? 'co-wish' : 'co-stone'}${core.done ? ' done-' + core.done : ''}" data-core="${esc(core.id)}" data-kind="${core.kind}"${house ? ' data-house' : ''} data-state="${esc(core.state || 'open')}" data-adds="${core.adds === false ? 'no' : 'yes'}" data-born="${esc(core.born || '')}" data-died="${esc(core.died || '')}" data-created="${esc(core.created || '')}" data-done="${esc(core.done || '')}" data-done-at="${esc(core.doneAt || '')}" data-days="${esc(JSON.stringify(lamps.days || {}))}" data-total="${lamps.total || 0}">
<header class="co-top"><div class="co-sc" aria-hidden="true"><i class="co-glow"></i></div><div class="co-face"><h1 class="${house ? '' : 'cw'}${big(name)}">${cw(name)}</h1>${dates ? `<p class="co-dates">${dates}</p>` : ''}${line ? `<p class="co-line${house ? '' : ' cw'}">${house && zh ? S(line) : esc(line)}</p>` : ''}</div></header>
<div class="co-bar"><button class="co-lamp" type="button" data-light><i aria-hidden="true"></i><span data-light-t>${U('light')}</span></button><span class="co-count" data-count>${count}</span><button class="co-t" type="button" data-share>${U('share')}</button></div>
<p class="co-said" data-said role="status"></p><div data-owner hidden></div>
${core.from ? `<p class="co-from">${U('from')} ${other(core.from)}</p>` : ''}
<section class="co-ice"><button class="co-add" type="button" data-add${house || core.adds === false ? ' hidden' : ''}>${U('offer')}</button><div data-form hidden></div><ol reversed>${core.layers.map(layer).join('\n')}</ol></section>
<section class="co-days"><h2>${zh ? D(ui('days', lang)) : esc(ui('days', lang))}</h2><div data-grid></div></section>
${unfinished ? `<section class="co-carry"><p>${U('carryLead')}</p><a class="co-btn" href="${zh ? '' : '/en'}/new?from=${esc(core.id)}">${U('carry')} <span aria-hidden="true">→</span></a></section>` : ''}
<p class="co-from" data-carried${core.carried && core.carried.length ? '' : ' hidden'}>${U('carried')} ${(core.carried || []).map(other).join(' · ')}</p>
<footer class="co-end"><a class="co-btn" href="${house ? `/c/${esc(core.id)}.zip` : `/api/core-zip?id=${esc(core.id)}`}" download>${U('take')}</a><p class="co-git"><small>${U('git')}</small><code data-git>git clone https://coldlibrary.com/c/${esc(core.id)}.git</code></p>${house ? '' : `<button class="co-t" type="button" data-report>${U('report')}</button>`}<div data-tail></div></footer></article>`;
}

// A small one for the walls.
export function coreCard(core, lang, ctx = {}) {
  const S = ctx.S || esc, D = ctx.D || esc, zh = lang === 'zh', house = !!ctx.house, name = say(core.name, lang), line = say(core.line, lang), wish = core.kind === 'wish';
  const sub = wish ? (core.done === 'true' ? spanText(core.born, String(core.doneAt || '').slice(0, 10), lang) : '') : yearsOf(core, lang);
  return `<a class="co-card ${wish ? 'w' : 's'}${core.done === 'true' ? ' true' : ''}" href="${zh ? '' : '/en'}/c/${esc(core.id)}"><b class="${house ? '' : 'cw'}${big(name)}">${house && zh ? D(name) : esc(name)}</b>${sub ? `<i>${zh ? S(sub) : esc(sub)}</i>` : ''}${line ? `<span class="${house ? '' : 'cw'}">${house && zh ? S(line) : esc(line)}</span>` : ''}</a>`;
}

// What a link looks like in a chat: the stone in the snow, or the lamp over the lake. The name stands under it as the title.
export const shareImage = (core) => `/assets/img/core-share-${core && core.kind === 'wish' ? 'wish' : 'stone'}.jpg`;

export function coreMeta(core, lang) {
  const name = say(core.name, lang), line = say(core.line, lang), y = core.kind === 'stone' ? yearsOf(core, lang) : '';
  return { title: y ? `${name} ${y}` : name, description: [line, core.layers.length > 1 ? (lang === 'zh' ? `一共 ${core.layers.length} 层，往下是从前。` : `${core.layers.length} layers; further down is further back.`) : ''].filter(Boolean).join(lang === 'zh' ? '。' : '. ') };
}
