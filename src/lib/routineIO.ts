// 루틴 하나를 직접 쓰거나 주고받는다(P7-M17). 화면은 components/RoutineIO.tsx.
// - 글: "벤치프레스 4x8" 같은 줄을 읽어 종목 DB(exercises.ts)의 종목과 맞춘다. 내보낼 때도 같은 형식으로 쓴다.
// - 파일: 루틴 하나를 담은 JSON. 읽기(zod 검증)는 routineFile.ts 에 두어 열 때만 불러온다.
// 못 찾은 종목은 비슷한 종목을 제안하고, 사용자가 고르거나 뺀다. 종목 DB에 없는 종목은 저장하지 않는다:
// 주간 볼륨·평가·증량 안내·현황·백과가 종목의 근육·종류 정보에 기대기 때문이다(programs.ts toRoutine 과 같은 규칙).
import { SETS_RANGE, clampReps, defaultReps } from './customize';
import { EXERCISES, exerciseById, exerciseName } from './exercises';
import { isoDate, uid } from './format';
import { CARDIO_BY_GOAL } from './programs';
import type { Goal, Routine } from './types';

/** 루틴에 둘 수 있는 운동일 수(루틴 화면과 같다) */
export const MAX_DAYS = 7;
/** 하루에 넣을 수 있는 종목 수 */
export const MAX_PER_DAY = 15;
const DEFAULT_SETS = 3;

// ───────── 종목 이름 맞추기 ─────────

/** 비교용: 소문자, 띄어쓰기·기호 없앰 */
export const normName = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\-_.,'’()[\]/·]+/g, '');

