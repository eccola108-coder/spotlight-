/* Exercise 3, Spotlight 6, Workbook, p. 32, unit 5d. The article is the teacher's own text, word for word. */
const TITLE = 'Easter in Russia', TITLE_RU = 'Пасха в России';
const DO = 'Write an article about a special celebration in your country. Use Ex. 1 as a model.';
const ABOUT = 'Write about:';

/* the plan of the book, in its order; m = the sentence of Ex. 1 that shows the point, at = its place in the picture of Ex. 1 */
const PLAN = [
  { t: 'name of celebration', ru: 'название праздника', m: ['The Chinese also call this holiday the Spring Festival.', 'the Spring Festival', 'Китайцы ещё называют этот праздник Праздником весны.'], at: [.62, .55, 1] },
  { t: 'place of celebration', ru: 'где празднуют', m: ['Chinese people all over the world welcome the New Year sometime between winter and spring.', 'all over the world', 'Китайцы во всём мире встречают Новый год где-то между зимой и весной.'], at: [.76, .6, 1.35] },
  { t: 'reason for celebration', ru: 'почему празднуют', m: ['The Spring Festival lasts for several weeks and celebrates the earth waking up after the cold winter.', 'celebrates the earth waking up after the cold winter', 'Праздник весны длится несколько недель и посвящён тому, что земля просыпается после холодной зимы.'], at: [.1, .68, 1.75] },
  { t: 'preparations', ru: 'подготовка', m: ['Before the New Year, families clean their houses and decorate the doors with texts on red paper.', 'clean their houses and decorate the doors', 'Перед Новым годом семьи убирают свои дома и украшают двери надписями на красной бумаге.'], at: [.235, .64, 1.5] },
  { t: 'traditions', ru: 'традиции', m: ['On New Year’s Eve, families have big traditional meals.', 'have big traditional meals', 'В канун Нового года семьи собираются за большим праздничным столом.'], at: [.53, .66, 1.6] },
  { t: 'activities', ru: 'что делают в праздник', m: ['In the middle of the holiday season, people walk through the streets carrying beautiful lanterns.', 'walk through the streets', 'В разгар праздников люди ходят по улицам с красивыми фонариками.'], at: [.7, .74, 1.8] },
  { t: 'comments', ru: 'ваше мнение', m: ['These wonderful celebrations make it a very exciting holiday.', 'a very exciting holiday', 'Эти чудесные торжества делают его очень увлекательным праздником.'], at: [.62, .66, 1.25] },
];

/* p = paragraph, c = the ready pieces in their order, k = how the cards lie on the table, plan = the points of the plan,
   n = how many first words stand on the last page, m = a sentence of Ex. 1 with the same words, f = the middle of the picture, fx = what happens when the sentence is ready */
