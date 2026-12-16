import { lazy, Suspense, useMemo } from 'react';
import { MacroBars } from '../components/MacroBars';
import { Card, Empty, Stat } from '../components/ui';
import { SHAPE_TEXT, pbfOf } from '../lib/body';
import { useDerived } from '../lib/derived';
import { dayTotals, effectiveTargets, itemCount } from '../lib/diet';
import { evaluateRoutine, sessionsPerWeek } from '../lib/evaluate';
import { exerciseName, prescription } from '../lib/exercises';
import { GOAL_DESC, GOAL_LABEL, fix1, isoDate, longDate, signed, weekStart } from '../lib/format';
import { go } from '../lib/router';
import { draftOptions, nextDayIndex, startDraft } from '../lib/session';
import { actions } from '../lib/store';
import { weekDots, weekMessage, weeklyGoal, weekStreak } from '../lib/stats';
import { weeklyStats } from '../lib/training';
import { WeekDots } from '../components/WeekDots';

const CycleLine = lazy(() => import('../components/cycle/CycleLine'));
const TODAY_HINT = '오늘 운동을 타이머로 바로 시작하고, 식단 시간표와 다이어리를 한 화면에서';

export default function Home() {
  const { account, data, profile, latest, previous, analysis, age, goal } = useDerived();
  const routine = data.routine;
  const evaluation = useMemo(() => (routine && profile ? evaluateRoutine(routine, profile.level, goal, age, analysis ?? undefined) : null), [routine, profile, goal, age, analysis]);
  const week = useMemo(() => weeklyStats(data.logs, 1)[0]!, [data.logs]);
  const perWeek = routine ? sessionsPerWeek(routine) : weeklyGoal(null, profile?.daysPerWeek ?? 3);
  const streak = useMemo(() => weekStreak(data.logs, perWeek), [data.logs, perWeek]);

  if (!latest || !analysis) {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>{account?.name}님, 반갑습니다</h1>
            <p>인바디 수치부터 입력해 주세요.</p>
          </div>
        </div>
        <Empty
          title="인바디 기록이 없습니다"
          desc="체중·골격근량·체지방량 세 가지만 있으면 체형을 분석하고 맞는 루틴을 추천합니다."
          action={
            <a className="btn primary" href="#/inbody">
              인바디 입력하기
            </a>
          }
        />
      </>
    );
  }

  const nextIdx = routine ? nextDayIndex(routine, data.logs) : 0;
  const nextDay = routine?.days[nextIdx];
  const today = isoDate();
  const doneToday = data.logs.some((l) => l.date === today);
  const dW = previous ? latest.weight - previous.weight : null;
  const dS = previous ? latest.smm - previous.smm : null;
  const dP = previous ? pbfOf(latest) - pbfOf(previous) : null;
  const wantLoss = goal === 'cut' || goal === 'recomp';
  const targets = effectiveTargets(data.dietTargets, analysis)!;
  const todayDiet = (data.diet ?? []).find((d) => d.date === today);
  const eaten = dayTotals(todayDiet);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{account?.name}님의 오늘</h1>
          <p>최근 측정 {longDate(latest.date)}</p>
        </div>
      </div>

      <a className="card entry-link today-entry" href="#/day">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="title-lg">오늘 하루</div>
          <p className="small dim" style={{ marginTop: 4 }}>
            {data.cycle ? (
              <Suspense fallback={TODAY_HINT}>
                <CycleLine />
              </Suspense>
            ) : (
              TODAY_HINT
            )}
          </p>
        </div>
        <span className="btn sm primary" aria-hidden>
          시작 ›
        </span>
      </a>

      <a className="card entry-link" href="#/guide">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="title-lg">가이드</div>
          <dl className="guide-summary small dim">
            <dt>식단</dt>
            <dd>
              하루 {targets.kcal.toLocaleString('ko-KR')}kcal 근거·식단 예시·보충제
            </dd>
            <dt>운동 가이드</dt>
            <dd>강도·휴식·증량 원칙과 종목별 자세</dd>
            <dt>루틴</dt>
            <dd>유산소·HIIT 30분 루틴과 타이머</dd>
          </dl>
        </div>
        <span className="btn sm" aria-hidden>
          보기 ›
        </span>
      </a>

      <a className="card entry-link" href="#/custom">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="title-lg">맞춤 루틴</div>
          <p className="small dim" style={{ marginTop: 4 }}>
            목표 체중·기간·종목을 넣으면 주간 계획과 지낼 곳까지
          </p>
        </div>
        <span className="btn sm" aria-hidden>
          만들기 ›
        </span>
      </a>

      <div className="cols">
        <div className="stack">
          <Card>
            <div className="row between" style={{ alignItems: 'flex-start' }}>
              <div>
                <div className="tiny muted">현재 목표</div>
                <div className="title-lg">{GOAL_LABEL[goal]}</div>
                <p className="small dim">{GOAL_DESC[goal]}</p>
              </div>
              <span className="chip">{SHAPE_TEXT[analysis.shape].title}</span>
            </div>
            <hr className="hr" />
            <div className="stats">
              <Stat label="체중" value={fix1(latest.weight)} unit="kg" delta={dW === null ? '첫 측정' : `${signed(dW)} kg`} />
              <Stat label="골격근량" value={fix1(latest.smm)} unit="kg" delta={dS === null ? '첫 측정' : `${signed(dS)} kg`} tone={dS ? (dS > 0 ? 'good' : 'bad') : undefined} />
              <Stat
                label="체지방률"
                value={fix1(analysis.pbf)}
                unit="%"
                delta={dP === null ? '첫 측정' : `${signed(dP)} %p`}
                tone={dP && wantLoss ? (dP < 0 ? 'good' : 'bad') : undefined}
              />
            </div>
            <p className="small dim" style={{ marginTop: 12 }}>
              {analysis.reasons[0]}
            </p>
          </Card>

          <Card title="하루 섭취 가이드" sub={data.dietTargets ? '직접 정한 목표' : '제지방량과 주당 운동 일수로 추정한 값'}>
            <div className="stats">
              <Stat label="목표 열량" value={targets.kcal.toLocaleString('ko-KR')} unit="kcal" />
              <Stat label="단백질" value={targets.proteinG} unit="g" />
              <Stat label="유지 열량" value={(Math.round(analysis.tdee / 10) * 10).toLocaleString('ko-KR')} unit="kcal" />
            </div>
            <hr className="hr" />
            <div className="tiny muted" style={{ marginBottom: 2 }}>
              오늘 기록 {itemCount(todayDiet) ? `· 음식 ${itemCount(todayDiet)}개` : '· 아직 없음'}
            </div>
            <MacroBars total={eaten} targets={targets} />
            <a className="btn primary block sm" style={{ marginTop: 12 }} href="#/diet">
              식단 입력
            </a>
            <p className="tiny muted" style={{ marginTop: 6, textAlign: 'center' }}>
              끼니별로 음식을 넣고 고치며, 목표 열량·탄단지도 직접 정합니다.
            </p>
          </Card>
        </div>

        <div className="stack">
          {routine && nextDay ? (
            <Card
              title={data.draft ? '진행 중인 운동' : doneToday ? '다음 운동' : '오늘의 운동'}
              sub={`${routine.name} · ${nextIdx + 1}/${routine.days.length}일차`}
              action={<span className="chip solid">{data.draft ? data.draft.dayName : nextDay.name}</span>}
            >
              <ul className="list small">
                {(data.draft ? data.draft.exercises.map((x) => ({ id: x.exerciseId, text: x.target })) : nextDay.exercises.map((x) => ({ id: x.exerciseId, text: prescription(x.exerciseId, x.sets, x.reps) })))
                  .slice(0, 6)
                  .map((ex, i) => (
                    <li key={i} className="row between" style={{ padding: '7px 0' }}>
                      <span>{exerciseName(ex.id)}</span>
                      <span className="muted">{ex.text}</span>
                    </li>
                  ))}
              </ul>
              {(data.draft?.exercises.length ?? nextDay.exercises.length) > 6 && (
                <p className="tiny muted" style={{ marginTop: 6 }}>
                  외 {(data.draft?.exercises.length ?? nextDay.exercises.length) - 6}종목
                </p>
              )}
              <button
                className="btn primary block"
                style={{ marginTop: 14 }}
                onClick={() => {
                  if (!data.draft) actions.setDraft(startDraft(nextDay, data.logs, today, draftOptions(routine, data.logs, today)));
                  go('log');
                }}
              >
                {data.draft ? '이어서 기록하기' : '운동 시작'}
              </button>
              <div className="row wrap" style={{ gap: 6, marginTop: 8, justifyContent: 'center' }}>
                {!data.draft && (
                  <a className="btn ghost sm" href="#/log">
                    다른 날 고르기
                  </a>
                )}
                <a className="btn ghost sm" href="#/routine">
                  루틴 고치기
                </a>
              </div>
              <p className="tiny muted" style={{ marginTop: 6, textAlign: 'center' }}>
                운동을 시작한 뒤에도 종목을 더하거나 바꾸고, 순서를 바꿀 수 있습니다.
              </p>
            </Card>
          ) : (
            <Empty
              title="아직 루틴이 없습니다"
              desc="인바디 분석 결과로 맞는 프로그램을 골라 드립니다."
              action={
                <a className="btn primary" href="#/routine">
                  루틴 추천 받기
                </a>
              }
            />
          )}

          <Card
            title="이번 주"
            sub={`${longDate(weekStart(today))} 주${streak.current > 0 ? ` · ${streak.current}주 연속 목표 달성` : ''}`}
            action={
              <a className="btn ghost sm" href="#/stats">
                운동 현황 ›
              </a>
            }
          >
            <WeekDots dots={weekDots(data.logs, today)} />
            <p className="small dim" style={{ margin: '8px 0 12px' }}>
              {weekMessage(week.sessions, perWeek, today)}
            </p>
            <div className="stats">
              <Stat label="운동" value={week.sessions} unit={`/ ${perWeek}회`} />
              <Stat label="세트" value={week.sets} unit="세트" />
              <Stat label="루틴 점수" value={evaluation ? evaluation.score : '–'} unit={evaluation ? `점 · ${evaluation.grade}` : ''} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
