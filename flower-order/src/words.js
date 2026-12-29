// the order form: the words of every line, the cards they are chosen from, and the line of the dialogue that tells
const FIELDS = [
  { t: 'Flower Type', ru: 'Какие цветы?', key: ['red', 'roses'], cards: ['tulips', 'red', 'white', 'roses'], line: 2 },
  { t: 'Quantity', ru: 'Сколько?', key: ['12'], cards: ['10', '12', '20'], line: 2 },
  { t: 'Name', ru: 'Кому?', key: ['Ms', 'Laura', 'Johnson'], cards: ['Lauren', 'Johnson', 'Ms', 'Jackson', 'Laura'], line: 6 },
  { t: 'Full Address', ru: 'Куда доставить?', key: ['25', 'Blackheath', 'Green,', 'London'], cards: ['52', 'Road,', 'London', '25', 'Blackheath', 'Green,'], line: 6 },
  { t: 'Price', ru: 'Сколько стоит?', key: ['£40'], cards: ['£14', '£40', '£44'], line: 9 }
];
const TURNS = [
  { t: 'Good morning. I’d like to send some flowers, please.', ru: 'Доброе утро. Я хотел бы отправить цветы, пожалуйста.' },
  { t: 'Of course. What do you have in mind?', ru: 'Конечно. Какие цветы вы хотите?' },
  { t: '[A dozen] [red roses].', ru: 'Дюжину красных роз.' },
  { t: 'When would you like us to send them?', ru: 'Когда нам их отправить?' },
  { t: 'On the morning of February 14th.', ru: 'Утром 14 февраля.' },
  { t: 'Who are they for?', ru: 'Для кого они?' },
  { t: 'For [Ms Laura Johnson] at [25 Blackheath Green, London].', ru: 'Для Лоры Джонсон, Блэкхит-Грин, 25, Лондон.' },
  { t: 'Would you like to include a card?', ru: 'Хотите добавить открытку?' },
  { t: 'Yes, please. I have it ready.', ru: 'Да, пожалуйста. Она уже готова.' },
  { t: 'Right. That will be [£40] including delivery.', ru: 'Хорошо. С вас 40 фунтов, включая доставку.' },
  { t: 'Here you are. Thank you very much.', ru: 'Вот, пожалуйста. Большое спасибо.' }
];
const STARTS = [.14, 3.41, 6.46, 8.27, 10.71, 13.04, 14.40, 18.68, 20.83, 22.84, 26.35], ENDS = [2.77, 5.64, 7.77, 9.96, 12.59, 13.86, 17.99, 20.32, 22.47, 25.89, 28.06];   // seconds in voice/dialogue.mp3
const ASKS = [
  { q: 'When should the flowers arrive?', ru: 'Когда нужно доставить букет?', a: [['On the evening of February 14th.', 'Вечером 14 февраля.'], ['On the morning of February 14th.', 'Утром 14 февраля.'], ['On the morning of February 15th.', 'Утром 15 февраля.']], ok: 1, voice: 'delivery', pic: 'van', alt: 'A green van with roses in a London street', why: '“On the morning of February 14th.”', whyru: 'Покупатель просит привезти цветы утром 14 февраля.', say: 't4' },
  { q: 'Who has the card ready?', ru: 'Кто уже подготовил открытку?', a: [['The customer.', 'Покупатель.'], ['The shop assistant.', 'Продавец.'], ['The delivery driver.', 'Водитель.']], ok: 0, voice: 'cards', pic: 'card', alt: 'A card and an envelope', why: '“Yes, please. I have it ready.”', whyru: 'Покупатель уже приготовил открытку.', say: 't8' }
];
const TICKET = [['Flowers', '12 red roses', 'цветы'], ['Name', 'Ms Laura Johnson', 'имя'], ['Address', '25 Blackheath Green, London, E1', 'адрес'], ['Delivery', 'February 14th, in the morning', 'доставка'], ['Card', 'Yes, the customer has it ready.', 'открытка'], ['Price', '£40 including delivery', 'цена']];
const BACK = { start: '“That’s a dozen red roses for …”', all: '“That’s a dozen red roses for Ms Laura Johnson at 25 Blackheath Green, London. We’ll send them on the morning of February 14th. That will be £40 including delivery.”', ru: 'Итак, дюжина красных роз для Лоры Джонсон, Блэкхит-Грин, 25, Лондон. Мы отправим их утром 14 февраля. С вас 40 фунтов, включая доставку.' };
