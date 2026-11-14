// 3D 컷: back. 작성 규칙은 docs/MODEL3D_AUTHORING.md
// 문장은 앱이 직접 썼다(중립 척추·어깨뼈 먼저·통제된 속도라는 일반 원칙과 백과 항목의 feel·breathing·tips 에 맞춤).
// 자세 번호: 백과 2D 자세가 0·1, keys 는 2번부터.
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Gear } from '../../lib/body3d/gear';
import type { Ang2, Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

type V3 = [number, number, number];
/** 손목 자리(가슴 관절 기준)로 팔을 놓는다 */
const rArm = (reach: V3, pole: Ang2, grip = 180, more?: Partial<Arm3>): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole, grip, fist: 0.92, ...more });

// ───────── 풀업 · 친업 (철봉에 손이 고정) ─────────
const hangLeg: Leg3 = { thigh: [6, 3], shin: [-28, 1], foot: 35 };
const hang = (torso: number, curl: number, shrug: number, reach: V3, pole: Ang2, grip: number, head = 0): Pose3 => ({
  torso,
  curl,
  shrug,
  head,
  armL: rArm(reach, pole, grip),
  armR: rArm(reach, pole, grip),
  legL: hangLeg,
  legR: hangLeg,
  hip: [0, 1.2, 0],
  pin: 'hip',
});
const PULLBAR: Gear[] = [{ k: 'bar', at: 'hands' }];

const PU_W = 0.37;
const PU_HANG = hang(180, 0, 14, [PU_W, 0.66, 0.05], [90, 30], 180);
const PU_SET = hang(181, -3, 0, [PU_W, 0.62, 0.05], [90, 30], 180);
const PU_MID = hang(184, -6, 0, [PU_W, 0.42, 0.1], [-10, 62], 180, -4);
const PU_TOP = hang(187, -10, 0, [PU_W, 0.17, 0.15], [-20, 55], 180, -10);

const pullup: DemoSpec = {
  keys: [PU_HANG, PU_SET, PU_MID, PU_TOP],
  hint: { gear: PULLBAR },
  steps: [
    { title: '그립', text: { setup: 0 }, pose: 2, view: 'front', focus: ['forearm_flexors'], check: '양손이 바 가운데에서 같은 거리에 있습니다.' },
    { title: '난이도 조절', text: { setup: 1 }, pose: 2, view: 'quarter', check: '반동 없이 한 번도 어렵다면 도움을 받아 같은 자세로 연습합니다.' },
    { title: '매달리기', text: '팔을 다 펴고 매달려 숨을 들이마십니다. 배에 힘을 주고 다리를 모아 몸이 흔들리지 않게 합니다.', pose: 2, view: 'side', focus: ['rectus_abdominis', 'forearm_flexors', 'lat'], check: '몸이 앞뒤로 흔들리지 않고 멈춰 있습니다.' },
    { title: '어깨 내리기', text: '팔을 굽히기 전에 어깨를 귀에서 멀어지게 아래로 끌어내립니다. 몸이 조금 떠오르면 등으로 당길 준비가 된 것입니다.', pose: 3, view: 'back', focus: ['trap_lower', 'lat', 'rhomboids'], check: '목이 길어 보이고 어깨가 귀에서 멀어집니다.' },
    { title: '당기기', text: '숨을 내쉬며 팔꿈치를 바깥 아래로 끌어내립니다. 손으로 바를 당기기보다 팔꿈치를 옆구리에 붙이러 간다고 생각합니다.', pose: 4, view: 'back', focus: ['lat', 'teres_major', 'biceps_long', 'brachialis'], check: '좌우 팔꿈치가 같은 높이로 내려옵니다.' },
    { title: '턱이 바 위로', text: { cue: 0 }, pose: 5, view: 'side', focus: ['lat', 'teres_major', 'biceps_short', 'brachialis', 'trap_lower'], check: '다리를 차올리지 않고 가슴이 바를 향합니다.' },
    { title: '맨 위', text: '맨 위에서 어깨뼈를 아래와 안쪽으로 모은 채 잠깐 멈춥니다. 겨드랑이 아래 옆구리가 조이는 느낌을 확인합니다.', pose: 5, view: 'rear', focus: ['lat', 'rhomboids', 'trap_lower', 'delt_post'] },
    { title: '내려오기', text: { cue: 1 }, pose: 4, view: 'quarter', focus: ['lat', 'biceps_long', 'brachialis'], check: '떨어지듯 내려오지 않고 같은 길로 천천히 내려옵니다.' },
    { title: '다시 매달리기', text: '팔이 거의 펴지면 어깨 힘을 다 풀지 말고 숨을 들이마신 뒤 다음 회를 시작합니다.', pose: 3, view: 'front', focus: ['lat', 'trap_lower', 'forearm_flexors'] },
  ],
};

