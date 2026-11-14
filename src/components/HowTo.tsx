import { alternativesFor, guideOf } from '../lib/guides';

/** 종목 자세 요령: 준비·동작·흔한 실수와 대체 종목. 접힌 상태로 시작한다.
 *  keyPoint: 동작의 첫 요령(가장 중요한 한 가지)을 ★ 핵심으로 따로 강조한다(가이드 › 운동 방법). */
export function HowTo({
  exerciseId,
  homeOnly = false,
  open = false,
  label = '자세 요령',
  keyPoint = false,
}: {
  exerciseId: string;
  homeOnly?: boolean;
  open?: boolean;
  label?: string;
  keyPoint?: boolean;
}) {
  const g = guideOf(exerciseId);
  if (!g) return null;
  const alts = alternativesFor(exerciseId, homeOnly);
  const [key, ...restCues] = g.cues;
  const cues = keyPoint && key ? restCues : g.cues;
  return (
    <details className="howto" open={open}>
      <summary className="small">{label}</summary>
      <div className="stack small" style={{ gap: 8, marginTop: 8 }}>
        {keyPoint && key && (
          <p className="key-point">
            <span className="key-point-label">
              <span aria-hidden>★</span> 핵심
            </span>
            {key}
          </p>
        )}
        <div>
          <div className="tiny muted">준비</div>
          <ul className="bullets">
            {g.setup.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="tiny muted">동작</div>
          <ul className="bullets">
            {cues.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="tiny muted">이렇게 하지 마세요</div>
          <ul className="bullets">
            {g.mistakes.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        {alts.length > 0 && <div className="tiny dim">대체 종목: {alts.map((a) => a.name).join(', ')}</div>}
        <a className="tiny" href={`#/wiki?ex=${exerciseId}`}>
          운동 백과에서 그림·자극 지점·처방 보기
        </a>
      </div>
    </details>
  );
}
