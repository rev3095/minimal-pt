// 4주 사이클: 프로그램의 '날'을 모듈로 보고 내 순서를 짠다(요일에 묶이지 않음). 주차별 목표·분석과 모듈마다의 세트 표를 읽는다. 운동은 '오늘 하루'에서 타이머로 한다.
import { useMemo, useState } from 'react';
import { ExerciseBlock } from '../components/cycle/SetTable';
import { planOf, setRun, useCycleRun } from '../components/cycle/run';
import { ask } from '../components/Dialog';
import { Segmented, Stat } from '../components/ui';
import { unlockAudio } from '../lib/beep';
import {
  cycleProgress,
  dayBrief,
  defaultQueue,
  insertItem,
  moveItem,
  queueOf,
  removeItem,
  startCycleRun,
  volumeTone,
  weekAnalysis,
  type CyclePlan,
  type CyclePlanId,
  type QueueItem,
} from '../lib/cycle';
import { isoDate, MUSCLE_LABEL } from '../lib/format';
import { go } from '../lib/router';
import { sourceById } from '../lib/sources';
import { actions, useStore } from '../lib/store';

const TABS: { value: CyclePlanId; label: string }[] = [
  { value: 'weight', label: '웨이트' },
  { value: 'steroid', label: '스테로이드' },
];
const readTab = (): CyclePlanId | null => TABS.find((t) => location.hash.includes(`tab=${t.value}`))?.value ?? null;
const md = (date: string) => date.slice(5).replace('-', '/');

