// Matcha (founder, 2026-12-28): how to whisk one bowl, told with things from the museum. Each band is one object and its name in
// large type; the words in quotation marks are Emperor Huizong's, from the Treatise on Tea of about 1107. The bowl you whisk is
// drawn by assets/js/matcha.js. Styles: css/72-matcha.css. It sits in the rooms' frame, see forever.mjs.
import { esc } from './lib.mjs';
import { D, S } from './song.mjs';
import { plateHref, workHref } from './stacks.mjs';

const both = (en, zh) => ({ en, zh });
// Where the numbers and the stories come from; each page was read on 2026-12-28.
const SOURCES = [
  ['https://www.ippodo-tea.co.jp/blogs/tea-recipe/%E5%9F%BA%E6%9C%AC%E3%81%AE%E8%96%84%E8%8C%B6-%E6%8A%B9%E8%8C%B6', 'the recipe, Ippodo', '一保堂的做法'],
  ['https://zh.wikisource.org/wiki/%E5%A4%A7%E8%A7%80%E8%8C%B6%E8%AB%96', 'Treatise on Tea', '《大观茶论》全文'],
  ['https://www.giontsujiri.co.jp/ujicha/matcha/', 'the stone mill, Gion Tsujiri', '祇园辻利的石磨'],
  ['https://www.city.ikoma.lg.jp/0000002709.html', 'whisks, City of Ikoma', '生驹市的茶筅'],
  ['https://kotobank.jp/word/%E8%8C%B6%E7%AD%85%E5%A3%B2-1364063', 'the whisk sellers, Kotobank', '卖茶筅的和尚'],
  ['https://online.bunka.go.jp/heritages/detail/96849', 'the scoop called Tears, Cultural Heritage Online', '茶杓《泪》'],
];

