// 인바디 수치 해석: 표준 대비 비율, 체형(C/I/D), 목표, 조절량, 섭취 가이드.
// 표준값은 인바디 결과지가 쓰는 방식(신장 기준 표준 체중)을 근사한 추정치다.
import type { Goal, InBodyRecord, Profile, Sex } from './types';
import { parseDate, round } from './format';
import { YOUTH_BMI_TEXT, youthBmi, type YouthBmi } from './growth';

export type FatLevel = 'low' | 'normal' | 'over' | 'obese';
export type MuscleLevel = 'low' | 'normal' | 'high';
export type Shape = 'C' | 'I' | 'D';

export interface Standards {
  weight: number;
  smm: number;
  fat: number;
}

export interface BodyAnalysis {
  bmi: number;
  /** 체지방률 % */
  pbf: number;
  /** 제지방량 kg */
  ffm: number;
  ffmi: number;
  /** 골격근량 / 체중 % */
  smmRatio: number;
  std: Standards;
  /** 표준 대비 % (100 = 표준) */
  weightPct: number;
  smmPct: number;
  fatPct: number;
  shape: Shape;
  fatLevel: FatLevel;
  muscleLevel: MuscleLevel;
  /** 분석이 권하는 목표 */
  suggestedGoal: Goal;
  /** 실제 적용 목표 (사용자 선택 우선) */
  goal: Goal;
  reasons: string[];
  /** 표준에 맞추려면 조절할 양 kg. 지방은 음수면 감량, 근육은 양수면 증량 */
  control: { fat: number; muscle: number };
  bmr: number;
  tdee: number;
  targetKcal: number;
  /** 만 19세 미만(성장기) */
  youth: boolean;
  /** 만 19세 미만: 2017 소아청소년 성장도표 BMI 판정 */
  youthBmi?: YouthBmi;
  proteinG: number;
}

/** 정상 범위(표준 대비 %) */
export const NORMAL_RANGE = {
  weight: [85, 115] as [number, number],
  smm: [90, 110] as [number, number],
  fat: [80, 160] as [number, number],
};

/** 체지방률 정상 범위 % */
export const PBF_RANGE: Record<Sex, [number, number]> = { male: [10, 20], female: [18, 28] };
const PBF_TARGET: Record<Sex, number> = { male: 15, female: 23 };

/** 만 19세 미만: 성장기 안내·열량 제한 해제·보충제 비권장 */
export const isYouth = (age: number) => age < 19;

export function ageOf(profile: Profile, on?: string): number {
  const year = on ? parseDate(on).getFullYear() : new Date().getFullYear();
  return year - profile.birthYear;
}

export function standards(profile: Profile): Standards {
  const h = profile.heightCm / 100;
  const male = profile.sex === 'male';
  const weight = (male ? 22 : 21) * h * h;
  return {
    weight,
    smm: weight * (male ? 0.45 : 0.4),
    fat: weight * (male ? 0.15 : 0.23),
  };
}

export const pbfOf = (r: Pick<InBodyRecord, 'weight' | 'fatMass'>) => (r.weight > 0 ? (r.fatMass / r.weight) * 100 : 0);

function fatLevelOf(sex: Sex, pbf: number): FatLevel {
  const [lo, hi] = PBF_RANGE[sex];
  if (pbf < lo) return 'low';
  if (pbf <= hi) return 'normal';
  if (pbf <= hi + 5) return 'over';
  return 'obese';
}

/** 인바디 막대 그래프에서 세 막대 끝의 상대 위치로 체형을 판정한다. */
function shapeOf(weightPct: number, smmPct: number, fatPct: number): Shape {
  const zw = (weightPct - 100) / 15;
  const zs = (smmPct - 100) / 10;
  const zf = fatPct >= 100 ? (fatPct - 100) / 60 : (fatPct - 100) / 20;
  const gap = 0.35;
  if (zs < zw - gap && zs < zf - gap) return 'C';
  if (zs > zw + gap && zs > zf + gap) return 'D';
  return 'I';
}

