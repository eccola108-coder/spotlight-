/* ============ props: everything that stands in the party worlds. Origin = middle of the base ============ */
const note = (x, y, s, col, rot = 0, two = 0) => at(x, y, () => {
  if (two) { ell(-22, 0, 15, 11, col, -.4); ell(24, -8, 15, 11, col, -.4); poly([-10, -2, -10, -66, 38, -78, 38, -10, 30, -10, 30, -56, -2, -48, -2, -2], col); }
  else { ell(0, 0, 16, 12, col, -.4); rr(10, -70, 8, 72, 4, col); fillP('M14 -70 C18 -48 44 -48 36 -18 C36 -34 22 -38 14 -40Z', col); }
}, rot, s);

/* -------- music -------- */
function speaker(x, y, w, h, p) {   // p = bass kick 0..1
  at(x, y, () => {
    rr(-w / 2 + 8, -h + 10, w, h, 18, alpha(C.ink, .22)); rr(-w / 2, -h, w, h, 18, '#4B4569'); rr(-w / 2 + 10, -h + 10, w - 20, h - 20, 12, '#5B5480');
    const cone = (cy, r, q) => { circ(0, cy, r + 9, '#3C3659'); circ(0, cy, r * (1 + p * .05), C.mus); circ(0, cy, r * (.8 + p * .06), '#F0CD86'); circ(0, cy, r * (.36 + p * .1), C.corD); ringS(0, cy, r * (.58 + p * .06), 3, C.musD); };
    cone(-h + 62, 27); cone(-h + 152, 41); cone(-h + 262, 50);
    for (const sx of [-1, 1]) for (const sy of [-h + 24, -24]) circ(sx * (w / 2 - 22), sy, 4.5, C.musL);
  });
}
function sideboard(x, y, w) {
  at(x, y, () => {
    for (const s of [-1, 1]) poly([s * (w / 2 - 58), -10, s * (w / 2 - 34), -10, s * (w / 2 - 18), 60, s * (w / 2 - 30), 60], '#7A5530');
    rr(-w / 2 + 8, -122, w, 124, 14, alpha(C.ink, .2)); rr(-w / 2, -130, w, 128, 14, '#A8763F'); rr(-w / 2, -130, w, 20, 10, '#C08F50');
    for (let i = 0; i < 3; i++) { const q = (w - 40) / 3; rr(-w / 2 + 14 + i * (q + 6), -98, q, 82, 8, '#935F30'); if (i !== 1) circ(-w / 2 + 14 + i * (q + 6) + (i ? 16 : q - 16), -57, 7, C.musL); else for (let j = 0; j < 7; j++) line(-w / 2 + 34 + q + j * (q - 22) / 6, -86, -w / 2 + 34 + q + j * (q - 22) / 6, -28, '#7A4D26', 5); }
  });
}

