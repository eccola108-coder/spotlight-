/* The words of the lesson. The exercise: Students' book 1, page 77, ex. 3. */
export const LULU_EN = 'My New Year’s resolution is to help my mummy with Betsy.', LULU_RU = 'Моё новогоднее обещание — помогать маме с Бетси.';
/* c = colour of the slide, l = how the line is broken on the card */
export const IDEAS = [
  { id: 'tidy', v: 'tidy', en: 'tidy my room', ru: 'убирать свою комнату', c: 'blue', l: ['tidy my room.'] },
  { id: 'read', v: 'read', en: 'read more books', ru: 'читать больше книг', c: 'plum', l: ['read more books.'] },
  { id: 'fruit', v: 'eat', en: 'eat more fruit', ru: 'есть больше фруктов', c: 'pine', l: ['eat more fruit.'] },
  { id: 'swim', v: 'learn', en: 'learn to swim', ru: 'научиться плавать', c: 'blue', l: ['learn to swim.'] },
  { id: 'walk', v: 'walk', en: 'walk my dog every day', ru: 'гулять с собакой каждый день', c: 'clay', l: ['walk my dog', 'every day.'] },
  { id: 'brush', v: 'brush', tag: 'brush my teeth', en: 'brush my teeth every day', ru: 'чистить зубы каждый день', c: 'pine', l: ['brush my teeth', 'every day.'] },
  { id: 'bed', v: 'go', en: 'go to bed early', ru: 'рано ложиться спать', c: 'plum', l: ['go to bed early.'] },
  { id: 'kind', v: 'be', en: 'be kind to my brother', ru: 'быть добрее к брату', c: 'rose', l: ['be kind to', 'my brother.'] }
];
export const I = Object.fromEntries(IDEAS.map(q => [q.id, q]));
/* I. Lulu's sentence from snowballs */
export const BUILD = { a: ['My', 'New Year’s', 'resolution', 'is to', 'help', 'my mummy', 'with Betsy'], mix: ['with Betsy', 'resolution', 'My', 'help', 'is to', 'New Year’s', 'my mummy'] };
/* II. the frozen globe: which world, three answers (in the order of the list) */
export const GUESS = [['swim', ['read', 'swim', 'bed']], ['tidy', ['tidy', 'walk', 'kind']], ['fruit', ['read', 'fruit', 'brush']], ['walk', ['swim', 'walk', 'bed']], ['kind', ['tidy', 'fruit', 'kind']], ['bed', ['walk', 'brush', 'bed']]];
/* III. the missing word */
export const VERBS = [['read', ['tidy', 'read', 'eat', 'go']], ['fruit', ['read', 'eat', 'brush', 'be']], ['bed', ['learn', 'walk', 'go', 'be']], ['tidy', ['tidy', 'eat', 'walk', 'brush']], ['walk', ['read', 'learn', 'walk', 'go']], ['swim', ['eat', 'learn', 'brush', 'go']], ['kind', ['tidy', 'read', 'walk', 'be']], ['brush', ['learn', 'walk', 'brush', 'be']]];
export const CRAYONS = [['#c4504a', 'red'], ['#df8d48', 'orange'], ['#ebc052', 'yellow'], ['#5e9a58', 'green'], ['#8fc0dc', 'light blue'], ['#4572b0', 'blue'], ['#8562a6', 'purple'], ['#dc8aa2', 'pink'], ['#8a5b3e', 'brown'], ['#f0c8a2', 'skin'], ['#9a98a6', 'grey'], ['#3d3552', 'black']];
/* Santa's recordings (voice/): when every word of a sentence begins, in seconds */
export const AT = {
  tidy_s: [0.0, 0.26, 0.56, 1.16, 3.05, 3.28, 3.66, 4.16, 4.54],
  read_s: [0.0, 0.34, 0.64, 1.24, 2.84, 3.06, 3.42, 3.72, 4.14],
  fruit_s: [0.0, 0.3, 0.6, 1.2, 2.98, 3.2, 3.48, 3.84, 4.24],
  swim_s: [0.0, 0.32, 0.6, 1.28, 3.22, 3.4, 3.7, 4.02, 4.34],
  walk_s: [0.0, 0.28, 0.66, 1.26, 2.95, 3.12, 3.4, 3.78, 4.18, 4.8, 5.54],
  brush_s: [0.0, 0.26, 0.58, 1.2, 3.15, 3.3, 3.58, 3.88, 4.3, 4.88, 5.42],
  bed_s: [0.0, 0.28, 0.52, 1.12, 3.21, 3.36, 3.58, 3.76, 3.9, 4.22],
  kind_s: [0.0, 0.3, 0.62, 1.24, 3.07, 3.28, 3.52, 3.76, 4.3, 4.8, 5.04],
  lulu: [0.0, 0.28, 0.6, 1.22, 2.97, 3.14, 3.42, 3.68, 4.02, 4.9, 5.4],
  promise_s: [0.0, 0.3, 0.44, 0.98, 1.4, 1.58, 1.86],
  q: [0.0, 0.38, 0.5, 0.8, 1.32],
  own: [0.0, 0.26, 0.56, 1.22, 3.15, 3.34]
};
/* which recording belongs to a snowball */
export const BALL = { 'My': 'b_my', 'New Year’s': 'b_ny', 'resolution': 'b_res', 'is to': 'b_isto', 'help': 'b_help', 'my mummy': 'b_mummy', 'with Betsy': 'b_betsy' };