export function analyze(profile: Profile, rec: InBodyRecord): BodyAnalysis {
  const h = profile.heightCm / 100;
  const std = standards(profile);
  const pbf = pbfOf(rec);
  const ffm = rec.weight - rec.fatMass;
  const weightPct = (rec.weight / std.weight) * 100;
  const smmPct = (rec.smm / std.smm) * 100;
  const fatPct = (rec.fatMass / std.fat) * 100;
  const fatLevel = fatLevelOf(profile.sex, pbf);
  const muscleLevel: MuscleLevel = smmPct < 90 ? 'low' : smmPct <= 110 ? 'normal' : 'high';
  const shape = shapeOf(weightPct, smmPct, fatPct);

  const reasons: string[] = [];
  let suggestedGoal: Goal;
  const [pLo, pHi] = PBF_RANGE[profile.sex];
  const pbfTxt = `체지방률 ${round(pbf)}%`;
  const smmTxt = `골격근량 표준 대비 ${Math.round(smmPct)}%`;

  if (fatLevel === 'obese') {
    suggestedGoal = 'cut';
    reasons.push(`${pbfTxt}로 정상 범위(${pLo}–${pHi}%)를 크게 넘습니다. 감량이 우선입니다.`);
    if (muscleLevel === 'low') reasons.push(`${smmTxt}로 근육도 부족해, 감량 중 근력 운동을 반드시 병행합니다.`);
  } else if (fatLevel === 'over') {
    if (muscleLevel === 'low') {
      suggestedGoal = 'recomp';
      reasons.push(`${pbfTxt}로 다소 높고 ${smmTxt}로 근육은 부족합니다. 체중보다 구성을 바꾸는 쪽이 맞습니다.`);
    } else {
      suggestedGoal = 'cut';
      reasons.push(`${pbfTxt}로 정상 범위(${pLo}–${pHi}%)를 넘습니다. 근육량은 충분하니 지방만 덜어냅니다.`);
    }
  } else if (fatLevel === 'normal') {
    if (muscleLevel === 'low') {
      suggestedGoal = 'bulk';
      reasons.push(`${pbfTxt}로 정상이지만 ${smmTxt}로 근육이 부족합니다. 근육을 늘릴 여유가 있습니다.`);
    } else if (muscleLevel === 'high') {
      suggestedGoal = 'maintain';
      reasons.push(`${pbfTxt}, ${smmTxt}로 이미 좋은 체성분입니다. 유지하며 기록을 올립니다.`);
    } else if (pbf > (pLo + pHi) / 2) {
      suggestedGoal = 'recomp';
      reasons.push(`${pbfTxt}로 정상 범위의 위쪽입니다. 지방을 조금 줄이며 근육을 늘립니다.`);
    } else {
      suggestedGoal = 'bulk';
      reasons.push(`${pbfTxt}로 낮은 편이고 근육량은 표준입니다. 근육을 더 올리기 좋은 상태입니다.`);
    }
  } else {
    suggestedGoal = 'bulk';
    reasons.push(`${pbfTxt}로 정상 범위(${pLo}–${pHi}%)보다 낮습니다. 충분히 먹으며 근육을 늘립니다.`);
  }

  const goal = profile.goalOverride ?? suggestedGoal;

  // 만 19세 미만: 성장기라 성인 체지방 기준으로 판정이 정확하지 않고, 열량을 줄이는 다이어트는 비만·섭식장애 위험을
  // 함께 키울 수 있어(aap2016) 목표 열량을 유지 열량 아래로 내리지 않는다.
  const age = ageOf(profile, rec.date);
  const youth = isYouth(age);
  const yb = youth ? youthBmi(rec.weight / (h * h), profile.sex, age) : undefined;
  if (yb) {
    reasons.push(
      `소아청소년 성장도표(2017) 기준 BMI는 만 ${yb.age}세 ${profile.sex === 'male' ? '남자' : '여자'} ${Math.round(yb.percentile)}백분위수로 ${YOUTH_BMI_TEXT[yb.status]}입니다(정상 ${yb.p5}–${yb.p85} 미만).`,
    );
    reasons.push('성장기(만 19세 미만)라 체지방 판정은 성인 기준의 참고치이고, 열량을 줄이는 대신 유지 열량을 먹으며 활동량으로 조절합니다.');
  }

  // 표준 체지방률에 맞추려면 덜어낼 지방(제지방량은 유지된다고 가정), 표준 골격근량까지 부족한 근육
  const targetPbf = PBF_TARGET[profile.sex] / 100;
  const targetFat = (ffm * targetPbf) / (1 - targetPbf);
  const fatControl = pbf > pHi ? targetFat - rec.fatMass : pbf < pLo ? targetFat - rec.fatMass : 0;
  const muscleControl = rec.smm < std.smm ? std.smm - rec.smm : 0;

  const bmr = rec.bmr && rec.bmr > 0 ? rec.bmr : 370 + 21.6 * ffm;
  const tdee = bmr * (1.2 + 0.075 * profile.daysPerWeek);
  const kcalFactor: Record<Goal, number> = { cut: 0.8, recomp: 0.95, bulk: 1.1, maintain: 1, strength: 1 };
  const proteinPerKg: Record<Goal, number> = { cut: 2.0, recomp: 2.0, bulk: 1.8, maintain: 1.6, strength: 1.8 };

  return {
    bmi: rec.weight / (h * h),
    pbf,
    ffm,
    ffmi: ffm / (h * h),
    smmRatio: (rec.smm / rec.weight) * 100,
    std,
    weightPct,
    smmPct,
    fatPct,
    shape,
    fatLevel,
    muscleLevel,
    suggestedGoal,
    goal,
    reasons,
    control: { fat: fatControl, muscle: muscleControl },
    bmr,
    tdee,
    targetKcal: Math.round((tdee * (youth ? Math.max(1, kcalFactor[goal]) : kcalFactor[goal])) / 10) * 10,
    youth,
    youthBmi: yb,
    proteinG: Math.round((rec.weight * proteinPerKg[goal]) / 5) * 5,
  };
}

