import { describe, expect, it } from 'vitest';
import { BULK_MEALS } from '../data/cycles';
import { currentIndex, diaryOn, durationText, shiftMeals, toggleMeal, upsertDiary } from './diary';

describe('하루 다이어리', () => {
  it('날짜당 하나, 바꾼 항목만 덮어쓴다', () => {
    let list = upsertDiary([], '2026-12-10', { mood: 4 }, () => 'a');
    list = upsertDiary(list, '2026-12-09', { text: '어제' }, () => 'b');
    list = upsertDiary(list, '2026-12-10', { effort: 3 }, () => 'c');
    expect(list.map((d) => d.date)).toEqual(['2026-12-09', '2026-12-10']);
    expect(diaryOn(list, '2026-12-10')).toEqual({ id: 'a', date: '2026-12-10', mood: 4, effort: 3 });
  });
  it('끼니 체크 켜고 끄기', () => {
    expect(toggleMeal(undefined, '07:00')).toEqual(['07:00']);
    expect(toggleMeal(['07:00', '11:00'], '07:00')).toEqual(['11:00']);
  });
  it('기상 시각만큼 식단표를 옮기고 원래 시각을 key 로 남긴다', () => {
    const m = shiftMeals(BULK_MEALS, '06:00');
    expect(m[0]).toMatchObject({ time: '06:00', key: '07:00' });
    expect(m.find((x) => x.key === '22:00')!.time).toBe('21:00');
    expect(m.at(-1)!.time).toBe('취침 전');
    expect(shiftMeals(BULK_MEALS, '09:30')[0]!.time).toBe('09:30');
    expect(currentIndex(m, '09:59')).toBe(2);
    expect(currentIndex(m, '23:59')).toBe(m.length - 1);
  });
  it('시간 글', () => {
    expect(durationText(20)).toBe('20초');
    expect(durationText(2820)).toBe('47분');
    expect(durationText(3725)).toBe('1시간 2분');
    expect(durationText(7200)).toBe('2시간');
  });
});
