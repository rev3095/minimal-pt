// 3D 자세 계산. 자세(Pose3: 몸통·팔·다리의 방향 각도)를 받아 뼈마다 회전·위치를 낸다.
// 좌표: Y 위, +Z 앞(사람이 보는 쪽), +X 사람의 왼쪽, 단위 m.
// 각도 규칙은 2D 그림(lib/figure.ts)과 같다: 0 = 아래, 90 = 앞, 180 = 위, -90 = 뒤. 둘째 값 out 은 바깥(옆)으로 벌린 각도.
import { Matrix4, Quaternion, Vector3 } from 'three';

export type Ang2 = [sag: number, out?: number];

export interface Arm3 {
  upper: Ang2;
  fore: Ang2;
  /** 아래팔 돌림: 0 = 손바닥이 팔 접히는 쪽(언더그립), 90 = 중립(해머), 180 = 오버그립. 기본 90 */
  grip?: number;
  /** 손목 젖힘(+) / 굽힘(-) */
  wrist?: number;
  /** 손가락 쥠 0–1. 기본 0.2 */
  fist?: number;
  /** 팔을 편 자세에서 위팔 돌림(+ 바깥 돌림) */
  twist?: number;
  /** 손목이 닿을 곳 [바깥, 위, 앞] (가슴 관절 기준, m). 주면 upper·fore 대신 이 자리에 손목이 가게 팔을 편다 */
  reach?: [number, number, number];
  /** reach 를 쓸 때 팔꿈치가 향하는 쪽. 기본 [-25, 40](아래·뒤·바깥) */
  pole?: Ang2;
}

export interface Leg3 {
  thigh: Ang2;
  shin: Ang2;
  /** 발끝 방향(옆에서 본 각도). 없으면 정강이에서 정한다 */
  foot?: number;
  /** 다리를 편 자세에서 발끝 벌림(+ 바깥) */
  toeOut?: number;
}

export interface Pose3 {
  /** 몸통(엉덩이→목) 방향. 180 = 서기, 90 = 앞으로 수평, -90 = 누워서 머리가 뒤 */
  torso: number;
  /** 척추 말기(+ 굽힘, - 젖힘) */
  curl?: number;
  /** 옆으로 기울임(+ 왼쪽) */
  side?: number;
  /** 가슴 돌림(+ 왼쪽으로) */
  twist?: number;
  /** 몸 전체를 세로축으로 돌림 */
  yaw?: number;
  /** 몸 전체를 몸통 축으로 굴림(옆으로 눕기) */
  roll?: number;
  /** 고개 숙임(+) */
  head?: number;
  headTurn?: number;
  /** 어깨 으쓱(도) */
  shrug?: number;
  armL: Arm3;
  armR: Arm3;
  legL: Leg3;
  legR: Leg3;
  /** 엉덩이(골반) 위치를 직접 줌 [왼쪽, 위, 앞] */
  hip?: [number, number, number];
  /** 바닥에 놓는 방법. ground(기본): 가장 낮은 점이 바닥, hip: hip 좌표 그대로 */
  pin?: 'ground' | 'hip';
}

export interface Region {
  i: number;
  key: string;
  side: 'L' | 'R' | 'C';
  kind: 'muscle' | 'bone' | 'teeth';
  name: string;
}

export interface BodyMeta {
  texWidth: number;
  bones: string[];
  joints: Record<string, [number, number, number]>;
  probes: Record<string, { bone: string; p: [number, number, number] }>;
  regions: Region[];
  license: string;
}

export interface Solved {
  /** 뼈 이름 → 회전, 관절 위치 */
  rot: Record<string, Quaternion>;
  pos: Record<string, Vector3>;
  /** 기준점(관절·겉면) 세계 좌표 */
  pt: Record<string, Vector3>;
  /** 몸 전체 방향(기구 놓을 때 씀) */
  root: Quaternion;
}

const D = Math.PI / 180;
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const v = (a: readonly number[]) => new Vector3(a[0], a[1], a[2]);
const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const qAxis = (axis: Vector3, deg: number) => new Quaternion().setFromAxisAngle(axis, deg * D);
const perp = (a: Vector3, along: Vector3) => a.clone().addScaledVector(along, -a.dot(along));

