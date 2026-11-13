import { describe, expect, it } from 'vitest';
import { analyze, isYouth } from './body';
import { supplements } from './nutrition';
import { PRINCIPLES } from './principles';
import { SOURCES } from './sources';
import type { InBodyRecord, Profile } from './types';
import { volumePlan } from './volume';

const rec = (weight: number, smm: number, fatMass: number): InBodyRecord => ({ id: 'x', date: '2026-11-01', weight, smm, fatMass, source: 'manual' });
const profile = (birthYear: number, p: Partial<Profile> = {}): Profile => ({ sex: 'male', birthYear, heightCm: 172, level: 'beginner', daysPerWeek: 3, equipment: 'gym', ...p });

describe('청소년(만 19세 미만)', () => {
  it('감량 목표여도 목표 열량을 유지 열량 아래로 내리지 않고, 성장기 안내를 붙인다', () => {
    const a = analyze(profile(2010), rec(80, 28, 24)); // 2026년 기준 16세, 체지방 과다
    expect(a.youth).toBe(true);
    expect(a.goal).toBe('cut');
    expect(a.targetKcal).toBeGreaterThanOrEqual(Math.round(a.tdee / 10) * 10);
    expect(a.reasons.join()).toContain('성장기');
  });

  it('성인은 그대로 감량 열량을 쓴다', () => {
    const a = analyze(profile(1995), rec(80, 28, 24));
    expect(a.youth).toBe(false);
    expect(a.targetKcal).toBeLessThan(a.tdee);
  });

  it('청소년에게는 보충제를 권하지 않는다', () => {
    const s = supplements(60, true);
    expect(s).toHaveLength(1);
    expect(s[0]!.dose).toBe('권하지 않음');
    expect(isYouth(18)).toBe(true);
    expect(isYouth(19)).toBe(false);
  });
});

describe('여성', () => {
  it('같은 체성분 판정이면 남녀의 볼륨 범위와 체중당 단백질이 같다(Roberts 2020)', () => {
    // 둘 다 체지방·근육 '정상'으로 판정되는 체성분
    const m = analyze(profile(1995), rec(70, 32, 11));
    const f = analyze(profile(1995, { sex: 'female', heightCm: 162 }), rec(55, 21.5, 13.5));
    expect([m.fatLevel, m.muscleLevel]).toEqual([f.fatLevel, f.muscleLevel]);
    const plan = (a: typeof m) => volumePlan({ level: 'intermediate', goal: 'maintain', age: 31, fatLevel: a.fatLevel, muscleLevel: a.muscleLevel }).targets;
    expect(plan(f)).toEqual(plan(m));
    // 같은 목표면 체중 1kg당 단백질도 같다(반올림 차이만)
    const perKg = (sex: 'male' | 'female', w: number, smm: number, fat: number) =>
      analyze(profile(1995, { sex, heightCm: sex === 'male' ? 172 : 162, goalOverride: 'maintain' }), rec(w, smm, fat)).proteinG / w;
    expect(Math.abs(perKg('male', 70, 32, 11) - perKg('female', 55, 21.5, 13.5))).toBeLessThan(0.1);
  });

  it('여성·임신·청소년 원칙 카드가 있고 근거가 모두 등록돼 있다', () => {
    for (const title of ['여성', '임신·출산 후', '청소년(만 19세 미만)']) {
      const p = PRINCIPLES.find((x) => x.title === title);
      expect(p, title).toBeDefined();
      for (const id of p!.refs) expect(SOURCES.some((s) => s.id === id), id).toBe(true);
    }
  });
});
