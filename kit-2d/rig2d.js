/* ==========================================================================
   kit-2d · rig2d.js — puppet rig for Art2D characters (needs GSAP + MorphSVGPlugin)

   const r = new Rig2D(gElement);     // the <g class="c-char"> produced by Art2D.character()
   r.idle()                           // breathing, blinking, ear springs, glances
   r.pose('wave' | 'rest' | 'hungry' | 'cheer' | 'give' | 'reach' | 'drinkUp' | 'eatUp' | 'think' | 'fan' | 'point', dur)
   r.mood('happy' | 'hungry' | 'thirsty' | 'delight' | 'neutral' | 'sad' | 'surprised')
   r.mouth('smile' | 'open' | 'wide' | 'o' | 'ee' | 'small' | 'sad' | 'flat' | 'chomp', dur)
   r.lipSync(audioEl, words)          // words: [[text, start, end], ...] -> Promise
   r.turn(-1..1)                      // 2.5D head turn toward a side
   r.hop(), r.wave(n), r.rumble(), r.cheer(), r.chomp(n), r.gulp(n), r.nod(), r.shake()
   r.slot('l'|'r')                    // <g> in the hand, to hold props
   ========================================================================== */
(function (root) {
  'use strict';
  const R = (a, b) => a + Math.random() * (b - a);

  // joint angles (deg). arm: [upper, fore]; positive = clockwise on screen.
  const POSES = {
    rest: { armL: [0, 0], armR: [0, 0], head: 0, torso: 0 },
    wave: { armL: [0, 0], armR: [-150, -30], head: 4, torso: -2 },
    waveL: { armL: [150, 30], armR: [0, 0], head: -4, torso: 2 },
    hungry: { armL: [-28, -64], armR: [28, 64], head: 6, torso: 0 },
    cheer: { armL: [148, 18], armR: [-148, -18], head: 0, torso: 0 },
    give: { armL: [0, 0], armR: [-78, -6], head: 6, torso: 3 },
    giveL: { armL: [78, 6], armR: [0, 0], head: -6, torso: -3 },
    reach: { armL: [70, 10], armR: [0, 0], head: -4, torso: -2 },
    reachR: { armL: [0, 0], armR: [-70, -10], head: 4, torso: 2 },
    drinkUp: { armL: [128, 96], armR: [0, 0], head: -10, torso: -2 },
    drinkUpR: { armL: [0, 0], armR: [-128, -96], head: 10, torso: 2 },
    eatUp: { armL: [116, 104], armR: [0, 0], head: -6, torso: -1 },
    eatUpR: { armL: [0, 0], armR: [-116, -104], head: 6, torso: 1 },
    think: { armL: [0, 0], armR: [-110, -110], head: 8, torso: 0 },
    fan: { armL: [0, 0], armR: [-140, -70], head: -4, torso: 0 },
    point: { armL: [0, 0], armR: [-95, 0], head: 4, torso: 2 },
    pointL: { armL: [95, 0], armR: [0, 0], head: -4, torso: -2 },
    present: { armL: [60, 30], armR: [-60, -30], head: 0, torso: 0 },
    shrug: { armL: [40, 70], armR: [-40, -70], head: 0, torso: 0 }
  };

  class Rig2D {
    constructor(g) {
      this.g = g;
      const q = s => g.querySelector(s), qa = s => g.querySelectorAll(s);
      this.p = {
        root: q('.c-root'), torso: q('.c-torso'), head: q('.c-head'), face: q('.c-face'),
        earL: q('.c-ear-l'), earR: q('.c-ear-r'), eyes: q('.c-eyes'), eyeL: q('.c-eye-l'), eyeR: q('.c-eye-r'),
        browL: q('.c-brow-l'), browR: q('.c-brow-r'), mouth: q('.c-mouth'), mouthClip: q('.c-mouth-clip'),
        tongue: q('.c-tongue'), tongueOut: q('.c-tongue-out'), stars: q('.c-star-eyes'), sweat: q('.c-sweat'),
        drool: q('.c-drool'), rumbleFx: q('.c-rumble'), blush: qa('.c-blush'), shadow: q('.c-shadow'),
        armL: qa('.c-arm-l'), armR: qa('.c-arm-r'), foreL: qa('.c-fore-l'), foreR: qa('.c-fore-r'),
        legL: q('.c-leg-l'), legR: q('.c-leg-r'), slotL: q('.c-slot-l'), slotR: q('.c-slot-r'), tail: q('.c-tail')
      };
      this.cx = +this.p.mouth.dataset.cx; this.cy = +this.p.mouth.dataset.cy;
      this.loops = [];
      this.curMouth = 'smile';
      // set pivots once
      g.querySelectorAll('[data-pivot]').forEach(el => gsap.set(el, { svgOrigin: el.dataset.pivot }));
      [this.p.eyeL, this.p.eyeR].forEach(e => gsap.set(e, { svgOrigin: e.dataset.pivot }));
    }
    slot(side = 'r') { return side === 'l' ? this.p.slotL : this.p.slotR; }

    /* ---------- idle life ---------- */
    idle() {
      this.stopIdle();
      const p = this.p, L = this.loops;
      L.push(gsap.to(p.torso, { scaleY: 1.025, scaleX: .99, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      L.push(gsap.to(p.head, { y: 3, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      L.push(gsap.to([p.earL], { rotation: -6, duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
      L.push(gsap.to([p.earR], { rotation: 6, duration: 2.1, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: .3 }));
      if (p.tail) L.push(gsap.to(p.tail, { x: 4, duration: .9, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
      const blink = () => { this.blink(); this._bt = gsap.delayedCall(R(1.8, 4.2), blink); };
      this._bt = gsap.delayedCall(R(.4, 2), blink);
      const glance = () => { if (!this.lockLook) this.look(R(-.7, .7), R(-.3, .3), .5); this._gt = gsap.delayedCall(R(1.6, 3.8), glance); };
      this._gt = gsap.delayedCall(R(1, 3), glance);
      return this;
    }
    stopIdle() { this.loops.forEach(t => t.kill()); this.loops = []; this._bt && this._bt.kill(); this._gt && this._gt.kill(); }
    blink() {
      if (this.noBlink) return;
      const e = [this.p.eyeL, this.p.eyeR];
      gsap.timeline().to(e, { scaleY: .08, duration: .07, ease: 'power2.in' }).to(e, { scaleY: 1, duration: .13, ease: 'power2.out' });
    }
    look(x = 0, y = 0, d = .35) { gsap.to(this.p.eyes, { x: x * 9, y: y * 6, duration: d, ease: 'power2.out' }); }
    turn(s = 0, d = .5) {
      this.lockLook = s !== 0;
      gsap.to(this.p.face, { x: s * 14, duration: d, ease: 'power3.out' });
      gsap.to(this.p.eyes, { x: s * 6, duration: d, ease: 'power3.out' });
      gsap.to(this.p.earL, { x: s * -6, duration: d, ease: 'power3.out' });
      gsap.to(this.p.earR, { x: s * -6, duration: d, ease: 'power3.out' });
      gsap.to(this.p.head, { rotation: s * 4, duration: d, ease: 'power3.out' });
    }

    /* ---------- face ---------- */
    mouth(name, d = .12) {
      if (this.curMouth === name) return;
      this.curMouth = name;
      const path = Art2D.mouthPath(name, this.cx, this.cy);
      gsap.to([this.p.mouth, this.p.mouthClip], { morphSVG: path, duration: d, ease: 'power2.out', overwrite: 'auto' });
    }
    mood(name, d = .35) {
      const p = this.p, tl = gsap.timeline();
      this.moodName = name;
      const off = el => tl.to(el, { opacity: 0, duration: .2 }, 0);
      [p.tongueOut, p.sweat, p.drool, p.stars].forEach(off);
      tl.to(p.eyes, { opacity: 1, duration: .15 }, 0);
      tl.to([p.browL, p.browR], { rotation: 0, y: 0, duration: d }, 0);
      tl.to(p.blush, { opacity: .5, scale: 1, duration: d }, 0);
      if (this._sweatT) { this._sweatT.kill(); this._sweatT = null; }
      switch (name) {
        case 'happy': this.mouth('smile'); break;
        case 'neutral': this.mouth('flat'); break;
        case 'sad': this.mouth('sad'); tl.to(p.browL, { rotation: -16, duration: d }, 0).to(p.browR, { rotation: 16, duration: d }, 0); break;
        case 'surprised': this.mouth('o'); tl.to([p.browL, p.browR], { y: -10, duration: d }, 0); break;
        case 'hungry':
          this.mouth('open');
          tl.to(p.browL, { rotation: -14, y: -4, duration: d }, 0).to(p.browR, { rotation: 14, y: -4, duration: d }, 0)
            .to(p.drool, { opacity: 1, duration: .3 }, .1).fromTo(p.drool, { scaleY: .3, svgOrigin: `${this.cx + 20} ${this.cy}` }, { scaleY: 1, duration: .8, ease: 'elastic.out(1,.4)' }, .1);
          break;
        case 'thirsty':
          this.mouth('open');
          tl.to(p.browL, { rotation: -18, y: -2, duration: d }, 0).to(p.browR, { rotation: 18, y: -2, duration: d }, 0)
            .to(p.tongueOut, { opacity: 1, duration: .25 }, .05).fromTo(p.tongueOut, { scaleY: .2, svgOrigin: `${this.cx} ${this.cy}` }, { scaleY: 1, duration: .7, ease: 'elastic.out(1,.35)' }, .05)
            .to(p.sweat, { opacity: 1, duration: .2 }, .1);
          this._sweatT = gsap.fromTo(p.sweat, { y: -6 }, { y: 18, duration: 1.1, ease: 'power1.in', repeat: -1, repeatDelay: .3 });
          break;
        case 'delight':
          this.mouth('wide');
          tl.to(p.eyes, { opacity: 0, duration: .12 }, 0).to(p.stars, { opacity: 1, duration: .12 }, 0)
            .fromTo(p.stars, { scale: .2, rotation: -40, svgOrigin: '200 214' }, { scale: 1, rotation: 0, duration: .8, ease: 'elastic.out(1,.4)' }, 0)
            .to(p.blush, { opacity: .85, scale: 1.25, transformOrigin: '50% 50%', duration: .3 }, 0);
          break;
      }
      return tl;
    }

    /* ---------- body ---------- */
    pose(name, d = .55, ease = 'back.out(1.6)') {
      const P = POSES[name] || POSES.rest, p = this.p, tl = gsap.timeline();
      this.poseName = name;
      tl.to(p.armL, { rotation: P.armL[0], duration: d, ease }, 0)
        .to(p.foreL, { rotation: P.armL[1], duration: d, ease }, 0)
        .to(p.armR, { rotation: P.armR[0], duration: d, ease }, 0)
        .to(p.foreR, { rotation: P.armR[1], duration: d, ease }, 0)
        .to(p.head, { rotation: P.head, duration: d, ease: 'power2.out' }, 0)
        .to(p.root, { rotation: P.torso, duration: d, ease: 'power2.out' }, 0);
      return tl;
    }
    hop(h = 46) {
      const p = this.p;
      return gsap.timeline()
        .to(p.root, { scaleY: .86, scaleX: 1.1, duration: .12, ease: 'power2.in' })
        .to(p.root, { y: -h, scaleY: 1.08, scaleX: .94, duration: .22, ease: 'power2.out' })
        .to(p.shadow, { scale: .7, opacity: .07, svgOrigin: '200 588', duration: .22 }, '<')
        .to(p.root, { y: 0, scaleY: 1, scaleX: 1, duration: .22, ease: 'power2.in' })
        .to(p.shadow, { scale: 1, opacity: .14, duration: .22 }, '<')
        .to(p.root, { scaleY: .92, scaleX: 1.06, duration: .08 })
        .to(p.root, { scaleY: 1, scaleX: 1, duration: .5, ease: 'elastic.out(1,.4)' });
    }
    squash() {
      return gsap.timeline().to(this.p.root, { scaleY: .93, scaleX: 1.05, duration: .1 }).to(this.p.root, { scaleY: 1, scaleX: 1, duration: .6, ease: 'elastic.out(1,.35)' });
    }
    wave(n = 3, side = 'r') {
      const fore = side === 'r' ? this.p.foreR : this.p.foreL, s = side === 'r' ? 1 : -1;
      const tl = gsap.timeline();
      tl.add(this.pose(side === 'r' ? 'wave' : 'waveL', .4));
      for (let i = 0; i < n; i++) tl.to(fore, { rotation: -55 * s, duration: .16, ease: 'sine.inOut' }).to(fore, { rotation: -10 * s, duration: .16, ease: 'sine.inOut' });
      return tl;
    }
    nod(n = 2) { const tl = gsap.timeline(); for (let i = 0; i < n; i++) tl.to(this.p.head, { rotation: '+=0', y: 10, duration: .14 }).to(this.p.head, { y: 0, duration: .16 }); return tl; }
    shake(n = 3) { const tl = gsap.timeline(); for (let i = 0; i < n; i++) tl.to(this.p.head, { rotation: 7, duration: .1 }).to(this.p.head, { rotation: -7, duration: .1 }); tl.to(this.p.head, { rotation: 0, duration: .15 }); return tl; }
    rumble() {
      const p = this.p;
      return gsap.timeline()
        .to(p.rumbleFx, { opacity: 1, duration: .1 })
        .fromTo(p.rumbleFx, { scale: .8, svgOrigin: '200 490' }, { scale: 1.12, duration: .12, repeat: 5, yoyo: true }, '<')
        .fromTo(p.torso, { x: -4 }, { x: 4, duration: .06, repeat: 9, yoyo: true, ease: 'none' }, '<')
        .to(p.torso, { x: 0, duration: .1 })
        .to(p.rumbleFx, { opacity: 0, duration: .3 });
    }
    cheer() { const tl = gsap.timeline(); tl.add(this.pose('cheer', .35), 0).add(this.hop(60), 0).add(this.mood('delight'), 0); return tl; }
    chomp(n = 3) {
      const tl = gsap.timeline();
      for (let i = 0; i < n; i++) tl.call(() => this.mouth('chomp', .06)).to({}, { duration: .13 }).call(() => this.mouth('flat', .06)).to(this.p.head, { y: 6, duration: .08, yoyo: true, repeat: 1 }, '<').to({}, { duration: .14 });
      return tl;
    }
    gulp(n = 3) {
      const tl = gsap.timeline();
      for (let i = 0; i < n; i++) tl.call(() => this.mouth('o', .06)).to(this.p.head, { y: -5, duration: .1 }).call(() => this.mouth('small', .06)).to(this.p.head, { y: 0, duration: .14 }).to({}, { duration: .08 });
      return tl;
    }

    /* ---------- talking ---------- */
    lipSync(audio, words) {
      return new Promise(resolve => {
        const shapes = ['open', 'o', 'wide', 'ee', 'open', 'small'];
        const vow = w => Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) || []).length);
        const plan = (words || []).map(([w, s, e]) => ({ s, e, n: vow(w) }));
        let raf, last = -1, k = 0, done = false;
        this.noBlink = false;
        const tick = () => {
          if (done) return;
          const t = audio.currentTime;
          const cur = plan.find(p => t >= p.s - .02 && t <= p.e + .03);
          if (cur) {
            const ph = Math.floor(((t - cur.s) / Math.max(.05, cur.e - cur.s)) * cur.n * 2); // open/close per syllable
            const id = plan.indexOf(cur) * 100 + ph;
            if (id !== last) { last = id; k++; this.mouth(ph % 2 ? 'small' : shapes[k % shapes.length], .07); }
          } else if (last !== -2) { last = -2; this.mouth('smile', .1); }
          raf = requestAnimationFrame(tick);
        };
        const fin = () => { if (done) return; done = true; cancelAnimationFrame(raf); this.mouth('smile', .15); resolve(); };
        audio.addEventListener('ended', fin, { once: true });
        audio.addEventListener('error', fin, { once: true });
        audio.addEventListener('pause', () => setTimeout(() => { if (audio.paused) fin(); }, 60), { once: true });
        this.squash();
        raf = requestAnimationFrame(tick);
      });
    }
    // fake talking (no audio): duration in s
    chatter(dur = 1.2) {
      const tl = gsap.timeline(), shapes = ['open', 'small', 'o', 'small', 'wide', 'small', 'ee', 'small'];
      for (let t = 0, i = 0; t < dur; t += .11, i++) tl.call(() => this.mouth(shapes[i % shapes.length], .06), null, t);
      tl.call(() => this.mouth('smile'), null, dur);
      return tl;
    }
  }
  Rig2D.POSES = POSES;
  root.Rig2D = Rig2D;
})(typeof window !== 'undefined' ? window : globalThis);
