// The lesson, slide by slide. The 3D world lives in js/engine, the interface in js/ui, all texts in js/data/lesson.js.

import { createEngine } from './engine/engine.js';
import { loadCharacter, preloadClips } from './engine/character.js';
import { createUI } from './ui/ui.js';
import { sound } from './ui/sound.js';
import { Run, Once, Cancelled, pickNew } from './flow.js';
import {
  TITLE, BOOK, ACTIONS, ROUNDS, VERBS, SCENE, NAMES, CAPTAIN, YES, NO, question, sentence,
} from './data/lesson.js';

const ui = createUI(document.getElementById('ui'));
const query = new URLSearchParams(location.search);

let engine;                                   // the 3D world, created in boot()
let slides = [];
let at = -1;                                  // index of the slide on screen
let run = new Run();                          // everything the current slide is waiting for

const won = {};                               // which team won which round: { birthday: 'a', … }
const extra = { a: 0, b: 0 };                 // points given by the teacher in "Your turn"
const score = () => ({
  a: Object.values(won).filter(t => t === 'a').length + extra.a,
  b: Object.values(won).filter(t => t === 'b').length + extra.b,
});
const other = team => (team === 'a' ? 'b' : 'a');
const teamName = team => (team === 'a' ? 'Team A' : 'Team B');

// ------------------------------------------------------------------ loading
const people = new Once(name => loadCharacter(name, { engine }));
const sets = new Once(name => engine.loadSet(name));

/** Brings a place on screen with these people in it. Returns { lily: Character, … } */
async function place(run, { set, state = 'mime', camera = 'play', cast = [], transition = 'arch', duration = 1.6 }) {
  await run.on(sets.get(set), 90);
  const list = await run.on(Promise.all(cast.map(c => people.get(c.who))), 90);
  const json = engine.set?.name === set ? engine.set.json : (await sets.get(set)).json;
  const standing = cast.map((c, i) => ({ character: list[i], ...spot(json, c) }));
  for (const c of list) c.resetPose?.();
  if (engine.set?.name === set) {
    engine.clearCharacters();
    for (const s of standing) engine.add(s.character, s);
    engine.setState(state, duration * 0.7);
    await run.on(engine.camera.to(camera, duration), duration + 1);
  } else {
    await run.on(engine.show(set, { state, camera, transition, duration, cast: standing, from: ui.invite.rect?.() }), duration + 6);
  }
  return Object.fromEntries(cast.map((c, i) => [c.who, list[i]]));
}

/** Where somebody stands: the Leader's mark, a guest place or a spot of the writing scene (all from set.json). */
function spot(json, c) {
  if (c.pos) return { pos: c.pos, rotY: c.rotY || 0 };
  if (c.guest) return json.guests?.[c.guest - 1] || { pos: [c.guest * 1.1 - 2.4, 0, -1.2], rotY: 0 };
  if (c.spot) return json.spots?.[c.spot - 1] || { pos: [c.spot * 1.2 - 3, 0, 0], rotY: 0 };
  return { pos: [0, 0, 0], rotY: 0 };
}

const mouth = c => () => engine.project(c.anchor());

/** A character says a line: bubble, moving lips, a small gesture. */
async function say(run, c, text, { id = 'leader', who = 'leader', label = '', side = 'right', hold = 0.5, clip = null } = {}) {
  const seconds = 0.55 + text.length * 0.055;
  if (clip) c.play(clip, { loop: false, fade: 0.3 }).then(() => c.play('idle_a', { fade: 0.5 }));
  c.say(text, { seconds });
  await run.on(ui.bubble.show(id, { text, who, label, side, anchor: mouth(c) }), 4);
  await run.sleep(hold);
}

// ------------------------------------------------------------------ slides

const cover = {
  id: 'start',
  async enter(run) {
    ui.bar.set({ back: false, next: false, again: false, progress: 0 });
    const { lily } = await place(run, { set: 'hall', state: 'party', camera: 'cover', cast: [{ who: 'lily' }], transition: at < 0 ? 'none' : 'arch' });
    lily.look('camera'); lily.face('smile', { weight: 0.8 });
    ui.loading.hide();
    ui.cover.show({ kicker: 'Guessing game', title: TITLE, sub: 'Imagine it. Mime it. Guess it.', button: 'Start' });
    engine.camera.drift(1);
    engine.fx.dust?.(true);
    preloadRest();
    for (;;) {                                 // a living cover: she waves now and then
      await run.sleep(1.2);
      await run.on(lily.play('wave', { loop: false }), 6);
      lily.play('party_sway', { fade: 0.6 });
      await run.sleep(9);
    }
  },
};

