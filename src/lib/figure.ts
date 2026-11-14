// 운동 백과의 자세 그림. 관절 각도로 옆모습 사람을 계산해 흑백 SVG로 그린다(사진·외부 이미지 없음).
// 각도는 도(°) 단위의 절대 각도: 0 = 아래, 90 = 앞(오른쪽), 180 = 위, -90 = 뒤(왼쪽).
// 사람은 항상 오른쪽을 본다. 누운 자세도 서 있는 자세를 돌린 것으로 본다(거울상 없음).
import type { Muscle } from './types';

export type Pt = [number, number];

/** 그림에 놓는 기구. at은 몸의 기준점 이름이나 좌표 */
export type Anchor = 'hand' | 'hand2' | 'back' | 'front' | 'hip' | 'knee' | 'ankle' | 'chest' | 'head' | Pt;
export type Prop =
  | { k: 'barbell' | 'dumbbell' | 'kettlebell' | 'plate' | 'pad'; at: Anchor; dx?: number; dy?: number }
  /** 벤치·상자: 윗면 왼쪽 끝 x, 윗면 높이 y(바닥 0, 위가 음수), 너비 */
  | { k: 'bench'; x: number; y: number; w: number }
  /** 기울어진 등받이: 아래 끝점에서 각도·길이로 */
  | { k: 'incline'; at: Pt; angle: number; len: number }
  /** 철봉·평행봉 손잡이 */
  | { k: 'bar'; at: Anchor; dx?: number; dy?: number }
  /** 케이블: 손에서 도르래까지 */
  | { k: 'cable'; from: Anchor; to: Pt }
  | { k: 'wall'; x: number }
  | { k: 'line'; from: Pt; to: Pt }
  /** 발판: 기준점을 지나는 판(각도·길이). dx·dy로 띄움 */
  | { k: 'platform'; at: Anchor; angle: number; len: number; dx?: number; dy?: number }
  /** 기준점에서 바닥까지 세운 기둥(랙·스미스 머신) */
  | { k: 'post'; at: Anchor; dx?: number };

export interface Pose {
  /** 동작 이름(그림 아래 표시): "시작", "내린 자세" */
  label: string;
  /**
   * front: 앞에서 본 모습(옆으로 벌리는 동작용). 각도는 오른팔·오른다리 기준(0 = 아래, 90 = 바깥, 180 = 위)이고
   * 왼쪽은 거울처럼 같은 각도로 그린다. 몸통 각도는 옆모습과 같다(180 = 서기).
   */
  view?: 'side' | 'front';
  /** 엉덩이 좌표(바닥 y=0, 위는 음수). 없으면 발이 바닥에 닿게 자동으로 놓는다 */
  hip?: Pt;
  torso: number;
  /** 머리 기울기(몸통 기준 상대 각도). 앞으로 숙이면 +, 기본 0 */
  head?: number;
  /** 가까운 팔 [위팔, 아래팔] */
  arm: [number, number];
  /** 먼 팔. 없으면 가까운 팔과 같다 */
  arm2?: [number, number];
  /** 가까운 다리 [허벅지, 정강이, 발(선택)] */
  leg: [number, number, number?];
  leg2?: [number, number, number?];
  /** 어깨를 몸통 방향으로 올린 정도(슈러그) */
  shrug?: number;
  props?: Prop[];
}

export const LEN = { torso: 50, neck: 7, head: 9, upper: 28, fore: 26, thigh: 40, shin: 38, foot: 12 };
export const WIDTH = { torso: 20, upper: 11, fore: 10, thigh: 13, shin: 11 };

const rad = (deg: number) => (deg * Math.PI) / 180;
export const dir = (deg: number): Pt => [Math.sin(rad(deg)), Math.cos(rad(deg))];
const add = (a: Pt, d: Pt, l: number): Pt => [a[0] + d[0] * l, a[1] + d[1] * l];

export interface Limb {
  pts: Pt[];
  /** 각 마디 [시작, 끝, 굵기] */
  segs: { a: Pt; b: Pt; w: number; name: SegName }[];
}
export type SegName = 'torso' | 'upper' | 'fore' | 'thigh' | 'shin' | 'foot';

