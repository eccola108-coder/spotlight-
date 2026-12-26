/* Everything that is written in the lesson. A = [id, choice, по-русски, right -ing form, wrong form, the rest of the sentence, the sentence in Russian] */
export const NAMES = ['Lucy', 'Emily', 'Kate', 'Sophie'], NAMES_RU = { Lucy: ['Люси'], Emily: ['Эмили'], Kate: ['Кейт'], Sophie: ['Софи'] };
export const AGES = [10, 11, 12, 13], AGE = { 10: ['ten', 'десять'], 11: ['eleven', 'одиннадцать'], 12: ['twelve', 'двенадцать'], 13: ['thirteen', 'тринадцать'] };
export const PLACES = [['home', 'in the living room', 'в гостиной'], ['garden', 'in the garden', 'в саду']];
export const INSTR = 'Portfolio: Find a picture showing your family, relatives or friends celebrating a special event. Write a short paragraph about what the people in the picture are doing (about 70 words). Give your paragraph a title.';
export const INSTR_RU = 'Портфолио: найди картинку, на которой твоя семья, родственники или друзья празднуют особое событие. Напиши короткий абзац о том, что делают люди на картинке (около 70 слов). Придумай заголовок.';
export const PLAN = [['What is the event?', 'Что за событие?', 'a birthday party', 'день рождения'], ['Who is in the picture?', 'Кто на картинке?', 'a girl, her family and friends', 'девочка, её семья и друзья'], ['What are they doing?', 'Что они делают?', 'is / are + verb + -ing', 'is / are + глагол с -ing'], ['How do they feel?', 'Какое у них настроение?', 'They are happy.', 'Им весело.']];

/* n = the birthday girl's name */
export const STEPS = {
  lucy: { ask: n => `What is ${n} doing?`, askRu: n => `Что делает ${n}?`, who: n => [n], be: 'is', no: 'are', subj: n => n, A: [
    ['candles', 'blow out the candles', 'задувать свечи', 'blowing out', 'blow out', ['the candles', 'on her cake'], 'задувает свечи на своём торте.'],
    ['cut', 'cut the cake', 'резать торт', 'cutting', 'cuting', ['her birthday', 'cake'], 'режет свой праздничный торт.'],
    ['present', 'open a present', 'открывать подарок', 'opening', 'openning', ['a big', 'present'], 'открывает большой подарок.']] },
  mum: { ask: () => 'What is Mum doing?', askRu: () => 'Что делает мама?', who: () => ['her mum'], be: 'is', no: 'are', ru: 'Её мама ', A: [
    ['photo', 'take pictures', 'фотографировать', 'taking', 'takeing', ['pictures'], 'фотографирует'],
    ['lemonade', 'pour lemonade', 'наливать лимонад', 'pouring', 'pour', ['lemonade', 'into the cups'], 'наливает лимонад в стаканы'],
    ['video', 'make a video', 'снимать видео', 'making', 'makeing', ['a video'], 'снимает видео']] },
  dad: { ask: () => 'What is Dad doing?', askRu: () => 'Что делает папа?', who: () => ['her dad'], be: 'is', no: 'are', ru: ', а папа ', join: 1, A: [
    ['guitar', 'play the guitar', 'играть на гитаре', 'playing', 'plaing', ['the guitar'], 'играет на гитаре.'],
    ['juggle', 'juggle oranges', 'жонглировать апельсинами', 'juggling', 'juggleing', ['oranges'], 'жонглирует апельсинами.'],
    ['carry', 'carry presents', 'нести подарки', 'carrying', 'carring', ['presents'], 'несёт подарки.']] },
  grand: { ask: () => 'What are Grandma and Grandpa doing?', askRu: () => 'Что делают бабушка и дедушка?', who: () => ['Grandma', 'and Grandpa'], be: 'are', no: 'is', ru: 'Бабушка и дедушка ', A: [
    ['clap', 'clap their hands', 'хлопать в ладоши', 'clapping', 'claping', ['their hands'], 'хлопают в ладоши.'],
    ['tea', 'drink tea', 'пить чай', 'drinking', 'drink', ['tea'], 'пьют чай.'],
    ['cake', 'eat cake', 'есть торт', 'eating', 'eatting', ['cake'], 'едят торт.']] },
  friends: { ask: () => 'What are Ben and Amy doing?', askRu: () => 'Что делают Бен и Эми?', who: () => ['her friends', 'Ben and Amy'], comma: [0, 1], be: 'are', no: 'is', ru: 'Её друзья, Бен и Эми, ', A: [
    ['dance', 'dance to the music', 'танцевать под музыку', 'dancing', 'danceing', ['to the music'], 'танцуют под музыку.'],
    ['sing', 'sing a song', 'петь песню', 'singing', 'sing', ['a song'], 'поют песню.'],
    ['confetti', 'throw confetti', 'бросать конфетти', 'throwing', 'throw', ['confetti'], 'бросают конфетти.']] },
  tom: { ask: () => 'What is Tom doing?', askRu: () => 'Что делает Том?', who: () => ['her little brother', 'Tom'], comma: [0, 1], be: 'is', no: 'are', ru: 'Её младший брат, Том, ', A: [
    ['cupcake', 'eat a cupcake', 'есть кекс', 'eating', 'eatting', ['a cupcake'], 'ест кекс.'],
    ['bubbles', 'blow bubbles', 'пускать мыльные пузыри', 'blowing', 'blow', ['bubbles'], 'пускает мыльные пузыри.'],
    ['balloon', 'play with a balloon', 'играть с шариком', 'playing', 'plaing', ['with a balloon'], 'играет с воздушным шариком.']] },
  rex: { ask: () => 'What is Rex doing?', askRu: () => 'Что делает Рекс?', who: () => ['Rex the dog'], be: 'is', no: 'are', ru: 'Пёс Рекс ', A: [
    ['sleep', 'sleep under the table', 'спать под столом', 'sleeping', 'sleepping', ['under the table'], 'спит под столом.'],
    ['hat', 'wear a party hat', 'быть в праздничном колпаке', 'wearing', 'wear', ['a party hat'], 'сидит в праздничном колпаке.'],
    ['stand', 'stand on two legs', 'стоять на двух лапах', 'standing', 'standding', ['on two legs'], 'стоит на двух лапах.']] },
  end: { ask: () => 'What is everybody doing?', askRu: () => 'Что все делают?', who: () => ['everybody'], be: 'is', no: 'are', ru: 'Все ', A: [
    ['smile', 'smile', 'улыбаться', 'smiling', 'smileing', [], 'улыбаются. Они отлично проводят время!', 'They are having a great time!'],
    ['laugh', 'laugh', 'смеяться', 'laughing', 'laugh', [], 'смеются. Они очень счастливы!', 'They are very happy!'],
    ['fun', 'have fun', 'веселиться', 'having', 'haveing', ['fun'], 'веселятся. Это чудесный день!', 'It is a wonderful day!']] },
};
export const ORDER = ['party', 'lucy', 'mum', 'dad', 'grand', 'friends', 'tom', 'rex', 'end'];
export const TITLES = n => [[`${n}’s Big Day`, `Большой день: ${n}`], ['A Great Birthday Party', 'Отличный день рождения'], ['Time for Cake!', 'Время для торта!']];
export const YOURS = [['This is a picture of my …', 'Это фотография моей … (моего …)'], ['My … *is …ing* …', 'Мой (моя) … что-то делает'], ['My … and my … *are …ing* …', 'Мои … и … что-то делают'], ['Everybody *is …ing*.', 'Все …'], ['We *are having* a great time!', 'Мы отлично проводим время!']];
export const CHECK = [['a title', 'заголовок'], ['who is in the picture', 'кто на картинке'], ['what they are doing', 'что они делают'], ['is / are + -ing', 'is / are + -ing'], ['about 70 words', 'около 70 слов']];

