// 가이드 › 유산소·HIIT. 30분 세션을 고르고 "운동 시작하기"로 구간 타이머를 돌리며 걸린 시간을 잰다.
import { useEffect, useRef, useState } from 'react';
import { CardioForm } from '../components/CardioForm';
import { ask } from '../components/Dialog';
import { Card, Segmented, Stat } from '../components/ui';
import { playCue, setSoundOn, soundOn, unlockAudio } from '../lib/beep';
import { DEFAULT_WEIGHT } from '../lib/burn';
import {
  BURN_FACTS,
  cueBetween,
  CARDIO_PRINCIPLES,
  CARDIO_SESSIONS,
  cardioName,
  finishRun,
  fmtDuration,
  heartRateZones,
  outline,
  pauseRun,
  resumeRun,
  runView,
  sessionById,
  sessionKcal,
  sessionSeconds,
  skipStep,
  startRun,
  thirtyMinute,
  type CardioLevel,
  type CardioRun,
  type CardioSession,
  type StepKind,
} from '../lib/cardio';
import { useDerived } from '../lib/derived';
import { isoDate } from '../lib/format';
import { sourceById, type SourceId } from '../lib/sources';
import { actions } from '../lib/store';

const RUN_KEY = 'minimalpt.cardioRun';
const loadRun = (): CardioRun | null => {
  try {
    const r = JSON.parse(localStorage.getItem(RUN_KEY) ?? 'null') as CardioRun | null;
    return r && sessionById(r.sessionId) ? r : null;
  } catch {
    return null;
  }
};
const saveRun = (r: CardioRun | null) => (r ? localStorage.setItem(RUN_KEY, JSON.stringify(r)) : localStorage.removeItem(RUN_KEY));

const PLACE: Record<CardioSession['place'], string> = { gym: '헬스장', home: '집', outdoor: '야외·러닝머신' };
const KIND: Record<StepKind, string> = { warmup: '워밍업', work: '운동', easy: '회복', cooldown: '마무리' };

const Refs = ({ ids }: { ids: SourceId[] }) => (
  <p className="tiny muted" style={{ marginTop: 6 }}>
    근거: {ids.map((id) => sourceById(id).label).join(', ')}
  </p>
);

interface Result {
  sessionId: string;
  seconds: number;
  kcal: number;
  completed: boolean;
}

function Player({ run, onChange, onEnd, kg }: { run: CardioRun; onChange: (r: CardioRun) => void; onEnd: (r: Result) => void; kg: number }) {
  const session = sessionById(run.sessionId)!;
  const steps = session.steps;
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
  const v = runView(run, steps, now);
  const [sound, setSound] = useState(soundOn);
  // 구간이 바뀌면 소리·진동, 구간 끝 3초 전부터 째깍. 화면을 다시 열었을 때(직전 상태 없음)는 울리지 않는다
  const last = useRef<{ index: number; left: number; done: boolean } | null>(null);
  const second = Math.ceil(v.left);
  useEffect(() => {
    const cue = cueBetween(last.current, v);
    last.current = { index: v.index, left: v.left, done: v.done };
    if (!cue) return;
    playCue(cue);
    if (cue !== 'tick') navigator.vibrate?.(cue === 'done' ? [200, 100, 200] : 150);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.index, second, v.done]);
  const toggleSound = () => {
    unlockAudio();
    setSoundOn(!sound);
    setSound(!sound);
  };
  const end = () => {
    const f = finishRun(run, steps, Date.now());
    onEnd({ sessionId: session.id, seconds: f.seconds, kcal: sessionKcal(steps, kg, f.spent).kcal, completed: f.completed });
  };
  useEffect(() => {
    if (v.done) end();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.done]);
  const paused = !!run.pausedAt;
  const soFar = sessionKcal(steps, kg, [...run.spent, Math.max(0, v.elapsed - run.stepStart)]).kcal;
  const stop = async () => {
    if (await ask('지금까지 한 만큼으로 끝낼까요? 걸린 시간과 칼로리를 보여 드립니다.', { confirm: '끝내기', cancel: '계속하기' })) end();
  };

  return (
    <Card
      title={session.name}
      sub={`걸린 시간 ${fmtDuration(v.elapsed)} · 약 ${soFar}kcal`}
      className="cardio-player"
      action={
        <button className="btn sm" onClick={toggleSound} aria-pressed={sound}>
          소리 {sound ? '켬' : '끔'}
        </button>
      }
    >
      <div role="timer" aria-live="off">
        <div className="tiny muted">
          {v.step ? `${KIND[v.step.kind]} · ${v.index + 1}/${steps.length}` : '끝'}
          {paused && ' · 일시 정지'}
        </div>
        <div className="cardio-step">{v.step?.label ?? '완료'}</div>
        <div className="cardio-clock">{fmtDuration(v.left)}</div>
        {v.step?.cue && <p className="small dim">{v.step.cue}</p>}
        <div className="progress-line" aria-label="전체 진행">
          <div className="bar">
            <i style={{ width: `${Math.round(v.progress * 100)}%` }} />
          </div>
          <div className="tiny muted">
            {v.next ? `다음: ${v.next.label} (${fmtDuration(v.next.seconds)})` : '마지막 구간'} · 계획 {fmtDuration(sessionSeconds(session))}
          </div>
        </div>
      </div>
      <div className="row" style={{ gap: 8, marginTop: 14 }}>
        <button
          className="btn primary"
          style={{ flex: 1 }}
          onClick={() => {
            unlockAudio();
            onChange(paused ? resumeRun(run, Date.now()) : pauseRun(run, Date.now()));
          }}
        >
          {paused ? '계속하기' : '일시 정지'}
        </button>
        <button className="btn" onClick={() => onChange(skipStep(run, steps, Date.now()))}>
          다음 구간
        </button>
        <button className="btn" onClick={stop}>
          끝내기
        </button>
      </div>
      <p className="tiny muted" style={{ marginTop: 10 }}>
        가슴 통증·심한 어지러움·숨이 비정상적으로 차면 바로 멈추세요. 다른 화면에 다녀와도 시간은 계속 잽니다. 구간이 바뀔 때와 끝나기 3초 전부터 소리로 알려 드립니다.
      </p>
    </Card>
  );
}

