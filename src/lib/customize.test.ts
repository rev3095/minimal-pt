import { describe, expect, it } from 'vitest';
import { addToDraft, clampReps, dayFromDraft, defaultReps, draftDiffers, move, moveInDraft, patchInDay, removeFromDraft, replaceInDay, replaceInDraft } from './customize';
import { startDraft } from './session';
import type { RoutineDay, WorkoutLog } from './types';

const day: RoutineDay = {
  id: 'd1',
  name: '상체 A',
  exercises: [
    { exerciseId: 'bench', sets: 4, reps: [5, 8] },
    { exerciseId: 'bb_row', sets: 3, reps: [8, 12] },
    { exerciseId: 'lateral', sets: 3, reps: [12, 15] },
  ],
};
const logs: WorkoutLog[] = [{ id: 'l1', date: '2026-11-01', dayName: '상체 A', exercises: [{ exerciseId: 'db_press', sets: [{ weight: 24, reps: 10 }] }] }];

describe('루틴 직접 수정', () => {
  it('순서를 바꾸고 끝에서는 그대로 둔다', () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(move([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
  });
  it('반복 범위는 하한 ≤ 상한, 한계 안으로 맞춘다', () => {
    expect(clampReps('bench', [12, 6])).toEqual([12, 12]);
    expect(clampReps('bench', [0, 50])).toEqual([1, 30]);
    expect(clampReps('plank', [5, 400])).toEqual([10, 180]);
    expect(patchInDay(day, 0, { sets: 12 }).exercises[0]!.sets).toBe(8);
    expect(patchInDay(day, 0, { reps: [3, 5] }).exercises[0]!.reps).toEqual([3, 5]);
  });
  it('종목을 교체하면 세트 수는 유지하고, 시간 종목으로 바뀌면 반복 범위를 새로 잡는다', () => {
    const r = replaceInDay(day, 0, 'db_press');
    expect(r.exercises[0]).toEqual({ exerciseId: 'db_press', sets: 4, reps: [5, 8] });
    expect(replaceInDay(day, 2, 'plank').exercises[2]!.reps).toEqual(defaultReps('plank'));
    expect(day.exercises[0]!.exerciseId).toBe('bench');
  });
});

describe('오늘의 운동 조정', () => {
  const draft = startDraft(day, logs, '2026-11-14');
  it('시작한 날의 id와 루틴 반복 범위를 기억한다', () => {
    expect(draft.dayId).toBe('d1');
    expect(draft.exercises[0]!.reps).toEqual([5, 8]);
  });
  it('종목을 더하면 지난번 무게를 채운다', () => {
    const d = addToDraft(draft, 'db_press', logs);
    expect(d.exercises).toHaveLength(4);
    expect(d.exercises[3]!.sets).toHaveLength(3);
    expect(d.exercises[3]!.sets[0]!.weight).toBe('24');
  });
  it('이미 횟수를 적은 종목은 교체하지 않는다', () => {
    const typed = { ...draft, exercises: draft.exercises.map((x, i) => (i === 0 ? { ...x, sets: [{ weight: '60', reps: '8' }, ...x.sets.slice(1)] } : x)) };
    expect(replaceInDraft(typed, 0, 'db_press', logs)).toBeNull();
    expect(replaceInDraft(draft, 0, 'db_press', logs)!.exercises[0]!.exerciseId).toBe('db_press');
  });
  it('바꾼 구성을 루틴 날로 만들고, 반복 범위는 루틴 값을 지킨다', () => {
    let d = moveInDraft(draft, 2, -1);
    d = removeFromDraft(d, 0);
    d = addToDraft(d, 'curl', logs);
    expect(draftDiffers(draft, day)).toBe(false);
    expect(draftDiffers(d, day)).toBe(true);
    const nd = dayFromDraft(d, day);
    expect(nd.id).toBe('d1');
    expect(nd.exercises.map((x) => x.exerciseId)).toEqual(['lateral', 'bb_row', 'curl']);
    expect(nd.exercises[0]!.reps).toEqual([12, 15]);
  });
  it('디로드 날은 세트를 절반으로 했어도 루틴 세트 수는 그대로 둔다', () => {
    const dl = startDraft(day, logs, '2026-11-14', { deload: true });
    expect(dl.exercises[0]!.sets.length).toBeLessThan(4);
    expect(draftDiffers(dl, day)).toBe(false);
    expect(dayFromDraft(dl, day).exercises[0]!.sets).toBe(4);
  });
});
