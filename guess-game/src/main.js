/* What are you doing? – the game: pages, questions, answers and buttons. */
import { inflateSync } from 'fflate'; import { unpack } from '../../musical-statues/src/pack.js'; import { Stage, camOf } from './stage.js'; import { SCENES, ROUNDS, Q, ING, ME, AT } from './lessons.js'; import { Sound } from './audio.js'; import { Input } from './input.js';
const $ = s => document.querySelector(s), stage = $('#stage'), text = $('#text'), deck = $('#card'), body = document.body, { min, max, random } = Math, N = SCENES.length;
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches, RED = 650;
function h(tag, cls = '', kids = [], o = {}) { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of [].concat(kids)) if (k !== null && k !== undefined) e.append(k); if (o.tap) { e._tap = o.tap; e.dataset.tap = ''; if (tag !== 'button') { e.tabIndex = 0; e.setAttribute('role', 'button'); } } if (o.v) e.dataset.v = o.v; if (o.ru) e.lang = 'ru'; if (o.label) e.setAttribute('aria-label', o.label); return e; }
const ru = t => h('span', 'ru', t, { ru: 1 }), say = (id, o) => Sound.say([].concat(id), { each: mark, ...o });
function mark(id) { for (const e of document.querySelectorAll('[data-v]')) e.classList.toggle('say', !!id && e.dataset.v.split(' ').includes(id)); }
let P, cur = 0, tok = 0, U = 1, port = false, W = 1, H = 1, Qn = 1, st = [], playing = false, lock = false, shots = null, answers = 0;
const fresh = () => { st = SCENES.map(() => ({ no: [], done: false })); }, later = (ms, f) => { const my = tok; return setTimeout(() => my === tok && f(), ms); };

/* ---------- confetti ---------- */
const fxC = $('#fx'), g = fxC.getContext('2d'), bits = [], COL = ['#c0605c', '#d9b56e', '#7f9fb0', '#efe3d6', '#7fa38c', '#a5749a'];
function burst(x, y, n = 26) { if (calmMotion) return; for (let i = 0; i < n; i++) { const a = -Math.PI * (.12 + .76 * random()), v = (240 + 330 * random()) * U; bits.push({ x, y, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v, r: random() * 6, vr: (random() - .5) * 9, s: (5 + 5 * random()) * U, c: COL[i % 6], t: 0, p: random() * 6 }); } }
function confetti(dt) { if (!bits.length) return; g.clearRect(0, 0, W, H); for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.vy += 620 * U * dt; const k = 1 - 2.3 * dt; b.vx *= k; b.vy *= k; b.x += b.vx * dt + Math.sin(b.t * 5 + b.p) * 14 * dt; b.y += b.vy * dt; b.r += b.vr * dt; if (b.t > 3 || b.y > H + 20) { bits.splice(i, 1); continue; } g.save(); g.globalAlpha = min(1, (3 - b.t) / .7); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(b.t * 6 + b.p)); g.fillStyle = b.c; g.fillRect(-b.s, -b.s * .6, b.s * 2, b.s * 1.2); g.restore(); } if (!bits.length) g.clearRect(0, 0, W, H); }

