// 過去の今日：1週間・1か月・半年・1年前の同じ日に記録があれば見せる。
import { S, KINDS, hasData, sessionsOf, hm, shift, ymd } from '../store.js';
import { parseDiary } from '../obsidian.js';
import { el, button, md } from '../ui.js';
// 2月30日のような無い日は、その月の末日にする
const months = (d, n) => { const [y, m, v] = d.split('-').map(Number), last = new Date(y, m - n, 0).getDate(); return ymd(new Date(y, m - 1 - n, Math.min(v, last))); };
export const spots = d => [['1週間前', shift(d, -7)], ['1か月前', months(d, 1)], ['半年前', months(d, 6)], ['1年前', months(d, 12)], ['2年前', months(d, 24)]];
export default {
  id: 'past', name: '過去の今日', note: '前の同じ日に何をしていたかを、ふりかえりに出す',
  review({ days, today }, api) {
    if (!days.includes(today)) return;
    const hit = spots(today).filter(([, d]) => hasData(d)); if (!hit.length) return;
    const box = el('section'), ul = el('ul', 'past');
    ul.append(...hit.map(([name, d]) => {
      const did = sessionsOf(d).map(s => `${s.title || KINDS[s.kind].name} ${hm(s.min)}`).join('、'), text = parseDiary(S.days[d]?.note).body.replace(/[#*>_`-]/g, '').replace(/\s+/g, ' ').trim();
      const li = el('li'), b = button('', '', () => api.openDay(d)); b.append(el('small', '', `${name}　${md(d)}`), el('span', '', did || '時間の記録なし')); if (text) b.append(el('span', 'quote', text.length > 60 ? `${text.slice(0, 60)}…` : text));
      li.append(b); return li;
    }));
    box.append(el('h2', '', '過去の今日'), ul); return box;
  },
};
