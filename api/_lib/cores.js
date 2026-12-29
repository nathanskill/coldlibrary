// Cores (docs/cores.md): the engine. Pure: node built-ins only, no database, no request and no settings, so the server, the tests and
// the site build freeze ice with the same code. Where cores are kept is cores-store.js; who may do what is api/cores.js.
//
// `core` below is the object of docs/cores.md, a visitor's or one of the library's own ({ zh, en } where a visitor has a string). Its
// layers may come in either order. Layer 1 and every layer with readme: true carry one more field, `about`: { name, line, born, died },
// the inscription as it stood then; where it is missing, the core's own is taken.
//
//   houseLayers(core)                    the site build, for the library's own: { layers: [{ sha }], files: { '<slug>.git/HEAD': Buffer, … } }
//   gitLayers(core)                      [{ n, sha, tree, files, texts }], oldest first; `sha` is the real commit id
//   freeze(core, layer)                  the commit id `layer` gets on top of `core`
//   gitIndex(core), gitObject(…)         every git object by its id, and one of them as git keeps it (api/core-git.js)
//   zipEntries(core, read), zipper()     the whole core as a zip, piece by piece (api/core-zip.js)
//   publicCore(row, layers, more), wallWords(core), wallEntry(row, lamps)      what the API answers
//   sniff(bytes), harm(text), cleanLine, cleanBy, cleanWords, cleanDay, newId, newKey, blobId, refuse
import { createHash, randomBytes, randomInt } from 'node:crypto';
import * as zlib from 'node:zlib';

