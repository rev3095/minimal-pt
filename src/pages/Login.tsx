import { useEffect, useRef, useState } from 'react';
import { Logo } from '../components/ui';
import { googleEnabled, localAccount, mountGoogleButton } from '../lib/auth';
import { isNativeApp } from '../lib/platform';
import { actions } from '../lib/store';

export default function Login() {
  const [name, setName] = useState('');
  const [googleError, setGoogleError] = useState('');
  const googleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!googleEnabled || !googleRef.current) return;
    mountGoogleButton(googleRef.current, actions.signIn).catch((e: Error) => setGoogleError(e.message));
  }, []);

  return (
    <div className="center">
      <div>
        <Logo className="logo-lg" />
        <div>
          <h1 style={{ fontSize: 28, letterSpacing: '-0.03em' }}>Minimal PT</h1>
          <p className="dim" style={{ marginTop: 6 }}>
            인바디 수치만 넣으면, 지금 몸에 맞는 루틴을 고르고 평가하고 또래와 비교해 드립니다.
          </p>
        </div>

        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) actions.signIn(localAccount(name));
          }}
        >
          <label className="field">
            <span>이름 또는 닉네임</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 민수" maxLength={20} autoComplete="nickname" />
          </label>
          <button className="btn primary block" type="submit" disabled={!name.trim()}>
            이 기기에서 시작하기
          </button>
        </form>

        <div className="divider">또는</div>

        {googleEnabled ? (
          <div className="stack" style={{ alignItems: 'center' }}>
            <div ref={googleRef} />
            {googleError && <div className="notice error">{googleError}</div>}
          </div>
        ) : (
          <button className="btn block" type="button" disabled title="VITE_GOOGLE_CLIENT_ID 설정 후 활성화됩니다">
            {isNativeApp ? 'Google 로그인은 앱에서 준비 중입니다' : 'Google 계정으로 계속 (설정 필요)'}
          </button>
        )}
        <button className="btn ghost block" type="button" onClick={actions.signInDemo}>
          샘플 데이터로 둘러보기
        </button>

        <p className="tiny muted">임시 버전입니다. 모든 기록은 {isNativeApp ? '이 기기' : '이 기기의 브라우저'}에만 저장되며 서버로 전송되지 않습니다.</p>
      </div>
    </div>
  );
}
