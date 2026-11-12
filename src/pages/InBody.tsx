import { useMemo, useRef, useState } from 'react';
import { MeterRow, TrendChart } from '../components/charts';
import { Card, Field, NumberInput, Segmented, Stat, StatusChip, num, type Tone } from '../components/ui';
import { FAT_LEVEL_TEXT, MUSCLE_LEVEL_TEXT, NORMAL_RANGE, PBF_RANGE, SHAPE_TEXT, pbfOf, validateInBody, type BodyAnalysis } from '../lib/body';
import { useDerived } from '../lib/derived';
import { fix1, fmt, isoDate, longDate, round, signed } from '../lib/format';
import { readInBodyPhoto } from '../lib/inbodyPhoto';
import { actions } from '../lib/store';
import type { InBodyRecord, Profile } from '../lib/types';

type Metric = 'weight' | 'smm' | 'fat' | 'pbf';
const METRICS: { value: Metric; label: string; unit: string }[] = [
  { value: 'weight', label: '체중', unit: 'kg' },
  { value: 'smm', label: '골격근량', unit: 'kg' },
  { value: 'fat', label: '체지방량', unit: 'kg' },
  { value: 'pbf', label: '체지방률', unit: '%' },
];
const metricValue = (r: InBodyRecord, m: Metric) => (m === 'weight' ? r.weight : m === 'smm' ? r.smm : m === 'fat' ? r.fatMass : pbfOf(r));

