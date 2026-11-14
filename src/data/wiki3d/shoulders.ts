// 3D 컷: shoulders. 작성 규칙은 docs/MODEL3D_AUTHORING.md
// 문장은 앱이 직접 썼다(절차 DB·백과 항목과 NSCA 운동 기술의 일반 원칙: 중립 척추, 관절 정렬, 통제된 속도).
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Gear } from '../../lib/body3d/gear';
import type { Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

const standLeg: Leg3 = { thigh: [2, 6], shin: [-1, 4], toeOut: 12 };
const sitLeg: Leg3 = { thigh: [86, 12], shin: [2, 3], toeOut: 10 };
const SEAT: Gear = { k: 'box', z0: -0.62, z1: -0.14, top: 0.45, fit: true, width: 0.42 };
const DB2: Gear[] = [{ k: 'dumbbell', at: 'handL' }, { k: 'dumbbell', at: 'handR' }];

// ───────── 오버헤드 프레스 ─────────
const ohpArm = (reach: [number, number, number], pole: [number, number]): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole, grip: 180, fist: 0.9, wrist: 12 });
const ohpPose = (reach: [number, number, number], pole: [number, number], torso = 180, head = 0): Pose3 => ({ torso, head, armL: ohpArm(reach, pole), armR: ohpArm(reach, pole), legL: standLeg, legR: standLeg });
const OHP_RACK = ohpPose([0.24, 0.13, 0.15], [25, 30]);
const OHP_CHIN = ohpPose([0.24, 0.22, 0.16], [30, 32], 180, -8);
const OHP_BROW = ohpPose([0.24, 0.4, 0.15], [40, 40], 180, -6);
const OHP_HIGH = ohpPose([0.24, 0.58, 0.07], [50, 45], 179, 0);
const OHP_TOP = ohpPose([0.24, 0.72, 0.0], [60, 50], 178, 2);

const ohp: DemoSpec = {
  keys: [OHP_RACK, OHP_CHIN, OHP_BROW, OHP_HIGH, OHP_TOP],
  hint: { gear: [{ k: 'barbell', at: 'hands' }] },
  steps: [
    { title: '그립', text: { setup: 0 }, pose: 2, view: 'front', focus: ['forearm_flexors', 'delt_ant'], check: '양손이 바 중앙에서 같은 거리이고, 손목이 뒤로 꺾이지 않습니다.' },
    { title: '팔꿈치 위치', text: '팔꿈치를 바 바로 아래나 조금 앞에 두어 아래팔을 바닥과 수직으로 세웁니다. 발은 골반에서 어깨너비 사이로 섭니다.', pose: 2, view: 'side', focus: ['delt_ant', 'pec_clav', 'serratus'], check: '옆에서 보면 손목이 팔꿈치 바로 위에 있습니다.' },
    { title: '몸통 조이기', text: { setup: 1 }, pose: 2, view: 'quarter', focus: ['glute_max', 'rectus_abdominis', 'ext_oblique', 'erector'], check: '갈비뼈가 들리거나 허리가 뒤로 젖혀지지 않습니다.' },
    { title: '턱 당기고 밀기', text: { cue: 0 }, pose: 3, view: 'side', focus: ['delt_ant', 'delt_lat', 'pec_clav'], check: '숨을 들이마셔 몸통을 단단히 한 뒤 밉니다. 바는 얼굴 가까이에서 수직으로 올라갑니다.' },
    { title: '이마 통과', text: '바가 얼굴 앞을 스치듯 곧게 올라갑니다. 팔꿈치가 바 아래에서 벗어나지 않게 따라 올립니다.', pose: 4, view: 'quarter', focus: ['delt_ant', 'delt_lat', 'triceps_lat', 'triceps_long'] },
    { title: '머리 넣기', text: { cue: 1 }, pose: 5, view: 'side', focus: ['delt_lat', 'delt_ant', 'triceps_lat', 'trap_upper'], check: '바가 앞으로 돌아가지 않고 귀 위쪽으로 올라갑니다.' },
    { title: '잠금', text: '팔꿈치를 끝까지 펴고 숨을 내쉽니다. 바–어깨–엉덩이–발 중앙이 한 줄에 놓입니다.', pose: 6, view: 'side', focus: ['triceps_lat', 'triceps_med', 'trap_upper', 'serratus', 'delt_lat'], check: '허리를 젖혀 버티지 않고 엉덩이·복부 힘으로 곧게 섭니다.' },
    { title: '위에서 본 좌우', text: '맨 위에서 바가 수평이고 양팔이 귀 옆에 있습니다. 어깨를 살짝 위로 밀어 올려 바를 받칩니다.', pose: 6, view: 'front', focus: ['delt_lat', 'delt_ant', 'trap_upper', 'triceps_long'] },
    { title: '내리기', text: '턱을 다시 살짝 당기고 같은 길로 천천히 쇄골 위까지 내립니다. 내려온 자리에서 숨을 다시 채웁니다.', pose: 3, view: 'quarter', focus: ['delt_ant', 'delt_lat', 'triceps_lat'] },
  ],
  checks: [
    { view: 'side', title: '옆에서: 바의 길과 허리', items: ['바가 얼굴 가까이에서 수직으로 오르내립니다.', '맨 위에서 바가 어깨와 발 중앙 위에 있습니다.', '허리가 뒤로 크게 젖혀지지 않습니다.'] },
    { view: 'front', title: '앞에서: 좌우 균형', items: ['바가 기울지 않고 수평으로 올라갑니다.', '양손 간격이 같고 아래팔이 수직입니다.'] },
  ],
};