export const cap = s => s[0].toUpperCase() + s.slice(1), pick = (g, id) => STEPS[g].A.find(a => a[0] === id);
/* the words of one sentence, for the tiles */
export function solution(g, S) {
  if (g === 'party') return { sol: ['this', 'is', 'a picture of', S.name + '’s', 'birthday party', PLACES.find(p => p[0] === S.place)[1]], extra: ['are', S.name], id: `party_${S.name}_${S.place}`.toLowerCase() };
  const s = STEPS[g], a = pick(g, S.acts[g]); return { sol: [...s.who(S.name), s.be, a[3], ...a[5]], extra: [s.no, a[4]], comma: s.comma, id: `${g}_${a[0]}`, lead: s.join && S.acts.mum ? lead(S) : '' };
}
const lead = S => { const a = pick('mum', S.acts.mum); return `Her mum is ${a[3]} ${a[5].join(' ')} and`; };
/* the paragraph: a list of { g, id, a: before the verb, v: the verb, b: base form, z: after it, ru } */
export function paragraph(S, has) {
  const o = [], n = S.name; if (has('party')) { const p = PLACES.find(q => q[0] === S.place); o.push({ g: 'party', id: `party_${n}_${S.place}`.toLowerCase(), a: `This is a picture of ${n}’s birthday party ${p[1]}. She is ${AGE[S.age][0]} today.`, ru: `На этой картинке ${NAMES_RU[n][0]} празднует день рождения ${p[2]}. Сегодня ей исполнилось ${AGE[S.age][1]}.` }); }
  for (const g of ORDER.slice(1)) { if (!has(g)) continue; const s = STEPS[g], a = pick(g, S.acts[g]), join = g === 'dad' && has('mum'), w = s.who(n), who = s.comma ? `${w[0]}, ${w[1]},` : w.join(' '), dot = g === 'mum' && has('dad') ? '' : g === 'end' ? '. ' + a[7] : '.'; o.push({ g, id: `${g}_${a[0]}`, a: join ? `and ${who} ` : cap(who) + ' ', v: `${s.be} ${a[3]}`, b: base(a[3], a[1]), z: (a[5].length ? ' ' + a[5].join(' ') : '') + dot, ru: (g === 'lucy' ? NAMES_RU[n][0] + ' ' : g === 'dad' && !join ? 'Папа ' : s.ru) + a[6] + (g === 'mum' && !has('dad') ? '.' : '') }); }
  return o;
}
const base = (ing, t) => ing === 'blowing out' ? 'blow out' : t.split(' ')[0];
export const full = p => p.map(s => s.a + (s.v || '') + (s.z || '')).join(' '), count = t => t.split(/\s+/).filter(w => /[\w]/.test(w)).length;
