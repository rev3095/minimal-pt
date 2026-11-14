// 3D 컷: glutes. 작성 규칙은 docs/MODEL3D_AUTHORING.md
// 문장은 앱이 직접 썼다(절차 DB guides.ts 와 백과 data/wiki/glutes.ts 의 feel·breathing·tips, NSCA 운동 기술의 일반 원칙에 맞춤).
import type { DemoSpec } from '../../lib/body3d/demo';
import type { Gear } from '../../lib/body3d/gear';
import type { Arm3, Leg3, Pose3 } from '../../lib/body3d/solve';

const D = Math.PI / 180;
/** 모델의 허벅지·정강이 길이와, 발바닥을 붙였을 때 발목 높이(m) */
const TH = 0.4119;
const SH = 0.3777;
const ANK = 0.067;

/** 등 윗부분(어깨뼈 자리)이 놓인 곳 [높이, 앞뒤]과 몸통 각도에서 골반·엉덩이 관절 자리를 구한다. 어깨를 받친 채 엉덩이만 오르내리는 종목용 */
function fromBack(torso: number, at: [number, number]) {
  const a = (180 - torso) * D;
  const r = (y: number, z: number): [number, number] => [at[0] + y * Math.cos(a) - z * Math.sin(a), at[1] + y * Math.sin(a) + z * Math.cos(a)];
  // 좌표값(m)이 우연히 Math.LOG10E 와 비슷할 뿐이라 린트 경고를 끈다
  // oxlint-disable-next-line approx-constant
  return { pelvis: r(-0.4343, 0.1143), hip: r(-0.4643, 0.1243) };
}

/** 엉덩이 관절 [높이, 앞뒤]에서 발목 자리까지 닿는 허벅지·정강이 각도(무릎은 몸 앞쪽으로 굽는다) */
function legIK(hip: [number, number], ankle: [number, number], tOut = 0, sOut = 0): Leg3 {
  const l1 = TH * Math.cos(tOut * D);
  const l2 = SH * Math.cos(sOut * D);
  const dy = ankle[0] - hip[0];
  const dz = ankle[1] - hip[1];
  const len = Math.hypot(dy, dz);
  const d = Math.min(len, l1 + l2 - 1e-4);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ny = dy / len;
  const nz = dz / len;
  const ky = hip[0] + a * ny + h * nz;
  const kz = hip[1] + a * nz - h * ny;
  const sag = (y: number, z: number) => Math.round((Math.atan2(z, -y) / D) * 10) / 10;
  return { thigh: [sag(ky - hip[0], kz - hip[1]), tOut], shin: [sag(hip[0] + d * ny - ky, hip[1] + d * nz - kz), sOut] };
}

// ───────── 힙 쓰러스트 ─────────
const HT_AT: [number, number] = [0.4, -0.89];
const htArm: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [0.3, -0.33, 0.2], pole: [-40, 60], grip: 180, fist: 0.9 };
const ht = (torso: number, head: number): Pose3 => {
  const b = fromBack(torso, HT_AT);
  const leg = legIK(b.hip, [ANK, 0], 8, 0);
  return { torso, head, armL: htArm, armR: htArm, legL: leg, legR: leg, hip: [0, b.pelvis[0], b.pelvis[1]], pin: 'hip' };
};
const HT_DOWN = ht(-135, 6);
const HT_MID = ht(-116, 12);
const HT_TOP = ht(-97, 18);
const HT_GEAR: Gear[] = [
  { k: 'box', z0: -1.2, z1: -0.83, top: 0.4, width: 1.2, fit: true },
  { k: 'barbell', at: 'hips' },
];