/** along(마디 방향)과 앞쪽 힌트로 만든 틀의 회전 */
function frame(along: Vector3, hint: Vector3): Quaternion {
  const y = along.clone().normalize();
  let z = perp(hint, y);
  if (z.lengthSq() < 1e-8) z = perp(Math.abs(y.y) < 0.9 ? Y : Z, y);
  z.normalize();
  const x = new Vector3().crossVectors(y, z);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}

/** 옆에서 본 각도 + 벌림 → 방향(side: 왼쪽 +1, 오른쪽 -1) */
export function dirOf([sag, out = 0]: Ang2, side: number): Vector3 {
  const s = sag * D;
  const o = out * D;
  return new Vector3(Math.sin(o) * side, -Math.cos(s) * Math.cos(o), Math.sin(s) * Math.cos(o));
}

/** 기준 틀 안에서 본 방향의 기본 앞쪽(팔오금·무릎뼈가 향하는 쪽) */
function defaultFwd(local: Vector3): Vector3 {
  const th = Math.abs(local.x) > 0.9995 ? 0 : Math.atan2(local.z, -local.y);
  return new Vector3(0, Math.sin(th), Math.cos(th));
}

export const footAngle = (shinSag: number, foot?: number) => foot ?? (Math.abs(shinSag) < 70 ? 90 : shinSag + 90);

export class Rig {
  readonly rest: Record<string, Vector3> = {};
  private restQ: Record<string, Quaternion> = {};
  constructor(readonly meta: BodyMeta) {
    for (const [k, p] of Object.entries(meta.joints)) this.rest[k] = v(p);
    const r = this.rest;
    for (const S of ['L', 'R']) {
      this.restQ['uarm' + S] = frame(r['elbow' + S]!.clone().sub(r['shoulder' + S]!), Z);
      this.restQ['farm' + S] = frame(r['wrist' + S]!.clone().sub(r['elbow' + S]!), Z);
      this.restQ['thigh' + S] = frame(r['knee' + S]!.clone().sub(r['hip' + S]!), Z);
      this.restQ['shin' + S] = frame(r['ankle' + S]!.clone().sub(r['knee' + S]!), Z);
    }
    this.restQ.foot = frame(Z, Y);
  }

  /** 뼈의 기준(쉬는 자세) 관절 위치 */
  head(bone: string): Vector3 {
    const S = bone.slice(-1);
    const b = bone.slice(0, -1);
    const map: Record<string, string> = { clav: 'sc', shoulderH: 'shoulder', uarmA: 'shoulder', uarmM: 'shoulder', uarmB: 'shoulder', elbowH: 'elbow', farmA: 'elbow', farmB: 'elbow', farmC: 'elbow', farmD: 'elbow', hand: 'wrist', fing1: 'mcp', fing2: 'pip', hipH: 'hip', thigh: 'hip', kneeH: 'knee', shin: 'knee', foot: 'ankle', toes: 'toe' };
    return map[b] ? this.rest[map[b] + S]! : this.rest[bone]!;
  }

