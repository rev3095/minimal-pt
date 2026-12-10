// 4주 사이클 프로그램: 주차·날짜 계산, 세트·휴식 진행 타이머, 기록 변환, 주간 볼륨 분석.
// 데이터는 src/data/cycles.ts. 여기 함수는 모두 순수 함수다(시각은 인자로 받는다).
import { exerciseById } from './exercises';
import { daysBetween, weekStart } from './format';
import type { Muscle, WorkoutLog } from './types';

export type CyclePlanId = 'weight' | 'steroid';

export interface CycleSet {
  /** 무게 표기(원문 그대로). '10kg' · '40%' · '최대 중량' · ''(스스로 고름) */
  load: string;
  /** 횟수 표기. '20' · '맥스' · '1~2' · ''(원문에 없음) */
  reps: string;
  /** 세트 묶음 이름(피라미드·역피라미드·드롭) */
  tag?: string;
  /** 이 세트 뒤 휴식(초) 범위. 없으면 종목의 rest */
  rest?: [number, number];
  /** 최대 무게 도전 세트 */
  max?: boolean;
}

export interface CycleExercise {
  /** 문서에 적힌 종목 이름 */
  name: string;
  /** 앱 종목 id(백과·3D와 연결). 앱에 없는 종목이면 없음 */
  exerciseId?: string;
  technique: string;
  sets: CycleSet[];
  /** 세트 사이 휴식(초) 범위 */
  rest: [number, number];
  note?: string;
}

export interface CycleDay {
  id: string;
  /** 1=월 … 5=금. 0은 매일 하는 복근 */
  weekday: number;
  label: string;
  part: string;
  exercises: CycleExercise[];
}

export interface CycleWeek {
  week: 1 | 2 | 3 | 4;
  theme: string;
  goal: string;
  /** 이 주를 어떻게 하면 좋은지(앱이 덧붙인 조언) */
  tips: string[];
  days: CycleDay[];
}

export interface CyclePlan {
  id: CyclePlanId;
  name: string;
  short: string;
  summary: string;
  source: string;
  caution?: string;
  rules: string[];
  /** 매일 붙이는 복근 운동 */
  abs: CycleDay;
  weeks: CycleWeek[];
}

export interface BulkMeal {
  /** 'HH:MM' 또는 '취침 전' */
  time: string;
  title: string;
  kind: 'meal' | 'shake' | 'supplement' | 'workout';
  foods: string[];
  supplements: string[];
  carbG: number;
  proteinG: number;
  note?: string;
}

/** 순서 목록의 한 칸: 어느 주차의 어느 날(모듈)을 할지. 같은 모듈을 두 번 넣을 수도 있어 id 를 따로 둔다 */
export interface QueueItem {
  id: string;
  week: number;
  dayId: string;
}

/** 사용자가 시작한 사이클(UserData.cycle) */
export interface CycleState {
  planId: CyclePlanId;
  /** 시작한 날 YYYY-MM-DD */
  startedAt: string;
  /** 내가 정한 순서. 없으면 프로그램 순서(1주차 첫날부터) */
  queue?: QueueItem[];
}

export const WEEKDAY_LABEL = ['', '월', '화', '수', '목', '금', '토', '일'];

/** 1=월 … 7=일 */
export const weekdayOf = (date: string) => daysBetween(weekStart(date), date) + 1;

/** 기록(WorkoutLog.dayName)에 남기는 이름 */
export const cycleDayName = (plan: CyclePlan, week: number, day: CycleDay) => `${plan.short} ${week}주차 ${day.label}`;

// ───────── 모듈 순서(요일에 묶이지 않는다) ─────────
// 프로그램의 '날'을 모듈로 보고, 내가 정한 순서대로 하나씩 한다. 오늘은 순서상 다음 모듈을 추천하고, 아무 모듈이나 골라 할 수도 있다.

export const itemId = (week: number, dayId: string) => `w${week}-${dayId}`;

/** 프로그램 순서 그대로: 1주차 첫날 → … → 4주차 마지막 날 */
export const defaultQueue = (plan: CyclePlan): QueueItem[] => plan.weeks.flatMap((w) => w.days.map((d) => ({ id: itemId(w.week, d.id), week: w.week, dayId: d.id })));

export const findModule = (plan: CyclePlan, week: number, dayId: string) => plan.weeks.find((w) => w.week === week)?.days.find((d) => d.id === dayId);

