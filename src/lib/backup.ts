// 백업 파일(내보낸 JSON) 검증과 복원. 다른 기기로 옮기거나 브라우저 데이터를 지운 뒤 되살릴 때 쓴다.
// 형식이 맞지 않는 파일은 어떤 데이터도 바꾸지 않고 거절한다.
import { z } from 'zod';
import { emptyData, type UserData } from './types';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const num = z.number().finite();

const profile = z.object({
  sex: z.enum(['male', 'female']),
  birthYear: num,
  heightCm: num,
  level: z.enum(['beginner', 'intermediate', 'advanced']),
  daysPerWeek: num,
  equipment: z.enum(['gym', 'home']),
  goalOverride: z.enum(['cut', 'recomp', 'bulk', 'maintain', 'strength']).optional(),
});

const inbody = z.object({
  id: z.string(),
  date,
  weight: num,
  smm: num,
  fatMass: num,
  bmr: num.optional(),
  visceral: num.optional(),
  score: num.optional(),
  details: z.record(z.string(), num).optional(),
  source: z.enum(['manual', 'photo', 'demo']),
});

const routine = z.object({
  programId: z.string(),
  name: z.string(),
  days: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      exercises: z.array(z.object({ exerciseId: z.string(), sets: num, reps: z.tuple([num, num]) })),
    }),
  ),
  cardio: z.object({ sessions: num, minutes: num }),
  startedAt: z.string(),
  perWeek: num.optional(),
  block: z.object({ startedAt: z.string() }).optional(),
});

const log = z.object({
  id: z.string(),
  date,
  dayName: z.string(),
  exercises: z.array(z.object({ exerciseId: z.string(), sets: z.array(z.object({ weight: num, reps: num })) })),
  deload: z.boolean().optional(),
  blockWeek: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
});

const nutrients = { kcal: num, carb: num, protein: num, fat: num };
const unit = z.string().max(20);
const entry = z.object({ id: z.string(), name: z.string(), amount: num, unit, ...nutrients, base: z.object({ amount: num, ...nutrients }).optional() });
const meal = z.object({ id: z.string(), name: z.string(), items: z.array(entry) });
const dietDay = z.object({ id: z.string(), date, meals: z.array(meal) });
const targets = z.object({ kcal: num, carbG: num, proteinG: num, fatG: num });
const customFood = z.object({ id: z.string(), name: z.string(), amount: num, unit, ...nutrients });
const cardioLog = z.object({ id: z.string(), date, sessionId: z.string().max(60), seconds: num, kcal: num, completed: z.boolean(), met: z.string().max(40).optional() });
const template = z.object({ id: z.string(), name: z.string(), meals: z.array(meal) });

const userData = z.object({
  profile: profile.nullable().default(null),
  inbody: z.array(inbody).default([]),
  routine: routine.nullable().default(null),
  logs: z.array(log).default([]),
  // 식단 기록. 예전 백업에는 없다.
  dietTargets: targets.nullable().default(null),
  diet: z.array(dietDay).default([]),
  myFoods: z.array(customFood).default([]),
  dietTemplates: z.array(template).default([]),
  cardio: z.array(cardioLog).default([]),
  diary: z
    .array(
      z.object({
        id: z.string(),
        date,
        mood: num.optional(),
        effort: num.optional(),
        sleepH: num.optional(),
        pain: z.array(z.string().max(20)).max(20).optional(),
        text: z.string().max(4000).optional(),
        workout: z.object({ name: z.string().max(80), seconds: num, sets: num, volume: num }).optional(),
        meals: z.array(z.string().max(10)).max(30).optional(),
      }),
    )
    .default([]),
  cycle: z
    .object({ planId: z.enum(['weight', 'steroid']), startedAt: date, queue: z.array(z.object({ id: z.string(), week: z.number().int(), dayId: z.string() })).optional() })
    .nullable()
    .default(null),
  custom: z
    .object({
      sex: z.enum(['male', 'female']),
      age: num,
      heightCm: num,
      weightKg: num,
      targetKg: num,
      weeks: num,
      hoursPerDay: num,
      priority: z.enum(['fat', 'balance', 'muscle']),
      level: z.enum(['beginner', 'intermediate', 'advanced']),
      sports: z.array(z.string().max(20)).max(30),
      where: z.enum(['kr', 'abroad', 'any']),
      rentBudget: num,
    })
    .nullable()
    .default(null),
  // 진행 중인 운동 초안은 기기마다 다르므로 가져오지 않는다.
});

