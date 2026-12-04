/*!
 * food-friends v1.0 — four rigged, procedurally animated chubby 2D food characters (SVG custom elements).
 * Needs kit/rig-core.js (and kit/flags.js for the optional pin flag).
 *
 *   <food-rice   mood="happy" flag="cn"></food-rice>     porcelain bowl, fluffy rice, chopsticks, steam
 *   <food-fish   flag="uk"></food-fish>                  crispy battered fish + paper cone of chips + ketchup
 *   <food-paella flag="es"></food-paella>                black pan, saffron rice, hopping prawns, mussels, lemon
 *   <food-sushi  flag="jp"></food-sushi>                 salmon nigiri with a nori belt and a wobbly salmon "hairdo"
 *
 * Every friend: moods (calm happy excited surprised curious thinking sad sleepy love), blink, saccades, `track`,
 * hop() jump(n) wiggle() dance() cheer() shake() nod() wave() talk(sec) signature() poke() emit(type,n)
 * setAudioLevel(0..1) lookAt(x,y) highlight(part) toSVG() toPNG(w) step(dt). Attribute flag="cn|ru|uk|us|it|es|jp".
 *
 * Art & rigs made for the spotlight- project. Free to reuse in your own projects.
 */
(function () {
  'use strict';
  const R = window.RigCore;
  const { RigElement, eyeMarkup, eyeDefs, cheekMarkup, cheekDef, stop, tf, f1, bell, env, rnd, clamp } = R;

  /* seeded random so the art is identical every time */
  function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  const GROUND = 372;

  class FoodBase extends RigElement {
    static get observedAttributes() { return ['mood', 'paused', 'idle', 'flag']; }
    attributeChangedCallback(n, o, v) { super.attributeChangedCallback(n, o, v); if (n === 'flag' && this._built) this._render(); }
    _flagMarkup(id) {
      const code = this.getAttribute('flag'); const C = this.constructor;
      if (!code || !window.FlagKit) { this._waver = null; return ''; }
      const [x, y, hgt] = C.flagPole;
      this._waver = FlagKit.svgWaver(id + 'f', code, { w: 92, slices: 30 });
      return `<g data-rig="flag" data-part="flag"><g transform="translate(${x} ${y})">
        <path d="M0 0V${-hgt}" stroke="#7a4c22" stroke-width="7" stroke-linecap="round"/><path d="M-1.6 -4V${-hgt + 4}" stroke="#e8b37a" stroke-width="2.2" stroke-linecap="round"/>
        <g transform="translate(2 ${-hgt + 2})">${this._waver.markup}</g>
        <circle cy="${-hgt - 4}" r="7" fill="#FFC64A" stroke="#a8741d" stroke-width="2"/></g></g>`;
    }
    _flagPulse() { this._flagPower = 2.6; }
    _poseCommon(ch, dt, t) {
      const g = this._g, C = this.constructor, sq = ch.squash + ch.breath * 0.012;
      const fx = C.faceAt[0], fy = C.faceAt[1];
      tf(g.root, `translate(200 ${f1(GROUND + ch.lift)}) rotate(${f1(ch.lean * 0.6)}) scale(${(1 - sq * 0.6).toFixed(4)} ${(1 + sq).toFixed(4)}) translate(-200 ${-GROUND})`);
      if (g.shadow) { const k = clamp(1 + ch.lift / 260, 0.45, 1.1); tf(g.shadow, `translate(200 ${GROUND + 4}) scale(${k.toFixed(3)} ${k.toFixed(3)})`); g.shadow.setAttribute('opacity', (0.22 * k).toFixed(3)); }
      tf(g.face, `translate(${fx} ${f1(fy + ch.headBob)}) rotate(${f1(ch.tilt * 0.22 + ch.headRot * 0.45)}) translate(${-fx} ${-fy})`);
      const sway = Math.sin(t * 2.1) * 4 * ch.amp;
      if (g.armL) tf(g.armL, `translate(${C.armL[0]} ${C.armL[1]}) rotate(${f1(18 + ch.armL + sway)})`);
      if (g.armR) tf(g.armR, `translate(${C.armR[0]} ${C.armR[1]}) rotate(${f1(-18 - ch.armR - sway)})`);
      if (g.flag && this._waver) {
        this._flagPower = (this._flagPower || 1) + (1 - (this._flagPower || 1)) * Math.min(1, dt * 1.2);
        const [x, y] = C.flagPole;
        tf(g.flag, `rotate(${f1(-ch.lean * 0.5 + Math.sin(t * 1.7) * 2)} ${x} ${y})`);
        this._waver.update(this.shadowRoot, t, this._flagPower + Math.abs(ch.lean) * 0.04);
      }
    }
    poke() {
      const r = Math.random();
      if (r < 0.3) { this.hop(); this.emit('sparkle', 3); }
      else if (r < 0.55) { this.wiggle(1.4); this.emit('heart', 2); }
      else this.signature();
      this._flagPulse();
      this.dispatchEvent(new CustomEvent('friend-poke', { bubbles: true, composed: true }));
    }
    _arm(side, fill, line) {
      return `<g data-rig="arm${side}" data-part="arm"><rect x="-11" y="-6" width="22" height="50" rx="11" fill="${fill}" stroke="${line}" stroke-width="4"/><ellipse cx="-3" cy="8" rx="4" ry="9" fill="#fff" opacity=".35"/></g>`;
    }
    _feet(fill, line) {
      return `<g data-part="feet"><ellipse cx="160" cy="364" rx="26" ry="14" fill="${fill}" stroke="${line}" stroke-width="4"/><ellipse cx="240" cy="364" rx="26" ry="14" fill="${fill}" stroke="${line}" stroke-width="4"/>
        <ellipse cx="152" cy="358" rx="8" ry="4" fill="#fff" opacity=".4"/><ellipse cx="232" cy="358" rx="8" ry="4" fill="#fff" opacity=".4"/></g>`;
    }
    _face(id, o) {
      const C = this.constructor;
      return `<g data-rig="face" data-part="face">
        ${cheekMarkup(id, 'L', C.cheeks[0][0], C.cheeks[0][1], 20, 12)}${cheekMarkup(id, 'R', C.cheeks[1][0], C.cheeks[1][1], 20, 12)}
        ${eyeMarkup(id, 'L', o)}${eyeMarkup(id, 'R', o)}
        <g><path data-rig="mouth" d="" fill="${o.mouth || '#7a2236'}" stroke="${o.line || '#2b2238'}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/></g>
      </g>`;
    }
    _defs(id, o) { return eyeDefs(id, o) + cheekDef(id, o.cheek); }
  }

  /* ═════════════════════ RICE BOWL ═════════════════════ */
  class FoodRice extends FoodBase {
    static get prefix() { return 'rice'; }
    static get viewBox() { return '0 0 400 400'; }
    static get exportViewBox() { return '-20 -60 440 470'; }
    static get label() { return 'Rice bowl character'; }
    static get eyes() { return { L: [158, 262], R: [242, 262] }; }
    static get mouthAt() { return [200, 294]; }
    static get mouthW() { return 15; }
    static get faceAt() { return [200, 270]; }
    static get cheeks() { return [[122, 290], [278, 290]]; }
    static get armL() { return [80, 238]; }
    static get armR() { return [320, 238]; }
    static get emitAt() { return [200, 90]; }
    static get flagPole() { return [118, 168, 150]; }
    get rigNames() { return ['root', 'shadow', 'face', 'armL', 'armR', 'sticks', 'steam', 'mound', 'flag', 'grains']; }
    springs() { return { sticks: [0, 140, 8] }; }
    markup(id) {
      const L = '#2b2238', u = n => `url(#${id}-${n})`, rr = seeded(7);
      /* fluffy rice dome: scalloped outline */
      let dome = 'M76 206';
      const N = 15;
      for (let i = 0; i <= N; i++) {
        const a = Math.PI + (i / N) * Math.PI, rx = 126, ry = 112;
        const x = 200 + Math.cos(a) * rx, y = 206 + Math.sin(a) * ry;
        const am = Math.PI + ((i - 0.5) / N) * Math.PI, bump = 16;
        const cx = 200 + Math.cos(am) * (rx + bump), cy = 206 + Math.sin(am) * (ry + bump);
        dome += i === 0 ? '' : `Q${f1(cx)} ${f1(cy)} ${f1(x)} ${f1(y)}`;
      }
      dome += 'Z';
      let grains = '';
      for (let i = 0; i < 34; i++) {
        const a = Math.PI + rr() * Math.PI, d = Math.sqrt(rr());
        const x = 200 + Math.cos(a) * 112 * d, y = 200 + Math.sin(a) * 96 * d;
        grains += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="4.2" ry="8" transform="rotate(${f1(rr() * 180)} ${f1(x)} ${f1(y)})" fill="#fff" stroke="#c4cde3" stroke-width="1.6"/>`;
      }
      const swirl = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C0-10 14-10 14 0C14 14-8 16-12 2C-16-14 8-24 22-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`;
      return `<defs>${this._defs(id, { rx: 15, ry: 18, lid: '#F3F6FF' })}
        <linearGradient id="${id}-bowl" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FFFFFF')}${stop(0.5, '#EEF3FF')}${stop(1, '#C9D6F5')}</linearGradient>
        <linearGradient id="${id}-blue" x1="0" y1="0" x2="1" y2="1">${stop(0, '#5B8BFF')}${stop(0.55, '#2F5BD3')}${stop(1, '#1D3A9E')}</linearGradient>
        <radialGradient id="${id}-rice" cx=".4" cy=".35" r=".75">${stop(0, '#FFFFFF')}${stop(0.7, '#F7F9FF')}${stop(1, '#DCE3F2')}</radialGradient>
        <linearGradient id="${id}-stick" x1="0" y1="0" x2="1" y2="0">${stop(0, '#FFB46B')}${stop(0.5, '#F08A3C')}${stop(1, '#C0601F')}</linearGradient>
        <clipPath id="${id}-bclip"><path d="M72 206H328C328 288 282 334 200 336C118 334 72 288 72 206Z"/></clipPath>
      </defs>
      <ellipse data-rig="shadow" rx="132" ry="16" fill="#1b1538" opacity=".22"/>
      <g data-rig="steam" opacity=".85" style="filter:drop-shadow(0 0 2px rgba(120,140,200,.6))">
        <path d="M150 90C138 70 162 58 150 36C140 18 158 8 152-8" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
        <path d="M206 70C194 50 218 38 206 16C196-2 214-12 208-28" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
        <path d="M258 92C246 72 270 60 258 38C248 20 266 10 260-6" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
      </g>
      <g data-rig="root">
        ${this._feet('#2F5BD3', L)}
        ${this._flagMarkup(id)}
        <g data-rig="sticks" data-part="sticks">
          <path d="M226 150L372 54" stroke="${L}" stroke-width="16" stroke-linecap="round"/><path d="M226 150L372 54" stroke="${u('stick')}" stroke-width="9" stroke-linecap="round"/>
          <path d="M240 162L382 82" stroke="${L}" stroke-width="16" stroke-linecap="round"/><path d="M240 162L382 82" stroke="${u('stick')}" stroke-width="9" stroke-linecap="round"/>
          <path d="M330 84L368 59M342 110L376 91" stroke="#FFD9A8" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g data-rig="mound" data-part="rice">
          <path d="${dome}" fill="${u('rice')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <g data-rig="grains">${grains}</g>
          <path d="M120 150C136 124 160 110 186 106" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/>
        </g>
        ${this._arm('L', '#F3F6FF', L)}${this._arm('R', '#F3F6FF', L)}
        <g data-part="bowl">
          <path d="M150 328L156 352Q200 362 244 352L250 328Z" fill="#C9D6F5" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M72 206H328C328 288 282 334 200 336C118 334 72 288 72 206Z" fill="${u('bowl')}"/>
          <g clip-path="${u('bclip')}">
            <path d="M60 306C110 286 140 318 190 300C240 282 270 314 340 290V360H60Z" fill="${u('blue')}"/>
            ${swirl(112, 318, 0.9)}${swirl(212, 316, 1)}${swirl(292, 306, 0.8)}
            <path d="M60 224H340" stroke="#2F5BD3" stroke-width="5"/><path d="M60 234H340" stroke="#2F5BD3" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round"/>
            <ellipse cx="116" cy="246" rx="16" ry="40" fill="#fff" opacity=".55" transform="rotate(18 116 246)"/>
          </g>
          <path d="M72 206H328C328 288 282 334 200 336C118 334 72 288 72 206Z" fill="none" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M66 206H334" stroke="${L}" stroke-width="10" stroke-linecap="round"/><path d="M70 205H330" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
        </g>
        ${this._face(id, { rx: 15, ry: 18, lid: '#F3F6FF', cheek: '#FF7E9D' })}
      </g>`;
    }
    pose(ch, dt, t) {
      this._poseCommon(ch, dt, t);
      const g = this._g, s = this._s;
      s.sticks.t = -ch.lean * 0.4;
      tf(g.sticks, `rotate(${f1(s.sticks.v + Math.sin(t * 2.4) * 1.5 * ch.amp + (ch.drum || 0))} 232 156)`);
      tf(g.mound, `translate(0 ${f1(-Math.max(0, ch.breath) * 1.5 + (ch.pop || 0))})`);
      /* steam drifts up and fades on a loop */
      const k = (t * 0.35) % 1;
      tf(g.steam, `translate(${f1(Math.sin(t * 1.3) * 6)} ${f1(-k * 26 + ch.lift)})`);
      g.steam.setAttribute('opacity', (0.75 * Math.sin(k * Math.PI)).toFixed(3));
    }
    /* chopsticks drum on the rim, grains pop out */
    signature() {
      this.emit('grain', 6); this.emit('steam', 2);
      this._s.sticks.kick(220);
      return this.act(1.6, (p, t, ch) => { const e = env(p, 6); ch.drum = Math.sin(t * 28) * 10 * e; ch.pop = -Math.abs(Math.sin(t * 14)) * 6 * e; ch.happy += e; ch.squash += Math.sin(t * 28) * 0.02 * e; }, 'sig');
    }
  }

  /* ═════════════════════ FISH & CHIPS ═════════════════════ */
  class FoodFish extends FoodBase {
    static get prefix() { return 'fish'; }
    static get viewBox() { return '0 0 400 400'; }
    static get exportViewBox() { return '-20 -40 440 450'; }
    static get label() { return 'Fish and chips character'; }
    static get eyes() { return { L: [158, 238], R: [232, 238] }; }
    static get mouthAt() { return [195, 272]; }
    static get mouthW() { return 15; }
    static get faceAt() { return [195, 252]; }
    static get cheeks() { return [[124, 266], [266, 266]]; }
    static get armL() { return [84, 286]; }
    static get armR() { return [304, 284]; }
    static get emitAt() { return [200, 120]; }
    static get flagPole() { return [128, 160, 140]; }
    get rigNames() { return ['root', 'shadow', 'face', 'armL', 'armR', 'tail', 'chips', 'chip0', 'chip1', 'chip2', 'chip3', 'chip4', 'ketchup', 'flag', 'fishBody'];  }
    springs() { return { tail: [0, 90, 6] }; }
    markup(id) {
      const L = '#2b2238', u = n => `url(#${id}-${n})`, rr = seeded(11);
      /* crispy batter outline: lumpy ellipse */
      let crust = '';
      const N = 22;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2, rx = 138 + (rr() - 0.5) * 8, ry = (Math.cos(a) < 0 ? 84 + Math.cos(a) * 14 : 94) + (rr() - 0.5) * 8;
        const x = 190 + Math.cos(a) * rx, y = 254 + Math.sin(a) * ry;
        if (i === 0) crust = `M${f1(x)} ${f1(y)}`;
        else { const am = ((i - 0.5) / N) * Math.PI * 2; crust += `Q${f1(190 + Math.cos(am) * (rx + 11))} ${f1(254 + Math.sin(am) * (ry + 11))} ${f1(x)} ${f1(y)}`; }
      }
      crust += 'Z';
      let crumbs = '';
      for (let i = 0; i < 26; i++) {
        const a = rr() * Math.PI * 2, d = 0.35 + rr() * 0.6, x = 190 + Math.cos(a) * 118 * d, y = 254 + Math.sin(a) * 80 * d;
        if (Math.abs(x - 195) < 70 && y > 215 && y < 290) continue;
        crumbs += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2 + rr() * 3)}" fill="${rr() > 0.5 ? '#FFE7A3' : '#C97A1E'}" opacity=".8"/>`;
      }
      const chip = (i, x, y, rot, h) => `<g data-rig="chip${i}"><g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-12" y="${-h}" width="24" height="${h + 20}" rx="7" fill="${u('chip')}" stroke="${L}" stroke-width="4"/><path d="M-5 ${-h + 8}V-4" stroke="#FFF3C4" stroke-width="4" stroke-linecap="round" opacity=".8"/><circle cx="5" cy="${-h + 14}" r="2.4" fill="#D28B2C"/></g></g>`;
      return `<defs>${this._defs(id, { rx: 15, ry: 18, lid: '#F6C760', line: L })}
        <radialGradient id="${id}-batter" cx=".38" cy=".3" r=".85">${stop(0, '#FFE69A')}${stop(0.45, '#FFC85A')}${stop(0.85, '#EC9A2E')}${stop(1, '#C9741C')}</radialGradient>
        <linearGradient id="${id}-chip" x1="0" y1="0" x2="1" y2="0">${stop(0, '#FFE08A')}${stop(0.6, '#FFC94F')}${stop(1, '#E59B2C')}</linearGradient>
        <linearGradient id="${id}-cone" x1="0" y1="0" x2="1" y2="0">${stop(0, '#fff')}${stop(1, '#E9E2F5')}</linearGradient>
        <pattern id="${id}-stripe" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(12)"><rect width="34" height="34" fill="#fff"/><rect width="15" height="34" fill="#FF5A4E"/></pattern>
        <radialGradient id="${id}-sauce" cx=".4" cy=".3" r=".8">${stop(0, '#FF7A6A')}${stop(1, '#C8202A')}</radialGradient>
      </defs>
      <ellipse data-rig="shadow" rx="160" ry="16" fill="#1b1538" opacity=".22"/>
      <g data-rig="root">
        <g data-rig="chips" data-part="chips">
          ${chip(0, 292, 150, -16, 70)}${chip(1, 318, 140, -4, 82)}${chip(2, 344, 146, 10, 74)}${chip(3, 306, 160, 22, 58)}${chip(4, 336, 162, -26, 56)}
          <path d="M264 158H372L344 330H292Z" fill="${u('stripe')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M258 152H378V176H258Z" fill="#fff" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M276 184L300 318" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
        </g>
        <g data-rig="ketchup" data-part="ketchup" transform="translate(286 6)">
          <path d="M42 318H96L92 354Q69 362 46 354Z" fill="#F7F3FF" stroke="${L}" stroke-width="4.5" stroke-linejoin="round"/>
          <ellipse cx="69" cy="318" rx="27" ry="9" fill="${u('sauce')}" stroke="${L}" stroke-width="4.5"/>
          <path d="M58 300C58 286 80 286 80 300C80 310 69 316 69 316C69 316 58 310 58 300Z" fill="${u('sauce')}" stroke="${L}" stroke-width="4"/>
          <circle cx="64" cy="296" r="3" fill="#fff" opacity=".8"/>
        </g>
        ${this._feet('#E39A2C', L)}
        ${this._flagMarkup(id)}
        <g data-rig="tail" data-part="tail">
          <path d="M70 236C46 210 22 196 2 200C14 224 14 252 2 278C24 282 50 268 72 250Z" fill="${u('batter')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M54 234L18 212M54 248L18 266" stroke="#C9741C" stroke-width="4" stroke-linecap="round" opacity=".7"/>
        </g>
        ${this._arm('L', '#FFC85A', L)}${this._arm('R', '#FFC85A', L)}
        <g data-rig="fishBody" data-part="fish">
          <path d="${crust}" fill="${u('batter')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          ${crumbs}
          <path d="M96 196C116 168 150 154 188 152" fill="none" stroke="#FFF3C4" stroke-width="9" stroke-linecap="round" opacity=".9"/>
          <path d="M250 300C236 320 210 332 182 334" fill="none" stroke="#C9741C" stroke-width="6" stroke-linecap="round" opacity=".45"/>
          <g transform="translate(250 196) rotate(-24)"><path d="M0 0C8-10 26-10 30 2C26 10 8 10 0 0Z" fill="#FFF7BD" stroke="${L}" stroke-width="3.5"/><path d="M5 1H24" stroke="#E7C23E" stroke-width="2.5"/></g>
        </g>
        ${this._face(id, { rx: 15, ry: 18, lid: '#F6C760', cheek: '#FF6F7D' })}
      </g>`;
    }
    pose(ch, dt, t) {
      this._poseCommon(ch, dt, t);
      const g = this._g, s = this._s;
      s.tail.t = Math.sin(t * 2.6) * 10 * ch.amp + (ch.flap || 0);
      tf(g.tail, `rotate(${f1(s.tail.v)} 70 244)`);
      for (let i = 0; i < 5; i++) {
        const j = (ch.chipJump || 0) * Math.max(0, Math.sin(t * 16 + i * 1.3));
        tf(g['chip' + i], `translate(0 ${f1(Math.sin(t * 2 + i) * 2 * ch.amp - j)})`);
      }
      tf(g.chips, `rotate(${f1(-ch.lean * 0.3 + Math.sin(t * 1.4) * 1.2)} 318 330)`);
      tf(g.fishBody, `translate(0 ${f1(Math.max(0, ch.breath) * -1.4)})`);
    }
    /* tail flaps, chips jump in their cone */
    signature() {
      this.emit('crumb', 6); this._s.tail.kick(300);
      return this.act(1.7, (p, t, ch) => { const e = env(p, 6); ch.flap = Math.sin(t * 22) * 24 * e; ch.chipJump = 18 * e; ch.happy += e; ch.lean += Math.sin(t * 11) * 3 * e; }, 'sig');
    }
  }

  /* ═════════════════════ PAELLA PAN ═════════════════════ */
  class FoodPaella extends FoodBase {
    static get prefix() { return 'paella'; }
    static get viewBox() { return '0 0 400 400'; }
    static get exportViewBox() { return '-40 -50 480 460'; }
    static get label() { return 'Paella pan character'; }
    static get eyes() { return { L: [158, 276], R: [242, 276] }; }
    static get mouthAt() { return [200, 306]; }
    static get mouthW() { return 14; }
    static get faceAt() { return [200, 290]; }
    static get cheeks() { return [[118, 298], [282, 298]]; }
    static get armL() { return [44, 266]; }
    static get armR() { return [356, 266]; }
    static get emitAt() { return [200, 130]; }
    static get flagPole() { return [290, 196, 150]; }
    get rigNames() { return ['root', 'shadow', 'face', 'armL', 'armR', 'prawn0', 'prawn1', 'prawn2', 'steam', 'lemon', 'flag', 'rice'];  }
    markup(id) {
      const L = '#2b2238', u = n => `url(#${id}-${n})`, rr = seeded(23);
      let rice = '';
      for (let i = 0; i < 70; i++) {
        const a = rr() * Math.PI * 2, d = Math.sqrt(rr()), x = 200 + Math.cos(a) * 150 * d, y = 214 + Math.sin(a) * 46 * d;
        rice += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="3.2" ry="5.4" transform="rotate(${f1(rr() * 180)} ${f1(x)} ${f1(y)})" fill="${rr() > 0.4 ? '#FFE07A' : '#F6B53A'}"/>`;
      }
      let peas = '';
      [[118, 206], [150, 234], [246, 236], [276, 200], [180, 196], [300, 226], [104, 228], [232, 190]].forEach(([x, y]) => { peas += `<circle cx="${x}" cy="${y}" r="7" fill="#6CC04A" stroke="${L}" stroke-width="2.5"/><circle cx="${x - 2}" cy="${y - 2}" r="2" fill="#fff" opacity=".7"/>`; });
      const pepper = [[136, 222, 20], [262, 212, -30], [196, 238, 60], [226, 202, 10]].map(([x, y, r]) => `<path d="M${x - 14} ${y}Q${x} ${y - 8} ${x + 14} ${y}" transform="rotate(${r} ${x} ${y})" fill="none" stroke="#E8453C" stroke-width="7" stroke-linecap="round"/>`).join('');
      const mussel = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-22 0C-18-14 18-14 22 0C18 12-18 12-22 0Z" fill="#2E2A3E" stroke="${L}" stroke-width="3"/><path d="M-14-2C-8-8 8-8 14-2" fill="none" stroke="#7C7896" stroke-width="3" stroke-linecap="round"/><ellipse cx="0" cy="3" rx="11" ry="5" fill="#FF9B6B"/></g>`;
      const prawn = (i, x, y, r, s) => `<g data-rig="prawn${i}" data-part="prawn"><g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
          <path d="M-26 6C-30-14-10-30 10-26C26-22 30-6 22 6C16 0 8-6-2-6C-12-6-18 0-16 10Z" fill="url(#${id}-prawn)" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M-8-22C-4-14-4-8-6-4M6-24C8-16 6-10 4-6M17-17C16-10 13-6 10-2" stroke="#E2593E" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          <path d="M-16 10L-30 16L-24 4Z" fill="#FF7A52" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="18" cy="-12" r="3" fill="${L}"/><path d="M22-18C34-30 44-30 52-26M22-16C34-24 42-22 48-16" stroke="${L}" stroke-width="2" fill="none" stroke-linecap="round"/></g></g>`;
      return `<defs>${this._defs(id, { rx: 14, ry: 16, ring: '#fff', lid: '#2E2A3E', line: '#FFFFFF', lw: 5 })}
        <linearGradient id="${id}-pan" x1="0" y1="0" x2="0" y2="1">${stop(0, '#4A4560')}${stop(0.5, '#2A2638')}${stop(1, '#16131F')}</linearGradient>
        <radialGradient id="${id}-rice" cx=".45" cy=".4" r=".7">${stop(0, '#FFE58A')}${stop(0.7, '#FFC93C')}${stop(1, '#E89A1E')}</radialGradient>
        <linearGradient id="${id}-prawn" x1="0" y1="0" x2="1" y2="1">${stop(0, '#FFB08A')}${stop(0.6, '#FF7A52')}${stop(1, '#E2593E')}</linearGradient>
        <clipPath id="${id}-rclip"><ellipse cx="200" cy="214" rx="156" ry="50"/></clipPath>
      </defs>
      <ellipse data-rig="shadow" rx="176" ry="17" fill="#1b1538" opacity=".24"/>
      <g data-rig="steam" opacity=".8" style="filter:drop-shadow(0 0 2px rgba(120,140,200,.6))">
        <path d="M130 150C118 130 142 118 130 96C120 78 138 68 132 52" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
        <path d="M262 140C250 120 274 108 262 86C252 68 270 58 264 42" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
      </g>
      <g data-rig="root">
        ${this._feet('#2E2A3E', L)}
        ${this._arm('L', '#3A3550', L)}${this._arm('R', '#3A3550', L)}
        <g data-part="pan">
          <path d="M22 238C8 230 0 246 10 254C20 262 36 252 40 244" fill="none" stroke="${L}" stroke-width="14" stroke-linecap="round"/>
          <path d="M378 238C392 230 400 246 390 254C380 262 364 252 360 244" fill="none" stroke="${L}" stroke-width="14" stroke-linecap="round"/>
          <path d="M34 214C34 290 108 342 200 342C292 342 366 290 366 214Z" fill="${u('pan')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M60 262C84 300 136 322 200 324" fill="none" stroke="#6E6886" stroke-width="7" stroke-linecap="round" opacity=".6"/>
          <ellipse cx="200" cy="214" rx="168" ry="58" fill="#1E1A2A" stroke="${L}" stroke-width="5"/>
          <ellipse cx="200" cy="208" rx="166" ry="54" fill="none" stroke="#5E5876" stroke-width="3" opacity=".8"/>
        </g>
        <g data-rig="rice" data-part="rice">
          <ellipse cx="200" cy="214" rx="156" ry="50" fill="${u('rice')}"/>
          <g clip-path="${u('rclip')}">${rice}${peas}${pepper}</g>
          ${mussel(156, 196, -12)}${mussel(250, 226, 18)}${mussel(320, 206, 30)}
        </g>
        ${prawn(0, 100, 210, -10, 1)}${prawn(1, 206, 216, 8, 1.1)}${prawn(2, 292, 188, -20, 0.95)}
        <g data-rig="lemon" data-part="lemon"><g transform="translate(176 180)"><path d="M-30 4A30 30 0 0 1 30 4Z" fill="#FFF07A" stroke="${L}" stroke-width="3.5"/><path d="M-24 3A24 24 0 0 1 24 3Z" fill="#FFE33D"/><path d="M0 2V-20M0 2L-16-14M0 2L16-14" stroke="#FFF8C4" stroke-width="2.5"/></g></g>
        ${this._flagMarkup(id)}
        ${this._face(id, { rx: 14, ry: 16, ring: '#fff', lid: '#2E2A3E', line: '#FFFFFF', lw: 5, cheek: '#FF7E9D', mouth: '#FF7E98' })}
      </g>`;
    }
    _face(id, o) {
      /* white mouth outline on the dark pan */
      return super._face(id, Object.assign({}, o, { line: '#FFFFFF' }));
    }
    pose(ch, dt, t) {
      this._poseCommon(ch, dt, t);
      const g = this._g;
      for (let i = 0; i < 3; i++) {
        const h = Math.max(0, Math.sin(t * 9 + i * 2.1)) * (ch.prawnHop || 0) + Math.max(0, Math.sin(t * 1.2 + i * 2)) * 2 * ch.amp;
        tf(g['prawn' + i], `translate(0 ${f1(-h)}) rotate(${f1(Math.sin(t * 9 + i) * (ch.prawnHop || 0) * 0.3)} ${[100, 206, 292][i]} ${[210, 216, 188][i]})`);
      }
      tf(g.lemon, `translate(0 ${f1(-Math.max(0, Math.sin(t * 9 + 1)) * (ch.prawnHop || 0) * 0.5)})`);
      tf(g.rice, `translate(0 ${f1(Math.sin(t * 30) * (ch.sizzle || 0))})`);
      const k = (t * 0.3) % 1;
      tf(g.steam, `translate(${f1(Math.sin(t * 1.1) * 7)} ${f1(-k * 30 + ch.lift)})`);
      g.steam.setAttribute('opacity', (0.7 * Math.sin(k * Math.PI) + (ch.sizzle || 0) * 0.1).toFixed(3));
    }
    /* sizzle: prawns hop, rice shivers, steam puffs */
    signature() {
      this.emit('steam', 3); this.emit('puff', 3);
      return this.act(1.8, (p, t, ch) => { const e = env(p, 6); ch.prawnHop = 26 * e; ch.sizzle = 1.6 * e; ch.happy += e; ch.squash += Math.sin(t * 30) * 0.012 * e; }, 'sig');
    }
  }

  /* ═════════════════════ SALMON NIGIRI ═════════════════════ */
  class FoodSushi extends FoodBase {
    static get prefix() { return 'sushi'; }
    static get viewBox() { return '0 0 400 400'; }
    static get exportViewBox() { return '-20 -50 440 460'; }
    static get label() { return 'Sushi character'; }
    static get eyes() { return { L: [158, 262], R: [242, 262] }; }
    static get mouthAt() { return [200, 296]; }
    static get mouthW() { return 15; }
    static get faceAt() { return [200, 270]; }
    static get cheeks() { return [[122, 292], [278, 292]]; }
    static get armL() { return [86, 262]; }
    static get armR() { return [314, 262]; }
    static get emitAt() { return [200, 110]; }
    static get flagPole() { return [252, 160, 140]; }
    get rigNames() { return ['root', 'shadow', 'face', 'armL', 'armR', 'salmon', 'flag', 'buddy', 'buddyFace'];  }
    springs() { return { salmon: [0, 70, 5], salmonY: [0, 90, 7] }; }
    markup(id) {
      const L = '#2b2238', u = n => `url(#${id}-${n})`, rr = seeded(5);
      let grains = '';
      for (let i = 0; i < 40; i++) {
        const x = 100 + rr() * 200, y = 214 + rr() * 118;
        grains += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="4" ry="7.5" transform="rotate(${f1(rr() * 180)} ${f1(x)} ${f1(y)})" fill="#fff" stroke="#D3DBEC" stroke-width="1.6"/>`;
      }
      let fat = '';
      [[-0.62, 0.9], [-0.3, 1], [0.02, 1], [0.34, 1], [0.64, 0.85]].forEach(([k, l]) => {
        const x = 200 + k * 150;
        fat += `<path d="M${f1(x - 18)} ${f1(150 + Math.abs(k) * 26)}C${f1(x + 2)} ${f1(176)} ${f1(x - 4)} ${f1(200)} ${f1(x + 16)} ${f1(214 + (1 - l) * 20)}" fill="none" stroke="#FFE3D4" stroke-width="9" stroke-linecap="round" opacity=".95"/>`;
      });
      return `<defs>${this._defs(id, { rx: 15, ry: 18, lid: '#F3F6FF' })}
        <linearGradient id="${id}-rice" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FFFFFF')}${stop(0.7, '#F4F6FC')}${stop(1, '#D6DDEE')}</linearGradient>
        <linearGradient id="${id}-salmon" x1="0" y1="0" x2="1" y2="1">${stop(0, '#FFB38A')}${stop(0.5, '#FF8A5C')}${stop(1, '#EE6A45')}</linearGradient>
        <linearGradient id="${id}-nori" x1="0" y1="0" x2="0" y2="1">${stop(0, '#3E5A4A')}${stop(1, '#1F3329')}</linearGradient>
        <clipPath id="${id}-rclip"><rect x="92" y="196" width="216" height="150" rx="66"/></clipPath>
      </defs>
      <ellipse data-rig="shadow" rx="140" ry="16" fill="#1b1538" opacity=".22"/>
      <g data-rig="root">
        ${this._feet('#F4F6FC', L)}
        ${this._arm('L', '#F7F9FF', L)}${this._arm('R', '#F7F9FF', L)}
        <g data-part="rice">
          <rect x="92" y="196" width="216" height="150" rx="66" fill="${u('rice')}" stroke="${L}" stroke-width="5"/>
          <g clip-path="${u('rclip')}">${grains}<ellipse cx="128" cy="300" rx="14" ry="26" fill="#fff" opacity=".6"/></g>
        </g>
        
        ${this._flagMarkup(id)}
        <g data-rig="salmon" data-part="salmon">
          <path d="M60 214C58 168 120 132 200 132C280 132 344 166 342 214C340 236 320 246 304 230C290 214 270 206 250 210C232 214 216 222 200 222C184 222 168 214 150 210C130 206 110 214 96 230C80 246 62 236 60 214Z" fill="${u('salmon')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          ${fat}
          <path d="M96 172C120 150 156 140 190 140" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/>
        </g>
        ${this._face(id, { rx: 15, ry: 18, lid: '#F3F6FF', cheek: '#FF7E9D' })}
        <g data-rig="buddy" data-part="maki"><g transform="translate(340 326)">
          <rect x="-34" y="-44" width="68" height="62" rx="20" fill="${u('nori')}" stroke="${L}" stroke-width="4"/>
          <ellipse cy="-44" rx="34" ry="13" fill="#fff" stroke="${L}" stroke-width="4"/><ellipse cy="-44" rx="13" ry="6" fill="#FF8A5C"/><ellipse cx="7" cy="-44" rx="5" ry="3" fill="#7CC26B"/>
          <g data-rig="buddyFace"><circle cx="-10" cy="-14" r="4.5" fill="#fff"/><circle cx="10" cy="-14" r="4.5" fill="#fff"/><circle cx="-9" cy="-14" r="2.4" fill="${L}"/><circle cx="11" cy="-14" r="2.4" fill="${L}"/><path d="M-6-4Q0 2 6-4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></g>
        </g></g>
      </g>`;
    }
    pose(ch, dt, t) {
      this._poseCommon(ch, dt, t);
      const g = this._g, s = this._s;
      /* the salmon slice lags behind the body (follow-through) */
      s.salmon.t = -ch.lean * 0.8 + (ch.flip || 0); s.salmonY.t = ch.squash * 60 + Math.min(0, ch.lift) * -0.12;
      tf(g.salmon, `translate(0 ${f1(s.salmonY.v)}) rotate(${f1(s.salmon.v + Math.sin(t * 2) * 1.2 * ch.amp)} 200 214)`);
      const bh = Math.max(0, Math.sin(t * 2.4 + 1)) * 4 * ch.amp + Math.abs(Math.sin(t * 10)) * (ch.buddyHop || 0);
      tf(g.buddy, `translate(0 ${f1(-bh)}) rotate(${f1(Math.sin(t * 2.4) * 3)} 340 340)`);
    }
    /* salmon flips up like a hat, maki buddy hops */
    signature() {
      this.emit('sparkle', 4); this._s.salmon.kick(-260);
      return this.act(1.7, (p, t, ch) => { const e = env(p, 5); ch.flip = -16 * bell(p); ch.buddyHop = 24 * e; ch.happy += e; ch.lift -= bell(p) * 14; }, 'sig');
    }
  }

  const defs = { 'food-rice': FoodRice, 'food-fish': FoodFish, 'food-paella': FoodPaella, 'food-sushi': FoodSushi };
  Object.keys(defs).forEach(tag => { if (!customElements.get(tag)) customElements.define(tag, defs[tag]); });
  window.FoodFriends = defs;
})();
