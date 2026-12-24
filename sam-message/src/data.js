/* Everything the lesson says. The exercises, their order and their wording come from the teacher's slides; the voice is the teacher's own recording. */
const w = (t, a, b) => ({ t, a, b });
/* the message, word by word: from … to in seconds of the recording */
export const LINES = [
  { from: .4, to: 2.95, show: 'Hi, Sam! It’s Aunt Lucy.', ru: 'Привет, Сэм! Это тётя Люси.', w: [w('Hi,', .42, .66), w('Sam!', .66, 1.18), w('It’s', 1.56, 1.8), w('Aunt', 1.84, 2.12), w('Lucy.', 2.14, 2.9)] },
  { from: 3.58, to: 5.45, ru: 'Ты свободен в субботу?', w: [w('Are', 3.6, 3.78), w('you', 3.78, 3.96), w('free', 3.96, 4.3), w('on', 4.3, 4.54), w('Saturday?', 4.54, 5.4)] },
  { from: 6.04, to: 7.9, ru: 'Пойдём кататься на коньках!', w: [w('Let’s', 6.07, 6.46), w('go', 6.46, 6.72), w('ice', 6.72, 7), w('skating!', 7, 7.82)] },
  { from: 8.5, to: 12.8, ru: 'Можем встретиться у большой рождественской ёлки в два часа.', w: [w('We', 8.54, 8.76), w('can', 8.82, 9), w('meet', 9, 9.5), w('by', 9.57, 9.8), w('the', 9.8, 9.96), w('big', 10.03, 10.31), w('Christmas', 10.31, 10.95), w('tree', 10.95, 11.4), w('at', 11.74, 11.94), w('two', 11.94, 12.33), w('o’clock.', 12.33, 12.78)] },
  { from: 13.46, to: 15.32, ru: 'Возьми свой красный шарф.', w: [w('Bring', 13.5, 13.8), w('your', 13.8, 14.1), w('red', 14.12, 14.36), w('scarf.', 14.36, 15.3)] },
  { from: 15.58, to: 18.2, ru: 'Будет очень холодно.', w: [w('It’s', 15.6, 15.83), w('going', 15.92, 16.28), w('to', 16.28, 16.44), w('be', 16.44, 16.75), w('really', 16.75, 17.42), w('cold.', 17.42, 18.18)] },
  { from: 18.9, to: 23.65, ru: 'После катка можем выпить горячего шоколада в кафе.', w: [w('After', 18.92, 19.3), w('skating,', 19.3, 20.16), w('we', 20.5, 20.75), w('can', 20.76, 20.92), w('have', 20.92, 21.18), w('hot', 21.2, 21.52), w('chocolate', 21.52, 22.28), w('at', 22.5, 22.72), w('the', 22.72, 22.85), w('café.', 22.85, 23.58)] },
  { from: 24.3, to: 26.75, ru: 'Ой, и знаешь что?', w: [w('Oh,', 24.32, 25.02), w('and', 25.41, 25.66), w('guess', 25.8, 26.24), w('what?', 26.28, 26.74)] },
  { from: 27.18, to: 29.6, ru: 'Твой двоюродный брат Бен тоже придёт!', w: [w('Your', 27.24, 27.52), w('cousin', 27.52, 28.09), w('Ben', 28.09, 28.34), w('is', 28.34, 28.6), w('coming', 28.6, 29.06), w('too!', 29.06, 29.56)] },
  { from: 30.14, to: 32.85, ru: 'Сможешь прийти? Дай мне знать!', w: [w('Can', 30.18, 30.37), w('you', 30.37, 30.57), w('come?', 30.57, 30.98), w('Let', 31.56, 31.82), w('me', 31.82, 32.06), w('know!', 32.06, 32.8)] }
];
export const TOTAL = 33.65;
/* the mouth: 25 numbers a second, 0 = shut … 9 = wide open. BARS = the voice message as a little picture */
export const LIPS = '000000000027998652101466667642000000000145100158888743468888621125555442000000000000000001489998785100136789988875101476300242134543321000000000000000014885200114898411489974100102798652101443333100000000000000000169985101689988877763100002689865751014675100014751002675100013566544310000000001354102267776301479974200000000000000000000013567777887776545666410000002589887643210000000000000134100001466567873134466665556777777776555531000368776543333320000000000000000000001699985101232000156642111344442100000000268830157742466410037720012355200013576310000000002552123101377300157766542000000000000000000001368986666689986410000000001578873100155310000001378742001110000000000000256752000148742577764377655776530000156777773111367776654310000000000000000256567510235676531000000000000001357985213578877888998887766531000000000000000000000';
export const BARS = 'aplbmojeaponhfalponfappjojlifglmafokmkbgmlojldapejgmlkiihjkadpmljlhajnnjmmailhdnpmaa';

