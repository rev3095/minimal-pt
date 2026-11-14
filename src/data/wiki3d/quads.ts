// 3D 컷: quads. 작성 규칙은 docs/MODEL3D_AUTHORING.md
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Gear } from '../../lib/body3d/gear';
import type { Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

type A2 = [number, number];
type V3 = [number, number, number];
const leg = (thigh: A2, shin: A2, extra: Partial<Leg3> = {}): Leg3 => ({ thigh, shin, ...extra });
const both = (torso: number, arm: Arm3, l: Leg3, extra: Partial<Pose3> = {}): Pose3 => ({ torso, armL: arm, armR: arm, legL: l, legR: l, ...extra });

// ───────── 프런트 스쿼트 ─────────
const fsArm: Arm3 = { upper: [80, 6], fore: [-125, 14], grip: 180, wrist: 70, fist: 0.3 };
const fsLeg = (thigh: A2, shin: A2) => leg(thigh, shin, { toeOut: 22 });
const fs = (torso: number, thigh: A2, shin: A2, head = 0): Pose3 => both(torso, fsArm, fsLeg(thigh, shin), { head });
const FS_TOP = fs(178, [3, 8], [-2, 8]);
const FS_Q = fs(171, [36, 15], [-15, 1], -2);
const FS_HALF = fs(165, [66, 21], [-26, -5], -4);
const FS_BOTTOM = fs(160, [96, 25], [-34, -9], -6);
const FS_RACK: Gear[] = [{ k: 'barbell', at: 'front', off: [0, 0, -0.04] }, { k: 'rack', at: 'front', dz: 0.05, safety: 0.75 }];

const front_squat: DemoSpec = {
  keys: [FS_TOP, FS_Q, FS_HALF, FS_BOTTOM],
  hint: { gear: [{ k: 'barbell', at: 'front', off: [0, 0, -0.04] }] },
  steps: [
    { title: '바 얹기', text: { setup: 0 }, pose: 2, view: 'quarter', gear: FS_RACK, focus: ['delt_ant', 'trap_upper'], check: '바는 손이 아니라 어깨 앞쪽 살집 위에 놓이고, 팔꿈치가 앞을 향해 들려 있습니다.' },
    { title: '그립', text: '손은 어깨너비보다 조금 넓게, 손가락 두세 개만 바 아래에 걸어도 됩니다. 손은 바가 구르지 않게 잡아 줄 뿐입니다.', pose: 2, view: 'front', gear: FS_RACK, focus: ['delt_ant', 'forearm_flexors'], check: '양 팔꿈치 높이가 같고 정면을 향합니다.' },
    { title: '스탠스', text: { setup: 1 }, pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'erector'], check: '발끝은 조금 바깥으로, 체중은 발 전체에 싣습니다.' },
    { title: '숨 채우기', text: '내려가기 전에 숨을 크게 들이마셔 배에 힘을 채웁니다. 가슴을 들어 올려 등 윗부분이 굽지 않게 합니다.', pose: 2, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'erector', 'trap_mid'] },
    { title: '내려가기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max', 'erector'], check: '바가 발 중앙 위에서 수직으로 내려갑니다.' },
    { title: '최저점', text: '허벅지가 바닥과 나란해질 때까지 앉습니다. 무릎은 발끝 방향으로 벌어지고 뒤꿈치는 바닥에 붙어 있습니다.', pose: 5, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'vastus_int', 'glute_max', 'adductor_magnus'], check: '상체가 서 있고 팔꿈치가 여전히 앞을 가리킵니다.' },
    { title: '팔꿈치 들고 일어서기', text: { cue: 1 }, pose: 4, view: 'front', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'], check: '무릎이 안으로 모이지 않습니다.' },
    { title: '마무리', text: '무릎과 엉덩이를 끝까지 펴고 서서 숨을 내쉽니다. 다시 숨을 채운 뒤 다음 회를 합니다.', pose: 2, view: 'quarter', focus: ['rectus_femoris', 'glute_max'] },
  ],
  checks: [
    { view: 'side', title: '옆에서: 상체와 바의 길', items: ['상체가 세트 내내 곧게 서 있습니다.', '팔꿈치가 떨어지지 않고 앞을 향해 들려 있습니다.', '바가 발 중앙 위에서 오르내립니다.'] },
    { view: 'front', title: '앞에서: 무릎과 팔꿈치', items: ['무릎이 발끝과 같은 방향으로 벌어집니다.', '양 팔꿈치 높이가 같고 바가 수평입니다.'] },
  ],
  targets: { synergists: ['glute_max', 'adductor_magnus', 'soleus'], stabilizers: ['erector', 'rectus_abdominis', 'trap_upper', 'delt_ant'] },
};

// ───────── 고블릿 스쿼트 ─────────
const gbArm: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [0.07, 0.0, 0.17], pole: [5, 35], grip: 90, fist: 0.8 };
const gbLeg = (thigh: A2, shin: A2) => leg(thigh, shin, { toeOut: 25 });
const gb = (torso: number, thigh: A2, shin: A2, head = 0): Pose3 => both(torso, gbArm, gbLeg(thigh, shin), { head });
const GB_TOP = gb(178, [3, 11], [-2, 9]);
const GB_HALF = gb(166, [60, 26], [-22, -4], -4);
const GB_BOTTOM = gb(158, [98, 31], [-32, -10], -7);
const GB_GEAR: Gear[] = [{ k: 'dumbbell', at: 'goblet' }];

