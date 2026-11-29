/*!
 * <chubby-panda> v2 — Bao, a chubby giant panda, drawn as layered cut-out art (see rig-core.js).
 *
 *   <chubby-panda morph="teacher" mood="happy" track></chubby-panda>
 *
 * Attributes : morph  normal | teacher (round glasses + bow tie) | party (party hat) | qinling (brown)
 *              mood   calm | happy | alert | curious | angry | sleepy | love | singing
 *              mirror (boolean) holds a hand mirror and admires itself now and then
 *              track  (boolean) head and eyes follow the pointer
 *              idle   full (default) | low | none
 *              paused (boolean) freeze (the deck pauses mascots on hidden slides)
 * Methods    : setMood(m) chirp() bob(s) dance(s) heartWings(s) (alias cheer) flap(s) hop() shake() wave() admire(s)
 *              grind(s) (alias chew) poke() lookAt(x,y) emit(type,n) setAudioLevel(v) toSVG() toPNG(w)
 * Static     : PandaArt.build({ id, morph|palette, eyes: open|happy|closed, viewBox, width }) → SVG string
 */
(function (root) {
  'use strict';
  const K = root.PuppetKit;
  const { RG, LG, CLIP, MIRROR, clamp, rnd, bell, easeOut } = K;
  const W = 500, H = 640;

  /* ── palettes ── */
  const BASE = {
    line: '#433C55', lineDark: '#221D2C',
    fur0: '#FFFFFF', fur1: '#F8F5FB', fur2: '#DCD4E6', furShade: '#C9C0D6', belly: '#FFFDF8',
    blk0: '#635A78', blk1: '#36303F', blk2: '#1E1A26', patch0: '#433C52', patch1: '#26212F', earIn0: '#6A5F7E', earIn1: '#4A4258',
    ring: '#6F6688', iris0: '#6B4A40', iris1: '#1A1218', iris2: '#08060A',
    lash: '#F6F2FB', nose0: '#6E6582', nose1: '#2A2433', mouth: '#6E2438', tongue: '#FF8AA4',
    cheek: '#FF8FAB', cheekHi: '#FFC9D6', pad0: '#FFD3DD', pad1: '#F08EA7', muzzle: '#FFF7F4',
    rim: '#3E3352', rimHi: '#A79BC8', bow0: '#B9A2FF', bow1: '#7B5BE0', bow2: '#4B33A8',
    hat0: '#FFB36B', hat1: '#FF7A59', hat2: '#E0475E', hatStripe: '#FFF1A8', pom: '#FFE066',
    mframe0: '#FFE6EF', mframe1: '#F7AECA', mframe2: '#C9668F', mglass0: '#FFFFFF', mglass1: '#D2F0FF', mglass2: '#86C8EE',
  };
  const PALETTES = {
    normal: {},
    teacher: {},
    party: {},
    qinling: { blk0: '#A0806A', blk1: '#76533F', blk2: '#4D3326', patch0: '#7A5844', patch1: '#5A3D2E', earIn0: '#A88A76', earIn1: '#8A6A56', line: '#5E4838', fur1: '#FBF4EC', fur2: '#E3D3C2' },
  };
  const palette = o => Object.assign({}, BASE, PALETTES[o.morph] || {});

  const grads = c => ({
    head: RG([[0, c.fur0], [0.55, c.fur1], [0.86, c.fur2], [1, c.furShade]], 0.4, 0.3, 0.78),
    body: RG([[0, c.fur0], [0.5, c.fur1], [1, c.fur2]], 0.42, 0.22, 0.9),
    belly: RG([[0, c.belly, 1], [0.6, c.belly, 0.7], [1, c.belly, 0]], 0.5, 0.42, 0.55),
    blk: RG([[0, c.blk0], [0.45, c.blk1], [1, c.blk2]], 0.32, 0.22, 0.95),
    patch: RG([[0, c.patch0], [1, c.patch1]], 0.62, 0.3, 0.85),
    earIn: RG([[0, c.earIn0], [1, c.earIn1]], 0.5, 0.4, 0.7),
    iris: RG([[0, c.iris0], [0.48, c.iris1], [1, c.iris2]], 0.5, 0.86, 0.85),
    ring: RG([[0, c.ring], [1, '#4C4560']], 0.5, 0.75, 0.8),
    nose: RG([[0, c.nose0], [0.55, c.nose1], [1, c.nose1]], 0.36, 0.22, 0.9),
    cheek: RG([[0, c.cheekHi, 0.95], [0.45, c.cheek, 0.9], [1, c.cheek, 0]], 0.5, 0.5, 0.5),
    pad: RG([[0, c.pad0], [1, c.pad1]], 0.4, 0.3, 0.85),
    muzzle: RG([[0, c.muzzle, 1], [0.7, c.muzzle, 0.55], [1, c.muzzle, 0]], 0.5, 0.45, 0.55),
    shine: RG([[0, '#FFFFFF', 0.95], [1, '#FFFFFF', 0]], 0.5, 0.5, 0.5),
    shadow: RG([[0, '#2A2140', 0.26], [0.6, '#2A2140', 0.12], [1, '#2A2140', 0]], 0.5, 0.5, 0.5),
    ao: RG([[0, '#3A2D55', 0.2], [1, '#3A2D55', 0]], 0.5, 0.5, 0.5),
    bow: LG([[0, c.bow0], [0.5, c.bow1], [1, c.bow2]]),
    hat: LG([[0, c.hat0], [0.55, c.hat1], [1, c.hat2]], 0, 0, 1, 1),
    mframe: LG([[0, c.mframe0], [0.5, c.mframe1], [1, c.mframe2]], 0, 0, 1, 1),
    mglass: RG([[0, c.mglass0], [0.45, c.mglass1], [1, c.mglass2]], 0.35, 0.3, 0.9),
    bodyclip: CLIP(`<path d="${BODY}"/>`),
    mclip: CLIP(`<circle cx="${MC[0]}" cy="${MC[1]}" r="${MR}"/>`),
  });

  /* ── geometry (frame 500 × 640, the panda sits with its feet at y ≈ 596) ── */
  const HEAD = 'M250 70C356 70 434 138 434 230C434 318 362 386 250 386C138 386 66 318 66 230C66 138 144 70 250 70Z';
  const BODY = 'M250 316C340 316 400 380 408 460C416 544 352 596 250 596C148 596 84 544 92 460C100 380 160 316 250 316Z';
  const ARM = 'M146 348C112 356 94 398 97 442C100 482 128 506 162 500C194 494 208 468 200 438C192 410 186 386 180 368C174 352 160 344 146 348Z';
  const PATCH = 'M218 198C246 208 252 248 242 278C232 308 194 320 165 306C138 292 137 256 151 229C166 203 193 191 218 198Z';
  const EYE = [190, 248], EYE_R = [310, 248];
  const MC = [412, 326], MR = 52, PAW = [290, 474], HOLD = -22;
  const PIV = { root: [250, 598], upper: [250, 592], head: [250, 376], armL: [150, 368], armR: [350, 368], earL: [150, 140], earR: [350, 140], face: [250, 270], mouth: [250, 316] };

  function parts(o, c) {
    const L = c.line, LD = c.lineDark;
    const teacher = o.morph === 'teacher', party = o.morph === 'party', holding = !!o.mirror;
    const ear = `<circle cx="138" cy="114" r="56" fill="url(#@blk)" stroke="${LD}" stroke-width="5"/>
      <ellipse cx="146" cy="124" rx="29" ry="27" fill="url(#@earIn)"/>
      <path d="M100 104C104 84 120 70 140 67" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="7" stroke-linecap="round"/>`;
    const skull = `<path d="${HEAD}" fill="url(#@head)" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M236 74C228 56 242 44 258 50C250 54 247 62 252 72" fill="none" stroke="${L}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="176" cy="128" rx="52" ry="22" transform="rotate(-24 176 128)" fill="url(#@shine)" opacity=".9"/>
      <path d="M404 196C414 224 414 258 402 286" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>`;
    const cheek = `<ellipse cx="146" cy="330" rx="28" ry="17" fill="url(#@cheek)"/><ellipse cx="137" cy="325" rx="6.4" ry="3.6" fill="#fff" opacity=".8" transform="rotate(-18 137 325)"/>`;
    const mask = `<ellipse cx="250" cy="302" rx="64" ry="44" fill="url(#@muzzle)"/>${cheek}${MIRROR(W, cheek)}
      <path d="${PATCH}" fill="url(#@patch)"/>${MIRROR(W, `<path d="${PATCH}" fill="url(#@patch)"/>`)}
      <path d="M150 238C156 220 170 208 186 204" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="5" stroke-linecap="round"/>
      ${MIRROR(W, '<path d="M150 238C156 220 170 208 186 204" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="5" stroke-linecap="round"/>')}`;
    const ball = ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="24" ry="28" fill="url(#@ring)"/>
      <ellipse cx="${x}" cy="${y + 1}" rx="20" ry="24" fill="url(#@iris)"/>
      <path d="M${x - 13} ${y + 13}C${x - 6} ${y + 21} ${x + 6} ${y + 21} ${x + 13} ${y + 13}" fill="none" stroke="#C9A89E" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>
      <ellipse cx="${x - 7}" cy="${y - 9}" rx="8.6" ry="9.4" fill="#fff"/>
      <circle cx="${x + 8}" cy="${y + 8}" r="3.8" fill="#fff" opacity=".92"/>
      <circle cx="${x + 9}" cy="${y - 12}" r="2" fill="#fff" opacity=".8"/>`;
    /* one "lash" layer per eye: drawn as the happy arc (^); flipped vertically it is the closed eye (‿) */
    const lash = ([x, y]) => `<path d="M${x - 17} ${y + 6}Q${x} ${y - 16} ${x + 17} ${y + 6}" fill="none" stroke="${c.lash}" stroke-width="6.5" stroke-linecap="round"/>`;
    const nose = `<path d="M229 286C229 273 271 273 271 286C271 298 260 308 250 310C240 308 229 298 229 286Z" fill="url(#@nose)" stroke="${LD}" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="242" cy="282" rx="7.5" ry="3.8" fill="#fff" opacity=".7"/>`;
    const smile = `<path d="M250 310V318M231 316Q240.5 329 250 318Q259.5 329 269 316" fill="none" stroke="${LD}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    const muzzle = smile + nose;
    const mouthOpen = `<path d="M231 316Q250 324 269 316C270 346 230 346 231 316Z" fill="${c.mouth}" stroke="${LD}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M239 336C242 327 258 327 261 336C257 342 243 342 239 336Z" fill="${c.tongue}"/>`;
    const body = `<path d="${BODY}" fill="url(#@body)"/>
      <g clip-path="url(#@bodyclip)">
        <path d="M58 474C76 384 158 330 250 330C342 330 424 384 442 474C404 420 330 398 250 398C170 398 96 420 58 474Z" fill="url(#@blk)"/>
        <ellipse cx="250" cy="498" rx="112" ry="86" fill="url(#@belly)"/>
        <ellipse cx="250" cy="392" rx="150" ry="34" fill="url(#@ao)"/>
      </g>
      <path d="M226 476q8 6 16 0M258 476q8 6 16 0M242 506q8 6 16 0" fill="none" stroke="${c.fur2}" stroke-width="3" stroke-linecap="round" opacity=".8"/>
      <path d="M398 438C408 476 404 516 386 548" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <path d="${BODY}" fill="none" stroke="${L}" stroke-width="5"/>`;
    const arm = `<path d="${ARM}" fill="url(#@blk)" stroke="${LD}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M124 372C112 392 108 416 110 440" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="166" cy="486" rx="15" ry="9" transform="rotate(-24 166 486)" fill="url(#@pad)" opacity=".9"/>`;
    const foot = `<g transform="translate(166 552) rotate(-13)">
        <ellipse rx="62" ry="49" fill="url(#@blk)" stroke="${LD}" stroke-width="5"/>
        <ellipse cx="2" cy="11" rx="28" ry="23" fill="url(#@pad)"/>
        <ellipse cx="-31" cy="-14" rx="10" ry="11.5" fill="url(#@pad)"/><ellipse cx="-12" cy="-27" rx="10.5" ry="12" fill="url(#@pad)"/>
        <ellipse cx="11" cy="-28" rx="10.5" ry="12" fill="url(#@pad)"/><ellipse cx="31" cy="-17" rx="10" ry="11.5" fill="url(#@pad)"/>
        <ellipse cx="-6" cy="3" rx="10" ry="5.5" fill="#fff" opacity=".45"/>
        <path d="M-44-24C-36-38-20-46-4-47" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="6" stroke-linecap="round"/>
      </g>`;
    const list = [
      { n: 'shadow', pivot: [250, 600], svg: '<ellipse cx="250" cy="600" rx="186" ry="22" fill="url(#@shadow)"/>' },
      { n: 'root', bone: 1, pivot: PIV.root },
      { n: 'upper', p: 'root', bone: 1, pivot: PIV.upper },
      { n: 'body', p: 'upper', svg: body },
      { n: 'armL', p: 'upper', pivot: PIV.armL, svg: arm },
      { n: 'armR', p: 'upper', pivot: PIV.armR, svg: MIRROR(W, arm) },
    ];
    if (teacher) list.push({ n: 'bow', p: 'upper', pivot: [250, 396], svg: `
      <path d="M250 394L196 370C184 365 174 374 176 394C178 414 188 424 198 419L250 400Z" fill="url(#@bow)" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
      ${MIRROR(W, `<path d="M250 394L196 370C184 365 174 374 176 394C178 414 188 424 198 419L250 400Z" fill="url(#@bow)" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>`)}
      <path d="M190 384C198 379 212 381 224 387M310 384C302 379 288 381 276 387" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".5"/>
      <rect x="235" y="381" width="30" height="30" rx="10" fill="url(#@bow)" stroke="${L}" stroke-width="4"/>
      <path d="M242 389h12" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".55"/>` });
    list.push(
      { n: 'head', p: 'upper', bone: 1, pivot: PIV.head },
      { n: 'earL', p: 'head', pivot: PIV.earL, svg: ear },
      { n: 'earR', p: 'head', pivot: PIV.earR, svg: MIRROR(W, ear) },
      { n: 'skull', p: 'head', svg: skull },
      { n: 'face', p: 'head', bone: 1, pivot: PIV.face },
      { n: 'mask', p: 'face', svg: mask },
      { n: 'ballL', p: 'face', pivot: EYE, svg: ball(EYE) },
      { n: 'lashL', p: 'face', pivot: EYE, svg: lash(EYE), hide: 1 },
      { n: 'ballR', p: 'face', pivot: EYE_R, svg: ball(EYE_R) },
      { n: 'lashR', p: 'face', pivot: EYE_R, svg: lash(EYE_R), hide: 1 },
      { n: 'nose', p: 'face', pivot: [250, 290], svg: muzzle },
      { n: 'mouth', p: 'face', pivot: PIV.mouth, svg: mouthOpen, hide: 1 },
    );
    if (teacher) list.push({ n: 'glasses', p: 'face', svg: `
      <path d="M144 236C122 230 104 230 84 236M356 236C378 230 396 230 416 236" fill="none" stroke="${c.rim}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="190" cy="248" r="44" fill="#fff" fill-opacity=".1" stroke="${c.rim}" stroke-width="7"/>
      <circle cx="310" cy="248" r="44" fill="#fff" fill-opacity=".1" stroke="${c.rim}" stroke-width="7"/>
      <path d="M232 236C242 226 258 226 268 236" fill="none" stroke="${c.rim}" stroke-width="7" stroke-linecap="round"/>
      <path d="M160 218C168 210 180 206 192 206M280 218C288 210 300 206 312 206" fill="none" stroke="${c.rimHi}" stroke-width="3.6" stroke-linecap="round"/>` });
    if (party) list.push({ n: 'hat', p: 'head', pivot: [300, 96], svg: `<g transform="rotate(16 300 96)">
        <path d="M252 102L300 -8L348 102C330 112 270 112 252 102Z" fill="url(#@hat)" stroke="${L}" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M282 34L318 34M270 62L330 62M260 88L340 88" stroke="${c.hatStripe}" stroke-width="10" stroke-linecap="round" opacity=".95"/>
        <path d="M282 28L298 2" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
        <circle cx="300" cy="-10" r="17" fill="${c.pom}" stroke="${L}" stroke-width="4"/><circle cx="294" cy="-15" r="5" fill="#fff" opacity=".7"/>
      </g>` });
    list.push({ n: 'feet', p: 'root', svg: foot + MIRROR(W, foot) });
    if (holding) {
      const [px, py] = PAW, [mx, my] = MC;
      list.push(
        { n: 'propU', p: 'root', bone: 1, pivot: PIV.upper },
        { n: 'propA', p: 'propU', bone: 1, pivot: PIV.armR },
        { n: 'prop', p: 'propA', svg: `<g transform="rotate(${HOLD} ${PIV.armR[0]} ${PIV.armR[1]})">
          <path d="M${px} ${py}L${mx - 22} ${my + 48}" stroke="${L}" stroke-width="22" stroke-linecap="round"/>
          <path d="M${px} ${py}L${mx - 22} ${my + 48}" stroke="${c.mframe1}" stroke-width="13" stroke-linecap="round"/>
          <path d="M${px + 6} ${py - 12}L${mx - 26} ${my + 40}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>
          <circle cx="${mx}" cy="${my}" r="${MR + 13}" fill="url(#@mframe)" stroke="${L}" stroke-width="4.5"/>
          <circle cx="${mx}" cy="${my}" r="${MR}" fill="url(#@mglass)" stroke="${c.mframe2}" stroke-width="3"/>
          <g clip-path="url(#@mclip)"><path d="M${mx - 66} ${my + 14}L${mx - 6} ${my - 58}L${mx + 10} ${my - 42}L${mx - 50} ${my + 30}ZM${mx - 34} ${my + 44}L${mx + 26} ${my - 26}L${mx + 34} ${my - 18}L${mx - 26} ${my + 52}Z" fill="#fff" opacity=".75"/></g>
          <path d="M${mx} ${my - MR - 6}c-7-9-19-5-17 5c2 7 17 15 17 15s15-8 17-15c2-10-10-14-17-5Z" fill="#FF6F96" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
          <ellipse cx="${px}" cy="${py}" rx="29" ry="26" fill="url(#@blk)" stroke="${LD}" stroke-width="5"/>
          <path d="M${px - 17} ${py - 13}C${px - 8} ${py - 21} ${px + 7} ${py - 21} ${px + 16} ${py - 14}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="5" stroke-linecap="round"/>
        </g>` });
    }
    return list;
  }

  const spec = { tag: 'chubby-panda', W, H, pad: 8, label: 'Bao the chubby panda', palette, grads, parts, fxOrigin: [250, 300], exportViewBox: '-40 -60 580 720' };

  function build(opts = {}) {
    const o = Object.assign({}, opts, { morph: opts.morph || (typeof opts.palette === 'string' ? opts.palette : 'normal') });
    const eyes = o.eyes || 'open';
    o.show = (o.show || []).concat(eyes !== 'open' ? ['lashL', 'lashR'] : []).concat(o.mouth === 'open' ? ['mouth'] : []);
    o.hide = (o.hide || []).concat(eyes !== 'open' ? ['ballL', 'ballR'] : []);
    if (eyes === 'closed') o.pose = Object.assign({ lashL: `translate(0 ${EYE[1] * 2 + 5}) scale(1 -1)`, lashR: `translate(0 ${EYE[1] * 2 + 5}) scale(1 -1)` }, o.pose || {});
    if (o.perch === 'bare' || o.shadow === false) o.hide.push('shadow');
    return K.compose(spec, o);
  }

  const MOODS = {
    calm: { earA: 0, earS: 1, open: 1, happy: 0, closed: 0, mouth: 0, blush: 0.4, eyeS: 1, puff: 0, tilt: 0, breath: 0.3 },
    happy: { earA: -6, earS: 1.04, open: 0, happy: 1, closed: 0, mouth: 0, blush: 1, eyeS: 1, puff: 0.06, tilt: -5, breath: 0.4 },
    alert: { earA: -15, earS: 1.1, open: 1, happy: 0, closed: 0, mouth: 0, blush: 0.25, eyeS: 1.16, puff: -0.1, tilt: 0, breath: 0.5 },
    curious: { earA: -7, earS: 1.05, open: 1, happy: 0, closed: 0, mouth: 0, blush: 0.45, eyeS: 1.07, puff: 0, tilt: 10, breath: 0.36 },
    angry: { earA: 24, earS: 0.84, open: 1, happy: 0, closed: 0, mouth: 0.2, blush: 0, eyeS: 0.9, puff: 0.3, tilt: 0, breath: 0.7 },
    sleepy: { earA: 16, earS: 0.95, open: 0, happy: 0, closed: 1, mouth: 0, blush: 0.55, eyeS: 1, puff: 0.9, tilt: 9, breath: 0.2 },
    love: { earA: -4, earS: 1.02, open: 0, happy: 1, closed: 0, mouth: 0, blush: 1.4, eyeS: 1, puff: 0.12, tilt: -8, breath: 0.42 },
    singing: { earA: -6, earS: 1.03, open: 1, happy: 0, closed: 0, mouth: 0.1, blush: 0.6, eyeS: 1.04, puff: 0, tilt: -3, breath: 0.45 },
  };

  class ChubbyPanda extends K.Puppet {
    _afterRender() { this._rest(true); }
    _rest(instant) {
      const h = this.hasAttribute('mirror');
      this._s.armR.t = h ? HOLD : 0; this._s.prop.t = h ? 1 : 0;
      if (instant) { this._s.armR.snap(); this._s.prop.snap(); }
      this._nextProp = rnd(4, 7);
    }
    chirp() {
      this.emit('note', 1, [250, 300]);
      this._s.earA.vel -= 120;
      return this._act(0.36, (p, t, ch) => { ch.mouth += bell(p) * 0.95; ch.squash += bell(p) * 0.03; ch.headY -= bell(p) * 7; }, 'chirp');
    }
    bob(sec = 2.4) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 6, (1 - p) * 6), ph = t * Math.PI * 2 * 2.3;
        ch.headY += Math.max(0, Math.sin(ph)) * 13 * env; ch.headRot += Math.sin(ph) * 4 * env;
        ch.squash -= Math.max(0, Math.sin(ph)) * 0.025 * env; ch.ear += Math.sin(ph - 0.8) * 6 * env;
      }, 'bob');
    }
    dance(sec = 3.2) {
      this.emit('note', 2);
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 5, (1 - p) * 5), ph = t * Math.PI * 2 * 2;
        ch.sway += Math.sin(ph / 2) * 7 * env; ch.headRot += Math.sin(ph / 2 + 0.6) * 7 * env;
        ch.headY += Math.max(0, Math.sin(ph)) * 11 * env; ch.squash -= Math.max(0, Math.sin(ph)) * 0.03 * env;
        ch.ear += Math.sin(ph - 0.9) * 8 * env;
        ch.armL += (30 + Math.sin(ph) * 40) * Math.max(0, Math.sin(ph / 2)) * env; ch.armR += (30 + Math.sin(ph) * 40) * Math.max(0, -Math.sin(ph / 2)) * env;
        ch.happy += env; ch.prop -= env;
      }, 'dance');
    }
    heartWings(sec = 1.8) {
      return this._act(sec, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 4)), easeOut(Math.min(1, (1 - p) * 4)));
        ch.armL += 128 * e + Math.sin(t * 9) * 6 * e; ch.armR += 128 * e + Math.sin(t * 9 + 1) * 6 * e;
        ch.stretch += 0.03 * e; ch.ear -= 8 * e; ch.happy += e; ch.prop -= e;
      }, 'arms');
    }
    flap(sec = 1.2) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 6, (1 - p) * 6), f = Math.sin(t * Math.PI * 2 * 5) * 0.5 + 0.5;
        ch.armL += (30 + f * 70) * env; ch.armR += (30 + f * 70) * env; ch.lift -= f * 6 * env; ch.ear += f * 5 * env; ch.prop -= env;
      }, 'arms');
    }
    hop() {
      return this._act(0.75, (p, t, ch) => {
        if (p < 0.2) ch.squash -= bell(p / 0.2 / 2) * 0.12;
        else if (p < 0.75) { const q = (p - 0.2) / 0.55, s = Math.sin(q * Math.PI); ch.lift -= s * 54; ch.squash += s * 0.05; ch.armL += s * 40; ch.armR += s * 40; ch.ear -= s * 10; }
        else ch.squash -= bell((p - 0.75) / 0.25) * 0.09;
      }, 'hop');
    }
    shake() {
      this.emit('puff', 4);
      return this._act(1.1, (p, t, ch) => {
        const env = bell(p);
        ch.headRot += Math.sin(t * 40) * 9 * env; ch.sway += Math.sin(t * 36 + 1) * 4 * env; ch.puff += 0.4 * env; ch.ear += Math.sin(t * 40) * 12 * env; ch.closed += 0.7 * env;
      }, 'shake');
    }
    grind(sec = 2.6) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 5, (1 - p) * 5);
        ch.mouth += (Math.sin(t * 12) * 0.5 + 0.5) * 0.3 * env; ch.closed += 0.85 * env; ch.puff += 0.2 * env;
      }, 'grind');
    }
    hiss() { const prev = this.mood; this.setMood('angry'); return this._act(1.4, (p, t, ch) => { ch.headY += 6 * bell(p); ch.mouth += 0.4 * bell(p); }, 'hiss').then(() => this.setMood(prev === 'angry' ? 'calm' : prev)); }
    wave() {
      return this._act(1.8, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 5)), easeOut(Math.min(1, (1 - p) * 5)));
        ch.armR += (138 + Math.sin(t * 14) * 18) * e; ch.prop -= e; ch.headRot -= 6 * e; ch.happy += e * 0.8; ch.ear -= 5 * e;
      }, 'wave');
    }
    admire(sec = 2.4) {
      if (!this.hasAttribute('mirror')) return this.bob(sec);
      this.lookAt(0.9, 0.1);
      clearTimeout(this._admT); this._admT = setTimeout(() => this.lookAt(null), sec * 1000);
      let fx = 0;
      return this._act(sec, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 4)), easeOut(Math.min(1, (1 - p) * 4)));
        ch.headRot += 9 * e; ch.happy += 0.9 * e; ch.blush += 0.6 * e; ch.armR -= 10 * e + Math.sin(t * 6) * 3 * e; ch.ear -= 4 * e;
        if (p > 0.25 && !fx) { fx = 1; this.emit('sparkle', 3, [MC[0], MC[1] + 80]); }
      }, 'admire');
    }
    poke() {
      if (this.hasAttribute('mirror') && Math.random() < 0.4) { this.chirp(); this.admire(2.2); this.dispatchEvent(new CustomEvent('mascot-poke', { bubbles: true, composed: true })); return; }
      super.poke();
    }

    _pose(t, dt, ch, amp) {
      const s = this._s, M = this._M, look = this._look;
      s.lookX.t = look[0]; s.lookY.t = look[1]; s.turn.t = look[0] * 0.85;
      s.tilt.t = (M.tilt || 0) + (this._tracking ? -look[0] * 6 : this._idleTilt) + look[1] * 3;
      let mouthT = M.mouth || 0;
      if (this._mood === 'singing') mouthT = Math.max(this._audio * 1.1, 0.12 + Math.max(0, Math.sin(t * 9)) * 0.25 * (this._audio > 0.02 ? 0 : 1));
      s.mouth.t = clamp(mouthT, 0, 1);
      if (this._mood === 'sleepy' && t > this._fxAt) { this._fxAt = t + 1.6; this.emit('z', 1, [250, 300]); }
      if (this._mood === 'love' && t > this._fxAt) { this._fxAt = t + 0.8; this.emit('heart', 1); }
      if (this.hasAttribute('mirror') && amp > 0 && t > this._nextProp) { this._nextProp = t + rnd(6, 10); if (!this._actions.length) this.admire(rnd(1.8, 2.4)); }
      /* ear follow-through */
      const headRot = s.tilt.v + ch.headRot, hv = (headRot - (this._lhr || 0)) / Math.max(dt, 0.001); this._lhr = headRot;
      s.earA.vel += clamp(hv, -400, 400) * 0.028 * dt * 60;

      const br = Math.sin(this._breath) * (0.5 + 0.5 * amp);
      const puff = s.puff.v + ch.puff, stretch = ch.stretch + ch.squash;
      const sx = 1 + br * 0.011 + puff * 0.045 - stretch * 0.5, sy = 1 + br * 0.016 + puff * 0.03 + stretch;
      const sway = ch.sway + Math.sin(t * 0.7) * 0.8 * amp;
      const lift = ch.lift;
      this.T('root', `translateY(${lift.toFixed(1)}px)`);
      const shS = 1 + lift * 0.0022;
      this.T('shadow', `scale(${shS.toFixed(3)})`);
      this.O('shadow', 1 + lift * 0.004);
      const upT = `rotate(${sway.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
      this.T('upper', upT);
      const al = s.armL.v + ch.armL + puff * 4, ar = s.armR.v + ch.armR + puff * 4;
      this.T('armL', `rotate(${al.toFixed(2)}deg)`);
      this.T('armR', `rotate(${(-ar).toFixed(2)}deg)`);
      if (this._el.propU) {
        const pv = clamp(s.prop.v + ch.prop, 0, 1);
        this.O('prop', pv);
        if (pv > 0.01) { this.T('propU', upT); this.T('propA', `rotate(${(-ar).toFixed(2)}deg)`); }
      }
      const turn = s.turn.v, lx = s.lookX.v, ly = s.lookY.v;
      const headY = ch.headY + br * 1.8 + ly * 5 + puff * 4;
      this.T('head', `translate(${(turn * 6).toFixed(2)}px,${headY.toFixed(2)}px) rotate(${headRot.toFixed(2)}deg)`);
      this.T('face', `translate(${(turn * 14).toFixed(2)}px,${(ly * 6).toFixed(2)}px)`);
      const earA = s.earA.v + ch.ear, es = s.earS.v;
      this.T('earL', `translateX(${(turn * -4).toFixed(2)}px) rotate(${(-(earA + Math.sin(t * 2.2) * 1.5 * amp) + turn * 5).toFixed(2)}deg) scale(${(2 - es).toFixed(3)},${es.toFixed(3)})`);
      this.T('earR', `translateX(${(turn * -4).toFixed(2)}px) rotate(${((earA + Math.sin(t * 2.2 + 1.7) * 1.5 * amp) + turn * 5).toFixed(2)}deg) scale(${(2 - es).toFixed(3)},${es.toFixed(3)})`);
      const eyeS = s.eyeS.v;
      const happyMix = clamp(s.happy.v + ch.happy, 0, 1);
      const closedMix = clamp((s.closed.v + ch.closed) * (1 - happyMix), 0, 1);
      const openMix = clamp(s.open.v * (1 - happyMix) * (1 - closedMix), 0, 1);
      const blink = this._blink, fromBlink = clamp((0.34 - blink) / 0.26, 0, 1) * openMix;
      const lashOn = Math.max(happyMix, closedMix + fromBlink), flip = closedMix + fromBlink > happyMix;
      ['L', 'R'].forEach((side, i) => {
        const sign = i === 0 ? -1 : 1, compress = 1 - Math.max(0, turn * sign) * 0.22 + Math.max(0, -turn * sign) * 0.05;
        const eT = `translate(${(turn * 6 + lx * 5).toFixed(2)}px,${(ly * 4.5).toFixed(2)}px) scale(${(eyeS * compress).toFixed(3)},${eyeS.toFixed(3)})`;
        this.T('ball' + side, `${eT} scaleY(${Math.max(0.05, blink * openMix + (1 - openMix) * 0.05).toFixed(3)})`);
        this.O('ball' + side, (openMix - 0.38) * 4 - fromBlink * 2);
        this.T('lash' + side, flip ? `${eT} translateY(5px) scaleY(-1)` : eT);
        this.O('lash' + side, (lashOn - 0.38) * 4);
      });
      const mo = clamp(s.mouth.v + ch.mouth, 0, 1.2);
      this.T('nose', `translateX(${(turn * 8).toFixed(2)}px)`);
      this.T('mouth', `translateX(${(turn * 8).toFixed(2)}px) scaleY(${Math.max(0.05, mo).toFixed(3)})`);
      this.O('mouth', mo * 6);
    }
  }
  ChubbyPanda.spec = spec;
  ChubbyPanda.attrs = ['morph', 'mirror', 'perch'];
  ChubbyPanda.moods = MOODS;
  ChubbyPanda.channels = ['headY', 'headRot', 'squash', 'stretch', 'armL', 'armR', 'mouth', 'ear', 'sway', 'lift', 'puff', 'closed', 'happy', 'prop', 'blush'];
  ChubbyPanda.springs = {
    turn: [0, 70, 13], tilt: [0, 55, 10], lookX: [0, 260, 28], lookY: [0, 260, 28], earA: [0, 90, 8], earS: [1, 80, 12],
    open: [1, 90, 16], happy: [0, 90, 16], closed: [0, 90, 16], mouth: [0, 300, 24], blush: [0.4, 40, 10], eyeS: [1, 160, 14],
    puff: [0, 40, 9], armL: [0, 120, 12], armR: [0, 120, 12], prop: [0, 60, 12],
  };
  ChubbyPanda.prototype.cheer = ChubbyPanda.prototype.heartWings;
  ChubbyPanda.prototype.chew = ChubbyPanda.prototype.grind;
  ChubbyPanda.prototype.munch = ChubbyPanda.prototype.grind;

  if (root.customElements && !customElements.get('chubby-panda')) customElements.define('chubby-panda', ChubbyPanda);
  root.PandaArt = { build, spec, PALETTES, MOODS };
})(typeof window !== 'undefined' ? window : globalThis);
