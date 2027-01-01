// Right order and right mark. A sentence is a row of word numbers; 'not' is the extra word of the negative.
export function target(it, neg) { const o = it.w.map((_, i) => i); if (neg) { o.splice(it.aux + 1, 0, 'not'); return o; } return [it.aux, ...o.filter(i => i !== it.aux)]; }
// what has to be marked red: everything outside the longest row that is already right, and the mark ('mark') if it is the wrong one
export function judge(it, neg, a, mark) {
  const t = target(it, neg), n = a.length, m = t.length, L = [...Array(n + 1)].map(() => Array(m + 1).fill(0)), bad = new Set(neg && !a.includes('not') ? ['not'] : []);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === t[j] ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0; const keep = new Set(); while (i < n && j < m) { if (a[i] === t[j]) { keep.add(a[i]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  a.forEach(id => { if (!keep.has(id)) bad.add(id); });
  // when two words have changed places, the helper verb (or not) is the one that stands wrong
  for (const id of ['not', it.aux]) if (a.includes(id) && bad.size === 1 && a.filter(k => k !== id).join() === t.filter(k => k !== id).join()) { bad.clear(); bad.add(id); break; }
  if (mark !== (neg ? 0 : 1)) bad.add('mark');
  return bad;
}
