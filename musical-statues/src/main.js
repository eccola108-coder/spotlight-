/* Musical Statues: the lesson itself – scenes, tasks and buttons. */
import { inflateSync } from 'fflate'; import { unpack } from './pack.js'; import { Party, CAMS } from './party.js'; import { SCENES, INSTR, INSTR_RU, OWN, OWN_RU, TAGS, VOICE } from './lessons.js'; import { Sound } from './audio.js'; import { Input } from './input.js'; import { BPM } from './poses.js';
const $ = s => document.querySelector(s), stage = $('#stage'), text = $('#text'), tagBox = $('#tags'), world = $('#world'), body = document.body, { min, max, hypot, random } = Math, N = SCENES.length;
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches, RED = 650;
function h(tag, cls = '', kids = [], o = {}) { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of [].concat(kids)) if (k !== null && k !== undefined) e.append(k); if (o.tap) { e._tap = o.tap; e.dataset.tap = ''; if (tag !== 'button') { e.tabIndex = 0; e.setAttribute('role', 'button'); } } if (o.v) e.dataset.v = o.v; if (o.ru) e.lang = 'ru'; if (o.label) e.setAttribute('aria-label', o.label); return e; }
const ru = t => h('p', 'ru', t, { ru: 1 }), say = (id, o) => Sound.say([].concat(id), { each: mark, ...o }), cap = s => s[0].toUpperCase() + s.slice(1);
function mark(id) { for (const e of document.querySelectorAll('[data-v]')) e.classList.toggle('say', e.dataset.v === id); }
let P, cur = 0, tok = 0, U = 1, port = false, W = 1, H = 1, Q = 1, st = [], view = 'cover', tagList = [], game = null, playing = false, lastBurst = 0, camNow = 'cover';
const fresh = () => st = SCENES.map(() => ({ step: 0 })), later = (ms, f) => { const my = tok; return setTimeout(() => my === tok && f(), ms); };

/* ---------- people ---------- */
function aliveAt(i) { const S = new Set(); if (i === 0 || i > 8) return Object.keys(P.A); SCENES.forEach((c, k) => { if (c.who && solved(k)) c.who.forEach(n => S.add(n)); if (c.find && st[k].found) st[k].found.forEach(n => S.add(n)); }); if (SCENES[i].clothes && st[i].step === 1) SCENES[i].who.forEach(n => S.add(n)); return [...S]; }
const last = c => c.find ? 3 : 2, solved = k => { const c = SCENES[k], s = st[k]; return c.id === 'ask' || c.id === 'task' ? s.step >= (c.find ? 2 : 2) : false; };
const complete = k => { const c = SCENES[k], s = st[k]; return c.id === 'ask' || c.id === 'task' ? s.step >= last(c) : c.id === 'pairs' ? s.open && s.open.size === 7 : c.id === 'describe' ? s.open && s.open.size === 6 : true; };
function people(i, now) { const on = aliveAt(i), c = SCENES[i]; let d = 0; for (const n in P.A) { const f = P.A[n], a = on.includes(n); f.hold = !!(c.clothes && st[i].step === 1 && c.who.includes(n)); if (now) { P.set(n, a); if (f.hold) f.amp = 0; } else if (a) { if (f.goal !== 1) P.thaw(n, d += .12); } else P.freeze(n); } }
const at = (n, b, o) => P.project(P.hand(n, b, o));
function headOf(ns, y, z = 0) { let x = 0, yy = 1e9; for (const n of ns) { const p = at(n, 'head', [0, y, z]); x += p.x / ns.length; yy = min(yy, p.y); } return { x, y: yy }; }
function person(x, y, pad = 1) { let best = null, bs = 1; for (const n in P.A) { const f = P.A[n]; if (f.gone > .5) continue; const a = at(n, 'head', [0, .24, 0]), b = P.project(f.root.position), L = hypot(a.x - b.x, a.y - b.y), t = max(0, min(1, ((x - b.x) * (a.x - b.x) + (y - b.y) * (a.y - b.y)) / (L * L))), d = hypot(x - b.x - (a.x - b.x) * t, y - b.y - (a.y - b.y) * t) / max(L * .20 * pad, 26 * U), s = d + (a.z - .9) * 2; if (d < 1 && s < bs) { bs = s; best = n; } } return best; }
const WEAR = [['tophat', 'clownA', 'head', [-.02, .37, -.03], .17], ['tophat', 'clownA', 'head', [0, .28, .02], .12], ['rednose', 'clownA', 'head', [0, .085, .19], .065], ['rednose', 'clownB', 'head', [0, .085, .19], .065], ['flower', 'clownA', 'chest', [.078, .175, .12], .07], ['wig', 'clownB', 'head', [.15, .16, .02], .10], ['wig', 'clownB', 'head', [-.15, .16, .02], .10], ['wig', 'clownB', 'head', [0, .27, .06], .10], ['bowtie', 'clownB', 'chest', [0, .238, .11], .055], ['coat', 'clownB', 'chest', [-.04, .10, .12], .09], ['coat', 'clownB', 'chest', [.05, .06, .12], .09], ['coat', 'clownB', 'hips', [0, -.06, .12], .13], ['coat', 'clownB', 'farmL', [0, -.05, 0], .08], ['coat', 'clownB', 'farmR', [0, -.05, 0], .08], ['shoes', 'clownA', 'footL', [0, 0, .05], .11], ['shoes', 'clownA', 'footR', [0, 0, .05], .11], ['shoes', 'clownB', 'footL', [0, 0, .05], .11], ['shoes', 'clownB', 'footR', [0, 0, .05], .11]];
function wear(x, y) { const m = at('clownA', 'hips', [0, 0, 0]), k = P.project(P.A.clownA.root.position), px = hypot(m.x - k.x, m.y - k.y) / .75; let b = null, s = 1; for (const w of WEAR) { const p = at(w[1], w[2], w[3]), d = hypot(x - p.x, y - p.y) / max(w[4] * px, 25 * U); if (d < s) { s = d; b = w; } } return b; }

