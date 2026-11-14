import { ask } from '../components/Dialog';
import { PHOTO_IMPORT_ENABLED } from '../lib/features';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MeterRow, TrendChart } from '../components/charts';
import { Card, Field, NumberInput, Segmented, Stat, StatusChip, num, type Tone } from '../components/ui';
import { YOUTH_BMI_TEXT } from '../lib/growth';
import { FAT_LEVEL_TEXT, MUSCLE_LEVEL_TEXT, NORMAL_RANGE, PBF_RANGE, SHAPE_TEXT, pbfOf, validateInBody, type BodyAnalysis } from '../lib/body';
import { useDerived } from '../lib/derived';
import { fix1, fmt, isoDate, longDate, signed, uid } from '../lib/format';
import { READER_ENGINE, readInBodyPhoto, sheetToValues, type SheetResult } from '../lib/inbodyPhoto';
import { FIELD, SECTIONS, consistencyIssues, decideApply, fillDerived, outOfRange, recordToValues, valuesToRecord, type FieldKey, type FieldValues } from '../lib/inbodyFields';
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

type Strings = Partial<Record<FieldKey, string>>;
const toStrings = (v: FieldValues): Strings => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x === undefined ? '' : String(x)]));
const toValues = (s: Strings): FieldValues => {
  const out: FieldValues = {};
  for (const [k, x] of Object.entries(s)) if (x && Number.isFinite(num(x))) out[k as FieldKey] = num(x);
  return out;
};

