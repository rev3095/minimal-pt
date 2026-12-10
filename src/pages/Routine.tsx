import { ask } from '../components/Dialog';
import { useMemo, useState } from 'react';
import { MeterRow } from '../components/charts';
import { ExercisePicker } from '../components/ExercisePicker';
import { HowTo } from '../components/HowTo';
import { RoutineImport, RoutineShareCard } from '../components/RoutineIO';
import { Card, Empty, Segmented, StatusChip, type Tone } from '../components/ui';
import type { BodyAnalysis } from '../lib/body';
import { useDerived } from '../lib/derived';
import { evaluateRoutine, sessionsPerWeek, type RoutineEvaluation, type Status } from '../lib/evaluate';
import { exerciseById, exerciseName, prescription } from '../lib/exercises';
import { GOAL_DESC, GOAL_LABEL, MUSCLES, MUSCLE_LABEL, isoDate, longDate, round, uid, weekStart } from '../lib/format';
import { BLOCK, blockAdvice, blockWeekOf, nextBlockStart } from '../lib/periodization';
import { sourceById, sourcesIn } from '../lib/sources';

const SOURCES = sourcesIn('training');
import { adaptProgram, withAdaptation } from '../lib/adapt';
import { SETS_RANGE, defaultReps, move, patchInDay, replaceInDay } from '../lib/customize';
import { CARDIO_BY_GOAL, WHO_CARDIO_MAX, WHO_CARDIO_MIN, cardioMinutes, recommendPrograms, toRoutine, type Program, type Recommendation } from '../lib/programs';
import { PURPOSE_LABEL, volumePlan, type Purpose, type VolumePlan } from '../lib/volume';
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

