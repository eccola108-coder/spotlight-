// The row of word numbers is compared with every right order. bad: the place of the first word that fits none of them (-1: all right so far).
export function judge(it, row) {
  let n = 0; while (n < row.length && it.orders.some(o => row.slice(0, n + 1).every((w, i) => o[i] === w))) n++;
  return { good: n, bad: n < row.length ? n : -1, ok: n === it.w.length };
}
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const order = (it, row) => row && judge(it, row).ok ? row : it.orders[0];
// the sentence as text with the words of the tense marked
export const sentence = (it, row) => order(it, row).map((id, i) => { const t = i ? it.w[id] : cap(it.w[id]); return it.h.includes(id) ? `<b class="h">${t}</b>` : t; }).join(' ').replace(/<\/b> <b class="h">/g, ' ') + it.mark;
