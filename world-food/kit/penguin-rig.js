/*!
 * chubby-penguin v1.0 — a rigged, procedurally animated 2D SVG penguin host (custom element). Needs kit/rig-core.js.
 *
 *   <chubby-penguin variant="pilot" mood="happy" track></chubby-penguin>
 *
 * variant : pilot (leather cap + goggles + scarf, default) | chef (puffy toque + neckerchief) | plain
 * passport: (boolean) holds a little navy passport in the right flipper
 * Methods : everything from RigCore (setMood hop jump wiggle dance cheer shake nod wave point talk lookAt emit
 *           setAudioLevel highlight toSVG toPNG step) plus waddle(sec) stamp() think(sec) goggles(on)
 * Lip sync: setAudioLevel(v) opens the beak; talk(sec) flaps it procedurally.
 *
 * Art & rig made for the spotlight- project. Free to reuse in your own projects.
 */
(function () {
  'use strict';
  const { RigElement, eyeMarkup, eyeDefs, cheekMarkup, cheekDef, stop, tf, f1, bell, env, clamp } = window.RigCore;
  const GROUND = 452;

  class ChubbyPenguin extends RigElement {
    static get prefix() { return 'pg'; }
    static get viewBox() { return '0 0 400 480'; }
    static get exportViewBox() { return '-30 -40 460 540'; }
    static get aspect() { return '400/480'; }
    static get label() { return 'Chubby penguin'; }
    static get eyes() { return { L: [160, 206], R: [240, 206] }; }
    static get emitAt() { return [200, 70]; }
    static get pupilTravel() { return 6; }
    static get observedAttributes() { return ['mood', 'paused', 'idle', 'variant', 'passport']; }
    attributeChangedCallback(n, o, v) { super.attributeChangedCallback(n, o, v); if (n === 'passport' && this._built) this._render(); }
    get rigNames() { return ['root', 'shadow', 'head', 'armL', 'armR', 'beakTop', 'beakBot', 'beakIn', 'footL', 'footR', 'hat', 'goggles', 'scarfTail', 'body', 'passport']; }
    springs() { return { gog: [0, 90, 12], scarf: [0, 60, 5], hat: [0, 80, 7] }; }
    markup(id) {
      const L = '#1d1838', u = n => `url(#${id}-${n})`, v = this.getAttribute('variant') || 'pilot';
      const pilot = v === 'pilot', chef = v === 'chef';
      const flipper = side => `<g data-rig="arm${side}" data-part="flipper"><g transform="${side === 'R' ? 'scale(-1 1)' : ''}">
          <path d="M6 -6C-24 4-44 50-46 96C-47 118-34 124-22 112C2 88 18 46 20 10C21-2 16-8 6-6Z" fill="${u('ink')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M-6 8C-22 26-32 54-36 84" fill="none" stroke="#7F8FD6" stroke-width="5" stroke-linecap="round" opacity=".55"/></g></g>`;
      const foot = side => `<g data-rig="foot${side}"><path d="M-40 6C-44-8-26-16 0-16C26-16 44-8 40 6C36 14 24 12 18 8C12 14 6 14 0 9C-6 14-12 14-18 8C-24 12-36 14-40 6Z" fill="${u('beak')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/><path d="M-22-9C-10-12 6-12 18-9" stroke="#FFE2A6" stroke-width="4" stroke-linecap="round" fill="none"/></g>`;
      const hat = pilot ? `
        <g data-rig="hat" data-part="hat">
          <path d="M88 150C84 80 140 40 200 40C260 40 316 80 312 150C290 132 250 122 200 122C150 122 110 132 88 150Z" fill="${u('leather')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M200 42V122" stroke="#6B3E1F" stroke-width="4" stroke-dasharray="3 7" stroke-linecap="round"/>
          <path d="M120 74C140 56 168 48 190 48" stroke="#E7AF79" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/>
          <path d="M88 150C76 166 70 196 80 224C92 220 98 200 100 180Z M312 150C324 166 330 196 320 224C308 220 302 200 300 180Z" fill="${u('leather')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M84 142C120 126 160 120 200 120C240 120 280 126 316 142" stroke="#F6E7D0" stroke-width="12" stroke-linecap="round" fill="none"/>
          <path d="M84 142C120 126 160 120 200 120C240 120 280 126 316 142" stroke="${L}" stroke-width="3" stroke-linecap="round" fill="none" stroke-dasharray="1 9"/>
          <g data-rig="goggles">
            <path d="M104 98C140 86 260 86 296 98" stroke="#5A3A86" stroke-width="12" fill="none" stroke-linecap="round"/>
            <g transform="translate(160 92)"><circle r="27" fill="#C7A15A" stroke="${L}" stroke-width="5"/><circle r="19" fill="${u('lens')}"/><path d="M-10-8C-6-13 0-14 5-13" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/></g>
            <g transform="translate(240 92)"><circle r="27" fill="#C7A15A" stroke="${L}" stroke-width="5"/><circle r="19" fill="${u('lens')}"/><path d="M-10-8C-6-13 0-14 5-13" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/></g>
            <path d="M187 92H213" stroke="${L}" stroke-width="6" stroke-linecap="round"/>
          </g>
        </g>` : chef ? `
        <g data-rig="hat" data-part="hat">
          <path d="M122 118C96 108 92 64 124 54C128 22 170 8 196 26C220 6 266 16 270 50C306 54 312 104 280 118Z" fill="#fff" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M150 64C156 46 172 38 188 40M232 40C250 40 262 52 262 66" stroke="#E4E0F2" stroke-width="7" stroke-linecap="round" fill="none"/>
          <path d="M120 108H282V142C240 132 160 132 120 142Z" fill="#F4F1FB" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M150 112V136M180 110V134M210 110V134M240 112V136" stroke="#D9D3EA" stroke-width="3"/>
        </g>` : '<g data-rig="hat"></g>';
      const scarf = v === 'plain' ? '' : `
        <g data-part="scarf">
          <path data-rig="scarfTail" d="M246 300C262 316 270 350 262 384L238 380C244 352 236 322 226 306Z" fill="${chef ? u('kerchief') : u('scarf')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M108 284C150 304 250 304 292 284C298 296 296 310 290 318C250 336 150 336 110 318C104 310 102 296 108 284Z" fill="${chef ? u('kerchief') : u('scarf')}" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
          <path d="M126 300C160 314 240 314 274 300" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".5" stroke-dasharray="${chef ? '2 12' : '14 10'}"/>
        </g>`;
      const passport = this.hasAttribute('passport') ? `
        <g data-rig="passport" data-part="passport"><g transform="translate(0 112) rotate(-14)">
          <rect x="-30" y="-40" width="60" height="80" rx="8" fill="#22336E" stroke="${L}" stroke-width="4"/>
          <circle cy="-4" r="15" fill="none" stroke="#FFC64A" stroke-width="3"/><path d="M-15-4H15M0-19C-8-10-8 2 0 11M0-19C8-10 8 2 0 11" stroke="#FFC64A" stroke-width="2" fill="none"/>
          <rect x="-18" y="20" width="36" height="5" rx="2" fill="#FFC64A"/></g></g>` : '';
      return `<defs>${eyeDefs(id, { rx: 17, ry: 21 })}${cheekDef(id, '#FF7E9D')}
        <radialGradient id="${id}-ink" cx=".35" cy=".25" r=".9">${stop(0, '#5A6BC0')}${stop(0.45, '#33407F')}${stop(1, '#1C2352')}</radialGradient>
        <radialGradient id="${id}-belly" cx=".45" cy=".35" r=".8">${stop(0, '#FFFFFF')}${stop(0.7, '#FFF8EE')}${stop(1, '#EADFCF')}</radialGradient>
        <linearGradient id="${id}-beak" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FFC75A')}${stop(0.6, '#FF9F2E')}${stop(1, '#E2741A')}</linearGradient>
        <linearGradient id="${id}-leather" x1="0" y1="0" x2="1" y2="1">${stop(0, '#C9824A')}${stop(0.6, '#9B5A2C')}${stop(1, '#6E3C1C')}</linearGradient>
        <radialGradient id="${id}-lens" cx=".35" cy=".3" r=".8">${stop(0, '#E8FBFF')}${stop(0.5, '#7FD3F7')}${stop(1, '#2E8EC9')}</radialGradient>
        <linearGradient id="${id}-scarf" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FF7A6E')}${stop(0.6, '#F0453C')}${stop(1, '#B92D2A')}</linearGradient>
        <linearGradient id="${id}-kerchief" x1="0" y1="0" x2="0" y2="1">${stop(0, '#FFD56A')}${stop(1, '#F0A321')}</linearGradient>
        <clipPath id="${id}-bodyclip"><path d="M200 70C300 70 344 172 344 282C344 392 288 444 200 444C112 444 56 392 56 282C56 172 100 70 200 70Z"/></clipPath>
      </defs>
      <ellipse data-rig="shadow" rx="150" ry="18" fill="#1b1538" opacity=".2"/>
      <g data-rig="root">
        <g transform="translate(150 446)">${foot('L')}</g><g transform="translate(250 446)">${foot('R')}</g>
        <g transform="translate(68 252)">${flipper('L')}</g>
        <g data-rig="body">
          <path d="M200 70C300 70 344 172 344 282C344 392 288 444 200 444C112 444 56 392 56 282C56 172 100 70 200 70Z" fill="${u('ink')}" stroke="${L}" stroke-width="5"/>
          <g clip-path="${u('bodyclip')}">
            <path d="M200 132C238 112 292 138 292 196C292 222 284 236 282 252C312 300 312 410 200 432C88 410 88 300 118 252C116 236 108 222 108 196C108 138 162 112 200 132Z" fill="${u('belly')}"/>
            <path d="M118 380C140 410 170 422 200 424" stroke="#E2D5C2" stroke-width="7" stroke-linecap="round" fill="none"/>
            <ellipse cx="128" cy="130" rx="26" ry="44" fill="#fff" opacity=".14" transform="rotate(30 128 130)"/>
          </g>
          ${scarf}
          <path d="M184 368C190 374 210 374 216 368M174 396C186 404 214 404 226 396" stroke="#E2D5C2" stroke-width="4" stroke-linecap="round" fill="none"/>
        </g>
        <g data-rig="head" data-part="face">
          ${cheekMarkup(id, 'L', 124, 248, 22, 13)}${cheekMarkup(id, 'R', 276, 248, 22, 13)}
          ${eyeMarkup(id, 'L', { rx: 17, ry: 21, lid: '#FFF8EE', line: L })}${eyeMarkup(id, 'R', { rx: 17, ry: 21, lid: '#FFF8EE', line: L })}
          <g transform="translate(200 240)">
            <path data-rig="beakIn" d="M-20 0Q0 4 20 0L0 10Z" fill="#7a2236"/>
            <g data-rig="beakBot"><path d="M-22 2C-14 14 14 14 22 2C12 6-12 6-22 2Z" fill="#E2741A" stroke="${L}" stroke-width="4.5" stroke-linejoin="round"/></g>
            <g data-rig="beakTop"><path d="M-26 2C-26-14-12-22 0-22C12-22 26-14 26 2C14 8-14 8-26 2Z" fill="${u('beak')}" stroke="${L}" stroke-width="4.5" stroke-linejoin="round"/><ellipse cx="-8" cy="-12" rx="7" ry="3.5" fill="#fff" opacity=".6"/></g>
          </g>
          ${hat}
        </g>
        <g transform="translate(332 252)">${flipper('R')}${passport}</g>
      </g>`;
    }
    pose(ch, dt, t) {
      const g = this._g, s = this._s, sq = ch.squash + ch.breath * 0.012;
      tf(g.root, `translate(200 ${f1(GROUND + ch.lift)}) rotate(${f1(ch.lean * 0.7)}) scale(${(1 - sq * 0.6).toFixed(4)} ${(1 + sq).toFixed(4)}) translate(-200 ${-GROUND})`);
      const k = clamp(1 + ch.lift / 300, 0.45, 1.1);
      tf(g.shadow, `translate(200 ${GROUND - 2}) scale(${k.toFixed(3)} ${k.toFixed(3)})`); g.shadow.setAttribute('opacity', (0.2 * k).toFixed(3));
      tf(g.head, `translate(200 ${f1(220 + ch.headBob)}) rotate(${f1(ch.tilt * 0.25 + ch.headRot * 0.5)}) translate(-200 -220)`);
      const sway = Math.sin(t * 2) * 4 * ch.amp;
      /* arms rest at the parent g's translate; rotate around the shoulder */
      tf(g.armL, `rotate(${f1(8 + ch.armL + sway)})`);
      tf(g.armR, `rotate(${f1(-8 - ch.armR - sway)})`);
      if (g.passport) tf(g.passport, `rotate(${f1(-8 - ch.armR - sway)})`);
      /* beak */
      const op = clamp(ch.open, 0, 1.1);
      tf(g.beakBot, `translate(0 ${f1(op * 16)}) rotate(${f1(-op * 4)})`);
      tf(g.beakTop, `translate(0 ${f1(-op * 3)}) rotate(${f1(op * 2)})`);
      g.beakIn.setAttribute('d', `M-20 2Q0 ${f1(4 + op * 6)} 20 2L${f1(14 - op * 2)} ${f1(4 + op * 16)}Q0 ${f1(8 + op * 22)} ${f1(-14 + op * 2)} ${f1(4 + op * 16)}Z`);
      /* feet: waddle lifts */
      tf(g.footL, `translate(0 ${f1(-(ch.stepL || 0))}) rotate(${f1(-(ch.stepL || 0) * 0.6)})`);
      tf(g.footR, `translate(0 ${f1(-(ch.stepR || 0))}) rotate(${f1((ch.stepR || 0) * 0.6)})`);
      /* secondary motion */
      s.hat.t = -ch.lean * 0.3 - ch.headRot * 0.2; s.scarf.t = -ch.lean * 1.2 + Math.sin(t * 1.6) * 3 * ch.amp - ch.lift * 0.05;
      if (g.hat) tf(g.hat, `translate(0 ${f1(Math.min(0, ch.lift) * 0.06 - (ch.hatPop || 0))}) rotate(${f1(s.hat.v)} 200 130)`);
      if (g.scarfTail) tf(g.scarfTail, `rotate(${f1(s.scarf.v)} 232 304)`);
      s.gog.t = this._gogOn ? 1 : 0;
      if (g.goggles) tf(g.goggles, `translate(0 ${f1(s.gog.v * 108)})`);
    }
    goggles(on = true) { this._gogOn = on; return this; }
    waddle(sec = 2) {
      return this.act(sec, (p, t, ch) => {
        const e = env(p, 6), ph = t * Math.PI * 2 * 2.2;
        ch.lean += Math.sin(ph) * 7 * e; ch.stepL = Math.max(0, Math.sin(ph)) * 10 * e; ch.stepR = Math.max(0, -Math.sin(ph)) * 10 * e;
        ch.lift -= Math.abs(Math.sin(ph)) * 5 * e; ch.armL += 14 * e + Math.sin(ph) * 6 * e; ch.armR += 14 * e - Math.sin(ph) * 6 * e;
      }, 'waddle');
    }
    /* thump: flipper up, slam, squash (for a passport stamp) */
    stamp() {
      return this.act(0.9, (p, t, ch) => {
        if (p < 0.45) { const q = p / 0.45; ch.armR += 120 * q; ch.lean -= 4 * q; ch.squash += 0.04 * q; }
        else { const q = (p - 0.45) / 0.55; ch.armR += 120 * Math.max(0, 1 - q * 4) + 20 * bell(q); ch.squash -= 0.1 * bell(Math.min(1, q * 2)); ch.happy += 1; ch.hatPop = 10 * bell(Math.min(1, q * 2)); }
      }, 'stamp');
    }
    think(sec = 1.8) {
      return this.act(sec, (p, t, ch) => { const e = env(p, 4); ch.armR += 70 * e; ch.lookX += 0.6 * e; ch.lookY -= 0.7 * e; ch.headRot -= 7 * e; ch.smile -= 0.4 * e; }, 'think');
    }
    poke() {
      const r = Math.random();
      if (r < 0.33) { this.hop(); this.emit('sparkle', 3); }
      else if (r < 0.66) { this.wave(); this.emit('heart', 2); }
      else { this.goggles(!this._gogOn); this.wiggle(1.2); }
      this.dispatchEvent(new CustomEvent('friend-poke', { bubbles: true, composed: true }));
    }
  }
  if (!customElements.get('chubby-penguin')) customElements.define('chubby-penguin', ChubbyPenguin);
  window.ChubbyPenguin = ChubbyPenguin;
})();
