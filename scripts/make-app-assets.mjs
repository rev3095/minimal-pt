// 앱 아이콘·스플래시 원본(assets/*.png)을 public/icon.svg 와 같은 디자인으로 만든다.
// 이후 `npx capacitor-assets generate` 가 안드로이드·iOS 크기별 파일을 만든다(npm run app:assets).
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const INK = '#000000';
const PAPER = '#ffffff';
const ON_INK = '#ffffff';
const ACCENT = '#ffffff';

// 64 단위 로고의 M과 점. scale·offset 으로 위치를 잡는다.
const mark = (scale, ox, oy, stroke) => `
  <g transform="translate(${ox} ${oy}) scale(${scale})">
    <path d="M16 44V20l16 16 16-16v24" fill="none" stroke="${stroke}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="48" cy="50" r="3" fill="${ACCENT}"/>
  </g>`;

const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);

const S = 1024;
// 안드로이드 적응형 아이콘은 가운데 약 66%만 보이므로 로고를 그 안에 둔다.
const fgScale = (S * 0.5) / 64;
const fgOff = (S - 64 * fgScale) / 2;

const files = {
  'assets/icon-only.png': svg(S, S, `<rect width="${S}" height="${S}" fill="${INK}"/>${mark((S * 0.7) / 64, S * 0.15, S * 0.15, ON_INK)}`),
  'assets/icon-foreground.png': svg(S, S, mark(fgScale, fgOff, fgOff, ON_INK)),
  'assets/icon-background.png': svg(S, S, `<rect width="${S}" height="${S}" fill="${INK}"/>`),
  // 스플래시: 밝은 배경 가운데 둥근 사각 로고
  'assets/splash.png': svg(2732, 2732, `<rect width="2732" height="2732" fill="${PAPER}"/><rect x="1166" y="1166" width="400" height="400" rx="88" fill="${INK}"/>${mark(400 / 64, 1166, 1166, ON_INK)}`),
  'assets/splash-dark.png': svg(2732, 2732, `<rect width="2732" height="2732" fill="${INK}"/><rect x="1166" y="1166" width="400" height="400" rx="88" fill="#141414"/>${mark(400 / 64, 1166, 1166, ON_INK)}`),
};

mkdirSync('assets', { recursive: true });
for (const [path, buf] of Object.entries(files)) {
  await sharp(buf).png().toFile(path);
  console.log('wrote', path);
}
