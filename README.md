# Minimal PT

인바디(체성분) 기록을 바탕으로 운동 루틴을 추천하고, 운동 기록을 평가하며, 같은 연령대·성별 기준치와 비교해 주는 미니멀 퍼스널 트레이닝 앱입니다. **같은 코드로 웹(PWA)과 안드로이드·iOS 앱을 함께 만듭니다**(Capacitor). 데이터는 기기의 `localStorage`에만 저장됩니다.

## 화면

| 경로 | 화면 | 내용 |
| --- | --- | --- |
| (로그인 전) | Login | 이름만 넣는 로컬 로그인, 구글 로그인(설정 시), 샘플 데이터 체험 |
| (프로필 없음) | Onboarding | 성별·생년·경력·주당 운동 일수·장비 등 프로필 입력 |
| `#/home` | Home | 요약 대시보드 |
| `#/inbody` | InBody | 결과지 칸 순서대로 직접 입력(22개 항목, 필수 3개), 이력. 사진 판독은 만들어 두고 꺼 둠 |
| `#/routine` | Routine | 목표(감량·리컴포지션·증량·유지·근력) 선택, 앱 추천 프로그램과 해외 유명 루틴(원본/목적 맞춤 보완), 볼륨 평가·편집 |
| `#/log` | Log | 운동 진행(증량 안내·세트 강도·휴식 타이머·자세 요령), 디로드 제안, 기록 |
| `#/stats` | Stats | 운동 현황: 이번 주 목표 진행·연속 달성 주, 주별(요일 막대)/월별(달력) 횟수·예상 소모 칼로리·볼륨·세트, 루틴 대비, 부위별 세트, 개인 기록. 날짜를 누르면 그날 기록 |
| `#/diet` | Diet | 날짜별 식단 직접 기록(끼니·음식·열량·탄단지), 인바디 기준 목표에서 시작해 직접 조정 |
| `#/wiki` | Wiki | 운동 백과: 근육별 94종목, 3D 근육 모델 시연(컷·회전·재생, WebGL2가 없으면 SVG 그림), 운동법·자극 지점·처방, 루틴 찾아보기 |
| `#/guide` | Guide | 식단(목표 열량·속도 점검·식단 예시·보충제·생활 습관), 운동 원칙(강도·휴식·워밍업·증량·디로드·회복), 유산소·HIIT(30분 루틴 타이머·걸린 시간 기록·칼로리 비교·근력과 유산소 순서·안전), 종목별 운동 방법 |
| `#/compare` | Compare | 연령대·성별 기준치 비교 |
| `#/settings` | Settings | 프로필 수정, 운동 알림(앱), 백업 내보내기·가져오기(합치기/덮어쓰기), 초기화, 로그아웃 |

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
npm run lint       # oxlint
npm run check      # 린트 + 타입 + 테스트 + 빌드
npm run deploy:pages  # GitHub Pages 배포 → https://rev3095.github.io/minimal-pt-app/
```

### 앱(안드로이드·iOS)

웹 빌드(`dist/`)를 Capacitor가 네이티브 프로젝트(`android/`, `ios/`)에 복사합니다. 화면 코드를 고친 뒤에는 `npm run app:sync`만 다시 하면 됩니다.

```bash
npm run app:sync      # 웹 빌드 후 android/ios 에 복사
npm run app:android   # Android Studio 열기 (에뮬레이터·기기 실행)
npm run app:apk       # 디버그 APK: android/app/build/outputs/apk/debug/app-debug.apk
npm run app:ios       # Xcode 열기 (macOS 필요)
npm run app:assets    # 앱 아이콘·스플래시 다시 만들기 (scripts/make-app-assets.mjs)
```

- 안드로이드는 JDK 21과 Android SDK가 필요합니다. `android/local.properties`(git 제외)에 `sdk.dir`을 적습니다.
- 에뮬레이터가 그래픽 오류로 꺼지면(종료 코드 139) `emulator -avd <이름> -gpu swiftshader_indirect`로 소프트웨어 그래픽을 쓰세요.
- 에뮬레이터는 RAM 4GB 이상을 권합니다. 2GB에서는 메모리 부족으로 앱이 바로 종료됩니다. PC에 adb가 여러 버전 있으면 연결이 offline으로 멈출 수 있으니 Android SDK의 adb 하나만 쓰세요.
- iOS 빌드와 실행은 macOS의 Xcode에서만 됩니다. 프로젝트 파일(`ios/`)은 이 저장소에 있습니다.
- 웹과 앱이 다른 점은 `src/lib/platform.ts` 한 곳에서 가릅니다: 앱에서는 서비스 워커와 구글 웹 로그인을 끄고, 사진 판독은 `VITE_API_BASE` 서버 주소가 있을 때만 씁니다.

## 환경 변수

`.env.example`을 `.env`로 복사해 채웁니다. 둘 다 비워도 앱은 동작합니다(로컬 로그인 + 수동 입력).

| 이름 | 쓰는 곳 | 용도 |
| --- | --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | 브라우저 | 구글 로그인 버튼 활성화. OAuth 클라이언트의 승인된 원본에 `http://localhost:5180` 추가 필요 |
| `VITE_INBODY_READER` | 브라우저 | 사진 판독 엔진. 비우면 기기 안 글자 인식(OCR), `claude` 면 서버의 Claude 비전(현재 꺼 둠) |
| `ANTHROPIC_API_KEY` | 서버(vite dev/preview)만 | Claude 비전 판독용(`VITE_INBODY_READER=claude` 일 때). 브라우저 번들에 포함되지 않음 |
| `VITE_API_BASE` | 앱 빌드 | 앱에서 쓸 판독 서버 주소. 웹은 비워 두면 같은 출처(`/api`) 사용 |

