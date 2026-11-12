// 식단 가이드: 목표 열량·단백질(body.ts)을 끼니로 나누고, 흔한 한국 식재료로 하루 예시를 만든다.
//
// 기준(sources.ts):
// - 단백질 하루 1.6–2.2g/kg(morton2018, issn2017). 감량 중에는 더 높게(helms2014). body.ts 의 목표별 값이 이 범위다.
// - 끼니당 단백질 20–40g, 3–4시간 간격으로 고르게(issn2017).
// - 지방은 열량의 15–30%(kdri, helms2014), 나머지는 탄수화물.
// - 감량 속도는 주당 체중의 0.5–1%(helms2014).
// 식품 영양값은 국가표준식품성분표(rda_food) 등의 값을 반올림한 근사치다.
import type { Goal } from './types';

export interface Food {
  id: string;
  name: string;
  /** 100g(또는 100ml)당 */
  kcal: number;
  protein: number;
  fat: number;
  carb: number;
  /** 화면에 보이는 단위: 달걀처럼 개수로 셀 때 1개 무게 g */
  unitG?: number;
  unitName?: string;
}

const f = (id: string, name: string, kcal: number, protein: number, fat: number, carb: number, unit?: [number, string]): Food => ({
  id,
  name,
  kcal,
  protein,
  fat,
  carb,
  ...(unit ? { unitG: unit[0], unitName: unit[1] } : {}),
});

export const FOODS: Food[] = [
  // 단백질
  f('chicken', '닭가슴살(익힌 것)', 165, 31, 3.6, 0),
  f('egg', '달걀', 145, 12.5, 9.6, 0.8, [50, '개']),
  f('tofu', '두부', 90, 9.5, 5, 2),
  f('beef', '소고기 우둔(익힌 것)', 170, 28, 6, 0),
  f('salmon', '연어(구운 것)', 205, 22, 12, 0),
  f('pork', '돼지 안심(익힌 것)', 145, 26, 4, 0),
  f('greek', '그릭요거트(무가당)', 100, 9, 5, 4),
  f('milk', '우유', 65, 3.2, 3.5, 4.8),
  f('whey', '유청 단백질 파우더', 400, 80, 5, 10, [30, '스쿱']),
  // 탄수화물
  f('rice', '현미밥', 150, 3, 0.5, 33),
  f('sweet_potato', '고구마(찐 것)', 120, 1.5, 0.2, 28),
  f('oats', '오트밀(마른 것)', 380, 13, 7, 67),
  f('bread', '통밀빵', 250, 10, 3.5, 43, [35, '장']),
  f('banana', '바나나', 90, 1, 0.3, 23),
  // 채소·지방
  f('veg', '채소·나물', 27, 2, 0.3, 5),
  f('nuts', '견과류', 600, 20, 52, 20),
  f('olive', '올리브유·들기름', 900, 0, 100, 0),
];

const FOOD = new Map(FOODS.map((x) => [x.id, x]));
export const foodById = (id: string) => FOOD.get(id)!;

export interface Portion {
  foodId: string;
  grams: number;
}

export interface Meal {
  name: string;
  items: Portion[];
  kcal: number;
  protein: number;
  fat: number;
  carb: number;
}

export interface DayPlan {
  meals: Meal[];
  kcal: number;
  protein: number;
  fat: number;
  carb: number;
  /** 열량 중 지방 비율 % */
  fatPct: number;
}

/** 끼니 구성: 단백질 주재료 하나, 탄수화물 하나, 고정 곁들임 */
interface MealTemplate {
  name: string;
  protein: string;
  carb: string;
  fixed: Portion[];
  /** 하루 열량·단백질 중 이 끼니의 몫 */
  share: number;
}