const hip_thrust: DemoSpec = {
  keys: [HT_DOWN, HT_MID, HT_TOP],
  hint: { gear: HT_GEAR },
  steps: [
    { title: '벤치에 기대기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['rectus_abdominis'], check: '벤치 모서리가 어깨뼈 바로 아래에 닿습니다. 바는 골반이 접히는 자리에 놓입니다.' },
    { title: '발 위치', text: { setup: 1 }, pose: 2, view: 'front', check: '발은 골반 너비로 두고, 올렸을 때 정강이가 바닥과 수직이 되는 자리를 찾습니다.' },
    { title: '바 잡기·숨', text: '양손으로 골반 바깥쪽의 바를 잡아 구르지 않게 합니다. 숨을 들이마시고 갈비뼈를 내려 배에 힘을 줍니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique', 'forearm_flexors'] },
    { title: '뒤꿈치로 밀기', text: '숨을 내쉬며 뒤꿈치로 바닥을 눌러 엉덩이를 들어 올립니다. 어깨뼈 아래는 벤치에 그대로 걸쳐 둡니다.', pose: 3, view: 'side', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'adductor_magnus'], check: '발끝이 아니라 뒤꿈치에 체중이 실립니다.' },
    { title: '맨 위', text: { cue: 0 }, pose: 4, view: 'side', focus: ['glute_max', 'biceps_femoris', 'adductor_magnus'], check: '어깨–엉덩이–무릎이 한 줄이고 정강이가 수직입니다. 시선은 무릎 쪽을 봅니다.' },
    { title: '1초 멈춤', text: { cue: 1 }, pose: 4, view: 'quarter', focus: ['glute_max', 'rectus_abdominis'], check: '허리를 젖혀 더 높이지 않습니다. 엉덩이를 조인 힘으로만 버팁니다.' },
    { title: '내리기', text: '숨을 들이마시며 엉덩이를 천천히 내립니다. 등 각도만 바뀌고 어깨 위치는 벤치에서 밀리지 않습니다.', pose: 3, view: 'rear', focus: ['glute_max', 'biceps_femoris', 'semitendinosus'] },
    { title: '다음 회 준비', text: '엉덩이가 바닥 가까이 내려오면 힘을 풀지 말고 바로 다음 회를 시작합니다. 턱은 계속 당긴 채로 둡니다.', pose: 2, view: 'side', focus: ['glute_max', 'rectus_abdominis'] },
  ],
};

// ───────── 글루트 브릿지 ─────────
const GB_AT: [number, number] = [0, -0.77];
const gbArm: Arm3 = { upper: [84, 14], fore: [89, 8], grip: 180, fist: 0 };
const gbPose = (torso: number, head: number, legL?: Leg3): Pose3 => {
  const b = fromBack(torso, GB_AT);
  const leg = legIK(b.hip, [ANK, 0], 5, 0);
  return { torso, head, armL: gbArm, armR: gbArm, legL: legL ?? leg, legR: leg, hip: [0, b.pelvis[0], b.pelvis[1]], pin: 'hip' };
};
const GB_DOWN = gbPose(-90, 0);
const GB_MID = gbPose(-80, 20);
const GB_TOP = gbPose(-70, 38);
const GB_GEAR: Gear[] = [{ k: 'mat', z0: -1.7, z1: 0.25 }];

const glute_bridge: DemoSpec = {
  keys: [GB_DOWN, GB_MID, GB_TOP],
  hint: { gear: GB_GEAR },
  steps: [
    { title: '눕기', text: { setup: 0 }, pose: 2, view: 'side', check: '발바닥 전체가 바닥에 닿고, 손끝이 뒤꿈치에 닿을 듯한 거리입니다.' },
    { title: '팔·숨', text: '팔은 몸 옆 바닥에 편하게 두고 손바닥으로 바닥을 가볍게 누릅니다. 숨을 들이마시고 배에 힘을 줍니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'ext_oblique'] },
    { title: '뒤꿈치로 밀기', text: '숨을 내쉬며 뒤꿈치로 바닥을 누르고 엉덩이부터 들어 올립니다. 무릎은 골반 너비를 지킵니다.', pose: 3, view: 'side', focus: ['glute_max', 'biceps_femoris', 'semitendinosus'], check: '발끝이 들릴 만큼 뒤꿈치에 체중을 둡니다.' },
    { title: '일직선', text: { cue: 0 }, pose: 4, view: 'side', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'semimembranosus'], check: '어깨–엉덩이–무릎이 한 줄입니다. 그보다 더 높이면 허리가 젖혀집니다.' },
    { title: '엉덩이 조이기', text: '맨 위에서 엉덩이를 꽉 조이고 잠깐 멈춥니다. 갈비뼈는 내린 채 배의 힘을 풀지 않습니다.', pose: 4, view: 'quarter', focus: ['glute_max', 'rectus_abdominis'], check: '무릎이 안으로 모이거나 밖으로 벌어지지 않습니다.' },
    { title: '내리기', text: { cue: 1 }, pose: 3, view: 'rear', focus: ['glute_max', 'biceps_femoris'], check: '숨을 들이마시며 등 위쪽부터 차례로 바닥에 내려놓습니다.' },
  ],
};

