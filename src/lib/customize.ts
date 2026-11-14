// 루틴과 오늘의 운동을 사용자가 직접 고친다: 순서 바꾸기, 종목 교체, 반복 범위, 날 이름, 운동 중 종목 추가·빼기,
// 오늘 바꾼 구성을 루틴에 저장. 화면은 Routine.tsx(루틴)·Log.tsx(진행 중인 운동)에서 이 함수들을 부른다.
import { kindOf } from './effort';
import { exerciseById } from './exercises';
import { draftExercise, type DraftOptions } from './session';
import type { RoutineDay, RoutineExercise, WorkoutDraft, WorkoutLog } from './types';

export const SETS_RANGE = [1, 8] as const;
/** 반복 범위 한계. 시간(초) 종목은 10–180초 */
const REPS_LIMIT = { reps: [1, 30], timed: [10, 180] } as const;

/** 새로 넣는 종목의 기본 반복 범위(종목 성격별) */
export function defaultReps(id: string): [number, number] {
  const ex = exerciseById(id);
  if (ex?.timed) return [30, 60];
  const kind = kindOf(ex);
  return kind === 'main' ? [5, 8] : kind === 'compound' ? [8, 12] : [10, 15];
}

/** 배열에서 i번째를 위(-1)·아래(+1)로 옮긴 새 배열. 끝이면 그대로 */
export function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (i < 0 || i >= list.length || j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

/** 반복 범위를 고친다. 하한 ≤ 상한, 종목 종류에 맞는 한계 안으로 */
export function clampReps(id: string, [lo, hi]: [number, number]): [number, number] {
  const [min, max] = exerciseById(id)?.timed ? REPS_LIMIT.timed : REPS_LIMIT.reps;
  const a = Math.round(Math.min(max, Math.max(min, lo)));
  const b = Math.round(Math.min(max, Math.max(a, hi)));
  return [a, b];
}

/** 루틴 날에서 i번째 종목을 다른 종목으로. 세트 수는 그대로, 시간 종목 여부가 바뀌면 반복 범위를 새로 */
export function replaceInDay(day: RoutineDay, i: number, newId: string): RoutineDay {
  return {
    ...day,
    exercises: day.exercises.map((ex, j) => {
      if (j !== i) return ex;
      const sameUnit = !!exerciseById(ex.exerciseId)?.timed === !!exerciseById(newId)?.timed;
      return { exerciseId: newId, sets: ex.sets, reps: sameUnit ? ex.reps : defaultReps(newId) };
    }),
  };
}

export function patchInDay(day: RoutineDay, i: number, patch: Partial<RoutineExercise>): RoutineDay {
  return {
    ...day,
    exercises: day.exercises.map((ex, j) => {
      if (j !== i) return ex;
      const next = { ...ex, ...patch };
      return { ...next, sets: Math.min(SETS_RANGE[1], Math.max(SETS_RANGE[0], next.sets)), reps: clampReps(next.exerciseId, next.reps) };
    }),
  };
}

// ───────── 진행 중인 운동(오늘) ─────────

type DraftEx = WorkoutDraft['exercises'][number];

const optsOf = (d: WorkoutDraft): DraftOptions => ({ deload: d.deload, blockWeek: d.blockWeek });
const hasInput = (ex: DraftEx) => ex.sets.some((s) => s.reps.trim() !== '');

/** 오늘 운동에 종목을 더한다(지난번 무게·목표·증량 안내를 채워서) */
export function addToDraft(draft: WorkoutDraft, id: string, logs: WorkoutLog[], sets = 3): WorkoutDraft {
  return { ...draft, exercises: [...draft.exercises, draftExercise({ exerciseId: id, sets, reps: defaultReps(id) }, logs, optsOf(draft))] };
}

/** 오늘 운동의 i번째 종목을 다른 종목으로. 이미 적은 횟수가 있으면 바꾸지 않고 null 을 돌려준다 */
export function replaceInDraft(draft: WorkoutDraft, i: number, newId: string, logs: WorkoutLog[]): WorkoutDraft | null {
  const ex = draft.exercises[i];
  if (!ex || hasInput(ex)) return null;
  const sameUnit = !!exerciseById(ex.exerciseId)?.timed === !!exerciseById(newId)?.timed;
  const reps = ex.reps && sameUnit ? ex.reps : defaultReps(newId);
  // 디로드면 이미 절반으로 줄인 세트 수를 그대로 쓰도록, 다시 줄이지 않는다
  const fresh = draftExercise({ exerciseId: newId, sets: ex.sets.length, reps }, logs, { ...optsOf(draft), deload: false });
  // 디로드 안내 문구는 유지한다
  const replaced: DraftEx = draft.deload ? { ...fresh, hint: ex.hint } : fresh;
  return { ...draft, exercises: draft.exercises.map((x, j) => (j === i ? replaced : x)) };
}

export function removeFromDraft(draft: WorkoutDraft, i: number): WorkoutDraft {
  return { ...draft, exercises: draft.exercises.filter((_, j) => j !== i) };
}

export function moveInDraft(draft: WorkoutDraft, i: number, dir: -1 | 1): WorkoutDraft {
  return { ...draft, exercises: move(draft.exercises, i, dir) };
}

/** 오늘 구성이 루틴 날과 다른지(종목·순서·세트 수). 디로드는 세트를 일부러 줄였으므로 세트 수는 비교하지 않는다 */
export function draftDiffers(draft: WorkoutDraft, day: RoutineDay): boolean {
  if (draft.exercises.length !== day.exercises.length) return true;
  return draft.exercises.some((ex, i) => {
    const d = day.exercises[i]!;
    return ex.exerciseId !== d.exerciseId || (!draft.deload && ex.sets.length !== d.sets);
  });
}

/**
 * 오늘 구성을 루틴 날에 반영한 새 날. 종목·순서·세트 수를 오늘대로 하고, 반복 범위는 루틴 값을 지킨다.
 * 디로드 날은 세트를 절반으로 줄였으므로 세트 수는 루틴 값을 그대로 둔다(같은 종목이 있으면 그 값, 새 종목은 3세트).
 */
export function dayFromDraft(draft: WorkoutDraft, day: RoutineDay): RoutineDay {
  return {
    ...day,
    exercises: draft.exercises.map((ex) => {
      const prev = day.exercises.find((d) => d.exerciseId === ex.exerciseId);
      const sets = draft.deload ? (prev?.sets ?? 3) : Math.min(SETS_RANGE[1], Math.max(SETS_RANGE[0], ex.sets.length));
      return { exerciseId: ex.exerciseId, sets, reps: prev?.reps ?? ex.reps ?? defaultReps(ex.exerciseId) };
    }),
  };
}
