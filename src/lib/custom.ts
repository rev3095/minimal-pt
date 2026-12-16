// 맞춤 루틴: 키·체중·목표 체중·기간·하루에 쓸 수 있는 시간·좋아하는 종목을 넣으면
// 목표 점검(가능한 감량 폭), 하루 열량·단백질, 주간 계획, 하루 시간표, 종목 비교, 지낼 곳 추천을 계산한다(순수 함수).
// 감량 속도는 helms2014(주당 체중의 0.5–1%), 웨이트와 유산소를 같이 할 때의 배치는 wilson2012·schumann2022,
// 종목별 MET 는 2024 Adult Compendium(compendium2024)의 코드 그대로다. 칼로리 공식은 cardio.ts 와 같다.
import { kcalPerMin } from './cardio';
import { macroSplit } from './nutrition';
import type { SourceId } from './sources';
import type { CustomPlan, MacroTargets } from './types';

export type Priority = 'fat' | 'balance' | 'muscle';
export type Where = 'kr' | 'abroad' | 'any';

export type SportId = 'run' | 'soccer' | 'futsal' | 'basketball' | 'baseball' | 'badminton' | 'swim' | 'boxing' | 'muaythai' | 'bike' | 'hike' | 'tennis' | 'jumprope' | 'climb';

/** 화면에서 받아 저장하는 값 */
export interface CustomInput extends Omit<CustomPlan, 'sports'> {
  sports: SportId[];
}

export const PRIORITY_LABEL: Record<Priority, string> = { fat: '체지방 감량 우선', balance: '감량과 근육 반반', muscle: '근육 우선' };

/** 관절·충격 부담: 1 낮음, 2 보통, 3 높음 */
export type Impact = 1 | 2 | 3;
export const IMPACT_LABEL: Record<Impact, string> = { 1: '낮음', 2: '보통', 3: '높음' };

export interface Sport {
  id: SportId;
  name: string;
  /** 2024 Compendium MET 와 코드, 어떤 강도 기준인지 */
  met: number;
  code: string;
  basis: string;
  impact: Impact;
  /** 혼자서도 바로 할 수 있는지 */
  solo: boolean;
  /** 감량·몸 라인 관점에서 좋은 점 */
  good: string;
  /** 배우거나 끼는 방법 */
  how: string;
  caution?: string;
}

