/* Task 4 of the New Year countdown: Where's the cat? */
import { createWorld } from './world.js';
import { Input } from './input.js';
import * as Snd from './sound.js';

const $ = s => document.querySelector(s), app = $('#app'), wait = ms => new Promise(r => setTimeout(r, ms)), arg = new URLSearchParams(location.hash.slice(1));
const TASK = 4, ROUNDS = [
  { at: 'tree', noun: 'tree', ok: 'under', opts: ['under', 'on', 'in'] },
  { at: 'chair', noun: 'armchair', ok: 'on', opts: ['under', 'on', 'behind'] },
  { at: 'box', noun: 'box', ok: 'in', opts: ['on', 'in', 'behind'] },
  { at: 'next', noun: 'fireplace', ok: 'next to', opts: ['on', 'in', 'next to'] },
  { at: 'behind', noun: 'armchair', ok: 'behind', opts: ['on', 'behind', 'in front of'] },
  { at: 'front', noun: 'fireplace', ok: 'in front of', opts: ['in', 'behind', 'in front of'] }
];
const S = { now: 0, solved: ROUNDS.map(() => false), busy: true, end: false }; let world = null, navTill = 0, calmTill = 0, token = 0;

// ---------- pieces of the page ----------
const COL = ['#a63a44', '#cf7b36', '#3f7d5f', '#b98d38'], wire = $('#wire path'), bulbs = [], paws = [];
for (let i = 0; i < 10; i++) {
  const b = document.createElement('button'); b.className = 'bulb' + (i + 1 === TASK ? ' now' : ''); b.dataset.tap = 'task'; b.dataset.n = i + 1; b.setAttribute('aria-label', 'Task ' + (i + 1)); b.style.setProperty('--c', COL[i % 4]);
  b.innerHTML = `<svg viewBox="0 0 52 62"><path class="g" d="M26 10C40 10 48 23 48 35.5C48 49 38 58 26 58S4 49 4 35.5C4 23 12 10 26 10z"/><path class="h" d="M12 31c1-7 5-11.5 9-13" style="fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round"/><rect x="19" y="1" width="14" height="12" rx="3.5" fill="#4c3a2c"/></svg><b>${i + 1}</b>`; $('#garland').append(b); bulbs.push(b);
}
ROUNDS.forEach((r, i) => { const b = document.createElement('button'); b.className = 'paw'; b.dataset.tap = 'round'; b.dataset.n = i; b.setAttribute('aria-label', 'Round ' + (i + 1)); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 11.200c3.1 0 5.9 3.1 5.9 5.9 0 2.1-1.5 3.1-3.2 3.1-1.1 0-1.7-.5-2.7-.5s-1.6.5-2.7.5c-1.7 0-3.2-1-3.2-3.1 0-2.8 2.8-5.9 5.9-5.900z"/><ellipse cx="8.6" cy="6.4" rx="2" ry="2.7"/><ellipse cx="15.4" cy="6.4" rx="2" ry="2.7"/><ellipse cx="4.2" cy="11.3" rx="1.8" ry="2.4"/><ellipse cx="19.8" cy="11.3" rx="1.8" ry="2.4"/></svg>'; $('#paws').append(b); paws.push(b); });
const lamps = []; { const g = $('#load svg'); for (let i = 0; i < 10; i++) { const t = (i + .5) / 10, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', 10 * (1 - t) ** 2 + 640 * t * (1 - t) + 630 * t * t); c.setAttribute('cy', 26 * (1 - t) ** 2 + 300 * t * (1 - t) + 26 * t * t + 12); c.setAttribute('r', 13); c.style.setProperty('--c', ['#ffb35c', '#ff7f6b', '#ffe2a0', '#86dba8', '#ffa24a'][i % 5]); g.append(c); lamps.push(c); } }
const progress = async p => { lamps.forEach((c, i) => c.classList.toggle('on', p * 10 >= i + .98)); $('#pct').textContent = Math.round(p * 100) + '%'; $('#load').setAttribute('aria-valuenow', Math.round(p * 100)); await new Promise(r => setTimeout(r, 0)); };

// ---------- files inside the page ----------
const A = {
  text: n => document.getElementById('a-' + n)?.textContent, has: n => !!document.getElementById('a-' + n),
  bytes(n) { const e = document.getElementById('a-' + n), s = e.textContent; e.remove(); if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
  async image(n) {
    const f = new Blob([this.bytes(n)], { type: 'image/webp' });
    try { return await createImageBitmap(f, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { const i = new Image(); i.src = URL.createObjectURL(f); await i.decode(); return i; }
  }
};

// ---------- the same task with flat pictures ----------
function flatWorld() {
  const box = $('#flat'), P = {}; box.hidden = false; $('#gl').style.display = 'none';
  for (const r of [...ROUNDS, { at: 'wide' }]) if (A.has('flat-' + r.at)) { const d = document.createElement('div'); d.style.backgroundImage = `url(data:image/webp;base64,${A.text('flat-' + r.at)})`; d.style.backgroundPositionX = { next: '80%', behind: '34%' }[r.at] || '50%'; if (r.at === 'tree') d.style.backgroundPositionY = '88%'; box.append(d); P[r.at] = d; }
  const on = k => { for (const n in P) P[n].classList.toggle('on', n === k); }; let cur = 'tree';
  return { flat: true, place(k) { cur = k; }, goto(k, t, i) { on(k); if (i) this.resize(0, innerHeight, i); return wait(500); }, travel(k, i) { cur = k; return this.goto(k, 0, i); }, steps() {}, happy: () => wait(300), async no() { P[cur]?.classList.add('no'); await wait(520); P[cur]?.classList.remove('no'); }, resize(w, h, i) { box.style.height = Math.round(h - i.bottom + (S.end ? i.bottom : 34)) + 'px'; }, gaze() {}, clearHappy() {} };
}

// ---------- rounds ----------
const RD = () => ROUNDS[S.now];
function card() {
  const r = RD(), ok = S.solved[S.now]; app.classList.toggle('solved', ok); app.classList.toggle('end', S.end);
  $('#say').innerHTML = `It’s <span class="gap"><span>${r.ok}</span></span> the ${r.noun}.`; $('#say').setAttribute('aria-label', ok ? `It’s ${r.ok} the ${r.noun}.` : `It’s … the ${r.noun}.`);
  $('#opts').replaceChildren(...r.opts.map(o => { const b = document.createElement('button'); b.className = 'opt' + (ok && o === r.ok ? ' good' : ''); b.dataset.tap = 'opt'; b.dataset.v = o; b.textContent = o; return b; })); status();
}
function status() {
  paws.forEach((p, i) => { p.classList.toggle('done', S.solved[i]); p.classList.toggle('now', i === S.now && !S.end); }); const all = S.solved.every(Boolean); bulbs[TASK - 1].classList.toggle('done', all);
  const n = $('#bNext'), go = S.solved[S.now] || S.end; n.disabled = !go || S.busy; n.classList.toggle('go', go && !S.busy); app.classList.toggle('busy', S.busy); save();
}
async function show(i, first) {
  const me = ++token; S.busy = true; S.end = false; S.now = i; dot(null); Input.page('r' + i); card(); world.clearHappy(); const k = RD().at;
  if (first) { world.place(k); await world.goto(k, 2, insets()); } else { Snd.move(); await world.travel(k, insets()); }
  if (me !== token) return; S.busy = false; calmTill = performance.now() + 150; if (S.solved[i]) world.happy(); status();
}
async function answer(el) {
  if (S.busy || S.end || S.solved[S.now] || performance.now() < calmTill || el.classList.contains('bad')) return;
  if (el.dataset.v === RD().ok) { S.solved[S.now] = true; dot(null); el.classList.add('good'); Snd.good(); app.classList.add('solved'); $('#say').setAttribute('aria-label', `It’s ${RD().ok} the ${RD().noun}.`); navTill = performance.now() + 700; status(); world.happy(); }
  else { el.classList.add('bad'); Snd.bad(); world.no(); await wait(900); el.classList.remove('bad'); }
}
async function next() {
  if (performance.now() < navTill || S.busy) return; navTill = performance.now() + 600;
  if (S.end) { S.solved.fill(false); return show(0); }
  if (S.now < ROUNDS.length - 1) return show(S.now + 1);
  const me = ++token; S.busy = true; S.end = true; Input.page('end'); card(); world.clearHappy(); Snd.move(); await world.goto('wide', 2.4, insets(true)); if (me !== token) return; S.busy = false; status(); world.happy();
}
const TAP = {
  opt: answer, next, task: el => { if (+el.dataset.n === TASK) return; el.classList.remove('soon'); void el.offsetWidth; el.classList.add('soon'); Snd.soft(); },
  round: el => { const i = +el.dataset.n, open = S.solved.indexOf(false); if (S.busy || i === S.now && !S.end || i > (open < 0 ? 9 : open)) return; show(i); },
  pen: () => { const v = Input.pen(!Input.penOn); $('#bPen').classList.toggle('on', v); $('#bPen').setAttribute('aria-pressed', v); if (v) dot(null); }, erase: () => Input.erase(),
  sound: el => { const v = el.classList.toggle('off'); el.setAttribute('aria-pressed', v); Snd.mute(v); if (!v) Snd.soft(); }
};
Input.onTap = el => TAP[el.dataset.tap]?.(el); Input.onInk = v => { $('#bErase').hidden = !v; };

// ---------- the red light spot ----------
const spot = $('#dot'); let spotOff = 0;
function dot(x, y) {
  clearTimeout(spotOff); if (x === null) { spotOff = setTimeout(() => spot.classList.remove('on'), S.solved[S.now] ? 0 : 450); return; }
  if (S.solved[S.now] || S.end || Input.penOn) return spot.classList.remove('on'); spot.style.transform = `translate3d(${x}px,${y}px,0)`; spot.classList.add('on'); world?.gaze(x, y); spotOff = setTimeout(() => spot.classList.remove('on'), 2500);
}
Input.onPoint = dot;

// ---------- size ----------
const insets = end => ({ top: $('#garland').getBoundingClientRect().bottom + 2, bottom: end ? 30 : innerHeight - $('#card').offsetTop + 10, left: 0, right: 0 });
function layout() {
  const w = innerWidth, h = innerHeight, g = $('#garland').getBoundingClientRect(), k = g.height / 92, pad = w < 560 ? 4 : 26, y = t => 4 + 20 * k * (1 - (2 * t - 1) ** 2); let d = '';
  for (let i = 0; i <= 40; i++) d += (i ? 'L' : 'M') + (w * i / 40).toFixed(1) + ' ' + y(i / 40).toFixed(1); wire.setAttribute('d', d);
  bulbs.forEach((b, i) => { const x = pad + (w - 2 * pad) * (i + .5) / 10; b.style.left = x + 'px'; b.style.top = y(x / w) - 2 + 'px'; });
  Input.size(w, h); world?.resize(w, h, insets(S.end));
}
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 250));

const hot = window.claude?.hot; function save() { try { hot?.snapshot?.(() => ({ now: S.now, solved: S.solved })); } catch (e) {} }
async function start(data) {
  if (Array.isArray(data?.solved) && data.solved.length === 6) { S.solved = data.solved; S.now = Math.min(5, data.now | 0); } if (arg.has('r')) S.now = +arg.get('r');
  await document.fonts?.load?.('700 40px Playpen').catch(() => {}); card(); layout(); if (A.has('bells')) Snd.load(A.bytes('bells'));
  try { if (arg.has('flat')) throw Error('flat'); world = await createWorld($('#gl'), A, progress); if (arg.has('q')) world.fix(+arg.get('q')); }
  catch (e) { console.warn('3D is not available:', e.message); world = flatWorld(); }
  world.steps(v => v === 9 ? Snd.jump() : Snd.step()); layout(); const k = RD().at;
  if (!world.flat) {
    world.place(k); await world.goto('wide', 0); await progress(.8); await world.compile(); await progress(.94); world.showAll(true); world.frame(0); await progress(.98); world.showAll(false); world.place(k); world.frame(0); await progress(1); let last = 0; const loop = t => { if (stop) return; const dt = Math.max(0, (t - last) / 1000); if (last) world.frame(Math.min(dt, .05), dt); last = t; if (!stop) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    const flat = () => { if (stop) return; stop = true; world = lesson.world = flatWorld(); layout(); if (S.end) { ++token; S.busy = false; world.goto('wide', 0, insets(true)); status(); } else show(S.now, true); }; world.lost(e => { e.preventDefault(); flat(); }); world.slow(flat);
  } else await progress(1);
  $('#load').classList.add('off'); setTimeout(() => $('#load').remove(), 800); show(S.now, true); window.lesson = { S, world, ROUNDS, Snd };
}
let stop = false;
hot?.ready ? hot.ready(start) : start(hot?.data);
