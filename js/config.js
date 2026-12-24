// 調整しやすい値はここに集める。数字や名前を変えるだけなら、このファイルだけで済む。

import { LOOK } from './looks/index.js';

// 記録の種類。name が空のものは使わない（設定画面で名前をつけると現れる）。
// color=画面の色、bar=グラフの色（色覚の違いがあっても見分けられる組み合わせ）、field=Obsidianの項目名
export const BASE_KINDS = {
  study: { name: '勉強', color: '#6fdcff', bar: '#22a5c9', hint: '何を勉強する？', field: 'study_min' },
  read: { name: '読書', color: '#d59bff', bar: '#8b54e8', hint: '本のタイトル', field: 'read_min' },
  work: { name: '作業', color: '#ffcf7a', bar: '#cc8a1c', hint: '何をする？', field: 'work_min' },
  move: { name: '', color: '#ff9fbd', bar: '#d14f7a', hint: '何をした？', field: 'move_min' },
};
for (const k in LOOK.kinds) Object.assign(BASE_KINDS[k], LOOK.kinds[k]);   // 見た目ごとの色
export const OTHER = { name: 'そのほか', color: '#b3c0e6', bar: '#7f8cb8', hint: '', field: 'other_min' };

// こいしとの仲：合計時間がここに届くと呼び名が変わり、せりふ（lines.js の key）が増える
export const BONDS = [
  { hours: 0, name: '通りすがり' },
  { hours: 5, name: '顔なじみ', key: 'bond1' },
  { hours: 20, name: '遊び友達', key: 'bond2' },
  { hours: 50, name: '内緒の仲', key: 'bond3' },
  { hours: 100, name: '親友', key: 'bond4' },
];

// 季節：[月の一覧, 名前, 舞うもの, せりふの key]。舞うものの見た目は style.css の「季節」
export const SEASONS = [
  [[3, 4, 5], '春', 'petal', 'spring'],
  [[6, 7, 8], '夏', 'firefly', 'summer'],
  [[9, 10, 11], '秋', 'leaf', 'autumn'],
  [[12, 1, 2], '冬', 'snow', 'winter'],
];
// 特別な日：'月-日' → せりふの key
export const DAYS = {
  '1-1': 'newyear', '1-2': 'newyear', '1-3': 'newyear', '2-3': 'setsubun', '2-14': 'valentine', '3-3': 'hina', '5-14': 'koishiday',
  '7-7': 'tanabata', '10-31': 'halloween', '12-24': 'xmas', '12-25': 'xmas', '12-31': 'yearend',
};

export const WINDOW = { dayFull: 120, petalMin: 120 };   // バラ窓：1日の花びらが満ちる分数／内側の花びら1枚ぶんの分数
export const BACKUP = { days: 30, sessions: 10 };        // これだけ日が空き、記録がたまったら書き出しを促す
// 予定：何日先まで見せるか／何日前まで控えるか／Googleから取り直す間隔（分）／待つ秒数／終わったことの表示数
export const PLAN = { ahead: 30, back: 7, fresh: 10, timeout: 25, doneShown: 20 };
export const REVIEW_PATH = 'diary/review/{Y}/{P}.md';     // ふりかえりの保存先。{Y}=年、{P}=期間
export const RECENT_TITLES = 6;                           // はじめる窓に出す、最近の題名の数
