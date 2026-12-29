# Cores: what visitors put in (since 30 December 2026)

Founder, 30 December 2026: "我希望真的是有显化也有赛博墓地 类似于github这种上传".

One engine, two ends. A **wish** (愿) is something that has not happened yet; a **stone** (碑) is something that is over.
Each is a **core** (冰芯): a real git history, frozen one layer at a time. Old layers never change; a new one goes on top.

| GitHub | here | 中文 |
|---|---|---|
| repository | core | 一个愿、一座碑 |
| commit | layer | 一层 |
| star | lamp, one per device per day | 灯 |
| contribution graph | days somebody came | 有人来过的日子 |
| pull request | a layer offered by a visitor, taken or not by the owner | 添一层 |
| fork | carry it on: a new wish that starts from an unfinished stone or wish | 接着做 |
| clone | the whole core as a zip, or `git clone https://coldlibrary.com/c/<id>.git` | 整份带走 |
| release | it came true | 成真 |

No accounts. Making a core gives its owner one key, kept in the browser and in a link after `#`. The library stores only
the key's hash. Whoever holds the key may add layers, take or refuse offered layers, ask for the wall, mark the wish as come
true or laid down, and take the whole core away.

## Object

`GET /api/cores?id=k7m2q9x` → 200

```
{ id, kind: 'wish'|'stone', sort: 'person'|'animal'|'thing'|'net'|'work'|'time'|null,
  name, line, born, died, by, locale: 'zh'|'en',
  state: 'link'|'asked'|'open', adds: true, done: null|'true'|'rest', doneAt,
  from: { id, name, kind } | null, carried: [{ id, name }],
  created, head, count, bytes,
  layers: [ { n, sha, at, day, words, by, guest: false, readme: false,
              files: [ { name, blob, type, size, w, h, secs } ] } ],      // newest first
  lamps: { total, days: { '2026-12-30': 3 } } }
```

- `sort`: only for stones. person 人 · animal 动物 · thing 一样东西 · net 网上没了的 · work 没做完的 · time 一段日子. Wishes have null.
- `id`: 7 characters of `23456789abcdefghjkmnpqrstuvwxyz`, random.
- `born`, `died`, `day`: `YYYY`, `YYYY-MM` or `YYYY-MM-DD`, or null. `day` is the day a layer is about; `at` is when it was frozen (server time).
- `state`: `link` (only people with the link; noindex), `asked` (the owner asked for the wall, we have not read it yet), `open` (on the wall), and
  two that the public object never shows: `hidden` (we took it down, 404 to everyone but the key) and `gone` (the owner took it away, 410).
- 404 `{ message }` when there is none, 410 when it is gone. With the key in `x-key` a hidden core is still given to its owner (`state: 'hidden'`);
  until it has been read, only taking it away and `drop` work.
- `about: { name, line, born, died }` stands on layer 1 and on every `readme: true` layer: the inscription as it was then.
- `from` and `carried` name only what is on the wall, or the library's own: the address of any other core is its only lock.

`GET /api/cores?wall=wish|stone&sort=&page=` → `{ cores: [ { id, kind, sort, name, line, born, died, done, doneAt, created, count, lamps, cover } ], next }`, only `open`,
newest first, 24 a page. `cover` is `{ blob, type, w, h }` of the first picture or null. Words and picture are those a person here has read; what is changed later
shows after the next reading (`tools/cores.mjs`).

`GET /api/cores?lamps=<id>` → `{ total, days, carried: [ { id, name } ] }`, also for the library's own cores: their pages are plain files and read their lamps here.

`GET /api/cores?key-check=<id>` with header `x-key` → `{ mine: true|false, waiting: [ offered layers, each with the `id` that `take` wants ] }`.

`GET /api/blob?c=<id>&b=<blob>` → the bytes; `content-type` from our own sniffing, `x-content-type-options: nosniff`,
`content-security-policy: default-src 'none'; sandbox`, `cache-control: private, max-age=86400`, or for what is on the wall `public, max-age=86400, s-maxage=600`. Text is `text/plain; charset=utf-8`.
Only blobs that belong to a layer (or an offered layer, with the key) of a core that is not hidden or gone.

## Writing: `POST /api/cores`, JSON

Every write returns the whole object above (plus `key` on `new`), or `{ message }` with 400, 403, 404, 409, 413, 415, 422, 429, 503, 507.

- `{ op: 'new', kind, sort, name, line, born, died, by, locale, from, kin, first: { words, day } }` → `{ core, key }`. Layer 1 holds README.md (name, line, dates);
  `first`, when given, goes into layer 1 too. A file has to be sent to an id, so files go into the next layer.
