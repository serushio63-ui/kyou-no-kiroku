// 記録の保存と日付の計算。朝4時までは前の日として扱う。
const KEY = 'kiroku-v2', OLD = 'homeapp-draft-v1', OLDWX = 'homeapp-weather-v1';
export const KINDS = {
  study: { name: '勉強', color: '#6fdcff', bar: '#22a5c9', hint: '何を勉強する？', field: 'study_min' },
  read: { name: '読書', color: '#d59bff', bar: '#8b54e8', hint: '本のタイトル', field: 'read_min' },
  work: { name: '作業', color: '#ffcf7a', bar: '#cc8a1c', hint: '何をする？', field: 'work_min' },
};
export const TPL = 'diary/log/{Y}/{D}.md';
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dayOf = t => ymd(new Date(t - 4 * 3600e3));
export const today = () => dayOf(Date.now());
export const shift = (day, n) => { const [y, m, d] = day.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
export const clock = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const label = day => { const [y, m, d] = day.split('-').map(Number); return `${m}月${d}日（${'日月火水木金土'[new Date(y, m - 1, d).getDay()]}）`; };
export const hm = m => m >= 60 ? `${Math.floor(m / 60)}時間${pad(m % 60)}分` : `${m}分`;

const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const blank = () => ({ vault: 'secretary', tpl: TPL, since: today(), sessions: [], days: {}, running: null, last: {} });
export const valid = s => !!s && Array.isArray(s.sessions) && s.sessions.every(x => x && KINDS[x.kind] && Number.isFinite(x.min) && typeof x.day === 'string')
  && !!s.days && typeof s.days === 'object';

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
export let S = valid(kept) ? { ...blank(), ...kept } : migrate();
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } };
export const replaceAll = s => { S = { ...blank(), ...s, running: null }; return save(); };
export const day = d => S.days[d] ??= {};
export const sessionsOf = d => S.sessions.filter(s => s.day === d).sort((a, b) => (a.start || 0) - (b.start || 0));
export const total = (d, kind) => sessionsOf(d).reduce((n, s) => n + (!kind || s.kind === kind ? s.min : 0), 0);
export const hasData = d => { const x = S.days[d]; return S.sessions.some(s => s.day === d) || !!x && !!(x.wake || x.sleep || x.note?.trim()); };
export function addSession(s) { S.sessions.push({ id: crypto.randomUUID?.() || String(Date.now() + Math.random()), ...s }); save(); }
export function removeSession(id) { S.sessions = S.sessions.filter(s => s.id !== id); save(); }
