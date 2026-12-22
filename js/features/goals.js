// 週の目標：設定で決めた時間に対する進み具合。日曜はじまり。
import { S, KINDS, total, shift, hm, today } from '../store.js';
import { $, el } from '../ui.js';
export const weekStart = d => shift(d, -new Date(`${d}T12:00`).getDay());
export const weekMin = (d, k) => { let n = 0; for (let v = weekStart(d), i = 0; i < 7; i++) n += total(shift(v, i), k); return n; };
const list = () => Object.keys(KINDS).filter(k => S.goals[k] > 0);
export default {
  id: 'goals', name: '週の目標', note: 'ホームの札の下に、今週の進み具合が線で出る',
  home(d) {
    for (const b of $('kinds').children) {
      b.querySelector('.goal')?.remove(); const g = S.goals[b.dataset.k]; if (!(g > 0)) continue;
      const n = weekMin(d, b.dataset.k), m = el('i', 'goal'); m.style.setProperty('--g', Math.min(1, n / g)); m.classList.toggle('full', n >= g); b.append(m);
      b.setAttribute('aria-label', `${b.getAttribute('aria-label')}。今週の目標の${Math.round(n / g * 100)}%`);
    }
  },
  off() { for (const e of document.querySelectorAll('#kinds .goal')) e.remove(); },
  lines: d => list().length && list().every(k => weekMin(d, k) >= S.goals[k]) ? ['goalWeek'] : [],
  review({ days, unit }) {
    if (unit !== 'week' || !list().length) return;
    const box = el('section'), ul = el('ul', 'rows');
    ul.append(...list().map(k => {
      const n = days.reduce((p, d) => p + total(d, k), 0), g = S.goals[k], li = el('li', 'meter'), bar = el('i', 'track');
      li.style.setProperty('--c', KINDS[k].bar); bar.style.setProperty('--g', Math.min(1, n / g));
      li.append(el('span', '', KINDS[k].name), el('b', '', n >= g ? '達成' : `あと${hm(g - n)}`), el('small', '', `${Math.round(n / g * 100)}%`), bar); return li;
    }));
    box.append(el('h2', '', days.includes(today()) ? '今週の目標' : 'この週の目標'), ul); return box;
  },
};
