// ふりかえり：週・月ごとの集計と画面。
import * as st from './store.js';
import { KINDS, hm, label, shift, today } from './store.js';
import { parseDiary } from './obsidian.js';
import { pick } from './lines.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const at = d => new Date(`${d}T12:00`);
const md = d => { const [, m, n] = d.split('-').map(Number); return `${m}月${n}日`; };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hhmm = n => `${Math.floor(n / 60)}:${String(Math.round(n) % 60).padStart(2, '0')}`;
const avg = a => a.length ? a.reduce((p, c) => p + c, 0) / a.length : null;

// 連続した日数を「第四夜」と数える
export function kanji(n) {
  const D = '〇一二三四五六七八九', U = ['', '十', '百', '千']; let s = '';
  [...String(n)].reverse().forEach((c, i) => { if (c !== '0') s = (c === '1' && i ? '' : D[c]) + U[i] + s; });
  return s;
}
export const nights = n => n > 0 ? `第${kanji(n)}夜` : '';
export function streak(d) { let n = 0; for (let v = st.total(d) ? d : shift(d, -1); st.total(v); v = shift(v, -1)) n++; return n; }
export function longest() {
  const days = [...new Set(st.S.sessions.filter(s => s.min > 0).map(s => s.day))].sort(); let best = 0, n = 0, prev = '';
  for (const d of days) { n = prev && shift(prev, 1) === d ? n + 1 : 1; best = Math.max(best, n); prev = d; }
  return best;
}

let unit = 'week', back = 0, sel = '', open = () => {};
// back = いくつ前の週・月か（0=今）
export function range(u, b, t = today()) {
  if (u === 'week') { const s = shift(t, -at(t).getDay() - 7 * b); return [...Array(7)].map((_, i) => shift(s, i)); }
  const [y, m] = t.split('-').map(Number), first = st.ymd(new Date(y, m - 1 - b, 1)), n = new Date(y, m - b, 0).getDate();
  return [...Array(n)].map((_, i) => shift(first, i));
}
export function stats(days) {
  const S = st.S, list = S.sessions.filter(s => days.includes(s.day)), kinds = {}, titles = new Map();
  for (const k in KINDS) kinds[k] = 0;
  for (const s of list) {
    kinds[s.kind] += s.min; const t = (s.title || '').trim(); if (!t) continue;
    const id = `${s.kind} ${t}`, o = titles.get(id) || { kind: s.kind, title: t, min: 0 }; o.min += s.min; titles.set(id, o);
  }
  const wake = [], sleep = [], moods = [];
  for (const d of days) {
    const x = S.days[d] || {}, y = S.days[shift(d, -1)] || {};
    if (x.wake) wake.push(mins(x.wake));
    if (x.wake && y.sleep) { const n = (mins(x.wake) - mins(y.sleep) + 1440) % 1440; if (n >= 60 && n <= 960) sleep.push(n); }
    const m = parseDiary(x.note).mood; if (m) moods.push(m);
  }
  const by = days.map(d => st.total(d)), max = Math.max(0, ...by);
  return { total: by.reduce((p, c) => p + c, 0), by, kinds, active: by.filter(Boolean).length, best: max ? days[by.indexOf(max)] : '', max,
    titles: [...titles.values()].sort((a, b) => b.min - a.min).slice(0, 5), wake: avg(wake), sleep: avg(sleep), mood: avg(moods) };
}
// 目盛りの上限：きりのいい時間へ切り上げる
const ceil = m => 60 * ([1, 2, 4, 6, 8, 10, 12, 16, 20, 24].find(h => h * 60 >= m) || Math.ceil(m / 60));

