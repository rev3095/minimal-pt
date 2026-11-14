// 스쿼트·데드리프트·벤치프레스: 자세가 중요한 대표 종목이라 컷을 가장 잘게 나누고, 정면·측면·후면에서 볼 점을 따로 적는다.
// 문장은 앱이 직접 썼다(NSCA 운동 기술 지침의 일반 원칙: 중립 척추, 관절 정렬, 통제된 동작 — sources.ts nsca_tech).
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

// ───────── 바벨 스쿼트 ─────────
const sqArm: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [0.34, 0.125, -0.085], pole: [-20, 28], grip: 150, fist: 0.9, wrist: 10 };
const sqLeg = (thigh: [number, number], shin: [number, number]): Leg3 => ({ thigh, shin, toeOut: 22 });
const sq = (torso: number, thigh: [number, number], shin: [number, number], head = 0): Pose3 => ({ torso, head, armL: sqArm, armR: sqArm, legL: sqLeg(thigh, shin), legR: sqLeg(thigh, shin) });
const SQ_TOP = sq(171, [3, 8], [-2, 8]);
const SQ_Q = sq(160, [34, 15], [-12, 1], -3);
const SQ_HALF = sq(151, [62, 21], [-21, -5], -6);
const SQ_BOTTOM = sq(144, [92, 25], [-27, -9], -10);