// ───────── 덤벨 숄더 프레스 ─────────
const dbArm = (upper: [number, number], fore: [number, number], grip = 90): Arm3 => ({ upper, fore, grip, fist: 0.9 });
const seated = (arm: Arm3, torso = 180): Pose3 => ({ torso, armL: arm, armR: arm, legL: sitLeg, legR: sitLeg });
const DBP_REST = seated(dbArm([40, 12], [150, 5], 60));
const DBP_START = seated(dbArm([30, 72], [178, 4]));
const DBP_MID = seated(dbArm([120, 62], [180, 0]));
const DBP_TOP = seated(dbArm([178, 14], [180, -6]));
const SEATED_DB: Gear[] = [SEAT, ...DB2];

const db_ohp: DemoSpec = {
  keys: [DBP_REST, DBP_START, DBP_MID, DBP_TOP],
  hint: { gear: SEATED_DB },
  steps: [
    { title: '덤벨 올리기', text: '벤치에 앉아 덤벨을 허벅지에 세웠다가 한쪽씩 어깨 앞으로 올립니다. 두 발은 바닥을 단단히 딛습니다.', pose: 2, view: 'quarter', focus: ['biceps_long', 'delt_ant'] },
    { title: '시작 자세', text: { setup: 0 }, pose: 3, view: 'front', focus: ['delt_ant', 'delt_lat', 'infraspinatus'], check: '아래팔이 바닥과 수직이고 손목이 팔꿈치 바로 위에 있습니다.' },
    { title: '몸통 고정', text: '배에 힘을 주어 갈비뼈를 내리고 허리가 젖혀지지 않게 합니다. 팔꿈치는 몸 옆에서 살짝 앞쪽에 둡니다.', pose: 3, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'erector'], check: '옆에서 보면 귀–어깨–엉덩이가 한 줄입니다.' },
    { title: '밀어 올리기', text: '숨을 내쉬며 덤벨을 곧게 위로 밉니다. 덤벨이 앞이나 옆으로 흔들리지 않게 팔꿈치 위에 둔 채 올립니다.', pose: 4, view: 'front', focus: ['delt_ant', 'delt_lat', 'triceps_lat', 'triceps_long'] },
    { title: '머리 위', text: { cue: 0 }, pose: 5, view: 'front', focus: ['delt_lat', 'delt_ant', 'triceps_lat', 'trap_upper', 'serratus'], check: '덤벨끼리 부딪치지 않고, 팔이 귀 옆에서 펴집니다.' },
    { title: '귀 높이까지', text: '숨을 들이마시며 같은 길로 천천히 내립니다. 덤벨이 귀 높이에 오면 멈추고 다음 회를 시작합니다.', pose: 3, view: 'quarter', focus: ['delt_ant', 'delt_lat'], check: '더 낮게 내려 어깨가 앞으로 말리지 않게 합니다.' },
  ],
};

