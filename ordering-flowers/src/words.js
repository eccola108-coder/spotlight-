// Exercise 1: the five flowers in the order of the book, and the days when people in Russia offer flowers.
const WORDS = [
  { id: 'carnations', ipa: '/kɑːˈneɪʃənz/', ru: 'гвозди́ки', opts: [0, 2, 4] },
  { id: 'sunflowers', ipa: '/ˈsʌnˌflaʊəz/', ru: 'подсо́лнухи', opts: [0, 1, 3] },
  { id: 'daisies', ipa: '/ˈdeɪziz/', ru: 'маргари́тки', opts: [0, 1, 2] },
  { id: 'tulips', ipa: '/ˈtjuːlɪps/', ru: 'тюльпа́ны', opts: [2, 3, 4] },
  { id: 'roses', ipa: '/ˈrəʊzɪz/', ru: 'ро́зы', opts: [1, 3, 4] }
];
// f = the flower that goes into the bouquet; without f nobody in Russia offers flowers then
const DAYS = [
  { t: 'on birthdays', ru: 'на день рождения', f: 1 },
  { t: 'at Halloween', ru: 'на Хэллоуин' },
  { t: 'on 8 March', ru: 'на 8 Марта', f: 3 },
  { t: 'on Pancake Day', ru: 'на Масленицу' },
  { t: 'at weddings', ru: 'на свадьбу', f: 4 },
  { t: 'on April Fools’ Day', ru: '1 апреля' },
  { t: 'on 1 September', ru: '1 сентября', f: 2 },
  { t: 'on Valentine’s Day', ru: 'в День влюблённых', f: 0 }
];
