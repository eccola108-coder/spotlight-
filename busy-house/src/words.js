// The word list of Module 5a in the order of the book. s = the sentence, * marks the word in it; o = the odd tiles of the phrase game.
const WORDS = [
  { id: 'bake', en: 'bake', ipa: '/beɪk/', ru: 'печь', s: 'The bear is *baking* bread.', sr: 'Медведь печёт хлеб.', o: 'ms' },
  { id: 'dance', en: 'dance', ipa: '/dɑːns/', ru: 'танцевать', s: 'The flamingo is *dancing*.', sr: 'Фламинго танцует.', o: 'st' },
  { id: 'grapes', en: 'grapes', ipa: '/greɪps/', ru: 'виноград', s: 'The fox has got some *grapes*.', sr: 'У лисы есть виноград.', o: 'el' },
  { id: 'wish', en: 'wish', ipa: '/wɪʃ/', ru: 'желать', s: 'The mouse is *wishing* on a star.', sr: 'Мышка загадывает желание, глядя на звезду.', o: 'ce' },
  { id: 'asfor', en: 'as for', ru: 'что касается', s: 'Three sheep are sleeping. *As for* the black sheep, it is dancing!', sr: 'Три овцы спят. Что касается чёрной овечки, она танцует!' },
  { id: 'busy', en: 'be busy', ru: 'быть занятым', s: 'The bee *is* very *busy*.', sr: 'Пчела очень занята.' },
  { id: 'excited', en: 'be excited', ru: 'быть взволнованным', s: 'The puppy *is excited*.', sr: 'Щенок взволнован.' },
  { id: 'horn', en: 'blow a horn', ru: 'дуть в рожок', s: 'The elephant is *blowing a horn*.', sr: 'Слон дует в рожок.' },
  { id: 'council', en: 'council workers', ru: 'работники городских служб', s: 'The *council workers* are putting up lights.', sr: 'Работники городских служб вешают огоньки.' },
  { id: 'dusting', en: 'do the dusting', ru: 'вытирать пыль', s: 'The squirrel is *doing the dusting*.', sr: 'Белка вытирает пыль.', o: ['make', 'a'] },
  { id: 'gardening', en: 'do the gardening', ru: 'заниматься садоводством', s: 'The rabbit is *doing the gardening*.', sr: 'Кролик работает в саду.', o: ['make', 'play'] },
  { id: 'shopping', en: 'do the shopping', ru: 'делать покупки', s: 'The kangaroo is *doing the shopping*.', sr: 'Кенгуру делает покупки.', o: ['make', 'a'] },
  { id: 'washing', en: 'do the washing up', ru: 'мыть посуду', s: 'The raccoon is *doing the washing up*.', sr: 'Енот моет посуду.', o: ['make', 'down'] },
  { id: 'luck', en: 'Good luck!', ru: 'Удачи!', s: '“*Good luck!*” says the piglet.', sr: '«Удачи!» — говорит поросёнок.', o: ['Happy', 'do'] },
  { id: 'preparations', en: 'make preparations', ru: 'готовиться', s: 'The giraffe is *making preparations* for the party.', sr: 'Жираф готовится к празднику.' },
  { id: 'cake', en: 'make a cake', ru: 'печь торт, пирожное', s: 'The cat is *making a cake*.', sr: 'Кошка делает торт.', o: ['do', 'the'] },
  { id: 'phone', en: 'make a phone call', ru: 'звонить по телефону', s: 'The parrot is *making a phone call*.', sr: 'Попугай звонит по телефону.' },
  { id: 'tea', en: 'make tea', ru: 'заваривать чай', s: 'The panda is *making tea*.', sr: 'Панда заваривает чай.', o: ['do', 'a'] },
  { id: 'drums', en: 'play the drums', ru: 'играть на барабанах', s: 'The monkey is *playing the drums*.', sr: 'Обезьяна играет на барабанах.' }
];
const W = Object.fromEntries(WORDS.map(w => [w.id, w]));
// the two upper floors mix the do and the make phrases, so the verb has to be remembered and not guessed
const FLOORS = [WORDS.slice(0, 4), WORDS.slice(4, 9), ['dusting', 'cake', 'shopping', 'tea', 'luck'].map(i => W[i]), ['preparations', 'gardening', 'phone', 'washing', 'drums'].map(i => W[i])];
// every room of the dolls' house: five in a row, the ground floor is the last row; the owl keeps the front door
const HOUSE = [['preparations', 'gardening', 'phone', 'washing', 'drums'], ['dusting', 'cake', 'shopping', 'tea', 'luck'], ['asfor', 'busy', 'excited', 'horn', 'council'], ['bake', 'dance', 'owl', 'grapes', 'wish']];
const DO_MAKE = ['dusting', 'gardening', 'shopping', 'washing', 'preparations', 'cake', 'phone', 'tea'];
// build.py puts src/voice/*.mp3 here: VOICE.bake = the word, VOICE.s_bake = its sentence; without a recording there is no ▶
const VOICE = {};
