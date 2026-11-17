import { describe, expect, it } from 'vitest';
import {
  BURN_FACTS,
  CARDIO_METS,
  CARDIO_PRINCIPLES,
  CARDIO_SESSIONS,
  advanceRun,
  cueBetween,
  elapsedSec,
  finishRun,
  fmtDuration,
  heartRateZones,
  kcalPerMin,
  outline,
  pauseRun,
  resumeRun,
  runView,
  sessionKcal,
  sessionSeconds,
  skipStep,
  startRun,
  thirtyMinute,
  cardioName,
  equivMinutes,
  manualKcal,
  MANUAL_ID,
  MANUAL_OPTIONS,
  WHO_WEEKLY,
  type Step,
} from './cardio';
import { SOURCES } from './sources';

const has = (id: string) => SOURCES.some((s) => s.id === id);

describe('유산소·HIIT 세션', () => {
  it('세션 id는 겹치지 않고, 초보 세션은 점프·달리기 없이 30분 안팎', () => {
    expect(new Set(CARDIO_SESSIONS.map((s) => s.id)).size).toBe(CARDIO_SESSIONS.length);
    const beginners = CARDIO_SESSIONS.filter((s) => s.level === 'beginner');
    expect(beginners.length).toBeGreaterThanOrEqual(3);
    for (const s of beginners) {
      const m = sessionSeconds(s) / 60;
      expect(m, s.id).toBeGreaterThanOrEqual(28);
      expect(m, s.id).toBeLessThanOrEqual(31);
      // 과체중 초보: 충격이 큰 활동(달리기·HIIT·줄넘기)을 쓰지 않는다
      for (const st of s.steps) expect(['jog', 'run10', 'hiitVigorous'], `${s.id}:${st.label}`).not.toContain(st.met);
    }
  });

  it('모든 세션은 워밍업으로 시작해 마무리로 끝나고, 구간 시간은 양수', () => {
    for (const s of CARDIO_SESSIONS) {
      expect(s.steps[0]!.kind, s.id).toBe('warmup');
      expect(s.steps.at(-1)!.kind, s.id).toBe('cooldown');
      for (const st of s.steps) expect(st.seconds).toBeGreaterThan(0);
      expect(sessionSeconds(s) / 60, s.id).toBeLessThanOrEqual(34);
    }
  });

  it('선 근력·후 유산소 세션은 근력 구간이 유산소 구간보다 앞선다', () => {
    const s = CARDIO_SESSIONS.find((x) => x.id === 'strength-then-cardio')!;
    const lastStrength = s.steps.map((x) => x.met).lastIndexOf('circuitModerate');
    const firstBike = s.steps.findIndex((x) => x.kind === 'work' && x.met === 'bikeModerate');
    expect(lastStrength).toBeLessThan(firstBike);
  });

  it('요약(outline)은 워밍업·본운동·마무리 시간의 합이 전체와 같다', () => {
    for (const s of CARDIO_SESSIONS) {
      const o = outline(s);
      expect(o.filter((x) => x.label.startsWith('본운동')).length).toBe(1);
      expect(o.reduce((a, x) => a + x.minutes, 0)).toBeCloseTo(sessionSeconds(s) / 60, 0);
    }
  });

  it('타바타식은 20초 운동·10초 쉬기 8회 묶음', () => {
    const s = CARDIO_SESSIONS.find((x) => x.id === 'home-tabata')!;
    expect(s.steps.filter((x) => x.kind === 'work' && x.seconds === 20).length).toBe(32);
    expect(s.steps.filter((x) => x.seconds === 10).length).toBe(32);
  });

  it('근거 id는 모두 sources.ts 에 있다', () => {
    for (const s of CARDIO_SESSIONS) for (const id of s.refs) expect(has(id), `${s.id}:${id}`).toBe(true);
    for (const p of [BURN_FACTS, ...CARDIO_PRINCIPLES]) for (const id of p.refs) expect(has(id), `${p.title}:${id}`).toBe(true);
  });
});

describe('칼로리·심박수', () => {
  it('Compendium 공식: MET × 3.5 × 체중 ÷ 200', () => {
    expect(kcalPerMin(7, 80)).toBeCloseTo(9.8);
    expect(CARDIO_METS.walkBrisk.met).toBe(4.8);
    expect(CARDIO_METS.hiitVigorous.code).toBe('02214');
  });

  it('세션 칼로리는 체중에 비례하고, 운동 후 추가분은 순 소모의 6–15%', () => {
    const s = CARDIO_SESSIONS[0]!;
    const a = sessionKcal(s.steps, 60);
    const b = sessionKcal(s.steps, 90);
    expect(b.kcal / a.kcal).toBeCloseTo(1.5, 1);
    expect(a.minutes).toBe(30);
    expect(a.afterLo).toBeLessThan(a.afterHi);
    expect(a.afterHi).toBeLessThan(a.kcal * 0.15);
  });

  it('걸린 시간 기준: 반만 하면 칼로리도 줄어든다', () => {
    const steps: Step[] = [
      { kind: 'warmup', label: 'a', seconds: 600, met: 'walkEasy' },
      { kind: 'cooldown', label: 'b', seconds: 600, met: 'walkEasy' },
    ];
    expect(sessionKcal(steps, 70, [600, 0]).kcal * 2).toBeCloseTo(sessionKcal(steps, 70).kcal, -1);
  });

  it('30분 비교는 작은 것부터, 빠르게 걷기 < 달리기', () => {
    const list = thirtyMinute(80);
    for (let i = 1; i < list.length; i++) expect(list[i]!.kcal).toBeGreaterThanOrEqual(list[i - 1]!.kcal);
    expect(list.find((x) => x.key === 'walkBrisk')!.kcal).toBe(202);
  });

  it('최대 심박수 208 − 0.7 × 나이', () => {
    const z = heartRateZones(40);
    expect(z.max).toBe(180);
    expect(z.moderate).toEqual([115, 137]);
    expect(z.vigorous[0]).toBe(139);
  });
});