// ───────── 한 발 글루트 브릿지(오른발로 디딤) ─────────
const SB_DOWN = gbPose(-90, 0, { thigh: [140, 3], shin: [118, 3], foot: 150 });
const SB_MID = gbPose(-80, 20, { thigh: [127, 3], shin: [112, 3], foot: 150 });
const SB_TOP = gbPose(-70, 38, { thigh: [114, 3], shin: [106, 3], foot: 150 });

const sl_bridge: DemoSpec = {
  keys: [SB_DOWN, SB_MID, SB_TOP],
  hint: { gear: GB_GEAR },
  steps: [
    { title: '한 다리 들기', text: { setup: 0 }, pose: 2, view: 'side', check: '디딘 발은 엉덩이 가까이, 발바닥 전체가 바닥에 닿습니다.' },
    { title: '골반 수평', text: '양쪽 골반뼈가 같은 높이인지 확인하고, 팔은 몸 옆 바닥에 둡니다. 숨을 들이마시고 배에 힘을 줍니다.', pose: 2, view: 'front', focus: ['rectus_abdominis', 'ext_oblique', 'glute_med'], check: '든 다리 쪽 골반이 아래로 처지지 않습니다.' },
    { title: '뒤꿈치로 밀기', text: '숨을 내쉬며 디딘 발 뒤꿈치로 바닥을 누릅니다. 든 다리는 허벅지 높이를 디딘 다리와 맞춘 채 따라 올라갑니다.', pose: 3, view: 'side', focus: ['glute_max', 'biceps_femoris', 'semitendinosus'] },
    { title: '일직선', text: { cue: 0 }, pose: 4, view: 'side', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'glute_med'], check: '어깨–엉덩이–무릎이 한 줄이고 허리는 젖혀지지 않습니다.' },
    { title: '골반 버티기', text: '맨 위에서 디딘 쪽 엉덩이를 조이고 잠깐 멈춥니다. 골반이 한쪽으로 돌거나 기울지 않게 엉덩이 옆으로 버팁니다.', pose: 4, view: 'front', focus: ['glute_max', 'glute_med', 'glute_min', 'ext_oblique'], check: '양쪽 골반뼈가 수평입니다.' },
    { title: '내리기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['glute_max', 'biceps_femoris'], check: '숨을 들이마시며 내립니다. 한쪽을 다 하면 반대쪽도 같은 횟수로 합니다.' },
  ],
};

// ───────── 스모 데드리프트 ─────────
/** 발 너비를 지키도록 허벅지 벌림에 맞춘 정강이 벌림 */
const SM_HALF = 0.3;
const smShinOut = (tOut: number) => Math.round((Math.asin((SM_HALF - TH * Math.sin(tOut * D)) / SH) / D) * 10) / 10;
const smArm = (sag: number): Arm3 => ({ upper: [sag, 2], fore: [sag, 0], grip: 180, fist: 0.95, twist: -25 });
const smLeg = (thigh: number, tOut: number, shin: number): Leg3 => ({ thigh: [thigh, tOut], shin: [shin, smShinOut(tOut)], toeOut: 38 });
const sm = (torso: number, arm: number, thigh: number, tOut: number, shin: number, head: number): Pose3 => ({ torso, head, armL: smArm(arm), armR: smArm(arm), legL: smLeg(thigh, tOut, shin), legR: smLeg(thigh, tOut, shin) });
const SM_STAND = sm(178, 3, 1, 22.3, 0, 0);
const SM_START = sm(128, -8, 80, 42, -6, -22);
const SM_KNEE = sm(140, -8, 50, 36, -3, -14);
const SM_HIGH = sm(162, -3, 18, 27, -1, -5);
const SM_FLOOR: Gear[] = [{ k: 'barbell', at: [0, 0.225, 0.05] }];

