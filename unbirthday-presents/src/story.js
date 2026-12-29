// Spotlight 6, Extensive Reading 5, page 53, exercises 3 and 4: texts and tasks as in the book.
// id: [English on the page, Russian (only with RU), what the voice says if it differs]. Its recording is voice/<id>.mp3.
// d1..d20 and L1..L4 are cut from the textbook recording (tools/cut.py), the rest is Elliot from Vibi (../lewis-carroll/tools/record.py).
const SAY = {
  t3:  ['Listen, read and answer questions 1-4.', 'Послушай, прочитай и ответь на вопросы 1–4.', 'Listen, read and answer questions one to four.'],
  d1:  ['What a beautiful belt you’ve got!', 'Какой у вас красивый пояс!'],
  d2:  ['It’s a cravat, child, and a beautiful one, as you say.', 'Это шейный платок, дитя, и, как ты говоришь, красивый.'],
  d3:  ['It’s a present from the White King and Queen!', 'Это подарок от Белого Короля и Белой Королевы!'],
  d4:  ['There now!', 'Вот так-то!'],
  d5:  ['Is it really?', 'Правда?'],
  d6:  ['They gave it to me, for an unbirthday present!', 'Они подарили мне его на день нерождения!'],
  d7:  ['I beg your pardon?', 'Простите?'],
  d8:  ['I’m not offended.', 'Я не обиделся.'],
  d9:  ['I mean, what is an unbirthday present?', 'Я хотела спросить, что такое подарок на день нерождения?'],
  d10: ['A present people give you when it isn’t your birthday, of course!', 'Конечно же, это подарок, который тебе дарят не в день рождения!'],
  d11: ['I like birthday presents best.', 'Мне больше всего нравятся подарки на день рождения.'],
  d12: ['You don’t know what you are talking about!', 'Ты сама не знаешь, о чём говоришь!'],
  d13: ['How many days are there in a year?', 'Сколько дней в году?'],
  d14: ['Three hundred and <span class="nb">sixty-five.</span>', 'Триста шестьдесят пять.'],
  d15: ['And how many birthdays have you?', 'А сколько у тебя дней рождения?'],
  d16: ['One.', 'Один.'],
  d17: ['I’d rather see that on paper.', 'Я бы предпочёл увидеть это на бумаге.'],
  d18: ['<i class="note">(writing on a piece of paper)</i> <span class="nb">365 − 1 = 364</span>', '(пишет на листке бумаги) 365 − 1 = 364'],
  d19: ['Then that shows that there are three hundred and <span class="nb">sixty-four</span> days when you might get unbirthday <span class="nb">presents …</span>', 'Значит, есть триста шестьдесят четыре дня, когда ты можешь получать подарки на день нерождения…'],
  d20: ['<span class="nb">Certainly …</span>', 'Конечно…'],
  r1:  ['What is Humpty Dumpty’s present?', 'Какой подарок у Шалтая-Болтая?'],
  r1a: ['It’s a belt.', 'Это пояс.'], r1b: ['It’s a cravat.', 'Это шейный платок.'], r1c: ['It’s a crown.', 'Это корона.'],
  r2:  ['Is it his birthday today?', 'У него сегодня день рождения?'],
  r2a: ['Yes, it is.', 'Да.'], r2b: ['No, it isn’t.', 'Нет.'],
  r3:  ['Who gave the unbirthday present to him?', 'Кто подарил ему подарок на день нерождения?'],
  r3a: ['Alice.', 'Алиса.'], r3b: ['The White Rabbit.', 'Белый Кролик.'], r3c: ['The White King and Queen.', 'Белый Король и Белая Королева.'],
  r4:  ['Why does Humpty Dumpty like unbirthday presents?', 'Почему Шалтаю-Болтаю нравятся подарки на день нерождения?'],
  r4a: ['Because he can get them 364 days a year.', 'Потому что их можно получать 364 дня в году.', 'Because he can get them three hundred and sixty-four days a year.'],
  r4b: ['Because they are very big.', 'Потому что они очень большие.'], r4c: ['Because Alice likes them.', 'Потому что они нравятся Алисе.'],
  t3b: ['Take roles and read out the dialogue.', 'Распределите роли и прочитайте диалог вслух.'],
  t4:  ['Write the names of your family members and their birthdays. Then make a list of presents for them.', 'Напиши имена членов своей семьи и их дни рождения. Затем составь для них список подарков.'],
  p1: ['a book', 'книга'], p2: ['flowers', 'цветы'], p3: ['a scarf', 'шарф'], p4: ['a cup', 'чашка'], p5: ['chocolates', 'шоколадные конфеты'],
  p6: ['a board game', 'настольная игра'], p7: ['a photo album', 'фотоальбом'], p8: ['a toy', 'игрушка'], p9: ['a T-shirt', 'футболка'], p10: ['a puzzle', 'пазл'],
};
// The dialogue on four pages: A = Alice, H = Humpty Dumpty, then the sentences of the turn.
const TALK = [
  {pic:'cravat',     turns:[['A','d1'],['H','d2','d3','d4'],['A','d5']]},
  {pic:'king-queen', turns:[['H','d6'],['A','d7'],['H','d8'],['A','d9'],['H','d10']]},
  {pic:'unbirthday', turns:[['A','d11'],['H','d12','d13'],['A','d14'],['H','d15'],['A','d16']]},
  {pic:'paper',      turns:[['H','d17'],['A','d18'],['H','d19'],['A','d20']]},
];
// The textbook recording of each page: when every sentence starts, in seconds (printed by tools/cut.py).
const HEAR = {
  L1: [[3.04,'d1'],[5.64,'d2'],[11.52,'d3'],[15.42,'d4'],[17.08,'d5']],
  L2: [[0.12,'d6'],[4.26,'d7'],[5.60,'d8'],[7.52,'d9'],[10.88,'d10']],
  L3: [[0.08,'d11'],[2.44,'d12'],[6.30,'d13'],[9.46,'d14'],[11.56,'d15'],[14.76,'d16']],
  L4: [[0.18,'d17'],[3.58,'d18'],[10.16,'d19'],[19.18,'d20']],
};
const PAGES = [
  {kind:'talk',  ex:'3', task:'t3', steps:TALK},
  {kind:'ask',   ex:'3', task:'t3', steps:[
    {q:'r1', o:['r1a','r1b','r1c'], ok:1, pic:'cravat',     line:['H','d2']},
    {q:'r2', o:['r2a','r2b'],       ok:1, pic:'unbirthday', line:['H','d10']},
    {q:'r3', o:['r3a','r3b','r3c'], ok:2, pic:'unbirthday', then:'king-queen', line:['H','d3']},
    {q:'r4', o:['r4a','r4b','r4c'], ok:0, pic:'paper',      line:['H','d19']}]},
  {kind:'roles', ex:'3', task:'t3b', steps:[null,...TALK]},
  {kind:'gifts', ex:'4', task:'t4', rows:4, chips:['p1','p2','p3','p4','p5','p6','p7','p8','p9','p10']},
];
