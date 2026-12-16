export type Sex = 'male' | 'female';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Goal = 'cut' | 'recomp' | 'bulk' | 'maintain' | 'strength';
export type Equipment = 'gym' | 'home';
export type BlockWeek = 1 | 2 | 3 | 4;

export type Muscle =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core';

export interface Account {
  id: string;
  name: string;
  email?: string;
  picture?: string;
  provider: 'local' | 'google';
}

export interface Profile {
  sex: Sex;
  birthYear: number;
  heightCm: number;
  level: Level;
  daysPerWeek: number;
  equipment: Equipment;
  /** 사용자가 직접 고른 목표. 없으면 인바디 분석이 정한 목표를 쓴다. */
  goalOverride?: Goal;
}

export interface InBodyRecord {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  weight: number;
  /** 골격근량 kg */
  smm: number;
  /** 체지방량 kg */
  fatMass: number;
  bmr?: number;
  visceral?: number;
  score?: number;
  /** 결과지의 나머지 항목(선택). inbodyFields.ts 참고 */
  details?: InBodyDetails;
  source: 'manual' | 'photo' | 'demo';
}

export interface InBodyDetails {
  bodyWater?: number;
  protein?: number;
  minerals?: number;
  pbf?: number;
  ffm?: number;
  leanRightArm?: number;
  leanLeftArm?: number;
  leanTrunk?: number;
  leanRightLeg?: number;
  leanLeftLeg?: number;
  fatRightArm?: number;
  fatLeftArm?: number;
  fatTrunk?: number;
  fatRightLeg?: number;
  fatLeftLeg?: number;
  whr?: number;
}

export interface RoutineExercise {
  exerciseId: string;
  sets: number;
  reps: [number, number];
}

export interface RoutineDay {
  id: string;
  name: string;
  exercises: RoutineExercise[];
}

export interface Routine {
  programId: string;
  name: string;
  days: RoutineDay[];
  /** 주당 유산소 처방 */
  cardio: { sessions: number; minutes: number };
  /**
   * 주당 운동 횟수. 운동일 수와 다를 때만 둔다: A/B 두 날을 주 3회 돌려 쓰는 프로그램이면 days 2개, perWeek 3.
   * 주간 세트를 셀 때 각 날에 perWeek ÷ days 만큼 가중치를 준다.
   */
  perWeek?: number;
  startedAt: string;
  /** 블록 주기화(4주: 축적·강화·고강도·디로드)를 켠 날. 없으면 꺼짐 (periodization.ts) */
  block?: { startedAt: string };
}

export interface LoggedSet {
  weight: number;
  reps: number;
}

export interface LoggedExercise {
  exerciseId: string;
  sets: LoggedSet[];
}

export interface WorkoutLog {
  id: string;
  date: string;
  dayName: string;
  exercises: LoggedExercise[];
  /** 디로드(가볍게 쉬어 가는 주)로 한 운동. 디로드 간격 계산에 쓴다 */
  deload?: boolean;
  /** 블록 주기화 주차(1–4). 2–4주차는 증량 판단에서 뺀다 */
  blockWeek?: BlockWeek;
}

/** 진행 중인 운동. 새로고침해도 남도록 저장한다. 입력 중인 값은 문자열로 둔다. */
export interface WorkoutDraft {
  date: string;
  dayName: string;
  /** 시작한 루틴 날의 id. 오늘 바꾼 구성을 루틴에 저장할 때 쓴다(예전 초안에는 없다) */
  dayId?: string;
  deload?: boolean;
  blockWeek?: BlockWeek;
  exercises: {
    exerciseId: string;
    target: string;
    /** 점진적 과부하 안내 (progression.ts). 예전 초안에는 없다. */
    hint?: { kind: 'first' | 'increase' | 'hold' | 'reduce'; message: string };
    /** 루틴의 반복 범위(블록·디로드 조정 전). 루틴에 저장할 때 쓴다 */
    reps?: [number, number];
    sets: { weight: string; reps: string }[];
  }[];
}

/** 하루 영양 목표. 열량 kcal, 나머지 g */
export interface MacroTargets {
  kcal: number;
  carbG: number;
  proteinG: number;
  fatG: number;
}

/** 영양값(열량 kcal, 탄수화물·단백질·지방 g) */
export interface Nutrients {
  kcal: number;
  carb: number;
  protein: number;
  fat: number;
}

