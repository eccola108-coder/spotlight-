/* Exercise 3, Spotlight 6, Workbook, p. 32, unit 5d. The article is the text agreed with the teacher, word for word. */
const TITLE = 'New Year in Russia', TITLE_RU = 'Новый год в России';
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
   m = a sentence of Ex. 1 with the same words, f = the middle of the picture, fx = what happens when the sentence is ready, at = its places in the picture */
const TEXT = [
  { p: 1, plan: [0, 1], c: ['New Year', 'is', 'a very popular', 'holiday', 'in Russia.'], k: [3, 1, 4, 0, 2],
    ru: 'Новый год — очень популярный праздник в России.', m: ['The Chinese also call this holiday the Spring Festival.', 'holiday'],
    why: 'Перед словами <b>very popular holiday</b> стоит <b>a</b>: праздников много, и это один из них. <b>in</b> Russia — в России.', f: [.5, .55], fx: 'paper' },
  { p: 1, plan: [0], c: ['People', 'celebrate it', 'on 31st December,', 'and the holidays', 'last', 'more than a week.'], k: [3, 5, 1, 0, 4, 2],
    ru: 'Люди празднуют его 31 декабря, и праздничные дни длятся больше недели.', m: ['The Spring Festival lasts for several weeks and celebrates the earth waking up after the cold winter.', 'lasts for several weeks'],
    why: 'С датой стоит <b>on</b>: <b>on</b> 31st December. Читаем: on the thirty-first of December. <b>the holidays</b> — праздничные дни, их много, поэтому <b>last</b> без -s.', f: [.5, .8], fx: 'snow' },
  { p: 1, plan: [2], c: ['It celebrates', 'the end', 'of the old year', 'and the beginning', 'of the new one.'], k: [3, 0, 4, 2, 1],
    ru: 'Это праздник конца старого года и начала нового.', m: ['The Spring Festival lasts for several weeks and celebrates the earth waking up after the cold winter.', 'celebrates'],
    why: '<b>the end of</b> the old year — конец старого года: на вопрос «чего?» отвечает <b>of</b>. <b>one</b> стоит вместо слова year, чтобы его не повторять.', f: [.5, .67], fx: 'sparks', at: [[.452, .564]] },

  { p: 2, plan: [3], c: ['Before New Year’s Eve,', 'families', 'clean', 'their houses.'], k: [2, 3, 0, 1],
    ru: 'Перед новогодней ночью семьи убирают свои дома.', m: ['Before the New Year, families clean their houses and decorate the doors with texts on red paper.', 'Before', 'families clean their houses'],
    why: '<b>New Year’s Eve</b> — канун Нового года, 31 декабря. <b>families</b> — их много, поэтому глагол без -s: <b>clean</b>.', f: [.5, .75], fx: 'bubbles', at: [[.5, .56]] },
  { p: 2, plan: [3], c: ['They', 'put up', 'a New Year tree', 'and colourful decorations.'], k: [2, 0, 3, 1],
    ru: 'Они ставят ёлку и развешивают яркие украшения.', m: ['These decorations keep out bad luck.', 'decorations'],
    why: '<b>put up</b> говорят и про ёлку, и про украшения: <b>put up</b> a tree — поставить ёлку, <b>put up</b> decorations — развесить украшения.', f: [.5, .62], fx: 'embers' },
  { p: 2, plan: [3], c: ['Children', 'write', 'special letters', 'to Father Frost.'], k: [3, 1, 0, 2],
    ru: 'Дети пишут особые письма Деду Морозу.', m: ['Girls and boys get their hair cut and buy new clothes.', 'Girls and boys'],
    why: '<b>children</b> — это много детей (один ребёнок — child), поэтому <b>write</b> без -s. Писать кому-то — write <b>to</b> somebody.', f: [.5, .5], fx: 'snow' },

  { p: 3, plan: [4], c: ['On New Year’s Eve,', 'relatives', 'get together', 'and have a festive meal', 'with Olivier salad', 'and tangerines.'], k: [2, 4, 0, 5, 3, 1],
    ru: 'В новогодний вечер родственники собираются вместе за праздничным столом с оливье и мандаринами.', m: ['On New Year’s Eve, families have big traditional meals.', 'On New Year’s Eve', 'have', 'meals'],
    why: '<b>On</b> New Year’s Eve — с названием дня стоит <b>on</b>. <b>get together</b> — собираться вместе. <b>have a meal</b> — есть, сидеть за столом.', f: [.5, .5], fx: 'hearts' },
  { p: 3, plan: [4], c: ['At midnight,', 'people', 'listen to', 'the Kremlin clock', 'on TV', 'and make a wish.'], k: [3, 5, 1, 0, 4, 2],
    ru: 'В полночь люди слушают бой кремлёвских курантов по телевизору и загадывают желание.', m: ['They stay up until midnight to watch firework displays.', 'midnight'],
    why: '<b>At</b> midnight — в полночь: с точным временем стоит <b>at</b>. Слушать что-то — listen <b>to</b>. <b>on</b> TV — по телевизору. <b>make a wish</b> — загадать желание.', f: [.5, .54], fx: 'sparks', at: [[.5, .55]] },
  { p: 3, plan: [4], c: ['Then', 'they', 'exchange', 'gifts.'], k: [2, 0, 3, 1],
    ru: 'Потом они дарят друг другу подарки.',
    why: '<b>Then</b> — потом. <b>exchange gifts</b> — обмениваться подарками: «чем» по-английски стоит сразу после <b>exchange</b>, без предлога.', f: [.5, .8], fx: 'paper' },
  { p: 3, plan: [5], c: ['Finally,', 'they go outside', 'and watch', 'an exciting', 'fireworks display.'], k: [2, 4, 1, 0, 3],
    ru: 'В конце они выходят на улицу и смотрят захватывающий салют.', m: ['They stay up until midnight to watch firework displays.', 'watch firework displays'],
    why: '<b>Finally</b> — наконец, в самом конце. Перед <b>exciting</b> стоит <b>an</b>, потому что слово начинается с гласного звука.', f: [.5, .5], fx: 'burst', at: [[.235, .2], [.52, .08], [.745, .215], [.1, .38], [.88, .44]] },

  { p: 4, plan: [6], c: ['The New Year tree,', 'the gifts', 'and the fireworks', 'make it', 'a wonderful holiday.'], k: [3, 1, 4, 0, 2],
    ru: 'Ёлка, подарки и салют делают его чудесным праздником.', m: ['These wonderful celebrations make it a very exciting holiday.', 'wonderful', 'make it', 'holiday'],
    why: '<b>make it</b> — делают его (Новый год). Ёлка, подарки и салют — это «они», поэтому <b>make</b> без -s.', f: [.5, .58], fx: 'burst', at: [[.24, .17], [.52, .05], [.74, .18], [.1, .35], [.87, .4]] },
  { p: 4, plan: [6], c: ['Everybody', 'has', 'a great', 'time.'], k: [2, 0, 3, 1],
    ru: 'Все отлично проводят время.', m: ['The way the Chinese people all get together to celebrate the New Year makes it a very special time.', 'time'],
    why: '<b>Everybody</b> — «все», но глагол стоит как после he и she: <b>has</b>. have <b>a great time</b> — отлично проводить время.', f: [.5, .62], fx: 'paper' },
];
TEXT.forEach((t, i) => { t.id = 's' + (i + 1); t.s = t.c.join(' '); });