/** 저장된 순서에서 지금 프로그램에 없는 칸은 버린다 */
export const queueOf = (plan: CyclePlan, state: Pick<CycleState, 'queue'>): QueueItem[] => (state.queue ?? defaultQueue(plan)).filter((q) => !!findModule(plan, q.week, q.dayId));

/**
 * 끝낸 칸: 시작한 날 이후 운동 기록의 이름(cycleDayName)으로 맞춘다. 요일은 보지 않는다.
 * 같은 이름 기록 하나는 순서상 앞선 한 칸에만 쓴다(같은 모듈을 두 번 넣은 경우).
 */
export function doneOf(plan: CyclePlan, state: CycleState, logs: Pick<WorkoutLog, 'date' | 'dayName'>[]): Set<string> {
  const left = new Map<string, number>();
  for (const l of logs) if (l.date >= state.startedAt) left.set(l.dayName, (left.get(l.dayName) ?? 0) + 1);
  const out = new Set<string>();
  for (const q of queueOf(plan, state)) {
    const name = cycleDayName(plan, q.week, findModule(plan, q.week, q.dayId)!);
    const n = left.get(name) ?? 0;
    if (n > 0) {
      out.add(q.id);
      left.set(name, n - 1);
    }
  }
  return out;
}

export interface QueueRow extends QueueItem {
  day: CycleDay;
  /** 순서 번호(1부터) */
  n: number;
  status: 'done' | 'next' | 'todo';
}

export interface CycleProgress {
  rows: QueueRow[];
  /** 추천: 순서상 아직 안 한 첫 모듈 */
  next: QueueRow | null;
  done: number;
  total: number;
  /** 지금 진행 중인 주차(추천 모듈의 주차, 다 끝났으면 5) */
  week: number;
}

export function cycleProgress(plan: CyclePlan, state: CycleState, logs: Pick<WorkoutLog, 'date' | 'dayName'>[]): CycleProgress {
  const done = doneOf(plan, state, logs);
  let seenNext = false;
  const rows: QueueRow[] = queueOf(plan, state).map((q, i) => {
    const isDone = done.has(q.id);
    const status = isDone ? 'done' : seenNext ? 'todo' : 'next';
    if (!isDone) seenNext = true;
    return { ...q, day: findModule(plan, q.week, q.dayId)!, n: i + 1, status };
  });
  const next = rows.find((r) => r.status === 'next') ?? null;
  return { rows, next, done: rows.filter((r) => r.status === 'done').length, total: rows.length, week: next ? next.week : 5 };
}

