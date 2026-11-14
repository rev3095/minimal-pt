// 운동 세션: 루틴의 하루를 "진행 중인 운동"으로 만들고, 끝나면 기록으로 바꾼다.
import { deloadByDefault, deloadSets, kindOf } from './effort';
import { BLOCK, blockWeekOf } from './periodization';
import { exerciseById, prescription } from './exercises';
import { isoDate } from './format';
import { progressionHint, recentSetsOf, weightStep } from './progression';
import { lastSetsOf } from './training';
import type { BlockWeek, Routine, RoutineDay, RoutineExercise, WorkoutDraft, WorkoutLog } from './types';

/** 마지막으로 한 날의 다음 차례. 기록이 없으면 첫째 날. */
export function nextDayIndex(routine: Routine, logs: WorkoutLog[]): number {
  for (let i = logs.length - 1; i >= 0; i--) {
    const idx = routine.days.findIndex((d) => d.name === logs[i]!.dayName);
    if (idx >= 0) return (idx + 1) % routine.days.length;
  }
  return 0;
}

const DELOAD_HINT = '디로드 주: 지난번 무게 그대로, 세트는 절반, 3–4회 여유를 두고 멈추세요. 다음 주에 다시 올립니다.';

export interface DraftOptions {
  deload?: boolean;
  /** 블록 주기화 주차. 2·3주차는 대표 종목의 반복 범위와 무게를 바꾼다 */
  blockWeek?: BlockWeek;
}

/** 이 날 운동을 시작할 때의 기본 설정: 블록 주차, 디로드(블록 4주차이거나 오래 이어서 운동했으면) */
export function draftOptions(routine: Pick<Routine, 'block'>, logs: WorkoutLog[], date: string): DraftOptions {
  const blockWeek = routine.block ? blockWeekOf(routine.block.startedAt, date) : undefined;
  return { blockWeek, deload: blockWeek === 4 || (!routine.block && deloadByDefault(logs, date)) };
}

/**
 * 지난번 무게를 미리 채운 초안을 만든다. 증량·감량 안내가 있으면 작업 세트 무게를 그 값으로 바꾼다.
 * 디로드면 세트를 절반으로 줄이고 무게는 올리지 않는다(effort.ts, bell2023).
 * 블록 2·3주차면 대표 종목의 반복 범위를 줄이고 1주차 무게에 배율을 곱한다(periodization.ts).
 */
export function startDraft(day: RoutineDay, logs: WorkoutLog[], date: string = isoDate(), opts: DraftOptions = {}): WorkoutDraft {
  return {
    date,
    dayName: day.name,
    dayId: day.id,
    ...(opts.deload ? { deload: true } : {}),
    ...(opts.blockWeek ? { blockWeek: opts.blockWeek } : {}),
    exercises: day.exercises.map((ex) => draftExercise(ex, logs, opts)),
  };
}

/** 루틴의 한 종목을 진행 중인 운동의 한 종목으로(목표·안내·지난번 무게 채움). 운동 중에 종목을 더하거나 바꿀 때도 쓴다 */
export function draftExercise(ex: RoutineExercise, logs: WorkoutLog[], opts: DraftOptions = {}): WorkoutDraft['exercises'][number] {
  const deload = !!opts.deload;
  const block = opts.blockWeek ? BLOCK[opts.blockWeek] : null;
  const last = lastSetsOf(logs, ex.exerciseId);
  const hint = progressionHint(ex.exerciseId, ex.reps, logs);
  const lastTop = last ? Math.max(0, ...last.map((s) => s.weight)) : 0;
  const sets = deload ? deloadSets(ex.sets) : ex.sets;
  // 블록 2·3주차: 대표 종목만 반복 범위를 줄이고 1주차(기본 주) 작업 무게에 배율을 곱해 제안
  const blockMain = !deload && block && block.week !== 1 && kindOf(exerciseById(ex.exerciseId)) === 'main';
  const reps = blockMain ? block.reps(ex.reps) : ex.reps;
  const baseTop = blockMain ? Math.max(0, ...(recentSetsOf(logs, ex.exerciseId, 1)[0]?.map((s) => s.weight) ?? [0])) : 0;
  const blockWeight = blockMain && baseTop > 0 ? Math.round((baseTop * block.loadFactor) / weightStep(ex.exerciseId)) * weightStep(ex.exerciseId) : undefined;
  const message = deload ? (opts.blockWeek === 4 ? BLOCK[4].message : DELOAD_HINT) : blockMain ? block.message : hint.message;
  return {
    exerciseId: ex.exerciseId,
    reps: ex.reps,
    target: prescription(ex.exerciseId, sets, reps),
    hint: deload || blockMain ? { kind: 'hold' as const, message } : { kind: hint.kind, message: hint.message },
    sets: Array.from({ length: sets }, (_, i) => {
      const prev = last?.[Math.min(i, last.length - 1)];
      if (!prev || prev.weight <= 0) return { weight: '', reps: '' };
      // 지난번 가장 무거운 세트(작업 세트)만 새 무게로 바꾸고, 가벼운 세트는 그대로 둔다. 디로드는 그대로.
      const isTop = prev.weight === lastTop;
      const w = blockWeight !== undefined && isTop ? blockWeight : !deload && !blockMain && hint.weight !== undefined && isTop ? hint.weight : prev.weight;
      return { weight: String(w), reps: '' };
    }),
  };
}

/** 횟수가 입력된 세트만 남겨 기록으로 바꾼다. 남는 게 없으면 null. */
export function finishDraft(draft: WorkoutDraft): Omit<WorkoutLog, 'id'> | null {
  const exercises = draft.exercises
    .map((ex) => ({
      exerciseId: ex.exerciseId,
      sets: ex.sets.map((s) => ({ weight: parseFloat(s.weight) || 0, reps: Math.round(parseFloat(s.reps) || 0) })).filter((s) => s.reps > 0),
    }))
    .filter((ex) => ex.sets.length > 0);
  if (exercises.length === 0) return null;
  return { date: draft.date, dayName: draft.dayName, exercises, ...(draft.deload ? { deload: true } : {}), ...(draft.blockWeek ? { blockWeek: draft.blockWeek } : {}) };
}
