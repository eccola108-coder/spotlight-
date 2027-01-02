// What is right and what is wrong. st: { fixed: [for every mistake], cut: [words that are gone] }
export const fresh = it => ({ fixed: it.fix.map(() => false), cut: [] });
export const done = st => st.fixed.every(Boolean);
const of = (it, k) => it.fix.findIndex(f => f.at.includes(k));
export const settled = (it, st, k) => { const n = of(it, k); return n >= 0 && st.fixed[n]; };
// the pupil points at word k: { n } a mistake, { free } a word that may go, null nothing wrong here
export const find = (it, st, k) => { const n = of(it, k); return n >= 0 ? (st.fixed[n] ? null : { n }) : it.free?.includes(k) ? { free: true } : null; };
export const built = (f, i) => f.opts[i] + (f.tail || '') + (f.mark || '');
// the word as it stands now; null: it has gone
export const word = (it, st, k) => { if (st.cut.includes(k)) return null; const n = of(it, k), f = it.fix[n]; return !f || !st.fixed[n] ? it.w[k] : f.opts ? built(f, f.to) : k === f.out ? null : it.w[k]; };
// the sentence as text with the corrected words marked; a word that may go stands in brackets when the sentence is finished
export const sentence = (it, st) => it.w.map((_, k) => { const t = word(it, st, k); if (!t) return ''; if (settled(it, st, k)) { const m = t.match(/^(.*?)([.,?]?)$/); return `<b class="h">${m[1]}</b>${m[2]}`; } return done(st) && it.free?.includes(k) ? `(${t})` : t; }).filter(Boolean).join(' ');
export const key = it => ({ fixed: it.fix.map(() => true), cut: [] });
