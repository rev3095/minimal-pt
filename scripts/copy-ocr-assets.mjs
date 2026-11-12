// 글자 인식(OCR) 엔진 파일을 public/ocr 로 복사한다. 앱·웹이 인터넷 없이도 결과지를 읽게 하려고
// CDN 대신 직접 싣는다. 사진 판독(src/lib/features.ts)을 켤 때 predev·prebuild 에서 돌게 한다. 지금은 `npm run ocr:assets` 로 수동 실행.
//  - worker.min.js            : tesseract.js 워커
//  - core/*-lstm.wasm.js      : 인식 엔진(WebAssembly). 기기 성능에 맞는 것 하나만 내려받아 쓴다
//  - lang/{kor,eng}.traineddata    : 한글·영문 인식 데이터(정확도와 크기 균형이 맞는 best_int).
//    안드로이드 앱 패키징이 .gz 파일을 빼 버려(404) 압축을 풀어 싣는다. APK 는 어차피 압축된다.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const OUT = 'public/ocr';
const files = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js', 'core/tesseract-core-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'core/tesseract-core-simd-lstm.wasm.js'],
  ['node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'core/tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['node_modules/@tesseract.js-data/kor/4.0.0_best_int/kor.traineddata.gz', 'lang/kor.traineddata', 'gunzip'],
  ['node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'lang/eng.traineddata', 'gunzip'],
];

mkdirSync(join(OUT, 'core'), { recursive: true });
mkdirSync(join(OUT, 'lang'), { recursive: true });
// 예전 방식(.gz)으로 복사해 둔 파일 정리
for (const old of ['lang/kor.traineddata.gz', 'lang/eng.traineddata.gz']) rmSync(join(OUT, old), { force: true });

let copied = 0;
for (const [from, to, mode] of files) {
  const dest = join(OUT, to);
  if (!existsSync(from)) throw new Error(`OCR 파일이 없습니다: ${from} (npm install 을 확인하세요)`);
  if (existsSync(dest) && statSync(dest).mtimeMs >= statSync(from).mtimeMs && (mode || statSync(dest).size === statSync(from).size)) continue;
  if (mode === 'gunzip') writeFileSync(dest, gunzipSync(readFileSync(from)));
  else copyFileSync(from, dest);
  copied++;
}
console.log(`ocr assets: ${copied} copied, ${files.length - copied} up to date`);