/** 결과지 칸 순서대로 나눈 입력 양식. 핵심 3개만 필수, 나머지 칸은 접어 둔다. */
function InBodyForm({
  initial,
  prefill,
  prefillNote,
  profile,
  onDone,
  cancellable,
}: {
  initial: InBodyRecord | null;
  prefill?: { date?: string; values: FieldValues };
  prefillNote?: string;
  profile: Profile;
  onDone: () => void;
  cancellable: boolean;
}) {
  const [date, setDate] = useState(prefill?.date ?? initial?.date ?? isoDate());
  const [vals, setVals] = useState<Strings>(() => toStrings(prefill?.values ?? (initial ? recordToValues(initial) : {})));
  const [error, setError] = useState('');
  const set = (k: FieldKey, v: string) => setVals((s) => ({ ...s, [k]: v }));

  const values = toValues(vals);
  const derived = fillDerived(values);
  const h = profile.heightCm / 100;
  const w = derived.weight;
  const fm = derived.fatMass;
  const preview = w && fm && fm < w ? `체지방률 ${fmt((fm / w) * 100)}% · BMI ${fmt(w / (h * h))}` : '';
  const issues = consistencyIssues(derived);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const bad = outOfRange(values);
    if (bad.length) return setError(`${bad.map((k) => FIELD[k].label).join(', ')} 값을 확인하세요.`);
    const part = valuesToRecord(derived);
    if (!part) return setError('체중, 골격근량, 체지방량을 입력하세요. 체지방량 대신 체지방률을 넣어도 됩니다.');
    const invalid = validateInBody(part);
    if (invalid) return setError(invalid);
    if (!date || date > isoDate()) return setError('측정일을 확인하세요.');
    actions.saveInBody({ id: initial?.id, date, ...part, source: prefill ? 'photo' : (initial?.source ?? 'manual') });
    onDone();
  };

  // 휴대폰 키보드의 다음(Enter)을 누르면 저장하지 않고 다음 칸으로. 마지막 칸에서는 저장한다.
  const formRef = useRef<HTMLFormElement | null>(null);
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    const t = e.target as HTMLElement;
    if (e.key !== 'Enter' || t.tagName !== 'INPUT') return;
    const inputs = [...(formRef.current?.querySelectorAll<HTMLInputElement>('input.input') ?? [])].filter((x) => x.offsetParent !== null);
    const i = inputs.indexOf(t as HTMLInputElement);
    if (i >= 0 && i < inputs.length - 1) {
      e.preventDefault();
      inputs[i + 1]!.focus();
    }
  };
  // 새로 입력할 때는 체중 칸부터
  useEffect(() => {
    if (!initial && !prefill) formRef.current?.querySelector<HTMLInputElement>('.sheet-section input.input')?.focus();
  }, [initial, prefill]);

  const field = (k: FieldKey) => (
    <Field key={k} label={FIELD[k].label}>
      <NumberInput value={vals[k] ?? ''} onChange={(v) => set(k, v)} unit={FIELD[k].unit || undefined} />
    </Field>
  );

  return (
    <Card title={initial ? '기록 수정' : '인바디 입력'} sub="결과지 칸 이름 그대로 나눴습니다. 맨 위 세 칸만 있으면 됩니다">
      <form ref={formRef} className="stack" onSubmit={submit} onKeyDown={onKeyDown}>
        {prefillNote && <div className="notice">{prefillNote}</div>}
        <Field label="측정일">
          <input className="input" type="date" value={date} max={isoDate()} onChange={(e) => setDate(e.target.value)} />
        </Field>

        {SECTIONS.map((sec) => {
          const filled = sec.fields.filter((k) => vals[k]).length;
          const grid = <div className={`form-grid ${sec.fields.length >= 3 ? 'three' : ''}`}>{sec.fields.map(field)}</div>;
          if (sec.id === 'core') {
            return (
              <div key={sec.id} className="sheet-section">
                <div className="sheet-head">
                  <b>{sec.title}</b> <span className="tiny muted">{sec.hint} · 필수</span>
                </div>
                {grid}
                {preview && (
                  <p className="small dim" style={{ marginTop: 6 }}>
                    {preview}
                  </p>
                )}
              </div>
            );
          }
          return (
            <details key={sec.id} className="sheet-section" open={filled > 0}>
              <summary className="sheet-head">
                <b>{sec.title}</b>{' '}
                <span className="tiny muted">
                  {sec.hint}
                  {filled ? ` · ${filled}칸 입력` : ' · 선택'}
                </span>
              </summary>
              <div style={{ marginTop: 10 }}>{grid}</div>
            </details>
          );
        })}

        {issues.length > 0 && (
          <div className="notice">
            {issues.map((t) => (
              <div key={t}>{t}</div>
            ))}
          </div>
        )}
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
            onClick={async () => {
              if (await ask(`${longDate(initial.date)} 기록을 삭제할까요?`, { confirm: '삭제', danger: true })) {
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

interface PhotoOutcome {
  /** 바로 저장한 경우: 저장된 기록과, 같은 날짜에 있던 이전 기록(되돌리기용) */
  saved?: { record: InBodyRecord; replaced: InBodyRecord | null };
  /** 저장하지 못하고 양식에 채울 값 */
  prefill?: { date?: string; values: FieldValues };
  note: string;
}

/** 결과지 사진·인바디 앱 스크린샷을 읽어, 값이 맞으면 곧바로 저장한다. */
function PhotoImport({ profile, records, onOutcome }: { profile: Profile; records: InBodyRecord[]; onOutcome: (o: PhotoOutcome) => void }) {
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const pickRef = useRef<HTMLInputElement | null>(null);

  const onFile = async (file: File | undefined, input: HTMLInputElement) => {
    if (!file) return;
    setError('');
    setReading(true);
    setProgress('사진 준비 중');
    try {
      const sheet = await readInBodyPhoto(file, (stage, ratio) =>
        setProgress(stage === 'loading' ? '글자 인식 준비 중 (처음 한 번만 몇 초 걸립니다)' : `읽는 중 ${Math.round(ratio * 100)}%`),
      );
      onOutcome(applySheet(sheet, profile, records));
    } catch (e) {
      setError(e instanceof Error ? e.message : '사진 판독에 실패했습니다.');
    } finally {
      setReading(false);
      setProgress('');
      input.value = '';
    }
  };

  return (
    <Card title="사진으로 바로 입력" sub="인쇄된 결과지 사진이나 인바디 앱 화면 캡처를 읽어 곧바로 기록합니다">
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0], e.target)} />
      <input ref={pickRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0], e.target)} />
      <div className="row" style={{ gap: 8 }}>
        <button className="btn grow" type="button" disabled={reading} onClick={() => cameraRef.current?.click()}>
          {reading ? '읽는 중…' : '결과지 촬영'}
        </button>
        <button className="btn grow" type="button" disabled={reading} onClick={() => pickRef.current?.click()}>
          스크린샷·사진 선택
        </button>
      </div>
      {reading && progress && (
        <p className="small dim" style={{ marginTop: 10 }} aria-live="polite">
          {progress}
        </p>
      )}
      {error && (
        <div className="notice error" style={{ marginTop: 10 }}>
          {error}
        </div>
      )}
      <p className="tiny muted" style={{ marginTop: 8 }}>
        {READER_ENGINE === 'ocr' ? '사진은 기기 안에서만 읽고 어디로도 보내지 않습니다. ' : ''}
        결과지 전체가 반듯하게 나오게 찍으세요. 항목끼리 맞지 않거나 핵심 수치를 못 읽으면 저장하지 않고 입력 칸에 채워 둡니다.
      </p>
    </Card>
  );
}

