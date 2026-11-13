import { describe, expect, it } from 'vitest';
import { blockAdvice, blockWeekOf, isBaseLog, nextBlockStart } from './periodization';
import { progressionHint } from './progression';
import { draftOptions, finishDraft, startDraft } from './session';
import type { WorkoutLog } from './types';

const log = (date: string, exerciseId: string, sets: [number, number][], extra: Partial<WorkoutLog> = {}): WorkoutLog => ({
  id: date + exerciseId,
  date,
  dayName: 'A',
  exercises: [{ exerciseId, sets: sets.map(([weight, reps]) => ({ weight, reps })) }],
  ...extra,
});

const day = { id: 'd', name: 'A', exercises: [{ exerciseId: 'squat', sets: 3, reps: [6, 10] as [number, number] }, { exerciseId: 'leg_curl', sets: 3, reps: [10, 15] as [number, number] }] };

describe('블록 주기화', () => {
  it('시작일부터 4주마다 1–4주차를 돈다', () => {
    expect(blockWeekOf('2026-11-02', '2026-11-02')).toBe(1);
    expect(blockWeekOf('2026-11-02', '2026-11-15')).toBe(2);
    expect(blockWeekOf('2026-11-02', '2026-11-23')).toBe(4);
    expect(blockWeekOf('2026-11-02', '2026-11-30')).toBe(1);
    expect(nextBlockStart('2026-11-02', '2026-11-20')).toBe('2026-11-30');
  });

  it('근력 목적 중급 이상에만 권하고, 근비대 목적에는 효과 근거가 없다고 밝힌다', () => {
    expect(blockAdvice('strength', 'intermediate').recommended).toBe(true);
    expect(blockAdvice('strength', 'beginner').recommended).toBe(false);
    expect(blockAdvice('bulk', 'advanced').text).toContain('근거가 없습니다');
  });

  it('2·3주차는 대표 종목만 반복을 줄이고 1주차 무게에 5%·10%를 더한다', () => {
    const logs = [log('2026-11-02', 'squat', [[100, 8], [100, 8], [100, 8]], { blockWeek: 1 }), log('2026-11-02', 'leg_curl', [[40, 12]], { blockWeek: 1 })];
    const w2 = startDraft(day, logs, '2026-11-09', { blockWeek: 2 });
    expect(w2.exercises[0]!.target).toContain('4–7회');
    expect(w2.exercises[0]!.sets.map((s) => s.weight)).toEqual(['105', '105', '105']);
    expect(w2.exercises[1]!.target).toContain('10–15회'); // 보조 종목은 그대로
    const w3 = startDraft(day, logs, '2026-11-16', { blockWeek: 3 });
    expect(w3.exercises[0]!.target).toContain('3–5회');
    expect(w3.exercises[0]!.sets[0]!.weight).toBe('110');
    w3.exercises[0]!.sets.forEach((s) => (s.reps = '4'));
    expect(finishDraft(w3)?.blockWeek).toBe(3);
  });

  it('4주차는 디로드로 시작하고, 블록을 쓰면 연속 주 수로 디로드를 따로 권하지 않는다', () => {
    expect(draftOptions({ block: { startedAt: '2026-11-02' } }, [], '2026-11-24')).toEqual({ blockWeek: 4, deload: true });
    expect(draftOptions({ block: { startedAt: '2026-11-02' } }, [], '2026-11-03')).toEqual({ blockWeek: 1, deload: false });
    expect(draftOptions({}, [], '2026-11-03')).toEqual({ blockWeek: undefined, deload: false });
  });

  it('2–4주차 기록은 증량 판단에서 빠진다(3주차 3–5회를 하한 미달로 보지 않음)', () => {
    const logs = [
      log('2026-11-02', 'squat', [[100, 10], [100, 10]], { blockWeek: 1 }),
      log('2026-11-16', 'squat', [[110, 4], [110, 4]], { blockWeek: 3 }),
      log('2026-11-17', 'squat', [[110, 4], [110, 3]], { blockWeek: 3 }),
    ];
    expect(logs.filter(isBaseLog).length).toBe(1);
    expect(progressionHint('squat', [6, 10], logs).kind).toBe('increase');
  });
});
