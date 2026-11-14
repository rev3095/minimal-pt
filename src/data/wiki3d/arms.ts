// 3D 컷: arms(이두·삼두). 작성 규칙은 docs/MODEL3D_AUTHORING.md
// 문장은 앱이 직접 썼다(절차 DB guides.ts + 백과 wiki/arms.ts 의 feel·breathing·tips, NSCA 운동 기술의 일반 원칙).
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Gear } from '../../lib/body3d/gear';
import type { Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

type A2 = [number, number];
const arm = (upper: A2, fore: A2, o: Partial<Arm3> = {}): Arm3 => ({ upper, fore, fist: 0.9, ...o });
const sym = (torso: number, a: Arm3, leg: Leg3, o: Partial<Pose3> = {}): Pose3 => ({ torso, armL: a, armR: a, legL: leg, legR: leg, ...o });
const STAND: Leg3 = { thigh: [2, 4], shin: [-1, 0], toeOut: 10 };

// ───────── 서서 하는 컬(바벨·덤벨·해머·케이블) ─────────
/** f: 아래팔 각도(0 = 늘어뜨림, 150 = 어깨 쪽), u: 위팔 각도 */
const curlPose = (f: number, grip: number, u = 3, o: Partial<Pose3> = {}, wrist = 0): Pose3 => sym(180, arm([u, 7], [f, 7], { grip, wrist }), STAND, o);

const curl: DemoSpec = {
  hint: { gear: [{ k: 'barbell', at: 'hands', size: 'small' }] },
  steps: [
    { title: '그립', text: { setup: 0 }, pose: curlPose(5, 0), view: 'front', focus: ['forearm_flexors'], check: '양손이 바 가운데에서 같은 거리에 있습니다.' },
    { title: '자세 세우기', text: '발을 골반 너비로 두고 가슴을 폅니다. 배에 힘을 주고 팔꿈치를 옆구리 옆에 둔 채 숨을 들이마십니다.', pose: curlPose(5, 0), view: 'side', focus: ['rectus_abdominis', 'erector', 'delt_ant'], check: '귀–어깨–엉덩이–발목이 한 줄입니다.' },
    { title: '감아올리기', text: { cue: 0 }, pose: curlPose(88, 0, 4), view: 'side', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '팔꿈치가 옆구리에서 앞으로 나가지 않습니다.' },
    { title: '최고점', text: '바가 어깨 앞까지 오면 이두를 꽉 조이고 숨을 내쉽니다. 손목은 꺾지 않고 아래팔과 한 줄로 둡니다.', pose: curlPose(150, 0, 7), view: 'quarter', focus: ['biceps_long', 'biceps_short', 'brachialis', 'brachioradialis'], check: '허리가 뒤로 젖혀지지 않습니다.' },
    { title: '천천히 내리기', text: { cue: 1 }, pose: curlPose(60, 0, 4), view: 'side', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '올릴 때보다 느리게, 바가 떨어지지 않게 버티며 내립니다.' },
    { title: '끝까지 펴기', text: '팔이 다 펴지면 숨을 들이마시고, 몸을 흔들지 않고 다음 회를 시작합니다.', pose: curlPose(5, 0), view: 'quarter', focus: ['biceps_long', 'biceps_short'] },
  ],
};

const DB2: Gear[] = [{ k: 'dumbbell', at: 'handR' }, { k: 'dumbbell', at: 'handL' }];

const db_curl: DemoSpec = {
  hint: { gear: DB2 },
  steps: [
    { title: '준비', text: { setup: 0 }, pose: curlPose(4, 0, 2), view: 'front', focus: ['forearm_flexors'], check: '팔꿈치는 옆구리 옆, 어깨는 내려 둡니다.' },
    { title: '숨·몸통 고정', text: '가슴을 펴고 배에 힘을 줍니다. 숨을 들이마시고 몸통이 흔들리지 않게 섭니다.', pose: curlPose(4, 0, 2), view: 'side', focus: ['rectus_abdominis', 'forearm_flexors'] },
    { title: '들어 올리기', text: '위팔은 그대로 두고 팔꿈치만 굽혀 덤벨을 올립니다. 숨을 내쉽니다.', pose: curlPose(88, 0, 4), view: 'side', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '팔꿈치가 앞으로 나가지 않습니다.' },
    { title: '최고점', text: '덤벨이 어깨 앞에 오면 새끼손가락 쪽을 살짝 더 돌려 이두를 끝까지 조입니다.', pose: curlPose(150, 0, 7), view: 'quarter', focus: ['biceps_long', 'biceps_short', 'brachialis', 'brachioradialis'], check: '손바닥이 어깨를 향합니다.' },
    { title: '천천히 내리기', text: { cue: 0 }, pose: curlPose(60, 0, 4), view: 'front', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '양쪽 덤벨이 같은 높이로 움직입니다.' },
    { title: '끝까지 펴기', text: '팔이 다 펴질 때까지 내리고 숨을 들이마십니다. 반만 내리고 다시 올리지 않습니다.', pose: curlPose(4, 0, 2), view: 'quarter', focus: ['biceps_long', 'biceps_short'] },
  ],
};

const hammer: DemoSpec = {
  hint: { gear: DB2 },
  steps: [
    { title: '준비', text: { setup: 0 }, pose: curlPose(4, 90, 2), view: 'front', focus: ['forearm_flexors', 'forearm_extensors'], check: '엄지가 앞을 향하고 손바닥은 허벅지를 봅니다.' },
    { title: '숨·몸통 고정', text: '가슴을 펴고 팔꿈치를 옆구리 옆에 둡니다. 배에 힘을 주고 숨을 들이마십니다.', pose: curlPose(4, 90, 2), view: 'side', focus: ['rectus_abdominis', 'forearm_flexors'] },
    { title: '들어 올리기', text: '망치를 드는 것처럼 엄지가 위를 향한 채 팔꿈치만 굽혀 올립니다. 숨을 내쉽니다.', pose: curlPose(88, 90, 4), view: 'side', focus: ['brachialis', 'brachioradialis', 'biceps_long'], check: '팔꿈치가 앞으로 나가지 않습니다.' },
    { title: '최고점', text: '덤벨 윗면이 어깨 앞에 올 때까지 올립니다. 손목은 돌리지 않습니다.', pose: curlPose(148, 90, 7), view: 'quarter', focus: ['brachialis', 'brachioradialis', 'biceps_long', 'biceps_short'], check: '손바닥이 끝까지 서로 마주 봅니다.' },
    { title: '천천히 내리기', text: { cue: 0 }, pose: curlPose(60, 90, 4), view: 'front', focus: ['brachialis', 'brachioradialis'], check: '몸을 흔들지 않고 양팔이 같은 속도로 내려옵니다.' },
    { title: '끝까지 펴기', text: '팔이 다 펴지면 숨을 들이마시고 다음 회를 시작합니다.', pose: curlPose(4, 90, 2), view: 'quarter', focus: ['brachioradialis', 'brachialis'] },
  ],
};

const CC_GEAR: Gear[] = [{ k: 'cable', from: 'hands', to: [0, 0.12, 0.75] }];
const cable_curl: DemoSpec = {
  hint: { gear: CC_GEAR },
  steps: [
    { title: '도르래·그립', text: { setup: 0 }, pose: curlPose(14, 0, 5), view: 'quarter', focus: ['forearm_flexors'], check: '케이블이 발 앞 낮은 곳에서 손으로 비스듬히 올라옵니다.' },
    { title: '자세 세우기', text: '기구에서 한 걸음 물러나 줄이 팽팽해지게 섭니다. 가슴을 펴고 배에 힘을 준 뒤 숨을 들이마십니다.', pose: curlPose(14, 0, 5), view: 'side', focus: ['rectus_abdominis', 'biceps_long', 'biceps_short'], check: '상체가 뒤로 젖혀지지 않습니다.' },
    { title: '감아올리기', text: '팔꿈치를 옆구리에 고정한 채 바를 어깨 쪽으로 감아올립니다. 숨을 내쉽니다.', pose: curlPose(90, 0, 5), view: 'side', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '팔꿈치가 앞으로 나가지 않습니다.' },
    { title: '최고점', text: '바가 어깨 앞에 오면 잠깐 멈춰 이두를 조입니다. 케이블은 끝에서도 계속 당기므로 힘을 풀지 않습니다.', pose: curlPose(150, 0, 8), view: 'quarter', focus: ['biceps_long', 'biceps_short', 'brachialis', 'brachioradialis'] },
    { title: '천천히 내리기', text: { cue: 0 }, pose: curlPose(55, 0, 5), view: 'side', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '추가 끌려 내려가지 않게 버티며 내립니다.' },
    { title: '끝까지 펴기', text: '팔이 다 펴질 때까지 내리며 숨을 들이마십니다. 추가 바닥에 닿기 직전에 다음 회를 시작합니다.', pose: curlPose(14, 0, 5), view: 'quarter', focus: ['biceps_long', 'biceps_short'] },
  ],
};

// ───────── 케이블 푸시다운 ─────────
const pdPose = (f: number, u = 6): Pose3 => sym(172, arm([u, 9], [f, 3], { grip: 180 }), { thigh: [6, 4], shin: [-6, 0], toeOut: 10 }, { head: 4 });
const pushdown: DemoSpec = {
  hint: { gear: [{ k: 'cable', from: 'hands', to: [0, 2.05, 0.42] }] },
  steps: [
    { title: '도르래·그립', text: { setup: 0 }, pose: pdPose(128, 10), view: 'back', focus: ['forearm_flexors'], check: '손등이 위를 보게 어깨너비보다 조금 좁게 잡습니다.' },
    { title: '팔꿈치 붙이기', text: { setup: 1 }, pose: pdPose(100), view: 'side', focus: ['lat', 'rectus_abdominis', 'triceps_long'], check: '상체는 살짝만 숙이고, 팔뚝이 바닥과 거의 평행한 곳에서 시작합니다.' },
    { title: '밀어 내리기', text: '숨을 내쉬며 팔꿈치만 펴 바를 아래로 밉니다. 위팔과 어깨는 움직이지 않습니다.', pose: pdPose(52), view: 'side', focus: ['triceps_lat', 'triceps_med', 'triceps_long'], check: '팔꿈치가 앞뒤로 흔들리지 않습니다.' },
    { title: '끝까지 펴기', text: '팔이 다 펴지면 삼두를 꽉 조이고 잠깐 멈춥니다. 체중을 실어 누르지 않습니다.', pose: pdPose(6), view: 'rear', focus: ['triceps_lat', 'triceps_med', 'triceps_long', 'anconeus'], check: '팔 뒤쪽 바깥이 단단해집니다.' },
    { title: '천천히 올리기', text: { cue: 0 }, pose: pdPose(96), view: 'side', focus: ['triceps_lat', 'triceps_long', 'triceps_med'], check: '숨을 들이마시며, 팔꿈치가 옆구리에서 떨어지기 전에 멈춥니다.' },
  ],
};

// ───────── 덤벨 오버헤드 익스텐션 ─────────
const ohArm = (reach: [number, number, number], pole: A2): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole, grip: 90, fist: 0.6 });
const ohPose = (reach: [number, number, number], pole: A2, o: Partial<Pose3> = {}): Pose3 => sym(180, ohArm(reach, pole), STAND, o);
const OH_TOP = ohPose([0.04, 0.68, -0.02], [165, 25]);
const OH_MID = ohPose([0.04, 0.42, -0.14], [165, 22]);
const OH_BOTTOM = ohPose([0.045, 0.2, -0.19], [168, 20], { head: 6 });
const oh_ext: DemoSpec = {
  hint: { gear: [{ k: 'dumbbell', at: 'goblet', off: [0, -0.09, 0] }] },
  steps: [
    { title: '덤벨 들기', text: { setup: 0 }, pose: OH_TOP, view: 'quarter', focus: ['delt_ant', 'triceps_lat', 'forearm_flexors'], check: '두 손바닥으로 덤벨 위쪽 원판을 받쳐 잡습니다.' },
    { title: '몸통 고정', text: '발을 골반 너비로 두고 배와 엉덩이에 힘을 줍니다. 갈비뼈가 들리지 않게 하고 숨을 들이마십니다.', pose: OH_TOP, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'delt_ant'], check: '허리가 젖혀지지 않습니다.' },
    { title: '머리 뒤로 내리기', text: '위팔은 귀 옆에 세워 둔 채 팔꿈치만 굽혀 덤벨을 머리 뒤로 천천히 내립니다.', pose: OH_MID, view: 'side', focus: ['triceps_long', 'triceps_lat', 'triceps_med'], check: '팔꿈치가 앞이나 옆으로 쓰러지지 않습니다.' },
    { title: '최저점', text: '팔 뒤쪽 위(겨드랑이 가까이)가 길게 늘어나는 곳까지 내립니다. 덤벨이 목에 닿지 않게 합니다.', pose: OH_BOTTOM, view: 'rear', focus: ['triceps_long', 'triceps_lat', 'triceps_med'], check: '양 팔꿈치가 크게 벌어지지 않고 천장을 향합니다.' },
    { title: '펴 올리기', text: { cue: 0 }, pose: OH_MID, view: 'back', focus: ['triceps_long', 'triceps_lat', 'triceps_med', 'anconeus'], check: '숨을 내쉬며 팔꿈치 위치는 그대로 둡니다.' },
    { title: '마무리', text: '팔을 다 펴 덤벨이 머리 바로 위에 오면 삼두를 조이고, 다시 숨을 들이마십니다.', pose: OH_TOP, view: 'quarter', focus: ['triceps_lat', 'triceps_med', 'triceps_long'] },
  ],
};

