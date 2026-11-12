// 운동 기록 통계: 주간 볼륨, 추정 1RM, 인바디 구간별 훈련 요약.
import { exerciseById, type KeyLift } from './exercises';
import { addDays, daysBetween, isoDate, MUSCLES, weekStart } from './format';
import type { Muscle, Sex, WorkoutLog } from './types';

/** Epley 추정 1RM. 12회를 넘는 세트는 오차가 커서 12회로 자른다. */
export const e1rm = (weight: number, reps: number) => (weight > 0 && reps > 0 ? weight * (1 + Math.min(reps, 12) / 30) : 0);

export interface WeekStat {
  week: string;
  sessions: number;
  sets: number;
  tonnage: number;
  perMuscle: Record<Muscle, number>;
}

const zero = (): Record<Muscle, number> => Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;

export function logTotals(log: WorkoutLog) {
  let sets = 0;
  let tonnage = 0;
  for (const ex of log.exercises) {
    for (const s of ex.sets) {
      if (s.reps <= 0) continue;
      sets += 1;
      tonnage += s.weight * s.reps;
    }
  }
  return { sets, tonnage };
}

/** 최근 n주(이번 주 포함)의 주간 통계. 기록이 없는 주도 0으로 채운다. */
export function weeklyStats(logs: WorkoutLog[], weeks: number, today: string = isoDate()): WeekStat[] {
  const thisWeek = weekStart(today);
  const out: WeekStat[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    out.push({ week: addDays(thisWeek, -7 * i), sessions: 0, sets: 0, tonnage: 0, perMuscle: zero() });
  }
  const byWeek = new Map(out.map((w) => [w.week, w]));
  for (const log of logs) {
    const w = byWeek.get(weekStart(log.date));
    if (!w) continue;
    w.sessions += 1;
    for (const ex of log.exercises) {
      const info = exerciseById(ex.exerciseId);
      for (const s of ex.sets) {
        if (s.reps <= 0) continue;
        w.sets += 1;
        w.tonnage += s.weight * s.reps;
        if (info) {
          w.perMuscle[info.primary] += 1;
          for (const m of info.secondary) w.perMuscle[m] += 0.5;
        }
      }
    }
  }
  return out;
}

export interface PeriodSummary {
  days: number;
  sessions: number;
  sessionsPerWeek: number;
  setsPerWeek: number;
  tonnagePerWeek: number;
}

/** from(포함) ~ to(포함) 구간의 훈련 요약 */
export function periodSummary(logs: WorkoutLog[], from: string, to: string): PeriodSummary {
  const days = Math.max(1, daysBetween(from, to) + 1);
  const weeks = days / 7;
  let sessions = 0;
  let sets = 0;
  let tonnage = 0;
  for (const log of logs) {
    if (log.date < from || log.date > to) continue;
    sessions += 1;
    const t = logTotals(log);
    sets += t.sets;
    tonnage += t.tonnage;
  }
  return { days, sessions, sessionsPerWeek: sessions / weeks, setsPerWeek: sets / weeks, tonnagePerWeek: tonnage / weeks };
}

/** 구간 내 대표 종목별 최고 추정 1RM */
export function bestLifts(logs: WorkoutLog[], from?: string, to?: string): Partial<Record<KeyLift, number>> {
  const best: Partial<Record<KeyLift, number>> = {};
  for (const log of logs) {
    if ((from && log.date < from) || (to && log.date > to)) continue;
    for (const ex of log.exercises) {
      const lift = exerciseById(ex.exerciseId)?.lift;
      if (!lift) continue;
      for (const s of ex.sets) {
        const v = e1rm(s.weight, s.reps);
        if (v > (best[lift] ?? 0)) best[lift] = v;
      }
    }
  }
  return best;
}

/** 같은 종목의 가장 최근 기록 (다음 운동 때 무게를 미리 채우는 데 쓴다) */
export function lastSetsOf(logs: WorkoutLog[], exerciseId: string) {
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  for (const log of sorted) {
    const ex = log.exercises.find((x) => x.exerciseId === exerciseId);
    if (ex && ex.sets.length) return ex.sets;
  }
  return null;
}

export const LIFT_LABEL: Record<KeyLift, string> = { squat: '스쿼트', bench: '벤치프레스', deadlift: '데드리프트', ohp: '오버헤드 프레스' };
export const KEY_LIFTS: KeyLift[] = ['squat', 'bench', 'deadlift', 'ohp'];

// 체중 대비 추정 1RM 배수로 본 근력 단계.
// 주의: 공인된 표준이 아니다. 네 종목의 체중 대비 단계를 일반 성인 기준으로 제시한 동료심사 문헌은
// 찾지 못했고(2026-11 조사), 온라인 기준표들은 서로 수치가 다르다. 아래는 그런 기준표들의 대략적인
// 범위를 단순화한 참고치이며, 화면에도 STRENGTH_NOTE 로 그 사실을 표시한다.
const STRENGTH_STEPS: Record<Sex, Record<KeyLift, [number, number, number, number]>> = {
  male: { squat: [0.75, 1.25, 1.5, 2.25], bench: [0.5, 0.75, 1.25, 1.75], deadlift: [1.0, 1.5, 2.0, 2.5], ohp: [0.35, 0.55, 0.8, 1.1] },
  female: { squat: [0.5, 0.75, 1.25, 1.5], bench: [0.25, 0.5, 0.75, 1.0], deadlift: [0.5, 1.0, 1.25, 1.75], ohp: [0.2, 0.35, 0.5, 0.75] },
};
export const STRENGTH_NOTE = '근력 단계는 공인 표준이 아닌 일반 참고치입니다. 정확한 자세로 든 기록만 비교하세요.';
const STEP_NAMES = ['입문', '초급', '중급', '상급', '엘리트'];

export function strengthLevel(sex: Sex, lift: KeyLift, ratio: number): string {
  const steps = STRENGTH_STEPS[sex][lift];
  let i = 0;
  while (i < steps.length && ratio >= steps[i]!) i++;
  return STEP_NAMES[i]!;
}
