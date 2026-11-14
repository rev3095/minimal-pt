// 3D 컷의 글(제목·설명·확인할 점)만 구한다. three.js 를 쓰지 않으므로 백과 화면이 바로 불러도 가볍다.
// 자세·기구 계산이 필요한 시연 전체는 demo.ts(three.js 사용)가 만든다.
import { DEMO_SPECS } from '../../data/wiki3d';
import { guideOf } from '../guides';
import type { StepSpec } from './demo';

export const MAX_STEPS = 10;

/** 컷 설명: 절차 DB 문장 번호(준비·동작) 또는 직접 쓴 문장 */
export function stepText(s: StepSpec, setup: string[], cues: string[]): string {
  if (typeof s.text === 'string') return s.text;
  return 'setup' in s.text ? (setup[s.text.setup] ?? '') : (cues[s.text.cue] ?? '');
}

export interface CutText {
  title: string;
  text: string;
  check?: string;
}

/** 손수 짠 컷이 있는 종목이면 컷 순서대로 글을, 없으면 null */
export function cutsOf(id: string): CutText[] | null {
  const spec = DEMO_SPECS[id];
  if (!spec) return null;
  const g = guideOf(id);
  const setup = g?.setup ?? [];
  const cues = g?.cues ?? [];
  return spec.steps.slice(0, MAX_STEPS).map((s) => ({ title: s.title, text: stepText(s, setup, cues), check: s.check }));
}