export interface Skeleton {
  hip: Pt;
  neck: Pt;
  headC: Pt;
  arm: Limb;
  arm2: Limb | null;
  leg: Limb;
  leg2: Limb | null;
  torsoSeg: { a: Pt; b: Pt; w: number; name: SegName };
  /** 앞모습이면 arm2·leg2는 반대쪽 팔·다리(옅게 그리지 않음) */
  front?: boolean;
}

const footAngle = (shin: number, foot?: number) => foot ?? (Math.abs(shin) < 70 ? 90 : shin + 90);

function legOf(hip: Pt, [t, s, f]: [number, number, number?]): Limb {
  const knee = add(hip, dir(t), LEN.thigh);
  const ankle = add(knee, dir(s), LEN.shin);
  const toe = add(ankle, dir(footAngle(s, f)), LEN.foot);
  return {
    pts: [hip, knee, ankle, toe],
    segs: [
      { a: hip, b: knee, w: WIDTH.thigh, name: 'thigh' },
      { a: knee, b: ankle, w: WIDTH.shin, name: 'shin' },
      { a: ankle, b: toe, w: 7, name: 'foot' },
    ],
  };
}

function armOf(shoulder: Pt, [u, f]: [number, number]): Limb {
  const elbow = add(shoulder, dir(u), LEN.upper);
  const hand = add(elbow, dir(f), LEN.fore);
  return {
    pts: [shoulder, elbow, hand],
    segs: [
      { a: shoulder, b: elbow, w: WIDTH.upper, name: 'upper' },
      { a: elbow, b: hand, w: WIDTH.fore, name: 'fore' },
    ],
  };
}

const same = (a?: number[], b?: number[]) => !a || !b || a.every((x, i) => Math.abs(x - (b[i] ?? x)) < 0.5);

function frontSkeleton(p: Pose, hip: Pt): Skeleton {
  const td = dir(p.torso);
  const n: Pt = [-td[1], td[0]];
  const off = (q: Pt, k: number): Pt => [q[0] + n[0] * k, q[1] + n[1] * k];
  const neck = add(hip, td, LEN.torso);
  const sh = add(hip, td, LEN.torso - 5 + (p.shrug ?? 0));
  const tilt = p.torso - 180;
  const headC = add(neck, dir(p.torso + (p.head ?? 0)), LEN.neck + LEN.head);
  const a2 = p.arm2 ?? p.arm;
  const l2 = p.leg2 ?? p.leg;
  return {
    hip,
    neck,
    headC,
    arm: armOf(off(sh, 15), [p.arm[0] + tilt, p.arm[1] + tilt]),
    arm2: armOf(off(sh, -15), [-a2[0] + tilt, -a2[1] + tilt]),
    leg: legOf(off(hip, 7), [p.leg[0] + tilt, p.leg[1] + tilt, (p.leg[2] ?? 70) + tilt]),
    leg2: legOf(off(hip, -7), [-l2[0] + tilt, -l2[1] + tilt, -(l2[2] ?? 70) + tilt]),
    torsoSeg: { a: hip, b: neck, w: 28, name: 'torso' },
    front: true,
  };
}

export function skeleton(p: Pose): Skeleton {
  if (p.view === 'front') {
    if (p.hip) return frontSkeleton(p, p.hip);
    const s = frontSkeleton(p, [0, 0]);
    const low = [...s.leg.pts.slice(1), ...s.leg2!.pts.slice(1), s.arm.pts[2], s.arm2!.pts[2]];
    return frontSkeleton(p, [0, -Math.max(...low.map((q) => q[1])) - 4]);
  }
  const build = (hip: Pt) => {
    const td = dir(p.torso);
    const neck = add(hip, td, LEN.torso);
    // 어깨는 목보다 조금 아래
    const shoulder = add(hip, td, LEN.torso - 6 + (p.shrug ?? 0));
    const headC = add(neck, dir(p.torso + (p.head ?? 0)), LEN.neck + LEN.head);
    return {
      hip,
      neck,
      headC,
      arm: armOf(shoulder, p.arm),
      arm2: p.arm2 && !same(p.arm2, p.arm) ? armOf(shoulder, p.arm2) : null,
      leg: legOf(hip, p.leg),
      leg2: p.leg2 && !same(p.leg2 as number[], p.leg as number[]) ? legOf(hip, p.leg2) : null,
      torsoSeg: { a: hip, b: neck, w: WIDTH.torso, name: 'torso' as const },
    };
  };
  if (p.hip) return build(p.hip);
  // 몸의 가장 낮은 지점(발·무릎·손)이 바닥(y=0)에 닿게, 가까운 발목을 x=0에
  const s = build([0, 0]);
  const low = [...s.leg.pts.slice(1), ...(s.leg2?.pts.slice(1) ?? []), s.arm.pts[2], ...(s.arm2 ? [s.arm2.pts[2]] : [])];
  const lowest = Math.max(...low.map((q) => q[1]));
  return build([-s.leg.pts[2][0], -lowest - 4]);
}

