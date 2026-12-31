// Draws the app icon and writes PNG files, without any image library.
//   node tools/icons.mjs            -> www/icons
//   node tools/icons.mjs android    -> launcher icons in the generated android/ project
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const SKY = hex('#8fd3ea'), DEEP = hex('#0f3443'), GOLD = hex('#ffb81c'), LIGHT = hex('#ffd36b'), GRASS = hex('#4d7f52');
const inside = (x, y, l, t, r, b) => x >= l && x < r && y >= t && y < b;
function color(x, y, fg) { // x, y in 0..1
  if (inside(x, y, 0.49, 0.14, 0.51, 0.3)) return DEEP;
  if (x >= 0.51 && x < 0.67 && Math.abs(y - 0.19) < 0.05 * (1 - (x - 0.51) / 0.16)) return GOLD;
  if (inside(x, y, 0.3, 0.3, 0.7, 0.8)) { const c = (x - 0.345) / 0.115, r = (y - 0.36) / 0.11; if (c >= 0 && r >= 0 && c < 3 && r < 3 && c % 1 < 0.68 && r % 1 < 0.6) return (Math.floor(c) + Math.floor(r)) % 3 === 1 ? GOLD : LIGHT; return inside(x, y, 0.45, 0.7, 0.55, 0.8) ? SKY : DEEP; }
  return fg ? null : y > 0.8 ? GRASS : SKY;
}
function png(size, { fg = false, round = false, zoom = 1 } = {}) {
  const S = 4, raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sum = [0, 0, 0, 0];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u = (x + (i + 0.5) / S) / size, v = (y + (j + 0.5) / S) / size;
      if (round && Math.hypot(u - 0.5, v - 0.5) > 0.5) continue;
      const c = color(0.5 + (u - 0.5) / zoom, 0.5 + (v - 0.5) / zoom, fg);
      if (c) { sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2]; sum[3]++; }
    }
    const o = y * (size * 4 + 1) + 1 + x * 4, n = sum[3] || 1;
    raw[o] = sum[0] / n; raw[o + 1] = sum[1] / n; raw[o + 2] = sum[2] / n; raw[o + 3] = (sum[3] / (S * S)) * 255;
  }
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(size); head.writeUInt32BE(size, 4); head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

if (process.argv[2] === 'android') {
  const res = 'android/app/src/main/res';
  if (!existsSync(res)) throw new Error('Run "npx cap add android" first.');
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    const dir = `${res}/mipmap-${d}`; mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/ic_launcher.png`, png(48 * k));
    writeFileSync(`${dir}/ic_launcher_round.png`, png(48 * k, { round: true }));
    writeFileSync(`${dir}/ic_launcher_foreground.png`, png(108 * k, { fg: true, zoom: 0.72 }));
  }
  writeFileSync(`${res}/values/ic_launcher_background.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#8FD3EA</color>\n</resources>\n');
} else {
  mkdirSync('www/icons', { recursive: true });
  for (const s of [192, 512]) writeFileSync(`www/icons/icon-${s}.png`, png(s));
  writeFileSync('www/icons/icon-maskable.png', png(512, { zoom: 0.85 }));
}
