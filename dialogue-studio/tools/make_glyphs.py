"""Extract letter outlines of Mona Sans (OFL) at five points of its design space.
The deck draws titles and answers from these outlines, so letters can stretch, melt or shake.
usage: python make_glyphs.py mona-sans-latin-standard-normal.woff2 out/glyphs.js
"""
import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
import uharfbuzz as hb, io

src, out = sys.argv[1], sys.argv[2]
f = TTFont(src)
print({a.axisTag: (a.minValue, a.defaultValue, a.maxValue) for a in f['fvar'].axes}, 'upm', f['head'].unitsPerEm)
UPM = f['head'].unitsPerEm
M = {  # base, wide, narrow, black, thin
    'b': dict(wdth=100, wght=800),
    'w': dict(wdth=125, wght=800),
    'n': dict(wdth=75, wght=800),
    'k': dict(wdth=100, wght=900),
    't': dict(wdth=100, wght=300),
}
CH = "abcdefghijklmnopqrstuvwxyzABCDEFGHILMNOPQRSTWY.,!?’/"
cmap = f.getBestCmap()
k = 1000 / UPM
glyphs = {}
sets = {m: f.getGlyphSet(location=loc) for m, loc in M.items()}
for ch in CH:
    g = cmap.get(ord(ch))
    if not g:
        print('missing', ch); continue
    ops = None; pts = {}; adv = {}
    for m, gs in sets.items():
        pen = DecomposingRecordingPen(gs); gs[g].draw(pen)
        o = ''; p = []
        for name, args in pen.value:
            if name == 'moveTo': o += 'M'; p += [args[0]]
            elif name == 'lineTo': o += 'L'; p += [args[0]]
            elif name == 'qCurveTo':
                a = list(args)
                if a[-1] is None: raise SystemExit('closed qcurve without on-point: ' + ch)
                # split TrueType implied on-curve points
                for i in range(len(a) - 2):
                    mid = ((a[i][0] + a[i+1][0]) / 2, (a[i][1] + a[i+1][1]) / 2)
                    o += 'Q'; p += [a[i], mid]
                o += 'Q'; p += [a[-2], a[-1]]
            elif name == 'curveTo': o += 'C'; p += list(args)
            elif name in ('closePath', 'endPath'): o += 'Z'
        if ops is None: ops = o
        assert ops == o, ('incompatible', ch, m)
        pts[m] = [round(v * k) * s for x, y in p for v, s in ((x, 1), (y, -1))]
        adv[m] = round(gs[g].width * k)
    b = pts['b']
    glyphs[ch] = [ops, b] + [[x - y for x, y in zip(pts[m], b)] for m in 'wnkt'] + [[adv[m] - (0 if m == 'b' else adv['b']) for m in 'bwnkt']]
# space
sp = cmap[32]
glyphs[' '] = ['', [], [], [], [], [], [round(sets[m][sp].width * k) - (0 if m == 'b' else round(sets['b'][sp].width * k)) for m in 'bwnkt']]

# kerning for the pairs that really occur, measured with HarfBuzz at the base master
buf = io.BytesIO(); f.flavor = None; f.save(buf)
face = hb.Face(buf.getvalue()); font = hb.Font(face); font.set_variations(M['b'])
def width(s):
    bf = hb.Buffer(); bf.add_str(s); bf.guess_segment_properties(); hb.shape(font, bf, {'liga': False})
    return sum(p.x_advance for p in bf.glyph_positions)
texts = """What do you think? Party talk The end Your film Action! Cut!
It’s fantastic. It’s brilliant. It’s cool. They’re fantastic. They’re brilliant. They’re cool.
Not bad at all. Quite good. I don’t really like it. I don’t really like them.
It’s awful. It’s terrible. It’s horrible. They’re awful. They’re terrible. They’re horrible. Nothing special.
one many is are it them music food costumes activities guests Great Well done Bravo Take""".split('\n')
kern = {}
for line in texts:
    for a, b in zip(line, line[1:]):
        if a + b in kern: continue
        if ord(a) not in cmap or ord(b) not in cmap: continue
        d = round((width(a + b) - width(a) - width(b)) * k)
        if d: kern[a + b] = d
js = 'const GLYPHS=' + json.dumps(glyphs, separators=(',', ':'), ensure_ascii=False) + ';\nconst KERN=' + json.dumps(kern, separators=(',', ':'), ensure_ascii=False) + ';\n'
open(out, 'w').write(js)
print(len(glyphs), 'glyphs', len(kern), 'kern pairs', len(js) // 1024, 'KB')
os2 = f['OS/2']; print('xh', os2.sxHeight * k, 'cap', os2.sCapHeight * k, 'asc', f['hhea'].ascent * k, 'desc', f['hhea'].descent * k)
