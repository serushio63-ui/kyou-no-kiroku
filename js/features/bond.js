// キャラクターとの仲：合計時間で呼び名が変わり、せりふが増える。段階は config.js の BONDS、呼び名は見た目ごとに変えられる。
import { S, hm } from '../store.js';
import { BONDS } from '../config.js';
import { LOOK } from '../looks/index.js';
import { LINES } from '../lines.js';
import { el } from '../ui.js';
const all = () => S.sessions.reduce((p, s) => p + s.min, 0);
export const level = min => BONDS.findLastIndex(b => min >= b.hours * 60);
export default {
  id: 'bond', name: LOOK.bond, note: '合計時間が増えると、せりふも増えていく',
  tap: () => BONDS.slice(1, level(all()) + 1).map(b => b.key),
  done(before, after) { const b = level(after); return b > level(before) ? LINES[`${BONDS[b].key}Up`]?.[0] : null; },
  review() {
    const min = all(), i = level(min), next = BONDS[i + 1], box = el('section'), li = el('li', 'meter'), ul = el('ul', 'rows'), bar = el('i', 'track');
    const from = BONDS[i].hours * 60; li.style.setProperty('--c', '#cc8a1c'); bar.style.setProperty('--g', next ? (min - from) / (next.hours * 60 - from) : 1);
    li.append(el('span', '', LOOK.bonds?.[i] || BONDS[i].name), el('b', '', next ? `次まで${hm(next.hours * 60 - min)}` : `合計${hm(min)}`), bar); ul.append(li);
    box.append(el('h2', '', LOOK.bond), ul); return box;
  },
};
