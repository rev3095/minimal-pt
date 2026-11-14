import { alternativesFor, guideOf } from '../lib/guides';

/** 종목 자세 요령: 준비·동작·흔한 실수와 대체 종목. 접힌 상태로 시작한다. */
export function HowTo({ exerciseId, homeOnly = false, open = false, label = '자세 요령' }: { exerciseId: string; homeOnly?: boolean; open?: boolean; label?: string }) {
  const g = guideOf(exerciseId);
  if (!g) return null;
  const alts = alternativesFor(exerciseId, homeOnly);
  return (
    <details className="howto" open={open}>
      <summary className="small">{label}</summary>
      <div className="stack small" style={{ gap: 8, marginTop: 8 }}>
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
            {g.cues.map((s, i) => (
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
