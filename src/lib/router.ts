import { useSyncExternalStore } from 'react';

export type Route = 'home' | 'inbody' | 'routine' | 'log' | 'guide' | 'compare' | 'settings' | 'wiki' | 'diet' | 'stats' | 'cycle' | 'day' | 'custom';
const ROUTES: Route[] = ['home', 'inbody', 'routine', 'log', 'guide', 'compare', 'settings', 'wiki', 'diet', 'stats', 'cycle', 'day', 'custom'];

const read = (): Route => {
  const name = location.hash.replace(/^#\/?/, '').split('?')[0];
  return ROUTES.find((r) => r === name) ?? 'home';
};

export function useRoute(): Route {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('hashchange', cb);
      return () => window.removeEventListener('hashchange', cb);
    },
    read,
  );
}

export function go(route: Route) {
  location.hash = `/${route}`;
  window.scrollTo(0, 0);
}

// ───────── 뒤로가기와 스크롤 위치 ─────────
// 새 화면으로 가면 맨 위에서 시작하고, 뒤로(앞으로) 돌아오면 보던 자리로 돌아온다.
// 앱 안에서 이동한 횟수를 세어, 돌아갈 화면이 없을 때의 '뒤로'는 정해 둔 화면으로 보낸다.

const seen = new Map<string, number>();
let current = typeof location === 'undefined' ? '' : location.hash;
let popping = false;
let depth = 0;

/** 뒤로/앞으로 이동 직후인지(그때는 화면이 스스로 맨 위로 올리지 않는다) */
export const isRestoring = () => popping;

function restore(y: number) {
  // 화면이 그려진 뒤에 맞춘다. 늦게 불러오는 내용(3D·목록) 때문에 한 번 더 맞춘다
  const apply = () => window.scrollTo(0, y);
  requestAnimationFrame(() => requestAnimationFrame(apply));
  if (y > 0) setTimeout(apply, 260);
}

export function initNavigation() {
  if (typeof window === 'undefined') return;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('popstate', () => {
    popping = true;
    // 주소가 그대로인 뒤로가기(대화상자 닫기)는 화면 이동이 아니다
    setTimeout(() => {
      if (location.hash === current) popping = false;
    }, 0);
  });
  window.addEventListener('hashchange', () => {
    seen.set(current, window.scrollY);
    const back = popping;
    current = location.hash;
    if (back) {
      depth = Math.max(0, depth - 1);
      restore(seen.get(current) ?? 0);
    } else {
      depth += 1;
      restore(0);
    }
    setTimeout(() => {
      popping = false;
    }, 320);
  });
}

/** 한 화면 뒤로. 앱 안에서 온 길이 없으면(주소로 바로 들어온 경우) fallback 으로 간다 */
export function goBack(fallback: string) {
  if (depth > 0) history.back();
  else location.hash = fallback;
}
