import { describe, expect, it } from 'vitest';
import { BULK_MEALS, CYCLE_PLANS, STEROID_PLAN, WEIGHT_PLAN } from '../data/cycles';
import {
  addRest,
  buildSteps,
  bulkTotals,
  completeSet,
  cycleCue,
  cycleDayName,
  cycleProgress,
  defaultQueue,
  insertItem,
  moveItem,
  removeItem,
  cycleLog,
  cycleView,
  defaultResult,
  nextMealIndex,
  pauseCycle,
  restSeconds,
  resumeCycle,
  setText,
  skipCycleStep,
  startCycleRun,
  weekAnalysis,
} from './cycle';
import { exerciseById } from './exercises';

// 2026-12-07 은 월요일
const MON = '2026-12-07';

describe('4주 사이클 데이터', () => {
  it('두 프로그램 모두 4주이고, 연결한 종목 id 는 앱에 있는 종목이다', () => {
    for (const plan of CYCLE_PLANS) {
      expect(plan.weeks.map((w) => w.week)).toEqual([1, 2, 3, 4]);
      for (const day of [...plan.weeks.flatMap((w) => w.days), plan.abs])
        for (const e of day.exercises) {
          expect(e.sets.length).toBeGreaterThan(0);
          if (e.exerciseId) expect(exerciseById(e.exerciseId), e.name).toBeTruthy();
        }
    }
  });
  it('개인 정보(이름·연락처)가 들어 있지 않다', () => {
    const text = JSON.stringify([CYCLE_PLANS, BULK_MEALS]);
    expect(text).not.toMatch(/서원준|010-|카톡|blog\.naver|facebook/);
  });
  it('웨이트는 1~2주 4일, 3·4주 3일. 스테로이드는 주 5일', () => {
    expect(WEIGHT_PLAN.weeks.map((w) => w.days.length)).toEqual([4, 4, 3, 3]);
    expect(STEROID_PLAN.weeks.map((w) => w.days.length)).toEqual([5, 5, 5, 5]);
  });
});

describe('모듈 순서(요일에 묶이지 않음)', () => {
  const state = { planId: 'weight' as const, startedAt: MON };
  it('기본 순서는 프로그램 순서, 추천은 안 한 첫 모듈', () => {
    const p = cycleProgress(WEIGHT_PLAN, state, []);
    expect(p.total).toBe(14);
    expect(p.next?.day.id).toBe('w12-mon');
    expect(p.week).toBe(1);
  });
  it('요일과 상관없이 아무 모듈이나 먼저 해도 된다(기록 이름으로 완료)', () => {
    const thu = WEIGHT_PLAN.weeks[0]!.days[3]!;
    const p = cycleProgress(WEIGHT_PLAN, state, [{ date: '2026-12-10', dayName: cycleDayName(WEIGHT_PLAN, 1, thu) }]);
    expect(p.rows.map((r) => r.status).slice(0, 4)).toEqual(['next', 'todo', 'todo', 'done']);
    expect(p.done).toBe(1);
  });
  it('옮기기·빼기·넣기', () => {
    const q = defaultQueue(WEIGHT_PLAN);
    const up = moveItem(q, q[3]!.id, -1);
    expect(up[2]!.id).toBe(q[3]!.id);
    expect(moveItem(q, q[0]!.id, -1)).toBe(q);
    const less = removeItem(q, q[0]!.id);
    expect(less).toHaveLength(13);
    const twice = insertItem(q, 1, 'w12-mon', 0);
    expect(twice[0]!.id).toBe('w1-w12-mon-2');
    expect(twice).toHaveLength(15);
    // 사용자 순서를 넣으면 그 순서대로 추천
    const p = cycleProgress(WEIGHT_PLAN, { ...state, queue: up }, []);
    expect(p.rows.map((r) => r.n)).toEqual(up.map((_, i) => i + 1));
  });
});

