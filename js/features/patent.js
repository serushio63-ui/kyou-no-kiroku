// 弁理士アプリ：解いた時間と問題数を1日1件の「勉強」として受け取る（js/feed.js）。
// 開くボタンは置かない。iPhoneでは、リンクはSafari側（学習記録が別）で開き、ショートカットでも開けなかった（2026-12-31 実機で確認）。
import { S, save, clock } from '../store.js';
import { G, connected, door } from '../gcal.js';
import * as feed from '../feed.js';
import { $, el, button } from '../ui.js';
let word = '';
function status() { const m = $('ptMsg'); if (m) m.textContent = word || (!S.patent ? '' : S.off.includes('patent') ? '「機能」で弁理士アプリがオフになっています。' : feed.state.error || (feed.state.at ? `最後に受け取った時刻：${clock(feed.state.at)}` : '')); }
export function draw() {
  const box = $('patentSet'), msg = el('p', 'msg'); msg.id = 'ptMsg'; msg.setAttribute('role', 'status'); word = '';
  const tell = t => { word = t; status(); }, out = [];
  if (!connected()) out.push(el('p', 'msg', '解いた時間を受け取るには、先に下の「Googleカレンダー」の準備をしてください。'));
  else if (!S.patent || !G.door) out.push(el('p', 'msg', '解いた時間・問題数・正解数を、1日1件の「勉強」として自動で受け取ります。勉強タイマーと重なった時間は、二重に数えません。'),
    button('ghost wide', S.patent ? 'つなぐ内容を取り出す' : '弁理士アプリとつなぐ', async () => { tell('準備しています…'); try { await door(); S.patent = true; save(); draw(); } catch (e) { tell(e.message); } }));
  else out.push(el('p', 'msg', '「つなぐ内容をコピー」を押してから、弁理士アプリの設定で「コピーした内容でつなぐ」を押してください。'),
    Object.assign(el('div', 'two'), {}), msg);
  const two = out.find(e => e.className === 'two');
  two?.append(button('ghost', 'つなぐ内容をコピー', async () => { try { await navigator.clipboard.writeText(`${G.url}#${G.door}`); tell('コピーしました。合言葉が入っているので、人に見せないでください。'); } catch { tell('コピーできませんでした。'); } }),
    button('ghost', 'いま受け取る', async () => { tell('受け取っています…'); await feed.take(); tell(''); }));
  box.replaceChildren(...out, ...(two ? [] : [msg]));
  status();
}
feed.listen(status);
export default {
  id: 'patent', name: '弁理士アプリ', note: '解いた時間を「勉強」として受け取る（設定の「弁理士アプリ」でつなぐ）',
  tidy(d) { if (feed.recount(d)) save(); },
  saved(s, api) { if (s.kind === 'study' && feed.recount(s.day)) { save(); api.redraw(); } },
};
