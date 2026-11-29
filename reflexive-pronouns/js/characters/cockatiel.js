/*!
 * <chubby-cockatiel> v2 — Chris (grey) and Kiki (lutino), chubby cockatiels drawn as layered cut-out art (rig-core.js).
 *
 *   <chubby-cockatiel morph="lutino" bow perch="none" mood="happy"></chubby-cockatiel>
 *
 * Attributes : morph  normal (grey, Chris) | lutino (cream and yellow, Kiki)
 *              perch  branch (default: sits on a real branch, tail behind it) | none (stands, soft shadow)
 *              bow    (boolean) a pink bow on the head
 *              mood   calm | happy | alert | curious | angry | sleepy | love | singing
 *              track, idle, paused — as for every mascot
 * Methods    : setMood chirp bob dance heartWings flap wave hop shake grind poke lookAt emit setAudioLevel toSVG toPNG
 * Static     : CockatielArt.build({ id, morph, bow, perch, eyes, viewBox, width }) → SVG string
 */
(function (root) {
  'use strict';
  const K = root.PuppetKit;
  const { RG, LG, MIRROR, clamp, rnd, bell, easeOut } = K;
  const W = 500, H = 640;

  const BASE = {
    line: '#4E4A60', lineDark: '#2A2636',
    body0: '#D6D8E0', body1: '#A6A8B5', body2: '#737584', chest0: '#E4E5EC', chest1: '#B9BBC6',
    wing0: '#B0B2BE', wing1: '#868896', wing2: '#5C5E6C', bar: '#F7F7FA', tail0: '#8E909C', tail1: '#545664',
    face0: '#FFF6B8', face1: '#FFE04E', face2: '#F2B528', crestA: '#FFE04E', crestB: '#9C9EAA', crestTip: '#7C7E8A',
    cheek0: '#FFC27A', cheek1: '#FF7F2E', eye0: '#4A2E2E', eye1: '#0E0A0E', lash: '#3B2A2E',
    beak0: '#F1E3DF', beak1: '#C6ADA8', beakLine: '#7E6662', mouth: '#7A2D3A', foot0: '#E9C3BE', foot1: '#C69690',
    wood0: '#C99A6B', wood1: '#9C6E45', wood2: '#6E4A2C', leaf0: '#A6D67E', leaf1: '#5E9C48', bow0: '#FFB3CC', bow1: '#FF6F9C', bow2: '#D84677',
  };
  const PALETTES = {
    normal: {},
    lutino: {
      line: '#8C6A3A', lineDark: '#5E4424',
      body0: '#FFFCEE', body1: '#FFF0C4', body2: '#E8CB86', chest0: '#FFFDF4', chest1: '#F6E2A8',
      wing0: '#FFF7DC', wing1: '#F4DE9E', wing2: '#D4B163', bar: '#FFFFFF', tail0: '#FBE7A8', tail1: '#DDBB6A',
      face0: '#FFFBD6', face1: '#FFE870', face2: '#F7C83E', crestA: '#FFE870', crestB: '#FFD84A', crestTip: '#F5C83A',
      eye0: '#6A2232', eye1: '#1C0A10', beak0: '#FFF1EC', beak1: '#E8C9C1', beakLine: '#A58178',
    },
  };
  const palette = o => Object.assign({}, BASE, PALETTES[o.morph] || {});
  const grads = c => ({
    body: RG([[0, c.body0], [0.5, c.body1], [1, c.body2]], 0.4, 0.24, 0.9),
    chest: RG([[0, c.chest0, 1], [0.6, c.chest1, 0.7], [1, c.chest1, 0]], 0.5, 0.35, 0.55),
    wing: LG([[0, c.wing0], [0.55, c.wing1], [1, c.wing2]], 0, 0, 0.4, 1),
    tail: LG([[0, c.tail0], [1, c.tail1]]),
    face: RG([[0, c.face0], [0.5, c.face1], [1, c.face2]], 0.4, 0.3, 0.8),
    crest: LG([[0, c.crestTip], [0.45, c.crestB], [1, c.crestA]]),
    crestY: LG([[0, c.crestA], [1, c.face1]]),
    cheek: RG([[0, c.cheek0], [0.6, c.cheek1], [1, c.cheek1, 0.15]], 0.42, 0.38, 0.6),
    eye: RG([[0, c.eye0], [0.55, c.eye1], [1, c.eye1]], 0.5, 0.85, 0.85),
    beak: RG([[0, c.beak0], [1, c.beak1]], 0.36, 0.25, 0.9),
    foot: LG([[0, c.foot0], [1, c.foot1]]),
    wood: LG([[0, c.wood0], [0.5, c.wood1], [1, c.wood2]]),
    leaf: LG([[0, c.leaf0], [1, c.leaf1]], 0, 0, 1, 1),
    bow: LG([[0, c.bow0], [0.5, c.bow1], [1, c.bow2]]),
    shine: RG([[0, '#FFFFFF', 0.9], [1, '#FFFFFF', 0]], 0.5, 0.5, 0.5),
    shadow: RG([[0, '#2A2140', 0.26], [0.6, '#2A2140', 0.12], [1, '#2A2140', 0]], 0.5, 0.5, 0.5),
  });

  /* ── geometry (frame 500 × 640): head centre (250, 236), branch top y ≈ 584 ── */
  const HEADP = 'M250 98C334 98 392 156 392 238C392 318 330 372 250 372C170 372 108 318 108 238C108 156 166 98 250 98Z';
  const BODY = 'M250 300C350 300 410 384 410 468C410 548 344 592 250 592C156 592 90 548 90 468C90 384 150 300 250 300Z';
  const WING = 'M150 340C108 356 86 414 92 474C98 534 132 584 198 610C184 566 178 522 180 474C182 424 186 378 150 340Z';
  const FEATHER = 'M-13 4C-22-40-14-96 26-136C34-140 40-134 34-128C14-98 12-48 13 4Z';
  const MASK = 'M250 102C326 102 382 154 384 228C386 284 356 322 318 336C296 344 274 347 250 347C226 347 204 344 182 336C144 322 114 284 116 228C118 154 174 102 250 102Z';
  const EYE = [196, 244], EYE_R = [304, 244];
  const PIV = { root: [250, 590], upper: [250, 580], head: [250, 336], crest: [250, 118], wingL: [148, 352], wingR: [352, 352], tail: [250, 556], beak: [250, 286] };
  const CREST = [[224, 124, -26, 0.7], [236, 114, -12, 0.9], [250, 108, 2, 1.04], [264, 112, 15, 0.92], [277, 122, 28, 0.74]];

  function parts(o, c) {
    const L = c.line, LD = c.lineDark;
    const perch = o.perch !== 'none' && o.perch !== 'bare';
    const crestFeather = ([x, y, r, s], i) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="${FEATHER}" fill="url(#@${i === 2 ? 'crest' : i % 2 ? 'crest' : 'crestY'})" stroke="${L}" stroke-width="${(4 / s).toFixed(1)}" stroke-linejoin="round"/><path d="M-2-6C-4-44 2-90 22-120" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="${(2.6 / s).toFixed(1)}" stroke-linecap="round"/></g>`;
    const cheek = `<circle cx="164" cy="290" r="31" fill="url(#@cheek)"/><ellipse cx="155" cy="280" rx="8" ry="4.6" fill="#fff" opacity=".6" transform="rotate(-24 155 280)"/>`;
    const skull = `<path d="${HEADP}" fill="url(#@body)"/>
      <path d="${MASK}" fill="url(#@face)"/>
      <path d="${HEADP}" fill="none" stroke="${L}" stroke-width="5"/>${cheek}${MIRROR(W, cheek)}
      <ellipse cx="190" cy="152" rx="46" ry="20" transform="rotate(-26 190 152)" fill="url(#@shine)"/>
      <path d="M366 196C378 224 378 262 366 292" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>`;
    const ball = ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="20" ry="24" fill="url(#@eye)"/>
      <path d="M${x - 11} ${y + 12}C${x - 5} ${y + 18} ${x + 5} ${y + 18} ${x + 11} ${y + 12}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="${x - 6}" cy="${y - 9}" rx="8" ry="8.8" fill="#fff"/><circle cx="${x + 8}" cy="${y + 7}" r="3.6" fill="#fff" opacity=".9"/>`;
    const lash = ([x, y]) => `<path d="M${x - 17} ${y + 6}Q${x} ${y - 15} ${x + 17} ${y + 6}" fill="none" stroke="${c.lash}" stroke-width="6.5" stroke-linecap="round"/>`;
    const beakUp = `<path d="M228 270C228 252 272 252 272 270C272 290 260 306 250 314C240 306 228 290 228 270Z" fill="url(#@beak)" stroke="${c.beakLine}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M240 264c2-2 5-2 6 0M254 264c1-2 4-2 6 0" fill="none" stroke="${c.beakLine}" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="241" cy="276" rx="5" ry="8" fill="#fff" opacity=".5"/>`;
    const beakLow = `<path d="M236 290C232 312 268 312 264 290Z" fill="${c.mouth}"/><path d="M234 296C240 318 260 318 266 296C258 302 242 302 234 296Z" fill="url(#@beak)" stroke="${c.beakLine}" stroke-width="3.2" stroke-linejoin="round"/>`;
    const body = `<path d="${BODY}" fill="url(#@body)" stroke="${L}" stroke-width="5"/>
      <ellipse cx="250" cy="470" rx="112" ry="104" fill="url(#@chest)"/>
      <path d="M212 430q10 8 20 0M248 420q10 8 20 0M230 460q10 8 20 0M266 452q10 8 20 0M214 492q10 8 20 0M250 486q10 8 20 0" fill="none" stroke="${c.body2}" stroke-width="3" stroke-linecap="round" opacity=".35"/>
      <path d="M396 430C404 470 398 512 378 546" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`;
    const wing = `<path d="${WING}" fill="url(#@wing)" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M198 610C186 600 182 588 184 576C172 570 168 556 172 544C164 536 162 522 168 510" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M100 430C118 446 146 452 178 446L180 474C150 482 118 476 96 458Z" fill="${c.bar}" opacity=".95"/>
      <path d="M112 520C126 528 146 530 166 522M124 556C138 562 156 566 176 560M144 586C156 592 170 596 186 594" fill="none" stroke="${c.wing2}" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>
      <path d="M122 372C104 396 98 424 100 450" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>`;
    const tail = `<path d="M232 540L214 676C222 690 240 692 248 678L262 540Z" fill="url(#@tail)" stroke="${L}" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M246 540L250 690C258 702 276 700 282 686L272 540Z" fill="url(#@tail)" stroke="${L}" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M236 560L224 664M262 560L266 676" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>`;
    const toe = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-8" y="-6" width="16" height="30" rx="8" fill="url(#@foot)" stroke="${c.beakLine}" stroke-width="3"/><path d="M-3 16h6" stroke="${c.beakLine}" stroke-width="2.2" stroke-linecap="round" opacity=".6"/></g>`;
    const feet = perch
      ? toe(198, 582, 8) + toe(216, 584, -2) + toe(234, 582, -12) + toe(266, 582, 12) + toe(284, 584, 2) + toe(302, 582, -8)
      : toe(204, 586, 18) + toe(220, 590, 0) + toe(236, 586, -18) + toe(264, 586, 18) + toe(280, 590, 0) + toe(296, 586, -18);
    const branch = `<path d="M-70 600C60 588 200 584 320 588C420 591 500 584 580 572L586 604C500 618 420 624 320 622C200 620 60 624 -70 634Z" fill="url(#@wood)" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M-40 604C80 596 220 594 340 598M120 616C200 612 280 612 360 614" fill="none" stroke="${c.wood2}" stroke-width="3" stroke-linecap="round" opacity=".5"/>
      <path d="M-50 596C60 588 200 586 320 590" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="410" cy="604" rx="11" ry="7" fill="${c.wood2}" opacity=".6"/>
      <path d="M470 584C488 562 510 552 534 548" fill="none" stroke="${L}" stroke-width="12" stroke-linecap="round"/><path d="M470 584C488 562 510 552 534 548" fill="none" stroke="${c.wood1}" stroke-width="6" stroke-linecap="round"/>
      <path d="M534 548C548 520 576 510 600 516C590 542 562 556 534 548Z" fill="url(#@leaf)" stroke="${L}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M520 552C512 526 524 500 546 490C556 514 546 540 520 552Z" fill="url(#@leaf)" stroke="${L}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M-20 612C-34 592-30 566-12 552C2 574 0 596-20 612Z" fill="url(#@leaf)" stroke="${L}" stroke-width="3.6" stroke-linejoin="round"/>`;
    const list = [];
    if (!perch) list.push({ n: 'shadow', pivot: [250, 606], svg: '<ellipse cx="250" cy="606" rx="150" ry="19" fill="url(#@shadow)"/>' });
    list.push(
      { n: 'root', bone: 1, pivot: PIV.root },
      { n: 'tail', p: 'root', pivot: PIV.tail, svg: perch ? tail : `<g transform="rotate(-38 250 556) translate(0 -26) scale(.82)">${tail}</g>` },
    );
    if (perch) list.push({ n: 'branch', p: 'root', svg: branch });
    list.push(
      { n: 'upper', p: 'root', bone: 1, pivot: PIV.upper },
      { n: 'body', p: 'upper', svg: body },
      { n: 'wingL', p: 'upper', pivot: PIV.wingL, svg: wing },
      { n: 'wingR', p: 'upper', pivot: PIV.wingR, svg: MIRROR(W, wing) },
      { n: 'head', p: 'upper', bone: 1, pivot: PIV.head },
      { n: 'crest', p: 'head', pivot: PIV.crest, svg: CREST.map(crestFeather).join('') },
      { n: 'skull', p: 'head', svg: skull },
      { n: 'face', p: 'head', bone: 1, pivot: [250, 260] },
      { n: 'ballL', p: 'face', pivot: EYE, svg: ball(EYE) },
      { n: 'lashL', p: 'face', pivot: EYE, svg: lash(EYE), hide: 1 },
      { n: 'ballR', p: 'face', pivot: EYE_R, svg: ball(EYE_R) },
      { n: 'lashR', p: 'face', pivot: EYE_R, svg: lash(EYE_R), hide: 1 },
      { n: 'beakLow', p: 'face', pivot: PIV.beak, svg: beakLow },
      { n: 'beakUp', p: 'face', pivot: [250, 270], svg: beakUp },
    );
    if (o.bow) list.push({ n: 'bow', p: 'head', pivot: [334, 142], svg: `<g transform="translate(334 142) rotate(24)">
        <path d="M0 0L-42-26C-56-33-66-18-62 0C-66 18-56 33-42 26Z" fill="url(#@bow)" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M0 0L42-26C56-33 66-18 62 0C66 18 56 33 42 26Z" fill="url(#@bow)" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M-50-12C-42-18-30-18-20-12M50-12C42-18 30-18 20-12" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>
        <circle r="13" fill="url(#@bow)" stroke="${L}" stroke-width="4"/><circle cx="-4" cy="-4" r="3.4" fill="#fff" opacity=".7"/>
      </g>` });
    list.push({ n: 'feet', p: 'root', svg: feet });
    return list;
  }

  const spec = { tag: 'chubby-cockatiel', W, H, pad: 8, label: 'A chubby cockatiel', palette, grads, parts, fxOrigin: [250, 270], exportViewBox: '-40 -40 580 720' };

  function build(opts = {}) {
    const o = Object.assign({}, opts, { morph: opts.morph || (typeof opts.palette === 'string' ? opts.palette : 'normal') });
    const eyes = o.eyes || 'open';
    o.show = (o.show || []).concat(eyes !== 'open' ? ['lashL', 'lashR'] : []);
    o.hide = (o.hide || []).concat(eyes !== 'open' ? ['ballL', 'ballR'] : []);
    if (eyes === 'closed') o.pose = Object.assign({ lashL: `translate(0 ${EYE[1] * 2 + 5}) scale(1 -1)`, lashR: `translate(0 ${EYE[1] * 2 + 5}) scale(1 -1)` }, o.pose || {});
    return K.compose(spec, o);
  }

  const MOODS = {
    calm: { crest: 0, open: 1, happy: 0, closed: 0, beak: 0, blush: 0.5, eyeS: 1, puff: 0, tilt: 0, breath: 0.34 },
    happy: { crest: -6, open: 0, happy: 1, closed: 0, beak: 0, blush: 1, eyeS: 1, puff: 0.05, tilt: -6, breath: 0.42 },
    alert: { crest: -22, open: 1, happy: 0, closed: 0, beak: 0, blush: 0.4, eyeS: 1.16, puff: -0.08, tilt: 0, breath: 0.5 },
    curious: { crest: -12, open: 1, happy: 0, closed: 0, beak: 0, blush: 0.5, eyeS: 1.08, puff: 0, tilt: 12, breath: 0.36 },
    angry: { crest: 16, open: 1, happy: 0, closed: 0, beak: 0.2, blush: 0.2, eyeS: 0.9, puff: 0.3, tilt: 0, breath: 0.7 },
    sleepy: { crest: 14, open: 0, happy: 0, closed: 1, beak: 0, blush: 0.6, eyeS: 1, puff: 0.8, tilt: 9, breath: 0.22 },
    love: { crest: -8, open: 0, happy: 1, closed: 0, beak: 0, blush: 1.4, eyeS: 1, puff: 0.1, tilt: -9, breath: 0.42 },
    singing: { crest: -10, open: 1, happy: 0, closed: 0, beak: 0.15, blush: 0.6, eyeS: 1.04, puff: 0, tilt: -4, breath: 0.45 },
  };

  class ChubbyCockatiel extends K.Puppet {
    chirp() {
      this.emit('note', 1, [250, 300]);
      this._s.crest.vel -= 260;
      return this._act(0.34, (p, t, ch) => { ch.beak += bell(p); ch.squash += bell(p) * 0.03; ch.headY -= bell(p) * 7; }, 'chirp');
    }
    bob(sec = 2.4) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 6, (1 - p) * 6), ph = t * Math.PI * 2 * 2.4;
        ch.headY += Math.max(0, Math.sin(ph)) * 14 * env; ch.headRot += Math.sin(ph) * 5 * env;
        ch.squash -= Math.max(0, Math.sin(ph)) * 0.025 * env; ch.crest += Math.sin(ph - 0.8) * 8 * env;
      }, 'bob');
    }
    dance(sec = 3.2) {
      this.emit('note', 2);
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 5, (1 - p) * 5), ph = t * Math.PI * 2 * 2;
        ch.sway += Math.sin(ph / 2) * 8 * env; ch.headRot += Math.sin(ph / 2 + 0.6) * 9 * env;
        ch.headY += Math.max(0, Math.sin(ph)) * 12 * env; ch.squash -= Math.max(0, Math.sin(ph)) * 0.03 * env;
        ch.crest += Math.sin(ph - 0.9) * 12 * env; ch.wingL += Math.max(0, Math.sin(ph / 2)) * 40 * env; ch.wingR += Math.max(0, -Math.sin(ph / 2)) * 40 * env;
        ch.happy += env;
      }, 'dance');
    }
    heartWings(sec = 1.8) {
      return this._act(sec, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 4)), easeOut(Math.min(1, (1 - p) * 4)));
        ch.wingL += 100 * e + Math.sin(t * 10) * 8 * e; ch.wingR += 100 * e + Math.sin(t * 10 + 1) * 8 * e;
        ch.stretch += 0.03 * e; ch.crest -= 14 * e; ch.happy += e;
      }, 'wings');
    }
    flap(sec = 1.2) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 6, (1 - p) * 6), f = Math.sin(t * Math.PI * 2 * 6) * 0.5 + 0.5;
        ch.wingL += (20 + f * 80) * env; ch.wingR += (20 + f * 80) * env; ch.lift -= f * 10 * env; ch.crest -= 6 * env;
      }, 'wings');
    }
    wave() {
      return this._act(1.8, (p, t, ch) => {
        const e = Math.min(easeOut(Math.min(1, p * 5)), easeOut(Math.min(1, (1 - p) * 5)));
        ch.wingR += (96 + Math.sin(t * 14) * 18) * e; ch.headRot -= 6 * e; ch.happy += e * 0.8; ch.crest -= 8 * e;
      }, 'wave');
    }
    hop() {
      return this._act(0.75, (p, t, ch) => {
        if (p < 0.2) ch.squash -= bell(p / 0.2 / 2) * 0.12;
        else if (p < 0.75) { const q = (p - 0.2) / 0.55, s = Math.sin(q * Math.PI); ch.lift -= s * 56; ch.squash += s * 0.05; ch.wingL += s * 50; ch.wingR += s * 50; ch.crest -= s * 14; }
        else ch.squash -= bell((p - 0.75) / 0.25) * 0.09;
      }, 'hop');
    }
    shake() {
      this.emit('feather', 3);
      return this._act(1.1, (p, t, ch) => {
        const env = bell(p);
        ch.headRot += Math.sin(t * 40) * 9 * env; ch.sway += Math.sin(t * 36 + 1) * 4 * env; ch.puff += 0.5 * env; ch.crest += Math.sin(t * 40) * 14 * env; ch.closed += 0.7 * env;
      }, 'shake');
    }
    grind(sec = 2.6) {
      return this._act(sec, (p, t, ch) => {
        const env = Math.min(1, p * 5, (1 - p) * 5);
        ch.beak += (Math.sin(t * 16) * 0.5 + 0.5) * 0.25 * env; ch.closed += 0.85 * env; ch.puff += 0.25 * env; ch.crest += 6 * env;
      }, 'grind');
    }
    admire(sec) { return this.bob(sec); }

    _pose(t, dt, ch, amp) {
      const s = this._s, M = this._M, look = this._look;
      s.lookX.t = look[0]; s.lookY.t = look[1]; s.turn.t = look[0] * 0.85;
      s.tilt.t = (M.tilt || 0) + (this._tracking ? -look[0] * 7 : this._idleTilt) + look[1] * 3;
      let beakT = M.beak || 0;
      if (this._mood === 'singing') beakT = Math.max(this._audio * 1.1, 0.1 + Math.max(0, Math.sin(t * 9)) * 0.3 * (this._audio > 0.02 ? 0 : 1));
      s.beak.t = clamp(beakT, 0, 1);
      if (this._mood === 'sleepy' && t > this._fxAt) { this._fxAt = t + 1.6; this.emit('z', 1, [250, 300]); }
      if (this._mood === 'love' && t > this._fxAt) { this._fxAt = t + 0.8; this.emit('heart', 1); }
      const headRot = s.tilt.v + ch.headRot, hv = (headRot - (this._lhr || 0)) / Math.max(dt, 0.001); this._lhr = headRot;
      s.crest.vel += clamp(hv, -400, 400) * 0.03 * dt * 60;

      const br = Math.sin(this._breath) * (0.5 + 0.5 * amp);
      const puff = s.puff.v + ch.puff, stretch = ch.stretch + ch.squash;
      const sx = 1 + br * 0.012 + puff * 0.05 - stretch * 0.5, sy = 1 + br * 0.016 + puff * 0.03 + stretch;
      const sway = ch.sway + Math.sin(t * 0.8) * 0.9 * amp;
      const lift = ch.lift;
      this.T('root', `translateY(${lift.toFixed(1)}px)`);
      if (this._el.branch) this.T('branch', `translateY(${(-lift).toFixed(1)}px)`);
      if (this._el.shadow) { this.T('shadow', `scale(${(1 + lift * 0.0022).toFixed(3)})`); this.O('shadow', 1 + lift * 0.004); }
      this.T('upper', `rotate(${sway.toFixed(2)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`);
      this.T('tail', `rotate(${(Math.sin(t * 1.7) * 2.5 * amp - sway * 0.7).toFixed(2)}deg)`);
      this.T('wingL', `rotate(${(s.wingL.v + ch.wingL + puff * 5).toFixed(2)}deg)`);
      this.T('wingR', `rotate(${(-(s.wingR.v + ch.wingR + puff * 5)).toFixed(2)}deg)`);
      const turn = s.turn.v, lx = s.lookX.v, ly = s.lookY.v;
      const headY = ch.headY + br * 1.8 + ly * 5 + puff * 4;
      this.T('head', `translate(${(turn * 6).toFixed(2)}px,${headY.toFixed(2)}px) rotate(${headRot.toFixed(2)}deg)`);
      const cr = s.crest.v + ch.crest + Math.sin(t * 1.9) * 1.6 * amp;
      this.T('crest', `translateX(${(turn * -6).toFixed(2)}px) rotate(${(cr * 0.6 - turn * 6).toFixed(2)}deg) scaleY(${(1 - cr * 0.006).toFixed(3)})`);
      this.T('face', `translate(${(turn * 14).toFixed(2)}px,${(ly * 6).toFixed(2)}px)`);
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
      const bk = clamp(s.beak.v + ch.beak, 0, 1.2);
      this.T('beakUp', `translateX(${(turn * 9).toFixed(2)}px)`);
      this.T('beakLow', `translate(${(turn * 9).toFixed(2)}px,${(bk * 14).toFixed(2)}px)`);
      if (this._el.bow) this.T('bow', `rotate(${(Math.sin(t * 2) * 2 * amp - turn * 4).toFixed(2)}deg)`);
    }
  }
  ChubbyCockatiel.spec = spec;
  ChubbyCockatiel.attrs = ['morph', 'perch', 'bow'];
  ChubbyCockatiel.moods = MOODS;
  ChubbyCockatiel.channels = ['headY', 'headRot', 'squash', 'stretch', 'wingL', 'wingR', 'beak', 'crest', 'sway', 'lift', 'puff', 'closed', 'happy', 'blush'];
  ChubbyCockatiel.springs = {
    turn: [0, 70, 13], tilt: [0, 55, 10], lookX: [0, 260, 28], lookY: [0, 260, 28], crest: [0, 70, 7],
    open: [1, 90, 16], happy: [0, 90, 16], closed: [0, 90, 16], beak: [0, 300, 24], blush: [0.5, 40, 10], eyeS: [1, 160, 14],
    puff: [0, 40, 9], wingL: [0, 120, 12], wingR: [0, 120, 12],
  };
  ChubbyCockatiel.prototype.cheer = ChubbyCockatiel.prototype.heartWings;

  if (root.customElements && !customElements.get('chubby-cockatiel')) customElements.define('chubby-cockatiel', ChubbyCockatiel);
  root.CockatielArt = { build, spec, PALETTES, MOODS };
})(typeof window !== 'undefined' ? window : globalThis);
