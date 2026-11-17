import { describe, expect, it } from 'vitest';
import { makeBurn, weightOn } from './burn';
import { changePct, intensityLevel, kcalAsFood, monthGrid, paceGoal, periodGoal, periodLabel, periodOf, periodStats, personalRecords, previousPeriod, routineWeeklySets, shiftPeriod, weekDots, weekMessage, weeklyGoal, weekStreak } from './stats';
import type { CardioLog, InBodyRecord, Routine, WorkoutLog } from './types';
import { calories } from './wiki';

let n = 0;
const log = (date: string, sets: [string, number, number][], extra: Partial<WorkoutLog> = {}): WorkoutLog => {
  const exercises: WorkoutLog['exercises'] = [];
  for (const [exerciseId, weight, reps] of sets) {
    const ex = exercises.find((x) => x.exerciseId === exerciseId) ?? exercises[exercises.push({ exerciseId, sets: [] }) - 1]!;
    ex.sets.push({ weight, reps });
  }
  return { id: String(n++), date, dayName: 'A', exercises, ...extra };
};

const routine: Routine = {
  programId: 't',
  name: '테스트',
  days: [
    { id: 'a', name: 'A', exercises: [{ exerciseId: 'squat', sets: 3, reps: [5, 8] }, { exerciseId: 'bench', sets: 2, reps: [5, 8] }] },
    { id: 'b', name: 'B', exercises: [{ exerciseId: 'deadlift', sets: 1, reps: [5, 5] }] },
  ],
  cardio: { sessions: 0, minutes: 0 },
  perWeek: 3,
  startedAt: '2026-01-01',
};

describe('운동 현황 기간', () => {
  it('주는 월–일, 달은 1일–말일. 앞뒤로 옮기면 달 길이가 달라도 맞다', () => {
    // 2026-11-14는 토요일
    expect(periodOf('week', '2026-11-14')).toEqual({ kind: 'week', start: '2026-11-09', end: '2026-11-15' });
    expect(periodOf('month', '2026-02-10')).toEqual({ kind: 'month', start: '2026-02-01', end: '2026-02-28' });
    expect(shiftPeriod(periodOf('month', '2026-01-31'), 1).start).toBe('2026-02-01');
    expect(shiftPeriod(periodOf('week', '2026-11-14'), -1).start).toBe('2026-11-02');
    expect(periodLabel(periodOf('month', '2026-11-14'))).toBe('2026년 11월');
    expect(periodLabel(periodOf('week', '2026-11-14'))).toBe('11월 9일 – 15일');
    expect(periodLabel(periodOf('week', '2026-12-30'))).toBe('12월 28일 – 1월 3일');
  });

  it('달력은 월요일부터 7칸씩, 앞뒤 달의 날은 표시만 한다', () => {
    const rows = monthGrid(periodOf('month', '2026-11-01'));
    // 2026-11-01은 일요일 → 첫 줄은 10월 26일(월)부터
    expect(rows[0]![0]).toEqual({ date: '2026-10-26', inMonth: false });
    expect(rows[0]![6]).toEqual({ date: '2026-11-01', inMonth: true });
    expect(rows.every((r) => r.length === 7)).toBe(true);
    expect(rows.flat().filter((c) => c.inMonth)).toHaveLength(30);
    expect(rows.at(-1)!.some((c) => c.date === '2026-11-30')).toBe(true);
  });

  it('목표 횟수는 루틴의 주당 횟수, 달은 날짜 수에 비례', () => {
    expect(weeklyGoal(routine, 5)).toBe(3);
    expect(weeklyGoal({ ...routine, perWeek: undefined }, 5)).toBe(2);
    expect(weeklyGoal(null, 4)).toBe(4);
    expect(periodGoal(periodOf('week', '2026-11-14'), 3)).toBe(3);
    expect(periodGoal(periodOf('month', '2026-11-14'), 3)).toBe(13); // 3 × 30/7 = 12.9
    expect(routineWeeklySets(routine)).toBe(9); // 날별 평균 (5 + 1) ÷ 2 = 3세트 × 주 3회
  });
});