export const SPORTS: Sport[] = [
  {
    id: 'run',
    name: '러닝',
    met: 8.5,
    code: '12030',
    basis: '시속 8km 안팎으로 달리기(편한 조깅은 7.5)',
    impact: 3,
    solo: true,
    good: '시간당 소모가 크고 어디서나 혼자 할 수 있습니다. 걷기와 섞으면 강도를 조절하기 쉽습니다.',
    how: '걷기 2분 + 달리기 1분으로 시작해 달리는 구간을 매주 늘립니다. 지역 러닝 크루에 끼면 꾸준히 하기 좋습니다.',
    caution: '체중이 많이 나갈 때 갑자기 오래 뛰면 무릎·정강이가 아프기 쉽습니다. 처음 2주는 이틀 연속 뛰지 않습니다.',
  },
  {
    id: 'soccer',
    name: '축구',
    met: 7.0,
    code: '15610',
    basis: '편하게 하는 경기(대회 수준은 9.5)',
    impact: 3,
    solo: false,
    good: '달리기와 전력 질주가 섞여 인터벌 운동이 됩니다. 재미가 있어 오래 뛰게 됩니다.',
    how: '성인 축구 교실이나 조기축구회, 소셜 매치(개인 참가 경기)에 신청합니다.',
    caution: '방향 전환과 몸싸움이 많아 발목·무릎 부상이 잦습니다. 하체 웨이트 다음 날은 피합니다.',
  },
  {
    id: 'futsal',
    name: '풋살',
    met: 7.8,
    code: '15195',
    basis: '풋살',
    impact: 3,
    solo: false,
    good: '인원이 적어 공을 만지는 시간이 길고 쉬는 시간이 짧습니다. 2시간 소셜 매치 한 번이면 유산소가 끝납니다.',
    how: '소셜 매치 앱에서 혼자 신청할 수 있어 낯선 동네에서도 바로 낄 수 있습니다.',
    caution: '인조 잔디·실내 바닥에서 발목을 접질리기 쉽습니다. 풋살화를 신습니다.',
  },
  {
    id: 'basketball',
    name: '농구',
    met: 7.5,
    code: '15055',
    basis: '농구 일반(경기는 8.0, 슛 연습은 5.0)',
    impact: 3,
    solo: true,
    good: '혼자 슛·드리블 연습을 하다가 사람이 모이면 경기로 넘어갈 수 있습니다. 점프가 많아 종아리·엉덩이를 씁니다.',
    how: '공원·체육공원 야외 코트에서 혼자 시작하고, 성인 농구 교실이나 동호회 게스트로 경기에 낍니다.',
    caution: '점프 착지가 많아 무릎·발목 부담이 큽니다. 체중이 줄기 전에는 경기 시간을 짧게 잡습니다.',
  },
  {
    id: 'baseball',
    name: '야구',
    met: 5.0,
    code: '15620',
    basis: '야구·소프트볼 일반(캐치볼은 2.5)',
    impact: 1,
    solo: false,
    good: '몸통 회전과 어깨를 쓰는 기술 종목입니다. 관절 충격은 적습니다.',
    how: '실내 야구 레슨장에서 타격·투구 레슨을 받고, 배팅 연습장은 혼자 갈 수 있습니다.',
    caution: '서 있는 시간이 길어 소모가 적습니다. 감량용이라기보다 기술을 배우는 재미로 넣습니다.',
  },
  {
    id: 'badminton',
    name: '배드민턴',
    met: 5.5,
    code: '15030',
    basis: '단식·복식 일반(대회 수준은 7.0)',
    impact: 2,
    solo: false,
    good: '실내라 날씨와 상관없고, 동호회·레슨이 어느 동네에나 있습니다. 치고 쉬는 흐름이 인터벌 운동이 됩니다.',
    how: '공공 체육관의 배드민턴 강습이나 전용 구장 레슨(주 2–3회)에 등록합니다.',
    caution: '앞으로 크게 내딛는 동작이 많아 무릎·아킬레스건을 풀고 시작합니다.',
  },
  {
    id: 'swim',
    name: '수영',
    met: 5.8,
    code: '18240',
    basis: '자유형으로 천천히–보통 속도 왕복',
    impact: 1,
    solo: true,
    good: '체중이 실리지 않아 관절 부담이 가장 적고 등·어깨를 고르게 씁니다. 웨이트 다음 날 회복용으로 좋습니다.',
    how: '공공 수영장의 월 강습이 가장 쌉니다. 한 달만 있을 때는 자유 수영 일일권을 씁니다.',
    caution: '수영 뒤에는 식욕이 크게 오르기 쉬우니 끝나고 먹을 것을 미리 정해 둡니다.',
  },
  {
    id: 'boxing',
    name: '복싱',
    met: 5.8,
    code: '15110',
    basis: '샌드백 치기(스파링은 7.8)',
    impact: 2,
    solo: true,
    good: '줄넘기·샌드백·미트를 3분씩 돌려 인터벌 운동이 되고 어깨·등·몸통 선이 살아납니다.',
    how: '복싱 체육관은 대부분 한 달 단위로 등록할 수 있고 첫날부터 줄넘기·기본 자세를 배웁니다.',
    caution: '손목·어깨를 보호하게 붕대와 글러브를 꼭 씁니다.',
  },
  {
    id: 'muaythai',
    name: '무에타이·킥복싱',
    met: 10.3,
    code: '15430',
    basis: '격투기 보통 속도(천천히 연습하면 5.3)',
    impact: 2,
    solo: false,
    good: '한 수업(60–90분)에 줄넘기·미트·샌드백·보강 운동이 다 들어 있어 소모가 가장 큰 편입니다.',
    how: '태국의 무에타이 캠프는 주·월 단위로 등록하고 하루 1–2회 수업을 듣습니다. 국내 체육관도 월 단위입니다.',
    caution: '하루 2회 수업은 2주차부터. 정강이·발목이 익숙해질 때까지 강도를 낮춥니다.',
  },
  {
    id: 'bike',
    name: '자전거',
    met: 8.0,
    code: '01030',
    basis: '시속 19–22km로 타기(느긋하게 타면 4.0)',
    impact: 1,
    solo: true,
    good: '체중이 실리지 않아 오래 탈 수 있습니다. 강변 자전거길이 있는 도시에서는 1–2시간 타기 좋습니다.',
    how: '공공 자전거나 중고 자전거로 시작합니다. 비 오는 날은 헬스장 실내 자전거로 바꿉니다.',
  },
  {
    id: 'hike',
    name: '등산',
    met: 6.0,
    code: '17080',
    basis: '산길 걷기',
    impact: 2,
    solo: true,
    good: '오르막에서 엉덩이·허벅지를 많이 쓰고 2–3시간을 지루하지 않게 채울 수 있습니다.',
    how: '주 1회 긴 운동으로 넣습니다. 숙소 근처 낮은 산부터 시작합니다.',
    caution: '내리막에서 무릎에 부담이 갑니다. 스틱을 쓰고 천천히 내려옵니다.',
  },
  {
    id: 'tennis',
    name: '테니스',
    met: 6.8,
    code: '15675',
    basis: '테니스 일반·보통 강도(단식은 8.0, 복식은 6.0)',
    impact: 2,
    solo: false,
    good: '짧게 뛰고 쉬기를 반복해 인터벌 운동이 됩니다. 어깨·몸통 회전을 씁니다.',
    how: '공공 테니스장 강습이나 실내 테니스 레슨(주 2회)에 등록합니다.',
  },
  {
    id: 'jumprope',
    name: '줄넘기',
    met: 11.8,
    code: '15551',
    basis: '보통 속도(분당 100–120회)',
    impact: 3,
    solo: true,
    good: '10–15분만 해도 소모가 큽니다. 줄 하나면 어디서나 됩니다.',
    how: '1분 하고 1분 쉬기를 5–10번. 웨이트 뒤 마무리로 넣습니다.',
    caution: '체중이 많이 나갈 때는 종아리·발목 부담이 큽니다. 3–4kg 빠진 뒤부터 늘립니다.',
  },
  {
    id: 'climb',
    name: '클라이밍',
    met: 5.8,
    code: '15537',
    basis: '암벽 오르기 보통 난이도',
    impact: 2,
    solo: true,
    good: '등·팔·악력을 써서 상체 선에 도움이 됩니다. 체중이 줄수록 실력이 느는 것이 바로 보입니다.',
    how: '실내 볼더링장 일일권이나 강습으로 시작합니다.',
    caution: '손가락·어깨에 부담이 커서 등 운동을 세게 한 다음 날은 피합니다.',
  },
];

