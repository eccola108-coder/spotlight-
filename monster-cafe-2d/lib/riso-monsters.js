/* RisoMonsters — rigged 2D SVG monsters in a two-ink "riso print" style.
   Reusable in any deck (no dependencies, Web Animations API only).

   const m = RisoMonsters.create('mog', { palette:'pink' });   // or 'blip'
   container.appendChild(m.el);
   m.mouth('smile' | 'open' | 'chew' | 'o' | 'sad' | 'tongue' | 'gulp' | 'drool' | 'talk')
   m.look(dx, dy)          // pupils, -1..1
   m.act('bounce' | 'nod' | 'shake' | 'eat' | 'drink' | 'rumble' | 'pant' | 'wave' | 'cheer' | 'enter' | 'hop')  -> Promise
   m.talk(ms)              // lip-flap
   m.tint('thirsty' | 'normal')   // Blip goes pale when thirsty
   m.destroy()

   Rig (each a <g> you can animate yourself): .rm-breath > .rm-body > .rm-armL .rm-armR .rm-eyes .rm-mouth .rm-fx
   Palettes: pink blue green orange sun lilac                                                                     */
(function (global) {
  const NS = 'http://www.w3.org/2000/svg', INK = '#23205A';
  const PAL = {
    pink: { main: '#FF48B0', belly: '#FF9AD2', dark: '#D92E8F', horn: '#FFC93C', dull: '#FF48B0' },
    blue: { main: '#0078BF', belly: '#58B7F0', dark: '#005A91', horn: '#FFC93C', dull: '#7C9DB8' },
    green: { main: '#00A95C', belly: '#7FE0A8', dark: '#007A42', horn: '#FF48B0', dull: '#00A95C' },
    orange: { main: '#FF7A2F', belly: '#FFC08A', dark: '#D9561A', horn: '#0078BF', dull: '#FF7A2F' },
    sun: { main: '#FFC93C', belly: '#FFE89A', dark: '#E0A300', horn: '#FF48B0', dull: '#FFC93C' },
    lilac: { main: '#8E6BFF', belly: '#C7B6FF', dark: '#6646D6', horn: '#FFC93C', dull: '#8E6BFF' }
  };
  const r1 = n => Math.round(n * 10) / 10;
  const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  function fur(cx, cy, rx, ry, n, amp, seed) {
    const r = rng(seed); let d = '';
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2 - Math.PI / 2, a1 = (i + 1) / n * Math.PI * 2 - Math.PI / 2, am = (a0 + a1) / 2, k = 1 + amp * (.6 + .8 * r());
      const P = a => `${r1(cx + rx * Math.cos(a))} ${r1(cy + ry * Math.sin(a))}`;
      if (!i) d += 'M' + P(a0);
      d += `Q${r1(cx + rx * k * Math.cos(am))} ${r1(cy + ry * k * Math.sin(am))} ${P(a1)}`;
    }
    return d + 'Z';
  }
  // fill + off-register outline (the riso look)
  const ink = (d, fill, o = {}) => `<path class="${o.cls || ''}" d="${d}" fill="${fill}"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="${o.sw ?? 6}" stroke-linejoin="round" stroke-linecap="round" transform="translate(${o.dx ?? 4} ${o.dy ?? 3})"/>`;
  const org = (x, y) => `style="transform-box:view-box;transform-origin:${x}px ${y}px"`;

  const MOUTH = {
    smile: `<path d="M-44 -10 Q0 46 44 -10 Q0 8 -44 -10Z" fill="#5B0F33"/><path d="M-22 18 Q0 30 22 18 Q0 8 -22 18Z" fill="#FF7AA8"/><path d="M-12 -4 L-5 10 L1 -3Z" fill="#fff"/><path d="M-44 -10 Q0 46 44 -10" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" transform="translate(3 2)"/>`,
    open: `<ellipse rx="33" ry="38" fill="#5B0F33"/><ellipse cy="20" rx="22" ry="14" fill="#FF7AA8"/><path d="M-11 -37 L-4 -22 L3 -37Z" fill="#fff"/><ellipse rx="33" ry="38" fill="none" stroke="${INK}" stroke-width="6" transform="translate(3 2)"/>`,
    talk: `<ellipse rx="26" ry="20" fill="#5B0F33"/><ellipse cy="9" rx="16" ry="8" fill="#FF7AA8"/><ellipse rx="26" ry="20" fill="none" stroke="${INK}" stroke-width="5" transform="translate(2 2)"/>`,
    chew: `<path d="M-34 2 L-20 -9 L-6 5 L8 -9 L22 5 L34 -5" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
    o: `<ellipse rx="14" ry="17" fill="#5B0F33"/><ellipse rx="14" ry="17" fill="none" stroke="${INK}" stroke-width="5" transform="translate(2 1.5)"/>`,
    sad: `<path d="M-30 14 Q0 -12 30 14" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
    gulp: `<path d="M-16 2 Q0 10 16 2" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`,
    tongue: `<path d="M-40 -8 Q0 30 40 -8 Q0 4 -40 -8Z" fill="#5B0F33"/><path d="M-16 6 Q-19 50 0 52 Q19 50 16 6Z" fill="#FF7AA8"/><path d="M0 14 V38" stroke="#E0457F" stroke-width="3" stroke-linecap="round"/><path d="M-40 -8 Q0 30 40 -8" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" transform="translate(3 2)"/>`,
    drool: `<path d="M-44 -10 Q0 46 44 -10 Q0 8 -44 -10Z" fill="#5B0F33"/><path d="M-22 18 Q0 30 22 18 Q0 8 -22 18Z" fill="#FF7AA8"/><path d="M-12 -4 L-5 10 L1 -3Z" fill="#fff"/><path d="M-44 -10 Q0 46 44 -10" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" transform="translate(3 2)"/><path class="rm-drip" d="M26 10 q6 18 0 30 q-10 4 -9 -8 q1 -12 9 -22Z" fill="#BEE6FF" stroke="${INK}" stroke-width="3"/>`
  };

  function eye(x, y, rx, ry) {
    return `<g class="rm-eye" ${org(x, y)}>${ink(ell(x, y, rx, ry), '#FFFDF8', { sw: 5, dx: 3, dy: 2 })}
      <g class="rm-pupil"><circle cx="${x}" cy="${y + 4}" r="${r1(rx * .5)}" fill="${INK}"/><circle cx="${r1(x + rx * .22)}" cy="${r1(y - rx * .08)}" r="${r1(rx * .18)}" fill="#fff"/></g></g>`;
  }

  const SHAPES = {
    mog(c, seed) {
      return {
        mouthAt: [200, 270], view: '0 0 400 440', ground: 412,
        svg: `
        <ellipse class="rm-shadow" cx="200" cy="418" rx="122" ry="15" fill="${INK}" opacity=".14" ${org(200, 418)}/>
        <g class="rm-breath" ${org(200, 410)}><g class="rm-body" ${org(200, 410)}>
          <g class="rm-feet">${ink(ell(146, 398, 38, 21), c.dark)}${ink(ell(254, 398, 38, 21), c.dark)}</g>
          <g class="rm-armL" ${org(70, 236)}>${ink(fur(38, 278, 27, 46, 9, .16, seed + 3), c.main, { cls: 'rm-fill' })}</g>
          <g class="rm-armR" ${org(330, 236)}>${ink(fur(362, 278, 27, 46, 9, .16, seed + 5), c.main, { cls: 'rm-fill' })}</g>
          <g class="rm-horns">${ink('M138 122 Q122 72 146 50 Q158 94 172 110Z', c.horn)}${ink('M262 122 Q278 72 254 50 Q242 94 228 110Z', c.horn)}</g>
          ${ink(fur(200, 250, 150, 152, 24, .085, seed), c.main, { cls: 'rm-fill' })}
          <path d="${fur(200, 306, 98, 84, 15, .07, seed + 9)}" fill="${c.belly}"/>
          <g class="rm-rumble" opacity="0" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round">
            <path d="M120 300 q10 -10 20 0 t20 0"/><path d="M240 318 q10 -10 20 0 t20 0"/><path d="M176 350 q10 -10 20 0 t20 0"/>
          </g>
          <g class="rm-eyes" ${org(200, 192)}>${eye(158, 192, 36, 40)}${eye(242, 192, 36, 40)}</g>
          <ellipse cx="118" cy="252" rx="22" ry="11" fill="#FF2E93" opacity=".35"/><ellipse cx="282" cy="252" rx="22" ry="11" fill="#FF2E93" opacity=".35"/>
          <g transform="translate(200 270)"><g class="rm-mouth" ${org(0, 0)}></g></g>
          <g class="rm-fx"></g>
        </g></g>`
      };
    },
    blip(c, seed) {
      const body = 'M200 72 C270 150 324 222 324 300 C324 372 270 412 200 412 C130 412 76 372 76 300 C76 222 130 150 200 72Z';
      return {
        mouthAt: [200, 330], view: '0 0 400 440', ground: 412,
        svg: `
        <ellipse class="rm-shadow" cx="200" cy="420" rx="112" ry="14" fill="${INK}" opacity=".14" ${org(200, 420)}/>
        <g class="rm-breath" ${org(200, 412)}><g class="rm-body" ${org(200, 412)}>
          <g class="rm-feet">${ink(ell(158, 410, 30, 16), c.dark)}${ink(ell(242, 410, 30, 16), c.dark)}</g>
          <g class="rm-antenna" ${org(200, 80)}><path d="M200 80 Q204 44 226 28" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>${ink(ell(230, 24, 15, 15), c.horn, { sw: 5 })}</g>
          <g class="rm-armL" ${org(88, 292)}>${ink(ell(60, 318, 22, 36), c.main, { cls: 'rm-fill' })}</g>
          <g class="rm-armR" ${org(312, 292)}>${ink(ell(340, 318, 22, 36), c.main, { cls: 'rm-fill' })}</g>
          ${ink(body, c.main, { cls: 'rm-fill' })}
          <path d="M200 412 C140 412 96 380 92 330 Q200 372 308 330 C304 380 260 412 200 412Z" fill="${c.belly}" opacity=".55"/>
          <path d="M128 214 Q112 256 120 300" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".45"/>
          <g class="rm-eyes" ${org(200, 254)}>${eye(164, 254, 31, 35)}${eye(236, 254, 31, 35)}</g>
          <ellipse cx="128" cy="304" rx="18" ry="9" fill="#FF48B0" opacity=".45"/><ellipse cx="272" cy="304" rx="18" ry="9" fill="#FF48B0" opacity=".45"/>
          <g transform="translate(200 332)"><g class="rm-mouth" ${org(0, 0)}></g></g>
          <g class="rm-sweat" opacity="0"><path d="M300 150 q14 22 6 32 q-10 8 -16 -2 q-4 -10 10 -30Z" fill="#BEE6FF" stroke="${INK}" stroke-width="4"/></g>
          <g class="rm-fx"></g>
        </g></g>`
      };
    }
  };

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reduce = () => global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  class Monster {
    constructor(kind, o = {}) {
      this.kind = kind;
      this.pal = Object.assign({}, PAL[o.palette || (kind === 'blip' ? 'blue' : 'pink')], o.colors || {});
      const shape = SHAPES[kind](this.pal, o.seed || 7);
      this.shape = shape;
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', shape.view);
      svg.setAttribute('class', 'rm rm-' + kind);
      svg.style.overflow = 'visible';
      svg.innerHTML = shape.svg;
      this.el = svg;
      this.q = s => svg.querySelector(s);
      this.qa = s => svg.querySelectorAll(s);
      this.mouth(o.mouth || 'smile');
      this._alive = true;
      if (!reduce()) {
        this.q('.rm-breath').animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.018,.982)' }], { duration: 1500 + Math.random() * 400, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
        const ant = this.q('.rm-antenna');
        if (ant) ant.animate([{ transform: 'rotate(-6deg)' }, { transform: 'rotate(7deg)' }], { duration: 1300, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
      }
      this._blinkLoop();
    }
    async _blinkLoop() {
      while (this._alive) {
        await wait(2200 + Math.random() * 3200);
        if (!this._alive) return;
        this.blink();
      }
    }
    blink() { return this.q('.rm-eyes').animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }], { duration: 170, easing: 'ease-in-out' }); }
    mouth(n) { this._m = n; this.q('.rm-mouth').innerHTML = MOUTH[n] || MOUTH.smile; return this; }
    look(dx = 0, dy = 0) { this.qa('.rm-pupil').forEach(p => { p.style.transition = 'transform .35s cubic-bezier(.3,1.6,.5,1)'; p.style.transform = `translate(${dx * 9}px,${dy * 8}px)`; }); return this; }
    tint(mode) {
      const col = mode === 'thirsty' ? this.pal.dull : this.pal.main;
      this.qa('.rm-fill').forEach(p => { p.style.transition = 'fill .8s ease'; p.style.fill = col; });
      return this;
    }
    anim(sel, frames, opt) { const e = typeof sel === 'string' ? this.q(sel) : sel; return e ? e.animate(frames, Object.assign({ duration: 500, easing: 'ease-out' }, opt)) : null; }
    async talk(ms = 900) {
      const keep = this._m; const end = performance.now() + ms; let open = false;
      while (performance.now() < end) { open = !open; this.mouth(open ? 'talk' : 'smile'); await wait(open ? 140 : 110); }
      this.mouth(keep === 'talk' ? 'smile' : keep);
    }
    crumbs(col = '#7A3B1C') {
      const fx = this.q('.rm-fx'); const [mx, my] = this.shape.mouthAt;
      for (let i = 0; i < 9; i++) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', mx); c.setAttribute('cy', my); c.setAttribute('r', 4 + Math.random() * 5);
        c.setAttribute('fill', i % 3 ? col : '#FFC93C'); fx.appendChild(c);
        const a = Math.random() * Math.PI - Math.PI, d = 50 + Math.random() * 70;
        c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .6 + 90}px)`, opacity: 0 }], { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => c.remove();
      }
    }
    hearts() {
      const fx = this.q('.rm-fx');
      for (let i = 0; i < 4; i++) {
        const g = document.createElementNS(NS, 'path');
        const x = 130 + Math.random() * 140, y = 120;
        g.setAttribute('d', `M${x} ${y} c-6 -10 -22 -6 -20 6 c2 10 20 20 20 20 c0 0 18 -10 20 -20 c2 -12 -14 -16 -20 -6Z`);
        g.setAttribute('fill', i % 2 ? '#FF48B0' : '#FFC93C'); g.setAttribute('stroke', INK); g.setAttribute('stroke-width', '3');
        fx.appendChild(g);
        g.animate([{ transform: 'translate(0,0) scale(.4)', opacity: 0 }, { transform: 'translate(0,-40px) scale(1)', opacity: 1, offset: .3 }, { transform: `translate(${(Math.random() - .5) * 60}px,-150px) scale(.8)`, opacity: 0 }], { duration: 1400, delay: i * 130, easing: 'ease-out', fill: 'both' }).onfinish = () => g.remove();
      }
    }
    async act(name) {
      const B = '.rm-body', E = { easing: 'cubic-bezier(.3,1.5,.5,1)' };
      switch (name) {
        case 'enter':
          await this.anim(B, [{ transform: 'translateY(-260px) scale(.9,1.1)' }, { transform: 'translateY(0) scale(1.18,.8)', offset: .62 }, { transform: 'translateY(-26px) scale(.95,1.06)', offset: .82 }, { transform: 'translateY(0) scale(1,1)' }], { duration: 800, easing: 'ease-in' })?.finished; break;
        case 'hop':
        case 'bounce':
          this.anim('.rm-shadow', [{ transform: 'scale(1)' }, { transform: 'scale(.7)' }, { transform: 'scale(1)' }], { duration: 560 });
          await this.anim(B, [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(6px) scale(1.12,.88)', offset: .15 }, { transform: 'translateY(-46px) scale(.94,1.08)', offset: .5 }, { transform: 'translateY(0) scale(1.1,.9)', offset: .82 }, { transform: 'translateY(0) scale(1,1)' }], { duration: 560 })?.finished; break;
        case 'nod':
          this.mouth('smile');
          await this.anim(B, [{ transform: 'translateY(0)' }, { transform: 'translateY(12px) scaleY(.96)' }, { transform: 'translateY(0)' }, { transform: 'translateY(12px) scaleY(.96)' }, { transform: 'translateY(0)' }], { duration: 640 })?.finished; break;
        case 'shake': {
          const k = this._m; this.mouth('sad');
          await this.anim(B, [{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(0)' }], { duration: 680, easing: 'ease-in-out' })?.finished;
          this.mouth(k === 'sad' ? 'smile' : k); break;
        }
        case 'eat':
          this.mouth('open'); await wait(260);
          for (let i = 0; i < 4; i++) { this.mouth(i % 2 ? 'smile' : 'chew'); this.anim(B, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.04,.96)' }, { transform: 'scale(1,1)' }], { duration: 200 }); if (i === 0) this.crumbs(); await wait(200); }
          this.mouth('smile'); this.hearts(); break;
        case 'drink':
          this.mouth('o'); await wait(320);
          for (let i = 0; i < 3; i++) { this.mouth('gulp'); this.anim(B, [{ transform: 'scale(1,1)' }, { transform: 'scale(.97,1.04)' }, { transform: 'scale(1,1)' }], { duration: 260 }); await wait(140); this.mouth('o'); await wait(140); }
          this.tint('normal'); this.mouth('smile'); this.hearts();
          this.q('.rm-sweat') && (this.q('.rm-sweat').style.opacity = 0); break;
        case 'rumble': {
          this.mouth('drool');
          const r = this.q('.rm-rumble'); r.style.transition = 'opacity .2s'; r.style.opacity = 1;
          await this.anim(B, Array.from({ length: 11 }, (_, i) => ({ transform: `translateX(${i % 2 ? 5 : -5}px) rotate(${i % 2 ? .8 : -.8}deg)` })).concat({ transform: 'none' }), { duration: 900, easing: 'linear' })?.finished;
          setTimeout(() => { r.style.opacity = 0; }, 400); break;
        }
        case 'pant': {
          this.mouth('tongue'); this.tint('thirsty');
          const s = this.q('.rm-sweat');
          if (s) { s.style.opacity = 1; s.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(40px)', opacity: 0 }], { duration: 1100, iterations: 2 }); }
          await this.anim(B, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.02,.95)' }, { transform: 'scale(1,1)' }, { transform: 'scale(1.02,.95)' }, { transform: 'scale(1,1)' }, { transform: 'scale(1.02,.95)' }, { transform: 'scale(1,1)' }], { duration: 1300, easing: 'ease-in-out' })?.finished; break;
        }
        case 'wave':
          await this.anim('.rm-armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-130deg)' }, { transform: 'rotate(-95deg)' }, { transform: 'rotate(-130deg)' }, { transform: 'rotate(-95deg)' }, { transform: 'rotate(0)' }], { duration: 1100, easing: 'ease-in-out' })?.finished; break;
        case 'cheer':
          this.mouth('open');
          this.anim('.rm-armL', [{ transform: 'rotate(0)' }, { transform: 'rotate(140deg)' }, { transform: 'rotate(120deg)' }, { transform: 'rotate(140deg)' }, { transform: 'rotate(0)' }], { duration: 1100, easing: 'ease-in-out' });
          this.anim('.rm-armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-140deg)' }, { transform: 'rotate(-120deg)' }, { transform: 'rotate(-140deg)' }, { transform: 'rotate(0)' }], { duration: 1100, easing: 'ease-in-out' });
          await this.act('bounce'); await this.act('bounce'); this.mouth('smile'); break;
        case 'give':
          await this.anim('.rm-armR', [{ transform: 'rotate(0)' }, { transform: 'rotate(-70deg)' }, { transform: 'rotate(-70deg)' }, { transform: 'rotate(0)' }], { duration: 900, easing: 'ease-in-out' })?.finished; break;
      }
      return this;
    }
    destroy() { this._alive = false; this.el.getAnimations ? this.el.getAnimations({ subtree: true }).forEach(a => a.cancel()) : 0; this.el.remove(); }
  }

  global.RisoMonsters = { create: (k, o) => new Monster(k, o), PAL, MOUTH, fur };
})(window);