/** 흔히 부르는 다른 이름(영어 이름·줄임말·띄어쓰기 다른 표기). 종목 이름과 id(밑줄 없앤 것)는 따로 맞춘다 */
const ALIASES: Record<string, string[]> = {
  squat: ['스쿼트', '백스쿼트', 'back squat', 'barbell squat', 'bb squat'],
  leg_press: ['레그프레스'],
  goblet_squat: ['고블렛 스쿼트'],
  lunge: ['런지', 'lunges', 'dumbbell lunge', 'db lunge', '워킹 런지', 'walking lunge'],
  bulgarian: ['불가리안', '불가리안 스쿼트', 'bulgarian split squat', 'bss', '스플릿 스쿼트', 'split squat'],
  leg_ext: ['leg extension', '레그익스텐션'],
  deadlift: ['데드', '컨벤셔널 데드리프트', 'conventional deadlift', 'dl', '바벨 데드리프트'],
  rdl: ['romanian deadlift', '루마니안', '루마니안 데드', '루마니아 데드리프트'],
  db_rdl: ['dumbbell rdl', 'dumbbell romanian deadlift', '덤벨 rdl'],
  leg_curl: ['lying leg curl', '라잉 레그 컬', '레그컬'],
  hip_thrust: ['힙 스러스트', '힙스러스트', '바벨 힙 쓰러스트', 'barbell hip thrust'],
  glute_bridge: ['브릿지', '힙 브릿지', 'hip bridge'],
  calf_raise: ['카프레이즈', '스탠딩 카프 레이즈', 'standing calf raise'],
  front_squat: ['프론트 스쿼트'],
  sumo_deadlift: ['스모 데드', '스모데드'],
  back_ext: ['back extension', 'hyperextension', '하이퍼 익스텐션', '하이퍼익스텐션'],
  step_up: ['스텝 업', 'step ups'],
  bench: ['벤치', 'bench press', 'barbell bench press', '바벨 벤치프레스', '플랫 벤치프레스', 'flat bench'],
  incline_db: ['incline dumbbell press', 'incline db press', '인클라인 덤벨 벤치프레스', '인클라인 덤벨'],
  db_press: ['덤벨 벤치프레스', '덤벨 벤치', 'dumbbell bench press', 'db bench press', 'db bench', 'dumbbell press'],
  chest_press: ['체스트프레스', 'machine chest press', '머신 체스트 프레스'],
  pushup: ['푸쉬업', '팔굽혀펴기', 'push up', 'pushups', 'push ups'],
  fly: ['cable fly', '케이블 크로스오버', 'cable crossover', '크로스오버'],
  incline_bench: ['인클라인 벤치프레스', '인클라인 벤치', 'incline bench press', 'incline barbell bench press'],
  ohp: ['overhead press', 'military press', '밀리터리 프레스', '바벨 숄더 프레스', 'barbell shoulder press'],
  db_ohp: ['덤벨 숄더프레스', 'dumbbell shoulder press', 'db shoulder press', 'db ohp'],
  lateral: ['사레레', '사이드 레터럴', '레터럴 레이즈', 'lateral raise', 'side lateral raise', '사이드 레이즈'],
  face_pull: ['페이스풀'],
  rear_fly: ['리어 델트', 'rear delt fly', 'reverse fly', '벤트오버 레터럴 레이즈', '리어 플라이'],
  pullup: ['턱걸이', 'pull up', 'pullups', 'pull ups', '풀 업'],
  chinup: ['chin up', 'chinups', '친 업'],
  lat_pulldown: ['랫풀다운', '렛풀다운', '렛 풀다운', 'lat pulldown', 'lat pull down', 'pulldown'],
  bb_row: ['바벨로우', 'barbell row', 'bent over row', '벤트오버 로우', '벤트 오버 로우', '펜들레이 로우', 'pendlay row'],
  db_row: ['덤벨 로우', '원암 로우', 'dumbbell row', 'one arm row', 'one arm dumbbell row'],
  seated_row: ['시티드 로우', '케이블 로우', 'seated cable row', 'cable row', 'seated row'],
  curl: ['바벨컬', 'barbell curl', '이지바 컬', 'ez bar curl'],
  db_curl: ['덤벨컬', 'dumbbell curl', 'db curl'],
  hammer: ['해머컬', 'hammer curl'],
  close_grip_bench: ['클로즈그립 벤치', '클로즈 그립 벤치프레스', 'close grip bench press', 'close grip bench', 'cgbp'],
  pushdown: ['푸시다운', '푸쉬다운', '케이블 푸쉬다운', 'triceps pushdown', 'tricep pushdown', 'pushdown'],
  skull: ['스컬 크러셔', '스컬크러셔', 'skull crusher', 'skullcrusher', '라잉 익스텐션', 'lying triceps extension'],
  oh_ext: ['오버헤드 익스텐션', '덤벨 오버헤드 트라이셉스 익스텐션', 'overhead triceps extension', 'overhead extension'],
  dips: ['딥스', 'dip', '평행봉'],
  plank: ['플랭크'],
  hanging_raise: ['행잉레그레이즈', 'hanging leg raise', '레그 레이즈', 'leg raise'],
  crunch: ['크런치', 'crunches'],
  db_fly: ['덤벨플라이', 'dumbbell fly', 'db fly'],
  pec_deck: ['펙덱', '펙 덱', 'pec deck', '버터플라이', 'butterfly'],
  decline_bench: ['디클라인 벤치', 'decline bench press'],
  tbar_row: ['티바 로우', '티바로우', 't bar row'],
  chest_row: ['체스트 서포티드 로우', 'chest supported row'],
  inverted_row: ['인버티드로우', '거꾸로 노 젓기'],
  straight_pulldown: ['스트레이트암 풀다운', 'straight arm pulldown'],
  shrug: ['슈러그', 'shrugs', '바벨 슈러그'],
  arnold: ['arnold press'],
  cable_lateral: ['cable lateral raise'],
  landmine_press: ['랜드마인'],
  pike_pushup: ['파이크 푸쉬업', 'pike push up'],
  ext_rotation: ['외회전', 'external rotation'],
  hack_squat: ['핵스쿼트'],
  wall_sit: ['월싯', '벽 앉기'],
  seated_curl: ['seated leg curl', '시티드 레그컬'],
  nordic: ['노르딕 컬', 'nordic curl', 'nordic hamstring curl'],
  good_morning: ['굿 모닝'],
  sl_rdl: ['single leg rdl', '싱글 레그 rdl', '원레그 rdl'],
  kb_swing: ['케틀벨스윙', 'kettlebell swing', '케틀벨'],
  kickback: ['케이블 힙 킥백', 'glute kickback'],
  hip_abduction: ['힙 어브덕션', '어브덕션', 'hip abduction'],
  preacher: ['프리처컬', 'preacher curl'],
  incline_curl: ['인클라인 컬', 'incline curl', 'incline dumbbell curl'],
  cable_curl: ['케이블컬'],
  concentration: ['컨센트레이션컬', 'concentration curl'],
  bench_dip: ['벤치딥스', 'bench dips'],
  diamond_pushup: ['다이아몬드 푸쉬업', 'diamond push up'],
  db_kickback: ['트라이셉스 킥백', 'triceps kickback'],
  seated_calf: ['시티드 카프', 'seated calf raise'],
  side_plank: ['사이드플랭크'],
  dead_bug: ['데드 버그', 'deadbug'],
  ab_wheel: ['앱 휠', '복근 롤러', 'ab rollout', 'ab wheel rollout', '롤아웃'],
  pallof: ['팔로프', 'pallof press'],
  farmer_carry: ['파머스워크', '파머 워크', "farmer's walk", 'farmers walk', 'farmer walk', 'farmer carry'],
};

