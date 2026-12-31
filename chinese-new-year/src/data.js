/* The article and exercise 1 exactly as in the book (Spotlight 6, workbook, p. 32, unit 5d).
   s = sentence, ru = translation, pairs = the same thought in both languages,
   look = the place in the picture the sentence is about: x, y (0..1) and how much nearer. */
const TEXT = [
  { id: 's1', par: 1, room: 0, i: true, s: 'Gung Hay Fat Choy!',
    ru: '«Гун хэй фат чой!» — пожелание счастья и богатства.',
    pairs: [], look: [.41, .33, 1.3] },
  { id: 's2', par: 1, room: 0, s: 'This is the Chinese greeting for the New Year.',
    ru: 'Так китайцы поздравляют с Новым годом.',
    pairs: [['the Chinese greeting for the New Year', 'китайцы поздравляют с Новым годом']], look: null },
  { id: 's3', par: 1, room: 0, s: 'The Chinese also call this holiday the Spring Festival.',
    ru: 'Ещё китайцы называют этот праздник Праздником весны.',
    pairs: [['call this holiday', 'называют этот праздник'], ['the Spring Festival', 'Праздником весны']], look: [.8, .5, 1.35] },
  { id: 's4', par: 1, room: 0, s: 'Chinese people all over the world welcome the New Year sometime between winter and spring.',
    ru: 'Китайцы во всём мире встречают Новый год где-то между зимой и весной.',
    pairs: [['all over the world', 'во всём мире'], ['welcome the New Year', 'встречают Новый год'], ['between winter and spring', 'между зимой и весной']], look: [.7, .52, 1.2] },
  { id: 's5', par: 1, room: 0, s: 'The Spring Festival lasts for several weeks and celebrates the earth waking up after the cold winter.',
    ru: 'Праздник весны длится несколько недель и посвящён тому, что земля просыпается после холодной зимы.',
    pairs: [['lasts for several weeks', 'длится несколько недель'], ['the earth waking up', 'земля просыпается'], ['after the cold winter', 'после холодной зимы']], look: [.9, .8, 1.32] },

  { id: 's6', par: 2, room: 1, s: 'Before the New Year, families clean their houses and decorate the doors with texts on red paper.',
    ru: 'Перед Новым годом семьи убирают свои дома и украшают двери надписями на красной бумаге.',
    pairs: [['Before the New Year', 'Перед Новым годом'], ['clean their houses', 'убирают свои дома'], ['decorate the doors with texts on red paper', 'украшают двери надписями на красной бумаге']], look: [.68, .55, 1.2] },
  { id: 's7', par: 2, room: 1, s: 'These decorations keep out bad luck.',
    ru: 'Эти украшения не пускают в дом несчастья.',
    pairs: [['decorations', 'украшения'], ['keep out bad luck', 'не пускают в дом несчастья']], look: [.7, .48, 1.4] },
  { id: 's8', par: 2, room: 1, s: 'Girls and boys get their hair cut and buy new clothes.',
    ru: 'Девочки и мальчики стригутся и покупают новую одежду.',
    pairs: [['get their hair cut', 'стригутся'], ['buy new clothes', 'покупают новую одежду']], look: [.8, .7, 1.42] },

  { id: 's9', par: 3, room: 2, s: 'On New Year’s Eve, families have big traditional meals.',
    ru: 'В канун Нового года семьи устраивают большие праздничные застолья.',
    pairs: [['On New Year’s Eve', 'В канун Нового года'], ['big traditional meals', 'большие праздничные застолья']], look: [.68, .66, 1.12] },
  { id: 's10', par: 3, room: 2, s: 'In Southern China, they usually eat sweet rice pudding and honey.',
    ru: 'На юге Китая обычно едят сладкий рисовый пудинг и мёд.',
    pairs: [['In Southern China', 'На юге Китая'], ['sweet rice pudding and honey', 'сладкий рисовый пудинг и мёд']], look: [.74, .7, 1.36] },
  { id: 's11', par: 3, room: 2, s: 'They stay up until midnight to watch firework displays.',
    ru: 'Они не ложатся спать до полуночи, чтобы посмотреть фейерверки.',
    pairs: [['stay up until midnight', 'не ложатся спать до полуночи'], ['to watch firework displays', 'чтобы посмотреть фейерверки']], look: [.8, .2, 1.15] },
  { id: 's12', par: 3, room: 2, s: 'On New Year’s Day, they usually visit friends and family and of course eat lots of delicious food.',
    ru: 'В первый день Нового года обычно ходят в гости к друзьям и родным и, конечно, едят много вкусного.',
    pairs: [['On New Year’s Day', 'В первый день Нового года'], ['visit friends and family', 'ходят в гости к друзьям и родным'], ['lots of delicious food', 'много вкусного']], look: [.62, .62, 1.25] },
  { id: 's13', par: 3, room: 3, s: 'In the middle of the holiday season, people walk through the streets carrying beautiful lanterns.',
    ru: 'В середине праздников люди идут по улицам с красивыми фонариками в руках.',
    pairs: [['In the middle of the holiday season', 'В середине праздников'], ['walk through the streets', 'идут по улицам'], ['carrying beautiful lanterns', 'с красивыми фонариками в руках']], look: [.46, .5, 1.36] },
  { id: 's14', par: 3, room: 3, s: 'They follow a parade that includes big dragons, lion dancers in colourful costumes and people playing drums.',
    ru: 'Они идут за парадом, в котором участвуют большие драконы, танцоры в ярких костюмах львов и барабанщики.',
    pairs: [['big dragons', 'большие драконы'], ['lion dancers in colourful costumes', 'танцоры в ярких костюмах львов'], ['people playing drums', 'барабанщики']], look: null },

  { id: 's15', par: 4, room: 4, s: 'The way the Chinese people all get together to celebrate the New Year makes it a very special time.',
    ru: 'Китайцы собираются все вместе, чтобы отпраздновать Новый год, и это делает его совершенно особенным временем.',
    pairs: [['all get together', 'собираются все вместе'], ['to celebrate the New Year', 'чтобы отпраздновать Новый год'], ['a very special time', 'совершенно особенным временем']], look: [.74, .72, 1.3] },
  { id: 's16', par: 4, room: 4, s: 'These wonderful celebrations make it a very exciting holiday.',
    ru: 'Благодаря этим чудесным торжествам праздник получается очень ярким и увлекательным.',
    pairs: [['These wonderful celebrations', 'этим чудесным торжествам'], ['a very exciting holiday', 'праздник получается очень ярким и увлекательным']], look: [.7, .14, 1.25] },
];

