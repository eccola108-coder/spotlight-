"""Flat pictures used inside the rooms: calendars, screens, book pages."""
from PIL import Image, ImageDraw, ImageFont
import os, calendar, random
H = os.path.dirname(os.path.abspath(__file__))
T = os.path.join(H, 'tex'); os.makedirs(T, exist_ok=True)
F = lambda s, w=700, sub='latin': ImageFont.truetype(os.path.join(H, 'fonts', f'onest-{sub}-{w}.ttf'), s)
def ctext(d, xy, s, f, fill, anchor='mm'): d.text(xy, s, font=f, fill=fill, anchor=anchor)

INK = '#3d3552'
def month(name, n, accent, file, marks=(), year=2026, cross=None):
    im = Image.new('RGB', (800, 1000), '#fbf8f2'); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 800, 270), fill=accent)
    ctext(d, (400, 145), name, F(150, 800), '#ffffff')
    cal = calendar.monthcalendar(year, n)
    for c, l in enumerate('MTWTFSS'): ctext(d, (85 + c * 105, 335), l, F(46, 700), '#8a7f92' if c < 5 else accent)
    for r, wk in enumerate(cal):
        for c, day in enumerate(wk):
            if not day: continue
            x, y = 85 + c * 105, 430 + r * 100
            if c in marks: d.ellipse((x - 46, y - 46, x + 46, y + 46), fill='#f2c46d')
            ctext(d, (x, y), str(day), F(50, 700 if c in marks else 500), INK if c < 5 else accent)
    im.save(os.path.join(T, file))
for acc, tag in (('#3f7f8c', 'office'), ('#b8654a', 'spain')):
    mk = (0, 2, 4) if tag == 'spain' else ()
    month('April', 4, acc, f'{tag}-apr.png', mk); month('May', 5, acc, f'{tag}-may.png', mk); month('June', 6, acc, f'{tag}-jun.png', ())

# office screen
im = Image.new('RGB', (1280, 800), '#eef4f5'); d = ImageDraw.Draw(im)
d.rectangle((0, 0, 1280, 84), fill='#2f5f6c'); d.text((40, 20), 'Southampton office', font=F(40, 700), fill='#fff')
d.rounded_rectangle((40, 130, 780, 750), 24, fill='#fff'); d.rounded_rectangle((820, 130, 1240, 420), 24, fill='#fff'); d.rounded_rectangle((820, 460, 1240, 750), 24, fill='#fff')
pts = [(90, 620), (200, 560), (310, 590), (420, 450), (530, 480), (640, 330), (730, 260)]
d.line(pts, fill='#d08a4e', width=12, joint='curve')
for p in pts: d.ellipse((p[0] - 13, p[1] - 13, p[0] + 13, p[1] + 13), fill='#d08a4e')
for i in range(4): d.line((80, 220 + i * 130, 740, 220 + i * 130), fill='#dfe7ea', width=4)
for i, h in enumerate((90, 150, 120, 200)): d.rounded_rectangle((870 + i * 88, 390 - h, 930 + i * 88, 390), 8, fill=('#4b8894', '#7fb0b6')[i % 2])
for i in range(4): d.rounded_rectangle((860, 505 + i * 58, 860 + (330, 250, 300, 180)[i], 531 + i * 58), 13, fill='#c9d8dc')
im.save(T + '/screen-office.png')
# Spanish lesson on the screen
im = Image.new('RGB', (1280, 800), '#fbf1e2'); d = ImageDraw.Draw(im)
d.rectangle((0, 0, 1280, 96), fill='#b8654a'); d.text((44, 22), 'Spanish', font=F(50, 800), fill='#fff')
d.rounded_rectangle((60, 150, 1220, 480), 40, fill='#fff')
ctext(d, (640, 310), '¡Hola!', F(220, 800), '#8c3f35')
for i, (w, c) in enumerate((('uno', '#d79a4a'), ('dos', '#6f8f63'), ('tres', '#4f7f94'))):
    d.rounded_rectangle((60 + i * 400, 530, 420 + i * 400, 740), 36, fill=c); ctext(d, (240 + i * 400, 633), w, F(96, 800), '#fff')
im.save(T + '/screen-spain.png')
# French book pages
def page(file, left):
    im = Image.new('RGB', (900, 1200), '#fbf7ec'); d = ImageDraw.Draw(im)
    if left:
        d.rounded_rectangle((70, 70, 830, 190), 30, fill='#35558a'); ctext(d, (450, 128), 'Bonjour !', F(84, 800), '#fff')
        rows = [('le livre', '#b7433f'), ('la maison', '#d9a441'), ('le soleil', '#e0b548'), ('la fleur', '#c3707f')]
        for i, (w, c) in enumerate(rows):
            y = 300 + i * 220
            d.rounded_rectangle((70, y - 50, 290, y + 130), 26, fill='#eef0ea')
            if i == 0: d.polygon([(110, y), (180, y + 20), (180, y + 100), (110, y + 80)], fill=c); d.polygon([(250, y), (180, y + 20), (180, y + 100), (250, y + 80)], fill='#d06a60')
            if i == 1: d.polygon([(105, y + 30), (180, y - 30), (255, y + 30)], fill='#b7433f'); d.rectangle((125, y + 30, 235, y + 105), fill=c); d.rectangle((165, y + 60, 195, y + 105), fill='#35558a')
            if i == 2: d.ellipse((135, y - 5, 225, y + 85), fill=c)
            if i == 3:
                for dx, dy in ((0, -28), (28, 0), (0, 28), (-28, 0)): d.ellipse((160 + dx, y + 20 + dy, 200 + dx, y + 60 + dy), fill=c)
                d.ellipse((164, y + 24, 196, y + 56), fill='#e8c45a')
            d.text((340, y), w, font=F(72, 700), fill='#35304a')
    else:
        d.text((80, 80), 'je suis', font=F(84, 800), fill='#35558a'); d.text((80, 190), 'tu es', font=F(84, 800), fill='#35558a'); d.text((80, 300), 'il est', font=F(84, 800), fill='#35558a')
        d.line((80, 440, 820, 440), fill='#c9bfae', width=5)
        for i in range(9):
            d.line((80, 530 + i * 72, 820 if i % 3 != 2 else 560, 530 + i * 72), fill='#cfc7b8', width=16)
    im.save(T + '/' + file)
page('fr-left.png', True); page('fr-right.png', False)
# exercise-book page with a growing number of written lines
def notes(file, n, words):
    im = Image.new('RGB', (900, 1200), '#fdfbf5'); d = ImageDraw.Draw(im)
    for i in range(15): d.line((0, 120 + i * 74, 900, 120 + i * 74), fill='#bcd0e0', width=4)
    d.line((110, 0, 110, 1200), fill='#e2a3a0', width=5)
    for i in range(n): d.text((140, 120 + i * 74 - 66), words[i % len(words)], font=F(56, 500), fill='#33508c')
    im.save(T + '/' + file)
W = ['bonjour', 'merci', 'un livre', 'la maison', 'le soleil', 'la fleur', 'je suis', 'tu es', 'il est', 'au revoir', 'un ami', 'le pain', 'la mer', 'oui, merci']
for k in (4, 7, 10, 14): notes(f'notes{k}.png', k, W)
S = ['hola', 'gracias', 'uno, dos, tres', 'la casa', 'el sol', 'la flor', 'buenos días', 'el libro', 'adiós', 'un amigo', 'el pan', 'el mar', 'sí, gracias', 'hasta luego']
for k in (4, 9, 14): notes(f'es{k}.png', k, S)
