import { describe, expect, it } from 'vitest';
import { demoData } from './demo';
import { parseRoutineFile } from './routineFile';
import { toRoutine, ALL_PROGRAMS } from './programs';
import {
  SKIP,
  buildRoutine,
  matchExercise,
  parseRoutineText,
  pendingCount,
  routineFileName,
  routineToJson,
  routineToText,
  unresolvedItems,
  ROUTINE_TEXT_EXAMPLE,
} from './routineIO';
import type { Routine } from './types';

const ids = (r: Routine) => r.days.map((d) => d.exercises.map((x) => x.exerciseId));

describe('종목 이름 맞추기', () => {
  it('이름·id·별칭은 띄어쓰기와 대소문자를 무시하고 맞춘다', () => {
    expect(matchExercise('벤치프레스').id).toBe('bench');
    expect(matchExercise('벤치 프레스').id).toBe('bench');
    expect(matchExercise('Bench Press').id).toBe('bench');
    expect(matchExercise('랫풀다운').id).toBe('lat_pulldown');
    expect(matchExercise('턱걸이').id).toBe('pullup');
    expect(matchExercise('leg_press').id).toBe('leg_press');
    expect(matchExercise('RDL').id).toBe('rdl');
    expect(matchExercise('덤벨 벤치프레스').id).toBe('db_press');
  });

  it('못 찾으면 비슷한 종목을 제안한다', () => {
    const m = matchExercise('바벨 벤치 프레스 머신');
    expect(m.id).toBeNull();
    expect(m.suggestions.length).toBeGreaterThan(0);
    expect(m.suggestions).toContain('bench');
    expect(matchExercise('케이블 로우 와이드').suggestions).toContain('seated_row');
    expect(matchExercise('ㅁㄴㅇㄹ').suggestions).toEqual([]);
  });
});

describe('글로 입력', () => {
  it('날 머리줄과 여러 처방 형식을 읽는다', () => {
    const input = parseRoutineText(`# 루틴: 나의 분할
# 주 4회 운동
# 유산소: 주 2회 × 25분
[상체 A]
- 벤치프레스 4x8
1. 바벨 로우 4 x 8-10
사이드 레터럴 레이즈 3세트 × 12–15회
## 하체 A
스쿼트 5세트 5회
플랭크 3x30초
레그 컬 10-12회 3세트
카프 레이즈 4세트
행잉 레그 레이즈`);
    expect(input.name).toBe('나의 분할');
    expect(input.perWeek).toBe(4);
    expect(input.cardio).toEqual({ sessions: 2, minutes: 25 });
    expect(input.days.map((d) => d.name)).toEqual(['상체 A', '하체 A']);
    const [up, low] = input.days;
    expect(up!.items.map((x) => [x.id, x.sets, x.reps])).toEqual([
      ['bench', 4, [8, 8]],
      ['bb_row', 4, [8, 10]],
      ['lateral', 3, [12, 15]],
    ]);
    expect(low!.items.map((x) => [x.id, x.sets, x.reps])).toEqual([
      ['squat', 5, [5, 5]],
      ['plank', 3, [30, 30]],
      ['leg_curl', 3, [10, 12]],
      ['calf_raise', 4, null],
      ['hanging_raise', 3, null],
    ]);
  });

  it('한 줄에 "/"로 이어 쓴 형식: 첫 조각이 날 이름', () => {
    const input = parseRoutineText('월 상체A / 벤치프레스 4x8 / 바벨 로우 4x10\n목 하체A: 스쿼트 5x5, 루마니안 데드리프트 3x8');
    expect(input.days.map((d) => d.name)).toEqual(['월 상체A', '목 하체A']);
    expect(input.days.map((d) => d.items.map((x) => x.id))).toEqual([
      ['bench', 'bb_row'],
      ['squat', 'rdl'],
    ]);
  });

  it('날 이름 없이 종목만 적으면 1일차로 묶는다', () => {
    const input = parseRoutineText('스쿼트 3x5\n벤치프레스 3x5');
    expect(input.days).toHaveLength(1);
    expect(input.days[0]!.name).toBe('1일차');
  });

  it('못 찾은 종목은 제안과 함께 남기고, 고른 대로 넣거나 뺀다', () => {
    const input = parseRoutineText('[가슴]\n벤치프레스 4x8\n스미스 머신 벤치 3x10\n이상한운동 3x10');
    const un = unresolvedItems(input);
    expect(un.map((x) => x.text)).toEqual(['스미스 머신 벤치', '이상한운동']);
    expect(pendingCount(input, {})).toBe(2);
    const picks = { [un[0]!.key]: 'bench', [un[1]!.key]: SKIP };
    expect(pendingCount(input, picks)).toBe(0);
    const r = buildRoutine(input, picks, 'recomp');
    expect(ids(r)).toEqual([['bench', 'bench']]);
    expect(r.days[0]!.exercises[1]!.reps).toEqual([10, 10]);
  });

  it('종목 없는 날은 빼고 알려 주며, 종목이 하나도 없으면 오류', () => {
    const input = parseRoutineText('[휴식]\n[상체]\n벤치프레스 3x8');
    expect(input.days.map((d) => d.name)).toEqual(['상체']);
    expect(input.notes[0]).toMatch(/휴식/);
    expect(() => parseRoutineText('안녕하세요\n\n')).toThrow(/종목을 하나도/);
  });

  it('운동일은 7개까지만', () => {
    const text = Array.from({ length: 9 }, (_, i) => `[${i + 1}일]\n스쿼트 3x5`).join('\n');
    const input = parseRoutineText(text);
    expect(input.days).toHaveLength(7);
    expect(input.notes.join(' ')).toMatch(/7개까지/);
  });

  it('루틴으로 만들 때 세트·반복을 편집기 한계 안으로 맞추고, 기본값을 채운다', () => {
    const r = buildRoutine(parseRoutineText('[A]\n벤치프레스 20x100\n플랭크 3x5초\n스쿼트'), {}, 'bulk');
    const [bench, plank, squat] = r.days[0]!.exercises;
    expect(bench).toEqual({ exerciseId: 'bench', sets: 8, reps: [30, 30] });
    expect(plank!.reps).toEqual([10, 10]);
    expect(squat).toEqual({ exerciseId: 'squat', sets: 3, reps: [5, 8] });
    expect(r.programId).toBe('custom');
    expect(r.perWeek).toBeUndefined();
    expect(r.cardio.sessions).toBeGreaterThanOrEqual(0);
  });

  it('주 횟수가 운동일 수와 다르면 교대 횟수로 둔다', () => {
    const r = buildRoutine(parseRoutineText('# 주 3회\n[A]\n스쿼트 5x5\n[B]\n데드리프트 1x5'), {}, 'strength');
    expect(r.perWeek).toBe(3);
  });

  it('입력 예시도 모두 맞춰진다', () => {
    expect(unresolvedItems(parseRoutineText(ROUTINE_TEXT_EXAMPLE))).toEqual([]);
  });
});

