#!/usr/bin/env python3
"""The face visitors' own words are set in on 显化 (assets/js/lamp.js): Cold Song a little lighter, so that twenty characters
still read on a paper lantern. Phones have no serif for Chinese of their own, and what people will write is not known in advance,
so all of GB 2312 is drawn once and cut into small files; a browser fetches only the ones the words need.

  python3 tools/wish-font.py    writes site/public/assets/fonts/wish/ (about 110 files) and wish.css. Run once; run again only
                                to change the drawing. Order within the files: how often a character occurs in this library's
                                own Chinese, so common words need few files.
"""
import hashlib, importlib.util, json, os, re, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'site/public/assets/fonts/wish'
spec = importlib.util.spec_from_file_location('cold_song', ROOT / 'tools/cold-song.py')
song = importlib.util.module_from_spec(spec)
spec.loader.exec_module(song)
KX, KY, CUT = .62, -.12, 64


def gb2312():
    out = []
    for hi in range(0xB0, 0xF8):
        for lo in range(0xA1, 0xFF):
            try:
                out.append(bytes((hi, lo)).decode('gb2312'))
            except UnicodeDecodeError:
                pass
    return out


def main():
    n = Counter()
    for f in (ROOT / 'catalog').rglob('*.json'):
        n.update(re.findall(r'[\u4e00-\u9fff]', f.read_text('utf-8')))
    marks = '，。！？；：、“”‘’（）《》〈〉「」『』—…·～﹁﹂﹃﹄︵︶︽︾︱︙'
    chars = [c for c in gb2312() if ord(c) in song.CB and ord(c) in song.CR]
    extra = [c for c, k in n.most_common() if k >= 40 and c not in set(chars) and ord(c) in song.CB and ord(c) in song.CR]
    chars = [c for c in marks if ord(c) in song.CB and ord(c) in song.CR] + sorted(set(chars) | set(extra), key=lambda c: (-n[c], ord(c)))
    plain = song.display
    song.display = lambda ch, kx=KX, ky=KY: plain(ch, kx, ky)
    OUT.mkdir(parents=True, exist_ok=True)
    css, total, keep = '', 0, set()
    for i in range(0, len(chars), CUT):
        part = chars[i:i + CUT]
        data = song.build(part, 'Cold Song Wish', 'display')
        name = f'w{i // CUT:03d}.{hashlib.sha256(data).hexdigest()[:8]}.woff2'
        (OUT / name).write_bytes(data)
        keep.add(name)
        total += len(data)
        css += (f'@font-face{{font-family:"Cold Song Wish";src:url("/assets/fonts/wish/{name}") format("woff2");font-weight:100 900;font-display:swap;'
                f'unicode-range:{",".join(f"U+{ord(c):X}" for c in sorted(part))}}}\n')
    (OUT / 'wish.css').write_text(css, 'utf-8')
    for p in OUT.iterdir():
        if p.name not in keep and p.name != 'wish.css':
            os.replace(p, ROOT / '.cache' / ('stale-' + p.name))
    print(f'wish-font: {len(chars)} characters, {len(keep)} files, {total / 1e6:.2f} MB, css {len(css) / 1000:.0f} KB')


if __name__ == '__main__':
    main()
