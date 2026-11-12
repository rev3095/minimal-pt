// 세트를 얼마나 힘들게(강도), 세트 사이를 얼마나 쉬고(휴식), 언제 쉬어 가는지(디로드).
// 근거(sources.ts): refalo2023(실패까지 필요 없음), singer2024·rest2016·acsm2009(휴식), bell2023(디로드)
import { exerciseById, type Exercise } from './exercises';
import { addDays, weekStart } from './format';
import type { WorkoutLog } from './types';

/** 여러 관절을 쓰더라도 한 부위를 따로 키우는 보조 종목 */
const ISOLATION = new Set(['lateral', 'face_pull', 'rear_fly', 'fly', 'leg_ext', 'leg_curl', 'calf_raise', 'glute_bridge', 'crunch', 'plank', 'hanging_raise']);
const SMALL = new Set(['biceps', 'triceps', 'calves', 'core']);

export type ExerciseKind = 'main' | 'compound' | 'isolation';

/** main: 스쿼트·벤치·데드·프레스 같은 대표 종목, compound: 그 밖의 다관절, isolation: 보조·고립 */
export function kindOf(ex: Exercise | undefined): ExerciseKind {
  if (!ex) return 'isolation';
  if (ex.lift) return 'main';
  if (ISOLATION.has(ex.id) || SMALL.has(ex.primary) || ex.secondary.length === 0) return 'isolation';
  return 'compound';
}

export interface RestAdvice {
  /** 타이머 기본값(초) */
  seconds: number;
  /** 화면 표시: "2–3분" */
  label: string;
}

/**
 * 권장 휴식. 무거운 복합 종목은 2–3분(rest2016: 3분이 1분보다 근력·근비대 모두 큼, acsm2009),
 * 보조 종목은 1–2분(singer2024: 60초보다 길면 약간 유리하고 90초를 넘으면 추가 이득이 뚜렷하지 않음).
 */
export function restFor(exerciseId: string): RestAdvice {
  const kind = kindOf(exerciseById(exerciseId));
  if (kind === 'main') return { seconds: 180, label: '2–3분' };
  if (kind === 'compound') return { seconds: 120, label: '2분 안팎' };
  return { seconds: 90, label: '1–2분' };
}

/**
 * 세트 강도. 근비대에는 실패까지 갈 필요가 없고(refalo2023), 너무 여유를 두면 자극이 약해질 수 있어
 * 마지막에 1–3회 더 할 수 있을 때 멈추게 한다. 무거운 대표 종목은 자세가 무너지기 전에 2–3회 여유.
 * 디로드 주에는 3–4회 여유(bell2023: 실패에서 더 멀리 멈춤).
 */
export function effortText(exerciseId: string, deload = false): string {
  if (deload) return '3–4회 더 할 수 있을 때 멈춤';
  const ex = exerciseById(exerciseId);
  if (ex?.timed) return '자세가 흐트러지기 직전까지';
  return kindOf(ex) === 'main' ? '2–3회 더 할 수 있을 때 멈춤' : '1–3회 더 할 수 있을 때 멈춤';
}

export const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// ───────── 디로드 ─────────

/** 쉬지 않고 이만큼 운동했으면 디로드를 권한다. 합의된 간격은 없고 보통 4–8주(bell2023) */
export const DELOAD_AFTER_WEEKS = 6;

/**
 * 오늘 기준으로 이어서 운동한 주 수. 운동이 없는 주나 디로드 기록이 있는 주에서 끊는다.
 * 이번 주에 아직 운동하지 않았으면 지난주부터 센다.
 */
export function consecutiveTrainingWeeks(logs: WorkoutLog[], today: string): number {
  const weeks = new Map<string, { any: boolean; deload: boolean }>();
  for (const l of logs) {
    const w = weekStart(l.date);
    const cur = weeks.get(w) ?? { any: false, deload: false };
    weeks.set(w, { any: true, deload: cur.deload || !!l.deload });
  }
  let w = weekStart(today);
  if (!weeks.get(w)?.any) w = addDays(w, -7);
  let n = 0;
  for (;;) {
    const info = weeks.get(w);
    if (!info?.any || info.deload) break;
    n++;
    w = addDays(w, -7);
  }
  return n;
}

export function shouldDeload(logs: WorkoutLog[], today: string): boolean {
  return consecutiveTrainingWeeks(logs, today) >= DELOAD_AFTER_WEEKS;
}

/** 이번 주에 이미 디로드로 운동했는지 */
export const deloadThisWeek = (logs: WorkoutLog[], today: string) => logs.some((l) => l.deload && weekStart(l.date) === weekStart(today));

/** 운동을 시작할 때 디로드를 기본으로 켤지: 오래 이어서 운동했거나, 이번 주가 디로드 주이면 */
export const deloadByDefault = (logs: WorkoutLog[], today: string) => shouldDeload(logs, today) || deloadThisWeek(logs, today);

/** 디로드 세트 수: 볼륨을 절반으로(최소 1세트) */
export const deloadSets = (sets: number) => Math.max(1, Math.ceil(sets / 2));
