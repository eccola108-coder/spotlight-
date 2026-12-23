/* ------------------------------------------------------------------
   Water drops only: soft, low, quiet (sine with a quick downward glide)
------------------------------------------------------------------- */
const Snd = {
  ctx: null,
  wake() {
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        const c = this.ctx = new C(), lp = c.createBiquadFilter(), m = this.out = c.createGain();
        lp.type = 'lowpass'; lp.frequency.value = 1500; m.gain.value = .3; m.connect(lp); lp.connect(c.destination);
        const d = c.createDelay(.5), f = c.createGain(); d.delayTime.value = .13; f.gain.value = .22; m.connect(d); d.connect(f); f.connect(lp); // a little pond echo
      }
      if (this.ctx.state !== 'running') this.ctx.resume();
    } catch (e) { /* no sound: the game still works */ }
  },
  drop(f, at = 0, v = .7, len = .3) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const t = c.currentTime + at + .005, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .06);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len + .05);
  },
  tap() { this.drop(330, 0, .35, .2); },
  hang() { this.drop(294, 0, .5, .26); },
  light(i) { this.drop([262, 294, 330, 392, 440, 494, 523, 587][Math.min(i, 7)], 0, .6, .36); },
  wrong() { this.drop(330, 0, .5, .3); this.drop(262, .17, .5, .4); },
  win() { [392, 440, 523, 587, 659].forEach((f, i) => this.drop(f, i * .13, .55, .42)); }
};