export interface BackupSummary {
  inbody: number;
  logs: number;
  /** 식단을 기록한 날 수 */
  diet: number;
  hasProfile: boolean;
  hasRoutine: boolean;
  exportedAt?: string;
}

export interface ParsedBackup {
  data: UserData;
  summary: BackupSummary;
}

/** 내보낸 파일({ exportedAt, account, data }) 또는 data 객체만 있는 파일을 읽는다. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('JSON 파일이 아닙니다. Minimal PT에서 내보낸 파일을 고르세요.');
  }
  const wrapped = raw && typeof raw === 'object' && 'data' in raw ? (raw as { data: unknown; exportedAt?: unknown }) : null;
  const result = userData.safeParse(wrapped ? wrapped.data : raw);
  if (!result.success) {
    const where = result.error.issues[0]?.path.join('.') || '최상위';
    throw new Error(`Minimal PT 백업 형식이 아닙니다(${where} 항목이 맞지 않음).`);
  }
  const d = result.data;
  if (!d.profile && d.inbody.length === 0 && d.logs.length === 0 && !d.routine && d.diet.length === 0 && d.cardio.length === 0 && !d.custom) throw new Error('파일에 복원할 기록이 없습니다.');
  const data: UserData = { ...emptyData(), ...d, draft: null };
  return {
    data,
    summary: {
      inbody: d.inbody.length,
      logs: d.logs.length,
      diet: d.diet.length,
      hasProfile: !!d.profile,
      hasRoutine: !!d.routine,
      exportedAt: wrapped && typeof wrapped.exportedAt === 'string' ? wrapped.exportedAt : undefined,
    },
  };
}

const byDate = <T extends { date: string }>(list: T[]) => [...list].sort((a, b) => a.date.localeCompare(b.date));

/**
 * 현재 데이터에 백업을 합친다. 인바디·운동 기록은 id 기준으로 합치고(같은 id면 현재 것 유지),
 * 프로필·루틴은 현재 값이 있으면 그대로 둔다.
 * 식단은 날짜 기준(같은 날이 있으면 현재 것 유지), 내 음식·템플릿은 id 기준으로 합치고, 목표는 현재 값을 지킨다.
 */
const unionById = <T extends { id: string }>(a: T[], b: T[]) => [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))];

export function mergeData(current: UserData, incoming: UserData): UserData {
  const union = <T extends { id: string; date: string }>(a: T[], b: T[]) => byDate([...a, ...b.filter((x) => !a.some((y) => y.id === x.id))]);
  return {
    profile: current.profile ?? incoming.profile,
    inbody: union(current.inbody, incoming.inbody),
    routine: current.routine ?? incoming.routine,
    logs: union(current.logs, incoming.logs),
    draft: current.draft,
    dietTargets: current.dietTargets ?? incoming.dietTargets ?? null,
    diet: byDate([...(current.diet ?? []), ...(incoming.diet ?? []).filter((x) => !(current.diet ?? []).some((y) => y.date === x.date))]),
    myFoods: unionById(current.myFoods ?? [], incoming.myFoods ?? []),
    dietTemplates: unionById(current.dietTemplates ?? [], incoming.dietTemplates ?? []),
    cardio: union(current.cardio ?? [], incoming.cardio ?? []),
    custom: current.custom ?? incoming.custom ?? null,
  };
}

export function backupJson(account: { name: string; provider: string }, data: UserData): string {
  return JSON.stringify({ exportedAt: new Date().toISOString(), account, data }, null, 2);
}