const SPORT = new Map(SPORTS.map((s) => [s.id, s]));
export const sportById = (id: SportId) => SPORT.get(id)!;
export const isSportId = (id: string): id is SportId => SPORT.has(id as SportId);

/** 웨이트와 쉬운 유산소의 MET(2024 Compendium) */
export const WEIGHTS_MET = { met: 3.5, code: '02054', label: '웨이트(여러 종목, 8–15회)' };
export const EASY_MET = { met: 4.8, code: '17200', label: '빠르게 걷기' };

/** 예제: 화면의 "예제 불러오기"로 채워 넣는 값 */
export interface CustomExample {
  id: string;
  title: string;
  story: string;
  input: CustomInput;
}

export const EXAMPLES: CustomExample[] = [
  {
    id: 'month-camp',
    title: '한 달 운동 몰입: 85kg → 70kg, 헬스 + 구기 종목',
    story:
      '키 177cm, 25세 남성, 85kg. 70kg 안팎(적정 체중 약 69kg)까지 줄이면서 근육 선이 드러나게 만들고 싶다. 벌크업이 아니라 체지방 감량이 먼저. 헬스 위주로 하되 한 달 동안 자는 시간만 빼고 운동한다고 가정하고, 축구·농구·야구·러닝 같은 종목도 함께 한다. 방값은 한 달 30만 원 안팎, 용인에서 2–3시간 안쪽의 운동 시설이 모인 동네를 찾는다.',
    input: {
      sex: 'male',
      age: 25,
      heightCm: 177,
      weightKg: 85,
      targetKg: 70,
      weeks: 4,
      hoursPerDay: 8,
      priority: 'fat',
      level: 'beginner',
      sports: ['soccer', 'basketball', 'baseball', 'run', 'badminton'],
      where: 'kr',
      rentBudget: 30,
    },
  },
];

const r1 = (v: number) => Math.round(v * 10) / 10;
const to5 = (v: number) => Math.round(v / 5) * 5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 입력값이 계산할 수 있는 범위인지. 문제가 있으면 안내 문구 */
export function validateInput(i: CustomInput): string | null {
  if (!(i.heightCm >= 120 && i.heightCm <= 230)) return '키를 120–230cm 사이로 넣어 주세요.';
  if (!(i.weightKg >= 30 && i.weightKg <= 250)) return '현재 체중을 30–250kg 사이로 넣어 주세요.';
  if (!(i.targetKg >= 30 && i.targetKg <= 250)) return '목표 체중을 30–250kg 사이로 넣어 주세요.';
  if (!(i.age >= 19 && i.age <= 90)) return '만 19세 이상만 계산합니다. 성장기에는 열량을 줄이는 감량을 권하지 않습니다.';
  if (!(i.weeks >= 1 && i.weeks <= 52)) return '기간을 1–52주 사이로 넣어 주세요.';
  if (!(i.hoursPerDay >= 0.5 && i.hoursPerDay <= 16)) return '하루 운동 시간을 0.5–16시간 사이로 넣어 주세요.';
  return null;
}

