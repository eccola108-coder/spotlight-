// node build.mjs  ->  Through_the_Looking_Glass.html, one file that works without the internet.
// Recordings: put voice/1.mp3 … voice/20.mp3 (numbers as in src/story.js) and build again; the ▶ button then appears by itself.
import {readFileSync as rd, writeFileSync, readdirSync, existsSync} from 'node:fs';
const here = new URL('.', import.meta.url).pathname, uri = (f,t) => `data:${t};base64,`+rd(here+f).toString('base64'), src = f => rd(here+'src/'+f,'utf8');
const RANGE = {latin:'U+0000-00FF,U+2010-2027,U+2212', cyrillic:'U+0400-04FF,U+2116'};
const fonts = ['latin','cyrillic'].flatMap(s=>[600,800].map(w=>`@font-face{font-family:Commissioner;font-weight:${w};font-display:block;unicode-range:${RANGE[s]};src:url(${uri(`fonts/commissioner-${s}-${w}-normal.woff2`,'font/woff2')}) format("woff2")}`)).join('\n');
// wallpaper: a quiet lattice with little chess crowns
const crown = (x,y) => `<path d="M${x-11} ${y+7}L${x-13} ${y-6}L${x-6} ${y}L${x} ${y-10}L${x+6} ${y}L${x+13} ${y-6}L${x+11} ${y+7}Z"/><path d="M${x-10} ${y+11}H${x+10}"/>`;
const wall = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><g fill="none" stroke="#fff" stroke-opacity=".10" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M0 48L48 0L96 48L48 96Z" stroke-opacity=".075"/>${crown(48,48)}${[[0,0],[96,0],[0,96],[96,96]].map(c=>crown(...c)).join('')}</g></svg>`;
const img = Object.fromEntries(readdirSync(here+'img').filter(f=>f.endsWith('.webp')).map(f=>[f.slice(0,-5),uri('img/'+f,'image/webp')]));
const voice = existsSync(here+'voice') ? Object.fromEntries(readdirSync(here+'voice').filter(f=>/^\d+\.mp3$/.test(f)).map(f=>[parseInt(f),uri('voice/'+f,'audio/mpeg')])) : {};
let html = src('index.html');
for(const [k,v] of [['/*FONTS*/',fonts],['/*WALL*/none',`url("data:image/svg+xml,${encodeURIComponent(wall)}")`],['/*IMG*/{}',JSON.stringify(img)],['/*VOICE*/{}',JSON.stringify(voice)],['/*STORY*/',src('story.js')],['/*INPUT*/',src('input.js')],['/*APP*/',src('app.js')]]){ if(!html.includes(k)) throw Error('no '+k); html = html.split(k).join(v); }
const out = process.argv[2] || here+'Through_the_Looking_Glass.html'; writeFileSync(out, html);
console.log(out, (html.length/1048576).toFixed(2)+' MB', Object.keys(voice).length+' recordings');
