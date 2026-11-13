import { describe, expect, it } from 'vitest';
import { adaptProgram } from './adapt';
import { ARCHIVE_PROGRAMS } from './archive';
import { countSets } from './evaluate';
import { exerciseById } from './exercises';
import { guideOf } from './guides';
import { ALL_PROGRAMS, programById, toRoutine } from './programs';
import type { Goal } from './types';
import { MAJOR, volumePlan } from './volume';

const asRoutine = (days: { name: string; rows: [string, number, number, number][] }[], daysPerWeek: number) => ({
  days: days.map((d) => ({ id: d.name, name: d.name, exercises: d.rows.map(([exerciseId, sets, lo, hi]) => ({ exerciseId, sets, reps: [lo, hi] as [number, number] })) })),
  perWeek: days.length !== daysPerWeek ? daysPerWeek : undefined,
});

describe('볼륨 추천 (docs/research/volume_rules.md)', () => {
  it('보고서 계산 예시와 같은 범위를 낸다', () => {
    // 남 28 중급 증량, 체성분 정상 → 10–16
    expect(volumePlan({ level: 'intermediate', goal: 'bulk', age: 28, fatLevel: 'normal', muscleLevel: 'normal' }).targets.chest).toEqual([10, 16]);
    // 여 34 초보 리컴포지션, 체지방 과다·근육 부족 → 8–10
    expect(volumePlan({ level: 'beginner', goal: 'recomp', age: 34, fatLevel: 'over', muscleLevel: 'low' }).targets.quads).toEqual([8, 10]);
    // 남 57 중급 유지 → 6–8
    expect(volumePlan({ level: 'intermediate', goal: 'maintain', age: 57 }).targets.back).toEqual([6, 8]);
    // 여 68 초보 유지 → 4–6 (상한 -4 후 폭 2 보정)
    expect(volumePlan({ level: 'beginner', goal: 'maintain', age: 68 }).targets.glutes).toEqual([4, 6]);
    // 남 42 상급 감량 → 10–16
    expect(volumePlan({ level: 'advanced', goal: 'cut', age: 42, fatLevel: 'obese', muscleLevel: 'normal' }).targets.chest).toEqual([10, 16]);
  });

  it('근육이 발달한 중급자는 상급 범위, 작은 근육은 큰 근육의 0.5–0.67배', () => {
    const p = volumePlan({ level: 'intermediate', goal: 'bulk', age: 30, muscleLevel: 'high' });
    expect(p.level).toBe('advanced');
    expect(p.targets.chest).toEqual([12, 20]);
    expect(p.targets.biceps).toEqual([6, 13]);
  });

  it('65세 이상은 복합 종목 7–12회(근력 목적 7–9회)로 처방한다', () => {
    expect(volumePlan({ level: 'beginner', goal: 'maintain', age: 70 }).prescription.compound).toEqual([7, 12]);
    expect(volumePlan({ level: 'beginner', goal: 'strength', age: 70 }).prescription.compound).toEqual([7, 9]);
    expect(volumePlan({ level: 'beginner', goal: 'bulk', age: 30 }).prescription.compound).toEqual([6, 12]);
  });

  it('근력 목적은 근비대보다 적은 볼륨으로 충분하다', () => {
    const s = volumePlan({ level: 'beginner', goal: 'strength', age: 25 }).targets.chest;
    const h = volumePlan({ level: 'beginner', goal: 'bulk', age: 25 }).targets.chest;
    expect(s[1]).toBeLessThan(h[1]);
  });
});

describe('해외 공개 루틴', () => {
  it('13개를 불러오고, 종목은 모두 운동 DB와 자세 요령에 있다', () => {
    expect(ARCHIVE_PROGRAMS.length).toBe(13);
    expect(ARCHIVE_PROGRAMS.some((p) => p.id === 'liftmor_hirit')).toBe(false);
    for (const p of ARCHIVE_PROGRAMS) {
      expect(p.sourceUrl, p.id).toMatch(/^https:\/\//);
      // 카드 설명은 리서치 메모가 아니라 대표 종목과 주당 횟수
      expect(p.summary, p.id).toMatch(/중심, .*(분할|돌려 가며|주 \d회)\.$/);
      for (const d of p.days) for (const [id] of d.rows) {
        expect(exerciseById(id), `${p.id}:${id}`).toBeDefined();
        expect(guideOf(id), `${p.id}:${id} guide`).toBeDefined();
      }
    }
    expect(new Set(ALL_PROGRAMS.map((p) => p.id)).size).toBe(ALL_PROGRAMS.length);
  });

  it('A/B를 주 3회 돌리는 프로그램은 주간 세트를 횟수에 맞춰 센다', () => {
    const r = toRoutine(programById('stronglifts_5x5')!, 'strength');
    expect(r.days.length).toBe(2);
    expect(r.perWeek).toBe(3);
    // 스쿼트 5세트가 주 3회 → 대퇴사두 15세트
    expect(countSets(r).sets.quads).toBe(15);
  });

  it('목적에 맞춘 보완: 부족한 큰 근육을 하한까지 채우고 주 2회로, 세션은 24세트 이하', () => {
    const purposeGoal: Record<string, Goal> = { strength: 'strength', hypertrophy: 'bulk', fatloss: 'cut', health: 'maintain' };
    for (const p of ARCHIVE_PROGRAMS) {
      const plan = volumePlan({ level: p.levels[0]!, goal: purposeGoal[p.purposes![0]!]!, age: 30 });
      const a = adaptProgram(p, plan, p.equipment === 'home');
      const { sets, freq } = countSets(asRoutine(a.days, p.daysPerWeek));
      for (const m of MAJOR) {
        expect(sets[m], `${p.id}:${m} sets`).toBeGreaterThanOrEqual(plan.targets[m][0]);
        // 세션이 이미 꽉 찬 프로그램은 못 맞춘 부위를 변경 내역에 밝힌다
        const told = a.changes.some((c) => c.includes('주 2회로 맞추지 못함'));
        if (p.days.length >= 2 && !told) expect(freq[m], `${p.id}:${m} freq`).toBeGreaterThanOrEqual(2);
      }
      for (const d of a.days) expect(d.rows.reduce((x, r) => x + r[1], 0), `${p.id}:${d.name}`).toBeLessThanOrEqual(24);
    }
  });

  it('보완은 프로그램의 핵심 복합 종목 세트를 줄이지 않는다', () => {
    const p = programById('reddit_ppl')!;
    const a = adaptProgram(p, volumePlan({ level: 'beginner', goal: 'bulk', age: 30 }), false);
    for (const [i, d] of p.days.entries()) {
      for (const [id, sets] of d.rows) {
        if (['bench', 'squat', 'deadlift', 'ohp', 'bb_row'].includes(id)) expect(a.days[i]!.rows.find((r) => r[0] === id)![1]).toBe(sets);
      }
    }
    expect(a.removed).toBeGreaterThan(0);
  });
});
