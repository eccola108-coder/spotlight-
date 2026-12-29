// the telephone call: six times the shop assistant asks and Lily answers; every answer is ready, the pupil chooses it and puts it into the dialogue. [English, Russian]
const STEPS = [
  { t: 'Make the call', ru: 'Позвоните в магазин', pic: 'phone', alt: 'A telephone in the flower shop', ask: ['Good morning. Daisy Flowers. How can I help you?', 'Доброе утро. Магазин «Дейзи». Чем могу помочь?'], ans: [
    ['Hello. I’d like to send some flowers, please. They’re for Mother’s Day.', 'Здравствуйте. Я хотела бы отправить цветы ко Дню матери.'],
    ['Good morning. I’d like to order some flowers for my mum.', 'Доброе утро. Я хотела бы заказать цветы для мамы.'],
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
  { t: 'Give the address', ru: 'Назовите адрес', pic: 'florist', alt: 'The shop assistant writes down the address', ask: ['Who are they for? And what’s the address?', 'Для кого цветы? И какой адрес?'], ans: [
    ['They’re for my mum, Emma Green, at 12 Rose Lane, London.', 'Для моей мамы, Эммы Грин, Роуз-лейн, 12, Лондон.'],
    ['For my mum, Lucy Brown, at 7 Park Road, London.', 'Для моей мамы, Люси Браун, Парк-роуд, 7, Лондон.'],
    ['My mum’s name is Anna Hill. She lives at 20 King Street, London.', 'Мою маму зовут Анна Хилл. Она живёт в Лондоне, Кинг-стрит, 20.']] },
  { t: 'Add a card', ru: 'Добавьте открытку', pic: 'card', alt: 'A card and an envelope', ask: ['Would you like to include a card?', 'Хотите добавить открытку?'], ans: [
    ['Yes, please. Could you write “Happy Mother’s Day, Mum! Love, Lily”?', 'Да, пожалуйста. Напишите: «С Днём матери, мамочка! С любовью, Лили».'],
    ['Yes, please. Please write “You’re the best mum in the world! Love, Lily”.', 'Да, пожалуйста. Напишите: «Ты лучшая мама на свете! С любовью, Лили».'],
    ['No, thank you. I’ve made my own.', 'Нет, спасибо. Я сама сделала открытку.']] },
  { t: 'Finish the call', ru: 'Закончите разговор', pic: 'till', alt: 'An old cash till', ask: ['That will be £# including delivery.', 'С вас # фунтов, включая доставку.'], ans: [
    ['Thank you very much. Goodbye!', 'Большое спасибо. До свидания!'],
    ['That’s great. Thanks for your help. Bye!', 'Отлично. Спасибо за помощь. До свидания!']] }
];
const BYE = ['You’re welcome. Goodbye!', 'Пожалуйста. До свидания!'];
const BUNCH = ['Red roses', 'Pink tulips', 'Yellow daffodils', 'White daisies'], PRICE = [40, 18, 20, 16];   // the price tells the shop assistant’s last sentence
const CARD = ['Happy Mother’s Day, Mum!', 'You’re the best mum in the world!'];   // what stands on the card in the picture
