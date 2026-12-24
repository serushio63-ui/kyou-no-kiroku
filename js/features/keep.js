// 前の文：日記を消したり置き換えたりした時の控えを出し、押すと戻す。控え方は js/diary.js の typed と keep、数は config.js の NOTE_LOG。
import { S, clock, dayOf } from '../store.js';
import { kept, keep, parse } from '../diary.js';
import { $, el, button, md } from '../ui.js';
let live = null;
export default {
  id: 'keep', name: '前の文に戻す', note: '日記を消したり置き換えたりした時、前の文をきろくの画面から戻せる',
  log(d, api) { live = { d, api, box: el('details', 'kept') }; this.noted(d); return live.box; },
  noted(d) {
    if (live?.d !== d) return; const { box, api } = live, now = S.days[d]?.note || '', list = kept(d).filter(x => x.text !== now), ul = el('ul', 'past'); box.hidden = !list.length; if (box.hidden) { box.open = false; return; }
    const key = list.map(x => x.at).join(); if (box.dataset.key === key) return; box.dataset.key = key;   // 打つたびに作り直さない
    ul.append(...list.map(x => { const li = el('li'), t = (parse(x.text).body || x.text).replace(/\s+/g, ' ').trim(), b = button('', '', () => { keep(d, S.days[d]?.note); api.note(d, x.text); api.told(d, '', '前の文に戻しました。いままでの文も「前の文」に残っています。'); $('note').focus({ preventScroll: true }); });
      b.append(el('small', '', `${md(dayOf(x.at))} ${clock(x.at)}　${[...x.text].length}字`), el('span', 'quote', t.length > 60 ? `${t.slice(0, 60)}…` : t)); li.append(b); return li; }));
    box.replaceChildren(el('summary', '', `前の文（${list.length}）`), el('p', 'msg', '押すと、日記がその文に入れ替わります。'), ul);
  },
};
