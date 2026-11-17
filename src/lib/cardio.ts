// 가이드 › 유산소·HIIT. 30분 세션 예시, 체중 기준 예상 칼로리, 심박수 구간, 세션 진행 타이머(순수 함수).
// MET 값은 2024 Adult Compendium(compendium2024)의 코드 그대로이고, 칼로리는 운동 백과와 같은 공식
// kcal/분 = MET × 3.5 × 체중 ÷ 200 을 쓴다. 조사 요약은 docs/research/CARDIO_HIIT.md.
import type { SourceId } from './sources';
import type { CardioLog } from './types';

/** 2024 Compendium MET. code 는 확인용 */
export const CARDIO_METS = {
  stretch: { met: 2.3, code: '02101', label: '가벼운 스트레칭' },
  walkEasy: { met: 3.8, code: '17190', label: '걷기(보통, 시속 4.5–5.5km)' },
  walkBrisk: { met: 4.8, code: '17200', label: '빠르게 걷기(시속 5.6–6.3km)' },
  walkFast: { met: 5.5, code: '17220', label: '아주 빠르게 걷기(시속 6.4–7.1km)' },
  walkHill: { met: 7.0, code: '17035', label: '오르막 걷기(경사 6–10%)' },
  marchInPlace: { met: 4.8, code: '12025', label: '제자리 걷기·뛰기' },
  jog: { met: 7.5, code: '12020', label: '조깅(편한 속도)' },
  run10: { met: 9.3, code: '12050', label: '달리기(시속 약 10km)' },
  bikeEasy: { met: 4.0, code: '01214', label: '실내 자전거 50W(가벼움)' },
  bikeLight: { met: 5.0, code: '01216', label: '실내 자전거 60W(가벼움–보통)' },
  bikeModerate: { met: 6.8, code: '01224', label: '실내 자전거 101–125W(보통–힘듦)' },
  bikeHard: { met: 8.0, code: '01228', label: '실내 자전거 126–150W(힘듦)' },
  bikeVigorous: { met: 10.3, code: '01232', label: '실내 자전거 151–199W(격렬)' },
  rowVigorous: { met: 7.5, code: '02072', label: '로잉머신 100–149W(격렬)' },
  ellipticalVigorous: { met: 9.0, code: '02049', label: '일립티컬(격렬)' },
  stair: { met: 9.3, code: '02065', label: '천국의 계단(스텝밀)' },
  circuitModerate: { met: 5.0, code: '02035', label: '서킷 운동(보통)' },
  circuitVigorous: { met: 7.5, code: '02040', label: '서킷 운동(격렬, 쉬는 시간 짧게)' },
  hiitVigorous: { met: 11.0, code: '02214', label: 'HIIT(버피·마운틴 클라이머·점프 스쿼트, 타바타)' },
} as const;
export type CardioMet = keyof typeof CARDIO_METS;

export const kcalPerMin = (met: number, kg: number) => (met * 3.5 * kg) / 200;

export type StepKind = 'warmup' | 'work' | 'easy' | 'cooldown';

export interface Step {
  kind: StepKind;
  label: string;
  seconds: number;
  met: CardioMet;
  /** 이 구간에서 할 것(강도 기준 포함) */
  cue?: string;
}

export type CardioLevel = 'beginner' | 'intermediate';
export type CardioPlace = 'gym' | 'home' | 'outdoor';

export interface CardioSession {
  id: string;
  name: string;
  level: CardioLevel;
  place: CardioPlace;
  /** 어떤 방식인지 한 줄 */
  summary: string;
  /** 누구에게 맞는지 */
  forWho: string;
  /** 강도 기준(운동 자각도·말하기) */
  intensity: string;
  steps: Step[];
  tips: string[];
  refs: SourceId[];
}

const min = (m: number) => Math.round(m * 60);
const step = (kind: StepKind, label: string, minutes: number, met: CardioMet, cue?: string): Step => ({ kind, label, seconds: min(minutes), met, cue });

/** 같은 묶음을 n번 반복. 이름 뒤에 "(i/n)"을 붙인다 */
function rounds(n: number, block: Step[], restBetween?: Step): Step[] {
  const out: Step[] = [];
  for (let i = 1; i <= n; i++) {
    for (const s of block) out.push({ ...s, label: `${s.label} (${i}/${n})` });
    if (restBetween && i < n) out.push({ ...restBetween });
  }
  return out;
}

