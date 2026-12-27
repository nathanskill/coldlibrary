#!/usr/bin/env python3
"""The wordmark 冷冻图书馆 as outlines, set in Cold Song (tools/cold-song.py). Keep the plain 冫: drawn as 仌, the
oldest way of writing ice, 冻 reads as 炼. 仌 belongs in the seal only.
Prints site/src/wordmark.mjs. Run: python3 tools/wordmark.py > site/src/wordmark.mjs"""
import importlib.util, sys
from pathlib import Path
s = importlib.util.spec_from_file_location('cs', Path(__file__).with_name('cold-song.py'))
m = importlib.util.module_from_spec(s)
s.loader.exec_module(m)

if __name__ == '__main__':
    adv, d = 0, []
    for ch in '冷冻图书馆':
        d.append((adv, m.svg(m.display(ch)[0], nd=0)))
        adv += 1040
    g = ''.join(f'<g transform="translate({x})"><path d="{p}"/></g>' for x, p in d)
    print('// Written by tools/wordmark.py. Do not edit by hand.')
    print(f"export const WORDMARK = `<svg class=\"fv-word\" viewBox=\"0 -880 {adv - 40} 1000\" aria-hidden=\"true\" focusable=\"false\"><g fill=\"currentColor\">{g}</g></svg>`;")
