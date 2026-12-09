import { Suspense, lazy, useEffect, useRef } from 'react';
import { DialogHost } from './components/Dialog';
import { Icon, Logo } from './components/ui';
import { useRoute, type Route } from './lib/router';
import { useStore } from './lib/store';
import Compare from './pages/Compare';
import Diet from './pages/Diet';
import Guide from './pages/Guide';
import Home from './pages/Home';
import InBody from './pages/InBody';
import Log from './pages/Log';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Routine from './pages/Routine';
import Settings from './pages/Settings';
// 운동 백과는 데이터가 커서 열 때 불러온다(서비스 워커가 미리 캐시하므로 오프라인에서도 열림)
const Wiki = lazy(() => import('./pages/Wiki'));
// 운동 현황은 소모 칼로리에 백과의 종목 데이터를 쓰므로 함께 나중에 불러온다
const Stats = lazy(() => import('./pages/Stats'));
// 4주 사이클은 프로그램 데이터가 커서 열 때 불러온다
const Cycle = lazy(() => import('./pages/Cycle'));
const Day = lazy(() => import('./pages/Day'));

const TABS: { route: Route; label: string; icon: 'home' | 'body' | 'routine' | 'log' | 'wiki' | 'guide' | 'compare' }[] = [
  { route: 'home', label: '홈', icon: 'home' },
  { route: 'inbody', label: '인바디', icon: 'body' },
  { route: 'routine', label: '루틴', icon: 'routine' },
  { route: 'log', label: '기록', icon: 'log' },
  { route: 'wiki', label: '백과', icon: 'wiki' },
  { route: 'guide', label: '가이드', icon: 'guide' },
  { route: 'compare', label: '비교', icon: 'compare' },
];

const PAGES: Record<Route, React.ComponentType> = { home: Home, inbody: InBody, routine: Routine, log: Log, guide: Guide, compare: Compare, settings: Settings, wiki: Wiki, diet: Diet, stats: Stats, cycle: Cycle, day: Day };
const TITLE: Record<Route, string> = { home: '홈', inbody: '인바디', routine: '루틴', log: '기록', guide: '가이드', compare: '비교', settings: '설정', wiki: '운동 백과', diet: '식단 기록', stats: '운동 현황', cycle: '4주 사이클', day: '오늘 하루' };

/**
 * 화면이 바뀌면 브라우저 탭 제목을 바꾸고, 키보드·화면 낭독기 사용자를 위해 새 화면의 제목(h1)으로 초점을 옮긴다.
 * 처음 열 때는 초점을 옮기지 않는다.
 */
function useRouteFocus(route: Route, ready: boolean) {
  const first = useRef(true);
  useEffect(() => {
    document.title = ready ? `${TITLE[route]} · Minimal PT` : 'Minimal PT';
    if (!ready) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (!h1) return;
    h1.setAttribute('tabindex', '-1');
    h1.focus({ preventScroll: true });
  }, [route, ready]);
}

export default function App() {
  const { account, data } = useStore();
  const route = useRoute();
  useRouteFocus(route, !!account && !!data.profile);

  if (!account) return <Login />;
  if (!data.profile) return <Onboarding />;

  const Page = PAGES[route];
  const initial = account.name.trim().charAt(0).toUpperCase() || 'M';

  return (
    <div className="shell">
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          // 해시 라우팅과 겹치지 않게 주소는 바꾸지 않고 초점만 옮긴다
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        본문으로 건너뛰기
      </a>
      <header className="topbar">
        <a className="brand" href="#/home">
          <Logo className="brand-mark" />
          Minimal PT
        </a>
        <a className="avatar" href="#/settings" aria-label="설정">
          {account.picture ? <img src={account.picture} alt="" referrerPolicy="no-referrer" /> : initial}
        </a>
      </header>
      <nav className="tabbar" aria-label="주요 메뉴">
        <a className="brand desktop-only" href="#/home">
          <Logo className="brand-mark" />
          Minimal PT
        </a>
        {TABS.map((t) => (
          <a key={t.route} className="tab" href={`#/${t.route}`} aria-current={route === t.route ? 'page' : undefined}>
            <Icon name={t.icon} />
            {t.label}
          </a>
        ))}
        <a className="tab push desktop-only" href="#/settings" aria-current={route === 'settings' ? 'page' : undefined}>
          <Icon name="settings" />
          설정
        </a>
      </nav>
      <main className="main" id="main" tabIndex={-1}>
        <Suspense fallback={<p className="small dim">불러오는 중…</p>}>
          {/* 화면이 바뀔 때마다 살짝 떠오르며 나타난다 */}
          <div className="page" key={route}>
            <Page />
          </div>
        </Suspense>
      </main>
      <DialogHost />
    </div>
  );
}
