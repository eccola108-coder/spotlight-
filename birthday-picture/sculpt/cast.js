/* node sculpt/cast.js [names…]  →  out/<name>.bin */
import fs from 'node:fs';
import { bake, save } from '../../musical-statues/sculpt/bake.js';
import { PEOPLE, ARMS } from './people.js'; import { THINGS } from './things.js';
const ALL = { ...PEOPLE, ...ARMS, ...THINGS }, dir = new URL('../out/', import.meta.url).pathname; fs.mkdirSync(dir, { recursive: true });
const A = process.argv.slice(2); for (const n of A.length ? A : Object.keys(ALL)) { const b = bake(ALL[n]()); if (n in THINGS) for (const k of ['si', 'sw', 'inv']) delete b.arrays[k]; save(b, dir + n + '.bin'); }