// ───────── 케이블 오버헤드 익스텐션 ─────────
const coPose = (reach: [number, number, number], pole: A2, o: Partial<Pose3> = {}): Pose3 => ({
  torso: 152,
  head: -8,
  armL: ohArm(reach, pole),
  armR: ohArm(reach, pole),
  legR: { thigh: [34, 4], shin: [-12, 0] },
  legL: { thigh: [-14, 4], shin: [-34, 0], foot: 62 },
  ...o,
});
const CO_START = coPose([0.05, 0.15, -0.11], [150, 22]);
const CO_MID = coPose([0.05, 0.47, -0.08], [150, 22]);
const CO_END = coPose([0.05, 0.69, 0.02], [150, 25]);
const CO_HOLD = coPose([0.11, 0.13, -0.05], [60, 35]);
const cable_oh_ext: DemoSpec = {
  hint: { gear: [{ k: 'cable', from: 'hands', to: [0, 0.3, -1.05] }] },
  steps: [
    { title: '로프 잡고 서기', text: { setup: 0 }, pose: CO_HOLD, view: 'side', focus: ['rectus_abdominis', 'forearm_flexors'], check: '도르래가 등 뒤 낮은 곳에 있고, 한 발이 앞에 있습니다.' },
    { title: '팔꿈치 올리기', text: { setup: 1 }, pose: CO_START, view: 'quarter', focus: ['triceps_long', 'delt_ant'], check: '손은 머리 뒤, 팔꿈치는 귀 옆에서 앞위를 향합니다.' },
    { title: '몸통 고정', text: '상체를 앞으로 살짝 기울이고 배에 힘을 줍니다. 팔 뒤쪽 위가 길게 늘어난 것을 느끼며 숨을 들이마십니다.', pose: CO_START, view: 'side', focus: ['triceps_long', 'rectus_abdominis', 'ext_oblique'], check: '허리가 젖혀지지 않고 머리–등–뒷다리가 한 줄입니다.' },
    { title: '밀어 펴기', text: '숨을 내쉬며 팔꿈치 위치는 그대로 두고 로프를 앞위로 밉니다.', pose: CO_MID, view: 'side', focus: ['triceps_long', 'triceps_lat', 'triceps_med'], check: '팔꿈치가 아래로 떨어지지 않습니다.' },
    { title: '끝까지 펴기', text: '팔이 다 펴지면 삼두를 조이고 잠깐 멈춥니다.', pose: CO_END, view: 'rear', focus: ['triceps_long', 'triceps_lat', 'triceps_med', 'anconeus'], check: '팔과 몸통이 한 줄로 이어집니다.' },
    { title: '천천히 굽히기', text: { cue: 0 }, pose: CO_START, view: 'rear', focus: ['triceps_long', 'triceps_lat', 'triceps_med'], check: '숨을 들이마시며 로프가 머리 뒤로 끌려가는 속도를 조절합니다.' },
  ],
};

