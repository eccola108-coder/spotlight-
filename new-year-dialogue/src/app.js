/* Part 2 of the New Year snow globe: two friends came out of it and talk; everything they say comes alive inside the glass. */
import gsap from 'gsap';
import { Globe } from '../../new-year/src/globe.js';
import { FlatGlobe } from '../../new-year/src/flat.js';
import { Frost } from '../../new-year/src/frost.js';
import { listen, tap, soft, dragger, tool } from '../../new-year/src/input.js';
import { snd, wake } from '../../new-year/src/sound.js';
import { WORLDS } from './scenes.js';
import { YEAR } from '../../new-year/src/worlds.js';
import { Cast, FlatCast } from './cast.js';
import { LINES, PLATE, WHO, REPLY, GAPS, MINE } from './data.js';
import PICS from 'virtual:thumbs'; import SPEECH from 'virtual:speech';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wait = (s, f) => gsap.delayedCall(s, f), other = w => w === 'A' ? 'B' : 'A';
const frame = $('#frame'), stage = $('#stage'), body = document.body, bNext = $('#bNext'), arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h13M12.5 6l6 6-6 6"/></svg>';
gsap.config({ nullTargetWarn: false });
let globe, cast, frost, port = false, K = 1, cur = -1, S = null, root = null, busyTill = 0;
const later = new Set(), soon = (s, f) => { const c = wait(s, () => { later.delete(c); f(); }); later.add(c); return c; };

/* ---------- what the child has done ---------- */
const blank = a => a.map(() => ({ done: 0, miss: 0 }));
const fresh = () => ({ who: blank(WHO), reply: blank(REPLY), gaps: blank(GAPS), role: null, at: 0, open: {}, mine: MINE.map(() => []) });
let state = fresh();
const stars = () => [...state.who, ...state.reply, ...state.gaps].map(q => q.done && !q.miss), first = a => { const i = a.findIndex(q => !q.done); return i < 0 ? a.length - 1 : i; };

/* ---------- where the globe and the friends stand: [landscape 1600×1000, portrait 1000×1400]; feet at x, y, height h ---------- */
const LAY = {
  cover: [{ slot: [836, 236, 620], A: [782, 938, 430], B: [1446, 938, 430] }, { slot: [200, 520, 600], A: [185, 1200, 390], B: [815, 1200, 390] }],
  line: [{ slot: [455, 304, 688], A: [236, 950, 520], B: [1364, 950, 520] }, { slot: [180, 62, 640], A: [165, 900, 380], B: [835, 900, 380] }],
  reply: [{ slot: [537, 268, 526], A: [290, 772, 420], B: [1310, 772, 420] }, { slot: [235, 356, 530], A: [130, 890, 330], B: [870, 890, 330] }],
  gaps: [{ slot: [530, 330, 540], A: [285, 846, 430], B: [1315, 846, 430] }, { slot: [235, 520, 530], A: [130, 1050, 330], B: [870, 1050, 330] }],
  mine: [{ slot: [562, 372, 476], A: [330, 828, 380], B: [1270, 828, 380] }, { slot: [250, 470, 500], A: [135, 985, 320], B: [865, 985, 320] }],
  end: [{ slot: [800, 196, 660], A: [776, 950, 400], B: [1440, 950, 400] }, { slot: [205, 60, 590], A: [170, 735, 350], B: [830, 735, 350] }]
};
const lay = () => LAY[S.lay][port ? 1 : 0];

/* ---------- little things ---------- */
function ring(on) { bNext.classList.toggle('ring', !!on); }
function dots(list, r) { $('#bDots').innerHTML = list ? list.map((q, i) => `<i class="${q.done ? 'on' : ''}${i === r ? ' me' : ''}"></i>`).join('') : ''; }
function sparkle(e, n = 16) { const b = e.getBoundingClientRect ? e.getBoundingClientRect() : e, x = b.left + b.width / 2, y = b.top + b.height / 2, fx = $('#fx'); ['#c9807a', '#d9b06a', '#86ad9a', '#8fabc0', '#d3a5b0', '#a796b8'].forEach((c, k, a) => { for (let i = k; i < n; i += a.length) { const p = el('i'); p.style.background = c; fx.append(p); const q = Math.random() * Math.PI * 2, d = 50 + Math.random() * Math.min(150, b.width * .45); gsap.set(p, { left: x, top: y, rotation: Math.random() * 360 }); gsap.to(p, { x: Math.cos(q) * d * 1.3, y: Math.sin(q) * d * .8 - 30, rotation: '+=260', duration: .55, ease: 'power2.out' }); gsap.to(p, { y: '+=90', opacity: 0, duration: .8, delay: .5, ease: 'power1.in', onComplete: () => p.remove() }); } }); }
const shake = e => gsap.fromTo(e, { x: 0 }, { keyframes: { x: [0, -11, 10, -8, 6, -3, 0] }, duration: .5, ease: 'none', clearProps: 'transform' });
function wrong(e) { snd.bad(); e.classList.add('no'); shake(e); soon(.95, () => e.classList.remove('no')); }
const rise = (es, d = 0) => gsap.fromTo(es, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: .5, stagger: .08, delay: d, ease: 'power2.out', clearProps: 'transform' });

