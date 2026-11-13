# 볼륨 설정 규칙 (앱 적용용)

작성 2026-11-13 · 근거 설명은 [ROUTINE_REPORT.md](ROUTINE_REPORT.md) §3–4

입력: 경력(level) × 목적(goal) × 나이(age) × 성별(sex) × 체성분(fatLevel, muscleLevel) → 출력: 부위당 주간 세트 범위, 반복 범위, RIR, 빈도, 휴식, 디로드.

각 규칙에 근거 등급을 붙였습니다.

- **[문헌]** 동료심사 메타분석·RCT·공식 지침의 수치를 그대로 씀
- **[방향]** 문헌의 방향을 따르되 수치 폭은 앱이 정함
- **[관행]** 업계 실무 관행, 동료심사 근거 없음

세트 세는 법은 앱과 같습니다(주동근 1, 협응근 0.5, 하루 2세트 이상이면 그날 자극 1회). 워밍업 세트는 세지 않습니다. 협응근 0.5 계산은 Pelland 2026에서 결과를 가장 잘 설명한 방식입니다 **[문헌]**.

퍼센트 램프 프로그램(5/3/1, nSuns)은 1RM의 약 60% 미만 세트를 0.5세트로 세길 권합니다 **[관행]**. 그대로 세면 유효 볼륨이 실제보다 크게 나옵니다.

## 1. 목적 매핑

| 앱 Goal | 규칙 목적 | 비고 |
| --- | --- | --- |
| `bulk` | hypertrophy | |
| `recomp` | hypertrophy | 범위 하단 사용(§3 R5) |
| `cut` | fatloss | |
| `maintain` | health | |
| (신규) `strength` | strength | 앱에 목표가 추가될 경우 |

## 2. 기준표

### 2.1 큰 근육(가슴·등·어깨·대퇴사두·햄스트링·둔근) 부위당 주간 세트

| 목적 | beginner | intermediate | advanced | 등급 |
| --- | --- | --- | --- | --- |
| strength | 6–10 | 8–14 | 10–16 | [방향] Pelland 2026(종목당 근력은 주 4세트 넘으면 정체, 숙련자는 3–9세트 필요), Schoenfeld 2019 |
| hypertrophy | 8–12 | 10–16 | 12–20 | [문헌] Schoenfeld 2017, Baz-Valle 2022, Pelland 2026 효율 구간(5–10 높음, 11–18 중간, 19–29 낮음) / 경력별 분할은 [방향] |
| fatloss | 6–10 | 8–14 | 10–16 | [방향] Murphy 2022 |
| health | 4–8 | 6–10 | 6–10 | [문헌] ACSM 2026·WHO 2020 하한 / 상한은 [방향] |

### 2.2 작은 근육(이두·삼두·종아리·코어) 직접 세트

큰 근육 범위의 하한×0.5 – 상한×0.67, 반올림. 예: 근비대 중급 10–16 → 5–11. **[관행]** 복합 종목 협응근 자극을 고려한 실무 관행.

### 2.3 반복·강도·휴식·빈도

| 목적 | 복합 반복 | 고립 반복 | 복합 RIR | 고립 RIR | 복합 휴식 | 고립 휴식 | 부위 빈도 | 등급 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| strength | 1–6 (초보 3–6) | 6–12 | 2–4 | 1–3 | 180–300초 | 90–120초 | 핵심 종목 주 2–3회 | [문헌] Schoenfeld 2021, ACSM 2009, Robinson 2024, Pelland 2026 |
| hypertrophy | 6–12 | 10–20 | 1–3 | 0–2 | 120–180초 | 60–120초 | 주 2회 이상 | [문헌] Schoenfeld 2016·2021, Refalo 2023, Singer 2024 |
| fatloss | 6–12 | 10–20 | 1–3 | 1–2 | 120–180초 | 60–90초 | 주 2회 이상 | [문헌] 근비대 기준 준용 |
| health | 8–15 | 10–15 | 2–4 | 2–3 | 90–120초 | 60–90초 | 주 2회 이상 | [문헌] ACSM 2026, WHO 2020 |

### 2.4 유산소 (기존 앱 규칙 유지)

모든 목적 주 150–300분 중강도. fatloss는 200분 이상 권장. [문헌] WHO 2020

### 2.5 디로드

| 항목 | 값 | 등급 |
| --- | --- | --- |
| 주기 | 4–8주마다 1주(기본 6주, 기존 앱 규칙) | [문헌] Bell 2023(간격 합의 없음 → 기본값은 [관행]) |
| 조기 디로드 조건 | 같은 종목 2회 연속 하한 미달이 2개 종목 이상, 또는 사용자가 피로·통증 보고 | [관행] |
| 방법 | 세트 50%, RIR +2, 무게는 유지하거나 10% 이내로 낮춤 | [문헌] Bell 2023 방향 / 수치는 [관행] |

## 3. 조정 규칙 (적용 순서대로)

