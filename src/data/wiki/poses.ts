// 자주 쓰는 자세 틀. 각도 규칙은 lib/figure.ts: 0 = 아래, 90 = 앞, 180 = 위, -90 = 뒤.
// 정강이는 무릎→발목 방향이라 무릎이 발보다 앞에 있으면 음수다.
import type { Pose, Prop } from '../../lib/figure';

type Arm = [number, number];
type Leg = [number, number, number?];
type Extra = Partial<Omit<Pose, 'label'>>;

const merge = (base: Omit<Pose, 'label'>, label: string, extra: Extra = {}): Pose => ({
  ...base,
  ...extra,
  label,
  props: [...(base.props ?? []), ...(extra.props ?? [])],
});

/** 서 있는 자세(발이 바닥에) */
export const stand = (label: string, arm: Arm, extra: Extra = {}): Pose => merge({ torso: 180, arm, leg: [0, 0] }, label, extra);

/** 엉덩이 접기: 몸통 각도(180 = 서기, 90 = 수평), 무릎 굽힘 */
export const hinge = (label: string, torso: number, arm: Arm, knee = 15, extra: Extra = {}): Pose =>
  merge({ torso, arm, leg: [knee * 0.6, -knee * 0.4], head: -(180 - torso) * 0.25 }, label, extra);

/** 스쿼트 계열: depth 0(서기)–1(허벅지 평행) */
export const squat = (label: string, depth: number, arm: Arm, extra: Extra = {}): Pose =>
  merge({ torso: 180 - 40 * depth, arm, leg: [82 * depth, -32 * depth], head: -8 * depth }, label, extra);

export const BENCH: Prop = { k: 'bench', x: -62, y: -36, w: 96 };
/** 벤치에 누운 자세(머리 왼쪽, 얼굴 위) */
export const benchLie = (label: string, arm: Arm, extra: Extra = {}): Pose => merge({ hip: [20, -46], torso: -90, arm, leg: [80, -10], props: [BENCH] }, label, extra);

/** 바닥에 누운 자세(머리 왼쪽, 얼굴 위). 무릎 세우기 */
export const floorLie = (label: string, arm: Arm, leg: Leg = [128, -10], extra: Extra = {}): Pose => merge({ hip: [0, -10], torso: -90, arm, leg }, label, extra);

/** 엎드린 자세(머리 오른쪽, 얼굴 아래) */
export const prone = (label: string, hip: [number, number], torso: number, arm: Arm, leg: Leg, extra: Extra = {}): Pose => merge({ hip, torso, arm, leg }, label, extra);

/** 의자·기구에 앉은 자세 */
export const SEAT: Prop = { k: 'bench', x: -22, y: -32, w: 40 };
export const seated = (label: string, arm: Arm, leg: Leg = [90, 0], extra: Extra = {}): Pose => merge({ hip: [0, -42], torso: 180, arm, leg, props: [SEAT] }, label, extra);

/** 앞에서 본 서 있는 자세(옆으로 벌리는 동작) */
export const front = (label: string, arm: Arm, extra: Extra = {}): Pose => merge({ view: 'front', torso: 180, arm, leg: [4, 4] }, label, extra);

/** 철봉·평행봉에 매달린 자세: 엉덩이 좌표를 직접 준다 */
export const hang = (label: string, hip: [number, number], arm: Arm, leg: Leg = [8, -20], extra: Extra = {}): Pose => merge({ hip, torso: 180, arm, leg }, label, extra);

/** 네 발 기기(머리 오른쪽, 얼굴 아래) */
export const allFours = (label: string, extra: Extra = {}): Pose => merge({ torso: 92, arm: [0, 0], leg: [0, -90, 0] }, label, extra);
