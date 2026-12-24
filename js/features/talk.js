// 聞き取り：1問ずつ答えると、日記の形にまとまる。途中で閉じても続きから書ける。
// 質問の言葉は、見た目ごとのせりふ（talkDay など）。無い見た目と、過去の日には、下の q を使う。
import { S, KINDS, save, sessionsOf, clock, hm, label, today, shift } from '../store.js';
import { eventsOn, doneOn } from '../plan.js';
import { PARTS, tidy, split, parse, setBody, answers, build, keep, draft, drop } from '../diary.js';
import { LINES, pick } from '../lines.js';
import { moodRow, tagPicker } from './mood.js';
import { $, el, button } from '../ui.js';
const STEPS = [
  { k: 'mood', line: 'talkMood', q: '今日の気分は？' },
  { k: 'day', line: 'talkDay', q: '今日はどんな一日でしたか。ざっくりで構いません。' },
  { k: 'best', line: 'talkBest', q: '今日いちばん良かったこと、印象に残ったことは？' },
  { k: 'learn', line: 'talkLearn', q: '今日、気づいたことや学んだことは？' },
  { k: 'who', line: 'talkWho', q: '今日会った人、行った場所は？' },
  { k: 'next', line: 'talkNext', q: '明日の自分に、ひとこと。' },
  { k: 'end', line: 'talkEnd', q: 'この形で日記に入れます。' },
];
const END = STEPS.length - 1, HOLD = { day: '朝から順に、思い出したことだけでも', best: '1行に1つ', learn: '1行に1つ', next: '1行に1つ' };
let api = {}, d = '', o = null, box = null;   // d=書いている日、o=途中の答え

// その日の記録から作る、差し込める文。事実だけを並べる
export function cues(d) {
  const at = t => { const [h, m] = t.split(':').map(Number); return (h * 60 + m + 1200) % 1440; }, out = [], by = new Map();
  for (const s of sessionsOf(d)) { const id = `${s.kind} ${s.title || ''}`, x = by.get(id); if (x) { x.min += s.min; x.n++; if (s.memo) x.memo.push(s.memo); } else by.set(id, { ...s, n: 1, memo: s.memo ? [s.memo] : [] }); }
  for (const s of by.values()) out.push([s.start ? at(clock(s.start)) : 1440, `${s.start && s.n === 1 ? `${clock(s.start)}から、` : ''}${KINDS[s.kind].name}${s.title ? `「${s.title}」` : ''}を${s.n > 1 ? '合わせて' : ''}${hm(s.min)}した。${s.memo.map(m => /[。！？!?]$/.test(m) ? m : `${m}。`).join('')}`]);
  for (const e of eventsOn(d)) out.push([e.start ? at(e.start) : 0, `${e.start ? `${e.start}から、` : ''}「${e.title}」の予定があった。`]);
  for (const t of doneOn(d)) out.push([1441, `「${t.title}」を済ませた。`]);
  return [...new Set(out.sort((a, b) => a[0] - b[0]).map(x => x[1]))];
}
const ask = s => d === today() && LINES[s.line]?.length ? pick(s.line)[1] : d === today() ? s.q : s.q.replace(/今日/g, 'この日').replace(/明日/g, '次の日');
const body = () => split(S.days[d]?.note).body, changed = o => { const was = answers(o.base).a; return PARTS.some(([k]) => tidy(o.a[k]) !== was[k]); };