/** 정규화한 이름 → 종목 id. 종목 이름·id·별칭 모두 */
const INDEX = new Map<string, string>();
for (const ex of EXERCISES) {
  INDEX.set(normName(ex.name), ex.id);
  INDEX.set(normName(ex.id), ex.id);
}
for (const [id, names] of Object.entries(ALIASES)) for (const n of names) if (!INDEX.has(normName(n))) INDEX.set(normName(n), id);
const KEYS = [...INDEX.keys()];

const bigrams = (s: string) => {
  const out: string[] = [];
  for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
  return out.length ? out : [s];
};
/** 두 글자씩 끊어 겹치는 비율(0–1) */
function similarity(a: string, b: string): number {
  const x = bigrams(a);
  const y = bigrams(b);
  const rest = [...y];
  let hit = 0;
  for (const g of x) {
    const k = rest.indexOf(g);
    if (k >= 0) {
      hit++;
      rest.splice(k, 1);
    }
  }
  return (2 * hit) / (x.length + y.length);
}

export interface ExerciseMatch {
  /** 확실히 맞는 종목(이름·id·별칭이 같음). 없으면 null */
  id: string | null;
  /** 비슷한 종목 id, 가까운 순(최대 limit개) */
  suggestions: string[];
}

/** 종목 이름을 DB 종목과 맞춘다. 띄어쓰기·대소문자는 무시한다 */
export function matchExercise(name: string, limit = 3): ExerciseMatch {
  const q = normName(name);
  if (!q) return { id: null, suggestions: [] };
  const exact = INDEX.get(q);
  if (exact) return { id: exact, suggestions: [] };
  const best = new Map<string, number>();
  for (const k of KEYS) {
    let s = similarity(q, k);
    // 한쪽이 다른 쪽을 품으면(예: '바벨 벤치프레스' ⊃ '벤치프레스') 가깝게 본다
    if (k.length >= 2 && (q.includes(k) || k.includes(q))) s = Math.max(s, 0.5 + 0.5 * (Math.min(q.length, k.length) / Math.max(q.length, k.length)));
    const id = INDEX.get(k)!;
    if (s > (best.get(id) ?? 0)) best.set(id, s);
  }
  const suggestions = [...best]
    .filter(([, s]) => s >= 0.34)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id);
  return { id: null, suggestions };
}

// ───────── 들여오는 루틴(확인 전) ─────────

export interface RoutineInputItem {
  /** 화면에서 고른 값을 묶는 키 */
  key: string;
  /** 적힌 그대로의 종목 이름 */
  text: string;
  sets: number;
  /** 적힌 반복 범위. 없으면 종목에 맞는 기본값 */
  reps: [number, number] | null;
  /** 맞춘 종목. null 이면 못 찾음 */
  id: string | null;
  suggestions: string[];
}

export interface RoutineInputDay {
  name: string;
  items: RoutineInputItem[];
}

export interface RoutineInput {
  name: string;
  /** 주당 운동 횟수(운동일 수와 다를 때 의미 있음) */
  perWeek?: number;
  cardio?: { sessions: number; minutes: number };
  days: RoutineInputDay[];
  /** 읽으면서 줄이거나 버린 것 */
  notes: string[];
}

export const DEFAULT_NAME = '내 루틴';

/** 적은 횟수·세트를 정수로, 범위를 lo ≤ hi 로 */
export const repsOf = (a: number, b?: number): [number, number] => {
  const lo = Math.round(a);
  const hi = Math.round(b ?? a);
  return lo <= hi ? [lo, hi] : [hi, lo];
};