function detail(days) {
  const box = $('rvDay'); box.replaceChildren(); if (!sel || !days.includes(sel)) { box.append(el('span', '', '棒を押すと、その日の内訳が出ます')); return; }
  const parts = Object.entries(KINDS).filter(([k]) => st.total(sel, k)).map(([k, o]) => `${o.name} ${hm(st.total(sel, k))}`), b = el('button', 'text', 'この日を開く');
  b.type = 'button'; const d = sel; b.onclick = () => open(d);
  box.append(el('span', '', `${label(sel)}　${parts.join('・') || '記録なし'}`), b);
}
export function render(talk) {
  const t = today(), days = range(unit, back, t), past = range(unit, back + 1, t), s = stats(days), now = back === 0, name = unit === 'week' ? '週' : '月';
  // 途中の週・月は、前の同じところまでと比べる
  const reach = now ? days.filter(d => d <= t).length : days.length, p = stats(past.slice(0, reach)), diff = s.total - p.total;
  for (const b of $('rvUnit').children) b.setAttribute('aria-pressed', b.dataset.u === unit);
  $('rvName').textContent = unit === 'week' ? `${md(days[0])} – ${md(days[6])}` : `${days[0].slice(0, 4)}年${Number(days[0].slice(5, 7))}月`;
  $('rvNext').disabled = now;
  $('rvTotal').textContent = hm(s.total);
  const ago = `${name === '週' ? '前の週' : '前の月'}${now && reach < days.length ? 'の同じころ' : ''}`;
  $('rvDiff').textContent = !s.total && !p.total ? '' : !p.total ? `${ago}は記録なし` : diff ? `${ago}より ${diff > 0 ? '＋' : '−'}${hm(Math.abs(diff))}` : `${ago}とぴったり同じ`;
  if (talk) $('rvLine').textContent = pick(!s.total ? 'reviewNone' : !p.total ? 'reviewFirst' : diff >= 0 ? 'reviewUp' : 'reviewDown')[1];

  const top = ceil(s.max), chart = $('rvChart'); chart.dataset.u = unit; chart.style.setProperty('--n', days.length);
  chart.replaceChildren(...[1, .5].map(v => { const g = el('span', 'grid', `${top * v / 60}時間`.replace('0.5時間', '30分')); g.style.setProperty('--y', v); return g; }), ...days.map((d, i) => {
    const b = el('button', 'col'), bar = el('span', 'bar'); b.type = 'button'; b.disabled = d > t; b.setAttribute('aria-pressed', d === sel); b.setAttribute('aria-label', `${label(d)} ${hm(s.by[i])}`);
    for (const k of Object.keys(KINDS)) { const n = st.total(d, k); if (n) { const g = el('i'); g.style.cssText = `--c:${KINDS[k].bar};height:${n / top * 100}%`; bar.append(g); } }
    b.append(bar, el('small', d === t ? 'now' : '', unit === 'week' ? '日月火水木金土'[i] : (i === 0 || (i + 1) % 5 === 0) ? i + 1 : ''));
    b.onclick = () => { sel = sel === d ? '' : d; for (const c of chart.querySelectorAll('.col')) c.setAttribute('aria-pressed', c === b && !!sel); detail(days); };
    return b;
  }));
  detail(days);
  $('rvKinds').replaceChildren(...Object.entries(KINDS).map(([k, o]) => {
    const li = el('li'), m = el('i'); li.style.setProperty('--c', o.bar);
    li.append(m, el('span', '', o.name), el('b', '', hm(s.kinds[k])), el('small', '', s.total ? `${Math.round(s.kinds[k] / s.total * 100)}%` : '—')); return li;
  }));
  const cells = [['記録した日', `${s.active}日`, `${reach}日のうち`], ['いちばん励んだ日', s.best ? md(s.best) : '—', s.best ? hm(s.max) : ''],
    ['いまの連続', nights(streak(t)) || '—', longest() ? `最長 ${nights(longest())}` : ''], ['起きた時刻', s.wake == null ? '—' : hhmm(s.wake), s.wake == null ? '' : '平均'],
    ['眠った時間', s.sleep == null ? '—' : hm(Math.round(s.sleep)), s.sleep == null ? '' : '平均'], ['気分', s.mood == null ? '—' : s.mood.toFixed(1), s.mood == null ? '' : '5点満点の平均']];
  $('rvStats').replaceChildren(...cells.map(c => { const e = el('div'); e.append(el('span', '', c[0]), el('b', '', c[1]), el('small', '', c[2])); return e; }));
  $('rvTitles').replaceChildren(...(s.titles.length ? s.titles.map(o => { const li = el('li'), m = el('i'); li.style.setProperty('--c', KINDS[o.kind].bar); li.append(m, el('span', '', o.title), el('b', '', hm(o.min))); return li; })
    : [el('li', 'none', '題名をつけて記録すると、ここに並びます。')]));
  const tb = el('table'), hr = el('tr'); hr.append(...['日', ...Object.values(KINDS).map(o => o.name), '合計'].map(x => { const h = el('th', '', x); h.scope = 'col'; return h; })); tb.append(hr);
  days.forEach((d, i) => { if (!s.by[i]) return; const r = el('tr'); r.append(el('td', '', md(d)), ...Object.keys(KINDS).map(k => el('td', '', hhmm(st.total(d, k)))), el('td', '', hhmm(s.by[i]))); tb.append(r); });
  $('rvTable').replaceChildren(tb);
}
export function init(f) {
  open = f;
  for (const b of $('rvUnit').children) b.onclick = () => { unit = b.dataset.u; back = 0; sel = ''; render(true); };
  $('rvPrev').onclick = () => { back++; sel = ''; render(true); };
  $('rvNext').onclick = () => { if (back) back--; sel = ''; render(true); };
}
export function show() { back = 0; sel = ''; render(true); }