- `{ op: 'layer', id, key, words, files: [ { blob, name, w, h, secs } ], day, by }`
- `{ op: 'line', id, key, name, line, born, died }` writes a new README as a new layer (`readme: true`). The old one stays below.
- `{ op: 'offer', id, words, files, day, by }` a visitor's layer; waits. → `{ ok: true }`
- `{ op: 'take', id, key, offer, yes: true|false }`
- `{ op: 'lamp', id, device }` → `{ ok, total, today }`. Also for the library's own cores (`api/_lib/core-ids.json`).
- `{ op: 'set', id, key, state: 'asked'|'link', adds: bool, done: 'true'|'rest'|null }` (any subset)
- `{ op: 'drop', id, key }` → `{ ok: true }`. Content and unshared blobs are deleted; the id answers 410 from then on.
- `{ op: 'report', id, why }` → `{ ok: true }`. Three different addresses hide a core until we have read it.

`POST /api/blob?c=<id>` with `x-key` (or without it for an offer), body = raw bytes → `{ blob, type, size, w, h }`. `blob` is git's blob id (sha1);
the content-type counts for nothing, `application/octet-stream` is the one every host hands over whole.

## Limits (api/_lib/config.js, all bounded)

name 60, line 140, by 24, words 4000 characters · 9 files a layer · 1.4 MB a file · text files 200 KB, valid UTF-8 without NUL ·
jpeg, png, webp, gif, audio (mp3, m4a/mp4 audio, webm, ogg, wav), text. Nothing else, never SVG, HTML, PDF or archives ·
25 MB a core · 6 new cores a day, 80 files a day and 20 layers in ten minutes per address · 5 offers per core per address per day, 30 waiting per core ·
300 MB for the whole library (`CL_CORES_MAX_BYTES`) and 120 MB of it in one day (`CL_CORES_DAY_BYTES`), more than one address can send: beyond either no new files, 507, words still welcome · offered and unattached files are swept after 14 days and 1 day ·
2,000 layers and 2.5 MB of words and lists a core (the host cuts an answer off at 4.5 MB) · pictures 4,096 a side · 30 lamps and 10 zips in ten minutes, 10 reports a day per address.

## Git

Layer n is a commit on `main`. Tree: flat, `README.md`, then for layer n `NNNN.md` (its words, with `day` and `by` on top when given) and `NNNN-1.jpg`, `NNNN-2.m4a` …
Author and committer: `<by or 无名 / Anonymous> <core@coldlibrary.com>`, time = `at`, zone `+0000`. Message: the first line of the words (or `+3 files`, or the name when a layer has neither), and a trailer
`Day: 1998-07-02` when there is one (git cannot carry a date before 1970). `sha` is the real commit id: change one letter below and every id above it changes.
`/c/<id>.git/HEAD`, `/info/refs`, `/objects/xx/yyyy` (zlib, built on request) serve git's plain HTTP protocol. `git clone` and `git fsck --strict` must pass.

## Rules

- Nothing is on a wall until a person here has read it. Before that a core is only for those who have the link, and `noindex`.
- A stone for a person needs "I am family or a friend, and they have died" (`kin: true` in `new`); never for the living.
- Pictures are made again in the browser (longest side 1600, no EXIF, no place) before they are sent.
- Signs of self-harm are judged in the browser and again here (422 with `care: true`); the page shows helplines, nothing is stored. On a stone people
  must be able to say how somebody went ("I lost him to suicide", "离开这个世界"), so there only the first person counts, or a sentence with nobody in it.
- Taken away means gone. What only has a link is never in a shared cache; of what is on the wall a page may stay there for a minute, the wall for
  five, a picture for ten.
- No addresses, no phone numbers, no comments, no ranking, no fees, no trackers. Lamps are counted, never named.
- Of a key only `sha256('core-key:' + id + ':' + key)` is kept, with no secret mixed in: it is 24 random bytes, and a core must still open for its
  owner after the database has moved or an environment value is lost.
- Tables: `cores`, `core_layers`, `core_blobs`, `core_offers`, `core_lamps`, `core_reports`.

## The library's own cores

`catalog/cores/<slug>.json`, so that neither wall is empty on the first day. Real history only, every date with a source.
Same object, with `{ zh, en }` wherever a visitor's core has a plain string; no `key`, no owner, no offers. A picture in a layer is
`{ "plate": "G-008001" }`, one the library already hangs, or `{ src, name, alt, credit }` with the file in `site/public/assets/cores/`; candidates are in `_pictures.md`. They are rendered at build time at `/c/<slug>`
and their commit ids are computed by the same code. Slugs are `[a-z0-9-]{3,32}` and never look like a random id.
The build writes `api/_lib/core-ids.json` (slug → kind and name; the API reads it for lamps and for `from`) and `api/_lib/core-shell.json` (the empty page `api/c.js` fills).