/* words before listening; cut = the piece of the recording in which Aunt Lucy says the word */
export const WORDS = [
  { id: 'aunt', en: 'Aunt Lucy', ipa: 'ɑːnt ˈluːsi', ru: 'тётя Люси', s: 'Your *aunt* is your mum’s or dad’s sister.', t: 'Тётя — это сестра мамы или папы.', c: 'clay', cut: [1.83, 2.95] },
  { id: 'cousin', en: 'cousin', ipa: 'ˈkʌzn', ru: 'двоюродный брат или сестра', s: 'Your *cousin* is your aunt’s or uncle’s child.', t: 'Двоюродный брат или сестра — это ребёнок тёти или дяди.', c: 'pine', cut: [27.5, 28.085] },
  { id: 'skating', en: 'ice skating', ipa: 'ˈaɪs ˌskeɪtɪŋ', ru: 'катание на коньках', s: '*Ice skating* is fun.', t: 'Кататься на коньках весело.', c: 'blue', cut: [6.7, 7.86] },
  { id: 'tree', en: 'Christmas tree', ipa: 'ˈkrɪsməs triː', ru: 'рождественская ёлка', s: 'The *Christmas tree* is very big.', t: 'Рождественская ёлка очень большая.', c: 'pine', cut: [10.31, 11.42] },
  { id: 'scarf', en: 'scarf', ipa: 'skɑːf', ru: 'шарф', s: 'My *scarf* is soft and warm.', t: 'Мой шарф мягкий и тёплый.', c: 'berry', cut: [14.35, 15.32] },
  { id: 'cold', en: 'cold', ipa: 'kəʊld', ru: 'холодно', s: 'It is very *cold* today.', t: 'Сегодня очень холодно.', c: 'blue', cut: [17.4, 18.2] },
  { id: 'chocolate', en: 'hot chocolate', ipa: 'ˌhɒt ˈtʃɒklət', ru: 'горячий шоколад', s: '*Hot chocolate* is sweet.', t: 'Горячий шоколад сладкий.', c: 'clay', cut: [21.18, 22.32] },
  { id: 'cafe', en: 'café', ipa: 'ˈkæfeɪ', ru: 'кафе', s: 'We like this little *café*.', t: 'Нам нравится это маленькое кафе.', c: 'plum', cut: [22.84, 23.62] }
];
/* Ex. 3a */
export const PICK = [{ l: 'A', t: 'Go skiing', p: 'ski' }, { l: 'B', t: 'Go ice skating', p: 'skate', ok: 1 }, { l: 'C', t: 'Bake biscuits', p: 'bake' }];
/* Ex. 3b: question, answer, in which sentence Lucy says it */
export const ASK = [['What day is the trip?', 'Saturday', 1], ['Where can they meet?', 'by the big Christmas tree', 3], ['What time can they meet?', 'at two o’clock', 3], ['What should Sam bring?', 'his red scarf', 4], ['What can they drink at the café?', 'hot chocolate', 6], ['Who else is coming?', 'his cousin Ben', 8]];
/* help Sam get ready: the same six questions, now the town answers */
export const READY = [
  { q: 'What day is the trip?', o: ['Friday', 'Saturday', 'Sunday'], a: 'Saturday', say: 'on *Saturday*', line: 1 },
  { q: 'Where can they meet?', o: ['by the snowman', 'by the big Christmas tree', 'by the café'], a: 'by the big Christmas tree', say: 'by the big *Christmas tree*', line: 3 },
  { q: 'What time can they meet?', turn: 1, a: 14, say: 'at *two o’clock*', line: 3 },
  { q: 'What should Sam bring?', o: ['his green scarf', 'his red scarf', 'his blue scarf'], a: 'his red scarf', say: 'his *red scarf*', line: 4 },
  { q: 'What can they drink at the café?', o: ['orange juice', 'tea', 'hot chocolate'], a: 'hot chocolate', say: '*hot chocolate*', line: 6 },
  { q: 'Who else is coming?', o: ['his cousin Ben', 'his friend Tom', 'his sister Kate'], a: 'his cousin Ben', say: 'his *cousin Ben*', line: 8 }
];
/* one word in every sentence is not what Aunt Lucy said */
export const OOPS = [
  ['Are you free on *Sunday*?', 'Saturday', 1], ['We can meet by the big *snowman* at two o’clock.', 'Christmas tree', 3], ['Bring your *green* scarf.', 'red', 4], ['It’s going to be really *hot*.', 'cold', 5], ['After skating, we can have hot *tea* at the café.', 'chocolate', 6], ['Your cousin *Tom* is coming too!', 'Ben', 8]
];
/* Sam's answer */
export const REPLY = { words: ['scarf', 'message', 'o’clock', 'come', 'chocolate', 'tree'], text: ['Hi, Aunt Lucy! Thank you for your [message].', 'Yes, I can [come]!', 'Let’s meet by the big Christmas [tree] at two [o’clock].', 'I’ll bring my red [scarf].', 'I love hot [chocolate]! See you on Saturday!'] };
/* the child's own invitation */
export const MINE = [
  { k: 'do', l: 'Let’s', o: [['skate', 'go ice skating'], ['sledge', 'go sledging'], ['snowman', 'make a snowman']], end: '!' },
  { k: 'at', l: 'We can meet by the', o: [['tree', 'big Christmas tree'], ['clock', 'big clock'], ['cafe', 'café']], end: '' },
  { k: 'time', l: 'at', o: [['13', 'one'], ['14', 'two'], ['15', 'three'], ['16', 'four'], ['17', 'five']], end: ' o’clock.' },
  { k: 'bring', l: 'Bring your', o: [['scarf', 'red scarf'], ['hat', 'warm hat'], ['camera', 'camera']], end: '.' },
  { k: 'eat', l: 'After that, we can have', o: [['choc', 'hot chocolate'], ['biscuits', 'biscuits'], ['tea', 'tea']], end: '.' }
];