// ───────── 아놀드 프레스 ─────────
const ARN_START = seated(dbArm([48, 4], [176, -4], 0));
const ARN_OPEN = seated(dbArm([36, 45], [178, 0], 45));
const ARN_MID = seated(dbArm([60, 68], [180, 2], 90));
const ARN_TOP = seated(dbArm([178, 14], [180, -6]));

const arnold: DemoSpec = {
  keys: [ARN_START, ARN_OPEN, ARN_MID, ARN_TOP],
  hint: { gear: SEATED_DB },
  steps: [
    { title: '시작 자세', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['delt_ant', 'biceps_long', 'biceps_short'], check: '팔꿈치가 몸 앞에 모여 있고 아래팔이 세워져 있습니다.' },
    { title: '허리 세우기', text: '가슴을 펴고 배에 힘을 주어 허리가 젖혀지지 않게 앉습니다. 두 발은 바닥을 딛습니다.', pose: 2, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'erector'] },
    { title: '팔꿈치 벌리기', text: '숨을 내쉬며 팔꿈치를 옆으로 벌리기 시작합니다. 벌리는 만큼 손바닥도 함께 바깥으로 돌아갑니다.', pose: 3, view: 'front', focus: ['delt_ant', 'delt_lat', 'pec_clav'] },
    { title: '돌리며 밀기', text: '팔꿈치가 몸 옆에 오면 손바닥이 앞을 봅니다. 멈추지 않고 그대로 위로 밀어 올립니다.', pose: 4, view: 'front', focus: ['delt_ant', 'delt_lat', 'triceps_lat'], check: '돌리기와 밀기가 한 동작으로 이어집니다.' },
    { title: '머리 위', text: { cue: 0 }, pose: 5, view: 'quarter', focus: ['delt_ant', 'delt_lat', 'triceps_lat', 'triceps_long', 'serratus'], check: '돌리기만 하고 끝나지 않게 팔을 끝까지 폅니다.' },
    { title: '돌리며 내리기', text: { cue: 1 }, pose: 4, view: 'front', focus: ['delt_ant', 'delt_lat'], check: '숨을 들이마시며 천천히 내립니다.' },
    { title: '처음 자리', text: '팔꿈치를 다시 몸 앞으로 모아 손바닥이 몸을 보게 돌아옵니다. 덤벨이 턱 앞에 오면 한 회가 끝납니다.', pose: 2, view: 'front', focus: ['delt_ant', 'pec_clav'] },
  ],
};

// ───────── 사이드 레터럴 레이즈 ─────────
const latArm = (upper: [number, number], fore: [number, number]): Arm3 => ({ upper, fore, grip: 90, fist: 0.9 });
const latPose = (arm: Arm3, shrug = 0): Pose3 => ({ torso: 175, shrug, armL: arm, armR: arm, legL: standLeg, legR: standLeg });
const LAT_DOWN = latPose(latArm([6, 12], [20, 10]));
const LAT_MID = latPose(latArm([20, 48], [42, 44]));
const LAT_TOP = latPose(latArm([40, 84], [75, 76]));

