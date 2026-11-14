// 종목 하나의 3D 시연: 절차 DB(guides.ts 의 준비·동작 문장)를 2–10개의 컷으로 나누고 컷마다 자세·기구·짚을 근육을 붙인다.
// 종목별로 손수 짠 컷(data/wiki3d)이 있으면 그것을, 없으면 백과의 기준 자세에서 자동으로 만든다.
import { DEMO_SPECS } from '../../data/wiki3d';
import { exerciseById } from '../exercises';
import { guideOf } from '../guides';
import { entryOf } from '../wiki';
import { poseFrom2D, type Hint3 } from './from2d';
import type { Gear } from './gear';
import type { Muscle } from '../types';
import { GROUP_SUBS, targetsOf, type Sub, type Targets } from './muscles';
import { mixPose, type Arm3, type Leg3, type Pose3, type Rig, type Solved } from './solve';

export type View = 'front' | 'side' | 'back' | 'quarter' | 'rear' | 'top' | 'sideL';

export const VIEW_LABEL: Record<View, string> = { quarter: '사선', front: '정면', side: '측면', back: '후면', rear: '뒤 사선', top: '위', sideL: '반대 측면' };

/** 자세 일부만 바꾸기. arms·legs 는 양쪽에 함께 적용 */
export interface PosePatch extends Partial<Omit<Pose3, 'armL' | 'armR' | 'legL' | 'legR'>> {
  arms?: Partial<Arm3>;
  armL?: Partial<Arm3>;
  armR?: Partial<Arm3>;
  legs?: Partial<Leg3>;
  legL?: Partial<Leg3>;
  legR?: Partial<Leg3>;
}

export interface StepSpec {
  /** 컷 제목(짧게): "바 아래로", "최저점" */
  title: string;
  /** 설명: 절차 DB 문장 번호 또는 직접 쓴 문장 */
  text: { setup: number } | { cue: number } | string;
  /** 자세: 기준 자세 번호, [a, b, t](a에서 b로 t만큼), 또는 직접 쓴 자세 */
  pose: number | [number, number, number] | Pose3;
  patch?: PosePatch;
  /** 이 컷에서 특히 힘이 들어가는 부위(빛나게 표시) */
  focus?: Sub[];
  /** 이 컷을 보기 좋은 시점 */
  view?: View;
  /** 눈으로 확인할 점 */
  check?: string;
  /** 이 컷에서만 다른 기구 */
  gear?: Gear[];
}

export interface CheckSpec {
  view: View;
  title: string;
  items: string[];
}

export interface DemoSpec {
  /** 2D 기준 자세를 3D로 옮길 때의 좌우 벌림·그립 */
  hint?: Hint3;
  /** 기준 자세마다 다른 힌트(번호 순) */
  hints?: (Hint3 | undefined)[];
  /** 기준 자세 뒤에 더하는 3D 자세(번호가 이어진다) */
  keys?: Pose3[];
  steps: StepSpec[];
  /** 여러 각도에서 볼 점(스쿼트·데드리프트·벤치프레스처럼 자세가 중요한 종목) */
  checks?: CheckSpec[];
  /** 주동근·협응근·안정근을 세부 부위로 직접 지정(없으면 백과의 근육 이름에서 구함) */
  targets?: Partial<Targets>;
}

export interface Step3 {
  kind: 'setup' | 'move';
  title: string;
  text: string;
  pose: Pose3;
  gear: Gear[];
  focus: Sub[];
  view?: View;
  check?: string;
}

export interface Demo3 {
  id: string;
  steps: Step3[];
  targets: Targets;
  checks: CheckSpec[];
  /** 손수 짠 컷인지 */
  authored: boolean;
}

export function patchPose(p: Pose3, d?: PosePatch): Pose3 {
  if (!d) return p;
  const { arms, armL, armR, legs, legL, legR, ...rest } = d;
  return {
    ...p,
    ...rest,
    armL: { ...p.armL, ...arms, ...armL },
    armR: { ...p.armR, ...arms, ...armR },
    legL: { ...p.legL, ...legs, ...legL },
    legR: { ...p.legR, ...legs, ...legR },
  };
}

const MAX_STEPS = 10;

