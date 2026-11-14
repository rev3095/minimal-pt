// 운동 현황(#/stats): 이번 주 진행, 주별·월별(달력) 기록, 소모 칼로리·볼륨·세트, 루틴 대비, 부위별 세트, 개인 기록.
// 계산은 lib/stats.ts, 칼로리는 lib/burn.ts(운동 백과 계산). 백과 데이터를 쓰므로 열 때 불러온다(App.tsx lazy).
import { useEffect, useMemo, useState } from 'react';
import { MeterRow } from '../components/charts';
import { Card, Segmented } from '../components/ui';
import { WeekDots } from '../components/WeekDots';
import { CardioForm } from '../components/CardioForm';
import { ask } from '../components/Dialog';
import { actions } from '../lib/store';
import { makeBurn } from '../lib/burn';
import { cardioName, equivMinutes, fmtDuration, WHO_WEEKLY } from '../lib/cardio';
import { useDerived } from '../lib/derived';
import { exerciseById, exerciseName } from '../lib/exercises';
import { fmt, isoDate, MUSCLE_LABEL, MUSCLES, parseDate } from '../lib/format';
import {
  changePct,
  intensityLevel,
  inPeriod,
  kcalAsFood,
  monthGrid,
  paceGoal,
  periodLabel,
  periodOf,
  periodStats,
  previousPeriod,
  shiftPeriod,
  weekDots,
  weekMessage,
  weeklyGoal,
  weekStreak,
  type DayStat,
  type Period,
  type PeriodKind,
  type PeriodStats,
} from '../lib/stats';
import type { CardioLog, WorkoutLog } from '../lib/types';
import { volumePlan } from '../lib/volume';

const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

