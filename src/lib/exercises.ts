import type { Muscle } from './types';

export type Pattern = 'push' | 'pull' | 'legs' | 'core';
export type KeyLift = 'squat' | 'bench' | 'deadlift' | 'ohp';

export interface Exercise {
  id: string;
  name: string;
  primary: Muscle;
  secondary: Muscle[];
  pattern: Pattern;
  /** 덤벨·맨몸으로 집에서 가능한지 */
  home: boolean;
  /** 맨몸 운동(무게 입력이 선택) */
  bodyweight?: boolean;
  /** 횟수 대신 시간(초)으로 세는 종목 */
  timed?: boolean;
  /** 근력 기준 비교에 쓰는 대표 종목 */
  lift?: KeyLift;
}

const e = (
  id: string,
  name: string,
  primary: Muscle,
  secondary: Muscle[],
  pattern: Pattern,
  home = false,
  extra: Partial<Exercise> = {},
): Exercise => ({ id, name, primary, secondary, pattern, home, ...extra });

export const EXERCISES: Exercise[] = [
  // 하체
  e('squat', '바벨 스쿼트', 'quads', ['glutes', 'core'], 'legs', false, { lift: 'squat' }),
  e('leg_press', '레그 프레스', 'quads', ['glutes'], 'legs'),
  e('goblet_squat', '고블릿 스쿼트', 'quads', ['glutes', 'core'], 'legs', true),
  e('lunge', '덤벨 런지', 'quads', ['glutes', 'hamstrings'], 'legs', true),
  e('bulgarian', '불가리안 스플릿 스쿼트', 'quads', ['glutes'], 'legs', true),
  e('leg_ext', '레그 익스텐션', 'quads', [], 'legs'),
  e('deadlift', '데드리프트', 'hamstrings', ['glutes', 'back'], 'legs', false, { lift: 'deadlift' }),
  e('rdl', '루마니안 데드리프트', 'hamstrings', ['glutes'], 'legs'),
  e('db_rdl', '덤벨 루마니안 데드리프트', 'hamstrings', ['glutes'], 'legs', true),
  e('leg_curl', '레그 컬', 'hamstrings', [], 'legs'),
  e('hip_thrust', '힙 쓰러스트', 'glutes', ['hamstrings'], 'legs'),
  e('glute_bridge', '글루트 브릿지', 'glutes', ['hamstrings'], 'legs', true, { bodyweight: true }),
  e('calf_raise', '카프 레이즈', 'calves', [], 'legs', true),
  e('front_squat', '프런트 스쿼트', 'quads', ['glutes', 'core'], 'legs'),
  e('sumo_deadlift', '스모 데드리프트', 'glutes', ['quads', 'hamstrings', 'back'], 'legs'),
  e('power_clean', '파워 클린', 'hamstrings', ['glutes', 'quads', 'back'], 'legs'),
  e('back_ext', '백 익스텐션', 'glutes', ['hamstrings'], 'legs'),
  e('step_up', '스텝업', 'quads', ['glutes', 'hamstrings'], 'legs', true),
  e('chair_stand', '의자 앉았다 일어서기', 'quads', ['glutes'], 'legs', true, { bodyweight: true }),
  e('side_hip_raise', '옆으로 다리 들기', 'glutes', [], 'legs', true),
  e('ankle_knee_ext', '앉아서 무릎 펴기(발목 중량)', 'quads', [], 'legs', true),
  e('standing_knee_curl', '서서 무릎 굽히기(발목 중량)', 'hamstrings', [], 'legs', true),
  // 가슴
  e('bench', '벤치프레스', 'chest', ['triceps', 'shoulders'], 'push', false, { lift: 'bench' }),
  e('incline_db', '인클라인 덤벨 프레스', 'chest', ['shoulders', 'triceps'], 'push'),
  e('db_press', '덤벨 프레스', 'chest', ['triceps', 'shoulders'], 'push', true),
  e('chest_press', '체스트 프레스 머신', 'chest', ['triceps'], 'push'),
  e('pushup', '푸시업', 'chest', ['triceps', 'shoulders'], 'push', true, { bodyweight: true }),
  e('wall_pushup', '벽 푸시업', 'chest', ['triceps', 'shoulders'], 'push', true, { bodyweight: true }),
  e('fly', '케이블 플라이', 'chest', [], 'push'),
  e('incline_bench', '인클라인 바벨 벤치프레스', 'chest', ['shoulders', 'triceps'], 'push'),
  // 어깨
  e('ohp', '오버헤드 프레스', 'shoulders', ['triceps'], 'push', false, { lift: 'ohp' }),
  e('db_ohp', '덤벨 숄더 프레스', 'shoulders', ['triceps'], 'push', true),
  e('lateral', '사이드 레터럴 레이즈', 'shoulders', [], 'push', true),
  e('face_pull', '페이스 풀', 'shoulders', ['back'], 'pull'),
  e('rear_fly', '리어 델트 플라이', 'shoulders', ['back'], 'pull', true),
  // 등
  e('pullup', '풀업', 'back', ['biceps'], 'pull', false, { bodyweight: true }),
  e('chinup', '친업', 'back', ['biceps'], 'pull', false, { bodyweight: true }),
  e('lat_pulldown', '랫 풀다운', 'back', ['biceps'], 'pull'),
  e('bb_row', '바벨 로우', 'back', ['biceps'], 'pull'),
  e('db_row', '원암 덤벨 로우', 'back', ['biceps'], 'pull', true),
  e('seated_row', '시티드 케이블 로우', 'back', ['biceps'], 'pull'),
  // 팔
  e('curl', '바벨 컬', 'biceps', [], 'pull'),
  e('db_curl', '덤벨 컬', 'biceps', [], 'pull', true),
  e('hammer', '해머 컬', 'biceps', [], 'pull', true),
  e('close_grip_bench', '클로즈그립 벤치프레스', 'triceps', ['chest', 'shoulders'], 'push'),
  e('pushdown', '케이블 푸시다운', 'triceps', [], 'push'),
  e('skull', '라잉 트라이셉스 익스텐션', 'triceps', [], 'push'),
  e('oh_ext', '덤벨 오버헤드 익스텐션', 'triceps', [], 'push', true),
  e('dips', '딥스', 'triceps', ['chest'], 'push', false, { bodyweight: true }),
  // 코어
  e('plank', '플랭크', 'core', [], 'core', true, { bodyweight: true, timed: true }),
  e('hanging_raise', '행잉 레그 레이즈', 'core', [], 'core', false, { bodyweight: true }),
  e('crunch', '크런치', 'core', [], 'core', true, { bodyweight: true }),
  e('pelvic_tilt', '골반 기울이기', 'core', ['glutes'], 'core', true, { bodyweight: true }),
  e('bird_dog', '엎드려 팔다리 들기', 'core', ['glutes'], 'core', true, { bodyweight: true }),

  // ── 운동 백과에서 더한 종목(근육별로 고르게). 기존 종목 뒤에 두어 자동 선택 순서를 바꾸지 않는다 ──
  // 가슴
  e('db_fly', '덤벨 플라이', 'chest', [], 'push', true),
  e('pec_deck', '펙 덱 플라이', 'chest', [], 'push'),
  e('decline_bench', '디클라인 벤치프레스', 'chest', ['triceps', 'shoulders'], 'push'),
  // 등
  e('tbar_row', 'T바 로우', 'back', ['biceps'], 'pull'),
  e('chest_row', '체스트 서포티드 덤벨 로우', 'back', ['biceps', 'shoulders'], 'pull', true),
  e('inverted_row', '인버티드 로우', 'back', ['biceps'], 'pull', false, { bodyweight: true }),
  e('straight_pulldown', '스트레이트 암 풀다운', 'back', [], 'pull'),
  e('shrug', '덤벨 슈러그', 'back', [], 'pull', true),
  // 어깨
  e('arnold', '아놀드 프레스', 'shoulders', ['triceps'], 'push', true),
  e('cable_lateral', '케이블 레터럴 레이즈', 'shoulders', [], 'push'),
  e('landmine_press', '랜드마인 프레스', 'shoulders', ['chest', 'triceps'], 'push'),
  e('pike_pushup', '파이크 푸시업', 'shoulders', ['triceps'], 'push', true, { bodyweight: true }),
  e('ext_rotation', '케이블 외회전', 'shoulders', [], 'pull'),
  // 대퇴사두
  e('hack_squat', '핵 스쿼트', 'quads', ['glutes'], 'legs'),
  e('wall_sit', '월 싯', 'quads', [], 'legs', true, { bodyweight: true, timed: true }),
  // 햄스트링
  e('seated_curl', '시티드 레그 컬', 'hamstrings', [], 'legs'),
  e('nordic', '노르딕 햄스트링 컬', 'hamstrings', [], 'legs', true, { bodyweight: true }),
  e('good_morning', '굿모닝', 'hamstrings', ['glutes', 'back'], 'legs'),
  e('sl_rdl', '한 발 루마니안 데드리프트', 'hamstrings', ['glutes', 'core'], 'legs', true),
  // 둔근
  e('kb_swing', '케틀벨 스윙', 'glutes', ['hamstrings', 'core'], 'legs', true),
  e('sl_bridge', '한 발 글루트 브릿지', 'glutes', ['hamstrings'], 'legs', true, { bodyweight: true }),
  e('kickback', '케이블 킥백', 'glutes', [], 'legs'),
  e('hip_abduction', '힙 어브덕션 머신', 'glutes', [], 'legs'),
  // 이두
  e('preacher', '프리처 컬', 'biceps', [], 'pull'),
  e('incline_curl', '인클라인 덤벨 컬', 'biceps', [], 'pull', true),
  e('cable_curl', '케이블 컬', 'biceps', [], 'pull'),
  e('concentration', '컨센트레이션 컬', 'biceps', [], 'pull', true),
  // 삼두
  e('bench_dip', '벤치 딥스', 'triceps', ['chest'], 'push', true, { bodyweight: true }),
  e('diamond_pushup', '다이아몬드 푸시업', 'triceps', ['chest', 'shoulders'], 'push', true, { bodyweight: true }),
  e('cable_oh_ext', '케이블 오버헤드 익스텐션', 'triceps', [], 'push'),
  e('db_kickback', '덤벨 킥백', 'triceps', [], 'push', true),
  // 종아리
  e('seated_calf', '시티드 카프 레이즈', 'calves', [], 'legs'),
  e('single_calf', '한 발 카프 레이즈', 'calves', [], 'legs', true),
  e('press_calf', '레그 프레스 카프 레이즈', 'calves', [], 'legs'),
  // 코어
  e('side_plank', '사이드 플랭크', 'core', [], 'core', true, { bodyweight: true, timed: true }),
  e('dead_bug', '데드버그', 'core', [], 'core', true, { bodyweight: true }),
  e('ab_wheel', '앱 롤아웃', 'core', ['back'], 'core', true, { bodyweight: true }),
  e('pallof', '팔로프 프레스', 'core', [], 'core'),
  e('cable_crunch', '케이블 크런치', 'core', [], 'core'),
  e('farmer_carry', '파머스 워크', 'core', ['back'], 'core', true, { timed: true }),
];

const BY_ID = new Map(EXERCISES.map((x) => [x.id, x]));

export const exerciseById = (id: string): Exercise | undefined => BY_ID.get(id);
export const exerciseName = (id: string) => BY_ID.get(id)?.name ?? id;

/** "3세트 × 6–10회" 같은 처방 표기 */
export function prescription(exerciseId: string, sets: number, reps: [number, number]): string {
  const unit = BY_ID.get(exerciseId)?.timed ? '초' : '회';
  const range = reps[0] === reps[1] ? `${reps[0]}` : `${reps[0]}–${reps[1]}`;
  return `${sets}세트 × ${range}${unit}`;
}
