// 인바디 결과지 사진·앱 스크린샷에서 수치를 읽어 온다. 판독 엔진은 두 가지다.
//  - ocr(기본): 기기 안에서 도는 글자 인식(src/lib/ocr). 서버·API 키가 필요 없고 오프라인에서도 동작
//  - claude    : 서버(/api/inbody/read)의 Claude 비전. 더 정확하지만 API 키와 서버가 필요해 꺼 둔다.
//               켜려면 .env 에 VITE_INBODY_READER=claude 와 ANTHROPIC_API_KEY 를 넣는다(앱은 VITE_API_BASE 도).
// 어느 엔진이든 결과는 SheetResult 로 같고, 저장 여부는 inbodyFields.decideApply 가 정한다.
import { FIELDS, roundField, type FieldKey, type FieldValues } from './inbodyFields';
import type { OcrProgress } from './ocr/engine';
import { parseSheet } from './ocr/parseSheet';
import { apiUrl, serverAvailable } from './platform';

export type ReaderEngine = 'ocr' | 'claude';
export const READER_ENGINE: ReaderEngine = import.meta.env.VITE_INBODY_READER === 'claude' && serverAvailable ? 'claude' : 'ocr';

export interface SheetResult {
  is_inbody_sheet: boolean;
  kind: 'printed' | 'screenshot' | 'other';
  date: string | null;
  height_cm: number | null;
  values: Record<FieldKey, number | null>;
  notes: string;
}

/** 판독 결과를 입력값으로 바꾼다. 읽지 못한 항목(null)은 빼고 결과지 자릿수로 맞춘다. */
export function sheetToValues(s: SheetResult): FieldValues {
  const out: FieldValues = {};
  for (const def of FIELDS) {
    const v = s.values?.[def.key];
    if (typeof v === 'number' && Number.isFinite(v)) out[def.key] = roundField(def.key, v);
  }
  return out;
}

const NOT_SHEET = '인바디 결과지로 보이지 않습니다. 결과지 전체가 나오게 밝은 곳에서 반듯하게 다시 찍거나, 수치를 직접 입력해 주세요.';

async function readWithOcr(file: File, onProgress?: OcrProgress): Promise<SheetResult> {
  const { recognizeWords } = await import('./ocr/engine');
  let words;
  try {
    words = await recognizeWords(file, onProgress);
  } catch (e) {
    throw new Error('사진을 읽지 못했습니다. JPG·PNG 사진인지 확인하고 다시 시도해 주세요.', { cause: e });
  }
  const parsed = parseSheet(words);
  if (parsed.labelsFound < 2) throw new Error(NOT_SHEET);
  const values = Object.fromEntries(FIELDS.map((f) => [f.key, parsed.values[f.key] ?? null])) as Record<FieldKey, number | null>;
  return { is_inbody_sheet: true, kind: 'other', date: parsed.date, height_cm: parsed.heightCm, values, notes: '' };
}

/** 긴 변을 줄이고 JPEG 로 바꿔 전송량을 줄인다. 결과지 글자를 읽기엔 1800px 이면 충분하다. */
async function toJpegBase64(file: File, maxSide = 1800): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('이 브라우저에서는 사진을 처리할 수 없습니다.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.9).split(',')[1] ?? '';
}

async function readWithClaude(file: File): Promise<SheetResult> {
  let data: string;
  try {
    data = await toJpegBase64(file);
  } catch {
    throw new Error('사진을 열 수 없습니다. JPG 또는 PNG 파일인지 확인하세요.');
  }
  let res: Response;
  try {
    res = await fetch(apiUrl('/api/inbody/read'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mediaType: 'image/jpeg', data }),
    });
  } catch {
    throw new Error('판독 서버에 연결하지 못했습니다. 네트워크를 확인하세요.');
  }
  if (!(res.headers.get('content-type') ?? '').includes('application/json')) {
    throw new Error('이 배포에는 사진 판독 서버가 없습니다. 수치를 직접 입력해 주세요.');
  }
  const body = (await res.json()) as { sheet?: SheetResult; error?: string };
  if (!res.ok || !body.sheet) throw new Error(body.error ?? '사진 판독에 실패했습니다.');
  if (!body.sheet.is_inbody_sheet) throw new Error(NOT_SHEET);
  return body.sheet;
}

export function readInBodyPhoto(file: File, onProgress?: OcrProgress): Promise<SheetResult> {
  return READER_ENGINE === 'claude' ? readWithClaude(file) : readWithOcr(file, onProgress);
}
