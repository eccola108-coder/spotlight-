/* The text and the exercise exactly as in the book (Spotlight 6, p. 31, exercise 3).
   s = sentence, ru = translation, pairs = the same thought in both languages. */
const TEXT = [
  { id: 's1', room: 0, s: 'I love New Year’s Day!',
    ru: 'Я обожаю первый день Нового года!',
    pairs: [['New Year’s Day', 'первый день Нового года']] },
  { id: 's2', room: 0, s: 'To me, this is a day when my family get together and enjoy themselves.',
    ru: 'Для меня это день, когда моя семья собирается вместе и весело проводит время.',
    pairs: [['get together', 'собирается вместе'], ['enjoy themselves', 'весело проводит время']] },
  { id: 's3', room: 1, s: 'On January 1st, my house is always full of aunts, uncles and cousins who I haven’t seen for ages and we all have the chance to catch up with each other’s news.',
    ru: '1 января в моём доме всегда полно тёть, дядь, двоюродных братьев и сестёр, с которыми мы не виделись целую вечность, и у всех нас есть возможность узнать, что у кого нового.',
    pairs: [['full of', 'полно'], ['haven’t seen for ages', 'не виделись целую вечность'], ['catch up with each other’s news', 'узнать, что у кого нового']] },
  { id: 's4', room: 2, s: 'My mum always makes a delicious roast beef lunch and we all sit around the table and eat, talk and laugh for hours.',
    ru: 'Мама всегда готовит на обед вкуснейший ростбиф, и мы все сидим за столом, едим, разговариваем и смеёмся часами.',
    pairs: [['delicious roast beef lunch', 'на обед вкуснейший ростбиф'], ['sit around the table', 'сидим за столом'], ['for hours', 'часами']] },
  { id: 's5', room: 3, s: 'After this huge meal, it’s time to watch the Rose Bowl.',
    ru: 'После такого огромного застолья пора смотреть «Роуз Боул».',
    pairs: [['huge meal', 'огромного застолья'], ['it’s time to watch', 'пора смотреть']] },
  { id: 's6', room: 3, s: 'The Rose Bowl is one of the most important football championships in American League football.',
    ru: '«Роуз Боул» — один из самых важных чемпионатов Американской футбольной лиги.',
    pairs: [['one of the most important', 'один из самых важных'], ['championships', 'чемпионатов']] },
  { id: 's7', room: 3, s: 'Everybody has their favourite team and sometimes the yelling and cheering can get very loud!',
    ru: 'У каждого есть любимая команда, и иногда крики и шум болельщиков становятся очень громкими!',
    pairs: [['favourite team', 'любимая команда'], ['the yelling and cheering', 'крики и шум болельщиков']] },
  { id: 's8', room: 4, s: 'The food and the football are all great, but I think the best part of the day is when we make our New Year resolutions.',
    ru: 'Еда и футбол — это замечательно, но, по-моему, лучшее в этом дне — когда мы даём себе новогодние обещания.',
    pairs: [['the best part of the day', 'лучшее в этом дне'], ['make our New Year resolutions', 'даём себе новогодние обещания']] },
  { id: 's9', room: 4, s: 'Although most people don’t keep their New Year promises, it is interesting to hear what everybody wants to change about themselves!',
    ru: 'Хотя большинство людей не сдерживает свои новогодние обещания, интересно послушать, что каждый хочет изменить в себе!',
    pairs: [['Although', 'Хотя'], ['don’t keep their New Year promises', 'не сдерживает свои новогодние обещания'], ['change about themselves', 'изменить в себе']] },
];

const OPTIONS = [['A', 'Right'], ['B', 'Wrong'], ['C', 'Doesn’t say']];

/* a = key, proof = the words in the text, key = the words in the statement that decide */
const TASK = [
  { q: 'Sherry doesn’t really enjoy New Year’s Day.', a: 'B', key: 'doesn’t really enjoy', proof: ['s1', 'I love New Year’s Day!'],
    why: 'Шерри пишет: <b>I love</b> New Year’s Day! Значит, этот день Шерри очень нравится, а в предложении всё наоборот.' },
  { q: 'New Year’s Day is on the first day of January.', a: 'A', key: 'the first day of January', proof: ['s3', 'On January 1st'],
    why: '<b>January 1st</b> и <b>the first day of January</b> — это одно и то же: 1 января.' },
  { q: 'New Year’s Day is celebrated all over the world.', a: 'C', key: 'all over the world', proof: null,
    why: 'Шерри рассказывает только о своей семье. Про весь мир в тексте ничего не сказано.' },
  { q: 'Sherry’s mum makes a big dinner on New Year’s Day.', a: 'B', key: 'dinner', proof: ['s4', 'My mum always makes a delicious roast beef lunch'],
    why: 'Мама готовит <b>lunch</b> — обед. А в предложении <b>dinner</b> — ужин.' },
  { q: 'Sherry’s family help wash the dishes after the meal.', a: 'C', key: 'wash the dishes', proof: null,
    why: 'После еды все смотрят the Rose Bowl. Кто моет посуду, в тексте не сказано.' },
  { q: 'The people in Sherry’s family always support the same football team.', a: 'B', key: 'the same football team', proof: ['s7', 'Everybody has their favourite team'],
    why: 'У каждого <b>своя</b> любимая команда, а не <b>the same</b> — одна и та же.' },
  { q: 'Sherry’s favourite part of the holiday is the food.', a: 'B', key: 'the food', proof: ['s8', 'the best part of the day is when we make our New Year resolutions'],
    why: 'Еда — это здорово, но <b>the best part</b> для Шерри — новогодние обещания.' },
];

/* pictures of the five parts: name and the point that must stay in sight (x %, y %) */
const ROOMS = [['porch', 72, 50], ['hall', 80, 62], ['dining', 72, 72], ['living', 78, 70], ['desk', 80, 78]];
