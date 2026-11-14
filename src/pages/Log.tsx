import { ask } from '../components/Dialog';
import { useEffect, useMemo, useState } from 'react';
import { DELOAD_AFTER_WEEKS, consecutiveTrainingWeeks, deloadThisWeek, effortText, fmtClock, restFor } from '../lib/effort';
import { BLOCK } from '../lib/periodization';
import { ColumnChart } from '../components/charts';
import { ExercisePicker } from '../components/ExercisePicker';
import { HowTo } from '../components/HowTo';
import { Card, Empty, NumberInput, Stat } from '../components/ui';
import { useDerived } from '../lib/derived';
import { exerciseById, exerciseName } from '../lib/exercises';
import { fmt, isoDate, longDate, shortDate } from '../lib/format';
import { addToDraft, dayFromDraft, draftDiffers, moveInDraft, removeFromDraft, replaceInDraft } from '../lib/customize';
import { draftOptions, finishDraft, nextDayIndex, startDraft } from '../lib/session';
import { actions } from '../lib/store';
import { lastSetsOf, logTotals, weeklyStats } from '../lib/training';
import type { Routine, WorkoutDraft, WorkoutLog } from '../lib/types';

const HINT_DOT = { first: 'warn', increase: 'good', hold: 'warn', reduce: 'bad' } as const;

interface Rest {
  endAt: number;
  total: number;
  name: string;
}