export const SHAPE_TEXT: Record<Shape, { title: string; desc: string }> = {
  C: { title: 'C형 · 근육 부족형', desc: '체중·체지방에 비해 골격근 막대가 짧습니다.' },
  I: { title: 'I형 · 균형형', desc: '체중·골격근·체지방이 비슷한 비율입니다.' },
  D: { title: 'D형 · 근육형', desc: '체중·체지방에 비해 골격근 막대가 깁니다.' },
};

export const FAT_LEVEL_TEXT: Record<FatLevel, string> = { low: '낮음', normal: '정상', over: '높음', obese: '매우 높음' };
export const MUSCLE_LEVEL_TEXT: Record<MuscleLevel, string> = { low: '부족', normal: '표준', high: '발달' };

/** 입력 검증: 말이 안 되는 조합을 걸러낸다. */
export function validateInBody(input: { weight: number; smm: number; fatMass: number }): string | null {
  const { weight, smm, fatMass } = input;
  if (!(weight >= 25 && weight <= 250)) return '체중은 25–250kg 사이로 입력하세요.';
  if (!(smm >= 8 && smm <= 80)) return '골격근량은 8–80kg 사이로 입력하세요.';
  if (!(fatMass >= 1 && fatMass <= 150)) return '체지방량은 1–150kg 사이로 입력하세요.';
  if (smm + fatMass >= weight) return '골격근량과 체지방량의 합이 체중보다 클 수 없습니다.';
  if (smm > (weight - fatMass) * 0.7) return '골격근량이 제지방량에 비해 너무 큽니다. 수치를 다시 확인하세요.';
  return null;
}
