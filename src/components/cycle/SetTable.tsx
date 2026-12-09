// 사이클 종목 하나를 읽기 쉽게: 세트 번호 · 무게 · 횟수를 표로, 피라미드·역피라미드 같은 묶음은 소제목으로 나눈다.
import { HowTo } from '../HowTo';
import { restText, type CycleExercise } from '../../lib/cycle';

const repsText = (r: string) => (!r ? '—' : /^[\d~]+$/.test(r) ? `${r}회` : r);

/** 세트 줄을 묶음(tag)별로 나눈다 */
function groups(e: CycleExercise) {
  const out: { tag?: string; rows: { n: number; load: string; reps: string; max?: boolean }[] }[] = [];
  e.sets.forEach((s, i) => {
    const last = out.at(-1);
    const row = { n: i + 1, load: s.load || '스스로 고름', reps: repsText(s.reps), max: s.max };
    if (last && last.tag === s.tag) last.rows.push(row);
    else out.push({ tag: s.tag, rows: [row] });
  });
  return out;
}

/** 세트 표기를 한 줄로 줄인 것(접힌 상태에서 보이는 요약) */
export function setsBrief(e: CycleExercise): string {
  const reps = e.sets.map((s) => s.reps).filter(Boolean);
  const loads = [...new Set(e.sets.map((s) => s.load).filter(Boolean))];
  const r = !reps.length ? '' : reps.every((x) => /^[\d~]+$/.test(x)) ? `${reps.join('·')}회` : reps.map((x) => (/^[\d~]+$/.test(x) ? `${x}회` : x)).join('·');
  return [`${e.sets.length}세트`, r, loads.length === 1 ? loads[0] : ''].filter(Boolean).join(' · ');
}

export function SetTable({ e }: { e: CycleExercise }) {
  return (
    <div className="set-table" role="table" aria-label={`${e.name} 세트`}>
      <div className="set-row head" role="row">
        <span role="columnheader">세트</span>
        <span role="columnheader">무게</span>
        <span role="columnheader">횟수</span>
      </div>
      {groups(e).map((g, gi) => (
        <div key={gi} role="rowgroup">
          {g.tag && (
            <div className="set-group" role="row">
              <span role="cell">{g.tag}</span>
            </div>
          )}
          {g.rows.map((r) => (
            <div key={r.n} className={`set-row${r.max ? ' max' : ''}`} role="row">
              <span role="cell">{r.n}</span>
              <span role="cell">{r.load}</span>
              <span role="cell">
                {r.reps}
                {r.max && <em className="set-max">최대</em>}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** 종목 한 칸: 번호·이름·요령 한 줄·세트 표. 세트가 많으면 접어 둔다 */
export function ExerciseBlock({ e, index, open }: { e: CycleExercise; index: number; open?: boolean }) {
  return (
    <details className="ex-block" open={open ?? e.sets.length <= 6}>
      <summary>
        <span className="ex-num">{index + 1}</span>
        <span className="ex-title">
          <b>{e.name}</b>
          <span className="ex-brief">
            {setsBrief(e)} · 휴식 {restText(e.rest)}
          </span>
        </span>
      </summary>
      <div className="ex-body">
        <p className="ex-tech">
          {e.technique}
          {e.note ? ` — ${e.note}` : ''}
        </p>
        <SetTable e={e} />
        {e.exerciseId ? (
          <div className="ex-links">
            <HowTo exerciseId={e.exerciseId} keyPoint />
            <a href={`#/wiki?ex=${e.exerciseId}`}>3D 시연 보기 ›</a>
          </div>
        ) : (
          <p className="tiny muted">앱 백과에 없는 종목이라 3D 시연이 없습니다.</p>
        )}
      </div>
    </details>
  );
}
