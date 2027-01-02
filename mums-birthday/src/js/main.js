import { SENTENCES, UI } from './content.js';
import { stage, initStage, onFit } from './stage.js';
import { $, el, RM } from './util.js';
import { initInput, onAct, setPenMode, getPenMode, onFirstTouch } from './input.js';
import * as ink from './ink.js';
import { unlock, sfx, hush } from './audio.js';
import { Board, states, solvedList } from './board.js';
import { TextPage } from './text.js';
import { Cover } from './cover.js';
import * as progress from './progress.js';
import { initScenes, initHost, show, leave, current, SCENES, warmIds } from './scene.js';
import { keepWarm } from './assets.js';

const app = { n: -1, page: null };
const bar = {};
const $page = $('#page');

function buildBar() {
  const b = $('#bar'), ic = (d) => `<svg class="ic" viewBox="0 0 24 24">${d}</svg>`;
  const add = (k, cls, act, html, label) => { const x = (bar[k] = el('button', cls, b, html)); x.type = 'button'; x.dataset.act = act; x.dataset.chrome = ''; x.setAttribute('aria-label', label); };
  add('back', 'round', 'back', ic('<path d="M15 5.500L8.500 12l6.500 6.500"/>'), UI.back);
  add('again', 'pill', 'again', ic('<path d="M19 12a7 7 0 1 1-2.200-5.100"/><path d="M19.300 3.800v4.200h-4.200"/>') + UI.again, UI.again);
  add('pen', 'round penbtn', 'pen', ic('<path d="M4.500 19.500l1-4.200L16 4.800a1.900 1.900 0 0 1 2.700 0l.5.5a1.900 1.900 0 0 1 0 2.700L8.700 18.500z"/><path d="M14 6.800l3.200 3.200"/>'), UI.pen);
  add('erase', 'pill', 'erase', UI.erase, UI.erase);
  el('span', 'gap', b);
  add('next', 'pill next', 'next', UI.next + ic('<path d="M9 5.500l6.500 6.500L9 18.500"/>') + '<i class="ring"></i>', UI.next);
}
function off(k, v) { bar[k].classList.toggle('off', v); if (v) bar[k].setAttribute('data-off', ''); else bar[k].removeAttribute('data-off'); }

const inkKey = () => (app.n >= 1 && app.n <= 7 ? app.n + (states[app.n - 1].solved && app.page.D ? 's' : 'w') : String(app.n));
function camFor(ms) {
  const c = app.page.camera(); if (!c) return null; const s = SCENES[sceneOf(app.n)];
  const solved = app.n >= 1 && app.n <= 7 && states[app.n - 1].solved && app.page.D;
  const focus = app.n === 0 || solved ? s.full : s.focus;
  return { W: stage.W, H: stage.H, free: c.free, cover: c.cover, focus: focus || undefined, ms };
}
const sceneOf = (n) => (n === 0 || n === 8 ? 'cover' : SENTENCES[n - 1].id);

function refresh(ring) {
  const n = app.n, solved = n >= 1 && n <= 7 && states[n - 1].solved && !!app.page.D;
  progress.update({ at: n, solved: solvedList().map((v, i) => v && !(i === n - 1 && !solved)) });
  $('#bar').classList.toggle('hide', n === 0); off('again', n === 8); off('next', n === 8 || n === 0); off('back', n === 0); off('pen', n === 0);
  bar.next.classList.toggle('main', solved); if (ring) { bar.next.classList.remove('go'); void bar.next.offsetWidth; bar.next.classList.add('go'); } else if (!solved) bar.next.classList.remove('go');
}
function go(n) {
  n = Math.max(0, Math.min(8, n)); if (n === app.n) return;
  hush(); if (app.page) app.page.destroy();
  app.n = n; document.body.dataset.page = n;
  app.page = n === 0 ? new Cover($page) : n === 8 ? new TextPage($page) : new Board(n - 1, $page, hooks);
  const cam = camFor(0); if (cam) show(sceneOf(n), { alive: n === 0 || states[n - 1].solved, lit: litNow() }, cam); else leave();
  app.page.enter(); ink.setPage(inkKey()); refresh();
  // the neighbours are decoded when this picture stands
  clearTimeout(app.w); app.w = setTimeout(() => keepWarm([n + 1, n, n - 1].filter((k) => k >= 0 && k < 8).flatMap((k) => warmIds(sceneOf(k)))), 700);
}
// cards that hang already -> the parts of the picture that are awake
const wakeOf = (id, c) => { const w = SCENES[id] && SCENES[id].wake; return (w && w[c]) || []; };
const litNow = () => (app.n >= 1 && app.n <= 7 ? states[app.n - 1].hung.flatMap((c) => wakeOf(sceneOf(app.n), c)) : []);
const hooks = {
  changed(c) { const v = current(); app.lastLit = 0; if (c == null || !v) return; wakeOf(sceneOf(app.n), c).forEach((k) => { v.light(k); app.lastLit = k; }); },
  word(c) { const v = current(); if (v && v.isAlive) wakeOf(sceneOf(app.n), c).forEach((k) => v.light(k, 1.25)); },
  solved() {
    setTimeout(() => { // the board has just built its strip
      if (!(app.page instanceof Board) || !app.page.D) return;
      const v = current(); v.setCamera(camFor(1500)); v.wake(app.lastLit); ink.setPage(inkKey()); refresh();
      const p = app.page; p.scope.after(RM ? 100 : 1500, () => refresh(true));
    }, 0);
  },
};

