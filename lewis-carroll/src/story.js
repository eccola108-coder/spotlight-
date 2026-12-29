// Spotlight 6, Extensive Reading 5, page 53: texts and tasks as in the book.
// id: [English on the page, Russian (only with RU), what the voice says if it differs]. Its recording is voice/<id>.mp3.
const un = w => `<b class="un">un</b>${w}`;
const SAY = {
  // exercise 1
  t1a: ['Look at the pictures and answer the questions.', 'Посмотри на картинки и ответь на вопросы.'],
  q1:  ['What do you know about <i>Alice in Wonderland</i>?', 'Что ты знаешь об «Алисе в Стране чудес»?'],
  q2:  ['Is Alice a real person or a fictional character?', 'Алиса — настоящий человек или вымышленный персонаж?'],
  q3:  ['Who created this character?', 'Кто придумал этого персонажа?'],
  q4:  ['Who’s Humpty Dumpty? What does he look like?', 'Кто такой Шалтай-Болтай? Как он выглядит?'],
  t1b: ['Read the short text and check your answers.', 'Прочитай короткий текст и проверь свои ответы.'],
  c1:  ['<b class="nb">Lewis Carroll</b> <b class="nb">(1832–1898)</b> is a very famous English writer of books for children.', 'Льюис Кэрролл (1832–1898) — очень известный английский писатель, автор книг для детей.', 'Lewis Carroll, eighteen thirty-two to eighteen ninety-eight, is a very famous English writer of books for children.'],
  c2:  ['His most famous books include <b>Alice’s Adventures in Wonderland</b> and <b>Through the Looking Glass</b>.', 'Среди его самых известных книг — «Приключения Алисы в Стране чудес» и «Алиса в Зазеркалье».'],
  c3:  ['These books are about the adventures of Alice, a little girl, in a strange place called Wonderland.', 'Эти книги — о приключениях маленькой девочки Алисы в странном месте под названием Страна чудес.'],
  c4:  ['The extract is a short dialogue from the second book.', 'Этот отрывок — короткий диалог из второй книги.'],
  c5:  ['Alice is talking to Humpty Dumpty, an egg with a nose and a mouth!', 'Алиса разговаривает с Шалтаем-Болтаем — яйцом с носом и ртом!'],
  a1:  ['It is a book about the adventures of a little girl in a strange place called Wonderland.', 'Это книга о приключениях маленькой девочки в странном месте под названием Страна чудес.'],
  a2:  ['She is a fictional character.', 'Она вымышленный персонаж.'],
  a3:  ['Lewis Carroll, a very famous English writer.', 'Льюис Кэрролл, очень известный английский писатель.'],
  a4:  ['He is an egg with a nose and a mouth!', 'Он яйцо с носом и ртом!'],
  // how the books began
  hb:  ['The boat story', 'История на лодке'],
  b1:  ['It is 4 July 1862.', '4 июля 1862 года.', 'It is the fourth of July, eighteen sixty-two.'],
  b2:  ['Lewis Carroll is on a boat with a friend and three sisters.', 'Льюис Кэрролл катается на лодке с другом и тремя сёстрами.'],
  b3:  ['He is telling the girls a story about a little girl called Alice.', 'Он рассказывает девочкам историю о маленькой девочке по имени Алиса.'],
  b4:  ['One of the sisters is Alice Liddell. She is a real girl!', 'Одна из сестёр — Алиса Лидделл. Она настоящая девочка!'],
  k1t: ['Alice’s Adventures in Wonderland', '«Приключения Алисы в Стране чудес»'],
  k1:  ['In the first book, Alice follows the White Rabbit and meets the Cheshire Cat.', 'В первой книге Алиса бежит за Белым Кроликом и встречает Чеширского Кота.'],
  k2t: ['Through the Looking Glass', '«Алиса в Зазеркалье»'],
  k2:  ['In the second book, she goes through a mirror and meets Humpty Dumpty.', 'Во второй книге она проходит сквозь зеркало и встречает Шалтая-Болтая.'],
  // exercise 2
  t2a: ['Skim through the dialogue and find a word beginning with <i>un-</i>.', 'Просмотри диалог и найди слово, которое начинается с un-.', 'Skim through the dialogue and find a word beginning with U, N.'],
  d6:  ['They gave it to me, for an unbirthday present!', 'Они подарили мне его на день нерождения!'],
  d7:  ['I beg your pardon?', 'Простите?'],
  d8:  ['I’m not offended.', 'Я не обиделся.'],
  u0:  [un('birthday'), 'день нерождения', 'unbirthday'],
  u1:  ['What does it mean?', 'Что оно значит?'],
  u1a: ['Any day when it isn’t your birthday.', 'Любой день, когда у тебя нет дня рождения.'],
  u2:  ['When do we use this prefix?', 'Когда мы используем эту приставку?'],
  u2a: ['When we want to say the opposite: <b class="un">un-</b> means “not”.', 'Когда хотим сказать наоборот: un- значит «не».', 'When we want to say the opposite. This prefix means, not.'],
  t2b: ['Form opposites with the following words.', 'Образуй противоположные по значению слова.'],
  friendly: ['friendly', 'дружелюбный'],   unfriendly: [un('friendly'), 'недружелюбный', 'unfriendly'],
  happy:    ['happy', 'счастливый'],        unhappy:    [un('happy'), 'несчастный', 'unhappy'],
  lucky:    ['lucky', 'везучий'],           unlucky:    [un('lucky'), 'невезучий', 'unlucky'],
  kind:     ['kind', 'добрый'],             unkind:     [un('kind'), 'недобрый', 'unkind'],
  real:     ['real', 'настоящий'],          unreal:     [un('real'), 'ненастоящий, сказочный', 'unreal'],
  inaccurate:  ['<b class="un in">in</b>accurate', 'неточный', 'inaccurate'],
  independent: ['<b class="un in">in</b>dependent', 'независимый', 'independent'],
  // exercise 3
  t3:  ['Listen, read and answer questions 1-4.', 'Послушай, прочитай и ответь на вопросы 1–4.', 'Listen, read and answer questions one to four.'],
  r1:  ['What is Humpty Dumpty’s present?', 'Какой подарок у Шалтая-Болтая?'],
  r1a: ['It’s a belt.', 'Это пояс.'], r1b: ['It’s a cravat.', 'Это шейный платок.'], r1c: ['It’s a crown.', 'Это корона.'],
  d2:  ['It’s a cravat, child, and a beautiful one, as you say.', 'Это шейный платок, дитя, и, как ты говоришь, красивый.'],
  r2:  ['Is it his birthday today?', 'У него сегодня день рождения?'],
  r2a: ['Yes, it is.', 'Да.'], r2b: ['No, it isn’t.', 'Нет.'],
  d10: ['A present people give you when it isn’t your birthday, of course!', 'Конечно же, это подарок, который тебе дарят не в день рождения!'],
  r3:  ['Who gave the unbirthday present to him?', 'Кто подарил ему подарок на день нерождения?'],
  r3a: ['Alice.', 'Алиса.'], r3b: ['The White Rabbit.', 'Белый Кролик.'], r3c: ['The White King and Queen.', 'Белый Король и Белая Королева.'],
  d3:  ['It’s a present from the White King and Queen!', 'Это подарок от Белого Короля и Белой Королевы!'],
  r4:  ['Why does Humpty Dumpty like unbirthday presents?', 'Почему Шалтаю-Болтаю нравятся подарки на день нерождения?'],
  r4a: ['Because he can get them 364 days a year.', 'Потому что их можно получать 364 дня в году.', 'Because he can get them three hundred and sixty-four days a year.'],
  r4b: ['Because they are very big.', 'Потому что они очень большие.'], r4c: ['Because Alice likes them.', 'Потому что они нравятся Алисе.'],
  d19: ['Then that shows that there are three hundred and <span class="nb">sixty-four</span> days when you might get unbirthday presents …', 'Значит, есть триста шестьдесят четыре дня, когда ты можешь получать подарки на день нерождения…'],
  // exercise 4
  t4:  ['Write the names of your family members and their birthdays. Then make a list of presents for them.', 'Напиши имена членов своей семьи и их дни рождения. Затем составь для них список подарков.'],
  p1: ['a book', 'книга'], p2: ['flowers', 'цветы'], p3: ['a scarf', 'шарф'], p4: ['a cup', 'чашка'], p5: ['chocolates', 'шоколадные конфеты'],
  p6: ['a board game', 'настольная игра'], p7: ['a photo album', 'фотоальбом'], p8: ['a toy', 'игрушка'], p9: ['a T-shirt', 'футболка'], p10: ['a puzzle', 'пазл'],
  // study skills
  s0:  ['Reading widely', 'Читай много и разное'],
  s1:  ['Reading outside class will help you increase your vocabulary and improve your English.', 'Чтение вне уроков поможет тебе расширить словарный запас и улучшить английский.'],
  s2:  ['Read books, newspapers and magazines or browse the net.', 'Читай книги, газеты и журналы или заходи в интернет.'],
};
// These sentences of the dialogue sound with the voices of the storybook "Through the Looking Glass" (alice-looking-glass/voice).
const TALE = {d2:2, d3:3, d6:6, d7:7, d8:8, d10:10, d19:19};
const PAGES = [
  {kind:'read',  pic:'cravat',     ex:'1a', task:'t1a', list:['q1','q2','q3','q4']},
  {kind:'read',  pic:'portrait',   ex:'1b', task:'t1b', text:['c1','c2','c3']},
  {kind:'read',  pic:'unbirthday', ex:'1b', task:'t1b', text:['c4','c5']},
  {kind:'check', ex:'1b', task:'t1b', rows:[['q1','a1','wonder'],['q2','a2','alice'],['q3','a3','carroll'],['q4','a4','humpty']]},
  {kind:'read',  pic:'boat',       head:'hb', text:['b1','b2','b3','b4']},
  {kind:'books', books:[['cat','1865','k1t','k1'],['mirror','1871','k2t','k2']]},
  {kind:'find',  ex:'2a', task:'t2a', pics:['king-queen']},
  {kind:'cards', ex:'2b', task:'t2b', words:['friendly','happy','lucky','kind','real']},
  {kind:'ask',   ex:'3', task:'t3', steps:[
    {q:'r1', o:['r1a','r1b','r1c'], ok:1, pic:'cravat',     line:['H','d2']},
    {q:'r2', o:['r2a','r2b'],       ok:1, pic:'unbirthday', line:['H','d10']},
    {q:'r3', o:['r3a','r3b','r3c'], ok:2, pic:'unbirthday', then:'king-queen', line:['H','d3']},
    {q:'r4', o:['r4a','r4b','r4c'], ok:0, pic:'paper',   line:['H','d19']}]},
  {kind:'gifts', ex:'4', task:'t4', rows:4, chips:['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10']},
  {kind:'read',  pic:'mirror',     study:true, head:'s0', text:['s1','s2']},
];
// Left outline of the figures in each painting (x, y in its own 1672 x 941 pixels): the text flows around it.
const OUTLINE = {
  cravat:     [[760,0],[760,150],[695,190],[680,240],[625,310],[622,375],[640,410],[590,470],[585,500],[545,545],[505,590],[497,660],[520,720],[610,745],[610,941]],
  unbirthday: [[760,0],[690,150],[617,195],[617,250],[590,300],[550,360],[503,430],[498,490],[522,560],[505,600],[500,640],[450,690],[446,760],[425,830],[395,941]],
  portrait:   [[890,0],[890,941]],
  boat:       [[900,0],[860,170],[700,300],[628,372],[628,420],[640,470],[602,560],[610,640],[660,705],[600,760],[590,941]],
  mirror:     [[930,0],[930,190],[850,330],[790,420],[700,500],[610,590],[525,680],[470,705],[470,745],[540,765],[540,941]],
};
// In the boat a soft golden ring shows who the sentence is about (x, y, radius in the painting).
const RING = {b2:[893,395,78], b3:[893,395,78], b4:[1198,425,72]};
