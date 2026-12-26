// 画面づくりの小さな道具。
export const $ = id => document.getElementById(id);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const button = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = f; return b; };
export const svg = (n, a = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
export const star = n => n ? '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n)) : '';
// 名前つきの入力欄 [label, input]
export const field = (name, attrs, tag = 'input') => { const l = el('label', 'block', name), i = el(tag); Object.assign(i, tag === 'input' ? { type: 'text', autocomplete: 'off' } : {}, attrs); l.append(i); return [l, i]; };
// 1つだけ選ぶボタンの列。もう一度押すと外れる（must なら外れない）。list=[値, 文字, 読み上げる名前]、選び直すと changed() を呼ぶ
export function choice(name, list, value, must) {
  const box = el('div', 'choice'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', name); box.value = value;
  const all = list.map(([v, text, label]) => { const b = button('', text, () => { box.value = box.value === v && !must ? '' : v; box.show(); box.changed?.(); }); if (label) b.setAttribute('aria-label', label); b.dataset.v = v; return b; });
  box.show = () => all.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(box.value))); box.append(...all); box.show(); return box;
}
export const md = d => { const [, m, n] = d.split('-').map(Number); return `${m}月${n}日`; };
export const clock2 = n => `${Math.floor(n / 60)}:${String(Math.round(n) % 60).padStart(2, '0')}`;
export function kanji(n) {
  const D = '〇一二三四五六七八九', U = ['', '十', '百', '千']; let s = '';
  [...String(n)].reverse().forEach((c, i) => { if (c !== '0') s = (c === '1' && i ? '' : D[c]) + U[i] + s; });
  return s;
}
