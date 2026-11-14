// 운동 백과(#/wiki). 주소 뒤 조건으로 화면을 고른다:
//   #/wiki            근육별 목록·검색
//   #/wiki?m=chest    근육 개요 + 종목 목록
//   #/wiki?ex=bench   종목 상세
//   #/wiki?view=programs, #/wiki?p=full3   루틴 목록·상세
import { Suspense, lazy, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FigureLegend, PoseStrip } from '../components/Figure';
import { Card, Empty } from '../components/ui';
import { MUSCLE_INFO } from '../data/wiki/muscles';
import { cutsOf } from '../lib/body3d/cuts';
import { useDerived } from '../lib/derived';
import { goBack, isRestoring } from '../lib/router';
import { exerciseById, exerciseName, prescription } from '../lib/exercises';
import { LEVEL_LABEL, MUSCLES, MUSCLE_LABEL } from '../lib/format';
import { alternativesFor } from '../lib/guides';
import { ALL_PROGRAMS, programById, type Program } from '../lib/programs';
import { sourceById, type SourceId } from '../lib/sources';
import type { Level, Muscle } from '../lib/types';
import {
  DIFFICULTY_LABEL,
  METS,
  WIKI_ITEMS,
  calories,
  entryOf,
  itemsOf,
  olderReps,
  prescriptionFor,
  programsWith,
  searchWiki,
  stepsOf,
  volumeRole,
  weeklySets,
  type WikiItem,
} from '../lib/wiki';

const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];

// 3D 시연(three.js·모델)은 종목 상세를 열 때만 받는다
const Body3D = lazy(() => import('../components/Body3D'));

function useHashQuery(): URLSearchParams {
  const hash = useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb);
      return () => window.removeEventListener('hashchange', cb);
    },
    () => location.hash,
  );
  return new URLSearchParams(hash.split('?')[1] ?? '');
}

const href = (q: string) => `#/wiki${q ? `?${q}` : ''}`;
const exHref = (id: string) => href(`ex=${id}`);
const isMuscle = (m: string | null): m is Muscle => !!m && (MUSCLES as string[]).includes(m);

