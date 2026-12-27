// The word list of Module 5b in the order of the book. s = the sentence, * marks the word in it.
const WORDS = [
  { id: 'beover', en: 'be over', ru: 'заканчиваться', s: 'The party *is over*. Good night!', sr: 'Праздник закончился. Спокойной ночи!' },
  { id: 'celebration', en: 'celebration', ipa: '/ˌseləˈbreɪʃᵊn/', ru: 'празднование', s: 'Welcome to the *celebration*!', sr: 'Добро пожаловать на праздник!' },
  { id: 'cleanup', en: 'clean up', ipa: '/kliːn ʌp/', ru: 'прибирать(ся)', s: 'Let’s *clean up* the room.', sr: 'Давай приберёмся в комнате.' },
  { id: 'comeover', en: 'come over', ru: 'заходить (в гости)', s: 'Can you *come over* on Saturday?', sr: 'Можешь зайти в гости в субботу?' },
  { id: 'cool', en: 'cool', ipa: '/kuːl/', ru: 'классный', s: 'Your sunglasses are really *cool*!', sr: 'Твои солнечные очки такие классные!' },
  { id: 'costume', en: 'costume', ipa: '/ˈkɒstjuːm/', ru: 'костюм (театральный)', s: 'Look at my *costume*! I’m a piece of cheese!', sr: 'Смотри, какой у меня костюм! Я кусочек сыра!' },
  { id: 'dressup', en: 'dress up', ipa: '/dres ʌp/', ru: 'наряжаться', s: 'Let’s *dress up*! I love this hat.', sr: 'Давай нарядимся! Мне очень нравится эта шляпа.' },
  { id: 'exchange', en: 'exchange', ipa: '/ɪksˈtʃeɪndʒ/', ru: 'обменивать(ся)', s: 'Let’s *exchange* cards!', sr: 'Давай обменяемся открытками!' },
  { id: 'gang', en: 'gang', ipa: '/ɡæŋ/', ru: 'банда', s: 'There are five friends in our *gang*.', sr: 'В нашей банде пять друзей.' },
  { id: 'guest', en: 'guest', ipa: '/ɡest/', ru: 'гость', s: 'Our *guest* is very tall!', sr: 'Наш гость очень высокий!' },
  { id: 'offer', en: 'offer', ipa: '/ˈɒfə/', ru: 'предлагать', s: 'Can I *offer* you some cake?', sr: 'Можно предложить тебе пирожное?' },
  { id: 'pumpkin', en: 'pumpkin', ipa: '/ˈpʌmpkɪn/', ru: 'тыква', s: 'This *pumpkin* is bigger than me!', sr: 'Эта тыква больше меня!' },
  { id: 'runout', en: 'run out of', ipa: '/rʌn aʊt əv/', ru: 'исчерпать, закончиться', s: 'We have *run out of* juice.', sr: 'У нас закончился сок.' },
  { id: 'terrify', en: 'terrify', ipa: '/ˈterɪfaɪ/', ru: 'пугать, ужасать', s: 'Ghosts *terrify* me!', sr: 'Привидения меня ужасно пугают!' },
  { id: 'thanks', en: 'Thanksgiving', ipa: '/ˌθæŋksˈɡɪvɪŋ/', ru: 'День благодарения', s: 'We have a big dinner on *Thanksgiving*.', sr: 'В День благодарения у нас большой ужин.' },
  { id: 'traditional', en: 'traditional', ipa: '/trəˈdɪʃənᵊl/', ru: 'традиционный', s: 'The bear plays a *traditional* song.', sr: 'Медведь играет традиционную песню.' },
  { id: 'witch', en: 'witch', ipa: '/wɪtʃ/', ru: 'ведьма', s: 'The *witch* is making green soup.', sr: 'Ведьма варит зелёный суп.' },
  { id: 'wreath', en: 'wreath', ipa: '/riːθ/', ru: 'венок, гирлянда', s: 'This *wreath* is for you!', sr: 'Этот венок для тебя!' },
  { id: 'bobbing', en: 'bobbing for apples', ru: 'вылавливание яблока из таза с водой без помощи рук (игра)', s: '*Bobbing for apples* is fun, but your nose gets wet.', sr: 'Вылавливать яблоки ртом весело, но нос становится мокрым.' },
  { id: 'exgifts', en: 'exchange gifts', ru: 'обмениваться подарками', s: 'Friends *exchange gifts* at the party.', sr: 'Друзья обмениваются подарками на празднике.' },
  { id: 'joingame', en: 'join in a game', ru: 'присоединяться к игре', s: 'Come and *join in a game* with us!', sr: 'Иди сюда и присоединяйся к нашей игре!' },
  { id: 'guyfawkes', en: 'Guy Fawkes Day', ipa: '/ɡaɪ ˈfɔːks deɪ/', ru: 'День Гая Фокса', s: 'People make bonfires on *Guy Fawkes Day*.', sr: 'В День Гая Фокса люди разводят костры.' },
  { id: 'mayday', en: 'May Day', ipa: '/ˈmeɪ deɪ/', ru: '1 Мая', s: 'We dance around the pole on *May Day*.', sr: '1 Мая мы танцуем вокруг майского шеста.' },
  { id: 'tricks', en: 'perform tricks', ru: 'показывать фокусы', s: 'The fox can *perform tricks*.', sr: 'Лиса умеет показывать фокусы.' },
  { id: 'pintail', en: 'pin the tail on the donkey', ru: 'прикреплять ослу хвост (игра)', s: 'Close your eyes and *pin the tail on the donkey*!', sr: 'Закрой глаза и прикрепи ослу хвост!' },
  { id: 'patrick', en: 'St. Patrick’s Day', ru: 'День Святого Патрика', s: 'People wear green on *St. Patrick’s Day*.', sr: 'В День Святого Патрика люди носят зелёное.' },
  { id: 'streamers', en: 'throw streamers', ru: 'бросать серпантин', s: 'Let’s *throw streamers*!', sr: 'Давай бросать серпантин!' },
  { id: 'toffee', en: 'toffee apple', ru: 'яблоко в карамельной глазури', s: 'A *toffee apple* is sweet and sticky.', sr: 'Яблоко в карамели сладкое и липкое.' },
  { id: 'valentine', en: 'Valentine’s Day', ru: 'День Святого Валентина', s: '*Valentine’s Day* is on the 14th of February.', sr: 'День Святого Валентина — 14 февраля.' },
  { id: 'fireworks', en: 'watch the fireworks', alt: 'watch a fireworks display', ru: 'смотреть фейерверк', s: 'We *watch the fireworks* every year.', sr: 'Мы смотрим фейерверк каждый год.' },
  { id: 'wearcostumes', en: 'wear costumes', ru: 'надеть костюм героя', s: 'We all *wear costumes* at the party.', sr: 'На празднике мы все в костюмах героев.' }
];
const W = Object.fromEntries(WORDS.map(w => [w.id, w])), book = ids => WORDS.filter(w => ids.includes(w.id));
// the seven stops: the paint of the carriage, the sign on it and the words in its windows
const STOPS = [
  { k: 'valentine', sign: 'Valentine’s Day', w: ['valentine', 'comeover', 'exchange', 'exgifts'] },
  { k: 'patrick', sign: 'St. Patrick’s Day', w: ['patrick', 'gang', 'dressup', 'cool', 'joingame'] },
  { k: 'mayday', sign: 'May Day', w: ['mayday', 'wreath', 'traditional', 'tricks', 'celebration'] },
  { k: 'costume', sign: 'Costume party', w: ['costume', 'wearcostumes', 'witch', 'pumpkin', 'terrify', 'bobbing'] },
  { k: 'guyfawkes', sign: 'Guy Fawkes Day', w: ['guyfawkes', 'fireworks', 'toffee'] },
  { k: 'thanks', sign: 'Thanksgiving', w: ['thanks', 'guest', 'offer', 'runout'] },
  { k: 'birthday', sign: 'Birthday party', w: ['pintail', 'streamers', 'beover', 'cleanup'] }
];
STOPS.forEach(s => s.w.forEach(i => W[i].stop = s.k));
const G = {
  gifts: { valentine: 'the 14th of February, a day of love', comeover: 'to visit a friend at home', exchange: 'to give one thing and get another', exgifts: 'to give presents to each other' },
  gang: { patrick: 'People wear green on *St. Patrick’s Day*.', gang: 'There are five friends in our *gang*.', dressup: 'Let’s *dress up* in green clothes!', cool: 'I love your sunglasses! They are *cool*!', joingame: 'Come here and *join in a game* with us!' },
  odd: { mayday: 'ei', wreath: 'eis', traditional: '', tricks: '', celebration: '' },
  apples: { costume: 'My *costume* is a piece of cheese.', wearcostumes: 'They all *wear costumes* at the party.', witch: 'The *witch* is making green soup.', pumpkin: 'This *pumpkin* is bigger than me!', terrify: 'Ghosts *terrify* me!', bobbing: 'We play *bobbing for apples* with no hands.' },
  rocket: [
    { id: 'fireworks', t: ['We', 'watch', 'the fireworks', 'on', 'Guy Fawkes Day'], e: '.', r: 'Мы смотрим фейерверк в День Гая Фокса.' },
    { id: 'guyfawkes', t: ['Guy Fawkes Day', 'is', 'on', 'the 5th', 'of November'], e: '.', r: 'День Гая Фокса — 5 ноября.' },
    { id: 'toffee', t: ['A', 'toffee apple', 'is', 'very', 'sweet'], e: '.', r: 'Яблоко в карамели очень сладкое.' },
    { id: 'fireworks', t: ['Does', 'your family', 'watch', 'a fireworks', 'display'], e: '?', r: 'Твоя семья смотрит фейерверк?' }
  ],
  table: { guest: 'a person who comes to your house or to your party', offer: 'to say: “Would you like some cake?”', runout: 'to have no more of something', thanks: 'a holiday in the USA in November', exchange: 'to give something and get something back', gang: 'a group of friends', pumpkin: 'a very big orange vegetable', wreath: 'a ring of flowers and leaves' },
  tails: ['over', 'up', 'in', 'out of'],
  donkey: [
    { id: 'beover', v: 'be', t: 'over', s: 'Good night! The party is *over*.', r: 'Спокойной ночи! Праздник закончился.' },
    { id: 'cleanup', v: 'clean', t: 'up', s: 'What a mess! Let’s clean *up*!', r: 'Какой беспорядок! Давай приберёмся!' },
    { id: 'comeover', v: 'come', t: 'over', s: 'Can you come *over* to my house?', r: 'Можешь зайти ко мне в гости?' },
    { id: 'dressup', v: 'dress', t: 'up', s: 'Let’s dress *up* as pirates!', r: 'Давай нарядимся пиратами!' },
    { id: 'joingame', v: 'join', t: 'in', s: 'This game is fun! Come and join *in*!', r: 'Игра весёлая! Иди и присоединяйся!' },
    { id: 'runout', v: 'run', t: 'out of', s: 'Oh no! We have run *out of* juice!', r: 'О нет! У нас закончился сок!' }
  ],
  story: [
    { id: 'comeover', s: 'At four o’clock my friends *come over* to my house.', r: 'В четыре часа ко мне приходят друзья.' },
    { id: 'dressup', s: 'We *dress up* in funny hats.', r: 'Мы наряжаемся в смешные шляпы.' },
    { id: 'joingame', s: 'My little sister wants to *join in a game* with us.', r: 'Моя младшая сестра хочет присоединиться к нашей игре.' },
    { id: 'runout', s: 'Oh no! We *run out of* orange juice.', r: 'О нет! У нас заканчивается апельсиновый сок.' },
    { id: 'beover', s: 'At eight o’clock the party *is over*.', r: 'В восемь часов праздник заканчивается.' },
    { id: 'cleanup', s: 'Then we *clean up* the room together.', r: 'Потом мы вместе прибираем комнату.' }
  ]
};
// build.py puts src/voice/*.mp3 here: VOICE.pumpkin = the word, VOICE.s_pumpkin = its sentence; without a recording there is no ▶
const VOICE = {};
