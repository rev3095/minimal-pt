// 운동 기구(바벨·덤벨·케틀벨·벤치·랙·철봉·케이블·벽…)를 코드로 빚어 몸의 기준점에 맞춰 놓는다.
// 들고 있는 기구는 매 장면 손을 따라가고, 바닥에 놓인 기구(벤치·랙·철봉)는 첫 자세에 맞춰 고정한다.
import { BoxGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3, type Object3D } from 'three';
import type { Solved } from './solve';

export type Hand = 'hands' | 'handL' | 'handR';
/** 몸의 기준점 이름이나 좌표 [왼쪽, 위, 앞] */
export type Spot = 'hands' | 'handL' | 'handR' | 'back' | 'front' | 'hips' | 'chest' | 'head' | 'knees' | 'ankles' | 'kneeL' | 'kneeR' | 'ankleL' | 'ankleR' | 'feet' | [number, number, number];

export type Gear =
  /** 바벨. size: 원판 크기(big 지름 45cm, small 25cm, none 원판 없음) */
  | { k: 'barbell'; at: Spot; size?: 'big' | 'small' | 'none'; off?: [number, number, number] }
  | { k: 'dumbbell' | 'kettlebell'; at: Hand | 'goblet'; off?: [number, number, number] }
  | { k: 'plate'; at: Spot; off?: [number, number, number] }
  /** 패드(머신 손잡이·롤러): 좌우로 긴 원통 */
  | { k: 'pad'; at: Spot; off?: [number, number, number]; len?: number }
  /** 철봉: 손 위치를 지나는 가로봉과 기둥 */
  | { k: 'bar'; at: Spot; off?: [number, number, number]; posts?: boolean; len?: number }
  /** 평행봉(딥스) */
  | { k: 'dipbars' }
  /** 상자·벤치: z0–z1(앞뒤), 윗면 높이 top. fit 이면 몸이 닿는 높이에 윗면을 맞춘다 */
  | { k: 'box'; z0: number; z1: number; top: number; width?: number; fit?: boolean; solid?: boolean }
  /** 판(등받이·발판·패드): 옆에서 본 두 점 [앞, 위] 사이 */
  | { k: 'plank'; a: [number, number]; b: [number, number]; width?: number; thick?: number; leg?: boolean; x?: number }
  /** 케이블: 손(발목)에서 도르래까지 */
  | { k: 'cable'; from: Spot; to: [number, number, number]; tower?: boolean }
  | { k: 'wall'; z: number }
  /** 발판(레그 프레스 등): 기준점을 지나는 판. angle 은 옆에서 본 방향 */
  | { k: 'platform'; at: Spot; angle: number; len: number; off?: [number, number, number] }
  /** 랙 기둥 한 쌍: 앞뒤 위치 z, 걸이 높이 y. at 을 주면 첫 자세의 그 기준점에서 dz 만큼 떨어진 곳 */
  | { k: 'rack'; z?: number; y?: number; at?: Spot; dz?: number; safety?: number }
  | { k: 'wheel'; at: Hand }
  | { k: 'mat'; z0: number; z1: number };

const steel = new MeshStandardMaterial({ color: 0xb4b9be, metalness: 0.85, roughness: 0.32 });
const frame = new MeshStandardMaterial({ color: 0x5a6066, metalness: 0.55, roughness: 0.5 });
const rubber = new MeshStandardMaterial({ color: 0x2b2d30, metalness: 0.05, roughness: 0.85 });
const pad = new MeshStandardMaterial({ color: 0x3d4146, metalness: 0.02, roughness: 0.72 });
const wallMat = new MeshStandardMaterial({ color: 0xc9cacb, metalness: 0, roughness: 0.95, transparent: true, opacity: 0.32, depthWrite: false });
const cableMat = new MeshStandardMaterial({ color: 0x2f3134, metalness: 0.3, roughness: 0.6 });

const Xv = new Vector3(1, 0, 0);
const Yv = new Vector3(0, 1, 0);

function mesh(geo: ConstructorParameters<typeof Mesh>[0], mat: MeshStandardMaterial, cast = true): Mesh {
  const m = new Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}
