/* ============ kid: a rigged flat character ============
   Origin = the floor point between the feet, y goes up as negative. Drawn facing right; face:-1 mirrors.
   Every pose parameter runs on its own spring, so poses blend, overshoot and settle by themselves. */
const REST = {
  x: 0, y: 0,                                   // hop / step offset
  hx: 0, hy: 0, lean: 0, sq: 1,                 // hips, torso lean, squash
  hr: 0, hdx: 0, hdy: 0, turn: .55, sh: 0,      // head tilt, offset, turn; shoulders up
  LX: -84, LY: -214, LR: 0, LE: 1,              // near hand: position, rotation, elbow bend
  RX: 86, RY: -214, RR: 0, RE: -1,              // far hand
  lf: -32, rf: 34, lfy: 0, rfy: 0,              // feet
  bly: 0, bla: 0, bry: 0, bra: 0,               // brows: height, angle
  eo: 1, ha: 0, lx: .5, ly: 0, sqz: 0,          // eyes: open, happy arc, look, squeeze
  mw: 42, mo: 0, mc: 11, mk: 0, tg: 0, wv: 0,   // mouth: width, open, curve, skew, tongue, wavy
  bl: .55, gr: 0                                // blush, green tint
};
const STIFF = { x: 210, y: 260, hy: 200, lean: 120, sq: 320, hr: 110, turn: 95, LX: 150, LY: 150, RX: 150, RY: 150, LE: 130, RE: 130, eo: 420, ha: 420, lx: 160, ly: 160, mo: 620, mc: 260, mw: 260, sqz: 380 };
const DAMP = { x: .8, y: .62, lean: .5, hr: .46, turn: .7, LX: .56, LY: .56, RX: .56, RY: .56, LE: .8, RE: .8, eo: .9, ha: .95, mo: .95, mc: .7, mw: .7, sq: .5, gr: 1, bl: 1, lx: .9, ly: .9 };

const LOOKS = {
  A: { id: 'A', girl: 1, skin: '#EDBF9F', skinD: '#D99C7C', edge: '#DDA586', hair: '#54385A', hairL: '#745281', brow: '#432C49', top: '#FBF1DE', topD: '#E6D3B4', trim: '#5877A6', trimD: '#3F5D8F', leg: '#5877A6', shoe: '#DB8067', shoeD: '#B45C46', badge: '#3F5D8F' },
  B: { id: 'B', girl: 0, skin: '#E2AA80', skinD: '#C68A62', edge: '#CC9068', hair: '#A6573A', hairL: '#C5744F', brow: '#7E3F2B', top: '#DB7A60', topD: '#BC5F48', trim: '#FBF1DE', trimD: '#E6D3B4', leg: '#47446E', legD: '#383559', shoe: '#FBF1DE', shoeD: '#E6D3B4', badge: '#B45C46' }
};

class Kid {
  constructor(id, x, face) {
    this.k = LOOKS[id]; this.x = x; this.y = 930; this.s = 1; this.face = face; this.vis = 1;
    this.c = { ...REST }; this.v = {}; this.t = { ...REST }; for (const k in REST) this.v[k] = 0;
    this.LH = 'relax'; this.RH = 'relax'; this.nextL = null; this.nextR = null; this.over = 0;
    this.talk = 0; this.talkO = 0; this.blink = 0; this.nb = 1 + hash(x) * 3; this.idle = 1; this.beat = 0;
    this.hq = 1; this.hn = 1; this.hh = 90; this.j = 0;   // hops: progress, how many, how high
    this.motion = null;                         // (kid, t) -> extra pose offsets while something is going on
    this.mt = 0;
    this.hat = null; this.hatK = 0; this.shades = 0; this.stars = 0; this.sweat = 0;
    this.tail = []; for (let i = 0; i < 7; i++) this.tail.push({ x: x - face * (60 + i * 6), y: 330 + i * 26, vx: 0, vy: 0 });
  }
  /* a pose is a partial REST; hands are shapes: relax open fist thumb point flat */
  pose(p = {}, L = 'relax', R = 'relax', motion = null) {
    const { over = 0, ...q } = p; Object.assign(this.t, REST, q); this.nextL = L; this.nextR = R; this.nextO = over; this.motion = motion; this.mt = 0;
    after(.09, () => { this.LH = this.nextL; this.RH = this.nextR; this.over = this.nextO; }, true);
  }
  snap() { Object.assign(this.c, this.t); for (const k in this.v) this.v[k] = 0; if (this.nextL) { this.LH = this.nextL; this.RH = this.nextR; this.over = this.nextO; } this.resetTail(); }
  hatOn(name) { if (this.hat === name && this.hatK) return; const put = () => { this.hat = name; this.hatK = 0; if (name) tw(this, { hatK: 1 }, .7, E.bounce); }; if (this.hat && this.hatK > 0) { const w = tw(this, { hatK: 0 }, .16, E.in); w.done.then(put); } else put(); }

