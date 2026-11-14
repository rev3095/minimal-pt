// 3D 컷: hamstrings. 작성 규칙은 docs/MODEL3D_AUTHORING.md
// 문장은 앱이 직접 썼다(절차 DB·백과 항목과 NSCA 운동 기술의 일반 원칙: 중립 척추, 통제된 속도).
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Gear } from '../../lib/body3d/gear';
import type { Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

type V2 = [number, number];

// ───────── 루마니안 데드리프트(바벨) ─────────
// 팔은 늘어뜨린 채 바가 다리를 스치도록 조금 뒤로 당긴다
const hgArm = (sag: number, grip = 180): Arm3 => ({ upper: [sag, 9], fore: [sag, 5], grip, fist: 0.95, twist: -25 });
const hgLeg = (thigh: number, shin: number): Leg3 => ({ thigh: [thigh, 4], shin: [shin, 0], toeOut: 8 });
const hinge = (torso: number, arm: number, thigh: number, shin: number, head: number): Pose3 => ({ torso, head, armL: hgArm(arm), armR: hgArm(arm), legL: hgLeg(thigh, shin), legR: hgLeg(thigh, shin) });
const RDL_STAND = hinge(176, 10, 5, -5, 0);
const RDL_HIGH = hinge(148, -7, 15, 1, -8); // 바가 허벅지 중간
const RDL_KNEE = hinge(120, -18, 22, 4, -14); // 바가 무릎
const RDL_BOTTOM = hinge(100, -20, 27, 7, -20); // 정강이 중간

const rdl: DemoSpec = {
  keys: [RDL_STAND, RDL_HIGH, RDL_KNEE, RDL_BOTTOM],
  hint: { gear: [{ k: 'barbell', at: 'hands' }] },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 2, view: 'side', focus: ['erector', 'forearm_flexors', 'trap_upper'], check: '무릎은 잠그지 않고 살짝만 굽힙니다. 귀–어깨–엉덩이–발목이 한 줄입니다.' },
    { title: '그립·등 고정', text: '바는 어깨너비로, 손등이 앞을 보게 잡습니다. 가슴을 펴고 겨드랑이를 조여 바를 허벅지에 붙입니다.', pose: 2, view: 'front', focus: ['lat', 'trap_mid', 'forearm_flexors'], check: '양손이 바 중앙에서 같은 거리이고 바가 수평입니다.' },
    { title: '엉덩이 뒤로', text: { cue: 0 }, pose: 3, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'glute_max', 'erector'], check: '무릎이 앞으로 나오지 않고 엉덩이만 뒤로 갑니다. 바는 허벅지를 스칩니다.' },
    { title: '무릎 지나기', text: '숨을 들이마시며 같은 속도로 계속 내려갑니다. 등은 곧게 두고 바를 무릎과 정강이 가까이 붙입니다.', pose: 4, view: 'quarter', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'erector', 'lat'], check: '바가 다리에서 떨어지지 않습니다.' },
    { title: '최저점', text: { cue: 1 }, pose: 5, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'adductor_magnus'], check: '등이 둥글게 말리기 직전에서 멈춥니다. 무릎 각도는 처음과 같습니다.' },
    { title: '당기는 느낌', text: '허벅지 뒤가 길게 당겨야 맞는 자세입니다. 허리만 뻐근하면 덜 내려가고 바를 다리에 더 붙입니다.', pose: 5, view: 'rear', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'], check: '좌우 엉덩이 높이가 같고 등이 평평합니다.' },
    { title: '엉덩이 밀기', text: { cue: 2 }, pose: 4, view: 'quarter', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'adductor_magnus'], check: '허리로 젖혀 올리지 않고 엉덩이를 앞으로 보냅니다.' },
    { title: '마무리', text: '엉덩이와 무릎을 펴고 곧게 서서 숨을 내쉽니다. 허리를 뒤로 젖히지 않습니다.', pose: 2, view: 'side', focus: ['glute_max', 'erector'] },
  ],
  checks: [
    { view: 'side', title: '옆에서: 바의 길과 등', items: ['바가 허벅지–무릎–정강이를 따라 거의 수직으로 오르내립니다.', '목–등–허리가 한 줄이고 허리가 말리지 않습니다.', '무릎은 살짝 굽힌 각도 그대로이고 스쿼트처럼 앉지 않습니다.'] },
    { view: 'rear', title: '뒤에서: 엉덩이와 등', items: ['좌우 엉덩이 높이가 같습니다.', '어깨뼈가 벌어져 등이 둥글어지지 않습니다.'] },
  ],
};

