// Quality ladder driven by measured frame times. Pure logic, no three.js (tested in node).
//   sample(ms)      interval between two frames that were both drawn
//   baseline(ms)    interval of the display itself (30 Hz in iPad low-power mode), so that it is not mistaken for load
export const LEVELS = [
  { name: 'full', dof: 2, ao: true, shadow: 1 },
  { name: 'light blur', dof: 1, ao: true, shadow: 1 },
  { name: 'no blur', dof: 0, ao: true, shadow: 1 },
  { name: 'no AO', dof: 0, ao: false, shadow: 1 },
  { name: 'small shadows', dof: 0, ao: false, shadow: .5 },
];
const WINDOW = 24;

export function createQuality(apply) {
  let level = 0, cap = 1000 / 60, buf = [], skip = 4, good = 0, sinceUp = Infinity, upWait = 6000, auto = true;
  const go = l => { level = l; buf = []; skip = 6; good = 0; apply(LEVELS[l], l); };
  return {
    get level() { return level; }, get auto() { return auto; },
    set(l) { auto = false; go(Math.max(0, Math.min(LEVELS.length - 1, l))); },
    setAuto(on) { auto = on; buf = []; },
    baseline(ms) { cap = Math.min(40, Math.max(1000 / 60, ms)); },
    rest() { buf = []; skip = 3; },                       // animation paused: the next intervals mean nothing
    sample(ms) {
      if (!auto || ms > 400) return;
      if (skip-- > 0) return;
      buf.push(ms); sinceUp += ms;
      if (buf.length < WINDOW) return;
      const median = buf.sort((a, b) => a - b)[WINDOW >> 1]; buf = [];
      if (median > cap * 1.45) {
        good = 0;
        if (level === LEVELS.length - 1) {                 // nothing helped and it is a steady 30 Hz: that is the display
          if (Math.abs(median - 1000 / 30) < 2 && cap < 30) { cap = median; go(0); }
          return;
        }
        if (sinceUp < 4000) upWait = Math.min(upWait * 3, 120000);
        sinceUp = Infinity; go(level + 1);
      } else if (median < cap * 1.12 && level > 0) {
        good += median * WINDOW;
        if (good > upWait) { sinceUp = 0; go(level - 1); }
      } else good = 0;
    },
  };
}
