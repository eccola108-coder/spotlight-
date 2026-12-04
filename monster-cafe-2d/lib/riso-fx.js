/* RisoFX — stage, voice, sound effects, transitions and toys for 2D lesson decks.
   Reusable, no dependencies.

   RisoFX.stage(el, 1600, 900)        fits a fixed-size stage into the window; RisoFX.toStage(e) -> {x,y}
   RisoFX.voice.map = {name:url}      RisoFX.say('hungry') -> Promise (plays through one <audio>, iPad-safe)
   RisoFX.sfx('pop'|'chomp'|'gulp'|'whoosh'|'ding'|'buzz'|'rumble'|'sparkle'|'tada')
   RisoFX.inkWipe(swapFn, {x,y})      two-ink blob transition (pink then blue)
   RisoFX.confetti(x, y, n)           riso confetti burst (stage coords)
   RisoFX.pencilDot()                 red pointer dot that follows an Apple Pencil
   RisoFX.drag(el, {onDrop})          pointer drag in stage coords                                       */
(function (global) {
  const FX = {};
  const reduce = () => global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  FX.reduce = reduce;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  FX.wait = wait;

  /* ---------- stage ---------- */
  let STAGE = null, W = 1600, H = 900, scale = 1;
  FX.stage = function (el, w = 1600, h = 900) {
    STAGE = el; W = w; H = h;
    const fit = () => {
      scale = Math.min(innerWidth / W, innerHeight / H);
      el.style.transform = `translate(-50%,-50%) scale(${scale})`;
    };
    addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250)); fit();
    return el;
  };
  FX.toStage = function (e) {
    const r = STAGE.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  };
  FX.rectIn = function (el) { // element rect in stage coords
    const r = el.getBoundingClientRect(), s = STAGE.getBoundingClientRect();
    return { x: (r.left - s.left) / scale, y: (r.top - s.top) / scale, w: r.width / scale, h: r.height / scale, cx: (r.left - s.left + r.width / 2) / scale, cy: (r.top - s.top + r.height / 2) / scale };
  };

  /* ---------- audio unlock (iPad: HTMLAudio ignores the silent switch, WebAudio may not) ---------- */
  let ctx = null; const audio = new Audio(); audio.preload = 'auto'; audio.setAttribute('playsinline', '');
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
  let unlocked = false, token = 0;
  function unlock() {
    if (unlocked) return; unlocked = true;
    try { ctx = ctx || new (global.AudioContext || global.webkitAudioContext)(); ctx.resume(); } catch (e) { }
    const first = Object.values(FX.voice.map)[0];
    // prime the single <audio> inside the gesture; never pause it if a real line started meanwhile
    const t0 = token;
    if (first && audio.paused) { audio.muted = true; audio.src = first; const p = audio.play(); if (p) p.then(() => { if (token === t0) audio.pause(); audio.muted = false; }).catch(() => { audio.muted = false; }); else audio.muted = false; }
  }
  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });

  /* ---------- voice ---------- */
  FX.voice = { map: {}, busy: null };
  FX.say = function (name) {
    const url = FX.voice.map[name];
    if (!url) return Promise.resolve();
    ++token;
    return new Promise(res => {
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      audio.onended = fin; audio.onerror = fin;
      audio.muted = false;
      if (audio.src !== url && !audio.src.endsWith(url)) audio.src = url;
      try { audio.currentTime = 0; } catch (e) { }
      const p = audio.play(); if (p && p.catch) p.catch(fin);
      setTimeout(fin, 6000);
    });
  };
  FX.stopVoice = () => { token++; try { audio.pause(); } catch (e) { } };
  FX.preload = function () { // warm the cache so the first tap is instant
    Object.values(FX.voice.map).forEach(u => { if (u.startsWith('data:')) return; const a = new Audio(); a.preload = 'auto'; a.src = u; });
  };

  /* ---------- synth sfx ---------- */
  FX.muted = false;
  function tone(f0, f1, dur, type = 'sine', vol = .25, delay = 0) {
    if (!ctx || FX.muted) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol = .2, f = 900, delay = 0, q = .8) {
    if (!ctx || FX.muted) return;
    const t = ctx.currentTime + delay, n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp).connect(g).connect(ctx.destination); n.start(t);
  }
  FX.sfx = function (n) {
    switch (n) {
      case 'pop': tone(520, 1100, .09, 'sine', .22); break;
      case 'tick': tone(1400, 1200, .04, 'square', .05); break;
      case 'chomp': noise(.07, .35, 600, 0); noise(.07, .3, 500, .2); noise(.07, .25, 550, .4); break;
      case 'gulp': tone(260, 120, .16, 'sine', .35); tone(240, 110, .16, 'sine', .3, .28); tone(250, 120, .16, 'sine', .28, .56); break;
      case 'whoosh': noise(.35, .18, 1600, 0, .5); break;
      case 'ding': tone(880, 880, .5, 'triangle', .22); tone(1320, 1320, .6, 'triangle', .14, .09); break;
      case 'buzz': tone(150, 110, .28, 'square', .1); break;
      case 'rumble': tone(70, 45, .7, 'sawtooth', .12); noise(.6, .15, 120, 0, 1.5); break;
      case 'sparkle': [0, .07, .14, .21].forEach((d, i) => tone(1200 + i * 260, 1500 + i * 300, .14, 'sine', .1, d)); break;
      case 'tada': [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .32, 'triangle', .18, i * .11)); break;
      case 'pant': [0, .3, .6].forEach(d => noise(.18, .14, 2400, d, .6)); break;
    }
  };

  /* ---------- ink-blob transition ---------- */
  FX.inkWipe = async function (swap, at = { x: W / 2, y: H / 2 }) {
    let layer = STAGE.querySelector('.fx-ink');
    if (!layer) { layer = document.createElement('div'); layer.className = 'fx-ink'; layer.innerHTML = '<i class="fx-b1"></i><i class="fx-b2"></i><i class="fx-b3"></i>'; STAGE.appendChild(layer); }
    if (reduce()) { swap(); return; }
    const bs = layer.querySelectorAll('i');
    const R = Math.hypot(Math.max(at.x, W - at.x), Math.max(at.y, H - at.y)) * 2.3;
    layer.style.display = 'block';
    bs.forEach(b => { b.style.left = at.x + 'px'; b.style.top = at.y + 'px'; b.style.width = b.style.height = R + 'px'; });
    FX.sfx('whoosh');
    const grow = (b, d) => b.animate([{ transform: 'translate(-50%,-50%) scale(0) rotate(0deg)' }, { transform: 'translate(-50%,-50%) scale(1) rotate(60deg)' }], { duration: 520, delay: d, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
    const a = [grow(bs[0], 0), grow(bs[1], 90), grow(bs[2], 170)];
    await a[2].finished;
    swap();
    await wait(60);
    const ex = W - at.x, ey = H - at.y;
    const shrink = (b, d) => b.animate([{ transform: 'translate(-50%,-50%) scale(1) rotate(60deg)', left: at.x + 'px', top: at.y + 'px' }, { transform: 'translate(-50%,-50%) scale(0) rotate(140deg)', left: ex + 'px', top: ey + 'px' }], { duration: 560, delay: d, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
    const z = [shrink(bs[2], 0), shrink(bs[1], 80), shrink(bs[0], 150)];
    await z[2].finished;
    layer.style.display = 'none'; [...a, ...z].forEach(x => x.cancel());
  };

  /* ---------- confetti ---------- */
  const COLS = ['#FF48B0', '#0078BF', '#FFC93C', '#00A95C', '#FF7A2F'];
  FX.confetti = function (x, y, n = 36) {
    if (reduce()) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'fx-cf fx-cf' + (i % 4);
      p.style.background = COLS[i % COLS.length]; p.style.left = x + 'px'; p.style.top = y + 'px';
      STAGE.appendChild(p);
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 260 + Math.random() * 380;
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
      p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * .6}px,${dy * .6}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: .35 }, { transform: `translate(${dx}px,${dy + 520}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 700, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => p.remove();
    }
  };

  /* ---------- Apple Pencil pointer ---------- */
  FX.pencilDot = function () {
    const dot = document.createElement('div'); dot.className = 'fx-pen'; document.body.appendChild(dot);
    let t = 0;
    const show = e => { if (e.pointerType !== 'pen') return; dot.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; dot.style.opacity = 1; clearTimeout(t); t = setTimeout(() => dot.style.opacity = 0, 1400); };
    addEventListener('pointermove', show, { passive: true }); addEventListener('pointerdown', show, { passive: true });
  };

  /* ---------- drag ---------- */
  FX.drag = function (el, o = {}) {
    let start = null, base = null, moved = false;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', e => {
      if (el.dataset.locked) return;
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      const p = FX.toStage(e); start = p; moved = false;
      base = { x: parseFloat(el.style.left) || 0, y: parseFloat(el.style.top) || 0 };
      el.classList.add('fx-dragging'); o.onStart && o.onStart(el);
    });
    el.addEventListener('pointermove', e => {
      if (!start) return; const p = FX.toStage(e);
      const dx = p.x - start.x, dy = p.y - start.y;
      if (Math.hypot(dx, dy) > 8) moved = true;
      el.style.left = base.x + dx + 'px'; el.style.top = base.y + dy + 'px';
      o.onMove && o.onMove(el, p);
    });
    const end = e => {
      if (!start) return; const p = FX.toStage(e); start = null; el.classList.remove('fx-dragging');
      if (!moved) { o.onTap && o.onTap(el); return; }
      o.onDrop && o.onDrop(el, p, base);
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  };

  /* fly an element to a point (stage coords), returns Promise */
  FX.flyTo = function (el, x, y, o = {}) {
    const r = FX.rectIn(el);
    const dx = x - r.cx, dy = y - r.cy;
    const a = el.animate([{ transform: 'translate(0,0) scale(1) rotate(0)' }, { transform: `translate(${dx * .5}px,${dy * .5 - (o.arc ?? 140)}px) scale(${o.mid ?? 1.15}) rotate(${o.spin ?? -12}deg)` }, { transform: `translate(${dx}px,${dy}px) scale(${o.end ?? .25}) rotate(0)` }], { duration: o.dur || 650, easing: 'cubic-bezier(.45,0,.4,1)', fill: 'forwards' });
    return a.finished;
  };

  global.RisoFX = FX;
})(window);
