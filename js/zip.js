// 圧縮しないzipを作り、文字（Base64）にする。写真をショートカットへ渡すのに使う（js/features/photo.js）。名前は英数字だけ。
const T = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? n >>> 1 ^ 0xEDB88320 : n >>> 1; return n; });
const crc = b => { let c = ~0; for (const x of b) c = c >>> 8 ^ T[(c ^ x) & 255]; return ~c >>> 0; };
const num = (...a) => a.flatMap(([n, size]) => Array.from({ length: size }, (_, i) => n >>> 8 * i & 255));   // [値, バイト数]
export function zip(list) {   // [{ name, data: ArrayBuffer }]
  const out = [], dir = []; let at = 0, len = 0;
  for (const { name, data } of list) {
    const b = new Uint8Array(data), n = new TextEncoder().encode(name);
    const h = num([20, 2], [0, 2], [0, 2], [0, 2], [0x21, 2], [crc(b), 4], [b.length, 4], [b.length, 4], [n.length, 2], [0, 2]);   // 日付は1980年1月1日
    const top = [...num([0x04034b50, 4]), ...h, ...n], d = [...num([0x02014b50, 4], [20, 2]), ...h, ...num([0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), ...n];
    out.push(Uint8Array.from(top), b); dir.push(Uint8Array.from(d)); at += top.length + b.length; len += d.length;
  }
  const all = [...out, ...dir, Uint8Array.from(num([0x06054b50, 4], [0, 2], [0, 2], [list.length, 2], [list.length, 2], [len, 4], [at, 4], [0, 2]))];
  const r = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of all) { r.set(x, i); i += x.length; }
  return r;
}
export function base64(b) { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }
