// 月の満ち欠け。通信せず、太陽と月の黄経の差（0=新月、180=満月）から求める。誤差は1時間ほど。
const rad = Math.PI / 180, sin = d => Math.sin(d * rad);
export function phase(t) {
  const T = (t / 86400000 + 2440587.5 + 69 / 86400 - 2451545) / 36525;
  const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
  const moon = 6.288774 * sin(m) + 1.274027 * sin(2 * D - m) + .658314 * sin(2 * D) + .213618 * sin(2 * m) - .185116 * sin(M) - .114332 * sin(2 * F)
    + .058793 * sin(2 * D - 2 * m) + .057066 * sin(2 * D - M - m) + .053322 * sin(2 * D + m) + .045758 * sin(2 * D - M) - .040923 * sin(M - m) - .03472 * sin(D) - .030383 * sin(M + m);
  const sun = 1.914602 * sin(M) + .019993 * sin(2 * M);
  return ((D + moon - sun) % 360 + 360) % 360;
}
// その日のうちに迎える節目（新月・上弦・満月・下弦）。無ければ空
const EVENTS = [[0, '新月'], [90, '上弦の月'], [180, '満月'], [270, '下弦の月']];
const gap = (a, b) => ((a - b) % 360 + 540) % 360 - 180;
function event(day, n) {
  const [y, m, d] = day.split('-').map(Number), a = phase(+new Date(y, m - 1, d + n)), b = phase(+new Date(y, m - 1, d + n + 1));
  return EVENTS.find(([e]) => gap(a, e) < 0 && gap(b, e) >= 0)?.[1] || '';
}
export function moonText(day) {
  const now = event(day, 0); if (now) return now;
  for (let n = 1; n < 31; n++) { const e = event(day, n); if (e === '満月' || e === '新月') return `${e}まで${n}日`; }
  return '';
}
// 光っている側の形。日本から見た向き（満ちる間は右が光る）
export function moonPath(p, r = 9) {
  const k = Math.cos(p * rad), w = p < 180;
  return `M0 ${-r}A${r} ${r} 0 0 ${w ? 1 : 0} 0 ${r}A${Math.abs(k) * r} ${r} 0 0 ${(k > 0) === w ? 0 : 1} 0 ${-r}Z`;
}