const CIRCUIT_TRANSITION = 15 / 60;

export const CARDIO_SESSIONS: CardioSession[] = [
  {
    id: 'walk-intervals',
    name: '걷기 인터벌 30분',
    level: 'beginner',
    place: 'outdoor',
    summary: '빠르게 걷기 2분 ↔ 보통 걷기 3분 × 4. 뛰지 않습니다.',
    forWho: '운동을 처음 시작하거나 체중이 많이 나가 무릎·발목이 걱정될 때. 러닝머신이나 평지에서.',
    intensity: '빠른 구간은 "숨이 차서 노래는 못 하지만 짧게 말은 되는" 정도(힘듦 10점 중 5–6).',
    steps: [
      step('warmup', '편하게 걷기', 5, 'walkEasy', '어깨 힘을 빼고 보폭을 평소대로. 점점 속도를 올립니다.'),
      ...rounds(4, [
        step('work', '빠르게 걷기', 2, 'walkFast', '팔을 앞뒤로 크게 흔들고 보폭을 조금 짧고 빠르게. 러닝머신이면 경사 1–3%.'),
        step('easy', '보통 걷기', 3, 'walkEasy', '숨을 고르며 계속 걷습니다. 멈추지 않습니다.'),
      ]),
      step('cooldown', '천천히 걷기', 3, 'walkEasy', '속도를 서서히 낮춥니다.'),
      step('cooldown', '종아리·허벅지 스트레칭', 2, 'stretch', '벽을 짚고 종아리, 한쪽 발 잡고 허벅지 앞쪽을 20–30초씩.'),
    ],
    tips: ['처음 2주는 주 3회, 익숙해지면 빠른 구간을 3분으로 늘리고 보통 구간을 2분으로 줄입니다.', '편한 운동화와 평평한 길을 고르세요. 무릎이 아프면 경사를 0으로 하세요.'],
    refs: ['garber2011', 'who2020', 'compendium2024'],
  },
  {
    id: 'bike-intervals',
    name: '실내 자전거 인터벌 30분',
    level: 'beginner',
    place: 'gym',
    summary: '1분 조금 세게 ↔ 1분 30초 가볍게 × 8. 체중이 실리지 않아 관절 부담이 가장 적습니다.',
    forWho: '체중이 많이 나가거나 무릎·허리가 불편할 때. 헬스장 실내 자전거(등받이형도 좋음).',
    intensity: '세게 구간은 힘듦 10점 중 6–7(말이 끊길 정도), 가볍게 구간은 3–4(대화 가능).',
    steps: [
      step('warmup', '가볍게 페달', 5, 'bikeEasy', '안장 높이: 페달이 가장 아래일 때 무릎이 살짝 굽는 정도. 부하는 낮게.'),
      ...rounds(8, [
        step('work', '조금 세게', 1, 'bikeModerate', '부하를 2–3단계 올리거나 회전을 빠르게. 엉덩이는 안장에 붙인 채로.'),
        step('easy', '가볍게', 1.5, 'bikeLight', '부하를 원래대로. 숨을 고릅니다.'),
      ]),
      step('cooldown', '아주 가볍게 페달', 3, 'bikeEasy'),
      step('cooldown', '스트레칭', 2, 'stretch', '엉덩이·허벅지 앞뒤·종아리를 20–30초씩.'),
    ],
    tips: ['익숙해지면 세게 구간 부하를 한 단계씩 올리고, 가볍게 구간을 1분으로 줄입니다.', '심박계가 있으면 세게 구간이 최대 심박수의 77% 안팎에 닿는지 봅니다.'],
    refs: ['garber2011', 'wewege2017', 'compendium2024'],
  },
  {
    id: 'home-low-impact',
    name: '집 저충격 서킷 30분',
    level: 'beginner',
    place: 'home',
    summary: '점프 없이 5동작 × 4바퀴. 40초 하고 15초 쉬며 다음 동작으로.',
    forWho: '집에서, 층간 소음과 관절 충격 없이. 의자 하나와 벽만 있으면 됩니다.',
    intensity: '40초 동안 힘듦 10점 중 5–6. 자세가 무너지면 속도를 줄이고 쉬어도 됩니다.',
    steps: [
      step('warmup', '제자리 걷기 + 팔 돌리기', 4, 'marchInPlace', '무릎을 천천히 올리며 팔을 크게 돌립니다.'),
      ...rounds(
        4,
        [
          step('work', '의자 스쿼트', 40 / 60, 'circuitModerate', '의자 앞에 서서 엉덩이를 뒤로 빼며 앉았다 바로 일어납니다. 무릎은 발끝 방향.'),
          step('easy', '다음 동작 준비', CIRCUIT_TRANSITION, 'circuitModerate'),
          step('work', '벽 팔굽혀펴기', 40 / 60, 'circuitModerate', '벽에서 한 걸음 떨어져 손을 어깨 높이에. 몸을 일자로 유지.'),
          step('easy', '다음 동작 준비', CIRCUIT_TRANSITION, 'circuitModerate'),
          step('work', '빠르게 제자리 걷기', 40 / 60, 'circuitModerate', '무릎을 엉덩이 높이 가까이 올리고 팔을 힘차게 흔듭니다.'),
          step('easy', '다음 동작 준비', CIRCUIT_TRANSITION, 'circuitModerate'),
          step('work', '뒤로 한 발 런지(번갈아)', 40 / 60, 'circuitModerate', '의자나 벽을 짚어도 됩니다. 앞 무릎이 안으로 모이지 않게.'),
          step('easy', '다음 동작 준비', CIRCUIT_TRANSITION, 'circuitModerate'),
          step('work', '서서 팔 뻗기 + 옆으로 걷기', 40 / 60, 'circuitModerate', '옆으로 두 걸음씩 오가며 팔을 위로 번갈아 뻗습니다.'),
        ],
        step('easy', '물 마시고 숨 고르기', 1, 'walkEasy', '천천히 걸으며 쉽니다.')
      ),
      step('cooldown', '천천히 걷기', 2, 'walkEasy'),
      step('cooldown', '스트레칭', 3, 'stretch', '허벅지 앞뒤·엉덩이·가슴·어깨를 20–30초씩.'),
    ],
    tips: ['익숙해지면 40초를 45초로 늘리거나 바퀴를 5번으로 늘립니다.', '무릎이 아프면 스쿼트 깊이를 얕게, 런지는 빼고 제자리 걷기로 바꿉니다.'],
    refs: ['garber2011', 'compendium2024'],
  },
  {
    id: 'strength-then-cardio',
    name: '선 근력 · 후 유산소 30분',
    level: 'beginner',
    place: 'gym',
    summary: '머신 근력 서킷 15분을 먼저, 남은 시간에 실내 자전거. 근력이 목표일 때의 순서.',
    forWho: '근력 운동과 유산소를 하루에 같이 하고 싶을 때. 헬스장 머신 3개와 실내 자전거.',
    intensity: '머신은 15–20회 가능한 무게로 12–15회(2–3회 여유), 자전거는 대화가 될 정도(힘듦 4–5).',
    steps: [
      step('warmup', '가볍게 페달', 4, 'bikeEasy', '몸을 데웁니다.'),
      ...rounds(4, [
        step('work', '레그 프레스 12–15회', 0.75, 'circuitModerate', '발은 어깨너비, 무릎을 끝까지 펴서 잠그지 않습니다.'),
        step('easy', '이동', CIRCUIT_TRANSITION, 'circuitModerate'),
        step('work', '체스트 프레스 12–15회', 0.75, 'circuitModerate', '손잡이는 가슴 중간 높이, 어깨를 뒤로 붙입니다.'),
        step('easy', '이동', CIRCUIT_TRANSITION, 'circuitModerate'),
        step('work', '랫 풀다운(또는 시티드 로우) 12–15회', 0.75, 'circuitModerate', '가슴을 펴고 팔꿈치를 옆구리로 당깁니다.'),
        step('easy', '이동·물 마시기', CIRCUIT_TRANSITION, 'circuitModerate'),
      ]),
      step('work', '실내 자전거 꾸준히', 9, 'bikeModerate', '근력 다음 유산소. 대화가 될 정도로 일정하게.'),
      step('cooldown', '아주 가볍게 페달', 2, 'bikeEasy'),
      step('cooldown', '스트레칭', 2, 'stretch'),
    ],
    tips: [
      '순서를 바꾸면(유산소 먼저) 하체 근력 증가가 조금 적었다는 메타분석이 있습니다. 체지방·심폐 지구력은 순서와 상관없었습니다.',
      '근력 기록은 운동 기록 화면에서 따로 남기세요.',
    ],
    refs: ['eddens2018', 'murlasits2018', 'schumann2022', 'acsm2009'],
  },
  {
    id: 'ten-by-one',
    name: '10×1분 인터벌',
    level: 'intermediate',
    place: 'gym',
    summary: '1분 세게 ↔ 1분 가볍게 × 10. 실내 자전거 또는 러닝머신.',
    forWho: '주 3회 이상 유산소를 4주 넘게 해 온 사람. 자전거가 무릎에 가장 편합니다.',
    intensity: '세게 구간 끝에 최대 심박수의 85–90%, 힘듦 10점 중 8. 가볍게 구간은 3.',
    steps: [
      step('warmup', '가볍게 페달', 5, 'bikeLight', '마지막 1분은 조금 빠르게.'),
      ...rounds(10, [
        step('work', '세게', 1, 'bikeVigorous', '1분을 끝까지 같은 힘으로 버틸 수 있는 세기. 처음부터 전력 질주하지 않습니다.'),
        step('easy', '가볍게', 1, 'bikeEasy'),
      ]),
      step('cooldown', '아주 가볍게', 3, 'bikeEasy'),
      step('cooldown', '스트레칭', 2, 'stretch'),
    ],
    tips: ['주 2–3회, HIIT 날 사이에 하루 이상 쉬거나 가벼운 유산소를 합니다.', '10회를 다 못 채우면 6–8회부터 늘립니다.'],
    refs: ['little2010', 'gibala2012', 'garber2011', 'compendium2024'],
  },
  {
    id: 'four-by-four',
    name: '4×4분 인터벌',
    level: 'intermediate',
    place: 'gym',
    summary: '4분 힘들게 ↔ 3분 가볍게 × 4. 심폐 지구력(최대 산소 섭취량)을 올리는 대표 방식.',
    forWho: '중급. 러닝머신 오르막 걷기·달리기, 로잉, 자전거 어느 것이든.',
    intensity: '힘든 구간은 최대 심박수의 90–95%, 힘듦 10점 중 8–9. 마지막 1분에 말이 거의 안 나올 정도.',
    steps: [
      step('warmup', '가볍게 페달·걷기', 5, 'bikeLight'),
      ...rounds(
        4,
        [step('work', '힘들게', 4, 'bikeHard', '4분 동안 유지할 수 있는 가장 센 세기. 첫 회는 조금 아껴서.')],
        step('easy', '가볍게', 3, 'bikeEasy', '멈추지 말고 천천히 움직이며 회복.')
      ),
      step('cooldown', '가볍게', 3, 'bikeEasy'),
    ],
    tips: ['주 2회면 충분합니다. 나머지 날은 근력 운동이나 걷기.', '원 연구는 러닝머신 오르막 달리기였습니다. 자전거면 예상 칼로리는 기구 세기에 따라 달라집니다.'],
    refs: ['helgerud2007', 'garber2011', 'compendium2024'],
  },
  {
    id: 'home-tabata',
    name: '집 타바타식 서킷',
    level: 'intermediate',
    place: 'home',
    summary: '20초 최대한 ↔ 10초 쉬기 × 8(4분)을 4묶음. 묶음 사이 1분 걷기.',
    forWho: '중급, 무릎·발목에 문제가 없고 점프가 가능한 사람. 아래층이 있으면 점프 대신 빠른 스쿼트.',
    intensity: '20초 동안 힘듦 10점 중 8–9. 동작이 흐트러지면 속도를 줄입니다.',
    steps: [
      step('warmup', '제자리 걷기·가볍게 뛰기', 6, 'marchInPlace', '마지막 2분은 맨몸 스쿼트·팔 벌려 뛰기를 천천히.'),
      ...(['버피(팔굽혀펴기 없이)', '스쿼트(또는 점프 스쿼트)', '마운틴 클라이머', '스케이터 점프(또는 옆으로 런지)'] as const).flatMap((name, i, all) => [
        ...rounds(8, [step('work', `${name}`, 20 / 60, 'hiitVigorous', '최대한 빠르게, 그러나 자세는 정확하게.'), step('easy', '쉬기', 10 / 60, 'hiitVigorous')]),
        ...(i < all.length - 1 ? [step('easy', '천천히 걷기', 1, 'walkEasy', '다음 묶음 준비.')] : []),
      ]),
      step('cooldown', '천천히 걷기', 2, 'walkEasy'),
      step('cooldown', '스트레칭', 3, 'stretch'),
    ],
    tips: [
      '원래 타바타 연구(1996)는 실내 자전거로 최대 산소 섭취량 170%라는 매우 센 강도였습니다. 집에서 하는 타바타식은 이름과 시간 구조만 빌린 것입니다.',
      '주 2회 이하로, 다음 날 하체가 무거우면 쉬거나 걷기만 합니다.',
    ],
    refs: ['tabata1996', 'compendium2024', 'rognmo2012'],
  },
];

