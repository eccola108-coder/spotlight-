/* Everything the lesson says. The exercises, their order and their wording come from the teacher's slides. */
export const WORDS = [   // in the order of photos 1–12
  { id: 'scarf', en: 'scarf', ipa: 'skɑːf', ru: 'шарф', s: 'Snowy is wearing a red *scarf*.', t: 'На Снежке красный шарф.', c: 'berry' },
  { id: 'snowy', en: 'snowy', ipa: 'ˈsnəʊi', ru: 'снежный', s: 'It is a *snowy* Saturday.', t: 'Сегодня снежная суббота.', c: 'blue' },
  { id: 'fireplace', en: 'fireplace', ipa: 'ˈfaɪəpleɪs', ru: 'камин', s: 'The *fireplace* is warm and bright.', t: 'Камин тёплый и яркий.', c: 'clay', amb: 'n3', at: 2.1 },
  { id: 'snowflake', en: 'snowflake', ipa: 'ˈsnəʊfleɪk', ru: 'снежинка', s: 'Look! A *snowflake* is falling.', t: 'Смотри! Падает снежинка.', c: 'plum' },
  { id: 'blizzard', en: 'blizzard', ipa: 'ˈblɪzəd', ru: 'метель', s: 'There is a *blizzard* outside.', t: 'На улице метель.', c: 'blue', amb: 'n2', at: 2 },
  { id: 'cosy', en: 'cosy', ipa: 'ˈkəʊzi', ru: 'уютный', s: 'The cat is *cosy* in the armchair.', t: 'Коту уютно в кресле.', c: 'clay' },
  { id: 'sleigh', en: 'sleigh', ipa: 'sleɪ', ru: 'сани', s: 'A horse is pulling the *sleigh*.', t: 'Лошадь везёт сани.', c: 'berry', amb: 'n4', at: 2 },
  { id: 'frosty', en: 'frosty', ipa: 'ˈfrɒsti', ru: 'морозный', s: 'It is a cold, *frosty* morning.', t: 'Холодное морозное утро.', c: 'plum' },
  { id: 'mittens', en: 'mittens', ipa: 'ˈmɪtnz', ru: 'варежки', s: 'Snowy has got warm *mittens*.', t: 'У Снежка тёплые варежки.', c: 'rose' },
  { id: 'blanket', en: 'blanket', ipa: 'ˈblæŋkɪt', ru: 'одеяло, плед', s: 'The teddy is under a blue *blanket*.', t: 'Мишка под синим одеялом.', c: 'blue' },
  { id: 'icicles', en: 'icicles', ipa: 'ˈaɪsɪklz', ru: 'сосульки', s: '*Icicles* hang from the roof.', t: 'С крыши свисают сосульки.', c: 'pine' },
  { id: 'gingerbread', en: 'gingerbread', ipa: 'ˈdʒɪndʒəbred', ru: 'имбирный пряник', s: 'We make *gingerbread* at Christmas.', t: 'На Рождество мы печём имбирные пряники.', c: 'clay' }
];
export const W = Object.fromEntries(WORDS.map(w => [w.id, w]));
/* the word box of Ex. 1a */
export const BOX = ['blanket', 'sleigh', 'frosty', 'scarf', 'mittens', 'snowflake', 'cosy', 'gingerbread', 'snowy', 'icicles', 'blizzard', 'fireplace'];
/* Warm-up: photos A–D and the number of the sound; world = what the globe shows, from = when its sound begins */
export const HEAR = [{ l: 'A', t: 'a blizzard', n: 2, world: 'blizzard', from: .3 }, { l: 'B', t: 'sleigh bells', n: 4, world: 'sleigh', from: .3 }, { l: 'C', t: 'boots in the snow', n: 1, world: 'boots', from: 1.25 }, { l: 'D', t: 'a fire', n: 3, world: 'fireplace', from: .9 }];
export const MEAN = [['snowy', 'D'], ['frosty', 'G'], ['cosy', 'B'], ['blizzard', 'H'], ['sleigh', 'A'], ['snowflake', 'F'], ['fireplace', 'C'], ['scarf', 'E']];
export const DEFS = [['A', 'a vehicle that horses can pull over snow'], ['B', 'warm and comfortable'], ['C', 'a place in a room where you light a fire'], ['D', 'covered in snow'], ['E', 'something warm you wear round your neck'], ['F', 'a single small piece of falling snow'], ['G', 'very cold, with a thin layer of ice'], ['H', 'a snowstorm with very strong winds']];
export const MORNING = { words: ['holiday', 'cold', 'snows', 'winter'], rows: [['It often ___ here in December.', 'snows', 's1'], ['We wear warm coats in ___.', 'winter', 's2'], ['New Year’s Day is a ___ in my country.', 'holiday', 's3'], ['It’s too ___ to go outside today.', 'cold', 's4']] };
export const ROWS = [{ l: 'A', w: ['snowflake', 'mittens', 'snowy', 'fireplace'], out: 'mittens' }, { l: 'B', w: ['icicles', 'blizzard', 'sleigh', 'cosy'], out: 'icicles' }, { l: 'C', w: ['frosty', 'scarf', 'gingerbread', 'blanket'], out: 'blanket' }];
export const ODD = [
  { w: ['scarf', 'mittens', 'sleigh', 'hat'], a: 'sleigh', why: 'A sleigh isn’t something you wear.', world: 'odd1', say: 'warm clothes' },
  { w: ['skiing', 'skating', 'reading', 'snowboarding'], a: 'reading', why: 'Reading isn’t a winter sport.', world: 'odd2', say: 'winter sports' },
  { w: ['gingerbread', 'snow', 'ice', 'frost'], a: 'gingerbread', why: 'Gingerbread is food. The others are forms of water.', world: 'odd3', say: 'forms of water' },
  { w: ['blanket', 'hot chocolate', 'tea', 'coffee'], a: 'blanket', why: 'A blanket isn’t a drink.', world: 'odd4', say: 'hot drinks' }
];
