// 연령대·성별 비교 기준치.
//
// 중요: 아래 숫자는 실제 Minimal PT 사용자 평균이 아니다. 서버가 붙기 전까지 화면을 채우기 위한
// "추정 참고치"로, 국내 성인 체성분·일반 헬스 이용자의 대략적인 분포를 근사해 넣었다.
// 서버 연동 후에는 fetchCohort() 가 실제 집계값을 돌려주도록 이 파일만 바꾸면 된다.
// UI 는 COHORT_SOURCE.isEstimate 를 보고 "추정 참고치" 표시를 붙인다.
import type { KeyLift } from './exercises';
import { clamp } from './format';
import type { Sex } from './types';

export const COHORT_SOURCE = {
  isEstimate: true,
  label: '추정 참고치',
  note: '실제 사용자 평균이 아닌, 연령대·성별 일반 분포를 근사한 참고치입니다. 서버 연동 후 실제 사용자 집계로 바뀝니다.',
};

export type AgeBand = '10s' | '20s' | '30s' | '40s' | '50s' | '60s';
export const AGE_BAND_LABEL: Record<AgeBand, string> = { '10s': '10대', '20s': '20대', '30s': '30대', '40s': '40대', '50s': '50대', '60s': '60대 이상' };

export function ageBand(age: number): AgeBand {
  if (age < 20) return '10s';
  if (age < 30) return '20s';
  if (age < 40) return '30s';
  if (age < 50) return '40s';
  if (age < 60) return '50s';
  return '60s';
}

/** [평균, 표준편차] */
export type Dist = [mean: number, sd: number];

export interface Cohort {
  band: AgeBand;
  sex: Sex;
  label: string;
  pbf: Dist;
  /** 골격근량 / 체중 % */
  smmRatio: Dist;
  bmi: Dist;
  /** 주간 총 세트 수 */
  weeklySets: Dist;
  sessionsPerWeek: Dist;
  /** 체중 대비 추정 1RM 배수 */
  strength: Record<KeyLift, Dist>;
}

type BodyRow = { pbf: Dist; smmRatio: Dist; bmi: Dist };

const BODY: Record<Sex, Record<AgeBand, BodyRow>> = {
  male: {
    '10s': { pbf: [19, 6], smmRatio: [44.5, 3.5], bmi: [22.5, 3.6] },
    '20s': { pbf: [21, 6], smmRatio: [44, 3.5], bmi: [24.0, 3.6] },
    '30s': { pbf: [23, 6], smmRatio: [43, 3.5], bmi: [25.0, 3.6] },
    '40s': { pbf: [23.5, 5.8], smmRatio: [42.5, 3.4], bmi: [24.9, 3.3] },
    '50s': { pbf: [24, 5.6], smmRatio: [41.5, 3.4], bmi: [24.6, 3.0] },
    '60s': { pbf: [25, 5.5], smmRatio: [40, 3.4], bmi: [24.2, 2.9] },
  },
  female: {
    '10s': { pbf: [27, 6.2], smmRatio: [38.5, 3.2], bmi: [21.0, 3.2] },
    '20s': { pbf: [28, 6.5], smmRatio: [38, 3.2], bmi: [21.8, 3.6] },
    '30s': { pbf: [29.5, 6.5], smmRatio: [37.5, 3.2], bmi: [22.5, 3.7] },
    '40s': { pbf: [31, 6.3], smmRatio: [36.5, 3.1], bmi: [23.2, 3.5] },
    '50s': { pbf: [33, 6.0], smmRatio: [35.5, 3.0], bmi: [23.8, 3.3] },
    '60s': { pbf: [35, 5.8], smmRatio: [34, 3.0], bmi: [24.4, 3.2] },
  },
};

const TRAINING: Record<AgeBand, { weeklySets: Dist; sessions: Dist; strengthFactor: number }> = {
  '10s': { weeklySets: [54, 22], sessions: [3.2, 1.3], strengthFactor: 0.92 },
  '20s': { weeklySets: [58, 22], sessions: [3.3, 1.2], strengthFactor: 1.0 },
  '30s': { weeklySets: [52, 20], sessions: [3.1, 1.2], strengthFactor: 0.97 },
  '40s': { weeklySets: [46, 19], sessions: [2.9, 1.1], strengthFactor: 0.9 },
  '50s': { weeklySets: [40, 18], sessions: [2.8, 1.1], strengthFactor: 0.8 },
  '60s': { weeklySets: [32, 16], sessions: [2.6, 1.1], strengthFactor: 0.7 },
};

const STRENGTH_BASE: Record<Sex, Record<KeyLift, Dist>> = {
  male: { squat: [1.2, 0.35], bench: [0.9, 0.3], deadlift: [1.45, 0.4], ohp: [0.58, 0.17] },
  female: { squat: [0.85, 0.28], bench: [0.5, 0.17], deadlift: [1.0, 0.3], ohp: [0.33, 0.1] },
};

export function getCohort(sex: Sex, age: number): Cohort {
  const band = ageBand(age);
  const body = BODY[sex][band];
  const tr = TRAINING[band];
  const setAdj = sex === 'female' ? -6 : 0;
  const base = STRENGTH_BASE[sex];
  const scale = (d: Dist): Dist => [d[0] * tr.strengthFactor, d[1] * tr.strengthFactor];
  return {
    band,
    sex,
    label: `${AGE_BAND_LABEL[band]} ${sex === 'male' ? '남성' : '여성'}`,
    ...body,
    weeklySets: [tr.weeklySets[0] + setAdj, tr.weeklySets[1]],
    sessionsPerWeek: tr.sessions,
    strength: { squat: scale(base.squat), bench: scale(base.bench), deadlift: scale(base.deadlift), ohp: scale(base.ohp) },
  };
}

/** 표준정규 누적분포 (Abramowitz–Stegun 근사) */
function phi(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

/** 이 값보다 낮은 사람의 비율(0–100). 정규분포 가정. */
export function percentileBelow(value: number, [mean, sd]: Dist): number {
  return clamp(phi((value - mean) / sd) * 100, 1, 99);
}

/**
 * "상위 N%" 로 바꾼다. higherIsBetter 가 false 면(체지방률처럼) 낮을수록 상위다.
 */
export function topPercent(value: number, dist: Dist, higherIsBetter: boolean): number {
  const below = percentileBelow(value, dist);
  return Math.round(higherIsBetter ? 100 - below : below);
}