const goblet_squat: DemoSpec = {
  keys: [GB_TOP, GB_HALF, GB_BOTTOM],
  hint: { gear: GB_GEAR },
  steps: [
    { title: '덤벨 들기', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['biceps_long', 'delt_ant', 'trap_upper'], check: '덤벨을 두 손으로 감싸 가슴에 붙이고 팔꿈치는 아래를 향합니다.' },
    { title: '스탠스', text: { setup: 1 }, pose: 2, view: 'front', focus: ['rectus_abdominis', 'erector'], check: '발끝은 조금 바깥으로 둡니다.' },
    { title: '내려가기', text: '숨을 들이마시며 엉덩이와 무릎을 함께 굽혀 내려갑니다. 덤벨은 가슴에 붙인 채로 둡니다.', pose: 3, view: 'side', focus: ['vastus_lat', 'rectus_femoris', 'glute_max', 'erector'], check: '덤벨이 몸에서 떨어지지 않습니다.' },
    { title: '최저점', text: { cue: 0 }, pose: 4, view: 'front', focus: ['vastus_lat', 'vastus_med', 'glute_max', 'adductors'], check: '팔꿈치가 무릎 안쪽에 오고 무릎은 발끝 방향으로 벌어집니다.' },
    { title: '깊이 확인', text: '허리가 말리지 않는 깊이까지만 앉습니다. 뒤꿈치는 바닥에 붙어 있습니다.', pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max', 'adductor_magnus'], check: '상체가 서 있고 뒤꿈치가 들리지 않습니다.' },
    { title: '일어서기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '마무리', text: '무릎과 엉덩이를 다 펴고 서서 숨을 내쉽니다.', pose: 2, view: 'side', focus: ['glute_max', 'rectus_femoris'] },
  ],
};

// ───────── 레그 프레스(45도 썰매) ─────────
const LP_HIP: V3 = [0, 0.45, 0];
const lpArm: Arm3 = { upper: [25, 14], fore: [75, 4], grip: 90, fist: 0.85 };
const lp = (thigh: A2, shin: A2, foot = 225): Pose3 => both(225, lpArm, leg(thigh, shin, { foot }), { head: 4, hip: LP_HIP, pin: 'hip' });
const LP_TOP = lp([141, 8], [129, 0]);
const LP_MID = lp([160, 11], [110, 0]);
const LP_BOTTOM = lp([180, 14], [90, 0]);
const LP_SEAT: Gear[] = [
  { k: 'plank', a: [0.0, 0.26], b: [-0.66, 0.9], width: 0.36, thick: 0.07 },
  { k: 'plank', a: [-0.02, 0.28], b: [0.3, 0.36], width: 0.36, thick: 0.07 },
];
const LP_GEAR: Gear[] = [...LP_SEAT, { k: 'platform', at: 'feet', angle: 225, len: 0.6, off: [0, -0.01, 0.06] }];

const leg_press: DemoSpec = {
  keys: [LP_TOP, LP_MID, LP_BOTTOM],
  hint: { gear: LP_GEAR },
  steps: [
    { title: '앉기', text: { setup: 0 }, pose: 3, view: 'side', focus: ['rectus_abdominis'], check: '허리 아래쪽과 엉덩이가 등받이·좌석에 빈틈없이 닿습니다.' },
    { title: '손잡이·걸쇠', text: '좌석 옆 손잡이를 잡고 다리로 발판을 받친 뒤 안전 걸쇠를 풉니다. 무릎은 살짝 굽힌 채로 둡니다.', pose: 2, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'forearm_flexors'] },
    { title: '내리기', text: '숨을 들이마시며 무릎을 굽혀 발판을 천천히 내립니다. 무릎은 발끝과 같은 방향으로 움직입니다.', pose: 3, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '최저점', text: { cue: 0 }, pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'vastus_int', 'glute_max', 'adductor_magnus'], check: '엉덩이가 좌석에서 뜨지 않고 허리가 말리지 않습니다.' },
    { title: '무릎 방향', text: '무릎이 안으로 모이지 않게 발끝 방향으로 벌려 둡니다. 뒤꿈치는 발판에서 떨어지지 않습니다.', pose: 4, view: 'quarter', focus: ['vastus_med', 'adductors', 'glute_med'] },
    { title: '밀기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '끝 자세', text: '무릎이 다 펴지기 직전에 멈추고 숨을 내쉽니다. 세트를 마치면 걸쇠를 다시 걸고 발을 내립니다.', pose: 2, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris'], check: '무릎이 살짝 굽은 채로 멈춥니다.' },
  ],
};

