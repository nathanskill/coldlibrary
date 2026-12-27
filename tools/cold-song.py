#!/usr/bin/env python3
"""Cold Song 冷宋: the library's own display face for Chinese headings (2026-12-28).

It is drawn from two weights of Noto Serif SC (SIL OFL 1.1), 400 and 600. The two share their construction, so every
point can be carried on past 600: upright strokes further (KX), level strokes back towards a hairline (KY). The result
is heavier than 600 where a chisel presses and thinner where it glides. Where the two weights differ in construction,
contours are aligned node by node first (align()). Text sizes use the 400 weight as it is, under the name Cold Song Text.

  node site/build.mjs           1. writes site/song-manifest.json: per page, the characters set in each face
  python3 tools/cold-song.py    2. cuts site/public/assets/fonts/song/ from it
  node site/build.mjs           3. links the new files; prints no "[song]" warning when every character is covered

Sources: .cache/fonts/NotoSerifSC-{Regular,SemiBold}.otf, the same files tools/cjk-font.py fetches and checks.
Requires python3 with fontTools and brotli. Nothing here is hinted; advance widths and vertical metrics are unchanged.
"""
import hashlib, json, os, re, sys
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / '.cache/fonts'
OUT = ROOT / 'site/public/assets/fonts/song'
KX, KY = 2.0, -0.6
COPYRIGHT = ("Copyright 2017-2022 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'. "
             "Cold Song is a modified version, drawn by Cold Library in 2026 from Noto Serif SC.")
LICENSE = 'This Font Software is licensed under the SIL Open Font License, Version 1.1. https://openfontlicense.org'

R = TTFont(SRC / 'NotoSerifSC-Regular.otf')
B = TTFont(SRC / 'NotoSerifSC-SemiBold.otf')
GR, GB, CR, CB = R.getGlyphSet(), B.getGlyphSet(), R.getBestCmap(), B.getBestCmap()


def record(gs, name):
    p = RecordingPen()
    gs[name].draw(p)
    return p.value