// ───────── 덤벨 루마니안 데드리프트 ─────────
const DB2: Gear[] = [
  { k: 'dumbbell', at: 'handR' },
  { k: 'dumbbell', at: 'handL' },
];
const dbArm = (sag: number): Arm3 => ({ upper: [sag, 7], fore: [sag, 2], grip: 180, fist: 0.95, twist: -20 });
const dbHinge = (torso: number, arm: number, thigh: number, shin: number, head: number): Pose3 => ({ ...hinge(torso, arm, thigh, shin, head), armL: dbArm(arm), armR: dbArm(arm) });
const DBR_STAND = dbHinge(176, 14, 5, -5, 0);
const DBR_MID = dbHinge(134, -10, 19, 3, -6);
const DBR_BOTTOM = dbHinge(100, -16, 27, 7, -10);

const db_rdl: DemoSpec = {
  keys: [DBR_STAND, DBR_MID, DBR_BOTTOM],
  hint: { gear: DB2 },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['erector', 'forearm_flexors'], check: '발은 골반 너비, 손등이 앞을 봅니다.' },
    { title: '숨·등 고정', text: '가슴을 펴고 숨을 들이마셔 배에 힘을 줍니다. 어깨는 귀에서 멀리 내립니다.', pose: 2, view: 'side', focus: ['rectus_abdominis', 'erector', 'lat'] },
    { title: '엉덩이 뒤로', text: { cue: 0 }, pose: 3, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'glute_max'], check: '덤벨이 허벅지와 무릎을 스치듯 내려갑니다.' },
    { title: '등과 시선', text: { cue: 1 }, pose: 4, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'erector'], check: '고개를 들어 앞을 보지 않습니다. 목이 등과 한 줄입니다.' },
    { title: '최저점 확인', text: '허벅지 뒤가 당기는 지점에서 멈춥니다. 등이 말리기 직전까지만 내려갑니다.', pose: 4, view: 'rear', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'], check: '양쪽 덤벨 높이가 같습니다.' },
    { title: '올라오기', text: '숨을 내쉬며 엉덩이를 앞으로 밀어 일어섭니다. 덤벨은 다리에 붙인 채 올라옵니다.', pose: 3, view: 'quarter', focus: ['glute_max', 'biceps_femoris', 'semitendinosus'], check: '허리로 들어 올리지 않습니다.' },
    { title: '마무리', text: '곧게 서서 엉덩이를 조이고 끝냅니다. 허리는 젖히지 않습니다.', pose: 2, view: 'side', focus: ['glute_max'] },
  ],
};

// ───────── 레그 컬(엎드려) ─────────
const LC_HIP_Y = 0.64;
const lcArm: Arm3 = { upper: [38, 22], fore: [78, 8], grip: 90, fist: 0.9 };
const lc = (shin: number, foot?: number): Pose3 => ({
  torso: 92,
  head: -8,
  armL: lcArm,
  armR: lcArm,
  legL: { thigh: [-90, 4], shin: [shin, 2], foot },
  legR: { thigh: [-90, 4], shin: [shin, 2], foot },
  hip: [0, LC_HIP_Y, 0],
  pin: 'hip',
});
const LC_START = lc(-94);
const LC_MID = lc(-140);
const LC_END = lc(152);
// 패드는 발목 뒤(아킬레스건 쪽)에 닿는다: 정강이 방향에 수직으로 종아리 쪽
const lcPad = (off: [number, number, number]): Gear => ({ k: 'pad', at: 'ankles', off, len: 0.42 });
const lcBench: Gear[] = [
  { k: 'box', z0: 0, z1: 1, top: 0.5, width: 0.34 },
];
const lcGear = (off: [number, number, number]): Gear[] => [...lcBench, lcPad(off)];

