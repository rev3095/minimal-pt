// 연령대·성별 비교 기준치.
//
// 체성분(체지방률·BMI): 국민건강영양조사(KNHANES) 2022 DXA 측정, 가중 평균 ± 표준편차.
//   Hong YH 외, Nutrients 2026;18(12):1935, Table 1 (doi 10.3390/nu18121935). 만 19세 이상, 남 1,954명·여 2,512명.
//   DXA 는 인바디(생체전기저항)보다 체지방률을 다소 높게 재는 경향이 있어, 화면에 그 점을 함께 알린다.
// 골격근 비율: 공개된 국내 인바디 골격근량 연령별 통계가 없어, 같은 조사의 체지방률에서
//   (100 − 체지방률) × 골격근/제지방 비(남 0.56, 여 0.53)로 환산했다. 환산값임을 화면에 표시한다.
// 10대(만 19세 미만) BMI는 2017 소아청소년 성장도표(growth.ts)의 같은 나이 중앙값을 쓴다.
// 10대 체지방률·골격근 비율과 훈련량·근력은 공개 통계가 없어 추정 참고치로 남겨 두고 그렇게 표시한다.
// 서버 연동 후에는 훈련량·근력을 실제 사용자 집계로 바꾸면 된다.
import type { KeyLift } from './exercises';
import { clamp } from './format';
import { youthBmiDist } from './growth';
import type { Sex } from './types';

export type AgeBand = '10s' | '20s' | '30s' | '40s' | '50s' | '60s' | '70s';
export const AGE_BAND_LABEL: Record<AgeBand, string> = { '10s': '10대', '20s': '20대', '30s': '30대', '40s': '40대', '50s': '50대', '60s': '60대', '70s': '70대 이상' };

export function ageBand(age: number): AgeBand {
  if (age < 19) return '10s';
  if (age < 30) return '20s';
  if (age < 40) return '30s';
  if (age < 50) return '40s';
  if (age < 60) return '50s';
  if (age < 70) return '60s';
  return '70s';
}

/** [평균, 표준편차] */
export type Dist = [mean: number, sd: number];

export interface CohortSource {
  /** 공개 통계면 false, 추정 참고치면 true */
  isEstimate: boolean;
  /** 짧은 출처 표기(칩·카드 부제) */
  label: string;
  /** 자세한 설명 */
  note: string;
}

export const SOURCE_KNHANES: CohortSource = {
  isEstimate: false,
  label: '국민건강영양조사 2022',
  note: '질병관리청 국민건강영양조사 2022년 DXA 측정(만 19세 이상 4,466명)의 연령대·성별 평균입니다(Hong 외, Nutrients 2026). DXA는 인바디보다 체지방률을 조금 높게 재는 편이라, 인바디로 잰 내 체지방률이 평균보다 다소 낮게 나올 수 있습니다.',
};

export const SOURCE_SMM: CohortSource = {
  isEstimate: false,
  label: '국민건강영양조사 환산',
  note: '골격근량을 직접 잰 국내 공개 통계가 없어, 같은 조사의 체지방률로 제지방 비율을 구하고 골격근 몫(남 56%, 여 53%)을 곱해 환산했습니다.',
};

export const SOURCE_GROWTH: CohortSource = {
  isEstimate: false,
  label: '2017 소아청소년 성장도표',
  note: '질병관리청·대한소아과학회 2017 소아청소년 성장도표의 같은 나이·성별 BMI 중앙값입니다. 분포가 조금 치우쳐 있어 표준편차는 근삿값입니다.',
};

export const SOURCE_ESTIMATE: CohortSource = {
  isEstimate: true,
  label: '추정 참고치',
  note: '공개된 국내 통계가 없어, 일반적인 분포를 근사해 넣은 참고치입니다. 실제 사용자 평균이 아닙니다.',
};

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
  /** 항목별 출처 */
  sources: { body: CohortSource; bmi: CohortSource; smm: CohortSource; training: CohortSource };
}

