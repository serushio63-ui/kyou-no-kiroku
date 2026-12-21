---
date: {{date:YYYY-MM-DD}}
---
# {{date:YYYY年M月D日（ddd）}}

![[diary/log/{{date:YYYY}}/{{date:YYYY-MM-DD}}]]

## 写真


## 過去の今日
```dataviewjs
const me = dv.current().file.day;
if (!me) {
  dv.paragraph("ファイル名に日付がないため表示できません");
} else {
  const md = me.toFormat("MM-dd");
  const pages = dv.pages('"diary/entries"')
    .where(p => p.file.day && p.file.day.toFormat("MM-dd") === md && p.file.day.year < me.year)
    .sort(p => p.file.day, "desc");
  const clean = t => (t || "")
    .replace(/^---[\s\S]*?\n---\s*/, "")
    .split("\n")
    .map(l => l.trim().replace(/^\\/, ""))
    .filter(l => l && !/^(#|!\[\[|---|-\s*$|タグ|天気|<!--|```)/.test(l))
    .join(" ")
    .replace(/\s+/g, " ");
  if (pages.length === 0) dv.paragraph("過去の同じ日の日記はまだありません");
  for (const p of pages) {
    const y = p.file.day.year;
    const logPath = `diary/log/${y}/${p.file.day.toFormat("yyyy-MM-dd")}.md`;
    const log = dv.page(logPath);
    const logText = log ? await dv.io.load(logPath) : "";
    const diary = (logText.split(/^## 日記\s*$/m)[1] || "").split(/^## /m)[0];
    let text = clean(diary) || clean(await dv.io.load(p.file.path));
    if (text.length > 140) text = text.slice(0, 140) + "…";
    const info = log ? [log.weather, log.mood ? `気分${log.mood}` : ""].filter(Boolean).join("・") : "";
    dv.header(4, `${me.year - y}年前（${y}年）${info ? "　" + info : ""}`);
    dv.paragraph(`${p.file.link}　${text || "（本文なし）"}`);
  }
}
```
