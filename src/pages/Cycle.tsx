// 4주 사이클: 받은 PT 프로그램(웨이트 · 스테로이드)을 4주 달력으로 보고, 세트·휴식 타이머로 따라 하며, 벌킹 식단표를 함께 본다.
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ask } from '../components/Dialog';
import { HowTo } from '../components/HowTo';
import { Card, NumberInput, Segmented, Stat } from '../components/ui';
import { BULK_FOODS, BULK_MEALS, BULK_RULES, CYCLE_PLANS } from '../data/cycles';
import { playCue, setSoundOn, soundOn, unlockAudio } from '../lib/beep';
import { fmtDuration } from '../lib/cardio';
import {
  addRest,
  buildSteps,
  bulkTotals,
  completeSet,
  cycleCue,
  cycleDayName,
  cycleGrid,
  cycleLog,
  cycleToday,
  cycleView,
  dayLoad,
  defaultResult,
  nextMealIndex,
  pauseCycle,
  resumeCycle,
  setText,
  skipCycleStep,
  startCycleRun,
  volumeTone,
  weekAnalysis,
  type CycleCell,
  type CycleDay,
  type CyclePlan,
  type CyclePlanId,
  type CycleRun,
  type RestPick,
  type SetStep,
} from '../lib/cycle';
import { isoDate, MUSCLE_LABEL } from '../lib/format';
import { sourceById } from '../lib/sources';
import { actions, useStore } from '../lib/store';

const Body3D = lazy(() => import('../components/Body3D'));

type Tab = CyclePlanId | 'diet';
const TABS: { value: Tab; label: string }[] = [
  { value: 'weight', label: '웨이트' },
  { value: 'steroid', label: '스테로이드' },
  { value: 'diet', label: '벌킹 식단' },
];
const readTab = (): Tab | null => TABS.find((t) => location.hash.includes(`tab=${t.value}`))?.value ?? null;
const planOf = (id: CyclePlanId) => CYCLE_PLANS.find((p) => p.id === id)!;

const RUN_KEY = 'minimalpt.cycleRun';
const findDay = (plan: CyclePlan, week: number, dayId: string) => plan.weeks.find((w) => w.week === week)?.days.find((d) => d.id === dayId);
const loadRun = (): CycleRun | null => {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as CycleRun | null;
    return r && CYCLE_PLANS.some((p) => p.id === r.planId) && findDay(planOf(r.planId), r.week, r.dayId) ? r : null;
  } catch {
    return null;
  }
};
const saveRun = (r: CycleRun | null) => (r ? localStorage.setItem(RUN_KEY, JSON.stringify(r)) : localStorage.removeItem(RUN_KEY));

const REST_PICKS: { value: RestPick; label: string }[] = [
  { value: 'min', label: '짧게' },
  { value: 'mid', label: '보통' },
  { value: 'max', label: '길게' },
];
const restText = ([a, b]: [number, number]) => {
  const f = (s: number) => (s < 60 ? `${s}초` : `${s / 60}분`);
  return a === b ? f(a) : `${f(a)}~${f(b)}`;
};
const md = (date: string) => date.slice(5).replace('-', '/');