// ───────── 목표 점검 ─────────

export interface BodyCheck {
  bmi: number;
  targetBmi: number;
  /** BMI 22 체중(흔히 말하는 적정 체중) */
  idealKg: number;
  /** BMI 18.5–22.9(대한비만학회 정상 범위) 체중 */
  normalKg: [number, number];
  /** 목표 체중이 정상 범위보다 낮은지 */
  targetTooLow: boolean;
  /** 지금 비만도 */
  status: '저체중' | '정상' | '비만 전 단계' | '비만';
}

export function bodyCheck(i: CustomInput): BodyCheck {
  const h2 = (i.heightCm / 100) ** 2;
  const bmi = i.weightKg / h2;
  const targetBmi = i.targetKg / h2;
  return {
    bmi,
    targetBmi,
    idealKg: r1(22 * h2),
    normalKg: [r1(18.5 * h2), r1(22.9 * h2)],
    targetTooLow: targetBmi < 18.5,
    status: bmi < 18.5 ? '저체중' : bmi < 23 ? '정상' : bmi < 25 ? '비만 전 단계' : '비만',
  };
}

/** 우선순위별 주당 감량 속도(체중 대비 %). helms2014 의 0.5–1% 안에서, 근육을 더 지키려면 느리게 */
export const RATE_BY_PRIORITY: Record<Priority, [number, number]> = { fat: [0.7, 1.0], balance: [0.5, 0.75], muscle: [0.25, 0.5] };

export interface LossPlan {
  /** 빼야 할 체중(kg). 0 이하면 감량 목표가 아님 */
  needKg: number;
  /** 권장 주당 속도(%) */
  rate: [number, number];
  /** 기간 안에 뺄 수 있는 폭(kg) [느리게, 빠르게] */
  inPeriod: [number, number];
  /** 기간이 끝났을 때 예상 체중 [많이 빠졌을 때, 덜 빠졌을 때] */
  endKg: [number, number];
  /** 목표까지 걸리는 주 [빠르게, 느리게] */
  weeksNeeded: [number, number];
  reachable: boolean;
  /** 목표를 기간 안에 맞추려면 필요한 주당 속도(%) */
  requiredRate: number;
  message: string;
}

const weeksFor = (from: number, to: number, pct: number) => Math.ceil(Math.log(to / from) / Math.log(1 - pct / 100));

export function lossPlan(i: CustomInput): LossPlan {
  const needKg = r1(i.weightKg - i.targetKg);
  const rate = RATE_BY_PRIORITY[i.priority];
  const after = (pct: number) => i.weightKg * (1 - pct / 100) ** i.weeks;
  const endKg: [number, number] = [r1(after(rate[1])), r1(after(rate[0]))];
  const inPeriod: [number, number] = [r1(i.weightKg - endKg[1]), r1(i.weightKg - endKg[0])];
  if (needKg <= 0) {
    return { needKg, rate, inPeriod: [0, 0], endKg: [i.weightKg, i.weightKg], weeksNeeded: [0, 0], reachable: true, requiredRate: 0, message: '목표 체중이 지금보다 높거나 같습니다. 감량 없이 유지 열량으로 근육을 늘리는 계획으로 봅니다.' };
  }
  const weeksNeeded: [number, number] = [weeksFor(i.weightKg, i.targetKg, rate[1]), weeksFor(i.weightKg, i.targetKg, rate[0])];
  const requiredRate = r1((1 - (i.targetKg / i.weightKg) ** (1 / i.weeks)) * 100);
  const reachable = weeksNeeded[0] <= i.weeks;
  const months = (w: number) => (w < 9 ? `${w}주` : `약 ${Math.round(w / 4.345)}개월`);
  const message = reachable
    ? `${i.weeks}주 안에 ${needKg}kg 감량은 권장 속도(주당 체중의 ${rate[0]}–${rate[1]}%) 안에서 가능합니다.`
    : `${i.weeks}주에 ${needKg}kg을 빼려면 주당 체중의 ${requiredRate}%씩 빠져야 해서 권장 속도(${rate[0]}–${rate[1]}%)를 크게 넘습니다. 그 속도면 근육이 함께 빠져 선이 드러나지 않습니다. 이 기간에는 ${inPeriod[0]}–${inPeriod[1]}kg(${endKg[0]}–${endKg[1]}kg 도착)을 목표로 하고, ${i.targetKg}kg까지는 ${months(weeksNeeded[0])}–${months(weeksNeeded[1])}을 잡으세요.`;
  return { needKg, rate, inPeriod, endKg, weeksNeeded, reachable, requiredRate, message };
}