const leg_curl: DemoSpec = {
  keys: [LC_START, LC_MID, LC_END],
  hint: { gear: lcGear([0, 0.085, 0]) },
  steps: [
    { title: '자리 잡기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['rectus_abdominis'], check: '무릎이 벤치 끝에서 살짝 나와 있고, 패드는 종아리가 아니라 발목 뒤에 있습니다.' },
    { title: '손잡이·골반', text: '손잡이를 잡고 골반을 벤치에 눌러 붙입니다. 배에 힘을 주고 숨을 들이마십니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'glute_max'], check: '엉덩이가 들리지 않습니다.' },
    { title: '당기기', text: '숨을 내쉬며 무릎만 굽혀 패드를 당깁니다. 허벅지 앞은 벤치에 붙인 채로 둡니다.', pose: 3, view: 'side', gear: lcGear([0, 0.06, -0.06]), focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'], check: '허리가 꺾이거나 엉덩이가 솟지 않습니다.' },
    { title: '끝까지 굽히기', text: { cue: 0 }, pose: 4, view: 'side', gear: lcGear([0, -0.04, -0.075]), focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'gastrocnemius'], check: '맨 위에서 잠깐 멈춥니다.' },
    { title: '뒤에서 보기', text: '허벅지 뒤 아래쪽(무릎 가까이)이 단단하게 뭉치는 느낌이 납니다. 두 다리가 같은 속도로 움직입니다.', pose: 4, view: 'rear', gear: lcGear([0, -0.04, -0.075]), focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'] },
    { title: '천천히 펴기', text: '숨을 들이마시며 무게를 버티면서 천천히 폅니다. 툭 떨어뜨리지 않습니다.', pose: 3, view: 'quarter', gear: lcGear([0, 0.06, -0.06]), focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'] },
    { title: '다 펴기', text: '무릎이 거의 펴질 때까지 내린 뒤, 무게를 내려놓지 않고 바로 다음 회를 시작합니다.', pose: 2, view: 'side', focus: ['biceps_femoris', 'semitendinosus'] },
  ],
};

// ───────── 시티드 레그 컬 ─────────
const SC_HIP_Y = 0.62;
const scArm: Arm3 = { upper: [8, 14], fore: [30, 4], grip: 90, fist: 0.9 };
const sc = (shin: number, torso = 166): Pose3 => ({
  torso,
  head: 0,
  armL: scArm,
  armR: scArm,
  legL: { thigh: [88, 5], shin: [shin, 0] },
  legR: { thigh: [88, 5], shin: [shin, 0] },
  hip: [0, SC_HIP_Y, 0],
  pin: 'hip',
});
const SC_START = sc(72);
const SC_MID = sc(25);
const SC_END = sc(-22);
const scSeat: Gear[] = [
  { k: 'box', z0: -0.14, z1: 0.36, top: 0.52, width: 0.44, fit: true },
  { k: 'plank', a: [-0.16, 0.5], b: [-0.3, 1.12], width: 0.4, thick: 0.06 },
];
const scGear = (ankleOff: [number, number, number], thighPad = true): Gear[] => [
  ...scSeat,
  { k: 'pad', at: 'ankles', off: ankleOff, len: 0.42 },
  ...(thighPad ? [{ k: 'pad' as const, at: 'knees' as const, off: [0, 0.06, -0.1] as [number, number, number], len: 0.44 }] : []),
];

const seated_curl: DemoSpec = {
  keys: [SC_START, SC_MID, SC_END],
  hint: { gear: scGear([0, -0.085, 0]) },
  steps: [
    { title: '앉기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['rectus_abdominis'], check: '등과 엉덩이가 등받이에 붙고, 무릎이 의자 끝 회전축 옆에 옵니다.' },
    { title: '발목 패드', text: { setup: 1 }, pose: 2, view: 'quarter', check: '패드가 종아리가 아니라 발목 바로 위 뒤쪽에 닿습니다.' },
    { title: '손잡이·숨', text: '옆 손잡이를 잡아 엉덩이가 뜨지 않게 누르고 숨을 들이마십니다.', pose: 2, view: 'front', focus: ['rectus_abdominis', 'forearm_flexors'] },
    { title: '당기기', text: '숨을 내쉬며 무릎만 굽혀 패드를 아래로 당깁니다. 허벅지는 패드 아래에서 움직이지 않습니다.', pose: 3, view: 'side', gear: scGear([0, -0.05, -0.07]), focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'] },
    { title: '끝까지 굽히기', text: { cue: 0 }, pose: 4, view: 'side', gear: scGear([0, 0.03, -0.085]), focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'gastrocnemius'], check: '엉덩이가 의자에서 들리지 않습니다.' },
    { title: '천천히 펴기', text: '숨을 들이마시며 무게를 버티면서 폅니다. 반만 움직이지 말고 무릎이 거의 펴질 때까지 돌아갑니다.', pose: 3, view: 'quarter', gear: scGear([0, -0.05, -0.07]), focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'] },
    { title: '다 편 자세', text: '다리를 편 자리에서 허벅지 뒤가 길게 늘어납니다. 상체를 약간 앞으로 숙이면 더 늘어납니다.', pose: 2, patch: { torso: 172 }, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'] },
  ],
};

// ───────── 노르딕 햄스트링 컬 ─────────
const ndLeg = (thigh: number): Leg3 => ({ thigh: [thigh, 4], shin: [-90, 0], foot: -80 });
const ndArm = (upper: V2, fore: V2, fist = 0.2, wrist = 0): Arm3 => ({ upper, fore, grip: 180, fist, wrist });
const nd = (lean: number, upper: V2, fore: V2, head = 0, wrist = 0): Pose3 => ({
  torso: 180 - lean,
  head,
  armL: ndArm(upper, fore, 0.1, wrist),
  armR: ndArm(upper, fore, 0.1, wrist),
  legL: ndLeg(-lean),
  legR: ndLeg(-lean),
});
const ND_START = nd(0, [20, 12], [120, -8]);
const ND_LEAN1 = nd(22, [30, 12], [130, -8]);
const ND_LEAN2 = nd(48, [45, 14], [140, -6]);
const ND_CATCH = nd(74, [20, 28], [95, -6], -15, 70);
const ndGear: Gear[] = [
  { k: 'mat', z0: -0.75, z1: 0.9 },
  { k: 'pad', at: 'ankles', off: [0, 0.09, 0.03], len: 0.5 },
];

const nordic: DemoSpec = {
  keys: [ND_START, ND_LEAN1, ND_LEAN2, ND_CATCH],
  hint: { gear: ndGear },
  steps: [
    { title: '무릎 꿇기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['glute_max', 'rectus_abdominis'], check: '발목이 들리지 않게 단단히 고정됐는지 먼저 확인합니다.' },
    { title: '몸을 한 줄로', text: '무릎–엉덩이–어깨를 한 줄로 세우고 엉덩이와 배에 힘을 줍니다. 손은 가슴 앞에 둡니다.', pose: 2, view: 'quarter', focus: ['glute_max', 'rectus_abdominis', 'erector'] },
    { title: '기울이기', text: { cue: 0 }, pose: 3, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'glute_max'], check: '엉덩이를 뒤로 빼지 않습니다. 무릎에서 어깨까지 곧습니다.' },
    { title: '버티기', text: '숨을 천천히 내쉬며 허벅지 뒤로 버텨 내려가는 속도를 늦춥니다. 버틸 수 있는 데까지만 갑니다.', pose: 4, view: 'rear', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'gastrocnemius'], check: '허벅지 뒤가 강하게 버티는 느낌이 납니다.' },
    { title: '손으로 받기', text: { cue: 1 }, pose: 5, view: 'side', focus: ['pec_sternal', 'triceps_lat', 'delt_ant'], check: '얼굴이 아니라 손이 먼저 바닥에 닿습니다.' },
    { title: '돌아오기', text: '손으로 바닥을 밀어 몸을 띄운 뒤, 허벅지 뒤로 당겨 처음 자세로 돌아옵니다.', pose: 3, view: 'quarter', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'glute_max'] },
  ],
};

// ───────── 굿모닝 ─────────
const gmArm: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [0.34, 0.125, -0.085], pole: [-20, 28], grip: 150, fist: 0.9, wrist: 10 };
const gm = (torso: number, thigh: number, shin: number, head: number): Pose3 => ({ torso, head, armL: gmArm, armR: gmArm, legL: hgLeg(thigh, shin), legR: hgLeg(thigh, shin) });
const GM_STAND = gm(176, 5, -5, 0);
const GM_MID = gm(140, 17, 2, -8);
const GM_BOTTOM = gm(106, 26, 6, -16);
const GM_BAR: Gear[] = [{ k: 'barbell', at: 'back', size: 'small' }];

const good_morning: DemoSpec = {
  keys: [GM_STAND, GM_MID, GM_BOTTOM],
  hint: { gear: GM_BAR },
  steps: [
    { title: '바 얹기', text: { setup: 0 }, pose: 2, view: 'rear', gear: [...GM_BAR, { k: 'rack', at: 'back', dz: 0.02, safety: 0.9 }], focus: ['trap_upper', 'trap_mid', 'rhomboids'], check: '바는 목뼈가 아니라 어깨 위 살집에 얹습니다.' },
    { title: '가벼운 무게', text: { setup: 1 }, pose: 2, view: 'side', focus: ['erector'], check: '무릎은 살짝 굽히고 발은 골반에서 어깨너비로 둡니다.' },
    { title: '숨 채우기', text: '바를 등 쪽으로 당겨 어깨뼈를 모으고, 숨을 들이마셔 배를 단단히 합니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique', 'erector', 'trap_mid'] },
    { title: '엉덩이 뒤로', text: '무릎 각도는 그대로 두고 엉덩이를 뒤로 보내며 숙이기 시작합니다. 체중은 발 가운데에 둡니다.', pose: 3, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'glute_max', 'erector'], check: '무릎이 더 굽혀져 스쿼트가 되지 않습니다.' },
    { title: '숙인 자세', text: { cue: 0 }, pose: 4, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'erector'], check: '허리가 둥글게 말리기 전에 멈춥니다. 바가 목 쪽으로 구르지 않습니다.' },
    { title: '등 확인', text: '뒤에서 보면 등이 평평하고 바가 수평입니다. 허벅지 뒤와 허리가 함께 버팁니다.', pose: 4, view: 'rear', focus: ['erector', 'multifidus', 'biceps_femoris', 'semitendinosus'] },
    { title: '일어서기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'erector'] },
    { title: '마무리', text: '곧게 서서 숨을 내쉽니다. 허리를 젖히지 않고, 다음 회 전에 다시 숨을 채웁니다.', pose: 2, view: 'side', focus: ['glute_max', 'erector'] },
  ],
};

// ───────── 한 발 루마니안 데드리프트(오른발로 디딤) ─────────
const slArm = (sag: number): Arm3 => ({ upper: [sag, 8], fore: [sag, 3], grip: 90, fist: 0.95 });
const sl = (torso: number, arm: number, st: V2, back: V2, head: number, foot?: number): Pose3 => ({
  torso,
  head,
  armL: slArm(arm),
  armR: slArm(arm),
  legR: { thigh: [st[0], 3], shin: [st[1], 0], toeOut: 5 },
  legL: { thigh: [back[0], 3], shin: [back[1], 0], foot },
});
const SL_STAND2 = sl(178, 3, [4, -4], [4, -4], 0); // 두 발
const SL_STAND = sl(177, 3, [5, -5], [-8, -32], 0, 40); // 왼발을 살짝 뗌
const SL_MID = sl(140, 2, [14, -1], [-42, -50], -6, -10);
const SL_BOTTOM = sl(100, 0, [20, 2], [-80, -84], -10, -50);

const sl_rdl: DemoSpec = {
  keys: [SL_STAND2, SL_STAND, SL_MID, SL_BOTTOM],
  hint: { gear: DB2 },
  steps: [
    { title: '덤벨 들고 서기', text: '양손에 덤벨을 들고 발을 골반 너비로 섭니다. 가슴을 펴고 배에 힘을 줍니다.', pose: 2, view: 'front', focus: ['rectus_abdominis', 'forearm_flexors'] },
    { title: '한 발로 서기', text: { setup: 0 }, pose: 3, view: 'side', focus: ['glute_med', 'peroneals', 'tibialis_ant'], check: '디딘 발의 엄지·새끼·뒤꿈치가 모두 바닥을 누릅니다.' },
    { title: '숙이기 시작', text: '숨을 들이마시며 엉덩이를 뒤로 보냅니다. 상체가 숙는 만큼 뒷다리가 올라가 시소처럼 움직입니다.', pose: 4, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'glute_max', 'glute_med'] },
    { title: '최저점', text: { cue: 0 }, pose: 5, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'glute_max'], check: '머리에서 뒤꿈치까지 한 줄이고, 덤벨은 디딘 다리 가까이 내려갑니다.' },
    { title: '골반 수평', text: '뒤에서 보면 양쪽 골반 높이가 같습니다. 든 다리 쪽 골반이 바깥으로 열리지 않게 발끝을 바닥으로 향합니다.', pose: 5, view: 'rear', focus: ['glute_med', 'glute_max', 'biceps_femoris', 'semitendinosus'], check: '든 다리의 발끝이 옆이 아니라 바닥을 봅니다.' },
    { title: '올라오기', text: { cue: 1 }, pose: 4, view: 'quarter', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'glute_med'] },
    { title: '마무리', text: '숨을 내쉬며 곧게 섭니다. 한쪽을 다 하면 발을 바꿔 같은 횟수로 합니다.', pose: 3, view: 'quarter', focus: ['glute_max', 'glute_med'] },
  ],
};