export const squat: DemoSpec = {
  keys: [SQ_TOP, SQ_Q, SQ_HALF, SQ_BOTTOM],
  hint: { gear: [{ k: 'barbell', at: 'back' }] },
  steps: [
    { title: '바 아래로', text: { setup: 0 }, pose: 2, view: 'rear', check: '바는 목뼈가 아니라 승모근(어깨 위 살집) 위에 얹습니다.', focus: ['trap_upper', 'trap_mid'], gear: [{ k: 'barbell', at: 'back' }, { k: 'rack', at: 'back', dz: 0.02, safety: 0.75 }] },
    { title: '그립·등 조이기', text: '손은 어깨보다 조금 넓게 잡고, 팔꿈치를 아래로 당겨 어깨뼈를 모읍니다. 등 윗부분이 단단한 받침이 됩니다.', pose: 2, view: 'back', focus: ['trap_mid', 'rhomboids', 'lat', 'delt_post'], gear: [{ k: 'barbell', at: 'back' }, { k: 'rack', at: 'back', dz: 0.02, safety: 0.75 }] },
    { title: '스탠스', text: '랙에서 두 걸음 물러나 발을 어깨너비로 벌리고, 발끝은 15–30도 바깥으로 둡니다. 체중은 발 전체(엄지·새끼·뒤꿈치)에 고르게 싣습니다.', pose: 2, view: 'front', check: '양발 간격·발끝 각도가 좌우 같은지 봅니다.' },
    { title: '숨 채우기', text: { setup: 1 }, pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique', 'erector'], check: '배 앞·옆·허리 뒤를 360도로 부풀려 단단히 버팁니다.' },
    { title: '내려가기 시작', text: '엉덩이를 뒤로, 무릎을 앞으로 동시에 굽히기 시작합니다. 가슴은 정면을 보고 등은 곧게 둡니다.', pose: 3, view: 'side', focus: ['glute_max', 'rectus_femoris', 'vastus_lat', 'erector'], check: '바가 발 중앙 위에서 수직으로 내려갑니다.' },
    { title: '무릎은 발끝 방향', text: { cue: 1 }, pose: 4, view: 'front', focus: ['glute_med', 'vastus_med', 'adductors'], check: '무릎이 안으로 모이지 않고 둘째·셋째 발가락 쪽을 향합니다.' },
    { title: '최저점', text: { cue: 0 }, pose: 5, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max', 'adductor_magnus'], check: '엉덩이 관절이 무릎 높이까지 내려가고, 허리가 말리지 않고, 뒤꿈치가 바닥에 붙어 있습니다.' },
    { title: '밀어 올리기', text: { cue: 2 }, pose: 4, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'], check: '엉덩이만 먼저 올라가지 않게 가슴과 엉덩이가 같은 속도로 올라옵니다.' },
    { title: '마무리', text: '무릎과 엉덩이를 끝까지 펴고 서서 숨을 내쉽니다. 다음 회를 하기 전에 다시 숨을 채웁니다.', pose: 2, view: 'quarter', focus: ['glute_max'] },
  ],
  checks: [
    { view: 'side', title: '옆에서: 바의 길과 척추', items: ['바가 내려갈 때도 올라올 때도 발 중앙 위에 있습니다.', '목–등–허리가 한 줄(중립)이고 허리가 둥글게 말리지 않습니다.', '뒤꿈치가 들리지 않습니다. 들리면 발목 가동성 부족이므로 뒤꿈치를 살짝 높입니다.'] },
    { view: 'front', title: '앞에서: 무릎과 좌우 균형', items: ['무릎이 발끝과 같은 방향으로 벌어집니다(안으로 모이면 안 됩니다).', '바가 수평이고 좌우 어깨 높이가 같습니다.', '골반이 한쪽으로 밀리지 않습니다.'] },
    { view: 'back', title: '뒤에서: 등·엉덩이', items: ['어깨뼈가 모여 바가 등 위에서 구르지 않습니다.', '최저점에서 꼬리뼈가 아래로 말려 들어가지 않습니다.', '양쪽 엉덩이가 같은 깊이로 내려갑니다.'] },
  ],
  targets: { synergists: ['glute_max', 'adductor_magnus', 'adductors', 'soleus'], stabilizers: ['erector', 'rectus_abdominis', 'ext_oblique', 'glute_med', 'trap_mid'] },
};

// ───────── 데드리프트 ─────────
const dlArm = (sag: number): Arm3 => ({ upper: [sag, 9], fore: [sag, 5], grip: 180, fist: 0.95, twist: -25 });
const dlLeg = (thigh: number, shin: number): Leg3 => ({ thigh: [thigh, 4], shin: [shin, 0], toeOut: 10 });
const dl = (torso: number, arm: number, thigh: number, shin: number, head: number): Pose3 => ({ torso, head, armL: dlArm(arm), armR: dlArm(arm), legL: dlLeg(thigh, shin), legR: dlLeg(thigh, shin) });
const DL_STAND = dl(178, 3, 1, 0, 0);
const DL_REACH = dl(97, -14, 40, 3, -24); // 엉덩이를 접어 바로 내려감(무릎 덜 굽힘)
const DL_START = dl(124, -6, 75, -15, -20); // 정강이가 바에 닿고 등을 편 시작
const DL_BREAK = dl(128, -6, 62, -13, -20); // 바닥에서 막 뜸
const DL_KNEE = dl(137, -9, 38, -3, -14); // 바가 무릎을 지남
const DL_HIGH = dl(160, -3, 14, -2, -5); // 허벅지 중간
const DL_LOWER = dl(130, -10, 33, 0, -14); // 내릴 때 엉덩이 먼저

export const deadlift: DemoSpec = {
  keys: [DL_STAND, DL_REACH, DL_START, DL_BREAK, DL_KNEE, DL_HIGH, DL_LOWER],
  hint: { gear: [{ k: 'barbell', at: 'hands' }] },
  hints: [undefined, undefined, undefined],
  steps: [
    { title: '발 위치', text: '바가 발 중앙(신발끈 매듭) 위에 오게 서고, 발은 골반 너비로 둡니다. 정강이와 바 사이는 손가락 두 마디쯤 띄웁니다.', pose: 3, view: 'side', gear: [{ k: 'barbell', at: [0, 0.225, 0.045] }], check: '위에서 내려다보면 바가 발을 반으로 가릅니다.' },
    { title: '바 잡기', text: '무릎을 거의 편 채 엉덩이를 뒤로 접어 내려가, 다리 바로 바깥에서 바를 잡습니다. 바는 움직이지 않습니다.', pose: 4, view: 'front', gear: [{ k: 'barbell', at: [0, 0.225, 0.045] }], focus: ['forearm_flexors'], check: '팔은 무릎 바깥에서 수직으로 내려옵니다.' },
    { title: '정강이를 바에', text: { setup: 0 }, pose: 5, view: 'side', check: '어깨가 바보다 조금 앞, 엉덩이는 무릎보다 높고 어깨보다 낮습니다.', focus: ['biceps_femoris', 'semitendinosus', 'glute_max'] },
    { title: '가슴 펴고 숨', text: { setup: 1 }, pose: 5, view: 'rear', focus: ['erector', 'lat', 'rectus_abdominis', 'ext_oblique'], check: '겨드랑이를 조여(광배근) 바를 정강이 쪽으로 당기고, 팔의 느슨함을 없앱니다.' },
    { title: '바닥을 밀기', text: { cue: 0 }, pose: 6, view: 'side', focus: ['vastus_lat', 'rectus_femoris', 'glute_max', 'erector'], check: '엉덩이와 어깨가 같은 속도로 올라옵니다. 등 각도가 그대로입니다.' },
    { title: '무릎 통과', text: '바가 정강이를 타고 무릎을 지납니다. 여기까지는 다리가 주로 밀고, 등은 각도를 지키며 버팁니다.', pose: 7, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'erector', 'lat'], check: '바가 다리에서 떨어지지 않습니다.' },
    { title: '엉덩이 밀기', text: { cue: 1 }, pose: 8, view: 'quarter', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'adductor_magnus'] },
    { title: '잠금', text: '무릎과 엉덩이를 다 펴고 곧게 섭니다. 어깨는 뒤로 젖히지 않고 귀–어깨–엉덩이–발목이 한 줄이면 끝입니다.', pose: 3, view: 'side', focus: ['glute_max', 'trap_upper', 'trap_mid', 'forearm_flexors'], check: '허리를 뒤로 젖히지 않습니다.' },
    { title: '내리기', text: { cue: 2 }, pose: 9, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'glute_max', 'erector'], check: '바가 무릎을 지난 뒤에 무릎을 굽힙니다.' },
    { title: '바닥에 놓기', text: '바를 다리에 붙인 채 처음 자리(발 중앙 위)에 내려놓습니다. 튕기지 말고 매 회 멈춘 상태에서 다시 시작합니다.', pose: 5, view: 'quarter' },
  ],
  checks: [
    { view: 'side', title: '옆에서: 바의 길과 등', items: ['바가 발 중앙 위에서 수직으로 오르내립니다(몸에서 멀어지면 허리 부담이 커집니다).', '시작부터 무릎을 지날 때까지 등 각도가 일정하고 허리가 말리지 않습니다.', '맨 위에서 몸이 일직선입니다. 허리를 젖히지 않습니다.'] },
    { view: 'front', title: '앞에서: 팔과 무릎', items: ['팔이 무릎 바로 바깥에서 곧게 펴져 있습니다(팔꿈치를 굽히지 않습니다).', '바가 수평으로 올라옵니다.', '무릎이 안으로 모이지 않습니다.'] },
    { view: 'back', title: '뒤에서: 등 전체', items: ['어깨뼈가 벌어져 등이 둥글어지지 않습니다.', '좌우 엉덩이 높이가 같습니다.', '광배근에 힘이 들어가 바가 몸에 붙어 있습니다.'] },
  ],
  targets: { primary: ['glute_max', 'biceps_femoris', 'semitendinosus', 'semimembranosus'], synergists: ['erector', 'rectus_femoris', 'vastus_lat', 'vastus_med', 'adductor_magnus', 'trap_upper', 'trap_mid', 'lat'], stabilizers: ['rectus_abdominis', 'ext_oblique', 'forearm_flexors', 'rhomboids'] },
};

