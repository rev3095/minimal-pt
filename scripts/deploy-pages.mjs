// GitHub Pages 배포: 코드 저장소(rev3095/minimal-pt)는 비공개로 두고, 빌드 결과만 공개 저장소에 올려 Pages 로 보여 준다.
// 무료 계정은 비공개 저장소로 Pages 를 만들 수 없어서 이렇게 나눴다.
//   npm run deploy:pages            빌드(dist-pages/) 후 공개 저장소 main 에 한 커밋으로 올림
//   npm run deploy:pages -- --dry   빌드만 하고 올리지 않음
// 사이트: https://rev3095.github.io/minimal-pt-app/
// 공개 저장소 커밋에는 GitHub 의 noreply 주소를 써서 개인 이메일이 드러나지 않게 한다.
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const REPO = 'rev3095/minimal-pt-app';
const BASE = '/minimal-pt-app/';
const OUT = 'dist-pages';
const AUTHOR = { name: 'rev3095', email: '105554258+rev3095@users.noreply.github.com' };

const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', ...opts });

run(`npx vite build --base ${BASE} --outDir ${OUT} --emptyOutDir`);
// 밑줄로 시작하는 파일도 그대로 내보내도록(Jekyll 처리 끄기)
writeFileSync(join(OUT, '.nojekyll'), '');

if (process.argv.includes('--dry')) {
  console.log(`${OUT}/ 준비 완료(올리지 않음)`);
  process.exit(0);
}

const rev = execSync('git rev-parse --short HEAD').toString().trim();
const dir = mkdtempSync(join(tmpdir(), 'minimal-pt-pages-'));
try {
  cpSync(OUT, dir, { recursive: true });
  const env = { ...process.env, GIT_AUTHOR_NAME: AUTHOR.name, GIT_AUTHOR_EMAIL: AUTHOR.email, GIT_COMMITTER_NAME: AUTHOR.name, GIT_COMMITTER_EMAIL: AUTHOR.email };
  run('git init -q -b main', { cwd: dir });
  run('git add -A', { cwd: dir });
  run(`git commit -q -m "배포: minimal-pt ${rev}"`, { cwd: dir, env });
  // 빌드 결과만 담는 저장소라 기록을 쌓지 않고 매번 덮어쓴다
  run(`git push -q -f https://github.com/${REPO}.git main`, { cwd: dir });
  console.log(`올림: https://github.com/${REPO} → https://rev3095.github.io${BASE}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
