// /send-out/accounts: what becomes of an account (WeChat, QQ, Alipay, Weibo, Bilibili; Apple, Google, Facebook). One part for each, the same four
// questions. Only what the companies' own pages say, and where a page is silent the line says so ("官方没写"); never advice on the law.
//
// Data: catalog/accounts.json. `checked` is the day it was last compared with their pages; `facts` are pairs [question, answer], `backticks` are words on
// their screen; `links` are their own pages. The five of `china` are written in Chinese only, the English page sums them up in a few sentences.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { esc } from './lib.mjs';
import { plateHref } from './stacks.mjs';
import { says, marked, share } from './calls.mjs';

const both = (en, zh) => ({ en, zh });
const https = (s) => { try { return new URL(s).protocol === 'https:'; } catch { return false; } };

/** What is wrong with the data, in plain words; an empty list when nothing is. */
export function checkAccounts(d) {
  const bad = [], pairs = (v) => Array.isArray(v) && v.length >= 3 && v.every((x) => Array.isArray(x) && x.length === 2 && x.every((s) => typeof s === 'string' && s.trim()));
  if (!/^\d{4}-\d\d-\d\d$/.test(d.checked || '')) bad.push('checked: YYYY-MM-DD');
  if (!/^G-\d{6}$/.test(d.plate || '')) bad.push('plate: a work from the museum, G-000000');
  for (const g of ['china', 'abroad']) for (const p of d[g] || []) {
    const two = g === 'abroad';
    if (!/^[a-z]+$/.test(p.id || '')) bad.push(`${g}: an id in small letters`);
    if (two ? !(p.name && p.name.zh && p.name.en) : !p.name) bad.push(`${p.id}: a name`);
    if (two ? !(p.facts && pairs(p.facts.zh) && pairs(p.facts.en) && p.facts.zh.length === p.facts.en.length) : !pairs(p.facts)) bad.push(`${p.id}: facts are pairs, three at least${two ? ', in zh and en' : ''}`);
    if (!Array.isArray(p.links) || !p.links.length || !p.links.every((l) => l.zh && (!two || l.en) && (typeof l.url === 'string' ? https(l.url) : l.url && https(l.url.zh) && https(l.url.en)))) bad.push(`${p.id}: links to their own pages, https`);
  }
  if (!(d.china || []).length || !(d.abroad || []).length) bad.push('china and abroad: at least one each');
  const hit = /[!！]|永生|数字分身|AI ?复活|永远陪伴|来得及/.exec(JSON.stringify(d)); if (hit) bad.push(`words: "${hit[0]}" is not said here`);
  return bad;
}
export function loadAccounts(root) {
  const f = join(root, 'catalog/accounts.json'); if (!existsSync(f)) return null;
  let d = null, bad; try { d = JSON.parse(readFileSync(f, 'utf8')); bad = checkAccounts(d); } catch (e) { bad = [e.message]; }
  if (bad.length) { console.warn(`accounts: left out. ${bad.join('; ')}`); return null; }
  return d;
}

export function accountsPage(d, open, P, { plateImg, brief }) {
  const r = open.plateById.get(d.plate); if (!r) throw new Error(`accounts: ${d.plate} is not in the museum`);
  return {
    slug: 'send-out/accounts', bodyClass: 'fv-over fv-call fv-accounts', scripts: ['forever'],
    title: both('Apple, Google, Facebook: who looks after your account afterwards', '微信、QQ、支付宝、微博、B 站的账号，以后怎么办'),
    description: both('Apple’s Legacy Contact, Google’s Inactive Account Manager, Facebook’s legacy contact: what each keeps, what it does not, and how to choose somebody now.',
      '微信、QQ、支付宝的账号不能继承，里面的钱可以；微博能申请保护；B 站可以自己先选。钱怎么取，现在能做什么，去哪办，一家一段，都附官方链接。'),
    image: share('send-out-accounts', d.plate),
    render: (lang) => {
      const { T, Z, H, to } = says(P, lang), zh = lang === 'zh', up = '<span aria-hidden="true"> ↗</span>', at = (l) => (typeof l.url === 'string' ? l.url : l.url[lang]);
      const name = (p) => (typeof p.name === 'string' ? p.name : p.name[lang]), facts = (p) => (Array.isArray(p.facts) ? p.facts : p.facts[lang]);
      const one = (p) => `<section id="${p.id}"><h2>${H(name(p), name(p))}</h2><div><dl>${facts(p).map(([q, a]) => `<div><dt>${T(q, q)}</dt><dd>${marked(lang, a)}</dd></div>`).join('')}</dl>
<p class="so-links">${p.links.map((l) => `<a href="${esc(at(l))}" target="_blank" rel="noopener">${T(l.en || '', l.zh)}${up}</a>`).join('')}</p></div></section>`;
      const five = `<section id="china"><h2>${esc('WeChat, QQ, Alipay, Weibo, Bilibili')}</h2><div><p class="so-sum">${esc('WeChat, QQ and Alipay accounts cannot be inherited, but the money in them can. Weibo can place an account under protection. Bilibili lets you choose in advance.')}</p><p class="so-links"><a href="/send-out/accounts" hreflang="zh-CN">${esc('Each of them, in Chinese')}<span aria-hidden="true"> →</span></a></p></div></section>`;
      const jump = (id, n) => `<a href="#${id}">${T(n, n)}</a>`;
      const [y, m, day] = d.checked.split('-').map(Number);
      return `<section class="fv-hero so-hero so-sky so-room" data-pic="${d.plate}"><picture>${plateImg(lang, r, '(max-width: 599px) 230vw, 100vw', ' fetchpriority="high" decoding="async"')}</picture>
<div class="fv-hero-tx"><h1 class="fv-h ${zh ? 'l4' : 'lx'}">${zh ? `<span>${H('', '账号以后')}</span> <span>${H('', '怎么办')}</span>` : '<span>Your accounts,</span> <span>afterwards</span>'}</h1><p class="so-lead">${Z('Three companies let you choose somebody now.', '号多半不能继承，里面的钱可以。')}</p></div>
<div class="so-do"><p class="so-names">${[...(zh ? d.china : []), ...d.abroad].map((p) => jump(p.id, name(p))).join('')}${zh ? '' : jump('china', 'WeChat and others')}</p></div>
<div class="fv-hero-bar"><span><a href="${plateHref(lang, r)}">${brief(r, lang)}</a></span></div></section>
<div class="fv-wrap so-acc">${zh ? d.china.map(one).join('\n') + `<p class="so-mid">${H('', '这三家，现在就能选好')}</p>` + d.abroad.map(one).join('\n') : d.abroad.map(one).join('\n') + five}</div>
<div class="fv-wrap so-src"><p>${Z(`Compared with the companies’ own pages on ${day} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}. Their rules change; theirs count.`, `${y} 年 ${m} 月 ${day} 日对过各家官网。规矩会改，以官网为准。`)}</p><p><a href="${to('send-out')}#errands">${T('Other things to get done', '还有哪些事，去那里办')}<span aria-hidden="true"> →</span></a></p></div>
<a class="co-front so-in" href="${to('new')}"><span class="fv-wrap"><b>${H('Put something in', '放进来')}</b><span>${Z('Pictures and words you would miss: keep a copy yourself first. Some can stay in the ice here.', '舍不得的照片和话，先自己存一份，也可以冻在馆里。')}</span><i>${T('Make a wish, or raise a stone', '许个愿，或者立块碑')}<span aria-hidden="true"> →</span></i></span></a>`;
    },
  };
}
