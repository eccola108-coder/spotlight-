"""Round-2 fixes after the first QA review."""
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pandas')


def patch(name, pairs):
    p = os.path.join(D, name)
    s = open(p).read()
    for old, new in pairs:
        assert old in s, (name, old[:80])
        s = s.replace(old, new)
    open(p, 'w').write(s)


# ── index.html ──
patch('index.html', [
    ('<h2 class="title title--md" data-in="chars" data-d=".1">Where is panda <em>home?</em></h2>',
     '<h2 class="title title--md" data-in="chars" data-d=".1">The panda’s <em>home</em></h2>'),
    ('<p class="eyebrow" data-in="left"><b>02</b> Key words · panda home</p>',
     '<p class="eyebrow" data-in="left"><b>02</b> Key words · where pandas live</p>'),
    ('<h2 class="title title--md" data-in="chars" data-d=".1">Soft, strong and <em>clever</em></h2>',
     '<h2 class="title title--md" data-in="chars" data-d=".1">Little cub, big <em>paws</em></h2>'),
    ('<span><i style="background:#E5484D"></i>other: fruit, eggs</span>',
     '<span><i style="background:#E5484D"></i>other food</span>'),
    ('<div class="abs quiz quiz-box" data-in="up"', '<div class="abs card quiz quiz-box" data-in="up"'),
])

# ── slides.css ──
patch('slides.css', [
    ('.bam--1 { left: 1700px; top: -70px; width: 110px; height: 1008px; --t: 6.5s; }',
     '.bam--1 { left: 1000px; top: -70px; width: 110px; height: 1008px; --t: 6.5s; }'),
    ('.bam--2 { left: 1812px; top: 60px; width: 86px; height: 788px; --t: 5.2s; animation-delay: -2s; }',
     '.bam--2 { left: 1846px; top: 120px; width: 86px; height: 788px; --t: 5.2s; animation-delay: -2s; }'),
    ('.sentence-strip mark { background: none; color: var(--accent); font-weight: 800; border-radius: 8px; padding: 0 4px; margin: 0 -4px;',
     '.sentence-strip mark { background: none; color: var(--accent); font-weight: 800; border-radius: 8px; padding: 0 6px;'),
    ('.food-ring .hand { stroke: var(--ink); stroke-width: 5; stroke-linecap: round; }\n.food-ring .hub { fill: var(--accent); }',
     '.food-ring .halo { fill: var(--accent); opacity: .22; }\n.food-ring .hub { fill: var(--accent); stroke: #fff; stroke-width: 5; }'),
    ('.ring-legend { left: 1160px; top: 930px;', '.ring-legend { left: 1500px; top: 905px; flex-direction: column; gap: 8px;'),
    ('#s-body .callout { width: 400px; }',
     '#s-body .callout { width: 400px; }\n#body-lines { filter: drop-shadow(0 0 1.6px rgba(4,14,14,.95)); }\n#body-lines path { opacity: .8; }\n#body-lines path.on { stroke: var(--accent); }'),
    ('.quiz-box { left: 140px; top: 300px; width: 1180px; }',
     '.quiz-box { left: 140px; top: 300px; width: 1180px; min-height: 560px; padding: 40px 48px 44px; gap: 28px; align-content: start; }\n'
     '.quiz-box .quiz__q { font-size: 76px; line-height: 1.05; }\n'
     '.quiz-box .quiz__opt { font-size: 38px; padding: 34px 30px; border-radius: 30px; background: #fff; border-color: rgba(31,46,30,.1); }\n'
     '.quiz-box .quiz__opt.right { background: #1C8C6E; } .quiz-box .quiz__opt.wrong { background: #D63F48; }\n'
     '.quiz-box .quiz__opt .key { width: 54px; height: 54px; font-size: 22px; }\n'
     '.quiz-box .quiz__meta { font-size: 22px; } .quiz-box .quiz__dots i { width: 16px; height: 16px; }\n'
     '.quiz-box .quiz__why { font-size: 26px !important; color: var(--ink); font-weight: 700; }\n'
     '.quiz-box .quiz__done { font-size: 84px; }'),
])