describe('기간 합계', () => {
  const logs = [
    log('2026-11-09', [['squat', 100, 5], ['squat', 100, 5], ['squat', 100, 4], ['bench', 60, 8]]),
    log('2026-11-11', [['deadlift', 140, 5], ['plank', 0, 1]], { dayName: 'B' }),
    log('2026-11-11', [['bench', 60, 0]], { dayName: '자유' }), // 횟수 0인 세트는 세지 않는다
    log('2026-11-16', [['squat', 105, 5]]), // 다음 주
  ];

  it('횟수·세트·볼륨·부위별 세트를 센다', () => {
    const s = periodStats(logs, periodOf('week', '2026-11-14'), { routine, perWeek: 3 });
    expect(s.sessions).toBe(3);
    expect(s.activeDays).toBe(2);
    expect(s.sets).toBe(6);
    expect(s.reps).toBe(5 + 5 + 4 + 8 + 5 + 1);
    expect(s.volume).toBe(100 * 14 + 60 * 8 + 140 * 5);
    expect(s.goal).toBe(3);
    expect(s.perMuscle.quads).toBe(3);
    expect(s.perMuscle.chest).toBe(1);
    // 데드리프트: 햄스트링 1, 둔근·등 0.5. 스쿼트 3세트도 둔근 0.5씩
    expect(s.perMuscle.hamstrings).toBe(1);
    expect(s.perMuscle.glutes).toBe(2);
    expect(s.days).toHaveLength(7);
    expect(s.days.find((d) => d.date === '2026-11-11')!.logs).toHaveLength(2);
  });

  it('루틴 대비 완료 세트: 루틴 날 이름이 같은 기록만, 종목별로 정한 세트까지', () => {
    const s = periodStats(logs, periodOf('week', '2026-11-14'), { routine, perWeek: 3 });
    // A: 스쿼트 3/3, 벤치 1/2 · B: 데드 1/1 · '자유'는 루틴에 없음
    expect(s.routinePlanned).toBe(6);
    expect(s.routineDone).toBe(5);
    expect(s.routineTarget).toBe(routineWeeklySets(routine));
  });

  it('달이면 부위별 세트를 주당 평균으로 바꿔 권장 범위와 비교한다', () => {
    const done = periodStats(logs, periodOf('month', '2026-11-14'), { routine, perWeek: 3, today: '2026-12-01' });
    expect(done.perMuscle.quads).toBe(4);
    expect(done.perMuscleWeekly.quads).toBeCloseTo(4 / (30 / 7), 1);
    // 진행 중인 달은 지난 날(14일 = 2주)로 나눈다
    expect(periodStats(logs, periodOf('month', '2026-11-14'), { today: '2026-11-14' }).perMuscleWeekly.quads).toBe(2);
  });

  it('소모 칼로리는 운동 백과의 종목별 계산을 세트 수만큼 더한다', () => {
    const inbody = [{ date: '2026-10-01', weight: 80 } as InBodyRecord];
    const s = periodStats(logs, periodOf('week', '2026-11-14'), { burn: makeBurn(inbody) });
    const expected = calories('squat', 80, 3).kcal + calories('bench', 80, 1).kcal + calories('deadlift', 80, 1).kcal + calories('plank', 80, 1).kcal;
    expect(s.kcal).toBe(expected);
    expect(s.kcal).toBeGreaterThan(0);
    expect(s.minutes).toBeGreaterThan(0);
  });

  it('체중은 그날 이전의 최근 측정, 없으면 첫 측정, 기록이 없으면 70kg', () => {
    const inbody = [{ date: '2026-10-01', weight: 80 }, { date: '2026-11-10', weight: 78 }] as InBodyRecord[];
    expect(weightOn(inbody, '2026-11-09')).toBe(80);
    expect(weightOn(inbody, '2026-11-12')).toBe(78);
    expect(weightOn(inbody, '2026-09-01')).toBe(80);
    expect(weightOn([], '2026-09-01')).toBe(70);
  });
});