// ───────── 파워 클린 ─────────
const pcArm = (sag: number, out = 9): Arm3 => ({ upper: [sag, out], fore: [sag, 5], grip: 180, fist: 0.95, twist: -25 });
const pcLeg = (thigh: number, shin: number, foot?: number): Leg3 => ({ thigh: [thigh, 5], shin: [shin, 0], toeOut: 10, foot });
const pc = (torso: number, arm: number, thigh: number, shin: number, head: number, extra: Partial<Pose3> = {}, foot?: number): Pose3 => ({ torso, head, armL: pcArm(arm), armR: pcArm(arm), legL: pcLeg(thigh, shin, foot), legR: pcLeg(thigh, shin, foot), ...extra });
const PC_START = pc(119, -4, 68, -15, -22);
const PC_KNEE = pc(128, -2, 40, -4, -16);
const PC_POWER = pc(168, 8, 22, -14, -4); // 바가 허벅지 위쪽, 무릎이 다시 앞으로
const PC_EXTEND = pc(182, 16, -3, -5, 0, { shrug: 22 }, 55); // 까치발·어깨 으쓱
const pcPull: Arm3 = { upper: [-10, 65], fore: [42, -31], grip: 180, fist: 0.95 };
const PC_PULL: Pose3 = { ...pc(184, 0, 4, -6, 0, { shrug: 18 }, 65), armL: pcPull, armR: pcPull };
const pcRack: Arm3 = { upper: [42, 10], fore: [170, 15], grip: 0, fist: 0.5, wrist: 60 };
const PC_CATCH: Pose3 = { ...pc(170, 0, 38, -16, 0), armL: pcRack, armR: pcRack };
const PC_STAND: Pose3 = { ...pc(178, 0, 3, -2, 0), armL: pcRack, armR: pcRack };
const PC_HANDS: Gear[] = [{ k: 'barbell', at: 'hands' }];
const PC_FRONT: Gear[] = [{ k: 'barbell', at: 'hands' }];

