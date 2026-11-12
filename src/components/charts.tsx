// 차트 모음. 한 가지 색(강조 파랑)만 쓰고, 값은 항상 글자로도 읽을 수 있게 한다.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { clamp, fmt, shortDate } from '../lib/format';

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setWidth(Math.round(entries[0]!.contentRect.width)));
    ro.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** 보기 좋은 눈금 3–5개 */
function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 1e6; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

export interface TrendPoint {
  date: string;
  value: number;
}

/** 단일 계열 추세선. 포인터를 올리면 가장 가까운 측정일의 값을 보여준다. */
export function TrendChart({ points, unit, digits = 1, height = 190 }: { points: TrendPoint[]; unit: string; digits?: number; height?: number }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 34, r: 44, t: 14, b: 24 };
  const n = points.length;

  let body: ReactNode = null;
  let tip: ReactNode = null;
  if (width > 0 && n > 0) {
    const values = points.map((p) => p.value);
    const ticks = niceTicks(Math.min(...values), Math.max(...values), 3);
    const y0 = ticks[0]!;
    const y1 = ticks[ticks.length - 1]!;
    const iw = width - pad.l - pad.r;
    const ih = height - pad.t - pad.b;
    const t0 = new Date(points[0]!.date).getTime();
    const t1 = new Date(points[n - 1]!.date).getTime();
    const x = (i: number) => pad.l + (n === 1 || t1 === t0 ? iw / 2 : ((new Date(points[i]!.date).getTime() - t0) / (t1 - t0)) * iw);
    const y = (v: number) => pad.t + ih - ((v - y0) / (y1 - y0)) * ih;
    const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
    const area = `${line} L${x(n - 1).toFixed(1)},${pad.t + ih} L${x(0).toFixed(1)},${pad.t + ih} Z`;
    const last = n - 1;
    const active = hover ?? last;

    const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const px = e.clientX - rect.left;
      let best = 0;
      for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
      setHover(best);
    };

    body = (
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`추세 차트, 최근 값 ${fmt(points[last]!.value, digits)}${unit}`}
        tabIndex={0}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setHover(clamp((hover ?? last) - 1, 0, last));
          if (e.key === 'ArrowRight') setHover(clamp((hover ?? last) + 1, 0, last));
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end">
              {fmt(t, digits)}
            </text>
          </g>
        ))}
        {n > 1 && <path d={area} fill="var(--accent-wash)" />}
        {n > 1 && <path d={line} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="var(--axis)" strokeWidth={1} />}
        {points.map((p, i) =>
          i === active || n <= 8 ? (
            <circle key={i} cx={x(i)} cy={y(p.value)} r={i === active ? 5 : 3} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
          ) : null,
        )}
        {hover === null && (
          <text className="end" x={x(last) + 9} y={y(points[last]!.value) + 4}>
            {fmt(points[last]!.value, digits)}
          </text>
        )}
        <text x={x(0)} y={height - 6} textAnchor={n === 1 ? 'middle' : 'start'}>
          {shortDate(points[0]!.date)}
        </text>
        {n > 1 && (
          <text x={x(last)} y={height - 6} textAnchor="end">
            {shortDate(points[last]!.date)}
          </text>
        )}
      </svg>
    );
    if (hover !== null) {
      const p = points[hover]!;
      tip = (
        <div className="tip" style={{ left: clamp(x(hover), 50, width - 50), top: y(p.value) - 12 }}>
          <b>
            {fmt(p.value, digits)}
            {unit}
          </b>{' '}
          · {shortDate(p.date)}
        </div>
      );
    }
  }

  return (
    <div className="chart" ref={ref} style={{ height }}>
      {body}
      {tip}
    </div>
  );
}

export interface ColumnDatum {
  label: string;
  value: number;
  tip: string;
}

