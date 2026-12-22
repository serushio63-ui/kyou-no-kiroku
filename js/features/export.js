// ふりかえりをObsidianへ：週・月のまとめを1つのノートにする。保存先は config.js の REVIEW_PATH。
import { S, KINDS, hm, total } from '../store.js';
import { REVIEW_PATH } from '../config.js';
import { uri } from '../obsidian.js';
import { stats } from '../review.js';
import { gather } from './highlights.js';
import { el, md, clock2 } from '../ui.js';
export function note(days, unit) {
  const s = stats(days), { hi } = gather(days), flat = t => String(t).replace(/\s+/g, ' ').replace(/\|/g, '／').trim(), name = unit === 'week' ? `${md(days[0])}〜${md(days.at(-1))}` : `${days[0].slice(0, 4)}年${Number(days[0].slice(5, 7))}月`;
  const out = ['---', `from: ${days[0]}`, `to: ${days.at(-1)}`, `total_min: ${s.total}`, '---', '', `# ${name}のふりかえり`, '', `- 合計：${hm(s.total)}（${s.active}日）`];
  for (const k in KINDS) if (s.kinds[k]) out.push(`- ${KINDS[k].name}：${hm(s.kinds[k])}`);
  if (s.wake != null) out.push(`- 起床の平均：${clock2(s.wake)}`);
  if (s.sleep != null) out.push(`- 睡眠の平均：${hm(Math.round(s.sleep))}`);
  if (s.mood != null) out.push(`- 気分の平均：${s.mood.toFixed(1)}`);
  if (s.titles.length) out.push('', '## 取り組んだこと', ...s.titles.map(t => `- ${flat(t.title)}：${hm(t.min)}`));
  if (hi.length) out.push('', '## 心に残ったこと', ...hi.map(([d, t]) => `- ${md(d)}：${flat(t)}`));
  if (s.active) out.push('', '## 日ごと', '| 日 | 時間 |', '|---|---|', ...days.filter(d => total(d)).map(d => `| [[${d}]] | ${hm(total(d))} |`));
  return out.join('\n') + '\n';
}
export const path = (days, unit) => REVIEW_PATH.replace('{Y}', days[0].slice(0, 4)).replace('{P}', unit === 'week' ? `${days[0]}の週` : days[0].slice(0, 7));
export default {
  id: 'export', name: 'ふりかえりをObsidianへ', note: '週・月のまとめを、1つのノートとして送る',
  review({ days, unit }) {
    if (!stats(days).total) return;
    const box = el('section'), a = el('a', 'ghost', 'このふりかえりをObsidianに送る'); a.href = uri(path(days, unit), note(days, unit));
    box.append(a, el('p', 'msg', `${path(days, unit)} に書き込みます（送るたびに置き換わります）`)); return box;
  },
};
