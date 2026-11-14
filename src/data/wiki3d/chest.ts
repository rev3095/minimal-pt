// 3D 컷: chest. 작성 규칙은 docs/MODEL3D_AUTHORING.md
// 문장은 앱이 직접 썼다(절차 DB guides.ts 와 백과 data/wiki/chest.ts 의 내용에 맞춤).
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Gear } from '../../lib/body3d/gear';
import type { Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

type V3 = [number, number, number];
type A2 = [number, number];

// ───────── 공통: 벤치에 누운 자세(손목 자리를 가슴 기준으로 줌) ─────────
const lieLeg: Leg3 = { thigh: [74, 22], shin: [-12, 2], toeOut: 15 };
const rArm = (reach: V3, pole: A2, grip = 180, wrist = 8): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole, grip, fist: 0.9, wrist });
const lie = (torso: number, curl: number, arm: Arm3, leg: Leg3 = lieLeg, more: Partial<Pose3> = {}): Pose3 => ({ torso, curl, head: 4, armL: arm, armR: arm, legL: leg, legR: leg, ...more });
const DB2: Gear[] = [
  { k: 'dumbbell', at: 'handL' },
  { k: 'dumbbell', at: 'handR' },
];
const FLAT: Gear = { k: 'box', z0: -1.14, z1: -0.06, top: 0.43, fit: true, width: 0.3 };

// ───────── 덤벨 프레스 ─────────
const DP_TOP = lie(-90, -10, rArm([0.2, 0.06, 0.7], [60, 50]));
const DP_MID = lie(-90, -10, rArm([0.3, 0.0, 0.42], [48, 48]));
const DP_BOT = lie(-90, -10, rArm([0.36, -0.05, 0.17], [40, 45]));

const db_press: DemoSpec = {
  keys: [DP_TOP, DP_MID, DP_BOT],
  hint: { gear: [FLAT, ...DB2] },
  steps: [
    { title: '눕기', text: { setup: 0 }, pose: 4, view: 'side', focus: ['forearm_flexors', 'biceps_short'], check: '머리·등 윗부분·엉덩이가 벤치에 닿고 두 발이 바닥에 있습니다.' },
    { title: '어깨뼈 모으기', text: { setup: 1 }, pose: 4, view: 'quarter', focus: ['trap_mid', 'trap_lower', 'rhomboids'], check: '가슴이 살짝 들리고 어깨가 귀에서 멀어집니다.' },
    { title: '손목 세우기', text: '손목을 뒤로 꺾지 말고 덤벨이 팔꿈치 바로 위에 오게 합니다. 두 발은 바닥을 단단히 누릅니다.', pose: 4, view: 'front', focus: ['forearm_flexors', 'forearm_extensors'], check: '아래팔이 바닥과 수직입니다.' },
    { title: '밀어 올리기', text: '숨을 내쉬며 덤벨을 가슴 위로 밀어 올립니다. 올라갈수록 두 덤벨이 조금씩 가까워집니다.', pose: 3, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'delt_ant', 'triceps_lat', 'triceps_long'] },
    { title: '맨 위', text: '팔꿈치를 펴 덤벨이 어깨 바로 위에 오면 멈춥니다. 어깨뼈는 벤치에 붙인 채로 둡니다.', pose: 2, view: 'side', focus: ['triceps_lat', 'triceps_med', 'pec_sternal'], check: '덤벨끼리 부딪히지 않습니다.' },
    { title: '내리기', text: { cue: 0 }, pose: 3, view: 'top', focus: ['pec_sternal', 'pec_abdominal', 'delt_ant'], check: '위에서 보면 팔꿈치가 어깨 높이보다 아래(옆구리 쪽)에 있습니다.' },
    { title: '최저점', text: '숨을 들이마시며 가슴이 늘어나는 깊이까지 천천히 내려 잠깐 멈춥니다. 덤벨이 흔들리지 않게 끝까지 붙잡습니다.', pose: 4, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'pec_abdominal'], check: '덤벨이 가슴 옆까지 내려오고 어깨는 벤치에서 뜨지 않습니다.' },
  ],
};