/* ---------- speech bubbles ---------- */
const word = w => `<b class="w">${w}</b>`, split = t => t.split(' ').map(word).join(' ');
/* {phrase|world} becomes a tappable phrase */
const text = en => en.split(/(\{.+?\|.+?\}[!?.,]?)/).filter(Boolean).map(p => { const m = p.match(/^\{(.+?)\|(.+?)\}([!?.,]?)$/); return m ? `<span class="ph" data-w="${m[2]}">${split(m[1] + m[3])}</span>` : p.split(/(\s+)/).map(q => q.trim() ? word(q) : q).join(''); }).join('');
function bubble(who, html, cls = '') { const b = el('div', `bub ${who || 'none'} ${cls}`, `${who ? `<span class="tag">${who}</span>` : ''}${html}<svg class="tail" viewBox="0 0 60 56"><path d="M4 0C10 26 8 40 8 54 34 46 50 26 56 0"/></svg>`); return b; }
/* the translation is not there at once: a small button in the bubble shows it */
const rus = t => `<div class="rus"><p class="tr">${t}</p><button>Перевод</button></div>`;
function openRu(b, quiet) { const q = $('.rus', b); if (!q || q.classList.contains('open')) return; if (!quiet) snd.tap(); q.classList.add('open'); $('button', q).disabled = true; gsap.fromTo($('.tr', q), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .45, ease: 'power2.out', clearProps: 'transform' }); }
const setRu = b => { fitText($('.tr', b), 31, 26, port ? 2 : 1); tap($('.rus button', b), () => openRu(b)); };
/* the biggest letters that still give `rows` lines */
function fitText(e, max, min, rows) { let s = max; e.style.fontSize = s + 'px'; while (s > min && e.offsetHeight > rows * s * 1.25 + 4) { s -= 1; e.style.fontSize = s + 'px'; } }
/* when every word starts in the recording; a game may show only a part of the line */
const bare = t => t.toLowerCase().replace(/[^a-z]/g, '');
function timing(id, words) { const s = SPEECH[id]; if (!s) return null; const all = LINES[+id - 1].txt.split(' ').map(bare), me = words.map(w => bare(w.textContent)), k = all.findIndex((_, i) => me.every((w, j) => all[i + j] === w)); return k < 0 || s.w.length !== all.length ? null : s.w.slice(k, k + me.length).map(t => Math.max(0, t - .05)); }
/* the friend says it: the words come together with the voice (or nod, if they are already there) */
function speak(who, words, { id = null, first = true, n = 0 } = {}) {
  const v = id ? snd.say(id) : 0, d = v || .3 + words.length * .21, T = v ? timing(id, words) : null, at = i => T ? T[i] : i * d * .9 / Math.max(1, words.length); cast.talk(who, d, n, v && SPEECH[id] ? SPEECH[id].m : ''); const ph = words.map(w => w.parentNode).filter((q, i, a) => q.classList.contains('ph') && a.indexOf(q) === i); gsap.killTweensOf([...words, ...ph]); gsap.set(ph, { opacity: 1 }); if (first) ph.forEach(q => gsap.fromTo(q, { opacity: 0 }, { opacity: 1, duration: .2, delay: at(words.indexOf(q.firstElementChild)), clearProps: 'opacity' }));
  if (first) gsap.fromTo(words, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .3, stagger: at, ease: 'power2.out', clearProps: 'transform,opacity' }); else gsap.fromTo(words, { opacity: 1, y: 0 }, { keyframes: { y: [0, -9, 0] }, duration: .34, stagger: at, ease: 'sine.inOut', clearProps: 'transform,opacity' }); return d;
}
const lead = id => snd.has(id) ? 1.15 : .5;                                        // a recorded voice waits until the bells have rung out
/* invisible places over the friends: tap = she does something, the Pencil can still draw there */
function zones(fn, badges) { const L = lay(); return ['A', 'B'].map(id => { const [x, y, h] = L[id], z = el('div', 'who'); z.style.cssText = `left:${x - h * .34}px;top:${y - h}px;width:${h * .68}px;height:${h}px`; z.setAttribute('role', 'button'); z.setAttribute('aria-label', 'Friend ' + id); root.append(soft(z, () => fn(id))); if (badges) { const b = el('span', `badge ${id}`, id); b.dataset.id = id; b.style.left = x + (port ? 0 : id === 'A' ? .42 : -.42) * h - 38 + 'px'; b.style.top = port ? y - h - 86 + 'px' : y - h * .97 + 'px'; root.append(b); } return z; }); }
const greet = id => { snd.tap(); cast.wave(id); };

/* ---------- slides ---------- */
const cover = { theme: 'evening', name: 'cover', lay: 'cover', bare: true, build(r) {
  r.classList.add('cover'); r.innerHTML = `<div class="side"><h1>How was <i>your <br>holiday?</i></h1><p>Part 2 · The dialogue</p><button class="go">Start ${arrow}</button></div>`; tap($('.go', r), () => snd.press(() => go(cur + 1))); rise([$('h1', r), $('p', r), $('.go', r)], .2); },
  enter() { zones(greet); globe.show('village', { plate: 'Part 2' }); cast.rest('A'); cast.rest('B'); soon(.7, () => cast.wave('A')); soon(1.5, () => cast.wave('B')); } };

