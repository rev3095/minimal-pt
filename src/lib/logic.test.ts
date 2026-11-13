import { describe, expect, it } from 'vitest';
import { analyze, validateInBody } from './body';
import { getCohort, percentileBelow, topPercent } from './cohort';
import { demoData } from './demo';
import { countSets, evaluateRoutine } from './evaluate';
import { backupJson, mergeData, parseBackup } from './backup';
import { FIELDS, decideApply, recordToValues, valuesToRecord } from './inbodyFields';
import { sheetToValues } from './inbodyPhoto';
import { ALL_REMINDER_IDS, defaultDays, planReminders, reminderText } from './reminders';
import { EXERCISES, exerciseById } from './exercises';
import { GUIDES, alternativesFor, guideOf } from './guides';
import { PLAN_COUNT, dayPlan, macroSplit, paceCheck, proteinPerMeal, supplements } from './nutrition';
import { PRINCIPLES } from './principles';
import { addDays, weekStart } from './format';
import { progressInsight } from './progress';
import { CARDIO_BY_GOAL, PROGRAMS, WHO_CARDIO_MAX, WHO_CARDIO_MIN, cardioMinutes, programById, recommendPrograms, toRoutine } from './programs';
import { bestLifts, e1rm, weeklyStats } from './training';
import { SOURCES } from './sources';
import { nextWeight, progressionHint } from './progression';
import { finishDraft, startDraft } from './session';
import { consecutiveTrainingWeeks, effortText, restFor, shouldDeload } from './effort';
import type { InBodyRecord, Profile, WorkoutLog } from './types';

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

const log = (date: string, exerciseId: string, sets: [number, number][]): WorkoutLog => ({
  id: date,
  date,
  dayName: 'A',
  exercises: [{ exerciseId, sets: sets.map(([weight, reps]) => ({ weight, reps })) }],
});

describe('점진적 과부하', () => {
  it('모든 세트가 상한을 채우면 약 5% 올린다 (ACSM 2–10% 범위)', () => {
    const h = progressionHint('squat', [6, 10], [log('2026-01-01', 'squat', [[100, 10], [100, 10], [100, 10]])]);
    expect(h.kind).toBe('increase');
    expect(h.weight).toBe(105);
  });

  it('가벼운 무게도 최소 원판 단위만큼은 올리고, 10%는 넘기지 않는다', () => {
    expect(nextWeight(20, 2.5)).toBe(22.5);
    expect(nextWeight(60, 2.5)).toBe(62.5);
    expect(nextWeight(200, 2.5)).toBe(210);
  });

  it('범위 안이면 같은 무게를 유지한다', () => {
    const h = progressionHint('bench', [6, 10], [log('2026-01-01', 'bench', [[60, 10], [60, 8], [60, 7]])]);
    expect(h.kind).toBe('hold');
    expect(h.weight).toBe(60);
  });

  it('두 번 연속 하한 미달이면 약 10% 낮춘다', () => {
    const logs = [log('2026-01-01', 'bench', [[80, 4], [80, 4], [80, 6]]), log('2026-01-04', 'bench', [[80, 5], [80, 4], [80, 4]])];
    const h = progressionHint('bench', [6, 10], logs);
    expect(h.kind).toBe('reduce');
    expect(h.weight).toBe(72.5);
    expect(progressionHint('bench', [6, 10], logs.slice(0, 1)).kind).toBe('hold');
  });

  it('워밍업 세트는 작업 무게 판단에서 빠진다', () => {
    const h = progressionHint('squat', [6, 10], [log('2026-01-01', 'squat', [[40, 5], [100, 10], [100, 10]])]);
    expect(h.kind).toBe('increase');
  });

  it('맨몸·시간 종목은 무게 대신 난이도를 올린다', () => {
    expect(progressionHint('plank', [30, 60], [log('2026-01-01', 'plank', [[0, 60], [0, 60]])]).message).toContain('10초');
    expect(progressionHint('pushup', [8, 15], [log('2026-01-01', 'pushup', [[0, 15], [0, 15]])]).weight).toBeUndefined();
  });

  it('초안은 작업 세트만 새 무게로 채우고 안내를 붙인다', () => {
    const d = startDraft({ id: 'd', name: 'A', exercises: [{ exerciseId: 'squat', sets: 3, reps: [6, 10] }] }, [log('2026-01-01', 'squat', [[40, 5], [100, 10], [100, 10]])]);
    expect(d.exercises[0]!.sets.map((s) => s.weight)).toEqual(['40', '105', '105']);
    expect(d.exercises[0]!.hint?.kind).toBe('increase');
  });
});