/** 판독 결과를 검사해 바로 저장하거나, 저장하지 않고 양식에 채울 값을 돌려준다. */
function applySheet(sheet: SheetResult, profile: Profile, records: InBodyRecord[]): PhotoOutcome {
  const decision = decideApply(sheetToValues(sheet));
  const date = sheet.date && /^\d{4}-\d{2}-\d{2}$/.test(sheet.date) && sheet.date <= isoDate() ? sheet.date : undefined;
  const extra = [
    decision.dropped.length ? `${decision.dropped.map((k) => FIELD[k].label).join(', ')}은(는) 값이 이상해 뺐습니다.` : '',
    sheet.height_cm !== null && Math.abs(sheet.height_cm - profile.heightCm) >= 2 ? `결과지의 키(${sheet.height_cm}cm)가 프로필(${profile.heightCm}cm)과 다릅니다.` : '',
    sheet.notes,
  ]
    .filter(Boolean)
    .join(' ');
  const part = decision.ok ? valuesToRecord(decision.values) : null;
  const invalid = part ? validateInBody(part) : null;
  if (part && !invalid) {
    const d = date ?? isoDate();
    const replaced = records.find((r) => r.date === d) ?? null;
    const record: InBodyRecord = { id: replaced?.id ?? uid(), date: d, ...part, source: 'photo' };
    actions.saveInBody(record);
    const count = Object.keys(decision.values).length;
    return {
      saved: { record, replaced },
      note: `${longDate(d)} 측정 ${count}개 항목을 저장했습니다${replaced ? '(같은 날 기록을 바꿈)' : ''}.${date ? '' : ' 측정일을 못 읽어 오늘 날짜로 저장했습니다.'} ${extra}`.trim(),
    };
  }
  return {
    prefill: { date, values: decision.values },
    note: `바로 저장하지 않았습니다. ${[...decision.problems, invalid].filter(Boolean).join(' ')} 칸을 확인하고 저장하세요. ${extra}`.trim(),
  };
}

