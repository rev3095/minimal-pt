// 진행 중인 사이클 운동(타이머)을 이 기기에 저장한다. 화면을 닫았다 열어도 이어진다.
import { useSyncExternalStore } from 'react';
import { CYCLE_PLANS } from '../../data/cycles';
import { buildSteps, type CyclePlan, type CyclePlanId, type CycleRun } from '../../lib/cycle';

const RUN_KEY = 'minimalpt.cycleRun';
export const planOf = (id: CyclePlanId): CyclePlan => CYCLE_PLANS.find((p) => p.id === id)!;
export const findDay = (plan: CyclePlan, week: number, dayId: string) => plan.weeks.find((w) => w.week === week)?.days.find((d) => d.id === dayId);

export function stepsOfRun(run: CycleRun) {
  const plan = planOf(run.planId);
  const day = findDay(plan, run.week, run.dayId)!;
  return { plan, day, steps: buildSteps(day, run.pick, run.withAbs ? plan.abs : undefined) };
}

function read(): CycleRun | null {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as CycleRun | null;
    return r && CYCLE_PLANS.some((p) => p.id === r.planId) && findDay(planOf(r.planId), r.week, r.dayId) ? r : null;
  } catch {
    return null;
  }
}

let cache: CycleRun | null | undefined;
const listeners = new Set<() => void>();
export function setRun(r: CycleRun | null) {
  if (r) localStorage.setItem(RUN_KEY, JSON.stringify(r));
  else localStorage.removeItem(RUN_KEY);
  cache = r;
  listeners.forEach((l) => l());
}
export const getRun = () => (cache === undefined ? (cache = read()) : cache);
export function useCycleRun(): CycleRun | null {
  return useSyncExternalStore((cb) => {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }, getRun);
}
