/* ============ phrases: exactly the table of the book, in the book's order ============ */
const MANY = { music: 0, food: 0, costumes: 1, activities: 1, guests: 1 };
const ASKS = {                                     // @ = the topic, # = one or many
  think: { w: ['What', 'do', 'you', 'think', 'of', '@'], end: '?', the: 1 },
  like: { w: ['What', '#', 'the', '@', 'like'], end: '?', the: 0, num: ['is', 'are'] },
  how: { w: ['How', 'do', 'you', 'like', 'the', '@'], end: '?', the: 0 },
  do: { w: ['Do', 'you', 'like', '@'], end: '?', the: 1 }
};
const SAYS = {                                     // * = the word the child picks
  pos: { w: ['#', '*'], end: '.', num: ['They’re', 'It’s'], opts: ['fantastic', 'brilliant', 'cool'] },
  notbad: { w: ['Not', 'bad', 'at', 'all'], end: '.' },
  quite: { w: ['Quite', 'good'], end: '.' },
  dont: { w: ['I', 'don’t', 'really', 'like', '#'], end: '.', num: ['it', 'them'] },
  neg: { w: ['#', '*'], end: '.', num: ['They’re', 'It’s'], opts: ['awful', 'terrible', 'horrible'] },
  nothing: { w: ['Nothing', 'special'], end: '.' }
};
const NUMS = { is: 0, are: 1, 'It’s': 0, 'They’re': 1, it: 0, them: 1 };
const rightNum = (spec, topic) => spec.num && spec.num.find(n => NUMS[n] === MANY[topic]);

/* D = {topic, ask, say, adj}: a finished dialogue; the number words follow from the topic */
function question(D) {
  const q = ASKS[D.ask], out = []; let a = 0, b = 0;
  for (const w of q.w) { if (w === '@') { a = out.length; if (q.the) out.push('the'); out.push(D.topic); b = out.length - 1; } else out.push(w === '#' ? rightNum(q, D.topic) : w); }
  out[out.length - 1] += q.end; const text = out.join(' '); return { text, topic: [a, b], lines: split2(text), n: out.length };
}
function answer(D) {
  const s = SAYS[D.say], num = rightNum(s, D.topic), text = s.w.map(w => w === '#' ? num : w === '*' ? D.adj : w).join(' ') + s.end;
  return { text, id: s.opts ? D.adj : D.say, words: s.opts ? [num, D.adj + '.'] : D.say === 'dont' ? ['like ' + num + '.'] : [] };
}

/* bricks as they lie in the tray */
const holeHTML = '<span class="hole">…</span>';
function brickHTML(side, id, word) {
  const s = (side === 'A' ? ASKS : SAYS)[id], out = s.w.map(w => w === '@' ? holeHTML : w === '#' ? s.num.map(n => `<em>${n}</em>`).join('<s>/</s>') : w === '*' ? (word ? [word] : s.opts).map(o => `<u data-w="${o}">${o}</u>`).join('<s>/</s>') : w);
  return out.join(' ') + `<span class="end">${s.end}</span>`;
}
const wallHTML = side => {
  const L = Object.keys(side === 'A' ? ASKS : SAYS).map((id, i) => `<button class="brick deal" data-hit data-id="${id}" style="animation-delay:${i * .07}s">${brickHTML(side, id)}</button>`);
  return `<div class="wall ${side}">` + (side === 'A' ? L.join('') : `<div class="row">${L.slice(0, 3).join('')}</div><div class="row">${L.slice(3).join('')}</div>`) + '</div>';
};
const aboutHTML = (now, done) => '<div class="about"><span>Ask about:</span>' + ORDER.map(t => `<b data-hit data-go="${t}" class="${t === now ? 'now' : done[t] ? 'done' : ''}">${t}</b>`).join('') + '<span>etc.</span></div>';
const headHTML = (side, right = '') => `<header><span class="who ${side}">${side}</span><h2>${side === 'A' ? 'Asking for opinions' : 'Responding'}</h2>${right}</header>`;
