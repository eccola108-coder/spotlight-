// the order form: the words of every line, the cards they are chosen from, the place in the line where each card belongs (at), what a card means in Russian (say), and the line of the dialogue that tells
const FIELDS = [
  { t: 'Flower Type', ru: 'Какие цветы?', key: ['red', 'roses'], cards: ['tulips', 'red', 'white', 'roses'], at: [1, 0, 0, 1], say: ['тюльпаны', 'красные', 'белые', 'розы'], line: 2 },
  { t: 'Quantity', ru: 'Сколько?', key: ['12'], cards: ['10', '12', '20'], at: [0, 0, 0], line: 2 },
  { t: 'Name', ru: 'Кому?', key: ['Ms', 'Laura', 'Johnson'], cards: ['Lauren', 'Johnson', 'Ms', 'Jackson', 'Laura'], at: [1, 2, 0, 2, 1], say: ['Лорен', 'Джонсон', 'госпожа', 'Джексон', 'Лора'], line: 6 },
  { t: 'Full Address', ru: 'Куда доставить?', key: ['25', 'Blackheath', 'Green,', 'London'], cards: ['52', 'Road,', 'London', '25', 'Blackheath', 'Green,'], at: [0, 2, 3, 0, 1, 2], say: ['', 'Роуд', 'Лондон', '', 'Блэкхит', 'Грин'], line: 6 },
  { t: 'Price', ru: 'Сколько стоит?', key: ['£40'], cards: ['£14', '£40', '£44'], at: [0, 0, 0], line: 9 }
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
const TICKET = [['Flowers', '12 red roses', 'цветы'], ['Name', 'Ms Laura Johnson', 'имя'], ['Address', '25 Blackheath Green, London,\u00a0E1', 'адрес'], ['Price', '£40', 'цена']];
