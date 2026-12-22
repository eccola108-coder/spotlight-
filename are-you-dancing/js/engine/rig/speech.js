/* speech.js — silent talking: English spelling → sounds → mouth shapes, plus the small nods and brows that go with the words.
   No audio anywhere. British pronunciation, clear classroom speed. Sound symbols are ARPAbet-like, "1" marks the stressed vowel. */
import { smooth, sat, clamp, lerp, DEG } from './mathx.js';

export const VISEMES = ['PP', 'FF', 'TH', 'DD', 'kk', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'I', 'O', 'U'];
const VI = Object.fromEntries(VISEMES.map((v, i) => [v, i])), OPEN = ['aa', 'E', 'I', 'O', 'U', 'RR', 'nn', 'DD', 'kk', 'SS', 'TH'].map(v => VI[v]);

// sound → [length in ms, mouth shapes, extra jaw]
const S = {
  AA: [150, { aa: .82 }, .16], AE: [125, { aa: .58, E: .3 }, .13], AH: [95, { aa: .55 }, .08], AX: [58, { aa: .24, E: .14 }, .02], AO: [150, { O: .85 }, .05], OH: [105, { O: .55, aa: .3 }, .09],
  EH: [105, { E: .72 }, .06], ER: [145, { RR: .42, E: .3, O: .14 }, .02], IH: [72, { I: .6 }, .01], IY: [120, { I: .85 }, 0], UH: [85, { U: .55 }, .01], UW: [130, { U: .92 }, 0],
  P: [82, { PP: 1 }], B: [74, { PP: 1 }], M: [72, { PP: .95 }], F: [92, { FF: .95 }], V: [66, { FF: .85 }], TH: [88, { TH: .8 }], DH: [48, { TH: .55 }], T: [66, { DD: .55 }], D: [58, { DD: .55 }], N: [62, { nn: .5 }], L: [62, { nn: .55, TH: .12 }],
  K: [78, { kk: .5 }], G: [66, { kk: .5 }], NG: [72, { kk: .42 }], S: [96, { SS: .75 }], Z: [74, { SS: .68 }], SH: [102, { CH: .85 }], ZH: [80, { CH: .7 }], CH: [104, { CH: .85 }], JH: [88, { CH: .75 }], R: [60, { RR: .62, U: .15 }], W: [66, { U: .85 }], Y: [48, { I: .5 }], H: [50, { aa: .16 }],
};
const DIPH = { AI: ['AA', 'IH', 158], EI: ['EH', 'IY', 146], OI: ['AO', 'IH', 158], AU: ['AA', 'UH', 162], OU: ['ER', 'UW', 150], IA: ['IY', 'AX', 142], EA: ['EH', 'AX', 142], UA: ['UH', 'AX', 142] };