// ───────── 벤치프레스 ─────────
const bnLeg: Leg3 = { thigh: [74, 24], shin: [-12, 2], toeOut: 15 };
const bnArm = (reach: [number, number, number], pole: [number, number]): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole, grip: 180, fist: 0.9, wrist: 8 });
const bn = (reach: [number, number, number], pole: [number, number], curl = -14): Pose3 => ({ torso: -90, curl, head: 4, armL: bnArm(reach, pole), armR: bnArm(reach, pole), legL: bnLeg, legR: bnLeg });
const BN_TOP = bn([0.36, 0.03, 0.72], [60, 50]);
const BN_RACK = bn([0.36, 0.2, 0.7], [60, 50]); // 랙 위(눈 위)
const BN_MID = bn([0.36, -0.03, 0.4], [50, 50]);
const BN_BOTTOM = bn([0.36, -0.075, 0.16], [44, 50]);
const BN_LIE: Pose3 = { ...bn([0.3, 0.1, 0.3], [20, 40], -4), armL: { upper: [150, 35], fore: [185, 20], grip: 180, fist: 0.3 }, armR: { upper: [150, 35], fore: [185, 20], grip: 180, fist: 0.3 } };
const BENCH = { k: 'box', z0: -1.0, z1: 0.18, top: 0.44, fit: true, width: 0.3 } as const;
const bnGear = (rack: boolean) => [BENCH, { k: 'barbell' as const, at: 'hands' as const }, ...(rack ? [{ k: 'rack' as const, at: 'hands' as const, dz: -0.03 }] : [{ k: 'rack' as const, z: -0.86, y: 1.02 }])];

