import { describe, expect, it } from 'vitest';
import { PLACES } from '../data/camps';
import { parseBackup } from './backup';
import { EXAMPLES, SPORTS, bodyCheck, dayMinutes, daySchedule, energy, lossPlan, mifflin, phases, rankPlaces, sportTable, validateInput, weekFactor, weekPlan, type CustomInput } from './custom';
import { SOURCES } from './sources';
import { emptyData } from './types';

const ex = EXAMPLES[0]!.input;
const withInput = (over: Partial<CustomInput>): CustomInput => ({ ...ex, ...over });

describe('맞춤 루틴: 목표 점검', () => {
  it('예제(177cm 85kg → 70kg): 적정 체중은 약 69kg, 지금은 비만 단계', () => {
    const b = bodyCheck(ex);
    expect(b.idealKg).toBeCloseTo(68.9, 1);
    expect(b.bmi).toBeCloseTo(27.1, 1);
    expect(b.status).toBe('비만');
    expect(b.targetTooLow).toBe(false);
  });

  it('4주에 15kg은 권장 속도를 넘는다고 알려 주고, 가능한 폭과 걸리는 기간을 준다', () => {
    const l = lossPlan(ex);
    expect(l.needKg).toBe(15);
    expect(l.reachable).toBe(false);
    expect(l.inPeriod[0]).toBeGreaterThan(2);
    expect(l.inPeriod[1]).toBeLessThan(3.5);
    expect(l.requiredRate).toBeGreaterThan(4);
    expect(l.weeksNeeded[0]).toBe(20);
    expect(l.message).toContain('권장 속도');
  });

  it('권장 속도 안이면 가능하다고 한다', () => {
    expect(lossPlan(withInput({ targetKg: 83 })).reachable).toBe(true);
  });

  it('목표가 지금보다 높으면 감량 계획이 아니다', () => {
    const i = withInput({ targetKg: 88 });
    expect(lossPlan(i).needKg).toBeLessThan(0);
    expect(energy(i).deficit).toBeLessThanOrEqual(5);
  });

  it('입력 범위를 벗어나면 안내한다', () => {
    expect(validateInput(ex)).toBeNull();
    expect(validateInput(withInput({ age: 17 }))).toContain('19세');
    expect(validateInput(withInput({ heightCm: NaN }))).toContain('키');
  });
});

describe('맞춤 루틴: 주간 계획', () => {
  it('웨이트는 주 4일, 일요일은 쉬는 날, 하체 날에는 충격이 큰 종목을 넣지 않는다', () => {
    const plan = weekPlan(ex);
    expect(plan).toHaveLength(7);
    expect(plan.filter((d) => d.blocks.some((b) => b.kind === 'weights'))).toHaveLength(4);
    expect(plan[6]!.rest).toBe(true);
    for (const d of plan.filter((p) => p.title.includes('하체'))) expect(d.blocks.some((b) => b.kind === 'sport')).toBe(false);
  });

  it('하루를 통째로 써도 하루 운동은 4시간을 넘기지 않는다', () => {
    for (const d of weekPlan(withInput({ hoursPerDay: 16 }))) expect(dayMinutes(d)).toBeLessThanOrEqual(240);
  });

  it('1주차는 3주차보다 양이 적고, 웨이트 시간은 그대로다', () => {
    const total = (w: number) => weekPlan(ex, w).reduce((s, d) => s + dayMinutes(d), 0);
    expect(total(1)).toBeLessThan(total(2));
    expect(total(2)).toBeLessThan(total(3));
    expect(weekFactor(1)).toBe(0.7);
    expect(weekPlan(ex, 1)[0]!.blocks[0]!.minutes).toBe(weekPlan(ex, 3)[0]!.blocks[0]!.minutes);
  });

  it('하루 1시간이면 전신 웨이트 3일과 종목 3일로 줄인다', () => {
    const plan = weekPlan(withInput({ hoursPerDay: 1 }));
    expect(plan.filter((d) => d.blocks.some((b) => b.kind === 'weights'))).toHaveLength(3);
    for (const d of plan) expect(dayMinutes(d)).toBeLessThanOrEqual(60);
  });

  it('고른 종목을 돌아가며 넣고, 종목을 안 고르면 걷기·자전거로 채운다', () => {
    const names = weekPlan(ex).flatMap((d) => d.blocks.filter((b) => b.kind === 'sport').map((b) => b.name));
    expect(new Set(names).size).toBeGreaterThanOrEqual(3);
    expect(weekPlan(withInput({ sports: [] })).some((d) => d.blocks.some((b) => b.kind === 'sport'))).toBe(false);
  });

  it('시간표는 시간순이고 운동·식사·잠이 들어 있다', () => {
    const slots = daySchedule(weekPlan(ex)[0]!, 170);
    expect(slots.map((s) => s.time)).toEqual(slots.map((s) => s.time).sort());
    expect(slots.filter((s) => s.kind === 'train').length).toBeGreaterThanOrEqual(2);
    expect(slots.filter((s) => s.kind === 'meal')).toHaveLength(4);
    expect(slots.at(-1)!.label).toContain('잠');
  });

  it('기간에 맞춰 주차별 흐름을 준다', () => {
    expect(phases(ex)).toHaveLength(4);
    expect(phases(withInput({ weeks: 1 }))).toHaveLength(1);
    expect(phases(withInput({ weeks: 8 }))[2]!.weeks).toBe('3–7주차');
  });
});