// ───────── 핵 스쿼트 ─────────
const hkArm: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [0.2, 0.1, 0.1], pole: [30, 30], grip: 90, fist: 0.9 };
const hk = (thigh: A2, shin: A2): Pose3 => both(195, hkArm, leg(thigh, shin, { foot: 105, toeOut: 12 }), { head: 6 });
const HK_TOP = hk([28, 6], [24, 2]);
const HK_MID = hk([66, 11], [-6, -1]);
const HK_BOTTOM = hk([100, 15], [-30, -5]);
const HK_GEAR: Gear[] = [
  { k: 'platform', at: 'back', angle: 195, len: 0.8, off: [0, -0.31, 0.06] },
  { k: 'pad', at: 'back', len: 0.13, off: [0.15, 0.04, 0.03] },
  { k: 'pad', at: 'back', len: 0.13, off: [-0.15, 0.04, 0.03] },
  { k: 'platform', at: [0, 0.005, 0.035], angle: 105, len: 0.5 },
  { k: 'plank', a: [-0.4, 0.0], b: [-0.936, 2.0], width: 0.12, thick: 0.06 },
];

const hack_squat: DemoSpec = {
  keys: [HK_TOP, HK_MID, HK_BOTTOM],
  hint: { gear: HK_GEAR },
  steps: [
    { title: '패드에 기대기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['rectus_abdominis', 'erector'], check: '등과 엉덩이가 패드에 닿고 어깨가 어깨 패드 아래에 들어갑니다.' },
    { title: '손잡이·걸쇠', text: '어깨 옆 손잡이를 잡고 다리를 펴 썰매를 받친 뒤 안전 걸쇠를 풉니다. 발끝은 조금 바깥으로 둡니다.', pose: 2, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'forearm_flexors'] },
    { title: '내려가기', text: '숨을 들이마시며 무릎을 굽혀 천천히 내려갑니다. 등과 엉덩이는 패드에 붙인 채로 둡니다.', pose: 3, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '최저점', text: { cue: 0 }, pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'vastus_int', 'rectus_femoris', 'glute_max'], check: '뒤꿈치가 발판에 붙어 있습니다.' },
    { title: '무릎 방향', text: '무릎이 안으로 모이지 않고 둘째·셋째 발가락 쪽을 향하는지 확인합니다.', pose: 4, view: 'front', focus: ['vastus_med', 'adductors', 'glute_med'], check: '양 무릎 간격이 발 간격과 같거나 조금 넓습니다.' },
    { title: '밀어 올리기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '끝 자세', text: '무릎을 잠그기 직전까지 펴고 숨을 내쉽니다. 세트를 마치면 걸쇠를 다시 겁니다.', pose: 2, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris'] },
  ],
};

// ───────── 덤벨 런지(오른발을 내딛음) ─────────
const DB2: Gear[] = [{ k: 'dumbbell', at: 'handL' }, { k: 'dumbbell', at: 'handR' }];
const dbArm: Arm3 = { upper: [2, 9], fore: [5, 6], grip: 90, fist: 0.9 };
const LG_STAND: Pose3 = { torso: 180, armL: dbArm, armR: dbArm, legL: leg([1, 4], [0, 2]), legR: leg([1, 4], [0, 2]), hip: [0, 0.9, -0.02] };
const LG_STEP: Pose3 = { torso: 179, armL: dbArm, armR: dbArm, legR: leg([42, 3], [9, 0]), legL: leg([-20, 3], [-51, 0], { foot: 42 }), hip: [0, 0.8, 0.477] };
const LG_BOTTOM: Pose3 = { torso: 176, head: -2, armL: dbArm, armR: dbArm, legR: leg([82, 3], [-9, 0]), legL: leg([8, 3], [-96, 0], { foot: 28 }), hip: [0, 0.5, 0.445] };

const lunge: DemoSpec = {
  keys: [LG_STAND, LG_STEP, LG_BOTTOM],
  hint: { gear: DB2 },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['forearm_flexors', 'trap_upper', 'rectus_abdominis'], check: '발은 골반 너비, 어깨는 내리고 시선은 정면입니다.' },
    { title: '내딛기', text: '숨을 들이마시며 오른발을 크게 앞으로 내딛고 발바닥 전체로 디딥니다. 상체는 곧게 세워 둡니다.', pose: 3, view: 'side', focus: ['glute_med', 'rectus_femoris', 'vastus_lat'], check: '두 발은 한 줄이 아니라 골반 너비만큼 벌어져 있습니다.' },
    { title: '내려가기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'], check: '앞 정강이는 거의 수직이고 뒷무릎은 바닥에 닿기 직전입니다.' },
    { title: '무릎·골반 정렬', text: '앞무릎은 발끝과 같은 방향을 향하고, 골반은 좌우로 기울지 않게 정면을 봅니다.', pose: 4, view: 'front', focus: ['glute_med', 'vastus_med', 'adductors'], check: '앞무릎이 안으로 모이지 않습니다.' },
    { title: '밀어 돌아오기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'glute_max', 'biceps_femoris'] },
    { title: '마무리', text: '두 발을 모아 바로 서서 숨을 내쉽니다. 반대쪽 다리도 같은 횟수로 합니다.', pose: 2, view: 'side', focus: ['glute_max', 'rectus_abdominis'] },
  ],
};

// ───────── 불가리안 스플릿 스쿼트(오른발이 앞) ─────────
const BG_TOP: Pose3 = { torso: 176, armL: dbArm, armR: dbArm, legR: leg([22, 3], [5, 0]), legL: leg([-30, 3], [-90, 0], { foot: -85 }), hip: [0, 0.85, -0.19] };
const BG_MID: Pose3 = { torso: 172, head: -2, armL: dbArm, armR: dbArm, legR: leg([48, 3], [-4, 0]), legL: leg([-21, 3], [-108, 0], { foot: -92 }), hip: [0, 0.75, -0.28] };
const BG_BOTTOM: Pose3 = { torso: 168, head: -4, armL: dbArm, armR: dbArm, legR: leg([66, 4], [-12, 0]), legL: leg([-26, 3], [-125, 0], { foot: -98 }), hip: [0, 0.6, -0.295] };
const BG_GEAR: Gear[] = [{ k: 'box', z0: -1.0, z1: -0.6, top: 0.48, width: 1.0 }, ...DB2];