const lateral: DemoSpec = {
  keys: [LAT_DOWN, LAT_MID, LAT_TOP],
  hint: { gear: DB2 },
  steps: [
    { title: '준비', text: { setup: 0 }, pose: 2, view: 'side', focus: ['erector', 'rectus_abdominis'], check: '무릎을 살짝 풀고, 덤벨은 허벅지 옆에 둡니다.' },
    { title: '어깨 내리기', text: '어깨를 귀에서 멀리 내리고 손바닥이 몸을 보게 덤벨을 쥡니다. 팔꿈치는 잠그지 않고 조금 굽혀 둡니다.', pose: 2, view: 'front', focus: ['trap_lower', 'serratus', 'forearm_flexors'] },
    { title: '들기 시작', text: '숨을 내쉬며 팔꿈치가 이끈다는 느낌으로 덤벨을 옆으로 벌립니다. 몸을 흔들어 던지지 않습니다.', pose: 3, view: 'front', focus: ['delt_lat', 'supraspinatus'] },
    { title: '어깨 높이', text: { cue: 0 }, pose: 4, view: 'front', focus: ['delt_lat', 'supraspinatus', 'delt_ant', 'trap_upper'], check: '손·팔꿈치·어깨가 거의 같은 높이이고, 어깨가 귀 쪽으로 으쓱 올라가지 않습니다.' },
    { title: '팔의 방향', text: '팔은 몸 바로 옆보다 조금 앞쪽으로 벌립니다. 맨 위에서 잠깐 멈춰 어깨 바깥쪽에 힘이 들어오는지 느낍니다.', pose: 4, view: 'top', focus: ['delt_lat', 'delt_ant', 'delt_post'], check: '위에서 보면 두 팔이 살짝 앞으로 열린 V자입니다.' },
    { title: '천천히 내리기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['delt_lat', 'supraspinatus'], check: '숨을 들이마시며 내리고, 덤벨이 떨어지듯 내려가지 않습니다.' },
    { title: '끝', text: '덤벨이 허벅지 옆에 오면 힘을 다 풀지 말고 바로 다음 회를 이어 갑니다.', pose: 2, view: 'quarter', focus: ['delt_lat'] },
  ],
};

// ───────── 케이블 레터럴 레이즈(오른팔) ─────────
const CL_PULLEY: [number, number, number] = [0.8, 0.12, 0.22];
const clRest: Arm3 = { upper: [-12, 22], fore: [55, -35], grip: 120, fist: 0.5 }; // 왼손은 허리에
const clPose = (upper: [number, number], fore: [number, number], side = 0): Pose3 => ({ torso: 178, side, armR: { upper, fore, grip: 90, fist: 0.9 }, armL: clRest, legL: standLeg, legR: standLeg });
const CL_DOWN = clPose([22, -14], [34, -34]);
const CL_LOW = clPose([24, 22], [40, 10]);
const CL_MID = clPose([30, 52], [50, 44]);
const CL_TOP = clPose([42, 84], [72, 76]);
const CL_GEAR: Gear[] = [{ k: 'cable', from: 'handR', to: CL_PULLEY }];

const cable_lateral: DemoSpec = {
  keys: [CL_DOWN, CL_LOW, CL_MID, CL_TOP],
  hint: { gear: CL_GEAR },
  steps: [
    { title: '서는 자리', text: { setup: 0 }, pose: 2, view: 'front', focus: ['forearm_flexors'], check: '케이블이 몸 앞을 지나고, 시작부터 줄이 팽팽합니다.' },
    { title: '몸 세우기', text: '발을 골반 너비로 두고 곧게 섭니다. 쉬는 손은 허리에 얹거나 기둥을 잡아 몸이 흔들리지 않게 합니다.', pose: 2, view: 'quarter', focus: ['ext_oblique', 'int_oblique', 'rectus_abdominis'] },
    { title: '들기 시작', text: '숨을 내쉬며 손잡이를 몸 앞에서 옆으로 끌어 올립니다. 몸통은 기둥 반대쪽으로 기울이지 않습니다.', pose: 4, view: 'front', focus: ['delt_lat', 'supraspinatus'] },
    { title: '어깨 높이', text: { cue: 0 }, pose: 5, view: 'front', focus: ['delt_lat', 'supraspinatus', 'trap_upper'], check: '어깨가 귀 쪽으로 올라가지 않고, 손이 어깨 높이에서 멈춥니다.' },
    { title: '뒤에서 보기', text: '맨 위에서 잠깐 멈춥니다. 어깨뼈는 내린 채 어깨 바깥쪽 힘으로 버팁니다.', pose: 5, view: 'rear', focus: ['delt_lat', 'delt_post', 'supraspinatus'] },
    { title: '천천히 내리기', text: { cue: 1 }, pose: 4, view: 'quarter', focus: ['delt_lat', 'supraspinatus'], check: '숨을 들이마시며 케이블에 끌려가지 않게 버티며 내립니다.' },
    { title: '끝', text: '손이 몸 앞으로 돌아와도 줄을 느슨하게 풀지 않습니다. 한쪽을 마치면 돌아서서 반대쪽도 같은 횟수로 합니다.', pose: 2, view: 'front', focus: ['delt_lat'] },
  ],
};

// ───────── 페이스 풀 ─────────
const FP_PULLEY: [number, number, number] = [0, 1.58, 1.25];
const fpLegL: Leg3 = { thigh: [14, 6], shin: [-6, 3], toeOut: 8 };
const fpLegR: Leg3 = { thigh: [-10, 6], shin: [-16, 3], toeOut: 10 };
const fpPose = (upper: [number, number], fore: [number, number], grip: number, torso = 178): Pose3 => ({ torso, armL: { upper, fore, grip, fist: 0.9 }, armR: { upper, fore, grip, fist: 0.9 }, legL: fpLegL, legR: fpLegR });
const FP_START = fpPose([98, 6], [100, -4], 100);
const FP_MID = fpPose([96, 48], [122, -14], 70);
const FP_END = fpPose([88, 82], [150, 30], 30, 179);
const FP_GEAR: Gear[] = [
  { k: 'cable', from: 'handL', to: FP_PULLEY },
  { k: 'cable', from: 'handR', to: FP_PULLEY, tower: false },
];

const face_pull: DemoSpec = {
  keys: [FP_START, FP_MID, FP_END],
  hint: { gear: FP_GEAR },
  steps: [
    { title: '높이·그립', text: { setup: 0 }, pose: 2, view: 'side', focus: ['forearm_flexors'], check: '도르래가 눈높이에 있고 팔을 폈을 때 줄이 팽팽합니다.' },
    { title: '서는 자세', text: '한 발을 앞에 두고 서서 배에 힘을 줍니다. 어깨는 내리고 팔은 앞으로 곧게 폅니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique', 'trap_lower'] },
    { title: '팔꿈치부터', text: '숨을 내쉬며 팔꿈치를 어깨 높이에서 옆·뒤로 끌어당깁니다. 몸은 뒤로 젖히지 않습니다.', pose: 3, view: 'quarter', focus: ['delt_post', 'rhomboids', 'trap_mid'] },
    { title: '얼굴 쪽으로', text: { cue: 0 }, pose: 4, view: 'front', focus: ['delt_post', 'infraspinatus', 'teres_minor', 'trap_mid'], check: '팔꿈치가 손보다 낮아지지 않고, 손은 귀 옆에 옵니다.' },
    { title: '어깨뼈 모으기', text: '끝에서 어깨뼈를 가볍게 모으고 잠깐 멈춥니다. 어깨 뒤쪽과 어깨뼈 사이가 조여집니다.', pose: 4, view: 'back', focus: ['delt_post', 'infraspinatus', 'teres_minor', 'rhomboids', 'trap_mid', 'trap_lower'] },
    { title: '옆에서 확인', text: '손은 귀 옆, 팔꿈치는 어깨 높이, 몸통은 곧게 선 채입니다. 허리를 젖혀 몸무게로 당기지 않습니다.', pose: 4, view: 'side', focus: ['delt_post', 'infraspinatus'] },
    { title: '돌아가기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['delt_post', 'rhomboids', 'trap_mid'], check: '숨을 들이마시며 팔이 다 펴질 때까지 천천히 보냅니다.' },
  ],
};

// ───────── 리어 델트 플라이 ─────────
const rfLeg: Leg3 = { thigh: [22, 7], shin: [-12, 4], toeOut: 10 };
const rfPose = (upper: [number, number], fore: [number, number], grip = 90, torso = 105): Pose3 => ({ torso, head: -12, armL: { upper, fore, grip, fist: 0.9 }, armR: { upper, fore, grip, fist: 0.9 }, legL: rfLeg, legR: rfLeg });
const RF_STAND: Pose3 = { torso: 178, armL: latArm([4, 10], [14, 8]), armR: latArm([4, 10], [14, 8]), legL: standLeg, legR: standLeg };
const RF_DOWN = rfPose([4, 6], [8, -6]);
const RF_MID = rfPose([2, 45], [6, 30]);
const RF_TOP = rfPose([-4, 84], [8, 72]);

const rear_fly: DemoSpec = {
  keys: [RF_STAND, RF_DOWN, RF_MID, RF_TOP],
  hint: { gear: DB2 },
  steps: [
    { title: '덤벨 들고 서기', text: '덤벨을 양손에 들고 발을 골반 너비로 벌려 섭니다. 무릎은 살짝 굽혀 둡니다.', pose: 2, view: 'quarter', focus: ['forearm_flexors'] },
    { title: '숙이기', text: { setup: 0 }, pose: 3, view: 'side', focus: ['erector', 'biceps_femoris', 'glute_max'], check: '엉덩이를 뒤로 빼며 숙이고, 목–등–허리가 한 줄입니다.' },
    { title: '팔 늘어뜨리기', text: '팔은 어깨 아래로 늘어뜨리고 손바닥이 서로 마주 보게 합니다. 팔꿈치는 조금 굽혀 그 각도를 끝까지 지킵니다.', pose: 3, view: 'front', focus: ['erector', 'forearm_flexors'] },
    { title: '벌리기 시작', text: '숨을 내쉬며 팔을 옆으로 넓게 벌립니다. 상체는 들썩이지 않고 그대로 둡니다.', pose: 4, view: 'rear', focus: ['delt_post', 'infraspinatus', 'teres_minor'] },
    { title: '어깨 높이', text: { cue: 0 }, pose: 5, view: 'rear', focus: ['delt_post', 'infraspinatus', 'trap_mid', 'rhomboids'], check: '어깨뼈를 세게 모으지 않고, 팔이 등과 같은 높이에서 멈춥니다.' },
    { title: '옆에서 확인', text: '맨 위에서도 등 각도가 처음 그대로입니다. 팔은 뒤로 당기지 않고 어깨 옆으로 벌어져 있습니다.', pose: 5, view: 'side', focus: ['delt_post', 'erector'] },
    { title: '내리기', text: '숨을 들이마시며 천천히 내려 팔을 다시 어깨 아래로 가져옵니다. 덤벨끼리 부딪치기 전에 멈춥니다.', pose: 4, view: 'quarter', focus: ['delt_post', 'infraspinatus'] },
  ],
};

// ───────── 랜드마인 프레스(오른팔) ─────────
const lmLegL: Leg3 = { thigh: [24, 6], shin: [-8, 3], toeOut: 6 };
const lmLegR: Leg3 = { thigh: [-10, 6], shin: [-24, 3], toeOut: 10 };
const lmRest: Arm3 = { upper: [-12, 22], fore: [55, -35], grip: 120, fist: 0.5 };
const lmPose = (torso: number, upper: [number, number], fore: [number, number]): Pose3 => ({ torso, armR: { upper, fore, grip: 90, fist: 0.85 }, armL: lmRest, legL: lmLegL, legR: lmLegR });
const LM_START = lmPose(172, [20, 8], [165, -6]);
const LM_MID = lmPose(169, [70, 8], [150, -4]);
const LM_TOP = lmPose(166, [128, 6], [136, 0]);
const LM_ANCHOR: [number, number] = [1.75, 0.04];
const lmGear = (hand: [number, number], x: number): Gear[] => [
  { k: 'plank', a: LM_ANCHOR, b: hand, width: 0.045, thick: 0.045, x },
  { k: 'box', z0: 1.68, z1: 1.86, top: 0.09, width: 0.3, solid: true },
];

const landmine_press: DemoSpec = {
  keys: [LM_START, LM_MID, LM_TOP],
  hint: { gear: lmGear([0.2, 1.4], -0.2) },
  steps: [
    { title: '바 잡기', text: { setup: 0 }, pose: 2, view: 'quarter', focus: ['delt_ant', 'forearm_flexors'], check: '바 끝이 어깨 바로 앞에 있고 팔꿈치는 옆구리 가까이에 있습니다.' },
    { title: '발 위치', text: { setup: 1 }, pose: 2, view: 'side', focus: ['glute_max', 'rectus_abdominis', 'ext_oblique'], check: '바를 든 손의 반대쪽 발이 앞에 있고, 몸은 바 쪽으로 조금 기울어 있습니다.' },
    { title: '몸통 고정', text: '배와 엉덩이에 힘을 주어 허리가 젖혀지지 않게 합니다. 가슴과 골반이 정면을 본 채로 둡니다.', pose: 2, view: 'front', focus: ['ext_oblique', 'int_oblique', 'rectus_abdominis', 'serratus'] },
    { title: '밀기 시작', text: '숨을 내쉬며 바가 그리는 길을 따라 앞위로 밉니다. 팔꿈치가 옆으로 벌어지지 않게 합니다.', pose: 3, view: 'side', focus: ['delt_ant', 'pec_clav', 'triceps_lat'] },
    { title: '팔 펴기', text: { cue: 0 }, pose: 4, view: 'side', focus: ['delt_ant', 'pec_clav', 'triceps_lat', 'triceps_long', 'serratus'], check: '팔을 다 폈을 때 어깨를 앞으로 조금 더 내밉니다. 몸통은 돌아가지 않습니다.' },
    { title: '앞에서 확인', text: '맨 위에서도 양쪽 어깨와 골반이 정면을 봅니다. 몸이 바 쪽으로 돌아가면 무게를 줄입니다.', pose: 4, view: 'quarter', focus: ['delt_ant', 'serratus', 'ext_oblique'] },
    { title: '내리기', text: '숨을 들이마시며 같은 길로 천천히 내려 바 끝을 어깨 앞으로 가져옵니다. 한쪽을 마치면 반대쪽도 합니다.', pose: 3, view: 'quarter', focus: ['delt_ant', 'pec_clav', 'triceps_lat'] },
  ],
};

// ───────── 파이크 푸시업 ─────────
const pkLeg = (sag: number): Leg3 => ({ thigh: [sag, 5], shin: [sag, 3] });
const pkArm = (upper: [number, number], fore: [number, number], wrist: number): Arm3 => ({ upper, fore, grip: 180, fist: 0, wrist });
const pk = (torso: number, upper: [number, number], fore: [number, number], wrist: number, leg: number, head = 0): Pose3 => ({ torso, head, armL: pkArm(upper, fore, wrist), armR: pkArm(upper, fore, wrist), legL: pkLeg(leg), legR: pkLeg(leg) });
const PK_PLANK = pk(99, [120, 8], [120, 4], 80, -72);
const PK_TOP = pk(44, [120, 10], [120, 6], 40, -26, 10);
const PK_MID = pk(46, [120, 30], [120, 4], 55, -33, 0);
const PK_BOTTOM = pk(48, [120, 36], [120, 2], 75, -40, -15);

const pike_pushup: DemoSpec = {
  keys: [PK_PLANK, PK_TOP, PK_MID, PK_BOTTOM],
  hint: { gear: [] },
  steps: [
    { title: '푸시업 자세', text: '손을 어깨너비보다 조금 넓게 짚고 푸시업 자세를 잡습니다. 손가락을 넓게 펴 바닥을 누릅니다.', pose: 2, view: 'side', focus: ['rectus_abdominis', 'serratus', 'delt_ant'] },
    { title: 'V자 만들기', text: { setup: 0 }, pose: 3, view: 'side', focus: ['delt_ant', 'serratus', 'rectus_abdominis'], check: '손–어깨–엉덩이가 한 줄이고 엉덩이가 가장 높습니다.' },
    { title: '손·시선', text: '발을 손 쪽으로 걸어 들어와 체중을 손에 싣습니다. 시선은 발 쪽에 두고 숨을 들이마십니다.', pose: 3, view: 'quarter', focus: ['delt_ant', 'delt_lat', 'triceps_long'] },
    { title: '내려가기', text: '팔꿈치를 비스듬히 뒤쪽으로 굽혀 머리를 앞으로 내려보냅니다. 엉덩이는 높이 든 채로 둡니다.', pose: 4, view: 'side', focus: ['delt_ant', 'delt_lat', 'triceps_lat', 'pec_clav'], check: '팔꿈치가 옆으로 크게 벌어지지 않습니다.' },
    { title: '최저점', text: { cue: 0 }, pose: 5, view: 'side', focus: ['delt_ant', 'triceps_lat', 'triceps_long', 'pec_clav', 'serratus'], check: '머리가 두 손보다 조금 앞에 내려와 손과 머리가 세모꼴을 이룹니다.' },
    { title: '팔꿈치 방향', text: '맨 아래에서 아래팔은 바닥과 거의 수직입니다. 머리를 바닥에 찧지 않게 닿기 직전에 멈춥니다.', pose: 5, view: 'front', focus: ['delt_ant', 'triceps_lat', 'triceps_med'] },
    { title: '밀어 올리기', text: '숨을 내쉬며 바닥을 밀어 팔을 끝까지 펴고 처음 V자로 돌아옵니다. 엉덩이가 내려가 일반 푸시업이 되지 않게 합니다.', pose: 3, view: 'quarter', focus: ['delt_ant', 'delt_lat', 'triceps_lat', 'triceps_long', 'serratus'] },
  ],
};

// ───────── 케이블 외회전(오른팔) ─────────
const ER_PULLEY: [number, number, number] = [0.85, 1.06, 0.3];
const erPose = (fore: [number, number]): Pose3 => ({ torso: 180, armR: { upper: [2, 4], fore, grip: 90, fist: 0.9 }, armL: clRest, legL: standLeg, legR: standLeg });
const ER_IN = erPose([90, -62]);
const ER_FWD = erPose([90, 0]);
const ER_OUT = erPose([90, 48]);
const ER_GEAR: Gear[] = [{ k: 'cable', from: 'handR', to: ER_PULLEY }];

const ext_rotation: DemoSpec = {
  keys: [ER_IN, ER_FWD, ER_OUT],
  hint: { gear: ER_GEAR },
  steps: [
    { title: '서는 자리', text: { setup: 0 }, pose: 2, view: 'front', focus: ['forearm_flexors'], check: '케이블이 배 앞을 가로질러 손까지 수평으로 이어집니다.' },
    { title: '팔꿈치 붙이기', text: { setup: 1 }, pose: 2, view: 'quarter', focus: ['trap_mid', 'rhomboids'], check: '아래팔이 바닥과 평행하고 손목은 곧게 폅니다.' },
    { title: '어깨 자리 잡기', text: '어깨를 내리고 어깨뼈를 가볍게 뒤로 모아 둡니다. 몸통과 골반은 정면을 본 채 고정합니다.', pose: 2, view: 'rear', focus: ['trap_mid', 'rhomboids', 'trap_lower'] },
    { title: '돌리기 시작', text: '숨을 내쉬며 문을 열듯 손을 바깥으로 돌립니다. 팔꿈치는 옆구리에서 축처럼 제자리에 있습니다.', pose: 3, view: 'top', focus: ['infraspinatus', 'teres_minor'] },
    { title: '바깥까지', text: { cue: 0 }, pose: 4, view: 'top', focus: ['infraspinatus', 'teres_minor', 'delt_post'], check: '위에서 보면 팔꿈치는 그대로이고 아래팔만 부채꼴로 움직입니다.' },
    { title: '뒤에서 확인', text: '끝에서 잠깐 멈춥니다. 어깨 뒤쪽 깊은 곳이 조여지고, 몸통은 따라 돌지 않습니다.', pose: 4, view: 'rear', focus: ['infraspinatus', 'teres_minor', 'delt_post', 'trap_mid'] },
    { title: '돌아오기', text: '숨을 들이마시며 케이블에 끌려가지 않게 천천히 손을 배 앞으로 되돌립니다. 한쪽을 마치면 반대쪽도 합니다.', pose: 3, view: 'front', focus: ['infraspinatus', 'teres_minor'] },
  ],
};

export const SHOULDERS3D: Record<string, DemoSpec> = { ohp, db_ohp, arnold, lateral, cable_lateral, face_pull, rear_fly, landmine_press, pike_pushup, ext_rotation };