/** 마디 위의 한 점: t(0–1) 위치에서 옆(+1 = 진행 방향의 왼쪽 법선)으로 off만큼 */
export function onSeg(a: Pt, b: Pt, t: number, side: number, off: number): Pt {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const n: Pt = [-dy / l, dx / l];
  return [a[0] + dx * t + n[0] * side * off, a[1] + dy * t + n[1] * side * off];
}

export function anchorPoint(s: Skeleton, at: Anchor): Pt {
  if (Array.isArray(at)) return at;
  const t = s.torsoSeg;
  switch (at) {
    case 'hand':
      return s.arm.pts[2];
    case 'hand2':
      return (s.arm2 ?? s.arm).pts[2];
    case 'back':
      return onSeg(t.a, t.b, 0.86, -1, 12);
    case 'front':
      return onSeg(t.a, t.b, 0.9, 1, 13);
    case 'chest':
      return onSeg(t.a, t.b, 0.75, 1, 14);
    case 'hip':
      return onSeg(t.a, t.b, 0.02, 1, 15);
    case 'knee':
      return s.leg.pts[1];
    case 'ankle':
      return s.leg.pts[2];
    case 'head':
      return s.headC;
  }
}

/** 근육 표시 위치: 어느 마디의 어디쯤, 앞(+)·뒤(-) 어느 쪽 */
interface Mark {
  seg: SegName;
  t: number;
  span: number;
  side: number;
  off: number;
  ry: number;
}
export const MARKS: Record<Muscle, Mark[]> = {
  chest: [{ seg: 'torso', t: 0.76, span: 0.3, side: 1, off: 4, ry: 4.5 }],
  back: [{ seg: 'torso', t: 0.62, span: 0.55, side: -1, off: 4, ry: 4.5 }],
  shoulders: [{ seg: 'upper', t: 0.14, span: 0.34, side: 0, off: 0, ry: 4 }],
  core: [{ seg: 'torso', t: 0.32, span: 0.38, side: 1, off: 4, ry: 4 }],
  biceps: [{ seg: 'upper', t: 0.58, span: 0.5, side: -1, off: 1.2, ry: 2.8 }],
  triceps: [{ seg: 'upper', t: 0.58, span: 0.5, side: 1, off: 1.2, ry: 2.8 }],
  quads: [{ seg: 'thigh', t: 0.52, span: 0.62, side: -1, off: 1.8, ry: 3.4 }],
  hamstrings: [{ seg: 'thigh', t: 0.55, span: 0.6, side: 1, off: 1.8, ry: 3.4 }],
  glutes: [{ seg: 'thigh', t: 0.06, span: 0.3, side: 1, off: 3, ry: 4.5 }],
  calves: [{ seg: 'shin', t: 0.3, span: 0.42, side: 1, off: 1.5, ry: 3.2 }],
};

export interface Ellipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
}

/** 앞모습 근육 표시. 팔·다리는 양쪽에 같은 표시를 한다 */
const FRONT_MARKS: Record<Muscle, Mark[]> = {
  chest: [
    { seg: 'torso', t: 0.78, span: 0.22, side: 1, off: 6, ry: 5 },
    { seg: 'torso', t: 0.78, span: 0.22, side: -1, off: 6, ry: 5 },
  ],
  back: [
    { seg: 'torso', t: 0.6, span: 0.4, side: 1, off: 10, ry: 3 },
    { seg: 'torso', t: 0.6, span: 0.4, side: -1, off: 10, ry: 3 },
  ],
  core: [{ seg: 'torso', t: 0.35, span: 0.4, side: 0, off: 0, ry: 6 }],
  shoulders: [{ seg: 'upper', t: 0.14, span: 0.34, side: 0, off: 0, ry: 4.5 }],
  biceps: [{ seg: 'upper', t: 0.58, span: 0.5, side: 0, off: 0, ry: 3 }],
  triceps: [{ seg: 'upper', t: 0.58, span: 0.5, side: 0, off: 0, ry: 3 }],
  quads: [{ seg: 'thigh', t: 0.5, span: 0.6, side: 0, off: 0, ry: 4 }],
  hamstrings: [{ seg: 'thigh', t: 0.5, span: 0.6, side: 0, off: 0, ry: 4 }],
  glutes: [{ seg: 'thigh', t: 0.05, span: 0.3, side: 0, off: 0, ry: 5 }],
  calves: [{ seg: 'shin', t: 0.3, span: 0.4, side: 0, off: 0, ry: 3.5 }],
};

