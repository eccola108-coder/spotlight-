// icons.js — thin line icons (24-grid, 1.75 px stroke) and engraved emblems for the events (120-grid). All drawn by hand as SVG paths.
import {svg} from './dom.js';

const ICONS={
  back:'<path d="M19 12H5.5M11 5.8 4.8 12l6.2 6.2"/>',
  next:'<path d="M5 12h13.5M13 5.8l6.2 6.2-6.2 6.2"/>',
  again:'<path d="M19.2 13.2a7.4 7.4 0 1 1-1.9-6.3l2 2"/><path d="M19.6 4.6v4.6H15"/>',
  pen:'<path d="M4.4 19.6l1-4.3L16 4.7a1.9 1.9 0 0 1 2.7 0l.6.6a1.9 1.9 0 0 1 0 2.7L8.7 18.6z"/><path d="M14.2 6.6l3.2 3.2"/>',
  erase:'<path d="M9.2 19.5 4.6 15a1.8 1.8 0 0 1 0-2.6l7.6-7.6a1.8 1.8 0 0 1 2.6 0l4.6 4.6a1.8 1.8 0 0 1 0 2.6l-7.5 7.5z"/><path d="M8.6 8.4l7.2 7.2M9 19.5h10.5"/>',
  tick:'<path pathLength="1" d="M5 12.8l4.6 4.7L19.2 7"/>',
  cross:'<path pathLength="1" d="M6.8 6.8l10.4 10.4"/><path pathLength="1" d="M17.2 6.8 6.8 17.2"/>',
  plus:'<path d="M12 5.5v13M5.5 12h13"/>',minus:'<path d="M5.5 12h13"/>',
  eye:'<path d="M2.8 12.2c2.4-4 5.500-6 9.200-6s6.800 2 9.200 6c-2.400 4-5.500 6-9.200 6s-6.800-2-9.200-6z"/><circle cx="12" cy="12.200" r="2.900"/>',
  star:'<path d="M12 4.200l2.300 4.900 5.300.7-3.900 3.700 1 5.300-4.700-2.600-4.700 2.600 1-5.300-3.900-3.700 5.300-.7z"/>',
};
export function icon(name,cls=''){
  return svg('svg.ico'+(cls?'.'+cls:''),{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.75,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',html:ICONS[name]||''});
}

const P=(d,x='')=>`<path pathLength="1" d="${d}" ${x}/>`,C=(x,y,r,o='')=>`<circle pathLength="1" cx="${x}" cy="${y}" r="${r}" ${o}/>`;
const leaf=(x,y,a,l=11,w=4)=>`<g transform="translate(${x} ${y}) rotate(${a})">${P(`M0 0C${w} ${-l*.3} ${w} ${-l*.75} 0 ${-l}C${-w} ${-l*.75} ${-w} ${-l*.3} 0 0Z`)}</g>`;

const EMBLEMS={
  // two-tier cake with piping swags and three candles
  birthday:
    P('M22 98h76M27 98V72q0-5 5-5h56q5 0 5 5v26')+P('M38 67V53q0-5 5-5h34q5 0 5 5v14')+
    P('M27 77q5.500 7.500 11 0t11 0 11 0 11 0 11 0 11 0')+P('M38 56q5.500 6.500 11 0t11 0 11 0 11 0')+
    P('M48 48V34M60 48V31M72 48V34')+P('M48 30.500c-2.800-2.700-1.700-5.300 0-8 1.700 2.700 2.800 5.300 0 8zM60 27.500c-2.800-2.700-1.700-5.300 0-8 1.700 2.700 2.800 5.300 0 8zM72 30.500c-2.800-2.700-1.700-5.300 0-8 1.700 2.700 2.800 5.300 0 8z')+
    P('M34 90h.01M47 90h.01M60 90h.01M73 90h.01M86 90h.01','class="dots"'),
  // two rings under a small olive branch
  wedding:
    C(49,71,20)+C(49,71,16.500)+P('M66.500 61.300A20 20 0 1 1 62.300 86')+P('M65.200 65.600A16.500 16.500 0 1 1 64.300 82.600')+
    P('M49 51l-5.500-6 3-4h5l3 4zM43.500 45h11')+
    P('M30 34C44 22 76 22 90 34')+leaf(38,28.700,-62)+leaf(38.500,29,-150,10)+leaf(50,25.300,-50)+leaf(50,25.500,-165,10)+leaf(70,25.300,50)+leaf(70,25.500,165,10)+leaf(82,28.700,62)+leaf(81.500,29,150,10)+C(60,24.500,2.400),
  // microphone with a ribbon of music
  concert:
    P('M48 26a12 12 0 0 1 24 0v22a12 12 0 0 1-24 0z')+P('M48 33h24M48 41h24M56 14.700v45.500M64 14.700v45.500')+P('M40 44v5a20 20 0 0 0 40 0v-5')+P('M60 69v22M46 98c0-4.500 6-7 14-7s14 2.500 14 7z')+
    P('M20 66V44l12-4v21')+C(16,66.500,4)+C(28,61.500,4)+P('M92 76V52c4 1.500 8 5 7 12')+C(88,76.500,4),
  // masked-ball mask with a plume and ribbons
  costume:
    P('M14 52c12-8 28-9 46 1 18-10 34-9 46-1 1 20-8 33-23 33-10 0-15-6-23-14-8 8-13 14-23 14-15 0-24-13-23-33z')+
    P('M29 62c6-7 17-6 22 2-5 7-17 7-22-2zM91 62c-6-7-17-6-22 2 5 7 17 7 22-2z')+
    P('M60 53c-3-14 4-28 20-36-3 6-3 9-1 13-6 1-8 4-8 9-5 1-9 6-11 14z')+P('M60 53c-9-5-19-10-20-24 9 2 17 9 20 24z')+
    P('M13 56c-5 8-4 16-9 24M107 56c5 8 4 16 9 24')+P('M22 58h.01M26 73h.01M98 58h.01M94 73h.01M60 60h.01','class="dots"'),
  // fir tree with a star, garland and candles
  newyear:
    P('M60 12l2.600 5.700 6.200.7-4.600 4.200 1.300 6.100L60 25.600l-5.500 3.100 1.300-6.100-4.600-4.200 6.200-.7z')+
    P('M54 31c-3 8-8 13-14 17 3 1 6 1 9 .3-4 7-10 13-17 17 4 1.300 8 1.300 11 .500-5 8-11 13-19 17 24 7 48 7 72 0-8-4-14-9-19-17 3 .8 7 .8 11-.500-7-4-13-10-17-17 3 .7 6 .7 9-.300-6-4-11-9-14-17')+
    P('M46 53c9 5 19 4 27-2M37 70c15 7 33 5 45-3')+P('M54 87v12h12V87M46 99h28')+C(52,62,2.600)+C(68,60,2.600)+C(46,78,2.600)+C(62,77,2.600)+C(77,77,2.600),
  // three balloons on ribbons
  party:
    P('M60 58c-11-7-16-15-16-25a16 17 0 0 1 32 0c0 10-5 18-16 25zM57.500 62.500 60 58l2.500 4.500z')+P('M35 66c-9-5-14-12-14.500-20A14 14.500 0 0 1 43 34M33 70l2-4 3.500 3z')+P('M85 66c9-5 14-12 14.500-20A14 14.500 0 0 0 77 34M87 70l-2-4-3.500 3z')+
    P('M60 62.500c2 10-3 14 0 24M35.500 69.500C40 78 52 78 58 88M84.500 69.500C80 78 68 78 62 88')+P('M50 98c2-6 5-10 10-11 5 1 8 5 10 11M60 87c-8-7-15-4-14 0s8 3 14 0zM60 87c8-7 15-4 14 0s-8 3-14 0z'),
  // sealed envelope (secret card)
  secret:P('M20 40h80v52H20zM20 42l40 30 40-30M20 90l28-26M100 90 72 64'),
};
/** engraved emblem; every path has pathLength=1 so it can be drawn on */
export function emblem(name,cls=''){
  return svg('svg.emblem'+(cls?'.'+cls:''),{viewBox:'0 0 120 110',fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',html:EMBLEMS[name]||EMBLEMS.party});
}
export const hasEmblem=n=>n in EMBLEMS;
