// The exercise exactly as the book prints it: the twelve verbs and the four boxes, in the book's order.
export const BOXES = [
  { id: 'ing', head: '-ing' },
  { id: 'ie', head: '-ie → y + -ing' },
  { id: 'e', head: '-e → -ing' },
  { id: 'dbl', head: 'double<br>consonant + -ing' },
];
// stem + mark + ing; hit: which letters the pupil has to touch
export const VERBS = [
  { v: 'stop', box: 'dbl', stem: 'stop', mark: 'p', hit: [3], ru: 'останавливаться', bg: ['#d3ebf1', '#a5d0dd', '#86b9c9'],
    why: 'В конце <b>одна гласная + одна согласная</b> (o + p). Согласная удваивается.' },
  { v: 'sleep', box: 'ing', stem: 'sleep', mark: '', hit: [], ru: 'спать', bg: ['#dcd9f4', '#b7b2e2', '#9c96cf'],
    why: 'Перед p стоят <b>две гласные</b> (ee). Ничего не удваиваем, просто добавляем -ing.' },
  { v: 'die', box: 'ie', stem: 'd', mark: 'y', hit: [1, 2], ru: 'погибать, увядать', bg: ['#dbeed6', '#b3d5ad', '#95bf90'],
    why: 'Глагол кончается на <b>-ie</b>. Меняем -ie на y и добавляем -ing.' },
  { v: 'run', box: 'dbl', stem: 'run', mark: 'n', hit: [2], ru: 'бежать', bg: ['#e6daf5', '#c6b4e6', '#ab97d2'],
    why: 'В конце <b>одна гласная + одна согласная</b> (u + n). Согласная удваивается.' },
  { v: 'walk', box: 'ing', stem: 'walk', mark: '', hit: [], ru: 'идти пешком', bg: ['#d2efe4', '#a3d6c3', '#84bfa9'],
    why: 'В конце <b>две согласные</b> (l + k). Ничего не удваиваем, просто добавляем -ing.' },
  { v: 'dance', box: 'e', stem: 'danc', mark: '', hit: [4], ru: 'танцевать', bg: ['#f9dbe7', '#ebb3ca', '#d697b2'],
    why: 'В конце <b>-e</b>, которую мы не произносим. Перед -ing она исчезает.' },
  { v: 'swim', box: 'dbl', stem: 'swim', mark: 'm', hit: [3], ru: 'плавать', bg: ['#dcefd0', '#b4d9a0', '#98c484'],
    why: 'В конце <b>одна гласная + одна согласная</b> (i + m). Согласная удваивается.' },
  { v: 'shop', box: 'dbl', stem: 'shop', mark: 'p', hit: [3], ru: 'ходить за покупками', bg: ['#d3ecf3', '#a3cfe0', '#84b7cb'],
    why: 'В конце <b>одна гласная + одна согласная</b> (o + p). Согласная удваивается.' },
  { v: 'write', box: 'e', stem: 'writ', mark: '', hit: [4], ru: 'писать', bg: ['#cfeee9', '#9fd6ce', '#80bfb6'],
    why: 'В конце <b>-e</b>, которую мы не произносим. Перед -ing она исчезает.' },
  { v: 'laugh', box: 'ing', stem: 'laugh', mark: '', hit: [], ru: 'смеяться', bg: ['#f0dcf3', '#d9b5e0', '#c098c9'],
    why: 'В конце <b>две согласные</b> (g + h). Ничего не удваиваем, просто добавляем -ing.' },
  { v: 'study', box: 'ing', stem: 'study', mark: '', hit: [], ru: 'учиться, заниматься', bg: ['#d6e4f7', '#a9c5ea', '#8aabd6'],
    why: 'Перед -ing буква <b>y не меняется</b>. Просто добавляем -ing.' },
  { v: 'play', box: 'ing', stem: 'play', mark: '', hit: [], ru: 'играть', bg: ['#dff0c9', '#b9dc97', '#9cc67a'],
    why: 'Перед -ing буква <b>y не меняется</b>. Просто добавляем -ing.' },
];
export const ASK = {
  box: 'Put it in the correct box.',
  dbl: 'Double the consonant.',
  e: 'Take away the e.',
  ie: 'Change ie to y.',
  ing: 'Add -ing.',
};
// filled in by the build from render/scenes.py: frames, speed, loop or replay, the frame of the still
export const CLIPS = /*CLIPS*/{};