function InBodyForm({ initial, profile, onDone, cancellable }: { initial: InBodyRecord | null; profile: Profile; onDone: () => void; cancellable: boolean }) {
  const [date, setDate] = useState(initial?.date ?? isoDate());
  const [weight, setWeight] = useState(initial ? String(initial.weight) : '');
  const [smm, setSmm] = useState(initial ? String(initial.smm) : '');
  const [fat, setFat] = useState(initial ? String(initial.fatMass) : '');
  const [bmr, setBmr] = useState(initial?.bmr ? String(initial.bmr) : '');
  const [visceral, setVisceral] = useState(initial?.visceral ? String(initial.visceral) : '');
  const [score, setScore] = useState(initial?.score ? String(initial.score) : '');
  const [error, setError] = useState('');
  const [photoState, setPhotoState] = useState<'idle' | 'reading' | 'done'>('idle');
  const [photoNote, setPhotoNote] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const w = num(weight);
  const f = num(fat);
  const h = profile.heightCm / 100;
  const preview = w > 0 && f > 0 && f < w ? `체지방률 ${fmt((f / w) * 100)}% · BMI ${fmt(w / (h * h))}` : '';

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setPhotoNote('');
    setPhotoState('reading');
    try {
      const s = await readInBodyPhoto(file);
      const str = (n: number | null) => (n === null ? '' : String(round(n, 1)));
      if (s.weight_kg !== null) setWeight(str(s.weight_kg));
      if (s.skeletal_muscle_mass_kg !== null) setSmm(str(s.skeletal_muscle_mass_kg));
      const fatMass = s.body_fat_mass_kg ?? (s.weight_kg !== null && s.percent_body_fat !== null ? (s.weight_kg * s.percent_body_fat) / 100 : null);
      if (fatMass !== null) setFat(str(fatMass));
      if (s.bmr_kcal !== null) setBmr(String(Math.round(s.bmr_kcal)));
      if (s.visceral_fat_level !== null) setVisceral(String(Math.round(s.visceral_fat_level)));
      if (s.inbody_score !== null) setScore(String(Math.round(s.inbody_score)));
      if (s.date && /^\d{4}-\d{2}-\d{2}$/.test(s.date) && s.date <= isoDate()) setDate(s.date);
      const missing = [s.weight_kg === null && '체중', s.skeletal_muscle_mass_kg === null && '골격근량', fatMass === null && '체지방량'].filter(Boolean);
      const heightNote = s.height_cm !== null && Math.abs(s.height_cm - profile.heightCm) >= 2 ? ` 결과지의 키(${s.height_cm}cm)가 프로필(${profile.heightCm}cm)과 다릅니다.` : '';
      setPhotoNote(`${missing.length ? `${missing.join(', ')}은(는) 읽지 못했습니다. ` : ''}${s.notes ? `${s.notes} ` : ''}저장 전에 수치를 꼭 확인하세요.${heightNote}`);
      setPhotoState('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : '사진 판독에 실패했습니다.');
      setPhotoState('idle');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const rec = { weight: num(weight), smm: num(smm), fatMass: num(fat) };
    if ([rec.weight, rec.smm, rec.fatMass].some(Number.isNaN)) return setError('체중, 골격근량, 체지방량을 모두 입력하세요.');
    const invalid = validateInBody(rec);
    if (invalid) return setError(invalid);
    if (!date || date > isoDate()) return setError('측정일을 확인하세요.');
    const opt = (s: string) => (num(s) > 0 ? num(s) : undefined);
    actions.saveInBody({
      id: initial?.id,
      date,
      ...rec,
      bmr: opt(bmr),
      visceral: opt(visceral),
      score: opt(score),
      source: photoState === 'done' ? 'photo' : (initial?.source ?? 'manual'),
    });
    onDone();
  };

  return (
    <Card title={initial ? '기록 수정' : '인바디 입력'} sub="결과지의 체성분분석·골격근지방분석 칸에 있는 숫자입니다">
      <form className="stack" onSubmit={submit}>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
        <button className="btn block" type="button" disabled={photoState === 'reading'} onClick={() => fileRef.current?.click()}>
          {photoState === 'reading' ? '사진 읽는 중…' : '결과지 사진으로 채우기'}
        </button>
        {photoNote && <div className="notice">{photoNote}</div>}

        <Field label="측정일">
          <input className="input" type="date" value={date} max={isoDate()} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <div className="form-grid three">
          <Field label="체중">
            <NumberInput value={weight} onChange={setWeight} unit="kg" placeholder="70.0" />
          </Field>
          <Field label="골격근량">
            <NumberInput value={smm} onChange={setSmm} unit="kg" placeholder="30.0" />
          </Field>
          <Field label="체지방량">
            <NumberInput value={fat} onChange={setFat} unit="kg" placeholder="14.0" />
          </Field>
        </div>
        {preview && <p className="small dim">{preview}</p>}

        <details>
          <summary className="small dim">선택 항목 (기초대사량·내장지방·점수) ▾</summary>
          <div className="form-grid three" style={{ marginTop: 10 }}>
            <Field label="기초대사량">
              <NumberInput value={bmr} onChange={setBmr} unit="kcal" />
            </Field>
            <Field label="내장지방레벨">
              <NumberInput value={visceral} onChange={setVisceral} />
            </Field>
            <Field label="인바디 점수">
              <NumberInput value={score} onChange={setScore} unit="점" />
            </Field>
          </div>
        </details>

        {error && <div className="notice error">{error}</div>}
        <div className="row">
          {cancellable && (
            <button className="btn" type="button" onClick={onDone}>
              취소
            </button>
          )}
          <button className="btn primary grow" type="submit">
            저장
          </button>
        </div>
        {initial && (
          <button
            className="btn ghost sm danger"
            type="button"
            style={{ alignSelf: 'center' }}
            onClick={() => {
              if (confirm(`${longDate(initial.date)} 기록을 삭제할까요?`)) {
                actions.deleteInBody(initial.id);
                onDone();
              }
            }}
          >
            이 기록 삭제
          </button>
        )}
      </form>
    </Card>
  );
}

function AnalysisCard({ rec, a, sex }: { rec: InBodyRecord; a: BodyAnalysis; sex: Profile['sex'] }) {
  const kg = (pct: number, std: number) => fmt((pct / 100) * std);
  const rangeTip = (std: number, [lo, hi]: [number, number]) => `표준 ${fmt(std)}kg · 정상 ${kg(lo, std)}–${kg(hi, std)}kg`;
  const fatTone: Tone = a.fatLevel === 'normal' ? 'good' : a.fatLevel === 'obese' ? 'bad' : 'warn';
  const muscleTone: Tone = a.muscleLevel === 'low' ? 'warn' : 'good';
  const [pLo, pHi] = PBF_RANGE[sex];

  return (
    <Card title="체성분 분석" sub={`${longDate(rec.date)} 측정 · 표준 대비`} action={<span className="chip solid">{SHAPE_TEXT[a.shape].title}</span>}>
      <MeterRow name="체중" value={a.weightPct} max={170} band={NORMAL_RANGE.weight} figure={`${fix1(rec.weight)}kg`} note={<small>{Math.round(a.weightPct)}%</small>} tip={rangeTip(a.std.weight, NORMAL_RANGE.weight)} />
      <MeterRow name="골격근량" value={a.smmPct} max={170} band={NORMAL_RANGE.smm} figure={`${fix1(rec.smm)}kg`} note={<small>{Math.round(a.smmPct)}%</small>} tip={rangeTip(a.std.smm, NORMAL_RANGE.smm)} />
      <MeterRow name="체지방량" value={a.fatPct} max={340} band={NORMAL_RANGE.fat} figure={`${fix1(rec.fatMass)}kg`} note={<small>{Math.round(a.fatPct)}%</small>} tip={rangeTip(a.std.fat, NORMAL_RANGE.fat)} />
      <p className="tiny muted" style={{ marginTop: 6 }}>
        연한 띠가 정상 범위입니다. {SHAPE_TEXT[a.shape].desc}
      </p>
      <hr className="hr" />
      <div className="row wrap" style={{ marginBottom: 10 }}>
        <StatusChip tone={fatTone}>체지방 {FAT_LEVEL_TEXT[a.fatLevel]}</StatusChip>
        <StatusChip tone={muscleTone}>근육 {MUSCLE_LEVEL_TEXT[a.muscleLevel]}</StatusChip>
      </div>
      <div className="stats four">
        <Stat label="체지방률" value={fix1(a.pbf)} unit="%" delta={`정상 ${pLo}–${pHi}%`} />
        <Stat label="BMI" value={fix1(a.bmi)} delta="정상 18.5–23" />
        <Stat label="제지방지수 FFMI" value={fix1(a.ffmi)} delta={`제지방 ${fmt(a.ffm)}kg`} />
        <Stat label="기초대사량" value={Math.round(a.bmr).toLocaleString('ko-KR')} unit="kcal" delta={rec.bmr ? '측정값' : '추정값'} />
      </div>
      <hr className="hr" />
      <div className="tiny muted" style={{ marginBottom: 6 }}>
        표준에 맞추려면
      </div>
      <div className="stats" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <Stat label="체지방 조절" value={a.control.fat === 0 ? '유지' : signed(a.control.fat)} unit={a.control.fat === 0 ? '' : 'kg'} />
        <Stat label="근육 조절" value={a.control.muscle === 0 ? '유지' : signed(a.control.muscle)} unit={a.control.muscle === 0 ? '' : 'kg'} />
      </div>
    </Card>
  );
}

export default function InBody() {
  const { data, profile, latest, analysis } = useDerived();
  const [editing, setEditing] = useState<InBodyRecord | 'new' | null>(null);
  const [metric, setMetric] = useState<Metric>('weight');
  const records = data.inbody;
  const points = useMemo(() => records.map((r) => ({ date: r.date, value: metricValue(r, metric) })), [records, metric]);
  if (!profile) return null;

  const showForm = editing !== null || records.length === 0;
  const m = METRICS.find((x) => x.value === metric)!;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>인바디</h1>
          <p>{records.length ? `측정 ${records.length}회` : '첫 측정값을 입력하세요'}</p>
        </div>
        {!showForm && (
          <button className="btn primary sm" onClick={() => setEditing('new')}>
            기록 추가
          </button>
        )}
      </div>

      {showForm && (
        <InBodyForm
          key={editing && editing !== 'new' ? editing.id : 'new'}
          initial={editing && editing !== 'new' ? editing : null}
          profile={profile}
          cancellable={records.length > 0}
          onDone={() => setEditing(null)}
        />
      )}

      {latest && analysis && (
        <div className="cols">
          <AnalysisCard rec={latest} a={analysis} sex={profile.sex} />
          <div className="stack">
            <Card title="변화 추이" sub={`${m.label} (${m.unit})`}>
              <Segmented value={metric} onChange={setMetric} options={METRICS} label="지표 선택" />
              <div style={{ marginTop: 12 }}>
                <TrendChart points={points} unit={m.unit} />
              </div>
              {records.length < 2 && <p className="tiny muted">측정이 2회 이상 쌓이면 추세선이 그려집니다.</p>}
            </Card>

            <Card title="측정 기록">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>측정일</th>
                      <th>체중</th>
                      <th>골격근</th>
                      <th>체지방</th>
                      <th>체지방률</th>
                      <th aria-label="관리" />
                    </tr>
                  </thead>
                  <tbody>
                    {[...records].reverse().map((r) => (
                      <tr key={r.id}>
                        <td>{longDate(r.date)}</td>
                        <td>{fix1(r.weight)}</td>
                        <td>{fix1(r.smm)}</td>
                        <td>{fix1(r.fatMass)}</td>
                        <td>{fix1(pbfOf(r))}%</td>
                        <td>
                          <button className="btn ghost sm" onClick={() => { setEditing(r); window.scrollTo(0, 0); }}>
                            수정
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
