// 기기 안에서 도는 글자 인식(tesseract.js). 서버나 API 키 없이 웹·앱 모두에서 동작한다.
// 엔진·한글 데이터는 public/ocr 에 실려 있어 인터넷 없이도 읽는다(scripts/copy-ocr-assets.mjs).
import type { Worker } from 'tesseract.js';
import type { OcrWord } from './parseSheet';

export type OcrProgress = (stage: 'loading' | 'reading', ratio: number) => void;

let workerPromise: Promise<Worker> | null = null;
let progressCb: OcrProgress | null = null;

const asset = (path: string) => new URL(`ocr/${path}`, document.baseURI).href;

/** 엔진을 불러오다 실패해도 화면이 '준비 중'에 멈추지 않게 시간 제한을 둔다 */
const LOAD_TIMEOUT_MS = 45_000;

function getWorker(): Promise<Worker> {
  workerPromise ??= new Promise<Worker>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('글자 인식 엔진을 불러오지 못했습니다(시간 초과).')), LOAD_TIMEOUT_MS);
    import('tesseract.js')
      .then(({ createWorker, OEM }) =>
        createWorker(['kor', 'eng'], OEM.LSTM_ONLY, {
          workerPath: asset('worker.min.js'),
          corePath: asset('core'),
          langPath: asset('lang'),
          // 압축을 푼 데이터를 싣는다(안드로이드 패키징이 .gz 를 빼 버림). 한 번 받은 데이터는 기기에 캐시된다.
          gzip: false,
          errorHandler: (e: unknown) => reject(e instanceof Error ? e : new Error(String(e))),
          logger: (m: { status: string; progress: number }) => {
            if (!progressCb) return;
            progressCb(m.status.startsWith('recognizing') ? 'reading' : 'loading', m.progress ?? 0);
          },
        }),
      )
      .then(resolve, reject)
      .finally(() => clearTimeout(timer));
  }).catch((e: unknown) => {
    workerPromise = null;
    throw e;
  });
  return workerPromise;
}

/**
 * 사진을 인식하기 좋게 다듬는다: 가로 1600–2400px 로 맞추고, 흑백으로 바꾼 뒤 명암을 늘린다.
 * 인쇄 결과지 사진은 그림자·누런 종이 때문에 대비가 낮은 경우가 많다.
 */
async function preprocess(file: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(file);
  const target = Math.min(2400, Math.max(1600, bitmap.width));
  const scale = target / bitmap.width;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('이 기기에서는 사진을 처리할 수 없습니다.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  binarize(img.data, canvas.width, canvas.height);
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * 적응형 이진화: 각 점을 주변(약 글자 2–3개 크기) 평균 밝기와 비교해 검정·흰색으로 나눈다.
 * 전체 기준 하나로 자르면 그림자 진 쪽이 통째로 검게 되지만, 주변 기준이면 그림자·누런 종이·잡티가 사라진다.
 * 먼저 3×3 평균으로 잡티를 누그러뜨린다. 적분 영상으로 계산해 큰 사진도 빠르다.
 */
export function binarize(d: Uint8ClampedArray, w: number, h: number, radius = Math.max(12, Math.round(w / 80)), k = 0.12) {
  const n = w * h;
  const gray = new Float32Array(n);
  for (let i = 0, p = 0; p < n; i += 4, p++) gray[p] = 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!;

  // 적분 영상(가로·세로 누적합)
  const integral = (src: Float32Array) => {
    const s = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) {
        row += src[y * w + x]!;
        s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1]! + row;
      }
    }
    return s;
  };
  const boxMean = (s: Float64Array, x: number, y: number, r: number) => {
    const x0 = Math.max(0, x - r);
    const y0 = Math.max(0, y - r);
    const x1 = Math.min(w, x + r + 1);
    const y1 = Math.min(h, y + r + 1);
    const sum = s[y1 * (w + 1) + x1]! - s[y0 * (w + 1) + x1]! - s[y1 * (w + 1) + x0]! + s[y0 * (w + 1) + x0]!;
    return sum / ((x1 - x0) * (y1 - y0));
  };

  const s1 = integral(gray);
  const smooth = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) smooth[y * w + x] = boxMean(s1, x, y, 1);
  const s2 = integral(smooth);
  for (let y = 0, p = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, p++, i += 4) {
      const v = smooth[p]! < boxMean(s2, x, y, radius) * (1 - k) ? 0 : 255;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
  }
}

/** 사진에서 단어와 위치를 읽는다 */
export async function recognizeWords(file: Blob, onProgress?: OcrProgress): Promise<OcrWord[]> {
  progressCb = onProgress ?? null;
  try {
    const [worker, canvas] = await Promise.all([getWorker(), preprocess(file)]);
    const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
    const words: OcrWord[] = [];
    let lineNo = 0;
    for (const block of data.blocks ?? []) {
      for (const para of block.paragraphs) {
        for (const line of para.lines) {
          for (const w of line.words) words.push({ text: w.text, bbox: w.bbox, line: lineNo });
          lineNo++;
        }
      }
    }
    return words;
  } finally {
    progressCb = null;
  }
}
