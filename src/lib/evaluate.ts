// 루틴 평가: 부위별 주간 세트 수, 빈도, 밀기/당기기·상/하체 균형, 세션 길이, 목표 적합성.
import { exerciseById, EXERCISES } from './exercises';
import { WHO_CARDIO_MIN } from './programs';
import { GOAL_LABEL, MUSCLE_LABEL, MUSCLES, round } from './format';
import type { BodyAnalysis } from './body';
import type { Goal, Level, Muscle, Routine } from './types';
import { MAJOR, isMajor, volumePlan, type Purpose } from './volume';

export type Status = 'good' | 'warn' | 'bad';

export interface EvalItem {
  key: string;
  label: string;
  score: number;
  max: number;
  status: Status;
  message: string;
}

export interface RoutineEvaluation {
  score: number;
  grade: string;
  weeklySets: Record<Muscle, number>;
  frequency: Record<Muscle, number>;
  targets: Record<Muscle, [number, number]>;
  /** 볼륨 범위를 정할 때 적용한 규칙(나이·체성분 등) */
  volumeNotes: string[];
  purpose: Purpose;
  totalSets: number;
  sessionMinutes: number[];
  items: EvalItem[];
  suggestions: string[];
}


const zero = (): Record<Muscle, number> =>
  Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;

/**
 * 주동근 1세트, 협응근 0.5세트로 센다.
 * 하루에 유효 2세트 이상 받은 부위는 그날 자극된 것으로 보고 빈도를 센다.
 * A/B 교대처럼 운동일 수와 주당 횟수가 다르면 각 날에 perWeek ÷ days 가중치를 준다.
 */
export function countSets(routine: Pick<Routine, 'days' | 'perWeek'>): { sets: Record<Muscle, number>; freq: Record<Muscle, number> } {
  const sets = zero();
  const freq = zero();
  const weight = routine.perWeek && routine.days.length ? routine.perWeek / routine.days.length : 1;
  for (const day of routine.days) {
    const daySets = zero();
    for (const ex of day.exercises) {
      const info = exerciseById(ex.exerciseId);
      if (!info || ex.sets <= 0) continue;
      daySets[info.primary] += ex.sets;
      for (const s of info.secondary) daySets[s] += ex.sets * 0.5;
    }
    for (const m of MUSCLES) {
      sets[m] += daySets[m] * weight;
      if (daySets[m] >= 2) freq[m] += weight;
    }
  }
  for (const m of MUSCLES) {
    sets[m] = Math.round(sets[m] * 10) / 10;
    freq[m] = Math.round(freq[m] * 10) / 10;
  }
  return { sets, freq };
}

/** 주당 운동 횟수: A/B 교대처럼 운동일 수와 다르면 perWeek */
export const sessionsPerWeek = (routine: Pick<Routine, 'days' | 'perWeek'>) => routine.perWeek ?? routine.days.length;

const statusOf = (ratio: number): Status => (ratio >= 0.8 ? 'good' : ratio >= 0.5 ? 'warn' : 'bad');

