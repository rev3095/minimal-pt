import { useMemo, useState } from 'react';
import { MeterRow } from '../components/charts';
import { HowTo } from '../components/HowTo';
import { Card, Empty, Segmented, StatusChip, type Tone } from '../components/ui';
import type { BodyAnalysis } from '../lib/body';
import { useDerived } from '../lib/derived';
import { evaluateRoutine, type RoutineEvaluation, type Status } from '../lib/evaluate';
import { EXERCISES, exerciseById, exerciseName, prescription } from '../lib/exercises';
import { GOAL_DESC, GOAL_LABEL, MUSCLES, MUSCLE_LABEL, round, uid } from '../lib/format';
import { sourceById, sourcesIn } from '../lib/sources';

const SOURCES = sourcesIn('training');
import { CARDIO_BY_GOAL, WHO_CARDIO_MAX, WHO_CARDIO_MIN, cardioMinutes, recommendPrograms, toRoutine, type Recommendation } from '../lib/programs';
import { actions } from '../lib/store';
import type { Goal, Profile, Routine as RoutineT, RoutineDay } from '../lib/types';

const STATUS_TONE: Record<Status, Tone> = { good: 'good', warn: 'warn', bad: 'bad' };
const STATUS_TEXT: Record<Status, string> = { good: '좋음', warn: '보완', bad: '부족' };

function GoalPicker({ profile, analysis, hasRoutine }: { profile: Profile; analysis: BodyAnalysis; hasRoutine: boolean }) {
  const value: Goal | 'auto' = profile.goalOverride ?? 'auto';
  const set = (v: Goal | 'auto') => {
    const goalOverride = v === 'auto' ? undefined : v;
    actions.setProfile({ ...profile, goalOverride });
  };
  return (
    <Card title="목표" sub={`인바디 분석 추천: ${GOAL_LABEL[analysis.suggestedGoal]}`}>
      <Segmented
        value={value}
        onChange={set}
        label="목표 선택"
        options={[{ value: 'auto' as const, label: '추천대로' }, ...(Object.keys(GOAL_LABEL) as Goal[]).map((g) => ({ value: g, label: GOAL_LABEL[g] }))]}
      />
      <p className="small dim" style={{ marginTop: 10 }}>
        <b>{GOAL_LABEL[analysis.goal]}</b> — {GOAL_DESC[analysis.goal]}.{' '}
        {profile.goalOverride && profile.goalOverride !== analysis.suggestedGoal ? '직접 고른 목표로 추천과 평가를 맞춥니다.' : analysis.reasons[0]}
      </p>
      {hasRoutine && <p className="tiny muted" style={{ marginTop: 6 }}>목표를 바꾸면 평가 기준(권장 세트 범위·유산소)이 함께 바뀝니다.</p>}
    </Card>
  );
}

function ProgramCard({ rec, best, onPick }: { rec: Recommendation; best: boolean; onPick: () => void }) {
  const p = rec.program;
  const fit = Math.max(0, Math.min(100, Math.round(rec.score)));
  return (
    <Card>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="title-lg">{p.name}</span>
            {best && <span className="chip solid">추천</span>}
          </div>
          <p className="small dim" style={{ marginTop: 2 }}>
            {p.summary}
          </p>
        </div>
        <div style={{ textAlign: 'right', flex: 'none' }}>
          <div className="tiny muted">적합도</div>
          <div style={{ fontSize: 20, fontWeight: 650 }}>{fit}</div>
        </div>
      </div>
      <div className="row wrap" style={{ gap: 6, margin: '10px 0' }}>
        {p.days.map((d, i) => (
          <span key={i} className="chip">
            {d.name}
          </span>
        ))}
      </div>
      {(rec.reasons.length > 0 || rec.cautions.length > 0) && (
        <div className="stack" style={{ gap: 6 }}>
          {rec.reasons.map((r, i) => (
            <div key={`r${i}`} className="verdict">
              <span className="dot good" aria-hidden />
              <span>{r}</span>
            </div>
          ))}
          {rec.cautions.map((r, i) => (
            <div key={`c${i}`} className="verdict">
              <span className="dot warn" aria-hidden />
              <span className="dim">주의: {r}</span>
            </div>
          ))}
        </div>
      )}
      <p className="tiny muted" style={{ marginTop: 10 }}>
        근거: {p.basis} ({p.refs.map((id) => sourceById(id).label).join(', ')})
      </p>
      <button className={`btn block ${best ? 'primary' : ''}`} style={{ marginTop: 14 }} onClick={onPick}>
        이 프로그램으로 시작
      </button>
    </Card>
  );
}