/* ---------- the stage ---------- */
const AREA = { land: { cover: [.45, .05, .54, .86], col: [.45, .05, .53, .84], you: [.43, .05, .30, .84] }, port: { cover: [.05, .43, .90, .50], col: [.03, .075, .94, .385], you: [.02, .075, .48, .385] } }, VIEW = { cover: 'cover', round: 'col', gallery: 'col', you: 'you' };
function setView() { const v = VIEW[SCENES[cur].id]; stage.className = `${port ? 'port' : 'land'} v-${v}${H < 520 ? ' small' : ''}`; if (P) P.area = AREA[port ? 'port' : 'land'][v]; }
function setStage(d = 1.2) { const c = SCENES[cur], s = st[cur]; let act = 'hello', place = 'theatre', show = 0; if (c.id === 'round') { act = c.act; place = c.place; show = s.done ? 1 : 0; } else if (c.id === 'gallery') { const r = ROUNDS[s.k || 0]; act = r.act; place = r.place; show = 1; } else if (c.id === 'you') act = 'stand'; P.go(place, !d); P.play(act, show, d ? .7 : 0); const v = camOf(act); if (port && v.hh < .82 && c.id !== 'cover') { v.hh *= .84; v.hw *= .84; v.l[1] += .13; v.p[1] += .13; } P.view(v, calmMotion ? .01 : d); }
function photos() { if (!shots) shots = P.snap(ROUNDS.map(r => [r.act, r.place, r.shot])); return shots; }
const shot = k => { const v = h('canvas'); v.width = v.height = 300; if (shots) v.getContext('2d').drawImage(shots[k], 0, 0); return v; };
const boom = (n = 24) => { const a = P.area; burst(W * (a[0] + a[2] / 2), H * (a[1] + a[3] * .42), n); };

/* ---------- pieces of a page ---------- */
const pill = (t, f, go = 1) => h('button', 'pill' + (go ? ' go' : ''), t, { tap: f });
/* a sentence in two colours: the question or the answer */
const line = (w, t, r, v) => h('div', 'line ' + w, [h('i', '', w), h('p', '', t), ru(r)], { tap: () => say(v.split(' ')), v });
const bubble = (t, r, v) => h('div', 'bubble', [h('p', '', t), ru(r)], { tap: () => { if (!lock) say(v.split(' ')); }, v });
const own = c => [AT[c.place][0] + '\nWhat am I doing?', AT[c.place][1] + ' Что я делаю?', c.place + ' what_am'];

const PAGE = {
  cover() { text.append(h('p', 'eyebrow', 'Spotlight 6 · Module 5b · Game'), h('h1', '', [h('span', 'm', 'What are'), h('span', '', 'you doing?')]), h('p', 'sub', 'Milo is showing an action. Ask him questions and guess!')); const b = pill('Start', () => { Sound.unlock(); go(1); }); b.id = 'bStart'; b.disabled = !P; text.append(b); },
  round(c, S) {
    if (S.done) { text.append(line('A', Q[c.act][0], Q[c.act][1], 'q_' + c.act), line('B', ['Yes, I am! ', h('b', '', `I’m ${ING[c.act][0]}.`)], `Да! Я ${ME[c.act]}.`, 'yes1 i_' + c.act)); return; }
    const b = bubble(...own(c)), o = h('div', 'opts'); text.append(b, o);
    for (const k of c.opts) { const no = S.no.includes(k), e = h('button', 'opt' + (no ? ' no' : ''), [h('span', '', Q[k][0]), ru(Q[k][1])], { v: 'q_' + k, tap: () => ask(c, S, k, e, b) }); o.append(e); }
  },
  gallery(c, S) {
    S.open = S.open || []; S.k = S.k || 0; photos(); const r = ROUNDS[S.k], open = S.open.includes(S.k), F = h('div', 'film'); ROUNDS.forEach((q, k) => F.append(h('div', `pol${k === S.k ? ' act' : ''}${S.open.includes(k) ? ' done' : ''}`, shot(k), { label: 'Picture ' + (k + 1), tap: () => { S.k = k; Sound.hush(); setStage(.8); render(true); if (S.open.includes(k)) say('h_' + q.act); else Sound.drop('tap'); } })));
    text.append(h('div', 'q2', [h('h2', '', 'What is Milo doing?'), ru('Что делает Майло?')], { tap: () => say('what_doing'), v: 'what_doing' }), F); if (open) text.append(h('div', 'sent', [h('p', '', ['He is ', h('b', '', ING[r.act][0]), '.']), ru('Он ' + ING[r.act][1] + '.')], { tap: () => say('h_' + r.act), v: 'h_' + r.act })); else text.append(h('div', 'sent', h('p', '', ['He is ', h('u', '', '\u00a0'), '.'])), pill('Check', () => { S.open.push(S.k); render(true); Sound.drop('ok'); say('h_' + r.act); boom(12); buttons(); }));
  },
  you(c, S) {
    photos(); if (!S.deck) { S.deck = ROUNDS.map((_, k) => k).sort(() => random() - .5); S.at = 0; S.up = false; }
    text.append(h('div', 'q2', [h('h2', '', 'Now you! Show an action.'), ru('Теперь ты! Покажи действие.')], { tap: () => say('now_you'), v: 'now_you' }), h('p', 'step', 'Your friends ask questions.'), ru('Друзья задают вопросы.'), line('A', 'Are you dancing?', 'Ты танцуешь?', 'q_dance'), line('B', 'No, I’m not.', 'Нет.', 'no1'), line('B', 'Yes, I am!', 'Да!', 'yes1'), pill('New card', () => { S.up = false; draw(S); later(260, () => { S.at = (S.at + 1) % 10; draw(S, 1); }); Sound.drop('tap'); }));
    draw(S, 1);
  },
};
/* the secret card of the last page */
function draw(S, fill) { if (fill || !deck.firstChild) { const k = S.deck[S.at], a = ROUNDS[k].act; deck.replaceChildren(h('div', 'side back', [h('b', '', '?'), h('span', '', 'Secret card')]), h('div', 'side face', [shot(k), h('p', '', `You are ${ING[a][0]}.`)])); } deck.classList.toggle('up', !!S.up); }
deck._tap = () => { const S = st[cur]; if (!S.deck) return; S.up = !S.up; draw(S); Sound.drop('tap'); };