const CU_W = 0.2;
const CU_HANG = hang(180, 0, 14, [CU_W, 0.68, 0.05], [90, 10], 0);
const CU_SET = hang(181, -3, 0, [CU_W, 0.64, 0.05], [90, 10], 0);
const CU_MID = hang(185, -7, 0, [CU_W, 0.43, 0.14], [30, 22], 0, -4);
const CU_TOP = hang(189, -12, 0, [CU_W, 0.18, 0.17], [10, 25], 0, -10);

const chinup: DemoSpec = {
  keys: [CU_HANG, CU_SET, CU_MID, CU_TOP],
  hint: { gear: PULLBAR },
  steps: [
    { title: '언더그립', text: { setup: 0 }, pose: 2, view: 'front', focus: ['forearm_flexors'], check: '손바닥이 얼굴 쪽을 보고, 양손 간격이 어깨너비입니다.' },
    { title: '매달리기', text: '팔을 다 펴고 매달려 숨을 들이마십니다. 배에 힘을 주어 몸이 흔들리지 않게 합니다.', pose: 2, view: 'side', focus: ['rectus_abdominis', 'forearm_flexors', 'lat'] },
    { title: '어깨 내리기', text: '먼저 어깨를 귀에서 멀어지게 끌어내립니다. 팔보다 등이 먼저 일하게 하는 준비입니다.', pose: 3, view: 'back', focus: ['trap_lower', 'lat'], check: '팔꿈치는 아직 펴져 있고 어깨만 내려갑니다.' },
    { title: '당기기', text: '숨을 내쉬며 팔꿈치를 몸 앞에서 아래로 끌어내립니다. 가슴을 바에 가져간다는 생각으로 올라갑니다.', pose: 4, view: 'quarter', focus: ['lat', 'biceps_long', 'biceps_short', 'brachialis'] },
    { title: '턱이 바 위로', text: { cue: 0 }, pose: 5, view: 'side', focus: ['lat', 'teres_major', 'biceps_long', 'biceps_short', 'brachialis'], check: '턱을 내밀어 넘기지 않고 가슴이 바에 가까워집니다.' },
    { title: '맨 위', text: '맨 위에서 팔꿈치를 옆구리에 붙이고 잠깐 멈춥니다. 등 옆쪽과 팔 앞쪽이 함께 조입니다.', pose: 5, view: 'rear', focus: ['lat', 'teres_major', 'trap_lower', 'biceps_long'] },
    { title: '내려오기', text: { cue: 1 }, pose: 4, view: 'side', focus: ['lat', 'biceps_long', 'biceps_short', 'brachialis'], check: '다리 반동 없이 같은 속도로 내려옵니다.' },
    { title: '다시 매달리기', text: '팔이 거의 펴지면 숨을 들이마시고, 어깨를 내린 채 다음 회를 시작합니다.', pose: 3, view: 'front', focus: ['lat', 'trap_lower', 'forearm_flexors'] },
  ],
};

// ───────── 랫 풀다운 ─────────
const sitLeg: Leg3 = { thigh: [88, 7], shin: [-2, 0] };
const lp = (torso: number, curl: number, shrug: number, reach: V3, pole: Ang2, head = 0): Pose3 => ({ torso, curl, shrug, head, armL: rArm(reach, pole), armR: rArm(reach, pole), legL: sitLeg, legR: sitLeg });
const LP_W = 0.4;
const LP_UP = lp(181, 0, 14, [LP_W, 0.64, 0.06], [90, 30]);
const LP_SET = lp(184, -5, 0, [LP_W, 0.6, 0.08], [90, 30]);
const LP_MID = lp(186, -8, 0, [LP_W, 0.36, 0.17], [-10, 62], -3);
const LP_DOWN = lp(188, -11, 0, [LP_W, 0.07, 0.25], [-25, 55], -6);
const LP_GEAR: Gear[] = [
  { k: 'box', z0: -0.62, z1: -0.22, top: 0.42, fit: true, width: 0.36 },
  { k: 'pad', at: 'knees', off: [0, 0.075, -0.13], len: 0.5 },
  { k: 'barbell', at: 'hands', size: 'none' },
  { k: 'cable', from: 'hands', to: [0, 2.25, -0.36], tower: false },
  { k: 'rack', z: -0.36, y: 1.9 },
];

