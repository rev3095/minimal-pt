import type { ReactNode } from 'react';

export function Card({ title, sub, action, children, className = '' }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <div className="sub">{sub}</div>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, unit, delta, tone }: { label: string; value: ReactNode; unit?: string; delta?: ReactNode; tone?: 'good' | 'bad' }) {
  return (
    <div className="stat">
      <div className="label">{label}</div>
      <div className="value">
        {value}
        {unit && <span className="unit">{unit}</span>}
      </div>
      {delta !== undefined && <div className={`delta ${tone ?? ''}`}>{delta}</div>}
    </div>
  );
}

export type Tone = 'good' | 'warn' | 'bad' | 'info';
const TONE_ICON: Record<Tone, string> = { good: '✓', warn: '!', bad: '✕', info: '·' };

/** 상태 표시는 색만으로 구분하지 않도록 아이콘과 글자를 함께 쓴다. */
export function StatusChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className="chip">
      <span className={`dot ${tone}`} aria-hidden />
      <span aria-hidden>{TONE_ICON[tone]}</span>
      {children}
    </span>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function NumberInput({ value, onChange, unit, placeholder, small }: { value: string; onChange: (v: string) => void; unit?: string; placeholder?: string; small?: boolean }) {
  const input = (
    <input
      className={`input ${small ? 'sm' : ''}`}
      inputMode="decimal"
      enterKeyHint="next"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value.replace(',', '.').replace(/[^0-9.]/g, ''))}
    />
  );
  if (!unit) return input;
  return (
    <div className="with-unit">
      {input}
      <em>{unit}</em>
    </div>
  );
}

export const num = (s: string) => {
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : NaN;
};

export function Empty({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '28px 20px' }}>
      <div className="title-lg">{title}</div>
      {desc && (
        <p className="dim small" style={{ marginTop: 6 }}>
          {desc}
        </p>
      )}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="14" fill="var(--ink)" />
      <path d="M16 44V20l16 16 16-16v24" fill="none" stroke="var(--on-ink)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="50" r="3" fill="var(--on-ink)" />
    </svg>
  );
}

const ICON_PATHS: Record<string, ReactNode> = {
  home: <path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z" />,
  body: (
    <>
      <circle cx="12" cy="5" r="2.2" />
      <path d="M6 10h12M12 10v5m0 0l-3 6m3-6l3 6" />
    </>
  ),
  routine: (
    <>
      <path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12" />
    </>
  ),
  log: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 9h6M9 13h6M9 17h3" />
    </>
  ),
  compare: <path d="M4 20V10M10 20V4M16 20v-8M21 20H3" />,
  wiki: (
    <>
      <circle cx="12" cy="4.5" r="2" />
      <path d="M12 7v7M12 14l-3.5 6.5M12 14l3.5 6.5M5 10.5l7-2 7 2" />
    </>
  ),
  guide: (
    <>
      <path d="M4 5a2 2 0 012-2h5v17H6a2 2 0 00-2 2z" />
      <path d="M20 5a2 2 0 00-2-2h-5v17h5a2 2 0 012 2z" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
    </>
  ),
};

export function Icon({ name }: { name: keyof typeof ICON_PATHS }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICON_PATHS[name]}
    </svg>
  );
}
