import { describe, expect, it } from 'vitest';
import { backupJson, mergeData, parseBackup } from './backup';
import { demoData } from './demo';
import {
  copyMeals,
  customFromEntry,
  dayTotals,
  effectiveTargets,
  entryFromCustom,
  entryFromFood,
  fillCarbs,
  macroKcal,
  mealsFromPlan,
  newDay,
  previousDay,
  recommendedTargets,
  targetNotes,
  upsertFood,
  weekAverage,
  withAmount,
} from './diet';
import { FOODS, dayPlan, macroSplit } from './nutrition';
import type { DietDay, FoodEntry } from './types';

const food = (id: string) => FOODS.find((f) => f.id === id)!;
const entry = (name: string, kcal: number, carb: number, protein: number, fat: number): FoodEntry => ({ id: name, name, amount: 1, unit: '인분', kcal, carb, protein, fat });
const day = (date: string, items: FoodEntry[]): DietDay => ({ id: date, date, meals: [{ id: 'm', name: '점심', items }] });

describe('식단 목표', () => {
  const analysis = { targetKcal: 2400, proteinG: 150, tdee: 2600 };

  it('추천 목표는 인바디 분석 열량·단백질을 macroSplit 으로 나눈 값', () => {
    const t = recommendedTargets(analysis);
    const m = macroSplit(2400, 150);
    expect(t).toEqual({ kcal: 2400, carbG: m.carbG, proteinG: 150, fatG: m.fatG });
    // 4/4/9 로 다시 더하면 목표 열량과 거의 같다(반올림 오차)
    expect(Math.abs(macroKcal(t) - 2400)).toBeLessThan(10);
  });

  it('직접 정한 목표가 있으면 그것을, 없으면 추천값을 쓴다', () => {
    const mine = { kcal: 2000, carbG: 200, proteinG: 160, fatG: 60 };
    expect(effectiveTargets(mine, analysis)).toBe(mine);
    expect(effectiveTargets(null, analysis)).toEqual(recommendedTargets(analysis));
    expect(effectiveTargets(undefined, null)).toBeNull();
  });

  it('탄단지 열량은 4·4·9kcal, 탄수화물로 열량 맞추기', () => {
    expect(macroKcal({ carbG: 100, proteinG: 100, fatG: 100 })).toBe(1700);
    const t = fillCarbs({ kcal: 2000, carbG: 0, proteinG: 150, fatG: 60 });
    expect(t.carbG).toBe(215);
    expect(fillCarbs({ kcal: 500, carbG: 10, proteinG: 150, fatG: 60 }).carbG).toBe(0);
  });

  it('청소년은 유지 열량 아래면 경고, 극단 값은 안내만', () => {
    const ok = { kcal: 2600, carbG: 330, proteinG: 120, fatG: 80 };
    expect(targetNotes(ok, { weightKg: 60, youth: true, tdee: 2600 })).toEqual([]);
    const low = targetNotes({ ...ok, kcal: 2200 }, { weightKg: 60, youth: true, tdee: 2600 });
    expect(low.some((n) => n.level === 'warn' && n.text.includes('성장기'))).toBe(true);
    // 단백질 1kg당 3.5g 초과, 지방 20% 미만
    const extreme = targetNotes({ kcal: 2600, carbG: 330, proteinG: 280, fatG: 40 }, { weightKg: 70, youth: false, tdee: 2600 });
    expect(extreme.every((n) => n.level === 'info')).toBe(true);
    expect(extreme.some((n) => n.text.includes('1kg당 4g'))).toBe(true);
    expect(extreme.some((n) => n.text.includes('지방이 열량의 14%'))).toBe(true);
    expect(extreme.some((n) => n.text.includes('탄단지로 계산한 열량'))).toBe(true);
  });
});

