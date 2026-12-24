// 時間が経つほど光るバラ窓。花びら1枚が5分、中の点1つが1時間。
import { LOOK } from './looks/index.js';
const NS = 'http://www.w3.org/2000/svg', el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
let panes = [], hours = [];
export function build(svg) {
  svg.replaceChildren(el('circle', { r: 106, class: 'pane' }));
  panes = []; hours = [];
  for (let i = 0; i < 12; i++) {
    const g = el('g', { transform: `rotate(${i * 30 + 15})` }), d = LOOK.sharp ? 'M0 -60L13 -78L0 -108L-13 -78Z' : 'M0 -62L-14 -80Q-18 -99 0 -102Q18 -99 14 -80Z';
    const lit = el('path', { d, class: 'lit', opacity: 0 });
    g.append(el('path', { d, class: 'pane' }), lit); svg.append(g); panes.push(lit);
  }
  svg.append(el('circle', { r: 58, class: 'pane' }));
  for (let i = 0; i < 12; i++) { const h = el('circle', { r: 2.6, cy: -68, transform: `rotate(${i * 30})`, class: 'hour' }); svg.append(h); hours.push(h); }
}
export function light(ms) {
  const m = ms / 60000, inHour = m % 60;
  panes.forEach((p, i) => p.setAttribute('opacity', Math.max(0, Math.min(1, inHour / 5 - i)) * .85));
  hours.forEach((h, i) => h.classList.toggle('on', m >= (i + 1) * 60));
}
