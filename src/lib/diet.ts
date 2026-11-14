// 식단 기록: 하루 목표(인바디 추천값에서 시작해 직접 조정), 날짜별 끼니·음식 기록, 합계와 주간 평균.
//
// 기준:
// - 열량 환산은 탄수화물·단백질 4kcal/g, 지방 9kcal/g(Atwater 계수).
// - 추천 목표는 body.ts 의 목표 열량·단백질을 nutrition.ts 의 macroSplit(지방 25%)으로 나눈 값이다.
// - 안내 기준: 단백질은 체중 1kg당 3.5g을 넘으면 연구 범위(1.6–2.2g/kg, morton2018·issn2017) 밖이라 알리고,
//   지방이 열량의 20% 아래면 권장(15–30%, kdri·helms2014)의 낮은 끝이라 알린다.
//   만 19세 미만은 유지 열량 아래로 내리면 경고한다(aap2016).
import type { BodyAnalysis } from './body';
import { addDays, uid } from './format';
import { FOODS, macroSplit, type DayPlan, type Food } from './nutrition';
import type { CustomFood, DietDay, DietMeal, DietTemplate, FoodEntry, MacroTargets, Nutrients } from './types';

export const KCAL_PER_G = { carb: 4, protein: 4, fat: 9 } as const;

export const DEFAULT_MEALS = ['아침', '점심', '저녁', '간식'];

const ZERO: Nutrients = { kcal: 0, carb: 0, protein: 0, fat: 0 };

/** 탄단지 그램에서 계산한 열량 */
export const macroKcal = (m: { carbG: number; proteinG: number; fatG: number }) => m.carbG * KCAL_PER_G.carb + m.proteinG * KCAL_PER_G.protein + m.fatG * KCAL_PER_G.fat;

/** 인바디 분석의 추천 목표 */
export function recommendedTargets(analysis: Pick<BodyAnalysis, 'targetKcal' | 'proteinG'>): MacroTargets {
  const m = macroSplit(analysis.targetKcal, analysis.proteinG);
  return { kcal: analysis.targetKcal, carbG: m.carbG, proteinG: m.proteinG, fatG: m.fatG };
}

/** 지금 쓰는 목표: 직접 정한 값이 있으면 그것, 없으면 추천값 */
export function effectiveTargets(custom: MacroTargets | null | undefined, analysis: Pick<BodyAnalysis, 'targetKcal' | 'proteinG'> | null): MacroTargets | null {
  if (custom) return custom;
  return analysis ? recommendedTargets(analysis) : null;
}

export const sameTargets = (a: MacroTargets, b: MacroTargets) => a.kcal === b.kcal && a.carbG === b.carbG && a.proteinG === b.proteinG && a.fatG === b.fatG;

/** 열량을 바꾸지 않고, 단백질·지방은 두고 탄수화물로 열량을 맞춘다 */
export function fillCarbs(t: MacroTargets): MacroTargets {
  return { ...t, carbG: Math.max(0, Math.round((t.kcal - t.proteinG * KCAL_PER_G.protein - t.fatG * KCAL_PER_G.fat) / KCAL_PER_G.carb)) };
}

export interface TargetNote {
  level: 'warn' | 'info';
  text: string;
}

