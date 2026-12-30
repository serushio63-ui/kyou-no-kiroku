// 記録の保存と日付の計算。朝4時までは前の日として扱う。
import { BASE_KINDS, OTHER } from './config.js';
const KEY = 'kiroku-v2', OLD = 'homeapp-draft-v1', OLDWX = 'homeapp-weather-v1';
// 使っている種類。名前は設定で変えられる。start=false は、もう始めないが過去の記録には残る種類
export const KINDS = {};
export function applyNames() {
  for (const k in KINDS) delete KINDS[k];
  const used = new Set(S.sessions.map(s => s.kind));
  for (const [k, o] of Object.entries(BASE_KINDS)) {
    const name = String(S.names[k] ?? o.name).trim();
    if (name) KINDS[k] = { ...o, name, start: true }; else if (used.has(k)) KINDS[k] = { ...o, name: o.name || OTHER.name, start: false };
  }
  for (const k of used) if (!KINDS[k]) KINDS[k] = { ...OTHER, start: false };
  if (!Object.values(KINDS).some(o => o.start)) KINDS.study = { ...BASE_KINDS.study, start: true };
}
export const TPL = 'diary/log/{Y}/{D}.md';
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dayOf = t => ymd(new Date(t - 4 * 3600e3));
export const today = () => dayOf(Date.now());
export const realDay = () => ymd(new Date());   // 暦の上の今日。日付・天気・月・行事の表示だけに使い、記録には使わない
export const shift = (day, n) => { const [y, m, d] = day.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
export const clock = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const label = day => { const [y, m, d] = day.split('-').map(Number); return `${m}月${d}日（${'日月火水木金土'[new Date(y, m - 1, d).getDay()]}）`; };
export const hm = m => m >= 60 ? `${Math.floor(m / 60)}時間${pad(m % 60)}分` : `${m}分`;

const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
export const blank = () => ({ vault: 'secretary', tpl: TPL, since: today(), sessions: [], days: {}, running: null, last: {}, names: {}, goals: {}, off: [], myLines: '', backupAt: 0, mode: 'over', photoCut: false, tasks: [], events: [], drinks: [], books: [], talk: {}, noteLog: {}, music: {}, musicApp: false, fed: {}, patent: false, opener: '' });
export const valid = s => !!s && Array.isArray(s.sessions) && s.sessions.every(x => x && typeof x.kind === 'string' && Number.isFinite(x.min) && /^\d{4}-\d\d-\d\d$/.test(x.day))
  && !!s.days && typeof s.days === 'object';
// 新しく増えた項目は初期値で補い、形のおかしい項目は初期値に戻す
function fit(s) {
  const b = blank(), o = { ...b, ...s };
  for (const k of ['names', 'goals', 'last', 'talk', 'noteLog', 'music', 'fed']) if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = b[k];
  if (!Array.isArray(o.off)) o.off = []; for (const k of ['tasks', 'events']) o[k] = Array.isArray(o[k]) ? o[k].filter(x => x && typeof x.id === 'string' && typeof x.title === 'string') : [];
  o.drinks = Array.isArray(o.drinks) ? o.drinks.filter(x => x && typeof x.id === 'string' && typeof x.name === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.day)).map(x => ({ ...x, who: Array.isArray(x.who) ? x.who.map(String) : [], file: typeof x.file === 'string' ? x.file : '' })) : [];
  o.books = Array.isArray(o.books) ? o.books.filter(x => x && typeof x.id === 'string' && typeof x.title === 'string' && x.title.trim()).map(x => ({ ...x, keys: Array.isArray(x.keys) ? x.keys.filter(k => typeof k === 'string' && k) : [], ...Object.fromEntries(['author', 'end', 'quote', 'memo', 'file', 'sent'].map(k => [k, typeof x[k] === 'string' ? x[k] : ''])) })) : [];
  if (typeof o.myLines !== 'string') o.myLines = '';
  return o;
}

function migrate() {
  const s = blank(), o = read(OLD), w = read(OLDWX);
  if (!o) return s;
  if (o.vault) s.vault = o.vault;
  if (o.tpl) s.tpl = o.tpl;
  if (o.date) {
    s.days[o.date] = { wake: o.wake || '', sleep: o.sleep || '', note: o.note || '' };
    if (w?.date === o.date) s.days[o.date].wx = w;
    for (const k of ['work', 'study']) if (Number(o[k]) > 0) s.sessions.push({ id: `old-${k}`, kind: k, title: '', day: o.date, min: Math.round(Number(o[k])) });
    if (o.date < s.since) s.since = o.date;
  }
  return s;
}
const kept = read(KEY);
if (kept && !valid(kept)) try { localStorage.setItem(`${KEY}-broken`, localStorage.getItem(KEY)); } catch {}   // 読めない記録も消さずに取っておく
export let S = valid(kept) ? fit(kept) : migrate();
applyNames();
let heard = () => {};
export const onSave = f => { heard = f; };   // 保存するたびに呼ぶ（同期が使う）
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { return false; } heard(); return true; };
// 同期した中身を入れる。無い項目（端末ごとのもの）は今のまま。保存できなければ何も変えない
export function adopt(o) { const s = fit({ ...S, ...o }); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { return false; } S = s; applyNames(); return true; }
export const replaceAll = s => { S = fit({ ...s, running: null }); applyNames(); return save(); };
export const day = d => S.days[d] ??= {};
export const sessionsOf = d => S.sessions.filter(s => s.day === d).sort((a, b) => (a.start || 0) - (b.start || 0));
export const total = (d, kind) => sessionsOf(d).reduce((n, s) => n + (!kind || s.kind === kind ? s.min : 0), 0);
export const hasData = d => { const x = S.days[d]; return S.sessions.some(s => s.day === d) || S.drinks.some(x => x.day === d) || !!x && !!(x.wake || x.sleep || x.note?.trim() || x.photos?.length); };
export function addSession(s) { S.sessions.push({ id: crypto.randomUUID?.() || String(Date.now() + Math.random()), ...s }); save(); }
export function removeSession(id) { S.sessions = S.sessions.filter(s => s.id !== id); save(); }
export const updateSession = (id, x) => { const s = S.sessions.find(v => v.id === id); if (s) Object.assign(s, x); return save(); };
