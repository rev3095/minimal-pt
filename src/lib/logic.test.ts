import { describe, expect, it } from 'vitest';
import { analyze, validateInBody } from './body';
import { getCohort, percentileBelow, topPercent } from './cohort';
import { demoData } from './demo';
import { countSets, evaluateRoutine } from './evaluate';
import { exerciseById } from './exercises';
import { weekStart } from './format';
import { progressInsight } from './progress';
import { CARDIO_BY_GOAL, PROGRAMS, WHO_CARDIO_MAX, WHO_CARDIO_MIN, cardioMinutes, programById, recommendPrograms, toRoutine } from './programs';
import { bestLifts, e1rm, weeklyStats } from './training';
import { SOURCES } from './sources';
import type { InBodyRecord, Profile } from './types';

const profile = (p: Partial<Profile> = {}): Profile => ({
  sex: 'male',
  birthYear: new Date().getFullYear() - 30,
  heightCm: 175,
  level: 'beginner',
  daysPerWeek: 3,
  equipment: 'gym',
  ...p,
});
const rec = (weight: number, smm: number, fatMass: number, date = '2026-01-01'): InBodyRecord => ({ id: 'x', date, weight, smm, fatMass, source: 'manual' });

describe('체성분 분석', () => {
  it('체지방이 많고 근육이 부족하면 C형, 감량 목표', () => {
    const a = analyze(profile(), rec(92, 30, 30));
    expect(a.shape).toBe('C');
    expect(a.fatLevel).toBe('obese');
    expect(a.goal).toBe('cut');
    expect(a.control.fat).toBeLessThan(0);
  });

  it('근육이 많고 체지방이 낮으면 D형', () => {
    const a = analyze(profile(), rec(80, 39, 10));
    expect(a.shape).toBe('D');
    expect(a.muscleLevel).toBe('high');
    expect(a.goal).toBe('maintain');
  });

  it('마른 체형은 증량 목표, 부족한 근육량을 알려준다', () => {
    const a = analyze(profile(), rec(58, 25, 8));
    expect(a.goal).toBe('bulk');
    expect(a.control.muscle).toBeGreaterThan(0);
  });

  it('사용자가 고른 목표가 우선한다', () => {
    const a = analyze(profile({ goalOverride: 'maintain' }), rec(92, 30, 30));
    expect(a.suggestedGoal).toBe('cut');
    expect(a.goal).toBe('maintain');
  });

  it('여성 기준 범위를 쓴다', () => {
    const a = analyze(profile({ sex: 'female', heightCm: 162 }), rec(55, 21.5, 13.5));
    expect(a.fatLevel).toBe('normal');
    expect(a.muscleLevel).toBe('normal');
  });

  it('말이 안 되는 입력을 거른다', () => {
    expect(validateInBody({ weight: 70, smm: 30, fatMass: 12 })).toBeNull();
    expect(validateInBody({ weight: 70, smm: 50, fatMass: 25 })).not.toBeNull();
    expect(validateInBody({ weight: 7, smm: 30, fatMass: 12 })).not.toBeNull();
  });
});

