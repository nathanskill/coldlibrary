# AGENTS.md — Cold Library

This file is the handoff document for this repository. Any person or agent who
picks up the work starts here. It is also the first real example of what Cold
Library asks people to write: a clear will that any future executor can follow.

## What this is

**Since 2026-10-15 (founder's direction): a rating library and a memorial library.** The homepage stays simple;
the site features literature in the widest sense (faith and religion, history, thought, aesthetics) and albums,
each with the librarian's score (Claude, an AI, ten-point, with a reason) and readers' anonymous star ratings.
Nothing about the founder personally appears on the site, except his name on the flyleaf of volume 1 (founder, 2026-12-28). UI, style and images are unchanged.

- Kinds of entry: Open Stacks works (full text, `catalog/stacks/`, `score` and optional `category` in work.json),
  book entries without full text (`catalog/books/`, README there) and albums (`catalog/albums/`, README there).
  Categories: `catalog/categories.json`. Scoring rules: `catalog/SCORING.md` (scripture of a living faith is
  collected, not scored; Claude never claims to have heard an album; reviews are original, no lyrics).
- Pages: `/charts` and `/charts/<category>`, `/books`, `/books/<slug>`, `/music`, `/music/<slug>`, `/memorial`
  (`site/src/rate/`). Score strips on work pages; tribute lamps on author, work, book and album pages.
- APIs: `/api/ratings` (one rating per entry per device; shown after five) and `/api/tributes` (one lamp per
  person per device per day). Valid ids and people: `api/_lib/rate-ids.json`, written by `node tools/rate-ids.mjs`.
- Checks: `node tools/catalog-check.mjs` (albums, books, scores) next to `node tools/stacks-check.mjs`.

The memorial side, unchanged: Cold Library (冷冻图书馆) is a library for everything that is yours, and for the will that carries it on
(收藏属于你的一切，把意志传下去). Since 2026-10-05 the product has three parts:

- **Perpetual Exhibit (永续展位)** for a project or a life of work.
- **Perpetual Plaque (永续铭牌)** for a person, living or not. Not an obituary.
- **Warden (守馆人)**: the AI agent at the door of each exhibit and plaque. Visitors pass its trial
  (完成考验) to unlock what was left for them: letters, know-how, a successor badge, directions to
  things set aside, and the right to light a lamp and leave a word.

Every exhibit and plaque has three layers: **Public** (only what the owner chooses), **Recognised**
(encrypted in the owner's browser; the key is derived from the warden's answers, in the visitor's
browser), and **Sealed** (the offline Ice Core tooling below, opened on a date or by keepers).

Tone: commemorate and carry on, never "you are about to die". Founder's wording (2026-10-05):
"用来纪念属于你的一切东西 并把意志传递下去", "完成AI考验 解锁前辈留下的财富".

Cold Library never holds keys, shares, plaintext of locked layers, warden answers or money,
and executes nothing. It stores: the librarian register; exhibit and plaque public layers; the
recognised layer as ciphertext it cannot read; the warden questions; lamps and their notes; and, since
30 December 2026, what people themselves put into a wish or a stone (docs/cores.md).

- Website: https://coldlibrary.com (bilingual, Chinese at `/`, English at `/en`)
- Items: `catalog/items/*.json` (published), `catalog/items-src/` (fictional examples only, with answers)
- Tools: `tools/seal-item.mjs` (lock an item), `tools/publish-item.mjs` (hang an approved application)
- Contracts: `contracts/` (Foundry; `forge install foundry-rs/forge-std` then `forge test`) · Whitepaper: `docs/whitepaper.md`, `docs/whitepaper.zh.md`
- Spec: `spec/v0.1/` (CC0-1.0) · CLI: `cli/` (Python, Apache-2.0) · Interview: `skills/exit-interview/`

## Red lines (never cross)

1. The operators never hold keys, shares, plaintext, boxes or funds. Crypto assets may only sit in the owner's own Cold Vault contract (`contracts/`): no admin, no pause, no upgrade, no fee. The owner alone decides heirs and shares (founder, 2026-10-05: 由发起人决定怎么分配，他自己掌控，我们不直接托管钱，我们是一个 web3 协议).
2. Never act as executor, estate administrator, trustee, or agent. No irreversible action on anyone's behalf.
3. Never claim a Cold Library file is a legal will. Property follows the legal will or statutory inheritance.
4. Never impersonate anyone: wardens quote with a date and say "they wrote", never "I". No voice or face cloning.
5. Never show an input field for seed phrases, private keys, or passwords. Never put login links in notices. Never ask anyone for money in a notice.
6. The server never decrypts anything and never sees warden answers. Locking happens in the owner's browser (or tools/seal-item.mjs), unlocking in the visitor's browser. Real answers are never committed.
7. No tracking, no analytics, no third-party scripts, no external fonts or CDNs on the website.
8. No tokens, no VC, no commissions, no "per asset" fees, no broker/exchange/funeral/insurance sponsorship.
9. In files and items, asset entries say *where* and *who to ask*, never amounts, passwords, or recovery phrases. A trial never guards money directly: only a vault's registered heir wallet can claim. No real funds before an independent audit.
10. Do not name any exchange or broker in Chinese-language materials.
11. Safety: 18+ only. Stop the interview on any sign of self-harm and show crisis resources. 7-day cooling period before the first seal. A plaque for someone else needs their consent, or their close family's if they have died; every application is reviewed.
12. Never delete user files. Tools may write new files; they never remove plaintext. They remind the user instead.

## Glossary (use these exact terms)

| English | 中文（对外） | Meaning |
|---|---|---|
| Cold Library | 冷冻图书馆 | The project and brand |
| Perpetual Exhibit | 永续展位 | A standing exhibit for a project or a life of work |
| Perpetual Plaque | 永续铭牌 | A plaque for a person (not 牌位, which reads as a memorial tablet for the dead) |
| Warden | 守馆人 | The AI agent at an exhibit or plaque; runs the trial, quotes, hands over |
| Trial | 考验 | The warden's questions; passing derives the key in the visitor's browser |
| Public / Recognised / Sealed | 公开层 / 认可层 / 封存层 | The three layers of every item |
| Lamp | 灯 | On exhibits and plaques: lit only by recognised visitors, with an optional short note. On a wish or a stone: anyone, one per device per day, counted, never named |
| Wish / Stone / Layer | 愿 / 碑 / 层 | What visitors put in, one layer at a time (docs/cores.md). "Core" and 冰芯 are for the code and these notes, not for the pages |
| Carried on | 传承 | Third stage of a wish (was "Archive") |
| Ice Core | 冰芯 | The sealed layer: cover + sealed core + letters, made with the CLI |
| Cover | 封面 | `COVER.md`, public and printable. No names, assets, accounts |
| Exit Interview | 整理谈话 | Guided questions (questionnaire, local model, or your own AI) that draft the first version |
| Sealed Letters | 留下的信 | Encrypted letters released by stage |
| Keepers | 开启人 | Living people who each hold one share, confirm silence, open, and may veto |
| Shares | 份额 | SLIP-39 shares of the master secret |
| Custodian | 保管方 | Whoever holds the sealed box: notary, the owner's own account with platform after-death tools, a time-lock layer, or the keepers themselves |
| Half-life | 时效 | Each wish moves from Binding (照办) to Advisory (参考) to Archive (存档) |
| Open Stacks | 开架书库 | The open shelves: real public-domain and openly licensed works anyone may read, copy and keep, each with its rights basis and source; curated by Claude |
| Claude's shelf | Claude 的书架 | Claude's own picks in the Open Stacks, with permanent numbers (No. 1, No. 2 …) and a reason for each |
| Trail | 书单 | A hand-ordered path of 5–8 works with one sentence by Claude per step |
| Gloss / Marginalia | 注释 / 页边批注 | Claude's factual notes on a text / Claude's own pencil notes on a pick (at most three) |
| House paper | 馆内文献 | The library's own writing, e.g. S-000001 "Why a cold library"; not counted as a work |
| The Eternal Room | 永恒屋 | One wish and what may get in its way, left until a day or with no date; the note lives only in its link |
| Everything here was once only a thought. | 显化我们的世界 | The homepage title (founder, 2026-12-18); replaces "Rate what lasts" |
| Silence period | 静默期 | No signed check-in for N months |
| Veto window | 否决期 | Days after quorum during which the owner or a keeper can stop the release |

## Defaults (spec v0.1, user-adjustable)

- Silence period: 6 months (3–18). Reminders start 30 days before, in neutral wording.
- Check-in: a signed check-in, not a clicked link.
- Quorum: 2 of 3 keepers, confirmed independently, after phoning the owner and an emergency contact.
- Veto window: 28 days.
- Release stages:
  - `unreachable` — only the sentence "they cannot be reached right now". No content.
  - `incapacity` — project handover and bills only. No letters.
  - `after_death` — asset map to the executor/administrator, and letters.
  - `public` and irreversible instructions that affect the living — per-item consent while alive, 180-day cooling, 2 keeper signatures; keepers may decline.
  - `destroy-private` (diaries, drafts) — lowest threshold; keepers may not refuse. Best done by never sealing it.
- Half-life: binding until +2 years, advisory until +10 years, archive after.
- First seal: 7-day cooling period after creating a workspace.
- Crypto: 256-bit master secret, SLIP-39 split (2-of-3 default), age passphrase (scrypt) encryption keyed by the master secret.
- "Confirmed unreachable" is not legal death.

## File layout (workspace → sealed)

```
my-core/                      # plaintext workspace — never share this folder
  COVER.md                    # public cover, printable
  core/
    COLDLIBRARY.md            # for humans and agents (sections defined in the spec)
    core.json                 # machine-checkable, JSON Schema 2020-12
  letters/
    001-to-<someone>.md       # one file per letter
sealed/                       # output of `coldlibrary seal`
  COVER.md
  core.age                    # tar of core/ encrypted with age (passphrase mode)
  letters/001.age
  MANIFEST.json               # sha256 of every sealed file, spec version, seq
```

Shares are never written inside the workspace or the sealed folder.

## What visitors put in: wishes and stones (30 December 2026, docs/cores.md is the contract)

Founder, 30 December 2026: "关于coldlibrary有什么可以升级的 我希望真的是有显化也有赛博墓地 类似于github这种上传".

- One engine, two ends. A **wish** (愿) has not happened yet; a **stone** (碑) is over. Each is a **core** (冰芯): a real git history, frozen one
  layer at a time. `/new` makes one, `/c/<id>` shows it, 显化 has the wall of wishes, 永恒墓地 the walls of stones. Repository = core, commit = 层,
  star = 灯, contribution graph = 有人来过的日子, pull request = 添一层, fork = 接着做, clone = 整份带走, release = 成真.
  The words of git stay in small print at the foot of a page; everywhere else say it in plain words.
- No accounts. Its owner has one key, in the browser and in a link after `#`; the library stores only the hash. A lost key cannot be replaced: say so.
- **Nothing hangs on a wall until a person here has read it** (`node tools/cores.mjs list`, `show <id>`, then `open`, `back` or `hide`; from outside `tools/keeper.mjs`, the same words). `drop` deletes for good: only on the founder's word, or for our own tests. Before that a page is only for
  people with its link, and `noindex`. Look at the queue every day; reports come first.
- Pictures (made again in the browser, no EXIF), sound and plain text. Never PDF, archives, SVG or HTML. No comments, no ranking, no fees, no names of
  people who lit a lamp. Its owner can take the whole of it away, and then it is deleted. Never promise that a page will be there for ever.
- The library's own cores are in `catalog/cores/` (slug, both languages, a source for every date), built as plain files with their own `.git` and `.zip`.
- One look for all of them: `site/src/core-view.mjs` (also run by `api/c.js` on the server), `css/76-core.css`, `assets/js/core.js`, `assets/js/wall.js`.
  What a visitor wrote is set in class `cw` (Cold Song Wish has all of GB 2312); the library's own words go through `S()` and `D()`.
  After changing any sentence in `UI` or the frame, build and commit `api/_lib/core-shell.json` too: the server fills that file.
- The rule "what visitors write is never stored" still holds for every other page: 显化's lamp (unless 冻进馆里 is pressed), 永恒奖, 永恒屋, 抹茶.

## Send Something Out 送出去 (1 January 2027)

Founder's direction, 1 January 2027: no need to invent occasions of our own. Gather the ones others hold, link straight to them, and keep a simple record here.

- `/send-out` is the other half of `/new` (放进来), in three parts: what others collect until a day, what they always collect (一直在收的), and errands that
  are better done elsewhere (这些事，去那里办: keep something, say it to those who come later, accounts, a will). Every row says what gets done, then who does
  it, and leads straight to the official page in a new tab. Where there is a last day or a long wait it also leads back to a wish, already written
  (`/new?kind=wish`; `calls.js` puts the words in sessionStorage as `cl-wish` and `cl-wish-line`, `core.js` reads them once). An errand at a counter has no
  wish. No account, no address, no copy of what they filled in elsewhere.
- One thing, one file: `catalog/calls/<id>.json`. Fields and rules stand at the top of `site/src/calls.mjs`; `checkCall()` there refuses a missing field, a
  deadline without its offset and an address that is not https. A file that fails is left out of the build with a warning, and `tests/calls.test.mjs` fails.
- **Every fact comes from the host's own page, read on the day in `checked`.** What could not be read there is not written, or the line says that the
  page does not say. Tell people how to fill in their form; never fill it in for anyone. No logo, no copy of their boarding pass or certificate, no word that
  we belong together: "NASA 办的，我们只指路".
- `note` is one sentence on what would cost somebody a wasted trip: it is not sent back, cannot be taken back, needs an original, does not open in
  mainland China (only where public measurements show it, as for archive.org, Google and Facebook).
- "dated" calls hang with a work from the museum and a paper label, soonest first, and each has its own page (`/send-out/<id>`) written for somebody who
  searched for it. Days and hours are the reader's own; without a script, Beijing time in Chinese and the host's in English. Where the host gives a day and
  no hour (`day_only`) no hour is shown and the day is the host's for everybody; `until` says what has to happen by then ("前寄到捷克").
- Nothing has to be done when a call closes: the script moves it to 已经截止, the front page goes on to the next one or to the plain way in, and the page keeps
  its address with `said` and `after` in place of `say` and `url`. Never remove one.
- The slim line under the door of the front page shows the call that closes first among those with `front`. Lidice has none on purpose: it is posted from
  far away, and the last weeks of its countdown would send people on a wasted trip. The line's height is fixed (`--strip`), because the lamp beside the
  monk is placed from the block below it.
- `/send-out/accounts` (`site/src/accounts.mjs`, `catalog/accounts.json`) is what becomes of an account: WeChat, QQ, Alipay, Weibo, Bilibili, then Apple, Google,
  Facebook. The same questions for each, only what their own pages say, "官方没写" where they say nothing, never advice on the law. The English page has
  the last three and a few sentences on the five. Their rules change: read all of them again before touching the day in `checked`.
- Wills: a plain sentence on which counter to go to, and always "馆里的文件不是法律遗嘱".
- The lead speaks of names, letters and voices, and each of the three has a place on the page. Change one and change all: title, description and lead in
  `calls.mjs`, the plain line of the front page (same file), the row in the contents (`forever.mjs`), `llms.txt` (`build.mjs`), and the share pictures.
- **Once a week: `node tools/calls-check.mjs`.** It asks every outside address on these pages whether it still opens, counts the days of the dated calls
  ("soon" from two weeks before, "closed" after), and names what was last compared with the official pages more than 30 days ago. It only reads;
  it leaves with 1 when there is something to do. After reading a page again, put the day into `checked`, also when nothing had changed.
- Share pictures are the page's own hero cut at 1200 × 630 (`assets/img/call-<id>-zh.jpg`, `-en.jpg`, `send-out-accounts-…`); without one the plate is used.
- In these pages Chinese breaks between phrases (`.so-p`) and a number stays with its word. Words on somebody else's screen stand in `backticks` in the
  data. Class names start with `so-`: short ones collide with the old sheets.

## The front page and the rooms of 2026-12-28 (read this first)

Founder, 28 December 2026: "怎么让cold library真的在ai时代变成永恒 我的延续", "我并不是要做一个维基百科和github 或者zlibrary而是可以给予他们",
"按照万年一亿年来设计 无限趋近于永恒", "之前的设计我也都很喜欢！不要丢掉".

- The library does not only keep things, it **gives** three: 显化 (`/make-it-real`) to the living, 永恒墓地 (`/eternal-cemetery`) to those
  who have gone, 永恒奖 (`/eternal-prize`) to works. Three measures decide: 历史 history, 审美 beauty, 慕道 seeking.
- **Nothing on the front page may need explaining** (founder, 28 December 2026, on a chart of an endless curve, a double rule in the head and
  the sentence under it: "不好看 没有设计感 不舒服 意义不明"). All three are gone: no diagrams, legends or decorative rules there. A picture, a
  title and one line that opens a door. Years are plain; only
  `/hundred-million-years` writes them with nine places (000002026), where that is the subject.
- Designed for a hundred million years (`/hundred-million-years`): the longer, the less, because fewer can read it. A hundred volumes, one
  volume, one page, one hand, one mark (仌). `catalog/forever/layers.json` holds the state of each: `null` shows "还没送 / not sent yet".
  **Write a date only when the thing has really been printed, sent or cut.** Carving is one way, copying is the other: `/cold-library.zip`
  (site/src/seed.mjs) holds every word plus the code that opens the library again; the build makes it fresh. `tests/seed.test.mjs`
  unpacks it and runs `node site/build.mjs` inside: no picture or font is in there, so the build has to get by without the one it looks for.
- Front page: two faces take turns by the day, each a full picture from the library's own set: 无限趋近于永恒 is the ice corridor whose end is out of
  sight (it moves in, slower and slower, and never arrives), 念头比人活得久 is the desk in the snow with the lamp still on. The other one closes the
  page. Phone crops are cut from the originals in `.art/`. Nothing about the founder on it (2026-10-15).
- **Paintings and scenes live side by side** (founder, 28 December 2026: "可以搞一个museum分区 很多公开的历史画作都可以作为配图插入各个地方 巧妙融入", "不一定要ai作画
  当然也可以 可以共存切换"). `PICS` in `site/src/forever.mjs` pairs a real work from the museum (shown first) with a generated scene of the library; the
  switch 名画｜馆景 changes every page and is kept as `cl-art` on the device. The caption on a painting links to its own page. **Nothing on or under
  a picture says it was made by AI** ("ai画的上面不要写ai画的"); the House Rules page says once which pictures are real and which are generated.
- The three marks in stone on `/hundred-million-years` (`trace-*.jpg`) are drawings, rendered once from a height map with one low light; they are
  not photographs of Broome, Laetoli or Muna, and must not be captioned as such.
- **One exhibition a month** (since 1 January 2027): `catalog/forever/months.json`, page `/exhibition/<YYYY-MM>`, a band on the front page after the three
  gifts (the newest month that has begun). Works come only from the museum; they hang in the order of a day and the page goes from snow light to
  night as it is read. Nothing on it explains that. Ends with one door to put something in. A month keeps its address after it ends. January 2027:
  Snow, twelve works and River Snow. Styles `css/71-month.css`, test `tests/months.test.mjs`.
- `/museum` hangs every plate in `catalog/plates` in one of seven rooms (`MUSEUM`). To add a work: add the plate the usual way (rights checked, see
  below), then its number to a room and, if it suits a page, to `PICS`.
- **Twenty-one famous works came in on 28 December 2026** (founder: "都添加吧"), G-009201 to G-009221. Nineteen files are from the museums' own open-access
  servers. Fan Kuan's Travelers and Friedrich's Wanderer are from Wikimedia Commons, with the founder's word ("维基可以的"): their museums put a human
  check in front of the download, and nobody but a person may pass one. Not taken: Girl with a Pearl Earring (non-commercial use only).
- The Wanderer's authorship is in dispute (December 2026) and its whereabouts before 1938 are unknown; its note says so. Do not make it a door or a
  share picture while that is open.
- **The door changes every day**: four pictures take turns (`door()` in `forever.mjs`; `prefs.js` sets `data-door` before paint, counted from 1 January
  2027). The other one of the pair closes the page. To add a pair, add two entries to the list and change the 4 in `prefs.js` and the two CSS rules.
- `tall` in `PICS` is a cut of the same work for phones, made from the museum's file. The Eternal Prize names its picture in `prizes.json` (`pic`).
- Streams and Mountains without End is shown whole as a handscroll (`longScroll`): it opens at its right end. The line under it on
  `/hundred-million-years` is a colophon written on the scroll itself in 1380, taken from the Cleveland Museum's transcription.
- A page a day (`/page/1` to `/page/365`), a volume a year from 2027 (`/first-hundred`). `catalog/forever/days.json` is the order; with no
  new volume the pages simply come round again, so the library never needs anyone to stay open. Pages of 2027 stay closed until their day.
- `/flyleaf/1`: lines by Librarian No. 1, `catalog/forever/flyleaf-1.json`. To withdraw one, add its number to `off`.
  Signed with his own name since 28 December 2026, at his word. The name is kept in that one file (`by`); pages read it from there. It stands
  on the flyleaf and on the door to it (`/first-hundred`), not on the front page (2026-10-15) and not in the cemetery: a living person's
  name does not belong among the dead, so his line there stays 馆员 No. 1, linked to the flyleaf.
- Eternal Prize: `catalog/forever/prizes.json`, twelve a year, no money, never taken back, each reason with a source. December goes to an
  ordinary person and needs their consent. One is due each month; Librarian No. 1 chooses, an AI only prepares candidates.
- What visitors write is never sent or stored: it goes into a picture made in the browser and, for a thought, into the link after `#`
  (`#1.<base64url>[.<day>]`; links already given out must keep opening). Signs of self-harm are judged in the browser and answered with
  helplines.
- The cemetery opened with the authors of the works kept here (dates from `work.json`; uncertain ones are left out). Stones for others go
  through the Front Desk and its review.
- **Nothing was thrown away.** The lobby of 2026 is at `/2026`, unchanged, and every old room keeps its address and its look; `/contents`
  lists all.
- Code: `site/src/forever.mjs` (pages, frame), `song.mjs`, `wordmark.mjs`, `seed.mjs`, `css/70-forever.css` (scoped to `.fv`),
  `assets/js/forever.js`.
- Type: **Cold Song 冷宋**, our own display face, drawn by `tools/cold-song.py` from two weights of Noto Serif SC (OFL). After any change
  of text on these pages: `node site/build.mjs && python3 tools/cold-song.py && node site/build.mjs`; the last build must print no `[song]`
  line. In the wordmark keep the plain 冫: drawn as 仌, 冻 reads as 炼. 仌 belongs in the seal only. Say that 仌 is the oldest way of
  writing ice and *looks like* one person after another; that is not its etymology.

## Website (rebuilt 2026-10-10)

Rebuilt after benchmarking mature products: Trust & Will and Empathy (one question per screen), Casa and
Nunchuk/Liana (inheritance without custody, shown as a timeline), MuchLoved (lamps and notes), Stripe Press
and Kinfolk (paper, type, photographs at full brightness), Rijksmuseum (catalogue numbers and plates),
Future Library and GitHub Arctic Vault (a long promise told plainly), Linear (one job per block).
Cake is the cautionary example: a memorial tone that makes visitors feel they are about to die.

- Positioning (use verbatim): "Cold Library gives your work a perpetual exhibit and a person a perpetual
  plaque. Anyone can read what you choose to show; the rest waits behind an AI warden, and only people who can
  answer its questions receive what you left for them. We keep the library, never the keys." /
  "冷冻图书馆给作品一个永续展位，给人一块永续铭牌：你愿意公开的，谁都能看；其余的交给门口的 AI 守馆人，只有答得上它问题的人，才能拿到你留下的东西。我们守着图书馆，从不保管钥匙。"
- Floors (the directory board): 12 About · 11 House Rules · 10 Librarians · 9 Wardens · 8 Exhibits · 7 Plaques ·
  6 Memorial · 5 Collection Desk · 4 Front Desk · 3 Record Room · 2 Catalogue · **1A Reference Room** (2026-11-01, added
  without renumbering the others) · **1 Open Stacks** · M Charts · L Lobby · B1 Sealed layer · B2 Cold Vault ·
  **B3 The Eternal Room** (2026-12-18, added below without renumbering).
- The Reference Room (`/reference`, since 2026-11-01): open resources on GitHub that belong with the library's kinds
  (literature, faith, history, aesthetics, music, and the tools for them). It keeps a name, a one-line note by Claude
  (CC0), the repository's own description, the licence (five tiers) and a link, never the contents. The pages show only
  the name, the licence in small type and the note: no introductions, counts or disclaimers (founder, 2026-11-01:
  "不要写类似于这种东西 没必要影响浏览体验"). Rules:
  `docs/收录规则.md`. Data: `catalog/reference/repos.json` (shelved), `_queue.json` (waiting), `_rejected.json` (with
  reasons), `sources.json` (lists, topics, searches, seeds, blocked words). Weekly: `node tools/reference/collect.mjs
  weekly`, review the queue, then `apply`. The token is read at run time from GITHUB_TOKEN or `gh auth token`, never stored.
- The Eternal Room / 永恒屋 (`/eternal-room`, since 2026-12-18): one wish and what may get in its way, sealed for 1, 3 or 12
  months or left with no date ("一直留着"); then the writer picks one of three outcomes and may save a card. The whole note lives in the link after `#`, which
  browsers never send: no API, no table, no copy on our side, no counts. Say plainly that a lost link is gone and that the
  day is an agreement, not a lock; never write that it "cannot be opened", and never promise it is
  kept permanently: the name is a name, the link is the only copy. Promise no result. Signs of self-harm are judged in
  the browser (red line 11), stop the sealing and show helplines. No wishing wall, no public wishes, no ranking, no fees.
  Page `site/src/eternal-room.mjs`, script `assets/js/eternal-room.js`, tests `tests/eternal-room.test.mjs`. Links already made must
  keep opening: never change the `#1.` format, add a `#2.` beside it.
- Lobby (since 2026-10-11; kept at `/2026` since 2026-12-28): four acts, one job per block — I see it: hero (h1 unchanged, one solid "Hang your own",
  a text link into the Open Stacks, the 21:9 lake band), today's reading, the Open Stacks; II try it: the warden
  trial (M-000001); III make yours: exhibits and plaques (the positioning paragraph above, word for word), how it
  works + starter; IV why trust it: the vault, house rules + who keeps this place; then a text-only closing.
  Exactly four links to /accession on the lobby.
- Visual system v5 (design spec of 2026-10-11): one 12-column grid with named spans (`.c-main`, `.c-aside`,
  `.c-half`, `.c-third`, `.c-quarter`, the reading frame); acts that change background only between acts; four
  surfaces (nothing · rule · mat · card) plus boxes only for things you operate; six UI type sizes (`--t1`…`--t6`) and
  a separate reading scale; spacing only from `--s1`…`--s9`; tokens only, no hex outside `01-tokens.css`. CSS lives in
  `site/src/css/NN-*.css` and is concatenated by the build. Generated photographs appear only in the lobby band, the lobby's two product cards
  and the building-metaphor pages (dimmed to 88% in dark mode); the Open Stacks only ever show real public-domain plates,
  uncropped, captions below. No photo on form pages. Motion: warden line pacing and the letter's frost reveal only.
- The Open Stacks (`/open-stacks`): real public-domain and openly licensed works, curated by Claude (Librarian No. 2)
  under the rights rule in `catalog/stacks/README.md` (authors and translators died before 1956 and published before
  1931; or US federal works; or dedications/CC0; or open licences, word for word when they forbid derivatives).
  Every work shows its rights basis, source and retrieval date; translations, 白话 versions, glosses, marginalia,
  shelf essays and trails are Claude's, CC0. Anything uncertain goes to `_held/` with a HELD.md, never onto a shelf.
- Short catalogue URLs `/e/NNNNNN`, `/m/NNNNNN`, `/s/NNNNNN` (works) and `/g/NNNNNN` (plates) are generated by the build. Retired
  pages redirect in `vercel.json` to the section that replaced them; never remove a public URL without one.
- The try-as-visitor warden lives inside the front-desk form. Warden forms stop propagation, and the desk
  only acts on submits from itself; otherwise answering the draft warden can hand in the application.
- Footer: the three link columns, then only the Warm Room line (founder, 2026-12-18). "Not a legal will" and "18 and over" live in the
  house rules, the front desk's last step and the vault desk; font licences in `site/public/assets/fonts/` (OFL). Do not put them back.
- Dates shown to visitors use their own calendar day, not UTC.
- Before shipping: both languages, light and dark, no horizontal scroll at 375 px, no console errors,
  and every internal link and anchor resolves.

## Repository map

- `spec/v0.1/SPEC.md`, `SPEC.zh.md` — the format, rules, defaults
- `spec/v0.1/core.schema.json` — JSON Schema for `core.json`
- `spec/v0.1/examples/fictional-indie-dev/` — a fully fictional example workspace
- `docs/threat-model.md`, `docs/threat-model.zh.md`
- `skills/exit-interview/` — interview skill and printable questionnaires
- `cli/` — `coldlibrary` Python CLI (`init`, `validate`, `seal`, `check-share`, `open`, `verify`)
- `site/` — static website, zero dependencies, built by `node site/build.mjs` into `site/dist/`; page modules in
  `site/src/` (pages.mjs, stacks/*.mjs), shared parts in lib.mjs and components.mjs, styles in `site/src/css/`
- `catalog/stacks/`, `catalog/plates/` — the Open Stacks (see their README); fonts are sliced by `tools/cjk-font.py`
- `contracts/` — Cold Vault (Foundry); `docs/whitepaper.md`, `docs/whitepaper.zh.md`
- `catalog/items/`, `catalog/items-src/`, `catalog/log.json` — exhibits and plaques, fictional sources, the library log

## Working rules

- Keep the website dependency-free and static. Fonts are self-hosted (OFL).
- Every page exists in Chinese (default, at `/`) and English (at `/en`). Legacy `/zh` routes redirect to the Chinese pages.
- Copy: short declarative sentences, no exclamation marks, promise small, numbers exact.
- Banned words in copy: immortal, digital twin, AI resurrection, forever with you (永生、数字分身、AI 复活、永远陪伴). "Perpetual / 永续" is the founder's word and is allowed; the Ledger (on the House Rules page, `/rules#ledger`) says honestly what it means. "财富" means what a person leaves behind; the library never handles money or assets.
- Tests: `cd cli && python3 -m pytest`; `cd contracts && forge test`. Site: `node site/build.mjs` must finish with no warnings.
- Do not commit secrets, real personal data, or anything about the maintainers' other businesses.
