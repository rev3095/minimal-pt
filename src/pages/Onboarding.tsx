import { ProfileForm } from '../components/ProfileForm';
import { go } from '../lib/router';
import { actions, useStore } from '../lib/store';

export default function Onboarding() {
  const { account } = useStore();
  return (
    <div className="center">
      <div>
        <div>
          <p className="muted small">1 / 2 · 기본 정보</p>
          <h1 style={{ fontSize: 24, letterSpacing: '-0.02em', marginTop: 4 }}>{account?.name}님, 기본 정보를 알려주세요</h1>
          <p className="dim small" style={{ marginTop: 6 }}>
            표준 체성분 계산과 프로그램 추천에 쓰입니다. 나중에 설정에서 바꿀 수 있습니다.
          </p>
        </div>
        <ProfileForm
          initial={null}
          submitLabel="다음: 인바디 입력"
          onSubmit={(p) => {
            actions.setProfile(p);
            go('inbody');
          }}
        />
        <button className="btn ghost block" type="button" onClick={actions.signOut}>
          다른 계정으로 시작
        </button>
      </div>
    </div>
  );
}