// 3일치를 돌려 쓴다. 곁들임 양은 고정, 단백질·탄수화물 양을 목표에 맞춰 푼다.
const TEMPLATES: MealTemplate[][] = [
  [
    { name: '아침', protein: 'greek', carb: 'oats', fixed: [{ foodId: 'egg', grams: 100 }, { foodId: 'banana', grams: 100 }], share: 0.25 },
    { name: '점심', protein: 'chicken', carb: 'rice', fixed: [{ foodId: 'veg', grams: 150 }, { foodId: 'olive', grams: 5 }], share: 0.3 },
    { name: '간식', protein: 'greek', carb: 'banana', fixed: [{ foodId: 'nuts', grams: 15 }], share: 0.15 },
    { name: '저녁', protein: 'salmon', carb: 'rice', fixed: [{ foodId: 'veg', grams: 200 }], share: 0.3 },
  ],
  [
    { name: '아침', protein: 'tofu', carb: 'rice', fixed: [{ foodId: 'egg', grams: 50 }, { foodId: 'veg', grams: 100 }], share: 0.25 },
    { name: '점심', protein: 'beef', carb: 'rice', fixed: [{ foodId: 'veg', grams: 150 }, { foodId: 'olive', grams: 5 }], share: 0.3 },
    { name: '간식', protein: 'whey', carb: 'oats', fixed: [], share: 0.15 },
    { name: '저녁', protein: 'salmon', carb: 'sweet_potato', fixed: [{ foodId: 'veg', grams: 200 }], share: 0.3 },
  ],
  [
    { name: '아침', protein: 'chicken', carb: 'bread', fixed: [{ foodId: 'egg', grams: 50 }, { foodId: 'milk', grams: 200 }, { foodId: 'veg', grams: 50 }], share: 0.25 },
    { name: '점심', protein: 'pork', carb: 'rice', fixed: [{ foodId: 'veg', grams: 150 }, { foodId: 'olive', grams: 5 }], share: 0.3 },
    { name: '간식', protein: 'greek', carb: 'oats', fixed: [{ foodId: 'nuts', grams: 15 }], share: 0.15 },
    { name: '저녁', protein: 'chicken', carb: 'sweet_potato', fixed: [{ foodId: 'veg', grams: 200 }, { foodId: 'olive', grams: 5 }], share: 0.3 },
  ],
];

export const PLAN_COUNT = TEMPLATES.length;

function totals(items: Portion[]) {
  let kcal = 0,
    protein = 0,
    fat = 0,
    carb = 0;
  for (const it of items) {
    const x = foodById(it.foodId);
    const k = it.grams / 100;
    kcal += x.kcal * k;
    protein += x.protein * k;
    fat += x.fat * k;
    carb += x.carb * k;
  }
  return { kcal, protein, fat, carb };
}

/** 개수로 세는 식품은 1개 단위, 나머지는 10g 단위 */
function roundGrams(foodId: string, g: number): number {
  const unit = foodById(foodId).unitG;
  if (unit) return Math.max(unit, Math.round(g / unit) * unit);
  // 기름·견과처럼 열량이 높은 식품은 5g 단위
  const step = foodById(foodId).kcal >= 500 ? 5 : 10;
  return Math.max(step, Math.round(g / step) * step);
}

/** 곁들임 양은 하루 2,400kcal 기준이다. 열량이 낮거나 높으면 비례해 줄이거나 늘린다(채소는 그대로). */
function scaleFixed(fixed: Portion[], scale: number): Portion[] {
  return fixed.map((p) => (p.foodId === 'veg' ? p : { ...p, grams: roundGrams(p.foodId, p.grams * scale) }));
}

function solveMeal(tpl: MealTemplate, kcalTarget: number, proteinTarget: number, scale: number): Meal {
  const t = { ...tpl, fixed: scaleFixed(tpl.fixed, scale) };
  const base = totals(t.fixed);
  const p = foodById(t.protein);
  const c = foodById(t.carb);
  // 단백질·열량 두 식을 동시에 맞추는 양(100g 단위)을 푼다.
  const needP = proteinTarget - base.protein;
  const needK = kcalTarget - base.kcal;
  const det = p.protein * c.kcal - c.protein * p.kcal;
  let xp = det !== 0 ? (needP * c.kcal - c.protein * needK) / det : needP / p.protein;
  let xc = det !== 0 ? (p.protein * needK - needP * p.kcal) / det : (needK - xp * p.kcal) / c.kcal;
  // 해가 음수면 최소량으로 두고 다른 쪽을 다시 맞춘다.
  if (xc < 0.3) {
    xc = 0.3;
    xp = (needP - xc * c.protein) / p.protein;
  }
  if (xp < 0.3) {
    xp = 0.3;
    xc = Math.max(0.3, (needK - xp * p.kcal) / c.kcal);
  }
  const items: Portion[] = [
    { foodId: t.protein, grams: roundGrams(t.protein, xp * 100) },
    { foodId: t.carb, grams: roundGrams(t.carb, xc * 100) },
    ...t.fixed,
  ];
  // 같은 식품이 겹치면 합친다(예: 달걀 주재료 + 곁들임).
  const merged: Portion[] = [];
  for (const it of items) {
    const ex = merged.find((m) => m.foodId === it.foodId);
    if (ex) ex.grams += it.grams;
    else merged.push({ ...it });
  }
  return { name: t.name, items: merged, ...totals(merged) };
}

