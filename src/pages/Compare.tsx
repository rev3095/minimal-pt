import { useMemo, useState, type ReactNode } from 'react';
import { DistStrip } from '../components/charts';
import { Card, Empty, Segmented, Stat } from '../components/ui';
import { topPercent, type CohortSource, type Dist } from '../lib/cohort';
import { useDerived } from '../lib/derived';
import { addDays, fmt, isoDate, longDate, round, signed } from '../lib/format';
import { progressInsight } from '../lib/progress';
import { KEY_LIFTS, LIFT_LABEL, STRENGTH_NOTE, bestLifts, periodSummary, strengthLevel } from '../lib/training';

function StripRow({ label, mine, avg, value, dist, verdict }: { label: string; mine: string; avg: string; value: number; dist: Dist; verdict: ReactNode }) {
  return (
    <div className="strip-row" tabIndex={0} data-tip={`나 ${mine} · 평균 ${avg} · 표준편차 ${fmt(dist[1], 2)}`}>
      <div className="row between">
        <span style={{ fontWeight: 550 }}>{label}</span>
        <span className="small">
          <b>{mine}</b> <span className="muted">· 평균 {avg}</span>
        </span>
      </div>
      <DistStrip value={value} mean={dist[0]} sd={dist[1]} />
      <div className="small dim" style={{ marginTop: 4 }}>
        {verdict}
      </div>
    </div>
  );
}

/** 카드 아래 출처 표기(같은 출처는 한 번만) */
function SourceNote({ sources }: { sources: CohortSource[] }) {
  const uniq = sources.filter((s, i) => sources.findIndex((x) => x.label === s.label) === i);
  return (
    <div className="tiny muted" style={{ marginTop: 10 }}>
      {uniq.map((s) => (
        <p key={s.label} style={{ margin: '4px 0 0' }}>
          <b>출처 · {s.label}</b> — {s.note}
        </p>
      ))}
    </div>
  );
}

const diffText =(diff: number, unit: string, digits = 1) => (Math.abs(diff) < 10 ** -digits / 2 ? '평균과 같습니다' : `평균보다 ${fmt(Math.abs(diff), digits)}${unit} ${diff > 0 ? '높습니다' : '낮습니다'}`);

