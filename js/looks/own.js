// 持ちこみ：名前・呼び名・せりふ・絵を、すべて着せ替えファイルから受け取る見た目。ここには中身を書かない。形と色は css/own.css。
// ファイルの形：{ format:'kiroku-pack', look:'own', name, bg, figure:{src,size:[幅,高さ]}, timer?:{src}, faces?:{表情:全身の絵}, text }
// text：{ who, lines, sub?:{study:'〇〇',…}, streak?:'〇〇{n}日目', bond?, bonds?:[5つ], window?:{name,note}, clear?, days? }。lines の key は js/lines.js と同じ
import { $, el, svg } from '../ui.js';
const KEY = 'kiroku-own';   // 文字は描き始めから要るので、絵（IndexedDB）とは別に localStorage へ控える
let text = {}, pack = null, base, surf; try { text = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const str = (v, n = 40) => typeof v === 'string' && !!v && v.length <= n, opt = (v, f) => v == null || f(v), all = (o, f) => !!o && typeof o === 'object' && Object.values(o).every(f);
const goodText = t => !!t && str(t.who, 12) && !Array.isArray(t.lines) && all(t.lines, a => Array.isArray(a) && a.length > 0 && a.every(l => Array.isArray(l) && str(l[0]) && str(l[1], 80) && l.slice(2).every(v => opt(v, x => /^[a-z]*$/.test(x)))))
  && opt(t.sub, o => all(o, v => str(v, 8))) && opt(t.streak, str) && opt(t.bond, str) && opt(t.bonds, a => Array.isArray(a) && a.length === 5 && a.every(v => str(v))) && opt(t.window, w => str(w.name) && str(w.note, 120)) && opt(t.clear, v => str(v, 16)) && opt(t.days, o => all(o, v => str(v)));

// 液体の入る器。中身の高さは --lv（0〜1）
const vessel = (cls, box, outline, top, height) => {
  const id = `v${Math.random().toString(36).slice(2)}`, clip = svg('clipPath', { id }, svg('path', { d: outline })), w = box[0];
  const wave = svg('path', { class: 'liq', d: `M${-w} 0q${w / 4} -5 ${w / 2} 0t${w / 2} 0t${w / 2} 0t${w / 2} 0V${height + 8}H${-w}Z` }), g = svg('g', { class: 'fill' }, wave);
  g.style.setProperty('--top', `${top}px`); g.style.setProperty('--ht', `${height}px`);
  return svg('svg', { viewBox: `0 0 ${box[0]} ${box[1]}`, class: cls, 'aria-hidden': 'true' }, svg('defs', {}, clip), svg('path', { d: outline, class: 'glass' }), svg('g', { 'clip-path': `url(#${id})` }, g), svg('path', { d: outline, class: 'rim' }));
};
const flask = () => { const s = vessel('flask', [48, 54], 'M18 5h12v15l13 22q4 8-5 8H10q-9 0-5-8l13-22Z', 20, 30); s.append(svg('path', { class: 'cork', d: 'M17 1h14v6H17Z' }), svg('path', { class: 'shine', d: 'M20 24l-8 14' })); return s; };
function pot() {
  const s = vessel('pot', [120, 108], 'M14 28h92q10 20 4 44q-8 28-50 28t-50-28q-6-24 4-44Z', 30, 68);
  s.append(svg('path', { class: 'lip', d: 'M8 20h104q5 0 5 5t-5 5H8q-5 0-5-5t5-5Z' }), svg('path', { class: 'leg', d: 'M28 92l-7 13M92 92l7 13' }), ...[[42, 0], [62, 1.1], [78, 2.1]].map(([x, d]) => { const c = svg('circle', { class: 'bub', cx: x, cy: 18, r: 4 }); c.style.animationDelay = `${d}s`; return c; })); return s;
}

const art = {
  check: (p, isImg) => isImg(p.bg) && isImg(p.figure?.src) && Array.isArray(p.figure.size) && p.figure.size.length === 2 && p.figure.size.every(v => Number.isFinite(v) && v > 0) && opt(p.timer, t => isImg(t.src)) && opt(p.faces, f => all(f, isImg)) && goodText(p.text),
  draw(p) {
    pack = p; $('body').replaceChildren(); $('scene').replaceChildren(); $('bg').style.backgroundImage = p ? `url(${p.bg})` : ''; $('cheer').style.backgroundImage = p ? `url(${p.bg})` : ''; if (!p) return;
    const s = el('span', p.timer ? 'hero' : 'hero alone'), t = new Image(); base = new Image(); base.alt = t.alt = ''; base.className = 'base'; base.src = p.figure.src; t.src = (p.timer || p.figure).src;
    s.append(t); $('scene').append(s); $('chara').style.aspectRatio = p.figure.size.join('/'); $('body').append(base);
  },
  face(name) { if (!pack?.faces) return; const src = pack.faces[name] || pack.figure.src; if (base.src !== src) base.src = src; },
  flash() {},
  done: p => p.figure.src,
  // タイマー：釜が満ちていく。めやすがあればその時間で、無ければ1時間で1杯
  tick(ms, t, goal) { const full = (goal || 60) * 60000; surf.style.setProperty('--lv', (goal ? Math.min(1, ms / full) : ms % full / full).toFixed(4)); $('rose').classList.toggle('full', !!goal && ms >= full); },
};
export default {
  id: 'own', name: text.who || '持ちこみ', who: text.who || 'キャラクター', color: '#c98a1a', pack: 'pack-own', lines: text.lines || {}, art, knob: 11,
  keep(p) { p ? localStorage.setItem(KEY, JSON.stringify(p.text)) : localStorage.removeItem(KEY); },   // 着せ替えを入れた時・外した時
  kinds: { study: { color: '#1f7a86' }, read: { color: '#7d4fa3' }, work: { color: '#9a5f10' }, move: { color: '#b8435f' } },
  days: { '5-14': null, ...text.days }, bond: text.bond || `${text.who || 'キャラクター'}との仲`, bonds: text.bonds,
  streak: n => (text.streak || '{n}日目').replace('{n}', n),
  window: { name: '月の輪', note: '外の花びらは1日ずつ。内の花びらは合計{h}時間ごとに灯ります。', ...text.window, inner: '#e9ae2f' },
  init() {
    for (const k of ['line', 'tLine']) { const s = el('div', 'say'); $(k).before(s); if (k === 'line') s.append(el('b', 'tag', text.who || '')); s.append($(k)); }
    surf = pot(); $('rose').append(surf); $('cheerText').before(el('span', 'big', text.clear || 'できた！'));
  },
  home() {
    const h = new Date().getHours(); document.body.dataset.sky = h < 4 || h >= 19 ? 'night' : h < 9 ? 'dawn' : h < 16 ? 'day' : 'dusk';
    // 種類の札：今日の時間だけ、瓶の中身が増える（2時間で満ちる）
    for (const b of $('kinds').children) { const [n, t] = [b.firstChild, b.querySelector('b')], [hh, mm] = t.textContent.split(':').map(Number), f = flask(), s = text.sub?.[b.dataset.k]; f.style.setProperty('--lv', Math.min(1, (hh * 60 + mm) / 120)); const w = el('span', 'jp', n.textContent); n.replaceWith(f, w); if (s) w.before(el('small', '', s)); }
  },
};