function ProgramCard({ rec, best, plan, homeOnly, onPick }: { rec: Recommendation; best: boolean; plan: VolumePlan; homeOnly: boolean; onPick: (p: Program) => void }) {
  const p = rec.program;
  const fit = Math.max(0, Math.min(100, Math.round(rec.score)));
  const adapted = useMemo(() => adaptProgram(p, plan, homeOnly), [p, plan, homeOnly]);
  const archive = p.source === 'archive';
  const rotates = p.days.length !== p.daysPerWeek;
  return (
    <Card>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="title-lg">{p.name}</span>
            {best && <span className="chip solid">추천</span>}
          </div>
          {archive ? (
            <p className="tiny muted" style={{ marginTop: 2 }}>
              {p.author} ·{' '}
              <a href={p.sourceUrl} target="_blank" rel="noreferrer">
                원문
              </a>
            </p>
          ) : null}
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
        {archive && p.purposes?.map((x) => (
          <span key={x} className="chip solid">
            {PURPOSE_LABEL[x]}
          </span>
        ))}
        <span className="chip">
          주 {p.daysPerWeek}회{rotates ? ` · ${p.days.length}개 운동일 교대` : ''}
        </span>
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
      {archive ? (
        <details className="howto" style={{ marginTop: 10 }}>
          <summary className="small">진행 방식과 참고</summary>
          <p className="small dim" style={{ marginTop: 6 }}>
            <b>진행</b> {p.progression}
          </p>
          <p className="tiny muted" style={{ marginTop: 6 }}>
            {p.notes}
          </p>
        </details>
      ) : (
        <p className="tiny muted" style={{ marginTop: 10 }}>
          근거: {p.basis} ({p.refs.map((id) => sourceById(id).label).join(', ')})
        </p>
      )}
      {adapted.changes.length > 0 && (
        <div className="notice" style={{ marginTop: 10 }}>
          <div className="small" style={{ fontWeight: 600 }}>
            {PURPOSE_LABEL[plan.purpose]} 목적에 맞춰 보완하면
          </div>
          <ul className="bullets" style={{ marginTop: 4 }}>
            {adapted.changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="row" style={{ gap: 8, marginTop: 14 }}>
        {adapted.changes.length > 0 ? (
          <>
            <button className={`btn grow ${best ? 'primary' : ''}`} onClick={() => onPick(withAdaptation(p, adapted))}>
              보완해서 시작
            </button>
            <button className="btn grow" onClick={() => onPick(p)}>
              원본 그대로
            </button>
          </>
        ) : (
          <button className={`btn block ${best ? 'primary' : ''}`} onClick={() => onPick(p)}>
            이 프로그램으로 시작
          </button>
        )}
      </div>
    </Card>
  );
}

/** 블록 주기화 켜기·끄기와 현재 주차. 근력 목적 중급 이상에 권장(근비대에는 효과 근거 없음) */
function BlockCard({ routine, goal, level, onChange }: { routine: RoutineT; goal: Goal; level: Profile['level']; onChange: (r: RoutineT) => void }) {
  const today = isoDate();
  const advice = blockAdvice(goal, level);
  const week = routine.block ? blockWeekOf(routine.block.startedAt, today) : null;
  return (
    <Card title="블록 주기화" sub={advice.recommended ? '지금 목표에 권장' : '선택 사항'}>
      <Segmented
        value={routine.block ? 'on' : 'off'}
        label="블록 주기화 켜기"
        onChange={(v) => {
          if (v === 'on') onChange({ ...routine, block: { startedAt: weekStart(today) } });
          else {
            const { block: _drop, ...rest } = routine;
            onChange(rest);
          }
        }}
        options={[
          { value: 'off', label: '끔' },
          { value: 'on', label: '4주 블록' },
        ]}
      />
      <p className="small dim" style={{ marginTop: 10 }}>
        {advice.text}
      </p>
      <ul className="list small" style={{ marginTop: 8 }}>
        {([1, 2, 3, 4] as const).map((w) => (
          <li key={w} className="row between" style={{ padding: '6px 0', fontWeight: week === w ? 650 : 400 }}>
            <span>
              {w}주 · {BLOCK[w].name}
              {week === w ? ' (이번 주)' : ''}
            </span>
            <span className="muted tiny" style={{ textAlign: 'right' }}>
              {w === 1 ? '평소 반복' : w === 2 ? '−2–3회 · +5%' : w === 3 ? '3–5회 · +10%' : '세트 절반'}
            </span>
          </li>
        ))}
      </ul>
      <p className="tiny muted" style={{ marginTop: 6 }}>
        스쿼트·벤치·데드리프트·프레스 같은 대표 종목에만 적용하고, 보조 종목은 그대로입니다.
        {routine.block ? ` 다음 블록은 ${longDate(nextBlockStart(routine.block.startedAt, today))}에 시작합니다.` : ''} 근거: {sourceById('williams2017').label}, {sourceById('moesgaard2022').label}
      </p>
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
    <Card title="부위별 주간 세트" sub={`${PURPOSE_LABEL[ev.purpose]} 기준 · 총 ${ev.totalSets}세트 · 협응근은 0.5세트로 계산`}>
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
        연한 띠가 경력·목표·나이·체성분으로 정한 권장 범위입니다. 성별로는 조정하지 않습니다(근육 증가율이 남녀 비슷).
      </p>
      {ev.volumeNotes.length > 0 && (
        <ul className="bullets" style={{ marginTop: 6 }}>
          {ev.volumeNotes.map((n) => (
            <li key={n} className="tiny">
              {n}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function RepsEditor({ ex, onChange }: { ex: RoutineDay['exercises'][number]; onChange: (reps: [number, number]) => void }) {
  const timed = !!exerciseById(ex.exerciseId)?.timed;
  const unit = timed ? '초' : '회';
  const step = timed ? 5 : 1;
  const [lo, hi] = ex.reps;
  const name = exerciseName(ex.exerciseId);
  return (
    <div className="row wrap" style={{ gap: 12 }}>
      <div className="stepper" role="group" aria-label={`${name} 최소 ${unit}`}>
        <span className="tiny muted">최소</span>
        <button className="icon-btn" onClick={() => onChange([lo - step, hi])} aria-label={`${name} 최소 ${unit} 줄이기`}>
          −
        </button>
        <b>{lo}</b>
        <button className="icon-btn" onClick={() => onChange([lo + step, Math.max(hi, lo + step)])} aria-label={`${name} 최소 ${unit} 늘리기`}>
          +
        </button>
      </div>
      <div className="stepper" role="group" aria-label={`${name} 최대 ${unit}`}>
        <span className="tiny muted">최대</span>
        <button className="icon-btn" onClick={() => onChange([Math.min(lo, hi - step), hi - step])} aria-label={`${name} 최대 ${unit} 줄이기`}>
          −
        </button>
        <b>{hi}</b>
        <button className="icon-btn" onClick={() => onChange([lo, hi + step])} aria-label={`${name} 최대 ${unit} 늘리기`}>
          +
        </button>
      </div>
    </div>
  );
}

function DayEditor({
  day,
  onChange,
  onRemove,
  onMove,
  onDuplicate,
  first,
  last,
  homeOnly,
}: {
  day: RoutineDay;
  onChange: (d: RoutineDay) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate?: () => void;
  first: boolean;
  last: boolean;
  homeOnly: boolean;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [renaming, setRenaming] = useState(false);
  const remove = (i: number) => {
    onChange({ ...day, exercises: day.exercises.filter((_, j) => j !== i) });
    setOpen(null);
  };
  const moveEx = (i: number, dir: -1 | 1) => {
    onChange({ ...day, exercises: move(day.exercises, i, dir) });
    setOpen(i + dir);
  };
  const add = (id: string) => onChange({ ...day, exercises: [...day.exercises, { exerciseId: id, sets: 3, reps: defaultReps(id) }] });
  const totalSets = day.exercises.reduce((a, x) => a + x.sets, 0);
  const ids = day.exercises.map((x) => x.exerciseId);

  return (
    <Card
      title={
        renaming ? (
          <input
            className="input sm"
            style={{ textAlign: 'left', maxWidth: 220 }}
            autoFocus
            defaultValue={day.name}
            aria-label="운동일 이름"
            maxLength={20}
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (v && v !== day.name) onChange({ ...day, name: v });
              setRenaming(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') setRenaming(false);
            }}
          />
        ) : (
          day.name
        )
      }
      sub={`${day.exercises.length}종목 · ${totalSets}세트 · 약 ${Math.round(totalSets * 2.5 + day.exercises.length * 2)}분`}
      action={
        <div className="row" style={{ gap: 4 }}>
          <button className="icon-btn" onClick={() => onMove(-1)} disabled={first} aria-label={`${day.name} 앞으로`}>
            ↑
          </button>
          <button className="icon-btn" onClick={() => onMove(1)} disabled={last} aria-label={`${day.name} 뒤로`}>
            ↓
          </button>
        </div>
      }
    >
      {day.exercises.map((ex, i) => {
        const name = exerciseName(ex.exerciseId);
        const isOpen = open === i;
        return (
          <div className="ex-block" key={`${ex.exerciseId}-${i}`}>
            <div className="ex-row">
              <div className="grow">
                <div className="name">{name}</div>
                <div className="tiny muted">
                  {prescription(ex.exerciseId, ex.sets, ex.reps)} · {MUSCLE_LABEL[exerciseById(ex.exerciseId)?.primary ?? 'core']}
                </div>
                <HowTo exerciseId={ex.exerciseId} homeOnly={homeOnly} label="방법" />
              </div>
              <div className="stepper" role="group" aria-label={`${name} 세트 수`}>
                <button className="icon-btn" onClick={() => onChange(patchInDay(day, i, { sets: ex.sets - 1 }))} disabled={ex.sets <= SETS_RANGE[0]} aria-label={`${name} 세트 줄이기`}>
                  −
                </button>
                <b>{ex.sets}</b>
                <button className="icon-btn" onClick={() => onChange(patchInDay(day, i, { sets: ex.sets + 1 }))} disabled={ex.sets >= SETS_RANGE[1]} aria-label={`${name} 세트 늘리기`}>
                  +
                </button>
              </div>
              <button className="icon-btn" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} aria-label={`${name} 조정`}>
                ⋯
              </button>
            </div>
            {isOpen && (
              <div className="ex-tools">
                <RepsEditor ex={ex} onChange={(reps) => onChange(patchInDay(day, i, { reps }))} />
                <div className="row wrap" style={{ gap: 6 }}>
                  <button className="btn sm" onClick={() => moveEx(i, -1)} disabled={i === 0}>
                    ↑ 위로
                  </button>
                  <button className="btn sm" onClick={() => moveEx(i, 1)} disabled={i === day.exercises.length - 1}>
                    ↓ 아래로
                  </button>
                  <button className="btn sm danger" onClick={() => remove(i)}>
                    빼기
                  </button>
                </div>
                <ExercisePicker label={`${name} 교체`} placeholder="다른 종목으로 교체" homeOnly={homeOnly} replacing={ex.exerciseId} exclude={ids} onPick={(id) => onChange(replaceInDay(day, i, id))} />
              </div>
            )}
          </div>
        );
      })}
      <div style={{ marginTop: 10 }}>
        <ExercisePicker label="종목 추가" placeholder="+ 종목 추가" homeOnly={homeOnly} exclude={ids} onPick={add} />
      </div>
      <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
        <button className="btn ghost sm" onClick={() => setRenaming(true)}>
          이름 바꾸기
        </button>
        {onDuplicate && (
          <button className="btn ghost sm" onClick={onDuplicate}>
            복제
          </button>
        )}
        <button className="btn ghost sm danger" onClick={onRemove}>
          날 삭제
        </button>
      </div>
    </Card>
  );
}

export default function Routine() {
  const { data, profile, analysis, age, goal } = useDerived();
  const routine = data.routine;
  const [choosing, setChoosing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [library, setLibrary] = useState<'app' | 'archive' | 'custom'>('app');
  const [purposeFilter, setPurposeFilter] = useState<Purpose | 'all'>('all');
  const recs = useMemo(() => (profile && analysis ? recommendPrograms(profile, analysis) : []), [profile, analysis]);
  const ev = useMemo(() => (routine && profile ? evaluateRoutine(routine, profile.level, goal, age, analysis ?? undefined) : null), [routine, profile, goal, age, analysis]);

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

  const pick = async (program: Program) => {
    if (routine && !(await ask(`현재 루틴(${routine.name})을 ${program.name}(으)로 바꿀까요? 운동 기록은 그대로 남습니다.`, { confirm: '바꾸기' }))) return;
    actions.setRoutine(toRoutine(program, goal));
    setChoosing(false);
    window.scrollTo(0, 0);
  };

  const plan = volumePlan({ level: profile.level, goal, age, fatLevel: analysis.fatLevel, muscleLevel: analysis.muscleLevel });

  if (!routine || choosing) {
    const pool = recs.filter((r) => (library === 'archive' ? r.program.source === 'archive' : r.program.source !== 'archive'));
    const filtered = library === 'archive' && purposeFilter !== 'all' ? pool.filter((r) => r.program.purposes?.includes(purposeFilter)) : pool;
    const visible = showAll || library === 'archive' ? filtered : filtered.slice(0, 3);
    const archiveCount = recs.filter((r) => r.program.source === 'archive').length;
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
        {analysis.youth && (
          <div className="notice">
            <b>만 19세 미만</b> 청소년은 지도자의 감독 아래 운동하고, 무게보다 자세를 먼저 익히세요. 최대 무게 도전은 지도자와 함께 합니다. 자세한 내용은 가이드 › 운동 원칙을 보세요.
          </div>
        )}
        <Segmented
          value={library}
          onChange={(v) => {
            setLibrary(v);
            setShowAll(false);
          }}
          label="프로그램 종류"
          options={[
            { value: 'app' as const, label: '앱 추천 프로그램' },
            { value: 'archive' as const, label: `해외 유명 루틴 ${archiveCount}` },
            { value: 'custom' as const, label: '직접 입력' },
          ]}
        />
        {library === 'custom' && (
          <Card title="내 루틴 직접 넣기" sub="글로 적거나 붙여 넣고, 내보낸 루틴 파일을 열 수도 있습니다">
            <RoutineImport
              current={routine}
              goal={goal}
              homeOnly={profile.equipment === 'home'}
              onDone={() => {
                setChoosing(false);
                setLibrary('app');
                window.scrollTo(0, 0);
              }}
            />
          </Card>
        )}
        {library === 'archive' && (
          <>
            <p className="small dim">
              Starting Strength·5/3/1·PHUL 같은 공개 프로그램의 구조를 요약했습니다. 원본 그대로 하거나, 지금 목적({PURPOSE_LABEL[plan.purpose]}
              )의 부위별 권장 세트에 맞게 보완해서 시작할 수 있습니다.
            </p>
            <div className="row wrap" style={{ gap: 6 }}>
              {(['all', 'strength', 'hypertrophy', 'health'] as const).map((x) => (
                <button key={x} className={`chip ${purposeFilter === x ? 'solid' : ''}`} style={{ cursor: 'pointer' }} aria-pressed={purposeFilter === x} onClick={() => setPurposeFilter(x)}>
                  {x === 'all' ? '전체' : PURPOSE_LABEL[x]}
                </button>
              ))}
            </div>
          </>
        )}
        {library !== 'custom' && (
          <>
            <div className="cols">
              {visible.map((r, i) => (
                <ProgramCard key={r.program.id} rec={r} best={i === 0} plan={plan} homeOnly={profile.equipment === 'home'} onPick={pick} />
              ))}
              {visible.length === 0 && <p className="small dim">이 조건에 맞는 프로그램이 없습니다. {profile.equipment === 'home' ? '해외 루틴은 대부분 헬스장 기준입니다.' : ''}</p>}
            </div>
            {library === 'app' && filtered.length > 3 && (
              <button className="btn ghost block" onClick={() => setShowAll(!showAll)}>
                {showAll ? '추천 3개만 보기' : `다른 프로그램 ${filtered.length - 3}개 더 보기`}
              </button>
            )}
          </>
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
            주 {sessionsPerWeek(routine)}회{routine.perWeek ? ` · ${routine.days.length}개 운동일 교대` : ''} · 목표 {GOAL_LABEL[goal]}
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
          <BlockCard routine={routine} goal={goal} level={profile.level} onChange={update} />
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
          <p>세트 수·반복 범위·종목·순서를 바꾸면 위 평가가 바로 다시 계산됩니다. 종목 옆 ⋯ 를 누르면 반복 범위·순서·교체를 고칠 수 있습니다.</p>
        </div>
      </div>
      <div className="cols">
        {routine.days.map((d, i) => (
          <DayEditor
            key={d.id}
            day={d}
            homeOnly={homeOnly}
            first={i === 0}
            last={i === routine.days.length - 1}
            onMove={(dir) => update({ ...routine, days: move(routine.days, i, dir) })}
            onDuplicate={
              routine.days.length < 7
                ? () => update({ ...routine, days: [...routine.days.slice(0, i + 1), { ...d, id: uid(), name: `${d.name} 복사`, exercises: d.exercises.map((x) => ({ ...x })) }, ...routine.days.slice(i + 1)] })
                : undefined
            }
            onChange={(nd) => update({ ...routine, days: routine.days.map((x, j) => (j === i ? nd : x)) })}
            onRemove={async () => {
              if (await ask(`${d.name}을(를) 루틴에서 뺄까요?`, { confirm: '빼기', danger: true })) update({ ...routine, days: routine.days.filter((_, j) => j !== i) });
            }}
          />
        ))}
      </div>
      {routine.days.length < 7 && (
        <button className="btn block" onClick={() => update({ ...routine, days: [...routine.days, { id: uid(), name: `추가 ${routine.days.length + 1}일차`, exercises: [] }] })}>
          + 운동일 추가
        </button>
      )}
      <RoutineShareCard routine={routine} goal={goal} homeOnly={homeOnly} />
    </>
  );
}
