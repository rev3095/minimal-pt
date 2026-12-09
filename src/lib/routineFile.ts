// 루틴 파일 읽기(P7-M17). zod 검증이 들어 있어 루틴 화면에서 파일을 열 때만 불러온다(첫 화면 크기를 지키려고).
// 루틴 파일(routineIO.ts routineToJson)·전체 백업(data.routine)·루틴 객체만 있는 JSON을 받고, JSON이 아니면 글로 읽는다.
import { z } from 'zod';
import { exerciseById } from './exercises';
import { DEFAULT_NAME, finish, matchExercise, parseRoutineText, repsOf, type RoutineInput } from './routineIO';

const num = z.number().finite();
const fileExercise = z.object({ exerciseId: z.string().max(60).optional(), name: z.string().max(60).optional(), sets: num, reps: z.tuple([num, num]) });
const fileRoutine = z.object({
  name: z.string().max(60),
  perWeek: num.optional(),
  cardio: z.object({ sessions: num, minutes: num }).optional(),
  days: z.array(z.object({ name: z.string().max(40), exercises: z.array(fileExercise) })).min(1),
});

/**
 * 파일 내용을 읽는다. JSON이면 루틴 파일·전체 백업(data.routine)·루틴 객체를 받고, JSON이 아니면 글로 읽는다.
 * 형식이 맞지 않으면 한국어 오류를 던진다.
 */
export function parseRoutineFile(text: string): RoutineInput {
  const trimmed = text.replace(/^﻿/, '').trim();
  if (!trimmed.startsWith('{')) return parseRoutineText(trimmed);
  let raw: unknown;
  try {
    raw = JSON.parse(trimmed);
  } catch {
    throw new Error('파일을 읽지 못했습니다. Minimal PT에서 내보낸 루틴 파일(JSON)이나 루틴 글을 고르세요.');
  }
  const has = (o: unknown, k: string): o is Record<string, unknown> => !!o && typeof o === 'object' && k in o;
  const candidate = has(raw, 'routine') ? raw.routine : has(raw, 'data') && has(raw.data, 'routine') ? raw.data.routine : raw;
  if (candidate === null) throw new Error('파일에 루틴이 없습니다.');
  const parsed = fileRoutine.safeParse(candidate);
  if (!parsed.success) {
    const where = parsed.error.issues[0]?.path.join('.') || '최상위';
    throw new Error(`Minimal PT 루틴 형식이 아닙니다(${where} 항목이 맞지 않음).`);
  }
  const r = parsed.data;
  let n = 0;
  const out: RoutineInput = {
    name: r.name.trim().slice(0, 40) || DEFAULT_NAME,
    perWeek: r.perWeek ? Math.min(7, Math.max(1, Math.round(r.perWeek))) : undefined,
    cardio: r.cardio ? { sessions: Math.min(7, Math.max(0, Math.round(r.cardio.sessions))), minutes: Math.min(90, Math.max(10, Math.round(r.cardio.minutes))) } : undefined,
    notes: [],
    days: r.days.map((d, i) => ({
      name: d.name.trim().slice(0, 20) || `${i + 1}일차`,
      items: d.exercises.map((x) => {
        const known = x.exerciseId && exerciseById(x.exerciseId) ? x.exerciseId : null;
        const m = known ? { id: known, suggestions: [] } : matchExercise(x.name ?? x.exerciseId ?? '');
        return {
          key: `i${n++}`,
          text: (x.name ?? x.exerciseId ?? '이름 없음').slice(0, 40),
          sets: x.sets,
          reps: repsOf(x.reps[0], x.reps[1]),
          id: m.id,
          suggestions: m.suggestions,
        };
      }),
    })),
  };
  return finish(out);
}
