// The lesson content. Everything the children read is in this file.

export const TITLE = 'Are you dancing?';

/** The game as the book gives it (Spotlight 6, Module 5b). */
export const BOOK = {
  heading: 'GAME',
  steps: [
    'Imagine you are attending a special event.',
    'The class in teams try to guess what you are doing there.',
  ],
};

/** What the Leader can be doing. `verb` → `ing` is shown on the question builder, `rest` completes the question. */
export const ACTIONS = {
  dance:           { verb: 'dance',    ing: 'dancing',     rest: '' },
  sing:            { verb: 'sing',     ing: 'singing',     rest: '' },
  blow_candles:    { verb: 'blow out', ing: 'blowing out', rest: 'the candles' },
  open_present:    { verb: 'open',     ing: 'opening',     rest: 'a present' },
  eat_cake:        { verb: 'eat',      ing: 'eating',      rest: 'cake' },
  take_photos:     { verb: 'take',     ing: 'taking',      rest: 'photos' },
  throw_petals:    { verb: 'throw',    ing: 'throwing',    rest: 'petals' },
  make_speech:     { verb: 'make',     ing: 'making',      rest: 'a speech' },
  drink_juice:     { verb: 'drink',    ing: 'drinking',    rest: 'juice' },
  play_guitar:     { verb: 'play',     ing: 'playing',     rest: 'the guitar' },
  play_violin:     { verb: 'play',     ing: 'playing',     rest: 'the violin' },
  play_drums:      { verb: 'play',     ing: 'playing',     rest: 'the drums' },
  put_on_mask:     { verb: 'put on',   ing: 'putting on',  rest: 'a mask' },
  decorate_tree:   { verb: 'decorate', ing: 'decorating',  rest: 'the tree' },
  watch_fireworks: { verb: 'watch',    ing: 'watching',    rest: 'the fireworks' },
};

const tail = a => (a.rest ? ' ' + a.rest : '');
export const question = id => `Are you ${ACTIONS[id].ing}${tail(ACTIONS[id])}?`;
export const sentence = (name, id) => `${name} is ${ACTIONS[id].ing}${tail(ACTIONS[id])}.`;
export const YES = 'Yes, I am!';
export const NO = 'No, I’m not.';

export const NAMES = { lily: 'Lily', max: 'Max', ava: 'Ava', ben: 'Ben' };
export const CAPTAIN = { a: 'ava', b: 'ben' };

/** Five events. The options are always shown in this order. */
export const ROUNDS = [
  { set: 'birthday', event: 'A birthday party', line: 'I’m at a birthday party.',  leader: 'lily', guests: ['max', 'ava', 'ben'],
    options: ['dance', 'blow_candles', 'open_present', 'eat_cake'] },
  { set: 'wedding',  event: 'A wedding',        line: 'I’m at a wedding.',         leader: 'max',  guests: ['lily', 'ava', 'ben'],
    options: ['dance', 'take_photos', 'throw_petals', 'make_speech'] },
  { set: 'concert',  event: 'A school concert', line: 'I’m at a school concert.',  leader: 'ben',  guests: ['lily', 'max', 'ava'],
    options: ['sing', 'play_guitar', 'play_violin', 'play_drums'] },
  { set: 'costume',  event: 'A costume party',  line: 'I’m at a costume party.',   leader: 'ava',  guests: ['lily', 'max', 'ben'],
    options: ['dance', 'put_on_mask', 'take_photos', 'drink_juice'] },
  { set: 'newyear',  event: 'A New Year party', line: 'I’m at a New Year party.',  leader: 'lily', guests: ['max', 'ava', 'ben'],
    options: ['decorate_tree', 'watch_fireworks', 'open_present', 'sing'] },
];

/** "Ask a question" slide: tap a verb, the Leader does it, the question is built. */
export const VERBS = ['dance', 'sing', 'eat_cake', 'take_photos', 'put_on_mask', 'open_present', 'play_guitar', 'drink_juice'];

/** Writing: a description of a scene. Who does what in the ballroom (SPOT.1…4 in the set). */
export const SCENE = {
  first: 'We are at a party.',
  people: [
    { who: 'lily', spot: 1, action: 'dance' },
    { who: 'max',  spot: 2, action: 'make_speech' },
    { who: 'ava',  spot: 3, action: 'take_photos' },
    { who: 'ben',  spot: 4, action: 'eat_cake' },
  ],
  last: 'Everyone is having a great time!',
};
