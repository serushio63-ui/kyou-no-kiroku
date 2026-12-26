// 1日分のMarkdownと、Obsidian（Advanced URI）へ送るリンクを作る。
import { S, KINDS, TPL, sessionsOf, total, hm, clock } from './store.js';
import { lines as drinkLines } from './drinks.js';
import { parse as parseDiary } from './diary.js';
const q = s => '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
const flat = s => String(s || '').replace(/\s+/g, ' ').trim();

export { parse as parseDiary } from './diary.js';

// 日記の写真。名前はノートに書くので、アプリが付けた形のものだけを通す
export const photosOf = d => (Array.isArray(S.days[d]?.photos) ? S.days[d].photos : []).filter(p => /^kiroku-\d{8}-\d{6}-\d+\.jpg$/.test(p?.name));
export function markdown(d) {
  const x = S.days[d] || {}, dy = parseDiary(x.note), list = sessionsOf(d), wx = x.wx;
  const fm = ['---', `date: ${d}`], body = [];
  if (x.wake) fm.push(`wake: ${q(x.wake)}`);
  if (x.sleep) fm.push(`sleep: ${q(x.sleep)}`);
  if (dy.mood !== '') fm.push(`mood: ${dy.mood}`);
  if (dy.tags.length) fm.push('tags:', ...dy.tags.map(t => `  - ${q(t)}`));
  for (const k in KINDS) if (list.some(s => s.kind === k)) fm.push(`${KINDS[k].field}: ${total(d, k)}`);
  if (wx) {
    fm.push(`weather: ${q(wx.label)}`);
    if (wx.max != null) fm.push(`temp_max: ${wx.max}`);
    if (wx.min != null) fm.push(`temp_min: ${wx.min}`);
    body.push(`- 天気：${wx.label}（最高 ${wx.max ?? '—'}℃／最低 ${wx.min ?? '—'}℃）`);
  }
  fm.push('---', '');
  body.push(`- 起床：${x.wake || '—'}`, `- 就寝：${x.sleep || '—'}`);
  for (const k in KINDS) body.push(`- ${KINDS[k].name}：${list.some(s => s.kind === k) ? hm(total(d, k)) : '—'}`);
  if (list.length) body.push('', '## タイムログ', ...list.map(s =>
    `- ${s.start ? `${clock(s.start)}〜 ` : ''}${KINDS[s.kind].name} ${hm(s.min)}${flat(s.title) ? `：${flat(s.title)}` : ''}${flat(s.memo) ? `（${flat(s.memo)}）` : ''}`));
  const done = S.tasks.filter(t => t.done === d); if (done.length) body.push('', '## 終わったこと', ...done.map(t => `- [x] ${flat(t.title)}`));
  const drunk = drinkLines(d); if (drunk.length) body.push('', '## お酒', ...drunk);
  if (dy.body) body.push('', dy.body);
  const pics = photosOf(d).filter(p => p.saved); if (pics.length) body.push('', '## 写真', ...pics.map(p => `![[${p.name}]]`));
  return fm.concat(body).join('\n') + '\n';
}

// 追記用：前に送った中身に無い行だけを取り出す。見出しは、下に新しい行がある時だけ付ける
export function added(old, now) {
  const read = t => { const m = t.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/), h = m ? m[1] : '', mood = h.match(/^mood: (.+)$/m), tags = [...h.matchAll(/^  - "(.*)"$/gm)].map(x => x[1]); return [...(mood ? [`- 気分：${mood[1]}`] : []), ...(tags.length ? [`- タグ：${tags.join('、')}`] : []), ...(m ? m[2] : t).split('\n')]; };
  const had = new Map(), key = l => l.replace(/^\s*　\s*/, ''); for (const l of read(old)) had.set(key(l), (had.get(key(l)) || 0) + 1);   // 段落の頭の字下げの違いは、新しい行とみなさない
  const out = []; let head = '', gap = false;
  for (const l of read(now)) {
    if (!l.trim()) { gap = true; continue; }
    const n = had.get(key(l)) || 0; if (n) had.set(key(l), n - 1);
    if (/^#{1,6}\s/.test(l)) { head = n ? `#${l}`.replace(/^#{7}/, '######') : l; if (!n) { out.push('', l); head = ''; } gap = false; continue; }
    if (n) { gap = false; continue; }
    if (head) { out.push('', head); head = ''; } else if (gap && out.length) out.push('');
    gap = false; out.push(l);
  }
  return out.join('\n').trim();
}
export const uri = (path, text, mode = 'overwrite') => 'obsidian://advanced-uri?vault=' + encodeURIComponent(S.vault.trim() || 'secretary')
  + '&filepath=' + encodeURIComponent(path) + `&mode=${mode}&data=` + encodeURIComponent(text);
export function target(d) {
  let path = (S.tpl.trim() || TPL).replace(/\{Y\}/g, d.slice(0, 4)).replace(/\{D\}/g, d).replace(/^\/+/, '');
  if (!/\.md$/i.test(path)) path += '.md';
  const text = markdown(d);
  // text=その日の全文、data=今回書き込む分、fresh=まだ送っていない内容があるか
  const old = S.days[d]?.sent, append = S.mode === 'append';
  if (!append) return { path, text, data: text, append, fresh: old !== text, url: uri(path, text) };
  const more = old ? added(old, text) : '', data = more ? `\n## 追記 ${clock(Date.now())}\n${more}\n` : text;
  return { path, text, data, append, fresh: !old || !!more, url: uri(path, data, 'append') };
}