const lat_pulldown: DemoSpec = {
  keys: [LP_UP, LP_SET, LP_MID, LP_DOWN],
  hint: { gear: LP_GEAR },
  steps: [
    { title: '패드·그립', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['forearm_flexors'], check: '패드가 허벅지를 눌러 엉덩이가 뜨지 않고, 양손이 바 가운데에서 같은 거리입니다.' },
    { title: '시작 자세', text: '팔을 위로 다 펴고 숨을 들이마십니다. 옆구리가 길게 늘어나는 것을 느낍니다.', pose: 2, view: 'side', focus: ['lat', 'teres_major'] },
    { title: '어깨 내리기', text: '가슴을 살짝 들고, 팔을 굽히기 전에 어깨를 아래로 끌어내립니다. 상체는 아주 조금만 뒤로 기울입니다.', pose: 3, view: 'back', focus: ['trap_lower', 'lat', 'rhomboids'], check: '어깨가 귀에서 멀어집니다.' },
    { title: '당기기', text: '숨을 내쉬며 팔꿈치를 주머니에 넣듯 아래로 끌어내립니다. 손은 바를 걸고만 있다고 생각합니다.', pose: 4, view: 'back', focus: ['lat', 'teres_major', 'biceps_long', 'brachialis', 'delt_post'] },
    { title: '쇄골까지', text: { cue: 0 }, pose: 5, view: 'side', focus: ['lat', 'teres_major', 'rhomboids', 'trap_lower', 'biceps_short'], check: '바는 목 뒤가 아니라 얼굴 앞으로 내려오고, 상체가 크게 젖혀지지 않습니다.' },
    { title: '팔꿈치 방향', text: { cue: 1 }, pose: 5, view: 'rear', focus: ['lat', 'teres_major', 'trap_lower'], check: '팔꿈치가 뒤로 빠지지 않고 옆구리 아래를 가리킵니다.' },
    { title: '올려 보내기', text: '숨을 들이마시며 무게에 끌려가지 않게 버티면서 바를 올려 보냅니다. 엉덩이는 자리에 붙여 둡니다.', pose: 4, view: 'quarter', focus: ['lat', 'biceps_long', 'brachialis'] },
    { title: '끝까지 펴기', text: '팔이 다 펴질 때까지 올려 옆구리를 다시 늘린 뒤 다음 회를 당깁니다.', pose: 2, view: 'back', focus: ['lat', 'teres_major'] },
  ],
};

// ───────── 바벨 로우 ─────────
const brLeg = (thigh: number, shin: number): Leg3 => ({ thigh: [thigh, 6], shin: [shin, 1], toeOut: 10 });
const br = (torso: number, thigh: number, shin: number, reach: V3, pole: Ang2, head: number, curl = 0): Pose3 => ({ torso, curl, head, armL: rArm(reach, pole), armR: rArm(reach, pole), legL: brLeg(thigh, shin), legR: brLeg(thigh, shin) });
const BR_W = 0.3;
const BR_STAND = br(178, 2, 0, [BR_W, -0.44, 0.08], [-60, 30], 0);
const BR_START = br(135, 32, -12, [BR_W, -0.27, 0.43], [-130, 25], -22);
const BR_MID = br(135, 32, -12, [BR_W, -0.25, 0.3], [-130, 25], -22, -2);
const BR_TOP = br(135, 32, -12, [BR_W, -0.22, 0.16], [-130, 25], -22, -4);

const bb_row: DemoSpec = {
  keys: [BR_STAND, BR_START, BR_MID, BR_TOP],
  hint: { gear: [{ k: 'barbell', at: 'hands' }] },
  steps: [
    { title: '바 잡고 서기', text: '바를 어깨너비보다 조금 넓게 손등이 앞을 보게 잡고, 발은 골반 너비로 섭니다.', pose: 2, view: 'front', focus: ['forearm_flexors', 'trap_upper'], check: '양손이 바 가운데에서 같은 거리에 있습니다.' },
    { title: '숙이기', text: { setup: 0 }, pose: 3, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'glute_max', 'erector'], check: '엉덩이를 뒤로 빼며 숙이고, 바는 무릎 앞에서 어깨 바로 아래에 매달립니다.' },
    { title: '등 펴기', text: { setup: 1 }, pose: 3, view: 'rear', focus: ['erector', 'multifidus', 'lat'], check: '목부터 허리까지 한 줄이고 허리가 둥글게 말리지 않습니다.' },
    { title: '숨 채우기', text: '당기기 전에 숨을 들이마셔 배와 허리를 단단히 버팁니다. 상체 각도는 세트 내내 그대로 둡니다.', pose: 3, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique', 'erector'] },
    { title: '당기기 시작', text: '어깨뼈를 뒤로 모으면서 팔꿈치를 천장 쪽으로 끌어올립니다. 바는 허벅지를 스치듯 몸 가까이 올라옵니다.', pose: 4, view: 'back', focus: ['rhomboids', 'trap_mid', 'lat', 'delt_post'] },
    { title: '배꼽까지', text: { cue: 0 }, pose: 5, view: 'side', focus: ['lat', 'rhomboids', 'trap_mid', 'teres_major', 'biceps_long'], check: '상체가 일어나지 않고 팔꿈치가 등보다 높이 올라옵니다.' },
    { title: '어깨뼈 모으기', text: '맨 위에서 어깨뼈 사이를 꽉 조이고 숨을 내쉽니다. 어깨가 귀 쪽으로 올라가지 않게 합니다.', pose: 5, view: 'rear', focus: ['rhomboids', 'trap_mid', 'trap_lower', 'delt_post'] },
    { title: '내리기', text: { cue: 1 }, pose: 4, view: 'quarter', focus: ['lat', 'rhomboids', 'biceps_long', 'erector'], check: '바를 떨어뜨리지 않고 같은 길로 내립니다.' },
    { title: '팔 펴기', text: '팔을 다 펴 어깨뼈가 앞으로 벌어지게 두되 허리는 곧게 지킵니다. 다시 숨을 채우고 다음 회를 당깁니다.', pose: 3, view: 'back', focus: ['erector', 'lat', 'biceps_femoris'] },
  ],
  checks: [
    { view: 'side', title: '옆에서: 상체 각도와 바의 길', items: ['상체 각도가 당길 때도 내릴 때도 같습니다(일으키며 당기지 않습니다).', '허리가 둥글게 말리지 않습니다.', '바가 몸 가까이에서 배꼽 쪽으로 올라옵니다.'] },
    { view: 'back', title: '뒤에서: 어깨뼈와 좌우', items: ['맨 위에서 어깨뼈가 가운데로 모입니다.', '바가 기울지 않고 수평으로 움직입니다.', '어깨가 귀 쪽으로 으쓱 올라가지 않습니다.'] },
  ],
};