describe('맞춤 루틴: 열량', () => {
  it('Mifflin-St Jeor 식', () => {
    expect(mifflin(ex)).toBeCloseTo(1836.25, 2);
    expect(mifflin(withInput({ sex: 'female' }))).toBeCloseTo(1670.25, 2);
  });

  it('섭취 열량은 기초대사량보다 낮지 않고, 감량 속도는 권장 범위 안이다', () => {
    const e = energy(ex);
    expect(e.intake).toBeGreaterThanOrEqual(e.bmr);
    expect(e.tdee).toBe(e.base + e.exercise);
    expect(e.macros.proteinG).toBe(170);
    const pct = (Math.abs(e.kgPerWeek) / ex.weightKg) * 100;
    expect(pct).toBeGreaterThanOrEqual(0.65);
    expect(pct).toBeLessThanOrEqual(1.05);
    expect(e.macros.carbG * 4 + e.macros.proteinG * 4 + e.macros.fatG * 9).toBeCloseTo(e.intake, -2);
  });

  it('근육 우선이면 덜 줄인다', () => {
    expect(energy(withInput({ priority: 'muscle' })).deficit).toBeLessThan(energy(ex).deficit);
  });
});

describe('맞춤 루틴: 종목과 지낼 곳', () => {
  it('종목 id 가 겹치지 않고 MET 코드는 5자리다', () => {
    expect(new Set(SPORTS.map((s) => s.id)).size).toBe(SPORTS.length);
    for (const s of SPORTS) expect(s.code).toMatch(/^\d{5}$/);
  });

  it('고른 종목이 위에 오고, 체중이 많이 나가면 충격이 큰 종목에 주의 표시', () => {
    const rows = sportTable(ex);
    expect(rows.slice(0, ex.sports.length).every((r) => r.chosen)).toBe(true);
    expect(rows.find((r) => r.id === 'run')!.careful).toBe(true);
    expect(rows.find((r) => r.id === 'swim')!.careful).toBe(false);
    // 85kg 로 러닝(8.5 MET) 1시간 = 8.5 × 3.5 × 85 ÷ 200 × 60
    expect(rows.find((r) => r.id === 'run')!.kcalPerHour).toBe(759);
  });

  it('지낼 곳 자료: id 가 겹치지 않고 출처 주소가 있다', () => {
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    for (const p of PLACES) {
      expect(p.links.length).toBeGreaterThan(0);
      for (const l of p.links) expect(l.url).toMatch(/^https:\/\//);
      expect(p.rent.low).toBeLessThanOrEqual(p.rent.high);
      if (p.group === 'kr') expect(p.hours).toBeGreaterThan(0);
    }
  });

  it('국내를 고르면 국내만, 방값 예산에 맞는 곳이 먼저 온다', () => {
    const kr = rankPlaces(PLACES, ex);
    expect(kr.length).toBeGreaterThanOrEqual(4);
    expect(kr.every((r) => r.place.group === 'kr')).toBe(true);
    expect(kr[0]!.fit).toBe('ok');
    for (let k = 1; k < kr.length; k++) expect(kr[k - 1]!.score).toBeGreaterThanOrEqual(kr[k]!.score);
    const abroad = rankPlaces(PLACES, { ...ex, where: 'abroad' });
    expect(abroad.length).toBeGreaterThanOrEqual(3);
    expect(abroad.every((r) => r.place.group !== 'kr')).toBe(true);
    expect(rankPlaces(PLACES, { ...ex, where: 'any' })).toHaveLength(PLACES.length);
  });

  it('근거 문헌이 모두 등록돼 있다', async () => {
    const { CUSTOM_REFS } = await import('./custom');
    for (const id of CUSTOM_REFS) expect(SOURCES.some((s) => s.id === id)).toBe(true);
  });
});

describe('맞춤 루틴: 백업', () => {
  it('맞춤 루틴 조건이 백업에 들어가고 다시 읽힌다', () => {
    const back = parseBackup(JSON.stringify({ data: { ...emptyData(), custom: ex } }));
    expect(back.data.custom).toEqual(ex);
    // 맞춤 루틴이 없는 예전 백업은 null 로 읽는다
    const old = { ...emptyData(), profile: { sex: 'male', birthYear: 2001, heightCm: 177, level: 'beginner', daysPerWeek: 4, equipment: 'gym' } } as Record<string, unknown>;
    delete old.custom;
    expect(parseBackup(JSON.stringify({ data: old })).data.custom).toBeNull();
  });
});