  solve(p: Pose3): Solved {
    const r = this.rest;
    const rot: Record<string, Quaternion> = {};
    const pos: Record<string, Vector3> = {};
    const diff = (a: string, b: string) => r[a]!.clone().sub(r[b]!);

    // ── 몸통 ──
    const alpha = 180 - p.torso;
    const curl = p.curl ?? 0;
    const pelvis = qAxis(X, alpha - curl / 2);
    const rel = qAxis(X, curl).multiply(qAxis(Z, -(p.side ?? 0))).multiply(qAxis(Y, p.twist ?? 0));
    const part = (t: number) => pelvis.clone().multiply(new Quaternion().slerp(rel, t));
    rot.pelvis = pelvis;
    rot.spine1 = part(1 / 3);
    rot.spine2 = part(2 / 3);
    rot.chest = part(1);
    const nq = qAxis(X, p.head ?? 0).multiply(qAxis(Y, p.headTurn ?? 0));
    rot.neck = rot.chest.clone().multiply(new Quaternion().slerp(nq, 0.5));
    rot.head = rot.chest.clone().multiply(nq);
    pos.pelvis = new Vector3();
    const chain = ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head'];
    for (let i = 1; i < chain.length; i++) pos[chain[i]!] = pos[chain[i - 1]!]!.clone().add(diff(chain[i]!, chain[i - 1]!).applyQuaternion(rot[chain[i - 1]!]!));

    const chestInv = rot.chest.clone().invert();
    const pelvisInv = pelvis.clone().invert();

    for (const S of ['L', 'R'] as const) {
      const sd = S === 'L' ? 1 : -1;
      // ── 팔 ──
      const arm = S === 'L' ? p.armL : p.armR;
      let du = dirOf(arm.upper, sd);
      let df = dirOf(arm.fore, sd);
      const down = new Vector3(0, -1, 0);
      pos['clav' + S] = pos.chest!.clone().add(diff('sc' + S, 'chest').applyQuaternion(rot.chest));
      // 어깨뼈: 팔을 들수록 따라 올라감 + 으쓱
      const girdle = (dir: Vector3) => {
        const local = dir.clone().applyQuaternion(chestInv);
        const elev = Math.acos(Math.max(-1, Math.min(1, local.dot(down)))) / D;
        const g = Math.min(48, Math.max(0, (elev - 30) * 0.36));
        let ax = new Vector3().crossVectors(down, local);
        if (ax.lengthSq() < 1e-6) ax = Z.clone().multiplyScalar(sd);
        ax.normalize();
        const q = rot.chest!.clone().multiply(qAxis(ax, g).multiply(qAxis(Z, sd * (p.shrug ?? 0))));
        return { q, sh: pos['clav' + S]!.clone().add(diff('shoulder' + S, 'sc' + S).applyQuaternion(q)) };
      };
      if (arm.reach) {
        // 손목이 닿을 곳(가슴 기준)을 주면 팔 방향을 거꾸로 구한다
        const target = new Vector3(sd * arm.reach[0], arm.reach[1], arm.reach[2]).applyQuaternion(rot.chest).add(pos.chest!);
        const Lu = diff('elbow' + S, 'shoulder' + S).length();
        const Lf = diff('wrist' + S, 'elbow' + S).length();
        const pole = dirOf(arm.pole ?? [-25, 40], sd);
        let guess = target.clone().sub(girdle(down).sh).normalize();
        for (let it = 0; it < 3; it++) {
          const s0 = girdle(guess).sh;
          const to = target.clone().sub(s0);
          const dist = Math.min(to.length(), (Lu + Lf) * 0.999);
          const nrm = to.clone().normalize();
          const a = (Lu * Lu - Lf * Lf + dist * dist) / (2 * dist);
          const hgt = Math.sqrt(Math.max(0, Lu * Lu - a * a));
          let side = perp(pole, nrm);
          if (side.lengthSq() < 1e-6) side = perp(down, nrm);
          side.normalize();
          const elbow = s0.clone().addScaledVector(nrm, a).addScaledVector(side, hgt);
          du = elbow.clone().sub(s0).normalize();
          df = s0.clone().addScaledVector(nrm, dist).sub(elbow).normalize();
          guess = du;
        }
      }
      const duL = du.clone().applyQuaternion(chestInv);
      const { q: clav, sh } = girdle(du);
      rot['clav' + S] = clav;
      const f0 = defaultFwd(duL).applyQuaternion(rot.chest);
      const swing = frame(du, f0);
      const fHint = f0.clone().applyQuaternion(qAxis(du, -sd * (arm.twist ?? 0)));
      const bend = perp(df, du);
      const w = sstep(0.08, 0.42, bend.length());
      const fwdU = fHint.clone().lerp(bend.clone().normalize(), w).normalize();
      const full = frame(du, fwdU);
      const rq = this.restQ['uarm' + S]!.clone().invert();
      const qa = swing.clone().multiply(rq);
      const qb = full.clone().multiply(rq);
      rot['uarmA' + S] = qa;
      rot['uarmM' + S] = qa.clone().slerp(qb, 0.5);
      rot['uarmB' + S] = qb;
      rot['shoulderH' + S] = clav.clone().slerp(qa, 0.5);
      for (const b of ['shoulderH', 'uarmA', 'uarmM', 'uarmB']) pos[b + S] = sh;
      const el = sh.clone().add(diff('elbow' + S, 'shoulder' + S).applyQuaternion(qb));
      const xu = new Vector3(1, 0, 0).applyQuaternion(full);
      const xf = perp(xu, df).normalize();
      const fwdF = new Vector3().crossVectors(xf, df).normalize();
      const fq = this.restQ['farm' + S]!.clone().invert();
      const base = frame(df, fwdF);
      const grip = arm.grip ?? 90;
      const dfn = df.clone().normalize();
      const names = ['farmA', 'farmB', 'farmC', 'farmD'];
      names.forEach((b, i) => {
        rot[b + S] = qAxis(dfn, (sd * grip * i) / 3).multiply(base).multiply(fq);
        pos[b + S] = el;
      });
      rot['elbowH' + S] = qb.clone().slerp(rot['farmA' + S]!, 0.5);
      pos['elbowH' + S] = el;
      const qd = rot['farmD' + S]!;
      const wr = el.clone().add(diff('wrist' + S, 'elbow' + S).applyQuaternion(qd));
      const xw = new Vector3(1, 0, 0).applyQuaternion(this.restQ['farm' + S]!).applyQuaternion(qd);
      const hand = qAxis(xw, -(arm.wrist ?? 0)).multiply(qd);
      rot['hand' + S] = hand;
      pos['hand' + S] = wr;
      const fist = arm.fist ?? 0.2;
      const mcpAxis = diff('mcpB' + S, 'mcpA' + S).normalize();
      const k1 = hand.clone().multiply(qAxis(mcpAxis, sd * 85 * fist));
      const k2 = k1.clone().multiply(qAxis(mcpAxis, sd * 95 * fist));
      rot['fing1' + S] = k1;
      rot['fing2' + S] = k2;
      pos['fing1' + S] = wr.clone().add(diff('mcp' + S, 'wrist' + S).applyQuaternion(hand));
      pos['fing2' + S] = pos['fing1' + S]!.clone().add(diff('pip' + S, 'mcp' + S).applyQuaternion(k1));

      // ── 다리 ──
      const leg = S === 'L' ? p.legL : p.legR;
      const dt = dirOf(leg.thigh, sd);
      const ds = dirOf(leg.shin, sd);
      const hip = diff('hip' + S, 'pelvis').applyQuaternion(pelvis);
      const t0 = defaultFwd(dt.clone().applyQuaternion(pelvisInv)).applyQuaternion(pelvis);
      const tHint = t0.clone().applyQuaternion(qAxis(dt, -sd * (leg.toeOut ?? 0)));
      const kb = perp(ds, dt);
      const kw = sstep(0.08, 0.42, kb.length());
      const fwdT = tHint.clone().lerp(kb.clone().normalize().negate(), kw).normalize();
      const qt = frame(dt, fwdT);
      const thigh = qt.clone().multiply(this.restQ['thigh' + S]!.clone().invert());
      rot['thigh' + S] = thigh;
      rot['hipH' + S] = pelvis.clone().slerp(thigh, 0.5);
      pos['thigh' + S] = hip;
      pos['hipH' + S] = hip;
      const knee = hip.clone().add(diff('knee' + S, 'hip' + S).applyQuaternion(thigh));
      const xt = new Vector3(1, 0, 0).applyQuaternion(qt);
      const xs = perp(xt, ds).normalize();
      const fwdS = new Vector3().crossVectors(xs, ds).normalize();
      const shin = frame(ds, fwdS).multiply(this.restQ['shin' + S]!.clone().invert());
      rot['shin' + S] = shin;
      rot['kneeH' + S] = thigh.clone().slerp(shin, 0.5);
      pos['shin' + S] = knee;
      pos['kneeH' + S] = knee;
      const ankle = knee.clone().add(diff('ankle' + S, 'knee' + S).applyQuaternion(shin));
      // 발: 옆에서 본 각도에 무릎 축의 돌아간 정도(발끝 벌림)를 더한다
      const fa = footAngle(leg.shin[0], leg.foot) * D;
      const yaw = Math.atan2(xs.z, -xs.x);
      const fdir = new Vector3(0, -Math.cos(fa), Math.sin(fa)).applyAxisAngle(Y, Math.abs(xs.y) < 0.8 ? yaw : 0);
      const xfoot = perp(xs, fdir);
      const up = xfoot.lengthSq() > 1e-4 ? new Vector3().crossVectors(xfoot.normalize(), fdir) : Y;
      const foot = frame(fdir, up).multiply(this.restQ.foot!.clone().invert());
      rot['foot' + S] = foot;
      pos['foot' + S] = ankle;
      const tb = fdir.y < -0.05 ? Math.min(75, Math.asin(Math.min(1, -fdir.y)) / D) : 0;
      const xfw = new Vector3(-1, 0, 0).applyQuaternion(foot);
      rot['toes' + S] = qAxis(xfw, tb).multiply(foot);
      pos['toes' + S] = ankle.clone().add(diff('toe' + S, 'ankle' + S).applyQuaternion(foot));
    }

    // ── 몸 전체 방향·위치 ──
    const torsoDir = new Vector3(0, 1, 0).applyQuaternion(pelvis);
    const root = qAxis(Y, p.yaw ?? 0).multiply(qAxis(torsoDir, p.roll ?? 0));
    for (const b of this.meta.bones) {
      rot[b] = root.clone().multiply(rot[b]!);
      pos[b] = pos[b]!.clone().applyQuaternion(root);
    }
    const out: Solved = { rot, pos, pt: {}, root };
    this.points(out);
    const off = new Vector3();
    const low = this.lowest(out);
    if (p.hip) {
      // 엉덩이 좌표를 줬을 때: 그 높이에서 몸이 바닥보다 떠 있으면(기구에 얹힘·매달림) 그대로, 아니면 바닥에 닿게
      off.set(p.hip[0], p.hip[1], p.hip[2]).sub(out.pt.pelvis!);
      const floating = low + off.y > 0.06;
      if (p.pin === 'ground' || (p.pin !== 'hip' && !floating)) off.y = -low;
    } else {
      const feet = out.pt.ankleL!.clone().add(out.pt.ankleR!).multiplyScalar(0.5);
      off.set(-feet.x, -low, -feet.z);
    }
    this.shift(out, off);
    return out;
  }

