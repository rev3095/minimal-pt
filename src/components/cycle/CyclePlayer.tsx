// 운동 진행 화면(집중 모드). 한 번에 하나만 크게 보여 준다: 지금 할 세트 또는 남은 휴식.
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ask } from '../Dialog';
import { HowTo } from '../HowTo';
import { playCue, setSoundOn, soundOn, unlockAudio } from '../../lib/beep';
import { fmtDuration } from '../../lib/cardio';
import {
  addRest,
  completeSet,
  cycleCue,
  cycleDayName,
  cycleView,
  defaultResult,
  pauseCycle,
  resumeCycle,
  setText,
  skipCycleStep,
  type CycleRun,
  type SetStep,
} from '../../lib/cycle';
import { setRun, stepsOfRun } from './run';

const Body3D = lazy(() => import('../Body3D'));

export interface Finished {
  run: CycleRun;
  seconds: number;
  completed: boolean;
}

const repsText = (r: string) => (!r ? '—' : /^[\d~]+$/.test(r) ? `${r}회` : r);

/** − 값 + 로 바꾸는 입력칸. 손가락으로 누르기 쉽게 크게 */
function Stepper({ label, value, unit, step, onChange }: { label: string; value: string; unit: string; step: number; onChange: (v: string) => void }) {
  const n = Number(value) || 0;
  const set = (v: number) => onChange(String(Math.max(0, Math.round(v * 10) / 10)));
  return (
    <div className="rep-stepper">
      <span className="rep-stepper-label">{label}</span>
      <div className="rep-stepper-box">
        <button type="button" aria-label={`${label} ${step} 줄이기`} onClick={() => set(n - step)}>
          −
        </button>
        <label className="rep-stepper-value">
          <input inputMode="decimal" value={value} placeholder="0" aria-label={label} onChange={(e) => onChange(e.target.value.replace(',', '.').replace(/[^0-9.]/g, ''))} />
          <em>{unit}</em>
        </label>
        <button type="button" aria-label={`${label} ${step} 늘리기`} onClick={() => set(n + step)}>
          +
        </button>
      </div>
    </div>
  );
}