/* one line of the dialogue; every phrase in colour opens its own world */
const line = l => ({ theme: l.who === 'A' ? 'pine' : 'rose', name: 'l' + l.n, lay: 'line', line: l, build(r) {
  r.classList.add('say'); const b = this.b = bubble(l.who, `<p class="en">${text(l.en)}</p>${rus(l.ru)}`); r.append(b); fitText($('.en', b), port ? 54 : 56, 42, port ? 5 : 2); setRu(b); $$('.ph', b).forEach(p => soft(p, () => this.scene(p.dataset.w, true)));
  gsap.set($$('.w,.ph', b), { opacity: 0 }); gsap.fromTo(b, { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .45, delay: .15, ease: 'back.out(1.5)', transformOrigin: `${l.who === 'A' ? 15 : 85}% ${port ? 0 : 100}%`, clearProps: 'transform' }); rise($('.rus', b), .9); },
  enter() { zones(id => id === l.who ? this.say(false) : (snd.tap(), cast.to(id, { nod: .16, duration: .18, yoyo: true, repeat: 3 }))); cast.rest(other(l.who)); this.run(true); },
  run(fresh) { clearSoon(); this.scene(l.sc[0]); soon(lead(l.id), () => this.say(fresh)); const ws = $$('.en .w', this.b), T = snd.has(l.id) && timing(l.id, ws); let t = 0;
    l.sc.slice(1).forEach((w, i) => { t += Math.min(7.6, Math.max(4, globe.make(l.sc[i]).tl.duration() + 1.2)); if (T) t = Math.max(t, lead(l.id) + T[ws.indexOf($(`.ph[data-w="${w}"]`, this.b).firstElementChild)] - .2); soon(t, () => this.scene(w)); }); },
  say(fresh) { speak(l.who, $$('.en .w', this.b), { id: l.id, first: fresh, n: l.n }); },
  scene(w, own) { if (own) { clearSoon(); const q = $$('.w,.ph', this.b); gsap.killTweensOf(q); gsap.set(q, { opacity: 1, y: 0 }); snd.shake(); } this.w = w; $$('.ph', this.b).forEach(p => p.classList.toggle('on', p.dataset.w === w && (own || l.sc.length > 1))); globe.show(w, { plate: PLATE[w] }); },
  again() { snd.shake(); this.run(false); }, touch() { snd.shake(); globe.replay(); } });

