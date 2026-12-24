// 作業中の動画：利用者が選んだ動画を、タイマー中に音なしでくり返す。ファイルは端末の中だけに置く（置き場所は sound.js と同じ、見た目ごとに別）。
import { $ } from './ui.js';
import { LOOK } from './looks/index.js';
import { tx } from './sound.js';
const KEY = `${LOOK.id}/movie`, MAX = 80e6, still = matchMedia('(prefers-reduced-motion:reduce)');
let v = null, url = '', name = '', loaded, on = false;
const say = t => { $('mMsg').textContent = t; };
const element = src => { const e = document.createElement('video'); e.muted = e.loop = e.playsInline = true; e.setAttribute('playsinline', ''); e.setAttribute('muted', ''); e.preload = 'auto'; e.src = src; return e; };
function put(f) {
  v?.remove(); if (url) URL.revokeObjectURL(url); v = null; url = name = '';
  if (f) { name = f.name; url = URL.createObjectURL(new Blob([f.buf], { type: f.type })); v = element(url); v.className = 'movie'; }
  if (f) document.body.dataset.movie = ''; else delete document.body.dataset.movie;
  $('mName').textContent = name ? `いまの動画：${name}` : ''; $('mOff').hidden = !name; play();
}
// 動画は大きいので、要る時（タイマーか設定を開いた時）に初めて読む
const load = () => loaded ||= tx('readonly', s => s.get(KEY)).then(f => put(f?.buf ? f : null)).catch(() => {});
function play() {
  if (!v) return; if (!v.isConnected) $('scene').append(v);
  if (on && !document.hidden && !still.matches) v.play().catch(() => {}); else v.pause();
}
export async function at(view, paused) { on = view === 'timer' && !paused; if (view === 'timer' || view === 'setup') await load(); play(); }
// この端末で開ける動画かを、実際に開いて確かめる
const opens = f => new Promise(ok => { const u = URL.createObjectURL(f), e = element(u), end = r => { clearTimeout(t); e.removeAttribute('src'); URL.revokeObjectURL(u); ok(r); }, t = setTimeout(() => end(false), 8000); e.onloadeddata = () => end(e.videoWidth > 0); e.onerror = () => end(false); e.load(); });
export function init() {
  $('movie').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > MAX) return say('大きすぎます。80MBまでの短い動画を選んでください。');
    say('確かめています…'); if (!await opens(f)) return say('この動画は開けませんでした。mp4 か mov を選んでください。');
    const o = { name: f.name, type: f.type || 'video/mp4', buf: await f.arrayBuffer() };
    try { await tx('readwrite', s => s.put(o, KEY)); } catch { return say('保存できませんでした。iPhoneの空き容量を確かめてください。'); }
    navigator.storage?.persist?.(); loaded = Promise.resolve(); put(o); say('入れました。タイマー中に流れます。');
  };
  $('mOff').onclick = async () => { if (!confirm('作業中の動画を外しますか？')) return; await tx('readwrite', s => s.delete(KEY)); put(null); say('外しました。'); };
  document.addEventListener('visibilitychange', play);
}
