import type { Goal, Level, Muscle } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** 로컬 시간대 기준 YYYY-MM-DD */
export function isoDate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(s: string, days: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}

/** 그 날짜가 속한 주의 월요일 */
export function weekStart(s: string): string {
  const d = parseDate(s);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return isoDate(d);
}

export const shortDate = (s: string) => {
  const d = parseDate(s);
  return `${d.getMonth() + 1}.${d.getDate()}`;
};

export const longDate = (s: string) => {
  const d = parseDate(s);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
};

export const round = (n: number, digits = 1) => {
  const k = 10 ** digits;
  return Math.round(n * k) / k;
};

export const fmt = (n: number, digits = 1) => round(n, digits).toLocaleString('ko-KR', { maximumFractionDigits: digits });

/** 소수 첫째 자리까지 항상 표시 (표·체성분 수치용) */
export const fix1 = (n: number) => round(n, 1).toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const signed = (n: number, digits = 1) => {
  const r = round(n, digits);
  if (r === 0) return '0';
  return (r > 0 ? '+' : '−') + Math.abs(r).toLocaleString('ko-KR', { maximumFractionDigits: digits });
};

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export const GOAL_LABEL: Record<Goal, string> = {
  cut: '체지방 감량',
  recomp: '리컴포지션',
  bulk: '근육 증량',
  maintain: '유지·건강',
  strength: '근력 향상',
};

export const GOAL_DESC: Record<Goal, string> = {
  cut: '근력은 지키면서 체지방을 줄입니다',
  recomp: '체지방은 줄이고 근육은 늘립니다',
  bulk: '체지방 증가를 억제하며 근육을 늘립니다',
  maintain: '현재 체성분을 유지하며 꾸준히 운동합니다',
  strength: '스쿼트·벤치·데드리프트 같은 주요 종목의 무게를 올립니다',
};

export const LEVEL_LABEL: Record<Level, string> = {
  beginner: '입문 (1년 미만)',
  intermediate: '중급 (1–3년)',
  advanced: '상급 (3년 이상)',
};

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: '가슴',
  back: '등',
  shoulders: '어깨',
  biceps: '이두',
  triceps: '삼두',
  quads: '대퇴사두',
  hamstrings: '햄스트링',
  glutes: '둔근',
  calves: '종아리',
  core: '코어',
};

export const MUSCLES: Muscle[] = [
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'biceps',
  'triceps',
  'calves',
  'core',
];
