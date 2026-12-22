/* The seventeen words, exactly in the order of the teacher's slides. *…* marks the word inside its sentence. */
export const WORDS = [
  { id: 'holiday', en: 'holiday', ipa: 'ˈhɒlɪdeɪ', ru: 'праздник', s: 'Christmas is my favorite *holiday*.', t: 'Рождество — мой любимый праздник.', c: 'berry' },
  { id: 'tree', en: 'Christmas tree', ipa: 'ˈkrɪsməs triː', ru: 'рождественская ёлка', s: 'We decorated the *Christmas tree* yesterday.', t: 'Мы украсили рождественскую ёлку вчера.', c: 'pine' },
  { id: 'stockings', en: 'stockings', ipa: 'ˈstɒkɪŋz', ru: 'рождественские носки', s: 'Santa fills *stockings* with candy.', t: 'Санта наполняет носки конфетами.', c: 'clay' },
  { id: 'fireworks', en: 'fireworks', ipa: 'ˈfaɪəˌwɜːks', ru: 'фейерверки', s: 'We watched *fireworks* at midnight.', t: 'Мы смотрели фейерверки в полночь.', c: 'plum' },
  { id: 'santa', en: 'Santa Claus', ipa: 'ˈsæntə klɔːz', ru: 'Санта Клаус', s: 'Children write letters to *Santa Claus*.', t: 'Дети пишут письма Санта Клаусу.', c: 'berry' },
  { id: 'gifts', en: 'gifts', ipa: 'ɡɪfts', ru: 'подарки', s: 'I have got amazing *gifts* this year.', t: 'У меня в этом году потрясающие подарки.', c: 'rose' },
  { id: 'countdown', en: 'countdown', ipa: 'ˈkaʊntˌdaʊn', ru: 'обратный отсчёт', s: 'The *countdown* started at 10.', t: 'Обратный отсчёт начался с 10.', c: 'blue' },
  { id: 'midnight', en: 'midnight', ipa: 'ˈmɪdˌnaɪt', ru: 'полночь', s: 'We watched the fireworks at *midnight*.', t: 'Мы смотрели фейерверк в полночь.', c: 'blue' },
  { id: 'celebrate', en: 'celebrate', ipa: 'ˈselɪbreɪt', ru: 'праздновать', s: 'We *celebrate* with family and friends.', t: 'Мы празднуем с семьёй и друзьями.', c: 'rose' },
  { id: 'carols', en: 'carols', ipa: 'ˈkærəlz', ru: 'рождественские песни', s: 'We sang *carols* by the fireplace.', t: 'Мы пели рождественские песни у камина.', c: 'pine' },
  { id: 'decorations', en: 'decorations', ipa: 'ˌdekəˈreɪʃənz', ru: 'украшения', s: 'The *decorations* were beautiful this year.', t: 'Украшения в этом году были красивыми.', c: 'clay' },
  { id: 'snowman', en: 'snowman', ipa: 'ˈsnəʊˌmæn', ru: 'снеговик', s: 'The kids built a *snowman* outside.', t: 'Дети слепили снеговика на улице.', c: 'blue' },
  { id: 'dinner', en: 'family dinner', ipa: 'ˈfæmɪli ˈdɪnə', ru: 'семейный ужин', s: 'We had a big *family dinner* on Christmas Eve.', t: 'У нас был большой семейный ужин накануне Рождества.', c: 'clay' },
  { id: 'tradition', en: 'tradition', ipa: 'trəˈdɪʃn', ru: 'традиция', s: 'Decorating the tree is a *tradition* in our family.', t: 'Украшение ёлки — традиция в нашей семье.', c: 'pine' },
  { id: 'happiness', en: 'happiness', ipa: 'ˈhæpɪnəs', ru: 'счастье', s: '*Happiness* is being with loved ones.', t: 'Счастье — это быть с близкими.', c: 'rose' },
  { id: 'eve', en: 'New Year’s Eve', ipa: 'njuː jɪəz iːv', ru: 'канун Нового года', s: 'We celebrate *New Year’s Eve* with friends.', t: 'Мы празднуем канун Нового года с друзьями.', c: 'plum' },
  { id: 'snowflake', en: 'snowflake', ipa: 'ˈsnəʊfleɪk', ru: 'снежинка', s: '*Snowflakes* were falling all evening.', t: 'Снежинки падали весь вечер.', c: 'blue' }
];
export const W = Object.fromEntries(WORDS.map((w, i) => [w.id, Object.assign(w, { n: i + 1 })]));

/* game 1 – the order in which the frozen pictures come */
export const FROST = ['stockings', 'santa', 'holiday', 'fireworks', 'tree'];
/* game 2 – _ is an empty socket, x = extra bulbs that do not fit */
export const BULBS = [
  { id: 'gifts', gap: 'g_ft_', x: 'eo' },
  { id: 'countdown', gap: 'c__ntd_wn', x: 'ae' },
  { id: 'midnight', gap: 'm_dn__ht', x: 'ey' },
  { id: 'celebrate', gap: 'c_l_br_te', x: 'io' },
  { id: 'carols', gap: 'c_r_l_', x: 'ez' }
];
/* game 3 – ten questions, ten minutes; the options always stand in the order of the list */
export const QUIZ = [
  { a: 'snowman', ru: 1, o: ['stockings', 'santa', 'snowman'] },
  { a: 'stockings', gap: 'Santa fills ___ with candy.', o: ['stockings', 'fireworks', 'carols'] },
  { a: 'carols', ipa: 1, o: ['tree', 'celebrate', 'carols'] },
  { a: 'decorations', pic: 1, o: ['countdown', 'decorations', 'snowman'] },
  { a: 'tradition', gap: 'Decorating the tree is a ___ in our family.', o: ['countdown', 'snowman', 'tradition'] },
  { a: 'happiness', ru: 1, o: ['holiday', 'gifts', 'happiness'] },
  { a: 'dinner', pic: 1, o: ['fireworks', 'dinner', 'snowflake'] },
  { a: 'snowflake', gap: '___ were falling all evening.', o: ['stockings', 'gifts', 'snowflake'], txt: { stockings: 'Stockings', gifts: 'Gifts', snowflake: 'Snowflakes' } },
  { a: 'eve', gap: 'We celebrate ___ with friends.', o: ['santa', 'snowman', 'eve'] },
  { a: 'midnight', gap: 'We watched the fireworks at ___.', o: ['midnight', 'decorations', 'tradition'] }
];
/* the child's own globe */
export const MINE = ['tree', 'fireworks', 'santa', 'gifts', 'midnight', 'carols', 'decorations', 'snowman', 'snowflake'];