// ───────── 주간 계획 ─────────

export type BlockKind = 'weights' | 'sport' | 'easy' | 'core';

export interface Block {
  kind: BlockKind;
  name: string;
  minutes: number;
  met: number;
  note?: string;
}

export interface PlanDay {
  dow: string;
  title: string;
  blocks: Block[];
  rest?: boolean;
}

/** 주차별 양(종목·걷기 시간에 곱한다): 1주차 적응 70%, 2주차 85%, 그 뒤 100% */
export const weekFactor = (week: number) => (week <= 1 ? 0.7 : week === 2 ? 0.85 : 1);

const DOW = ['월', '화', '수', '목', '금', '토', '일'];

/** 고른 종목을 충격이 큰 것(구기·달리기)과 낮은 것(수영·자전거 등)으로 나눈다 */
function splitSports(ids: SportId[]) {
  const list = ids.filter(isSportId).map(sportById);
  return { main: list.filter((s) => s.impact >= 2), low: list.filter((s) => s.impact === 1) };
}

/**
 * 한 주 계획. 웨이트는 상·하체로 주 4일(시간이 하루 1시간 반 미만이면 전신 3일),
 * 충격이 큰 종목은 하체 웨이트 날과 겹치지 않게 월·수·목·토에 두고, 하체 날 오후에는 충격이 낮은 유산소만 한다(wilson2012, schumann2022).
 * 일요일은 걷기만 하는 쉬는 날.
 */
export function weekPlan(i: CustomInput, week = 3): PlanDay[] {
  const A = Math.round(i.hoursPerDay * 60);
  const f = weekFactor(week);
  const W = Math.min(A, i.level === 'beginner' ? 60 : 75);
  const { main, low } = splitSports(i.sports);
  const pool = main.length ? main : low;
  let k = 0;
  const nextSport = (): Sport | null => (pool.length ? pool[k++ % pool.length]! : null);
  const scaled = (m: number) => Math.max(0, to5(m * f));
  const easyBlock = (minutes: number, note?: string): Block => {
    const s = low.length ? low[0]! : null;
    return s ? { kind: 'easy', name: `${s.name}(편하게)`, minutes, met: Math.min(s.met, 5.8), note } : { kind: 'easy', name: '빠르게 걷기·실내 자전거', minutes, met: EASY_MET.met, note };
  };
  const sportBlock = (minutes: number, note?: string): Block => {
    const s = nextSport();
    return s ? { kind: 'sport', name: s.name, minutes, met: s.met, note } : easyBlock(minutes, note);
  };
  const weights = (name: string): Block => ({ kind: 'weights', name, minutes: W, met: WEIGHTS_MET.met, note: '세트마다 1–3회 더 할 수 있을 때 멈춥니다' });
  const walk = (minutes: number): Block => ({ kind: 'easy', name: '걷기', minutes, met: 3.8, note: '식후 10–20분씩 나눠도 됩니다' });
  const add = (blocks: Block[], b: Block) => {
    if (b.minutes >= 10) blocks.push(b);
  };

  // 시간이 짧으면 웨이트만 주 3일 + 종목 2일
  if (A < 90) {
    const short = (dow: number, title: string, b: Block | null): PlanDay => ({ dow: DOW[dow]!, title, blocks: b ? [b] : [], rest: !b });
    return [
      short(0, '웨이트 전신 A', weights('웨이트 전신 A')),
      short(1, '종목 운동', sportBlock(scaled(Math.min(A, 60)))),
      short(2, '웨이트 전신 B', weights('웨이트 전신 B')),
      short(3, '종목 운동', sportBlock(scaled(Math.min(A, 60)))),
      short(4, '웨이트 전신 A', weights('웨이트 전신 A')),
      short(5, '길게 하는 날', sportBlock(scaled(Math.min(A, 75)))),
      { dow: '일', title: '쉬는 날', blocks: [walk(Math.min(A, 30))], rest: true },
    ];
  }

  const weightDay = (dow: number, name: string, second: 'sport' | 'easy'): PlanDay => {
    const blocks: Block[] = [weights(name)];
    const m2 = scaled(Math.min(second === 'sport' ? 60 : 45, A - W));
    add(blocks, second === 'sport' ? sportBlock(m2, '기술 연습 위주로 가볍게') : easyBlock(m2, '말할 수 있는 속도로'));
    const used = blocks.reduce((s, b) => s + b.minutes, 0);
    if (A >= 180) add(blocks, walk(scaled(Math.min(60, A - used))));
    return { dow: DOW[dow]!, title: `${name} + ${blocks[1]?.name ?? '휴식'}`, blocks };
  };
  const sportDay = (dow: number, title: string, max: number, note: string): PlanDay => {
    const blocks: Block[] = [];
    add(blocks, sportBlock(scaled(Math.min(max, A)), note));
    add(blocks, { kind: 'core', name: '코어·스트레칭', minutes: Math.min(20, Math.max(0, A - (blocks[0]?.minutes ?? 0))), met: 2.8 });
    const used = blocks.reduce((s, b) => s + b.minutes, 0);
    if (A >= 180) add(blocks, walk(scaled(Math.min(60, A - used))));
    return { dow: DOW[dow]!, title, blocks };
  };

  return [
    weightDay(0, '웨이트 상체 A', 'sport'),
    weightDay(1, '웨이트 하체 A', 'easy'),
    sportDay(2, '종목 운동(길게)', 90, '이번 주에서 가장 길게. 웨이트는 쉽니다'),
    weightDay(3, '웨이트 상체 B', 'sport'),
    weightDay(4, '웨이트 하체 B', 'easy'),
    sportDay(5, '경기·장거리', 90, '경기나 긴 코스로 즐기는 날'),
    { dow: '일', title: '쉬는 날', blocks: [walk(Math.min(A, 45))], rest: true },
  ];
}