describe('세션 타이머', () => {
  const steps: Step[] = [
    { kind: 'warmup', label: '워밍업', seconds: 60, met: 'walkEasy' },
    { kind: 'work', label: '빠르게', seconds: 30, met: 'walkFast' },
    { kind: 'cooldown', label: '마무리', seconds: 60, met: 'walkEasy' },
  ];
  const t0 = 1_000_000;
  const at = (s: number) => t0 + s * 1000;

  it('시간이 지나면 다음 구간으로 넘어간다', () => {
    const r = startRun('x', t0);
    expect(runView(r, steps, at(10))).toMatchObject({ index: 0, left: 50, done: false });
    const v = runView(r, steps, at(75));
    expect(v.index).toBe(1);
    expect(v.left).toBe(15);
    expect(v.step!.label).toBe('빠르게');
    expect(v.next!.label).toBe('마무리');
    expect(runView(r, steps, at(200)).done).toBe(true);
  });

  it('일시 정지한 시간은 걸린 시간에서 빠진다', () => {
    let r = startRun('x', t0);
    r = pauseRun(r, at(20));
    expect(elapsedSec(r, at(500))).toBe(20);
    r = resumeRun(r, at(500));
    expect(elapsedSec(r, at(510))).toBe(30);
    expect(finishRun(r, steps, at(510))).toMatchObject({ seconds: 30, spent: [30], completed: false });
  });

  it('건너뛰기는 쓴 시간만 기록하고 다음 구간을 처음부터 시작', () => {
    let r = startRun('x', t0);
    r = skipStep(r, steps, at(12));
    expect(r.spent).toEqual([12]);
    const v = runView(r, steps, at(20));
    expect(v.index).toBe(1);
    expect(v.left).toBe(22);
    r = advanceRun(r, steps, at(50));
    expect(r.index).toBe(2);
    expect(r.spent).toEqual([12, 30]);
    const f = finishRun(r, steps, at(200));
    expect(f.completed).toBe(true);
    expect(f.spent).toEqual([12, 30, 60]);
    expect(f.seconds).toBe(200);
  });

  it('진행률은 0에서 1 사이, 끝나면 1', () => {
    const r = startRun('x', t0);
    expect(runView(r, steps, at(0)).progress).toBe(0);
    expect(runView(r, steps, at(75)).progress).toBeCloseTo(75 / 150);
    expect(runView(r, steps, at(999)).progress).toBe(1);
  });

  it('소리 알림: 구간 끝 3·2·1초 째깍, 운동/회복 구간 시작, 끝. 처음 열 때와 같은 초에서는 울리지 않음', () => {
    const r = startRun('x', t0);
    const v = (s: number) => runView(r, steps, at(s));
    expect(cueBetween(null, v(10))).toBeNull();
    expect(cueBetween(v(10), v(10.5))).toBeNull();
    expect(cueBetween(v(56.9), v(57.1))).toBe('tick'); // 남은 3초
    expect(cueBetween(v(55.9), v(56.1))).toBeNull(); // 남은 4초
    expect(cueBetween(v(59.9), v(60.1))).toBe('work'); // 빠르게 시작
    expect(cueBetween(v(89.9), v(90.1))).toBe('easy'); // 마무리 시작
    expect(cueBetween(v(149.9), v(150.1))).toBe('done');
    expect(cueBetween(v(151), v(152))).toBeNull();
  });

  it('시간 표기', () => {
    expect(fmtDuration(65)).toBe('1:05');
    expect(fmtDuration(3725)).toBe('1:02:05');
  });
});

describe('유산소 직접 기록', () => {
  it('직접 기록 칼로리는 고른 종류의 MET × 시간, 이름은 종류 이름', () => {
    expect(manualKcal('walkBrisk', 30, 70)).toBe(Math.round(kcalPerMin(4.8, 70) * 30));
    expect(manualKcal('jog', 0, 70)).toBe(0);
    expect(MANUAL_OPTIONS.every((k) => k in CARDIO_METS)).toBe(true);
    expect(cardioName({ sessionId: MANUAL_ID, met: 'jog' })).toBe(CARDIO_METS.jog.label);
    expect(cardioName({ sessionId: MANUAL_ID, met: '없는것' })).toBe('유산소');
    expect(cardioName({ sessionId: CARDIO_SESSIONS[0]!.id })).toBe(CARDIO_SESSIONS[0]!.name);
  });

  it('WHO 환산: 중강도 1배, 고강도(6 MET 이상) 2배, 3 MET 미만은 0', () => {
    expect(equivMinutes({ sessionId: MANUAL_ID, met: 'walkBrisk', seconds: 1800 })).toBe(30);
    expect(equivMinutes({ sessionId: MANUAL_ID, met: 'run10', seconds: 1800 })).toBe(60);
    // 타이머 세션: 구간 강도 비율대로. 끝까지 하면 계획 그대로, 절반이면 절반
    const s = CARDIO_SESSIONS.find((x) => x.level === 'intermediate')!;
    const full = s.steps.reduce((a, x) => a + (CARDIO_METS[x.met].met >= 6 ? 2 : CARDIO_METS[x.met].met >= 3 ? 1 : 0) * x.seconds, 0) / 60;
    expect(equivMinutes({ sessionId: s.id, seconds: sessionSeconds(s) })).toBeCloseTo(full);
    expect(equivMinutes({ sessionId: s.id, seconds: sessionSeconds(s) / 2 })).toBeCloseTo(full / 2);
    expect(WHO_WEEKLY.min).toBe(150);
  });
});
