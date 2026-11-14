// 만 19세 미만 BMI 판정: 2017 소아청소년 성장도표(질병관리청·대한소아과학회)의 연령별 체질량지수 LMS 값.
// 원 출처: Kim JH 외, Korean J Pediatr 2018;61(5):135-149 (doi 10.3345/kjp.2018.61.5.135), 질병관리청 성장도표 누리집.
// 값은 공식 표를 옮겨 둔 공개 계산 페이지에서 가져왔고, LMS 식으로 계산한 백분위수가 같은 표의 5·50·85·95 백분위수와
// 맞는지 테스트로 확인한다(growth.test 참고).
// 판정 기준(성장도표 이용지침): 5 백분위수 미만 저체중, 85 이상 95 미만 과체중, 95 이상 비만.
import type { Sex } from './types';

type LMS = [L: number, M: number, S: number];

/** 만 10–18세(만 나이 정수) 연령별 BMI LMS */
const LMS_TABLE: Record<Sex, Record<number, LMS>> = {
  male: {
    10: [-0.1828, 18.3862, 0.137],
    11: [0.014, 19.1356, 0.1432],
    12: [0.1009, 19.7966, 0.1454],
    13: [0.0879, 20.3193, 0.1435],
    14: [0.0551, 20.7616, 0.1381],
    15: [0.0686, 21.174, 0.131],
    16: [0.1283, 21.5696, 0.125],
    17: [0.2417, 21.9445, 0.1207],
    18: [0.3824, 22.3005, 0.117],
  },
  female: {
    10: [-0.3196, 17.8202, 0.1349],
    11: [-0.2055, 18.4741, 0.1388],
    12: [-0.1841, 19.1168, 0.1388],
    13: [-0.1641, 19.7377, 0.1355],
    14: [-0.0802, 20.3049, 0.13],
    15: [0.023, 20.7675, 0.1236],
    16: [0.045, 21.0433, 0.1183],
    17: [-0.1287, 21.0754, 0.115],
    18: [-0.368, 21.0362, 0.1126],
  },
};

export const GROWTH_AGE_RANGE = [10, 18] as const;

function lmsOf(sex: Sex, age: number): LMS {
  const a = Math.min(GROWTH_AGE_RANGE[1], Math.max(GROWTH_AGE_RANGE[0], Math.floor(age)));
  return LMS_TABLE[sex][a]!;
}

/** LMS 로 BMI → 표준점수(z) */
export function bmiZ(bmi: number, sex: Sex, age: number): number {
  const [L, M, S] = lmsOf(sex, age);
  return Math.abs(L) < 1e-6 ? Math.log(bmi / M) / S : ((bmi / M) ** L - 1) / (L * S);
}

/** 표준점수(z) → 그 백분위수에 해당하는 BMI */
export function bmiAtZ(z: number, sex: Sex, age: number): number {
  const [L, M, S] = lmsOf(sex, age);
  return Math.abs(L) < 1e-6 ? M * Math.exp(S * z) : M * (1 + L * S * z) ** (1 / L);
}

/** 표준정규 누적분포 (Abramowitz–Stegun 근사) */
function phi(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

const Z = { p5: -1.6449, p85: 1.0364, p95: 1.6449 };

export type YouthBmiStatus = 'under' | 'normal' | 'over' | 'obese';
export const YOUTH_BMI_TEXT: Record<YouthBmiStatus, string> = { under: '저체중', normal: '정상', over: '과체중', obese: '비만' };

export interface YouthBmi {
  /** 판정에 쓴 만 나이(10세 미만은 10세, 18세 초과는 18세 값) */
  age: number;
  /** 같은 나이·성별에서 이 BMI보다 낮은 비율(%) */
  percentile: number;
  status: YouthBmiStatus;
  /** 기준선 BMI */
  p5: number;
  p50: number;
  p85: number;
  p95: number;
}

export function youthBmi(bmi: number, sex: Sex, age: number): YouthBmi {
  const z = bmiZ(bmi, sex, age);
  const percentile = Math.round(phi(z) * 1000) / 10;
  const status: YouthBmiStatus = z < Z.p5 ? 'under' : z >= Z.p95 ? 'obese' : z >= Z.p85 ? 'over' : 'normal';
  const at = (zz: number) => Math.round(bmiAtZ(zz, sex, age) * 10) / 10;
  return {
    age: Math.min(GROWTH_AGE_RANGE[1], Math.max(GROWTH_AGE_RANGE[0], Math.floor(age))),
    percentile,
    status,
    p5: at(Z.p5),
    p50: at(0),
    p85: at(Z.p85),
    p95: at(Z.p95),
  };
}

/** 비교 화면용 [중앙값, 대략적 표준편차]. 분포가 약간 치우쳐 있어 근사값이다 */
export function youthBmiDist(sex: Sex, age: number): [number, number] {
  const [, M, S] = lmsOf(sex, age);
  return [Math.round(M * 10) / 10, Math.round(M * S * 10) / 10];
}
