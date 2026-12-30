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
// 端末どうしの同期：wait=書いてから送るまで、every=開いている間の見直し、retry=失敗した後（秒）、warn=止まったと知らせるまで（時間）
export const SYNC = { wait: 5, every: 120, retry: 600, warn: 24 };
export const PLAN = { ahead: 30, back: 7, fresh: 10, timeout: 25, doneShown: 20 };
// ニュース：取得元 [分野, 出どころ, RSS]。分野ごとに1本ずつ順に選ぶので、並びが流れる順になる。芸能とスポーツは取りに行かない
// fresh=取り直す間隔（分）、max=本数、old=これより古い記事は出さない（時間）、keep=取れない時に前の控えを見せる長さ（時間）、speed=流れる速さ（1秒に何px）
// block=見出しにあれば出さない言葉（一般のニュースに混ざる芸能の話題など）
export const NEWS = {
  fresh: 60, max: 10, old: 36, keep: 12, speed: 45,
  feeds: [
    ['政治', 'NHK', 'https://news.web.nhk/n-data/conf/na/rss/cat4.xml'],
    ['国際', 'NHK', 'https://news.web.nhk/n-data/conf/na/rss/cat6.xml'], ['国際', 'Yahoo!ニュース', 'https://news.yahoo.co.jp/rss/topics/world.xml'],
    ['経済', 'NHK', 'https://news.web.nhk/n-data/conf/na/rss/cat5.xml'], ['経済', 'Yahoo!ニュース', 'https://news.yahoo.co.jp/rss/topics/business.xml'],
    ['社会', 'NHK', 'https://news.web.nhk/n-data/conf/na/rss/cat1.xml'], ['社会', 'Yahoo!ニュース', 'https://news.yahoo.co.jp/rss/topics/domestic.xml'],
    ['科学', 'NHK', 'https://news.web.nhk/n-data/conf/na/rss/cat3.xml'], ['科学', 'Yahoo!ニュース', 'https://news.yahoo.co.jp/rss/topics/science.xml'],
  ],
  block: ['芸能', '俳優', '女優', '声優', 'アイドル', 'タレント', '芸人', 'お笑い', '歌手', 'グラビア', 'ジャニーズ', 'YouTuber', 'ユーチューバー', 'インフルエンサー', '楽曲', '写真集', '熱愛', '不倫', '真剣交際', '交際宣言', '破局', '紅白', 'M-1', 'ドラマ', 'バラエティ', 'わいせつ', '盗撮', '風俗', '動静'],
};
// 気分：[月の形（0=新月、180=満月）, 読み上げる言葉]。1から順
export const MOODS = [[20, 'よくない'], [60, 'いまひとつ'], [90, 'ふつう'], [125, '良い'], [180, 'とても良い']];
// タグ：分け方ごとの、入力欄の見本と、最初から出す候補。shown=出す候補の数（よく使う順）
export const TAGS = {
  shown: 14,
  groups: {
    人: { hint: '名前か関係（山田さん、友達）', base: [] },
    場所: { hint: '地名や店の名前（図書館）', base: [] },
    内容: { hint: 'そのほか（趣味/写真）', base: ['仕事', '出張', '勉強', '家族', '育児', '外食', '買い物', '体調'] },
  },
};
// 日記の前の文：1日に控える数／控えを持つ日数／これだけ文字が減ったら控える／手が止まったとみなす長さ（ミリ秒）
export const NOTE_LOG = { each: 6, days: 14, lost: 20, pause: 3000 };
// 日記の写真：長い辺の大きさ（px）／JPEGの画質／1日の枚数／小さくした写真を端末に残す日数／保管庫での置き場所（案内に出す）／保存に使うショートカットの名前
export const PHOTO = { side: 1280, quality: 0.6, max: 10, keep: 30, place: 'Obsidian → secretary → diary → photos', cut: '日記の写真' };
// お酒：種類／前に飲んだ銘柄の候補の数／1杯1ファイルの保存先（{D}=日付、{N}=銘柄）
export const DRINK = { types: ['ワイン', '日本酒', 'ビール', '焼酎', 'ウイスキー', 'カクテル', 'ほか'], shown: 5, path: 'logs/drinks/{D} {N}.md' };
export const BOOK = { status: ['読書中', '読了', '中断'], path: 'reading/{N}.md' };   // 読書ノート：状態の名前／1冊1ファイルの保存先（{N}=書名）
export const MUSIC = 'https://music.youtube.com/';        // 音楽のリンクを決めていない種類で開く所
export const KINDLE = 'kindle://home';                    // Kindleのアプリ（アプリが要る）
export const X_LINK = 'twitter://timeline';               // Xのアプリのタイムライン（アプリが要る）
// 弁理士アプリ：開き先と、開くのに使うショートカットの名前／受け取った記録の題名、見直す間隔と失敗した後の間隔（秒）、受け取りの控えの数
export const PATENT = { url: 'https://serushio63-ui.github.io/benrishi-tanto/', cut: '弁理士アプリを開く' };
export const FEED = { title: '弁理士 短答', every: 120, retry: 600, keep: 60 };
export const REVIEW_PATH = 'diary/review/{Y}/{P}.md';     // ふりかえりの保存先。{Y}=年、{P}=期間
export const RECENT_TITLES = 6;                           // はじめる窓に出す、最近の題名の数
