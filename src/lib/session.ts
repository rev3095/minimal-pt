// 운동 세션: 루틴의 하루를 "진행 중인 운동"으로 만들고, 끝나면 기록으로 바꾼다.
import { prescription } from './exercises';
import { isoDate } from './format';
import { lastSetsOf } from './training';
import type { Routine, RoutineDay, WorkoutDraft, WorkoutLog } from './types';

/** 마지막으로 한 날의 다음 차례. 기록이 없으면 첫째 날. */
export function nextDayIndex(routine: Routine, logs: WorkoutLog[]): number {
  for (let i = logs.length - 1; i >= 0; i--) {
    const idx = routine.days.findIndex((d) => d.name === logs[i]!.dayName);
    if (idx >= 0) return (idx + 1) % routine.days.length;
  }
  return 0;
}

/** 지난번 무게를 미리 채운 초안을 만든다. */
export function startDraft(day: RoutineDay, logs: WorkoutLog[], date: string = isoDate()): WorkoutDraft {
  return {
    date,
    dayName: day.name,
    exercises: day.exercises.map((ex) => {
      const last = lastSetsOf(logs, ex.exerciseId);
      return {
        exerciseId: ex.exerciseId,
        target: prescription(ex.exerciseId, ex.sets, ex.reps),
        sets: Array.from({ length: ex.sets }, (_, i) => {
          const prev = last?.[Math.min(i, last.length - 1)];
          return { weight: prev && prev.weight > 0 ? String(prev.weight) : '', reps: '' };
        }),
      };
    }),
  };
}

/** 횟수가 입력된 세트만 남겨 기록으로 바꾼다. 남는 게 없으면 null. */
export function finishDraft(draft: WorkoutDraft): Omit<WorkoutLog, 'id'> | null {
  const exercises = draft.exercises
    .map((ex) => ({
      exerciseId: ex.exerciseId,
      sets: ex.sets
        .map((s) => ({ weight: parseFloat(s.weight) || 0, reps: Math.round(parseFloat(s.reps) || 0) }))
        .filter((s) => s.reps > 0),
    }))
    .filter((ex) => ex.sets.length > 0);
  if (exercises.length === 0) return null;
  return { date: draft.date, dayName: draft.dayName, exercises };
}