const how = {
  id: 'how-to-play',
  async enter(run) {
    ui.bar.set({ back: true, next: true, again: true, progress: progress() });
    this.step = 0;
    this.gate = null;
    const c = await place(run, {
      set: 'hall', state: 'mime', camera: 'duo',
      cast: [{ who: 'lily' }, { who: 'ava', guest: 1 }, { who: 'ben', guest: 2 }],
    });
    engine.camera.drift(0);
    const { lily, ava, ben } = c;
    lily.play('idle_a'); ava.play('idle_watch'); ben.play('idle_watch', { at: 1.7 });
    ava.look(lily); ben.look(lily); lily.look('camera');

    ui.caption.show({ title: BOOK.heading, text: BOOK.steps[0], step: 1, steps: 2 });
    await this.wait(run);
    ui.caption.show({ title: BOOK.heading, text: BOOK.steps[1], step: 2, steps: 2 });
    ava.play('wave', { loop: false }).then(() => ava.play('idle_watch'));
    await this.wait(run);
    ui.caption.hide();

    lily.look('camera');
    await say(run, lily, 'I’m at a party.', { label: 'Leader', clip: 'present_right' });
    await this.wait(run);

    lily.action('sing', { props: false });
    await run.sleep(1.4);
    lily.look(null); ava.look('camera');
    await say(run, ava, question('dance'), { id: 'a', who: 'a', label: 'Team A', side: 'right' });
    await this.wait(run);
    lily.look(ava); lily.play('shake_no', { loop: false }).then(() => !run.dead && lily.action('sing', { props: false }));
    sound.wrong();
    await say(run, lily, NO, { label: 'Leader' });
    await this.wait(run);

    ui.bubble.hideAll();
    await say(run, ben, question('sing'), { id: 'b', who: 'b', label: 'Team B', side: 'left' });
    await this.wait(run);
    lily.look(ben); lily.play('nod_yes', { loop: false });
    sound.right();
    await say(run, lily, YES, { label: 'Leader', hold: 0.7 });
    sound.reveal();
    engine.setState('party', 1.3);
    lily.look(null);
    lily.action('sing', { props: true });
    ava.play('clap'); ben.play('cheer');
    engine.fx.confetti({ pos: [0, 2.2, 0.2], count: 28, power: 0.8 });
    ui.bar.set({ back: true, next: 'pulse', again: true, progress: progress() });
  },
  wait(run) { this.gate = run.gate(); return this.gate.promise; },
  next() { if (!this.gate) return false; const g = this.gate; this.gate = null; g.open(); return true; },
};

const ask = {
  id: 'ask-a-question',
  async enter(run) {
    ui.bar.set({ back: true, next: true, again: true, progress: progress() });
    const { max } = await place(run, { set: 'hall', state: 'party', camera: 'verbs', cast: [{ who: 'max' }] });
    engine.camera.drift(0);
    max.look('camera'); max.play('idle_a'); max.face('smile', { weight: 0.6 });
    ui.verbs.show(VERBS.map(id => ({ id, ...ACTIONS[id] })));
    const seen = new Set();
    for (;;) {
      const id = await this.picked(run);
      seen.add(id);
      sound.tap();
      ui.bubble.hideAll();
      max.look(null);
      max.action(id, { props: true });
      await run.on(ui.verbs.build(id), 5);     // Are you + tak + ing + photos ?
      await run.sleep(1.1);
      max.look('camera');
      ui.verbs.answer('yes');
      max.overlay('nod_yes', { mask: 'head' });
      await say(run, max, 'Yes, I am.', { label: 'Max', hold: 0.2 });
      sound.right();
      max.look(null);
      if (seen.size >= 3) ui.bar.set({ back: true, next: 'pulse', again: true, progress: progress() });
    }
  },
  picked(run) { this.gate = run.gate(); return this.gate.promise; },
  verb(id) { const g = this.gate; this.gate = null; g?.open(id); },
};