const dayNum = (date: string) => parseDate(date).getDate();
const dayLabel = (date: string) => {
  const d = parseDate(date);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[(d.getDay() + 6) % 7]})`;
};

/** 볼륨 표기: 1만 kg 이상은 톤 */
const volumeText = (kg: number): [string, string] => (kg >= 10000 ? [fmt(kg / 1000, 1), '톤'] : [kg.toLocaleString('ko-KR'), 'kg']);

/** 목표 횟수만큼 나뉜 고리. 채운 칸 = 한 운동. 색 대신 채움으로 진행을 보인다 */
function GoalRing({ done, goal }: { done: number; goal: number }) {
  const size = 92;
  const r = 38;
  const c = 2 * Math.PI * r;
  const n = Math.max(1, goal);
  const gap = n > 1 ? 5 : 0;
  const seg = c / n;
  return (
    <div className="goal-ring" role="img" aria-label={`이번 주 목표 ${goal}회 중 ${done}회`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {Array.from({ length: n }, (_, i) => (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              className={i < done ? 'on' : 'off'}
              strokeWidth={9}
              strokeDasharray={`${Math.max(1, seg - gap)} ${c}`}
              strokeDashoffset={-i * seg}
            />
          ))}
        </g>
      </svg>
      <div className="goal-ring-num">
        <b>{done}</b>
        <span>/{goal}회</span>
      </div>
    </div>
  );
}

/** 지난 기간 대비 증감. 색 대신 ▲▼ 기호와 글자 */
function Delta({ cur, prev, unit, label }: { cur: number; prev: number; unit: string; label: string }) {
  if (prev === 0 && cur === 0) return <span className="muted">{label} 대비 · 기록 없음</span>;
  const pct = changePct(cur, prev);
  if (pct === null) return <span>{label} 기록 없음 · 새로 시작</span>;
  if (pct === 0) return <span className="muted">{label} 대비 같음</span>;
  const diff = cur - prev;
  return (
    <span>
      <b className={diff > 0 ? 'up' : 'down'}>
        <span aria-hidden>{diff > 0 ? '▲' : '▼'}</span> {Math.abs(pct)}%
      </b>{' '}
      <span className="muted">{label} 대비</span>
      <span className="sr-only">
        {' '}
        {diff > 0 ? '늘어남' : '줄어듦'} {fmt(Math.abs(diff), 0)}
        {unit}
      </span>
    </span>
  );
}

function Tile({ label, value, unit, sub, children }: { label: string; value: string | number; unit?: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="stat status-tile">
      <div className="label">{label}</div>
      <div className="value">
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      {sub && <div className="tiny dim">{sub}</div>}
      {children && <div className="delta">{children}</div>}
    </div>
  );
}

/** 주별: 7일 막대. 막대 높이 = 그날 세트 수 */
function WeekBars({ stats, selected, onSelect, today, prDates }: { stats: PeriodStats; selected: string; onSelect: (d: string) => void; today: string; prDates: Set<string> }) {
  const max = Math.max(1, ...stats.days.map((d) => d.sets));
  return (
    <div className="week-bars" role="group" aria-label="요일별 기록">
      {stats.days.map((d, i) => (
        <button
          key={d.date}
          type="button"
          className={`wb ${d.logs.length || d.cardio.length ? 'done' : ''} ${d.date === today ? 'today' : ''} ${d.date > today ? 'future' : ''}`}
          aria-pressed={d.date === selected}
          aria-label={cellLabel(d, prDates.has(d.date))}
          onClick={() => onSelect(d.date)}
        >
          <span className="wb-num" aria-hidden>
            {d.sets ? d.sets : ''}
          </span>
          <span className="wb-track" aria-hidden>
            <i style={{ height: `${(d.sets / max) * 100}%` }} />
          </span>
          <span className="wb-day" aria-hidden>
            {WEEKDAYS[i]}
            <small>{dayNum(d.date)}</small>
          </span>
          {prDates.has(d.date) && (
            <span className="pr-mark" aria-hidden>
              ★
            </span>
          )}
          {d.cardio.length > 0 && (
            <span className="cardio-mark" aria-hidden>
              ♥
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

const cellLabel = (d: DayStat, pr: boolean) => {
  const parts: string[] = [];
  if (d.logs.length) parts.push(`근력 ${d.logs.length}회 ${d.sets}세트${d.deload ? ' 디로드' : ''}${pr ? ' 개인 기록' : ''}`);
  if (d.cardio.length) parts.push(`유산소 ${Math.round(d.cardioMinutes)}분`);
  return `${dayLabel(d.date)}, ${parts.length ? parts.join(', ') : '운동 안 함'}`;
};

/** 월별 달력. 칸 진하기 = 그날 세트 수(그 달 최다 대비 3단계) */
function MonthCalendar({ stats, selected, onSelect, today, prDates }: { stats: PeriodStats; selected: string; onSelect: (d: string) => void; today: string; prDates: Set<string> }) {
  const byDate = new Map(stats.days.map((d) => [d.date, d]));
  const max = Math.max(0, ...stats.days.map((d) => d.sets));
  return (
    <div className="cal" role="grid" aria-label={`${periodLabel(stats.period)} 달력`}>
      <div className="cal-row cal-head" role="row">
        {WEEKDAYS.map((w) => (
          <span key={w} role="columnheader">
            {w}
          </span>
        ))}
      </div>
      {monthGrid(stats.period).map((row) => (
        <div className="cal-row" role="row" key={row[0]!.date}>
          {row.map((c) => {
            const d = byDate.get(c.date);
            if (!c.inMonth || !d) return <span key={c.date} role="gridcell" className="cal-cell out" aria-hidden />;
            // 유산소만 한 날도 운동한 날로 칠한다(가장 옅은 단계)
            const lv = Math.max(intensityLevel(d.sets, max), d.cardio.length ? 1 : 0);
            return (
              <span key={c.date} role="gridcell">
                <button
                  type="button"
                  className={`cal-cell lv${lv} ${c.date === today ? 'today' : ''} ${c.date > today ? 'future' : ''}`}
                  aria-pressed={c.date === selected}
                  aria-label={cellLabel(d, prDates.has(c.date))}
                  onClick={() => onSelect(c.date)}
                >
                  <span aria-hidden>{dayNum(c.date)}</span>
                  {prDates.has(c.date) && (
                    <span className="pr-mark" aria-hidden>
                      ★
                    </span>
                  )}
                  {d.deload && (
                    <span className="dl-mark" aria-hidden>
                      D
                    </span>
                  )}
                  {d.cardio.length > 0 && (
                    <span className="cardio-mark" aria-hidden>
                      ♥
                    </span>
                  )}
                </button>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function bestSet(ex: WorkoutLog['exercises'][number]) {
  let best = ex.sets[0];
  for (const s of ex.sets) if (best && (s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps))) best = s;
  return best;
}

/** 고른 날의 기록 요약 */
function DayDetail({ day, today }: { day: DayStat | undefined; today: string }) {
  if (!day) return null;
  return (
    <div className="day-detail" aria-live="polite">
      <div className="row between wrap" style={{ gap: 6 }}>
        <b className="small">{dayLabel(day.date)}</b>
        {(day.logs.length > 0 || day.cardio.length > 0) && (
          <span className="tiny dim">
            {day.logs.length > 0 && `${day.sets}세트 · ${volumeText(day.volume).join('')} · `}
            {day.cardio.length > 0 && `유산소 ${Math.round(day.cardioMinutes)}분 · `}약 {Math.round(day.kcal)}kcal
          </span>
        )}
      </div>
      {day.cardio.length > 0 && (
        <ul className="list small" style={{ marginTop: 6 }} aria-label="유산소">
          {day.cardio.map((c) => (
            <li key={c.id} className="row between" style={{ padding: '6px 0' }}>
              <span>
                <span aria-hidden>♥ </span>
                {cardioName(c)}
                {!c.completed && <span className="muted"> (중간 종료)</span>}
              </span>
              <span className="muted" style={{ whiteSpace: 'nowrap' }}>
                {fmtDuration(c.seconds)} · {c.kcal}kcal
                <button
                  type="button"
                  className="btn sm ghost"
                  style={{ marginLeft: 6 }}
                  aria-label={`${cardioName(c)} 기록 지우기`}
                  onClick={async () => {
                    if (await ask('이 유산소 기록을 지울까요?', { confirm: '지우기', danger: true })) actions.deleteCardio(c.id);
                  }}
                >
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {day.logs.length === 0 && day.cardio.length > 0 ? null : day.logs.length === 0 ? (
        <p className="small dim" style={{ marginTop: 6 }}>
          {day.date === today ? '오늘은 아직 기록이 없습니다.' : day.date > today ? '아직 오지 않은 날입니다.' : '쉬는 날. 회복도 훈련의 일부입니다.'}
          {day.date === today && (
            <>
              {' '}
              <a href="#/log">운동 기록하기 ›</a>
            </>
          )}
        </p>
      ) : (
        day.logs.map((l) => (
          <div key={l.id} className="day-log">
            <div className="row wrap" style={{ gap: 6 }}>
              <span className="chip solid">{l.dayName}</span>
              {l.deload && <span className="chip">디로드</span>}
            </div>
            <ul className="list small" style={{ marginTop: 6 }}>
              {l.exercises.map((ex, i) => {
                const b = bestSet(ex);
                const done = ex.sets.filter((s) => s.reps > 0).length;
                return (
                  <li key={i} className="row between" style={{ padding: '6px 0' }}>
                    <span>{exerciseName(ex.exerciseId)}</span>
                    <span className="muted">
                      {done}세트{b ? ` · 최고 ${b.weight > 0 ? `${fmt(b.weight)}kg × ` : ''}${b.reps}${exerciseById(ex.exerciseId)?.timed ? '초' : '회'}` : ''}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}

const NO_CARDIO: CardioLog[] = [];

/** 주소 #/stats?view=month 로 월별을 바로 연다 */
const initialKind = (): PeriodKind => (/[?&]view=month/.test(location.hash) ? 'month' : 'week');

export default function Stats() {
  const { data, profile, analysis, age, goal } = useDerived();
  const today = isoDate();
  const [kind, setKind] = useState<PeriodKind>(initialKind);
  const [period, setPeriod] = useState<Period>(() => periodOf(initialKind(), today));
  const [picked, setPicked] = useState<string | null>(null);

  // 같은 화면에 있는 채로 주소의 view= 만 바뀌어도(링크·뒤로가기) 보기 단위를 따라간다
  useEffect(() => {
    const onHash = () => {
      if (!location.hash.startsWith('#/stats')) return;
      const k = initialKind();
      setKind(k);
      setPeriod((p) => (p.kind === k ? p : periodOf(k, today)));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [today]);

  const logs = data.logs;
  const cardio = data.cardio ?? NO_CARDIO;
  const perWeek = weeklyGoal(data.routine, profile?.daysPerWeek ?? 3);
  const burn = useMemo(() => makeBurn(data.inbody), [data.inbody]);
  const stats = useMemo(
    () => periodStats(logs, period, { routine: data.routine, perWeek, burn, cardio, equiv: equivMinutes, today }),
    [logs, period, data.routine, perWeek, burn, cardio, today],
  );
  const prev = useMemo(() => {
    const p = previousPeriod(period, today);
    return { ...p, stats: periodStats(logs, p.period, { routine: data.routine, perWeek, burn, cardio, equiv: equivMinutes, today }) };
  }, [logs, period, data.routine, perWeek, burn, cardio, today]);
  const thisWeek = useMemo(() => periodStats(logs, periodOf('week', today), { perWeek }), [logs, today, perWeek]);
  const streak = useMemo(() => weekStreak(logs, perWeek, today), [logs, perWeek, today]);
  const dots = useMemo(() => weekDots(logs, today), [logs, today]);
  const targets = useMemo(
    () => (profile ? volumePlan({ level: profile.level, goal, age, fatLevel: analysis?.fatLevel, muscleLevel: analysis?.muscleLevel }).targets : null),
    [profile, goal, age, analysis],
  );

  const current = inPeriod(period, today);
  const unitWord = kind === 'week' ? '주' : '달';
  // 진행 중이면 지난 기간의 같은 날까지와 비교한다("지난주 이맘때")
  const prevWord = `지난${unitWord}${prev.partial ? ' 이맘때' : ''}`;
  // 고른 날: 직접 고른 날 → 오늘(기간 안이면) → 기간의 마지막 운동한 날 → 첫날
  const selected = picked && inPeriod(period, picked) ? picked : current ? today : ([...stats.days].reverse().find((d) => d.logs.length || d.cardio.length)?.date ?? period.start);
  const prDates = new Set(stats.prs.map((p) => p.date));

  const switchKind = (k: PeriodKind) => {
    setKind(k);
    setPeriod(periodOf(k, picked && inPeriod(period, picked) ? picked : current ? today : period.start));
  };
  const move = (n: number) => {
    setPeriod(shiftPeriod(period, n));
    setPicked(null);
  };

  const [vol, volUnit] = volumeText(stats.volume);
  const food = kcalAsFood(stats.kcal);
  const pace = current && kind === 'month' ? paceGoal(period, stats.goal, today) : null;
  const goalPct = stats.goal ?Math.min(100, Math.round((stats.sessions / stats.goal) * 100)) : 0;
  const routinePct = stats.routineTarget ? Math.round((stats.routineDone / stats.routineTarget) * 100) : 0;
  const muscleMax = targets ? Math.max(...MUSCLES.map((m) => Math.max(targets[m][1], stats.perMuscleWeekly[m]))) * 1.1 : 1;
  const inRange = targets ? MUSCLES.filter((m) => stats.perMuscleWeekly[m] >= targets[m][0]).length : 0;

  return (
    <>
      <div className="page-head wrap">
        <div>
          <h1>운동 현황</h1>
          <p>
            이번 주 {thisWeek.sessions}/{perWeek}회{streak.current > 0 ? ` · ${streak.current}주 연속 목표 달성` : ''}
          </p>
        </div>
        <Segmented
          label="보기 단위"
          value={kind}
          onChange={switchKind}
          options={[
            { value: 'week', label: '주별' },
            { value: 'month', label: '월별' },
          ]}
        />
      </div>

      {/* 이번 주: 고른 기간과 상관없이 늘 맨 위 */}
      <section className="card status-hero" aria-labelledby="hero-title">
        <GoalRing done={thisWeek.sessions} goal={perWeek} />
        <div className="hero-body">
          <h2 id="hero-title" className="tiny muted">
            이번 주 · 목표 주 {perWeek}회{data.routine ? '(루틴 기준)' : ''}
          </h2>
          <p className="title-lg hero-msg">{weekMessage(thisWeek.sessions, perWeek, today)}</p>
        </div>
        <div className="hero-dots">
          <WeekDots dots={dots} />
        </div>
        <div className="hero-side">
          <div className="streak" aria-label={`목표 달성 ${streak.current}주 연속, 최고 ${streak.best}주`}>
            <b aria-hidden>{streak.current}</b>
            <span aria-hidden>주 연속</span>
            <small aria-hidden>최고 {streak.best}주</small>
          </div>
          {!dots.find((d) => d.today)?.done && !streak.thisWeekMet && (
            <a className="btn primary sm" href="#/log">
              {data.draft ? '이어서 기록' : '오늘 운동하기'}
            </a>
          )}
        </div>
      </section>

      <div className="period-nav" role="group" aria-label="기간 고르기">
        <button type="button" className="btn sm ghost" onClick={() => move(-1)} aria-label={`지난${unitWord}`}>
          ‹
        </button>
        <b className="period-label" aria-live="polite">
          {periodLabel(period)}
        </b>
        <button type="button" className="btn sm ghost" onClick={() => move(1)} disabled={period.end >= today} aria-label={`다음${unitWord}`}>
          ›
        </button>
        {!current && (
          <button
            type="button"
            className="btn sm"
            onClick={() => {
              setPeriod(periodOf(kind, today));
              setPicked(null);
            }}
          >
            이번 {unitWord}로
          </button>
        )}
      </div>

      <div className="status-tiles">
        <Tile label="운동 횟수" value={stats.sessions} unit={`/ ${stats.goal}회`} sub={stats.goal ? (stats.sessions >= stats.goal ? '✓ 목표 달성' : `목표의 ${goalPct}%`) : undefined}>
          <Delta cur={stats.sessions} prev={prev.stats.sessions} unit="회" label={prevWord} />
        </Tile>
        <Tile label="소모 칼로리(예상)" value={stats.kcal.toLocaleString('ko-KR')} unit="kcal" sub={stats.cardioKcal > 0 ? `근력 ${(stats.kcal - stats.cardioKcal).toLocaleString('ko-KR')} · 유산소 ${stats.cardioKcal.toLocaleString('ko-KR')}` : `운동 약 ${stats.minutes}분${food ? ` · ${food}` : ''}`}>
          <Delta cur={stats.kcal} prev={prev.stats.kcal} unit="kcal" label={prevWord} />
        </Tile>
        <Tile label="총 볼륨(무게×횟수)" value={vol} unit={volUnit} sub={`${stats.reps.toLocaleString('ko-KR')}회 들어 올림`}>
          <Delta cur={stats.volume} prev={prev.stats.volume} unit="kg" label={prevWord} />
        </Tile>
        <Tile label="세트" value={stats.sets} unit="세트" sub={stats.routineTarget ? `루틴 세트 ${stats.routineDone}/${stats.routineTarget}` : undefined}>
          <Delta cur={stats.sets} prev={prev.stats.sets} unit="세트" label={prevWord} />
        </Tile>
      </div>

      <div className="status-grid">
        <Card title={kind === 'week' ? '요일별 기록' : '달력'} sub="날짜를 누르면 그날 기록을 봅니다" className="status-cal">
          {kind === 'week' ? (
            <WeekBars stats={stats} selected={selected} onSelect={setPicked} today={today} prDates={prDates} />
          ) : (
            <MonthCalendar stats={stats} selected={selected} onSelect={setPicked} today={today} prDates={prDates} />
          )}
          <div className="cal-legend tiny muted" aria-hidden>
            {kind === 'month' && (
              <span>
                <i className="lg lv1" />
                <i className="lg lv2" />
                <i className="lg lv3" /> 세트 적음→많음
              </span>
            )}
            <span>
              <i className="lg today" /> 오늘
            </span>
            <span>★ 개인 기록</span>
            <span>♥ 유산소</span>
            {kind === 'month' && <span>D 디로드</span>}
          </div>
          <hr className="hr" />
          <DayDetail day={stats.days.find((d) => d.date === selected)} today={today} />
        </Card>

        <div className="stack">
          <Card title="목표 대비" sub={data.routine ? data.routine.name : '루틴이 없어 프로필의 주당 운동 일수 기준'}>
            <div className="progress-line">
              <div className="row between small">
                <span>운동 횟수</span>
                <b>
                  {stats.sessions} / {stats.goal}회
                </b>
              </div>
              <div className="bar" aria-hidden>
                <i style={{ width: `${goalPct}%` }} />
                {pace !== null && pace < stats.goal && <span className="pace-tick" style={{ left: `${(pace / stats.goal) * 100}%` }} />}
              </div>
              {pace !== null && stats.sessions < stats.goal && (
                <p className="tiny dim">
                  오늘까지 계획한 만큼이면 {pace}회 · {stats.sessions >= pace ? '✓ 계획대로 가고 있습니다' : `${pace - stats.sessions}회 뒤처져 있어요. 한 번씩 채워 가면 됩니다`}
                </p>
              )}
            </div>
            {stats.routineTarget > 0 && (
              <div className="progress-line">
                <div className="row between small">
                  <span>루틴 세트 완료</span>
                  <b>
                    {stats.routineDone} / {stats.routineTarget}세트
                  </b>
                </div>
                <div className="bar" aria-hidden>
                  <i style={{ width: `${Math.min(100, routinePct)}%` }} />
                </div>
                {stats.routinePlanned > stats.routineDone && (
                  <p className="tiny muted">한 운동에서 루틴에 정한 세트 중 {stats.routinePlanned - stats.routineDone}세트를 덜 했습니다.</p>
                )}
              </div>
            )}
            {!data.routine && (
              <a className="btn sm block" href="#/routine" style={{ marginTop: 8 }}>
                루틴 정하기
              </a>
            )}
          </Card>

          <Card
            title="유산소"
            sub={`WHO 권장: 주 ${WHO_WEEKLY.min}–${WHO_WEEKLY.max}분(중강도 기준, 고강도는 1분을 2분으로)`}
            action={
              <a className="btn sm ghost" href="#/guide?tab=cardio">
                30분 루틴 ›
              </a>
            }
          >
            <div className="progress-line">
              <div className="row between small">
                <span>
                  {kind === 'week' ? '이번 주' : `주당 평균${current ? '(지난 날까지)' : ''}`} 중강도 환산
                </span>
                <b>
                  {stats.cardioWeekly} / {WHO_WEEKLY.min}분{stats.cardioWeekly >= WHO_WEEKLY.min ? ' ✓' : ''}
                </b>
              </div>
              <div className="bar" aria-hidden>
                <i style={{ width: `${Math.min(100, (stats.cardioWeekly / WHO_WEEKLY.min) * 100)}%` }} />
              </div>
              <p className="tiny dim">
                {stats.cardioSessions
                  ? `${stats.cardioSessions}회 · ${stats.cardioMinutes}분 · 약 ${stats.cardioKcal.toLocaleString('ko-KR')}kcal`
                  : `이 ${unitWord}에는 유산소 기록이 없습니다.`}
                {stats.cardioWeekly < WHO_WEEKLY.min && ` 권장까지 ${WHO_WEEKLY.min - stats.cardioWeekly}분 남았어요.`}
              </p>
            </div>
            <details className="cardio-add">
              <summary className="btn sm block">유산소 직접 기록하기</summary>
              <div style={{ marginTop: 10 }}>
                <CardioForm />
              </div>
            </details>
          </Card>

          <Card title="개인 기록" sub={`이 ${unitWord}에 예전 최고(추정 1RM)를 넘은 종목`}>
            {stats.prs.length === 0 ? (
              <p className="small dim">아직 없습니다. 같은 무게로 1회 더, 또는 같은 횟수로 한 단계 무겁게 해 보세요.</p>
            ) : (
              <ul className="list small">
                {stats.prs.slice(0, 6).map((p) => (
                  <li key={p.exerciseId} className="row between" style={{ padding: '7px 0' }}>
                    <span>
                      <span aria-hidden>★ </span>
                      {exerciseName(p.exerciseId)}
                    </span>
                    <span className="muted">
                      {fmt(p.weight)}kg × {p.reps} · 1RM {fmt(p.before)} → <b>{fmt(p.e1rm)}kg</b>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {targets && (
          <Card
            title="부위별 세트"
            sub={kind === 'week' ? '이번 주 세트 · 띠는 주간 권장 범위' : `주당 평균${current ? '(지난 날까지)' : ''} · 띠는 주간 권장 범위`}
            className="span-all"
            action={<span className="chip">{inRange}/10 부위 권장 하한 이상</span>}
          >
            <div className="muscle-grid">
              {MUSCLES.map((m) => {
                const v = stats.perMuscleWeekly[m];
                const [lo, hi] = targets[m];
                const mark = v >= lo && v <= hi ? '✓' : v > hi ? '↑' : '!';
                return (
                  <MeterRow
                    key={m}
                    name={MUSCLE_LABEL[m]}
                    value={v}
                    max={muscleMax}
                    band={[lo, hi]}
                    tip={`권장 ${lo}–${hi}세트${v < lo ? ` · ${fmt(lo - v)}세트 모자람` : v > hi ? ' · 권장보다 많음' : ' · 권장 범위 안'}`}
                    figure={
                      <>
                        <span aria-hidden>{mark} </span>
                        {fmt(v)}
                      </>
                    }
                    note={<small>/ {lo}–{hi}</small>}
                  />
                );
              })}
            </div>
            <p className="tiny muted" style={{ marginTop: 8 }}>
              주동근 1세트, 함께 쓰이는 근육 0.5세트로 셉니다. ✓ 권장 범위 안 · ↑ 권장보다 많음 · ! 아직 모자람. 소모 칼로리는 운동 백과의 종목별 MET(2024 Compendium)와 기록한 세트 수·최근 체중으로 낸 대략값입니다.
            </p>
          </Card>
        )}
      </div>
    </>
  );
}
