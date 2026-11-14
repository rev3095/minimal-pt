import { describe, expect, it } from 'vitest';
import { analyze } from './body';
import { getCohort } from './cohort';
import { youthBmi } from './growth';

// 2017 소아청소년 성장도표 표에 함께 실린 백분위수(5, 50, 85, 95). LMS 식으로 다시 계산해 0.1 이내로 맞아야 한다.
const TABLE: [sex: 'male' | 'female', age: number, p5: number, p50: number, p85: number, p95: number][] = [
  ['male', 10, 14.7, 18.4, 21.2, 23.1],
  ['male', 14, 16.5, 20.8, 23.9, 26.0],
  ['male', 18, 18.3, 22.3, 25.1, 26.9],
  ['female', 10, 14.4, 17.8, 20.6, 22.4],
  ['female', 14, 16.4, 20.3, 23.3, 25.2],
  ['female', 18, 17.6, 21.0, 23.7, 25.5],
];

describe('소아청소년 성장도표 BMI', () => {
  it('LMS 로 계산한 기준선이 표의 백분위수와 맞는다', () => {
    for (const [sex, age, p5, p50, p85, p95] of TABLE) {
      const r = youthBmi(20, sex, age);
      expect(Math.abs(r.p5 - p5)).toBeLessThanOrEqual(0.1);
      expect(Math.abs(r.p50 - p50)).toBeLessThanOrEqual(0.1);
      expect(Math.abs(r.p85 - p85)).toBeLessThanOrEqual(0.1);
      expect(Math.abs(r.p95 - p95)).toBeLessThanOrEqual(0.1);
    }
  });

  it('5 미만 저체중, 85–95 과체중, 95 이상 비만으로 판정한다', () => {
    expect(youthBmi(14, 'male', 14).status).toBe('under');
    expect(youthBmi(20.8, 'male', 14).status).toBe('normal');
    expect(youthBmi(24.5, 'male', 14).status).toBe('over');
    expect(youthBmi(26.5, 'male', 14).status).toBe('obese');
    // 대한의사협회지 예시와 같은 방향: 같은 BMI라도 나이가 어리면 더 높은 백분위수
    expect(youthBmi(20.5, 'female', 10).percentile).toBeGreaterThan(youthBmi(20.5, 'female', 16).percentile);
  });

  it('청소년 분석에 성장도표 판정이 붙고, 비교 화면 BMI 출처가 성장도표다', () => {
    const profile = { birthYear: 2010, sex: 'male' as const, heightCm: 170, level: 'beginner' as const, daysPerWeek: 3, homeOnly: false };
    const rec = { id: 'x', date: '2026-11-01', weight: 72, smm: 30, fatMass: 16 };
    const a = analyze(profile as never, rec as never);
    expect(a.youthBmi?.status).toBe('over');
    expect(a.reasons.some((t) => t.includes('성장도표'))).toBe(true);
    const c = getCohort('male', 16);
    expect(c.sources.bmi.label).toContain('성장도표');
    expect(c.bmi[0]).toBeCloseTo(21.6, 1);
    // 성인은 성장도표 판정이 없다
    expect(analyze({ ...profile, birthYear: 1990 } as never, rec as never).youthBmi).toBeUndefined();
  });
});
