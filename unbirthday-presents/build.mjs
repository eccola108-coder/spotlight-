// node build.mjs  ->  Unbirthday_Presents.html, one file that works without the internet.
// The fonts, the touch handler and most paintings are those of ../lewis-carroll, the cover is from ../alice-looking-glass.
import {readFileSync as rd, writeFileSync, readdirSync} from 'node:fs';
const here = new URL('.', import.meta.url).pathname, uri = (f,t) => `data:${t};base64,`+rd(here+f).toString('base64'), src = f => rd(here+'src/'+f,'utf8');
const RANGE = {latin:'U+0000-00FF,U+2010-2027,U+2212', cyrillic:'U+0400-04FF,U+2116'};
const fonts = ['latin','cyrillic'].flatMap(s=>[600,800].map(w=>`@font-face{font-family:Commissioner;font-weight:${w};font-display:block;unicode-range:${RANGE[s]};src:url(${uri(`../lewis-carroll/fonts/commissioner-${s}-${w}-normal.woff2`,'font/woff2')}) format("woff2")}`)).join('\n');
// wallpaper: the same quiet lattice as in the storybook, here with the four card suits
const suit = [
  (x,y)=>`<path d="M${x} ${y+10}C${x-16} ${y-1} ${x-10} ${y-12} ${x} ${y-4}C${x+10} ${y-12} ${x+16} ${y-1} ${x} ${y+10}Z"/>`,
  (x,y)=>`<path d="M${x} ${y-11}L${x+8} ${y}L${x} ${y+11}L${x-8} ${y}Z"/>`,
  (x,y)=>`<path d="M${x} ${y-11}C${x+16} ${y+1} ${x+9} ${y+10} ${x+1} ${y+4}L${x+4} ${y+11}H${x-4}L${x-1} ${y+4}C${x-9} ${y+10} ${x-16} ${y+1} ${x} ${y-11}Z"/>`,
  (x,y)=>`<path d="M${x-1} ${y+4}C${x-10} ${y+9} ${x-14} ${y-3} ${x-5} ${y-3}C${x-9} ${y-13} ${x+9} ${y-13} ${x+5} ${y-3}C${x+14} ${y-3} ${x+10} ${y+9} ${x+1} ${y+4}L${x+4} ${y+11}H${x-4}Z"/>`];
const at = [[48,48,0],[144,48,2],[48,144,3],[144,144,1],[96,96,3],[0,96,1],[192,96,1],[96,0,0],[96,192,0],[0,0,2],[192,0,2],[0,192,2],[192,192,2]];
const wall = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><g fill="none" stroke="#fff" stroke-opacity=".10" stroke-width="1.6" stroke-linejoin="round"><path d="M0 48L48 0L96 48L48 96ZM96 48L144 0L192 48L144 96ZM0 144L48 96L96 144L48 192ZM96 144L144 96L192 144L144 192Z" stroke-opacity=".075"/>${at.map(([x,y,s])=>suit[s](x,y)).join('')}</g></svg>`;
const pack = (dir,ext,type) => Object.fromEntries(readdirSync(here+dir).filter(f=>f.endsWith(ext)).map(f=>[f.slice(0,-ext.length),uri(dir+'/'+f,type)]));
const FROM = {'../lewis-carroll/img/':['blank','cravat','unbirthday','king-queen','f-alice','f-humpty'], '../alice-looking-glass/img/':['presents'], 'img/':['paper']};
const img = Object.fromEntries(Object.entries(FROM).flatMap(([d,l])=>l.map(n=>[n,uri(d+n+'.webp','image/webp')]))), voice = pack('voice','.mp3','audio/mpeg');
const {SAY,HEAR} = new Function(src('story.js')+';return {SAY,HEAR}')(), none = [...Object.keys(SAY),...Object.keys(HEAR)].filter(k=>!voice[k]);
if(none.length) console.warn('no recording for', none.join(' '), '(d and L: tools/cut.py)');
let html = src('index.html');
for(const [k,v] of [['/*FONTS*/',fonts],['/*WALL*/none',`url("data:image/svg+xml,${encodeURIComponent(wall)}")`],['/*IMG*/{}',JSON.stringify(img)],['/*VOICE*/{}',JSON.stringify(voice)],['/*STORY*/',src('story.js')],['/*INPUT*/',src('../../lewis-carroll/src/input.js')],['/*APP*/',src('app.js')]]){ if(!html.includes(k)) throw Error('no '+k); html = html.split(k).join(v); }
const out = process.argv[2] || here+'Unbirthday_Presents.html'; writeFileSync(out, html);
console.log(out, (html.length/1048576).toFixed(2)+' MB', Object.keys(voice).length+' recordings');
