// 종목 상세의 3D 시연. 근육 모델 하나에 컷(절차)마다 자세를 입히고, 타겟 근육을 빨갛게 칠하고, 끌어서 모든 각도로 돌려 본다.
// three.js 와 모델(약 2MB)은 이 화면을 열 때만 받는다. WebGL 이 안 되면 fallback(기존 그림)을 보여 준다.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildDemo, buildMuscleDemo, VIEW_LABEL, type View } from '../lib/body3d/demo';
import { SUBS, type Sub } from '../lib/body3d/muscles';
import type { DemoStage } from '../lib/body3d/stage';
import type { Muscle } from '../lib/types';

const VIEWS: View[] = ['quarter', 'front', 'side', 'back', 'top'];
const SPEEDS = [0.5, 1, 1.5];

/** WebGL2 가 없는 환경(아주 오래된 기기·테스트)에서는 3D를 시도하지 않는다 */
const canWebGL = () => typeof WebGL2RenderingContext !== 'undefined';

const darkQuery = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null);

function Tier({ label, cls, subs, picked, onPick }: { label: string; cls: string; subs: Sub[]; picked: Sub | null; onPick: (s: Sub | null) => void }) {
  if (subs.length === 0) return null;
  return (
    <div className="b3d-tier">
      <span className="b3d-tier-name">
        <i className={`b3d-sw ${cls}`} aria-hidden />
        {label}
      </span>
      <span className="b3d-tier-list">
        {subs.map((s) => (
          <button key={s} type="button" className="b3d-muscle" aria-pressed={picked === s} onClick={() => onPick(picked === s ? null : s)}>
            {SUBS[s].label}
          </button>
        ))}
      </span>
    </div>
  );
}