// ───────── 누워서 하는 종목(스컬 크러셔·클로즈그립 벤치) ─────────
const LIE_LEG: Leg3 = { thigh: [74, 20], shin: [-12, 2], toeOut: 15 };
const BENCH: Gear = { k: 'box', z0: -1.1, z1: 0.18, top: 0.44, fit: true, width: 0.3 };
const skPose = (u: number, f: number): Pose3 => sym(-90, arm([u, 6], [f, 6], { grip: 180 }), LIE_LEG, { curl: -4, head: 4 });
const SK_TOP = skPose(184, 184);
const SK_MID = skPose(185, 228);
const SK_BOTTOM = skPose(185, 268);
const skull: DemoSpec = {
  hint: { gear: [BENCH, { k: 'barbell', at: 'hands', size: 'small' }] },
  steps: [
    { title: '눕고 들기', text: { setup: 0 }, pose: SK_TOP, view: 'side', focus: ['triceps_lat', 'delt_ant', 'forearm_flexors'], check: '머리·등·엉덩이가 벤치에 닿고 두 발은 바닥을 누릅니다.' },
    { title: '그립·팔꿈치', text: '손은 어깨너비로 잡고 팔꿈치가 정면(천장 쪽)을 보게 모읍니다. 숨을 들이마십니다.', pose: SK_TOP, view: 'front', focus: ['triceps_long', 'triceps_lat', 'lat'], check: '양 팔꿈치 간격이 어깨너비를 넘지 않습니다.' },
    { title: '내리기', text: '위팔은 세워 둔 채 팔꿈치만 굽혀 바를 머리 쪽으로 천천히 내립니다.', pose: SK_MID, view: 'side', focus: ['triceps_long', 'triceps_lat', 'triceps_med'], check: '어깨가 함께 움직이지 않습니다.' },
    { title: '최저점', text: { cue: 0 }, pose: SK_BOTTOM, view: 'side', focus: ['triceps_long', 'triceps_lat', 'triceps_med'], check: '바가 이마 바로 위나 정수리 쪽에 오고, 팔 뒤쪽이 길게 늘어납니다.' },
    { title: '펴 올리기', text: '숨을 내쉬며 팔꿈치를 펴 바를 처음 자리로 올립니다. 팔꿈치가 옆으로 벌어지지 않게 합니다.', pose: SK_MID, view: 'quarter', focus: ['triceps_long', 'triceps_lat', 'triceps_med', 'anconeus'] },
    { title: '마무리', text: '팔을 다 펴 삼두를 조입니다. 위팔은 머리 쪽으로 살짝 기운 채 두면 힘이 풀리지 않습니다.', pose: SK_TOP, view: 'quarter', focus: ['triceps_lat', 'triceps_med', 'triceps_long'] },
  ],
};