describe('운동 방법', () => {
  it('모든 종목에 준비·동작·실수 안내가 있다', () => {
    for (const x of EXERCISES) {
      const gd = guideOf(x.id);
      expect(gd, x.id).toBeDefined();
      expect(gd!.setup.length * gd!.cues.length * gd!.mistakes.length, x.id).toBeGreaterThan(0);
    }
    expect(Object.keys(GUIDES).every((id) => exerciseById(id))).toBe(true);
  });

  it('대체 종목은 같은 주동근이고, 집이면 홈트 종목만', () => {
    const alts = alternativesFor('bench');
    expect(alts.length).toBeGreaterThan(0);
    expect(alts.every((a) => a.primary === 'chest' && a.id !== 'bench')).toBe(true);
    expect(alternativesFor('squat', true).every((a) => a.home)).toBe(true);
  });
});

describe('식단', () => {
  it('하루 예시는 열량 ±10%, 단백질은 목표 이상(최대 +15%), 지방 15–35%', () => {
    for (const [kcal, protein] of [[2420, 150], [1600, 130], [3000, 140], [1900, 110]] as const) {
      for (let v = 0; v < PLAN_COUNT; v++) {
        const d = dayPlan(kcal, protein, v);
        expect(Math.abs(d.kcal - kcal) / kcal, `${kcal}/${protein}#${v} kcal ${Math.round(d.kcal)}`).toBeLessThanOrEqual(0.1);
        expect(d.protein / protein, `${kcal}/${protein}#${v} protein ${Math.round(d.protein)}`).toBeGreaterThanOrEqual(0.95);
        expect(d.protein / protein, `${kcal}/${protein}#${v} protein ${Math.round(d.protein)}`).toBeLessThanOrEqual(1.15);
        expect(d.fatPct, `${kcal}/${protein}#${v} fat`).toBeGreaterThanOrEqual(15);
        expect(d.fatPct, `${kcal}/${protein}#${v} fat`).toBeLessThanOrEqual(35);
        expect(d.meals.every((m) => m.items.every((i) => i.grams > 0))).toBe(true);
      }
    }
  });

  it('목표별 단백질은 체중당 1.6–2.2g 범위 (Morton 2018, ISSN 2017)', () => {
    for (const goal of ['cut', 'recomp', 'bulk', 'maintain'] as const) {
      const a = analyze(profile({ goalOverride: goal }), rec(75, 33, 15));
      expect(a.proteinG / 75, goal).toBeGreaterThanOrEqual(1.55);
      expect(a.proteinG / 75, goal).toBeLessThanOrEqual(2.2);
    }
  });

  it('끼니당 단백질은 20–40g, 지방은 열량의 25%', () => {
    expect(proteinPerMeal(50)).toEqual([20, 20]);
    expect(proteinPerMeal(80)).toEqual([20, 32]);
    expect(proteinPerMeal(120)).toEqual([30, 40]);
    const m = macroSplit(2000, 150);
    expect(m.fatG * 9 / 2000).toBeCloseTo(0.25, 1);
    expect(m.proteinG * 4 + m.fatG * 9 + m.carbG * 4).toBeCloseTo(2000, -1);
  });
});

