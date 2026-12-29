// the five sentences of the exercise: who says them, why, and the lines of the recording
const ROLES = { SA: { t: 'Shop assistant', ru: 'продавец' }, C: { t: 'Customer', ru: 'покупатель' } };
const Q = [
  { t: 'I’d like to send some flowers, please.', r: 'C', pic: 'phone', id: 's0', line: 0, ru: 'Я бы хотел(а) отправить цветы, пожалуйста.', why: '“I’d like” is a polite way to ask for something.', whyru: 'Покупатель говорит, что хочет отправить цветы. I’d like означает «я хотел бы».' },
  { t: 'A dozen red roses.', r: 'C', pic: 'roses', id: 't2', line: 2, ru: 'Дюжину красных роз.', why: 'The customer chooses the flowers. A dozen means twelve.', whyru: 'Покупатель называет цветы и их количество. A dozen означает «дюжина», то есть 12.' },
  { t: 'When would you like us to send them?', r: 'SA', pic: 'van', id: 't3', line: 3, ru: 'Когда нам их отправить?', why: '“Us” means the people at the shop. They’ll send the roses.', whyru: 'Слово us указывает на сотрудников магазина. Продавец уточняет, когда отправить розы.' },
  { t: 'Would you like to include a card?', r: 'SA', pic: 'card', id: 't7', line: 7, ru: 'Хотите добавить открытку?', why: 'The shop assistant offers to add a card to the flowers.', whyru: 'Продавец предлагает добавить к букету открытку. Обратите внимание на вопрос Would you like…?' },
  { t: 'That will be £40 including delivery.', r: 'SA', pic: 'till', id: 's4', line: 9, ru: 'С вас 40 фунтов, включая доставку.', why: 'The shop assistant gives the total. Delivery is part of the £40.', whyru: 'Продавец называет итоговую цену. Доставка уже входит в 40 фунтов.' }
];
// the whole dialogue: the customer begins, then they take turns
const TURNS = [
  { t: 'Good morning. I’d like to send some flowers, please.', ru: 'Доброе утро. Я хотел бы отправить цветы, пожалуйста.', cue: 'Поздоровайтесь и попросите отправить цветы.', pic: 'phone' },
  { t: 'Of course. What do you have in mind?', ru: 'Конечно. Какие цветы вы хотите?', cue: 'Спросите, какие цветы хочет покупатель.', pic: 'shop' },
  { t: 'A dozen red roses.', ru: 'Дюжину красных роз.', cue: 'Закажите дюжину красных роз.', pic: 'roses' },
  { t: 'When would you like us to send them?', ru: 'Когда нам их отправить?', cue: 'Уточните, когда отправить букет.', pic: 'van' },
  { t: 'On the morning of February 14th.', ru: 'Утром 14 февраля.', cue: 'Попросите доставить утром 14 февраля.', pic: 'van' },
  { t: 'Who are they for?', ru: 'Для кого они?', cue: 'Спросите, для кого цветы.', pic: 'roses' },
  { t: 'For Ms Laura Johnson at 25 Blackheath Green, London.', ru: 'Для Лоры Джонсон, Блэкхит-Грин, 25, Лондон.', cue: 'Назовите получателя и адрес: Ms Laura Johnson, 25 Blackheath Green, London.', pic: 'shop' },
  { t: 'Would you like to include a card?', ru: 'Хотите добавить открытку?', cue: 'Предложите добавить открытку.', pic: 'card' },
  { t: 'Yes, please. I have it ready.', ru: 'Да, пожалуйста. Она уже готова.', cue: 'Скажите, что открытка уже готова.', pic: 'card' },
  { t: 'Right. That will be £40 including delivery.', ru: 'Хорошо. С вас 40 фунтов, включая доставку.', cue: 'Назовите цену с доставкой, 40 фунтов.', pic: 'till' },
  { t: 'Here you are. Thank you very much.', ru: 'Вот, пожалуйста. Большое спасибо.', cue: 'Передайте деньги и поблагодарите.', pic: 'till' }
];
const STARTS = [.14, 3.41, 6.46, 8.27, 10.71, 13.04, 14.40, 18.68, 20.83, 22.84, 26.35], ENDS = [2.77, 5.64, 7.77, 9.96, 12.59, 13.86, 17.99, 20.32, 22.47, 25.89, 28.06];   // seconds in voice/dialogue.mp3
const ORDERS = [
  { t: 'six yellow tulips for Friday', ru: 'шесть жёлтых тюльпанов на пятницу', p: 25 }, { t: 'nine pink roses for Monday', ru: 'девять розовых роз на понедельник', p: 32 },
  { t: 'five sunflowers for Saturday', ru: 'пять подсолнухов на субботу', p: 18 }, { t: 'ten white lilies for Tuesday', ru: 'десять белых лилий на вторник', p: 35 }
];
