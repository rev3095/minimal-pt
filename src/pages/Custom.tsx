// 맞춤 루틴: 조건(키·체중·목표·기간·하루 시간·종목·지낼 곳)을 넣으면 목표 점검, 하루 열량, 주간 계획, 시간표, 종목 비교, 지낼 곳 추천을 보여 준다.
// 계산은 lib/custom.ts, 지낼 곳 자료는 data/camps.ts. 조건은 저장해 두고 다음에 열면 그대로 나온다.
import { useEffect, useMemo, useState } from 'react';
import { ask } from '../components/Dialog';
import { Field, NumberInput, Segmented, Stat, num } from '../components/ui';
import { PLACES, PLACES_CHECKED } from '../data/camps';
import { ageOf } from '../lib/body';
import {
  CUSTOM_REFS,
  DAILY_CAP_NOTE,
  EASY_MET,
  EXAMPLES,
  IMPACT_LABEL,
  PRIORITY_LABEL,
  SPORTS,
  WEIGHTS_MET,
  bodyCheck,
  dayKcal,
  dayMinutes,
  daySchedule,
  energy,
  isSportId,
  lossPlan,
  phases,
  rankPlaces,
  sportTable,
  validateInput,
  weekPlan,
  type CustomInput,
  type Place,
  type Priority,
  type SportId,
  type Where,
} from '../lib/custom';
import { useDerived } from '../lib/derived';
import { fix1 } from '../lib/format';
import { programById, toRoutine } from '../lib/programs';
import { sourceById } from '../lib/sources';
import { actions } from '../lib/store';
import type { CustomPlan, Level } from '../lib/types';

/** 입력 중인 값(숫자 칸은 글자로 둔다) */
interface Draft {
  sex: CustomInput['sex'];
  age: string;
  heightCm: string;
  weightKg: string;
  targetKg: string;
  weeks: string;
  hoursPerDay: string;
  priority: Priority;
  level: Level;
  sports: SportId[];
  where: Where;
  rentBudget: string;
}

const toDraft = (i: CustomPlan): Draft => ({
  sex: i.sex,
  age: String(i.age),
  heightCm: String(i.heightCm),
  weightKg: String(i.weightKg),
  targetKg: String(i.targetKg),
  weeks: String(i.weeks),
  hoursPerDay: String(i.hoursPerDay),
  priority: i.priority,
  level: i.level,
  sports: i.sports.filter(isSportId),
  where: i.where,
  rentBudget: String(i.rentBudget),
});

const toInput = (d: Draft): CustomInput => ({
  sex: d.sex,
  age: num(d.age),
  heightCm: num(d.heightCm),
  weightKg: num(d.weightKg),
  targetKg: num(d.targetKg),
  weeks: num(d.weeks),
  hoursPerDay: num(d.hoursPerDay),
  priority: d.priority,
  level: d.level,
  sports: d.sports,
  where: d.where,
  rentBudget: Number.isFinite(num(d.rentBudget)) ? num(d.rentBudget) : 0,
});

const won = (n: number) => n.toLocaleString('ko-KR');
const hm = (min: number) => (min >= 60 ? `${Math.floor(min / 60)}시간${min % 60 ? ` ${min % 60}분` : ''}` : `${min}분`);
const GROUP_LABEL: Record<Place['group'], string> = { kr: '국내', ph: '필리핀', th: '태국' };
const FIT_TEXT = { ok: '예산 안', tight: '예산보다 조금 높음', over: '예산 초과' } as const;

