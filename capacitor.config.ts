import type { CapacitorConfig } from '@capacitor/cli';

// 웹 빌드(dist)를 그대로 안드로이드·iOS 앱에 넣는다. 웹과 앱이 같은 코드를 쓴다.
const config: CapacitorConfig = {
  appId: 'app.minimalpt',
  appName: 'Minimal PT',
  webDir: 'dist',
};

export default config;
