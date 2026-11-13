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
      return `체중이 천천히(주당 체중의 0.25–0.5%, 약 ${r(weightKg * 0.0025)}–${r(weightKg * 0.005)}kg) 늘도록 유지 열량보다 약 10%만 더 먹습니다. 운동 경력이 길수록 더 천천히 늘리고, 인바디에서 체지방만 빠르게 늘면 열량을 줄이세요.`;
    case 'recomp':
      return '체중은 거의 그대로 두고 근육은 늘리고 지방은 줄이는 것이 목표입니다. 하루 약 500kcal 넘게 덜 먹으면 근육이 늘기 어려워 부족 폭을 작게 잡았습니다. 체중보다 인바디의 골격근량·체지방량 변화를 보세요.';
    default:
      return '체중이 2주 평균으로 ±1kg 안에 머물면 맞게 먹고 있는 것입니다.';
  }
}

/** 체지방 1kg ≈ 7,700kcal. 체중 변화 속도를 어림잡는 데 쓰는 흔한 근사값(실제로는 수분·글리코겐 변화로 초반에 더 빨리 변한다) */
const KCAL_PER_KG = 7700;

/** 목표별 권장 주간 체중 변화(체중 대비 %). 감량 helms2014, 증량 iraki2019, 리컴포지션은 거의 유지(murphy2022) */
export const PACE_RANGE: Record<Goal, [number, number]> = {
  cut: [-1, -0.5],
  bulk: [0.25, 0.5],
  recomp: [-0.5, 0],
  maintain: [-0.25, 0.25],
  strength: [-0.25, 0.25],
};

export interface PaceCheck {
  /** 예상 주간 변화 kg (음수면 감소) */
  kgPerWeek: number;
  /** 체중 대비 % */
  pctPerWeek: number;
  range: [number, number];
  verdict: 'ok' | 'slow' | 'fast';
  message: string;
}

/** 목표 열량대로 먹으면 체중이 주에 얼마나 변할지 어림하고, 목표별 권장 속도와 비교한다 */
export function paceCheck(goal: Goal, weightKg: number, targetKcal: number, tdee: number): PaceCheck {
  const kgPerWeek = ((targetKcal - tdee) * 7) / KCAL_PER_KG;
  const pctPerWeek = (kgPerWeek / weightKg) * 100;
  const range = PACE_RANGE[goal];
  const [lo, hi] = range;
  const r1 = (v: number) => Math.round(v * 100) / 100;
  // 감량은 더 많이 빠질수록(더 음수) 빠른 것, 증량은 더 많이 늘수록 빠른 것
  const fast = goal === 'cut' || goal === 'recomp' ? pctPerWeek < lo - 0.05 : pctPerWeek > hi + 0.05;
  const slow = goal === 'cut' ? pctPerWeek > hi + 0.05 : goal === 'bulk' ? pctPerWeek < lo - 0.05 : false;
  const verdict = fast ? 'fast' : slow ? 'slow' : 'ok';
  const sign = (v: number) => (v > 0 ? '+' : '');
  const base = `이 열량이면 주당 약 ${sign(kgPerWeek)}${r1(kgPerWeek)}kg(체중의 ${sign(pctPerWeek)}${r1(pctPerWeek)}%) 변하는 속도입니다.`;
  const range$ = `권장 ${lo}~${hi}%`;
  const message =
    verdict === 'fast'
      ? `${base} ${range$}보다 빨라 근육 손실·체지방 증가 위험이 있습니다.`
      : verdict === 'slow'
        ? `${base} ${range$}보다 느립니다. 2주 지켜보고 체중이 그대로면 열량을 조정하세요.`
        : `${base} ${range$} 안입니다.`;
  return { kgPerWeek, pctPerWeek, range, verdict, message };
}

export interface Supplement {
  name: string;
  dose: string;
  note: string;
  source: 'issn_creatine' | 'issn_caffeine' | 'issn2017' | 'aap2016';
}

