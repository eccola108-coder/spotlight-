// Exercise 5, page 52. Seven rows as in the book: [word, transcription, Russian]; odd = the word that does not sound the same as the others
const LETTERS = 'abc', ROWS = [
  { odd: 0, w: [['brick', 'brɪk', 'кирпич'], ['break', 'breɪk', 'ломать'], ['brake', 'breɪk', 'тормоз']], why: 'break и brake: /eɪ/, а brick: короткий /ɪ/' },
  { odd: 2, w: [['dear', 'dɪə', 'дорогой'], ['deer', 'dɪə', 'олень'], ['die', 'daɪ', 'умирать']], why: 'dear и deer: /ɪə/, а die: /aɪ/' },
  { odd: 1, w: [['hear', 'hɪə', 'слышать'], ['hire', 'haɪə', 'нанимать'], ['here', 'hɪə', 'здесь']], why: 'hear и here: /ɪə/, а hire: /aɪə/' },
  { odd: 1, w: [['know', 'nəʊ', 'знать'], ['now', 'naʊ', 'сейчас'], ['no', 'nəʊ', 'нет']], why: 'know и no: /əʊ/, буква k не читается, а now: /aʊ/' },
  { odd: 2, w: [['meat', 'miːt', 'мясо'], ['meet', 'miːt', 'встречать'], ['met', 'met', 'встретил']], why: 'meat и meet: долгий /iː/, а met: короткий /e/' },
  { odd: 0, w: [['ride', 'raɪd', 'ехать'], ['red', 'red', 'красный'], ['read', 'red', 'прочитал']], why: 'red и read («прочитал»): короткий /e/, а ride: /aɪ/' },
  { odd: 0, w: [['soon', 'suːn', 'скоро'], ['sun', 'sʌn', 'солнце'], ['son', 'sʌn', 'сын']], why: 'sun и son: короткий /ʌ/, а soon: долгий /uː/' }
];
// what the words that sound similar mean: # is the place of the word, the Russian word stands between the stars
const SAY = {
  break: ['Don’t # my pencil!', 'Не *сломай* мой карандаш!'], brake: ['Use the # to stop your bike.', 'Нажми на *тормоз*, чтобы остановить велосипед.'],
  dear: ['Thank you, my # friend!', 'Спасибо, мой *дорогой* друг!'], deer: ['We saw a # in the forest.', 'Мы видели в лесу *оленя*.'],
  hear: ['Can you # the music?', 'Ты *слышишь* музыку?'], here: ['You are #.', 'Вы находитесь *здесь*.'],
  know: ['I # the answer.', 'Я *знаю* ответ.'], no: ['My answer is “#”.', 'Мой ответ: «*нет*».'],
  meat: ['I don’t eat #.', 'Я не ем *мясо*.'], meet: ['Let’s # after school.', 'Давай *встретимся* после школы.'],
  red: ['The paint is #.', 'Краска *красная*.'], read: ['I # this book yesterday.', 'Вчера я *прочитал* эту книгу.'],
  sun: ['The # is shining.', 'Светит *солнце*.'], son: ['Tom is Anna’s #.', 'Том — *сын* Анны.']
};
const PAIRS = [[0, 1], [2, 3], [4, 5], [6]];   // which rows stand on a page of part b
const TASK = { a: ['Listen and choose the word that does not sound the same as the others.', 'Послушайте и выберите слово, которое звучит иначе.'], again: ['Listen again and repeat.', 'Послушайте ещё раз и повторите.'], b: ['What do the words that sound similar mean?', 'Что означают слова, которые звучат одинаково?'] };