# ── scenes.js ──
patch('scenes.js', [
    ("this.country = svgEl('text', { class: 'country', x: proj([96.5, 37.4])[0], y: proj([96.5, 37.4])[1], 'text-anchor': 'middle' }, svg);",
     "this.country = svgEl('text', { class: 'country', x: proj([86.0, 38.6])[0], y: proj([86.0, 38.6])[1], 'text-anchor': 'middle' }, svg);"),
    ("const MOUNTAINS = [[82.5, 32.0], [86.0, 30.4], [89.0, 31.8], [92.5, 32.3], [95.5, 33.5], [85.5, 35.4], [80.5, 35.0], [99.0, 31.0], [101.0, 33.4], [100.6, 29.0], [84.0, 43.0], [88.0, 43.4]];",
     "const MOUNTAINS = [[82.5, 32.0], [86.0, 30.4], [89.0, 31.8], [92.5, 32.3], [95.5, 33.5], [85.0, 35.2], [80.5, 34.6], [101.2, 34.4], [101.0, 27.6], [84.0, 43.6], [88.6, 43.8]];"),
    ("""      this.m.style.left = (MAP_X + c[0] - w / 2 - 6) + 'px';
      this.m.style.top = (MAP_Y + c[1] - h * 0.88) + 'px';""",
     """      /* it stands just west of the range so the green area stays visible */
      this.m.style.left = (MAP_X + c[0] - 92 - w / 2) + 'px';
      this.m.style.top = (MAP_Y + c[1] + 34 - h * 0.88) + 'px';"""),
    ("this.pillAt = [MAP_X + c[0] - 6, MAP_Y + c[1] - h * 0.88 - 12];",
     "const top = proj([104.4, 33.9]);\n      this.pillAt = [MAP_X + top[0], MAP_Y + top[1] - 16];"),
    ("""      this.hand = svgEl('g', {}, svg);
      svgEl('line', { class: 'hand', x1: RC, y1: RC - RR + 26, x2: RC, y2: RC - RR - 26 }, this.hand);
      svgEl('circle', { class: 'hub', cx: RC, cy: RC - RR, r: 11 }, this.hand);""",
     """      this.hand = svgEl('g', {}, svg);
      svgEl('circle', { class: 'halo', cx: RC, cy: RC - RR, r: 26 }, this.hand);
      svgEl('circle', { class: 'hub', cx: RC, cy: RC - RR, r: 13 }, this.hand);"""),
    ("if (f !== b.shown) { b.shown = f; b.p.style.strokeDashoffset = (b.L * (1 - f)).toFixed(1); }",
     "if (f !== b.shown) { b.shown = f; b.p.style.strokeDashoffset = (b.L * (1 - f)).toFixed(1); b.p.style.opacity = f > 0 ? 1 : 0; }"),
    ("this.bouts.forEach(b => { b.p.style.strokeDashoffset = b.L; b.shown = -1; });",
     "this.bouts.forEach(b => { b.p.style.strokeDashoffset = b.L; b.p.style.opacity = 0; b.shown = -1; });"),
    ("p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L;",
     "p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = L; p.style.opacity = 0;"),
    ("const pts = [[240, 560], [530, 716], [820, 560], [1110, 716], [1400, 560], [1690, 716]];",
     "const pts = [[240, 520], [530, 676], [820, 520], [1110, 676], [1400, 520], [1690, 676]];"),
    ("const d = smoothPath([[40, 640]].concat(pts, [[1880, 640]]), false, 0.6);",
     "const d = smoothPath([[40, 600]].concat(pts, [[1880, 600]]), false, 0.6);"),
    ("['1 month', 'Black and white', 'Now it has black and white fur.'],",
     "['1 month', 'Black and white', 'Now it is black and white.'],"),
    ("""        Motion.draw(this.curve, 0, 900, slide);""",
     """        Motion.track(slide, this.curve.animate([{ opacity: 0 }, { opacity: 0.7 }], { duration: 700, fill: 'both' }));"""),
])

