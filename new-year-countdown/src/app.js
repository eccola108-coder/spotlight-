/* New Year countdown: ten tasks in ten places of a little town, the clock after each task, fireworks at midnight. */
import { createWorld } from './world.js';
import { Input } from './input.js';
import * as Snd from './sound.js';
import { TOYS } from './shop3d.js';
import { Fireworks } from './fireworks.js';

const $ = s => document.querySelector(s), app = $('#app'), wait = ms => new Promise(r => setTimeout(r, ms)), arg = new URLSearchParams(location.hash.slice(1)), now = () => performance.now();
const TASKS = {
  /* eight presents in any order: at = the thing inside, ipa = how the noun sounds, ru is shown only after a tap */
  1: { ask: 'Open the presents!', kind: 'open', icon: '<path d="M4.500 11.800h15v7.200a1.800 1.800 0 0 1-1.800 1.800H6.300a1.800 1.800 0 0 1-1.800-1.800zM4.200 6.900h15.600a1.300 1.300 0 0 1 1.300 1.300v2.300H2.900V8.200a1.300 1.300 0 0 1 1.300-1.300z"/><path d="M12 6.600C10.700 3.400 8.900 2.300 7.500 2.900 5.900 3.600 6.500 6.300 12 6.600zM12 6.600c1.300-3.200 3.100-4.300 4.500-3.700 1.600.7 1 3.400-4.500 3.700z"/>', rounds: [
    { at: 'star', word: 'a star', ipa: 'stɑː', ru: 'звезда' }, { at: 'lights', word: 'lights', ipa: 'laɪts', ru: 'огоньки' }, { at: 'bauble', word: 'a bauble', ipa: 'ˈbɔːbl', ru: 'ёлочный шар' }, { at: 'snowman', word: 'a snowman', ipa: 'ˈsnəʊmæn', ru: 'снеговик' },
    { at: 'stocking', word: 'a stocking', ipa: 'ˈstɒkɪŋ', ru: 'чулок для подарков' }, { at: 'flake', word: 'a snowflake', ipa: 'ˈsnəʊfleɪk', ru: 'снежинка' }, { at: 'sleigh', word: 'a sleigh', ipa: 'sleɪ', ru: 'сани' }, { at: 'fireworks', word: 'fireworks', ipa: 'ˈfaɪəwɜːks', ru: 'фейерверк' }
  ] },
  /* first all the toys are in the window; "Close your eyes!" closes the curtain, one toy goes away */
  2: { ask: 'What’s missing?', kind: 'look', shut: 'Close your eyes!', icon: '<path fill-rule="evenodd" d="M12 4.800c5.300 0 9.300 4.200 10.700 6.500a1.350 1.350 0 0 1 0 1.400C21.300 15 17.300 19.200 12 19.200S2.700 15 1.300 12.700a1.350 1.350 0 0 1 0-1.400C2.700 9 6.700 4.800 12 4.800zM12 7.600a4.400 4.400 0 1 0 0 8.800 4.400 4.400 0 0 0 0-8.800z"/><circle cx="12" cy="12" r="2.300"/>', rounds: [
    { at: 'train', ok: 'train', opts: ['ball', 'train', 'doll'] },
    { at: 'doll', ok: 'doll', opts: ['doll', 'teddy bear', 'toy soldier'] },
    { at: 'horse', ok: 'rocking horse', opts: ['aeroplane', 'train', 'rocking horse'] },
    { at: 'bear', ok: 'teddy bear', opts: ['doll', 'teddy bear', 'ball'] }
  ] },
  /* the first round is the order of the months, the others are clues; m = the window of the month, 0..11; opts of the order = how the chips lie on the card */
  3: { ask: 'What month is it?', kind: 'house', icon: '<path fill-rule="evenodd" d="M11 2.900a1.600 1.600 0 0 1 2 0l8.600 7.200a1 1 0 0 1-.65 1.770H19.800v7.630a1.700 1.700 0 0 1-1.700 1.700H5.900a1.700 1.700 0 0 1-1.700-1.700v-7.630H3.050a1 1 0 0 1-.65-1.770zM9.300 11.200v5.600h5.400v-5.600z"/>', rounds: [
    { at: 'order', kind: 'order', ask: 'Put the months in order!', opts: ['May', 'October', 'February', 'August', 'December', 'March', 'September', 'January', 'June', 'November', 'April', 'July'] },
    { at: 'jan', kind: 'clue', m: 0, clue: 'It comes after December.', ok: 'January', opts: ['March', 'January', 'November'] },
    { at: 'feb', kind: 'clue', m: 1, clue: 'It’s a very short month.', ok: 'February', opts: ['February', 'August', 'April'] },
    { at: 'may', kind: 'clue', m: 4, clue: 'It’s got only three letters.', ok: 'May', opts: ['June', 'March', 'May'] },
    { at: 'jul', kind: 'clue', m: 6, clue: 'It’s hot. It comes after June.', ok: 'July', opts: ['July', 'October', 'January'] },
    { at: 'sep', kind: 'clue', m: 8, clue: 'We go back to school.', ok: 'September', opts: ['April', 'September', 'February'] },
    { at: 'dec', kind: 'clue', m: 11, clue: 'New Year’s Eve is in this month.', ok: 'December', opts: ['May', 'November', 'December'] }
  ] },
  4: { ask: 'Where’s the cat?', kind: 'opt', icon: '<path d="M12 11.200c3.1 0 5.9 3.1 5.9 5.900 0 2.1-1.5 3.1-3.2 3.1-1.1 0-1.7-.5-2.700-.5s-1.6.5-2.700.5c-1.7 0-3.2-1-3.2-3.100 0-2.8 2.8-5.9 5.9-5.900z"/><ellipse cx="8.6" cy="6.4" rx="2" ry="2.7"/><ellipse cx="15.4" cy="6.4" rx="2" ry="2.7"/><ellipse cx="4.2" cy="11.3" rx="1.8" ry="2.4"/><ellipse cx="19.8" cy="11.3" rx="1.8" ry="2.4"/>', rounds: [
    { at: 'tree', noun: 'tree', ok: 'under', opts: ['under', 'on', 'in'] },
    { at: 'chair', noun: 'armchair', ok: 'on', opts: ['under', 'on', 'behind'] },
    { at: 'box', noun: 'box', ok: 'in', opts: ['on', 'in', 'behind'] },
    { at: 'next', noun: 'fireplace', ok: 'next to', opts: ['on', 'in', 'next to'] },
    { at: 'behind', noun: 'armchair', ok: 'behind', opts: ['on', 'behind', 'in front of'] },
    { at: 'front', noun: 'fireplace', ok: 'in front of', opts: ['in', 'behind', 'in front of'] }
  ] },
  /* key = the two words of the tense, they turn green in the finished sentence; the tile that is left over is the extra word */
  5: { ask: 'What are they doing?', kind: 'words', icon: '<g fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.500v19M3.8 7.250l16.4 9.500M20.200 7.250l-16.4 9.500"/><path d="M9.6 4.600l2.4 2.100 2.4-2.100M9.6 19.400l2.4-2.100 2.4 2.100"/></g>', rounds: [
    { at: 'ski', words: ['He', 'is', 'skiing'], tiles: ['skiing', 'are', 'He', 'is'] },
    { at: 'skate', words: ['She', 'is', 'skating'], tiles: ['is', 'She', 'skating', 'He'] },
    { at: 'snowman', words: ['They', 'are', 'making', 'a snowman'], tiles: ['making', 'is', 'a snowman', 'They', 'are'] },
    { at: 'gift', words: ['She', 'is', 'opening', 'a present'], tiles: ['a present', 'opening', 'is', 'open', 'She'] },
    { at: 'sing', words: ['They', 'are', 'singing'], tiles: ['are', 'sing', 'They', 'singing'] }
  ] },
  /* the week calendar shows how often; the four words always stand in the same order */
  6: { ask: 'How often?', kind: 'often', icon: '<path fill-rule="evenodd" d="M7 2.200a1.200 1.200 0 0 1 1.200 1.200v.9h7.600v-.9a1.200 1.200 0 0 1 2.400 0v.9h.6a2.700 2.700 0 0 1 2.700 2.700v11.800a2.700 2.700 0 0 1-2.700 2.700H5.200a2.700 2.700 0 0 1-2.700-2.700V7a2.700 2.700 0 0 1 2.700-2.700h.6v-.9A1.200 1.200 0 0 1 7 2.200zM5 10v8.300c0 .5.4.9.9.9h12.200c.5 0 .9-.4.9-.9V10z"/><rect x="6.800" y="11.700" width="4.300" height="2.800" rx=".8"/><rect x="12.900" y="11.700" width="4.300" height="2.800" rx=".8"/>', rounds: [
    { at: 'milk', ok: 'always', rest: 'drinks milk' }, { at: 'biscuits', ok: 'usually', rest: 'eats biscuits' }, { at: 'guitar', ok: 'sometimes', rest: 'plays the guitar' }, { at: 'tv', ok: 'never', rest: 'watches TV' }, { at: 'happy', be: 'is ', ok: 'always', rest: 'happy' }
  ].map(r => ({ be: '', ...r, opts: ['always', 'usually', 'sometimes', 'never'] })) }
  ,
  /* the food waits on the shelf; the right word lets it fall on the table */
  7: { ask: 'How many or how much?', kind: 'much', icon: '<path d="M12 6.300c.300-1.900 1.500-3.300 3.500-3.700.500-.100.900.300.800.800-.400 1.800-1.600 3-3.200 3.400 4.500-.200 8.100 2.900 8.100 7.300 0 4.600-3.900 7.700-9.200 7.700s-9.200-3.100-9.200-7.700c0-4.400 3.700-7.500 8.200-7.300-.400-.600-1-1.100-1.700-1.400-.700-.300-.600-1.300.200-1.400 1.200-.100 2 .800 2.500 2.300z"/>', rounds: [
    ['tangerines', 'many'], ['lemons', 'many'], ['sugar', 'much'], ['pineapples', 'many'], ['butter', 'much'], ['milk', 'much'], ['tomatoes', 'many'], ['flour', 'much']
  ].map(([at, ok]) => ({ at, ok, opts: ['many', 'much'] })) },
  /* the right ending changes Bob */
  8: { ask: 'Bob and Tim', kind: 'tail', icon: '<path d="M12 1.800a4.600 4.600 0 0 1 3.500 7.600 6 6 0 0 1 2.300 9.300c-1 1.900-3.200 3.300-5.800 3.300s-4.800-1.400-5.800-3.300a6 6 0 0 1 2.300-9.300A4.600 4.600 0 0 1 12 1.800z"/>', rounds: [
    ['tall', 'er'], ['big', 'ger'], ['happ', 'ier'], ['small', 'er'], ['funn', 'ier']
  ].map(([stem, ok]) => ({ at: stem + ok, stem, ok, opts: ['er', 'ger', 'ier'] })) },
  /* the rules of the party */
  9: { ask: 'Party rules', kind: 'rules', icon: '<path fill-rule="evenodd" d="M6.200 2h11.600A2.200 2.200 0 0 1 20 4.200v15.600a2.200 2.200 0 0 1-2.200 2.200H6.200A2.200 2.200 0 0 1 4 19.800V4.200A2.200 2.200 0 0 1 6.200 2zM8.300 6.500a1.100 1.100 0 0 0 0 2.200h7.400a1.100 1.100 0 0 0 0-2.200zm0 4.400a1.100 1.100 0 0 0 0 2.200h7.400a1.100 1.100 0 0 0 0-2.200zm0 4.400a1.100 1.100 0 0 0 0 2.200h4.400a1.100 1.100 0 0 0 0-2.200z"/>', rounds: [
    ['lights', 'mustn’t', 'touch the lights.'], ['hat', 'must', 'wear a hat.'], ['gifts', 'mustn’t', 'open the presents now.'], ['choc', 'mustn’t', 'give the cat chocolate.'], ['thanks', 'must', 'say “Thank you!”']
  ].map(([at, ok, rest]) => ({ at, ok, rest, opts: ['must', 'mustn’t'] })) },
  /* my snow globe: every word is right, and it can be changed; a, b = the words before and after it */
  10: { ask: 'My New Year', kind: 'own', icon: '<path d="M12 1.800a8.200 8.200 0 0 1 5.600 14.200H6.400A8.200 8.200 0 0 1 12 1.800z"/><path d="M5.600 17.400h12.800l1.300 3.100a1.200 1.200 0 0 1-1.100 1.700H5.400a1.200 1.200 0 0 1-1.100-1.700z"/>', rounds: [
    ['month', 'My favourite month is', '.', ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']], ['tree', 'I’ve got a', ' tree.', ['big', 'small', 'beautiful']], ['deco', 'It’s got a lot of', ' on it.', ['baubles', 'lights', 'stars']], ['food', 'We always eat', '.', ['tangerines', 'cake', 'salad']],
    ['party', 'We usually', ' at twelve&nbsp;o’clock.', ['dance', 'sing', 'watch TV']], ['funny', 'My', ' is funnier than&nbsp;Santa!', ['dad', 'mum', 'cat']], ['must', 'I must', '.', ['help Mum', 'tidy my room', 'feed the cat']]
  ].map(([at, a, b, opts]) => ({ at, a, b, opts })) }
}, LIST = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const timeOf = n => 570 + 15 * n, HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'], say = t => { const h = Math.floor(t / 60) % 12, m = t % 60; return m === 0 ? HOURS[h] + ' o’clock' : m === 15 ? 'a quarter past ' + HOURS[h] : m === 30 ? 'half past ' + HOURS[h] : 'a quarter to ' + HOURS[(h + 1) % 12]; };
/* mode: 'round' = a sentence, 'clock' = the tower after the task, 'end' = the whole place */
/* gift = the present whose thing is shown now (task 1), ru = its translation is open; step (task 2): 0 = all the toys, 1 = the curtain is closed, 2 = the question; got (task 3) = how many months are in order already */
const S = { task: LIST[0], now: 0, gift: -1, ru: false, step: 0, got: 0, mode: 'round', solved: Object.fromEntries(LIST.map(n => [n, TASKS[n].rounds.map(() => false)])), told: {}, line: [], own: {}, busy: true }; let world = null, navTill = 0, calmTill = 0, token = 0;
const TK = () => TASKS[S.task], RD = () => TK().rounds[S.now], OPEN = () => TK().kind === 'open', LOOK = () => TK().kind === 'look', HOUSE = () => TK().kind === 'house', CLUE = () => HOUSE() && RD().kind === 'clue', OFTEN = () => TK().kind === 'often', MUCH = () => TK().kind === 'much', TAIL = () => TK().kind === 'tail', RULE = () => TK().kind === 'rules', OWN = () => TK().kind === 'own', ORDER = () => HOUSE() && RD().kind === 'order', done = () => S.mode === 'clock' ? !!S.told[S.task] : S.mode === 'end' || (OPEN() ? S.solved[S.task].every(Boolean) : S.solved[S.task][S.now]), doneAt = n => Object.fromEntries(TASKS[n].rounds.map((r, i) => [r.at, S.solved[n][i]]));

// ---------- pieces of the page ----------
const COL = ['#a63a44', '#cf7b36', '#3f7d5f', '#b98d38'], wire = $('#wire path'), bulbs = []; let paws = [], pawsOf = 0;
for (let i = 0; i < 10; i++) {
  const b = document.createElement('button'); b.className = 'bulb'; b.dataset.tap = 'task'; b.dataset.n = i + 1; b.setAttribute('aria-label', 'Task ' + (i + 1)); b.style.setProperty('--c', COL[i % 4]);
  b.innerHTML = `<svg viewBox="0 0 52 62"><path class="g" d="M26 10C40 10 48 23 48 35.5C48 49 38 58 26 58S4 49 4 35.5C4 23 12 10 26 10z"/><path class="h" d="M12 31c1-7 5-11.5 9-13" style="fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round"/><rect x="19" y="1" width="14" height="12" rx="3.5" fill="#4c3a2c"/></svg><b>${i + 1}</b>`; $('#garland').append(b); bulbs.push(b);
}
function makePaws() { if (pawsOf === S.task) return; pawsOf = S.task; paws = TK().rounds.map((r, i) => { const b = document.createElement('button'); b.className = 'paw'; b.dataset.tap = 'round'; b.dataset.n = i; b.setAttribute('aria-label', 'Round ' + (i + 1)); b.innerHTML = `<svg viewBox="0 0 24 24">${TK().icon}</svg>`; return b; }); $('#paws').replaceChildren(...paws); }
const lamps = []; { const g = $('#load svg'); for (let i = 0; i < 10; i++) { const t = (i + .5) / 10, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', 10 * (1 - t) ** 2 + 640 * t * (1 - t) + 630 * t * t); c.setAttribute('cy', 26 * (1 - t) ** 2 + 300 * t * (1 - t) + 26 * t * t + 12); c.setAttribute('r', 13); c.style.setProperty('--c', ['#ffb35c', '#ff7f6b', '#ffe2a0', '#86dba8', '#ffa24a'][i % 5]); g.append(c); lamps.push(c); } }
const progress = async p => { lamps.forEach((c, i) => c.classList.toggle('on', p * 10 >= i + .98)); $('#pct').textContent = Math.round(p * 100) + '%'; $('#load').setAttribute('aria-valuenow', Math.round(p * 100)); await new Promise(r => setTimeout(r, 0)); };
const loader = on => { const l = $('#load'); clearTimeout(loader.t); if (on) { l.hidden = false; void l.offsetWidth; l.classList.remove('off'); } else { l.classList.add('off'); loader.t = setTimeout(() => { l.hidden = true; }, 800); } };

// ---------- files inside the page ----------
const A = {
  text: n => document.getElementById('a-' + n)?.textContent, has: n => !!document.getElementById('a-' + n),
  bytes(n) { const e = document.getElementById('a-' + n), s = e.textContent; e.remove(); if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
  async image(n) {
    const f = new Blob([this.bytes(n)], { type: 'image/webp' });
    try { return await createImageBitmap(f, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { const i = new Image(); i.src = URL.createObjectURL(f); await i.decode(); return i; }
  }
};

// ---------- the same tasks with flat pictures ----------
const FLATBOX = [[475, 629, 130, 157], [673, 660, 147, 138], [895, 620, 124, 166], [497, 560, 113, 134], [698, 547, 107, 153], [888, 560, 115, 136], [582, 524, 145, 103], [792, 494, 109, 133]];                                                                                    // places of the eight boxes in the flat picture, 1500 x 860 (printed by models/flats.js)
const FLATTOY = [[409, 161, 129, 154], [612, 134, 78, 175], [757, 173, 162, 140], [978, 130, 101, 180], [381, 332, 179, 163], [585, 371, 118, 129], [738, 391, 197, 106], [1012, 332, 103, 166]];                                                                          // and of the eight toys in the shop window
const FLATWIN = [[357, 67, 146, 151], [571, 67, 144, 151], [785, 67, 142, 151], [999, 67, 140, 151], [362, 281, 144, 147], [573, 281, 142, 147], [785, 281, 140, 147], [996, 281, 139, 147], [367, 491, 142, 143], [576, 491, 140, 144], [784, 491, 139, 144], [993, 491, 137, 144]];                                                                                    // the twelve windows [x, y, w, h] in flat-house.webp and flat-houseall.webp, 1500 x 860, January first
const FLATDAY = [[487, 256, 75], [575, 256, 75], [662, 256, 75], [750, 256, 75], [837, 256, 75], [925, 256, 75], [1013, 256, 75]];                                                                                    // the plates for the days [x, y of the middle, w] in flat-santa.webp
const FLATPLACE = [4, 5, 1, 0, 6, 2, 7, 3], FLATSHELF = Array.from({ length: 8 }, (_, i) => i ? [408 + 86 * i, 296, 86, 116] : [402, 296, 92, 116]), FLATTABLE = [0, 1, 2, 3].map(i => [509 + 120 * i, 540, 120, 206]);                                 // task 7: place of each food on the table, its cell on the shelf, the four columns of the table in flat-feast*.webp
/* task 10: the pieces in the globe, from the back to the front; every piece is a patch of its own */
const GL = [...[0, 1, 2].flatMap(t => ['', 0, 1, 2].map(d => 'gt' + t + d)), 'gf0', 'gf1', 'gf2', 'gk0', 'gk1', 'gk2', 'gk3', 'gw0', 'gw1', 'gw2', ...MONTHS.map((m, i) => 'gm' + i), 'gu0', 'gu1', 'gu2', 'gu3'];
function pieces() { const [m, t, d, f, p, w, u] = TASKS[10].rounds.map(r => r.opts.indexOf(S.own[r.at])); const T = t < 0 && d >= 0 ? 0 : t; return ['gt' + T, 'gt' + T + d, 'gk' + (p + 1), 'gf' + f, 'gw' + w, 'gm' + m, 'gu' + (u === 2 && w === 2 ? 3 : u)]; }
function flatWorld() {
  const box = $('#flat'), P = {}, name = (n, k) => n === 1 ? 'sq' + k : n === 2 ? 'sh' + k : n === 3 ? 'house' : n === 6 ? 'sa' + k : n === 7 ? 'feast' : n === 8 ? 'bob' + k : n === 9 ? 'pr' + k : n === 10 ? 'globe' : k, AFTER = { lights: 'porch', hat: 'prhat2', gifts: 'prhat2', choc: 'prhat2', thanks: 'prthanks2' }; box.hidden = false; box.replaceChildren(); $('#gl').style.display = 'none';
  for (const r of ['shop', 'santa', 'feast', 'feastfront', 'feastback', 'feastall', 'yard', 'porch', 'prhat2', 'prthanks2', ...LIST.flatMap(n => [...TASKS[n].rounds.map(r => name(n, r.at)), 'wide' + n, 'clock' + n]), 'square', 'snowman2', 'gift2', 'shopshut', 'houseall', ...GL]) if (!P[r] && A.has('flat-' + r)) { const d = document.createElement('div'); d.style.backgroundImage = `url(data:image/webp;base64,${A.text('flat-' + r)})`; d.style.backgroundPosition = { next: '80% 46%', behind: '34% 46%', tree: '50% 88%' }[r] || '50% 46%'; box.append(d); P[r] = d; }
  let cur = 'tree'; const on = k => { if (/^wide/.test(k) && !P[k]) k = 'porch'; cur = k; const inside = k === 'globe' ? pieces() : []; if (S.mode === 'round' && !OPEN() && !LOOK() && done() && P[k + 2]) k += 2; for (const n in P) P[n].classList.toggle('on', n === k || inside.includes(n) || n === 'shop' && /^sh/.test(k) || n === 'santa' && /^sa/.test(k) || /^feast/.test(n) && k === 'feast' || n === 'yard' && /^bob/.test(k) || n === 'porch' && /^pr/.test(k) || n === 'houseall' && k === 'house'); }, scale = () => { const r = box.getBoundingClientRect(), z = Math.max(r.width / 1500, r.height / 860); return [r.width, r.height, z]; };
  /* the pictures of Santa's room and of the kitchen are 1500 x 1000; what matters stands in the middle: [width, top, height]. It comes right under the garland */
  const roomScale = (f = TK().kind[0]) => { const r = box.getBoundingClientRect(), [W, Y, H] = { m: [752, 262, 500], t: [790, 300, 470], r: [840, 250, 560], g: [800, 205, 600] }[f] || [720, 205, 605], t = $('#garland').getBoundingClientRect().bottom + 4, z = Math.max(r.width / 1500, r.height / 1000, Math.min(r.width / W, (r.height - 34 - t) / H)); return [(r.width - 1500 * z) / 2, Math.min(0, Math.max(r.height - 1000 * z, t - Y * z - (f === 't' ? .42 * Math.max(0, H * z - (r.height - 34 - t)) : 0))), z]; };
  const room = () => { for (const n in P) if (/^(sa|fe|ya|bob|po|pr|gl|g[tkfwmu]\d)/.test(n)) { const [x, y, z] = roomScale({ f: 'm', y: 't', b: 't', p: 'r', g: 'g' }[n[0]] || 'o'); P[n].style.backgroundSize = `${1500 * z}px ${1000 * z}px`; P[n].style.backgroundPosition = `${x}px ${y}px`; } }; room();
  /* the kitchen: empty table, only the front row, only the back row, everything; each column of the table and each place on the shelf shows the picture that fits */
  const table = () => { if (!P.feastall) return; const [l, t, z] = roomScale('m'), R = { feastfront: [], feastback: [], feastall: [] }, on = TASKS[7].rounds.map((r, i) => S.solved[7][i]), at = p => on[FLATPLACE.indexOf(p)]; on.forEach((v, i) => { if (v) R.feastall.push(FLATSHELF[i]); }); for (let c = 0; c < 4; c++) { const b = at(c), f = at(c + 4); if (b || f) R[b && f ? 'feastall' : b ? 'feastback' : 'feastfront'].push(FLATTABLE[c]); }
    for (const n in R) P[n].style.clipPath = `path("M0 0${R[n].map(([x, y, a, b]) => `M${(l + x * z).toFixed(1)} ${(t + y * z).toFixed(1)}h${(a * z).toFixed(1)}v${(b * z).toFixed(1)}h${(-a * z).toFixed(1)}z`).join('')}")`; }; table();
  /* a lit window is a piece of the picture with all the windows lit, over the picture with the dark ones */
  const lit = new Set(), windows = () => { if (!P.houseall) return; const [w, h, z] = scale(); P.houseall.style.clipPath = `path("M0 0${[...lit].map(i => FLATWIN[i]).filter(Boolean).map(([x, y, a, b]) => `M${((w - 1500 * z) * .5 + x * z).toFixed(1)} ${((h - 860 * z) * .46 + y * z).toFixed(1)}h${(a * z).toFixed(1)}v${(b * z).toFixed(1)}h${(-a * z).toFixed(1)}z`).join('')}")`; }; windows();
  return {
    flat: true, has: () => true, place(k) { cur = k; }, async goto(k, t, i) { on(k === 'wide' || k === 'final' ? 'wide' + S.task : S.mode === 'round' && OWN() ? 'globe' : S.mode === 'round' && OPEN() ? 'square' : S.mode === 'round' && LOOK() ? 'shop' : S.mode === 'round' && HOUSE() ? 'house' : S.mode === 'round' && OFTEN() ? 'sa' + RD().at : S.mode === 'round' && MUCH() ? 'feast' : S.mode === 'round' && RULE() ? done() ? AFTER[RD().at] : 'pr' + RD().at : S.mode === 'round' && TAIL() ? done() ? 'bob' + RD().at : 'yard' : k); if (k !== 'wide') table(); if (i) this.resize(0, innerHeight, i); await wait(500); }, travel(k, i) { return this.goto(k, 0, i); }, cross(n, k, s, i, then) { then?.(); return this.goto(k, 0, i); }, async clock(i) { await this.goto('clock' + S.task, 0, i); }, async tick() {},
    where() { const [w, h, z] = scale(); return [w / 2, (h - 860 * z) * .46 + 466 * z, 262 * z]; }, boxes() { const [w, h, z] = scale(); return (LOOK() ? FLATTOY : FLATBOX).map(([x, y, a, b], i) => LOOK() && S.step === 2 && !done() && TOYS[i] === RD().at ? null : [(w - 1500 * z) * .5 + x * z, (h - 860 * z) * .46 + y * z, a * z, b * z]); }, show(i) { on('sq' + TASKS[1].rounds[i].at); return .25; },
    /* the picture without the toy is only a patch over the picture of the whole window */
    async hide(f) { f(); on('shopshut'); await wait(1300); P['sh' + RD().at]?.classList.add('on'); await wait(1300); f(); on('sh' + RD().at); await wait(700); }, ask() { on('sh' + RD().at); }, wake: () => true,
    light(i, v) { v ? lit.add(i) : lit.delete(i); windows(); }, all(v) { lit.clear(); if (v) MONTHS.forEach((m, i) => lit.add(i)); windows(); }, async focus(i, n) { on('house'); if (n) this.resize(0, innerHeight, n); await wait(300); },
    steps() {}, mine() {}, pick() { on('globe'); }, async happy() { if (S.mode === 'end') return; if (OWN()) on('globe'); else if (LOOK()) on('shop'); else if (MUCH()) table(); else if (TAIL()) on('bob' + RD().at); else if (RULE()) on(AFTER[RD().at]); else if (!OPEN()) on(cur.replace('2', '')); await wait(300); }, async no() { const q = [P[cur], LOOK() && P.shop, OFTEN() && P.santa, MUCH() && P.feastfront, MUCH() && P.feastback, MUCH() && P.feastall, RULE() && P.porch, cur === 'house' && P.houseall].filter(Boolean); for (const e of q) e.classList.add('no'); await wait(520); for (const e of q) e.classList.remove('no'); }, resize(w, h, i) { box.style.height = Math.round(h - i.bottom + 34) + 'px'; windows(); room(); table(); }, days() { const [l, t, z] = roomScale(); return FLATDAY.map(([x, y, a]) => [l + x * z, t + y * z, a * z]); }, gaze() {}, clearHappy() {}
  };
}

// ---------- one sentence ----------
const span = (c, t) => { const e = document.createElement('span'); if (c) e.className = c; if (t) e.textContent = t; return e; }, button = (c, tap, v, t) => { const b = document.createElement('button'); b.className = c; b.dataset.tap = tap; b.dataset.v = v; b.textContent = t ?? v; return b; };
function card() {
  const ok = done(), box = $('#say'), clock = S.mode === 'clock', words = !clock && TK().kind === 'words', open = !clock && OPEN(), look = !clock && LOOK(); app.classList.toggle('solved', ok && S.mode !== 'end'); app.classList.toggle('end', S.mode === 'end'); app.classList.toggle('clock', clock); app.classList.toggle('words', words); app.classList.toggle('open', open); app.classList.toggle('idle', open && S.gift < 0); app.classList.toggle('look', look); app.classList.toggle('order', !clock && ORDER()); app.classList.toggle('clue', !clock && CLUE()); app.classList.toggle('often', !clock && (OFTEN() || MUCH())); app.classList.toggle('much', !clock && MUCH()); app.classList.toggle('tail', !clock && TAIL()); app.classList.toggle('rules', !clock && RULE()); app.classList.toggle('own', !clock && S.mode !== 'end' && OWN()); app.classList.toggle('many', !clock && OWN() && S.now === 0); app.classList.toggle('small', !clock && ORDER() && ok); app.classList.toggle('veil', look && !ok && S.step < 2); makePaws(); gifts(); $('#ask').textContent = S.mode === 'end' ? '' : clock ? 'What time is it?' : open && S.gift < 0 ? '' : RD().ask || TK().ask;
  if (S.mode === 'end') { box.replaceChildren(span('nb', 'It’s twelve o’clock!'), ' ', span('nb', 'Happy New Year!')); $('#opts').replaceChildren(); }
  else if (clock) { const t = say(timeOf(S.task)); box.innerHTML = `It’s <button class="gap" data-tap="time" aria-label="${ok ? t : 'What time is it?'}"><span>${t}</span></button>.`; $('#opts').replaceChildren(); }
  else if (words) line(); else if (open) thing(); else if (HOUSE()) months(); else if (OWN()) mine();
  else { const r = RD(); box.innerHTML = RULE() ? `You <span class="gap"><span>${r.ok}</span></span> ${r.rest.replace(/ (\S+)$/, /gifts|thanks/.test(r.at) ? '&nbsp;$1' : ' $1')}` : TAIL() ? `Bob is <span class="nb">${r.stem}<span class="gap"><span>${r.ok}</span></span></span> <span class="nb">than Tim.</span>` : MUCH() ? `How <span class="gap"><span>${r.ok}</span></span> ${r.at} <span class="nb">do we need?</span>` : OFTEN() ? `Santa ${r.be}<span class="gap"><span>${r.ok}</span></span> <span class="nb">${r.rest}.</span>` : look ? `The <span class="gap"><span>${r.ok}</span></span> <span class="nb">is missing.</span>` : `It’s <span class="gap"><span>${r.ok}</span></span> the ${r.noun}.`; $('#opts').replaceChildren(...r.opts.map(o => { const b = button('opt', 'opt', o); if (ok && o === r.ok) b.classList.add('good'); return b; })); }
  const b = $('#shut'); b.hidden = !app.classList.contains('veil'); b.classList.toggle('on', S.step === 1); b.disabled = S.step !== 0; label(); status();
}
/* task 10: the chosen word stands in the sentence, the others stay on the card */
function mine() {
  const r = RD(), w = S.own[r.at], box = $('#say'), end = r.b.length > 1 && !/^\.| tree| on it/.test(r.b); box.innerHTML = `${r.a} <span class="nb"><span class="gap"><span>${w || ''}</span></span>${end ? '</span>' : ''}${r.b}${end ? '' : '</span>'}`;
  $('#opts').replaceChildren(...r.opts.map(o => { const b = button('opt', 'pick', o); if (o === w) b.classList.add('good'); return b; }));
}
function pick(el) {
  const r = RD(), v = el.dataset.v; if (S.busy || S.mode !== 'round' || !OWN() || now() < calmTill || S.own[r.at] === v) return; calmTill = now() + 350; const first = !S.solved[S.task][S.now]; S.own[r.at] = v; S.solved[S.task][S.now] = true; hush(); dot(null); Snd.good(); if (first) navTill = now() + 600; card(); world.pick(r.at);
}
const label = () => { const ok = done(), r = RD(); $('#say').setAttribute('aria-label', S.mode === 'end' ? 'It’s twelve o’clock! Happy New Year!' : S.mode === 'round' && OWN() ? `${r.a} ${S.own[r.at] || '…'}${r.b}`.replace('&nbsp;', ' ') : S.mode === 'clock' ? (ok ? `It’s ${say(timeOf(S.task))}.` : 'It’s …') : OPEN() ? (S.gift < 0 ? TK().ask : TK().rounds[S.gift].word) : TK().kind === 'words' ? (ok ? r.words.join(' ') + '.' : 'Make a sentence.') : ORDER() ? r.ask : CLUE() ? r.clue + (ok ? ` It’s ${r.ok}.` : '') : RULE() ? `You ${ok ? r.ok : '…'} ${r.rest}` : TAIL() ? `Bob is ${ok ? r.at : r.stem + '…'} than Tim.` : MUCH() ? `How ${ok ? r.ok : '…'} ${r.at} do we need?` : OFTEN() ? `Santa ${r.be}${ok ? r.ok : '…'} ${r.rest}.` : LOOK() ? (ok ? `The ${r.ok} is missing.` : 'The … is missing.') : ok ? `It’s ${r.ok} the ${r.noun}.` : `It’s … the ${r.noun}.`); };
/* task 1: the word of the thing in the air, how it sounds, and its translation behind a button */
function thing() {
  const r = TK().rounds[S.gift], box = $('#say'); if (!r) { box.replaceChildren(span('', TK().ask)); $('#opts').replaceChildren(); return; }
  const i = span('ipa', `/${r.ipa}/`); i.setAttribute('aria-hidden', 'true'); box.replaceChildren(span('noun', r.word), ' ', i); const b = S.ru ? span('ru', r.ru) : button('opt pill', 'ru', S.gift, 'Перевод'); if (S.ru) b.lang = 'ru'; $('#opts').replaceChildren(b);
}
/* task 3: twelve chips, a chip in order goes away and leaves its place empty; or a clue, its answer comes where the options were */
function months() {
  const r = RD(), ok = done(), box = $('#say'); if (ORDER()) { box.replaceChildren(); $('#opts').replaceChildren(...ok ? [] : r.opts.map(o => { const b = button('opt', 'month', o); if (MONTHS.indexOf(o) < S.got) gone(b); return b; })); return; }
  const q = span('q', r.clue), a = span('ans'), t = span(); q.dataset.tap = 'clue'; t.dataset.tap = 'read'; t.append('It’s ', span('m', r.ok), '.'); a.append(t); if (!ok) a.setAttribute('aria-hidden', 'true'); box.replaceChildren(q, a);
  $('#opts').replaceChildren(...r.opts.map(o => { const b = button('opt', 'opt', o); if (ok && o === r.ok) b.classList.add('good'); return b; }));
}
const gone = b => { b.classList.remove('bad'); b.classList.add('out'); b.disabled = true; };
async function month(el) {
  if (S.busy || S.mode !== 'round' || !ORDER() || done() || now() < calmTill || el.classList.contains('out')) return; const i = MONTHS.indexOf(el.dataset.v), me = token;
  if (i !== S.got) { if (el.classList.contains('bad')) return; el.classList.add('bad'); Snd.bad(); world.no(); await wait(900); el.classList.remove('bad'); return; }
  S.got = i + 1; calmTill = now() + 120; gone(el); world.light(i, true); if (S.got < MONTHS.length) { Snd.soft(); return save(); }
  right(); await wait(750); if (me !== token) return; card(); world.focus(-1, insets());                                          // the empty card gets small, the house gets its place
}
/* which windows are lit when a round begins: a clue must not be answered by the picture */
function windows() { if (!HOUSE()) return; world.all(false); if (ORDER()) { if (done()) world.all(true); else for (let i = 0; i < S.got; i++) world.light(i, true); } else if (done()) world.light(RD().m, true); }

/* the boxes themselves are the buttons: each has a clear button over it */
const giftB = TASKS[1].rounds.map((r, i) => { const b = document.createElement('button'); b.className = 'gift'; b.dataset.tap = 'gift'; b.dataset.n = i; b.setAttribute('aria-label', 'Present ' + (i + 1)); $('#gifts').append(b); return b; });
const NAME = { bear: 'Teddy bear', soldier: 'Toy soldier', plane: 'Aeroplane', doll: 'Doll', horse: 'Rocking horse', ball: 'Ball', train: 'Train', jack: 'Jack-in-the-box' };
const dayT = DAYS.map(d => { const e = document.createElement('span'); e.textContent = d; $('#days').append(e); return e; });
/* task 6: the days are written on the plates of the calendar */
function days() { const P = S.mode === 'round' && OFTEN() && !S.fly && world?.days?.(); $('#days').classList.toggle('on', !!P); if (P) P.forEach(([x, y, w], i) => { dayT[i].style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;font-size:${Math.min(30, w * .44).toFixed(1)}px`; }); }
function gifts() {
  days();
  const box = $('#gifts'), look = LOOK(), on = S.mode === 'round' && (OPEN() || look && S.step !== 1) && !S.busy && !!world; box.hidden = !on; if (!on) return; const P = world.boxes(), w = look ? 0 : innerWidth < 560 ? 46 : 60;
  P.forEach((q, i) => { const e = giftB[i]; e.hidden = !q; e.setAttribute('aria-label', look ? NAME[TOYS[i]] : 'Present ' + (i + 1)); if (!q) return; const [x, y, a, b] = q, W = Math.max(w, a), H = Math.max(w, b); e.style.cssText = `left:${x + a / 2 - W / 2}px;top:${y + b / 2 - H / 2}px;width:${W}px;height:${H}px;z-index:${look ? i : 8 - i}`; });
}
/* task 2: a toy says its name and moves a little */
function toy(el) { const n = TOYS[+el.dataset.n]; if (S.busy || S.mode !== 'round' || S.step === 1 || now() < calmTill || !world.wake(n)) return; if (!speak(n)) Snd.soft(); }
async function shut() {
  if (S.busy || S.mode !== 'round' || !LOOK() || S.step !== 0 || done() || now() < calmTill) return; const me = token; S.step = 1; dot(null); card(); speak('close'); await world.hide(() => Snd.cloth()); if (me !== token) return;
  S.step = 2; calmTill = now() + 250; card(); for (const e of [$('#say'), $('#opts')]) e.animate?.([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.3,.9,.3,1)' });
}
async function gift(el) {
  if (LOOK()) return toy(el); const i = +el.dataset.n, R = TK().rounds[i]; if (S.busy || S.mode !== 'round' || !OPEN() || now() < calmTill || i === S.gift) return; const me = token, last = S.solved[S.task].filter(x => !x).length === 1 && !S.solved[S.task][i]; calmTill = now() + 900; S.now = i; dot(null); if (S.gift < 0) Snd.soft();
  const t = world.show(i), q = S.pick = {}; S.gift = i; S.ru = false; app.classList.add('hush'); await wait(t * 1000); if (me !== token || S.pick !== q) return; Snd.good(); S.solved[S.task][i] = true; await wait(300); if (me !== token || S.pick !== q) return; app.classList.remove('hush'); card(); if (last) navTill = now() + 900; $('#say').animate?.([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,.9,.3,1)' });
}
function ru(el) { if (S.busy || S.gift < 0 || S.mode !== 'round') return; S.ru = true; thing(); Snd.soft(); }
/* task 5: S.line = numbers of the tiles that stand in the sentence (or null) */
function line() {
  const r = RD(), ok = done(), box = $('#say'); if (ok) S.line = r.words.map(w => r.tiles.indexOf(w)); if (S.line.length !== r.words.length) S.line = r.words.map(() => null);
  box.replaceChildren(...S.line.flatMap((t, i) => { const e = t === null ? span('slot') : button('word' + (ok && (i === 1 || i === 2) ? ' key' : ''), 'back', i, r.tiles[t]); if (i < r.words.length - 1) return [e, ' ']; const last = span('last'); last.append(e, span('dotp', '.')); return [last]; }));
  $('#opts').replaceChildren(...r.tiles.map((w, i) => { const b = button('opt tile', 'tile', i, w); if (S.line.includes(i)) b.classList.add('out'); return b; }));
}
/* a word on its way must not catch the next tap */
const glide = (e, from, ms = 340) => { const b = e.getBoundingClientRect(); e.style.pointerEvents = 'none'; setTimeout(() => { e.style.pointerEvents = ''; }, ms); e.animate?.([{ transform: `translate(${from.left + from.width / 2 - b.left - b.width / 2}px,${from.top + from.height / 2 - b.top - b.height / 2}px) scale(${Math.min(1, from.height / b.height)})` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.3,.9,.3,1)' }); };
/* the words that stay move a little when a neighbour comes or goes */
function redraw(moved, from) { const was = new Map([...$('#say').querySelectorAll('.word')].map(e => [e.textContent, e.getBoundingClientRect()])); line(); for (const e of $('#say').querySelectorAll('.word')) { const f = e.textContent === moved ? from : was.get(e.textContent); if (f) glide(e, f, e.textContent === moved ? 340 : 240); } }
function tile(el) {
  if (S.busy || S.mode !== 'round' || done() || now() < calmTill || el.classList.contains('out')) return; const i = +el.dataset.v, at = S.line.indexOf(null); if (at < 0) return;
  S.line[at] = i; redraw(RD().tiles[i], el.getBoundingClientRect()); Snd.soft(); if (!S.line.includes(null)) check();
}
function back(el) { if (S.busy || S.mode !== 'round' || done() || now() < calmTill) return; const i = +el.dataset.v, t = S.line[i], f = el.getBoundingClientRect(); S.line[i] = null; redraw(); const b = $('#opts').children[t]; if (b) glide(b, f); Snd.soft(); }
async function check() {
  const r = RD(), bad = S.line.map((t, i) => r.tiles[t] === r.words[i] ? -1 : i).filter(i => i >= 0), me = token; calmTill = now() + 420;
  if (!bad.length) { await wait(300); if (me !== token) return; return right(); }
  calmTill = now() + 1250; await wait(330); if (me !== token) return; const W = [...$('#say').querySelectorAll('.word')]; bad.forEach(i => W[i]?.classList.add('bad')); Snd.bad(); world.no(); await wait(850); if (me !== token) return;
  const f = bad.map(i => [S.line[i], W[i].getBoundingClientRect()]); bad.forEach(i => { S.line[i] = null; }); redraw(); for (const [t, q] of f) { const b = $('#opts').children[t]; if (b) glide(b, q); }
}
function right(el) { S.solved[S.task][S.now] = true; dot(null); el?.classList.add('good'); Snd.good(); if (TK().kind === 'words') redraw(); app.classList.add('solved'); label(); navTill = now() + 700; status(); world.happy(true); if (CLUE()) { $('#say .ans').removeAttribute('aria-hidden'); world.light(RD().m, true); world.focus(RD().m, insets()); } }
async function answer(el) {
  if (S.busy || S.mode !== 'round' || done() || LOOK() && S.step < 2 || now() < calmTill || el.classList.contains('bad')) return;
  if (el.dataset.v === RD().ok) right(el); else { el.classList.add('bad'); Snd.bad(); world.no(); await wait(900); el.classList.remove('bad'); }
}

// ---------- the voice: only when somebody asks for it ----------
/* the phrase that belongs to what is on the card now */
const CLIP = { flake: 'snowflake', snowman5: 'man' }, phrase = () => {
  const ok = done(), r = RD(); if (S.mode === 'end') return 'midnight'; if (S.mode === 'clock') return ok ? 'h' + S.task : 'time'; if (OPEN()) return S.gift < 0 ? 'open' : CLIP[TK().rounds[S.gift].at] || TK().rounds[S.gift].at;
  if (HOUSE()) return ORDER() ? 'order' : (ok ? 'a' : 'q') + S.now; if (LOOK()) return ok ? 'm-' + r.at : 'missing'; if (OFTEN()) return ok ? r.at : 'often'; if (TAIL()) return ok ? r.at : 'bobtim'; if (RULE()) return ok ? 'r-' + r.at : 'rules'; if (OWN()) return ok ? 'y' + S.now + r.opts.indexOf(S.own[r.at]) : 'mine'; if (MUCH()) return ok ? 'n-' + r.at : 'howmany'; if (TK().kind === 'words') return ok ? 'p-' + (CLIP[r.at + '5'] || r.at) : 'doing'; return ok ? 'c-' + r.at : 'where';
};
const playing = v => { const b = $('#bPlay'); b.classList.toggle('on', v); b.setAttribute('aria-label', v ? 'Пауза' : 'Прослушать'); }, hush = () => { Snd.quiet(); playing(false); };
function speak(k) { const v = !!k && Snd.say(k, () => playing(false)); playing(v); return v; }
const play = () => $('#bPlay').classList.contains('on') ? hush() : S.busy && S.mode !== 'round' ? 0 : speak(phrase());
/* a tap on the finished sentence or on the word reads it, a tap on the question reads the question */
const ask = () => { if (S.mode === 'clock') speak('time'); else if (!OPEN() || S.gift < 0) speak({ look: 'missing', opt: 'where', words: 'doing', open: 'open', often: 'often', much: 'howmany', tail: 'bobtim', rules: 'rules', own: 'mine', house: ORDER() ? 'order' : 'month' }[TK().kind]); else speak('open'); }, read = () => { if (S.busy) return; if (S.mode === 'end' || done() && S.mode !== 'round' || S.mode === 'round' && (OPEN() || CLUE() || S.solved[S.task][S.now])) speak(phrase()); }, clue = () => { if (!S.busy && CLUE()) speak('q' + S.now); };

// ---------- the way through the lesson ----------
function status() {
  const go = done(); paws.forEach((p, i) => { p.classList.toggle('done', S.solved[S.task][i]); p.classList.toggle('now', i === (OPEN() ? S.gift : S.now) && S.mode === 'round'); }); bulbs.forEach((b, i) => { b.classList.toggle('now', i + 1 === S.task); b.classList.toggle('done', !!S.solved[i + 1]?.every(Boolean)); });
  const n = $('#bNext'); n.disabled = !go || S.busy; n.classList.toggle('go', go && !S.busy); app.classList.toggle('busy', S.busy); if (S.mode !== 'clock' || S.busy) $('#clock').hidden = true; gifts(); save();
}
/* to a sentence: inside the task (the cat walks, the children wait), or to another task past the clock tower */
async function show(n, i, first) {
  const me = ++token, other = n !== S.task, from = S.mode; $('#sky').hidden = true; fx.stop(); S.busy = true; S.fly = !!first || other || from !== 'round'; S.mode = 'round'; S.task = n; S.now = i; S.line = []; S.gift = -1; S.ru = false; S.pick = null; S.step = LOOK() && S.solved[n][i] ? 2 : 0; hush(); app.classList.remove('hush'); dot(null); Input.page(n + 'r' + i); card(); world.clearHappy(); const k = RD().at;
  if (!world.has(n)) { await progress(0); loader(true); await wait(120); await world.ready(n, p => progress(p * .96)); await progress(1); loader(false); if (me !== token) return; }
  if (first) { world.place(k, doneAt(n)); windows(); await world.goto(k, 2, insets()); } else { Snd.move(); if (other || from !== 'round') await world.cross(n, k, doneAt(n), insets(), windows); else if (HOUSE()) { world.place(k, doneAt(n)); windows(); await world.focus(CLUE() && done() ? RD().m : -1, insets()); } else await world.travel(k, insets(), doneAt(n)); }
  if (me !== token) return; if (CLUE() && done() && (first || other || from !== 'round')) { await world.focus(RD().m, insets()); if (me !== token) return; } S.busy = S.fly = false; calmTill = now() + 150; if (done()) world.happy(false); status();
}
async function clock() {
  const me = ++token, t = timeOf(S.task), old = S.told[S.task]; S.busy = true; S.mode = 'clock'; S.pick = null; hush(); app.classList.remove('hush'); S.told[S.task] = false; Input.page(S.task + 'c'); card(); world.clearHappy(); world.tower?.set(old ? t : t - 15); Snd.move(); await world.clock(insets()); if (me !== token) return;
  if (!old) { await world.tower?.run(t - 15, t, 2.3, () => Snd.tick()); if (me !== token) return; } S.busy = false; calmTill = now() + 150; status(); face();
}
/* a ring around the clock: this is the thing to tap */
function face() { const c = $('#clock'), w = world.flat ? world.where() : world.tower.where(), r = w[2] * 1.1; c.style.cssText = `left:${w[0] - r}px;top:${w[1] - r}px;width:${r * 2}px;height:${r * 2}px`; c.hidden = S.mode !== 'clock' || S.busy; c.classList.toggle('told', !!S.told[S.task]); }
function time() { if (S.mode !== 'clock' || S.busy || done() || now() < calmTill) return; S.told[S.task] = true; Snd.good(); app.classList.add('solved'); label(); navTill = now() + 600; status(); face(); }
async function next() {
  if (now() < navTill || S.busy || !done()) return; navTill = now() + 600;
  if (S.mode === 'end') { fx.stop(); $('#sky').hidden = true; for (const n of LIST) S.solved[n].fill(false); S.told = {}; for (const k in S.own) delete S.own[k]; S.got = 0; return show(LIST[0], 0); }
  if (S.mode === 'round') return !OPEN() && S.now < TK().rounds.length - 1 ? show(S.task, S.now + 1) : clock();
  const n = LIST[LIST.indexOf(S.task) + 1]; if (n) { const i = S.solved[n].indexOf(false); return show(n, i < 0 ? 0 : i); }
  const me = ++token; hush(); S.busy = true; S.mode = 'end'; Input.page('end'); card(); Snd.move(); await world.goto('final', 2.6, insets()); if (me !== token) return; S.busy = false; status(); world.happy(false); sky();
}
/* the end: a touch of the sky lets off a rocket that opens where the finger was */
const fx = Fireworks($('#fx'));
function sky() { const b = $('#sky'), t = $('#garland').getBoundingClientRect().bottom, h = $('#card').offsetTop; b.hidden = S.mode !== 'end' || S.busy; b.style.top = t + 'px'; b.style.height = Math.max(60, h - t - 8) + 'px'; }
function boom(el, x, y) { if (S.mode !== 'end' || S.busy) return; const r = $('#sky').getBoundingClientRect(); if (x === undefined) { x = innerWidth * (.25 + .5 * Math.random()); y = r.top + r.height * (.2 + .3 * Math.random()); } el.classList.add('used'); Snd.jump(); fx.shoot(x, y, r.bottom, () => Snd.step()); }
const TAP = {
  boom, pick, opt: answer, month, clue, tile, back, next, time, gift, ru, shut, play, ask, read, round: el => { if (OPEN()) return gift(el); const i = +el.dataset.n, open = S.solved[S.task].indexOf(false); if (S.busy || i === S.now && S.mode === 'round' || i > (open < 0 ? 9 : open)) return; show(S.task, i); },
  task: el => { const n = +el.dataset.n; if (S.busy) return; if (!TASKS[n]) { el.classList.remove('soon'); void el.offsetWidth; el.classList.add('soon'); return Snd.soft(); } if (n === S.task && S.mode === 'round') return; const i = S.solved[n].indexOf(false); show(n, n === S.task ? S.now : i < 0 ? 0 : i); },
  pen: () => { const v = Input.pen(!Input.penOn); $('#bPen').classList.toggle('on', v); $('#bPen').setAttribute('aria-pressed', v); if (v) dot(null); }, erase: () => Input.erase(),
  sound: el => { const v = el.classList.toggle('off'); el.setAttribute('aria-pressed', v); if (v) hush(); $('#bPlay').disabled = v; Snd.mute(v); if (!v) Snd.soft(); }
};
Input.onTap = (el, x, y) => TAP[el.dataset.tap]?.(el, x, y); Input.onInk = v => { $('#bErase').hidden = !v; };

// ---------- the red light spot ----------
const spot = $('#dot'); let spotOff = 0;
function dot(x, y) {
  clearTimeout(spotOff); if (x === null) { spotOff = setTimeout(() => spot.classList.remove('on'), done() ? 0 : 450); return; }
  if (done() || Input.penOn) return spot.classList.remove('on'); spot.style.transform = `translate3d(${x}px,${y}px,0)`; spot.classList.add('on'); if (S.mode === 'round') world?.gaze(x, y); spotOff = setTimeout(() => spot.classList.remove('on'), 2500);
}
Input.onPoint = dot;

// ---------- size ----------
const insets = () => ({ top: $('#garland').getBoundingClientRect().bottom + 2, bottom: innerHeight - $('#card').offsetTop + 10, left: 0, right: 0 });
function layout() {
  const w = innerWidth, h = innerHeight, g = $('#garland').getBoundingClientRect(), k = g.height / 92, pad = w < 560 ? 4 : 26, y = t => 4 + 20 * k * (1 - (2 * t - 1) ** 2); let d = '';
  for (let i = 0; i <= 40; i++) d += (i ? 'L' : 'M') + (w * i / 40).toFixed(1) + ' ' + y(i / 40).toFixed(1); wire.setAttribute('d', d);
  bulbs.forEach((b, i) => { const x = pad + (w - 2 * pad) * (i + .5) / 10; b.style.left = x + 'px'; b.style.top = y(x / w) - 2 + 'px'; });
  Input.size(w, h); fx.size(w, h); world?.resize(w, h, insets()); sky(); requestAnimationFrame(() => requestAnimationFrame(gifts)); if (S.mode === 'clock' && world) requestAnimationFrame(() => requestAnimationFrame(() => S.busy || face()));
}
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 250));

const hot = window.claude?.hot; function save() { try { hot?.snapshot?.(() => ({ task: S.task, now: S.now, solved: S.solved, told: S.told, got: S.got, own: S.own })); } catch (e) {} }
async function start(data) {
  if (LIST.some(n => data?.solved?.[n]?.length === TASKS[n].rounds.length)) { for (const n of LIST) if (data.solved[n]?.length === TASKS[n].rounds.length) S.solved[n] = data.solved[n].map(Boolean); S.told = data.told || {}; S.got = Math.max(0, Math.min(11, data.got | 0)); TASKS[10].rounds.forEach((r, i) => { const w = data.own?.[r.at]; if (r.opts.includes(w)) S.own[r.at] = w; else S.solved[10][i] = false; }); if (TASKS[data.task]) { S.task = +data.task; S.now = Math.max(0, Math.min(TK().rounds.length - 1, data.now | 0)); } }
  if (TASKS[arg.get('t')]) { S.task = +arg.get('t'); S.now = 0; } if (arg.has('r')) S.now = +arg.get('r');
  await document.fonts?.load?.('700 40px Playpen').catch(() => {}); card(); layout(); if (A.has('bells')) Snd.load(A.bytes('bells')); if (A.has('voice')) Snd.voice(A.bytes('voice'));
  try { if (arg.has('flat')) throw Error('flat'); world = await createWorld($('#gl'), A, progress, S.task); if (arg.has('q')) world.fix(+arg.get('q')); }
  catch (e) { console.warn('3D is not available:', e.message); world = flatWorld(); }
  world.mine(S.own); world.steps(v => v === 9 ? Snd.jump() : Snd.step()); layout(); window.lesson = { S, world, TASKS, Snd, phrase, card };
  if (!world.flat) {
    await progress(.8); await world.prepare(S.task); world.place(RD().at, doneAt(S.task)); await world.goto('wide', 0); world.frame(0); await progress(1); let last = 0; for (const n of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(n, () => { world.touched = performance.now(); }, { capture: true, passive: true });
    const loop = t => { if (stop) return; if (last && t - last < 11) return requestAnimationFrame(loop); const dt = Math.max(0, (t - last) / 1000); if (last) world.frame(Math.min(dt, .05), dt); last = t; if (!stop) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    const flat = () => { if (stop) return; stop = true; world = lesson.world = flatWorld(); layout(); ++token; S.busy = false; world.mine(S.own); if (S.mode === 'end') world.goto('final', 0, insets()); else if (S.mode === 'clock') { card(); world.clock(insets()).then(() => { S.busy = false; status(); face(); }); } else { const g = S.gift, t = S.ru, asked = LOOK() && S.step === 2 && !done(); show(S.task, S.now, true).then(() => { if (asked && S.mode === 'round' && !S.busy && LOOK()) { S.step = 2; world.ask(); card(); return; } if (g < 0 || !OPEN() || S.gift >= 0 || S.mode !== 'round' || S.busy) return; world.show(g); S.gift = g; S.ru = t; S.solved[S.task][g] = true; card(); }); } status(); }; world.lost(e => { e.preventDefault(); flat(); }); world.slow(flat);
  } else await progress(1);
  loader(false); await show(S.task, S.now, true); if (!world.flat && !arg.has('one')) { await wait(1200); for (const n of [...LIST].sort((a, b) => (a - S.task + 20) % 20 - (b - S.task + 20) % 20)) if (!world.has(n) && !stop) await world.later(n).catch(e => console.warn(e.message)); }
}
let stop = false;
hot?.ready ? hot.ready(start) : start(hot?.data);
