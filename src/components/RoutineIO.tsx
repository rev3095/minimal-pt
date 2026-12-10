// 루틴 하나를 직접 써 넣거나(글 붙여 넣기·파일 열기) 내보낸다. 계산·변환은 lib/routineIO.ts.
import { useState } from 'react';
import { ask } from './Dialog';
import { Card, Field } from './ui';
import { EXERCISES, exerciseName, prescription } from '../lib/exercises';
import { MUSCLES, MUSCLE_LABEL } from '../lib/format';
import { saveTextFile } from '../lib/fileSave';
import { defaultReps } from '../lib/customize';
import {
  ROUTINE_TEXT_EXAMPLE,
  SKIP,
  buildRoutine,
  parseRoutineText,
  pendingCount,
  routineFileName,
  routineToJson,
  routineToText,
  unresolvedItems,
  type Picks,
  type RoutineInput,
} from '../lib/routineIO';
import { actions } from '../lib/store';
import type { Goal, Routine } from '../lib/types';

/** 못 찾은 종목 하나를 정하는 칸: 비슷한 종목 · 전체 종목 · 빼기 */
function PickSelect({ text, suggestions, value, homeOnly, onChange }: { text: string; suggestions: string[]; value: string; homeOnly: boolean; onChange: (v: string) => void }) {
  const options = EXERCISES.filter((x) => !homeOnly || x.home);
  return (
    <select className="select" value={value} aria-label={`${text} 종목 고르기`} onChange={(e) => onChange(e.target.value)}>
      <option value="">종목 고르기…</option>
      {suggestions.length > 0 && (
        <optgroup label="비슷한 종목">
          {suggestions.map((id) => (
            <option key={`s-${id}`} value={id}>
              {exerciseName(id)}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="넣지 않기">
        <option value={SKIP}>이 종목 빼기</option>
      </optgroup>
      {MUSCLES.map((m) => {
        const list = options.filter((x) => x.primary === m);
        return list.length ? (
          <optgroup key={m} label={MUSCLE_LABEL[m]}>
            {list.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </optgroup>
        ) : null;
      })}
    </select>
  );
}

/** 읽은 루틴을 확인하고, 못 찾은 종목을 정한 뒤 시작한다 */
function Review({
  input,
  current,
  goal,
  homeOnly,
  onBack,
  onDone,
}: {
  input: RoutineInput;
  current: Routine | null;
  goal: Goal;
  homeOnly: boolean;
  onBack: () => void;
  onDone: () => void;
}) {
  const [picks, setPicks] = useState<Picks>({});
  const [name, setName] = useState(input.name);
  const [error, setError] = useState('');
  const pending = pendingCount(input, picks);
  const unresolved = unresolvedItems(input).length;

  const apply = async () => {
    setError('');
    let routine: Routine;
    try {
      routine = buildRoutine(input, picks, goal, name);
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    const total = routine.days.reduce((a, d) => a + d.exercises.length, 0);
    const what = `${routine.days.length}개 운동일 · ${total}종목`;
    const ok = current
      ? await ask(`지금 루틴(${current.name})을 '${routine.name}'(으)로 바꿀까요? 새 루틴은 ${what}입니다. 운동 기록은 그대로 남습니다.`, {
          title: '루틴 바꾸기',
          confirm: '바꾸기',
        })
      : await ask(`'${routine.name}'(으)로 시작할까요? ${what}입니다.`, { confirm: '시작하기' });
    if (!ok) return;
    actions.setRoutine(routine);
    onDone();
  };

  return (
    <div className="stack" style={{ gap: 12 }}>
      <Field label="루틴 이름">
        <input className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
      </Field>
      {unresolved > 0 && (
        <div className="notice" role="status">
          못 찾은 종목이 {unresolved}개 있습니다. 비슷한 종목이나 목록에서 고르거나 빼 주세요. 앱의 종목 목록에 있는 종목만 넣을 수 있습니다(주간 세트·평가·증량 안내에 쓰기 때문).
        </div>
      )}
      {input.days.map((d, di) => (
        <div key={di}>
          <div className="small" style={{ fontWeight: 650 }}>
            {d.name}
          </div>
          <ul className="list small" style={{ marginTop: 4 }}>
            {d.items.map((x) => {
              const id = x.id ?? (picks[x.key] && picks[x.key] !== SKIP ? picks[x.key] : null);
              return (
                <li key={x.key} style={{ padding: '6px 0' }}>
                  {x.id ? (
                    <div className="row between" style={{ gap: 8 }}>
                      <span>{exerciseName(x.id)}</span>
                      <span className="tiny muted">{prescription(x.id, x.sets, x.reps ?? defaultReps(x.id))}</span>
                    </div>
                  ) : (
                    <div className="stack" style={{ gap: 6 }}>
                      <div className="row between" style={{ gap: 8 }}>
                        <span>
                          <b>못 찾음</b> · <span className="dim">“{x.text}”</span>
                        </span>
                        {id && <span className="tiny muted">{prescription(id, x.sets, x.reps ?? defaultReps(id))}</span>}
                      </div>
                      <PickSelect text={x.text} suggestions={x.suggestions} value={picks[x.key] ?? ''} homeOnly={homeOnly} onChange={(v) => setPicks({ ...picks, [x.key]: v })} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {input.notes.length > 0 && (
        <ul className="bullets">
          {input.notes.map((n) => (
            <li key={n} className="tiny">
              {n}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <div className="row" style={{ gap: 8 }}>
        <button className="btn grow" onClick={onBack}>
          다시 고치기
        </button>
        <button className="btn primary grow" disabled={pending > 0} onClick={apply}>
          {pending > 0 ? `${pending}개 더 정하기` : '이 루틴으로 시작'}
        </button>
      </div>
      <p className="tiny muted">시작한 뒤에도 아래 운동일 구성에서 세트·반복 범위·순서·종목을 고칠 수 있습니다.</p>
    </div>
  );
}

/** 글 붙여 넣기·파일 열기 → 확인 → 지금 루틴으로 */
export function RoutineImport({ current, goal, homeOnly, onDone }: { current: Routine | null; goal: Goal; homeOnly: boolean; onDone: () => void }) {
  const [text, setText] = useState('');
  const [input, setInput] = useState<RoutineInput | null>(null);
  const [error, setError] = useState('');

  const read = (fn: () => RoutineInput) => {
    setError('');
    try {
      setInput(fn());
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const openFile = async (file: File | undefined) => {
    if (!file) return;
    const [body, { parseRoutineFile }] = await Promise.all([file.text(), import('../lib/routineFile')]);
    read(() => parseRoutineFile(body));
  };

  if (input) return <Review input={input} current={current} goal={goal} homeOnly={homeOnly} onBack={() => setInput(null)} onDone={onDone} />;

  return (
    <div className="stack" style={{ gap: 10 }}>
      <Field label="루틴 글">
        <textarea className="input area" value={text} placeholder={ROUTINE_TEXT_EXAMPLE} spellCheck={false} onChange={(e) => setText(e.target.value)} />
      </Field>
      <p className="tiny muted">
        한 줄에 종목 하나씩 “벤치프레스 4x8”, “바벨 로우 4x8-10”, “플랭크 3x30초”처럼 적습니다. 운동일은 “[상체 A]”처럼 대괄호로 묶거나 종목 없이 이름만 한 줄에 적습니다. “월 상체
        / 벤치프레스 4x8 / 바벨 로우 4x10”처럼 한 줄에 이어 써도 됩니다.
      </p>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn primary grow" disabled={!text.trim()} onClick={() => read(() => parseRoutineText(text))}>
          읽어 보기
        </button>
        <label className="btn grow" style={{ cursor: 'pointer' }}>
          파일 열기
          <input
            type="file"
            accept="application/json,.json,text/plain,.txt"
            hidden
            aria-label="루틴 파일 열기"
            onChange={(e) => openFile(e.target.files?.[0]).finally(() => (e.target.value = ''))}
          />
        </label>
        {!text && (
          <button className="btn ghost sm" onClick={() => setText(ROUTINE_TEXT_EXAMPLE)}>
            예시 넣기
          </button>
        )}
      </div>
    </div>
  );
}

/** 지금 루틴을 글(복사)·파일로 내보내고, 다른 루틴을 가져온다 */
export function RoutineShareCard({ routine, goal, homeOnly }: { routine: Routine; goal: Goal; homeOnly: boolean }) {
  const [status, setStatus] = useState('');
  const [showText, setShowText] = useState(false);
  const [importing, setImporting] = useState(false);
  const text = routineToText(routine);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('루틴 글을 복사했습니다. 메모나 메신저에 붙여 넣으세요.');
    } catch {
      // 복사가 막힌 환경(권한 없음 등): 글을 펼쳐 직접 복사하게 한다
      setShowText(true);
      setStatus('바로 복사하지 못했습니다. 아래 글을 길게 눌러 복사하세요.');
    }
  };
  const save = async () => {
    try {
      await saveTextFile(routineFileName(routine), routineToJson(routine), 'application/json', '루틴 파일 저장');
      setStatus('루틴 파일을 내보냈습니다.');
    } catch {
      setStatus('파일을 내보내지 못했습니다.');
    }
  };

  return (
    <Card title="루틴 내보내기·가져오기" sub="글로 복사해 붙여 넣거나 파일로 주고받습니다. 가져오기에서 새 루틴을 직접 써 넣을 수도 있습니다">
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn grow" onClick={copy}>
          글로 복사
        </button>
        <button className="btn grow" onClick={save}>
          파일로 저장
        </button>
        <button className="btn grow" aria-expanded={importing} onClick={() => setImporting(!importing)}>
          가져오기
        </button>
      </div>
      {status && (
        <p className="small dim" role="status" style={{ marginTop: 8 }}>
          {status}
        </p>
      )}
      <details open={showText} onToggle={(e) => setShowText(e.currentTarget.open)} style={{ marginTop: 8 }}>
        <summary className="small">글 보기</summary>
        <textarea className="input area" readOnly value={text} aria-label="내보낼 루틴 글" style={{ marginTop: 8 }} onFocus={(e) => e.currentTarget.select()} />
      </details>
      {importing && (
        <div style={{ marginTop: 12 }}>
          <RoutineImport
            current={routine}
            goal={goal}
            homeOnly={homeOnly}
            onDone={() => {
              setImporting(false);
              setStatus('');
              window.scrollTo(0, 0);
            }}
          />
        </div>
      )}
    </Card>
  );
}