export const sessionById = (id: string) => CARDIO_SESSIONS.find((s) => s.id === id);

export const sessionSeconds = (s: { steps: Step[] }) => s.steps.reduce((a, x) => a + x.seconds, 0);

/** 화면용 요약: 워밍업 줄들, 본운동 한 줄, 마무리 줄들 */
export function outline(s: CardioSession): { label: string; minutes: number }[] {
  const lead = s.steps.findIndex((x) => x.kind !== 'warmup');
  const tail = s.steps.length - [...s.steps].reverse().findIndex((x) => x.kind !== 'cooldown');
  const m = (list: Step[]) => Math.round((list.reduce((a, x) => a + x.seconds, 0) / 60) * 10) / 10;
  return [
    ...s.steps.slice(0, lead).map((x) => ({ label: `워밍업 · ${x.label}`, minutes: m([x]) })),
    { label: `본운동 · ${s.summary}`, minutes: m(s.steps.slice(lead, tail)) },
    ...s.steps.slice(tail).map((x) => ({ label: `마무리 · ${x.label}`, minutes: m([x]) })),
  ];
}

export interface CalorieRange {
  /** 운동하는 동안 예상 소모 kcal(총량, 안정 시 대사 포함) */
  kcal: number;
  minutes: number;
  /** 운동 후 초과 산소 소비로 더 쓰는 양의 범위(순 소모의 6–15%) */
  afterLo: number;
  afterHi: number;
}

