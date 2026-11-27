// 빌드가 끝나면 dist/sw.js 의 자리표시(BUILD, PRECACHE)를 빌드 결과물 목록으로 채운다.
// 처음 방문 직후 오프라인이 돼도 앱이 열리도록, 지연 로딩 조각까지 모두 미리 캐시한다.
// OCR 데이터(/ocr/, 수 MB)는 사진 판독을 켤 때만 쓰므로 미리 캐시하지 않는다.
// 3D 모델(/models/, 약 2MB)도 운동 백과의 종목을 처음 열 때 받아 그때 캐시한다(오프라인이면 기존 그림으로 대신한다).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';

const SKIP = [/^sw\.js$/, /^index\.html$/, /\.map$/, /^ocr\//, /^models\//, /^thumbs\//];

function walk(dir: string, root = dir): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p, root) : [relative(root, p).replaceAll('\\', '/')];
  });
}

/** 테스트용: 파일 목록 → 미리 캐시할 URL 목록. base 는 사이트 경로(GitHub Pages 면 /minimal-pt-app/) */
export function precacheList(files: string[], base = '/'): string[] {
  return [base, ...files.filter((f) => !SKIP.some((re) => re.test(f))).sort().map((f) => `${base}${f}`)];
}

export function swPrecache(): Plugin {
  let outDir = 'dist';
  let base = '/';
  return {
    name: 'minimal-pt-sw-precache',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
      base = c.base;
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js');
      const urls = precacheList(walk(outDir), base);
      const hash = createHash('sha256');
      for (const u of urls) hash.update(u === base ? readFileSync(join(outDir, 'index.html')) : readFileSync(join(outDir, u.slice(base.length))));
      // 서비스 워커 코드가 바뀌어도 캐시를 새로 만든다
      const src = readFileSync(swPath, 'utf8');
      hash.update(src);
      const build = hash.digest('hex').slice(0, 10);
      const out = src.replace("'__BUILD__'", JSON.stringify(build)).replace(/\/\*__PRECACHE__\*\/\s*\[[^\]]*\]/, JSON.stringify(urls));
      if (out === src || out.includes('__BUILD__') || out.includes('__PRECACHE__')) throw new Error('sw.js 자리표시를 채우지 못했습니다');
      writeFileSync(swPath, out);
    },
  };
}