  step(dt) {
    this.mt += dt; this.j = this.hq < 1 ? -abs(sin(this.hq * PI * this.hn)) * this.hh * this.s : 0;
    const m = this.motion ? this.motion(this.mt, this) : null, n = 2, h = dt / n, gz = this.gaze; let gx = 0, gy = 0;
    if (gz) { const q = this.headAt(); gx = clamp((gz.x - q.x) * this.face / 330, -1, 1); gy = clamp((gz.y - q.y) / 260, -1, 1); }   // eyes follow a flying brick
    for (let i = 0; i < n; i++) for (const k in REST) {
      const s = STIFF[k] || 170, z = DAMP[k] || .75, tgt = gz && k === 'lx' ? gx : gz && k === 'ly' ? gy : this.t[k] + (m && m[k] || 0);
      this.v[k] += ((tgt - this.c[k]) * s - this.v[k] * 2 * z * Math.sqrt(s)) * h; this.c[k] += this.v[k] * h;
    }
    // blink
    this.nb -= dt; if (this.nb < 0) { this.nb = 1.8 + hash(T * 7 + this.x) * 3.4; this.blink = .16; }
    if (this.blink > 0) this.blink -= dt;
    // syllables
    if (this.talk) { this.beat -= dt; if (this.beat < 0) { this.beat = .075 + hash(T * 31) * .07; this.talkO = this.talkO > 6 ? 1 + hash(T) * 3 : 13 + hash(T * 3) * 13; } } else this.talkO = 0;
    this.stepTail(dt);
  }
  /* pony tail: a chain of soft springs in stage space, so it follows hops and turns late */
  tailRoot() { const h = this.headAt(); const a = h.r, X = -66, Y = -52; return [h.x + (X * cos(a) - Y * sin(a)) * this.face * this.s, h.y + (X * sin(a) + Y * cos(a)) * this.s]; }
  resetTail() { const [rx, ry] = this.tailRoot(); this.tail.forEach((p, i) => { const o = TAIL[i]; p.x = rx + o[0] * this.face * this.s; p.y = ry + o[1] * this.s; p.vx = p.vy = 0; }); }
  stepTail(dt) {
    if (!this.k.girl) return;
    const [rx, ry] = this.tailRoot(), f = this.face * this.s; let px = rx, py = ry, po = [0, 0];
    this.tail.forEach((p, i) => {
      const o = TAIL[i], tx = px + (o[0] - po[0]) * f, ty = py + (o[1] - po[1]) * this.s, s = 260 - i * 22, d = 15 - i * .9;
      p.vx += ((tx - p.x) * s - p.vx * d) * dt; p.vy += ((ty - p.y) * s - p.vy * d) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const q = hyp(p.x - tx, p.y - ty), mx = 46 * this.s; if (q > mx) { p.x = tx + (p.x - tx) / q * mx; p.y = ty + (p.y - ty) / q * mx; }
      px = p.x; py = p.y; po = o;
    });
  }
  /* go to a new place in small hops */
  hopTo(x, s = 1, d = .95, delay = 0) {
    const n = Math.max(1, Math.round(abs(this.x - x) / 300)); if (abs(this.x - x) < 4 && abs(this.s - s) < .02) return;
    tw(this, { x, s }, d, E.ioq, delay); this.hq = 0; this.hn = n; this.hh = 70 + 30 * Math.min(1, abs(this.x - x) / 500); tw(this, { hq: 1 }, d, E.lin, delay);
  }
  /* joints */
  hip() { const p = this.c; return [p.hx, -212 + p.hy]; }
  tor(x, y) { const p = this.c, [hx, hy] = this.hip(), a = p.lean; return [hx + x * cos(a) - y * sin(a), hy + x * sin(a) + y * cos(a)]; }
  neck() { return this.tor(0, -178); }
  headLocal() { const p = this.c, [nx, ny] = this.neck(), a = p.lean * .55 + p.hr; return { x: nx + p.hdx + sin(a) * 92, y: ny + p.hdy - cos(a) * 104 - p.sh * .25, r: a }; }
  toStage(x, y) { const p = this.c, q = 1 / Math.sqrt(p.sq); return [this.x + (p.x + x * q) * this.face * this.s, this.y + this.j + (p.y + y * p.sq) * this.s]; }
  headAt() { const h = this.headLocal(), [x, y] = this.toStage(h.x, h.y); return { x, y, r: h.r * this.face }; }
  mouthAt() { const h = this.headLocal(); return this.toStage(h.x + 26, h.y + 46); }

