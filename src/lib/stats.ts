// 운동 현황(#/stats): 주별·월별 기간의 운동 횟수·소모 칼로리·볼륨·세트, 루틴 대비 진행, 연속 달성 주, 개인 기록.
// 화면은 이 순수 함수만 부른다. 소모 칼로리는 운동 백과의 종목별 계산(wiki.ts calories)을 burn.ts 로 넘겨받아
// 이 파일은 백과 데이터를 불러오지 않는다(홈 화면이 가볍게 쓸 수 있게).
import { exerciseById } from './exercises';
import { addDays, daysBetween, isoDate, MUSCLES, parseDate, weekStart } from './format';
import { e1rm } from './training';
import type { CardioLog, Muscle, Routine, WorkoutLog } from './types';

export type PeriodKind = 'week' | 'month';

export interface Period {
  kind: PeriodKind;
  /** 첫날(포함) YYYY-MM-DD */
  start: string;
  /** 마지막 날(포함) */
  end: string;
}

/** 운동 한 번의 예상 소모 열량과 시간(분). burn.ts 가 만든다 */
export type BurnFn = (log: WorkoutLog) => { kcal: number; minutes: number };

/** 유산소 기록 하나의 WHO 중강도 환산 분. cardio.ts equivMinutes 를 넘겨받는다(없으면 걸린 시간 그대로) */
export type EquivFn = (log: CardioLog) => number;

const zero = (): Record<Muscle, number> => Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;

/** anchor 날짜가 속한 주(월–일) 또는 달(1일–말일) */
export function periodOf(kind: PeriodKind, anchor: string = isoDate()): Period {
  if (kind === 'week') {
    const start = weekStart(anchor);
    return { kind, start, end: addDays(start, 6) };
  }
  const d = parseDate(anchor);
  const start = isoDate(new Date(d.getFullYear(), d.getMonth(), 1));
  const end = isoDate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  return { kind, start, end };
}

/** n 기간 앞(+)·뒤(−)로 */
export function shiftPeriod(p: Period, n: number): Period {
  if (p.kind === 'week') return periodOf('week', addDays(p.start, 7 * n));
  const d = parseDate(p.start);
  return periodOf('month', isoDate(new Date(d.getFullYear(), d.getMonth() + n, 1)));
}

export const periodDays = (p: Period) => daysBetween(p.start, p.end) + 1;
export const inPeriod = (p: Period, date: string) => date >= p.start && date <= p.end;

/** 화면 제목: "11월 10일 – 16일" / "2026년 11월" */
export function periodLabel(p: Period): string {
  const s = parseDate(p.start);
  if (p.kind === 'month') return `${s.getFullYear()}년 ${s.getMonth() + 1}월`;
  const e = parseDate(p.end);
  return s.getMonth() === e.getMonth() ? `${s.getMonth() + 1}월 ${s.getDate()}일 – ${e.getDate()}일` : `${s.getMonth() + 1}월 ${s.getDate()}일 – ${e.getMonth() + 1}월 ${e.getDate()}일`;
}

/** 달력 칸: 월요일부터 7칸씩. 그 달이 아닌 날은 inMonth=false */
export function monthGrid(p: Period): { date: string; inMonth: boolean }[][] {
  const first = weekStart(p.start);
  const rows: { date: string; inMonth: boolean }[][] = [];
  for (let w = first; w <= p.end; w = addDays(w, 7)) {
    rows.push(Array.from({ length: 7 }, (_, i) => {
      const date = addDays(w, i);
      return { date, inMonth: inPeriod(p, date) };
    }));
  }
  return rows;
}

/** 주당 목표 운동 횟수: 루틴의 주당 횟수(A/B 교대면 perWeek), 루틴이 없으면 프로필의 주당 운동 일수 */
export function weeklyGoal(routine: Pick<Routine, 'days' | 'perWeek'> | null, daysPerWeek: number): number {
  if (routine && routine.days.length) return routine.perWeek ?? routine.days.length;
  return Math.max(1, daysPerWeek);
}

/** 기간 목표 횟수: 주는 그대로, 달은 주당 목표 × (날짜 수 ÷ 7) 반올림 */
export const periodGoal = (p: Period, perWeek: number) => (p.kind === 'week' ? perWeek : Math.round((perWeek * periodDays(p)) / 7));

/** 진행 중인 기간에서 오늘까지 했으면 하는 횟수(기간 목표 × 지난 날 비율, 내림) */
export function paceGoal(p: Period, goal: number, today: string = isoDate()): number {
  if (today < p.start) return 0;
  if (today > p.end) return goal;
  return Math.floor((goal * (daysBetween(p.start, today) + 1)) / periodDays(p));
}

