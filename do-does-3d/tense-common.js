/* shared bits of the two Present Simple / Present Continuous decks: sounds, confetti, small DOM helpers */
import { LOW } from './quality.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#FFC531" stroke="#E0A010" stroke-width="1" stroke-linejoin="round"/></svg>';
export const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };

/* ---------------- sounds (WebAudio tones, no files) ---------------- */
const rndf = (p, q) => p + Math.random() * (q - p);
let AC = null, master = null;
function ac() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); master = AC.createGain(); master.gain.value = .14; master.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
export function tone(f, d, o = {}) { const c = ac(); if (!c) return; const t = c.currentTime + (o.at || 0);
  [1, 2.01].forEach((m, i) => { const os = c.createOscillator(), v = c.createGain(); os.type = o.type || (i ? 'sine' : 'triangle'); os.frequency.setValueAtTime(f * m, t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * m, t + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime((o.vol || .14) * (i ? .35 : 1), t + .01); v.gain.exponentialRampToValueAtTime(.0005, t + d); os.connect(v); v.connect(master); os.start(t); os.stop(t + d + .05); }); }
export const SFX = {
  tap: () => tone(740, .09, { vol: .1 }), pick: () => tone(420, .14, { to: 780, vol: .12 }), drop: () => tone(880, .16, { to: 440, vol: .12 }),
  right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, { at: i * .08, vol: .13 })),
  wrong: () => { tone(220, .22, { type: 'triangle', vol: .08 }); tone(175, .28, { type: 'triangle', vol: .08, at: .12 }); },
  marker: () => { for (let i = 0; i < 6; i++) tone(rndf(2200, 3600), .05, { at: i * .07, vol: .02, type: 'square', to: rndf(1500, 2500) }); },
  pop: () => tone(500, .12, { to: 1200, vol: .1 }), whoosh: () => tone(300, .5, { to: 1400, vol: .06 }),
  ding: () => { tone(1568, 1.0, { vol: .1 }); tone(1568, 1.0, { at: .25, vol: .08 }); },
  bell: () => { tone(988, .6, { vol: .12 }); tone(784, .9, { at: .45, vol: .12 }); },
  knock: () => [0, .18, .36].forEach(t => tone(140, .12, { at: t, type: 'square', vol: .12, to: 90 })),
  ching: () => { [1568, 2093, 2637].forEach((f, i) => tone(f, .5, { at: i * .05, vol: .08 })); },
  bonk: () => { tone(220, .2, { to: 110, vol: .2 }); },
  sigh: () => tone(400, .9, { to: 180, vol: .06, type: 'triangle' }),
  win: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, { at: i * .1, vol: .12 }))
};
document.addEventListener('pointerdown', () => ac(), { once: true, capture: true });
window.__tone = tone;
window.__sfx = n => SFX[n] && SFX[n]();

export const boom = o => { if (!window.confetti) return; if (LOW && o.particleCount) o.particleCount = Math.round(o.particleCount * .5); window.confetti(Object.assign({ zIndex: 30, disableForReducedMotion: true }, o)); };
export const boomAt = el => { const r = el.getBoundingClientRect(); boom({ particleCount: 40, spread: 60, startVelocity: 25, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }); };
export function toast(sec, html) { const t = $('.toast', sec); if (!t) return; $('span', t).innerHTML = html; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3600); }
export function glowNext() { const n = $('.reveal .controls .navigate-right'); n && n.classList.add('glow'); }
export function hideLoader(world) { setTimeout(() => { const l = $('#loader'); if (!l) return; l.style.opacity = 0; setTimeout(() => l.remove(), 700); }, world ? 600 : 0); }