const power_clean: DemoSpec = {
  keys: [PC_START, PC_KNEE, PC_POWER, PC_EXTEND, PC_PULL, PC_CATCH, PC_STAND],
  hint: { gear: PC_HANDS },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 3, view: 'side', focus: ['erector', 'lat', 'biceps_femoris', 'semitendinosus'], check: '바는 발 중앙 위, 어깨는 바보다 조금 앞, 등은 곧습니다.' },
    { title: '빈 봉부터', text: { setup: 1 }, pose: 3, view: 'quarter', gear: [{ k: 'barbell', at: 'hands', size: 'small' }], focus: ['forearm_flexors', 'erector'], check: '손은 어깨너비보다 조금 넓게, 팔은 곧게 폅니다.' },
    { title: '무릎까지', text: '숨을 들이마셔 버티고, 등 각도를 지키며 다리로 바닥을 밀어 바를 무릎까지 올립니다. 여기까지는 서두르지 않습니다.', pose: 4, view: 'side', focus: ['vastus_lat', 'rectus_femoris', 'glute_max', 'erector'], check: '바가 정강이를 스치고 팔은 펴져 있습니다.' },
    { title: '바를 허벅지로', text: '바가 무릎을 지나면 상체를 세우며 바를 허벅지 위쪽까지 끌어옵니다. 팔은 아직 줄처럼 펴 둡니다.', pose: 5, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'glute_max', 'lat'] },
    { title: '한 번에 펴기', text: { cue: 0 }, pose: 6, view: 'side', focus: ['glute_max', 'biceps_femoris', 'vastus_lat', 'gastrocnemius', 'trap_upper'], check: '엉덩이·무릎·발목이 다 펴지고 어깨가 으쓱 올라갑니다. 팔로 당기지 않습니다.' },
    { title: '몸을 바 아래로', text: '떠오르는 바를 몸 가까이 두고 팔꿈치를 위로 굽히며 몸을 바 아래로 빠르게 넣습니다.', pose: 7, view: 'quarter', focus: ['trap_upper', 'delt_lat', 'biceps_long'], check: '바가 몸에서 멀어져 큰 원을 그리지 않습니다.' },
    { title: '어깨 앞에서 받기', text: { cue: 1 }, pose: 8, view: 'side', gear: PC_FRONT, focus: ['vastus_lat', 'rectus_femoris', 'glute_max', 'delt_ant', 'erector'], check: '팔꿈치가 앞을 높이 향하고, 바는 손이 아니라 어깨 앞에 얹힙니다.' },
    { title: '일어서기', text: '무릎과 엉덩이를 펴고 곧게 선 뒤 숨을 내쉽니다.', pose: 9, view: 'quarter', gear: PC_FRONT, focus: ['vastus_lat', 'rectus_femoris', 'glute_max'] },
    { title: '내려놓기', text: '바를 허벅지로 내린 뒤 엉덩이를 뒤로 빼며 바닥에 놓습니다. 매 회 처음 자세를 다시 잡습니다.', pose: 5, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'erector'] },
  ],
};

