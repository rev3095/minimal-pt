// "샘플 데이터로 둘러보기"용 가상 사용자. 날짜는 오늘 기준으로 만들어 항상 최근 기록처럼 보인다.
import { exerciseById } from './exercises';
import { addDays, isoDate, uid, weekStart } from './format';
import { programById, toRoutine } from './programs';
import type { InBodyRecord, UserData, WorkoutLog } from './types';

const BASE_WEIGHT: Record<string, number> = {
  bench: 70, bb_row: 60, db_ohp: 20, lat_pulldown: 55, lateral: 8, pushdown: 25, curl: 30,
  squat: 90, rdl: 80, leg_press: 140, leg_curl: 40, calf_raise: 60,
  incline_db: 26, ohp: 45, seated_row: 55, fly: 15, face_pull: 20, hammer: 14, skull: 25,
  deadlift: 120, bulgarian: 16, leg_ext: 50, hip_thrust: 90,
};

export function demoData(today: string = isoDate()): UserData {
  const routine = toRoutine(programById('ul4')!, 'recomp');
  routine.startedAt = addDays(today, -84);

  const inbodyRows: [daysAgo: number, weight: number, smm: number, fat: number, score: number][] = [
    [112, 78.4, 32.1, 18.9, 74],
    [84, 77.8, 32.3, 17.9, 75],
    [56, 77.0, 32.6, 16.8, 77],
    [28, 76.4, 32.8, 15.7, 78],
    [1, 76.0, 33.0, 14.6, 80],
  ];
  const inbody: InBodyRecord[] = inbodyRows.map(([ago, weight, smm, fatMass, score]) => ({
    id: uid(),
    date: addDays(today, -ago),
    weight,
    smm,
    fatMass,
    score,
    source: 'demo',
  }));

  const logs: WorkoutLog[] = [];
  const monday = weekStart(today);
  const offsets = [0, 1, 3, 4];
  const WEEKS = 12;
  for (let w = 0; w < WEEKS; w++) {
    routine.days.forEach((day, d) => {
      if ((w * 5 + d * 3) % 7 === 6) return; // 가끔 빠진 날
      const date = addDays(monday, -7 * (WEEKS - 1 - w) + offsets[d]!);
      if (date > today) return;
      logs.push({
        id: uid(),
        date,
        dayName: day.name,
        exercises: day.exercises.map((ex) => {
          const info = exerciseById(ex.exerciseId);
          // 중급자 수준이 되도록 기준 무게의 80%에서 시작한다
          const base = info?.bodyweight ? 0 : (BASE_WEIGHT[ex.exerciseId] ?? 20) * 0.8;
          const weight = Math.round((base * (1 + 0.012 * w)) / 2.5) * 2.5;
          return {
            exerciseId: ex.exerciseId,
            sets: Array.from({ length: ex.sets }, (_, i) => ({
              weight,
              reps: Math.max(ex.reps[0], ex.reps[1] - i - ((w + d) % 3)),
            })),
          };
        }),
      });
    });
  }

  return {
    profile: { sex: 'male', birthYear: new Date().getFullYear() - 33, heightCm: 175, level: 'intermediate', daysPerWeek: 4, equipment: 'gym' },
    inbody,
    routine,
    logs,
    draft: null,
    cardio: [
      { id: uid(), date: addDays(today, -12), sessionId: 'manual', met: 'walkBrisk', seconds: 2700, kcal: 231, completed: true },
      { id: uid(), date: addDays(today, -5), sessionId: 'bike-intervals', seconds: 1812, kcal: 202, completed: true },
      { id: uid(), date: addDays(today, -2), sessionId: 'ten-by-one', seconds: 1795, kcal: 245, completed: true },
    ],
  };
}