const cgArm = (reach: [number, number, number], pole: A2): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole, grip: 180, fist: 0.9, wrist: 8 });
const cg = (reach: [number, number, number], pole: A2): Pose3 => sym(-90, cgArm(reach, pole), LIE_LEG, { curl: -12, head: 4 });
const CG_TOP = cg([0.2, 0.03, 0.72], [50, 25]);
const CG_RACK = cg([0.2, 0.2, 0.7], [50, 25]);
const CG_MID = cg([0.2, -0.06, 0.42], [42, 22]);
const CG_BOTTOM = cg([0.2, -0.13, 0.17], [36, 20]);
const CG_RACKED: Gear[] = [BENCH, { k: 'barbell', at: 'hands' }, { k: 'rack', at: 'hands', dz: -0.03 }];
const close_grip_bench: DemoSpec = {
  hint: { gear: [BENCH, { k: 'barbell', at: 'hands' }, { k: 'rack', z: -0.86, y: 1.02 }] },
  steps: [
    { title: '눕고 좁게 잡기', text: { setup: 0 }, pose: CG_RACK, view: 'front', gear: CG_RACKED, focus: ['forearm_flexors'], check: '양손이 어깨 바로 위쯤에 옵니다. 더 좁히면 손목이 꺾입니다.' },
    { title: '어깨뼈·발', text: '어깨뼈를 모아 벤치에 누르고 두 발로 바닥을 단단히 딛습니다. 숨을 들이마시고 바를 랙에서 빼 어깨 위로 가져옵니다.', pose: CG_TOP, view: 'side', focus: ['trap_mid', 'rhomboids', 'triceps_lat', 'delt_ant'], check: '팔을 편 채 바가 어깨 위에 멈춥니다.' },
    { title: '내리기', text: '팔꿈치를 옆구리 쪽으로 붙인 채 바를 천천히 내립니다.', pose: CG_MID, view: 'quarter', focus: ['triceps_long', 'triceps_lat', 'pec_sternal', 'delt_ant'], check: '팔꿈치가 옆으로 벌어지지 않습니다.' },
    { title: '가슴 아래 터치', text: { cue: 0 }, pose: CG_BOTTOM, view: 'side', focus: ['triceps_long', 'triceps_lat', 'triceps_med', 'pec_sternal'], check: '바가 가슴 아래쪽에 가볍게 닿고 아래팔은 바닥과 수직입니다.' },
    { title: '팔꿈치 확인', text: '위에서 보면 팔꿈치가 몸통 바로 옆을 스치듯 지나갑니다. 손목은 팔꿈치 바로 위에 둡니다.', pose: CG_BOTTOM, view: 'top', focus: ['triceps_long', 'triceps_lat', 'pec_sternal'], check: '손목이 안쪽으로 꺾이지 않습니다.' },
    { title: '밀어 올리기', text: '숨을 내쉬며 팔 뒤쪽 힘으로 바를 어깨 위로 밀어 올립니다.', pose: CG_MID, view: 'quarter', focus: ['triceps_lat', 'triceps_long', 'triceps_med', 'pec_sternal', 'delt_ant'] },
    { title: '잠금', text: '팔꿈치를 끝까지 펴 삼두를 조입니다. 어깨뼈는 계속 모아 둡니다.', pose: CG_TOP, view: 'quarter', focus: ['triceps_lat', 'triceps_med', 'triceps_long'] },
  ],
};

