// 인바디 결과지 사진 판독 엔드포인트 (POST /api/inbody/read).
// vite dev / vite preview 서버에 미들웨어로 붙는다. API 키는 서버에만 있고 브라우저로 나가지 않는다.
// 정적 호스팅으로 배포할 때는 readInBodyImage() 를 서버리스 함수에서 그대로 불러 쓰면 된다.
import type { IncomingMessage, ServerResponse } from 'node:http';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { Plugin } from 'vite';
import { z } from 'zod';
import { FIELDS, type FieldKey } from '../src/lib/inbodyFields.ts';

const MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
type MediaType = (typeof MEDIA_TYPES)[number];
const MAX_BODY_BYTES = 8 * 1024 * 1024;

// 결과지 항목은 src/lib/inbodyFields.ts 의 FIELDS 와 같은 이름을 쓴다.
const values = Object.fromEntries(
  FIELDS.map((f) => [f.key, z.number().nullable().describe(`${f.label}${f.unit ? ` (${f.unit})` : ''} — 결과지 표기 "${f.en}". 없거나 읽을 수 없으면 null`)]),
) as Record<FieldKey, z.ZodNullable<z.ZodNumber>>;

const SheetSchema = z.object({
  is_inbody_sheet: z.boolean().describe('사진이 체성분 분석(인바디 등) 결과지 또는 인바디 앱 화면이면 true'),
  kind: z.enum(['printed', 'screenshot', 'other']).describe('인쇄된 결과지 사진이면 printed, 앱·웹 화면 캡처면 screenshot'),
  date: z.string().nullable().describe('측정일. YYYY-MM-DD 형식. 결과지에 없거나 읽을 수 없으면 null'),
  height_cm: z.number().nullable().describe('신장 cm'),
  values: z.object(values).describe('측정값. 표준 범위·목표값·이전 측정값이 아닌 이번 측정값만'),
  notes: z.string().describe('흐리거나 가려져 확신이 없는 항목이 있으면 한국어로 짧게. 없으면 빈 문자열'),
});

export type InBodySheet = z.infer<typeof SheetSchema>;

const SYSTEM = `체성분 분석 결과지(인바디 등) 사진에서 수치를 읽어 옮기는 일을 합니다.
읽은 값은 앱이 항목끼리 맞는지 검사한 뒤 바로 기록에 저장하므로, 추측하지 말고 확실하지 않은 값은 null 로 둡니다.
- 결과지에 인쇄된 측정값만 옮깁니다. 표준 범위, 목표값, 조절량, 이전 측정값과 혼동하지 않습니다.
- 숫자가 흐리거나 잘려서 확실히 읽을 수 없으면 그 항목은 null 로 두고 notes 에 이유를 적습니다.
- 단위가 lb 이면 kg 으로 바꿉니다(1 lb = 0.4536 kg).
- 인바디 앱 화면 캡처도 받습니다. 화면에 보이는 항목만 채우고 나머지는 null 로 둡니다.
- 부위별 분석은 사람 모양 그림의 kg 값(오른팔·왼팔·몸통·오른다리·왼다리)을 옮기고, % 값은 옮기지 않습니다.
- 체성분 결과지가 아니면 is_inbody_sheet 를 false 로 하고 나머지는 null 로 둡니다.`;

export async function readInBodyImage(client: Anthropic, data: string, mediaType: MediaType): Promise<InBodySheet> {
  const res = await client.beta.messages.parse({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    // 안전 분류기가 요청을 거절하면 API 가 같은 요청을 대체 모델로 다시 실행한다.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    output_config: { effort: 'low', format: betaZodOutputFormat(SheetSchema) },
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data } },
          { type: 'text', text: '이 결과지의 측정값을 읽어 주세요.' },
        ],
      },
    ],
  });
  if (res.stop_reason === 'refusal') throw new ReadError(422, '이 사진은 판독할 수 없습니다. 수치를 직접 입력해 주세요.');
  if (!res.parsed_output) throw new ReadError(502, '판독 결과를 해석하지 못했습니다. 다시 시도해 주세요.');
  return res.parsed_output;
}

class ReadError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) {
        reject(new ReadError(413, '사진 용량이 너무 큽니다.'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export function inbodyReaderPlugin(opts: { apiKey?: string }): Plugin {
  let client: Anthropic | null = null;
  // 키가 없으면 SDK 기본 경로(환경 변수, `ant auth login` 프로필)로 자격 증명을 찾는다.
  const getClient = () => (client ??= opts.apiKey ? new Anthropic({ apiKey: opts.apiKey }) : new Anthropic());

  // 기다리는 작업은 모두 try 안에서 잡아 응답으로 바꾸므로 거부된 프로미스가 밖으로 새지 않는다.
  // (그래서 .oxlintrc.json 에서 no-async-endpoint-handlers 를 끈다)
  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url?.startsWith('/api/inbody/read')) return next();
    if (req.method !== 'POST') return send(res, 405, { error: 'POST 만 지원합니다.' });
    try {
      const body = JSON.parse(await readBody(req)) as { data?: unknown; mediaType?: unknown };
      const mediaType = MEDIA_TYPES.find((m) => m === body.mediaType);
      if (!mediaType || typeof body.data !== 'string' || body.data.length < 100 || !/^[A-Za-z0-9+/=]+$/.test(body.data)) {
        return send(res, 400, { error: 'JPG, PNG, WEBP 사진만 읽을 수 있습니다.' });
      }
      const sheet = await readInBodyImage(getClient(), body.data, mediaType);
      send(res, 200, { sheet });
    } catch (err) {
      if (err instanceof ReadError) return send(res, err.status, { error: err.message });
      if (err instanceof SyntaxError) return send(res, 400, { error: '요청 형식이 올바르지 않습니다.' });
      if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
        return send(res, 503, { error: '사진 판독이 설정되지 않았습니다. .env 의 ANTHROPIC_API_KEY 를 확인하세요.', code: 'not_configured' });
      }
      if (err instanceof Anthropic.RateLimitError) return send(res, 429, { error: '요청이 많습니다. 잠시 후 다시 시도해 주세요.' });
      if (err instanceof Anthropic.APIConnectionError) return send(res, 502, { error: '판독 서버에 연결하지 못했습니다.' });
      if (err instanceof Anthropic.APIError) return send(res, 502, { error: `판독에 실패했습니다 (${err.status ?? '오류'}).` });
      // 자격 증명이 전혀 없으면 SDK 가 요청 전에 일반 Error 를 던진다.
      console.error('[inbody/read]', err);
      send(res, 503, { error: '사진 판독이 설정되지 않았습니다. .env 의 ANTHROPIC_API_KEY 를 확인하세요.', code: 'not_configured' });
    }
  };

  return {
    name: 'minimal-pt-inbody-reader',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
