/* The dialogue, word for word and in the order of the teacher's slides.
   {phrase|world} – while the friend talks, the globe shows this little world; tap the phrase to see it again. */
export const LINES = [
  { who: 'A', en: '{Merry Christmas!|meet} How was your holiday?', ru: 'С Рождеством! Как прошли праздники?', tag: 'Merry Christmas!' },
  { who: 'B', en: 'It was amazing! We had a big {family dinner|dinner} and {opened gifts|unwrap} by the Christmas tree.', ru: 'Это было потрясающе! У нас был большой семейный ужин, и мы открывали подарки у ёлки.', tag: 'It was amazing!' },
  { who: 'A', en: 'That sounds wonderful! Did you {sing any carols|songbook}?', ru: 'Звучит здорово! Вы пели рождественские песни?', tag: 'Did you sing any carols?' },
  { who: 'B', en: 'Yes, we did! {My little sister sang|solo} so beautifully. How about you? How was your Christmas?', ru: 'Да, пели! Моя младшая сестра пела так красиво. А у тебя как прошло Рождество?', tag: 'Yes, we did!' },
  { who: 'A', en: 'It was lovely. We {baked cookies|cookies}, {decorated the house|house}, and {watched a Christmas movie|movie} together.', ru: 'Это было прекрасно. Мы испекли печенье, украсили дом и смотрели рождественский фильм вместе.', tag: 'It was lovely.' },
  { who: 'B', en: 'That sounds cozy! What are your {plans for New Year’s Eve|plans}?', ru: 'Звучит уютно! Какие планы на канун Нового года?', tag: 'What are your plans?' },
  { who: 'A', en: 'We’re going to a {party with friends|party}. There will be music, {fireworks|sky}, and {champagne|toast}.', ru: 'Мы идём на вечеринку с друзьями. Будет музыка, фейерверки и шампанское.', tag: 'a party with friends' },
  { who: 'B', en: 'That’s great! I’m planning to stay home and {watch the countdown on TV|tv}.', ru: 'Здорово! Я планирую остаться дома и смотреть обратный отсчёт по телевизору.', tag: 'I’m planning to stay home' },
  { who: 'A', en: 'That’s nice too! Have you made any {New Year’s resolutions|list}?', ru: 'Это тоже хорошо! Ты уже дала новогодние обещания?', tag: 'New Year’s resolutions' },
  { who: 'B', en: 'Yes, I have! I want to {travel more|travel} and start {learning a new skill|skate}.', ru: 'Да! Я хочу больше путешествовать и начать изучать что-то новое.', tag: 'I want to travel more' },
  { who: 'A', en: 'That’s a great idea! I hope you {achieve everything you wish for|peak}.', ru: 'Это отличная идея! Надеюсь, у тебя всё получится.', tag: 'That’s a great idea!' }
];
LINES.forEach((l, i) => { l.n = i + 1; l.id = String(i + 1).padStart(2, '0'); l.txt = l.en.replace(/\{(.+?)\|.+?\}/g, '$1'); l.sc = [...l.en.matchAll(/\{(.+?)\|(.+?)\}/g)].map(m => m[2]); });
/* the words on the brass plate */
export const PLATE = { meet: 'Merry Christmas!', dinner: 'family dinner', unwrap: 'gifts', songbook: 'carols', solo: 'my little sister', cookies: 'cookies', house: 'our house', movie: 'Christmas movie', plans: 'New Year’s Eve', party: 'party', sky: 'fireworks', toast: 'champagne', tv: 'countdown', list: 'resolutions', travel: 'travel more', skate: 'a new skill', peak: 'a great idea!' };

