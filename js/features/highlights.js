// 日記のまとめ：期間中の日記から「ハイライト」と、人・場所などのタグを拾う。
import { S } from '../store.js';
import { parseDiary } from '../obsidian.js';
import { unbullet } from '../diary.js';
import { el, button, md } from '../ui.js';
// 「## ハイライト」の下の箇条書きを取り出す
export const picks = note => (parseDiary(note).body.split(/^##\s*ハイライト\s*$/m)[1] || '').split(/^##\s/m)[0].split('\n').map(l => unbullet(l.trim()).trim()).filter(Boolean);
export function gather(days) {
  const hi = [], tags = new Map();
  for (const d of days) {
    const note = S.days[d]?.note; if (!note) continue;
    for (const t of picks(note)) hi.push([d, t]);
    for (const t of parseDiary(note).tags) if (t !== '日記') tags.set(t, (tags.get(t) || 0) + 1);
  }
  return { hi, tags: [...tags].sort((a, b) => b[1] - a[1]).slice(0, 12) };
}
export default {
  id: 'highlights', name: '日記のまとめ', note: '日記のハイライトと、会った人・行った場所を並べる',
  review({ days }, api) {
    const { hi, tags } = gather(days); if (!hi.length && !tags.length) return;
    const box = el('section'); box.append(el('h2', '', '心に残ったこと'));
    if (hi.length) { const ul = el('ul', 'past'); ul.append(...hi.map(([d, t]) => { const li = el('li'), b = button('', '', () => api.openDay(d)); b.append(el('small', '', md(d)), el('span', 'quote', t)); li.append(b); return li; })); box.append(ul); }
    if (tags.length) { const p = el('p', 'tags'); p.append(...tags.map(([t, n]) => { const s = el('span', '', t.replace(/^(人|場所|趣味|イベント)\//, '')); s.append(el('b', '', n)); return s; })); box.append(p); }
    return box;
  },
};