export function CyclePlayer({ run, onEnd }: { run: CycleRun; onEnd: (f: Finished) => void }) {
  const { plan, day, steps } = stepsOfRun(run);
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

  // 지금 세트에 적을 실제 무게·횟수. 처방값, 없으면 같은 종목 직전 세트 값으로 채운다
  const [input, setInput] = useState({ weight: '', reps: '' });
  useEffect(() => {
    const s = steps[v.index];
    if (s?.kind !== 'set') return;
    const d = defaultResult(s);
    const prev = steps.findLastIndex((x, i) => i < v.index && x.kind === 'set' && x.ex === s.ex && !!run.results[i]);
    setInput({ weight: d.weight || (prev >= 0 ? run.results[prev]!.weight : ''), reps: d.reps || (prev >= 0 ? run.results[prev]!.reps : '') });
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
  const change = (r: CycleRun) => setRun(r);
  const toggleSound = () => {
    unlockAudio();
    setSoundOn(!sound);
    setSound(!sound);
  };

  const step = v.step;
  const focus: SetStep | null = step?.kind === 'set' ? step : v.nextSet;
  const list = [...day.exercises, ...(run.withAbs ? plan.abs.exercises : [])];
  // 지금(또는 곧 할) 종목의 세트 사다리
  const ladder = focus ? steps.map((s, i) => ({ s, i })).filter((x): x is { s: SetStep; i: number } => x.s.kind === 'set' && x.s.ex === focus.ex) : [];
  const nextRest = steps[v.index + 1];
  const restTotal = step?.kind === 'rest' ? step.seconds + run.extra : 0;

  return (
    <div className="player">
      <div className="player-top">
        <div>
          <div className="player-day">{cycleDayName(plan, run.week, day)}</div>
          <div className="player-meta">
            <b>{fmtDuration(v.elapsed)}</b> 운동 중 · 세트 {v.setsDone}/{v.setsTotal}
            {paused && ' · 멈춤'}
          </div>
        </div>
        <button className="btn sm" onClick={toggleSound} aria-pressed={sound}>
          소리 {sound ? '켬' : '끔'}
        </button>
      </div>
      <div className="player-track" aria-hidden>
        <i style={{ width: `${Math.round((v.setsDone / Math.max(1, v.setsTotal)) * 100)}%` }} />
      </div>

      {step?.kind === 'rest' ? (
        <section className="player-card rest" role="timer" aria-live="off" aria-label="휴식">
          <div className="player-kicker">{step.switching ? '다음 종목 준비 · 휴식' : '휴식'}</div>
          <div className="player-clock">{fmtDuration(v.left)}</div>
          <div className="player-restbar" aria-hidden>
            <i style={{ width: `${restTotal ? Math.round((v.left / restTotal) * 100) : 0}%` }} />
          </div>
          {focus && (
            <div className="player-next">
              <span className="tiny muted">다음</span>
              <b>{focus.name}</b>
              <span>
                {focus.set + 1}/{focus.of}세트 · {setText(focus)}
              </span>
            </div>
          )}
          <div className="player-actions">
            <button className="btn" onClick={() => change(addRest(run, steps, Date.now(), -15))}>
              −15초
            </button>
            <button className="btn" onClick={() => change(addRest(run, steps, Date.now(), 30))}>
              +30초
            </button>
            <button className="btn primary big" onClick={() => change(skipCycleStep(run, steps, Date.now()))}>
              바로 시작
            </button>
          </div>
        </section>
      ) : step ? (
        <section className="player-card" aria-label="지금 할 세트">
          <div className="player-kicker">
            {step.ex + 1}/{list.length} 종목{step.tag ? ` · ${step.tag}` : ''}
          </div>
          <h2 className="player-name">{step.name}</h2>
          <div className="player-target">
            <span className="player-setno">
              {step.set + 1}
              <small>/{step.of}세트</small>
            </span>
            <span className="player-goal">
              {step.load || '무게 자유'}
              <span className="x">×</span>
              {repsText(step.reps)}
            </span>
          </div>
          {step.max && <p className="player-warn">최대 무게 세트: 보조자나 안전바를 꼭 준비하세요.</p>}
          <p className="player-tech">
            {step.technique}
            {step.note ? ` — ${step.note}` : ''} · 세트 {fmtDuration(v.inStep)}
          </p>

          <div className="steppers">
            <Stepper label="실제 무게" unit="kg" step={2.5} value={input.weight} onChange={(weight) => setInput({ ...input, weight })} />
            <Stepper label="실제 횟수" unit="회" step={1} value={input.reps} onChange={(reps) => setInput({ ...input, reps })} />
          </div>
          <button
            className="btn primary big block"
            disabled={paused}
            onClick={() => {
              unlockAudio();
              change(completeSet(run, steps, Date.now(), input));
            }}
          >
            세트 완료{nextRest?.kind === 'rest' ? ` · ${fmtDuration(nextRest.seconds)} 쉬기` : ''}
          </button>
        </section>
      ) : null}

      <div className="player-controls">
        <button
          className="btn"
          onClick={() => {
            unlockAudio();
            change(paused ? resumeCycle(run, Date.now()) : pauseCycle(run, Date.now()));
          }}
        >
          {paused ? '다시 시작' : '일시 정지'}
        </button>
        {step?.kind === 'set' && (
          <button className="btn" onClick={() => change(skipCycleStep(run, steps, Date.now()))}>
            세트 건너뛰기
          </button>
        )}
        <button className="btn" onClick={stop}>
          운동 끝내기
        </button>
      </div>

      {focus && ladder.length > 0 && (
        <section className="card" aria-label={`${focus.name} 세트 진행`}>
          <h3 className="section-title">{focus.name} 세트</h3>
          <ol className="ladder">
            {ladder.map(({ s, i }) => {
              const r = run.results[i];
              const state = i < v.index ? (r ? 'done' : 'skip') : i === v.index || (step?.kind === 'rest' && i === v.index + 1) ? 'now' : 'todo';
              return (
                <li key={i} className={state}>
                  <span className="ladder-mark" aria-hidden>
                    {state === 'done' ? '✓' : state === 'now' ? '▶' : state === 'skip' ? '–' : s.set + 1}
                  </span>
                  <span className="ladder-plan">
                    {s.set + 1}세트 · {setText(s)}
                  </span>
                  <span className="ladder-real">{r ? `${r.weight || 0}kg × ${r.reps || 0}회` : state === 'skip' ? '건너뜀' : ''}</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {focus?.exerciseId && (
        <section className="card">
          <h3 className="section-title">{focus.name} 자세</h3>
          <HowTo exerciseId={focus.exerciseId} keyPoint open />
          <details className="howto" style={{ marginTop: 8 }}>
            <summary className="small">3D로 자세 보기</summary>
            <Suspense fallback={<p className="small dim">불러오는 중…</p>}>
              <Body3D key={focus.exerciseId} id={focus.exerciseId} name={focus.name} fallback={<p className="small dim">이 기기에서는 3D를 볼 수 없습니다.</p>} />
            </Suspense>
          </details>
        </section>
      )}

      <section className="card">
        <h3 className="section-title">오늘 순서</h3>
        <ol className="order">
          {list.map((e, ex) => {
            const of = steps.filter((s) => s.kind === 'set' && s.ex === ex).length;
            const n = steps.filter((s, i) => s.kind === 'set' && s.ex === ex && i < v.index).length;
            const current = focus?.ex === ex;
            return (
              <li key={`${e.name}-${ex}`} className={n >= of ? 'done' : current ? 'now' : ''} aria-current={current ? 'step' : undefined}>
                <span>{e.name}</span>
                <span className="order-count">
                  {n >= of ? '✓ ' : ''}
                  {n}/{of}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