function ResultCard({ result, onClose }: { result: Result; onClose: () => void }) {
  const s = sessionById(result.sessionId)!;
  const save = () => {
    actions.addCardio({ date: isoDate(), ...result });
    onClose();
  };
  return (
    <Card title={result.completed ? '수고했어요! 세션 완료' : '세션 종료'} sub={s.name}>
      <div className="stats">
        <Stat label="걸린 시간" value={fmtDuration(result.seconds)} />
        <Stat label="예상 소모" value={result.kcal} unit="kcal" />
        <Stat label="계획" value={fmtDuration(sessionSeconds(s))} />
      </div>
      <p className="tiny muted" style={{ marginTop: 8 }}>
        일시 정지한 시간은 빼고 쟀습니다. 칼로리는 체중과 활동별 평균 강도(MET)로 계산한 근사치라 실제와 ±20% 넘게 다를 수 있습니다.
      </p>
      <div className="row" style={{ gap: 8, marginTop: 12 }}>
        <button className="btn primary" style={{ flex: 1 }} onClick={save}>
          기록 저장
        </button>
        <button className="btn" onClick={onClose}>
          저장 안 함
        </button>
      </div>
    </Card>
  );
}

function SessionCard({ s, kg, onStart }: { s: CardioSession; kg: number; onStart: () => void }) {
  const c = sessionKcal(s.steps, kg);
  return (
    <Card title={s.name} sub={`${PLACE[s.place]} · 약 ${c.minutes}분 · 약 ${c.kcal}kcal`}>
      <p className="small">{s.summary}</p>
      <p className="small dim" style={{ marginTop: 4 }}>
        {s.forWho}
      </p>
      <p className="small dim" style={{ marginTop: 4 }}>
        <b>강도</b> {s.intensity}
      </p>
      <details style={{ marginTop: 8 }}>
        <summary className="small">순서와 요령 보기</summary>
        <ul className="bullets" style={{ marginTop: 6 }}>
          {outline(s).map((o) => (
            <li key={o.label}>
              {o.label} <span className="muted">{o.minutes}분</span>
            </li>
          ))}
          {s.tips.map((t) => (
            <li key={t} className="dim">
              {t}
            </li>
          ))}
        </ul>
        <Refs ids={s.refs} />
      </details>
      <button className="btn primary block" style={{ marginTop: 12 }} onClick={onStart}>
        운동 시작하기
      </button>
    </Card>
  );
}

