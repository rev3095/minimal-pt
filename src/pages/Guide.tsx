import { ask } from '../components/Dialog';
import { lazy, Suspense, useState } from 'react';
import { HowTo } from '../components/HowTo';
import { Card, Empty, Segmented, Stat } from '../components/ui';
import { useDerived } from '../lib/derived';
import { dayTotals, effectiveTargets, itemCount, mealsFromPlan, newDay, sameTargets, recommendedTargets } from '../lib/diet';
import { EXERCISES } from '../lib/exercises';
import { GOAL_LABEL, MUSCLES, MUSCLE_LABEL, isoDate } from '../lib/format';
import { go } from '../lib/router';
import { actions } from '../lib/store';
import { DIET_TIPS, LIFESTYLE_TIPS, YOUTH_DIET_NOTE, PLAN_COUNT, dayPlan, macroSplit, paceCheck, portionText, proteinPerMeal, supplements, weightPace } from '../lib/nutrition';
import { PRINCIPLES } from '../lib/principles';
import { sourceById, sourcesIn, type SourceArea, type SourceId } from '../lib/sources';
import type { Muscle } from '../lib/types';

const Cardio = lazy(() => import('./GuideCardio'));

type Tab = 'diet' | 'principles' | 'cardio' | 'exercise';

const TABS: Tab[] = ['diet', 'principles', 'cardio', 'exercise'];
const readTab = (): Tab => TABS.find((t) => location.hash.includes(`tab=${t}`)) ?? 'diet';

/** 짧은 출처 표기: "근거: A, B" */
const Refs = ({ ids }: { ids: SourceId[] }) => (
  <p className="tiny muted" style={{ marginTop: 6 }}>
    근거: {ids.map((id) => sourceById(id).label).join(', ')}
  </p>
);

