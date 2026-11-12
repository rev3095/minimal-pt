import { useMemo } from 'react';
import { ageOf, analyze } from './body';
import { getCohort } from './cohort';
import { useStore } from './store';
import type { Goal } from './types';

/** 여러 화면이 함께 쓰는 계산값: 최신 인바디, 분석 결과, 나이, 비교 집단 */
export function useDerived() {
  const { account, data } = useStore();
  const profile = data.profile;
  const latest = data.inbody.length ? data.inbody[data.inbody.length - 1]! : null;
  const previous = data.inbody.length > 1 ? data.inbody[data.inbody.length - 2]! : null;
  const analysis = useMemo(() => (profile && latest ? analyze(profile, latest) : null), [profile, latest]);
  const age = profile ? ageOf(profile) : 0;
  const cohort = useMemo(() => (profile ? getCohort(profile.sex, age) : null), [profile, age]);
  const goal: Goal = analysis?.goal ?? profile?.goalOverride ?? 'recomp';
  return { account, data, profile, latest, previous, analysis, age, cohort, goal };
}