/** 국민건강영양조사 2022 DXA: 체지방률·BMI [평균, 표준편차]. 70대 이상은 70–79세 값 */
const KNHANES: Record<Sex, Record<Exclude<AgeBand, '10s'>, { pbf: Dist; bmi: Dist }>> = {
  male: {
    '20s': { pbf: [23.9, 6.9], bmi: [25.0, 4.6] },
    '30s': { pbf: [24.8, 6.2], bmi: [25.7, 4.1] },
    '40s': { pbf: [25.0, 5.6], bmi: [25.6, 3.5] },
    '50s': { pbf: [24.6, 5.1], bmi: [25.1, 3.2] },
    '60s': { pbf: [24.6, 5.2], bmi: [24.2, 3.0] },
    '70s': { pbf: [25.9, 5.7], bmi: [23.9, 2.9] },
  },
  female: {
    '20s': { pbf: [31.5, 6.4], bmi: [22.2, 4.4] },
    '30s': { pbf: [31.8, 6.6], bmi: [22.9, 4.4] },
    '40s': { pbf: [32.3, 6.1], bmi: [23.3, 3.9] },
    '50s': { pbf: [33.2, 5.4], bmi: [23.7, 3.3] },
    '60s': { pbf: [34.1, 5.7], bmi: [24.2, 3.4] },
    '70s': { pbf: [34.6, 6.1], bmi: [24.3, 3.3] },
  },
};

/** 10대 체지방률: 공개 통계 없음(추정). BMI는 성장도표를 쓰므로 여기 값은 쓰지 않는다 */
const TEEN: Record<Sex, { pbf: Dist; bmi: Dist }> = {
  male: { pbf: [19, 6], bmi: [22.5, 3.6] },
  female: { pbf: [27, 6.2], bmi: [21.0, 3.2] },
};

/** 골격근량 ÷ 제지방량(인바디 기준 대략값) */
const SMM_OF_FFM: Record<Sex, number> = { male: 0.56, female: 0.53 };

/** 체지방률 분포에서 골격근 비율(%) 분포로 환산 */
export function smmRatioFrom(pbf: Dist, sex: Sex): Dist {
  const k = SMM_OF_FFM[sex];
  return [Math.round((100 - pbf[0]) * k * 10) / 10, Math.round(pbf[1] * k * 10) / 10];
}

const TRAINING: Record<AgeBand, { weeklySets: Dist; sessions: Dist; strengthFactor: number }> = {
  '10s': { weeklySets: [54, 22], sessions: [3.2, 1.3], strengthFactor: 0.92 },
  '20s': { weeklySets: [58, 22], sessions: [3.3, 1.2], strengthFactor: 1.0 },
  '30s': { weeklySets: [52, 20], sessions: [3.1, 1.2], strengthFactor: 0.97 },
  '40s': { weeklySets: [46, 19], sessions: [2.9, 1.1], strengthFactor: 0.9 },
  '50s': { weeklySets: [40, 18], sessions: [2.8, 1.1], strengthFactor: 0.8 },
  '60s': { weeklySets: [32, 16], sessions: [2.6, 1.1], strengthFactor: 0.7 },
  '70s': { weeklySets: [28, 14], sessions: [2.4, 1.0], strengthFactor: 0.6 },
};

const STRENGTH_BASE: Record<Sex, Record<KeyLift, Dist>> = {
  male: { squat: [1.2, 0.35], bench: [0.9, 0.3], deadlift: [1.45, 0.4], ohp: [0.58, 0.17] },
  female: { squat: [0.85, 0.28], bench: [0.5, 0.17], deadlift: [1.0, 0.3], ohp: [0.33, 0.1] },
};

export function getCohort(sex: Sex, age: number): Cohort {
  const band = ageBand(age);
  const teen = band === '10s';
  const body = teen ? TEEN[sex] : KNHANES[sex][band];
  const tr = TRAINING[band];
  const setAdj = sex === 'female' ? -6 : 0;
  const base = STRENGTH_BASE[sex];
  const scale = (d: Dist): Dist => [d[0] * tr.strengthFactor, d[1] * tr.strengthFactor];
  return {
    band,
    sex,
    label: `${AGE_BAND_LABEL[band]} ${sex === 'male' ? '남성' : '여성'}`,
    pbf: body.pbf,
    bmi: teen ? youthBmiDist(sex, age) : body.bmi,
    smmRatio: smmRatioFrom(body.pbf, sex),
    weeklySets: [tr.weeklySets[0] + setAdj, tr.weeklySets[1]],
    sessionsPerWeek: tr.sessions,
    strength: { squat: scale(base.squat), bench: scale(base.bench), deadlift: scale(base.deadlift), ohp: scale(base.ohp) },
    sources: { body: teen ? SOURCE_ESTIMATE : SOURCE_KNHANES, bmi: teen ? SOURCE_GROWTH : SOURCE_KNHANES, smm: teen ? SOURCE_ESTIMATE : SOURCE_SMM, training: SOURCE_ESTIMATE },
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