describe('식단 속도·보충제·원칙', () => {
  it('앱의 목표 열량은 목표별 권장 체중 변화 속도 안에 든다(일반적인 체격)', () => {
    for (const [goal, w, smm, fat] of [['cut', 92, 30, 30], ['recomp', 76, 33, 14.6], ['bulk', 62, 26, 9], ['maintain', 80, 39, 10]] as const) {
      const a = analyze(profile({ goalOverride: goal }), rec(w, smm, fat));
      const p = paceCheck(goal, w, a.targetKcal, a.tdee);
      expect(p.verdict, `${goal} ${p.message}`).toBe('ok');
    }
  });

  it('너무 빠른 감량과 너무 느린 증량을 알려 준다', () => {
    expect(paceCheck('cut', 70, 1300, 2600).verdict).toBe('fast');
    expect(paceCheck('bulk', 70, 2600, 2600).verdict).toBe('slow');
    expect(paceCheck('cut', 70, 2100, 2600).kgPerWeek).toBeCloseTo(-0.45, 1);
  });

  it('카페인은 체중당 3–6mg, 하루 400mg을 넘지 않게 안내한다', () => {
    expect(supplements(70)[1]!.dose).toContain('210–400mg');
    expect(supplements(50)[1]!.dose).toContain('150–300mg');
  });

  it('운동 원칙의 근거는 모두 등록된 문헌이다', () => {
    for (const p of PRINCIPLES) for (const id of p.refs) expect(SOURCES.some((s) => s.id === id), `${p.title}:${id}`).toBe(true);
    for (const x of supplements(70)) expect(SOURCES.some((s) => s.id === x.source)).toBe(true);
  });
});

describe('세트 강도·휴식·디로드', () => {
  it('대표 종목은 휴식 2–3분, 다관절 2분, 보조 종목 1–2분', () => {
    expect(restFor('squat')).toEqual({ seconds: 180, label: '2–3분' });
    expect(restFor('lat_pulldown').seconds).toBe(120);
    expect(restFor('lateral').seconds).toBe(90);
    expect(restFor('curl').seconds).toBe(90);
    expect(effortText('bench')).toContain('2–3회');
    expect(effortText('lateral')).toContain('1–3회');
    expect(effortText('squat', true)).toContain('3–4회');
  });

  it('쉬지 않고 6주 운동하면 디로드를 권하고, 디로드 주가 있으면 거기서 다시 센다', () => {
    const weeks = (n: number, from: string, deloadAt?: number) =>
      Array.from({ length: n }, (_, i) => ({ ...log(addDays(from, i * 7), 'squat', [[100, 8]]), id: `w${i}`, deload: i === deloadAt }));
    expect(consecutiveTrainingWeeks(weeks(6, '2026-09-28'), '2026-11-02')).toBe(6);
    expect(shouldDeload(weeks(6, '2026-09-28'), '2026-11-02')).toBe(true);
    expect(shouldDeload(weeks(5, '2026-10-05'), '2026-11-02')).toBe(false);
    expect(consecutiveTrainingWeeks(weeks(6, '2026-09-28', 3), '2026-11-02')).toBe(2);
    // 한 주를 쉬면 끊긴다
    expect(consecutiveTrainingWeeks([log('2026-10-05', 'squat', [[100, 8]]), log('2026-10-19', 'squat', [[100, 8]])], '2026-10-20')).toBe(1);
  });

  it('디로드 초안은 세트를 절반으로, 무게는 올리지 않고, 기록에 디로드 표시를 남긴다', () => {
    const logs = [log('2026-01-01', 'squat', [[100, 10], [100, 10], [100, 10], [100, 10]])];
    const d = startDraft({ id: 'd', name: 'A', exercises: [{ exerciseId: 'squat', sets: 4, reps: [6, 10] }] }, logs, '2026-01-04', { deload: true });
    expect(d.exercises[0]!.sets.map((s) => s.weight)).toEqual(['100', '100']);
    expect(d.exercises[0]!.hint?.message).toContain('디로드');
    d.exercises[0]!.sets.forEach((s) => (s.reps = '6'));
    expect(finishDraft(d)?.deload).toBe(true);
  });

  it('디로드 기록은 증량·감량 판단에서 빠진다', () => {
    const logs = [log('2026-01-01', 'bench', [[80, 10], [80, 10]]), { ...log('2026-01-08', 'bench', [[80, 4], [80, 4]]), deload: true }];
    expect(progressionHint('bench', [6, 10], logs).kind).toBe('increase');
  });
});

