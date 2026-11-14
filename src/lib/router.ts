import { useSyncExternalStore } from 'react';

export type Route = 'home' | 'inbody' | 'routine' | 'log' | 'guide' | 'compare' | 'settings' | 'wiki' | 'diet';
const ROUTES: Route[] = ['home', 'inbody', 'routine', 'log', 'guide', 'compare', 'settings', 'wiki', 'diet'];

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