/** 칸 하나를 위(-1)·아래(+1)로 옮긴다 */
export function moveItem(queue: QueueItem[], id: string, dir: -1 | 1): QueueItem[] {
  const i = queue.findIndex((q) => q.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= queue.length) return queue;
  const out = [...queue];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

export const removeItem = (queue: QueueItem[], id: string) => queue.filter((q) => q.id !== id);

/** 모듈을 at 자리(기본: 끝)에 넣는다. 같은 모듈이 이미 있으면 새 id 를 붙인다 */
export function insertItem(queue: QueueItem[], week: number, dayId: string, at = queue.length): QueueItem[] {
  const base = itemId(week, dayId);
  let id = base;
  for (let k = 2; queue.some((q) => q.id === id); k++) id = `${base}-${k}`;
  const out = [...queue];
  out.splice(Math.max(0, Math.min(at, out.length)), 0, { id, week, dayId });
  return out;
}

// ───────── 세트·휴식 순서 ─────────

export type RestPick = 'min' | 'mid' | 'max';

/** 휴식 범위에서 고른 초(15초 단위로 맞춘다) */
export function restSeconds(range: [number, number], pick: RestPick): number {
  const v = pick === 'min' ? range[0] : pick === 'max' ? range[1] : (range[0] + range[1]) / 2;
  return Math.round(v / 15) * 15;
}

/** 종목을 바꿀 때 휴식: 세트 휴식보다 짧지 않게, 문서 규칙대로 5분을 넘기지 않게 */
export const switchSeconds = (setRest: number) => Math.min(300, Math.max(90, setRest));

export interface SetStep {
  kind: 'set';
  /** 종목 번호(0부터)와 그 종목 안 세트 번호 */
  ex: number;
  set: number;
  of: number;
  name: string;
  exerciseId?: string;
  technique: string;
  note?: string;
  load: string;
  reps: string;
  tag?: string;
  max?: boolean;
}

export interface RestStep {
  kind: 'rest';
  seconds: number;
  /** 종목이 바뀌는 휴식인지 */
  switching: boolean;
}

export type CycleStep = SetStep | RestStep;

/** 그날 운동을 세트 → 휴식 → 세트 … 순서로 편다 */
export function buildSteps(day: CycleDay, pick: RestPick, abs?: CycleDay): CycleStep[] {
  const list = [...day.exercises, ...(abs?.exercises ?? [])];
  const steps: CycleStep[] = [];
  list.forEach((e, ex) => {
    e.sets.forEach((st, set) => {
      steps.push({
        kind: 'set',
        ex,
        set,
        of: e.sets.length,
        name: e.name,
        exerciseId: e.exerciseId,
        technique: e.technique,
        note: e.note,
        load: st.load,
        reps: st.reps,
        tag: st.tag,
        max: st.max,
      });
      const lastSet = set === e.sets.length - 1;
      if (lastSet && ex === list.length - 1) return;
      const r = restSeconds(st.rest ?? e.rest, pick);
      steps.push({ kind: 'rest', seconds: lastSet ? switchSeconds(r) : r, switching: lastSet });
    });
  });
  return steps;
}

/** 세트 표기: '10kg × 20회', '40% × —' */
export function setText(s: Pick<CycleSet, 'load' | 'reps'>): string {
  const reps = !s.reps ? '—' : /^[\d~]+$/.test(s.reps) ? `${s.reps}회` : s.reps;
  return s.load ? `${s.load} × ${reps}` : reps;
}

/** 입력 칸에 미리 넣을 값: 무게는 kg 숫자(범위면 낮은 쪽), 횟수는 첫 숫자 */
export function defaultResult(s: Pick<CycleSet, 'load' | 'reps'>): { weight: string; reps: string } {
  const kg = /(\d+(?:\.\d+)?)(?:\s*[~→]\s*\d+(?:\.\d+)?)?\s*kg/i.exec(s.load);
  const r = /\d+/.exec(s.reps);
  return { weight: kg ? kg[1]! : '', reps: r ? r[0] : '' };
}

// ───────── 진행 타이머 ─────────
// 세트는 시간 제한 없이 '세트 완료'를 누를 때까지 재고, 휴식은 카운트다운 뒤 저절로 다음 세트로 넘어간다.

export interface CycleRun {
  planId: CyclePlanId;
  week: number;
  dayId: string;
  withAbs: boolean;
  pick: RestPick;
  /** 운동한 날 YYYY-MM-DD */
  date: string;
  startedAt: number;
  pausedAt: number | null;
  pausedMs: number;
  /** 지금 단계 번호. steps.length 이면 끝 */
  index: number;
  /** 지금 단계가 시작된 경과 초 */
  stepStart: number;
  /** 지금 휴식에 더한(뺀) 초 */
  extra: number;
  /** 끝낸 세트의 실제 무게·횟수(단계 번호 → 값) */
  results: Record<number, { weight: string; reps: string }>;
}

export const startCycleRun = (init: Pick<CycleRun, 'planId' | 'week' | 'dayId' | 'withAbs' | 'pick' | 'date'>, now: number): CycleRun => ({
  ...init,
  startedAt: now,
  pausedAt: null,
  pausedMs: 0,
  index: 0,
  stepStart: 0,
  extra: 0,
  results: {},
});

export const cycleElapsed = (r: CycleRun, now: number) => Math.max(0, ((r.pausedAt ?? now) - r.startedAt - r.pausedMs) / 1000);

/** 시간이 다 된 휴식을 넘긴다 */
export function settleRun(r: CycleRun, steps: CycleStep[], now: number): CycleRun {
  const e = cycleElapsed(r, now);
  let { index, stepStart, extra } = r;
  for (let s = steps[index]; s?.kind === 'rest' && e - stepStart >= s.seconds + extra; s = steps[index]) {
    stepStart += s.seconds + extra;
    extra = 0;
    index++;
  }
  return index === r.index ? r : { ...r, index, stepStart, extra };
}

/** 지금 세트를 끝낸다(실제 무게·횟수 기록). 휴식 중에 누르면 휴식을 건너뛰지 않는다 */
export function completeSet(r: CycleRun, steps: CycleStep[], now: number, result: { weight: string; reps: string }): CycleRun {
  const a = settleRun(r, steps, now);
  if (steps[a.index]?.kind !== 'set') return a;
  return { ...a, results: { ...a.results, [a.index]: result }, index: a.index + 1, stepStart: cycleElapsed(a, now), extra: 0 };
}

/** 지금 단계를 건너뛴다: 휴식이면 바로 다음 세트로, 세트면 기록 없이 넘긴다 */
export function skipCycleStep(r: CycleRun, steps: CycleStep[], now: number): CycleRun {
  const a = settleRun(r, steps, now);
  if (a.index >= steps.length) return a;
  return { ...a, index: a.index + 1, stepStart: cycleElapsed(a, now), extra: 0 };
}

/** 지금 휴식을 늘리거나 줄인다 */
export function addRest(r: CycleRun, steps: CycleStep[], now: number, seconds: number): CycleRun {
  const a = settleRun(r, steps, now);
  const s = steps[a.index];
  if (s?.kind !== 'rest') return a;
  return { ...a, extra: Math.max(-s.seconds, a.extra + seconds) };
}

export const pauseCycle = (r: CycleRun, now: number): CycleRun => (r.pausedAt ? r : { ...r, pausedAt: now });
export const resumeCycle = (r: CycleRun, now: number): CycleRun => (r.pausedAt ? { ...r, pausedMs: r.pausedMs + (now - r.pausedAt), pausedAt: null } : r);

export interface CycleView {
  run: CycleRun;
  step: CycleStep | null;
  index: number;
  /** 다음에 할 세트(휴식 중이면 곧 할 세트) */
  nextSet: SetStep | null;
  /** 지금 단계에서 흐른 초 */
  inStep: number;
  /** 휴식 남은 초(세트면 0) */
  left: number;
  elapsed: number;
  setsDone: number;
  setsTotal: number;
  done: boolean;
}

export function cycleView(r: CycleRun, steps: CycleStep[], now: number): CycleView {
  const run = settleRun(r, steps, now);
  const elapsed = cycleElapsed(run, now);
  const step = steps[run.index] ?? null;
  const inStep = Math.max(0, elapsed - run.stepStart);
  const nextSet = (steps.slice(run.index + 1).find((s) => s.kind === 'set') as SetStep | undefined) ?? null;
  return {
    run,
    step,
    index: run.index,
    nextSet,
    inStep,
    left: step?.kind === 'rest' ? Math.max(0, step.seconds + run.extra - inStep) : 0,
    elapsed,
    setsDone: steps.slice(0, run.index).filter((s) => s.kind === 'set').length,
    setsTotal: steps.filter((s) => s.kind === 'set').length,
    done: !step,
  };
}

/** 알림: 휴식 끝 3·2·1초 전 째깍(tick), 세트 시작(work), 휴식 시작(easy), 전체 끝(done) */
export type CycleCue = 'tick' | 'work' | 'easy' | 'done';

export function cycleCue(prev: Pick<CycleView, 'index' | 'left' | 'done'> | null, cur: CycleView): CycleCue | null {
  if (!prev) return null;
  if (cur.done) return prev.done ? null : 'done';
  if (cur.index !== prev.index) return cur.step?.kind === 'set' ? 'work' : 'easy';
  if (cur.step?.kind !== 'rest') return null;
  const a = Math.ceil(prev.left);
  const b = Math.ceil(cur.left);
  return b !== a && b >= 1 && b <= 3 ? 'tick' : null;
}

const toNum = (s: string) => {
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** 끝낸 세트를 운동 기록으로 바꾼다. 앱에 없는 종목은 이름을 그대로 id로 쓴다(기록·현황에 이름이 보인다) */
export function cycleLog(run: CycleRun, steps: CycleStep[], dayName: string): Omit<WorkoutLog, 'id'> {
  const byId = new Map<string, { weight: number; reps: number }[]>();
  steps.forEach((s, i) => {
    const r = run.results[i];
    if (s.kind !== 'set' || !r) return;
    const reps = Math.round(toNum(r.reps));
    if (!reps) return;
    const id = s.exerciseId ?? s.name;
    byId.set(id, [...(byId.get(id) ?? []), { weight: toNum(r.weight), reps }]);
  });
  return { date: run.date, dayName, exercises: [...byId].map(([exerciseId, sets]) => ({ exerciseId, sets })) };
}

// ───────── 분석 ─────────

/** 세트 하나를 하는 데 드는 시간 어림(초) */
const SET_WORK_SEC = 40;

export interface DayLoad {
  day: CycleDay;
  sets: number;
  /** 세트·휴식을 합친 예상 시간(분) */
  minutes: number;
}

export const dayLoad = (day: CycleDay, pick: RestPick = 'mid'): DayLoad => {
  const steps = buildSteps(day, pick);
  const sets = steps.filter((s) => s.kind === 'set').length;
  const rest = steps.reduce((sum, s) => sum + (s.kind === 'rest' ? s.seconds : 0), 0);
  return { day, sets, minutes: Math.round((sets * SET_WORK_SEC + rest) / 60) };
};

export interface WeekAnalysis {
  sets: number;
  minutes: number;
  days: DayLoad[];
  /** 주동근 기준 주간 세트(앱 종목과 연결된 것만). 많은 순 */
  byMuscle: { muscle: Muscle; sets: number }[];
  /** 앱 종목과 연결되지 않아 근육별 합계에서 빠진 세트 */
  unmapped: number;
}

export function weekAnalysis(week: CycleWeek): WeekAnalysis {
  const days = week.days.map((d) => dayLoad(d));
  const count = new Map<Muscle, number>();
  let unmapped = 0;
  for (const d of week.days)
    for (const e of d.exercises) {
      const m = e.exerciseId ? exerciseById(e.exerciseId)?.primary : undefined;
      if (m) count.set(m, (count.get(m) ?? 0) + e.sets.length);
      else unmapped += e.sets.length;
    }
  return {
    sets: days.reduce((s, d) => s + d.sets, 0),
    minutes: days.reduce((s, d) => s + d.minutes, 0),
    days,
    byMuscle: [...count].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets),
    unmapped,
  };
}

/** 주간 세트 판정: 근육당 주 10~20세트를 기준으로 본다(워밍업 세트 포함이라 넉넉히 읽는다) */
export const volumeTone = (sets: number): 'low' | 'ok' | 'high' => (sets < 10 ? 'low' : sets <= 24 ? 'ok' : 'high');

// ───────── 식단 시간표 ─────────

const minutesOf = (hhmm: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : 24 * 60;
};

/** 지금 시각(HH:MM)에서 다음에 챙길 끼니 번호. 모두 지났으면 마지막(취침 전) */
export function nextMealIndex(meals: BulkMeal[], hhmm: string): number {
  const now = minutesOf(hhmm);
  const i = meals.findIndex((m) => minutesOf(m.time) >= now);
  return i < 0 ? meals.length - 1 : i;
}

export const bulkTotals = (meals: BulkMeal[]) => {
  const carbG = meals.reduce((s, m) => s + m.carbG, 0);
  const proteinG = meals.reduce((s, m) => s + m.proteinG, 0);
  return { carbG, proteinG, kcal: (carbG + proteinG) * 4 };
};

/** 휴식 범위 글: '1분~2분', '30초~1분', '2분' */
export const restText = ([a, b]: [number, number]) => {
  const f = (s: number) => (s < 60 ? `${s}초` : s % 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s / 60}분`);
  return a === b ? f(a) : `${f(a)}~${f(b)}`;
};

/** 그날 운동 요약: 종목 수·세트·예상 분·휴식 범위 */
export function dayBrief(day: CycleDay, pick: RestPick = 'mid') {
  const load = dayLoad(day, pick);
  const rests = day.exercises.map((e) => e.rest);
  const lo = Math.min(...rests.map((r) => r[0]));
  const hi = Math.max(...rests.map((r) => r[1]));
  return { exercises: day.exercises.length, sets: load.sets, minutes: load.minutes, rest: restText([lo, hi]) };
}

/** 끝낸 운동 요약(다이어리·완료 화면용): 세트 수·볼륨(kg)·종목별 실제 세트 */
export function logSummary(log: Pick<WorkoutLog, 'exercises'>) {
  const sets = log.exercises.reduce((s, e) => s + e.sets.length, 0);
  const volume = Math.round(log.exercises.reduce((s, e) => s + e.sets.reduce((a, x) => a + x.weight * x.reps, 0), 0));
  return { sets, volume };
}
