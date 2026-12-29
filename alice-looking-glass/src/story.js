// The dialogue exactly as in the book (Spotlight 6, Extensive Reading 5).
// Every sentence has a number; its recording is voice/<number>.mp3.
// | marks where a line ends on the wide page: the words that are said in one breath stay together.
const SAY = {
  1:  ["What a beautiful|belt you’ve got!", "Какой у вас красивый пояс!"],
  2:  ["It’s a cravat, child,|and a beautiful one,|as you say.", "Это шейный платок, дитя, и, как ты говоришь, красивый."],
  3:  ["It’s a present|from the White King|and Queen!", "Это подарок от Белого Короля и Белой Королевы!"],
  4:  ["There now!", "Вот так-то!"],
  5:  ["Is it really?", "Правда?"],
  6:  ["They gave it to me,|for an unbirthday|present!", "Они подарили мне его на день нерождения!"],
  7:  ["I beg your pardon?", "Простите?"],
  8:  ["I’m not offended.", "Я не обиделся."],
  9:  ["I mean, what is|an unbirthday|present?", "Я хотела спросить, что такое подарок на день нерождения?"],
  10: ["A present people|give you|when it isn’t|your birthday,|of course!", "Конечно же, это подарок, который тебе дарят не в день рождения!"],
  11: ["I like birthday|presents best.", "Мне больше всего нравятся подарки на день рождения."],
  12: ["You don’t know|what you are|talking about!", "Ты сама не знаешь, о чём говоришь!"],
  13: ["How many days|are there|in a year?", "Сколько дней в году?"],
  14: ["Three hundred|and sixty-five.", "Триста шестьдесят пять."],
  15: ["And how many|birthdays have you?", "А сколько у тебя дней рождения?"],
  16: ["One.", "Один."],
  17: ["I’d rather see|that on paper.", "Я бы предпочёл увидеть это на бумаге."],
  18: ["365 − 1 = 364", "(пишет на листке бумаги) 365 − 1 = 364"],
  19: ["Then that shows|that there are|three hundred and|sixty-four days|when you might|get unbirthday|presents …", "Значит, есть триста шестьдесят четыре дня, когда ты можешь получать подарки на день нерождения…"],
  20: ["Certainly …", "Конечно…"],
};
// A = Alice, H = Humpty Dumpty
const PAGES = [
  {pic:'cravat',     turns:[['A',1],['H',2]]},
  {pic:'king-queen', turns:[['H',3,4],['A',5]]},
  {pic:'king-queen', turns:[['H',6],['A',7]]},
  {pic:'unbirthday', turns:[['H',8],['A',9]]},
  {pic:'unbirthday', turns:[['H',10],['A',11]]},
  {pic:'unbirthday', turns:[['H',12,13],['A',14]]},
  {pic:'paper',      turns:[['H',15],['A',16],['H',17]]},
  {pic:'paper',      turns:[['A',18]]},
  {pic:'presents',   turns:[['H',19],['A',20]]},
];
// Left outline of the figures in each painting (x, y in its own 1672 x 941 pixels): the text flows around it.
const OUTLINE = {
  cravat:       [[760,0],[760,150],[695,190],[680,240],[625,310],[622,375],[640,410],[590,470],[585,500],[545,545],[505,590],[497,660],[520,720],[610,745],[610,941]],
  'king-queen': [[760,0],[700,90],[630,140],[625,230],[585,270],[580,300],[538,345],[535,430],[520,520],[490,600],[455,655],[415,705],[370,740],[362,800],[362,941]],
  unbirthday:   [[760,0],[690,150],[617,195],[617,250],[590,300],[550,360],[503,430],[498,490],[522,560],[505,600],[500,640],[450,690],[446,760],[425,830],[395,941]],
  paper:        [[770,0],[770,200],[715,270],[675,340],[655,395],[655,440],[605,465],[570,520],[535,570],[522,640],[495,700],[488,780],[470,941]],
  presents:     [[760,0],[690,140],[625,185],[620,225],[592,260],[566,320],[566,400],[590,440],[560,490],[540,520],[505,580],[480,640],[478,680],[525,730],[590,755],[590,941]],
};
// Pencil strokes for the sum, each drawn in a 60 x 100 box
const PENCIL = {
  3:['M11 19C20 4 50 5 48 26C46 41 31 46 23 46C40 45 54 56 50 74C46 95 17 97 7 80'],
  6:['M45 8C25 19 10 45 10 68C10 88 23 96 34 94C48 92 55 76 48 64C41 52 20 55 12 71'],
  5:['M20 13L15 46C26 37 51 41 51 66C51 91 22 99 7 84','M20 13C30 15 41 13 52 9'],
  1:['M13 31C21 25 28 18 33 9C32 38 31 66 31 94'],
  4:['M34 8C27 29 17 47 7 62C23 63 40 61 56 58','M41 39C40 58 38 77 37 97'],
  '−':['M6 54C20 52 36 53 50 51'],
  '=':['M6 43C20 41 36 42 51 40','M7 63C21 61 37 62 52 60'],
};