// ───────── 인클라인(30도) 공통 ─────────
const incLeg: Leg3 = { thigh: [80, 20], shin: [-8, 2], toeOut: 15 };
const inc = (arm: Arm3, more: Partial<Pose3> = {}): Pose3 => lie(-120, -8, arm, incLeg, more);
const INC_BENCH: Gear[] = [
  { k: 'plank', a: [-0.375, 0.381], b: [-1.135, 0.819], thick: 0.06, leg: true },
  { k: 'box', z0: -0.37, z1: 0.0, top: 0.4, fit: true, width: 0.3 },
];

// ───────── 인클라인 바벨 벤치프레스 ─────────
const IB_RACK = inc(rArm([0.36, 0.52, 0.46], [20, 50]));
const IB_TOP = inc(rArm([0.36, 0.4, 0.58], [30, 50]));
const IB_MID = inc(rArm([0.36, 0.2, 0.38], [32, 50]));
const IB_BOT = inc(rArm([0.36, 0.06, 0.14], [35, 50]));
const ibGear = (rack: Gear): Gear[] => [...INC_BENCH, { k: 'barbell', at: 'hands' }, rack];
const IB_RACK_FIXED: Gear = { k: 'rack', z: -1.03, y: 1.34 };

const incline_bench: DemoSpec = {
  keys: [IB_RACK, IB_TOP, IB_MID, IB_BOT],
  hint: { gear: ibGear(IB_RACK_FIXED) },
  steps: [
    { title: '눕는 위치', text: { setup: 0 }, pose: 2, view: 'side', check: '머리·등·엉덩이가 벤치에 닿고 두 발이 바닥을 누릅니다.' },
    { title: '어깨뼈 모으기', text: { setup: 1 }, pose: 2, view: 'quarter', focus: ['trap_mid', 'trap_lower', 'rhomboids'], check: '세트 내내 어깨뼈가 풀리지 않습니다.' },
    { title: '그립', text: '바를 어깨너비보다 조금 넓게 잡습니다. 손목은 꺾지 않고 팔꿈치 바로 위에 둡니다.', pose: 2, view: 'front', focus: ['forearm_flexors'], check: '양손이 바 중앙에서 같은 거리입니다.' },
    { title: '바 빼기', text: '숨을 들이마시고 팔을 펴 바를 걸이에서 빼, 어깨 바로 위로 가져옵니다.', pose: 3, view: 'side', focus: ['triceps_lat', 'triceps_long', 'delt_ant'], check: '팔을 편 채 바가 어깨 위에 멈춥니다.' },
    { title: '내리기', text: { cue: 0 }, pose: 4, view: 'quarter', focus: ['pec_clav', 'pec_sternal', 'delt_ant'], check: '팔꿈치가 옆으로 활짝 벌어지지 않습니다.' },
    { title: '최저점', text: '바가 쇄골 바로 아래 가슴 윗부분에 가볍게 닿습니다. 아래팔은 바닥과 수직이고 엉덩이는 벤치에 붙어 있습니다.', pose: 5, view: 'side', focus: ['pec_clav', 'pec_sternal', 'delt_ant'], check: '바가 목 쪽으로 가지 않습니다.' },
    { title: '밀어 올리기', text: '숨을 내쉬며 바를 어깨 위로 곧게 밀어 올립니다. 가슴 윗부분과 어깨 앞쪽에 힘이 들어갑니다.', pose: 4, view: 'front', focus: ['pec_clav', 'delt_ant', 'triceps_lat', 'triceps_long'], check: '바가 기울지 않고 수평으로 올라갑니다.' },
    { title: '잠금·걸기', text: '팔꿈치를 펴 어깨 위에서 멈춥니다. 마지막 회가 끝나면 팔을 편 채 바를 뒤로 옮겨 걸이에 내려놓습니다.', pose: 3, view: 'quarter', focus: ['triceps_lat', 'triceps_med', 'triceps_long'] },
  ],
};

