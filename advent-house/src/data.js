/* Words, sentences and tasks. *…* marks the word inside its sentence. a = the answer that comes when the question is tapped (only where it is recorded) */
export const WORDS = [
  { id: 'santa', en: 'Santa', ipa: 'ˈsæntə', ru: 'Санта', s: '*Santa* is reading a letter.', t: 'Санта читает письмо.', q: 'What colour is Santa’s coat?', a: 'Red.', c: 'berry' },
  { id: 'reindeer', en: 'reindeer', ipa: 'ˈreɪndɪə', ru: 'северный олень', s: 'The *reindeer* has got a red nose.', t: 'У оленя красный нос.', q: 'Can reindeer fly?', c: 'pine' },
  { id: 'sleigh', en: 'sleigh', ipa: 'sleɪ', ru: 'сани', s: 'The *sleigh* can fly.', t: 'Сани умеют летать.', q: 'Who is in the sleigh?', a: 'Santa is in the sleigh.', c: 'blue' },
  { id: 'elf', en: 'elf', ipa: 'elf', ru: 'эльф', s: 'The *elf* is making a toy.', t: 'Эльф делает игрушку.', q: 'Is the elf big or small?', a: 'The elf is small.', c: 'plum' },
  { id: 'snowman', en: 'snowman', ipa: 'ˈsnəʊmæn', ru: 'снеговик', s: 'The *snowman* is wearing my scarf!', t: 'На снеговике мой шарф!', q: 'Can you make a snowman?', c: 'clay' },
  { id: 'stocking', en: 'stocking', ipa: 'ˈstɒkɪŋ', ru: 'рождественский носок', s: 'There is a mouse in my *stocking*!', t: 'В моём носке мышка!', q: 'Have you got a Christmas stocking?', c: 'blue' },
  { id: 'present', en: 'present', ipa: 'ˈprezənt', ru: 'подарок', s: 'This *present* is for you.', t: 'Этот подарок для тебя.', q: 'What would you like for Christmas?', c: 'pine' },
  { id: 'bell', en: 'bell', ipa: 'bel', ru: 'колокольчик', s: 'I can hear the *bells*.', t: 'Я слышу колокольчики.', q: 'How many bells can you see?', c: 'berry' },
  { id: 'star', en: 'star', ipa: 'stɑː', ru: 'звезда', s: 'The *star* is on top of the tree.', t: 'Звезда на верхушке ёлки.', q: 'Have you got a star on your tree?', c: 'plum' },
  { id: 'candle', en: 'candle', ipa: 'ˈkændl', ru: 'свеча', s: 'There are four *candles* on the table.', t: 'На столе четыре свечи.', q: 'What colour are the candles?', c: 'clay' },
  { id: 'ginger', en: 'gingerbread man', ipa: 'ˈdʒɪndʒəbred mæn', ru: 'пряничный человечек', s: 'The *gingerbread man* is running away!', t: 'Пряничный человечек убегает!', q: 'Do you like gingerbread?', c: 'blue' },
  { id: 'snowball', en: 'snowball', ipa: 'ˈsnəʊbɔːl', ru: 'снежок', s: 'They are throwing *snowballs*.', t: 'Они бросают снежки.', q: 'Do you like playing in the snow?', c: 'berry' }
];
/* I. what are the elves doing? (the right sentence is a) */
export const ELVES = [
  { id: 'wrap', she: 0, a: 1, o: ['He is reading a book.', 'He is wrapping a present.', 'He is drinking milk.'] },
  { id: 'paint', she: 1, a: 0, o: ['She is painting a toy.', 'She is singing a song.', 'She is sleeping.'] },
  { id: 'read', she: 0, a: 2, o: ['He is dancing.', 'He is painting a toy.', 'He is reading a letter.'] },
  { id: 'eat', she: 1, a: 1, o: ['She is making a snowman.', 'She is eating a biscuit.', 'She is playing the piano.'] },
  { id: 'drum', she: 0, a: 0, o: ['He is playing the drum.', 'He is eating a biscuit.', 'He is running.'] },
  { id: 'sleep', she: 0, a: 2, o: ['He is wrapping a present.', 'He is swimming.', 'He is sleeping.'] }
];
/* II. must or mustn’t */
export const RULES = [
  { id: 'bed', m: 1, t: 'go to bed early.' }, { id: 'open', m: 0, t: 'open the presents.' }, { id: 'tidy', m: 1, t: 'tidy your room.' },
  { id: 'cookies', m: 0, t: 'eat all the biscuits.' }, { id: 'letter', m: 1, t: 'write a letter to Santa.' }, { id: 'beard', m: 0, t: 'pull Santa’s beard!' }
];
/* III. two things side by side */
export const PAIRS = [
  { id: 'gifts', s: 'The red present is ___ than the green present.', a: 'bigger', o: ['smaller', 'bigger', 'shorter'] },
  { id: 'tree', s: 'The tree is ___ than the snowman.', a: 'taller', o: ['taller', 'shorter', 'smaller'] },
  { id: 'socks', s: 'The blue stocking is ___ than the red stocking.', a: 'longer', o: ['shorter', 'smaller', 'longer'] },
  { id: 'elf', s: 'The elf is ___ than Santa.', a: 'shorter', o: ['taller', 'shorter', 'bigger'] },
  { id: 'race', s: 'The reindeer is ___ than the penguin.', a: 'faster', o: ['faster', 'slower', 'smaller'] },
  { id: 'mouse', s: 'The mouse is ___ than the puppy.', a: 'smaller', o: ['bigger', 'taller', 'smaller'] }
];
/* IV. the recipe: n pieces go into the bowl one by one */
export const RECIPE = [
  { id: 'flour', en: 'flour', much: 1, n: 3, r: 'Three cups of flour!' }, { id: 'eggs', en: 'eggs', much: 0, n: 2, r: 'Two eggs!' }, { id: 'milk', en: 'milk', much: 1, n: 2, r: 'Two cups of milk!' },
  { id: 'lemons', en: 'lemons', much: 0, n: 1, r: 'One lemon!' }, { id: 'sugar', en: 'sugar', much: 1, n: 1, r: 'One cup of sugar!' }, { id: 'sweets', en: 'sweets', much: 0, n: 5, r: 'Five sweets!' }
];
/* where the i-th of n things lies on the kitchen tray */
export const homeOf = (n, i) => [-.55 + (i - (n - 1) / 2) * (n > 3 ? .185 : .3), .685, -.1 + (n > 3 ? (i % 2 ? .07 : -.05) : 0)];
export const MEN = { q: 'How many gingerbread men can you see?', o: ['Four', 'Five', 'Six'], a: 2 };
/* V. where is it from? */
export const LANDS = [
  { id: 'santa', en: 'Santa Claus', uk: 1 }, { id: 'maiden', en: 'Snegurochka', uk: 0 }, { id: 'dec25', en: '25th December', uk: 1 }, { id: 'salad', en: 'Olivier salad', uk: 0 },
  { id: 'moroz', en: 'Ded Moroz', uk: 0 }, { id: 'turkey', en: 'turkey', uk: 1 }, { id: 'eve', en: 'New Year’s Eve', uk: 0 }, { id: 'stockings', en: 'stockings', uk: 1 }
];
/* VI. a letter to Santa */
export const LETTER = [
  { k: 'age', pre: 'I am', post: 'years old.', o: [['9', '9'], ['10', '10'], ['11', '11']] },
  { k: 'got', pre: 'I have got', post: '.', o: [['cat', 'a cat'], ['dog', 'a dog'], ['brother', 'a brother'], ['sister', 'a sister']] },
  { k: 'can', pre: 'I can', post: '.', o: [['sing', 'sing'], ['swim', 'swim'], ['dance', 'dance'], ['draw', 'draw']] },
  { k: 'like', pre: 'I would like', post: ', please.', o: [['bear', 'a teddy bear'], ['puppy', 'a puppy'], ['train', 'a toy train'], ['book', 'a book'], ['robot', 'a robot'], ['doll', 'a doll']] }
];
/* which little world lives where */
export const PLACE = { ...Object.fromEntries(WORDS.map((w, i) => [w.id, 'w' + (i + 1)])), ...Object.fromEntries(ELVES.map(e => ['e_' + e.id, 'g1'])), ...Object.fromEntries(RULES.map(e => ['r_' + e.id, 'g2'])), ...Object.fromEntries(PAIRS.map(e => ['c_' + e.id, 'g3'])), kitchen: 'g4', countries: 'g5', post: 'g6' };
export const W = Object.fromEntries(WORDS.map((w, i) => [w.id, Object.assign(w, { n: i + 1 })]));