/** One guessing round at one event. */
function guessing(r, n) {
  return {
    id: r.set,
    async enter(run) {
      let team = n % 2 ? 'b' : 'a';
      delete won[r.set];                       // playing it again gives the point back first
      this.gate = null;
      ui.bar.set({ back: true, next: true, again: true, progress: progress() });
      ui.invite.show({ event: r.event, line: r.line, step: n + 1, steps: ROUNDS.length });
      sound.whoosh();
      await Promise.all([run.sleep(2.1), run.on(sets.get(r.set), 90), run.on(Promise.all([r.leader, ...r.guests].map(w => people.get(w))), 90)]);

      const cast = await place(run, { set: r.set, cast: [{ who: r.leader }] });
      ui.invite.hide();
      const leader = cast[r.leader];
      engine.camera.drift(0);
      leader.look('camera'); leader.play('idle_a');
      await run.sleep(0.4);
      await say(run, leader, r.line, { label: NAMES[r.leader], clip: 'present_right', hold: 1.2 });

      const secret = query.get('secret') || pickNew(r.options, 'ayd.' + r.set);
      ui.score.show({ ...score(), turn: team });
      ui.bubble.hideAll();
      leader.look(null);
      leader.action(secret, { props: false });
      await run.sleep(1.6);
      ui.cards.show(r.options.map(id => ({ id, text: question(id) })), { turn: team });
      if (ROUNDS[n + 1]) sets.get(ROUNDS[n + 1].set).catch(() => {});

      for (;;) {
        const id = await this.picked(run);
        ui.cards.lock(true);
        sound.tap();
        await run.on(ui.bubble.show('ask', { text: question(id), who: team, label: teamName(team) }), 4);
        leader.look('camera');
        await run.sleep(0.45);
        if (id === secret) { this.reveal(run, { leader, team, secret }); return; }

        sound.wrong();
        ui.cards.mark(id, 'wrong');
        leader.play('shake_no', { loop: false, fade: 0.25 });
        await say(run, leader, NO, { label: NAMES[r.leader], hold: 1.1 });
        ui.bubble.hideAll();
        team = other(team);
        ui.score.set({ ...score(), turn: team });
        leader.look(null);
        leader.action(secret, { props: false });
        ui.cards.turn?.(team);
        ui.cards.lock(false);
      }
    },
    async reveal(run, { leader, team, secret }) {
      try {
        sound.right();
        ui.cards.mark(secret, 'right');
        leader.play('nod_yes', { loop: false, fade: 0.25 });
        await say(run, leader, YES, { label: NAMES[r.leader], hold: 0.5 });
        won[r.set] = team;
        ui.score.set({ ...score(), turn: null });

        sound.reveal();
        engine.setState('party', 1.4);         // the lights go on …
        leader.look(null);
        leader.action(secret, { props: true });  // … and now we see what the Leader was holding
        const guests = await run.on(Promise.all(r.guests.map(w => people.get(w))));
        guests.forEach((g, i) => {
          const s = spot(engine.set.json, { guest: i + 1 });
          g.resetPose?.();
          engine.add(g, s);
          g.look(leader); g.face('smile', { weight: 0.9 });
          g.play(['clap', 'cheer', 'clap'][i], { at: i * 0.6, speed: 0.95 + i * 0.05 });
        });
        engine.camera.to('reveal', 1.8);
        ui.cards.hide();
        await run.sleep(0.5);
        engine.fx.confetti({ pos: [0, 2.4, 0.2], count: 45, power: 1 });
        ui.bubble.hideAll();
        ui.caption.show({ text: sentence(NAMES[r.leader], secret) });
        ui.bar.set({ back: true, next: 'pulse', again: true, progress: progress() });
        await run.sleep(5);
        guests[0].play('party_sway', { fade: 0.8 }); guests[1].play('idle_b', { fade: 0.8 }); guests[2].play('clap', { fade: 0.8 });
        engine.camera.drift(0.6);
      } catch (e) { if (!(e instanceof Cancelled)) throw e; }
    },
    picked(run) { this.gate = run.gate(); return this.gate.promise; },
    pick(id) { const g = this.gate; this.gate = null; g?.open(id); },
  };
}