export function evaluateRoutine(routine: Routine, level: Level, goal: Goal, age: number, body?: Pick<BodyAnalysis, 'fatLevel' | 'muscleLevel'>): RoutineEvaluation {
  const plan = volumePlan({ level, goal, age, fatLevel: body?.fatLevel, muscleLevel: body?.muscleLevel });
  const targets = plan.targets;
  const { sets, freq } = countSets(routine);
  const suggestions: string[] = [];
  const items: EvalItem[] = [];

  // 홈트 루틴이면 추가 종목도 집에서 가능한 것만 권한다
  const homeOnly = routine.days.every((d) => d.exercises.every((x) => exerciseById(x.exerciseId)?.home));

  // 1) 볼륨 (40점)
  let wSum = 0;
  let wScore = 0;
  const low: Muscle[] = [];
  const high: Muscle[] = [];
  for (const m of MUSCLES) {
    const [lo, hi] = targets[m];
    const v = sets[m];
    const w = isMajor(m) ? 1 : 0.5;
    let s = 1;
    if (v < lo) {
      s = v / lo;
      low.push(m);
    } else if (v > hi) {
      s = Math.max(0, 1 - (v - hi) / hi);
      high.push(m);
    }
    wSum += w;
    wScore += w * s;
  }
  const volRatio = wScore / wSum;
  items.push({
    key: 'volume',
    label: '부위별 볼륨',
    score: round(volRatio * 40, 0),
    max: 40,
    status: statusOf(volRatio),
    message:
      low.length === 0 && high.length === 0
        ? '모든 부위가 권장 세트 범위 안에 있습니다.'
        : [
            low.length ? `부족: ${low.map((m) => MUSCLE_LABEL[m]).join(', ')}` : '',
            high.length ? `과다: ${high.map((m) => MUSCLE_LABEL[m]).join(', ')}` : '',
          ]
            .filter(Boolean)
            .join(' · '),
  });
  for (const m of low) {
    const [lo] = targets[m];
    const need = Math.ceil(lo - sets[m]);
    const pick = EXERCISES.find((x) => x.primary === m && (!homeOnly || x.home) && !routine.days.some((d) => d.exercises.some((r) => r.exerciseId === x.id)));
    suggestions.push(
      `${MUSCLE_LABEL[m]} 주간 ${round(sets[m])}세트 → 최소 ${lo}세트 권장.${pick ? ` ${pick.name} ${Math.max(2, need)}세트 추가를 고려하세요.` : ` ${need}세트를 더하세요.`}`,
    );
  }
  for (const m of high) {
    const [, hi] = targets[m];
    suggestions.push(`${MUSCLE_LABEL[m]} 주간 ${round(sets[m])}세트로 권장 상한(${hi}세트)을 넘습니다. 회복이 더디면 줄이세요.`);
  }

  // 2) 빈도 (20점): 큰 근육을 주 2회 이상
  const twice = MAJOR.filter((m) => freq[m] >= 2);
  const once = MAJOR.filter((m) => freq[m] < 2);
  const partial = once.filter((m) => sets[m] > 0).length;
  const freqRatio = (twice.length + partial * 0.4) / MAJOR.length;
  items.push({
    key: 'frequency',
    label: '훈련 빈도',
    score: round(freqRatio * 20, 0),
    max: 20,
    status: statusOf(freqRatio),
    message:
      once.length === 0
        ? '큰 근육을 모두 주 2회 이상 자극합니다.'
        : `주 1회 이하: ${once.map((m) => MUSCLE_LABEL[m]).join(', ')}`,
  });

  // 3) 균형 (20점): 밀기/당기기, 상체/하체
  const dayWeight = routine.perWeek && routine.days.length ? routine.perWeek / routine.days.length : 1;
  let push = 0;
  let pull = 0;
  let legs = 0;
  let total = 0;
  for (const day of routine.days) {
    for (const ex of day.exercises) {
      const info = exerciseById(ex.exerciseId);
      if (!info) continue;
      total += ex.sets * dayWeight;
      if (info.pattern === 'push') push += ex.sets;
      else if (info.pattern === 'pull') pull += ex.sets;
      else if (info.pattern === 'legs') legs += ex.sets;
    }
  }
  const ppRatio = pull > 0 ? push / pull : push > 0 ? 9 : 1;
  const ppScore = ppRatio >= 0.75 && ppRatio <= 1.3 ? 1 : Math.max(0, 1 - Math.abs(Math.log(ppRatio)) * 0.9);
  const nonCore = push + pull + legs;
  const legShare = nonCore > 0 ? legs / nonCore : 0;
  const legScore = legShare >= 0.3 && legShare <= 0.5 ? 1 : Math.max(0, 1 - Math.abs(legShare - 0.4) * 3);
  const balRatio = (ppScore + legScore) / 2;
  const balMsgs: string[] = [];
  if (ppScore < 1) {
    balMsgs.push(ppRatio > 1 ? `밀기가 당기기보다 많습니다(${round(ppRatio, 2)}:1)` : `당기기가 밀기보다 많습니다(1:${round(1 / ppRatio, 2)})`);
    suggestions.push(
      ppRatio > 1
        ? '밀기(가슴·어깨·삼두) 세트가 당기기(등·이두)보다 많습니다. 로우·풀다운을 늘려 어깨 균형을 맞추세요.'
        : '당기기 세트가 밀기보다 많습니다. 프레스 계열을 조금 늘리세요.',
    );
  }
  if (legScore < 1) {
    balMsgs.push(`하체 비중 ${Math.round(legShare * 100)}% (권장 30–50%)`);
    suggestions.push(
      legShare < 0.3 ? '하체 비중이 낮습니다. 하체는 전체 근육량의 절반 이상이라 체성분 변화에 가장 큰 영향을 줍니다.' : '하체 비중이 높습니다. 상체 볼륨이 부족하지 않은지 확인하세요.',
    );
  }
  items.push({
    key: 'balance',
    label: '균형',
    score: round(balRatio * 20, 0),
    max: 20,
    status: statusOf(balRatio),
    message: balMsgs.length ? balMsgs.join(' · ') : `밀기:당기기 ${round(ppRatio, 2)}:1, 하체 비중 ${Math.round(legShare * 100)}%로 균형이 좋습니다.`,
  });

  // 4) 세션 길이 (10점): 세트당 약 2.5분 + 종목당 준비 2분
  const sessionMinutes = routine.days.map((d) => {
    const s = d.exercises.reduce((a, x) => a + x.sets, 0);
    return Math.round(s * 2.5 + d.exercises.length * 2);
  });
  const okDays = sessionMinutes.filter((m) => m >= 30 && m <= 80).length;
  const lenRatio = sessionMinutes.length ? okDays / sessionMinutes.length : 0;
  const longest = Math.max(0, ...sessionMinutes);
  items.push({
    key: 'length',
    label: '세션 길이',
    score: round(lenRatio * 10, 0),
    max: 10,
    status: statusOf(lenRatio),
    message: sessionMinutes.length
      ? `세션당 약 ${Math.min(...sessionMinutes)}–${longest}분 (권장 30–80분)`
      : '운동일이 없습니다.',
  });
  if (longest > 80) suggestions.push(`가장 긴 날이 약 ${longest}분입니다. 80분을 넘으면 후반 세트의 질이 떨어지니 종목을 나누세요.`);

  // 5) 목표 적합성 (10점)
  let goalRatio = 1;
  let goalMsg = `${GOAL_LABEL[goal]} 목표에 맞는 구성입니다.`;
  const majorAvg = MAJOR.reduce((a, m) => a + sets[m], 0) / MAJOR.length;
  const majorMid = MAJOR.reduce((a, m) => a + (targets[m][0] + targets[m][1]) / 2, 0) / MAJOR.length;
  // WHO 2020: 중강도 유산소 주 150분 이상. 감량 목표에서만 점수에 반영하고, 나머지는 제안만 한다.
  const cardioMin = routine.cardio.sessions * routine.cardio.minutes;
  if (cardioMin < WHO_CARDIO_MIN && goal !== 'cut') {
    suggestions.push(`유산소가 주 ${cardioMin}분입니다. 건강을 위해 빠르게 걷기 수준으로 주 ${WHO_CARDIO_MIN}분 이상을 권합니다(WHO).`);
  }
  if (goal === 'cut') {
    if (cardioMin < WHO_CARDIO_MIN) {
      goalRatio = cardioMin < WHO_CARDIO_MIN / 2 ? 0.5 : 0.7;
      goalMsg = `감량 목표인데 유산소가 주 ${cardioMin}분으로 권장 하한(${WHO_CARDIO_MIN}분)에 못 미칩니다.`;
      suggestions.push(`감량 목표에는 빠르게 걷기 수준의 유산소를 주 ${WHO_CARDIO_MIN}분 이상(예: 주 5회 × 30–40분) 하세요.`);
    }
  } else if (goal === 'bulk') {
    if (majorAvg < majorMid * 0.8) {
      goalRatio = 0.6;
      goalMsg = '증량 목표에 비해 큰 근육의 볼륨이 낮습니다.';
      suggestions.push('증량 목표라면 큰 근육 볼륨을 권장 범위 중간 이상으로 올리세요.');
    }
  } else if (volRatio < 0.8) {
    goalRatio = 0.7;
    goalMsg = '볼륨이 권장 범위를 벗어난 부위가 있습니다.';
  }
  items.push({ key: 'goal', label: '목표 적합성', score: round(goalRatio * 10, 0), max: 10, status: statusOf(goalRatio), message: goalMsg });

  const score = items.reduce((a, i) => a + i.score, 0);
  const grade = score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 65 ? 'C' : score >= 50 ? 'D' : 'E';

  return { score, grade, weeklySets: sets, frequency: freq, targets, volumeNotes: plan.notes, purpose: plan.purpose, totalSets: Math.round(total), sessionMinutes, items, suggestions };
}