function Sources({ area, note, extra = [] }: { area: SourceArea; note: string; extra?: SourceId[] }) {
  const list = [...sourcesIn(area), ...extra.map(sourceById)];
  return (
    <Card title="근거" sub={note}>
      <div className="stack" style={{ gap: 10 }}>
        {list.map((s) => (
          <div key={s.id}>
            <a className="small" href={s.url} target="_blank" rel="noreferrer">
              {s.label}
            </a>
            <div className="tiny dim">{s.usedFor}</div>
            <div className="tiny muted">{s.citation}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Diet() {
  const { data, latest, analysis, goal } = useDerived();
  const [variant, setVariant] = useState(0);
  if (!latest || !analysis) {
    return (
      <Empty
        title="인바디 입력이 먼저입니다"
        desc="체중과 제지방량을 알아야 열량과 단백질을 계산할 수 있습니다."
        action={
          <a className="btn primary" href="#/inbody">
            인바디 입력하기
          </a>
        }
      />
    );
  }
  const macro = macroSplit(analysis.targetKcal, analysis.proteinG);
  const [pLo, pHi] = proteinPerMeal(latest.weight);
  const targets = effectiveTargets(data.dietTargets, analysis)!;
  const custom = !!data.dietTargets && !sameTargets(targets, recommendedTargets(analysis));
  const plan = dayPlan(targets.kcal, targets.proteinG, variant);
  const today = isoDate();
  const todayDiet = (data.diet ?? []).find((d) => d.date === today);
  const eaten = dayTotals(todayDiet);
  const recordPlan = async () => {
    const n = itemCount(todayDiet);
    if (n > 0 && !(await ask(`오늘 적은 음식 ${n}개를 이 식단 예시로 바꿀까요?`, { confirm: '바꾸기' }))) return;
    actions.saveDietDay({ ...(todayDiet ?? newDay(today)), meals: mealsFromPlan(plan) });
    go('diet');
  };
  const pace = paceCheck(goal, latest.weight, analysis.targetKcal, analysis.tdee);

  return (
    <>
      <div className="cols">
        <div className="stack">
          <Card
            title="식단 기록"
            sub={itemCount(todayDiet) ? `오늘 ${Math.round(eaten.kcal).toLocaleString('ko-KR')} / ${targets.kcal.toLocaleString('ko-KR')}kcal · 단백질 ${Math.round(eaten.protein)} / ${targets.proteinG}g` : '먹은 음식을 끼니별로 적고, 목표 열량·탄단지를 직접 정합니다'}
          >
            <a className="btn primary block" href="#/diet">
              식단 입력
            </a>
            {custom && (
              <p className="tiny muted" style={{ marginTop: 8 }}>
                직접 정한 목표 사용 중: {targets.kcal.toLocaleString('ko-KR')}kcal · 탄 {targets.carbG}g · 단 {targets.proteinG}g · 지 {targets.fatG}g. 아래 하루 목표는 인바디 추천값이고, 식단 예시는 직접 정한 목표로 만듭니다.
              </p>
            )}
          </Card>
          <Card title="하루 목표" sub={`인바디 추천 · 목표 ${GOAL_LABEL[goal]} · 체중 ${latest.weight}kg`}>
            <div className="stats four">
              <Stat label="열량" value={analysis.targetKcal.toLocaleString('ko-KR')} unit="kcal" />
              <Stat label="단백질" value={macro.proteinG} unit="g" />
              <Stat label="지방" value={macro.fatG} unit="g" />
              <Stat label="탄수화물" value={macro.carbG} unit="g" />
            </div>
            <ul className="bullets" style={{ marginTop: 12 }}>
              <li>
                단백질은 체중 1kg당 {Math.round((analysis.proteinG / latest.weight) * 10) / 10}g입니다. 끼니마다 {pLo}–{pHi}g씩 3–4번에 나눠 드세요.
              </li>
              <li>지방은 열량의 25%(권장 15–30%), 나머지는 탄수화물로 채웁니다.</li>
              {!analysis.youth && <li>{weightPace(goal, latest.weight)}</li>}
            </ul>
            {analysis.youth ? (
              <div className="notice" style={{ marginTop: 10 }}>
                {YOUTH_DIET_NOTE}
              </div>
            ) : (
              <div className="verdict small" style={{ marginTop: 10 }}>
                <span className={`dot ${pace.verdict === 'ok' ? 'good' : 'warn'}`} aria-hidden />
                <span>{pace.message}</span>
              </div>
            )}
          </Card>
          <Card title="식단 원칙">
            <ul className="list">
              {DIET_TIPS.map((t) => (
                <li key={t.title}>
                  <div style={{ fontWeight: 550 }}>{t.title}</div>
                  <p className="small dim" style={{ marginTop: 2 }}>
                    {t.body}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card
          title="하루 식단 예시"
          sub={`약 ${Math.round(plan.kcal).toLocaleString('ko-KR')}kcal · 단백질 ${Math.round(plan.protein)}g · 지방 ${Math.round(plan.fatPct)}%`}
          action={
            <button className="btn sm" onClick={() => setVariant((variant + 1) % PLAN_COUNT)}>
              다른 예시 ({variant + 1}/{PLAN_COUNT})
            </button>
          }
        >
          <ul className="list">
            {plan.meals.map((m) => (
              <li key={m.name}>
                <div className="row between">
                  <b>{m.name}</b>
                  <span className="tiny muted">
                    {Math.round(m.kcal)}kcal · 단백질 {Math.round(m.protein)}g
                  </span>
                </div>
                <p className="small dim" style={{ marginTop: 2 }}>
                  {m.items.map(portionText).join(', ')}
                </p>
              </li>
            ))}
          </ul>
          <button className="btn block sm" style={{ marginTop: 12 }} onClick={recordPlan}>
            이 예시로 오늘 식단 기록 시작
          </button>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            양은 익힌 무게 기준 근사치입니다. 같은 종류끼리(닭가슴살↔돼지 안심, 현미밥↔고구마) 바꿔도 됩니다. 질환이 있거나 식이 제한이 있으면 의사·영양사와 상의하세요.
          </p>
        </Card>
      </div>
      <div className="cols">
        <Card title="보충제" sub={analysis.youth ? '성장기에는 끼니가 먼저입니다' : '근거가 충분한 것만 골랐습니다. 먹지 않아도 식단과 운동만으로 충분합니다'}>
          <ul className="list">
            {supplements(latest.weight, analysis.youth).map((x) => (
              <li key={x.name}>
                <div className="row between" style={{ alignItems: 'baseline', gap: 8 }}>
                  <b>{x.name}</b>
                  <span className="tiny muted" style={{ textAlign: 'right' }}>{x.dose}</span>
                </div>
                <p className="small dim" style={{ marginTop: 2 }}>{x.note}</p>
              </li>
            ))}
          </ul>
          <Refs ids={analysis.youth ? ['aap2016', 'mfds_caffeine2015'] : ['issn_creatine', 'issn_caffeine', 'issn2017']} />
        </Card>
        <Card title="생활 습관" sub="회복과 체중 관리의 기본">
          <ul className="list">
            {LIFESTYLE_TIPS.map((t) => (
              <li key={t.title}>
                <div style={{ fontWeight: 550 }}>{t.title}</div>
                <p className="small dim" style={{ marginTop: 2 }}>{t.body}</p>
              </li>
            ))}
          </ul>
          <Refs ids={['aasm2015', 'kdg2021']} />
        </Card>
      </div>
      <Sources area="nutrition" note="열량·단백질·속도·보충제·생활 습관 안내에 쓴 기준입니다." />
    </>
  );
}

function Principles() {
  return (
    <>
      <div className="cols">
        {PRINCIPLES.map((p) => (
          <Card key={p.title} title={p.title}>
            <ul className="bullets">
              {p.points.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <Refs ids={p.refs} />
          </Card>
        ))}
      </div>
      <Sources area="training" note="루틴 구성과 운동 중 안내(강도·휴식·증량·디로드)에 쓴 기준입니다." />
    </>
  );
}

function Exercises() {
  const { profile } = useDerived();
  const homeOnly = profile?.equipment === 'home';
  const [muscle, setMuscle] = useState<Muscle>('chest');
  const list = EXERCISES.filter((x) => x.primary === muscle && (!homeOnly || x.home));
  return (
    <>
      <Card title="운동 백과" sub="근육별로 모든 종목의 자세 그림·자극 지점·횟수와 볼륨·예상 칼로리·강도·난이도를 찾아봅니다.">
        <a className="btn block" href="#/wiki">
          운동 백과 열기
        </a>
      </Card>
      <Card title="부위 선택" sub={homeOnly ? '집에서 할 수 있는 종목만 보여 줍니다' : `${EXERCISES.length}개 종목`}>
        <div className="row wrap" style={{ gap: 6 }}>
          {MUSCLES.map((m) => (
            <button key={m} className={`chip ${m === muscle ? 'solid' : ''}`} style={{ cursor: 'pointer' }} onClick={() => setMuscle(m)} aria-pressed={m === muscle}>
              {MUSCLE_LABEL[m]}
            </button>
          ))}
        </div>
      </Card>
      <div className="cols">
        {list.map((x) => (
          <Card key={x.id} title={x.name} sub={[MUSCLE_LABEL[x.primary], ...x.secondary.map((s) => MUSCLE_LABEL[s])].join(' · ')}>
            <HowTo exerciseId={x.id} homeOnly={homeOnly} open keyPoint />
          </Card>
        ))}
        {list.length === 0 && <p className="small dim">이 부위는 집에서 할 수 있는 종목이 없습니다.</p>}
      </div>
      <Sources area="technique" note="자세 요령은 아래 교본의 일반 원칙을 바탕으로 앱이 직접 쓴 안내입니다. 통증이 있으면 멈추고 전문가에게 확인하세요." />
    </>
  );
}

export default function Guide() {
  const [tab, setTab] = useState<Tab>(readTab);
  return (
    <>
      <div className="page-head">
        <div>
          <h1>가이드</h1>
          <p>식단 · 운동 원칙 · 유산소·HIIT · 운동 방법</p>
        </div>
      </div>
      <Segmented
        value={tab}
        onChange={setTab}
        label="가이드 종류"
        options={[
          { value: 'diet' as const, label: '식단' },
          { value: 'principles' as const, label: '운동 원칙' },
          { value: 'cardio' as const, label: '유산소·HIIT' },
          { value: 'exercise' as const, label: '운동 방법' },
        ]}
      />
      {tab === 'diet' ? (
        <Diet />
      ) : tab === 'principles' ? (
        <Principles />
      ) : tab === 'cardio' ? (
        <Suspense fallback={<p className="small dim">불러오는 중…</p>}>
          <Cardio />
          <Sources area="cardio" extra={['who2020', 'compendium2024']} note="유산소·HIIT 세션 구성, 강도 기준, 근력·유산소 순서, 안전 안내에 쓴 기준입니다. 문장은 앱이 직접 쓴 요약입니다." />
        </Suspense>
      ) : (
        <Exercises />
      )}
    </>
  );
}
