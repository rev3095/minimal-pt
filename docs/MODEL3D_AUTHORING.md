# 3D 컷 작성 규칙 (운동 백과 3D 시연)

종목마다 동작을 2–10개의 **컷**으로 나누고, 컷마다 근육 모델의 자세·기구·시점·짚을 근육·설명을 적는다.
코드: `src/lib/body3d/*` (계산·뷰어), 데이터: `src/data/wiki3d/*.ts` (이 문서의 대상), 본보기: `src/data/wiki3d/big3.ts`.

## 1. 좌표와 각도

- 좌표: **Y 위, +Z 앞(사람이 보는 쪽), +X 사람의 왼쪽**, 단위 m. 바닥 y = 0. 두 발목의 가운데가 x = 0, z = 0 에 온다(자동).
- 방향은 `[sag, out]` 두 각도(도)로 적는다. 기존 2D 그림(`lib/figure.ts`)과 같은 규칙이다.
  - `sag`(옆에서 본 각도): **0 = 아래, 90 = 앞, 180 = 위, -90 = 뒤**. 세계 기준 절대 각도다(몸통에 대한 상대 각도가 아님).
  - `out`(벌림): 그 방향에서 **바깥(옆)으로 기운 각도**. 왼팔·왼다리는 왼쪽으로, 오른쪽은 오른쪽으로. 음수면 안쪽.
  - 예: 팔을 늘어뜨림 `[0, 8]`, 앞으로 나란히 `[90, 0]`, 머리 위 `[180, 5]`, 옆으로 수평 `[0, 90]`, 뒤로 30도 `[-30, 5]`.
- 몸통 `torso`: 엉덩이→목 방향. **180 = 서기**, 90 = 앞으로 수평(얼굴이 바닥), 135 = 45도 숙임, **-90 = 바로 누움(머리가 뒤, 얼굴이 위)**.
  - 누운 자세에서도 각도는 세계 기준: 천장 = 180, 발 쪽 = 90, 머리 쪽 = -90, 바닥 = 0.
  - 엎드림(푸시업·플랭크)은 `torso` 95–105, 팔은 바닥 쪽 `[0, …]`.
- 다리: `thigh`(엉덩이→무릎), `shin`(무릎→발목). 무릎이 발목보다 앞이면 `shin` 의 sag 는 음수(예: 스쿼트 `[-27, -9]`).
- 화면 '측면(side)'은 사람의 **오른쪽**에서 본 모습이다(사람이 화면 오른쪽을 본다). 한쪽만 하는 종목은 **오른팔·오른다리**로 한다.

## 2. 자세 `Pose3` (`src/lib/body3d/solve.ts`)

```ts
{
  torso: 180, curl?: 0, side?: 0, twist?: 0,   // curl: 척추 말기(+ 굽힘, - 젖힘), side: 옆 기울임(+ 왼쪽), twist: 가슴 돌림(+ 왼쪽)
  yaw?: 0, roll?: 0,                            // 몸 전체: 세로축 회전 / 몸통 축으로 굴림(옆으로 눕기는 roll ±90)
  head?: 0, headTurn?: 0, shrug?: 0,            // 고개 숙임(+), 어깨 으쓱(도, 10–25)
  armL, armR: { upper: [sag,out], fore: [sag,out], grip?, wrist?, fist?, twist?, reach?, pole? },
  legL, legR: { thigh: [sag,out], shin: [sag,out], foot?, toeOut? },
  hip?: [x, y, z], pin?: 'ground' | 'hip',
}
```

- `grip`(아래팔 돌림): **0 = 언더그립**(손바닥이 팔 접히는 쪽: 컬·친업), **90 = 중립**(해머·덤벨 기본), **180 = 오버그립**(벤치·데드리프트·풀업·푸시업). 기본 90.
- `wrist`: 손목 젖힘(+)/굽힘(-). 바닥을 짚는 손은 `wrist: 80, fist: 0, grip: 180`.
- `fist`: 0(편 손)–1(주먹). 기구를 쥐면 0.85–0.95.
- `twist`: 팔을 **편** 자세에서 위팔 돌림(+ 바깥). 팔꿈치를 굽히면 방향이 자동으로 정해지므로 필요 없다.
- `reach: [바깥, 위, 앞]` + `pole`: 손목이 닿을 자리를 **가슴 관절 기준(m)** 으로 주면 팔 각도를 거꾸로 구한다(등에 진 바 잡기, 벤치의 바 등). `pole` 은 팔꿈치가 향할 방향 `[sag,out]`.
  - 이어지는 컷끼리는 **둘 다 reach 이거나 둘 다 각도**여야 영상이 매끄럽다(섞으면 튄다).