/** X축 방향 원통 */
function cylX(r: number, len: number, mat: MeshStandardMaterial, seg = 20): Mesh {
  const m = mesh(new CylinderGeometry(r, r, len, seg), mat);
  m.rotation.z = Math.PI / 2;
  return m;
}
function box(w: number, h: number, d: number, mat: MeshStandardMaterial): Mesh {
  return mesh(new BoxGeometry(w, h, d), mat);
}
/** 두 점을 잇는 막대(매 장면 다시 놓을 수 있게 길이 1짜리를 늘린다) */
function rod(r: number, mat: MeshStandardMaterial): Mesh {
  return mesh(new CylinderGeometry(r, r, 1, 10), mat);
}
function setRod(m: Object3D, a: Vector3, b: Vector3) {
  const d = b.clone().sub(a);
  const len = d.length() || 1e-4;
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(1, len, 1);
  m.quaternion.setFromUnitVectors(Yv, d.multiplyScalar(1 / len));
}

function barbell(size: 'big' | 'small' | 'none'): Group {
  const g = new Group();
  // 원판은 옆에서 볼 때 몸을 가리므로 따로 흐리게 할 수 있게 재질을 복사해 둔다
  const plateMat = rubber.clone();
  plateMat.transparent = true;
  g.userData.fade = plateMat;
  g.add(cylX(0.0135, 1.32, steel));
  for (const s of [-1, 1]) {
    const collar = cylX(0.033, 0.03, steel);
    collar.position.x = s * 0.665;
    const sleeve = cylX(0.0245, 0.4, steel);
    sleeve.position.x = s * 0.88;
    g.add(collar, sleeve);
    if (size === 'none') continue;
    const R = size === 'big' ? 0.225 : 0.125;
    const widths = size === 'big' ? [0.045, 0.032] : [0.028];
    let x = 0.685;
    widths.forEach((w, i) => {
      const r = i === 0 ? R : R * 0.78;
      const p = cylX(r, w, plateMat, 40);
      p.position.x = s * (x + w / 2);
      const hub = cylX(r * 0.3, w + 0.006, steel, 24);
      hub.position.x = p.position.x;
      g.add(p, hub);
      x += w + 0.004;
    });
    const clip = cylX(0.034, 0.03, frame);
    clip.position.x = s * (x + 0.02);
    g.add(clip);
  }
  return g;
}

function dumbbell(): Group {
  const g = new Group();
  g.add(cylX(0.014, 0.15, steel, 14));
  for (const s of [-1, 1]) {
    const head = cylX(0.052, 0.072, rubber, 6);
    head.position.x = s * 0.1;
    const cap = cylX(0.03, 0.078, steel, 14);
    cap.position.x = s * 0.1;
    g.add(head, cap);
  }
  return g;
}

function kettlebell(): Group {
  const g = new Group();
  const body = mesh(new SphereGeometry(0.095, 28, 20), rubber);
  body.scale.set(1, 0.92, 1);
  body.position.y = -0.155;
  const handle = mesh(new TorusGeometry(0.052, 0.014, 10, 24, Math.PI), rubber);
  handle.position.y = -0.045;
  const l1 = box(0.028, 0.06, 0.028, rubber);
  l1.position.set(-0.052, -0.07, 0);
  const l2 = l1.clone();
  l2.position.x = 0.052;
  g.add(body, handle, l1, l2);
  return g;
}

function benchLegs(g: Group, w: number, d: number, top: number) {
  const h = Math.max(0.02, top - 0.07);
  for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) {
    const leg = box(0.05, h, 0.05, frame);
    leg.position.set(0, h / 2, z);
    const footBar = box(Math.max(0.3, w + 0.1), 0.03, 0.05, frame);
    footBar.position.set(0, 0.015, z);
    g.add(leg, footBar);
  }
  if (d > 0.5) {
    const beam = box(0.05, 0.04, d - 0.2, frame);
    beam.position.set(0, h - 0.02, 0);
    g.add(beam);
  }
}

