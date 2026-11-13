// 프로그램을 사용자의 목적·경력에 맞게 보완한다(docs/research/volume_rules.md §5).
// - 부족한 부위(주간 세트 < 하한)는 보조 종목을 그 부위를 다루는 날에 더해 채운다.
// - 주 1회만 자극하는 큰 근육은 다른 날에 2세트를 더해 주 2회로 만든다.
// - 넘치는 부위(> 상한)는 고립 종목 세트부터 줄인다. 프로그램의 핵심 복합 종목은 건드리지 않는다(진행 규칙 보존).
// - 한 세션이 24세트를 넘지 않게 한다.
import { countSets } from './evaluate';
import { exerciseById, exerciseName } from './exercises';
import { kindOf } from './effort';
import { MUSCLE_LABEL, MUSCLES } from './format';
import type { Program } from './programs';
import type { Muscle } from './types';
import { isMajor, type VolumePlan } from './volume';

type Row = [string, number, number, number];
type Day = { name: string; rows: Row[] };

/** 부족한 부위를 채울 보조 종목(앞의 것부터 시도) */
const ACCESSORY: Record<Muscle, { gym: string[]; home: string[] }> = {
  chest: { gym: ['incline_db', 'fly'], home: ['pushup', 'db_press'] },
  back: { gym: ['lat_pulldown', 'seated_row'], home: ['db_row'] },
  shoulders: { gym: ['lateral', 'face_pull'], home: ['lateral', 'rear_fly'] },
  quads: { gym: ['leg_press', 'leg_ext'], home: ['goblet_squat', 'bulgarian'] },
  hamstrings: { gym: ['rdl', 'leg_curl'], home: ['db_rdl'] },
  glutes: { gym: ['hip_thrust'], home: ['glute_bridge'] },
  biceps: { gym: ['curl', 'db_curl'], home: ['db_curl', 'hammer'] },
  triceps: { gym: ['pushdown', 'skull'], home: ['oh_ext'] },
  calves: { gym: ['calf_raise'], home: ['calf_raise'] },
  core: { gym: ['hanging_raise', 'plank'], home: ['plank', 'crunch'] },
};

const MAX_SESSION_SETS = 24;

export interface AdaptResult {
  days: Day[];
  /** 사람이 읽는 변경 내역 */
  changes: string[];
  added: number;
  removed: number;
}

const daySets = (d: Day) => d.rows.reduce((a, r) => a + r[1], 0);

/** 그날 이 부위가 받는 유효 세트(주동 1, 협응 0.5) */
function muscleOnDay(d: Day, m: Muscle): number {
  let v = 0;
  for (const [id, sets] of d.rows) {
    const ex = exerciseById(id);
    if (!ex) continue;
    if (ex.primary === m) v += sets;
    else if (ex.secondary.includes(m)) v += sets * 0.5;
  }
  return v;
}

/** 보완한 구성으로 바꾼 프로그램(루틴으로 만들 때 쓴다) */
export function withAdaptation(program: Program, result: AdaptResult): Program {
  return { ...program, name: `${program.name} · 목적 맞춤`, days: result.days };
}

