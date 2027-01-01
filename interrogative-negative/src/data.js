// The exercise exactly as the book prints it. w: the words of the sentence; aux: which of them is the helper verb.
// A short form is two pieces of wood that stand close together: ’m shows am, ’re shows are as soon as it is taken away from its neighbour.
export const TASK = 'Put the sentences below in the interrogative and negative form.';
export const FORMS = ['interrogative form', 'negative form'];
export const SIGN = ['?', '–'];
// extra: what flies out of the theatre after the question and after the negative
// q, n: the two answers in pieces — h helper verb, e not, m question mark, '' everything else
export const ITEMS = [
  { pic: 'band', bg: ['#fbe7cf', '#f2c99c', '#dfa672'], text: 'The musicians are performing.', w: ['The', 'musicians', 'are', 'performing'], aux: 2, caps: { 0: 'the', 2: 'Are' }, fx: 'nt', extra: ['note', 'star'],
    q: [['Are', 'h'], [' the musicians performing', ''], ['?', 'm']], n: [['The musicians ', ''], ['are', 'h'], ['n’t', 'e'], [' performing.', '']],
    ru: ['Музыканты выступают.', 'Музыканты выступают?', 'Музыканты не выступают.'],
    why: ['В вопросе <b class="h">are</b> выходит вперёд, перед the musicians.', 'В отрицании <b class="e">not</b> стоит сразу после <b class="h">are</b>: are + not = <b>aren’t</b>.'] },
  { pic: 'cola', bg: ['#dff3e8', '#a9dac3', '#7cbda1'], text: 'Mary is drinking Cola.', w: ['Mary', 'is', 'drinking', 'Cola'], aux: 1, caps: { 1: 'Is' }, fx: 'nt', extra: ['bubble', 'star'],
    q: [['Is', 'h'], [' Mary drinking Cola', ''], ['?', 'm']], n: [['Mary ', ''], ['is', 'h'], ['n’t', 'e'], [' drinking Cola.', '']],
    ru: ['Мэри пьёт колу.', 'Мэри пьёт колу?', 'Мэри не пьёт колу.'],
    why: ['В вопросе <b class="h">is</b> выходит вперёд, перед Mary.', 'В отрицании <b class="e">not</b> стоит сразу после <b class="h">is</b>: is + not = <b>isn’t</b>.'] },
  { pic: 'clowns', bg: ['#e9e4f8', '#c5b9e6', '#a294cf'], text: 'The clowns are holding balloons.', w: ['The', 'clowns', 'are', 'holding', 'balloons'], aux: 2, caps: { 0: 'the', 2: 'Are' }, fx: 'nt', extra: ['star', 'balloon'],
    q: [['Are', 'h'], [' the clowns holding balloons', ''], ['?', 'm']], n: [['The clowns ', ''], ['are', 'h'], ['n’t', 'e'], [' holding balloons.', '']],
    ru: ['Клоуны держат воздушные шары.', 'Клоуны держат воздушные шары?', 'Клоуны не держат воздушные шары.'],
    why: ['В вопросе <b class="h">are</b> выходит вперёд, перед the clowns.', 'В отрицании <b class="e">not</b> стоит сразу после <b class="h">are</b>: are + not = <b>aren’t</b>.'] },
  { pic: 'photo', bg: ['#def0f8', '#aed6ea', '#83b8d6'], text: 'I’m taking pictures of my friends.', w: ['I', '’m', 'taking', 'pictures', 'of', 'my', 'friends'], aux: 1, full: 'am', caps: { 1: 'Am' }, fx: 'stamp', extra: ['card', 'star'],
    q: [['Am', 'h'], [' I taking pictures of my friends', ''], ['?', 'm']], n: [['I', ''], ['’m', 'h'], [' ', ''], ['not', 'e'], [' taking pictures of my friends.', '']],
    ru: ['Я фотографирую своих друзей.', 'Я фотографирую своих друзей?', 'Я не фотографирую своих друзей.'],
    why: ['<b>I’m</b> = I + am. В вопросе <b class="h">am</b> выходит вперёд и пишется полностью: Am I…?', 'В отрицании <b class="e">not</b> стоит сразу после <b class="h">’m</b>: <b>I’m not</b>. Сократить am + not нельзя.'] },
  { pic: 'tired', bg: ['#fbe3e0', '#efbcb8', '#d99792'], text: 'You’re feeling tired.', w: ['You', '’re', 'feeling', 'tired'], aux: 1, full: 'are', caps: { 0: 'you', 1: 'Are' }, fx: 'nt', extra: ['star', 'star'],
    q: [['Are', 'h'], [' you feeling tired', ''], ['?', 'm']], n: [['You ', ''], ['are', 'h'], ['n’t', 'e'], [' feeling tired.', '']],
    ru: ['Ты чувствуешь усталость.', 'Ты чувствуешь усталость?', 'Ты не чувствуешь усталости.'],
    why: ['<b>You’re</b> = you + are. В вопросе <b class="h">are</b> выходит вперёд: Are you…?', 'В отрицании <b class="e">not</b> стоит сразу после <b class="h">are</b>: <b>You aren’t</b>. Можно и так: You’re not feeling tired.'] },
];
export const CLIPS = /*CLIPS*/{};
