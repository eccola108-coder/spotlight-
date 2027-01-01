// The exercise exactly as the book prints it. {n} is a gap, (…) the words in brackets, [n:…] the words that give gap n away.
export const TASK = 'Put the verbs in the correct tense. Name the tense.';
export const ASK = { word: 'Put the verb in the correct tense.', tense: 'Name the tense.' };
export const TENSES = { pc: 'Present Continuous', ps: 'Present Simple', past: 'Past Simple' };
export const TALKS = [
  { bg: ['#dff1f7', '#aed8e8', '#86bcd3'], lines: [
    ['A', 'Where’s Bob?', 'Где Боб?'],
    ['B', 'In the park. He {0} (play) with his friends. He [1:always] {1} (play) in the park [1:on Sundays].', 'В парке. Он играет с друзьями. По воскресеньям он всегда играет в парке.']] },
  { bg: ['#ece7f9', '#c6bbe8', '#a497d2'], lines: [
    ['A', 'What {2} (she/do)?', 'Что она делает?'],
    ['B', 'She [3:has just done] her homework and {3} (watch) TV.', 'Она только что сделала уроки и смотрит телевизор.']] },
  { bg: ['#fdeccd', '#f5cf97', '#e4ad69'], lines: [
    ['A', 'Where {4} (they/go) [4,5:yesterday]?', 'Куда они ходили вчера?'],
    ['B', 'To the supermarket.', 'В супермаркет.'],
    ['A', '{5} (you/go) with them?', 'Ты ходил (ходила) с ними?']] },
  { bg: ['#dcf2ea', '#a7d8c8', '#7cbcaa'], lines: [
    ['A', 'Tim {6} (not/work) [6:at present]. He {7} (lose) his job [7:last month].', 'Тим сейчас не работает. В прошлом месяце он потерял работу.'],
    ['B', 'Really? {8} (he/look) for a job?', 'Правда? Он ищет работу?']] },
];
// the reels: every helper verb of these tenses, and the four real forms of the verb
export const AUX = ['–', 'am', 'is', 'are', '–', 'do', 'does', 'did'];
// say: the answer in pieces — h helper, s subject or not, v verb, e ending; pic: the clip, wood: whose bare wood stands there first
export const GAPS = [
  { t: 0, aux: 'is', forms: ['play', 'plays', 'playing', 'played'], key: 2, tense: 'pc', fx: 'ing', pic: 'park', when: 'now',
    say: [['is', 'h'], [' play', 'v'], ['ing', 'e']], why: 'Боб <b>сейчас</b> в парке, игра идёт прямо в этот момент: <b>is + playing</b>.' },
  { t: 0, aux: '–', forms: ['play', 'plays', 'playing', 'played'], key: 1, tense: 'ps', fx: 's', pic: 'park', seasons: true, when: 'always · on Sundays',
    say: [['play', 'v'], ['s', 'e']], why: '<b>Always, on Sundays</b>: он делает это снова и снова. He → <b>plays</b>, с окончанием -s.' },
  { t: 1, aux: 'is', sub: 'she', forms: ['do', 'does', 'doing', 'did'], key: 2, tense: 'pc', fx: 'ask', pic: 'what', when: 'now',
    say: [['is', 'h'], [' she', 's'], [' do', 'v'], ['ing', 'e']], why: 'Спрашиваем, что она делает <b>сейчас</b>. В вопросе <b>is</b> стоит перед she: is she doing?' },
  { t: 1, aux: 'is', forms: ['watch', 'watches', 'watching', 'watched'], key: 2, tense: 'pc', fx: 'ing', pic: 'tv', wood: 'what', when: 'now',
    say: [['is', 'h'], [' watch', 'v'], ['ing', 'e']], why: 'Уроки она уже сделала, а телевизор смотрит <b>сейчас</b>: <b>is + watching</b>.' },
  { t: 2, aux: 'did', sub: 'they', forms: ['go', 'goes', 'going', 'went'], key: 0, tense: 'past', fx: 'ask', pic: 'went', when: 'yesterday',
    say: [['did', 'h'], [' they', 's'], [' go', 'v']], why: '<b>Yesterday</b> — это было вчера. Вопрос: <b>did</b> + they + <b>go</b>. После did глагол стоит в начальной форме.' },
  { t: 2, aux: 'did', sub: 'you', forms: ['go', 'goes', 'going', 'went'], key: 0, tense: 'past', fx: 'ask', cap: 'D', pic: 'you', when: 'yesterday',
    say: [['Did', 'h'], [' you', 's'], [' go', 'v']], why: 'Разговор всё ещё о том, что было <b>вчера</b>: <b>Did</b> + you + <b>go</b>?' },
  { t: 3, aux: 'is', sub: 'not', forms: ['work', 'works', 'working', 'worked'], key: 2, tense: 'pc', fx: 'not', pic: 'home', when: 'at present',
    say: [['is', 'h'], ['n’t', 's'], [' work', 'v'], ['ing', 'e']], why: '<b>At present</b> = сейчас, в настоящее время: is + not + working = <b>isn’t working</b>.' },
  { t: 3, aux: '–', forms: ['lose', 'loses', 'losing', 'lost'], key: 3, tense: 'past', fx: 'lost', pic: 'lost', when: 'last month',
    say: [['los', 'v'], ['t', 'e']], why: '<b>Last month</b> — это было в прошлом месяце. Lose — неправильный глагол: lose → <b>lost</b>.' },
  { t: 3, aux: 'is', sub: 'he', forms: ['look', 'looks', 'looking', 'looked'], key: 2, tense: 'pc', fx: 'ask', cap: 'I', pic: 'looking', when: 'now',
    say: [['Is', 'h'], [' he', 's'], [' look', 'v'], ['ing', 'e']], why: 'Спрашиваем, чем он занят <b>сейчас, в эти дни</b>. В вопросе <b>Is</b> стоит перед he: Is he looking?' },
];
export const CLIPS = /*CLIPS*/{};
