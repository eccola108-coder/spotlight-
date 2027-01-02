// For the tests: lets the repair shop live through its time without drawing every frame. until(js) → true, or false after 25 s of its time
export const fast = p => p.evaluate(() => {
  const w = __mend.words; if (!w) return; window.until = cond => {
    const f = new Function('w', 'S', `return ${cond}`), draw = w.r.render; w.r.render = () => {}; let n = Math.max(w.t || 0, performance.now()), ok = false;
    for (let i = 0; i < 1250 && !(ok = !!f(w, __mend.S)); i++) { w.live = true; w.tick(n += 20); } w.r.render = draw; w.t = w.seen = w.t2 = 0; w.live = true; return ok;
  };
  window.still = () => until('!w.busy && !S.busy && w.L_.mode !== "fly" && w.B.every(b => b.gone || Math.abs(b.p.x - b.t.x) < 2 && Math.abs(b.p.y - b.t.y) < 2) && Math.abs(w.door.p - w.door.t) < .004 && Math.hypot(w.L_.p.x - w.L_.t.x, w.L_.p.y - w.L_.t.y) < 2 && (!w.unit?.a || Math.abs(w.unit.a.p - w.unit.a.t) < .004)');
});
// where things are, in pixels of the window
export const places = p => {
  const scr = (x, y) => p.evaluate(([x, y]) => { const s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / 1600; return [s.left + x * k, s.top - y * k]; }, [x, y]), js = async f => scr(...await p.evaluate(f));
  return { scr, word: k => js(`(b => [b.p.x, b.p.y])(__mend.words.b(${k}))`), grip: () => js('(L => [L.p.x + Math.sin(L.p.rz) * L.p.R * 1.9, L.p.y - Math.cos(L.p.rz) * L.p.R * 1.9])(__mend.words.L_)'), glass: () => js('(L => [L.p.x, L.p.y])(__mend.words.L_)'),
    reel: (dy = 0) => js(`(w => [w.cx + w.unit.dx, w.cy + ${dy} * w.unit.fh])(__mend.words)`), button: d => js(`(w => [w.cx + w.unit.bx, w.cy + ${d} * 41])(__mend.words)`), mallet: () => js('(w => [w.cx + w.mallet.userData.x, w.cy + w.mallet.userData.y - 120])(__mend.words)'), bin: () => js('(w => [w.cx + w.unit.bin.position.x, w.cy + w.unit.bin.position.y])(__mend.words)') };
};