기준 범위 `[lo, hi]`를 아래 순서로 조정합니다. 모든 결과는 `lo ≥ 2`, `hi ≥ lo + 2`, `hi ≤ 20`(상급 + 사용자 선택 시에만 22까지)으로 자릅니다.

| # | 조건 | 조정 | 등급 |
| --- | --- | --- | --- |
| R1 | `sex = female` | 볼륨·반복·RIR 조정 없음 | [문헌] Roberts 2020 |
| R2 | 50 ≤ age < 65 | `hi -= 2`, 복합 RIR 하한 2, 복합 반복 하한 8(근력 목적은 5) | [방향] NSCA 2019, Borde 2015 |
| R3 | age ≥ 65 | `lo = 기준 lo`(낮추지 않음), `hi -= 4`, 시작은 `lo`, 종목당 2–3세트, RIR 2–4, 복합 7–12회(strength 목적은 7–9회), 고립 10–15회. 빈도: strength 주 2회 이상, 그 외 주 3회 권장. 세션당 1–2종목은 "빠르게 들어올리기" 표시, 균형 운동 1개 추가 | 세트·반복·빈도는 [문헌] Borde 2015 / 상한 조정은 [방향] NSCA 2019, Bickel 2011 |
| R4 | `fatLevel ∈ {over, obese}` 그리고 목적 미지정 | 목적을 fatloss로 제안(기존 body.ts 로직과 같음). 볼륨은 fatloss 기준표 | [문헌] Villareal 2017, Willis 2012 |
| R5 | `goal = recomp` 또는 (`muscleLevel = low` 그리고 `fatLevel ∈ {over, obese}`) | hypertrophy 기준표 사용, `hi = lo + 2`(하단 고정), 유산소 150분 이상 | [방향] Murphy 2022 |
| R6 | `muscleLevel = low` 그리고 `fatLevel ∈ {low, normal}` | hypertrophy 기준표, 경력 범위 그대로(늘리지 않음) | [문헌] Schoenfeld 2017 / "늘리지 않음"은 [방향] |
| R7 | `muscleLevel = high` 그리고 경력 2년 이상 | `level`을 advanced로 올려 범위 적용 가능 | [관행] |
| R8 | `fatLevel = obese` | 종목 선택: 머신·고블릿 스쿼트·덤벨 우선, 점프·충격 종목 제외 | [관행] |
| R9 | `sex = female` 그리고 age ≥ 50 그리고 경력 있음 | 골밀도 정보로 LIFTMOR 안내(감독 필요 표시). 일반 추천 아님 | [문헌] Watson 2018 |
| R10 | 최근 12주 이상 운동 기록 없음(복귀) | 2주간 `hi × 0.5–0.7`, RIR +1, 이후 기준 범위 | [관행] |

### 경력 판정

| level | 기준 | 등급 |
| --- | --- | --- |
| beginner | 규칙적 근력 운동 1년 미만, 또는 세션마다 증량 가능 | [관행] |
| intermediate | 1–3년, 주 단위 증량 | [관행] |
| advanced | 3년 이상, 월 단위 증량 | [관행] |

앱은 사용자가 고른 경력을 쓰되, 기록에서 "세션마다 증량 성공"이 4주 이상 이어지면 초보로 보는 보조 판정을 둘 수 있습니다.

## 4. 계산 예시

| 사용자 | 적용 규칙 | 결과(큰 근육 주간 세트 / 반복 / RIR) |
| --- | --- | --- |
| 남, 28세, 중급, bulk, 체지방 정상, 근육 정상 | 기준표 | 10–16 / 복합 6–12·고립 10–20 / 1–3 |
| 여, 34세, 초보, recomp, 체지방 과다, 근육 부족 | R1, R5 | 8–10 / 6–12·10–20 / 1–3, 유산소 150분+ |
| 남, 57세, 중급, maintain | R2 | 6–8 / 복합 8–15 / 2–4 |
| 여, 68세, 초보, maintain | R1, R3, R9(경력 없으면 미적용) | 4–4 → 하한 보정 4–6 / 복합 7–12·고립 10–15 / 2–4, 주 3회, 균형 운동 |
| 남, 42세, 상급, cut, 비만 | R4, R8 | 10–16 / 6–12·10–20 / 1–3, 머신 위주 |

(68세 예시: 기준 4–8 → R3 `hi -= 4` → 4–4 → `hi ≥ lo + 2` 보정으로 4–6.)

## 5. 해외 루틴을 목적에 맞추는 보조 묶음 규칙

`programs.json`의 프로그램을 고른 뒤, 부위별 주간 세트를 계산해 기준 범위와 비교합니다.

1. **부족(`< lo`)**: 부족한 부위마다 아래 보조 종목을 2–3세트씩, 그 부위를 이미 다루는 날에 추가해 `lo`까지 채웁니다. 세션 24세트를 넘기면 다른 날로 옮깁니다.
2. **과다(`> hi`)**: 고립 종목 세트부터 줄이고, 복합 메인 리프트는 줄이지 않습니다(프로그램의 진행 규칙을 지키기 위해).
3. **빈도 부족(주 1회)**: 그 부위 보조 종목을 다른 날에 2세트 추가해 주 2회로 만듭니다.

