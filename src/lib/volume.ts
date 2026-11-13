// 부위별 주간 세트 범위(볼륨) 추천. 규칙과 근거는 docs/research/volume_rules.md.
// 입력: 경력 × 목적 × 나이 × 체성분(인바디) → 부위당 주간 세트 [하한, 상한]
// 성별로는 조정하지 않는다: 근비대·하체 근력 증가율은 남녀가 비슷하다(roberts2020).
import type { FatLevel, MuscleLevel } from './body';
import { MUSCLES } from './format';
import type { Goal, Level, Muscle } from './types';

export type Purpose = 'strength' | 'hypertrophy' | 'fatloss' | 'health';

export const PURPOSE_OF: Record<Goal, Purpose> = {
  bulk: 'hypertrophy',
  recomp: 'hypertrophy',
  cut: 'fatloss',
  maintain: 'health',
  strength: 'strength',
};

export const PURPOSE_LABEL: Record<Purpose, string> = { strength: '근력', hypertrophy: '근비대', fatloss: '감량', health: '건강' };

/** 큰 근육(가슴·등·어깨·대퇴사두·햄스트링·둔근) 부위당 주간 세트 기준표 */
const BASE: Record<Purpose, Record<Level, [number, number]>> = {
  strength: { beginner: [6, 10], intermediate: [8, 14], advanced: [10, 16] },
  hypertrophy: { beginner: [8, 12], intermediate: [10, 16], advanced: [12, 20] },
  fatloss: { beginner: [6, 10], intermediate: [8, 14], advanced: [10, 16] },
  health: { beginner: [4, 8], intermediate: [6, 10], advanced: [6, 10] },
};

export const MAJOR: Muscle[] = ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes'];
export const isMajor = (m: Muscle) => MAJOR.includes(m);

export interface VolumeInput {
  level: Level;
  goal: Goal;
  age: number;
  fatLevel?: FatLevel;
  muscleLevel?: MuscleLevel;
}

export interface VolumePlan {
  purpose: Purpose;
  /** 실제 적용한 경력(근육 발달이면 한 단계 올릴 수 있음) */
  level: Level;
  targets: Record<Muscle, [number, number]>;
  /** 보완 종목에 쓸 반복 범위(목적·나이 반영) */
  prescription: { compound: [number, number]; isolation: [number, number] };
  /** 화면에 보여 줄 적용 규칙 설명 */
  notes: string[];
}

export function volumePlan(input: VolumeInput): VolumePlan {
  const { goal, age, fatLevel, muscleLevel } = input;
  let level = input.level;
  let purpose = PURPOSE_OF[goal];
  const notes: string[] = [];

  // R7: 근육이 이미 발달한 중급자는 상급 범위까지 허용
  if (muscleLevel === 'high' && level === 'intermediate') {
    level = 'advanced';
    notes.push('근육량이 표준보다 많아 상급 볼륨 범위를 적용했습니다.');
  }

  // R5: 리컴포지션, 또는 근육 부족 + 체지방 과다 → 근비대 기준의 하단으로 좁게(열량이 부족한 상태라 회복 여유가 작다)
  const recompLike = goal === 'recomp' || (muscleLevel === 'low' && (fatLevel === 'over' || fatLevel === 'obese') && (goal === 'cut' || goal === 'maintain'));
  if (recompLike) purpose = 'hypertrophy';

  let [lo, hi] = BASE[purpose][level];
  if (recompLike) {
    hi = lo + 2;
    notes.push('체지방은 줄이고 근육은 늘리는 시기라 근비대 볼륨의 하단으로 잡았습니다(열량이 부족하면 회복 여유가 작음).');
  }

  // R2·R3: 나이. 하한은 유지하고 상한만 낮춘다(회복을 고려)
  if (age >= 65) {
    hi -= 4;
    notes.push('65세 이상이라 상한을 4세트 낮췄습니다. 하한부터 시작해 천천히 늘리고, 복합 종목은 7–12회로 합니다.');
  } else if (age >= 50) {
    hi -= 2;
    notes.push('50대 이상이라 회복을 고려해 상한을 2세트 낮췄습니다.');
  }

  // 정리: 하한 2 이상, 범위 폭 2 이상, 상한 20 이하
  lo = Math.max(2, lo);
  hi = Math.min(20, Math.max(lo + 2, hi));

  // 작은 근육(이두·삼두·종아리·코어)은 복합 종목에서 협응근으로 자극받으므로 직접 세트를 적게
  const smallLo = Math.max(2, Math.round(lo * 0.5));
  const smallHi = Math.max(smallLo + 2, Math.round(hi * 0.67));
  const targets = Object.fromEntries(MUSCLES.map((m) => [m, isMajor(m) ? [lo, hi] : [smallLo, smallHi]])) as Record<Muscle, [number, number]>;
  // R3: 65세 이상 반복 범위(Borde 2015 메타분석): 복합 7–12회(근력 목적 7–9회), 고립 10–15회
  const prescription = age >= 65 ? { compound: (purpose === 'strength' ? [7, 9] : [7, 12]) as [number, number], isolation: [10, 15] as [number, number] } : PRESCRIPTION[purpose];
  return { purpose, level, targets, prescription, notes };
}

/** 목적별 반복 범위(복합·고립)와 세트 강도. 보완 종목의 반복 범위를 정할 때 쓴다 */
export const PRESCRIPTION: Record<Purpose, { compound: [number, number]; isolation: [number, number] }> = {
  strength: { compound: [3, 6], isolation: [8, 12] },
  hypertrophy: { compound: [6, 12], isolation: [10, 15] },
  fatloss: { compound: [8, 12], isolation: [10, 15] },
  health: { compound: [8, 15], isolation: [10, 15] },
};
