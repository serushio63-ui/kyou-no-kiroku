# 今日の記録

iPhoneのホーム画面に置いて使う記録アプリ。タイマーで勉強・読書・作業を測ると自動で記録され、
1日1回、Advanced URI 経由で Obsidian の `diary/log/YYYY/YYYY-MM-DD.md` に丸ごと上書きで書き込む。

- 記録はiPhoneの中と Obsidian にだけ保存され、このリポジトリには載らない
- 必要なもの：Obsidian の Advanced URI プラグイン
- 朝4時までは前の日の記録として扱う

## 直すときの場所
| ファイル | 役割 |
|---|---|
| `js/lines.js` | せりふ（1行足すだけで増える） |
| `js/store.js` | 保存、日付、記録の種類（`KINDS`） |
| `js/obsidian.js` | Obsidianに書き込む中身 |
| `js/review.js` | ふりかえり（週・月の集計とグラフ） |
| `js/moon.js` | 月の満ち欠けの計算 |
| `js/character.js` | 表情の組み合わせ（`FACES`）と着せ替え |
| `js/rose.js` | タイマーのバラ窓 |
| `js/app.js` | 画面の動き |
| `css/style.css` | 見た目、ポーズ（`#chara.〇〇`） |

## 着せ替えファイル
キャラクターの絵は公開リポジトリに置かず、設定画面から `.json` を読み込んで端末内に保存する。
形式は `checkPack`（`js/character.js`）を参照。`scenes.timer`（タイマー中）と `scenes.done`（記録できた時）の一枚絵は無くても動く。

キャラクターは東方Projectの古明地こいしをもとにした非公式の二次創作です。

## デイリーノートのテンプレート
`templates/daily-note.md` を Obsidian のテンプレートフォルダに置き、
「設定 → デイリーノート → テンプレートファイルの場所」に指定する（Obsidian標準のテンプレート機能の書き方）。
