import { useState } from 'react';
import { ProfileForm } from '../components/ProfileForm';
import { Card } from '../components/ui';
import { googleSignOut } from '../lib/auth';
import { isoDate } from '../lib/format';
import { go } from '../lib/router';
import { actions, getState, useStore } from '../lib/store';
import { backupJson, mergeData, parseBackup, type ParsedBackup } from '../lib/backup';
import { saveTextFile } from '../lib/fileSave';
import { isNativeApp } from '../lib/platform';

/** 백업 파일 가져오기: 파일을 고르면 내용을 먼저 보여 주고, 합치기/덮어쓰기를 고른다. */
function ImportBackup() {
  const [parsed, setParsed] = useState<ParsedBackup | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const pick = async (file: File | undefined) => {
    setError('');
    setDone('');
    setParsed(null);
    if (!file) return;
    try {
      setParsed(parseBackup(await file.text()));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const apply = (mode: 'merge' | 'replace') => {
    if (!parsed) return;
    if (mode === 'replace' && !confirm('지금 기기의 프로필·인바디·루틴·운동 기록을 백업 파일 내용으로 바꿀까요? 지금 데이터는 사라집니다.')) return;
    actions.importData(mode === 'merge' ? mergeData(getState().data, parsed.data) : parsed.data);
    setParsed(null);
    setDone(mode === 'merge' ? '백업을 지금 기록에 합쳤습니다.' : '백업으로 복원했습니다.');
  };

  const s = parsed?.summary;
  return (
    <>
      <label className="btn block" style={{ cursor: 'pointer' }}>
        백업 파일 가져오기
        <input type="file" accept="application/json,.json" hidden onChange={(e) => pick(e.target.files?.[0]).finally(() => (e.target.value = ''))} />
      </label>
      {error && <div className="notice error">{error}</div>}
      {done && <div className="notice">{done}</div>}
      {s && (
        <div className="stack small" style={{ gap: 8 }}>
          <p className="dim">
            {s.exportedAt ? `${s.exportedAt.slice(0, 10)}에 내보낸 파일 · ` : ''}인바디 {s.inbody}건 · 운동 기록 {s.logs}건{s.hasProfile ? ' · 프로필' : ''}
            {s.hasRoutine ? ' · 루틴' : ''}
          </p>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn grow" onClick={() => apply('merge')}>
              지금 기록에 합치기
            </button>
            <button className="btn grow danger" onClick={() => apply('replace')}>
              덮어쓰기
            </button>
          </div>
          <p className="tiny muted">합치기는 겹치지 않는 인바디·운동 기록만 더하고, 프로필·루틴은 지금 것을 유지합니다.</p>
        </div>
      )}
    </>
  );
}

export default function Settings() {
  const { account, data } = useStore();
  const [saved, setSaved] = useState(false);
  if (!account) return null;

  const exportJson = () => {
    saveTextFile(`minimal-pt-${isoDate()}.json`, backupJson({ name: account.name, provider: account.provider }, data)).catch((e: Error) => {
      // 공유 시트를 닫은 경우도 여기로 온다. 그때는 알릴 필요가 없다.
      if (!/cancel/i.test(e.message)) alert(`내보내기에 실패했습니다: ${e.message}`);
    });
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
              <ImportBackup />
            </div>
          </Card>
          <Card title="데이터 지우기">
            <div className="stack" style={{ gap: 8 }}>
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

          {!isNativeApp && (
            <Card title="앱으로 설치">
              <p className="small dim">
                휴대폰 브라우저 메뉴에서 <b>홈 화면에 추가</b>(iOS Safari: 공유 → 홈 화면에 추가)를 누르면 앱처럼 전체 화면으로 열립니다.
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