describe('프로그램', () => {
  it('모든 프로그램의 종목이 운동 DB 에 있다', () => {
    for (const p of PROGRAMS) {
      expect(p.days.length).toBe(p.daysPerWeek);
      for (const d of p.days) for (const [id] of d.rows) expect(exerciseById(id), `${p.id}:${id}`).toBeDefined();
    }
  });

  // 근거 기준 (docs/ROUTINE_SOURCES.md): ACSM 2026, Schoenfeld 2016·2017
  it('모든 프로그램은 큰 근육을 주 2회 이상 자극한다', () => {
    for (const p of PROGRAMS) {
      const { freq } = countSets(toRoutine(p, 'recomp'));
      for (const m of ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes'] as const) {
        expect(freq[m], `${p.id}:${m}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('큰 근육 주간 세트: 최소 구성은 6세트, 주 4일 이상은 10세트 이상', () => {
    for (const p of PROGRAMS) {
      const { sets } = countSets(toRoutine(p, 'recomp'));
      const floor = p.daysPerWeek >= 4 ? 10 : p.daysPerWeek === 3 ? 7.5 : 6;
      for (const m of ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes'] as const) {
        expect(sets[m], `${p.id}:${m}`).toBeGreaterThanOrEqual(floor);
        expect(sets[m], `${p.id}:${m}`).toBeLessThanOrEqual(20);
      }
    }
  });

  it('한 세션은 24세트를 넘지 않고, 모든 프로그램에 근거 문헌이 있다', () => {
    for (const p of PROGRAMS) {
      for (const d of p.days) expect(d.rows.reduce((a, r) => a + r[1], 0), `${p.id}:${d.name}`).toBeLessThanOrEqual(24);
      expect(p.basis.length).toBeGreaterThan(20);
      expect(p.refs.length).toBeGreaterThan(0);
      for (const id of p.refs) expect(SOURCES.some((s) => s.id === id), `${p.id}:${id}`).toBe(true);
    }
  });

  it('목표별 유산소 처방은 WHO 범위(주 150–300분) 안에 있다', () => {
    for (const c of Object.values(CARDIO_BY_GOAL)) {
      expect(cardioMinutes(c)).toBeGreaterThanOrEqual(WHO_CARDIO_MIN);
      expect(cardioMinutes(c)).toBeLessThanOrEqual(WHO_CARDIO_MAX);
    }
  });

  it('감량 목표에서 유산소가 주 150분에 못 미치면 감점과 제안이 나온다', () => {
    const r = toRoutine(programById('cut3')!, 'cut');
    const full = evaluateRoutine(r, 'beginner', 'cut', 30);
    r.cardio = { sessions: 3, minutes: 30 };
    const low = evaluateRoutine(r, 'beginner', 'cut', 30);
    expect(low.score).toBeLessThan(full.score);
    expect(low.suggestions.some((s) => s.includes('150분'))).toBe(true);
  });

  it('홈트 프로그램은 집에서 가능한 종목만 쓴다', () => {
    for (const p of PROGRAMS.filter((x) => x.equipment === 'home')) {
      for (const d of p.days) for (const [id] of d.rows) expect(exerciseById(id)!.home, `${p.id}:${id}`).toBe(true);
    }
  });

  it('비만 입문자에게는 감량 전신 3일을 먼저 권한다', () => {
    const p = profile();
    const recs = recommendPrograms(p, analyze(p, rec(98, 31, 33)));
    expect(recs[0]!.program.id).toBe('cut3');
  });

  it('주 6일 상급 증량은 PPL 6일', () => {
    const p = profile({ level: 'advanced', daysPerWeek: 6 });
    const recs = recommendPrograms(p, analyze(p, rec(72, 33, 9)));
    expect(recs[0]!.program.id).toBe('ppl6');
  });

  it('장비가 집이면 홈트만 추천한다', () => {
    const p = profile({ equipment: 'home' });
    const recs = recommendPrograms(p, analyze(p, rec(75, 31, 15)));
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.every((r) => r.program.equipment === 'home')).toBe(true);
  });
});

describe('루틴 평가', () => {
  it('기본 프로그램은 자기 대상 수준에서 B 이상', () => {
    for (const p of PROGRAMS) {
      const level = p.levels.includes('intermediate') ? 'intermediate' : p.levels[0]!;
      const goal = p.id === 'cut3' ? 'cut' : 'recomp';
      const ev = evaluateRoutine(toRoutine(p, goal), p.daysPerWeek <= 3 && p.levels.includes('beginner') ? 'beginner' : level, goal, 30);
      expect(ev.score, `${p.id} ${ev.score} ${ev.items.map((i) => `${i.key}:${i.score}`).join(' ')}`).toBeGreaterThanOrEqual(80);
    }
  });

  it('하체를 빼면 점수가 떨어지고 제안이 나온다', () => {
    const r = toRoutine(programById('ul4')!, 'recomp');
    const full = evaluateRoutine(r, 'intermediate', 'recomp', 30);
    r.days = r.days.filter((d) => !d.name.startsWith('하체'));
    const upperOnly = evaluateRoutine(r, 'intermediate', 'recomp', 30);
    expect(upperOnly.score).toBeLessThan(full.score - 15);
    expect(upperOnly.suggestions.some((s) => s.includes('하체'))).toBe(true);
  });

  it('협응근은 0.5세트로 센다', () => {
    const r = toRoutine(programById('minimal2')!, 'maintain');
    r.days = [{ id: 'd', name: 'x', exercises: [{ exerciseId: 'bench', sets: 4, reps: [6, 10] }] }];
    const { sets } = countSets(r);
    expect(sets.chest).toBe(4);
    expect(sets.triceps).toBe(2);
  });
});

describe('기록·비교', () => {
  it('추정 1RM', () => {
    expect(e1rm(100, 5)).toBeCloseTo(116.67, 1);
    expect(e1rm(0, 10)).toBe(0);
  });

  it('주 시작은 월요일', () => {
    expect(weekStart('2026-11-12')).toBe('2026-11-09');
    expect(weekStart('2026-11-15')).toBe('2026-11-09');
    expect(weekStart('2026-11-16')).toBe('2026-11-16');
  });

  it('백분위는 평균에서 50, 낮을수록 좋은 지표는 뒤집힌다', () => {
    expect(percentileBelow(23, [23, 6])).toBeCloseTo(50, 0);
    expect(topPercent(17, [23, 6], false)).toBeLessThan(20);
    expect(topPercent(46, [43, 3.5], true)).toBeLessThan(25);
  });

  it('샘플 데이터로 전체 흐름이 돈다', () => {
    const d = demoData('2026-11-12');
    const p = d.profile!;
    expect(d.inbody.length).toBe(5);
    expect(d.logs.length).toBeGreaterThan(30);
    expect(d.logs.every((l) => l.date <= '2026-11-12')).toBe(true);
    const weeks = weeklyStats(d.logs, 8, '2026-11-12');
    expect(weeks.length).toBe(8);
    expect(weeks[3]!.sets).toBeGreaterThan(40);
    expect(bestLifts(d.logs).squat).toBeGreaterThan(100);
    const ins = progressInsight(d.inbody[0]!, d.inbody[4]!, d.logs, p.level, getCohort(p.sex, 33));
    expect(ins.dFat).toBeLessThan(0);
    expect(ins.dSmm).toBeGreaterThan(0);
    expect(ins.training.setsPerWeek).toBeGreaterThan(30);
    expect(ins.verdicts.length).toBeGreaterThan(1);
  });
});