/** 기구 하나를 만든다. 위치는 place 에서 */
function build(it: Gear): Object3D {
  switch (it.k) {
    case 'barbell':
      return barbell(it.size ?? 'big');
    case 'dumbbell':
      return dumbbell();
    case 'kettlebell':
      return kettlebell();
    case 'plate': {
      const g = new Group();
      const p = cylX(0.17, 0.03, rubber, 36);
      const hub = cylX(0.03, 0.034, steel, 20);
      g.add(p, hub);
      return g;
    }
    case 'pad': {
      const g = new Group();
      g.add(cylX(0.045, it.len ?? 0.46, pad, 20), cylX(0.012, (it.len ?? 0.46) + 0.08, frame, 10));
      return g;
    }
    case 'bar': {
      const g = new Group();
      const len = it.len ?? 1.25;
      g.add(cylX(0.016, len, steel, 16));
      if (it.posts !== false) {
        // 기둥은 옆에서 볼 때 몸을 가리므로 흐리게 할 수 있게 재질을 따로 둔다
        const postMat = frame.clone();
        postMat.transparent = true;
        g.userData.fade = postMat;
        for (const s of [-1, 1]) {
          const post = rod(0.03, postMat);
          post.name = `post${s}`;
          g.add(post);
        }
      }
      return g;
    }
    case 'dipbars': {
      const g = new Group();
      for (const s of [-1, 1]) {
        const rail = mesh(new CylinderGeometry(0.02, 0.02, 0.7, 14), steel);
        rail.rotation.x = Math.PI / 2;
        rail.name = `rail${s}`;
        const post = rod(0.028, frame);
        post.name = `post${s}`;
        g.add(rail, post);
      }
      const base = box(0.9, 0.04, 0.5, frame);
      base.name = 'base';
      g.add(base);
      return g;
    }
    case 'box': {
      const g = new Group();
      const top = box(1, 1, 1, pad);
      top.name = 'top';
      g.add(top);
      const legs = new Group();
      legs.name = 'legs';
      g.add(legs);
      return g;
    }
    case 'plank': {
      const g = new Group();
      const p = box(1, 1, 1, pad);
      p.name = 'p';
      g.add(p);
      if (it.leg) {
        const leg = rod(0.025, frame);
        leg.name = 'leg';
        const foot = box(0.4, 0.03, 0.06, frame);
        foot.name = 'foot';
        g.add(leg, foot);
      }
      return g;
    }
    case 'cable': {
      const g = new Group();
      const line = rod(0.004, cableMat);
      line.name = 'line';
      line.castShadow = false;
      const pulley = cylX(0.045, 0.02, frame, 20);
      pulley.name = 'pulley';
      const grip = cylX(0.013, 0.13, steel, 12);
      grip.name = 'grip';
      g.add(line, pulley, grip);
      if (it.tower !== false) {
        // 기둥이 카메라와 몸 사이에 오면 흐리게 한다
        const towerMat = frame.clone();
        towerMat.transparent = true;
        g.userData.veil = towerMat;
        const tower = box(0.09, 1, 0.09, towerMat);
        tower.name = 'tower';
        const base = box(0.5, 0.04, 0.4, frame);
        base.name = 'base';
        g.add(tower, base);
      }
      return g;
    }
    case 'platform': {
      const g = new Group();
      g.add(box(0.5, 0.035, it.len, pad));
      return g;
    }
    case 'wall': {
      const w = box(2.4, 2.3, 0.06, wallMat);
      w.castShadow = false;
      return w;
    }
    case 'rack': {
      const g = new Group();
      for (const s of [-1, 1]) {
        const up = box(0.06, 1, 0.06, frame);
        up.name = `up${s}`;
        const hook = box(0.05, 0.05, 0.12, steel);
        hook.name = `hook${s}`;
        const foot = box(0.06, 0.04, 1.0, frame);
        foot.name = `foot${s}`;
        g.add(up, hook, foot);
        if (it.safety != null) {
          const arm = box(0.04, 0.04, 0.6, steel);
          arm.name = `safe${s}`;
          g.add(arm);
        }
      }
      const cross = box(1.24, 0.05, 0.05, frame);
      cross.name = 'cross';
      g.add(cross);
      return g;
    }
    case 'wheel': {
      const g = new Group();
      g.add(cylX(0.09, 0.04, rubber, 32), cylX(0.014, 0.4, steel, 12));
      return g;
    }
    case 'mat': {
      const m = box(0.7, 0.012, 1, pad);
      m.castShadow = false;
      return m;
    }
  }
}

