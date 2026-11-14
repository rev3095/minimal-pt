// 운동 기록의 예상 소모 칼로리. 운동 백과의 종목별 계산(wiki.ts calories: 2024 Compendium MET × 체중 × 세트 시간)을
// 기록한 세트 수로 그대로 쓴다. 백과 데이터를 함께 불러오므로 현황 화면처럼 나중에 여는 화면에서만 쓴다.
import type { BurnFn } from './stats';
import type { InBodyRecord, WorkoutLog } from './types';
import { calories } from './wiki';

/** 체중 기록이 없을 때 쓰는 값 kg */
export const DEFAULT_WEIGHT = 70;

/** 그날 이전의 가장 최근 인바디 체중(없으면 첫 측정, 그것도 없으면 70kg) */
export function weightOn(inbody: InBodyRecord[], date: string): number {
  let w: number | null = null;
  for (const r of [...inbody].sort((a, b) => a.date.localeCompare(b.date))) {
    if (r.date <= date) w = r.weight;
    else if (w === null) return r.weight;
  }
  return w ?? DEFAULT_WEIGHT;
}

export function makeBurn(inbody: InBodyRecord[]): BurnFn {
  return (log: WorkoutLog) => {
    const kg = weightOn(inbody, log.date);
    let kcal = 0;
    let minutes = 0;
    for (const ex of log.exercises) {
      const n = ex.sets.filter((s) => s.reps > 0).length;
      if (!n) continue;
      const c = calories(ex.exerciseId, kg, n);
      kcal += c.kcal;
      minutes += c.minutes;
    }
    return { kcal, minutes };
  };
}