function make() {
  box = el('dialog'); box.id = 'talk'; box.setAttribute('aria-labelledby', 'tkQ');
  const top = el('header'), x = button('', '×', () => box.close()), two = el('div', 'two'); x.id = 'tkClose'; x.setAttribute('aria-label', '閉じる（途中まで残ります）');
  const bar = el('i'), day = el('span'), q = el('h2'), main = el('div'), prev = button('ghost', '戻る', () => move(-1)), next = button('primary', '', () => o.step === END ? finish() : move(1)), skip = button('text', 'ここでまとめる', () => move(END - o.step)), msg = el('p', 'msg');
  bar.id = 'tkBar'; day.id = 'tkDay'; q.id = 'tkQ'; main.id = 'tkBody'; prev.id = 'tkPrev'; next.id = 'tkNext'; skip.id = 'tkSkip'; msg.id = 'tkMsg'; msg.setAttribute('role', 'status'); q.tabIndex = -1;
  top.append(day, x); two.append(prev, next); box.append(top, bar, q, main, msg, two, skip); document.body.append(box);
  box.onclick = e => { const r = box.getBoundingClientRect(); if (e.target === box && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) box.close(); };
  box.onclose = () => { size(false); if (!o) return; flush(); if (!changed(o)) delete S.talk[d]; save(); o = null; api.redraw(); };
}
// 文字盤が出ている間は、見えている高さに収める
const fit = () => { const v = window.visualViewport.height; if (!box?.open) return; box.style.setProperty('--vh', `${v}px`); box.classList.toggle('tight', v < 320); };
const size = on => { const v = window.visualViewport; if (!v) return; v[on ? 'addEventListener' : 'removeEventListener']('resize', fit); if (on) fit(); };
const flush = () => $('tkBody').querySelector('.tagpick')?.flush();
function move(n) { flush(); o.step = Math.min(END, Math.max(0, o.step + n)); save(); show(); }
function label2() { const s = STEPS[o.step], t = o.a[s.k]; $('tkNext').textContent = o.step === END ? '日記に入れる' : s.k in HOLD ? t?.trim() ? '次へ' : 'パス' : '次へ'; }
function show() {
  const s = STEPS[o.step], main = $('tkBody'); $('tkDay').textContent = `${label(d)}の日記`; $('tkQ').textContent = ask(s); $('tkMsg').textContent = '';
  $('tkBar').style.setProperty('--p', o.step / END); $('tkPrev').disabled = !o.step; $('tkSkip').hidden = o.step === END; main.replaceChildren(); main.dataset.k = s.k;
  if (s.k === 'mood') { main.append(moodRow(d, api, () => move(1)), el('p', 'cap', '5がいちばん良い')); $('tkQ').focus(); }
  else if (s.k === 'who') { main.append(tagPicker(d, api)); $('tkQ').focus(); }
  else if (s.k === 'end') preview(main);
  else {
    const t = el('textarea'); t.value = o.a[s.k] || ''; t.placeholder = HOLD[s.k]; t.setAttribute('aria-labelledby', 'tkQ');
    const put = () => { o.a[s.k] = t.value; if (!save()) $('tkMsg').textContent = '保存できませんでした。端末の空き容量を確かめてください。'; label2(); chips?.(); };
    t.oninput = put; let chips; main.append(t);
    if (s.k === 'day') {
      const list = cues(d), c = el('div', 'choice cues'); chips = () => { const left = list.filter(x => !t.value.includes(x)); c.replaceChildren(...left.map(x => button('', x, () => insert([x])))); if (left.length > 1) c.prepend(button('all', '全部入れる', () => insert(left))); c.hidden = !left.length; };
      const insert = xs => { const a = t.value.trimEnd(); t.value = `${a}${a ? '\n' : ''}${xs.join('\n')}`; put(); t.scrollTop = t.scrollHeight; (c.querySelector('button') || t).focus({ preventScroll: true }); };
      if (list.length) main.append(el('p', 'cap', '記録から入れる'), c); chips();
    }
    t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length);
  }
  label2(); box.scrollTop = 0;
}
function preview(main) {
  const p = parse(S.days[d]?.note), text = build(o.a, o.base), tags = p.tags.filter(t => t !== '日記');
  if (p.mood || tags.length) main.append(el('p', 'cap two-lines', [p.mood && `気分 ${p.mood}`, tags.join('、')].filter(Boolean).join('　')));
  const page = el('div', 'page'); page.tabIndex = 0;
  page.append(...(text || '（本文なし）').split('\n').filter(l => l.trim()).map(l => { const h = l.match(/^#{1,6}\s+(.+)$/); return h ? el('h3', '', h[1]) : el('p', /^\s*[-*]\s/.test(l) ? 'li' : '', l.replace(/^\s*[-*]\s+/, '')); }));
  main.append(page); $('tkQ').focus();
}
function finish() {
  const text = build(o.a, o.base), now = body(), note = S.days[d]?.note || '';
  if (!text && (now || !note)) { $('tkMsg').textContent = 'まだ何も書かれていません。'; return; }
  if (text !== now) { keep(d, note); if (!api.note(d, setBody(note, text))) { S.days[d].note = note; $('tkMsg').textContent = '保存できませんでした。端末の空き容量を確かめてください。書いた文は、この画面に残っています。'; return; } }
  drop(d); o = null; box.close(); api.told(d, d === today() ? 'talkDone' : '', '日記に入れました。');
}
export function open(day, a) {
  api = a; d = day; if (!box) make();
  const now = body(); let old = draft(d); if (old && old.base !== now && !changed(old)) old = null;
  if (old && old.base !== now && !confirm('聞き取りの途中が残っていますが、そのあとで日記が書き換わっています。途中のほうを開きますか？\n（キャンセルすると、いまの日記から始めます。途中の分は「前の文」に残ります）')) { keep(d, setBody('', build(old.a, old.base))); old = null; }
  o = S.talk[d] = old || { step: 0, a: answers(now).a, base: now }; o.step = Math.min(END, Math.max(0, Math.round(Number(o.step)) || 0));
  box.showModal(); size(true); show();
}
let btn = null;   // きろくに出ているボタン
const name = d => draft(d) ? '聞き取りの続きを書く' : parse(S.days[d]?.note).body ? '聞き取りで書き足す' : '聞き取りで書く';
export default {
  id: 'talk', name: '日記の聞き取り', note: '1問ずつ答えると、日記の形にまとまる。夜はホームからも始められる',
  write(d, api) { btn = { d, b: button('ghost wide', name(d), () => open(d, api)) }; return btn.b; },
  noted(d) { if (btn?.d === d) btn.b.textContent = name(d); },
  chips(d, api) {
    const h = new Date().getHours(), y = shift(d, -1), out = [];
    if (draft(d)) out.push({ text: '日記の続きを書く', act: () => open(d, api) });
    else if ((h >= 21 || h < 4) && !parse(S.days[d]?.note).body) out.push({ text: '日記を書く', act: () => open(d, api) });
    if (draft(y)) out.push({ text: `${Number(y.slice(8))}日の日記の続き`, act: () => open(y, api) });
    return out;
  },
};
