// 프로그램 라이브러리와 추천. 인바디 분석 결과(목표·체지방·근육 수준)와
// 프로필(경력·주당 가능 일수·장비)로 점수를 매겨 고른다.
import type { BodyAnalysis } from './body';
import { ageOf } from './body';
import { exerciseById } from './exercises';
import { GOAL_LABEL, isoDate, uid } from './format';
import type { Equipment, Goal, Level, Profile, Routine, RoutineDay } from './types';

type Row = [exerciseId: string, sets: number, repMin: number, repMax: number];

export interface Program {
  id: string;
  name: string;
  summary: string;
  daysPerWeek: number;
  equipment: Equipment;
  levels: Level[];
  /** 목표별 적합도 0–25 */
  goalFit: Record<Goal, number>;
  /** 머신·덤벨 위주라 관절 부담이 적고 배우기 쉬움 */
  jointFriendly?: boolean;
  days: { name: string; rows: Row[] }[];
}

export const PROGRAMS: Program[] = [
  {
    id: 'minimal2',
    name: '미니멀 전신 2일',
    summary: '주 2회, 복합 운동 위주로 꼭 필요한 것만.',
    daysPerWeek: 2,
    equipment: 'gym',
    levels: ['beginner', 'intermediate'],
    goalFit: { cut: 15, recomp: 15, bulk: 10, maintain: 25 },
    days: [
      {
        name: '전신 A',
        rows: [
          ['squat', 3, 6, 10],
          ['bench', 3, 6, 10],
          ['lat_pulldown', 3, 8, 12],
          ['rdl', 3, 8, 12],
          ['db_ohp', 2, 8, 12],
          ['plank', 2, 30, 60],
        ],
      },
      {
        name: '전신 B',
        rows: [
          ['deadlift', 3, 5, 8],
          ['incline_db', 3, 8, 12],
          ['seated_row', 3, 8, 12],
          ['leg_press', 3, 10, 15],
          ['lateral', 2, 12, 15],
          ['curl', 2, 10, 15],
        ],
      },
    ],
  },
  {
    id: 'full3',
    name: '전신 3일',
    summary: '모든 부위를 주 2–3회 자극. 입문자에게 가장 효율적.',
    daysPerWeek: 3,
    equipment: 'gym',
    levels: ['beginner', 'intermediate'],
    goalFit: { cut: 18, recomp: 25, bulk: 20, maintain: 20 },
    days: [
      {
        name: '전신 A',
        rows: [
          ['squat', 3, 6, 10],
          ['bench', 4, 6, 10],
          ['bb_row', 3, 8, 12],
          ['leg_curl', 2, 10, 15],
          ['lateral', 2, 12, 15],
          ['plank', 3, 30, 60],
        ],
      },
      {
        name: '전신 B',
        rows: [
          ['deadlift', 3, 5, 8],
          ['ohp', 3, 6, 10],
          ['lat_pulldown', 3, 8, 12],
          ['leg_press', 3, 10, 15],
          ['curl', 2, 10, 15],
          ['chest_press', 3, 10, 15],
        ],
      },
      {
        name: '전신 C',
        rows: [
          ['squat', 3, 8, 12],
          ['incline_db', 3, 8, 12],
          ['seated_row', 3, 8, 12],
          ['rdl', 3, 8, 12],
          ['face_pull', 2, 12, 15],
          ['hanging_raise', 3, 8, 15],
        ],
      },
    ],
  },
  {
    id: 'cut3',
    name: '체지방 감량 전신 3일',
    summary: '머신·덤벨 중심 전신 운동 + 유산소. 관절 부담이 적습니다.',
    daysPerWeek: 3,
    equipment: 'gym',
    levels: ['beginner', 'intermediate'],
    goalFit: { cut: 25, recomp: 16, bulk: 4, maintain: 12 },
    jointFriendly: true,
    days: [
      {
        name: '전신 A',
        rows: [
          ['leg_press', 3, 10, 15],
          ['chest_press', 3, 10, 15],
          ['lat_pulldown', 3, 10, 15],
          ['db_rdl', 3, 10, 15],
          ['db_ohp', 2, 10, 15],
          ['plank', 3, 30, 60],
        ],
      },
      {
        name: '전신 B',
        rows: [
          ['goblet_squat', 3, 10, 15],
          ['incline_db', 3, 10, 15],
          ['seated_row', 3, 10, 15],
          ['leg_curl', 3, 10, 15],
          ['lateral', 2, 12, 15],
          ['crunch', 3, 12, 20],
        ],
      },
      {
        name: '전신 C',
        rows: [
          ['leg_press', 3, 10, 15],
          ['db_press', 3, 10, 15],
          ['db_row', 3, 10, 15],
          ['hip_thrust', 3, 10, 15],
          ['face_pull', 2, 12, 15],
          ['plank', 3, 30, 60],
        ],
      },
    ],
  },
  {
    id: 'ul4',
    name: '상·하체 4일',
    summary: '상체 2일·하체 2일. 부위당 주 2회, 볼륨과 회복의 균형.',
    daysPerWeek: 4,
    equipment: 'gym',
    levels: ['beginner', 'intermediate', 'advanced'],
    goalFit: { cut: 20, recomp: 25, bulk: 25, maintain: 20 },
    days: [
      {
        name: '상체 A',
        rows: [
          ['bench', 4, 6, 10],
          ['bb_row', 4, 6, 10],
          ['db_ohp', 3, 8, 12],
          ['lat_pulldown', 3, 8, 12],
          ['lateral', 3, 12, 15],
          ['pushdown', 3, 10, 15],
          ['curl', 3, 10, 15],
        ],
      },
      {
        name: '하체 A',
        rows: [
          ['squat', 4, 6, 10],
          ['rdl', 3, 8, 12],
          ['leg_press', 3, 10, 15],
          ['leg_curl', 3, 10, 15],
          ['calf_raise', 3, 10, 15],
          ['plank', 3, 30, 60],
        ],
      },
      {
        name: '상체 B',
        rows: [
          ['incline_db', 4, 8, 12],
          ['pullup', 3, 6, 10],
          ['ohp', 3, 6, 10],
          ['seated_row', 3, 8, 12],
          ['fly', 3, 12, 15],
          ['face_pull', 3, 12, 15],
          ['hammer', 2, 10, 15],
          ['skull', 2, 10, 15],
        ],
      },
      {
        name: '하체 B',
        rows: [
          ['deadlift', 3, 5, 8],
          ['bulgarian', 3, 8, 12],
          ['leg_ext', 3, 12, 15],
          ['hip_thrust', 3, 8, 12],
          ['calf_raise', 3, 10, 15],
          ['hanging_raise', 3, 8, 15],
        ],
      },
    ],
  },
  {
    id: 'pplul5',
    name: 'PPL + 상·하체 5일',
    summary: '밀기·당기기·하체에 상·하체를 더해 부위당 주 2회.',
    daysPerWeek: 5,
    equipment: 'gym',
    levels: ['intermediate', 'advanced'],
    goalFit: { cut: 14, recomp: 20, bulk: 25, maintain: 18 },
    days: [
      {
        name: '밀기',
        rows: [
          ['bench', 4, 6, 10],
          ['incline_db', 3, 8, 12],
          ['db_ohp', 3, 8, 12],
          ['lateral', 3, 12, 15],
          ['pushdown', 3, 10, 15],
        ],
      },
      {
        name: '당기기',
        rows: [
          ['pullup', 4, 6, 10],
          ['bb_row', 3, 6, 10],
          ['face_pull', 3, 12, 15],
          ['curl', 3, 10, 15],
          ['hammer', 2, 10, 15],
        ],
      },
      {
        name: '하체',
        rows: [
          ['squat', 4, 6, 10],
          ['rdl', 3, 8, 12],
          ['leg_press', 3, 10, 15],
          ['leg_curl', 3, 10, 15],
          ['calf_raise', 4, 10, 15],
        ],
      },
      {
        name: '상체',
        rows: [
          ['chest_press', 3, 8, 12],
          ['lat_pulldown', 3, 8, 12],
          ['db_row', 3, 8, 12],
          ['fly', 2, 12, 15],
          ['lateral', 3, 12, 15],
          ['skull', 3, 10, 15],
        ],
      },
      {
        name: '하체 + 코어',
        rows: [
          ['deadlift', 3, 5, 8],
          ['bulgarian', 3, 8, 12],
          ['leg_ext', 3, 12, 15],
          ['hip_thrust', 3, 8, 12],
          ['calf_raise', 2, 10, 15],
          ['hanging_raise', 3, 8, 15],
        ],
      },
    ],
  },
  {
    id: 'ppl6',
    name: 'PPL 6일',
    summary: '밀기·당기기·하체를 주 2바퀴. 볼륨이 가장 높습니다.',
    daysPerWeek: 6,
    equipment: 'gym',
    levels: ['advanced'],
    goalFit: { cut: 10, recomp: 16, bulk: 25, maintain: 16 },
    days: [
      {
        name: '밀기 A',
        rows: [
          ['bench', 4, 5, 8],
          ['db_ohp', 3, 8, 12],
          ['incline_db', 3, 8, 12],
          ['lateral', 3, 12, 15],
          ['pushdown', 3, 10, 15],
        ],
      },
      {
        name: '당기기 A',
        rows: [
          ['deadlift', 3, 5, 8],
          ['pullup', 4, 6, 10],
          ['seated_row', 3, 8, 12],
          ['face_pull', 2, 12, 15],
          ['curl', 3, 10, 15],
        ],
      },
      {
        name: '하체 A',
        rows: [
          ['squat', 4, 5, 8],
          ['rdl', 3, 8, 12],
          ['leg_press', 3, 10, 15],
          ['leg_curl', 3, 10, 15],
          ['calf_raise', 4, 10, 15],
        ],
      },
      {
        name: '밀기 B',
        rows: [
          ['ohp', 3, 6, 10],
          ['incline_db', 3, 8, 12],
          ['fly', 3, 12, 15],
          ['lateral', 2, 12, 15],
          ['skull', 3, 10, 15],
        ],
      },
      {
        name: '당기기 B',
        rows: [
          ['bb_row', 3, 6, 10],
          ['lat_pulldown', 3, 8, 12],
          ['db_row', 3, 8, 12],
          ['rear_fly', 2, 12, 15],
          ['hammer', 3, 10, 15],
        ],
      },
      {
        name: '하체 B',
        rows: [
          ['bulgarian', 3, 8, 12],
          ['hip_thrust', 4, 8, 12],
          ['leg_ext', 3, 12, 15],
          ['leg_curl', 3, 10, 15],
          ['hanging_raise', 3, 8, 15],
        ],
      },
    ],
  },
  {
    id: 'home3',
    name: '홈트 전신 3일',
    summary: '덤벨과 맨몸만으로 하는 전신 루틴.',
    daysPerWeek: 3,
    equipment: 'home',
    levels: ['beginner', 'intermediate'],
    goalFit: { cut: 22, recomp: 22, bulk: 15, maintain: 20 },
    jointFriendly: true,
    days: [
      {
        name: '전신 A',
        rows: [
          ['goblet_squat', 4, 10, 15],
          ['pushup', 4, 8, 15],
          ['db_row', 4, 8, 12],
          ['db_rdl', 3, 10, 15],
          ['lateral', 2, 12, 15],
          ['plank', 3, 30, 60],
        ],
      },
      {
        name: '전신 B',
        rows: [
          ['bulgarian', 3, 8, 12],
          ['db_ohp', 3, 8, 12],
          ['rear_fly', 3, 12, 15],
          ['glute_bridge', 3, 12, 20],
          ['db_curl', 3, 10, 15],
          ['oh_ext', 3, 10, 15],
          ['crunch', 3, 12, 20],
        ],
      },
      {
        name: '전신 C',
        rows: [
          ['lunge', 3, 10, 12],
          ['db_press', 4, 8, 12],
          ['db_row', 4, 8, 12],
          ['db_rdl', 3, 10, 15],
          ['hammer', 2, 10, 15],
          ['calf_raise', 3, 12, 20],
        ],
      },
    ],
  },
  {
    id: 'home4',
    name: '홈트 상·하체 4일',
    summary: '덤벨로 상체·하체를 나눠 주 2회씩.',
    daysPerWeek: 4,
    equipment: 'home',
    levels: ['intermediate', 'advanced'],
    goalFit: { cut: 20, recomp: 24, bulk: 20, maintain: 20 },
    days: [
      {
        name: '상체 A',
        rows: [
          ['db_press', 4, 8, 12],
          ['db_row', 4, 8, 12],
          ['db_ohp', 3, 8, 12],
          ['db_curl', 3, 10, 15],
          ['oh_ext', 3, 10, 15],
        ],
      },
      {
        name: '하체 A',
        rows: [
          ['goblet_squat', 4, 10, 15],
          ['db_rdl', 4, 10, 15],
          ['lunge', 3, 10, 12],
          ['calf_raise', 3, 12, 20],
          ['plank', 3, 30, 60],
        ],
      },
      {
        name: '상체 B',
        rows: [
          ['pushup', 4, 8, 15],
          ['db_press', 3, 8, 12],
          ['db_row', 5, 8, 12],
          ['lateral', 3, 12, 15],
          ['rear_fly', 3, 12, 15],
          ['hammer', 3, 10, 15],
        ],
      },
      {
        name: '하체 B',
        rows: [
          ['bulgarian', 4, 8, 12],
          ['glute_bridge', 4, 12, 20],
          ['db_rdl', 3, 10, 15],
          ['calf_raise', 3, 12, 20],
          ['crunch', 3, 12, 20],
        ],
      },
    ],
  },
];

