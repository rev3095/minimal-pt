// 운동 백과(#/wiki). 종목마다 자세 그림·동작 순서·자극 지점·처방·예상 소모 칼로리·강도·난이도를 모은다.
// 처방 숫자는 따로 적지 않고 앱의 규칙(volume.ts PRESCRIPTION·volumePlan, effort.ts restFor·effortText)에서 계산해
// 루틴·기록 화면과 어긋나지 않게 한다. 종목별 내용은 data/wiki/*.ts, 근거는 sources.ts(wikiSources.ts).
import { WIKI_ENTRIES } from '../data/wiki';
import { kindOf, restFor, effortText } from './effort';
import { EXERCISES, exerciseById, type Exercise } from './exercises';
import type { Pose } from './figure';
import { MUSCLE_LABEL } from './format';
import { guideOf } from './guides';
import { ALL_PROGRAMS, type Program } from './programs';
import type { SourceId } from './sources';
import type { Goal, Level, Muscle } from './types';
import { PRESCRIPTION, PURPOSE_LABEL, volumePlan, type Purpose } from './volume';

/**
 * 예상 소모 칼로리에 쓰는 활동 분류. 값은 2024 Adult Compendium of Physical Activities(compendium2024)의 MET.
 * 근력 운동 MET는 세트 사이 휴식을 포함한 운동 시간 전체의 평균이다.
 */
export const METS = {
  /** 02054 근력 운동, 여러 종목 8–15회 */
  weights: { met: 3.5, code: '02054', label: '근력 운동(일반)' },
  /** 02052 스쿼트·데드리프트 */
  heavyLegs: { met: 5.0, code: '02052', label: '스쿼트·데드리프트' },
  /** 02050 파워리프팅·보디빌딩, 격렬 */
  vigorous: { met: 6.0, code: '02050', label: '고중량 근력 운동(격렬)' },
  /** 02056 맨몸 저항 운동, 일반 */
  bodyweight: { met: 3.0, code: '02056', label: '맨몸 저항 운동(일반)' },
  /** 02022 맨몸 체조(푸시업·풀업·런지), 보통 */
  calisthenics: { met: 3.8, code: '02022', label: '맨몸 체조(보통)' },
  /** 02024 크런치·플랭크, 가벼움 */
  coreLight: { met: 2.8, code: '02024', label: '복근·플랭크(가벼움)' },
  /** 02040 케틀벨 서킷, 격렬 */
  kettlebell: { met: 7.5, code: '02040', label: '케틀벨 운동(격렬)' },
} as const;
export type MetKey = keyof typeof METS;

/** 1 = 입문(처음 배워도 안전), 2 = 중급(기본 자세가 잡힌 뒤), 3 = 상급(지도받고 배우기를 권함) */
export type Difficulty = 1 | 2 | 3;
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { 1: '입문', 2: '중급', 3: '상급' };

export interface Variation {
  /** 앱에 있는 종목이면 id(백과 링크) */
  id?: string;
  name: string;
  note?: string;
}

export interface WikiEntry {
  id: string;
  /** 한 줄 소개 */
  summary: string;
  /** 자세 그림. 순서대로 1단계, 2단계… */
  poses: Pose[];
  /** 해부학 이름(한국어). 주동근·협응근·안정근 */
  muscles: { primary: string[]; synergists: string[]; stabilizers: string[] };
  /** 어디에 느낌이 와야 하는지 */
  feel: string;
  breathing: string;
  /** 변형·대체 종목 */
  variations: Variation[];
  /** 세션 배치·볼륨 팁 */
  tips: string[];
  difficulty: Difficulty;
  /** 운동 강도 1–10(앱 기준: 한 세트가 몸 전체에 주는 부담) */
  intensity: number;
  met: MetKey;
  refs: SourceId[];
  /** 시간으로 세는 종목의 권장 시간(초) */
  seconds?: [number, number];
}

export const ENTRIES: Record<string, WikiEntry> = Object.fromEntries(WIKI_ENTRIES.map((x) => [x.id, x]));
export const entryOf = (id: string): WikiEntry | undefined => ENTRIES[id];

// ───────── 근육(카테고리) ─────────

export interface MuscleInfo {
  muscle: Muscle;
  /** 해부: 이 부위를 이루는 근육 */
  anatomy: string[];
  /** 기능: 무슨 움직임을 하는지 */
  functions: string[];
  /** 볼륨·빈도·종목 고르기 팁 */
  tips: string[];
  refs: SourceId[];
}

// ───────── 처방(앱 규칙에서 계산) ─────────

const GOAL_OF: Record<Purpose, Goal> = { strength: 'strength', hypertrophy: 'bulk', fatloss: 'cut', health: 'maintain' };
export const PURPOSES: Purpose[] = ['strength', 'hypertrophy', 'fatloss', 'health'];
const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];

export interface PrescriptionRow {
  purpose: Purpose;
  label: string;
  /** "6–12회" 또는 "20–45초" */
  reps: string;
  rest: string;
  effort: string;
}

const range = ([a, b]: readonly [number, number] | [number, number]) => (a === b ? `${a}` : `${a}–${b}`);