describe('동기부여', () => {
  it('개인 기록: 이전 최고 추정 1RM을 넘은 종목만, 처음 한 종목은 빼고', () => {
    const logs = [log('2026-11-02', [['squat', 100, 5], ['bench', 60, 8]]), log('2026-11-10', [['squat', 105, 5], ['bench', 55, 8], ['deadlift', 140, 5]])];
    const prs = personalRecords(logs, periodOf('week', '2026-11-14'));
    expect(prs).toHaveLength(1);
    expect(prs[0]).toMatchObject({ exerciseId: 'squat', weight: 105, reps: 5, date: '2026-11-10' });
    expect(prs[0]!.e1rm).toBeGreaterThan(prs[0]!.before);
  });

  it('진행 중인 기간은 지난 기간의 같은 날 수까지만 비교한다', () => {
    const p = periodOf('week', '2026-11-11'); // 수요일
    expect(previousPeriod(p, '2026-11-11')).toEqual({ period: { kind: 'week', start: '2026-11-02', end: '2026-11-04' }, partial: true });
    expect(previousPeriod(p, '2026-12-01')).toEqual({ period: { kind: 'week', start: '2026-11-02', end: '2026-11-08' }, partial: false });
    // 31일 달의 31일에 30일 달과 비교하면 그 달 끝까지
    expect(previousPeriod(periodOf('month', '2026-12-31'), '2026-12-31').period.end).toBe('2026-11-30');
    // 오늘까지의 목표 페이스: 30일 달의 15일이면 목표 13회의 절반(내림)
    const nov = periodOf('month', '2026-11-01');
    expect(paceGoal(nov, 13, '2026-11-15')).toBe(6);
    expect(paceGoal(nov, 13, '2026-12-01')).toBe(13);
    expect(paceGoal(nov, 13, '2026-10-01')).toBe(0);
    expect(changePct(12, 10)).toBe(20);
    expect(changePct(5, 0)).toBeNull();
  });

  it('연속 달성 주: 이번 주는 달성했을 때만, 디로드 주는 절반만 채워도 달성', () => {
    const today = '2026-11-14';
    const logs = [
      log('2026-10-19', []), log('2026-10-20', []), // 10/19 주 2회 → 달성
      log('2026-10-26', [], { deload: true }), // 디로드 주 1회 → 달성(2의 절반)
      log('2026-11-02', []), log('2026-11-04', []), // 달성
      log('2026-11-10', []), // 이번 주 1회 → 아직
    ];
    expect(weekStreak(logs, 2, today)).toEqual({ current: 3, best: 3, thisWeekMet: false });
    const more = [...logs, log('2026-11-12', [])];
    expect(weekStreak(more, 2, today)).toEqual({ current: 4, best: 4, thisWeekMet: true });
    // 빠진 주가 있으면 끊긴다
    expect(weekStreak([log('2026-10-19', []), log('2026-10-20', []), log('2026-11-02', []), log('2026-11-03', [])], 2, today)).toEqual({ current: 1, best: 1, thisWeekMet: false });
    expect(weekStreak([], 3, today)).toEqual({ current: 0, best: 0, thisWeekMet: false });
  });

  it('이번 주 점·한 줄 격려·칼로리 환산·달력 진하기', () => {
    const dots = weekDots([log('2026-11-10', [])], '2026-11-12');
    expect(dots.map((d) => d.done)).toEqual([false, true, false, false, false, false, false]);
    expect(dots[3]).toMatchObject({ today: true, future: false });
    expect(dots[4]!.future).toBe(true);
    expect(weekMessage(1, 3, '2026-11-12')).toBe('2회 더 하면 이번 주 목표 달성입니다.');
    expect(weekMessage(3, 3, '2026-11-12')).toContain('목표 달성');
    expect(weekMessage(0, 3, '2026-11-09')).toContain('첫 운동');
    expect(weekMessage(1, 4, '2026-11-15')).toContain('할 수 있는 만큼');
    expect(kcalAsFood(600)).toBe('밥 약 2공기');
    expect(kcalAsFood(180)).toBe('바나나 약 2개');
    expect(kcalAsFood(50)).toBeNull();
    expect([0, 3, 5, 9].map((s) => intensityLevel(s, 9))).toEqual([0, 1, 2, 3]);
  });
});

describe('운동 현황 · 유산소', () => {
  const c = (date: string, seconds: number, kcal: number): CardioLog => ({ id: String(n++), date, sessionId: 'manual', met: 'walkBrisk', seconds, kcal, completed: true });

  it('유산소는 칼로리·시간·운동한 날에 합쳐지고, 근력 횟수(목표)에는 넣지 않는다', () => {
    const week = periodOf('week', '2026-11-14');
    const s = periodStats([log('2026-11-10', [['squat', 100, 5]])], week, {
      cardio: [c('2026-11-10', 1800, 200), c('2026-11-12', 2400, 300), c('2026-11-20', 600, 50)],
      equiv: (x) => x.seconds / 60,
      today: '2026-11-14',
    });
    expect(s.sessions).toBe(1);
    expect(s.activeDays).toBe(2);
    expect(s.cardioSessions).toBe(2);
    expect(s.cardioMinutes).toBe(70);
    expect(s.cardioKcal).toBe(500);
    expect(s.kcal).toBe(500);
    expect(s.cardioWeekly).toBe(70);
    const day = s.days.find((d) => d.date === '2026-11-12')!;
    expect(day.cardio).toHaveLength(1);
    expect(day.logs).toHaveLength(0);
    expect(day.kcal).toBe(300);
  });

  it('달이면 유산소 환산 분을 지난 날까지의 주당 평균으로', () => {
    const month = periodOf('month', '2026-11-14');
    const s = periodStats([], month, { cardio: [c('2026-11-03', 3000, 0), c('2026-11-10', 3000, 0)], today: '2026-11-14' });
    // 14일 = 2주, 100분 → 주당 50분
    expect(s.cardioWeekly).toBe(50);
  });
});
