// 오늘 하루 설계: 다이어리 저장, 기상 시각에 맞춘 식단 시간표, 하루 일정 한눈에 보기.
import type { BulkMeal } from './cycle';
import type { DiaryEntry } from './types';

export const MOOD_LABEL = ['', '나쁨', '별로', '보통', '좋음', '아주 좋음'];
export const EFFORT_LABEL = ['', '쉬움', '적당', '힘듦', '아주 힘듦', '한계'];
export const PAIN_PARTS = ['어깨', '팔꿈치', '손목', '허리', '무릎', '목', '가슴', '햄스트링'];

/** 날짜당 하나. 바꿀 항목만 덮어쓰고, 날짜순으로 둔다 */
export function upsertDiary(list: DiaryEntry[], date: string, change: Partial<Omit<DiaryEntry, 'id' | 'date'>>, makeId: () => string): DiaryEntry[] {
  const old = list.find((d) => d.date === date);
  const next: DiaryEntry = { ...(old ?? { id: makeId(), date }), ...change };
  return [...list.filter((d) => d.date !== date), next].sort((a, b) => a.date.localeCompare(b.date));
}

export const diaryOn = (list: DiaryEntry[] | undefined, date: string) => (list ?? []).find((d) => d.date === date);

/** 끼니 하나 체크·해제 */
export const toggleMeal = (checked: string[] | undefined, key: string) => {
  const set = new Set(checked ?? []);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  return [...set];
};

const toMin = (hhmm: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const toHHMM = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** 기상 기준 식단표(07:00 기상)를 내 기상 시각에 맞춰 옮긴다. key 는 원래 시각(체크 저장용) */
export function shiftMeals(meals: BulkMeal[], wake: string): (BulkMeal & { key: string })[] {
  const offset = (toMin(wake) ?? 420) - 420;
  return meals.map((m) => {
    const t = toMin(m.time);
    return { ...m, key: m.time, time: t === null ? m.time : toHHMM(t + offset) };
  });
}

/** 지금 시각에 해당하는 끼니 번호(다음 차례). 다 지났으면 마지막 */
export function currentIndex(meals: { time: string }[], now: string): number {
  const n = toMin(now) ?? 0;
  const i = meals.findIndex((m) => (toMin(m.time) ?? 1440) >= n);
  return i < 0 ? meals.length - 1 : i;
}

/** 3725초 → '1시간 2분' */
export function durationText(sec: number): string {
  if (sec < 60) return `${Math.max(0, Math.round(sec))}초`;
  const m = Math.round(sec / 60);
  const h = Math.floor(m / 60);
  return h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`;
}