// ───────── 인클라인 덤벨 프레스 ─────────
const ID_TOP = inc(rArm([0.2, 0.42, 0.56], [30, 50]));
const ID_MID = inc(rArm([0.3, 0.22, 0.38], [32, 48]));
const ID_BOT = inc(rArm([0.36, 0.08, 0.18], [32, 45]));

const incline_db: DemoSpec = {
  keys: [ID_TOP, ID_MID, ID_BOT],
  hint: { gear: [...INC_BENCH, ...DB2] },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 4, view: 'side', focus: ['forearm_flexors'], check: '덤벨이 가슴 윗부분 옆에 있고 아래팔이 바닥과 수직입니다.' },
    { title: '어깨뼈 붙이기', text: { setup: 1 }, pose: 4, view: 'quarter', focus: ['trap_mid', 'trap_lower', 'rhomboids'], check: '엉덩이와 등 윗부분이 벤치에서 뜨지 않습니다.' },
    { title: '밀어 올리기', text: { cue: 0 }, pose: 3, view: 'quarter', focus: ['pec_clav', 'delt_ant', 'triceps_lat', 'triceps_long'] },
    { title: '맨 위', text: '팔을 거의 다 펴고 덤벨을 어깨 위에서 살짝 모으며 숨을 내쉽니다. 덤벨끼리 부딪히지 않게 합니다.', pose: 2, view: 'front', focus: ['pec_clav', 'triceps_lat', 'triceps_med'], check: '두 덤벨의 높이가 같습니다.' },
    { title: '내리기', text: '숨을 들이마시며 덤벨을 천천히 내립니다. 팔꿈치는 몸통에서 비스듬히 벌리고 아래팔은 바닥과 수직으로 둡니다.', pose: 3, view: 'side', focus: ['pec_clav', 'pec_sternal', 'delt_ant'] },
    { title: '최저점', text: '가슴 윗부분이 양옆으로 늘어나는 깊이에서 잠깐 멈춥니다. 어깨뼈는 벤치에 붙인 채로 둡니다.', pose: 4, view: 'front', focus: ['pec_clav', 'pec_sternal'], check: '어깨 앞쪽이 아프면 조금 덜 내립니다.' },
  ],
};

// ───────── 디클라인 벤치프레스 ─────────
const decLeg: Leg3 = { thigh: [100, 8], shin: [-5, 0] };
const dec = (arm: Arm3): Pose3 => lie(-75, -6, arm, decLeg, { hip: [0, 0.82, 0], pin: 'hip' });
const DC_RACK = dec(rArm([0.36, 0.14, 0.62], [60, 50]));
const DC_TOP = dec(rArm([0.36, -0.05, 0.66], [60, 50]));
const DC_MID = dec(rArm([0.36, -0.1, 0.4], [55, 50]));
const DC_BOT = dec(rArm([0.36, -0.14, 0.14], [50, 50]));
const DEC_GEAR: Gear[] = [
  { k: 'plank', a: [0.18, 0.737], b: [-0.77, 0.49], thick: 0.06, leg: true },
  { k: 'barbell', at: 'hands' },
  { k: 'rack', z: -0.73, y: 1.25 },
  { k: 'pad', at: [0, 0.81, 0.4], len: 0.5 },
  { k: 'pad', at: [0, 0.55, 0.49], len: 0.5 },
  { k: 'bar', at: [0, 0.81, 0.4], len: 0.62 },
];

