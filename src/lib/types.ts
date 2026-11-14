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

export interface UserData {
  profile: Profile | null;
  inbody: InBodyRecord[];
  routine: Routine | null;
  logs: WorkoutLog[];
  draft: WorkoutDraft | null;
}

export const emptyData = (): UserData => ({ profile: null, inbody: [], routine: null, logs: [], draft: null });