function PlanView({ plan }: { plan: CyclePlan }) {
  const { data } = useStore();
  const today = isoDate();
  const active = data.cycle?.planId === plan.id ? data.cycle : null;
  const progress = useMemo(() => (active ? cycleProgress(plan, active, data.logs) : null), [plan, active, data.logs]);
  const queue = active ? queueOf(plan, active) : defaultQueue(plan);
  const saveQueue = (q: QueueItem[]) => active && actions.setCycle({ ...active, queue: q });
  const doneCount = (week: number, dayId: string) => progress?.rows.filter((r) => r.week === week && r.dayId === dayId && r.status === 'done').length ?? 0;
  const inQueue = (week: number, dayId: string) => queue.filter((q) => q.week === week && q.dayId === dayId).length;

  const initial = progress?.next ? { week: progress.next.week, dayId: progress.next.dayId } : { week: 1, dayId: plan.weeks[0]!.days[0]!.id };
  const [sel, setSel] = useState(initial);
  const week = plan.weeks.find((w) => w.week === sel.week) ?? plan.weeks[0]!;
  const day = week.days.find((d) => d.id === sel.dayId) ?? week.days[0]!;
  const analysis = useMemo(() => weekAnalysis(week), [week]);
  const brief = dayBrief(day);
  const peak = Math.max(1, ...analysis.byMuscle.map((m) => m.sets));

  const start = async () => {
    const other = data.cycle && data.cycle.planId !== plan.id ? planOf(data.cycle.planId) : null;
    if (other && !(await ask(`지금 진행 중인 ${other.name}을(를) 멈추고 ${plan.name}을(를) 시작할까요? 지난 운동 기록은 그대로 남습니다.`, { confirm: '바꿔서 시작' }))) return;
    if (!other && plan.caution && !(await ask(plan.caution, { title: plan.name, confirm: '이해했고 시작합니다' }))) return;
    actions.setCycle({ planId: plan.id, startedAt: today });
  };
  const quit = async () => {
    if (await ask('이 사이클을 그만둘까요? 지난 운동 기록은 그대로 남습니다.', { confirm: '그만두기', danger: true })) actions.setCycle(null);
  };
  const runThis = () => {
    unlockAudio();
    setRun(startCycleRun({ planId: plan.id, week: week.week, dayId: day.id, withAbs: false, pick: 'mid', date: today }, Date.now()));
    go('day');
  };

  return (
    <>
      {plan.caution && (
        <div className="notice error" role="note">
          {plan.caution}
        </div>
      )}

      <section className="card">
        <div className="card-head">
          <div>
            <h2>{plan.name}</h2>
            <div className="sub">
              {progress
                ? progress.next
                  ? `${progress.done}/${progress.total}개 완료 · 다음 추천 ${progress.next.week}주차 ${progress.next.day.label} · ${md(active!.startedAt)} 시작`
                  : `4주 모두 완료 · ${progress.done}/${progress.total}개`
                : '아직 시작 전'}
            </div>
          </div>
          {active ? (
            <button className="btn sm ghost" onClick={quit}>
              그만두기
            </button>
          ) : (
            <button className="btn sm primary" onClick={start}>
              시작하기
            </button>
          )}
        </div>
        <p className="lead">{plan.summary}</p>

        <h3 className="section-title" style={{ marginTop: 14 }}>
          모듈 <span className="muted small">눌러서 내용 보기 · 요일과 상관없이 아무 날에나</span>
        </h3>
        <div className="cycle-grid" role="group" aria-label="운동 모듈">
          {plan.weeks.map((w) => (
            <div key={w.week} className="cycle-week">
              <div className="cycle-week-head">
                <b>{w.week}주차</b> <span className="muted">{w.theme}</span>
              </div>
              <div className="cycle-cells">
                {w.days.map((d) => {
                  const done = doneCount(w.week, d.id);
                  const isNext = progress?.next?.week === w.week && progress.next.dayId === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      className={`cycle-cell ${done ? 'done' : isNext ? 'today' : ''}`}
                      aria-pressed={sel.week === w.week && sel.dayId === d.id}
                      onClick={() => setSel({ week: w.week, dayId: d.id })}
                      aria-label={`${w.week}주차 ${d.label}${done ? ' 완료' : isNext ? ' 추천' : ''}`}
                    >
                      <span className="cycle-cell-day">{d.part}</span>
                      <span className="cycle-cell-part">{d.label.split(' · ')[0]} 자리</span>
                      <span className="cycle-cell-mark">{done ? '✓ 완료' : isNext ? '추천' : `${dayBrief(d).sets}세트`}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {active && (
          <details className="tips order-edit">
            <summary>
              내 순서 바꾸기 <span className="muted small">· 지금 {queue.length}개</span>
            </summary>
            <p className="tiny muted">위에서부터 차례로 추천합니다. ↑↓로 옮기고, ✕로 빼고, 모듈 카드 아래 ‘순서에 넣기’로 더할 수 있습니다.</p>
            <ol className="order-list">
              {(progress?.rows ?? []).map((r, i) => (
                <li key={r.id} className={`order-row ${r.status}`}>
                  <span className="order-n">{r.status === 'done' ? '✓' : r.n}</span>
                  <button type="button" className="order-name" onClick={() => setSel({ week: r.week, dayId: r.dayId })}>
                    <b>{r.day.part}</b>
                    <span className="tiny muted">
                      {r.week}주차 · {r.day.label.split(' · ')[0]}요일 자리{r.status === 'next' ? ' · 추천' : ''}
                    </span>
                  </button>
                  <span className="order-btns">
                    <button type="button" className="btn sm ghost" disabled={i === 0} onClick={() => saveQueue(moveItem(queue, r.id, -1))} aria-label={`${r.day.part} 위로`}>
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn sm ghost"
                      disabled={i === queue.length - 1}
                      onClick={() => saveQueue(moveItem(queue, r.id, 1))}
                      aria-label={`${r.day.part} 아래로`}
                    >
                      ↓
                    </button>
                    <button type="button" className="btn sm ghost" onClick={() => saveQueue(removeItem(queue, r.id))} aria-label={`${r.day.part} 빼기`}>
                      ✕
                    </button>
                  </span>
                </li>
              ))}
            </ol>
            <button type="button" className="btn sm ghost" onClick={() => actions.setCycle({ planId: active.planId, startedAt: active.startedAt })}>
              프로그램 순서로 되돌리기
            </button>
          </details>
        )}
        <details className="tips">
          <summary>이 프로그램의 규칙</summary>
          <ul className="bullets small">
            {plan.rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="tiny muted" style={{ marginTop: 6 }}>
            자료: {plan.source}
          </p>
        </details>
      </section>

      <div className="cols">
        <section className="card">
          <div className="today-kicker">
            {week.week}주차 · {week.theme}
          </div>
          <h2 className="today-title">{day.label.replace(/^. · /, '')}</h2>
          <div className="today-facts">
            <span>
              <b>{brief.exercises}</b>종목
            </span>
            <span>
              <b>{brief.sets}</b>세트
            </span>
            <span>
              약 <b>{brief.minutes}</b>분
            </span>
            <span>휴식 {brief.rest}</span>
          </div>
          <button className="btn primary big block" onClick={runThis}>
            ▶ 이 모듈 지금 타이머로 시작
          </button>
          {active && (
            <div className="row-btns" style={{ marginTop: 8 }}>
              <button type="button" className="btn sm ghost" onClick={() => saveQueue(insertItem(queue, week.week, day.id, progress?.next ? progress.next.n - 1 : queue.length))}>
                다음 순서로 넣기
              </button>
              <button type="button" className="btn sm ghost" onClick={() => saveQueue(insertItem(queue, week.week, day.id))}>
                맨 끝에 넣기
              </button>
              <span className="tiny muted">순서에 {inQueue(week.week, day.id)}번 있음</span>
            </div>
          )}
          <div className="ex-list" style={{ marginTop: 16 }}>
            {day.exercises.map((e, i) => (
              <ExerciseBlock key={`${day.id}-${e.name}-${i}`} e={e} index={i} />
            ))}
          </div>
        </section>

        <section className="card">
          <h2 className="section-title">{week.week}주차 이렇게 하세요</h2>
          <p className="key-point">
            <span className="key-point-label">
              <span aria-hidden>★</span> 목표
            </span>
            {week.goal}
          </p>
          <ul className="bullets" style={{ marginTop: 10 }}>
            {week.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className="stats" style={{ marginTop: 14 }}>
            <Stat label="운동일" value={week.days.length} unit="일" />
            <Stat label="주간 세트" value={analysis.sets} unit="세트" />
            <Stat label="주간 시간" value={Math.round((analysis.minutes / 60) * 10) / 10} unit="시간" />
          </div>
          <h3 className="section-title" style={{ marginTop: 16 }}>
            근육별 주간 세트
          </h3>
          {analysis.byMuscle.map((m) => {
            const tone = volumeTone(m.sets);
            return (
              <div key={m.muscle} className="cycle-bar">
                <span>{MUSCLE_LABEL[m.muscle]}</span>
                <span className="bar" aria-hidden>
                  <i style={{ width: `${Math.round((m.sets / peak) * 100)}%` }} />
                </span>
                <span className="small">
                  {m.sets}
                  {tone === 'low' ? ' · 적음' : tone === 'high' ? ' · 많음' : ''}
                </span>
              </div>
            );
          })}
          <p className="tiny muted" style={{ marginTop: 10 }}>
            복근 제외, 워밍업 세트 포함. 근육당 주 10세트 이상이면 잘 자라고, 25세트를 넘으면 회복을 살펴야 합니다.
            {analysis.unmapped > 0 && ` 앱에 없는 종목 ${analysis.unmapped}세트는 빠졌습니다.`} 근거: {sourceById('volume2017').label}, {sourceById('rest2016').label}
          </p>
        </section>
      </div>
    </>
  );
}

export default function Cycle() {
  const { data } = useStore();
  const run = useCycleRun();
  const [tab, setTab] = useState<CyclePlanId>(() => readTab() ?? data.cycle?.planId ?? 'weight');
  return (
    <>
      <div className="page-head">
        <div>
          <h1>4주 사이클</h1>
          <p>모듈을 골라 내 순서로 · 주차별 목표 · 세트 표</p>
        </div>
        <a className="btn sm ghost" href="#/day">
          오늘 하루 ›
        </a>
      </div>
      {run && (
        <a className="card entry-link" href="#/day">
          <div className="grow">
            <b>진행 중인 운동이 있습니다</b>
            <div className="small dim">눌러서 타이머로 돌아가기</div>
          </div>
          <span className="btn sm primary" aria-hidden>
            이어 하기 ›
          </span>
        </a>
      )}
      <Segmented value={tab} options={TABS} onChange={setTab} label="프로그램" />
      <PlanView key={`${tab}-${data.cycle?.planId === tab ? data.cycle.startedAt : ''}`} plan={planOf(tab)} />
    </>
  );
}