/* -------- food -------- */
function cake(x, y, a, m, t) {      // three tiers, each one bounces a little later
  const hop = i => a * (m > 0 ? -abs(sin(t * 6 - i * .7)) * 13 * m : 0), slump = m < 0 ? a * -m : 0;
  at(x, y, () => {
    ell(0, 0, 146, 13, '#C9D9D6'); ell(0, -5, 146, 12, '#F6FAF6');
    const tier = (i, yy, w, h, body, dark, ice) => at(sin(t * 6 - i) * 3 * a * Math.max(0, m) + slump * i * 13, yy + hop(i) + slump * i * 15, () => {
      rr(-w / 2, -h, w, h, 12, body); c.save(); rrPath(-w / 2, -h, w, h, 12); c.clip(); rect(w * .24, -h, w * .3, h, dark);
      c.restore();
      c.beginPath(); c.moveTo(-w / 2 - 5, -h + 5); c.quadraticCurveTo(-w / 2 - 5, -h - 9, -w / 2 + 14, -h - 9); c.lineTo(w / 2 - 14, -h - 9); c.quadraticCurveTo(w / 2 + 5, -h - 9, w / 2 + 5, -h + 5);
      const n = Math.round(w / 26); for (let j = n; j > 0; j--) { const x1 = -w / 2 - 5 + (w + 10) * j / n, x0 = -w / 2 - 5 + (w + 10) * (j - 1) / n, d = 10 + hash(j + i * 9) * 17 + slump * (10 + hash(j) * 26); c.bezierCurveTo(x1, -h + 5 + d, x0 + 2, -h + 5 + d, x0, -h + 5); }
      c.closePath(); c.fillStyle = ice; c.fill();
    }, slump * i * .05);
    tier(0, -8, 226, 74, '#E08C76', '#CB725C', C.paper); for (let i = 0; i < 6; i++) circ(-86 + i * 34, -26 + hop(0), 6.5, i % 2 ? C.mus : C.paper);
    tier(1, -86, 158, 62, '#F5E3C2', '#E6CD9F', C.cor); for (let i = 0; i < 4; i++) star5(-50 + i * 33 + slump * 13, -106 + hop(1) + slump * 15, 7, i % 2 ? C.teal : C.plum);
    tier(2, -152, 94, 50, '#8CBDB4', '#6FA59C', C.paper);
    for (let i = -1; i < 2; i++) { const X = i * 27 + slump * 26, Y = -212 + hop(2) + slump * 30; rr(X - 5, Y - 30, 10, 34, 4, i ? C.mus : C.cor); if (m >= 0) flame(X, Y - 32, .75 + a * .4, t + i); else fade(a, () => { for (let q = 0; q < 3; q++) circ(X + sin(t * 2 + q + i) * 7, Y - 42 - ((t * 34 + q * 20) % 60), 5 + q * 2, alpha('#6B6584', .3)); }); }
  });
}
const flame = (x, y, s, t) => at(x, y, () => { const q = sin(t * 13) * 2.4; c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(-13, -6, -6 + q, -18, q * 1.4, -32); c.bezierCurveTo(8 + q, -18, 13, -6, 0, 2); c.fillStyle = '#F3B54A'; c.fill(); c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-6, -4, -3, -11, q * .6, -18); c.bezierCurveTo(4, -11, 6, -4, 0, 1); c.fillStyle = '#FFF1C4'; c.fill(); }, 0, s);
function jelly(x, y, a, m, t) {
  const w = a * (m >= 0 ? sin(t * 9) * (.07 + .1 * m) : 0), melt = m < 0 ? a * -m : 0;
  at(x, y, () => {
    ell(0, 0, 84, 9, '#C9D9D6'); ell(0, -4, 84, 9, '#F6FAF6');
    c.save(); c.translate(0, -6); c.transform(1 + melt * .32, 0, w * 1.4, 1 - melt * .46 + w * .3, 0, 0);
    c.beginPath(); c.moveTo(-62, 0); c.bezierCurveTo(-60, -40, -48, -84, -26, -92); c.quadraticCurveTo(0, -100, 26, -92); c.bezierCurveTo(48, -84, 60, -40, 62, 0); c.quadraticCurveTo(0, 12, -62, 0); c.closePath(); c.fillStyle = '#A06C9C'; c.fill();
    c.save(); c.clip(); for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(i * 24 - 7, 6); c.quadraticCurveTo(i * 20 - 5, -56, i * 11 - 3, -100); c.strokeStyle = i % 2 ? '#B581B0' : '#8D5A8A'; c.lineWidth = 9; c.stroke(); } c.restore();
    ell(-30, -58, 6, 19, alpha('#FFFFFF', .5), .3); circ(0, -99, 11, C.cor); curve([2, -108, 6, -122, 16, -124], C.sageD, 4);
    c.restore();
  });
}
function popcorn(x, y, a, m, t) {
  at(x, y, () => {
    const pf = (px, py, r, i) => { circ(px, py, r, i % 3 ? '#FFF6DD' : '#F9E3A9'); circ(px + r * .6, py - r * .4, r * .62, '#FFF9EA'); circ(px - r * .55, py - r * .35, r * .6, i % 2 ? '#F9E3A9' : '#FFF6DD'); };
    for (let i = 0; i < 9; i++) pf(-36 + (i % 5) * 18 + (i > 4 ? 9 : 0), -112 - (i > 4 ? 15 : 0) - a * Math.max(0, m) * abs(sin(t * 8 + i)) * 9, 13, i);
    c.beginPath(); c.moveTo(-46, -110); c.lineTo(46, -110); c.lineTo(35, 0); c.lineTo(-35, 0); c.closePath(); c.save(); c.clip(); rect(-60, -120, 120, 130, C.paper); for (let i = -2; i < 3; i++) poly([i * 26 - 7, -112, i * 26 + 8, -112, i * 20 + 6, 2, i * 20 - 6, 2], C.cor); rect(20, -120, 40, 130, alpha(C.ink, .1)); c.restore();
    c.beginPath(); c.moveTo(-48, -112); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-40 + i * 16, -98, -32 + i * 16, -112); c.closePath(); c.fillStyle = '#F6FAF6'; c.fill();
    // flying ones
    if (a > .05 && m > -.2) for (let i = 0; i < (m > .3 ? 12 : 1); i++) { const u = (t * (.7 + hash(i) * .5) + hash(i * 3)) % 1, vx = (hash(i * 7) - .5) * 330; fade(a * (u < .85 ? 1 : (1 - u) / .15), () => at(vx * u, -128 - 430 * u + 480 * u * u, () => pf(0, 0, 11, i), u * 6)); }
  });
}
function jar(x, y, a, m, t) {
  at(x, y, () => {
    line(14, -40, 44, -178, C.cor, 9); line(17, -54, 40, -160, C.paper, 3);
    rr(-44, -124, 88, 124, 18, alpha('#E9F3EF', .75)); c.save(); rrPath(-37, -96, 74, 90, 12); c.clip(); rect(-40, -100, 80, 100, m < 0 ? mix('#F6D877', '#9BA568', a * -m) : '#F6D877'); rect(16, -100, 26, 100, alpha('#D9A93C', .4)); for (let i = 0; i < 6; i++) circ(-24 + i * 10, -((t * (a > .05 ? 40 : 0) + i * 23) % 92), 3.6, alpha('#FFFFFF', .75)); circ(-12, -42, 17, '#FBEBAE'); for (let i = 0; i < 6; i++) line(-12, -42, -12 + cos(i * PI / 3) * 14, -42 + sin(i * PI / 3) * 14, '#EBC44F', 2.6); c.restore();
    rr(-48, -130, 96, 16, 8, '#CFE0DB'); ell(-26, -70, 5, 24, alpha('#FFFFFF', .7));
    at(-40, -128, () => { circ(0, 0, 24, '#EBC44F'); circ(0, 0, 19, '#FFF3C6'); for (let i = 0; i < 6; i++) line(0, 0, cos(i * PI / 3) * 16, sin(i * PI / 3) * 16, '#EBC44F', 3); }, .3);
  });
}
function burger(x, y, a, m, t) {
  const b = a * Math.max(0, m) * abs(sin(t * 7)) * 15;
  at(x, y, () => {
    ell(0, 0, 76, 9, '#C9D9D6'); ell(0, -4, 76, 9, '#F6FAF6');
    rr(-58, -30, 116, 25, 11, '#D99B52'); rr(-62, -47 - b * .3, 124, 20, 10, '#7D4B36');
    poly([-60, -47 - b * .5, 60, -47 - b * .5, 40, -31 - b * .3, 20, -44 - b * .5, 4, -28 - b * .3, -14, -44 - b * .5], C.mus);
    c.beginPath(); c.moveTo(-66, -50 - b * .7); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-55 + i * 22, (i % 2 ? -58 : -38) - b * .7, -44 + i * 22, -50 - b * .7); c.lineTo(62, -60 - b * .7); c.lineTo(-62, -60 - b * .7); c.closePath(); c.fillStyle = m < 0 ? mix('#8DB36B', '#8A8A52', a) : '#8DB36B'; c.fill();
    c.beginPath(); c.moveTo(-60, -58 - b); c.bezierCurveTo(-58, -112 - b, 58, -112 - b, 60, -58 - b); c.closePath(); c.fillStyle = '#DFA45C'; c.fill();
    c.save(); c.clip(); ell(44, -66 - b, 34, 44, alpha('#B5783A', .4)); c.restore();
    for (const [sx, sy] of [[-30, -78], [-10, -90], [14, -88], [32, -74], [0, -72]]) ell(sx, sy - b, 5, 3, '#FCEFCF', sx * .02);
  });
}
const fork = (x, y, h, col, d, rot) => at(x, y, () => { rr(-8, 0, 16, h * .62, 8, col); rr(0, 4, 8, h * .6, 4, d); fillP('M-30 -96 L-30 -44 C-30 -8 -12 2 0 4 C12 2 30 -8 30 -44 L30 -96 C30 -104 20 -104 20 -96 L19 -52 L11 -52 L10 -96 C10 -104 0 -104 0 -96 C0 -104 -10 -104 -10 -96 L-11 -52 L-19 -52 L-20 -96 C-20 -104 -30 -104 -30 -96Z', col); }, rot);
const knife = (x, y, h, col, d, rot) => at(x, y, () => { rr(-9, 0, 18, h * .62, 9, col); rr(0, 4, 9, h * .6, 4, d); fillP('M-10 4 L-10 -132 C18 -118 28 -70 24 4Z', col); fillP('M12 4 L10 -106 C24 -80 26 -40 24 4Z', d); }, rot);