# ── art.js: rounded pond + paddles in their own groups; fur picture redrawn ──
patch('art.js', [
    ("""      <ellipse cx="64" cy="128" rx="14" ry="20" transform="rotate(40 64 128)" fill="url(#vsk)" stroke="${LD}" stroke-width="2.6" class="paddle" style="transform-origin:76px 120px"/>
      <ellipse cx="136" cy="128" rx="14" ry="20" transform="rotate(-40 136 128)" fill="url(#vsk)" stroke="${LD}" stroke-width="2.6" class="paddle2" style="transform-origin:124px 120px"/>""",
     """      <g class="paddle" style="transform-origin:76px 120px"><ellipse cx="64" cy="128" rx="14" ry="20" transform="rotate(40 64 128)" fill="url(#vsk)" stroke="${LD}" stroke-width="2.6"/></g>
      <g class="paddle2" style="transform-origin:124px 120px"><ellipse cx="136" cy="128" rx="14" ry="20" transform="rotate(-40 136 128)" fill="url(#vsk)" stroke="${LD}" stroke-width="2.6"/></g>"""),
    ("""    <path d="M6 132C26 124 46 140 66 132S106 124 126 132S166 140 194 130V196H6Z" fill="url(#vs-wa)" stroke="${L}" stroke-width="3" stroke-linejoin="round" opacity=".92"/>""",
     """    <path d="M14 132C30 124 48 140 66 132S106 124 126 132S166 140 186 130C194 146 192 166 176 176C140 194 60 194 24 176C8 166 6 146 14 132Z" fill="url(#vs-wa)" stroke="${L}" stroke-width="3" stroke-linejoin="round" opacity=".94"/>"""),
])

# fur: soft scalloped fur + a real shoulder band
p = os.path.join(D, 'art.js')
s = open(p).read()
a = s.index('  const furWord = () => {')
b = s.index('  const climb = () =>')
s = s[:a] + r'''  const furWord = () => {
    /* a curled-up panda asleep in the snow: soft scalloped fur outline, black shoulder band, ears, legs */
    let edge = 'M30 140';
    const bumps = [[34, 112], [46, 92], [64, 78], [86, 70], [110, 68], [132, 72], [152, 82], [168, 98], [176, 118], [176, 140]];
    let prev = [30, 140];
    bumps.forEach(([x, y]) => { const mx = (prev[0] + x) / 2, my = (prev[1] + y) / 2, nx = -(y - prev[1]), ny = x - prev[0], k = 0.22; edge += `Q${(mx + nx * k).toFixed(1)} ${(my + ny * k).toFixed(1)} ${x} ${y}`; prev = [x, y]; });
    edge += 'C178 162 156 176 104 176C56 176 30 166 30 140Z';
    const flake = (x, y, s, cls) => `<g class="${cls}" style="transform-origin:${x}px ${y}px"><g transform="translate(${x} ${y}) scale(${s})" stroke="#8DB9DE" stroke-width="2.6" stroke-linecap="round"><path d="M0-10V10M-8.7-5L8.7 5M-8.7 5L8.7-5"/><path d="M-3-8L0-5L3-8M-3 8L0 5L3 8" fill="none"/></g></g>`;
    return `<defs>${fur('vr')}</defs>${shadow(102, 182, 76)}
      <g class="breathe" style="transform-origin:100px 176px">
        <path d="${edge}" fill="url(#vrw)" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M92 96q8 6 16 0M120 92q8 6 16 0M142 108q8 6 16 0M110 124q8 6 16 0M138 134q8 6 16 0" fill="none" stroke="#D6D0DD" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M70 84C92 72 104 96 98 122C94 140 84 154 70 162C62 146 62 126 66 108Z" fill="url(#vrk)" stroke="${LD}" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M128 172C134 152 152 144 170 150C180 160 176 174 164 178C152 180 138 178 128 172Z" fill="url(#vrk)" stroke="${LD}" stroke-width="3"/>
        <path d="M150 116C160 102 180 104 184 120C186 134 176 142 164 140C152 138 146 126 150 116Z" fill="url(#vrk)" stroke="${LD}" stroke-width="3"/>
        ${head('vr', 60, 136, 0.62, 'closed')}
        <ellipse cx="124" cy="80" rx="18" ry="7" transform="rotate(-10 124 80)" fill="#fff" opacity=".95"/>
      </g>
      ${flake(40, 40, 1, 'snow1')}${flake(100, 24, 0.8, 'snow2')}${flake(160, 42, 1.1, 'snow3')}${flake(132, 18, 0.6, 'snow2')}`;
  };

''' + s[b:]
open(p, 'w').write(s)
print('ok')