function Meter({ value, max = 10, label }: { value: number; max?: number; label: string }) {
  return (
    <span className="meter" role="img" aria-label={`${label} ${value}/${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={i < value ? 'on' : undefined} />
      ))}
    </span>
  );
}

function Refs({ ids, title = '근거' }: { ids: SourceId[]; title?: string }) {
  const uniq = [...new Set(ids)];
  return (
    <Card title={title} sub="자세 문장은 앱이 직접 썼고, 아래 문헌의 결론만 짧게 옮겼습니다.">
      <ul className="list">
        {uniq.map((id) => {
          const s = sourceById(id);
          return (
            <li key={id}>
              <a className="small" href={s.url} target="_blank" rel="noreferrer">
                {s.label}
              </a>
              <div className="tiny dim">{s.usedFor}</div>
              <div className="tiny muted">{s.citation}</div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * 3D 모델과 그 모델로 그린 목록 그림의 저작자 표시(CC BY-SA 4.0 조건). 원문과 변경 내용은 models/LICENSE.txt.
 * BodyParts3D 표기는 배포처가 정한 문구를 그대로 쓴다(dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html, 2025-02-27).
 */
function ModelCredit({ what = '3D 모델' }: { what?: string }) {
  return (
    <p className="tiny muted" style={{ marginTop: 8 }}>
      {what}: Z-Anatomy(CC BY-SA 4.0) · BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International — 앱에 맞게 가공해{' '}
      <a href={`${import.meta.env.BASE_URL}models/LICENSE.txt`} target="_blank" rel="noreferrer">
        CC BY-SA 4.0
      </a>
      으로 배포
    </p>
  );
}

function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="wiki-crumbs" aria-label="위치">
      <button type="button" className="back-btn" onClick={() => goBack(items.find((x) => x.to)?.to?.slice(1) ?? '/wiki')}>
        <span aria-hidden>‹</span> 뒤로
      </button>
      <a href={href('')}>운동 백과</a>
      {items.map((x) => (
        <span key={x.label}>
          {' › '}
          {x.to ? <a href={x.to}>{x.label}</a> : <span aria-current="page">{x.label}</span>}
        </span>
      ))}
    </nav>
  );
}

/** 목록의 작은 그림: 3D 모델로 미리 그려 둔 그림(public/thumbs). 없거나 못 받으면 기존 SVG 그림 */
function Thumb({ file, fallback }: { file: string; fallback: React.ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    <span className="wiki-thumb">
      <img src={`${import.meta.env.BASE_URL}thumbs/${file}.webp`} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    </span>
  );
}

function Tile({ item }: { item: WikiItem }) {
  const { ex, entry } = item;
  return (
    <a className="wiki-tile" href={exHref(ex.id)}>
      <Thumb file={ex.id} fallback={<PoseStrip poses={entry.poses} primary={ex.primary} secondary={ex.secondary} name={ex.name} compact />} />
      <b>{ex.name}</b>
      <span className="wiki-meta">
        <span className="chip">{DIFFICULTY_LABEL[entry.difficulty]}</span>
        <span className="chip">강도 {entry.intensity}</span>
        {ex.home && <span className="chip">홈트</span>}
      </span>
    </a>
  );
}

function SearchBox({ q, setQ }: { q: string; setQ: (s: string) => void }) {
  return (
    <div>
      <label className="tiny muted" htmlFor="wiki-q">
        종목·근육 찾기
      </label>
      <input id="wiki-q" className="input" type="search" placeholder="예: 스쿼트, 광배근, 덤벨" value={q} onChange={(e) => setQ(e.target.value)} />
    </div>
  );
}

// ───────── 첫 화면 ─────────

function Index() {
  const [q, setQ] = useState('');
  const found = searchWiki(q);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>운동 백과</h1>
          <p>
            {WIKI_ITEMS.length}개 종목 · 근육별 자세·자극 지점·처방·예상 칼로리
          </p>
        </div>
      </div>
      <Card>
        <SearchBox q={q} setQ={setQ} />
        {q.trim() && (
          <div style={{ marginTop: 12 }}>
            <p className="tiny muted" role="status">
              {found.length ? `${found.length}개 찾음` : '찾는 종목이 없습니다'}
            </p>
            <div className="wiki-grid" style={{ marginTop: 8 }}>
              {found.map((x) => (
                <Tile key={x.ex.id} item={x} />
              ))}
            </div>
          </div>
        )}
      </Card>
      <Card title="근육별" sub="부위를 고르면 해부·기능 요약, 주간 볼륨, 종목 목록이 나옵니다.">
        <div className="wiki-grid">
          {MUSCLES.map((m) => {
            const items = itemsOf(m);
            const first = items[0];
            return (
              <a key={m} className="wiki-tile" href={href(`m=${m}`)}>
                <Thumb file={`m-${m}`} fallback={first ? <PoseStrip poses={first.entry.poses} primary={m} secondary={[]} name={MUSCLE_LABEL[m]} compact /> : null} />
                <b>{MUSCLE_LABEL[m]}</b>
                <span className="tiny dim">{items.length}개 종목</span>
              </a>
            );
          })}
        </div>
        <ModelCredit what="그림" />
      </Card>
      <Card title="루틴 찾아보기" sub={`${ALL_PROGRAMS.length}개 프로그램의 요일별 종목·세트·횟수`}>
        <a className="btn block" href={href('view=programs')}>
          루틴 목록 보기
        </a>
      </Card>
      <Card title="이 백과를 읽는 법">
        <ul className="bullets small">
          <li>종목을 열면 3D 근육 모델이 동작을 단계별로 보여 줍니다. 빨간색이 주로 쓰는 근육(주동근), 옅은 빨강이 함께 쓰는 근육(협응근)이고, 끌어서 모든 각도로 돌려 볼 수 있습니다.</li>
          <li>횟수·휴식·강도는 루틴·기록 화면과 같은 앱 규칙에서 계산합니다. 목적(근력·근비대·감량·건강)별로 다릅니다.</li>
          <li>운동 강도(1–10)는 한 세트가 몸 전체에 주는 부담을 앱이 매긴 상대 점수이고, 난이도는 자세를 익히기 어려운 정도입니다.</li>
          <li>예상 소모 칼로리는 신체활동 에너지 소비표(2024)의 MET 값으로 계산한 근사치입니다. 실제 값은 무게·속도·체성분에 따라 크게 다릅니다.</li>
          <li>통증이 있으면 멈추고 전문가에게 확인하세요. 상급 종목은 처음에 지도를 받는 것을 권합니다.</li>
        </ul>
      </Card>
    </>
  );
}

// ───────── 근육 카테고리 ─────────

function MusclePage({ m }: { m: Muscle }) {
  const info = MUSCLE_INFO[m];
  const items = itemsOf(m);
  const table = weeklySets(m);
  return (
    <>
      <Crumbs items={[{ label: MUSCLE_LABEL[m] }]} />
      <div className="page-head">
        <div>
          <h1>{MUSCLE_LABEL[m]}</h1>
          <p>{items.length}개 종목</p>
        </div>
      </div>
      <Card title="근육 지도" sub="이 부위를 이루는 세부 근육을 3D 모델에서 빨갛게 표시합니다. 끌어서 돌려 볼 수 있습니다.">
        <Suspense fallback={null}>
          <Body3D muscle={m} name={MUSCLE_LABEL[m]} fallback={null} />
        </Suspense>
        <ModelCredit />
      </Card>
      <div className="cols">
        <Card title="해부">
          <ul className="bullets small">
            {info.anatomy.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Card>
        <Card title="기능">
          <ul className="bullets small">
            {info.functions.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="주간 볼륨" sub="부위당 주간 세트(주동근 1세트, 협응근 0.5세트로 셈). 주 2회 이상으로 나눕니다.">
        <table className="wiki-table">
          <thead>
            <tr>
              <th scope="col">목적</th>
              {LEVELS.map((l) => (
                <th key={l} scope="col">
                  {LEVEL_LABEL[l].split(' ')[0]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((r) => (
              <tr key={r.purpose}>
                <th scope="row">{r.label}</th>
                {LEVELS.map((l) => (
                  <td key={l}>{r.byLevel[l]}세트</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="tiny muted" style={{ marginTop: 8 }}>
          50대 이상은 상한을 2세트, 65세 이상은 4세트 낮춥니다. 내 기준은 루틴 화면의 "부위별 주간 세트"에서 인바디·나이를 반영해 볼 수 있습니다.
        </p>
      </Card>
      <Card title="종목 고르기·빈도 팁">
        <ul className="bullets small">
          {info.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Card>
      <Card title="종목">
        <div className="wiki-grid">
          {items.map((x) => (
            <Tile key={x.ex.id} item={x} />
          ))}
        </div>
        <ModelCredit what="그림" />
      </Card>
      <Refs ids={[...info.refs, 'volume2017', 'freq2016']} />
    </>
  );
}

// ───────── 종목 상세 ─────────

function ExercisePage({ id }: { id: string }) {
  const ex = exerciseById(id);
  const entry = entryOf(id);
  const { latest } = useDerived();
  if (!ex || !entry) return <Empty title="없는 종목입니다" action={<a className="btn" href={href('')}>백과 처음으로</a>} />;
  const steps = stepsOf(id);
  // 손수 짠 3D 컷이 있으면 운동법도 그 순서(더 잘게 나눈 절차)로 보여 준다
  // (글만 구하는 cuts.ts 를 써서 three.js 는 3D 카드가 열릴 때만 받는다)
  const cuts = cutsOf(id);
  const rows = prescriptionFor(id);
  const older = olderReps(id);
  const weight = latest?.weight ?? 70;
  const cal = calories(id, weight);
  const met = METS[entry.met];
  const programs = programsWith(id);
  const alts = alternativesFor(id, false, 4).filter((a) => !entry.variations.some((v) => v.id === a.id));
  return (
    <>
      <Crumbs items={[{ label: MUSCLE_LABEL[ex.primary], to: href(`m=${ex.primary}`) }, { label: ex.name }]} />
      <div className="page-head">
        <div>
          <h1>{ex.name}</h1>
          <p>{entry.summary}</p>
        </div>
      </div>
      <div className="wiki-meta">
        <span className="chip solid">{MUSCLE_LABEL[ex.primary]}</span>
        {ex.secondary.map((m) => (
          <span key={m} className="chip">
            {MUSCLE_LABEL[m]}
          </span>
        ))}
        <span className="chip">난이도 {DIFFICULTY_LABEL[entry.difficulty]}</span>
        <span className="chip">{ex.home ? '집에서 가능' : '체육관'}</span>
        {ex.bodyweight && <span className="chip">맨몸</span>}
      </div>

      <Card title="3D 시연" sub="근육 모델로 보는 동작 순서. 빨간색이 타겟 근육이고, 끌어서 모든 각도로 돌려 볼 수 있습니다.">
        <Suspense fallback={<PoseStrip poses={entry.poses} primary={ex.primary} secondary={ex.secondary} name={ex.name} />}>
          <Body3D
            id={id}
            name={ex.name}
            fallback={
              <>
                <PoseStrip poses={entry.poses} primary={ex.primary} secondary={ex.secondary} name={ex.name} />
                <FigureLegend />
              </>
            }
          />
        </Suspense>
        <ModelCredit />
      </Card>

      <div className="cols">
        <Card title="운동법" sub={cuts ? `${cuts.length}단계 · 위 3D 시연의 컷과 같은 순서` : undefined}>
          {cuts ? (
            <ol className="wiki-steps small">
              {cuts.map((c, i) => (
                <li key={i}>
                  <b>{c.title}</b> — {c.text}
                  {c.check && <div className="tiny dim">확인: {c.check}</div>}
                </li>
              ))}
            </ol>
          ) : (
            <>
              <div className="tiny muted">준비 자세</div>
              <ol className="wiki-steps small">
                {steps.setup.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <div className="tiny muted" style={{ marginTop: 8 }}>
                동작
              </div>
              <ol className="wiki-steps small" start={steps.setup.length + 1}>
                {steps.moves.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </>
          )}
          <p className="small" style={{ marginTop: 8 }}>
            <b>호흡</b> {entry.breathing}
          </p>
        </Card>
        <Card title="자극 지점">
          <dl className="small stack" style={{ gap: 6, margin: 0 }}>
            <div>
              <dt className="tiny muted">주동근</dt>
              <dd style={{ margin: 0 }}>{entry.muscles.primary.join(', ')}</dd>
            </div>
            <div>
              <dt className="tiny muted">협응근</dt>
              <dd style={{ margin: 0 }}>{entry.muscles.synergists.join(', ') || '—'}</dd>
            </div>
            <div>
              <dt className="tiny muted">안정근</dt>
              <dd style={{ margin: 0 }}>{entry.muscles.stabilizers.join(', ') || '—'}</dd>
            </div>
          </dl>
          <p className="small dim" style={{ marginTop: 8 }}>
            {entry.feel}
          </p>
        </Card>
      </div>

      <Card title="횟수·세트·휴식" sub="루틴·기록 화면과 같은 앱 규칙(목적별 반복 범위, 종목 종류별 휴식·강도)">
        <table className="wiki-table">
          <thead>
            <tr>
              <th scope="col">목적</th>
              <th scope="col">{ex.timed ? '시간' : '반복'}</th>
              <th scope="col">휴식</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.purpose}>
                <th scope="row">{r.label}</th>
                <td>{r.reps}</td>
                <td>{r.rest}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="bullets small" style={{ marginTop: 10 }}>
          <li>세트 강도: {rows[0]!.effort}. 디로드 주에는 3–4회 여유를 두고 세트를 절반으로 줄입니다.</li>
          <li>한 세션에 2–4세트, 같은 부위 종목과 합쳐 주간 세트 범위 안에 맞춥니다.</li>
          <li>{volumeRole(ex)}</li>
          {older && <li>65세 이상은 {older}로 합니다.</li>}
          <li>목표 반복 상한을 두 번 연속 채우면 무게를 약 5%(최소 원판 단위) 올립니다.</li>
        </ul>
      </Card>

      <Card title="세션 배치·볼륨 팁">
        <ul className="bullets small">
          {entry.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <a className="small" href={href(`m=${ex.primary}`)} style={{ display: 'inline-block', marginTop: 8 }}>
          {MUSCLE_LABEL[ex.primary]} 주간 볼륨 기준 보기
        </a>
      </Card>

      <Card title="운동 강도·예상 소모 칼로리">
        <div className="stack small" style={{ gap: 8 }}>
          <div className="row between">
            <span>운동 강도</span>
            <span className="row" style={{ gap: 8 }}>
              <Meter value={entry.intensity} label="운동 강도" />
              <b>{entry.intensity}/10</b>
            </span>
          </div>
          <div className="row between">
            <span>난이도</span>
            <span className="row" style={{ gap: 8 }}>
              <Meter value={entry.difficulty} max={3} label="난이도" />
              <b>{DIFFICULTY_LABEL[entry.difficulty]}</b>
            </span>
          </div>
          <div className="row between">
            <span>예상 소모 칼로리</span>
            <b>
              3세트(약 {cal.minutes}분) 약 {cal.kcal}kcal
            </b>
          </div>
          <div className="row between">
            <span>10분당</span>
            <b>약 {cal.per10min}kcal</b>
          </div>
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>
          체중 {weight}kg{latest ? '(최근 인바디)' : '(인바디 기록이 없어 70kg으로 계산)'} · {met.label} MET {met.met}(코드 {met.code}) · 세트당 동작 {ex.timed ? '권장 시간 상한' : '약 40초'} + 휴식 {rows[0]!.rest}. 칼로리는 MET × 3.5 × 체중 ÷ 200(분당)으로 계산한 근사치이고 개인차가 큽니다. 강도는 앱이 매긴 상대 점수입니다(1–3 가벼운 고립·재활, 4–6 보조 다관절·머신, 7–8 무거운 다관절, 9–10 전신 고중량).
        </p>
      </Card>

      <Card title="흔한 실수">
        <ul className="bullets small">
          {steps.mistakes.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </Card>

      <Card title="변형·대체 종목">
        <ul className="list small">
          {entry.variations.map((v) => (
            <li key={v.name}>
              {v.id && exerciseById(v.id) ? <a href={exHref(v.id)}>{v.name}</a> : <span>{v.name}</span>}
              {v.note && <div className="tiny dim">{v.note}</div>}
            </li>
          ))}
          {alts.map((a) => (
            <li key={a.id}>
              <a href={exHref(a.id)}>{a.name}</a>
              <div className="tiny dim">같은 주동근({MUSCLE_LABEL[a.primary]})</div>
            </li>
          ))}
        </ul>
      </Card>

      {programs.length > 0 && (
        <Card title="이 종목이 들어간 루틴" sub={`${programs.length}개 프로그램`}>
          <ul className="list small">
            {programs.map((p) => (
              <li key={p.id}>
                <a href={href(`p=${p.id}`)}>{p.name}</a>
                <div className="tiny dim">
                  {p.days
                    .flatMap((d) => d.rows.filter((r) => r[0] === id).map((r) => `${d.name} ${prescription(id, r[1], [r[2], r[3]])}`))
                    .join(' · ')}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Refs ids={[...entry.refs, 'compendium2024']} />
    </>
  );
}

// ───────── 루틴 ─────────

function ProgramRow({ p }: { p: Program }) {
  return (
    <li>
      <a href={href(`p=${p.id}`)}>{p.name}</a>
      <div className="tiny dim">
        주 {p.daysPerWeek}회 · {p.equipment === 'home' ? '홈트' : '체육관'} · {p.levels.map((l) => LEVEL_LABEL[l].split(' ')[0]).join('·')}
      </div>
    </li>
  );
}

function ProgramList() {
  const app = ALL_PROGRAMS.filter((p) => p.source !== 'archive');
  const archive = ALL_PROGRAMS.filter((p) => p.source === 'archive');
  return (
    <>
      <Crumbs items={[{ label: '루틴' }]} />
      <div className="page-head">
        <div>
          <h1>루틴 찾아보기</h1>
          <p>{ALL_PROGRAMS.length}개 프로그램</p>
        </div>
      </div>
      <Card title="앱 기본 프로그램" sub="지침·메타분석 기준(부위당 주 2회, 주간 세트)에 맞춰 앱이 구성">
        <ul className="list small">
          {app.map((p) => (
            <ProgramRow key={p.id} p={p} />
          ))}
        </ul>
      </Card>
      <Card title="해외 유명 루틴" sub="공개 프로그램의 구조만 요약">
        <ul className="list small">
          {archive.map((p) => (
            <ProgramRow key={p.id} p={p} />
          ))}
        </ul>
      </Card>
      <p className="tiny muted">루틴을 내 것으로 시작하려면 루틴 화면의 "프로그램 변경"을 누르세요.</p>
    </>
  );
}

function ProgramPage({ id }: { id: string }) {
  const p = programById(id);
  if (!p) return <Empty title="없는 루틴입니다" action={<a className="btn" href={href('view=programs')}>루틴 목록</a>} />;
  return (
    <>
      <Crumbs items={[{ label: '루틴', to: href('view=programs') }, { label: p.name }]} />
      <div className="page-head">
        <div>
          <h1>{p.name}</h1>
          <p>{p.summary}</p>
        </div>
      </div>
      <Card title="구성 기준">
        <p className="small">{p.basis}</p>
        {p.notes && <p className="small dim" style={{ marginTop: 6 }}>{p.notes}</p>}
        {p.sourceUrl && (
          <a className="small" href={p.sourceUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: 6 }}>
            원 프로그램{p.author ? ` (${p.author})` : ''}
          </a>
        )}
        <p className="tiny muted" style={{ marginTop: 6 }}>
          주 {p.daysPerWeek}회 · {p.equipment === 'home' ? '홈트' : '체육관'} · {p.levels.map((l) => LEVEL_LABEL[l]).join(', ')}
        </p>
      </Card>
      <div className="cols">
        {p.days.map((d) => (
          <Card key={d.name} title={d.name}>
            <ul className="list small">
              {d.rows.map(([eid, sets, lo, hi]) => (
                <li key={eid} className="row between" style={{ gap: 8 }}>
                  {entryOf(eid) ? <a href={exHref(eid)}>{exerciseName(eid)}</a> : <span>{exerciseName(eid)}</span>}
                  <span className="tiny muted">{prescription(eid, sets, [lo, hi])}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      {p.refs.length > 0 && <Refs ids={p.refs} />}
    </>
  );
}

export default function Wiki() {
  const q = useHashQuery();
  const ex = q.get('ex');
  const m = q.get('m');
  const p = q.get('p');
  const view = q.get('view');
  const key = `${ex}|${m}|${p}|${view}`;
  // 백과 안에서 다른 항목으로 가면 맨 위로, 제목에 초점(화면 낭독기)
  const prev = useRef(key);
  useEffect(() => {
    if (prev.current === key) return;
    prev.current = key;
    // 뒤로 돌아온 경우에는 보던 자리를 지킨다(router 가 되돌린다)
    if (!isRestoring()) window.scrollTo(0, 0);
    const h1 = document.querySelector<HTMLElement>('main h1');
    h1?.setAttribute('tabindex', '-1');
    h1?.focus({ preventScroll: true });
  }, [key]);
  if (ex) return <ExercisePage id={ex} />;
  if (isMuscle(m)) return <MusclePage m={m} />;
  if (p) return <ProgramPage id={p} />;
  if (view === 'programs') return <ProgramList />;
  return <Index />;
}