export default function Custom() {
  const { data, profile, latest } = useDerived();
  const [draft, setDraft] = useState<Draft>(() =>
    data.custom
      ? toDraft(data.custom)
      : toDraft({
          ...EXAMPLES[0]!.input,
          sex: profile?.sex ?? 'male',
          age: profile ? ageOf(profile) : 30,
          heightCm: profile?.heightCm ?? 170,
          weightKg: latest?.weight ?? 70,
          targetKg: latest ? Math.round(latest.weight * 0.95) : 66,
          hoursPerDay: 2,
          level: profile?.level ?? 'beginner',
          sports: ['run'],
        }),
  );
  const [week, setWeek] = useState(1);
  const [dayIdx, setDayIdx] = useState(0);
  const [openPlace, setOpenPlace] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const input = useMemo(() => toInput(draft), [draft]);
  const error = validateInput(input);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setMsg('');
    setDraft((d) => ({ ...d, [k]: v }));
  };

  // 계산할 수 있는 값이면 저장해 둔다
  useEffect(() => {
    if (!error && JSON.stringify(input) !== JSON.stringify(data.custom ?? null)) actions.setCustom(input);
  }, [input, error, data.custom]);

  const body = useMemo(() => (error ? null : bodyCheck(input)), [input, error]);
  const loss = useMemo(() => (error ? null : lossPlan(input)), [input, error]);
  const plan = useMemo(() => (error ? [] : weekPlan(input, week)), [input, error, week]);
  const en = useMemo(() => (error ? null : energy(input, week)), [input, error, week]);
  const rows = useMemo(() => (error ? [] : sportTable(input)), [input, error]);
  const places = useMemo(() => rankPlaces(PLACES, input), [input]);
  const day = plan[Math.min(dayIdx, plan.length - 1)];
  const slots = useMemo(() => (day && en ? daySchedule(day, en.macros.proteinG) : []), [day, en]);
  const peak = Math.max(1, ...rows.map((r) => r.kcalPerHour));

  const toggleSport = (id: SportId) => set('sports', draft.sports.includes(id) ? draft.sports.filter((s) => s !== id) : [...draft.sports, id]);

  const applyDiet = () => {
    if (!en) return;
    actions.setDietTargets(en.macros);
    setMsg(`하루 목표를 ${won(en.macros.kcal)}kcal · 단백질 ${en.macros.proteinG}g으로 바꿨습니다. 식단 기록에서 확인하세요.`);
  };
  const applyRoutine = async () => {
    const program = programById(input.hoursPerDay < 1.5 ? 'cut3' : 'ul4');
    if (!program) return;
    if (data.routine && !(await ask(`지금 루틴(${data.routine.name})을 ${program.name}(으)로 바꿀까요? 지난 운동 기록은 그대로 남습니다.`, { confirm: '바꾸기' }))) return;
    const full = weekPlan(input, 3);
    const cardio = full.flatMap((d) => d.blocks.filter((b) => b.kind === 'sport' || (b.kind === 'easy' && b.name !== '걷기')));
    const minutes = cardio.length ? Math.round(cardio.reduce((s, b) => s + b.minutes, 0) / cardio.length / 5) * 5 : 30;
    actions.setRoutine({ ...toRoutine(program, input.weightKg > input.targetKg ? 'cut' : 'recomp'), cardio: { sessions: Math.max(1, cardio.length), minutes } });
    setMsg(`웨이트 루틴을 ${program.name}(으)로 정했습니다. 루틴 화면에서 종목을 바꿀 수 있습니다.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>맞춤 루틴</h1>
          <p>내 조건으로 목표 점검 · 주간 계획 · 종목 비교 · 지낼 곳 추천</p>
        </div>
        <a className="btn sm ghost" href="#/routine">
          루틴 ›
        </a>
      </div>

      <section className="card" aria-label="예제">
        <div className="tiny muted">예제</div>
        {EXAMPLES.map((ex) => (
          <div key={ex.id}>
            <h2 className="title-lg" style={{ marginTop: 2 }}>
              {ex.title}
            </h2>
            <p className="small dim" style={{ marginTop: 6 }}>
              {ex.story}
            </p>
            <button
              className="btn sm"
              style={{ marginTop: 10 }}
              onClick={() => {
                setDraft(toDraft(ex.input));
                setWeek(1);
                setDayIdx(0);
                setMsg('예제 조건을 채웠습니다. 아래 값을 내 조건으로 바꿔 보세요.');
              }}
            >
              이 예제로 채우기
            </button>
          </div>
        ))}
      </section>

      <section className="card" aria-label="내 조건">
        <h2>내 조건</h2>
        <div className="form-grid three" style={{ marginTop: 10 }}>
          <Field label="키">
            <NumberInput value={draft.heightCm} onChange={(v) => set('heightCm', v)} unit="cm" />
          </Field>
          <Field label="나이(만)">
            <NumberInput value={draft.age} onChange={(v) => set('age', v)} unit="세" />
          </Field>
          <div className="field">
            <span>성별</span>
            <Segmented
              label="성별"
              value={draft.sex}
              onChange={(v) => set('sex', v)}
              options={[
                { value: 'male', label: '남' },
                { value: 'female', label: '여' },
              ]}
            />
          </div>
          <Field label="지금 체중">
            <NumberInput value={draft.weightKg} onChange={(v) => set('weightKg', v)} unit="kg" />
          </Field>
          <Field label="목표 체중">
            <NumberInput value={draft.targetKg} onChange={(v) => set('targetKg', v)} unit="kg" />
          </Field>
          <Field label="기간">
            <NumberInput value={draft.weeks} onChange={(v) => set('weeks', v)} unit="주" />
          </Field>
          <Field label="하루 운동에 쓸 수 있는 시간">
            <NumberInput value={draft.hoursPerDay} onChange={(v) => set('hoursPerDay', v)} unit="시간" />
          </Field>
          <Field label="한 달 방값 예산">
            <NumberInput value={draft.rentBudget} onChange={(v) => set('rentBudget', v)} unit="만원" />
          </Field>
        </div>

        <div className="field" style={{ marginTop: 12 }}>
          <span>무엇이 먼저인가요</span>
          <Segmented label="우선순위" value={draft.priority} onChange={(v) => set('priority', v)} options={(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))} />
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <span>웨이트 경력</span>
          <Segmented
            label="웨이트 경력"
            value={draft.level}
            onChange={(v) => set('level', v)}
            options={[
              { value: 'beginner', label: '1년 미만' },
              { value: 'intermediate', label: '1–3년' },
              { value: 'advanced', label: '3년 이상' },
            ]}
          />
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <span>헬스와 함께 할 종목(여러 개 고르기)</span>
          <div className="chip-row" role="group" aria-label="함께 할 종목">
            {SPORTS.map((s) => (
              <button key={s.id} type="button" className="chip-btn" aria-pressed={draft.sports.includes(s.id)} onClick={() => toggleSport(s.id)}>
                {s.name}
              </button>
            ))}
          </div>
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <span>지낼 곳</span>
          <Segmented
            label="지낼 곳"
            value={draft.where}
            onChange={(v) => set('where', v)}
            options={[
              { value: 'kr', label: '국내' },
              { value: 'abroad', label: '세부·태국' },
              { value: 'any', label: '모두' },
            ]}
          />
        </div>
        {msg && (
          <p className="notice" role="status" style={{ marginTop: 12 }}>
            {msg}
          </p>
        )}
      </section>

      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}

      {!error && body && loss && en && day && (
        <>
          <section className="card" aria-label="목표 점검">
            <h2>목표 점검</h2>
            <div className="stats four" style={{ marginTop: 10 }}>
              <Stat label="지금 BMI" value={fix1(body.bmi)} delta={body.status} />
              <Stat label="적정 체중(BMI 22)" value={fix1(body.idealKg)} unit="kg" delta={`정상 ${fix1(body.normalKg[0])}–${fix1(body.normalKg[1])}kg`} />
              <Stat label="빼야 할 체중" value={loss.needKg > 0 ? fix1(loss.needKg) : '0'} unit="kg" delta={`목표 BMI ${fix1(body.targetBmi)}`} />
              <Stat label={`${input.weeks}주 동안 가능한 폭`} value={loss.needKg > 0 ? `${fix1(loss.inPeriod[0])}–${fix1(loss.inPeriod[1])}` : '–'} unit="kg" delta={`주당 체중의 ${loss.rate[0]}–${loss.rate[1]}%`} />
            </div>
            <p className={loss.reachable ? 'lead' : 'notice error'} style={{ marginTop: 12 }}>
              {loss.message}
            </p>
            {body.targetTooLow && <p className="notice" style={{ marginTop: 8 }}>목표 체중이 정상 범위(BMI 18.5)보다 낮습니다. 목표를 {fix1(body.normalKg[0])}kg 이상으로 잡으세요.</p>}
            {loss.needKg > 0 && (
              <p className="small dim" style={{ marginTop: 8 }}>
                첫 1–2주는 수분이 함께 빠져 체중계 숫자가 1–2kg 더 내려갈 수 있습니다. 그 몫은 지방이 아니니 3주차부터의 속도로 판단하세요.
              </p>
            )}
          </section>

          <section className="card" aria-label="주간 계획">
            <div className="card-head">
              <div>
                <h2>주간 계획</h2>
                <div className="sub">웨이트는 그대로, 종목·걷기 시간은 주차에 따라 늘립니다</div>
              </div>
            </div>
            <Segmented
              label="주차"
              value={week}
              onChange={setWeek}
              options={[
                { value: 1, label: '1주차(70%)' },
                { value: 2, label: '2주차(85%)' },
                { value: 3, label: '3주차부터' },
              ]}
            />
            <ul className="cp-days">
              {plan.map((d, i) => (
                <li key={d.dow} className={d.rest ? 'rest' : ''}>
                  <button type="button" className="cp-day" aria-pressed={i === dayIdx} onClick={() => setDayIdx(i)} aria-label={`${d.dow}요일 ${d.title} 시간표 보기`}>
                    <b className="cp-dow">{d.dow}</b>
                    <span className="cp-body">
                      <span className="cp-title">{d.title}</span>
                      <span className="small dim">{d.blocks.map((b) => `${b.name} ${b.minutes}분`).join(' · ') || '쉬기'}</span>
                    </span>
                    <span className="cp-num">
                      {hm(dayMinutes(d))}
                      <span className="tiny muted">{won(dayKcal(d, input.weightKg))}kcal</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="notice" style={{ marginTop: 12 }}>
              {DAILY_CAP_NOTE}
            </p>
            <button className="btn block" style={{ marginTop: 12 }} onClick={applyRoutine}>
              이 계획의 웨이트를 내 루틴으로 정하기
            </button>
            <p className="tiny muted" style={{ marginTop: 6 }}>
              열량은 2024 Compendium MET × 체중으로 어림한 값입니다(웨이트 {WEIGHTS_MET.met}, 빠르게 걷기 {EASY_MET.met}). 실제 소모는 강도와 쉬는 시간에 따라 20–30% 달라집니다.
            </p>
          </section>

          <section className="card" aria-label="하루 시간표">
            <h2>
              {day.dow}요일 시간표 <span className="muted small">{day.title}</span>
            </h2>
            <ol className="cp-slots">
              {slots.map((s, i) => (
                <li key={i} className={s.kind}>
                  <span className="cp-time">{s.time}</span>
                  <span>
                    <span className="cp-slot-title">{s.label}</span>
                    {s.detail && <span className="small dim cp-slot-detail">{s.detail}</span>}
                  </span>
                </li>
              ))}
            </ol>
            <p className="tiny muted" style={{ marginTop: 8 }}>
              위 주간 계획에서 요일을 누르면 그날 시간표로 바뀝니다. 센 운동 두 번은 6시간쯤 띄웁니다.
            </p>
          </section>

          <section className="card" aria-label="하루 열량">
            <h2>하루 열량과 단백질</h2>
            <div className="stats four" style={{ marginTop: 10 }}>
              <Stat label="기초대사량" value={won(en.bmr)} unit="kcal" />
              <Stat label="하루 소비" value={won(en.tdee)} unit="kcal" delta={`운동으로 +${won(en.exercise)}`} />
              <Stat label="권장 섭취" value={won(en.intake)} unit="kcal" delta={en.deficit > 0 ? `${won(en.deficit)} 덜 먹기` : '유지'} />
              <Stat label="단백질" value={en.macros.proteinG} unit="g" delta={`탄수 ${en.macros.carbG}g · 지방 ${en.macros.fatG}g`} />
            </div>
            <p className="small dim" style={{ marginTop: 10 }}>
              {en.deficit > 0 ? `이 열량이면 주당 약 ${fix1(Math.abs(en.kgPerWeek))}kg 빠지는 속도입니다. ` : ''}
              많이 움직이는 만큼 먹는 양도 늘려야 근육이 남습니다. 주 평균 체중이 권장보다 빨리 빠지면 200–300kcal 더 먹습니다.
              {en.floored ? ' 계산값이 기초대사량보다 낮아 기초대사량까지만 줄였습니다.' : ''}
            </p>
            <button className="btn block" style={{ marginTop: 12 }} onClick={applyDiet}>
              이 값을 식단 목표로 쓰기
            </button>
          </section>

          <section className="card" aria-label="주차별 흐름">
            <h2>주차별 흐름</h2>
            <ol className="cp-phases">
              {phases(input).map((p) => (
                <li key={p.weeks}>
                  <b>
                    {p.weeks} · {p.title}
                  </b>
                  <p className="small dim">{p.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="card" aria-label="종목 비교">
            <h2>종목 비교</h2>
            <p className="small dim" style={{ marginTop: 4 }}>
              체중 {fix1(input.weightKg)}kg으로 1시간 했을 때. 고른 종목이 위에 옵니다.
            </p>
            <ul className="cp-sports">
              {rows.map((s) => (
                <li key={s.id} className={s.chosen ? 'chosen' : ''}>
                  <div className="row between">
                    <b>
                      {s.name}
                      {s.chosen && <span className="chip" style={{ marginLeft: 6 }}>고름</span>}
                    </b>
                    <span className="cp-kcal">
                      {won(s.kcalPerHour)}
                      <span className="tiny muted"> kcal/시간</span>
                    </span>
                  </div>
                  <div className="cp-bar" aria-hidden>
                    <span style={{ width: `${(s.kcalPerHour / peak) * 100}%` }} />
                  </div>
                  <p className="tiny muted">
                    MET {s.met}({s.basis}) · 관절 부담 {IMPACT_LABEL[s.impact]} · {s.solo ? '혼자 가능' : '상대·팀 필요'}
                  </p>
                  <p className="small" style={{ marginTop: 4 }}>
                    {s.good}
                  </p>
                  <p className="small dim">{s.how}</p>
                  {s.caution && (s.chosen || s.careful) && <p className="small cp-caution">! {s.caution}</p>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section className="card" aria-label="지낼 곳 추천">
        <h2>지낼 곳 추천</h2>
        <p className="small dim" style={{ marginTop: 4 }}>
          방값 예산 {won(input.rentBudget)}만 원과 고른 종목에 맞는 순서입니다. 값은 {PLACES_CHECKED} 조사 기준이고, 계약 전에 꼭 다시 확인하세요.
        </p>
        {places.length === 0 && <p className="notice" style={{ marginTop: 10 }}>조건에 맞는 곳이 없습니다.</p>}
        <ul className="cp-places">
          {places.map(({ place: p, fit, matched }, i) => {
            const open = openPlace === p.id || (openPlace === null && i === 0);
            return (
              <li key={p.id}>
                <button type="button" className="cp-place-head" aria-expanded={open} onClick={() => setOpenPlace(open ? '' : p.id)}>
                  <span className="cp-rank">{i + 1}</span>
                  <span className="cp-body">
                    <span className="cp-title">
                      {p.name} <span className="muted small">{GROUP_LABEL[p.group]} · {p.area}</span>
                    </span>
                    <span className="small dim">{p.summary}</span>
                    <span className="tiny muted">
                      방값 월 {won(p.rent.low)}–{won(p.rent.high)}만 원 · {FIT_TEXT[fit]}
                      {p.hours ? ` · 용인에서 차로 약 ${hm(Math.round((p.hours * 60) / 10) * 10)}` : ''}
                    </span>
                  </span>
                  <span aria-hidden>{open ? '−' : '+'}</span>
                </button>
                {open && (
                  <div className="cp-place-body">
                    <dl className="cp-dl">
                      <dt>방값</dt>
                      <dd>{p.rent.note}</dd>
                      <dt>헬스장</dt>
                      <dd>{p.gym}</dd>
                      <dt>운동 시설</dt>
                      <dd>
                        <ul>
                          {p.facilities.map((f) => (
                            <li key={f}>{f}</li>
                          ))}
                        </ul>
                      </dd>
                      <dt>배울 곳</dt>
                      <dd>
                        <ul>
                          {p.learn.map((f) => (
                            <li key={f}>{f}</li>
                          ))}
                        </ul>
                      </dd>
                      <dt>가는 길</dt>
                      <dd>{p.travel}</dd>
                      <dt>계절</dt>
                      <dd>{p.season}</dd>
                      <dt>좋은 점</dt>
                      <dd>{p.pros.join(' · ')}</dd>
                      <dt>아쉬운 점</dt>
                      <dd>{p.cons.join(' · ')}</dd>
                    </dl>
                    {matched.length > 0 && <p className="tiny muted">고른 종목 중 가능: {matched.map((m) => SPORTS.find((s) => s.id === m)!.name).join(', ')}</p>}
                    <p className="tiny muted" style={{ marginTop: 6 }}>
                      출처:{' '}
                      {p.links.map((l, k) => (
                        <span key={l.url}>
                          {k > 0 && ' · '}
                          <a href={l.url} target="_blank" rel="noreferrer">
                            {l.label}
                          </a>
                        </span>
                      ))}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="tiny muted" style={{ margin: '4px 4px 16px' }}>
        근거: {CUSTOM_REFS.map((id) => sourceById(id).label).join(', ')}. 기초대사량은 Mifflin-St Jeor 식으로 어림합니다. 지병이 있거나 약을 먹는 중이면 시작 전에 의사와 상의하세요.
      </p>
    </>
  );
}