  /** 몸 전체를 옮긴다 */
  shift(s: Solved, off: Vector3) {
    const seen = new Set<Vector3>();
    for (const q of [...Object.values(s.pos), ...Object.values(s.pt)]) {
      if (seen.has(q)) continue;
      seen.add(q);
      q.add(off);
    }
  }

  private at(s: Solved, bone: string, restPoint: Vector3): Vector3 {
    return restPoint.clone().sub(this.head(bone)).applyQuaternion(s.rot[bone]!).add(s.pos[bone]!);
  }

  private points(s: Solved) {
    const r = this.rest;
    const pt = s.pt;
    for (const b of ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head']) pt[b] = s.pos[b]!.clone();
    pt.top = this.at(s, 'head', r.top!);
    for (const S of ['L', 'R']) {
      pt['hip' + S] = s.pos['thigh' + S]!.clone();
      pt['knee' + S] = s.pos['shin' + S]!.clone();
      pt['ankle' + S] = s.pos['foot' + S]!.clone();
      pt['toe' + S] = s.pos['toes' + S]!.clone();
      pt['heel' + S] = this.at(s, 'foot' + S, r['heel' + S]!);
      pt['toetip' + S] = this.at(s, 'toes' + S, r['toetip' + S]!);
      pt['shoulder' + S] = s.pos['uarmB' + S]!.clone();
      pt['elbow' + S] = s.pos['farmA' + S]!.clone();
      pt['wrist' + S] = s.pos['hand' + S]!.clone();
      pt['mcp' + S] = s.pos['fing1' + S]!.clone();
      pt['tip' + S] = this.at(s, 'fing2' + S, r['tip' + S]!);
      pt['olecranon' + S] = this.at(s, 'farmA' + S, r['olecranon' + S]!);
    }
    for (const [k, pr] of Object.entries(this.meta.probes)) pt[k] = this.at(s, pr.bone, v(pr.p));
  }

  /** 바닥에 닿을 수 있는 점 가운데 가장 낮은 높이 */
  lowest(s: Solved): number {
    const pt = s.pt;
    let low = Infinity;
    const touch = (k: string, rad = 0) => {
      const q = pt[k];
      if (q) low = Math.min(low, q.y - rad);
    };
    for (const S of ['L', 'R']) {
      touch('heel' + S);
      touch('toe' + S, 0.018);
      touch('toetip' + S, 0.004);
      touch('kneeFront' + S, 0.004);
      touch('knee' + S, 0.05);
      touch('wrist' + S, 0.026);
      touch('mcp' + S, 0.016);
      touch('tip' + S, 0.008);
      touch('palm' + S);
      touch('olecranon' + S, 0.012);
      touch('seat' + S, 0.035);
      touch('glute' + S);
      touch('backUpper' + S);
      touch('shoulderTip' + S);
      touch('troch' + S);
    }
    touch('backLow');
    touch('headBack');
    touch('chestFront');
    touch('belly');
    return low;
  }
}

const mixN = (a: number | undefined, b: number | undefined, t: number, d = 0) => (a ?? d) + ((b ?? d) - (a ?? d)) * t;
const mixA = (a: Ang2, b: Ang2, t: number): Ang2 => [mixN(a[0], b[0], t), mixN(a[1], b[1], t)];
const mixArm = (a: Arm3, b: Arm3, t: number): Arm3 => ({
  upper: mixA(a.upper, b.upper, t),
  fore: mixA(a.fore, b.fore, t),
  grip: mixN(a.grip, b.grip, t, 90),
  wrist: mixN(a.wrist, b.wrist, t),
  fist: mixN(a.fist, b.fist, t, 0.2),
  twist: mixN(a.twist, b.twist, t),
  reach: a.reach && b.reach ? [mixN(a.reach[0], b.reach[0], t), mixN(a.reach[1], b.reach[1], t), mixN(a.reach[2], b.reach[2], t)] : t < 0.5 ? a.reach : b.reach,
  pole: a.pole && b.pole ? mixA(a.pole, b.pole, t) : t < 0.5 ? a.pole : b.pole,
});
const mixLeg = (a: Leg3, b: Leg3, t: number): Leg3 => ({
  thigh: mixA(a.thigh, b.thigh, t),
  shin: mixA(a.shin, b.shin, t),
  foot: mixN(footAngle(a.shin[0], a.foot), footAngle(b.shin[0], b.foot), t),
  toeOut: mixN(a.toeOut, b.toeOut, t),
});

/** 두 자세 사이(영상 시연용) */
export function mixPose(a: Pose3, b: Pose3, t: number): Pose3 {
  const hip = a.hip && b.hip ? ([0, 1, 2].map((i) => mixN(a.hip![i], b.hip![i], t)) as [number, number, number]) : t < 0.5 ? a.hip : b.hip;
  return {
    torso: mixN(a.torso, b.torso, t),
    curl: mixN(a.curl, b.curl, t),
    side: mixN(a.side, b.side, t),
    twist: mixN(a.twist, b.twist, t),
    yaw: mixN(a.yaw, b.yaw, t),
    roll: mixN(a.roll, b.roll, t),
    head: mixN(a.head, b.head, t),
    headTurn: mixN(a.headTurn, b.headTurn, t),
    shrug: mixN(a.shrug, b.shrug, t),
    armL: mixArm(a.armL, b.armL, t),
    armR: mixArm(a.armR, b.armR, t),
    legL: mixLeg(a.legL, b.legL, t),
    legR: mixLeg(a.legR, b.legR, t),
    hip,
    pin: t < 0.5 ? a.pin : b.pin,
  };
}