function AnalysisCard({ rec, a, sex }: { rec: InBodyRecord; a: BodyAnalysis; sex: Profile['sex'] }) {
  const kg = (pct: number, std: number) => fmt((pct / 100) * std);
  const rangeTip = (std: number, [lo, hi]: [number, number]) => `표준 ${fmt(std)}kg · 정상 ${kg(lo, std)}–${kg(hi, std)}kg`;
  const fatTone: Tone = a.fatLevel === 'normal' ? 'good' : a.fatLevel === 'obese' ? 'bad' : 'warn';
  const muscleTone: Tone = a.muscleLevel === 'low' ? 'warn' : 'good';
  const [pLo, pHi] = PBF_RANGE[sex];
  const yb = a.youthBmi;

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
        {yb && <StatusChip tone={yb.status === 'normal' ? 'good' : yb.status === 'obese' ? 'bad' : 'warn'}>성장도표 BMI {YOUTH_BMI_TEXT[yb.status]}</StatusChip>}
      </div>
      {yb && (
        <p className="small dim" style={{ marginBottom: 10 }}>
          만 {yb.age}세 {sex === 'male' ? '남자' : '여자'} 중 {Math.round(yb.percentile)}백분위수입니다(2017 소아청소년 성장도표). {(yb.status === 'over' || yb.status === 'obese') && a.fatLevel !== 'over' && a.fatLevel !== 'obese' && '체지방률은 높지 않아, 근육이 많아서 BMI가 높게 나온 것일 수 있습니다. '}성장기라 체지방률·표준 체중은 성인 기준의 참고치로만 보세요.
        </p>
      )}
      <div className="stats four">
        <Stat label="체지방률" value={fix1(a.pbf)} unit="%" delta={yb ? `성인 기준 ${pLo}–${pHi}%` : `정상 ${pLo}–${pHi}%`} />
        <Stat label="BMI" value={fix1(a.bmi)} delta={yb ? `또래 정상 ${yb.p5}–${yb.p85}` : '정상 18.5–23'} />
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
  const [outcome, setOutcome] = useState<PhotoOutcome | null>(null);
  const [metric, setMetric] = useState<Metric>('weight');
  const records = data.inbody;
  const points = useMemo(() => records.map((r) => ({ date: r.date, value: metricValue(r, metric) })), [records, metric]);
  if (!profile) return null;

  const showForm = editing !== null || records.length === 0 || !!outcome?.prefill;
  const undo = () => {
    const sv = outcome?.saved;
    if (!sv) return;
    if (sv.replaced) actions.saveInBody(sv.replaced);
    else actions.deleteInBody(sv.record.id);
    setOutcome(null);
  };
  const m = METRICS.find((x) => x.value === metric)!;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>인바디</h1>
          <p>{records.length ? `측정 ${records.length}회` : '첫 측정값을 입력하세요'}</p>
        </div>
        {!showForm && (
          <button
            className="btn primary sm"
            onClick={() => {
              setEditing('new');
              setOutcome(null);
            }}
          >
            {PHOTO_IMPORT_ENABLED ? '직접 입력' : '새 측정 입력'}
          </button>
        )}
      </div>

      {PHOTO_IMPORT_ENABLED && !editing && !outcome?.prefill && (
        <PhotoImport
          profile={profile}
          records={records}
          onOutcome={(o) => {
            setOutcome(o);
            window.scrollTo(0, 0);
          }}
        />
      )}

      {outcome?.saved && (
        <div className="notice">
          <div>{outcome.note}</div>
          <div className="row" style={{ gap: 8, marginTop: 8 }}>
            <button
              className="btn sm"
              onClick={() => {
                setEditing(outcome.saved!.record);
                setOutcome(null);
              }}
            >
              수정
            </button>
            <button className="btn sm" onClick={undo}>
              되돌리기
            </button>
            <button className="btn ghost sm" onClick={() => setOutcome(null)}>
              확인
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <InBodyForm
          key={editing && editing !== 'new' ? editing.id : outcome?.prefill ? 'photo' : 'new'}
          initial={editing && editing !== 'new' ? editing : null}
          prefill={outcome?.prefill}
          prefillNote={outcome?.prefill ? outcome.note : undefined}
          profile={profile}
          cancellable={records.length > 0}
          onDone={() => {
            setEditing(null);
            setOutcome(null);
          }}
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