describe('식단 기록', () => {
  it('하루 합계와 7일 평균(기록한 날만)', () => {
    const days = [day('2026-11-10', [entry('a', 500, 60, 30, 10), entry('b', 300, 20, 20, 15)]), day('2026-11-12', [entry('c', 1000, 100, 50, 40)]), day('2026-11-01', [entry('old', 9999, 0, 0, 0)])];
    expect(dayTotals(days[0])).toEqual({ kcal: 800, carb: 80, protein: 50, fat: 25 });
    expect(dayTotals(null).kcal).toBe(0);
    const w = weekAverage(days, '2026-11-14');
    expect(w.days).toBe(2);
    expect(w.avg.kcal).toBe(900);
    expect(weekAverage(days, '2026-11-30').days).toBe(0);
  });

  it('기본 음식은 양에 따라 자동 계산, 개수로 세는 음식은 개 단위', () => {
    const c = entryFromFood(food('chicken'), 150);
    expect(c.unit).toBe('g');
    expect(c.kcal).toBe(248);
    expect(c.protein).toBe(46.5);
    const egg = entryFromFood(food('egg'), 2);
    expect(egg.unit).toBe('개');
    expect(egg.kcal).toBe(145);
    expect(withAmount(c, 300).kcal).toBe(495);
    // 직접 입력(기준값 없음)은 양만 바뀐다
    expect(withAmount(entry('x', 100, 1, 1, 1), 3).kcal).toBe(100);
  });

  it('내 음식으로 저장하고 다시 쓰기, 같은 이름은 덮어쓴다', () => {
    const mine = customFromEntry({ ...entry('김치찌개', 450, 20, 25, 28), amount: 1, unit: '그릇' });
    const e = entryFromCustom(mine, 2);
    expect(e.kcal).toBe(900);
    expect(e.unit).toBe('그릇');
    const list = upsertFood([mine], { ...mine, id: 'new', kcal: 400 });
    expect(list).toHaveLength(1);
    expect(list[0]!.id).toBe(mine.id);
    expect(list[0]!.kcal).toBe(400);
  });

  it('식단 예시를 기록으로 가져오면 합계가 예시와 거의 같다', () => {
    const plan = dayPlan(2400, 150, 1);
    const meals = mealsFromPlan(plan);
    expect(meals.map((m) => m.name)).toEqual(plan.meals.map((m) => m.name));
    expect(Math.abs(dayTotals({ id: 'x', date: '2026-11-14', meals }).kcal - plan.kcal)).toBeLessThan(15);
    expect(meals.every((m) => m.items.every((x) => x.base))).toBe(true);
  });

  it('지난 기록 복사는 새 id 로, 빈 날은 건너뛴다', () => {
    const days = [day('2026-11-10', [entry('a', 500, 0, 0, 0)]), day('2026-11-12', []), day('2026-11-14', [entry('b', 1, 0, 0, 0)])];
    expect(previousDay(days, '2026-11-14')!.date).toBe('2026-11-10');
    expect(previousDay(days, '2026-11-10')).toBeNull();
    const copy = copyMeals(days[0]!.meals);
    expect(copy[0]!.id).not.toBe('m');
    expect(copy[0]!.items[0]!.id).not.toBe('a');
    expect(newDay('2026-11-14').meals.map((m) => m.name)).toEqual(['아침', '점심', '저녁', '간식']);
  });
});

describe('식단 백업', () => {
  const d = demoData('2026-11-12');
  const withDiet = {
    ...d,
    dietTargets: { kcal: 2100, carbG: 220, proteinG: 160, fatG: 65 },
    diet: [day('2026-11-11', [entry('a', 500, 60, 30, 10)])],
    myFoods: [{ id: 'f1', name: '김밥', amount: 1, unit: '줄', kcal: 480, carb: 80, protein: 12, fat: 12 }],
    dietTemplates: [{ id: 't1', name: '평일', meals: day('x', [entry('b', 300, 1, 1, 1)]).meals }],
  };

  it('내보내기·가져오기 왕복으로 식단이 그대로 돌아온다', () => {
    const p = parseBackup(backupJson({ name: 'x', provider: 'local' }, withDiet));
    expect(p.data.dietTargets).toEqual(withDiet.dietTargets);
    expect(p.data.diet).toEqual(withDiet.diet);
    expect(p.data.myFoods).toEqual(withDiet.myFoods);
    expect(p.data.dietTemplates).toEqual(withDiet.dietTemplates);
    expect(p.summary.diet).toBe(1);
  });

  it('예전 백업(식단 없음)은 빈 식단으로 열린다, 식단만 있는 백업도 받는다', () => {
    const p = parseBackup(JSON.stringify({ data: d }));
    expect(p.data.diet).toEqual([]);
    expect(p.data.dietTargets).toBeNull();
    expect(parseBackup(JSON.stringify({ data: { diet: withDiet.diet } })).summary.diet).toBe(1);
  });

  it('합치기: 같은 날 식단은 지금 것을 지키고 없는 날만 더한다', () => {
    const mine = { ...d, diet: [day('2026-11-11', [entry('mine', 1, 0, 0, 0)])], dietTargets: null };
    const incoming = { ...withDiet, diet: [...withDiet.diet, day('2026-11-09', [entry('z', 2, 0, 0, 0)])] };
    const m = mergeData(mine, incoming);
    expect(m.diet!.map((x) => x.date)).toEqual(['2026-11-09', '2026-11-11']);
    expect(m.diet![1]!.meals[0]!.items[0]!.name).toBe('mine');
    expect(m.dietTargets).toEqual(withDiet.dietTargets);
    expect(m.myFoods).toHaveLength(1);
    // 예전 데이터(필드 없음)끼리 합쳐도 깨지지 않는다
    expect(mergeData(d, d).diet).toEqual([]);
  });
});