const sumo_deadlift: DemoSpec = {
  keys: [SM_STAND, SM_START, SM_KNEE, SM_HIGH],
  hint: { gear: [{ k: 'barbell', at: 'hands' }] },
  steps: [
    { title: '넓은 스탠스', text: { setup: 0 }, pose: 2, view: 'front', gear: SM_FLOOR, check: '정강이가 바에 가깝고, 바가 발 중앙 위에 있습니다.' },
    { title: '바 잡기', text: { setup: 1 }, pose: 3, view: 'front', focus: ['forearm_flexors', 'adductors'], check: '팔이 무릎 안쪽에서 수직으로 내려옵니다.' },
    { title: '가슴 세우기', text: { cue: 0 }, pose: 3, view: 'side', focus: ['glute_med', 'adductor_magnus', 'erector'], check: '엉덩이는 무릎보다 높고 어깨보다 낮습니다. 등은 곧게 폅니다.' },
    { title: '숨·팔 팽팽히', text: '숨을 들이마셔 배에 힘을 주고, 겨드랑이를 조여 팔과 바 사이의 느슨함을 없앱니다. 바는 아직 바닥에 있습니다.', pose: 3, view: 'rear', focus: ['erector', 'lat', 'rectus_abdominis', 'ext_oblique'] },
    { title: '바닥 밀어내기', text: { cue: 1 }, pose: 4, view: 'quarter', focus: ['glute_max', 'adductor_magnus', 'vastus_lat', 'vastus_med', 'rectus_femoris'], check: '엉덩이와 어깨가 같은 속도로 올라오고 무릎이 안으로 모이지 않습니다.' },
    { title: '엉덩이 밀기', text: '바가 무릎을 지나면 엉덩이를 바 쪽으로 밀어 넣습니다. 바는 허벅지를 스치며 올라옵니다.', pose: 5, view: 'side', focus: ['glute_max', 'adductor_magnus', 'biceps_femoris', 'semitendinosus'], check: '바가 몸에서 멀어지지 않습니다.' },
    { title: '잠금', text: '무릎과 엉덩이를 다 펴고 곧게 선 뒤 숨을 내쉽니다. 허리를 뒤로 젖히지 않습니다.', pose: 2, view: 'rear', focus: ['glute_max', 'trap_upper', 'trap_mid', 'forearm_flexors'], check: '귀–어깨–엉덩이가 한 줄입니다.' },
    { title: '내리기', text: '엉덩이를 뒤로 빼며 바를 허벅지에 붙여 내리고, 무릎을 지나면 무릎을 벌리며 굽힙니다.', pose: 4, view: 'front', focus: ['glute_max', 'adductor_magnus', 'biceps_femoris', 'erector'], check: '내릴 때도 무릎은 발끝 방향입니다.' },
    { title: '바닥에 놓기', text: '바를 처음 자리에 내려놓고 멈춥니다. 매 회 숨을 다시 채우고 시작합니다.', pose: 3, view: 'quarter' },
  ],
  checks: [
    { view: 'front', title: '앞에서: 무릎과 팔', items: ['무릎이 발끝과 같은 방향으로 벌어져 있습니다.', '팔은 다리 안쪽에서 곧게 펴져 있습니다.', '바가 수평으로 올라옵니다.'] },
    { view: 'side', title: '옆에서: 등과 바의 길', items: ['등이 곧고 허리가 말리지 않습니다.', '엉덩이만 먼저 솟지 않습니다.', '바가 발 중앙 위에서 수직으로 움직입니다.'] },
  ],
};

// ───────── 백 익스텐션(45도 기구) ─────────
const beArm: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [-0.07, -0.02, 0.15], pole: [-10, 50], grip: 90, fist: 0.3 };
const beLeg: Leg3 = { thigh: [-45, 3], shin: [-45, 0], foot: 45 };
const BE_HIP: [number, number, number] = [0, 0.86, 0.6];
const be = (torso: number, curl: number, head: number): Pose3 => ({ torso, curl, head, armL: beArm, armR: beArm, legL: beLeg, legR: beLeg, hip: BE_HIP, pin: 'hip' });
const BE_UP = be(135, 0, 0);
const BE_MID = be(90, 6, -6);
const BE_DOWN = be(50, 12, -10);
const BE_GEAR: Gear[] = [
  { k: 'plank', a: [0.53, 0.63], b: [0.75, 0.85], width: 0.4, thick: 0.08, leg: true },
  { k: 'platform', at: 'feet', angle: 135, len: 0.3, off: [0, -0.03, 0] },
  { k: 'pad', at: 'ankles', off: [0, 0.05, -0.07], len: 0.4 },
];

