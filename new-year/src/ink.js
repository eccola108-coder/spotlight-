/* Red ink over the whole page. The strokes are remembered as points, so a stroke may be taken back without copying the big canvas
   (that copy made the first touch of the Pencil late on the iPad). An empty canvas is hidden: nothing extra to draw on every frame. */
export function redInk(c, show) {
  const g = c.getContext('2d'); let d = 1, w = 0, h = 0, L = [], p = null, on = null;
  const see = v => { if (v !== on) { on = v; c.style.visibility = v ? 'visible' : 'hidden'; } };
  const pen = () => { g.fillStyle = g.strokeStyle = '#cf3f3b'; g.lineWidth = 4.6; g.lineCap = g.lineJoin = 'round'; };
  const dot = (x, y) => { g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill(); p = [x, y, x, y]; };
  const to = (x, y) => { const mx = (p[0] + x) / 2, my = (p[1] + y) / 2; g.beginPath(); g.moveTo(p[2], p[3]); g.quadraticCurveTo(p[0], p[1], mx, my); g.stroke(); p = [x, y, mx, my]; };
  const tail = () => { g.beginPath(); g.moveTo(p[2], p[3]); g.lineTo(p[0], p[1]); g.stroke(); p = null; };
  const wipe = () => { g.clearRect(0, 0, w, h); p = null; };
  see(false);
  return {
    size(W, H) { if (W === w && H === h) return; w = W; h = H; d = Math.min(2, window.devicePixelRatio || 1); c.width = W * d; c.height = H * d; c.style.width = W + 'px'; c.style.height = H + 'px'; g.scale(d, d); g.fillRect(0, 0, 1, 1); g.clearRect(0, 0, 1, 1); L = []; p = null; see(false); show(false); },
    clear() { if (L.length || p) wipe(); L = []; see(false); show(false); },
    start(x, y) { see(true); pen(); L.push([[x, y]]); dot(x, y); },
    move(x, y) { if (!p) return; L[L.length - 1].push([x, y]); to(x, y); },
    end() { if (!p) return; tail(); show(true); },
    cancel() { if (!p) return; L.pop(); wipe(); pen(); L.forEach(s => { dot(...s[0]); for (let i = 1; i < s.length; i++) to(...s[i]); tail(); }); see(!!L.length); show(!!L.length); }
  };
}