// ───────── 원암 덤벨 로우 (오른팔로 당김, 왼손·왼무릎은 벤치) ─────────
const DR_BENCH_X = 0.17;
const drSupport: Arm3 = { upper: [4, 4], fore: [-4, 0], grip: 180, wrist: 80, fist: 0 };
const drLegL: Leg3 = { thigh: [38, 2], shin: [-90, 0], foot: -75 };
const drLegR: Leg3 = { thigh: [14, 12], shin: [-10, 6], toeOut: 8 };
const dr = (upper: Ang2, fore: Ang2, twist = 0, head = -14): Pose3 => ({ torso: 100, twist, head, armL: drSupport, armR: { upper, fore, grip: 90, fist: 0.92 }, legL: drLegL, legR: drLegR });
const DR_START = dr([4, 2], [4, 2]);
const DR_STRETCH = dr([12, -2], [12, -2], -5);
const DR_MID = dr([-40, 6], [8, 0]);
const DR_TOP = dr([-82, 10], [2, 0]);
const drGear = (top: number, z0: number, z1: number): Gear[] => [{ k: 'plank', a: [z0, top - 0.035], b: [z1, top - 0.035], width: 0.3, thick: 0.07, leg: true, x: DR_BENCH_X }, { k: 'dumbbell', at: 'handR' }];

const db_row: DemoSpec = {
  keys: [DR_START, DR_STRETCH, DR_MID, DR_TOP],
  hint: { gear: drGear(0.44, -0.75, 0.75) },
  steps: [
    { title: '벤치에 짚기', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['forearm_flexors', 'triceps_lat', 'serratus'], check: '짚은 손은 어깨 아래, 올린 무릎은 엉덩이 아래에 있습니다.' },
    { title: '등 평평하게', text: { setup: 1 }, pose: 2, view: 'side', focus: ['erector', 'ext_oblique', 'int_oblique'], check: '머리부터 엉덩이까지 한 줄이고 허리가 꺼지거나 말리지 않습니다.' },
    { title: '늘리기', text: '덤벨을 든 팔을 다 펴고 어깨뼈가 바닥 쪽으로 내려가게 둡니다. 숨을 들이마시며 옆구리가 늘어나는 것을 느낍니다.', pose: 3, view: 'rear', focus: ['lat', 'rhomboids', 'trap_mid'] },
    { title: '당기기 시작', text: '숨을 내쉬며 어깨뼈를 먼저 등 가운데로 당기고, 팔꿈치를 엉덩이 쪽으로 끌어옵니다.', pose: 4, view: 'side', focus: ['lat', 'rhomboids', 'trap_mid', 'delt_post'], check: '덤벨이 위로만이 아니라 뒤쪽 엉덩이를 향해 비스듬히 올라옵니다.' },
    { title: '팔꿈치가 몸통 위로', text: { cue: 0 }, pose: 5, view: 'side', focus: ['lat', 'teres_major', 'rhomboids', 'trap_mid', 'biceps_long'], check: '팔꿈치가 등보다 높이 올라오고, 가슴은 계속 바닥을 봅니다.' },
    { title: '몸통 고정', text: '맨 위에서도 양쪽 어깨 높이를 같게 지킵니다. 몸통을 틀어 덤벨을 더 올리지 않습니다.', pose: 5, view: 'rear', focus: ['ext_oblique', 'int_oblique', 'rhomboids', 'lat'], check: '골반과 어깨가 바닥과 나란합니다.' },
    { title: '내리기', text: { cue: 1 }, pose: 4, view: 'quarter', focus: ['lat', 'rhomboids', 'biceps_long'] },
    { title: '반대쪽', text: '팔을 다 편 자리에서 한 회가 끝납니다. 정한 횟수를 마치면 반대쪽도 같은 횟수로 합니다.', pose: 3, view: 'side', focus: ['lat', 'trap_mid'] },
  ],
};

