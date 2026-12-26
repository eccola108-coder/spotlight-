/* node check.mjs → counts the words of every possible paragraph (all sets of three guests or more, all actions) and prints the shortest and the longest */
import { STEPS, ORDER, GUESTS, PLACES, AGES, paragraph, solution, full, count } from './src/lessons.js';
const Q = GUESTS.map(g => g[0]), all = {}; let lo = 999, hi = 0, n = 0, bad = 0;
for (let m = 1; m < 64; m++) { const guests = new Set(Q.filter((_, i) => m >> i & 1)), G = ORDER.slice(1).filter(g => !Q.includes(g) || guests.has(g)); if (guests.size < 3) continue;
  const go = (i, acts) => { if (i === G.length) { for (const [place] of PLACES) { const S = { age: AGES[n % 4], place, acts, guests }, P = paragraph(S, g => g === 'party' || G.includes(g)), t = full(P), c = count(t); n++; all[c] = (all[c] || 0) + 1; if (/undefined|  | \.|,,|\.\./.test(t) || !/[.!]$/.test(t)) { if (bad++ < 5) console.log('!!', t); } if (c < lo || c > hi) console.log(c, [...guests].join('+'), t); lo = Math.min(lo, c); hi = Math.max(hi, c); } return; } for (const a of STEPS[G[i]].A) go(i + 1, { ...acts, [G[i]]: a[0] }); }; go(0, {}); }
console.log(n, 'paragraphs:', lo, '–', hi, 'words', JSON.stringify(all), bad ? 'BAD ' + bad : 'ok');