/** 걸린 시간(구간별 초) 기준 예상 칼로리. spent 가 없으면 계획 시간 그대로 */
export function sessionKcal(steps: Step[], kg: number, spent?: number[]): CalorieRange {
  let kcal = 0;
  let net = 0;
  let sec = 0;
  steps.forEach((s, i) => {
    const t = spent ? spent[i] ?? 0 : s.seconds;
    const met = CARDIO_METS[s.met].met;
    kcal += (kcalPerMin(met, kg) * t) / 60;
    net += (kcalPerMin(met - 1, kg) * t) / 60;
    sec += t;
  });
  return { kcal: Math.round(kcal), minutes: Math.round(sec / 60), afterLo: Math.round(net * 0.06), afterHi: Math.round(net * 0.15) };
}

/** 30분 동안 같은 강도로 했을 때의 예상 칼로리, 큰 순서로 */
export const THIRTY_MIN_OPTIONS: { key: CardioMet; note: string }[] = [
  { key: 'walkBrisk', note: '누구나 시작 가능' },
  { key: 'walkHill', note: '관절 부담 적고 달리기와 비슷하게 소모' },
  { key: 'bikeModerate', note: '체중이 실리지 않아 과체중에 좋음' },
  { key: 'circuitVigorous', note: '근력 자극을 함께' },
  { key: 'jog', note: '' },
  { key: 'run10', note: '30분 쉬지 않고 가능한 사람만' },
  { key: 'stair', note: '' },
  { key: 'hiitVigorous', note: '20–40초씩만 가능한 세기. 30분 내내는 불가' },
];

