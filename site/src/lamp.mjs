// 显化 (founder, 2026-12-28: "应该是向宇宙许愿的感觉，而不是只是写一个纸条……有点像放了一盏灯……真的会永恒的感觉"): a sky lantern on the frozen lake in front
// of the library. What you write appears on it; let it go and it climbs until it is one of the stars, and the page counts how far light
// that left at that moment has got. That count is the point: light does not stop, so whoever comes back with the link finds it further on.
// The sky is the real one (Orion, Sirius, the winter Milky Way), drawn by assets/js/lamp.js. Styles: css/74-lamp.css.
// Distances: Moon 384,400 km; Sun 149.6 million km; Voyager 1 one light-day on 18 November 2026 (NASA); Proxima 4.2465 ly; the five middle
// stars of the Dipper 80–83 ly; Polaris 433–447 ly; Andromeda 2.5 million ly.
import { esc } from './lib.mjs';
import { D, S } from './song.mjs';
import { plateHref } from './stacks.mjs';
import { wall } from './cores.mjs';

const both = (en, zh) => ({ en, zh });
const DAY = 86400, YEAR = 31557600;
// s: seconds light needs. big + unit: what stands in the left column.
const ROAD = [
  { s: 1.2822, big: both('1.3', '1.3'), unit: both('seconds', '秒'), n: both('the Moon', '月亮'), d: both('Gone by before you have lowered your hand.', '手还没放下，光就过去了。') },
  { s: 499, big: both('8', '8'), unit: both('minutes', '分多钟'), n: both('the Sun', '太阳'), d: both('The sunshine on your skin set out eight minutes ago.', '照在你身上的阳光，是 8 分钟前出发的。') },
  { s: DAY, grow: 1740, big: both('1', '1'), unit: both('day', '天'), n: both('Voyager 1', '旅行者一号'), d: both('The farthest thing people have ever made. What light covers in a day took it 49 years.', '人造的东西，数它飞得最远。光走一天，它飞了 49 年。') },
  { s: 4.2465 * YEAR, big: both('4.2', '4.2'), unit: both('years', '年'), n: both('Proxima Centauri', '比邻星'), d: both('The nearest star after the Sun.', '太阳以外，离我们最近的恒星。') },
  { s: 80 * YEAR, big: both('80', '80'), unit: both('years', '年'), n: both('the Big Dipper', '北斗'), d: both('A whole human life, and light has only just got to the five stars in its middle.', '一个人一辈子，光刚走到中间那五颗。') },
  { s: 440 * YEAR, big: both('440', '440'), unit: both('years', '年'), n: both('the Pole Star', '北极星'), d: both('The one you see tonight is light that set out when Shakespeare was young.', '今晚看见的北极星，是万历年间出发的光。') },
  { s: 2.5e6 * YEAR, big: both('2.5', '250'), unit: both('million years', '万年'), n: both('the Andromeda Galaxy', '仙女座星系'), d: both('About as far as most people will ever see without a telescope.', '不用望远镜，多数人最远能看到这里。') },
];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function lampPage(open, P, { thoughts, care, plateImg, brief, cores = [] }) {
  // Five of the library's own wishes are told in the list; the rest hang on the wall below, behind what visitors asked to hang (wall.js).
  const told = (x) => cores.find((c) => c.kind === 'wish' && c.name.zh.includes(x.zh)), others = cores.filter((c) => !thoughts.some((x) => told(x) === c));
  return {
    slug: 'make-it-real', bodyClass: 'fv-over fv-lamp', scripts: ['forever', 'lamp', 'wall'], image: both('/assets/img/lamp-en.jpg', '/assets/img/lamp-zh.jpg'),
    title: both('Make it real: let a lamp go', '显化你的世界：向宇宙许个愿'),
    description: both('Make a wish to the universe and let a lamp go over a frozen lake. Its light never stops: come back with the link, tomorrow or in thirty years, and see how far it has got. If you want to keep it here, freeze it in and add to it as you go.',
      '向宇宙许个愿，在冰湖上放一盏灯。光放出去就不会停，明天回来，三十年后回来，都能看见它走到哪了。想留在馆里，就冻进冰里，以后一层一层往上加。'),
    render: (lang) => {
      const { T, H, to } = P(lang), zh = lang === 'zh', at = (o) => (zh ? S(o.zh) : esc(o.en));
      const say = (k, en, z) => ` data-${k}="${zh ? S(z) : esc(en)}"`;
      const faust = open.plateById.get('G-009029');
      const stop = (x) => `<li data-s="${x.s}"${x.grow ? ` data-grow="${x.grow}"` : ''} data-n="${at(x.n)}"><p class="t"><b>${x.big[lang]}</b> ${at(x.unit)}</p><div><h3>${zh ? D(x.n.zh) : esc(cap(x.n.en))}</h3><p>${at(x.d)}</p><p class="w" data-state></p></div></li>`;
      const row = (x) => `<li><span class="n">${x.circa ? T('about', '约') + ' ' : ''}<b>${x.n}</b> ${T('years', '年')}</span><div><h3>${told(x) ? `<a href="${to('c/' + told(x).id)}">${H(x.en, x.zh)}</a>` : H(x.en, x.zh)}</h3><p>${T(...x.s)}</p></div></li>`;
      return `<section class="lm" data-lamp${say('yuan', 'I wish', '愿')}${say('let', 'Let go on {d}', '{d}放出去的灯')}${say('real', 'Came true on {d}, after {n}', '{d}，成了。光走了 {n}')}${say('past', 'Farther than {a}. {B}, {c}', '超过{a}了，到{b}{c}')}${say('first', '{B}, {c}', '到{b}{c}')}${say('wait', '', '要等 ')}${say('in', 'in {x}', '还有 {x}')}${say('gone', 'Farther than this now', '已经比它远了')} data-face="/assets/fonts/wish/wish.css"${say('units', 'day|days|h|min|s|years|around ', '天|天|小时|分|秒|年|年前后')}${say('copied', 'Copied. Keep it somewhere you will find it.', '复制好了，存到你找得到的地方。')}${say('saved', 'Saved.', '存好了。')}${say('still', 'Scan to see how far it has got.', '光还在走。扫一下，看它到哪了。')}>
<div class="lm-cam" aria-hidden="true"><div class="lm-sky" data-sky data-milky="/assets/img/lamp-milky.webp"><canvas></canvas><i class="lm-star" data-star></i></div>
<div class="lm-land" data-land><img src="/assets/img/lamp-lake.webp" width="1774" height="625" alt="" fetchpriority="high" decoding="async"><i class="lm-warm" data-lit></i><i class="lm-pool" data-lit></i><canvas class="lm-glint" data-lit></canvas></div>
<div class="lm-lamp" data-lantern><i class="lm-glow"></i><img src="/assets/img/lamp-paper.webp" width="760" height="982" alt="" fetchpriority="high" decoding="async"><canvas></canvas><i class="lm-fire"></i></div></div>
<div class="lm-open" data-open><div class="lm-say"><h1>${H('Make it real', '显化你的世界')}</h1><p>${T('Make a wish to the universe.', '向宇宙许个愿，放一盏灯。')}</p></div>
<form class="lm-form" novalidate><label class="lm-vh" for="lm-t">${T('Your wish', '你的愿望')}</label><input id="lm-t" name="text" type="text" maxlength="${zh ? 40 : 90}" autocomplete="off" enterkeyhint="go" placeholder="${T('Write it on the lamp', '把愿望写在灯上')}"><button type="submit">${T('Let it go', '放出去')}</button></form></div>
<div class="lm-gone" data-gone hidden><p class="lm-wish" data-wish></p><p class="lm-when" data-when></p><p class="lm-far"><small>${T('Since you let go, light has travelled', '从放出去那一刻起，光走了')}</small><b data-km></b></p><p class="lm-next" data-next></p>
<p class="lm-acts" data-acts><button type="button" class="keep" data-freeze>${T('Keep it in the ice', '冻进馆里')}</button><button type="button" data-done>${T('It came true', '今天，成了')}</button><button type="button" data-save>${T('Save picture', '存图')}</button><button type="button" data-copy>${T('Copy link', '复制链接')}</button><button type="button" class="q" data-again>${T('Another', '再放一盏')}</button></p>
<p class="lm-tiny" data-tiny>${T('Unless you keep it in the ice, the words are only in the picture and the link. Save one of them, and any day you can see how far the light has got.', '不冻进馆里，字就只在图里和链接里。存好一样，哪天回来都能看见光走到哪了。')}</p><button type="button" class="lm-down" data-down>${T('How far will it go', '光会走到哪')} <span aria-hidden="true">↓</span></button></div>
<div class="lm-pic" data-pic role="dialog" aria-modal="true" aria-label="${T('Your lamp, as a picture', '你放的灯')}" hidden><img data-img alt=""><p><button type="button" data-keep>${T('Save', '存下来')}</button><button type="button" class="q" data-shut>${T('Close', '关上')}</button></p></div></section>
<div class="fv-wrap lm-care">${care(lang)}</div>
<section class="lm-road"><div class="fv-wrap"><h2>${H('Light does not stop', '光不会停')}</h2><p class="lm-lead">${T('What you let go tonight will get farther than all of these.', '今晚放出去，它会走得比这些都远。')}</p>
<ol data-road>${ROAD.map(stop).join('')}<li class="end"><p class="t"><b>${zh ? S('一亿') : '100'}</b> ${T('million years', '年')}</p><div><h3>${H('Still going.', '它还在走。')}</h3></div></li></ol></div></section>
<section class="lm-more"><div class="fv-wrap"><a class="lm-work" href="${plateHref(lang, faust)}">${plateImg(lang, faust, '(min-width: 900px) 420px, 100vw', ' loading="lazy" decoding="async"')}<span>${brief(faust, lang)}</span></a>
<div><h2>${H('Some thoughts take more than one life', '有的念头，一辈子走不完')}</h2><p class="lm-lead">${T('Every real thing was once only a thought.', '每样成真的东西，起先都只是一个念头。')}</p><ol class="fv-five">${thoughts.map(row).join('')}</ol></div></div></section>
<section class="co-sec lm-wall"><div class="fv-wrap"><h2>${H('In the ice', '冻在馆里的愿')}</h2><p class="lm-lead">${T('Each has its layers: what was hoped, what happened next, the day it came true.', '点开能看见一层一层是怎么走过来的。')}</p>${wall(others, lang, 'wish')}<p class="fv-more-row"><a class="co-btn" href="${to('new')}?kind=wish">${T('Put one in', '放一个进来')} <span aria-hidden="true">→</span></a></p></div></section>`;
    },
  };
}
