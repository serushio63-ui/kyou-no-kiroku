// 着せ替えファイルを読み込む前の子（丸い子猫）。表情の部品名は着せ替えファイルと同じ。
const svg = (w, h, s) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${s}</svg>`);
const FUR = '#dfe9ff', INK = '#26315f';
const cover = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="52" ry="62" fill="${FUR}"/>`;
const line = d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>`;
const eyes = `<g fill="${INK}"><ellipse cx="130" cy="110" rx="36" ry="46"/><ellipse cx="430" cy="110" rx="36" ry="46"/></g><g fill="#fff"><circle cx="142" cy="92" r="13"/><circle cx="442" cy="92" r="13"/></g>`;
const mouth = line('M236 215q22 26 44 0q22 26 44 0');
const noMouth = `<rect x="215" y="196" width="130" height="60" fill="${FUR}"/>`;
const f = s => svg(560, 370, s), L = cover(130, 110), R = cover(430, 110);
export const DEFAULT = {
  name: '丸い子猫', size: [1024, 1310], face: [232, 560, 560, 370], bg: '',
  base: svg(1024, 1310, `<path d="M250 470L215 230 430 350zM774 470L809 230 594 350z" fill="${FUR}"/><path d="M272 420L250 290 370 356zM752 420L774 290 654 356z" fill="#f6b9dc"/><ellipse cx="512" cy="1130" rx="300" ry="330" fill="#cbdaff"/><ellipse cx="512" cy="680" rx="400" ry="365" fill="${FUR}"/><svg x="232" y="560" width="560" height="370">${eyes}${mouth}</svg>`),
  layers: {
    eyes_closed: f(L + R + line('M92 112q38 34 76 0') + line('M392 112q38 34 76 0')),
    eyes_smile: f(L + R + line('M92 122q38 -48 76 0') + line('M392 122q38 -48 76 0')),
    eyes_wink: f(L + line('M92 122q38 -48 76 0')),
    eyes_half: f(`<rect x="70" y="40" width="120" height="68" fill="${FUR}"/><rect x="370" y="40" width="120" height="68" fill="${FUR}"/>` + line('M88 108h84') + line('M388 108h84')),
    mouth_smile: f(noMouth + line('M250 212q30 24 60 0')),
    mouth_o: f(noMouth + `<ellipse cx="280" cy="226" rx="17" ry="21" fill="#c4638d"/>`),
    blush: f('<g fill="#ff9cc0" opacity=".55"><ellipse cx="66" cy="196" rx="52" ry="28"/><ellipse cx="494" cy="196" rx="52" ry="28"/></g>'),
  },
};
