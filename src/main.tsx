import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { actions } from './lib/store';
import './styles.css';

// ?demo=1 로 열면 샘플 데이터로 바로 들어간다 (시연·확인용)
const params = new URLSearchParams(location.search);
if (params.get('demo') === '1') {
  actions.signInDemo();
  history.replaceState(null, '', location.pathname + location.hash);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
