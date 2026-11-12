import { useState } from 'react';
import { LEVEL_LABEL } from '../lib/format';
import type { Equipment, Level, Profile, Sex } from '../lib/types';
import { Field, NumberInput, Segmented, num } from './ui';

const thisYear = new Date().getFullYear();

export function ProfileForm({ initial, submitLabel, onSubmit }: { initial: Profile | null; submitLabel: string; onSubmit: (p: Profile) => void }) {
  const [sex, setSex] = useState<Sex>(initial?.sex ?? 'male');
  const [birthYear, setBirthYear] = useState(initial ? String(initial.birthYear) : '');
  const [height, setHeight] = useState(initial ? String(initial.heightCm) : '');
  const [level, setLevel] = useState<Level>(initial?.level ?? 'beginner');
  const [days, setDays] = useState(initial?.daysPerWeek ?? 3);
  const [equipment, setEquipment] = useState<Equipment>(initial?.equipment ?? 'gym');
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const by = num(birthYear);
    const h = num(height);
    if (!(by >= thisYear - 90 && by <= thisYear - 12)) return setError('출생 연도를 확인하세요 (만 12세 이상).');
    if (!(h >= 120 && h <= 220)) return setError('키는 120–220cm 사이로 입력하세요.');
    setError('');
    onSubmit({ sex, birthYear: Math.round(by), heightCm: h, level, daysPerWeek: days, equipment, goalOverride: initial?.goalOverride });
  };

  return (
    <form className="stack" onSubmit={submit}>
      <Field label="성별">
        <Segmented value={sex} onChange={setSex} options={[{ value: 'male', label: '남성' }, { value: 'female', label: '여성' }]} />
      </Field>
      <div className="form-grid">
        <Field label="출생 연도">
          <NumberInput value={birthYear} onChange={setBirthYear} unit="년" placeholder="1993" />
        </Field>
        <Field label="키">
          <NumberInput value={height} onChange={setHeight} unit="cm" placeholder="175" />
        </Field>
      </div>
      <Field label="운동 경력">
        <Segmented value={level} onChange={setLevel} options={(Object.keys(LEVEL_LABEL) as Level[]).map((l) => ({ value: l, label: LEVEL_LABEL[l].split(' ')[0]! }))} />
        <span className="tiny muted">{LEVEL_LABEL[level]}</span>
      </Field>
      <Field label="주당 운동 가능 일수">
        <Segmented value={days} onChange={setDays} options={[2, 3, 4, 5, 6].map((d) => ({ value: d, label: `${d}일` }))} />
      </Field>
      <Field label="운동 장소">
        <Segmented value={equipment} onChange={setEquipment} options={[{ value: 'gym', label: '헬스장' }, { value: 'home', label: '집 (덤벨·맨몸)' }]} />
      </Field>
      {error && <div className="notice error">{error}</div>}
      <button className="btn primary block" type="submit">
        {submitLabel}
      </button>
    </form>
  );
}
