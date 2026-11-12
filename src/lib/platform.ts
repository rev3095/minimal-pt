// 웹과 앱(Capacitor 안드로이드·iOS)이 같은 코드를 쓰고, 다른 점은 여기서만 가른다.
import { Capacitor } from '@capacitor/core';

/** 안드로이드·iOS 앱 안에서 실행 중인지 */
export const isNativeApp = Capacitor.isNativePlatform();

/**
 * 서버 API 주소. 웹은 같은 출처(/api/...)를 쓰고,
 * 앱은 웹뷰가 자체 출처(https://localhost 등)에서 열리므로 VITE_API_BASE 로 배포된 서버 주소를 넣어야 한다.
 */
export const API_BASE: string = ((import.meta.env.VITE_API_BASE as string | undefined) ?? '').replace(/\/$/, '');

export const apiUrl = (path: string) => `${API_BASE}${path}`;

/** 앱인데 서버 주소가 없으면 서버 기능(사진 판독)을 쓸 수 없다 */
export const serverAvailable = !isNativeApp || API_BASE.length > 0;