export default function Compare() {
  const { data, profile, latest, analysis, cohort } = useDerived();
  const [span, setSpan] = useState<'prev' | 'first'>('first');
  const today = isoDate();
  const recent = useMemo(() => periodSummary(data.logs, addDays(today, -27), today), [data.logs, today]);
  const lifts = useMemo(() => bestLifts(data.logs, addDays(today, -84), today), [data.logs, today]);

  if (!profile || !latest || !analysis || !cohort) {
    return (
      <>
        <div className="page-head">
          <h1>비교</h1>
        </div>
        <Empty
          title="비교할 인바디 기록이 없습니다"
          desc="인바디를 입력하면 같은 연령대·성별 기준치와 비교해 드립니다."
          action={
            <a className="btn primary" href="#/inbody">
              인바디 입력하기
            </a>
          }
        />
      </>
    );
  }

  const records = data.inbody;
  const from = records.length > 1 ? (span === 'first' ? records[0]! : records[records.length - 2]!) : null;
  const insight = from ? progressInsight(from, latest, data.logs, profile.level, cohort) : null;

  const hasLogs = recent.sessions > 0;
  const plannedSets = data.routine ? data.routine.days.reduce((a, d) => a + d.exercises.reduce((b, x) => b + x.sets, 0), 0) : 0;
  const mySets = hasLogs ? recent.setsPerWeek : plannedSets;
  const mySessions = hasLogs ? recent.sessionsPerWeek : (data.routine?.days.length ?? 0);
  const basis = hasLogs ? '최근 4주 기록 평균' : '루틴 계획 기준 (기록 없음)';

  const pbfTop = topPercent(analysis.pbf, cohort.pbf, false);
  const smmTop = topPercent(analysis.smmRatio, cohort.smmRatio, true);
  const setsTop = topPercent(mySets, cohort.weeklySets, true);
  const liftRows = KEY_LIFTS.filter((l) => lifts[l]).map((l) => ({ lift: l, e1rm: lifts[l]!, ratio: lifts[l]! / latest.weight }));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>비교</h1>
          <p>{cohort.label} 기준</p>
        </div>
        <span className="chip">{cohort.sources.body.label}</span>
      </div>

      <div className="notice">
        {cohort.sources.body.isEstimate
          ? 'BMI는 2017 소아청소년 성장도표와, 체지방률·골격근 비율·훈련량·근력은 공개 통계가 없어 추정 참고치와 비교합니다.'
          : '체성분은 국민건강영양조사(질병관리청) 실측 평균과, 훈련량·근력은 공개 통계가 없어 추정 참고치와 비교합니다.'} 각 카드 아래에 출처를 적었습니다.
        <div className="legend" style={{ marginTop: 8 }}>
          <span>
            <i className="key-you" /> 나
          </span>
          <span>
            <i className="key-mean" /> 평균
          </span>
          <span>
            <i className="key-band" /> 평균 ±1 표준편차 (약 68%가 속하는 범위)
          </span>
        </div>
      </div>

      <div className="cols">
        <Card title="체성분" sub={`${longDate(latest.date)} 측정`}>
          <StripRow
            label="체지방률"
            mine={`${fmt(analysis.pbf)}%`}
            avg={`${fmt(cohort.pbf[0])}%`}
            value={analysis.pbf}
            dist={cohort.pbf}
            verdict={
              <>
                {diffText(analysis.pbf - cohort.pbf[0], '%p')} · 낮은 순으로 <b>상위 {pbfTop}%</b>
              </>
            }
          />
          <StripRow
            label="골격근 비율 (골격근량 ÷ 체중)"
            mine={`${fmt(analysis.smmRatio)}%`}
            avg={`${fmt(cohort.smmRatio[0])}%`}
            value={analysis.smmRatio}
            dist={cohort.smmRatio}
            verdict={
              <>
                {diffText(analysis.smmRatio - cohort.smmRatio[0], '%p')} · <b>상위 {smmTop}%</b>
              </>
            }
          />
          <StripRow label="BMI" mine={fmt(analysis.bmi)} avg={fmt(cohort.bmi[0])} value={analysis.bmi} dist={cohort.bmi} verdict={diffText(analysis.bmi - cohort.bmi[0], '')} />
          <SourceNote sources={[cohort.sources.body, cohort.sources.bmi, cohort.sources.smm]} />
        </Card>

        <Card title="훈련량" sub={basis}>
          {mySets > 0 ? (
            <>
              <StripRow
                label="주간 세트 수"
                mine={`${Math.round(mySets)}세트`}
                avg={`${cohort.weeklySets[0]}세트`}
                value={mySets}
                dist={cohort.weeklySets}
                verdict={
                  <>
                    {diffText(mySets - cohort.weeklySets[0], '세트', 0)} · <b>상위 {setsTop}%</b>
                  </>
                }
              />
              <StripRow
                label="주당 운동 횟수"
                mine={`${fmt(mySessions)}회`}
                avg={`${fmt(cohort.sessionsPerWeek[0])}회`}
                value={mySessions}
                dist={cohort.sessionsPerWeek}
                verdict={diffText(mySessions - cohort.sessionsPerWeek[0], '회')}
              />
            </>
          ) : (
            <p className="small dim">루틴을 정하거나 운동을 기록하면 훈련량을 비교할 수 있습니다.</p>
          )}
          <SourceNote sources={[cohort.sources.training]} />
        </Card>

        <Card title="강도" sub="최근 12주 최고 추정 1RM ÷ 현재 체중">
          {liftRows.length ? (
            liftRows.map(({ lift, e1rm, ratio }) => {
              const dist = cohort.strength[lift];
              return (
                <StripRow
                  key={lift}
                  label={LIFT_LABEL[lift]}
                  mine={`${fmt(ratio, 2)}배`}
                  avg={`${fmt(dist[0], 2)}배`}
                  value={ratio}
                  dist={dist}
                  verdict={
                    <>
                      추정 1RM {Math.round(e1rm)}kg · {strengthLevel(profile.sex, lift, ratio)} 단계 · <b>상위 {topPercent(ratio, dist, true)}%</b>
                    </>
                  }
                />
              );
            })
          ) : (
            <p className="small dim">스쿼트·벤치프레스·데드리프트·오버헤드 프레스를 기록하면 체중 대비 근력을 비교합니다.</p>
          )}
          <p className="tiny muted" style={{ marginTop: 8 }}>
            {STRENGTH_NOTE}
          </p>
          <SourceNote sources={[cohort.sources.training]} />
        </Card>

        <Card title="훈련과 체성분 변화" sub={insight && from ? `${longDate(from.date)} → ${longDate(latest.date)} · ${insight.days}일` : undefined}>
          {insight ? (
            <>
              {records.length > 2 && (
                <div style={{ marginBottom: 12 }}>
                  <Segmented value={span} onChange={setSpan} label="비교 구간" options={[{ value: 'first', label: '첫 측정 대비' }, { value: 'prev', label: '직전 측정 대비' }]} />
                </div>
              )}
              <div className="stats four">
                <Stat label="체중" value={signed(insight.dWeight)} unit="kg" />
                <Stat label="골격근량" value={signed(insight.dSmm)} unit="kg" />
                <Stat label="체지방량" value={signed(insight.dFat)} unit="kg" />
                <Stat label="체지방률" value={signed(insight.dPbf)} unit="%p" />
              </div>
              <div className="tiny muted" style={{ margin: '12px 0 6px' }}>
                같은 기간 훈련
              </div>
              <div className="stats">
                <Stat label="주당 운동" value={fmt(insight.training.sessionsPerWeek)} unit="회" />
                <Stat label="주당 세트" value={Math.round(insight.training.setsPerWeek)} unit="세트" />
                <Stat label="주당 볼륨" value={round(insight.training.tonnagePerWeek / 1000, 1).toLocaleString('ko-KR')} unit="t" />
              </div>
              <hr className="hr" />
              <div className="stack" style={{ gap: 8 }}>
                {insight.verdicts.map((v, i) => (
                  <div className="verdict" key={i}>
                    <span className={`dot ${v.tone}`} aria-hidden />
                    <span>
                      <span className="muted">{v.tone === 'good' ? '양호 · ' : v.tone === 'warn' ? '주의 · ' : ''}</span>
                      {v.text}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="small dim">인바디를 2회 이상 측정하면, 그 사이의 훈련량과 체성분 변화를 함께 보여 드립니다.</p>
          )}
        </Card>
      </div>
    </>
  );
}