/** 목표를 바꿀 때 보여 줄 안내. 막지는 않는다. */
export function targetNotes(t: MacroTargets, ctx: { weightKg: number; youth: boolean; tdee: number }): TargetNote[] {
  const notes: TargetNote[] = [];
  const maintain = Math.round(ctx.tdee / 10) * 10;
  if (ctx.youth && t.kcal < maintain) {
    notes.push({ level: 'warn', text: `성장기(만 19세 미만)에는 유지 열량(약 ${maintain.toLocaleString('ko-KR')}kcal)보다 적게 먹는 다이어트를 권하지 않습니다. 열량을 유지 열량 이상으로 두세요.` });
  }
  if (!ctx.youth && t.kcal < ctx.tdee * 0.7) {
    notes.push({ level: 'warn', text: `유지 열량(약 ${maintain.toLocaleString('ko-KR')}kcal)보다 30% 넘게 적습니다. 근육 손실과 피로가 커질 수 있어 주당 체중의 1%보다 빨리 빠지지 않는지 확인하세요.` });
  }
  const perKg = ctx.weightKg > 0 ? t.proteinG / ctx.weightKg : 0;
  if (perKg > 3.5) {
    notes.push({ level: 'info', text: `단백질이 체중 1kg당 ${Math.round(perKg * 10) / 10}g입니다. 근육 증가에 도움이 확인된 범위(1.6–2.2g/kg)보다 훨씬 많아 더 먹어도 이득이 거의 없습니다. 신장 질환이 있으면 의사와 상의하세요.` });
  }
  const fatPct = t.kcal > 0 ? ((t.fatG * KCAL_PER_G.fat) / t.kcal) * 100 : 0;
  if (t.kcal > 0 && fatPct < 20) {
    notes.push({ level: 'info', text: `지방이 열량의 ${Math.round(fatPct)}%입니다. 권장(15–30%)의 낮은 쪽이라 오래 이어 가면 호르몬·컨디션에 좋지 않을 수 있습니다.` });
  }
  if (fatPct > 35) {
    notes.push({ level: 'info', text: `지방이 열량의 ${Math.round(fatPct)}%로 권장(15–30%)보다 많습니다.` });
  }
  const sum = macroKcal(t);
  if (t.kcal > 0 && Math.abs(sum - t.kcal) > Math.max(50, t.kcal * 0.05)) {
    notes.push({ level: 'info', text: `탄단지로 계산한 열량(${Math.round(sum).toLocaleString('ko-KR')}kcal)이 목표 열량과 ${Math.round(Math.abs(sum - t.kcal)).toLocaleString('ko-KR')}kcal 다릅니다. '탄수화물로 열량 맞추기'를 누르면 맞춰집니다.` });
  }
  return notes;
}

// ───────── 합계 ─────────

const add = (a: Nutrients, b: Nutrients): Nutrients => ({ kcal: a.kcal + b.kcal, carb: a.carb + b.carb, protein: a.protein + b.protein, fat: a.fat + b.fat });

export const sumNutrients = (list: Nutrients[]): Nutrients => list.reduce(add, ZERO);
export const mealTotals = (meal: DietMeal) => sumNutrients(meal.items);
export const dayTotals = (day: DietDay | null | undefined) => sumNutrients(day ? day.meals.flatMap((m) => m.items) : []);
export const itemCount = (day: DietDay | null | undefined) => (day ? day.meals.reduce((a, m) => a + m.items.length, 0) : 0);

/** 그날까지 7일 중 기록한 날의 평균 */
export function weekAverage(days: DietDay[], endDate: string): { days: number; avg: Nutrients } {
  const start = addDays(endDate, -6);
  const inRange = days.filter((d) => d.date >= start && d.date <= endDate && itemCount(d) > 0);
  if (inRange.length === 0) return { days: 0, avg: ZERO };
  const s = sumNutrients(inRange.map(dayTotals));
  const n = inRange.length;
  return { days: n, avg: { kcal: s.kcal / n, carb: s.carb / n, protein: s.protein / n, fat: s.fat / n } };
}

/** 목표 대비 비율(0–). 목표가 0이면 0 */
export const ratio = (value: number, target: number) => (target > 0 ? value / target : 0);

// ───────── 음식 항목 ─────────

const r1 = (n: number) => Math.round(n * 10) / 10;
const roundN = (n: Nutrients): Nutrients => ({ kcal: Math.round(n.kcal), carb: r1(n.carb), protein: r1(n.protein), fat: r1(n.fat) });

/** 기준값(base)으로 양에 맞춰 영양값을 계산한다 */
export function scaleBase(base: Nutrients & { amount: number }, amount: number): Nutrients {
  if (base.amount <= 0) return ZERO;
  const k = amount / base.amount;
  return roundN({ kcal: base.kcal * k, carb: base.carb * k, protein: base.protein * k, fat: base.fat * k });
}

