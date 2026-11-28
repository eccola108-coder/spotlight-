#!/usr/bin/env python3
"""Scaffold a new motion deck.

usage: python3 scaffold.py <dest-dir> --title "Pandas" [--subtitle "the gentle giants of China"] [--kicker "An English lesson"]

Creates:
  <dest>/index.html, slides.css, scenes.js        (from the template: edit these)
  <dest>/engine/                                   (the shared engine: don't edit)
  <dest>/mascot/mascot-rig.js                      (PLACEHOLDER rig = the cockatiel; replace with the topic's mascot)
  <dest>/mascot/playground.html                    (rig test page)
  <dest>/tools/                                    (build_offline.mjs, check_deck.js, export_mascot.js)
"""
import argparse
import html
import shutil
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('dest')
    ap.add_argument('--title', required=True)
    ap.add_argument('--subtitle', default='')
    ap.add_argument('--kicker', default='A field guide')
    ap.add_argument('--force', action='store_true', help='overwrite an existing index.html')
    a = ap.parse_args()

    dest = Path(a.dest).resolve()
    if (dest / 'index.html').exists() and not a.force:
        raise SystemExit(f'{dest}/index.html exists; pass --force to overwrite')
    dest.mkdir(parents=True, exist_ok=True)

    shutil.copytree(SKILL / 'assets/engine', dest / 'engine', dirs_exist_ok=True)
    (dest / 'mascot').mkdir(exist_ok=True)
    rig = SKILL / 'assets/example/cockatiel/rig'
    if not (dest / 'mascot/mascot-rig.js').exists():
        shutil.copy(rig / 'cockatiel-rig.js', dest / 'mascot/mascot-rig.js')
    pg = (rig / 'playground.html').read_text().replace('cockatiel-rig.js', 'mascot-rig.js')
    (dest / 'mascot/playground.html').write_text(pg)
    (dest / 'tools').mkdir(exist_ok=True)
    for f in ['build_offline.mjs', 'check_deck.js', 'export_mascot.js']:
        shutil.copy(SKILL / 'scripts' / f, dest / 'tools' / f)

    sub = {'{{TITLE}}': html.escape(a.title), '{{SUBTITLE}}': html.escape(a.subtitle), '{{KICKER}}': html.escape(a.kicker)}
    for name in ['index.html', 'slides.css', 'scenes.js']:
        text = (SKILL / 'assets/template' / name).read_text()
        for k, v in sub.items():
            text = text.replace(k, v)
        (dest / name).write_text(text)
    print(f'scaffolded {dest}')
    print('next: draw the mascot (mascot/mascot-rig.js), then write slides in index.html / slides.css / scenes.js')


if __name__ == '__main__':
    main()