/** 식단 기록의 음식 한 줄. 값은 먹은 양(amount) 기준이다. */
export interface FoodEntry extends Nutrients {
  id: string;
  name: string;
  amount: number;
  /** g, ml, 개, 인분 등 */
  unit: string;
  /**
   * 양을 바꾸면 영양값을 비례해 다시 계산하는 기준(base.amount 단위당 값).
   * 기본 음식·내 음식에서 고르면 생기고, 양이 0이면 없다.
   */
  base?: Nutrients & { amount: number };
}

export interface DietMeal {
  id: string;
  name: string;
  items: FoodEntry[];
}

/** 하루 식단 기록 */
export interface DietDay {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  meals: DietMeal[];
}

/** 직접 만든 음식. 값은 amount·unit 기준 */
export interface CustomFood extends Nutrients {
  id: string;
  name: string;
  amount: number;
  unit: string;
}

/** 저장해 두고 다른 날 불러오는 식단 */
export interface DietTemplate {
  id: string;
  name: string;
  meals: DietMeal[];
}

export interface UserData {
  profile: Profile | null;
  inbody: InBodyRecord[];
  routine: Routine | null;
  logs: WorkoutLog[];
  draft: WorkoutDraft | null;
  // 아래는 식단 기록(P7-M12). 예전 데이터에는 없으므로 선택 항목이다.
  /** 직접 정한 하루 목표. 없으면 최신 인바디 분석의 추천값을 쓴다 */
  dietTargets?: MacroTargets | null;
  diet?: DietDay[];
  myFoods?: CustomFood[];
  dietTemplates?: DietTemplate[];
  /** 가이드 › 유산소·HIIT에서 타이머로 한 세션 기록(P7-M15) */
  cardio?: CardioLog[];
  /** 진행 중인 4주 사이클 프로그램(cycle.ts). 없으면 시작 전 */
  cycle?: { planId: 'weight' | 'steroid'; startedAt: string; queue?: { id: string; week: number; dayId: string }[] } | null;
  /** 오늘 하루 다이어리(날짜당 하나, diary.ts) */
  diary?: DiaryEntry[];
  /** 맞춤 루틴 화면에 넣은 조건(custom.ts). 없으면 아직 안 만든 것 */
  custom?: CustomPlan | null;
}

/** 맞춤 루틴 조건. 계산은 custom.ts 가 한다(종목 id 는 custom.ts 의 SportId) */
export interface CustomPlan {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  targetKg: number;
  /** 기간(주) */
  weeks: number;
  /** 하루에 운동에 쓸 수 있는 시간 */
  hoursPerDay: number;
  priority: 'fat' | 'balance' | 'muscle';
  level: Level;
  sports: string[];
  where: 'kr' | 'abroad' | 'any';
  /** 한 달 방값 예산(만원) */
  rentBudget: number;
}

/** 하루 다이어리: 컨디션·운동 소감·먹은 끼니. 운동을 안 한 날도 쓸 수 있다 */
export interface DiaryEntry {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** 컨디션 1(나쁨)–5(아주 좋음) */
  mood?: number;
  /** 운동이 힘든 정도 1(쉬움)–5(한계) */
  effort?: number;
  /** 잠잔 시간 */
  sleepH?: number;
  /** 아픈 곳(쉼표로 나눈 부위 이름) */
  pain?: string[];
  text?: string;
  /** 타이머로 한 운동 요약 */
  workout?: { name: string; seconds: number; sets: number; volume: number };
  /** 챙긴 끼니(식단표의 원래 시각 문자열) */
  meals?: string[];
}

export interface CardioLog {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** cardio.ts CARDIO_SESSIONS 의 id */
  sessionId: string;
  /** 실제 걸린 시간(일시 정지 제외) 초 */
  seconds: number;
  /** 체중 기준 예상 소모 kcal */
  kcal: number;
  /** 모든 구간을 끝까지 했는지 */
  completed: boolean;
  /** 직접 기록한 유산소(sessionId 'manual')의 종류. cardio.ts CARDIO_METS 의 키 */
  met?: string;
}

export const emptyData = (): UserData => ({ profile: null, inbody: [], routine: null, logs: [], draft: null, dietTargets: null, diet: [], myFoods: [], dietTemplates: [], cardio: [], cycle: null, diary: [], custom: null });