function start() {
  initStage($('#app'), $('#stage')); initHost($('#pic'), () => { const v = current(); if (app.n === 8) app.page.rebuild(); else if (v) show(sceneOf(app.n), { alive: v.isAlive, lit: litNow() }, camFor(0)); });
  initScenes(window.__SCENES); buildBar(); progress.initProgress($('#progress'));
  ink.initInk($('#ink'), (has) => off('erase', !has), () => (app.page && app.page.L ? stage.H - (app.page.D ? app.page.D.h : app.page.L.h) : stage.H * 0.5));
  initInput(); onFirstTouch(unlock);
  onAct('go', (b) => { sfx.tap(); go(+b.dataset.arg); });
  onAct('next', () => { sfx.tap(); go(app.n + 1); });
  onAct('back', () => { sfx.tap(); go(app.n - 1); });
  onAct('again', () => { if (!(app.page instanceof Board)) return; sfx.tap(); ink.clear(app.n + 'w'); ink.clear(app.n + 's'); app.page.again(); show(sceneOf(app.n), { alive: false }, camFor(0)); ink.setPage(inkKey()); refresh(); });
  onAct('pen', () => { setPenMode(!getPenMode()); bar.pen.classList.toggle('on', getPenMode()); document.body.classList.toggle('writing', getPenMode()); });
  onAct('erase', () => ink.clear());
  onAct('card', (b) => app.page.tap && app.page.tap(+b.dataset.arg));
  onAct('say', () => app.page.say && app.page.say());
  onAct('pick', (b) => app.page.pick && app.page.pick(+b.dataset.arg));
  onAct('ru', () => { sfx.tap(); app.page.toggle && app.page.toggle(); });
  // the picture: a finger turns it, a tap plays it again and shows the words of the thing that was touched
  const tapPicture = (p) => {
    if (app.page.play) { app.page.play(); return; } const v = current(); if (!v || !v.isAlive) return; v.play();
    if (app.page instanceof Board && p) { const k = v.hit(p); if (!k) return; const w = SCENES[sceneOf(app.n)].wake || {}; v.light(k, 1.25); app.page.glow(Object.keys(w).filter((c) => w[c].includes(k)).map(Number)); sfx.tap(); }
  };
  onAct('picture', (b, p) => tapPicture(p));
  $('#pic').turner = { pen: false, start(p) { const v = current(); if (v) v.grab(p); }, move(p, far) { const v = current(); if (v && far) v.drag(p); }, end(p, tap) { const v = current(); if (v) v.drop(); if (tap) tapPicture(p); }, cancel() { const v = current(); if (v) v.drop(); } };
  $('#pic').dataset.turn = '';
  onAct('word', (b) => { if (app.page.touchWord) app.page.touchWord(+b.dataset.c); });
  addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(app.n + 1); else if (e.key === 'ArrowLeft') go(app.n - 1); });
  onFit(() => { progress.draw(); app.page.rebuild(); const c = camFor(0), v = current(); if (c && v) v.setCamera(c); refresh(); ink.redraw(); });
  go(0);
  // a new version of the page reloads it: the pupil stays where they were
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) try { hot.snapshot(() => ({ n: app.n, s: states.map((x) => ({ ...x, reel: null })) })); if (hot.ready) hot.ready((d) => { if (!d || !Array.isArray(d.s) || d.s.length !== states.length || app.n !== 0) return; d.s.forEach((x, i) => { if (Array.isArray(x.tray) && x.tray.length === SENTENCES[i].cards.length) states[i] = x; }); if (d.n) go(d.n); }); } catch (e) { /* the lesson begins anew */ }
  document.documentElement.classList.add('ready');
}
// the letters are measured, so the fonts (they lie in the page) must be there first
const fonts = ['500 46px Fredoka', '600 50px Fredoka', '700 28px Nunito', '800 42px Nunito'];
Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f, 'AaЯя'))), new Promise((r) => setTimeout(r, 2500))]).then(start, start);
if (/[?&]test/.test(location.search) || window.__test) window.__deck = { app, states, go, SENTENCES, stage, ink, current, audio: { unlock, sfx } };