export function thirtyMinute(kg: number) {
  return THIRTY_MIN_OPTIONS.map((o) => {
    const met = CARDIO_METS[o.key].met;
    return { ...o, label: CARDIO_METS[o.key].label, met, kcal: Math.round(kcalPerMin(met, kg) * 30) };
  }).sort((a, b) => a.kcal - b.kcal);
}

/** 최대 심박수 추정 208 − 0.7 × 나이(Tanaka 2001)와 ACSM 강도 구간(최대 심박수 %) */
export function heartRateZones(age: number) {
  const max = Math.round(208 - 0.7 * age);
  const at = (p: number) => Math.round(max * p);
  return {
    max,
    moderate: [at(0.64), at(0.76)] as const,
    vigorous: [at(0.77), at(0.95)] as const,
    interval: [at(0.85), at(0.95)] as const,
  };
}

// ───────── 세션 진행 타이머 ─────────
// 시각은 밀리초(Date.now). 화면을 떠났다 돌아와도 이어지도록 상태는 숫자만 담는다.

export interface CardioRun {
  sessionId: string;
  startedAt: number;
  /** 일시 정지한 시각. 진행 중이면 null */
  pausedAt: number | null;
  /** 지금까지 멈춰 있던 총 시간 ms */
  pausedMs: number;
  /** 지금 구간 번호. steps.length 이면 끝 */
  index: number;
  /** 지금 구간이 시작된 경과 초 */
  stepStart: number;
  /** 끝난 구간별로 실제 쓴 초 */
  spent: number[];
}