export function dayPlan(kcalTarget: number, proteinTarget: number, variant = 0): DayPlan {
  const tpl = TEMPLATES[((variant % PLAN_COUNT) + PLAN_COUNT) % PLAN_COUNT]!;
  const scale = Math.min(1.3, Math.max(0.5, kcalTarget / 2400));
  const meals = tpl.map((t) => solveMeal(t, kcalTarget * t.share, proteinTarget * t.share, scale));
  const sum = meals.reduce((a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, fat: a.fat + m.fat, carb: a.carb + m.carb }), { kcal: 0, protein: 0, fat: 0, carb: 0 });
  return { meals, ...sum, fatPct: sum.kcal > 0 ? ((sum.fat * 9) / sum.kcal) * 100 : 0 };
}

/** 화면 표시: "닭가슴살 150g", "달걀 2개" */
export function portionText(p: Portion): string {
  const x = foodById(p.foodId);
  if (x.unitG && x.unitName) return `${x.name} ${Math.round(p.grams / x.unitG)}${x.unitName}`;
  const unit = p.foodId === 'milk' ? 'ml' : 'g';
  return `${x.name} ${p.grams}${unit}`;
}

/** 끼니당 단백질 권장(ISSN 2017: 끼니당 20–40g, 약 0.25–0.4g/kg) */
export function proteinPerMeal(weightKg: number): [number, number] {
  const lo = Math.max(20, Math.round(weightKg * 0.25));
  const hi = Math.min(40, Math.max(lo, Math.round(weightKg * 0.4)));
  return [lo, hi];
}

/** 열량을 단백질·지방·탄수화물 g 으로 나눈다. 지방은 열량의 25%(권장 15–30%의 중간) */
export function macroSplit(kcal: number, proteinG: number) {
  const fatG = Math.round((kcal * 0.25) / 9);
  const carbG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  return { proteinG, fatG, carbG };
}

/** 목표별 체중 변화 속도 안내 */
export function weightPace(goal: Goal, weightKg: number): string {
  const r = (v: number) => Math.round(v * 10) / 10;
  switch (goal) {
    case 'cut':
      return `주당 체중의 0.5–1%(약 ${r(weightKg * 0.005)}–${r(weightKg * 0.01)}kg)씩 빠지는 속도가 근육을 지키기 좋습니다. 더 빠르면 열량을 조금 늘리세요.`;
    case 'bulk':
      return '체중이 천천히 늘도록 유지 열량보다 약 10%만 더 먹습니다. 인바디에서 체지방만 빠르게 늘면 열량을 줄이세요.';
    case 'recomp':
      return '체중은 거의 그대로 두고 근육은 늘리고 지방은 줄이는 것이 목표입니다. 체중보다 인바디의 골격근량·체지방량 변화를 보세요.';
    default:
      return '체중이 2주 평균으로 ±1kg 안에 머물면 맞게 먹고 있는 것입니다.';
  }
}

export const DIET_TIPS: { title: string; body: string }[] = [
  { title: '단백질은 끼니마다 나눠서', body: '하루 양을 3–4끼에 나눠 끼니마다 20–40g씩 먹으면 근육 합성에 유리합니다. 운동 전후 몇 시간 안에 한 끼를 두세요.' },
  { title: '채소와 통곡물로 포만감', body: '감량 중에는 채소·나물과 현미·고구마처럼 섬유질이 많은 탄수화물이 배고픔을 줄여 줍니다.' },
  { title: '지방은 너무 줄이지 않기', body: '지방은 열량의 15–30%를 유지합니다. 너무 낮추면 호르몬과 컨디션에 좋지 않습니다.' },
  { title: '보충제는 편의용', body: '단백질 파우더는 음식으로 채우기 어려울 때 쓰는 편의 식품입니다. 하루 총 단백질을 음식으로 채우고 있다면 꼭 먹을 필요는 없습니다.' },
  { title: '2주 단위로 조정', body: '체중은 하루하루 출렁이니 2주 평균과 인바디 변화를 보고 열량을 100–200kcal씩 조정하세요.' },
];
