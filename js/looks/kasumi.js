// かすみ：黒・白・赤の切り貼り。せりふは kasumi-lines.js、形と色は css/kasumi.css。絵は着せ替えファイルから。
import { $, el, svg } from '../ui.js';
import lines from './kasumi-lines.js';
const FACES = { calm: 'normal', wink: 'joy', rest: 'joy', sleepy: 'sad' };   // 絵の無い表情は、近いものに置き換える
const PIC = ['normal', 'joy', 'serious', 'sad', 'wow', 'ouch', 'shy', 'flushed'];
const EN = { study: ['勉強', 'STUDY'], read: ['読書', 'READ'], work: ['作業', 'WORK'], move: ['運動', 'MOVE'] };   // 名前を変えた種類には英語を付けない
const WEEK = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
let pics = null, bust, now = 'normal';

// 切り抜き文字：1文字ずつ形を変える。同じ言葉はいつも同じ形になる
export function cutout(text, cls = '') {
  const e = el('span', `cutout ${cls}`); e.setAttribute('aria-hidden', 'true');
  [...text].forEach((c, i) => e.append(c === ' ' ? el('i', 'sp') : el('i', `c${(c.charCodeAt(0) * 7 + i * 5) % 6}`, c))); return e;
}
const P = { fill: 'none', stroke: 'currentColor', 'stroke-width': 3, 'stroke-linecap': 'square' };
const cloud = () => svg('path', { d: 'M7 21a5 5 0 0 1 1-10 8 8 0 0 1 15-1 6 6 0 0 1 1 11Z', fill: 'currentColor' });
const ICON = {
  sun: () => [svg('circle', { cx: 16, cy: 16, r: 6, fill: 'currentColor' }), ...[...Array(8)].map((_, i) => svg('path', { d: 'M16 1l2.6 6h-5.2Z', fill: 'currentColor', transform: `rotate(${i * 45} 16 16)` }))],
  cloud: () => [cloud()], rain: () => [cloud(), svg('path', { ...P, d: 'M10 25l-2 4M17 25l-2 4M24 25l-2 4' })],
  snow: () => [svg('path', { ...P, d: 'M16 3v26M5 9.500l22 13M27 9.500l-22 13' })],
};
const icon = t => { const k = /雪/.test(t) ? 'snow' : /雨|雷/.test(t) ? 'rain' : /くもり|曇|霧/.test(t) ? 'cloud' : 'sun', s = svg('svg', { viewBox: '0 0 32 32', class: 'wxi', 'aria-hidden': 'true' }, ...ICON[k]()); return s; };
const talk = (line, withBust) => { const t = el('div', 'talk'), box = el('div', 'say'); line.before(t); if (withBust) { bust = new Image(); bust.alt = ''; bust.className = 'bust'; bust.hidden = true; t.append(bust); } box.append(el('b', 'tag', 'かすみ'), line); t.append(box); };

const art = {
  cards: null,
  check(p, isImg) { const n = p.figure?.size; return isImg(p.bg) && isImg(p.figure?.src) && Array.isArray(n) && n.length === 2 && n.every(v => Number.isFinite(v) && v > 0) && isImg(p.cutin) && PIC.every(k => isImg(p.faces?.[k])) && (!p.cards || Array.isArray(p.cards) && p.cards.length === 12 && p.cards.every(isImg)); },
  draw(p) {
    pics = p?.faces || null; art.cards = p?.cards || null; $('body').replaceChildren(); $('scene').replaceChildren(); $('bg').style.backgroundImage = p ? `url(${p.bg})` : '';
    if (p) {
      const a = new Image(), c = new Image(), s = el('span', 'cutin'); a.alt = c.alt = ''; a.src = p.figure.src; a.className = 'base'; c.src = p.cutin;
      $('chara').style.aspectRatio = p.figure.size.join('/'); $('body').append(a); s.append(c); $('scene').append(s);
    }
    art.face(now);
  },
  face(name) { now = name; if (!bust) return; bust.hidden = !pics; if (pics) bust.src = pics[FACES[name] || name] || pics.normal; },
  done: p => p.figure.src,
};
export default {
  id: 'kasumi', name: 'かすみ', who: 'かすみ', color: '#ff4055', pack: 'pack-kasumi', lines, art, sharp: true,
  kinds: { study: { color: '#ff5a68', bar: '#e8283c' }, read: { color: '#4fd6cf', bar: '#1fa5a0' }, work: { color: '#ffd23f', bar: '#c98a00' }, move: { color: '#b9a8ff', bar: '#8f7bea' } },
  days: { '5-14': null, '3-25': 'birthday' },
  bond: 'コープ：芳澤かすみ', bonds: ['RANK 1　すれ違い', 'RANK 2　先輩と後輩', 'RANK 3　練習仲間', 'RANK 4　頼れる相棒', 'RANK 5　心の支え'],
  streak: n => `潜入${n}日目`,
  window: { name: 'アルカナ', note: '外の刃は1日ずつ。内のひし形は合計{h}時間ごとに灯ります。', inner: '#ffd23f' },
  init() {
    talk($('line'), true); talk($('tLine'), false);
    const h = el('div'); h.id = 'hud'; h.setAttribute('aria-hidden', 'true'); $('hDate').before(h); $('hDate').className = 'vh';
    $('cheerText').before(cutout('MISSION CLEAR!', 'big'));
  },
  // ホームを描くたびに呼ばれる。wx=今日の天気
  home(d, wx) {
    const [, m, n] = d.split('-').map(Number), v = new Date(`${d}T12:00`).getDay(), h = new Date().getHours();
    const time = h < 4 ? '深夜' : h < 9 ? '朝' : h < 12 ? '午前' : h < 16 ? '昼間' : h < 19 ? (v % 6 ? '放課後' : '夕方') : '夜', date = el('div', 'date');
    date.append(el('b', '', m), el('i', '', '/'), el('b', 'd', n)); if (wx) date.append(icon(wx.label));
    $('hud').replaceChildren(date, cutout(WEEK[v], v === 0 ? 'week red' : v === 6 ? 'week blue' : 'week'), el('span', 'when', time));
    for (const b of $('kinds').children) { const t = b.firstChild, e = EN[b.dataset.k], jp = el('span', 'jp', t.textContent); t.replaceWith(...(e?.[0] === t.textContent ? [cutout(e[1]), jp] : [Object.assign(jp, { className: 'jp solo' })])); }
  },
};
