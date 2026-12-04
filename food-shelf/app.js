/* On the shelf! — deck runtime: stage fit, audio, particles, transitions, slides */
(function () {
  const { FOODS, CATS, byId } = FoodArt;
  const CATK = ['dairy', 'meat', 'fruit', 'vegetable'];
  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, cls, html, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const stage = $('#stage');
  let SCALE = 1;

  /* ================= stage fit + gesture lock ================= */
  function fit() {
    SCALE = Math.min(innerWidth / 1600, innerHeight / 1120);
    stage.style.transform = `translate(${-800 * SCALE}px,${-560 * SCALE}px) scale(${SCALE})`;
    FX.resize();
  }
  const toStage = (e) => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) / SCALE, y: (e.clientY - r.top) / SCALE }; };
  const rel = (el) => { const r = stage.getBoundingClientRect(), b = el.getBoundingClientRect(); return { x: (b.left - r.left) / SCALE, y: (b.top - r.top) / SCALE, w: b.width / SCALE, h: b.height / SCALE }; };
  ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

  /* ================= audio: ElevenLabs voice + synth sfx ================= */
  const Audio = {
    ctx: null, bufs: {}, muted: false, ready: null,
    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.gain.value = .9; this.out.connect(this.ctx.destination);
        const b = this.ctx.createBuffer(1, 1, 22050), s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.out); s.start(0);
        this.ready = this.decode();
      }
      if (this.ctx.state !== 'running') this.ctx.resume();
    },
    async decode() {
      const data = window.FOOD_AUDIO || {};
      await Promise.all(Object.keys(data).map(async (k) => {
        try {
          const bin = atob(data[k].b64), u = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          this.bufs[k] = await new Promise((res, rej) => this.ctx.decodeAudioData(u.buffer, res, rej));
        } catch (e) { console.warn('audio', k, e); }
      }));
    },
    // one voice channel: a new clip stops the previous one; the promise resolves
    // true when the clip played to the end, false if it was interrupted
    say(name, rig) {
      const d = (window.FOOD_AUDIO || {})[name]; if (!d) return Promise.resolve(false);
      this.stopVoice();
      const token = this.vtok = (this.vtok || 0) + 1;
      return new Promise((res) => {
        this.vres = res;
        const go = () => {
          if (token !== this.vtok) return;
          this.vrig = rig || null; if (rig) rig.talk(d.env, 50);
          const done = () => { if (token !== this.vtok) return; this.voice = null; this.vres = null; res(true); };
          if (this.muted || !this.ctx || !this.bufs[name]) { this.vt = setTimeout(done, d.dur * 1000 + 60); return; }
          const s = this.ctx.createBufferSource(); s.buffer = this.bufs[name]; s.connect(this.out);
          s.onended = done; this.voice = s; s.start();
        };
        if (this.ctx && !this.bufs[name] && this.ready) this.ready.then(go); else go();
      });
    },
    stopVoice() {
      this.vtok = (this.vtok || 0) + 1;
      if (this.voice) { const v = this.voice; this.voice = null; v.onended = null; try { v.stop(); } catch (e) {} }
      clearTimeout(this.vt);
      if (this.vrig) { this.vrig.env = null; this.vrig = null; }
      if (this.vres) { const r = this.vres; this.vres = null; r(false); }
    },
    tone(f0, f1, dur, type = 'sine', vol = .2, delay = 0) {
      if (this.muted || !this.ctx) return;
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay;
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + .05);
    },
    noise(dur = .4, f0 = 300, f1 = 3000, vol = .16) {
      if (this.muted || !this.ctx) return;
      const c = this.ctx, n = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
      s.buffer = n; f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .4); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.out); s.start(t);
    },
    sfx(k) {
      if (k === 'pop') this.tone(420, 1100, .1, 'sine', .22);
      if (k === 'tick') this.tone(1300, 900, .05, 'triangle', .08);
      if (k === 'land') this.tone(170, 55, .16, 'sine', .3);
      if (k === 'whoosh') this.noise(.42, 250, 2800, .14);
      if (k === 'swoosh') this.noise(.3, 3000, 400, .1);
      if (k === 'ding') [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f * 1.003, .55, 'triangle', .16, i * .07));
      if (k === 'buzz') { this.tone(200, 140, .22, 'square', .05); this.tone(190, 130, .22, 'square', .05, .2); }
      if (k === 'fanfare') [[523, 0], [659, .12], [784, .24], [1047, .38], [784, .55], [1047, .68]].forEach(([f, d]) => this.tone(f, f, .5, 'triangle', .15, d));
      if (k === 'boing') this.tone(180, 520, .22, 'sine', .2);
    },
  };
  addEventListener('pointerdown', () => Audio.unlock(), true);

  /* ================= particles ================= */
  const FX = {
    cv: $('#fx'), ps: [], rainUntil: 0, k: 1,
    resize() { this.k = Math.min(2, (devicePixelRatio || 1) * SCALE * 1.2); this.cv.width = 1600 * this.k; this.cv.height = 1120 * this.k; this.cx = this.cv.getContext('2d'); },
    burst(x, y, colors, n = 40, power = 1, kinds = ['rect', 'circle', 'star']) {
      for (let i = 0; i < n; i++) {
        const a = rand(-Math.PI, 0) + rand(-.4, .4), sp = rand(300, 900) * power;
        this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 200 * power, r: rand(0, 6), vr: rand(-12, 12), w: rand(10, 22), h: rand(6, 12),
          c: colors[i % colors.length], k: kinds[i % kinds.length], life: rand(1.4, 2.4), age: 0, wob: rand(0, 6), g: 1400 });
      }
    },
    sparkle(x, y, n = 10, color = '#ffcf4a') {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, sp = rand(120, 300);
        this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 0, vr: rand(-4, 4), w: rand(14, 26), h: 0, c: color, k: 'spark', life: .7, age: 0, wob: 0, g: 0 });
      }
    },
    rain(sec) { this.rainUntil = performance.now() + sec * 1000; },
    update(dt) {
      if (performance.now() < this.rainUntil) for (let i = 0; i < 3; i++)
        this.ps.push({ x: rand(0, 1600), y: -20, vx: rand(-60, 60), vy: rand(100, 300), r: rand(0, 6), vr: rand(-8, 8), w: rand(10, 20), h: rand(6, 12),
          c: ['#3d8bfd', '#f0505f', '#ff9f1c', '#2fb36d', '#ffcf4a', '#b06cf0'][i * 2 % 6 + (Math.random() < .5 ? 1 : 0)], k: Math.random() < .3 ? 'circle' : 'rect', life: 6, age: 0, wob: rand(0, 6), g: 120, drag: true });
      const c = this.cx; if (!c) return;
      c.setTransform(this.k, 0, 0, this.k, 0, 0); c.clearRect(0, 0, 1600, 1120);
      this.ps = this.ps.filter(p => (p.age += dt) < p.life && p.y < 1200);
      for (const p of this.ps) {
        p.vy += p.g * dt; if (p.drag) { p.vx *= .99; p.vy = Math.min(p.vy, 320); } else { p.vx *= .985; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.wob += dt * 9;
        const fade = Math.min(1, (p.life - p.age) * 2.5);
        c.save(); c.globalAlpha = fade; c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c;
        if (p.k === 'rect') { c.scale(Math.cos(p.wob), 1); c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
        else if (p.k === 'circle') { c.beginPath(); c.arc(0, 0, p.h * .7, 0, 7); c.fill(); }
        else { const s = p.k === 'spark' ? p.w * (1 - p.age / p.life) : p.w * .6; star(c, s); c.fill(); if (p.k !== 'spark') { c.strokeStyle = '#3a2440'; c.lineWidth = 2.5; c.stroke(); } }
        c.restore();
      }
    },
  };
  function star(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); }

  /* ================= background doodles (parallax) ================= */
  (function doodles() {
    const box = $('#doodles');
    const shapes = [
      c => `<path d="M30 6 L36 24 L54 24 L40 35 L45 53 L30 42 L15 53 L20 35 L6 24 L24 24Z" fill="${c}"/>`,
      c => `<path d="M6 34 Q18 10 30 34 T54 34" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`,
      c => `<circle cx="30" cy="30" r="15" fill="none" stroke="${c}" stroke-width="7"/>`,
      c => `<path d="M30 10 V50 M10 30 H50" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`,
      c => `<path d="M30 50 C6 34 10 10 30 22 C50 10 54 34 30 50Z" fill="${c}"/>`,
      c => `<circle cx="30" cy="30" r="9" fill="${c}"/>`,
    ];
    const cols = ['#3d8bfd', '#f0505f', '#ff9f1c', '#2fb36d', '#ffcf4a', '#b06cf0'];
    const spots = [[60, 260], [1500, 220], [720, 120], [1180, 1000], [380, 1040], [40, 700], [1540, 640], [950, 520], [260, 520], [1350, 420], [600, 900], [1020, 60], [180, 90], [1450, 900]];
    spots.forEach(([x, y], i) => {
      const d = h('div', 'doodle', `<svg viewBox="0 0 60 60">${shapes[i % shapes.length](cols[i % cols.length])}</svg>`, box);
      d.style.cssText = `left:${x}px;top:${y}px;--d:${7 + i % 5}s;--r0:${-20 + i * 7}deg;--r1:${10 + i * 5}deg;animation-delay:${-i}s;transform:scale(${.6 + (i % 3) * .25})`;
    });
    addEventListener('pointermove', e => { const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5; box.style.transform = `translate(${nx * -36}px,${ny * -26}px)`; });
  })();

  /* ================= characters ================= */
  function makeChar(id, parent, x, y, size, slide) {
    const d = h('div', 'char', FoodArt.svg(id), parent);
    d.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    const rig = new Rig(d.firstElementChild); rig.slide = slide;
    return { el: d, rig, id, f: byId[id] };
  }
  const hop = (c, word = true) => { c.rig.jump(.8).express('joy', 1.2); Audio.sfx('boing'); if (word) Audio.say(c.id, c.rig); };

  /* ================= kinetic type ================= */
  function kin(el, text, { colors, delay = 0, stagger = 45, from = 'drop', wave = false } = {}) {
    el.innerHTML = '';
    const spans = [...text].map((ch, i) => {
      const k = h('span', 'k', null, el); const ki = h('span', 'ki', ch === ' ' ? '&nbsp;' : ch, k);
      ki.style.setProperty('--i', i); if (colors) k.style.setProperty('--c', colors[i % colors.length]);
      return k;
    });
    if (wave) el.classList.add('wave');
    spans.forEach((k, i) => {
      const r = rand(-40, 40);
      const kf = from === 'drop' ? [{ transform: `translateY(-260px) rotate(${r}deg) scale(.4)`, opacity: 0 }, { transform: 'none', opacity: 1 }]
        : from === 'pop' ? [{ transform: `scale(0) rotate(${r}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }]
          : [{ transform: `translateY(90px) scale(1,.3)`, opacity: 0 }, { transform: 'none', opacity: 1 }];
      anim(k, kf, { duration: 820, delay: delay + i * stagger, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    });
    return spans;
  }

  /* WAAPI with per-slide bookkeeping so re-entering a slide replays cleanly */
  let animBin = [];
  function anim(el, kf, o) { const a = el.animate(kf, Object.assign({ fill: 'both' }, o)); animBin.push(a); return a; }
  const timers = []; const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  function resetSlideFx() { animBin.forEach(a => a.cancel()); animBin = []; timers.splice(0).forEach(clearTimeout); }

  /* ================= transitions ================= */
  const tx = $('#tx');
  const TXC = ['#f0505f', '#fff6e9', '#3d8bfd', '#fff6e9', '#ff9f1c', '#fff6e9', '#2fb36d', '#fff6e9', '#f0505f', '#fff6e9'];
  let txChar = null;
  async function cover(type, origin) {
    tx.innerHTML = '';
    Audio.sfx('whoosh');
    if (type === 'shutter') {
      const st = TXC.map((c, i) => { const s = h('div', 'st', null, tx); s.style.cssText = `left:${i * 160}px;width:164px;background:${c}`; return s; });
      await Promise.all(st.map((s, i) => s.animate([{ transform: 'translateY(-112%)' }, { transform: 'translateY(0)' }], { duration: 460, delay: i * 28, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'both' }).finished));
    } else {
      const R = Math.hypot(1600, 1120) + 60, { x, y } = origin;
      const rings = ['#3d8bfd', '#ff9f1c', '#f0505f', '#2fb36d', '#fff6e9'].map((c, i) => {
        const r = h('div', 'ring', null, tx);
        r.style.cssText = `left:${x - R}px;top:${y - R}px;width:${2 * R}px;height:${2 * R}px;background:${c};border:5px solid #3a2440`;
        return r;
      });
      await Promise.all(rings.map((r, i) => r.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 560, delay: i * 70, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }).finished));
    }
    // mascot pops in the middle of the cover
    const f = FOODS[Math.floor(Math.random() * 12)];
    const logo = h('div', 'logo', null, tx); txChar = makeChar(f.id, logo, 0, 0, 300, 'tx'); txChar.el.style.position = 'absolute';
    logo.animate([{ transform: 'scale(0) rotate(-30deg)' }, { transform: 'scale(1) rotate(0)' }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'both' });
    txChar.rig.express('joy', 2).jump(.7);
    await wait(260);
  }
  async function reveal(type) {
    const logo = $('.logo', tx);
    if (logo) logo.animate([{ transform: 'scale(1)' }, { transform: 'scale(0) rotate(30deg)' }], { duration: 260, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'both' });
    await wait(120);
    Audio.sfx('swoosh');
    if (type === 'shutter') {
      const st = [...tx.querySelectorAll('.st')];
      await Promise.all(st.map((s, i) => s.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(112%)' }], { duration: 460, delay: i * 28, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'both' }).finished));
    } else {
      const rings = [...tx.querySelectorAll('.ring')].reverse();
      await Promise.all(rings.map((r, i) => {
        r.style.transformOrigin = `${800 - parseFloat(r.style.left)}px ${560 - parseFloat(r.style.top)}px`;
        return r.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 520, delay: i * 60, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }).finished;
      }));
    }
    if (txChar) { txChar.rig.destroy(); txChar = null; }
    tx.innerHTML = '';
  }

  /* ================= navigation ================= */
  const slides = [];
  let cur = -1, busy = false;
  const dots = $('#dots');
  async function go(i, origin) {
    if (busy || i < 0 || i >= slides.length || i === cur) return;
    busy = true;
    const next = slides[i];
    if (cur >= 0) await cover(next.el.dataset.tx, origin || { x: 1530, y: 1050 });
    if (cur >= 0) { slides[cur].el.classList.remove('on'); slides[cur].leave && slides[cur].leave(); }
    resetSlideFx(); Audio.stopVoice();
    cur = i; next.el.classList.add('on');
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    $('#next').classList.remove('pulse');
    next.enter();
    if (tx.children.length) await reveal(next.el.dataset.tx);
    busy = false;
  }
  function nextStep() { if (busy) return; const s = slides[cur]; if (s.next && s.next()) return; go(cur + 1, { x: 1530, y: 1050 }); }
  function prevStep() { if (busy) return; const s = slides[cur]; if (s.prev && s.prev()) return; go(cur - 1, { x: 70, y: 1050 }); }
  $('#next').addEventListener('click', () => { Audio.sfx('tick'); nextStep(); });
  $('#prev').addEventListener('click', () => { Audio.sfx('tick'); prevStep(); });
  addEventListener('keydown', e => { if (['ArrowRight', 'PageDown', ' '].includes(e.key)) nextStep(); if (['ArrowLeft', 'PageUp'].includes(e.key)) prevStep(); });
  $('#snd').addEventListener('click', () => { Audio.muted = !Audio.muted; $('#snd').classList.toggle('off', Audio.muted); });

  /* ================= SLIDE 0 — title ================= */
  slides.push((() => {
    const el = $('#s0');
    const aw = ['#f0505f', '#fffaf2', '#3d8bfd', '#fffaf2', '#ff9f1c', '#fffaf2', '#2fb36d', '#fffaf2'];
    el.innerHTML = `
      <svg class="awning" viewBox="0 0 1600 150">${Array.from({ length: 16 }, (_, i) => `<g class="flap" style="--i:${i}"><path d="M${i * 100} 0 H${i * 100 + 100} V96 A50 30 0 0 1 ${i * 100} 96Z" fill="${aw[i % 8]}" stroke="#3a2440" stroke-width="4"/></g>`).join('')}
        <rect x="-10" y="0" width="1620" height="22" fill="#6b5470" stroke="#3a2440" stroke-width="4"/></svg>
      <div class="tag">Fun at school</div>
      <div class="big"><div class="l1"></div><div class="l2"></div></div>
      <div class="ask">What kind of food: <span class="pill" style="--c:var(--dairy);--cd:var(--dairy-d)">dairy</span>, <span class="pill" style="--c:var(--meat);--cd:var(--meat-d)">meat</span>, <span class="pill" style="--c:var(--fruit);--cd:var(--fruit-d)">fruit</span> or <span class="pill" style="--c:var(--veg);--cd:var(--veg-d)">vegetable</span>? <br>Read and say.</div>
      <div class="btn go" style="left:150px;top:930px">Let's go! <span class="play"></span></div>
      <div class="shelfunit"><div class="backwall"></div><div class="side" style="left:-14px"></div><div class="side" style="right:-14px"></div></div>
      <div class="tapme" style="left:1010px;top:1052px"><svg class="hand" viewBox="0 0 50 50"><path d="M18 46 C10 40 6 32 10 28 C13 26 16 28 18 31 L18 10 C18 6 24 6 24 10 L24 22 C24 18 30 18 30 22 L30 24 C30 20 36 20 36 24 L36 26 C36 22 42 22 42 27 L42 36 C42 42 38 46 34 46Z" fill="#fff" stroke="#3a2440" stroke-width="3" stroke-linejoin="round"/></svg>Tap the food!</div>`;
    const unit = $('.shelfunit', el);
    const ROWS = [230, 480, 730];
    ROWS.forEach(y => { const p = h('div', 'plank', null, unit); p.style.top = y + 'px'; });
    const chars = FOODS.map((f, i) => {
      const row = Math.floor(i / 4), col = i % 4, x = 40 + col * 165, y = ROWS[row] - 140;
      const c = makeChar(f.id, unit, x, y, 150, 0);
      const t = h('div', 'ptag', f.n, unit); t.style.cssText = `left:${x + 49}px;top:${ROWS[row] + 50}px;--dl:${-i * .3}s`;
      c.el.addEventListener('pointerdown', () => hop(c));
      return c;
    });
    $('.go', el).addEventListener('click', () => { Audio.sfx('pop'); go(1, { x: 360, y: 984 }); });
    const pal = ['#3d8bfd', '#ff9f1c', '#f0505f', '#2fb36d', '#ffcf4a', '#b06cf0'];
    return {
      el,
      enter() {
        [...el.querySelectorAll('.flap')].forEach((f, i) => anim(f.firstElementChild, [{ transform: 'translateY(-170px)' }, { transform: 'none' }], { duration: 700, delay: 100 + i * 35, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
        anim($('.tag', el), [{ transform: 'rotate(-40deg) scale(0)' }, { transform: 'rotate(-4deg) scale(1)' }], { duration: 700, delay: 350, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        kin($('.l1', el), 'On the', { colors: pal, delay: 450, wave: true });
        kin($('.l2', el), 'shelf!', { colors: pal.slice(2).concat(pal), delay: 700, wave: true });
        anim($('.ask', el), [{ transform: 'translateY(80px) rotate(3deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: 1000, easing: 'cubic-bezier(.16,1,.3,1)' });
        [...el.querySelectorAll('.pill')].forEach((p, i) => anim(p, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 600, delay: 1250 + i * 120, easing: 'cubic-bezier(.34,1.56,.64,1)' }));
        const b = $('.go', el); b.classList.remove('breathe');
        anim(b, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 700, delay: 1700, easing: 'cubic-bezier(.34,1.56,.64,1)' }).finished.then(() => b.classList.add('breathe'));
        anim(unit, [{ transform: 'translateX(900px) rotate(6deg)' }, { transform: 'none' }], { duration: 900, delay: 200, easing: 'cubic-bezier(.16,1,.3,1)' });
        [...el.querySelectorAll('.ptag')].forEach((t, i) => anim(t, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 900 + i * 90 }));
        anim($('.tapme', el), [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 2600 });
        chars.forEach((c, i) => {
          c.el.style.visibility = 'hidden';
          later(900 + i * 110, () => { c.el.style.visibility = ''; c.rig.drop(700 + rand(0, 200)); });
          c.rig.onLand = (v) => { if (v > 300) { Audio.sfx('land'); FX.burst(rel(c.el).x + 75, rel(c.el).y + 140, ['#fff6e9', '#e9d3b4'], 6, .25, ['circle']); } };
        });
        later(2900, () => chars.forEach((c, i) => later(i * 70, () => c.rig.wave(1.1))));
      },
    };
  })());

  /* ================= SLIDE 1 — four kinds of food (hanging signs) ================= */
  slides.push((() => {
    const el = $('#s1');
    el.innerHTML = `<div class="h-title" style="position:absolute;left:0;right:0;top:44px"></div><div class="rail"></div>
      <div class="hint"><svg class="hand" style="vertical-align:middle;width:44px;height:44px" viewBox="0 0 50 50"><path d="M18 46 C10 40 6 32 10 28 C13 26 16 28 18 31 L18 10 C18 6 24 6 24 10 L24 22 C24 18 30 18 30 22 L30 24 C30 20 36 20 36 24 L36 26 C36 22 42 22 42 27 L42 36 C42 42 38 46 34 46Z" fill="#fff" stroke="#3a2440" stroke-width="3"/></svg> Tap a sign, <b>listen</b> and <b>say</b>.</div>`;
    const signs = CATK.map((k, i) => {
      const C = CATS[k];
      const s = h('div', 'sign', `<svg class="ropes" viewBox="0 0 320 110"><g stroke="#3a2440" stroke-width="5" fill="none" stroke-linecap="round"><path d="M70 8 L70 102"/><path d="M250 8 L250 102"/></g>
          <circle cx="70" cy="10" r="10" fill="#9aa3b5" stroke="#3a2440" stroke-width="4"/><circle cx="250" cy="10" r="10" fill="#9aa3b5" stroke="#3a2440" stroke-width="4"/></svg>
        <div class="card" style="--c:${C.color}"><div class="disc">${FoodArt.icon(k)}</div><div class="lbl">${C.label}</div><div class="ear">${[0, 1, 2, 3, 4].map(j => `<i style="--j:${j}"></i>`).join('')}</div></div>`, el);
      s.style.left = (80 + i * 373) + 'px';
      const st = { s, k, a: { x: 0, v: 0 }, y: { x: -900, v: 0 }, live: false };
      s.addEventListener('pointerdown', (e) => {
        st.a.v += (e.offsetX > 160 ? -1 : 1) * 90; Audio.sfx('pop'); Audio.say(k);
        const d = $('.disc', s); d.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25) rotate(-8deg)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        const r = rel(d); FX.sparkle(r.x + r.w / 2, r.y + r.h / 2, 12, C.color);
      });
      return st;
    });
    let raf = 0;
    function loop(dt) {
      for (const st of signs) if (st.live) {
        st.a.v += (-st.a.x * 40 - st.a.v * 1.6) * dt; st.a.x += st.a.v * dt;
        st.y.v += ((0 - st.y.x) * 140 - st.y.v * 12) * dt; st.y.x += st.y.v * dt;
        st.s.style.transform = `translateY(${st.y.x.toFixed(1)}px) rotate(${st.a.x.toFixed(2)}deg)`;
      }
    }
    return {
      el, loop,
      enter() {
        kin($('.h-title', el), 'Four kinds of food', { delay: 200, stagger: 30, from: 'rise' });
        anim($('.rail', el), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 700, delay: 150, easing: 'cubic-bezier(.16,1,.3,1)' });
        signs.forEach((st, i) => { st.live = false; st.s.style.transform = 'translateY(-900px)'; st.y = { x: -900, v: 0 }; st.a = { x: 0, v: 0 };
          later(450 + i * 170, () => { st.live = true; st.a.v = (i % 2 ? 1 : -1) * 60; });
          later(900 + i * 170, () => Audio.sfx('land')); });
        anim($('.hint', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 1600 });
      },
    };
  })());

  /* ================= SLIDE 2 — read & say (the exercise) ================= */
  slides.push((() => {
    const el = $('#s2');
    el.innerHTML = `
      <div class="film"></div>
      <div class="spot"><div class="cone"></div>
        <svg class="podium" viewBox="0 0 480 120"><ellipse cx="240" cy="70" rx="230" ry="44" fill="#6b5470" stroke="#3a2440" stroke-width="5"/>
          <ellipse cx="240" cy="54" rx="230" ry="44" fill="#fff" stroke="#3a2440" stroke-width="5"/><ellipse cx="240" cy="54" rx="190" ry="30" fill="#ffe9a8"/>
          <ellipse class="ring" cx="240" cy="54" rx="190" ry="30" fill="none" stroke="#ffcf4a" stroke-width="6"/></svg>
        <div class="bigchar"></div>
        <div class="badge">1</div>
        <div class="listen"><svg viewBox="0 0 40 40"><path d="M6 15 H13 L22 7 V33 L13 25 H6Z" fill="#3a2440"/><g fill="none" stroke="#3a2440" stroke-width="3.5" stroke-linecap="round"><path d="M27 14 Q31 20 27 26"/><path d="M31 10 Q38 20 31 30"/></g></svg></div>
        <div class="word"></div>
      </div>
      <div class="board"><div class="q">What kind of food is it?</div>
        <div class="sentence"><span class="n">1</span><span class="w">yogurt</span><span>–</span><span class="blank"></span></div>
        <div class="choices">${CATK.map(k => `<div class="choice" data-k="${k}" style="--c:${CATS[k].color}">${FoodArt.icon(k)}<span>${k}</span></div>`).join('')}</div>
      </div>`;
    const film = $('.film', el), stageBox = $('.bigchar', el), word = $('.word', el), badge = $('.badge', el), blank = $('.blank', el);
    const thumbs = FOODS.map((f, i) => { const t = h('div', 'thumb', `<span class="no">${f.n}</span>` + FoodArt.svg(f.id), film); t.style.setProperty('--c', CATS[f.cat].color); t.style.setProperty('--cl', CATS[f.cat].light); t.addEventListener('click', () => { Audio.sfx('tick'); show(i); }); return t; });
    const done = new Array(12).fill(false);
    let idx = 0, ch = null, lock = false;
    function show(i, dir = 1) {
      if (i === idx && ch) return;
      dir = i >= idx ? 1 : -1; idx = i;
      const f = FOODS[i];
      if (ch) { const o = ch; o.rig.jump(.6); Audio.sfx('swoosh'); o.el.animate([{ transform: 'none' }, { transform: `translate(${-dir * 900}px,-120px) rotate(${-dir * 40}deg)` }], { duration: 520, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'both' }).finished.then(() => { o.rig.destroy(); o.el.remove(); }); }
      const c = ch = makeChar(f.id, stageBox, 0, 0, 400, 2);
      c.rig.drop(900);
      c.rig.onLand = (v) => {
        if (v < 300) return;
        Audio.sfx('land'); const ring = $('.podium .ring', el);
        ring.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 0 }], { duration: 600, easing: 'ease-out' });
        FX.burst(440, 760, ['#fff', '#ffe9a8', '#ffcf4a'], 14, .45, ['circle', 'star']);
        later(220, () => Audio.say(f.id, c.rig));
        kin(word, f.word, { delay: 0, stagger: 50, from: 'pop' });
      };
      c.el.addEventListener('pointerdown', () => hop(c));
      word.innerHTML = '';
      badge.animate([{ transform: 'scale(1)' }, { transform: 'scale(0,1)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-in-out' });
      setTimeout(() => (badge.textContent = f.n), 210);
      $('.sentence .n', el).textContent = f.n; $('.sentence .w', el).textContent = f.word;
      $('.sentence', el).animate([{ transform: 'translateX(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.16,1,.3,1)' });
      setBlank(done[i] ? f.cat : null);
      [...el.querySelectorAll('.choice')].forEach(b => b.classList.toggle('dim', done[i] && b.dataset.k !== f.cat));
      thumbs.forEach((t, k) => t.classList.toggle('cur', k === i));
      $('#next').classList.toggle('pulse', done[i]);
    }
    function setBlank(cat) {
      blank.classList.toggle('filled', !!cat); blank.textContent = cat || '';
      if (cat) { blank.style.setProperty('--c', CATS[cat].color); blank.style.setProperty('--cd', CATS[cat].dark); }
    }
    [...el.querySelectorAll('.choice')].forEach(b => b.addEventListener('click', async () => {
      const k = b.dataset.k, f = FOODS[idx];
      if (lock) return;
      if (done[idx]) { Audio.say(k); return; }
      if (k !== f.cat) {
        Audio.sfx('buzz'); ch.rig.shake();
        b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-18px) rotate(-2deg)' }, { transform: 'translateX(16px) rotate(2deg)' }, { transform: 'translateX(-10px)' }, { transform: 'none' }], { duration: 450 });
        later(350, () => Audio.say('try-again', ch.rig));
        return;
      }
      lock = true; done[idx] = true;
      Audio.sfx('ding');
      // the label flies from the button into the blank
      const a = rel($('span', b)), z = rel(blank), fly = h('div', 'fly', k, stage);
      fly.style.setProperty('--c', CATS[k].color); fly.style.setProperty('--cd', CATS[k].dark);
      fly.style.left = a.x + 'px'; fly.style.top = (a.y - 14) + 'px';
      const dx = z.x - a.x, dy = z.y - (a.y - 14);
      await fly.animate([{ transform: 'none' }, { transform: `translate(${dx * .5}px,${dy * .5 - 160}px) rotate(-12deg) scale(1.2)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px)` }], { duration: 620, easing: 'cubic-bezier(.45,0,.25,1)' }).finished;
      fly.remove(); setBlank(k);
      blank.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      FX.sparkle(z.x + z.w / 2, z.y + z.h / 2, 14, CATS[k].color);
      ch.rig.cheer(); FX.burst(440, 560, [CATS[k].color, '#ffcf4a', '#fff', CATS[k].dark], 60, 1.1);
      [...el.querySelectorAll('.choice')].forEach(x => x.classList.toggle('dim', x !== b));
      thumbs[idx].classList.add('done');
      const rg = ch.rig; if (await Audio.say(f.id, rg)) { await wait(350); if (!Audio.vres) await Audio.say(k, rg); }
      $('#next').classList.add('pulse');
      lock = false;
    }));
    $('.listen', el).addEventListener('click', () => { Audio.say(FOODS[idx].id, ch && ch.rig); ch && ch.rig.jump(.5); });
    return {
      el,
      enter() {
        ch && (ch.rig.destroy(), ch.el.remove()); ch = null;
        thumbs.forEach((t, i) => anim(t, [{ transform: 'translateY(-200px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, delay: 200 + i * 45, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
        anim($('.board', el), [{ transform: 'translateX(800px) rotate(8deg)' }, { transform: 'none' }], { duration: 900, delay: 300, easing: 'cubic-bezier(.16,1,.3,1)' });
        [...el.querySelectorAll('.choice')].forEach((b, i) => anim(b, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 600, delay: 800 + i * 110, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
        anim($('.cone', el), [{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 200, fill: 'backwards' });
        anim($('.podium', el), [{ transform: 'scale(0,0)' }, { transform: 'none' }], { duration: 700, delay: 250, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        const i = idx; idx = -1; later(650, () => show(i));
      },
      next() { if (idx < 11) { Audio.sfx('tick'); show(idx + 1); return true; } return false; },
      prev() { if (idx > 0) { Audio.sfx('tick'); show(idx - 1); return true; } return false; },
    };
  })());

  /* ================= SLIDE 3 — sort onto the shelves (drag & drop) ================= */
  slides.push((() => {
    const el = $('#s3');
    el.innerHTML = `<div class="unit"></div><div class="belt"></div><div class="gear" style="left:200px"></div><div class="gear" style="left:1330px"></div>
      <div class="score" style="left:680px;top:940px;right:auto"><svg class="st" viewBox="-12 -12 24 24"><path d="M0 -11 L3.2 -3.5 L11 -3.4 L5 1.6 L7 9.5 L0 5 L-7 9.5 L-5 1.6 L-11 -3.4 L-3.2 -3.5Z" fill="#ffcf4a" stroke="#3a2440" stroke-width="2"/></svg><span>0</span>&nbsp;/ 12</div>
      <div class="h-title" style="position:absolute;left:0;right:0;top:20px;font-size:0"></div>
      <div class="restart"><svg viewBox="0 0 40 40"><path d="M30 12 A12 12 0 1 0 32 24" fill="none" stroke="#3a2440" stroke-width="4.5" stroke-linecap="round"/><path d="M24 6 L32 12 L24 17" fill="none" stroke="#3a2440" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
    const unit = $('.unit', el); unit.style.top = '110px';
    const bays = CATK.map((k, i) => {
      const C = CATS[k];
      const b = h('div', 'bay', `<div class="box"><div class="shelf" style="top:228px"></div><div class="shelf" style="top:478px"></div></div><div class="roof">${FoodArt.icon(k)}<span>${C.label}</span></div>`, unit);
      b.style.cssText = `left:${i * 370}px;--c:${C.color};--cl:${C.light}`;
      $('.roof', b).addEventListener('click', () => Audio.say(k));
      return { b, k, x: 70 + i * 370, n: 0 };
    });
    const UT = 110; // unit top
    const slotPos = (bay, n) => { const p = [[15, 438], [185, 438], [100, 188]][n]; return { x: bay.x + p[0], y: UT + p[1], s: 150 }; };
    let items = [], score = 0;
    function beltPos(j) { return { x: 60 + j * 122, y: 730, s: 118 }; }
    function place(c, p, ms = 520, arc = 160) {
      const x0 = parseFloat(c.el.style.left), y0 = parseFloat(c.el.style.top), s0 = parseFloat(c.el.style.width);
      const a = c.el.animate([{ left: x0 + 'px', top: y0 + 'px', width: s0 + 'px', height: s0 + 'px' },
        { left: (x0 + p.x) / 2 + 'px', top: Math.min(y0, p.y) - arc + 'px', width: (s0 + p.s) / 2 * 1.1 + 'px', height: (s0 + p.s) / 2 * 1.1 + 'px', offset: .5 },
        { left: p.x + 'px', top: p.y + 'px', width: p.s + 'px', height: p.s + 'px' }], { duration: ms, easing: 'cubic-bezier(.45,0,.3,1)' });
      Object.assign(c.el.style, { left: p.x + 'px', top: p.y + 'px', width: p.s + 'px', height: p.s + 'px' });
      return a.finished;
    }
    function setup() {
      items.forEach(c => { c.rig.destroy(); c.el.remove(); }); items = []; score = 0; $('.score span', el).textContent = 0;
      bays.forEach(b => (b.n = 0));
      const order = FOODS.map(f => f.id).sort(() => Math.random() - .5);
      items = order.map((id, j) => { const p = beltPos(j); const c = makeChar(id, el, p.x, p.y, p.s, 3); c.home = j; c.placed = false; bind(c); return c; });
    }
    function hotBay(pt) { return bays.find(b => pt.x > b.x && pt.x < b.x + 350 && pt.y > UT && pt.y < UT + 660); }
    function bind(c) {
      let st = null;
      c.el.addEventListener('pointerdown', (e) => {
        if (c.placed) { hop(c); return; }
        if (c.busy) return;
        e.preventDefault(); c.el.setPointerCapture(e.pointerId);
        const p = toStage(e); st = { p, ox: p.x - parseFloat(c.el.style.left), oy: p.y - parseFloat(c.el.style.top), moved: false, lx: p.x };
        c.el.classList.add('dragging'); c.rig.express('o').jump(.4); Audio.sfx('pop');
      });
      c.el.addEventListener('pointermove', (e) => {
        if (!st) return; const p = toStage(e);
        if (Math.hypot(p.x - st.p.x, p.y - st.p.y) > 8) st.moved = true;
        c.el.style.left = p.x - st.ox + 'px'; c.el.style.top = p.y - st.oy + 'px';
        c.rig.leanT = Math.max(-25, Math.min(25, (p.x - st.lx) * 1.5)); st.lx = p.x;
        const hb = hotBay(p); bays.forEach(b => b.b.classList.toggle('hot', b === hb));
        c.rig.lookAt(hb ? (hb.x + 175 - p.x) / 400 : 0, hb ? -1 : .3);
      });
      const end = async (e) => {
        if (!st) return; const p = toStage(e); const moved = st.moved; st = null;
        c.el.classList.remove('dragging'); c.rig.leanT = 0; c.rig.lookAt(null); c.rig.express('smile');
        bays.forEach(b => b.b.classList.remove('hot'));
        if (!moved) { await place(c, beltPos(c.home), 250, 20); hop(c); return; }
        const hb = hotBay(p);
        c.busy = true;
        if (hb && hb.k === c.f.cat && hb.n < 3) {
          c.placed = true; const sp = slotPos(hb, hb.n++);
          Audio.sfx('whoosh'); await place(c, sp);
          c.rig.squash(.35); Audio.sfx('ding'); c.rig.cheer();
          FX.burst(sp.x + 75, sp.y + 60, [CATS[hb.k].color, '#ffcf4a', '#fff'], 34, .8);
          $('.box', hb.b).animate([{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' });
          score++; const s = $('.score span', el); s.textContent = score;
          $('.score', el).animate([{ transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' });
          if (await Audio.say(c.id, c.rig)) { await wait(350); if (!Audio.vres) await Audio.say(hb.k, c.rig); }
          if (score === 12) win();
        } else {
          if (hb) { Audio.sfx('buzz'); c.rig.shake(); $('.box', hb.b).animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-14px)' }, { transform: 'translateX(12px)' }, { transform: 'none' }], { duration: 380 }); Audio.say('try-again', c.rig); }
          await place(c, beltPos(c.home), 600, 120); c.rig.squash(.3);
        }
        c.busy = false;
      };
      c.el.addEventListener('pointerup', end); c.el.addEventListener('pointercancel', end);
    }
    function win() {
      Audio.sfx('fanfare'); FX.rain(4);
      items.forEach((c, i) => later(i * 60, () => c.rig.dance(true)));
      later(5000, () => items.forEach(c => c.rig.dance(false)));
      const t = $('.h-title', el); t.style.cssText = 'position:absolute;left:0;right:0;top:400px;font-size:190px;z-index:40;pointer-events:none';
      t.classList.add('wd'); kin(t, 'Super!', { colors: ['#3d8bfd', '#f0505f', '#ff9f1c', '#2fb36d', '#ffcf4a', '#b06cf0'], from: 'pop', stagger: 70 });
      later(3200, () => anim(t, [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 500 }));
      $('#next').classList.add('pulse');
    }
    $('.restart', el).addEventListener('click', () => { Audio.sfx('whoosh'); $('.h-title', el).innerHTML = ''; setup(); intro(); });
    function intro() {
      items.forEach((c, j) => { if (c.placed) return; c.el.style.visibility = 'hidden'; later(500 + j * 70, () => { c.el.style.visibility = ''; c.el.animate([{ transform: 'translateX(1700px)' }, { transform: 'translateX(-14px)', offset: .85 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)' }); c.rig.lean.v -= 300; }); });
      later(500, () => Audio.sfx('whoosh'));
    }
    setup();
    return {
      el,
      enter() {
        bays.forEach((b, i) => anim(b.b, [{ transform: 'translateY(-900px) rotate(-8deg)' }, { transform: 'none' }], { duration: 900, delay: 150 + i * 120, easing: 'cubic-bezier(.34,1.3,.64,1)' }));
        anim($('.belt', el), [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 700, delay: 200, easing: 'cubic-bezier(.16,1,.3,1)' });
        $('.h-title', el).innerHTML = '';
        intro();
      },
    };
  })());

  /* ================= SLIDE 4 — well done + summary ================= */
  slides.push((() => {
    const el = $('#s4');
    el.innerHTML = `<div class="rays"></div><div class="wd"></div><div class="cols" style="top:390px"></div>`;
    const cols = $('.cols', el); const chars = [];
    CATK.forEach(k => {
      const C = CATS[k];
      const col = h('div', 'col', `<div class="hd" style="--c:${C.color}">${k}</div>`, cols); col.style.setProperty('--c', C.color);
      $('.hd', col).style.background = C.color;
      $('.hd', col).addEventListener('click', () => Audio.say(k));
      FOODS.filter(f => f.cat === k).forEach(f => {
        const row = h('div', 'row', null, col);
        const c = makeChar(f.id, row, 0, 0, 140, 4); c.el.style.position = 'relative'; chars.push(c);
        h('b', null, f.word, row);
        row.addEventListener('pointerdown', () => hop(c));
      });
    });
    return {
      el,
      enter() {
        anim($('.rays', el), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)' });
        kin($('.wd', el), 'Well done!', { colors: ['#3d8bfd', '#f0505f', '#ff9f1c', '#2fb36d', '#ffcf4a', '#b06cf0'], delay: 300, stagger: 60, wave: true });
        [...el.querySelectorAll('.col')].forEach((c, i) => anim(c, [{ transform: 'translateY(700px) rotate(6deg)' }, { transform: 'none' }], { duration: 900, delay: 500 + i * 130, easing: 'cubic-bezier(.34,1.3,.64,1)' }));
        chars.forEach((c, i) => { c.rig.dance(false); c.el.style.visibility = 'hidden'; later(1100 + i * 90, () => { c.el.style.visibility = ''; c.rig.drop(500); }); });
        later(2400, () => { Audio.sfx('fanfare'); FX.rain(4.5); chars.forEach((c, i) => later(i * 50, () => c.rig.dance(true))); });
        later(7000, () => chars.forEach(c => c.rig.dance(false)));
      },
    };
  })());

  /* ================= boot ================= */
  slides.forEach((s, i) => { const d = h('i', null, null, dots); d.addEventListener('click', () => go(i, { x: 800, y: 1060 })); });
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    for (const r of Rig.all) if (r.slide === cur || r.slide === 'tx') r.update(dt, now / 1000);
    if (slides[cur] && slides[cur].loop) slides[cur].loop(dt);
    FX.update(dt);
    requestAnimationFrame(frame);
  }
  fit(); addEventListener('resize', fit);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { go(+(location.hash.slice(1)) || 0); requestAnimationFrame(frame); });
})();