// ───────── 프리처 컬 ─────────
const SIT: Leg3 = { thigh: [86, 14], shin: [-2, 0], toeOut: 8 };
const prPose = (f: number): Pose3 => sym(166, arm([45, 5], [f, 5], { grip: 0 }), SIT, { head: -6 });
const PR_GEAR: Gear[] = [{ k: 'box', z0: -0.6, z1: -0.25, top: 0.45, fit: true, width: 0.34 }, { k: 'barbell', at: 'hands', size: 'small' }, { k: 'plank', a: [-0.21, 0.81], b: [0.03, 0.57], width: 0.5, thick: 0.05, leg: true }];
const preacher: DemoSpec = {
  hint: { gear: PR_GEAR },
  steps: [
    { title: '앉아서 팔 얹기', text: { setup: 0 }, pose: prPose(58), view: 'side', focus: ['forearm_flexors', 'biceps_short'], check: '겨드랑이가 패드 윗모서리에 닿고 위팔 뒤쪽 전체가 패드에 붙습니다.' },
    { title: '그립·시작', text: '손바닥이 위를 보게 어깨너비로 잡습니다. 팔꿈치를 살짝 굽힌 채 숨을 들이마십니다.', pose: prPose(58), view: 'quarter', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '엉덩이가 의자에 붙어 있습니다.' },
    { title: '감아올리기', text: '숨을 내쉬며 팔꿈치만 굽혀 바를 올립니다. 시작 구간이 가장 힘드니 튕기지 말고 천천히 출발합니다.', pose: prPose(105), view: 'side', focus: ['biceps_short', 'biceps_long', 'brachialis'], check: '위팔이 패드에서 뜨지 않습니다.' },
    { title: '최고점', text: '바가 어깨 앞에 올 때까지 감아올려 이두를 조입니다. 몸을 뒤로 젖혀 당기지 않습니다.', pose: prPose(168), view: 'quarter', focus: ['biceps_short', 'biceps_long', 'brachialis', 'brachioradialis'] },
    { title: '천천히 내리기', text: { cue: 0 }, pose: prPose(95), view: 'side', focus: ['biceps_short', 'biceps_long', 'brachialis'], check: '숨을 들이마시며 올릴 때보다 느리게 내립니다.' },
    { title: '바닥에서 멈춤', text: '팔이 거의 펴진 곳에서 멈춥니다. 다 펴서 튕기지 않고 그대로 다음 회를 시작합니다.', pose: prPose(58), view: 'quarter', focus: ['biceps_short', 'biceps_long'] },
  ],
};

