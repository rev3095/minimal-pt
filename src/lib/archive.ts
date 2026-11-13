// 해외 공개 루틴(Starting Strength, 5/3/1, PHUL 등)을 앱 프로그램으로 불러온다.
// 데이터: src/data/archive-programs.json (근거·출처·미확인 항목은 docs/research/ROUTINE_REPORT.md)
// 원본 구조는 그대로 두고, 사용자의 목적·경력에 맞춰 부족한 부위를 채우는 보완은 adapt.ts 가 한다.
import data from '../data/archive-programs.json';
import { exerciseById, exerciseName } from './exercises';
import type { Program } from './programs';
import type { Equipment, Goal, Level } from './types';
import { PURPOSE_OF, type Purpose } from './volume';

interface RawProgram {
  id: string;
  name: string;
  author: string;
  sourceUrl: string;
  level: Level[];
  goals: Purpose[];
  daysPerWeek: number;
  equipment: Equipment;
  days: { name: string; rows: [string, number, number, number][] }[];
  progression: string;
  notes: string;
}

const GOALS: Goal[] = ['cut', 'recomp', 'bulk', 'maintain', 'strength'];

/** 프로그램의 주 목적이면 25, 함께 노리는 목적이면 20, 아니면 10 */
function goalFitOf(purposes: Purpose[]): Partial<Record<Goal, number>> {
  return Object.fromEntries(GOALS.map((g) => [g, purposes[0] === PURPOSE_OF[g] ? 25 : purposes.includes(PURPOSE_OF[g]) ? 20 : 10]));
}

/**
 * 카드 한 줄 설명: "스쿼트·벤치프레스·데드리프트 중심, 2개 운동일을 주 3회 돌려 가며."
 * 대표 종목(스쿼트·벤치·데드·프레스)을 나온 순서대로 모으고, 없으면 각 날의 첫 종목을 쓴다.
 */
function summaryOf(p: RawProgram): string {
  const ids = p.days.flatMap((d) => d.rows.map((r) => r[0]));
  const lifts = [...new Set(ids.filter((id) => exerciseById(id)?.lift))];
  const main = (lifts.length ? lifts : [...new Set(p.days.map((d) => d.rows[0]?.[0]).filter((x): x is string => !!x))]).slice(0, 4).map(exerciseName);
  const kind =
    p.days.length === 1
      ? `같은 전신 운동을 주 ${p.daysPerWeek}회`
      : p.days.length !== p.daysPerWeek
        ? `${p.days.length}개 운동일을 주 ${p.daysPerWeek}회 돌려 가며`
        : `주 ${p.daysPerWeek}일 분할`;
  return `${main.join('·')} 중심, ${kind}.`;
}

export const ARCHIVE_PROGRAMS: Program[] = (data.programs as RawProgram[]).map((p) => ({
  id: p.id,
  name: p.name,
  summary: summaryOf(p),
  basis: `${p.author}의 공개 프로그램을 구조만 요약했습니다. ${p.progression}`,
  refs: [],
  daysPerWeek: p.daysPerWeek,
  equipment: p.equipment,
  levels: p.level,
  goalFit: goalFitOf(p.goals),
  days: p.days.map((d) => ({ name: d.name, rows: d.rows })),
  source: 'archive' as const,
  author: p.author,
  sourceUrl: p.sourceUrl,
  progression: p.progression,
  notes: p.notes,
  purposes: p.goals,
}));
