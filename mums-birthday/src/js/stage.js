// The stage is 1600x1000 units scaled to fit; on other shapes it only grows (W or H), so nothing is ever cut off
// and there are no bars: bars and sheets hang on the real edges of the window.
export const stage = { W: 1600, H: 1000, k: 1, q: 1, left: 0, top: 0 };
const subs = [];
let root, node;

export function initStage(app, stageEl) {
  root = app; node = stageEl; fit();
  let t = 0;
  const on = () => { clearTimeout(t); t = setTimeout(() => { const o = `${stage.W}|${stage.H}|${stage.q}`; fit(); if (o !== `${stage.W}|${stage.H}|${stage.q}`) subs.forEach((f) => f()); }, 120); };
  addEventListener('resize', on); addEventListener('orientationchange', on);
  if (window.visualViewport) visualViewport.addEventListener('resize', on);
}
function fit() {
  const r = root.getBoundingClientRect();
  const w = r.width || innerWidth, h = r.height || innerHeight;
  const k = Math.min(w / 1600, h / 1000);
  stage.k = k; stage.W = w / k; stage.H = h / k; stage.left = r.left; stage.top = r.top;
  stage.q = Math.min(2.4, Math.max(1, k * (window.devicePixelRatio || 1)));
  node.style.width = stage.W + 'px'; node.style.height = stage.H + 'px';
  node.style.transform = `scale(${k})`;
}
export const onFit = (f) => subs.push(f);
export const toStage = (x, y) => ({ x: (x - stage.left) / stage.k, y: (y - stage.top) / stage.k });