/** 기본 음식의 표시 단위: 달걀처럼 개수로 세면 개, 우유는 ml, 나머지 g */
export const foodUnit = (f: Food) => (f.unitG && f.unitName ? f.unitName : f.id === 'milk' ? 'ml' : 'g');

/** 기본 음식의 단위당 기준값 */
export function foodBase(f: Food): Nutrients & { amount: number } {
  if (f.unitG && f.unitName) {
    const k = f.unitG / 100;
    return { amount: 1, kcal: f.kcal * k, carb: f.carb * k, protein: f.protein * k, fat: f.fat * k };
  }
  return { amount: 100, kcal: f.kcal, carb: f.carb, protein: f.protein, fat: f.fat };
}

export function entryFromFood(f: Food, amount: number): FoodEntry {
  const base = foodBase(f);
  return { id: uid(), name: f.name, amount, unit: foodUnit(f), ...scaleBase(base, amount), base };
}

export function entryFromCustom(f: CustomFood, amount: number = f.amount): FoodEntry {
  const base = { amount: f.amount, kcal: f.kcal, carb: f.carb, protein: f.protein, fat: f.fat };
  return { id: uid(), name: f.name, amount, unit: f.unit, ...scaleBase(base, amount), base };
}

/** 양을 바꾼다. 기준값이 있으면 영양값도 비례해 바뀐다. */
export function withAmount(e: FoodEntry, amount: number): FoodEntry {
  if (!e.base) return { ...e, amount };
  return { ...e, amount, ...scaleBase(e.base, amount) };
}

/** 항목을 "내 음식"으로 저장할 형태 */
export const customFromEntry = (e: FoodEntry): CustomFood => ({ id: uid(), name: e.name.trim(), amount: e.amount, unit: e.unit, kcal: e.kcal, carb: e.carb, protein: e.protein, fat: e.fat });

/** 이름이 같은 내 음식은 새것으로 바꾼다 */
export function upsertFood(list: CustomFood[], food: CustomFood): CustomFood[] {
  const same = list.find((x) => x.name === food.name);
  return same ? list.map((x) => (x.id === same.id ? { ...food, id: same.id } : x)) : [...list, food];
}

// ───────── 하루 기록 ─────────

export const emptyMeals = (): DietMeal[] => DEFAULT_MEALS.map((name) => ({ id: uid(), name, items: [] }));

export const newDay = (date: string): DietDay => ({ id: uid(), date, meals: emptyMeals() });

/** 끼니를 새 id 로 복사한다(다른 날·템플릿으로 옮길 때) */
export const copyMeals = (meals: DietMeal[]): DietMeal[] => meals.map((m) => ({ id: uid(), name: m.name, items: m.items.map((it) => ({ ...it, id: uid() })) }));

/** 그 날짜보다 앞선, 음식이 하나라도 있는 가장 최근 기록 */
export function previousDay(days: DietDay[], date: string): DietDay | null {
  let best: DietDay | null = null;
  for (const d of days) if (d.date < date && itemCount(d) > 0 && (!best || d.date > best.date)) best = d;
  return best;
}

/** 식단 예시(dayPlan)를 기록할 끼니로 바꾼다. 영양값은 식품별로 다시 계산한다. */
export function mealsFromPlan(plan: DayPlan): DietMeal[] {
  const byId = new Map(FOODS.map((f) => [f.id, f]));
  return plan.meals.map((m) => ({
    id: uid(),
    name: m.name,
    items: m.items.map((p) => {
      const f = byId.get(p.foodId)!;
      const amount = f.unitG && f.unitName ? Math.round(p.grams / f.unitG) : p.grams;
      return entryFromFood(f, amount);
    }),
  }));
}

export const templateFromDay = (name: string, day: DietDay): DietTemplate => ({ id: uid(), name: name.trim(), meals: copyMeals(day.meals) });

/** 표시: "150g", "2개" */
export const amountText = (e: { amount: number; unit: string }) => `${r1(e.amount).toLocaleString('ko-KR')}${e.unit}`;
