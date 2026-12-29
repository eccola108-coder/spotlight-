// the telephone call: six times the shop assistant asks and Lily answers; every answer is ready, the pupil chooses it and puts it into the dialogue. [English, Russian]
const STEPS = [
  { t: 'Make the call', ru: 'Позвоните в магазин', pic: 'phone', alt: 'A telephone in the flower shop', ask: ['Good morning. Daisy Flowers. How can I help you?', 'Доброе утро. Магазин «Дейзи». Чем могу помочь?'], ans: [
    ['Good morning. I’d like to send some flowers, please.', 'Доброе утро. Я хотела бы отправить цветы, пожалуйста.'],
    ['Hello. I’d like to order some flowers for my mum, please.', 'Здравствуйте. Я хотела бы заказать цветы для мамы.'],
    ['Hi! Can I order a bouquet for Mother’s Day, please?', 'Здравствуйте! Можно заказать букет ко Дню матери?']] },
  { t: 'Choose a bouquet', ru: 'Выберите букет', pic: 'b1', ask: ['Of course. What do you have in mind?', 'Конечно. Какие цветы вы хотите?'], ans: [
    ['A dozen red roses.', 'Дюжину красных роз.'],
    ['Six pink tulips, please.', 'Шесть розовых тюльпанов, пожалуйста.'],
    ['Ten yellow daffodils, please.', 'Десять жёлтых нарциссов, пожалуйста.'],
    ['Eight white daisies, please.', 'Восемь белых ромашек, пожалуйста.']] },
  { t: 'Set the time', ru: 'Назовите время', pic: 'van', alt: 'A van with flowers', ask: ['When would you like us to send them?', 'Когда нам их отправить?'], ans: [
    ['This morning, please.', 'Сегодня утром, пожалуйста.'],
    ['This afternoon, please.', 'Сегодня днём, пожалуйста.'],
    ['At five o’clock today, please.', 'Сегодня в пять часов, пожалуйста.']] },
  { t: 'Give the address', ru: 'Назовите адрес', pic: 'florist', alt: 'The shop assistant writes down the address', ask: ['Who are they for?', 'Для кого они?'], ans: [
    ['For my mum, Emma Green, at 12 Rose Lane, London.', 'Для моей мамы, Эммы Грин, Роуз-лейн, 12, Лондон.'],
    ['For my mum, Lucy Brown, at 7 Park Road, London.', 'Для моей мамы, Люси Браун, Парк-роуд, 7, Лондон.'],
    ['For my mum, Anna Hill, at 20 King Street, London.', 'Для моей мамы, Анны Хилл, Кинг-стрит, 20, Лондон.']] },
  { t: 'Add a card', ru: 'Добавьте открытку', pic: 'card', alt: 'A card and an envelope', ask: ['Would you like to include a card?', 'Хотите добавить открытку?'], ans: [
    ['Yes, please. I have it ready.', 'Да, пожалуйста. Она уже готова.'],
    ['Yes, please. Could you write “Happy Mother’s Day, Mum! Love, Lily”?', 'Да, пожалуйста. Напишите: «С Днём матери, мамочка! С любовью, Лили».'],
    ['Yes, please. Please write “You’re the best mum in the world! Love, Lily”.', 'Да, пожалуйста. Напишите: «Ты лучшая мама на свете! С любовью, Лили».']] },
  { t: 'Finish the call', ru: 'Закончите разговор', pic: 'till', alt: 'An old cash till', ask: ['Right. That will be £# including delivery.', 'Хорошо. С вас # фунтов, включая доставку.'], ans: [
    ['Thank you very much. Goodbye!', 'Большое спасибо. До свидания!'],
    ['That’s great. Thanks for your help. Bye!', 'Отлично. Спасибо за помощь. До свидания!']] }
];
const BYE = ['You’re welcome. Goodbye!', 'Пожалуйста. До свидания!'];
const BUNCH = ['Red roses', 'Pink tulips', 'Yellow daffodils', 'White daisies'], PRICE = [40, 18, 20, 16];   // the price tells the shop assistant’s last sentence
const CARD = ['', 'Happy Mother’s Day, Mum!', 'You’re the best mum in the world!'];   // what stands on the card in the picture; the first answer: Lily has her own card ready