const mid = (a: Vector3, b: Vector3) => a.clone().add(b).multiplyScalar(0.5);

/** 기준점 이름 → 좌표 */
export function spot(s: Solved, at: Spot): Vector3 {
  if (Array.isArray(at)) return new Vector3(at[0], at[1], at[2]);
  const p = s.pt;
  switch (at) {
    case 'hands':
      return mid(p.gripL!, p.gripR!);
    case 'handL':
      return p.gripL!.clone();
    case 'handR':
      return p.gripR!.clone();
    case 'back':
      return mid(p.trapL!, p.trapR!);
    case 'front':
      return mid(p.rackL!, p.rackR!);
    case 'hips':
      return mid(p.creaseL!, p.creaseR!);
    case 'chest':
      return p.chestFront!.clone();
    case 'head':
      return p.top!.clone();
    case 'knees':
      return mid(p.kneeFrontL!, p.kneeFrontR!);
    case 'ankles':
      return mid(p.ankleL!, p.ankleR!);
    case 'feet':
      return mid(p.toeL!, p.toeR!);
    default:
      return p[at]!.clone();
  }
}

/** 몸의 왼쪽 방향(가슴 기준) */
const leftOf = (s: Solved, bone = 'chest') => Xv.clone().applyQuaternion(s.rot[bone]!);
const outward = (s: Solved, bone: string, local: [number, number, number]) => new Vector3(...local).applyQuaternion(s.rot[bone]!);

function alignX(o: Object3D, axis: Vector3) {
  const a = axis.clone().normalize();
  if (a.x < 0) a.negate();
  o.quaternion.setFromUnitVectors(Xv, a);
}

/** 몸이 얹히는 높이(z0–z1 사이에 있는 등·엉덩이·머리 가운데 가장 낮은 곳) */
function restHeight(s: Solved, z0: number, z1: number): number | null {
  let low: number | null = null;
  const look = (k: string, r = 0) => {
    const q = s.pt[k];
    if (!q || q.z < z0 - 0.06 || q.z > z1 + 0.06) return;
    low = low === null ? q.y - r : Math.min(low, q.y - r);
  };
  for (const S of ['L', 'R']) {
    look('glute' + S);
    look('backUpper' + S);
    look('seat' + S, 0.03);
  }
  look('backLow');
  return low;
}