/** 루틴 하루에 정해 둔 종목별 세트 수 */
function plannedOf(routine: Routine | null, dayName: string): Map<string, number> | null {
  const day = routine?.days.find((d) => d.name === dayName);
  if (!day) return null;
  const m = new Map<string, number>();
  for (const ex of day.exercises) m.set(ex.exerciseId, (m.get(ex.exerciseId) ?? 0) + ex.sets);
  return m;
}

/** 루틴의 한 주 세트 수(날별 세트 평균 × 주당 횟수) */
export function routineWeeklySets(routine: Routine | null): number {
  if (!routine || routine.days.length === 0) return 0;
  const perDay = routine.days.reduce((a, d) => a + d.exercises.reduce((b, x) => b + x.sets, 0), 0) / routine.days.length;
  return Math.round(perDay * (routine.perWeek ?? routine.days.length));
}

export interface DayStat {
  date: string;
  logs: WorkoutLog[];
  sets: number;
  reps: number;
  /** 무게 × 횟수 합 kg */
  volume: number;
  /** 근력 + 유산소 예상 소모 kcal */
  kcal: number;
  /** 근력 + 유산소 시간(분) */
  minutes: number;
  deload: boolean;
  cardio: CardioLog[];
  cardioKcal: number;
  cardioMinutes: number;
}

export interface PersonalRecord {
  exerciseId: string;
  date: string;
  weight: number;
  reps: number;
  /** 추정 1RM kg */
  e1rm: number;
  /** 이 기간 전까지의 최고 추정 1RM */
  before: number;
}

export interface PeriodStats {
  period: Period;
  /** 운동 횟수(기록 수) */
  sessions: number;
  /** 운동한 날 수(근력이나 유산소를 한 날) */
  activeDays: number;
  sets: number;
  reps: number;
  volume: number;
  /** 근력 + 유산소 예상 소모 kcal */
  kcal: number;
  /** 근력 + 유산소 시간(분) */
  minutes: number;
  /** 유산소 횟수 */
  cardioSessions: number;
  cardioKcal: number;
  cardioMinutes: number;
  /** 유산소 WHO 중강도 환산 분. 달이면 주당 평균(perMuscleWeekly 와 같은 방식) */
  cardioWeekly: number;
  /** 기간 목표 횟수 */
  goal: number;
  /** 루틴에 정한 세트 중 실제로 한 세트(종목별로 정한 수까지만 셈) */
  routineDone: number;
  /** 루틴대로 했다면 했을 세트(루틴과 이름이 같은 날의 기록 기준) */
  routinePlanned: number;
  /** 기간 목표 횟수만큼 했을 때의 루틴 세트 수 */
  routineTarget: number;
  /** 부위별 세트(주동근 1, 협응근 0.5). 기간 합계 */
  perMuscle: Record<Muscle, number>;
  /** 부위별 주당 세트(달이면 지난 날까지의 주당 평균). 주간 권장 범위와 비교하는 값 */
  perMuscleWeekly: Record<Muscle, number>;
  /** 기간의 모든 날(운동 안 한 날 포함) */
  days: DayStat[];
  prs: PersonalRecord[];
}

