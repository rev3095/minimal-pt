import { useState } from 'react';
import { ProfileForm } from '../components/ProfileForm';
import { Card } from '../components/ui';
import { googleSignOut } from '../lib/auth';
import { isoDate } from '../lib/format';
import { go } from '../lib/router';
import { actions, useStore } from '../lib/store';

export default function Settings() {
  const { account, data } = useStore();
  const [saved, setSaved] = useState(false);
  if (!account) return null;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), account: { name: account.name, provider: account.provider }, data }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `minimal-pt-${isoDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>설정</h1>
          <p>
            {account.name}
            {account.email ? ` · ${account.email}` : ''} · {account.provider === 'google' ? 'Google 계정' : '이 기기 전용 프로필'}
          </p>
        </div>
      </div>

      <div className="cols">
        <Card title="기본 정보" sub="바꾸면 분석·추천·평가 기준이 함께 바뀝니다">
          <ProfileForm
            key={JSON.stringify(data.profile)}
            initial={data.profile}
            submitLabel={saved ? '저장되었습니다' : '저장'}
            onSubmit={(p) => {
              actions.setProfile(p);
              setSaved(true);
              setTimeout(() => setSaved(false), 1800);
            }}
          />
        </Card>

        <div className="stack">
          <Card title="데이터" sub={`인바디 ${data.inbody.length}건 · 운동 기록 ${data.logs.length}건 · 이 기기에만 저장됨`}>
            <div className="stack" style={{ gap: 8 }}>
              <button className="btn block" onClick={exportJson}>
                내 데이터 내보내기 (JSON)
              </button>
              <button
                className="btn block danger"
                onClick={() => {
                  if (confirm('프로필·인바디·루틴·운동 기록을 모두 지울까요? 되돌릴 수 없습니다.')) actions.resetData();
                }}
              >
                모든 데이터 지우기
              </button>
            </div>
          </Card>

          <Card title="계정">
            <button
              className="btn block"
              onClick={() => {
                if (account.provider === 'google') googleSignOut();
                go('home'); // 다음 로그인은 홈에서 시작
                actions.signOut();
              }}
            >
              로그아웃
            </button>
            <p className="tiny muted" style={{ marginTop: 8 }}>
              로그아웃해도 기록은 이 기기에 남아, 같은 이름(또는 같은 Google 계정)으로 다시 들어오면 이어집니다.
            </p>
          </Card>

          <Card title="앱으로 설치">
            <p className="small dim">
              휴대폰 브라우저 메뉴에서 <b>홈 화면에 추가</b>(iOS Safari: 공유 → 홈 화면에 추가)를 누르면 앱처럼 전체 화면으로 열립니다.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