/* -------- costumes on hangers: origin = the hook -------- */
function hanger(sw, fn) { c.save(); c.rotate(sw); curve([0, 0, 10, -14, 0, -18], '#E8D9BC', 4); line(0, 0, 0, 14, '#E8D9BC', 4.5); c.save(); c.translate(0, 14); line(-46, 22, 0, 0, '#C9A768', 7); line(46, 22, 0, 0, '#C9A768', 7); fn(); c.restore(); c.restore(); }
const COSTUME = {
  hero() { fillP('M-50 24 C-80 110 -84 190 -70 234 L74 234 C86 190 80 110 50 24Z', C.cor); fillP('M36 24 C70 110 76 190 74 234 L40 234Z', C.corD); fillP('M-46 18 C-20 34 20 34 46 18 L66 78 L40 88 L42 176 L10 180 L0 150 L-10 180 L-42 176 L-40 88 L-66 78Z', '#4F8F96'); fillP('M20 30 L46 18 L66 78 L40 88 L42 176 L20 179Z', alpha(C.ink, .14)); star5(0, 80, 24, C.mus); rr(-42, 128, 84, 13, 5, C.mus); },
  bones() { fillP('M-46 18 C-20 34 20 34 46 18 L70 100 L46 108 L44 226 L8 230 L0 160 L-8 230 L-44 226 L-46 108 L-70 100Z', '#39345A'); rr(-5, 44, 10, 78, 5, C.paper); for (let i = 0; i < 4; i++) { const w = 26 - i * 3; curve([-w, 56 + i * 16, 0, 48 + i * 16, w, 56 + i * 16], C.paper, 6.5); } fillP('M-22 124 C-8 116 8 116 22 124 C16 138 6 134 0 144 C-6 134 -16 138 -22 124Z', C.paper); for (const s of [-1, 1]) { line(s * 24, 152, s * 26, 206, C.paper, 7); line(s * 54, 46, s * 60, 88, C.paper, 6); } },
  wizard() { fillP('M-44 18 C-20 30 20 30 44 18 L82 128 L56 138 L50 110 L72 236 C30 246 -30 246 -72 236 L-50 110 L-56 138 L-82 128Z', '#5F83B8'); fillP('M14 26 L44 18 L82 128 L56 138 L50 110 L72 236 C54 242 40 243 26 243Z', '#4B6B9E'); star5(-26, 92, 11, C.musL); star5(20, 134, 14, C.musL); star5(-20, 184, 15, C.musL); circ(34, 196, 6, C.musL); circ(-2, 66, 5, C.musL); circ(40, 82, 4, C.musL); fillP('M-22 20 L0 62 L22 20 C8 28 -8 28 -22 20Z', C.musL); },
  pirate() { fillP('M-46 18 C-20 30 20 30 46 18 L78 118 L52 126 L46 100 L62 226 L14 230 L0 180 L-14 230 L-62 226 L-46 100 L-52 126 L-78 118Z', '#A34E50'); fillP('M-18 22 L0 24 L18 22 L16 228 L0 180 L-16 228Z', C.paper); for (let i = 0; i < 4; i++) line(-14, 54 + i * 19, 14, 54 + i * 19, '#5F83B8', 5); rr(-52, 122, 104, 17, 5, '#39345A'); rr(-15, 118, 30, 25, 5, C.mus); rr(-7, 125, 14, 11, 3, '#39345A'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) circ(s * 28, 50 + i * 24, 5, C.mus); fillP('M36 21 L46 18 L78 118 L52 126 L46 100 L62 226 L42 228Z', alpha(C.ink, .15)); }
};