/** 기간 통계. 오늘이 기간 안이면 날짜 목록은 기간 끝까지 채우지만 합계는 기록된 것만 센다 */
export function periodStats(logs: WorkoutLog[], period: Period, opts: { routine?: Routine | null; perWeek?: number; burn?: BurnFn; cardio?: CardioLog[]; equiv?: EquivFn; today?: string } = {},
): PeriodStats {
  const { routine = null, perWeek = 0, burn, cardio = [], equiv = (c) => c.seconds / 60, today = isoDate() } = opts;
  const byDate = new Map<string, DayStat>();
  const days: DayStat[] = [];
  for (let d = period.start; d <= period.end; d = addDays(d, 1)) {
    const day: DayStat = { date: d, logs: [], sets: 0, reps: 0, volume: 0, kcal: 0, minutes: 0, deload: false, cardio: [], cardioKcal: 0, cardioMinutes: 0 };
    byDate.set(d, day);
    days.push(day);
  }
  const perMuscle = zero();
  let routineDone = 0;
  let routinePlanned = 0;
  const inside = logs.filter((l) => inPeriod(period, l.date));
  for (const log of inside) {
    const day = byDate.get(log.date)!;
    day.logs.push(log);
    if (log.deload) day.deload = true;
    const planned = plannedOf(routine, log.dayName);
    const doneById = new Map<string, number>();
    for (const ex of log.exercises) {
      const info = exerciseById(ex.exerciseId);
      for (const s of ex.sets) {
        if (s.reps <= 0) continue;
        day.sets += 1;
        day.reps += s.reps;
        day.volume += s.weight * s.reps;
        doneById.set(ex.exerciseId, (doneById.get(ex.exerciseId) ?? 0) + 1);
        if (info) {
          perMuscle[info.primary] += 1;
          for (const m of info.secondary) perMuscle[m] += 0.5;
        }
      }
    }
    if (planned) {
      for (const [id, n] of planned) {
        routinePlanned += n;
        routineDone += Math.min(n, doneById.get(id) ?? 0);
      }
    }
    if (burn) {
      const b = burn(log);
      day.kcal += b.kcal;
      day.minutes += b.minutes;
    }
  }
  const cardioIn = cardio.filter((c) => inPeriod(period, c.date));
  let equivSum = 0;
  for (const c of cardioIn) {
    const day = byDate.get(c.date)!;
    day.cardio.push(c);
    day.cardioKcal += c.kcal;
    day.cardioMinutes += c.seconds / 60;
    day.kcal += c.kcal;
    day.minutes += c.seconds / 60;
    equivSum += equiv(c);
  }
  const sum = (k: 'sets' | 'reps' | 'volume' | 'kcal' | 'minutes' | 'cardioKcal' | 'cardioMinutes') => days.reduce((a, d) => a + d[k], 0);
  // 주는 그대로, 달은 지난 날 수(최소 7일)로 나눠 주당 평균. 진행 중인 달을 말일까지로 나누면 늘 적게 보인다
  const elapsed = today < period.start ? 0 : today > period.end ? periodDays(period) : daysBetween(period.start, today) + 1;
  const weeks = period.kind === 'week' ? 1 : Math.max(7, elapsed) / 7;
  const perMuscleWeekly = Object.fromEntries(MUSCLES.map((m) => [m, Math.round((perMuscle[m] / weeks) * 10) / 10])) as Record<Muscle, number>;
  const goal = periodGoal(period, perWeek);
  return {
    period,
    sessions: inside.length,
    activeDays: days.filter((d) => d.logs.length > 0 || d.cardio.length > 0).length,
    sets: sum('sets'),
    reps: sum('reps'),
    volume: Math.round(sum('volume')),
    kcal: Math.round(sum('kcal')),
    minutes: Math.round(sum('minutes')),
    cardioSessions: cardioIn.length,
    cardioKcal: Math.round(sum('cardioKcal')),
    cardioMinutes: Math.round(sum('cardioMinutes')),
    cardioWeekly: Math.round(equivSum / weeks),
    goal,
    routineDone,
    routinePlanned,
    routineTarget: routine ? Math.round((routineWeeklySets(routine) * (period.kind === 'week' ? 1 : periodDays(period) / 7))) : 0,
    perMuscle,
    perMuscleWeekly,
    days,
    prs: personalRecords(logs, period),
  };
}

/**
 * 기간 안에서 이전 최고 추정 1RM(Epley)을 넘은 종목. 처음 해 본 종목은 비교할 기록이 없어 넣지 않는다.
 * 맨몸(무게 0) 세트는 뺀다. 높은 순.
 */
export function personalRecords(logs: WorkoutLog[], period: Period): PersonalRecord[] {
  const before = new Map<string, number>();
  const best = new Map<string, PersonalRecord>();
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  for (const log of sorted) {
    if (log.date > period.end) break;
    const inside = log.date >= period.start;
    for (const ex of log.exercises) {
      for (const s of ex.sets) {
        const v = e1rm(s.weight, s.reps);
        if (v <= 0) continue;
        if (!inside) {
          before.set(ex.exerciseId, Math.max(before.get(ex.exerciseId) ?? 0, v));
          continue;
        }
        const cur = best.get(ex.exerciseId);
        if (!cur || v > cur.e1rm) best.set(ex.exerciseId, { exerciseId: ex.exerciseId, date: log.date, weight: s.weight, reps: s.reps, e1rm: v, before: 0 });
      }
    }
  }
  const out: PersonalRecord[] = [];
  for (const [id, r] of best) {
    const prev = before.get(id);
    if (prev && r.e1rm > prev + 0.01) out.push({ ...r, e1rm: Math.round(r.e1rm * 10) / 10, before: Math.round(prev * 10) / 10 });
  }
  return out.sort((a, b) => b.e1rm - b.before - (a.e1rm - a.before));
}

/**
 * 비교할 이전 기간. 진행 중인 기간(오늘이 안에 있음)이면 지난 기간의 같은 날짜 수까지만 잘라 공정하게 비교한다
 * (월요일 아침에 지난주 전체와 비교하면 늘 줄어든 것처럼 보이므로).
 */