const decline_bench: DemoSpec = {
  keys: [DC_RACK, DC_TOP, DC_MID, DC_BOT],
  hint: { gear: DEC_GEAR },
  steps: [
    { title: '다리 걸고 눕기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['rectus_femoris', 'tibialis_ant'], check: '무릎이 위쪽 패드에 걸리고 발목이 아래 패드에 고정됩니다.' },
    { title: '어깨뼈·그립', text: { setup: 1 }, pose: 2, view: 'quarter', focus: ['trap_mid', 'trap_lower', 'rhomboids', 'forearm_flexors'] },
    { title: '바 빼기', text: '숨을 들이마시고 팔을 펴 바를 걸이에서 빼, 어깨 바로 위로 가져옵니다.', pose: 3, view: 'side', focus: ['triceps_lat', 'triceps_long', 'delt_ant'], check: '팔이 바닥과 수직입니다.' },
    { title: '내리기', text: { cue: 0 }, pose: 4, view: 'quarter', focus: ['pec_sternal', 'pec_abdominal', 'delt_ant'] },
    { title: '최저점', text: '바가 가슴 아래쪽(명치 부근)에 가볍게 닿습니다. 튕기지 않고, 아래팔은 바닥과 수직입니다.', pose: 5, view: 'side', focus: ['pec_abdominal', 'pec_sternal'], check: '바가 목 쪽으로 가지 않습니다.' },
    { title: '밀어 올리기', text: '숨을 내쉬며 같은 길로 밀어 올립니다. 가슴 아래쪽과 팔 뒤쪽에 힘이 들어갑니다.', pose: 4, view: 'front', focus: ['pec_abdominal', 'pec_sternal', 'triceps_lat', 'triceps_long'], check: '바가 기울지 않고 수평으로 올라갑니다.' },
    { title: '마무리', text: '팔꿈치를 펴 멈춥니다. 세트가 끝나면 바를 걸이에 놓고, 머리가 낮은 자세로 오래 머물지 않게 천천히 일어납니다.', pose: 2, view: 'quarter', focus: ['triceps_lat', 'triceps_med'] },
  ],
};

// ───────── 덤벨 플라이 ─────────
const flyArm = (upper: A2, fore: A2): Arm3 => ({ upper, fore, grip: 90, fist: 0.9 });
const dfl = (upper: A2, fore: A2): Pose3 => lie(-90, -8, flyArm(upper, fore));
const DF_TOP = dfl([180, 14], [180, -10]);
const DF_MID = dfl([180, 58], [180, 34]);
const DF_OPEN = dfl([180, 100], [180, 76]);

const db_fly: DemoSpec = {
  keys: [DF_TOP, DF_MID, DF_OPEN],
  hint: { gear: [FLAT, ...DB2] },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 2, view: 'side', focus: ['pec_sternal', 'delt_ant'], check: '덤벨이 어깨 바로 위에 있습니다.' },
    { title: '팔꿈치 고정', text: { setup: 1 }, pose: 2, view: 'front', focus: ['biceps_short', 'biceps_long', 'brachialis'], check: '이 팔꿈치 각도가 끝까지 변하지 않습니다.' },
    { title: '벌리기', text: { cue: 0 }, pose: 3, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'delt_ant'] },
    { title: '최저점', text: '숨을 들이마시며 덤벨이 어깨 높이쯤 오고 가슴 바깥이 늘어나면 멈춥니다. 어깨보다 훨씬 깊이 내리지 않습니다.', pose: 4, view: 'front', focus: ['pec_sternal', 'pec_clav', 'pec_abdominal'], check: '어깨 앞이 찌르듯 아프면 너무 깊은 것입니다.' },
    { title: '위에서 본 모습', text: '팔은 어깨와 나란히 옆으로 벌어집니다. 어깨뼈는 모아 벤치에 붙인 채로 둡니다.', pose: 4, view: 'top', focus: ['pec_sternal', 'pec_clav', 'biceps_short'] },
    { title: '모으기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'delt_ant'] },
    { title: '맨 위', text: '덤벨이 가슴 위에서 가까워지면 가슴을 조이며 숨을 내쉽니다. 덤벨끼리 부딪히지 않게 합니다.', pose: 2, view: 'quarter', focus: ['pec_sternal', 'pec_clav'] },
  ],
};

