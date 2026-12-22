// Small helpers for scripted scenes that can be interrupted at any moment (Next, Back, Again).

export class Cancelled extends Error { constructor() { super('cancelled'); this.name = 'Cancelled'; } }

/** One run of one slide. When the slide is left, every pending wait of its run is rejected with Cancelled. */
export class Run {
  dead = false;
  #waits = new Set();
  #offs = [];

  cancel() {
    this.dead = true;
    for (const w of this.#waits) { clearTimeout(w.id); w.reject(new Cancelled()); }
    this.#waits.clear();
    for (const off of this.#offs.splice(0)) off();
  }

  /** Wait for some seconds. */
  sleep(seconds) {
    return this.#wait(w => { w.id = setTimeout(() => this.#settle(w), seconds * 1000); });
  }

  /** Wait for a promise, but never longer than `limit` seconds (an animation that never reports back must not block a lesson). */
  on(promise, limit = 12) {
    return this.#wait(w => {
      w.id = setTimeout(() => this.#settle(w), limit * 1000);
      Promise.resolve(promise).then(v => this.#settle(w, v), e => { console.warn(e); this.#settle(w); });
    });
  }

  /** Wait until the slide calls `resolve` itself: const g = run.gate(); … g.open(value) … await g.promise */
  gate() {
    let w;
    const promise = this.#wait(x => { w = x; });
    promise.catch(() => {});                                   // a gate may be dropped without anyone waiting on it
    return { promise, open: v => this.#settle(w, v) };
  }

  /** Clean-up that runs when the slide is left. */
  onEnd(fn) { this.dead ? fn() : this.#offs.push(fn); }

  #wait(start) {
    return new Promise((resolve, reject) => {
      if (this.dead) return reject(new Cancelled());
      const w = { resolve, reject, id: 0 };
      this.#waits.add(w);
      start(w);
    });
  }
  #settle(w, v) { if (this.#waits.delete(w)) { clearTimeout(w.id); w.resolve(v); } }
}

/** Loads things once, remembers them, and lets several callers wait for the same one. */
export class Once {
  #map = new Map();
  constructor(load) { this.load = load; }
  get(key) {
    if (!this.#map.has(key)) {
      const p = Promise.resolve(this.load(key));
      p.catch(() => this.#map.delete(key));                    // a failed download may be tried again
      this.#map.set(key, p);
    }
    return this.#map.get(key);
  }
}

/** Calm random choice that does not repeat the last one (also across visits). */
export function pickNew(list, key) {
  let last = null;
  try { last = localStorage.getItem(key); } catch { /* private mode */ }
  const rest = list.length > 1 ? list.filter(x => x !== last) : list;
  const choice = rest[Math.floor(Math.random() * rest.length)];
  try { localStorage.setItem(key, choice); } catch { /* private mode */ }
  return choice;
}
