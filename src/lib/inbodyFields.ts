// 인바디 결과지 항목 정의. 입력 화면, 사진 판독 결과 변환, 백업 검증이 모두 이 목록을 쓴다.
// 순서와 묶음은 인바디(InBody 270/570 계열) 결과지의 칸 배치를 따른다.
import type { InBodyDetails, InBodyRecord } from './types';

/** 체중·골격근량·체지방량(필수)과 예전부터 있던 선택 3개는 InBodyRecord 의 기본 필드, 나머지는 details 에 둔다. */
export type CoreKey = 'weight' | 'smm' | 'fatMass' | 'bmr' | 'visceral' | 'score';
export type DetailKey = keyof InBodyDetails;
export type FieldKey = CoreKey | DetailKey;

export interface FieldDef {
  key: FieldKey;
  label: string;
  unit: string;
  /** 결과지 영문 표기(판독 안내·도움말용) */
  en: string;
  /** 정수로 저장 */
  integer?: boolean;
  /** 허용 범위. 벗어나면 잘못 읽었거나 잘못 입력한 값으로 본다. */
  range: [number, number];
}

export interface SectionDef {
  id: string;
  title: string;
  /** 결과지에서 이 칸이 어디 있는지 */
  hint: string;
  fields: FieldKey[];
}

const f = (key: FieldKey, label: string, unit: string, en: string, range: [number, number], integer = false): FieldDef => ({ key, label, unit, en, range, integer });

export const FIELDS: FieldDef[] = [
  f('weight', '체중', 'kg', 'Weight', [25, 250]),
  f('smm', '골격근량', 'kg', 'Skeletal Muscle Mass', [8, 80]),
  f('fatMass', '체지방량', 'kg', 'Body Fat Mass', [1, 150]),
  f('bodyWater', '체수분', 'L', 'Total Body Water', [10, 90]),
  f('protein', '단백질', 'kg', 'Protein', [2, 30]),
  f('minerals', '무기질', 'kg', 'Minerals', [0.5, 10]),
  f('pbf', '체지방률', '%', 'Percent Body Fat', [2, 70]),
  f('ffm', '제지방량', 'kg', 'Fat Free Mass', [20, 150]),
  f('leanRightArm', '오른팔 근육', 'kg', 'Right Arm (lean)', [0.5, 10]),
  f('leanLeftArm', '왼팔 근육', 'kg', 'Left Arm (lean)', [0.5, 10]),
  f('leanTrunk', '몸통 근육', 'kg', 'Trunk (lean)', [8, 60]),
  f('leanRightLeg', '오른다리 근육', 'kg', 'Right Leg (lean)', [2, 25]),
  f('leanLeftLeg', '왼다리 근육', 'kg', 'Left Leg (lean)', [2, 25]),
  f('fatRightArm', '오른팔 체지방', 'kg', 'Right Arm (fat)', [0.1, 15]),
  f('fatLeftArm', '왼팔 체지방', 'kg', 'Left Arm (fat)', [0.1, 15]),
  f('fatTrunk', '몸통 체지방', 'kg', 'Trunk (fat)', [0.5, 70]),
  f('fatRightLeg', '오른다리 체지방', 'kg', 'Right Leg (fat)', [0.3, 30]),
  f('fatLeftLeg', '왼다리 체지방', 'kg', 'Left Leg (fat)', [0.3, 30]),
  f('bmr', '기초대사량', 'kcal', 'Basal Metabolic Rate', [700, 4000], true),
  f('whr', '복부지방률', '', 'Waist-Hip Ratio', [0.6, 1.3]),
  f('visceral', '내장지방레벨', '', 'Visceral Fat Level', [1, 20], true),
  f('score', '인바디 점수', '점', 'InBody Score', [30, 100], true),
];

export const FIELD = Object.fromEntries(FIELDS.map((x) => [x.key, x])) as Record<FieldKey, FieldDef>;

export const SECTIONS: SectionDef[] = [
  { id: 'core', title: '골격근·지방분석', hint: '결과지 가운데 막대그래프 3줄', fields: ['weight', 'smm', 'fatMass'] },
  { id: 'composition', title: '체성분분석', hint: '결과지 맨 위 표', fields: ['bodyWater', 'protein', 'minerals', 'ffm'] },
  { id: 'obesity', title: '비만분석', hint: '막대그래프 아래 BMI·체지방률', fields: ['pbf'] },
  { id: 'segLean', title: '부위별 근육분석', hint: '사람 모양 그림(근육)', fields: ['leanRightArm', 'leanLeftArm', 'leanTrunk', 'leanRightLeg', 'leanLeftLeg'] },
  { id: 'segFat', title: '부위별 체지방분석', hint: '사람 모양 그림(체지방)', fields: ['fatRightArm', 'fatLeftArm', 'fatTrunk', 'fatRightLeg', 'fatLeftLeg'] },
  { id: 'research', title: '연구항목 · 점수', hint: '결과지 오른쪽 위·아래', fields: ['bmr', 'whr', 'visceral', 'score'] },
];

export type FieldValues = Partial<Record<FieldKey, number>>;

/** 결과지 표기에 맞춘 자릿수: 정수 항목은 정수, 복부지방률은 소수 둘째 자리, 나머지는 첫째 자리 */
export function roundField(key: FieldKey, v: number): number {
  if (FIELD[key].integer) return Math.round(v);
  const p = key === 'whr' ? 100 : 10;
  return Math.round(v * p) / p;
}

