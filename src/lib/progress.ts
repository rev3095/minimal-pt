// 두 인바디 측정 사이에 "얼마나 훈련했고 몸이 얼마나 달라졌는지"를 묶어서 해석한다.
import { pbfOf } from './body';
import type { Cohort } from './cohort';
import { daysBetween, round, signed } from './format';
import { periodSummary, type PeriodSummary } from './training';
import type { InBodyRecord, Level, WorkoutLog } from './types';

export type Tone = 'good' | 'warn' | 'info';

export interface ProgressInsight {
  days: number;
  weeks: number;
  dWeight: number;
  dSmm: number;
  dFat: number;
  dPbf: number;
  training: PeriodSummary;
  /** 연령대 평균 대비 주간 세트 수 비율 (1 = 평균). 기록이 없으면 null */
  volumeVsCohort: number | null;
  verdicts: { tone: Tone; text: string }[];
}

/** 경력별 4주당 기대 골격근 증가량 kg (대략적인 범위) */
const EXPECTED_SMM_PER_4W: Record<Level, [number, number]> = {
  beginner: [0.4, 0.9],
  intermediate: [0.2, 0.45],
  advanced: [0.1, 0.2],
};

export function progressInsight(a: InBodyRecord, b: InBodyRecord, logs: WorkoutLog[], level: Level, cohort: Cohort): ProgressInsight {
  const days = Math.max(1, daysBetween(a.date, b.date));
  const weeks = days / 7;
  const dWeight = b.weight - a.weight;
  const dSmm = b.smm - a.smm;
  const dFat = b.fatMass - a.fatMass;
  const dPbf = pbfOf(b) - pbfOf(a);
  const training = periodSummary(logs, a.date, b.date);
  const hasLogs = training.sessions > 0;
  const volumeVsCohort = hasLogs ? training.setsPerWeek / cohort.weeklySets[0] : null;
  const verdicts: ProgressInsight['verdicts'] = [];

  if (days < 14) {
    verdicts.push({ tone: 'info', text: '측정 간격이 2주 미만입니다. 이 정도 변화는 수분·식사에 따른 측정 오차 범위일 수 있습니다.' });
  }

  if (hasLogs) {
    const rel = volumeVsCohort! >= 1.1 ? `${Math.round((volumeVsCohort! - 1) * 100)}% 많은` : volumeVsCohort! <= 0.9 ? `${Math.round((1 - volumeVsCohort!) * 100)}% 적은` : '비슷한';
    verdicts.push({
      tone: 'info',
      text: `주당 평균 ${round(training.sessionsPerWeek)}회·${Math.round(training.setsPerWeek)}세트를 수행했습니다. ${cohort.label} 기준치(${cohort.weeklySets[0]}세트)보다 ${rel} 볼륨입니다.`,
    });
  } else {
    verdicts.push({ tone: 'info', text: '이 기간의 운동 기록이 없습니다. 기록을 남기면 훈련량과 체성분 변화를 함께 볼 수 있습니다.' });
  }

  if (dFat <= -0.3) {
    const pctPerWeek = (-dFat / a.weight) * 100 / weeks;
    if (pctPerWeek > 1) verdicts.push({ tone: 'warn', text: `체지방이 주당 체중의 ${round(pctPerWeek, 2)}%씩 빠졌습니다. 1%를 넘으면 근손실 위험이 커집니다.` });
    else if (pctPerWeek >= 0.25) verdicts.push({ tone: 'good', text: `체지방 ${signed(dFat)}kg — 주당 체중의 ${round(pctPerWeek, 2)}%로 적정 감량 속도입니다.` });
    else verdicts.push({ tone: 'info', text: `체지방 ${signed(dFat)}kg — 감량 속도가 느린 편입니다(주당 체중의 ${round(pctPerWeek, 2)}%).` });
  } else if (dFat >= 0.5) {
    verdicts.push({ tone: dSmm > dFat ? 'info' : 'warn', text: `체지방이 ${signed(dFat)}kg 늘었습니다.${dSmm > 0 ? ` 같은 기간 골격근은 ${signed(dSmm)}kg.` : ''}` });
  }

  const smmPer4w = (dSmm / weeks) * 4;
  const [lo, hi] = EXPECTED_SMM_PER_4W[level];
  if (dSmm >= 0.2) {
    if (smmPer4w > hi * 1.6) verdicts.push({ tone: 'info', text: `골격근 ${signed(dSmm)}kg (4주당 ${round(smmPer4w, 2)}kg) — 기대 범위(${lo}–${hi}kg)보다 큽니다. 수분 차이일 수 있으니 같은 조건에서 다시 재 보세요.` });
    else if (smmPer4w >= lo) verdicts.push({ tone: 'good', text: `골격근 ${signed(dSmm)}kg (4주당 ${round(smmPer4w, 2)}kg) — 현재 경력의 기대 범위(${lo}–${hi}kg) 안입니다.` });
    else verdicts.push({ tone: 'info', text: `골격근 ${signed(dSmm)}kg (4주당 ${round(smmPer4w, 2)}kg) — 기대 범위(${lo}–${hi}kg)보다 느립니다.${volumeVsCohort !== null && volumeVsCohort < 0.9 ? ' 훈련 볼륨을 늘릴 여지가 있습니다.' : ' 단백질 섭취와 점진적 과부하를 점검하세요.'}` });
  } else if (dSmm <= -0.3) {
    verdicts.push({
      tone: 'warn',
      text: `골격근이 ${signed(dSmm)}kg 줄었습니다.${dFat < 0 ? ' 감량 중이라면 단백질(체중 1kg당 2g)과 중량을 유지하세요.' : ' 훈련 빈도와 섭취량을 점검하세요.'}`,
    });
  } else if (days >= 14) {
    verdicts.push({ tone: 'info', text: `골격근 변화가 ${signed(dSmm)}kg으로 거의 없습니다.` });
  }

  return { days, weeks, dWeight, dSmm, dFat, dPbf, training, volumeVsCohort, verdicts };
}
