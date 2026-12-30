// 2台の記録を1つにまとめる計算（画面も通信も持たない）。前に合わせた時の控え base と見比べて、どちらが変わったかを決める。
// base が無い時（初めてつなぐ、控えが消えた）は、どちらも消さずに足し合わせる。
import { NOTE_LOG } from './config.js';
import { blank } from './store.js';
// 端末ごとに別でよいもの：計っている途中のタイマー、前回の入力、聞き取りの途中、書き出した日、アプリの開き方
export const OWN = ['running', 'last', 'talk', 'backupAt', 'musicApp', 'photoCut', 'opener'];
const LISTS = ['sessions', 'tasks', 'events', 'drinks', 'books'], MAPS = ['names', 'goals', 'music', 'fed'];
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v), arr = v => Array.isArray(v) ? v : [];
export function same(a, b) {
  if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(x => Object.hasOwn(b, x) && same(a[x], b[x]));
}
export const share = s => { const o = JSON.parse(JSON.stringify(s)); for (const k of OWN) delete o[k]; return o; };
const none = v => v == null || v === '' || typeof v === 'object' && !Object.keys(v).length;
// 1つの値。片方だけが変わっていればそちら、両方なら clash で決める（undefined=無い・消した。消すより直したほうを残す）
function one(b, l, r, clash) {
  if (same(l, r)) return l; if (same(l, b)) return r; if (same(r, b)) return l;
  return l === undefined ? r : r === undefined ? l : clash(l, r, b);
}
function map(b, l, r, clash) {
  b = obj(b) ? b : {}; l = obj(l) ? l : {}; r = obj(r) ? r : {}; const o = {}, at = (x, k) => Object.hasOwn(x, k) ? x[k] : undefined;
  for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) { const v = one(at(b, k), at(l, k), at(r, k), (x, y, z) => clash(x, y, z, k)); if (v !== undefined) o[k] = v; }
  return o;
}
// id の付いた並び。id の無い古いものは、中身と何個目かで見分ける
function list(b, l, r, key, clash) {
  const by = a => { const m = new Map(), n = {}; for (const x of arr(a)) { let k = x?.[key]; if (k == null || m.has(k)) { const t = JSON.stringify(x); n[t] = (n[t] || 0) + 1; k = `${t}#${n[t]}`; } m.set(k, x); } return m; };
  const B = by(b), L = by(l), R = by(r), out = [];
  for (const k of new Set([...R.keys(), ...L.keys()])) { const v = one(B.get(k), L.get(k), R.get(k), clash); if (v !== undefined) out.push(v); }
  return out;
}
export function merge(base, l, r, now = Date.now()) {
  const b = base || {}, def = blank(), lost = [];
  const val = (x, y) => base ? x : none(y) ? x : y;   // 両方で変えた時は、いま合わせている端末。初めての時は、先にあったほう
  const top = (x, y, _, k) => base || same(y, def[k]) ? x : y;   // 初めての時、設定が初期値のままのほうは負ける
  const fields = (x, y, z) => map(z, x, y, val);
  const day = (x, y, z, d) => map(z, x, y, (p, q, w, k) => {
    if (k === 'wx') return (q?.at || 0) > (p?.at || 0) ? q : p;
    if (k === 'photos') return list(w, p, q, 'name', fields);
    if (k === 'note' && typeof p === 'string' && typeof q === 'string') { if (p.includes(q)) return p; if (q.includes(p)) return q; const win = val(p, q); lost.push([d, win === p ? q : p]); return win; }
    return val(p, q);
  });
  const o = map(b, l, r, (x, y, z, k) => {
    if (k === 'since') return x < y ? x : y;
    if (LISTS.includes(k)) return list(z, x, y, 'id', fields);
    if (MAPS.includes(k)) return map(z, x, y, val);
    if (k === 'days') return map(z, x, y, day);
    if (k === 'noteLog') return map(z, x, y, logs);
    return top(x, y, z, k);
  });
  // 負けたほうの日記は捨てずに「前の文」へ
  for (const [d, text] of lost) if (text.trim()) o.noteLog = { ...o.noteLog, [d]: logs([{ at: now, text }], arr(o.noteLog?.[d]).filter(x => x?.text !== text)) };
  return o;
}
const logs = (x, y) => [...new Map([...arr(y), ...arr(x)].filter(v => typeof v?.text === 'string').map(v => [v.text, v])).values()].sort((p, q) => q.at - p.at).slice(0, NOTE_LOG.each);
// 端末の記録が急にごっそり減っている時は、消したのではなく壊れた・消えたとみなす
export const wiped = (base, l) => { const id = new Set(l.sessions.map(s => s.id)), gone = base.sessions.filter(s => !id.has(s.id)).length; return gone > Math.max(5, base.sessions.length / 2) || Object.keys(base.days).length > 5 && Object.keys(l.days).length < Object.keys(base.days).length / 2; };
