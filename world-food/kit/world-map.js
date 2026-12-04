/*!
 * WorldMap v1.0 — a hand-tuned, stylised 2D world map drawn with smooth curves on canvas. No data files, no 3D.
 *
 *   WorldMap.LAND                       [{ name, pts: [[lon, lat], …] }]  rough coastlines, smoothed when drawn
 *   WorldMap.PLACES                     { cn, ru, uk, us, it, es, jp } → [lon, lat] for pins
 *   WorldMap.paint(ctx, W, H, opts)     paint ocean + land + graticule into a W×H rectangle
 *                                       opts: { proj: 'equirect' | 'sinlat', lonMin, lonMax, latMin, latMax, style }
 *   WorldMap.project(lon, lat, W, H, opts) → [x, y]
 *   new WorldMap.Globe(canvas, { speed, tilt })   a spinning 2D globe (column-warped texture + lighting)
 *
 * Free to reuse.
 */
(function (root) {
  'use strict';
  const LAND = [
    { name: 'north-america', pts: [[-166, 68], [-156, 71], [-140, 70], [-124, 71], [-100, 70], [-86, 70], [-78, 64], [-66, 60], [-58, 52], [-66, 45], [-70, 42], [-76, 36], [-81, 31], [-80, 26], [-82, 27], [-84, 30], [-90, 29.5], [-97, 27], [-97, 21], [-92, 18.5], [-88, 21], [-87, 16], [-83, 11], [-79, 8], [-83, 8], [-86, 12], [-92, 15], [-105, 20], [-110, 24], [-113, 31], [-117, 33], [-121, 36], [-124, 41], [-124, 48], [-131, 55], [-140, 60], [-150, 60], [-158, 57], [-164, 55], [-160, 59], [-165, 62]] },
    { name: 'hudson-cut', hole: true, pts: [[-94, 60], [-80, 64], [-78, 56], [-82, 52], [-92, 56]] },
    { name: 'greenland', pts: [[-55, 60], [-44, 60], [-22, 70], [-18, 77], [-32, 83], [-60, 82], [-72, 78], [-58, 72], [-52, 66]] },
    { name: 'south-america', pts: [[-78, 8], [-72, 12], [-62, 10.5], [-52, 5], [-44, -2], [-35, -6], [-39, -14], [-41, -22], [-48, -26], [-53, -34], [-58, -38], [-64, -41], [-66, -47], [-69, -52], [-72, -54], [-75, -49], [-73, -40], [-71.5, -30], [-70.5, -18], [-76, -14], [-81, -6], [-80, 0]] },
    { name: 'eurasia', pts: [[-9.5, 37], [-9, 43], [-1.5, 43.5], [-4.5, 48], [1.5, 50.5], [4, 52], [8, 54], [8.5, 57], [10.5, 59], [5.5, 59], [5, 62], [13, 67], [20, 70], [28, 71], [40, 67.5], [44, 68.5], [58, 69], [70, 73], [80, 73], [98, 77], [112, 74], [130, 72], [142, 72], [160, 70], [178, 69], [178, 64], [170, 60], [163, 57], [156, 51], [157, 60], [150, 59], [141, 54], [141, 48], [135, 43], [130, 42], [129, 38], [126, 35], [126, 37.5], [122, 37], [121, 32], [119, 25], [111, 21], [108, 17], [109, 12], [105, 9], [100, 13.5], [99, 8], [103.5, 1.5], [100.5, 4], [98, 10], [94, 16], [92, 22], [88, 22], [80, 15.5], [77, 8], [73, 17], [72.5, 21], [67, 24.5], [57, 25.5], [56, 27], [50, 30], [48, 29.5], [51, 24], [56, 26], [59.5, 22.5], [55, 17], [44, 12.5], [42.5, 16], [38.5, 22], [35, 28], [34.2, 31.3], [35.5, 36], [28, 36.5], [26.5, 40], [23.5, 38], [22.5, 40.5], [19.5, 41.5], [18.5, 40], [16, 38], [15.6, 40], [13, 41.5], [12.5, 44], [16, 41.8], [18.5, 40.2], [19.5, 42.5], [13.6, 45.5], [12.3, 44.4], [10.5, 44], [8.5, 44.3], [3, 43.2], [3.2, 41.8], [0.5, 40.5], [-0.5, 38.5], [-2.2, 36.7], [-5.6, 36]] },
    { name: 'africa', pts: [[-17, 21], [-16.5, 12], [-12, 6.5], [-7.5, 4.5], [-2, 5], [4, 6.2], [9, 4], [9.5, -1], [12, -6], [13.5, -12], [11.8, -18], [15, -27], [18.3, -34.3], [22, -34], [27, -33.5], [32.5, -28], [35.5, -22], [40.5, -15], [40, -10], [39.5, -5], [43, 1], [51, 11.5], [44, 11], [39.5, 15.5], [35.6, 23.5], [33.5, 31], [29, 31], [25, 32], [20, 31], [15, 32], [11, 33.5], [10, 37], [3, 36.8], [-2, 35], [-6, 35.8], [-9.5, 32], [-13, 27.5]] },
    { name: 'britain', pts: [[-5.6, 50.1], [1.4, 51.2], [1.7, 52.7], [0.2, 53.5], [-1.4, 55], [-2, 56.3], [-1.8, 57.6], [-3.2, 58.6], [-5, 58.6], [-6.2, 57.5], [-5.6, 56], [-4.8, 54.8], [-3.2, 54.1], [-3, 53.3], [-4.5, 52.8], [-5.2, 51.7], [-3.5, 51.4]] },
    { name: 'ireland', pts: [[-10.2, 51.6], [-6.2, 52.1], [-6, 54], [-5.7, 55.2], [-7.6, 55.3], [-10, 54.2], [-9.8, 53]] },
    { name: 'iceland', pts: [[-24, 64.8], [-18, 63.4], [-13.5, 65.1], [-16, 66.4], [-22.5, 66.4]] },
    { name: 'japan', pts: [[129.8, 31.3], [131.5, 31.5], [132.2, 33.6], [135, 33.5], [136.5, 34.3], [139.8, 34.9], [140.9, 36.8], [141.1, 38.4], [142, 40], [141.4, 41.4], [140, 40.8], [139.7, 39.6], [139.2, 37.9], [136.9, 37.1], [136, 35.7], [133.2, 35.5], [131, 34.4], [129.7, 33.2]] },
    { name: 'hokkaido', pts: [[140, 41.5], [141.4, 42.5], [143.4, 42], [145.6, 43.3], [144.6, 44.2], [141.9, 45.5], [141.2, 43.3]] },
    { name: 'taiwan', pts: [[120.2, 22.6], [121, 22], [121.9, 24.6], [121.5, 25.3], [120.1, 23.6]] },
    { name: 'australia', pts: [[114, -22], [122, -18], [126, -14], [130, -12], [136.8, -12], [136, -15.5], [140.5, -17.5], [142, -11], [145.3, -15], [146.3, -19.2], [150, -22.5], [153.3, -26], [152.8, -31.5], [150.5, -35.5], [146.5, -38.8], [141, -38.3], [138, -35.6], [135.6, -35], [131, -31.5], [124, -33.8], [117.5, -35], [115, -33.5], [113.5, -26]] },
    { name: 'new-zealand', pts: [[172.7, -34.5], [175, -37], [178.3, -38], [176, -41.3], [174.6, -41.3], [173, -43.8], [170.6, -46], [166.6, -46], [168, -44], [171.3, -41.6], [173.8, -39.2]] },
    { name: 'borneo', pts: [[109, 1.5], [113.5, 3.5], [116.5, 7], [119.2, 5.2], [118, 1], [116.5, -2.5], [114.5, -3.8], [110.5, -3]] },
    { name: 'sumatra', pts: [[95.3, 5.6], [98.5, 3.8], [103.8, -1], [106, -5.8], [104.5, -5.9], [101, -3], [97.5, 1.2]] },
    { name: 'java', pts: [[105.2, -6.8], [108.5, -6.4], [112.5, -6.8], [114.5, -7.8], [110.5, -8.2], [106.4, -7.4]] },
    { name: 'sulawesi-ng', pts: [[131, -1], [138, -1.6], [141, -2.6], [147.6, -6.1], [150, -10.6], [146, -8.2], [141, -9.1], [137.7, -5], [133, -4]] },
    { name: 'philippines', pts: [[120, 18.5], [122.2, 18.4], [122.1, 16], [124, 12.5], [126.3, 7], [125.4, 6], [123.7, 7.8], [122, 7], [121.8, 11.8], [120.6, 14.4]] },
    { name: 'madagascar', pts: [[43.3, -22], [45, -25.3], [47.2, -24.9], [49.5, -17], [50.3, -15.4], [49.3, -12], [47.2, -14.4], [44.2, -17]] },
    { name: 'sri-lanka', pts: [[79.8, 8.2], [80.3, 9.8], [81.8, 7.5], [81.2, 6.2], [80.1, 6.1]] },
    { name: 'sakhalin', pts: [[142, 46], [143.6, 46.7], [143.3, 49.5], [142.7, 54.3], [142, 51.5]] },
    { name: 'novaya', pts: [[52, 71.5], [55.5, 70.6], [57.5, 72.8], [62, 75.5], [68, 76.9], [60, 76], [54, 73.3]] },
    { name: 'svalbard', pts: [[11, 78.5], [17, 76.6], [22, 77.5], [27, 79.3], [20, 80.4], [12, 79.7]] },
    { name: 'cuba', pts: [[-85, 21.8], [-82, 23.1], [-77.5, 21.8], [-74.2, 20.2], [-77.7, 19.9], [-81.5, 21.6]] },
    { name: 'baffin', pts: [[-90, 72], [-80, 73.5], [-68, 70.5], [-62, 66.5], [-68, 62.6], [-74, 64.5], [-80, 66], [-86, 68]] },
    { name: 'arctic-ca', pts: [[-124, 72.5], [-112, 74.8], [-100, 76.5], [-90, 80.5], [-74, 82.5], [-66, 80.3], [-82, 76.5], [-98, 73], [-110, 72]] },
  ];
  const PLACES = { cn: [104, 34], ru: [45, 57], uk: [-2, 53], us: [-98, 39], it: [12.5, 42.6], es: [-3.7, 40.2], jp: [138.5, 36.4] };
  const DEF = { lonMin: -170, lonMax: 190, latMin: -58, latMax: 82, proj: 'equirect' };
  function project(lon, lat, W, H, o) {
    o = Object.assign({}, DEF, o);
    if (lon < o.lonMin) lon += 360;
    const x = (lon - o.lonMin) / (o.lonMax - o.lonMin) * W;
    let y;
    if (o.proj === 'sinlat') y = (1 - Math.sin(lat * Math.PI / 180)) / 2 * H;
    else y = (o.latMax - lat) / (o.latMax - o.latMin) * H;
    return [x, y];
  }
  /* closed Catmull-Rom → bezier path */
  function smoothPath(ctx, pts) {
    const n = pts.length;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n], k = 0.18;
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
    }
    ctx.closePath();
  }
  const STYLES = {
    paper: { ocean: ['#BFE7F7', '#94D3EE'], land: ['#C9E7A6', '#9ED07E'], coast: '#5E9A5A', shore: 'rgba(255,255,255,.75)', grid: 'rgba(40,90,140,.13)', wave: 'rgba(255,255,255,.55)' },
    globe: { ocean: ['#5CC6F2', '#2E8ED1'], land: ['#B8E28E', '#79BE62'], coast: '#3D7E4E', shore: 'rgba(255,255,255,.6)', grid: 'rgba(255,255,255,.22)', wave: 'rgba(255,255,255,.25)' },
  };
  function paint(ctx, W, H, opts = {}) {
    const o = Object.assign({}, DEF, opts), S = STYLES[o.style || 'paper'];
    const P = (lon, lat) => project(lon, lat, W, H, o);
    const og = ctx.createLinearGradient(0, 0, 0, H); og.addColorStop(0, S.ocean[0]); og.addColorStop(1, S.ocean[1]);
    if (!o.noOcean) { ctx.fillStyle = og; ctx.fillRect(0, 0, W, H); }
    /* graticule */
    ctx.save(); ctx.strokeStyle = S.grid; ctx.lineWidth = Math.max(1, W / 1400); ctx.setLineDash([W / 300, W / 220]);
    for (let lon = -180; lon <= 180; lon += 30) { const [x] = P(lon, 0); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let lat = -60; lat <= 80; lat += 20) { const [, y] = P(0, lat); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore();
    /* little wave marks */
    if (!o.noWaves) {
      ctx.save(); ctx.strokeStyle = S.wave; ctx.lineWidth = Math.max(1.5, W / 700); ctx.lineCap = 'round';
      let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 60; i++) {
        const x = r() * W, y = r() * H, w = W / 90;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - w / 3, x + w, y); ctx.quadraticCurveTo(x + w * 1.5, y + w / 3, x + w * 2, y); ctx.stroke();
      }
      ctx.restore();
    }
    const shapes = LAND.map(l => ({ hole: l.hole, pts: l.pts.map(([lo, la]) => P(lo, la)) }));
    const build = () => { ctx.beginPath(); shapes.forEach(s => smoothPath(ctx, s.pts)); };
    /* shore glow */
    ctx.save(); build(); ctx.lineJoin = 'round'; ctx.strokeStyle = S.shore; ctx.lineWidth = W / 110; ctx.stroke(); ctx.restore();
    const lg = ctx.createLinearGradient(0, 0, W * 0.3, H); lg.addColorStop(0, S.land[0]); lg.addColorStop(1, S.land[1]);
    ctx.save(); build(); ctx.fillStyle = lg; ctx.fill('evenodd');
    ctx.lineWidth = Math.max(1.5, W / 520); ctx.strokeStyle = S.coast; ctx.stroke();
    /* inner highlight: land texture dots */
    ctx.clip('evenodd');
    let s2 = 9; const r2 = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let i = 0; i < 500; i++) { ctx.beginPath(); ctx.arc(r2() * W, r2() * H, W / 600, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(60,110,60,.12)';
    for (let i = 0; i < 400; i++) { ctx.beginPath(); ctx.arc(r2() * W, r2() * H, W / 500, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  class Globe {
    constructor(canvas, o = {}) {
      this.canvas = canvas; this.o = Object.assign({ speed: 0.035, start: 0.62 }, o);
      this.ctx = canvas.getContext('2d');
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const size = canvas.clientWidth || 600;
      canvas.width = canvas.height = Math.round(size * dpr);
      const tw = 2048, th = 1024;
      const tex = document.createElement('canvas'); tex.width = tw * 2; tex.height = th;
      const tc = tex.getContext('2d');
      /* paint twice side by side so the texture wraps */
      [0, 1].forEach(k => { tc.save(); tc.translate(k * tw, 0); paint(tc, tw, th, { style: 'globe', proj: 'sinlat', lonMin: -180, lonMax: 180, latMin: -90, latMax: 90 }); tc.restore(); });
      this.tex = tex; this.tw = tw; this.th = th; this.rot = this.o.start;
    }
    render(t) {
      const { ctx, canvas, tex, tw, th } = this, W = canvas.width, r = W / 2 * 0.96, cx = W / 2, cy = W / 2;
      this.rot = (this.o.start + t * this.o.speed) % 1;
      ctx.clearRect(0, 0, W, W);
      /* atmosphere */
      const ag = ctx.createRadialGradient(cx, cy, r * 0.9, cx, cy, r * 1.04);
      ag.addColorStop(0, 'rgba(120,210,255,.0)'); ag.addColorStop(0.6, 'rgba(140,215,255,.45)'); ag.addColorStop(1, 'rgba(140,215,255,0)');
      ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(cx, cy, r * 1.04, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      const step = Math.max(1, Math.round(W / 360));
      for (let x = -r; x < r; x += step) {
        const xn = (x + step / 2) / r, a = Math.asin(Math.max(-1, Math.min(1, xn)));
        const u = ((this.rot + a / Math.PI * 0.5) % 1 + 1) % 1 * tw;
        const hh = Math.sqrt(Math.max(0, 1 - xn * xn)) * r;
        const sw = Math.max(1, step / r * tw / Math.PI * 0.5 / Math.max(0.12, Math.cos(a)));
        ctx.drawImage(tex, u, 0, sw, th, cx + x, cy - hh, step + 0.5, hh * 2);
      }
      /* lighting */
      const lg = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.05, cx, cy, r * 1.05);
      lg.addColorStop(0, 'rgba(255,255,255,.38)'); lg.addColorStop(0.35, 'rgba(255,255,255,.05)'); lg.addColorStop(0.75, 'rgba(10,30,80,.12)'); lg.addColorStop(1, 'rgba(10,20,60,.5)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, W);
      ctx.restore();
      ctx.lineWidth = W / 120; ctx.strokeStyle = '#1F2547'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      /* specular */
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.48, cy - r * 0.5, r * 0.14, r * 0.07, -0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.66, r * 0.03, 0, Math.PI * 2); ctx.fill();
    }
  }

  root.WorldMap = { LAND, PLACES, project, paint, smoothPath, Globe };
})(typeof window !== 'undefined' ? window : globalThis);
