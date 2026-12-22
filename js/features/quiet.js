// 絵だけを眺める：キャラクターを長押しすると文字とボタンが消える。もう一度触ると戻る。
let ready = false, timer, held = false;
const quiet = v => document.body.classList.toggle('quiet', v);
function listen(e) {
  e.addEventListener('pointerdown', () => { held = false; clearTimeout(timer); timer = setTimeout(() => { if (!self.on) return; held = true; quiet(true); }, 550); });
  for (const k of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(k, () => clearTimeout(timer));
  e.addEventListener('contextmenu', v => v.preventDefault());
  // 長押しの後の「触った」は、せりふにも戻る操作にも数えない
  e.addEventListener('click', v => { if (held) { held = false; v.stopImmediatePropagation(); } else if (document.body.classList.contains('quiet')) { quiet(false); v.stopImmediatePropagation(); } }, true);
}
const self = {
  id: 'quiet', name: '絵だけを眺める', note: 'キャラクターを長押しすると文字が消える。触ると戻る', on: true,
  home() { self.on = true; if (!ready) { ready = true; for (const id of ['chara', 'scene']) listen(document.getElementById(id)); } },
  off() { self.on = false; quiet(false); },
};
export default self;
