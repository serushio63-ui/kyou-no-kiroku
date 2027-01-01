# 今日の記録：直すときの案内

iPhone用の記録アプリ。ビルド無しの静的ページ（ES modules）。GitHub Pages が `main` を配信するので、`main` への push は公開と同じ。
**まず下の表で直す場所を決め、そのファイルだけ読む。全体を読み直さない。**

| 頼まれごと | 直す場所 |
|---|---|
| せりふを足す・直す（こいし） | `js/lines.js` の該当する key に1行 |
| 見た目（こいし／かすみ）ごとの言葉・呼び名・種類の色・絵の並べ方 | `js/looks/〇〇.js`。増やす時は `js/looks/index.js` に1行と、`index.html` 先頭の切り替え |
| かすみのせりふ | `js/looks/kasumi-lines.js`（key は `js/lines.js` とそろえる） |
| かすみの服装（季節の割り当て、選ぶ小窓、カットイン） | `js/looks/kasumi.js`。服の絵は着せ替えファイルの `outfits`（`id,name,faces,figure`。右の立ち絵はいつも全身で、`figure` を持つ制服と怪盗服だけ。左の顔は服装で変わる）、動く絵の服（`js/clips.js` の `WEAR`）も同じ小窓に並び、選んだ服がいつも優先。カットインは `cuts`（`start,goal,done`）、作業中の絵は `timer`、記録できた時の決め絵は `clear`（どちらも無ければ立ち絵） |
| 持ちこみの見た目（名前・せりふ・絵を着せ替えファイルから受け取る） | `js/looks/own.js`（ファイルの形は先頭の説明）と `css/own.css`。中の言葉や絵を変えるのは、リポジトリではなく着せ替えファイルのほう |
| BGMと声（場面、鳴らし方、設定） | `js/sound.js` の `BGM` と `VOICE`。音声ファイルは端末にだけ置く |
| 音楽を流してはじめる（リンクの設定、開き方） | `js/features/music.js`。最初に開く所は `js/config.js` の `MUSIC` |
| Kindleを開く（読書を始める時、読書のタイマー中） | `js/features/kindle.js` と `js/config.js` の `KINDLE`。ひと休み中は出さない（時間が進まないため） |
| ホームのXのアイコン（形、開き先） | `js/features/x.js` と `js/config.js` の `X_LINK`。枠の見た目は各 css の `.xlink`。ホームにはいつも出し、タイマー中は、ひと休みの間も出さない（利用者の希望） |
| 声の字幕（声が鳴る時の吹き出しの文字） | `js/sound.js` の `caps` と `js/app.js` の `say`。文字は端末に読み込む `voice-lines.json`（`{format:'kiroku-captions', lines:{'voice-tap-1':'…'}}`）で、リポジトリに入れない |
| せりふの折り返し | `js/ui.js` の `put`（言葉の区切りでだけ折る）。せりふを出す時は `textContent` でなく `put` を使う |
| 月・曜日・暮らしのせりふ（かすみ） | `kasumi-lines.js` の `m1`〜`m12`・`w0`〜`w6`・`life`。混ぜるのは `js/features/season.js` |
| 動く絵（左の顔の待機・話し中、場面のカットイン、まとめて読み込み） | `js/clips.js` の `CLIP`。顔は `LOOK.art.bust` のある見た目（かすみ）だけ。透明なWebPは `.bust.cut`（肩まで出す）。服ちがいは `WEAR` に足し、ファイル名は `clip-idle-<服>.webp`。ファイルは端末にだけ置く |
| 作業中の動画 | `js/movie.js`。動画ファイルも端末にだけ置く |
| 朝・昼・夕方の街の色（かすみ） | `css/kasumi.css` の `--sky`。時間の区切りは `js/looks/kasumi.js` の `home()` |
| 横画面 | `css/style.css` と `css/kasumi.css` の末尾の `orientation:landscape` |
| かすみの大きさ・位置・色 | `css/kasumi.css`（`style.css` の上に重なる） |
| 数字・名前・色・日付（種類、仲の段階、季節、行事、保存先） | `js/config.js` |
| 機能を足す・外す | `js/features/〇〇.js` を1つ作り、`js/features/index.js` に1行。差し込み口の説明も index.js の先頭にある |
| ある機能の中身 | `js/features/` の同じ名前のファイル |
| 日記の聞き取り（質問、順番、記録から入れる文） | `js/features/talk.js`。質問の言葉は `js/lines.js` と `js/looks/kasumi-lines.js` の `talk〇〇`（持ちこみには無くてよい。ふつうの言葉で聞く） |
| 気分とタグを押す所 | `js/features/mood.js`。候補の言葉と月の形は `js/config.js` の `TAGS` と `MOODS` |
| 前の文の控え（いつ控えるか、数） | `js/diary.js` の `typed` と `keep`、`js/config.js` の `NOTE_LOG`。画面は `js/features/keep.js` |
| 日記の写真（縮小、保存、リンク） | `js/features/photo.js`。大きさ・画質・枚数・置き場所は `js/config.js` の `PHOTO`。写真は送信リンクで運べないので、iPhoneのショートカット（`S.photoCut`。写真のzipをBase64にしてクリップボードで渡す。`js/zip.js`）か、共有の「ファイルに保存」で保管庫に入れ、ノートには `![[名前]]` だけを書く（`js/obsidian.js`）。`diary/images` は夜の自動処理の置き場所なので使わない |
| 読書ノート（読み終えた、本棚、ノートの形、送り方） | 画面は `js/features/book.js`、まとめ方とノートの中身は `js/books.js`、保存先は `js/config.js` の `BOOK`。利用者のノートを上書きしない（初回は `new`、次からは `append`） |
| お酒の下調べ（銘柄・URL・ラベルの文字から産地や品種を埋める） | `js/liquor.js`。ビール・焼酎・ウイスキー・ワインの表と、ワインの産地から品種を引く表もここ。日本酒は `js/sake.js`（さけのわデータを加工した物。**使う画面には出典とリンクを必ず出す**）。ページは `js/gcal.js` の `feeds` で取る。表に書くのは決まっている事だけにする |
| ワインの一覧（10万本。シリーズ・色・産地・品種・味わい・料理） | `js/wines.js` が探す。中身の `js/wines.txt` は手で直さず、`python -I tools/wine.py <X-Winesのcsv>` で作る（日本語名は `tools/wine-names.txt`、有名な生産者のカタカナは `js/wines.js` の `ALIAS`）。出典のX-Wines（CC0）へのリンクを、使う画面に出す。**店の商品一覧や紹介文は入れない**（規約で複製・配布が禁止）。香りは品種の一般論で、`js/liquor.js` の `AROMA` |
| お酒の記録（入力、集計、ノートの形） | 画面は `js/features/drink.js`、計算とノートの中身は `js/drinks.js`、種類と保存先は `js/config.js` の `DRINK`。記録は `S.drinks` |
| 日記の文章の形（気分・タグ・見出しの読み書き） | `js/diary.js` |
| ニュース（取得元、除く言葉、本数、速さ） | `js/config.js` の `NEWS`。選び方は `js/news.js`、帯と一覧は `js/features/news.js`。取ってくるのは `js/gcal.js` のスクリプト（取得元を変えるだけなら貼り直しは要らない） |
| ふりかえりの集計・グラフ | `js/review.js` |
| Obsidianに書く日々の中身、上書き・追記 | `js/obsidian.js` |
| 予定とやること（画面と小窓） | `js/plan.js`。ホームに出す分は `js/features/plan.js` |
| Googleカレンダーとの受け渡し | `js/gcal.js`（利用者のGoogleに置くスクリプトも中にある。変えた時は、利用者に貼り直しとデプロイし直しを頼む）。合言葉は端末が作り、`ready` の実行から60分だけ、最初の1台を登録する。合言葉入りの前の形のスクリプトも使える |
| 端末どうしの同期 | 通信と時機は `js/sync.js`、2台分のまとめ方（ぶつかった時の決まり、端末ごとに別でよい項目）は `js/merge.js`、画面は `js/features/sync.js`、間隔は `js/config.js` の `SYNC`。置き場所は利用者のGoogleドライブの1ファイルで、読み書きは `js/gcal.js` のスクリプト。`S` に項目を足すと自動で同期されるので、端末ごとに別にしたい物は `OWN` に、`id` のある並びは `LISTS` に足す |
| 弁理士アプリ（benrishi-tanto）から勉強時間を受け取る | 受け取りと数え方は `js/feed.js`（1日1件、id は `benrishi-日付`。タイマーとの重なりを引く）、設定の画面は `js/features/patent.js`、間隔は `js/config.js` の `FEED`。開くボタンは置かない（iPhoneでは学習記録が別の画面になる。実機で確認済み）。預かる所は `js/gcal.js` のスクリプトの `put`・`take`・`door`。`put` の `from` は `study` と、これから使う `health` |
| 残り時間の円（めやすのあるタイマー。1周の長さ、扇、目盛り） | `js/features/dial.js`。置き場所と色は各 css の `#dial`、中央の軸の大きさは見た目の `knob`（無ければ中央に時間の文字を置く）。「あと」と残りの数字は `js/app.js` の `tick` |
| めやすの時間（並びと、分の手入力） | 並びは `index.html` の `#goal`、手入力は `js/app.js` の `goalMin` と `setGoal` |
| 録音を文字起こしして、同じ日のノートに入れる（Windowsのパソコン側） | `tools/voice/`。中身は `core.py`（取り込み、Whisper、Claude Codeでのまとめ、ノート）、窓は `app.py`、入れ方は `setup.bat`。アプリが丸ごと上書きして消えるので、パソコン側が目印 `%%録音ここから…%%` の間だけを入れ直す。目印の形は変えない（前に入れた段落を見つけられなくなる）。部品の版は `setup.bat` で固定（av は16以降だと動かない恐れ。19で失敗を確認）。テストは `python3 tests/voice_test.py` |
| 天気と位置情報 | `js/weather.js`。場所は端末の `kiroku-place` にだけ控え、同期にもバックアップにもリポジトリにも入れない。自動の取得は控えだけを使い、許可を聞くのは押した時だけ（iPhoneは開くたびに聞き直すため） |
| 大きさ・位置・色 | `css/style.css`（見出しコメントで検索） |
| 起動の速さ、圏外、新しい版への入れ替え | `sw.js`（端末の控えからすぐ開き、新しい版は裏でひとそろい集めてから入れ替える。ファイルの一覧は無く、`index.html` から読み込みをたどるので、足す時に書く物は無い）と `js/app.js` の「起動」。絵・動く絵・音はホームを出した後に読む。起動の途中に `await` を足してホームを待たせない。テストは `tests/boot.tests.js` |
| 画面の流れ、タイマー、きろく、設定 | `js/app.js`（`/* ---- 〇〇 ---- */` で検索） |
| 絵、表情、一枚絵 | `js/character.js` |