export const startRun = (sessionId: string, now: number): CardioRun => ({ sessionId, startedAt: now, pausedAt: null, pausedMs: 0, index: 0, stepStart: 0, spent: [] });

/** 멈춘 시간을 뺀 경과 초 */
export const elapsedSec = (r: CardioRun, now: number) => Math.max(0, ((r.pausedAt ?? now) - r.startedAt - r.pausedMs) / 1000);

/** 시간이 다 된 구간을 넘긴다 */
export function advanceRun(r: CardioRun, steps: Step[], now: number): CardioRun {
  const e = elapsedSec(r, now);
  let { index, stepStart } = r;
  const spent = [...r.spent];
  while (index < steps.length && e - stepStart >= steps[index]!.seconds) {
    spent.push(steps[index]!.seconds);
    stepStart += steps[index]!.seconds;
    index++;
  }
  return index === r.index ? r : { ...r, index, stepStart, spent };
}

/** 지금 구간을 건너뛴다(쓴 시간만 기록) */
export function skipStep(r: CardioRun, steps: Step[], now: number): CardioRun {
  const a = advanceRun(r, steps, now);
  if (a.index >= steps.length) return a;
  const e = elapsedSec(a, now);
  return { ...a, index: a.index + 1, stepStart: e, spent: [...a.spent, Math.round(e - a.stepStart)] };
}

export const pauseRun = (r: CardioRun, now: number): CardioRun => (r.pausedAt ? r : { ...r, pausedAt: now });
export const resumeRun = (r: CardioRun, now: number): CardioRun => (r.pausedAt ? { ...r, pausedMs: r.pausedMs + (now - r.pausedAt), pausedAt: null } : r);

export interface RunView {
  step: Step | null;
  next: Step | null;
  index: number;
  /** 지금 구간 남은 초 */
  left: number;
  elapsed: number;
  /** 계획 전체 대비 진행 0–1 */
  progress: number;
  done: boolean;
}

export function runView(r: CardioRun, steps: Step[], now: number): RunView {
  const a = advanceRun(r, steps, now);
  const elapsed = elapsedSec(a, now);
  const total = steps.reduce((s, x) => s + x.seconds, 0);
  const plannedBefore = steps.slice(0, a.index).reduce((s, x) => s + x.seconds, 0);
  const cur = steps[a.index] ?? null;
  const inStep = elapsed - a.stepStart;
  return {
    step: cur,
    next: steps[a.index + 1] ?? null,
    index: a.index,
    left: cur ? Math.max(0, cur.seconds - inStep) : 0,
    elapsed,
    progress: total ? Math.min(1, (plannedBefore + (cur ? Math.min(inStep, cur.seconds) : 0)) / total) : 1,
    done: !cur,
  };
}

/** 알림 종류: 구간 끝 3·2·1초 전 째깍, 운동 구간 시작, 회복·마무리 구간 시작, 세션 끝 */
export type Cue = 'tick' | 'work' | 'easy' | 'done';