const back_ext: DemoSpec = {
  keys: [BE_UP, BE_MID, BE_DOWN],
  hint: { gear: BE_GEAR },
  steps: [
    { title: '기구에 엎드리기', text: { setup: 0 }, pose: 2, view: 'side', focus: ['glute_max', 'erector'], check: '패드가 배를 누르지 않고 골반 아래에 있어 엉덩이 관절이 자유롭게 접힙니다. 뒤꿈치는 발목 패드에 겁니다.' },
    { title: '팔·몸통 고정', text: '팔을 가슴 앞에 모으고 숨을 들이마셔 배에 힘을 줍니다. 머리부터 발목까지 한 줄로 만듭니다.', pose: 2, view: 'quarter', focus: ['rectus_abdominis', 'erector', 'glute_max'] },
    { title: '내려가기', text: '숨을 들이마시며 엉덩이 관절만 접어 상체를 천천히 내립니다. 허리가 아니라 골반이 패드 위에서 접힙니다.', pose: 3, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'glute_max', 'erector'] },
    { title: '최저점', text: { cue: 0 }, pose: 4, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'glute_max'], check: '허벅지 뒤가 늘어나는 곳까지만 내립니다. 등은 살짝 둥글어도 됩니다.' },
    { title: '엉덩이로 올리기', text: '숨을 내쉬며 엉덩이를 조여 골반을 패드 쪽으로 밀어 넣습니다. 튕기지 말고 같은 속도로 올라옵니다.', pose: 3, view: 'rear', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'erector'] },
    { title: '일직선에서 멈춤', text: '몸이 한 줄이 되면 멈춥니다. 그 이상 허리를 젖혀 올리지 않습니다.', pose: 2, view: 'rear', focus: ['glute_max', 'erector', 'multifidus'], check: '귀–어깨–엉덩이–발목이 한 줄입니다.' },
  ],
};

// ───────── 케틀벨 스윙 ─────────
const KB_HALF = 0.14;
const kbShinOut = (tOut: number) => Math.round((Math.asin((KB_HALF - TH * Math.sin(tOut * D)) / SH) / D) * 10) / 10;
const kbArm = (sag: number, out = -15): Arm3 => ({ upper: [sag, out], fore: [sag, out], grip: 180, fist: 0.95 });
const kbLeg = (thigh: number, tOut: number, shin: number): Leg3 => ({ thigh: [thigh, tOut], shin: [shin, kbShinOut(tOut)], toeOut: 12 });
const kb = (torso: number, arm: number, thigh: number, tOut: number, shin: number, head: number): Pose3 => ({ torso, head, armL: kbArm(arm), armR: kbArm(arm), legL: kbLeg(thigh, tOut, shin), legR: kbLeg(thigh, tOut, shin) });
const KB_STAND: Pose3 = { ...kb(180, 0, 1, 10.2, 0, 0), armL: { upper: [0, 8], fore: [5, 6] }, armR: { upper: [0, 8], fore: [5, 6] } };
const KB_GRAB = kb(112, 28, 42, 16, -4, -30);
const KB_HIKE = kb(110, -38, 30, 16, -3, -30);
const KB_DRIVE = kb(152, 15, 12, 12, -2, -8);
const KB_TOP = kb(180, 86, 1, 10.2, 0, 0);
const KB_FALL = kb(158, 40, 10, 12, -2, -6);
const KB_BELL: Gear[] = [{ k: 'kettlebell', at: 'handR', off: [0.05, 0, 0] }];

