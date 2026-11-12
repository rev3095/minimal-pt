// public/icon.svg 로 PWA 아이콘 PNG(public/icons)를 다시 만든다. 로고를 바꾼 뒤 `node scripts/make-pwa-icons.mjs`.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const svg = readFileSync('public/icon.svg');
for (const size of [180, 192, 512]) {
  await sharp(svg, { density: 400 }).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
  console.log('wrote', `public/icons/icon-${size}.png`);
}
// 마스커블 아이콘: 안전 영역(가운데 80%) 안에 로고를 두고 바깥은 검정으로 채운다.
const inner = await sharp(svg, { density: 400 }).resize(410, 410).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#000000' } })
  .composite([{ input: inner, left: 51, top: 51 }])
  .png()
  .toFile('public/icons/icon-maskable-512.png');
console.log('wrote public/icons/icon-maskable-512.png');
