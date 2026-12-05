/* ─────────────────────────────────────────────────────────────────────────────
   <chubby-person who="boy|cashier">  ·  reusable 2D SVG kid/adult rig (cashier = a man with a beard) (same engine family as <chubby-dodo>)
   API: setMood(calm|happy|think|sad|surprised)  lookAt(x,y|null)  talk(sec)  setAudioLevel(v)
        wave() nod() shake() hop() walk(sec) point() give() reach() cheer() emit(type,n)
   Every part is a nested <g> with a fixed pivot (viewBox 0 0 400 620). Springs everywhere;
   idle: random blinks, eye saccades / pointer tracking, breathing, sway, hair follow-through.
   Tick with ChubbyPerson.tick(dt, t) once per frame.
   ──────────────────────────────────────────────────────────────────────────── */
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bell = p => Math.sin(clamp(p, 0, 1) * Math.PI);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const env = (p, a = .15, b = .2) => Math.min(1, p / a, (1 - p) / b);
  class Spring { constructor(v, k = 170, d = 18) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
    step(dt) { const a = this.k * (this.t - this.v) - this.d * this.vel; this.vel += a * dt; this.v += this.vel * dt; return this.v; } }

  const LOOKS = {
    boy: { skin: '#FFD9BF', skinLight: '#FFEBDD', skinDark: '#EDB08F', hair: '#7A4A2B', hairLight: '#A86E45', top: '#3D7BE0', topLight: '#7FB0FF', topDark: '#2B5BB0',
      pants: '#46527E', shoe: '#E5484D', shoeSole: '#FFFFFF', blush: '#FF8F8F', brow: '#5A341C' },
    cashier: { skin: '#FFDCC6', skinLight: '#FFEEE2', skinDark: '#EFB596', hair: '#5A3A24', hairLight: '#86603F', top: '#2FA54F', topLight: '#7FD68F', topDark: '#1E7A39',
      pants: '#3A3F5C', shoe: '#3A2B5C', shoeSole: '#FFFFFF', blush: '#FF9F8F', brow: '#3E2616' },
  };
  const MOODS = {
    calm:      { eye: 'open',  mouth: 0,   smile: .5, brow: 0,   browY: 0,   tilt: 0,  blush: .5, eyeScale: 1,    arm: 0,  breath: .3 },
    happy:     { eye: 'happy', mouth: .35, smile: 1,  brow: -4,  browY: -4,  tilt: -5, blush: 1,  eyeScale: 1,    arm: 6,  breath: .38 },
    think:     { eye: 'open',  mouth: 0,   smile: .1, brow: -10, browY: -6,  tilt: 9,  blush: .4, eyeScale: 1,    arm: 0,  breath: .3 },
    sad:       { eye: 'open',  mouth: 0,   smile: -.6, brow: -16, browY: 2,  tilt: 6,  blush: .1, eyeScale: 1.05, arm: -4, breath: .25 },
    surprised: { eye: 'open',  mouth: .5,  smile: 0,  brow: -6,  browY: -12, tilt: 0,  blush: .4, eyeScale: 1.2,  arm: 14, breath: .5 },
  };
  const VB = [-40, -50, 480, 690];
  const P = { upper: [200, 590], head: [200, 300], armL: [100, 334], armR: [300, 334], eyeL: [155, 196], eyeR: [245, 196], tuft: [206, 60] };
  const HEAD = 'M200 62C290 62 328 120 328 186C328 256 276 300 200 300C124 300 72 256 72 186C72 120 110 62 200 62Z';
  const BODY = 'M200 282C272 282 306 326 308 398C310 470 272 506 200 506C128 506 90 470 92 398C94 326 128 282 200 282Z';
  const ARM = 'M118 318C98 322 88 348 90 384C92 414 96 436 104 450L132 448C136 424 138 392 138 362C138 336 132 314 118 318Z';
  const SHAPES = { heart: 'M0 9C-15 -2 -14 -18 0 -10C14 -18 15 -2 0 9Z', star: 'M0 -14L4 -4L15 -4L6 3L9 14L0 7L-9 14L-6 3L-15 -4L-4 -4Z', note: 'M-6 10A6 5 0 1 1 0 6V-14L12 -10V-4L4 -7V9A6 5 0 0 1 -6 10Z' };
  const FXC = { heart: '#FF5C8A', star: '#FFC93C', note: '#3A2B5C' };
  const all = new Set(); let uid = 0; const pointer = { x: 0, y: 0, time: -99 };
  addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.time = performance.now() / 1000; }, { passive: true });

  class ChubbyPerson extends HTMLElement {
    static get observedAttributes() { return ['mood']; }
    constructor() { super(); this._mood = 'calm'; this._acts = []; this._parts = []; this._forced = null; this._audio = 0; this._talkUntil = 0;
      this._blinkAt = rnd(1, 3); this._blinkT = -1; this._double = false; this._sac = [0, 0]; this._sacAt = 0; this._breath = rnd(0, 6); this._prevHA = 0; this.live = true;
      const S = (v, k, d) => new Spring(v, k, d);
      this.s = { lookX: S(0, 220, 22), lookY: S(0, 220, 22), mouth: S(0, 700, 32), smile: S(.5, 160, 18), tilt: S(0, 120, 14), blush: S(.5, 60, 14),
        happy: S(0, 220, 22), brow: S(0, 180, 16), browY: S(0, 180, 16), eyeScale: S(1, 260, 14), armL: S(0, 170, 12), armR: S(0, 170, 12),
        elbowL: S(0, 170, 12), elbowR: S(0, 170, 12), squash: S(0, 320, 13), hairFT: S(0, 90, 6) }; }
    connectedCallback() { if (!this._svg) this._build(); this.setMood(this.getAttribute('mood') || 'calm'); all.add(this); }
    disconnectedCallback() { all.delete(this); }
    attributeChangedCallback(n, o, v) { if (this._svg && o !== v) this.setMood(v); }
    _build() {
      const who = this.getAttribute('who') || 'boy', L = LOOKS[who] || LOOKS.boy, p = 'pp' + (++uid);
      const grad = (id, a, b, c) => `<radialGradient id="${p}${id}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
      const ln = `stroke="${L.topDark}" stroke-width="4" stroke-linejoin="round"`;
      const leg = (x, cls) => `<g class="${cls}"><path d="M${x - 22} 470h44v96h-44z" fill="${L.pants}"/><path d="M${x - 22} 470h44v24h-44z" fill="#000" opacity=".12"/>
        <path d="M${x - 34} 590C${x - 36} 572 ${x - 22} 562 ${x} 562C${x + 24} 562 ${x + 40} 572 ${x + 38} 590Z" fill="${L.shoe}"/><path d="M${x - 36} 588H${x + 40}" stroke="${L.shoeSole}" stroke-width="7" stroke-linecap="round"/></g>`;
      const arm = (cls, mirror) => `<g class="${cls}"><g transform="${mirror ? 'translate(400 0) scale(-1 1) ' : ''}translate(-18 0)">
        <path d="${ARM}" fill="url(#${p}t)" ${ln}/><path d="M98 436 Q118 446 134 440" stroke="${L.topDark}" stroke-width="7" fill="none" stroke-linecap="round"/>
        <circle cx="118" cy="460" r="21" fill="${L.skin}" stroke="${L.skinDark}" stroke-width="4"/></g></g>`;
      const eye = cls => `<g class="${cls}"><g class="eo"><ellipse rx="17" ry="22" fill="#2B2140"/><g class="pu"><circle cx="-5" cy="-8" r="6.5" fill="#fff"/><circle cx="6" cy="7" r="3" fill="#fff" opacity=".9"/></g></g>
        <path class="eh" d="M-18 6Q0 -16 18 6" fill="none" stroke="#2B2140" stroke-width="7" stroke-linecap="round" opacity="0"/></g>`;
      const hairBack = '';
      /* the cashier is a man: short hair and sideburns under the cap, a short beard and a moustache */
      const beard = who === 'cashier'
        ? `<path d="M90 206C92 270 140 316 200 316C260 316 308 270 310 206C298 248 272 276 240 284Q200 296 160 284C128 276 102 248 90 206Z" fill="${L.hair}"/>
           <path d="M150 300Q200 314 250 300" stroke="${L.hairLight}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>
           <path d="M168 248Q184 232 200 241Q216 232 232 248Q216 253 200 247Q184 253 168 248Z" fill="${L.hair}"/>` : '';
      const hairFront = who === 'cashier'
        ? `<path d="M78 170C76 104 132 70 200 70C268 70 324 104 322 170C314 150 304 136 294 128C258 116 142 116 106 128C96 136 86 150 78 170Z" fill="${L.hair}"/>
           <path d="M80 150C82 176 88 196 98 212L106 190C102 176 100 160 100 146Z" fill="${L.hair}"/><path d="M320 150C318 176 312 196 302 212L294 190C298 176 300 160 300 146Z" fill="${L.hair}"/>
           <g class="cap"><path d="M86 120C96 60 150 34 200 34C252 34 304 60 314 120C270 102 236 96 200 96C164 96 130 102 86 120Z" fill="${L.top}" stroke="${L.topDark}" stroke-width="4"/>
           <path d="M96 116C150 134 250 134 304 116C292 146 108 146 96 116Z" fill="${L.topDark}"/><circle cx="200" cy="66" r="15" fill="#E5323B" stroke="#fff" stroke-width="4"/></g>`
        : `<path d="M74 176C66 92 128 50 200 52C276 54 336 94 326 176C312 142 290 124 262 120C250 142 222 148 196 138C170 152 132 152 110 134C96 148 84 162 74 176Z" fill="${L.hair}"/>
           <path d="M118 96C148 72 190 64 226 68" stroke="${L.hairLight}" stroke-width="9" fill="none" stroke-linecap="round" opacity=".7"/>
           <g class="tuft"><path d="M196 64C184 30 204 8 230 14C212 22 210 40 216 62Z" fill="${L.hair}"/><path d="M206 62C206 40 222 26 244 30C226 36 222 48 222 64Z" fill="${L.hairLight}"/></g>`;
      const chest = who === 'cashier'
        ? `<path d="M164 292L200 330L236 292" fill="none" stroke="${L.topDark}" stroke-width="6" stroke-linejoin="round"/><rect x="222" y="350" width="62" height="34" rx="8" fill="#fff" stroke="${L.topDark}" stroke-width="4"/><path d="M232 362H272M232 372H258" stroke="#E5323B" stroke-width="5" stroke-linecap="round"/>`
        : `<path d="M150 290C160 330 240 330 250 290" fill="none" stroke="${L.topDark}" stroke-width="6"/><path d="M182 322V360M218 322V360" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="182" cy="364" r="5" fill="#fff"/><circle cx="218" cy="364" r="5" fill="#fff"/>
           <path d="M140 420H260Q262 460 250 470H150Q138 460 140 420Z" fill="${L.topDark}" opacity=".55"/>`;
      this.innerHTML = `<svg viewBox="${VB.join(' ')}" aria-hidden="true" overflow="visible"><defs>${grad('h', L.skinLight, L.skin, L.skinDark)}${grad('t', L.topLight, L.top, L.topDark)}</defs>
        <ellipse class="shadow" cx="200" cy="594" rx="120" ry="14" fill="#2a1f45" opacity=".18"/>
        <g class="root">${leg(173, 'legL')}${leg(227, 'legR')}
          <g class="upper">
            <path d="${BODY}" fill="url(#${p}t)" ${ln}/>${chest}${arm('armL')}${arm('armR', 1)}
            <path d="M120 340C130 316 152 300 176 294" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".3"/>
            <g class="head">${hairBack}
              <circle cx="74" cy="196" r="24" fill="${L.skin}" stroke="${L.skinDark}" stroke-width="4"/><circle cx="326" cy="196" r="24" fill="${L.skin}" stroke="${L.skinDark}" stroke-width="4"/>
              <path d="${HEAD}" fill="url(#${p}h)" stroke="${L.skinDark}" stroke-width="4"/>
              <ellipse class="ck" cx="124" cy="236" rx="24" ry="14" fill="${L.blush}"/><ellipse class="ck" cx="276" cy="236" rx="24" ry="14" fill="${L.blush}"/>
              ${eye('eyeL')}${eye('eyeR')}
              <path class="browL" d="M-18 2Q0 -8 18 2" fill="none" stroke="${L.brow}" stroke-width="${who === 'cashier' ? 11 : 8}" stroke-linecap="round"/>
              <path class="browR" d="M-18 2Q0 -8 18 2" fill="none" stroke="${L.brow}" stroke-width="${who === 'cashier' ? 11 : 8}" stroke-linecap="round"/>
              <ellipse cx="200" cy="226" rx="10" ry="7" fill="${L.skinDark}"/><ellipse cx="197" cy="223" rx="4" ry="2.5" fill="#fff" opacity=".6"/>
              ${beard}
              <path class="mouth" fill="#7A2E3A" stroke="#5A1E2A" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
              <ellipse class="tongue" cx="200" cy="262" rx="11" ry="1" fill="#FF7E8E"/>
              ${hairFront}
            </g></g></g><g class="fx"></g></svg>`;
      const q = s => this.querySelector(s), qa = s => [...this.querySelectorAll(s)];
      this._svg = q('svg');
      this.g = { root: q('.root'), upper: q('.upper'), head: q('.head'), armL: q('.armL'), armR: q('.armR'), legL: q('.legL'), legR: q('.legR'), shadow: q('.shadow'),
        eyes: [q('.eyeL'), q('.eyeR')], opens: qa('.eo'), happys: qa('.eh'), pupils: qa('.pu'), brows: [q('.browL'), q('.browR')], cheeks: qa('.ck'),
        mouth: q('.mouth'), tongue: q('.tongue'), tuft: q('.tuft'), fx: q('.fx') };
    }
    setMood(m) { if (MOODS[m]) this._mood = m; }
    get mood() { return this._mood; }
    lookAt(x, y) { this._forced = x == null ? null : [clamp(x, -1, 1), clamp(y || 0, -1, 1)]; }
    setAudioLevel(v) { this._audio = clamp(v, 0, 1); }
    talk(sec = 1) { this._talkUntil = performance.now() / 1000 + sec; }
    _act(dur, fn) { const a = { t: 0, dur, fn }; this._acts.push(a); return new Promise(r => (a.done = r)); }
    wave(sec = 1.8) { return this._act(sec, (p, c, t) => { const e = env(p); c.armR = (150 + Math.sin(t * 14) * 22) * e; c.elbowR = 0; c.happy = e; c.mouth = .3 * e; c.tilt = -6 * e; }); }
    nod() { return this._act(.8, (p, c, t) => { const e = env(p, .1, .3); c.headY = Math.sin(t * 18) * 9 * e; c.happy = e; }); }
    shake() { return this._act(.9, (p, c, t) => { const e = env(p, .1, .3); c.headRot = Math.sin(t * 28) * 12 * e; c.lookX = Math.sin(t * 28) * .4; c.lookY = 0; }); }
    hop(h = 70) { return this._act(.85, (p, c) => { if (p < .2) c.squash = .5; else if (p < .66) { const q = (p - .2) / .46; c.lift = Math.sin(q * Math.PI) * h; c.squash = -.4 * (1 - q); c.armL = c.armR = 60 * bell(q); } else if (p < .78) c.squash = .45; }); }
    cheer() { return this._act(1.3, (p, c) => { const e = env(p, .12, .2); if (p > .15 && p < .6) { const q = (p - .15) / .45; c.lift = Math.sin(q * Math.PI) * 90; } c.armL = c.armR = 160 * e; c.happy = e; c.mouth = .8 * e; if (p > .3 && !this._ch) { this._ch = 1; this.emit('star', 7); } if (p > .9) this._ch = 0; }); }
    walk(sec = 2) { return this._act(sec, (p, c, t) => { const e = env(p, .06, .1), ph = t * Math.PI * 2 * 2.2, s = Math.sin(ph);
      c.legL = Math.max(0, s) * 22 * e; c.legR = Math.max(0, -s) * 22 * e; c.lift = Math.abs(s) * 8 * e; c.sway = s * 2.5 * e; c.armL = s * 22 * e; c.armR = -s * 22 * e; }); }
    point(sec = 1.6) { return this._act(sec, (p, c) => { const e = env(p, .15, .2); c.armR = 95 * e; c.elbowR = 0; c.tilt = 4 * e; }); }
    give(sec = 1.4) { return this._act(sec, (p, c) => { const e = env(p, .2, .25); c.armL = 80 * e; c.armR = 80 * e; c.mouth = .2 * e; c.happy = e; }); }
    reach(side = 'L', sec = 1.4) { return this._act(sec, (p, c) => { const e = env(p, .2, .25); c['arm' + side] = 75 * e; }); }
    emit(type, n = 1, at) { const [ox, oy] = at || [200, 40];
      for (let i = 0; i < n; i++) { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('d', SHAPES[type]); el.setAttribute('fill', FXC[type]); this.g.fx.appendChild(el);
        const a = rnd(-2.4, -.7), sp = rnd(140, 300); this._parts.push({ el, x: ox + rnd(-30, 30), y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: rnd(-30, 30), vr: rnd(-160, 160), life: 0, max: rnd(1, 1.5), s: rnd(.9, 1.5), g: type === 'star' ? 420 : -40 }); } }
    _rectC() { const now = performance.now() / 1000; if (!this._r || now - this._rAt > .3) { this._r = this._svg.getBoundingClientRect(); this._rAt = now; }
      const r = this._r; return [r.left + r.width * (200 - VB[0]) / VB[2], r.top + r.height * (196 - VB[1]) / VB[3], r.width]; }
    _update(dt, t) {
      if (!this.g) return; const s = this.s, M = MOODS[this._mood], g = this.g;
      const c = { lift: 0, squash: 0, headRot: 0, headY: 0, armL: 0, armR: 0, elbowL: 0, elbowR: 0, legL: 0, legR: 0, sway: 0, mouth: 0, tilt: 0, happy: 0, lookX: null, lookY: null };
      this._acts = this._acts.filter(a => { a.t += dt; const p = clamp(a.t / a.dur, 0, 1); a.fn(p, c, a.t); if (p >= 1) { a.done && a.done(); return false; } return true; });
      let lx, ly;
      if (c.lookX != null) { lx = c.lookX; ly = c.lookY; } else if (this._forced) [lx, ly] = this._forced;
      else if (t - pointer.time < 2.5 && pointer.time > 0) { const [ex, ey, w] = this._rectC(); lx = clamp((pointer.x - ex) / (w * 1.4), -1, 1); ly = clamp((pointer.y - ey) / (w * 1.2), -1, 1); }
      else { if (t > this._sacAt) { this._sac = Math.random() < .35 ? [0, 0] : [rnd(-.7, .7), rnd(-.4, .4)]; this._sacAt = t + rnd(.7, 2.6); } [lx, ly] = this._sac; }
      s.lookX.t = lx; s.lookY.t = ly;
      if (t > this._blinkAt && this._blinkT < 0) { this._blinkT = 0; this._double = Math.random() < .2; }
      let blink = 0; if (this._blinkT >= 0) { this._blinkT += dt; const p = this._blinkT / .15; blink = bell(p);
        if (p >= 1) { if (this._double) { this._double = false; this._blinkT = 0; } else { this._blinkT = -1; this._blinkAt = t + rnd(1.8, 5.2); } } }
      let mt = Math.max(M.mouth, c.mouth, this._audio * 1.1);
      if (t < this._talkUntil) mt = Math.max(mt, .1 + .7 * Math.abs(Math.sin(t * 14)) * (.55 + .45 * Math.sin(t * 5.3)));
      s.mouth.t = clamp(mt, 0, 1); s.smile.t = M.smile + c.happy * .5; s.tilt.t = M.tilt + c.tilt; s.blush.t = M.blush; s.happy.t = Math.max(M.eye === 'happy' ? 1 : 0, c.happy);
      s.brow.t = M.brow; s.browY.t = M.browY; s.eyeScale.t = M.eyeScale; s.armL.t = M.arm + c.armL; s.armR.t = M.arm + c.armR; s.squash.t = c.squash;
      for (const k in s) s[k].step(dt);
      this._breath += dt * Math.PI * 2 * M.breath; const br = Math.sin(this._breath);
      const sway = c.sway + Math.sin(t * .8 + this._breath * .1) * 1;
      const headA = s.tilt.v + c.headRot + sway * .5 + s.lookX.v * 4; s.hairFT.vel -= (headA - this._prevHA) * 9; this._prevHA = headA;
      const sq = s.squash.v, sx = 1 + sq * .12 + br * .006, sy = 1 - sq * .12 + br * .012, [ux, uy] = P.upper;
      g.root.setAttribute('transform', `translate(0 ${(-c.lift).toFixed(2)})`);
      g.shadow.setAttribute('transform', `translate(200 594) scale(${(1 - c.lift / 400).toFixed(3)} 1) translate(-200 -594)`);
      g.upper.setAttribute('transform', `rotate(${sway.toFixed(2)} ${ux} ${uy}) translate(${ux} ${uy}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-ux} ${-uy})`);
      g.head.setAttribute('transform', `rotate(${headA.toFixed(2)} ${P.head[0]} ${P.head[1]}) translate(${(s.lookX.v * 6).toFixed(2)} ${(c.headY + br * 2 + s.lookY.v * 4).toFixed(2)})`);
      if (g.tuft) g.tuft.setAttribute('transform', `rotate(${(s.hairFT.v + Math.sin(t * 2.4) * 3).toFixed(2)} ${P.tuft[0]} ${P.tuft[1]})`);
      g.armL.setAttribute('transform', `rotate(${s.armL.v.toFixed(2)} ${P.armL[0]} ${P.armL[1]})`);
      g.armR.setAttribute('transform', `rotate(${(-s.armR.v).toFixed(2)} ${P.armR[0]} ${P.armR[1]})`);
      g.legL.setAttribute('transform', `translate(0 ${(-c.legL).toFixed(2)})`); g.legR.setAttribute('transform', `translate(0 ${(-c.legR).toFixed(2)})`);
      const hap = clamp(s.happy.v, 0, 1), es = s.eyeScale.v;
      g.eyes.forEach((e, i) => { const [x, y] = i ? P.eyeR : P.eyeL; e.setAttribute('transform', `translate(${x} ${y}) scale(${es.toFixed(3)} ${(es * (1 - blink * .92)).toFixed(3)})`); });
      g.opens.forEach(e => e.setAttribute('opacity', (1 - hap).toFixed(3))); g.happys.forEach(e => e.setAttribute('opacity', hap.toFixed(3)));
      g.pupils.forEach(e => e.setAttribute('transform', `translate(${(s.lookX.v * 5).toFixed(2)} ${(s.lookY.v * 5).toFixed(2)})`));
      g.brows.forEach((e, i) => { const [x, y] = i ? P.eyeR : P.eyeL; e.setAttribute('transform', `translate(${x} ${(y - 46 + s.browY.v).toFixed(2)}) rotate(${((i ? -1 : 1) * s.brow.v).toFixed(2)})`); });
      g.cheeks.forEach(e => e.setAttribute('opacity', clamp(s.blush.v * .55, 0, .85).toFixed(3)));
      const m = clamp(s.mouth.v, 0, 1.2), sm = s.smile.v;
      if (m < .06) { const d = 250 + sm * 14; g.mouth.setAttribute('d', `M180 250Q200 ${d.toFixed(1)} 220 250`); g.mouth.setAttribute('fill', 'none'); g.mouth.setAttribute('stroke-width', '6'); g.tongue.setAttribute('ry', 1); }
      else { const w = 18 + m * 8, top = 246 - Math.max(0, sm) * 2, bot = top + 10 + m * 34;
        g.mouth.setAttribute('d', `M${200 - w} ${top}Q200 ${top + 4 - sm * 2} ${200 + w} ${top}Q${200 + w * .8} ${bot} 200 ${bot}Q${200 - w * .8} ${bot} ${200 - w} ${top}Z`);
        g.mouth.setAttribute('fill', '#7A2E3A'); g.mouth.setAttribute('stroke-width', '4'); g.tongue.setAttribute('cy', (bot - 8).toFixed(1)); g.tongue.setAttribute('ry', (2 + m * 6).toFixed(1)); }
      this._parts = this._parts.filter(q => { q.life += dt; const k = q.life / q.max; if (k >= 1) { q.el.remove(); return false; }
        q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt;
        q.el.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${q.r.toFixed(1)}) scale(${(q.s * Math.min(1, k * 6)).toFixed(3)})`);
        q.el.setAttribute('opacity', (k > .7 ? (1 - k) / .3 : 1).toFixed(3)); return true; });
    }
    static tick(dt, t) { all.forEach(d => { if (d.live && !d.hasAttribute('paused')) d._update(dt, t); }); }
  }
  ChubbyPerson.MOODS = MOODS; ChubbyPerson.LOOKS = LOOKS;
  window.ChubbyPerson = ChubbyPerson; customElements.define('chubby-person', ChubbyPerson);
})();
