// 점진적 과부하 안내: 지난 기록을 보고 다음 세션의 무게·횟수를 제안한다.
//
// 규칙(반복 범위 이중 진행):
// - 작업 무게로 모든 세트가 목표 횟수 상한을 채우면 다음번에 무게를 올린다. 증가폭은 약 5%로,
//   ACSM 진행 모델의 "목표 횟수를 1–2회 넘기면 부하 2–10% 증가" 범위 안이다(sources.ts: acsm2009).
// - 범위 안이면 같은 무게로 횟수를 늘린다.
// - 대부분의 세트가 하한에 못 미치면 무게를 유지하고, 두 번 연속이면 약 10% 낮춘다.
import { exerciseById } from './exercises';
import { isBaseLog } from './periodization';
import type { LoggedSet, WorkoutLog } from './types';

export type ProgressionKind = 'first' | 'increase' | 'hold' | 'reduce';

export interface ProgressionHint {
  kind: ProgressionKind;
  /** 다음 세션 작업 무게 kg. 제안할 무게가 없으면 undefined */
  weight?: number;
  message: string;
}

const INCREASE = 0.05;
const MAX_INCREASE = 0.1;
const REDUCE = 0.1;

/** 덤벨·홈트 종목은 2kg, 바벨·머신은 2.5kg 단위로 반올림한다. */
export function weightStep(exerciseId: string): number {
  return exerciseById(exerciseId)?.home ? 2 : 2.5;
}

const roundTo = (v: number, step: number) => Math.round(v / step) * step;
const fmtKg = (v: number) => `${Math.round(v * 10) / 10}kg`;

export function nextWeight(current: number, step: number): number {
  const inc = Math.max(step, Math.min(roundTo(current * INCREASE, step), Math.floor((current * MAX_INCREASE) / step) * step));
  return Math.round((current + inc) * 10) / 10;
}

/** 같은 종목의 최근 기록 n개 (최신순). 디로드·블록 2–4주차 기록은 일부러 바꾼 주라 증량·감량 판단에서 뺀다. */
export function recentSetsOf(logs: WorkoutLog[], exerciseId: string, n = 2): LoggedSet[][] {
  const out: LoggedSet[][] = [];
  const sorted = logs.filter(isBaseLog).sort((a, b) => b.date.localeCompare(a.date));
  for (const log of sorted) {
    const ex = log.exercises.find((x) => x.exerciseId === exerciseId);
    if (ex && ex.sets.length) out.push(ex.sets);
    if (out.length >= n) break;
  }
  return out;
}

/** 가장 무거운 세트의 무게와, 그 무게로 한 세트들 */
function workingSets(sets: LoggedSet[]): { weight: number; sets: LoggedSet[] } {
  const weight = Math.max(0, ...sets.map((s) => s.weight));
  return { weight, sets: sets.filter((s) => s.weight === weight && s.reps > 0) };
}

const mostlyBelow = (sets: LoggedSet[], lo: number) => sets.length > 0 && sets.filter((s) => s.reps < lo).length * 2 > sets.length;

export function progressionHint(exerciseId: string, reps: [number, number], logs: WorkoutLog[]): ProgressionHint {
  const info = exerciseById(exerciseId);
  const [lo, hi] = reps;
  const unit = info?.timed ? '초' : '회';
  const [last, prev] = recentSetsOf(logs, exerciseId, 2);

  if (!last) {
    return {
      kind: 'first',
      message: info?.bodyweight
        ? `처음 기록합니다. 자세를 지키며 ${lo}–${hi}${unit}를 채울 수 있는 만큼 하세요.`
        : `처음 기록합니다. ${hi}${unit}를 하고도 2–3${unit} 더 할 여유가 있는 무게로 시작하세요.`,
    };
  }

  const work = workingSets(last);
  if (work.sets.length === 0) return { kind: 'hold', message: '지난 기록에 횟수가 없습니다.' };
  const allTop = work.sets.every((s) => s.reps >= hi);

  // 맨몸·시간 종목은 무게 대신 횟수·시간·변형으로 진행한다.
  if (info?.timed || (info?.bodyweight && work.weight === 0)) {
    if (allTop) {
      return {
        kind: 'increase',
        message: info.timed
          ? `지난번 모든 세트 ${hi}초 달성. 10초 늘리거나 더 어려운 변형으로 바꾸세요.`
          : `지난번 모든 세트 ${hi}회 달성. 2.5kg을 더하거나 더 어려운 변형으로 바꾸세요.`,
      };
    }
    return { kind: 'hold', message: `모든 세트 ${hi}${unit}를 채우면 난이도를 올립니다.` };
  }

  const step = weightStep(exerciseId);

  if (allTop) {
    const w = nextWeight(work.weight, step);
    return { kind: 'increase', weight: w, message: `지난번 ${fmtKg(work.weight)}로 모든 세트 ${hi}회 달성. ${fmtKg(w)}로 올려 ${lo}회부터 다시 채우세요.` };
  }

  if (mostlyBelow(work.sets, lo)) {
    const prevWork = prev ? workingSets(prev) : null;
    if (prevWork && prevWork.weight === work.weight && mostlyBelow(prevWork.sets, lo)) {
      const w = Math.max(step, roundTo(work.weight * (1 - REDUCE), step));
      return { kind: 'reduce', weight: w, message: `${fmtKg(work.weight)}에서 두 번 연속 ${lo}회에 못 미쳤습니다. ${fmtKg(w)}로 낮춰 횟수를 다시 쌓으세요.` };
    }
    return { kind: 'hold', weight: work.weight, message: `지난번 ${lo}회에 못 미친 세트가 많습니다. 같은 무게로 ${lo}회부터 채우세요.` };
  }

  return { kind: 'hold', weight: work.weight, message: `${fmtKg(work.weight)} 유지. 모든 세트 ${hi}회를 채우면 무게를 올립니다.` };
}