function SourcesCard() {
  return (
    <Card title="루틴 구성 근거" sub="특정 매체의 루틴을 옮기지 않고, 공개된 지침과 메타분석의 처방 기준에 맞춰 구성했습니다.">
      <details>
        <summary className="small">참고 문헌 {SOURCES.length}건 보기</summary>
        <div className="stack" style={{ gap: 10, marginTop: 10 }}>
          {SOURCES.map((s) => (
            <div key={s.id}>
              <a className="small" href={s.url} target="_blank" rel="noreferrer">
                {s.label}
              </a>
              <div className="tiny dim">{s.usedFor}</div>
              <div className="tiny muted">{s.citation}</div>
            </div>
          ))}
        </div>
      </details>
      <p className="tiny muted" style={{ marginTop: 10 }}>
        일반적인 건강한 성인 기준입니다. 통증이나 질환이 있으면 운동 전에 전문가와 상의하세요.
      </p>
    </Card>
  );
}

function EvaluationCard({ ev }: { ev: RoutineEvaluation }) {
  return (
    <Card title="루틴 평가" sub="볼륨·빈도·균형·세션 길이·목표 적합성">
      <div className="score-ring">
        <span className="hero-num">{ev.score}</span>
        <span className="of">/ 100점 · {ev.grade}등급</span>
      </div>
      <ul className="list" style={{ marginTop: 14 }}>
        {ev.items.map((it) => (
          <li key={it.key}>
            <div className="row between">
              <span style={{ fontWeight: 550 }}>
                {it.label}{' '}
                <span className="muted small">
                  {it.score}/{it.max}
                </span>
              </span>
              <StatusChip tone={STATUS_TONE[it.status]}>{STATUS_TEXT[it.status]}</StatusChip>
            </div>
            <p className="small dim" style={{ marginTop: 2 }}>
              {it.message}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function VolumeCard({ ev }: { ev: RoutineEvaluation }) {
  const max = Math.max(24, ...MUSCLES.map((m) => Math.max(ev.weeklySets[m], ev.targets[m][1]))) * 1.08;
  return (
    <Card title="부위별 주간 세트" sub={`총 ${ev.totalSets}세트 · 협응근은 0.5세트로 계산`}>
      {MUSCLES.map((m) => {
        const v = ev.weeklySets[m];
        const [lo, hi] = ev.targets[m];
        const state = v < lo ? '부족' : v > hi ? '과다' : '적정';
        return (
          <MeterRow
            key={m}
            name={MUSCLE_LABEL[m]}
            value={v}
            max={max}
            band={[lo, hi]}
            figure={`${round(v)}세트`}
            note={<small>{state}</small>}
            tip={`권장 ${lo}–${hi}세트 · 주 ${ev.frequency[m]}회 자극`}
          />
        );
      })}
      <p className="tiny muted" style={{ marginTop: 6 }}>
        연한 띠가 현재 경력·목표의 권장 범위입니다.
      </p>
    </Card>
  );
}

function DayEditor({ day, onChange, onRemove, homeOnly }: { day: RoutineDay; onChange: (d: RoutineDay) => void; onRemove: () => void; homeOnly: boolean }) {
  const [adding, setAdding] = useState('');
  const setSets = (i: number, delta: number) =>
    onChange({ ...day, exercises: day.exercises.map((ex, j) => (j === i ? { ...ex, sets: Math.max(1, Math.min(8, ex.sets + delta)) } : ex)) });
  const remove = (i: number) => onChange({ ...day, exercises: day.exercises.filter((_, j) => j !== i) });
  const add = (id: string) => {
    if (!id) return;
    onChange({ ...day, exercises: [...day.exercises, { exerciseId: id, sets: 3, reps: exerciseById(id)?.timed ? [30, 60] : [8, 12] }] });
    setAdding('');
  };
  const options = EXERCISES.filter((x) => (!homeOnly || x.home) && !day.exercises.some((e) => e.exerciseId === x.id));
  const totalSets = day.exercises.reduce((a, x) => a + x.sets, 0);

  return (
    <Card
      title={day.name}
      sub={`${day.exercises.length}종목 · ${totalSets}세트 · 약 ${Math.round(totalSets * 2.5 + day.exercises.length * 2)}분`}
      action={
        <button className="btn ghost sm danger" onClick={onRemove}>
          날 삭제
        </button>
      }
    >
      {day.exercises.map((ex, i) => (
        <div className="ex-row" key={`${ex.exerciseId}-${i}`}>
          <div className="grow">
            <div className="name">{exerciseName(ex.exerciseId)}</div>
            <div className="tiny muted">
              {prescription(ex.exerciseId, ex.sets, ex.reps)} · {MUSCLE_LABEL[exerciseById(ex.exerciseId)?.primary ?? 'core']}
            </div>
            <HowTo exerciseId={ex.exerciseId} homeOnly={homeOnly} label="방법" />
          </div>
          <div className="stepper" aria-label={`${exerciseName(ex.exerciseId)} 세트 수`}>
            <button className="icon-btn" onClick={() => setSets(i, -1)} disabled={ex.sets <= 1} aria-label="세트 줄이기">
              −
            </button>
            <b>{ex.sets}</b>
            <button className="icon-btn" onClick={() => setSets(i, 1)} disabled={ex.sets >= 8} aria-label="세트 늘리기">
              +
            </button>
          </div>
          <button className="icon-btn" onClick={() => remove(i)} aria-label={`${exerciseName(ex.exerciseId)} 삭제`}>
            ✕
          </button>
        </div>
      ))}
      <select className="select" style={{ marginTop: 10 }} value={adding} onChange={(e) => add(e.target.value)} aria-label="종목 추가">
        <option value="">+ 종목 추가</option>
        {MUSCLES.map((m) => {
          const list = options.filter((x) => x.primary === m);
          if (!list.length) return null;
          return (
            <optgroup key={m} label={MUSCLE_LABEL[m]}>
              {list.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </Card>
  );
}

export default function Routine() {
  const { data, profile, analysis, age, goal } = useDerived();
  const routine = data.routine;
  const [choosing, setChoosing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const recs = useMemo(() => (profile && analysis ? recommendPrograms(profile, analysis) : []), [profile, analysis]);
  const ev = useMemo(() => (routine && profile ? evaluateRoutine(routine, profile.level, goal, age) : null), [routine, profile, goal, age]);

  if (!profile || !analysis) {
    return (
      <>
        <div className="page-head">
          <h1>루틴</h1>
        </div>
        <Empty
          title="인바디 입력이 먼저입니다"
          desc="체성분을 알아야 목표와 프로그램을 정할 수 있습니다."
          action={
            <a className="btn primary" href="#/inbody">
              인바디 입력하기
            </a>
          }
        />
      </>
    );
  }

  const pick = (rec: Recommendation) => {
    if (routine && !confirm(`현재 루틴(${routine.name})을 ${rec.program.name}(으)로 바꿀까요? 운동 기록은 그대로 남습니다.`)) return;
    actions.setRoutine(toRoutine(rec.program, goal));
    setChoosing(false);
    window.scrollTo(0, 0);
  };

  if (!routine || choosing) {
    const visible = showAll ? recs : recs.slice(0, 3);
    return (
      <>
        <div className="page-head">
          <div>
            <h1>프로그램 선택</h1>
            <p>
              주 {profile.daysPerWeek}일 · {profile.equipment === 'gym' ? '헬스장' : '집'} 기준으로 골랐습니다
            </p>
          </div>
          {routine && (
            <button className="btn sm" onClick={() => setChoosing(false)}>
              돌아가기
            </button>
          )}
        </div>
        <GoalPicker profile={profile} analysis={analysis} hasRoutine={false} />
        <div className="cols">
          {visible.map((r, i) => (
            <ProgramCard key={r.program.id} rec={r} best={i === 0} onPick={() => pick(r)} />
          ))}
        </div>
        {recs.length > 3 && (
          <button className="btn ghost block" onClick={() => setShowAll(!showAll)}>
            {showAll ? '추천 3개만 보기' : `다른 프로그램 ${recs.length - 3}개 더 보기`}
          </button>
        )}
        <SourcesCard />
      </>
    );
  }

  const update = (r: RoutineT) => actions.setRoutine(r);
  const homeOnly = profile.equipment === 'home';
  const cardioRec = CARDIO_BY_GOAL[goal];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{routine.name}</h1>
          <p>
            주 {routine.days.length}일 · 목표 {GOAL_LABEL[goal]}
          </p>
        </div>
        <button className="btn sm" onClick={() => setChoosing(true)}>
          프로그램 변경
        </button>
      </div>

      <div className="cols">
        <div className="stack">
          {ev && <EvaluationCard ev={ev} />}
          {ev && ev.suggestions.length > 0 && (
            <Card title="개선 제안" sub={`${ev.suggestions.length}건`}>
              <ul className="bullets">
                {ev.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </Card>
          )}
          <GoalPicker profile={profile} analysis={analysis} hasRoutine />
        </div>
        <div className="stack">
          {ev && <VolumeCard ev={ev} />}
          <Card title="유산소" sub={`${GOAL_LABEL[goal]} 권장: 주 ${cardioRec.sessions}회 × ${cardioRec.minutes}분 (주 ${cardioMinutes(cardioRec)}분)`}>
            <div className="row between">
              <span className="small">주당 횟수</span>
              <div className="stepper">
                <button className="icon-btn" aria-label="유산소 횟수 줄이기" disabled={routine.cardio.sessions <= 0} onClick={() => update({ ...routine, cardio: { ...routine.cardio, sessions: routine.cardio.sessions - 1 } })}>
                  −
                </button>
                <b>{routine.cardio.sessions}</b>
                <button className="icon-btn" aria-label="유산소 횟수 늘리기" disabled={routine.cardio.sessions >= 7} onClick={() => update({ ...routine, cardio: { ...routine.cardio, sessions: routine.cardio.sessions + 1 } })}>
                  +
                </button>
              </div>
            </div>
            <div className="row between" style={{ marginTop: 10 }}>
              <span className="small">1회 시간 (분)</span>
              <div className="stepper">
                <button className="icon-btn" aria-label="유산소 시간 줄이기" disabled={routine.cardio.minutes <= 10} onClick={() => update({ ...routine, cardio: { ...routine.cardio, minutes: routine.cardio.minutes - 5 } })}>
                  −
                </button>
                <b>{routine.cardio.minutes}</b>
                <button className="icon-btn" aria-label="유산소 시간 늘리기" disabled={routine.cardio.minutes >= 90} onClick={() => update({ ...routine, cardio: { ...routine.cardio, minutes: routine.cardio.minutes + 5 } })}>
                  +
                </button>
              </div>
            </div>
            <div className="verdict" style={{ marginTop: 10 }}>
              <span className={`dot ${cardioMinutes(routine.cardio) >= WHO_CARDIO_MIN ? 'good' : 'warn'}`} aria-hidden />
              <span>
                현재 주 {cardioMinutes(routine.cardio)}분 · WHO 권장 {WHO_CARDIO_MIN}–{WHO_CARDIO_MAX}분
              </span>
            </div>
            <p className="tiny muted" style={{ marginTop: 6 }}>
              빠르게 걷기처럼 숨이 조금 차는 중강도 기준입니다. 달리기 같은 고강도는 1분을 2분으로 계산하세요. 근력 운동 시간은 포함하지 않습니다.
            </p>
          </Card>
        </div>
      </div>

      <div className="page-head" style={{ marginTop: 10 }}>
        <div>
          <h1 style={{ fontSize: 18 }}>운동일 구성</h1>
          <p>세트 수와 종목을 바꾸면 위 평가가 바로 다시 계산됩니다.</p>
        </div>
      </div>
      <div className="cols">
        {routine.days.map((d, i) => (
          <DayEditor
            key={d.id}
            day={d}
            homeOnly={homeOnly}
            onChange={(nd) => update({ ...routine, days: routine.days.map((x, j) => (j === i ? nd : x)) })}
            onRemove={() => {
              if (confirm(`${d.name}을(를) 루틴에서 뺄까요?`)) update({ ...routine, days: routine.days.filter((_, j) => j !== i) });
            }}
          />
        ))}
      </div>
      {routine.days.length < 7 && (
        <button className="btn block" onClick={() => update({ ...routine, days: [...routine.days, { id: uid(), name: `추가 ${routine.days.length + 1}일차`, exercises: [] }] })}>
          + 운동일 추가
        </button>
      )}
    </>
  );
}