const kb_swing: DemoSpec = {
  keys: [KB_STAND, KB_GRAB, KB_HIKE, KB_DRIVE, KB_TOP, KB_FALL],
  hint: { gear: KB_BELL },
  steps: [
    { title: '서는 자리', text: { setup: 0 }, pose: 2, view: 'quarter', gear: [{ k: 'kettlebell', at: 'handR', off: [0.27, -0.5, 0.4] }] },
    { title: '손잡이 잡기', text: { setup: 1 }, pose: 3, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'erector', 'lat'], check: '무릎은 조금만 굽히고 엉덩이가 뒤로 빠집니다. 등은 곧고 어깨가 엉덩이보다 높습니다.' },
    { title: '뒤로 보내기', text: '숨을 들이마시며 케틀벨을 다리 사이 뒤쪽으로 끌어 보냅니다. 아래팔이 허벅지 안쪽에 닿을 만큼 깊이 보냅니다.', pose: 4, view: 'side', focus: ['biceps_femoris', 'semitendinosus', 'semimembranosus', 'glute_max', 'lat'], check: '케틀벨이 무릎 아래로 떨어지지 않고 사타구니 가까이 높게 지나갑니다.' },
    { title: '엉덩이 펴기', text: { cue: 0 }, pose: 5, view: 'quarter', focus: ['glute_max', 'biceps_femoris', 'semitendinosus', 'erector'], check: '짧게 숨을 내쉬며 엉덩이를 순간적으로 조입니다.' },
    { title: '가슴 높이', text: '무릎과 엉덩이를 다 펴고 곧게 서면 케틀벨이 가슴 높이까지 저절로 떠오릅니다. 엉덩이와 배를 조여 몸을 널빤지처럼 세웁니다.', pose: 6, view: 'side', focus: ['glute_max', 'rectus_abdominis', 'ext_oblique'], check: '허리를 뒤로 젖히지 않습니다. 어깨에 힘을 주어 더 높이 들지 않습니다.' },
    { title: '떨어지길 기다림', text: { cue: 1 }, pose: 7, view: 'side', focus: ['lat', 'rectus_abdominis', 'forearm_flexors'], check: '팔이 몸통에 닿을 때까지 서 있다가, 그때 엉덩이를 뒤로 뺍니다.' },
    { title: '다시 뒤로', text: '케틀벨이 다리 사이로 들어가면 숨을 들이마시며 엉덩이를 뒤로 접어 받아 냅니다. 이 자세에서 바로 다음 회로 이어집니다.', pose: 4, view: 'rear', focus: ['biceps_femoris', 'semitendinosus', 'glute_max', 'erector'], check: '스쿼트처럼 주저앉지 않습니다. 정강이는 거의 수직입니다.' },
    { title: '내려놓기', text: '마지막 회는 뒤로 보냈다가 앞으로 나오는 케틀벨을 발 앞 바닥에 조용히 내려놓습니다. 등은 끝까지 곧게 둡니다.', pose: 3, view: 'quarter', focus: ['erector', 'biceps_femoris'] },
  ],
};

// ───────── 케이블 킥백(오른 다리) ─────────
const kkArm: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [0.2, -0.22, 0.4], pole: [-10, 30], grip: 180, fist: 0.9 };
const kkStand: Leg3 = { thigh: [10, 2], shin: [-8, 0] };
const kk = (torso: number, thigh: number, shin: number): Pose3 => ({ torso, head: -6, armL: kkArm, armR: kkArm, legL: kkStand, legR: { thigh: [thigh, 2], shin: [shin, 0] }, hip: [0, 0.9, 0], pin: 'ground' });
const KK_START = kk(165, 14, 4);
const KK_MID = kk(162, -10, -18);
const KK_END = kk(160, -30, -38);
const KK_GEAR: Gear[] = [
  { k: 'cable', from: 'ankleR', to: [-0.08, 0.1, 0.85] },
  { k: 'bar', at: [0, 1.0, 0.5], len: 0.5 },
];