/** id: 종목 시연, muscle: 근육 카테고리의 부위 지도(선 자세에서 세부 근육을 칠해 보여 줌) */
export default function Body3D({ id, muscle, name, fallback }: { id?: string; muscle?: Muscle; name: string; fallback: ReactNode }) {
  const demo = useMemo(() => (muscle ? buildMuscleDemo(muscle) : id ? buildDemo(id) : null), [id, muscle]);
  const map = !!muscle;
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<DemoStage | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>(() => (canWebGL() ? 'loading' : 'failed'));
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState<View>('quarter');
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [picked, setPicked] = useState<Sub | null>(null);
  const [speed, setSpeed] = useState(1);
  const [auto, setAuto] = useState(true);
  // 모델(약 2MB)은 처음 열 때 받는다. 그때 오프라인이면 그림으로 대신하고 그 이유를 알린다
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (!demo || !host.current || !canWebGL()) return;
    let alive = true;
    let made: DemoStage | null = null;
    setState('loading');
    setThumbs([]);
    setStep(0);
    setPicked(null);
    setPlaying(false);
    (async () => {
      try {
        const { DemoStage } = await import('../lib/body3d/stage');
        if (!alive || !host.current) return;
        const mq = darkQuery();
        made = new DemoStage(host.current, { dark: !!mq?.matches });
        await made.load();
        if (!alive) return made.dispose();
        stage.current = made;
        made.onStep = (i) => {
          setStep(i);
          setView(made!.view);
        };
        made.onPlay = setPlaying;
        made.setDemo(demo);
        setView(made.view);
        setState('ready');
        const imgs = await made.thumbs();
        if (alive) setThumbs(imgs);
      } catch {
        made?.dispose();
        if (alive) {
          setOffline(typeof navigator !== 'undefined' && navigator.onLine === false);
          setState('failed');
        }
      }
    })();
    const mq = darkQuery();
    const onTheme = () => stage.current?.viewer.setTheme({ dark: !!mq?.matches });
    mq?.addEventListener('change', onTheme);
    return () => {
      alive = false;
      mq?.removeEventListener('change', onTheme);
      stage.current?.dispose();
      stage.current = null;
    };
  }, [demo]);

  if (!demo || state === 'failed')
    return (
      <>
        {offline && <p className="tiny muted" role="status">인터넷에 연결되지 않아 3D 모델을 받지 못했습니다. 그림으로 보여 드리고, 연결되면 다음에 열 때 3D가 나옵니다(한 번 받은 모델은 오프라인에서도 열림).</p>}
        {fallback}
      </>
    );
  const st = demo.steps[step]!;
  const n = demo.steps.length;
  const go = (i: number) => {
    stage.current?.pause();
    stage.current?.go(i);
  };
  const pick = (s: Sub | null) => {
    setPicked(s);
    stage.current?.setFocus(s ? [s] : []);
  };
  const look = (v: View) => {
    setView(v);
    stage.current?.setView(v);
  };

  return (
    <section className="b3d" aria-label={map ? `${name} 근육 지도` : `${name} 3D 시연`}>
      <div
        className="b3d-stage"
        tabIndex={0}
        role="group"
        aria-label={`${name} 3D 모델. ${step + 1}/${n}단계 ${st.title}. 끌어서 돌리고, 좌우 화살표로 단계를 넘깁니다.`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(step + 1);
          else if (e.key === 'ArrowLeft') go(step - 1);
          else if (e.key === ' ') {
            e.preventDefault();
            if (playing) stage.current?.pause();
            else stage.current?.play();
          }
        }}
      >
        <div className="b3d-canvas" ref={host} />
        {state === 'loading' && (
          <div className="b3d-loading" role="status">
            3D 모델을 불러오는 중…
          </div>
        )}
        <div className="b3d-badge" aria-hidden>
          <b>
            {step + 1}/{n}
          </b>
          <span>{st.title}</span>
        </div>
        <div className="b3d-views" role="group" aria-label="시점">
          {VIEWS.map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => look(v)}>
              {VIEW_LABEL[v]}
            </button>
          ))}
        </div>
        <div className="b3d-bar">
          <button type="button" className="b3d-ic" aria-label="이전 단계" onClick={() => go(step - 1)}>
            ‹
          </button>
          <button type="button" className="b3d-play" aria-pressed={playing} onClick={() => (playing ? stage.current?.pause() : stage.current?.play())}>
            {playing ? '❚❚ 멈춤' : map ? '▶ 돌려 보기' : '▶ 시연 재생'}
          </button>
          <button type="button" className="b3d-ic" aria-label="다음 단계" onClick={() => go(step + 1)}>
            ›
          </button>
          <button
            type="button"
            className="b3d-opt"
            aria-label={`재생 속도 ${speed}배`}
            onClick={() => {
              const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!;
              setSpeed(next);
              if (stage.current) stage.current.speed = next;
            }}
          >
            {speed}×
          </button>
          <button
            type="button"
            className="b3d-opt"
            aria-pressed={auto}
            title="단계마다 보기 좋은 각도로 카메라를 옮깁니다"
            onClick={() => {
              setAuto(!auto);
              if (stage.current) stage.current.autoView = !auto;
            }}
          >
            자동 시점
          </button>
        </div>
      </div>
      <p className="b3d-hint tiny muted">끌어서 회전 · 휠/두 손가락으로 확대 · 아래 컷을 눌러 단계 이동</p>

      <ol className="b3d-film" aria-label="동작 단계">
        {demo.steps.map((s, i) => (
          <li key={i}>
            <button type="button" className="b3d-cut" aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
              <span className="b3d-cut-img">{thumbs[i] ? <img src={thumbs[i]} alt="" /> : <span className="b3d-cut-ph" />}</span>
              <span className="b3d-cut-cap">
                <b>{i + 1}</b> {s.title}
              </span>
            </button>
          </li>
        ))}
      </ol>

      {!map && <div className="b3d-step" aria-live="polite">
        <div className="b3d-step-head">
          <span className="chip solid">{st.kind === 'setup' ? '준비' : '동작'}</span>
          <b>
            {step + 1}. {st.title}
          </b>
        </div>
        <p>{st.text}</p>
        {st.check && (
          <p className="b3d-check small">
            <b>확인</b> {st.check}
          </p>
        )}
        {st.focus.length > 0 && (
          <p className="small dim">
            <i className="b3d-sw is-focus" aria-hidden /> 지금 힘이 들어가는 곳: {st.focus.map((f) => SUBS[f].label).join(' · ')}
          </p>
        )}
      </div>}

      <div className="b3d-legend" aria-label="타겟 부위">
        <Tier label={map ? '세부 근육' : '주동근'} cls="is-1" subs={demo.targets.primary} picked={picked} onPick={pick} />
        <Tier label="협응근" cls="is-2" subs={demo.targets.synergists} picked={picked} onPick={pick} />
        <Tier label="안정근" cls="is-3" subs={demo.targets.stabilizers} picked={picked} onPick={pick} />
        <p className="tiny muted">근육 이름을 누르면 모델에서 그 근육이 빛납니다. 속근육은 덮고 있는 근육을 걷어 내고 보여 줍니다.</p>
      </div>

      {demo.checks.length > 0 && (
        <div className="b3d-checks">
          {demo.checks.map((c) => (
            <div key={c.title} className="b3d-checkcard">
              <button type="button" className="btn sm" onClick={() => look(c.view)}>
                {VIEW_LABEL[c.view]}에서 보기
              </button>
              <b>{c.title}</b>
              <ul className="bullets small">
                {c.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