export function adaptProgram(program: Pick<Program, 'days' | 'daysPerWeek'>, plan: VolumePlan, homeOnly: boolean): AdaptResult {
  const days: Day[] = program.days.map((d) => ({ name: d.name, rows: d.rows.map((r) => [...r] as Row) }));
  const perWeek = program.daysPerWeek;
  const weight = perWeek / days.length;
  const presc = plan.prescription;
  const addedBy: Partial<Record<Muscle, Map<string, number>>> = {};
  let added = 0;
  let removed = 0;
  const count = () => countSets({ days: days.map((d) => ({ id: d.name, name: d.name, exercises: d.rows.map(([exerciseId, sets, lo, hi]) => ({ exerciseId, sets, reps: [lo, hi] as [number, number] })) })), perWeek: weight === 1 ? undefined : perWeek });

  const addTo = (day: Day, m: Muscle, sets: number): boolean => {
    const pool = ACCESSORY[m][homeOnly ? 'home' : 'gym'];
    // 이미 그날 있는 보조 종목이면 세트를 늘리고, 없으면 새로 넣는다
    const existing = day.rows.find((r) => pool.includes(r[0]));
    const room = MAX_SESSION_SETS - daySets(day);
    if (room < 2) return false;
    const n = Math.min(sets, room);
    if (existing) existing[1] += n;
    else {
      const id = pool.find((x) => !day.rows.some((r) => r[0] === x)) ?? pool[0]!;
      const reps = kindOf(exerciseById(id)) === 'isolation' ? presc.isolation : presc.compound;
      day.rows.push([id, n, reps[0], reps[1]]);
    }
    const used = existing?.[0] ?? day.rows[day.rows.length - 1]![0];
    const map = (addedBy[m] ??= new Map());
    map.set(used, (map.get(used) ?? 0) + n);
    added += n * weight;
    return true;
  };

  // 1) 부족한 부위 채우기. 그 부위를 이미 다루는 날 → 가장 가벼운 날 순서로, 한 번에 2–3세트씩
  for (const m of MUSCLES) {
    for (let guard = 0; guard < 8; guard++) {
      const { sets } = count();
      const [lo] = plan.targets[m];
      if (sets[m] >= lo) break;
      const need = lo - sets[m];
      const order = [...days].sort((a, b) => Number(muscleOnDay(b, m) > 0) - Number(muscleOnDay(a, m) > 0) || daySets(a) - daySets(b));
      // 같은 날에만 몰지 않도록, 이번에 가장 적게 받은 날을 먼저
      const target = order.find((d) => muscleOnDay(d, m) < 6) ?? order[0]!;
      if (!addTo(target, m, Math.min(3, Math.max(2, Math.ceil(need / weight))))) break;
    }
  }

  // 2) 큰 근육 빈도: 주 2회 미만이면 그 부위를 2세트 미만 받는 날에 2세트 추가
  const noRoom: Muscle[] = [];
  for (const m of MUSCLES.filter(isMajor)) {
    const { freq } = count();
    if (freq[m] >= 2 || days.length < 2) continue;
    const day = [...days].filter((d) => muscleOnDay(d, m) < 2).sort((a, b) => daySets(a) - daySets(b))[0];
    if (!day || !addTo(day, m, 2)) noRoom.push(m);
  }

  // 3) 넘치는 부위: 고립 종목(주동근이 그 부위) 세트를 하나씩 줄인다. 최소 1세트는 남긴다
  for (const m of MUSCLES) {
    for (let guard = 0; guard < 30; guard++) {
      const { sets } = count();
      const [, hi] = plan.targets[m];
      if (sets[m] <= hi) break;
      const cand = days
        .flatMap((d) => d.rows.map((r) => ({ d, r })))
        .filter(({ d, r }) => {
          const ex = exerciseById(r[0]);
          if (!(ex?.primary === m && kindOf(ex) === 'isolation' && r[1] > 1)) return false;
          // 줄여서 그날 큰 근육 자극이 2세트 밑으로 떨어지면(빈도가 깨지면) 줄이지 않는다
          return [ex.primary, ...ex.secondary].every((x) => {
            if (!isMajor(x)) return true;
            const now = muscleOnDay(d, x);
            const after = now - (x === ex.primary ? 1 : 0.5);
            return now < 2 || after >= 2;
          });
        })
        .sort((a, b) => b.r[1] - a.r[1])[0];
      if (!cand) break;
      cand.r[1] -= 1;
      removed += weight;
    }
  }

  // 4) 세션 길이: 하루가 24세트를 넘으면 그날 고립 종목 세트를 많은 것부터 하나씩 줄인다(최소 1세트)
  let trimmedForLength = 0;
  for (const d of days) {
    for (let guard = 0; guard < 40 && daySets(d) > MAX_SESSION_SETS; guard++) {
      const r = d.rows.filter((x) => kindOf(exerciseById(x[0])) === 'isolation' && x[1] > 1).sort((a, b) => b[1] - a[1])[0];
      if (!r) break;
      r[1] -= 1;
      trimmedForLength += weight;
      removed += weight;
    }
  }

  const changes: string[] = [];
  for (const m of MUSCLES) {
    const map = addedBy[m];
    if (!map) continue;
    const parts = [...map].map(([id, n]) => `${exerciseName(id)} ${n}세트`);
    changes.push(`${MUSCLE_LABEL[m]}: ${parts.join(', ')} 추가`);
  }
  if (removed - trimmedForLength > 0) changes.push(`넘치는 부위의 고립 종목을 주 ${Math.round(removed - trimmedForLength)}세트 줄임`);
  if (trimmedForLength > 0) changes.push(`한 세션이 ${MAX_SESSION_SETS}세트를 넘지 않도록 고립 종목을 주 ${Math.round(trimmedForLength)}세트 줄임`);
  if (noRoom.length) changes.push(`${noRoom.map((m) => MUSCLE_LABEL[m]).join(', ')}: 세션이 이미 ${MAX_SESSION_SETS}세트에 가까워 주 2회로 맞추지 못함`);
  return { days, changes, added: Math.round(added), removed: Math.round(removed) };
}