/* pronunciations of everything the lesson says; anything else goes through the letter rules below */
const WORDS = Object.fromEntries(`
i AI|i'm AI M|a AX|an AX N|the DH AX|at AE T|am AE1 M|are AA|aren't AA1 N T|you Y UW|your Y AO|you're Y AO|is IH Z|isn't IH1 Z AX N T|it IH T|it's IH T S|we W IY|we're W IA|he H IY|she SH IY|they DH EI|my M AI|me M IY|and AX N D|of AX V|to T UW|in IH N|on OH N|for F AO|with W IH DH|that DH AE T|this DH IH S
yes Y EH1 S|no N OU1|not N OH1 T|okay OU K EI1|ok OU K EI1|hello H AX L OU1|hi H AI1|hey H EI1|wow W AU1|hooray H UH R EI1|bravo B R AA1 V OU|goodbye G UH D B AI1|bye B AI1|please P L IY1 Z|thank TH AE1 NG K|thanks TH AE1 NG K S|sorry S OH1 R IY|well W EH1 L|done D AH1 N|good G UH1 D|great G R EI1 T|job JH OH1 B|super S UW1 P AX|right R AI1 T|wrong R OH1 NG|let's L EH1 T S|again AX G EH1 N|now N AU1|here H IA1|there DH EA1|what W OH1 T|who H UW1|where W EA1|when W EH1 N|do D UW|does D AH Z|don't D OU1 N T|can K AE N|can't K AA1 N T|have H AE V|has H AE Z|having H AE1 V IH NG|time T AI1 M|everyone EH1 V R IY W AH N|everybody EH1 V R IY B OH D IY|friend F R EH1 N D|friends F R EH1 N D Z|people P IY1 P AX L|class K L AA1 S|team T IY1 M|teams T IY1 M Z|leader L IY1 D AX|guess G EH1 S|guessing G EH1 S IH NG|try T R AI1|trying T R AI1 IH NG|doing D UW1 IH NG|imagine IH M AE1 JH IH N|attending AX T EH1 N D IH NG|special S P EH1 SH AX L|event IH V EH1 N T|game G EI1 M|ready R EH1 D IY|look L UH1 K|happy H AE1 P IY|fun F AH1 N|love L AH1 V
party P AA1 T IY|parties P AA1 T IY Z|birthday B ER1 TH D EI|wedding W EH1 D IH NG|concert K OH1 N S AX T|school S K UW1 L|costume K OH1 S T Y UW M|new N Y UW1|year Y IA1|year's Y IA1 Z|eve IY1 V|hall H AO1 L
dance D AA1 N S|dancing D AA1 N S IH NG|sing S IH1 NG|singing S IH1 NG IH NG|song S OH1 NG|blow B L OU1|blowing B L OU1 IH NG|out AU1 T|candle K AE1 N D AX L|candles K AE1 N D AX L Z|open OU1 P AX N|opening OU1 P AX N IH NG|present P R EH1 Z AX N T|presents P R EH1 Z AX N T S|eat IY1 T|eating IY1 T IH NG|cake K EI1 K|take T EI1 K|taking T EI1 K IH NG|photo F OU1 T OU|photos F OU1 T OU Z|throw TH R OU1|throwing TH R OU1 IH NG|petal P EH1 T AX L|petals P EH1 T AX L Z|make M EI1 K|making M EI1 K IH NG|speech S P IY1 CH|drink D R IH1 NG K|drinking D R IH1 NG K IH NG|juice JH UW1 S|play P L EI1|playing P L EI1 IH NG|guitar G IH T AA1|violin V AI AX L IH1 N|drum D R AH1 M|drums D R AH1 M Z|put P UH1 T|putting P UH1 T IH NG|mask M AA1 S K|decorate D EH1 K AX R EI T|decorating D EH1 K AX R EI T IH NG|tree T R IY1|watch W OH1 CH|watching W OH1 CH IH NG|firework F AI1 AX W ER K|fireworks F AI1 AX W ER K S
lily L IH1 L IY|max M AE1 K S|ava EI1 V AX|ben B EH1 N`.trim().split(/[|\n]/).map(l => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1)]; }));
const WEAK = new Set('a an the at are is am in on of to and we you your it it\'s i i\'m he she they my for with that this was'.split(' '));

const GROUPS = [['tch', 'CH'], ['igh', 'AI1'], ['sch', 'S K'], ['ough', 'AO1'], ['tion', 'SH AX N'], ['ture', 'CH AX'], ['sh', 'SH'], ['ch', 'CH'], ['th', 'TH'], ['ph', 'F'], ['wh', 'W'], ['ck', 'K'], ['ng', 'NG'], ['qu', 'K W'], ['kn', 'N'], ['wr', 'R'], ['ee', 'IY1'], ['ea', 'IY1'], ['oo', 'UW1'], ['ou', 'AU1'], ['ow', 'OU1'], ['oa', 'OU1'], ['oi', 'OI1'], ['oy', 'OI1'], ['ai', 'EI1'], ['ay', 'EI1'], ['au', 'AO1'], ['aw', 'AO1'], ['ew', 'Y UW1'], ['ar', 'AA1'], ['er', 'AX'], ['ir', 'ER1'], ['ur', 'ER1'], ['or', 'AO1'], ['ie', 'IY1']];
const LETTER = { a: 'AE1', b: 'B', c: 'K', d: 'D', e: 'EH1', f: 'F', g: 'G', h: 'H', i: 'IH1', j: 'JH', k: 'K', l: 'L', m: 'M', n: 'N', o: 'OH1', p: 'P', q: 'K', r: 'R', s: 'S', t: 'T', u: 'AH1', v: 'V', w: 'W', x: 'K S', y: 'Y', z: 'Z' }, LONG = { a: 'EI1', e: 'IY1', i: 'AI1', o: 'OU1', u: 'UW1', y: 'AI1' };
/** very small letter-to-sound rules for words the list above does not know */
export function spell(w) {
  if (WORDS[w]) return WORDS[w].split(' '); if (w.endsWith("'s") && WORDS[w.slice(0, -2)]) return [...WORDS[w.slice(0, -2)].split(' '), 'Z']; if (w.endsWith('ing') && w.length > 4) { const b = w.slice(0, -3), k = WORDS[b] || WORDS[b + 'e'] || WORDS[b.slice(0, -1)]; if (k) return [...k.split(' '), 'IH', 'NG']; } if (w.endsWith('s') && WORDS[w.slice(0, -1)]) return [...WORDS[w.slice(0, -1)].split(' '), 'Z'];
  const out = [], s = w.replace(/[^a-z]/g, ''); let i = 0;
  while (i < s.length) {
    const g = GROUPS.find(([k]) => s.startsWith(k, i)); if (g) { out.push(...g[1].split(' ')); i += g[0].length; continue; } const c = s[i], n = s[i + 1], m = s[i + 2];
    if (c === n) { i++; continue; } if (c === 'e' && i === s.length - 1 && out.length > 1) break; if (LONG[c] && n && !/[aeiouy]/.test(n) && m === 'e' && i + 3 >= s.length) { out.push(LONG[c]); i++; continue; }
    if (c === 'y') out.push(i ? (i === s.length - 1 ? 'IY' : 'IH1') : 'Y'); else if (c === 'c' && /[eiy]/.test(n || '')) out.push('S'); else if (c === 'g' && /[ei]/.test(n || '') && i) out.push('JH'); else if (c === 's' && i === s.length - 1 && /[bdgvmnlraeiou]/.test(s[i - 1] || '')) out.push('Z'); else out.push(...LETTER[c].split(' ')); i++;
  }
  let seen = false; return out.map(p => { if (!p.endsWith('1')) return p; if (seen) return p.slice(0, -1); seen = true; return p; });      // one main stress
}