function Thumb({ id }: { id?: string }) {
  const [failed, setFailed] = useState(false);
  if (!id || failed) return <span className="cycle-thumb" aria-hidden />;
  return <img className="cycle-thumb" src={`${import.meta.env.BASE_URL}thumbs/${id}.webp`} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

// ───────── 진행 타이머 ─────────

interface Finished {
  run: CycleRun;
  seconds: number;
  completed: boolean;
}

function Player({ run, onChange, onEnd }: { run: CycleRun; onChange: (r: CycleRun) => void; onEnd: (f: Finished) => void }) {
  const plan = planOf(run.planId);
  const day = findDay(plan, run.week, run.dayId)!;
  const steps = useMemo(() => buildSteps(day, run.pick, run.withAbs ? plan.abs : undefined), [day, run.pick, run.withAbs, plan]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  // 화면 꺼짐 막기(지원하는 기기만)
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => {});
    return () => void lock?.release().catch(() => {});
  }, []);

  const v = cycleView(run, steps, now);
  const paused = !!run.pausedAt;
  const [sound, setSound] = useState(soundOn);
  const last = useRef<{ index: number; left: number; done: boolean } | null>(null);
  const second = Math.ceil(v.left);
  useEffect(() => {
    const cue = cycleCue(last.current, v);
    last.current = { index: v.index, left: v.left, done: v.done };
    if (!cue) return;
    playCue(cue);
    if (cue !== 'tick') navigator.vibrate?.(cue === 'done' ? [200, 100, 200] : cue === 'work' ? [150, 80, 150] : 120);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.index, second, v.done]);

  // 지금 세트에 적는 실제 무게·횟수. 세트가 바뀌면 처방값(없으면 같은 종목의 직전 무게)으로 채운다
  const [input, setInput] = useState({ weight: '', reps: '' });
  useEffect(() => {
    const s = steps[v.index];
    if (s?.kind !== 'set') return;
    const d = defaultResult(s);
    const prevIndex = steps.findLastIndex((x, i) => i < v.index && x.kind === 'set' && x.ex === s.ex && !!run.results[i]);
    setInput({ weight: d.weight || (prevIndex >= 0 ? run.results[prevIndex]!.weight : ''), reps: d.reps });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.index]);

  const end = (completed: boolean) => onEnd({ run: v.run, seconds: Math.round(v.elapsed), completed });
  useEffect(() => {
    if (v.done) end(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.done]);
  const stop = async () => {
    if (await ask('지금까지 한 만큼으로 끝낼까요? 끝낸 세트는 기록에 남길 수 있습니다.', { confirm: '끝내기', cancel: '계속하기' })) end(false);
  };
  const toggleSound = () => {
    unlockAudio();
    setSoundOn(!sound);
    setSound(!sound);
  };

  const step = v.step;
  const shown: SetStep | null = step?.kind === 'set' ? step : v.nextSet;
  const names = [...day.exercises, ...(run.withAbs ? plan.abs.exercises : [])].map((e) => e.name);
  const doneIn = (ex: number) => steps.filter((s, i) => s.kind === 'set' && s.ex === ex && i < v.index).length;
  const nextRest = steps[v.index + 1];

  return (
    <>
      <Card
        title={cycleDayName(plan, run.week, day)}
        sub={`걸린 시간 ${fmtDuration(v.elapsed)} · 세트 ${v.setsDone}/${v.setsTotal}${paused ? ' · 일시 정지' : ''}`}
        className="cardio-player"
        action={
          <button className="btn sm" onClick={toggleSound} aria-pressed={sound}>
            소리 {sound ? '켬' : '끔'}
          </button>
        }
      >
        <div role="timer" aria-live="off">
          {step?.kind === 'rest' ? (
            <>
              <div className="tiny muted">{step.switching ? '종목 바꾸며 휴식' : '휴식'}</div>
              <div className="cardio-clock">{fmtDuration(v.left)}</div>
              {shown && (
                <p className="small">
                  다음: <b>{shown.name}</b> {shown.set + 1}/{shown.of}세트 · {setText(shown)}
                </p>
              )}
            </>
          ) : step ? (
            <>
              <div className="tiny muted">
                {step.ex + 1}/{names.length}번째 종목 · {step.set + 1}/{step.of}세트{step.tag ? ` · ${step.tag}` : ''}
                {step.max ? ' · 최대 무게' : ''}
              </div>
              <div className="cardio-step">{step.name}</div>
              <div className="cycle-target">{setText(step)}</div>
              <div className="tiny muted">
                {step.technique} · 세트 시간 {fmtDuration(v.inStep)}
              </div>
              {step.note && <p className="small dim">{step.note}</p>}
            </>
          ) : (
            <div className="cardio-step">완료</div>
          )}
        </div>

        {step?.kind === 'set' && (
          <div className="cycle-inputs">
            <label>
              <span className="tiny muted">실제 무게</span>
              <NumberInput value={input.weight} onChange={(weight) => setInput({ ...input, weight })} unit="kg" placeholder="0" />
            </label>
            <label>
              <span className="tiny muted">실제 횟수</span>
              <NumberInput value={input.reps} onChange={(reps) => setInput({ ...input, reps })} unit="회" placeholder="0" />
            </label>
          </div>
        )}

        <div className="progress-line" aria-label="전체 진행" style={{ marginTop: 12 }}>
          <div className="bar">
            <i style={{ width: `${Math.round((v.setsDone / Math.max(1, v.setsTotal)) * 100)}%` }} />
          </div>
        </div>

        <div className="row" style={{ gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          {step?.kind === 'set' ? (
            <button
              className="btn primary"
              style={{ flex: '1 1 180px' }}
              disabled={paused}
              onClick={() => {
                unlockAudio();
                onChange(completeSet(run, steps, Date.now(), input));
              }}
            >
              세트 완료{nextRest?.kind === 'rest' ? ` → 휴식 ${fmtDuration(nextRest.seconds)}` : ''}
            </button>
          ) : (
            <>
              <button className="btn" onClick={() => onChange(addRest(run, steps, Date.now(), -15))}>
                −15초
              </button>
              <button className="btn" onClick={() => onChange(addRest(run, steps, Date.now(), 30))}>
                +30초
              </button>
              <button className="btn primary" style={{ flex: '1 1 120px' }} onClick={() => onChange(skipCycleStep(run, steps, Date.now()))}>
                바로 시작
              </button>
            </>
          )}
        </div>
        <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <button
            className="btn sm"
            onClick={() => {
              unlockAudio();
              onChange(paused ? resumeCycle(run, Date.now()) : pauseCycle(run, Date.now()));
            }}
          >
            {paused ? '계속' : '일시 정지'}
          </button>
          {step?.kind === 'set' && (
            <button className="btn sm" onClick={() => onChange(skipCycleStep(run, steps, Date.now()))}>
              이 세트 건너뛰기
            </button>
          )}
          <button className="btn sm" onClick={stop}>
            끝내기
          </button>
        </div>
        <p className="tiny muted" style={{ marginTop: 10 }}>
          세트를 마치면 「세트 완료」를 누르세요. 휴식이 끝나면 소리·진동으로 알리고 다음 세트로 넘어갑니다. 화면을 닫았다 열어도 이어집니다.
        </p>
      </Card>

      {shown?.exerciseId && (
        <Card title={`${shown.name} 자세`} sub="3D 시연과 요령">
          <details className="howto">
            <summary className="small">3D로 자세 보기</summary>
            <Suspense fallback={<p className="small dim">불러오는 중…</p>}>
              <Body3D key={shown.exerciseId} id={shown.exerciseId} name={shown.name} fallback={<p className="small dim">이 기기에서는 3D를 볼 수 없습니다. 백과에서 그림으로 확인하세요.</p>} />
            </Suspense>
          </details>
          <div style={{ marginTop: 8 }}>
            <HowTo exerciseId={shown.exerciseId} keyPoint />
          </div>
        </Card>
      )}

      <Card title="오늘 순서" sub="끝낸 세트 / 전체 세트">
        <ol className="list">
          {names.map((name, ex) => {
            const of = steps.filter((s) => s.kind === 'set' && s.ex === ex).length;
            const n = doneIn(ex);
            const current = shown?.ex === ex;
            return (
              <li key={`${name}-${ex}`} className="row between" style={{ gap: 8 }} aria-current={current ? 'step' : undefined}>
                <span className="small" style={{ fontWeight: current ? 650 : 400 }}>
                  {current && <span aria-hidden>▸ </span>}
                  {name}
                </span>
                <span className="tiny muted" style={{ whiteSpace: 'nowrap' }}>
                  {n >= of ? '✓ ' : ''}
                  {n}/{of}
                </span>
              </li>
            );
          })}
        </ol>
      </Card>
    </>
  );
}

function Summary({ finished, onClose }: { finished: Finished; onClose: () => void }) {
  const plan = planOf(finished.run.planId);
  const day = findDay(plan, finished.run.week, finished.run.dayId)!;
  const steps = buildSteps(day, finished.run.pick, finished.run.withAbs ? plan.abs : undefined);
  const log = cycleLog(finished.run, steps, cycleDayName(plan, finished.run.week, day));
  const sets = log.exercises.reduce((s, e) => s + e.sets.length, 0);
  const volume = log.exercises.reduce((s, e) => s + e.sets.reduce((a, x) => a + x.weight * x.reps, 0), 0);
  const save = () => {
    actions.addCycleLog(log);
    onClose();
  };
  return (
    <Card title={finished.completed ? '오늘 운동을 모두 끝냈습니다' : '운동을 끝냈습니다'} sub={log.dayName} className="cardio-player">
      <div className="stats">
        <Stat label="걸린 시간" value={fmtDuration(finished.seconds)} />
        <Stat label="끝낸 세트" value={sets} unit="세트" />
        <Stat label="볼륨" value={Math.round(volume).toLocaleString('ko-KR')} unit="kg" />
      </div>
      {sets > 0 ? (
        <p className="tiny muted" style={{ marginTop: 8 }}>
          저장하면 기록·운동 현황에 합쳐지고, 4주 달력의 이 날에 ✓ 표시가 됩니다. 횟수를 적지 않은 세트는 빠집니다.
        </p>
      ) : (
        <p className="small dim" style={{ marginTop: 8 }}>
          횟수를 적은 세트가 없어 남길 기록이 없습니다.
        </p>
      )}
      <div className="row" style={{ gap: 8, marginTop: 12 }}>
        {sets > 0 && (
          <button className="btn primary" style={{ flex: 1 }} onClick={save}>
            기록에 저장
          </button>
        )}
        <button className="btn" onClick={onClose}>
          {sets > 0 ? '저장 안 함' : '닫기'}
        </button>
      </div>
    </Card>
  );
}

// ───────── 프로그램 보기 ─────────

const CELL_MARK: Record<CycleCell['status'], string> = { done: '✓', today: '오늘', missed: '놓침', upcoming: '', before: '시작 전' };

function PlanView({ plan, onStart }: { plan: CyclePlan; onStart: (week: number, day: CycleDay, pick: RestPick, withAbs: boolean) => void }) {
  const { data } = useStore();
  const today = isoDate();
  const active = data.cycle?.planId === plan.id ? data.cycle : null;
  const grid = useMemo(() => (active ? cycleGrid(plan, active, data.logs, today) : null), [plan, active, data.logs, today]);
  const now = active ? cycleToday(plan, active, data.logs, today) : null;

  const initial = now?.day ? { week: now.week, dayId: now.day.id } : now?.next ? { week: now.next.week, dayId: now.next.day.id } : { week: 1, dayId: plan.weeks[0]!.days[0]!.id };
  const [sel, setSel] = useState(initial);
  const [pick, setPick] = useState<RestPick>('mid');
  const [withAbs, setWithAbs] = useState(false);
  const week = plan.weeks.find((w) => w.week === sel.week) ?? plan.weeks[0]!;
  const day = week.days.find((d) => d.id === sel.dayId) ?? week.days[0]!;
  const analysis = useMemo(() => weekAnalysis(week), [week]);
  const load = dayLoad(day, pick);
  const absLoad = dayLoad(plan.abs, pick);
  const peak = Math.max(1, ...analysis.byMuscle.map((m) => m.sets));

  const start = async () => {
    const other = data.cycle && data.cycle.planId !== plan.id ? planOf(data.cycle.planId) : null;
    if (other && !(await ask(`지금 진행 중인 ${other.name}을(를) 멈추고 ${plan.name}을(를) 시작할까요? 지난 운동 기록은 그대로 남습니다.`, { confirm: '바꿔서 시작' }))) return;
    actions.setCycle({ planId: plan.id, startedAt: today });
  };
  const quit = async () => {
    if (await ask('이 사이클을 그만둘까요? 지난 운동 기록은 그대로 남습니다.', { confirm: '그만두기', danger: true })) actions.setCycle(null);
  };

  return (
    <>
      {plan.caution && (
        <div className="notice error" role="note">
          {plan.caution}
        </div>
      )}

      <Card
        title={plan.name}
        sub={now ? (now.week > 4 ? `4주를 마쳤습니다 · ${now.done}/${now.total}일 완료` : `${now.week}주차 · ${now.done}/${now.total}일 완료 · ${md(active!.startedAt)} 시작`) : '아직 시작 전'}
        action={
          active ? (
            <button className="btn sm ghost" onClick={quit}>
              그만두기
            </button>
          ) : (
            <button className="btn sm primary" onClick={start}>
              이번 주부터 시작
            </button>
          )
        }
      >
        <p className="small">{plan.summary}</p>
        {now && now.week <= 4 && (
          <p className="key-point" style={{ marginTop: 10 }}>
            <span className="key-point-label">오늘</span>
            {now.day ? `${now.day.label} 하는 날입니다.` : now.next ? `쉬는 날입니다. 다음 운동은 ${md(now.next.date)} ${now.next.day.label}.` : '남은 운동이 없습니다.'}
          </p>
        )}

        <div className="cycle-grid" role="group" aria-label="4주 달력">
          {plan.weeks.map((w, wi) => (
            <div key={w.week} className="cycle-week">
              <div className="cycle-week-head">
                <b>{w.week}주차</b> <span className="muted">{w.theme}</span>
              </div>
              <div className="cycle-cells">
                {w.days.map((d, di) => {
                  const cell = grid?.[wi]?.[di];
                  const picked = sel.week === w.week && sel.dayId === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      className={`cycle-cell ${cell?.status ?? ''}`}
                      aria-pressed={picked}
                      onClick={() => setSel({ week: w.week, dayId: d.id })}
                      aria-label={`${w.week}주차 ${d.label}${cell ? ` ${md(cell.date)} ${CELL_MARK[cell.status]}` : ''}`}
                    >
                      <span className="cycle-cell-day">{d.label.split(' · ')[0]}</span>
                      <span className="cycle-cell-part">{d.part}</span>
                      <span className="cycle-cell-mark">{cell ? CELL_MARK[cell.status] || md(cell.date) : `${dayLoad(d).sets}세트`}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <ul className="bullets small dim" style={{ marginTop: 12 }}>
          {plan.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="tiny muted" style={{ marginTop: 6 }}>
          자료: {plan.source}
        </p>
      </Card>

      <div className="cols">
        <Card title={`${week.week}주차 · ${day.label}`} sub={`${day.exercises.length}종목 · ${load.sets}세트 · 약 ${load.minutes}분`}>
          <div className="cycle-start">
            <div>
              <div className="tiny muted" style={{ marginBottom: 4 }}>
                휴식 길이
              </div>
              <Segmented value={pick} options={REST_PICKS} onChange={setPick} label="휴식 길이" />
            </div>
            <label className="row small" style={{ gap: 6 }}>
              <input type="checkbox" checked={withAbs} onChange={(e) => setWithAbs(e.target.checked)} />
              복근 이어서 하기(+{absLoad.sets}세트 · 약 {absLoad.minutes}분)
            </label>
            <button
              className="btn primary block"
              onClick={() => {
                unlockAudio();
                onStart(week.week, day, pick, withAbs);
              }}
            >
              타이머로 운동 시작
            </button>
          </div>

          <ol className="cycle-exercises">
            {[...day.exercises, ...(withAbs ? plan.abs.exercises : [])].map((e, i) => (
              <li key={`${e.name}-${i}`}>
                <Thumb id={e.exerciseId} />
                <div className="grow" style={{ minWidth: 0 }}>
                  <div className="row between" style={{ gap: 8, alignItems: 'baseline' }}>
                    <b className="small">
                      {i + 1}. {e.name}
                    </b>
                    <span className="tiny muted" style={{ whiteSpace: 'nowrap' }}>
                      휴식 {restText(e.rest)}
                    </span>
                  </div>
                  <div className="tiny muted">{e.technique}</div>
                  <div className="cycle-sets">
                    {e.sets.map((st, si) => (
                      <span key={si} className={`chip${st.max ? ' solid' : ''}`} title={st.tag}>
                        {st.tag && e.sets[si - 1]?.tag !== st.tag ? `${st.tag} ` : ''}
                        {setText(st)}
                      </span>
                    ))}
                  </div>
                  {e.note && <p className="tiny dim">{e.note}</p>}
                  {e.exerciseId ? (
                    <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                      <HowTo exerciseId={e.exerciseId} keyPoint />
                      <a className="small" href={`#/wiki?ex=${e.exerciseId}`}>
                        3D 시연·근육 보기 ›
                      </a>
                    </div>
                  ) : (
                    <p className="tiny muted">앱 백과에 없는 종목이라 3D 시연이 없습니다.</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card title={`${week.week}주차 이렇게 하세요`} sub={week.theme}>
          <p className="key-point">
            <span className="key-point-label">
              <span aria-hidden>★</span> 목표
            </span>
            {week.goal}
          </p>
          <ul className="bullets small" style={{ marginTop: 10 }}>
            {week.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className="stats" style={{ marginTop: 12 }}>
            <Stat label="운동일" value={week.days.length} unit="일" />
            <Stat label="주간 세트" value={analysis.sets} unit="세트" />
            <Stat label="주간 시간" value={Math.round((analysis.minutes / 60) * 10) / 10} unit="시간" />
          </div>
          <div style={{ marginTop: 12 }}>
            <div className="tiny muted">근육별 주간 세트(복근 제외 · 워밍업 세트 포함)</div>
            {analysis.byMuscle.map((m) => {
              const tone = volumeTone(m.sets);
              return (
                <div key={m.muscle} className="cycle-bar">
                  <span className="small">{MUSCLE_LABEL[m.muscle]}</span>
                  <span className="bar" aria-hidden>
                    <i style={{ width: `${Math.round((m.sets / peak) * 100)}%` }} />
                  </span>
                  <span className="tiny muted">
                    {m.sets}세트{tone === 'low' ? ' · 적음' : tone === 'high' ? ' · 많음' : ''}
                  </span>
                </div>
              );
            })}
            {analysis.unmapped > 0 && <p className="tiny muted">앱에 없는 종목 {analysis.unmapped}세트는 근육별 합계에서 빠졌습니다.</p>}
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            보는 법: 근육당 주 10세트 이상이면 근육이 잘 자라고, 25세트를 넘으면 회복이 따라오는지 살펴야 합니다. 큰 종목은 2분 넘게 쉬는 편이 무게를 지키는 데 유리합니다. 근거:{' '}
            {sourceById('volume2017').label}, {sourceById('rest2016').label}
          </p>
        </Card>
      </div>
    </>
  );
}

// ───────── 벌킹 식단표 ─────────

const MEAL_KIND: Record<(typeof BULK_MEALS)[number]['kind'], string> = { meal: '식사', shake: '셰이크', supplement: '보충제', workout: '운동' };

function DietView() {
  const [clock, setClock] = useState(() => new Date().toTimeString().slice(0, 5));
  useEffect(() => {
    const t = setInterval(() => setClock(new Date().toTimeString().slice(0, 5)), 30_000);
    return () => clearInterval(t);
  }, []);
  const next = nextMealIndex(BULK_MEALS, clock);
  const total = bulkTotals(BULK_MEALS);
  return (
    <>
      <Card title="벌킹 식단표" sub="07:00 기상 · 15:00 운동 기준 하루 시간표" action={<a className="btn sm ghost" href="#/diet">식단 기록 ›</a>}>
        <div className="stats">
          <Stat label="탄수화물" value={total.carbG} unit="g" />
          <Stat label="단백질" value={`약 ${total.proteinG}`} unit="g" />
          <Stat label="끼니" value={BULK_MEALS.length} unit="번" />
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>
          표의 g은 음식 무게가 아니라 탄수화물·단백질 양으로 읽습니다(탄수화물 60g ≈ 밥 2/3공기, 소고기 단백질 30g ≈ 살코기 약 150g). 지방은 원문에 없어 합계에서 뺐고, 탄수화물·단백질만으로 약{' '}
          {total.kcal.toLocaleString('ko-KR')}kcal입니다.
        </p>
        <p className="key-point" style={{ marginTop: 10 }}>
          <span className="key-point-label">지금 {clock}</span>
          다음 차례: {BULK_MEALS[next]!.time} {BULK_MEALS[next]!.title}
        </p>
        <ol className="cycle-meals">
          {BULK_MEALS.map((m, i) => (
            <li key={m.time} className={i === next ? 'next' : i < next ? 'past' : ''} aria-current={i === next ? 'step' : undefined}>
              <div className="cycle-meal-time">
                <b>{m.time}</b>
                <span className="tiny muted">{MEAL_KIND[m.kind]}</span>
              </div>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="small">
                  <b>{m.title}</b>
                  {(m.carbG > 0 || m.proteinG > 0) && (
                    <span className="tiny muted">
                      {' '}
                      · 탄 {m.carbG}g · 단 {m.proteinG}g
                    </span>
                  )}
                </div>
                {m.foods.length > 0 && <div className="small">{m.foods.join(' + ')}</div>}
                {m.supplements.length > 0 && <div className="tiny muted">보충제: {m.supplements.join(' · ')}</div>}
                {m.note && <div className="tiny dim">{m.note}</div>}
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <div className="cols">
        <Card title="음식 고르기" sub="표의 '빠른·느린' 음식 종류">
          <dl className="guide-summary small">
            {BULK_FOODS.map((f) => (
              <div key={f.label} style={{ display: 'contents' }}>
                <dt>{f.label}</dt>
                <dd>{f.items}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title="조정 규칙">
          <ul className="bullets small">
            {BULK_RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Card>
      </div>
      <div className="notice" role="note">
        보충제와 약국 제품(간 보호제·우루사·남성호르몬 촉진제 등)은 받은 식단표에 적힌 그대로 옮긴 것이며 앱이 권하는 것은 아닙니다. 먹기 전에 의사·약사와 상의하세요. 내 몸에 맞는 하루 열량과 영양 목표는{' '}
        <a href="#/guide">가이드 › 식단</a>에서 확인할 수 있습니다.
      </div>
    </>
  );
}

// ───────── 화면 ─────────

export default function Cycle() {
  const { data } = useStore();
  const [tab, setTab] = useState<Tab>(() => readTab() ?? data.cycle?.planId ?? 'weight');
  const [run, setRunState] = useState<CycleRun | null>(loadRun);
  const [finished, setFinished] = useState<Finished | null>(null);
  const setRun = (r: CycleRun | null) => {
    saveRun(r);
    setRunState(r);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>4주 사이클</h1>
          <p>받은 프로그램을 4주 달력과 세트·휴식 타이머로 따라 합니다</p>
        </div>
      </div>

      {run ? (
        <Player
          run={run}
          onChange={setRun}
          onEnd={(f) => {
            setRun(null);
            setFinished(f);
            window.scrollTo(0, 0);
          }}
        />
      ) : finished ? (
        <Summary finished={finished} onClose={() => setFinished(null)} />
      ) : (
        <>
          <Segmented value={tab} options={TABS} onChange={setTab} label="보기" />
          {tab === 'diet' ? (
            <DietView />
          ) : (
            <PlanView
              key={`${tab}-${data.cycle?.planId === tab ? data.cycle.startedAt : ''}`}
              plan={planOf(tab)}
              onStart={(week, day, pick, withAbs) => {
                setRun(startCycleRun({ planId: tab, week, dayId: day.id, withAbs, pick, date: isoDate() }, Date.now()));
                window.scrollTo(0, 0);
              }}
            />
          )}
        </>
      )}
    </>
  );
}
