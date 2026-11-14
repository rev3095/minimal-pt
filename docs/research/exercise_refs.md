# 외부 운동 DB 참고 조사 (2026-11-14)

대상: muscleandstrength.com/exercises, musclewiki.com

## 결과 요약

- 수집 건수: 94종목 중 0건. `exercise_refs.json`은 빈 배열이다.
- 두 사이트 모두 자동화 접근을 차단해 페이지 내용을 한 건도 읽지 못했다.
- 차단을 우회하지 않았고, 기억에 의존해 "사이트가 이렇게 적었다"는 값을 채우지도 않았다.

## 접근 시도 기록 (REA `capture_browser_scenario`, 헤드리스 Chrome, 사이트당 1회)

| 사이트 | 요청 URL | 응답 |
| --- | --- | --- |
| Muscle & Strength | `/exercises/squat.html` | Cloudflare 봇 검증 화면("Performing security verification")에서 멈춤. 본문 없음 |
| MuscleWiki | `/barbell/male/quads/barbell-squat` | Cloudflare 차단 화면("Sorry, you have been blocked"). 본문 없음 |

- 지시대로 차단 확인 후 해당 사이트 재시도를 중단했다. 창 띄우기 모드, 다른 클라이언트(WebFetch), 비공개 JSON API 직접 호출 등은 봇 차단 우회에 해당한다고 보고 시도하지 않았다.
- 따라서 사이트별 데이터 구조(대상 근육 표기, 단계 수, 영상 각도, 근육 다이어그램, MuscleWiki JSON API 유무)는 **확인하지 못했다**.

## 확인하지 못한 항목

- 종목별 primary/secondary 근육, 장비, mechanics, force
- 설명 단계 수와 동작 구간
- `guides.ts`에 없는 자세 체크포인트, 근육 데이터 불일치
- 영상 카메라 각도, 단계별 미디어 구성

## 다음에 할 수 있는 방법

1. 사용자가 평소 쓰는 Chrome을 `--remote-debugging-port=9222`로 띄워 직접 페이지를 열어 두면, REA `inspect_web_page`로 그 탭을 수동 관찰(탐색·클릭 없음)할 수 있다. 사람이 연 세션을 읽는 방식이라 봇 차단 우회가 아니다. 다만 94종목을 일일이 열어야 한다.
2. MuscleWiki는 공식 유료/등록형 API를 제공하는 것으로 알려져 있다(이번에 확인하지는 못함). 키를 발급받아 약관 범위에서 쓰는 방법이 있다.
3. 자동 수집이 허용된 공개 데이터로 대체: 예) wger(오픈소스 운동 DB, 공개 REST API), free-exercise-db(퍼블릭 도메인 JSON). 라이선스는 사용 전 확인 필요.
