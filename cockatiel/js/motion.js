/* Motion — tiny, dependency-free animation toolkit built on the Web Animations API.
   · spring(): physically simulated spring → CSS linear() easing (fallback: cubic-bezier)
   · split(): kinetic-typography splitter (words → chars, keeps <em>/<br>)
   · enter()/reset(): declarative entrances via data-in / data-d / data-dur
   · count(): number counters, draw(): SVG stroke drawing */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const linearOK = window.CSS && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)');
  const cache = {};

  function spring(stiffness = 170, damping = 16, mass = 1) {
    const key = stiffness + '|' + damping + '|' + mass;
    if (cache[key]) return cache[key];
    let x = 0, v = 0; const dt = 1 / 120, pts = [];
    let t = 0, settled = 0;
    while (t < 4) {
      const a = (-stiffness * (x - 1) - damping * v) / mass;
      v += a * dt; x += v * dt; t += dt; pts.push(x);
      if (Math.abs(x - 1) < 0.0015 && Math.abs(v) < 0.01) { if (++settled > 12) break; } else settled = 0;
    }
    const duration = Math.round(t * 1000);
    const step = Math.max(1, Math.floor(pts.length / 60));
    const sampled = pts.filter((_, i) => i % step === 0).map(p => +p.toFixed(4));
    sampled[sampled.length - 1] = 1;
    const easing = linearOK ? `linear(0, ${sampled.join(', ')})` : 'cubic-bezier(.34,1.56,.64,1)';
    return (cache[key] = { easing, duration });
  }

  const EASE = { out: 'cubic-bezier(.16,1,.3,1)', io: 'cubic-bezier(.76,0,.24,1)', back: 'cubic-bezier(.34,1.56,.64,1)' };

  /* Kinetic-type splitter that keeps typography intact:
     · words in <em>/<i> and words with ligatures (ff, fi, fl, ft…) stay whole, so swashes and ligatures survive
     · other words split into letters, then every letter is nudged by its measured kerning offset,
       so the split title is pixel-identical to the unsplit one
     · nothing is clipped (no overflow masks), so ascenders, descenders and italic overhangs are never cut */
  const LIGATURE = /ff|fi|fl|ft|fj|Th/;
  const fontsReady = () => !document.fonts || document.fonts.status === 'loaded';
  function splitChars(w, idx) {
    const text = w.textContent, tn = w.firstChild;
    const wr = w.getBoundingClientRect(), cssW = parseFloat(getComputedStyle(w).width);
    const k = cssW > 0 && wr.width > 0 && fontsReady() ? wr.width / cssW : 0;
    const xs = [];
    if (k) { const r = document.createRange(); for (let j = 0; j < text.length; j++) { r.setStart(tn, j); r.setEnd(tn, j + 1); xs.push((r.getBoundingClientRect().left - wr.left) / k); } }
    w.textContent = '';
    const cs = [...text].map(ch => { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; c.style.setProperty('--i', idx.n++); w.appendChild(c); return c; });
    if (k && xs.length === cs.length) {
      const left = w.getBoundingClientRect().left;
      cs.forEach((c, j) => { const d = xs[j] - (c.getBoundingClientRect().left - left) / k; if (Math.abs(d) > 0.04) c.style.marginLeft = d.toFixed(2) + 'px'; });
    }
  }
  function split(el, mode) {
    if (el.dataset.split) return el;
    mode = mode || (el.dataset.in === 'words' ? 'words' : 'chars');
    el.dataset.split = mode;
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const words = [], idx = { n: 0 };
    const walk = (node, italic) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w'; w.textContent = part;
            frag.appendChild(w); words.push({ w, italic });
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n, italic || /^(EM|I)$/.test(n.tagName));
      });
    };
    walk(el, false);
    words.forEach(({ w, italic }) => {
      if (mode === 'chars' && !italic && !LIGATURE.test(w.textContent)) splitChars(w, idx);
      else { w.classList.add('w--whole'); w.style.setProperty('--i', idx.n); idx.n += Math.max(1, Math.round(w.textContent.length * 0.6)); }
    });
    el.setAttribute('aria-label', label);
    return el;
  }
  /* animation units in reading order: letters of split words, whole words otherwise */
  function units(el) {
    const out = [];
    el.querySelectorAll('.w').forEach(w => { const cs = w.querySelectorAll('.c'); if (cs.length) cs.forEach(c => out.push(c)); else out.push(w); });
    return out;
  }
  function prepare(root) { root.querySelectorAll('[data-in="chars"], [data-in="words"]').forEach(el => split(el)); }

  const PRESETS = {
    up: { k: [{ transform: 'translateY(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], dur: 1100, ease: EASE.out },
    fade: { k: [{ opacity: 0 }, { opacity: 1 }], dur: 900, ease: EASE.out },
    left: { k: [{ transform: 'translateX(-90px)', opacity: 0 }, { transform: 'none', opacity: 1 }], dur: 1100, ease: EASE.out },
    right: { k: [{ transform: 'translateX(110px)', opacity: 0 }, { transform: 'none', opacity: 1 }], dur: 1200, ease: EASE.out },
    pop: { k: [{ transform: 'scale(.4)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], spring: [140, 13] },
    drop: { k: [{ transform: 'translateY(-420px) scale(.9, 1.12)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'none', opacity: 1 }], spring: [120, 11] },
    tilt: { k: [{ transform: 'translateY(120px) rotate(-7deg) scale(.92)', opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }], spring: [110, 14] },
    blur: { k: [{ filter: 'blur(24px)', transform: 'scale(1.08)', opacity: 0 }, { filter: 'blur(0)', transform: 'none', opacity: 1 }], dur: 1300, ease: EASE.out },
  };

  const running = new WeakMap();
  function track(slide, anim) { if (!running.has(slide)) running.set(slide, []); running.get(slide).push(anim); return anim; }

  function enter(slide, base = 0) {
    reset(slide);
    const els = slide.querySelectorAll('[data-in]');
    els.forEach(el => {
      const type = el.dataset.in, d = (parseFloat(el.dataset.d) || 0) * 1000 + base;
      if (reduce) { track(slide, el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: d * 0.3, fill: 'backwards' })); return; }
      if (type === 'chars' || type === 'words') {
        split(el);
        const list = type === 'chars' ? units(el) : [...el.querySelectorAll('.w')];
        const sp = spring(150, 15);
        list.forEach((u, i) => {
          const kf = type === 'chars'
            ? [{ transform: 'translateY(.42em) rotate(6deg) scale(.94)', opacity: 0 }, { opacity: 1, offset: 0.22 }, { transform: 'none', opacity: 1 }]
            : [{ transform: 'translateY(.35em)', filter: 'blur(8px)', opacity: 0 }, { transform: 'none', filter: 'blur(0)', opacity: 1 }];
          track(slide, u.animate(kf, { duration: type === 'chars' ? sp.duration : 900, easing: type === 'chars' ? sp.easing : EASE.out, delay: d + i * (type === 'chars' ? 34 : 70), fill: 'backwards' }));
        });
        return;
      }
      const p = PRESETS[type] || PRESETS.up;
      const dur = parseFloat(el.dataset.dur) || (p.spring ? spring(...p.spring).duration : p.dur);
      const easing = p.spring ? spring(...p.spring).easing : p.ease;
      track(slide, el.animate(p.k, { duration: dur, easing, delay: d, fill: 'backwards' }));
    });
    /* stroke drawing for [data-draw] */
    slide.querySelectorAll('[data-draw]').forEach((path, i) => draw(path, 900 + base + i * 60, 1100, slide));
    /* counters */
    slide.querySelectorAll('[data-count]').forEach(el => count(el, +el.dataset.count, 1600, base + 800, slide));
  }

  function reset(slide) {
    (running.get(slide) || []).forEach(a => a.cancel());
    running.set(slide, []);
  }

  function draw(path, delay = 0, duration = 1200, slide) {
    let len = 200;
    try { len = path.getTotalLength ? path.getTotalLength() : 200; } catch (e) { /* not rendered */ }
    if (!len || !isFinite(len)) len = 200;
    path.style.strokeDasharray = len + ' ' + len;
    const a = path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration, delay, easing: EASE.io, fill: 'both' });
    if (slide) track(slide, a);
    return a;
  }

  function count(el, to, duration = 1500, delay = 0, slide) {
    const from = 0, t0 = performance.now() + delay;
    el.textContent = from;
    const id = {};
    const tick = now => {
      const p = Math.min(1, Math.max(0, (now - t0) / duration)), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(from + (to - from) * e);
      if (p < 1) id.raf = requestAnimationFrame(tick);
    };
    id.raf = requestAnimationFrame(tick);
    if (slide) track(slide, { cancel() { cancelAnimationFrame(id.raf); el.textContent = to; } });
  }

  window.Motion = { spring, split, units, prepare, enter, reset, draw, count, EASE, reduce, track };
})();