/** 주간 세트 수 같은 단일 계열 막대. 마지막(이번 주) 값만 직접 표기한다. */
export function ColumnChart({ data, height = 170, unit = '' }: { data: ColumnDatum[]; height?: number; unit?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const pad = { l: 30, r: 8, t: 18, b: 24 };
  let body: ReactNode = null;
  let tip: ReactNode = null;

  if (width > 0 && data.length > 0) {
    const max = Math.max(1, ...data.map((d) => d.value));
    const ticks = niceTicks(0, max, 3);
    const top = ticks[ticks.length - 1]!;
    const iw = width - pad.l - pad.r;
    const ih = height - pad.t - pad.b;
    const slot = iw / data.length;
    const bw = Math.min(24, slot - 2);
    const y = (v: number) => pad.t + ih - (v / top) * ih;
    const cx = (i: number) => pad.l + slot * i + slot / 2;
    const last = data.length - 1;
    // 위쪽만 둥글게: 데이터 끝은 둥글고 기준선 쪽은 직각
    const bar = (i: number, v: number) => {
      const h = Math.max(0, pad.t + ih - y(v));
      const r = Math.min(4, h, bw / 2);
      const x0 = cx(i) - bw / 2;
      const yb = pad.t + ih;
      return `M${x0},${yb} V${yb - h + r} Q${x0},${yb - h} ${x0 + r},${yb - h} H${x0 + bw - r} Q${x0 + bw},${yb - h} ${x0 + bw},${yb - h + r} V${yb} Z`;
    };

    body = (
      <svg width={width} height={height} role="img" aria-label="주간 막대 차트">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'} strokeWidth={1} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {data.map((d, i) => (
          <g key={i}>
            {d.value > 0 && <path d={bar(i, d.value)} fill="var(--accent)" opacity={hover === null || hover === i ? 1 : 0.55} />}
            {i === last && d.value > 0 && hover === null && (
              <text className="end" x={cx(i)} y={y(d.value) - 6} textAnchor="middle">
                {fmt(d.value, 0)}
              </text>
            )}
            {(data.length <= 8 || i % 2 === last % 2) && (
              <text x={cx(i)} y={height - 6} textAnchor="middle">
                {d.label}
              </text>
            )}
            <rect
              x={pad.l + slot * i}
              y={pad.t}
              width={slot}
              height={ih}
              fill="transparent"
              tabIndex={0}
              aria-label={d.tip}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              style={{ outline: 'none' }}
            />
          </g>
        ))}
      </svg>
    );
    if (hover !== null) {
      const d = data[hover]!;
      tip = (
        <div className="tip" style={{ left: clamp(cx(hover), 70, width - 70), top: y(d.value) - 8 }}>
          <b>
            {fmt(d.value, 0)}
            {unit}
          </b>{' '}
          · {d.tip}
        </div>
      );
    }
  }
  return (
    <div className="chart" ref={ref} style={{ height }}>
      {body}
      {tip}
    </div>
  );
}

/**
 * 이름 · 막대 · 수치 한 줄. 연한 띠가 권장(정상) 범위, 진한 막대가 내 값이다.
 */
export function MeterRow({ name, value, max, band, figure, note, tip }: { name: string; value: number; max: number; band?: [number, number]; figure: ReactNode; note?: ReactNode; tip?: string }) {
  const pct = (v: number) => `${clamp((v / max) * 100, 0, 100)}%`;
  return (
    <div className="meter-row" data-tip={tip} tabIndex={tip ? 0 : undefined}>
      <span className="name">{name}</span>
      <div className="meter" aria-hidden>
        {band && <span className="band" style={{ left: pct(band[0]), width: `${clamp(((band[1] - band[0]) / max) * 100, 0, 100 - clamp((band[0] / max) * 100, 0, 100))}%` }} />}
        <span className="fill" style={{ width: pct(value) }} />
      </div>
      <span className="fig">
        {figure}
        {note}
      </span>
    </div>
  );
}

/**
 * 분포 위의 내 위치. 가로축은 평균 ±3 표준편차, 연한 띠는 평균 ±1 표준편차.
 */
export function DistStrip({ value, mean, sd }: { value: number; mean: number; sd: number }) {
  const lo = mean - 3 * sd;
  const span = 6 * sd;
  const pos = (v: number) => `${clamp(((v - lo) / span) * 100, 1.5, 98.5)}%`;
  return (
    <div className="strip" aria-hidden>
      <span className="track" />
      <span className="band" style={{ left: pos(mean - sd), width: `${(2 * sd * 100) / span}%` }} />
      <span className="mean" style={{ left: pos(mean) }} />
      <span className="you" style={{ left: pos(value) }} />
    </div>
  );
}
