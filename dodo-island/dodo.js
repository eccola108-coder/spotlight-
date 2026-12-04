/* ─────────────────────────────────────────────────────────────────────────────
   <chubby-dodo>  ·  reusable 2D SVG character rig (no dependencies)

   Attributes:  mood="calm|happy|alert|curious|angry|sleepy|love|sad"
                morph="classic|sunset|mint|chick"   paused   (boolean)
   API:         setMood(m) setMorph(m) lookAt(x,y|null) setAudioLevel(0..1)
                hop() wave() dance(sec) shake() nod() cheer() think() walk(sec) munch(sec) highlight(part)
                flap() poke() talk(sec) emit(type,n)   type = heart|star|dot|note|poof
   Rig:         every part is a nested <g> with a fixed pivot (viewBox 0 0 500 600).
                Springs drive every channel, so motion overshoots and settles.
                Idle life: random blinks (+20 % double blinks), eye saccades or
                pointer tracking, breathing, sway, crest + tail follow-through.
   Ticker:      call ChubbyDodo.tick(dt, t) once per frame (or ChubbyDodo.autoTick()).
   ──────────────────────────────────────────────────────────────────────────── */
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const bell = p => Math.sin(clamp(p, 0, 1) * Math.PI);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const env = (p, a = 0.15, b = 0.2) => Math.min(1, p / a, (1 - p) / b);

  class Spring {
    constructor(v, k = 170, d = 18) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
    step(dt) { const a = this.k * (this.t - this.v) - this.d * this.vel; this.vel += a * dt; this.v += this.vel * dt; return this.v; }
  }

  const BASE = {
    body: '#93A1D1', bodyLight: '#C9D2F5', bodyDark: '#6672A8', belly: '#F1ECFC', bellyShade: '#D5CDEE',
    line: '#3A2B5C', beak: '#FFD66B', beakLight: '#FFF4C4', beakTip: '#A9D46F', beakDark: '#D9A133',
    leg: '#FFB547', legDark: '#DD8424', tail: '#FFF9EF', tailShade: '#E6D6BE', iris: '#3A2B5C',
    blush: '#FF8FAB', mouth: '#6E2547', tongue: '#FF7E95',
  };
  const MORPHS = {
    classic: {},
    sunset: { body: '#F3A486', bodyLight: '#FFD6BF', bodyDark: '#C4735A', belly: '#FFF3EA', bellyShade: '#F4D3C1' },
    mint: { body: '#7ACDB4', bodyLight: '#BDEFE0', bodyDark: '#45987F', belly: '#F0FCF7', bellyShade: '#C6EADD' },
    chick: { body: '#FFD978', bodyLight: '#FFF1BF', bodyDark: '#E2AA3E', belly: '#FFFAE8', bellyShade: '#F6E2A6', blush: '#FF9C8A' },
  };
  /* crest: extra feather angle (+ = droop), spread: fan width, lid: angry/sad lid amount, lidA: lid tilt,
     brow: brow tilt (+ = angry), wing: resting wing lift, breath: breathing rate (Hz) */
  const MOODS = {
    calm:    { crest: 0,   spread: 1,    eye: 'open',   lid: 0,   lidA: 0,   mouth: 0,   puff: 0,    stretch: 0,     blush: .45, eyeScale: 1,    tilt: 0,  brow: 0,   wing: 0,   breath: .28 },
    happy:   { crest: -6,  spread: 1.15, eye: 'happy',  lid: 0,   lidA: 0,   mouth: .35, puff: .15,  stretch: .01,   blush: 1,   eyeScale: 1,    tilt: -6, brow: -6,  wing: 12,  breath: .38 },
    alert:   { crest: -16, spread: .7,   eye: 'open',   lid: 0,   lidA: 0,   mouth: .05, puff: -.15, stretch: .045,  blush: .2,  eyeScale: 1.18, tilt: 0,  brow: -14, wing: 20,  breath: .5 },
    curious: { crest: -4,  spread: .9,   eye: 'open',   lid: 0,   lidA: 0,   mouth: 0,   puff: 0,    stretch: .02,   blush: .45, eyeScale: 1.08, tilt: 12, brow: -9,  wing: 4,   breath: .34 },
    angry:   { crest: 30,  spread: .55,  eye: 'open',   lid: .55, lidA: 16,  mouth: .12, puff: .35,  stretch: -.02,  blush: 0,   eyeScale: .92,  tilt: 0,  brow: 24,  wing: -6,  breath: .7 },
    sleepy:  { crest: 24,  spread: 1.3,  eye: 'closed', lid: 0,   lidA: 0,   mouth: 0,   puff: .9,   stretch: -.03,  blush: .6,  eyeScale: 1,    tilt: 9,  brow: 6,   wing: -4,  breath: .18 },
    love:    { crest: -4,  spread: 1.1,  eye: 'happy',  lid: 0,   lidA: 0,   mouth: .2,  puff: .2,   stretch: .01,   blush: 1.4, eyeScale: 1,    tilt: -9, brow: -4,  wing: 8,   breath: .4 },
    sad:     { crest: 28,  spread: .8,   eye: 'open',   lid: .35, lidA: -14, mouth: 0,   puff: -.1,  stretch: -.03,  blush: .1,  eyeScale: 1.05, tilt: 6,  brow: -20, wing: -8,  breath: .25 },
  };

  /* geometry, viewBox 0 0 500 600 (rendered with padding so raised wings / particles are never cropped) */
  const VB = [-40, -70, 580, 690];
  const PIVOT = { ground: [250, 594], upper: [250, 580], head: [250, 305], crest: [250, 74], tail: [398, 404],
    wingL: [112, 346], wingR: [388, 346], eyeL: [200, 176], eyeR: [300, 176], browL: [200, 118], browR: [300, 118] };
  const HEAD = 'M250 58C350 58 402 124 402 198C402 272 336 320 250 320C164 320 98 272 98 198C98 124 150 58 250 58Z';
  const BODY = 'M250 248C354 248 432 320 430 410C428 502 352 562 250 562C148 562 72 502 70 410C68 320 146 248 250 248Z';
  const BELLY = 'M250 330C320 330 372 390 368 452C364 512 314 542 250 542C186 542 136 512 132 452C128 390 180 330 250 330Z';
  const WING = 'M118 338C84 350 62 398 70 446C74 470 92 482 108 474C116 488 134 486 138 472C150 478 162 466 156 448C166 420 160 372 146 350C138 338 128 334 118 338Z';
  const BEAK = 'M192 224C190 194 310 194 308 224C310 254 292 280 270 294C262 300 258 312 250 318C242 312 238 300 230 294C208 280 190 254 192 224Z';
  const JAW = 'M216 270C228 300 272 300 284 270C286 298 272 318 250 320C228 318 214 298 216 270Z';
  const LEG = 'M194 498Q194 490 209 490Q224 490 224 498L224 574L194 574Z';
  const FOOT = 'M164 592C160 576 178 568 194 570L224 570C242 568 258 576 254 592Q209 600 164 592Z';
  const FEATHER = 'M0 6C-18 -16 -16 -52 4 -74C2 -60 16 -46 13 -28C11 -14 7 -4 0 6Z';
  const SHAPES = {
    heart: 'M0 9C-15 -2 -14 -18 0 -10C14 -18 15 -2 0 9Z',
    star: 'M0 -14L4 -4L15 -4L6 3L9 14L0 7L-9 14L-6 3L-15 -4L-4 -4Z',
    dot: 'M0 -7A7 7 0 1 1 0 7A7 7 0 1 1 0 -7Z',
    note: 'M-6 10A6 5 0 1 1 0 6V-14L12 -10V-4L4 -7V9A6 5 0 0 1 -6 10Z',
    poof: 'M0 -12A12 12 0 1 1 0 12A12 12 0 1 1 0 -12Z',
  };
  const FX_COLORS = { heart: '#FF5C8A', star: '#FFC93C', dot: '#FFFFFF', note: '#3A2B5C', poof: '#FFFFFF' };

  const all = new Set();
  let uid = 0;
  const pointer = { x: 0, y: 0, time: -99 };
  if (typeof window !== 'undefined') {
    const mv = e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.time = performance.now() / 1000; };
    window.addEventListener('pointermove', mv, { passive: true });
    window.addEventListener('pointerdown', mv, { passive: true });
  }

  class ChubbyDodo extends HTMLElement {
    static get observedAttributes() { return ['mood', 'morph']; }
    constructor() {
      super();
      this._mood = 'calm'; this._acts = []; this._parts = []; this._forced = null; this._audio = 0; this._talkUntil = 0;
      this._blinkAt = rnd(1, 3); this._blinkT = -1; this._double = false; this._sac = [0, 0]; this._sacAt = 0;
      this._breath = 0; this._prevHA = 0; this._prevLift = 0; this._rectAt = -1; this._rect = null; this.live = true;
      const S = (v, k, d) => new Spring(v, k, d);
      this.s = {
        lookX: S(0, 220, 22), lookY: S(0, 220, 22), mouth: S(0, 700, 32), crest: S(0, 160, 10), crestFT: S(0, 95, 6),
        tailFT: S(0, 80, 6), spread: S(1, 140, 14), tilt: S(0, 120, 14), puff: S(0, 90, 12), stretch: S(0, 160, 14),
        blush: S(.45, 60, 14), lid: S(0, 200, 20), lidA: S(0, 200, 20), happy: S(0, 220, 22), closed: S(0, 200, 22),
        brow: S(0, 180, 16), eyeScale: S(1, 260, 14), wingL: S(0, 190, 11), wingR: S(0, 190, 11), squash: S(0, 320, 13),
        browY: S(0, 200, 18),
      };
    }
    connectedCallback() {
      if (!this._svg) this._build();
      this.setMorph(this.getAttribute('morph') || 'classic', true);
      this.setMood(this.getAttribute('mood') || 'calm', true);
      all.add(this);
    }
    disconnectedCallback() { all.delete(this); }
    attributeChangedCallback(n, o, v) {
      if (!this._svg || o === v) return;
      if (n === 'mood') this.setMood(v); else if (n === 'morph') this.setMorph(v);
    }

    _build() {
      const p = 'dodo' + (++uid);
      const f = k => `style="fill:var(--d-${k})"`;
      const sc = k => `style="stop-color:var(--d-${k})"`;
      const grad = id => `<radialGradient id="${p}${id}" cx="36%" cy="28%" r="80%"><stop offset="0" ${sc('bodyLight')}/><stop offset=".55" ${sc('body')}/><stop offset="1" ${sc('bodyDark')}/></radialGradient>`;
      const leg = side => {
        const dx = side === 'R' ? 82 : 0;
        return `<g class="leg${side}"><g transform="translate(${dx} 0)"><path d="${LEG}" style="fill:var(--d-leg);stroke:var(--d-legDark);stroke-width:4"/>
          <path d="${FOOT}" style="fill:var(--d-leg);stroke:var(--d-legDark);stroke-width:4;stroke-linejoin:round"/>
          <path d="M190 582v9M228 582v9" style="stroke:var(--d-legDark);stroke-width:4;stroke-linecap:round"/></g></g>`;
      };
      const wing = side => `<g class="wing${side}"><g ${side === 'R' ? 'transform="translate(500 0) scale(-1 1)"' : ''}>
          <path d="${WING}" fill="url(#${p}w)" style="stroke:var(--d-bodyDark);stroke-width:4;stroke-linejoin:round"/>
          <path d="M98 452q6 12 10 22M124 456q5 10 14 16" fill="none" style="stroke:var(--d-bodyDark);stroke-width:3.5;stroke-linecap:round;opacity:.7"/>
          <path d="M98 372c-10 18-14 40-10 62" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/></g></g>`;
      const eye = side => {
        const [cx, cy] = PIVOT['eye' + side];
        return `<g class="eye${side}" transform="translate(${cx} ${cy})"><g class="eyeOpen" clip-path="url(#${p}ec)">
            <ellipse rx="34" ry="38" fill="#fff"/>
            <g class="iris"><circle r="22" ${f('iris')}/><circle r="12" fill="#150d24"/><circle cx="-8" cy="-9" r="7" fill="#fff"/><circle cx="8" cy="7" r="3.2" fill="#fff" opacity=".9"/></g>
            <g class="lidG"><path class="lid" ${f('body')}/></g>
            <ellipse rx="34" ry="38" fill="none" style="stroke:var(--d-line);stroke-width:4"/></g>
          <path class="eyeHappy" d="M-24 8Q0 -22 24 8" fill="none" style="stroke:var(--d-line);stroke-width:8;stroke-linecap:round" opacity="0"/>
          <path class="eyeClosed" d="M-24 -2Q0 18 24 -2" fill="none" style="stroke:var(--d-line);stroke-width:8;stroke-linecap:round" opacity="0"/></g>`;
      };
      const feathers = [-30, 0, 30].map((a, i) => `<g class="fth" data-a="${a}"><path d="${FEATHER}" transform="scale(${i === 1 ? 1.18 : .92})"
            style="fill:var(--d-tail);stroke:var(--d-tailShade);stroke-width:3.5;stroke-linejoin:round"/></g>`).join('');
      this.innerHTML = `<svg viewBox="${VB.join(' ')}" class="dodo-svg" aria-hidden="true" overflow="visible">
        <defs>${grad('b')}${grad('h')}${grad('w')}
          <linearGradient id="${p}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" ${sc('beakLight')}/><stop offset=".45" ${sc('beak')}/><stop offset="1" ${sc('beakDark')}/></linearGradient>
          <clipPath id="${p}bk"><path d="${BEAK}"/></clipPath>
          <clipPath id="${p}ec"><ellipse rx="34" ry="38"/></clipPath>
        </defs>
        <ellipse class="shadow" cx="250" cy="594" rx="138" ry="15" fill="#2a1f45" opacity=".2"/>
        <g class="root">
          ${leg('L')}${leg('R')}
          <g class="upper">
            <g class="tail">
              <ellipse cx="436" cy="360" rx="44" ry="27" transform="rotate(-34 436 360)" style="fill:var(--d-tail);stroke:var(--d-tailShade);stroke-width:4"/>
              <ellipse cx="452" cy="404" rx="42" ry="25" style="fill:var(--d-tail);stroke:var(--d-tailShade);stroke-width:4"/>
              <ellipse cx="434" cy="444" rx="36" ry="22" transform="rotate(30 434 444)" style="fill:var(--d-tail);stroke:var(--d-tailShade);stroke-width:4"/></g>
            <path d="${BODY}" fill="url(#${p}b)" style="stroke:var(--d-bodyDark);stroke-width:4"/>
            <path d="${BELLY}" ${f('belly')}/>
            <path d="M214 400q12 12 24 0M262 400q12 12 24 0M236 444q14 12 28 0M206 482q12 10 24 0M270 482q12 10 24 0" fill="none" style="stroke:var(--d-bellyShade);stroke-width:4;stroke-linecap:round"/>
            <path d="M118 330C140 290 190 262 236 256" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".28"/>
            ${wing('L')}${wing('R')}
            <g class="head">
              <g class="crest">${feathers}</g>
              <path d="${HEAD}" fill="url(#${p}h)" style="stroke:var(--d-bodyDark);stroke-width:4"/>
              <path d="M136 150C150 106 192 78 236 72" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".35"/>
              <ellipse class="cheek" cx="150" cy="238" rx="27" ry="15" ${f('blush')}/>
              <ellipse class="cheek" cx="350" cy="238" rx="27" ry="15" ${f('blush')}/>
              ${eye('L')}${eye('R')}
              <path class="browL" d="M-22 2Q0 -10 22 2" transform="translate(200 118)" fill="none" style="stroke:var(--d-line);stroke-width:8;stroke-linecap:round"/>
              <path class="browR" d="M-22 2Q0 -10 22 2" transform="translate(300 118)" fill="none" style="stroke:var(--d-line);stroke-width:8;stroke-linecap:round"/>
              <g class="beakRig" transform="translate(250 200) scale(1.24 1.34) translate(-250 -200)">
              <ellipse class="mouthIn" cx="250" cy="292" rx="30" ry="1" ${f('mouth')}/>
              <ellipse class="tongue" cx="250" cy="300" rx="16" ry="1" ${f('tongue')}/>
              <path class="jaw" d="${JAW}" style="fill:var(--d-beakDark);stroke:var(--d-beakDark);stroke-width:3;stroke-linejoin:round"/>
              <g class="beak">
                <path d="${BEAK}" fill="url(#${p}k)"/>
                <rect x="180" y="276" width="140" height="60" clip-path="url(#${p}bk)" ${f('beakTip')}/>
                <path d="${BEAK}" fill="none" style="stroke:var(--d-beakDark);stroke-width:3.5;stroke-linejoin:round"/>
                <ellipse cx="226" cy="212" rx="20" ry="7" ${f('beakLight')} opacity=".95"/>
                <ellipse cx="234" cy="234" rx="5" ry="3.2" ${f('beakDark')}/><ellipse cx="266" cy="234" rx="5" ry="3.2" ${f('beakDark')}/>
                <path d="M250 206C247 236 249 270 250 300" fill="none" style="stroke:var(--d-beakDark);stroke-width:3;stroke-linecap:round;opacity:.45"/>
              </g></g>
            </g>
          </g>
        </g>
        <g class="fx"></g>
      </svg>`;
      const q = s => this.querySelector(s);
      this._svg = q('svg');
      this.g = {
        root: q('.root'), upper: q('.upper'), head: q('.head'), crest: q('.crest'), tail: q('.tail'), shadow: q('.shadow'),
        legL: q('.legL'), legR: q('.legR'), wingL: q('.wingL'), wingR: q('.wingR'), fx: q('.fx'),
        eyes: [q('.eyeL'), q('.eyeR')], irises: [...this.querySelectorAll('.iris')], lids: [...this.querySelectorAll('.lid')],
        lidGs: [...this.querySelectorAll('.lidG')], opens: [...this.querySelectorAll('.eyeOpen')],
        happys: [...this.querySelectorAll('.eyeHappy')], closeds: [...this.querySelectorAll('.eyeClosed')],
        brows: [q('.browL'), q('.browR')], cheeks: [...this.querySelectorAll('.cheek')], feathers: [...this.querySelectorAll('.fth')],
        mouthIn: q('.mouthIn'), tongue: q('.tongue'), jaw: q('.jaw'),
      };
      this.addEventListener('pointerdown', () => { if (this.hasAttribute('pokeable')) this.poke(); });
    }

    /* ── public API ── */
    setMood(m, instant) {
      if (!MOODS[m]) return; this._mood = m;
      if (instant) { const M = MOODS[m]; this.s.crest.v = M.crest; this.s.tilt.v = M.tilt; }
    }
    get mood() { return this._mood; }
    setMorph(name, instant) {
      const pal = Object.assign({}, BASE, MORPHS[name] || {});
      for (const k in pal) this.style.setProperty('--d-' + k, pal[k]);
      if (!instant) { this.emit('poof', 10); this.s.squash.vel -= 6; }
    }
    lookAt(x, y) { this._forced = x == null ? null : [clamp(x, -1, 1), clamp(y || 0, -1, 1)]; }
    setAudioLevel(v) { this._audio = clamp(v, 0, 1); }
    talk(sec = 1) { this._talkUntil = performance.now() / 1000 + sec; }
    stopTalk() { this._talkUntil = 0; }
    _act(dur, fn) { const a = { t: 0, dur, fn }; this._acts.push(a); return new Promise(r => (a.done = r)); }

    hop(h = 110) {
      return this._act(.95, (p, c) => {
        if (p < .2) { c.squash = .55; c.wingL = c.wingR = -10; }
        else if (p < .64) { const q = (p - .2) / .44; c.lift = Math.sin(q * Math.PI) * h; c.squash = -.5 * (1 - q); c.wingL = c.wingR = 50 * bell(q); c.legL = c.legR = 16 * bell(q); }
        else if (p < .76) c.squash = .5;
      });
    }
    cheer() {
      let burst = false;
      return this._act(1.3, (p, c) => {
        if (p < .15) c.squash = .6;
        else if (p < .6) { const q = (p - .15) / .45; c.lift = Math.sin(q * Math.PI) * 140; c.squash = -.55 * (1 - q); if (!burst && q > .4) { burst = true; this.emit('star', 9); } }
        else if (p < .72) c.squash = .55;
        const e = env(p, .12, .2); c.wingL = c.wingR = 135 * e + Math.sin(p * 40) * 12 * e; c.mouth = .85 * e; c.happy = e; c.crest = -14 * e;
      });
    }
    wave(sec = 1.8) {
      return this._act(sec, (p, c, t) => { const e = env(p); c.wingR = (118 + Math.sin(t * 15) * 26) * e; c.tilt = -7 * e; c.mouth = .3 * e; c.happy = e; });
    }
    dance(sec = 3.2) {
      return this._act(sec, (p, c, t) => {
        const e = env(p, .08, .1), b = t * Math.PI * 2 * 2.1, s = Math.sin(b);
        c.sway = Math.sin(b / 2) * 9 * e; c.lift = Math.abs(s) * 28 * e; c.squash = (Math.abs(Math.cos(b)) * .35 - .12) * e;
        c.wingL = (70 + s * 45) * e; c.wingR = (70 - s * 45) * e; c.headRot = Math.sin(b / 2) * 11 * e;
        c.legL = Math.max(0, s) * 22 * e; c.legR = Math.max(0, -s) * 22 * e; c.mouth = .45 * e; c.happy = e;
        if (Math.random() < dt60(this) * 1.4 * e) this.emit('note', 1);
      });
    }
    shake() { return this._act(1, (p, c, t) => { const e = env(p, .1, .3); c.headRot = Math.sin(t * 30) * 16 * e; c.wingL = c.wingR = 12 * e; c.lookX = Math.sin(t * 30) * .3; c.lookY = 0; }); }
    nod() { return this._act(.8, (p, c, t) => { const e = env(p, .1, .3); c.headY = Math.sin(t * 18) * 10 * e; c.happy = e; c.mouth = .3 * e; }); }
    think(sec = 2.4) {
      let dots = 0;
      return this._act(sec, (p, c) => {
        const e = env(p, .15, .2); c.wingR = 78 * e; c.tilt = 14 * e; c.lookX = -.65; c.lookY = -.85; c.crest = -8 * e; c.browY = -6 * e;
        if (p > .2 + dots * .2 && dots < 3) { dots++; this.emit('dot', 1, [150, 10]); }
      });
    }
    walk(sec = 2) {
      return this._act(sec, (p, c, t) => {
        const e = env(p, .06, .1), ph = t * Math.PI * 2 * 2.3, s = Math.sin(ph);
        c.legL = Math.max(0, s) * 24 * e; c.legR = Math.max(0, -s) * 24 * e; c.lift = Math.abs(s) * 10 * e;
        c.sway = s * 3.5 * e; c.wingL = (14 + s * 12) * e; c.wingR = (14 - s * 12) * e; c.headY = Math.abs(Math.cos(ph)) * 5 * e;
      });
    }
    flap() { return this._act(1.3, (p, c, t) => { const e = env(p, .1, .25); c.wingL = c.wingR = (70 + Math.sin(t * 34) * 55) * e; c.lift = 26 * e; c.squash = -.2 * e; c.mouth = .4 * e; }); }
    poke() {
      this.emit('heart', 3);
      return this._act(.9, (p, c) => { c.squash = p < .14 ? .75 : 0; const e = env(p, .1, .3); c.happy = e; c.mouth = .55 * e; c.blush = .8 * e; c.wingL = c.wingR = 30 * e; });
    }
    munch(sec = 1.6) {
      let n = 0;
      return this._act(sec, (p, c, t) => { const e = env(p, .08, .15); c.mouth = (.15 + Math.abs(Math.sin(t * 13)) * .6) * e; c.headY = Math.abs(Math.sin(t * 13)) * 6 * e;
        c.happy = e; c.blush = .9 * e; c.puff = .3 * e; if (p > n * .3 && n < 3) { n++; this.emit('dot', 1, [250, 300]); } });
    }
    /* flash one part: beak | eyes | wings | crest | tail | legs */
    highlight(part) {
      const at = { beak: [250, 300], eyes: [250, 150], wings: [80, 420], crest: [250, -10], tail: [470, 400], legs: [250, 560] }[part] || [250, 300];
      this.emit('star', 4, at);
      return this._act(1.4, (p, c, t) => {
        const e = env(p, .1, .25);
        if (part === 'beak') c.mouth = Math.abs(Math.sin(t * 12)) * .8 * e;
        else if (part === 'eyes') { c.eyeScale = .35 * bell(p * 2); c.lookX = Math.sin(t * 8) * .9; c.lookY = 0; }
        else if (part === 'wings') c.wingL = c.wingR = (60 + Math.sin(t * 22) * 40) * e;
        else if (part === 'crest') { c.crest = Math.sin(t * 16) * 30 * e; c.headRot = Math.sin(t * 8) * 4 * e; }
        else if (part === 'tail') { c.tail = Math.sin(t * 18) * 22 * e; c.sway = Math.sin(t * 9) * 4 * e; }
        else if (part === 'legs') { const s = Math.sin(t * 14); c.legL = Math.max(0, s) * 26 * e; c.legR = Math.max(0, -s) * 26 * e; c.lift = Math.abs(s) * 6 * e; }
      });
    }
    emit(type, n = 1, at) {
      const [ox, oy] = at || [250, 40];
      for (let i = 0; i < n; i++) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        el.setAttribute('d', SHAPES[type] || SHAPES.dot);
        el.setAttribute('fill', FX_COLORS[type] || '#fff');
        if (type === 'dot' || type === 'poof') { el.setAttribute('stroke', '#3A2B5C'); el.setAttribute('stroke-width', '3'); }
        this.g.fx.appendChild(el);
        const a = type === 'poof' ? (i / n) * Math.PI * 2 : rnd(-2.4, -.7);
        const sp = type === 'poof' ? 260 : type === 'dot' ? 40 : rnd(140, 300);
        const x = type === 'poof' ? 250 : ox + rnd(-30, 30), y = type === 'poof' ? 380 : oy;
        this._parts.push({ el, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (type === 'dot' ? 30 : 0), r: rnd(-30, 30), vr: rnd(-160, 160),
          life: 0, max: type === 'dot' ? 1.6 : rnd(1, 1.5), s: rnd(.9, 1.5) * (type === 'poof' ? 1.5 : 1), g: type === 'star' ? 420 : type === 'poof' ? 0 : -40, type, i });
      }
    }

    /* ── per-frame update ── */
    _eyeCenter() {
      const now = performance.now() / 1000;
      if (now - this._rectAt > .3) { this._rect = this._svg.getBoundingClientRect(); this._rectAt = now; }
      const r = this._rect;
      return [r.left + r.width * (250 - VB[0]) / VB[2], r.top + r.height * (176 - VB[1]) / VB[3], r.width];
    }
    _update(dt, t) {
      if (!this.g) return;
      const s = this.s, M = MOODS[this._mood], g = this.g;
      const c = { lift: 0, squash: 0, headRot: 0, headY: 0, wingL: 0, wingR: 0, legL: 0, legR: 0, sway: 0, mouth: 0, crest: 0,
        tilt: 0, happy: 0, blush: 0, browY: 0, lookX: null, lookY: null, eyeScale: 0, puff: 0, tail: 0 };
      this._acts = this._acts.filter(a => { a.t += dt; const p = clamp(a.t / a.dur, 0, 1); a.fn(p, c, a.t); if (p >= 1) { a.done && a.done(); return false; } return true; });

      /* look: action → forced → pointer → idle saccades */
      let lx, ly;
      if (c.lookX != null) { lx = c.lookX; ly = c.lookY; }
      else if (this._forced) [lx, ly] = this._forced;
      else if (t - pointer.time < 2.5 && pointer.time > 0) {
        const [ex, ey, w] = this._eyeCenter();
        lx = clamp((pointer.x - ex) / (w * 1.4), -1, 1); ly = clamp((pointer.y - ey) / (w * 1.2), -1, 1);
      } else {
        if (t > this._sacAt) { this._sac = Math.random() < .35 ? [0, 0] : [rnd(-.75, .75), rnd(-.45, .45)]; this._sacAt = t + rnd(.7, 2.6); }
        [lx, ly] = this._sac;
      }
      s.lookX.t = lx; s.lookY.t = ly;

      /* blink (random interval, sometimes double) */
      if (t > this._blinkAt && this._blinkT < 0) { this._blinkT = 0; this._double = Math.random() < .2; }
      let blink = 0;
      if (this._blinkT >= 0) {
        this._blinkT += dt; const p = this._blinkT / .16; blink = bell(p);
        if (p >= 1) { if (this._double) { this._double = false; this._blinkT = 0; } else { this._blinkT = -1; this._blinkAt = t + rnd(1.8, 5.2); } }
      }

      /* mood targets + action offsets */
      const talking = t < this._talkUntil;
      let mouthT = Math.max(M.mouth, c.mouth, this._audio * 1.1);
      if (talking) mouthT = Math.max(mouthT, .12 + .8 * Math.abs(Math.sin(t * 14.5)) * (.55 + .45 * Math.sin(t * 5.1)));
      s.mouth.t = clamp(mouthT, 0, 1);
      s.crest.t = M.crest + c.crest; s.spread.t = M.spread; s.tilt.t = M.tilt + c.tilt; s.puff.t = M.puff + c.puff; s.stretch.t = M.stretch;
      s.blush.t = Math.max(M.blush, c.blush); s.lid.t = M.lid; s.lidA.t = M.lidA; s.brow.t = M.brow; s.eyeScale.t = M.eyeScale + c.eyeScale;
      s.happy.t = Math.max(M.eye === 'happy' ? 1 : 0, c.happy); s.closed.t = M.eye === 'closed' && c.happy < .5 ? 1 : 0;
      s.wingL.t = M.wing + c.wingL; s.wingR.t = M.wing + c.wingR; s.squash.t = c.squash; s.browY.t = c.browY + (M.eyeScale - 1) * -40;
      for (const k in s) s[k].step(dt);

      /* breathing */
      this._breath += dt * Math.PI * 2 * M.breath;
      const br = Math.sin(this._breath);

      /* follow-through: crest lags the head, tail lags the body */
      const sway = c.sway + Math.sin(t * .8) * 1.2;
      const headA = s.tilt.v + c.headRot + sway * .6 + s.lookX.v * 4;
      s.crestFT.vel -= (headA - this._prevHA) * 9; this._prevHA = headA;
      s.crestFT.vel -= (c.lift - this._prevLift) * 1.4; s.tailFT.vel += (c.lift - this._prevLift) * 1.8; this._prevLift = c.lift;

      /* transforms */
      const sq = s.squash.v, st = s.stretch.v, pf = s.puff.v;
      const sx = 1 + pf * .05 + sq * .16 - st * .5 + br * .006, sy = 1 - sq * .16 + st + br * .014;
      const [ux, uy] = PIVOT.upper;
      g.root.setAttribute('transform', `translate(0 ${(-c.lift).toFixed(2)})`);
      g.shadow.setAttribute('transform', `translate(250 594) scale(${(1 - c.lift / 420).toFixed(3)} 1) translate(-250 -594)`);
      g.shadow.setAttribute('opacity', (.2 * (1 - c.lift / 300)).toFixed(3));
      g.upper.setAttribute('transform', `rotate(${sway.toFixed(2)} ${ux} ${uy}) translate(${ux} ${uy}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-ux} ${-uy})`);
      const [hx, hy] = PIVOT.head;
      g.head.setAttribute('transform', `rotate(${headA.toFixed(2)} ${hx} ${hy}) translate(${(s.lookX.v * 7).toFixed(2)} ${(c.headY + br * 2.6 - st * 30 + s.lookY.v * 5).toFixed(2)})`);
      const spread = s.spread.v, crest = s.crest.v + s.crestFT.v;
      g.feathers.forEach((el, i) => {
        const a = +el.dataset.a * spread + crest * (i === 1 ? .6 : 1) + Math.sin(t * 2.2 + i) * 2;
        el.setAttribute('transform', `translate(${250 + (i - 1) * 16} ${78 + Math.abs(i - 1) * 6}) rotate(${a.toFixed(2)})`);
      });
      g.tail.setAttribute('transform', `rotate(${(Math.sin(t * 1.7) * 4 - sway * .7 + s.tailFT.v + c.tail).toFixed(2)} ${PIVOT.tail[0]} ${PIVOT.tail[1]})`);
      g.wingL.setAttribute('transform', `rotate(${s.wingL.v.toFixed(2)} ${PIVOT.wingL[0]} ${PIVOT.wingL[1]})`);
      g.wingR.setAttribute('transform', `rotate(${(-s.wingR.v).toFixed(2)} ${PIVOT.wingR[0]} ${PIVOT.wingR[1]})`);
      g.legL.setAttribute('transform', `translate(0 ${(-c.legL).toFixed(2)})`);
      g.legR.setAttribute('transform', `translate(0 ${(-c.legR).toFixed(2)})`);

      /* eyes */
      const es = s.eyeScale.v, hap = clamp(s.happy.v, 0, 1), clo = clamp(s.closed.v, 0, 1) * (1 - hap);
      const close = Math.max(blink, s.lid.v * .5, clo);
      g.eyes.forEach((e, i) => { const [cx, cy] = i ? PIVOT.eyeR : PIVOT.eyeL; e.setAttribute('transform', `translate(${cx} ${cy}) scale(${es.toFixed(3)})`); });
      g.irises.forEach(e => e.setAttribute('transform', `translate(${(s.lookX.v * 10).toFixed(2)} ${(s.lookY.v * 9).toFixed(2)})`));
      const h = -46 + 92 * close;
      g.lids.forEach(e => e.setAttribute('d', `M-44 -50H44V${h.toFixed(1)}Q0 ${(h + 12 * (1 - close)).toFixed(1)} -44 ${h.toFixed(1)}Z`));
      g.lidGs.forEach((e, i) => e.setAttribute('transform', `rotate(${((i ? -1 : 1) * s.lidA.v * Math.min(1, s.lid.v * 2)).toFixed(2)})`));
      g.opens.forEach(e => e.setAttribute('opacity', (1 - Math.max(hap, clo)).toFixed(3)));
      g.happys.forEach(e => e.setAttribute('opacity', hap.toFixed(3)));
      g.closeds.forEach(e => e.setAttribute('opacity', clo.toFixed(3)));
      g.brows.forEach((e, i) => { const [bx, by] = i ? PIVOT.browR : PIVOT.browL;
        e.setAttribute('transform', `translate(${bx} ${(by + s.browY.v - hap * 4).toFixed(2)}) rotate(${((i ? -1 : 1) * s.brow.v).toFixed(2)})`); });
      g.cheeks.forEach(e => e.setAttribute('opacity', clamp(s.blush.v * .55, 0, .9).toFixed(3)));

      /* mouth */
      const m = clamp(s.mouth.v, 0, 1.2);
      g.jaw.setAttribute('transform', `translate(0 ${(m * 26).toFixed(2)})`);
      g.mouthIn.setAttribute('ry', (1 + m * 20).toFixed(2)); g.mouthIn.setAttribute('cy', (292 + m * 12).toFixed(2));
      g.tongue.setAttribute('ry', (1 + m * 8).toFixed(2)); g.tongue.setAttribute('cy', (296 + m * 20).toFixed(2));

      /* particles */
      this._parts = this._parts.filter(q => {
        q.life += dt; const k = q.life / q.max;
        if (k >= 1) { q.el.remove(); return false; }
        if (q.type === 'poof') { q.vx *= .9; q.vy *= .9; }
        if (q.type === 'dot') { q.vx *= .96; q.vy *= .96; }
        q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt;
        const sc = q.s * (q.type === 'poof' ? 1 - k : Math.min(1, k * 6)) * (q.type === 'heart' ? 1 + Math.sin(q.life * 14) * .1 : 1);
        q.el.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${q.r.toFixed(1)}) scale(${sc.toFixed(3)})`);
        q.el.setAttribute('opacity', (k > .7 ? (1 - k) / .3 : 1).toFixed(3));
        return true;
      });
    }

    static tick(dt, t) { all.forEach(d => { if (d.live && !d.hasAttribute('paused')) d._update(dt, t); }); }
    static autoTick() {
      let last = performance.now();
      const f = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; ChubbyDodo.tick(dt, now / 1000); requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }
  }
  let _dt = 1 / 60;
  function dt60() { return _dt; }
  const _tick = ChubbyDodo.tick;
  ChubbyDodo.tick = (dt, t) => { _dt = dt; _tick(dt, t); };
  ChubbyDodo.MOODS = MOODS; ChubbyDodo.MORPHS = MORPHS; ChubbyDodo.Spring = Spring;
  window.ChubbyDodo = ChubbyDodo;
  customElements.define('chubby-dodo', ChubbyDodo);
})();
