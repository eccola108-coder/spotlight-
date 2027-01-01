/* Exercise 2 exactly as in the book (Spotlight 6, workbook, p. 32, unit 5d).
   The article itself (TEXT: sentences s1-s16 with the Russian) comes from ../chinese-new-year/src/data.js, see build.mjs. */
const DO = 'Complete the factfile with information from the article in Ex. 1.';

/* the factfile in the book's order; {1} ... {7} are the gaps; s = the sentence of the article, at = the place on the scroll */
const FACTS = [
  { id: 'f1', label: 'Celebration:', t: 'Chinese New Year', s: 's3', at: 'all' },
  { id: 'f2', label: 'Date:', t: 'sometime between winter and {1}', s: 's4', at: 'p1' },
  { head: 'Preparations:' },
  { id: 'f3', dot: 1, t: 'people clean their houses', s: 's6', at: 'clean' },
  { id: 'f4', dot: 1, t: '{2} their doors with texts on red paper', s: 's6', at: 'p2' },
  { id: 'f5', dot: 1, t: 'girls and boys have their {3} cut and buy new clothes', s: 's8', at: 'p3' },
  { head: 'Activities:', t: 'In the south:' },
  { id: 'f6', dot: 1, t: 'eat sweet {4} pudding and honey', s: 's10', at: 'p4' },
  { id: 'f7', dot: 1, t: 'watch firework {5}', s: 's11', at: 'p5' },
  { id: 'f8', dot: 1, t: 'visit friends and family', s: 's12', at: 'p4' },
  { id: 'f9', dot: 1, t: 'eat delicious food', s: 's12', at: 'p4' },
  { id: 'f10', dot: 1, t: 'carry lanterns and follow a parade of big {6}, lion dancers and people playing {7}', s: 's14', at: 'parade' },
];

/* a = the word of the article, s = its sentence, proof = the words marked after a right answer,
   ru = the line in Russian with the gap (only on request), why = explanation (only on request) */
const GAPS = [
  { a: 'spring', s: 's4', proof: 'sometime between winter and spring', fx: 'petals',
    ru: 'Дата: где-то между зимой и …',
    why: 'В статье сказано: between winter and <b>spring</b>, между зимой и весной.' },
  { a: 'decorate', s: 's6', proof: 'decorate the doors with texts on red paper', fx: 'paper',
    ru: '… двери надписями на красной бумаге',
    why: 'Нужно действие: что делают с дверями? <b>decorate</b>, украшают. В статье: decorate the doors with texts on red paper.' },
  { a: 'hair', s: 's8', proof: 'get their hair cut', fx: 'sparks',
    ru: 'девочкам и мальчикам подстригают …, и они покупают новую одежду',
    why: 'have their <b>hair</b> cut и get their <b>hair</b> cut значат одно и то же: стричься у парикмахера.' },
  { a: 'rice', s: 's10', proof: 'sweet rice pudding and honey', fx: 'steam',
    ru: 'едят сладкий … пудинг и мёд',
    why: 'В статье: sweet <b>rice</b> pudding and honey, сладкий рисовый пудинг и мёд.' },
  { a: 'displays', s: 's11', proof: 'watch firework displays', fx: 'bursts',
    ru: 'смотрят … фейерверков',
    why: 'firework <b>displays</b> — это салюты, дословно «показы фейерверков».' },
  { a: 'dragons', s: 's14', proof: 'big dragons', fx: 'paper',
    ru: 'несут фонарики и идут за парадом больших …',
    why: 'В статье: a parade that includes big <b>dragons</b>, парад с большими драконами. Их несколько, поэтому в конце -s.' },
  { a: 'drums', s: 's14', proof: 'people playing drums', fx: 'beat',
    ru: 'идут за парадом танцоров-львов и людей, которые играют на …',
    why: 'play <b>drums</b> — значит «играть на барабанах». В статье: people playing drums.' },
];

/* places on the long scroll: x, y (0..1) and how much nearer */
const AT = {
  all: [.5, .5, 1], p1: [.1, .68, 2.3], p2: [.258, .66, 2.2], p3: [.405, .74, 2.7], p4: [.53, .7, 2.6], p5: [.63, .36, 1.5], p6: [.77, .62, 2.2], p7: [.925, .7, 2.5],
  clean: [.2, .74, 2.8], parade: [.84, .66, 1.75], lanterns: [.71, .78, 2.7],
};
/* what the picture shows while a sentence is read: the same places, in a high narrow window */
const LOOK = {
  s1: [.77, .55, 1.25], s2: [.5, .5, 1], s3: [.1, .6, 1.25], s4: [.12, .62, 1.45], s5: [.1, .68, 1.75],
  s6: [.235, .64, 1.5], s7: [.3, .64, 1.9], s8: [.41, .7, 1.9],
  s9: [.53, .66, 1.6], s10: [.53, .72, 2.1], s11: [.63, .42, 1.15], s12: [.53, .7, 1.75], s13: [.7, .74, 1.8], s14: [.83, .62, 1.3],
  s15: [.62, .66, 1.3], s16: [.72, .5, 1],
};