export const dayMinutes = (d: PlanDay) => d.blocks.reduce((s, b) => s + b.minutes, 0);

/** 그날 운동으로 쓰는 열량(kcal). cardio.ts 와 같은 공식(MET × 3.5 × 체중 ÷ 200 × 분) */
export const dayKcal = (d: PlanDay, kg: number) => Math.round(d.blocks.reduce((s, b) => s + kcalPerMin(b.met, kg) * b.minutes, 0));

/** 쉬고 있어도 쓰는 몫(1 MET)을 뺀, 운동으로 "더" 쓰는 열량. 하루 필요 열량에 더할 때 쓴다 */
const dayNetKcal = (d: PlanDay, kg: number) => d.blocks.reduce((s, b) => s + kcalPerMin(Math.max(0, b.met - 1), kg) * b.minutes, 0);

// ───────── 하루 열량 ─────────

export interface Energy {
  /** 기초대사량(Mifflin-St Jeor) */
  bmr: number;
  /** 운동을 뺀 하루 소비(기초대사량 × 1.3: 앉아서 지내는 생활 + 식사 소화) */
  base: number;
  /** 주간 계획의 하루 평균 운동 소비(순 증가분) */
  exercise: number;
  tdee: number;
  /** 하루에 덜 먹을 양 */
  deficit: number;
  /** 권장 섭취 열량 */
  intake: number;
  /** 섭취 하한(기초대사량)에 걸렸는지 */
  floored: boolean;
  /** 이 열량으로 예상되는 주당 변화 kg(음수면 감소) */
  kgPerWeek: number;
  macros: MacroTargets;
}

const KCAL_PER_KG = 7700;

/** Mifflin-St Jeor(1990): 10×체중 + 6.25×키 − 5×나이 + (남 5 / 여 −161) */
export const mifflin = (i: Pick<CustomInput, 'sex' | 'age' | 'heightCm' | 'weightKg'>) => 10 * i.weightKg + 6.25 * i.heightCm - 5 * i.age + (i.sex === 'male' ? 5 : -161);

export function energy(i: CustomInput, week = 3): Energy {
  const bmr = mifflin(i);
  const base = bmr * 1.3;
  const plan = weekPlan(i, week);
  const exercise = plan.reduce((s, d) => s + dayNetKcal(d, i.weightKg), 0) / 7;
  const tdee = base + exercise;
  const rate = RATE_BY_PRIORITY[i.priority];
  const losing = i.weightKg > i.targetKg;
  const midPct = (rate[0] + rate[1]) / 2;
  const want = losing ? (i.weightKg * (midPct / 100) * KCAL_PER_KG) / 7 : 0;
  // 기초대사량보다 적게 먹지 않는다
  const intakeRaw = tdee - want;
  const floored = intakeRaw < bmr;
  const intake = Math.round(Math.max(bmr, intakeRaw) / 10) * 10;
  const deficit = Math.round(tdee - intake);
  // 감량 중 단백질은 체중 1kg당 2g(목표 체중이 더 낮아도 지금 체중 기준 상한 220g)
  const proteinG = to5(clamp(i.weightKg * (losing ? 2.0 : 1.8), 60, 220));
  const m = macroSplit(intake, proteinG);
  return {
    bmr: Math.round(bmr),
    base: Math.round(base),
    exercise: Math.round(exercise),
    tdee: Math.round(tdee),
    deficit,
    intake,
    floored,
    kgPerWeek: r1((-deficit * 7) / KCAL_PER_KG),
    macros: { kcal: intake, carbG: m.carbG, proteinG: m.proteinG, fatG: m.fatG },
  };
}

