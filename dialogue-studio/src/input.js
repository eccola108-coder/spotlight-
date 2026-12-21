/* ============ input: tap, drag, red pen and full protection from accidental touches ============ */
const ink = $('#ink'), ictx = ink.getContext('2d'), dot = $('#dot'); let penMode = false;
function fitInk() { const d = Math.min(2, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (ink.width === Math.round(w * d) && ink.height === Math.round(h * d)) return; ink.width = Math.round(w * d); ink.height = Math.round(h * d); ictx.setTransform(d, 0, 0, d, 0, 0); $('#erase').classList.remove('show'); }
function clearInk() { ictx.clearRect(0, 0, innerWidth, innerHeight); $('#erase').classList.remove('show'); }
function beginInk(x, y) { ictx.strokeStyle = '#e3262f'; ictx.lineWidth = 5; ictx.lineCap = ictx.lineJoin = 'round'; ictx.beginPath(); ictx.moveTo(x, y); ictx.lineTo(x + .1, y + .1); ictx.stroke(); ictx.beginPath(); ictx.moveTo(x, y); $('#erase').classList.add('show'); }
const inkTo = (x, y) => { ictx.lineTo(x, y); ictx.stroke(); ictx.beginPath(); ictx.moveTo(x, y); };
const showDot = e => { dot.style.display = 'block'; dot.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`; };
const stagePt = (x, y) => ({ x: (x - OX) / K, y: (y - OY) / K });

/* what a tap does */
function wordAt(b, x) { const U = $$('u', b); if (!U.length) return null; let best = U[0], d = 1e9; for (const u of U) { const r = u.getBoundingClientRect(), q = x < r.left ? r.left - x : x > r.right ? x - r.right : 0; if (q < d) { d = q; best = u; } } return best.dataset.w; }
function tapOn(t, x) {
  if (t.id === 'next') { SND.tap(); go(ST.i + 1); } else if (t.id === 'prev') { SND.tap(); go(ST.i - 1); }
  else if (t.id === 'pen') { penMode = !penMode; t.classList.toggle('on', penMode); SND.tap(); } else if (t.id === 'erase') clearInk();
  else if (t.id === 'again') { SND.tap(); if (SL[ST.i].id === 'reel') premiere(); else if (ED.on) shoot(); else exFilm(); }
  else if (t.dataset.go) { SND.tap(); go(SL.findIndex(s => s.id === t.dataset.go)); }
  else if (t.classList.contains('clap')) { const f = t.go; f && f(); }
  else if (t.classList.contains('chip')) chip(t);
  else if (t.classList.contains('brick')) { const w = wordAt(t, x); if (SL[ST.i].id === 'meter') opine(t.dataset.id, w); else pick(ED.side, t.dataset.id, w); }
  else if (t.classList.contains('topic')) { SND.tap(); selTopic(SEL === t ? (t.classList.remove('sel'), null) : t); }
  else if (t.classList.contains('disc')) { if (SEL) putTopic(SEL, +t.dataset.side); }
  else if (t.classList.contains('say')) rebuild(t.id === 'sayA' ? 'A' : 'B');
  else if (t.tapGo) t.tapGo();
}
/* what can be dragged: bricks into a bubble, topics onto a disc */
function dragOf(t, x) {
  if (t.classList.contains('brick') && ED.on && !ED.busy && ED.side) {
    const side = ED.side, id = t.dataset.id, w = wordAt(t, x), e = EDIT[side], on = p => p.x > e.x - e.w / 2 - 40 && p.x < e.x + e.w / 2 + 40 && p.y < e.y + e.h / 2 + 70;
    return { html: `<div class="brick ${side} ghost">${brickHTML(side, id, w)}</div>`, over: p => { G.bub[side].hot = on(p) ? 1.25 : 1; }, drop: p => on(p) ? (pick(side, id, w, p), true) : false };
  }
  if (t.classList.contains('topic') && TRAY && !ST.one[t.dataset.t]) {
    const near = p => [290, 1310].findIndex(q => hyp(p.x - q, p.y - 420) < 300);
    return { html: `<div class="topic ghost">${t.dataset.t}</div>`, pic: t.dataset.t, over: p => $$('.disc').forEach((d, i) => d.classList.toggle('hot', near(p) === i)), drop: p => { const n = near(p); $$('.disc').forEach(d => d.classList.remove('hot')); if (n < 0) return false; putTopic(t, n, p); return true; } };
  }
  return null;
}

const touches = new Set(); let penDown = false, penSeen = -1e9, act1 = null; const now = () => performance.now();
const fingerBlocked = () => (penDown && now() - penSeen < 3000) || now() - penSeen < 500;
function dropGhost(a, home) { const d = a.drag; if (!d || !d.g) return; const g = d.g; d.g = null; G.awake = 0; if (home) { d.over({ x: 0, y: 9999 }); glide(g, d.p, spot(a.t), .32, { s0: 1.04 }); setTimeout(() => { g.remove(); a.t.classList.remove('lift'); }, 330); } else { g.remove(); } }
function cancelAct() { if (!act1) return; if (act1.t) act1.t.classList.remove('down'); dropGhost(act1, true); act1 = null; }
const hitOf = e => e.target.closest && e.target.closest('[data-hit]');
const onBar = e => e.target.closest && e.target.closest('#bar');
addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.pointerType === 'touch') { touches.add(e.pointerId); if (touches.size >= 2) { if (act1 && act1.type === 'touch') cancelAct(); return; } if (fingerBlocked()) return; }
  if (e.pointerType === 'pen') { penDown = true; penSeen = now(); showDot(e); if (act1 && act1.type !== 'pen') cancelAct(); }
  if (act1 && (act1.type === e.pointerType && e.pointerType !== 'touch' || act1.type === 'pen' && e.pointerType !== 'pen' || now() - act1.t0 > 4000)) { if (act1.type === 'pen') penDown = false; cancelAct(); }   // a lost pointerup must never freeze the deck
  if (act1) return;
  audio(); const t = hitOf(e), canInk = !onBar(e) && (e.pointerType === 'pen' || penMode); let mode = 'none';
  if (t) mode = 'tap'; else if (canInk) { mode = 'ink'; beginInk(e.clientX, e.clientY); }
  act1 = { id: e.pointerId, type: e.pointerType, t, mode, sx: e.clientX, sy: e.clientY, moved: false, ink: canInk, t0: now(), drag: t && !penMode ? dragOf(t, e.clientX) : null }; if (t) t.classList.add('down');
  try { e.target.releasePointerCapture && e.target.releasePointerCapture(e.pointerId); } catch (_) { }
}, true);
addEventListener('pointermove', e => {
  if (e.pointerType === 'pen') { penSeen = now(); showDot(e); if (!e.buttons && penDown) { penDown = false; if (act1 && act1.type === 'pen') cancelAct(); } }
  const a = act1; if (!a || a.id !== e.pointerId) return; if (a.type === 'touch' && touches.size >= 2) { cancelAct(); return; }
  if (hyp(e.clientX - a.sx, e.clientY - a.sy) > 12) a.moved = true;
  if (a.mode === 'tap' && a.moved) {
    if (a.drag) { a.mode = 'drag'; a.t.classList.remove('down'); const d = a.drag, h = spot(a.t), s = stagePt(a.sx, a.sy); d.off = a.t.classList.contains('brick') ? { x: 0, y: h.y - s.y } : { x: h.x - s.x, y: h.y - s.y }; d.g = el(d.html); if (d.pic) d.g.prepend(tokenPic(d.pic)); ui.append(d.g); a.t.classList.add('lift'); if (SEL) selTopic(null); G.awake = 1; SND.lift(); }
    else if (a.ink) { a.mode = 'ink'; a.t.classList.remove('down'); beginInk(a.sx, a.sy); }
  }
  if (a.mode === 'ink') { for (const q of (e.getCoalescedEvents ? e.getCoalescedEvents() : [])) inkTo(q.clientX, q.clientY); inkTo(e.clientX, e.clientY); }
  else if (a.mode === 'drag') { const d = a.drag, s = stagePt(e.clientX, e.clientY); d.p = { x: s.x + d.off.x, y: s.y + d.off.y }; d.g.style.transform = `translate(${d.p.x}px,${d.p.y}px) translate(-50%,-50%) rotate(-1.6deg) scale(1.04)`; d.over(d.p); }
}, true);
function up(e, cancel) {
  if (!cancel) audio();   // iPad lets the sound start only when the finger is lifted
  if (e.pointerType === 'touch') touches.delete(e.pointerId); if (e.pointerType === 'pen') { penDown = false; penSeen = now(); dot.style.display = 'none'; }
  const a = act1; if (!a || a.id !== e.pointerId) return; if (cancel) { cancelAct(); return; } act1 = null; if (a.t) a.t.classList.remove('down');
  if (a.mode === 'tap') { const under = document.elementFromPoint(e.clientX, e.clientY); if (!a.moved || (under && a.t.contains(under))) tapOn(a.t, a.sx); }
  else if (a.mode === 'drag') { const d = a.drag, p = d.p, ok = d.drop(p); if (ok) { a.t.classList.remove('lift'); dropGhost(a, false); } else dropGhost(a, true); }
}
addEventListener('pointerup', e => up(e, false), true); addEventListener('pointercancel', e => up(e, true), true);
addEventListener('pointerout', e => { if (e.pointerType === 'pen' && !penDown && !e.relatedTarget) dot.style.display = 'none'; }, true);
addEventListener('click', e => { if (e.detail === 0) { const t = hitOf(e); if (t) { audio(); tapOn(t, t.getBoundingClientRect().left); } } e.preventDefault(); }, true);
addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('touchmove', e => e.preventDefault(), { passive: false }); addEventListener('touchend', e => e.preventDefault(), { passive: false });
for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dblclick', 'dragstart', 'selectstart']) addEventListener(n, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(ST.i + 1); if (e.key === 'ArrowLeft') go(ST.i - 1); });
addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 250));

/* paper grain: one small still tile over everything */
(() => { const n = document.createElement('canvas'); n.width = n.height = 160; const x = n.getContext('2d'), d = x.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < .5 ? 255 : 40; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 15; } x.putImageData(d, 0, 0); $('#grain').style.background = `url(${n.toDataURL()}) 0 0/160px`; })();

/* start; the state survives a reload of the page inside Claude */
let booted = false;
function boot(d) {
  if (booted) return; booted = true; d = d || {}; for (const k of ['my', 'one', 'met', 'used', 'seen']) if (d[k]) ST[k] = d[k];
  const s = d.i !== undefined ? d.i : parseInt(new URLSearchParams(location.search).get('s')) || 0; document.fonts.load('800 40px Studio').finally(() => { fit(); go(s, 1); requestAnimationFrame(loop); });
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ i: ST.i, my: ST.my, one: ST.one, met: ST.met, used: ST.used, seen: ST.seen }));
if (hot && hot.ready) { hot.ready(boot); setTimeout(() => boot(hot.data), 700); } else boot(hot && hot.data);