/* -------- activities -------- */
const balloon = (x, y, s, col, d, len, t, sw = 0) => { const bx = x + sin(t * 1.3 + x) * 10 * sw, by = y + cos(t * 1.1 + x) * 7 * sw; c.beginPath(); c.moveTo(bx, by + 50 * s); c.quadraticCurveTo(lerp(bx, len[0], .5) + 14, lerp(by, len[1], .6), len[0], len[1]); c.strokeStyle = alpha(C.paper, .85); c.lineWidth = 3; c.stroke(); at(bx, by, () => { ell(0, 0, 40, 48, col); c.save(); c.beginPath(); c.ellipse(0, 0, 40, 48, 0, 0, TAU); c.clip(); ell(26, 10, 26, 56, d); c.restore(); ell(-15, -17, 7, 13, alpha('#FFFFFF', .55), .5); poly([-8, 56, 8, 56, 0, 45], d); }, sin(t + x) * .05 * sw, s); };
const pin = (x, y, rot, s = 1) => at(x, y, () => { fillP('M-15 0 C-26 -30 -20 -48 -9 -64 C-16 -84 -8 -100 0 -100 C8 -100 16 -84 9 -64 C20 -48 26 -30 15 0Z', C.paper); fillP('M4 0 C14 -30 10 -48 4 -64 C10 -84 6 -98 0 -100 C8 -100 16 -84 9 -64 C20 -48 26 -30 15 0Z', '#E0D2B6'); line(-9, -66, 9, -66, C.cor, 6); line(-10, -57, 10, -57, C.cor, 6); }, rot, s);
const arrow = (x, y, rot, s = 1) => at(x, y, () => { rr(-118, -4, 110, 8, 4, '#8E5B34'); poly([-130, -17, -96, -4, -96, 4, -130, 17, -118, 0], C.teal); poly([-130, -17, -96, -4, -96, 0, -118, 0], '#7DB8B1'); fillP('M-10 -13 C4 -13 8 -6 8 0 C8 6 4 13 -10 13Z', C.corD); }, rot, s);
function tent(x, y, s) {
  at(x, y, () => {
    fillP('M-150 0 L-128 -120 L128 -120 L150 0Z', C.paper); c.save(); c.clip(p2('M-150 0 L-128 -120 L128 -120 L150 0Z')); for (let i = -2; i < 3; i++) poly([i * 60 - 14, -122, i * 60 + 14, -122, i * 70 + 17, 2, i * 70 - 17, 2], C.cor); rect(70, -130, 100, 140, alpha(C.ink, .1)); c.restore();
    fillP('M-34 0 C-34 -60 -14 -92 0 -104 C14 -92 34 -60 34 0Z', '#5B3E52');
    fillP('M-158 -116 L0 -226 L158 -116Z', C.cor); fillP('M-52 -116 L0 -226 L52 -116Z', C.paper); fillP('M104 -116 L0 -226 L158 -116Z', C.corD);
    for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(-138 + i * 39.5, -116, 19.7, 0, PI); c.fillStyle = i % 2 ? C.paper : C.corD; c.fill(); }
    line(0, -226, 0, -262, '#7A5530', 5); fillP('M2 -262 L44 -248 L2 -234Z', C.mus);
  }, 0, s);
}

