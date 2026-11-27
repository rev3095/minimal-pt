# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트

Minimal PT: 인바디 기록을 바탕으로 루틴 추천·운동 기록 평가·식단·연령대 비교를 하는 앱. React 19 + TypeScript 7 + Vite 8, 같은 웹 빌드를 Capacitor 8로 안드로이드·iOS 앱에 싣는다. 백엔드 없음, 데이터는 기기 localStorage에만 저장.

- 사용자에게 하는 답변과 화면 문구, 문서, 커밋 메시지는 모두 한국어. UI 문구는 쉬운 말로 쓴다.
- `.env`는 내용을 읽거나 출력하지 않는다(있는지만 확인). 형제 폴더(`handal-salgi` 등)는 건드리지 않는다. 코드 저장소는 GitHub 비공개 `rev3095/minimal-pt`(origin, 기본 브랜치 master). 푸시는 사용자가 요청할 때만 한다.

## 명령

```bash
npm run dev            # http://localhost:5180
npm run check          # oxlint + tsc --noEmit + vitest + vite build (커밋 전 기준)
npm test               # vitest run
npx vitest run src/lib/diet.test.ts          # 파일 하나
npx vitest run -t "테스트 이름 일부"           # 이름으로 고르기
npm run lint           # oxlint (typescript-eslint가 TS7 미지원이라 eslint 대신)
npm run preview        # 빌드 결과 http://localhost:4180
npm run build:artifact # claude.ai 아티팩트 게시용 빌드 → dist-artifact/
npm run deploy:pages   # GitHub Pages 배포(--dry 면 빌드만): 빌드 결과만 공개 저장소 rev3095/minimal-pt-app 에 올림
npm run app:sync       # 웹 빌드 후 android/ios에 복사 (app:android, app:apk, app:ios)
```

- 화면 미리보기는 `.claude/launch.json`의 `minimal-pt`(5180), `minimal-pt-preview`(4180).
- `?demo=1`을 붙여 열면 샘플 데이터로 바로 들어간다.
- 포맷은 prettier `--single-quote --print-width 180` 스타일에 맞춘다(기본 설정으로 돌리면 파일 전체가 바뀐다).

## 구조의 큰 그림

