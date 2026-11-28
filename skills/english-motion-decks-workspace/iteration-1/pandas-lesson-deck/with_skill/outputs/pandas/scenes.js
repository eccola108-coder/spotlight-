/* Scenes for this deck — one entry per slide id that needs motion graphics or interactivity.
   Helpers: Kit.* (engine/scene-kit.js). Entrances (data-in) need no code. Lesson components need no code. */
(function () {
  'use strict';
  const { $, $$, later, every, confetti } = Kit;

  /* brand mark + favicon: cut from the mascot itself so they are as crisp as the character.
     TODO: point these at YOUR mascot's static builder (e.g. PandaArt.build) and pick a head-and-shoulders viewBox. */
  window.DeckConfig = {
    mark: () => (window.CockatielArt ? CockatielArt.build({ id: 'mark', palette: 'normal', perch: 'bare', viewBox: '55 -45 390 390' }) : ''),
    favicon: () => (window.CockatielArt ? CockatielArt.build({ id: 'fav', palette: 'normal', perch: 'bare', viewBox: '55 -45 390 390' }) : ''),
  };

  /* a mascot that keeps doing small things while its slide is up */
  const liven = (slide, m, acts, ms = 4200) => { let i = 0; every(slide, ms, () => { const a = acts[i++ % acts.length]; if (typeof m[a] === 'function') m[a](); }); };

  Scenes['s-hero'] = {
    enter(slide) {
      const m = $('#hero-mascot');
      later(slide, 1700, () => { m.chirp(); m.emit('sparkle', 3); });
      liven(slide, m, ['bob', 'chirp', 'wave', 'hop', 'shake']);
    },
  };

  Scenes['s-finale'] = {
    init(slide) {
      this.fx = confetti($('#confetti'));
      this.m = $('#fin-mascot');
      $('#party').addEventListener('click', e => { e.stopPropagation(); this.fx.burst(960, 640, 160); this.m.dance(4); });
      slide.addEventListener('pointerdown', e => {
        if (e.target.closest('button, [data-mascot]')) return;
        const r = $('#stage').getBoundingClientRect(), k = Deck.scale;
        this.fx.burst((e.clientX - r.left) / k, (e.clientY - r.top) / k, 50);
      });
    },
    enter(slide) {
      this.fx.fit();
      later(slide, 900, () => { this.fx.burst(560, 700, 70); this.fx.burst(1360, 700, 70); this.m.chirp(); });
      later(slide, 1600, () => this.m.dance(3.4));
      liven(slide, this.m, ['dance', 'heartWings'], 5200);
    },
    leave() { this.fx.clear(); },
    resize() { this.fx.fit(); },
    frame(t, dt) { this.fx.frame(t, dt); },
  };
})();
