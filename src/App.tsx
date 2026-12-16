import { Suspense, lazy, useEffect, useRef } from 'react';
import { DialogHost } from './components/Dialog';
import { Icon, Logo } from './components/ui';
import { useRoute, type Route } from './lib/router';
import { useStore } from './lib/store';
import Home from './pages/Home';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
// 홈·로그인·첫 설정만 첫 묶음에 넣고, 나머지 화면은 열 때 불러온다(첫 화면 뒤 한가할 때 미리 받아 둔다)
const loaders = {
  inbody: () => import('./pages/InBody'),
  routine: () => import('./pages/Routine'),
  log: () => import('./pages/Log'),
  guide: () => import('./pages/Guide'),
  compare: () => import('./pages/Compare'),
  settings: () => import('./pages/Settings'),
  diet: () => import('./pages/Diet'),
};
const InBody = lazy(loaders.inbody);
const Routine = lazy(loaders.routine);
const Log = lazy(loaders.log);
const Guide = lazy(loaders.guide);
const Compare = lazy(loaders.compare);
const Settings = lazy(loaders.settings);
const Diet = lazy(loaders.diet);
// 운동 백과는 데이터가 커서 열 때 불러온다(서비스 워커가 미리 캐시하므로 오프라인에서도 열림)
const Wiki = lazy(() => import('./pages/Wiki'));
// 운동 현황은 소모 칼로리에 백과의 종목 데이터를 쓰므로 함께 나중에 불러온다
const Stats = lazy(() => import('./pages/Stats'));
// 4주 사이클은 프로그램 데이터가 커서 열 때 불러온다
const Cycle = lazy(() => import('./pages/Cycle'));
const Day = lazy(() => import('./pages/Day'));
// 맞춤 루틴은 지낼 곳 자료가 커서 열 때 불러온다
const Custom = lazy(() => import('./pages/Custom'));

const TABS: { route: Route; label: string; icon: 'home' | 'body' | 'routine' | 'log' | 'wiki' | 'guide' | 'compare' }[] = [
  { route: 'home', label: '홈', icon: 'home' },
  { route: 'inbody', label: '인바디', icon: 'body' },
  { route: 'routine', label: '루틴', icon: 'routine' },
  { route: 'log', label: '기록', icon: 'log' },
  { route: 'wiki', label: '백과', icon: 'wiki' },
  { route: 'guide', label: '가이드', icon: 'guide' },
  { route: 'compare', label: '비교', icon: 'compare' },
];

const PAGES: Record<Route, React.ComponentType> = { home: Home, inbody: InBody, routine: Routine, log: Log, guide: Guide, compare: Compare, settings: Settings, wiki: Wiki, diet: Diet, stats: Stats, cycle: Cycle, day: Day, custom: Custom };
const TITLE: Record<Route, string> = { home: '홈', inbody: '인바디', routine: '루틴', log: '기록', guide: '가이드', compare: '비교', settings: '설정', wiki: '운동 백과', diet: '식단 기록', stats: '운동 현황', cycle: '4주 사이클', day: '오늘 하루', custom: '맞춤 루틴' };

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
    // 나중에 불러오는 화면은 제목이 조금 늦게 나타나고, 그동안 앞 화면이 숨은 채 남아 있으므로 지금 화면의 제목만 잠깐(최대 3초) 기다린다
    let timer = 0;
    let tries = 0;
    const focus = () => {
      const h1 = document.querySelector<HTMLElement>(`main .page[data-route="${route}"] h1`);
      if (h1) {
        h1.setAttribute('tabindex', '-1');
        h1.focus({ preventScroll: true });
      } else if (tries++ < 60) timer = window.setTimeout(focus, 50);
    };
    focus();
    return () => window.clearTimeout(timer);
  }, [route, ready]);
}

/** 첫 화면을 그린 뒤 한가할 때 다른 화면 묶음을 미리 받아 두어, 탭을 눌렀을 때 기다리지 않게 한다 */
function usePrefetchPages(ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const run = () => Object.values(loaders).forEach((load) => void load().catch(() => {}));
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run, { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(run, 1500);
    return () => window.clearTimeout(id);
  }, [ready]);
}

export default function App() {
  const { account, data } = useStore();
  const route = useRoute();
  useRouteFocus(route, !!account && !!data.profile);
  usePrefetchPages(!!account && !!data.profile);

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
          <div className="page" key={route} data-route={route}>
            <Page />
          </div>
        </Suspense>
      </main>
      <DialogHost />
    </div>
  );
}