describe('내보내기 → 다시 가져오기', () => {
  const routines: Routine[] = [demoData().routine!, ...ALL_PROGRAMS.slice(0, 12).map((p) => toRoutine(p, 'recomp'))];

  it('글로 내보낸 루틴을 다시 읽으면 이름·날·종목·처방이 같다', () => {
    for (const r of routines) {
      const back = buildRoutine(parseRoutineText(routineToText(r)), {}, 'recomp');
      expect(back.name).toBe(r.name);
      expect(back.days.map((d) => d.name)).toEqual(r.days.map((d) => d.name));
      expect(back.days.map((d) => d.exercises)).toEqual(r.days.map((d) => d.exercises));
      expect(back.cardio).toEqual(r.cardio);
      expect(back.perWeek).toEqual(r.perWeek);
    }
  });

  it('파일(JSON)로 내보낸 루틴을 다시 읽으면 같다', () => {
    for (const r of routines) {
      const back = buildRoutine(parseRoutineFile(routineToJson(r)), {}, 'recomp');
      expect(back.days.map((d) => [d.name, d.exercises])).toEqual(r.days.map((d) => [d.name, d.exercises]));
      expect(back.perWeek).toEqual(r.perWeek);
    }
  });

  it('전체 백업 파일과 글 파일도 받는다', () => {
    const data = demoData();
    const backup = JSON.stringify({ exportedAt: '2026-01-01', account: { name: 'a' }, data });
    expect(ids(buildRoutine(parseRoutineFile(backup), {}, 'recomp'))).toEqual(ids(data.routine!));
    expect(parseRoutineFile('﻿[A]\n스쿼트 3x5').days[0]!.items[0]!.id).toBe('squat');
  });

  it('id를 모르는 종목은 이름으로 맞추고, 형식이 틀리면 거절한다', () => {
    const file = JSON.stringify({ routine: { name: 'x', days: [{ name: 'A', exercises: [{ exerciseId: 'old_bench', name: '벤치프레스', sets: 3, reps: [5, 8] }] }] } });
    expect(parseRoutineFile(file).days[0]!.items[0]!.id).toBe('bench');
    expect(() => parseRoutineFile('{ "routine": { "name": "x", "days": [] } }')).toThrow(/루틴 형식이 아닙니다/);
    expect(() => parseRoutineFile('{ "routine": { "name": 3 } }')).toThrow(/name/);
    expect(() => parseRoutineFile('{ 깨진')).toThrow(/읽지 못했습니다/);
    expect(() => parseRoutineFile('{"data": {"routine": null}}')).toThrow(/루틴이 없습니다/);
  });

  it('파일 이름은 쓸 수 없는 글자를 뺀다', () => {
    expect(routineFileName({ ...routines[0]!, name: '상체/하체 #1' }, '2026-12-10')).toBe('minimal-pt-routine-상체하체-1-2026-12-10.json');
  });
});