const isVowel = p => p in DIPH || /^(AA|AE|AH|AX|AO|OH|EH|ER|IH|IY|UH|UW)$/.test(p);

/** text → timed mouth shapes and accents */
export function plan(text, seconds) {
  const raw = text.toLowerCase().replace(/[’‘`]/g, "'").match(/[a-z']+|[,.;:!?…—-]/g) || [], seg = [], words = []; let t = 0;
  raw.forEach((w, k) => {
    if (!/[a-z]/.test(w)) { if (k < raw.length - 1) { t += /[,;:-]/.test(w) ? 130 : 240; } return; }
    const ph = spell(w), strong = ph.some(p => p.endsWith('1')) && !WEAK.has(w), from = t, next = raw.slice(k + 1).find(x => /[a-z]/.test(x)), last = !next || /[.!?,]/.test(raw[k + 1] || ''); let stress = -1; const lastV = ph.reduce((a, p, i) => (isVowel(p.replace('1', '')) ? i : a), -1);
    ph.forEach((p, i) => {
      const s1 = p.endsWith('1'), b = p.replace('1', ''), slow = (s1 && strong ? 1.22 : isVowel(b) && !strong ? .82 : 1) * (last && i >= lastV ? 1.42 : 1), amp = s1 && strong ? 1.1 : isVowel(b) ? .86 : 1;
      if (DIPH[b]) { const [x, y, d] = DIPH[b], D = d * slow; seg.push({ p: x, t0: t, t1: t + D * .56, amp }, { p: y, t0: t + D * .5, t1: t + D, amp: amp * .85 }); if (s1) stress = t + D * .3; t += D; }
      else if (S[b]) { const D = S[b][0] * slow; seg.push({ p: b, t0: t, t1: t + D, amp }); if (s1) stress = t + D * .35; t += D; }
    });
    words.push({ w, t0: from, t1: t, stress: stress < 0 ? from + (t - from) * .4 : stress, strong });
  });
  const natural = t / 1000, lead = .09, want = seconds > .2 ? clamp((seconds - lead - .1) / Math.max(.1, natural), .62, 1.32) : 1, k = want / 1000; for (const s of seg) { s.t0 = lead + s.t0 * k; s.t1 = lead + s.t1 * k; } for (const w of words) { w.t0 = lead + w.t0 * k; w.t1 = lead + w.t1 * k; w.stress = lead + w.stress * k; }
  const end = lead + natural * want, question = /\?\s*$/.test(text), exclaim = /!\s*$/.test(text), strong = words.filter(w => w.strong), focus = strong[strong.length - 1] || words[words.length - 1];
  return { text, seg, words, end, dur: Math.max(end + .16, seconds || 0), question, exclaim, focus, yes: words[0]?.w === 'yes', no: words[0]?.w === 'no' };
}

const bump = (x, c, w) => { const d = (x - c) / w; return d < -3 || d > 3 ? 0 : Math.exp(-d * d); };

export class Speech {
  constructor(random) { this.random = random; this.vis = new Float32Array(VISEMES.length); this.jaw = 0; this.talk = 0; this.head = new Float64Array(3); this.brow = 0; this.browOut = 0; this.cur = null; this.t = 0; this.tilt = 0; this.turn = 0; }
  say(text, { seconds, accents = 1 } = {}) { this.stop(false); const p = plan(String(text), seconds), r = this.random; this.t = 0; this.accents = accents; this.tilt = (r() - .5) * 5 * DEG; this.turn = (r() - .5) * 5 * DEG; this.gain = .92 + r() * .12; return new Promise(done => { p.done = done; this.cur = p; }); }
  stop(v = false) { const c = this.cur; this.cur = null; c?.done(v); }
  update(dt, calm = 0) {
    const c = this.cur, V = this.vis, h = this.head; this.talk += ((c && this.t > .02 && this.t < c.end + .02 ? 1 : 0) - this.talk) * (1 - Math.exp(-dt / (c ? .05 : .09))); if (this.talk < .001) this.talk = 0;
    if (!c) { const k = Math.exp(-dt / .06); for (let i = 0; i < V.length; i++) V[i] = V[i] < .004 ? 0 : V[i] * k; this.jaw *= k; const q = Math.exp(-dt / .16); h[0] *= q; h[1] *= q; h[2] *= q; this.brow *= q; this.browOut *= q; return; }
    this.t += dt; const t = this.t; V.fill(0); let jaw = 0;
    for (const s of c.seg) {
      if (s.t0 > t + .16) break; if (s.t1 < t - .16) continue; const [, shapes, j] = S[s.p], d = s.t1 - s.t0, round = shapes.U || shapes.O, lip = shapes.PP || shapes.FF, a = lip ? .062 : round ? .1 : .055, b = lip ? .055 : .07, up = sat((t - s.t0 + a) / (a + d * .3)), dn = sat((s.t1 + b - t) / (b + d * .35)), e = smooth(up) * smooth(dn) * s.amp * this.gain;
      for (const k in shapes) { const i = VI[k], v = shapes[k] * e; if (v > V[i]) V[i] = v; } if (j && j * e > jaw) jaw = j * e;
    }
    const shut = Math.max(V[VI.PP], V[VI.FF] * .8), o = 1 - .94 * sat(shut * 1.05); let sum = 0; for (const i of OPEN) { V[i] *= o; sum += V[i]; } if (sum > 1.05) for (const i of OPEN) V[i] *= 1.05 / sum; for (let i = 0; i < V.length; i++) V[i] = V[i] < .003 ? 0 : Math.min(1, V[i]); this.jaw = jaw * o;
    // prosody: a small nod on every stressed word, the strongest on the last one; brows lift with it; questions rise and tilt
    let pitch = 0, yaw = 0, brow = 0, out = 0; const w = sat(t / .2) * sat((c.end + .35 - t) / .4); for (const x of c.words) { if (!x.strong) continue; const f = x === c.focus, A = (f ? 3.1 : 1.7) * DEG; pitch += A * (bump(t, x.stress + .03, .1) - .42 * bump(t, x.stress - .14, .1)); if (f) { brow += .3 * bump(t, x.stress - .02, .16); out += .22 * bump(t, x.stress - .02, .16); } }
    if (c.yes) { pitch += 3.6 * DEG * (bump(t, .26, .1) + .6 * bump(t, .62, .11)) - 1.5 * DEG * bump(t, .1, .09); brow += .25 * bump(t, .2, .2); out += .2 * bump(t, .2, .2); }
    if (c.no) { const q = sat(t / .14) * sat((.98 - t) / .3); yaw += 6.5 * DEG * Math.sin((t - .02) * 2 * Math.PI * 2.15) * q; brow += .16 * q; }
    if (c.question) { const q = smooth((t - c.end * .3) / (c.end * .45)) * w; brow += .34 * q; out += .3 * q; pitch -= 1.8 * DEG * q; }
    const g = this.accents * (1 - calm); h[0] = (yaw + this.turn * smooth(t / .5) * w) * g; h[1] = pitch * g * (c.exclaim ? 1.2 : 1); h[2] = this.tilt * (c.question ? 1.5 : 1) * smooth(t / .5) * w * g; this.brow = Math.min(.8, brow); this.browOut = Math.min(.7, out);
    if (t >= c.dur) this.stop(true);
  }
}
