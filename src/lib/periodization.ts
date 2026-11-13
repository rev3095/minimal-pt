// 블록 주기화: 4주를 한 블록으로 축적 → 강화 → 고강도 → 디로드를 돌린다.
// 근거(sources.ts): williams2017·moesgaard2022 — 주기화는 근력(1RM)을 조금 더 늘리지만 근비대에는 차이가 없다.
// 그래서 근력 목적의 중급 이상에게 권하고, 다른 목적에는 효과가 없다고 밝힌다. 4주차 디로드는 bell2023.
// 블록은 스쿼트·벤치·데드리프트·프레스 같은 대표 종목(effort.kindOf === 'main')에만 적용하고, 보조 종목은 그대로 둔다.
import { addDays, parseDate } from './format';
import type { BlockWeek, Goal, Level, WorkoutLog } from './types';

export interface BlockWeekPlan {
  week: BlockWeek;
  name: string;
  /** 대표 종목 반복 범위를 이 주에 맞게 바꾼다 */
  reps: (base: [number, number]) => [number, number];
  /** 1주차 작업 무게 대비 배율(제안 무게 계산) */
  loadFactor: number;
  message: string;
}

export const BLOCK: Record<BlockWeek, BlockWeekPlan> = {
  1: {
    week: 1,
    name: '축적',
    reps: (b) => b,
    loadFactor: 1,
    message: '블록 1주차(축적): 평소 반복 범위로, 1–3회 여유를 두고 횟수를 쌓습니다.',
  },
  2: {
    week: 2,
    name: '강화',
    reps: ([lo, hi]) => [Math.max(3, lo - 2), Math.max(5, hi - 3)],
    loadFactor: 1.05,
    message: '블록 2주차(강화): 1주차보다 약 5% 무겁게, 횟수는 줄입니다.',
  },
  3: {
    week: 3,
    name: '고강도',
    reps: () => [3, 5],
    loadFactor: 1.1,
    message: '블록 3주차(고강도): 1주차보다 약 10% 무겁게 3–5회. 자세가 무너지기 전에 2회 여유를 둡니다.',
  },
  4: {
    week: 4,
    name: '디로드',
    reps: (b) => b,
    loadFactor: 1,
    message: '블록 4주차(디로드): 세트 절반, 1주차 무게로 여유 있게. 다음 주에 새 블록을 1주차 무게를 올려 시작합니다.',
  },
};

const daysBetween = (from: string, to: string) => Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86_400_000);

/** 블록 시작일부터 오늘이 몇 주차인지(4주마다 반복) */
export function blockWeekOf(startedAt: string, today: string): BlockWeek {
  const weeks = Math.floor(Math.max(0, daysBetween(startedAt, today)) / 7);
  return ((weeks % 4) + 1) as BlockWeek;
}

/** 다음 블록 1주차가 시작하는 날 */
export function nextBlockStart(startedAt: string, today: string): string {
  const blocks = Math.floor(Math.max(0, daysBetween(startedAt, today)) / 28);
  return addDays(startedAt, (blocks + 1) * 28);
}

/** 블록 주기화를 권할지와 그 이유 */
export function blockAdvice(goal: Goal, level: Level): { recommended: boolean; text: string } {
  if (goal === 'strength' && level !== 'beginner') {
    return { recommended: true, text: '근력 목적의 중급 이상에게 권합니다. 주기화는 같은 볼륨이라도 1RM을 조금 더 늘린다는 메타분석 결과가 있습니다.' };
  }
  if (goal === 'strength') {
    return { recommended: false, text: '입문 단계는 매 세션 무게를 올리는 단순한 진행만으로도 충분히 늘어서, 블록은 정체가 올 때 시작하세요.' };
  }
  return { recommended: false, text: '근육 키우기·감량 목적에는 주기화가 효과를 더한다는 근거가 없습니다(같은 볼륨이면 근비대 차이 없음). 변화를 원하면 켜도 되지만 필수는 아닙니다.' };
}

/** 증량 판단에 쓸 기록인지: 디로드·블록 2–4주차 기록은 일부러 무게·횟수를 바꾼 주라 뺀다 */
export const isBaseLog = (l: WorkoutLog) => !l.deload && (l.blockWeek === undefined || l.blockWeek === 1);
