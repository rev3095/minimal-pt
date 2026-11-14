// 3D 컷: core. 작성 규칙은 docs/MODEL3D_AUTHORING.md
// 문장은 앱이 직접 썼다(절차 DB·백과 항목과 NSCA 운동 기술의 일반 원칙: 중립 척추, 통제된 속도).
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Gear } from '../../lib/body3d/gear';
import type { Ang2, Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

const leg = (thigh: Ang2, shin: Ang2, foot?: number, toeOut?: number): Leg3 => ({ thigh, shin, foot, toeOut });

// ───────── 플랭크 ─────────
const plArm: Arm3 = { upper: [0, 2], fore: [90, -6], grip: 90, fist: 0.7 };
const PL_KNEE: Pose3 = { torso: 106, head: -8, armL: plArm, armR: plArm, legL: leg([-52, 3], [-90, 0], -80), legR: leg([-52, 3], [-90, 0], -80) };
const PL_HOLD: Pose3 = { torso: 98, head: -8, armL: plArm, armR: plArm, legL: leg([-82, 3], [-82, 0]), legR: leg([-82, 3], [-82, 0]) };
const PL_MAT: Gear[] = [{ k: 'mat', z0: -0.25, z1: 1.75 }];

const plank: DemoSpec = {
  keys: [PL_KNEE, PL_HOLD],
  hint: { gear: PL_MAT },
  steps: [
    { title: '아래팔 놓기', text: '무릎을 대고 엎드려 아래팔을 바닥에 나란히 놓습니다. 손은 가볍게 주먹을 쥐고 시선은 손 사이 바닥에 둡니다.', pose: 2, view: 'side', focus: ['delt_ant', 'serratus'] },
    { title: '발끝으로 버티기', text: { setup: 0 }, pose: 3, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique', 'delt_ant', 'serratus'], check: '팔꿈치가 어깨 바로 아래에 있습니다.' },
    { title: '일직선', text: { cue: 0 }, pose: 3, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique', 'glute_max'], check: '귀–어깨–엉덩이–발목이 한 줄입니다. 허리가 처지거나 엉덩이가 솟지 않습니다.' },
    { title: '고르게 숨쉬기', text: { cue: 1 }, pose: 3, view: 'rear', focus: ['rectus_abdominis', 'int_oblique', 'serratus', 'glute_max'], check: '어깨가 귀 쪽으로 올라가지 않게 바닥을 팔꿈치로 밀어냅니다.' },
    { title: '마무리', text: '허리가 처지기 시작하면 무릎을 내려놓고 쉽니다. 자세가 무너진 채 시간을 채우지 않습니다.', pose: 2, view: 'quarter' },
  ],
  checks: [{ view: 'side', title: '옆에서: 몸의 줄', items: ['머리부터 발뒤꿈치까지 일직선입니다.', '허리가 아래로 꺼지지 않습니다.', '엉덩이가 어깨보다 높이 솟지 않습니다.'] }],
};

// ───────── 사이드 플랭크(오른쪽 팔꿈치로 버팀) ─────────
// 엎드린 자세를 몸통 축으로 90도 굴리고(roll) 머리가 화면 왼쪽에 오게 돌린다(yaw). 각도는 굴리기 전 기준이다.
const spTopArm = (sag: number): Arm3 => ({ upper: [sag, 14], fore: [sag + 8, -12], grip: 90, fist: 0.2 });
const SP_LIE: Pose3 = {
  torso: 90, side: 40, roll: 90, yaw: -90, head: 0,
  armR: { upper: [0, 90], fore: [0, 0], grip: 180, fist: 0.1 },
  armL: spTopArm(-90),
  legL: leg([-90, -8], [-90, -4]), legR: leg([-90, 0], [-90, 0]),
};
const SP_HOLD: Pose3 = {
  torso: 105, roll: 90, yaw: -90, head: 0,
  armR: { upper: [-75, 76], fore: [15, 0], grip: 180, fist: 0.1 },
  armL: spTopArm(-75),
  legL: leg([-75, -8], [-75, -4]), legR: leg([-75, 0], [-75, 0]),
};
const SP_KNEE: Pose3 = { ...SP_HOLD, torso: 112, armR: { upper: [-68, 76], fore: [22, 0], grip: 180, fist: 0.1 }, armL: spTopArm(-68), legL: leg([-68, -6], [-150, -4]), legR: leg([-68, 0], [-150, 0]) };

const side_plank: DemoSpec = {
  keys: [SP_LIE, SP_HOLD, SP_KNEE],
  hint: { gear: [] },
  steps: [
    { title: '옆으로 눕기', text: { setup: 0 }, pose: 2, view: 'front', focus: ['delt_lat', 'ext_oblique'], check: '팔꿈치가 어깨 바로 아래에 있고 아래팔은 몸 앞쪽을 향합니다.' },
    { title: '엉덩이 들기', text: { cue: 0 }, pose: 3, view: 'front', focus: ['ext_oblique', 'int_oblique', 'ql', 'glute_med'], check: '머리–골반–발이 한 줄입니다. 엉덩이가 바닥 쪽으로 처지지 않습니다.' },
    { title: '몸은 정면', text: '가슴과 골반이 정면을 보게 하고 몸이 앞뒤로 돌아가지 않게 버팁니다. 숨은 참지 말고 고르게 쉽니다.', pose: 3, view: 'top', focus: ['ext_oblique', 'int_oblique', 'glute_med', 'delt_lat'], check: '위에서 보면 어깨·골반·발이 한 줄로 겹칩니다.' },
    { title: '쉬운 방법', text: '어렵다면 무릎을 굽혀 바닥에 대고 무릎부터 머리까지를 한 줄로 만듭니다.', pose: 4, view: 'front', focus: ['ext_oblique', 'int_oblique', 'ql'] },
    { title: '반대쪽도', text: { cue: 1 }, pose: 2, view: 'quarter', check: '엉덩이를 천천히 내려놓고 방향을 바꿉니다.' },
  ],
};

// ───────── 크런치 ─────────
const crLeg = leg([135, 5], [38, 0]);
const crArm = (lift: number): Arm3 => ({ upper: [-90 - lift, 68], fore: [-100 - lift, -52], grip: 90, fist: 0.15 });
const cr = (lift: number, head = 0): Pose3 => ({ torso: -90 - lift / 2, curl: lift, head, armL: crArm(lift), armR: crArm(lift), legL: crLeg, legR: crLeg });
const CR_LIE = cr(0);
const CR_MID = cr(18, 4);
const CR_TOP = cr(36, 6);
const LIE_MAT: Gear[] = [{ k: 'mat', z0: -1.6, z1: 0.3 }];

const crunch: DemoSpec = {
  keys: [CR_LIE, CR_MID, CR_TOP],
  hint: { gear: LIE_MAT },
  steps: [
    { title: '눕기', text: { setup: 0 }, pose: 2, view: 'quarter', check: '손끝은 귀 옆에 가볍게 대기만 하고 깍지를 끼지 않습니다.' },
    { title: '숨 들이마시기', text: '허리를 바닥에 가볍게 붙이고 숨을 들이마십니다. 턱과 가슴 사이는 주먹 하나만큼 띄웁니다.', pose: 2, view: 'side', focus: ['rectus_abdominis'] },
    { title: '말아 올리기', text: '숨을 내쉬며 머리와 어깨를 차례로 바닥에서 뗍니다. 손으로 머리를 당기지 않습니다.', pose: 3, view: 'side', focus: ['rectus_abdominis', 'ext_oblique'] },
    { title: '끝 지점', text: { cue: 0 }, pose: 4, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique'], check: '어깨뼈만 바닥에서 뜨고 허리는 바닥에 붙어 있습니다.' },
    { title: '배 조이기', text: '맨 위에서 배를 꽉 조여 잠깐 멈춥니다. 배 위쪽이 단단해지는 것이 느껴져야 합니다.', pose: 4, view: 'quarter', focus: ['rectus_abdominis'] },
    { title: '천천히 내리기', text: '숨을 들이마시며 등 윗부분부터 천천히 내려놓습니다. 힘을 다 풀지 않고 바로 다음 회로 이어갑니다.', pose: 3, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique'] },
  ],
};

// ───────── 행잉 레그 레이즈 ─────────
const hgArm: Arm3 = { upper: [180, 14], fore: [180, 2], grip: 180, fist: 0.95 };
const hg = (thigh: number, shin: number, curl: number, torso: number, foot?: number): Pose3 => ({
  torso, curl, head: 0, armL: hgArm, armR: hgArm, legL: leg([thigh, 2], [shin, 0], foot), legR: leg([thigh, 2], [shin, 0], foot), hip: [0, 1.3, 0], pin: 'hip',
});
const HG_HANG = hg(2, 2, 0, 180, 55);
const HG_SET = hg(8, 4, 8, 180, 60);
const HG_MID = hg(52, 52, 16, 178, 115);
const HG_TOP = hg(95, 95, 34, 174, 160);
const HG_KNEE = hg(108, 12, 34, 174, 70);

const hanging_raise: DemoSpec = {
  keys: [HG_HANG, HG_SET, HG_MID, HG_TOP, HG_KNEE],
  hint: { gear: [{ k: 'bar', at: 'hands' }] },
  steps: [
    { title: '매달리기', text: { setup: 0 }, pose: 2, view: 'front', focus: ['forearm_flexors', 'lat'], check: '손은 어깨너비로 잡고 몸이 멈춘 뒤에 시작합니다.' },
    { title: '어깨·배 잡기', text: '어깨를 귀에서 멀어지게 끌어내리고 배에 힘을 줍니다. 다리는 모아 몸보다 살짝 앞에 둡니다.', pose: 3, view: 'side', focus: ['lat', 'trap_lower', 'rectus_abdominis'] },
    { title: '다리 들기', text: '숨을 내쉬며 모은 다리를 앞으로 들어 올립니다. 몸을 뒤로 흔들어 반동을 만들지 않습니다.', pose: 4, view: 'side', focus: ['iliopsoas', 'rectus_femoris', 'rectus_abdominis'] },
    { title: '골반 말기', text: { cue: 0 }, pose: 5, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique', 'iliopsoas'], check: '다리만 드는 것이 아니라 골반이 말려 허리 아래가 둥글어집니다.' },
    { title: '천천히 내리기', text: '숨을 들이마시며 다리를 천천히 내립니다. 맨 아래에서 몸이 흔들리면 멈췄다가 다음 회를 합니다.', pose: 4, view: 'quarter', focus: ['rectus_abdominis', 'iliopsoas', 'forearm_flexors'] },
    { title: '쉬운 방법', text: '다리를 펴고 하기 어렵다면 무릎을 굽혀 가슴 쪽으로 끌어올립니다. 이때도 끝에서 골반을 말아 올립니다.', pose: 6, view: 'quarter', focus: ['rectus_abdominis', 'iliopsoas'] },
  ],
};

// ───────── 골반 기울이기 ─────────
const ptArm: Arm3 = { upper: [80, 18], fore: [88, 12], grip: 180, fist: 0.05 };
const ptLeg = leg([135, 5], [38, 0]);
const pt = (curl: number): Pose3 => ({ torso: -90 + curl / 2, curl, head: 0, armL: ptArm, armR: ptArm, legL: ptLeg, legR: ptLeg });
const PT_REST = pt(-8);
const PT_TILT = pt(12);

const pelvic_tilt: DemoSpec = {
  keys: [PT_REST, PT_TILT],
  hint: { gear: LIE_MAT },
  steps: [
    { title: '눕기', text: { setup: 0 }, pose: 2, view: 'quarter', check: '팔은 몸 옆에 편하게 두고 무릎은 골반 너비로 세웁니다.' },
    { title: '허리 틈 확인', text: '힘을 빼면 허리와 바닥 사이에 손이 들어갈 만한 틈이 있습니다. 이 틈을 느끼며 숨을 들이마십니다.', pose: 2, view: 'side', focus: ['erector'] },
    { title: '골반 말기', text: { cue: 0 }, pose: 3, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique', 'glute_max'], check: '허리의 틈이 사라집니다. 엉덩이는 바닥에서 거의 뜨지 않습니다.' },
    { title: '버티며 숨쉬기', text: '아랫배가 단단한 채로 숨을 내쉬며 버팁니다. 숨을 참지 않습니다.', pose: 3, view: 'quarter', focus: ['rectus_abdominis', 'int_oblique', 'glute_max'] },
    { title: '풀기', text: '숨을 들이마시며 천천히 힘을 풀어 처음 자세로 돌아옵니다.', pose: 2, view: 'side' },
  ],
};

// ───────── 버드독 ─────────
const bdHand: Arm3 = { upper: [0, 2], fore: [0, 0], grip: 180, wrist: 80, fist: 0 };
const bdKnee = leg([0, 2], [-90, 0], -80);
const BD_START: Pose3 = { torso: 99, head: -10, armL: bdHand, armR: bdHand, legL: bdKnee, legR: bdKnee };
const BD_HALF: Pose3 = { ...BD_START, armR: { upper: [45, 4], fore: [70, 0], grip: 90, fist: 0.1 }, legL: leg([-45, 2], [-80, 0], -60) };
const BD_REACH: Pose3 = { ...BD_START, armR: { upper: [97, 4], fore: [97, 0], grip: 90, fist: 0.1 }, legL: leg([-90, 2], [-90, 0], -50) };
const BD_MAT: Gear[] = [{ k: 'mat', z0: -0.75, z1: 1.0 }];

const bird_dog: DemoSpec = {
  keys: [BD_START, BD_HALF, BD_REACH],
  hint: { gear: BD_MAT },
  steps: [
    { title: '네 발 기기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['erector', 'rectus_abdominis'], check: '등은 평평하게, 시선은 손 조금 앞 바닥에 둡니다.' },
    { title: '배에 힘', text: '배를 가볍게 조여 허리가 처지지 않게 고정하고 숨을 들이마십니다. 손바닥으로 바닥을 밀어냅니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'int_oblique', 'serratus'] },
    { title: '뻗기 시작', text: '숨을 내쉬며 한쪽 팔과 반대쪽 다리를 바닥에서 떼어 천천히 밀어냅니다. 체중이 한쪽으로 쏠리지 않게 합니다.', pose: 3, view: 'side', focus: ['glute_max', 'delt_ant', 'erector', 'multifidus'] },
    { title: '평행하게 뻗기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['erector', 'multifidus', 'glute_max', 'delt_ant', 'biceps_femoris'], check: '손–어깨–골반–발뒤꿈치가 바닥과 나란합니다. 다리를 엉덩이보다 높이 들지 않습니다.' },
    { title: '골반은 수평', text: '뻗은 다리 쪽 골반이 위로 열리지 않게 합니다. 등 위에 물컵을 올려 둔 것처럼 몸통을 가만히 둡니다.', pose: 4, view: 'rear', focus: ['multifidus', 'ext_oblique', 'int_oblique', 'glute_med'], check: '뒤에서 보면 양쪽 골반 높이가 같습니다.' },
    { title: '돌아오기', text: '숨을 들이마시며 손과 무릎을 제자리에 내려놓고, 반대쪽 팔과 다리로 같은 동작을 합니다.', pose: 2, view: 'quarter' },
  ],
};

// ───────── 데드버그 ─────────
const dbArm = (sag: number): Arm3 => ({ upper: [sag, 6], fore: [sag, 4], grip: 90, fist: 0.1 });
const dbUp = leg([180, 4], [90, 0], 180);
const db = (arm: number, thigh: number, shin: number, curl = 8): Pose3 => ({
  torso: -90 + curl / 2, curl, head: 0, armL: dbArm(180), armR: dbArm(arm), legL: leg([thigh, 4], [shin, 0], thigh < 130 ? 150 : 180), legR: dbUp,
});
const DB_START = db(180, 180, 90);
const DB_ARCH = db(180, 180, 90, -6);
const DB_HALF = db(222, 140, 95);
const DB_REACH = db(258, 99, 99);

const dead_bug: DemoSpec = {
  keys: [DB_ARCH, DB_START, DB_HALF, DB_REACH],
  hint: { gear: LIE_MAT },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 2, view: 'quarter', check: '손은 어깨 위, 무릎은 엉덩이 위에 있습니다.' },
    { title: '허리 붙이기', text: { setup: 1 }, pose: 3, view: 'side', focus: ['rectus_abdominis', 'int_oblique', 'ext_oblique'], check: '허리와 바닥 사이의 틈이 없어집니다.' },
    { title: '뻗기 시작', text: '숨을 길게 내쉬며 한쪽 팔은 머리 위로, 반대쪽 다리는 발 쪽으로 천천히 내립니다. 나머지 팔과 다리는 그대로 둡니다.', pose: 4, view: 'side', focus: ['rectus_abdominis', 'int_oblique', 'iliopsoas'] },
    { title: '바닥 가까이', text: { cue: 0 }, pose: 5, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique', 'iliopsoas'], check: '팔과 다리가 바닥에 닿지 않고, 허리가 바닥에서 뜨지 않습니다.' },
    { title: '허리 확인', text: '허리가 뜨려고 하면 거기가 오늘의 끝 지점입니다. 뻗는 범위를 줄여서 합니다.', pose: 5, view: 'quarter', focus: ['rectus_abdominis', 'int_oblique'] },
    { title: '돌아오기', text: '숨을 들이마시며 같은 길로 시작 자세로 돌아온 뒤, 반대쪽 팔과 다리로 이어갑니다. 휘두르지 않고 천천히 합니다.', pose: 3, view: 'quarter', focus: ['rectus_abdominis'] },
  ],
};

// ───────── 앱 롤아웃 ─────────
const awArm = (sag: number): Arm3 => ({ upper: [sag, -6], fore: [sag, -4], grip: 180, fist: 0.95 });
const aw = (torso: number, arm: number, thigh: number, curl: number, head: number): Pose3 => ({
  torso, curl, head, armL: awArm(arm), armR: awArm(arm), legL: leg([thigh, 3], [-90, 0], -75), legR: leg([thigh, 3], [-90, 0], -75),
});
const AW_START = aw(115, 4, -15, 10, -12);
const AW_MID = aw(104, 44, -40, 8, -10);
const AW_OUT = aw(96, 70, -65, 6, -8);
const AW_GEAR: Gear[] = [{ k: 'mat', z0: -0.5, z1: 0.4 }, { k: 'wheel', at: 'hands' }];

const ab_wheel: DemoSpec = {
  keys: [AW_START, AW_MID, AW_OUT],
  hint: { gear: AW_GEAR },
  steps: [
    { title: '무릎 꿇기', text: { setup: 0 }, pose: 2, view: 'side', check: '팔은 곧게 펴고 롤러 손잡이를 양손으로 같은 너비에 잡습니다.' },
    { title: '등 둥글게', text: '배에 힘을 주고 꼬리뼈를 살짝 말아 등을 약간 둥글게 만듭니다. 숨을 들이마십니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique', 'serratus'] },
    { title: '굴려 나가기', text: '엉덩이와 팔이 함께 앞으로 나가게 롤러를 천천히 굴립니다. 엉덩이만 뒤에 남기지 않습니다.', pose: 3, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'lat', 'triceps_long'] },
    { title: '길게 펴기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique', 'lat', 'serratus'], check: '무릎–골반–어깨가 한 줄이고 허리가 아래로 꺼지지 않습니다.' },
    { title: '끝 지점 확인', text: '허리가 처지기 직전이 오늘의 끝 지점입니다. 처음에는 짧게 굴리고 조금씩 범위를 늘립니다.', pose: 4, view: 'quarter', focus: ['rectus_abdominis', 'int_oblique', 'lat'] },
    { title: '배로 당기기', text: { cue: 1 }, pose: 3, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'lat', 'pec_sternal'], check: '엉덩이를 먼저 뒤로 빼지 않고 숨을 내쉬며 돌아옵니다.' },
    { title: '처음 자리', text: '롤러가 어깨 아래로 돌아오면 한 회가 끝납니다. 배의 힘을 풀지 않고 다음 회를 시작합니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis'] },
  ],
};

// ───────── 팔로프 프레스(케이블이 왼쪽에서 당김) ─────────
const pfArm = (z: number, pole: Ang2): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach: [0.035, -0.07, z], pole, grip: 90, fist: 0.9 });
const pfLeg = leg([7, 9], [-7, 3], undefined, 8);
const pf = (z: number, pole: Ang2): Pose3 => ({ torso: 177, head: 0, armL: pfArm(z, pole), armR: pfArm(z, pole), legL: pfLeg, legR: pfLeg });
const PF_CHEST = pf(0.17, [-15, 45]);
const PF_MID = pf(0.36, [-5, 45]);
const PF_OUT = pf(0.56, [0, 45]);
const PF_GEAR: Gear[] = [{ k: 'cable', from: 'hands', to: [1.25, 1.22, 0.2] }];

const pallof: DemoSpec = {
  keys: [PF_CHEST, PF_MID, PF_OUT],
  hint: { gear: PF_GEAR },
  steps: [
    { title: '옆으로 서기', text: { setup: 0 }, pose: 2, view: 'front', check: '케이블이 몸의 옆에서 가슴 높이로 팽팽하게 이어집니다.' },
    { title: '스탠스', text: '발을 어깨너비로 벌리고 무릎을 살짝 굽힙니다. 배와 엉덩이에 힘을 줘 골반이 정면을 보게 합니다.', pose: 2, view: 'quarter', focus: ['ext_oblique', 'int_oblique', 'glute_med'] },
    { title: '밀기 시작', text: '숨을 내쉬며 손잡이를 가슴 한가운데에서 앞으로 밉니다. 팔이 길어질수록 케이블이 몸을 더 세게 돌리려 합니다.', pose: 3, view: 'top', focus: ['ext_oblique', 'int_oblique', 'delt_ant'] },
    { title: '곧게 밀고 멈춤', text: { cue: 0 }, pose: 4, view: 'top', focus: ['ext_oblique', 'int_oblique', 'rectus_abdominis', 'glute_med'], check: '손이 케이블 쪽으로 끌려가지 않고 가슴 정면에 있습니다.' },
    { title: '몸통은 정면', text: '버티는 동안 어깨와 골반이 케이블 쪽으로 돌아가지 않게 합니다. 숨은 참지 말고 고르게 쉽니다.', pose: 4, view: 'front', focus: ['ext_oblique', 'int_oblique', 'glute_med', 'delt_post'], check: '양쪽 어깨 높이가 같고 몸이 기울지 않습니다.' },
    { title: '가슴으로', text: '같은 길로 천천히 손잡이를 가슴 앞으로 가져옵니다. 돌아올 때도 몸통은 움직이지 않습니다.', pose: 3, view: 'quarter', focus: ['ext_oblique', 'int_oblique'] },
    { title: '반대쪽도', text: { cue: 1 }, pose: 2, view: 'side', check: '돌아서서 케이블이 반대쪽 옆에 오게 한 뒤 반복합니다.' },
  ],
};

// ───────── 케이블 크런치 ─────────
const ccArm: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [0.115, 0.2, 0.13], pole: [70, 25], grip: 90, fist: 0.9 };
const ccLeg = leg([-4, 4], [-90, 0], -75);
const cc = (curl: number, head: number): Pose3 => ({ torso: 172 - (curl - 6) / 2, curl, head, armL: ccArm, armR: ccArm, legL: ccLeg, legR: ccLeg });
const CC_TOP = cc(6, 0);
const CC_MID = cc(40, 8);
const CC_DOWN = cc(74, 14);
const CC_PULLEY: [number, number, number] = [0, 2.05, 0.42];
const CC_GEAR: Gear[] = [{ k: 'cable', from: 'handR', to: CC_PULLEY }, { k: 'cable', from: 'handL', to: CC_PULLEY, tower: false }, { k: 'mat', z0: -0.5, z1: 0.35 }];

const cable_crunch: DemoSpec = {
  keys: [CC_TOP, CC_MID, CC_DOWN],
  hint: { gear: CC_GEAR },
  steps: [
    { title: '로프 잡고 꿇기', text: { setup: 0 }, pose: 2, view: 'side', check: '엉덩이는 무릎 위에 세우고, 케이블이 팽팽한 채로 시작합니다.' },
    { title: '손 고정', text: '로프 끝을 귀 옆에 붙이고 팔꿈치 각도를 고정합니다. 팔은 로프를 걸어 두는 고리일 뿐입니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'lat', 'forearm_flexors'] },
    { title: '말아 내리기', text: '숨을 내쉬며 명치를 배꼽 쪽으로 접듯이 등을 둥글게 맙니다.', pose: 3, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique'] },
    { title: '끝까지 접기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'int_oblique'], check: '엉덩이 높이가 처음과 같습니다. 뒤꿈치 쪽으로 앉지 않습니다.' },
    { title: '배 조이기', text: '맨 아래에서 배를 꽉 조여 잠깐 멈춥니다. 배 전체가 접히는 느낌이 나야 합니다.', pose: 4, view: 'quarter', focus: ['rectus_abdominis'] },
    { title: '천천히 펴기', text: '숨을 들이마시며 무게에 끌려가지 않게 천천히 등을 폅니다. 허리를 뒤로 젖히기 전에 멈춥니다.', pose: 3, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique'] },
  ],
};

// ───────── 파머스 워크 ─────────
const fcArm = (sag: number): Arm3 => ({ upper: [sag, 11], fore: [sag, 6], grip: 90, fist: 0.95 });
const fcStand = leg([1, 4], [0, 0], undefined, 6);
const FC_STAND: Pose3 = { torso: 180, head: 0, armL: fcArm(0), armR: fcArm(0), legL: fcStand, legR: fcStand };
const FC_PICK: Pose3 = { torso: 128, head: -16, armL: fcArm(2), armR: fcArm(2), legL: leg([68, 8], [-22, 0], undefined, 8), legR: leg([68, 8], [-22, 0], undefined, 8) };
const FC_STEP_R: Pose3 = { torso: 178, head: 0, armL: fcArm(1), armR: fcArm(-1), legR: leg([20, 3], [6, 0], 100), legL: leg([-14, 3], [-34, 0], 40) };
const FC_STEP_L: Pose3 = { torso: 178, head: 0, armL: fcArm(-1), armR: fcArm(1), legL: leg([20, 3], [6, 0], 100), legR: leg([-14, 3], [-34, 0], 40) };
const FC_GEAR: Gear[] = [{ k: 'dumbbell', at: 'handL' }, { k: 'dumbbell', at: 'handR' }];

const farmer_carry: DemoSpec = {
  keys: [FC_STAND, FC_PICK, FC_STEP_R, FC_STEP_L],
  hint: { gear: FC_GEAR },
  steps: [
    { title: '들어 올리기', text: '덤벨을 양발 바깥에 두고, 엉덩이를 뒤로 빼며 앉아 손잡이 한가운데를 꽉 쥡니다. 등을 편 채 다리 힘으로 일어섭니다.', pose: 3, view: 'side', focus: ['glute_max', 'vastus_lat', 'erector', 'forearm_flexors'] },
    { title: '바로 서기', text: { setup: 0 }, pose: 2, view: 'front', focus: ['forearm_flexors', 'trap_upper', 'ext_oblique'], check: '양쪽 어깨 높이가 같고 덤벨이 허벅지에 닿지 않습니다.' },
    { title: '어깨·가슴', text: '어깨를 귀에서 멀리 내리고 가슴을 폅니다. 배에 힘을 주고 시선은 정면에 둡니다.', pose: 2, view: 'rear', focus: ['trap_upper', 'trap_mid', 'rhomboids', 'erector'] },
    { title: '걷기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['ext_oblique', 'int_oblique', 'trap_upper', 'forearm_flexors', 'glute_med'], check: '보폭은 평소보다 짧게, 덤벨이 앞뒤로 흔들리지 않습니다.' },
    { title: '기울지 않기', text: { cue: 1 }, pose: 5, view: 'front', focus: ['ext_oblique', 'int_oblique', 'ql', 'glute_med'], check: '한 발로 설 때도 골반과 어깨가 수평입니다.' },
    { title: '숨쉬기', text: '걷는 동안 숨을 참지 말고 짧고 고르게 쉽니다. 손아귀가 풀리기 전에 멈춥니다.', pose: 4, view: 'quarter', focus: ['forearm_flexors', 'trap_upper', 'rectus_abdominis'] },
    { title: '내려놓기', text: '멈춰 선 뒤 등을 편 채 엉덩이를 접어 덤벨을 바닥에 내려놓습니다. 던지듯 놓지 않습니다.', pose: 3, view: 'quarter', focus: ['glute_max', 'erector', 'vastus_lat'] },
  ],
};

export const CORE3D: Record<string, DemoSpec> = { plank, side_plank, crunch, hanging_raise, pelvic_tilt, bird_dog, dead_bug, ab_wheel, pallof, cable_crunch, farmer_carry };
