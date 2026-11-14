// 자세 그림(흑백 SVG). 계산은 lib/figure.ts. 검은 타원 = 주동근, 회색 타원 = 협응근.
import { anchorPoint, bounds, dir, markEllipses, skeleton, type Limb, type Pose, type Prop, type Skeleton } from '../lib/figure';
import type { Muscle } from '../lib/types';

const P = (q: number[]) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`;

/** 윤곽선이 있는 굵은 마디(바깥 검정 + 안쪽 배경색) */
function Capsule({ limb, far }: { limb: Limb; far?: boolean }) {
  return (
    <g className={far ? 'fig-far' : undefined}>
      {limb.segs.map((g, i) => (
        <line key={`o${i}`} x1={g.a[0]} y1={g.a[1]} x2={g.b[0]} y2={g.b[1]} className="fig-out" strokeWidth={g.w} />
      ))}
      {limb.segs.map((g, i) => (
        <line key={`i${i}`} x1={g.a[0]} y1={g.a[1]} x2={g.b[0]} y2={g.b[1]} className="fig-in" strokeWidth={g.w - 3} />
      ))}
    </g>
  );
}

function PropShape({ p, s, front }: { p: Prop; s: Skeleton; front: boolean }) {
  const isFront = p.k === 'barbell' || p.k === 'dumbbell' || p.k === 'kettlebell' || p.k === 'plate' || p.k === 'pad' || p.k === 'bar';
  if (isFront !== front) return null;
  switch (p.k) {
    case 'bench':
      return (
        <g className="fig-prop">
          <rect x={p.x} y={p.y} width={p.w} height={5} rx={2} />
          <line x1={p.x + 6} y1={p.y + 5} x2={p.x + 6} y2={0} />
          <line x1={p.x + p.w - 6} y1={p.y + 5} x2={p.x + p.w - 6} y2={0} />
        </g>
      );
    case 'incline': {
      const d = dir(p.angle);
      return <line className="fig-prop thick" x1={p.at[0]} y1={p.at[1]} x2={p.at[0] + d[0] * p.len} y2={p.at[1] + d[1] * p.len} />;
    }
    case 'cable': {
      const a = anchorPoint(s, p.from);
      return (
        <g className="fig-prop">
          <line x1={a[0]} y1={a[1]} x2={p.to[0]} y2={p.to[1]} className="thin" />
          <circle cx={p.to[0]} cy={p.to[1]} r={4} />
        </g>
      );
    }
    case 'wall':
      return <line className="fig-prop thick" x1={p.x} y1={0} x2={p.x} y2={-200} />;
    case 'post': {
      const q = anchorPoint(s, p.at);
      const x = q[0] + (p.dx ?? 0);
      return (
        <g className="fig-prop">
          <line x1={x} y1={0} x2={x} y2={q[1]} className="thick" />
          <line x1={x} y1={q[1]} x2={q[0]} y2={q[1]} />
        </g>
      );
    }
    case 'platform': {
      const q = anchorPoint(s, p.at);
      const d = dir(p.angle);
      const cx = q[0] + (p.dx ?? 0);
      const cy = q[1] + (p.dy ?? 0);
      return <line className="fig-prop thick" x1={cx - (d[0] * p.len) / 2} y1={cy - (d[1] * p.len) / 2} x2={cx + (d[0] * p.len) / 2} y2={cy + (d[1] * p.len) / 2} />;
    }
    case 'line':
      return <line className="fig-prop thick" x1={p.from[0]} y1={p.from[1]} x2={p.to[0]} y2={p.to[1]} />;
    default: {
      const q = anchorPoint(s, p.at);
      const x = q[0] + (p.dx ?? 0);
      const y = q[1] + (p.dy ?? 0);
      if (p.k === 'barbell' && s.front) {
        const a = s.arm.pts[2];
        const b = s.arm2!.pts[2];
        const dy = p.dy ?? 0;
        const l = Math.min(a[0], b[0]) - 26;
        const r = Math.max(a[0], b[0]) + 26;
        return (
          <g className="fig-gear">
            <line x1={l} y1={a[1] + dy} x2={r} y2={b[1] + dy} className="thin" />
            <rect x={l - 4} y={a[1] + dy - 13} width={7} height={26} rx={2} />
            <rect x={r - 3} y={b[1] + dy - 13} width={7} height={26} rx={2} />
          </g>
        );
      }
      if (p.k === 'barbell') return <g className="fig-gear"><circle cx={x} cy={y} r={14} /><circle cx={x} cy={y} r={2.5} className="hole" /></g>;
      if (p.k === 'plate') return <g className="fig-gear"><circle cx={x} cy={y} r={11} /><circle cx={x} cy={y} r={2.5} className="hole" /></g>;
      if (p.k === 'dumbbell') return <g className="fig-gear"><rect x={x - 7} y={y - 5} width={14} height={10} rx={3} /></g>;
      if (p.k === 'kettlebell') return <g className="fig-gear"><circle cx={x} cy={y + 7} r={7} /><line x1={x} y1={y} x2={x} y2={y + 3} className="thin" /></g>;
      if (p.k === 'pad') return <g className="fig-gear"><circle cx={x} cy={y} r={5.5} /></g>;
      // bar
      return <g className="fig-gear"><circle cx={x} cy={y} r={3} /></g>;
    }
  }
}

function Body({ pose, primary, secondary, box }: { pose: Pose; primary: Muscle; secondary: Muscle[]; box: ReturnType<typeof bounds> }) {
  const s = skeleton(pose);
  const props = pose.props ?? [];
  return (
    <>
      <line className="fig-floor" x1={box.x} y1={1.5} x2={box.x + box.w} y2={1.5} />
      {props.map((p, i) => (
        <PropShape key={i} p={p} s={s} front={false} />
      ))}
      {s.arm2 && <Capsule limb={s.arm2} far={!s.front} />}
      {s.leg2 && <Capsule limb={s.leg2} far={!s.front} />}
      <Capsule limb={{ pts: [], segs: [s.torsoSeg] }} />
      <line className="fig-out" x1={s.neck[0]} y1={s.neck[1]} x2={s.headC[0]} y2={s.headC[1]} strokeWidth={8} />
      <circle className="fig-head" cx={s.headC[0]} cy={s.headC[1]} r={9} />
      <Capsule limb={s.leg} />
      <Capsule limb={s.arm} />
      {secondary.flatMap((m) =>
        markEllipses(s, m).map((e, i) => <ellipse key={`${m}${i}`} className="fig-mark2" cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} transform={`rotate(${e.rot.toFixed(1)} ${P([e.cx, e.cy])})`} />),
      )}
      {markEllipses(s, primary).map((e, i) => (
        <ellipse key={`p${i}`} className="fig-mark" cx={e.cx} cy={e.cy} rx={e.rx} ry={e.ry} transform={`rotate(${e.rot.toFixed(1)} ${P([e.cx, e.cy])})`} />
      ))}
      {props.map((p, i) => (
        <PropShape key={`f${i}`} p={p} s={s} front />
      ))}
    </>
  );
}

/** 한 종목의 자세들을 같은 축척으로 나란히 그린다 */
export function PoseStrip({ poses, primary, secondary, name, compact = false }: { poses: Pose[]; primary: Muscle; secondary: Muscle[]; name: string; compact?: boolean }) {
  const box = bounds(poses);
  const shown = compact ? poses.slice(0, 1) : poses;
  return (
    <div className={`fig-strip${compact ? ' compact' : ''}`}>
      {shown.map((p, i) => (
        <figure key={i} className="fig">
          <svg viewBox={`${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`} role="img" aria-label={`${name} ${i + 1}단계: ${p.label}`}>
            <Body pose={p} primary={primary} secondary={secondary} box={box} />
          </svg>
          {!compact && (
            <figcaption className="tiny">
              <b>{i + 1}</b> {p.label}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}

export function FigureLegend() {
  return (
    <div className="fig-legend tiny dim" aria-hidden>
      <span>
        <i className="fig-sw is-main" /> 주동근
      </span>
      <span>
        <i className="fig-sw is-syn" /> 협응근
      </span>
      <span>
        <i className="fig-sw is-far" /> 먼 쪽 팔·다리
      </span>
    </div>
  );
}