/* game 1 – who says it? The globe is frozen and opens after the right answer */
export const WHO = [
  { a: 'A', t: 'We baked cookies.', w: 'cookies' }, { a: 'B', t: 'We had a big family dinner.', w: 'dinner' }, { a: 'B', t: 'My little sister sang so beautifully.', w: 'solo' }, { a: 'A', t: 'We watched a Christmas movie together.', w: 'movie' },
  { a: 'B', t: 'I’m planning to stay home.', w: 'tv' }, { a: 'A', t: 'We’re going to a party with friends.', w: 'party' }, { a: 'A', t: 'I hope you achieve everything you wish for.', w: 'peak' }, { a: 'B', t: 'I want to travel more.', w: 'travel' }
];
/* game 2 – choose the answer; the three answers always stand in the order of the dialogue */
export const REPLY = [
  { q: 1, t: 'How was your holiday?', o: ['It was amazing!', 'Yes, we did!', 'Yes, I have!'], a: 0, w: 'dinner', x: 'meet' },
  { q: 3, t: 'Did you sing any carols?', o: ['It was amazing!', 'Yes, we did!', 'Yes, I have!'], a: 1, w: 'solo', x: 'songbook' },
  { q: 4, t: 'How was your Christmas?', o: ['It was lovely.', 'We’re going to a party.', 'That’s a great idea!'], a: 0, w: 'house', x: 'solo' },
  { q: 6, t: 'What are your plans for New Year’s Eve?', o: ['It was lovely.', 'We’re going to a party.', 'That’s a great idea!'], a: 1, w: 'party', x: 'plans' },
  { q: 9, t: 'Have you made any New Year’s resolutions?', o: ['It was amazing!', 'Yes, we did!', 'Yes, I have!'], a: 2, w: 'skate', x: 'list' },
  { q: 10, t: 'I want to travel more.', o: ['It was lovely.', 'We’re going to a party.', 'That’s a great idea!'], a: 2, w: 'peak', x: 'travel' }
];
/* game 3 – snowballs with words: _word_ is a gap, x = one snowball that does not fit */
export const GAPS = [
  { l: 2, t: 'We _had_ a big family dinner and _opened_ gifts by the Christmas tree.', ru: 'У нас был большой семейный ужин, и мы открывали подарки у ёлки.', x: ['sang'], w: 'unwrap' },
  { l: 5, t: 'We _baked_ cookies, _decorated_ the house, and _watched_ a Christmas movie together.', ru: 'Мы испекли печенье, украсили дом и смотрели рождественский фильм вместе.', x: ['made'], w: 'cookies' },
  { l: 7, t: 'We’re going to a _party_ with friends. There will be _music_, _fireworks_, and champagne.', ru: 'Мы идём на вечеринку с друзьями. Будет музыка, фейерверки и шампанское.', x: ['carols'], w: 'sky' },
  { l: 8, t: 'I’m planning to _stay_ home and _watch_ the _countdown_ on TV.', ru: 'Я планирую остаться дома и смотреть обратный отсчёт по телевизору.', x: ['sing'], w: 'tv' },
  { l: 10, t: 'I want to _travel_ more and start _learning_ a new _skill_.', ru: 'Я хочу больше путешествовать и начать изучать что-то новое.', x: ['party'], w: 'skate' },
  { l: 11, t: 'That’s a great _idea_! I _hope_ you _achieve_ everything you wish for.', ru: 'Это отличная идея! Надеюсь, у тебя всё получится.', x: ['plan'], w: 'peak' }
];
/* my own talk – the child is B: friend A asks, the child builds an answer from the phrases of the dialogue */
export const MINE = [
  { q: 'How was your holiday?', one: true, say: o => `It was ${o[0]}!`, dots: 'It was …', c: [['amazing', 'meet'], ['wonderful', 'meet'], ['lovely', 'meet'], ['cozy', 'plans']] },
  { q: 'How was your Christmas?', say: (o, l) => `We ${l}.`, dots: 'We …', c: [['had a family dinner', 'dinner'], ['opened gifts', 'unwrap'], ['sang carols', 'solo'], ['baked cookies', 'cookies'], ['decorated the house', 'house'], ['watched a movie', 'movie']] },
  { q: 'What are your plans for New Year’s Eve?', say: (o, l) => `I’m planning to ${l}.`, dots: 'I’m planning to …', c: [['go to a party', 'party'], ['stay home', 'plans'], ['watch the countdown on TV', 'tv'], ['watch fireworks', 'sky']] },
  { q: 'Have you made any New Year’s resolutions?', say: (o, l) => `Yes, I have! I want to ${l}.`, dots: 'Yes, I have! I want to …', c: [['travel more', 'travel'], ['learn a new skill', 'skate'], ['…', 'list']] }
];