/* ---------- a question and Milo's answer ---------- */
function ask(c, S, k, e, b) {
  if (lock) return; if (S.no.includes(k)) { say('q_' + k); return; } lock = true; e.classList.add('sel'); const talk = (t, r) => { b.replaceChildren(h('p', '', t), ru(r)); b.classList.add('ans'); };
  say('q_' + k, { end: () => {
    if (k !== c.act) {
      S.no.push(k); e.classList.remove('sel'); e.classList.add('bad'); Sound.drop('no'); P.play('no', 0, .35); talk('No, I’m not.', 'Нет.'); b.dataset.v = 'no1'; later(120, () => say(S.no.length % 2 ? 'no1' : 'no2')); later(RED, () => { e.classList.remove('bad'); e.classList.add('no'); });
      later(2150, () => { P.play(c.act, 0, .6); lock = false; const o = own(c); b.replaceChildren(h('p', '', o[0]), ru(o[1])); b.classList.remove('ans'); b.dataset.v = o[2]; });
    } else {
      S.done = true; e.classList.remove('sel'); e.classList.add('good'); Sound.drop('ok'); P.play('yes', 0, .3); later(420, () => { render(true); say(['yes1', 'i_' + c.act], { gap: .45, end: () => { lock = false; } }); }); later(1750, () => { P.play(c.act, 1, .6); }); later(2500, () => { boom(24); buttons(); });
      later(5200, () => { lock = false; });
    }
  } });
}

