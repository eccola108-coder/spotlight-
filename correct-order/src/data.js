// Exercise 5 exactly as the book prints it: the words of each sentence in the book's order, the mark at the end, and every order that is right.
// h: the words that show the tense. orders[0] is the sentence of the key.
export const TASK = ['Put the words in the correct order.', 'What tense is it?'];
export const TENSES = ['Present Simple', 'Present Continuous', 'Past Simple', 'Present Perfect'];
export const ITEMS = [
  { pic: 'card', bg: ['#e6f5ee', '#b9dccd', '#8fc2ae'], wall: '#9fcfbe', mark: '.', tense: 3, h: [2, 3], spark: [.66, .60],
    w: ['wonderful', 'this', 'has', 'sent', 'Christmas', 'us', 'greeting', 'somebody', 'card'], orders: [[7, 2, 3, 5, 1, 0, 4, 6, 8]],
    ru: 'Кто-то прислал нам эту чудесную рождественскую открытку.',
    why: ['<b>Кто</b> (somebody) → <b>что сделал</b> (has sent) → <b>кому</b> (us) → <b>что</b> (this wonderful … card).', '<b class="h">has sent</b> = has + третья форма глагола: send – sent – sent. Открытка уже у нас.'] },
  { pic: 'decorate', bg: ['#fdf2d8', '#f4d9a6', '#e3ba78'], wall: '#efd29a', mark: '?', tense: 0, h: [3, 2], spark: [.17, .30],
    w: ['anything', 'house', 'got', 'have', 'to decorate', 'we', 'the', 'with'], orders: [[3, 5, 2, 0, 4, 6, 1, 7]],
    ru: 'У нас есть чем украсить дом?',
    why: ['В вопросе <b class="h">have</b> выходит вперёд, перед we. Предлог with стоит в самом конце: украсить <b>чем</b>?', '<b class="h">have got</b> = «есть, имеется» сейчас.'] },
  { pic: 'drums', bg: ['#efebfa', '#cec6ea', '#ada2d6'], wall: '#a99edb', mark: '?', tense: 2, h: [2, 7], spark: [.55, .28],
    w: ['party', 'to play', 'was', 'at', 'the', 'anybody', 'the drums', 'there'], orders: [[2, 7, 5, 1, 6, 3, 4, 0], [2, 7, 5, 3, 4, 0, 1, 6], [2, 5, 7, 1, 6, 3, 4, 0], [2, 5, 7, 3, 4, 0, 1, 6], [2, 5, 3, 4, 0, 7, 1, 6]],
    ru: 'Был ли на вечеринке кто-нибудь, кто играет на барабанах?',
    why: ['There was = «был, имелся», в вопросе: <b class="h">Was there …?</b> Дальше <b>кто</b> → <b>что делать</b> → <b>где</b>.', '<b class="h">was</b> – прошедшее время от is.'] },
  { pic: 'loud', bg: ['#e6f2fa', '#bbd8ea', '#93bcd7'], wall: '#9cc3de', mark: '.', tense: 1, h: [3, 5], spark: [.60, .28],
    w: ['loudly', 'on the mobile', 'somebody', 'is', 'too', 'talking'], orders: [[2, 3, 5, 4, 0, 1], [2, 3, 5, 1, 4, 0]],
    ru: 'Кто-то слишком громко разговаривает по мобильному.',
    why: ['<b>Кто</b> (somebody) → <b>что делает</b> (is talking) → <b>как</b> (too loudly) → <b>по чему</b> (on the mobile).', '<b class="h">is</b> + глагол с <b class="h">-ing</b>: это происходит прямо сейчас.'] },
];
export const CLIPS = /*CLIPS*/{}, HOUSE = /*HOUSE*/{};