// ───────── 인클라인 덤벨 컬 ─────────
const icPose = (f: number, grip = 0): Pose3 => sym(212, arm([0, 9], [f, 9], { grip }), { thigh: [80, 10], shin: [-4, 0], toeOut: 8 }, { head: 0 });
const IC_GEAR: Gear[] = [{ k: 'box', z0: -0.5, z1: -0.12, top: 0.45, fit: true, width: 0.34 }, { k: 'plank', a: [-0.5, 0.43], b: [-0.93, 1.16], width: 0.3, thick: 0.05, leg: true }, ...DB2];
const incline_curl: DemoSpec = {
  hint: { gear: IC_GEAR },
  steps: [
    { title: '기대앉기', text: { setup: 0 }, pose: icPose(2, 60), view: 'side', focus: ['biceps_long', 'delt_ant'], check: '머리·등·엉덩이가 벤치에 닿고 팔은 바닥과 수직으로 늘어집니다.' },
    { title: '손바닥 앞으로', text: '손바닥이 앞을 보게 돌리고 어깨를 뒤로 펴 등받이에 붙입니다. 숨을 들이마십니다.', pose: icPose(2), view: 'quarter', focus: ['biceps_long', 'biceps_short', 'forearm_flexors'], check: '어깨가 앞으로 말리지 않습니다.' },
    { title: '감아올리기', text: '숨을 내쉬며 팔꿈치만 굽혀 덤벨을 올립니다. 위팔은 계속 바닥을 향합니다.', pose: icPose(85), view: 'side', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '팔꿈치가 앞으로 나가지 않습니다.' },
    { title: '최고점', text: { cue: 0 }, pose: icPose(150), view: 'quarter', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '등과 머리가 벤치에서 떨어지지 않습니다.' },
    { title: '천천히 내리기', text: '숨을 들이마시며 천천히 내립니다. 이두가 길게 늘어나는 느낌을 끝까지 따라갑니다.', pose: icPose(60), view: 'side', focus: ['biceps_long', 'biceps_short', 'brachialis'] },
    { title: '끝까지 펴기', text: '팔이 다 펴지면 잠깐 멈춰 반동을 없애고 다음 회를 시작합니다.', pose: icPose(2), view: 'front', focus: ['biceps_long', 'biceps_short'] },
  ],
};

// ───────── 컨센트레이션 컬(오른팔) ─────────
const ccLeg: Leg3 = { thigh: [86, 38], shin: [-2, -2] };
const ccPose = (f: A2, o: Partial<Pose3> = {}): Pose3 => ({
  torso: 125,
  curl: 14,
  head: -14,
  armR: arm([-21, 6], f, { grip: 0 }),
  armL: { upper: [0, 0], fore: [0, 0], reach: [0.3, -0.1, 0.14], pole: [-90, 25], grip: 180, fist: 0.3, wrist: 20 },
  legL: ccLeg,
  legR: ccLeg,
  ...o,
});
const CN_GEAR: Gear[] = [{ k: 'box', z0: -0.62, z1: -0.25, top: 0.45, fit: true, width: 0.9 }, { k: 'dumbbell', at: 'handR' }];
const concentration: DemoSpec = {
  hint: { gear: CN_GEAR },
  steps: [
    { title: '앉아서 팔꿈치 대기', text: { setup: 0 }, pose: ccPose([6, -12]), view: 'quarter', focus: ['biceps_long', 'biceps_short'], check: '팔꿈치 바로 위쪽이 허벅지 안쪽에 닿습니다.' },
    { title: '상체 고정', text: '반대 손은 반대쪽 무릎에 얹어 상체를 받칩니다. 등을 곧게 편 채 숙이고 숨을 들이마십니다.', pose: ccPose([6, -12]), view: 'front', focus: ['erector', 'forearm_flexors'], check: '팔이 바닥을 향해 거의 다 펴져 있습니다.' },
    { title: '감아올리기', text: '숨을 내쉬며 팔꿈치를 허벅지에 댄 채 덤벨을 어깨 쪽으로 감아올립니다.', pose: ccPose([80, -22]), view: 'front', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '상체를 일으키며 당기지 않습니다.' },
    { title: '1초 멈춤', text: '덤벨이 어깨 앞에 오면 1초 멈추고 이두 꼭대기를 꽉 조입니다.', pose: ccPose([155, -25]), view: 'quarter', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '손바닥이 어깨를 향합니다.' },
    { title: '천천히 내리기', text: { cue: 0 }, pose: ccPose([50, -18]), view: 'side', focus: ['biceps_long', 'biceps_short', 'brachialis'], check: '숨을 들이마시며 내립니다.' },
    { title: '끝까지 펴기', text: '팔이 다 펴질 때까지 내립니다. 한쪽을 마치면 반대쪽도 같은 횟수로 합니다.', pose: ccPose([6, -12]), view: 'quarter', focus: ['biceps_long', 'biceps_short'] },
  ],
};

// ───────── 딥스 ─────────
const dipLeg: Leg3 = { thigh: [8, 3], shin: [-72, 0], foot: -20 };
const dipPose = (torso: number, u: A2, f: A2, o: Partial<Pose3> = {}): Pose3 => sym(torso, arm(u, f, { grip: 90, fist: 0.9, wrist: 0 }), dipLeg, { hip: [0, 1.22, 0], pin: 'hip', ...o });
const DIP_TOP = dipPose(174, [0, 8], [0, 2], { head: 2 });
const DIP_MID = dipPose(168, [-30, 9], [4, 1], { head: 0 });
const DIP_BOTTOM = dipPose(163, [-62, 10], [6, 0], { head: -4 });
const dips: DemoSpec = {
  hint: { gear: [{ k: 'dipbars' }] },
  steps: [
    { title: '봉 잡고 띄우기', text: { setup: 0 }, pose: DIP_TOP, view: 'quarter', focus: ['triceps_lat', 'triceps_long', 'triceps_med', 'trap_lower'], check: '팔꿈치를 다 펴고 손목이 어깨 바로 아래에 있습니다.' },
    { title: '어깨 내리기', text: '어깨를 귀에서 멀리 끌어내리고 가슴을 폅니다. 무릎을 굽혀 발을 뒤로 모으고 숨을 들이마십니다.', pose: DIP_TOP, view: 'back', focus: ['trap_lower', 'lat', 'rectus_abdominis'], check: '어깨가 귀 쪽으로 올라가지 않습니다.' },
    { title: '내려가기', text: '팔꿈치를 뒤로 굽히며 천천히 내려갑니다. 팔꿈치가 옆으로 벌어지지 않게 합니다.', pose: DIP_MID, view: 'side', focus: ['triceps_long', 'triceps_lat', 'pec_abdominal', 'delt_ant'], check: '아래팔이 바닥과 수직입니다.' },
    { title: '최저점', text: { cue: 0 }, pose: DIP_BOTTOM, view: 'side', focus: ['triceps_long', 'triceps_lat', 'triceps_med', 'pec_abdominal', 'delt_ant'], check: '어깨가 팔꿈치보다 많이 내려가지 않고, 앞으로 말리지 않습니다.' },
    { title: '밀어 올리기', text: { cue: 1 }, pose: DIP_MID, view: 'rear', focus: ['triceps_lat', 'triceps_long', 'triceps_med', 'pec_abdominal'], check: '숨을 내쉬며 몸을 흔들지 않고 올라옵니다.' },
    { title: '마무리', text: '팔꿈치를 끝까지 펴 삼두를 조입니다. 어깨는 내린 채 두고 다시 숨을 들이마십니다.', pose: DIP_TOP, view: 'rear', focus: ['triceps_lat', 'triceps_med', 'triceps_long', 'anconeus'] },
  ],
};