export const KINDS = ['wish', 'stone'];
export const SORTS = ['person', 'animal', 'thing', 'net', 'work', 'time'];
const LETTERS = '23456789abcdefghjkmnpqrstuvwxyz';
export const ID = /^[2-9a-hjkmnp-z]{7}$/;
export const KEY = /^[\w-]{32}$/;
export const BLOB = /^[0-9a-f]{40}$/;
export const newId = () => Array.from({ length: 7 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
export const newKey = () => randomBytes(24).toString('base64url');

/** An answer that is not a success. The handlers catch it and send it as it is. */
export const refuse = (status, message, more = {}) => Object.assign(new Error('refused'), { status, body: { message, ...more } });

/* ---------- what people write ---------- */
// Control characters, marks that turn the direction of the text around, byte order marks and broken halves of characters.
const JUNK = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ufeff\p{Surrogate}]/gu;
export const cleanLine = (s) => s.replace(JUNK, '').replace(/\s+/g, ' ').trim();
export const cleanBy = (s) => cleanLine(s.replace(/[<>]/g, '')); // git writes a name as: name <address>
// Paragraphs stay as they were typed, indents too; only empty lines at both ends go.
export const cleanWords = (s) => s.replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(JUNK, '').replace(/^(?:[^\S\n]*\n)+/, '').trimEnd();
export const length = (s) => [...s].length;

/** YYYY, YYYY-MM or YYYY-MM-DD; null when nothing was given, undefined when it is not a day. */
export function cleanDay(v) {
  if (v == null || v === '') return null;
  const m = typeof v === 'string' ? /^(\d{3,4})(?:-(\d\d)(?:-(\d\d))?)?$/.exec(v.trim()) : null;
  if (!m || +m[1] < 1 || (m[2] && (+m[2] < 1 || +m[2] > 12))) return undefined;
  // The calendar comes round every 400 years; Date reads years below 100 as 19xx.
  if (m[3] && (+m[3] < 1 || +m[3] > new Date(Date.UTC(2000 + (+m[1] % 400), +m[2], 0)).getUTCDate())) return undefined;
  return [m[1].padStart(4, '0'), m[2], m[3]].filter(Boolean).join('-');
}
/** Is day a later than day b? Compared as far as both say something. */
export const after = (a, b) => { const k = Math.min(a.length, b.length); return a.slice(0, k) > b.slice(0, k); };

// Signs of self-harm. The same two patterns and the same reading as the browser's (assets/js/forever.js, assets/js/eternal-room.js);
// tests/cores.test.mjs compares them letter by letter.
const HARM_ZH = /自[杀殺]|[轻輕]生|[寻尋]死|去死|求死|想死(?!你|妳|他|她|它|我了|[这這那]|[个個]?人)|不想(?:再)?活|活不下去|活[着著][没沒](?:意思|意[义義])|[结結]束(?:自己|生命|我的生命|[这這][条條]命)|了[结結断斷](?:自己|生命|此生)|自[残殘]|自[伤傷]|[伤傷]害自己|割腕|跳[楼樓]|上吊|[烧燒]炭|死了算了|一死了之|[离離][开開][这這][个個]?(?:世界|人世)|[从從]世界上消失/;
const HARM_EN = /\bsuicid|\bkill(?:ing)? my ?self\b|\bkms\b|\bend(?:ing)? (?:my (?:own )?life|it all)\b|\btak(?:e|ing) my (?:own )?life\b|\b(?:want|wish|ready|going) to die\b|\bwanna die\b|\bwish i (?:was|were) dead\b|\bbetter off dead\b|\b(?:do not|don t|not) (?:want|wanna) (?:to )?(?:live(?= any| like this| $|$)|be alive|exist|wake up)\b|\bself ?harm|\b(?:hurt|hurting|cut|cutting|harm|harming|hang|hanging) my ?self\b|\bno reason to live\b|\boverdos/;
// On a stone people write how somebody went, and "离开这个世界" or "I lost him to suicide" is how it is said. There only the first person counts,
// or a sentence with nobody in it.
const OWN_ZH = /(?:^|[。！？!?…，,、；;：:\n]|我)[^。！？!?…，,、；;：:\n他她它牠你妳爸妈媽爷爺奶公婆哥姐弟妹叔姨舅伯姑儿兒女孩朋友家人]{0,6}?(?:想死(?!你|妳|他|她|它|我了|[这這那]|[个個]?人)|不想(?:再)?活|活不下去|活[着著][没沒](?:意思|意[义義])|(?:想|要|打算|[准準][备備])(?:去死|去?自[杀殺]|[轻輕]生|[寻尋]死|跳[楼樓]|上吊|割腕|[烧燒]炭|[结結]束(?:自己|生命|我的生命|[这這][条條]命)|了[结結断斷](?:自己|生命|此生))|死了算了|一死了之)/;
const OWN_EN = /\bkill(?:ing)? my ?self\b|\bkms\b|\bend(?:ing)? my (?:own )?life\b|\btak(?:e|ing) my (?:own )?life\b|\bwanna die\b|\bi (?:am |m |have |ve |been |just |really |only |still |do |also |so |feel |feeling |always )*(?:(?:want|wish|ready|going) to die|(?:want|wanna|going|ready|about) (?:to )?end it all|suicidal|think about suicide|better off dead|d be better off dead|would be better off dead|(?:do not|don t|not) (?:want|wanna) (?:to )?(?:live(?= any| like this| $|$)|be alive|exist|wake up))\b|\bthinking (?:about|of) suicide\b|\bwish i (?:was|were) dead\b|\b(?:hurt|hurting|cut|cutting|harm|harming|hang|hanging) my ?self\b|\bno reason to live\b/;
export function harm(s, stone = false) {
  const en = ' ' + s.toLowerCase().replace(/[^a-z]+/g, ' ') + ' ';
  return stone ? OWN_ZH.test(s.replace(/[^\S\n]/g, '')) || OWN_EN.test(en) : HARM_ZH.test(s.replace(/[\s\p{P}\p{S}]/gu, '')) || HARM_EN.test(en);
}

/* ---------- what the bytes are, whatever they are called ---------- */
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'text/plain': 'txt' };
const SIDE = 4096; // a small file can unfold into a picture that stops a phone
const no = (why) => ({ refuse: why });
const is = (b, s, i = 0) => b.length >= i + s.length && b.toString('latin1', i, i + s.length) === s;

