// 로그인. 임시 버전은 로컬 프로필이 기본이고, VITE_GOOGLE_CLIENT_ID 가 있으면 구글 로그인 버튼이 켜진다.
//
// 주의: 지금은 구글이 준 ID 토큰을 브라우저에서 풀어 "누구인지"만 확인한다. 데이터가 이 기기에만
// 저장되는 동안은 충분하지만, 서버에 저장하기 시작하면 토큰을 반드시 서버에서 검증해야 한다.
import { isNativeApp } from './platform';
import type { Account } from './types';

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';
// 구글 웹 로그인(GIS)은 앱 웹뷰에서 막히므로 앱에서는 끈다. 앱용 구글 로그인은 네이티브 플러그인이 필요하다.
export const googleEnabled = GOOGLE_CLIENT_ID.length > 0 && !isNativeApp;

export function localAccount(name: string): Account {
  const clean = name.trim();
  return { id: `local:${clean.toLowerCase()}`, name: clean, provider: 'local' };
}

interface GoogleIdApi {
  initialize(opts: { client_id: string; callback: (res: { credential: string }) => void; auto_select?: boolean }): void;
  renderButton(el: HTMLElement, opts: Record<string, unknown>): void;
  disableAutoSelect(): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('구글 로그인 스크립트를 불러오지 못했습니다.'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

function decodeJwtPayload(token: string): Record<string, unknown> {
  const part = token.split('.')[1] ?? '';
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

/** 지정한 요소 안에 구글 로그인 버튼을 그린다. 로그인되면 onAccount 가 불린다. */
export async function mountGoogleButton(el: HTMLElement, onAccount: (a: Account) => void): Promise<void> {
  await loadGoogleScript();
  const api = window.google?.accounts.id;
  if (!api) throw new Error('구글 로그인을 초기화하지 못했습니다.');
  api.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: ({ credential }) => {
      const p = decodeJwtPayload(credential);
      const sub = String(p.sub ?? '');
      if (!sub) return;
      onAccount({
        id: `google:${sub}`,
        name: String(p.name ?? p.email ?? '사용자'),
        email: typeof p.email === 'string' ? p.email : undefined,
        picture: typeof p.picture === 'string' ? p.picture : undefined,
        provider: 'google',
      });
    },
  });
  api.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'ko', width: 300 });
}

export function googleSignOut() {
  window.google?.accounts.id.disableAutoSelect();
}
