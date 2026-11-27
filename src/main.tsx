import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { isNativeApp } from './lib/platform';
import { listenReminderTap } from './lib/reminders';
import { go, initNavigation } from './lib/router';
import { actions } from './lib/store';
import './styles.css';

// claude.ai 아티팩트로 게시한 빌드(VITE_ARTIFACT=1): 그 화면은 확인 창(confirm)을 막아 항상 거절되므로, 확인을 받은 것으로 친다
const ARTIFACT = import.meta.env.VITE_ARTIFACT === '1';
if (ARTIFACT) window.confirm = () => true;

// ?demo=1 로 열면 샘플 데이터로 바로 들어간다 (시연·확인용)
const params = new URLSearchParams(location.search);
if (params.get('demo') === '1') {
  actions.signInDemo();
  history.replaceState(null, '', location.pathname + location.hash);
}

initNavigation();

// 운동 알림을 누르고 들어오면 기록 화면으로
listenReminderTap(() => go('log')).catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// 앱은 파일을 이미 기기에 담고 있으므로 서비스 워커(오프라인 캐시)는 웹에서만 쓴다.
if (import.meta.env.PROD && !isNativeApp && !ARTIFACT && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