/* I. who says it? The globe is frozen: wipe it for a hint, or tap a friend */
const who = { theme: 'blue', name: 'g1', lay: 'line', game: 'Who says it?', build(r) { r.classList.add('whos'); }, enter(dir) { this.z = zones(id => this.pick(id), true); this.r = dir < 0 ? WHO.length - 1 : first(state.who); this.round(true); },
  round(start) { const q = state.who[this.r], W = WHO[this.r]; dots(state.who, this.r); ring(q.done); cast.quiet(); cast.rest('A'); cast.rest('B'); $$('.badge', root).forEach(b => b.className = `badge ${b.dataset.id}` + (q.done && b.dataset.id === W.a ? ' ok' : '')); this.card(q.done);
    if (q.done) { frost.melt(.2); globe.show(W.w, { plate: PLATE[W.w] }); return; } snd.shake(); soon(start ? .85 : 0, () => frost.grow().then(() => { if (S !== this) return; globe.put(W.w, 'end'); if (globe.cur.loop) globe.cur.tl.play(0); globe.setPlate('?'); globe.jolt(.5); })); },
  card(done) { const W = WHO[this.r]; $$('.bub', root).forEach(b => b.remove()); const b = this.b = bubble(done ? W.a : null, `${done ? '' : '<p class="ask">Who says it?</p>'}<p class="en">${split(W.t)}</p>`); root.append(b); fitText($('.en', b), 62, 44, port ? 3 : 1); gsap.fromTo(b, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(1.5)', clearProps: 'transform' }); },
  pick(id) { const q = state.who[this.r], W = WHO[this.r], b = $(`.badge.${id}`, root); if (q.done) return cast.live ? 0 : speak(W.a, $$('.w', this.b), { first: false }); if (id !== W.a) { q.miss = 1; cast.no(id); return wrong(b); } q.done = 1; snd.good(); b.classList.add('ok'); sparkle(b); frost.melt(); globe.setPlate(PLATE[W.w]); globe.cur.tl.play(0); dots(state.who, this.r); this.card(true); cast.joy(id, 1); soon(1.0, () => speak(id, $$('.w', this.b), { first: false, n: this.r })); ring(true); },
  touch() { if (state.who[this.r].done) { snd.shake(); globe.replay(); } }, ...rounds(WHO), leave() { frost.melt(.25); } };

/* II. choose the reply */
const reply = { theme: 'clay', name: 'g2', lay: 'reply', game: 'Choose the reply', build(r) { r.classList.add('rep'); }, enter(dir) { zones(greet); this.r = dir < 0 ? REPLY.length - 1 : first(state.reply); this.round(true); },
  round() { const R = REPLY[this.r], q = state.reply[this.r], a = LINES[R.q - 1].who, b = other(a); this.a = a; this.busy = false; dots(state.reply, this.r); ring(q.done); $$('.bub,.opts', root).forEach(e => e.remove()); const Q = this.Q = bubble(a, `<p class="en">${split(R.t)}</p>`, 'ask1'), A = this.A = bubble(b, `<p class="en">${q.done ? split(R.o[R.a]) : '…'}</p>`, 'ans1' + (q.done ? '' : ' wait')), O = el('div', 'opts' + (q.done ? ' done' : '')); root.append(Q, A, O); fitText($('.en', Q), 54, port ? 34 : 40, port ? 1 : 2); fitText($('.en', A), 54, 40, port ? 1 : 2);
    R.o.forEach((t, i) => { const e = el('button', 'opt' + (q.done && i === R.a ? ' ok' : ''), t); O.append(tap(e, () => this.pick(e, i))); }); cast.rest(b); globe.show(q.done ? R.w : R.x, { plate: PLATE[q.done ? R.w : R.x] }); rise([...O.children], .25); gsap.fromTo([Q, A], { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: .4, stagger: .12, ease: 'back.out(1.5)', clearProps: 'transform' }); soon(.45, () => speak(a, $$('.w', Q), { n: this.r })); gsap.set($$('.w', Q), { opacity: 0 }); },
  pick(e, i) { const R = REPLY[this.r], q = state.reply[this.r], b = other(this.a); if (q.done || this.busy) return; if (i !== R.a) { q.miss = 1; cast.no(b); return wrong(e); } q.done = 1; snd.good(); e.classList.add('ok'); $('.opts', root).classList.add('done'); dots(state.reply, this.r); ring(true); gsap.set($$('.w', this.Q), { opacity: 1 });
    const f = e.getBoundingClientRect(), t = this.A.getBoundingClientRect(), g = el('div', 'flyer', R.o[i]), z = parseFloat(getComputedStyle(e).fontSize) * K; g.style.cssText = `left:${f.left}px;top:${f.top}px;width:${f.width}px;height:${f.height}px;font-size:${z}px`; body.append(g); gsap.to(g, { left: t.left, top: t.top, width: t.width, height: t.height, duration: .5, ease: 'power2.inOut', onComplete: () => { g.remove(); if (S !== this) return; const p = $('.en', this.A); this.A.classList.remove('wait'); p.innerHTML = split(R.o[i]); fitText(p, 54, 40, port ? 1 : 2); sparkle(this.A, 14); speak(b, $$('.w', this.A), { first: false, n: this.r }); globe.show(R.w, { plate: PLATE[R.w] }); } }); },
  touch() { snd.shake(); globe.replay(); }, ...rounds(REPLY), leave() { $$('.flyer').forEach(e => e.remove()); } };

/* III. snowballs with words */
const gaps = { theme: 'pine', name: 'g3', lay: 'gaps', game: 'Snowball words', build(r) { r.classList.add('gap3'); }, enter(dir) { zones(id => id === this.w ? this.repeat() : greet(id)); this.r = dir < 0 ? GAPS.length - 1 : first(state.gaps); this.round(); },
  round() { const G = GAPS[this.r], q = state.gaps[this.r]; this.w = LINES[G.l - 1].who; this.fly = null; dots(state.gaps, this.r); ring(q.done); $$('.bub,.pool', root).forEach(e => e.remove()); let n = 0; const html = G.t.replace(/[^\s_]*_(\S+?)_\S*|\S+/g, m => { const k = m.match(/_(.+?)_/); if (!k) return word(m); n++; return `<b class="w nob">${m.replace(/_.+?_/, `<span class="hole${q.done ? ' ok' : ''}" data-a="${k[1]}">${q.done ? k[1] : ''}</span>`)}</b>`; });
    const b = this.b = bubble(this.w, `<p class="en">${html}</p>${rus(G.ru)}`), P = this.P = el('div', 'pool'); root.append(b, P); const ans = [...G.t.matchAll(/_(.+?)_/g)].map(m => m[1]), H = this.H = $$('.hole', b).map((e, i) => ({ e, a: ans[i], open: !q.done })); fitText($('.en', b), port ? 52 : 56, 42, port ? 5 : 2); setRu(b);
    if (!q.done) { [...ans, ...G.x].sort().forEach(t => { const e = el('button', 'ball', t); tap(e, () => this.toNext(e, t)); dragger(e, this.drag(e, t)); P.append(e); }); H.forEach(h => soft(h.e, () => { if (h.open) this.aim(h); })); rise([...P.children], .3); } this.aim(); cast.rest('A'); cast.rest('B'); globe.show(G.w, { plate: q.done ? PLATE[G.w] : '?' }); gsap.fromTo(b, { opacity: 0, scale: .94 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(1.5)', clearProps: 'transform' }); },
  aim(h) { this.k = h && h.open ? h : this.H.find(q => q.open); this.H.forEach(q => q.e.classList.toggle('me', q === this.k)); return this.k; },
  toNext(e, t) { const k = this.k && this.k.open ? this.k : this.aim(); if (!k || this.fly) return; if (k.a !== t) { state.gaps[this.r].miss = 1; return wrong(e); } this.land(e, k); },
  ghost(e) { const a = e.getBoundingClientRect(), g = e.cloneNode(true); g.className = 'ball fly'; g.removeAttribute('data-t'); g.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;font-size:${parseFloat(getComputedStyle(e).fontSize) * K}px`; body.append(g); e.classList.add('used'); e.disabled = true; return g; },
  land(e, k, from) { const g = from ? this.fly : this.ghost(e), b = k.e.getBoundingClientRect(), a = g.getBoundingClientRect(); this.fly = g; k.open = false; gsap.to(g, { left: b.left + b.width / 2 - a.width / 2, top: b.top + b.height / 2 - a.height / 2, scale: .8, duration: from ? .2 : .42, ease: 'power2.inOut', onComplete: () => { g.remove(); this.fly = null; if (S !== this) return; k.e.textContent = k.a; k.e.classList.remove('me'); k.e.classList.add('ok'); snd.fit(); gsap.fromTo(k.e, { scale: 1.12 }, { scale: 1, duration: .35, ease: 'back.out(2)', clearProps: 'transform' }); if (!this.aim()) this.win(); } }); },
  drag(e, t) { let dx, dy, g; const back = bad => { const a = e.getBoundingClientRect(), f = g; gsap.to(f, { left: a.left, top: a.top, scale: 1, duration: .35, ease: 'power2.inOut', onComplete: () => { f.remove(); this.fly = null; e.classList.remove('used'); e.disabled = false; bad && wrong(e); } }); };
    return { start: (x, y) => { if (this.fly) { g = null; return; } const a = e.getBoundingClientRect(); dx = x - a.left; dy = y - a.top; snd.pick(); g = this.fly = this.ghost(e); gsap.to(g, { scale: 1.06, duration: .15 }); }, move: (x, y) => { if (g) { g.style.left = x - dx + 'px'; g.style.top = y - dy + 'px'; } }, cancel: () => g && back(),
      end: () => { if (!g) return; const a = g.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2; let best = null, bd = 1e9; this.H.forEach(h => { if (!h.open) return; const q = h.e.getBoundingClientRect(), d = Math.hypot(Math.max(0, Math.abs(q.left + q.width / 2 - cx) - q.width / 2), q.top + q.height / 2 - cy); if (d < bd) { bd = d; best = h; } }); if (!best || bd > 90 * K) return back(); if (best.a !== t) { state.gaps[this.r].miss = 1; return back(true); } this.land(e, best, true); } }; },
  win() { const q = state.gaps[this.r], G = GAPS[this.r]; q.done = 1; openRu(this.b, true); dots(state.gaps, this.r); gsap.to($$('.ball:not(.fly)', root), { opacity: 0, duration: .3 }); soon(.15, snd.win); sparkle(this.b, 24); globe.setPlate(PLATE[G.w]); ring(true); cast.joy(this.w, 1); soon(1.05, () => { this.repeat(); globe.replay(); }); },
  repeat() { if (!state.gaps[this.r].done) return greet(this.w); speak(this.w, $$('.en .w', this.b), { id: LINES[GAPS[this.r].l - 1].id, first: false, n: this.r }); }, touch() { snd.shake(); globe.replay(); },
  ...rounds(GAPS), leave() { $$('.ball.fly').forEach(e => e.remove()); this.fly = null; } };

/* IV. your turn: the child is A or B, its own words are under the snow */
const role = { theme: 'plum', name: 'role', lay: 'line', game: 'Your turn!', build(r) { r.classList.add('say', 'role'); }, enter(dir) { zones(id => state.role ? this.tapFriend(id) : this.take(id), true); state.role ? this.round() : this.choose(); },
  choose() { state.role = null; $$('.bub', root).forEach(b => b.remove()); dots(null); ring(false); const b = this.b = bubble(null, '<p class="ask big">Who are you?</p><p class="tr">Выбери подругу, за которую говоришь ты</p>'); root.append(b); $$('.badge', root).forEach(q => q.className = `badge ${q.dataset.id}`); cast.rest('A'); cast.rest('B'); globe.show('meet', { plate: 'Your turn!' }); soon(.8, () => cast.wave('A')); soon(1.8, () => cast.wave('B')); },
  take(id) { state.role = id; state.at = 0; state.open = {}; snd.good(); cast.joy(id, 1); sparkle($(`.badge.${id}`, root)); clearSoon(); soon(.9, () => this.round()); },
  round() { const l = this.l = LINES[state.at], me = l.who === state.role, open = !me || state.open[state.at]; $('#bDots').innerHTML = LINES.map((q, i) => `<i class="${i < state.at ? 'on' : ''}${i === state.at ? ' me' : ''}"></i>`).join(''); ring(!me); clearSoon(); cast.quiet(); snd.hush();
    $$('.badge', root).forEach(q => { q.className = `badge ${q.dataset.id}` + (q.dataset.id === state.role ? ' you' : ''); q.textContent = q.dataset.id; }); $$('.bub', root).forEach(b => b.remove()); const b = this.b = bubble(l.who, `<p class="en">${text(l.en)}</p>${rus(l.ru)}`, me ? 'mine1' : ''); root.append(b); fitText($('.en', b), port ? 54 : 56, 42, port ? 5 : 2); setRu(b); gsap.fromTo(b, { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(1.5)', clearProps: 'transform' });
    if (!open) $$('.w', b).forEach((w, i) => { w.classList.add('snow'); w.style.setProperty('--r', (i % 3 - 1) * 1.2 + 'deg'); soft(w, () => { snd.pick(); this.melt([w]); }); }); globe.show(l.sc[0], { plate: PLATE[l.sc[0]] }); if (!me) { gsap.set($$('.w,.ph', b), { opacity: 0 }); soon(lead(l.id), () => speak(l.who, $$('.w', b), { id: l.id, n: l.n })); } else { cast.rest(l.who); cast.to(l.who, { glad: 0, turn: 0 }); } },
  melt(ws) { ws.forEach(w => w.classList.remove('snow')); if (!$('.snow', this.b)) this.shown(); }, shown() { if (state.open[state.at]) return; state.open[state.at] = 1; ring(true); },
  reveal() { const ws = $$('.snow', this.b); if (!ws.length) return false; const n = ws.length; ws.forEach((w, i) => soon(i * .05, () => w.classList.remove('snow'))); this.shown(); snd.good(); soon(n * .05 + .1, () => speak(this.l.who, $$('.w', this.b), { id: this.l.id, first: false, n: this.l.n })); return true; },
  tapFriend(id) { const l = this.l; if (id !== l.who) return greet(id); if (!this.reveal()) speak(l.who, $$('.w', this.b), { id: l.id, first: false, n: l.n }); },
  next() { if (!state.role || this.end) return false; if (this.l.who === state.role && this.reveal()) return true; if (state.at >= LINES.length - 1) { this.finish(); return true; } state.at++; snd.shake(); this.round(); return true; },
  prev() { if (this.end) { this.end = false; this.round(); return true; } if (!state.role) return false; if (state.at > 0) { state.at--; this.round(); } else this.choose(); return true; },
  finish() { this.end = true; clearSoon(); snd.win(); dots(null); $$('.bub', root).forEach(b => b.remove()); const o = other(state.role), b = this.b = bubble(null, `<p class="ask big">Well done!</p><button class="go sw">Now I’m ${o}</button>`); root.append(b); tap($('.go', b), () => { this.end = false; this.take(o); }); sparkle(b, 36); cast.quiet(); cast.joy('A', 3); cast.joy('B', 3); globe.show('peak', { plate: 'Well done!' }); ring(true); },
  touch() { snd.shake(); globe.replay(); }, leave() { this.end = false; if (state.at >= LINES.length - 1) { state.role = null; state.at = 0; } } };

/* V. my own talk */
const mine = { theme: 'berry', name: 'my', lay: 'mine', game: 'My talk', build(r) { r.classList.add('myt'); }, enter(dir) { zones(id => id === 'A' ? this.ask(false) : this.answer()); this.r = dir < 0 ? MINE.length - 1 : 0; this.round(); },
  round() { const M = MINE[this.r]; dots(MINE.map((_, i) => ({ done: state.mine[i].length })), this.r); $$('.bub,.chips', root).forEach(e => e.remove()); const Q = this.Q = bubble('A', `<p class="en">${split(M.q)}</p>`, 'ask1'), A = this.A = bubble('B', '<p class="en"></p>', 'ans1'), C = el('div', 'chips n' + M.c.length); root.append(Q, A, C); fitText($('.en', Q), 54, 34, 1); M.c.forEach(([t, w], i) => { const b = el('button', 'chip', t); if (t === '…') b.setAttribute('aria-label', 'your own idea'); C.append(tap(b, () => this.flip(i, w))); }); this.paint(); cast.rest('A'); cast.rest('B'); const s = state.mine[this.r]; globe.show(s.length ? M.c[s[s.length - 1]][1] : ['meet', 'house', 'plans', 'list'][this.r], { plate: 'My talk' }); gsap.set($$('.w', Q), { opacity: 0 }); soon(.45, () => this.ask(true)); rise([...C.children], .3); },
  ask(f) { speak('A', $$('.w', this.Q), { first: f, n: this.r }); }, answer() { if (state.mine[this.r].length) speak('B', $$('.w', this.A), { first: false, n: this.r }); else greet('B'); },
  flip(i, w) { const M = MINE[this.r], s = state.mine[this.r], k = s.indexOf(i); if (k >= 0) { s.splice(k, 1); snd.tap(); } else { if (M.one) s.length = 0; s.push(i); snd.fit(); globe.show(w, { plate: PLATE[w] }); } this.paint(); dots(MINE.map((_, i) => ({ done: state.mine[i].length })), this.r); clearSoon(); if (s.length) soon(.35, () => this.answer()); },
  paint() { const M = MINE[this.r], s = state.mine[this.r], o = s.map(i => M.c[i][0]).filter(t => t !== '…'), more = s.some(i => M.c[i][0] === '…'), p = $('.en', this.A); if (more) o.push('…'); const l = o.length > 1 ? (o.length > 2 ? o.slice(0, -1).join(', ') + ',' : o[0]) + ' and ' + o[o.length - 1] : o[0]; p.innerHTML = s.length ? split(M.say(o, l).replace('….', '…')) : M.dots; this.A.classList.toggle('wait', !s.length); fitText(p, port ? 44 : 50, 34, port ? 4 : 2); $$('.chip', root).forEach((b, i) => { b.classList.toggle('on', s.includes(i)); b.setAttribute('aria-pressed', s.includes(i)); }); ring(s.length); },
  touch() { snd.shake(); globe.replay(); }, ...rounds(MINE) };

const end = { theme: 'clay', name: 'end', lay: 'end', build(r) { const st = stars(), n = st.filter(Boolean).length; r.classList.add('end'); const star = '<path d="m12 3 2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.5 3 1.2-6.2L3.1 9.5l6.2-.8z"/>';
  r.innerHTML = `<div class="side"><h1>Merry Christmas <small>and</small> <u>Happy New&nbsp;Year ${YEAR}!</u></h1><div class="score"><div class="stars">${st.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}">${star}</svg>`).join('')}</div><span>${n} / ${st.length}</span></div><button class="go">Play again</button></div>`;
  tap($('.go', r), () => snd.press(() => { state = fresh(); go(0); })); rise([$('h1', r), $('.score', r), $('.go', r)], .3); gsap.from($$('.stars svg', r), { scale: 0, duration: .4, stagger: .05, delay: .8, ease: 'back.out(2)', transformOrigin: '50% 50%' }); },
  enter() { zones(id => { snd.tap(); cast.joy(id, 2); }); globe.show('rest', { plate: 'Merry Christmas' }); soon(1, () => { snd.win(); cast.joy('A', 2); cast.joy('B', 3); }); soon(1.2, () => sparkle($('h1', root), 40)); }, again: () => { snd.shake(); globe.replay(); cast.joy('A', 2); cast.joy('B', 2); } };

/* rounds inside a slide: “next” walks through them */
function rounds(L) { return { next() { if (this.r >= L.length - 1) return false; clearSoon(); this.r++; this.round(); return true; }, prev() { if (this.r <= 0) return false; clearSoon(); this.r--; this.round(); return true; } }; }

const SL = [cover, ...LINES.map(line), who, reply, gaps, role, mine, end];
const WARM = { cover: ['village'], g1: [WHO[0].w], g2: [REPLY[0].x], g3: [GAPS[0].w], role: ['meet'], my: ['meet'], end: ['rest'] };

/* ---------- moving between slides ---------- */
const clearSoon = () => { later.forEach(c => c.kill()); later.clear(); };
function go(i, dir = 1) {
  if (i < 0 || i >= SL.length || i === cur) return; const old = root; clearSoon(); snd.hush(); cast.quiet(); if (S && S.leave) S.leave(); ink.clear(); ring(false); dots(null); cur = i; S = SL[i]; if (old) { gsap.killTweensOf(old.querySelectorAll('*')); gsap.to(old, { opacity: 0, x: -34 * dir, duration: .25, ease: 'power1.in', onComplete: () => old.remove() }); $$('[data-t]', old).forEach(b => { b.disabled = true; b.removeAttribute('data-t'); }); }
  root = el('section', 'sl'); frame.append(root); S.build(root); gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .35, delay: old ? .16 : 0 }); body.classList.toggle('evening', S.theme === 'evening'); body.classList.toggle('cov', !!S.bare); paintBg(); cast.mood(S.theme === 'evening'); place(!old); if (old) snd.shake(); S.enter(dir);
  $('#bList span').textContent = `${i} / ${SL.length - 1}`; $('#bAgain').hidden = !S.again; bulbs(); clearInterval(go.t); const todo = [...(S.line ? S.line.sc.slice(1) : []), ...(SL[cur + 1] ? SL[cur + 1].line ? SL[cur + 1].line.sc.slice(0, 1) : WARM[SL[cur + 1].name] || [] : [])]; go.t = setInterval(() => { if (document.hidden || (globe.sw && globe.sw.isActive())) return; const w = todo.shift(); if (!w) return clearInterval(go.t); globe.warm(w); }, 700);
}
/* a quick double tap turns one page, not two */
const page = f => { if (performance.now() < busyTill) return; f(); busyTill = performance.now() + 380; };
const next = () => page(() => { if (S.next && S.next()) return; if (cur < SL.length - 1) go(cur + 1, 1); }), prev = () => page(() => { if (S.prev && S.prev()) return; if (cur > 0) go(cur - 1, -1); });
let bgi = 0; function paintBg() { const L = $$('#bg i'); if (L[bgi].dataset.c === S.theme && L[bgi].classList.contains('on')) return; L[bgi].classList.remove('on'); bgi ^= 1; L[bgi].className = S.theme + ' on'; L[bgi].dataset.c = S.theme; }

/* ---------- sizes ---------- */
function layout() { const w = innerWidth, h = innerHeight, H = h - 76; port = w / H < 1; body.classList.toggle('port', port); const [fw, fh] = port ? [1000, 1400] : [1600, 1000]; K = Math.min(w / fw, H / fh); stage.style.transform = `scale(${K})`; stage.style.width = w / K + 'px'; stage.style.height = H / K + 'px'; frame.style.cssText = `width:${fw}px;height:${fh}px;left:${(w / K - fw) / 2}px;top:${Math.max(0, (H / K - fh) / 2)}px`; globe && globe.resize(w, h); ink.size(w, h); bulbs(true); }
function place(now) { const L = lay(), f = frame.getBoundingClientRect(), X = x => f.left + x * K, Y = y => f.top + y * K, [x, y, z] = L.slot; $('#bg').style.setProperty('--gx', X(x + z / 2) / innerWidth * 100 + '%'); globe.slot(X(x), Y(y), z * K, now); cast.place({ A: [X(L.A[0]), Y(L.A[1]), L.A[2] * K], B: [X(L.B[0]), Y(L.B[1]), L.B[2] * K] }, now); }
let sizeT; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const was = port; layout(); if (!S) return; if (was !== port) { const i = cur; root.remove(); root = null; cur = -1; if (S.leave) S.leave(); S = null; go(i, 1); } else place(true); if (!$('#list').hidden) openList(); }, 120); });