/** 세트 사이 휴식 타이머. 화면 아래에 붙어 남은 시간을 보여 주고, 끝나면 진동한다. */
function RestTimer({ rest, onChange }: { rest: Rest; onChange: (r: Rest | null) => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const left = (rest.endAt - now) / 1000;
  const over = left <= 0;
  useEffect(() => {
    if (over) navigator.vibrate?.([200, 100, 200]);
  }, [over]);
  return (
    <div className={`rest-bar ${over ? 'over' : ''}`} role="timer" aria-live="polite">
      <div className="grow">
        <div className="tiny">{over ? '휴식 끝 · 다음 세트' : `휴식 · ${rest.name}`}</div>
        <div className="rest-clock">{over ? '0:00' : fmtClock(left)}</div>
        <div className="rest-track" aria-hidden>
          <i style={{ width: `${Math.min(100, Math.max(0, (1 - left / rest.total) * 100))}%` }} />
        </div>
      </div>
      {!over && (
        <>
          <button className="btn sm" onClick={() => onChange({ ...rest, endAt: rest.endAt - 15000 })} aria-label="15초 줄이기">
            −15
          </button>
          <button className="btn sm" onClick={() => onChange({ ...rest, endAt: rest.endAt + 15000, total: rest.total + 15 })} aria-label="15초 늘리기">
            +15
          </button>
        </>
      )}
      <button className="btn sm primary" onClick={() => onChange(null)}>
        {over ? '닫기' : '건너뛰기'}
      </button>
    </div>
  );
}

function ActiveWorkout({ draft, logs, homeOnly, routine }: { draft: WorkoutDraft; logs: WorkoutLog[]; homeOnly: boolean; routine: Routine | null }) {
  const [error, setError] = useState('');
  const [rest, setRest] = useState<Rest | null>(null);
  const [tools, setTools] = useState<number | null>(null);
  const [savedToRoutine, setSavedToRoutine] = useState(false);
  // 시작한 루틴 날(예전 초안은 이름으로 찾는다)
  const dayIdx = routine ? routine.days.findIndex((d) => (draft.dayId ? d.id === draft.dayId : d.name === draft.dayName)) : -1;
  const routineDay = routine && dayIdx >= 0 ? routine.days[dayIdx]! : null;
  const changed = !!routineDay && draftDiffers(draft, routineDay);
  const ids = draft.exercises.map((x) => x.exerciseId);
  const edit = (d: WorkoutDraft) => {
    actions.setDraft(d);
    setSavedToRoutine(false);
  };
  const removeEx = async (i: number) => {
    const ex = draft.exercises[i]!;
    if (ex.sets.some((s) => s.reps.trim()) && !(await ask(`${exerciseName(ex.exerciseId)}에 적은 기록이 있습니다. 오늘 운동에서 뺄까요?`, { confirm: '빼기', danger: true }))) return;
    edit(removeFromDraft(draft, i));
    setTools(null);
  };
  const saveToRoutine = () => {
    if (!routine || !routineDay) return;
    actions.setRoutine({ ...routine, days: routine.days.map((d, j) => (j === dayIdx ? dayFromDraft(draft, routineDay) : d)) });
    setSavedToRoutine(true);
  };
  const patchSet = (ei: number, si: number, key: 'weight' | 'reps', v: string) => {
    const ex = draft.exercises[ei]!;
    // 세트 횟수를 처음 적는 순간 그 종목의 권장 휴식으로 타이머를 시작한다
    if (key === 'reps' && !ex.sets[si]?.reps && v) {
      const r = restFor(ex.exerciseId);
      setRest({ endAt: Date.now() + r.seconds * 1000, total: r.seconds, name: exerciseName(ex.exerciseId) });
    }
    actions.setDraft({
      ...draft,
      exercises: draft.exercises.map((x, i) => (i !== ei ? x : { ...x, sets: x.sets.map((s, j) => (j === si ? { ...s, [key]: v } : s)) })),
    });
  };
  const addSet = (ei: number) =>
    actions.setDraft({
      ...draft,
      exercises: draft.exercises.map((ex, i) => (i !== ei ? ex : { ...ex, sets: [...ex.sets, { weight: ex.sets[ex.sets.length - 1]?.weight ?? '', reps: '' }] })),
    });
  const removeSet = (ei: number, si: number) =>
    actions.setDraft({ ...draft, exercises: draft.exercises.map((ex, i) => (i !== ei ? ex : { ...ex, sets: ex.sets.filter((_, j) => j !== si) })) });

  const done = draft.exercises.reduce((a, ex) => a + ex.sets.filter((s) => parseFloat(s.reps) > 0).length, 0);
  const total = draft.exercises.reduce((a, ex) => a + ex.sets.length, 0);

  const finish = () => {
    const log = finishDraft(draft);
    if (!log) return setError('횟수를 한 세트 이상 입력해야 저장할 수 있습니다.');
    actions.addLog(log);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>
            {draft.dayName}
            {draft.deload && <span className="chip solid" style={{ marginLeft: 8, verticalAlign: 'middle' }}>디로드</span>}
            {draft.blockWeek && draft.blockWeek !== 4 && (
              <span className="chip" style={{ marginLeft: 8, verticalAlign: 'middle' }}>
                블록 {draft.blockWeek}주 · {BLOCK[draft.blockWeek].name}
              </span>
            )}
          </h1>
          <p>
            {done}/{total}세트 입력 · 횟수를 적으면 휴식 타이머가 시작됩니다
          </p>
        </div>
        <input className="input" style={{ width: 150, height: 38, fontSize: 14 }} type="date" value={draft.date} max={isoDate()} aria-label="운동 날짜" onChange={(e) => e.target.value && actions.setDraft({ ...draft, date: e.target.value })} />
      </div>

      <div className="cols">
        {draft.exercises.map((ex, ei) => {
          const info = exerciseById(ex.exerciseId);
          const last = lastSetsOf(logs, ex.exerciseId);
          const lastText = last ? last.map((s) => (s.weight > 0 ? `${fmt(s.weight)}×${s.reps}` : `${s.reps}`)).join(', ') : null;
          return (
            <Card
              key={`${ex.exerciseId}-${ei}`}
              title={exerciseName(ex.exerciseId)}
              sub={`목표 ${ex.target}${lastText ? ` · 지난번 ${lastText}` : ''}`}
              action={
                <button className="icon-btn" onClick={() => setTools(tools === ei ? null : ei)} aria-expanded={tools === ei} aria-label={`${exerciseName(ex.exerciseId)} 조정`}>
                  ⋯
                </button>
              }
            >
              {tools === ei && (
                <div className="ex-tools">
                  <div className="row wrap" style={{ gap: 6 }}>
                    <button className="btn sm" disabled={ei === 0} onClick={() => (edit(moveInDraft(draft, ei, -1)), setTools(ei - 1))}>
                      ↑ 먼저 하기
                    </button>
                    <button className="btn sm" disabled={ei === draft.exercises.length - 1} onClick={() => (edit(moveInDraft(draft, ei, 1)), setTools(ei + 1))}>
                      ↓ 나중에 하기
                    </button>
                    <button className="btn sm danger" onClick={() => removeEx(ei)}>
                      오늘 빼기
                    </button>
                  </div>
                  {ex.sets.some((s) => s.reps.trim()) ? (
                    <p className="tiny muted">이미 횟수를 적은 종목은 교체할 수 없습니다. 빼고 새로 더하세요.</p>
                  ) : (
                    <ExercisePicker
                      label={`${exerciseName(ex.exerciseId)} 교체`}
                      placeholder="다른 종목으로 교체 (기구가 비었을 때 등)"
                      homeOnly={homeOnly}
                      replacing={ex.exerciseId}
                      exclude={ids}
                      onPick={(id) => {
                        const next = replaceInDraft(draft, ei, id, logs);
                        if (next) edit(next);
                        setTools(null);
                      }}
                    />
                  )}
                </div>
              )}
              <div className="effort-line tiny">
                <span>
                  강도 <b>{effortText(ex.exerciseId, draft.deload)}</b>
                </span>
                <span>
                  휴식 <b>{restFor(ex.exerciseId).label}</b>
                </span>
              </div>
              {ex.hint && (
                <div className="verdict small" style={{ marginBottom: 10 }}>
                  <span className={`dot ${HINT_DOT[ex.hint.kind]}`} aria-hidden />
                  <span>
                    {ex.hint.kind === 'increase' && <b>증량 </b>}
                    {ex.hint.kind === 'reduce' && <b>감량 </b>}
                    {ex.hint.message}
                  </span>
                </div>
              )}
              <div className="set-grid tiny muted">
                <span />
                <span style={{ textAlign: 'center' }}>{info?.bodyweight ? '추가 중량 kg' : '무게 kg'}</span>
                <span style={{ textAlign: 'center' }}>{info?.timed ? '시간 초' : '횟수'}</span>
                <span />
              </div>
              {ex.sets.map((s, si) => (
                <div className="set-grid" key={si}>
                  <span className="n">{si + 1}</span>
                  <NumberInput small value={s.weight} onChange={(v) => patchSet(ei, si, 'weight', v)} placeholder={info?.bodyweight ? '0' : '–'} />
                  <NumberInput small value={s.reps} onChange={(v) => patchSet(ei, si, 'reps', v)} placeholder="–" />
                  <button className="icon-btn" onClick={() => removeSet(ei, si)} aria-label={`${si + 1}세트 삭제`} disabled={ex.sets.length <= 1}>
                    ✕
                  </button>
                </div>
              ))}
              <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => addSet(ei)}>
                + 세트 추가
              </button>
              <div style={{ marginTop: 10 }}>
                <HowTo exerciseId={ex.exerciseId} homeOnly={homeOnly} />
              </div>
            </Card>
          );
        })}
      </div>

      <Card title="종목 더하기" sub="오늘만 더하거나, 아래에서 루틴에도 저장할 수 있습니다">
        <ExercisePicker label="오늘 운동에 종목 추가" placeholder="+ 종목 추가" homeOnly={homeOnly} exclude={ids} onPick={(id) => edit(addToDraft(draft, id, logs))} />
      </Card>

      {routineDay && (changed || savedToRoutine) && (
        <div className="notice">
          {savedToRoutine ? (
            <>오늘 구성을 루틴의 「{routineDay.name}」에 저장했습니다. 다음부터 이 구성으로 시작합니다.</>
          ) : (
            <>
              오늘 구성이 루틴에 저장된 「{routineDay.name}」 구성과 다릅니다. 오늘만 이렇게 하려면 그대로 두고, 다음에도 쓰려면 루틴에 저장하세요.
              {draft.deload ? ' 디로드라 줄인 세트 수는 저장하지 않습니다.' : ''}
              <div style={{ marginTop: 8 }}>
                <button className="btn sm" onClick={saveToRoutine}>
                  이 구성을 루틴에 저장
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {error && <div className="notice error">{error}</div>}
      <div className="row">
        <button
          className="btn"
          onClick={async () => {
            if (await ask('진행 중인 운동을 취소할까요? 입력한 내용이 사라집니다.', { confirm: '운동 취소', cancel: '계속하기', danger: true })) actions.setDraft(null);
          }}
        >
          취소
        </button>
        <button className="btn primary grow" onClick={finish}>
          운동 완료 · 저장
        </button>
      </div>
      {rest && <RestTimer rest={rest} onChange={setRest} />}
    </>
  );
}

function LogItem({ log }: { log: WorkoutLog }) {
  const t = logTotals(log);
  return (
    <li>
      <details>
        <summary className="row between">
          <span>
            <b>{shortDate(log.date)}</b> <span className="dim">{log.dayName}</span>
          </span>
          <span className="small muted">
            {t.sets}세트 · {Math.round(t.tonnage).toLocaleString('ko-KR')}kg ▾
          </span>
        </summary>
        <div className="stack small" style={{ gap: 4, marginTop: 8 }}>
          {log.exercises.map((ex, i) => (
            <div key={i} className="row between" style={{ alignItems: 'flex-start' }}>
              <span>{exerciseName(ex.exerciseId)}</span>
              <span className="muted" style={{ textAlign: 'right' }}>
                {ex.sets.map((s) => (s.weight > 0 ? `${fmt(s.weight)}×${s.reps}` : `${s.reps}`)).join(', ')}
              </span>
            </div>
          ))}
          <button
            className="btn ghost sm danger"
            style={{ alignSelf: 'flex-end' }}
            onClick={async () => {
              if (await ask(`${longDate(log.date)} ${log.dayName} 기록을 삭제할까요?`, { confirm: '삭제', danger: true })) actions.deleteLog(log.id);
            }}
          >
            기록 삭제
          </button>
        </div>
      </details>
    </li>
  );
}

export default function Log() {
  const { data } = useDerived();
  const { routine, logs, draft } = data;
  const [date, setDate] = useState(isoDate());
  const [shown, setShown] = useState(10);
  const weeks = useMemo(() => weeklyStats(logs, 8), [logs]);
  // 디로드: 블록 4주차이거나, (블록을 안 쓰면) 6주 이상 이어서 운동했거나 이번 주가 디로드 주이면 기본으로 켠다
  const streak = consecutiveTrainingWeeks(logs, date);
  const thisWeekIsDeload = deloadThisWeek(logs, date);
  const opts = routine ? draftOptions(routine, logs, date) : {};
  const [deloadChoice, setDeloadChoice] = useState<boolean | null>(null);
  const deload = deloadChoice ?? !!opts.deload;

  if (draft) return <ActiveWorkout draft={draft} logs={logs} homeOnly={data.profile?.equipment === 'home'} routine={data.routine} />;

  const nextIdx = routine ? nextDayIndex(routine, logs) : 0;
  const thisWeek = weeks[weeks.length - 1]!;
  const history = [...logs].reverse();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>운동 기록</h1>
          <p>{logs.length ? `총 ${logs.length}회 기록` : '첫 운동을 기록해 보세요'}</p>
        </div>
        <a className="btn sm" href="#/stats">
          운동 현황 ›
        </a>
      </div>

      <div className="cols">
        <div className="stack">
          {routine && routine.days.length > 0 ? (
            <Card title="운동 시작" sub={routine.name}>
              <label className="field" style={{ marginBottom: 10 }}>
                <span>날짜</span>
                <input className="input" type="date" value={date} max={isoDate()} onChange={(e) => e.target.value && setDate(e.target.value)} />
              </label>
              {opts.blockWeek && (
                <div className="notice" style={{ marginBottom: 10 }}>
                  <b>
                    블록 {opts.blockWeek}주차 · {BLOCK[opts.blockWeek].name}
                  </b>{' '}
                  {BLOCK[opts.blockWeek].message}
                </div>
              )}
              {!routine.block && (streak >= DELOAD_AFTER_WEEKS || thisWeekIsDeload || deloadChoice) && (
                <div className="notice" style={{ marginBottom: 10 }}>
                  {thisWeekIsDeload ? (
                    <>이번 주는 디로드 주입니다.</>
                  ) : (
                    <>
                      <b>{streak}주</b> 동안 쉬지 않고 운동했습니다. 한 주는 세트를 절반으로 줄이고 여유를 더 둬서 피로를 풀어 주세요(디로드).
                    </>
                  )}
                </div>
              )}
              <label className="row small" style={{ gap: 8, marginBottom: 10, cursor: 'pointer' }}>
                <input type="checkbox" checked={deload} onChange={(e) => setDeloadChoice(e.target.checked)} />
                디로드로 시작 (세트 절반 · 무게 유지 · 3–4회 여유)
              </label>
              <div className="stack" style={{ gap: 8 }}>
                {routine.days.map((d, i) => (
                  <button key={d.id} className={`btn block ${i === nextIdx ? 'primary' : ''}`} style={{ justifyContent: 'space-between' }} disabled={d.exercises.length === 0} onClick={() => actions.setDraft(startDraft(d, logs, date, { deload, blockWeek: opts.blockWeek }))}>
                    <span>{d.name}</span>
                    <span className="small" style={{ opacity: 0.7, fontWeight: 500 }}>
                      {i === nextIdx ? '다음 차례 · ' : ''}
                      {d.exercises.length}종목
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          ) : (
            <Empty
              title="루틴을 먼저 정해 주세요"
              desc="루틴이 있어야 그날 할 종목과 목표 세트가 채워집니다."
              action={
                <a className="btn primary" href="#/routine">
                  루틴 추천 받기
                </a>
              }
            />
          )}

          <Card
            title="주간 세트 수"
            sub="최근 8주 · 주 시작일 기준"
            action={
              <a className="btn ghost sm" href="#/stats?view=month">
                달력 ›
              </a>
            }
          >
            <div className="stats" style={{ marginBottom: 12 }}>
              <Stat label="이번 주 운동" value={thisWeek.sessions} unit="회" />
              <Stat label="이번 주 세트" value={thisWeek.sets} unit="세트" />
              <Stat label="이번 주 볼륨" value={(Math.round(thisWeek.tonnage / 100) / 10).toLocaleString('ko-KR')} unit="t" />
            </div>
            <ColumnChart unit="세트" data={weeks.map((w) => ({ label: shortDate(w.week), value: w.sets, tip: `${shortDate(w.week)} 주 · ${w.sessions}회 운동` }))} />
          </Card>
        </div>

        <Card title="지난 기록" sub={history.length ? '눌러서 세부 내용 보기' : undefined}>
          {history.length === 0 ? (
            <p className="small dim">아직 기록이 없습니다.</p>
          ) : (
            <>
              <ul className="list">
                {history.slice(0, shown).map((l) => (
                  <LogItem key={l.id} log={l} />
                ))}
              </ul>
              {history.length > shown && (
                <button className="btn ghost block sm" style={{ marginTop: 8 }} onClick={() => setShown(shown + 20)}>
                  더 보기 ({history.length - shown}개 남음)
                </button>
              )}
            </>
          )}
        </Card>
      </div>
    </>
  );
}
