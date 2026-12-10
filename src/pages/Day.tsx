// 오늘 하루: 오늘 할 운동(타이머로 바로 시작) · 하루 식단 시간표(챙긴 끼니 체크) · 다이어리를 한 화면에.
import { useEffect, useState } from 'react';
import { ExerciseBlock } from '../components/cycle/SetTable';
import { CyclePlayer, type Finished } from '../components/cycle/CyclePlayer';
import { DayDiary, FinishDiary } from '../components/cycle/Diary';
import { planOf, setRun, useCycleRun } from '../components/cycle/run';
import { ask } from '../components/Dialog';
import { Segmented } from '../components/ui';
import { BULK_FOODS, BULK_MEALS, BULK_RULES, CYCLE_PLANS } from '../data/cycles';
import { unlockAudio } from '../lib/beep';
import { cycleDayName, cycleProgress, dayBrief, findModule, startCycleRun, WEEKDAY_LABEL, weekdayOf, type CycleDay, type CyclePlan, type RestPick } from '../lib/cycle';
import { currentIndex, diaryOn, durationText, shiftMeals, toggleMeal } from '../lib/diary';
import { isoDate, parseDate } from '../lib/format';
import { actions, useStore } from '../lib/store';

const WAKE_KEY = 'minimalpt.wake';
const WAKES = ['05:00', '05:30', '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '10:00'];
const REST_PICKS: { value: RestPick; label: string }[] = [
  { value: 'min', label: '짧게' },
  { value: 'mid', label: '보통' },
  { value: 'max', label: '길게' },
];
const KIND: Record<(typeof BULK_MEALS)[number]['kind'], string> = { meal: '식사', shake: '셰이크', supplement: '보충제', workout: '운동' };
const md = (date: string) => {
  const d = parseDate(date);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY_LABEL[weekdayOf(date)]})`;
};

function useClock() {
  const [t, setT] = useState(() => new Date().toTimeString().slice(0, 5));
  useEffect(() => {
    const id = setInterval(() => setT(new Date().toTimeString().slice(0, 5)), 30_000);
    return () => clearInterval(id);
  }, []);
  return t;
}

// ───────── 오늘 운동 ─────────

function ChoosePlan() {
  const today = isoDate();
  const start = async (plan: CyclePlan) => {
    if (plan.caution && !(await ask(plan.caution, { title: plan.name, confirm: '이해했고 시작합니다' }))) return;
    actions.setCycle({ planId: plan.id, startedAt: today });
  };
  return (
    <section className="card today-card">
      <div className="today-kicker">오늘 운동</div>
      <h2 className="today-title">프로그램을 골라 시작하세요</h2>
      <p className="small dim">받은 PT 프로그램을 모듈(하루치 운동)로 나눠 차례로 추천합니다. 요일과 상관없이 오늘 하고 싶은 모듈을 골라도 됩니다.</p>
      <div className="plan-pick">
        {CYCLE_PLANS.map((p) => (
          <button key={p.id} type="button" className="plan-option" onClick={() => start(p)}>
            <b>{p.short}</b>
            <span>{p.summary}</span>
            <span className="plan-meta">주 {p.weeks[0]!.days.length}일 · 4주 · 시작하기 ›</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function TodayWorkout({ plan, week, day, label }: { plan: CyclePlan; week: number; day: CycleDay; label?: string }) {
  const [pick, setPick] = useState<RestPick>('mid');
  const [withAbs, setWithAbs] = useState(false);
  const b = dayBrief(day, pick);
  const abs = dayBrief(plan.abs, pick);
  const w = plan.weeks.find((x) => x.week === week)!;
  const start = () => {
    unlockAudio();
    setRun(startCycleRun({ planId: plan.id, week, dayId: day.id, withAbs, pick, date: isoDate() }, Date.now()));
    window.scrollTo(0, 0);
  };
  return (
    <section className="card today-card">
      <div className="today-kicker">
        {label ?? '오늘 운동'} · {plan.short} {week}주차
      </div>
      <h2 className="today-title">{day.label.replace(/^. · /, '')}</h2>
      <div className="today-facts">
        <span>
          <b>{b.exercises}</b>종목
        </span>
        <span>
          <b>{b.sets + (withAbs ? abs.sets : 0)}</b>세트
        </span>
        <span>
          약 <b>{b.minutes + (withAbs ? abs.minutes : 0)}</b>분
        </span>
        <span>휴식 {b.rest}</span>
      </div>
      <p className="today-goal">
        <span className="key-point-label">{w.theme}</span>
        {w.goal}
      </p>

      <div className="today-options">
        <div>
          <div className="opt-label">세트 사이 휴식</div>
          <Segmented value={pick} options={REST_PICKS} onChange={setPick} label="세트 사이 휴식" />
        </div>
        <label className="check-line">
          <input type="checkbox" checked={withAbs} onChange={(e) => setWithAbs(e.target.checked)} />
          <span>
            복근 운동 이어서 하기{' '}
            <span className="muted">
              +{abs.sets}세트 · 약 {abs.minutes}분
            </span>
          </span>
        </label>
      </div>
      <button className="btn primary big block" onClick={start}>
        ▶ 운동 시작
      </button>
      <p className="tiny muted" style={{ marginTop: 8 }}>
        세트를 끝낼 때마다 누르면 휴식 시간을 재고, 끝나면 소리·진동으로 다음 세트를 알려 줍니다.
      </p>

      <h3 className="section-title" style={{ marginTop: 20 }}>
        운동 순서
      </h3>
      <div className="ex-list">
        {[...day.exercises, ...(withAbs ? plan.abs.exercises : [])].map((e, i) => (
          <ExerciseBlock key={`${e.name}-${i}`} e={e} index={i} open={false} />
        ))}
      </div>
      {w.tips.length > 0 && (
        <details className="tips">
          <summary>이번 주 요령 {w.tips.length}가지</summary>
          <ul className="bullets small">
            {w.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function WorkoutSection() {
  const { data } = useStore();
  const today = isoDate();
  const diary = diaryOn(data.diary, today);
  const [pick, setPick] = useState<{ week: number; dayId: string } | null>(null);
  const [more, setMore] = useState(false);
  if (!data.cycle) return <ChoosePlan />;
  const plan = planOf(data.cycle.planId);
  const p = cycleProgress(plan, data.cycle, data.logs);

  if (!p.next && !pick)
    return (
      <section className="card today-card">
        <div className="today-kicker">오늘 운동 · {plan.short}</div>
        <h2 className="today-title">4주 사이클을 마쳤습니다</h2>
        <p className="small dim">
          {p.done}/{p.total}개 했습니다. 3주차에 잰 최대 무게를 기준으로 1주차 무게를 올려 다시 시작하세요.
        </p>
        <button className="btn primary big block" style={{ marginTop: 12 }} onClick={() => actions.setCycle({ planId: plan.id, startedAt: today })}>
          처음부터 다시 시작
        </button>
      </section>
    );

  // 오늘 이미 사이클 운동을 끝냈으면 완료를 먼저 보여 주고, 더 하고 싶으면 고를 수 있게 한다
  const names = new Set(plan.weeks.flatMap((w) => w.days.map((d) => cycleDayName(plan, w.week, d))));
  const doneLog = data.logs.find((l) => l.date === today && names.has(l.dayName));
  const doneToday = diary?.workout;
  if ((doneLog || doneToday) && !pick && !more)
    return (
      <section className="card today-card">
        <div className="today-kicker">
          오늘 운동 · {plan.short} · {p.done}/{p.total}개 완료
        </div>
        <h2 className="today-title">
          <span aria-hidden>✓ </span>오늘 운동 완료
        </h2>
        {doneToday && (
          <div className="today-facts">
            <span>
              <b>{durationText(doneToday.seconds)}</b>
            </span>
            <span>
              <b>{doneToday.sets}</b>세트
            </span>
            <span>
              볼륨 <b>{doneToday.volume.toLocaleString('ko-KR')}</b>kg
            </span>
          </div>
        )}
        <p className="small dim">{doneToday?.name ?? doneLog?.dayName}</p>
        {p.next && (
          <p className="today-goal">
            <span className="key-point-label">다음 추천</span>
            {p.next.week}주차 · {p.next.day.part}
          </p>
        )}
        <button className="btn ghost block" style={{ marginTop: 12 }} onClick={() => setMore(true)}>
          모듈 하나 더 하기
        </button>
      </section>
    );

  const chosen = pick ? findModule(plan, pick.week, pick.dayId) : null;
  const week = chosen ? pick!.week : p.next!.week;
  const day = chosen ?? p.next!.day;
  const isRecommended = !chosen || (p.next?.week === pick!.week && p.next.dayId === pick!.dayId);
  return (
    <>
      <ModulePicker plan={plan} progress={p} current={{ week, dayId: day.id }} onPick={(w, d) => setPick({ week: w, dayId: d })} />
      <TodayWorkout plan={plan} week={week} day={day} label={isRecommended ? `추천 · ${p.done + 1}번째` : '직접 고른 운동'} />
    </>
  );
}

/** 오늘 할 모듈 고르기: 순서상 남은 모듈을 칩으로, 나머지는 '전체 모듈'에서 */
function ModulePicker({
  plan,
  progress,
  current,
  onPick,
}: {
  plan: CyclePlan;
  progress: ReturnType<typeof cycleProgress>;
  current: { week: number; dayId: string };
  onPick: (week: number, dayId: string) => void;
}) {
  const left = progress.rows.filter((r) => r.status !== 'done');
  const seen = new Set<string>();
  const chips = left.filter((r) => {
    const k = `${r.week}-${r.dayId}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return (
    <section className="card module-pick">
      <div className="card-head">
        <div>
          <h2>오늘 할 모듈</h2>
          <div className="sub">
            추천은 내 순서의 다음 모듈입니다. 다른 걸 먼저 해도 됩니다 · {progress.done}/{progress.total}개 완료
          </div>
        </div>
        <a className="btn sm ghost" href={`#/cycle?tab=${plan.id}`}>
          순서 바꾸기 ›
        </a>
      </div>
      <div className="module-chips" role="group" aria-label="남은 모듈">
        {chips.slice(0, 8).map((r) => {
          const on = r.week === current.week && r.dayId === current.dayId;
          return (
            <button key={r.id} type="button" className={`module-chip${on ? ' on' : ''}`} aria-pressed={on} onClick={() => onPick(r.week, r.dayId)}>
              <b>{r.day.part}</b>
              <span>
                {r.week}주차{r.status === 'next' ? ' · 추천' : ''}
              </span>
            </button>
          );
        })}
      </div>
      <label className="field" style={{ marginTop: 10 }}>
        <span>전체 모듈에서 고르기</span>
        <select
          className="input"
          value={`${current.week}|${current.dayId}`}
          onChange={(e) => {
            const [w, d] = e.target.value.split('|');
            onPick(Number(w), d!);
          }}
        >
          {plan.weeks.map((w) => (
            <optgroup key={w.week} label={`${w.week}주차 · ${w.theme}`}>
              {w.days.map((d) => (
                <option key={d.id} value={`${w.week}|${d.id}`}>
                  {d.part} ({d.label.split(' · ')[0]}요일 자리)
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
    </section>
  );
}

// ───────── 하루 식단 시간표 ─────────

function Timeline() {
  const { data } = useStore();
  const today = isoDate();
  const clock = useClock();
  const [wake, setWake] = useState(() => localStorage.getItem(WAKE_KEY) ?? '07:00');
  const meals = shiftMeals(BULK_MEALS, wake);
  const now = currentIndex(meals, clock);
  const checked = new Set(diaryOn(data.diary, today)?.meals ?? []);
  const food = meals.filter((m) => m.kind !== 'workout');
  const eaten = food.filter((m) => checked.has(m.key));
  const carb = eaten.reduce((s, m) => s + m.carbG, 0);
  const protein = eaten.reduce((s, m) => s + m.proteinG, 0);
  const totalCarb = food.reduce((s, m) => s + m.carbG, 0);
  const totalProtein = food.reduce((s, m) => s + m.proteinG, 0);

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>하루 식단 시간표</h2>
          <div className="sub">벌킹 식단표 · 챙긴 끼니를 누르세요</div>
        </div>
        <label className="wake">
          <span className="tiny muted">기상</span>
          <select
            className="input sm"
            value={wake}
            onChange={(e) => {
              setWake(e.target.value);
              localStorage.setItem(WAKE_KEY, e.target.value);
            }}
          >
            {WAKES.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="meal-progress">
        <div>
          <b>{eaten.length}</b>/{food.length} 챙김
        </div>
        <div className="meal-bars">
          <span>
            탄수화물 {carb}/{totalCarb}g
            <i className="mini-bar">
              <i style={{ width: `${Math.round((carb / Math.max(1, totalCarb)) * 100)}%` }} />
            </i>
          </span>
          <span>
            단백질 {protein}/{totalProtein}g
            <i className="mini-bar">
              <i style={{ width: `${Math.round((protein / Math.max(1, totalProtein)) * 100)}%` }} />
            </i>
          </span>
        </div>
      </div>

      <ol className="timeline">
        {meals.map((m, i) => {
          const isWorkout = m.kind === 'workout';
          const on = checked.has(m.key);
          return (
            <li
              key={m.key}
              className={`${i === now ? 'now' : i < now ? 'past' : ''}${isWorkout ? ' workout' : ''}${on ? ' checked' : ''}`}
              aria-current={i === now ? 'time' : undefined}
            >
              <div className="tl-time">
                <b>{m.time}</b>
                <span>{i === now ? '다음' : KIND[m.kind]}</span>
              </div>
              <div className="tl-body">
                <div className="tl-title">
                  {m.title}
                  {(m.carbG > 0 || m.proteinG > 0) && (
                    <span className="tl-macro">
                      탄 {m.carbG}g · 단 {m.proteinG}g
                    </span>
                  )}
                </div>
                {m.foods.length > 0 && <div className="tl-foods">{m.foods.join(' + ')}</div>}
                {isWorkout && <div className="tl-foods">위 「오늘 운동」을 타이머로 진행합니다</div>}
                {m.supplements.length > 0 && <div className="tl-supp">{m.supplements.join(' · ')}</div>}
                {m.note && <div className="tl-supp">{m.note}</div>}
              </div>
              {!isWorkout && (
                <button
                  type="button"
                  className="tl-check"
                  aria-pressed={on}
                  aria-label={`${m.time} ${m.title} 챙김`}
                  onClick={() => actions.saveDiary(today, { meals: toggleMeal([...checked], m.key) })}
                >
                  {on ? '✓' : ''}
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <details className="tips">
        <summary>음식 고르기 · 조정 규칙</summary>
        <dl className="guide-summary small" style={{ marginTop: 8 }}>
          {BULK_FOODS.map((f) => (
            <div key={f.label} style={{ display: 'contents' }}>
              <dt>{f.label}</dt>
              <dd>{f.items}</dd>
            </div>
          ))}
        </dl>
        <ul className="bullets small" style={{ marginTop: 10 }}>
          {BULK_RULES.map((r) => (
            <li key={r}>{r}</li>
          ))}
          <li>표의 g은 음식 무게가 아니라 탄수화물·단백질 양입니다(탄수화물 60g ≈ 밥 2/3공기).</li>
        </ul>
        <p className="tiny muted" style={{ marginTop: 8 }}>
          보충제·약국 제품은 받은 식단표 그대로이며 앱이 권하는 것은 아닙니다. 먹기 전에 의사·약사와 상의하세요.
        </p>
      </details>
    </section>
  );
}

// ───────── 화면 ─────────

export default function Day() {
  const { data } = useStore();
  const run = useCycleRun();
  const [finished, setFinished] = useState<Finished | null>(null);
  const today = isoDate();
  const diary = diaryOn(data.diary, today);

  if (run)
    return (
      <CyclePlayer
        run={run}
        onEnd={(f) => {
          setRun(null);
          setFinished(f);
          window.scrollTo(0, 0);
        }}
      />
    );

  if (finished)
    return (
      <>
        <div className="page-head">
          <div>
            <h1>운동 끝</h1>
            <p>{md(finished.run.date)}</p>
          </div>
        </div>
        <FinishDiary finished={finished} existing={diaryOn(data.diary, finished.run.date)} onClose={() => setFinished(null)} />
      </>
    );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>오늘 하루</h1>
          <p>{md(today)} · 운동 · 식단 · 다이어리</p>
        </div>
        <a className="btn sm ghost" href="#/cycle">
          4주 사이클 ›
        </a>
      </div>
      <WorkoutSection />
      <Timeline />
      <section className="card">
        <div className="card-head">
          <div>
            <h2>오늘 다이어리</h2>
            <div className="sub">{diary?.workout ? `${diary.workout.name} · ${durationText(diary.workout.seconds)}` : '컨디션 · 잠 · 아픈 곳 · 메모'}</div>
          </div>
        </div>
        <DayDiary key={diary?.id ?? 'new'} date={today} entry={diary} />
      </section>
    </>
  );
}
