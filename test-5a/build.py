#!/usr/bin/env python3
"""Puts src/ and media/ together into one file, Test_5A.html.
media/test5a.mp3 is the textbook's own recording and is not in git: see README.md."""
import base64, pathlib, re
R = pathlib.Path(__file__).parent
MIME = {'.woff2': 'font/woff2', '.webp': 'image/webp', '.mp3': 'audio/mpeg'}

def put(m):
    name, raw = m.group(1), m.group(2)
    p = R / 'src' / name
    if p.exists():
        return fill(p.read_text(encoding='utf8').rstrip('\n'))
    p = R / 'media' / name
    b = base64.b64encode(p.read_bytes()).decode()
    return b if raw else f'data:{MIME[p.suffix]};base64,{b}'

def fill(t):
    return re.sub(r'\{\{([\w.-]+?)(\|raw)?\}\}', put, t)

out = fill((R / 'src/index.html').read_text(encoding='utf8'))
(R / 'Test_5A.html').write_text(out, encoding='utf8')
print(len(out) // 1024, 'KB')