/** 근거가 충분한 보충제만. 나머지(BCAA 등)는 단백질을 충분히 먹으면 의미가 작아 넣지 않았다. 청소년에게는 권하지 않는다 */
export function supplements(weightKg: number, youth = false): Supplement[] {
  if (youth) {
    return [
      {
        name: '보충제(크레아틴·카페인·단백질 파우더)',
        dose: '권하지 않음',
        note: '성장기에는 보충제 대신 끼니로 열량과 단백질을 채웁니다. 카페인은 식약처의 어린이·청소년 권고량(체중 1kg당 하루 2.5mg 이하)을 넘기지 말고, 에너지 음료는 피하세요.',
        source: 'aap2016',
      },
    ];
  }
  const lo = Math.round((weightKg * 3) / 10) * 10;
  const hi = Math.min(400, Math.round((weightKg * 6) / 10) * 10);
  return [
    {
      name: '크레아틴 일수화물',
      dose: '하루 3–5g, 매일(시간 상관없음)',
      note: '근력·근육 증가를 돕는 근거가 가장 많은 보충제입니다. 건강한 성인에게 안전하다고 보고됐고, 신장 질환이 있으면 먼저 의사와 상의하세요.',
      source: 'issn_creatine',
    },
    {
      name: '카페인',
      dose: `운동 약 60분 전 ${lo}–${hi}mg (체중 1kg당 3–6mg)`,
      note: '근력·지구력 수행을 높입니다. 아메리카노 한 잔은 대략 100mg 안팎입니다. 식약처 성인 권고량인 하루 400mg을 넘기지 말고, 잠을 방해하지 않게 저녁 운동 전에는 줄이세요.',
      source: 'issn_caffeine',
    },
    {
      name: '단백질 파우더',
      dose: '음식으로 하루 단백질을 못 채울 때 1회 20–40g',
      note: '음식과 효과가 같은 편의 식품입니다. 하루 총량을 채우고 있다면 필요 없습니다.',
      source: 'issn2017',
    },
  ];
}

/** 회복·생활 습관(식생활지침 kdg2021, 수면 aasm2015) */
export const LIFESTYLE_TIPS: { title: string; body: string }[] = [
  { title: '하루 7시간 이상 자기', body: '성인은 규칙적으로 7시간 이상 자는 것이 권장됩니다. 잠이 부족하면 회복과 식욕 조절이 모두 나빠집니다.' },
  { title: '물 충분히', body: '갈증이 나기 전에 자주 마시고, 운동한 날은 땀으로 빠진 만큼 더 마십니다.' },
  { title: '덜 짜게·덜 달게·덜 기름지게', body: '국물·가공식품의 나트륨과 음료의 당을 줄이는 것이 가장 쉬운 시작입니다.' },
  { title: '아침 거르지 않기', body: '아침을 먹으면 하루 단백질을 끼니마다 고르게 나누기 쉽습니다.' },
  { title: '술은 절제', body: '술은 열량이 높고 회복을 방해합니다. 감량 중에는 특히 줄이세요.' },
];

/** 만 19세 미만 식단 안내(aap2016): 체중·다이어트보다 규칙적인 식사와 활동 */
export const YOUTH_DIET_NOTE =
  '성장기(만 19세 미만)에는 열량을 줄이는 다이어트를 권하지 않습니다. 다이어트는 비만과 섭식장애 위험을 함께 키울 수 있어서, 목표 열량을 유지 열량으로 두고 규칙적인 세 끼·가족과의 식사·활동량으로 체성분을 바꿉니다. 체중 숫자보다 꾸준한 운동 기록을 보세요.';

export const DIET_TIPS: { title: string; body: string }[] = [
  { title: '단백질은 끼니마다 나눠서', body: '하루 양을 3–4끼에 나눠 끼니마다 20–40g씩 먹으면 근육 합성에 유리합니다. 운동 전후 몇 시간 안에 한 끼를 두세요.' },
  { title: '채소와 통곡물로 포만감', body: '감량 중에는 채소·나물과 현미·고구마처럼 섬유질이 많은 탄수화물이 배고픔을 줄여 줍니다.' },
  { title: '지방은 너무 줄이지 않기', body: '지방은 열량의 15–30%를 유지합니다. 너무 낮추면 호르몬과 컨디션에 좋지 않습니다.' },
  { title: '보충제는 편의용', body: '단백질 파우더는 음식으로 채우기 어려울 때 쓰는 편의 식품입니다. 하루 총 단백질을 음식으로 채우고 있다면 꼭 먹을 필요는 없습니다.' },
  { title: '2주 단위로 조정', body: '체중은 하루하루 출렁이니 2주 평균과 인바디 변화를 보고 열량을 100–200kcal씩 조정하세요.' },
];
