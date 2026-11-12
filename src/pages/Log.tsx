import { useMemo, useState } from 'react';
import { ColumnChart } from '../components/charts';
import { HowTo } from '../components/HowTo';
import { Card, Empty, NumberInput, Stat } from '../components/ui';
import { useDerived } from '../lib/derived';
import { exerciseById, exerciseName } from '../lib/exercises';
import { fmt, isoDate, longDate, shortDate } from '../lib/format';
import { finishDraft, nextDayIndex, startDraft } from '../lib/session';
import { actions } from '../lib/store';
import { lastSetsOf, logTotals, weeklyStats } from '../lib/training';
import type { WorkoutDraft, WorkoutLog } from '../lib/types';

const HINT_DOT = { first: 'warn', increase: 'good', hold: 'warn', reduce: 'bad' } as const;

function ActiveWorkout({ draft, logs, homeOnly }: { draft: WorkoutDraft; logs: WorkoutLog[]; homeOnly: boolean }) {
  const [error, setError] = useState('');
  const patchSet = (ei: number, si: number, key: 'weight' | 'reps', v: string) =>
    actions.setDraft({
      ...draft,
      exercises: draft.exercises.map((ex, i) => (i !== ei ? ex : { ...ex, sets: ex.sets.map((s, j) => (j === si ? { ...s, [key]: v } : s)) })),
    });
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
          <h1>{draft.dayName}</h1>
          <p>
            {done}/{total}세트 입력 · 입력 내용은 자동 저장됩니다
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
            <Card key={`${ex.exerciseId}-${ei}`} title={exerciseName(ex.exerciseId)} sub={`목표 ${ex.target}${lastText ? ` · 지난번 ${lastText}` : ''}`}>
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

      {error && <div className="notice error">{error}</div>}
      <div className="row">
        <button
          className="btn"
          onClick={() => {
            if (confirm('진행 중인 운동을 취소할까요? 입력한 내용이 사라집니다.')) actions.setDraft(null);
          }}
        >
          취소
        </button>
        <button className="btn primary grow" onClick={finish}>
          운동 완료 · 저장
        </button>
      </div>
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
            onClick={() => {
              if (confirm(`${longDate(log.date)} ${log.dayName} 기록을 삭제할까요?`)) actions.deleteLog(log.id);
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

  if (draft) return <ActiveWorkout draft={draft} logs={logs} homeOnly={data.profile?.equipment === 'home'} />;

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
      </div>

      <div className="cols">
        <div className="stack">
          {routine && routine.days.length > 0 ? (
            <Card title="운동 시작" sub={routine.name}>
              <label className="field" style={{ marginBottom: 10 }}>
                <span>날짜</span>
                <input className="input" type="date" value={date} max={isoDate()} onChange={(e) => e.target.value && setDate(e.target.value)} />
              </label>
              <div className="stack" style={{ gap: 8 }}>
                {routine.days.map((d, i) => (
                  <button key={d.id} className={`btn block ${i === nextIdx ? 'primary' : ''}`} style={{ justifyContent: 'space-between' }} disabled={d.exercises.length === 0} onClick={() => actions.setDraft(startDraft(d, logs, date))}>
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

          <Card title="주간 세트 수" sub="최근 8주 · 주 시작일 기준">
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