// ───────── 하루 시간표 ─────────

export interface Slot {
  time: string;
  label: string;
  detail?: string;
  kind: 'train' | 'meal' | 'rest';
}

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/**
 * 하루 종일 쓸 수 있을 때의 시간표: 운동 묶음 사이에 식사와 쉬는 시간을 넣는다.
 * 센 운동 두 번 사이는 6시간쯤 띄운다(같은 날 웨이트와 지구력 운동을 붙이면 근력 향상이 줄어든다: schumann2022).
 */
export function daySchedule(day: PlanDay, proteinG: number): Slot[] {
  const per = to5(proteinG / 4);
  const meal = (time: number, label: string): Slot => ({ time: hhmm(time), label, detail: `단백질 약 ${per}g`, kind: 'meal' });
  const out: Slot[] = [{ time: '07:00', label: '일어나기 · 물 500ml · 체중 재기', kind: 'rest' }];
  const hard = day.blocks.filter((b) => b.kind === 'weights' || b.kind === 'sport' || (b.kind === 'easy' && b.name !== '걷기'));
  const core = day.blocks.find((b) => b.kind === 'core');
  const walk = day.blocks.find((b) => b.name === '걷기');
  const train = (time: number, b: Block): Slot => ({ time: hhmm(time), label: `${b.name} ${b.minutes}분`, detail: b.note, kind: 'train' });
  const walkParts = walk ? (walk.minutes >= 40 ? [Math.round(walk.minutes / 2), walk.minutes - Math.round(walk.minutes / 2)] : [walk.minutes]) : [];

  out.push(meal(7 * 60 + 30, '아침'));
  if (hard[0]) out.push(train(10 * 60, hard[0]));
  else if (walkParts[0]) out.push({ time: '10:00', label: `걷기 ${walkParts.shift()}분`, detail: '편한 속도로', kind: 'train' });
  out.push(meal(12 * 60 + 30, '점심'));
  if (walkParts.length === 2) out.push({ time: '13:10', label: `식후 걷기 ${walkParts.shift()}분`, kind: 'train' });
  out.push({ time: '14:00', label: '낮잠 20–30분 · 쉬기', detail: '쉬는 시간도 계획의 일부입니다', kind: 'rest' });
  if (hard[1]) out.push(train(16 * 60 + 30, hard[1]));
  if (core) out.push(train(hard[1] ? 16 * 60 + 30 + hard[1].minutes + 5 : 16 * 60 + 30, core));
  out.push(meal(15 * 60 + 30, '간식'));
  out.push(meal(19 * 60, '저녁'));
  if (walkParts.length) out.push({ time: '20:00', label: `식후 걷기 ${walkParts.shift()}분`, kind: 'train' });
  out.push({ time: '21:30', label: '스트레칭 10분 · 내일 준비', kind: 'rest' });
  out.push({ time: '23:00', label: '잠자기(8시간)', detail: '잠이 모자라면 빠지는 체중에서 근육 몫이 커집니다', kind: 'rest' });
  return out.sort((a, b) => a.time.localeCompare(b.time));
}

// ───────── 주차별 흐름 ─────────

export interface Phase {
  weeks: string;
  title: string;
  body: string;
}