export default function Cardio() {
  const { data, profile, latest, age } = useDerived();
  const kg = latest?.weight ?? DEFAULT_WEIGHT;
  const [level, setLevel] = useState<CardioLevel>(profile && profile.level !== 'beginner' ? 'intermediate' : 'beginner');
  const [run, setRunState] = useState<CardioRun | null>(loadRun);
  const [result, setResult] = useState<Result | null>(null);
  const setRun = (r: CardioRun | null) => {
    saveRun(r);
    setRunState(r);
  };
  const start = async (id: string) => {
    if (run && !(await ask('진행 중인 세션이 있습니다. 새로 시작할까요?', { confirm: '새로 시작' }))) return;
    setResult(null);
    unlockAudio();
    setRun(startRun(id, Date.now()));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const zones = profile ? heartRateZones(age) : null;
  const thirty = thirtyMinute(kg);
  const top = thirty.at(-1)!.kcal;
  const history = [...(data.cardio ?? [])].reverse().slice(0, 5);

  return (
    <>
      {run && (
        <Player
          run={run}
          kg={kg}
          onChange={setRun}
          onEnd={(r) => {
            setRun(null);
            setResult(r);
          }}
        />
      )}
      {result && <ResultCard result={result} onClose={() => setResult(null)} />}

      <Card title="바로 시작하는 30분 루틴" sub={`칼로리는 체중 ${kg}kg 기준${latest ? '' : '(인바디 기록이 없어 기본값)'}입니다. 처음이라면 초보 루틴을 주 3회부터.`}>
        <Segmented
          value={level}
          onChange={setLevel}
          label="수준"
          options={[
            { value: 'beginner' as const, label: '초보(과체중 포함)' },
            { value: 'intermediate' as const, label: '중급·HIIT' },
          ]}
        />
        {level === 'beginner' ? (
          <p className="tiny muted" style={{ marginTop: 8 }}>
            점프·달리기 없이 관절 부담이 적은 운동만 넣었습니다. 4주 동안 꾸준히 한 뒤 중급으로 넘어가세요.
          </p>
        ) : (
          <div className="notice" style={{ marginTop: 8 }}>
            HIIT는 주 3회 이상 유산소를 4주 넘게 해 왔고, 심장·대사 질환이나 운동 중 가슴 통증이 없는 사람에게 맞습니다. 주 2–3회만, 사이에 하루 이상 쉬세요.
          </div>
        )}
      </Card>
      <div className="cols">
        {CARDIO_SESSIONS.filter((s) => s.level === level).map((s) => (
          <SessionCard key={s.id} s={s} kg={kg} onStart={() => start(s.id)} />
        ))}
      </div>

      <Card title="직접 기록하기" sub="타이머 없이 한 걷기·달리기·자전거도 남기면 운동 현황에 합쳐집니다" action={<a className="btn sm ghost" href="#/stats">운동 현황 ›</a>}>
        <CardioForm />
      </Card>

      {history.length > 0 && (
        <Card title="최근 유산소 기록" sub={`모두 ${data.cardio!.length}회`}>
          <ul className="list">
            {history.map((h) => (
              <li key={h.id} className="row between" style={{ gap: 8 }}>
                <span className="small">
                  <span className="muted">{h.date.slice(5).replace('-', '/')}</span> {cardioName(h)}
                  {!h.completed && <span className="muted"> (중간 종료)</span>}
                </span>
                <span className="tiny muted" style={{ whiteSpace: 'nowrap' }}>
                  {fmtDuration(h.seconds)} · {h.kcal}kcal
                  <button
                    className="btn sm"
                    style={{ marginLeft: 8 }}
                    aria-label="기록 삭제"
                    onClick={async () => {
                      if (await ask('이 유산소 기록을 지울까요?', { confirm: '지우기', danger: true })) actions.deleteCardio(h.id);
                    }}
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="cols">
        <Card title={BURN_FACTS.title}>
          <ul className="bullets">
            {BURN_FACTS.points.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <Refs ids={BURN_FACTS.refs} />
        </Card>
        <Card title="30분 동안 같은 강도로 하면" sub={`체중 ${kg}kg 예상 소모(안정 시 대사 포함)`}>
          {thirty.map((o) => (
            <div key={o.key} className="progress-line">
              <div className="row between small">
                <span>{o.label}</span>
                <b>{o.kcal}kcal</b>
              </div>
              <div className="bar">
                <i style={{ width: `${Math.round((o.kcal / top) * 100)}%` }} />
              </div>
              {o.note && (
                <div className="tiny muted">
                  {o.note} · MET {o.met}
                </div>
              )}
            </div>
          ))}
          <p className="tiny muted" style={{ marginTop: 10 }}>
            kcal/분 = MET × 3.5 × 체중 ÷ 200. 실제 HIIT 세션은 쉬는 구간이 있어 30분 전체로는 이보다 적습니다. 운동 후 추가 소모는 이 값의 약 6–15%입니다.
          </p>
          <Refs ids={['compendium2024', 'laforgia2006']} />
        </Card>
      </div>

      <div className="cols">
        {CARDIO_PRINCIPLES.map((p) => (
          <Card key={p.title} title={p.title}>
            <ul className="bullets">
              {p.points.map((t) => (
                <li key={t}>{t}</li>
              ))}
              {p.title === '강도 재는 법' && zones && (
                <li>
                  <b>
                    내 기준(만 {age}세): 최대 약 {zones.max}회/분 · 중간 {zones.moderate[0]}–{zones.moderate[1]} · 센 강도 {zones.vigorous[0]}–{zones.vigorous[1]} · HIIT 세게 구간{' '}
                    {zones.interval[0]} 이상
                  </b>
                </li>
              )}
            </ul>
            <Refs ids={p.refs} />
          </Card>
        ))}
      </div>
    </>
  );
}
