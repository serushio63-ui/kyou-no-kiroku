// 日記の文章の形。1日分は S.days[日付].note に1本の文章で入っている：「気分: 4」「タグ: 日記, 人/〇〇」「---」、その下に本文。
// ここは文章を分ける・組み立てる・前の文を控えるだけで、画面は持たない（画面は js/features/ の talk・mood・keep）。
import { S, save } from './store.js';
import { NOTE_LOG } from './config.js';

/* ---- 頭（気分・タグ）と本文 ---- */
const MOOD = /気分[^\S\n]*[:：][^\S\n]*([1-5])(?!\d)/, TAGS = /タグ[^\S\n]*[:：][^\S\n]*(.*)$/, LABEL = /(気分|タグ)[^\S\n]*[:：]/;
export const cleanTag = t => String(t).trim().replace(/^#+/, '').replace(/[,、，#]+/g, '').trim().replace(/\s+/g, '_').replace(/^\/+|\/+$/g, '');
const cut = s => [...new Set(s.split(/[,、，\s]+/).map(x => x.replace(/^#/, '').trim()).filter(Boolean))];
// labels=気分とタグの行、body=本文。「---」より上に気分もタグも無ければ、ただの区切り線とみなして全部を本文にする
export function split(raw) {
  const t = String(raw || '').replace(/\r/g, '').replace(/^\s*```[a-z]*\n?/i, '').replace(/\n?```\s*$/, '').trim(), i = t.search(/^---[^\S\n]*$/m);
  if (i < 0) return { labels: [], body: t };
  const head = t.slice(0, i).split('\n').filter(l => l.trim()), rest = t.slice(i).replace(/^---[^\S\n]*\n?/, '').trim();
  if (!head.length) return { labels: [], body: rest };
  if (!head.some(l => LABEL.test(l))) return { labels: [], body: t };
  const extra = head.filter(l => !LABEL.test(l)).join('\n');   // 気分・タグに混ざった普通の文は、捨てずに本文へ
  return { labels: head.filter(l => LABEL.test(l)), body: extra ? `${extra}\n\n${rest}`.trim() : rest };
}
export function parse(raw) {
  const { labels, body } = split(raw), m = labels.map(l => l.match(MOOD)).find(Boolean), g = labels.map(l => l.match(TAGS)).find(Boolean);
  return { mood: m ? Number(m[1]) : '', tags: g ? cut(g[1]) : [], body };
}
function join(labels, body) {
  if (!labels.length) return split(body).body === body ? body : `---\n${body}`;
  const only = parse(`${labels.join('\n')}\n---\n`); if (!body && !only.mood && only.tags.every(t => t === '日記')) return '';
  return `${labels.join('\n')}\n---\n${body}`;
}
export function setMood(note, n) {
  const { labels, body } = split(note), i = labels.findIndex(l => /気分[^\S\n]*[:：]/.test(l));
  if (i >= 0) { labels[i] = labels[i].replace(/(気分[^\S\n]*[:：])[^\S\n]*(?:[1-5](?!\d))?[^\S\n]*/, (_, a) => n ? `${a} ${n} ` : `${a} `).trim(); if (/^\S*気分[^\S\n]*[:：]$/.test(labels[i])) labels.splice(i, 1); }
  else if (n) labels.unshift(`気分: ${n}`);
  if (n && !labels.some(l => TAGS.test(l))) labels.push('タグ: 日記');
  return join(labels, body);
}
export function setTags(note, tags) {
  const { labels, body } = split(note), i = labels.findIndex(l => TAGS.test(l)), text = `タグ: ${['日記', ...tags.filter(t => t !== '日記')].join(', ')}`;
  if (i >= 0) labels[i] = labels[i].replace(TAGS, () => text); else labels.push(text);
  return join(labels, body);
}
export const setBody = (note, body) => join(split(note).labels, body.trim());

/* ---- 本文と、聞き取りの答え ---- */
export const PARTS = [['day', '日記'], ['best', 'ハイライト', true], ['learn', '気づき・学び', true], ['next', '明日の自分へ', true]];   // true=箇条書き
export const unbullet = l => l.replace(/^(?:[-*](?:\s+|$)|・\s*)/, '');
const bullet = l => /^(\s+[-*]|[-*]|\d+\.)\s/.test(l) ? l : `- ${l.trim()}`;
// 見出しごとに分ける。raw=元の文のまま、a=答えの欄に出す形、rest=知らない見出しから下（最後にそのまま付ける）
export function answers(body) {
  const raw = { day: [], best: [], learn: [], next: [], rest: [] }, a = {}; let at = 'day';
  for (const l of String(body || '').split('\n')) {
    const h = l.match(/^##(?!#)\s*(.+?)\s*$/); if (!h) { raw[at].push(l); continue; }
    const p = PARTS.find(([, name]) => name === h[1]); at = p ? p[0] : 'rest'; if (!p) raw.rest.push(l); else if (raw[at].length) raw[at].push('');
  }
  for (const k in raw) raw[k] = raw[k].join('\n').trim();
  for (const [k, , list] of PARTS) a[k] = list ? raw[k].split('\n').map(unbullet).join('\n').trim() : raw[k];
  return { raw, a, rest: raw.rest };
}
// 答えから本文を作る。base=聞き取りを始めた時の本文。答えを変えていない所は、元の文のまま残す
export function build(a, base = '') {
  const was = answers(base), out = [];
  for (const [k, name, list] of PARTS) {
    const t = String(a[k] ?? '').trim(); if (!t) continue;
    out.push(`## ${name}\n${t === was.a[k] ? was.raw[k] : list ? t.split('\n').filter(l => l.trim()).map(bullet).join('\n') : t}`);
  }
  if (was.rest) out.push(was.rest);
  return out.join('\n\n');
}

/* ---- 使ったことのあるタグ ---- */
export const groupOf = t => t.startsWith('人/') ? '人' : t.startsWith('場所/') ? '場所' : '内容';
export function usedTags() {   // よく使う順、同じ回数なら最近の順
  const m = new Map();
  for (const d of Object.keys(S.days).sort()) for (const t of parse(S.days[d]?.note).tags) if (t !== '日記') m.set(t, [(m.get(t)?.[0] || 0) + 1, d]);
  return [...m].sort(([, a], [, b]) => b[0] - a[0] || (a[1] < b[1] ? 1 : -1)).map(([t]) => t);
}

/* ---- 前の文の控え：S.noteLog = { 日付: [{ at, text }] }（新しい順） ---- */
export const kept = d => Array.isArray(S.noteLog[d]) ? S.noteLog[d].filter(x => x && typeof x.text === 'string') : [];
export function keep(d, text) {
  const t = String(text || ''), list = kept(d); if (!t.trim() || list[0]?.text.startsWith(t)) return;
  S.noteLog[d] = [{ at: Date.now(), text: t }, ...list.filter(x => !t.startsWith(x.text))].slice(0, NOTE_LOG.each);
  const days = Object.keys(S.noteLog).sort((a, b) => (kept(b)[0]?.at || 0) - (kept(a)[0]?.at || 0)); for (const x of days.slice(NOTE_LOG.days)) delete S.noteLog[x];
}
export const lost = (a, b) => { let i = 0, j = 0; const n = Math.min(a.length, b.length); while (i < n && a[i] === b[i]) i++; while (j < n - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; return a.length - i - j; };
// 打っている途中：手が止まっていた時の文から大きく減ったら、その文を控える（音声入力の途中の書き換えは数えない）
let w = {};
export function typed(d, old, now, t = Date.now()) {
  if (w.d !== d || w.now !== old || t - w.t > NOTE_LOG.pause) w = { d, from: old, done: false };
  w.now = now; w.t = t;
  if (w.done || !(lost(w.from, now) >= NOTE_LOG.lost || !now.trim() && w.from.trim().length >= 5)) return;
  keep(d, w.from); w.done = true;
}

/* ---- 聞き取りの途中：S.talk = { 日付: { step, a, base } } ---- */
export const draft = d => { const o = S.talk[d]; return o && typeof o === 'object' && o.a && typeof o.a === 'object' && typeof o.base === 'string' ? o : null; };
export const drop = d => { delete S.talk[d]; save(); };