function place(o: Object3D, it: Gear, s: Solved, s0: Solved) {
  const off = (v: Vector3, d?: [number, number, number]) => (d ? v.add(new Vector3(...d).applyQuaternion(s.root)) : v);
  switch (it.k) {
    case 'barbell': {
      const c = spot(s, it.at);
      let axis = leftOf(s);
      if (it.at === 'hands') {
        axis = s.pt.gripL!.clone().sub(s.pt.gripR!);
      } else if (it.at === 'back') {
        c.add(outward(s, 'chest', [0, 0.012, -0.03]));
      } else if (it.at === 'front') {
        c.add(outward(s, 'chest', [0, 0.02, 0.035]));
      } else if (it.at === 'hips') {
        c.add(outward(s, 'pelvis', [0, 0, 0.035]));
      }
      if (axis.lengthSq() < 1e-4) axis = leftOf(s);
      o.position.copy(off(c, it.off));
      alignX(o, axis);
      return;
    }
    case 'dumbbell':
    case 'kettlebell': {
      if (it.at === 'goblet') {
        o.position.copy(off(mid(s.pt.gripL!, s.pt.gripR!), it.off));
        o.quaternion.copy(s.rot.chest!);
        if (it.k === 'dumbbell') o.quaternion.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2));
        else o.position.add(outward(s, 'chest', [0, 0.13, 0]));
        return;
      }
      const S = it.at === 'handL' ? 'L' : 'R';
      o.position.copy(off(s.pt['grip' + S]!.clone(), it.off));
      const rig0 = s.pt['mcp' + S]!.clone().sub(s.pt['wrist' + S]!).normalize();
      // 손잡이는 손등뼈 줄(검지→새끼)과 나란히
      const q = s.rot['hand' + S]!;
      const knuckle = new Vector3(S === 'L' ? -1 : 1, 0.2, 0).normalize().applyQuaternion(q);
      if (it.k === 'dumbbell') alignX(o, knuckle);
      else {
        // 케틀벨: 몸통은 손에서 아래팔 반대쪽으로 늘어진다
        const down = rig0.clone().lerp(new Vector3(0, -1, 0), 0.35).normalize();
        const x = knuckle.clone().addScaledVector(down, -knuckle.dot(down)).normalize();
        const z = new Vector3().crossVectors(x, down.clone().negate());
        o.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, down.clone().negate(), z));
      }
      return;
    }
    case 'plate':
    case 'pad': {
      o.position.copy(off(spot(s, it.at), it.off));
      alignX(o, leftOf(s, 'pelvis'));
      return;
    }
    case 'wheel': {
      o.position.copy(spot(s, 'hands'));
      alignX(o, s.pt.gripL!.clone().sub(s.pt.gripR!));
      return;
    }
    case 'bar': {
      const c = off(spot(s0, it.at), it.off);
      const axis = it.at === 'hands' ? s0.pt.gripL!.clone().sub(s0.pt.gripR!) : leftOf(s0);
      o.position.copy(c);
      alignX(o, axis.lengthSq() > 1e-4 ? axis : leftOf(s0));
      const len = (it.len ?? 1.25) / 2;
      for (const sg of [-1, 1]) {
        const post = o.getObjectByName(`post${sg}`);
        if (!post) continue;
        // 기둥은 봉 끝에서 바닥까지(봉의 지역 좌표)
        const inv = o.quaternion.clone().invert();
        const top = new Vector3(sg * len, 0, 0);
        const bottom = new Vector3(0, -c.y, 0).applyQuaternion(inv).add(top);
        setRod(post, top, bottom);
      }
      return;
    }
    case 'dipbars': {
      const l = s0.pt.gripL!;
      const r = s0.pt.gripR!;
      const c = mid(l, r);
      o.position.set(0, 0, 0);
      o.quaternion.identity();
      for (const [sg, h] of [
        [1, l],
        [-1, r],
      ] as const) {
        const rail = o.getObjectByName(`rail${sg}`)!;
        rail.position.set(h.x, h.y - 0.02, c.z + 0.05);
        setRod(o.getObjectByName(`post${sg}`)!, new Vector3(h.x, h.y - 0.03, c.z + 0.32), new Vector3(h.x, 0, c.z + 0.32));
      }
      o.getObjectByName('base')!.position.set(c.x, 0.02, c.z + 0.3);
      return;
    }
    case 'box': {
      const w = it.width ?? 0.3;
      const d = Math.abs(it.z1 - it.z0);
      let top = it.top;
      if (it.fit) {
        const h = restHeight(s0, Math.min(it.z0, it.z1), Math.max(it.z0, it.z1));
        if (h !== null && Math.abs(h - top) < 0.25) top = h;
      }
      const cz = (it.z0 + it.z1) / 2;
      const cx = it.fit ? s0.pt.pelvis!.x : mid(s0.pt.ankleL!, s0.pt.ankleR!).x;
      o.position.set(cx, 0, cz);
      const t = o.getObjectByName('top')!;
      const legs = o.getObjectByName('legs') as Group;
      if (it.solid) {
        t.scale.set(w, top, d);
        t.position.set(0, top / 2, 0);
      } else {
        const th = Math.min(0.07, top * 0.6);
        t.scale.set(w, th, d);
        t.position.set(0, top - th / 2, 0);
        if (legs.children.length === 0) benchLegs(legs, w, d, top);
      }
      return;
    }
    case 'plank': {
      const a = new Vector3(0, it.a[1], it.a[0]);
      const b = new Vector3(0, it.b[1], it.b[0]);
      const d = b.clone().sub(a);
      const len = d.length();
      const p = o.getObjectByName('p')!;
      const cx = it.x ?? s0.pt.pelvis!.x;
      o.position.set(cx, 0, 0);
      p.position.copy(a).addScaledVector(d, 0.5);
      p.scale.set(it.width ?? 0.3, it.thick ?? 0.05, len);
      p.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), d.normalize());
      const leg = o.getObjectByName('leg');
      if (leg) {
        const c = p.position.clone();
        setRod(leg, c, new Vector3(0, 0, c.z));
        o.getObjectByName('foot')!.position.set(0, 0.015, c.z);
      }
      return;
    }
    case 'cable': {
      const h = spot(s, it.from);
      const to = new Vector3(...it.to);
      o.position.set(0, 0, 0);
      setRod(o.getObjectByName('line')!, h, to);
      o.getObjectByName('pulley')!.position.copy(to);
      const grip = o.getObjectByName('grip')!;
      grip.position.copy(h);
      grip.visible = it.from === 'hands' || it.from === 'handL' || it.from === 'handR';
      if (it.from === 'hands') grip.quaternion.setFromUnitVectors(Yv, s.pt.gripL!.clone().sub(s.pt.gripR!).normalize());
      const tower = o.getObjectByName('tower');
      if (tower) {
        const back = to.z >= h.z ? 0.07 : -0.07;
        const height = Math.max(2.1, to.y + 0.2);
        tower.position.set(to.x, height / 2, to.z + back);
        o.userData.veilAt = tower.position.clone();
        o.userData.veilBody = s.pt.chest!.clone();
        tower.scale.set(1, height, 1);
        o.getObjectByName('base')!.position.set(to.x, 0.02, to.z + back);
      }
      return;
    }
    case 'wall':
      o.position.set(mid(s0.pt.ankleL!, s0.pt.ankleR!).x, 1.15, it.z + (it.z >= 0 ? 0.03 : -0.03));
      return;
    case 'platform': {
      o.position.copy(off(spot(s, it.at), it.off));
      const r = (it.angle * Math.PI) / 180;
      o.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(0, -Math.cos(r), Math.sin(r)));
      return;
    }
    case 'rack': {
      const cx = s0.pt.pelvis!.x;
      const ref = it.at ? spot(s0, it.at) : null;
      const rz = it.z ?? (ref ? ref.z + (it.dz ?? 0) : 0);
      const ry = it.y ?? (ref ? ref.y : 1.3);
      it = { ...it, z: rz, y: ry };
      o.position.set(cx, 0, rz);
      const top = Math.max(ry + 0.35, 1.9);
      for (const sg of [-1, 1]) {
        const up = o.getObjectByName(`up${sg}`)!;
        up.position.set(sg * 0.62, top / 2, 0);
        up.scale.set(1, top, 1);
        o.getObjectByName(`hook${sg}`)!.position.set(sg * 0.62, ry - 0.04, rz < 0 ? 0.07 : -0.07);
        o.getObjectByName(`foot${sg}`)!.position.set(sg * 0.62, 0.02, rz < 0 ? 0.42 : -0.42);
        const safe = o.getObjectByName(`safe${sg}`);
        if (safe && it.safety != null) safe.position.set(sg * 0.62, it.safety, rz < 0 ? 0.3 : -0.3);
      }
      o.getObjectByName('cross')!.position.set(0, top - 0.03, 0);
      return;
    }
    case 'mat':
      o.position.set(s0.pt.pelvis!.x, 0.006, (it.z0 + it.z1) / 2);
      o.scale.set(1, 1, Math.abs(it.z1 - it.z0));
      return;
  }
}