/* ---------- pages ---------- */
function render(same) { const n = same ? text.children.length : 0; text.textContent = ''; deck.hidden = SCENES[cur].id !== 'you'; if (deck.hidden) deck.textContent = ''; text.classList.toggle('calm', !!same); PAGE[SCENES[cur].id](SCENES[cur], st[cur]); if (same) [...text.children].forEach((e, k) => { if (k >= n - 1) e.classList.add('new'); }); fit(); buttons(); }
/* a long page (with the translation, or on a small screen) gets slightly smaller letters */
function fit() { if (!text.isConnected) return; const bar = $('#bPlay').getBoundingClientRect().top, box = text.getBoundingClientRect(), lim = cur ? bar - 6 : H - 6; let k = 1; for (;;) { text.style.setProperty('--u', U * k + 'px'); let a = 1e9, b = 0; for (const e of text.children) { const t = e.offsetTop; if (!e.offsetHeight) continue; a = min(a, t); b = max(b, t + e.offsetHeight); } if ((box.top + b <= lim && a >= 0) || k < .55) return; k *= .965; } }
const complete = i => { const c = SCENES[i], S = st[i]; return c.id === 'round' ? S.done : c.id === 'gallery' ? S.open && S.open.length === 10 : false; };
function buttons() { $('#bBack').disabled = cur <= 0; $('#bNext').disabled = cur >= N - 1; $('#bNext').classList.toggle('ring', cur > 0 && cur < N - 1 && complete(cur)); const q = $('#prog'); if (q.children.length !== N - 1) q.replaceChildren(...SCENES.slice(1).map(() => h('i'))); [...q.children].forEach((e, k) => e.classList.toggle('on', k < cur)); $('#num').textContent = cur ? `${cur} / ${N - 1}` : ''; q.setAttribute('aria-valuemax', N - 1); q.setAttribute('aria-valuenow', cur); $('#bPlay').classList.toggle('off', !lines().length); }
function go(i, t = 1.2) { if (i < 0 || i >= N || !P) return; tok++; lock = false; Sound.hush(); Sound.pause(false); body.classList.remove('tr'); $('#bRu').setAttribute('aria-pressed', false); if (i === 0) { fresh(); Input.eraseAll(); pen(false); } cur = i; text.classList.add('out'); deck.hidden = true; deck.textContent = ''; Input.page(i); buttons(); setView(); setStage(t);
  later(230, () => { render(); text.classList.remove('out'); const c = SCENES[i]; if (c.id === 'round' && !st[i].done && !st[i].said) later(700, () => { st[i].said = true; if (!Sound.busy) say(own(c)[2].split(' '), { gap: .35 }); }); }); }
function lines() { const c = SCENES[cur], S = st[cur]; if (c.id === 'round') return S.done ? ['q_' + c.act, 'yes1', 'i_' + c.act] : own(c)[2].split(' '); if (c.id === 'gallery') return ['what_doing', ...(S.open && S.open.includes(S.k) ? ['h_' + ROUNDS[S.k].act] : [])]; if (c.id === 'you') return ['now_you']; return []; }
function play() { if (Sound.paused) { Sound.pause(false); return; } if (Sound.busy) { Sound.pause(true); return; } if (lock) return; const ids = lines(); if (ids.length) say(ids, { gap: .5 }); }
function pen(v) { Input.pen(v); $('#bPen').setAttribute('aria-pressed', v); }
const full = () => { const d = document, e = d.documentElement, r = (d.fullscreenElement || d.webkitFullscreenElement) ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (e.requestFullscreen || e.webkitRequestFullscreen).call(e); if (r && r.catch) r.catch(() => { }); };
const ACT = { ru() { const v = !body.classList.contains('tr'); body.classList.toggle('tr', v); $('#bRu').setAttribute('aria-pressed', v); fit(); }, full, play, pen: () => pen(!Input.penOn), erase: () => Input.erase(), back: () => go(cur - 1), next: () => go(cur + 1) };
Input.onTap = (el, x, y) => { if (el.disabled || (text.classList.contains('out') && text.contains(el))) return; if (!Sound.paused) Sound.unlock(); if (el._tap) el._tap(x, y); else ACT[el.dataset.tap] && ACT[el.dataset.tap](); };
Input.onInk = v => { $('#bErase').hidden = !v; }; Input.onSwipe = d => { if (cur > 0 && !(d < 0 && cur === 1)) go(cur + d); };
addEventListener('keydown', e => { const k = e.key, b = document.activeElement; if (e.metaKey || e.ctrlKey || e.altKey) return; if ((k === 'Enter' || k === ' ') && b && b !== body && b.dataset.tap !== undefined) { if (b.tagName !== 'BUTTON') { e.preventDefault(); b._tap && b._tap(0, 0); } return; } const m = { ArrowRight: cur + 1, PageDown: cur + 1, ArrowLeft: cur - 1, PageUp: cur - 1, Home: 0, End: N - 1 }[k]; if (m !== undefined) { e.preventDefault(); Sound.unlock(); go(m); } else if (k === ' ') { e.preventDefault(); cur ? play() : go(1); } });