// ───────── 시티드 케이블 로우 ─────────
const srLeg: Leg3 = { thigh: [98, 6], shin: [60, 0], foot: 150 };
const sr = (torso: number, curl: number, reach: V3, pole: Ang2, head = 0): Pose3 => ({ torso, curl, head, armL: rArm(reach, pole, 90), armR: rArm(reach, pole, 90), legL: srLeg, legR: srLeg, hip: [0, 0.52, 0], pin: 'hip' });
const SR_START = sr(172, 8, [0.09, -0.08, 0.62], [-20, 40]);
const SR_UP = sr(180, -3, [0.09, -0.12, 0.52], [-20, 40]);
const SR_MID = sr(181, -5, [0.1, -0.2, 0.36], [-60, 35]);
const SR_END = sr(182, -8, [0.11, -0.25, 0.22], [-75, 30]);
const SR_PULLEY: V3 = [0, 0.78, 1.25];
const SR_GEAR: Gear[] = [
  { k: 'box', z0: -0.3, z1: 0.22, top: 0.42, fit: true, width: 0.34 },
  { k: 'platform', at: 'feet', angle: 150, len: 0.36, off: [0, -0.06, 0.03] },
  { k: 'cable', from: 'handL', to: SR_PULLEY },
  { k: 'cable', from: 'handR', to: SR_PULLEY, tower: false },
];