/* -------- guests -------- */
const GUESTS = [
  { x: 726, y: 905, h: 366, w: 118, skin: '#EDBF9F', body: C.plum, d: C.plumD, hair: 'bun', hc: '#DAD3E2', glasses: 1, hat: 0 },
  { x: 628, y: 880, h: 404, w: 134, skin: '#A86F4E', body: C.mus, d: C.musD, hair: 'beard', hc: '#3D2B3A', hat: 1 },
  { x: 500, y: 925, h: 312, w: 100, skin: '#EDBF9F', body: C.cor, d: C.corD, hair: 'puffs', hc: '#8A4A34', hat: 0 },
  { x: 890, y: 925, h: 318, w: 104, skin: '#8C5A40', body: C.tealL, d: C.teal, hair: 'afro', hc: '#372A3F', hat: 1 },
  { x: 976, y: 880, h: 410, w: 128, skin: '#F1C9AB', body: C.roseL, d: C.rose, hair: 'long', hc: '#C9853F', hat: 0 },
  { x: 1112, y: 905, h: 362, w: 124, skin: '#D79C74', body: C.sage, d: C.sageD, hair: 'cap', hc: '#4B3345', hat: 0 }
];
function guest(g, i, k, a, m, t) {
  const up = m > 0 ? a * m : 0, dn = m < 0 ? a * -m : 0, hop = up * Math.max(0, sin(t * 6.4 - i * .75)) * 40, sway = sin(t * 3.2 + i) * .035 * up;
  at(g.x, g.y - hop, () => {
    const hy = -g.h + 62 + dn * 12, w = g.w;
    // arms up when happy, folded when not
    const arm = s => { const sx = s * (w / 2 - 14), sy = -g.h + 154; const hx = lerp(sx + s * 12, s * (w / 2 + 26 + sin(t * 9 + i) * 9), up), y2 = lerp(sy + 108, sy - 128, up); const e = ik(sx, sy, lerp(hx, -s * 6, dn), lerp(y2, sy + 54, dn), 70, 68, up > .4 ? s * .8 : -s * -.9); limb(sx, sy, e[0], e[1], e[2], e[3], g.d, 28); circ(e[2], e[3], 15, g.skin); };
    if (up > .1) { arm(-1); arm(1); }
    const y1 = g.hair === 'long' || g.hair === 'bun' || g.hair === 'puffs' ? -34 : -g.h * .3, fl = y1 === -34 ? 13 : 0;   // dress or trousers
    for (const q of [-1, 1]) { fl ? line(q * 17, -40, q * 17, -10, mix(g.skin, '#8A4F3A', .2), 13) : rr(q > 0 ? 3 : -w / 2 + 5, y1 - 12, w / 2 - 8, -y1, 6, C.ink2); ell(q * (fl ? 19 : w * .25 + 4), -5, fl ? 15 : 22, 8, '#2F2A48'); }
    c.beginPath(); c.moveTo(-w / 2 - fl, y1); c.lineTo(-w / 2, -g.h + 180); c.quadraticCurveTo(-w / 2, -g.h + 122, -w / 2 + 52, -g.h + 122); c.lineTo(w / 2 - 52, -g.h + 122); c.quadraticCurveTo(w / 2, -g.h + 122, w / 2, -g.h + 180); c.lineTo(w / 2 + fl, y1); c.quadraticCurveTo(0, y1 + (fl ? 14 : 4), -w / 2 - fl, y1); c.closePath(); c.fillStyle = g.body; c.fill();
    c.save(); c.clip(); rect(w * .2, -g.h, w, g.h, alpha(g.d, .55)); if (i % 3 === 0) for (let q = 0; q < 5; q++) line(-w, -g.h + 176 + q * 34, w, -g.h + 176 + q * 34, alpha('#FFFFFF', .28), 9); if (i % 3 === 1) for (let q = 0; q < 12; q++) circ(-w / 2 + 16 + (q % 4) * 32, -g.h + 168 + Math.floor(q / 4) * 44, 6, alpha('#FFFFFF', .4)); c.restore();
    if (up <= .1) { arm(-1); arm(1); }
    at(0, hy, () => guestHead(g, i, up, dn, t), sway + dn * (i % 2 ? .1 : -.1));
  });
}
function guestHead(g, i, up, dn, t) {
  rr(-13, 40, 26, 34, 10, mix(g.skin, '#8A4F3A', .28));
  const H = g.hc, back = { long: () => fillP('M-54 -6 C-60 -70 60 -70 56 -6 C64 40 60 80 46 92 L-44 92 C-60 80 -62 40 -54 -6Z', H), puffs: () => { circ(-50, -34, 24, H); circ(50, -34, 24, H); }, afro: () => circ(0, -14, 66, H), bun: () => { circ(0, -66, 23, H); } }[g.hair];
  if (back) back();
  ell(0, 0, 46, 51, g.skin); c.save(); c.beginPath(); c.ellipse(0, 0, 46, 51, 0, 0, TAU); c.clip(); ell(34, 8, 24, 56, alpha('#8A4F3A', .16)); if (g.hair === 'beard') { fillP('M-50 6 C-30 16 -20 10 0 10 C20 10 30 16 50 6 L50 60 L-50 60Z', H); } c.restore();
  if (g.hair === 'long') fillP('M-50 2 C-54 -58 -20 -62 0 -60 C30 -62 56 -44 50 4 C40 -20 20 -32 4 -36 C-14 -24 -34 -14 -50 2Z', H);
  if (g.hair === 'puffs') fillP('M-47 -4 C-50 -56 50 -56 47 -4 C36 -28 16 -34 0 -34 C-16 -34 -36 -28 -47 -4Z', H);
  if (g.hair === 'bun') fillP('M-48 -4 C-52 -60 52 -60 48 -4 C30 -34 -20 -36 -48 -4Z', H);
  if (g.hair === 'beard') fillP('M-47 -8 C-52 -58 46 -66 48 -8 C40 -26 26 -34 6 -34 C-14 -34 -36 -28 -47 -8Z', H);
  if (g.hair === 'cap') { fillP('M-49 -12 C-50 -62 50 -62 49 -12Z', C.cor); fillP('M-52 -14 L78 -14 C74 -2 40 -4 -50 -4Z', C.corD); circ(0, -51, 5, C.corD); }
  if (g.hat) at(4, g.hair === 'afro' ? -72 : -44, () => { fillP('M-25 4 L0 -66 L26 4 C12 10 -12 10 -25 4Z', i % 2 ? C.cor : C.paper); line(-15, -20, 17, -26, C.musL, 7); line(-22, -2, 23, -8, C.musL, 7); circ(0, -68, 9, C.paper); }, .1);
  const bl = (t * .37 + i * .29) % 1 > .965 ? .1 : 1, ey = 1 - dn * .45;
  if (up > .5) for (const s of [-1, 1]) curve([s * 17 - 9, 4, s * 17, -9, s * 17 + 9, 4], C.ink, 5);
  else for (const s of [-1, 1]) { ell(s * 17, 0, 5.4, 7 * bl * ey, C.ink); if (dn > .3) line(s * 26, -17, s * 9, -11, C.ink, 4.5); }
  if (g.glasses) for (const s of [-1, 1]) { ringS(s * 18, 0, 14, 4, C.corD); }
  if (g.glasses) line(-4, 0, 4, 0, C.corD, 4);
  const my = 22;
  if (up > .4) { c.beginPath(); c.moveTo(-15, my - 4); c.quadraticCurveTo(0, my - 1, 15, my - 4); c.quadraticCurveTo(12, my + 16 * up, 0, my + 17 * up); c.quadraticCurveTo(-12, my + 16 * up, -15, my - 4); c.fillStyle = g.hair === 'beard' ? '#FFF6E6' : '#5B2B41'; c.fill(); }
  else curve([-11, my - 2 + dn * 7, 0, my + 6 - dn * 13, 11, my - 2 + dn * 7], g.hair === 'beard' ? '#FFF6E6' : C.ink, 5);
  ell(-29, 14, 7, 5, alpha(C.cor, .4)); ell(29, 14, 7, 5, alpha(C.cor, .4));
}
function tumble(x, y, r, rot) { at(x, y, () => { for (let i = 0; i < 9; i++) { const a = i * .7; c.beginPath(); c.ellipse(cos(a) * r * .16, sin(a) * r * .16, r * (.94 - (i % 3) * .14), r * (.62 + (i % 4) * .09), a, 0, TAU); c.strokeStyle = i % 2 ? '#A8763F' : '#8C5D30'; c.lineWidth = 4; c.stroke(); } }, rot); }