## 인바디 사진 판독 (지금은 꺼 둠)

판독 방식을 정할 때까지 `src/lib/features.ts`의 `PHOTO_IMPORT_ENABLED = false`로 꺼 두었습니다. 화면에는 직접 입력만 보이고, OCR 엔진 파일도 앱에 싣지 않습니다. 켤 때는 그 값을 `true`로 바꾸고 `package.json`에 `"predev": "npm run ocr:assets"`, `"prebuild": "npm run ocr:assets"`를 넣습니다.

기본은 **기기 안에서 도는 글자 인식(OCR)** 입니다. 서버·API 키가 필요 없고, 사진은 기기 밖으로 나가지 않으며, 앱에서는 인터넷 없이도 동작합니다.

1. `src/lib/ocr/engine.ts`: 사진을 흑백으로 바꾸고 적응형 이진화(그림자·누런 종이·잡티 제거)를 한 뒤 tesseract.js(한글+영문)로 단어와 위치를 읽습니다.
2. `src/lib/ocr/parseSheet.ts`: 단어를 행으로 묶고 항목 이름(체중·Weight 등) 오른쪽의 측정값을 고릅니다. 괄호 안 정상 범위, 그래프 눈금 숫자, 적정체중·체중조절 같은 다른 항목은 건너뜁니다.
3. `src/lib/inbodyFields.ts`의 `decideApply`가 항목끼리 맞는지 검사해 바로 저장할지 정합니다.

엔진 파일과 한글 데이터(약 16MB)는 `scripts/copy-ocr-assets.mjs`가 `npm run dev`·`build` 전에 `public/ocr`로 복사합니다(git 제외). `scripts/ocr-sample-sheet.js`는 결과지 비슷한 시험용 이미지를 만드는 개발 도구입니다.

Claude 비전 판독(`server/inbodyReader.ts`)은 코드를 남겨 두고 꺼 두었습니다. 켜려면 `.env`에 `VITE_INBODY_READER=claude`와 `ANTHROPIC_API_KEY`를 넣습니다.

## 서버 구성

별도 백엔드는 없습니다. `server/inbodyReader.ts`가 Vite 플러그인으로 dev/preview 서버에 `POST /api/inbody/read` 미들웨어를 붙입니다.

- 브라우저(`src/lib/inbodyPhoto.ts`)가 사진을 긴 변 1800px JPEG로 줄여 base64로 전송합니다(본문 최대 8MB).
- 서버가 `@anthropic-ai/sdk`로 Claude 비전(`claude-opus-5-5`, zod 스키마 구조화 출력)을 호출해 측정일·신장과 결과지 22개 항목(체성분분석, 골격근·지방분석, 체지방률, 부위별 근육·체지방, 기초대사량, 복부지방률, 내장지방레벨, 인바디 점수)을 읽습니다.
- 읽은 값은 `src/lib/inbodyFields.ts`의 `decideApply`가 검사합니다. 체중·골격근량·체지방량이 있고, 체수분+단백질+무기질+체지방량 ≈ 체중 같은 항목 간 관계가 맞으면 바로 저장하고 화면에 되돌리기·수정을 보여 줍니다. 하나라도 어긋나면 저장하지 않고 입력 칸만 채웁니다.
- 판독 항목 목록은 `inbodyFields.ts`의 `FIELDS` 하나로, 서버 스키마·입력 화면·백업 검증이 함께 씁니다.

`@anthropic-ai/sdk`를 쓰는 곳은 이 파일 하나뿐입니다. 루틴 추천·평가·비교는 모두 `src/lib`의 규칙 기반 로직이며 외부 API를 쓰지 않습니다.

## 폴더 구조

