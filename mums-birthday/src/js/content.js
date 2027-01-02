// All texts of the deck. The Russian is the book's, word for word.
//
// cards:  a string = a word card (written as it stands in the tray, without hints about its place)
//         {base, forms, right} = a verb on a wooden reel; right = number of the right form (0, 1, 2)
// orders: accepted orders. seq = card numbers; comma = after which place in the sentence a comma stands;
//         br = place where the second row of the string begins (only used when the sentence needs two rows)
// The first letter and the full stop are made by the page.

export const COVER = {
  title: ['Mum’s', 'Birthday'],
  line: 'Spotlight 6 · Translator’s Corner · 10a, 1',
  start: 'Начать',
  all: 'Весь текст',
};

export const UI = { again: 'Ещё раз', erase: 'Стереть', next: 'Дальше', back: 'Назад', pen: 'Красная ручка', ru: 'Перевод' };

export const SENTENCES = [
  {
    id: 's1',
    ru: 'Мы всегда празднуем мамин день рождения.',
    cards: ['we', 'always', { base: 'celebrate', forms: ['celebrate', 'celebrates', 'celebrating'], right: 0 }, 'Mum’s', 'birthday'],
    orders: [{ seq: [0, 1, 2, 3, 4] }],
  },
  {
    id: 's2',
    ru: 'Он в ноябре, осенью.',
    cards: ['it', { base: 'be', forms: ['am', 'is', 'are'], right: 1 }, 'in November', 'in autumn'],
    orders: [{ seq: [0, 1, 2, 3], comma: [2] }, { seq: [0, 1, 3, 2], comma: [2] }],
  },
  {
    id: 's3',
    ru: 'Я украшаю квартиру.',
    cards: ['I', { base: 'decorate', forms: ['decorate', 'decorates', 'decorating'], right: 0 }, 'the flat'],
    orders: [{ seq: [0, 1, 2] }],
  },
  {
    id: 's4',
    ru: 'Бабушка печёт пирог и готовит особое блюдо.',
    cards: ['Grandma', { base: 'bake', forms: ['bake', 'bakes', 'baking'], right: 1 }, 'a pie', 'and',
      { base: 'make', forms: ['make', 'makes', 'making'], right: 1 }, 'a special dish'],
    orders: [{ seq: [0, 1, 2, 3, 4, 5], br: 3 }],
  },
  {
    id: 's5',
    ru: 'Мои братья-близнецы готовят яркие праздничные украшения.',
    cards: ['my', 'twin brothers', { base: 'make', forms: ['make', 'makes', 'making'], right: 0 }, 'bright', 'festive', 'decorations'],
    orders: [{ seq: [0, 1, 2, 3, 4, 5], br: 3 }, { seq: [0, 1, 2, 4, 3, 5], br: 3 }],
  },
  {
    id: 's6',
    ru: 'Мы нарядно одеваемся, покупаем маме розы и поём её любимую песню.',
    cards: ['we', { base: 'dress up', forms: ['dress up', 'dresses up', 'dressing up'], right: 0 },
      { base: 'buy', forms: ['buy', 'buys', 'buying'], right: 0 }, 'roses', 'for Mum', 'and',
      { base: 'sing', forms: ['sing', 'sings', 'singing'], right: 0 }, 'her', 'favourite', 'song'],
    orders: [{ seq: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], comma: [1], br: 5 }],
  },
  {
    id: 's7',
    ru: 'Вечером мы смотрим салют, потому что в этот день — национальный праздник.',
    cards: ['in the evening', 'we', { base: 'watch', forms: ['watch', 'watches', 'watching'], right: 0 }, 'the fireworks',
      'because', 'this day', { base: 'be', forms: ['am', 'is', 'are'], right: 1 }, 'a national holiday'],
    orders: [{ seq: [0, 1, 2, 3, 4, 5, 6, 7], br: 4 }, { seq: [1, 2, 3, 0, 4, 5, 6, 7], br: 4 }],
  },
];

// Voices: sentence id -> audio data ('data:audio/mpeg;base64,...'). Empty for now.
// build.py also takes files src/voices/s1.mp3 (or .m4a) ... s7.mp3 if they exist; nothing has to be written here then.
// A recording only sounds when the finished English sentence is tapped.
export const VOICES = {};