export function markEllipses(s: Skeleton, m: Muscle): Ellipse[] {
  if (s.front) {
    const pairs = { torso: [s.torsoSeg], upper: [s.arm.segs[0], s.arm2!.segs[0]], fore: [s.arm.segs[1], s.arm2!.segs[1]], thigh: [s.leg.segs[0], s.leg2!.segs[0]], shin: [s.leg.segs[1], s.leg2!.segs[1]], foot: [s.leg.segs[2]] };
    return FRONT_MARKS[m].flatMap((k) => pairs[k.seg].map((g) => ellipseOn(g, k)));
  }
  const segs = { torso: s.torsoSeg, upper: s.arm.segs[0], fore: s.arm.segs[1], thigh: s.leg.segs[0], shin: s.leg.segs[1], foot: s.leg.segs[2] };
  return MARKS[m].map((k) => ellipseOn(segs[k.seg], k));
}

function ellipseOn(g: { a: Pt; b: Pt }, k: Mark): Ellipse {
  const [cx, cy] = onSeg(g.a, g.b, k.t, k.side, k.off);
  const len = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]);
  const rot = (Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]) * 180) / Math.PI;
  return { cx, cy, rx: (len * k.span) / 2, ry: k.ry, rot };
}

/** 그림 전체를 담는 상자. 시작·끝 그림이 같은 축척이 되도록 모든 자세를 한꺼번에 잰다 */
export function bounds(poses: Pose[]): { x: number; y: number; w: number; h: number } {
  const xs: number[] = [];
  const ys: number[] = [];
  const put = (q: Pt, r = 0) => {
    xs.push(q[0] - r, q[0] + r);
    ys.push(q[1] - r, q[1] + r);
  };
  for (const p of poses) {
    const s = skeleton(p);
    put(s.headC, LEN.head + 2);
    for (const l of [s.arm, s.arm2, s.leg, s.leg2]) l?.pts.forEach((q) => put(q, 7));
    put(s.hip, 11);
    put(s.neck, 11);
    for (const pr of p.props ?? []) {
      if (pr.k === 'bench') {
        put([pr.x, pr.y]);
        put([pr.x + pr.w, 0]);
      } else if (pr.k === 'incline') {
        put(pr.at);
        put([pr.at[0] + dir(pr.angle)[0] * pr.len, pr.at[1] + dir(pr.angle)[1] * pr.len], 4);
      } else if (pr.k === 'cable') {
        put(pr.to, 5);
      } else if (pr.k === 'wall') {
        put([pr.x, 0]);
      } else if (pr.k === 'line') {
        put(pr.from, 2);
        put(pr.to, 2);
      } else if (pr.k === 'post') {
        const q = anchorPoint(s, pr.at);
        put([q[0] + (pr.dx ?? 0), q[1]], 2);
      } else if (pr.k === 'platform') {
        const q = anchorPoint(s, pr.at);
        const d = dir(pr.angle);
        put([q[0] + (pr.dx ?? 0) + (d[0] * pr.len) / 2, q[1] + (pr.dy ?? 0) + (d[1] * pr.len) / 2], 2);
        put([q[0] + (pr.dx ?? 0) - (d[0] * pr.len) / 2, q[1] + (pr.dy ?? 0) - (d[1] * pr.len) / 2], 2);
      } else {
        const q = anchorPoint(s, pr.at);
        if (pr.k === 'barbell' && s.front) {
          put([q[0] + 30, q[1] + 13]);
          put([(s.arm2 ?? s.arm).pts[2][0] - 30, q[1] - 13]);
        } else put([q[0] + (pr.dx ?? 0), q[1] + (pr.dy ?? 0)], pr.k === 'barbell' || pr.k === 'plate' ? 15 : 8);
      }
    }
  }
  ys.push(4);
  const pad = 8;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
}