/* ---------- names and labels that follow the 3D picture ---------- */
function tag(id, t, where, tap) { const s = h('span', '', t), e = h('div', 'tag pop', s, { tap: tap || (() => say(id)), v: id }); e.style.animationDelay = tagList.length * .07 + 's'; tagBox.append(e); const o = { e, where, w: 0, h: 0, x: 0, y: 0 }; tagList.push(o); return o; }
function place() {
  if (!tagList.length) return; for (const o of tagList) { if (!o.w) { o.w = o.e.offsetWidth; o.h = o.e.offsetHeight; } const p = o.where(); o.x = max(o.w / 2 + 6, min(W - o.w / 2 - 6, p.x)); o.y = p.y - o.h / 2; } const top = view === 'names' ? text.offsetTop + text.offsetHeight + 6 : 4;
  const fit = o => { o.x = max(o.w / 2 + 5, min(W - o.w / 2 - 5, o.x)); }; for (let k = 0; k < 5; k++) { tagList.forEach(fit); for (const a of tagList) for (const b of tagList) if (a !== b) { const dx = (a.w + b.w) / 2 + 5 - Math.abs(a.x - b.x), dy = (a.h + b.h) / 2 + 5 - Math.abs(a.y - b.y); if (dx > 0 && dy > 0) { if (dx < dy * 1.4) { const s = a.x < b.x ? -1 : 1; a.x += s * dx / 2; b.x -= s * dx / 2; } else if (a.y <= b.y) a.y -= dy; } } }
  for (const o of tagList) { o.y = max(o.y, top + o.h / 2); fit(o); if (o.l) { const dx = o.ax - o.x, dy = o.ay - o.y; o.l.style.width = hypot(dx, dy) + 'px'; o.l.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`; } } for (const o of tagList) o.e.style.transform = `translate(${(o.x - o.w / 2).toFixed(1)}px,${(o.y - o.h / 2).toFixed(1)}px)`;
}
function miss(x, y) { const e = h('i', 'miss'); e.style.left = x + 'px'; e.style.top = y + 'px'; tagBox.append(e); setTimeout(() => e.remove(), 720); Sound.drop('no'); }
const worldTap = f => { world._tap = f; if (f) world.dataset.tap = ''; else delete world.dataset.tap; };

/* ---------- confetti ---------- */
const fxC = $('#fx'), g = fxC.getContext('2d'), bits = [], COL = ['#c0605c', '#d9b56e', '#7f9fb0', '#efe3d6', '#7fa38c', '#a5749a'];
function burst(x, y, n = 26) { if (calmMotion) return; for (let i = 0; i < n; i++) { const a = -Math.PI * (.12 + .76 * random()), v = (240 + 330 * random()) * U; bits.push({ x, y, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v, r: random() * 6, vr: (random() - .5) * 9, s: (5 + 5 * random()) * U, c: COL[i % 6], t: 0, p: random() * 6 }); } }
function confetti(dt) { if (!bits.length) return; g.clearRect(0, 0, W, H); for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.vy += 620 * U * dt; const k = 1 - 2.3 * dt; b.vx *= k; b.vy *= k; b.x += b.vx * dt + Math.sin(b.t * 5 + b.p) * 14 * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.t > 3 || b.y > H + 20) { bits.splice(i, 1); continue; } g.save(); g.globalAlpha = min(1, (3 - b.t) / .7); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(b.t * 6 + b.p)); g.fillStyle = b.c; g.fillRect(-b.s, -b.s * .6, b.s * 2, b.s * 1.2); g.restore(); } if (!bits.length) g.clearRect(0, 0, W, H); }

/* ---------- camera ---------- */
const AREA = { land: { cover: [.42, .05, .58, .84], play: [0, .02, 1, .95], names: [.01, .23, .98, .70], col: [.43, .05, .55, .83], pairs: [.60, .05, .40, .83] }, port: { cover: [.05, .38, .90, .50], play: [.01, .2, .98, .7], names: [.01, .24, .98, .64], col: [.02, .035, .96, .42], pairs: [.02, .03, .96, .25] } };
const area = v => P.area = AREA[port ? 'port' : 'land'][v];
function fly(c, t = 1.3) { camNow = c; P.fly(c, calmMotion ? .01 : t); }
function setView(v) { view = v; stage.className = `${port ? 'port' : 'land'} v-${v === 'play' ? 'names' : v}${v === 'play' ? ' play' : ''}`; if (v === 'play') stage.classList.remove('v-names'); if (P) area(v); }

/* ---------- pieces of a page ---------- */
const cue = c => h('div', 'cue', [h('b', '', c.n), h('span', '', c.cue)]);
const line = (w, l) => { const e = h('div', 'line ' + w, [h('i', '', w), h('p', '', l[0]), ru(l[1])], { tap: () => say(l[2]), v: l[2] }); return e; };
const pill = (t, f, go = 1) => h('button', 'pill' + (go ? ' go' : ''), t, { tap: f });
function win(who, d = 0) { who.forEach((n, i) => { P.A[n].hold = false; P.thaw(n, d + i * .25); }); later(d * 1000 + 700, () => { const p = headOf(who, .1); burst(p.x, p.y, 26); }); }
function next(i, step) { st[i].step = step; render(true); }

const PAGE = {
  cover() { text.append(h('p', 'eyebrow', 'Spotlight 6 · Module 5b · Exercise 8'), h('h1', '', [h('span', 'm', 'Musical'), h('span', 's', 'Statues')]), h('p', 'sub', 'Ask, answer – and bring the party back to life.')); const b = pill('Start', start); b.id = 'bStart'; b.disabled = !P; text.append(b); },
  names() { text.append(h('h2', '', INSTR.join(' '), { tap: () => say(['instr1', 'instr2']) }), ru(INSTR_RU), h('p', 'own', OWN, { tap: () => say('own'), v: 'own' }), ru(OWN_RU)); for (const [id, t, ns, y, z] of TAGS) tag(id, t, () => headOf(ns, y, z)); worldTap((x, y) => { const n = person(x, y); if (n) say(TAGS.find(q => q[2].includes({ sax: 'bass', trumpet: 'bass' }[n] || n))[0]); }); },
  ask(c, S, i) { text.append(cue(c)); if (S.step > 0) text.append(line('A', c.q)); if (S.step > 1) text.append(line('B', c.a)); if (S.step === 0) text.append(pill('Ask', () => { next(i, 1); say(c.q[2]); })); if (S.step === 1) text.append(pill('Answer', () => { next(i, 2); Sound.drop('ok'); say(c.a[2]); win(c.who, .3); })); },
  task(c, S, i) {
    text.append(cue(c)); if (S.step === 0) { tiles(c, S, i); return; } text.append(line('A', c.q));
    if (S.step === 1 && c.opts) { const o = h('div', 'opts'); c.opts.forEach((t, k) => o.append(h('button', 'opt', t, { tap() { const e = o.children[k]; if (o._l) return; if (k !== c.right) { e.classList.add('bad'); Sound.drop('no'); setTimeout(() => e.classList.remove('bad'), RED); return; } o._l = 1; e.classList.add('good'); Sound.drop('ok'); later(420, () => { next(i, 2); win(c.who, .2); say(c.a[2], { end: () => c.music && Sound.music(c.music, beat()) }); if (c.find) later(2300, () => fly(c.find.cam, 1.6)); }); } }))); text.append(o); }
    if (S.step === 1 && c.clothes) clothes(c, S, i);
    if (S.step > 1) { text.append(line('B', c.a)); if (c.a2) text.append(line('B', c.a2)); }
    if (S.step === 2 && c.find) find(c.find, S, i); if (S.step === 3) text.append(line('B', c.find.line));
  },
  pairs(c, S) { S.open = S.open || new Set(); const L = h('div', 'list'); SCENES.filter(q => q.q).forEach((q, k) => { const a = h('span', 'a', '', { tap: () => { if (S.open.has(k)) say(q.a2 ? [q.a[2], q.a2[2]] : q.a[2]); else { S.open.add(k); fill(); say(q.a2 ? [q.a[2], q.a2[2]] : q.a[2]); } fly(q.cam); } }), r = ru(''), r0 = ru(q.q[1]); const fill = () => { const o = S.open.has(k); a.className = 'a' + (o ? '' : ' shut'); a.textContent = o ? q.a[0] + (q.a2 ? ' ' + q.a2[0] : '') : 'Answer'; a.dataset.v = o ? q.a[2] : ''; r0.hidden = o; r.textContent = o ? q.q[1] + ' – ' + q.a[1] + (q.a2 ? ' ' + q.a2[1] : '') : ''; fit(); }; fill(); L.append(h('div', 'pair', [h('b', '', q.n), h('div', '', [h('span', 'q', q.q[0], { tap: () => { say(q.q[2]); fly(q.cam); }, v: q.q[2] }), r0, a, r])])); }); text.append(h('h2', '', 'Ask and answer in pairs.'), L); },
  describe(c, S, i) {
    S.open = S.open || new Set(); S.k = S.k ?? 0; const F = h('div', 'film'); c.shots.forEach((s, k) => { const v = h('canvas'); v.width = v.height = 260; if (snaps[k]) v.getContext('2d').drawImage(snaps[k], 0, 0, 260, 260); F.append(h('div', `pol${k === S.k ? ' act' : ''}${S.open.has(k) ? ' done' : ''}`, v, { tap: () => { S.k = k; Sound.hush(); render(true); fly(s[0]); if (S.open.has(k)) say(s[5]); else Sound.drop('tap'); }, label: 'Picture ' + (k + 1) })); });
    const s = c.shots[S.k], open = S.open.has(S.k), t = h('p', 'sent', open ? [s[1] + ' ', h('em', '', s[3]), (s[4] === '.' ? '' : ' ') + s[4]] : [s[1] + ' ', h('u', '', `(${s[2]})`), (s[4] === '.' ? '' : ' ') + s[4]], open ? { tap: () => say(s[5]), v: s[5] } : {}); text.append(h('h2', '', 'Describe the scene.'), F, t, ru(s[6])); if (!open) text.append(pill('Check', () => { S.open.add(S.k); render(true); Sound.drop('ok'); say(s[5]); const p = { x: W * (P.area[0] + P.area[2] / 2), y: H * (P.area[1] + P.area[3] * .4) }; burst(p.x, p.y, 18); }));
  },
  story(c, S) { const p = h('p', 'story'); c.text.forEach(([id, t, , cam], k) => p.append(h('span', '', t, { tap: () => { say(id); fly(cam, 1.6); }, v: id }), k < c.text.length - 1 ? ' ' : '')); const r = h('p', 'ru story', c.text.map(x => x[2]).join(' '), { ru: 1 }); text.append(h('h2', '', 'A great party!'), p, r); if (S.done) text.append(pill('Play again', () => go(0), 0)); },
};

/* ---------- build the question from words ---------- */
const flip = (els, fn) => { const a = els.map(e => e.getBoundingClientRect()); fn(); els.forEach((e, k) => { const b = e.getBoundingClientRect(), dx = a[k].left - b.left, dy = a[k].top - b.top; if ((dx || dy) && e.animate) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' }); }); };
function tiles(c, S, i) {
  const n = c.sol.length, row = h('div', 'row'), tray = h('div', 'tray'), slots = [], T = c.tray.map((t, k) => ({ t, k, at: -1 })), all = T.map(o => o.el = h('button', 'tile', o.t)); let lock = false;
  for (let k = 0; k < n; k++) { const s = h('span', 'slot'); slots.push(s); row.append(s); if (c.comma === k) row.append(h('b', 'p', ',')); } row.append(h('b', 'p', '?')); for (const o of T) { o.cell = h('span', 'cell', o.el); o.el._tap = () => tapped(o); o.el.dataset.tap = o.el.dataset.drag = ''; tray.append(o.cell); } text.append(row, tray); for (const o of T) o.cell.style.width = o.el.getBoundingClientRect().width + 'px';
  const show = () => { for (const o of T) { const p = o.at < 0 ? o.cell : slots[o.at]; if (o.el.parentNode !== p) p.append(o.el); o.el.textContent = o.at === 0 ? cap(o.t) : o.t; } slots.forEach((s, k) => s.classList.toggle('full', T.some(o => o.at === k))); S.at = T.map(o => o.at); }, by = k => T.find(o => o.at === k), move = f => { flip(all, () => { f(); show(); }); if (slots.every((_, k) => by(k))) { lock = true; later(420, check); } };
  function put(o, k) { move(() => { const p = by(k); if (p && p !== o) p.at = o.at; o.at = k; }); }
  function tapped(o) { if (lock) return; say(VOICE[o.t]); if (o.at >= 0) move(() => { o.at = -1; }); else { const k = slots.findIndex((_, q) => !by(q)); if (k >= 0) put(o, k); } }
  function check() {
    if (c.swap) { const [a, b] = c.swap; if (by(a).t === c.sol[b] && by(b).t === c.sol[a]) flip(all, () => { const x = by(a), y = by(b); x.at = b; y.at = a; show(); }); }
    const wrong = T.filter(o => o.at >= 0 && o.t !== c.sol[o.at]); if (wrong.length) { Sound.drop('no'); wrong.forEach(o => o.el.classList.add('bad')); later(RED + 60, () => { wrong.forEach(o => o.el.classList.remove('bad')); lock = false; move(() => wrong.forEach(o => { o.at = -1; })); }); return; }
    all.forEach((e, k) => T[k].at >= 0 && e.classList.add('good')); Sound.drop('ok'); later(800, () => { next(i, 1); if (c.clothes) { people(i); say([c.q[2], c.clothes[0][0]], { gap: 1.1 }); } else say(c.q[2]); });
  }
  const near = (x, y) => { let b = -1, d = 78 * U; slots.forEach((s, k) => { const r = s.getBoundingClientRect(), q = hypot(max(r.left - x, 0, x - r.right), max(r.top - y, 0, y - r.bottom)); if (q < d) { d = q; b = k; } }); return b; }, off = el => { el.classList.remove('lift'); el.style.transform = ''; slots.forEach(s => s.classList.remove('near')); }, of = el => T[all.indexOf(el)];
  game = { start(el) { if (!lock) { el.classList.add('lift'); say(VOICE[of(el).t]); } }, move(el, dx, dy, x, y) { if (lock) return; el.style.transform = `translate(${dx}px,${dy}px)`; const k = near(x, y); slots.forEach((s, q) => s.classList.toggle('near', q === k)); }, end(el, x, y) { if (lock) return off(el); const k = near(x, y), o = of(el), r = el.getBoundingClientRect(); off(el); const b = el.getBoundingClientRect(); if (k >= 0) put(o, k); else if (o.at >= 0) move(() => { o.at = -1; }); const e = el.getBoundingClientRect(); el.animate && el.animate([{ transform: `translate(${r.left - e.left}px,${r.top - e.top}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' }); }, cancel: off };
  if (S.at && S.at.length === T.length) { T.forEach((o, k) => { o.at = S.at[k]; }); show(); if (slots.every((_, k) => by(k))) { lock = true; later(420, check); } }
}

/* ---------- who is throwing streamers? ---------- */
function find(f, S, i) {
  S.found = S.found || []; text.append(h('h2', '', f.ask), ru(f.askRu), h('p', 'gap', [...f.who.flatMap((n, k) => [k ? ' and ' : '', h('span', 'blank', S.found.includes(n) ? f.names[k] : '\u00a0')]), ' ' + f.rest])); for (const n of S.found) tag(n, f.names[f.who.indexOf(n)], () => headOf([n], .52));
  worldTap((x, y) => { if (camNow !== f.cam) return; const n = person(x, y); if (!n || S.found.includes(n) || S.found.length > 1) return; if (!f.who.includes(n)) { miss(x, y); return; } S.found.push(n); P.thaw(n); Sound.drop('ok'); render(true); say(n); if (S.found.length === 2) later(1100, () => { next(i, 3); fly(f.cam2, 1.6); say(f.line[2]); later(900, () => { const p = headOf(f.who, .2); burst(p.x, p.y, 26); }); }); });
}
/* ---------- what are the clowns wearing? ---------- */
function clothes(c, S, i) {
  S.f = S.f || {}; S.k = S.k ?? 0; const L = h('div', 'chips'), left = () => c.clothes.findIndex(x => !S.f[x[0]]); const paint = () => { L.textContent = ''; c.clothes.forEach(([id, t, r], k) => L.append(h('button', 'chip' + (S.f[id] ? ' done' : k === S.k ? ' act' : ''), [t, ru(r)], { tap: () => { if (!S.f[id]) S.k = k; paint(); say(id); } }))); };
  text.append(h('p', 'sub', 'Find them in the picture.'), L); paint(); const SIDE = { tophat: [104, -30], rednose: [112, -4], flower: [112, 26], wig: [92, -46], bowtie: [118, 6], coat: [126, 40], shoes: [100, 24] }, label = w => { const s = w[1] === 'clownA' ? -1 : 1, d = SIDE[w[0]], o = tag(w[0], c.clothes.find(x => x[0] === w[0])[1], () => { const p = at(w[1], w[2], w[3]); o.ax = p.x; o.ay = p.y; return { x: p.x + s * d[0] * U, y: p.y + d[1] * U + o.h / 2 }; }); o.l = h('i'); o.e.append(o.l); }; Object.values(S.f).forEach(label);
  worldTap((x, y) => { if (left() < 0) return; const w = wear(x, y), go = c.clothes[S.k][0]; if (!w || S.f[w[0]]) return; if (w[0] !== go) { miss(x, y); return; } S.f[go] = w; label(w); Sound.drop('ok'); S.k = left(); paint(); if (S.k >= 0) { later(650, () => S.k >= 0 && say(c.clothes[S.k][0])); return; } later(1100, () => { next(i, 2); win(c.who, 0); say([c.a[2], c.a2[2]]); }); });
}

/* ---------- pages ---------- */
let snaps = [];
function render(same) { const n = same ? text.children.length : 0; text.textContent = tagBox.textContent = ''; tagList = []; game = null; worldTap(null); const c = SCENES[cur]; text.classList.toggle('calm', !!same); text.classList.toggle('low', c.id === 'ask' || (c.id === 'task' && !c.find && !c.clothes)); PAGE[c.id](c, st[cur], cur); if (same) [...text.children].forEach((e, k) => { if (k >= n - 1) e.classList.add('new'); }); fit(); buttons(); }
/* a long page (with the translation, or on a small screen) gets slightly smaller letters */
function fit() { if (!text.isConnected) return; const lim = $('#bPlay').getBoundingClientRect().top - 4; let k = 1; for (;;) { text.style.setProperty('--u', U * k + 'px'); let b = 0; for (const e of text.children) b = max(b, e.offsetTop + e.offsetHeight); if (text.offsetTop + b <= lim || k < .62 || cur === 0) return; k *= .965; } }
function buttons() { $('#bBack').disabled = cur <= 0; $('#bNext').disabled = cur >= N - 1; $('#bNext').classList.toggle('ring', cur > 0 && cur < N - 1 && complete(cur)); const q = $('#prog'); if (q.children.length !== N - 1) q.replaceChildren(...SCENES.slice(1).map(() => h('i'))); [...q.children].forEach((e, k) => e.classList.toggle('on', k < cur)); $('#num').textContent = cur ? `${cur} / ${N - 1}` : ''; q.setAttribute('aria-valuemax', N - 1); q.setAttribute('aria-valuenow', cur); $('#bPlay').classList.toggle('off', !lines().length); }
const VIEW = { cover: 'cover', names: 'names', pairs: 'pairs' };
function camOf(i) { const c = SCENES[i], S = st[i]; return c.find && S.step === 2 ? c.find.cam : c.find && S.step === 3 ? c.find.cam2 : c.id === 'describe' ? c.shots[S.k || 0][0] : c.cam; }
function go(i, t = 1.3) {
  if (i < 0 || i >= N || !P) return; tok++; Sound.hush(); Sound.cut(.2); Sound.pause(false); $('#big').classList.remove('on'); body.classList.remove('tr'); $('#bRu').setAttribute('aria-pressed', false); if (i === 0) { fresh(); Input.eraseAll(); pen(false); snaps = []; } cur = i; text.classList.add('out'); tagBox.textContent = ''; tagList = []; worldTap(null); game = null; setView(VIEW[SCENES[i].id] || 'col'); people(i, i === 0); Input.page(i); buttons(); fly(camOf(i), t);
  later(230, () => { if (SCENES[i].id === 'describe' && !snaps.length) snaps = P.snap(SCENES[i].shots.map(s => [s[0], s[7]])); render(); text.classList.remove('out'); });
}
const beat = () => P.t * BPM / 60;
/* the game: music … freeze! */
function start() {
  Sound.unlock(); tok++; text.classList.add('out'); setView('play'); fly('wide', 3.4); const s = Sound.music(8, beat(), null); let done = false; const freeze = () => { if (done) return; done = true; worldTap(null); Sound.cut(); cur = 1; people(1); P.flash(calmMotion ? .3 : 1); $('#big').classList.add('on'); say('freeze', { each: null }); later(1650, () => go(1, .9)); };
  later(max(600, s * 1000), freeze); later(700, () => worldTap(freeze));
}
function lines() { const c = SCENES[cur], S = st[cur]; if (c.id === 'names') return ['instr1', 'instr2', 'own']; if (c.q) return [S.step > 0 && c.q[2], ...(S.step > 1 ? [c.a[2], c.a2 && c.a2[2]] : []), S.step > 2 && c.find.line[2]].filter(Boolean); if (c.id === 'pairs') return SCENES.filter(q => q.q).flatMap((q, k) => [q.q[2], ...(S.open && S.open.has(k) ? [q.a[2]] : [])]); if (c.id === 'describe') return S.open && S.open.has(S.k) ? [c.shots[S.k][5]] : []; if (c.id === 'story') return c.text.map(x => x[0]); return []; }
function finale(c) { st[cur].done = true; fly('end', 1.8); Sound.music(24, beat()); render(true); for (let k = 0; k < 3; k++) later(300 + k * 900, () => burst(W * (P.area[0] + P.area[2] * (.25 + .25 * k)), H * (P.area[1] + P.area[3] * .42), 18)); }
function play() {
  if (Sound.paused) { Sound.pause(false); return; } if (Sound.busy) { Sound.pause(true); return; } const c = SCENES[cur], ids = lines(); if (!ids.length) return;
  if (c.id === 'story') { const my = tok; say(ids, { gap: .9, each: (id, k) => { mark(id); if (id) fly(c.text[k][3], 1.7); }, end: () => my === tok && finale(c) }); } else say(ids);
}
function pen(v) { Input.pen(v); $('#bPen').setAttribute('aria-pressed', v); }
const full = () => { const d = document, e = d.documentElement, r = (d.fullscreenElement || d.webkitFullscreenElement) ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e); if (r && r.catch) r.catch(() => { }); };
const ACT = { ru() { const v = !body.classList.contains('tr'); body.classList.toggle('tr', v); $('#bRu').setAttribute('aria-pressed', v); fit(); }, full, play, pen: () => pen(!Input.penOn), erase: () => Input.erase(), back: () => go(cur - 1), next: () => go(cur + 1) };
Input.onTap = (el, x, y) => { if (el.disabled || (text.classList.contains('out') && text.contains(el))) return; if (!Sound.paused) Sound.unlock(); if (el._tap) el._tap(x, y); else ACT[el.dataset.tap] && ACT[el.dataset.tap](); };
Input.onInk = v => { $('#bErase').hidden = !v; }; Input.onSwipe = d => { if (cur > 0 && !stage.classList.contains('play') && !(d < 0 && cur === 1)) go(cur + d); };
Input.drag = { start: e => game && game.start(e), move: (...a) => game && game.move(...a), end: (...a) => game && game.end(...a), cancel: e => game && game.cancel(e) };
addEventListener('keydown', e => { const k = e.key, b = document.activeElement; if (e.metaKey || e.ctrlKey || e.altKey) return; if ((k === 'Enter' || k === ' ') && b && b !== body && (b.dataset.tap !== undefined)) { if (b.tagName !== 'BUTTON') { e.preventDefault(); const r = b.getBoundingClientRect(); Input.onTap; b._tap && b._tap(r.x, r.y); } return; } if (stage.classList.contains('play')) return; if (cur === 0) { if ((k === 'ArrowRight' || k === ' ' || k === 'Enter' || k === 'PageDown') && P) { e.preventDefault(); start(); } return; } const m = { ArrowRight: cur + 1, PageDown: cur + 1, ArrowLeft: cur - 1, PageUp: cur - 1, Home: 0, End: N - 1 }[k]; if (m !== undefined) { e.preventDefault(); go(m); } else if (k === ' ') { e.preventDefault(); play(); } });

/* ---------- size, frames ---------- */
function size() { W = innerWidth; H = innerHeight; port = H > W; U = port ? max(.56, min(2, W / 760, H / 1090)) : max(.52, min(2.2, W / 1180, H / 820)); document.documentElement.style.setProperty('--u', U + 'px'); setView(view); const d = devicePixelRatio || 1; fxC.width = W * min(2, d); fxC.height = H * min(2, d); g.setTransform(min(2, d), 0, 0, min(2, d), 0, 0); if (P) P.size(W, H, max(.45, min(1.7, d, Math.sqrt(2350000 / (W * H))) * Q)); Input.size(W, H); }
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const w = W, p = port; size(); if (!stage.classList.contains('play') && (w !== W || p !== port)) render(true); }, 120); });
let lastT = 0, acc = 0, cnt = 0, warm = 0;
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden) { lastT = t; return; } const raw = t - lastT; lastT = t; const dt = min(.05, raw / 1000); P.update(dt); P.draw(); Sound.tick(); place(); confetti(dt);
  const on = Sound.busy && !Sound.paused; if (on !== playing) { playing = on; $('#bPlay').classList.toggle('on', on); $('#bPlay').setAttribute('aria-label', on ? 'Pause' : 'Listen'); if (on) $('#bPlay').classList.remove('off'); else buttons(); }
  if (++warm > 30 && raw < 400) { acc += raw; if (++cnt === 36) { if (acc / cnt > 44 && Q > .55) { Q *= .84; size(); } acc = cnt = 0; } }
}
addEventListener('visibilitychange', () => { if (document.hidden) Sound.pause(true); else if (Sound.paused && !Sound.busy) Sound.pause(false); });
function plain() { const all = SCENES.filter(c => c.q).map(c => `<p><b>${c.n} ${c.cue}</b><br>A: ${c.q[0]}<br>B: ${c.a[0]}${c.a2 ? ' ' + c.a2[0] : ''}</p>`).join(''); body.innerHTML = `<div id="plain"><h2>Musical Statues</h2><p>${INSTR.join(' ')}</p>${all}<h2>The scene</h2><p>${SCENES[N - 1].text.map(x => x[1]).join(' ')}</p></div>`; }
function boot() {
  const B = {}; for (const k in window.MS.B) { const b = atob(window.MS.B[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); B[k] = unpack(inflateSync(u)); } window.MS.B = null;
  P = new Party($('#gl'), B); if (calmMotion) P.drift = 0; P.onflash = () => { if (!calmMotion && ['photo', 'tony', 'end'].includes(camNow)) P.flash(.16); }; size(); fly('cover', 0); P.fly('cover', 0); P.update(.016); P.draw(); $('#bStart').disabled = false; body.classList.add('ready'); lastT = performance.now(); requestAnimationFrame(frame); const m = /^#(\d+)$/.exec(location.hash); if (m && +m[1] < N) { go(+m[1], 0); }
}
fresh(); size(); render(); if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('#bFull').hidden = true; window.__ms = { act: k => ACT[k](), get P() { return P; }, go, get st() { return st; }, get cur() { return cur; }, Input, Sound, at, WEAR, get tok() { return tok; } };
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => setTimeout(() => { try { boot(); } catch (e) { console.error(e); plain(); } }, 30)));
