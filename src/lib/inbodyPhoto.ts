// 인바디 결과지 사진을 서버(/api/inbody/read)로 보내 수치를 읽어 온다.
// 읽은 값은 입력 칸을 채우기만 하고, 저장은 사용자가 확인한 뒤에 한다.
import { apiUrl, serverAvailable } from './platform';

export interface SheetResult {
  is_inbody_sheet: boolean;
  date: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  skeletal_muscle_mass_kg: number | null;
  body_fat_mass_kg: number | null;
  percent_body_fat: number | null;
  bmr_kcal: number | null;
  visceral_fat_level: number | null;
  inbody_score: number | null;
  notes: string;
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

export async function readInBodyPhoto(file: File): Promise<SheetResult> {
  if (!serverAvailable) throw new Error('앱에서 사진 판독을 쓰려면 판독 서버 주소(VITE_API_BASE)를 설정해야 합니다. 수치를 직접 입력해 주세요.');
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
  if (!body.sheet.is_inbody_sheet) throw new Error('체성분 결과지로 보이지 않습니다. 결과지 전체가 나오게 다시 찍어 주세요.');
  return body.sheet;
}
