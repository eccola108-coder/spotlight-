// Exercise 6 exactly as the book prints it. w: the words of the sentence; fix: what is wrong and what puts it right.
// A reel offers the forms of the same word (from: how the book has it, to: the right one; tail: the part that stays; mark: what stands after it).
// out: one word too many. free: may go as well, but nobody has to find it (New Year's Eve without "the").
export const TASK = ['Find', 'and', 'correct the mistakes', 'in the sentences below.'];
export const ITEMS = [
  { pic: 'term', high: true, bg: ['#fdf4da', '#f5dfa9', '#e8c680'], wall: '#93c3cf', spark: [.50, .40],
    w: ['What', 'classes', 'is', 'you', 'taking', 'this', 'term?'],
    fix: [{ at: [2], opts: ['am', 'is', 'are'], from: 1, to: 2 }],
    ru: 'Какие занятия ты посещаешь в этой четверти?',
    why: ['Подлежащее – <b>you</b>, поэтому <b class="h">are</b>: are you taking.', 'He, she, it – is. You, we, they – are.'] },
  { pic: 'santa', bg: ['#ecf6e8', '#c5dfbc', '#9cc595'], wall: '#efd091', spark: [.50, .34],
    w: ['My', 'little', 'cousin', 'still', 'is', 'believes', 'in', 'Father', 'Christmas.'],
    fix: [{ at: [4, 5], out: 4 }],
    ru: 'Мой маленький двоюродный брат до сих пор верит в Санта-Клауса.',
    why: ['Present Simple: <b class="h">believes</b> стоит само, без is.', 'Believe – не действие, а состояние, поэтому формы с is и -ing у него обычно нет.'] },
  { pic: 'five', bg: ['#f1edfb', '#d0c8ec', '#afa5d8'], wall: '#93cbb9', spark: [.84, .14],
    w: ['When', 'I', 'was', '5,', 'I', 'don’t', 'celebrate', 'the', 'New', 'Year’s', 'Eve', 'with', 'my', 'family.'],
    fix: [{ at: [5], opts: ['do', 'does', 'did'], tail: 'n’t', from: 0, to: 2 }], free: [7],
    ru: 'Когда мне было 5 лет, я не отмечал канун Нового года со своей семьёй.',
    why: ['<b>When I was 5</b> – это прошлое, поэтому Past Simple: <b class="h">didn’t</b> celebrate.', 'New Year’s Eve обычно пишут без the.'] },
  { pic: 'mum', bg: ['#fdefe9', '#f4cfc4', '#e1ab9d'], wall: '#a3c9de', spark: [.50, .34],
    w: ['There', 'wasn’t', 'somebody', 'to', 'help', 'mum', 'to', 'decorate', 'the', 'room', 'before', 'my', 'birthday,', 'so', 'she', 'did', 'it', 'myself.'],
    fix: [{ at: [2], opts: ['some', 'any', 'no'], tail: 'body', from: 0, to: 1 }, { at: [17], opts: ['my', 'your', 'him', 'her', 'it'], tail: 'self', mark: '.', from: 0, to: 3 }],
    ru: 'Перед моим днём рождения некому было помочь маме украсить комнату, поэтому она сделала это сама.',
    why: ['Отрицание <b>wasn’t</b> → <b class="h">anybody</b>.', '<b>She</b> did it <b class="h">herself</b> – она сама. Myself – только с I.'] },
  { pic: 'hot', bg: ['#e6f6f1', '#b9e0d5', '#8bc6b8'], wall: '#f2c88a', spark: [.80, .34],
    w: ['Have', 'we', 'got', 'something', 'cold', 'to', 'drink?', 'I’m', 'hot.'],
    fix: [{ at: [3], opts: ['some', 'any', 'no'], tail: 'thing', from: 0, to: 1 }],
    ru: 'У нас есть что-нибудь холодное попить? Мне жарко.',
    why: ['Это вопрос: Have we got …? → <b class="h">anything</b>.', 'Some- – в утверждениях, any- – в вопросах и отрицаниях.'] },
];
export const CLIPS = /*CLIPS*/{}, CLOCK = /*CLOCK*/{};
