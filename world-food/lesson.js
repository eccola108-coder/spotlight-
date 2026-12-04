/* Where is it from? — scenes for the world-food deck (Spotlight: "Look, read and underline.") */
(function () {
  'use strict';
  const FL = FlagKit.FLAGS;
  const ITEMS = [
    { food: 'rice', tag: 'food-rice', flag: 'cn', label: 'rice', lead: 'Rice is from', opts: [['China', 'cn'], ['Russia', 'ru']], ans: 0, clip: 's1', name: 'rice', accent: '#D8261A', accent2: '#FFE1D6', cloth: 'rgba(222,41,16,.42)', ink: '#C8102E' },
    { food: 'fish', tag: 'food-fish', flag: 'uk', label: 'fish and chips', lead: 'Fish and chips is from', opts: [['the UK', 'uk'], ['the USA', 'us']], ans: 0, clip: 's2', name: 'fish', accent: '#2549B5', accent2: '#DCE5FF', cloth: 'rgba(37,73,181,.32)', ink: '#1F3A93' },
    { food: 'paella', tag: 'food-paella', flag: 'es', label: 'paella', lead: 'Paella is from', opts: [['Italy', 'it'], ['Spain', 'es']], ans: 1, clip: 's3', name: 'paella', accent: '#E0520C', accent2: '#FFEAB8', cloth: 'rgba(241,191,0,.55)', ink: '#C2410C' },
    { food: 'sushi', tag: 'food-sushi', flag: 'jp', label: 'sushi', lead: 'Sushi is from', opts: [['China', 'cn'], ['Japan', 'jp']], ans: 1, clip: 's4', name: 'sushi', accent: '#BC002D', accent2: '#FFE0E7', cloth: 'rgba(188,0,45,.28)', ink: '#B0002A' },
  ];
  const solved = [false, false, false, false];
  const placed = {};

  /* ── helpers ── */
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const stagePt = node => { const r = node.getBoundingClientRect(), s = Deck.stage.getBoundingClientRect(); return [(r.left + r.width / 2 - s.left) / Deck.scale, (r.top + r.height / 2 - s.top) / Deck.scale]; };
  const shake = (node, px = 14) => Tween(node, [{ transform: 'none' }, { transform: `translate(${px}px,${-px / 2}px)` }, { transform: `translate(${-px}px,${px / 3}px)` }, { transform: `translate(${px / 2}px,0)` }, { transform: 'none' }], { duration: 360, easing: 'linear', fill: 'none' });
  const say = (key, who, o = {}) => Voice.play(key, Object.assign({ onLevel: v => who && who.setAudioLevel && who.setAudioLevel(v) }, o));
  function bubble(b, text, ms = 2600) {
    if (!b) return; b.querySelector('span').textContent = text; b.classList.add('show');
    clearTimeout(b._t); if (ms) b._t = setTimeout(() => b.classList.remove('show'), ms);
  }
  function wordsHTML(text, start = 0) { return text.split(' ').map((w, i) => `<span class="w" style="--i:${start + i}">${w}</span>`).join(' '); }

  const stamp = (code, food, color) => FlagKit.stamp(code, food, color);

  /* ═════════ TITLE ═════════ */
  const title = {
    init(s) {
      /* bunting: a sagging string of little waving flags */
      const codes = ['cn', 'uk', 'es', 'jp', 'ru', 'us', 'it', 'cn', 'uk', 'es', 'jp', 'ru', 'us', 'it'];
      let svg = `<svg viewBox="0 0 1960 170" preserveAspectRatio="none"><path d="M0 20Q490 120 980 40Q1470 120 1960 20" fill="none" stroke="#1F2547" stroke-width="4"/>`;
      this.pennants = [];
      codes.forEach((c, i) => {
        const x = 60 + i * 132, half = x < 980 ? x / 980 : (x - 980) / 980, y = (x < 980 ? 20 + 2 * half * (1 - half) * 100 + half * half * 20 : 40 + 2 * half * (1 - half) * 80 - half * half * 20);
        svg += `<g class="pn" transform="translate(${x} ${y.toFixed(1)})"><g data-sw="${i}"><path d="M-3 0V10" stroke="#1F2547" stroke-width="3"/><g transform="translate(-36 8) scale(.24)"><rect x="-6" y="-6" width="312" height="212" rx="14" fill="#1F2547"/>${FlagKit.inner(c, 'bt' + i)}</g></g></g>`;
      });
      s.querySelector('.bunting').innerHTML = svg + '</svg>';
      this.sw = [...s.querySelectorAll('[data-sw]')];
      this.globe = new WorldMap.Globe(s.querySelector('.globe'), { speed: 0.03 });
      this.globe.render(0);
      this.orbs = [...s.querySelectorAll('.orb')];
      this.plane = s.querySelector('.plane'); this.path = s.querySelector('#titlePath');
      this.host = s.querySelector('.host-title');
      this.spin = 0;
      s.querySelector('[data-act="start"]').addEventListener('click', e => { SFX.play('pop'); Deck.next({ origin: Deck.toStage(e) }); });
      s.querySelector('.globe').addEventListener('pointerdown', () => { this.spin = 1; SFX.play('whoosh'); FX.confetti(1360, 540, 30, { speed: 700, spread: Math.PI * 2 }); });
      this.orbs.forEach((o, i) => o.addEventListener('pointerdown', () => { say(['rice', 'fish', 'paella', 'sushi'][i], o); }));
      s.querySelector('.title-copy h1').addEventListener('pointerdown', () => say('where', this.host));
      s.querySelectorAll('.kin').forEach(k => Kinetic.split(k));
    },
    enter(s) {
      this.on = true; const t0 = performance.now();
      setTimeout(() => this.host.wave(), 1500);
      const loop = now => {
        if (!this.on) return;
        const t = (now - t0) / 1000;
        this.spin *= 0.97;
        this.globe.o.speed = 0.03 + this.spin * 0.25;
        this.globe.render(t + this.spin);
        /* foods orbit on a tilted ellipse; scale and layer give depth */
        this.orbs.forEach((o, i) => {
          const a = t * 0.32 + i * Math.PI / 2, x = Math.cos(a) * 470, y = Math.sin(a) * 140, k = 0.72 + 0.28 * Math.sin(a);
          const rx = x * Math.cos(-0.14) - y * Math.sin(-0.14), ry = x * Math.sin(-0.14) + y * Math.cos(-0.14);
          o.style.transform = `translate(${rx.toFixed(1)}px,${(ry + 60).toFixed(1)}px) scale(${k.toFixed(3)})`;
          o.style.zIndex = Math.sin(a) > 0 ? 5 : 1; o.style.filter = Math.sin(a) > 0 ? '' : 'saturate(.7) brightness(.92)';
        });
        /* paper plane rides the dotted flight path, nose along the curve */
        const L = this.path.getTotalLength(), p = ((t / 11) % 1) * L, P = this.path.getPointAtLength(p), Q = this.path.getPointAtLength(Math.min(L, p + 4));
        const ang = Math.atan2(Q.y - P.y, Q.x - P.x) * 180 / Math.PI;
        this.plane.style.transform = `translate(${P.x - 60}px,${P.y - 40}px) rotate(${ang.toFixed(1)}deg)`;
        this.sw.forEach((g, i) => g.setAttribute('transform', `rotate(${(Math.sin(t * 1.8 + i * 0.7) * 7).toFixed(2)})`));
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    leave() { this.on = false; },
  };

  /* ═════════ COUNTRIES ═════════ */
  const countries = {
    init(s) {
      const grid = s.querySelector('.flag-grid'); this.host = s.querySelector('.host-corner'); this.bub = s.querySelector('.host-bubble');
      this.tiles = [];
      ['cn', 'ru', 'uk', 'us', 'it', 'es', 'jp'].forEach((c, i) => {
        const t = el('button', 'ft tap'); t.style.setProperty('--i', i); t.style.setProperty('--r', (i % 2 ? 1.5 : -1.5) + 'deg'); t.style.setProperty('--r0', (i % 2 ? 8 : -8) + 'deg');
        t.innerHTML = `<canvas width="280" height="230"></canvas><span class="nm">${FL[c].name}</span><span class="heard"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></span>`;
        grid.appendChild(t);
        Kinetic.split(t.querySelector('.nm'));
        requestAnimationFrame(() => { t._flag = new FlagKit.Waving(t.querySelector('canvas'), c, { seed: i * 1.7 }); });
        t.addEventListener('click', () => {
          SFX.play('pop'); t._flag && t._flag.gust(); t.classList.remove('ping'); void t.offsetWidth; t.classList.add('ping', 'was');
          const r0 = t.style.getPropertyValue('--r');
          t.animate([{ transform: `rotate(${r0}) scale(1)` }, { transform: 'rotate(-2deg) scale(1.08)', offset: 0.3 }, { transform: `rotate(${r0}) scale(1)` }], { duration: 700, easing: 'cubic-bezier(.34,1.56,.64,1)' });
          const [x] = stagePt(t); this.host.lookAt(x < 1300 ? -1 : 0, 0.2); this.host.nod(1);
          say(FL[c].say, this.host).then(() => this.host.lookAt(null));
          if (this.tiles.every(tt => tt.classList.contains('was')) && !this.cheered) { this.cheered = true; setTimeout(() => { this.host.cheer(); FX.confetti(1600, 700, 90); SFX.play('fanfare'); bubble(this.bub, 'Super!'); }, 900); }
        });
        this.tiles.push(t);
      });
      s.querySelectorAll('.kin').forEach(k => Kinetic.split(k));
    },
    enter() { setTimeout(() => { this.host.wave(); bubble(this.bub, 'Tap a flag!', 3200); }, 900); },
  };

  /* ═════════ FOODS ═════════ */
  const foods = {
    init(s) {
      const box = s.querySelector('.plates');
      ITEMS.forEach((it, i) => {
        const p = el('button', 'plate tap'); p.style.setProperty('--i', i); p.style.setProperty('--r', (i % 2 ? 2 : -2) + 'deg');
        p.innerHTML = `<div class="dish"></div><div class="who"><${it.tag} mood="happy" idle="full"></${it.tag}></div><span class="tag">${it.label}</span>`;
        box.appendChild(p);
        const rig = p.querySelector(it.tag);
        p.addEventListener('click', () => {
          SFX.play('pop'); p.classList.remove('ping'); void p.offsetWidth; p.classList.add('ping');
          rig.signature(); say(it.name, rig);
          setTimeout(() => p.classList.remove('ping'), 1400);
        });
      });
      s.querySelectorAll('.kin').forEach(k => Kinetic.split(k));
    },
    enter(s) {
      s.querySelectorAll('.plate .who > *').forEach((r, i) => setTimeout(() => r.hop(), 1100 + i * 160));
      const chef = s.querySelector('.chef-host'), b = s.querySelector('.chef-bubble');
      setTimeout(() => { chef.wave(); bubble(b, 'Mmm, yummy!', 2600); }, 1800);
    },
  };

  /* ═════════ TASKS (items 1–4) ═════════ */
  function makeTask(idx) {
    const it = ITEMS[idx];
    let s, rig, host, bub, tokens, optEls, stampBox, listenBtn;
    function refreshStamps() {
      s.querySelectorAll('.stamps-row i').forEach((d, k) => {
        d.className = solved[k] ? 'got' : k === idx ? 'cur' : '';
        d.innerHTML = solved[k] ? stamp(ITEMS[k].flag, ITEMS[k].label, ITEMS[k].ink) : `${k + 1}`;
      });
    }
    function flagPoint() {
      const C = rig.constructor, [px, py, h] = C.flagPole, r = rig.getBoundingClientRect(), S = Deck.stage.getBoundingClientRect(), k = r.width / 400;
      return [(r.left + (px + 48) * k - S.left) / Deck.scale, (r.top + (py - h + 32) * k - S.top) / Deck.scale];
    }
    function karaoke(key, list) {
      listenBtn.classList.add('playing');
      return say(key, host, { onWord: i => { list.forEach(t => t.classList.remove('say')); list[i] && list[i].classList.add('say'); } })
        .then(() => { list.forEach(t => t.classList.remove('say')); listenBtn.classList.remove('playing'); });
    }
    async function ask() {
      /* "Fish and chips." … "Where is it from?" … "the UK?" "the USA?" */
      listenBtn.classList.add('playing');
      await say(it.name, rig);
      bubble(bub, 'Where is it from?', 2600);
      await say('where', host);
      for (const o of optEls) { o.querySelectorAll('.w').forEach(w => w.classList.add('say')); await say(o.dataset.say, host); o.querySelectorAll('.w').forEach(w => w.classList.remove('say')); }
      listenBtn.classList.remove('playing');
    }
    function hint() {
      const [x, y] = flagPoint();
      FX.ring(x, y, '#FFB72B', 150); setTimeout(() => FX.ring(x, y, '#FF5A4E', 120), 220);
      rig._flagPulse(); rig.highlight('flag'); setTimeout(() => rig.highlight(null), 1800);
      host.point(-1); bubble(bub, 'Look at the flag!');
      SFX.play('sparkle');
    }
    async function solve(o, demo) {
      if (solved[idx] && !demo) return;
      solved[idx] = true; s.classList.add('solved');
      o.classList.add('right'); optEls.forEach(x => { if (x !== o) x.classList.add('dim'); });
      SFX.play('marker');
      await wait(520);
      /* passport stamp slams onto the photo card */
      stampBox.innerHTML = stamp(it.flag, it.label, it.ink);
      stampBox.style.opacity = 1;
      Tween(stampBox, [{ transform: 'scale(2.6) rotate(-40deg)', opacity: 0 }, { transform: 'scale(.92) rotate(-14deg)', opacity: 1, offset: 0.7 }, { transform: 'scale(1) rotate(-12deg)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      setTimeout(() => {
        SFX.play('stamp'); shake(s.querySelector('.photo-card'), 12);
        const [x, y] = stagePt(stampBox);
        FX.ring(x, y, it.accent, 240); FX.confetti(x, y, 90, { speed: 1100 });
        SFX.play('ding');
        refreshStamps();
      }, 380);
      rig.setMood('excited'); rig.cheer(); rig._flagPulse();
      host.setMood('happy'); host.stamp();
      await wait(900);
      const list = [...s.querySelectorAll('.lead .w'), ...o.querySelectorAll('.w')];
      await karaoke(it.clip, list);
      rig.setMood('happy'); bubble(bub, idx % 2 ? 'Great job!' : 'Well done!', 2200);
      await say(idx % 2 ? 'greatjob' : 'welldone', host);
      host.setMood('calm');
      Deck.stage.querySelector('#nav .next').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 700, iterations: 3, easing: 'ease-in-out' });
    }
    function wrong(o) {
      o.classList.remove('wrong'); void o.offsetWidth; o.classList.add('wrong');
      SFX.play('scribble'); setTimeout(() => SFX.play('buzz'), 200);
      rig.setMood('thinking'); rig.shake();
      host.think(); bubble(bub, 'Try again! Look at the flag.', 2800);
      say('tryagain', host);
      setTimeout(() => { hint(); rig.setMood('calm'); }, 900);
      setTimeout(() => o.classList.remove('wrong'), 1700);
    }
    return {
      init(sec) {
        s = sec;
        s.appendChild(document.getElementById('task-tpl').content.cloneNode(true));
        s.style.setProperty('--accent', it.accent); s.style.setProperty('--accent2', it.accent2); s.style.setProperty('--cloth', it.cloth);
        if (idx === 0) s.classList.add('demo');
        s.querySelector('.pc-num').textContent = idx + 1;
        s.querySelector('.pc-label').textContent = it.label;
        s.querySelector('.pc-char').innerHTML = `<${it.tag} flag="${it.flag}" mood="calm" track></${it.tag}>`;
        rig = s.querySelector(it.tag); host = s.querySelector('.task-host'); bub = s.querySelector('.task-bubble'); stampBox = s.querySelector('.pc-stamp');
        listenBtn = s.querySelector('.listen');
        const n = it.lead.split(' ').length;
        s.querySelector('.lead').innerHTML = wordsHTML(it.lead);
        const ch = s.querySelector('.choices');
        it.opts.forEach(([txt, code], k) => {
          if (k) ch.appendChild(el('span', 'slash', '/'));
          const o = el('span', 'opt tap'); o.style.setProperty('--i', k); o.dataset.say = FL[code].say;
          o.innerHTML = wordsHTML(txt, n) + `<svg class="ul" viewBox="0 0 300 44" preserveAspectRatio="none"><path class="m1" d="M6 24C70 14 150 30 220 20C250 16 280 18 294 22" pathLength="1"/><path class="m2" d="M14 32C90 24 170 36 286 28" pathLength="1"/></svg><svg class="scrib" viewBox="0 0 300 100" preserveAspectRatio="none"><path d="M4 60C40 20 60 90 96 40C126 0 140 96 180 48C210 12 236 90 268 44C280 30 290 40 296 50" pathLength="1"/></svg>`;
          o.addEventListener('click', () => { if (solved[idx]) { SFX.play('tap'); return; } if (k === it.ans) solve(o); else wrong(o); });
          ch.appendChild(o);
        });
        ch.appendChild(document.createTextNode('.'));
        optEls = [...ch.querySelectorAll('.opt')];
        const row = s.querySelector('.stamps-row'); ITEMS.forEach(() => row.appendChild(el('i')));
        listenBtn.addEventListener('click', () => { SFX.play('tap'); if (solved[idx]) karaoke(it.clip, [...s.querySelectorAll('.lead .w'), ...optEls[it.ans].querySelectorAll('.w')]); else ask(); });
        s.querySelector('.hint').addEventListener('click', () => hint());
        rig.addEventListener('friend-poke', () => say(it.name, rig));
        s.querySelectorAll('.kin').forEach(k => Kinetic.split(k));
      },
      enter() {
        refreshStamps();
        rig.setMood(solved[idx] ? 'happy' : 'calm', true);
        setTimeout(() => rig.hop(), 700);
        if (solved[idx]) { stampBox.style.opacity = 1; return; }
        stampBox.style.opacity = 0; stampBox.innerHTML = '';
        if (idx === 0) {
          /* worked example: the host shows how, the pen underlines by itself */
          this._demo = setTimeout(async () => {
            bubble(bub, 'Look, read and underline.', 2600);
            await say('look', host);
            if (solved[idx] || !s.classList.contains('is-active')) return;
            hint();
            await wait(1500);
            if (solved[idx] || !s.classList.contains('is-active')) return;
            solve(optEls[it.ans], true);
          }, 1500);
        } else this._ask = setTimeout(() => { if (!solved[idx]) ask(); }, 1700);
      },
      leave() { clearTimeout(this._demo); clearTimeout(this._ask); },
    };
  }

  /* ═════════ MAP: drag each food to its country ═════════ */
  const MAPW = 1560, MAPH = 600, MO = { lonMin: -170, lonMax: 190, latMin: -58, latMax: 82 };
  const BADGE = { us: [-30, -70], uk: [-130, -20], es: [-150, 70], it: [90, 110], ru: [70, 30], cn: [20, 40], jp: [110, 60] };
  const map = {
    init(s) {
      this.s = s;
      const cv = s.querySelector('.map-canvas'), dpr = 1.6; cv.width = MAPW * dpr; cv.height = MAPH * dpr;
      const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
      ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, MAPW, MAPH, 44) : ctx.rect(0, 0, MAPW, MAPH); ctx.clip();
      WorldMap.paint(ctx, MAPW, MAPH, MO);
      ctx.restore();
      this.routes = s.querySelector('.routes'); this.sent = s.querySelector('.map-sentence');
      const pins = s.querySelector('.pins'); this.pins = {};
      let lines = '';
      ['us', 'uk', 'es', 'it', 'ru', 'cn', 'jp'].forEach((c, i) => {
        const [x, y] = WorldMap.project(WorldMap.PLACES[c][0], WorldMap.PLACES[c][1], MAPW, MAPH, MO), [ox, oy] = BADGE[c];
        lines += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}Q${(x + ox * 0.2).toFixed(1)} ${(y + oy * 0.8).toFixed(1)} ${(x + ox).toFixed(1)} ${(y + oy + 46).toFixed(1)}" style="stroke-dasharray:none;stroke-width:3;opacity:.55"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="#FF5A4E" stroke="#1F2547" stroke-width="3"/>`;
        const p = el('div', 'pin'); p.style.left = (x + ox) + 'px'; p.style.top = (y + oy + 46) + 'px'; p.style.setProperty('--i', i);
        p.innerHTML = `<div class="p-dot"></div><div class="p-needle"></div><div class="p-flag">${FlagKit.svg(c)}</div><div class="p-name">${FL[c].name}</div><div class="p-food"></div>`;
        pins.appendChild(p); this.pins[c] = p;
      });
      this.routes.innerHTML = `<g class="leaders">${lines}</g><g class="flights"></g>`;
      const tray = s.querySelector('.tray'); this.chips = [];
      ITEMS.forEach((it, i) => {
        const c = el('div', 'chip drag'); c.style.setProperty('--i', i); c.dataset.i = i;
        c.innerHTML = `<${it.tag} mood="happy" idle="low"></${it.tag}>`;
        tray.appendChild(c); this.chips.push(c); this._drag(c, it, i);
      });
      s.querySelectorAll('.kin').forEach(k => Kinetic.split(k));
    },
    _hit(x, y) {
      let best = null, bd = 120;
      Object.entries(this.pins).forEach(([c, p]) => { const [px, py] = stagePt(p.querySelector('.p-flag')); const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = c; } });
      return best;
    },
    _drag(c, it, i) {
      let sx, sy, ox, oy, on = false;
      const rig = c.firstElementChild;
      c.addEventListener('pointerdown', e => {
        if (placed[i]) return;
        on = true; c.setPointerCapture(e.pointerId); c.classList.add('dragging');
        [sx, sy] = Deck.toStage(e); ox = 0; oy = 0; rig.setMood('excited'); rig.hop(20); SFX.play('pop'); say(it.name, rig);
        c.getAnimations().forEach(a => a.cancel());
      });
      c.addEventListener('pointermove', e => {
        if (!on) return;
        const [x, y] = Deck.toStage(e); ox = x - sx; oy = y - sy;
        c.style.transform = `translate(${ox}px,${oy}px) rotate(${Math.max(-14, Math.min(14, ox * 0.02))}deg) scale(1.12)`;
        const h = this._hit(x, y - 40); Object.entries(this.pins).forEach(([k, p]) => p.classList.toggle('hot', k === h));
      });
      const end = async e => {
        if (!on) return; on = false; c.classList.remove('dragging');
        const [x, y] = Deck.toStage(e), h = this._hit(x, y - 40);
        Object.values(this.pins).forEach(p => p.classList.remove('hot'));
        if (h === it.flag && !placed[i]) this._land(c, it, i, x, y);
        else {
          if (h) { SFX.play('buzz'); rig.setMood('thinking'); rig.shake(); say('tryagain', rig); shake(this.pins[h], 10); }
          await Tween(c, [{ transform: c.style.transform }, { transform: 'none' }], { duration: 650, easing: EASE.spring, fill: 'none' });
          c.style.transform = ''; rig.setMood('happy');
        }
      };
      c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    },
    async _land(c, it, i, x, y) {
      placed[i] = true;
      const p = this.pins[it.flag], [tx, ty] = stagePt(p.querySelector('.p-flag'));
      /* fly along an arc with a dotted trail */
      const card = this.s.querySelector('.map-card'), cr = [180, 205];
      const a = [x - cr[0], y - cr[1]], b = [tx - cr[0], ty - cr[1] - 40], m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 220];
      const fl = this.routes.querySelector('.flights');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${a[0]} ${a[1]}Q${m[0]} ${m[1]} ${b[0]} ${b[1]}`); fl.appendChild(path);
      const L = path.getTotalLength(); path.style.strokeDasharray = `2 16`; path.style.strokeDashoffset = 0;
      const mask = path.animate([{ opacity: 0 }, { opacity: 0.7 }], { duration: 300, fill: 'forwards' });
      c.classList.add('placed'); SFX.play('plane');
      const fly = el('div', 'chip'); fly.style.cssText = 'position:absolute;left:0;top:0;opacity:1;z-index:30;margin:-85px 0 0 -85px;pointer-events:none';
      fly.innerHTML = `<${it.tag} mood="excited" idle="low"></${it.tag}>`; this.s.appendChild(fly);
      const t0 = performance.now(), D = 1100;
      await new Promise(res => {
        const step = now => {
          const k = Math.min(1, (now - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, P = path.getPointAtLength(e * L);
          fly.style.transform = `translate(${P.x + cr[0]}px,${P.y + cr[1]}px) rotate(${Math.sin(k * Math.PI) * -18}deg) scale(${1 + Math.sin(k * Math.PI) * 0.25})`;
          if (k < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
      fly.remove();
      const spot = p.querySelector('.p-food'); spot.innerHTML = `<${it.tag} mood="happy" flag="${it.flag}"></${it.tag}>`;
      const r = spot.firstElementChild; p.classList.add('done');
      Tween(spot, [{ transform: 'scale(.3)' }, { transform: 'scale(1)' }], { duration: 600, easing: EASE.spring });
      SFX.play('stamp'); SFX.play('ding'); FX.ring(tx, ty - 40, '#6CC04A', 160); FX.confetti(tx, ty - 60, 50, { speed: 800 });
      setTimeout(() => r.cheer(), 300);
      spot.addEventListener('pointerdown', () => this._sentence(it, r));
      await this._sentence(it, r);
      if (ITEMS.every((_, k) => placed[k]) && !this.done) {
        this.done = true; await wait(400);
        SFX.play('fanfare'); FX.confetti(960, 300, 160, { speed: 1300, spread: Math.PI * 1.6 });
        this.s.querySelectorAll('.p-food > *').forEach((f, k) => setTimeout(() => f.dance(2.4), k * 120));
        this.sent.innerHTML = 'Super! All the food is home.'; this.sent.classList.add('show');
        await say('welldone');
        setTimeout(() => this.sent.classList.remove('show'), 1800);
      }
    },
    async _sentence(it, r) {
      const country = FL[it.flag].name;
      const [lead] = [it.lead];
      this.sent.innerHTML = `${lead} <b>${country}</b>.`; this.sent.classList.add('show');
      await say(it.clip, r);
      clearTimeout(this._st); this._st = setTimeout(() => this.sent.classList.remove('show'), 1400);
    },
    leave() { this.sent.classList.remove('show'); },
  };

  /* ═════════ WELL DONE ═════════ */
  const end = {
    init(s) {
      this.s = s; const box = s.querySelector('.pp-stamps');
      ITEMS.forEach((it, i) => { const d = el('div', 'st', stamp(it.flag, it.label, it.ink)); d.style.setProperty('--r', [-14, 9, 6, -8][i] + 'deg'); box.appendChild(d); });
      this.friends = [...s.querySelectorAll('.end-friends > *')];
      this.host = s.querySelector('.end-host');
      s.querySelector('[data-act="again"]').addEventListener('click', e => {
        SFX.play('pop'); solved.fill(false); Object.keys(placed).forEach(k => delete placed[k]);
        Deck.slides.forEach(sl => { sl.querySelectorAll('.opt').forEach(o => o.classList.remove('right', 'dim', 'wrong')); sl.classList.remove('solved'); });
        const m = Deck.slides.find(sl => sl.dataset.id === 'map');
        m.querySelectorAll('.chip').forEach(c => { c.classList.remove('placed'); c.style.transform = ''; });
        m.querySelectorAll('.p-food').forEach(f => f.innerHTML = ''); m.querySelectorAll('.pin').forEach(p => p.classList.remove('done'));
        m.querySelector('.flights').innerHTML = ''; map.done = false;
        Deck.go(0, { origin: Deck.toStage(e), transition: 'iris' });
      });
      s.querySelectorAll('.kin').forEach(k => Kinetic.split(k));
    },
    enter(s) {
      this.on = true;
      const st = [...s.querySelectorAll('.st')];
      st.forEach(d => d.classList.remove('on'));
      st.forEach((d, i) => setTimeout(() => {
        if (!this.on) return;
        d.classList.add('on'); setTimeout(() => { SFX.play('stamp'); const [x, y] = stagePt(d); FX.ring(x, y, ITEMS[i].ink, 160); FX.confetti(x, y, 26, { speed: 600 }); }, 300);
      }, 1200 + i * 450));
      setTimeout(async () => {
        if (!this.on) return;
        SFX.play('fanfare'); FX.confetti(300, 1000, 120, { angle: -1.1, spread: 0.8, speed: 1700 }); FX.confetti(1620, 1000, 120, { angle: -2.04, spread: 0.8, speed: 1700 });
        this.host.cheer(); await say('welldone', this.host); this.host.dance(3);
      }, 3200);
      const groove = () => { if (!this.on) return; this.friends.forEach((f, i) => setTimeout(() => (Math.random() < 0.5 ? f.dance(2.4) : f.jump(2, 30)), i * 140)); this._g = setTimeout(groove, 4200); };
      this._g = setTimeout(groove, 1800);
    },
    leave() { this.on = false; clearTimeout(this._g); },
  };

  const scenes = { title, countries, foods, map, end };
  ITEMS.forEach((_, i) => { scenes['q' + (i + 1)] = makeTask(i); });
  Voice.init('audio/elliot_take.mp3');
  Deck.start({ scenes });
})();