const RANGE = String.raw`(\d{1,3})(?:\s*[-~–—]\s*(\d{1,3}))?`;
const UNIT = String.raw`(?:회|초|번|reps?|r|s|sec|secs|초간)?`;
/** 이름 뒤의 처방. 앞에서부터 맞는 형식을 쓴다 */
const PRESCRIPTIONS: { re: RegExp; read: (m: RegExpMatchArray) => { sets: number; reps: [number, number] | null } }[] = [
  // 4x8, 4 x 8-10, 4세트 × 8–10회, 3x30초, 4*8
  { re: new RegExp(String.raw`(\d{1,2})\s*(?:세트|sets?)?\s*[x×X*]\s*${RANGE}\s*${UNIT}$`, 'i'), read: (m) => ({ sets: +m[1]!, reps: repsOf(+m[2]!, m[3] ? +m[3] : undefined) }) },
  // 4세트 8회, 4세트 8-10회
  { re: new RegExp(String.raw`(\d{1,2})\s*(?:세트|sets?)\s*${RANGE}\s*${UNIT}$`, 'i'), read: (m) => ({ sets: +m[1]!, reps: repsOf(+m[2]!, m[3] ? +m[3] : undefined) }) },
  // 8회 4세트, 8-10회 x 4세트
  {
    re: new RegExp(String.raw`${RANGE}\s*(?:회|초|번|reps?)\s*[x×X*]?\s*(\d{1,2})\s*(?:세트|sets?)$`, 'i'),
    read: (m) => ({ sets: +m[3]!, reps: repsOf(+m[1]!, m[2] ? +m[2] : undefined) }),
  },
  // 4세트
  { re: /(\d{1,2})\s*(?:세트|sets?)$/i, read: (m) => ({ sets: +m[1]!, reps: null }) },
];

function readPrescription(s: string): { name: string; sets: number; reps: [number, number] | null } | null {
  for (const p of PRESCRIPTIONS) {
    const m = s.match(p.re);
    if (m && m.index !== undefined) {
      const name = s
        .slice(0, m.index)
        .replace(/[\s:：|=>-]+$/, '')
        .trim();
      if (name) return { name, ...p.read(m) };
    }
  }
  return null;
}

/** "# 루틴: 이름", "# 주 4회 운동", "# 유산소: 주 2회 × 30분" */
function readMeta(line: string, out: RoutineInput) {
  const name = line.match(/^루틴(?:\s*이름)?\s*[:：]\s*(.+)$/);
  if (name) {
    out.name = name[1]!.trim().slice(0, 40);
    return;
  }
  if (line.includes('유산소')) {
    const c = line.match(/(\d+)\s*회\s*[x×X*]\s*(\d+)\s*분/);
    if (c) out.cardio = { sessions: Math.min(7, +c[1]!), minutes: Math.min(90, Math.max(10, +c[2]!)) };
    return;
  }
  const w = line.match(/주\s*(\d+)\s*(?:회|번|일)/);
  if (w) out.perWeek = Math.min(7, Math.max(1, +w[1]!));
}

/** 목록 기호(-, •, 1., 1)) 떼기 */
const stripMarker = (s: string) => s.replace(/^(?:[-*•·▪◦]\s*|\d{1,2}[.)]\s+)/, '').trim();

/**
 * 글로 적은 루틴을 읽는다. 한 줄에 하나씩, 또는 '/'·','·';' 로 이어 써도 된다.
 * - 운동일: "[상체 A]", "## 상체 A", "월 상체A:" 또는 처방 없이 이름만 있는 줄(종목 이름과 같지 않을 때)
 * - 종목: "벤치프레스 4x8", "바벨 로우 4x8-10", "플랭크 3x30초", "랫풀다운 4세트 10회", "스쿼트"(3세트 기본)
 * - 루틴 정보(선택): "# 루틴: 이름", "# 주 4회 운동", "# 유산소: 주 2회 × 30분"
 */