```
index.html            진입 HTML (PWA 메타)
vite.config.ts        Vite 설정, 사진 판독 플러그인 연결
capacitor.config.ts   앱 설정 (appId app.minimalpt, webDir dist)
android/, ios/        Capacitor 네이티브 프로젝트
server/
  inbodyReader.ts     /api/inbody/read 미들웨어 (Claude 비전)
src/
  main.tsx, App.tsx   부트스트랩, 탭 셸과 해시 라우팅
  pages/              화면 11개
  components/         차트(SVG), 프로필 폼, 공용 UI
  lib/
    store.ts          계정별 localStorage 저장소
    auth.ts           로컬/구글 로그인
    body.ts           인바디 분석
    programs.ts       프로그램 라이브러리(앱 11개 + 해외 공개 루틴 13개)와 추천 점수
    archive.ts        해외 공개 루틴 불러오기 (src/data/archive-programs.json)
    volume.ts         부위별 주간 세트 추천(경력·목적·나이·체성분)
    adapt.ts          프로그램을 목적에 맞게 보완
    effort.ts         세트 강도·휴식·디로드
    guides.ts         종목별 자세 요령·대체 종목
    nutrition.ts      식단: 매크로 배분, 하루 식단 예시
    sources.ts        근거 문헌
    platform.ts       웹/앱 차이 (Capacitor)
    evaluate.ts       운동 평가
    cohort.ts         연령대·성별 기준치(국민건강영양조사 + 추정치)
    training.ts, progress.ts, session.ts, exercises.ts, derived.ts, format.ts, types.ts, demo.ts
    logic.test.ts     vitest 단위 테스트
public/               manifest, 서비스 워커(빌드 때 scripts/swPrecache.ts가 캐시 목록을 채움), 아이콘
```

## 알려진 문제와 한계

- **Claude 비전 판독(꺼 둠)은 dev/preview 서버에서만 동작합니다.** `dist/`를 정적 호스팅하면 `/api/inbody/read`가 없어 수동 입력만 됩니다. 배포하려면 `readInBodyImage()`를 서버리스 함수 등으로 옮겨야 합니다.
- **사진 판독 API 호출은 실제 키로 검증된 기록이 없습니다.** `server-side-fallback-2026-07-01` 베타와 `fallbacks` 옵션이 현재 API에서 유효한지 확인이 필요합니다.
- **비교 기준치 중 체지방률·BMI(19세 이상)만 공개 통계(국민건강영양조사 2022)입니다.** 골격근 비율은 그 체지방률에서 환산한 값이고, 10대·훈련량·근력은 추정 참고치입니다(`src/lib/cohort.ts`, 화면에 출처 표시).
- **데이터는 기기 한 대의 localStorage에만 있습니다.** 기기 간 동기화가 없고, 브라우저 데이터를 지우면 사라집니다(설정에서 백업 내보내기·가져오기 가능).
- **앱에서는 구글 로그인이 꺼집니다.** 구글 웹 로그인은 앱 웹뷰에서 막히므로, 앱용으로는 네이티브 로그인 플러그인이 필요합니다.
- **기본 사진 판독(OCR)은 Claude 비전보다 덜 정확합니다.** 시험용 결과지 이미지에서 깨끗한 인쇄본은 12개 항목을 모두, 기울고 흐린 사진은 8–11개를 읽었고 읽은 값은 모두 맞았습니다. 실제 결과지 사진으로는 아직 검증하지 않았습니다. 못 읽은 값이 있으면 저장하지 않고 입력 칸만 채웁니다.
- **앱에서 Claude 비전을 쓰려면 배포된 서버가 필요합니다.** `VITE_API_BASE`를 넣고, 서버가 앱 출처의 요청(CORS)을 허용해야 합니다.
- **구글 ID 토큰을 서버에서 검증하지 않습니다.** 브라우저에서 디코드해 표시용으로만 씁니다. 서버 저장을 붙이면 반드시 서버 검증이 필요합니다.
- 테스트: `src/lib/*.test.ts`(로직)와 `src/app.test.tsx`(화면 흐름, jsdom). 사진 판독 서버 미들웨어 테스트는 없습니다.
- typescript-eslint가 아직 TypeScript 7을 지원하지 않아 린터는 oxlint를 씁니다.
- `@capacitor/assets`(개발용)가 끌어오는 `uuid`에 npm audit 중간 등급 경고 4건이 있습니다. 앱 번들에는 들어가지 않습니다.

## 접근성·오프라인

- 글자와 배경의 명암비는 밝은·어두운 모드 모두 4.5:1 이상입니다(7개 화면 자동 점검). 입력칸 테두리는 3:1 이상입니다.
- 화면을 옮기면 브라우저 탭 제목이 바뀌고 초점이 새 화면 제목으로 갑니다. Tab 키를 처음 누르면 "본문으로 건너뛰기"가 나옵니다.
- 웹은 한 번 열면 빌드 결과물 전체가 기기에 저장되어, 이후 인터넷 없이도 열립니다. 새 버전을 배포하면 옛 캐시는 지워집니다.
