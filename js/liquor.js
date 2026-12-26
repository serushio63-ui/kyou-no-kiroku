// お酒の下調べ：銘柄や、貼った文字・商品ページから、造り手・産地・品種・造り・年を埋める。画面は js/features/drink.js
// 表に書くのは決まっている事だけ。ボルドーのように造り手で品種が変わる物は、品種を空けておく
import { DRINK } from './config.js';
import { connected, feeds } from './gcal.js';
export const PARTS = [['series', 'シリーズ・キュヴェ'], ['maker', '造り手（生産者・蔵・醸造所）'], ['color', '色'], ['area', '産地'], ['grape', '品種・原料'], ['style', '造り・味わい'], ['year', '年（ヴィンテージ）'], ['aroma', '香りのイメージ'], ['food', '合う料理']];
export const COLORS = ['赤', '白', '泡', 'ロゼ', 'オレンジ', '甘口', '酒精強化'];
const TINT = { スパークリング: ['泡', ''], 微発泡: ['泡', '微発泡'], '微発泡・甘口': ['泡', '微発泡・甘口'], '貴腐・甘口': ['甘口', '貴腐'], 新酒: ['', '新酒'], 赤: ['赤', ''], 白: ['白', ''], 酒精強化: ['酒精強化', ''] };
// 全角・半角、空白、中黒、アクセント、ヴ/ブの違いをならす
const norm = s => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFKC').toLowerCase().replace(/ヴァ/g, 'バ').replace(/ヴィ/g, 'ビ').replace(/ヴェ/g, 'ベ').replace(/ヴォ/g, 'ボ').replace(/ヴ/g, 'ブ').replace(/[\s・･=＝\-‐–—'’`.,、。「」『』()]/g, '');
const table = (s, type) => s.trim().split('\n').map(l => { const [keys, maker, area, grape, style] = l.split('|').map(x => x.trim()), k = keys.split('/'); const [color, how] = type === 'ワイン' && TINT[style] || ['', style]; return { name: k[0], keys: k.map(norm), type, maker, area, grape, style: how, color }; });
// 名前/別名|造り手|産地|品種・原料|造り
const LIST = [...table(`
アサヒスーパードライ/スーパードライ/super dry|アサヒビール|日本||ラガー
アサヒ生ビール/マルエフ|アサヒビール|日本||ラガー
キリン一番搾り/一番搾り|キリンビール|日本||ラガー
キリンラガー/キリンクラシックラガー|キリンビール|日本||ラガー
ハートランド|キリンビール|日本||ピルスナー
スプリングバレー/spring valley|キリンビール|日本||
サッポロ黒ラベル/黒ラベル|サッポロビール|日本||ラガー
サッポロラガー/赤星|サッポロビール|日本||ラガー
サッポロクラシック|サッポロビール|北海道||ラガー
ヱビスビール/エビスビール/ヱビス/エビス/yebisu|サッポロビール|日本||ラガー
ザ・プレミアム・モルツ/プレミアムモルツ/プレモル|サントリー|日本||ピルスナー
オリオン ザ・ドラフト/オリオンビール/オリオンドラフト|オリオンビール|沖縄県||ラガー
よなよなエール/よなよな|ヤッホーブルーイング|長野県||アメリカンペールエール
インドの青鬼|ヤッホーブルーイング|長野県||IPA
水曜日のネコ|ヤッホーブルーイング|長野県||ベルジャンホワイトエール
東京ブラック|ヤッホーブルーイング|長野県||ポーター
僕ビール君ビール|ヤッホーブルーイング|長野県||セゾン
COEDO 瑠璃/コエド瑠璃|コエドブルワリー|埼玉県||ピルスナー
COEDO 伽羅/コエド伽羅|コエドブルワリー|埼玉県||インディアペールラガー
COEDO 漆黒/コエド漆黒|コエドブルワリー|埼玉県||黒ビール
COEDO 白/コエド白|コエドブルワリー|埼玉県|小麦|ヘーフェヴァイツェン
COEDO 紅赤/コエド紅赤|コエドブルワリー|埼玉県|さつまいも|アンバーラガー
COEDO 毬花/コエド毬花|コエドブルワリー|埼玉県||セッションIPA
COEDO/コエドビール|コエドブルワリー|埼玉県||
常陸野ネストビール ホワイトエール/常陸野ネストホワイトエール|木内酒造|茨城県|小麦|ベルジャンホワイトエール
常陸野ネストビール/常陸野ネスト|木内酒造|茨城県||
箕面ビール/minoh beer|箕面ビール|大阪府||
志賀高原ビール|玉村本店|長野県||
伊勢角屋麦酒/伊勢角屋|伊勢角屋麦酒|三重県||
京都醸造|京都醸造|京都府||
ベアレン|ベアレン醸造所|岩手県||
いわて蔵ビール|世嬉の一酒造|岩手県||
スワンレイクビール/スワンレイク|スワンレイクビール|新潟県||
エチゴビール|エチゴビール|新潟県||
ベアードビール/ベアード|ベアードブルーイング|静岡県||
湘南ビール|熊澤酒造|神奈川県||
サンクトガーレン|サンクトガーレン|神奈川県||
富士桜高原麦酒|富士桜高原麦酒|山梨県||
うちゅうブルーイング/uchu brewing|うちゅうブルーイング|山梨県||
ウエストコーストブルーイング/west coast brewing|West Coast Brewing|静岡県||
オラホビール|オラホビール|長野県||
大山Gビール|大山Gビール|鳥取県||
ひでじビール|宮崎ひでじビール|宮崎県||
ギネス/guinness|ギネス|アイルランド||スタウト
キルケニー/kilkenny|ギネス|アイルランド||レッドエール
ハイネケン/heineken|ハイネケン|オランダ||ラガー
カールスバーグ/carlsberg|カールスバーグ|デンマーク||ラガー
バドワイザー/budweiser|アンハイザー・ブッシュ|アメリカ||ラガー
コロナ・エキストラ/コロナビール/corona extra|グルポ・モデロ|メキシコ||ラガー
ヒューガルデン/hoegaarden|ヒューガルデン|ベルギー|小麦|ベルジャンホワイトエール
ヴェデット・エクストラ・ホワイト/vedett extra white|デュベル・モルトガット|ベルギー|小麦|ベルジャンホワイトエール
デュベル/duvel|デュベル・モルトガット|ベルギー||ゴールデンエール
シメイ/chimay|スクールモン修道院|ベルギー||トラピストビール
オルヴァル/orval|オルヴァル修道院|ベルギー||トラピストビール
ロシュフォール/rochefort|サン・レミ修道院|ベルギー||トラピストビール
ウェストマール/westmalle|ウェストマール修道院|ベルギー||トラピストビール
レフ・ブロンド/レフブラウン/leffe|レフ|ベルギー||アビイビール
ステラ・アルトワ/stella artois|ステラ・アルトワ|ベルギー||ピルスナー
リンデマンス/lindemans|リンデマンス|ベルギー||ランビック
パンクIPA/punk ipa|ブリュードッグ|イギリス スコットランド||IPA
ブリュードッグ/brewdog|ブリュードッグ|イギリス スコットランド||
ピルスナーウルケル/pilsner urquell|プルゼニュスキー・プラズドロイ|チェコ||ピルスナー
エルディンガー/erdinger|エルディンガー|ドイツ バイエルン|小麦|ヴァイツェン
パウラーナー/paulaner|パウラーナー|ドイツ ミュンヘン||
シンハー/singha|ブンロート|タイ||ラガー
青島ビール/チンタオ/tsingtao|青島啤酒|中国||ラガー
`, 'ビール'), ...table(`
黒霧島|霧島酒造|宮崎県|芋|本格焼酎
赤霧島|霧島酒造|宮崎県|芋（ムラサキマサリ）|本格焼酎
白霧島|霧島酒造|宮崎県|芋|本格焼酎
茜霧島|霧島酒造|宮崎県|芋|本格焼酎
魔王|白玉醸造|鹿児島県|芋|本格焼酎
森伊蔵|森伊蔵酒造|鹿児島県|芋|本格焼酎
村尾|村尾酒造|鹿児島県|芋|本格焼酎
佐藤 黒/佐藤黒麹|佐藤酒造|鹿児島県|芋|黒麹
佐藤 白/佐藤白麹|佐藤酒造|鹿児島県|芋|白麹
富乃宝山|西酒造|鹿児島県|芋|黄麹
吉兆宝山|西酒造|鹿児島県|芋|黒麹
三岳|三岳酒造|鹿児島県 屋久島|芋|本格焼酎
さつま白波|薩摩酒造|鹿児島県|芋|本格焼酎
いいちこ|三和酒類|大分県|麦|本格焼酎
二階堂|二階堂酒造|大分県|麦|本格焼酎
兼八|四ッ谷酒造|大分県|麦|本格焼酎
百年の孤独|黒木本店|宮崎県|麦|樽貯蔵
中々|黒木本店|宮崎県|麦|本格焼酎
鳥飼|鳥飼酒造|熊本県|米|本格焼酎
白岳しろ/白岳|高橋酒造|熊本県|米|球磨焼酎
れんと|奄美大島開運酒造|鹿児島県 奄美大島|黒糖|本格焼酎
残波|比嘉酒造|沖縄県|米|泡盛
瑞泉|瑞泉酒造|沖縄県|米|泡盛
`, '焼酎'), ...table(`
山崎|サントリー|大阪府|モルト|シングルモルト
白州|サントリー|山梨県|モルト|シングルモルト
知多|サントリー|愛知県|グレーン|シングルグレーン
響|サントリー|日本||ブレンデッド
サントリー角瓶/角瓶/角ハイボール|サントリー|日本||ブレンデッド
余市|ニッカウヰスキー|北海道|モルト|シングルモルト
宮城峡|ニッカウヰスキー|宮城県|モルト|シングルモルト
竹鶴|ニッカウヰスキー|日本|モルト|ブレンデッドモルト
ブラックニッカ|ニッカウヰスキー|日本||ブレンデッド
イチローズモルト/ichiros malt|ベンチャーウイスキー|埼玉県||
マッカラン/macallan|マッカラン|スコットランド スペイサイド|モルト|シングルモルト
グレンフィディック/glenfiddich|グレンフィディック|スコットランド スペイサイド|モルト|シングルモルト
ザ・グレンリベット/グレンリベット/glenlivet|グレンリベット|スコットランド スペイサイド|モルト|シングルモルト
グレンモーレンジィ/グレンモーレンジ/glenmorangie|グレンモーレンジィ|スコットランド ハイランド|モルト|シングルモルト
ボウモア/bowmore|ボウモア|スコットランド アイラ島|モルト|シングルモルト
ラフロイグ/laphroaig|ラフロイグ|スコットランド アイラ島|モルト|シングルモルト
アードベッグ/ardbeg|アードベッグ|スコットランド アイラ島|モルト|シングルモルト
ラガヴーリン/lagavulin|ラガヴーリン|スコットランド アイラ島|モルト|シングルモルト
タリスカー/talisker|タリスカー|スコットランド スカイ島|モルト|シングルモルト
ジョニーウォーカー/johnnie walker|ジョニーウォーカー|スコットランド||ブレンデッド
シーバスリーガル/chivas regal|シーバス・ブラザーズ|スコットランド||ブレンデッド
バランタイン/ballantines|バランタイン|スコットランド||ブレンデッド
ジャックダニエル/jack daniels|ジャックダニエル|アメリカ テネシー州||テネシーウイスキー
メーカーズマーク/makers mark|メーカーズマーク|アメリカ ケンタッキー州||バーボン
ジムビーム/jim beam|ジムビーム|アメリカ ケンタッキー州||バーボン
ワイルドターキー/wild turkey|ワイルドターキー|アメリカ ケンタッキー州||バーボン
フォアローゼズ/four roses|フォアローゼズ|アメリカ ケンタッキー州||バーボン
ジェムソン/jameson|ジェムソン|アイルランド||アイリッシュ
`, 'ウイスキー'), ...table(`
オーパス・ワン/opus one|オーパス・ワン・ワイナリー|アメリカ カリフォルニア ナパ・ヴァレー|カベルネ・ソーヴィニヨン主体|赤
シャトー・モンペラ/モンペラ/mont perat|デスパーニュ|フランス ボルドー||
シャトー・マルゴー/chateau margaux|シャトー・マルゴー|フランス ボルドー マルゴー||
シャトー・ラトゥール/chateau latour|シャトー・ラトゥール|フランス ボルドー ポイヤック||赤
ムートン・ロートシルト/mouton rothschild|シャトー・ムートン・ロートシルト|フランス ボルドー ポイヤック||
ラフィット・ロートシルト/lafite rothschild|シャトー・ラフィット・ロートシルト|フランス ボルドー ポイヤック||赤
シャトー・メルシャン/chateau mercian|シャトー・メルシャン|日本||
グレイス甲州/グレイスワイン/grace wine|中央葡萄酒|日本 山梨県||
コノスル/cono sur|コノスル|チリ||
カッシェロ・デル・ディアブロ/カッシェロデルディアブロ/casillero del diablo|コンチャ・イ・トロ|チリ||
アルマヴィーヴァ/almaviva|アルマヴィーヴァ|チリ マイポ・ヴァレー|カベルネ・ソーヴィニヨン主体|赤
モンテス・アルファ/montes alpha|モンテス|チリ||
アルパカ ワイン/サンタ・ヘレナ・アルパカ/santa helena alpaca|サンタ・ヘレナ|チリ||
イエローテイル/yellow tail|カセラ|オーストラリア||
ペンフォールズ/penfolds|ペンフォールズ|オーストラリア||
クラウディー・ベイ/cloudy bay|クラウディー・ベイ|ニュージーランド マールボロ||
モエ・エ・シャンドン/モエシャンドン/moet chandon|モエ・エ・シャンドン|フランス シャンパーニュ||スパークリング
ドン・ペリニヨン/ドンペリ/dom perignon|モエ・エ・シャンドン|フランス シャンパーニュ||スパークリング
ヴーヴ・クリコ/veuve clicquot|ヴーヴ・クリコ|フランス シャンパーニュ||スパークリング
サッシカイア/sassicaia|テヌータ・サン・グイド|イタリア トスカーナ ボルゲリ|カベルネ・ソーヴィニヨン主体|赤
ティニャネロ/tignanello|アンティノリ|イタリア トスカーナ|サンジョヴェーゼ主体|赤
`, 'ワイン')];
// 産地の名前/別名|国と地方|その名前なら決まっている品種|色など。くわしい物を先に
const PLACE = table(`
シャブリ/chablis||フランス ブルゴーニュ シャブリ|シャルドネ|白
ボジョレー・ヌーヴォー/ボージョレ・ヌーヴォー/beaujolais nouveau||フランス ボジョレー|ガメイ|新酒
ボジョレー/ボージョレ/beaujolais||フランス ボジョレー||
ジュヴレ・シャンベルタン/gevrey chambertin||フランス ブルゴーニュ ジュヴレ・シャンベルタン|ピノ・ノワール|赤
シャンボール・ミュジニー/chambolle musigny||フランス ブルゴーニュ シャンボール・ミュジニー|ピノ・ノワール|赤
ヴォーヌ・ロマネ/vosne romanee||フランス ブルゴーニュ ヴォーヌ・ロマネ|ピノ・ノワール|赤
ポマール/pommard||フランス ブルゴーニュ ポマール|ピノ・ノワール|赤
ムルソー/meursault||フランス ブルゴーニュ ムルソー||
ピュリニー・モンラッシェ/puligny montrachet||フランス ブルゴーニュ ピュリニー・モンラッシェ||
ブルゴーニュ/bourgogne/burgundy||フランス ブルゴーニュ||
サン・テミリオン/saint emilion/st emilion||フランス ボルドー サン・テミリオン||赤
ポムロール/pomerol||フランス ボルドー ポムロール||赤
ポイヤック/pauillac||フランス ボルドー ポイヤック||赤
サン・ジュリアン/saint julien||フランス ボルドー サン・ジュリアン||赤
サン・テステフ/saint estephe||フランス ボルドー サン・テステフ||赤
マルゴー/margaux||フランス ボルドー マルゴー||
オー・メドック/haut medoc||フランス ボルドー オー・メドック||赤
ソーテルヌ/sauternes||フランス ボルドー ソーテルヌ||貴腐・甘口
ボルドー/bordeaux||フランス ボルドー||
シャンパーニュ/シャンパン/champagne||フランス シャンパーニュ||スパークリング
アルザス/alsace||フランス アルザス||
サンセール/sancerre||フランス ロワール サンセール||
プイィ・フュメ/pouilly fume||フランス ロワール プイィ・フュメ|ソーヴィニヨン・ブラン|白
ミュスカデ/muscadet||フランス ロワール ミュスカデ|ムロン・ド・ブルゴーニュ|白
ヴーヴレ/vouvray||フランス ロワール ヴーヴレ|シュナン・ブラン|
シャトーヌフ・デュ・パプ/chateauneuf du pape||フランス ローヌ シャトーヌフ・デュ・パプ||
コート・デュ・ローヌ/cotes du rhone||フランス ローヌ||
エルミタージュ/hermitage||フランス ローヌ エルミタージュ||
ラングドック/languedoc/ペイ・ドック/pays doc||フランス ラングドック||
プロヴァンス/provence||フランス プロヴァンス||
バローロ/barolo||イタリア ピエモンテ バローロ|ネッビオーロ|赤
バルバレスコ/barbaresco||イタリア ピエモンテ バルバレスコ|ネッビオーロ|赤
バルベーラ・ダルバ/barbera dalba||イタリア ピエモンテ|バルベーラ|赤
バルベーラ・ダスティ/barbera dasti||イタリア ピエモンテ|バルベーラ|赤
ガヴィ/gavi||イタリア ピエモンテ ガヴィ|コルテーゼ|白
モスカート・ダスティ/moscato dasti||イタリア ピエモンテ アスティ|モスカート|微発泡・甘口
アマローネ/amarone||イタリア ヴェネト ヴァルポリチェッラ|コルヴィーナ主体|赤
ヴァルポリチェッラ/valpolicella||イタリア ヴェネト ヴァルポリチェッラ|コルヴィーナ主体|赤
ソアーヴェ/soave||イタリア ヴェネト ソアーヴェ|ガルガネガ主体|白
プロセッコ/prosecco||イタリア|グレーラ主体|スパークリング
フランチャコルタ/franciacorta||イタリア ロンバルディア フランチャコルタ||スパークリング
ロッソ・ディ・モンタルチーノ/rosso di montalcino||イタリア トスカーナ モンタルチーノ|サンジョヴェーゼ|赤
ブルネッロ・ディ・モンタルチーノ/ブルネッロ/brunello||イタリア トスカーナ モンタルチーノ|サンジョヴェーゼ|赤
キャンティ・クラシコ/キアンティ・クラシコ/chianti classico||イタリア トスカーナ キャンティ・クラシコ|サンジョヴェーゼ主体|赤
キャンティ/キアンティ/chianti||イタリア トスカーナ キャンティ|サンジョヴェーゼ主体|赤
ボルゲリ/bolgheri||イタリア トスカーナ ボルゲリ||
トスカーナ/toscana/tuscany||イタリア トスカーナ||
モンテプルチアーノ・ダブルッツォ/montepulciano dabruzzo||イタリア アブルッツォ|モンテプルチアーノ|赤
タウラージ/taurasi||イタリア カンパーニア タウラージ|アリアニコ|赤
エトナ・ロッソ/etna rosso||イタリア シチリア エトナ|ネレッロ・マスカレーゼ主体|赤
シチリア/sicilia||イタリア シチリア||
ピエモンテ/piemonte||イタリア ピエモンテ||
ランブルスコ/lambrusco||イタリア エミリア・ロマーニャ|ランブルスコ|微発泡
リオハ/rioja||スペイン リオハ||
リベラ・デル・ドゥエロ/ribera del duero||スペイン リベラ・デル・ドゥエロ||
プリオラート/priorat||スペイン プリオラート||
リアス・バイシャス/rias baixas||スペイン リアス・バイシャス||
カヴァ/cava||スペイン||スパークリング
シェリー/jerez/sherry||スペイン アンダルシア||酒精強化
ヴィーニョ・ヴェルデ/vinho verde||ポルトガル ヴィーニョ・ヴェルデ||
ポートワイン/porto||ポルトガル ドウロ||酒精強化
マデイラ/madeira||ポルトガル マデイラ島||酒精強化
モーゼル/mosel||ドイツ モーゼル||
ラインガウ/rheingau||ドイツ ラインガウ||
トカイ/tokaji||ハンガリー トカイ||
ナパ・ヴァレー/ナパ/napa||アメリカ カリフォルニア ナパ・ヴァレー||
ソノマ/sonoma||アメリカ カリフォルニア ソノマ||
カリフォルニア/california||アメリカ カリフォルニア||
オレゴン/willamette/oregon||アメリカ オレゴン||
セントラル・ヴァレー/central valley||チリ セントラル・ヴァレー||
マイポ/maipo||チリ マイポ・ヴァレー||
メンドーサ/mendoza||アルゼンチン メンドーサ||
バロッサ/barossa||オーストラリア バロッサ・ヴァレー||
マーガレット・リヴァー/margaret river||オーストラリア マーガレット・リヴァー||
マールボロ/marlborough||ニュージーランド マールボロ||
ステレンボッシュ/stellenbosch||南アフリカ ステレンボッシュ||
勝沼||日本 山梨県 勝沼||
フランス/france||フランス||
イタリア/italia/italy||イタリア||
スペイン/espana/spain||スペイン||
ポルトガル/portugal||ポルトガル||
ドイツ/germany/deutschland||ドイツ||
オーストリア/austria||オーストリア||
ジョージア/グルジア||ジョージア||
チリ/chile||チリ||
アルゼンチン/argentina||アルゼンチン||
オーストラリア/australia||オーストラリア||
ニュージーランド/new zealand||ニュージーランド||
南アフリカ/south africa||南アフリカ||
`, 'ワイン');
const CITY = PLACE.findIndex(x => x.name === 'フランス');   // ここから後ろは国の名前だけなので、ワインと決める手がかりにはしない
const words = s => s.trim().split(/\s*\n\s*/).map(l => l.split('/')).map(k => [k[0], k.map(norm)]);
const GRAPE = words(`カベルネ・ソーヴィニヨン/カベルネソービニヨン/カベルネソービニオン/cabernet sauvignon
カベルネ・フラン/cabernet franc
メルロー/メルロ/merlot
ピノ・ノワール/pinot noir/pinot nero
シラー/シラーズ/syrah/shiraz
グルナッシュ/ガルナッチャ/grenache/garnacha
テンプラニーリョ/tempranillo
サンジョヴェーゼ/sangiovese
ネッビオーロ/nebbiolo
バルベーラ/barbera
プリミティーヴォ/primitivo
ジンファンデル/zinfandel
マルベック/malbec
カルメネール/carmenere
ピノタージュ/pinotage
ガメイ/gamay
モンテプルチアーノ/montepulciano
ネロ・ダーヴォラ/nero davola
アリアニコ/aglianico
ムールヴェードル/mourvedre
プティ・ヴェルド/petit verdot
マスカット・ベーリーA/マスカットベリーa/muscat bailey a
シャルドネ/chardonnay
ソーヴィニヨン・ブラン/ソービニヨンブラン/ソービニオンブラン/sauvignon blanc
セミヨン/semillon
リースリング/riesling
ゲヴュルツトラミネール/ゲビュルツトラミネール/gewurztraminer
ピノ・グリ/ピノグリージョ/pinot gris/pinot grigio
ピノ・ムニエ/pinot meunier
シュナン・ブラン/chenin blanc
ヴィオニエ/viognier
グリューナー・ヴェルトリーナー/gruner veltliner
アルバリーニョ/albarino
ヴェルメンティーノ/vermentino
トレッビアーノ/trebbiano
モスカート/moscato
デラウェア/delaware
ナイアガラ/niagara
甲州/koshu`);
const RICE = words(`山田錦\n五百万石\n美山錦\n雄町\n愛山\n出羽燦々\n秋田酒こまち\n吟風\n彗星\nきたしずく\n蔵の華\n越淡麗\n八反錦\n千本錦\n亀の尾\n渡船\nひとごこち\n酒未来\n龍の落とし子\n夢の香\n玉栄\n祝米\n白鶴錦\n雪女神\nつや姫\nコシヒカリ`);
const BREW = words(`純米大吟醸\n純米吟醸\n特別純米\n純米\n大吟醸\n特別本醸造\n本醸造\n吟醸`), HOW = words(`生酛/生もと\n山廃\n無濾過\n生原酒\n原酒\nにごり\nひやおろし\n貴醸酒\nスパークリング`);
const BEER = words(`ヘイジーIPA/hazy ipa\nダブルIPA/double ipa/dipa\nセッションIPA/session ipa\nIPA/indiapaleale/インディアペールエール\nアメリカンペールエール\nペールエール/pale ale\nベルジャンホワイト/witbier/ホワイトエール\nヘーフェヴァイツェン/hefeweizen\nヴァイツェン/バイツェン/weizen\nピルスナー/pilsner/pilsener/pils\nインペリアルスタウト/imperial stout\nスタウト/stout\nポーター/porter\nセゾン/saison\nサワーエール/サワー/sour\nランビック/lambic\nアンバーエール/amber ale\nブラウンエール/brown ale\nバーレイワイン/barley wine\nシュヴァルツ/schwarz\nラオホ/rauch\nケルシュ/kolsch\nデュンケル/dunkel\nボック/bock\nラガー/lager`);
const found = (list, n) => { const hit = []; let s = n; for (const [name, keys] of [...list].sort((a, b) => Math.max(...b[1].map(k => k.length)) - Math.max(...a[1].map(k => k.length)))) { const k = keys.find(k => s.includes(k)); if (k) { hit.push([n.indexOf(k), name]); s = s.split(k).join('|'); } } return hit.sort((a, b) => a[0] - b[0]).map(x => x[1]); };
const vintage = s => (String(s).match(/(?<![\d,.])(?:19[5-9]\d|20[0-4]\d)(?![\d,]|\s*(?:円|ml|年\s*\d+\s*月))/i) || [''])[0];
// 「純米」「山田錦」のような普通の言葉と同じ名前の銘柄は、取り違えるので使わない
const plain = n => !n || [...RICE, ...BREW, ...HOW].reduce((s, [, k]) => k.reduce((t, w) => t.split(w).join(''), s), n).replace(/しぼりたて|新酒|日本酒|清酒|生酒|辛口|甘口|地酒|酒/g, '') === '';
let sake = null, kura = new Map();
const loadSake = async () => sake ??= (await import('./sake.js')).default.split('\n').flatMap(l => { const [area, maker, names] = l.split('|'); return names.split(',').map(name => ({ name, keys: [norm(name)], type: '日本酒', maker, area, grape: '', style: '' })); }).filter(x => !plain(x.keys[0]));
const brewers = () => { if (!kura.size) for (const x of sake || []) { const k = norm(x.maker), o = kura.get(k); kura.set(k, !o || o.area === x.area ? x : { ...x, area: '' }); } return kura; };
export const ready = () => loadSake().catch(() => {});
const score = (x, n) => { let s = 0; for (const k of x.keys) { if (k === n) s = Math.max(s, 1000); else if (k.length > 1 && n.startsWith(k)) s = Math.max(s, 500 + k.length); else if (k.length > 2 && n.includes(k)) s = Math.max(s, 200 + k.length); else if (n.length > 1 && k.startsWith(n)) s = Math.max(s, 100 - k.length); } return s; };
// 銘柄から候補を出す。sure＝1つに決まったので、選ばなくても埋めてよい
export function lookup(name, type = '') {
  const n = norm(name); if (!n) return { list: [], sure: null };
  const all = [...LIST, ...(sake || [])].filter(x => !type || x.type === type).map(x => [score(x, n), x]).filter(x => x[0]).sort((a, b) => b[0] - a[0]);
  const top = all[0]?.[0] || 0, best = all.filter(x => x[0] === top), list = all.slice(0, DRINK.shown).map(x => x[1]);
  // 短い銘柄名は別の物にも当たるので、読み始めが合う時だけ決める
  return { list, sure: top >= 500 && best.length === 1 ? { ...best[0][1], ...plus(extra(name, best[0][1].type), best[0][1]) } : list.length ? null : wine(name, type) || common(name, type) };
}
const plus = (a, b) => Object.fromEntries(PARTS.map(([k]) => [k, b[k] || a[k] || '']));
// 名前の中の言葉から分かる事（品種、造り、年）
function extra(s, type) {
  const n = norm(s), o = { grape: '', style: '', color: '', year: type === 'ワイン' || type === '日本酒' ? vintage(s) : '' };
  if (type === 'ワイン') { o.grape = found(GRAPE, n).slice(0, 5).join('、'); o.color = [[/スパークリング|泡|発泡|sparkling|spumante|cremant|クレマン|シャンパン|champagne/, '泡'], [/ロゼ|rose(?!m)|rosato/, 'ロゼ'], [/オレンジワイン|orangewine/, 'オレンジ'], [/赤|ルージュ|rouge|rosso|tinto|redwine/, '赤'], [/白|ブラン(?!ド)|blanc|bianco|blanco|whitewine/, '白']].find(([r]) => r.test(n.replace(/(ソービニヨン|ソービニオン|シュナン|sauvignon|chenin)(ブラン|blanc)/g, '')))?.[1] || ''; if (/甘口|貴腐|lateharvest|アイスワイン/.test(n) && o.color !== '泡') o.color = '甘口'; }
  if (type === '日本酒') { o.grape = found(RICE, n).slice(0, 3).join('、'); o.style = [found(BREW, n)[0], ...found(HOW, n)].filter(Boolean).slice(0, 4).join('・'); }
  if (type === 'ビール') o.style = found(BEER, n)[0] || '';
  return o;
}
// 「赤ワイン」「生ビール」だけの時は、種類だけ決める
function common(s, type) { const t = type ? '' : DRINK.types.find(t => t !== 'ほか' && String(s).includes(t)) || (/ハイボール/.test(s) ? 'ウイスキー' : ''); return t ? { name: s, type: t, ...plus(extra(s, t), {}) } : null; }
function wine(s, type) {
  if (type && type !== 'ワイン') return Object.values(extra(s, type)).some(Boolean) ? { name: s, type, ...plus(extra(s, type), {}) } : null;
  const n = norm(s), p = PLACE.find(x => x.keys.some(k => n.includes(k))), e = extra(s, 'ワイン'); if (!p && !(e.grape && (type || e.grape !== '甲州')) && !(type && (e.color || e.year))) return null;
  return { name: s, type: 'ワイン', ...plus(e, {}), ...(p ? { area: p.area, grape: e.grape || p.grape, style: p.style, color: e.color || p.color } : {}) };
}
// 「品種：シャルドネ」のように書いてある所。商品ページの表も、下の lines でこの形にそろえてから読む
const LABEL = { grape: 'ブドウ品種|ぶどう品種|葡萄品種|使用品種|品種|セパージュ|原料米|使用米|酒米|grapes?|varietal|variety', maker: '生産者名?|造り手|作り手|ワイナリー名?|醸造所|醸造元|ブルワリー|ブリュワリー|ブルーワリー|製造者|製造元|蔵元名?|酒蔵|蔵名|メーカー名?|producer|winery|brewery', area: '生産地域|生産地|原産地|産地|生産国|原産国|国・地域|地域|region|country|appellation', style: 'ビアスタイル|ビールスタイル|ビールの種類|スタイル|特定名称|タイプ|beer style|style', year: 'ヴィンテージ|ビンテージ|収穫年|生産年|醸造年度|vintage', aroma: '香り|アロマ|aroma|nose', food: 'おすすめ料理|お?すすめの料理|合う料理|相性の良い料理|料理|マリアージュ|ペアリング|food pairing' };
const BARE = Object.entries(LABEL).map(([k, w]) => [k, new RegExp(`^(?:${w})$`, 'i')]), STOP = /^(カテゴリー?|タイプ|容量|内容量|原産地呼称|アルコール度数|栓|キーワード|商品の?紹介|商品情報|熟成方法|味わい|お届け|詳細を見る|価格)/;
export function scan(raw, title = '') {
  let o = {}; const rows = String(raw).split('\n').map(l => l.replace(/\s+/g, ' ').trim().replace(/^([一-龠]) (?=[一-龠] ?[：:])/, '$1')).filter(Boolean).slice(0, 6000);
  for (const [k, w] of Object.entries(LABEL)) { const r = new RegExp(`^[■●◆・＊*【\\[]?\\s*(?:${w})(?:\\s*[/／・]\\s*[^：:】\\]]{1,12})?\\s*[】\\]]?\\s*[：:】\\]]\\s*(\\S.*)$`, 'i'); const vals = [...new Set(rows.map(l => l.match(r)?.[1]?.replace(/^[：:\s]+/, '').trim()).filter(v => v && v.length <= 80 && !/^https?:/.test(v)))]; if (vals.length) o[k] = k === 'year' ? vintage(vals[0]) : vals[0].slice(0, 60); }
  // 画面の文字をまるごと写した時は、見出しと中身が別の行になる
  if (!title) rows.forEach((l, i) => { const k = BARE.find(([, r]) => r.test(l))?.[0]; if (!k || o[k]) return; const v = []; for (const x of rows.slice(i + 1, i + 3)) { if (STOP.test(x) || BARE.some(([, r]) => r.test(x)) || x.length > 80) break; v.push(x); } if (v.length) o[k] = k === 'year' ? vintage(v[0]) : (k === 'maker' && v[1] && /[ァ-ヴ]/.test(v[1]) ? `${v[1]}（${v[0]}）` : v[0]).slice(0, 80); });
  if (!o.aroma && !title) { const t = rows.filter(l => l.length > 15).flatMap(l => l.split(/(?<=。)/)).find(l => /香り|アロマ/.test(l) && !/とは|について|グラス/.test(l)); if (t) o.aroma = t.trim(); }
  if (o.aroma) o.aroma = o.aroma.slice(0, 120); const pr = !title && (rows.join(' ').match(/(\d[\d,]{2,8})\s*円\s*[（(]?税込/) || rows.join(' ').match(/[¥￥]\s*(\d[\d,]{2,8})/)); const price = pr ? Number(pr[1].replace(/,/g, '')) : 0;
  const long = norm(raw).length > 1500, text = title || (long ? rows.slice(0, 5).join(' ') : rows.join(' ')), all = norm(`${title} ${text}`);
  // ラベルやページの題名に、知っている銘柄があるか
  const hit = [...LIST, ...(sake || []).filter(x => x.keys[0].length > 2 || (x.keys[0].length > 1 && all.startsWith(x.keys[0])))].filter(x => x.keys.some(k => k.length > 1 && all.includes(k))).map(x => [Math.max(...x.keys.filter(k => all.includes(k)).map(k => k.length)), x]).sort((a, b) => b[0] - a[0])[0]?.[1];
  const maker = [...brewers()].filter(([n]) => n.length > 3 && all.includes(n)).sort((a, b) => b[0].length - a[0].length)[0]?.[1];
  const kind = text => /純米|吟醸|本醸造|日本酒|清酒|精米歩合/.test(text) ? '日本酒' : /ビール|麦酒|発泡酒|brewing|\bipa\b/i.test(text) ? 'ビール' : /焼酎|泡盛/.test(text) ? '焼酎' : /ウイスキー|ウィスキー|whisk|バーボン/i.test(text) ? 'ウイスキー' : /ワイン|wine|\bdocg?\b|appellation|シャンパーニュ|シャンパン/i.test(text) || found(GRAPE, norm(text)).length || PLACE.slice(0, CITY).some(x => x.keys.some(k => norm(text).includes(k))) ? 'ワイン' : '', guess = kind(text) || (long ? kind(String(raw).slice(0, 20000)) : '');
  const own = hit && (!guess || hit.type === guess) ? hit : null, by = maker && (!guess || guess === '日本酒') && (!own || own.type === '日本酒' && own.maker !== maker.maker) ? { type: '日本酒', maker: maker.maker, area: maker.area } : null, known = by || own, type = known?.type || guess, w = type ? (type === 'ワイン' ? wine(text, type) : { ...extra(text, type) }) : null;
  const res = { name: known?.name || '', type, price }; if (type === 'ワイン') { const c = extra(`${o.style || ''} ${!title && rows.find(l => /^(赤|白|ロゼ|スパークリング|オレンジ)(ワイン)?$/.test(l)) || ''}`, 'ワイン').color; if (c) { w && (w.color = c); o.color = c; if (/^(赤|白|ロゼ|スパークリング|オレンジ)(ワイン)?$/.test(o.style || '')) delete o.style; } } if (type === 'ワイン' && !res.name && !title && !long && rows[0]?.length <= 40 && !/[：:]/.test(rows[0])) res.name = rows[0]; for (const [k] of PARTS) res[k] = o[k] || (k === 'maker' ? known?.maker : k === 'area' ? known?.area || w?.area : w?.[k] || known?.[k]) || '';
  // 書いてある産地より、題名から分かる産地のほうがくわしければ、そちらを使う（「イタリア」より「イタリア トスカーナ」）
  if (o.area) { res.area = o.area.replace(/\s*[・/／>＞、]\s*/g, ' '); const fine = w?.area || ''; if (fine && res.area.split(' ').every(v => norm(fine).includes(norm(v)))) res.area = fine; } return res;
}
// ページのHTMLを、見出しと中身が「：」でつながった行の並びにする。DOMParser で開くので、ページの中のプログラムや画像は動かない
export function lines(html) {
  const d = new DOMParser().parseFromString(String(html).slice(0, 3e6), 'text/html'), pick = s => d.querySelector(s)?.getAttribute('content')?.trim() || '';
  let ld = ''; for (const s of d.querySelectorAll('script[type="application/ld+json"]')) try { const f = x => Array.isArray(x) ? x.map(f).find(Boolean) : x?.['@graph'] ? f(x['@graph']) : [x?.['@type']].flat().includes('Product') ? x : null, p = f(JSON.parse(s.textContent)); if (p) ld = String(p.name || ''); } catch {}
  // パンくず（ワイン > 白ワイン > フランス > ブルゴーニュ）と、商品の説明。ほかの商品の話が混ざらない所だけを使う
  const nest = x => Array.isArray(x) ? x.flatMap(nest) : x?.['@graph'] ? nest(x['@graph']) : x ? [x] : [], data = [...d.querySelectorAll('script[type="application/ld+json"]')].flatMap(s => { try { return nest(JSON.parse(s.textContent)); } catch { return []; } }), is = (x, t) => [x['@type']].flat().includes(t);
  const crumbs = data.filter(x => is(x, 'BreadcrumbList')).flatMap(x => nest(x.itemListElement).map(e => String(e.name || e.item?.name || ''))), nose = String(data.find(x => is(x, 'Product'))?.description || '').split(/(?<=。)/).find(t => /香り|アロマ/.test(t))?.trim() || '';
  const hue = crumbs.find(c => /^(赤|白|ロゼ|スパークリング|オレンジ|甘口|酒精強化)ワイン$/.test(c)) || '', land = crumbs.filter(c => c && c !== hue && PLACE.some(x => x.area.split(' ').includes(c))).join(' ');
  const at = crumbs.findLastIndex(c => land.split(' ').includes(c)), by = hue && land && crumbs[at + 1] || '';   // 産地の次に、造り手が来る店がある
  let cost = 0; for (const s of d.querySelectorAll('script[type="application/ld+json"]')) { const m = s.textContent.match(/"price"\s*:\s*"?(\d{3,7})/); if (m) { cost = Number(m[1]); break; } }
  const title = ld || pick('meta[property="og:title"]') || d.title.trim(); d.querySelectorAll('script,style,noscript,nav,header,footer,select,svg').forEach(e => e.remove());
  const flat = e => e.textContent.replace(/\s+/g, ' ').trim(); d.querySelectorAll('th,dt').forEach(e => { const v = e.nextElementSibling; if (/^(TD|DD)$/.test(v?.tagName)) { e.textContent = `\n${flat(e).replace(/[：:\s]+$/, '')}：${flat(v)}\n`; v.remove(); } });
  d.querySelectorAll('br,p,div,li,tr,h1,h2,h3,h4,dl,section,table').forEach(e => { e.before('\n'); e.append('\n'); });
  return { hue, land, nose, by: by && !ld.includes(by) ? by.slice(0, 60) : '', price: cost || Number(pick('meta[property="product:price:amount"]')) || 0, title: title.replace(/\s+/g, ' ').slice(0, 200), text: d.body?.textContent || '' };
}
// 題名から、店の名前や容量を落として銘柄にする
export const clean = t => String(t).split(/\s*[|｜]\s*|\s+[-–—/]\s+/).map(x => x.replace(/【[^】]*】|\[[^\]]*\]|[（(][^）)]*(?:ml|本|税)[^）)]*[）)]|\d[\d,.]*\s*(?:ml|mL|ML|L|円|本|％|%)(?:入り|セット)?/g, ' ').replace(/BS日テレ|『[^』]*』(?:登場)?|送料無料|ギフト|あす楽|公式|通販/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).sort((a, b) => /サイト|ストア|ショップ|専門店|オンライン|株式会社|通販|ホーム/.test(a) - /サイト|ストア|ショップ|専門店|オンライン|株式会社|通販|ホーム/.test(b))[0]?.slice(0, 60) || '';
export const urlIn = s => { const m = String(s).match(/https:\/\/[^\s<>"'）)」]+/); try { return m ? new URL(m[0]).href : ''; } catch { return ''; } };
// 貼った物を読む。URLなら利用者のGoogleに置いた受け渡し役にページを取ってきてもらう（ブラウザからは、よそのページを直接読めない）
export async function read(raw) {
  await ready(); const u = urlIn(raw); if (!u) { return scan(raw); }
  if (!connected()) throw Error('ページを読むには、予定の画面でGoogleカレンダーとつないでください。文字を貼るのは、つながなくても使えます。');
  const [html] = await feeds([u]); if (!html) throw Error('このページは読めませんでした。ページの説明の文字をコピーして貼ると読み取れます。');
  if ((html.slice(0, 3e5).match(/\ufffd/g) || []).length > 50) throw Error('このページは文字の形が古く、読めませんでした。説明の文字をコピーして貼ってください。');
  const { title, text, price, hue, land, nose, by } = lines(html), o = scan(text, title); if (o.type === 'ワイン' || !o.type && hue) { o.type = 'ワイン'; if (hue) o.color = extra(hue, 'ワイン').color || hue.replace('ワイン', ''); if (land.length > (o.area || '').length) o.area = land; } if (nose && !o.aroma) o.aroma = nose.slice(0, 120); o.price = price || o.price;
  if (!o.maker) o.maker = by;
  // エノテカは品種などを後から読み込むので、題名の「ワイン名 / 生産者 | 店」とパンくずが頼り
  if (!o.maker && /(^|\.)enoteca\.co\.jp$/.test(new URL(u).hostname)) o.maker = title.split(/\s*[|｜]\s*/)[0].split(' / ')[1]?.slice(0, 60) || '';
  if (!PARTS.some(([k]) => o[k])) throw Error('このページからは、産地や品種を見つけられませんでした。'); return { ...o, name: !o.name || !/トップ|一覧|ホーム|top/i.test(clean(title)) && clean(title) ? clean(title) : o.name };
}

// ---- ワインの一覧（js/wines.js）の1本を、記録の形にする ----
const BODY = ['', 'とても軽い', 'ライトボディ', 'ミディアムボディ', 'フルボディ', 'とても力強いフルボディ'], ACID = { h: '酸味しっかり', m: '酸味ほどよい', l: '酸味おだやか' };
const FOOD = { b: '牛肉', l: '羊肉', v: '仔牛', p: '豚肉', c: '鶏肉', g: 'ジビエ', h: '生ハム・サラミ', a: 'パスタ', s: '貝・甲殻類', f: '脂ののった魚', n: '白身魚', y: '野菜料理', i: 'スパイス料理', k: 'チーズ', m: 'きのこ', t: '前菜', d: 'デザート' };
// 品種の一般的な香り。その1本の説明ではなく、手がかり
const AROMA = { 'カベルネ・ソーヴィニヨン': 'カシス、黒い果実、杉、ミント', メルロー: 'プラム、ブラックベリー、チョコレート', 'ピノ・ノワール': 'いちご、チェリー、すみれ、紅茶', シラー: 'ブラックベリー、黒こしょう、スパイス', グルナッシュ: '赤いベリーのジャム、白こしょう、ハーブ', マルベック: 'プラム、ブルーベリー、すみれ', カルメネール: '黒い果実、ピーマン、コーヒー', 'カベルネ・フラン': 'ラズベリー、ピーマン、すみれ', サンジョヴェーゼ: 'チェリー、トマトの葉、なめし革', ネッビオーロ: 'ばら、チェリー、タール', バルベーラ: '赤いチェリー、プラム', テンプラニーリョ: 'いちご、プラム、バニラ、なめし革', ジンファンデル: 'ベリーのジャム、甘いスパイス', プリミティーヴォ: 'ベリーのジャム、干しぶどう', モンテプルチアーノ: '黒いチェリー、プラム、ハーブ', ガメイ: 'いちご、ラズベリー、バナナ', ピノタージュ: '黒い果実、煙、コーヒー', コルヴィーナ: 'サワーチェリー、アーモンド', 'ネロ・ダーヴォラ': 'プラム、黒いチェリー、スパイス', ムールヴェードル: '黒い果実、野性味、ハーブ', アリアニコ: '黒い果実、スパイス、土', 'トウリガ・ナシオナル': 'すみれ、黒い果実', シャルドネ: 'りんご、柑橘、桃（樽を使うとバニラ、ナッツ）', 'ソーヴィニヨン・ブラン': 'グレープフルーツ、青草、ハーブ', リースリング: '青りんご、ライム、白い花、石油のような香り', 'ピノ・グリ': '洋なし、桃、アーモンド', 'シュナン・ブラン': 'かりん、りんご、はちみつ', ゲヴュルツトラミネール: 'ライチ、ばら、スパイス', ヴィオニエ: 'あんず、白桃、白い花', セミヨン: 'レモン、はちみつ、いちじく', モスカート: 'マスカット、オレンジの花、桃', アルバリーニョ: '桃、柑橘、潮の香り', 'グリューナー・ヴェルトリーナー': '青りんご、白こしょう', グレーラ: '青りんご、洋なし、白い花', コルテーゼ: 'レモン、青りんご、アーモンド', ガルガネガ: 'レモン、白い花、アーモンド', ヴェルメンティーノ: '柑橘、ハーブ、潮の香り', 甲州: 'ゆず、すだち、和なし', 'マスカット・ベーリーA': 'いちご、わたあめ', 'ピノ・ムニエ': '赤いりんご、花' };
export const aroma = (grapes, color, area = '') => color === '泡' && /シャンパーニュ|フランチャコルタ|カヴァ/.test(area) ? '青りんご、柑橘、焼きたてのパン、ナッツ' : (color === 'ロゼ' ? ['いちご、ラズベリー、桃'] : grapes.map(g => AROMA[String(g).replace(/主体$|\d+\s*[%％].*$/, '').trim()]).filter(Boolean).slice(0, 2)).join('／');
export const bottle = x => ({ type: 'ワイン', name: x.name.toLowerCase().includes(x.maker.toLowerCase()) ? x.name : `${x.maker} ${x.name}`, maker: x.kana ? `${x.kana}（${x.maker}）` : x.maker, series: x.series, label: x.name, color: x.color, area: x.area, grape: x.grapes.join('、'), style: [BODY[x.body], ACID[x.acid]].filter(Boolean).join('・'), year: '', aroma: aroma(x.grapes, x.color, x.area), food: [...x.food].map(c => FOOD[c]).filter(Boolean).join('、') });
export const hints = name => { const e = extra(name, 'ワイン'); return { color: e.color, year: e.year, grapes: e.grape ? e.grape.split('、') : [] }; };
