// 임시 버전의 저장소: 계정별로 localStorage 에 JSON 을 저장한다.
// 서버가 생기면 load/persist 두 함수만 API 호출로 바꾸면 된다.
import { useSyncExternalStore } from 'react';
import { demoData } from './demo';
import { uid } from './format';
import { emptyData, type Account, type InBodyRecord, type Profile, type Routine, type UserData, type WorkoutDraft, type WorkoutLog } from './types';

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
  return { ...emptyData(), ...(readJson<Partial<UserData>>(dataKey(accountId)) ?? {}) };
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
  deleteLog(id: string) {
    patch({ logs: state.data.logs.filter((l) => l.id !== id) });
  },
  resetData() {
    patch(emptyData());
  },
  importData(data: UserData) {
    patch({ ...emptyData(), ...data });
  },
};
