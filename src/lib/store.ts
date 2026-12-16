// 임시 버전의 저장소: 계정별로 localStorage 에 JSON 을 저장한다.
// 서버가 생기면 load/persist 두 함수만 API 호출로 바꾸면 된다.
import { useSyncExternalStore } from 'react';
import { demoData } from './demo';
import { uid } from './format';
import { DEFAULT_MEALS, upsertFood } from './diet';
import { upsertDiary } from './diary';
import { emptyData, type Account, type CardioLog, type CustomFood, type DiaryEntry, type DietDay, type DietTemplate, type InBodyRecord, type MacroTargets, type Profile, type Routine, type UserData, type WorkoutDraft, type WorkoutLog } from './types';

const SESSION_KEY = 'minimalpt.session';
const dataKey = (accountId: string) => `minimalpt.data.${accountId}`;

interface State {
  account: Account | null;
  data: UserData;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function loadData(accountId: string): UserData {
  return { ...emptyData(), ...readJson<Partial<UserData>>(dataKey(accountId)) };
}

function init(): State {
  const account = readJson<Account>(SESSION_KEY);
  return { account, data: account ? loadData(account.id) : emptyData() };
}

let state: State = init();
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  try {
    if (next.account) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(next.account));
      localStorage.setItem(dataKey(next.account.id), JSON.stringify(next.data));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // 저장 공간이 가득 찼거나 사생활 보호 모드: 메모리 상태로만 계속 동작한다.
  }
  listeners.forEach((l) => l());
}

const patch = (data: Partial<UserData>) => commit({ ...state, data: { ...state.data, ...data } });

const byDate = <T extends { date: string }>(list: T[]) => [...list].sort((a, b) => a.date.localeCompare(b.date));

export function useStore(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export const getState = () => state;

export const actions = {
  signIn(account: Account) {
    commit({ account, data: loadData(account.id) });
  },
  signInDemo() {
    commit({ account: { id: 'demo', name: '샘플 사용자', provider: 'local' }, data: demoData() });
  },
  signOut() {
    commit({ account: null, data: emptyData() });
  },
  setProfile(profile: Profile) {
    patch({ profile });
  },
  saveInBody(rec: Omit<InBodyRecord, 'id'> & { id?: string }) {
    const full: InBodyRecord = { ...rec, id: rec.id ?? uid() };
    patch({ inbody: byDate([...state.data.inbody.filter((r) => r.id !== full.id), full]) });
  },
  deleteInBody(id: string) {
    patch({ inbody: state.data.inbody.filter((r) => r.id !== id) });
  },
  setRoutine(routine: Routine | null) {
    patch({ routine });
  },
  setDraft(draft: WorkoutDraft | null) {
    patch({ draft });
  },
  addLog(log: Omit<WorkoutLog, 'id'>) {
    patch({ logs: byDate([...state.data.logs, { ...log, id: uid() }]), draft: null });
  },
  /** 사이클 타이머로 한 운동을 기록에 더한다(기록 화면에서 하던 운동은 그대로 둔다) */
  addCycleLog(log: Omit<WorkoutLog, 'id'>) {
    patch({ logs: byDate([...state.data.logs, { ...log, id: uid() }]) });
  },
  deleteLog(id: string) {
    patch({ logs: state.data.logs.filter((l) => l.id !== id) });
  },
  /** 하루 목표를 직접 정한다. null 이면 인바디 추천값으로 되돌린다 */
  setDietTargets(dietTargets: MacroTargets | null) {
    patch({ dietTargets });
  },
  /** 그날 식단을 저장한다(날짜당 하나). 음식이 없고 끼니도 기본 그대로면 기록을 지운다 */
  saveDietDay(day: DietDay) {
    const rest = (state.data.diet ?? []).filter((d) => d.date !== day.date);
    const empty = day.meals.every((m) => m.items.length === 0) && day.meals.map((m) => m.name).join() === DEFAULT_MEALS.join();
    patch({ diet: empty ? rest : byDate([...rest, day]) });
  },
  saveMyFood(food: CustomFood) {
    patch({ myFoods: upsertFood(state.data.myFoods ?? [], food) });
  },
  addCardio(log: Omit<CardioLog, 'id'>) {
    patch({ cardio: byDate([...(state.data.cardio ?? []), { ...log, id: uid() }]) });
  },
  /** 4주 사이클을 시작하거나(바꾸거나) 그만둔다 */
  setCycle(cycle: UserData['cycle']) {
    patch({ cycle });
  },
  /** 맞춤 루틴 조건을 저장한다(null 이면 지운다) */
  setCustom(custom: UserData['custom']) {
    patch({ custom });
  },
  /** 그날 다이어리를 고친다(없으면 만든다). 바꿀 항목만 넘긴다 */
  saveDiary(date: string, change: Partial<Omit<DiaryEntry, 'id' | 'date'>>) {
    patch({ diary: upsertDiary(state.data.diary ?? [], date, change, uid) });
  },
  deleteCardio(id: string) {
    patch({ cardio: (state.data.cardio ?? []).filter((c) => c.id !== id) });
  },
  deleteMyFood(id: string) {
    patch({ myFoods: (state.data.myFoods ?? []).filter((f) => f.id !== id) });
  },
  saveDietTemplate(t: DietTemplate) {
    patch({ dietTemplates: [...(state.data.dietTemplates ?? []).filter((x) => x.id !== t.id), t] });
  },
  deleteDietTemplate(id: string) {
    patch({ dietTemplates: (state.data.dietTemplates ?? []).filter((x) => x.id !== id) });
  },
  resetData() {
    patch(emptyData());
  },
  importData(data: UserData) {
    patch({ ...emptyData(), ...data });
  },
};
