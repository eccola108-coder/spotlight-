/* scenes.js */
/* Scenes for "Reflexive pronouns" — one entry per slide id that needs motion graphics or interactivity.
   Helpers: Kit.* (motion-kit/engine/scene-kit.js). Entrances (data-in) and lesson components (vocab, quiz, builder) need no code. */
(function () {
  'use strict';
  const { $, $$, later, every, confetti, smoothPath, svgEl, clamp, rnd } = Kit;
  const say = t => { try { if (window.Sfx) return Sfx.speak(t); } catch (e) { /* no speech */ } return Promise.resolve(); };
  const sfx = n => { try { if (window.Sfx) Sfx[n](); } catch (e) { /* audio blocked */ } };
  const call = (m, fn, ...a) => { if (m && typeof m[fn] === 'function') return m[fn](...a); };

  /* brand mark + favicon: cut from the mascot itself (teacher panda, head and shoulders); flurry of feathers, leaves and sparkles */
  const MARK_VB = '60 56 380 380';
  window.DeckConfig = {
    mark: () => (window.PandaArt ? PandaArt.build({ id: 'mark', palette: 'teacher', perch: 'bare', viewBox: MARK_VB }) : ''),
    favicon: () => (window.PandaArt ? PandaArt.build({ id: 'fav', palette: 'teacher', perch: 'bare', viewBox: MARK_VB }) : ''),
    flurry: { shapes: ['feather', 'feather', 'leaf', 'star'], colors: ['#FFD84A', '#FFE58A', '#B9BBC4', '#9294A0', '#F7B6CB', '#B7A2FF', '#86BF68', '#FFFFFF'] },
  };

  /* ambient layer: a few drifting cockatiel feathers (yellow and grey) */
  document.addEventListener('DOMContentLoaded', () => {
    const f = c => `<svg viewBox="-14 -24 28 48"><path d="M0 22C-9 10-9-10 1-23C10-9 9 10 0 22Z" fill="${c}"/><path d="M0 23Q1 0 1-19" stroke="rgba(60,50,80,.3)" stroke-width="1.4" fill="none"/></svg>`;
    $$('#ambient .plume').forEach((p, i) => { p.innerHTML = f(i % 2 ? '#FFE27A' : '#C4C6CF'); });
  });

  /* tap-to-hear for anything with data-say that the lesson kit does not own (table rows, chips, nodes) */
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-say]');
    if (!el || el.classList.contains('vocab') || el.classList.contains('tcard')) return;
    el.classList.add('speaking', 'on');
    const m = el.closest('.slide') && el.closest('.slide').querySelector('[data-mascot]');
    call(m, 'chirp');
    await say(el.dataset.say);
    el.classList.remove('speaking', 'on');
  });

  /* a mascot that keeps doing small things while its slide is up */
  const liven = (slide, m, acts, ms = 4200) => { let i = 0; every(slide, ms, () => { const a = acts[i++ % acts.length]; call(m, a); }); };
  /* move an HTML dot along an SVG path forever (t in seconds). The path is sampled once into the svg box's own
     pixels, so every frame is a cheap compositor transform instead of an SVG repaint. */
  const sample = (path, n = 160) => {
    const L = path.getTotalLength(), m = path.getCTM(), pts = [];
    for (let i = 0; i <= n; i++) { const q = path.getPointAtLength(i / n * L); pts.push([m.a * q.x + m.c * q.y + m.e, m.b * q.x + m.d * q.y + m.f]); }
    return pts;
  };
  const ride = (path, dot, t, speed = 0.33, offset = 0) => {
    const pts = path.__pts || (path.__pts = sample(path));
    const p = (t * speed + offset) % 1, f = p * (pts.length - 1), i = Math.floor(f), k = f - i, a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)];
    dot.style.transform = `translate(${(a[0] + (b[0] - a[0]) * k).toFixed(1)}px,${(a[1] + (b[1] - a[1]) * k).toFixed(1)}px)`;
    dot.style.opacity = Math.min(1, Math.min(p, 1 - p) * 8).toFixed(2);
  };

  /* ═════════ 1 · HERO: Bao and his reflection ═════════ */
  Scenes['s-hero'] = {
    init() {
      this.m = $('#hero-panda'); this.twin = $('#hero-twin'); this.kiki = $('#hero-kiki');
      /* whatever the real panda does, the reflection does too (the twin is flipped, so the same pose reads as a mirror image) */
      this.both = (fn, ...a) => { call(this.m, fn, ...a); call(this.twin, fn, ...a); };
      this.m.addEventListener('pointerdown', () => { call(this.twin, 'chirp'); call(this.twin, 'hop'); });
    },
    enter(slide) {
      this.both('lookAt', 0.85, -0.05);
      later(slide, 1500, () => { this.both('chirp'); this.both('emit', 'sparkle', 2); });
      later(slide, 2300, () => this.both('wave'));
      later(slide, 2600, () => { call(this.kiki, 'chirp'); call(this.kiki, 'bob', 1.6); });
      const acts = ['bob', 'heartWings', 'wave', 'hop', 'dance', 'chirp'];
      let i = 0;
      every(slide, 4200, () => { const a = acts[i++ % acts.length]; this.both(a); if (i % 2) { call(this.kiki, 'chirp'); call(this.kiki, i % 3 ? 'bob' : 'heartWings'); } });
    },
    leave() { this.both('lookAt', null); },
  };

  /* ═════════ 2 · THE BIG IDEA: one arrow goes to someone else, one comes back ═════════ */
  Scenes['s-idea'] = {
    init(slide) {
      this.pa = $('#arr-a'); this.pb = $('#arr-b'); this.da = $('#dot-a'); this.db = $('#dot-b');
      this.heads = $$('.arr-head', slide);
      this.ac = $('#a-chris'); this.ak = $('#a-kiki'); this.bc = $('#b-chris'); this.p = $('#idea-panda');
      this.ak.lookAt && setTimeout(() => this.ak.lookAt(-0.8, 0), 0);
    },
    enter(slide) {
      this.t0 = performance.now() / 1000 + 1.9;
      [this.da, this.db].forEach(d => { d.style.opacity = 0; });
      Motion.draw(this.pa, 700, 1000, slide);
      Motion.draw(this.pb, 1300, 1300, slide);
      this.heads.forEach((h, i) => Motion.track(slide, h.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: i ? 2500 : 1650, fill: 'backwards', easing: Motion.EASE.back })));
      call(this.ac, 'lookAt', 0.8, 0); call(this.ak, 'lookAt', -0.8, 0); call(this.bc, 'lookAt', 0.4, -0.4);
      later(slide, 1200, () => { call(this.ac, 'wave'); call(this.ac, 'chirp'); });
      later(slide, 2000, () => { call(this.ak, 'hop'); call(this.ak, 'chirp'); });
      later(slide, 2700, () => { call(this.bc, 'heartWings'); call(this.bc, 'chirp'); call(this.p, 'emit', 'sparkle', 3); });
      let k = 0;
      every(slide, 3600, () => {
        if (k++ % 2) { call(this.ac, 'wave'); call(this.ak, 'bob', 1.4); }
        else { call(this.bc, 'chirp'); call(this.bc, 'bob', 1.6); call(this.bc, 'emit', 'heart', 2); }
      });
      liven(slide, this.p, ['bob', 'chirp', 'wave'], 5200);
    },
    frame(t) {
      if (!this.t0 || t < this.t0) return;
      ride(this.pa, this.da, t - this.t0, 0.42);
      if (t > this.t0 + 0.9) ride(this.pb, this.db, t - this.t0 - 0.9, 0.3);
    },
    leave() { this.t0 = 0; },
  };

  /* ═════════ 3 · THE TABLE: rows slide in, "self" drops onto each word, self → selves morphs ═════════ */
  Scenes['s-table'] = {
    init(slide) {
      this.rows = $$('.prow', slide);
      const w = $('#morph-w');
      this.f = $('.mf', w); this.ves = ['.mv', '.me', '.ms'].map(s => $(s, w));
      this.ves.forEach(x => { x.style.display = 'none'; });
      this.plural = false;
      this.rows.forEach(r => r.addEventListener('pointerenter', () => { this.manual = true; }));
    },
    morph() {
      const sp = Motion.spring(150, 13);
      const drop = el => el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(56px) rotate(24deg)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }).finished;
      const pop = (el, i) => { el.getAnimations().forEach(a => a.cancel()); el.style.display = 'inline-block'; el.animate([{ transform: 'translateY(-70px) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: sp.duration, easing: sp.easing, delay: i * 110, fill: 'backwards' }); };
      if (!this.plural) drop(this.f).then(() => { this.f.style.display = 'none'; this.ves.forEach(pop); });
      else Promise.all(this.ves.map(drop)).then(() => { this.ves.forEach(x => { x.style.display = 'none'; }); pop(this.f, 0); });
      this.plural = !this.plural;
    },
    enter(slide) {
      this.manual = false;
      const sp = Motion.spring(140, 12);
      this.rows.forEach((r, i) => {
        const d = 500 + i * 130;
        Motion.track(slide, r.animate([{ transform: 'translateX(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: d, easing: Motion.EASE.out, fill: 'backwards' }));
        Motion.track(slide, $('.pto', r).animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 600, delay: d + 300, easing: Motion.EASE.out, fill: 'backwards' }));
        Motion.track(slide, $('.refl b', r).animate([{ transform: 'translateY(-80px) rotate(-12deg) scale(.6)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], { duration: sp.duration, delay: d + 520, easing: sp.easing, fill: 'backwards' }));
      });
      let i = 0;
      later(slide, 2600, () => {
        const step = () => { if (this.manual) return; this.rows.forEach((r, k) => r.classList.toggle('on', k === i % this.rows.length)); i++; };
        step(); every(slide, 1700, step);
      });
      later(slide, 2000, () => { this.morph(); every(slide, 2600, () => this.morph()); });
    },
    leave() {
      this.rows.forEach(r => r.classList.remove('on'));
      this.f.getAnimations().forEach(a => a.cancel()); this.f.style.display = '';
      this.ves.forEach(x => { x.getAnimations().forEach(a => a.cancel()); x.style.display = 'none'; });
      this.plural = false;
    },
  };

  /* ═════════ 4 · HOW IT IS BUILT: the two parts slide together into one word ═════════ */
  Scenes['s-build-rule'] = {
    init(slide) { this.eqs = $$('.eq', slide); this.p = $('#rule-panda'); },
    glue(eq, slide) {
      const a = $('.a', eq), b = $('.b', eq), pl = $('.pl', eq);
      const d = (pl.offsetWidth + 32) / 2 + 2;
      const o = { duration: 3200, easing: 'cubic-bezier(.65,0,.35,1)' };
      Motion.track(slide, a.animate([{ transform: 'none' }, { transform: `translateX(${d}px)`, offset: 0.28 }, { transform: `translateX(${d}px)`, offset: 0.78 }, { transform: 'none' }], o));
      Motion.track(slide, b.animate([{ transform: 'none' }, { transform: `translateX(${-d}px)`, offset: 0.28 }, { transform: `translateX(${-d}px)`, offset: 0.78 }, { transform: 'none' }], o));
      Motion.track(slide, pl.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0) rotate(90deg)', offset: 0.22 }, { opacity: 0, transform: 'scale(0)', offset: 0.8 }, { opacity: 1, transform: 'none' }], o));
      Motion.track(slide, eq.animate([{ transform: 'none' }, { transform: 'none', offset: 0.26 }, { transform: 'scale(1.12)', offset: 0.34 }, { transform: 'scale(1)', offset: 0.44 }, { transform: 'none' }], o));
    },
    enter(slide) {
      this.eqs.forEach((eq, i) => later(slide, 1300 + i * 500, () => { this.glue(eq, slide); every(slide, 4200, () => this.glue(eq, slide)); }));
      later(slide, 2600, () => { call(this.p, 'shake'); call(this.p, 'setMood', 'alert'); });
      later(slide, 3800, () => { call(this.p, 'setMood', 'happy'); call(this.p, 'emit', 'sparkle', 3); });
      liven(slide, this.p, ['bob', 'chirp', 'wave'], 5000);
    },
    leave() { call(this.p, 'setMood', 'curious'); },
  };

  /* ═════════ 5 · MIRROR GALLERY: a gentle tour lifts each card ═════════ */
  Scenes['s-gallery'] = {
    init(slide) {
      this.cards = $$('.vocab', slide); this.sayf = $('.gal-say', slide);
      this.cards.forEach(c => c.addEventListener('click', () => { this.manual = true; this.cards.forEach(x => x.classList.remove('peek')); }));
    },
    enter(slide) {
      this.manual = false; this.sayf.classList.remove('reveal');
      let i = 0;
      later(slide, 1900, () => { const step = () => { if (!this.manual) this.cards.forEach((c, k) => c.classList.toggle('peek', k === i % this.cards.length)); i++; }; step(); every(slide, 2000, step); });
      later(slide, 5200, () => this.sayf.classList.add('reveal'));
      const m = $('[data-mascot]', this.cards[0]);
      liven(slide, m, ['admire', 'bob', 'admire', 'chirp'], 3600);
    },
    leave() { this.cards.forEach(c => c.classList.remove('peek')); },
  };

  /* ═════════ 6 · BAO'S MORNING: Bao walks along his morning; only the towel needs "himself" ═════════ */
  const STEPS = [
    { x: 330, art: 'alarm', ru: 'проснулся', en: 'He woke up.', say: 'He woke up.', v: 'no -self', me: 'I woke up!' },
    { x: 740, art: 'washed', ru: 'умылся', en: 'He washed.', say: 'He washed.', v: 'no -self', me: 'I washed!' },
    { x: 1150, art: 'dressed', ru: 'оделся', en: 'He dressed.', say: 'He dressed.', v: 'no -self', me: 'I dressed!' },
    { x: 1560, art: 'towel', ru: 'вытерся', en: 'He dried <mark>himself</mark>.', say: 'He dried himself.', v: '+ himself', yes: true, me: 'I dried <mark>myself</mark>!' },
  ];
  Scenes['s-morning'] = {
    init(slide) {
      const svg = $('#morn-path'), host = $('#morn-nodes');
      const pts = [[150, 430], [330, 395], [535, 440], [740, 395], [945, 350], [1150, 395], [1355, 440], [1560, 395], [1770, 360]];
      const d = smoothPath(pts);
      svgEl('path', { d, class: 'track' }, svg);
      this.draw = svgEl('path', { d, class: 'draw' }, svg);
      svgEl('path', { d: 'M150 934C600 926 1200 926 1770 934', class: 'track', style: 'stroke-dasharray:1 18;stroke-width:8' }, svg);
      this.nodes = STEPS.map((s, i) => {
        const n = document.createElement('button');
        n.className = 'mnode'; n.style.left = s.x + 'px'; n.style.top = '300px'; n.dataset.say = s.say;
        n.style.border = '0'; n.style.background = 'transparent'; n.style.color = 'inherit'; n.style.padding = '0';
        n.innerHTML = `<div class="badge">${ReflexArt.svg(ReflexArt.all[s.art], s.say)}</div><span class="ru-v">${s.ru}</span><h4>${s.en}</h4><span class="verdict-chip${s.yes ? ' yes' : ''}">${s.v}</span>`;
        host.appendChild(n);
        return n;
      });
      this.m = $('#morn-panda'); this.bub = $('#morn-say');
      this.homeX = 150;
    },
    enter(slide) {
      Motion.draw(this.draw, 600, 2200, slide);
      this.nodes.forEach((n, i) => { n.classList.remove('on', 'done'); Motion.track(slide, n.animate([{ transform: 'translateY(60px) scale(.8)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 1100, delay: 700 + i * 420, easing: Motion.spring(120, 12).easing, fill: 'backwards' })); });
      this.x = this.homeX; this.k = -1; this.wait = 2.6; this.walking = false;
      this.m.style.translate = '0px 0px'; this.bub.classList.remove('show', 'tail-r'); this.bub.style.translate = '0px 0px';
      call(this.m, 'setMood', 'sleepy', true);
    },
    arrive(i) {
      const n = this.nodes[i], m = this.m;
      this.nodes.forEach((x, k) => x.classList.toggle('on', k === i));
      n.classList.add('done');
      this.bub.innerHTML = STEPS[i].me; this.bub.classList.add('show');
      const flipL = i === STEPS.length - 1;
      this.bub.classList.toggle('tail-r', flipL);
      this.bub.style.translate = `${(this.x - this.homeX - (flipL ? 400 : 0)).toFixed(1)}px 0px`;
      sfx('pop');
      if (i === 0) { call(m, 'setMood', 'alert'); call(m, 'chirp'); setTimeout(() => call(m, 'setMood', 'happy'), 900); }
      if (i === 1) { call(m, 'emit', 'puff', 6); call(m, 'bob', 1.4); }
      if (i === 2) { call(m, 'wave'); }
      if (i === 3) { call(m, 'heartWings'); call(m, 'emit', 'heart', 4); sfx('correct'); }
    },
    frame(t, dt) {
      if (this.wait > 0) { this.wait -= dt; return; }
      if (this.k >= STEPS.length - 1 && !this.walking) return;
      if (!this.walking) { this.k++; this.walking = true; this.bub.classList.remove('show'); }
      const tx = STEPS[this.k].x - 100, dir = Math.sign(tx - this.x), sp = 330;
      this.x += dir * sp * dt;
      const done = (dir > 0 && this.x >= tx) || (dir < 0 && this.x <= tx) || dir === 0;
      if (done) this.x = tx;
      const hop = done ? 0 : Math.abs(Math.sin(t * 9)) * 22;
      this.m.style.translate = `${(this.x - this.homeX).toFixed(1)}px ${(-hop).toFixed(1)}px`;
      this.bub.style.translate = `${(this.x - this.homeX).toFixed(1)}px 0px`;
      this.m.style.rotate = done ? '0deg' : `${(Math.sin(t * 9) * 4).toFixed(2)}deg`;
      if (done) { this.walking = false; this.arrive(this.k); this.wait = 1.9; }
    },
    leave() { this.m.style.translate = ''; this.m.style.rotate = ''; this.bub.classList.remove('show'); this.nodes.forEach(n => n.classList.remove('on', 'done')); call(this.m, 'setMood', 'sleepy', true); },
  };

  /* ═════════ 7 · -СЯ TRAPS: flip a Russian sentence to see if English needs -self ═════════ */
  Scenes['s-traps'] = {
    init(slide) {
      this.m = $('#traps-panda');
      $$('.tcard', slide).forEach(card => card.addEventListener('click', () => {
        const opening = !card.classList.contains('open');
        Kit.flip(card);
        if (!opening) return;
        say(card.dataset.say);
        if (card.dataset.self === 'yes') { sfx('correct'); call(this.m, 'setMood', 'happy'); call(this.m, 'bob', 1.6); call(this.m, 'emit', 'heart', 3); }
        else { sfx('pop'); call(this.m, 'shake'); call(this.m, 'setMood', 'alert'); }
        clearTimeout(this.tid); this.tid = setTimeout(() => call(this.m, 'setMood', 'curious'), 2200);
      }));
    },
    enter(slide) {
      every(slide, 6000, () => {
        const c = $$('.tcard', slide).find(x => !x.classList.contains('open'));
        if (c) c.animate([{ transform: 'none' }, { transform: 'rotate(-1.5deg) translateY(-8px)' }, { transform: 'rotate(1.5deg) translateY(-8px)' }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' });
        else call(this.m, 'dance', 2.4);
      });
      every(slide, 5200, () => call(this.m, 'chirp'));
    },
    leave(slide) { $$('.tcard', slide).forEach(c => Kit.unflip(c)); call(this.m, 'setMood', 'curious'); },
  };

  /* ═════════ 8 · QUIZ ═════════ */
  Scenes['s-quiz'] = { enter(slide) { liven(slide, $('#quiz-chris'), ['chirp', 'bob', 'grind', 'chirp'], 4800); } };

  /* ═════════ 9 · BUILD THE SENTENCE: three sentences in a row; the picture and the step strip follow ═════════ */
  const ORDER = [
    { a: 'Kiki looked at herself in the mirror.', hint: 'Who did Kiki see?', art: 'kikiMirror', who: 'she' },
    { a: 'They enjoyed themselves at the party.', hint: 'they → them…?', art: 'theyParty', who: 'they' },
    { a: 'The cat is washing itself.', hint: 'the cat = it', art: 'catWash', who: 'it' },
  ];
  const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  Scenes['s-order'] = {
    init(slide) {
      this.host = $('#order-host'); this.art = $('#order-art'); this.k = $('#order-k'); this.m = $('#order-panda');
      const strip = $('#order-steps');
      this.steps = ORDER.map((o, i) => {
        const b = document.createElement('button');
        b.className = 'ostep';
        b.innerHTML = `<span class="mini">${ReflexArt.svg(ReflexArt.all[o.art], o.who)}</span><span><b>Sentence ${i + 1}</b><small>${o.who} → …self?</small></span><span class="ok">${TICK}</span>`;
        b.addEventListener('click', () => this.show(i, true));
        strip.appendChild(b);
        return b;
      });
      this.host.addEventListener('lesson:answer', e => {
        if (!e.detail.correct) return;
        this.steps[this.i].classList.add('done');
        call(this.m, 'admire', 2);
        if (this.i < ORDER.length - 1) { clearTimeout(this.tid); this.tid = setTimeout(() => this.show(this.i + 1, true), 2600); }
        else call(this.m, 'dance', 3);
      });
      this.show(0);
    },
    show(i, animate) {
      this.i = i;
      const o = ORDER[i];
      this.host.innerHTML = '';
      const b = document.createElement('div');
      b.className = 'builder'; b.dataset.answer = o.a; b.dataset.hint = o.hint;
      this.host.appendChild(b);
      LessonKit.init(this.host);
      this.art.innerHTML = ReflexArt.svg(ReflexArt.all[o.art], o.a);
      this.k.textContent = `Sentence ${i + 1} of ${ORDER.length}`;
      this.steps.forEach((s, k) => s.classList.toggle('now', k === i));
      if (animate) {
        [this.host, this.art].forEach((el, k) => el.animate([{ opacity: 0, transform: 'translateY(40px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: k * 90, easing: Motion.EASE.out, fill: 'backwards' }));
        sfx('pop');
      }
    },
    enter(slide) { liven(slide, this.m, ['admire', 'bob', 'chirp'], 5200); },
    leave() { clearTimeout(this.tid); this.steps.forEach(s => s.classList.remove('done')); this.show(0); },
  };

  /* ═════════ 10 · USEFUL PHRASES: night sky, a tour over the cards ═════════ */
  Scenes['s-phrases'] = {
    init(slide) {
      /* still stars are drawn once in an SVG; only ~22 small HTML stars twinkle (compositor-only opacity/scale) */
      const svg = $('#night-stars'), tw = $('#night-twinkle');
      let html = '', n = 0;
      for (let i = 0; i < 90; i++) {
        const x = rnd(0, 1920), y = rnd(0, 1080);
        if ((x > 120 && x < 1560 && y > 280 && y < 880) || (x < 1100 && y < 290)) continue;
        if (n < 22 && Math.random() < 0.45) { n++; html += `<i class="nstar${Math.random() < 0.25 ? ' gold' : ''}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${rnd(8, 16).toFixed(0)}px;height:${rnd(8, 16).toFixed(0)}px;--t:${rnd(1.6, 3.6).toFixed(1)}s;--dl:${rnd(-4, 0).toFixed(1)}s"></i>`; }
        else svgEl('circle', { cx: x.toFixed(0), cy: y.toFixed(0), r: rnd(1.2, 3.2).toFixed(1), fill: Math.random() < 0.2 ? '#FFD45A' : '#fff', opacity: rnd(0.35, 0.9).toFixed(2) }, svg);
      }
      tw.innerHTML = html;
      this.cards = $$('.vocab', slide);
      this.cards.forEach(c => c.addEventListener('click', () => { this.manual = true; this.cards.forEach(x => x.classList.remove('peek')); }));
    },
    enter(slide) {
      this.manual = false;
      let i = 0;
      later(slide, 1800, () => { const step = () => { if (!this.manual) this.cards.forEach((c, k) => c.classList.toggle('peek', k === i % this.cards.length)); i++; }; step(); every(slide, 2000, step); });
      liven(slide, $('#phr-kiki'), ['chirp', 'heartWings', 'bob', 'dance'], 4400);
    },
    leave() { this.cards.forEach(c => c.classList.remove('peek')); },
  };

  /* ═════════ 11 · FINALE ═════════ */
  Scenes['s-finale'] = {
    init(slide) {
      this.fx = confetti($('#confetti', slide), ['#FFD45A', '#FF8E3C', '#E2551E', '#B9BBC4', '#FFFFFF', '#F7B6CB', '#6C4BD1', '#FFE58A']);
      this.cast = ['#fin-panda', '#fin-chris', '#fin-kiki'].map(s => $(s));
      $('#party', slide).addEventListener('click', () => this.party());
    },
    party() {
      this.fx.burst(960, 560, 90); this.fx.burst(360, 720, 40); this.fx.burst(1560, 720, 40);
      this.cast.forEach(m => { call(m, 'dance', 3); call(m, 'chirp'); call(m, 'emit', 'sparkle', 4); });
      sfx('correct');
    },
    enter(slide) {
      this.fx.fit();
      later(slide, 900, () => this.party());
      let i = 0;
      every(slide, 4000, () => { const m = this.cast[i++ % 3]; call(m, i % 2 ? 'heartWings' : 'dance', 2.4); call(m, 'chirp'); });
    },
    frame(t, dt) { this.fx.frame(t, dt); },
    resize() { this.fx.fit(); },
    leave() { this.fx.clear(); },
  };
})();
