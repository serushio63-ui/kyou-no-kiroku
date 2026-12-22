// 日記の材料：その日の記録を、Claudeの日記プロジェクトに貼れる文章にする。
import { S, KINDS, sessionsOf, clock, hm, label } from '../store.js';
import { eventsOn, doneOn } from '../plan.js';
import { el, button } from '../ui.js';
export function material(d) {
  const x = S.days[d] || {}, out = [`${label(d)}の記録です。これを踏まえて、日記の聞き取りを始めてください。`];
  if (x.wake || x.sleep) out.push(`- 起床 ${x.wake || '不明'}、就寝 ${x.sleep || 'まだ'}`);
  if (x.wx) out.push(`- 天気 ${x.wx.label}`);
  for (const s of sessionsOf(d)) out.push(`- ${s.start ? `${clock(s.start)}から` : ''}${KINDS[s.kind].name} ${hm(s.min)}${s.title ? `「${s.title}」` : ''}${s.memo ? ` ${s.memo}` : ''}`);
  for (const e of eventsOn(d)) out.push(`- 予定 ${e.start || '終日'} ${e.title}`);
  for (const t of doneOn(d)) out.push(`- 終わったこと ${t.title}`);
  return out.join('\n');
}
export default {
  id: 'material', name: '日記の材料', note: 'その日の記録をコピーして、Claudeの日記づくりに渡す',
  log(d) {
    const b = button('ghost', '記録を日記の材料としてコピー', async () => { try { await navigator.clipboard.writeText(material(d)); m.textContent = 'コピーしました。Claudeの日記プロジェクトに貼ってください。'; } catch { m.textContent = 'コピーできませんでした。'; } });
    const box = el('div'), m = el('p', 'msg'); m.setAttribute('role', 'status'); box.append(b, m); return box;
  },
};