export function buildDemo(id: string): Demo3 | null {
  const entry = entryOf(id);
  const ex = exerciseById(id);
  if (!entry || !ex) return null;
  const guide = guideOf(id);
  const spec: DemoSpec | undefined = DEMO_SPECS[id];
  const base = entry.poses.map((p, i) => poseFrom2D(p, { ...spec?.hint, ...spec?.hints?.[i] }));
  const keys: { pose: Pose3; gear: Gear[] }[] = [...base, ...(spec?.keys ?? []).map((pose) => ({ pose, gear: base[0]!.gear }))];
  const t0 = targetsOf(entry.muscles, ex.primary);
  const targets: Targets = { ...t0, ...spec?.targets };
  const setup = guide?.setup ?? [];
  const cues = guide?.cues ?? [];
  let steps: Step3[];
  if (spec) {
    steps = spec.steps.map((s) => {
      let pose: Pose3;
      let gear: Gear[];
      if (typeof s.pose === 'number') {
        pose = keys[s.pose]!.pose;
        gear = keys[s.pose]!.gear;
      } else if (Array.isArray(s.pose)) {
        const [a, b, t] = s.pose;
        pose = mixPose(keys[a]!.pose, keys[b]!.pose, t);
        gear = keys[t < 0.5 ? a : b]!.gear;
      } else {
        pose = s.pose;
        gear = keys[0]!.gear;
      }
      const text = typeof s.text === 'string' ? s.text : 'setup' in s.text ? (setup[s.text.setup] ?? '') : (cues[s.text.cue] ?? '');
      const kind: Step3['kind'] = typeof s.text !== 'string' && 'setup' in s.text ? 'setup' : 'move';
      return { kind, title: s.title, text, pose: patchPose(pose, s.patch), gear: s.gear ?? gear, focus: s.focus ?? [], view: s.view, check: s.check };
    });
  } else {
    // 자동: 준비 문장은 시작 자세에, 동작 문장은 기준 자세를 차례로(마지막 문장은 돌아오는 자세)
    const K = keys.length;
    steps = [
      ...setup.map((text, i): Step3 => ({ kind: 'setup', title: setup.length > 1 ? `준비 ${i + 1}` : '준비', text, pose: keys[0]!.pose, gear: keys[0]!.gear, focus: i === setup.length - 1 ? targets.stabilizers.slice(0, 3) : [] })),
      ...cues.map((text, i): Step3 => {
        const last = i === cues.length - 1;
        const k = cues.length === 1 ? K - 1 : last && K === 2 ? 0 : Math.min(K - 1, i + 1);
        return { kind: 'move', title: entry.poses[k]?.label ?? `동작 ${i + 1}`, text, pose: keys[k]!.pose, gear: keys[k]!.gear, focus: k === 0 ? [] : targets.primary };
      }),
    ];
    // 컷이 2개보다 적거나 끝 자세가 빠졌으면 기준 자세를 채운다
    if (!steps.some((s) => s.pose === keys[K - 1]!.pose)) steps.push({ kind: 'move', title: entry.poses[K - 1]!.label, text: entry.feel, pose: keys[K - 1]!.pose, gear: keys[K - 1]!.gear, focus: targets.primary });
  }
  return { id, steps: steps.slice(0, MAX_STEPS), targets, checks: spec?.checks ?? [], authored: !!spec };
}

const usesFixedGrip = (gear: Gear[]) => gear.some((g) => (g.k === 'bar' && g.at === 'hands') || g.k === 'dipbars');

/** 한 컷을 계산한다. 철봉·평행봉처럼 손이 고정된 종목은 첫 컷의 손 위치에 몸을 맞춘다 */
export function solveStep(rig: Rig, pose: Pose3, gear: Gear[], first?: Solved): Solved {
  const s = rig.solve(pose);
  if (first && usesFixedGrip(gear)) {
    const want = first.pt.gripL!.clone().add(first.pt.gripR!).multiplyScalar(0.5);
    const have = s.pt.gripL!.clone().add(s.pt.gripR!).multiplyScalar(0.5);
    rig.shift(s, want.sub(have));
  }
  return s;
}

const STAND: Pose3 = {
  torso: 180,
  armL: { upper: [0, 14], fore: [3, 10], grip: 60, fist: 0.15 },
  armR: { upper: [0, 14], fore: [3, 10], grip: 60, fist: 0.15 },
  legL: { thigh: [0, 5], shin: [0, 2], toeOut: 8 },
  legR: { thigh: [0, 5], shin: [0, 2], toeOut: 8 },
};

/** 앞에서 잘 보이는 부위인지(아니면 뒤에서 먼저 보여 준다) */
const FRONT_FIRST: Record<Muscle, boolean> = { chest: true, back: false, shoulders: true, biceps: true, triceps: false, quads: true, hamstrings: false, glutes: false, calves: false, core: true };
const VIEW_NAME: Record<View, string> = { front: '앞', back: '뒤', quarter: '앞 사선', rear: '뒤 사선', side: '옆', sideL: '옆', top: '위' };

/** 근육 카테고리의 부위 지도: 선 자세에서 그 부위의 세부 근육을 칠해 앞·뒤·옆으로 보여 준다 */
export function buildMuscleDemo(m: Muscle): Demo3 {
  const views: View[] = FRONT_FIRST[m] ? ['front', 'quarter', 'back'] : ['back', 'rear', 'front'];
  return {
    id: `muscle:${m}`,
    steps: views.map((view) => ({ kind: 'setup', title: `${VIEW_NAME[view]}에서`, text: '근육 이름을 누르면 그 갈래가 빛납니다. 끌어서 돌려 보세요.', pose: STAND, gear: [], focus: [], view })),
    targets: { primary: GROUP_SUBS[m], synergists: [], stabilizers: [] },
    checks: [],
    authored: true,
  };
}