/** 직전 화면 상태와 지금 상태를 비교해 낼 알림. 일시 정지 중에는 시간이 멈춰 있어 알림이 나지 않는다 */
export function cueBetween(prev: Pick<RunView, 'index' | 'left' | 'done'> | null, cur: RunView): Cue | null {
  if (!prev) return null;
  if (cur.done) return prev.done ? null : 'done';
  if (cur.index !== prev.index) return cur.step?.kind === 'work' ? 'work' : 'easy';
  const a = Math.ceil(prev.left);
  const b = Math.ceil(cur.left);
  return b !== a && b >= 1 && b <= 3 ? 'tick' : null;
}

/** 끝낼 때: 진행 중인 구간의 쓴 시간까지 넣은 구간별 초와 전체 경과 초 */
export function finishRun(r: CardioRun, steps: Step[], now: number) {
  const a = advanceRun(r, steps, now);
  const elapsed = elapsedSec(a, now);
  const spent = [...a.spent];
  if (a.index < steps.length) spent.push(Math.max(0, Math.round(elapsed - a.stepStart)));
  return { seconds: Math.round(elapsed), spent, completed: a.index >= steps.length };
}

/** 1:05:09 / 12:04 */
export function fmtDuration(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

// ───────── 원칙(화면 문구) ─────────

export interface CardioPoint {
  title: string;
  points: string[];
  refs: SourceId[];
}

export const BURN_FACTS: CardioPoint = {
  title: '30분 안에 칼로리를 최대로',
  points: [
    '소모량은 "얼마나 세게 × 얼마나 오래"로 거의 정해집니다. 30분이라면 30분 내내 유지할 수 있는 가장 센 강도로, 큰 근육(다리·엉덩이)을 쓰는 운동이 가장 많이 태웁니다.',
    'HIIT는 1분당 소모가 크지만 쉬는 구간이 있어, 30분 전체로 보면 센 지속 유산소와 비슷합니다. 대신 같은 효과를 약 40% 짧은 시간에 얻었습니다.',
    '운동 후 더 타는 양(EPOC)은 운동 중 소모의 6–15% 정도로 작습니다. "애프터번"보다 운동하는 동안의 총량이 중요합니다.',
    '체지방 감소는 HIIT와 지속 유산소가 비슷했습니다. 즐겁게 꾸준히 할 수 있는 쪽이 이깁니다. 식단(열량)이 체중 변화의 더 큰 몫을 차지합니다.',
  ],
  refs: ['laforgia2006', 'wewege2017', 'viana2019', 'compendium2024'],
};

export const CARDIO_PRINCIPLES: CardioPoint[] = [
  {
    title: '근력과 유산소, 무엇을 먼저?',
    points: [
      '근력(특히 하체)이 목표라면 근력 먼저, 유산소 나중. 순서를 바꾸면 하체 근력 증가가 약 7% 적었습니다.',
      '근육 크기·체지방·심폐 지구력은 순서에 따른 차이가 없었습니다. 체중 감량이 목표라면 하고 싶은 순서로 해도 됩니다.',
      '같이 해도 근육 크기와 최대 근력은 줄지 않았습니다. 다만 점프·순발력은 같은 날 함께 할 때 조금 덜 늘었으니, 가능하면 3시간 이상 떼거나 다른 날에 합니다.',
      '같은 날 하체 근력 운동이 있으면 유산소는 달리기보다 자전거·걷기가 다리 피로가 덜합니다.',
    ],
    refs: ['eddens2018', 'murlasits2018', 'schumann2022', 'wilson2012'],
  },
  {
    title: '얼마나 자주',
    points: [
      '중간 강도면 주 150–300분(예: 30분 × 주 5회), 센 강도면 주 75–150분. 섞어도 됩니다.',
      'HIIT는 주 2–3회, 사이에 하루 이상 두거나 가벼운 유산소를 합니다. 처음 4주는 중간 강도로 기초를 쌓습니다.',
      '근력 운동은 이와 별도로 주 2회 이상 권장됩니다.',
    ],
    refs: ['who2020', 'garber2011'],
  },
  {
    title: '강도 재는 법',
    points: [
      '말하기: 중간 강도는 대화는 되지만 노래는 어려움, 센 강도는 몇 마디 말하고 숨을 쉬어야 함.',
      '힘듦 점수(0–10): 중간 5–6, 센 강도 7–8, HIIT 세게 구간 8–9.',
      '심박수: 중간 강도는 최대 심박수의 64–76%, 센 강도는 77–95%. 최대 심박수는 "208 − 0.7 × 나이"로 추정합니다(개인차 ±10회 안팎).',
    ],
    refs: ['garber2011', 'tanaka2001'],
  },
  {
    title: '안전: 이럴 땐 멈추세요',
    points: [
      '가슴 통증·압박감, 심한 숨참, 어지러움·실신할 것 같음, 심장이 불규칙하게 뜀, 식은땀이 나면 즉시 멈추고 쉬며, 계속되면 119에 연락합니다.',
      '심장·대사(당뇨)·신장 질환이 있거나 위 증상을 겪은 적이 있으면, 센 강도(HIIT)를 시작하기 전에 의사와 상의합니다. 평소 운동하지 않던 사람은 가벼운–중간 강도부터.',
      '심장 재활 환자 연구에서도 감독 하의 HIIT 사고는 드물었지만 중간 강도보다는 많았습니다. 혼자 하는 HIIT는 몸 상태가 좋을 때만.',
      '과체중이라면 처음에는 점프·달리기 대신 걷기·자전거·저충격 서킷으로 관절을 보호합니다. 물을 충분히 마시고, 덥거나 몸이 아픈 날은 쉬어 갑니다.',
    ],
    refs: ['riebe2015', 'rognmo2012', 'garber2011'],
  },
];

// ── 직접 기록(타이머 없이 한 유산소) ──

/** 직접 기록한 유산소의 sessionId */
export const MANUAL_ID = 'manual';

/** 직접 기록할 때 고를 수 있는 종류(가벼운 것부터) */
export const MANUAL_OPTIONS: CardioMet[] = [
  'walkEasy',
  'walkBrisk',
  'walkHill',
  'jog',
  'run10',
  'bikeLight',
  'bikeModerate',
  'bikeHard',
  'rowVigorous',
  'ellipticalVigorous',
  'stair',
  'circuitModerate',
  'hiitVigorous',
];

const isMet = (k: string | undefined): k is CardioMet => !!k && k in CARDIO_METS;

/** 같은 강도로 minutes분 했을 때 예상 소모 kcal(안정 시 대사 포함) */
export const manualKcal = (met: CardioMet, minutes: number, kg: number) => Math.round(kcalPerMin(CARDIO_METS[met].met, kg) * Math.max(0, minutes));

/** 기록 이름: 타이머 세션이면 세션 이름, 직접 기록이면 종류 이름 */
export function cardioName(log: Pick<CardioLog, 'sessionId' | 'met'>): string {
  if (log.sessionId === MANUAL_ID) return isMet(log.met) ? CARDIO_METS[log.met].label : '유산소';
  return sessionById(log.sessionId)?.name ?? log.sessionId;
}

/** WHO 2020: 중강도(3 이상 6 MET 미만)는 1분, 고강도(6 MET 이상)는 2분으로 셈. 3 MET 미만은 넣지 않는다 */
const whoWeight = (met: number) => (met >= 6 ? 2 : met >= 3 ? 1 : 0);

/**
 * WHO 권장(주 150–300분 중강도)과 비교하는 "중강도 환산 분".
 * 타이머 세션은 계획한 구간 비율대로 실제 걸린 시간을 나눠 세고, 직접 기록은 고른 종류의 강도로 센다.
 */
export function equivMinutes(log: Pick<CardioLog, 'sessionId' | 'seconds' | 'met'>): number {
  if (log.sessionId === MANUAL_ID) return isMet(log.met) ? (whoWeight(CARDIO_METS[log.met].met) * log.seconds) / 60 : log.seconds / 60;
  const s = sessionById(log.sessionId);
  if (!s) return log.seconds / 60;
  const total = sessionSeconds(s);
  if (!total) return 0;
  const weighted = s.steps.reduce((a, x) => a + whoWeight(CARDIO_METS[x.met].met) * x.seconds, 0);
  return (weighted / total) * (log.seconds / 60);
}

/** WHO 2020 성인 유산소 권장(중강도 환산 분/주) */
export const WHO_WEEKLY = { min: 150, max: 300 } as const;