describe('세트·휴식 순서와 타이머', () => {
  const day = WEIGHT_PLAN.weeks[0]!.days[2]!; // 수 · 하체: 스쿼트 4, 익스텐션 4, 컬 4, 프레스 6
  const steps = buildSteps(day, 'mid');

  it('세트 뒤에 휴식을 넣고 마지막 세트 뒤에는 넣지 않는다', () => {
    expect(steps.filter((s) => s.kind === 'set')).toHaveLength(18);
    expect(steps.filter((s) => s.kind === 'rest')).toHaveLength(17);
    expect(steps[1]).toEqual({ kind: 'rest', seconds: 90, switching: false });
    expect(steps[7]).toEqual({ kind: 'rest', seconds: 90, switching: true });
    expect(steps.at(-1)!.kind).toBe('set');
  });
  it('휴식 길이: 짧게·보통·길게, 종목 사이는 5분을 넘지 않는다', () => {
    expect(restSeconds([60, 120], 'min')).toBe(60);
    expect(restSeconds([60, 120], 'max')).toBe(120);
    expect(restSeconds([30, 60], 'mid')).toBe(45);
    const heavy = buildSteps(WEIGHT_PLAN.weeks[2]!.days[0]!, 'max');
    expect(heavy[1]).toEqual({ kind: 'rest', seconds: 300, switching: false });
    expect(Math.max(...heavy.map((s) => (s.kind === 'rest' ? s.seconds : 0)))).toBe(300);
  });
  it('복근을 붙이면 뒤에 이어진다', () => {
    const withAbs = buildSteps(day, 'mid', WEIGHT_PLAN.abs);
    expect(withAbs.filter((s) => s.kind === 'set')).toHaveLength(18 + 24);
  });
  it('세트는 누를 때까지 기다리고, 휴식은 시간이 되면 다음 세트로 넘어간다', () => {
    let run = startCycleRun({ planId: 'weight', week: 1, dayId: day.id, withAbs: false, pick: 'mid', date: MON }, 0);
    expect(cycleView(run, steps, 600_000).index).toBe(0);
    run = completeSet(run, steps, 30_000, { weight: '20', reps: '15' });
    let v = cycleView(run, steps, 60_000);
    expect(v.step?.kind).toBe('rest');
    expect(v.left).toBe(60);
    expect(v.nextSet?.set).toBe(1);
    run = addRest(run, steps, 60_000, 30);
    expect(cycleView(run, steps, 60_000).left).toBe(90);
    v = cycleView(run, steps, 151_000);
    expect(v.index).toBe(2);
    expect(v.inStep).toBe(1);
    expect(v.setsDone).toBe(1);
  });
  it('일시 정지한 동안은 시간이 흐르지 않고, 휴식은 건너뛸 수 있다', () => {
    let run = startCycleRun({ planId: 'weight', week: 1, dayId: day.id, withAbs: false, pick: 'mid', date: MON }, 0);
    run = completeSet(run, steps, 10_000, { weight: '20', reps: '20' });
    run = pauseCycle(run, 20_000);
    expect(cycleView(run, steps, 500_000).left).toBe(80);
    run = resumeCycle(run, 500_000);
    run = skipCycleStep(run, steps, 501_000);
    expect(cycleView(run, steps, 501_000).step?.kind).toBe('set');
  });
  it('알림: 휴식 시작·끝 3초 전·세트 시작·끝', () => {
    let run = startCycleRun({ planId: 'weight', week: 1, dayId: day.id, withAbs: false, pick: 'mid', date: MON }, 0);
    const a = cycleView(run, steps, 1000);
    run = completeSet(run, steps, 2000, { weight: '', reps: '10' });
    const b = cycleView(run, steps, 2000);
    expect(cycleCue(null, a)).toBeNull();
    expect(cycleCue(a, b)).toBe('easy');
    const c = cycleView(run, steps, 89_500);
    const d = cycleView(run, steps, 90_100);
    expect(cycleCue(c, d)).toBe('tick');
    expect(cycleCue(d, cycleView(run, steps, 93_000))).toBe('work');
    const end = cycleView({ ...run, index: steps.length }, steps, 99_000);
    expect(cycleCue(d, end)).toBe('done');
    expect(cycleCue(end, end)).toBeNull();
  });
  it('끝낸 세트만 기록으로 바꾸고, 앱에 없는 종목은 이름으로 남긴다', () => {
    const mon = WEIGHT_PLAN.weeks[0]!.days[0]!;
    const st = buildSteps(mon, 'mid');
    const front = st.findIndex((s) => s.kind === 'set' && s.name === '바벨 프런트 레이즈');
    const run = {
      ...startCycleRun({ planId: 'weight' as const, week: 1, dayId: mon.id, withAbs: false, pick: 'mid' as const, date: MON }, 0),
      results: { 0: { weight: '10', reps: '20' }, 2: { weight: '10', reps: '' }, [front]: { weight: '7.5', reps: '12' } },
    };
    expect(cycleLog(run, st, '웨이트 1주차 월 · 가슴·어깨')).toEqual({
      date: MON,
      dayName: '웨이트 1주차 월 · 가슴·어깨',
      exercises: [
        { exerciseId: 'bench', sets: [{ weight: 10, reps: 20 }] },
        { exerciseId: '바벨 프런트 레이즈', sets: [{ weight: 7.5, reps: 12 }] },
      ],
    });
  });
  it('표기와 입력 기본값', () => {
    expect(setText({ load: '10kg', reps: '20' })).toBe('10kg × 20회');
    expect(setText({ load: '40%', reps: '' })).toBe('40% × —');
    expect(setText({ load: '20kg', reps: '맥스' })).toBe('20kg × 맥스');
    expect(setText({ load: '', reps: '15~20' })).toBe('15~20회');
    expect(defaultResult({ load: '10~20kg', reps: '20' })).toEqual({ weight: '10', reps: '20' });
    expect(defaultResult({ load: '1RM 80~120kg', reps: '1~2' })).toEqual({ weight: '80', reps: '1' });
    expect(defaultResult({ load: '40%', reps: '맥스' })).toEqual({ weight: '', reps: '' });
  });
});

describe('분석과 식단', () => {
  it('주간 세트·예상 시간·근육별 세트', () => {
    const a = weekAnalysis(WEIGHT_PLAN.weeks[0]!);
    expect(a.sets).toBe(a.days.reduce((s, d) => s + d.sets, 0));
    expect(a.days).toHaveLength(4);
    expect(a.byMuscle[0]!.sets).toBeGreaterThanOrEqual(a.byMuscle.at(-1)!.sets);
    expect(a.byMuscle.reduce((s, m) => s + m.sets, 0) + a.unmapped).toBe(a.sets);
    expect(weekAnalysis(STEROID_PLAN.weeks[0]!).sets).toBeGreaterThan(a.sets);
  });
  it('지금 시각에 맞는 다음 끼니와 하루 합계', () => {
    expect(BULK_MEALS[nextMealIndex(BULK_MEALS, '06:10')]!.time).toBe('07:00');
    expect(BULK_MEALS[nextMealIndex(BULK_MEALS, '14:10')]!.time).toBe('14:30');
    expect(BULK_MEALS[nextMealIndex(BULK_MEALS, '23:30')]!.time).toBe('취침 전');
    expect(bulkTotals(BULK_MEALS)).toEqual({ carbG: 340, proteinG: 245, kcal: 2340 });
  });
});