/* ---------- size, frames ---------- */
function size() { W = innerWidth; H = innerHeight; port = H > W; U = port ? max(.56, min(2, W / 760, H / 1090)) : max(.48, min(2.2, W / 1180, H / 820)); document.documentElement.style.setProperty('--u', U + 'px'); setView(); const d = devicePixelRatio || 1; fxC.width = W * min(2, d); fxC.height = H * min(2, d); g.setTransform(min(2, d), 0, 0, min(2, d), 0, 0); if (P) P.size(W, H, max(.45, min(1.7, d, Math.sqrt(2350000 / (W * H))) * Qn)); Input.size(W, H); }
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const w = W, p = port; size(); if (w !== W || p !== port) { if (lock) fit(); else render(true); } }, 120); });
let lastT = 0, acc = 0, cnt = 0, warm = 0;
function frame(t) {
  requestAnimationFrame(frame); if (document.hidden) { lastT = t; return; } const raw = t - lastT; lastT = t; const dt = min(.05, raw / 1000); P.update(Sound.paused ? 0 : dt); P.draw(); Sound.tick(); confetti(dt);
  const on = Sound.busy && !Sound.paused; if (on !== playing) { playing = on; $('#bPlay').classList.toggle('on', on); $('#bPlay').setAttribute('aria-label', on ? 'Pause' : 'Listen'); if (on) $('#bPlay').classList.remove('off'); else buttons(); }
  if (++warm > 30 && raw < 400) { acc += raw; if (++cnt === 36) { if (acc / cnt > 44 && Qn > .55) { Qn *= .84; size(); } acc = cnt = 0; } }
}
addEventListener('visibilitychange', () => { if (document.hidden) Sound.pause(true); else if (Sound.paused && !Sound.busy) Sound.pause(false); });
function plain() { body.innerHTML = `<div id="plain"><h2>What are you doing?</h2><p>One pupil shows an action. The others ask questions and guess.</p>${ROUNDS.map((c, i) => `<p><b>${i + 1}. ${AT[c.place][0]}</b><br>${c.opts.map(k => Q[k][0]).join('<br>')}<br><i>Yes, I am! I’m ${ING[c.act][0]}.</i></p>`).join('')}</div>`; }
function boot() {
  const B = {}; for (const k in window.GM.B) { const b = atob(window.GM.B[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); B[k] = unpack(inflateSync(u)); } window.GM.B = null;
  P = new Stage($('#gl'), B); if (calmMotion) P.drift = 0; P.onflash = () => { if (!calmMotion) P.flash(.30); }; size(); setStage(0); P.view(camOf('hello'), 0); { const c = camOf('hello'); P.cs.p.set(...c.p); P.cs.l.set(...c.l); P.cs.w = c.hw; P.cs.h = c.hh; P.from = null; P.ar = [...P.area]; } P.update(.016); P.draw(); $('#bStart').disabled = false; body.classList.add('ready'); lastT = performance.now(); requestAnimationFrame(frame); const m = /^#(\d+)$/.exec(location.hash); if (m && +m[1] < N) go(+m[1], 0);
}
fresh(); size(); render(); if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('#bFull').hidden = true; window.__gm = { act: k => ACT[k](), get P() { return P; }, go, get st() { return st; }, get cur() { return cur; }, get lock() { return lock; }, Input, Sound, SCENES, render };
(document.fonts ? Promise.all([document.fonts.load('700 20px Nunito', 'aЯ'), document.fonts.load('900 20px Nunito', 'aЯ')]) : Promise.resolve()).then(() => requestAnimationFrame(() => setTimeout(() => { try { boot(); } catch (e) { console.error(e); plain(); } }, 30)));
