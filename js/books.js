// 本：読書の記録を題名ごとにまとめ、感想などを足して1冊1ノートにする。画面は js/features/book.js、保存先は config.js の BOOK。
// S.books = [{ id, title, keys[] 同じ本とみなす題名, author, status('読書中'/'読了'/'中断'), end, score, quote, memo, has 自分のノートが先にある, file, sent }]
// 感想などを入れていない本は S.books に無く、記録（kind が read）だけがある
import { S, save, hm } from './store.js';
import { BOOK } from './config.js';
import { added, uri } from './obsidian.js';
import { key, safe } from './drinks.js';
const flat = s => String(s ?? '').replace(/\s+/g, ' ').trim(), text = s => String(s ?? '').replace(/\r/g, '').trim(), q = s => '"' + flat(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
const isDay = v => /^\d{4}-\d\d-\d\d$/.test(v);
const entry = k => S.books.find(b => key(b.title) === k || b.keys.includes(k));
// 本の一覧。新しく読んだ順
export function shelf() {
  const m = new Map(); for (const b of S.books) m.set(b, []);
  for (const s of S.sessions) { const k = s.kind === 'read' && key(s.title); if (!k) continue; const b = entry(k) || k; m.has(b) ? m.get(b).push(s) : m.set(b, [s]); }
  return [...m].map(([b, l]) => {
    l = [...l].sort((x, y) => x.day.localeCompare(y.day) || (x.start || 0) - (y.start || 0)); const own = typeof b === 'object' ? b : null, days = [...new Set(l.map(s => s.day))];
    return { id: own?.id || '', title: own?.title || flat(l.at(-1).title), keys: own ? [key(own.title), ...own.keys] : [b], author: '', status: '読書中', end: '', score: 0, quote: '', memo: '', has: false, file: '', sent: '', ...own, list: l, min: l.reduce((n, s) => n + s.min, 0), days, first: days[0] || '', last: days.at(-1) || own?.end || '', notes: l.filter(s => flat(s.memo)).map(s => [s.day, flat(s.memo)]) };
  }).map(b => ({ ...b, keys: [...new Set(b.keys)] })).sort((a, b) => b.last.localeCompare(a.last));
}
export const find = title => shelf().find(b => b.keys.includes(key(title)));
// 保存する。was=直す前の本（無ければ新しい本）、join=同じ本としてまとめる相手の題名
export function put(was, o, join) {
  const title = flat(o.title).slice(0, 80), other = join && find(join), old = was?.id && S.books.find(b => b.id === was.id), two = other?.id && other.id !== was?.id ? other : null, pick = k => text(o[k]) || text(two?.[k]);
  const b = { id: old?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, title, keys: [...new Set([...(was?.keys || []), ...(other?.keys || []), key(title)])], author: flat(pick('author')).slice(0, 80), status: BOOK.status.includes(o.status) ? o.status : '読書中', end: o.status !== '読書中' && isDay(o.end) ? o.end : '', score: Math.min(5, Math.max(0, Math.round(Number(o.score)) || 0)) || two?.score || 0, quote: pick('quote').slice(0, 2000), memo: pick('memo').slice(0, 8000), has: !!o.has, file: old?.file || two?.file || '', sent: old?.sent || two?.sent || '' };
  S.books = [...S.books.filter(x => x.id !== b.id && x.id !== two?.id), b]; return save() ? shelf().find(x => x.id === b.id) : null;
}
export function note(b) {
  const fm = ['---', `title: ${q(b.title)}`, b.author && `author: ${q(b.author)}`, b.first && `started: ${b.first}`, b.status === '読了' && b.end && `read: ${b.end}`, `status: ${b.status}`, b.score && `rating: ${b.score}`, `minutes: ${b.min}`, `days: ${b.days.length}`, 'tags:', '  - "読書"', '---', '', `# ${b.title}`, ''].filter(v => typeof v === 'string');
  const out = [b.author && `- 著者：${b.author}`, `- 状態：${b.status}${b.end ? `（[[${b.end}]]）` : ''}`, b.score && `- 好み：${b.score}/5`, b.min && `- 読んだ時間：${hm(b.min)}（${b.days.length}日）`, b.first && `- 読み始め：[[${b.first}]]`].filter(Boolean);
  if (b.quote) out.push('', '## 残った一文', ...b.quote.split('\n').map(l => `> ${l}`));
  if (b.memo) out.push('', '## 感想', b.memo);
  if (b.notes.length) out.push('', '## 読みながらのひとこと', ...b.notes.map(([d, t]) => `- [[${d}]] ${t}`));
  return [...fm, ...out].join('\n') + '\n';
}
export const path = b => b.file || BOOK.path.replace('{N}', safe(b.title));
// 送るリンク。初めては新しいノートを作り（同じ名前があれば、Obsidianが番号を付けて別のノートにする）、次からは増えた分だけを末尾に足す
export function send(b, day) {
  const now = note(b), head = `\n## 記録アプリから ${day}\n`;
  if (!b.sent && !b.has) return { url: uri(path(b), now, 'new'), first: true };
  const more = (b.sent ? added(b.sent, now) : now.replace(/^---\n[\s\S]*?\n---\n+# .*\n+/, '')).trim().replace(/^## /gm, '### ');
  return { url: more ? uri(path(b), `${head}${more}\n`, 'append') : '', first: false };
}
export function sent(b) { const o = S.books.find(x => x.id === b.id); if (!o) return; o.file = path(b); o.sent = note(b); save(); }
export function stats(days) {
  const all = shelf(), l = all.map(b => ({ ...b, min: b.list.filter(s => days.includes(s.day)).reduce((n, s) => n + s.min, 0) })).filter(b => b.min).sort((a, b) => b.min - a.min);
  return { all, read: l, min: l.reduce((n, b) => n + b.min, 0), done: all.filter(b => b.status === '読了' && days.includes(b.end)) };
}
