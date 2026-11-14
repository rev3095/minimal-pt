// 백과의 옆모습(2D) 자세를 3D 자세로 옮긴다. 옆에서 본 각도는 그대로 쓰고, 2D에 없는 좌우 벌림·그립은 hint 로 준다.
import type { Anchor, Pose, Prop } from '../figure';
import type { Gear, Spot } from './gear';
import { footAngle as foot2d, type Arm3, type Leg3, type Pose3 } from './solve';

/** 2D 그림 단위 → m (그림의 다리 길이 82 ≈ 모델의 엉덩이 높이 0.86m) */
export const K = 0.0105;

export interface Hint3 {
  /** 위팔·아래팔을 옆으로 벌린 각도 */
  armOut?: number;
  foreOut?: number;
  /** 아래팔 돌림: 0 언더그립, 90 중립, 180 오버그립 */
  grip?: number;
  fist?: number;
  wrist?: number;
  /** 팔을 폈을 때 위팔 돌림 */
  armTwist?: number;
  /** 허벅지·정강이를 옆으로 벌린 각도 */
  stance?: number;
  shinOut?: number;
  toeOut?: number;
  /** 바벨 원판 크기 */
  bar?: 'big' | 'small' | 'none';
  /** 2D 기구 대신 쓸 기구 */
  gear?: Gear[];
  /** 2D 기구에 더할 기구 */
  addGear?: Gear[];
  curl?: number;
  yaw?: number;
  roll?: number;
}

const spotOf = (at: Anchor, both: boolean): Spot => {
  if (Array.isArray(at)) return [0, -at[1] * K, at[0] * K];
  switch (at) {
    case 'hand':
      return both ? 'hands' : 'handR';
    case 'hand2':
      return 'handL';
    case 'back':
      return 'back';
    case 'front':
      return 'front';
    case 'hip':
      return 'hips';
    case 'knee':
      return 'knees';
    case 'ankle':
      return 'ankles';
    case 'chest':
      return 'chest';
    case 'head':
      return 'head';
  }
};

const offOf = (p: { dx?: number; dy?: number }): [number, number, number] | undefined => (p.dx || p.dy ? [0, -(p.dy ?? 0) * K, (p.dx ?? 0) * K] : undefined);

/** 2D 기구 → 3D 기구 */
export function gearFrom2D(props: Prop[], both: boolean, h: Hint3 = {}): Gear[] {
  const out: Gear[] = [];
  for (const p of props) {
    switch (p.k) {
      case 'barbell':
        out.push({ k: 'barbell', at: spotOf(p.at, true), size: h.bar, off: offOf(p) });
        break;
      case 'dumbbell':
      case 'kettlebell': {
        if (p.at === 'chest' || p.at === 'front') out.push({ k: p.k, at: 'goblet' });
        else if (p.at === 'hand2') out.push({ k: p.k, at: 'handL', off: offOf(p) });
        else if (both) out.push({ k: p.k, at: 'handR', off: offOf(p) }, { k: p.k, at: 'handL', off: offOf(p) });
        else out.push({ k: p.k, at: 'handR', off: offOf(p) });
        break;
      }
      case 'plate':
        out.push({ k: 'plate', at: spotOf(p.at, both), off: offOf(p) });
        break;
      case 'pad':
        out.push({ k: 'pad', at: spotOf(p.at, true), off: offOf(p) });
        break;
      case 'bar':
        out.push({ k: 'bar', at: spotOf(p.at, true), off: offOf(p) });
        break;
      case 'bench':
        out.push({ k: 'box', z0: p.x * K, z1: (p.x + p.w) * K, top: -p.y * K, fit: true });
        break;
      case 'incline': {
        const r = (p.angle * Math.PI) / 180;
        out.push({ k: 'plank', a: [p.at[0] * K, -p.at[1] * K], b: [(p.at[0] + Math.sin(r) * p.len) * K, -(p.at[1] + Math.cos(r) * p.len) * K], leg: true });
        break;
      }
      case 'line':
        out.push({ k: 'plank', a: [p.from[0] * K, -p.from[1] * K], b: [p.to[0] * K, -p.to[1] * K], width: 0.42, thick: 0.035 });
        break;
      case 'platform':
        out.push({ k: 'platform', at: spotOf(p.at, true), angle: p.angle, len: p.len * K, off: offOf(p) });
        break;
      case 'cable': {
        const from = spotOf(p.from, both);
        out.push({ k: 'cable', from, to: [from === 'handR' ? -0.2 : from === 'handL' ? 0.2 : 0, -p.to[1] * K, p.to[0] * K] });
        break;
      }
      case 'wall':
        out.push({ k: 'wall', z: p.x * K });
        break;
      case 'post':
        out.push({ k: 'rack', at: spotOf(p.at, true), dz: (p.dx ?? 0) * K });
        break;
    }
  }
  return out;
}

/** 2D 자세 → 3D 자세와 기구 */
export function poseFrom2D(p: Pose, h: Hint3 = {}): { pose: Pose3; gear: Gear[] } {
  const front = p.view === 'front';
  const a2 = p.arm2 ?? p.arm;
  const l2 = p.leg2 ?? p.leg;
  const both = front || !p.arm2 || (p.arm2[0] === p.arm[0] && p.arm2[1] === p.arm[1]);
  const props = p.props ?? [];
  const holding = props.some((x) => (x.k === 'barbell' || x.k === 'dumbbell' || x.k === 'kettlebell' || x.k === 'bar' || x.k === 'cable' || x.k === 'plate') && ('at' in x ? x.at === 'hand' || x.at === 'hand2' : x.from === 'hand'));
  const bar = props.some((x) => (x.k === 'barbell' || x.k === 'bar') && x.at === 'hand');
  const grip = h.grip ?? (bar ? 180 : 90);
  const fist = h.fist ?? (holding ? 0.85 : 0.2);
  const armOut = h.armOut ?? 7;
  const foreOut = h.foreOut ?? armOut;
  const arm = (a: [number, number]): Arm3 =>
    front ? { upper: [0, a[0]], fore: [0, a[1]], grip, fist, wrist: h.wrist, twist: h.armTwist } : { upper: [a[0], armOut], fore: [a[1], foreOut], grip, fist, wrist: h.wrist, twist: h.armTwist };
  const stance = h.stance ?? 3;
  const leg = (l: [number, number, number?]): Leg3 =>
    front ? { thigh: [0, l[0]], shin: [0, l[1]], toeOut: h.toeOut ?? Math.min(35, Math.max(0, l[0])) } : { thigh: [l[0], stance], shin: [l[1], h.shinOut ?? 0], foot: foot2d(l[1], l[2]), toeOut: h.toeOut };
  const tilt = p.torso - 180;
  const pose: Pose3 = {
    torso: front ? 180 : p.torso,
    side: front ? -tilt : 0,
    head: p.head ?? 0,
    shrug: (p.shrug ?? 0) * 4,
    curl: h.curl,
    yaw: h.yaw,
    roll: h.roll,
    armR: arm(p.arm),
    armL: arm(a2),
    legR: leg(p.leg),
    legL: leg(l2),
    hip: p.hip ? [0, -p.hip[1] * K, p.hip[0] * K] : undefined,
  };
  const gear = h.gear ?? [...gearFrom2D(props, both, h), ...(h.addGear ?? [])];
  return { pose, gear };
}