def contours(ops):
    """[[(p0, c1, c2, p3, is_line), …], …]: every contour as closed cubic segments."""
    out, cur, start, at = [], [], None, None
    third = lambda a, b, k: (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
    line = lambda a, b: (a, third(a, b, 1 / 3), third(a, b, 2 / 3), b, True)
    for op, v in ops:
        if op == 'moveTo':
            start = at = v[0]
            cur = []
        elif op == 'lineTo':
            if v[0] != at:
                cur.append(line(at, v[0]))
            at = v[0]
        elif op == 'curveTo':
            cur.append((at, v[0], v[1], v[2], False))
            at = v[2]
        elif op in ('closePath', 'endPath'):
            if at != start:
                cur.append(line(at, start))
            if cur:
                out.append(cur)
    return out


def bez(s, u):
    w = 1 - u
    return tuple(w * w * w * s[0][k] + 3 * w * w * u * s[1][k] + 3 * w * u * u * s[2][k] + u * u * u * s[3][k] for k in (0, 1))


def split(s, u):
    m = lambda a, b: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
    a, b, c = m(s[0], s[1]), m(s[1], s[2]), m(s[2], s[3])
    d, e = m(a, b), m(b, c)
    f = m(d, e)
    return (s[0], a, d, f, s[4]), (f, e, c, s[3], s[4])


def near(s, p):
    """The parameter on segment s closest to p, and the distance there."""
    best = min(((bez(s, i / 24)[0] - p[0]) ** 2 + (bez(s, i / 24)[1] - p[1]) ** 2, i / 24) for i in range(1, 24))
    return best[1], best[0] ** .5


def align(a, b):
    """Two contours with different node counts → the same number of segments, by dynamic programming over their nodes."""
    dist = lambda p, q: ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** .5
    # start both at the pair of nodes that agree best
    best = None
    for i in range(len(a)):
        for j in range(len(b)):
            d = dist(a[i][0], b[j][0])
            if best is None or d < best[0]:
                best = (d, i, j)
    a = a[best[1]:] + a[:best[1]]
    b = b[best[2]:] + b[:best[2]]
    n, m = len(a), len(b)
    INF = 1e18
    cost = [[INF] * (m + 1) for _ in range(n + 1)]
    back = [[None] * (m + 1) for _ in range(n + 1)]
    cost[0][0] = 0
    # state (i, j): the first i segments of a are paired with the first j of b
    for i in range(n + 1):
        for j in range(m + 1):
            c = cost[i][j]
            if c >= INF:
                continue
            for di in (1, 2, 3):
                for dj in (1, 2, 3):
                    if (di > 1 and dj > 1) or i + di > n or j + dj > m:
                        continue
                    e = dist(a[i + di - 1][3], b[j + dj - 1][3])
                    for x in range(di - 1):
                        e += near(b[j], a[i + x][3])[1] + 6
                    for x in range(dj - 1):
                        e += near(a[i], b[j + x][3])[1] + 6
                    if c + e < cost[i + di][j + dj]:
                        cost[i + di][j + dj] = c + e
                        back[i + di][j + dj] = (di, dj)
    if cost[n][m] >= INF or cost[n][m] / max(n, m) > 60:
        return None
    steps, i, j = [], n, m
    while i or j:
        di, dj = back[i][j]
        i, j = i - di, j - dj
        steps.append((i, j, di, dj))

    def cut(seg, nodes):
        out = []
        for p in nodes:
            u, _ = near(seg, p)
            left, seg = split(seg, u)
            out.append(left)
        return out + [seg]
    ra, rb = [], []
    for i, j, di, dj in reversed(steps):
        sa, sb = a[i:i + di], b[j:j + dj]
        if di > 1:
            sb = cut(sb[0], [s[3] for s in sa[:-1]])
        if dj > 1:
            sa = cut(sa[0], [s[3] for s in sb[:-1]])
        ra += sa
        rb += sb
    return ra, rb


def pairs(ch):
    """Matched contours of the two weights, or None when they cannot be matched."""
    a, b = contours(record(GR, CR[ord(ch)])), contours(record(GB, CB[ord(ch)]))
    if len(a) != len(b):
        return None
    box = lambda c: (sum(s[0][0] for s in c) / len(c), sum(s[0][1] for s in c) / len(c), len(c))
    if any(abs(box(x)[0] - box(y)[0]) + abs(box(x)[1] - box(y)[1]) > 160 for x, y in zip(a, b)):
        left = list(b)
        order = []
        for x in a:
            y = min(left, key=lambda c: abs(box(x)[0] - box(c)[0]) + abs(box(x)[1] - box(c)[1]))
            left.remove(y)
            order.append(y)
        b = order
    out = []
    for x, y in zip(a, b):
        if len(x) != len(y) or sum(1 for p, q in zip(x, y) if ((p[0][0] - q[0][0]) ** 2 + (p[0][1] - q[0][1]) ** 2) ** .5 > 90):
            got = align(x, y)
            if got is None:
                return None
            x, y = got
        out.append((x, y))
    return out


def carry(ch, k, ky):
    """For characters whose strokes run together in one of the weights, so contours cannot be paired. Work from the
    weight that keeps more strokes apart; each node moves by what separates the two outlines at that spot (nearest
    corner first, then nearest edge going the same way). A node with no counterpart follows its neighbours."""
    unit = lambda p, q: (lambda x, y, n: (x / n, y / n))(q[0] - p[0], q[1] - p[1], (((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2) ** .5) or 1)
    head = lambda s: unit(s[0], s[1] if s[1] != s[0] else s[2] if s[2] != s[0] else s[3])
    tail = lambda s: unit(s[2] if s[2] != s[3] else s[1] if s[1] != s[3] else s[0], s[3])
    dot = lambda u, v: u[0] * v[0] + u[1] * v[1]
    thin, bold = contours(record(GR, CR[ord(ch)])), contours(record(GB, CB[ord(ch)]))
    from_thin = len(thin) >= len(bold)
    base, other = (thin, bold) if from_thin else (bold, thin)
    sx, sy = (1 + k, 1 + ky) if from_thin else (-k, -ky)      # displacement is other - base
    corners, edge = [], []
    for c in other:
        for i, s in enumerate(c):
            corners.append((s[0], tail(c[i - 1]), head(s)))
            n = max(4, int(((s[3][0] - s[0][0]) ** 2 + (s[3][1] - s[0][1]) ** 2) ** .5 // 12))
            for u in range(1, n):
                p, q = bez(s, u / n), bez(s, min(1, u / n + .02))
                edge.append((p, unit(p, q)))
    def shift(q, tin, tout):
        d2 = lambda p: (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2
        got = [(d2(p), p) for p, i, o in corners if dot(i, tin) > .86 and dot(o, tout) > .86]
        if got and min(got)[0] < 60 ** 2:
            p = min(got)[1]
        else:
            got = [(d2(p), p) for p, v in edge if max(dot(v, tin), dot(v, tout)) > .95]
            if not got or min(got)[0] > 40 ** 2:
                return None
            p = min(got)[1]
        return ((p[0] - q[0]) * sx, (p[1] - q[1]) * sy)
    out = []
    for c in base:
        mv = [shift(s[0], tail(c[i - 1]), head(s)) for i, s in enumerate(c)]
        n = len(c)
        if all(m is None for m in mv):
            mv = [(0, 0)] * n
        for i in range(n):
            if mv[i] is None:
                a = next(d for d in range(1, n + 1) if mv[(i - d) % n] is not None)
                b = next(d for d in range(1, n + 1) if mv[(i + d) % n] is not None)
                p, q = mv[(i - a) % n], mv[(i + b) % n]
                mv[i] = ((p[0] * b + q[0] * a) / (a + b), (p[1] * b + q[1] * a) / (a + b))
        add = lambda p, m: (p[0] + m[0], p[1] + m[1])
        out.append([(add(s[0], mv[i]), add(s[1], mv[i]), add(s[2], mv[(i + 1) % n]), add(s[3], mv[(i + 1) % n]), s[4]) for i, s in enumerate(c)])
    return out


def ink(ch):
    """Share of the em box covered at 600: dense characters are pushed less."""
    area = 0
    for c in contours(record(GB, CB[ord(ch)])):
        pts = [bez(s, i / 6) for s in c for i in range(6)]
        area += sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1])) / 2
    return abs(area) / 1e6


def display(ch, kx=KX, ky=KY):
    """The display outline as [[segments]], and whether its contours could be paired outright."""
    got = pairs(ch)
    k = kx if ink(ch) < .27 else kx * .82 if ink(ch) < .33 else kx * .64
    if got is None:
        return carry(ch, k, ky), False
    mix = lambda p, q: (q[0] + (q[0] - p[0]) * k, q[1] + (q[1] - p[1]) * ky)
    return [[tuple(mix(p, q) for p, q in zip(s[:4], r[:4])) + (s[4] and r[4],) for s, r in zip(x, y)] for x, y in got], True


def draw(cs, pen):
    for c in cs:
        pen.moveTo(c[0][0])
        for i, s in enumerate(c):
            if s[4]:
                if i < len(c) - 1:
                    pen.lineTo(s[3])
            else:
                pen.curveTo(s[1], s[2], s[3])
        pen.closePath()


def svg(cs, dx=0, dy=0, k=1.0, nd=1):
    f = lambda p: f'{p[0] * k + dx:.{nd}f} {dy - p[1] * k:.{nd}f}'
    d = ''
    for c in cs:
        d += 'M' + f(c[0][0])
        for s in c:
            d += 'L' + f(s[3]) if s[4] else 'C' + ' '.join(f(p) for p in s[1:4])
        d += 'Z'
    return d


def build(chars, family, how):
    chars = sorted(c for c in set(chars) if ord(c) in CB and ord(c) in CR)
    order = ['.notdef'] + [f'u{ord(c):05X}' for c in chars]
    fb = FontBuilder(1000, isTTF=False)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap({ord(c): f'u{ord(c):05X}' for c in chars})
    cs, adv = {}, {}
    p = T2CharStringPen(1000, None)
    cs['.notdef'], adv['.notdef'] = p.getCharString(), 1000
    for c in chars:
        w = B['hmtx'][CB[ord(c)]][0] if how == 'display' else R['hmtx'][CR[ord(c)]][0]
        p = T2CharStringPen(w, None)
        if how == 'display':
            draw(display(c)[0], p)
        else:
            GR[CR[ord(c)]].draw(p)
        cs[f'u{ord(c):05X}'], adv[f'u{ord(c):05X}'] = p.getCharString(), w
    ps = family.replace(' ', '') + '-Regular'
    fb.setupCFF(ps, {'FullName': family}, cs, {})
    fb.setupHorizontalMetrics({g: (adv[g], 0) for g in order})
    fb.setupHorizontalHeader(ascent=880, descent=-120)
    fb.setupNameTable({'copyright': COPYRIGHT, 'familyName': family, 'styleName': 'Regular', 'uniqueFontIdentifier': ps + ';2026',
                       'fullName': family, 'psName': ps, 'version': 'Version 1.000', 'licenseDescription': LICENSE, 'licenseInfoURL': 'https://openfontlicense.org'})
    fb.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=1160, usWinDescent=300, fsType=0)
    fb.setupPost()
    fb.font['head'].created = fb.font['head'].modified = 3881952000
    fb.font.flavor = 'woff2'
    from io import BytesIO
    b = BytesIO()
    fb.font.save(b, reorderTables=True)
    return b.getvalue()


def main():
    man = json.loads((ROOT / 'site/song-manifest.json').read_text('utf-8'))
    (OUT / 'p').mkdir(parents=True, exist_ok=True)
    want, total, weak, links = {}, 0, set(), {}
    base = {'d': set(man['ui']['d']), 't': set(man['ui']['t'])}
    for key, v in {'ui': man['ui'], **man['pages']}.items():
        css, name = '', key if key == 'ui' else 'p/' + re.sub(r'[^\w-]', '-', key)
        for k, family, how in (('d', 'Cold Song', 'display'), ('t', 'Cold Song Text', 'text')):
            chars = set(v.get(k, '')) - (base[k] if key != 'ui' else set())
            chars = {c for c in chars if ord(c) in CB}
            if not chars:
                continue
            if how == 'display':
                weak |= {c for c in chars if not display(c)[1]}
            data = build(chars, family, how)
            h = hashlib.sha256(data).hexdigest()[:10]
            file = f'{name}-{k}.{h}.woff2'
            want[file] = data
            total += len(data)
            rng = ', '.join(f'U+{ord(c):04X}' for c in sorted(chars))
            css += (f'@font-face{{font-family:"{family}";src:url("/assets/fonts/song/{file}") format("woff2");font-weight:100 900;font-display:swap;'
                    f'unicode-range:{rng}}}\n')
        if css:                         # hashed too: /assets/fonts/ is served as immutable
            links[key] = f'{name}.{hashlib.sha256(css.encode()).hexdigest()[:10]}.css'
            want[links[key]] = css.encode()
    old = {str(p.relative_to(OUT)) for p in OUT.rglob('*') if p.suffix in ('.woff2', '.css')}
    stale = ROOT / '.cache/song-stale'
    for f in sorted(old - set(want)):
        (stale / f).parent.mkdir(parents=True, exist_ok=True)
        os.replace(OUT / f, stale / f)
    for f, data in want.items():
        if not (OUT / f).exists() or (OUT / f).read_bytes() != data:
            (OUT / f).write_bytes(data)
    (OUT / 'coverage.json').write_text(json.dumps({'css': links, 'ui': {k: ''.join(sorted(man['ui'].get(k, ''))) for k in 'dt'},
        'pages': {p: {k: ''.join(sorted(v.get(k, ''))) for k in 'dt'} for p, v in man['pages'].items()}}, ensure_ascii=False, separators=(',', ':')) + '\n', 'utf-8')
    print(f'cold-song: {len(want)} files, {total / 1000:.0f} KB; drawn by carry(): {"".join(sorted(weak)) or "none"}')


if __name__ == '__main__':
    main()
