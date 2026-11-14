// claude.ai 아티팩트로 게시할 빌드: 상대 경로(--base ./), 확인 창 대체·서비스 워커 끄기(VITE_ARTIFACT=1).
// 결과는 dist-artifact/ (git 제외). 그 화면은 서비스 워커를 막으므로 sw.js 는 지운다.
import { execSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

execSync('npx vite build --base ./ --outDir dist-artifact --emptyOutDir', { stdio: 'inherit', env: { ...process.env, VITE_ARTIFACT: '1' } });
rmSync('dist-artifact/sw.js', { force: true });
// 아티팩트는 .glb 같은 바이너리 파일을 내보내지 않는다: base64 글자 파일로 바꿔 싣는다(src/lib/body3d/viewer.ts)
writeFileSync('dist-artifact/models/body.glb.b64.txt', readFileSync('dist-artifact/models/body.glb').toString('base64'));
rmSync('dist-artifact/models/body.glb');
console.log('dist-artifact/ 준비 완료');
