/* Exercise 3, Spotlight 6, Workbook, p. 32, unit 5d. The article is the teacher's own text, word for word. */
const TITLE = 'Victory Day in Russia', TITLE_RU = 'День Победы в России';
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
  { p: 1, plan: [0, 1], c: ['Victory Day', 'is', 'a very important holiday', 'in Russia.'], k: [2, 0, 3, 1], n: 'Victory Day is',
    ru: 'День Победы — очень важный праздник в России.', m: ['The Chinese also call this holiday the Spring Festival.', 'holiday'],
    why: '<b>Victory Day</b> — название праздника, оба слова с большой буквы. Праздник один, поэтому <b>a</b> very important <b>holiday</b>.', f: [.5, .66], fx: 'petals' },
  { p: 1, plan: [0], c: ['People', 'celebrate', 'it', 'on', 'the 9th of May.'], k: [1, 4, 0, 3, 2], n: 'People celebrate',
    ru: 'Люди празднуют его 9 мая.', m: ['The way the Chinese people all get together to celebrate the New Year makes it a very special time.', 'people', 'celebrate'],
    why: '<b>it</b> — это Victory Day, чтобы не повторять название. С датой всегда <b>on</b>: <b>on</b> the 9th of May.', f: [.68, .62], fx: 'paper' },
  { p: 1, plan: [2], c: ['It is', 'a special day', 'because', 'it celebrates', 'the victory', 'in World War II.'], k: [3, 0, 5, 2, 1, 4], n: 'It is a special day because',
    ru: 'Это особенный день, потому что в этот день празднуют победу во Второй мировой войне.', m: ['The Spring Festival lasts for several weeks and celebrates the earth waking up after the cold winter.', 'celebrates'],
    why: '<b>because</b> — потому что: после него мы называем причину. С <b>it</b> у глагола окончание <b>-s</b>: it celebrate<b>s</b>.', f: [.5, .45], fx: 'embers' },
  { p: 1, plan: [1, 2], c: ['People', 'all over the country', 'remember', 'the soldiers', 'who fought for peace.'], k: [4, 2, 0, 3, 1], n: 'People all over the country',
    ru: 'Люди по всей стране вспоминают солдат, которые сражались за мир.', m: ['Chinese people all over the world welcome the New Year sometime between winter and spring.', 'people all over the'],
    why: '<b>who</b> — «который» о людях: the soldiers <b>who</b> fought. <b>fought</b> — прошедшее время от fight.', f: [.5, .7], fx: 'embers' },

  { p: 2, plan: [3], c: ['Before the holiday,', 'people', 'clean and decorate', 'streets', 'and monuments.'], k: [2, 4, 1, 0, 3], n: 'Before the holiday,',
    ru: 'Перед праздником люди убирают и украшают улицы и памятники.', m: ['Before the New Year, families clean their houses and decorate the doors with texts on red paper.', 'Before the', 'clean', 'and decorate'],
    why: '<b>people</b> — «люди», их много, поэтому глаголы без -s: people <b>clean</b> and <b>decorate</b>.', f: [.7, .62], fx: 'bubbles' },
  { p: 2, plan: [3], c: ['They', 'buy', 'flowers', 'and cards.'], k: [3, 1, 0, 2], n: 'They buy',
    ru: 'Они покупают цветы и открытки.', m: ['Girls and boys get their hair cut and buy new clothes.', 'buy'],
    why: '<b>They</b> — это люди (people) из предыдущего предложения.', f: [.7, .66], fx: 'petals' },
  { p: 2, plan: [3], c: ['Children', 'learn', 'poems and songs', 'about the war.'], k: [2, 3, 0, 1], n: 'Children learn',
    ru: 'Дети учат стихи и песни о войне.',
    why: '<b>children</b> — «дети», их много, поэтому <b>learn</b> без -s. <b>about</b> the war — о войне.', f: [.5, .68], fx: 'notes' },
  { p: 2, plan: [3], c: ['Families', 'also', 'prepare food', 'for a special dinner.'], k: [1, 3, 2, 0], n: 'Families also',
    ru: 'Ещё семьи готовят еду для праздничного ужина.', m: ['On New Year’s Eve, families have big traditional meals.', 'families'],
    why: '<b>also</b> («ещё», «также») стоит перед глаголом: families <b>also</b> prepare.', f: [.35, .68], fx: 'steam' },

  { p: 3, plan: [4], c: ['On 9 May,', 'there are', 'parades', 'in many cities.'], k: [3, 0, 2, 1], n: 'On 9 May,',
    ru: '9 мая во многих городах проходят парады.', m: ['They follow a parade that includes big dragons, lion dancers in colourful costumes and people playing drums.', 'parade'],
    why: 'Парадов много, поэтому <b>there are</b> parade<b>s</b>. Если парад один: there is a parade.', f: [.5, .68], fx: 'paper' },
  { p: 3, plan: [5], c: ['People', 'watch parades', 'in the streets', 'or on TV.'], k: [2, 0, 3, 1], n: 'People watch',
    ru: 'Люди смотрят парады на улицах или по телевизору.', m: ['In the middle of the holiday season, people walk through the streets carrying beautiful lanterns.', 'people', 'the streets'],
    why: '<b>in</b> the streets — на улицах, <b>on</b> TV — по телевизору.', f: [.5, .66], fx: 'paper' },
  { p: 3, plan: [4], c: ['They', 'lay flowers', 'at monuments', 'to soldiers.'], k: [1, 3, 0, 2], n: 'They lay',
    ru: 'Они возлагают цветы к памятникам солдатам.',
    why: '<b>lay flowers</b> — возлагать цветы. A monument <b>to</b> soldiers — памятник солдатам.', f: [.5, .74], fx: 'petals' },
  { p: 3, plan: [4], c: ['They', 'visit', 'old soldiers', 'and say', 'thank you.'], k: [2, 4, 1, 0, 3], n: 'They visit',
    ru: 'Они навещают старых солдат и говорят спасибо.', m: ['On New Year’s Day, they usually visit friends and family and of course eat lots of delicious food.', 'they', 'visit'],
    why: 'После <b>visit</b> предлог не нужен: visit <b>old soldiers</b>. <b>say thank you</b> — сказать спасибо.', f: [.5, .7], fx: 'petals' },
  { p: 3, plan: [5], c: ['In the evening,', 'families', 'watch fireworks', 'and spend time', 'together.'], k: [3, 1, 4, 0, 2], n: 'In the evening,',
    ru: 'Вечером семьи смотрят салют и проводят время вместе.', m: ['They stay up until midnight to watch firework displays.', 'watch firework'],
    why: '<b>in</b> the evening — вечером. <b>spend time together</b> — проводить время вместе.', f: [.5, .5], fx: 'bursts' },

  { p: 4, plan: [6], c: ['The way', 'people get together', 'on this day', 'makes it', 'a very special time.'], k: [4, 1, 3, 0, 2], n: 'The way',
    ru: 'То, как люди собираются вместе в этот день, делает его совсем особенным временем.', m: ['The way the Chinese people all get together to celebrate the New Year makes it a very special time.', 'The way', 'get together', 'makes it a very special time'],
    why: '<b>The way</b> people get together — «то, как люди собираются вместе». Это одно целое, поэтому make<b>s</b>.', f: [.5, .7], fx: 'paper' },
  { p: 4, plan: [6], c: ['It is', 'a sad', 'but happy', 'holiday.'], k: [2, 0, 3, 1], n: 'It is',
    ru: 'Это грустный, но радостный праздник.', m: ['These wonderful celebrations make it a very exciting holiday.', 'holiday'],
    why: '<b>but</b> — «но»: соединяет противоположные слова, <b>sad</b> и <b>happy</b>.', f: [.5, .62], fx: 'embers' },
  { p: 4, plan: [6], c: ['Russian people', 'are proud', 'of', 'their history.'], k: [1, 3, 0, 2], n: 'Russian people',
    ru: 'Русские люди гордятся своей историей.',
    why: 'Гордиться чем-то — be proud <b>of</b>, всегда с <b>of</b>.', f: [.4, .74], fx: 'sparks' },
];
TEXT.forEach((t, i) => { t.id = 's' + (i + 1); t.s = t.c.join(' '); });
