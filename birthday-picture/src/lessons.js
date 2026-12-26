/* Everything that is written in the lesson. A = [id, choice, по-русски, right -ing form, wrong form, the rest of the sentence, the sentence in Russian] */
export const NAME = 'Nastya', NAME_RU = 'Настя';
/* the guests: [group, on the card, по-русски] */
export const GUESTS = [['mum', 'her mum', 'мама'], ['dad', 'her dad', 'папа'], ['grand', 'Grandma and Grandpa', 'бабушка и дедушка'], ['friends', 'her friends', 'друзья'], ['tom', 'her little brother', 'младший брат'], ['rex', 'Rex the dog', 'пёс Рекс']];
export const AGES = [10, 11, 12, 13], AGE = { 10: ['ten', 'десять'], 11: ['eleven', 'одиннадцать'], 12: ['twelve', 'двенадцать'], 13: ['thirteen', 'тринадцать'] };
export const PLACES = [['home', 'in the living room', 'в гостиной'], ['garden', 'in the garden', 'в саду']];
export const INSTR = 'Portfolio: Find a picture showing your family, relatives or friends celebrating a special event. Write a short paragraph about what the people in the picture are doing (about 70 words). Give your paragraph a title.';
export const INSTR_RU = 'Портфолио: найди картинку, на которой твоя семья, родственники или друзья празднуют особое событие. Напиши короткий абзац о том, что делают люди на картинке (около 70 слов). Придумай заголовок.';
export const PLAN = [['What is the event?', 'Что за событие?', 'a birthday party', 'день рождения'], ['Who is in the picture?', 'Кто на картинке?', 'a girl, her family and friends', 'девочка, её семья и друзья'], ['What are they doing?', 'Что они делают?', 'is / are + verb + -ing', 'is / are + глагол с -ing'], ['How do they feel?', 'Какое у них настроение?', 'They are happy.', 'Им весело.']];