const TEXT = [
  { p: 1, plan: [0, 1], c: ['Easter', 'is', 'an important holiday', 'in Russia.'], k: [2, 0, 3, 1], n: 'Easter is',
    ru: 'Пасха — важный праздник в России.', m: ['The Chinese also call this holiday the Spring Festival.', 'holiday'],
    why: '<b>Easter</b> — название праздника: с большой буквы и без the. Перед <b>important</b> стоит <b>an</b>, потому что слово начинается с гласного звука.', f: [.5, .72], fx: 'petals' },
  { p: 1, plan: [0], c: ['People', 'celebrate it', 'in spring,', 'but the date', 'changes', 'every year.'], k: [3, 1, 5, 0, 4, 2], n: 'People celebrate it',
    ru: 'Люди празднуют её весной, но дата каждый год меняется.', m: ['Chinese people all over the world welcome the New Year sometime between winter and spring.', 'people', 'spring'],
    why: '<b>in</b> spring — весной: со всеми временами года стоит <b>in</b>. Дата одна, поэтому the date change<b>s</b>.', f: [.5, .6], fx: 'petals' },
  { p: 1, plan: [2], c: ['It is', 'a Christian holiday', 'that celebrates', 'the resurrection', 'of Jesus Christ.'], k: [3, 0, 4, 2, 1], n: 'It is a Christian holiday',
    ru: 'Это христианский праздник, посвящённый воскресению Иисуса Христа.', m: ['The Spring Festival lasts for several weeks and celebrates the earth waking up after the cold winter.', 'celebrates'],
    why: '<b>that</b> — «который»: a holiday <b>that</b> celebrates. <b>resurrection</b> — воскресение.', f: [.5, .45], fx: 'rings' },
  { p: 1, plan: [4], c: ['On this day,', 'people say', '“Christ is risen!”', 'to each other.'], k: [2, 3, 0, 1], n: 'On this day, people say',
    ru: 'В этот день люди говорят друг другу: «Христос воскресе!»', m: ['On New Year’s Day, they usually visit friends and family and of course eat lots of delicious food.', 'On', 'Day'],
    why: '<b>On</b> this day — в этот день: со словом day стоит <b>on</b>. <b>to each other</b> — друг другу.', f: [.5, .7], fx: 'petals' },

  { p: 2, plan: [3], c: ['Before Easter,', 'people', 'clean and decorate', 'their houses', 'and buy candles.'], k: [2, 4, 1, 0, 3], n: 'Before Easter,',
    ru: 'Перед Пасхой люди убирают и украшают свои дома и покупают свечи.', m: ['Before the New Year, families clean their houses and decorate the doors with texts on red paper.', 'Before', 'clean their houses', 'and decorate'],
    why: '<b>Before</b> Easter — перед Пасхой. <b>people</b> — «люди», их много, поэтому глаголы без -s: <b>clean</b>, <b>decorate</b>, <b>buy</b>.', f: [.5, .72], fx: 'bubbles' },
  { p: 2, plan: [3], c: ['Women and girls', 'bake', 'a special Easter cake', 'called kulich', 'and paint eggs', 'in bright colours.'], k: [4, 2, 0, 5, 1, 3], n: 'Women and girls',
    ru: 'Женщины и девочки пекут особый пасхальный пирог, который называется кулич, и раскрашивают яйца яркими красками.', m: ['Girls and boys get their hair cut and buy new clothes.', 'Girls and boys'],
    why: '<b>called</b> — «который называется»: a cake <b>called</b> kulich. <b>in</b> bright colours — яркими красками.', f: [.5, .85], fx: 'sprinkles' },

  { p: 3, plan: [4], c: ['The night before Easter,', 'many people', 'go to church', 'and light candles.'], k: [3, 1, 0, 2], n: 'The night before Easter,',
    ru: 'В ночь перед Пасхой многие люди идут в церковь и зажигают свечи.', m: ['On New Year’s Eve, families have big traditional meals.', 'New Year’s Eve'],
    why: '<b>go to church</b> — идти в церковь на службу: здесь the не нужен. <b>light</b> — тут это глагол «зажигать».', f: [.5, .72], fx: 'embers' },
  { p: 3, plan: [4], c: ['On Easter Day,', 'families', 'have', 'a big dinner.'], k: [1, 3, 0, 2], n: 'On Easter Day,',
    ru: 'В день Пасхи семьи собираются за праздничным обедом.', m: ['On New Year’s Eve, families have big traditional meals.', 'families have big'],
    why: '<b>On</b> Easter Day — в день Пасхи: со словом Day стоит <b>on</b>. <b>have dinner</b> — обедать, а не «иметь обед».', f: [.5, .85], fx: 'steam' },
  { p: 3, plan: [4], c: ['They', 'eat', 'kulich,', 'painted eggs', 'and other', 'delicious food.'], k: [3, 5, 0, 2, 4, 1], n: 'They eat',
    ru: 'Они едят кулич, крашеные яйца и другую вкусную еду.', m: ['On New Year’s Day, they usually visit friends and family and of course eat lots of delicious food.', 'eat', 'delicious food'],
    why: '<b>They</b> — это families из предыдущего предложения. <b>painted</b> eggs — раскрашенные яйца: paint + <b>-ed</b>.', f: [.5, .8], fx: 'sprinkles' },
  { p: 3, plan: [5], c: ['People', 'give eggs', 'to each other', 'and play games', 'with them.'], k: [3, 0, 4, 1, 2], n: 'People give eggs',
    ru: 'Люди дарят друг другу яйца и играют с ними.',
    why: 'Дарить что-то кому-то — <b>give</b> something <b>to</b> somebody. <b>with them</b> — с ними, то есть with the eggs.', f: [.5, .85], fx: 'eggs' },
  { p: 3, plan: [5], c: ['Many families', 'visit', 'their relatives', 'and friends.'], k: [2, 0, 3, 1], n: 'Many families visit',
    ru: 'Многие семьи навещают родственников и друзей.', m: ['On New Year’s Day, they usually visit friends and family and of course eat lots of delicious food.', 'visit friends and family'],
    why: 'После <b>visit</b> предлог не нужен: visit <b>their relatives</b>. <b>relatives</b> — родственники.', f: [.5, .8], fx: 'petals' },

  { p: 4, plan: [6], c: ['The way', 'people get together', 'and celebrate Easter', 'makes it', 'a very special time.'], k: [4, 1, 3, 0, 2], n: 'The way',
    ru: 'То, как люди собираются вместе и празднуют Пасху, делает её совсем особенным временем.', m: ['The way the Chinese people all get together to celebrate the New Year makes it a very special time.', 'The way', 'get together', 'makes it a very special time'],
    why: '<b>The way</b> people get together — «то, как люди собираются вместе». Это одно целое, поэтому make<b>s</b>.', f: [.5, .72], fx: 'petals' },
  { p: 4, plan: [6], c: ['It is', 'a warm', 'and happy', 'holiday.'], k: [2, 0, 3, 1], n: 'It is',
    ru: 'Это тёплый и радостный праздник.', m: ['These wonderful celebrations make it a very exciting holiday.', 'holiday'],
    why: 'Оба слова говорят, какой это праздник, и стоят перед ним: a <b>warm</b> and <b>happy</b> holiday.', f: [.5, .9], fx: 'petals' },
];
TEXT.forEach((t, i) => { t.id = 's' + (i + 1); t.s = t.c.join(' '); });
