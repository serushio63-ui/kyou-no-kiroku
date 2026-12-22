// せりふ集。ここに足すだけで増える。face は character.js の FACES の名前。
export const LINES = {
  morning: [['normal', 'おはよ。今日は何からはじめる？'], ['sleepy', 'ふぁ……まだちょっと眠いね。'], ['joy', '朝から会えちゃった。いい日になりそう。']],
  day: [['normal', 'ねえ、ちょっとだけやってみない？'], ['calm', '5分だけでもいいよ。見ててあげる。'], ['wink', 'はじめちゃえば、こっちのものだよ。']],
  night: [['calm', '今日もおつかれさま。もう少しだけ、する？'], ['sleepy', '夜は静かで、本がよく進むんだよね。']],
  late: [['sleepy', 'もう遅いよ。……そろそろ寝よ？'], ['rest', '続きは明日でも、逃げないよ。']],
  tap: [['wink', 'なあに？ 気づいてくれたんだ。', 'close'], ['shy', 'そんなに見られると、照れるなあ。', 'tilt'], ['joy', 'えへへ、呼んだ？', 'normal', 'hop'], ['wow', 'わっ。びっくりした。', 'back'], ['calm', 'ここにいるよ。ずっと。', 'tilt'], ['normal', 'ひまなら、わたしと遊ぶ？', 'close'], ['wow', '気づいたらここにいたの。無意識って、ふしぎ。', 'back'], ['calm', 'この目は閉じてるけど、あなたのことは見てるよ。', 'close'], ['joy', 'がんばった日は、お姉ちゃんにも話しちゃお。', 'normal', 'hop']],
  start: [['calm', 'いってらっしゃい。ここで見てるね。'], ['wink', 'うん、その調子。']],
  run: [['calm', '……（じっと見ている）'], ['normal', 'ちゃんと進んでるよ。'], ['wink', 'がんばってるの、知ってるよ。'], ['calm', '考えなくても手が動く？ それ、無意識だよ。']],
  goal: [['joy', 'めやすの時間だよ。すごいね。']],
  pause: [['sleepy', 'ひと休み。お茶でも飲む？'], ['rest', '目、つむっておこうか。']],
  done: [['joy', 'おつかれさま。ちゃんと残しておいたよ。'], ['shy', 'かっこよかったよ。……ほんとに。']],
  wake: [['joy', 'おはよう。起きた時間、書いておいたよ。']],
  sleep: [['rest', 'おやすみ。また明日ね。']],
};
export const pick = k => { const a = LINES[k]; return a[Math.floor(Math.random() * a.length)]; };
export const mood = (h = new Date().getHours()) => h < 4 ? 'late' : h < 11 ? 'morning' : h < 18 ? 'day' : h < 23 ? 'night' : 'late';