- **셸과 라우팅**: `src/App.tsx`가 탭 셸이고 화면은 `src/pages/*`. 해시 라우팅(`#/home`, `#/wiki?ex=bench` 등)은 `src/lib/router.ts`. 새 화면은 `Route` 유니온·`ROUTES`·`App.tsx`의 `PAGES`/`TITLE`(필요하면 `TABS`)에 함께 추가한다. router는 뒤로가기 스크롤 복원과 앱 내 이동 깊이도 관리한다(`docs/UX_NAV.md`).
- **상태**: `src/lib/store.ts` 하나. 계정별 localStorage JSON(`minimalpt.data.<accountId>`)을 `useSyncExternalStore`로 구독하고, 변경은 `actions`로만 한다. 데이터 모양은 `src/lib/types.ts`의 `UserData`/`emptyData()`. 필드를 추가하면 `emptyData`, 백업 검증(`backup.ts`, zod), 데모 데이터(`demo.ts`)를 함께 맞춘다.
- **도메인 로직은 전부 `src/lib`의 순수 함수**(외부 API 없음): 인바디 분석 `body.ts`, 프로그램 추천 `programs.ts`/`archive.ts`/`adapt.ts`, 주간 볼륨 `volume.ts`, 세트 강도·디로드 `effort.ts`, 진행·증량 `session.ts`/`progression.ts`, 루틴·오늘 운동 편집 `customize.ts`, 식단 `nutrition.ts`/`diet.ts`, 기준치 비교 `cohort.ts`/`growth.ts`, 유산소(MET·30분 세션·타이머·직접 기록·WHO 환산) `cardio.ts`, 운동 현황(주별·월별 합계·유산소 합산·연속 주·개인 기록) `stats.ts`와 소모 칼로리 `burn.ts`(백과 데이터를 쓰므로 현황 화면만). 화면은 이 함수들을 부르기만 한다. 근거 문헌은 `sources.ts`/`wikiSources.ts`에 모으고 화면에 출처를 표시한다.
- **운동 백과**: 데이터는 `src/data/wiki/*`(근육별), 조회는 `src/lib/wiki.ts`, 화면은 `pages/Wiki.tsx`(lazy). 종목 id는 `exercises.ts`/`guides.ts`와 공유된다. 2D 자세 그림은 `lib/figure.ts` + `components/Figure.tsx`.
- **3D 근육 모델·시연**(`docs/MODEL3D.md`, 컷 작성 규칙 `docs/MODEL3D_AUTHORING.md`): `public/models/body.glb`(Z-Anatomy 파생, **CC BY-SA 4.0**, 저작자 표시 유지)를 three.js로 그린다. `src/lib/body3d/`의 `solve.ts`(자세→뼈), `muscles.ts`(근육 이름→모델 구역), `gear.ts`(기구), `demo.ts`(종목별 컷), `cuts.ts`(three.js 없이 컷 글만 구함: 백과 화면이 three.js를 미리 받지 않게), `viewer.ts`/`stage.ts`(렌더·재생). 손수 짠 컷은 `src/data/wiki3d/*`, 없으면 `from2d.ts`가 2D 자세에서 자동 변환. WebGL2가 없으면 2D SVG로 대신한다. 모델 재생성은 `tools/model/`(원본 FBX `tools/model/raw/`는 git 제외), 목록 타일 `public/thumbs/*.webp`는 `tools/model/thumbs.py`로 다시 만든다. `dev3d.html`/`src/dev3d.ts`는 개발용 3D 미리보기.
- **대화상자**: 브라우저 `confirm` 대신 `components/Dialog.tsx`(뒤로가기로 닫힘). 아티팩트 빌드에서는 `window.confirm`이 자동 승인된다.
- **웹/앱 차이**는 `src/lib/platform.ts` 한 곳에서 가른다. 기능 스위치는 `src/lib/features.ts`(인바디 사진 판독 `PHOTO_IMPORT_ENABLED = false`로 꺼 둠).
- **서버 코드**: `server/inbodyReader.ts`는 Vite 플러그인으로 dev/preview에만 `POST /api/inbody/read`(Claude 비전)를 붙인다. 정적 배포에는 없다. `@anthropic-ai/sdk`는 이 파일만 쓴다.
- **서비스 워커**: `public/sw.js`의 `'__BUILD__'`, `/*__PRECACHE__*/[]` 자리표시를 빌드 후 `scripts/swPrecache.ts`가 채운다(빌드 해시에 sw.js 소스 포함). `/ocr/`, `/models/`, `/thumbs/`는 미리 캐시하지 않고 처음 쓸 때 캐시한다.
- **아티팩트 빌드**(`scripts/build-artifact.mjs`, `VITE_ARTIFACT=1`): `--base ./`, 서비스 워커 등록 안 함. 아티팩트는 .glb 같은 바이너리를 못 내보내 모델을 `models/body.glb.b64.txt`(base64)로 바꿔 싣는다(`viewer.ts`의 `loadModel`). 게시본은 claude.ai 아티팩트(slug `3fcdc36f-b1cd-4cdf-90bb-824b4bc9ccad`).
- **GitHub Pages**(`scripts/deploy-pages.mjs`): 무료 계정은 비공개 저장소로 Pages 를 못 만들어, `--base /minimal-pt-app/`로 빌드한 `dist-pages/`만 공개 저장소 `rev3095/minimal-pt-app`의 main 에 덮어써 올린다(커밋은 noreply 주소). 사이트 https://rev3095.github.io/minimal-pt-app/ . 하위 경로에서도 돌도록 서비스 워커·매니페스트·미리 캐시 목록은 사이트 경로(`BASE_URL`)를 기준으로 한다.

## 테스트

- 로직: `src/lib/*.test.ts`, `src/lib/body3d/body3d.test.ts`. 화면 흐름: `src/app.test.tsx`, `src/components/Dialog.test.tsx`(jsdom + Testing Library).
- vitest는 `.claude/**`(다른 세션의 worktree)를 제외한다.
- CI(`.github/workflows/check.yml`)가 푸시마다 `npm run check`를 돌린다.

## 문서

`docs/ROADMAP.md`(마일스톤 P#-M#), `docs/REPORT.md`(현황·수치), `docs/ROUTINE_SOURCES.md`, `docs/WIKI.md`, `docs/MODEL3D*.md`, `docs/UX_NAV.md`. 기능을 끝내면 ROADMAP·REPORT의 해당 항목과 테스트 수를 갱신한다.