/** The type by its own marks → { type, w, h }, or { refuse: 'type' | 'place' | 'video' | 'markup' | 'encoding' | 'broken' | 'wide' }. */
export function sniff(b) {
  const x = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? jpeg(b)
    : is(b, '\x89PNG\r\n\x1a\n') ? (is(b, 'IHDR', 12) && b.length > 32 ? { type: 'image/png', w: b.readUInt32BE(16), h: b.readUInt32BE(20) } : no('broken'))
    : is(b, 'GIF87a') || is(b, 'GIF89a') ? (b.length > 12 ? { type: 'image/gif', w: b.readUInt16LE(6), h: b.readUInt16LE(8) } : no('broken'))
    : is(b, 'RIFF') && is(b, 'WEBP', 8) ? webp(b)
    : is(b, 'RIFF') && is(b, 'WAVE', 8) ? (b.subarray(12, 8192).includes('fmt ') ? { type: 'audio/wav' } : no('broken'))
    : is(b, 'OggS') ? ogg(b) : is(b, '\x1aE\xdf\xa3') ? webm(b) : is(b, 'ftyp', 4) ? mp4(b)
    : is(b, '\xff\xfe') || is(b, '\xfe\xff') ? no('encoding') // UTF-16
    : is(b, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) ? mp3(b) : text(b);
  if (x.refuse || x.type === 'text/plain') return x;
  if (placed(b)) return no('place');
  if (/^image/.test(x.type)) { if (!x.w || !x.h) return no('broken'); if (Math.max(x.w, x.h) > SIDE) return no('wide'); }
  return x;
}