/** 한 종목의 기구 묶음. 같은 기구는 한 번만 만들고 매 장면 위치만 바꾼다 */
export class GearSet {
  private made = new Map<string, Object3D>();
  constructor(private root: Group) {}

  update(list: Gear[], s: Solved, s0: Solved) {
    const used = new Set<string>();
    list.forEach((it, i) => {
      const key = `${i}:${JSON.stringify(it)}`;
      // 움직이는 값(케이블 끝 등)은 place 에서 처리하므로 종류·순서로 재사용한다
      const reuse = `${i}:${it.k}:${'size' in it ? it.size : ''}:${'leg' in it ? it.leg : ''}:${'posts' in it ? it.posts : ''}:${'safety' in it ? it.safety != null : ''}:${'len' in it ? it.len : ''}:${'tower' in it ? it.tower : ''}:${it.k === 'box' ? key : ''}`;
      let o = this.made.get(reuse);
      if (!o) {
        o = build(it);
        this.made.set(reuse, o);
        this.root.add(o);
      }
      o.visible = true;
      used.add(reuse);
      place(o, it, s, s0);
    });
    for (const [k, o] of this.made) if (!used.has(k)) o.visible = false;
  }

  /** 카메라 맞춤에 쓸 기구의 대략적인 자리 */
  points(list: Gear[], s: Solved): Vector3[] {
    const out: Vector3[] = [];
    for (const it of list) {
      if (it.k === 'barbell') {
        const c = spot(s, it.at);
        const ax = leftOf(s).multiplyScalar(it.size === 'none' ? 0.6 : 0.8);
        out.push(c.clone().add(ax), c.clone().sub(ax));
        if (it.size !== 'none') out.push(c.clone().add(new Vector3(0, it.size === 'small' ? -0.125 : -0.225, 0)));
      } else if (it.k === 'box') out.push(new Vector3(0, it.top, it.z0), new Vector3(0, 0, it.z1));
      else if (it.k === 'plank') out.push(new Vector3(0, it.a[1], it.a[0]), new Vector3(0, it.b[1], it.b[0]));
      else if (it.k === 'cable') out.push(new Vector3(...it.to).add(new Vector3(0, 0.15, 0)));
      else if (it.k === 'wall') out.push(new Vector3(0, 1.6, it.z));
      else if (it.k === 'rack') out.push(new Vector3(0.65, Math.max((it.y ?? 1.3) + 0.35, 1.9), it.z ?? 0), new Vector3(-0.65, 0, it.z ?? 0));
      else if (it.k === 'bar') out.push(spot(s, it.at).add(new Vector3(0.6, 0.05, 0)), spot(s, it.at).add(new Vector3(-0.6, 0.05, 0)));
    }
    return out;
  }