describe('인바디 결과지 입력·판독', () => {
  // 실제 결과지처럼 서로 맞는 값: 체수분+단백질+무기질+체지방 = 체중
  const sheet = { weight: 76, smm: 33, fatMass: 14.6, bodyWater: 44.9, protein: 12.2, minerals: 4.3, pbf: 19.2, ffm: 61.4, bmr: 1696, visceral: 6, score: 80, leanTrunk: 25.1 };

  it('서로 맞는 값이면 바로 저장해도 된다', () => {
    const d = decideApply(sheet);
    expect(d.ok).toBe(true);
    expect(d.problems).toEqual([]);
    const saved = valuesToRecord(d.values)!;
    expect(saved.weight).toBe(76);
    expect(saved.bmr).toBe(1696);
    expect(saved.details?.leanTrunk).toBe(25.1);
    expect(recordToValues({ id: 'a', date: '2026-01-01', source: 'photo', ...saved })).toMatchObject(sheet);
  });

  it('숫자 하나를 잘못 읽어 합이 안 맞으면 저장하지 않는다', () => {
    const d = decideApply({ ...sheet, bodyWater: 49.4 }); // 44.9 → 49.4 로 잘못 읽음
    expect(d.ok).toBe(false);
    expect(d.problems.join()).toContain('체수분');
  });

  it('핵심 값이 없으면 저장하지 않고, 체지방률로 체지방량을 채운다', () => {
    expect(decideApply({ weight: 76, fatMass: 14.6 }).ok).toBe(false);
    const d = decideApply({ weight: 76, smm: 33, pbf: 19.2 });
    expect(d.ok).toBe(true);
    expect(d.values.fatMass).toBe(14.6);
  });

  it('범위를 벗어난 선택 항목은 버리고 나머지로 저장한다', () => {
    const d = decideApply({ ...sheet, visceral: 61 });
    expect(d.ok).toBe(true);
    expect(d.dropped).toEqual(['visceral']);
    expect(d.values.visceral).toBeUndefined();
  });

  it('판독 결과의 null 은 빼고 결과지 자릿수로 맞춘다', () => {
    const values = Object.fromEntries(FIELDS.map((x) => [x.key, null])) as Record<string, number | null>;
    const v = sheetToValues({ is_inbody_sheet: true, kind: 'printed', date: null, height_cm: null, notes: '', values: { ...values, weight: 76.04, bmr: 1695.6, whr: 0.874 } as never });
    expect(v).toEqual({ weight: 76, bmr: 1696, whr: 0.87 });
  });

  it('예전 백업(세부 항목 없음)과 새 백업(세부 항목 있음)을 모두 읽는다', () => {
    const d = demoData('2026-11-12');
    const withDetails = { ...d, inbody: [{ ...d.inbody[0]!, details: { bodyWater: 44.9 } }] };
    expect(parseBackup(JSON.stringify({ data: withDetails })).data.inbody[0]!.details?.bodyWater).toBe(44.9);
    expect(parseBackup(JSON.stringify({ data: d })).data.inbody[0]!.details).toBeUndefined();
  });
});

describe('운동 알림', () => {
  it('주당 일수만큼 기본 요일을 고르고, 연달아 몰리지 않게 띄운다', () => {
    for (let n = 1; n <= 7; n++) expect(defaultDays(n).length).toBe(n);
    expect(defaultDays(3)).toEqual([1, 3, 5]);
  });

  it('요일마다 고정 id 로 매주 알림을 만들고, Capacitor 요일(1=일)로 바꾼다', () => {
    const plan = planReminders({ enabled: true, days: [5, 1, 1, 0], time: '07:30' }, '상·하체 4일');
    expect(plan.map((p) => p.weekday)).toEqual([1, 2, 6]);
    expect(plan.every((p) => p.hour === 7 && p.minute === 30)).toBe(true);
    expect(new Set(plan.map((p) => p.id)).size).toBe(3);
    expect(plan.every((p) => ALL_REMINDER_IDS.includes(p.id))).toBe(true);
    expect(plan[0]!.body).toContain('상·하체 4일');
  });

  it('꺼져 있거나 시각이 잘못되면 알림을 만들지 않는다', () => {
    expect(planReminders({ enabled: false, days: [1], time: '07:30' })).toEqual([]);
    expect(planReminders({ enabled: true, days: [1], time: '25:00' })).toEqual([]);
    expect(reminderText({ enabled: true, days: [5, 1, 3], time: '19:00' })).toBe('월·수·금 19:00');
  });
});