// ───────── 푸시업 ─────────
const puArm = (upper: A2, fore: A2): Arm3 => ({ upper, fore, grip: 180, wrist: 80, fist: 0 });
const pu = (torso: number, leg: number, upper: A2, fore: A2, head = 8): Pose3 => {
  const l: Leg3 = { thigh: [leg, 3], shin: [leg, 0], foot: 10 };
  return { torso, head, armL: puArm(upper, fore), armR: puArm(upper, fore), legL: l, legR: l };
};
const PU_TOP = pu(109.5, -70.5, [-8, 18], [-8, 18]);
const PU_MID = pu(104, -76, [-52, 36], [3, 4]);
const PU_BOT = pu(98, -82, [-100, 42], [5, 0]);
const kneeLeg: Leg3 = { thigh: [-62, 3], shin: [-125, 0] };
const PU_KNEE: Pose3 = { ...pu(117, -62, [-8, 18], [-8, 18]), legL: kneeLeg, legR: kneeLeg };
const MAT: Gear = { k: 'mat', z0: -0.15, z1: 1.7 };

const pushup: DemoSpec = {
  keys: [PU_TOP, PU_MID, PU_BOT, PU_KNEE],
  hint: { gear: [MAT] },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 2, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'glute_max', 'serratus'], check: '귀–어깨–엉덩이–발뒤꿈치가 한 줄입니다.' },
    { title: '손 짚기', text: '손가락을 펴 앞을 향하게 짚고, 어깨가 손 위에 오게 합니다. 배와 엉덩이에 힘을 줍니다.', pose: 2, view: 'front', focus: ['serratus', 'rectus_abdominis', 'glute_max'], check: '양손이 어깨보다 조금 바깥에 있습니다.' },
    { title: '내려가기', text: { cue: 0 }, pose: 3, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'delt_ant', 'triceps_lat'] },
    { title: '최저점', text: '숨을 들이마시며 가슴이 바닥 가까이 오면 잠깐 멈춥니다. 고개만 숙이지 말고 몸 전체가 한 덩어리로 내려옵니다.', pose: 4, view: 'side', focus: ['pec_sternal', 'pec_clav', 'pec_abdominal', 'delt_ant'], check: '허리가 처지지 않고 엉덩이가 들리지 않습니다.' },
    { title: '팔꿈치 방향', text: '위에서 보면 팔꿈치가 옆으로 활짝 벌어지지 않고 몸통에서 비스듬히 뒤를 향합니다.', pose: 4, view: 'top', focus: ['pec_sternal', 'triceps_lat', 'triceps_long', 'delt_ant'], check: '아래팔은 바닥과 수직입니다.' },
    { title: '밀어 올리기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'triceps_lat', 'triceps_long', 'delt_ant'] },
    { title: '마무리', text: '숨을 내쉬며 팔꿈치를 펴 처음 자세로 돌아옵니다. 맨 위에서 바닥을 끝까지 밀어 등 윗부분이 꺼지지 않게 합니다.', pose: 2, view: 'side', focus: ['triceps_lat', 'triceps_med', 'serratus'] },
    { title: '쉽게 하기', text: { setup: 1 }, pose: 5, view: 'side', focus: ['pec_sternal', 'triceps_lat', 'rectus_abdominis'], check: '무릎을 대도 어깨–엉덩이–무릎은 한 줄로 둡니다.' },
  ],
};

// ───────── 벽 푸시업 ─────────
const wpArm = (upper: A2, fore: A2, wrist: number): Arm3 => ({ upper, fore, grip: 180, wrist, fist: 0 });
const wp = (torso: number, upper: A2, fore: A2, wrist = 80): Pose3 => {
  const l: Leg3 = { thigh: [torso - 180, 4], shin: [torso - 180, 0], foot: 90 };
  return { torso, head: 0, armL: wpArm(upper, fore, wrist), armR: wpArm(upper, fore, wrist), legL: l, legR: l };
};
const WP_TOP = wp(170, [88, 6], [88, 6]);
const WP_MID = wp(163, [59, 34], [127, -24], 45);
const WP_BOT = wp(156, [44, 39], [158, -29], 20);
const WP_FAR = wp(160, [88, 6], [88, 6]);
const WALL: Gear = { k: 'wall', z: 0.8 };