/** Now a student is the Leader: choose an event, look at the secret card, mime it for the class. */
const yourTurn = {
  id: 'your-turn',
  async enter(run) {
    ui.bar.set({ back: true, next: true, again: true, progress: progress() });
    this.secret = null;
    this.guests = await place(run, {
      set: 'hall', state: 'mime', camera: 'duo', cast: [{ who: 'ava', guest: 1 }, { who: 'ben', guest: 2 }],
    });
    engine.camera.drift(0);
    for (const g of Object.values(this.guests)) { g.look('camera'); g.play('idle_watch', { at: Math.random() * 3 }); }
    ui.score.show({ ...score(), turn: null });
    ui.leader.show({ events: ROUNDS.map(r => ({ id: r.set, title: r.event })) });
  },
  async event(id) {                            // the student chooses where they are
    const r = ROUNDS.find(x => x.set === id);
    sound.tap();
    this.secret = pickNew(r.options, 'ayd.turn.' + id);
    try {
      ui.leader.secret({ line: r.line, text: sentence('', this.secret).trim().replace(/^is /, '').replace(/\.$/, '') });
      engine.setState('mime', 0.8);
      await run.sleep(0.2);
      ui.leader.timer(60);
    } catch (e) { if (!(e instanceof Cancelled)) throw e; }
  },
  point(team, by) {
    extra[team] = Math.max(0, extra[team] + by);
    ui.score.set({ ...score(), turn: null });
    if (by < 0) return;
    sound.right();
    engine.setState('party', 0.9);
    const c = this.guests?.[CAPTAIN[team]];
    c?.play('jump_joy', { loop: false }).then(() => c.play('clap'));
    this.guests?.[CAPTAIN[other(team)]]?.play('clap');
    engine.fx.confetti({ pos: [0, 2.3, 0.2], count: 32, power: 0.9 });
    ui.bar.set({ back: true, next: 'pulse', again: true, progress: progress() });
  },
};

/** Writing: a description of a scene. Tap a person, the sentence appears. */
const writing = {
  id: 'writing',
  async enter(run) {
    ui.bar.set({ back: true, next: true, again: true, progress: progress() });
    this.done = new Set();
    this.cast = await place(run, {
      set: 'hall', state: 'party', camera: 'wide', cast: SCENE.people.map(p => ({ who: p.who, spot: p.spot })),
    });
    engine.camera.drift(0);
    SCENE.people.forEach((p, i) => { this.cast[p.who].look(null); this.cast[p.who].action(p.action, { props: true, at: i * 1.3 }); });
    ui.writing.show({
      title: 'Writing', task: 'Describe the scene.', first: SCENE.first,
      people: SCENE.people.map(p => ({ id: p.who, name: NAMES[p.who], anchor: mouth(this.cast[p.who]) })),
    });
  },
  async person(who) {
    const p = SCENE.people.find(x => x.who === who);
    if (!p || this.done.has(who)) return;
    this.done.add(who);
    sound.tap();
    engine.fx.sparkle(this.cast[who].anchor().clone?.() || [0, 1.5, 0], { size: 0.5, count: 14 });
    ui.writing.sentence(sentence(NAMES[who], p.action), who);
    if (this.done.size < SCENE.people.length) return;
    try {
      await run.sleep(1.4);
      ui.writing.sentence(SCENE.last, 'all');
      sound.right();
      engine.fx.confetti({ pos: [0, 2.4, 0], count: 30, power: 0.8 });
      ui.bar.set({ back: true, next: 'pulse', again: true, progress: progress() });
    } catch (e) { if (!(e instanceof Cancelled)) throw e; }
  },
};