- `foot`: 발끝 방향(sag). 안 적으면 정강이가 거의 수직일 때 90(발바닥이 바닥), 아니면 정강이+90. 까치발은 `foot: 60` 처럼 낮춘다(발가락은 자동으로 바닥에 맞춘다).
- `toeOut`: 다리를 편 자세에서 발끝 벌림. 무릎을 굽히면 허벅지·정강이 방향에서 자동으로 정해진다.
- 바닥: 기본은 몸의 가장 낮은 점이 y = 0 에 닿게 놓인다. 기구에 얹히거나 매달려 발이 뜨는 자세만 `hip`(엉덩이 관절 좌표)을 주고 `pin: 'hip'`.
  철봉(`bar` at hands)·평행봉(`dipbars`)은 첫 컷의 손 위치에 몸이 자동으로 고정된다.

## 3. 기준 자세와 힌트

`DemoSpec` 의 자세 번호(`pose: n`)는 **백과 2D 자세(`src/data/wiki/*.ts` 의 `poses`, 0번부터) 다음에 `keys` 가 이어진** 번호다.
2D 자세는 자동으로 3D가 되는데, 2D에 없는 좌우 정보는 `hint` 로 준다: `armOut, foreOut, grip, fist, wrist, armTwist, stance(허벅지 벌림), shinOut, toeOut, bar('big'|'small'|'none'), gear(기구 통째로 교체), addGear, curl, yaw, roll`.
**정확한 자세가 필요하면 2D 자세 대신 `keys` 에 `Pose3` 를 직접 쓴다(권장).** 컷에서 `pose: [a, b, t]` 는 a에서 b로 t(0–1)만큼 간 중간 자세, `patch` 는 일부만 덮어쓰기(`arms`·`legs` 는 양쪽 함께).

## 4. 기구 `Gear` (`src/lib/body3d/gear.ts`)

| 종류 | 쓰임 |
| --- | --- |
| `{k:'barbell', at, size?}` | `at`: `'hands'`(양손 사이) · `'back'`(승모근 위) · `'front'`(프런트 랙) · `'hips'` · 좌표 `[x,y,z]`(바닥·랙에 놓인 바). `size`: big(기본)·small·none |
| `{k:'dumbbell'|'kettlebell', at}` | `'handL'` · `'handR'` · `'goblet'`. 양손이면 두 개를 적는다 |
| `{k:'plate', at}` `{k:'pad', at, len?}` | 원판 / 좌우로 긴 롤러 패드(레그 익스텐션 발목 패드 등). `at`: hands·knees·ankles·hips·chest·좌표 |
| `{k:'bar', at:'hands', posts?, len?}` | 철봉(손 위치에 가로봉 + 기둥). 몸이 손에 고정된다 |
| `{k:'dipbars'}` | 평행봉 |
| `{k:'box', z0, z1, top, width?, fit?, solid?}` | 벤치·의자·상자: 앞뒤 범위와 윗면 높이. `fit: true` 면 몸(등·엉덩이)이 닿는 높이에 윗면을 맞춘다. `solid` 는 속이 찬 상자 |
| `{k:'plank', a:[z,y], b:[z,y], width?, thick?, leg?, x?}` | 판: 옆에서 본 두 점을 잇는 등받이·패드·레일 |
| `{k:'platform', at, angle, len}` | 발판(레그 프레스 등): 기준점을 지나는 판 |
| `{k:'cable', from, to:[x,y,z], tower?}` | 케이블: 손(발목)에서 도르래까지 + 기둥 |
| `{k:'rack', at?, dz?, z?, y?, safety?}` | 랙 기둥 한 쌍 + 걸이. `at:'back'` 이면 첫 컷의 바 위치에 맞춘다 |
| `{k:'wall', z}` `{k:'wheel', at}` `{k:'mat', z0, z1}` | 벽 / 앱 롤러 / 매트 |

기구는 `hint.gear`(모든 기준 자세 공통) 또는 컷의 `gear`(그 컷만)로 준다. 2D 자세의 기구가 어색하면 `hint.gear` 로 통째로 바꾼다.
바벨을 든 손은 폭이 컷마다 같아야 한다(바가 늘어나지 않으므로). 좌표는 `preview.sh info` 로 확인한다.

## 5. 컷 `StepSpec`

```ts
{ title: '최저점', text: { cue: 0 } | { setup: 1 } | '직접 쓴 문장', pose: 5, patch?, focus?: Sub[], view?: 'quarter'|'front'|'side'|'back'|'rear'|'top'|'sideL', check?: '눈으로 볼 점', gear?: Gear[] }
```

규칙:

1. 컷은 **3–10개**(아주 단순한 종목도 3개 이상: 준비 → 움직임 → 끝·돌아오기). 준비 자세부터 한 회가 끝날 때까지 순서대로.
2. 설명(`text`)은 절차 DB(`src/lib/guides.ts` 의 `setup`·`cues`)의 문장을 번호로 가져오고(`{setup: i}`, `{cue: i}`), **DB의 모든 준비·동작 문장이 한 번씩은 쓰이게** 한다. DB에 없는 구간(그립, 호흡, 중간 지점, 돌아오기 등)은 직접 쓴다.
3. 직접 쓰는 문장: 한국어 합니다체, 1–2문장, 쉬운 말, 누구나 따라 할 수 있게 구체적으로. 다른 책·사이트 문장을 옮기지 않는다. 근거는 NSCA 운동 기술의 일반 원칙(중립 척추, 관절 정렬, 통제된 속도)과 백과 항목(`src/data/wiki/*.ts` 의 feel·breathing·tips)에 맞춘다. 숫자를 지어내지 않는다.
4. `title` 은 2–8자쯤의 짧은 이름. `check` 는 그 컷에서 눈으로 확인할 한 가지(선택).
5. `focus` 는 그 구간에서 실제로 힘이 들어가는 세부 부위 1–5개(준비 컷은 버티는 근육, 움직임 컷은 주동근·협응근). 아래 Sub 표의 이름만 쓴다.
6. `view` 는 그 컷의 요점이 가장 잘 보이는 시점. 한 종목 안에서 2–3가지 시점을 섞는다.
7. 이어지는 두 컷은 자세·시점·짚는 근육 가운데 하나는 달라야 한다.
8. `targets`(주동근·협응근·안정근의 Sub 목록)는 백과의 근육 이름에서 자동으로 구해진다. 자동 결과가 부정확할 때만 직접 적는다.
9. 자세가 특히 중요한 종목은 `checks`(시점별로 볼 점 2–3개씩)를 더한다.

## 6. 세부 부위 `Sub` (`src/lib/body3d/muscles.ts`)

가슴 `pec_clav pec_sternal pec_abdominal pec_minor serratus` · 어깨 `delt_ant delt_lat delt_post supraspinatus infraspinatus teres_minor subscapularis` ·
등 `lat trap_upper trap_mid trap_lower rhomboids teres_major levator_scapulae erector multifidus ql` · 팔 `biceps_long biceps_short brachialis brachioradialis coracobrachialis triceps_long triceps_lat triceps_med anconeus forearm_flexors forearm_extensors` ·
몸통 `rectus_abdominis ext_oblique int_oblique` · 엉덩이 `glute_max glute_med glute_min tfl iliopsoas` · 허벅지 `rectus_femoris vastus_lat vastus_med vastus_int sartorius biceps_femoris semitendinosus semimembranosus adductors adductor_magnus` · 종아리 `gastrocnemius soleus tibialis_ant peroneals`

## 7. 미리보기 (눈으로 확인하며 고친다)

개발 서버(`npx vite --port 5199 --strictPort`)가 떠 있어야 한다. 파일을 저장하면 바로 반영된다.

```bash
tools/model/preview.sh sheet out.png pushup,dips mine     # 종목마다 컷 전체를 한 줄로 (마지막 값은 크롬 프로필 이름: 동시에 여럿이 쓸 때 서로 다르게)
tools/model/preview.sh step  out.png pushup 2 side mine   # 컷 하나를 크게(번호는 0부터, 시점 생략 가능)
tools/model/preview.sh info  pushup gripL,gripR,pelvis,heelL mine   # 컷마다 기준점 좌표(m)
```

기준점 이름: 관절 `pelvis spine1 spine2 chest neck head top hipL kneeL ankleL toeL heelL toetipL shoulderL elbowL wristL mcpL tipL`(R 도 같음), 겉면 `gripL palmL trapL rackL creaseL seatL gluteL backUpperL backLow chestFront belly headBack kneeFrontL shoulderTipL trochL`.

## 8. 점검표

- 발·손·엉덩이 등 바닥이나 기구에 닿아야 할 곳이 닿아 있고, 뚫고 들어가지 않는다(`info` 로 높이 확인: 바닥은 y ≈ 0).
- 팔다리가 몸통·기구를 뚫지 않는다. 좌우가 대칭이다(한쪽 종목 제외).
- 바벨·덤벨이 손에 있고, 바의 길이 실제와 같다(스쿼트·데드리프트는 발 중앙 위에서 수직).
- 벤치·의자가 몸 아래에 있고 크기가 알맞다. 케이블이 도르래에서 손으로 이어진다.
- 컷을 순서대로 보면 한 회의 동작이 자연스럽게 이어진다(각도가 180도 넘게 튀지 않는다).
- 타겟 근육이 보이는 시점이 한 번은 들어 있다(등 운동은 back/rear, 가슴은 front/quarter).
- `npx tsc --noEmit` 가 통과한다.