export function phases(i: CustomInput): Phase[] {
  const out: Phase[] = [
    { weeks: '1주차', title: '몸 만들기(계획의 70%)', body: '웨이트는 자세를 익히는 무게로, 종목 운동과 걷기는 계획의 70%만 합니다. 근육통과 관절 상태를 보고, 잠 8시간과 식사 시간을 먼저 고정합니다.' },
  ];
  if (i.weeks >= 2) out.push({ weeks: '2주차', title: '양 늘리기(85%)', body: '종목 운동 시간을 늘리고 웨이트는 지난주보다 한 번 더 들거나 조금 무겁게 합니다. 체중은 매일 아침 재서 주 평균으로 봅니다.' });
  if (i.weeks >= 3) out.push({ weeks: i.weeks >= 5 ? `3–${i.weeks - 1}주차` : '3주차', title: '계획대로(100%)', body: '계획한 양을 모두 합니다. 주 평균 체중이 권장 속도보다 빨리 빠지면 200–300kcal 더 먹고, 그대로면 걷기를 20분 늘립니다.' });
  if (i.weeks >= 4) out.push({ weeks: `${i.weeks}주차`, title: '마무리와 측정', body: '마지막 이틀은 양을 절반으로 줄이고 인바디·허리둘레·사진을 남깁니다. 이후에도 이어 갈 수 있는 주 4–5일 계획으로 바꿉니다.' });
  return out;
}

// ───────── 종목 비교 ─────────

export interface SportRow extends Sport {
  kcalPerHour: number;
  chosen: boolean;
  /** 지금 체중에서 조심할 종목인지(BMI 27 이상이고 충격이 큰 종목) */
  careful: boolean;
}

/** 종목을 시간당 소모가 큰 순서로. 고른 종목이 먼저 온다 */
export function sportTable(i: CustomInput): SportRow[] {
  const bmi = i.weightKg / (i.heightCm / 100) ** 2;
  return SPORTS.map((s) => ({ ...s, kcalPerHour: Math.round(kcalPerMin(s.met, i.weightKg) * 60), chosen: i.sports.includes(s.id), careful: bmi >= 27 && s.impact === 3 })).sort(
    (a, b) => Number(b.chosen) - Number(a.chosen) || b.kcalPerHour - a.kcalPerHour,
  );
}

/** 하루를 통째로 쓸 수 있어도 넘기지 않을 선: 센 운동은 하루 2번·합쳐 2시간 반, 걷기까지 4시간 안쪽 */
export const DAILY_CAP_NOTE =
  '하루를 통째로 쓸 수 있어도 센 운동은 하루 두 번, 합쳐 2시간 반쯤이 회복되는 선입니다. 그 이상은 지방이 더 빠지는 대신 부상과 근손실이 늘어납니다. 남는 시간은 걷기·식사 준비·낮잠·잠 8시간에 씁니다.';

export const CUSTOM_REFS: SourceId[] = ['helms2014', 'morton2018', 'wilson2012', 'schumann2022', 'who2020', 'garber2011', 'compendium2024'];

// ───────── 지낼 곳 추천 ─────────

/** 한 달 지내며 운동할 곳. 자료는 data/camps.ts(조사한 날짜와 출처를 함께 둔다) */
export interface Place {
  id: string;
  group: 'kr' | 'ph' | 'th';
  name: string;
  area: string;
  summary: string;
  /** 한 달 방값(만원). 가장 싼 방법 기준의 범위 */
  rent: { low: number; high: number; note: string };
  gym: string;
  facilities: string[];
  learn: string[];
  /** 여기서 할 수 있는 종목 */
  sports: SportId[];
  travel: string;
  /** 용인에서 차로 걸리는 시간(국내만) */
  hours?: number;
  season: string;
  pros: string[];
  cons: string[];
  links: { label: string; url: string }[];
}

export interface PlaceRank {
  place: Place;
  score: number;
  /** 방값 예산에 맞는지 */
  fit: 'ok' | 'tight' | 'over';
  matched: SportId[];
}

/**
 * 지낼 곳을 조건에 맞는 순서로. 점수 = 방값(예산 안 30, 1.5배 안 15) + 고른 종목이 되는 수 × 8 + 가까움(3시간 안 10).
 * 예산이 0이면 방값은 보지 않는다.
 */
export function rankPlaces(places: Place[], i: Pick<CustomInput, 'where' | 'rentBudget' | 'sports'>): PlaceRank[] {
  return places
    .filter((p) => i.where === 'any' || (i.where === 'kr' ? p.group === 'kr' : p.group !== 'kr'))
    .map((place) => {
      const fit: PlaceRank['fit'] = !(i.rentBudget > 0) || place.rent.low <= i.rentBudget ? 'ok' : place.rent.low <= i.rentBudget * 1.5 ? 'tight' : 'over';
      const matched = i.sports.filter((s) => place.sports.includes(s));
      const score = (fit === 'ok' ? 30 : fit === 'tight' ? 15 : 0) + matched.length * 8 + (place.hours !== undefined && place.hours <= 3 ? 10 : 0);
      return { place, score, fit, matched };
    })
    .sort((a, b) => b.score - a.score || a.place.rent.low - b.place.rent.low);
}