  /** 카메라가 바의 축 방향(옆모습)에 있으면 원판을 흐리게 해 몸이 보이게 한다 */
  fade(cam: Vector3) {
    for (const o of this.made.values()) {
      const veil = o.userData.veil as MeshStandardMaterial | undefined;
      if (veil && o.visible && o.userData.veilAt) {
        const at = (o.userData.veilAt as Vector3).clone();
        const body = o.userData.veilBody as Vector3;
        at.y = body.y;
        const toBody = body.clone().sub(cam);
        const toPost = at.sub(cam);
        const inFront = toPost.length() < toBody.length();
        const cos = toBody.normalize().dot(toPost.normalize());
        const k = inFront ? Math.min(1, Math.max(0, (cos - 0.955) / 0.035)) : 0;
        const op = 1 - 0.8 * k;
        if (Math.abs(veil.opacity - op) > 0.003) {
          veil.opacity = op;
          veil.depthWrite = op > 0.6;
        }
      }
      const m = o.userData.fade as MeshStandardMaterial | undefined;
      if (!m || !o.visible) continue;
      const axis = Xv.clone().applyQuaternion(o.quaternion);
      const view = o.position.clone().sub(cam).normalize();
      const k = Math.min(1, Math.max(0, (Math.abs(axis.dot(view)) - 0.6) / 0.3));
      const op = 1 - 0.84 * k * k * (3 - 2 * k);
      if (Math.abs(m.opacity - op) > 0.003) {
        m.opacity = op;
        m.depthWrite = op > 0.6;
      }
    }
  }

  clear() {
    for (const o of this.made.values()) this.root.remove(o);
    this.made.clear();
  }
}