export function parseRoutineText(text: string): RoutineInput {
  const out: RoutineInput = { name: DEFAULT_NAME, days: [], notes: [] };
  let day: RoutineInputDay | null = null;
  let n = 0;
  const openDay = (name: string) => {
    day = { name: name.trim().slice(0, 20) || `${out.days.length + 1}일차`, items: [] };
    out.days.push(day);
  };
  const addItem = (name: string, sets: number, reps: [number, number] | null) => {
    if (!day) openDay('1일차');
    const m = matchExercise(name);
    day!.items.push({ key: `i${n++}`, text: name.slice(0, 40), sets, reps, id: m.id, suggestions: m.suggestions });
  };
  const readPiece = (raw: string, headerOk: boolean) => {
    const s = stripMarker(raw);
    if (!s) return;
    const p = readPrescription(s);
    if (p) return addItem(p.name, p.sets, p.reps);
    if (matchExercise(s).id) return addItem(s, DEFAULT_SETS, null);
    if (headerOk) return openDay(s.replace(/[:：]$/, ''));
    // 이어 쓴 조각 중 처방도 없고 종목도 아닌 것: 못 찾은 종목으로 둔다
    addItem(s, DEFAULT_SETS, null);
  };

  for (const rawLine of text.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line) continue;
    if (/^#(?!#)/.test(line)) {
      readMeta(line.replace(/^#\s*/, ''), out);
      continue;
    }
    if (/^루틴(?:\s*이름)?\s*[:：]/.test(line)) {
      readMeta(line, out);
      continue;
    }
    // [이름] 나머지 · ## 이름
    const bracket = line.match(/^\[([^\]]+)\]\s*(.*)$/);
    const hashes = line.match(/^#{2,}\s*(.+)$/);
    if (bracket) {
      openDay(bracket[1]!);
      line = bracket[2]!;
    } else if (hashes) {
      openDay(hashes[1]!);
      continue;
    } else {
      // "월 상체A: 벤치프레스 4x8, ..." 처럼 앞에 날 이름이 붙은 줄
      const colon = line.match(/^([^:：]{1,20})[:：]\s*(.+)$/);
      if (colon && !readPrescription(colon[1]!) && !matchExercise(colon[1]!).id) {
        openDay(colon[1]!);
        line = colon[2]!;
      }
    }
    const pieces = line.split(/\s*[/,;]\s*/).filter(Boolean);
    // 한 줄에 여러 조각이면 첫 조각만 날 이름이 될 수 있다("월 상체A / 벤치프레스 4x8 / ...")
    pieces.forEach((piece, i) => readPiece(piece, i === 0));
  }
  return finish(out);
}

/** 빈 날을 빼고, 개수 한계를 지킨다 */
export function finish(out: RoutineInput): RoutineInput {
  const empty = out.days.filter((d) => d.items.length === 0);
  let days = out.days.filter((d) => d.items.length > 0);
  if (days.length === 0) throw new Error('종목을 하나도 찾지 못했습니다. "벤치프레스 4x8"처럼 한 줄에 종목 하나씩 적어 주세요.');
  const notes = [...out.notes];
  if (empty.length) notes.push(`종목이 없는 날은 뺐습니다: ${empty.map((d) => d.name).join(', ')}`);
  if (days.length > MAX_DAYS) {
    notes.push(
      `운동일은 ${MAX_DAYS}개까지라 ${days
        .slice(MAX_DAYS)
        .map((d) => d.name)
        .join(', ')}은(는) 뺐습니다.`
    );
    days = days.slice(0, MAX_DAYS);
  }
  days = days.map((d) => {
    if (d.items.length <= MAX_PER_DAY) return d;
    notes.push(`${d.name}은(는) ${MAX_PER_DAY}종목까지만 넣었습니다.`);
    return { ...d, items: d.items.slice(0, MAX_PER_DAY) };
  });
  return { ...out, days, notes };
}

// ───────── 파일(JSON) 내보내기 ─────────

export const ROUTINE_FILE_KIND = 'minimal-pt/routine';

/** 루틴 하나를 파일(JSON)로. 종목은 id와 이름을 함께 적어, 다른 앱 버전에서 id가 없어도 이름으로 맞출 수 있게 한다 */
export function routineToJson(routine: Routine): string {
  return JSON.stringify(
    {
      kind: ROUTINE_FILE_KIND,
      version: 1,
      exportedAt: new Date().toISOString(),
      routine: {
        name: routine.name,
        ...(routine.perWeek ? { perWeek: routine.perWeek } : {}),
        cardio: routine.cardio,
        days: routine.days.map((d) => ({
          name: d.name,
          exercises: d.exercises.map((x) => ({ exerciseId: x.exerciseId, name: exerciseName(x.exerciseId), sets: x.sets, reps: x.reps })),
        })),
      },
    },
    null,
    2
  );
}

// ───────── 확인 후 루틴으로 ─────────

/** 아직 종목을 정하지 않은 줄 */
export const unresolvedItems = (input: RoutineInput): RoutineInputItem[] => input.days.flatMap((d) => d.items.filter((x) => !x.id));

/** 사용자가 정한 값: 종목 id, 또는 'skip'(빼기) */
export type Picks = Record<string, string>;
export const SKIP = 'skip';

/** 못 찾은 종목 중 아직 정하지 않은 개수 */
export const pendingCount = (input: RoutineInput, picks: Picks) => unresolvedItems(input).filter((x) => !picks[x.key]).length;

/**
 * 확인한 입력을 루틴으로 만든다. 못 찾은 종목은 picks 에서 고른 종목으로 바꾸고, 정하지 않았거나 뺀 줄은 넣지 않는다.
 * 세트 수·반복 범위는 루틴 편집기와 같은 한계(customize.ts) 안으로 맞춘다.
 */
export function buildRoutine(input: RoutineInput, picks: Picks, goal: Goal, name = input.name): Routine {
  const days = input.days
    .map((d) => ({
      id: uid(),
      name: d.name,
      exercises: d.items.flatMap((x) => {
        const id = x.id ?? (picks[x.key] && picks[x.key] !== SKIP ? picks[x.key]! : null);
        if (!id || !exerciseById(id)) return [];
        const sets = Math.min(SETS_RANGE[1], Math.max(SETS_RANGE[0], Math.round(x.sets) || DEFAULT_SETS));
        return [{ exerciseId: id, sets, reps: x.reps ? clampReps(id, x.reps) : defaultReps(id) }];
      }),
    }))
    .filter((d) => d.exercises.length > 0);
  if (days.length === 0) throw new Error('넣을 종목이 없습니다. 못 찾은 종목을 골라 주세요.');
  const perWeek = input.perWeek && input.perWeek !== days.length ? input.perWeek : undefined;
  return {
    programId: 'custom',
    name: name.trim().slice(0, 40) || DEFAULT_NAME,
    days,
    cardio: input.cardio ?? { ...CARDIO_BY_GOAL[goal] },
    startedAt: isoDate(),
    ...(perWeek ? { perWeek } : {}),
  };
}

// ───────── 글로 내보내기 ─────────

/** 처방을 글로: 4x8, 4x8-10, 3x30-60초 */
function prescriptionText(id: string, sets: number, [lo, hi]: [number, number]) {
  const range = lo === hi ? `${lo}` : `${lo}-${hi}`;
  return `${sets}x${range}${exerciseById(id)?.timed ? '초' : ''}`;
}

/** 루틴을 붙여 넣기 좋은 글로. parseRoutineText 로 다시 읽으면 같은 루틴이 된다 */
export function routineToText(routine: Routine): string {
  const lines = [`# 루틴: ${routine.name}`];
  if (routine.perWeek) lines.push(`# 주 ${routine.perWeek}회 운동`);
  lines.push(`# 유산소: 주 ${routine.cardio.sessions}회 × ${routine.cardio.minutes}분`);
  for (const d of routine.days) {
    lines.push('', `[${d.name.replace(/[[\]]/g, '')}]`);
    for (const x of d.exercises) lines.push(`${exerciseName(x.exerciseId)} ${prescriptionText(x.exerciseId, x.sets, x.reps)}`);
  }
  return lines.join('\n') + '\n';
}

/** 파일 이름에 쓸 수 있는 글자만 남긴다 */
export function routineFileName(routine: Routine, date = isoDate()): string {
  const slug = routine.name
    .normalize('NFKC')
    .replace(/[\\/:*?"<>|#%]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 30);
  return `minimal-pt-routine-${slug ? `${slug}-` : ''}${date}.json`;
}

/** 입력 예시(빈 칸에 보여 줌) */
export const ROUTINE_TEXT_EXAMPLE = `# 루틴: 상하체 분할
[월 상체]
벤치프레스 4x6-8
바벨 로우 4x8-10
사이드 레터럴 레이즈 3x12-15
[목 하체]
스쿼트 4x5
루마니안 데드리프트 3x8-10
플랭크 3x30-60초`;
