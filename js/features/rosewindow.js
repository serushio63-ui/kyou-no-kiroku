// 今月のバラ窓：1日が外側の花びら1枚。記録した時間だけ光る。月ごとに1枚の窓が残る。
import { S, KINDS, total, hm, ymd } from '../store.js';
import { WINDOW } from '../config.js';
import { LOOK } from '../looks/index.js';
import { el, svg, kanji } from '../ui.js';
const daysOf = ym => { const [y, m] = ym.split('-').map(Number), n = new Date(y, m, 0).getDate(); return [...Array(n)].map((_, i) => ymd(new Date(y, m - 1, i + 1))); };
export const monthMin = ym => daysOf(ym).reduce((p, d) => p + total(d), 0);
const petal = (r0, r1, w) => LOOK.sharp ? `M0 ${-r0}L${w} ${-(r1 - w * 2)}L0 ${-r1}L${-w} ${-(r1 - w * 2)}Z` : `M0 ${-r0}C${w * .5} ${-(r0 + 4)} ${w} ${-(r1 - w * 1.5)} ${w * .9} ${-(r1 - w * .8)}Q${w * .7} ${-r1} 0 ${-r1}Q${-w * .7} ${-r1} ${-w * .9} ${-(r1 - w * .8)}C${-w} ${-(r1 - w * 1.5)} ${-w * .5} ${-(r0 + 4)} 0 ${-r0}Z`;
export function draw(ym, today = '') {
  const days = daysOf(ym), g = svg('svg', { viewBox: '-110 -110 220 220', class: 'rw', role: 'img', 'aria-label': `${Number(ym.slice(5))}月の${LOOK.window.name}。合計${hm(monthMin(ym))}` });
  g.append(svg('circle', { r: 107, class: 'frame' }));
  const w = 100 * Math.sin(Math.PI / days.length) * .8;
  days.forEach((d, i) => {
    const n = total(d), a = { d: petal(56, 102, w), transform: `rotate(${i * 360 / days.length})` };
    g.append(svg('path', { ...a, class: d === today ? 'pane now' : 'pane' })); if (!n) return;
    const k = Object.keys(KINDS).reduce((p, c) => total(d, c) > total(d, p) ? c : p);
    g.append(svg('path', { ...a, class: 'lit', fill: KINDS[k].color, opacity: (.35 + .65 * Math.min(1, n / WINDOW.dayFull)).toFixed(2) }));
  });
  g.append(svg('circle', { r: 53, class: 'frame' }));
  const m = monthMin(ym) / WINDOW.petalMin, card = LOOK.art?.cards?.[Number(ym.slice(5)) - 1];   // 札の絵があれば中心に置く
  for (let i = 0; i < 12; i++) {
    const a = { d: card ? petal(45, 53, 3.4) : petal(20, 49, 10), transform: `rotate(${i * 30})` };
    g.append(svg('path', { ...a, class: 'pane' }), svg('path', { ...a, class: 'lit', fill: LOOK.window.inner || '#ffe2a0', opacity: Math.max(0, Math.min(1, m - i)) * .9 }));
  }
  if (card) { g.append(svg('image', { href: card, x: -21, y: -39, width: 42, height: 78, class: 'card' })); return g; }
  const t = svg('text', { 'text-anchor': 'middle', y: 6 }); t.textContent = kanji(Number(ym.slice(5)));
  g.append(svg('circle', { r: 19, class: 'frame' }), t); return g;
}
export default {
  id: 'window', name: LOOK.window.name, note: '記録した日が花びらになって、毎月1枚の窓ができる',
  review({ days, unit, today }) {
    const ym = (unit === 'week' && days.includes(today) ? today : days[0]).slice(0, 7), box = el('section');
    box.append(el('h2', '', ym === today.slice(0, 7) ? `今月の${LOOK.window.name}` : `${Number(ym.slice(5))}月の${LOOK.window.name}`), draw(ym, today), el('p', 'msg', LOOK.window.note.replace('{h}', WINDOW.petalMin / 60)));
    const past = [...new Set(S.sessions.map(s => s.day.slice(0, 7)))].filter(v => v !== ym).sort().reverse().slice(0, 12);
    if (past.length) { const g = el('div', 'gallery'); g.append(...past.map(v => { const f = el('figure'); f.append(draw(v), el('figcaption', '', `${v.slice(0, 4)}年${Number(v.slice(5))}月`)); return f; })); box.append(g); }
    return box;
  },
};
