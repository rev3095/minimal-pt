import type { weekDots } from '../lib/stats';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

/** 이번 주 7칸: 채운 원 = 운동함, 테두리 = 오늘, 흐린 글자 = 아직 안 온 날 */
export function WeekDots({ dots }: { dots: ReturnType<typeof weekDots> }) {
  return (
    <ol className="week-dots" aria-label="이번 주 운동한 날">
      {dots.map((d, i) => (
        <li key={d.date} className={`${d.done ? 'done' : ''} ${d.today ? 'today' : ''} ${d.future ? 'future' : ''}`}>
          <span className="wd-dot" aria-hidden>
            {d.done ? '✓' : ''}
          </span>
          <span className="wd-label">
            {WEEKDAYS[i]}
            <span className="sr-only">{d.done ? ' 운동함' : d.future ? ' 아직' : ' 안 함'}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