const wall_pushup: DemoSpec = {
  keys: [WP_TOP, WP_MID, WP_BOT, WP_FAR],
  hint: { gear: [WALL] },
  steps: [
    { title: '서는 위치', text: { setup: 0 }, pose: 2, view: 'side', focus: ['serratus', 'delt_ant'], check: '팔을 폈을 때 손바닥 전체가 벽에 닿습니다.' },
    { title: '몸 곧게', text: '발뒤꿈치부터 머리까지 한 줄로 만들고 배에 가볍게 힘을 줍니다. 엉덩이가 뒤로 빠지지 않게 합니다.', pose: 2, view: 'rear', focus: ['rectus_abdominis', 'ext_oblique', 'glute_max'] },
    { title: '벽 쪽으로', text: { cue: 0 }, pose: 3, view: 'side', focus: ['pec_sternal', 'pec_clav', 'delt_ant', 'triceps_lat'] },
    { title: '가까운 지점', text: '숨을 들이마시며 가슴이 벽 가까이 올 때까지 갑니다. 목만 앞으로 내밀지 말고 몸 전체가 함께 갑니다.', pose: 4, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'delt_ant'], check: '머리–등–엉덩이–발뒤꿈치가 여전히 한 줄입니다.' },
    { title: '밀어 돌아오기', text: '숨을 내쉬며 손바닥으로 벽을 밀어 팔을 폅니다. 처음 자세로 돌아오면 한 회가 끝납니다.', pose: 2, view: 'rear', focus: ['pec_sternal', 'triceps_lat', 'triceps_long', 'delt_ant'] },
    { title: '더 어렵게', text: { cue: 1 }, pose: 5, view: 'side', focus: ['pec_sternal', 'delt_ant', 'rectus_abdominis'], check: '멀리 설수록 몸이 더 기울어 팔에 실리는 체중이 늘어납니다.', gear: [{ k: 'wall', z: 1.02 }] },
  ],
};

// ───────── 케이블 플라이 ─────────
const cfArm = (reach: V3): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole: [-60, 20], grip: 60, fist: 0.9 });
const cf = (reach: V3): Pose3 => ({
  torso: 171,
  head: -4,
  armL: cfArm(reach),
  armR: cfArm(reach),
  legR: { thigh: [24, 4], shin: [-10, 0], foot: 90 },
  legL: { thigh: [-14, 4], shin: [-34, 0], foot: 62 },
});
const CF_OPEN = cf([0.65, 0.09, -0.05]);
const CF_MID = cf([0.57, 0.03, 0.33]);
const CF_CLOSE = cf([0.07, -0.06, 0.52]);
const CF_GEAR: Gear[] = [
  { k: 'cable', from: 'handL', to: [1.1, 1.4, -0.05] },
  { k: 'cable', from: 'handR', to: [-1.1, 1.4, -0.05] },
];