const kickback: DemoSpec = {
  keys: [KK_START, KK_MID, KK_END],
  hint: { gear: KK_GEAR },
  steps: [
    { title: '스트랩·자세', text: { setup: 0 }, pose: 2, view: 'side', check: '케이블이 발목에서 낮은 도르래로 팽팽하게 이어집니다.' },
    { title: '디딤 다리·배', text: '디딘 다리 무릎을 살짝 굽히고 배에 힘을 줍니다. 골반이 정면을 향한 채 세트 내내 움직이지 않게 합니다.', pose: 2, view: 'rear', focus: ['glute_med', 'glute_min', 'rectus_abdominis', 'ext_oblique'], check: '양쪽 골반 높이가 같습니다.' },
    { title: '뒤로 밀기', text: '숨을 내쉬며 발뒤꿈치를 뒤로 밀어 냅니다. 다리는 엉덩이 관절에서만 움직이고 상체 각도는 그대로입니다.', pose: 3, view: 'side', focus: ['glute_max', 'biceps_femoris', 'semitendinosus'] },
    { title: '끝에서 멈춤', text: { cue: 0 }, pose: 4, view: 'side', focus: ['glute_max', 'biceps_femoris'], check: '허리가 젖혀지기 전까지만 밉니다. 높이보다 엉덩이가 조이는 느낌이 기준입니다.' },
    { title: '엉덩이 조임', text: '미는 쪽 엉덩이가 단단해지는지 확인합니다. 골반이 바깥으로 열리며 돌아가지 않게 합니다.', pose: 4, view: 'rear', focus: ['glute_max', 'glute_med'], check: '발끝이 바닥을 향하고 무릎이 옆으로 돌아가지 않습니다.' },
    { title: '돌아오기', text: { cue: 1 }, pose: 3, view: 'quarter', focus: ['glute_max'], check: '숨을 들이마시며 무게에 끌려가지 않게 버티며 돌아옵니다. 발은 바닥에 내려놓지 않고 다음 회로 이어집니다.' },
  ],
};

// ───────── 힙 어브덕션 머신 ─────────
const haArm: Arm3 = { upper: [-8, 12], fore: [18, 6], grip: 90, fist: 0.85 };
const HA_HIP_Z = -0.41;
const ha = (out: number, torso = 188): Pose3 => ({ torso, head: torso > 180 ? 6 : -4, armL: haArm, armR: haArm, legL: { thigh: [88, out], shin: [0, 0] }, legR: { thigh: [88, out], shin: [0, 0] }, hip: [0, 0.5, HA_HIP_Z], pin: 'ground' });
const HA_IN = ha(7);
const HA_MID = ha(20);
const HA_OUT = ha(33);
const HA_LEAN = ha(33, 166);
/** 무릎 바깥 패드: 무릎 자리를 따라 좌우로 움직인다 */
const haGear = (out: number): Gear[] => {
  const kx = 0.078 + TH * Math.sin(out * D) + 0.095;
  const kz = HA_HIP_Z + TH * Math.cos(out * D);
  const padOf = (x: number): Gear => ({ k: 'plank', a: [kz - 0.16, 0.47], b: [kz + 0.04, 0.47], width: 0.05, thick: 0.15, x });
  return [{ k: 'box', z0: -0.62, z1: -0.12, top: 0.38, width: 0.44, fit: true }, { k: 'plank', a: [-0.6, 0.36], b: [-0.71, 1.05], width: 0.4, thick: 0.06 }, padOf(kx), padOf(-kx)];
};

const hip_abduction: DemoSpec = {
  keys: [HA_IN, HA_MID, HA_OUT, HA_LEAN],
  hint: { gear: haGear(7) },
  steps: [
    { title: '앉기', text: { setup: 0 }, pose: 2, view: 'quarter', check: '엉덩이를 등받이 끝까지 밀어 넣고, 패드는 무릎 바로 바깥에 닿습니다.' },
    { title: '손잡이·숨', text: '양옆 손잡이를 잡아 엉덩이가 뜨지 않게 하고, 숨을 들이마셔 배에 힘을 줍니다.', pose: 2, view: 'side', focus: ['rectus_abdominis', 'forearm_flexors'] },
    { title: '벌리기', text: '숨을 내쉬며 무릎으로 패드를 바깥으로 밉니다. 발이 아니라 무릎 바깥으로 민다고 생각합니다.', pose: 3, view: 'front', gear: haGear(20), focus: ['glute_med', 'glute_min', 'tfl'] },
    { title: '끝에서 멈춤', text: { cue: 0 }, pose: 4, view: 'front', gear: haGear(33), focus: ['glute_med', 'glute_min', 'glute_max', 'tfl'], check: '튕기지 않고 엉덩이 옆 위쪽이 조이는 곳에서 멈춥니다.' },
    { title: '천천히 모으기', text: '숨을 들이마시며 무게를 버티면서 무릎을 모읍니다. 추가 툭 떨어지기 전에 다음 회를 시작합니다.', pose: 3, view: 'quarter', gear: haGear(20), focus: ['glute_med', 'glute_min'] },
    { title: '숙여서 하기', text: { cue: 1 }, pose: 5, view: 'side', gear: haGear(33), focus: ['glute_max', 'glute_med'], check: '등은 곧게 편 채 엉덩이 관절에서 숙입니다.' },
  ],
};

