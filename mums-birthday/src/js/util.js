export const $ = (s, r = document) => r.querySelector(s);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function el(tag, cls, parent, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// Everything a page starts (timers, animations) belongs to a scope; leaving the page ends the scope.
export class Scope {
  constructor() { this.dead = false; this.ids = new Set(); this.anims = new Set(); this.ends = []; }
  after(ms, fn) {
    const id = setTimeout(() => { this.ids.delete(id); if (!this.dead) fn(); }, ms);
    this.ids.add(id);
    return id;
  }
  anim(node, frames, opt) {
    if (RM) opt = { ...opt, duration: Math.min(opt.duration, 160), delay: 0 };
    const a = node.animate(frames, opt);
    this.anims.add(a);
    const done = () => this.anims.delete(a);
    a.onfinish = done; a.oncancel = done;
    return a;
  }
  onEnd(fn) { this.ends.push(fn); }
  end() {
    if (this.dead) return;
    this.dead = true;
    this.ids.forEach(clearTimeout); this.ids.clear();
    this.anims.forEach((a) => { a.onfinish = a.oncancel = null; a.cancel(); }); this.anims.clear();
    this.ends.forEach((f) => f()); this.ends.length = 0;
  }
}

// one or two balanced lines
const mctx = document.createElement('canvas').getContext('2d');
export function textWidth(text, font) { mctx.font = font; return mctx.measureText(text).width; }
export function breakLines(text, font, max) {
  if (textWidth(text, font) <= max) return [text];
  const words = text.split(' ');
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    if (/^[—–-]$/.test(words[i])) continue; // a dash never begins a line
    const wa = textWidth(a, font), wb = textWidth(b, font), m = Math.max(wa, wb) + (/,$/.test(a) ? -60 : 0);
    if (!best || m < best.m) best = { m, lines: [a, b], over: Math.max(wa, wb) > max };
  }
  if (!best || best.over) { // more than two lines: fill greedily
    const out = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && textWidth(t, font) > max) { out.push(cur); cur = w; } else cur = t; }
    out.push(cur); return out;
  }
  return best.lines;
}
