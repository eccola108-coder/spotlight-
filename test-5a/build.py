#!/usr/bin/env python3
"""Puts the page together: test-5a/Test_5A.html and test-5b/Test_5B.html.
Both variants share src/ and media/ of this folder; test-5b/ holds only the texts and the photos of variant B.
media/test5a.mp3 is the textbook's own recording and is not in git: see README.md."""
import base64, pathlib, re
R = pathlib.Path(__file__).resolve().parent
B = R.parent / 'test-5b'
MIME = {'.woff2': 'font/woff2', '.webp': 'image/webp', '.mp3': 'audio/mpeg'}
VARIANTS = {
    'A': (R / 'Test_5A.html', {'data.js': R / 'src/data.js', 'E': R / 'media/craig.webp', 'H': R / 'media/paul.webp'}),
    'B': (B / 'Test_5B.html', {'data.js': B / 'data.js', 'E': B / 'media/mandy.webp', 'H': B / 'media/claire.webp'}),
}

def build(letter, own):
    def put(m):
        name, raw = m.group(1), m.group(2)
        if name == 'letter':
            return letter
        p = own.get(name) or next(p for p in (R / 'src' / name, R / 'media' / name) if p.exists())
        if p.suffix not in MIME:
            return fill(p.read_text(encoding='utf8').rstrip('\n'))
        b = base64.b64encode(p.read_bytes()).decode()
        return b if raw else f'data:{MIME[p.suffix]};base64,{b}'

    def fill(t):
        return re.sub(r'\{\{([\w.-]+?)(\|raw)?\}\}', put, t)
    return fill((R / 'src/index.html').read_text(encoding='utf8'))

for letter, (out, own) in VARIANTS.items():
    html = build(letter, own)
    out.write_text(html, encoding='utf8')
    print(out.name, len(html) // 1024, 'KB')