// ───────── 벤치 딥스 ─────────
const bdArm = (u: A2, f: A2): Arm3 => arm(u, f, { grip: 180, fist: 0.35, wrist: 75 });
const bdPose = (torso: number, u: A2, f: A2, thigh: number, shin: number, o: Partial<Pose3> = {}): Pose3 => sym(torso, bdArm(u, f), { thigh: [thigh, 4], shin: [shin, 0], foot: 90 }, o);
const BD_TOP = bdPose(178, [-25, 6], [-12, 2], 80, -6);
const BD_MID = bdPose(177, [-48, 8], [-2, 1], 90, -10);
const BD_BOTTOM = bdPose(176, [-80, 9], [2, 0], 113, -14);
const BD_BENCH: Gear = { k: 'box', z0: -0.85, z1: -0.48, top: 0.47, width: 1.0 };
const bench_dip: DemoSpec = {
  hint: { gear: [BD_BENCH] },
  steps: [
    { title: '손 짚고 앉기', text: { setup: 0 }, pose: BD_TOP, view: 'quarter', focus: ['triceps_lat', 'triceps_long', 'delt_ant'], check: '손끝이 앞을 보고, 엉덩이는 벤치 바로 앞에 떠 있습니다.' },
    { title: '발 위치', text: { setup: 1 }, pose: BD_TOP, view: 'side', focus: ['triceps_lat', 'triceps_med', 'trap_lower'], check: '어깨를 귀에서 멀리 내리고 가슴을 폅니다.' },
    { title: '내려가기', text: '숨을 들이마시며 팔꿈치를 뒤로 굽혀 엉덩이를 수직으로 내립니다. 등이 벤치를 스치듯 가까이 지나갑니다.', pose: BD_MID, view: 'side', focus: ['triceps_long', 'triceps_lat', 'delt_ant', 'pec_sternal'], check: '엉덩이가 벤치에서 멀어지지 않습니다.' },
    { title: '최저점', text: { cue: 0 }, pose: BD_BOTTOM, view: 'rear', focus: ['triceps_long', 'triceps_lat', 'triceps_med', 'delt_ant'], check: '팔꿈치가 옆으로 벌어지지 않고 뒤를 향합니다. 어깨 앞이 아프면 덜 내려갑니다.' },
    { title: '밀어 올리기', text: '숨을 내쉬며 손바닥으로 벤치를 눌러 올라옵니다. 다리 힘으로 일어나지 않습니다.', pose: BD_MID, view: 'rear', focus: ['triceps_lat', 'triceps_long', 'triceps_med'] },
    { title: '마무리', text: '팔꿈치를 다 펴 삼두를 조이고, 어깨가 으쓱 올라가지 않게 내린 채 다음 회를 준비합니다.', pose: BD_TOP, view: 'quarter', focus: ['triceps_lat', 'triceps_med', 'triceps_long', 'anconeus'] },
  ],
};

