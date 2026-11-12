import { Icon, Logo } from './components/ui';
import { useRoute, type Route } from './lib/router';
import { useStore } from './lib/store';
import Compare from './pages/Compare';
import Guide from './pages/Guide';
import Home from './pages/Home';
import InBody from './pages/InBody';
import Log from './pages/Log';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Routine from './pages/Routine';
import Settings from './pages/Settings';

const TABS: { route: Route; label: string; icon: 'home' | 'body' | 'routine' | 'log' | 'guide' | 'compare' }[] = [
  { route: 'home', label: '홈', icon: 'home' },
  { route: 'inbody', label: '인바디', icon: 'body' },
  { route: 'routine', label: '루틴', icon: 'routine' },
  { route: 'log', label: '기록', icon: 'log' },
  { route: 'guide', label: '가이드', icon: 'guide' },
  { route: 'compare', label: '비교', icon: 'compare' },
];

const PAGES: Record<Route, React.ComponentType> = { home: Home, inbody: InBody, routine: Routine, log: Log, guide: Guide, compare: Compare, settings: Settings };

export default function App() {
  const { account, data } = useStore();
  const route = useRoute();

  if (!account) return <Login />;
  if (!data.profile) return <Onboarding />;

  const Page = PAGES[route];
  const initial = account.name.trim().charAt(0).toUpperCase() || 'M';

  return (
    <div className="shell">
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
      <main className="main">
        <Page />
      </main>
    </div>
  );
}
