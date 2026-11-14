// 종목별로 손수 짠 3D 컷(절차 DB). 여기 없는 종목은 백과의 기준 자세에서 자동으로 컷을 만든다(lib/body3d/demo.ts).
import type { DemoSpec } from '../../lib/body3d/demo';
import { ARMS3D } from './arms';
import { BACK3D } from './back';
import { BIG3 } from './big3';
import { CHEST3D } from './chest';
import { CORE3D } from './core';
import { GLUTES3D } from './glutes';
import { HAMSTRINGS3D } from './hamstrings';
import { QUADS3D } from './quads';
import { SHOULDERS3D } from './shoulders';

export const DEMO_SPECS: Record<string, DemoSpec> = { ...CHEST3D, ...BACK3D, ...SHOULDERS3D, ...ARMS3D, ...QUADS3D, ...HAMSTRINGS3D, ...GLUTES3D, ...CORE3D, ...BIG3 };
