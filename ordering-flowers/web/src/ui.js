// Page skeleton: canvas, bottom bar, loading view. No behaviour beyond showing things.
import css from './ui.css';

const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  portrait: svg('<rect x="5.5" y="3.5" width="13" height="17" rx="2"/><circle cx="12" cy="10" r="2.6"/><path d="M12 12.6v4.6"/>'),
  macro: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3 20.5 20.5M10.5 8v5M8 10.5h5"/>'),
  bud: svg('<path d="M12 4c2.7 2.3 3.6 4.6 3.6 6.6A3.6 3.6 0 0 1 12 14.4a3.6 3.6 0 0 1-3.6-3.8C8.400 8.600 9.300 6.300 12 4ZM12 14.400V21M12 19c1.700 0 3-.8 3.700-2.300"/>'),
  open: svg('<circle cx="12" cy="10" r="1.900"/><path d="M12 8.100c-1.700-1.400-1.700-3.600 0-4.900 1.700 1.300 1.700 3.500 0 4.900ZM13.800 9.400c.7-2.100 2.800-2.800 4.800-1.600-.8 2-2.800 2.700-4.800 1.600ZM13.100 11.600c2.200 0 3.500 1.800 2.900 4-2.100-.1-3.400-1.900-2.900-4ZM10.900 11.600c.5 2.100-.8 3.900-2.900 4-.6-2.200.7-4 2.900-4ZM10.200 9.400c-2 1.100-4 .4-4.800-1.600 2-1.200 4.100-.5 4.800 1.600ZM12 14v7"/>'),
};

export function createUI(root, title) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  root.innerHTML = `<canvas id="view"></canvas><nav class="bar"></nav><div class="veil"><h1></h1><div class="line"><i></i></div><p role="status"></p></div>`;
  const q = s => root.querySelector(s), veil = q('.veil'), line = q('.line i'); q('h1').textContent = title;
  return {
    canvas: q('#view'),
    /** round 52 px toggle: shows icon a, or b when on. Returns {el, set(on)} */
    toggle(a, b, labelOff, labelOn) {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'round'; el.innerHTML = a + b; q('.bar').append(el);
      const set = on => { el.classList.toggle('on', on); el.setAttribute('aria-label', on ? labelOn : labelOff); }; set(false);
      return { el, set };
    },
    progress(f) { line.style.transform = `scaleX(${f})`; },
    veil(on, message = '') { veil.classList.toggle('gone', !on); q('.veil p').textContent = message; },
  };
}