/* a string of bulbs on top shows how far we are */
function bulbs(force) { const s = $('#wire'), n = SL.length; if (force || !s.childElementCount) { const w = stage.clientWidth || 1600, m = port ? 4 : 5, step = w / m, y0 = 14, sg = port ? 30 : 34, y = x => { const t = (x % step) / step; return y0 + sg * 4 * t * (1 - t); }; let d = ''; for (let i = 0; i <= m * 14; i++) { const x = i / (m * 14) * w; d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(i % 14 ? y(x) : y0).toFixed(1)}`; } s.innerHTML = `<path d="${d}"/>` + SL.map((q, i) => { const x = (i + .5) / n * w, Y = y(x), r = q.game ? 11.5 : 8; return `<circle class="h" cx="${x}" cy="${Y + r + 7}" r="${r * 2.1}"/><rect class="s" x="${x - 4.5}" y="${Y - 2}" width="9" height="9" rx="2"/><circle class="l" cx="${x}" cy="${Y + r + 6}" r="${r}"/>`; }).join(''); }
  $$('.l', s).forEach((c, i) => c.setAttribute('class', 'l' + (i <= cur ? ' on' : '') + (i === cur ? ' me' : ''))); $$('.h', s).forEach((c, i) => c.setAttribute('class', 'h' + (i === cur ? ' me' : ''))); }

/* ---------- red ink ---------- */
const ink = (() => { const c = $('#ink'), g = c.getContext('2d'); let d = 1, w = 0, h = 0, p = null, snap = null, has = false; const show = v => { has = v; $('#bWipe').hidden = !v; };
  return { size(W, H) { if (W === w && H === h) return; w = W; h = H; d = Math.min(2, devicePixelRatio || 1); c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px'; g.scale(d, d); g.lineCap = g.lineJoin = 'round'; show(false); }, clear() { g.clearRect(0, 0, w, h); show(false); },
    start(x, y) { snap = document.createElement('canvas'); snap.width = c.width; snap.height = c.height; snap.getContext('2d').drawImage(c, 0, 0); snap.has = has; p = [x, y, x, y]; g.fillStyle = g.strokeStyle = '#cf3f3b'; g.lineWidth = 4.6; g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill(); },
    move(x, y) { if (!p) return; const mx = (p[0] + x) / 2, my = (p[1] + y) / 2; g.beginPath(); g.moveTo(p[2], p[3]); g.quadraticCurveTo(p[0], p[1], mx, my); g.stroke(); p = [x, y, mx, my]; }, end() { if (!p) return; g.beginPath(); g.moveTo(p[2], p[3]); g.lineTo(p[0], p[1]); g.stroke(); p = null; snap = null; show(true); }, cancel() { if (!snap) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(snap, 0, 0); g.restore(); show(!!snap.has); p = snap = null; } }; })();

/* ---------- all lines and games ---------- */
const ICON = { g1: '<circle cx="8" cy="8.5" r="3.2"/><circle cx="16" cy="8.5" r="3.2"/><path d="M3 19c.4-3.4 2.4-5 5-5s4.6 1.6 5 5M13.5 14.700c.8-.5 1.6-.7 2.5-.7 2.6 0 4.6 1.6 5 5"/>', g2: '<path d="M4 5h11a1.5 1.5 0 0 1 1.5 1.500v5A1.5 1.5 0 0 1 15 13H8.500L5 16v-3H4a1.5 1.5 0 0 1-1.5-1.500v-5A1.5 1.5 0 0 1 4 5z"/><path d="M19 9.500h.5A1.5 1.5 0 0 1 21 11v5a1.5 1.5 0 0 1-1.5 1.500H19v3l-3.5-3H11"/>', g3: '<circle cx="7.5" cy="8" r="4"/><circle cx="16.5" cy="8" r="4"/><circle cx="12" cy="16" r="4"/>', role: '<path d="M3.5 5.500c3 1.2 6 1.2 9 0v5.500c0 3-1.8 5-4.5 5.5-2.7-.5-4.5-2.5-4.5-5.500z"/><path d="M6 9h1M9.5 9h1M6.3 12.300c1 .9 2.4.9 3.4 0"/><path d="M14.5 9.500c2 .6 4 .5 6-.5v5.500c0 3-1.8 5-4.5 5.5-1.3-.2-2.4-.8-3.2-1.7"/><path d="M14.8 17c1-.9 2.4-.9 3.4 0M17.5 13h1"/>' };
function openList() { const L = $('#list'), w = innerWidth, h = innerHeight, [sw, sh] = port ? [980, 1180] : [1560, 960], k = Math.min((w - 24) / sw, (h - 24) / sh); L.innerHTML = ''; const s = el('div', '', `<header><span>The dialogue and games</span><button aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="grid"></div>`); s.id = 'sheet'; s.style.cssText = `width:${sw}px;height:${sh}px;left:${(w - sw * k) / 2}px;top:${(h - sh * k) / 2}px;transform:scale(${k})`;
  tap($('header button', s), close); SL.forEach((q, i) => { if (q === cover || q === end) return; const b = el('button', 'tile' + (q.game ? ' game' : '') + (i === cur ? ' me' : ''), ICON[q.name] ? `<span class="ic"><svg viewBox="0 0 24 24">${ICON[q.name]}</svg></span><span>${q.game}</span>` : `<img src="${PICS[q.name === 'my' ? 'list' : q.line.sc[q.line.sc.length > 2 ? 0 : q.line.sc.length - 1]] || ''}" alt=""><span>${q.game || q.line.tag}</span>${q.line ? `<i class="${q.line.who}">${q.line.who}</i>` : ''}`); $('.grid', s).append(tap(b, () => snd.press(() => { close(); if (i !== cur) go(i, i > cur ? 1 : -1); }))); });
  L.append(s); L.hidden = false; gsap.fromTo(L, { opacity: 0 }, { opacity: 1, duration: .25 }); }
const close = () => { $('#list').hidden = true; };

/* ---------- touches ---------- */
let lastTap = 0;
const hooks = { wake, modal: () => !$('#list').hidden, ink, globe: { hit: (x, y) => globe.hit(x, y), wipes: () => frost.wet && S === who, down(x, y) { if (this.wipes()) { this.w = true; frost.wipe(x, y); } else { this.w = false; globe.held = true; globe.pull = 0; } }, move(x, y, dx) { if (this.w) { if (this.wipes()) frost.wipe(x, y); } else globe.pull = Math.max(-1.1, Math.min(1.1, dx / globe.circle().r * .85)); }, up(x, y, still) { globe.held = false; if (this.w) { frost.lift(); return; } if (still && performance.now() - lastTap > 900) { lastTap = performance.now(); if (S.touch) S.touch(); else if (S.again) S.again(); else { snd.shake(); globe.jolt(1); globe.energy = 1.2; } } }, cancel() { globe.held = false; frost.lift(); } } };

async function start() {
  layout(); try { await Promise.race([Promise.all(["800 40px 'Shantell Sans'", "700 40px 'Shantell Sans'", "800 40px 'Nunito'", "700 40px 'Nunito'"].map(f => document.fonts.load(f, 'aП'))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  const mem = navigator.deviceMemory || 8, low = mem <= 3; try { globe = new Globe($('#globe'), { low }); cast = new Cast(globe); } catch (e) { globe = new FlatGlobe($('#globe'), PICS); cast = new FlatCast(PICS); } frost = new Frost($('#frost'), globe);
  listen(hooks); tap(bNext, () => snd.press(next)); tap($('#bBack'), () => snd.press(prev)); tap($('#bAgain'), () => S.again && S.again()); tap($('#bList'), () => { snd.tap(); openList(); }); tap($('#bPen'), () => { tool.pen = !tool.pen; $('#bPen').classList.toggle('on', tool.pen); snd.tap(); }); tap($('#bWipe'), () => { ink.clear(); snd.tap(); }); tap($('#list'), close);
  addEventListener('keydown', e => { if (e.key === 'Escape') return close(); if (!$('#list').hidden) return; if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); wake(); next(); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); wake(); prev(); } });
  layout(); go(0); window.__deck = { go, next, prev, globe, cast, frost, snd, SL, get state() { return state; }, get cur() { return cur; }, get S() { return S; } }; document.documentElement.dataset.ready = '1';
}
start();
