#!/usr/bin/env python3
"""Builds one self-contained page: python3 tools/build.py  ->  Dialogue_Studio_Ex6.html (styles, scripts and fonts inside)."""
import base64, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
page = (root / 'src/index.html').read_text(encoding='utf-8')
css = (root / 'src/style.css').read_text(encoding='utf-8')
css = re.sub(r'url\(\.\./fonts/([\w.-]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((root / 'fonts' / m[1]).read_bytes()).decode() + ')', css)
names = re.findall(r'<script src="([\w.-]+)"></script>\n?', page)
js = '\n'.join((root / 'src' / n).read_text(encoding='utf-8').rstrip() for n in names)
assert '</script' not in js.lower()
page = page.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')
page = re.sub(r'(?:<script src="[\w.-]+"></script>\n?)+', lambda m: '<script>\n' + js + '\n</script>\n', page, count=1)
out = root / 'Dialogue_Studio_Ex6.html'
out.write_text(page, encoding='utf-8')
print(out.name, round(out.stat().st_size / 1024), 'KB,', len(names), 'scripts')
