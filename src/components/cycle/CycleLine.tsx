// 홈 '오늘 하루' 카드의 사이클 한 줄. 프로그램 데이터가 커서 홈 첫 화면 묶음에서 빼 따로 불러온다.
import { CYCLE_PLANS } from '../../data/cycles';
import { cycleProgress } from '../../lib/cycle';
import { useStore } from '../../lib/store';

export default function CycleLine() {
  const { data } = useStore();
  const plan = data.cycle ? CYCLE_PLANS.find((p) => p.id === data.cycle!.planId) : undefined;
  if (!data.cycle || !plan) return null;
  const p = cycleProgress(plan, data.cycle, data.logs);
  return <>{`${plan.short} ${p.next ? `다음 추천 ${p.next.week}주차 ${p.next.day.part}` : '4주 완료'} · 오늘 운동 타이머 · 식단 시간표 · 다이어리`}</>;
}
