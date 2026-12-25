/* Four kinds of questions in the Present Continuous. The places −1, 0, 1, 2 follow the table in the pupil's grammar book.
   A word is 'text|voice|id' ; the id tells from which word of the sentence it comes. */
const nb = '\u00a0';
export const HEAD = [['−1-е место', 'вопросительное слово'], ['0-е место', 'is / are'], ['1-е место', 'кто?'], ['2-е место', 'что делает?'], ['хвостик', 'isn’t he?']];
export const TYPES = ['Общий', 'Специальный', 'Альтернативный', 'Разделительный'], CLUE = ['Is … ?', 'What … ?', '… or … ?', '… , isn’t he?'];
const S = [[], [], ['Tony|tony|tony'], ['is|is|is', 'eating|eating|eating', 'pizza.|pizza|pizza']];
export const PAGES = [
  { id: 'cover', bg: 'duo' },
  { id: 'place', bg: 'tony', title: 'У каждого слова своё место', rule: 'В предложении заняты 1-е и 2-е места. Места −1 и 0 ждут вопрос.', rows: [[S, 's']], ru: 'Тони ест пиццу.', play: ['s'] },
  { id: 'q', bg: 'tony', title: 'Общий вопрос', rule: 'Слово is встаёт на 0-е место.', s: S, sv: 's', sru: 'Тони ест пиццу.', q: [[], ['Is|is|is'], ['Tony|tony|tony'], ['eating|eating|eating', 'pizza?|pizza|pizza']], qv: 'q_gen', qru: 'Тони ест пиццу?', a: ['Yes, he is.', 'Да.', 'a_yes'] },
  { id: 'q', bg: 'tony', title: 'Специальный вопрос', rule: 'Вопросительное слово – на −1-е место, is – на 0-е.', s: S, sv: 's', sru: 'Тони ест пиццу.', gone: 'pizza', q: [['What|what|pizza'], ['is|is|is'], ['Tony|tony|tony'], ['eating?|eating|eating']], qv: 'q_wh', qru: 'Что ест Тони?', a: ['Pizza.', 'Пиццу.', 'a_pizza'] },
  { id: 'any', bg: 'duo', title: 'Спроси о любом слове', s: [[], [], ['Tony|tony|tony'], ['is|is|is', 'eating|eating|eating', 'pizza|pizza|pizza', `with${nb}Sam|withsam|sam`, `at${nb}a${nb}café.|atacafe|cafe`]], sv: 'slong', sru: 'Тони ест пиццу с Сэмом в кафе.', asks: [
    { chip: 'Что?', gone: 'pizza', q: [['What|what|pizza'], ['is|is|is'], ['Tony|tony|tony'], ['eating?|eating|eating']], qv: 'q_wh', qru: 'Что ест Тони?', a: ['Pizza.', 'Пиццу.', 'a_pizza'] },
    { chip: 'Где?', gone: 'cafe', q: [['Where|where|cafe'], ['is|is|is'], ['Tony|tony|tony'], ['eating|eating|eating', 'pizza?|pizza|pizza']], qv: 'q_where', qru: 'Где Тони ест пиццу?', a: ['At a café.', 'В кафе.', 'a_cafe'] },
    { chip: 'С кем?', gone: 'sam', note: 'with остаётся в конце.', q: [['Who|who|sam'], ['is|is|is'], ['Tony|tony|tony'], ['eating|eating|eating', 'pizza|pizza|pizza', '*with?|with|sam']], qv: 'q_with', qru: 'С кем Тони ест пиццу?', a: ['With Sam.', 'С Сэмом.', 'a_withsam'] },
    { chip: 'Кто?', gone: 'tony', note: 'Who встаёт на 1-е место. Слово is не прыгает.', q: [[], [], ['Who|who|tony'], ['is|is|is', 'eating|eating|eating', 'pizza?|pizza|pizza']], qv: 'q_who', qru: 'Кто ест пиццу?', a: ['Tony is.', 'Тони.', 'a_tony'] }] },
  { id: 'q', bg: 'tony', title: 'Альтернативный вопрос', rule: 'Это общий вопрос со словом or (или).', s: S, sv: 's', sru: 'Тони ест пиццу.', q: [[], ['Is|is|is'], ['Tony|tony|tony'], ['eating|eating|eating', 'pizza|pizza|pizza', '*or|or', 'pasta?|pasta']], qv: 'q_or', qru: 'Тони ест пиццу или пасту?', a: ['Pizza.', 'Пиццу.', 'a_pizza'] },
  { id: 'q', bg: 'tony', tail: 1, title: 'Разделительный вопрос', rule: 'Предложение не меняется. В конце – хвостик: is → isn’t.', sign: ['+', '−'], s: S, sv: 's', sru: 'Тони ест пиццу.', q: [[], [], ['Tony|tony|tony'], ['is|is|is', 'eating|eating|eating', 'pizza,|pizza|pizza'], ['isn’t|isnt|is', 'he?|he|tony']], qv: 'q_tag', qru: 'Тони ест пиццу, не так ли?', a: ['Yes, he is.', 'Да.', 'a_yes'] },
  { id: 'q', bg: 'tony', tail: 1, title: 'Разделительный вопрос', rule: 'Предложение с not – хвостик без not: isn’t → is.', sign: ['−', '+'], s: [[], [], ['Tony|tony|tony'], ['isn’t|isnt|is', 'eating|eating|eating', 'pasta.|pasta|pizza']], sv: 's_neg', sru: 'Тони не ест пасту.', q: [[], [], ['Tony|tony|tony'], ['isn’t|isnt|is', 'eating|eating|eating', 'pasta,|pasta|pizza'], ['is|is|is', 'he?|he|tony']], qv: 'q_tag2', qru: 'Тони не ест пасту, ведь так?', a: ['No, he isn’t.', 'Нет.', 'a_no'] },
  { id: 'all', bg: 'room', tail: 1, title: 'Одно предложение – четыре вопроса', rows: [
    ['Предложение', [[], [], ['Tony'], ['is', `eating${nb}pizza.`]], 's', 'Тони ест пиццу.'],
    [TYPES[0], [[], ['*Is'], ['Tony'], [`eating${nb}pizza?`]], 'q_gen', 'Тони ест пиццу?'],
    [TYPES[1], [['*What'], ['is'], ['Tony'], ['eating?']], 'q_wh', 'Что ест Тони?'],
    [TYPES[2], [[], ['Is'], ['Tony'], [`eating${nb}pizza`, '*or', 'pasta?']], 'q_or', 'Тони ест пиццу или пасту?'],
    [TYPES[3], [[], [], ['Tony'], ['is', `eating${nb}pizza,`], ['*isn’t', '*he?']], 'q_tag', 'Тони ест пиццу, не так ли?']] },
  { id: 'sort', bg: 'duo', tail: 1, title: 'Which question is it?', tv: 'i_which', tru: 'Какой это вопрос?', items: [
    [0, 'u_gen', 'Мэри танцует?', [[], ['*Is'], ['Mary'], ['dancing?']]],
    [1, 'u_wh', 'Что держит Сью?', [['*What'], ['is'], ['Sue'], ['holding?']]],
    [3, 'u_tag', 'Лиз улыбается, не так ли?', [[], [], ['Liz'], ['is', 'smiling,'], ['*isn’t', '*she?']]],
    [2, 'u_or', 'Стив сидит или стоит?', [[], ['Is'], ['Steve'], ['sitting', '*or', 'standing?']]],
    [0, 't_gen', 'Детям весело?', [[], ['*Are'], [`the${nb}children`], ['having', 'fun?']]],
    [3, 'u_tag2', 'Стив ведь не ест?', [[], [], ['Steve'], ['isn’t', 'eating,'], ['*is', '*he?']]],
    [1, 't_wh', 'Где они играют?', [['*Where'], ['are'], ['they'], ['playing?']]],
    [2, 't_or', 'Ты читаешь или пишешь?', [[], ['Are'], ['you'], ['reading', '*or', 'writing?']]]] },
  { id: 'build', bg: 'room', tail: 1, photo: 'photo1', n: 1, type: 0, cue: ['Steve and Liz / throw streamers', '?'], sol: [[], ['are|are'], [`Steve${nb}and${nb}Liz|steveandliz`], ['throwing|throwing', 'streamers|streamers']], tray: ['throwing', `Steve${nb}and${nb}Liz`, 'is', 'streamers', 'are', 'throw'], end: '?', qv: 'b_gen', qru: 'Стив и Лиз бросают серпантин?', a: ['Yes, they are.', 'Да.', 'a_yesthey'] },
  { id: 'build', bg: 'room', tail: 1, photo: 'photo2', n: 2, type: 1, cue: ['', 'What', ' / Sam / drink?'], sol: [['what|what'], ['is|is'], ['Sam|sam'], ['drinking|drinking']], tray: ['drink', 'Sam', 'are', 'what', 'drinking', 'is'], end: '?', qv: 'b_wh', qru: 'Что пьёт Сэм?', a: ['Lemonade.', 'Лимонад.', 'a_lemonade'] },
  { id: 'build', bg: 'room', tail: 1, photo: 'photo3', n: 3, type: 2, cue: ['the clowns / dance / ', 'or', ' / sleep?'], sol: [[], ['are|are'], [`the${nb}clowns|clowns`], ['dancing|dancing', 'or|or', 'sleeping|sleeping']], tray: ['dancing', 'is', `the${nb}clowns`, 'or', 'dance', 'are', 'sleeping'], end: '?', qv: 'b_or', qru: 'Клоуны танцуют или спят?', a: ['They are dancing.', 'Они танцуют.', 'a_dancing'] },
  { id: 'build', bg: 'room', tail: 1, photo: 'photo4', n: 4, type: 3, cue: ['Sue / sing / ', `isn’t${nb}she?`], sol: [[], [], ['Sue|sue'], ['is|is', 'singing|singing'], [`isn’t${nb}she|isntshe`]], comma: 'singing', tray: [`doesn’t${nb}she`, 'is', 'singing', 'sing', 'Sue', `isn’t${nb}she`], end: '?', qv: 'b_tag', qru: 'Сью поёт, не так ли?', a: ['Yes, she is.', 'Да.', 'a_yesshe'] },
  { id: 'speak', bg: 'room', tail: 1, photo: 'party', wide: 1, title: 'Look at the party. Ask your partner four questions.', tv: 'i_party', tru: 'Посмотри на вечеринку. Задай соседу четыре вопроса.', rows: [
    [TYPES[0], [[], ['Is'], ['…'], ['… ?']]], [TYPES[1], [['What'], ['is'], ['…'], ['… ?']]], [TYPES[2], [[], ['Is'], ['…'], ['…', '*or', '… ?']]], [TYPES[3], [[], [], ['…'], ['is', '… ,'], ['isn’t', '… ?']]]] },
];
export const VOICE = { is: 'is', are: 'are', what: 'what', or: 'or', throwing: 'throwing', throw: 'throw', streamers: 'streamers', drinking: 'drinking', drink: 'drink', Sam: 'sam', Sue: 'sue', dancing: 'dancing', dance: 'dance', sleeping: 'sleeping', singing: 'singing', sing: 'sing', [`Steve${nb}and${nb}Liz`]: 'steveandliz', [`the${nb}clowns`]: 'clowns', [`isn’t${nb}she`]: 'isntshe', [`doesn’t${nb}she`]: 'doesntshe' };
