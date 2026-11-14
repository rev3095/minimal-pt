// 유산소 직접 기록: 타이머 없이 한 걷기·달리기·자전거 등을 종류·시간·날짜로 남긴다.
// 칼로리는 고른 종류의 MET(2024 Compendium) × 그날 이전 최근 체중으로 계산(cardio.ts manualKcal).
import { useState } from 'react';
import { weightOn } from '../lib/burn';
import { CARDIO_METS, MANUAL_ID, MANUAL_OPTIONS, manualKcal, type CardioMet } from '../lib/cardio';
import { isoDate } from '../lib/format';
import { actions, useStore } from '../lib/store';
import { Field, num } from './ui';

export function CardioForm({ onSaved }: { onSaved?: (msg: string) => void }) {
  const { data } = useStore();
  const today = isoDate();
  const [met, setMet] = useState<CardioMet>('walkBrisk');
  const [minutes, setMinutes] = useState('30');
  const [date, setDate] = useState(today);
  const [done, setDone] = useState<string | null>(null);
  const m = num(minutes);
  const valid = Number.isFinite(m) && m >= 1 && m <= 600 && date <= today;
  const kg = weightOn(data.inbody, date);
  const kcal = valid ? manualKcal(met, m, kg) : 0;
  // 같은 내용을 두 번 눌러 겹쳐 저장되지 않게: 값을 바꾸기 전까지 버튼을 잠근다
  const key = `${met}|${minutes}|${date}`;
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const saved = savedKey === key;

  const save = () => {
    if (!valid || saved) return;
    setSavedKey(key);
    actions.addCardio({ date, sessionId: MANUAL_ID, met, seconds: Math.round(m * 60), kcal, completed: true });
    const msg = `${date === today ? '오늘' : date.slice(5).replace('-', '/')} ${CARDIO_METS[met].label} ${fmtMin(m)}분을 기록했습니다.`;
    setDone(msg);
    onSaved?.(msg);
  };

  return (
    <form
      className="cardio-form"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="cardio-form-grid">
        <Field label="종류">
          <select className="select" value={met} onChange={(e) => setMet(e.target.value as CardioMet)}>
            {MANUAL_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {CARDIO_METS[k].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="시간">
          <div className="with-unit">
            <input
              className="input"
              inputMode="decimal"
              aria-label="시간(분)"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value.replace(',', '.').replace(/[^0-9.]/g, ''))}
            />
            <em aria-hidden>분</em>
          </div>
        </Field>
        <Field label="날짜">
          <input className="input" type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>
      </div>
      <div className="row between wrap" style={{ gap: 8, marginTop: 10 }}>
        <span className="small dim" aria-live="polite">
          {valid ? `예상 약 ${kcal}kcal(체중 ${kg}kg로 계산)` : '시간은 1–600분으로 적어 주세요.'}
        </span>
        <button type="submit" className="btn primary sm" disabled={!valid || saved}>
          {saved ? '✓ 기록함' : '유산소 기록하기'}
        </button>
      </div>
      {done && (
        <p className="tiny muted" role="status" style={{ marginTop: 6 }}>
          ✓ {done}
        </p>
      )}
    </form>
  );
}

const fmtMin = (m: number) => (Number.isInteger(m) ? String(m) : m.toFixed(1));
