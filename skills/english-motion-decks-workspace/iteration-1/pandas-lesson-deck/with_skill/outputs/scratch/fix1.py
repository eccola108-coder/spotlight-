import sys
p = sys.argv[1]
s = open(p).read()
s = s.replace("if (e.detail.score === e.detail.total) { this.m.morph = 'party'; this.m.setMorph('party', 700); }",
              "if (e.detail.score === e.detail.total) this.m.setMorph('party', 700);")
s = s.replace("init(slide) { this.card = $('#s-card', slide); this.token = $('#s-token', slide); this.svg = $('#s-path', slide); this.m = $('#grammar-panda'); },",
              "init(slide) { this.card = $('#s-card', slide); this.token = $('#s-token', slide); this.svg = $('#s-path', slide); this.m = $('#grammar-panda'); this.verb = $('.s-verb', this.card); this.noun = $('.s-noun', this.card); },")
s = s.replace("      const verb = $('.s-verb', this.card), noun = $('.s-noun', this.card);\n", "      const verb = this.verb, noun = this.noun;\n")
s = s.replace("const a = box($('.s-noun', this.card)), b = box($('.s-verb', this.card));", "const a = box(this.noun), b = box(this.verb);")
old = """      $$('chubby-panda[data-loop]', slide).forEach((m, i) => {
        const run = () => { if (m.dataset.loop === 'roll') { m.roll(); } else { m.grind(2.4); } };
        later(slide, 1100 + i * 400, () => { run(); every(slide, m.dataset.loop === 'roll' ? 3400 : 5200, run); });
      });"""
new = """      /* the playing cub rolls over and over; the sleeping one just snores (its sleepy mood breathes and sends up Zzz) */
      $$('chubby-panda[data-loop="roll"]', slide).forEach(m => later(slide, 1100, () => { m.roll(); every(slide, 3400, () => m.roll()); }));"""
assert old in s
s = s.replace(old, new)
open(p, 'w').write(s)
print('ok')