const seated_row: DemoSpec = {
  keys: [SR_START, SR_UP, SR_MID, SR_END],
  hint: { gear: SR_GEAR },
  steps: [
    { title: '앉아서 잡기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['forearm_flexors', 'erector'], check: '무릎이 잠기지 않게 살짝 굽혀 있습니다.' },
    { title: '허리 세우기', text: '손잡이를 잡은 채 허리를 곧게 세워 앉습니다. 숨을 들이마시고 배에 힘을 줍니다.', pose: 3, view: 'quarter', focus: ['erector', 'rectus_abdominis', 'multifidus'], check: '귀–어깨–엉덩이가 거의 수직으로 한 줄입니다.' },
    { title: '당기기 시작', text: '숨을 내쉬며 어깨뼈를 뒤로 당기고, 팔꿈치를 옆구리에 스치듯 뒤로 보냅니다.', pose: 4, view: 'rear', focus: ['rhomboids', 'trap_mid', 'lat', 'delt_post'] },
    { title: '배꼽까지', text: { cue: 0 }, pose: 5, view: 'side', focus: ['rhomboids', 'trap_mid', 'lat', 'teres_major', 'biceps_long'], check: '상체가 뒤로 넘어가지 않고 거의 수직입니다.' },
    { title: '어깨뼈 조이기', text: '끝에서 어깨뼈 사이를 모아 잠깐 멈춥니다. 어깨는 귀에서 멀리 내려 둡니다.', pose: 5, view: 'back', focus: ['rhomboids', 'trap_mid', 'trap_lower', 'delt_post'], check: '어깨가 으쓱 올라가지 않습니다.' },
    { title: '보내기', text: '숨을 들이마시며 무게를 버티면서 팔을 천천히 폅니다. 허리는 세운 채로 둡니다.', pose: 4, view: 'quarter', focus: ['lat', 'rhomboids', 'biceps_long'] },
    { title: '등 늘리기', text: { cue: 1 }, pose: 2, view: 'side', focus: ['lat', 'rhomboids', 'trap_mid'], check: '어깨뼈가 앞으로 벌어지되 허리까지 크게 숙이지는 않습니다.' },
  ],
};

// ───────── T바 로우 ─────────
const tbLeg: Leg3 = { thigh: [34, 14], shin: [-12, 4], toeOut: 12 };
const tb = (reach: V3, curl = 0): Pose3 => ({ torso: 135, curl, head: -22, armL: rArm(reach, [-130, 30], 180), armR: rArm(reach, [-130, 30], 180), legL: tbLeg, legR: tbLeg });
const TB_W = 0.13;
const TB_START = tb([TB_W, -0.27, 0.43]);
const TB_MID = tb([TB_W, -0.19, 0.33], -2);
const TB_TOP = tb([TB_W, -0.1, 0.24], -4);
/** 뒤쪽 바닥에 고정된 바(지렛대) + 원판 + 손잡이. y·z 는 그 컷의 손 위치 */
const tbGear = (y: number, z: number): Gear[] => {
  const pz = -0.95;
  const py = 0.04;
  const L = Math.hypot(z - pz, y - py);
  const at = (d: number): [number, number] => [pz + ((z - pz) * (L + d)) / L, py + ((y - py) * (L + d)) / L];
  const end = at(0.34);
  const pl = at(0.2);
  return [{ k: 'plank', a: [pz, py], b: end, width: 0.045, thick: 0.045, x: 0 }, { k: 'plate', at: [0, pl[1], pl[0]] }, { k: 'wheel', at: 'handR' }];
};
const TB_G0 = tbGear(0.34, 0.3);
const TB_G1 = tbGear(0.47, 0.27);
const TB_G2 = tbGear(0.6, 0.22);

const tbar_row: DemoSpec = {
  keys: [TB_START, TB_MID, TB_TOP],
  hint: { gear: TB_G0 },
  steps: [
    { title: '바 위에 서기', text: { setup: 0 }, pose: 2, view: 'quarter', gear: TB_G0, focus: ['forearm_flexors'], check: '바가 두 발 한가운데를 지나고 양손 높이가 같습니다.' },
    { title: '숙이고 등 펴기', text: { setup: 1 }, pose: 2, view: 'side', gear: TB_G0, focus: ['erector', 'biceps_femoris', 'semitendinosus', 'glute_max'], check: '목부터 허리까지 한 줄입니다.' },
    { title: '숨 채우기', text: '당기기 전에 숨을 들이마셔 배와 허리를 단단히 버팁니다. 팔은 다 펴 등이 늘어난 상태에서 시작합니다.', pose: 2, view: 'rear', gear: TB_G0, focus: ['erector', 'rectus_abdominis', 'lat'] },
    { title: '당기기 시작', text: '어깨뼈를 모으면서 팔꿈치를 몸 옆으로 끌어올립니다. 상체 각도는 그대로 둡니다.', pose: 3, view: 'back', gear: TB_G1, focus: ['rhomboids', 'trap_mid', 'lat', 'delt_post'] },
    { title: '가슴 아래까지', text: { cue: 0 }, pose: 4, view: 'side', gear: TB_G2, focus: ['rhomboids', 'trap_mid', 'lat', 'teres_major', 'biceps_long'], check: '상체가 일어나지 않고 팔꿈치가 등 위로 올라옵니다.' },
    { title: '조이기', text: '맨 위에서 등 가운데를 꽉 조이고 숨을 내쉽니다.', pose: 4, view: 'rear', gear: TB_G2, focus: ['rhomboids', 'trap_mid', 'trap_lower', 'delt_post'] },
    { title: '내리기', text: { cue: 1 }, pose: 3, view: 'quarter', gear: TB_G1, focus: ['lat', 'rhomboids', 'biceps_long', 'erector'], check: '허리가 말리지 않게 지키며 내립니다.' },
    { title: '팔 펴기', text: '팔을 다 펴 어깨뼈가 벌어지게 한 뒤 다시 숨을 채우고 다음 회를 당깁니다.', pose: 2, view: 'side', gear: TB_G0, focus: ['lat', 'erector'] },
  ],
};

// ───────── 체스트 서포티드 로우 ─────────
const crLeg: Leg3 = { thigh: [-22, 8], shin: [-52, 4], foot: 20 };
const crArm = (upper: Ang2, fore: Ang2): Arm3 => ({ upper, fore, grip: 90, fist: 0.92 });
const cr = (upper: Ang2, fore: Ang2, curl = 0): Pose3 => ({ torso: 138, curl, head: -12, armL: crArm(upper, fore), armR: crArm(upper, fore), legL: crLeg, legR: crLeg });
const CR_START = cr([0, 10], [0, 4]);
const CR_MID = cr([-50, 16], [-4, 2], -2);
const CR_TOP = cr([-98, 20], [-8, 0], -4);
const CR_GEAR: Gear[] = [
  { k: 'plank', a: [-0.2, 0.55], b: [0.38, 1.05], width: 0.28, thick: 0.07, leg: true },
  { k: 'dumbbell', at: 'handL' },
  { k: 'dumbbell', at: 'handR' },
];

const chest_row: DemoSpec = {
  keys: [CR_START, CR_MID, CR_TOP],
  hint: { gear: CR_GEAR },
  steps: [
    { title: '벤치에 엎드리기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['forearm_flexors'], check: '가슴이 등받이 윗부분에 닿고 발끝으로 바닥을 딛습니다.' },
    { title: '시작 자세', text: '팔을 바닥 쪽으로 다 늘어뜨리고 손바닥이 서로 마주 보게 합니다. 숨을 들이마십니다.', pose: 2, view: 'quarter', focus: ['lat', 'rhomboids', 'trap_mid'] },
    { title: '당기기 시작', text: '숨을 내쉬며 어깨뼈를 먼저 뒤로 모으고 팔꿈치를 굽히기 시작합니다.', pose: 3, view: 'back', focus: ['rhomboids', 'trap_mid', 'delt_post'] },
    { title: '옆구리까지', text: { cue: 0 }, pose: 4, view: 'side', focus: ['rhomboids', 'trap_mid', 'lat', 'teres_major', 'delt_post'], check: '가슴이 벤치에서 떨어지지 않습니다.' },
    { title: '어깨뼈 모으기', text: '맨 위에서 어깨뼈 사이를 조이고 잠깐 멈춥니다. 어깨는 귀 쪽으로 올리지 않습니다.', pose: 4, view: 'rear', focus: ['rhomboids', 'trap_mid', 'trap_lower', 'delt_post', 'infraspinatus'] },
    { title: '내리기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['lat', 'rhomboids', 'biceps_long'] },
    { title: '다 펴기', text: '팔을 다 펴 어깨뼈가 앞으로 벌어지게 두고, 숨을 들이마신 뒤 다음 회를 당깁니다.', pose: 2, view: 'back', focus: ['lat', 'trap_mid'] },
  ],
};

// ───────── 인버티드 로우 (낮은 바에 손이 고정, 뒤꿈치가 바닥) ─────────
const ir = (torso: number, leg: number, reach: V3, pole: Ang2, head = 0, curl = 0): Pose3 => ({
  torso,
  curl,
  head,
  armL: rArm(reach, pole),
  armR: rArm(reach, pole),
  legL: { thigh: [leg, 3], shin: [leg, 0], foot: 150 },
  legR: { thigh: [leg, 3], shin: [leg, 0], foot: 150 },
});
const IR_W = 0.24;
const IR_HANG = ir(-108, 72, [IR_W, -0.02, 0.58], [0, 40]);
const IR_MID = ir(-116, 64, [IR_W, -0.04, 0.36], [0, 45]);
const IR_TOP = ir(-124, 56, [IR_W, -0.06, 0.15], [0, 45], 0, -4);

const inverted_row: DemoSpec = {
  keys: [IR_HANG, IR_MID, IR_TOP],
  hint: { gear: [{ k: 'bar', at: 'hands' }] },
  steps: [
    { title: '바 아래 매달리기', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['forearm_flexors', 'lat'], check: '바가 가슴 위에 오고 팔이 다 펴져 있습니다.' },
    { title: '몸 일직선', text: { setup: 1 }, pose: 2, view: 'side', focus: ['glute_max', 'rectus_abdominis', 'erector'], check: '엉덩이가 아래로 처지지 않습니다.' },
    { title: '당기기 시작', text: '숨을 내쉬며 어깨뼈를 등 가운데로 모으고 팔꿈치를 뒤로 끌어 몸을 올립니다. 몸은 판자처럼 그대로 따라 올라옵니다.', pose: 3, view: 'rear', focus: ['rhomboids', 'trap_mid', 'lat', 'delt_post'] },
    { title: '가슴을 바로', text: { cue: 0 }, pose: 4, view: 'side', focus: ['rhomboids', 'trap_mid', 'lat', 'biceps_long', 'delt_post'], check: '턱만 내밀지 않고 가슴이 바에 가까워집니다.' },
    { title: '맨 위', text: '맨 위에서 어깨뼈 사이를 조이고 잠깐 멈춥니다. 엉덩이에 힘을 주어 몸이 꺾이지 않게 합니다.', pose: 4, view: 'quarter', focus: ['rhomboids', 'trap_mid', 'delt_post', 'glute_max'] },
    { title: '내려가기', text: { cue: 1 }, pose: 3, view: 'side', focus: ['lat', 'rhomboids', 'biceps_long', 'rectus_abdominis'], check: '숨을 들이마시며 몸을 일직선으로 지킨 채 내려갑니다.' },
    { title: '다 펴기', text: '팔이 다 펴지면 어깨뼈가 벌어지게 두고, 몸의 줄을 다시 확인한 뒤 다음 회를 당깁니다.', pose: 2, view: 'rear', focus: ['lat', 'glute_max', 'rectus_abdominis'] },
  ],
};

// ───────── 스트레이트 암 풀다운 (로프) ─────────
const spLeg: Leg3 = { thigh: [16, 6], shin: [-8, 1], toeOut: 8 };
const spArm = (upper: Ang2, fore: Ang2): Arm3 => ({ upper, fore, grip: 90, fist: 0.92 });
const sp = (upper: Ang2, fore: Ang2, curl = 0): Pose3 => ({ torso: 160, curl, head: -10, armL: spArm(upper, fore), armR: spArm(upper, fore), legL: spLeg, legR: spLeg });
const SP_UP = sp([138, -10], [150, -14], 2);
const SP_MID = sp([80, -2], [94, -6]);
const SP_DOWN = sp([10, 6], [24, 2], -3);
const SP_PULLEY: V3 = [0, 2.15, 0.95];
const SP_GEAR: Gear[] = [
  { k: 'cable', from: 'handL', to: SP_PULLEY },
  { k: 'cable', from: 'handR', to: SP_PULLEY, tower: false },
];

const straight_pulldown: DemoSpec = {
  keys: [SP_UP, SP_MID, SP_DOWN],
  hint: { gear: SP_GEAR },
  steps: [
    { title: '잡고 물러서기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['lat', 'rectus_abdominis'], check: '팔이 머리 앞 위로 뻗어 있고 케이블이 팽팽합니다.' },
    { title: '시작 자세', text: '무릎을 살짝 굽히고 배에 힘을 줍니다. 숨을 들이마시며 옆구리 아래쪽이 길게 늘어나는 것을 느낍니다.', pose: 2, view: 'quarter', focus: ['lat', 'teres_major', 'triceps_long'] },
    { title: '반원으로 내리기', text: { cue: 0 }, pose: 3, view: 'side', focus: ['lat', 'teres_major', 'triceps_long', 'delt_post'], check: '팔꿈치 각도가 처음과 같습니다. 굽혔다 펴면 팔 운동이 됩니다.' },
    { title: '허벅지 옆까지', text: '숨을 내쉬며 손이 허벅지 옆에 올 때까지 끌어내리고 옆구리를 조입니다. 상체 각도는 그대로입니다.', pose: 4, view: 'rear', focus: ['lat', 'teres_major', 'triceps_long', 'rectus_abdominis'] },
    { title: '올려 보내기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['lat', 'teres_major'], check: '어깨가 귀 쪽으로 끌려 올라가지 않습니다.' },
    { title: '다시 늘리기', text: '팔이 처음 높이로 돌아오면 숨을 들이마시고, 몸을 흔들지 않고 다음 회를 시작합니다.', pose: 2, view: 'side', focus: ['lat', 'rectus_abdominis'] },
  ],
};

// ───────── 덤벨 슈러그 ─────────
const shLeg: Leg3 = { thigh: [1, 5], shin: [0, 2], toeOut: 8 };
const shArm: Arm3 = { upper: [0, 9], fore: [2, 4], grip: 90, fist: 0.92 };
const sh = (shrug: number): Pose3 => ({ torso: 179, shrug, armL: shArm, armR: shArm, legL: shLeg, legR: shLeg });
const SH_DOWN = sh(0);
const SH_MID = sh(11);
const SH_UP = sh(22);

const shrug: DemoSpec = {
  keys: [SH_DOWN, SH_MID, SH_UP],
  hint: { gear: [{ k: 'dumbbell', at: 'handL' }, { k: 'dumbbell', at: 'handR' }] },
  steps: [
    { title: '덤벨 들고 서기', text: { setup: 0 }, pose: 2, view: 'front', focus: ['forearm_flexors'], check: '양쪽 어깨 높이가 같고 팔꿈치가 펴져 있습니다.' },
    { title: '자세 고정', text: '가슴을 펴고 턱을 살짝 당겨 정면을 봅니다. 숨을 들이마십니다.', pose: 2, view: 'side', focus: ['erector', 'rectus_abdominis', 'forearm_flexors'], check: '귀–어깨–엉덩이–발목이 한 줄입니다.' },
    { title: '올리기', text: '숨을 내쉬며 어깨를 귀 쪽으로 똑바로 들어 올립니다. 팔은 덤벨을 걸고만 있습니다.', pose: 3, view: 'back', focus: ['trap_upper', 'levator_scapulae'], check: '팔꿈치가 굽지 않습니다.' },
    { title: '맨 위에서 멈춤', text: { cue: 0 }, pose: 4, view: 'back', focus: ['trap_upper', 'levator_scapulae', 'trap_mid'], check: '어깨를 앞뒤로 돌리지 않고 위아래로만 움직입니다.' },
    { title: '내리기', text: '숨을 들이마시며 덤벨 무게에 끌려가지 않게 천천히 내립니다. 어깨가 다 내려가 목 옆이 늘어나면 한 회가 끝납니다.', pose: 2, view: 'front', focus: ['trap_upper', 'forearm_flexors'] },
  ],
};

export const BACK3D: Record<string, DemoSpec> = { pullup, chinup, lat_pulldown, bb_row, db_row, seated_row, tbar_row, chest_row, inverted_row, straight_pulldown, shrug };