function jpeg(b) {
  for (let i = 2; i + 9 < b.length;) {
    const m = b[i + 1];
    if (b[i] !== 0xff) return no('broken');
    if (m === 0xff) { i++; continue; }                                        // padding
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }          // marks without a length
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { type: 'image/jpeg', w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
    if (m === 0xd9 || m === 0xda) break;                                       // the end, or the scan before any size
    i += 2 + Math.max(2, b.readUInt16BE(i + 2));
  }
  return no('broken');
}
function webp(b) {
  if (b.length < 31) return no('broken');
  if (is(b, 'VP8X', 12)) return { type: 'image/webp', w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (is(b, 'VP8L', 12) && b[20] === 0x2f) { const v = b.readUInt32LE(21); return { type: 'image/webp', w: 1 + (v & 0x3fff), h: 1 + ((v >>> 14) & 0x3fff) }; }
  if (is(b, 'VP8 ', 12) && is(b, '\x9d\x01\x2a', 23)) return { type: 'image/webp', w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  return no('broken');
}

// A place in a picture or a recording: GPS in its Exif block (tag 0x8825), or the same written out in XMP. Phones may put a second
// picture behind the first, with an Exif block of its own, so all of them are looked at; no honest file has more than a few.
function placed(b) {
  if (b.includes('GPSLatitude') || b.includes('GPSLongitude')) return true;
  let blocks = 0;
  for (const [mark, skip] of [['Exif\0\0', 6], ['eXIf', 4], ['EXIF', 8]]) { // JPEG and WebP, PNG, WebP
    for (let i = b.indexOf(mark, 0, 'latin1'); i >= 0; i = b.indexOf(mark, i + 4, 'latin1')) {
      const t = b.subarray(i + skip);
      if (!is(t, 'II*\0') && !is(t, 'MM\0*')) continue;
      if (++blocks > 8 || gps(t)) return true;
    }
  }
  return false;
}
function gps(t) {
  const le = t[0] === 0x49, u16 = (o) => (o + 2 > t.length ? 0 : le ? t.readUInt16LE(o) : t.readUInt16BE(o)), u32 = (o) => (o + 4 > t.length ? 0 : le ? t.readUInt32LE(o) : t.readUInt32BE(o));
  for (let ifd = u32(4), k = 0; ifd && k < 4; k++) {
    const n = u16(ifd);
    for (let j = 0; j < n; j++) if (u16(ifd + 2 + 12 * j) === 0x8825) return true;
    ifd = u32(ifd + 2 + 12 * n);
  }
  return false;
}

// MP4: the tracks are named in moov/trak/mdia/hdlr, 'soun' for sound. Recorders write it in pieces, phones whole; both name them there.
function mp4(b) {
  const tracks = []; let place = false;
  const walk = (from, to, path) => {
    for (let i = from; i + 8 <= to;) {
      let size = b.readUInt32BE(i), head = 8;
      if (size === 1 && i + 16 <= to) { size = Number(b.readBigUInt64BE(i + 8)); head = 16; } else if (size === 0) size = to - i;
      if (size < head) return;
      const end = Math.min(to, i + size);
      if (is(b, 'moov', i + 4) && /\xa9xyz|loci|location\.ISO6709|[+-]\d\d\.\d+[+-]\d{2,3}\.\d+/.test(b.toString('latin1', i, end))) place = true; // where a phone writes the place: +37.81+144.96/
      if (is(b, path[0], i + 4)) { if (path.length > 1) walk(i + head, end, path.slice(1)); else tracks.push(b.toString('latin1', i + head + 8, i + head + 12)); }
      i += size;
    }
  };
  walk(0, b.length, ['moov', 'trak', 'mdia', 'hdlr']);
  return tracks.includes('vide') ? no('video') : !tracks.includes('soun') ? no('type') : place ? no('place') : { type: 'audio/mp4' };
}
// WebM: the tracks are named before the first cluster.
function webm(b) {
  const end = b.indexOf('\x1f\x43\xb6\x75', 0, 'latin1'), head = b.toString('latin1', 0, end < 0 ? Math.min(b.length, 65536) : end);
  return !/webm|matroska/.test(head) ? no('type') : /V_(?:VP|AV1|MPEG|THEORA|MS|UNCOMPRESSED)/.test(head) ? no('video') : /A_(?:OPUS|VORBIS|PCM|FLAC|AAC)/.test(head) ? { type: 'audio/webm' } : no('type');
}
// Ogg: every stream in the file opens with a page of its own, and all of those come first.
function ogg(b) {
  let sound = false;
  for (let i = 0; is(b, 'OggS', i) && i + 27 < b.length && b[i + 5] & 2;) {
    let size = 0; for (let k = 0; k < b[i + 26]; k++) size += b[i + 27 + k] || 0;
    const p = i + 27 + b[i + 26];
    if (is(b, 'OpusHead', p) || is(b, '\x01vorbis', p) || is(b, '\x7fFLAC', p) || is(b, 'Speex   ', p)) sound = true;
    else if (!is(b, 'fishead\0', p)) return no(is(b, '\x80theora', p) ? 'video' : 'type');
    i = p + size;
  }
  return sound ? { type: 'audio/ogg' } : no('type');
}
// MP3: after the ID3 tag, if there is one, two frames in a row have to add up.
const RATES = [[32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]];
function frame(b, i) { // length of the frame at i, 0 when there is none
  if (i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xe6) !== 0xe2) return 0;
  const v = (b[i + 1] >> 3) & 3, r = b[i + 2] >> 4, f = (b[i + 2] >> 2) & 3;
  if (v === 1 || r === 0 || r === 15 || f === 3) return 0;
  const hz = [44100, 48000, 32000][f] / (v === 3 ? 1 : v === 2 ? 2 : 4);
  return Math.floor((v === 3 ? 144 : 72) * RATES[v === 3 ? 0 : 1][r - 1] * 1000 / hz) + ((b[i + 2] >> 1) & 1);
}
function mp3(b) {
  const tag = is(b, 'ID3') && b.length > 10 ? 10 + (((b[6] & 127) << 21) | ((b[7] & 127) << 14) | ((b[8] & 127) << 7) | (b[9] & 127)) + (b[5] & 16 ? 10 : 0) : 0;
  for (let i = tag; i < Math.min(b.length, tag + 4096); i++) { const n = frame(b, i); if (n && frame(b, i + n)) return { type: 'audio/mpeg' }; }
  return no('type');
}
// Plain text: UTF-8 without NUL. Anything that opens like a web page, a drawing or a printed page is that, not text.
function text(b) {
  if (!b.length || b.includes(0)) return no('type');
  let s;
  try { s = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return no('encoding'); }
  if (/^\s*<[a-z!?/]/i.test(s)) return no('markup');
  return !s.trim() || /^\s*(?:%PDF-|%!PS|\{\\rtf)/.test(s) ? no('type') : { type: 'text/plain' };
}

/* ---------- git ---------- */
// A string, or one in each language: then both, Chinese first, with `gap` between them.
const both = (v, gap) => (v == null ? '' : typeof v === 'string' ? v : [...new Set([v.zh, v.en].filter(Boolean))].join(gap));
const firstLine = (s) => String(s || '').split('\n').map((x) => x.trim()).find(Boolean) || '';
const inOrder = (core) => core.layers.slice().sort((a, b) => a.n - b.n);
const pad = (n) => String(n).padStart(4, '0');
const gitName = (l, f, i) => `${pad(l.n)}-${i + 1}.${EXT[f.type] || 'bin'}`;
const head = (type, body) => Buffer.from(`${type} ${body.length}\0`);
const objectId = (type, body) => createHash('sha1').update(head(type, body)).update(body).digest('hex');
/** git's own id for a file with these bytes */
export const blobId = (bytes) => objectId('blob', bytes);

const dateText = (d, circa) => (d ? (circa ? 'c. ' : '') + String(d).replace(/^-0*(\d+)$/, '$1 BCE') : '');
function readme(core, l) {
  const a = l.about || core, c = (!l.about && core.circa) || {}, dates = a.born || a.died ? `${dateText(a.born, c.born)} – ${dateText(a.died, c.died)}`.trim() : '';
  return [`# ${both(a.name, ' / ')}`, both(a.line, '\n\n'), dates].filter(Boolean).join('\n\n') + '\n';
}
function sheet(l) {
  const top = [l.day && `Day: ${l.day}`, l.by && `By: ${both(l.by, ' / ')}`].filter(Boolean).join('\n');
  const from = (l.sources || []).map((s) => '- ' + [both(s.title, ' / '), s.url].filter(Boolean).join(' ')).join('\n');
  return [top, both(l.words, '\n\n'), from && 'Sources:\n' + from].filter(Boolean).join('\n\n') + '\n';
}
// The texts a layer brings: the inscription with layer 1 and with every change of it, and its own words.
const texts = (core, l) => [...(l.n === 1 || l.readme ? [['README.md', readme(core, l)]] : []), ...(both(l.words, '') ? [[pad(l.n) + '.md', sheet(l)]] : [])].map(([path, s]) => [path, Buffer.from(s)]);

const entry = (path, id) => Buffer.concat([Buffer.from(`100644 ${path}\0`), Buffer.from(id, 'hex')]);
// The folder as it grows. A layer only adds names that sort after all earlier ones, and README.md sorts after every number.
function ground(core) {
  let past = Buffer.alloc(0), top = Buffer.alloc(0);
  return {
    lay(l) {
      const own = { texts: texts(core, l).map(([path, bytes]) => [path, blobId(bytes)]), files: (l.files || []).map((f, i) => [gitName(l, f, i), f.blob]) };
      const said = own.texts.find(([path]) => path === 'README.md'); if (said) top = entry(said[0], said[1]);
      past = Buffer.concat([past, ...[...own.texts.filter((t) => t !== said), ...own.files].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([path, id]) => entry(path, id))]);
      return own;
    },
    tree: () => Buffer.concat([past, top]),
  };
}

const NOBODY = { zh: '无名', en: 'Anonymous' };
const author = (core, l) => both(l.by || (!l.guest && core.by) || core.author || NOBODY[core.locale] || NOBODY, ' / ').replace(/[<>\n\0]/g, '').trim() || NOBODY.en;
// The first line of the words, or how many files; the name when a layer has neither.
function subject(core, l) {
  const w = l.words && typeof l.words === 'object' ? both({ zh: firstLine(l.words.zh), en: firstLine(l.words.en) }, ' / ') : firstLine(l.words), n = (l.files || []).length;
  return w || (n ? `+${n} file${n > 1 ? 's' : ''}` : both((l.about || core).name, ' / '));
}
function commit(core, l, tree, parent) {
  const at = Math.floor(Date.parse(l.at) / 1000), who = `${author(core, l)} <core@coldlibrary.com> ${at} +0000`;
  if (!Number.isFinite(at)) throw new Error(`layer ${l.n} of ${core.id}: "at" is not a time`);
  return Buffer.from([`tree ${tree}`, ...(parent ? [`parent ${parent}`] : []), `author ${who}`, `committer ${who}`, '', subject(core, l), ...(l.day ? ['', `Day: ${l.day}`] : [])].join('\n') + '\n');
}

/** Every layer with its real commit id, oldest first. `texts` and `files` are [path, blob id]. */
export function gitLayers(core) {
  const g = ground(core); let parent = null;
  return inOrder(core).map((l) => {
    const own = g.lay(l), tree = objectId('tree', g.tree()), sha = objectId('commit', commit(core, l, tree, parent));
    parent = sha;
    return { n: l.n, sha, tree, ...own };
  });
}
/** The commit id a new layer gets on top of core.head. */
export function freeze(core, layer) {
  const g = ground(core);
  for (const l of [...inOrder(core), layer]) g.lay(l);
  return objectId('commit', commit(core, layer, objectId('tree', g.tree()), core.layers.length ? core.head : null));
}
/** Every git object of a core by its id. */
export function gitIndex(core) {
  const list = gitLayers(core), ids = new Map();
  for (const l of list) for (const [, id] of l.files) ids.set(id, { type: 'blob', file: true });
  for (const l of list) {
    for (const [path, id] of l.texts) ids.set(id, { type: 'blob', n: l.n, path });
    ids.set(l.tree, { type: 'tree', n: l.n }); ids.set(l.sha, { type: 'commit', n: l.n });
  }
  return { list, ids, head: list[list.length - 1].sha };
}
/** One object as git keeps it on disk (zlib). A picture, a sound or a text file needs its `bytes`; everything else is made again. */
export function gitObject(core, index, id, bytes) {
  const x = index.ids.get(id);
  if (!x || (x.file && !bytes)) return null;
  let body = bytes;
  if (!x.file) {
    const layers = inOrder(core), k = layers.findIndex((l) => l.n === x.n);
    if (x.type === 'commit') body = commit(core, layers[k], index.list[k].tree, k ? index.list[k - 1].sha : null);
    else if (x.type === 'tree') { const g = ground(core); layers.slice(0, k + 1).forEach((l) => g.lay(l)); body = g.tree(); }
    else body = texts(core, layers[k]).find(([path]) => path === x.path)[1];
  }
  return zlib.deflateSync(Buffer.concat([head(x.type, body), body]));
}
export const gitHead = 'ref: refs/heads/main\n';
export const gitRefs = (sha) => `${sha}\trefs/heads/main\n`;

/* ---------- the whole core as a zip ---------- */
// After site/src/seed.mjs, a piece at a time: add() gives the next bytes of the file, end() the last ones.
const TABLE = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
/** @type {(b: Buffer) => number} */
const crc32 = zlib.crc32 || ((b) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; });
export function zipper() {
  const dir = []; let at = 0, count = 0;
  return {
    add(name, bytes, when) {
      const n = Buffer.from(name), t = new Date(when), pressed = /\.(?:md|txt|html|wav)$/.test(name), z = pressed ? zlib.deflateRawSync(bytes, { level: 9 }) : bytes, crc = crc32(bytes) >>> 0;
      const h = Buffer.alloc(30), c = Buffer.alloc(46);
      h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(pressed ? 8 : 0, 8);
      h.writeUInt16LE((t.getUTCHours() << 11) | (t.getUTCMinutes() << 5) | (t.getUTCSeconds() >> 1), 10); h.writeUInt16LE((Math.max(0, t.getUTCFullYear() - 1980) << 9) | ((t.getUTCMonth() + 1) << 5) | t.getUTCDate(), 12);
      h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(bytes.length, 22); h.writeUInt16LE(n.length, 26);
      c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 28); c.writeUInt32LE(at, 42);
      dir.push(c, n); at += 30 + n.length + z.length; count++;
      return Buffer.concat([h, n, z]);
    },
    end() {
      const d = Buffer.concat(dir), e = Buffer.alloc(22);
      e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(count, 8); e.writeUInt16LE(count, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16);
      return Buffer.concat([d, e]);
    },
  };
}