export function matchaPage(open, P) {
  const plate = (id) => open.plateById.get('G-009' + id);
  return {
    slug: 'matcha', bodyClass: 'fv-over fv-tea', scripts: ['forever', 'matcha'], image: '/assets/plates/G-009223.jpg',
    title: both('Matcha: how to whisk a bowl', '抹茶怎么打'),
    description: both('How to whisk a bowl of matcha: the bowl, the whisk, the scoop and the caddy; 2 grams of powder, 60 millilitres of water at 80 °C, fifteen seconds. With the words an emperor wrote about it nine hundred years ago.',
      '怎么打一碗抹茶：碗、茶筅、茶杓、茶罐；茶粉 2 克，80 度热水 60 毫升，打十五秒。九百年前宋徽宗写过茶筅该怎么打，今天手上还是那几下。'),
    render: (lang) => {
      const { T, H, to } = P(lang), zh = lang === 'zh';
      // Lines of display type break at a comma, or at a bar where there is none, never one character short of the end.
      const clauses = (z) => z.split('/').map((l) => l.split(/(?<=，)|\|/).map((c) => `<span>${D(c)}</span>`).join('')).join('<br>');
      const say = (en, z) => `<q class="tc-q">${zh ? clauses(`「${z}」`) : `“${esc(en)}”`}</q>`;
      const from = (id, en, z) => `<a class="tc-from" href="${plateHref(lang, plate(id))}">${T(en, z)}</a>`;
      const alt = (id) => esc(plate(id).alt[lang]);
      const wide = (id) => { const { width: w, height: h } = plate(id).image; return `src="/assets/plates/G-009${id}-sm.jpg" srcset="/assets/plates/G-009${id}-sm.jpg 800w, /assets/plates/G-009${id}.jpg ${w}w" width="${w}" height="${h}"`; };
      const name = (en, z, how = '') => `<h3>${H(en, z)}${zh && how ? ` <small>${S(how)}</small>` : ''}</h3>`;
      const thing = (cls, pic, tx) => `<section class="tc-thing ${cls}">${pic}<div class="tc-tx">${tx}</div></section>`;
      const step = (en, z, how, q) => `<li><b>${H(en, z)}</b><div><p>${how}</p>${q || ''}</div></li>`;
      return `<section class="tc-hero"><img ${wide('223')} sizes="(max-width: 599px) 140vw, 1000px" alt="${alt('223')}" fetchpriority="high" decoding="async">
<div class="tc-hero-tx"><h1>${H('Matcha', '抹茶')}</h1><p>${T('Nine hundred years ago an emperor wrote down how to work the whisk. The hand still moves the same way.', '九百年前，宋徽宗写过茶筅该怎么打。今天打一碗抹茶，手上还是那几下。')}</p></div>${from('223', 'Tea bowl, Song dynasty, 12th to 13th century', '建窑兔毫盏，宋，12 至 13 世纪')}</section>

<section class="tc-leaf"><picture><source media="(max-width: 899px)" srcset="/assets/img/tea-field-tall.jpg" width="1300" height="1100"><img ${wide('222')} sizes="(min-width: 900px) 62vw, 100vw" alt="${alt('222')}" loading="lazy" decoding="async"></picture>
<div class="tc-tx"><h2>${H('Keep the sun off the leaves', '先让茶树少见太阳')}</h2><p>${T('Two or three weeks before picking, the plants are covered over. With less light the leaves turn greener and lose much of their bitterness. They are steamed, dried, freed of stems and veins, and ground between stones.', '采茶前两三个星期，给茶树搭起棚子遮光，叶子会更绿，也没那么涩。采下来蒸过、烘干，去掉梗和叶脉，再用石磨慢慢磨成粉。')}</p>
<p class="tc-big">${zh ? clauses('一台石磨磨一小时，够打二十碗。') : '<span>One stone mill, one hour:</span> <span>twenty bowls.</span>'}</p>${from('222', 'Hokusai, tea picking below Mount Fuji, c. 1830', '北斋，富士山下采茶，约 1830 年')}</div></section>

${thing('bowl', `<picture><source media="(min-width: 900px)" srcset="/assets/plates/G-009228.jpg" width="1407" height="1600"><img src="/assets/img/tea-things.jpg" width="1500" height="817" alt="${T('A pink tea bowl, a bamboo whisk, a black caddy with a scoop laid across it, and a black water pail', '粉色的茶碗，竹茶筅，搁着茶杓的黑茶罐，还有黑色的水桶')}" loading="lazy" decoding="async"></picture>`,
    `${name('The bowl', '碗')}<p>${T('Wide enough at the bottom for the whisk to turn. The emperor liked them blue-black, streaked like the fur of a hare. The one at the top of this page is just that.', '碗底要宽，茶筅才转得开。宋徽宗喜欢青黑色的，带一丝丝兔毛一样的细纹，这一页开头那只就是。')}</p>${say('The best bowls are blue-black, the jade hairs running clear.', '盏色贵青黑，玉毫条达者为上。')}<p class="tc-by">${T('Emperor Huizong, Treatise on Tea, c. 1107', '宋徽宗《大观茶论》，约 1107 年')}</p>${from('228', 'Picture: Kikukawa Eizan, c. 1820', '图：菊川英山，约 1820 年')}`)}

${thing('whisk', `<img src="/assets/img/tea-monk.jpg" width="1500" height="946" alt="${alt('224')}" loading="lazy" decoding="async">`,
    `${name('The whisk', '茶筅', '念 xiǎn')}<p>${T('One length of bamboo, split into sixty to a hundred and twenty fine tines. Soak it in warm water first, or they snap.', '一节竹子，劈成六十到一百二十根细丝。用之前先在温水里泡软，不然容易断。')}</p><p>${T('When the year came to its end, monks in Kyoto went through the streets selling whisks they had made, for the tea of the New Year. Hokusai drew this one taking a rest.', '从前一到年底，京都空也堂的和尚就扛着自己做的茶筅上街卖，大家买回去打新年的茶。北斋画过一个，正坐着歇脚。')}</p>${from('224', 'Hokusai, c. 1802', '北斋，约 1802 年')}`)}

${thing('scoop', `<img src="/assets/img/tea-scoop.jpg" width="1700" height="425" alt="${alt('225')}" loading="lazy" decoding="async">`,
    `${name('The scoop', '茶杓', '念 sháo')}<p>${T('A strip of bamboo, bent at the tip. One and a half scoops is about 2 grams, enough for one bowl.', '一条竹片，头上弯一下。一勺半大约 2 克，正好一碗。')}</p><p>${T('This one is thought to be by Sen no Rikyu, the great master of tea. In 1591 he was condemned to die. He carved one more, used it at his last tea, and gave it to a pupil, who made a black case with a window for it and, it is said, prayed to it as his teacher’s memorial. That one is called Tears. It is in Nagoya.', '图上这支相传是千利休削的，日本茶道在他手里成了样子。1591 年他被赐死，走之前又削了一支，最后一次茶会上用过，送给了弟子。弟子给它做了个开窗的黑漆筒，据说当老师的牌位拜。那支叫《泪》，今天在名古屋。')}</p>${from('225', 'Attributed to Sen no Rikyu, 1580s', '传为千利休，16 世纪 80 年代')}`)}

${thing('caddy', `<img ${wide('226')} sizes="(min-width: 900px) 56vw, 100vw" alt="${alt('226')}" loading="lazy" decoding="async">`,
    `${name('The caddy', '茶罐')}<p>${T('It keeps the powder from light and damp. Once a tin is open, close it tight and finish it within a month.', '茶粉怕光怕潮，所以要有个罐子。开了封就盖紧，一个月里喝完。')}</p><p>${T('This one is red lacquer over black. Hands have been wearing the red away for hundreds of years.', '这只是黑漆打底，外面涂红漆，摸了几百年，红的磨掉一些，黑的露了出来。')}</p>${from('226', 'Japan, 16th century', '日本，16 世纪')}`)}

<section class="tc-do"><h2>${H('Whisk a bowl', '打一碗')}</h2><ol>
${step('Warm', '烫', T('Pour hot water into the bowl and let the whisk soften in it. Pour it out and wipe the bowl dry.', '碗里倒上热水，茶筅放进去泡软。水倒掉，把碗擦干。'), say('Only in a hot bowl does the tea rise, and stay.', '盏惟热，则茶发立耐久。'))}
${step('Sift', '筛', T('2 grams of powder, once through a sieve. Without that it clumps.', '茶粉 2 克，过一遍筛。不筛会结疙瘩。'), say('Sift lightly and level, and never mind how many times.', '罗必轻而平，不厌数。'))}
${step('Pour', '注', T('60 millilitres of water at 80 °C, all at once. Boiling water poured from cup to cup twice is about right.', '热水 60 毫升，80 度，一次倒进去。开水换两回杯子，差不多就是这个温度。'), say('The best water is clear, light, sweet and clean.', '水以清轻|甘洁为美。'))}
${step('Whisk', '打', T('Hold the bowl with one hand. Keep the whisk upright and flick the wrist back and forth, fast, as if writing the letter M. Fifteen seconds.', '一手扶碗，茶筅立直，手腕来回快打，像在写字母 M。十五秒。'), say('A light hand, a heavy whisk; the fingers circle, the wrist turns … scattered stars and a bright moon come shining out.', '手轻筅重，指绕腕旋……/疏星皎月，灿然而生。'))}</ol>
<div class="tc-bowl" data-bowl data-fast="${T('Back and forth, fast. Do not press on the bottom.', '手腕来回，快一点，别压着碗底。')}" data-slow="${T('Slower now. Break the big bubbles.', '慢下来，把大泡打碎。')}" data-lift="${T('Lift it out from the middle. If the froth stays when you swirl, it is done.', '从中间提起来。晃一晃，沫子不动，就打好了。')}" data-left="${H('% s', '还有 % 秒')}" data-again="${H('Once more', '再打一碗')}" hidden><canvas role="img" aria-label="${T('A bowl of tea seen from above; as it is whisked, a fine green froth comes up', '从上往下看的一碗茶，越打，细细的绿沫越厚')}"></canvas><div class="tc-words"><p class="tc-say" data-say aria-live="polite">${T('Whisk along with it.', '跟着它的节奏，一起打。')}</p><p class="tc-end" data-end aria-hidden="true">${zh ? `<span>${D('周回旋而不动')}</span><span>${D('谓之咬盏')}</span>` : '<span>Swirl it, and the froth holds still:</span><span>it has bitten the bowl.</span>'}</p></div><button class="tc-btn" type="button" data-whisk>${H('Fifteen seconds', '打十五秒')}</button></div>
<ol>${step('Drink', '喝', T('When fine froth covers the top, slow down and lift the whisk out from the middle. Drink it straight away; the powder sinks if it waits.', '细沫盖满了就慢下来，茶筅从中间提起。端起来就喝，放久了粉会沉底。'), say('Drink the light, clear part that floats together on top.', '宜匀其轻清|浮合者饮之。'))}
${step('Rinse', '洗', T('Rinse the whisk in water, no soap, shake it, and dry it on its holder, or standing on its handle. Wipe the scoop with paper and keep it out of water.', '茶筅只用清水冲，不用洗洁精，甩干，套在茶筅座上晾；没有座子就柄朝下立着。茶杓不沾水，拿纸擦一擦就好。'))}</ol></section>

<section class="tc-since"><picture><source media="(max-width: 899px)" srcset="/assets/img/tea-stove-tall.jpg" width="1300" height="1010"><img ${wide('229')} sizes="100vw" alt="${alt('229')}" loading="lazy" decoding="async"></picture>
<div class="tc-tx">${from('229', 'Tang Yin, Bamboo Grove and Tea Stove, 1509', '唐寅《竹炉图》，1509 年')}<h2>${zh ? clauses('江山丢了，茶还在') : '<span>The empire was lost.</span> <span>The tea was not.</span>'}</h2>
<p>${zh ? `${S('写下这些话二十年后，宋徽宗丢了江山，做了俘虏。大家照样打茶。1186 年春天，陆游在临安闲着，写过')}<a href="${workHref(lang, open.byId.get('S-001065'))}">${S('「晴窗细乳戏分茶」')}</a>${S('，细乳就是碗里那层沫。')}` : `Twenty years after he wrote those words, the emperor lost his empire and died a prisoner. People went on whisking tea. In the spring of 1186 the poet Lu You, idle in the capital, wrote: <a href="${workHref(lang, open.byId.get('S-001065'))}">“by a sunny window, with fine froth, I play at making tea.”</a>`}</p>
<p>${T('Later China changed to steeping its tea. In 1391 the court stopped taking pressed cakes and asked for loose leaves. When Tang Yin painted his friend in 1509, there was a teapot at his side.', '后来中国改喝泡的茶。1391 年，明太祖不再收茶饼，只收散茶。1509 年唐寅画老朋友喝茶，手边放的已经是茶壶。')}</p>
<p>${T('By then monks had long since carried the whisk to Japan, where it has never stopped. The emperor poured his water in seven times; now it goes in once. The rest is the same: a bowl, a piece of bamboo, a scoop of powder and a mouthful of hot water.', '打茶的手法早由僧人带去了日本，一直打到今天。宋徽宗的水分七次倒，现在一次倒完，别的没变：一只碗，一节竹子，一勺粉，一口热水。')}</p>
<p class="tc-go"><a href="${to('museum')}#tea">${T('The tea room in the museum', '博物馆里的茶')}<span aria-hidden="true"> →</span></a></p>
<p class="tc-src">${T('Sources: ', '出处：')}${SOURCES.map(([u, en, z]) => `<a href="${u}" rel="noopener">${T(en, z)}</a>`).join(T(', ', '、'))}</p></div></section>`;
    },
  };
}
