// 端末どうしの同期の画面：設定の「ほかの端末と合わせる」と、止まっている時だけ出るホームのボタン。中身は js/sync.js。
import { SYNC } from '../config.js';
import { clock, realDay, ymd } from '../store.js';
import { connected, connect, split } from '../gcal.js';
import * as sync from '../sync.js';
import { $, el, button, md } from '../ui.js';
const when = t => { const d = ymd(new Date(t)); return `${d === realDay() ? '今日' : md(d)} ${clock(t)}`; };
let word = '';
function status() {
  const m = $('syMsg'); if (!m) return; const s = sync.state;
  m.textContent = word || (!connected() ? '' : !sync.on() ? '「機能」で同期がオフになっています。' : s.error || (s.at ? `最後に合わせた時刻：${when(s.at)}` : 'これから合わせます。'));
}
export function draw() {
  const box = $('syncSet'), msg = el('p', 'msg'); msg.id = 'syMsg'; msg.setAttribute('role', 'status'); word = '';
  const tell = t => { word = t; status(); };
  if (connected()) {
    const two = el('div', 'two');
    two.append(button('ghost', 'ほかの端末をつなぐ', async () => {
      try { await navigator.clipboard.writeText(sync.ticket()); tell('コピーしました。もう1台でこのアプリの設定を開き、「コピーした内容でつなぐ」を押してください。合言葉が入っているので、人に見せないでください。'); } catch { tell('コピーできませんでした。'); }
    }), button('ghost', 'いま合わせる', async () => { if (!sync.on()) return tell(''); tell('合わせています…'); await sync.now(); tell(''); }));
    box.replaceChildren(el('p', 'msg', '記録と設定は自動で合います。計っている途中のタイマー、絵、音、送る前の写真は、端末ごとに別です。記録は、あなたのGoogleドライブの「今日の記録の同期.json」にも置かれます。'), two, msg);
  } else {
    box.replaceChildren(el('p', 'msg', 'もう1台がつながっていれば、そちらの設定で「ほかの端末をつなぐ」を押してから、下を押すだけです。1台目は、下の「Googleカレンダー」の準備をすると始まります。'),
      button('ghost wide', 'コピーした内容でつなぐ', async () => {
        let t = ''; try { t = (await navigator.clipboard.readText()).trim(); } catch { return tell('読み取れませんでした。下の「ウェブアプリのURL」に貼って「つなぐ」を押してください。'); }
        if (!split(t).key) return tell('つなぐための内容がコピーされていません。もう1台の設定で「ほかの端末をつなぐ」を押してください。');
        tell('つないでいます…');
        try { await connect(t); await sync.forget(); await sync.now(); draw(); $('gUrl').value = split(t).url; } catch (e) { tell(e.message); }
      }), msg);
  }
  status();
}
sync.listen(status);
export default {
  id: 'sync', name: '端末どうしの同期', note: 'iPhoneとiPadなどで記録を自動で合わせる。Googleカレンダーの受け渡し役を使う',
  chips(d, api) { const s = sync.state; return connected() && s.at && s.error && Date.now() - s.at > SYNC.warn * 3600e3 ? [{ text: '同期が止まっています', act: () => { api.go('setup'); $('syncSet').scrollIntoView({ block: 'center' }); } }] : []; },
};