export interface ApplyDecision {
  /** 핵심 3개가 있고 검증을 통과해 확인 없이 바로 저장해도 되는지 */
  ok: boolean;
  values: FieldValues;
  /** 범위를 벗어나 버린 항목 */
  dropped: FieldKey[];
  /** 바로 저장하지 않은 이유(사용자에게 보여 줌) */
  problems: string[];
}

/**
 * 사진에서 읽은 값을 바로 저장해도 되는지 판단한다.
 * 선택 항목이 범위를 벗어나면 그 항목만 버리고, 핵심 3개가 없거나 어긋나면 입력 칸만 채운다.
 */
export function decideApply(read: FieldValues): ApplyDecision {
  const bad = outOfRange(read);
  const core: FieldKey[] = ['weight', 'smm', 'fatMass'];
  const kept = Object.fromEntries(Object.entries(read).filter(([k, x]) => x !== undefined && !bad.includes(k as FieldKey))) as FieldValues;
  const values = fillDerived(kept);
  const problems: string[] = [];
  const missing = core.filter((k) => values[k] === undefined);
  if (missing.length) problems.push(`${missing.map((k) => FIELD[k].label).join(', ')}을(를) 읽지 못했습니다.`);
  const badCore = bad.filter((k) => core.includes(k));
  if (badCore.length) problems.push(`${badCore.map((k) => FIELD[k].label).join(', ')} 값이 범위를 벗어납니다.`);
  problems.push(...consistencyIssues(values));
  return { ok: problems.length === 0, values, dropped: bad.filter((k) => !core.includes(k)), problems };
}

/** 범위를 벗어난 항목 */
export function outOfRange(values: FieldValues): FieldKey[] {
  return (Object.keys(values) as FieldKey[]).filter((k) => {
    const v = values[k];
    if (v === undefined) return false;
    const [lo, hi] = FIELD[k].range;
    return !(v >= lo && v <= hi);
  });
}

/**
 * 비어 있는 핵심 값을 다른 항목으로 채운다.
 * - 체지방량 = 체중 × 체지방률 (또는 체중 − 제지방량)
 * - 체중 = 체수분 + 단백질 + 무기질 + 체지방량 (인바디 체성분분석 표의 정의)
 */
export function fillDerived(v: FieldValues): FieldValues {
  const out = { ...v };
  if (out.fatMass === undefined && out.weight !== undefined && out.pbf !== undefined) out.fatMass = roundField('fatMass', (out.weight * out.pbf) / 100);
  if (out.fatMass === undefined && out.weight !== undefined && out.ffm !== undefined) out.fatMass = roundField('fatMass', out.weight - out.ffm);
  if (out.weight === undefined && out.bodyWater !== undefined && out.protein !== undefined && out.minerals !== undefined && out.fatMass !== undefined) {
    out.weight = roundField('weight', out.bodyWater + out.protein + out.minerals + out.fatMass);
  }
  return out;
}

/** 서로 맞아야 하는 항목들이 어긋나면 이유를 돌려준다. 잘못 읽은 숫자를 잡아내는 데 쓴다. */
export function consistencyIssues(v: FieldValues): string[] {
  const issues: string[] = [];
  const { weight, fatMass, smm, bodyWater, protein, minerals, pbf, ffm } = v;
  if (weight !== undefined && bodyWater !== undefined && protein !== undefined && minerals !== undefined && fatMass !== undefined) {
    const sum = bodyWater + protein + minerals + fatMass;
    if (Math.abs(sum - weight) > 1.5) issues.push(`체수분·단백질·무기질·체지방량의 합(${sum.toFixed(1)}kg)이 체중(${weight}kg)과 다릅니다.`);
  }
  if (weight !== undefined && fatMass !== undefined && pbf !== undefined) {
    const calc = (fatMass / weight) * 100;
    if (Math.abs(calc - pbf) > 1.5) issues.push(`체지방률(${pbf}%)이 체지방량÷체중(${calc.toFixed(1)}%)과 다릅니다.`);
  }
  if (weight !== undefined && fatMass !== undefined && ffm !== undefined && Math.abs(weight - fatMass - ffm) > 1.5) {
    issues.push(`제지방량(${ffm}kg)이 체중−체지방량(${(weight - fatMass).toFixed(1)}kg)과 다릅니다.`);
  }
  if (weight !== undefined && smm !== undefined && fatMass !== undefined && smm + fatMass >= weight) issues.push('골격근량과 체지방량의 합이 체중보다 큽니다.');
  return issues;
}

/** 기록 → 입력값 */
export function recordToValues(r: InBodyRecord): FieldValues {
  return { weight: r.weight, smm: r.smm, fatMass: r.fatMass, bmr: r.bmr, visceral: r.visceral, score: r.score, ...r.details };
}

/** 입력값 → 기록에 넣을 부분. 핵심 3개가 없으면 null */
export function valuesToRecord(v: FieldValues): Pick<InBodyRecord, 'weight' | 'smm' | 'fatMass' | 'bmr' | 'visceral' | 'score' | 'details'> | null {
  const { weight, smm, fatMass, bmr, visceral, score, ...rest } = v;
  if (weight === undefined || smm === undefined || fatMass === undefined) return null;
  const details = Object.fromEntries(Object.entries(rest).filter(([, x]) => x !== undefined)) as InBodyDetails;
  return { weight, smm, fatMass, bmr, visceral, score, details: Object.keys(details).length ? details : undefined };
}
