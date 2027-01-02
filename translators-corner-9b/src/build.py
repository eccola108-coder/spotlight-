"""Puts the parts together into one offline page: python3 build.py"""
import pathlib
d = pathlib.Path(__file__).parent
t = lambda n: (d / n).read_text(encoding='utf-8')
js = '\n'.join(t(n).rstrip() for n in ['person.js', 'draw.js', 'cast.js', 'scenes1.js', 'scenes2.js', 'touch.js', 'deck.js'])
page = t('index.html').replace('/*FONTS*/', t('fonts.css').strip()).replace('/*CSS*/', t('style.css').strip()).replace('/*JS*/', js)
out = d.parent / 'Translators_Corner_9b.html'
out.write_text(page, encoding='utf-8'); print(out, len(page.encode()) // 1024, 'KB')
