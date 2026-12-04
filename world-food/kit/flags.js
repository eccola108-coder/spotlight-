/*!
 * FlagKit v1.0 — 2D flags that wave like cloth. No images, no 3D.
 *
 *   FlagKit.FLAGS                 { code: { name, say } }  codes: cn ru uk us it es jp
 *   FlagKit.svg(code, w?)         standalone <svg> string (viewBox 0 0 300 200)
 *   FlagKit.inner(code, idp)      inner markup in 300×200 units (idp = unique id prefix)
 *   new FlagKit.Waving(canvas, code, { amp, speed, waves, pole, shade })
 *                                 canvas cloth: column slices + slope shading + travelling sheen.
 *                                 .render(t) is called by FlagKit's own ticker while the canvas is visible.
 *                                 .gust(power) makes it flap harder for a moment.
 *   FlagKit.svgWaver(id, code, { w, h, slices })  → { markup, update(t, power) }  for flags inside SVG rigs.
 *   FlagKit.stamp(code, text, color)  → rough-ink passport stamp <svg> (viewBox 0 0 200 200)
 *
 * Art & code made for the spotlight- project. Free to reuse.
 */
(function (root) {
  'use strict';
  const FLAGS = {
    cn: { name: 'China', say: 'china' },
    ru: { name: 'Russia', say: 'russia' },
    uk: { name: 'the UK', say: 'uk' },
    us: { name: 'the USA', say: 'usa' },
    it: { name: 'Italy', say: 'italy' },
    es: { name: 'Spain', say: 'spain' },
    jp: { name: 'Japan', say: 'japan' },
  };
  const f1 = v => (Math.round(v * 100) / 100).toString();
  function star(cx, cy, r, rot = -90, inner = 0.382) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = (rot + i * 36) * Math.PI / 180, rr = i % 2 ? r * inner : r;
      d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rr) + ' ' + f1(cy + Math.sin(a) * rr);
    }
    return d + 'Z';
  }
  function inner(code, idp = 'fk') {
    switch (code) {
      case 'cn': {
        const big = star(50, 50, 30);
        const small = [[100, 20], [120, 40], [120, 70], [100, 90]].map(([x, y]) => {
          const rot = Math.atan2(50 - y, 50 - x) * 180 / Math.PI; return star(x, y, 10, rot);
        }).join('');
        return `<rect width="300" height="200" fill="#DE2910"/><path d="${big}${small}" fill="#FFDE00"/>`;
      }
      case 'ru':
        return `<rect width="300" height="200" fill="#fff"/><rect y="66.7" width="300" height="66.7" fill="#0039A6"/><rect y="133.3" width="300" height="66.7" fill="#D52B1E"/>`;
      case 'uk':
        return `<defs><clipPath id="${idp}-ukt"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath></defs>
          <g transform="scale(5 6.6667)"><rect width="60" height="30" fill="#012169"/>
          <path d="M0 0L60 30M60 0L0 30" stroke="#fff" stroke-width="6"/>
          <path d="M0 0L60 30M60 0L0 30" clip-path="url(#${idp}-ukt)" stroke="#C8102E" stroke-width="4"/>
          <path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/>
          <path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></g>`;
      case 'us': {
        let s = '<rect width="300" height="200" fill="#fff"/>';
        const sh = 200 / 13;
        for (let i = 0; i < 13; i += 2) s += `<rect y="${f1(i * sh)}" width="300" height="${f1(sh)}" fill="#B22234"/>`;
        const cw = 128, chh = sh * 7;
        s += `<rect width="${cw}" height="${f1(chh)}" fill="#3C3B6E"/>`;
        let st = '';
        for (let r = 0; r < 9; r++) {
          const n = r % 2 ? 5 : 6;
          for (let c = 0; c < n; c++) {
            const x = (r % 2 ? 2 : 1) * cw / 12 + c * cw / 6, y = (r + 1) * chh / 10;
            st += star(x, y, 4.6);
          }
        }
        return s + `<path d="${st}" fill="#fff"/>`;
      }
      case 'it':
        return `<rect width="100" height="200" fill="#009246"/><rect x="100" width="100" height="200" fill="#fff"/><rect x="200" width="100" height="200" fill="#CE2B37"/>`;
      case 'es':
        return `<rect width="300" height="200" fill="#AA151B"/><rect y="50" width="300" height="100" fill="#F1BF00"/>`;
      case 'jp':
        return `<rect width="300" height="200" fill="#fff"/><circle cx="150" cy="100" r="60" fill="#BC002D"/>`;
    }
    return '<rect width="300" height="200" fill="#ccc"/>';
  }
  function svg(code, w) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"${w ? ` width="${w}" height="${Math.round(w / 1.5)}"` : ''}>${inner(code, 'fx' + code)}</svg>`;
  }

  /* ── canvas cloth ── */
  const wavers = new Set();
  let raf = 0, t0 = 0;
  function tick(now) {
    const t = (now - t0) / 1000;
    wavers.forEach(w => { if (w.canvas.isConnected && w.visible()) w.render(t); });
    raf = requestAnimationFrame(tick);
  }
  const imgCache = {};
  function flagImage(code, cb) {
    if (imgCache[code]) { if (imgCache[code].complete) cb(imgCache[code]); else imgCache[code].addEventListener('load', () => cb(imgCache[code])); return; }
    const im = new Image();
    im.onload = () => cb(im);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(code, 900));
    imgCache[code] = im;
  }
  class Waving {
    constructor(canvas, code, o = {}) {
      this.canvas = canvas; this.code = code; this.o = Object.assign({ amp: 0.07, speed: 3.2, waves: 1.35, shade: 0.55, pole: true, seed: Math.random() * 10 }, o);
      this.ctx = canvas.getContext('2d');
      this.power = 1; this.gustT = -1;
      this._fit();
      flagImage(code, im => { this.img = im; this._prep(); });
      wavers.add(this);
      if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(tick); }
    }
    visible() {
      if (this.o.always) return true;
      const s = this.canvas.closest('.slide');
      return !s || s.classList.contains('is-active') || s.classList.contains('is-leaving');
    }
    _fit() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = this.canvas.getBoundingClientRect();
      const w = this.canvas.width = Math.max(60, Math.round((this.canvas.clientWidth || r.width || 300) * dpr));
      const h = this.canvas.height = Math.round(w / (this.o.ratio || 1.5) * (this.o.pole ? 1.25 : 1.2));
      this.W = w; this.H = h;
    }
    _prep() {
      /* flat art at canvas resolution, rounded fly corner */
      const fw = this.fw = Math.round(this.W * (this.o.pole ? 0.86 : 0.9)), fh = this.fh = Math.round(fw / 1.5);
      const c = document.createElement('canvas'); c.width = fw; c.height = fh;
      const x = c.getContext('2d');
      x.drawImage(this.img, 0, 0, fw, fh);
      /* fabric weave texture */
      x.globalAlpha = 0.03; x.fillStyle = '#000';
      for (let i = 0; i < fh; i += 4) x.fillRect(0, i, fw, 1);
      x.globalAlpha = 1;
      this.flat = c;
    }
    gust(p = 2.2) { this.power = p; this.gustT = 0; }
    render(t) {
      if (!this.flat) return;
      const { ctx, W, H, fw, fh, o } = this;
      if (this.gustT >= 0) { this.gustT += 1 / 60; this.power = 1 + (o.gustPow || 1.2) * Math.max(0, 1 - this.gustT / 1.6); if (this.gustT > 1.6) this.gustT = -1; }
      ctx.clearRect(0, 0, W, H);
      const px = o.pole ? Math.round(W * 0.075) : Math.round(W * 0.04), py = Math.round(H * 0.09);
      const amp = fh * o.amp * this.power, k = Math.PI * 2 * o.waves, sp = o.speed * (0.8 + this.power * 0.2), seed = o.seed;
      const step = Math.max(2, Math.round(W / 160));
      const off = xn => {
        const a = xn * (0.35 + 0.65 * xn);
        return amp * a * (Math.sin(k * xn - t * sp + seed) + 0.32 * Math.sin(k * 2.1 * xn - t * sp * 1.7 + seed * 2));
      };
      /* soft drop shadow pass */
      ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#1b1538';
      for (let x = 0; x < fw; x += step) { const xn = x / fw, dy = off(xn); ctx.fillRect(px + x + 6, py + dy + 10 + xn * 6, step + 0.6, fh); }
      ctx.restore();
      for (let x = 0; x < fw; x += step) {
        const xn = x / fw, dy = off(xn), slope = (off(Math.min(1, xn + 0.01)) - dy) / (fw * 0.01);
        const sq = 1 - Math.abs(slope) * 0.05;
        ctx.drawImage(this.flat, x, 0, step, fh, px + x, py + dy + (1 - sq) * fh / 2, step + 0.6, fh * sq);
        const sh = Math.max(-1, Math.min(1, slope * 3.2)) * o.shade;
        ctx.fillStyle = sh > 0 ? `rgba(20,10,40,${(sh * 0.55).toFixed(3)})` : `rgba(255,255,255,${(-sh * 0.42).toFixed(3)})`;
        ctx.fillRect(px + x, py + dy + (1 - sq) * fh / 2, step + 0.6, fh * sq);
      }
      if (o.pole) {
        const pw = Math.max(6, W * 0.028);
        const g = ctx.createLinearGradient(px - pw, 0, px, 0);
        g.addColorStop(0, '#8a5a2b'); g.addColorStop(0.45, '#e0a96b'); g.addColorStop(1, '#7a4c22');
        ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(px - pw, py - pw * 1.2, pw, H - py + pw, pw / 2) : ctx.rect(px - pw, py - pw, pw, H - py); ctx.fill();
        ctx.fillStyle = '#FFC64A'; ctx.beginPath(); ctx.arc(px - pw / 2, py - pw * 1.4, pw * 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(px - pw * 0.75, py - pw * 1.7, pw * 0.3, 0, Math.PI * 2); ctx.fill();
      }
    }
    destroy() { wavers.delete(this); }
  }

  /* ── SVG slice waver (for small flags inside rigs) ── */
  function svgWaver(id, code, o = {}) {
    const w = o.w || 84, h = o.h || w / 1.5, n = o.slices || 14, sw = w / n;
    let defs = `<g id="${id}-art" transform="scale(${f1(w / 300)} ${f1(h / 200)})">${inner(code, id)}</g>`;
    let body = '';
    for (let i = 0; i < n; i++) {
      defs += `<clipPath id="${id}-c${i}"><rect x="${f1(i * sw - 0.4)}" y="-2" width="${f1(sw + 0.8)}" height="${f1(h + 4)}"/></clipPath>`;
      body += `<g data-fs="${i}" clip-path="url(#${id}-c${i})"><use href="#${id}-art"/><rect data-fsh="${i}" x="${f1(i * sw - 0.4)}" y="0" width="${f1(sw + 0.8)}" height="${f1(h)}" fill="#000" opacity="0"/></g>`;
    }
    const markup = `<defs>${defs}</defs><g data-flag="${id}">${body}<path d="M0 0V${f1(h)}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/></g>`;
    let nodes = null, shades = null;
    function update(root, t, power = 1) {
      if (!nodes) { nodes = [...root.querySelectorAll(`[data-flag="${id}"] [data-fs]`)]; shades = [...root.querySelectorAll(`[data-flag="${id}"] [data-fsh]`)]; }
      const amp = h * 0.07 * power;
      for (let i = 0; i < n; i++) {
        const xn = (i + 0.5) / n, dy = amp * xn * Math.sin(Math.PI * 2.4 * xn - t * 3.6), dy2 = amp * (xn + 0.05) * Math.sin(Math.PI * 2.4 * (xn + 0.05) - t * 3.6);
        nodes[i].setAttribute('transform', `translate(0 ${f1(dy)})`);
        const sl = (dy2 - dy) / (w * 0.05);
        shades[i].setAttribute('fill', sl > 0 ? '#1a1030' : '#fff');
        shades[i].setAttribute('opacity', Math.min(0.35, Math.abs(sl) * 0.9).toFixed(3));
      }
    }
    return { markup, update };
  }

  /* passport stamp: rough ink double ring, "COUNTRY ★ TEXT ★" around, the flag in the middle */
  let sid = 0;
  function stamp(code, food, color = '#1F3A93') {
    const id = 'st' + (++sid), nm = FLAGS[code].name.replace(/^the /, '').toUpperCase();
    const txt = `${nm} ★ ${food.toUpperCase()} ★ ${nm} ★ `;
    return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs>
      <filter id="${id}r" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${sid}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/><feComponentTransfer><feFuncA type="discrete" tableValues="0 1 1 1 .85 1"/></feComponentTransfer></filter>
      <path id="${id}p" d="M100 100m-68 0a68 68 0 1 1 136 0a68 68 0 1 1-136 0"/>
      <clipPath id="${id}c"><circle cx="100" cy="100" r="44"/></clipPath></defs>
      <g filter="url(#${id}r)">
        <circle cx="100" cy="100" r="92" fill="rgba(255,255,255,.55)" stroke="${color}" stroke-width="8"/>
        <circle cx="100" cy="100" r="80" fill="none" stroke="${color}" stroke-width="3"/>
        <text font-family="Fredoka, sans-serif" font-weight="700" font-size="17" letter-spacing="2.4" fill="${color}"><textPath href="#${id}p" textLength="420">${txt}</textPath></text>
        <circle cx="100" cy="100" r="50" fill="none" stroke="${color}" stroke-width="3"/>
        <g clip-path="url(#${id}c)"><g transform="translate(34 56) scale(.44)">${inner(code, id)}</g></g>
        <circle cx="100" cy="100" r="44" fill="none" stroke="${color}" stroke-width="4"/>
      </g></svg>`;
  }


  root.FlagKit = { FLAGS, svg, inner, star, Waving, svgWaver, stamp };
})(typeof window !== 'undefined' ? window : globalThis);
