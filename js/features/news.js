// 主要ニュース：ホームの一番上に見出しを流す。押すと一覧が開き、記事へ行ける。選び方は js/news.js、取得元は js/config.js。
import { NEWS } from '../config.js';
import { items, when, auto } from '../news.js';
import { on } from './index.js';
import { clock } from '../store.js';
import { $, el, button } from '../ui.js';
let shown = '', timer = 0;
const strip = (list, copy) => { const s = el('span', 'nrun'); if (copy) s.setAttribute('aria-hidden', 'true'); for (const x of list) s.append(el('span', '', x.title), el('i', '', '◆')); return s; };
function build() {
  if ($('news')) return;
  const b = button('', null, open), w = el('span', 'nwin'), d = el('dialog'), h = el('h2', '', 'ニュース'); b.id = 'news'; w.append(el('span', 'ntrack')); b.append(el('b', '', 'ニュース'), w); b.setAttribute('aria-label', 'ニュースの一覧を開く');
  d.id = 'newsList'; h.id = 'nHead'; d.setAttribute('aria-labelledby', 'nHead'); d.append(h, el('ul'), el('p', 'msg'), button('primary', 'とじる', () => d.close())); d.onclick = e => { if (e.target === d) d.close(); };
  $('home').prepend(b); document.body.append(d);
}
function open() {
  const d = $('newsList');
  d.querySelector('ul').replaceChildren(...items().map(x => { const li = el('li'), a = el('a', '', x.title); a.href = x.link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(el('small', '', `${x.field}　${x.from}`)); li.append(a); return li; }));
  d.querySelector('.msg').textContent = `${clock(when())} に取得`; d.showModal(); d.querySelector('ul').scrollTop = 0;
}
function draw() {
  const list = items(), key = list.map(x => x.title).join('\n');
  document.body.toggleAttribute('data-news', !!list.length); if (list.length) build();
  if ($('news')) $('news').hidden = !list.length;
  if (!list.length || key === shown) return; shown = key;   // 中身が同じなら、流れを途中で巻き戻さない
  const t = $('news').querySelector('.ntrack'); t.replaceChildren(strip(list), strip(list, true));
  t.style.animationDuration = `${Math.round([...key].length * 15 / NEWS.speed)}s`;
}
const refresh = () => auto().then(ok => { if (ok && on(self)) draw(); });
const self = {
  id: 'news', name: '主要ニュース', note: '政治・経済・国際・社会・科学の見出しを、ホームの一番上に流す。Googleカレンダーの受け渡し役を使う',
  home() { draw(); refresh(); timer ||= setInterval(() => { if (!document.hidden && document.body.dataset.view === 'home' && on(self)) refresh(); }, 60e3); },
  off() { document.body.removeAttribute('data-news'); if ($('news')) $('news').hidden = true; },
};
export default self;
