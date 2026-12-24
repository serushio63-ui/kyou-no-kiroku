// 気分とタグ：押すだけで日記の頭に付く。聞き取り（talk.js）でも同じ部品を使う。候補の言葉は config.js の TAGS。
import { S } from '../store.js';
import { TAGS, MOODS } from '../config.js';
import { parse, setMood, setTags, usedTags, groupOf, cleanTag } from '../diary.js';
import { moonPath } from '../moon.js';
import { el, button, svg } from '../ui.js';
const noteOf = d => S.days[d]?.note || '';

// 気分の5つの月。pressed=押した後にすること
export function moodRow(d, api, pressed) {
  const box = el('div', 'moods'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', '気分（5がいちばん良い）');
  const all = MOODS.map(([deg, name], i) => {
    const n = i + 1, b = button('', '', () => { api.note(d, setMood(noteOf(d), !pressed && parse(noteOf(d)).mood === n ? 0 : n)); box.show(); pressed?.(); });
    b.setAttribute('aria-label', `気分${n}（${name}）`); b.append(svg('svg', { viewBox: '-10 -10 20 20', 'aria-hidden': 'true' }, svg('circle', { r: 9 }), svg('path', { d: moonPath(deg) })), el('b', '', n)); return b;
  });
  box.append(...all); box.show = () => { const m = parse(noteOf(d)).mood; all.forEach((b, i) => b.setAttribute('aria-pressed', m === i + 1)); };
  box.show(); return box;
}

export function tagPicker(d, api) {
  let group = Object.keys(TAGS.groups)[0];
  const box = el('div', 'tagpick'), seg = el('div', 'seg'), list = el('div', 'choice'), row = el('div', 'fields'), inp = el('input'), msg = el('p', 'msg'), used = usedTags();
  const has = () => parse(noteOf(d)).tags.filter(t => t !== '日記'), put = tags => { api.note(d, setTags(noteOf(d), tags)); box.show(); };
  const full = t => group === '内容' || groupOf(t) !== '内容' ? t : `${group}/${t}`;
  const add = () => { const t = cleanTag(inp.value); inp.value = ''; if (!t) return false; const f = full(t); has().includes(f) ? box.show() : put([...has(), f]); msg.textContent = `「${f}」を付けました。`; if (!used.includes(f)) { used.unshift(f); box.show(); } return true; };
  box.flush = add;   // 「足す」を押さずに進んだ時も、打った名前を捨てない
  inp.type = 'text'; inp.maxLength = 30; inp.autocomplete = 'off'; inp.enterKeyHint = 'done'; inp.oninput = () => box.show(); inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); add(); } };
  seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'タグの種類'); msg.setAttribute('role', 'status');
  box.show = () => {
    const on = has(), q = cleanTag(inp.value), g = TAGS.groups[group];
    seg.replaceChildren(...Object.keys(TAGS.groups).map(k => { const n = on.filter(t => groupOf(t) === k).length, b = button('', n ? `${k} ${n}` : k, () => { msg.textContent = ''; add(); group = k; box.show(); seg.children[Object.keys(TAGS.groups).indexOf(k)].focus(); }); b.setAttribute('aria-pressed', k === group); return b; }));
    const all = [...new Set([...on, ...used, ...g.base])].filter(t => groupOf(t) === group), mine = all.filter(t => on.includes(t)), rest = all.filter(t => !on.includes(t) && (!q || t.includes(q))).slice(0, TAGS.shown);
    list.replaceChildren(...[...mine, ...rest].map(t => { const b = button('', t.replace(/^(人|場所)\//, ''), () => { inp.value = ''; put(on.includes(t) ? on.filter(x => x !== t) : [...on, t]); [...list.children].find(x => x.dataset.t === t)?.focus({ preventScroll: true }); msg.textContent = on.includes(t) ? `「${t}」を外しました。` : ''; }); b.dataset.t = t; b.setAttribute('aria-pressed', on.includes(t)); return b; }));
    list.hidden = !list.children.length; inp.placeholder = g.hint; inp.setAttribute('aria-label', `${group}のタグを足す`);
  };
  row.append(inp, button('ghost', '足す', () => { if (!add()) inp.focus(); })); box.append(seg, row, msg, list); box.show(); return box;
}

let live = null;   // きろくに出ているもの { d, row, tags, sum }
export default {
  id: 'mood', name: '気分とタグ', note: '日記に付ける気分と、会った人・行った場所を、押して選ぶ',
  leave() { live?.tags?.flush(); live = null; },   // 打ちかけのタグを、画面を移る前に付ける
  write(d, api) {
    this.leave();
    const box = el('div', 'moodbox'), row = moodRow(d, api), det = el('details'), sum = el('summary'); live = { d, row, sum, tags: null };
    const mine = live; det.ontoggle = () => { if (det.open && !mine.tags) det.append(mine.tags = tagPicker(d, api)); };
    det.append(sum); box.append(el('p', 'cap', '気分（5がいちばん良い）'), row, det); this.noted(d); return box;
  },
  noted(d) {
    if (live?.d !== d) return; const n = parse(noteOf(d)).tags.filter(t => t !== '日記').length;
    live.row.show(); live.sum.textContent = n ? `タグ（${n}）` : 'タグを付ける'; if (live.tags?.isConnected) live.tags.show();
  },
};