const finale = {
  id: 'the-end',
  async enter(run) {
    ui.bar.set({ back: true, next: false, again: true, progress: 1 });
    const four = ['lily', 'max', 'ava', 'ben'];
    const c = await place(run, { set: 'hall', state: 'party', camera: 'finale', cast: four.map((who, i) => ({ who, dance: i + 1 })) .map(withDanceSpot) });
    four.forEach((who, i) => { c[who].look(null); c[who].face('laugh', { weight: 0.6 }); c[who].play(['dance', 'dance_b', 'dance_c', 'dance_d'][i], { fade: 0.5 }); });
    engine.camera.drift(1);
    await run.sleep(0.4);
    ui.final.show(score());
    sound.reveal();
    for (let i = 0; i < 3; i++) {
      engine.fx.confetti({ pos: [(i - 1) * 1.1, 2.5, 0.2], count: 26, power: 1 });
      await run.sleep(1.6);
    }
  },
};
function withDanceSpot(c) {
  const s = engine.set?.json?.dance?.[c.dance - 1] || { pos: [[-0.55, 0, 0.35], [0.55, 0, 0.3], [-1.25, 0, -0.45], [1.25, 0, -0.5]][c.dance - 1], rotY: 0 };
  return { who: c.who, ...s };
}

slides = [cover, how, ask, ...ROUNDS.map(guessing), yourTurn, writing, finale];
const progress = () => Math.max(0, at) / (slides.length - 1);

// ------------------------------------------------------------------ moving between slides
async function go(i) {
  if (!slides[i]) return;
  run.cancel();
  run = new Run();
  const from = at;
  at = i;
  clearScreen();
  engine.resetSlide?.();
  try { history.replaceState(null, '', '#' + slides[i].id); } catch { /* sandboxed page */ }
  try { await slides[i].enter(run, from); }
  catch (e) { if (!(e instanceof Cancelled)) console.error(e); }
}

function clearScreen() {
  ui.cover.hide(); ui.caption.hide(); ui.bubble.hideAll(); ui.invite.hide(); ui.cards.hide(); ui.score.hide();
  ui.verbs.hide(); ui.leader.hide(); ui.writing.hide(); ui.final.hide(); ui.pen?.clear();
  engine.fx.clear();
}

function next() { if (slides[at].next?.() !== true) go(at + 1); }

ui.on('start', () => { sound.tap(); go(1); });
ui.on('next', () => { sound.tap(); next(); });
ui.on('back', () => { sound.tap(); go(at - 1); });
ui.on('again', () => {
  sound.tap();
  if (slides[at] === finale) { for (const k in won) delete won[k]; extra.a = extra.b = 0; go(1); } else go(at);
});
ui.on('pick', id => slides[at].pick?.(id));
ui.on('verb', id => slides[at].verb?.(id));
ui.on('event', id => slides[at].event?.(id));
ui.on('point', (team, by) => slides[at].point?.(team, by));
ui.on('person', id => slides[at].person?.(id));
addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); at === 0 ? go(1) : next(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); if (at > 0) go(at - 1); }
});

// ------------------------------------------------------------------ start
async function boot() {
  const part = { engine: 0, set: 0, lily: 0, clips: 0 }, weight = { engine: 0.1, set: 0.5, lily: 0.25, clips: 0.15 };
  const show = () => ui.loading.show(Object.keys(part).reduce((s, k) => s + part[k] * weight[k], 0));
  const track = (key, p) => p.then(v => { part[key] = 1; show(); return v; });
  show();
  engine = await track('engine', createEngine({ canvas: document.getElementById('world'), quality: query.get('quality') || 'auto' }));
  engine.onFrame((dt, t) => ui.update?.(dt, t));
  const wanted = Math.max(0, slides.findIndex(s => s.id === location.hash.slice(1)));
  await Promise.all([
    track('set', engine.loadSet('hall', p => { part.set = p; show(); })),
    track('lily', people.get('lily')),
    track('clips', preloadClips()),
  ]);
  await go(wanted);
}

/** While the cover is on screen, quietly fetch what the next slides need. */
let rest = null;
function preloadRest() {
  rest ||= (async () => {
    for (const w of ['ava', 'ben', 'max']) await people.get(w).catch(e => console.warn(e));
    await sets.get(ROUNDS[0].set).catch(e => console.warn(e));
  })();
}

window.deck = { go, get at() { return at; }, slides, score, get engine() { return engine; }, ui, people };   // handy in the console and for tests
boot().catch(e => { console.error(e); ui.loading.error?.('Something did not load. Please reload the page.'); });