const fly: DemoSpec = {
  keys: [CF_OPEN, CF_MID, CF_CLOSE],
  hint: { gear: CF_GEAR },
  steps: [
    { title: '서는 위치', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique'], check: '두 도르래 한가운데에서 한 걸음 앞에 섭니다.' },
    { title: '팔꿈치 고정', text: { setup: 1 }, pose: 2, view: 'front', focus: ['biceps_short', 'brachialis', 'delt_ant'], check: '이 팔꿈치 각도가 끝까지 변하지 않습니다.' },
    { title: '모으기', text: { cue: 0 }, pose: 3, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'delt_ant'] },
    { title: '모은 지점', text: '두 손이 가슴 앞에서 만나면 가슴 안쪽을 조이며 숨을 내쉽니다. 어깨가 앞으로 쏠리지 않게 가슴을 편 채로 둡니다.', pose: 4, view: 'front', focus: ['pec_sternal', 'pec_clav', 'pec_abdominal'], check: '몸통이 흔들리지 않습니다.' },
    { title: '벌리기', text: '숨을 들이마시며 같은 원을 따라 천천히 벌립니다. 케이블에 끌려가지 않게 속도를 조절합니다.', pose: 3, view: 'side', focus: ['pec_sternal', 'pec_clav', 'delt_ant'] },
    { title: '늘어난 지점', text: '가슴 바깥이 늘어나는 느낌이 들면 멈춥니다. 손이 어깨보다 훨씬 뒤로 가지 않게 합니다.', pose: 2, view: 'top', focus: ['pec_sternal', 'pec_clav', 'biceps_short'] },
  ],
};

// ───────── 머신 공통: 앉은 자세 ─────────
const sitLeg: Leg3 = { thigh: [86, 9], shin: [0, 0], toeOut: 8 };
const sit = (arm: Arm3): Pose3 => ({ torso: 183, head: 0, armL: arm, armR: arm, legL: sitLeg, legR: sitLeg });
const SEAT: Gear[] = [
  { k: 'box', z0: -0.48, z1: -0.08, top: 0.45, fit: true, width: 0.36 },
  { k: 'plank', a: [-0.57, 0.42], b: [-0.585, 1.3], thick: 0.06, width: 0.34 },
];

// ───────── 체스트 프레스 머신 ─────────
const cpArm = (reach: V3): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole: [-30, 55], grip: 180, fist: 0.9, wrist: 5 });
const CP_START = sit(cpArm([0.36, -0.05, 0.12]));
const CP_MID = sit(cpArm([0.33, -0.02, 0.38]));
const CP_END = sit(cpArm([0.3, 0.05, 0.56]));
// 손잡이(가로 패드)와, 머리 위 축에서 손잡이로 내려오는 팔(컷마다 손 위치에 맞춤)
const CP_PIVOT: A2 = [-0.29, 1.85];
const cpGear = (g: V3 = [0.38, 0.85, -0.29]): Gear[] => [
  ...SEAT,
  { k: 'bar', at: [0, CP_PIVOT[1], CP_PIVOT[0]], len: 1.16 },
  { k: 'pad', at: 'handL', len: 0.15 },
  { k: 'pad', at: 'handR', len: 0.15 },
  { k: 'plank', a: CP_PIVOT, b: [g[2], g[1]], width: 0.04, thick: 0.04, x: g[0] + 0.1 },
  { k: 'plank', a: CP_PIVOT, b: [g[2], g[1]], width: 0.04, thick: 0.04, x: -g[0] - 0.1 },
];

const chest_press: DemoSpec = {
  keys: [CP_START, CP_MID, CP_END],
  hint: { gear: cpGear() },
  steps: [
    { title: '의자 높이', text: { setup: 0 }, pose: 2, view: 'side', check: '손잡이가 가슴 중간 높이에 옵니다. 어깨 높이면 의자를 올립니다.' },
    { title: '등 붙이기', text: { setup: 1 }, pose: 2, view: 'quarter', focus: ['trap_mid', 'rhomboids', 'trap_lower'], check: '머리·등·엉덩이가 등받이에 닿아 있습니다.' },
    { title: '손잡이 잡기', text: '손잡이를 감싸 쥐고 손목을 곧게 폅니다. 두 발은 바닥에 평평하게 둡니다.', pose: 2, view: 'front', focus: ['forearm_flexors'], check: '팔꿈치가 손잡이 바로 뒤에 있습니다.' },
    { title: '밀기', text: { cue: 0 }, pose: 3, view: 'side', focus: ['pec_sternal', 'pec_clav', 'delt_ant', 'triceps_lat'] },
    { title: '끝 지점', text: '팔이 거의 펴지면 멈추고 숨을 내쉽니다. 어깨가 앞으로 말리지 않게 등은 등받이에 붙여 둡니다.', pose: 4, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'triceps_lat', 'triceps_long'], check: '팔꿈치가 살짝 굽어 있습니다.' },
    { title: '돌아오기', text: '숨을 들이마시며 천천히 돌아옵니다. 가슴이 늘어나는 느낌이 들면 멈추고 다시 밉니다.', pose: 2, view: 'top', focus: ['pec_sternal', 'pec_clav', 'delt_ant'] },
  ],
};