// ───────── 서서 무릎 굽히기(오른다리) ─────────
const skArm: Arm3 = { upper: [28, 10], fore: [82, -2], grip: 180, fist: 0.7, wrist: 10 };
const sk = (shinR: number, thighR = 0, footR?: number): Pose3 => ({
  torso: 178,
  head: 0,
  armL: skArm,
  armR: skArm,
  legL: { thigh: [0, 4], shin: [0, 0], toeOut: 6 },
  legR: { thigh: [thighR, 4], shin: [shinR, 0], toeOut: 6, foot: footR },
});
const SK_START = sk(0);
const SK_MID = sk(-58, 2);
const SK_END = sk(-112, 3);
const skGear: Gear[] = [
  { k: 'box', z0: 0.42, z1: 0.82, top: 0.45, width: 0.4 },
  { k: 'plank', a: [0.42, 0.45], b: [0.4, 0.98], width: 0.4, thick: 0.04 },
  { k: 'pad', at: 'ankleR', off: [0, 0.03, 0], len: 0.1 },
  { k: 'pad', at: 'ankleL', off: [0, 0.03, 0], len: 0.1 },
];

const standing_knee_curl: DemoSpec = {
  keys: [SK_START, SK_MID, SK_END],
  hint: { gear: skGear },
  steps: [
    { title: '의자 잡고 서기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['glute_med', 'rectus_abdominis'], check: '곧게 서서 의자에는 손만 가볍게 올립니다.' },
    { title: '무릎 나란히', text: '두 무릎을 나란히 붙이고 배에 힘을 줍니다. 디딘 다리(왼쪽) 무릎은 잠그지 않습니다.', pose: 2, view: 'rear', focus: ['glute_med', 'rectus_abdominis'] },
    { title: '굽혀 올리기', text: '숨을 내쉬며 오른쪽 뒤꿈치를 엉덩이 쪽으로 들어 올립니다. 무릎은 제자리에서 아래를 향합니다.', pose: 3, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus'], check: '무릎이 앞으로 나가지 않습니다.' },
    { title: '끝까지', text: { cue: 0 }, pose: 4, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'gastrocnemius'], check: '허리를 젖히지 않고 허벅지가 바닥과 수직입니다.' },
    { title: '뒤에서 보기', text: '허벅지 뒤 아래쪽에 힘이 들어갑니다. 골반이 한쪽으로 기울지 않게 디딘 쪽 엉덩이로 버팁니다.', pose: 4, view: 'rear', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'glute_med'] },
    { title: '천천히 내리기', text: '숨을 들이마시며 발을 천천히 내립니다. 바닥에 닿기 직전에 다음 회를 시작하고, 다 하면 다리를 바꿉니다.', pose: 3, view: 'quarter', focus: ['biceps_femoris', 'semitendinosus'] },
  ],
};

export const HAMSTRINGS3D: Record<string, DemoSpec> = { rdl, db_rdl, leg_curl, seated_curl, nordic, good_morning, sl_rdl, power_clean, standing_knee_curl };
