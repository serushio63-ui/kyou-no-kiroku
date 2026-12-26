// 音楽：はじめる窓から、タイマーを始めると同時に YouTube Music などを開く。戻るのはiPhoneの「◀」か、下の線をなぞる。
// 種類ごとのリンクは S.music = { study: 'https://…' }、S.musicApp=アプリを直接呼び出すか。最初のリンクは config.js の MUSIC。
import { S, KINDS, save } from '../store.js';
import { MUSIC } from '../config.js';
import { el } from '../ui.js';
// 共有した文には曲名も混ざるので、リンクだけを取り出す。https 以外は開かない
export const linkIn = t => { try { const u = new URL(String(t || '').match(/https:\/\/[^\s<>"「」、。]+/)?.[0]); return u.username || u.password ? '' : u.href; } catch { return ''; } };
export function href(k) {
  const u = linkIn(S.music[k]) || MUSIC;
  return S.musicApp && new URL(u).hostname === 'music.youtube.com' ? u.replace('https:', 'youtubemusic:') : u;
}
export default {
  id: 'music', name: '音楽を流してはじめる', note: 'はじめる時に音楽アプリも開く。タイマーは、音楽アプリにいる間も進む',
  ready(k, api) { const a = el('a', 'ghost', '♪ 音楽を流してはじめる'); a.href = href(k); a.target = '_blank'; a.rel = 'noopener'; a.onclick = () => api.begin(true); return a; },
  setup() {
    const box = el('div'), msg = el('p', 'msg'), app = el('label'), c = el('input'), t = el('span', '', 'アプリを直接呼び出す'), tg = el('div', 'toggles'); msg.setAttribute('role', 'status');
    box.append(el('p', 'msg', 'YouTube Musicで「共有」→「リンクをコピー」したものを貼ると、その曲やプレイリストが開きます。空ならアプリの最初の画面です。'));
    for (const [k, o] of Object.entries(KINDS)) if (o.start) {
      const l = el('label', 'block', `${o.name}の音楽`), i = el('input'); i.type = 'text'; i.inputMode = 'url'; i.autocomplete = 'off'; i.placeholder = 'https://music.youtube.com/…'; i.value = typeof S.music[k] === 'string' ? S.music[k] : '';
      i.oninput = () => { const u = linkIn(i.value), ok = u || !i.value.trim(); if (u) S.music[k] = u; else delete S.music[k]; msg.textContent = !save() ? '保存できませんでした。' : ok ? '' : `「${o.name}」のリンクが読み取れません。https:// から始まるものを貼ってください。`; };
      i.onchange = () => { if (S.music[k]) i.value = S.music[k]; }; l.append(i); box.append(l);
    }
    c.type = 'checkbox'; c.checked = !!S.musicApp; c.onchange = () => { S.musicApp = c.checked; save(); }; t.append(el('small', '', '音楽がアプリではなくブラウザで開く時に、オンにする')); app.append(t, c); tg.append(app); box.append(msg, tg); return box;
  },
};