// ───────── 펙 덱 플라이 ─────────
const pdArm = (reach: V3): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole: [-60, 20], grip: 90, fist: 0.9 });
const PD_OPEN = sit(pdArm([0.65, 0.01, -0.05]));
const PD_MID = sit(pdArm([0.57, 0.01, 0.33]));
const PD_CLOSE = sit(pdArm([0.07, 0.01, 0.53]));
// 세로 손잡이와 머리 위 회전 팔(컷마다 손 위치에 맞춤)
const PD_TOP = 1.72;
const pdGear = (g: V3 = [0.7, 0.95, -0.4]): Gear[] => [
  ...SEAT,
  { k: 'box', z0: -0.78, z1: -0.63, top: PD_TOP + 0.03, width: 0.3, solid: true },
  { k: 'plank', a: [-0.7, PD_TOP], b: [-0.36, PD_TOP], width: 0.72, thick: 0.05 },
  { k: 'plank', a: [g[2], g[1] - 0.12], b: [g[2], PD_TOP], width: 0.035, thick: 0.035, x: g[0] },
  { k: 'plank', a: [g[2], g[1] - 0.12], b: [g[2], PD_TOP], width: 0.035, thick: 0.035, x: -g[0] },
  { k: 'cable', from: [g[0], PD_TOP, g[2]], to: [0.3, PD_TOP, -0.45], tower: false },
  { k: 'cable', from: [-g[0], PD_TOP, g[2]], to: [-0.3, PD_TOP, -0.45], tower: false },
];

const pec_deck: DemoSpec = {
  keys: [PD_OPEN, PD_MID, PD_CLOSE],
  hint: { gear: pdGear() },
  steps: [
    { title: '앉기', text: { setup: 0 }, pose: 2, view: 'side', check: '손잡이가 가슴 높이에 오고 등이 등받이에 닿아 있습니다.' },
    { title: '손잡이 잡기', text: '양쪽 손잡이를 잡고 가슴을 폅니다. 어깨는 내리고 뒤로 당겨 둡니다.', pose: 2, view: 'front', focus: ['trap_mid', 'rhomboids', 'pec_sternal'], check: '양팔 높이가 같습니다.' },
    { title: '모으기', text: '숨을 내쉬며 팔로 큰 원을 그리듯 손잡이를 앞으로 모읍니다. 반동을 쓰지 않습니다.', pose: 3, view: 'quarter', focus: ['pec_sternal', 'pec_clav', 'delt_ant'] },
    { title: '모은 지점', text: { cue: 0 }, pose: 4, view: 'front', focus: ['pec_sternal', 'pec_clav', 'pec_abdominal'], check: '어깨가 앞으로 말리지 않습니다.' },
    { title: '벌리기', text: { cue: 1 }, pose: 3, view: 'top', focus: ['pec_sternal', 'pec_clav', 'delt_ant'] },
    { title: '늘어난 지점', text: '숨을 들이마시며 손이 어깨 옆까지 오고 가슴이 늘어나면 멈춥니다. 등은 등받이에 붙여 둡니다.', pose: 2, view: 'quarter', focus: ['pec_sternal', 'pec_clav'] },
  ],
};

export const CHEST3D: Record<string, DemoSpec> = { incline_bench, incline_db, db_press, decline_bench, chest_press, pushup, wall_pushup, fly, db_fly, pec_deck };
