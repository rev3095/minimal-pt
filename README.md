# Minimal PT

인바디(체성분) 기록을 바탕으로 운동 루틴을 추천하고, 운동 기록을 평가하며, 같은 연령대·성별 기준치와 비교해 주는 미니멀 퍼스널 트레이닝 웹앱입니다. 모바일 우선 PWA이며, 데이터는 브라우저 `localStorage`에만 저장됩니다.

## 화면

| 경로 | 화면 | 내용 |
| --- | --- | --- |
| (로그인 전) | Login | 이름만 넣는 로컬 로그인, 구글 로그인(설정 시), 샘플 데이터 체험 |
| (프로필 없음) | Onboarding | 성별·생년·경력·주당 운동 일수·장비 등 프로필 입력 |
| `#/home` | Home | 요약 대시보드 |
| `#/inbody` | InBody | 인바디 수치 입력·이력, 결과지 사진 판독 |
| `#/routine` | Routine | 프로그램 추천과 오늘의 운동 진행 |
| `#/log` | Log | 운동 기록과 평가 |
| `#/compare` | Compare | 연령대·성별 기준치 비교 |
| `#/settings` | Settings | 프로필 수정, 데이터 내보내기(JSON)·초기화, 로그아웃 |

`?demo=1`을 붙여 열면 샘플 데이터로 바로 들어갑니다.

## 실행

Node 24 / npm 11 기준입니다.

```bash
npm install
npm run dev        # http://localhost:5180
npm run build      # 타입체크 후 dist/ 생성
npm run preview    # http://localhost:4180 (빌드 결과 + 사진 판독 API)
npm run typecheck
npm test
```

## 환경 변수

`.env.example`을 `.env`로 복사해 채웁니다. 둘 다 비워도 앱은 동작합니다(로컬 로그인 + 수동 입력).

| 이름 | 쓰는 곳 | 용도 |
| --- | --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | 브라우저 | 구글 로그인 버튼 활성화. OAuth 클라이언트의 승인된 원본에 `http://localhost:5180` 추가 필요 |
| `ANTHROPIC_API_KEY` | 서버(vite dev/preview)만 | 인바디 결과지 사진 판독. 브라우저 번들에 포함되지 않음 |

## 서버 구성

별도 백엔드는 없습니다. `server/inbodyReader.ts`가 Vite 플러그인으로 dev/preview 서버에 `POST /api/inbody/read` 미들웨어를 붙입니다.

- 브라우저(`src/lib/inbodyPhoto.ts`)가 사진을 긴 변 1800px JPEG로 줄여 base64로 전송합니다(본문 최대 8MB).
- 서버가 `@anthropic-ai/sdk`로 Claude 비전(`claude-opus-5-5`, zod 스키마 구조화 출력)을 호출해 측정일·신장·체중·골격근량·체지방량·체지방률·기초대사량·내장지방레벨·인바디 점수를 읽습니다.
- 읽은 값은 입력 칸만 채우고, 저장은 사용자가 확인한 뒤에 합니다.

`@anthropic-ai/sdk`를 쓰는 곳은 이 파일 하나뿐입니다. 루틴 추천·평가·비교는 모두 `src/lib`의 규칙 기반 로직이며 외부 API를 쓰지 않습니다.

## 폴더 구조

```
index.html            진입 HTML (PWA 메타)
vite.config.ts        Vite 설정, 사진 판독 플러그인 연결
server/
  inbodyReader.ts     /api/inbody/read 미들웨어 (Claude 비전)
src/
  main.tsx, App.tsx   부트스트랩, 탭 셸과 해시 라우팅
  pages/              화면 8개
  components/         차트(SVG), 프로필 폼, 공용 UI
  lib/
    store.ts          계정별 localStorage 저장소
    auth.ts           로컬/구글 로그인
    body.ts           인바디 분석
    programs.ts       프로그램 라이브러리와 추천 점수
    evaluate.ts       운동 평가
    cohort.ts         연령대·성별 기준치(추정치)
    training.ts, progress.ts, session.ts, exercises.ts, derived.ts, format.ts, types.ts, demo.ts
    logic.test.ts     vitest 단위 테스트
public/               manifest, 서비스 워커, 아이콘
```

## 알려진 문제와 한계

- **사진 판독은 dev/preview 서버에서만 동작합니다.** `dist/`를 정적 호스팅하면 `/api/inbody/read`가 없어 수동 입력만 됩니다. 배포하려면 `readInBodyImage()`를 서버리스 함수 등으로 옮겨야 합니다.
- **사진 판독 API 호출은 실제 키로 검증된 기록이 없습니다.** `server-side-fallback-2026-07-01` 베타와 `fallbacks` 옵션이 현재 API에서 유효한지 확인이 필요합니다.
- **비교 기준치는 실제 사용자 평균이 아닌 추정 참고치입니다**(`src/lib/cohort.ts`, 화면에 표시됨).
- **데이터는 기기 한 대의 localStorage에만 있습니다.** 기기 간 동기화가 없고, 브라우저 데이터를 지우면 사라집니다(설정에서 내보내기 가능).
- **구글 ID 토큰을 서버에서 검증하지 않습니다.** 브라우저에서 디코드해 표시용으로만 씁니다. 서버 저장을 붙이면 반드시 서버 검증이 필요합니다.
- 테스트는 `src/lib` 로직만 다룹니다(화면·서버 미들웨어 테스트 없음). 린터 설정이 없습니다.
