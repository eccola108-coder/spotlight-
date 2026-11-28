"""Grades the pandas-lesson-deck run against the 10 assertions; writes grading.json in the run directory.
usage: python3 grade_pandas.py <run-dir>   (the directory holding outputs/)"""
import glob
import json
import os
import re
import sys
from html.parser import HTMLParser

run = os.path.abspath(sys.argv[1])
out = os.path.join(run, 'outputs')
meta = json.load(open(os.path.join(os.path.dirname(run), 'eval_metadata.json')))
A = meta['assertions']
decks = [os.path.dirname(p) for p in glob.glob(out + '/**/index.html', recursive=True) if '/engine/' not in p and '/qa/' not in p and '/mascot/' not in p]
deck = decks[0] if decks else out
html = open(os.path.join(deck, 'index.html')).read() if decks else ''
res = []


def add(i, ok, ev):
    res.append({'text': A[i], 'passed': bool(ok), 'evidence': ev})


# 1 offline build
offl = [p for p in glob.glob(deck + '/*_offline.html')]
if offl:
    t = open(offl[0]).read()
    tags_only = re.sub(r'<script>.*?</script>|<style>.*?</style>', '', t, flags=re.S)
    refs = re.findall(r'<(?:script src|link rel="stylesheet" href)="(?!https?:|data:)([^"]+)"', tags_only)
    add(0, os.path.getsize(offl[0]) > 300_000 and not refs, f'{os.path.basename(offl[0])}: {os.path.getsize(offl[0]) // 1024} KB, local refs: {refs[:3]}')
else:
    add(0, False, 'no *_offline.html in deck folder')

# 2 new mascot
files = [p for p in glob.glob(deck + '/**/*', recursive=True) if p.endswith(('.html', '.js', '.css')) and '/qa/' not in p and not p.endswith('_offline.html')]
cock = [os.path.relpath(p, deck) for p in files if re.search(r'chubby-cockatiel|CockatielArt', open(p, errors='ignore').read())]
tags = sorted(set(re.findall(r'customElements\.define\([\'"]([\w-]+)', ''.join(open(p, errors='ignore').read() for p in files if p.endswith('.js')))))
add(1, tags and 'chubby-cockatiel' not in tags and not cock and any('panda' in t for t in tags), f'custom elements: {tags}; files mentioning cockatiel: {cock[:5]}')


class P(HTMLParser):
    def __init__(self):
        super().__init__(); self.stack = []; self.vocab = []; self.cur = None; self.quiz = []; self.slides = []; self.trans = []; self.texts = []; self.skip = 0

    def handle_starttag(self, tag, at):
        a = dict(at); cls = a.get('class', '') or ''
        if tag == 'section' and 'slide' in cls.split():
            self.slides.append(a.get('id')); self.trans.append(a.get('data-transition'))
        if 'vocab' in cls.split() and 'data-say' in a:
            self.cur = {'say': a['data-say'], 'svg': False, 'slide': len(self.slides)}; self.vocab.append(self.cur)
        if (tag == 'svg' or 'data-art' in a) and self.cur is not None:
            self.cur['svg'] = True
        if 'data-quiz' in a:
            self.quiz.append((len(self.slides), a['data-quiz']))
        if tag in ('script', 'style', 'svg') or a.get('aria-hidden') == 'true' or 'loader' in cls:
            self.skip += 1; self.stack.append(True)
        else:
            self.stack.append(False)

    def handle_endtag(self, tag):
        if self.stack and self.stack.pop():
            self.skip -= 1
        if tag == 'button':
            self.cur = None

    def handle_data(self, d):
        if not self.skip and self.slides and d.strip():
            self.texts.append(d.strip())


p = P(); p.feed(html)
n = len(p.slides)
v = [x for x in p.vocab]
pics = sum(1 for x in v if x['svg'])
add(2, len(v) >= 6 and pics == len(v), f'{len(v)} vocab cards, {pics} with an SVG picture (inline or data-art): {[x["say"] for x in v][:10]}')

qok, qev = False, 'no data-quiz'
for si, raw in p.quiz:
    try:
        items = json.loads(raw)
        valid = all(0 <= it['a'] < len(it['opts']) for it in items)
        qok = qok or (len(items) >= 3 and valid and si >= n * 2 / 3)
        qev = f'quiz on slide {si}/{n} with {len(items)} questions, answers valid: {valid}'
    except Exception as e:
        qev = f'quiz JSON error: {e}'
add(3, qok, qev)

rep = glob.glob(deck + '/qa/report.json')
if rep:
    r = json.load(open(rep[0]))
    errs = r.get('errors', []); warns = sum(len(s.get('warnings', [])) for s in r.get('slides', []))
    add(4, not errs, f'{len(errs)} errors: {errs[:2]}')
    add(5, warns <= 2, f'{warns} layout warnings over {len(r.get("slides", []))} slides')
else:
    add(4, False, 'no qa/report.json'); add(5, False, 'no qa/report.json')

add(6, 8 <= n <= 14, f'{n} slides')
tr = set(t for t in p.trans if t)
add(7, len(tr) >= 4, f'transitions used: {sorted(tr)}')

sents = [s for t in p.texts for s in re.split(r'(?<=[.!?])\s+', t) if len(s.split()) >= 3]
avg = sum(len(s.split()) for s in sents) / max(1, len(sents))
add(8, avg <= 12, f'{len(sents)} sentences, average {avg:.1f} words; longest: "{max(sents, key=lambda s: len(s.split())) if sents else ""}"')

assets = [p for p in glob.glob(deck + '/**/*.png', recursive=True) + glob.glob(deck + '/**/*.svg', recursive=True) if '/qa/' not in p]
add(9, len(assets) > 0, f'{len(assets)} exported image files, e.g. {[os.path.relpath(a, deck) for a in assets[:3]]}')

passed = sum(x['passed'] for x in res)
json.dump({'expectations': res, 'summary': {'passed': passed, 'failed': len(res) - passed, 'total': len(res), 'pass_rate': round(passed / len(res), 3)}}, open(os.path.join(run, 'grading.json'), 'w'), indent=2)
for x in res:
    print('PASS' if x['passed'] else 'FAIL', '·', x['text'][:70], '—', x['evidence'][:110])
print(f'{passed}/{len(res)}')
