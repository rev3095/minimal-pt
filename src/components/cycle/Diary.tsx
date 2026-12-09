// 하루 다이어리: 운동을 마친 뒤 소감을 남기고 기록을 저장한다. 운동을 안 한 날도 컨디션·메모를 쓴다.
import { useState } from 'react';
import { fmtDuration } from '../../lib/cardio';
import { cycleDayName, cycleLog, logSummary } from '../../lib/cycle';
import { EFFORT_LABEL, MOOD_LABEL, PAIN_PARTS, durationText } from '../../lib/diary';
import { exerciseName } from '../../lib/exercises';
import { actions } from '../../lib/store';
import type { DiaryEntry } from '../../lib/types';
import { Stat } from '../ui';
import type { Finished } from './CyclePlayer';
import { stepsOfRun } from './run';

/** 1~5 고르기(글자로 뜻을 함께 보여 준다) */
function Scale({ label, labels, value, onChange }: { label: string; labels: string[]; value?: number; onChange: (v: number | undefined) => void }) {
  return (
    <fieldset className="scale">
      <legend>{label}</legend>
      <div className="scale-row">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(value === n ? undefined : n)}>
            <b>{n}</b>
            <span>{labels[n]}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

type Draft = Pick<DiaryEntry, 'mood' | 'effort' | 'sleepH' | 'pain' | 'text'>;

export function DiaryFields({ draft, onChange, workout }: { draft: Draft; onChange: (d: Draft) => void; workout: boolean }) {
  const pain = new Set(draft.pain ?? []);
  return (
    <div className="diary-fields">
      <Scale label="오늘 컨디션" labels={MOOD_LABEL} value={draft.mood} onChange={(mood) => onChange({ ...draft, mood })} />
      {workout && <Scale label="운동이 힘든 정도" labels={EFFORT_LABEL} value={draft.effort} onChange={(effort) => onChange({ ...draft, effort })} />}
      <div className="field-row">
        <label className="field-inline">
          <span>잠잔 시간</span>
          <span className="with-unit">
            <input
              className="input"
              inputMode="decimal"
              value={draft.sleepH ?? ''}
              placeholder="7"
              onChange={(e) => {
                const n = parseFloat(e.target.value.replace(',', '.'));
                onChange({ ...draft, sleepH: Number.isFinite(n) ? Math.min(24, n) : undefined });
              }}
            />
            <em>시간</em>
          </span>
        </label>
      </div>
      <fieldset className="scale">
        <legend>아프거나 불편한 곳</legend>
        <div className="pain-row">
          {PAIN_PARTS.map((p) => (
            <button
              key={p}
              type="button"
              className="chip-btn"
              aria-pressed={pain.has(p)}
              onClick={() => {
                if (pain.has(p)) pain.delete(p);
                else pain.add(p);
                onChange({ ...draft, pain: [...pain] });
              }}
            >
              {p}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>메모</span>
        <textarea
          className="input"
          rows={3}
          maxLength={2000}
          value={draft.text ?? ''}
          placeholder={workout ? '예: 벤치 마지막 세트 40kg 6회. 다음엔 42.5kg 도전' : '예: 잠이 부족해 쉬었다. 내일 등 운동'}
          onChange={(e) => onChange({ ...draft, text: e.target.value })}
        />
      </label>
    </div>
  );
}

/** 운동을 마친 직후: 요약 + 다이어리 + 저장 */
export function FinishDiary({ finished, existing, onClose }: { finished: Finished; existing?: DiaryEntry; onClose: () => void }) {
  const { plan, day, steps } = stepsOfRun(finished.run);
  const name = cycleDayName(plan, finished.run.week, day);
  const log = cycleLog(finished.run, steps, name);
  const sum = logSummary(log);
  const [draft, setDraft] = useState<Draft>({ mood: existing?.mood, effort: existing?.effort, sleepH: existing?.sleepH, pain: existing?.pain, text: existing?.text });

  const save = () => {
    if (sum.sets > 0) actions.addCycleLog(log);
    actions.saveDiary(finished.run.date, { ...draft, workout: { name, seconds: finished.seconds, sets: sum.sets, volume: sum.volume } });
    onClose();
  };

  return (
    <div className="stack">
      <section className="card finish">
        <div className="finish-head">
          <span className="finish-mark" aria-hidden>
            ✓
          </span>
          <div>
            <h2>{finished.completed ? '오늘 운동을 모두 끝냈습니다' : '운동을 끝냈습니다'}</h2>
            <p className="small dim">{name}</p>
          </div>
        </div>
        <div className="stats">
          <Stat label="운동 시간" value={durationText(finished.seconds)} />
          <Stat label="끝낸 세트" value={sum.sets} unit="세트" />
          <Stat label="볼륨" value={sum.volume.toLocaleString('ko-KR')} unit="kg" />
        </div>
        {log.exercises.length > 0 ? (
          <ul className="recap">
            {log.exercises.map((e) => (
              <li key={e.exerciseId}>
                <b>{exerciseName(e.exerciseId)}</b>
                <span>{e.sets.map((s) => (s.weight ? `${s.weight}×${s.reps}` : `${s.reps}회`)).join(' · ')}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="small dim" style={{ marginTop: 10 }}>
            횟수를 적은 세트가 없어 운동 기록은 남지 않습니다. 다이어리만 저장됩니다.
          </p>
        )}
        <p className="tiny muted" style={{ marginTop: 8 }}>
          총 {fmtDuration(finished.seconds)} (일시 정지 시간 제외)
        </p>
      </section>

      <section className="card">
        <h2 className="section-title">운동 다이어리</h2>
        <p className="small dim" style={{ marginBottom: 12 }}>
          지금 느낌을 남기면 다음 주 무게를 정할 때 도움이 됩니다. 모두 선택 항목입니다.
        </p>
        <DiaryFields draft={draft} onChange={setDraft} workout />
        <div className="row" style={{ gap: 8, marginTop: 16 }}>
          <button className="btn primary big" style={{ flex: 1 }} onClick={save}>
            기록·다이어리 저장
          </button>
          <button className="btn big" onClick={onClose}>
            저장 안 함
          </button>
        </div>
      </section>
    </div>
  );
}

/** 하루 다이어리 카드: 써 둔 것은 요약으로, 고치기를 누르면 입력칸 */
export function DayDiary({ date, entry }: { date: string; entry?: DiaryEntry }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>({});
  const has = !!entry && (entry.mood || entry.effort || entry.sleepH || entry.pain?.length || entry.text);
  const open = () => {
    setDraft({ mood: entry?.mood, effort: entry?.effort, sleepH: entry?.sleepH, pain: entry?.pain, text: entry?.text });
    setEditing(true);
  };

  if (editing)
    return (
      <>
        <DiaryFields draft={draft} onChange={setDraft} workout={!!entry?.workout} />
        <div className="row" style={{ gap: 8, marginTop: 14 }}>
          <button
            className="btn primary"
            style={{ flex: 1 }}
            onClick={() => {
              actions.saveDiary(date, draft);
              setEditing(false);
            }}
          >
            저장
          </button>
          <button className="btn" onClick={() => setEditing(false)}>
            취소
          </button>
        </div>
      </>
    );

  if (!has)
    return (
      <div className="empty-line">
        <p className="small dim">컨디션·잠·아픈 곳·메모를 남겨 두면 지난 기록과 비교할 수 있습니다.</p>
        <button className="btn" onClick={open}>
          다이어리 쓰기
        </button>
      </div>
    );

  return (
    <>
      <dl className="diary-view">
        {entry!.mood && (
          <>
            <dt>컨디션</dt>
            <dd>
              {entry!.mood}/5 · {MOOD_LABEL[entry!.mood]}
            </dd>
          </>
        )}
        {entry!.effort && (
          <>
            <dt>힘든 정도</dt>
            <dd>
              {entry!.effort}/5 · {EFFORT_LABEL[entry!.effort]}
            </dd>
          </>
        )}
        {entry!.sleepH !== undefined && (
          <>
            <dt>잠</dt>
            <dd>{entry!.sleepH}시간</dd>
          </>
        )}
        {!!entry!.pain?.length && (
          <>
            <dt>불편한 곳</dt>
            <dd>{entry!.pain.join(', ')}</dd>
          </>
        )}
        {entry!.text && (
          <>
            <dt>메모</dt>
            <dd className="diary-text">{entry!.text}</dd>
          </>
        )}
      </dl>
      <button className="btn sm" style={{ marginTop: 10 }} onClick={open}>
        고치기
      </button>
    </>
  );
}
