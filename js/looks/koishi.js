// こいし。せりふは js/lines.js、絵の動きは js/character.js、見た目は css/style.css。
import { kanji } from '../ui.js';
export default {
  id: 'koishi', name: 'こいし', who: 'こいし', color: '#6fdcff',
  bond: 'こいしとの仲', streak: n => `第${kanji(n)}夜`,
  window: { name: 'バラ窓', note: '外の花びらは1日ずつ。内の花びらは合計{h}時間ごとに灯ります。' },
};
