/* Exercise 3, Spotlight 6, Workbook, p. 32, unit 5d. The article is the text agreed with the teacher, word for word. */
const TITLE = 'Maslenitsa in Russia', TITLE_RU = 'Масленица в России';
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
  { p: 1, plan: [0, 1], c: ['Maslenitsa, or Pancake Week,', 'is', 'an important festival', 'in Russia.'], k: [2, 0, 3, 1],
    ru: 'Масленица, или Блинная неделя, — важный праздник в России.', m: ['The Chinese also call this holiday the Spring Festival.', 'Festival'],
    why: 'Второе название стоит между запятыми: <b>or</b> Pancake Week — «или». Перед <b>important</b> стоит <b>an</b>, потому что слово начинается с гласного звука.', f: [.5, .7], fx: 'steam', at: [[.47, .15], [.4, .58]] },
  { p: 1, plan: [0], c: ['People', 'celebrate it', 'in late winter,', 'and it lasts', 'seven days.'], k: [3, 1, 4, 0, 2],
    ru: 'Люди празднуют её в конце зимы, и длится она семь дней.', m: ['The Spring Festival lasts for several weeks and celebrates the earth waking up after the cold winter.', 'lasts', 'winter'],
    why: '<b>in</b> late winter — в конце зимы: со всеми временами года стоит <b>in</b>. Праздник один, поэтому it last<b>s</b>.', f: [.5, .68], fx: 'snow' },
  { p: 1, plan: [2], c: ['It celebrates', 'the end', 'of winter', 'and the beginning', 'of spring.'], k: [3, 0, 4, 2, 1],
    ru: 'Это праздник конца зимы и начала весны.', m: ['The Spring Festival lasts for several weeks and celebrates the earth waking up after the cold winter.', 'celebrates', 'winter'],
    why: '<b>the end of</b> winter — конец зимы, <b>the beginning of</b> spring — начало весны. На вопрос «чего?» отвечает <b>of</b>.', f: [.5, .4], fx: 'petals' },

  { p: 2, plan: [3], c: ['Before the festival,', 'families', 'put up', 'colourful decorations.'], k: [2, 3, 0, 1],
    ru: 'Перед праздником семьи развешивают яркие украшения.', m: ['Before the New Year, families clean their houses and decorate the doors with texts on red paper.', 'Before', 'families', 'decorate'],
    why: '<b>Before</b> the festival — перед праздником. <b>put up</b> decorations — развешивать украшения. <b>families</b> — их много, поэтому глагол без -s.', f: [.5, .57], fx: 'paper' },
  { p: 2, plan: [3], c: ['Children', 'make', 'a special', 'straw doll.'], k: [3, 1, 0, 2],
    ru: 'Дети мастерят особую соломенную куклу.', m: ['Girls and boys get their hair cut and buy new clothes.', 'Girls and boys'],
    why: '<b>children</b> — это много детей (один ребёнок — child), поэтому глагол без -s: <b>make</b>. <b>straw</b> doll — кукла из соломы.', f: [.5, .2], fx: 'paper' },

  { p: 3, plan: [4], c: ['During the week,', 'people', 'visit relatives', 'and have', 'festive meals.'], k: [2, 4, 0, 3, 1],
    ru: 'Всю неделю люди ходят в гости к родственникам и собираются за праздничным столом.', m: ['On New Year’s Day, they usually visit friends and family and of course eat lots of delicious food.', 'visit friends and family'],
    why: '<b>During</b> the week — в течение недели. После <b>visit</b> предлог не нужен: visit <b>relatives</b>. <b>have</b> meals — есть, собираться за столом.', f: [.34, .36], fx: 'steam', at: [[.25, .43], [.27, .73]] },
  { p: 3, plan: [4], c: ['They make', 'delicious pancakes', 'and eat them', 'with honey,', 'jam', 'or sour cream.'], k: [3, 5, 0, 2, 4, 1],
    ru: 'Они пекут вкусные блины и едят их с мёдом, вареньем или сметаной.', m: ['On New Year’s Day, they usually visit friends and family and of course eat lots of delicious food.', 'eat', 'delicious'],
    why: '<b>them</b> — их, то есть the pancakes. <b>with</b> honey — с мёдом. Перед последним словом ряда стоит <b>or</b> — «или».', f: [.5, .6], fx: 'honey', at: [[.5, .1]] },
  { p: 3, plan: [4], c: ['The pancakes', 'are', 'round and golden,', 'like the sun.'], k: [3, 0, 2, 1],
    ru: 'Блины круглые и золотистые, как солнце.',
    why: '<b>like</b> the sun — как солнце. Солнце у нас одно, поэтому перед ним стоит <b>the</b>.', f: [.5, .58], fx: 'sparks', at: [[.5, .33]] },
  { p: 3, plan: [5], c: ['In the streets,', 'people', 'sing,', 'dance', 'and play', 'exciting games.'], k: [4, 2, 0, 5, 1, 3],
    ru: 'На улицах люди поют, танцуют и играют в увлекательные игры.', m: ['In the middle of the holiday season, people walk through the streets carrying beautiful lanterns.', 'people', 'the streets'],
    why: '<b>In</b> the streets — на улицах: по-английски «в улицах». Три дела подряд: <b>sing</b>, <b>dance</b> <b>and</b> <b>play</b> — and стоит только перед последним.', f: [.5, .68], fx: 'paper' },
  { p: 3, plan: [4], c: ['On the last day,', 'people', 'say sorry', 'to their family', 'and friends.'], k: [2, 4, 1, 0, 3],
    ru: 'В последний день люди просят прощения у родных и друзей.', m: ['On New Year’s Day, they usually visit friends and family and of course eat lots of delicious food.', 'On', 'Day', 'friends and family'],
    why: '<b>On</b> the last day — в последний день: со словом day стоит <b>on</b>. Просить прощения у кого-то — say sorry <b>to</b> somebody.', f: [.5, .71], fx: 'hearts' },
  { p: 3, plan: [4], c: ['Finally,', 'they burn', 'the straw doll', 'and say goodbye', 'to winter.'], k: [3, 1, 4, 0, 2],
    ru: 'В конце они сжигают соломенную куклу и прощаются с зимой.',
    why: '<b>Finally</b> — наконец, в самом конце. Прощаться с чем-то — say goodbye <b>to</b> something.', f: [.5, .42], fx: 'embers' },

  { p: 4, plan: [6], c: ['The songs,', 'games', 'and pancakes', 'make it', 'a very exciting festival.'], k: [3, 1, 4, 0, 2],
    ru: 'Песни, игры и блины делают её очень увлекательным праздником.', m: ['These wonderful celebrations make it a very exciting holiday.', 'make it a very exciting'],
    why: '<b>make it</b> — делают её (Масленицу). Песен, игр и блинов много, поэтому <b>make</b> без -s.', f: [.5, .42], fx: 'paper' },
  { p: 4, plan: [6], c: ['Everybody', 'has', 'a great', 'time.'], k: [2, 0, 3, 1],
    ru: 'Все отлично проводят время.', m: ['The way the Chinese people all get together to celebrate the New Year makes it a very special time.', 'time'],
    why: '<b>Everybody</b> — «все», но глагол стоит как после he и she: <b>has</b>. have <b>a great time</b> — отлично проводить время.', f: [.5, .74], fx: 'petals' },
];
TEXT.forEach((t, i) => { t.id = 's' + (i + 1); t.s = t.c.join(' '); });
