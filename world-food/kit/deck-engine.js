/*!
 * deck-engine v1.0 — 1920×1080 2D motion-graphics lesson deck for the iPad (world-food kit).
 *
 *   Deck.start({ scenes })      slides are <section class="slide" data-id data-transition>
 *   Deck.go(i, how) next() prev()
 *   Deck.transitions            stripes · iris · page · blob · plate   (add your own: fn(from, to, dir, ctx) → Promise)
 *   SFX.play(name)              synthesised: pop tap whoosh stamp ding sparkle buzz scribble swoosh plane drum
 *   Voice.play(key, { onWord, onLevel }) → Promise   ElevenLabs clips from one take (VOICE_CLIPS), with
 *                               word timings and an analyser level for lip sync; browser TTS fallback
 *   FX.confetti(x, y, n, opts)  stage-space confetti / stars;  FX.ring(x, y, color)
 *   Kinetic.split(el)           wraps letters/words in spans with --i for CSS entrances
 *   Tween(el, keyframes, opts)  thin WAAPI wrapper returning a promise
 *
 * Free to reuse.
 */
(function (root) {
  'use strict';
  const W = 1920, H = 1080;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function Tween(el, kf, o) {
    if (!el || !el.animate) return Promise.resolve();
    const a = el.animate(kf, Object.assign({ duration: 600, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'forwards' }, typeof o === 'number' ? { duration: o } : o));
    return a.finished.catch(() => {});
  }
  const EASE = { spring: 'cubic-bezier(.34,1.56,.64,1)', out: 'cubic-bezier(.2,.9,.25,1)', inOut: 'cubic-bezier(.65,0,.35,1)', in: 'cubic-bezier(.5,0,.75,0)' };

  /* ───────── audio context (shared) ───────── */
  let AC = null, master = null, muted = false;
  function ac() {
    if (!AC) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      AC = new C(); master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  }
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => window.addEventListener(ev, () => { ac(); Voice._unlock(); }, { passive: true }));

  /* ───────── SFX: everything synthesised ───────── */
  const SFX = {
    vol: 0.5,
    _noise() {
      if (this._nb) return this._nb;
      const c = ac(), b = c.createBuffer(1, c.sampleRate * 1, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return (this._nb = b);
    },
    _osc(type, f0, f1, t, dur, v, when = 0) {
      const c = ac(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + when;
      o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v * this.vol, t0 + t); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
    },
    _nz(f0, f1, q, dur, v, when = 0, type = 'bandpass') {
      const c = ac(); if (!c) return;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime + when;
      s.buffer = this._noise(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v * this.vol, t0 + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
    },
    play(name) {
      if (muted || !ac()) return;
      switch (name) {
        case 'pop': this._osc('sine', 420, 900, 0.01, 0.14, 0.5); this._osc('triangle', 900, 1400, 0.005, 0.08, 0.15); break;
        case 'tap': this._osc('sine', 700, 500, 0.005, 0.08, 0.35); break;
        case 'whoosh': this._nz(300, 2600, 1.2, 0.5, 0.45); break;
        case 'swoosh': this._nz(2400, 400, 1.4, 0.45, 0.4); break;
        case 'stamp': this._osc('sine', 160, 50, 0.005, 0.3, 1); this._nz(1800, 300, 0.8, 0.18, 0.5); this._osc('square', 90, 60, 0.005, 0.06, 0.12); break;
        case 'ding': this._osc('sine', 1046, 0, 0.005, 0.9, 0.4); this._osc('sine', 1568, 0, 0.005, 0.9, 0.25, 0.09); this._osc('sine', 2093, 0, 0.005, 1, 0.18, 0.18); break;
        case 'sparkle': [1318, 1568, 2093, 2637].forEach((f, i) => this._osc('sine', f, 0, 0.004, 0.35, 0.18, i * 0.06)); break;
        case 'buzz': this._osc('sawtooth', 190, 150, 0.01, 0.22, 0.12); this._osc('sawtooth', 160, 120, 0.01, 0.26, 0.1, 0.12); break;
        case 'scribble': for (let i = 0; i < 4; i++) this._nz(2600 + i * 300, 1800, 3, 0.09, 0.2, i * 0.08, 'highpass'); break;
        case 'marker': this._nz(3000, 2200, 2, 0.35, 0.22, 0, 'bandpass'); break;
        case 'plane': this._osc('sawtooth', 110, 130, 0.2, 1.4, 0.05); this._nz(500, 900, 0.6, 1.4, 0.12); break;
        case 'drum': this._osc('sine', 200, 60, 0.004, 0.2, 0.7); this._nz(4000, 2000, 1, 0.05, 0.2, 0, 'highpass'); break;
        case 'flip': this._nz(1200, 3000, 2, 0.12, 0.3); this._osc('sine', 500, 800, 0.004, 0.1, 0.2); break;
        case 'fanfare': [523, 659, 784, 1046].forEach((f, i) => { this._osc('triangle', f, 0, 0.01, 0.5, 0.25, i * 0.11); this._osc('sine', f * 2, 0, 0.01, 0.4, 0.08, i * 0.11); }); break;
      }
    },
  };

  /* ───────── Voice: ElevenLabs clips cut from one take ───────── */
  const Voice = {
    mode: 'none', buf: null, el: null, ready: null, _src: null,
    init(src) {
      const clips = window.VOICE_CLIPS || {};
      this.clips = clips.clips || {};
      this.ready = (async () => {
        try {
          let ab;
          if (window.VOICE_DATA) { const bin = atob(window.VOICE_DATA); ab = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) ab[i] = bin.charCodeAt(i); ab = ab.buffer; }
          else { const r = await fetch(src); if (!r.ok) throw new Error('no audio'); ab = await r.arrayBuffer(); }
          this._ab = ab; this.mode = 'webaudio';
        } catch (e) {
          /* file:// pages can't fetch: try a plain <audio> element, else speech synthesis */
          await new Promise(res => {
            const a = new Audio(); a.preload = 'auto'; a.src = src;
            a.addEventListener('canplaythrough', () => { this.el = a; this.mode = 'element'; res(); }, { once: true });
            a.addEventListener('error', () => { this.mode = 'tts'; res(); }, { once: true });
            setTimeout(() => { if (this.mode === 'none') { this.mode = 'tts'; } res(); }, 2500);
          });
        }
      })();
      return this.ready;
    },
    async _decode() {
      if (this.buf || !this._ab) return;
      const c = ac(); if (!c) return;
      this.buf = await new Promise((res, rej) => c.decodeAudioData(this._ab.slice(0), res, rej)).catch(() => null);
      if (!this.buf) this.mode = 'tts';
    },
    _unlock() { if (this.el && !this._unlocked) { this._unlocked = true; const v = this.el.volume; this.el.volume = 0; this.el.play().then(() => { this.el.pause(); this.el.volume = v; }).catch(() => {}); } },
    stop() {
      if (this._src) { try { this._src.stop(); } catch (e) {} this._src = null; }
      if (this.el) this.el.pause();
      (this._timers || []).forEach(clearTimeout); this._timers = [];
      cancelAnimationFrame(this._raf); if (this._onLevel) this._onLevel(0);
      if (window.speechSynthesis) speechSynthesis.cancel();
    },
    async play(key, o = {}) {
      const clip = this.clips[key]; if (!clip) return;
      this.stop(); if (muted) { o.onEnd && o.onEnd(); return; }
      await this.ready; if (this.mode === 'webaudio') await this._decode();
      const a = Math.max(0, clip.a - 0.06), dur = clip.b - clip.a + 0.28;
      this._onLevel = o.onLevel;
      if (clip.words && o.onWord) this._timers = clip.words.map((w, i) => setTimeout(() => o.onWord(i), Math.max(0, (w - a) * 1000)));
      if (this.mode === 'webaudio' && this.buf) {
        const c = ac(), s = c.createBufferSource(), an = c.createAnalyser(), g = c.createGain();
        an.fftSize = 512; s.buffer = this.buf; g.gain.value = 1.15; s.connect(g); g.connect(an); an.connect(master);
        s.start(0, a, dur); this._src = s;
        const data = new Uint8Array(an.fftSize);
        const tick = () => { an.getByteTimeDomainData(data); let m = 0; for (let i = 0; i < data.length; i++) m = Math.max(m, Math.abs(data[i] - 128)); o.onLevel && o.onLevel(Math.min(1, m / 52)); this._raf = requestAnimationFrame(tick); };
        if (o.onLevel) tick();
        return new Promise(r => { s.onended = () => { cancelAnimationFrame(this._raf); o.onLevel && o.onLevel(0); if (this._src === s) this._src = null; r(); }; });
      }
      if (this.mode === 'element' && this.el) {
        const el = this.el; el.currentTime = a;
        const p = el.play(); if (p) p.catch(() => {});
        const t0 = performance.now();
        const tick = () => { const ph = (performance.now() - t0) / 1000; o.onLevel && o.onLevel(Math.abs(Math.sin(ph * 17)) * 0.6 + 0.2); this._raf = requestAnimationFrame(tick); };
        if (o.onLevel) tick();
        return new Promise(r => { this._timers.push(setTimeout(() => { el.pause(); cancelAnimationFrame(this._raf); o.onLevel && o.onLevel(0); r(); }, dur * 1000)); });
      }
      /* browser TTS fallback */
      if (!window.speechSynthesis) return;
      return new Promise(r => {
        const u = new SpeechSynthesisUtterance(clip.text); u.lang = 'en-GB'; u.rate = 0.92;
        const v = speechSynthesis.getVoices().find(v => /en-GB/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^en/i.test(v.lang)); if (v) u.voice = v;
        const t0 = performance.now();
        const tick = () => { const ph = (performance.now() - t0) / 1000; o.onLevel && o.onLevel(Math.abs(Math.sin(ph * 15)) * 0.6); this._raf = requestAnimationFrame(tick); };
        if (o.onLevel) tick();
        let done = false; const fin = () => { if (done) return; done = true; cancelAnimationFrame(this._raf); o.onLevel && o.onLevel(0); r(); };
        u.onend = fin; u.onerror = fin; this._timers.push(setTimeout(fin, (clip.b - clip.a) * 1000 + 2500));
        speechSynthesis.speak(u);
      });
    },
  };

  /* ───────── FX: confetti + rings on one stage canvas ───────── */
  const FX = {
    parts: [],
    mount(stage) {
      const c = this.c = document.createElement('canvas'); c.className = 'fx-canvas'; c.width = W; c.height = H; stage.appendChild(c);
      this.ctx = c.getContext('2d');
      const loop = () => { this._step(); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    },
    colors: ['#FF5A4E', '#FFB72B', '#6CC04A', '#5EC2FF', '#8C6CF0', '#FF8FB1', '#ffffff'],
    confetti(x, y, n = 80, o = {}) {
      if (reduce) n = Math.round(n / 4);
      for (let i = 0; i < n; i++) {
        const a = (o.angle != null ? o.angle : -Math.PI / 2) + (Math.random() - 0.5) * (o.spread || Math.PI * 1.2), sp = (o.speed || 900) * (0.4 + Math.random() * 0.8);
        this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Math.random() * 6, vr: (Math.random() - 0.5) * 14, w: 10 + Math.random() * 12, h: 6 + Math.random() * 8, col: (o.colors || this.colors)[i % (o.colors || this.colors).length], shape: Math.random() < 0.25 ? 'star' : Math.random() < 0.5 ? 'circle' : 'rect', life: 0, max: 2 + Math.random() * 1.6, flip: Math.random() * 6 });
      }
    },
    ring(x, y, col = '#FFB72B', max = 260) { this.parts.push({ ring: true, x, y, col, life: 0, max: 0.7, R: max }); },
    _step() {
      const ctx = this.ctx; if (!ctx) return;
      const now = performance.now(), dt = Math.min(0.05, (now - (this._t || now)) / 1000); this._t = now;
      if (!this.parts.length) { if (this._dirty) { ctx.clearRect(0, 0, W, H); this._dirty = false; } return; }
      this._dirty = true; ctx.clearRect(0, 0, W, H);
      this.parts = this.parts.filter(p => {
        p.life += dt; if (p.life > p.max) return false;
        const k = p.life / p.max;
        if (p.ring) {
          ctx.strokeStyle = p.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 14 * (1 - k) + 2;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.R * (1 - Math.pow(1 - k, 3)), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; return true;
        }
        p.vy += 1500 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.flip += dt * 9;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.flip)); ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1; ctx.fillStyle = p.col;
        if (p.shape === 'rect') ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        else if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, p.h * 0.7, 0, Math.PI * 2); ctx.fill(); }
        else { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 5 : 12; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); }
        ctx.restore(); return true;
      });
    },
  };

  /* ───────── kinetic type ───────── */
  const Kinetic = {
    split(el, mode = 'chars') {
      if (!el || el._split) return el; el._split = true;
      const text = el.textContent; el.setAttribute('aria-label', text); el.textContent = '';
      let i = 0;
      text.split(/(\s+)/).forEach(word => {
        if (/^\s+$/.test(word)) { el.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'kw'; w.setAttribute('aria-hidden', 'true');
        if (mode === 'words') { w.textContent = word; w.style.setProperty('--i', i++); }
        else [...word].forEach(ch => { const s = document.createElement('span'); s.className = 'kc'; s.textContent = ch; s.style.setProperty('--i', i++); w.appendChild(s); });
        el.appendChild(w);
      });
      return el;
    },
  };

  /* ───────── transitions ───────── */
  const FLAGCOLS = ['#DE2910', '#FFB72B', '#ffffff', '#0039A6', '#009246', '#FF5A4E', '#1F2547'];
  const T = {
    /* flag stripes sweep across: cover, swap, uncover */
    async stripes(from, to, dir, x) {
      const n = 7, wrap = document.createElement('div'); wrap.className = 'tx-stripes';
      for (let i = 0; i < n; i++) { const d = document.createElement('i'); d.style.background = FLAGCOLS[(i + (x.i || 0)) % FLAGCOLS.length]; d.style.left = (i * 100 / n - 6) + '%'; wrap.appendChild(d); }
      x.layer.appendChild(wrap); SFX.play('whoosh');
      const bars = [...wrap.children], s = dir > 0 ? 1 : -1;
      await Promise.all(bars.map((b, i) => Tween(b, [{ transform: `translateY(${110 * s}%) skewX(-8deg)` }, { transform: 'translateY(0) skewX(-8deg)' }], { duration: 520, delay: i * 45, easing: EASE.inOut })));
      x.swap();
      await Promise.all(bars.map((b, i) => Tween(b, [{ transform: 'translateY(0) skewX(-8deg)' }, { transform: `translateY(${-110 * s}%) skewX(-8deg)` }], { duration: 560, delay: i * 45, easing: EASE.inOut })));
      wrap.remove();
    },
    /* passport-stamp iris from the tap point */
    async iris(from, to, dir, x) {
      const [cx, cy] = x.origin || [W / 2, H / 2];
      x.swap(); to.style.zIndex = 3; SFX.play('swoosh');
      const ring = document.createElement('div'); ring.className = 'tx-ring'; ring.style.left = cx + 'px'; ring.style.top = cy + 'px'; x.layer.appendChild(ring);
      Tween(ring, [{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(14)', opacity: 0 }], { duration: 950, easing: EASE.out }).then(() => ring.remove());
      await Tween(to, [{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(2300px at ${cx}px ${cy}px)` }], { duration: 900, easing: 'cubic-bezier(.7,0,.2,1)' });
      to.style.clipPath = ''; to.getAnimations().forEach(a => a.cancel()); to.style.zIndex = '';
    },
    /* passport page turn: the old page is peeled away with a moving fold shadow */
    async page(from, to, dir, x) {
      from.style.zIndex = 4; to.classList.add('is-active'); to.style.zIndex = 2; x.enterOnly();
      const fold = document.createElement('div'); fold.className = 'tx-fold'; x.layer.appendChild(fold);
      SFX.play('flip');
      const d = 900, s = dir > 0;
      const poly = p => s ? `polygon(0 0, ${p}% 0, ${p - 14}% 100%, 0 100%)` : `polygon(${100 - p}% 0, 100% 0, 100% 100%, ${114 - p}% 100%)`;
      const anim = from.animate([{ clipPath: poly(114) }, { clipPath: poly(0) }], { duration: d, easing: EASE.inOut, fill: 'forwards' });
      fold.animate([{ transform: `translateX(${s ? 2000 : -400}px) skewX(-7deg)`, opacity: 1 }, { transform: `translateX(${s ? -400 : 2000}px) skewX(-7deg)`, opacity: 0.6 }], { duration: d, easing: EASE.inOut, fill: 'forwards' });
      await anim.finished.catch(() => {});
      fold.remove(); x.swap(); from.style.clipPath = ''; from.getAnimations().forEach(a => a.cancel()); from.style.zIndex = ''; to.style.zIndex = '';
    },
    /* jelly blob fills the screen, then drains away */
    async blob(from, to, dir, x) {
      const b = document.createElement('div'); b.className = 'tx-blob'; b.style.background = x.color || '#FF5A4E'; x.layer.appendChild(b);
      const [cx, cy] = x.origin || [dir > 0 ? W * 0.85 : W * 0.15, H * 0.8];
      b.style.left = cx + 'px'; b.style.top = cy + 'px'; SFX.play('whoosh');
      await Tween(b, [{ transform: 'translate(-50%,-50%) scale(0) rotate(0deg)', borderRadius: '42% 58% 63% 37% / 41% 44% 56% 59%' }, { transform: 'translate(-50%,-50%) scale(1) rotate(120deg)', borderRadius: '58% 42% 37% 63% / 55% 38% 62% 45%' }], { duration: 640, easing: EASE.in });
      x.swap();
      const b2 = document.createElement('div'); b2.className = 'tx-blob tx-blob-2'; b2.style.background = '#FFB72B'; b2.style.left = cx + 'px'; b2.style.top = cy + 'px'; x.layer.insertBefore(b2, b);
      b2.style.transform = 'translate(-50%,-50%) scale(1)';
      await Tween(b, [{ transform: 'translate(-50%,-50%) scale(1) rotate(120deg)' }, { transform: `translate(${dir > 0 ? '-250%' : '150%'},-50%) scale(1.1) rotate(220deg)` }], { duration: 560, easing: EASE.inOut });
      await Tween(b2, [{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(${dir > 0 ? '-250%' : '150%'},-50%) scale(1.1)` }], { duration: 480, easing: EASE.inOut });
      b.remove(); b2.remove();
    },
    /* plate spin: the old slide shrinks into a spinning plate, the new one settles in */
    async plate(from, to, dir, x) {
      from.style.zIndex = 4; to.classList.add('is-active'); x.enterOnly(); SFX.play('swoosh');
      const a = from.animate([{ clipPath: 'circle(1200px at 50% 50%)', transform: 'scale(1) rotate(0deg)' }, { clipPath: 'circle(420px at 50% 50%)', transform: 'scale(.9) rotate(0deg)', offset: 0.45 }, { clipPath: 'circle(0px at 50% 50%)', transform: `scale(.2) rotate(${dir > 0 ? 200 : -200}deg)` }], { duration: 1000, easing: EASE.inOut, fill: 'forwards' });
      Tween(to, [{ transform: 'scale(1.18)', filter: 'blur(10px) saturate(1.4)' }, { transform: 'scale(1)', filter: 'blur(0) saturate(1)' }], { duration: 1100, easing: EASE.out }).then(() => { to.getAnimations().forEach(a => a.cancel()); });
      await a.finished.catch(() => {});
      x.swap(); from.getAnimations().forEach(a => a.cancel()); from.style.zIndex = '';
    },
    cut(from, to, dir, x) { x.swap(); return Promise.resolve(); },
  };

  /* ───────── the deck ───────── */
  const Deck = {
    i: -1, busy: false, transitions: T,
    start(o = {}) {
      this.o = o; this.scenes = o.scenes || {};
      this.stage = $('#stage'); this.slides = $$('.slide', this.stage);
      this.layer = document.createElement('div'); this.layer.className = 'tx-layer'; this.stage.appendChild(this.layer);
      FX.mount(this.stage);
      this._fit(); addEventListener('resize', () => this._fit());
      this._chrome(); this._guards();
      this.slides.forEach(s => { const sc = this.scenes[s.dataset.id]; if (sc && sc.init) sc.init(s); });
      const q = new URLSearchParams(location.search), s0 = Math.max(0, Math.min(this.slides.length - 1, (+q.get('s') || 1) - 1));
      this._show(s0, 1, true);
    },
    _fit() {
      const k = Math.min(innerWidth / W, innerHeight / H);
      this.scale = k;
      this.stage.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
    },
    toStage(e) { const r = this.stage.getBoundingClientRect(); return [(e.clientX - r.left) / this.scale, (e.clientY - r.top) / this.scale]; },
    _chrome() {
      const nav = $('#nav');
      if (!nav) return;
      const dots = $('.dots', nav);
      this.slides.forEach((s, i) => { const b = document.createElement('button'); b.className = 'dot'; b.setAttribute('aria-label', 'Slide ' + (i + 1)); b.innerHTML = `<span>${s.dataset.dot || i + 1}</span>`; b.onclick = e => this.go(i, { origin: this.toStage(e) }); dots.appendChild(b); });
      $('.prev', nav).onclick = () => this.prev(); $('.next', nav).onclick = e => this.next({ origin: this.toStage(e) });
      const snd = $('.sound', nav); if (snd) snd.onclick = () => { muted = !muted; snd.classList.toggle('off', muted); if (muted) Voice.stop(); };
      const fs = $('.full', nav); if (fs) fs.onclick = () => { const d = document.documentElement; if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); else (document.exitFullscreen || (() => {})).call(document); };
      addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); this.next(); }
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); this.prev(); }
      });
      /* swipe on empty background only */
      let sx = null, sy = 0;
      this.stage.addEventListener('pointerdown', e => { sx = e.target.closest('button,.tap,.drag,food-rice,food-fish,food-paella,food-sushi,chubby-penguin,canvas') ? null : e.clientX; sy = e.clientY; });
      this.stage.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx; if (Math.abs(dx) > 90 && Math.abs(e.clientY - sy) < 120) dx < 0 ? this.next() : this.prev(); sx = null; });
    },
    _guards() {
      ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
      document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
      let lastEnd = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastEnd < 320) e.preventDefault(); lastEnd = n; }, { passive: false });
    },
    next(o) { if (this.i < this.slides.length - 1) this.go(this.i + 1, o); },
    prev(o) { if (this.i > 0) this.go(this.i - 1, o); },
    go(i, o = {}) { if (i === this.i || this.busy) return; this._show(i, i > this.i ? 1 : -1, false, o); },
    async _show(i, dir, instant, o = {}) {
      const from = this.slides[this.i], to = this.slides[i], prevI = this.i;
      this.busy = true; Voice.stop();
      const leaveSc = from && this.scenes[from.dataset.id], enterSc = this.scenes[to.dataset.id];
      if (leaveSc && leaveSc.leave) leaveSc.leave(from);
      this.i = i;
      $$('.dot').forEach((d, k) => { d.classList.toggle('on', k === i); d.classList.toggle('done', k < i); });
      document.body.dataset.slide = to.dataset.id;
      let entered = false;
      const enter = () => { if (entered) return; entered = true; to.classList.add('is-active'); to.classList.remove('is-leaving'); if (enterSc && enterSc.enter) enterSc.enter(to, { dir }); };
      const ctx = {
        layer: this.layer, origin: o.origin, i, color: to.dataset.color,
        enterOnly: () => enter(),
        swap: () => { if (from) { from.classList.remove('is-active'); from.classList.remove('is-leaving'); } enter(); },
      };
      if (instant || !from) { enter(); }
      else {
        from.classList.add('is-leaving');
        const name = o.transition || (dir > 0 ? to.dataset.transition : from.dataset.transition) || 'stripes';
        try { await (T[reduce ? 'cut' : name] || T.stripes)(from, to, dir, ctx); } catch (e) { ctx.swap(); }
        from.classList.remove('is-active', 'is-leaving');
        if (leaveSc && leaveSc.after) leaveSc.after(from);
      }
      $('#nav') && $('#nav').classList.toggle('first', i === 0);
      $('#nav') && $('#nav').classList.toggle('last', i === this.slides.length - 1);
      this.busy = false;
      if (prevI === -1 && o.done) o.done();
    },
  };

  root.Deck = Deck; root.SFX = SFX; root.Voice = Voice; root.FX = FX; root.Kinetic = Kinetic; root.Tween = Tween; root.EASE = EASE; root.wait = wait;
  root.$ = $; root.$$ = $$;
  Object.defineProperty(root, 'deckMuted', { get: () => muted });
})(window);
