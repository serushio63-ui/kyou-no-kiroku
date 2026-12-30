// 弁理士アプリ：解いた時間と問題数を1日1件の「勉強」として受け取り（js/feed.js）、このアプリから開くボタンを出す。
// iPhoneでは、ホーム画面のアプリごとに保存場所が別。Safari側で開くと学習記録が別になるので、開き方は設定で試してから選ぶ（S.opener。端末ごと）。
import { PATENT } from '../config.js';
import { S, save, clock } from '../store.js';
import { G, connected, door } from '../gcal.js';
import * as feed from '../feed.js';
import { $, el, button, svg, choice } from '../ui.js';
const HREF = { link: PATENT.url, cut: 'shortcuts://run-shortcut?name=' + encodeURIComponent(PATENT.cut) };
const link = (cls, text, way = S.opener) => { const a = el('a', cls, text); a.href = HREF[way]; return a; };
const icon = () => { const t = svg('text', { x: 12, y: 19, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700 }); t.textContent = '弁'; return svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, t); };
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
  const pick = choice('弁理士アプリを開くボタン', [['', '出さない'], ['link', '試し1'], ['cut', '試し2']], S.opener, true), tries = el('div', 'two'); pick.style.marginTop = '12px';
  pick.changed = () => { S.opener = pick.value; save(); };
  tries.append(link('ghost', '試し1で開く', 'link'), link('ghost', '試し2で開く', 'cut'));
  box.replaceChildren(...out, ...(two ? [] : [msg]), el('p', 'msg', `弁理士アプリの開き方を試せます。いつもの学習記録が出たほうを、下で選ぶと、ホームにボタンが出ます。試し2には、「${PATENT.cut}」という名前のショートカットが要ります。`), tries, pick);
  status();
}
feed.listen(status);
export default {
  id: 'patent', name: '弁理士アプリ', note: '解いた時間を「勉強」として受け取り、ホームと勉強のタイマーに開くボタンを出す（設定の「弁理士アプリ」で選ぶ）',
  chips: () => S.opener ? { text: '弁理士アプリを開く', href: HREF[S.opener], icon: icon(), look: 'xlink' } : null,
  ready(k, api) { if (k !== 'study' || !S.opener) return null; const a = link('ghost', '弁理士アプリで解きはじめる'); a.onclick = () => api.begin(false); return a; },
  timer: r => r.kind === 'study' && !r.pausedAt && S.opener ? link('', '弁理士アプリを開く') : null,
  tidy(d) { if (feed.recount(d)) save(); },
  saved(s, api) { if (s.kind === 'study' && feed.recount(s.day)) { save(); api.redraw(); } },
};
