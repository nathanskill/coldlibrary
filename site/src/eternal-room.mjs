// The Eternal Room 永恒屋 (floor B3): write one wish and what may get in its way, seal it until a day
// or with no day at all, come back and say what happened. Nothing reaches the server: the sealed note lives in the link after "#", which
// browsers never send. The page works without an account, a database or an API. Script: assets/js/eternal-room.js.
import { esc, t, href, go, ph, act } from './lib.mjs';

export const ETERNAL_ROOM = 'eternal-room';
export const WISH_MAX = 140;

const HOTLINES = (T) => [
  [T('Mainland China', '中国大陆'), '<a class="id hot" href="tel:12356">12356</a>'],
  [T('United States', '美国'), '<a class="id hot" href="tel:988">988</a>'],
  [T('Anywhere else', '其他地区'), '<a class="id hot" href="https://findahelpline.com" rel="noopener">findahelpline.com</a>'],
];

export const eternalRoomPage = {
  slug: ETERNAL_ROOM,
  title: { en: 'The Eternal Room', zh: '永恒屋' },
  description: {
    en: 'Write down one thing you want. Seal it for a month, three months, a year, or with no date, and come back to it later.',
    zh: '写一句想要的，封一个月、三个月、一年，或者一直留着，以后再回来看。',
  },
  bodyClass: 'eternal-room',
  scripts: ['eternal-room'],
  render: (lang) => {
    const T = t(lang);
    const area = (id, label, eg, need = '') => `<div class="field"><label for="${id}">${label}</label><textarea id="${id}" name="${id}" rows="2" maxlength="${WISH_MAX}"${need} autocomplete="off" placeholder="${esc(eg)}"></textarea></div>`;
    const span = (m, label) => `<input type="radio" name="months" id="cr-m${m}" value="${m}"${m === 3 ? ' checked' : ''}><label for="cr-m${m}">${label}</label>`;
    const result = (k, label) => `<input type="radio" name="outcome" id="cr-o${k}" value="${k}"><label for="cr-o${k}">${label}</label>`;
    const body = `<noscript><p>${T('This room needs JavaScript. Your words are kept in a link made on your own device.', '这一间需要打开 JavaScript：你写的话由你自己的设备收进一条链接里。')}</p></noscript>
<form class="cr-form" data-cr="write" hidden>
  ${area('wish', T('What do you want?', '想要什么'), T('A room with a window by March', '三月前搬进有窗的房间'), ' required')}
  ${area('snag', T('What might get in the way?', '最可能卡在哪'), T('Losing steam after two viewings', '看了两家就懒得看了'))}
  <fieldset class="cr-span"><legend>${T('Keep it for', '封多久')}</legend><div class="seg">${span(1, T('1 month', '1 个月'))}${span(3, T('3 months', '3 个月'))}${span(12, T('1 year', '1 年'))}${span(0, T('Always', '一直留着'))}</div></fieldset>
  <p class="cr-go"><button class="btn" type="submit">${T('Seal it', '封起来')}</button></p>
</form>
<section class="cr-panel" data-cr="ice" hidden aria-labelledby="cr-ice-h">
  <div class="cr-ice"><h2 id="cr-ice-h" tabindex="-1" data-cr-ice-title></h2><p data-cr-ice-sub></p></div>
  <p class="cr-keep">${T('What you wrote lives only in this link. We keep no copy. Save it: if the link is lost, so is the note.', '内容只在这条链接里，我们不留底。把它存好，丢了就找不回来。')}</p>
  <div class="actions"><button class="btn" type="button" data-cr-ics>${T('Add to calendar', '加到日历')}</button><button class="btn secondary" type="button" data-cr-copy>${T('Copy link', '复制链接')}</button><button class="linkish" type="button" data-cr-look hidden>${T('Read it', '看一眼')}</button></div>
  <p class="meta" data-cr-said role="status"></p>
  <div class="field" data-cr-manual hidden><label for="cr-link">${T('Select and copy', '选中后复制')}</label><textarea id="cr-link" readonly rows="3"></textarea></div>
</section>
<section class="cr-panel" data-cr="due" hidden aria-labelledby="cr-due-h">
  <div class="cr-ice"><h2 id="cr-due-h" tabindex="-1">${T('The day is here.', '到日子了。')}</h2><p data-cr-due-sub></p></div>
  <p><button class="btn" type="button" data-cr-open>${T('Open it', '拆开')}</button></p>
</section>
<section class="cr-panel" data-cr="open" hidden aria-labelledby="cr-open-h">
  <p class="meta" data-cr-since></p>
  <h2 class="cr-wish" id="cr-open-h" tabindex="-1" data-cr-wish></h2>
  <p class="cr-snag" data-cr-snag-row><span class="meta">${T('What I thought might get in the way', '当时觉得会卡在')}</span><span data-cr-snag></span></p>
  <fieldset class="cr-span cr-ends"><legend>${T('So, what happened?', '后来呢？')}</legend><div class="seg">${result('y', T('It happened', '成了'))}${result('n', T('Not this time', '没成'))}${result('x', T('I stopped wanting it', '早就不想要了'))}</div></fieldset>
  <div data-cr-card hidden><img class="cr-card" width="1080" height="1440" alt=""></div>
  <div class="actions"><button class="btn" type="button" data-cr-save hidden>${T('Save the card', '存图')}</button><button class="btn secondary" type="button" data-cr-stay>${T('Keep it in the room', '留在永恒屋')}</button><button class="btn secondary" type="button" data-cr-copy>${T('Copy link', '复制链接')}</button><a class="go" href="${href(lang, ETERNAL_ROOM)}" data-cr-again>${T('Seal another', '再封一句')}</a></div>
  <p class="meta" data-cr-said role="status"></p>
</section>
<section class="cr-panel" data-cr="bad" hidden aria-labelledby="cr-bad-h">
  <h2 id="cr-bad-h" tabindex="-1">${T('This link is incomplete.', '这条链接不完整。')}</h2>
  <p>${T('Part of it was probably cut off when it was copied. Try the one in your calendar.', '可能是复制时少了一截，试试日历里的那一条。')}</p>
</section>
<section class="cr-panel" data-cr="care" hidden aria-labelledby="cr-care-h">
  <h2 id="cr-care-h" tabindex="-1">${T('Let’s not seal this one.', '这一句不封。')}</h2>
  <p>${T('If things are hard right now, please talk to someone.', '如果你现在很难熬，找个人说说话。')}</p>
  <ul class="hotlines">${HOTLINES(T).map(([k, v]) => `<li><span class="hl-k">${k}</span>${v}</li>`).join('')}</ul>
  <div class="actions">${go(href(lang, 'warm-room'), T('The Warm Room', '去暖房'))}<button class="linkish" type="button" data-cr-back>${T('Go back and edit', '回去改一改')}</button></div>
</section>`;
    return `${ph({ lang, h1: esc(T('The Eternal Room', '永恒屋')), lede: T('Write down one thing you want. Seal it. Come back to it later.', '写一句想要的，封起来，以后再看。'), cls: 'cr-ph' })}${act(`<div class="wrap"><div class="cr">${body}</div></div>`, { cls: 'tight' })}`;
  },
};