const bulgarian: DemoSpec = {
  keys: [BG_TOP, BG_MID, BG_BOTTOM],
  hint: { gear: BG_GEAR },
  steps: [
    { title: '발 올리기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['glute_med', 'rectus_abdominis'], check: '뒷발은 발등만 가볍게 얹고, 체중은 대부분 앞발에 있습니다.' },
    { title: '상체·골반', text: '양손에 덤벨을 들고 가슴을 폅니다. 골반과 어깨가 정면을 보게 두고 숨을 들이마십니다.', pose: 2, view: 'front', focus: ['glute_med', 'ext_oblique', 'forearm_flexors'], check: '골반이 한쪽으로 돌아가거나 기울지 않습니다.' },
    { title: '내려가기', text: '앞무릎을 발끝 방향으로 굽히며 엉덩이를 아래로 내립니다. 뒷다리는 힘을 빼고 따라 내려갑니다.', pose: 3, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '최저점', text: { cue: 0 }, pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max', 'adductor_magnus'], check: '앞발 뒤꿈치가 바닥에 붙어 있습니다.' },
    { title: '무릎 정렬', text: '앞무릎이 안으로 모이지 않고 발끝과 같은 방향을 향하는지 확인합니다.', pose: 4, view: 'front', focus: ['glute_med', 'vastus_med', 'adductors'] },
    { title: '올라오기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'glute_max'] },
    { title: '마무리', text: '앞무릎을 거의 다 펴고 숨을 내쉽니다. 한쪽을 다 마친 뒤 발을 바꿔 같은 횟수로 합니다.', pose: 2, view: 'quarter', focus: ['glute_max', 'rectus_femoris'] },
  ],
};

// ───────── 레그 익스텐션 ─────────
const RAD = Math.PI / 180;
const LE_HIP: V3 = [0, 0.66, 0];
const leArm: Arm3 = { upper: [8, 14], fore: [35, 6], grip: 90, fist: 0.85 };
const le = (shin: number): Pose3 => both(192, leArm, leg([92, 6], [shin, 0], { foot: shin + 82 }), { hip: LE_HIP, pin: 'hip' });
/** 정강이 앞(발목 바로 위)에 놓이는 패드의 자리: 발목 기준 */
const shinPad = (shin: number): V3 => [0, 0.075 * Math.sin(shin * RAD) + 0.05 * Math.cos(shin * RAD), 0.075 * Math.cos(shin * RAD) - 0.05 * Math.sin(shin * RAD)];
const LE_SEAT: Gear[] = [
  { k: 'box', z0: -0.14, z1: 0.34, top: 0.56, width: 0.42, fit: true },
  { k: 'plank', a: [-0.12, 0.6], b: [-0.27, 1.3], width: 0.36, thick: 0.07 },
];
const leGear = (shin: number): Gear[] => [...LE_SEAT, { k: 'pad', at: 'ankles', off: shinPad(shin), len: 0.46 }];
const LE_START = -14;
const LE_MID = 34;
const LE_END = 80;

const leg_ext: DemoSpec = {
  keys: [le(LE_START), le(LE_MID), le(LE_END)],
  hint: { gear: leGear(LE_START) },
  steps: [
    { title: '의자 맞추기', text: { setup: 0 }, pose: 2, view: 'side', gear: leGear(LE_START), check: '무릎 옆 한가운데가 기구의 회전축과 겹칩니다. 무릎 뒤가 좌석 끝에 닿습니다.' },
    { title: '패드 위치', text: { setup: 1 }, pose: 2, view: 'quarter', gear: leGear(LE_START), focus: ['tibialis_ant'], check: '패드가 발등이 아니라 정강이 아래쪽에 닿습니다.' },
    { title: '손잡이·등', text: '등과 엉덩이를 등받이에 붙이고 좌석 옆 손잡이를 잡습니다. 숨을 들이마시고 준비합니다.', pose: 2, view: 'front', gear: leGear(LE_START), focus: ['rectus_abdominis', 'forearm_flexors'] },
    { title: '펴기', text: '숨을 내쉬며 반동 없이 무릎을 폅니다. 엉덩이는 좌석에 붙인 채로 둡니다.', pose: 3, view: 'side', gear: leGear(LE_MID), focus: ['rectus_femoris', 'vastus_lat', 'vastus_med', 'vastus_int'] },
    { title: '끝에서 멈춤', text: { cue: 0 }, pose: 4, view: 'side', gear: leGear(LE_END), focus: ['rectus_femoris', 'vastus_lat', 'vastus_med', 'vastus_int'], check: '무릎이 다 펴진 자리에서 허벅지 앞을 조입니다.' },
    { title: '조이기', text: '끝 자세에서 허벅지 앞쪽 전체가 단단해지는 것을 느낍니다. 발끝은 정면을 향합니다.', pose: 4, view: 'quarter', gear: leGear(LE_END), focus: ['vastus_med', 'vastus_lat', 'rectus_femoris'] },
    { title: '천천히 내리기', text: '숨을 들이마시며 무게를 버티면서 처음 자리까지 끝까지 내립니다.', pose: 3, view: 'quarter', gear: leGear(LE_MID), focus: ['rectus_femoris', 'vastus_lat', 'vastus_med'] },
  ],
};

// ───────── 스텝업(오른발로 올라섬) ─────────
const suArm: Arm3 = { upper: [2, 8], fore: [8, 5], grip: 90, fist: 0.4 };
const SU_BOX: Gear[] = [{ k: 'box', z0: 0.145, z1: 0.66, top: 0.38, width: 0.6, solid: true }];
const SU_STAND: Pose3 = { torso: 180, armL: suArm, armR: suArm, legL: leg([1, 4], [0, 2]), legR: leg([1, 4], [0, 2]), hip: [0, 0.9, -0.06] };
const SU_FOOT: Pose3 = { torso: 174, armL: suArm, armR: suArm, legL: leg([-2, 4], [-2, 2]), legR: leg([80, 4], [-23, 0], { foot: 90 }), hip: [0, 0.9, -0.02] };
const SU_MID: Pose3 = { torso: 170, armL: suArm, armR: suArm, legL: leg([-6, 4], [-22, 2], { foot: 55 }), legR: leg([46, 4], [-15, 0], { foot: 90 }), hip: [0, 1.12, 0.04], pin: 'hip' };
const SU_UP: Pose3 = { torso: 180, armL: suArm, armR: suArm, legL: leg([2, 4], [0, 2]), legR: leg([2, 4], [0, 2]), hip: [0, 1.26, 0.25], pin: 'hip' };
const SU_DOWN: Pose3 = { torso: 172, armL: suArm, armR: suArm, legL: leg([-14, 4], [-4, 2], { foot: 50 }), legR: leg([62, 4], [-22, 0], { foot: 90 }), hip: [0, 1.02, 0.03], pin: 'hip' };

const step_up: DemoSpec = {
  keys: [SU_STAND, SU_FOOT, SU_MID, SU_UP, SU_DOWN],
  hint: { gear: SU_BOX },
  steps: [
    { title: '상자 앞에 서기', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['rectus_abdominis'], check: '상자가 밀리거나 흔들리지 않는지 먼저 확인합니다.' },
    { title: '발 올리기', text: '오른발 전체를 상자 위에 올립니다. 뒤꿈치가 상자 밖으로 나오지 않게 합니다.', pose: 3, view: 'side', focus: ['iliopsoas', 'rectus_femoris'], check: '무릎이 발끝과 같은 방향을 향합니다.' },
    { title: '밀어 올라서기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'], check: '아래쪽 발로 바닥을 차지 않고 올린 다리 힘으로만 올라갑니다.' },
    { title: '무릎 정렬', text: '올라서는 동안 무릎이 안으로 모이지 않게 하고, 골반은 수평으로 둡니다. 숨을 내쉽니다.', pose: 4, view: 'front', focus: ['glute_med', 'vastus_med', 'glute_max'] },
    { title: '올라선 자세', text: '무릎과 엉덩이를 다 펴고 상자 위에 곧게 섭니다. 왼발은 가볍게 옆에 댑니다.', pose: 5, view: 'quarter', focus: ['glute_max', 'vastus_lat', 'gastrocnemius'] },
    { title: '천천히 내려오기', text: { cue: 1 }, pose: 6, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'], check: '왼발이 바닥에 조용히 닿을 만큼 천천히 내려옵니다.' },
    { title: '마무리', text: '왼발이 바닥에 닿으면 한 회가 끝납니다. 한쪽을 다 마친 뒤 발을 바꿉니다.', pose: 3, view: 'quarter', focus: ['vastus_lat', 'glute_max'] },
  ],
};

// ───────── 의자 앉았다 일어서기 ─────────
const csArmL: Arm3 = { upper: [18, 12], fore: [135, -62], grip: 90, fist: 0.3 };
const csArmR: Arm3 = { upper: [18, 12], fore: [122, -66], grip: 90, fist: 0.3 };
const cs = (torso: number, thigh: A2, shin: A2, head = 0): Pose3 => ({ torso, head, armL: csArmL, armR: csArmR, legL: leg(thigh, shin), legR: leg(thigh, shin) });
const CS_SIT = cs(178, [88, 7], [-4, 0]);
const CS_LEAN = cs(152, [86, 7], [-8, 0], -12);
const CS_RISE = cs(150, [56, 7], [-16, 0], -12);
const CS_STAND = cs(180, [2, 5], [0, 2]);
const CS_CHAIR: Gear[] = [
  { k: 'box', z0: -0.62, z1: -0.17, top: 0.38, width: 0.44, fit: true },
  { k: 'plank', a: [-0.62, 0.42], b: [-0.66, 0.85], width: 0.44, thick: 0.04 },
];

const chair_stand: DemoSpec = {
  keys: [CS_SIT, CS_LEAN, CS_RISE, CS_STAND],
  hint: { gear: CS_CHAIR },
  steps: [
    { title: '앉은 자세', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'erector'], check: '발은 골반 너비로 무릎 바로 아래나 조금 뒤에 둡니다.' },
    { title: '상체 숙이기', text: '숨을 들이마시고 등을 편 채 상체를 약간 앞으로 숙여 체중을 발로 옮깁니다.', pose: 3, view: 'side', focus: ['erector', 'glute_max', 'iliopsoas'], check: '코가 발끝 위에 올 만큼만 숙입니다.' },
    { title: '일어서기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '무릎 방향', text: '일어서는 동안 무릎이 안으로 모이지 않게 발끝 방향으로 둡니다.', pose: 4, view: 'front', focus: ['glute_med', 'vastus_med'] },
    { title: '선 자세', text: '무릎과 엉덩이를 다 펴고 곧게 서서 숨을 내쉽니다.', pose: 5, view: 'quarter', focus: ['glute_max', 'rectus_femoris'] },
    { title: '천천히 앉기', text: '엉덩이를 뒤로 빼며 의자에 닿을 때까지 버티면서 내려갑니다. 털썩 앉지 않습니다.', pose: 4, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '난이도 조절', text: { cue: 1 }, pose: 2, view: 'side', focus: ['rectus_femoris'] },
  ],
};

// ───────── 앉아서 무릎 펴기(발목 중량, 오른다리) ─────────
const akArm: Arm3 = { upper: [-4, 13], fore: [12, 6], grip: 90, fist: 0.7 };
const ak = (shinR: number): Pose3 => ({ torso: 182, armL: akArm, armR: akArm, legL: leg([90, 6], [0, 0]), legR: leg([90, 6], [shinR, 0], { foot: shinR + 85 }), hip: [0, 0.47, -0.41] });
const AK_GEAR: Gear[] = [
  { k: 'box', z0: -0.6, z1: -0.1, top: 0.38, width: 0.44, fit: true },
  { k: 'plank', a: [-0.6, 0.42], b: [-0.66, 0.9], width: 0.44, thick: 0.04 },
  { k: 'pad', at: 'ankleR', len: 0.1, off: [0, 0.04, 0] },
  { k: 'pad', at: 'ankleL', len: 0.1, off: [0, 0.04, 0] },
];

const ankle_knee_ext: DemoSpec = {
  keys: [ak(0), ak(42), ak(82)],
  hint: { gear: AK_GEAR },
  steps: [
    { title: '깊이 앉기', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['rectus_abdominis'], check: '엉덩이를 등받이까지 넣어 앉고 허리를 폅니다.' },
    { title: '손·상체', text: '양손으로 의자 옆을 가볍게 잡고 상체를 세웁니다. 숨을 들이마십니다.', pose: 2, view: 'side', focus: ['erector', 'rectus_abdominis'] },
    { title: '펴기', text: '숨을 내쉬며 오른쪽 무릎을 천천히 폅니다. 허벅지는 의자에서 떼지 않습니다.', pose: 3, view: 'side', focus: ['rectus_femoris', 'vastus_lat', 'vastus_med', 'vastus_int'] },
    { title: '끝에서 멈춤', text: { cue: 0 }, pose: 4, view: 'side', focus: ['rectus_femoris', 'vastus_lat', 'vastus_med', 'vastus_int'], check: '무릎이 다 펴지고 엉덩이가 의자에서 들리지 않습니다.' },
    { title: '조이기', text: '끝 자세에서 발끝을 몸 쪽으로 당기고 허벅지 앞을 단단히 조입니다.', pose: 4, view: 'quarter', focus: ['vastus_med', 'vastus_lat', 'rectus_femoris', 'tibialis_ant'] },
    { title: '천천히 내리기', text: '숨을 들이마시며 발을 천천히 내립니다. 한쪽을 다 마친 뒤 반대쪽 다리를 합니다.', pose: 3, view: 'quarter', focus: ['rectus_femoris', 'vastus_lat', 'vastus_med'] },
  ],
};

// ───────── 월 싯 ─────────
const wsArm: Arm3 = { upper: [-3, 10], fore: [0, 6], grip: 170, fist: 0.1 };
const ws = (thigh: A2, shin: A2): Pose3 => both(180, wsArm, leg(thigh, shin, { foot: 90 }));
const WS_STAND = ws([35, 5], [30.5, 1]);
const WS_SLIDE = ws([58, 6], [11.5, 0]);
const WS_HOLD = ws([90, 7], [3, 0]);
const WS_GEAR: Gear[] = [{ k: 'wall', z: -0.56 }];

const wall_sit: DemoSpec = {
  keys: [WS_STAND, WS_SLIDE, WS_HOLD],
  hint: { gear: WS_GEAR },
  steps: [
    { title: '벽에 기대기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['rectus_abdominis'], check: '머리 뒤·등·엉덩이가 벽에 닿습니다.' },
    { title: '미끄러져 내려가기', text: '등을 벽에 붙인 채 무릎을 굽혀 천천히 미끄러져 내려갑니다. 발은 그 자리에 둡니다.', pose: 3, view: 'side', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris', 'glute_max'] },
    { title: '버티기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['vastus_lat', 'vastus_med', 'vastus_int', 'rectus_femoris'], check: '허벅지는 바닥과 나란하고 무릎은 발목 바로 위에 있습니다.' },
    { title: '무릎·손', text: '무릎은 발끝 방향으로 두고, 손은 허벅지를 짚지 않게 몸 옆에 둡니다.', pose: 4, view: 'front', focus: ['vastus_med', 'vastus_lat', 'adductors', 'glute_med'] },
    { title: '호흡', text: { cue: 1 }, pose: 4, view: 'quarter', focus: ['rectus_femoris', 'vastus_lat', 'vastus_med', 'rectus_abdominis'], check: '숨을 참지 않습니다. 허리 아래쪽도 벽에 붙여 둡니다.' },
    { title: '일어나기', text: '시간이 되면 발로 바닥을 밀어 벽을 타고 올라옵니다. 힘이 다 빠지기 전에 끝냅니다.', pose: 3, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'glute_max'] },
  ],
};

// ───────── 카프 레이즈(발판 끝에 서서) ─────────
const crArm: Arm3 = { upper: [0, 9], fore: [4, 6], grip: 90, fist: 0.2 };
const cr = (foot: number, y: number, z = 0): Pose3 => both(180, crArm, leg([1, 4], [0, 1], { foot }), { hip: [0, y, z], pin: 'hip' });
const CR_STEP: Gear[] = [{ k: 'box', z0: 0.09, z1: 0.5, top: 0.15, width: 0.7, solid: true }];
const CR_FLAT = cr(90, 1.038);
const CR_LOW = cr(108, 1.008);
const CR_HIGH = cr(52, 1.094, 0.05);

const calf_raise: DemoSpec = {
  keys: [CR_FLAT, CR_LOW, CR_HIGH],
  hint: { gear: CR_STEP },
  steps: [
    { title: '발판에 서기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['gastrocnemius', 'soleus', 'tibialis_ant'], check: '발가락 뿌리(발볼)가 발판 끝에 걸리고 뒤꿈치는 허공에 있습니다.' },
    { title: '몸 세우기', text: '무릎을 편 채 몸을 곧게 세우고 발은 골반 너비로 둡니다. 균형이 어렵다면 벽이나 난간에 손끝을 댑니다.', pose: 2, view: 'rear', focus: ['glute_med', 'rectus_abdominis', 'peroneals'] },
    { title: '뒤꿈치 내리기', text: '숨을 들이마시며 뒤꿈치를 발판 아래로 천천히 내립니다. 종아리가 길게 늘어납니다.', pose: 3, view: 'side', focus: ['gastrocnemius', 'soleus'], check: '뒤꿈치가 발볼보다 낮게 내려갑니다.' },
    { title: '끝까지 올리기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['gastrocnemius', 'soleus', 'peroneals'], check: '무릎은 편 채 발목만 움직입니다.' },
    { title: '멈춤 확인', text: '맨 위에서 엄지발가락 쪽으로 체중을 싣고 종아리를 조입니다. 발목이 바깥으로 꺾이지 않게 합니다.', pose: 4, view: 'back', focus: ['gastrocnemius', 'soleus'], check: '양 뒤꿈치 높이가 같습니다.' },
    { title: '천천히 내려오기', text: '튕기지 않고 천천히 뒤꿈치를 내려 다시 늘린 자세로 돌아갑니다.', pose: 3, view: 'rear', focus: ['gastrocnemius', 'soleus'] },
  ],
};

// ───────── 한 발 카프 레이즈(오른발) ─────────
const scArm: Arm3 = { upper: [52, 12], fore: [84, 0], grip: 180, wrist: 55, fist: 0 };
const sc = (foot: number, y: number, z = 0): Pose3 => ({ torso: 180, armL: scArm, armR: scArm, legR: leg([1, 4], [0, 1], { foot }), legL: leg([6, 4], [-82, 0], { foot: -20 }), hip: [0, y, z], pin: 'hip' });
const SC_GEAR: Gear[] = [{ k: 'box', z0: 0.09, z1: 0.6, top: 0.15, width: 0.7, solid: true }, { k: 'wall', z: 0.6 }];
const SC_FLAT = sc(90, 1.038);
const SC_LOW = sc(108, 1.008);
const SC_HIGH = sc(52, 1.094, 0.05);

const single_calf: DemoSpec = {
  keys: [SC_FLAT, SC_LOW, SC_HIGH],
  hint: { gear: SC_GEAR },
  steps: [
    { title: '한 발로 서기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['gastrocnemius', 'soleus', 'glute_med'], check: '손은 균형만 잡습니다. 체중은 디딘 발의 발볼에 있습니다.' },
    { title: '골반 수평', text: '반대쪽 다리는 무릎을 굽혀 뒤로 들고, 골반이 한쪽으로 기울지 않게 몸을 곧게 세웁니다.', pose: 2, view: 'rear', focus: ['glute_med', 'peroneals', 'rectus_abdominis'] },
    { title: '뒤꿈치 내리기', text: '숨을 들이마시며 뒤꿈치를 계단 아래로 천천히 내려 종아리를 늘립니다.', pose: 3, view: 'side', focus: ['gastrocnemius', 'soleus'] },
    { title: '끝까지 올리기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['gastrocnemius', 'soleus', 'peroneals'], check: '디딘 무릎은 편 채로 둡니다. 손으로 몸을 끌어올리지 않습니다.' },
    { title: '멈춤 확인', text: '맨 위에서 종아리를 조입니다. 발목이 바깥으로 꺾이지 않게 엄지발가락 쪽으로 누릅니다.', pose: 4, view: 'rear', focus: ['gastrocnemius', 'soleus'] },
    { title: '천천히 내려오기', text: '천천히 뒤꿈치를 내립니다. 한쪽을 다 마친 뒤 발을 바꿔 같은 횟수로 합니다.', pose: 3, view: 'rear', focus: ['gastrocnemius', 'soleus'] },
  ],
};

// ───────── 시티드 카프 레이즈 ─────────
const stArm: Arm3 = { upper: [20, 10], fore: [75, -4], grip: 180, fist: 0.6 };
const st = (thigh: number, foot: number): Pose3 => both(176, stArm, leg([thigh, 5], [0, 0], { foot }), { hip: [0, 0.6, 0], pin: 'hip' });
const ST_FLAT = st(92, 90);
const ST_LOW = st(86, 108);
const ST_HIGH = st(100, 55);
const ST_GEAR: Gear[] = [
  { k: 'box', z0: -0.2, z1: 0.2, top: 0.5, width: 0.4, fit: true },
  { k: 'box', z0: 0.44, z1: 0.75, top: 0.13, width: 0.6, solid: true },
  { k: 'pad', at: 'knees', len: 0.52, off: [0, 0.07, -0.07] },
];

const seated_calf: DemoSpec = {
  keys: [ST_FLAT, ST_LOW, ST_HIGH],
  hint: { gear: ST_GEAR },
  steps: [
    { title: '앉아 패드 대기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['soleus'], check: '패드는 무릎뼈가 아니라 그 바로 위 허벅지 끝에 닿습니다.' },
    { title: '발 위치', text: '발볼만 발판에 올리고 뒤꿈치는 허공에 둡니다. 손은 패드 손잡이에 얹고 걸쇠를 풉니다.', pose: 2, view: 'quarter', focus: ['soleus', 'tibialis_ant'] },
    { title: '뒤꿈치 내리기', text: '숨을 들이마시며 뒤꿈치를 최대한 내려 종아리 아래쪽을 늘립니다.', pose: 3, view: 'side', focus: ['soleus', 'gastrocnemius'], check: '뒤꿈치가 발볼보다 낮습니다.' },
    { title: '밀어 올리기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['soleus', 'gastrocnemius'], check: '무릎이 패드를 밀어 올립니다. 상체를 뒤로 젖혀 돕지 않습니다.' },
    { title: '멈춤', text: '맨 위에서 종아리 아래 깊은 곳을 조이며 잠깐 멈춥니다. 숨을 내쉽니다.', pose: 4, view: 'quarter', focus: ['soleus', 'peroneals'] },
    { title: '천천히 내리기', text: '튕기지 않고 천천히 뒤꿈치를 내려 다시 늘린 자세로 돌아갑니다.', pose: 3, view: 'quarter', focus: ['soleus', 'gastrocnemius'] },
  ],
};

// ───────── 레그 프레스 카프 레이즈 ─────────
const pc = (foot: number): Pose3 => lp([139, 6], [131, 0], foot);
const PC_FLAT = pc(222);
const PC_LOW = pc(240);
const PC_HIGH = pc(186);
const PC_GEAR: Gear[] = [...LP_SEAT, { k: 'platform', at: 'feet', angle: 225, len: 0.6, off: [0, 0.2, -0.15] }];

const press_calf: DemoSpec = {
  keys: [PC_FLAT, PC_LOW, PC_HIGH],
  hint: { gear: PC_GEAR },
  steps: [
    { title: '발 걸치기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['gastrocnemius', 'soleus', 'vastus_lat'], check: '발볼이 발판에 충분히 걸리고 뒤꿈치만 발판 밖에 있습니다.' },
    { title: '무릎 고정', text: '등과 엉덩이를 붙이고 손잡이를 잡습니다. 무릎은 살짝 굽힌 각도 그대로 세트 내내 고정합니다.', pose: 2, view: 'quarter', focus: ['vastus_lat', 'vastus_med', 'rectus_femoris'] },
    { title: '늘리기', text: '숨을 들이마시며 발끝을 몸 쪽으로 당기듯 뒤꿈치를 내려 종아리를 늘립니다.', pose: 3, view: 'side', focus: ['gastrocnemius', 'soleus'] },
    { title: '끝까지 밀기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['gastrocnemius', 'soleus', 'peroneals'], check: '무릎 각도는 그대로이고 발목만 움직입니다.' },
    { title: '멈춤', text: '끝에서 종아리를 조이며 잠깐 멈추고 숨을 내쉽니다. 엄지발가락 쪽으로 밉니다.', pose: 4, view: 'quarter', focus: ['gastrocnemius', 'soleus'] },
    { title: '천천히 돌아오기', text: '튕기지 않고 천천히 돌아와 다시 늘립니다. 세트를 마치면 발 전체를 발판에 올린 뒤 걸쇠를 겁니다.', pose: 3, view: 'quarter', focus: ['gastrocnemius', 'soleus'] },
  ],
};

export const QUADS3D: Record<string, DemoSpec> = { front_squat, goblet_squat, leg_press, hack_squat, lunge, bulgarian, leg_ext, step_up, chair_stand, ankle_knee_ext, wall_sit, calf_raise, single_calf, seated_calf, press_calf };