describe('백업 가져오기', () => {
  const d = demoData('2026-11-12');

  it('내보낸 파일을 그대로 되살린다 (진행 중 초안은 빼고)', () => {
    const p = parseBackup(backupJson({ name: 'x', provider: 'local' }, { ...d, draft: { date: '2026-11-12', dayName: 'A', exercises: [] } }));
    expect(p.data.inbody).toEqual(d.inbody);
    expect(p.data.logs).toEqual(d.logs);
    expect(p.data.profile).toEqual(d.profile);
    expect(p.data.draft).toBeNull();
    expect(p.summary.logs).toBe(d.logs.length);
    expect(p.summary.exportedAt).toBeDefined();
  });

  it('형식이 틀리거나 빈 파일은 거절한다', () => {
    expect(() => parseBackup('not json')).toThrow('JSON');
    expect(() => parseBackup(JSON.stringify({ data: { inbody: [{ id: 'a', date: '2026-1-1', weight: 70 }] } }))).toThrow('백업 형식');
    expect(() => parseBackup(JSON.stringify({ data: {} }))).toThrow('기록이 없습니다');
  });

  it('합치기는 겹치는 기록을 두 번 넣지 않고 지금 프로필을 지킨다', () => {
    const mine = { ...d, profile: { ...d.profile!, heightCm: 180 }, logs: d.logs.slice(0, 10) };
    const m = mergeData(mine, d);
    expect(m.logs.length).toBe(d.logs.length);
    expect(m.profile!.heightCm).toBe(180);
    expect(m.logs.map((l) => l.date)).toEqual(m.logs.map((l) => l.date).toSorted());
  });
});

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

  it('50대 이상 입문자에게는 관절 친화 전신 3일을 먼저 권하고, 젊은 층에는 아니다', () => {
    const old = profile({ birthYear: new Date().getFullYear() - 60 });
    expect(recommendPrograms(old, analyze(old, rec(70, 27, 18)))[0]!.program.id).toBe('senior3');
    const young = profile();
    expect(recommendPrograms(young, analyze(young, rec(70, 30, 14)))[0]!.program.id).not.toBe('senior3');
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

describe('비교 기준치(국민건강영양조사 2022)', () => {
  it('성인은 공개 통계, 10대와 훈련량은 추정치로 표시한다', () => {
    const m = getCohort('male', 33);
    expect(m.label).toBe('30대 남성');
    expect(m.pbf).toEqual([24.8, 6.2]);
    expect(m.bmi).toEqual([25.7, 4.1]);
    expect(m.sources.body.isEstimate).toBe(false);
    expect(m.sources.training.isEstimate).toBe(true);
    const teen = getCohort('female', 16);
    expect(teen.label).toBe('10대 여성');
    expect(teen.sources.body.isEstimate).toBe(true);
    expect(getCohort('female', 75).label).toBe('70대 이상 여성');
    expect(getCohort('female', 75).pbf).toEqual([34.6, 6.1]);
  });
  it('골격근 비율은 체지방률에서 환산하며 여성·고령일수록 낮다', () => {
    const m20 = getCohort('male', 25).smmRatio;
    expect(m20[0]).toBeCloseTo(42.6, 1);
    expect(getCohort('female', 25).smmRatio[0]).toBeLessThan(m20[0]);
    expect(getCohort('male', 72).smmRatio[0]).toBeLessThan(m20[0]);
  });
});

describe('오프라인 미리 캐시 목록', () => {
  it('빌드 결과물은 모두 넣고 sw.js·index.html·OCR 데이터는 뺀다', async () => {
    const { precacheList } = await import('../../scripts/swPrecache');
    const list = precacheList(['index.html', 'sw.js', 'assets/index-a.js', 'assets/index-a.js.map', 'assets/backup-b.js', 'icons/icon-192.png', 'ocr/kor.traineddata', 'manifest.webmanifest']);
    expect(list).toEqual(['/', '/assets/backup-b.js', '/assets/index-a.js', '/icons/icon-192.png', '/manifest.webmanifest']);
  });
});