// ───────── 옆으로 다리 들기(오른 다리) ─────────
const shArmL: Arm3 = { upper: [0, 0], fore: [0, 0], reach: [0.4, -0.32, 0.12], pole: [-30, 40], grip: 180, fist: 0.7 };
const shArmR: Arm3 = { upper: [-25, 30], fore: [45, -55], grip: 180, fist: 0.2 };
const sh = (out: number, side = 0): Pose3 => ({ torso: 180, side, armL: shArmL, armR: shArmR, legL: { thigh: [0, 3], shin: [0, 3], toeOut: 5 }, legR: { thigh: [0, out], shin: [0, out], toeOut: 0 }, hip: [0, 0.9, 0], pin: 'ground' });
const SH_START = sh(4);
const SH_MID = sh(20);
const SH_UP = sh(35);
const SH_GEAR: Gear[] = [
  { k: 'plank', a: [0.05, 0.45], b: [0.05, 0.95], width: 0.4, thick: 0.03, x: 0.58 },
  { k: 'plank', a: [0.05, 0.45], b: [0.45, 0.45], width: 0.4, thick: 0.04, x: 0.58, leg: true },
];

const side_hip_raise: DemoSpec = {
  keys: [SH_START, SH_MID, SH_UP],
  hint: { gear: SH_GEAR },
  steps: [
    { title: '의자 잡고 서기', text: { setup: 0 }, pose: 2, view: 'front', check: '의자에 기대지 않고 손은 균형만 잡습니다.' },
    { title: '골반 수평', text: '디딘 다리 무릎을 살짝 풀고 배에 힘을 줍니다. 양쪽 골반 높이를 맞추고 발끝은 정면을 향합니다.', pose: 2, view: 'back', focus: ['glute_med', 'glute_min', 'ext_oblique'], check: '디딘 쪽 엉덩이 옆이 골반을 받치고 있습니다.' },
    { title: '옆으로 들기', text: '숨을 내쉬며 뒤꿈치가 이끌듯 다리를 옆으로 듭니다. 상체는 곧게 세운 그대로입니다.', pose: 3, view: 'front', focus: ['glute_med', 'glute_min', 'tfl'] },
    { title: '끝 자세', text: { cue: 0 }, pose: 4, view: 'back', focus: ['glute_med', 'glute_min', 'tfl'], check: '상체가 반대쪽으로 기울기 시작하면 거기가 끝입니다. 더 높이 들지 않습니다.' },
    { title: '발끝은 정면', text: '든 다리의 발끝과 무릎이 계속 정면을 향하게 합니다. 발끝이 위로 돌아가면 엉덩이 옆 대신 허벅지 앞이 일합니다.', pose: 4, view: 'quarter', focus: ['glute_med', 'glute_min'], check: '든 발의 안쪽 날이 바닥과 나란합니다.' },
    { title: '천천히 내리기', text: '숨을 들이마시며 다리를 천천히 내리고, 발이 바닥에 닿기 직전에 다시 듭니다. 한쪽을 마치면 반대쪽도 같은 횟수로 합니다.', pose: 3, view: 'front', focus: ['glute_med', 'glute_min'] },
  ],
};

export const GLUTES3D: Record<string, DemoSpec> = { hip_thrust, glute_bridge, sl_bridge, sumo_deadlift, back_ext, kb_swing, kickback, hip_abduction, side_hip_raise };