| 부족 부위 | 체육관 보조 종목 | 홈 보조 종목 |
| --- | --- | --- |
| 가슴 | `incline_db`, `fly` | `pushup`, `db_press` |
| 등 | `lat_pulldown`, `seated_row` | `db_row` |
| 어깨 | `lateral`, `face_pull` | `lateral`, `rear_fly` |
| 대퇴사두 | `leg_press`, `leg_ext` | `goblet_squat`, `bulgarian` |
| 햄스트링 | `rdl`, `leg_curl` | `db_rdl` |
| 둔근 | `hip_thrust` | `glute_bridge` |
| 이두 | `curl`, `db_curl` | `db_curl`, `hammer` |
| 삼두 | `pushdown`, `skull` | `oh_ext` |
| 종아리 | `calf_raise` | `calf_raise` |
| 코어 | `hanging_raise`, `plank` | `plank`, `crunch` |

예: StrongLifts 5×5 + 목적 bulk(초보 8–12) → 햄스트링 1.5세트 → B날에 `rdl` 3세트 + A날에 `leg_curl` 3세트, 이두·삼두 각 2–3세트, 종아리 3세트×2일 추가.

## 6. 기계 판독용 요약 (JSON)

```json
{
  "base": {
    "strength":    { "beginner": [6, 10], "intermediate": [8, 14],  "advanced": [10, 16] },
    "hypertrophy": { "beginner": [8, 12], "intermediate": [10, 16], "advanced": [12, 20] },
    "fatloss":     { "beginner": [6, 10], "intermediate": [8, 14],  "advanced": [10, 16] },
    "health":      { "beginner": [4, 8],  "intermediate": [6, 10],  "advanced": [6, 10] }
  },
  "smallMuscleFactor": [0.5, 0.67],
  "prescription": {
    "strength":    { "compoundReps": [1, 6],  "isolationReps": [6, 12],  "compoundRir": [2, 4], "isolationRir": [1, 3], "restSec": { "compound": [180, 300], "isolation": [90, 120] }, "minFreq": 2 },
    "hypertrophy": { "compoundReps": [6, 12], "isolationReps": [10, 20], "compoundRir": [1, 3], "isolationRir": [0, 2], "restSec": { "compound": [120, 180], "isolation": [60, 120] }, "minFreq": 2 },
    "fatloss":     { "compoundReps": [6, 12], "isolationReps": [10, 20], "compoundRir": [1, 3], "isolationRir": [1, 2], "restSec": { "compound": [120, 180], "isolation": [60, 90] },  "minFreq": 2 },
    "health":      { "compoundReps": [8, 15], "isolationReps": [10, 15], "compoundRir": [2, 4], "isolationRir": [2, 3], "restSec": { "compound": [90, 120],  "isolation": [60, 90] },  "minFreq": 2 }
  },
  "goalMap": { "bulk": "hypertrophy", "recomp": "hypertrophy", "cut": "fatloss", "maintain": "health" },
  "clamp": { "minLo": 2, "minSpan": 2, "maxHi": 20, "maxHiAdvancedOptIn": 22, "maxSetsPerSession": 24 },
  "adjust": {
    "age50to64": { "hiDelta": -2, "compoundRirMin": 2, "compoundRepsMin": 8, "compoundRepsMinStrength": 5 },
    "age65plus": { "hiDelta": -4, "keepLo": true, "setsPerExercise": [2, 3], "rir": [2, 4], "compoundReps": [7, 12], "compoundRepsStrength": [7, 9], "isolationReps": [10, 15], "minFreq": { "strength": 2, "default": 3 }, "addBalance": true, "markPowerSets": true },
    "recomp": { "useGoal": "hypertrophy", "hiEqualsLoPlus": 2, "cardioMinMinutes": 150 },
    "muscleLowFatNormal": { "useGoal": "hypertrophy", "noIncrease": true },
    "muscleHighExperienced": { "minYears": 2, "promoteTo": "advanced" },
    "obeseExerciseFilter": { "prefer": ["machine", "goblet_squat", "dumbbell"], "exclude": ["jump_chinup", "power_clean"] },
    "returnAfterWeeks": { "weeks": 12, "hiFactor": [0.5, 0.7], "rirDelta": 1, "durationWeeks": 2 }
  },
  "counting": { "synergistFactor": 0.5, "minSetsPerDayForFrequency": 2, "lightRampSetFactor": 0.5, "lightRampThresholdPct1RM": 60 },
  "deload": { "everyWeeks": [4, 8], "default": 6, "setFactor": 0.5, "rirDelta": 2, "maxLoadDropPct": 10 },
  "cardioMinutesPerWeek": { "default": [150, 300], "fatlossMin": 200 }
}
```
