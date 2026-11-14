import { ratio } from '../lib/diet';
import type { MacroTargets, Nutrients } from '../lib/types';

const ROWS: { key: keyof Nutrients; target: keyof MacroTargets; label: string; unit: string }[] = [
  { key: 'kcal', target: 'kcal', label: '열량', unit: 'kcal' },
  { key: 'carb', target: 'carbG', label: '탄수화물', unit: 'g' },
  { key: 'protein', target: 'proteinG', label: '단백질', unit: 'g' },
  { key: 'fat', target: 'fatG', label: '지방', unit: 'g' },
];

const n0 = (v: number) => Math.round(v).toLocaleString('ko-KR');

/** 섭취량 대 목표 막대. 초과는 막대 끝 표시와 글자로 알린다(색으로만 구분하지 않음). */
export function MacroBars({ total, targets, only }: { total: Nutrients; targets: MacroTargets | null; only?: (keyof Nutrients)[] }) {
  const rows = only ? ROWS.filter((r) => only.includes(r.key)) : ROWS;
  return (
    <div className="macro-bars">
      {rows.map((r) => {
        const v = total[r.key];
        const t = targets ? targets[r.target] : 0;
        const pct = ratio(v, t) * 100;
        const over = t > 0 && v > t;
        const text = t > 0 ? `${n0(v)} / ${n0(t)}${r.unit}` : `${n0(v)}${r.unit}`;
        return (
          <div key={r.key} className={`macro-row ${over ? 'over' : ''}`}>
            <span className="name">{r.label}</span>
            <div
              className="macro-bar"
              role="progressbar"
              aria-label={r.label}
              aria-valuemin={0}
              aria-valuemax={Math.max(1, Math.round(t))}
              aria-valuenow={Math.round(Math.min(v, Math.max(1, t)))}
              aria-valuetext={t > 0 ? `${text}, ${Math.round(pct)}%${over ? `, ${n0(v - t)}${r.unit} 초과` : ''}` : text}
            >
              <i style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
            <span className="val">
              {text}
              {t > 0 && <small>{over ? `+${n0(v - t)} 초과` : `${Math.round(pct)}%`}</small>}
            </span>
          </div>
        );
      })}
    </div>
  );
}