/* the choices for Mum, Dad, the friends and Tom are the words of the book: page 47, ex. 6 (blow a party horn, talk on the mobile, dance, play the drums, eat a sandwich, bring a cake) and page 49, ex. 8 (take pictures, sing, throw streamers, perform tricks); n = the birthday girl's name */
export const STEPS = {
  lucy: { ask: n => `What is ${n} doing?`, askRu: n => `Что делает ${n}?`, who: n => [n], be: 'is', no: 'are', subj: n => n, A: [
    ['candles', 'blow out the candles', 'задувать свечи', 'blowing out', 'blow out', ['the candles', 'on her cake'], 'задувает свечи на своём торте.'],
    ['cut', 'cut the cake', 'резать торт', 'cutting', 'cuting', ['her birthday', 'cake'], 'режет свой праздничный торт.'],
    ['present', 'open a present', 'открывать подарок', 'opening', 'openning', ['a big', 'present'], 'открывает большой подарок.']] },
  mum: { ask: () => 'What is Mum doing?', askRu: () => 'Что делает мама?', who: () => ['her mum'], be: 'is', no: 'are', ru: 'Её мама ', A: [
    ['prep', 'make preparations', 'готовиться к празднику', 'making', 'makeing', ['preparations'], 'готовится к празднику'],
    ['mobile', 'talk on the mobile', 'говорить по мобильному', 'talking', 'talk', ['on the mobile'], 'говорит по мобильному'],
    ['bring', 'bring a cake', 'нести торт', 'bringing', 'bring', ['a cake'], 'несёт торт'],
    ['photo', 'take pictures', 'фотографировать', 'taking', 'takeing', ['pictures'], 'фотографирует']] },
  dad: { ask: () => 'What is Dad doing?', askRu: () => 'Что делает папа?', who: () => ['her dad'], be: 'is', no: 'are', ru: ', а папа ', join: 1, A: [
    ['horn', 'blow a party horn', 'дуть в праздничную дудочку', 'blowing', 'blow', ['a party horn'], 'дует в праздничную дудочку.'],
    ['drums', 'play the drums', 'играть на барабанах', 'playing', 'plaing', ['the drums'], 'играет на барабанах.'],
    ['tricks', 'perform tricks', 'показывать трюки', 'performing', 'perform', ['tricks'], 'показывает трюки.']] },
  grand: { ask: () => 'What are Grandma and Grandpa doing?', askRu: () => 'Что делают бабушка и дедушка?', who: () => ['Grandma', 'and Grandpa'], be: 'are', no: 'is', ru: 'Бабушка и дедушка ', A: [
    ['clap', 'clap their hands', 'хлопать в ладоши', 'clapping', 'claping', ['their hands'], 'хлопают в ладоши.'],
    ['tea', 'drink tea', 'пить чай', 'drinking', 'drink', ['tea'], 'пьют чай.'],
    ['cake', 'eat cake', 'есть торт', 'eating', 'eatting', ['cake'], 'едят торт.']] },
  friends: { ask: () => 'What are Ben and Amy doing?', askRu: () => 'Что делают Бен и Эми?', who: () => ['her friends', 'Ben and Amy'], comma: [0, 1], be: 'are', no: 'is', ru: 'Её друзья, Бен и Эми, ', A: [
    ['dance', 'dance to the music', 'танцевать под музыку', 'dancing', 'danceing', ['to the music'], 'танцуют под музыку.'],
    ['sing', 'sing a song', 'петь песню', 'singing', 'sing', ['a song'], 'поют песню.'],
    ['streamers', 'throw streamers', 'бросать серпантин', 'throwing', 'throw', ['streamers'], 'бросают серпантин.']] },
  tom: { ask: () => 'What is Tom doing?', askRu: () => 'Что делает Том?', who: () => ['her little brother', 'Tom'], comma: [0, 1], be: 'is', no: 'are', ru: 'Её младший брат, Том, ', A: [
    ['sandwich', 'eat a sandwich', 'есть сэндвич', 'eating', 'eatting', ['a sandwich'], 'ест сэндвич.'],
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
  if (g === 'party') return { sol: ['this', 'is', 'a picture of', NAME + '’s', 'birthday party', PLACES.find(p => p[0] === S.place)[1]], extra: ['are', NAME], id: `party_${S.place}` };
  const s = STEPS[g], a = pick(g, S.acts[g]); return { sol: [...s.who(NAME), s.be, a[3], ...a[5]], extra: [s.no, a[4]], comma: s.comma, id: `${g}_${a[0]}`, lead: s.join && S.acts.mum ? lead(S) : '' };
}
const lead = S => { const a = pick('mum', S.acts.mum); return `Her mum is ${a[3]} ${a[5].join(' ')} and`; };
/* the paragraph: a list of { g, key, id, a: before the verb, v: the verb, b: base form, z: after it, ru }
   A small party gets one or two more sentences about the picture, so that there are always about 70 words. */
const MORE = { dress: { g: 'lucy', id: 'more_dress', a: 'She ', v: 'is wearing', b: 'wear', z: ' a pink dress and a gold crown.', ru: 'На ней розовое платье и золотая корона.' }, table: { g: 'lucy', id: 'more_table', a: 'There is a big cake on the table and there are a lot of balloons.', ru: 'На столе большой торт, а вокруг много воздушных шариков.' } };
export const more = n => n >= 6 ? [] : n === 5 ? ['dress'] : n === 4 ? ['table'] : ['dress', 'table'];
export function paragraph(S, has) {
  const o = []; if (has('party')) { const p = PLACES.find(q => q[0] === S.place); o.push({ g: 'party', key: 'party', id: `party_${S.place}`, a: `This is a picture of ${NAME}’s birthday party ${p[1]}. She is ${AGE[S.age][0]} today.`, ru: `На этой картинке ${NAME_RU} празднует день рождения ${p[2]}. Сегодня ей исполнилось ${AGE[S.age][1]}.` }); }
  for (const g of ORDER.slice(1)) { if (!has(g)) continue; const s = STEPS[g], a = pick(g, S.acts[g]), join = g === 'dad' && has('mum'), w = s.who(NAME), who = s.comma ? `${w[0]}, ${w[1]},` : w.join(' '), dot = g === 'mum' && has('dad') ? '' : g === 'end' ? '. ' + a[7] : '.'; o.push({ g, key: g, id: `${g}_${a[0]}`, a: join ? `and ${who} ` : cap(who) + ' ', v: `${s.be} ${a[3]}`, b: base(a[3], a[1]), z: (a[5].length ? ' ' + a[5].join(' ') : '') + dot, ru: (g === 'lucy' ? NAME_RU + ' ' : g === 'dad' && !join ? 'Её папа ' : s.ru) + a[6] + (g === 'mum' && !has('dad') ? '.' : '') }); if (g === 'lucy') for (const k of more(S.guests.size)) o.push({ ...MORE[k], key: 'more_' + k }); }
  return o;
}
const base = (ing, t) => ing === 'blowing out' ? 'blow out' : t.split(' ')[0];
export const full = p => p.map(s => s.a + (s.v || '') + (s.z || '')).join(' '), count = t => t.split(/\s+/).filter(w => /[\w]/.test(w)).length;
