import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { inbodyReaderPlugin } from './server/inbodyReader.ts';
import { swPrecache } from './scripts/swPrecache.ts';

export default defineConfig(({ mode }) => {
  // 접두사 없이 .env 를 읽어 서버 쪽(인바디 사진 판독)에서만 쓴다. 클라이언트 번들에는 VITE_ 변수만 들어간다.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), inbodyReaderPlugin({ apiKey: env.ANTHROPIC_API_KEY || undefined }), swPrecache()],
    server: { port: 5180 },
    preview: { port: 4180 },
  };
});