// ───────── 다이아몬드 푸시업 ─────────
const dpArm = (reach: [number, number, number], pole: A2, wrist: number): Arm3 => ({ upper: [0, 0], fore: [0, 0], reach, pole, grip: 207, wrist, fist: 0 });
const dpPose = (torso: number, leg: number, reach: [number, number, number], pole: A2, wrist = 80, o: Partial<Pose3> = {}): Pose3 => sym(torso, dpArm(reach, pole, wrist), { thigh: [leg, 3], shin: [leg, 0], foot: 20 }, { head: -18, ...o });
const DP_TOP = dpPose(109, -71, [0.09, -0.1, 0.56], [-70, 14]);
const DP_MID = dpPose(100, -79, [0.09, -0.1, 0.36], [-70, 12], 56);
const DP_BOTTOM = dpPose(93, -85, [0.09, -0.1, 0.25], [-72, 12], 52);
const DP_KNEE: Pose3 = { ...DP_TOP, torso: 115, legL: { thigh: [-45, 3], shin: [-100, 0] }, legR: { thigh: [-45, 3], shin: [-100, 0] } };
const diamond_pushup: DemoSpec = {
  hint: { gear: [] },
  steps: [
    { title: '다이아몬드 손', text: { setup: 0 }, pose: DP_TOP, view: 'quarter', focus: ['triceps_lat', 'triceps_long', 'pec_sternal', 'serratus'], check: '양손 엄지와 검지 끝이 맞닿아 마름모가 됩니다.' },
    { title: '몸 일직선', text: '배와 엉덩이에 힘을 주어 머리부터 뒤꿈치까지 한 줄로 만듭니다. 숨을 들이마십니다.', pose: DP_TOP, view: 'side', focus: ['rectus_abdominis', 'ext_oblique', 'glute_max', 'serratus'], check: '허리가 처지거나 엉덩이가 솟지 않습니다.' },
    { title: '내려가기', text: '팔꿈치를 옆구리 쪽으로 붙인 채 몸을 한 덩어리로 천천히 내립니다.', pose: DP_MID, view: 'side', focus: ['triceps_long', 'triceps_lat', 'pec_sternal', 'delt_ant'], check: '팔꿈치가 뒤쪽을 향합니다.' },
    { title: '최저점', text: { cue: 0 }, pose: DP_BOTTOM, view: 'rear', focus: ['triceps_long', 'triceps_lat', 'triceps_med', 'pec_sternal', 'delt_ant'], check: '가슴이 손등 가까이 오고 팔꿈치는 옆으로 크게 벌어지지 않습니다.' },
    { title: '밀어 올리기', text: '숨을 내쉬며 손바닥으로 바닥을 밀어 올라옵니다. 팔 뒤쪽과 가슴 안쪽에 힘이 들어갑니다.', pose: DP_MID, view: 'quarter', focus: ['triceps_lat', 'triceps_long', 'triceps_med', 'pec_sternal'] },
    { title: '무릎 대고 하기', text: { setup: 1 }, pose: DP_KNEE, view: 'side', focus: ['triceps_lat', 'triceps_long', 'rectus_abdominis'], check: '무릎을 대도 머리–엉덩이–무릎은 한 줄입니다.' },
  ],
};

// ───────── 덤벨 킥백(오른팔) ─────────
const kbPose = (u: A2, f: A2, o: Partial<Pose3> = {}): Pose3 => ({
  torso: 105,
  head: -20,
  armR: arm(u, f, { grip: 90 }),
  armL: arm([30, 4], [-28, 2], { grip: 180, wrist: 55, fist: 0.1 }),
  legR: { thigh: [-5, 15], shin: [-25, 15] },
  legL: { thigh: [40, 2], shin: [-90, 0], foot: -80 },
  ...o,
});
const KB_BENCH: Gear = { k: 'plank', a: [-0.3, 0.435], b: [0.9, 0.435], width: 0.3, thick: 0.07, leg: true, x: 0.17 };
const db_kickback: DemoSpec = {
  hint: { gear: [KB_BENCH, { k: 'dumbbell', at: 'handR' }] },
  steps: [
    { title: '벤치 짚기', text: { setup: 0 }, pose: kbPose([0, 6], [2, 4]), view: 'quarter', focus: ['erector', 'rectus_abdominis'], check: '등이 바닥과 거의 평행하고 허리가 둥글지 않습니다.' },
    { title: '위팔 올리기', text: { setup: 1 }, pose: kbPose([-75, 6], [2, 4]), view: 'side', focus: ['delt_post', 'lat', 'triceps_long'], check: '위팔이 몸통 옆에 붙어 바닥과 평행하고, 아래팔은 바닥을 향합니다.' },
    { title: '뒤로 펴기', text: '숨을 내쉬며 팔꿈치만 펴 덤벨을 뒤로 보냅니다. 위팔은 그 자리에 둡니다.', pose: kbPose([-75, 6], [-40, 5]), view: 'side', focus: ['triceps_lat', 'triceps_long', 'triceps_med'], check: '위팔이 내려가거나 흔들리지 않습니다.' },
    { title: '일직선에서 멈춤', text: { cue: 0 }, pose: kbPose([-76, 6], [-76, 5]), view: 'rear', focus: ['triceps_lat', 'triceps_long', 'triceps_med', 'anconeus', 'delt_post'], check: '어깨–팔꿈치–손목이 한 줄입니다.' },
    { title: '천천히 굽히기', text: '숨을 들이마시며 아래팔이 바닥을 향할 때까지 천천히 굽힙니다. 덤벨을 던지듯 흔들지 않습니다.', pose: kbPose([-75, 6], [-25, 5]), view: 'side', focus: ['triceps_lat', 'triceps_long', 'triceps_med'] },
    { title: '반대쪽', text: '위팔을 고정한 채 정한 횟수를 채우고, 손과 무릎을 바꿔 반대쪽도 같은 횟수로 합니다.', pose: kbPose([-75, 6], [2, 4]), view: 'back', focus: ['delt_post', 'triceps_long'] },
  ],
};

export const ARMS3D: Record<string, DemoSpec> = {
  curl, db_curl, hammer, preacher, incline_curl, cable_curl, concentration,
  close_grip_bench, pushdown, skull, oh_ext, cable_oh_ext, dips, bench_dip, diamond_pushup, db_kickback,
};