export const bench: DemoSpec = {
  keys: [BN_TOP, BN_RACK, BN_MID, BN_BOTTOM, BN_LIE],
  hint: { gear: bnGear(false) },
  steps: [
    { title: '눕는 위치', text: { setup: 0 }, pose: 6, view: 'side', gear: [BENCH, { k: 'rack', z: -0.86, y: 1.02 }, { k: 'barbell', at: [0, 1.035, -0.83] }], check: '눈이 바 바로 아래. 머리·등 윗부분·엉덩이가 벤치에 닿습니다.' },
    { title: '어깨뼈 모으기', text: '어깨뼈를 뒤로 모으고 엉덩이 쪽으로 끌어내려 벤치에 단단히 누릅니다. 가슴이 들리고 허리에 손바닥 하나 들어갈 아치가 생깁니다.', pose: 3, view: 'side', focus: ['trap_mid', 'trap_lower', 'rhomboids', 'lat'], check: '세트 내내 어깨뼈가 풀리지 않습니다.' },
    { title: '그립·발', text: { setup: 1 }, pose: 3, view: 'front', focus: ['forearm_flexors'], check: '내렸을 때 아래팔이 바닥과 수직이 되는 너비가 알맞습니다. 손목은 꺾지 않고 바가 손바닥 아래쪽에 놓입니다.' },
    { title: '바 빼기', text: '숨을 들이마시고 팔을 펴 바를 랙에서 빼 어깨 관절 바로 위로 가져옵니다.', pose: 2, view: 'side', focus: ['triceps_lat', 'triceps_long', 'delt_ant'], check: '팔꿈치를 다 편 채 바가 어깨 위에 멈춥니다.' },
    { title: '내리기', text: { cue: 0 }, pose: 4, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'delt_ant'], check: '2–3초에 걸쳐 내립니다. 바는 살짝 발 쪽으로 비스듬히 내려옵니다.' },
    { title: '팔꿈치 각도', text: { cue: 1 }, pose: 5, view: 'top', focus: ['pec_sternal', 'pec_abdominal', 'delt_ant'], check: '위에서 보면 팔꿈치가 어깨 높이(90도)가 아니라 그보다 아래에 있습니다.' },
    { title: '가슴 터치', text: '바가 가슴 중간(명치 위)에 가볍게 닿습니다. 튕기지 않고, 아래팔은 바닥과 수직입니다.', pose: 5, view: 'side', focus: ['pec_sternal', 'pec_clav', 'pec_abdominal'], check: '손목–팔꿈치가 수직으로 한 줄. 엉덩이는 벤치에 붙어 있습니다.' },
    { title: '밀어 올리기', text: { cue: 2 }, pose: 4, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'triceps_lat', 'triceps_long', 'delt_ant'], check: '발로 바닥을 밀어 몸을 고정하고, 바는 가슴에서 어깨 위로 비스듬히 올라갑니다.' },
    { title: '잠금', text: '팔꿈치를 펴 어깨 위에서 멈추고 숨을 내쉽니다. 어깨뼈는 계속 모은 채로 둡니다.', pose: 2, view: 'quarter', focus: ['triceps_lat', 'triceps_med', 'triceps_long'] },
    { title: '랙에 걸기', text: '마지막 회가 끝나면 팔을 편 채 바를 뒤로 옮겨 걸이에 닿는 것을 확인하고 내려놓습니다.', pose: 3, view: 'side', check: '힘이 다하기 전에 끝냅니다. 무거운 세트는 세이프티 바나 보조자를 둡니다.' },
  ],
  checks: [
    { view: 'side', title: '옆에서: 바의 길과 아치', items: ['바는 어깨 위 ↔ 가슴 중간을 비스듬한 선으로 오갑니다.', '가슴 터치 때 아래팔이 수직입니다.', '엉덩이·어깨·머리가 벤치에서 뜨지 않습니다.'] },
    { view: 'top', title: '위에서: 팔꿈치와 그립', items: ['팔꿈치가 몸통과 45–70도. 90도로 벌어지면 어깨 앞쪽 부담이 커집니다.', '양손이 바 중앙에서 같은 거리입니다.', '바가 가슴 중간에 닿습니다(목이나 배 쪽이 아닙니다).'] },
    { view: 'front', title: '발 쪽에서: 좌우 균형', items: ['바가 기울지 않고 수평으로 움직입니다.', '손목이 뒤로 꺾이지 않고 팔꿈치 위에 있습니다.', '두 발이 바닥을 누르고 무릎이 벌어지거나 흔들리지 않습니다.'] },
  ],
  targets: { primary: ['pec_sternal', 'pec_clav', 'pec_abdominal'], synergists: ['delt_ant', 'triceps_lat', 'triceps_long', 'triceps_med'], stabilizers: ['serratus', 'trap_mid', 'rhomboids', 'lat', 'infraspinatus'] },
};

export const BIG3 = { squat, deadlift, bench };