/** 목적별 권장 반복·휴식·강도. 반복은 volume.ts PRESCRIPTION(복합/고립), 휴식·강도는 effort.ts 와 같다 */
export function prescriptionFor(id: string): PrescriptionRow[] {
  const ex = exerciseById(id);
  const kind = kindOf(ex);
  const sec = entryOf(id)?.seconds;
  return PURPOSES.map((purpose) => ({
    purpose,
    label: PURPOSE_LABEL[purpose],
    reps: ex?.timed ? `${range(sec ?? [20, 60])}초` : `${range(PRESCRIPTION[purpose][kind === 'isolation' ? 'isolation' : 'compound'])}회`,
    rest: restFor(id).label,
    effort: effortText(id),
  }));
}

/** 65세 이상 반복 범위(volume.ts 와 같은 Borde 2015 기준) */
export function olderReps(id: string): string | null {
  const ex = exerciseById(id);
  if (!ex || ex.timed) return null;
  const p = volumePlan({ level: 'beginner', goal: 'maintain', age: 70 }).prescription;
  return `${range(kindOf(ex) === 'isolation' ? p.isolation : p.compound)}회`;
}

/** 부위의 주간 세트 범위: 목적 × 경력 (나이 30, 체성분 보정 없음) */
export function weeklySets(muscle: Muscle): { purpose: Purpose; label: string; byLevel: Record<Level, string> }[] {
  return PURPOSES.map((purpose) => ({
    purpose,
    label: PURPOSE_LABEL[purpose],
    byLevel: Object.fromEntries(LEVELS.map((level) => [level, range(volumePlan({ level, goal: GOAL_OF[purpose], age: 30 }).targets[muscle])])) as Record<Level, string>,
  }));
}

/** 한 세트에 드는 시간(초): 동작 약 40초(시간 종목은 권장 상한) */
const workSeconds = (id: string) => (exerciseById(id)?.timed ? (entryOf(id)?.seconds ?? [20, 60])[1] : 40);

export interface CalorieEstimate {
  met: number;
  /** 10분당 kcal */
  per10min: number;
  /** 3세트(휴식 포함) 시간과 kcal */
  minutes: number;
  kcal: number;
}

/**
 * 예상 소모 칼로리. Compendium 공식 kcal/분 = MET × 3.5 × 체중(kg) ÷ 200.
 * 3세트 시간 = 3 × (동작 시간 + 권장 휴식). 실제 소모는 무게·속도·체성분에 따라 크게 다르다.
 */
export function calories(id: string, weightKg: number, sets = 3): CalorieEstimate {
  const met = METS[entryOf(id)?.met ?? 'weights'].met;
  const perMin = (met * 3.5 * weightKg) / 200;
  const minutes = (sets * (workSeconds(id) + restFor(id).seconds)) / 60;
  return { met, per10min: Math.round(perMin * 10), minutes: Math.round(minutes), kcal: Math.round(perMin * minutes) };
}

// ───────── 찾아보기 ─────────

export interface WikiItem {
  ex: Exercise;
  entry: WikiEntry;
}

export const WIKI_ITEMS: WikiItem[] = EXERCISES.flatMap((ex) => {
  const entry = entryOf(ex.id);
  return entry ? [{ ex, entry }] : [];
});

export const itemsOf = (m: Muscle) => WIKI_ITEMS.filter((x) => x.ex.primary === m);

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');

/** 이름·근육·해부 이름·소개에서 찾는다(띄어쓰기 무시) */
export function searchWiki(q: string): WikiItem[] {
  const k = norm(q);
  if (!k) return [];
  return WIKI_ITEMS.filter(({ ex, entry }) => {
    const hay = [ex.name, ex.id, MUSCLE_LABEL[ex.primary], ...ex.secondary.map((m) => MUSCLE_LABEL[m]), ...entry.muscles.primary, ...entry.muscles.synergists, entry.summary, ...entry.variations.map((v) => v.name)].map(norm);
    return hay.some((h) => h.includes(k));
  });
}

/** 동작 순서: 자세 요령(guides.ts)의 준비 + 동작 */
export function stepsOf(id: string): { setup: string[]; moves: string[]; mistakes: string[] } {
  const g = guideOf(id);
  return { setup: g?.setup ?? [], moves: g?.cues ?? [], mistakes: g?.mistakes ?? [] };
}

/** 이 종목이 들어간 프로그램 */
export const programsWith = (id: string): Program[] => ALL_PROGRAMS.filter((p) => p.days.some((d) => d.rows.some((r) => r[0] === id)));

/** 부위별 주간 볼륨 역할: 주동근 1세트, 협응근 0.5세트(docs/research/volume_rules.md) */
export function volumeRole(ex: Exercise): string {
  const syn = ex.secondary.map((m) => MUSCLE_LABEL[m]);
  return `이 종목 1세트는 ${MUSCLE_LABEL[ex.primary]} 주간 볼륨 1세트${syn.length ? `, ${syn.join('·')} 0.5세트` : ''}로 셉니다.`;
}