  draw() {
    if (this.vis <= 0) return;
    const p = this.c, K = this.k;
    c.save(); c.globalAlpha *= this.vis;
    // floor shadow
    const up = clamp(-(p.y + this.j) / 160);
    ell(this.x + p.x * this.face * this.s, this.y + 4, (96 - up * 34) * this.s, (13 - up * 5) * this.s, alpha(C.ink, .2 - up * .08));
    if (K.girl) this.drawTail();
    c.translate(this.x + p.x * this.face * this.s, this.y + this.j + p.y * this.s); c.scale(this.face * this.s / Math.sqrt(p.sq), this.s * p.sq);
    const H = this.headLocal();
    const hipL = [p.hx - 22, -208 + p.hy], hipR = [p.hx + 22, -208 + p.hy];
    const shL = this.tor(-55, -166 - p.sh), shR = this.tor(55, -166 - p.sh);
    const aL = ik(shL[0], shL[1], p.LX, p.LY, 92, 90, p.LE), aR = ik(shR[0], shR[1], p.RX, p.RY, 92, 90, p.RE);

    if (!this.over) this.arm(shR, aR, this.RH, p.RR, 1);   // far arm behind the body
    this.leg(hipR, p.rf, p.rfy, 1); this.leg(hipL, p.lf, p.lfy, 0);
    c.save(); { const [hx, hy] = this.hip(); c.translate(hx, hy); c.rotate(p.lean); this.torso(p); c.restore(); }
    { // neck
      const n = this.tor(0, -168); line(n[0], n[1], lerp(n[0], H.x, .55), lerp(n[1], H.y, .55), K.skinD, 34);
    }
    if (K.girl) { const n = this.tor(0, -170); at(n[0], n[1], () => { fillP('M-38 -4 C-30 26 -6 30 0 8 C6 30 30 26 38 -4 C22 -16 -22 -16 -38 -4Z', K.trim); }, p.lean); }
    else { const n = this.tor(0, -172); at(n[0], n[1], () => { c.beginPath(); c.ellipse(0, -2, 27, 13, 0, 0, PI); c.strokeStyle = K.trim; c.lineWidth = 7; c.stroke(); }, p.lean); }
    at(H.x, H.y, () => this.head(p), H.r);
    if (this.over) this.arm(shR, aR, this.RH, p.RR, 1);
    this.arm(shL, aL, this.LH, p.LR, 0);        // near arm in front
    if (this.front) this.front(p, H);
    c.restore();
  }

  leg([hx, hy], fx, fy, far) {
    const K = this.k, y0 = -14 + fy, a = ik(hx, hy, fx, y0, 100, 98, far ? -.9 : -.75);
    if (K.girl) {
      limb(hx, hy, a[0], a[1], a[2], a[3], far ? K.skinD : K.skin, 27, .3);
      const kx = lerp(a[0], a[2], .25), ky = lerp(a[1], a[3], .25); line(kx, ky, a[2], a[3], far ? K.trimD : K.trim, 29);
    } else limb(hx, hy, a[0], a[1], a[2], a[3], far ? K.legD : K.leg, 39, .3);
    at(fx, fy, () => { // shoe
      fillP('M-22 0 C-26 -20 -18 -32 0 -32 C14 -32 20 -24 32 -20 C44 -16 48 -8 46 0Z', far ? K.shoeD : K.shoe);
      rr(-24, -6, 72, 8, 4, K.girl ? '#8E4636' : '#5F6FA0');
    });
  }