/** What the zip holds: README.md and every file under its git name, history.txt and open-me.html. `read(blob id)` gives a file and may be async. */
export function zipEntries(core, read) {
  const layers = inOrder(core), last = layers[layers.length - 1].at, out = new Map();
  for (const l of layers) {
    for (const [path, bytes] of texts(core, l)) out.set(path, [l.at, () => bytes]); // a later README.md takes the place of the earlier one
    (l.files || []).forEach((f, i) => out.set(gitName(l, f, i), [l.at, () => read(f.blob)]));
  }
  out.set('history.txt', [last, () => Buffer.from('\ufeff' + layers.map((l) => [pad(l.n), l.sha, l.day || '-', l.at, both(l.by, ' / ') || '-', cut(subject(core, l), 60)].join('\t')).join('\n') + '\n')]);
  out.set('open-me.html', [last, () => Buffer.from(openMe(core))]);
  return [...out].map(([name, [at, bytes]]) => ({ name: `cold-library-${core.id}/${name}`, at, bytes }));
}
const cut = (s, n) => { const c = [...s]; return c.length > n ? c.slice(0, n).join('') + '…' : s; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// One page that shows the core without the library: no scripts, nothing fetched, pictures from the same folder. In the core's own
// language; the library's own cores are in both.
function openMe(core) {
  const T = (en, zh) => (core.locale === 'en' ? en : core.locale ? zh : `${zh} · ${en}`), url = `https://coldlibrary.com/c/${core.id}`, layers = inOrder(core).reverse(), n = layers.length;
  const words = (s) => (s ? `<p class="w">${esc(s)}</p>` : ''), span = (a, c = {}) => (a.born || a.died ? `<p class="s">${esc(`${dateText(a.born, c.born)} – ${dateText(a.died, c.died)}`.trim())}</p>` : '');
  const now = JSON.stringify([core.name, core.line, core.born, core.died]);
  const file = (l) => (f, i) => {
    const src = gitName(l, f, i), name = esc(f.name || src);
    return /^image/.test(f.type) ? `<p><img src="${src}" alt="${name}"${f.w ? ` width="${f.w}" height="${f.h}"` : ''}></p>` : /^audio/.test(f.type) ? `<p><audio controls src="${src}"></audio></p>` : `<p><a href="${src}">${name}</a></p>`;
  };
  const layer = (l) => {
    const a = l.about && JSON.stringify([l.about.name, l.about.line, l.about.born, l.about.died]) !== now ? l.about : null; // an inscription that has been changed since
    return `<section><h2>${T('Layer ' + l.n, `第 ${l.n} 层`)}${l.day ? ' · ' + esc(l.day) : ''}${l.by ? ' · ' + esc(both(l.by, ' / ')) : ''}</h2>
${a ? `<p class="s">${T('The words at the top were:', '当时上面写的是：')}</p>${words(both(a.name, ' / '))}${words(both(a.line, '\n\n'))}${span(a)}` : l.readme && l.n > 1 ? `<p class="s">${T('The words at the top were changed.', '改了上面的字。')}</p>` : ''}${words(both(l.words, '\n\n'))}${(l.files || []).map(file(l)).join('\n')}${(l.sources || []).length ? `<ul>${l.sources.map((s) => `<li><a href="${esc(s.url)}">${esc(both(s.title, ' / ') || s.url)}</a></li>`).join('')}</ul>` : ''}
<p class="s">${T(`frozen ${l.at.slice(0, 10)}`, `${l.at.slice(0, 10)} 冻上`)} · <code>${l.sha}</code></p></section>`;
  };
  return `<!doctype html>
<html lang="${core.locale === 'en' ? 'en' : 'zh-CN'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(both(core.name, ' / '))}</title>
<style>
body{max-width:40rem;margin:0 auto;padding:3rem 1.25rem 5rem;background:#f4f6f4;color:#13222b;font:1.05rem/1.9 ${core.locale === 'en' ? 'Georgia,' : ''}"Songti SC","Noto Serif CJK SC","Source Han Serif SC",SimSun,serif}
h1{margin:0;font-size:2rem;line-height:1.35;overflow-wrap:anywhere}h2{margin:0 0 .75rem;font-size:1rem;font-weight:400;color:#55666e}
section,footer{border-top:1px solid #c9d3d6;margin-top:1.75rem;padding-top:1.5rem}p{margin:0 0 1rem;overflow-wrap:anywhere}.w{white-space:pre-wrap}
.s,footer,li{color:#55666e;font-size:.9rem}code{font-size:.8rem;overflow-wrap:anywhere}img{display:block;max-width:100%;height:auto}audio{width:100%}a{color:#1f6079}
</style>
</head>
<body>
<header><h1>${esc(both(core.name, ' / '))}</h1>${span(core, core.circa || {})}${words(both(core.line, '\n\n'))}</header>
<main>
${layers.map(layer).join('\n')}
</main>
<footer><p>${T(`A copy taken from Cold Library: ${n} layer${n > 1 ? 's' : ''}, the top one frozen on ${layers[0].at.slice(0, 10)}. The page it came from: ${url}`, `从冷冻图书馆带走的一份，一共 ${n} 层，最上面一层是 ${layers[0].at.slice(0, 10)} 冻上的。原来的地方：${url}`)}</p>
<p>${T(`history.txt lists every layer. To check them one by one: git clone ${url}.git`, `每一层的编号在 history.txt 里。想逐层核对：git clone ${url}.git`)}</p></footer>
</body>
</html>
`;
}

/* ---------- the library's own cores ---------- */
/** For site/src/cores.mjs. `core` as in docs/cores.md with { zh, en } texts; a layer's files, if any, bring their `bytes`.
 *  `files` is what a static host needs under /c/: a bare repository at <slug>.git/ and the zip at <slug>.zip.
 *  @returns {{ layers: { sha: string }[], files: Record<string, Buffer> }} */
export function houseLayers(core) {
  const bytes = new Map(), files = /** @type {Record<string, Buffer>} */ ({}), dir = `${core.id}.git/`;
  const layers = core.layers.map((l) => ({ ...l, files: (l.files || []).map((f) => {
    if (!Buffer.isBuffer(f.bytes)) throw new Error(`${core.id}, layer ${l.n}: ${f.name || f.src || 'a file'} came without its bytes`);
    const blob = blobId(f.bytes); bytes.set(blob, f.bytes);
    return { ...f, blob, size: f.bytes.length };
  }) }));
  const own = { ...core, author: 'Cold Library', layers }, index = gitIndex(own), shas = new Map(index.list.map((l) => [l.n, l.sha]));
  files[dir + 'HEAD'] = Buffer.from(gitHead);
  files[dir + 'info/refs'] = Buffer.from(gitRefs(index.head));
  for (const id of index.ids.keys()) files[`${dir}objects/${id.slice(0, 2)}/${id.slice(2)}`] = gitObject(own, index, id, bytes.get(id));
  const z = zipper(), parts = zipEntries({ ...own, layers: layers.map((l) => ({ ...l, sha: shas.get(l.n) })) }, (blob) => bytes.get(blob)).map((e) => z.add(e.name, e.bytes(), e.at));
  files[`${core.id}.zip`] = Buffer.concat([...parts, z.end()]);
  return { layers: core.layers.map((l) => ({ sha: shas.get(l.n) })), files };
}

/* ---------- what the API answers ---------- */
/** The object of docs/cores.md. `row` and `layers` come from cores-store.js. */
export function publicCore(row, layers, { lamps = { total: 0, days: {} }, from = null, carried = [] } = {}) {
  const files = new Map(); let words = 0;
  for (const l of layers) { words += Buffer.byteLength(l.words); for (const f of l.files) files.set(f.blob, f.size); }
  return {
    id: row.id, kind: row.kind, sort: row.sort, name: row.name, line: row.line, born: row.born, died: row.died, by: row.by, locale: row.locale,
    state: row.state, adds: row.adds, done: row.done, doneAt: row.doneAt, from, carried, created: row.created, head: row.head, count: row.count,
    bytes: [...files.values()].reduce((a, b) => a + b, words),
    layers: layers.slice().sort((a, b) => b.n - a.n).map(({ n, sha, at, day, words: w, by, guest, readme: r, files: f, about }) => ({ n, sha, at, day, words: w, by, guest, readme: r, files: f, ...(about ? { about } : {}) })),
    lamps,
  };
}
/** What a wall shows of a core: the words and the picture a person here has read, not what was written since. */
export function wallWords(core) {
  const pic = inOrder(core).flatMap((l) => l.files).find((f) => /^image/.test(f.type));
  return { name: core.name, line: core.line, born: core.born, died: core.died, cover: pic ? { blob: pic.blob, type: pic.type, w: pic.w, h: pic.h } : null };
}
export const wallEntry = (row, lamps) => ({ id: row.id, kind: row.kind, sort: row.sort, name: row.wall.name, line: row.wall.line, born: row.wall.born, died: row.wall.died, done: row.done, doneAt: row.doneAt, created: row.created, count: row.count, lamps, cover: row.wall.cover });