const DO = 'This is an article from a travel magazine about Chinese New Year. Match the paragraphs to what they are about.';

/* the headings in the book's order; the words in brackets [text|class] get the colour of their proof */
const OPTIONS = [
  ['A', '[Name|kn]/[time|kt]/[place|kp]/[reason|kr] for celebrating', 'Название, время, место и причина праздника'],
  ['B', 'Traditions/activities', 'Традиции и занятия'],
  ['C', 'Comments', 'Комментарии, мнение автора'],
  ['D', 'Preparations', 'Подготовка к празднику'],
];

/* a = key, proof = [sentence, words, class], lamp = the syllable of the greeting on this lantern */
const TASK = [
  { a: 'A', lamp: 'Gung',
    proof: [['s3', 'the Spring Festival', 'kn'], ['s4', 'all over the world', 'kp'], ['s4', 'between winter and spring', 'kt'], ['s5', 'celebrates the earth waking up', 'kr']],
    why: 'Здесь есть всё: <b class="kn">название</b> праздника, <b class="kt">время</b>, <b class="kp">место</b> и <b class="kr">причина</b>, почему его отмечают.' },
  { a: 'D', lamp: 'Hay',
    proof: [['s6', 'Before the New Year', 'k0'], ['s6', 'clean their houses and decorate the doors', 'k0'], ['s8', 'get their hair cut and buy new clothes', 'k0']],
    why: 'Всё это делают <b>before</b>, до праздника: убирают, украшают двери, стригутся, покупают одежду. Это подготовка.' },
  { a: 'B', lamp: 'Fat',
    proof: [['s9', 'have big traditional meals', 'k0'], ['s11', 'watch firework displays', 'k0'], ['s12', 'visit friends and family', 'k0'], ['s14', 'follow a parade', 'k0']],
    why: 'Здесь рассказано, что люди делают в сам праздник: <b>have meals, watch, visit, follow a parade</b>. Это традиции и занятия.' },
  { a: 'C', lamp: 'Choy!',
    proof: [['s15', 'a very special time', 'k0'], ['s16', 'wonderful', 'k0'], ['s16', 'a very exciting holiday', 'k0']],
    why: 'Новых событий тут нет, автор говорит, что думает о празднике: <b>special, wonderful, exciting</b>. Это мнение.' },
];

/* pictures of the parts: name and the point that must stay in sight (x, y) */
const ROOMS = [['garden', .74, .55], ['door', .72, .6], ['table', .7, .6], ['parade', .72, .5], ['feast', .68, .36]];