export function previousPeriod(p: Period, today: string = isoDate()): { period: Period; partial: boolean } {
  const prev = shiftPeriod(p, -1);
  if (!inPeriod(p, today)) return { period: prev, partial: false };
  const elapsed = daysBetween(p.start, today);
  const end = addDays(prev.start, elapsed);
  return { period: { ...prev, end: end < prev.end ? end : prev.end }, partial: true };
}

/** 증감 비율(%). 이전이 0이면 null */
export const changePct = (cur: number, prev: number): number | null => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

export interface Streak {
  /** 지금까지 이어지는 목표 달성 주 수. 이번 주는 이미 달성했을 때만 센다 */
  current: number;
  /** 가장 길게 이어진 목표 달성 주 수 */
  best: number;
  /** 이번 주 달성 여부 */
  thisWeekMet: boolean;
}

/**
 * 연속 기록은 날이 아닌 주 단위로 센다: 근력 운동은 쉬는 날도 훈련 계획의 일부라
 * 매일 연속은 회복을 해치는 쪽으로 동기를 준다. 주당 목표 횟수를 채운 주가 몇 주 이어졌는지 본다.
 * 디로드로 한 주는 목표 횟수의 절반만 채워도 달성으로 본다.
 */
export function weekStreak(logs: WorkoutLog[], perWeek: number, today: string = isoDate()): Streak {
  const goal = Math.max(1, perWeek);
  const weeks = new Map<string, { n: number; deload: boolean }>();
  for (const l of logs) {
    const w = weekStart(l.date);
    const cur = weeks.get(w) ?? { n: 0, deload: false };
    weeks.set(w, { n: cur.n + 1, deload: cur.deload || !!l.deload });
  }
  const met = (w: string) => {
    const x = weeks.get(w);
    return !!x && x.n >= (x.deload ? Math.ceil(goal / 2) : goal);
  };
  const thisWeek = weekStart(today);
  const thisWeekMet = met(thisWeek);
  let current = 0;
  for (let w = thisWeekMet ? thisWeek : addDays(thisWeek, -7); met(w); w = addDays(w, -7)) current += 1;
  let best = 0;
  const starts = [...weeks.keys()].sort();
  if (starts.length) {
    let run = 0;
    for (let w = starts[0]!; w <= thisWeek; w = addDays(w, 7)) {
      run = met(w) ? run + 1 : 0;
      best = Math.max(best, run);
    }
  }
  return { current, best, thisWeekMet };
}

/** 이번 주 7일(월–일)의 운동 여부. 홈·현황 머리에 쓴다 */
export function weekDots(logs: WorkoutLog[], today: string = isoDate()): { date: string; done: boolean; today: boolean; future: boolean }[] {
  const start = weekStart(today);
  const dates = new Set(logs.map((l) => l.date));
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    return { date, done: dates.has(date), today: date === today, future: date > today };
  });
}

/** 이번 주 남은 날로 목표를 채울 수 있는지에 맞춘 한 줄 격려 */
export function weekMessage(done: number, goal: number, today: string = isoDate()): string {
  const left = goal - done;
  const daysLeft = 6 - ((parseDate(today).getDay() + 6) % 7);
  if (left <= 0) return done > goal ? `이번 주 목표를 넘겼습니다. 잘 쉬는 것도 훈련입니다.` : '이번 주 목표 달성! 남은 날은 회복에 쓰세요.';
  if (done === 0) return left <= daysLeft + 1 ? `이번 주 첫 운동을 시작해 보세요. 목표 ${goal}회.` : `이번 주는 ${daysLeft + 1}일 남았습니다. 할 수 있는 만큼만 해도 좋습니다.`;
  if (left > daysLeft + 1) return `${done}회 했습니다. 남은 날에 할 수 있는 만큼 이어 가세요.`;
  return `${left}회 더 하면 이번 주 목표 달성입니다.`;
}

/** 칼로리를 음식으로 바꿔 와닿게(대략값): 밥 한 공기 300kcal, 바나나 1개 90kcal */
export function kcalAsFood(kcal: number): string | null {
  if (kcal >= 300) return `밥 약 ${Math.round((kcal / 300) * 10) / 10}공기`;
  if (kcal >= 90) return `바나나 약 ${Math.round(kcal / 90)}개`;
  return null;
}

/** 달력 칸 진하기(0–3): 그 달 가장 많이 한 날의 세트 대비 */
export function intensityLevel(sets: number, maxSets: number): 0 | 1 | 2 | 3 {
  if (sets <= 0 || maxSets <= 0) return 0;
  const r = sets / maxSets;
  return r > 2 / 3 ? 3 : r > 1 / 3 ? 2 : 1;
}
