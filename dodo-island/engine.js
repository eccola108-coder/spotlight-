/* Dodo Island engine: stage, sfx, speech, parallax world, confetti, transitions, entrances, deck. Shared by lesson.js */
'use strict';
const CAM_STEP = 600;
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = { out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const tween = (dur, fn, e = x => x) => new Promise(res => { const t0 = performance.now();
  const f = now => { const p = Math.min(1, (now - t0) / dur); fn(e(p), p); p < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };
let seed = 7; const srnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };

/* ─────────── no zoom / no rubber band / no long-press (iPad) ─────────── */
['gesturestart', 'gesturechange', 'dblclick', 'contextmenu'].forEach(e => document.addEventListener(e, ev => ev.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
document.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

/* ─────────── stage scaling ─────────── */
const stage = $('#stage'); let SC = 1, OX = 0, OY = 0;
function fit() { SC = Math.min(innerWidth / 1920, innerHeight / 1080); OX = (innerWidth - 1920 * SC) / 2; OY = (innerHeight - 1080 * SC) / 2;
  stage.style.transform = `translate(${OX}px,${OY}px) scale(${SC})`; }
addEventListener('resize', fit); fit();
const toStage = (cx, cy) => [(cx - OX) / SC, (cy - OY) / SC];

/* ─────────── tiny synth SFX (no files) ─────────── */
let AC = null, muted = false, gestured = false;
const ac = () => { if (!gestured) return null; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; };
function tone(f0, f1, dur, type = 'sine', vol = .18, delay = 0) {
  const a = ac(); if (!a || muted) return; const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, f0, f1, vol = .12) {
  const a = ac(); if (!a || muted) return; const t = a.currentTime, n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const fl = a.createBiquadFilter(), g = a.createGain(); fl.type = 'bandpass'; fl.Q.value = 1.2;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.linearRampToValueAtTime(0, t + dur);
  n.buffer = b; n.connect(fl).connect(g).connect(a.destination); n.start(t);
}
const sfx = {
  pop: (k = 0) => tone(520 * Math.pow(1.122, k), 900 * Math.pow(1.122, k), .16, 'sine', .22),
  ding: () => { tone(988, 980, .5, 'triangle', .15); tone(1319, 1310, .6, 'triangle', .12, .09); },
  boing: () => tone(260, 130, .35, 'triangle', .2),
  whoosh: () => noise(.55, 300, 2400, .14),
  tada: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .5, 'triangle', .14, i * .09)),
  flip: () => noise(.18, 1800, 600, .1),
};
$('#mute').addEventListener('click', () => { muted = !muted; $('#mute').classList.toggle('off', muted); if (muted) speechSynthesis && speechSynthesis.cancel(); });

/* ─────────── speech (demo: browser voice; final build: one pre-made ElevenLabs file per word) ─────────── */
function speak(word, dodo) {
  const dur = .45 + word.length * .09;
  if (dodo) dodo.talk(dur);
  if (muted || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(word); u.lang = 'en-GB'; u.rate = .85; u.pitch = 1.05;
  const v = speechSynthesis.getVoices().find(v => /en-GB/i.test(v.lang) && /Daniel|Arthur|Male/i.test(v.name)) || speechSynthesis.getVoices().find(v => /^en/i.test(v.lang));
  if (v) u.voice = v;
  if (dodo) { u.onstart = () => dodo.talk(dur); u.onend = () => dodo.stopTalk(); }
  speechSynthesis.speak(u);
}

/* ═══════════════════════ WORLD ═══════════════════════ */
const SKIES = {
  dawn:   { sk: ['#FFB3A7', '#FFD5B5', '#FFF0D4'], se: ['#9ADCD6', '#2AA3B3'], sun: '#FFE07A' },
  noon:   { sk: ['#6EC1F0', '#A9DDF7', '#E6F7FF'], se: ['#7FD9DE', '#1491AA'], sun: '#FFF0A8' },
  lagoon: { sk: ['#56C2CB', '#A2E6E1', '#EAFBF5'], se: ['#6CE0D2', '#0D8FA0'], sun: '#FFF5C2' },
  golden: { sk: ['#FF9A66', '#FFC688', '#FFEDBF'], se: ['#7DCFC6', '#1C8399'], sun: '#FFD45A' },
  dusk:   { sk: ['#4E3F8E', '#B672B5', '#FFB59C'], se: ['#8C87C9', '#3D3A80'], sun: '#FFB27A' },
};
function setSky(name) { const s = SKIES[name]; s.sk.forEach((c, i) => $('#sk' + i).setAttribute('stop-color', c)); s.se.forEach((c, i) => $('#se' + i).setAttribute('stop-color', c)); $('.sunCore').setAttribute('fill', s.sun); }

// sun rays
for (let i = 0; i < 14; i++) el('path', { d: 'M-16 -150 L16 -150 L0 -250Z', fill: '#FFF6D6', transform: `rotate(${i * 360 / 14})` }, $('#rays'));
// clouds
const clouds = [];
function cloud(x, y, s, par) {
  const g = el('g', {}, $('#clouds'));
  [[0, 0, 60], [55, -22, 50], [105, 4, 46], [-50, 10, 40], [40, 24, 52]].forEach(([cx, cy, r]) => el('circle', { cx, cy, r, fill: '#fff' }, g));
  el('rect', { x: -90, y: 22, width: 240, height: 40, rx: 20, fill: '#fff' }, g);
  el('path', { d: 'M-88 52 Q30 70 150 52', stroke: '#E9DDF3', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round', opacity: .7 }, g);
  clouds.push({ g, x, y, s, par, v: 6 + s * 10 });
}
[[150, 170, .9, .08], [760, 110, .6, .05], [1150, 220, .75, .07], [1780, 140, .55, .04], [2400, 200, .8, .07]].forEach(a => cloud(...a));

// far mountains (parallax .12)
(() => { const g = $('#far'); let d = 'M-100 645'; for (let x = -100; x <= 4400; x += 90) d += ` L${x} ${645 - Math.abs(Math.sin(x / 420)) * 120 - srnd(0, 30)}`;
  d += ' L4400 645Z'; el('path', { d, fill: '#B9A9D9', opacity: .45 }, g);
  let d2 = 'M-100 645'; for (let x = -100; x <= 4400; x += 70) d2 += ` L${x} ${645 - Math.abs(Math.sin(x / 300 + 1)) * 70 - srnd(0, 18)}`;
  el('path', { d: d2 + ' L4400 645Z', fill: '#9C8FC6', opacity: .45 }, g); })();

// palms on islands (parallax .35)
const palms = [];
function palm(parent, x, y, s, lean) {
  const g = el('g', { transform: `translate(${x} ${y}) scale(${s})` }, parent);
  const tx = lean * 60, ty = -300;
  el('path', { d: `M-14 0 Q${tx * .3 - 8} -150 ${tx - 8} ${ty} L${tx + 10} ${ty} Q${tx * .3 + 14} -150 14 0Z`, fill: '#9A6A45' }, g);
  for (let i = 1; i < 9; i++) { const t = i / 9; el('path', { d: `M${lerp(-14, tx - 8, t) - 2} ${ty * t} q14 8 ${24 + (1 - t) * 4} 0`, stroke: '#7A4E31', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, g); }
  const crown = el('g', { transform: `translate(${tx} ${ty})` }, g);
  const fr = [-160, -120, -75, -35, 10, 50, 200];
  fr.forEach((a, i) => { const f = el('g', { transform: `rotate(${a})` }, crown);
    el('path', { d: 'M0 0 C60 -40 150 -30 210 30 C150 0 80 -6 0 0Z', fill: i % 2 ? '#2E9E6A' : '#3BB57C' }, f);
    el('path', { d: 'M0 0 C70 -26 140 -16 200 26', stroke: '#1F7A52', 'stroke-width': 4, fill: 'none' }, f); });
  el('circle', { cx: -8, cy: 8, r: 16, fill: '#6B4A2F' }, crown); el('circle', { cx: 12, cy: 12, r: 15, fill: '#7E5838' }, crown);
  palms.push({ crown, tx, ty, ph: srnd(0, 6) });
}
(() => { const g = $('#mid');
  [[300, 1.0], [1350, .8], [2350, 1.1], [3300, .9], [4300, 1], [5200, .85]].forEach(([x, w]) => {
    el('path', { d: `M${x - 260 * w} 668 Q${x - 120 * w} 600 ${x} 596 Q${x + 140 * w} 600 ${x + 260 * w} 668Z`, fill: '#FFE2A6' }, g);
    el('path', { d: `M${x - 220 * w} 660 Q${x - 100 * w} 586 ${x} 582 Q${x + 120 * w} 590 ${x + 210 * w} 652Z`, fill: '#4DB47C' }, g);
    palm(g, x - 60 * w, 610, .5 * w, -.6); palm(g, x + 40 * w, 600, .62 * w, .5);
  }); })();

// waves
const waves = [0, 1, 2, 3].map(i => el('path', { 'stroke-width': 6 - i, opacity: .55 - i * .08, 'stroke-dasharray': `${120 + i * 40} ${90 + i * 30}` }, $('#waves')));
// near sand (parallax .7)
const sandY = x => 930 + Math.sin(x / 310) * 16 + Math.sin(x / 97) * 5;
(() => { const g = $('#near'); let d = 'M-50 1100 L-50 ' + sandY(-50);
  for (let x = -50; x <= 8400; x += 40) d += ` L${x} ${sandY(x).toFixed(1)}`; d += ' L8400 1100Z';
  el('path', { d: d.replace(/ (\d+\.?\d*)( |Z)/g, ' $1$2'), fill: 'url(#sandG)' }, g);
  let foam = 'M-50 ' + (sandY(-50) - 8); for (let x = -50; x <= 8400; x += 40) foam += ` L${x} ${(sandY(x) - 6).toFixed(1)}`;
  el('path', { d: foam, stroke: '#FFFDF2', 'stroke-width': 10, fill: 'none', 'stroke-linecap': 'round', opacity: .9 }, g);
  for (let x = 120; x < 8400; x += srnd(160, 340)) {
    const y = sandY(x) + srnd(30, 120), k = srnd(0, 1);
    if (k < .35) { const t = el('g', { transform: `translate(${x} ${sandY(x) + 6})` }, g);
      [-24, -6, 12].forEach((a, i) => el('path', { d: `M0 0 Q${a * .4} -30 ${a} -${46 + i * 8}`, stroke: i % 2 ? '#2E9E6A' : '#3BB57C', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, t)); }
    else if (k < .6) { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, a = i * Math.PI / 5 - Math.PI / 2; p.push(`${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`); }
      el('path', { d: 'M' + p.join(' L') + 'Z', fill: '#FF8A6B', stroke: '#E0603F', 'stroke-width': 3, 'stroke-linejoin': 'round', transform: `translate(${x} ${y}) rotate(${srnd(0, 70)})` }, g); }
    else if (k < .8) { const s = el('g', { transform: `translate(${x} ${y}) rotate(${srnd(-30, 30)})` }, g);
      el('path', { d: 'M0 0 C-22 -4 -24 -30 0 -36 C24 -30 22 -4 0 0Z', fill: '#FFF3F0', stroke: '#F2B8B0', 'stroke-width': 3 }, s);
      for (let i = -2; i <= 2; i++) el('path', { d: `M0 -2 L${i * 8} -30`, stroke: '#F2B8B0', 'stroke-width': 2.5 }, s); }
    else el('ellipse', { cx: x, cy: y, rx: srnd(10, 22), ry: srnd(6, 10), fill: '#E9C58C' }, g);
  } })();

const cam = { x: 0, t: 0, v: 0 };
function updateWorld(dt, t) {
  const k = 22, d = 2 * Math.sqrt(k) * .95; cam.v += (k * (cam.t - cam.x) - d * cam.v) * dt; cam.x += cam.v * dt;
  $('#far').setAttribute('transform', `translate(${(-cam.x * .12).toFixed(1)} 0)`);
  $('#mid').setAttribute('transform', `translate(${(-cam.x * .35).toFixed(1)} 0)`);
  $('#near').setAttribute('transform', `translate(${(-cam.x * .7).toFixed(1)} 0)`);
  $('#rays').setAttribute('transform', `rotate(${(t * 4) % 360})`);
  $('#sun').setAttribute('transform', `translate(${1480 - cam.x * .04} ${300 + Math.sin(t * .3) * 6})`);
  clouds.forEach(c => { c.x += c.v * dt; let x = ((c.x - cam.x * c.par) % 2600 + 2600) % 2600 - 300;
    c.g.setAttribute('transform', `translate(${x.toFixed(1)} ${c.y + Math.sin(t * .4 + c.x) * 4}) scale(${c.s})`); });
  waves.forEach((w, i) => { const y0 = 690 + i * 62, amp = 5 + i * 3, sp = (t * (14 + i * 8) + cam.x * (.2 + i * .12)); let d = '';
    for (let x = -40; x <= 1960; x += 40) d += (x === -40 ? 'M' : 'L') + x + ' ' + (y0 + Math.sin((x + sp) / (70 + i * 20)) * amp).toFixed(1);
    w.setAttribute('d', d); w.setAttribute('stroke-dashoffset', (-sp * 2).toFixed(0)); });
  palms.forEach(p => p.crown.setAttribute('transform', `translate(${p.tx} ${p.ty}) rotate(${(Math.sin(t * 1.1 + p.ph) * 4).toFixed(2)})`));
}


/* ═══════════════════════ CONFETTI ═══════════════════════ */
const cv = $('#confetti'), cx = cv.getContext('2d'); let bits = [];
const CC = ['#FF6F59', '#FFC93C', '#19A7B5', '#FF8FAB', '#3BB57C', '#FFF8EC', '#8E7CE0'];
function confetti(x, y, n = 120, spread = 1) {
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2 * spread, sp = 600 + Math.random() * 900;
    bits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: 12 + Math.random() * 14, h: 8 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - .5) * 14,
      c: CC[i % CC.length], ph: Math.random() * 6, life: 0, round: Math.random() < .3 }); }
}
function updateConfetti(dt) {
  if (!bits.length) return; cx.clearRect(0, 0, 1920, 1080);
  bits = bits.filter(b => { b.life += dt; b.vy += 1500 * dt; b.vx *= Math.pow(.25, dt); b.vy *= Math.pow(.35, dt);
    b.x += (b.vx + Math.sin(b.life * 8 + b.ph) * 120) * dt; b.y += b.vy * dt; b.r += b.vr * dt;
    cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.scale(1, Math.cos(b.life * 9 + b.ph)); cx.fillStyle = b.c;
    if (b.round) { cx.beginPath(); cx.arc(0, 0, b.h * .6, 0, 7); cx.fill(); } else cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    cx.restore(); return b.y < 1200 && b.life < 6; });
  if (!bits.length) cx.clearRect(0, 0, 1920, 1080);
}

/* ═══════════════════════ TRANSITIONS (cover → swap → reveal) ═══════════════════════ */
const FX = $('#fx');
function blobPath(x, y, r, t, ph = 0) {
  if (r < 1) return ''; const N = 40, P = [];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, rr = r * (1 + .07 * Math.sin(a * 3 + t * 4 + ph) + .045 * Math.sin(a * 5 - t * 3 + ph * 2));
    P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  let d = ''; for (let i = 0; i < N; i++) { const p = P[i], q = P[(i + 1) % N], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    d += i === 0 ? `M${m[0].toFixed(1)} ${m[1].toFixed(1)}` : ''; const n = P[(i + 1) % N], nn = P[(i + 2) % N];
    d += ` Q${n[0].toFixed(1)} ${n[1].toFixed(1)} ${((n[0] + nn[0]) / 2).toFixed(1)} ${((n[1] + nn[1]) / 2).toFixed(1)}`; }
  return d + 'Z';
}
const FULL = 'M-20 -20H1940V1100H-20Z';
const leafD = 'M0 0C70 -90 230 -100 340 0C230 100 70 90 0 0Z';
const TR = {
  blob: {
    async cover(o) { this.a = el('path', { fill: '#FF6F59' }, FX); this.b = el('path', { fill: '#FFC93C' }, FX); this.c = el('path', { fill: '#FFF8EC', 'fill-rule': 'evenodd' }, FX);
      await tween(700, (e, p) => { const t = performance.now() / 1000;
        this.a.setAttribute('d', blobPath(o.x, o.y, ease.in(p) * 2600, t));
        this.b.setAttribute('d', blobPath(o.x, o.y, ease.in(clamp((p - .14) / .86, 0, 1)) * 2600, t, 2));
        this.c.setAttribute('d', blobPath(o.x, o.y, ease.in(clamp((p - .3) / .7, 0, 1)) * 2600, t, 4)); }); },
    async reveal() { await tween(800, (e, p) => { const t = performance.now() / 1000, x = 960, y = 560;
        this.c.setAttribute('d', FULL + blobPath(x, y, ease.out(p) * 1500, t, 4));
        this.c.setAttribute('fill-rule', 'evenodd');
        this.b.setAttribute('d', FULL + blobPath(x, y, ease.out(clamp((p - .08) / .92, 0, 1)) * 1500, t, 2)); this.b.setAttribute('fill-rule', 'evenodd');
        this.a.setAttribute('d', FULL + blobPath(x, y, ease.out(clamp((p - .16) / .84, 0, 1)) * 1500, t)); this.a.setAttribute('fill-rule', 'evenodd'); });
      this.a.remove(); this.b.remove(); this.c.remove(); },
  },
  leaves: {
    async cover(o) {
      const g = this.g = el('g', {}, FX); el('rect', { x: 0, y: -40, width: 1920, height: 1160, fill: '#2E9E6A' }, g);
      this.lv = [];
      for (const edge of [0, 1920]) for (let i = 0; i < 9; i++) {
        const y = -60 + i * 145 + srnd(-20, 20), s = srnd(.8, 1.25), base = (edge ? 0 : 180) + srnd(-35, 35);
        const lg = el('g', {}, g), inner = el('g', {}, lg);
        el('path', { d: leafD, fill: ['#3BB57C', '#2E9E6A', '#5CC98F', '#1F7A52'][(i + (edge ? 1 : 0)) % 4] }, inner);
        el('path', { d: 'M10 0C120 -8 230 -6 330 0', stroke: '#1B6646', 'stroke-width': 6, fill: 'none', 'stroke-linecap': 'round' }, inner);
        for (let k = 1; k < 5; k++) el('path', { d: `M${k * 62} -2 l40 -36 M${k * 62} 2 l40 36`, stroke: '#1B6646', 'stroke-width': 4, opacity: .5, 'stroke-linecap': 'round' }, inner);
        this.lv.push({ lg, x: edge + (edge ? -40 : 40), y, s, base, ph: srnd(0, 6) });
      }
      const draw = X => { g.setAttribute('transform', `translate(${X.toFixed(1)} 0)`); const t = performance.now() / 1000;
        this.lv.forEach(l => l.lg.setAttribute('transform', `translate(${l.x} ${l.y}) rotate(${(l.base + Math.sin(t * 7 + l.ph) * 9).toFixed(1)}) scale(${l.s})`)); };
      this.draw = draw; await tween(720, e => draw(lerp(2350, 0, e)), ease.inOut); },
    async reveal() { await tween(760, e => this.draw(lerp(0, -2400, e)), ease.inOut); this.g.remove(); },
  },
  wave: {
    band(top, bot, t, ph) { let d = ''; for (let x = -20; x <= 1940; x += 60) d += (x === -20 ? 'M' : 'L') + x + ' ' + (top + Math.sin(x / 150 + t * 5 + ph) * 34 + Math.sin(x / 61 - t * 3) * 10).toFixed(1);
      for (let x = 1940; x >= -20; x -= 60) d += ' L' + x + ' ' + (bot + Math.sin(x / 170 + t * 4 + ph) * 34).toFixed(1); return d + 'Z'; },
    async cover() { this.p = ['#BFF3EE', '#19A7B5', '#0C5C6E'].map(c => el('path', { fill: c }, FX));
      await tween(760, (e, p) => { const t = performance.now() / 1000;
        this.p.forEach((n, i) => { const q = ease.inOut(clamp((p - i * .1) / .8, 0, 1)); n.setAttribute('d', this.band(lerp(1200, -180, q), 1500, t, i)); }); }); },
    async reveal() { await tween(860, (e, p) => { const t = performance.now() / 1000;
        this.p.forEach((n, i) => { const q = ease.inOut(clamp((p - (2 - i) * .1) / .8, 0, 1)); n.setAttribute('d', this.band(lerp(-180, -400, q), lerp(1500, -260, q), t, i)); }); });
      this.p.forEach(n => n.remove()); },
  },
  bubbles: {
    async cover(o) { this.g = el('g', {}, FX); this.c = [];
      const cols = ['#FF6F59', '#FFC93C', '#FF8FAB', '#19A7B5', '#FFF8EC'];
      for (let y = 0; y <= 1080 + 100; y += 170) for (let x = 0; x <= 1920 + 100; x += 170) {
        const xx = x + ((y / 170) % 2) * 85, dist = Math.hypot(xx - o.x, y - o.y) / 2200;
        this.c.push({ n: el('circle', { cx: xx, cy: y, r: 0, fill: cols[(Math.round(xx / 170) + Math.round(y / 170)) % cols.length] }, this.g), d: dist }); }
      await tween(900, (e, p) => this.c.forEach(c => c.n.setAttribute('r', (ease.back(clamp((p - c.d * .55) / .45, 0, 1)) * 140).toFixed(1)))); },
    async reveal() { await tween(800, (e, p) => this.c.forEach(c => c.n.setAttribute('r', ((1 - ease.in(clamp((p - c.d * .5) / .5, 0, 1))) * 140).toFixed(1))));
      this.g.remove(); },
  },
  stripes: {
    async cover() { this.g = el('g', { transform: 'rotate(-18 960 540)' }, FX); const cols = ['#FF6F59', '#FFC93C', '#FF8FAB', '#3A2B5C', '#19A7B5'];
      this.r = []; for (let i = 0; i < 9; i++) this.r.push(el('rect', { x: -600, y: -700 + i * 290, width: 3200, height: 300, rx: 0, fill: cols[i % cols.length] }, this.g));
      await tween(720, (e, p) => this.r.forEach((r, i) => r.setAttribute('transform', `translate(${lerp(3400 * (i % 2 ? -1 : 1), 0, ease.inOut(clamp((p - i * .04) / .68, 0, 1))).toFixed(1)} 0)`))); },
    async reveal() { await tween(760, (e, p) => this.r.forEach((r, i) => r.setAttribute('transform', `translate(${lerp(0, 3400 * (i % 2 ? 1 : -1), ease.inOut(clamp((p - i * .04) / .68, 0, 1))).toFixed(1)} 0)`)));
      this.g.remove(); },
  },
};

/* ═══════════════════════ ENTRANCE CHOREOGRAPHY ═══════════════════════ */
function splitLetters(node) {
  [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) { const f = document.createDocumentFragment();
      [...n.textContent].forEach(ch => { if (ch === ' ') f.appendChild(document.createTextNode(' ')); else { const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; f.appendChild(s); } });
      n.replaceWith(f); }
    else if (n.nodeType === 1 && n.tagName !== 'BR') splitLetters(n);
  });
}
$$('[data-a="drop"]').forEach(splitLetters);
function enter(slide) {
  $$('[data-a]', slide).forEach(n => {
    const d = +(n.dataset.d || 0), type = n.dataset.a;
    if (type === 'drop') $$('.ch', n).forEach((c, i) => c.animate([
      { transform: 'translateY(-520px) rotate(-14deg) scale(.9,1.15)', opacity: 0 },
      { transform: 'translateY(0) rotate(0) scale(1.28,.72)', opacity: 1, offset: .5 },
      { transform: 'translateY(-46px) scale(.94,1.08)', offset: .7 },
      { transform: 'translateY(0) scale(1.08,.93)', offset: .86 }, { transform: 'none', opacity: 1 }],
      { duration: 1000, delay: d + 180 + i * 65, easing: 'cubic-bezier(.33,0,.4,1)', fill: 'backwards' }));
    else if (type === 'rise') n.animate([{ transform: 'translateY(90px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 900, delay: d + 200, easing: 'cubic-bezier(.34,1.4,.64,1)', fill: 'backwards' });
    else if (type === 'pop') n.animate([{ transform: 'scale(.3) rotate(-10deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(2deg)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }],
      { duration: 800, delay: d + 200, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'backwards' });
    else if (type === 'stagger') [...n.children].forEach((c, i) => c.animate([{ transform: 'translateY(40px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 650, delay: d + 300 + i * 55, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' }));
  });
  const fn = SCENES[slide.id]; fn && fn.enter && fn.enter();
}

/* ═══════════════════════ DECK ═══════════════════════ */
const slides = $$('.slide'); let cur = -1, busy = false, lastTap = { x: 1700, y: 1000 };
const eggsBox = $('#eggs');
slides.forEach((s, i) => { const b = document.createElement('button'); b.innerHTML = `<svg viewBox="0 0 34 42"><path d="M17 2C27 2 32 18 32 26C32 35 25 40 17 40C9 40 2 35 2 26C2 18 7 2 17 2Z"/></svg>`;
  b.addEventListener('click', () => go(i)); eggsBox.appendChild(b); });
function chrome(i) {
  $$('button', eggsBox).forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); });
  const n = $('#title .n'), old = n.firstElementChild, nu = document.createElement('span'); nu.textContent = String(i + 1).padStart(2, '0');
  n.appendChild(nu); old.animate([{ transform: 'none' }, { transform: 'translateY(-60px)' }], { duration: 500, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = () => old.remove();
  nu.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-52px)' }], { duration: 500, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = function () { nu.getAnimations().forEach(a => a.cancel()); };
  const t = $('#title .t'); t.textContent = slides[i].dataset.title;
  t.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  $('[data-go="prev"]').disabled = i === 0; $('.navb.next').disabled = i === slides.length - 1;
}
function setLive() { $$('chubby-dodo').forEach(d => d.live = !!d.closest('.slide.active')); }
async function go(i, instant) {
  if (busy || i === cur || i < 0 || i >= slides.length) return;
  const to = slides[i], from = slides[cur];
  if (instant || !from) {
    from && from.classList.remove('active'); to.classList.add('active'); cur = i; setLive(); setSky(to.dataset.sky);
    cam.t = cam.x = i * CAM_STEP; chrome(i); enter(to); return; }
  busy = true; sfx.whoosh();
  const tr = TR[to.dataset.tr] || TR.blob;
  const leaving = SCENES[from.id]; leaving && leaving.leave && leaving.leave();
  await tr.cover(lastTap);
  from.classList.remove('active'); to.classList.add('active'); cur = i; setLive(); setSky(to.dataset.sky); cam.t = i * CAM_STEP; chrome(i);
  enter(to);
  await tr.reveal();
  busy = false;
}
document.addEventListener('keydown', () => { gestured = true; ac(); }, true);
document.addEventListener('pointerdown', e => { gestured = true; ac(); const [x, y] = toStage(e.clientX, e.clientY); lastTap = { x, y }; }, true);
$$('[data-go]').forEach(b => b.addEventListener('click', () => go(cur + (b.dataset.go === 'next' ? 1 : -1))));
addEventListener('keydown', e => { if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { lastTap = { x: 1800, y: 1000 }; go(cur + 1); } if (['ArrowLeft', 'PageUp'].includes(e.key)) { lastTap = { x: 120, y: 1000 }; go(cur - 1); } });


/* ─────────── ElevenLabs clips (pre-generated, embedded) with real lip sync ─────────── */
const voiceBufs = {};
async function voiceBuf(key) {
  const a = ac(); if (!a || !window.VOICE || !VOICE[key]) return null; if (voiceBufs[key]) return voiceBufs[key];
  const bin = atob(VOICE[key].split(',')[1]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  voiceBufs[key] = await new Promise((res, rej) => a.decodeAudioData(u.buffer, res, rej)); return voiceBufs[key];
}
async function playVoice(key, dodo) {
  let buf = null; try { buf = await voiceBuf(key); } catch (e) {}
  const a = ac();
  if (!a || !buf || muted) { dodo && dodo.talk(.8); if (!buf && !muted) speak(key, null); return; }
  const src = a.createBufferSource(), an = a.createAnalyser(), g = a.createGain(); an.fftSize = 512; g.gain.value = 1.4;
  src.buffer = buf; src.connect(an); an.connect(g); g.connect(a.destination);
  const data = new Uint8Array(an.fftSize); let on = true; src.onended = () => { on = false; dodo && dodo.setAudioLevel(0); };
  src.start();
  (function loop() { if (!on) return; an.getByteTimeDomainData(data); let s = 0; for (let i = 0; i < data.length; i++) { const x = (data[i] - 128) / 128; s += x * x; }
    dodo && dodo.setAudioLevel(Math.min(1, Math.sqrt(s / data.length) * 5.5)); requestAnimationFrame(loop); })();
}

/* ─────────── helpers ─────────── */
function bubble(node, text, ms = 2200) {
  node.textContent = text; node.getAnimations().forEach(a => a.cancel());
  node.animate([{ transform: 'scale(.2) rotate(-8deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(2deg)', opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }],
    { duration: 520, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'forwards' });
  clearTimeout(node._t); node._t = setTimeout(() => node.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.8) translateY(10px)' }], { duration: 300, fill: 'forwards' }), ms);
}
/* fly an absolutely-positioned element along an arc to stage point (x,y) */
function flyTo(node, x, y, { arc = 220, dur = 650, spin = 0, endScale = 1 } = {}) {
  const x0 = node.offsetLeft, y0 = node.offsetTop, dx = x - x0, dy = y - y0, kf = [];
  for (let k = 0; k <= 16; k++) { const p = k / 16, a = -Math.sin(p * Math.PI) * arc, s = lerp(1, endScale, p) * (1 + Math.sin(p * Math.PI) * .2);
    kf.push({ transform: `translate(${(dx * p).toFixed(1)}px,${(dy * p + a).toFixed(1)}px) rotate(${(spin * ease.inOut(p)).toFixed(1)}deg) scale(${s.toFixed(3)})`, offset: p }); }
  return node.animate(kf, { duration: dur, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' }).finished;
}
function shakeEl(node) { return node.animate([{ transform: 'none' }, { transform: 'translateX(-20px) rotate(-4deg)' }, { transform: 'translateX(16px) rotate(3deg)' }, { transform: 'translateX(-8px)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' }); }
function popEl(node, d = 0) { return node.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 600, delay: d, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'backwards' }); }
function squishEl(node) { return node.animate([{ transform: 'scale(1.2,.8)' }, { transform: 'scale(.92,1.08)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
const score = { got: 0, add(n = 1) { this.got += n; } };