利用者が設定画面だけで変えられるもの：種類の名前（4つまで）、週の目標、自分のせりふ、各機能のオン・オフ。

## 守ること
- Googleの合言葉とURLは `kiroku-gcal` に別に置き、バックアップにもリポジトリにも入れない。
- 記録は端末の `localStorage`（`kiroku-v2`）が元で、同期を使う時だけ利用者のGoogleドライブにも写しがある。同期で入れ替わるので、`S` の中の物を画面を越えて持ち続けない（小窓が開いている間は入れ替わらない）。項目を増やす時は `store.js` の `blank()` に初期値を足す。既存の項目の形や名前は変えない。種類の key（study など）も変えない。
- キャラクターの絵と音声はリポジトリに入れない（公開のため）。着せ替えファイルとして端末に読み込む。
- 日記は `days[日付].note` に1本の文章で入れる。形を読み書きするのは `js/diary.js` だけ。機能から日記を入れ替える時は `api.note` を使い、本文が変わるなら先に `keep` で控える。知らない見出しや書き方は、そのまま残す。
- 利用者の文字は `textContent` で入れる（`innerHTML` を使わない）。
- 記録の日付は `today()`（朝4時までは前の日）と `shift()` を使う。ホームに見せる日付・天気・月・行事だけは `realDay()`（本当の日付）。
- ホームは絵と情報が主役。常に出るボタンや文字を増やさず、入力は押した時だけ出す。押す所は高さ44px以上、入力欄の文字は16px以上（iOSの拡大防止）。
- せりふは、前置きなしで意味が通ること。一人称「私」、無邪気で丁寧め、ときどき毒舌。
- 持ちこみの見た目は、キャラクターの名前・せりふ・絵をリポジトリ（コミットの説明やテストも含む）に書かない。
- 見た目は3つ。利用者が主に使うのは「かすみ」なので、作るのも画面写真で見るのも、かすみだけでよい（2026-12-31、利用者の希望）。できるだけ `kasumi` の付くファイルで済ませ、共通のファイルを変えた時は、ほかの2つはテストが通ることだけ確かめる。こいしと持ちこみには、溜まってから利用者の頼みでまとめて広げる。
  - まだ広げていない変更：なし（かすみだけに入れたら、ここに1行ずつ足す）
- グラフの色は `config.js` の `bar` を使う（色覚の違いを確認済みの組み合わせ）。

## 確かめ方
- `node tests/unit.mjs`（月、せりふ、追記、くり返し、Googleのスクリプト）と `node tests/app.test.js`（画面）
- 速く全部：`for i in 1 2 3; do PART=$i/3 node tests/app.test.js & done; wait`（約40秒）。日記を書く所のテストは `tests/diary.tests.js`
- 一部だけ：`node tests/app.test.js 目標`　画面写真：`SHOT=<フォルダ>` を前につける
