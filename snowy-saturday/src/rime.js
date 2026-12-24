/* The ice on the glass from the first deck, and one more kind: only round the edge, the middle stays clear. */
import { Frost } from '../../new-year/src/frost.js';
export class Rime extends Frost {
  rim() { this.grow(); const g = this.g, q = g.createRadialGradient(450, 430, 215, 450, 430, 440); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(.35, 'rgba(0,0,0,.9)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = q; g.fillRect(0, 0, 900, 900); }
}