  torso(p) {
    const K = this.k, sway = clamp(-this.v.x * .05 - this.v.lean * 9, -26, 26);
    if (K.girl) {
      c.beginPath(); c.moveTo(-58, -172 - p.sh); c.bezierCurveTo(-66, -120, -50, -90, -46, -76);
      c.bezierCurveTo(-60, -30, -84 + sway, 10, -104 + sway, 52); c.quadraticCurveTo(-52 + sway, 74, 0 + sway, 70); c.quadraticCurveTo(52 + sway, 74, 104 + sway, 52);
      c.bezierCurveTo(84 + sway, 10, 60, -30, 46, -76); c.bezierCurveTo(50, -90, 66, -120, 58, -172 - p.sh); c.quadraticCurveTo(0, -192 - p.sh, -58, -172 - p.sh); c.closePath();
      c.fillStyle = K.top; c.fill();
      c.save(); c.clip();
      fillP('M46 -190 C70 -120 40 -90 40 -76 C56 -20 74 20 92 70 L140 90 L120 -190Z', K.topD);
      for (let r = 0; r < 4; r++) for (let i = -4; i < 5; i++) circ(i * 38 + (r % 2 ? 19 : 0) + sway * (r + 1) / 4, -44 + r * 32, 7.5, K.trim);
      for (let r = 0; r < 3; r++) for (let i = -2; i < 3; i++) circ(i * 38 + (r % 2 ? 0 : 19), -160 + r * 30, 7.5, K.trim);
      c.restore();
      rr(-50, -88, 100, 19, 9, K.trimD); rr(-13, -92, 26, 27, 7, C.mus); rr(-6, -85, 12, 13, 4, K.trimD);
    } else {
      rr(-46, -34, 92, 62, 20, K.leg);
      c.beginPath(); c.moveTo(-60, -174 - p.sh); c.bezierCurveTo(-64, -110, -58, -60, -58, 6); c.quadraticCurveTo(0, 22, 58, 6); c.bezierCurveTo(58, -60, 64, -110, 60, -174 - p.sh); c.quadraticCurveTo(0, -194 - p.sh, -60, -174 - p.sh); c.closePath();
      c.fillStyle = K.top; c.fill();
      c.save(); c.clip();
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-80, -128 + i * 38); c.quadraticCurveTo(0, -114 + i * 38, 80, -128 + i * 38); c.strokeStyle = K.trim; c.lineWidth = 14; c.stroke(); }
      fillP('M42 -200 C58 -120 44 -60 46 30 L100 30 L100 -200Z', alpha(C.ink, .13));
      c.restore();
    }
    // the A / B badge
    at(-20, -128, () => {
      circ(2, 3, 23, alpha(C.ink, .16)); circ(0, 0, 23, K.badge); ringS(0, 0, 19.5, 2, alpha('#FFFFFF', .55));
      c.scale(this.face, 1); ktext(K.id, 0, 11, { size: 31, col: '#FFFFFF' });
    }, -p.lean * .5);
  }

  arm(s, a, shape, rot, far) {
    const K = this.k, skin = far && !this.over ? K.skinD : K.skin, L = K.girl ? .52 : .66;
    if (!far || this.over) limb(lerp(s[0], a[0], L), lerp(s[1], a[1], L), a[0], a[1], a[2], a[3], K.edge, 32, .45);
    limb(s[0], s[1], a[0], a[1], a[2], a[3], skin, 27, .45);
    // sleeve
    const ex = lerp(s[0], a[0], L), ey = lerp(s[1], a[1], L);
    line(s[0], s[1], ex, ey, far ? K.topD : K.top, K.girl ? 42 : 44);
    { const dx = a[0] - s[0], dy = a[1] - s[1], d = hyp(dx, dy) || 1, nx = -dy / d, ny = dx / d, q = (K.girl ? .52 : .66) * d + (K.girl ? 13 : 14), cx = s[0] + dx / d * q, cy = s[1] + dy / d * q; line(cx - nx * 15, cy - ny * 15, cx + nx * 15, cy + ny * 15, K.girl ? K.trim : K.trim, 8); }
    this.hand(a[2], a[3], shape, Math.atan2(a[3] - a[1], a[2] - a[0]) + PI / 2 + rot, far);
  }

  /* two passes: a slightly larger darker shape gives the hand a soft contour, then the hand itself */
  hand(x, y, shape, rot, far) {
    const K = this.k, lit = !far || this.over;
    if (lit) this.handShape(x, y, shape, rot, far, K.edge, K.edge, 2.6);
    this.handShape(x, y, shape, rot, far, lit ? K.skin : K.skinD, lit ? K.edge : mix(K.skinD, C.corD, .4), 0);
  }
  handShape(x, y, shape, rot, far, s, d, g) {
    const side = far ? -1 : 1;
    const f = (x1, y1, x2, y2, w = 9.5) => line(x1, y1, x2, y2, s, w + g * 2);
    const rr = (x, y, w, h, r, q) => { rrPath(x - g, y - g, w + g * 2, h + g * 2, r + g); c.fillStyle = q; c.fill(); }, circ = (x, y, r, q) => { c.beginPath(); c.arc(x, y, r + g, 0, TAU); c.fillStyle = q; c.fill(); }, ell = (x, y, a, b, q) => { c.beginPath(); c.ellipse(x, y, a + g, b + g, 0, 0, TAU); c.fillStyle = q; c.fill(); };
    if (shape === 'thumb') return at(x, y, () => { f(-2 * side, -8, -3 * side, -33, 13); rr(-19, -16, 38, 32, 14, s); for (let i = 0; i < 3; i++) line(3 * side, -7 + i * 8, 15 * side, -7 + i * 8, d, 2.6); });
    if (shape === 'flat') return at(x, y, () => { const u = far ? 1 : -1; f(0, 0, 32 * u, 3, 11); f(2 * u, 5, 27 * u, 11, 11); f(-4 * u, -4, 6 * u, -17, 9); ell(0, 2, 17, 13, s); }, 0);
    at(x, y, () => {
      if (shape === 'open') { f(-9, -14, -17, -38); f(-3, -17, -6, -45); f(4, -17, 6, -45); f(10, -13, 17, -37); f(11 * side, -2, 25 * side, -14, 10); rr(-15, -23, 30, 34, 13, s); }
      else if (shape === 'fist') { circ(0, -6, 18.5, s); for (let i = 0; i < 3; i++) line(-8 + i * 7, -17, -8 + i * 7, -8, d, 2.6); }
      else if (shape === 'point') { f(5, -12, 7, -46, 11); circ(0, -5, 17, s); for (let i = 0; i < 2; i++) line(-9 + i * 7, -14, -9 + i * 7, -6, d, 2.6); f(-9, 0, 3, -8, 9); }
      else { ell(0, -9, 14.5, 20, s); f(9 * side, -4, 13 * side, -17, 9); }
    }, rot);
  }

  drawTail() {
    const [rx, ry] = this.tailRoot(), s = this.s, pts = [{ x: rx, y: ry }, ...this.tail], W = [17, 29, 35, 36, 33, 27, 17, 5];
    const side = (sg) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = hyp(b.x - a.x, b.y - a.y) || 1; return [p.x - (b.y - a.y) / d * W[i] * sg * s, p.y + (b.x - a.x) / d * W[i] * sg * s]; });
    const smooth = q => { for (let i = 1; i < q.length - 1; i++) c.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); };
    const l = side(1), r = side(-1).reverse(), tip = pts[pts.length - 1];
    c.beginPath(); c.moveTo(l[0][0], l[0][1]); smooth(l); c.quadraticCurveTo(tip.x, tip.y, r[0][0], r[0][1]); smooth(r); c.lineTo(r[r.length - 1][0], r[r.length - 1][1]); c.closePath();
    c.fillStyle = this.k.hair; c.fill();
    c.beginPath(); c.moveTo(pts[1].x, pts[1].y); for (let i = 2; i < pts.length - 2; i++) c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    c.strokeStyle = this.k.hairL; c.lineWidth = 6 * s; c.lineCap = 'round'; c.stroke();
  }

  head(p) {
    const K = this.k, g = K.girl, tn = p.turn, fx = tn * 17;
    // far ear, back hair
    if (g) { fillP('M-94 14 C-108 -70 -52 -116 4 -114 C62 -112 104 -66 92 14 C90 36 80 40 74 22 L-72 26 C-80 44 -92 34 -94 14Z', K.hair); }
    else fillP('M-92 6 C-102 -64 -50 -108 6 -106 C62 -104 100 -60 90 6 C88 26 80 24 76 8 L-76 12 C-80 28 -90 24 -92 6Z', K.hair);
    circ(-84 + fx * .35, 10, 17, K.skinD); circ(-85 + fx * .35, 10, 9, mix(K.skinD, C.corD, .35));
    if (tn < .75) circ(84 + fx * .35, 10, 15 * clamp(1 - tn), K.skinD);
    // face
    const face = 'M-84 -8 C-84 -62 -48 -90 0 -90 C48 -90 84 -62 84 -8 C84 44 46 86 2 86 C-44 86 -84 44 -84 -8Z';
    fillP(face, mix(K.skin, '#A9BE86', p.gr * .55));
    c.save(); c.clip(p2(face));
    ell(-70 + fx * .3, 30, 34, 90, alpha(K.skinD, .32));                         // soft side plane
    ell(-52 + fx, 34, 18, 13, alpha(C.cor, .5 * p.bl)); ell(56 + fx * .9, 34, 16, 13, alpha(C.cor, .5 * p.bl));
    if (!g) for (const [x, y] of [[-62, 20], [-50, 15], [-56, 27], [50, 16], [60, 22]]) circ(x + fx, y, 2.6, alpha(K.skinD, .95));
    c.restore();
    // nose
    curve([10 + fx * 1.2, 10, 24 + fx * 1.35, 24, 9 + fx * 1.2, 27], K.skinD, 6);
    this.eye(-1, -33 + fx, -2, p); this.eye(1, 35 + fx * .82, -2, p);
    this.mouth(3 + fx, 50, p);
    this.hair(p, fx);
    if (this.shades > 0) this.glasses(fx);
    if (this.hat && this.hatK > 0) this.drawHat(p, fx);
    if (this.sweat > 0) fade(this.sweat, () => { at(-98, -40, () => fillP('M0 -16 C10 0 10 10 0 12 C-10 10 -10 0 0 -16Z', '#A9CDE6'), .5); at(100, -58, () => fillP('M0 -14 C8 0 8 8 0 10 C-8 8 -8 0 0 -14Z', '#A9CDE6'), -.5); });
  }

  eye(e, x, y, p) {
    const K = this.k, w = e > 0 ? lerp(1, .84, clamp(p.turn)) : 1, blink = this.blink > 0 ? sin(clamp(1 - this.blink / .16) * PI) : 0;
    const by = e < 0 ? p.bly : p.bry, ba = e < 0 ? p.bla : p.bra;
    at(x, y - 43 + by, () => curve([-19, 3, 0, -9, 19, 3], K.brow, K.girl ? 7.5 : 9.5), ba * e, w, 1);
    c.save(); c.translate(x, y); c.scale(w, 1);
    const op = clamp(p.eo * (1 - blink) * (1 - p.sqz), 0, 1.3);
    if (this.stars > .02 && op > .3) { ell(0, 0, 23, 27, '#FFFDF8'); star5(0, 1, 24 * this.stars, C.musD, sin(T * 3) * .2 * e); star5(0, 1, 16.5 * this.stars, '#F0C468', sin(T * 3) * .2 * e); circ(-3, -4, 3.6 * this.stars, '#FFFFFF'); }
    else if (p.sqz > .6) { c.beginPath(); c.moveTo(-15 * e, -11); c.lineTo(9 * e, 0); c.lineTo(-15 * e, 11); c.strokeStyle = C.ink; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
    else if (p.ha > .55) curve([-18, 5, 0, -21 * p.ha, 18, 5], C.ink, 8);
    else if (op < .12) curve([-18, 2, 0, 9, 18, 2], C.ink, 6.5);
    else {
      const rx = 19.5, ry = 23.5 * Math.max(1, op), lid = lerp(ry, -ry, clamp(op));
      c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.clip();
      rect(-24, -34, 48, 68, '#FFFDF8');
      const px = clamp(p.lx, -1, 1) * 8.5, py = clamp(p.ly, -1, 1) * 10;
      circ(px, py, 13, C.ink); circ(px - 4, py - 5, 4.6, '#FFFFFF'); circ(px + 5, py + 5, 2.2, alpha('#FFFFFF', .7));
      if (op < 1) { c.beginPath(); c.moveTo(-26, -40); c.lineTo(26, -40); c.lineTo(26, lid + 3 + 0); c.quadraticCurveTo(0, lid - 7, -26, lid + 3); c.closePath(); c.fillStyle = K.skinD; c.fill(); }
      c.restore();
      // lash line
      const t = clamp(op), y0 = lerp(6, -12, t), y1 = lerp(2, -31 * Math.max(1, op), t);
      curve([-19.5, y0 + 5, 0, y1, 19.5, y0 + 5], C.ink, K.girl ? 6 : 5);
      if (K.girl) { line(-18 * 1, y0 + 4, -27, y0 - 4, C.ink, 4.5); if (e > 0) line(18, y0 + 4, 27, y0 - 4, C.ink, 4.5); }
    }
    c.restore();
  }

  mouth(x, y, p) {
    const o = Math.max(p.mo, this.talkO * this.talk), w = p.mw * (this.talk ? .86 + hash(Math.floor(T * 9)) * .2 : 1), k = p.mk, cv = p.mc;
    c.save(); c.translate(x, y);
    if (p.wv > .5 && o < 4) { c.beginPath(); for (let i = 0; i <= 12; i++) { const u = i / 12, px = (u - .5) * w * 1.15, py = sin(u * PI * 4) * 5 - cv * .2; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.strokeStyle = C.ink; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
    else if (o < 3.5) curve([-w / 2, -cv * .55 + k, 0, cv * 1.05, w / 2, -cv * .55 - k], C.ink, 7);
    else {
      const lx = -w / 2, rx = w / 2, ly = -cv * .5 + k, ry = -cv * .5 - k, up = -o * .42 + cv * .28, dn = o * 1.35 + cv * .55;
      const P = () => { c.beginPath(); c.moveTo(lx, ly); c.quadraticCurveTo(0, up, rx, ry); c.bezierCurveTo(rx * .96, dn * .85, rx * .45, dn, 0, dn); c.bezierCurveTo(lx * .45, dn, lx * .96, dn * .85, lx, ly); c.closePath(); };
      P(); c.fillStyle = '#5B2B41'; c.fill(); c.save(); c.clip();
      if (o > 11) { c.beginPath(); c.moveTo(lx, ly - 8); c.lineTo(rx, ry - 8); c.lineTo(rx, ry + 5); c.quadraticCurveTo(0, up + 14 + o * .16, lx, ly + 5); c.closePath(); c.fillStyle = '#FFFDF8'; c.fill(); }
      ell(2, dn - o * .12, w * .33, o * .5, '#D9736C');
      c.restore(); P(); c.strokeStyle = '#5B2B41'; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke();
    }
    if (p.tg > .05) { const L = 34 * p.tg; c.beginPath(); c.moveTo(-13, 2); c.bezierCurveTo(-15, L, -9, L + 9, 0, L + 9); c.bezierCurveTo(9, L + 9, 15, L, 13, 2); c.closePath(); c.fillStyle = '#DE7F77'; c.fill(); line(0, 6, 0, L - 2, '#C2625D', 3.5); }
    c.restore();
  }

  hair(p, fx) {
    const K = this.k, d = fx * .32;
    c.save(); c.translate(d, 0);
    if (K.girl) {
      fillP('M-92 20 C-106 -62 -56 -114 4 -114 C60 -114 100 -70 92 6 C88 -12 82 -28 70 -40 C62 -52 50 -60 34 -64 C30 -46 -4 -30 -50 -32 C-66 -28 -76 -8 -80 18 C-84 30 -91 30 -92 20Z', K.hair);
      fillP('M34 -64 C24 -84 4 -98 -22 -100 C-6 -88 6 -76 8 -58 C18 -58 28 -60 34 -64Z', K.hairL);
      fillP('M-84 -20 C-82 -52 -62 -80 -38 -92 C-52 -74 -64 -50 -68 -24Z', K.hairL);
      at(-72, -66, () => { fillP('M-2 -4 C-14 -40 -40 -44 -46 -26 C-56 -8 -30 8 -2 6Z', K.trim); fillP('M2 -4 C10 -42 40 -48 44 -28 C52 -10 28 8 2 6Z', K.trim); fillP('M-2 2 C-14 -4 -34 -8 -46 -14 C-46 0 -24 8 -2 6Z', K.trimD); fillP('M2 2 C14 -4 32 -8 45 -16 C46 0 24 8 2 6Z', K.trimD); circ(0, 0, 11, K.trimD); circ(-2, -3, 4, K.trim); }, -.5, .92);
    } else {
      fillP('M-88 14 C-104 -50 -76 -92 -40 -104 C-46 -118 -30 -130 -10 -126 C2 -142 34 -146 56 -134 C80 -138 104 -120 102 -94 C116 -84 112 -58 92 -48 C92 -28 90 -10 86 4 C82 -14 78 -30 66 -44 C40 -38 0 -40 -22 -58 C-34 -46 -56 -40 -70 -36 C-76 -18 -76 0 -78 14 C-82 22 -87 22 -88 14Z', K.hair);
      fillP('M-22 -58 C-30 -80 -22 -100 0 -108 C-8 -92 0 -72 22 -62 C6 -54 -12 -54 -22 -58Z', K.hairL);
      fillP('M36 -66 C20 -86 28 -112 54 -116 C44 -100 52 -78 78 -72 C64 -60 46 -60 36 -66Z', K.hairL);
    }
    c.restore();
  }

  glasses(fx) {
    const q = this.shades, y = lerp(-330, -6, E.bounce(clamp(q)));
    at(0, y, () => {
      const L = -34 + fx, R = 36 + fx * .82; line(-90 + fx * .3, -10, L - 20, -8, C.ink, 7); line(L + 20, -8, R - 18, -8, C.ink, 7);
      for (const [x, w] of [[L, 30], [R, 27]]) { c.beginPath(); c.moveTo(x - w, -18); c.lineTo(x + w, -18); c.bezierCurveTo(x + w, 12, x + w * .6, 24, x, 24); c.bezierCurveTo(x - w * .6, 24, x - w, 12, x - w, -18); c.closePath(); c.fillStyle = '#2C2845'; c.fill(); c.save(); c.clip(); poly([x - 14, -24, x + 2, -24, x - 14, 28, x - 30, 28], alpha('#FFFFFF', .3)); c.restore(); }
    }, sin(clamp(1 - q) * 9) * .3 * (1 - clamp(q)));
  }

  drawHat(p, fx) {
    const k = this.hatK, y = lerp(-190, 0, k), d = fx * .25;
    at(d, y - 78, () => { (HATS[this.hat] || HATS.party)(this); }, HATR[this.hat] === undefined ? .16 : HATR[this.hat]);
  }
}
const TAIL = [[-26, -12], [-50, -4], [-68, 22], [-76, 56], [-74, 92], [-62, 124], [-44, 146]];

/* hats sit on the crown: origin = the middle of the brim */
const HATR = { party: .2, pirate: -.05, witch: -.12, crown: .12, chef: .06, phones: 0, cap: 0 };
const HATS = {
  party() { fillP('M-46 6 L2 -112 L52 8 C30 22 -26 22 -46 6Z', C.mus); c.save(); c.clip(p2('M-46 6 L2 -112 L52 8 C30 22 -26 22 -46 6Z')); for (let i = 0; i < 4; i++) line(-70, -4 - i * 34, 80, -34 - i * 34, C.cor, 12); fillP('M22 -120 L60 20 L20 24Z', alpha(C.ink, .12)); c.restore(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; circ(2 + cos(a) * 10, -114 + sin(a) * 10, 8, C.paper); } circ(2, -114, 9, C.cream); },
  pirate() { fillP('M-112 14 C-104 -26 -70 -30 -58 -58 C-40 -96 40 -98 60 -58 C72 -30 104 -28 114 12 C78 -8 40 -2 0 0 C-42 -2 -80 -6 -112 14Z', '#3C3659'); fillP('M-112 14 C-104 -26 -70 -30 -58 -58 L-46 -58 C-60 -26 -92 -18 -98 6Z', '#5A5380'); fillP('M-112 14 C-78 -8 -40 -4 0 -2 C40 -4 78 -8 114 12 C78 0 40 8 0 9 C-42 8 -80 2 -112 14Z', C.mus); at(2, -42, () => { circ(0, -6, 17, C.paper); rr(-10, 4, 20, 13, 4, C.paper); circ(-6, -6, 4.6, '#3C3659'); circ(7, -6, 4.6, '#3C3659'); line(-20, 20, 20, 30, C.paper, 5); line(20, 20, -20, 30, C.paper, 5); }); },
  witch() { ell(0, 4, 118, 22, '#4B3C68'); fillP('M-62 0 C-40 -60 -30 -108 -58 -142 C-22 -136 0 -128 14 -104 C34 -72 50 -30 64 0 C30 12 -30 12 -62 0Z', '#5F4C82'); fillP('M14 -104 C34 -72 50 -30 64 0 C52 6 44 8 34 9 C30 -30 24 -70 14 -104Z', '#4B3C68'); fillP('M-60 -8 C-30 6 34 6 62 -8 L56 -28 C30 -16 -26 -16 -53 -28Z', C.cor); rr(-14, -27, 28, 25, 5, C.mus); rr(-7, -20, 14, 11, 3, C.cor); spark(-22, -64, 10, C.musL); spark(18, -56, 7, C.musL); },
  crown() { fillP('M-62 12 L-72 -58 L-38 -26 L-18 -74 L2 -28 L24 -74 L42 -26 L76 -56 L64 12 C30 24 -28 24 -62 12Z', C.mus); fillP('M-62 12 C-28 24 30 24 64 12 L66 0 C30 12 -30 12 -64 0Z', C.musD); for (const [x, y, r, q] of [[-72, -60, 8, C.cor], [-18, -78, 9, C.teal], [24, -78, 9, C.cor], [76, -58, 8, C.teal]]) circ(x, y, r, q); circ(2, -8, 9, C.cor); circ(-30, -6, 6, C.teal); circ(34, -6, 6, C.teal); },
  chef() { circ(-38, -62, 34, C.paper); circ(40, -60, 34, C.paper); circ(0, -80, 40, C.paper); rr(-56, -52, 112, 62, 10, C.paper); line(-24, -40, -24, -12, C.sand, 5); line(4, -42, 4, -12, C.sand, 5); line(32, -40, 32, -12, C.sand, 5); rr(-60, -12, 120, 24, 11, C.cream); },
  phones(k) { c.beginPath(); c.ellipse(-2, 72, 97, 104, 0, PI * 1.04, PI * 1.96); c.strokeStyle = '#3C3659'; c.lineWidth = 15; c.lineCap = 'round'; c.stroke(); rr(-118, 54, 34, 62, 16, C.mus); rr(-124, 60, 18, 50, 9, C.musD); rr(84, 58, 24, 54, 12, C.mus); },
  cap() { fillP('M-72 6 C-76 -58 -40 -78 0 -78 C44 -78 76 -54 74 6Z', C.teal); fillP('M40 2 C80 -8 128 0 134 14 C104 18 70 20 38 14Z', C.tealD); circ(0, -80, 8, C.tealD); }
};
