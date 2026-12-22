// 画面づくりの小さな道具。
export const $ = id => document.getElementById(id);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const button = (cls, text, f) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = f; return b; };
export const svg = (n, a = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
export const md = d => { const [, m, n] = d.split('-').map(Number); return `${m}月${n}日`; };
export const clock2 = n => `${Math.floor(n / 60)}:${String(Math.round(n) % 60).padStart(2, '0')}`;
export function kanji(n) {
  const D = '〇一二三四五六七八九', U = ['', '十', '百', '千']; let s = '';
  [...String(n)].reverse().forEach((c, i) => { if (c !== '0') s = (c === '1' && i ? '' : D[c]) + U[i] + s; });
  return s;
}