export const programById = (id: string) => PROGRAMS.find((p) => p.id === id);

export const CARDIO_BY_GOAL: Record<Goal, { sessions: number; minutes: number }> = {
  cut: { sessions: 3, minutes: 30 },
  recomp: { sessions: 2, minutes: 20 },
  bulk: { sessions: 1, minutes: 20 },
  maintain: { sessions: 2, minutes: 20 },
};

export function toRoutine(program: Program, goal: Goal): Routine {
  const days: RoutineDay[] = program.days.map((d) => ({
    id: uid(),
    name: d.name,
    exercises: d.rows
      .filter(([id]) => exerciseById(id))
      .map(([exerciseId, sets, lo, hi]) => ({ exerciseId, sets, reps: [lo, hi] as [number, number] })),
  }));
  return { programId: program.id, name: program.name, days, cardio: { ...CARDIO_BY_GOAL[goal] }, startedAt: isoDate() };
}

export interface Recommendation {
  program: Program;
  score: number;
  reasons: string[];
  cautions: string[];
}

const LEVEL_ORDER: Level[] = ['beginner', 'intermediate', 'advanced'];

export function recommendPrograms(profile: Profile, analysis: BodyAnalysis): Recommendation[] {
  const age = ageOf(profile);
  const goal = analysis.goal;

  return PROGRAMS.filter((p) => p.equipment === profile.equipment)
    .map((program) => {
      let score = 0;
      const reasons: string[] = [];
      const cautions: string[] = [];

      const diff = program.daysPerWeek - profile.daysPerWeek;
      if (diff === 0) {
        score += 35;
        reasons.push(`주 ${profile.daysPerWeek}일 일정에 정확히 맞습니다.`);
      } else if (diff === -1) {
        score += 20;
        reasons.push(`주 ${program.daysPerWeek}일이라 하루 여유가 남습니다.`);
      } else if (diff === 1) {
        score += 8;
        cautions.push(`주 ${program.daysPerWeek}일이 필요해 계획보다 하루 더 운동해야 합니다.`);
      } else if (diff < -1) {
        score += 5;
        cautions.push(`가능한 일수(주 ${profile.daysPerWeek}일)보다 훈련 빈도가 낮습니다.`);
      } else {
        score -= 25;
        cautions.push(`주 ${program.daysPerWeek}일은 현재 일정으로 소화하기 어렵습니다.`);
      }

      if (program.levels.includes(profile.level)) {
        score += 25;
      } else {
        const gap = Math.min(...program.levels.map((l) => Math.abs(LEVEL_ORDER.indexOf(l) - LEVEL_ORDER.indexOf(profile.level))));
        score -= gap * 15;
        const tooHard = LEVEL_ORDER.indexOf(program.levels[0]!) > LEVEL_ORDER.indexOf(profile.level);
        cautions.push(tooHard ? '현재 경력에는 볼륨이 과할 수 있습니다.' : '현재 경력에는 자극이 부족할 수 있습니다.');
      }

      const fit = program.goalFit[goal];
      score += fit;
      if (fit >= 22) reasons.push(`목표(${GOAL_LABEL[goal]})에 잘 맞는 구성입니다.`);

      if (program.jointFriendly && (analysis.fatLevel === 'obese' || analysis.bmi >= 30)) {
        score += 10;
        reasons.push('체중 부담이 큰 지금은 머신·덤벨 위주가 관절에 안전합니다.');
      }
      const perMuscleFreq = program.daysPerWeek >= 4 || program.id.startsWith('full') || program.id === 'cut3' || program.id === 'home3';
      if (analysis.muscleLevel === 'low' && perMuscleFreq) {
        score += 8;
        reasons.push('근육이 부족한 체형이라 부위당 주 2회 이상 자극이 유리합니다.');
      }
      if (age >= 50 && program.daysPerWeek >= 5) {
        score -= 10;
        cautions.push('50대 이상은 회복 시간을 고려해 주 4일 이하를 권합니다.');
      }
      if (goal === 'cut' && program.daysPerWeek >= 5) {
        cautions.push('감량 중에는 회복력이 떨어지므로 세트 수를 10–20% 줄여 시작하세요.');
      }

      return { program, score, reasons, cautions };
    })
    .sort((a, b) => b.score - a.score);
}
