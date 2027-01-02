// For the tests: lets the wooden blocks and the ball live through their time without drawing every frame. until(js) → true, or false after 25 s of their time
export const fast = p => p.evaluate(() => {
  const w = __order.words; if (!w) return; window.until = cond => {
    const f = new Function('w', 'S', `return ${cond}`), draw = w.r.render; w.r.render = () => {}; let n = Math.max(w.t || 0, performance.now()), ok = false;
    for (let i = 0; i < 1250 && !(ok = !!f(w, __order.S)); i++) { w.live = true; w.tick(n += 20); } w.r.render = draw; w.t = w.seen = 0; w.live = true; return ok;
  };
  window.still = () => until('!w.busy && !S.busy && w.B.every(b => Math.abs(b.p.x - b.t.x) < 2 && Math.abs(b.p.y - b.t.y) < 2)');
});
